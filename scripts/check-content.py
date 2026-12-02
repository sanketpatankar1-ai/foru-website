"""Static acceptance checks for the maintained FORU pages (not archived Cashfree pages)."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
from bs4 import BeautifulSoup
from foru_site.templates import read_page
root=Path(__file__).resolve().parents[1]/'src'
pages=[root/'index.html',*sorted((root/'services').glob('*/index.html')),*[root/x/'index.html' for x in ('industries','our-work','about-us','contact-us','privacypolicy','tnc')]]
errors=[]; references=0
for path in pages:
    doc=BeautifulSoup(read_page(root, str(path.relative_to(root))),'html.parser')
    ids=[el['id'] for el in doc.select('[id]')]
    if len(ids)!=len(set(ids)): errors.append(f'{path.relative_to(root)}: duplicate IDs')
    for el in doc.select('[href], [src]'):
        val=el.get('href',el.get('src','')); url=urlsplit(val)
        if url.scheme or url.netloc or not url.path and not url.fragment: continue
        references+=1
        target=(path.parent/unquote(url.path)).resolve() if url.path else path
        if target.is_dir(): target=target/'index.html'
        if not target.exists(): errors.append(f'{path.relative_to(root)}: missing {val}')
        elif url.fragment and target.suffix=='.html':
            linked=BeautifulSoup(read_page(root, str(target.relative_to(root))),'html.parser')
            if not linked.find(id=url.fragment): errors.append(f'{path.relative_to(root)}: missing anchor {val}')
    if 'services' in path.parts:
        main=doc.select_one('main')
        if len(main.get_text(' ',strip=True).split())<450: errors.append(f'{path}: insufficient depth')
        if len(main.select('details'))<7: errors.append(f'{path}: missing capabilities or FAQs')
    if not doc.select_one('script[src*="foru-story.js"]'): errors.append(f'{path}: story controller missing')
assert not errors, '\n'.join(errors)
home=BeautifulSoup(read_page(root, 'index.html'),'html.parser')
assert len(home.select('[data-story-step]'))==5
assert len(home.select('[data-story-frame]'))==5
assert len(home.select('#process [data-journey-stage]'))==7
assert len(home.select('.collect_item details'))==6
assert not home.select_one('[data-story-step="4"]') is None
print(f'PASS: {len(pages)} pages; {references} local references and anchors; 8 service-depth checks; 5 workflow stages; 7 process stages; 6 service disclosures.')
