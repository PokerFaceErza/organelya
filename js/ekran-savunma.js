/*
 * ekran-savunma.js — Virüs Savunması'nın ekranı: canvas çizimi, yuvalar ve sağdaki (telefonda alttaki) panel.
 * Kurallar savunma.js dosyasındadır. Burada her karede Savunma.adim() çağrılır ve sonucu çizilir.
 */
(() => {
  const { $, $$, goster, duyur, pencere, pencereAc, ekranlar } = Arayuz;
  const GORUS = 252;         // merkezden bu kadar uzağı (dünya birimi) ekranda görünür
  const AGIR_CEKIM = .3;     // dalga sırasında soru ya da organel listesi açıkken oyunun hızı
  const RENK = { ribozom: '#8FC8FF', golgi: '#FFCB4F', lizozom: '#7FF0E2', koful: '#BFE9FF', sentrozom: '#FFE0BF', er: '#FF8AC6' };
  let resimler = null;

  async function resimleriYukle() {
    const liste = [...Object.entries(Cizimler.ORGANEL), ['kucuk-koful', Cizimler.KUCUK_KOFUL], ...Object.entries(Cizimler.VIRUS).map(([k, v]) => ['v-' + k, v])];
    resimler = Object.fromEntries(await Promise.all(liste.map(async ([k, v]) => [k, await Cizimler.resim(v, 200)])));
  }

  /** kayit: yarım kalan bir oyundan devam ediliyorsa onun sakladığı durum */
  async function basla(hucre, kayit = null) {
    const s = kayit ? JSON.parse(JSON.stringify(kayit.s)) : Savunma.baslat(hucre, Depo.ayar().seviye), { seviye } = s;
    const deste = Modlar.zamanBaslat(seviye);               // soru destesi: kartlar karışık gelir, aynı organel art arda çıkmaz
    const tuzaklar = new Set(kayit ? kayit.tuzaklar : []);  // oyuncunun "bu hücrede bulunmaz" diye öğrendikleri
    const gucu = Savunma.OZEL_GUC[s.hucre];
    /** Yalnızca dalga aralarında saklanır; dalga sırasında çıkan oyuncu o dalganın başından devam eder. */
    const sakla = () => { if (s.durum === 'hazirlik' && (s.dalga || s.cevaplar.length)) Depo.savunmaSakla({ s, tuzaklar: [...tuzaklar] }); };
    let gorunum = 'ana', yuva = null, soru = null, hizli = false, bitti = false, no, son = 0, efektler = [], isaret = 0, zarKizil = 0, sonAtp = -1;

    goster(`<div class="alan" id="alan"><canvas id="tuval" aria-hidden="true"></canvas>
        <div class="gosterge"><span><small>Dalga</small><b id="g-dalga"></b></span><span class="g-atp"><small>ATP</small><b id="g-atp"></b></span>
          <span class="g-can"><small>Hücre zarı</small><div class="cubuk" role="progressbar" aria-label="Hücre zarının dayanıklılığı" aria-valuemin="0" aria-valuemax="100" id="g-can"><i></i></div></span></div>
        <div id="yuvalar">${s.yuvalar.map((_, i) => `<button type="button" class="yuva" data-yuva="${i}"></button>`).join('')}</div></div>
      <section class="sv-panel" id="sv-panel"></section>`, 'savunma',
    { oyunda: true, cikis: 'Oyunun saklanır. Döndüğünde bu dalganın başından devam edebilirsin.', kapaninca: () => { bitti = true; cancelAnimationFrame(no); gozlem.disconnect(); } });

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
      6: 'Yeni virüs: kümeler yok olunca dağılıyor. Golgi aygıtı kalabalığa karşı çok işe yarar.'
    };
    function oneri() {
      if (YENI_VIRUS[s.dalga + 1] && s.yuvalar.some(Boolean)) return YENI_VIRUS[s.dalga + 1];
      const n = s.yuvalar.filter(Boolean).length;
      if (!n) return 'Soru çözüp ATP topla, sonra kırmızı okun yanındaki yuvaya dokun ve bir organel yerleştir. Ribozom iyi bir başlangıç!';
      if (s.dalga + 1 === 5 || s.dalga + 1 === 10) return 'Dev virüs geliyor! Okun olduğu tarafı güçlendir.';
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
      if (!soru) soru = { ...Modlar.savunmaSorusu(deste, s.cevaplar.length, s.dalga + 1) };
      gorunum = 'soru'; yuva = null;
      panelCiz();
    }
    function soruPaneli() {
      const yer = soru.tur === 'yer';
      panel.innerHTML = `<p class="tur-adi">${{ gorev: 'Görev kartı', yer: 'Hangi hücrede?', vaka: 'Hasta hücre' }[soru.tur]}</p><p class="gorev">${soru.metin}</p>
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
        $('#sv-geri').innerHTML = `<p role="status"><b>${dogru ? `Doğru! +${kazanilan} ATP.` : yer ? `Doğrusu: ${soru.secenekler.find(x => x.id === soru.dogru).ad}.` : `Bu, ${ad(soru.organel)}.`}</b> ${yer && o.neden ? o.neden : o.ozet}</p>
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
      $('#g-dalga').textContent = s.dalga > Savunma.SON_DALGA ? `${s.dalga}` : `${Math.max(1, s.dalga + (s.durum === 'hazirlik' ? 1 : 0))} / ${Savunma.SON_DALGA}`;
      $('#g-can').firstElementChild.style.width = `${100 * s.can / s.enCokCan}%`;
      $('#g-can').classList.toggle('az', s.can < s.enCokCan * .35);
      if (atp === sonAtp) return;
      sonAtp = atp;
      $('#g-atp').textContent = atp;
      $('#g-can').setAttribute('aria-valuenow', Math.round(100 * s.can / s.enCokCan));
      $$('[data-bedel]', panel).forEach(b => b.classList.toggle('pahali', Number(b.dataset.bedel) > atp));
      $$('.yuva').forEach((b, i) => b.setAttribute('aria-label', `${i + 1}. yuva, ${s.yuvalar[i] ? `${ad(s.yuvalar[i].tur)}, seviye ${s.yuvalar[i].seviye}` : 'boş'}`));
    }

    /* ---------- Çizim ---------- */

    const daire = (x, yy, r) => { c.beginPath(); c.arc(x, yy, Math.max(0, r), 0, 2 * Math.PI); };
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

    function hucreCiz(t) {
      const bitki = s.hucre === 'bitki', d = c.createRadialGradient(-40, -50, 10, 0, 0, 190);
      (bitki ? ['#2F7A4C', '#1B5238', '#0D3227'] : ['#8A3F4C', '#5C2638', '#331525']).forEach((r, i) => d.addColorStop(i / 2, r));
      if (bitki) { zarYolu(Savunma.HUCRE, t); c.fillStyle = '#6DB648'; c.fill(); }
      zarYolu(Savunma.HUCRE - (bitki ? 10 : 3), t);
      c.fillStyle = d; c.fill();
      c.lineWidth = bitki ? 3 : 7;
      c.strokeStyle = zarKizil > 0 ? '#FF3B5C' : bitki ? '#E6FFD0' : '#FF9A8B';
      c.stroke();
      if (zarKizil > 0) { c.globalAlpha = zarKizil; c.lineWidth = 16; c.strokeStyle = '#FF3B5C'; c.stroke(); c.globalAlpha = 1; }
      cizResim('cekirdek', 0, 0, 84 + Math.sin(t * 2) * 1.500);
    }

    function kulelerCiz(t) {
      s.yuvalar.forEach((k, i) => {
        const p = Savunma.yuvaYeri(i), secili = gorunum === 'yuva' && yuva === i;
        if (!k) {
          c.setLineDash([7, 6]); c.lineWidth = secili ? 4 : 2.500;
          c.strokeStyle = secili ? '#FFD35C' : `rgb(255 255 255 / ${.45 + .2 * Math.sin(t * 3)})`;
          daire(p.x, p.y, 27); c.fillStyle = 'rgb(255 255 255 / .07)'; c.fill(); c.stroke(); c.setLineDash([]);
          c.beginPath(); c.moveTo(p.x - 8, p.y); c.lineTo(p.x + 8, p.y); c.moveTo(p.x, p.y - 8); c.lineTo(p.x, p.y + 8); c.stroke();
          return;
        }
        const ozellik = Savunma.KULE[k.tur], calisir = k.calisiyor && s.durum === 'dalga';
        if (secili && ozellik.menzil) { daire(p.x, p.y, ozellik.menzil); c.fillStyle = 'rgb(255 211 92 / .09)'; c.fill(); c.strokeStyle = '#FFD35C'; c.lineWidth = 2; c.stroke(); }
        if (k.tur === 'er') {   // komşularına uzanan taşıma yolları
          [-1, 1].forEach(d => {
            const n = (i + d + Savunma.YUVA_SAYISI) % Savunma.YUVA_SAYISI; if (!s.yuvalar[n]) return;
            const q = Savunma.yuvaYeri(n);
            c.setLineDash([3, 8]); c.lineDashOffset = -t * 22; c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = RENK.er;
            c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); c.setLineDash([]);
          });
        }
        if (calisir && (k.tur === 'lizozom' || (k.tur === 'koful' && s.hucre === 'bitki'))) {
          const r = ozellik.menzil * (.55 + .45 * (t * .9 % 1));
          c.globalAlpha = .5 * (1 - t * .9 % 1); daire(p.x, p.y, r); c.strokeStyle = RENK[k.tur]; c.lineWidth = 7; c.stroke(); c.globalAlpha = 1;
        }
        if (calisir && k.tur === 'sentrozom') {
          c.strokeStyle = 'rgb(255 224 191 / .55)'; c.lineWidth = 2;
          s.virusler.filter(v => Math.hypot(v.x - p.x, v.y - p.y) < ozellik.menzil + v.r).forEach(v => { c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(v.x, v.y); c.stroke(); });
        }
        const nabiz = calisir ? 1 + .06 * Math.sin(t * 9) : 1 + .02 * Math.sin(t * 2 + i);
        cizResim(k.tur === 'koful' && s.hucre === 'hayvan' ? 'kucuk-koful' : k.tur, p.x, p.y, (52 + k.seviye * 3) * nabiz);
        for (let j = 0; j < k.seviye; j++) { daire(p.x + (j - (k.seviye - 1) / 2) * 11, p.y + 32, 3.6); c.fillStyle = '#FFD35C'; c.fill(); c.strokeStyle = '#3A2A00'; c.lineWidth = 1; c.stroke(); }
        if (calisir && (k.tur === 'mitokondri' || k.tur === 'kloroplast') && Math.random() < .03) efektler.push({ tur: 'yazi', metin: 'ATP', x: p.x, y: p.y - 18, renk: '#FFF2A8', t: 0, sure: 1 });
      });
    }

    function virusCiz(v, t) {
      const b = v.r * 2.700;
      if (v.yavas < 1) { daire(v.x, v.y, v.r + 5); c.strokeStyle = 'rgb(255 224 191 / .6)'; c.lineWidth = 2; c.stroke(); }
      cizResim('v-' + v.tur, v.x, v.y, b, Math.sin(t * 1.500 + v.faz) * .5);
      if (v.vurus > 0) { c.globalAlpha = v.vurus * 4; daire(v.x, v.y, v.r); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1; }
      if (v.can < v.tamCan) {
        const g_ = v.r * 2;
        c.fillStyle = 'rgb(0 0 0 / .55)'; c.fillRect(v.x - v.r, v.y - v.r - 12, g_, 4.500);
        c.fillStyle = '#FF8FB4'; c.fillRect(v.x - v.r, v.y - v.r - 12, g_ * Math.max(0, v.can / v.tamCan), 4.500);
      }
    }

    function efektCiz(dt) {
      efektler = efektler.filter(e => (e.t += dt) < e.sure);
      efektler.forEach(e => {
        if (e.t < 0) return;   // sırasını bekleyen halka
        const k = e.t / e.sure;
        c.globalAlpha = 1 - k;
        if (e.tur === 'halka') { daire(e.x, e.y, e.r * (.3 + .7 * k)); c.strokeStyle = e.renk; c.lineWidth = 6 * (1 - k) + 1; c.stroke(); }
        else if (e.tur === 'parca') { daire(e.x + e.hx * e.t, e.y + e.hy * e.t, e.r * (1 - k)); c.fillStyle = e.renk; c.fill(); }
        else { c.fillStyle = e.renk; c.font = '700 15px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(e.metin, e.x, e.y - 26 * k); }
        c.globalAlpha = 1;
      });
    }

    function ciz(t, dt) {
      c.clearRect(0, 0, g, y);
      c.save(); c.translate(g / 2, y / 2); c.scale(olcek, olcek);
      hucreCiz(t);
      kulelerCiz(t);
      s.mermiler.forEach(m => { daire(m.x, m.y, m.tur === 'golgi' ? 8 : 4.500); c.fillStyle = RENK[m.tur]; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.500; c.stroke(); });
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
        if (o.tur === 'ates') Ses.cal('ates');
        else if (o.tur === 'yok') {
          Ses.cal('patla');
          for (let i = 0; i < 9; i++) { const a = Math.random() * 7, h = 30 + Math.random() * 80; efektler.push({ tur: 'parca', x: o.x, y: o.y, hx: Math.cos(a) * h, hy: Math.sin(a) * h, r: 5, renk: i % 2 ? '#FF8FB4' : '#FFD3E1', t: 0, sure: .55 }); }
        } else if (o.tur === 'salgi') efektler.push({ tur: 'halka', x: o.x, y: o.y, r: Savunma.KULE.golgi.alan, renk: RENK.golgi, t: 0, sure: .4 });
        else if (o.tur === 'hasar') { Ses.cal('hasar'); zarKizil = .7; efektler.push({ tur: 'halka', x: o.x, y: o.y, r: 40, renk: '#FF3B5C', t: 0, sure: .5 }); }
        else if (o.tur === 'dalga-bitti') {
          Ses.cal('rozet');
          duyur(`${s.dalga}. dalga atlatıldı`);
          if (gorunum !== 'yuva') gorunum = 'ana';
          panelCiz(gorunum === 'ana' ? ['mutlu', `${s.dalga}. dalgayı atlattın! Yeni sorular geldi. ${oneri()}`] : null);
        } else if (o.tur === 'kazandi') {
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
        isaret += gercek; zarKizil = Math.max(0, zarKizil - gercek * 1.500);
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
      const dalga = Savunma.atlatilan(s), dogru = s.cevaplar.filter(x => x.dogru).length, n = s.cevaplar.length, kazandi = dalga >= Savunma.SON_DALGA;
      const { yeniRozet, rekorMu, rekor } = Depo.denemeKaydet({ mod: 'savunma', seviye, skor: dalga, puan: Math.round(s.puan / 5), cevaplar: s.cevaplar, rozetler: kazandi ? ['kalkan'] : [] });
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

  ekranlar.savunma = () => {
    const kayit = Depo.profil().savunma;
    if (!kayit) { yeniOyun(); return; }
    const { s } = kayit;
    pencereAc(`<div class="olay">${Cizimler.sito('mutlu')}<h2>Yarım kalan oyunun var</h2><p>${Arayuz.HUCRE_ADI[s.hucre]}, ${Arayuz.SEVIYE_ADI[s.seviye].toLocaleLowerCase('tr')} seviyesi. ${s.dalga ? `${s.dalga} dalga atlattın.` : 'İlk dalgaya hazırlanıyordun.'}</p></div>`,
      [['Devam et', () => basla(s.hucre, kayit)], ['Yeni oyun', yeniOyun, 'ikinci-dugme'], ['Vazgeç', null, 'duz']]);
  };
  const yeniOyun = () => Arayuz.hucreSec('Hangi hücreyi koruyacaksın?', { notu: 'Dikkat: Bazı organeller seçtiğin hücrede bulunmaz. Onlara ATP harcama!' }, ({ hucre }) => basla(hucre));
})();
