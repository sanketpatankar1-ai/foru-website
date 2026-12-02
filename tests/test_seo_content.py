"""Search metadata must describe real server-delivered page content."""
import json
from pathlib import Path
import sys
import unittest

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from foru_site.content import enhance_content
from foru_site.seo import update_head
from foru_site.templates import read_page


class ContentMetadataChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.settings = json.loads((ROOT / 'site.config.json').read_text())

    def document(self, page, production=True):
        doc = BeautifulSoup(read_page(ROOT / 'src', page), 'html.parser')
        enhance_content(doc, page, self.settings)
        update_head(doc, page, self.settings, production, self.settings['production_origin'] if production else None)
        return doc

    def test_service_answers_match_visible_content_and_metadata(self):
        for page in self.settings['pages']:
            if not page.startswith('services/'):
                continue
            with self.subTest(page=page):
                doc = self.document(page)
                heading = doc.select_one('.foru-reference-overview h2')
                self.assertTrue(heading.get_text(strip=True).endswith('?'))
                words = heading.find_next_sibling('p').get_text(' ', strip=True).split()
                self.assertTrue(40 <= len(words) <= 60)
                graph = json.loads(doc.select_one('script[type="application/ld+json"]').string)['@graph']
                faq = next(node for node in graph if node['@type'] == 'FAQPage')
                questions = [
                    (detail.summary.get_text(' ', strip=True), detail.div.get_text(' ', strip=True))
                    for detail in doc.select('.foru-service-faq > details')
                ]
                self.assertEqual(
                    [(q['name'], q['acceptedAnswer']['text']) for q in faq['mainEntity']], questions
                )
                webpage = next(node for node in graph if node['@type'] == 'WebPage')
                self.assertEqual(webpage['dateModified'], doc.select_one('main time')['datetime'])

    def test_homepage_keeps_visible_faq_without_retired_search_markup(self):
        doc = self.document('index.html')
        graph = json.loads(doc.select_one('script[type="application/ld+json"]').string)['@graph']
        self.assertTrue(doc.select('#faqs .faq_item .faq_question'))
        self.assertTrue(doc.select('#faqs .faq_item .faq_answer'))
        self.assertNotIn('FAQPage', {node['@type'] for node in graph})

    def test_breadcrumbs_related_links_and_team_bio_are_in_initial_html(self):
        page = 'services/website-development/index.html'
        doc = self.document(page)
        crumbs = doc.select('nav[aria-label="Breadcrumb"] li')
        self.assertEqual(crumbs[-1].get_text(' ', strip=True), doc.h1.get_text(' ', strip=True))
        self.assertEqual(crumbs[-1]['aria-current'], 'page')
        self.assertEqual(len(doc.select('nav[aria-label="Related services"] a[href]')), 2)
        self.assertIn('Sanket Patankar', doc.select_one('.foru-team-bio').get_text())
        graph = json.loads(doc.select_one('script[type="application/ld+json"]').string)['@graph']
        webpage = next(node for node in graph if node['@type'] == 'WebPage')
        self.assertEqual(webpage['author']['@id'], 'https://foru.services/#organization')

    def test_public_pages_are_indexable_but_legal_drafts_and_previews_are_not(self):
        legal_drafts = {'privacypolicy/index.html', 'tnc/index.html'}
        for page in self.settings['pages']:
            with self.subTest(page=page):
                doc = self.document(page)
                self.assertEqual('noindex' in doc.select_one('meta[name="robots"]')['content'],
                                 page in legal_drafts)
        preview = self.document('index.html', production=False)
        self.assertIn('noindex', preview.select_one('meta[name="robots"]')['content'])
        self.assertIsNone(preview.select_one('link[rel="canonical"]'))


if __name__ == '__main__':
    unittest.main()
