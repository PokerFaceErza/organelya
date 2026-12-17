/*
 * cizimler.js — Bütün görseller buradan çağrılır. Organeller, virüsler, hücreler ve Sito'nun gövdesi bu proje için
 * yapılan 3B modellerin resimleridir (modeller: uc-boyut.js, resimler: gorsel/3b, üretici: araclar/gorsel_uret.html).
 * Resimler SVG içine konur; böylece üstlerine ad, tıklama alanı ve animasyon eklenebilir.
 *
 * ORGANEL  : 100x100'lük alana oturan organel resimleri.
 * CALISMA  : Organel hücreye yerleşince oynayan küçük görev animasyonu (stil.css'teki "ucan", "isik" vb.).
 */
const Cizimler = (() => {
  // Çevrimdışı tek dosyalık sürümde resimler sayfanın içine gömülüdür (bkz. araclar/tek_dosya_yap.py).
  const yol = ad => window.GORSEL?.[ad] || `gorsel/3b/${ad}.webp?v=4`;
  const resimEtiketi = (ad, x = -4, y = -4, g = 108, b = g) => `<image href="${yol(ad)}" x="${x}" y="${y}" width="${g}" height="${b}"/>`;

  const ORGANEL = Object.fromEntries(['cekirdek', 'mitokondri', 'ribozom', 'er', 'golgi', 'lizozom', 'koful', 'kloroplast', 'sentrozom']
    .map(id => [id, resimEtiketi(id)]));

  // Hayvan hücresinde koful küçük ve çok sayıdadır; bu yüzden ayrı çizim kullanılır.
  const KUCUK_KOFUL = resimEtiketi('kucuk-koful');

  /** Merkezden dışarı uçan küçük parça. x, y: gideceği yer, g: gecikme. ters: dışarıdan içeri gelir. */
  const ucan = (cizim, x, y, g, ters) => `<g class="ucan${ters ? ' ters' : ''}" style="--x:${x}px;--y:${y}px;--g:${g}s">${cizim}</g>`;
  const ATP = '<path d="M50 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFF2A8"/>';
  const top = (r, renk) => `<circle cx="50" cy="50" r="${r}" fill="${renk}"/>`;
  const halka = r => `<circle cx="50" cy="50" r="${r}" fill="#fff" fill-opacity=".15" stroke="#DFF8FF" stroke-width="2"/>`;

  const CALISMA = {
    mitokondri: [[-58, -34, 0], [56, -44, .7], [60, 34, 1.4], [-46, 50, 2.1]].map(([x, y, g]) => ucan(ATP, x, y, g)).join(''),
    cekirdek: ucan('<path d="M38 50q4-7 8 0t8 0 8 0" fill="none" stroke="#FFE08A" stroke-width="3.500" stroke-linecap="round"/>', 62, 40, 0) +
      ucan('<path d="M38 50q4-7 8 0t8 0 8 0" fill="none" stroke="#FFE08A" stroke-width="3.500" stroke-linecap="round"/>', -60, 42, 1.6),
    ribozom: [0, .35, .7, 1.05].map((g, i) => ucan(top(6, ['#FF9AD0', '#9BE15D', '#FFD35C', '#FF9A8B'][i]), 62, -44, g)).join(''),
    er: [[-60, -20, 0], [62, 6, .9], [-58, 34, 1.8]].map(([x, y, g]) => ucan(top(5, '#FFB3DA'), x, y, g)).join(''),
    golgi: [[58, 22, 0], [50, -42, 1], [-58, 20, 2]].map(([x, y, g]) => ucan(`<circle cx="50" cy="50" r="7" fill="#FFCB4F" stroke="#FFEDB0" stroke-width="2"/>`, x, y, g)).join(''),
    lizozom: [[-60, -30, 0], [58, -36, .9], [44, 56, 1.8]].map(([x, y, g]) => ucan('<path d="M44 46l12 2-6 9z" fill="#F3B7A0"/>', x, y, g, true)).join(''),
    koful: [[0, -66, 0], [-44, -56, .9], [44, -56, 1.8]].map(([x, y, g]) => ucan('<path d="M50 42c5 7 7 9 7 13a7 7 0 0 1-14 0c0-4 2-6 7-13z" fill="#BFE9FF"/>', x, y, g, true)).join(''),
    kloroplast: `<g class="isik" stroke="#FFE98A" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="7 6"><path d="M-6-14L22 18"/><path d="M18-24L38 10"/><path d="M-22 12L10 34"/></g>` +
      [[50, -46, 0], [64, -18, 1.1], [30, -58, 2]].map(([x, y, g]) => ucan(halka(6), x, y, g)).join(''),
    sentrozom: `<g class="iplik" fill="none" stroke="#FFE9D2" stroke-width="2.5" stroke-linecap="round"><path d="M50 50L-14 18"/><path d="M50 50L-18 66"/><path d="M50 50L114 24"/><path d="M50 50L116 74"/><path d="M50 50L52-18"/></g>`
  };

  // Organellerin hücre içindeki yerleri: [x merkezi, y merkezi, boyut]
  const YERLER = {
    bitki: {
      koful: [212, 148, 142], cekirdek: [88, 96, 98], er: [92, 216, 88], ribozom: [204, 60, 60],
      kloroplast: [318, 92, 108], golgi: [322, 206, 88], mitokondri: [210, 262, 80]
    },
    hayvan: {
      cekirdek: [200, 150, 112], mitokondri: [102, 116, 96], er: [296, 106, 82], golgi: [300, 196, 80],
      lizozom: [100, 206, 66], ribozom: [196, 58, 58], sentrozom: [172, 250, 64], koful: [244, 250, 60]
    }
  };

  /** Bir çizimi SVG içine koyar. */
  const svg = (ic, sinif = '', kutu = '-4 -4 108 108') => `<svg class="${sinif}" viewBox="${kutu}" aria-hidden="true">${ic}</svg>`;
  const organel = (id, sinif = '') => svg(ORGANEL[id], sinif);

  // Hücrenin gövdesi: önden kesilmiş, içi çukur 3B resim
  const GOVDE = { bitki: resimEtiketi('hucre-bitki', -6, -6, 412, 332), hayvan: resimEtiketi('hucre-hayvan', -6, -6, 412, 332) };
  // Organellerin hücrenin tabanına düşen yumuşak gölgesi (bütün çizimler ortak kullanır)
  const GOLGE = '<radialGradient id="r-golge"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".6" stop-color="#000" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>';

  /**
   * Bütün hücreyi çizer.
   * yerlesen: hücreye konmuş organel kimlikleri, adlar: kimlik -> kısa ad
   * secenek: { yeni: az önce yerleşen organel, secilir: organellere tıklanabilir mi, calisir: animasyonlar açık mı,
   *            elenen: üstü çizilecek organeller, hasta: hastalanan organel (iyileşene kadar soluk) }
   */
  function hucre(tip, yerlesen, adlar, { yeni = null, secilir = false, calisir = true, elenen = [], sinif = '' } = {}) {
    const parcalar = Object.entries(YERLER[tip]).map(([id, [x, y, b]], i) => {
      if (!yerlesen.includes(id)) {
        return `<g class="bos-yer"><circle cx="${x}" cy="${y}" r="${b * 0.4}"/><text x="${x}" y="${y + 7}">?</text></g>`;
      }
      const cizim = id === 'koful' && tip === 'hayvan' ? KUCUK_KOFUL : ORGANEL[id];
      const ad = adlar ? `<text class="organel-adi" x="${x}" y="${Math.min(y + b * (id === 'mitokondri' || id === 'kloroplast' ? .34 : .47) + 9, 293)}">${adlar[id]}</text>` : '';
      const tiklama = secilir ? `role="button" tabindex="0" data-organel="${id}" aria-label="${adlar?.[id] || id}"` : '';
      const s = ['parca', id === yeni && 'yeni-organel', elenen.includes(id) && 'elendi'].filter(Boolean).join(' ');
      return `<g class="${s}" ${tiklama} style="transform-origin:${x}px ${y}px">
        ${secilir ? `<circle class="dokun" cx="${x}" cy="${y}" r="${Math.max(30, b / 2 + 2)}"/>` : ''}
        <ellipse cx="${x + b * .06}" cy="${y + b * .14}" rx="${b * .56}" ry="${b * .50}" fill="url(#r-golge)"/>
        <g class="yuzen" style="--s:${5 + i % 4}s;--d:${-i * 1.3}s">
        <svg x="${x - b / 2}" y="${y - b / 2}" width="${b}" height="${b}" viewBox="-4 -4 108 108" overflow="visible">${calisir ? `<g class="calisma">${CALISMA[id]}</g>` : ''}${cizim}</svg></g>${ad}</g>`;
    }).join('');
    const etiket = `${tip === 'bitki' ? 'Bitki' : 'Hayvan'} hücresi, ${yerlesen.length} organel yerleşti`;
    return `<svg class="hucre-svg ${sinif}" viewBox="-6 -6 412 332" ${secilir ? 'role="group"' : 'role="img"'} aria-label="${etiket}">
      <g class="govde">${GOVDE[tip]}</g>${parcalar}</svg>`;
  }

  /* ---------- Rehber karakter: Sito ---------- */

  const YUZ = {
    normal: '<path d="M50 76q10 8 20 0" class="agiz"/>',
    mutlu: '<path d="M46 73q14 20 28 0z" fill="#0B3A35"/><path d="M53 80q7 5 14 0" stroke="#FF8FA3" stroke-width="5" fill="none" stroke-linecap="round"/>',
    uzgun: '<path d="M51 81q9-8 18 0" class="agiz"/>',
    merak: '<ellipse cx="60" cy="78" rx="5" ry="6" fill="#0B3A35"/>'
  };
  const goz = (x, duygu) => duygu === 'mutlu'
    ? `<path d="M${x - 8} 58q8-12 16 0" fill="none" stroke="#0B3A35" stroke-width="4.500" stroke-linecap="round"/>`
    : `<g class="goz"><ellipse cx="${x}" cy="56" rx="9.500" ry="11" fill="#fff"/><circle cx="${x + (duygu === 'merak' ? 2 : 0)}" cy="${duygu === 'uzgun' ? 60 : duygu === 'merak' ? 52 : 57}" r="5.500" fill="#0B3A35"/><circle cx="${x + 2}" cy="${duygu === 'merak' ? 50 : 55}" r="1.800" fill="#fff"/></g>`;

  // Sito'nun giyebileceği eşyalar (120x120'lik çizim alanında). Hangisinin nasıl açıldığı ekran-sito.js'te yazar.
  const ALTIN = '<linearGradient id="g-altin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0A6"/><stop offset=".5" stop-color="#FFC531"/><stop offset="1" stop-color="#B86F00"/></linearGradient>';
  const ESYA = {
    kep: '<path d="M60 3L100 16 60 29 20 16z" fill="#232B3A"/><path d="M60 5L96 16 60 27" fill="none" stroke="#3C4860" stroke-width="2"/><path d="M38 21v9q22 11 44 0v-9" fill="#2E384C"/><path d="M60 16l27 7v13" stroke="#FFD35C" stroke-width="2.500" fill="none"/><circle cx="87" cy="38" r="4" fill="#FFD35C"/>',
    bere: '<ellipse cx="57" cy="17" rx="35" ry="11" fill="#B9262F"/><ellipse cx="55" cy="13" rx="31" ry="9" fill="#E8434C"/><ellipse cx="46" cy="10" rx="12" ry="3.500" fill="#FF8A8F" opacity=".7"/><circle cx="58" cy="4" r="3.500" fill="#B9262F"/>',
    parti: '<path d="M60 -20L76 20H44z" fill="#7B5CFF"/><path d="M53 2l13-6M49 12l22-9" stroke="#FFD35C" stroke-width="4"/><circle cx="60" cy="-20" r="6" fill="#FF6FA8"/><ellipse cx="60" cy="20" rx="17" ry="4" fill="#5B3FDB"/>',
    yaprak: '<path d="M60 16V2" stroke="#3E8A35" stroke-width="3.500" stroke-linecap="round"/><path d="M60 6C54-6 40-8 30-4c4 11 18 15 30 10z" fill="#6CC94B"/><path d="M60 4C66-8 80-10 90-6c-4 11-18 15-30 10z" fill="#8FDB5C"/><path d="M36-3q12 3 23 8M84-5q-12 3-23 8" stroke="#2E7A2A" stroke-width="1.500" fill="none"/>',
    tac: '<path d="M32 24L36 0 48 13 60-6 72 13 84 0 88 24z" fill="url(#g-altin)" stroke="#8A5200" stroke-width="2" stroke-linejoin="round"/><rect x="32" y="19" width="56" height="7" rx="3" fill="#E9A10D"/><circle cx="60" cy="8" r="4" fill="#E8434C"/><circle cx="45" cy="17" r="3" fill="#4FC3F7"/><circle cx="75" cy="17" r="3" fill="#4FC3F7"/>',
    bilim: '<g fill="rgb(220 245 255 / .25)" stroke="#20262E" stroke-width="3.500"><circle cx="44" cy="56" r="13"/><circle cx="76" cy="56" r="13"/></g><path d="M57 54q3-3 6 0M31 53l-12-4M89 53l12-4" stroke="#20262E" stroke-width="3" fill="none" stroke-linecap="round"/>',
    gunes: '<path d="M28 48h28c0 13-5 19-14 19s-14-6-14-19zM64 48h28c0 13-5 19-14 19s-14-6-14-19z" fill="#121A22"/><path d="M26 48h68M56 50q4-3 8 0" stroke="#121A22" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M33 52l7 8M69 52l7 8" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>',
    koruma: '<path d="M16 54q0-8 10-9h68q10 1 10 9v6q0 9-10 9H76q-6 0-9-5l-3-4h-8l-3 4q-3 5-9 5H26q-10 0-10-9z" fill="rgb(160 230 255 / .45)" stroke="#2D6CDF" stroke-width="3.500"/><path d="M12 56H2M108 56h10" stroke="#2D6CDF" stroke-width="5" stroke-linecap="round"/><path d="M27 51l8 0" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    papyon: '<path d="M60 96L42 86v20zM60 96l18-10v20z" fill="#E8434C" stroke="#9E1F2A" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="96" r="5" fill="#B9262F"/>',
    atki: '<path d="M20 84q40 16 80 0l2 9q-42 18-84 0z" fill="#FF8A3D"/><path d="M28 89l3 9M44 93l2 9M60 95v9M76 93l-2 9M92 89l-3 9" stroke="#FFD35C" stroke-width="3"/><path d="M78 92l10 24h-12l-6-20z" fill="#F26B1F"/>',
    madalya: '<path d="M50 78l10 18 10-18" fill="none" stroke="#2D6CDF" stroke-width="6"/><circle cx="60" cy="101" r="10" fill="url(#g-altin)" stroke="#8A5200" stroke-width="2"/><path d="M60 95l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#FFF2B0"/>'
  };

  /** giysi: { renk, sapka, gozluk, aksesuar }. Verilmezse oyuncunun seçtikleri kullanılır. */
  function sito(duygu = 'normal', giysi = window.Depo ? Depo.ayar().sito : {}) {
    const g = giysi || {}, govde = g.renk && g.renk !== 'nane' ? 'sito-' + g.renk : 'sito-govde';
    return `<svg class="sito sito-${duygu}" viewBox="0 0 120 120" aria-hidden="true">
      <g class="sito-govde">
        ${resimEtiketi(govde, -4, -4, 128)}
        ${ESYA[g.aksesuar] || ''}
        ${goz(44, duygu)}${goz(75, duygu)}
        <g fill="#FF9AA8" opacity=".55"><ellipse cx="32" cy="70" rx="6" ry="4"/><ellipse cx="89" cy="70" rx="6" ry="4"/></g>
        ${YUZ[duygu]}${ESYA[g.gozluk] || ''}${ESYA[g.sapka] || ''}
      </g></svg>`;
  }

  /* ---------- Virüsler (Virüs Savunması ve menü çizimi) ---------- */

  const VIRUS = Object.fromEntries(['normal', 'hizli', 'zarfli', 'kume', 'dev', 'kalkanli', 'kral'].map(t => [t, resimEtiketi('v-' + t)]));

  /** Bir resmi canvas'ta kullanmak için yükler (sertifika ve Virüs Savunması). Yüklenemezse null verir. */
  function resim(ad) {
    return new Promise(tamam => {
      const im = new Image();
      im.onload = () => tamam(im);
      im.onerror = () => tamam(null);
      im.src = yol(ad);
    });
  }
  /** Oyunda resimler geç belirmesin diye hepsi baştan indirilir. */
  const hepsiniYukle = () => [...Object.keys(ORGANEL), window.Depo && Depo.ayar().sito?.renk && Depo.ayar().sito.renk !== 'nane' ? 'sito-' + Depo.ayar().sito.renk : 'sito-govde', 'kucuk-koful', 'hucre-bitki', 'hucre-hayvan', 'sito-govde', ...Object.keys(VIRUS).map(t => 'v-' + t)].forEach(resim);

  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${GOLGE}${ALTIN}</defs></svg>`);

  /** Sitenin adresini açan QR kod (https://pokerfaceerza.github.io/organelya/). Adres değişirse yeniden üretilmelidir. */
  const QR = 'M1 1h7v1h-7zM11 1h1v1h-1zM14 1h1v1h-1zM17 1h1v1h-1zM19 1h3v1h-3zM23 1h7v1h-7zM1 2h1v1h-1zM7 2h1v1h-1zM11 2h1v1h-1zM14 2h5v1h-5zM23 2h1v1h-1zM29 2h1v1h-1zM1 3h1v1h-1zM3 3h3v1h-3zM7 3h1v1h-1zM9 3h1v1h-1zM11 3h3v1h-3zM16 3h1v1h-1zM20 3h2v1h-2zM23 3h1v1h-1zM25 3h3v1h-3zM29 3h1v1h-1zM1 4h1v1h-1zM3 4h3v1h-3zM7 4h1v1h-1zM9 4h1v1h-1zM12 4h5v1h-5zM18 4h1v1h-1zM20 4h1v1h-1zM23 4h1v1h-1zM25 4h3v1h-3zM29 4h1v1h-1zM1 5h1v1h-1zM3 5h3v1h-3zM7 5h1v1h-1zM9 5h5v1h-5zM17 5h4v1h-4zM23 5h1v1h-1zM25 5h3v1h-3zM29 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM9 6h1v1h-1zM11 6h3v1h-3zM15 6h3v1h-3zM19 6h1v1h-1zM21 6h1v1h-1zM23 6h1v1h-1zM29 6h1v1h-1zM1 7h7v1h-7zM9 7h1v1h-1zM11 7h1v1h-1zM13 7h1v1h-1zM15 7h1v1h-1zM17 7h1v1h-1zM19 7h1v1h-1zM21 7h1v1h-1zM23 7h7v1h-7zM9 8h1v1h-1zM12 8h2v1h-2zM15 8h1v1h-1zM17 8h1v1h-1zM1 9h1v1h-1zM3 9h5v1h-5zM11 9h6v1h-6zM18 9h1v1h-1zM23 9h5v1h-5zM2 10h1v1h-1zM4 10h1v1h-1zM9 10h1v1h-1zM11 10h2v1h-2zM14 10h1v1h-1zM17 10h1v1h-1zM20 10h2v1h-2zM23 10h3v1h-3zM29 10h1v1h-1zM3 11h2v1h-2zM7 11h1v1h-1zM10 11h3v1h-3zM15 11h2v1h-2zM22 11h1v1h-1zM24 11h2v1h-2zM2 12h2v1h-2zM5 12h2v1h-2zM8 12h4v1h-4zM13 12h1v1h-1zM19 12h2v1h-2zM22 12h5v1h-5zM28 12h1v1h-1zM1 13h3v1h-3zM6 13h3v1h-3zM11 13h8v1h-8zM20 13h2v1h-2zM26 13h2v1h-2zM2 14h2v1h-2zM6 14h1v1h-1zM8 14h1v1h-1zM11 14h2v1h-2zM14 14h2v1h-2zM17 14h9v1h-9zM29 14h1v1h-1zM2 15h1v1h-1zM4 15h2v1h-2zM7 15h2v1h-2zM10 15h2v1h-2zM16 15h2v1h-2zM19 15h1v1h-1zM24 15h1v1h-1zM26 15h2v1h-2zM1 16h1v1h-1zM5 16h1v1h-1zM8 16h1v1h-1zM12 16h2v1h-2zM15 16h1v1h-1zM17 16h1v1h-1zM19 16h2v1h-2zM22 16h2v1h-2zM28 16h1v1h-1zM2 17h1v1h-1zM6 17h3v1h-3zM10 17h1v1h-1zM14 17h2v1h-2zM18 17h1v1h-1zM21 17h1v1h-1zM26 17h2v1h-2zM1 18h1v1h-1zM3 18h3v1h-3zM9 18h1v1h-1zM12 18h1v1h-1zM17 18h1v1h-1zM20 18h6v1h-6zM27 18h1v1h-1zM29 18h1v1h-1zM1 19h1v1h-1zM4 19h2v1h-2zM7 19h2v1h-2zM10 19h2v1h-2zM13 19h1v1h-1zM16 19h2v1h-2zM21 19h2v1h-2zM24 19h1v1h-1zM27 19h1v1h-1zM1 20h1v1h-1zM3 20h4v1h-4zM8 20h4v1h-4zM13 20h1v1h-1zM15 20h1v1h-1zM17 20h1v1h-1zM21 20h1v1h-1zM24 20h1v1h-1zM28 20h1v1h-1zM1 21h1v1h-1zM4 21h2v1h-2zM7 21h1v1h-1zM11 21h1v1h-1zM13 21h2v1h-2zM18 21h1v1h-1zM21 21h5v1h-5zM27 21h3v1h-3zM9 22h1v1h-1zM12 22h3v1h-3zM19 22h1v1h-1zM21 22h1v1h-1zM25 22h5v1h-5zM1 23h7v1h-7zM11 23h2v1h-2zM14 23h8v1h-8zM23 23h1v1h-1zM25 23h3v1h-3zM1 24h1v1h-1zM7 24h1v1h-1zM9 24h5v1h-5zM15 24h1v1h-1zM17 24h1v1h-1zM19 24h3v1h-3zM25 24h1v1h-1zM28 24h2v1h-2zM1 25h1v1h-1zM3 25h3v1h-3zM7 25h1v1h-1zM9 25h2v1h-2zM12 25h2v1h-2zM18 25h2v1h-2zM21 25h5v1h-5zM27 25h3v1h-3zM1 26h1v1h-1zM3 26h3v1h-3zM7 26h1v1h-1zM9 26h1v1h-1zM12 26h2v1h-2zM17 26h4v1h-4zM26 26h4v1h-4zM1 27h1v1h-1zM3 27h3v1h-3zM7 27h1v1h-1zM9 27h1v1h-1zM12 27h3v1h-3zM16 27h3v1h-3zM20 27h1v1h-1zM22 27h7v1h-7zM1 28h1v1h-1zM7 28h1v1h-1zM10 28h4v1h-4zM16 28h1v1h-1zM19 28h1v1h-1zM21 28h2v1h-2zM25 28h2v1h-2zM28 28h1v1h-1zM1 29h7v1h-7zM9 29h3v1h-3zM18 29h1v1h-1zM20 29h1v1h-1zM23 29h1v1h-1zM25 29h3v1h-3z';
  const qr = () => `<svg class="qr" viewBox="-1 -1 33 33" role="img" aria-label="Organelya'yı açan QR kod" shape-rendering="crispEdges"><path d="M-1-1h33v33h-33z" fill="#fff"/><path d="${QR}" fill="#06181B"/></svg>`;

  return { qr, organel, hucre, sito, svg, yol, resim, hepsiniYukle, resimEtiketi, YERLER, ORGANEL, VIRUS };
})();
