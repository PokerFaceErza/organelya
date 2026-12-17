/*
 * ekran-cesitler.js — Hücre Çeşitleri: sinir, kas, alyuvar, akyuvar, bakteri ve yaprak hücresi.
 * Ana fikir: Hücrenin yapısı görevine uyar. Bol bulunan ve hiç bulunmayan organeller bunu gösterir.
 * "Keşfet" bölümünde hücre 3B döndürülür; "Oyna" bölümünde 8 soru vardır.
 * Bilgiler data/icerik.json'daki "hucreler" listesindedir; modeller uc-boyut.js'te "h-" ile başlar.
 */
(() => {
  const { $, $$, goster, duyur, ekranlar } = Arayuz;
  const hucreler = () => Arayuz.icerik().hucreler;
  const orgAd = id => Oyun.organel(id).ad;
  const karistir = d => Modlar.karistir(d);

  const sekmeler = aktif => `<div class="secim bl-sekme" role="tablist">${[['kesfet', 'Keşfet'], ['oyna', 'Oyna']].map(([s, ad]) =>
    `<button type="button" role="tab" data-sekme="${s}" aria-selected="${s === aktif}">${ad}</button>`).join('')}</div>`;
  const sekmeBagla = () => $$('[data-sekme]').forEach(b => { b.onclick = () => ekranlar.cesitler(b.dataset.sekme); });

  ekranlar.cesitler = (sekme = 'kesfet') => (sekme === 'oyna' ? oyna() : kesfet());

  /* ---------- Keşfet ---------- */

  function kesfet(ilk = 'noron') {
    const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let h, x, y, cizici = null, hazir = false, bitti = false, no, kirli = true, oran = 1, kendiDon = !azHareket, bas = 0;

    goster(`<div class="bl-ust">${sekmeler('kesfet')}</div>
      <div class="bl-izle">
        <div class="bl-sahne hc-sahne" id="hc-sahne"><img id="hc-resim" alt=""><canvas id="hc-tuval" tabindex="0" role="img"></canvas><p class="bl-sayi" id="hc-boyut"></p></div>
        <section class="bl-panel"><h1 id="hc-ad"></h1><p class="buyuk" id="hc-kisa"></p>
          <ul class="hc-ozellik" id="hc-ozellik"></ul>
          <div class="hc-etiketler" id="hc-etiketler"></div>
          <p class="gizli-bilgi" id="hc-sasirtici"></p></section></div>
      <div class="mk-serit hc-serit" role="group" aria-label="Hücre seç">${hucreler().map(c => `<button type="button" data-id="${c.id}"><img src="${Cizimler.yol('h-' + c.id)}" alt=""><span>${c.ad}</span></button>`).join('')}</div>
      <button type="button" class="ikinci-dugme" id="anaya">Ana ekrana dön</button>`, 'bolunme', { kapaninca: () => { bitti = true; cancelAnimationFrame(no); cizici?.birak(); } });

    const tuval = $('#hc-tuval'), sahne = $('#hc-sahne');
    try { cizici = UcBoyut.cizici(tuval); } catch { /* WebGL yok: resim kalır */ }

    async function sec(id) {
      h = hucreler().find(c => c.id === id);
      [x, y] = h.aci; kendiDon = !azHareket; bas = performance.now(); hazir = false;
      $('#hc-ad').textContent = h.ad; $('#hc-kisa').textContent = h.kisa; $('#hc-boyut').textContent = h.boyut;
      $('#hc-resim').src = Cizimler.yol('h-' + id);
      tuval.style.opacity = 0; sahne.classList.remove('uc-boyutlu');
      $('#hc-ozellik').innerHTML = h.ozellik.map(o => `<li>${o.organel ? Cizimler.organel(o.organel) : '<span class="hc-nokta" aria-hidden="true"></span>'}<span>${o.metin}</span></li>`).join('');
      $('#hc-etiketler').innerHTML = `${h.bol.length ? `<p><b>Bol bulunur:</b> ${h.bol.map(o => `<span class="hc-etiket bol">${orgAd(o)}</span>`).join('')}</p>` : ''}
        ${h.yok.length ? `<p><b>Bulunmaz:</b> ${h.yok.map(o => `<span class="hc-etiket yok">${orgAd(o)}</span>`).join('')}</p>` : ''}`;
      $('#hc-sasirtici').innerHTML = `<b>Biliyor muydun?</b> ${h.sasirtici}`;
      tuval.setAttribute('aria-label', `${h.ad}, 3B model`);
      $$('.hc-serit button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
      duyur(`${h.ad}. ${h.kisa}`);
      if (!cizici) return;
      try { await cizici.hazirla('h-' + id); } catch { cizici = null; return; }
      if (bitti || h.id !== id) return;
      hazir = kirli = true;
    }

    function dongu(an) {
      if (bitti) return;
      no = requestAnimationFrame(dongu);
      if (!hazir) return;
      if (kendiDon) { y = h.aci[1] + 22 * Math.sin((an - bas) / 3000); kirli = true; }
      if (!kirli) return;
      const t = performance.now();
      tuval.width = Math.round(sahne.clientWidth * oran); tuval.height = Math.round(sahne.clientHeight * oran);
      cizici.ciz('h-' + h.id, { don: UcBoyut.donus(x, y), olcek: h.olcek * Math.max(1, .9 * sahne.clientHeight / sahne.clientWidth), adim: 110, menzil: 2.4 });
      cizici.bekle();
      const sure = performance.now() - t;
      if (sure > 30) oran = Math.max(.4, oran * .85); else if (sure < 12) oran = Math.min(1.6, oran * 1.05);
      if (tuval.style.opacity !== '1') { tuval.style.opacity = 1; sahne.classList.add('uc-boyutlu'); }
      kirli = false;
    }
    tuval.onpointerdown = e => {
      let [ox, oy] = [e.clientX, e.clientY]; kendiDon = false;
      try { tuval.setPointerCapture(e.pointerId); } catch { /* izin yok */ }
      tuval.onpointermove = m => { y += (m.clientX - ox) * .4; x = Math.max(-80, Math.min(80, x + (m.clientY - oy) * .4)); [ox, oy] = [m.clientX, m.clientY]; kirli = true; };
      tuval.onpointerup = tuval.onpointercancel = () => { tuval.onpointermove = null; };
    };
    tuval.onkeydown = e => {
      const d = { ArrowLeft: [0, -8], ArrowRight: [0, 8], ArrowUp: [-8, 0], ArrowDown: [8, 0] }[e.key];
      if (d) { e.preventDefault(); kendiDon = false; x += d[0]; y += d[1]; kirli = true; }
    };
    $$('.hc-serit button').forEach(b => { b.onclick = () => { Ses.cal('tik'); sec(b.dataset.id); }; });
    sekmeBagla();
    $('#anaya').onclick = ekranlar.ana;
    sec(ilk);
    no = requestAnimationFrame(dongu);
  }

  /* ---------- Oyna: 8 soru ---------- */

  /** Bir hücreyi doğru cevap yapan, diğer 3 şıkkı uygun olmayan hücrelerden seçen soru */
  function soru(metin, dogru, uygunDegil, resim = null) {
    const yanlis = karistir(hucreler().filter(c => c.id !== dogru.id && uygunDegil(c))).slice(0, 3);
    return { metin, resim, dogru: dogru.id, secenekler: karistir([dogru, ...yanlis]).map(c => ({ id: c.id, ad: c.ad })) };
  }

  function sorulariHazirla() {
    const hs = karistir(hucreler()), sorular = [];
    hs.slice(0, 2).forEach(c => sorular.push(soru('Bu hangi hücre?', c, () => true, 'h-' + c.id)));
    // "Çok ... bulunmasını beklersin": o organel diğer şıklarda bol olmamalı
    karistir(hucreler().flatMap(c => c.bol.map(o => [c, o]))).filter(([c, o]) => hucreler().filter(d => !d.bol.includes(o)).length >= 3).slice(0, 2)
      .forEach(([c, o]) => sorular.push(soru(`Hangi hücrede çok ${Dil.kucuk(orgAd(o))} bulunmasını beklersin?`, c, d => !d.bol.includes(o))));
    karistir(hucreler().flatMap(c => c.yok.map(o => [c, o]))).slice(0, 2)
      .forEach(([c, o]) => sorular.push(soru(`Hangi hücrede ${Dil.kucuk(orgAd(o))} yoktur?`, c, d => !d.yok.includes(o))));
    hs.slice(2, 4).forEach(c => sorular.push(soru(`"${c.tanim}" Bu hangi hücre?`, c, () => true)));
    return sorular;
  }

  function oyna() {
    const { seviye } = Depo.ayar(), sorular = sorulariHazirla();
    let n = 0, dogruSayi = 0;
    function ciz() {
      const s = sorular[n];
      goster(`<div class="bl-ust">${sekmeler('oyna')}<p class="tur-adi">Soru ${n + 1} / ${sorular.length}</p></div>
        ${Arayuz.cubuk('İlerleme', n, sorular.length)}
        <p class="gorev">${s.metin}</p>
        ${s.resim ? `<img class="bl-soru-resim" src="${Cizimler.yol(s.resim)}" alt="Bir hücre">` : ''}
        <div class="siklar dortlu hc-siklar">${s.secenekler.map(x => `<button type="button" class="sik" data-id="${x.id}">${s.resim ? '' : `<img src="${Cizimler.yol('h-' + x.id)}" alt="">`}<span>${x.ad}</span></button>`).join('')}</div>
        <div id="geri-bildirim"></div>`, 'test', { oyunda: true, cikis: 'Bu oyun yarım kalır ve sonuçları kaydedilmez.' });
      sekmeBagla();
      duyur(s.metin);
      $$('.sik').forEach(b => { b.onclick = () => {
        const dogru = b.dataset.id === s.dogru, c = hucreler().find(x => x.id === s.dogru);
        $$('.sik').forEach(x => { x.disabled = true; x.classList.toggle('dogru', x.dataset.id === s.dogru); });
        if (!dogru) b.classList.add('yanlis'); else dogruSayi++;
        Ses.cal(dogru ? 'dogru' : 'yanlis');
        $('#geri-bildirim').innerHTML = `<div class="sonuc ${dogru ? 'dogru' : 'yanlis'}"><img class="hc-sonuc-resim" src="${Cizimler.yol('h-' + c.id)}" alt="">
          <div><h2>${dogru ? 'Doğru!' : `Doğrusu: ${c.ad}`}</h2><p>${c.tanim} ${c.ozellik[0].metin}</p></div>
          <div class="dugmeler"><button type="button" class="ana-dugme" id="devam">${n + 1 === sorular.length ? 'Sonucu gör' : 'Sonraki soru'}</button></div></div>`;
        $('#devam').onclick = () => (++n < sorular.length ? ciz() : bit());
        $('#devam').focus({ preventScroll: true });
        $('#geri-bildirim').scrollIntoView({ block: 'nearest' });
      }; });
    }
    function bit() {
      const { yeniRozet, rekorMu, rekor } = Depo.denemeKaydet({ mod: 'cesitler', seviye, skor: dogruSayi, puan: dogruSayi * 6, cevaplar: [], rozetler: dogruSayi >= 7 ? ['cesit'] : [] });
      Arayuz.modSonu({
        baslik: rekorMu ? 'Yeni rekor!' : dogruSayi >= 7 ? 'Hücre uzmanı!' : 'Tur bitti', sayi: `${dogruSayi} / ${sorular.length}`, yeniRozet, yanlislar: null,
        kutla: dogruSayi >= 5, duygu: dogruSayi >= 5 ? 'mutlu' : 'normal',
        metin: `En iyi skorun ${rekor} doğru. Hücreleri "Keşfet" bölümünde yeniden inceleyebilirsin.`,
        ek: '<p class="kucuk">Ana fikir: Bir hücrenin yapısı, yaptığı işe uygundur. Çok enerji harcayan hücrede çok mitokondri, mikrop sindiren hücrede çok lizozom bulunur.</p>',
        yeniden: ['Yeniden oyna', () => ekranlar.cesitler('oyna')]
      });
    }
    ciz();
  }
})();
