/*
 * ekran-insa.js — "Hücre İnşa Et" oyununun ekranları: oyun tahtası, sonuç ve sertifika.
 * Kurallar oyun.js dosyasındadır; burada yalnızca çizim ve tıklamalar vardır.
 */
(() => {
  const { $, $$, HUCRE_ADI, goster, duyur, rastgele, pencereAc, rozetListesi, cubuk, ekranlar } = Arayuz;
  const KALP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C3 14 2.500 9.500 4 7c2-3.300 6-2.800 8 .5 2-3.300 6-3.800 8-.5 1.500 2.500 1 7-8 13.500z"/></svg>';

  let oyun = null, secili = null, bitince = null;

  /** secim: { mod, seviye, hucre }, sonra: oyun bitince çağrılır (ölçüm modu kendi akışını sürdürür) */
  function oyunuBaslat(secim, sonra = oyunSonu) {
    oyun = Oyun.baslat(secim);
    bitince = sonra;
    goster(`
      <div class="durum" id="durum"></div>
      <section class="kart" id="kart" aria-label="Görev kartı"></section>
      <section class="tahta" id="tahta" aria-label="Hücre tahtası"></section>
      <section class="panel" id="panel"></section>`, 'oyun', {
      oyunda: true,
      cikis: sonra === oyunSonu ? 'Bu oyun yarım kalır ve sonuçları kaydedilmez.' : 'Ölçüm yarım kalır ve hiçbir cevabın kaydedilmez.'
    });

    if (oyun.mod === 'iki') {
      const [a, b] = oyun.oyuncular;
      pencereAc(`<h2>Hücreler dağıtıldı</h2>
        <div class="dagitim">${[a, b].map(o => `<div>${Cizimler.hucre(o.hucre, [])}<b>${o.ad}</b><span>${HUCRE_ADI[o.hucre]}</span></div>`).join('')}</div>
        <p>Sırayla birer kart çekin. Hücresini ilk tamamlayan kazanır.</p>`, [['1. Oyuncu başlasın', tur]]);
    } else {
      pencereAc(`<h2>${HUCRE_ADI[oyun.oyuncular[0].hucre]} kuruyorsun</h2>
        <ol class="nasil"><li>Görev kartını oku ve organeli seç.</li>
        <li>Hücrende varsa <b>Hücreme yerleştir</b>, yoksa <b>Hücremde bulunmaz</b> düğmesine bas.</li>
        <li>Hücrenin ${Oyun.CAN} canı var. Yanlış cevap can götürür, üst üste 3 doğru can getirir.</li>
        <li>Yanlış bildiğin kart, başka bir ipucuyla geri gelir.</li></ol>`, [['Hadi başlayalım', tur]]);
    }
    durumCiz(); tahtaCiz();
  }

  function durumCiz() {
    const toplam = Arayuz.icerik().organeller.length;
    $('#durum').innerHTML = oyun.oyuncular.map((o, i) => {
      const n = o.yerlesen.length + o.taninan.length;
      return `<div class="oyuncu ${o.hucre} ${i === oyun.sira ? 'sirada' : ''}">
        <span class="kim">${oyun.mod === 'iki' ? `${o.ad}<small>${HUCRE_ADI[o.hucre]}</small>` : HUCRE_ADI[o.hucre]}</span>
        <span class="canlar" role="img" aria-label="${o.can} can">${Array.from({ length: Oyun.CAN }, (_, k) => `<i class="${k < o.can ? 'dolu' : ''}">${KALP}</i>`).join('')}</span>
        ${cubuk('İlerleme', n, toplam)}
        <span class="sayi">${n}/${toplam}</span><span class="puan">${o.puan} puan</span></div>`;
    }).join('');
  }

  function tahtaCiz(yeni = null) {
    const o = Oyun.aktif(oyun);
    $('#tahta').className = `tahta can-${o.can}`;
    $('#tahta').innerHTML = Cizimler.hucre(o.hucre, o.yerlesen, Arayuz.adlar(), { yeni }) +
      (o.taninan.length ? `<p class="taninan">Hücrende bulunmayanlar: <b>${o.taninan.map(id => Arayuz.adlar()[id]).join(', ')}</b></p>` : '');
  }

  /** Yeni kart çeker; olay kartıysa pencere açar, görev kartıysa soruyu gösterir. */
  function tur() {
    const kart = Oyun.kartCek(oyun);
    secili = null;
    durumCiz(); tahtaCiz();
    if (kart.tur === 'olay') {
      $('#kart').innerHTML = ''; $('#panel').innerHTML = '';
      const { olay, sonuc, siraGecer } = Oyun.olayUygula(oyun);
      Ses.cal('dalga');
      pencereAc(`<div class="olay">${olay.id === 'virus' ? Cizimler.svg(Cizimler.VIRUS.normal) : Cizimler.organel(olay.simge)}<p class="tur-adi">Olay kartı${oyun.mod === 'iki' ? `, ${Oyun.aktif(oyun).ad}` : ''}</p>
        <h2>${olay.ad}</h2><p>${olay.metin}</p><p><b>${sonuc}</b></p></div>`, [['Devam et', () => {
        if (siraGecer) ilerle(true); else tur();
      }]]);
      durumCiz(); tahtaCiz();
      return;
    }
    soruCiz();
  }

  const sitoKonus = (duygu, metin) => { $('#kart-sito').innerHTML = `<p class="balon">${metin}</p>${Cizimler.sito(duygu)}`; };

  function soruCiz() {
    const o = Oyun.aktif(oyun), k = oyun.kart;
    $('#kart').innerHTML = `
      <div class="kart-ust"><p class="tur-adi">${oyun.mod === 'iki' ? `${o.ad}, görev kartın` : 'Görev kartı'}</p><div class="kart-sito" id="kart-sito" aria-hidden="true"></div></div>
      <p class="gorev">${k.metin}</p>
      <div class="kart-alt">${o.seri >= 2 ? `<span class="seri">${o.seri} doğru üst üste</span>` : ''}
      ${o.carpan !== 1 ? `<span class="seri">${o.carpan === 2 ? 'İki kat puan' : 'Yarım puan'}</span>` : ''}
      <button type="button" class="duz" id="ipucu">İpucu al (−${Oyun.IPUCU_BEDELI} puan)</button></div>`;
    sitoKonus('merak', rastgele(Arayuz.icerik().karakter.merak));
    $('#panel').innerHTML = `
      <h2 class="gizli-metin">Organel havuzu</h2>
      <div class="havuz ${oyun.secenekler.length === 4 ? 'dortlu' : ''}" role="group" aria-label="Organel havuzu">${oyun.secenekler.map(id =>
        `<button type="button" class="tas" data-id="${id}" aria-pressed="false">${Cizimler.organel(id)}<span>${Arayuz.adlar()[id]}</span></button>`).join('')}</div>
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
    $$('.tas').forEach(t => { t.onclick = () => { tasSec(t.dataset.id); Ses.cal('tik'); }; surukle(t); });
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
      const hedef = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#tahta, #bulunmaz');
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
    const tipAdi = HUCRE_ADI[o.hucre].toLocaleLowerCase('tr'), sozler = Arayuz.icerik().karakter;
    secili = null;

    let baslik, metin;
    if (s.dogruMu) {
      baslik = `Doğru! +${s.kazanilan} puan`;
      metin = `${s.var_ ? dogru.bilgi : dogru.neden}${s.seriOdulu ? ` Üst üste 3 doğru için ek puan${s.canArtti ? ' ve 1 can' : ''} kazandın.` : ''}`;
    } else if (s.organelDogru) {
      baslik = `Organel doğru, yeri yanlış`;
      metin = s.var_ ? `${dogru.ad}, ${tipAdi} içinde de bulunur. ${dogru.bilgi}` : dogru.neden;
    } else {
      baslik = `Bu görev ${dogru.ad} için`;
      metin = `${dogru.bilgi} Seçtiğin ${sec.ad} ise şu işi yapar: ${sec.ozet}`;
    }
    const geri = s.dogruMu ? '' : `<p class="geri">${s.zayifladi ? `Canların bitti, hücren zayıfladı: −${Oyun.ZAYIFLAMA} puan. Canların yenilendi. ` : ''}Kart desteye döndü, başka bir ipucuyla yine gelecek.</p>`;
    $('#panel').innerHTML = `<div class="sonuc ${s.dogruMu ? 'dogru' : 'yanlis'}">
      ${Cizimler.organel(s.dogruId)}<div><h2>${baslik}</h2><p>${metin}</p>${geri}</div>
      <div class="dugmeler"><button type="button" class="ana-dugme" id="devam">Devam et</button>
      ${s.organelDogru ? '' : '<button type="button" class="ikinci-dugme" id="karsilastir">İkisini karşılaştır</button>'}</div></div>`;
    $('#ipucu')?.remove();
    durumCiz(); tahtaCiz(s.dogruMu && s.var_ ? s.dogruId : null);
    sitoKonus(s.dogruMu ? 'mutlu' : 'uzgun', rastgele(s.dogruMu ? (o.seri >= 3 ? sozler.seri : sozler.dogru) : sozler.yanlis));
    Ses.cal(s.dogruMu ? (s.var_ ? 'yerles' : 'dogru') : 'yanlis');
    if (s.dogruMu) { if (s.var_) Ses.cal('dogru'); Efekt.ucanYazi(`+${s.kazanilan}`, $('#tahta')); }
    duyur(`${baslik}. ${metin}`);
    if ($('#karsilastir')) $('#karsilastir').onclick = () => Arayuz.karsilastirPenceresi(s.dogruId, s.secilen);
    $('#devam').onclick = () => ilerle(false);
    $('#devam').focus({ preventScroll: true });
    $('#devam').scrollIntoView({ block: 'nearest' });
  }

  function ilerle(siraGecer) {
    Oyun.sonrakiTur(oyun, siraGecer);
    if (!oyun.bitti) { tur(); return; }
    oyun.sureSn = Math.round((Date.now() - new Date(oyun.tarih)) / 1000);
    bitince(oyun);
  }

  /* ---------- Sonuç ve sertifika ---------- */

  const rozetIsle = biten => {
    const o = biten.oyuncular[0], p = Depo.profil();
    return Depo.profilGuncelle(o.puan, o.hucre, Oyun.rozetKazan(biten, p.tamamlanan, p.ustalik));
  };

  /** Normal oyun bitti: kaydet ve sonucu göster. */
  function oyunSonu(biten) {
    Depo.oyunKaydet(biten);
    if (biten.mod === 'tek') {
      sonucEkrani({ oyuncular: biten.oyuncular, yeniRozet: rozetIsle(biten), baslik: 'Sağlıklı bir hücre kurdun!' });
    } else {
      const k = Oyun.kazanan(biten);
      sonucEkrani({ oyuncular: biten.oyuncular, yeniRozet: [], baslik: k ? `${k.ad} kazandı!` : 'Berabere!' });
    }
  }

  /** ustKisim: puanın üstüne eklenecek bölüm (ölçüm modunda test sonuçları), yeniden: [yazı, işlev] */
  function sonucEkrani({ oyuncular, yeniRozet, baslik, ustKisim = '', yeniden = null }) {
    const tek = oyuncular.length === 1, o = oyuncular[0], { seviye } = oyun, icerik = Arayuz.icerik();
    const diger = o.hucre === 'bitki' ? 'hayvan' : 'bitki';
    yeniden ||= tek ? [`Şimdi ${HUCRE_ADI[diger].toLocaleLowerCase('tr')} kur`, () => oyunuBaslat({ mod: 'tek', seviye, hucre: diger })]
      : ['Rövanş oyna', () => oyunuBaslat({ mod: 'iki', seviye, hucre: 'surpriz' })];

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
        isim: isimler[i].trim(), yuzde: y, unvan: Oyun.unvan(y).ad, hucre: p.hucre, seviye, puan: p.puan, bitti: p.bitti, ikiHucre: p.ikiHucre,
        tarih: new Date().toLocaleDateString(Dil.dil() === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
      });
      const hedef = $('#belge');
      if (no !== cizimNo || !hedef) return;   // bu sırada yeni harf yazıldıysa eski çizimi atla
      hedef.width = gecici.width; hedef.height = gecici.height;
      hedef.getContext('2d').drawImage(gecici, 0, 0);
      hedef.setAttribute('aria-label', `Başarı sertifikası: yüzde ${y}, ${Oyun.unvan(y).ad}`);
    }
    function ozetCiz() {
      const p = oyuncular[i], y = Oyun.yuzde(p), hatali = Object.keys(p.hatalar);
      $('#ozet').innerHTML = `${ustKisim}
        <div class="yuzde-kutu"><p class="yuzde ${p.hucre}">%${y}</p>${Cizimler.sito(y >= 50 ? 'mutlu' : 'normal')}</div>
        <h2>${Oyun.unvan(y).ad}</h2>
        <p>${Oyun.unvan(y).soz} ${p.dogru + p.yanlis} cevabın ${p.dogru} tanesi doğruydu ve ${p.puan} puan topladın.</p>
        ${yeniRozet.length ? `<h3>Yeni rozetlerin</h3>${rozetListesi(icerik.rozetler.filter(r => yeniRozet.includes(r.id)), yeniRozet)}` : ''}
        ${hatali.length ? `<h3>Tekrar bak</h3><ul class="tekrar">${hatali.map(id => {
          const x = Oyun.organel(id);
          return `<li>${Cizimler.organel(id)}<div><b>${x.ad}</b><p>${p.ikiHucre ? `${x.bilgi} ${x.neden || ''}` : x[p.hucre] ? x.bilgi : x.neden}</p></div></li>`;
        }).join('')}</ul>` : '<p><b>Hiç yanlış yapmadın!</b></p>'}
        <div class="dugmeler">
          <button type="button" class="ana-dugme" id="yeniden">${yeniden[0]}</button>
          <button type="button" class="ikinci-dugme" id="anaya">Ana ekrana dön</button>
        </div>`;
      $('#yeniden').onclick = yeniden[1];
      $('#anaya').onclick = ekranlar.ana;
    }
    $('#isim').oninput = e => { isimler[i] = e.target.value; belgeCiz(); };
    $('#indir').onclick = () => Sertifika.indir($('#belge'));
    $$('[name=kimin]').forEach(r => { r.onchange = () => { i = Number(r.value); $('#isim').value = isimler[i]; belgeCiz(); ozetCiz(); }; });
    belgeCiz(); ozetCiz();
    Ses.cal('bitis');
    Efekt.konfeti();
    duyur(baslik);
  }

  ekranlar.insa = () => Arayuz.hucreSec('Hangi hücreyi kuracaksın?', { ikiKisi: true }, s => oyunuBaslat({ ...s, seviye: Depo.ayar().seviye }));
  Arayuz.insa = { oyunuBaslat, sonucEkrani, rozetIsle };
})();
