import test from 'node:test';import assert from 'node:assert/strict';import {handleInquiry} from '../../functions/api/inquiry.js';
const payload={fullName:'Audit Sample',email:'audit@example.test',service:'Website Development',description:'Synthetic consultation for local tests only.',turnstileToken:'mock-token'};
function setup(){const map=new Map();return {SITE_ORIGIN:'https://foru.example.test',TURNSTILE_SECRET:'test',RESEND_API_KEY:'test',INQUIRY_TO:'recipient@example.test',INQUIRY_FROM:'sender@example.test',GUARD_SALT:'test-salt',INQUIRY_GUARD:{get:async(k,type)=>type==='json'?JSON.parse(map.get(k)||'null'):map.get(k),put:async(k,v)=>map.set(k,v)}};}
function request(body=payload,headers={}){return new Request('https://foru.example.test/api/inquiry',{method:'POST',headers:{Origin:'https://foru.example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1','Idempotency-Key':'12345678-1234-1234-1234-123456789abc',...headers},body:JSON.stringify(body)});}
const success=async url=>Response.json(url.includes('siteverify')?{success:true,hostname:'foru.example.test',action:'inquiry'}:{id:'provider-test-id'});
test('provider acceptance returns explicit 202; repeat does not send twice',async()=>{const env=setup();let calls=0;const transport=async(...a)=>{calls++;return success(...a)};const a=await handleInquiry(request(),env,transport);assert.equal(a.status,202);assert.equal((await a.json()).accepted,true);await handleInquiry(request(),env,transport);assert.equal(calls,3)});
for(const [label,body,headers,status] of [['missing name',{...payload,fullName:''},{},400],['long input',{...payload,fullName:'a'.repeat(121)},{},400],['email CRLF',{...payload,email:'a@b.test\r\nBcc: x@y.test'},{},400],['missing bot',{...payload,turnstileToken:''},{},403],['foreign origin',payload,{Origin:'https://attacker.example'},403],['wrong content type',payload,{'Content-Type':'text/plain'},415]])test(label,async()=>assert.equal((await handleInquiry(request(body,headers),setup(),success)).status,status));
test('missing bindings fail closed',async()=>assert.equal((await handleInquiry(request(),{},success)).status,503));
test('provider failure never accepted',async()=>{const r=await handleInquiry(request(),setup(),async url=>url.includes('siteverify')?success(url):new Response('',{status:500}));assert.equal(r.status,502);assert.equal((await r.json()).ok,false)});
test('invalid provider response never accepted',async()=>assert.equal((await handleInquiry(request(),setup(),async url=>url.includes('siteverify')?success(url):Response.json({}))).status,502));
test('forged challenge fails',async()=>assert.equal((await handleInquiry(request(),setup(),async()=>Response.json({success:false}))).status,403));
test('timeouts safe error',async()=>assert.equal((await handleInquiry(request(),setup(),async()=>{throw Error('private detail')})).status,503));
test('bounded rate limit',async()=>{const env=setup();for(let i=0;i<5;i++)await handleInquiry(request(),env,success);assert.equal((await handleInquiry(request(),env,success)).status,429)});
test('streamed body size enforced',async()=>assert.equal((await handleInquiry(request({...payload,description:'a'.repeat(17000)}),setup(),success)).status,413));
test('multiple email at-signs rejected',async()=>assert.equal((await handleInquiry(request({...payload,email:'a@b@c.test'}),setup(),success)).status,400));
test('challenge hostname mismatch rejected',async()=>assert.equal((await handleInquiry(request(),setup(),async()=>Response.json({success:true,hostname:'other.example',action:'inquiry'}))).status,403));
test('unapproved service rejected',async()=>assert.equal((await handleInquiry(request({...payload,service:'unapproved'}),setup(),success)).status,400));
test('object fields rejected without prototype mutation',async()=>assert.equal((await handleInquiry(request({...payload,fullName:{constructor:'unsafe'}}),setup(),success)).status,400));

test('welcome goes to the visitor after staff notification and can retry safely', async () => {
  const env = setup();
  const mail = [];
  const transport = async (url, options) => {
    if (url.includes('siteverify')) return success(url);
    mail.push({key: options.headers['Idempotency-Key'], ...JSON.parse(options.body)});
    return mail.length === 2 ? new Response('', {status: 503}) : success(url);
  };
  assert.equal((await handleInquiry(request(), env, transport)).status, 502);
  const response = await handleInquiry(request(), env, transport);
  assert.equal(response.status, 202);
  assert.deepEqual(mail.map(item => item.to), [[env.INQUIRY_TO], [payload.email], [env.INQUIRY_TO], [payload.email]]);
  assert.equal(mail[0].key, mail[2].key);
  assert.equal(mail[1].key, mail[3].key);
  assert.notEqual(mail[0].key, mail[1].key);
  const {reference} = await response.json();
  assert.ok(mail[1].text.includes(reference));
  assert.ok(mail[1].html.includes(reference));
  assert.ok(mail[1].html.includes(payload.service));
  assert.ok(mail[1].html.includes('https://foru.services/assets/foru/images/foru-welcome-reveal.gif'));
  assert.equal(mail[1].html, mail[3].html);
});
