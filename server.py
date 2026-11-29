import http.server, socketserver, socket, json, os, hashlib, random
PORT = 8080
ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
DATA = os.path.join(ROOT, 'data', 'responses.jsonl')
SALTF = os.path.join(ROOT, 'data', 'salt.txt')
PIN = str(random.SystemRandom().randint(1000, 9999))
MAXBODY = 20000

def local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        return s.getsockname()[0]
    except Exception:
        return '127.0.0.1'
    finally:
        s.close()
IP = local_ip()

def get_salt():
    try:
        return open(SALTF, encoding='utf-8').read().strip()
    except Exception:
        return ''

class H(http.server.SimpleHTTPRequestHandler):
    def _local(self):
        return self.client_address[0] in ('127.0.0.1', '::1', '::ffff:127.0.0.1')
    def _json(self, obj, code=200):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)
    def do_GET(self):
        p = self.path.split('?')[0]
        if p == '/api/info':
            return self._json({'ip': IP, 'port': PORT, 'url': 'http://%s:%d/index.html#eleve' % (IP, PORT), 'pin': PIN if self._local() else None})
        if p == '/api/responses':
            if not self._local():
                return self._json({'error': 'local only'}, 403)
            rows = []
            if os.path.exists(DATA):
                rows = [json.loads(l) for l in open(DATA, encoding='utf-8') if l.strip()]
            return self._json(rows)
        if (p.startswith('/data/') or p.startswith('/.') or p.startswith('/tools/')) and not self._local():
            return self._json({'error': 'forbidden'}, 403)
        return super().do_GET()
    def do_POST(self):
        p = self.path.split('?')[0]
        n = int(self.headers.get('Content-Length', 0))
        if n > MAXBODY:
            return self._json({'error': 'too large'}, 413)
        try:
            r = json.loads(self.rfile.read(n))
        except Exception:
            return self._json({'error': 'json'}, 400)
        if not isinstance(r, dict):
            return self._json({'error': 'format'}, 400)
        if p == '/api/salt':
            if not self._local():
                return self._json({'error': 'local only'}, 403)
            s = str(r.get('salt', '')).strip()
            if len(s) < 6:
                return self._json({'error': 'salt too short'}, 400)
            os.makedirs(os.path.dirname(SALTF), exist_ok=True)
            with open(SALTF, 'w', encoding='utf-8') as f:
                f.write(s)
            return self._json({'ok': True})
        if p == '/api/submit':
            if str(r.pop('pin', '')) != PIN and not self._local():
                return self._json({'error': 'pin'}, 403)
            raw = str(r.pop('codeRaw', '')).strip().upper()
            r['codeHash'] = hashlib.sha256((get_salt() + ':' + raw).encode()).hexdigest()
            os.makedirs(os.path.dirname(DATA), exist_ok=True)
            with open(DATA, 'a', encoding='utf-8') as f:
                f.write(json.dumps(r, ensure_ascii=False) + chr(10))
            return self._json({'ok': True})
        return self._json({'error': 'not found'}, 404)
    def do_DELETE(self):
        if not self._local():
            return self._json({'error': 'local only'}, 403)
        p = self.path.split('?')[0]
        if p == '/api/purge':
            if os.path.exists(DATA):
                os.remove(DATA)
            return self._json({'ok': True})
        h = self.path.split('h=')[-1]
        if os.path.exists(DATA) and len(h) >= 16:
            keep = [l for l in open(DATA, encoding='utf-8') if h not in l]
            open(DATA, 'w', encoding='utf-8').writelines(keep)
        return self._json({'ok': True})
    def log_message(self, *a):
        pass

socketserver.TCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(('0.0.0.0', PORT), H) as s:
    print('')
    print(' QVCJ Lab & Field - serveur local')
    print('  Sur ce PC : http://localhost:%d' % PORT)
    print('  Eleves    : http://%s:%d  (QR code dans Accueil > Intervenant)' % (IP, PORT))
    print('  Code de session (PIN) : %s' % PIN)
    s.serve_forever()
