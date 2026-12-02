/* Cloudflare Pages Function. Fail closed unless all bindings/secrets are configured. */
const limits = {fullName:120,email:254,phone:20,company:160,service:120,budget:80,description:5000};
const services = new Set(['Website Development','Custom Software Development','AI and Business Automation','Sales and Digital Marketing','Mobile App Development','SaaS Development','Cloud and Technology Solutions','UI/UX and Graphic Design']);
const reply=(status,code,extra={})=>Response.json({ok:status===202,code,...extra},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'Referrer-Policy':'no-referrer',...(status===429?{'Retry-After':'60'}:{})}});
const digest=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
export async function handleInquiry(request,env,transport=fetch){
 if(request.method!=='POST')return reply(405,'METHOD_NOT_ALLOWED');
 let origin;try{origin=new URL(env.SITE_ORIGIN);if(origin.protocol!=='https:'||origin.origin!==env.SITE_ORIGIN)throw Error();}catch{return reply(503,'NOT_CONFIGURED');}
 if(request.headers.get('Origin')!==origin.origin||new URL(request.url).origin!==origin.origin)return reply(403,'ORIGIN_REJECTED');
 if(!env.TURNSTILE_SECRET||!env.RESEND_API_KEY||!env.INQUIRY_TO||!env.INQUIRY_FROM||!env.GUARD_SALT||!env.INQUIRY_GUARD)return reply(503,'NOT_CONFIGURED');
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,'JSON_REQUIRED');
 const length=Number(request.headers.get('Content-Length'));if(length>16384)return reply(413,'BODY_TOO_LARGE');
 let text='';const reader=request.body?.getReader();if(!reader)return reply(400,'INVALID_INPUT');let size=0;const decoder=new TextDecoder();
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();return reply(413,'BODY_TOO_LARGE');}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();
 let input;try{input=JSON.parse(text);}catch{return reply(400,'INVALID_JSON');}if(!input||Array.isArray(input)||typeof input!=='object')return reply(400,'INVALID_INPUT');
 const data={};for(const [key,max] of Object.entries(limits)){const value=input[key]??'';if(typeof value!=='string'||value.length>max||/[\u0000-\u001f\u007f]/.test(key==='description'?value.replace(/[\r\n\t]/g,' '):value))return reply(400,'INVALID_INPUT');data[key]=value.trim();}
 if(data.fullName.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)||data.description.length<15||!services.has(data.service)||(data.phone&&!/^[+\d\s()-]{7,20}$/.test(data.phone)))return reply(400,'INVALID_INPUT');
 if(typeof input.turnstileToken!=='string'||!input.turnstileToken||input.turnstileToken.length>2048)return reply(403,'BOT_CHECK_REQUIRED');
 const key=request.headers.get('Idempotency-Key');if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(key||''))return reply(400,'REQUEST_KEY_REQUIRED');
 const ip=request.headers.get('CF-Connecting-IP');if(!ip)return reply(503,'EDGE_REQUIRED');
 const ipHash=await digest(env.GUARD_SALT+ip);const bucket='rate:'+ipHash+':'+Math.floor(Date.now()/60000);
 // KV limits are best-effort under concurrent/distributed access. Require edge rate rules for a hard cap.
 const count=Number(await env.INQUIRY_GUARD.get(bucket)||0);if(count>=5)return reply(429,'RATE_LIMITED');await env.INQUIRY_GUARD.put(bucket,String(count+1),{expirationTtl:120});
 const fingerprint=await digest(JSON.stringify(data));const providerKey=await digest(key+fingerprint);const duplicate='accepted:'+providerKey;const previous=await env.INQUIRY_GUARD.get(duplicate,'json');
 if(previous)return reply(202,'ACCEPTED',{accepted:true,reference:previous.reference,duplicate:true});
 const call=(url,options)=>transport(url,{...options,signal:AbortSignal.timeout(8000)});
 try{
  const verification=await call('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:input.turnstileToken,remoteip:ip,idempotency_key:key})});
  if(!verification.ok)return reply(503,'BOT_CHECK_UNAVAILABLE');const bot=await verification.json();if(bot.success!==true||bot.hostname!==origin.hostname||bot.action!=='inquiry')return reply(403,'BOT_CHECK_FAILED');
  const reference='FORU-'+providerKey.slice(0,16).toUpperCase();
  const email=await call('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':providerKey},body:JSON.stringify({from:env.INQUIRY_FROM,to:[env.INQUIRY_TO],reply_to:data.email,subject:'FORU consultation '+reference,text:Object.entries(data).map(([k,v])=>k+': '+v).join('\n\n')})});
  if(!email.ok)return reply(502,'PROVIDER_UNAVAILABLE');const result=await email.json();if(typeof result.id!=='string'||!result.id)return reply(502,'INVALID_PROVIDER_RESPONSE');
  // Provider acceptance is not proof of inbox delivery. No customer data is retained in KV.
  await env.INQUIRY_GUARD.put(duplicate,JSON.stringify({reference}),{expirationTtl:86400});
  return reply(202,'ACCEPTED',{accepted:true,reference});
 }catch{return reply(503,'TEMPORARILY_UNAVAILABLE');}
}
export async function onRequest({request,env}){try{return await handleInquiry(request,env);}catch{return reply(503,'TEMPORARILY_UNAVAILABLE');}}
