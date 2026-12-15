/*
 * cizimler.js — Bütün görseller burada, SVG olarak bizim tarafımızdan çizildi.
 * Her organel 100x100'lük bir alana çizilir; böylece hem taşlarda hem hücrede kullanılabilir.
 */
const Cizimler = (() => {
  const ORGANEL = {
    cekirdek: `
      <circle cx="50" cy="50" r="44" fill="#8C6FD1"/>
      <circle cx="50" cy="50" r="44" fill="none" stroke="#4B2E94" stroke-width="5" stroke-dasharray="17 6"/>
      <path d="M24 42c8-12 16 8 25-3s18-6 24 3M27 66c9-8 14 7 24 1s15-2 20 3" fill="none" stroke="#5F41AE" stroke-width="4" stroke-linecap="round"/>
      <circle cx="57" cy="52" r="13" fill="#4B2E94"/><circle cx="53" cy="48" r="4" fill="#8C6FD1"/>`,
    mitokondri: `
      <g transform="rotate(-18 50 50)">
        <rect x="5" y="24" width="90" height="52" rx="26" fill="#F08A5D" stroke="#B83B1D" stroke-width="5"/>
        <path d="M17 50c0-16 10-16 10-2v8c0 10 10 10 10 0V44c0-10 10-10 10 0v12c0 10 10 10 10 0V44c0-10 10-10 10 0v12c0 10 10 10 10 0v-8c0-12 8-10 8 2" fill="none" stroke="#B83B1D" stroke-width="4.5" stroke-linecap="round"/>
      </g>`,
    ribozom: `
      <g stroke="#1E4275" stroke-width="3.5">
        <path d="M12 47c0-17 12-25 27-25s27 8 27 25c0 7-54 7-54 0z" fill="#4F86C6"/>
        <ellipse cx="39" cy="59" rx="21" ry="9" fill="#9CC3EC"/>
        <path d="M57 78c0-10 7-15 17-15s17 5 17 15c0 5-34 5-34 0z" fill="#4F86C6"/>
        <ellipse cx="74" cy="86" rx="13" ry="6" fill="#9CC3EC"/>
      </g>`,
    er: `
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 18h56c16 0 16 16 0 16H32c-16 0-16 16 0 16h40c16 0 16 16 0 16H30c-16 0-16 16 0 16h54" stroke="#9C2F69" stroke-width="13"/>
        <path d="M14 18h56c16 0 16 16 0 16H32c-16 0-16 16 0 16h40c16 0 16 16 0 16H30c-16 0-16 16 0 16h54" stroke="#EE9CC4" stroke-width="6"/>
      </g>
      <g fill="#2F5D9B"><circle cx="24" cy="9" r="4"/><circle cx="42" cy="9" r="4"/><circle cx="60" cy="9" r="4"/><circle cx="89" cy="26" r="4"/><circle cx="11" cy="42" r="4"/><circle cx="91" cy="58" r="4"/></g>`,
    golgi: `
      <g fill="none" stroke-linecap="round">
        <g stroke="#A86A00" stroke-width="13"><path d="M14 30q36-22 72 0"/><path d="M18 48q32-18 64 0"/><path d="M24 66q26-14 52 0"/><path d="M32 82q18-9 36 0"/></g>
        <g stroke="#FFC94D" stroke-width="7"><path d="M14 30q36-22 72 0"/><path d="M18 48q32-18 64 0"/><path d="M24 66q26-14 52 0"/><path d="M32 82q18-9 36 0"/></g>
      </g>
      <g fill="#FFC94D" stroke="#A86A00" stroke-width="3"><circle cx="89" cy="70" r="7"/><circle cx="81" cy="88" r="5"/><circle cx="12" cy="72" r="6"/></g>`,
    lizozom: `
      <circle cx="50" cy="50" r="40" fill="#63C7BF" stroke="#12716C" stroke-width="5"/>
      <g fill="#12716C"><path d="M34 32l12 5-9 9z"/><path d="M62 30l7 11-13 1z"/><path d="M30 58l12-2-3 12z"/><path d="M66 56l5 12-13-2z"/></g>
      <g fill="#E4F7F5"><circle cx="50" cy="52" r="5"/><circle cx="52" cy="74" r="4"/><circle cx="25" cy="48" r="3.5"/><circle cx="76" cy="50" r="3.5"/><circle cx="50" cy="23" r="3.5"/></g>`,
    koful: `
      <path d="M26 10C48 2 78 6 90 24c10 17 5 46-8 60-14 13-44 12-60 2C6 75 4 24 26 10z" fill="#A9DAF5" stroke="#2B7CAB" stroke-width="5"/>
      <path d="M24 30c5-8 12-11 20-12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
      <g fill="#5FB0DC"><circle cx="62" cy="60" r="6"/><circle cx="44" cy="70" r="4"/><circle cx="72" cy="40" r="4"/></g>`,
    kloroplast: `
      <g transform="rotate(16 50 50)">
        <ellipse cx="50" cy="50" rx="46" ry="30" fill="#8FD06A" stroke="#256B22" stroke-width="5"/>
        <path d="M22 50h56" stroke="#256B22" stroke-width="3"/>
        <g fill="#3E9B3A" stroke="#256B22" stroke-width="2"><rect x="19" y="38" width="15" height="7" rx="3"/><rect x="19" y="46" width="15" height="7" rx="3"/><rect x="19" y="54" width="15" height="7" rx="3"/><rect x="42" y="32" width="16" height="7" rx="3"/><rect x="42" y="40" width="16" height="7" rx="3"/><rect x="42" y="48" width="16" height="7" rx="3"/><rect x="42" y="56" width="16" height="7" rx="3"/><rect x="66" y="38" width="15" height="7" rx="3"/><rect x="66" y="46" width="15" height="7" rx="3"/><rect x="66" y="54" width="15" height="7" rx="3"/></g>
      </g>`,
    sentrozom: `
      <g stroke="#5E3A22" stroke-width="3.5">
        <g transform="rotate(-20 36 40)"><rect x="18" y="12" width="32" height="54" rx="7" fill="#D3A27C"/><path d="M26 13v52M34 13v52M42 13v52"/></g>
        <g transform="rotate(-20 66 68)"><rect x="40" y="54" width="50" height="30" rx="7" fill="#BC835A"/><path d="M41 62h48M41 69h48M41 76h48"/></g>
      </g>`
  };

  // Hayvan hücresinde koful küçük ve çok sayıdadır; bu yüzden ayrı çizim kullanılır.
  const KUCUK_KOFUL = `
    <g fill="#A9DAF5" stroke="#2B7CAB" stroke-width="4.5"><circle cx="30" cy="34" r="20"/><circle cx="70" cy="28" r="14"/><circle cx="66" cy="66" r="18"/><circle cx="28" cy="76" r="12"/></g>`;

  // Organellerin hücre içindeki yerleri: [x merkezi, y merkezi, boyut]
  const YERLER = {
    bitki: {
      koful: [208, 156, 140], cekirdek: [82, 88, 88], er: [84, 206, 78], ribozom: [196, 54, 48],
      kloroplast: [322, 88, 88], golgi: [326, 206, 74], mitokondri: [208, 258, 62]
    },
    hayvan: {
      cekirdek: [200, 152, 100], mitokondri: [100, 112, 72], er: [298, 108, 72], golgi: [304, 200, 66],
      lizozom: [98, 204, 56], ribozom: [200, 60, 46], sentrozom: [172, 250, 52], koful: [246, 250, 56]
    }
  };

  /** Tek bir organelin SVG'si (taşlarda, rehberde ve rozetlerde). */
  function organel(id, sinif = '') {
    return `<svg class="${sinif}" viewBox="-4 -4 108 108" aria-hidden="true">${ORGANEL[id]}</svg>`;
  }

  /** Bütün hücreyi çizer. yerlesen: hücreye konmuş organel kimlikleri, adlar: kimlik -> kısa ad */
  function hucre(tip, yerlesen, adlar, yeni = null) {
    const govde = tip === 'bitki'
      ? `<rect x="10" y="10" width="380" height="300" rx="26" fill="#79B857"/>
         <rect x="21" y="21" width="358" height="278" rx="18" fill="#F3FBE9" stroke="#3F7D2B" stroke-width="3"/>
         <rect x="28" y="28" width="344" height="264" rx="14" fill="#DDF1C9"/>`
      : `<path d="M196 12c84-6 176 46 186 136 9 88-72 158-176 160C104 310 20 258 16 168 12 76 106 18 196 12z" fill="#FFDCD6" stroke="#D9655A" stroke-width="9"/>
         <path d="M196 25c78-5 162 42 171 124 8 80-66 145-161 146" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4"/>`;
    const parcalar = Object.entries(YERLER[tip]).map(([id, [x, y, b]]) => {
      if (!yerlesen.includes(id)) {
        return `<g class="bos-yer"><circle cx="${x}" cy="${y}" r="${b * 0.4}"/><text x="${x}" y="${y + 7}">?</text></g>`;
      }
      const cizim = id === 'koful' && tip === 'hayvan' ? KUCUK_KOFUL : ORGANEL[id];
      const ad = adlar ? `<text class="organel-adi" x="${x}" y="${Math.min(y + b / 2 + 9, 289)}">${adlar[id]}</text>` : '';
      return `<g class="${id === yeni ? 'yeni-organel' : ''}" style="transform-origin:${x}px ${y}px">
        <svg x="${x - b / 2}" y="${y - b / 2}" width="${b}" height="${b}" viewBox="-4 -4 108 108">${cizim}</svg>${ad}</g>`;
    }).join('');
    const etiket = `${tip === 'bitki' ? 'Bitki' : 'Hayvan'} hücresi, ${yerlesen.length} organel yerleşti`;
    return `<svg class="hucre-svg" viewBox="0 0 400 320" role="img" aria-label="${etiket}">${govde}${parcalar}</svg>`;
  }

  return { organel, hucre, YERLER, ORGANEL };
})();
