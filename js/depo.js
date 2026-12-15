/*
 * depo.js — Kayıtlar. Her şey yalnızca bu cihazın tarayıcısında tutulur, internete gönderilmez.
 * İsim, okul gibi kişisel bilgiler kaydedilmez; oyuncu rastgele bir kodla temsil edilir.
 */
const Depo = (() => {
  const ANAHTAR = 'organelya-v1';
  let veri;

  const yeniKod = () => 'ORG-' + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, 'X');
  const bosProfil = () => ({ kod: yeniKod(), puan: 0, rozetler: [], tamamlanan: [] });

  try { veri = JSON.parse(localStorage.getItem(ANAHTAR)); } catch { veri = null; }
  if (!veri) veri = { profil: bosProfil(), oyunlar: [] };
  if (!veri.olcumler) veri.olcumler = [];   // önceki sürümün kayıtlarıyla uyum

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
    yaz();
  }

  /** Ölçümü, içindeki iki oyunla birlikte tek seferde kaydeder. */
  function olcumKaydet(o) {
    const kod = veri.profil.kod;
    veri.olcumler.push({
      id: o.id, kod, tarih: o.tarih, seviye: o.seviye,
      // Daha önce oynamış oyuncunun ön testi "ilk bilgi" sayılmaz; analizde ayırabilmek için kaydedilir.
      oncekiOyun: veri.oyunlar.filter(x => x.kod === kod).length,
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
    if (!p.tamamlanan.includes(hucre)) p.tamamlanan.push(hucre);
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
      'bitki_oyun_yuzdesi', 'hayvan_oyun_yuzdesi', ...Olcum.anket().maddeler.map((_, i) => `anket_${i + 1}`)]];
    const d = (c, konu) => Olcum.puan(c, konu).dogru;
    veri.olcumler.forEach(o => s.push([o.id, o.kod, o.tarih, o.seviye, o.oncekiOyun, o.oncekiOlcum, o.on.length, d(o.on), d(o.son),
      d(o.son) - d(o.on), d(o.on, 'gorev'), d(o.son, 'gorev'), d(o.on, 'hucre_farki'), d(o.son, 'hucre_farki'), o.onSure, o.sonSure,
      ...o.oyunYuzde, ...o.anket.map(x => x ?? '')]));
    return csv(s);
  }

  /** Her satır bir test cevabı: hangi sorunun zor olduğunu görmek için. */
  function testCsv() {
    const s = [['olcum_id', 'oyuncu_kodu', 'seviye', 'test', 'sira', 'soru_id', 'konu', 'organel', 'verilen_cevap', 'dogru']];
    veri.olcumler.forEach(o => ['on', 'son'].forEach(t => o[t].forEach((c, i) =>
      s.push([o.id, o.kod, o.seviye, t, i + 1, c.soru, c.konu, c.organel, c.verilen, c.dogru]))));
    return csv(s);
  }

  return {
    profil: () => veri.profil, oyunlar: () => veri.oyunlar, olcumler: () => veri.olcumler,
    oyunKaydet, olcumKaydet, profilGuncelle, cevapCsv, oyunCsv, olcumCsv, testCsv,
    yeniOyuncu: () => { veri.profil = bosProfil(); yaz(); },
    kayitlariSil: () => { veri.oyunlar = []; veri.olcumler = []; yaz(); }
  };
})();
