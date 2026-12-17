/*
 * fabrika.js — Protein Fabrikası'nın kuralları. Ekrana bir şey çizmez.
 *
 * Her siparişte bir ürün (çoğu protein) üretilip doğru yere gönderilir. Oyuncu durakları sırayla seçer:
 * örneğin salgılanacak bir protein için çekirdek → ribozom → endoplazmik retikulum → Golgi aygıtı → hücre zarı.
 * Yanlış durak süre götürür ve bir ipucu açar. Süre biterse sipariş bozulur.
 */
const Fabrika = (() => {
  const SIPARIS = 8, HATA_SURESI = 3;
  let icerik = null;

  /** secenek: { siparis: kaç sipariş } (hikâye bölümleri daha kısadır) */
  function baslat(seviye, { siparis = SIPARIS } = {}) {
    const uygun = icerik.siparisler.filter(s => s.seviye.includes(seviye));
    // Her ürün en az bir kez gelsin diye önce hepsi karıştırılır, sonra gerekirse yeniden eklenir.
    let liste = [];
    while (liste.length < siparis) liste.push(...Modlar.karistir(uygun));
    liste = liste.slice(0, siparis);
    return { seviye, liste, no: -1, puan: 0, teslim: 0, hata: 0, hatasizSiparis: 0, cevaplar: [], aktif: null };
  }

  /** Sıradaki siparişi açar. Süre, seviye arttıkça ve sipariş ilerledikçe kısalır. */
  function sonraki(f) {
    f.no++;
    if (f.no >= f.liste.length) { f.aktif = null; return null; }
    const temel = f.seviye === 'lise' ? 26 : 30;
    f.aktif = { ...f.liste[f.no], adim: 0, hata: 0, sure: Math.max(temel - 10, temel - f.no * 1.5), kalan: 0, bitti: false };
    f.aktif.kalan = f.aktif.sure;
    return f.aktif;
  }

  /** Sonuç: 'dogru' | 'teslim' (son durak) | 'yanlis' */
  function sec(f, durak) {
    const a = f.aktif, beklenen = a.yol[a.adim], dogru = durak === beklenen;
    // Hücre zarı ve sitoplazma organel olmadığı için ustalık tablosuna yazılmaz.
    if (!['zar', 'sitoplazma'].includes(beklenen)) f.cevaplar.push({ organel: beklenen, secilen: durak, dogru: dogru ? 1 : 0 });
    if (!dogru) { a.hata++; f.hata++; a.kalan = Math.max(0, a.kalan - HATA_SURESI); return 'yanlis'; }
    a.adim++;
    if (a.adim < a.yol.length) return 'dogru';
    a.bitti = true; f.teslim++;
    if (!a.hata) f.hatasizSiparis++;
    a.kazanc = Math.max(5, 20 + Math.ceil(a.kalan) - 3 * a.hata);
    f.puan += a.kazanc;
    return 'teslim';
  }

  /** dt saniye geçer; süre biterse sipariş bozulur ve true döner. */
  function ilerle(f, dt) {
    const a = f.aktif;
    if (!a || a.bitti) return false;
    a.kalan -= dt;
    if (a.kalan > 0) return false;
    a.kalan = 0; a.bitti = true; a.bozuldu = true;
    return true;
  }

  return { icerikAyarla: v => { icerik = v; }, baslat, sonraki, sec, ilerle, SIPARIS, HATA_SURESI, duraklar: () => icerik.duraklar };
})();
