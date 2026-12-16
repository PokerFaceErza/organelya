/*
 * efekt.js — Süsleme: mikroskop arka planı, konfeti ve uçan puanlar.
 * Cihazda "hareketi azalt" ayarı açıksa arka plan durur ve konfeti atılmaz.
 */
const Efekt = (() => {
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)');
  const RENKLER = ['#FFD35C', '#9BE15D', '#FF9A8B', '#B79CFF', '#74C6F2', '#7FE9D2'];

  /** Mikroskopta odak dışında kalan tanecikler: yavaşça süzülen bulanık daireler. */
  function arkaPlan() {
    const tuval = document.getElementById('arka'), c = tuval.getContext('2d');
    let g, y, sonCizim = 0;
    const tanecik = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: i < 7 ? 40 + Math.random() * 70 : 1.5 + Math.random() * 5,
      hx: (Math.random() - .5) * .00001, hy: (Math.random() - .5) * .00001,
      renk: ['#1C5A5C', '#2C6B4B', '#5C3350', '#22506E'][i % 4], saydam: i < 7 ? .16 : .55
    }));
    const boyutla = () => { g = tuval.width = innerWidth; y = tuval.height = innerHeight; ciz(0); };
    function ciz(gecen) {
      c.clearRect(0, 0, g, y);
      tanecik.forEach(t => {
        t.x = (t.x + t.hx * gecen + 1.2) % 1.2; t.y = (t.y + t.hy * gecen + 1.2) % 1.2;
        const x = t.x * g, yy = t.y * y;
        c.globalAlpha = t.saydam;
        if (t.r > 20) {
          const d = c.createRadialGradient(x, yy, 0, x, yy, t.r);
          d.addColorStop(0, t.renk); d.addColorStop(.8, t.renk); d.addColorStop(1, 'transparent');
          c.fillStyle = d;
        } else c.fillStyle = t.renk;
        c.beginPath(); c.arc(x, yy, t.r, 0, 7); c.fill();
      });
    }
    function dongu(an) {
      // Saniyede yaklaşık 20 kare yeter; böylece telefonun pili yorulmaz. Savunma oyununda hiç çizilmez.
      if (an - sonCizim > 50 && !document.body.classList.contains('savunmada')) { ciz(Math.min(an - sonCizim, 100)); sonCizim = an; }
      requestAnimationFrame(dongu);
    }
    addEventListener('resize', boyutla);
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

  return { arkaPlan, konfeti, ucanYazi };
})();
