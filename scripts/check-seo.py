"""Validate generated production SEO with existing build dependencies; never deploys."""
import argparse
import json
from pathlib import Path
import re
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree as ET
from bs4 import BeautifulSoup
from foru_site.seo import route

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://foru.services'


def audit(root):
    settings = json.loads((ROOT / 'site.config.json').read_text())
    errors, rows, titles, descriptions, bodies = [], [], {}, {}, {}
    documents = {}
    def require(condition, message):
        if not condition:
            errors.append(message)
    require(settings['production_origin'] == ORIGIN, 'Configured origin differs from official domain')
    for page, meta in settings['pages'].items():
        path = root / page
        if not path.is_file():
            errors.append(f'{page}: missing output'); continue
        d = BeautifulSoup(path.read_text(), 'html.parser'); documents[page] = d
        url = ORIGIN + route(page)
        title = d.title.get_text(strip=True) if d.title else ''
        descs = d.select('meta[name="description"]')
        description = descs[0].get('content', '') if len(descs) == 1 else ''
        require(len(d.select('head > title')) == 1 and bool(title), f'{page}: missing/duplicate title')
        require(bool(description) and len(description) <= 155, f'{page}: expected one description up to 155 characters')
        require(len(title) <= 60, f'{page}: title exceeds 60 characters')
        for value, seen, name in [(title, titles, 'title'), (description, descriptions, 'description')]:
            require(value not in seen, f'{page}: duplicate {name} with {seen.get(value)}'); seen[value] = page
        canonical = d.select('link[rel="canonical"]')
        require(len(canonical) == 1 and canonical[0].get('href') == url, f'{page}: incorrect canonical')
        require(len(d.select('h1')) == 1, f'{page}: expected one H1')
        heading_levels = [int(h.name[1]) for h in d.select('main :is(h1,h2,h3,h4,h5,h6)')]
        require(all(next_level <= level + 1 for level, next_level in zip(heading_levels, heading_levels[1:])),
                f'{page}: heading hierarchy skips a level')
        require(bool(d.select_one('meta[name="viewport"]')), f'{page}: missing viewport')
        robots = d.select('meta[name="robots"]')
        directive = robots[0].get('content', '').lower() if len(robots) == 1 else ''
        tokens = {x.strip() for x in directive.split(',')}
        require(('index' if meta['indexable'] else 'noindex') in tokens and 'none' not in tokens, f'{page}: incorrect robots')
        require(not (meta['indexable'] and 'noindex' in tokens), f'{page}: accidental noindex')
        require(not d.select('img:not([alt])'), f'{page}: missing image alt')
        require(not d.select('img:not([width]),img:not([height])'), f'{page}: missing image dimensions')
        if page != 'index.html':
            require(bool(d.select_one('nav[aria-label="Breadcrumb"]')), f'{page}: missing visible breadcrumbs')
        for selector, value in [('meta[property="og:url"]',url),('meta[property="og:title"]',title),('meta[property="og:description"]',description),('meta[name="twitter:title"]',title),('meta[name="twitter:description"]',description)]:
            tag = d.select_one(selector)
            require(tag is not None and tag.get('content') == value, f'{page}: incorrect {selector}')
        require(bool(d.select_one('meta[property="og:image"]')) and bool(d.select_one('meta[name="twitter:image"]')), f'{page}: missing share image')
        # Historical paths in _redirects are deliberate; legacy domains in HTML are not.
        require(not re.search(r'cashfree\.com|https?://(?:www\.)?foru\.service(?:[/:\s"\']|$)', str(d), re.I), f'{page}: legacy domain')
        if d.main:
            body = d.main.get_text(' ', strip=True)
            require(body not in bodies, f'{page}: duplicate main content with {bodies.get(body)}'); bodies[body] = page
        scripts = d.select('script[type="application/ld+json"]')
        require(bool(scripts), f'{page}: missing structured data')
        for script in scripts:
            try:
                data = json.loads(script.string or script.get_text())
                require(data.get('@context') == 'https://schema.org', f'{page}: incorrect schema context')
                graph = data['@graph']; ids = {n['@id'] for n in graph if '@id' in n}
                require(len(ids) == len(graph), f'{page}: missing/duplicate schema IDs')
                types = {n.get('@type') for n in graph}
                require({'Organization','WebSite'}.issubset(types), f'{page}: missing brand entities')
                require(any(t in types for t in ['WebPage','AboutPage','ContactPage']), f'{page}: missing page entity')
                if page.startswith('services/'):
                    require('Service' in types, f'{page}: missing Service')
                for n in graph:
                    if n.get('@type') == 'BreadcrumbList':
                        require([v['position'] for v in n['itemListElement']] == list(range(1,len(n['itemListElement'])+1)),f'{page}: invalid breadcrumbs')
            except (ValueError, KeyError, TypeError) as e:
                errors.append(f'{page}: structured data error: {e}')
        rows.append({'page':page,'canonical':url,'indexable':meta['indexable'],'title':title,'description':description,'html_bytes':path.stat().st_size})
    link_count = 0
    adjacency = {page: set() for page in documents}
    for page, d in documents.items():
        for a in d.select('a[href]'):
            href = urljoin(ORIGIN + route(page), a['href']); u = urlsplit(href)
            if u.scheme not in ('https','http') or u.netloc != urlsplit(ORIGIN).netloc: continue
            link_count += 1
            path = unquote(u.path).lstrip('/'); target = root / path
            if not path or target.is_dir(): target /= 'index.html'
            require(target.resolve().is_relative_to(root.resolve()), f'{page}: escaping link')
            require(target.is_file(), f'{page}: broken link {a["href"]}')
            if target.is_file() and target.resolve().is_relative_to(root.resolve()):
                linked_page = str(target.resolve().relative_to(root.resolve()))
                if linked_page in documents: adjacency[page].add(linked_page)
            if target.is_file() and u.fragment and target.suffix == '.html':
                linked = BeautifulSoup(target.read_text(),'html.parser')
                require(linked.find(id=unquote(u.fragment)) is not None, f'{page}: broken fragment {a["href"]}')
    reachable, pending = set(), ['index.html']
    while pending:
        page = pending.pop()
        if page not in reachable:
            reachable.add(page)
            pending.extend(adjacency.get(page, set()) - reachable)
    require(set(documents).issubset(reachable), 'Orphan pages not reachable from homepage')
    try:
        sitemap = ET.parse(root / 'sitemap.xml')
        urls = [n.text for n in sitemap.findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
        expected = {ORIGIN+route(p) for p,m in settings['pages'].items() if m['indexable']}
        ns = {'sm': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
        actual_dates = {entry.findtext('sm:loc', namespaces=ns): entry.findtext('sm:lastmod', namespaces=ns)
                        for entry in sitemap.findall('sm:url', ns)}
        expected_dates = {ORIGIN + route(p): m.get('content_updated')
                          for p, m in settings['pages'].items() if m['indexable']}
        require(actual_dates == expected_dates, 'Sitemap dates differ from content update records')
        require(len(urls) == len(set(urls)) and set(urls) == expected, 'Sitemap differs from canonical indexable inventory')
    except (OSError, ET.ParseError) as e: errors.append(f'Sitemap: {e}')
    try:
        directory = (root / 'llms.txt').read_text()
        guide = (root / 'llms-full.txt').read_text()
        require(ORIGIN + '/llms-full.txt' in directory, 'Missing link to full service answers')
        for page, doc in documents.items():
            url = ORIGIN + route(page)
            if not settings['pages'][page]['indexable']:
                require(url not in directory and url not in guide, f'{page}: excluded URL in discovery text')
            elif page.startswith('services/'):
                require(url in directory and url in guide, f'{page}: missing discovery link')
                for detail in doc.select('.foru-service-faq > details'):
                    answer = detail.div.get_text(' ', strip=True)
                    require(answer in guide, f'{page}: discovery answer differs from visible answer')
    except OSError as e:
        errors.append(f'Discovery text: {e}')
    robots = (root/'robots.txt').read_text() if (root/'robots.txt').exists() else ''
    require('Sitemap: '+ORIGIN+'/sitemap.xml' in robots and 'Allow: /' in robots and not re.search(r'Disallow:\s*/\s*$',robots,re.M), 'Incorrect production robots.txt')
    headers = (root/'_headers').read_text() if (root/'_headers').exists() else ''
    require('noindex' not in headers.lower(), 'Production headers contain noindex')
    notfound = BeautifulSoup((root/'404.html').read_text(),'html.parser') if (root/'404.html').exists() else None
    require(notfound is not None and 'noindex' in str(notfound.select_one('meta[name="robots"]')), 'Missing noindex 404')
    require(not (root/'docs').exists() and not (root/'src').exists(), 'Private source/docs exposed')
    return {'origin':ORIGIN,'pages':rows,'internal_links_checked':link_count,'errors':errors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=ROOT/'dist/foru')
    parser.add_argument('--report',type=Path)
    args = parser.parse_args(); result = audit(args.root)
    if args.report: args.report.write_text(json.dumps(result,indent=2)+'\n')
    if result['errors']:
        raise SystemExit('\n'.join(result['errors']))
    print(f"PASS: {len(result['pages'])} production pages; {result['internal_links_checked']} internal links; metadata, schema, sitemap, robots and private-path checks.")

if __name__ == '__main__': main()
