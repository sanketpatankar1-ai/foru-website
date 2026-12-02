"""Read-only production checks. Writes evidence, never submits inquiries or changes accounts."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen, build_opener, HTTPRedirectHandler
from urllib.parse import urljoin
from xml.etree import ElementTree as ET
from bs4 import BeautifulSoup
from foru_site.seo import route
ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://foru.services'
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args): return None

def fetch(url, follow=True):
    try:
        opener = build_opener() if follow else build_opener(NoRedirect)
        with opener.open(Request(url,headers={'User-Agent':'FORU-Release-Audit/1.0'}),timeout=15) as r:
            return {'url':url,'final_url':r.url,'status':r.status,'headers':dict(r.headers)},r.read().decode('utf-8',errors='replace')
    except HTTPError as e:
        return {'url':url,'status':e.code,'headers':dict(e.headers)},e.read().decode('utf-8',errors='replace')
    except (URLError,TimeoutError,OSError) as e:
        return {'url':url,'status':None,'result':'BLOCKED','error_type':type(e).__name__},''

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--report',type=Path,default=ROOT/'reports/live-verification.json');args=parser.parse_args();args.report.parent.mkdir(parents=True,exist_ok=True)
    settings=json.loads((ROOT/'site.config.json').read_text());rows=[]
    for page,meta in settings['pages'].items():
        url=ORIGIN+route(page);r,body=fetch(url);issues=[]
        if r['status'] is not None:
            if r['status']!=200: issues.append('expected HTTP 200')
            d=BeautifulSoup(body,'html.parser');canonical=d.select_one('link[rel=canonical]')
            if not canonical or canonical.get('href')!=url:issues.append('incorrect canonical')
            if not d.title or d.title.get_text()!=meta['title']:issues.append('unexpected title / old deployment')
            desc=d.select_one('meta[name=description]')
            if not desc or desc.get('content')!=meta['description']:issues.append('unexpected description / old deployment')
            robots=d.select_one('meta[name=robots]');directives=(robots.get('content','') if robots else '').lower()
            if meta['indexable'] and ('noindex' in directives or not robots):issues.append('missing or noindex robots')
            h={k.lower():v for k,v in r.get('headers',{}).items()}
            if meta['indexable'] and 'noindex' in h.get('x-robots-tag','').lower():issues.append('header noindex')
            if h.get('x-content-type-options')!='nosniff' or not h.get('content-security-policy'):issues.append('missing security headers')
            if len(d.select('h1'))!=1 or d.select('img:not([alt])'):issues.append('heading/alt regression')
            scripts=d.select('script[type="application/ld+json"]')
            if not scripts:issues.append('missing JSON-LD')
            for script in scripts:
                try:json.loads(script.string or script.get_text())
                except ValueError:issues.append('invalid JSON-LD')
            r['result']='FAIL' if issues else 'PASS'
        r['issues']=issues;rows.append(r)
    for path,expected in [('/robots.txt',200),('/sitemap.xml',200),('/missing-seo-release-check/',404),('/docs/seo/SEO_AUDIT.md',404),('/src/index.html',404),('/.env',404),('/_headers',404),('/build-manifest.json',404),('/api/inquiry',405)]:
        r,body=fetch(ORIGIN+path);issues=[]
        if r['status'] is not None:
            if r['status']!=expected:issues.append(f'expected HTTP {expected}')
            if path=='/robots.txt' and ('Sitemap: '+ORIGIN+'/sitemap.xml' not in body or 'Disallow: /\n' in body):issues.append('incorrect robots')
            if path=='/sitemap.xml':
                try:
                    urls=[n.text for n in ET.fromstring(body).iter() if n.tag.endswith('}loc')]
                    wanted={ORIGIN+route(p) for p,m in settings['pages'].items() if m['indexable']}
                    if len(urls)!=len(set(urls)) or set(urls)!=wanted:issues.append('incorrect sitemap inventory')
                except ET.ParseError:issues.append('invalid sitemap XML')
            r['result']='FAIL' if issues else 'PASS'
        r['issues']=issues;rows.append(r)
    for url,target in [
        ('http://foru.services/', ORIGIN+'/'),
        ('http://foru.services/index.html?source=old', ORIGIN+'/?source=old'),
        ('https://www.foru.services/', ORIGIN+'/'),
        (ORIGIN+'/index.html', ORIGIN+'/'),
        (ORIGIN+'/build/foru/about-us/index.html?source=old', ORIGIN+'/about-us/?source=old'),
        (ORIGIN+'/services/saas-development', ORIGIN+'/services/saas-development/'),
    ]:
        r,_=fetch(url,False)
        if r['status'] is not None:
            h={k.lower():v for k,v in r.get('headers',{}).items()}
            location = h.get('location')
            r['result']='PASS' if r['status'] in (301,308) and location and urljoin(url, location)==target else 'FAIL'
            r['issues'] = [] if r['result'] == 'PASS' else [f'expected one permanent redirect to {target}']
        rows.append(r)
    report={'checked_at':datetime.now(timezone.utc).isoformat(),'checks':rows,'verified_crawler_identity':'NOT TESTED: ordinary HTTP audit is not Googlebot/OAI identity verification','internal_links':'Use local check-seo.py for complete link/fragment validation; edge checks cover routes in this report.'}
    args.report.write_text(json.dumps(report,indent=2)+'\n')
    counts={s:sum(r.get('result')==s for r in rows) for s in ['PASS','FAIL','BLOCKED']};print(json.dumps(counts))
    sys.exit(1 if counts['FAIL'] or counts['BLOCKED'] else 0)
if __name__=='__main__':main()
