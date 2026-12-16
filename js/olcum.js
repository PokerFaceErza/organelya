/*
 * olcum.js — Ölçüm modu: ön test → bitki hücresi → hayvan hücresi → son test → anket.
 *
 * Ön testte ve son testte AYNI sorular, farklı sırayla sorulur; böylece iki sonuç karşılaştırılabilir.
 * Test sırasında doğru cevaplar gösterilmez. Yarıda bırakılan ölçüm hiç kaydedilmez.
 */
const Olcum = (() => {
  let icerik = null;

  function karistir(dizi) {
    const d = [...dizi];
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  }

  /** Yeni ölçüm oturumu. Herkes aynı sırayla iki hücreyi de kurar. */
  const baslat = seviye => ({
    id: 'T' + Date.now().toString(36).toUpperCase(), tarih: new Date().toISOString(), seviye,
    hucreler: ['bitki', 'hayvan'], oyunlar: [], on: null, son: null, anket: [], yeniRozet: []
  });

  /** Soruları ve şıkları karıştırır. "Bilmiyorum" hep sondadır; tahmini azaltmak için eklendi. */
  const testHazirla = seviye => ({
    baslangic: Date.now(), cevaplar: [],
    sorular: karistir(icerik.sorular[seviye]).map(s => ({ ...s, siklar: [...karistir([s.dogru, ...s.yanlis]), 'Bilmiyorum'] }))
  });

  function testCevapla(test, verilen) {
    const s = test.sorular[test.cevaplar.length];
    test.cevaplar.push({ soru: s.id, konu: s.konu, organel: s.organel, verilen, dogru: verilen === s.dogru ? 1 : 0 });
    if (test.cevaplar.length === test.sorular.length) test.sureSn = Math.round((Date.now() - test.baslangic) / 1000);
  }

  /** konu verilmezse bütün sorular; 'gorev' veya 'hucre_farki' verilirse yalnızca o bölüm. */
  function puan(cevaplar, konu) {
    const c = konu ? cevaplar.filter(x => x.konu === konu) : cevaplar;
    const dogru = c.filter(x => x.dogru).length;
    return { dogru, toplam: c.length, yuzde: c.length ? Math.round(100 * dogru / c.length) : 0 };
  }

  return { icerikAyarla: v => { icerik = v; }, anket: () => icerik.anket, sorular: seviye => icerik.sorular[seviye], baslat, testHazirla, testCevapla, puan };
})();
