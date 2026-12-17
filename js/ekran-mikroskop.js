/*
 * ekran-mikroskop.js — 3B Mikroskop: organel parmakla ya da fareyle döndürülür, kaydırıcıyla kesilip içi açılır.
 * Modeller uc-boyut.js dosyasındadır. Etiketlerin adı, açıklaması ve yeri data/icerik.json'daki "yapi" listesinden gelir.
 * Tarayıcı 3B çizimi (WebGL 2) desteklemiyorsa aynı organelin hazır resmi gösterilir.
 */
(() => {
  const { $, $$, goster, ekranlar } = Arayuz;
  const ACI = { cekirdek: [8, -12], mitokondri: [24, -24], ribozom: [10, -16], er: [22, -26], golgi: [12, -14], lizozom: [8, -10], koful: [6, -10], kloroplast: [30, -22], sentrozom: [0, 0] };
  const OLCEK = 1.28;

  ekranlar.mikroskop = (ilk = 'mitokondri') => {
    const { organeller } = Arayuz.icerik(), azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let o, x, y, kes = 1, kendiDon = !azHareket, kirli = true, bitti = false, no, son = 0, bas = 0, oran = 1.2, sonHareket = 0, net = false, hazir = false, secili = -1;

    goster(`<div class="mk-sahne" id="mk-sahne">
        <img id="mk-resim" alt=""><canvas id="mk-tuval" tabindex="0" role="img"></canvas><div id="mk-etiketler"></div>
        <p class="mk-ipucu" id="mk-ipucu">Döndürmek için sürükle</p></div>
      <section class="mk-panel"><div><h1 id="mk-ad"></h1><p class="buyuk" id="mk-ozet"></p></div>
        <label class="mk-kes">İçini aç<input type="range" id="mk-kes" min="0" max="100" value="100"></label>
        <ul class="mk-yapi" id="mk-yapi"></ul>
        <button type="button" class="ikinci-dugme" id="anaya">Ana ekrana dön</button></section>
      <div class="mk-serit" role="group" aria-label="Organel seç">${organeller.map(q => `<button type="button" data-id="${q.id}">${Cizimler.organel(q.id)}<span>${Arayuz.adlar()[q.id]}</span></button>`).join('')}</div>`, 'mikroskop',
    { kapaninca: () => { bitti = true; cancelAnimationFrame(no); cizici?.birak(); } });

    const sahne = $('#mk-sahne'), tuval = $('#mk-tuval'), etiketler = $('#mk-etiketler');
    let cizici = null;
    try { cizici = UcBoyut.cizici(tuval); } catch { /* WebGL yok: hazır resim kalır */ }
    if (!cizici) { tuval.hidden = true; $('#mk-ipucu').hidden = $('.mk-kes').hidden = true; }

    async function sec(id) {
      o = organeller.find(q => q.id === id);
      [x, y] = ACI[id]; kes = 1; secili = -1; hazir = false; kendiDon = !azHareket; bas = performance.now();
      $('#mk-kes').value = 100;
      $('#mk-ad').textContent = o.ad;
      $('#mk-ozet').textContent = o.ozet;
      $('#mk-resim').src = Cizimler.yol(id);
      tuval.style.opacity = 0;
      tuval.setAttribute('aria-label', `${o.ad} modeli. Ok tuşlarıyla döndürebilirsin.`);
      etiketler.innerHTML = cizici ? o.yapi.map((e, i) => `<button type="button" class="mk-etiket" data-e="${i}"><i></i><span>${e.ad}</span></button>`).join('') : '';
      $('#mk-yapi').innerHTML = o.yapi.map((e, i) => `<li><button type="button" data-e="${i}"><b>${e.ad}</b><span>${e.is}</span></button></li>`).join('');
      $$('[data-e]').forEach(b => { b.onclick = () => yapiSec(Number(b.dataset.e)); });
      $$('.mk-serit button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
      const serit = $('.mk-serit'), d = $(`.mk-serit [data-id=${id}]`);
      serit.scrollTo({ left: d.offsetLeft - (serit.clientWidth - d.clientWidth) / 2, behavior: 'smooth' });
      etiketleriYerlestir();
      if (!cizici) return;
      try { await cizici.hazirla(id); } catch { tuval.hidden = true; return; }
      if (bitti || o.id !== id) return;
      hazir = kirli = true;
    }

    function yapiSec(i) {
      secili = secili === i ? -1 : i;
      $$('[data-e]').forEach(b => b.classList.toggle('secili', Number(b.dataset.e) === secili));
      if (secili < 0) return;
      if (o.yapi[i].ic && kes < .8) { kes = 1; $('#mk-kes').value = 100; kirli = true; }
      // Seçilen yapı görünmüyorsa model başlangıçtaki açısına döner.
      if (gorunus(o.yapi[i].yer)[2] < .1) { [x, y] = ACI[o.id]; kirli = true; }
      kendiDon = false;
      $('#mk-yapi .secili').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    /** Modeldeki bir noktanın ekrandaki yeri (0-1 arası) ve bize yakınlığı */
    function gorunus([px, py, pz]) {
      const m = UcBoyut.donus(x, y), X = m[0] * px + m[3] * py + m[6] * pz, Y = m[1] * px + m[4] * py + m[7] * pz, Z = m[2] * px + m[5] * py + m[8] * pz;
      const s = 6 / (6 - Z) / OLCEK / 2;
      return [.5 + X * s, .5 - Y * s, Z];
    }
    function etiketleriYerlestir() {
      $$('.mk-etiket', etiketler).forEach((b, i) => {
        const e = o.yapi[i], [ex, ey, z] = gorunus(e.yer), gizli = e.ic ? z < -.5 || kes < .55 : z < -.22;
        b.style.left = `${ex * 100}%`; b.style.top = `${ey * 100}%`;
        // Etiket modelin dışına doğru açılır; sahnenin kenarına sığmıyorsa öbür yana döner.
        const g = sahne.clientWidth, sag = ex * g + b.offsetWidth < g - 4, sol = ex * g - b.offsetWidth > 4;
        b.classList.toggle('solda', ex < .5 ? sol || !sag : !sag && sol);
        b.classList.toggle('gizli', gizli);
        b.tabIndex = -1;   // aynı düğmeler listede de var; klavyeyle oradan gezilir
      });
    }

    function boyutla(k) {
      const g = Math.round(sahne.clientWidth * k);
      if (tuval.width !== g) tuval.width = tuval.height = g;
    }
    function dongu(an) {
      if (bitti) return;
      no = requestAnimationFrame(dongu);
      if (!hazir) return;
      if (kendiDon) { y = ACI[o.id][1] + 26 * Math.sin((an - bas) / 2600); x = ACI[o.id][0] + 5 * Math.sin((an - bas) / 3900); kirli = true; }
      if (kirli) {
        // Hareket sırasında çözünürlük, cihazın hızına göre ayarlanır; durunca net çizilir.
        const t = performance.now();
        boyutla(oran);
        cizici.ciz(o.id, { don: UcBoyut.donus(x, y), kes, olcek: OLCEK, adim: 80 });
        cizici.bekle();
        const sure = performance.now() - t;
        if (sure > 26) oran = Math.max(.4, oran * .85); else if (sure < 9) oran = Math.min(2, oran * 1.06);
        son = sure / (oran * oran);
        etiketleriYerlestir();
        kirli = false; net = false; sonHareket = an;
        tuval.style.opacity = 1;   // ilk çizimden önce hazır resim görünür
      } else if (!net && an - sonHareket > 160) {
        boyutla(son < 40 ? 2 : Math.max(1, oran));
        cizici.ciz(o.id, { don: UcBoyut.donus(x, y), kes, olcek: OLCEK, adim: 140 });
        net = true;
      }
    }

    tuval.onpointerdown = e => {
      let [ox, oy] = [e.clientX, e.clientY];
      kendiDon = false;
      $('#mk-ipucu').classList.add('gitti');
      try { tuval.setPointerCapture(e.pointerId); } catch { /* bazı tarayıcılar izin vermez */ }
      tuval.onpointermove = h => {
        y += (h.clientX - ox) * .45; x = Math.max(-89, Math.min(89, x + (h.clientY - oy) * .45));
        [ox, oy] = [h.clientX, h.clientY]; kirli = true;
      };
      tuval.onpointerup = tuval.onpointercancel = () => { tuval.onpointermove = null; };
    };
    tuval.onkeydown = e => {
      const d = { ArrowLeft: [0, -8], ArrowRight: [0, 8], ArrowUp: [-8, 0], ArrowDown: [8, 0] }[e.key];
      if (!d) return;
      e.preventDefault();
      kendiDon = false; x = Math.max(-89, Math.min(89, x + d[0])); y += d[1]; kirli = true;
    };
    $('#mk-kes').oninput = e => { kes = e.target.value / 100; kirli = true; };
    $$('.mk-serit button').forEach(b => { b.onclick = () => { Ses.cal('tik'); sec(b.dataset.id); }; });
    $('#anaya').onclick = ekranlar.ana;
    sec(ilk);
    if (cizici) no = requestAnimationFrame(dongu);
  };
})();
