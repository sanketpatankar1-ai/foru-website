"""Reproducible static build. Default: private preview; --production requires a real origin."""
import argparse
import gzip
import hashlib
import json
import os
from pathlib import Path
import shutil
import tempfile
from urllib.parse import urlsplit

from bs4 import BeautifulSoup
from foru_site.assets import references
from foru_site.hosting import write_host_files
from foru_site.seo import clean_links, sitemap_images, update_head, validate_origin, write_crawl_files, write_llms_file
from foru_site.templates import read_page
from foru_site.content import enhance_content

ROOT = Path(__file__).resolve().parents[1]


def bundle_home_styles(doc, staging):
    """Keep the original cascade and relative asset URLs in one request."""
    css_dir = staging / 'assets/foru/css'
    styles = doc.head.select('link[rel="stylesheet"]')
    inputs = [staging / urlsplit(link['href']).path for link in styles]
    if any(path.parent != css_dir or not path.is_file() for path in inputs):
        raise ValueError('Homepage stylesheet bundle requires local files in assets/foru/css.')
    contents = '\n'.join(path.read_text() for path in inputs).encode()
    version = hashlib.sha256(contents).hexdigest()[:12]
    bundle = css_dir / f'foru-home-bundle.{version}.css'
    bundle.write_bytes(contents)
    styles[0]['href'] = bundle.relative_to(staging).as_posix()
    for link in styles[1:]:
        link.decompose()
    return set(inputs)


def build(production=False, site_url=None, output=None):
    config = json.loads((ROOT / 'publication.json').read_text())
    settings = json.loads((ROOT / 'site.config.json').read_text())
    source = ROOT / config['source']
    destination = ROOT / (output or ('dist/foru' if production else config['output']))
    if destination.resolve() not in ((ROOT / 'build/foru').resolve(), (ROOT / 'dist/foru').resolve()):
        raise ValueError('Output must be build/foru or dist/foru; source and user work cannot be replaced.')
    origin = validate_origin(site_url or os.environ.get('FORU_SITE_URL') or settings['production_origin']) if production else None
    if production and origin != settings['production_origin']:
        raise ValueError('Production origin override differs from site.config.json. Review the environment override before release.')
    assert set(config['pages']) == set(settings['pages']), 'Publication and SEO page inventories differ'
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.foru-build-', dir=destination.parent) as temporary:
        staging = Path(temporary) / 'site'
        staging.mkdir()
        shutil.copytree(source / config['asset_directory'], staging / config['asset_directory'])
        images = {}
        bundled_styles = set()
        for page in config['pages']:
            doc = BeautifulSoup(read_page(source, page), 'html.parser')
            enhance_content(doc, page, settings)
            update_head(doc, page, settings, production, origin)
            clean_links(doc, page, config['pages'])
            if production:
                images[page] = sitemap_images(doc, page, origin)
            if page == 'contact-us/index.html' and settings.get('inquiry_endpoint') and settings.get('turnstile_site_key'):
                form = doc.select_one('#foru-inquiry-form')
                form['data-endpoint'] = settings['inquiry_endpoint']
                widget = doc.new_tag('div', attrs={'class':'cf-turnstile','data-sitekey':settings['turnstile_site_key'],'data-action':'inquiry'})
                form.select_one('button[type="submit"]').insert_before(widget)
                sdk = doc.new_tag('script', attrs={'src':'https://challenges.cloudflare.com/turnstile/v0/api.js','async':'' ,'defer':''})
                doc.head.append(sdk)
            # Cache version changes follow file content, not manual query-string numbers.
            for el in doc.select('script[src],link[rel="stylesheet"]'):
                attr = 'src' if el.name == 'script' else 'href'
                relative = urlsplit(el[attr]).path
                asset = (source / page).parent / relative
                if asset.is_file():
                    el[attr] = relative + '?v=' + hashlib.sha256(asset.read_bytes()).hexdigest()[:12]
            if page == 'index.html':
                bundled_styles = bundle_home_styles(doc, staging)
            target = staging / page
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(str(doc))
        manifest = {'name': 'FORU', 'short_name': 'FORU', 'start_url': '/', 'display': 'browser', 'background_color': '#ffffff', 'theme_color': '#ffffff', 'icons': [
            {'src': 'assets/foru/images/foru-mark-2026-192.png', 'sizes': '192x192', 'type': 'image/png'},
            {'src': 'assets/foru/images/foru-mark-2026-512.png', 'sizes': '512x512', 'type': 'image/png'}]}
        (staging / 'site.webmanifest').write_text(json.dumps(manifest, indent=2))
        # A genuine missing-page response; no SPA rewrite masks broken URLs.
        (staging / '404.html').write_text('''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>Page not found | FORU</title><link rel="stylesheet" href="/assets/foru/css/foru-foundation.css"></head><body><main style="max-width:720px;margin:12vh auto;padding:24px"><a href="/" aria-label="FORU Home"><img src="/assets/foru/images/foru-logo-2026.webp" width="150" height="50" alt="FORU"></a><h1 style="margin-top:48px">This page could not be found.</h1><p>Please check the address or return to FORU.</p><a href="/">Back to home →</a></main></body></html>''')
        write_crawl_files(staging, settings['pages'], production, origin, images)
        if production:
            write_llms_file(staging, settings['pages'], origin)
        write_host_files(staging, settings, production)
        used = set(references(staging, config['pages'] + ['404.html'], settings['dynamic_assets'])) | bundled_styles
        asset_root = (staging / config['asset_directory']).resolve()
        unused = sorted(str(p.relative_to(staging)) for p in asset_root.rglob('*') if p.is_file() and p.resolve() not in used and p.name != 'OFL.txt')
        # Only previously audited obsolete assets are removed from source, never tree-shaken by guessing JS.
        files = sorted(p for p in staging.rglob('*') if p.is_file())
        records = {str(p.relative_to(staging)): {'bytes': p.stat().st_size, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in files}
        for p in files:
            if p.suffix in ('.html', '.css', '.js', '.svg', '.json', '.xml', '.txt', '.webmanifest'):
                data = p.read_bytes()
                compressed = gzip.compress(data, compresslevel=9, mtime=0)
                if len(compressed) < len(data):
                    p.with_name(p.name + '.gz').write_bytes(compressed)
        (staging / 'build-manifest.json').write_text(json.dumps({'mode': 'production' if production else 'preview', 'origin': origin, 'pages': config['pages'], 'files': records, 'unreferenced_assets_for_review': unused, 'dynamic_assets': settings['dynamic_assets'], 'deployed': False}, indent=2))
        if destination.exists():
            shutil.rmtree(destination)
        shutil.move(str(staging), str(destination))
    return destination, len(records), unused


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--production', action='store_true')
    parser.add_argument('--site-url', help='Verified HTTPS production origin; never inferred')
    parser.add_argument('--output', choices=['build/foru', 'dist/foru'])
    args = parser.parse_args()
    try:
        path, count, unused = build(args.production, args.site_url, args.output)
    except (ValueError, AssertionError) as error:
        parser.exit(1, str(error) + '\n')
    print(f'PASS: {count} validated files. Output: {path}. Unreferenced assets needing review: {len(unused)}. Nothing deployed.')


if __name__ == '__main__':
    main()
