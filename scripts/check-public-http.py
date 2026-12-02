"""Check HTML, responsive, CSS and declared runtime assets against the root preview."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen
from foru_site.assets import references

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base-url', default='http://127.0.0.1:8001/')
args = parser.parse_args()
base = root / 'build/foru'
config = json.loads((root / 'site.config.json').read_text())
paths = set(references(base, list(config['pages']), config['dynamic_assets']))
paths.update(base / p for p in config['pages'])

def check(path):
    url = args.base_url.rstrip('/') + '/' + quote(str(path.relative_to(base)))
    with urlopen(url, timeout=10) as response:
        assert response.status == 200, url
        return url

results = list(ThreadPoolExecutor(max_workers=6).map(check, sorted(paths)))
print(f'PASS: {len(results)} unique HTML, srcset, CSS, font and runtime asset URLs returned HTTP 200.')
