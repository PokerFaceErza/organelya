/*
 * ekran-fabrika.js — Protein Fabrikası'nın ekranı. Kurallar fabrika.js dosyasındadır.
 * Paket, seçilen duraklar arasında hücrenin içinde ilerler ve arkasında bir yol bırakır.
 */
(() => {
  const { $, $$, goster, duyur, pencere, pencereAc, ekranlar } = Arayuz;
  const MERKEZ = [200, 160], YARI = [184, 146];   // hayvan hücresinin zarı (çizimdeki elips)
  const SITOPLAZMA = [256, 34];

  /** gorev: hikâye bölümü ({ siparis, bitince(sonuc) }) */
  ekranlar.fabrika = (gorev = null) => {
    if (!gorev?.bitince) gorev = null;   // düğmeden açılınca tıklama olayı gelir, görev değildir
    const { seviye } = Depo.ayar(), f = Fabrika.baslat(seviye, gorev?.ayar || {}), D = Fabrika.duraklar(), Y = Cizimler.YERLER.hayvan;
    const tumu = Arayuz.icerik().organeller.filter(o => o.hayvan).map(o => o.id);
    let bitti = false, no, son = 0, konum = null, yollar = '';

    goster(`<div class="fb-ust"><p class="tur-adi" id="fb-no"></p><p class="puan" id="fb-puan">0 puan</p></div>
      <div class="fb-tahta"><div id="fb-hucre"></div>
        <div class="fb-yerler"><button type="button" class="ikinci-dugme" data-durak="sitoplazma">Sitoplazmada bırak</button>
          <button type="button" class="ikinci-dugme" data-durak="zar">Hücre zarına gönder</button></div></div>
      <section class="fb-siparis" id="fb-siparis" aria-live="polite"></section>`, 'fabrika',
    { oyunda: true, cikis: gorev ? 'Bölüm yarım kalır.' : 'Fabrika kapanır ve sonuçlar kaydedilmez.', kapaninca: () => { bitti = true; cancelAnimationFrame(no); } });

    $('#fb-hucre').innerHTML = Cizimler.hucre('hayvan', tumu, Arayuz.adlar(), { secilir: true, calisir: false })
      .replace(/<\/svg>$/, '<g id="fb-yol"></g><g id="fb-paket" class="paket" hidden><circle r="15" class="paket-isik"/><circle r="8" class="paket-ic"/></g></svg>');
    Arayuz.hucreTiklama($('#fb-hucre'), sec);
    $$('[data-durak]').forEach(b => { b.onclick = () => sec(b.dataset.durak); });

    /** Bir durağın çizimdeki yeri. Zar, paketin bulunduğu yerden dışarı doğru en yakın noktadır. */
    function yer(durak) {
      if (durak === 'sitoplazma') return SITOPLAZMA;
      if (durak !== 'zar') return Y[durak].slice(0, 2);
      const [x, y] = konum || MERKEZ, dx = x - MERKEZ[0] || 1, dy = y - MERKEZ[1], k = 1 / Math.hypot(dx / YARI[0], dy / YARI[1]);
      return [MERKEZ[0] + dx * k, MERKEZ[1] + dy * k];
    }

    /** Paketi yeni durağa kaydırır; geçtiği yol kalıcı bir çizgi olarak kalır. */
    function tasi(hedef) {
      const p = $('#fb-paket');
      if (!konum) { konum = hedef; p.removeAttribute('hidden');   // SVG öğelerinde .hidden özelliği çalışmaz
        p.setAttribute('transform', `translate(${hedef})`); return; }
      const [x0, y0] = konum, [x1, y1] = hedef, kx = (x0 + x1) / 2 + (y1 - y0) * .25, ky = (y0 + y1) / 2 - (x1 - x0) * .25;
      yollar += `<path d="M${x0} ${y0}Q${kx} ${ky} ${x1} ${y1}"/>`;
      $('#fb-yol').innerHTML = yollar;
      const bas = performance.now();
      (function adim(an) {
        const t = Math.min(1, (an - bas) / 480), e = t * t * (3 - 2 * t);
        const x = (1 - e) ** 2 * x0 + 2 * (1 - e) * e * kx + e * e * x1, y = (1 - e) ** 2 * y0 + 2 * (1 - e) * e * ky + e * e * y1;
        p.setAttribute('transform', `translate(${x} ${y})`);
        if (t < 1) requestAnimationFrame(adim);
      })(bas);
      konum = hedef;
    }

    function siparisCiz(mesaj = null) {
      const a = f.aktif;
      $('#fb-no').textContent = `Sipariş ${f.no + 1} / ${f.liste.length}`;
      $('#fb-puan').textContent = `${f.puan} puan`;
      $('#fb-siparis').innerHTML = `<p class="tur-adi">Yeni sipariş</p><h1>${a.ad}</h1><p class="buyuk">${a.is}</p>
        <div class="cubuk fb-sure" role="progressbar" aria-label="Kalan süre"><i id="fb-sure"></i></div>
        <ol class="fb-duraklar">${a.yol.map((d, i) => `<li class="${i < a.adim ? 'gecti' : i === a.adim ? 'sirada' : ''}">${i < a.adim ? D[d].ad : '?'}</li>`).join('')}</ol>
        <div id="fb-mesaj">${mesaj || Arayuz.sitoBalon('merak', a.adim ? 'Paket yolda. Sıradaki durağı seç!' : 'Ürünü hazırlamak için ilk durağı seç.')}</div>`;
    }

    function yeniSiparis() {
      const a = Fabrika.sonraki(f);
      if (!a) { bit(); return; }
      konum = null; yollar = ''; $('#fb-yol').innerHTML = ''; $('#fb-paket').setAttribute('hidden', '');
      $$('#fb-hucre .gecti-organel').forEach(g => g.classList.remove('gecti-organel'));
      siparisCiz();
      Ses.cal('dalga');
      duyur(`Yeni sipariş: ${a.ad}. ${a.is}`);
    }

    function sec(durak) {
      const a = f.aktif;
      if (!a || a.bitti || bitti || pencere.open) return;
      const beklenen = a.yol[a.adim], sonuc = Fabrika.sec(f, durak);
      if (sonuc === 'yanlis') {
        Ses.cal('yanlis');
        const ne = { zar: 'Hücre zarı hücreyi çevreler ve madde giriş çıkışını denetler.', sitoplazma: 'Sitoplazma, organellerin içinde bulunduğu sıvıdır.' }[durak] || `${Oyun.organel(durak).ad}: ${Oyun.organel(durak).ozet}`;
        siparisCiz(Arayuz.sitoBalon('uzgun', `<b>Burası değil.</b> ${ne} <b>İpucu:</b> ${D[beklenen].ipucu} (−${Fabrika.HATA_SURESI} sn)`));
        return;
      }
      tasi(yer(durak));
      $(`#fb-hucre [data-organel=${durak}]`)?.classList.add('gecti-organel');
      if (sonuc === 'dogru') {
        Ses.cal('yerles');
        siparisCiz(Arayuz.sitoBalon('mutlu', `${durak === 'er' && a.id === 'lipit' ? 'Granülsüz endoplazmik retikulum fosfolipidi üretti.' : D[durak].oldu} Sıradaki durak?`));
        return;
      }
      Ses.cal('rozet');
      Efekt.ucanYazi(`+${a.kazanc}`, $('#fb-siparis h1'));
      siparisCiz(Arayuz.sitoBalon('mutlu', `<b>Teslim edildi! +${a.kazanc} puan.</b> ${a.son}`));
      $('#fb-mesaj').insertAdjacentHTML('beforeend', '<button type="button" class="ana-dugme" id="fb-devam">Sıradaki sipariş</button>');
      $('#fb-devam').onclick = yeniSiparis; $('#fb-devam').focus({ preventScroll: true });
    }

    function bozuldu() {
      const a = f.aktif;
      Ses.cal('kayip');
      siparisCiz(Arayuz.sitoBalon('uzgun', `<b>Süre doldu, ${a.ad.toLocaleLowerCase('tr')} bozuldu.</b> Doğru yol şuydu: ${a.yol.map(d => D[d].ad).join(' → ')}.`));
      $('#fb-mesaj').insertAdjacentHTML('beforeend', '<button type="button" class="ana-dugme" id="fb-devam">Sıradaki sipariş</button>');
      $('#fb-devam').onclick = yeniSiparis;
    }

    function dongu(an) {
      if (bitti) return;
      const dt = Math.min(.1, (an - son) / 1000); son = an;
      if (!pencere.open && Fabrika.ilerle(f, dt)) bozuldu();
      const a = f.aktif;
      if (a && $('#fb-sure')) { $('#fb-sure').style.width = `${100 * a.kalan / a.sure}%`; $('#fb-sure').parentElement.classList.toggle('az', a.kalan < 6); }
      no = requestAnimationFrame(dongu);
    }

    function bit() {
      bitti = true;
      const hepsi = f.hatasizSiparis === f.liste.length;
      const { yeniRozet, rekorMu, rekor } = Depo.denemeKaydet({ mod: gorev ? 'hikaye' : 'fabrika', seviye, skor: f.puan, puan: Math.round(f.puan / 4), cevaplar: f.cevaplar, rozetler: hepsi && !gorev ? ['fabrika'] : [] });
      if (gorev) { gorev.bitince({ teslim: f.teslim, toplam: f.liste.length, hata: f.hata, yeniRozet }); return; }
      Arayuz.modSonu({
        baslik: rekorMu ? 'Yeni rekor!' : f.teslim === f.liste.length ? 'Bütün siparişler teslim!' : 'Fabrika kapandı', sayi: `${f.teslim} / ${f.liste.length} sipariş`, yeniRozet,
        yanlislar: f.cevaplar.filter(c => !c.dogru).map(c => c.organel), kutla: f.teslim >= f.liste.length / 2, duygu: f.teslim >= f.liste.length / 2 ? 'mutlu' : 'normal',
        metin: `${f.puan} puan topladın ve ${f.hata} kez yanlış durağı seçtin. En iyi skorun ${rekor} puan.`,
        ek: '<p class="kucuk">Gerçek hücrede bu işler aynı anda binlerce kez olur. Kesecikler organeller arasında taşınır; oyundaki yol bir özettir.</p>',
        yeniden: ['Yeniden üret', () => ekranlar.fabrika()]
      });
    }

    pencereAc(`<div class="olay">${Cizimler.sito('mutlu')}<h2>Protein Fabrikası</h2>
      <p>Siparişler gelecek. Her ürünü hücrenin içinde doğru sırayla gezdir ve doğru yere teslim et. Bir organele dokunduğunda paket oraya gider.</p>
      <p><b>Unutma:</b> Ürünün tarifi çekirdekte saklanır. Yanlış durak süreni azaltır.</p></div>`, [['Başla', () => { yeniSiparis(); son = performance.now(); no = requestAnimationFrame(dongu); }]]);
  };
})();
