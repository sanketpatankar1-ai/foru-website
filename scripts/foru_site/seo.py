"""Build-time SEO; never guesses a domain or invents business facts."""
from bs4 import BeautifulSoup
from datetime import date
import json
import posixpath
import re
from urllib.parse import urljoin, urlsplit, urlunsplit
from xml.etree import ElementTree as ET


LOGO_PATH = 'assets/foru/images/foru-logo-2026.png'
ICON_BASE = 'assets/foru/images/foru-mark-2026-'
IMAGE_NS = 'http://www.google.com/schemas/sitemap-image/1.1'


def sitemap_images(doc, page, origin):
    if page == 'index.html':
        return [origin + '/' + LOGO_PATH]
    if page not in ('about-us/index.html', 'industries/index.html'):
        return []
    return [urljoin(origin + route(page), img['src'])
            for img in doc.select('main img[src][alt]') if img['alt'].strip()]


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
    image = LOGO_PATH
    image_url = origin + '/' + image if origin else prefix + image
    for key, value in {'title': meta['title'], 'description': meta['description'], 'type': 'website', 'site_name': 'FORU', 'locale': 'en_IN', 'image': image_url, 'image:type': 'image/png', 'image:width': '1024', 'image:height': '341', 'image:alt': 'FORU logo'}.items():
        tag('meta', {'property': 'og:' + key, 'content': value})
    for key, value in {'card': 'summary', 'title': meta['title'], 'description': meta['description'], 'image': (origin + '/' if origin else prefix) + ICON_BASE + '512.png', 'image:alt': 'FORU brand mark'}.items():
        tag('meta', {'name': 'twitter:' + key, 'content': value})
    for old in head.select('link[rel~=icon], link[rel~=apple-touch-icon], link[rel~=manifest]'):
        old.decompose()
    for size in (48, 192, 512):
        tag('link', {'rel': 'icon', 'type': 'image/png', 'sizes': f'{size}x{size}',
                     'href': prefix + ICON_BASE + f'{size}.png'})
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
        org = {'@type': 'Organization', '@id': origin + '/#organization', 'name': 'FORU', 'url': origin + '/', 'logo': {'@id': origin + '/#logo'}}
        org['description'] = settings['pages']['index.html']['description'].split('. ')[0] + '.'
        nodes = [org, {'@type': 'WebSite', '@id': origin + '/#website', 'name': 'FORU', 'inLanguage': 'en-IN', 'url': origin + '/', 'publisher': {'@id': org['@id']}}]
        nodes.append({'@type': 'ImageObject', '@id': org['logo']['@id'], 'name': 'FORU logo',
                      'url': image_url, 'contentUrl': image_url, 'encodingFormat': 'image/png',
                      'width': 1024, 'height': 341})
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
            nodes.append({'@type': 'Service', '@id': service_id, 'name': doc.select_one('.foru-page-hero .foru-eyebrow').get_text(' ', strip=True), 'description': meta['description'], 'url': url, 'provider': {'@id': org['@id']}})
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
                person = nodes[-1]
                portrait = panel.select_one('.founder-photo img[src]')
                if portrait:
                    portrait_url = urljoin(url, portrait['src'])
                    person['image'] = {'@id': portrait_url}
                    nodes.append({'@type': 'ImageObject', '@id': portrait_url, 'contentUrl': portrait_url,
                                  'caption': portrait['alt'], 'about': {'@id': person_id}})
                profile = panel.select_one('a.founder-card-link[href^="https://www.linkedin.com/in/"]')
                if profile:
                    person['sameAs'] = [profile['href']]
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


def write_crawl_files(root, pages, production, origin, images=None):
    if production:
        ET.register_namespace('', 'http://www.sitemaps.org/schemas/sitemap/0.9')
        ET.register_namespace('image', IMAGE_NS)
        tree = ET.Element('{http://www.sitemaps.org/schemas/sitemap/0.9}urlset')
        for page, data in pages.items():
            if data['indexable']:
                node = ET.SubElement(tree, 'url')
                ET.SubElement(node, 'loc').text = origin + route(page)
                if updated := data.get('content_updated'):
                    if date.fromisoformat(updated).isoformat() != updated:
                        raise ValueError(f'{page}: content_updated must use YYYY-MM-DD')
                    ET.SubElement(node, 'lastmod').text = updated
                for image_url in (images or {}).get(page, []):
                    picture = ET.SubElement(node, f'{{{IMAGE_NS}}}image')
                    ET.SubElement(picture, f'{{{IMAGE_NS}}}loc').text = image_url
        (root / 'sitemap.xml').write_bytes(ET.tostring(tree, encoding='utf-8', xml_declaration=True))
        robots = 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n'
    else:
        robots = 'User-agent: *\nDisallow: /\n'
    (root / 'robots.txt').write_text(robots)


def write_llms_file(root, pages, origin):
    lines = ['# FORU', '', '> FORU offers website development, custom software, and business automation.', '',
             f'[Official FORU logo]({origin}/{LOGO_PATH})', '',
             '## Company and project inquiries', '']
    for page in ('index.html', 'about-us/index.html', 'contact-us/index.html', 'our-work/index.html', 'industries/index.html'):
        data = pages[page]
        lines.append(f"- [{data['title']}]({origin + route(page)}): {data['description']}")
    about = BeautifulSoup((root / 'about-us/index.html').read_text(), 'html.parser')
    lines += ['', '## Co-founders', '']
    for name in about.select('#co-founders .founder-panel h3[id]'):
        lines.append(f"- [{name.get_text(' ', strip=True)}]({origin}/about-us/#{name['id']})")
    lines += ['', '## Services', '']
    for page, data in pages.items():
        if page.startswith('services/') and data['indexable']:
            lines.append(f"- [{data['title']}]({origin + route(page)}): {data['description']}")
    lines += ['', f'[Full service answers]({origin}/llms-full.txt)']
    full = ['# FORU service answers', '', f'Official website: {origin}/',
            f'Company and founders: {origin}/about-us/', f'Project inquiries: {origin}/contact-us/']
    for page, data in pages.items():
        if not page.startswith('services/') or not data['indexable']:
            continue
        doc = BeautifulSoup((root / page).read_text(), 'html.parser')
        intro = doc.select_one('.foru-section-heading')
        full += ['', '## ' + intro.h2.get_text(' ', strip=True), origin + route(page),
                 '', intro.p.get_text(' ', strip=True)]
        for entry in doc.select('.foru-service-faq > details'):
            full += ['', '### ' + entry.summary.get_text(' ', strip=True),
                     entry.div.get_text(' ', strip=True)]
    (root / 'llms-full.txt').write_text('\n'.join(full) + '\n')
    (root / 'llms.txt').write_text('\n'.join(lines) + '\n')
