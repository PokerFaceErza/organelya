/*
 * ekran-savunma.js — Virüs Savunması'nın ekranı: canvas çizimi, yuvalar ve sağdaki (telefonda alttaki) panel.
 * Kurallar savunma.js dosyasındadır. Burada her karede Savunma.adim() çağrılır ve sonucu çizilir.
 */
(() => {
  const { $, $$, goster, duyur, pencere, pencereAc, ekranlar } = Arayuz;
  const GORUS = 236;         // merkezden bu kadar uzağı (dünya birimi) ekranda görünür
  const AGIR_CEKIM = .3;     // dalga sırasında soru ya da organel listesi açıkken oyunun hızı
  const RENK = { ribozom: '#8FC8FF', golgi: '#FFCB4F', lizozom: '#7FF0E2', koful: '#BFE9FF', sentrozom: '#FFE0BF', er: '#FF8AC6' };
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let resimler = null;

  const VIRUS_RENGI = { normal: '#FF6FA8', hizli: '#FFD25E', zarfli: '#C08BFF', kume: '#FF86C2', dev: '#FF5C86', kalkanli: '#7FD8FF', kral: '#FFB340' };

  async function resimleriYukle() {
    const liste = [...Object.keys(Cizimler.ORGANEL), 'kucuk-koful', 'savunma-hayvan', 'savunma-bitki', 'arka-hucre', ...Object.keys(Cizimler.VIRUS).map(t => 'v-' + t)];
    resimler = Object.fromEntries(await Promise.all(liste.map(async ad => [ad, await Cizimler.resim(ad)])));
    // Işık ve gölge lekeleri bir kez hazırlanır, sonra hızlıca damga gibi basılır.
    const leke = (renk, orta) => {
      const t = document.createElement('canvas'), k = t.getContext('2d'); t.width = t.height = 64;
      const d = k.createRadialGradient(32, 32, 0, 32, 32, 32);
      d.addColorStop(0, renk); d.addColorStop(.45, orta); d.addColorStop(1, 'transparent');
      k.fillStyle = d; k.fillRect(0, 0, 64, 64);
      return t;
    };
    resimler.golge = leke('rgb(0 0 0 / .75)', 'rgb(0 0 0 / .35)');
    Object.entries({ ...RENK, ...VIRUS_RENGI, atp: '#FFE27A', yuva: '#BFEFEF' }).forEach(([ad, renk]) => { resimler['isik-' + ad] = leke(renk, renk + '55'); });
  }

  /**
   * kayit: yarım kalan bir oyundan devam ediliyorsa onun sakladığı durum
   * secenek: { uzman, gorev } gorev: hikâye bölümü ({ dalga, sonDalga, atp, bitince(sonuc) }); bölümler saklanmaz
   */
  async function basla(hucre, kayit = null, { uzman = false, gorev = null } = {}) {
    const s = kayit ? JSON.parse(JSON.stringify(kayit.s)) : Savunma.baslat(hucre, Depo.ayar().seviye, { uzman, ...(gorev || {}) }), { seviye } = s;
    s.sonDalga ??= Savunma.SON_DALGA;   // önceki sürümde saklanan oyunlarda bu bilgi yoktur
    const zor = s.uzman || seviye === 'lise';   // zor sorular: 3B modeldeki parçalar
    const deste = Modlar.zamanBaslat(seviye);               // soru destesi: kartlar karışık gelir, aynı organel art arda çıkmaz
    const tuzaklar = new Set(kayit ? kayit.tuzaklar : []);  // oyuncunun "bu hücrede bulunmaz" diye öğrendikleri
    const gucu = Savunma.OZEL_GUC[s.hucre];
    /** Yalnızca dalga aralarında saklanır; dalga sırasında çıkan oyuncu o dalganın başından devam eder. */
    const sakla = () => { if (!gorev && s.durum === 'hazirlik' && (s.dalga || s.cevaplar.length)) Depo.savunmaSakla({ s, tuzaklar: [...tuzaklar] }); };
    let gorunum = 'ana', yuva = null, soru = null, hizli = false, bitti = false, no, son = 0, efektler = [], isaret = 0, zarKizil = 0, sarsinti = 0, sonAtp = -1;

    goster(`<div class="alan" id="alan"><canvas id="tuval" aria-hidden="true"></canvas>
        <div class="gosterge"><span><small>Dalga</small><b id="g-dalga"></b></span><span class="g-atp"><small>ATP</small><b id="g-atp"></b></span>
          <span class="g-can"><small>Hücre zarı</small><div class="cubuk" role="progressbar" aria-label="Hücre zarının dayanıklılığı" aria-valuemin="0" aria-valuemax="100" id="g-can"><i></i></div></span></div>
        <div id="yuvalar">${s.yuvalar.map((_, i) => `<button type="button" class="yuva" data-yuva="${i}"></button>`).join('')}</div></div>
        <div class="kral-cubuk" id="kral" hidden><b>Kral Virüs</b><div class="cubuk"><i></i></div></div>
      <section class="sv-panel" id="sv-panel"></section>`, 'savunma',
    { oyunda: true, cikis: gorev ? 'Bölüm yarım kalır.' : 'Oyunun saklanır. Döndüğünde bu dalganın başından devam edebilirsin.', kapaninca: () => { bitti = true; cancelAnimationFrame(no); gozlem.disconnect(); } });

    const tuval = $('#tuval'), c = tuval.getContext('2d'), alan = $('#alan'), panel = $('#sv-panel');
    let olcek = 1, g = 0, y = 0;
    function boyutla() {
      g = alan.clientWidth; y = alan.clientHeight;
      const yogun = Math.min(2, devicePixelRatio || 1);
      tuval.width = g * yogun; tuval.height = y * yogun;
      olcek = Math.min(g, y) / 2 / GORUS;
      c.setTransform(yogun, 0, 0, yogun, 0, 0);
      $$('.yuva').forEach((b, i) => {
        const p = Savunma.yuvaYeri(i), r = Math.max(44, 66 * olcek);
        b.style.cssText = `left:${g / 2 + p.x * olcek - r / 2}px;top:${y / 2 + p.y * olcek - r / 2}px;width:${r}px;height:${r}px`;
      });
    }
    const gozlem = new ResizeObserver(boyutla);
    gozlem.observe(alan);
    boyutla();
    if (!resimler) await resimleriYukle();
    if (bitti) return;

    /* ---------- Panel ---------- */

    const ad = id => Oyun.organel(id).ad;
    const virusSayilari = () => {
      const plan = Savunma.dalgaPlani(s.dalga + 1);
      return Object.keys(Savunma.VIRUS).filter(t => plan[t]).map(t => `<span class="virus-say">${Cizimler.svg(Cizimler.VIRUS[t])}<b>${plan[t]}</b></span>`).join('');
    };
    const YENI_VIRUS = {
      3: 'Yeni virüs: sarı olanlar küçük ama çok hızlı. Sentrozom onları yavaşlatır.',
      4: 'Yeni virüs: zarflı virüsler dayanıklıdır. Yükseltilmiş organeller işini kolaylaştırır.',
      6: 'Yeni virüs: kümeler yok olunca dağılıyor. Golgi aygıtı kalabalığa karşı çok işe yarar.',
      8: 'Yeni virüs: mavi kalkanlılar. Önce protein kalkanlarını kırman gerekiyor.',
      10: 'Dikkat! Kral Virüs geliyor. Yardımcı çağırır ve canı yarıya inince bir süre korunur. Özel gücünü ona sakla!'
    };
    function oneri() {
      if (YENI_VIRUS[s.dalga + 1] && s.yuvalar.some(Boolean)) return YENI_VIRUS[s.dalga + 1];
      const n = s.yuvalar.filter(Boolean).length;
      if (!n) return 'Soru çözüp ATP topla, sonra kırmızı okun yanındaki yuvaya dokun ve bir organel yerleştir. Ribozom iyi bir başlangıç!';
      if (s.dalga + 1 === 5) return 'Dev virüs geliyor! Okun olduğu tarafı güçlendir.';
      if (s.dalga === 1) return 'Enerji üreten bir organel, sonraki dalgalarda sana çok ATP kazandırır.';
      if (s.dalga === 6) return 'Kurduğun bir organele dokunursan onu yükseltebilirsin.';
      return 'Kırmızı oklar virüslerin nereden geleceğini gösteriyor.';
    }
    const soruDugmesi = () => s.soruHakki ? `<button type="button" class="ana-dugme" id="soru-ac">Soru çöz, ${Savunma.SORU_ATP} ATP kazan <small>${s.soruHakki} soru kaldı</small></button>` : '<p class="kucuk">Soruların bitti. Yenileri sonraki dalgada gelecek.</p>';

    /** Özel gücün düğmesi: kaç doğru kaldığını ya da kaç hakkın hazır olduğunu gösterir. */
    const gucDugmesi = () => `<button type="button" class="guc-dugme ${s.gucHazir ? 'hazir' : ''}" id="guc" ${s.gucHazir && !s.gucKalan ? '' : 'disabled'}><b>${gucu.ad}${s.gucHazir > 1 ? ` (${s.gucHazir})` : ''}</b>
        <small>${s.gucKalan ? 'Etkisi sürüyor' : s.gucHazir ? 'Hazır! Bütün virüsleri vurur ve yavaşlatır' : `${Savunma.GUC_DOGRU - s.gucDolu} doğru cevap sonra hazır`}</small>
        <span class="guc-noktalar" aria-hidden="true">${Array.from({ length: Savunma.GUC_DOGRU }, (_, i) => `<i class="${s.gucHazir || i < s.gucDolu ? 'dolu' : ''}"></i>`).join('')}</span></button>`;
    let gucSuruyor = false, gucAnlatildi = Boolean(kayit);
    function gucKullan() {
      if (!Savunma.gucKullan(s)) return;
      Ses.cal('guc');
      [0, .12, .24].forEach(g_ => efektler.push({ tur: 'halka', x: 0, y: 0, r: 330, renk: s.hucre === 'bitki' ? '#A5E76C' : '#BFE9FF', t: -g_, sure: .9 }));
      duyur(gucu.ad);
      // Ne olduğunu ilk kullanımda Sito anlatır; oyuncu okurken oyun durur.
      if (!gucAnlatildi) { gucAnlatildi = true; pencereAc(`<div class="olay">${Cizimler.sito('mutlu')}<h2>${s.hucre === 'bitki' ? 'RNA kesiliyor!' : 'Antikorlar yolda!'}</h2><p>${gucu.is}</p></div>`, [['Devam et', null]]); }
      panelCiz();
    }

    /** mesaj: [duygu, metin] verilirse Sito önerinin yerine bunu söyler. */
    function panelCiz(mesaj = null) {
      const hazirlik = s.durum === 'hazirlik';
      sonAtp = -1;
      sakla();
      if (gorunum === 'soru') { soruPaneli(); return; }
      if (gorunum === 'yuva') { s.yuvalar[yuva] ? organelPaneli() : kurmaPaneli(mesaj); return; }
      panel.innerHTML = `<div class="sv-ust"><h2>${hazirlik ? `${s.dalga + 1}. dalga geliyor` : `${s.dalga}. dalga sürüyor`}</h2>
        ${hazirlik ? `<div class="virus-sayilari">${virusSayilari()}</div>` : ''}</div>
        ${hazirlik ? '' : gucDugmesi()}
        ${Arayuz.sitoBalon(mesaj ? mesaj[0] : 'normal', mesaj ? mesaj[1] : hazirlik ? oneri() : 'Soru ya da yuva açıkken oyun yavaşlar. Acele etme!')}
        <div class="sv-dugmeler ${hazirlik ? '' : 'dalgada'}">${hazirlik
          ? `${soruDugmesi()}<button type="button" class="${s.soruHakki ? 'ikinci-dugme' : 'ana-dugme'}" id="dalga-baslat">${s.dalga + 1}. dalgayı başlat</button>`
          : `${soruDugmesi()}<button type="button" class="ikinci-dugme" id="hiz" aria-pressed="${hizli}">${hizli ? 'Normal hız' : 'İki kat hız'}</button><button type="button" class="ikinci-dugme" id="duraklat">Duraklat</button>`}</div>`;
      if (s.soruHakki) $('#soru-ac').onclick = soruAc;
      if (hazirlik) $('#dalga-baslat').onclick = () => { Ses.cal('dalga'); Savunma.dalgaBaslat(s); gorunum = 'ana'; panelCiz(); duyur(`${s.dalga}. dalga başladı`); };
      else {
        $('#hiz').onclick = () => { hizli = !hizli; panelCiz(mesaj); };
        $('#duraklat').onclick = () => pencereAc('<h2>Oyun durdu</h2><p>Hazır olunca devam et, virüsler seni bekliyor.</p>', [['Devam et', null]]);
        $('#guc').onclick = gucKullan;
      }
      if (hazirlik && s.gucDolu + s.gucHazir) $('.sv-dugmeler', panel).insertAdjacentHTML('beforebegin', `<p class="guc-bilgi">${s.gucHazir ? `<b>${gucu.isim} hazır.</b> Dalga sırasında kullanabilirsin.` : `<b>${gucu.isim}ne</b> ${Savunma.GUC_DOGRU - s.gucDolu} doğru kaldı.`}</p>`);
    }

    function soruAc() {
      if (!s.soruHakki) return;
      // Cevaplanmadan kapatılan soru yeniden gelir; böylece zor sorular atlanamaz.
      if (!soru) soru = { ...Modlar.savunmaSorusu(deste, s.cevaplar.length, s.dalga + 1, zor) };
      gorunum = 'soru'; yuva = null;
      panelCiz();
    }
    function soruPaneli() {
      const yer = soru.tur === 'yer';
      panel.innerHTML = `<p class="tur-adi">${{ gorev: 'Görev kartı', yer: 'Hangi hücrede?', vaka: 'Hasta hücre', yapi: 'Zor soru' }[soru.tur]}</p><p class="gorev">${soru.metin}</p>
        <div class="siklar ${yer ? '' : 'dortlu'}">${soru.secenekler.map(x => `<button type="button" class="sik" data-id="${x.id}">${yer ? '' : Cizimler.organel(x.id)}<span>${yer ? x.ad : Arayuz.adlar()[x.id]}</span></button>`).join('')}</div>
        <div id="sv-geri"><button type="button" class="duz" id="kapat">Hücreye dön</button></div>`;
      duyur(soru.metin);
      $('#kapat').onclick = () => { gorunum = 'ana'; panelCiz(); };   // cevaplanmayan soru hakkı götürmez
      $$('.sik', panel).forEach(b => { b.onclick = () => {
        const oncekiGuc = s.gucHazir, { dogru, kazanilan } = Savunma.soruCevapla(s, soru, b.dataset.id);
        const o = Oyun.organel(soru.organel), gucGeldi = s.gucHazir > oncekiGuc;
        sakla();
        $$('.sik', panel).forEach(x => { x.disabled = true; x.classList.toggle('dogru', x.dataset.id === soru.dogru); });
        if (!dogru) b.classList.add('yanlis');
        Ses.cal(gucGeldi ? 'rozet' : dogru ? 'dogru' : 'yanlis');
        if (dogru) Efekt.ucanYazi(`+${kazanilan} ATP`, b);
        $('#sv-geri').innerHTML = `<p role="status"><b>${dogru ? `Doğru! +${kazanilan} ATP.` : yer ? `Doğrusu: ${soru.secenekler.find(x => x.id === soru.dogru).ad}.` : `Bu, ${ad(soru.organel)}.`}</b> ${soru.aciklama || (yer && o.neden ? o.neden : o.ozet)}</p>
          ${gucGeldi ? `<p class="guc-bilgi"><b>${gucu.isim} hazır!</b> Dalga sırasında kullan.</p>` : ''}
          ${!dogru && !yer ? '<button type="button" class="duz" id="karsilastir">İkisini karşılaştır</button>' : ''}
          <div class="sv-dugmeler yan">${s.soruHakki ? `<button type="button" class="ana-dugme" id="siradaki">Sıradaki soru <small>${s.soruHakki} soru kaldı</small></button>` : ''}<button type="button" class="${s.soruHakki ? 'ikinci-dugme' : 'ana-dugme'}" id="kapat">Hücreye dön</button></div>`;
        if ($('#karsilastir')) $('#karsilastir').onclick = () => Arayuz.karsilastirPenceresi(o.id, b.dataset.id);
        if (s.soruHakki) $('#siradaki').onclick = soruAc;
        soru = null;
        $('#kapat').onclick = () => { gorunum = 'ana'; panelCiz(); };
        $('#siradaki, #kapat').focus({ preventScroll: true });
        panel.scrollTop = panel.scrollHeight;
      }; });
    }

    function kurmaPaneli(mesaj) {
      panel.innerHTML = `<div class="sv-baslik"><h2>Buraya ne yerleştirelim?</h2><button type="button" class="duz" id="kapat">Kapat</button></div>
        ${mesaj ? Arayuz.sitoBalon(...mesaj) : ''}
        <div class="dukkan">${Object.entries(Savunma.KULE).map(([tur, k]) => `<button type="button" data-tur="${tur}" data-bedel="${k.bedel}" ${tuzaklar.has(tur) ? 'disabled' : ''}>
          ${Cizimler.organel(tur)}<span><b>${Arayuz.adlar()[tur]}</b><small>${tuzaklar.has(tur) ? 'Bu hücrede bulunmaz.' : k.is}</small></span><em>${tuzaklar.has(tur) ? '' : `${k.bedel} ATP`}</em></button>`).join('')}</div>`;
      $('#kapat').onclick = () => { gorunum = 'ana'; yuva = null; panelCiz(); };
      $$('[data-tur]', panel).forEach(b => { b.onclick = () => {
        const { tur } = b.dataset, sonuc = Savunma.kur(s, yuva, tur);
        if (sonuc === 'pahali') { Ses.cal('yanlis'); panelCiz(['merak', `${ad(tur)} için ${Math.ceil(Savunma.KULE[tur].bedel - s.atp)} ATP daha lazım. Soru çözerek kazanabilirsin.`]); return; }
        if (sonuc === 'tuzak') {
          tuzaklar.add(tur);
          Ses.cal('yanlis');
          panelCiz(['uzgun', `${Oyun.organel(tur).neden} ${Savunma.TUZAK_CEZASI} ATP boşa gitti.`]);
          return;
        }
        Ses.cal('yerles');
        const p = Savunma.yuvaYeri(yuva);
        efektler.push({ tur: 'halka', x: p.x, y: p.y, r: 46, renk: '#FFF2A8', t: 0, sure: .6 });
        gorunum = 'ana'; yuva = null;
        panelCiz(['mutlu', `${ad(tur)} yerleşti. ${Savunma.KULE[tur].is}`]);
      }; });
    }

    function organelPaneli() {
      const k = s.yuvalar[yuva], ozellik = Savunma.KULE[k.tur], enUst = k.seviye >= Savunma.EN_YUKSEK;
      const bitkiKofulu = k.tur === 'koful' && s.hucre === 'bitki' ? ' Bitki hücresinde lizozomun parçalama işini de o yapar.' : '';
      panel.innerHTML = `<div class="sv-baslik"><h2>${ad(k.tur)}</h2><button type="button" class="duz" id="kapat">Kapat</button></div>
        <div class="kule-bilgi">${Cizimler.organel(k.tur)}<div><p><b>Seviye ${k.seviye} / ${Savunma.EN_YUKSEK}</b></p><p>${ozellik.is}${bitkiKofulu}</p></div></div>
        <div class="sv-dugmeler">${enUst ? '<p>En yüksek seviyede!</p>' : `<button type="button" class="ana-dugme" id="yukselt" data-bedel="${Savunma.yukseltBedeli(k)}">Yükselt <small>${Savunma.yukseltBedeli(k)} ATP</small></button>`}
        <button type="button" class="ikinci-dugme" id="sok">Sök <small>${Savunma.iade(k)} ATP geri gelir</small></button></div>`;
      $('#kapat').onclick = () => { gorunum = 'ana'; yuva = null; panelCiz(); };
      if (!enUst) $('#yukselt').onclick = () => {
        if (!Savunma.yukselt(s, yuva)) return;
        Ses.cal('rozet');
        const p = Savunma.yuvaYeri(yuva);
        efektler.push({ tur: 'halka', x: p.x, y: p.y, r: 50, renk: '#FFD35C', t: 0, sure: .7 });
        panelCiz();
      };
      $('#sok').onclick = () => { Savunma.sok(s, yuva); Ses.cal('tik'); gorunum = 'ana'; yuva = null; panelCiz(); };
    }

    $$('.yuva').forEach((b, i) => { b.onclick = () => { Ses.cal('tik'); yuva = i; gorunum = 'yuva'; panelCiz(); }; });

    /** Sayılar her karede güncellenir; paneldeki düğmeler yeterli ATP olunca açılır. */
    function gostergeCiz() {
      const atp = Math.floor(s.atp);
      $('#g-dalga').textContent = s.dalga > s.sonDalga ? `${s.dalga}` : `${Math.max(1, s.dalga + (s.durum === 'hazirlik' ? 1 : 0))} / ${s.sonDalga}`;
      $('#g-can').firstElementChild.style.width = `${100 * s.can / s.enCokCan}%`;
      $('#g-can').classList.toggle('az', s.can < s.enCokCan * .35);
      const kral = s.virusler.find(v => v.tur === 'kral');
      $('#kral').hidden = !kral;
      if (kral) { $('#kral i').style.width = `${100 * Math.max(0, kral.can) / kral.tamCan}%`; $('#kral').classList.toggle('korunuyor', kral.koruma > 0); }
      if (atp === sonAtp) return;
      sonAtp = atp;
      $('#g-atp').textContent = atp;
      $('#g-can').setAttribute('aria-valuenow', Math.round(100 * s.can / s.enCokCan));
      $$('[data-bedel]', panel).forEach(b => b.classList.toggle('pahali', Number(b.dataset.bedel) > atp));
      $$('.yuva').forEach((b, i) => b.setAttribute('aria-label', `${i + 1}. yuva, ${s.yuvalar[i] ? `${ad(s.yuvalar[i].tur)}, seviye ${s.yuvalar[i].seviye}` : 'boş'}`));
    }

    /* ---------- Çizim ---------- */

    const daire = (x, yy, r) => { c.beginPath(); c.arc(x, yy, Math.max(0, r), 0, 2 * Math.PI); };
    /** Yumuşak ışık ya da gölge lekesi basar. */
    const leke = (ad, x, yy, b, guc = 1) => { c.globalAlpha = guc; c.drawImage(resimler[ad], x - b / 2, yy - b / 2, b, b); c.globalAlpha = 1; };
    const isik = (ad, x, yy, b, guc) => { c.globalCompositeOperation = 'lighter'; leke('isik-' + ad, x, yy, b, guc); c.globalCompositeOperation = 'source-over'; };
    const cizResim = (ad, x, yy, b, aci = 0) => { c.save(); c.translate(x, yy); c.rotate(aci); c.drawImage(resimler[ad], -b / 2, -b / 2, b, b); c.restore(); };

    /** Hücre zarının dış çizgisi: hayvanda hafifçe dalgalanan daire, bitkide köşeli çeper. */
    function zarYolu(r, t) {
      c.beginPath();
      if (s.hucre === 'bitki') { c.roundRect(-r, -r, 2 * r, 2 * r, 42); return; }
      for (let i = 0; i <= 60; i++) {
        const a = i / 60 * 2 * Math.PI, rr = r + Math.sin(a * 5 + t * 1.4) * 2.4 + Math.sin(a * 3 - t) * 2;
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath();
    }

    /** Hücrenin dışındaki sıvı: uzakta bulanık hücreler, yakında akıntıyla sürüklenen tanecikler. */
    const uzak = [[-300, -150, 190, .5], [310, 130, 240, .42], [-250, 210, 130, .4], [250, -230, 150, .36]];
    const toz = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % 900 - 450, y: (i * 61) % 560 - 280, r: .8 + i % 4 * .7, h: 5 + i % 5 * 3 }));
    function siviCiz(t) {
      uzak.forEach(([x, yy, b, guc], i) => { c.globalAlpha = guc; cizResim('arka-hucre', x + 16 * Math.sin(t * .11 + i), yy + 12 * Math.cos(t * .13 + i * 2), b, i + t * .02); });
      c.fillStyle = '#A9E6E0';
      toz.forEach((p, i) => { c.globalAlpha = .10 + .06 * (i % 4); daire((p.x + t * p.h + 450) % 900 - 450, p.y + 7 * Math.sin(t * .6 + i), p.r); c.fill(); });
      c.globalAlpha = 1;
    }

    function hucreCiz(t) {
      const b = 320 * (1 + .006 * Math.sin(t * 1.300));
      leke('golge', 0, 16, 420, .7);
      c.drawImage(resimler['savunma-' + s.hucre], -b / 2, -b / 2, b, b);
      if (s.gucKalan) { c.globalAlpha = .25 + .15 * Math.sin(t * 6); zarYolu(Savunma.HUCRE + 8, t); c.lineWidth = 9; c.strokeStyle = s.hucre === 'bitki' ? '#C9FF9A' : '#BFE9FF'; c.stroke(); c.globalAlpha = 1; }
      if (zarKizil > 0) { c.globalAlpha = Math.min(1, zarKizil * 1.300); zarYolu(Savunma.HUCRE - 2, t); c.lineWidth = 15; c.strokeStyle = '#FF2E52'; c.stroke(); c.globalAlpha = 1; }
      leke('golge', 4, 12, 118);
      cizResim('cekirdek', 0, 0, 92 + Math.sin(t * 2) * 1.500);
    }

    function kulelerCiz(t) {
      s.yuvalar.forEach((k, i) => {
        const p = Savunma.yuvaYeri(i), secili = gorunum === 'yuva' && yuva === i;
        if (!k) {
          // Boş yuva: zemine gömülü, hafifçe parlayan bir çukur
          leke('golge', p.x, p.y + 2, 78, .9);
          isik('yuva', p.x, p.y, 74, secili ? .5 : .16 + .10 * Math.sin(t * 3 + i));
          daire(p.x, p.y, 25); c.lineWidth = secili ? 4 : 2.500; c.strokeStyle = secili ? '#FFD35C' : 'rgb(214 246 242 / .75)'; c.stroke();
          c.lineWidth = 3.500; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x - 8, p.y); c.lineTo(p.x + 8, p.y); c.moveTo(p.x, p.y - 8); c.lineTo(p.x, p.y + 8); c.stroke();
          return;
        }
        const ozellik = Savunma.KULE[k.tur], calisir = k.calisiyor && s.durum === 'dalga';
        if (secili && ozellik.menzil) { daire(p.x, p.y, ozellik.menzil); c.fillStyle = 'rgb(255 211 92 / .09)'; c.fill(); c.strokeStyle = '#FFD35C'; c.lineWidth = 2; c.stroke(); }
        if (k.tur === 'er') {   // komşularına uzanan taşıma yolları
          [-1, 1].forEach(d => {
            const n = (i + d + Savunma.YUVA_SAYISI) % Savunma.YUVA_SAYISI; if (!s.yuvalar[n]) return;
            const q = Savunma.yuvaYeri(n);
            c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y);
            c.lineWidth = 11; c.strokeStyle = 'rgb(255 110 180 / .30)'; c.stroke();
            c.setLineDash([.1, 13]); c.lineDashOffset = -t * 26; c.lineWidth = 6; c.strokeStyle = '#FFC4E2'; c.stroke(); c.setLineDash([]);
          });
        }
        if (calisir && (k.tur === 'lizozom' || (k.tur === 'koful' && s.hucre === 'bitki'))) {
          const r = ozellik.menzil * (.55 + .45 * (t * .9 % 1));
          isik(k.tur, p.x, p.y, ozellik.menzil * 2.100, .20 + .06 * Math.sin(t * 7));
          c.globalAlpha = .6 * (1 - t * .9 % 1); daire(p.x, p.y, r); c.strokeStyle = RENK[k.tur]; c.lineWidth = 6; c.stroke(); c.globalAlpha = 1;
        }
        if (calisir && k.tur === 'sentrozom') {
          s.virusler.filter(v => Math.hypot(v.x - p.x, v.y - p.y) < ozellik.menzil + v.r).forEach(v => {   // iğ iplikleri
            [-9, 0, 9].forEach((b, j) => {
              c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo((p.x + v.x) / 2 + b * Math.sin(t * 5 + j), (p.y + v.y) / 2 + b, v.x, v.y);
              c.strokeStyle = j === 1 ? 'rgb(255 232 205 / .9)' : 'rgb(255 190 120 / .5)'; c.lineWidth = j === 1 ? 2.500 : 1.500; c.stroke();
            });
          });
        }
        const nabiz = calisir ? 1 + .06 * Math.sin(t * 9) : 1 + .02 * Math.sin(t * 2 + i);
        const geri = (k.geri = Math.max(0, (k.geri || 0) - .08)) * 5, uz = Math.hypot(p.x, p.y);   // ateş edince hafifçe geri teper
        leke('golge', p.x + 4, p.y + 12, 84);
        if (k.seviye > 1) isik('atp', p.x, p.y, 70 + k.seviye * 16, .12 * k.seviye);
        cizResim(k.tur === 'koful' && s.hucre === 'hayvan' ? 'kucuk-koful' : k.tur, p.x - p.x / uz * geri, p.y - p.y / uz * geri, (62 + k.seviye * 5) * nabiz);
        c.fillStyle = 'rgb(6 20 23 / .85)'; c.beginPath(); c.roundRect(p.x - 18, p.y + 27, 36, 11, 5.500); c.fill();
        for (let j = 0; j < Savunma.EN_YUKSEK; j++) { daire(p.x + (j - 1) * 11, p.y + 32.500, 3.200); c.fillStyle = j < k.seviye ? '#FFD35C' : '#3B5A5E'; c.fill(); }
        if (calisir && (k.tur === 'mitokondri' || k.tur === 'kloroplast') && Math.random() < .03) efektler.push({ tur: 'yazi', metin: 'ATP', x: p.x, y: p.y - 18, renk: '#FFF2A8', t: 0, sure: 1 });
      });
    }

    function virusCiz(v, t) {
      const b = v.r * 3.100 * (1 + .05 * Math.sin(t * 4 + v.faz) + (v.vurus > 0 ? .10 : 0));
      leke('golge', v.x + 3, v.y + v.r * .7, b * 1.150, .7);
      isik(v.tur, v.x, v.y, b * 1.700, .22);
      cizResim('v-' + v.tur, v.x, v.y, b, Math.sin(t * .9 + v.faz) * .7);
      if (v.kalkan > 0) {   // altıgen protein kalkanı, kırıldıkça incelir
        c.globalAlpha = .35 + .65 * v.kalkan / v.tamKalkan;
        c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3 + t * .6; c[i ? 'lineTo' : 'moveTo'](v.x + Math.cos(a) * (v.r + 9), v.y + Math.sin(a) * (v.r + 9)); }
        c.strokeStyle = '#9FE8FF'; c.lineWidth = 2 + 3 * v.kalkan / v.tamKalkan; c.stroke(); c.globalAlpha = 1;
      }
      if (v.koruma > 0) isik('kral', v.x, v.y, v.r * 4.500, .45 + .2 * Math.sin(t * 12));
      if (v.yavas < 1) { daire(v.x, v.y, v.r + 6); c.strokeStyle = s.gucKalan ? 'rgb(191 233 255 / .8)' : 'rgb(255 224 191 / .7)'; c.lineWidth = 2.500; c.setLineDash([6, 5]); c.lineDashOffset = t * 14; c.stroke(); c.setLineDash([]); }
      if (v.vurus > 0) isik('yuva', v.x, v.y, v.r * 3.200, Math.min(1, v.vurus * 7));
      if (v.can < v.tamCan && v.tur !== 'kral') {
        const g_ = v.r * 2;
        c.fillStyle = 'rgb(4 14 16 / .8)'; c.beginPath(); c.roundRect(v.x - v.r - 1, v.y - v.r * 1.500 - 9, g_ + 2, 6.500, 3); c.fill();
        c.fillStyle = VIRUS_RENGI[v.tur]; c.beginPath(); c.roundRect(v.x - v.r, v.y - v.r * 1.500 - 8, Math.max(3, g_ * Math.max(0, v.can / v.tamCan)), 4.500, 2); c.fill();
      }
    }

    function efektCiz(dt) {
      efektler = efektler.filter(e => (e.t += dt) < e.sure);
      efektler.forEach(e => {
        if (e.t < 0) return;   // sırasını bekleyen halka
        const k = e.t / e.sure;
        c.globalAlpha = 1 - k;
        if (e.tur === 'halka') { daire(e.x, e.y, e.r * (.3 + .7 * k)); c.strokeStyle = e.renk; c.lineWidth = 6 * (1 - k) + 1; c.stroke(); }
        else if (e.tur === 'parca') { const f = 1 - (1 - k) ** 2; daire(e.x + e.hx * f, e.y + e.hy * f, e.r * (1 - k)); c.fillStyle = e.renk; c.fill(); }
        else if (e.tur === 'parilti') isik(e.renk, e.x, e.y, e.r * (.5 + k), (1 - k) ** 1.500);
        else { c.fillStyle = e.renk; c.font = '700 15px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(e.metin, e.x, e.y - 26 * k); }
        c.globalAlpha = 1;
      });
    }

    function ciz(t, dt) {
      c.clearRect(0, 0, g, y);
      const sars = sarsinti * 9;
      c.save(); c.translate(g / 2 + sars * Math.sin(t * 71), y / 2 + sars * Math.cos(t * 83)); c.scale(olcek, olcek);
      siviCiz(t);
      hucreCiz(t);
      kulelerCiz(t);
      s.mermiler.forEach(m => {   // arkasında ışıklı iz bırakan protein ve salgı keseciği
        const golgi = m.tur === 'golgi', r = golgi ? 9 : 4.500;
        m.iz = [...(m.iz || []), [m.x, m.y]].slice(-7);
        m.iz.forEach(([x, yy], i) => isik(m.tur, x, yy, r * (1 + i * .6), .10 + i * .07));
        daire(m.x, m.y, r); c.fillStyle = golgi ? '#F6A81C' : '#6FB6FF'; c.fill();
        daire(m.x - r * .3, m.y - r * .35, r * .42); c.fillStyle = 'rgb(255 255 255 / .85)'; c.fill();
      });
      s.virusler.forEach(v => virusCiz(v, t));
      if (s.durum === 'hazirlik') s.yonler.forEach(a => {   // gelecek dalganın yönleri
        c.save(); c.rotate(a); c.strokeStyle = '#FF5C86'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round';
        [0, 1, 2].forEach(i => { c.globalAlpha = .35 + .65 * Math.max(0, Math.sin(t * 5 + i * .9)); const x = 182 + i * 20; c.beginPath(); c.moveTo(x + 10, -15); c.lineTo(x, 0); c.lineTo(x + 10, 15); c.stroke(); });
        c.restore();
      });
      efektCiz(dt);
      c.restore();
    }

    function olaylariIsle() {
      s.olaylar.forEach(o => {
        if (o.tur === 'ates') { Ses.cal('ates'); const k = s.yuvalar.find((q, i) => q && Math.hypot(Savunma.yuvaYeri(i).x - o.x, Savunma.yuvaYeri(i).y - o.y) < 1); if (k) k.geri = 1; }
        else if (o.tur === 'yok') {
          Ses.cal('patla');
          const buyuk = Savunma.VIRUS[o.virus].r;
          efektler.push({ tur: 'parilti', x: o.x, y: o.y, r: buyuk * 6, renk: o.virus, t: 0, sure: .4 }, { tur: 'halka', x: o.x, y: o.y, r: buyuk * 2.600, renk: VIRUS_RENGI[o.virus], t: 0, sure: .45 });
          for (let i = 0; i < 12; i++) { const a = Math.random() * 7, h = buyuk * (1.500 + Math.random() * 3); efektler.push({ tur: 'parca', x: o.x, y: o.y, hx: Math.cos(a) * h, hy: Math.sin(a) * h, r: 2 + Math.random() * buyuk * .28, renk: i % 3 ? VIRUS_RENGI[o.virus] : '#FFF0F5', t: 0, sure: .5 + Math.random() * .3 }); }
          if (o.virus === 'dev' && !azHareket) sarsinti = 1;
        } else if (o.tur === 'salgi') efektler.push({ tur: 'parilti', x: o.x, y: o.y, r: Savunma.KULE.golgi.alan * 2.200, renk: 'golgi', t: 0, sure: .35 }, { tur: 'halka', x: o.x, y: o.y, r: Savunma.KULE.golgi.alan, renk: RENK.golgi, t: 0, sure: .4 });
        else if (o.tur === 'kalkan-kirildi') { Ses.cal('kalkan'); efektler.push({ tur: 'halka', x: o.x, y: o.y, r: 40, renk: '#9FE8FF', t: 0, sure: .45 }); }
        else if (o.tur === 'kral-cagri' || o.tur === 'kral-koruma') {
          Ses.cal('kral');
          efektler.push({ tur: 'halka', x: o.x, y: o.y, r: 110, renk: '#FFB340', t: 0, sure: .7 });
          if (o.tur === 'kral-koruma') { duyur('Kral Virüs korunuyor'); if (gorunum === 'ana') panelCiz(['merak', 'Kral Virüs altın kalkanla korunuyor! Birkaç saniye sonra yeniden savunmasız kalacak.']); }
        } else if (o.tur === 'hasar') { Ses.cal('hasar'); zarKizil = .7; if (!azHareket) sarsinti = Math.min(1, sarsinti + .6); efektler.push({ tur: 'halka', x: o.x, y: o.y, r: 40, renk: '#FF3B5C', t: 0, sure: .5 }); }
        else if (o.tur === 'dalga-bitti') {
          Ses.cal('rozet');
          duyur(`${s.dalga}. dalga atlatıldı`);
          if (gorunum !== 'yuva') gorunum = 'ana';
          panelCiz(gorunum === 'ana' ? ['mutlu', `${s.dalga}. dalgayı atlattın! Yeni sorular geldi. ${oneri()}`] : null);
        } else if (o.tur === 'kazandi' && gorev) bit();
        else if (o.tur === 'kazandi') {
          Efekt.konfeti();
          Ses.cal('bitis');
          pencereAc(`<div class="olay">${Cizimler.sito('mutlu')}<h2>Hücren ${Savunma.SON_DALGA} dalgaya dayandı!</h2><p>İstersen sonsuz modda devam et: Virüsler her dalgada daha da güçlenir.</p></div>`,
            [['Sonucumu gör', bit], ['Sonsuz modda devam et', null, 'ikinci-dugme']]);
        }
      });
      s.olaylar = [];
    }

    function dongu(an) {
      if (bitti) return;
      const gercek = Math.min(.1, (an - son) / 1000), duraklat = pencere.open;
      son = an;
      if (!duraklat) {
        let dt = gercek * (gorunum !== 'ana' ? AGIR_CEKIM : hizli ? 2 : 1);
        while (dt > 0 && s.durum === 'dalga') {   // küçük adımlarla ilerler ki hızlı virüsler zarın içinden atlamasın
          Savunma.adim(s, Math.min(dt, 1 / 30));
          dt -= 1 / 30;
          olaylariIsle();
        }
        isaret += gercek; zarKizil = Math.max(0, zarKizil - gercek * 1.500); sarsinti = Math.max(0, sarsinti - gercek * 3);
        if (gucSuruyor !== s.gucKalan > 0) { gucSuruyor = s.gucKalan > 0; if (gorunum === 'ana' && s.durum === 'dalga') panelCiz(); }
        if (s.durum === 'bitti') { bit(); return; }
      }
      if (bitti) return;
      ciz(isaret, duraklat ? 0 : gercek);
      gostergeCiz();
      no = requestAnimationFrame(dongu);
    }

    function bit() {
      if (bitti) return;
      bitti = true;
      Depo.savunmaSakla(null);
      const dalga = Savunma.atlatilan(s), dogru = s.cevaplar.filter(x => x.dogru).length, n = s.cevaplar.length, kazandi = dalga >= s.sonDalga;
      const rozetler = [kazandi && !gorev && 'kalkan', s.kralYenildi && 'kral', kazandi && s.uzman && 'uzman'].filter(Boolean);
      const { yeniRozet, rekorMu, rekor } = Depo.denemeKaydet({ mod: gorev ? 'hikaye' : s.uzman ? 'savunma-uzman' : 'savunma', seviye, skor: dalga, puan: Math.round(s.puan / 5), cevaplar: s.cevaplar, rozetler });
      if (gorev) { gorev.bitince({ kazandi, zar: s.can / s.enCokCan, dalga, yeniRozet }); return; }
      Arayuz.modSonu({
        baslik: kazandi ? 'Hücreni korudun!' : rekorMu ? 'Yeni rekor!' : 'Virüsler zarı aştı', sayi: `${dalga} dalga`, yeniRozet, kutla: kazandi || rekorMu, duygu: kazandi || dalga >= 5 ? 'mutlu' : 'uzgun',
        yanlislar: n ? s.cevaplar.filter(x => !x.dogru).map(x => x.organel) : null,
        metin: `${s.yokEdilen} virüsü durdurdun${n ? ` ve ${n} sorunun ${dogru} tanesini bildin (%${Math.round(100 * dogru / n)})` : ''}. En iyin ${rekor} dalga.`,
        ek: '<p class="kucuk">Bu bir oyun: Gerçek hayatta organeller virüslere böyle ateş etmez. İnsanda bu savunmayı bağışıklık sistemi hücreleri yapar. Ama her organelin oyundaki işi, hücredeki gerçek görevinden esinlendi.</p>',
        yeniden: ['Yeniden savun', yeniOyun]
      });
    }

    panelCiz(kayit ? ['mutlu', `Kaldığın yerden devam! ${oneri()}`] : null);
    no = requestAnimationFrame(t => { son = t; dongu(t); });
  }

  ekranlar.savunma = (gorev = null) => {
    if (gorev?.bitince) { basla(gorev.ayar.hucre, null, { gorev: { ...gorev.ayar, bitince: gorev.bitince } }); return; }
    const kayit = Depo.profil().savunma;
    if (!kayit) { yeniOyun(); return; }
    const { s } = kayit;
    pencereAc(`<div class="olay">${Cizimler.sito('mutlu')}<h2>Yarım kalan oyunun var</h2><p>${Arayuz.HUCRE_ADI[s.hucre]}, ${Arayuz.SEVIYE_ADI[s.seviye].toLocaleLowerCase('tr')} seviyesi. ${s.dalga ? `${s.dalga} dalga atlattın.` : 'İlk dalgaya hazırlanıyordun.'}</p></div>`,
      [['Devam et', () => basla(s.hucre, kayit)], ['Yeni oyun', yeniOyun, 'ikinci-dugme'], ['Vazgeç', null, 'duz']]);
  };
  const yeniOyun = () => Arayuz.hucreSec('Hangi hücreyi koruyacaksın?', { zorluk: true, notu: 'Dikkat: Bazı organeller seçtiğin hücrede bulunmaz. Onlara ATP harcama!' }, ({ hucre, uzman }) => basla(hucre, null, { uzman }));
})();
