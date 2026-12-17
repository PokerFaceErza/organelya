/*
 * ekran-bolunme.js — Bölünme Laboratuvarı: mitoz ve mayoz.
 * "İzle" bölümünde hücre 3B olarak bölünür; oyuncu evreler arasında gezer, döndürür, durdurur.
 * "Oyna" bölümünde 8 soru vardır: evreleri sıralama, resimden evreyi bulma, olaydan evreyi bulma,
 * kromozom sayısı ve mitoz-mayoz karşılaştırması. Metinler data/icerik.json'daki "bolunme" bölümündedir.
 * Model: uc-boyut.js içindeki "bolunme". Hücrede 2n = 4 kromozom vardır; kırmızılar anneden, maviler babadan gelir.
 */
(() => {
  const { $, $$, goster, duyur, ekranlar } = Arayuz;
  const SON = { mitoz: 5, mayoz: 8 }, OLCEK = { mitoz: 1.5, mayoz: 1.85 };
  const veri = () => Arayuz.icerik().bolunme;
  const karistir = d => Modlar.karistir(d);

  ekranlar.bolunme = (sekme = 'izle') => (sekme === 'oyna' ? oyna() : izle());

  /** Kromozom sayısını evreye göre anlatır. */
  function sayiMetni(tur, e) {
    if (tur === 'mitoz') return e < 4.6 ? 'Hücrede 4 kromozom var (2n = 4).' : 'İki yeni hücrenin her birinde 4 kromozom var (2n = 4).';
    if (e < 4.3) return 'Hücrede 4 kromozom var (2n = 4).';
    return e < 8.3 ? 'İki hücrenin her birinde 2 kromozom var (n = 2).' : 'Dört hücrenin her birinde 2 kromozom var (n = 2).';
  }

  /* ---------- İzle ---------- */

  function izle() {
    const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tur = Depo.ayar().seviye === 'lise' ? 'mitoz' : 'mitoz', evre = 0, oynuyor = !azHareket, bekle = 1.2, x = 24, y = -18;
    let cizici = null, bitti = false, no, son = performance.now(), kirli = true, oran = 1, hazir = false;

    goster(`<div class="bl-ust">${sekmeler('izle')}<div class="secim" role="group" aria-label="Bölünme türü">${['mitoz', 'mayoz'].map(t =>
        `<button type="button" class="yl-tip" data-tur="${t}" aria-pressed="${t === tur}">${t === 'mitoz' ? 'Mitoz' : 'Mayoz'}</button>`).join('')}</div></div>
      <div class="bl-izle">
        <div class="bl-sahne" id="bl-sahne"><img id="bl-resim" alt=""><canvas id="bl-tuval" tabindex="0" role="img"></canvas><p class="bl-sayi" id="bl-sayi"></p></div>
        <section class="bl-panel">
          <p class="tur-adi" id="bl-no"></p><h1 id="bl-ad"></h1><p class="buyuk" id="bl-is" aria-live="polite"></p>
          <div class="bl-oynat"><button type="button" class="ikinci-dugme" id="bl-geri" aria-label="Önceki evre">◀</button>
            <button type="button" class="ana-dugme" id="bl-oynat"></button>
            <button type="button" class="ikinci-dugme" id="bl-ileri" aria-label="Sonraki evre">▶</button></div>
          <input type="range" id="bl-kaydir" min="0" step=".01" aria-label="Bölünmenin ilerleyişi">
          <ol class="bl-evreler" id="bl-evreler"></ol>
          <ul class="bl-anahtar"><li><i style="background:#FF3346"></i>Anneden gelen kromozom</li><li><i style="background:#2E6BFF"></i>Babadan gelen kromozom</li>
            <li><i style="background:#FFEBA0"></i>İğ iplikleri</li><li><i style="background:#FF9A3D"></i>Sentrozom</li><li><i style="background:#9B6BFF"></i>Çekirdek zarı</li></ul>
        </section></div>
      <button type="button" class="ikinci-dugme" id="anaya">Ana ekrana dön</button>`, 'bolunme', { kapaninca: () => { bitti = true; cancelAnimationFrame(no); cizici?.birak(); } });

    const tuval = $('#bl-tuval'), sahne = $('#bl-sahne');
    try { cizici = UcBoyut.cizici(tuval); } catch { /* WebGL yok */ }

    function evreYaz() {
      const liste = veri()[tur], i = Math.min(liste.length - 1, Math.round(evre - .25 < 0 ? 0 : Math.floor(evre + .25)));
      $('#bl-no').textContent = `${tur === 'mitoz' ? 'Mitoz' : 'Mayoz'}, ${i + 1}. adım / ${liste.length}`;
      if ($('#bl-ad').textContent !== liste[i].ad) { $('#bl-ad').textContent = liste[i].ad; $('#bl-is').textContent = liste[i].is; }
      $('#bl-sayi').textContent = sayiMetni(tur, evre);
      $$('#bl-evreler button').forEach((b, k) => b.setAttribute('aria-current', k === i));
      $('#bl-kaydir').value = evre;
      $('#bl-oynat').textContent = oynuyor ? 'Durdur' : evre >= SON[tur] ? 'Baştan oynat' : 'Oynat';
      // 3B çizilemiyorsa en yakın evrenin resmi gösterilir.
      const ad = `${tur}-${i}`;
      if (!$('#bl-resim').src.includes(ad)) $('#bl-resim').src = Cizimler.yol(ad);
    }
    async function turSec(t) {
      tur = t; evre = 0; oynuyor = !azHareket; bekle = 1.2; kirli = true;
      $$('[data-tur]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tur === t));
      $('#bl-kaydir').max = SON[t];
      $('#bl-evreler').innerHTML = veri()[t].map((v, i) => `<li><button type="button" data-evre="${i}">${v.ad}</button></li>`).join('');
      $$('[data-evre]').forEach(b => { b.onclick = () => git(Number(b.dataset.evre)); });
      evreYaz();
      if (!cizici || hazir) return;
      try { await cizici.hazirla('bolunme'); hazir = true; kirli = true; } catch { cizici = null; }
    }
    function git(i) { evre = Math.max(0, Math.min(SON[tur], i)); oynuyor = false; kirli = true; Ses.cal('tik'); evreYaz(); }

    function dongu(an) {
      if (bitti) return;
      no = requestAnimationFrame(dongu);
      const dt = Math.min(.1, (an - son) / 1000); son = an;
      if (oynuyor) {
        // Her evrenin tam ortasında biraz beklenir ki oyuncu okuyabilsin.
        if (bekle > 0) bekle -= dt;
        else {
          const once = Math.floor(evre);
          evre = Math.min(SON[tur], evre + dt * .42);
          if (Math.floor(evre) !== once) bekle = 2.2;
          if (evre >= SON[tur]) oynuyor = false;
          kirli = true;
        }
        evreYaz();
      }
      if (!hazir || !kirli) return;
      const t = performance.now();
      tuval.width = Math.round(sahne.clientWidth * oran); tuval.height = Math.round(sahne.clientHeight * oran);
      cizici.ciz('bolunme', { don: UcBoyut.donus(x, y), olcek: OLCEK[tur] * Math.max(1, .8 * sahne.clientHeight / sahne.clientWidth), evre, mayoz: tur === 'mayoz' ? 1 : 0, menzil: 2.6, adim: 110 });
      cizici.bekle();
      const sure = performance.now() - t;
      if (sure > 30) oran = Math.max(.4, oran * .85); else if (sure < 12) oran = Math.min(1.6, oran * 1.05);
      if (tuval.style.opacity !== '1') { tuval.style.opacity = 1; sahne.classList.add('uc-boyutlu'); }
      kirli = oynuyor;
    }

    tuval.onpointerdown = e => {
      let [ox, oy] = [e.clientX, e.clientY];
      try { tuval.setPointerCapture(e.pointerId); } catch { /* izin yok */ }
      tuval.onpointermove = h => { y += (h.clientX - ox) * .4; x = Math.max(-80, Math.min(80, x + (h.clientY - oy) * .4)); [ox, oy] = [h.clientX, h.clientY]; kirli = true; };
      tuval.onpointerup = tuval.onpointercancel = () => { tuval.onpointermove = null; };
    };
    tuval.onkeydown = e => {
      const d = { ArrowLeft: [0, -8], ArrowRight: [0, 8], ArrowUp: [-8, 0], ArrowDown: [8, 0] }[e.key];
      if (d) { e.preventDefault(); x += d[0]; y += d[1]; kirli = true; }
    };
    $('#bl-kaydir').oninput = e => { evre = Number(e.target.value); oynuyor = false; kirli = true; evreYaz(); };
    $('#bl-oynat').onclick = () => { if (evre >= SON[tur]) evre = 0; oynuyor = !oynuyor; bekle = .3; kirli = true; evreYaz(); };
    $('#bl-geri').onclick = () => git(Math.ceil(evre) - 1);
    $('#bl-ileri').onclick = () => git(Math.floor(evre) + 1);
    $$('[data-tur]').forEach(b => { b.onclick = () => turSec(b.dataset.tur); });
    sekmeBagla();
    $('#anaya').onclick = ekranlar.ana;
    turSec(tur);
    no = requestAnimationFrame(dongu);
  }

  const sekmeler = aktif => `<div class="secim bl-sekme" role="tablist">${[['izle', 'İzle'], ['oyna', 'Oyna']].map(([s, ad]) =>
    `<button type="button" role="tab" data-sekme="${s}" aria-selected="${s === aktif}">${ad}</button>`).join('')}</div>`;
  const sekmeBagla = () => $$('[data-sekme]').forEach(b => { b.onclick = () => ekranlar.bolunme(b.dataset.sekme); });

  /* ---------- Oyna: 8 soru ---------- */

  function sorulariHazirla(seviye) {
    const v = veri(), lise = seviye === 'lise', mitozEvre = v.mitoz.slice(1, 5).map((e, i) => ({ ad: e.ad, resim: `mitoz-${i + 1}` }));
    const mayozEvre = [1, 2, 3, 6, 7].map(i => ({ ad: v.mayoz[i].ad, resim: `mayoz-${i}` }));
    const resimli = karistir(lise ? [...karistir(mitozEvre).slice(0, 2), ...karistir(mayozEvre).slice(0, 2)] : mitozEvre).slice(0, 3);
    const adlar = lise ? [...mitozEvre, ...mayozEvre].map(e => e.ad) : mitozEvre.map(e => e.ad);
    const secenek = (dogru, havuz) => karistir([dogru, ...karistir(havuz.filter(a => a !== dogru)).slice(0, 3)]);
    const sorular = [{ tur: 'sirala', metin: 'Mitozun evrelerini doğru sıraya koy: İlk evreden başlayarak resimlere dokun.', dogruSira: mitozEvre.map(e => e.resim), resimler: karistir(mitozEvre) }];
    resimli.forEach(e => sorular.push({ tur: 'evre', metin: 'Bu hücre hangi evrede?', resim: e.resim, dogru: e.ad, secenekler: secenek(e.ad, adlar) }));
    karistir(v.olaylar.filter(o => lise || o.tur === 'mitoz')).slice(0, 2).forEach(o =>
      sorular.push({ tur: 'olay', metin: `"${o.metin}" Bu olay hangi evrede görülür?`, dogru: o.evre, secenekler: secenek(o.evre, adlar) }));
    const c = karistir(v.canlilar)[0], mayozMu = Math.random() < .5, cevap = mayozMu ? c.n / 2 : c.n;
    sorular.push({ tur: 'sayi', metin: `Vücut hücrelerinde 2n = ${c.n} kromozom bulunan ${c.ad} için: ${mayozMu ? 'Mayozla oluşan her hücrede' : 'Mitozla oluşan her hücrede'} kaç kromozom vardır?`,
      dogru: String(cevap), secenekler: karistir([cevap, mayozMu ? c.n : c.n / 2, c.n * 2, mayozMu ? c.n / 4 : c.n * 4].map(String)),
      aciklama: mayozMu ? `Mayozda kromozom sayısı yarıya iner: ${c.n} → ${c.n / 2}. Dört hücre oluşur.` : `Mitozda kromozom sayısı değişmez: ${c.n} → ${c.n}. İki hücre oluşur.` });
    const k = karistir(v.karsilastir)[0];
    sorular.push({ tur: 'bilgi', metin: k.soru, dogru: k.dogru, secenekler: karistir([k.dogru, ...k.yanlis]), organel: k.dogru === 'Sentrozom' ? 'sentrozom' : null });
    return sorular;
  }

  function oyna() {
    const { seviye } = Depo.ayar(), sorular = sorulariHazirla(seviye), cevaplar = [];
    let n = 0, dogruSayi = 0;

    function soruCiz() {
      const s = sorular[n];
      goster(`<div class="bl-ust">${sekmeler('oyna')}<p class="tur-adi">Soru ${n + 1} / ${sorular.length}</p></div>
        ${Arayuz.cubuk('İlerleme', n, sorular.length)}
        <p class="gorev">${s.metin}</p>
        ${s.resim ? `<img class="bl-soru-resim" src="${Cizimler.yol(s.resim)}" alt="Bölünmekte olan bir hücre">` : ''}
        ${s.tur === 'sirala' ? `<div class="bl-sirala">${s.resimler.map(e => `<button type="button" class="sik" data-resim="${e.resim}"><img src="${Cizimler.yol(e.resim)}" alt="${e.ad} evresindeki hücre"><b class="sira-no"></b></button>`).join('')}</div>`
          : `<div class="siklar ${s.secenekler.length === 4 ? 'dortlu' : ''}">${s.secenekler.map(x => `<button type="button" class="sik" data-id="${x}"><span>${x}</span></button>`).join('')}</div>`}
        <div id="geri-bildirim"></div>`, 'test', { oyunda: true, cikis: 'Bu oyun yarım kalır ve sonuçları kaydedilmez.' });
      sekmeBagla();
      if (s.tur === 'sirala') siralamaBagla(s); else $$('.sik').forEach(b => { b.onclick = () => cevapla(b.dataset.id === s.dogru, b); });
      duyur(s.metin);
    }

    function siralamaBagla(s) {
      const secilen = [];
      $$('[data-resim]').forEach(b => { b.onclick = () => {
        if (b.disabled) return;
        secilen.push(b.dataset.resim); b.disabled = true; b.querySelector('.sira-no').textContent = secilen.length; Ses.cal('tik');
        if (secilen.length < s.dogruSira.length) return;
        const dogru = secilen.every((r, i) => r === s.dogruSira[i]);
        $$('[data-resim]').forEach(x => x.classList.add(s.dogruSira.indexOf(x.dataset.resim) === secilen.indexOf(x.dataset.resim) ? 'dogru' : 'yanlis'));
        cevapla(dogru, null, `Doğru sıra: ${veri().mitoz.slice(1, 5).map(e => e.ad).join(' → ')}.`);
      }; });
    }

    function cevapla(dogru, dugme, ekAciklama = '') {
      const s = sorular[n];
      if (s.tur !== 'sirala') {
        $$('.sik').forEach(x => { x.disabled = true; x.classList.toggle('dogru', x.dataset.id === s.dogru); });
        if (!dogru) dugme.classList.add('yanlis');
      }
      if (dogru) dogruSayi++;
      if (s.organel) cevaplar.push({ organel: s.organel, secilen: dugme?.dataset.id || '', dogru: dogru ? 1 : 0 });
      Ses.cal(dogru ? 'dogru' : 'yanlis');
      const evre = [...veri().mitoz, ...veri().mayoz].find(e => e.ad === s.dogru);
      const aciklama = ekAciklama || s.aciklama || (evre ? `${evre.ad}: ${evre.is}` : '');
      $('#geri-bildirim').innerHTML = `<div class="sonuc ${dogru ? 'dogru' : 'yanlis'}">${Cizimler.sito(dogru ? 'mutlu' : 'uzgun')}
        <div><h2>${dogru ? 'Doğru!' : s.tur === 'sirala' ? 'Sıra karıştı' : `Doğrusu: ${s.dogru}`}</h2><p>${aciklama}</p></div>
        <div class="dugmeler"><button type="button" class="ana-dugme" id="devam">${n + 1 === sorular.length ? 'Sonucu gör' : 'Sonraki soru'}</button></div></div>`;
      $('#devam').onclick = () => (++n < sorular.length ? soruCiz() : bit());
      $('#devam').focus({ preventScroll: true });
      $('#geri-bildirim').scrollIntoView({ block: 'nearest' });
    }

    function bit() {
      const { yeniRozet, rekorMu, rekor } = Depo.denemeKaydet({ mod: 'bolunme', seviye, skor: dogruSayi, puan: dogruSayi * 6, cevaplar, rozetler: dogruSayi >= 7 ? ['bolunme'] : [] });
      Arayuz.modSonu({
        baslik: rekorMu ? 'Yeni rekor!' : dogruSayi >= 7 ? 'Bölünme ustası!' : 'Laboratuvar kapandı', sayi: `${dogruSayi} / ${sorular.length}`, yeniRozet,
        yanlislar: null, kutla: dogruSayi >= 5, duygu: dogruSayi >= 5 ? 'mutlu' : 'normal',
        metin: `En iyi skorun ${rekor} doğru. Evreleri unuttuysan "İzle" bölümünde hücreyi yeniden bölünürken izleyebilirsin.`,
        ek: '<p class="kucuk">Modeldeki hücrede 2n = 4 kromozom vardır; insanda bu sayı 46\'dır. Renkler ve boyutlar öğretmek için seçildi.</p>',
        yeniden: ['Yeniden oyna', () => ekranlar.bolunme('oyna')]
      });
    }
    soruCiz();
  }
})();
