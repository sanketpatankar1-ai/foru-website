"""Confirm the approved homepage hero and its existing style/motion files remain intact."""
from pathlib import Path
from bs4 import BeautifulSoup as B
import hashlib,json
root=Path(__file__).resolve().parents[1]
lock=json.loads((root/'docs/HERO_LOCK.json').read_text())
s=B((root/'src/index.html').read_text(),'html.parser')
assert hashlib.sha256(str(s.select_one('.section_home-hero')).encode()).hexdigest()==lock['hero_dom_sha256'],'Approved hero DOM changed'
for name,sha in lock['protected_files'].items():
 assert hashlib.sha256((root/'src'/name).read_bytes()).hexdigest()==sha,f'Protected shared file changed: {name}'
assert not s.select_one('.section_home-hero .foru-reference'),'Reference styles must remain outside the hero'
print('PASS: approved hero DOM and protected file hashes match the reviewed baseline.')
