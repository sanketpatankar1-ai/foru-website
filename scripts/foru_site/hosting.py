"""Portable host policy. Local server and generated Cloudflare Pages files share it."""
from urllib.parse import urlsplit
from .seo import route


def security_headers(endpoint=None, preview=False, turnstile=False):
    connections = "'self'"
    if endpoint and endpoint != "/api/inquiry":
        if any(char.isspace() or ord(char) < 32 for char in endpoint):
            raise ValueError('Inquiry endpoint cannot contain whitespace or control characters.')
        u = urlsplit(endpoint)
        if u.scheme != 'https' or not u.netloc or u.username or u.password:
            raise ValueError('Inquiry endpoint must be a public HTTPS URL without credentials.')
        connections += ' ' + u.scheme + '://' + u.netloc
    headers = {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Permitted-Cross-Domain-Policies': 'none',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src " + connections + "; media-src 'none'; worker-src 'none'; manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
        'Cache-Control': 'public, max-age=0, must-revalidate',
    }
    if preview:
        headers['X-Robots-Tag'] = 'noindex, nofollow'
    if turnstile:
        headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace("script-src 'self';", "script-src 'self' https://challenges.cloudflare.com;") + "; frame-src https://challenges.cloudflare.com"
    return headers


def redirects(pages, prefixes):
    result = {}
    for page in pages:
        target = route(page)
        result['/' + page] = target
        if target != '/':
            result[target.rstrip('/')] = target
        for prefix in prefixes:
            result[prefix + page] = target
            directory = prefix + page.removesuffix('index.html')
            result[directory] = target
            result[directory.rstrip('/')] = target
    return result


def write_host_files(root, settings, production):
    headers = security_headers(settings.get('inquiry_endpoint'), not production, bool(settings.get('turnstile_site_key')))
    (root / '_headers').write_text('/*\n' + ''.join(f'  {k}: {v}\n' for k, v in headers.items()))
    rules = redirects(settings['pages'], settings['legacy_prefixes'])
    asset_rules = ''.join(f'{prefix}assets/* /assets/:splat 301\n' for prefix in settings['legacy_prefixes'])
    (root / '_redirects').write_text(''.join(f'{source} {target} 301\n' for source, target in rules.items()) + asset_rules)
