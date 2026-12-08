import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import worker, {securityHeaders} from '../../workers/index.mjs';
const env = {DEPLOYMENT_ENV:'production',SITE_ORIGIN:'https://foru.services',ASSETS:{fetch:async request=>new Response(new URL(request.url).pathname === '/not-found/'?'Missing':'Asset',{status:new URL(request.url).pathname === '/not-found/'?404:200})}};
const req = path=>new Request('https://foru.services'+path);
test('existing security policy retained across Python and Worker',()=>{
  const expected=JSON.parse(execFileSync('python3',['-c',"import sys,json;sys.path.insert(0,'scripts');from foru_site.hosting import security_headers;s=json.load(open('site.config.json'));print(json.dumps(security_headers(s.get('inquiry_endpoint'),False,bool(s.get('turnstile_site_key')))))"],{encoding:'utf8'}));
  delete expected['Cache-Control']; assert.deepEqual(securityHeaders(),expected);
});
test('public asset served with security and revalidation',async()=>{
 const r=await worker.fetch(req('/'),env);assert.equal(r.status,200);assert.equal(r.headers.get('X-Frame-Options'),'DENY');assert.match(r.headers.get('Content-Security-Policy'),/script-src 'self'/);assert.equal(r.headers.get('X-Robots-Tag'),null);assert.match(r.headers.get('Cache-Control'),/must-revalidate/);
});
test('asset binding 404 remains 404',async()=>assert.equal((await worker.fetch(req('/not-found/'),env)).status,404));
for(const path of ['/docs/seo/SEO_AUDIT.md','/src/index.html','/.env','/%2ed ev'.replace(' ',''),'/_headers','/build-manifest.json','/site.config.json','/workers/index.mjs','/assets/file.js.gz'])test('private path blocked: '+path,async()=>assert.equal((await worker.fetch(req(path),env)).status,404));
for(const [url,target,status] of [
 ['http://foru.services/services/saas-development/?q=x','https://foru.services/services/saas-development/?q=x',308],
 ['https://www.foru.services/about-us/?q=x','https://foru.services/about-us/?q=x',308],
 ['https://foru.services/index.html?q=x','https://foru.services/?q=x',301],
 ['https://foru.services/build/foru/about-us/index.html?q=x','https://foru.services/about-us/?q=x',301]
])test('canonical redirect '+url,async()=>{const r=await worker.fetch(new Request(url),env);assert.equal(r.status,status);assert.equal(r.headers.get('Location'),target)});
test('unknown production host blocked and noindex',async()=>{const r=await worker.fetch(new Request('https://website.example.workers.dev/'),env);assert.equal(r.status,404);assert.match(r.headers.get('X-Robots-Tag'),/noindex/)});
test('preview is noindex even with production assets; robots disallows and sitemap unavailable',async()=>{
 const preview={...env,DEPLOYMENT_ENV:'preview'};
 assert.match((await worker.fetch(req('/'),preview)).headers.get('X-Robots-Tag'),/noindex/);
 assert.match(await (await worker.fetch(req('/robots.txt'),preview)).text(),/Disallow: \//);
 for (const path of ['/sitemap.xml', '/llms.txt', '/llms-full.txt']) {
   assert.equal((await worker.fetch(req(path),preview)).status,404);
   assert.equal((await worker.fetch(req(path),env)).status,200);
 }
 assert.equal((await worker.fetch(req('/api/inquiry'),preview)).status,503);
});
test('missing environment classification fails closed as preview',async()=>{assert.match((await worker.fetch(req('/'),{ASSETS:env.ASSETS})).headers.get('X-Robots-Tag'),/noindex/)});
test('inquiry uses existing contract, not static fallback',async()=>{
 assert.equal((await worker.fetch(new Request('https://foru.services/api/inquiry',{method:'POST',headers:{Origin:'https://foru.services'}}),env)).status,503);
 const r=await worker.fetch(req('/api/inquiry'),env); assert.equal(r.status,405);assert.equal((await r.json()).code,'METHOD_NOT_ALLOWED');assert.equal(r.headers.get('Cache-Control'),'no-store');assert.match(r.headers.get('Content-Security-Policy'),/default-src 'none'/);
});
test('unrecognized API, missing asset binding and unsupported method',async()=>{
 assert.equal((await worker.fetch(req('/api/missing'),env)).status,404);
 assert.equal((await worker.fetch(req('/'),{...env,ASSETS:null})).status,503);
 assert.equal((await worker.fetch(new Request('https://foru.services/',{method:'POST'}),env)).status,405);
});
test('configured adapter accepts only verified mocked provider response',async()=>{
 const storage=new Map();const configured={...env,TURNSTILE_SECRET:'local-test',RESEND_API_KEY:'local-test',INQUIRY_TO:'local@example.test',INQUIRY_FROM:'local@example.test',GUARD_SALT:'local-test',INQUIRY_GUARD:{get:async(k,type)=>type==='json'?JSON.parse(storage.get(k)||'null'):storage.get(k),put:async(k,v)=>storage.set(k,v)}};
 const saved=globalThis.fetch;let calls=0;
 globalThis.fetch=async url=>{calls++;return Response.json(url.includes('siteverify')?{success:true,hostname:'foru.services',action:'inquiry'}:{id:'mock-only'})};
 try {
   const request=new Request('https://foru.services/api/inquiry',{method:'POST',headers:{Origin:'https://foru.services','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1','Idempotency-Key':'12345678-1234-1234-1234-123456789abc'},body:JSON.stringify({fullName:'Local Test',email:'local@example.test',service:'Website Development',description:'Synthetic local mock only. No email sent.',turnstileToken:'local-mock'})});
   const r=await worker.fetch(request,configured);assert.equal(r.status,202);assert.equal((await r.json()).accepted,true);assert.equal(calls,3);assert.equal(r.headers.get('Cache-Control'),'no-store');
 } finally {globalThis.fetch=saved;}
});

for (const [input, target] of [
 ['http://www.foru.services/build/foru/services/saas-development/index.html?q=x', 'https://foru.services/services/saas-development/?q=x'],
 ['http://www.foru.services/services/website-development?q=x', 'https://foru.services/services/website-development/?q=x'],
 ['https://foru.services/about-us', 'https://foru.services/about-us/'],
 ['https://www.foru.services/index.html', 'https://foru.services/']
]) test('one-hop canonical normalization: ' + input, async () => {
 const response = await worker.fetch(new Request(input), env);
 assert.ok([301, 308].includes(response.status));
 assert.equal(response.headers.get('Location'), target);
 const final = await worker.fetch(new Request(target), env);
 assert.equal(final.status, 200);
 assert.equal(final.headers.get('Location'), null);
});
