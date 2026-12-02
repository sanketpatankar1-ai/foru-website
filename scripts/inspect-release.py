"""Check allowlisted production assets without exposing private file contents."""
from pathlib import Path
import hashlib,json,sys
project=Path(__file__).resolve().parents[1]
legal=json.loads((project/'publication.json').read_text()).get('legal_publication',{})
if legal.get('approved') is not True or not legal.get('effective_date') or not legal.get('last_updated_date'):
 sys.exit('BLOCKED: legal documents are local review only; verify business details, approve text and dates before release. A successful build is not publication approval.')
root=Path(__file__).resolve().parents[1]/'dist/foru'
if not (root/'build-manifest.json').exists():sys.exit('BLOCKED: no verified-domain production artifact.')
from bs4 import BeautifulSoup
for page in ('privacypolicy/index.html','tnc/index.html'):
 doc=BeautifulSoup((root/page).read_text(),'html.parser')
 if doc.select_one('.foru-legal-review') or not doc.select_one('.foru-legal-dates time[datetime]'):
  sys.exit('BLOCKED: legal output still contains a review notice or lacks approved publication dates. Rebuild after completing legal approval.')
allowed={'.html','.css','.js','.svg','.png','.webp','.woff2','.txt','.xml','.json','.webmanifest','.gz'}
for p in root.rglob('*'):
 if not p.is_file():continue
 rel=p.relative_to(root)
 assert not any(x.startswith('.') or x in {'docs','scripts','functions','tests','node_modules'} for x in rel.parts),f'Private path: {rel}'
 assert p.name in {'_headers','_redirects'} or p.suffix in allowed,f'Unexpected release type: {rel}'
 assert not p.name.endswith(('.map','.zip','.key','.pem')),f'Private artifact: {rel}'
print('PASS: production output contains only expected public file types; verify provider Functions routing separately.')
