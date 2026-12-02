"""Regression gate must reject broken release output, without network access."""
import importlib.util
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
spec = importlib.util.spec_from_file_location('seo_gate',ROOT/'scripts/check-seo.py')
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class SEOGateChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        build_spec = importlib.util.spec_from_file_location('seo_test_build', ROOT/'scripts/build-public.py')
        builder = importlib.util.module_from_spec(build_spec)
        build_spec.loader.exec_module(builder)
        cls.builder = builder
        builder.build(production=True)

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.site = Path(self.temp.name)/'site'
        shutil.copytree(ROOT/'dist/foru',self.site)

    def tearDown(self):
        self.temp.cleanup()

    def mutate_home(self,old,new):
        path = self.site/'index.html'; data=path.read_text()
        self.assertIn(old,data)
        path.write_text(data.replace(old,new,1))

    def test_stale_origin_override_rejected(self):
        with self.assertRaisesRegex(ValueError, 'override differs'):
            self.builder.build(production=True, site_url='https://foru.service')

    def test_valid_release(self):
        self.assertEqual(gate.audit(self.site)['errors'],[])

    def test_rejects_wrong_domain_and_noindex(self):
        self.mutate_home('href="https://foru.services/" rel="canonical"','href="https://foru.service/" rel="canonical"')
        self.mutate_home('index, follow, max-image-preview:large','noindex, follow')
        errors='\n'.join(gate.audit(self.site)['errors'])
        self.assertIn('incorrect canonical',errors)
        self.assertIn('accidental noindex',errors)

    def test_rejects_broken_link_alt_and_json(self):
        path=self.site/'index.html'
        data=path.read_text().replace('</main>','<a href="/missing-release-route/">Test</a><img src="x.png"></main>',1)
        data=data.replace('"@context":','"@context" BROKEN:',1)
        path.write_text(data)
        errors='\n'.join(gate.audit(self.site)['errors'])
        for expected in ['broken link','missing image alt','structured data error']:
            self.assertIn(expected,errors)

    def test_rejects_sitemap_and_duplicate_metadata(self):
        self.mutate_home('<title>FORU | Software Development &amp; AI Automation Services</title>', '<title>About FORU | Software Development &amp; Digital Transformation</title>')
        path=self.site/'sitemap.xml'; path.write_text(path.read_text().replace('https://foru.services/','https://wrong.example/',1))
        errors='\n'.join(gate.audit(self.site)['errors'])
        self.assertIn('duplicate title',errors)
        self.assertIn('Sitemap differs',errors)

if __name__=='__main__': unittest.main()
