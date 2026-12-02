"""Serve only the built FORU site on localhost, with clean URLs and safe legacy redirects."""
import argparse
from functools import partial
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from urllib.parse import unquote, urlsplit

from foru_site.hosting import redirects, security_headers

ROOT = Path(__file__).resolve().parents[1]


class SiteHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, directory, **kwargs):
        self.site_root = Path(directory)
        self.settings = json.loads((ROOT / 'site.config.json').read_text())
        self.rules = redirects(self.settings['pages'], self.settings['legacy_prefixes'])
        self.encoded = False
        super().__init__(*args, directory=directory, **kwargs)

    def list_directory(self, path):
        self.send_error(404)
        return None

    def send_head(self):
        self.encoded = False
        parsed = urlsplit(self.path)
        path = unquote(parsed.path)
        if path in self.rules:
            self.send_response(301)
            self.send_header('Location', self.rules[path] + ('?' + parsed.query if parsed.query else ''))
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None
        for prefix in self.settings['legacy_prefixes']:
            if path.startswith(prefix + 'assets/'):
                self.send_response(301)
                self.send_header('Location', '/' + path[len(prefix):] + ('?' + parsed.query if parsed.query else ''))
                self.send_header('Content-Length', '0')
                self.end_headers()
                return None
        if any(part.startswith('.') or part == '..' for part in path.split('/') if part) or path.startswith(('/_headers', '/_redirects')):
            self.send_error(404)
            return None
        translated = Path(self.translate_path(path))
        if not translated.resolve().is_relative_to(self.site_root.resolve()):
            self.send_error(404)
            return None
        if translated.is_dir() and not path.endswith('/'):
            self.send_response(301)
            self.send_header('Location', path + '/' + ('?' + parsed.query if parsed.query else ''))
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None
        if translated.is_dir():
            translated /= 'index.html'
        if not translated.is_file():
            self.send_error(404)
            return None
        self.original_type = self.guess_type(str(translated))
        encodings = []
        for entry in self.headers.get('Accept-Encoding', '').split(','):
            fields = entry.strip().split(';')
            try:
                quality = next((float(v.strip()[2:]) for v in fields[1:] if v.strip().startswith('q=')), 1)
            except ValueError:
                quality = 0
            if quality > 0:
                encodings.append(fields[0])
        compressed = translated.with_name(translated.name + '.gz')
        if 'gzip' in encodings and compressed.is_file():
            self.encoded = True
            translated = compressed
        etag = '"' + hashlib.sha256(translated.read_bytes()).hexdigest()[:24] + '"'
        if self.headers.get('If-None-Match') == etag:
            self.send_response(304)
            self.send_header('ETag', etag)
            self.end_headers()
            return None
        stream = translated.open('rb')
        self.send_response(200)
        self.send_header('Content-Type', self.original_type)
        self.send_header('Content-Length', str(translated.stat().st_size))
        self.send_header('ETag', etag)
        self.end_headers()
        return stream

    def end_headers(self):
        # This server is deliberately a noindex local preview, even with production files.
        for name, value in security_headers(self.settings.get('inquiry_endpoint'), preview=True, turnstile=bool(self.settings.get('turnstile_site_key'))).items():
            self.send_header(name, value)
        self.send_header('Vary', 'Accept-Encoding')
        if self.encoded:
            self.send_header('Content-Encoding', 'gzip')
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        self.encoded = False
        page = self.site_root / '404.html'
        if code == 404 and page.is_file():
            data = page.read_bytes()
            self.send_response(404)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            if self.command != 'HEAD':
                self.wfile.write(data)
        else:
            super().send_error(code, message, explain)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--directory', choices=['build/foru', 'dist/foru'], default='build/foru')
    args = parser.parse_args()
    directory = ROOT / args.directory
    if not (directory / 'index.html').is_file():
        parser.exit(1, 'Build the site first: python3 scripts/build-public.py\n')
    try:
        server = ThreadingHTTPServer(('127.0.0.1', args.port), partial(SiteHandler, directory=str(directory)))
    except OSError as error:
        parser.exit(1, f'Cannot start local server: {error}. Try --port 8001.\n')
    print(f'FORU preview: http://localhost:{args.port}/ (legacy page URLs redirect here)', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
