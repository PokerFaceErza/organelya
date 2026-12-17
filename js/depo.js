/*
 * depo.js — Kayıtlar. Her şey yalnızca bu cihazın tarayıcısında tutulur, internete gönderilmez.
 * İsim, okul gibi kişisel bilgiler kaydedilmez; oyuncu rastgele bir kodla temsil edilir.
 */
const Depo = (() => {
  const ANAHTAR = 'organelya-v1';
  let veri;

  const yeniKod = () => 'ORG-' + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, 'X');
  const SURUM = '3.0';   // ölçüm sonuçlarında hangi sürümün oynandığı yazılır
  // ustalik: organel -> { d, y, son }, rekor: mod -> en iyi skor, gun: Günün Görevi serisi, savunma: yarım kalan Virüs Savunması
  const bosProfil = () => ({ kod: yeniKod(), puan: 0, rozetler: [], tamamlanan: [], ustalik: {}, rekor: {}, gun: { son: '', seri: 0, sonuc: [] }, savunma: null, hikaye: {}, ziyaret: [] });

  try { veri = JSON.parse(localStorage.getItem(ANAHTAR)); } catch { veri = null; }
  if (!veri) veri = { profil: bosProfil(), oyunlar: [] };
  // Önceki sürümün kayıtlarıyla uyum: eksik alanlar boş değerle tamamlanır.
  veri = { olcumler: [], denemeler: [], ...veri };
  veri.ayar = { ses: true, muzik: true, seviye: 'ortaokul', sito: {}, dil: 'tr', ...veri.ayar };
  veri.profil = { ...bosProfil(), ...veri.profil };

  function yaz() {
    // Gizli sekmede depolama kapalı olabilir; oyun yine de çalışmalı.
    try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); } catch { /* kayıt tutulamadı */ }
  }

  /** Sadece biten oyunlar kaydedilir; yarıda bırakan oyuncunun verisi tutulmaz. */
  function oyunKaydet(oyun, olcumId = '') {
    veri.oyunlar.push({
      olcum: olcumId,
      id: oyun.id, kod: veri.profil.kod, tarih: oyun.tarih, mod: oyun.mod, seviye: oyun.seviye,
      sureSn: oyun.sureSn,
      oyuncular: oyun.oyuncular.map(o => ({
        hucre: o.hucre, puan: o.puan, dogru: o.dogru, yanlis: o.yanlis, yuzde: Oyun.yuzde(o), bitti: o.bitti ? 1 : 0
      })),
      cevaplar: oyun.cevaplar
    });
    // İki kişilik oyunda hangi cevabın kime ait olduğu profilden bilinemez; ustalık yalnızca tek kişilikte işlenir.
    if (oyun.mod === 'tek') oyun.cevaplar.forEach(c => ustalikIsle(c.organel, c.dogru));
    yaz();
  }

  /** Organel koleksiyonu ve tekrar önerileri için son 6 cevabı hatırlar. */
  function ustalikIsle(organel, dogru) {
    const u = veri.profil.ustalik[organel] ||= { d: 0, y: 0, son: [] };
    dogru ? u.d++ : u.y++;
    u.son = [...u.son, dogru ? 1 : 0].slice(-6);
  }

  /** Kısa modlar (Virüs Savunması, Hasta Hücre, Zamana Karşı, Günün Görevi, Tekrar) bitince çağrılır. */
  function denemeKaydet({ mod, seviye, skor, puan, cevaplar, rozetler = [] }) {
    veri.denemeler.push({ kod: veri.profil.kod, tarih: new Date().toISOString(), mod, seviye, skor, cevaplar });
    cevaplar.forEach(c => ustalikIsle(c.organel, c.dogru));
    const p = veri.profil, anahtar = `${mod}-${seviye}`, eski = p.rekor[anahtar] || 0;
    p.rekor[anahtar] = Math.max(eski, skor);
    if (cevaplar.length && Oyun.hepsiAcik(p.ustalik)) rozetler = [...rozetler, 'koleksiyon'];
    const yeniRozet = profilGuncelle(puan, null, rozetler);
    return { yeniRozet, rekorMu: skor > eski && eski > 0, rekor: p.rekor[anahtar] };
  }

  /** Yarım kalan savunma oyunu; oyun bitince null verilerek silinir. */
  function savunmaSakla(durum) {
    veri.profil.savunma = durum && JSON.parse(JSON.stringify(durum));
    yaz();
  }

  function gunKaydet(tarih, sonuc) {
    const g = veri.profil.gun;
    g.seri = g.son === Modlar.dun(tarih) ? g.seri + 1 : 1;
    g.son = tarih; g.sonuc = sonuc;
    yaz();
    return g.seri;
  }

  /** Ölçümü, içindeki iki oyunla birlikte tek seferde kaydeder. */
  function olcumKaydet(o) {
    const kod = veri.profil.kod;
    veri.olcumler.push({
      id: o.id, kod, tarih: o.tarih, seviye: o.seviye, surum: SURUM,
      // Daha önce oynamış oyuncunun ön testi "ilk bilgi" sayılmaz; analizde ayırabilmek için kaydedilir.
      oncekiOyun: [...veri.oyunlar, ...veri.denemeler].filter(x => x.kod === kod).length,
      oncekiOlcum: veri.olcumler.filter(x => x.kod === kod).length,
      on: o.on.cevaplar, onSure: o.on.sureSn, son: o.son.cevaplar, sonSure: o.son.sureSn,
      oyunYuzde: o.oyunlar.map(x => Oyun.yuzde(x.oyuncular[0])), anket: o.anket
    });
    o.oyunlar.forEach(x => oyunKaydet(x, o.id));
    yaz();
  }

  /** Puanı ekler, rozetleri kaydeder ve yalnızca YENİ kazanılan rozetleri döndürür. */
  function profilGuncelle(puan, hucre, rozetler) {
    const p = veri.profil;
    const yeni = rozetler.filter(r => !p.rozetler.includes(r));
    p.puan += puan;
    p.rozetler.push(...yeni);
    if (hucre && !p.tamamlanan.includes(hucre)) p.tamamlanan.push(hucre);
    yaz();
    return yeni;
  }

  // Türkçe Excel noktalı virgül bekler ve ondalık ayırıcısı virgüldür.
  const csv = satirlar => '﻿' + satirlar.map(s => s.join(';')).join('\r\n');

  function cevapCsv() {
    const s = [['oyun_id', 'oyuncu_kodu', 'tarih', 'mod', 'seviye', 'oyuncu_no', 'hucre', 'sira', 'organel', 'kart_no',
      'secilen', 'karar', 'dogru', 'hata_turu', 'tekrar_sorusu', 'ipucu', 'sure_sn', 'olcum_id']];
    veri.oyunlar.forEach(o => o.cevaplar.forEach((c, i) => s.push([o.id, o.kod, o.tarih, o.mod, o.seviye, c.oyuncu, c.hucre,
      i + 1, c.organel, c.kart, c.secilen, c.karar, c.dogru, c.hata, c.tekrar, c.ipucu, String(c.sure).replace('.', ','), o.olcum || ''])));
    return csv(s);
  }

  function oyunCsv() {
    const s = [['oyun_id', 'oyuncu_kodu', 'tarih', 'mod', 'seviye', 'oyuncu_no', 'hucre', 'puan', 'dogru', 'yanlis',
      'basari_yuzdesi', 'tamamladi', 'sure_sn', 'olcum_id']];
    veri.oyunlar.forEach(o => o.oyuncular.forEach((p, i) => s.push([o.id, o.kod, o.tarih, o.mod, o.seviye, i + 1, p.hucre,
      p.puan, p.dogru, p.yanlis, p.yuzde, p.bitti, o.sureSn, o.olcum || ''])));
    return csv(s);
  }

  /** Her satır bir ölçüm: ön test, son test, aradaki fark, oyun başarısı ve anket (1-5, boş = cevaplanmadı). */
  function olcumCsv() {
    const s = [['olcum_id', 'oyuncu_kodu', 'tarih', 'seviye', 'onceki_oyun', 'onceki_olcum', 'soru_sayisi', 'on_test_dogru',
      'son_test_dogru', 'fark', 'on_gorev', 'son_gorev', 'on_hucre_farki', 'son_hucre_farki', 'on_sure_sn', 'son_sure_sn',
      'bitki_oyun_yuzdesi', 'hayvan_oyun_yuzdesi', ...Olcum.anket().maddeler.map((_, i) => `anket_${i + 1}`), 'oyun_surumu']];
    const d = (c, konu) => Olcum.puan(c, konu).dogru;
    veri.olcumler.forEach(o => s.push([o.id, o.kod, o.tarih, o.seviye, o.oncekiOyun, o.oncekiOlcum, o.on.length, d(o.on), d(o.son),
      d(o.son) - d(o.on), d(o.on, 'gorev'), d(o.son, 'gorev'), d(o.on, 'hucre_farki'), d(o.son, 'hucre_farki'), o.onSure, o.sonSure,
      ...o.oyunYuzde, ...o.anket.map(x => x ?? ''), o.surum || '1.1']));
    return csv(s);
  }

  /** Her satır bir test cevabı: hangi sorunun zor olduğunu görmek için. */
  function testCsv() {
    const s = [['olcum_id', 'oyuncu_kodu', 'seviye', 'test', 'sira', 'soru_id', 'konu', 'organel', 'verilen_cevap', 'dogru']];
    veri.olcumler.forEach(o => ['on', 'son'].forEach(t => o[t].forEach((c, i) =>
      s.push([o.id, o.kod, o.seviye, t, i + 1, c.soru, c.konu, c.organel, c.verilen, c.dogru]))));
    return csv(s);
  }

  /** Her satır, kısa modlarda verilmiş bir cevap. */
  function denemeCsv() {
    const s = [['oyuncu_kodu', 'tarih', 'mod', 'seviye', 'skor', 'sira', 'organel', 'secilen', 'dogru']];
    veri.denemeler.forEach(o => o.cevaplar.forEach((c, i) => s.push([o.kod, o.tarih, o.mod, o.seviye, o.skor, i + 1, c.organel, c.secilen, c.dogru])));
    return csv(s);
  }

  return {
    ayar: () => veri.ayar, ayarla: a => { Object.assign(veri.ayar, a); yaz(); }, denemeler: () => veri.denemeler,
    denemeKaydet, savunmaSakla, gunKaydet, denemeCsv,
    profil: () => veri.profil, oyunlar: () => veri.oyunlar, olcumler: () => veri.olcumler,
    oyunKaydet, olcumKaydet, profilGuncelle, cevapCsv, oyunCsv, olcumCsv, testCsv,
    yeniOyuncu: () => { veri.profil = bosProfil(); yaz(); },
    kayitlariSil: () => { veri.oyunlar = []; veri.olcumler = []; veri.denemeler = []; yaz(); }
  };
})();
