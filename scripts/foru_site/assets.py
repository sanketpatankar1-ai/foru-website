"""Resolve HTML, responsive, CSS and explicitly declared runtime assets."""
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit
from bs4 import BeautifulSoup
from .templates import read_page


def local_target(root, parent, value):
    u = urlsplit(value)
    if u.scheme or u.netloc or not u.path:
        return None
    path = (root / unquote(u.path).lstrip('/') if u.path.startswith('/') else parent / unquote(u.path)).resolve()
    if not path.is_relative_to(root.resolve()):
        raise ValueError(f'Reference escapes site: {value}')
    if path.is_dir():
        path /= 'index.html'
    if not path.is_file():
        raise ValueError(f'Missing reference: {value} from {parent}')
    return path


def references(root, pages, dynamic):
    found = set()
    queue = []
    def add(parent, value):
        target = local_target(root, parent, value)
        if target and target not in found:
            found.add(target)
            queue.append(target)
    for page in pages:
        source = root / page
        doc = BeautifulSoup(read_page(root, page), 'html.parser')
        for el in doc.select('[href],[src],[srcset]'):
            for attr in ('href', 'src'):
                if el.get(attr):
                    add(source.parent, el[attr])
            for candidate in el.get('srcset', '').split(','):
                if candidate.strip():
                    add(source.parent, candidate.strip().split()[0])
        for el in doc.select('meta[property="og:image"],meta[name="twitter:image"]'):
            if el.get('content'):
                value = el['content']
                canonical = doc.select_one('link[rel="canonical"]')
                if canonical and urlsplit(value).netloc == urlsplit(canonical['href']).netloc:
                    value = urlsplit(value).path
                add(source.parent, value)
    for item in dynamic:
        add(root, item)
    while queue:
        source = queue.pop()
        if source.suffix == '.css':
            for value in re.findall(r'url\(\s*[\'"]?([^\)\'"\s]+)', source.read_text()):
                add(source.parent, value)
        elif source.suffix == '.webmanifest':
            import json
            for icon in json.loads(source.read_text()).get('icons', []):
                add(source.parent, icon['src'])
    return sorted(found)
