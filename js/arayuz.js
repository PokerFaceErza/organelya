/*
 * arayuz.js — Bütün ekranların kullandığı ortak parçalar, ana ekran ve oyunun açılışı.
 * Diğer ekranlar kendi dosyalarındadır ve Arayuz.ekranlar listesine kendilerini ekler:
 *   ekran-insa.js (Hücre İnşa Et, sertifika), ekran-savunma.js, ekran-modlar.js (kısa modlar),
 *   ekran-bilgi.js (organeller, karşılaştırma, proje, kayıtlar), ekran-olcum.js (ölçüm modu)
 */
const Arayuz = (() => {
  const $ = (s, kok = document) => kok.querySelector(s);
  const $$ = (s, kok = document) => [...kok.querySelectorAll(s)];
  const ekran = $('#ekran'), pencere = $('#pencere');
  const HUCRE_ADI = { bitki: 'Bitki hücresi', hayvan: 'Hayvan hücresi' };
  const SEVIYE_ADI = { ortaokul: 'Ortaokul', lise: 'Lise' };
  const ekranlar = {};
  let icerik, adlar, kapat = null;

  /**
   * Ekranı değiştirir. secenek: { oyunda: üst menü gizlensin ve "Çık" görünsün mü, cikis: çıkış uyarısı,
   * kapaninca: ekran değişince çağrılacak işlev (sayaç ve animasyonları durdurmak için) }
   */
  function goster(html, sinif, { oyunda = false, cikis = '', kapaninca = null } = {}) {
    kapat?.();
    kapat = kapaninca;
    $$('.konfeti').forEach(k => k.remove());
    ekran.className = sinif;
    ekran.innerHTML = html;
    ekran.dataset.cikis = cikis;
    document.body.classList.toggle('oyunda', oyunda);
    document.body.classList.toggle('savunmada', sinif === 'savunma');
    $('#menu').hidden = oyunda;   // test ve oyun sırasında organel bilgileri açılamaz
    $('#cik').hidden = !oyunda;
    window.scrollTo(0, 0);
  }

  const duyur = metin => { $('#duyuru').textContent = metin; };
  const rastgele = dizi => dizi[Math.floor(Math.random() * dizi.length)];

  /** Onay ve bilgi pencereleri. dugmeler: [[yazı, işlev, sınıf]] */
  function pencereAc(html, dugmeler, sinif = '') {
    pencere.className = sinif;
    pencere.innerHTML = `${html}<div class="dugmeler">${dugmeler.map(([yazi, , sinif], i) =>
      `<button type="button" class="${sinif || 'ana-dugme'}" data-i="${i}">${yazi}</button>`).join('')}</div>`;
    pencere.oncancel = e => e.preventDefault();
    $$('[data-i]', pencere).forEach(b => { b.onclick = () => { pencere.close(); dugmeler[b.dataset.i][1]?.(); }; });
    pencere.showModal();
    pencere.scrollTop = 0;
  }

  /** Sito ve konuşma balonu */
  const sitoBalon = (duygu, metin) => `<div class="sito-kutu">${Cizimler.sito(duygu)}<p class="balon">${metin}</p></div>`;

  function secim(ad, baslik, secenekler, secili) {
    return `<fieldset><legend>${baslik}</legend><div class="secim">${secenekler.map(([deger, yazi, alt]) => `
      <label><input type="radio" name="${ad}" value="${deger}" ${secili === deger ? 'checked' : ''}>
      <span><b>${yazi}</b>${alt ? `<small>${alt}</small>` : ''}</span></label>`).join('')}</div></fieldset>`;
  }
  const seviyeSecimi = () => secim('seviye', 'Seviyen', [['ortaokul', 'Ortaokul'], ['lise', 'Lise']], Depo.ayar().seviye);

  const rozetListesi = (liste, kazanilan) => `<ul class="rozetler">${liste.map(r => {
    const var_ = kazanilan.includes(r.id);
    return `<li class="${var_ ? 'kazanildi' : ''}">${Cizimler.organel(r.simge)}<div><b>${r.ad}</b><small>${r.sart}</small>${var_ ? '' : '<span class="gizli-metin">Henüz kazanılmadı</span>'}</div></li>`;
  }).join('')}</ul>`;

  const cubuk = (ad, deger, toplam) => `<div class="cubuk" role="progressbar" aria-label="${ad}" aria-valuenow="${Math.round(deger)}" aria-valuemin="0" aria-valuemax="${toplam}"><i style="width:${100 * deger / toplam}%"></i></div>`;

  /* ---------- Karşılaştırma (yanlış cevaplardan ve Organeller sayfasından açılır) ---------- */

  function karsilastirma(a, b) {
    const x = Oyun.organel(a), y = Oyun.organel(b);
    const cift = icerik.karsilastirmalar.find(k => k.ikili.includes(a) && k.ikili.includes(b));
    const yer = o => o.bitki && o.hayvan ? 'Bitki ve hayvan' : o.bitki ? 'Yalnızca bitki' : 'Yalnızca hayvan';
    const satir = (ad, f) => `<tr><th scope="row">${ad}</th><td>${f(x)}</td><td>${f(y)}</td></tr>`;
    return `<table class="karsi"><thead><tr><td></td>${[x, y].map(o => `<th scope="col">${Cizimler.organel(o.id)}${o.ad}</th>`).join('')}</tr></thead>
      <tbody>${satir('Görevi', o => o.ozet)}${satir('Benzetme', o => o.benzetme)}${satir('Hücre', yer)}${satir('Zarı', o => o.zar)}</tbody></table>
      ${cift ? `<p class="akilda"><b>Aklında kalsın:</b> ${cift.fark}</p>` : ''}`;
  }
  const karsilastirPenceresi = (a, b) => pencereAc(`<h2>Farkları ne?</h2>${karsilastirma(a, b)}`, [['Anladım', null]], 'genis');

  /* ---------- Ana ekran ---------- */

  function anaEkran() {
    const p = Depo.profil(), bugun = Modlar.bugun();
    const s = [...icerik.seviyeler].reverse().find(x => p.puan >= x.puan);
    const sonraki = icerik.seviyeler.find(x => x.puan > p.puan);
    const oran = sonraki ? 100 * (p.puan - s.puan) / (sonraki.puan - s.puan) : 100;
    const zayif = Modlar.zayiflar(p.ustalik), gunTamam = p.gun.son === bugun;
    const tumu = tip => icerik.organeller.filter(o => o[tip]).map(o => o.id);
    const rekor = mod => p.rekor[`${mod}-${Depo.ayar().seviye}`];
    let tip = rastgele(['bitki', 'hayvan']);

    goster(`
      <section class="giris">
        <div class="giris-yazi">
          <h1>Bir hücre kur.<br>Sonra onu koru.</h1>
          <p class="buyuk">Görev kartını oku, hangi organelin konuştuğunu bul ve onu hücrene yerleştir. Dikkat et, bazı organeller senin hücrene ait değil!</p>
          <form id="ayarlar">${seviyeSecimi()}</form>
          <button class="ana-dugme dev" type="button" data-mod="insa">Hücreni kur</button>
        </div>
        <div class="giris-hucre">
          <div class="okuler" id="vitrin"></div>
          <div class="vitrin-alt"><div id="vitrin-sito" aria-live="polite"></div>
            <button type="button" class="ikinci-dugme" id="cevir"></button></div>
        </div>
      </section>

      <section aria-labelledby="modlar-baslik">
        <h2 id="modlar-baslik">Başka nasıl oynayabilirsin?</h2>
        <div class="modlar">
          <button type="button" class="mod mod-savunma" data-mod="savunma">
            <span class="mod-cizim">${savunmaCizimi()}</span>
            <span class="mod-yazi"><b>Virüs Savunması</b><span>Virüsler dalga dalga geliyor. Soruları bil, ATP kazan, organellerini hücrene yerleştir ve 10 dalgaya dayan.</span>
            ${p.savunma ? `<em>Yarım kalan oyunun var, ${p.savunma.s.dalga + 1}. dalgadasın</em>` : rekor('savunma') ? `<em>En iyin: ${rekor('savunma')}. dalga</em>` : ''}</span></button>
          <button type="button" class="mod mod-hasta" data-mod="hasta">
            <span class="mod-cizim">${Cizimler.organel('mitokondri', 'hasta-organel')}</span>
            <span class="mod-yazi"><b>Hasta Hücre</b><span>Belirtilere bak, bozulan organeli bul.</span>${rekor('hasta') ? `<em>En iyin: ${rekor('hasta')} puan</em>` : ''}</span></button>
          <button type="button" class="mod mod-zaman" data-mod="zaman">
            <span class="mod-cizim"><b class="sn">60</b></span>
            <span class="mod-yazi"><b>Zamana Karşı</b><span>60 saniyede kaç organel bilirsin?</span>${rekor('zaman') ? `<em>En iyin: ${rekor('zaman')} puan</em>` : ''}</span></button>
          <button type="button" class="mod mod-gun" data-mod="gun">
            <span class="mod-cizim gun-cizim">${[0, 1, 2, 3, 4].map(i => `<i class="${gunTamam ? (p.gun.sonuc[i] ? 'd' : 'y') : ''}"></i>`).join('')}</span>
            <span class="mod-yazi"><b>Günün Görevi</b><span>${gunTamam ? 'Bugünü tamamladın. Yarın yeni sorular gelecek.' : 'Her gün herkese aynı 5 soru.'}</span>${p.gun.seri > 1 && (gunTamam || p.gun.son === Modlar.dun(bugun)) ? `<em>${p.gun.seri} gün üst üste</em>` : ''}</span></button>
        </div>
        ${zayif.length ? `<div class="tekrar-serit"><div class="simgeler">${zayif.map(id => Cizimler.organel(id)).join('')}</div>
          <p><b>Sana özel tekrar hazır.</b> En çok zorlandıkların: ${zayif.map(id => adlar[id]).join(', ')}.</p>
          <button type="button" class="ikinci-dugme" data-mod="tekrar">Tekrar et</button></div>` : ''}
      </section>

      <section class="ilerleme">
        <div class="seviye-kutu">
          <h2>${s.ad}</h2>
          ${cubuk('Seviye ilerlemesi', oran, 100)}
          <p>${p.puan} puan. ${sonraki ? `${sonraki.ad} olmana ${sonraki.puan - p.puan} puan kaldı.` : 'En yüksek seviyedesin!'}</p>
        </div>
        <div><h2>Rozetlerin: ${p.rozetler.length} / ${icerik.rozetler.length}</h2>${rozetListesi(icerik.rozetler, p.rozetler)}</div>
      </section>
      <footer><button type="button" class="duz" data-git="proje">Proje hakkında</button><button type="button" class="duz" data-git="kayit">Kayıtlar</button><button type="button" class="duz" data-git="olcum">Ölçüm modu</button></footer>`, 'ana');

    const anlat = (duygu, metin) => { $('#vitrin-sito').innerHTML = sitoBalon(duygu, metin); };
    function vitrin() {
      $('#vitrin').innerHTML = Cizimler.hucre(tip, tumu(tip), adlar, { secilir: true });
      $('#cevir').textContent = tip === 'bitki' ? 'Hayvan hücresine bak' : 'Bitki hücresine bak';
      hucreTiklama($('#vitrin'), id => { Ses.cal('tik'); anlat('mutlu', `<b>${Oyun.organel(id).ad}:</b> ${Oyun.organel(id).ozet}`); });
    }
    vitrin();
    anlat('normal', p.puan ? rastgele(icerik.karakter.karsilama.slice(1)) : icerik.karakter.karsilama[0]);
    $('#cevir').onclick = () => { tip = tip === 'bitki' ? 'hayvan' : 'bitki'; vitrin(); anlat('merak', tip === 'bitki' ? 'Bu bir bitki hücresi. Çeperi var, kofulu kocaman!' : 'Bu bir hayvan hücresi. Kloroplast arama, bulamazsın!'); };
    $('#ayarlar').onchange = () => { Depo.ayarla({ seviye: $('[name=seviye]:checked').value }); };
    $$('[data-mod]').forEach(b => { b.onclick = () => { Ses.cal('tik'); ekranlar[b.dataset.mod](); }; });
    gitBagla(ekran);
  }

  /** Menüdeki savunma resmi: ortada hücre, çevresinde virüsler. */
  const savunmaCizimi = () => `<svg viewBox="0 0 320 170" aria-hidden="true">
    <circle cx="160" cy="186" r="104" fill="url(#r-hayvan)" stroke="#FF9A8B" stroke-width="6"/>
    ${[['ribozom', 96, 118, 40], ['golgi', 140, 100, 42], ['lizozom', 188, 104, 36]].map(([id, x, y, b]) => `<svg x="${x}" y="${y}" width="${b}" height="${b}" viewBox="-4 -4 108 108">${Cizimler.ORGANEL[id]}</svg>`).join('')}
    <g stroke="#FFF2A8" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 9"><path d="M112 112L60 58M164 96L176 44M212 112L262 70"/></g>
    ${[['normal', 18, 18, 46], ['zarfli', 150, 0, 48], ['hizli', 256, 30, 34], ['normal', 276, 84, 40], ['hizli', 4, 96, 30], ['kume', 84, 4, 44]].map(([id, x, y, b], i) =>
      `<g class="yuzen" style="--s:${3 + i % 3}s;--d:${-i}s"><svg x="${x}" y="${y}" width="${b}" height="${b}" viewBox="-4 -4 108 108">${Cizimler.VIRUS[id]}</svg></g>`).join('')}</svg>`;

  /** Hücre çizimindeki organellere tıklamayı ve klavyeyle (Enter, boşluk) seçmeyi bağlar. */
  function hucreTiklama(kok, islev) {
    $$('[data-organel]', kok).forEach(g => {
      g.onclick = () => islev(g.dataset.organel);
      g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); islev(g.dataset.organel); } };
    });
  }

  /** Oyun başlamadan hücre (ve istenirse oyuncu sayısı) seçtiren pencere. sonra({ hucre, mod }) çağrılır. */
  function hucreSec(baslik, { ikiKisi = false, notu = '' } = {}, sonra) {
    const tumu = t => icerik.organeller.filter(o => o[t]).map(o => o.id);
    pencereAc(`<h2>${baslik}</h2>
      ${ikiKisi ? secim('mod', 'Kaç kişisiniz?', [['tek', 'Tek kişi'], ['iki', 'İki kişi', 'aynı cihazda']], 'tek') : ''}
      <div class="hucre-sec" id="hucre-sec">${['bitki', 'hayvan'].map(t => `<button type="button" data-hucre="${t}">${Cizimler.hucre(t, tumu(t), null, { calisir: false })}<b>${HUCRE_ADI[t]}</b></button>`).join('')}</div>
      ${ikiKisi ? '<p id="iki-notu" hidden>Hücreler kapalı dağıtılır: Birinize bitki, diğerinize hayvan hücresi gelir.</p>' : ''}${notu ? `<p>${notu}</p>` : ''}`,
      [...(ikiKisi ? [['Sürpriz olsun', () => sonra({ hucre: 'surpriz', mod: $('[name=mod]:checked', pencere).value })]] : []), ['Vazgeç', null, 'ikinci-dugme']], 'genis');
    $$('[data-hucre]', pencere).forEach(b => { b.onclick = () => { pencere.close(); sonra({ hucre: b.dataset.hucre, mod: 'tek' }); }; });
    $$('[name=mod]', pencere).forEach(r => { r.onchange = () => {
      const iki = r.value === 'iki';
      $('#hucre-sec').hidden = iki; $('#iki-notu').hidden = !iki;
      $('[data-i="0"]', pencere).textContent = iki ? 'Hücreleri dağıt' : 'Sürpriz olsun';
    }; });
  }

  /* ---------- Üst çubuk ve başlangıç ---------- */

  const gitBagla = kok => $$('[data-git]', kok).forEach(b => { b.onclick = () => ekranlar[b.dataset.git](); });

  function sesDugmesi() {
    const acik = Depo.ayar().ses, d = $('#ses');
    d.setAttribute('aria-pressed', acik);
    d.setAttribute('aria-label', acik ? 'Sesi kapat' : 'Sesi aç');
    d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor"/>${acik
      ? '<path d="M15.500 9q2 3 0 6M18 6.500q4 5.500 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
      : '<path d="M16 9.500l5 5M21 9.500l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg>`;
  }

  function cikisSor() {
    pencereAc(`<h2>Çıkmak istiyor musun?</h2><p>${ekran.dataset.cikis}</p>`, [['Devam et', null], ['Çık', ekranlar.ana, 'ikinci-dugme']]);
  }

  async function basla() {
    ekranlar.ana = anaEkran;
    $('#marka').onclick = () => ($('#cik').hidden ? anaEkran() : cikisSor());
    $('#cik').onclick = cikisSor;
    $('#ses').onclick = () => { Depo.ayarla({ ses: !Depo.ayar().ses }); sesDugmesi(); Ses.cal('tik'); };
    gitBagla(document.querySelector('.ust'));
    sesDugmesi();
    Efekt.arkaPlan();
    try {
      // Çevrimdışı tek dosyalık sürümde içerik sayfanın içine gömülüdür (bkz. araclar/tek_dosya_yap.py).
      // ?v= sayısı, index.html'deki gibi, yeni sürümde artırılır; böylece tarayıcı eski dosyayı kullanmaz.
      const oku = async yol => (await fetch(`${yol}?v=3`)).json();
      icerik = window.ICERIK || await oku('data/icerik.json');
      Modlar.icerikAyarla(icerik, window.VAKALAR || await oku('data/vakalar.json'));
      Olcum.icerikAyarla(window.TEST || await oku('data/test.json'));
    } catch {
      goster('<h1>Sorular yüklenemedi</h1><p class="buyuk">Dosyayı doğrudan açtıysan bunun yerine <b>organelya-cevrimdisi.html</b> dosyasını aç. İnternetteysen sayfayı yenile.</p>', 'sayfa');
      return;
    }
    adlar = Object.fromEntries(icerik.organeller.map(o => [o.id, o.kisa || o.ad]));
    Oyun.icerikAyarla(icerik);
    Savunma.icerikAyarla(icerik);
    // Adresin sonuna ?olcum=1 eklenirse doğrudan ölçüm modu, ?kontrol=1 eklenirse öğretmen sayfası açılır.
    const adres = new URLSearchParams(location.search);
    if (adres.get('olcum') === '1') ekranlar.olcum();
    else if (adres.get('kontrol') === '1') ekranlar.kontrol();   // öğretmenler için soru listesi
    else anaEkran();
  }
  document.addEventListener('DOMContentLoaded', basla);

  return {
    $, $$, ekran, pencere, ekranlar, HUCRE_ADI, SEVIYE_ADI, goster, duyur, rastgele, pencereAc, sitoBalon, secim, seviyeSecimi,
    rozetListesi, cubuk, karsilastirma, karsilastirPenceresi, hucreTiklama, hucreSec, gitBagla,
    icerik: () => icerik, adlar: () => adlar
  };
})();
