/*
 * ekran-yolculuk.js — Hücre içinde 3B yolculuk. Bütün hücre canlı çizilir; oyuncu sürükleyerek etrafında döner,
 * bir organele dokununca kamera ona yaklaşır. Modeller uc-boyut.js'tedir, organellerin yerleri cizimler.js'teki
 * hücre çiziminden alınır; böylece 2B oyunlarla 3B sahne aynı düzendedir.
 */
(() => {
  const { $, $$, goster, duyur, ekranlar } = Arayuz;
  // Organellerin kendi dönüşü (resimlerdeki gibi, kesik yüzleri bize baksın) ve ne kadar kesik oldukları
  const DURUS = { cekirdek: [8, -12, 1], mitokondri: [24, -24, 1], ribozom: [10, -16, 1], er: [22, -26, 1], golgi: [12, -14, 1], lizozom: [8, -10, .35], koful: [6, -10, .25], 'kucuk-koful': [0, 0, 1], kloroplast: [30, -22, 1], sentrozom: [0, 0, 1] };
  const GOVDE = { hayvan: { model: 'hucre-hayvan', boy: [1.88, 1.5] }, bitki: { model: 'hucre-bitki', boy: [1.94, 1.54] } };
  const UZAK_OLCEK = 2.05;
  const kurulan = {};

  /** 2B çizimdeki yerlerden 3B sahne: organeller hücrenin çukurunda, biraz derinde yüzer. */
  function sahne(tip) {
    if (kurulan[tip]) return kurulan[tip];
    const [bx, by] = GOVDE[tip].boy;
    const parcalar = Object.entries(Cizimler.YERLER[tip]).map(([id, [X, Y, b]]) => {
      const x = (X - 200) / 100, y = -(Y - 160) / 100, derin = Math.sqrt(Math.max(0, 1 - (x / bx) ** 2 - (y / by) ** 2));
      const model = id === 'koful' && tip === 'hayvan' ? 'kucuk-koful' : id, [dx, dy, kes] = DURUS[model];
      return { id, model, yer: [x, y, -.12 - .42 * derin], olcek: b / 200 * .98, don: [dx, dy], kes };
    });
    UcBoyut.sahneKur('sahne-' + tip, GOVDE[tip], parcalar);
    return kurulan[tip] = parcalar;
  }

  /** gorev: hikâye bölümü ({ hucre, bul: [organel kimlikleri], bitince(sonuc) }) */
  ekranlar.yolculuk = (gorev = null) => {
    if (gorev?.bitince) gorev = { ...gorev.ayar, metin: gorev.metin, bitince: gorev.bitince }; else gorev = null;
    const { organeller } = Arayuz.icerik(), azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tip = gorev?.hucre || 'hayvan', parcalar, x = 14, y = 0, olcek = 2.05, hedef = [0, 0, -.2], hedefDurum = null, secili = null;
    let cizici = null, bitti = false, no, kirli = true, net = false, sonHareket = 0, oran = 1, kendiDon = !azHareket, bas = performance.now(), hazir = false;
    const ziyaret = new Set(Depo.profil().ziyaret || []), bulunan = new Set();

    goster(`<div class="yl-sahne" id="yl-sahne"><div id="yl-yedek"></div><canvas id="yl-tuval" tabindex="0" role="img" aria-label="3B hücre. Sürükleyerek döndür, organellere dokun."></canvas>
        <div id="yl-adlar"></div>
        <div class="yl-ust"><div class="secim" role="group" aria-label="Hücre">${['hayvan', 'bitki'].map(t => `<button type="button" class="yl-tip" data-tip="${t}" aria-pressed="${t === tip}" ${gorev ? 'disabled' : ''}>${Arayuz.HUCRE_ADI[t]}</button>`).join('')}</div>
          <p class="yl-sayac" id="yl-sayac"></p></div>
        <p class="mk-ipucu" id="yl-ipucu">Sürükleyerek etrafında dön, bir organele dokun</p>
        <section class="yl-bilgi" id="yl-bilgi" hidden></section></div>
      ${gorev ? `<p class="buyuk">${gorev.metin}</p>` : '<button type="button" class="ikinci-dugme" id="anaya">Ana ekrana dön</button>'}`, 'yolculuk',
    { oyunda: Boolean(gorev), cikis: 'Bölüm yarım kalır.', kapaninca: () => { bitti = true; cancelAnimationFrame(no); cizici?.birak(); } });

    const tuval = $('#yl-tuval'), sahneKutu = $('#yl-sahne');
    // Hücrenin tamamı görünsün: dik ekranda (telefon) kamera biraz daha uzakta durur.
    const uzak = () => Math.max(UZAK_OLCEK, 2.05 * sahneKutu.clientHeight / sahneKutu.clientWidth);
    try { cizici = UcBoyut.cizici(tuval); } catch { /* WebGL yok */ }

    function sayac() {
      $('#yl-sayac').textContent = gorev ? `Bulunan: ${bulunan.size} / ${gorev.bul.length}` : `Ziyaret ettiğin organeller: ${ziyaret.size} / ${organeller.length}`;
    }

    async function hucreAc(t) {
      tip = t; parcalar = sahne(t); secili = null; hedefDurum = null; olcek = uzak(); hedef = [0, 0, -.2]; hazir = false;
      $('#yl-bilgi').hidden = true;
      $$('.yl-tip').forEach(b => b.setAttribute('aria-pressed', b.dataset.tip === t));
      $('#yl-adlar').innerHTML = parcalar.map(p => `<button type="button" class="yl-ad" data-id="${p.id}">${Arayuz.adlar()[p.id]}</button>`).join('');
      $$('.yl-ad').forEach(b => { b.onclick = () => sec(b.dataset.id); });
      // 3B çizilemezse ya da hazırlanırken 2B hücre görünür; ona dokunmak da aynı işi yapar.
      $('#yl-yedek').innerHTML = Cizimler.hucre(t, parcalar.map(p => p.id), Arayuz.adlar(), { secilir: true });
      Arayuz.hucreTiklama($('#yl-yedek'), sec);
      tuval.style.opacity = 0; sahneKutu.classList.remove('uc-boyutlu');
      sayac();
      if (!cizici) return;
      try { await cizici.hazirla('sahne-' + t); } catch (e) { console.warn(e); cizici = null; return; }
      if (bitti || t !== tip) return;
      hazir = kirli = true;
    }

    function sec(id) {
      const p = parcalar.find(q => q.id === id), o = Oyun.organel(id);
      secili = id; kendiDon = false; Ses.cal('tik');
      hedefDurum = { hedef: p.yer, olcek: p.olcek * 2.6, x: 8, y: 0, bas: performance.now(), ilk: { hedef, olcek, x, y } };
      $$('.yl-ad').forEach(b => b.classList.toggle('secili', b.dataset.id === id));
      $('#yl-bilgi').hidden = false;
      $('#yl-bilgi').innerHTML = `<div class="yl-bilgi-ust">${Cizimler.organel(id)}<div><h2>${o.ad}</h2><p>${o.ozet}</p></div></div>
        <p class="kucuk">${o.benzetme}. ${o.bilgi}</p>
        <div class="dugmeler"><button type="button" class="ana-dugme" id="yl-mikroskop">Mikroskopta incele</button><button type="button" class="ikinci-dugme" id="yl-geri">Uzaklaş</button></div>`;
      $('#yl-geri').onclick = uzaklas;
      $('#yl-mikroskop').onclick = () => ekranlar.mikroskop(id);
      if (gorev) $('#yl-mikroskop').hidden = true;
      duyur(`${o.ad}. ${o.ozet}`);
      if (!ziyaret.has(id)) {
        ziyaret.add(id);
        const p_ = Depo.profil(); p_.ziyaret = [...ziyaret];
        if (ziyaret.size === organeller.length) { const { yeniRozet } = Depo.denemeKaydet({ mod: 'yolculuk', seviye: 'karma', skor: ziyaret.size, puan: 20, cevaplar: [], rozetler: ['kasif'] }); if (yeniRozet.length) Efekt.konfeti(); }
        else Depo.ayarla({});   // kaydı yazdırır
      }
      if (gorev?.bul.includes(id)) bulunan.add(id);
      sayac();
      if (gorev && bulunan.size === gorev.bul.length) setTimeout(() => gorev.bitince({ bulunan: bulunan.size }), 1500);
    }
    function uzaklas() {
      secili = null; $('#yl-bilgi').hidden = true; $$('.yl-ad').forEach(b => b.classList.remove('secili'));
      hedefDurum = { hedef: [0, 0, -.2], olcek: uzak(), x: 14, y, bas: performance.now(), ilk: { hedef, olcek, x, y } };
    }

    /** Dünyadaki bir noktanın ekrandaki yeri (0-1) ve bize yakınlığı */
    function izdusum([px, py, pz]) {
      const m = UcBoyut.donus(x, y), a = px - hedef[0], b = py - hedef[1], c = pz - hedef[2];
      const X = m[0] * a + m[3] * b + m[6] * c, Y = m[1] * a + m[4] * b + m[7] * c, Z = m[2] * a + m[5] * b + m[8] * c;
      const s = 6 / (6 - Z) / olcek / 2, en = sahneKutu.clientWidth / sahneKutu.clientHeight;
      return [.5 + X * s / en, .5 - Y * s, Z];
    }
    function adlariYerlestir() {
      $$('.yl-ad').forEach(b => {
        const p = parcalar.find(q => q.id === b.dataset.id), [ax, ay] = izdusum([p.yer[0], p.yer[1] - p.olcek * .9, p.yer[2]]);
        b.style.left = `${ax * 100}%`; b.style.top = `${ay * 100}%`;
        b.classList.toggle('gizli', Boolean(secili) && secili !== p.id);
      });
    }

    function dongu(an) {
      if (bitti) return;
      no = requestAnimationFrame(dongu);
      if (hedefDurum) {   // kamera yumuşakça yeni hedefe kayar
        const t = Math.min(1, (an - hedefDurum.bas) / 900), e = 1 - (1 - t) ** 3, i = hedefDurum.ilk;
        hedef = i.hedef.map((v, k) => v + (hedefDurum.hedef[k] - v) * e);
        olcek = i.olcek + (hedefDurum.olcek - i.olcek) * e;
        x = i.x + (hedefDurum.x - i.x) * e;
        if (t >= 1) hedefDurum = null;
        kirli = true;
      }
      if (kendiDon) { y = 28 * Math.sin((an - bas) / 4200); kirli = true; }
      if (!hazir) return;
      if (kirli) {
        const t0 = performance.now();
        tuval.width = Math.round(sahneKutu.clientWidth * oran); tuval.height = Math.round(sahneKutu.clientHeight * oran);
        cizici.ciz('sahne-' + tip, { don: UcBoyut.donus(x, y), olcek, hedef, menzil: 2.4, adim: 120 });
        cizici.bekle();
        const sure = performance.now() - t0;
        if (sure > 30) oran = Math.max(.35, oran * .85); else if (sure < 12) oran = Math.min(1.5, oran * 1.05);
        adlariYerlestir();
        kirli = false; net = false; sonHareket = an;
        if (tuval.style.opacity !== '1') { tuval.style.opacity = 1; sahneKutu.classList.add('uc-boyutlu'); }
      } else if (!net && an - sonHareket > 220 && oran < 1) {
        tuval.width = sahneKutu.clientWidth; tuval.height = sahneKutu.clientHeight;
        cizici.ciz('sahne-' + tip, { don: UcBoyut.donus(x, y), olcek, hedef, menzil: 2.4, adim: 160 });
        net = true;
      }
    }

    // Sürükleme döndürür; sürüklemeden bırakılan dokunuş, en yakın organeli seçer.
    tuval.onpointerdown = e => {
      let [ox, oy] = [e.clientX, e.clientY], yol = 0;
      try { tuval.setPointerCapture(e.pointerId); } catch { /* bazı tarayıcılar izin vermez */ }
      tuval.onpointermove = h => {
        yol += Math.abs(h.clientX - ox) + Math.abs(h.clientY - oy);
        if (yol > 6) { kendiDon = false; $('#yl-ipucu').classList.add('gitti'); y += (h.clientX - ox) * .3; x = Math.max(-20, Math.min(60, x + (h.clientY - oy) * .3)); kirli = true; }
        [ox, oy] = [h.clientX, h.clientY];
      };
      tuval.onpointerup = h => {
        tuval.onpointermove = null;
        if (yol > 6) return;
        const k = sahneKutu.getBoundingClientRect(), mx = (h.clientX - k.left) / k.width, my = (h.clientY - k.top) / k.height;
        let en = null, enUzak = .09;
        parcalar.forEach(p => { const [px, py] = izdusum(p.yer), d = Math.hypot((px - mx) * k.width / k.height, py - my); if (d < Math.max(enUzak, p.olcek / olcek * .45)) { en = p; enUzak = d; } });
        if (en) sec(en.id);
      };
    };
    tuval.onwheel = e => { e.preventDefault(); if (hedefDurum) return; olcek = Math.max(.5, Math.min(uzak() * 1.3, olcek * (1 + e.deltaY * .001))); kirli = true; };
    tuval.onkeydown = e => {
      const d = { ArrowLeft: [0, -8], ArrowRight: [0, 8], ArrowUp: [-6, 0], ArrowDown: [6, 0] }[e.key];
      if (!d) return;
      e.preventDefault(); kendiDon = false; x = Math.max(-20, Math.min(60, x + d[0])); y += d[1]; kirli = true;
    };
    $$('.yl-tip').forEach(b => { b.onclick = () => hucreAc(b.dataset.tip); });
    if ($('#anaya')) $('#anaya').onclick = ekranlar.ana;
    hucreAc(tip);
    no = requestAnimationFrame(dongu);
  };
})();
