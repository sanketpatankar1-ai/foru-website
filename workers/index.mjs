/* Workers adapter: reuse the reviewed inquiry contract; no credentials in this module. */
import {onRequest} from '../functions/api/inquiry.js';
import settings from '../site.config.json' with {type:'json'};
const origin = settings.production_origin;
const route = page => page === 'index.html' ? '/' : '/' + page.replace(/index\.html$/, '');

// Build route aliases once per Worker isolate, not once per request.
const redirects = new Map();
for (const page of Object.keys(settings.pages)) {
  const clean = route(page);
  redirects.set('/' + page, clean);
  if (clean !== '/') redirects.set(clean.slice(0, -1), clean);
  for (const prefix of settings.legacy_prefixes) {
    redirects.set(prefix + page, clean);
    const directory = prefix + page.replace(/index\.html$/, '');
    redirects.set(directory, clean);
    redirects.set(directory.replace(/\/$/, ''), clean);
  }
}

export function securityHeaders(preview = false) {
  let connections = "'self'";
  const endpoint = settings.inquiry_endpoint;
  if (endpoint && endpoint !== '/api/inquiry') connections += ' ' + new URL(endpoint).origin;
  let csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src " + connections + "; media-src 'none'; worker-src 'none'; manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
  if (settings.turnstile_site_key) csp = csp.replace("script-src 'self';", "script-src 'self' https://challenges.cloudflare.com;") + '; frame-src https://challenges.cloudflare.com';
  return {
    'X-Content-Type-Options':'nosniff', 'X-Frame-Options':'DENY',
    'Cross-Origin-Resource-Policy':'same-origin', 'X-Permitted-Cross-Domain-Policies':'none',
    'Referrer-Policy':'strict-origin-when-cross-origin',
    'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy':csp,
    ...(preview ? {'X-Robots-Tag':'noindex, nofollow'} : {})
  };
}
function protect(response, preview, noStore = false) {
  const headers = new Headers(response.headers);
  for (const [key,value] of Object.entries(securityHeaders(preview))) {
    // Keep the inquiry handler's stricter CSP and privacy headers.
    if (!headers.has(key)) headers.set(key,value);
  }
  if (preview) headers.set('X-Robots-Tag','noindex, nofollow');
  headers.set('Cache-Control',noStore || preview ? 'no-store' : 'public, max-age=0, must-revalidate');
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
const missing = preview => protect(new Response('Not found',{status:404}),preview,true);

export default {
  async fetch(request, env) {
    // An omitted/misspelled environment fails closed as a non-indexable preview.
    const preview = env.DEPLOYMENT_ENV !== 'production';
    const url = new URL(request.url);
    if (!preview && (!['foru.services', 'www.foru.services'].includes(url.hostname) || url.port)) return missing(true);
    let path;
    try { path = decodeURIComponent(url.pathname); } catch { return missing(preview); }
    let target = redirects.get(path);
    for (const prefix of settings.legacy_prefixes) {
      if (path.startsWith(prefix + 'assets/')) target = '/assets/' + path.slice((prefix + 'assets/').length);
    }
    // Resolve protocol, host, directory slash and index aliases in a single hop.
    const differentOrigin = !preview && url.origin !== origin;
    if (differentOrigin || (target && target !== url.pathname)) {
      const canonical = new URL(target || url.pathname, preview ? url.origin : origin);
      canonical.search = url.search;
      return protect(Response.redirect(canonical.href, differentOrigin ? 308 : 301), preview);
    }
    if (url.pathname === '/api/inquiry') {
      if (preview || env.SITE_ORIGIN !== origin) return protect(Response.json({ok:false,code:'NOT_CONFIGURED'},{status:503}),preview,true);
      return protect(await onRequest({request,env}),false,true);
    }
    if (url.pathname.startsWith('/api/')) return missing(preview);
    if (preview && path === '/robots.txt') return protect(new Response('User-agent: *\nDisallow: /\n',{headers:{'Content-Type':'text/plain; charset=utf-8'}}),true);
    if (preview && ['/sitemap.xml', '/llms.txt', '/llms-full.txt'].includes(path)) return missing(true);
    if (!['GET','HEAD'].includes(request.method)) return protect(new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}}),preview,true);
    if (path.split('/').some(part=>part.startsWith('.')) || /^\/(?:docs|src|scripts|tests|workers|functions|build|dist)(?:\/|$)/i.test(path)
        || /^\/(?:_headers|_redirects|build-manifest\.json|site\.config\.json|publication\.json|wrangler(?:\..*)?)$/i.test(path)
        || /\.gz$/i.test(path)) return missing(preview);
    if (!env.ASSETS?.fetch) return protect(new Response('Service unavailable',{status:503}),preview,true);
    try {
      return protect(await env.ASSETS.fetch(request),preview);
    } catch {
      return protect(new Response('Service unavailable',{status:503}),preview,true);
    }
  }
};
