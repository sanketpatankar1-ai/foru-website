"""Meaningful static-build, SEO and HTTP regression checks; no external requests."""
import gzip
import importlib.util
import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest
import os
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen
from http.server import ThreadingHTTPServer
from functools import partial
from xml.etree import ElementTree as ET
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from foru_site.assets import references, local_target
from foru_site.hosting import security_headers
from foru_site.seo import update_head, validate_origin, write_crawl_files
from foru_site.templates import read_page

spec = importlib.util.spec_from_file_location('preview_server', ROOT / 'scripts/serve.py')
server_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server_module)


class SiteChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.settings = json.loads((ROOT / 'site.config.json').read_text())
        cls.site = ROOT / 'build/foru'

    def test_domain_required(self):
        with self.assertRaisesRegex(ValueError, 'unconfigured'):
            validate_origin(None)

    def test_shared_templates_and_legal_navigation(self):
        for page in self.settings['pages']:
            with self.subTest(page=page):
                current = BeautifulSoup(read_page(ROOT / 'src', page), 'html.parser')
                self.assertEqual(len(current.select('h1')), 1)
                self.assertEqual(len(current.select('main')), 1)
                self.assertEqual(len(current.select('.navbar_component')), 1)
                self.assertEqual(len(current.select('.footer_component')), 1)
                if page in ('privacypolicy/index.html', 'tnc/index.html'):
                    expected = 31 if page.startswith('privacypolicy/') else 47
                    sections = current.select('article.foru-legal-content section')
                    self.assertEqual(len(sections), expected)
                    for section in sections:
                        self.assertIsNotNone(section.select_one('h2'))
                        self.assertGreater(len(section.get_text(' ', strip=True).split()), 65)
                    for anchor in current.select('.foru-legal nav a[href^="#"]'):
                        self.assertIsNotNone(current.find(id=anchor['href'][1:]))
                if page == 'about-us/index.html':
                    self.assertEqual(len(current.select('#co-founders .founder-panel')), 3)

    def test_unsafe_origins_rejected(self):
        for value in ['http://example.test', 'https://user:secret@example.test', 'https://example.test/path', 'https://localhost', 'https://example.test?x=1', 'https://example.test:443']:
            with self.subTest(value=value), self.assertRaises(ValueError):
                validate_origin(value)

    def test_production_metadata_all_pages(self):
        titles, descriptions = set(), set()
        for page in self.settings['pages']:
            doc = BeautifulSoup((ROOT / 'src' / page).read_text(), 'html.parser')
            original_main = str(doc.main)
            update_head(doc, page, self.settings, True, 'https://foru.example.test')
            self.assertEqual(str(doc.main), original_main)
            self.assertEqual(len(doc.select('h1')), 1)
            self.assertEqual(len(doc.select('main')), 1)
            self.assertTrue(doc.select_one('link[rel=canonical]')['href'].startswith('https://foru.example.test/'))
            self.assertNotIn('index.html', doc.select_one('link[rel=canonical]')['href'])
            self.assertEqual(json.loads(doc.select_one('script[type="application/ld+json"]').string)['@graph'][0]['name'], 'FORU')
            titles.add(doc.title.string)
            descriptions.add(doc.select_one('meta[name=description]')['content'])
        self.assertEqual(len(titles), 15)
        self.assertEqual(len(descriptions), 15)

    def test_sitemap_includes_all_indexable_production_pages(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d)
            write_crawl_files(p, self.settings['pages'], True, 'https://foru.example.test')
            urls = [e.text for e in ET.parse(p / 'sitemap.xml').iter() if e.tag.endswith('loc')]
            self.assertEqual(len(urls), sum(meta['indexable'] for meta in self.settings['pages'].values()))
            self.assertFalse(any('index.html' in u for u in urls))
            self.assertNotIn('https://foru.example.test/tnc/', urls)
            self.assertNotIn('https://foru.example.test/privacypolicy/', urls)
            self.assertIn('Sitemap: https://foru.example.test/sitemap.xml', (p / 'robots.txt').read_text())

    def test_preview_no_guessed_canonicals_or_sitemap(self):
        for p in self.settings['pages']:
            doc = BeautifulSoup((self.site / p).read_text(), 'html.parser')
            self.assertIsNone(doc.select_one('link[rel=canonical]'))
            self.assertIn('noindex', doc.select_one('meta[name=robots]')['content'])
        self.assertFalse((self.site / 'sitemap.xml').exists())

    def test_all_static_responsive_and_runtime_assets(self):
        used = references(self.site, list(self.settings['pages']), self.settings['dynamic_assets'])
        self.assertTrue(any(p.name == 'hero-builder.webp' for p in used))
        self.assertTrue(any(p.name == 'hero-innovator.webp' for p in used))
        self.assertTrue(any(p.name == 'healthcare-v2-1280.webp' for p in used))
        self.assertTrue(any(p.name == 'dm-sans-latin.woff2' for p in used))
        self.assertEqual(json.loads((self.site / 'build-manifest.json').read_text())['unreferenced_assets_for_review'], [])

    def test_reference_escape_rejected(self):
        with self.assertRaises(ValueError):
            local_target(self.site, self.site, '../../../README.md')

    def test_clean_navigation(self):
        for page in self.settings['pages']:
            doc = BeautifulSoup((self.site / page).read_text(), 'html.parser')
            self.assertFalse(any('index.html' in a['href'] for a in doc.select('a[href]')))

    def test_endpoint_policy(self):
        self.assertIn('https://api.example.test', security_headers('https://api.example.test/inquiry')['Content-Security-Policy'])
        with self.assertRaises(ValueError):
            security_headers('http://api.example.test/inquiry')


@unittest.skipIf(os.environ.get('FORU_SKIP_HTTP_TESTS') == '1', 'Local HTTP tests explicitly disabled in restricted runtime')
class HTTPChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.site = ROOT / 'build/foru'
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), partial(server_module.SiteHandler, directory=str(cls.site)))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = 'http://127.0.0.1:' + str(cls.server.server_port)

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def test_legacy_and_slashless_aliases_redirect_once(self):
        class NoRedirect(HTTPRedirectHandler):
            def redirect_request(self, *args):
                return None

        opener = build_opener(NoRedirect)
        for alias in ('/foru.services/build/foru/industries/index.html',
                      '/build/foru/industries', '/industries'):
            with self.subTest(alias=alias):
                with self.assertRaises(HTTPError) as error:
                    opener.open(self.base + alias + '?source=old')
                with error.exception as redirect:
                    self.assertEqual(redirect.code, 301)
                    target = redirect.headers['Location']
                self.assertEqual(target, '/industries/?source=old')
                with opener.open(self.base + target) as response:
                    self.assertEqual(response.status, 200)

    def test_gzip_and_security_headers(self):
        with urlopen(Request(self.base + '/', headers={'Accept-Encoding': 'gzip'})) as r:
            self.assertEqual(r.headers['Content-Encoding'], 'gzip')
            self.assertEqual(gzip.decompress(r.read()), (self.site / 'index.html').read_bytes())
            self.assertEqual(r.headers['X-Content-Type-Options'], 'nosniff')
            self.assertIn("script-src 'self'", r.headers['Content-Security-Policy'])
            self.assertIn('noindex', r.headers['X-Robots-Tag'])

    def test_etag_revalidation(self):
        with urlopen(self.base + '/assets/foru/js/foru-ui.js') as r:
            etag = r.headers['ETag']
        with self.assertRaises(HTTPError) as error:
            urlopen(Request(self.base + '/assets/foru/js/foru-ui.js', headers={'If-None-Match': etag}))
        self.assertEqual(error.exception.code, 304)

    def test_missing_pages_and_private_source_not_exposed(self):
        for path in ['/nonexistent/', '/src/index.html', '/docs/', '/scripts/', '/assets/', '/.env', '/_headers']:
            with self.subTest(path=path), self.assertRaises(HTTPError) as error:
                urlopen(self.base + path)
            self.assertEqual(error.exception.code, 404)



if __name__ == '__main__':
    unittest.main(verbosity=2)
