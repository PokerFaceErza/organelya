"""Oyunu internetsiz açılabilen tek bir HTML dosyasına dönüştürür.

Kullanım (proje klasöründe):  python3 araclar/tek_dosya_yap.py
Soru bankası, stil veya kod değişince yeniden çalıştırılmalıdır.
"""
import base64
import json
import re
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
oku = lambda yol: (KOK / yol.split("?")[0]).read_text(encoding="utf-8")

html = oku("index.html")
gom = lambda yol: json.dumps(json.loads(oku(yol)), ensure_ascii=False).replace("</", "<\\/")

# Tek dosyada işe yaramayan bağlantılar (uygulama simgesi, paylaşım resmi) çıkarılır.
html = re.sub(r'  <(?:link rel="(?:apple-touch-icon|manifest)"|meta (?:property="og:|name="twitter:))[^>]*>\n', '', html)
# 3B resimler de dosyanın içine gömülür (cizimler.js bunları window.GORSEL'den okur).
gorseller = {d.stem: "data:image/webp;base64," + base64.b64encode(d.read_bytes()).decode() for d in sorted((KOK / "gorsel" / "3b").glob("*.webp"))}
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: f"<style>\n{oku(m[1])}</style>", html)
html = html.replace('<script src=', f"<script>window.ICERIK = {gom('data/icerik.json')}; window.TEST = {gom('data/test.json')}; window.VAKALAR = {gom('data/vakalar.json')}; window.ICERIK_EN = {gom('data/icerik.en.json')}; window.VAKALAR_EN = {gom('data/vakalar.en.json')}; window.GORSEL = {json.dumps(gorseller)};</script>\n  <script src=", 1)
html = re.sub(r'<script src="([^"]+)"></script>', lambda m: f"<script>\n{oku(m[1])}</script>", html)

(KOK / "organelya-cevrimdisi.html").write_text(html, encoding="utf-8")
print("organelya-cevrimdisi.html hazır.")
