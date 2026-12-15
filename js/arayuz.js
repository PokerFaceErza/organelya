/*
 * arayuz.js — Ekranları çizer ve tıklamaları oyun kurallarına (oyun.js) bağlar.
 * Ekranlar: ana, oyun, sonuc, rehber, kayit ve ölçüm modunun ekranları (test, ara, anket)
 */
(() => {
  const $ = (s, kok = document) => kok.querySelector(s);
  const $$ = (s, kok = document) => [...kok.querySelectorAll(s)];
  const ekran = $('#ekran'), pencere = $('#pencere');

  let icerik, adlar;
  let oyun = null, secili = null;
  let olcum = null;   // ölçüm modu açıksa süren oturum (bkz. olcum.js)
  // Adresin sonuna ?olcum=1 eklenirse ölçüm modu seçili gelir.
  const ayar = { mod: 'tek', seviye: 'ortaokul', hucre: 'bitki', olcum: new URLSearchParams(location.search).get('olcum') === '1' };

  const HUCRE_ADI = { bitki: 'Bitki hücresi', hayvan: 'Hayvan hücresi' };
  const SEVIYE_ADI = { ortaokul: 'Ortaokul', lise: 'Lise' };

  function goster(html, sinif) {
    ekran.className = sinif;
    ekran.innerHTML = html;
    const suruyor = sinif === 'oyun' || olcum !== null;
    document.body.classList.toggle('oyunda', suruyor);
    $('#menu').hidden = suruyor;   // test sırasında cevap anahtarı açılamaz
    $('#cik').hidden = !suruyor;
    window.scrollTo(0, 0);
  }

  const duyur = metin => { $('#duyuru').textContent = metin; };

  /** Onay ve bilgi pencereleri. dugmeler: [[yazı, işlev, sınıf]] */
  function pencereAc(html, dugmeler) {
    pencere.innerHTML = `${html}<div class="dugmeler">${dugmeler.map(([yazi, , sinif], i) =>
      `<button type="button" class="${sinif || 'ana-dugme'}" data-i="${i}">${yazi}</button>`).join('')}</div>`;
    pencere.oncancel = e => e.preventDefault();
    $$('[data-i]', pencere).forEach(b => { b.onclick = () => { pencere.close(); dugmeler[b.dataset.i][1]?.(); }; });
    pencere.showModal();
  }

  /* ---------- Ana ekran ---------- */

  function secim(ad, baslik, secenekler) {
    return `<fieldset><legend>${baslik}</legend><div class="secim">${secenekler.map(([deger, yazi, alt]) => `
      <label><input type="radio" name="${ad}" value="${deger}" ${ayar[ad] === deger ? 'checked' : ''}>
      <span><b>${yazi}</b>${alt ? `<small>${alt}</small>` : ''}</span></label>`).join('')}</div></fieldset>`;
  }

  function anaEkran() {
    oyun = olcum = null;
    const p = Depo.profil();
    const s = [...icerik.seviyeler].reverse().find(x => p.puan >= x.puan);
    const sonraki = icerik.seviyeler.find(x => x.puan > p.puan);
    const oran = sonraki ? 100 * (p.puan - s.puan) / (sonraki.puan - s.puan) : 100;
    const tumu = tip => icerik.organeller.filter(o => o[tip]).map(o => o.id);

    goster(`
      <section class="giris">
        <div class="giris-yazi">
          <h1>Boş bir hücren var. Onu canlandır!</h1>
          <p class="buyuk">Görev kartını oku, hangi organelin konuştuğunu bul ve onu hücrene yerleştir. Dikkat: Bazı organeller senin hücrene ait olmayabilir.</p>
          <form id="ayarlar">
            ${secim('mod', 'Kaç kişisiniz?', [['tek', 'Tek kişi'], ['iki', 'İki kişi', 'aynı cihazda']])}
            ${secim('seviye', 'Seviyeni seç', [['ortaokul', 'Ortaokul', '4 seçenek'], ['lise', 'Lise', '9 seçenek']])}
            <div id="hucre-secimi">${secim('hucre', 'Hangi hücreyi kuracaksın?', [['bitki', 'Bitki'], ['hayvan', 'Hayvan'], ['surpriz', 'Sürpriz']])}</div>
            <label class="olcum-sec" id="olcum-secimi"><input type="checkbox" id="olcum" ${ayar.olcum ? 'checked' : ''}>
              <span><b>Ölçüm modu</b> Ön test, iki hücre, son test ve kısa bir anket. Araştırma için kullanılır.</span></label>
            <p id="iki-notu" hidden>Hücreler kapalı dağıtılır: Birinize bitki, diğerinize hayvan hücresi gelir.</p>
            <button class="ana-dugme dev" type="submit">Oyuna başla</button>
          </form>
        </div>
        <div class="giris-hucre">
          <div class="h-bitki">${Cizimler.hucre('bitki', tumu('bitki'))}</div>
          <div class="h-hayvan">${Cizimler.hucre('hayvan', tumu('hayvan'))}</div>
        </div>
      </section>
      <section class="ilerleme">
        <div class="seviye-kutu">
          <h2>${s.ad}</h2>
          <div class="cubuk" role="progressbar" aria-label="Seviye ilerlemesi" aria-valuenow="${Math.round(oran)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${oran}%"></i></div>
          <p>${p.puan} puan. ${sonraki ? `${sonraki.ad} olmana ${sonraki.puan - p.puan} puan kaldı.` : 'En yüksek seviyedesin!'}</p>
        </div>
        <div><h2>Rozetler</h2>${rozetListesi(icerik.rozetler, p.rozetler)}</div>
      </section>`, 'ana');

    const guncelle = () => {
      ['mod', 'seviye', 'hucre'].forEach(a => { ayar[a] = $(`[name=${a}]:checked`).value; });
      ayar.olcum = $('#olcum').checked;
      $('#olcum-secimi').hidden = ayar.mod === 'iki';
      $('#hucre-secimi').hidden = ayar.mod === 'iki' || ayar.olcum;
      $('#iki-notu').hidden = ayar.mod !== 'iki';
    };
    guncelle();
    $('#ayarlar').onchange = guncelle;
    $('#ayarlar').onsubmit = e => { e.preventDefault(); if (ayar.mod === 'tek' && ayar.olcum) olcumTanitim(); else oyunuBaslat(); };
  }

  const rozetListesi = (liste, kazanilan) => `<ul class="rozetler">${liste.map(r => {
    const var_ = kazanilan.includes(r.id);
    return `<li class="${var_ ? 'kazanildi' : ''}">${Cizimler.organel(r.simge)}<div><b>${r.ad}</b><small>${r.sart}</small>${var_ ? '' : '<span class="gizli-metin">Henüz kazanılmadı</span>'}</div></li>`;
  }).join('')}</ul>`;

  /* ---------- Oyun ekranı ---------- */

  function oyunuBaslat(secim = ayar) {
    oyun = Oyun.baslat(secim);
    goster(`
      <div class="durum" id="durum"></div>
      <section class="kart" id="kart" aria-label="Görev kartı"></section>
      <section class="tahta" id="tahta" aria-label="Hücre tahtası"></section>
      <section class="panel" id="panel"></section>`, 'oyun');

    if (oyun.mod === 'iki') {
      const [a, b] = oyun.oyuncular;
      pencereAc(`<h2>Hücreler dağıtıldı</h2>
        <div class="dagitim">${[a, b].map(o => `<div>${Cizimler.hucre(o.hucre, [])}<b>${o.ad}</b><span>${HUCRE_ADI[o.hucre]}</span></div>`).join('')}</div>
        <p>Sırayla birer kart çekin. Hücresini ilk tamamlayan kazanır.</p>`, [['1. Oyuncu başlasın', tur]]);
    } else {
      pencereAc(`<h2>${HUCRE_ADI[oyun.oyuncular[0].hucre]} kuruyorsun</h2>
        <ol class="nasil"><li>Görev kartını oku ve organeli seç.</li>
        <li>Hücrende varsa <b>Hücreme yerleştir</b>, yoksa <b>Hücremde bulunmaz</b> düğmesine bas.</li>
        <li>Yanlış bildiğin kart, başka bir ipucuyla geri gelir.</li></ol>`, [['Hadi başlayalım', tur]]);
    }
    durumCiz(); tahtaCiz();
  }

  function durumCiz() {
    const toplam = icerik.organeller.length;
    $('#durum').innerHTML = oyun.oyuncular.map((o, i) => {
      const n = o.yerlesen.length + o.taninan.length;
      return `<div class="oyuncu ${o.hucre} ${i === oyun.sira ? 'sirada' : ''}">
        <span class="kim">${oyun.mod === 'iki' ? o.ad : HUCRE_ADI[o.hucre]}${oyun.mod === 'iki' ? `<small>${HUCRE_ADI[o.hucre]}</small>` : ''}</span>
        <div class="cubuk" role="progressbar" aria-label="İlerleme" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${toplam}"><i style="width:${100 * n / toplam}%"></i></div>
        <span class="sayi">${n}/${toplam}</span><span class="puan">${o.puan} puan</span></div>`;
    }).join('');
  }

  function tahtaCiz(yeni) {
    const o = Oyun.aktif(oyun);
    $('#tahta').innerHTML = Cizimler.hucre(o.hucre, o.yerlesen, adlar, yeni) +
      (o.taninan.length ? `<p class="taninan">Hücrende bulunmayanlar: <b>${o.taninan.map(id => adlar[id]).join(', ')}</b></p>` : '');
  }

  /** Yeni kart çeker; olay kartıysa pencere açar, görev kartıysa soruyu gösterir. */
  function tur() {
    const kart = Oyun.kartCek(oyun);
    secili = null;
    durumCiz(); tahtaCiz();
    if (kart.tur === 'olay') {
      $('#kart').innerHTML = ''; $('#panel').innerHTML = '';
      const { olay, sonuc, siraGecer } = Oyun.olayUygula(oyun);
      pencereAc(`<div class="olay">${Cizimler.organel(olay.simge)}<p class="tur-adi">Olay kartı${oyun.mod === 'iki' ? `, ${Oyun.aktif(oyun).ad}` : ''}</p>
        <h2>${olay.ad}</h2><p>${olay.metin}</p><p><b>${sonuc}</b></p></div>`, [['Devam et', () => {
        if (siraGecer) ilerle(true); else tur();
      }]]);
      durumCiz(); tahtaCiz();
      return;
    }
    soruCiz();
  }

  function soruCiz() {
    const o = Oyun.aktif(oyun), k = oyun.kart;
    $('#kart').innerHTML = `
      <p class="tur-adi">${oyun.mod === 'iki' ? `${o.ad}, görev kartın` : 'Görev kartı'}</p>
      <p class="gorev">${k.metin}</p>
      <div class="kart-alt">${o.seri >= 2 ? `<span class="seri">${o.seri} doğru üst üste</span>` : ''}
      ${o.carpan !== 1 ? `<span class="seri">${o.carpan === 2 ? 'İki kat puan' : 'Yarım puan'}</span>` : ''}
      <button type="button" class="duz" id="ipucu">İpucu al (−${Oyun.IPUCU_BEDELI} puan)</button></div>`;
    $('#panel').innerHTML = `
      <h2 class="gizli-metin">Organel havuzu</h2>
      <div class="havuz ${oyun.secenekler.length === 4 ? 'dortlu' : ''}" role="group" aria-label="Organel havuzu">${oyun.secenekler.map(id =>
        `<button type="button" class="tas" data-id="${id}" aria-pressed="false">${Cizimler.organel(id)}<span>${adlar[id]}</span></button>`).join('')}</div>
      <div class="karar">
        <button type="button" class="ana-dugme" id="yerlestir" disabled>Hücreme yerleştir</button>
        <button type="button" class="ikinci-dugme" id="bulunmaz" disabled>Hücremde bulunmaz</button>
      </div>`;

    $('#ipucu').onclick = e => {
      oyun.ipucuAcik = true;
      const p = document.createElement('p');
      p.className = 'ipucu';
      p.textContent = Oyun.organel(k.organel).ipucu;
      e.target.replaceWith(p);
      duyur(p.textContent);
    };
    $$('.tas').forEach(t => { t.onclick = () => tasSec(t.dataset.id); surukle(t); });
    $('#yerlestir').onclick = () => cevap(true);
    $('#bulunmaz').onclick = () => cevap(false);
    window.scrollTo({ top: 0 });   // telefonda yeni kart her zaman görünsün
    duyur(k.metin);
  }

  function tasSec(id) {
    secili = id;
    $$('.tas').forEach(t => t.setAttribute('aria-pressed', t.dataset.id === id));
    $('#yerlestir').disabled = $('#bulunmaz').disabled = false;
  }

  /** Fareyle sürükleme: taş hücreye ya da "Hücremde bulunmaz" düğmesine bırakılabilir. */
  function surukle(tas) {
    tas.onpointerdown = b => {
      if (b.pointerType === 'touch' || b.button !== 0) return;   // dokunmatikte seç + düğme kullanılır
      let golge = null;
      const hedef = e => {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        return el?.closest('#tahta, #bulunmaz');
      };
      const tasi = e => {
        if (!golge) {
          if (Math.hypot(e.clientX - b.clientX, e.clientY - b.clientY) < 8) return;
          golge = document.createElement('div');
          golge.className = 'golge';
          golge.innerHTML = Cizimler.organel(tas.dataset.id);
          document.body.append(golge);
          tasSec(tas.dataset.id);
        }
        golge.style.transform = `translate(${e.clientX - 38}px, ${e.clientY - 38}px)`;
        const h = hedef(e);
        $$('#tahta, #bulunmaz').forEach(x => x.classList.toggle('hedef', x === h));
      };
      const birak = e => {
        removeEventListener('pointermove', tasi);
        removeEventListener('pointerup', birak);
        removeEventListener('pointercancel', birak);
        if (!golge) return;
        golge.remove();
        const h = e.type === 'pointerup' ? hedef(e) : null;
        $$('#tahta, #bulunmaz').forEach(x => x.classList.remove('hedef'));
        if (h) cevap(h.id === 'tahta');
      };
      addEventListener('pointermove', tasi);
      addEventListener('pointerup', birak);
      addEventListener('pointercancel', birak);
    };
  }

  function cevap(yerlestir) {
    if (!secili) return;
    const o = Oyun.aktif(oyun);
    const s = Oyun.cevapla(oyun, secili, yerlestir);
    const dogru = Oyun.organel(s.dogruId), sec = Oyun.organel(s.secilen);
    const tipAdi = HUCRE_ADI[o.hucre].toLocaleLowerCase('tr');
    secili = null;

    let baslik, metin;
    if (s.dogruMu) {
      baslik = `Doğru! +${s.kazanilan} puan`;
      metin = `${s.var_ ? dogru.bilgi : dogru.neden}${s.seriOdulu ? ' Üst üste 3 doğru için ek puan kazandın.' : ''}`;
    } else if (s.organelDogru) {
      baslik = `Organel doğru, yeri yanlış`;
      metin = s.var_ ? `${dogru.ad}, ${tipAdi} içinde de bulunur. ${dogru.bilgi}` : dogru.neden;
    } else {
      baslik = `Bu görev ${dogru.ad} için`;
      metin = `${dogru.bilgi} Seçtiğin ${sec.ad} ise şu işi yapar: ${sec.ozet}`;
    }
    const geri = s.dogruMu ? '' : '<p class="geri">Kart desteye döndü, başka bir ipucuyla yine gelecek.</p>';
    $('#panel').innerHTML = `<div class="sonuc ${s.dogruMu ? 'dogru' : 'yanlis'}">
      ${Cizimler.organel(s.dogruId)}<div><h2>${baslik}</h2><p>${metin}</p>${geri}</div>
      <button type="button" class="ana-dugme" id="devam">Devam et</button></div>`;
    const ip = $('#ipucu'); if (ip) ip.remove();
    durumCiz(); tahtaCiz(s.dogruMu && s.var_ ? s.dogruId : null);
    duyur(`${baslik}. ${metin}`);
    $('#devam').onclick = () => ilerle(false);
    $('#devam').focus({ preventScroll: true });
    $('#devam').scrollIntoView({ block: 'nearest' });
  }

  function ilerle(siraGecer) {
    Oyun.sonrakiTur(oyun, siraGecer);
    if (!oyun.bitti) { tur(); return; }
    oyun.sureSn = Math.round((Date.now() - new Date(oyun.tarih)) / 1000);
    if (olcum) olcumOyunBitti(); else oyunSonu();
  }

  /* ---------- Sonuç ve sertifika ---------- */

  const rozetIsle = () => {
    const o = oyun.oyuncular[0];
    return Depo.profilGuncelle(o.puan, o.hucre, Oyun.rozetKazan(oyun, Depo.profil().tamamlanan));
  };

  /** Normal oyun bitti: kaydet ve sonucu göster. */
  function oyunSonu() {
    Depo.oyunKaydet(oyun);
    if (oyun.mod === 'tek') {
      sonucEkrani({ oyuncular: oyun.oyuncular, yeniRozet: rozetIsle(), baslik: 'Sağlıklı bir hücre kurdun!' });
    } else {
      const k = Oyun.kazanan(oyun);
      sonucEkrani({ oyuncular: oyun.oyuncular, yeniRozet: [], baslik: k ? `${k.ad} kazandı!` : 'Berabere!' });
    }
  }

  /** olcumSonucu: yalnızca ölçüm modunda, biten ölçüm oturumu */
  function sonucEkrani({ oyuncular, yeniRozet, baslik, olcumSonucu = null }) {
    const tek = oyuncular.length === 1, o = oyuncular[0];
    const diger = o.hucre === 'bitki' ? 'hayvan' : 'bitki';

    goster(`
      <h1>${baslik}</h1>
      <div class="sonuc-izgara">
        <section class="sertifika">
          ${tek ? '' : `<div class="secim" role="group" aria-label="Kimin sertifikası?">${oyuncular.map((p, i) =>
            `<label><input type="radio" name="kimin" value="${i}" ${i ? '' : 'checked'}><span><b>${p.ad}</b><small>%${Oyun.yuzde(p)}, ${p.puan} puan</small></span></label>`).join('')}</div>`}
          <canvas id="belge" role="img"></canvas>
          <label class="isim">Sertifikadaki isim
            <input id="isim" maxlength="40" autocomplete="off" placeholder="İstersen adını yaz"></label>
          <p class="kucuk">İsim yalnızca resme yazılır, kaydedilmez.</p>
          <button type="button" class="ana-dugme" id="indir">Sertifikayı indir</button>
        </section>
        <section class="ozet" id="ozet"></section>
      </div>`, 'bitis');

    const isimler = ['', ''];
    let i = 0, cizimNo = 0;
    async function belgeCiz() {
      const p = oyuncular[i], y = Oyun.yuzde(p), no = ++cizimNo;
      const gecici = document.createElement('canvas');
      await Sertifika.ciz(gecici, {
        isim: isimler[i].trim(), yuzde: y, unvan: Oyun.unvan(y).ad, hucre: p.hucre, seviye: oyun.seviye, puan: p.puan, bitti: p.bitti, ikiHucre: p.ikiHucre,
        tarih: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
      });
      const hedef = $('#belge');
      if (no !== cizimNo || !hedef) return;   // bu sırada yeni harf yazıldıysa eski çizimi atla
      hedef.width = gecici.width; hedef.height = gecici.height;
      hedef.getContext('2d').drawImage(gecici, 0, 0);
      hedef.setAttribute('aria-label', `Başarı sertifikası: yüzde ${y}, ${Oyun.unvan(y).ad}`);
    }
    function ozetCiz() {
      const p = oyuncular[i], y = Oyun.yuzde(p), hatali = Object.keys(p.hatalar);
      $('#ozet').innerHTML = `${olcumSonucu ? testOzeti(olcumSonucu) : ''}
        <p class="yuzde ${p.hucre}">%${y}</p>
        <h2>${Oyun.unvan(y).ad}</h2>
        <p>${Oyun.unvan(y).soz} ${p.dogru + p.yanlis} cevabın ${p.dogru} tanesi doğruydu ve ${p.puan} puan topladın.</p>
        ${yeniRozet.length ? `<h3>Yeni rozetlerin</h3>${rozetListesi(icerik.rozetler.filter(r => yeniRozet.includes(r.id)), yeniRozet)}` : ''}
        ${hatali.length ? `<h3>Tekrar bak</h3><ul class="tekrar">${hatali.map(id => {
          const x = Oyun.organel(id);
          return `<li>${Cizimler.organel(id)}<div><b>${x.ad}</b><p>${p.ikiHucre ? `${x.bilgi} ${x.neden || ''}` : x[p.hucre] ? x.bilgi : x.neden}</p></div></li>`;
        }).join('')}</ul>` : '<p><b>Hiç yanlış yapmadın!</b></p>'}
        <div class="dugmeler">
          <button type="button" class="ana-dugme" id="yeniden">${olcumSonucu ? 'Sıradaki oyuncuya geç' : tek ? `Şimdi ${HUCRE_ADI[diger].toLocaleLowerCase('tr')} kur` : 'Rövanş oyna'}</button>
          <button type="button" class="ikinci-dugme" id="anaya">Ana ekrana dön</button>
        </div>`;
      $('#yeniden').onclick = () => {
        if (olcumSonucu) { Depo.yeniOyuncu(); anaEkran(); return; }
        if (tek) ayar.hucre = diger;
        oyunuBaslat();
      };
      $('#anaya').onclick = anaEkran;
    }
    $('#isim').oninput = e => { isimler[i] = e.target.value; belgeCiz(); };
    $('#indir').onclick = () => Sertifika.indir($('#belge'));
    $$('[name=kimin]').forEach(r => { r.onchange = () => { i = Number(r.value); $('#isim').value = isimler[i]; belgeCiz(); ozetCiz(); }; });
    belgeCiz(); ozetCiz();
    duyur(baslik);
  }

  /* ---------- Ölçüm modu ---------- */

  function olcumTanitim() {
    olcum = Olcum.baslat(ayar.seviye);
    goster(`<h1>Ölçüm moduna hoş geldin</h1>
      <p class="buyuk">Bu mod, oyunun öğrenmeye yardımcı olup olmadığını araştırmak için hazırlandı.</p>
      <ol class="adimlar"><li>10 soruluk ön test</li><li>Bitki hücresini kur</li><li>Hayvan hücresini kur</li><li>10 soruluk son test</li><li>4 maddelik anket</li></ol>
      <ul class="sartlar">
        <li>Katılmak gönüllüdür. İstediğin an üstteki düğmeyle çıkabilirsin; o zaman cevapların kaydedilmez.</li>
        <li>Adın sorulmaz. Cevapların rastgele bir kodla, yalnızca bu cihazda saklanır.</li>
        <li>Bu bir sınav değil, not verilmez. Bilmediğin soruda “Bilmiyorum” seçeneğini işaretle.</li>
        <li>18 yaşından küçüksen, başlamadan önce velinin onay vermiş olması gerekir.</li>
      </ul>
      <div class="dugmeler"><button type="button" class="ana-dugme" id="kabul">Katılmak istiyorum</button>
        <button type="button" class="ikinci-dugme" id="anaya">Vazgeç</button></div>`, 'sayfa');
    $('#kabul').onclick = () => testEkrani('on');
    $('#anaya').onclick = anaEkran;
  }

  /** tur: 'on' (ön test) veya 'son' (son test). Sorular tek tek gösterilir, geri dönülmez. */
  function testEkrani(tur) {
    const test = olcum[tur] = Olcum.testHazirla(olcum.seviye);
    const soruGoster = () => {
      const n = test.cevaplar.length, s = test.sorular[n], toplam = test.sorular.length;
      goster(`<p class="tur-adi">${tur === 'on' ? 'Ön test' : 'Son test'}, soru ${n + 1} / ${toplam}</p>
        <div class="cubuk" role="progressbar" aria-label="Test ilerlemesi" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${toplam}"><i style="width:${100 * n / toplam}%"></i></div>
        <form id="soru"><fieldset><legend class="gorev">${s.soru}</legend>
          <div class="siklar">${s.siklar.map((x, i) => `<label><input type="radio" name="sik" value="${i}"><span>${x}</span></label>`).join('')}</div></fieldset>
          <button type="submit" class="ana-dugme dev" disabled>${n + 1 === toplam ? 'Testi bitir' : 'Sonraki soru'}</button></form>`, 'test');
      $('#soru').onchange = () => { $('#soru button').disabled = false; };
      $('#soru').onsubmit = e => {
        e.preventDefault();
        const secim = $('[name=sik]:checked');
        if (!secim) return;
        Olcum.testCevapla(test, s.siklar[secim.value]);
        if (test.cevaplar.length < toplam) soruGoster();
        else if (tur === 'on') araEkran('Ön test tamam', 'Şimdi oyun zamanı. Önce bitki hücresini kuracaksın.', 'Bitki hücresine geç', olcumOyunu);
        else anketEkrani();
      };
      ekran.focus({ preventScroll: true });
      duyur(`Soru ${n + 1}. ${s.soru}`);
    };
    soruGoster();
  }

  function araEkran(baslik, metin, dugme, sonra) {
    goster(`<h1>${baslik}</h1><p class="buyuk">${metin}</p><button type="button" class="ana-dugme dev" id="gec">${dugme}</button>`, 'sayfa');
    $('#gec').onclick = sonra;
    $('#gec').focus();
  }

  const olcumOyunu = () => oyunuBaslat({ mod: 'tek', seviye: olcum.seviye, hucre: olcum.hucreler[olcum.oyunlar.length] });

  function olcumOyunBitti() {
    olcum.oyunlar.push(oyun);
    const y = Oyun.yuzde(oyun.oyuncular[0]);
    if (olcum.oyunlar.length < olcum.hucreler.length) {
      araEkran('Bitki hücresi tamam!', `Başarın: %${y}. Sırada hayvan hücresi var.`, 'Hayvan hücresine geç', olcumOyunu);
    } else {
      araEkran('İki hücreyi de kurdun!', `Hayvan hücresindeki başarın: %${y}. Şimdi son testi çöz, ardından sertifikanı al.`, 'Son teste geç', () => testEkrani('son'));
    }
  }

  function anketEkrani() {
    const { maddeler, secenekler } = Olcum.anket();
    goster(`<h1>Son olarak, ne düşünüyorsun?</h1>
      <p class="buyuk">Doğru ya da yanlış cevap yok. İstemediğin maddeyi boş bırakabilirsin.</p>
      <form id="anket">${maddeler.map((m, i) => `<fieldset><legend>${m}</legend><div class="siklar yatay">${secenekler.map((s, j) =>
        `<label><input type="radio" name="m${i}" value="${j + 1}"><span>${s}</span></label>`).join('')}</div></fieldset>`).join('')}
      <button type="submit" class="ana-dugme dev">Bitir ve sertifikamı göster</button></form>`, 'sayfa');
    $('#anket').onsubmit = e => {
      e.preventDefault();
      olcum.anket = maddeler.map((_, i) => { const x = $(`[name=m${i}]:checked`); return x ? Number(x.value) : null; });
      olcumSonu();
    };
  }

  /** Her şey bitti: kaydet, iki oyunu birleştir ve tek sertifika göster. */
  function olcumSonu() {
    const biten = olcum;
    Depo.olcumKaydet(biten);
    const yeniRozet = biten.oyunlar.flatMap(x => { oyun = x; return rozetIsle(); });
    const [a, b] = biten.oyunlar.map(x => x.oyuncular[0]);
    const toplam = {
      ad: 'Oyuncu', hucre: 'bitki', ikiHucre: true, bitti: true, puan: a.puan + b.puan,
      dogru: a.dogru + b.dogru, yanlis: a.yanlis + b.yanlis, hatalar: { ...a.hatalar, ...b.hatalar }
    };
    olcum = null;
    sonucEkrani({ oyuncular: [toplam], yeniRozet, baslik: 'Tamamladın, teşekkürler!', olcumSonucu: biten });
  }

  function testOzeti(o) {
    const on = Olcum.puan(o.on.cevaplar), son = Olcum.puan(o.son.cevaplar), fark = son.dogru - on.dogru;
    const yorum = fark > 0 ? `Son testte ${fark} soru daha fazla bildin.`
      : fark === 0 ? 'İki testte de aynı sayıda soru bildin.' : 'Bu kez son testin daha düşük çıktı. Bu olabilir, rehbere göz atıp yeniden oynayabilirsin.';
    return `<div class="test-ozeti"><h2>Test sonuçların</h2>${cubukSatiri('Ön test', on)}${cubukSatiri('Son test', son)}<p>${yorum}</p></div>
      <h3>Oyundaki başarın</h3>`;
  }

  const cubukSatiri = (ad, p) => `<div class="cubuk-satiri"><span>${ad}</span><div class="cubuk"><i style="width:${p.yuzde}%"></i></div><b>${p.dogru} / ${p.toplam}</b></div>`;

  /* ---------- Organel rehberi (cevap anahtarı) ---------- */

  function rehberEkrani() {
    goster(`<h1>Organel rehberi</h1>
      <p class="buyuk">Oyunun cevap anahtarı: Organellerin görevleri ve hangi hücrede bulundukları.</p>
      <ul class="rehber">${icerik.organeller.map(o => `<li>${Cizimler.organel(o.id)}<div><h2>${o.ad}</h2>
        <p class="nerede"><span class="${o.bitki ? 'bitki' : 'yok'}">Bitkide ${o.bitki ? 'var' : 'yok'}</span> <span class="${o.hayvan ? 'hayvan' : 'yok'}">Hayvanda ${o.hayvan ? 'var' : 'yok'}</span></p>
        <p>${o.bilgi}</p>${o.neden ? `<p>${o.neden}</p>` : ''}</div></li>`).join('')}</ul>
      <p class="kucuk">Çekirdek, hücrenin temel bir bölümüdür; pek çok kaynakta organellerden ayrı ele alınır. Oyunda kolaylık olsun diye diğerleriyle birlikte yer alır. Çizimler gerçek boyutları göstermez.</p>
      <button type="button" class="ana-dugme" id="anaya">Ana ekrana dön</button>`, 'sayfa');
    $('#anaya').onclick = anaEkran;
  }

  /* ---------- Kayıtlar (öğretmen / araştırma için) ---------- */

  function indirMetin(metin, ad) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([metin], { type: 'text/csv;charset=utf-8' }));
    a.download = ad;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function kayitEkrani() {
    const oyunlar = Depo.oyunlar();
    // Öğrenmeyi ölçmek için organel başına İLK cevaplara bakılır, tekrar soruları sayılmaz.
    const ilk = oyunlar.flatMap(o => o.cevaplar).filter(c => !c.tekrar);
    const satirlar = icerik.organeller.map(o => {
      const c = ilk.filter(x => x.organel === o.id), d = c.filter(x => x.dogru).length;
      return { o, n: c.length, d, y: c.length ? Math.round(100 * d / c.length) : 0 };
    });
    // Ortalamaya yalnızca her oyuncunun ilk ölçümü girer; daha önce oynamış olanlar da sayılmaz.
    const olcumler = Depo.olcumler(), temiz = olcumler.filter(o => !o.oncekiOlcum && !o.oncekiOyun);
    const oranHucre = y => `<td><div class="oran"><i style="width:${y}%"></i></div><span>%${y}</span></td>`;
    // Ortaokul ve lise farklı sorular çözdüğü için ortalamaları ayrı tablolarda gösterilir.
    const seviyeTablosu = seviye => {
      const grup = temiz.filter(o => o.seviye === seviye);
      if (!grup.length) return '';
      const ort = (t, konu) => Math.round(grup.reduce((n, o) => n + Olcum.puan(o[t], konu).yuzde, 0) / grup.length);
      return `<h3>${SEVIYE_ADI[seviye]}, ${grup.length} kişi</h3>
        <table class="olcum-tablo"><thead><tr><th>Bölüm</th><th>Ön test</th><th>Son test</th></tr></thead><tbody>${
          [['Tüm sorular'], ['Organel görevleri', 'gorev'], ['Bitki-hayvan farkı', 'hucre_farki']].map(([ad, konu]) =>
            `<tr><th scope="row">${ad}</th>${oranHucre(ort('on', konu))}${oranHucre(ort('son', konu))}</tr>`).join('')}</tbody></table>`;
    };
    const olcumBolumu = !olcumler.length ? '' : `<h2>Ön test ve son test</h2>
      ${seviyeTablosu('ortaokul')}${seviyeTablosu('lise')}
      <p>${olcumler.length} ölçüm kayıtlı. Ortalamalar ${temiz.length} kişiye dayanıyor: Oyunu daha önce oynamış veya testi ikinci kez çözmüş olanlar ortalamaya girmez, ama indirilen dosyada yer alır.</p>
      <div class="dugmeler"><button type="button" class="ana-dugme" id="csv-olcum">Ölçüm sonuçlarını indir (CSV)</button>
        <button type="button" class="ana-dugme" id="csv-test">Test cevaplarını indir (CSV)</button></div>`;

    goster(`<h1>Kayıtlar</h1>
      <p class="buyuk">Biten oyunlar kimlik bilgisi olmadan, yalnızca bu cihazda saklanır. Buradan dosya olarak indirip analiz edebilirsin.</p>
      <section class="kod"><p>Şu anki oyuncu kodu: <b>${Depo.profil().kod}</b></p>
        <button type="button" class="ikinci-dugme" id="yeni-oyuncu">Yeni oyuncuya geç</button></section>
      ${olcumBolumu}
      ${oyunlar.length ? `
        <h2>Oyunda ilk denemede doğru bilme oranı</h2>
        <table><thead><tr><th>Organel</th><th>Oran</th><th>Doğru / cevap</th></tr></thead><tbody>${satirlar.map(s =>
          `<tr><th scope="row">${s.o.ad}</th><td><div class="oran"><i style="width:${s.y}%"></i></div><span>${s.n ? `%${s.y}` : 'veri yok'}</span></td><td>${s.d} / ${s.n}</td></tr>`).join('')}</tbody></table>
        <p>${oyunlar.length} oyun kayıtlı.</p>
        <div class="dugmeler"><button type="button" class="ana-dugme" id="csv-oyun">Oyun özetlerini indir (CSV)</button>
          <button type="button" class="ana-dugme" id="csv-cevap">Tüm cevapları indir (CSV)</button>
          <button type="button" class="duz tehlike" id="sil">Kayıtları sil</button></div>`
      : '<p class="bos-durum">Henüz biten oyun yok. Bir hücre tamamlandığında sonuçlar burada görünür.</p>'}
      <button type="button" class="ikinci-dugme" id="anaya">Ana ekrana dön</button>`, 'sayfa');
    $('#anaya').onclick = anaEkran;
    $('#yeni-oyuncu').onclick = () => pencereAc(`<h2>Yeni oyuncuya geçilsin mi?</h2><p>Puan ve rozetler sıfırlanır, yeni bir kod verilir. Biten oyunların kayıtları silinmez.</p>`,
      [['Yeni oyuncuya geç', () => { Depo.yeniOyuncu(); kayitEkrani(); }], ['Vazgeç', null, 'ikinci-dugme']]);
    if (!oyunlar.length) return;
    if (olcumler.length) {
      $('#csv-olcum').onclick = () => indirMetin(Depo.olcumCsv(), 'organelya-olcumler.csv');
      $('#csv-test').onclick = () => indirMetin(Depo.testCsv(), 'organelya-test-cevaplari.csv');
    }
    $('#csv-oyun').onclick = () => indirMetin(Depo.oyunCsv(), 'organelya-oyunlar.csv');
    $('#csv-cevap').onclick = () => indirMetin(Depo.cevapCsv(), 'organelya-cevaplar.csv');
    $('#sil').onclick = () => pencereAc(`<h2>Bütün kayıtlar silinsin mi?</h2><p>${oyunlar.length} oyunun ve ${olcumler.length} ölçümün sonuçları bu cihazdan kalıcı olarak silinir. Önce CSV dosyalarını indirdiğinden emin ol.</p>`,
      [['Vazgeç', null, 'ana-dugme'], ['Kayıtları sil', () => { Depo.kayitlariSil(); kayitEkrani(); }, 'ikinci-dugme']]);
  }

  /* ---------- Başlangıç ---------- */

  $('#marka').onclick = () => (olcum || (oyun && !oyun.bitti) ? $('#cik').click() : anaEkran());
  $('#cik').onclick = () => pencereAc(`<h2>Çıkmak istiyor musun?</h2><p>${olcum ? 'Ölçüm yarım kalır ve hiçbir cevabın kaydedilmez.' : 'Bu oyun yarım kalır ve sonuçları kaydedilmez.'}</p>`,
    [['Devam et', null], ['Çık', anaEkran, 'ikinci-dugme']]);
  $$('[data-git]').forEach(b => { b.onclick = { rehber: rehberEkrani, kayit: kayitEkrani }[b.dataset.git]; });

  async function yukle() {
    try {
      // Çevrimdışı tek dosyalık sürümde içerik sayfanın içine gömülüdür (bkz. araclar/tek_dosya_yap.py).
      const oku = async yol => (await fetch(yol)).json();
      icerik = window.ICERIK || await oku('data/icerik.json');
      Olcum.icerikAyarla(window.TEST || await oku('data/test.json'));
    } catch {
      goster('<h1>Sorular yüklenemedi</h1><p class="buyuk">Dosyayı doğrudan açtıysan bunun yerine <b>organelya-cevrimdisi.html</b> dosyasını aç. İnternetteysen sayfayı yenile.</p>', 'sayfa');
      return;
    }
    adlar = Object.fromEntries(icerik.organeller.map(o => [o.id, o.kisa || o.ad]));
    Oyun.icerikAyarla(icerik);
    anaEkran();
  }
  yukle();
})();
