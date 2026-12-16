/*
 * ses.js — Ses efektleri. Hazır ses dosyası yoktur; sesler tarayıcıda notalarla üretilir.
 * Üst çubuktaki hoparlör düğmesiyle kapatılır, seçim bu cihazda hatırlanır.
 */
const Ses = (() => {
  let baglam = null;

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
    saat: [[1000, 0, .04, 'sine', .1]]
  };
  const sonCalma = {};

  function cal(ad) {
    if (!Depo.ayar().ses) return;
    const simdi = performance.now();
    if (simdi - (sonCalma[ad] || 0) < 45) return;   // aynı ses üst üste binip rahatsız etmesin
    sonCalma[ad] = simdi;
    try {
      baglam ||= new (window.AudioContext || window.webkitAudioContext)();
      if (baglam.state === 'suspended') baglam.resume();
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

  return { cal };
})();
