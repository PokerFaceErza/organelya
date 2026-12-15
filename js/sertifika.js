/*
 * sertifika.js — Başarı yüzdesine göre sertifikayı bir <canvas> üzerine çizer.
 * Yazılan isim yalnızca resme çizilir; kaydedilmez ve hiçbir yere gönderilmez.
 */
const Sertifika = (() => {
  const G = 1600, Y = 1130;
  const YAZI = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif';
  const RENK = {
    bitki: { koyu: '#2C6420', orta: '#79B857', acik: '#F3FBE9' },
    hayvan: { koyu: '#A63A30', orta: '#E98F85', acik: '#FFF3F0' }
  };

  /** SVG çizimini canvas'ta kullanılabilecek bir resme çevirir. */
  function resim(id) {
    return new Promise(tamam => {
      const im = new Image();
      im.onload = () => tamam(im);
      im.onerror = () => tamam(null);
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="-4 -4 108 108">${Cizimler.ORGANEL[id]}</svg>`);
    });
  }

  /** Kenarlık, hücre zarının çift katlı fosfolipit yapısına benzetildi. */
  function zarKenarlik(c, renk) {
    const molekul = (x, y, aci) => {
      c.save(); c.translate(x, y); c.rotate(aci);
      c.strokeStyle = renk.orta; c.lineWidth = 3;
      [-5, 5].forEach(k => { c.beginPath(); c.moveTo(k, 8); c.lineTo(k, 26); c.stroke(); });
      c.fillStyle = renk.koyu; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill();
      c.restore();
    };
    const bosluk = 48;
    for (let x = 60; x <= G - 60; x += (G - 120) / Math.round((G - 120) / 26)) {
      molekul(x, bosluk - 14, 0); molekul(x, bosluk + 42, Math.PI);
      molekul(x, Y - bosluk - 42, 0); molekul(x, Y - bosluk + 14, Math.PI);
    }
    for (let y = 122; y <= Y - 122; y += (Y - 244) / Math.round((Y - 244) / 26)) {
      molekul(bosluk - 14, y, -Math.PI / 2); molekul(bosluk + 42, y, Math.PI / 2);
      molekul(G - bosluk - 42, y, -Math.PI / 2); molekul(G - bosluk + 14, y, Math.PI / 2);
    }
  }

  /** Metin sığmazsa yazı boyutunu küçültür. */
  function sigdir(c, metin, y, boyut, kalinlik, enFazla) {
    do { c.font = `${kalinlik} ${boyut}px ${YAZI}`; boyut -= 2; } while (c.measureText(metin).width > enFazla && boyut > 20);
    c.fillText(metin, G / 2, y);
  }

  /** bilgi: { isim, yuzde, unvan, hucre, seviye, puan, tarih, bitti, ikiHucre } */
  async function ciz(canvas, bilgi) {
    const renk = RENK[bilgi.hucre];
    const resimler = await Promise.all(['cekirdek', bilgi.hucre === 'bitki' ? 'kloroplast' : 'sentrozom', 'mitokondri', 'golgi'].map(resim));
    canvas.width = G; canvas.height = Y;
    const c = canvas.getContext('2d');
    c.fillStyle = renk.acik; c.fillRect(0, 0, G, Y);
    zarKenarlik(c, renk);
    [[150, 150], [G - 330, 150], [150, Y - 330], [G - 330, Y - 330]].forEach(([x, y], i) => {
      if (resimler[i]) c.drawImage(resimler[i], x, y, 180, 180);
    });

    c.textAlign = 'center';
    c.fillStyle = '#231A45';
    sigdir(c, 'Başarı Sertifikası', 240, 84, 800, 900);
    c.fillStyle = '#4A4368';
    sigdir(c, 'Organelya: Hücre İnşa Et', 300, 34, 500, 900);
    c.fillStyle = renk.koyu;
    sigdir(c, bilgi.isim || 'Hücre Araştırmacısı', 450, 92, 800, 1240);
    c.fillStyle = '#231A45';
    const tip = bilgi.hucre === 'bitki' ? 'Bitki' : 'Hayvan';
    sigdir(c, bilgi.ikiHucre ? 'Bitki ve hayvan hücresini aşağıdaki başarıyla kurdu:' : bilgi.bitti ? `${tip} hücresini aşağıdaki başarıyla kurdu:` : `${tip} hücresi oyununda bu başarıyı gösterdi:`, 530, 38, 500, 1240);
    c.fillStyle = renk.koyu;
    sigdir(c, `%${bilgi.yuzde}`, 735, 200, 800, 900);
    c.fillStyle = '#231A45';
    sigdir(c, bilgi.unvan, 835, 64, 800, 860);
    c.fillStyle = '#4A4368';
    const seviye = bilgi.seviye === 'lise' ? 'Lise seviyesi' : 'Ortaokul seviyesi';
    sigdir(c, `${seviye}, ${bilgi.puan} puan`, 900, 34, 500, 860);
    sigdir(c, bilgi.tarih, 950, 34, 500, 860);
  }

  function indir(canvas) {
    canvas.toBlob(b => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'organelya-sertifika.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  }

  return { ciz, indir };
})();
