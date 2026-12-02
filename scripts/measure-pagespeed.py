"""Save actual public PageSpeed API results, including unavailable/error status, without guessing scores."""
from datetime import datetime, timezone
import json
import sys
from pathlib import Path
from urllib.request import urlopen
from urllib.error import HTTPError, URLError
root=Path(__file__).resolve().parents[1]/'reports'
root.mkdir(parents=True,exist_ok=True)
failures=0
for strategy in ['mobile','desktop']:
    url='https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=https%3A%2F%2Fforu.services%2F&strategy='+strategy+'&category=performance&category=seo&category=accessibility&category=best-practices'
    try:
        with urlopen(url,timeout=55) as response:result=json.load(response)
        if 'lighthouseResult' not in result:raise ValueError('Missing Lighthouse result')
        (root/('pagespeed-'+strategy+'.json')).write_text(json.dumps(result,indent=2)+'\n')
        print(strategy,json.dumps({k:v.get('score') for k,v in result['lighthouseResult']['categories'].items()}))
    except (HTTPError,URLError,TimeoutError,OSError,ValueError) as e:
        failures+=1
        result={'result':'BLOCKED','strategy':strategy,'checked_at':datetime.now(timezone.utc).isoformat(),'error_type':type(e).__name__,'http_status':getattr(e,'code',None)}
        (root/('pagespeed-'+strategy+'.json')).write_text(json.dumps(result,indent=2)+'\n');print(strategy,'BLOCKED',result['error_type'])

sys.exit(1 if failures else 0)
