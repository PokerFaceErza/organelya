"""gorsel_uret.html sayfasını açar ve orada üretilen resimleri gorsel/3b klasörüne kaydeder.

Kullanım (proje klasöründe):  python3 araclar/gorsel_uret.py
Sonra http://localhost:8766/araclar/gorsel_uret.html adresini Chrome'da açın. Yalnızca bu bilgisayardan erişilebilir.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
HEDEF = KOK / "gorsel" / "3b"


class Sunucu(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        ad = Path(self.path).name
        veri = self.rfile.read(int(self.headers["Content-Length"]))
        # Yalnızca gerçek WebP dosyaları kabul edilir.
        tamam = self.path.startswith("/kaydet/") and ad.endswith(".webp") and veri[8:12] == b"WEBP"
        if tamam:
            HEDEF.mkdir(parents=True, exist_ok=True)
            (HEDEF / ad).write_bytes(veri)
        self.send_response(200 if tamam else 400)
        self.end_headers()

    def log_message(self, *_):
        pass


print("Açın: http://localhost:8766/araclar/gorsel_uret.html")
ThreadingHTTPServer(("127.0.0.1", 8766), partial(Sunucu, directory=str(KOK))).serve_forever()
