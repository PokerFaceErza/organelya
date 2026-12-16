/*
 * cizimler.js — Bütün görseller burada, SVG olarak bu proje için çizildi.
 * Her organel 100x100'lük bir alana çizilir; böylece taşlarda, hücrede ve Virüs Savunması'nda kullanılabilir.
 *
 * RENKLER  : Parlak renk geçişleri (gradyan). Sayfaya bir kez eklenir, bütün çizimler ortak kullanır.
 * ORGANEL  : Organellerin kendisi.
 * CALISMA  : Organel hücreye yerleşince oynayan küçük görev animasyonu (stil.css'teki "ucan", "ak" vb.).
 */
const Cizimler = (() => {
  const isinsal = (id, a, b, c) => `<radialGradient id="r-${id}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  const RENKLER = `<defs>
    ${isinsal('cekirdek', '#DCCBFF', '#8F6CEB', '#472A96')}
    ${isinsal('cekirdekcik', '#FFB8F0', '#B04FD0', '#5A1F86')}
    ${isinsal('mito', '#FFD0A8', '#F47B4C', '#A8330F')}
    ${isinsal('ribozom', '#D4EBFF', '#5E9FE8', '#1F4E96')}
    ${isinsal('ribozom2', '#F0F8FF', '#9CCBF7', '#3E79BE')}
    ${isinsal('lizozom', '#C6FFF2', '#3FC4B4', '#0C625E')}
    ${isinsal('koful', '#E4F7FF', '#74C6F2', '#1F6FA6')}
    ${isinsal('kloroplast', '#DBFFAE', '#6CC94B', '#1F6A25')}
    ${isinsal('sentrozom', '#FFE7CC', '#DFA26E', '#86522B')}
    ${isinsal('bitki', '#2F7A4C', '#1B5238', '#0D3227')}
    ${isinsal('hayvan', '#8A3F4C', '#5C2638', '#331525')}
    ${isinsal('duvar', '#C6F08B', '#7CC552', '#3E8A35')}
    ${isinsal('sito', '#E9FFF7', '#7FE9D2', '#21A38F')}
    ${isinsal('virus', '#FFC2D6', '#E8437A', '#7E0F3B')}
    ${isinsal('virus2', '#FFE3A3', '#F2962E', '#8A3F06')}
    ${isinsal('virus3', '#E2C9FF', '#A450E6', '#4B1280')}
  </defs>`;

  const YIGIN = (x, y, n) => Array.from({ length: n }, (_, i) =>
    `<rect x="${x}" y="${y + i * 8}" width="16" height="6.6" rx="3.3" fill="#2E8B34" stroke="#C9F79B" stroke-width="1.3"/>`).join('');
  const ER_YOLU = 'M14 18h56c16 0 16 16 0 16H32c-16 0-16 16 0 16h40c16 0 16 16 0 16H30c-16 0-16 16 0 16h54';
  const GOLGI_YOLU = '<path d="M14 30q36-22 72 0"/><path d="M18 48q32-18 64 0"/><path d="M24 66q26-14 52 0"/><path d="M32 82q18-9 36 0"/>';
  const KRISTA = 'M17 50c0-16 10-16 10-2v8c0 10 10 10 10 0V44c0-10 10-10 10 0v12c0 10 10 10 10 0V44c0-10 10-10 10 0v12c0 10 10 10 10 0v-8c0-12 8-10 8 2';

  const ORGANEL = {
    cekirdek: `
      <circle cx="50" cy="50" r="46" fill="url(#r-cekirdek)"/>
      <circle cx="50" cy="50" r="45" fill="none" stroke="#D8C8FF" stroke-width="3.5" stroke-dasharray="15 5"/>
      <circle cx="50" cy="50" r="39.5" fill="none" stroke="#5B38B8" stroke-width="2" stroke-dasharray="13 4.6"/>
      <path d="M22 44c8-13 15 8 24-3s17-8 24 2M26 68c8-9 14 7 24 1s16-3 22 2M30 27c7-5 14 3 22-2" fill="none" stroke="#E9DFFF" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>
      <circle cx="59" cy="54" r="13" fill="url(#r-cekirdekcik)"/>
      <ellipse cx="32" cy="26" rx="12" ry="5" fill="#fff" fill-opacity=".45" transform="rotate(-38 32 26)"/>`,
    mitokondri: `
      <g transform="rotate(-18 50 50)">
        <rect x="4" y="22" width="92" height="56" rx="28" fill="url(#r-mito)" stroke="#FFD9BD" stroke-width="3"/>
        <path d="${KRISTA}" fill="none" stroke="#7A210A" stroke-width="7" stroke-linecap="round"/>
        <path d="${KRISTA}" fill="none" stroke="#FFB488" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M22 31q28-6 54 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3.5" stroke-linecap="round"/>
      </g>`,
    ribozom: `
      <path d="M12 46c0-23 17-36 38-36s38 13 38 36c0 10-76 10-76 0z" fill="url(#r-ribozom)" stroke="#CFE6FF" stroke-width="2.5"/>
      <path d="M1 57q8-7 16 0t16 0 17 0 16 0 16 0 17 0" fill="none" stroke="#FFE08A" stroke-width="4" stroke-linecap="round"/>
      <path d="M21 66c0-6 58-6 58 0 0 15-13 23-29 23S21 81 21 66z" fill="url(#r-ribozom2)" stroke="#E6F3FF" stroke-width="2.5"/>
      <path d="M26 28q8-10 20-11" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>`,
    er: `
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="${ER_YOLU}" stroke="#FFC2E1" stroke-width="14"/>
        <path d="${ER_YOLU}" stroke="#C83E8A" stroke-width="10"/>
        <path d="${ER_YOLU}" stroke="#FF8AC6" stroke-width="3.5"/>
      </g>
      <g fill="#8FC8FF" stroke="#1F4E96" stroke-width="1.4"><circle cx="24" cy="9" r="4.4"/><circle cx="42" cy="9" r="4.4"/><circle cx="60" cy="9" r="4.4"/><circle cx="89" cy="26" r="4.4"/><circle cx="11" cy="42" r="4.4"/><circle cx="92" cy="58" r="4.4"/></g>`,
    golgi: `
      <g fill="none" stroke-linecap="round">
        <g stroke="#FFEDB0" stroke-width="13.5">${GOLGI_YOLU}</g>
        <g stroke="#D98A0B" stroke-width="10">${GOLGI_YOLU}</g>
        <g stroke="#FFCB4F" stroke-width="4">${GOLGI_YOLU}</g>
      </g>
      <g fill="#FFCB4F" stroke="#FFEDB0" stroke-width="2"><circle cx="89" cy="70" r="7"/><circle cx="81" cy="88" r="5"/><circle cx="12" cy="72" r="6"/></g>`,
    lizozom: `
      <circle cx="50" cy="50" r="43" fill="url(#r-lizozom)" stroke="#CFFFF6" stroke-width="3"/>
      <g class="don" fill="#083F3D"><path d="M32 30l14 6-11 10z"/><path d="M62 28l9 13-16 1z"/><path d="M28 58l15-2-4 14z"/><path d="M66 56l6 15-16-3z"/></g>
      <g fill="#F2FFFC"><circle cx="50" cy="52" r="5"/><circle cx="52" cy="78" r="4"/><circle cx="22" cy="48" r="3.5"/><circle cx="79" cy="50" r="3.5"/><circle cx="50" cy="21" r="3.5"/></g>`,
    koful: `
      <path d="M26 10C48 2 78 6 90 24c10 17 5 46-8 60-14 13-44 12-60 2C6 75 4 24 26 10z" fill="url(#r-koful)" stroke="#DDF4FF" stroke-width="3"/>
      <path d="M12 58q10-7 20 0t20 0 20 0 18-1c-2 11-5 21-9 27-14 13-44 12-60 2-5-4-8-15-9-28z" fill="#1F6FA6" fill-opacity=".45"/>
      <path d="M22 32c5-9 13-13 22-14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-opacity=".8"/>
      <g fill="#E4F7FF" fill-opacity=".75"><circle cx="62" cy="66" r="5"/><circle cx="42" cy="76" r="3.6"/><circle cx="73" cy="42" r="3.6"/></g>`,
    kloroplast: `
      <g transform="rotate(16 50 50)">
        <ellipse cx="50" cy="50" rx="47" ry="31" fill="url(#r-kloroplast)" stroke="#E3FFC2" stroke-width="3"/>
        <path d="M22 50h58" stroke="#2E8B34" stroke-width="3"/>
        ${YIGIN(18, 39, 3)}${YIGIN(42, 35, 4)}${YIGIN(66, 39, 3)}
        <path d="M24 32q20-11 42-5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3.5" stroke-linecap="round"/>
      </g>`,
    sentrozom: `
      <g stroke="#FFE9D2" stroke-width="2.4">
        <g transform="rotate(-20 36 40)"><rect x="18" y="10" width="34" height="56" rx="8" fill="url(#r-sentrozom)"/><path d="M26.500 12v52M35 12v52M43.500 12v52" stroke="#7A4722" stroke-width="3"/></g>
        <g transform="rotate(-20 66 68)"><rect x="39" y="53" width="52" height="32" rx="8" fill="url(#r-sentrozom)"/><path d="M41 61.500h48M41 69h48M41 76.500h48" stroke="#7A4722" stroke-width="3"/></g>
      </g>`
  };

  // Hayvan hücresinde koful küçük ve çok sayıdadır; bu yüzden ayrı çizim kullanılır.
  const KUCUK_KOFUL = `<g fill="url(#r-koful)" stroke="#DDF4FF" stroke-width="3"><circle cx="30" cy="34" r="20"/><circle cx="70" cy="28" r="14"/><circle cx="66" cy="66" r="18"/><circle cx="28" cy="76" r="12"/></g>`;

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
    er: `<path class="ak" d="${ER_YOLU}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray=".1 26"/>`,
    golgi: [[58, 22, 0], [50, -42, 1], [-58, 20, 2]].map(([x, y, g]) => ucan(`<circle cx="50" cy="50" r="7" fill="#FFCB4F" stroke="#FFEDB0" stroke-width="2"/>`, x, y, g)).join(''),
    lizozom: [[-60, -30, 0], [58, -36, .9], [44, 56, 1.8]].map(([x, y, g]) => ucan('<path d="M44 46l12 2-6 9z" fill="#F3B7A0"/>', x, y, g, true)).join(''),
    koful: [[0, -66, 0], [-44, -56, .9], [44, -56, 1.8]].map(([x, y, g]) => ucan('<path d="M50 42c5 7 7 9 7 13a7 7 0 0 1-14 0c0-4 2-6 7-13z" fill="#BFE9FF"/>', x, y, g, true)).join(''),
    kloroplast: `<g class="isik" stroke="#FFE98A" stroke-width="4" stroke-linecap="round"><path d="M-6-14L22 18"/><path d="M18-24L38 10"/><path d="M-22 12L10 34"/></g>` +
      [[50, -46, 0], [64, -18, 1.1], [30, -58, 2]].map(([x, y, g]) => ucan(halka(6), x, y, g)).join(''),
    sentrozom: `<g class="iplik" fill="none" stroke="#FFE9D2" stroke-width="2.5" stroke-linecap="round"><path d="M50 50L-14 18"/><path d="M50 50L-18 66"/><path d="M50 50L114 24"/><path d="M50 50L116 74"/><path d="M50 50L52-18"/></g>`
  };

  // Organellerin hücre içindeki yerleri: [x merkezi, y merkezi, boyut]
  const YERLER = {
    bitki: {
      koful: [208, 156, 136], cekirdek: [84, 92, 88], er: [86, 210, 78], ribozom: [196, 56, 50],
      kloroplast: [318, 90, 88], golgi: [322, 208, 74], mitokondri: [208, 262, 62]
    },
    hayvan: {
      cekirdek: [200, 152, 100], mitokondri: [100, 112, 72], er: [298, 108, 72], golgi: [304, 200, 66],
      lizozom: [98, 204, 56], ribozom: [200, 62, 48], sentrozom: [172, 250, 52], koful: [246, 250, 56]
    }
  };

  /** Bir çizimi SVG içine koyar. */
  const svg = (ic, sinif = '', kutu = '-4 -4 108 108') => `<svg class="${sinif}" viewBox="${kutu}" aria-hidden="true">${ic}</svg>`;
  const organel = (id, sinif = '') => svg(ORGANEL[id], sinif);

  // Sitoplazmadaki küçük tanecikler; her seferinde aynı yerde dursun diye hesapla dağıtılır.
  const tanecikler = Array.from({ length: 46 }, (_, i) => {
    const a = i * 2.4, r = 18 + Math.sqrt(i / 46) * 148;
    return `<circle cx="${(200 + Math.cos(a) * r).toFixed(1)}" cy="${(160 + Math.sin(a) * r * .74).toFixed(1)}" r="${1 + i % 3 * .6}"/>`;
  }).join('');

  const GOVDE = {
    bitki: `<rect x="6" y="6" width="388" height="308" rx="40" fill="url(#r-duvar)"/>
      <rect x="11" y="11" width="378" height="298" rx="35" fill="none" stroke="#EAFFC9" stroke-opacity=".7" stroke-width="2"/>
      <rect x="22" y="22" width="356" height="276" rx="26" fill="url(#r-bitki)" stroke="#E6FFD0" stroke-width="3"/>`,
    hayvan: `<path d="M196 10c86-6 180 46 190 138 9 90-74 160-180 162C102 312 18 260 13 169 9 75 104 16 196 10z" fill="url(#r-hayvan)" stroke="#FF9A8B" stroke-width="8"/>
      <path d="M196 20c80-5 170 42 180 129 8 84-70 150-170 152" fill="none" stroke="#FFE1DA" stroke-opacity=".75" stroke-width="2.5"/>`
  };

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
      const ad = adlar ? `<text class="organel-adi" x="${x}" y="${Math.min(y + b / 2 + 9, 291)}">${adlar[id]}</text>` : '';
      const tiklama = secilir ? `role="button" tabindex="0" data-organel="${id}" aria-label="${adlar?.[id] || id}"` : '';
      const s = ['parca', id === yeni && 'yeni-organel', elenen.includes(id) && 'elendi'].filter(Boolean).join(' ');
      return `<g class="${s}" ${tiklama} style="transform-origin:${x}px ${y}px">
        ${secilir ? `<circle class="dokun" cx="${x}" cy="${y}" r="${Math.max(30, b / 2 + 2)}"/>` : ''}
        <g class="yuzen" style="--s:${5 + i % 4}s;--d:${-i * 1.3}s">
        <svg x="${x - b / 2}" y="${y - b / 2}" width="${b}" height="${b}" viewBox="-4 -4 108 108" overflow="visible">${calisir ? `<g class="calisma">${CALISMA[id]}</g>` : ''}${cizim}</svg></g>${ad}</g>`;
    }).join('');
    const etiket = `${tip === 'bitki' ? 'Bitki' : 'Hayvan'} hücresi, ${yerlesen.length} organel yerleşti`;
    return `<svg class="hucre-svg ${sinif}" viewBox="-6 -6 412 332" ${secilir ? 'role="group"' : 'role="img"'} aria-label="${etiket}">
      <g class="govde">${GOVDE[tip]}</g><g class="tanecik">${tanecikler}</g>${parcalar}</svg>`;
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

  function sito(duygu = 'normal') {
    return `<svg class="sito sito-${duygu}" viewBox="0 0 120 120" aria-hidden="true">
      <g class="sito-govde">
        <path d="M18 74c-12 2-14 14-5 16M102 74c12-2 16-16 7-20" fill="none" stroke="#5FD3BD" stroke-width="9" stroke-linecap="round"/>
        <path d="M60 12c27-3 46 18 46 46 0 30-16 50-46 50S14 88 14 60C14 34 34 15 60 12z" fill="url(#r-sito)" stroke="#E9FFF7" stroke-width="3.500"/>
        <circle cx="84" cy="88" r="9" fill="url(#r-cekirdek)" opacity=".9"/>
        <circle cx="33" cy="84" r="4" fill="#fff" opacity=".45"/><circle cx="42" cy="95" r="2.500" fill="#fff" opacity=".45"/>
        <path d="M30 38q8-13 22-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
        ${goz(45, duygu)}${goz(76, duygu)}
        <g fill="#FF9AA8" opacity=".55"><ellipse cx="32" cy="70" rx="6" ry="4"/><ellipse cx="89" cy="70" rx="6" ry="4"/></g>
        ${YUZ[duygu]}
      </g></svg>`;
  }

  /* ---------- Virüsler (Virüs Savunması ve menü çizimi) ---------- */

  function dikenli(n, ic, dis, renk, uc) {
    return Array.from({ length: n }, (_, i) => {
      const a = i * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a);
      return `<path d="M${50 + c * ic} ${50 + s * ic}L${50 + c * dis} ${50 + s * dis}" stroke="${renk}" stroke-width="4"/><circle cx="${50 + c * dis}" cy="${50 + s * dis}" r="${uc}" fill="${renk}"/>`;
    }).join('');
  }
  const ALTIGEN = 'M50 22L75 36V64L50 78L25 64V36Z';
  const VIRUS = {
    normal: `${dikenli(8, 24, 42, '#FF8FB4', 4.500)}<path d="${ALTIGEN}" fill="url(#r-virus)" stroke="#FFD3E1" stroke-width="3" stroke-linejoin="round"/><path d="M50 22v28M50 50L25 64M50 50l25 14" stroke="#FFD3E1" stroke-opacity=".5" stroke-width="2"/>`,
    hizli: `${dikenli(5, 18, 38, '#FFC56B', 4)}<circle cx="50" cy="50" r="22" fill="url(#r-virus2)" stroke="#FFE9C2" stroke-width="3"/><path d="M40 50q5-8 10 0t10 0" fill="none" stroke="#5E2A02" stroke-width="3"/>`,
    zarfli: `<circle cx="50" cy="50" r="42" fill="#A450E6" fill-opacity=".25" stroke="#D9B5FF" stroke-width="5" stroke-dasharray="9 4"/>${dikenli(10, 38, 47, '#D9B5FF', 3)}<path d="${ALTIGEN}" fill="url(#r-virus3)" stroke="#EAD6FF" stroke-width="3" stroke-linejoin="round"/>`,
    kume: `<g>${[[34, 34], [68, 38], [48, 68]].map(([x, y]) => `<g transform="translate(${x - 25} ${y - 25}) scale(.5)">${dikenli(6, 22, 40, '#FF8FB4', 5)}<path d="${ALTIGEN}" fill="url(#r-virus)" stroke="#FFD3E1" stroke-width="4"/></g>`).join('')}</g>`,
    dev: `${dikenli(16, 34, 48, '#FF6F9C', 2.600)}<path d="M50 8L86 29V71L50 92L14 71V29Z" fill="url(#r-virus)" stroke="#FFD3E1" stroke-width="3" stroke-linejoin="round"/><path d="M50 8v42M50 50L14 71M50 50l36 21M50 50L14 29M50 50l36-21M50 50v42" stroke="#FFD3E1" stroke-opacity=".45" stroke-width="2"/><circle cx="50" cy="50" r="10" fill="#4A0820" stroke="#FFD3E1" stroke-width="2.500"/>`
  };

  /** SVG çizimini canvas'ta kullanılabilecek bir resme çevirir (sertifika ve Virüs Savunması için). */
  function resim(ic, boyut = 240) {
    return new Promise(tamam => {
      const im = new Image();
      im.onload = () => tamam(im);
      im.onerror = () => tamam(null);
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${boyut}" height="${boyut}" viewBox="-4 -4 108 108">${RENKLER}${ic}</svg>`);
    });
  }

  // Ortak renk geçişleri sayfaya bir kez eklenir.
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${RENKLER}</svg>`);

  /** Sitenin adresini açan QR kod (https://pokerfaceerza.github.io/organelya/). Adres değişirse yeniden üretilmelidir. */
  const QR = 'M1 1h7v1h-7zM11 1h1v1h-1zM14 1h1v1h-1zM17 1h1v1h-1zM19 1h3v1h-3zM23 1h7v1h-7zM1 2h1v1h-1zM7 2h1v1h-1zM11 2h1v1h-1zM14 2h5v1h-5zM23 2h1v1h-1zM29 2h1v1h-1zM1 3h1v1h-1zM3 3h3v1h-3zM7 3h1v1h-1zM9 3h1v1h-1zM11 3h3v1h-3zM16 3h1v1h-1zM20 3h2v1h-2zM23 3h1v1h-1zM25 3h3v1h-3zM29 3h1v1h-1zM1 4h1v1h-1zM3 4h3v1h-3zM7 4h1v1h-1zM9 4h1v1h-1zM12 4h5v1h-5zM18 4h1v1h-1zM20 4h1v1h-1zM23 4h1v1h-1zM25 4h3v1h-3zM29 4h1v1h-1zM1 5h1v1h-1zM3 5h3v1h-3zM7 5h1v1h-1zM9 5h5v1h-5zM17 5h4v1h-4zM23 5h1v1h-1zM25 5h3v1h-3zM29 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM9 6h1v1h-1zM11 6h3v1h-3zM15 6h3v1h-3zM19 6h1v1h-1zM21 6h1v1h-1zM23 6h1v1h-1zM29 6h1v1h-1zM1 7h7v1h-7zM9 7h1v1h-1zM11 7h1v1h-1zM13 7h1v1h-1zM15 7h1v1h-1zM17 7h1v1h-1zM19 7h1v1h-1zM21 7h1v1h-1zM23 7h7v1h-7zM9 8h1v1h-1zM12 8h2v1h-2zM15 8h1v1h-1zM17 8h1v1h-1zM1 9h1v1h-1zM3 9h5v1h-5zM11 9h6v1h-6zM18 9h1v1h-1zM23 9h5v1h-5zM2 10h1v1h-1zM4 10h1v1h-1zM9 10h1v1h-1zM11 10h2v1h-2zM14 10h1v1h-1zM17 10h1v1h-1zM20 10h2v1h-2zM23 10h3v1h-3zM29 10h1v1h-1zM3 11h2v1h-2zM7 11h1v1h-1zM10 11h3v1h-3zM15 11h2v1h-2zM22 11h1v1h-1zM24 11h2v1h-2zM2 12h2v1h-2zM5 12h2v1h-2zM8 12h4v1h-4zM13 12h1v1h-1zM19 12h2v1h-2zM22 12h5v1h-5zM28 12h1v1h-1zM1 13h3v1h-3zM6 13h3v1h-3zM11 13h8v1h-8zM20 13h2v1h-2zM26 13h2v1h-2zM2 14h2v1h-2zM6 14h1v1h-1zM8 14h1v1h-1zM11 14h2v1h-2zM14 14h2v1h-2zM17 14h9v1h-9zM29 14h1v1h-1zM2 15h1v1h-1zM4 15h2v1h-2zM7 15h2v1h-2zM10 15h2v1h-2zM16 15h2v1h-2zM19 15h1v1h-1zM24 15h1v1h-1zM26 15h2v1h-2zM1 16h1v1h-1zM5 16h1v1h-1zM8 16h1v1h-1zM12 16h2v1h-2zM15 16h1v1h-1zM17 16h1v1h-1zM19 16h2v1h-2zM22 16h2v1h-2zM28 16h1v1h-1zM2 17h1v1h-1zM6 17h3v1h-3zM10 17h1v1h-1zM14 17h2v1h-2zM18 17h1v1h-1zM21 17h1v1h-1zM26 17h2v1h-2zM1 18h1v1h-1zM3 18h3v1h-3zM9 18h1v1h-1zM12 18h1v1h-1zM17 18h1v1h-1zM20 18h6v1h-6zM27 18h1v1h-1zM29 18h1v1h-1zM1 19h1v1h-1zM4 19h2v1h-2zM7 19h2v1h-2zM10 19h2v1h-2zM13 19h1v1h-1zM16 19h2v1h-2zM21 19h2v1h-2zM24 19h1v1h-1zM27 19h1v1h-1zM1 20h1v1h-1zM3 20h4v1h-4zM8 20h4v1h-4zM13 20h1v1h-1zM15 20h1v1h-1zM17 20h1v1h-1zM21 20h1v1h-1zM24 20h1v1h-1zM28 20h1v1h-1zM1 21h1v1h-1zM4 21h2v1h-2zM7 21h1v1h-1zM11 21h1v1h-1zM13 21h2v1h-2zM18 21h1v1h-1zM21 21h5v1h-5zM27 21h3v1h-3zM9 22h1v1h-1zM12 22h3v1h-3zM19 22h1v1h-1zM21 22h1v1h-1zM25 22h5v1h-5zM1 23h7v1h-7zM11 23h2v1h-2zM14 23h8v1h-8zM23 23h1v1h-1zM25 23h3v1h-3zM1 24h1v1h-1zM7 24h1v1h-1zM9 24h5v1h-5zM15 24h1v1h-1zM17 24h1v1h-1zM19 24h3v1h-3zM25 24h1v1h-1zM28 24h2v1h-2zM1 25h1v1h-1zM3 25h3v1h-3zM7 25h1v1h-1zM9 25h2v1h-2zM12 25h2v1h-2zM18 25h2v1h-2zM21 25h5v1h-5zM27 25h3v1h-3zM1 26h1v1h-1zM3 26h3v1h-3zM7 26h1v1h-1zM9 26h1v1h-1zM12 26h2v1h-2zM17 26h4v1h-4zM26 26h4v1h-4zM1 27h1v1h-1zM3 27h3v1h-3zM7 27h1v1h-1zM9 27h1v1h-1zM12 27h3v1h-3zM16 27h3v1h-3zM20 27h1v1h-1zM22 27h7v1h-7zM1 28h1v1h-1zM7 28h1v1h-1zM10 28h4v1h-4zM16 28h1v1h-1zM19 28h1v1h-1zM21 28h2v1h-2zM25 28h2v1h-2zM28 28h1v1h-1zM1 29h7v1h-7zM9 29h3v1h-3zM18 29h1v1h-1zM20 29h1v1h-1zM23 29h1v1h-1zM25 29h3v1h-3z';
  const qr = () => `<svg class="qr" viewBox="-1 -1 33 33" role="img" aria-label="Organelya'yı açan QR kod" shape-rendering="crispEdges"><path d="M-1-1h33v33h-33z" fill="#fff"/><path d="${QR}" fill="#06181B"/></svg>`;

  return {
    qr, organel, hucre, sito, svg, resim, YERLER, ORGANEL, KUCUK_KOFUL, VIRUS, GOVDE };
})();
