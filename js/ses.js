/*
 * ses.js — Ses efektleri. Hazır ses dosyası yoktur; sesler tarayıcıda notalarla üretilir.
 * Üst çubuktaki hoparlör düğmesiyle kapatılır, seçim bu cihazda hatırlanır.
 */
const Ses = (() => {
  let baglam = null, dokunuldu = false;
  // Tarayıcılar sesi ancak oyuncu bir yere dokunduktan sonra açmaya izin verir.
  addEventListener('pointerdown', () => { dokunuldu = true; Muzik.guncelle(); }, { capture: true });
  addEventListener('keydown', () => { dokunuldu = true; Muzik.guncelle(); }, { capture: true });
  function baglamAl() {
    try { baglam ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    if (baglam.state === 'suspended') baglam.resume();
    return baglam;
  }

  // Her ses bir nota listesidir: [frekans (Hz), başlangıç (sn), süre (sn), dalga türü, ses yüksekliği]
  const SESLER = {
    tik: [[620, 0, .05, 'sine', .12]],
    dogru: [[523, 0, .12, 'triangle', .22], [659, .09, .12, 'triangle', .22], [784, .18, .22, 'triangle', .22]],
    yanlis: [[233, 0, .16, 'sine', .25], [185, .14, .26, 'sine', .25]],
    yerles: [[300, 0, .09, 'sine', .25], [520, .07, .14, 'sine', .2]],
    rozet: [[659, 0, .12, 'triangle', .2], [784, .1, .12, 'triangle', .2], [988, .2, .12, 'triangle', .2], [1319, .3, .35, 'triangle', .2]],
    bitis: [[523, 0, .16, 'triangle', .2], [659, .14, .16, 'triangle', .2], [784, .28, .16, 'triangle', .2], [1047, .42, .5, 'triangle', .22], [784, .42, .5, 'sine', .12]],
    kayip: [[392, 0, .2, 'sine', .22], [330, .18, .2, 'sine', .22], [262, .36, .45, 'sine', .22]],
    ates: [[880, 0, .04, 'sine', .04]],
    patla: [[190, 0, .1, 'triangle', .14]],
    hasar: [[110, 0, .2, 'sawtooth', .12]],
    dalga: [[294, 0, .16, 'triangle', .2], [294, .2, .16, 'triangle', .2], [440, .4, .32, 'triangle', .22]],
    guc: [[330, 0, .3, 'triangle', .2], [494, .08, .3, 'triangle', .2], [740, .16, .5, 'triangle', .22], [1480, .26, .5, 'sine', .1]],
    kalkan: [[1320, 0, .08, 'triangle', .14], [880, .05, .18, 'triangle', .12]],
    kral: [[110, 0, .5, 'sawtooth', .10], [82, .25, .7, 'sawtooth', .10], [55, .5, .9, 'sine', .2]],
    saat: [[1000, 0, .04, 'sine', .1]]
  };
  const sonCalma = {};

  function cal(ad) {
    if (!Depo.ayar().ses) return;
    const simdi = performance.now();
    if (simdi - (sonCalma[ad] || 0) < 45) return;   // aynı ses üst üste binip rahatsız etmesin
    sonCalma[ad] = simdi;
    try {
      if (!baglamAl()) return;
      SESLER[ad].forEach(([frekans, bas, sure, tur, guc]) => {
        const osc = baglam.createOscillator(), kazanc = baglam.createGain(), t = baglam.currentTime + bas;
        osc.type = tur;
        osc.frequency.value = frekans;
        kazanc.gain.setValueAtTime(0, t);
        kazanc.gain.linearRampToValueAtTime(guc, t + .012);
        kazanc.gain.exponentialRampToValueAtTime(.0001, t + sure);
        osc.connect(kazanc).connect(baglam.destination);
        osc.start(t);
        osc.stop(t + sure + .02);
      });
    } catch { /* tarayıcı sesi desteklemiyorsa oyun sessiz devam eder */ }
  }

  return { cal, baglam: baglamAl, izinli: () => dokunuldu };
})();

/*
 * Müzik — bu proje için notalarla üretilen, kendini tekrar eden sakin bir parça. Hazır ses dosyası kullanılmaz.
 * Üç havası vardır: menü (yumuşak), oyun (hafif ritim) ve savunma (hızlı, gerilimli). Ekran değişince hava da değişir.
 * Üst çubuktaki nota düğmesiyle kapanır. Ölçüm modunda hiç çalmaz; böylece her katılımcı aynı koşulda test çözer.
 */
const Muzik = (() => {
  // Akorlar (A minör ve komşuları): her akor bir ölçü sürer. Sayılar, la (A) notasından kaç yarım ses uzak olduğudur.
  const HAVA = {
    menu: { bpm: 76, akor: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], arp: [0, 2, 1, 2, 0, 1, 2, 1], vurmali: 0, bas: 1 },
    oyun: { bpm: 92, akor: [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-2, 2, 5]], arp: [0, 1, 2, 1, 2, 1, 0, 2], vurmali: 1, bas: 1 },
    savunma: { bpm: 116, akor: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]], arp: [0, 2, 1, 2, 0, 2, 1, 2], vurmali: 2, bas: 2 }
  };
  const nota = y => 220 * 2 ** (y / 12);
  let c = null, ana = null, yanki = null, gurultu = null, hava = null, istenen = 'menu', adim = 0, sonraki = 0, zamanlayici = null;

  function kur() {
    c = Ses.baglam();
    if (!c) return false;
    ana = c.createGain(); ana.gain.value = 0;
    const sik = c.createDynamicsCompressor();
    ana.connect(sik).connect(c.destination);
    yanki = c.createDelay(1); yanki.delayTime.value = .34;   // notaların arkasından gelen hafif yankı
    const geri = c.createGain(); geri.gain.value = .32;
    const yumusat = c.createBiquadFilter(); yumusat.type = 'lowpass'; yumusat.frequency.value = 2200;
    yanki.connect(yumusat).connect(geri).connect(yanki); geri.connect(ana);
    gurultu = c.createBuffer(1, c.sampleRate * .2, c.sampleRate);
    gurultu.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
    return true;
  }

  function ses(tur, frekans, t, sure, guc, filtre = 0, yankiyla = false) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = tur; o.frequency.value = frekans;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + Math.min(.04, sure / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + sure);
    let son = o.connect(g);
    if (filtre) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtre; son = son.connect(f); }
    son.connect(ana); if (yankiyla) son.connect(yanki);
    o.start(t); o.stop(t + sure + .05);
  }
  function tok(t, guc) {   // davul: hızla pesleşen alçak ses
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
    g.gain.setValueAtTime(guc, t); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
    o.connect(g).connect(ana); o.start(t); o.stop(t + .25);
  }
  function tiz(t, guc) {   // zil: kısa bir hışırtı
    const k = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    k.buffer = gurultu; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(guc, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05);
    k.connect(f).connect(g).connect(ana); k.start(t); k.stop(t + .06);
  }

  /** Bir sonraki notaları biraz önceden sıraya koyar (16'lık notalar). */
  function planla() {
    if (!hava) return;
    const h = HAVA[hava], on6 = 60 / h.bpm / 4;
    while (sonraki < c.currentTime + .25) {
      const olcu = Math.floor(adim / 16) % h.akor.length, a = h.akor[olcu], k = adim % 16, t = sonraki;
      if (k === 0) a.forEach(y => { ses('sawtooth', nota(y - 12), t, on6 * 16, .028, 900); ses('sine', nota(y), t, on6 * 16, .025); });
      if (k % 2 === 0) ses('triangle', nota(a[h.arp[(k / 2) % 8]] + 12), t, on6 * 2.6, .045, 0, true);
      if (h.bas && k % (h.bas === 2 ? 2 : 8) === 0) ses('triangle', nota(a[0] - 24), t, on6 * (h.bas === 2 ? 1.6 : 6), h.bas === 2 ? .12 : .10);
      if (h.vurmali && k % 8 === 0) tok(t, .22);
      if (h.vurmali === 2 && k % 8 === 4) tok(t, .12);
      if (h.vurmali && k % 4 === 2) tiz(t, .05);
      if (adim % 64 === 60) ses('sine', nota(a[2] + 24), t, 1.4, .03, 0, true);   // ara sıra çalan çan
      adim++; sonraki += on6;
    }
  }

  const acik = () => Depo.ayar().muzik !== false && !document.body.classList.contains('olcumde');
  /** İstenen havaya yumuşakça geçer; müzik kapalıysa susar. */
  function guncelle() {
    if (!c && !(acik() && Ses.izinli() && kur())) return;
    const yeni = acik() ? istenen : null;
    if (yeni === hava) return;
    const t = c.currentTime;
    ana.gain.cancelScheduledValues(t); ana.gain.setValueAtTime(ana.gain.value, t);
    ana.gain.linearRampToValueAtTime(0, t + .6);
    setTimeout(() => {
      hava = yeni;
      if (!hava) { clearInterval(zamanlayici); zamanlayici = null; return; }
      adim = 0; sonraki = c.currentTime + .05;
      ana.gain.cancelScheduledValues(c.currentTime); ana.gain.linearRampToValueAtTime(.55, c.currentTime + 1.2);
      zamanlayici ||= setInterval(planla, 60);
    }, hava ? 600 : 0);
  }

  return { hava: h => { istenen = h; guncelle(); }, guncelle };
})();
