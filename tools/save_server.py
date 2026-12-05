"""Local server for tools/asset-studio.html.

Serves the site from the project folder and lets the studio page save the
images it renders into assets/img/. Listens on 127.0.0.1 only.

    python tools/save_server.py 8766
    then open http://127.0.0.1:8766/tools/asset-studio.html
"""
import http.server
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'img')
SAFE_NAME = re.compile(r'^[a-z0-9-]+\.(webp|png)$')


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_POST(self):
        url = urllib.parse.urlparse(self.path)
        name = urllib.parse.parse_qs(url.query).get('name', [''])[0]
        if url.path != '/__save' or not SAFE_NAME.match(name):
            self.send_error(400, 'expected /__save?name=<file>.webp|png')
            return
        length = int(self.headers.get('Content-Length', 0))
        if length <= 0 or length > 20 * 1024 * 1024:
            self.send_error(400, 'bad size')
            return
        data = self.rfile.read(length)
        os.makedirs(OUT, exist_ok=True)
        with open(os.path.join(OUT, name), 'wb') as f:
            f.write(data)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'ok')


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
    print(f'Serving {ROOT} on http://127.0.0.1:{port}')
    http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
