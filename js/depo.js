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

  function yaz() {
    // Gizli sekmede depolama kapalı olabilir; oyun yine de çalışmalı.
    try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); } catch { /* kayıt tutulamadı */ }
  }

  /** Sadece biten oyunlar kaydedilir; yarıda bırakan oyuncunun verisi tutulmaz. */
  function oyunKaydet(oyun) {
    veri.oyunlar.push({
      id: oyun.id, kod: veri.profil.kod, tarih: oyun.tarih, mod: oyun.mod, seviye: oyun.seviye,
      sureSn: Math.round((Date.now() - new Date(oyun.tarih)) / 1000),
      oyuncular: oyun.oyuncular.map(o => ({
        hucre: o.hucre, puan: o.puan, dogru: o.dogru, yanlis: o.yanlis, yuzde: Oyun.yuzde(o), bitti: o.bitti ? 1 : 0
      })),
      cevaplar: oyun.cevaplar
    });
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
      'secilen', 'karar', 'dogru', 'hata_turu', 'tekrar_sorusu', 'ipucu', 'sure_sn']];
    veri.oyunlar.forEach(o => o.cevaplar.forEach((c, i) => s.push([o.id, o.kod, o.tarih, o.mod, o.seviye, c.oyuncu, c.hucre,
      i + 1, c.organel, c.kart, c.secilen, c.karar, c.dogru, c.hata, c.tekrar, c.ipucu, String(c.sure).replace('.', ',')])));
    return csv(s);
  }

  function oyunCsv() {
    const s = [['oyun_id', 'oyuncu_kodu', 'tarih', 'mod', 'seviye', 'oyuncu_no', 'hucre', 'puan', 'dogru', 'yanlis',
      'basari_yuzdesi', 'tamamladi', 'sure_sn']];
    veri.oyunlar.forEach(o => o.oyuncular.forEach((p, i) => s.push([o.id, o.kod, o.tarih, o.mod, o.seviye, i + 1, p.hucre,
      p.puan, p.dogru, p.yanlis, p.yuzde, p.bitti, o.sureSn])));
    return csv(s);
  }

  return {
    profil: () => veri.profil, oyunlar: () => veri.oyunlar, oyunKaydet, profilGuncelle, cevapCsv, oyunCsv,
    yeniOyuncu: () => { veri.profil = bosProfil(); yaz(); },
    kayitlariSil: () => { veri.oyunlar = []; yaz(); }
  };
})();
