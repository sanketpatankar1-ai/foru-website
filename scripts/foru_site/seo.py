"""Build-time SEO; never guesses a domain or invents business facts."""
from datetime import date
import json
import posixpath
import re
from urllib.parse import urlsplit, urlunsplit
from xml.etree import ElementTree as ET


def validate_origin(value):
    if not value:
        raise ValueError('Production domain is unconfigured. Set production_origin in site.config.json or pass --site-url with your verified HTTPS origin.')
    if re.search(r'[\s\x00-\x1f\x7f]', value):
        raise ValueError('Production origin cannot contain whitespace or control characters.')
    u = urlsplit(value)
    if (u.scheme != 'https' or not u.hostname or u.username or u.password
            or u.port or u.path not in ('', '/') or u.query or u.fragment
            or u.hostname in ('localhost', '127.0.0.1') or '.' not in u.hostname
            or not re.fullmatch(r'[A-Za-z0-9.-]+', u.hostname)):
        raise ValueError('The production URL must be an HTTPS origin, without credentials, port, path, query or fragment.')
    return value.rstrip('/')


def route(page):
    return '/' if page == 'index.html' else '/' + page.removesuffix('index.html')


def update_head(doc, page, settings, production, origin):
    meta = settings['pages'][page]
    head = doc.head
    def tag(name, attrs):
        el = doc.new_tag(name, attrs=attrs)
        head.append(el)
        return el
    for el in head.select('meta[name="robots"], meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], script[type="application/ld+json"], meta[name="keywords"]'):
        el.decompose()
    doc.html['lang'] = 'en'
    doc.title.string = meta['title']
    tag('meta', {'name': 'description', 'content': meta['description']})
    indexable = production and meta['indexable']
    tag('meta', {'name': 'robots', 'content': 'index, follow, max-image-preview:large' if indexable else 'noindex, follow'})
    prefix = '../' * (len(page.split('/')) - 1)
    image = 'assets/foru/images/foru-logo-2026.png'
    image_url = origin + '/' + image if origin else prefix + image
    for key, value in {'title': meta['title'], 'description': meta['description'], 'type': 'website', 'site_name': 'FORU', 'locale': 'en_IN', 'image': image_url, 'image:alt': 'FORU — technology built for your business'}.items():
        tag('meta', {'property': 'og:' + key, 'content': value})
    for key, value in {'card': 'summary', 'title': meta['title'], 'description': meta['description'], 'image': image_url, 'image:alt': 'FORU — technology built for your business'}.items():
        tag('meta', {'name': 'twitter:' + key, 'content': value})
    tag('link', {'rel': 'apple-touch-icon', 'sizes': '180x180', 'href': prefix + 'assets/foru/images/foru-mark-2026-180.png'})
    tag('link', {'rel': 'manifest', 'href': prefix + 'site.webmanifest'})
    font_preload = tag('link', {'rel': 'preload', 'as': 'font', 'type': 'font/woff2', 'crossorigin': 'anonymous', 'href': prefix + 'assets/foru/fonts/dm-sans-latin.woff2'})
    first_stylesheet = head.select_one('link[rel=stylesheet]')
    if first_stylesheet:
        first_stylesheet.insert_before(font_preload)
    if origin:
        url = origin + route(page)
        tag('link', {'rel': 'canonical', 'href': url})
        tag('meta', {'property': 'og:url', 'content': url})
        org = {'@type': 'Organization', '@id': origin + '/#organization', 'name': 'FORU', 'url': origin + '/', 'logo': origin + '/' + image}
        nodes = [org, {'@type': 'WebSite', '@id': origin + '/#website', 'name': 'FORU', 'inLanguage': 'en-IN', 'url': origin + '/', 'publisher': {'@id': org['@id']}}]
        webpage = {'@type': {'about-us/index.html': 'AboutPage', 'contact-us/index.html': 'ContactPage'}.get(page, 'WebPage'),
                   '@id': url + '#webpage', 'url': url, 'name': meta['title'],
                   'description': meta['description'], 'inLanguage': 'en-IN',
                   'isPartOf': {'@id': origin + '/#website'}, 'about': {'@id': org['@id']},
                   'author': {'@id': org['@id']}}
        nodes.append(webpage)
        if page != 'index.html':
            breadcrumb_id = url + '#breadcrumb'
            webpage['breadcrumb'] = {'@id': breadcrumb_id}
            nodes.append({'@type': 'BreadcrumbList', '@id': breadcrumb_id, 'itemListElement': [
                {'@type': 'ListItem', 'position': 1, 'name': 'FORU', 'item': origin + '/'},
                {'@type': 'ListItem', 'position': 2, 'name': doc.h1.get_text(' ', strip=True), 'item': url}]})
        if page.startswith('services/'):
            service_id = url + '#service'
            webpage['mainEntity'] = {'@id': service_id}
            nodes.append({'@type': 'Service', '@id': service_id, 'name': doc.h1.get_text(' ', strip=True), 'description': meta['description'], 'url': url, 'provider': {'@id': org['@id']}})
        if updated := meta.get('content_updated'):
            webpage['dateModified'] = updated
        faqs = []
        for item in doc.select('.foru-service-faq > details'):
            question = item.select_one('summary')
            answer = item.select_one('div')
            if question and answer:
                faqs.append({'@type': 'Question', 'name': question.get_text(' ', strip=True),
                             'acceptedAnswer': {'@type': 'Answer', 'text': answer.get_text(' ', strip=True)}})
        if faqs:
            faq_id = url + '#service-faq-title'
            webpage['hasPart'] = {'@id': faq_id}
            nodes.append({'@type': 'FAQPage', '@id': faq_id, 'mainEntity': faqs})
        if page == 'about-us/index.html':
            # Identity and roles come from the visible founder cards, never inferred credentials.
            founders = []
            for panel in doc.select('#co-founders .founder-panel'):
                heading = panel.select_one('h3[id]')
                if not heading:
                    continue
                person_id = url + '#' + heading['id']
                founders.append({'@id': person_id})
                nodes.append({'@type': 'Person', '@id': person_id,
                              'name': heading.get_text(' ', strip=True), 'url': person_id,
                              'jobTitle': 'Co-Founder', 'worksFor': {'@id': org['@id']}})
            if founders:
                org['founder'] = founders
        tag('script', {'type': 'application/ld+json'}).string = json.dumps({'@context': 'https://schema.org', '@graph': nodes}, ensure_ascii=False).replace('<', '\\u003c')


def clean_links(doc, page, pages):
    for el in doc.select('a[href]'):
        u = urlsplit(el['href'])
        if u.scheme or u.netloc or not u.path:
            continue
        target = posixpath.normpath(posixpath.join(posixpath.dirname(page), u.path))
        if target in pages:
            # Relative clean paths work both at / and beneath legacy local previews.
            path = posixpath.relpath(route(target).lstrip('/') or '.', posixpath.dirname(page) or '.')
            if not path.endswith('/'):
                path += '/'
            el['href'] = urlunsplit(('', '', path, u.query, u.fragment))


def write_crawl_files(root, pages, production, origin):
    if production:
        ET.register_namespace('', 'http://www.sitemaps.org/schemas/sitemap/0.9')
        tree = ET.Element('{http://www.sitemaps.org/schemas/sitemap/0.9}urlset')
        for page, data in pages.items():
            if data['indexable']:
                node = ET.SubElement(tree, 'url')
                ET.SubElement(node, 'loc').text = origin + route(page)
                if updated := data.get('content_updated'):
                    if date.fromisoformat(updated).isoformat() != updated:
                        raise ValueError(f'{page}: content_updated must use YYYY-MM-DD')
                    ET.SubElement(node, 'lastmod').text = updated
        (root / 'sitemap.xml').write_bytes(ET.tostring(tree, encoding='utf-8', xml_declaration=True))
        robots = 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n'
    else:
        robots = 'User-agent: *\nDisallow: /\n'
    (root / 'robots.txt').write_text(robots)


def write_llms_file(root, pages, origin):
    lines = ['# FORU', '', '> FORU offers website development, custom software, and business automation.', '',
             '## Company and project inquiries', '']
    for page in ('index.html', 'about-us/index.html', 'contact-us/index.html', 'our-work/index.html', 'industries/index.html'):
        data = pages[page]
        lines.append(f"- [{data['title']}]({origin + route(page)}): {data['description']}")
    lines += ['', '## Services', '']
    for page, data in pages.items():
        if page.startswith('services/') and data['indexable']:
            lines.append(f"- [{data['title']}]({origin + route(page)}): {data['description']}")
    (root / 'llms.txt').write_text('\n'.join(lines) + '\n')
