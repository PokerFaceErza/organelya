/*
 * efekt.js — Süsleme: mikroskop arka planı, konfeti ve uçan puanlar.
 * Cihazda "hareketi azalt" ayarı açıksa arka plan durur ve konfeti atılmaz.
 */
const Efekt = (() => {
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)');
  const RENKLER = ['#FFD35C', '#9BE15D', '#FF9A8B', '#B79CFF', '#74C6F2', '#7FE9D2'];

  /** Mikroskopta odak dışında kalan hücreler: büyük ve bulanık olanlar yavaşça süzülür, önlerinde küçük tanecikler vardır. */
  function arkaPlan() {
    const tuval = document.getElementById('arka'), c = tuval.getContext('2d'), hucreResmi = new Image();
    let g, y, sonCizim = 0;
    const cisim = (i, buyuk) => ({
      x: Math.random(), y: Math.random(), r: buyuk ? 90 + Math.random() * 150 : 1 + Math.random() * 2.200, aci: i * 2,
      hx: (Math.random() - .5) * .000012, hy: (Math.random() - .5) * .000012, buyuk, saydam: buyuk ? .12 + Math.random() * .16 : .16 + Math.random() * .34
    });
    const cisimler = Array.from({ length: 40 }, (_, i) => cisim(i, i < 6));
    const boyutla = () => { g = tuval.width = innerWidth; y = tuval.height = innerHeight; ciz(0); };
    function ciz(gecen) {
      const d = c.createRadialGradient(g * .68, y * .28, 0, g * .68, y * .28, Math.max(g, y) * .85);
      d.addColorStop(0, '#124147'); d.addColorStop(.45, '#0A262B'); d.addColorStop(1, '#051215');
      c.globalAlpha = 1; c.fillStyle = d; c.fillRect(0, 0, g, y);
      cisimler.forEach(t => {
        t.x = (t.x + t.hx * gecen + 1.2) % 1.2; t.y = (t.y + t.hy * gecen + 1.2) % 1.2; t.aci += gecen * .00002;
        const x = (t.x - .1) * g, yy = (t.y - .1) * y;
        c.globalAlpha = t.saydam;
        if (!t.buyuk) { c.fillStyle = '#A9E6E0'; c.beginPath(); c.arc(x, yy, t.r, 0, 7); c.fill(); return; }
        if (!hucreResmi.complete || !hucreResmi.naturalWidth) return;
        c.save(); c.translate(x, yy); c.rotate(t.aci); c.drawImage(hucreResmi, -t.r, -t.r, 2 * t.r, 2 * t.r); c.restore();
      });
    }
    function dongu(an) {
      // Saniyede yaklaşık 20 kare yeter; böylece telefonun pili yorulmaz. Savunma ve mikroskopta hiç çizilmez.
      if (an - sonCizim > 50 && !document.body.matches('.savunmada, .mikroskopta')) { ciz(Math.min(an - sonCizim, 100)); sonCizim = an; }
      requestAnimationFrame(dongu);
    }
    addEventListener('resize', boyutla);
    hucreResmi.onload = () => ciz(0);
    hucreResmi.src = Cizimler.yol('arka-hucre');
    boyutla();
    if (!azHareket.matches) requestAnimationFrame(dongu);
  }

  function konfeti() {
    if (azHareket.matches) return;
    const t = document.createElement('canvas'), c = t.getContext('2d');
    t.className = 'konfeti';
    t.width = innerWidth; t.height = innerHeight;
    document.body.append(t);
    const parca = Array.from({ length: 130 }, (_, i) => ({
      x: t.width * (.2 + Math.random() * .6), y: t.height * .45, hx: (Math.random() - .5) * 13, hy: -7 - Math.random() * 11,
      r: 4 + Math.random() * 6, aci: Math.random() * 6, donus: (Math.random() - .5) * .3, renk: RENKLER[i % RENKLER.length], daire: i % 3 === 0
    }));
    const bas = performance.now();
    (function dongu(an) {
      const gecen = an - bas;
      c.clearRect(0, 0, t.width, t.height);
      c.globalAlpha = Math.min(1, Math.max(0, (2800 - gecen) / 700));
      parca.forEach(p => {
        p.x += p.hx; p.y += p.hy; p.hy += .32; p.hx *= .99; p.aci += p.donus;
        c.fillStyle = p.renk;
        c.save(); c.translate(p.x, p.y); c.rotate(p.aci); c.beginPath();
        if (p.daire) c.arc(0, 0, p.r * .7, 0, 7); else c.rect(-p.r, -p.r / 2, p.r * 2, p.r);
        c.fill(); c.restore();
      });
      if (gecen < 2800) requestAnimationFrame(dongu); else t.remove();
    })(bas);
  }

  /** "+10" gibi bir yazıyı verilen ögenin üstünden yukarı uçurur. */
  function ucanYazi(metin, oge) {
    if (!oge) return;
    const k = oge.getBoundingClientRect(), y = document.createElement('div');
    y.className = 'ucan-yazi';
    y.textContent = metin;
    y.setAttribute('aria-hidden', 'true');
    y.style.left = `${k.left + k.width / 2}px`;
    y.style.top = `${k.top + k.height / 2}px`;
    document.body.append(y);
    setTimeout(() => y.remove(), 1100);
  }

  /**
   * Açılış: mikroskobun odağı netleşir, kamera hücreye yaklaşır ve ad belirir. Oturum başına bir kez oynar,
   * dokunulunca ya da "Geç"e basılınca biter. Hareketi azalt ayarı açıksa hiç oynamaz.
   */
  function acilis() {
    if (azHareket.matches) return;
    try { if (sessionStorage.getItem('organelya-acilis')) return; sessionStorage.setItem('organelya-acilis', '1'); } catch { /* gizli sekme */ }
    const k = document.createElement('div');
    k.className = 'acilis';
    k.innerHTML = `<div class="acilis-mercek"><img src="${Cizimler.yol('hucre-hayvan')}" alt="">
        <img class="acilis-organel" src="${Cizimler.yol('cekirdek')}" alt=""></div>
      <p class="acilis-ad" aria-hidden="true">${[...'Organelya'].map((h, i) => `<span style="--i:${i}">${h}</span>`).join('')}</p>
      <p class="acilis-alt">Bir hücre kur. Sonra onu koru.</p><button type="button" class="duz">Geç</button>`;
    document.body.append(k);
    const bitir = () => { k.classList.add('bitti'); setTimeout(() => k.remove(), 600); };
    k.onclick = bitir;
    setTimeout(bitir, 3600);
  }

  return { arkaPlan, konfeti, ucanYazi, acilis };
})();
