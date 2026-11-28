import http.server, socketserver, socket, json, os, hashlib
PORT = 8080
ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
DATA = os.path.join(ROOT, "data", "responses.jsonl")

def local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1)); return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"
    finally:
        s.close()
IP = local_ip()

class H(http.server.SimpleHTTPRequestHandler):
    def _json(self, obj, code=200):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        if self.path == "/api/info":
            return self._json({"ip": IP, "port": PORT, "url": f"http://{IP}:{PORT}/index.html#eleve"})
        if self.path == "/api/responses":
            rows = []
            if os.path.exists(DATA):
                rows = [json.loads(l) for l in open(DATA, encoding="utf-8") if l.strip()]
            return self._json(rows)
        return super().do_GET()
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        try:
            r = json.loads(self.rfile.read(n))
        except Exception:
            return self._json({"error": "json"}, 400)
        raw = r.pop("codeRaw", "").strip().upper()
        r["codeHash"] = hashlib.sha256(raw.encode()).hexdigest()
        os.makedirs(os.path.dirname(DATA), exist_ok=True)
        with open(DATA, "a", encoding="utf-8") as f:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
        return self._json({"ok": True})
    def do_DELETE(self):
        h = self.path.split("h=")[-1]
        if os.path.exists(DATA):
            keep = [l for l in open(DATA, encoding="utf-8") if h not in l]
            open(DATA, "w", encoding="utf-8").writelines(keep)
        return self._json({"ok": True})
    def log_message(self, *a):
        pass

socketserver.TCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(("0.0.0.0", PORT), H) as s:
    print(f"\n QVCJ Lab & Field\n  PC     : http://localhost:{PORT}\n  Eleves : http://{IP}:{PORT}/index.html#eleve\n  (QR code dans l'onglet Collecte)\n")
    s.serve_forever()
