/*
 * savunma.js — Virüs Savunması'nın kuralları ("base defense"). Ekrana bir şey çizmez, yalnızca hesap yapar.
 *
 * Merkezde hücre, dışarıda dalga dalga gelen virüsler vardır.
 *  - Soru bilen oyuncu ATP kazanır; ATP ile organeller hücredeki 8 yuvaya yerleştirilir.
 *  - Her organel GERÇEK görevine benzeyen bir iş yapar (örneğin mitokondri ATP üretir).
 *  - Hücrede bulunmayan bir organel seçilirse ATP boşa gider.
 *  - Her 4 doğru cevap bir özel güç kazandırır: hayvan hücresinde antikor, bitki hücresinde RNA kesme.
 *  - Kalkanlı virüslerin önce kalkanı kırılır. 10. dalgada Kral Virüs gelir: yardımcı virüs çağırır ve bir süre korunur.
 *  - Uzman zorluğunda virüsler daha dayanıklı ve hızlıdır.
 *  - Zara ulaşan virüs hücreye hasar verir. Hasar 0'a inerse oyun biter, 10 dalga atlatılırsa kazanılır.
 *
 * Konumlar hücrenin merkezine göredir (merkez 0,0). Zaman saniye, ilerleme adim() ile hesaplanır.
 */
const Savunma = (() => {
  const YUVA_SAYISI = 8, YUVA_UZAK = 98, HUCRE = 148, DOGUS = 345;
  const BASLANGIC_ATP = 70, SORU_ATP = 20, SERI_ATP = 10, SORU_HAKKI = 5, TUZAK_CEZASI = 10, SON_DALGA = 10, EN_YUKSEK = 3;

  // guc alanı her kulede farklı anlama gelir; kule yükselince 1,6 katına çıkar.
  const KULE = {
    ribozom: { bedel: 40, menzil: 155, aralik: .55, guc: 12, is: 'Protein üretir: Virüslere tek tek savunma proteini atar.' },
    golgi: { bedel: 65, menzil: 170, aralik: 1.6, guc: 21, alan: 58, is: 'Paketleyip gönderir: Salgı keseciği atar, yakındaki virüslerin hepsini etkiler.' },
    lizozom: { bedel: 55, menzil: 112, guc: 24, is: 'Sindirir: Yakına gelen virüsleri enzimleriyle parçalar.' },
    sentrozom: { bedel: 45, menzil: 140, guc: .45, is: 'İğ ipliği uzatır: Menzilindeki virüsleri yavaşlatır.' },
    mitokondri: { bedel: 50, guc: 1.1, is: 'Enerji üretir: Dalga sürerken sürekli ATP kazandırır.' },
    kloroplast: { bedel: 40, guc: .9, is: 'Işıkla besin üretir: Dalga sürerken ATP kazandırır.' },
    er: { bedel: 45, guc: .35, is: 'Taşır: Yanındaki iki organelin daha hızlı çalışmasını sağlar.' },
    koful: { bedel: 45, menzil: 110, guc: 1.3, is: 'Depolar: Dalga sürerken hücrenin dayanıklılığını yeniler.' }
  };

  const VIRUS = {
    normal: { can: 20, hiz: 26, hasar: 8, r: 15, atp: 1 },
    hizli: { can: 11, hiz: 46, hasar: 5, r: 11, atp: 1 },
    zarfli: { can: 62, hiz: 19, hasar: 14, r: 19, atp: 3 },
    kume: { can: 34, hiz: 22, hasar: 12, r: 20, atp: 2 },   // yok olunca 3 küçük virüse dağılır
    dev: { can: 270, hiz: 12, hasar: 45, r: 34, atp: 15 },
    kalkanli: { can: 30, hiz: 21, hasar: 12, r: 17, atp: 3, kalkan: 34 },   // önce protein kalkanı kırılır
    kral: { can: 650, hiz: 8.5, hasar: 30, r: 46, atp: 60 }              // son dalganın patronu
  };
  const KRAL_CAGRI = 5.5, KRAL_KORUMA = 4.5;   // kaç saniyede bir yardımcı çağırır, korunma ne kadar sürer

  // Her dalga: kaç yönden gelindiği ve virüs sayıları
  const DALGALAR = [
    { yon: 1, normal: 5 }, { yon: 1, normal: 8 }, { yon: 2, normal: 6, hizli: 5 }, { yon: 2, normal: 8, zarfli: 2 },
    { yon: 1, dev: 1, normal: 6 }, { yon: 2, kume: 4, hizli: 7 }, { yon: 3, zarfli: 5, normal: 9 },
    { yon: 3, kume: 5, hizli: 12, kalkanli: 3 }, { yon: 4, zarfli: 6, kume: 4, normal: 6, kalkanli: 4 }, { yon: 2, kral: 1, zarfli: 4, hizli: 10, kalkanli: 2 }
  ];

  // Özel güç: 4 doğru cevapla dolar, en çok 2 tane birikir. İkisi de canlıların virüslere karşı gerçekten kullandığı yollardır.
  const GUC_DOGRU = 4, GUC_EN_COK = 2, GUC_SURE = 5, GUC_YAVAS = .4, GUC_HASAR = 16;
  const OZEL_GUC = {
    hayvan: { ad: 'Antikor gönder', isim: 'Antikor gücü', is: 'Antikor, virüse yapışıp onu etkisiz hâle getiren bir savunma proteinidir. İnsanda antikorları bir tür akyuvar üretir.' },
    bitki: { ad: 'Virüs RNA\'sını kes', isim: 'RNA kesme gücü', is: 'Bitkiler antikor üretmez. Pek çok bitki virüsünün bilgisi RNA\'dadır; bitki hücresi bu RNA\'yı keserek virüsün çoğalmasını engeller.' }
  };

  let icerik = null;
  const aci = i => i * 2 * Math.PI / YUVA_SAYISI - Math.PI / 2;
  const yuvaYeri = i => ({ x: Math.cos(aci(i)) * YUVA_UZAK, y: Math.sin(aci(i)) * YUVA_UZAK });
  const uzaklik = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const kat = k => 1.6 ** (k.seviye - 1);

  /** Dalganın içeriği. 10. dalgadan sonra sonsuz mod başlar: Son dalgalar güçlenerek tekrarlanır. */
  function dalgaPlani(no) {
    const plan = DALGALAR[no <= SON_DALGA ? no - 1 : 6 + (no - SON_DALGA - 1) % 4];
    return { ...plan, guclenme: 1.115 ** (no - 1) * 1.12 ** Math.max(0, no - SON_DALGA) };
  }

  /** secenek: { uzman, dalga: kaçıncı dalgadan başlanacağı, atp, sonDalga, guc: hazır özel güç, carpan: virüslerin dayanıklılığı } (hikâye bölümleri için) */
  function baslat(hucre, seviye, { uzman = false, dalga = 0, atp = BASLANGIC_ATP, sonDalga = SON_DALGA, guc = 0, carpan = 1 } = {}) {
    const s = {
      hucre, seviye, uzman, sonDalga, carpan, zaman: 0, dalga, durum: 'hazirlik', atp,
      // Bitki hücresinde hücre çeperi vardır, bu yüzden biraz daha dayanıklıdır.
      enCokCan: hucre === 'bitki' ? 110 : 100, yuvalar: Array(YUVA_SAYISI).fill(null), virusler: [], mermiler: [],
      bekleyen: [], soruHakki: SORU_HAKKI, seri: 0, gucDolu: 0, gucHazir: guc, gucKalan: 0, cevaplar: [], yokEdilen: 0, puan: 0, olaylar: [], sonuc: null, yonler: []
    };
    s.can = s.enCokCan;
    yonSec(s);
    return s;
  }

  /** Sıradaki dalganın geleceği yönler önceden belirlenir; oyuncu buna göre hazırlanır. */
  function yonSec(s) {
    const n = dalgaPlani(s.dalga + 1).yon, ilk = Math.random() * 2 * Math.PI;
    s.yonler = Array.from({ length: n }, (_, i) => ilk + i * 2 * Math.PI / n);
  }

  function dalgaBaslat(s) {
    if (s.durum !== 'hazirlik') return;
    s.dalga++;
    s.durum = 'dalga';
    const plan = dalgaPlani(s.dalga);
    const liste = Object.keys(VIRUS).flatMap(tur => Array(plan[tur] || 0).fill(tur)).sort(() => Math.random() - .5);
    // Dev virüsler en son, Kral Virüs en en son gelir; diğerleri giderek sıklaşır.
    const sira = t => ({ dev: 1, kral: 2 })[t] || 0;
    liste.sort((a, b) => sira(a) - sira(b));
    const ara = Math.max(.55, 1.7 - s.dalga * .09);
    s.bekleyen = liste.map((tur, i) => ({ tur, an: s.zaman + .6 + i * ara, yon: s.yonler[i % s.yonler.length] + (Math.random() - .5) * .6 }));
  }

  function virusEkle(s, tur, x, y, kat_ = 1) {
    const v = VIRUS[tur], g = dalgaPlani(s.dalga).guclenme * kat_ * (s.uzman ? 1.22 : 1) * (s.carpan || 1), can = v.can * g;
    const yeni = { tur, x, y, can, tamCan: can, hiz: v.hiz * (s.uzman ? 1.08 : 1), r: v.r, faz: Math.random() * 6, vurus: 0, yavas: 1 };
    if (v.kalkan) yeni.kalkan = yeni.tamKalkan = v.kalkan * g;
    if (tur === 'kral') Object.assign(yeni, { cagri: KRAL_CAGRI, koruma: 0, korundu: false });
    s.virusler.push(yeni);
  }

  /** Zarın merkeze uzaklığı: hayvan hücresi yuvarlak, bitki hücresi köşelidir. */
  const iceride = (s, v) => (s.hucre === 'bitki' ? Math.max(Math.abs(v.x), Math.abs(v.y)) : Math.hypot(v.x, v.y)) < HUCRE + v.r * .6;

  /** Endoplazmik retikulum komşu yuvalardaki organelleri hızlandırır. */
  function hizlanma(s, i) {
    return [-1, 1].reduce((t, d) => {
      const k = s.yuvalar[(i + d + YUVA_SAYISI) % YUVA_SAYISI];
      return t + (k?.tur === 'er' ? KULE.er.guc * kat(k) : 0);
    }, 1);
  }

  function hasarVer(s, v, miktar) {
    if (v.can <= 0) return;
    if (v.koruma > 0) miktar *= .3;
    if (v.kalkan > 0) { v.kalkan -= miktar; v.vurus = .12; if (v.kalkan > 0) return; miktar = -v.kalkan; v.kalkan = 0; s.olaylar.push({ tur: 'kalkan-kirildi', x: v.x, y: v.y }); }
    v.can -= miktar;
    v.vurus = .12;
    if (v.can > 0) return;
    s.yokEdilen++;
    s.atp += VIRUS[v.tur].atp;
    s.puan += VIRUS[v.tur].atp * 2;
    s.olaylar.push({ tur: 'yok', x: v.x, y: v.y, virus: v.tur });
    if (v.tur === 'kral') s.kralYenildi = true;
    if (v.tur === 'kume') [0, 2.1, 4.2].forEach(a => virusEkle(s, 'hizli', v.x + Math.cos(a) * 22, v.y + Math.sin(a) * 22, .7));
  }

  /** Oyunu dt saniye ilerletir. Olan biten (patlama, hasar…) s.olaylar listesine yazılır; ekran bunları gösterir. */
  function adim(s, dt) {
    s.olaylar = [];
    if (s.durum !== 'dalga') return;
    s.zaman += dt;

    while (s.bekleyen.length && s.bekleyen[0].an <= s.zaman) {
      const b = s.bekleyen.shift();
      virusEkle(s, b.tur, Math.cos(b.yon) * DOGUS, Math.sin(b.yon) * DOGUS);
    }

    s.gucKalan = Math.max(0, s.gucKalan - dt);
    s.virusler.forEach(v => { v.yavas = s.gucKalan ? GUC_YAVAS : 1; v.vurus = Math.max(0, v.vurus - dt); });
    // Kral Virüs: belli aralıklarla yardımcı çağırır, canı yarıya inince bir süre korunur.
    s.virusler.filter(v => v.tur === 'kral' && v.can > 0).forEach(v => {
      v.koruma = Math.max(0, v.koruma - dt);
      if ((v.cagri -= dt) <= 0) {
        v.cagri = KRAL_CAGRI;
        [0, 2.1, 4.2].forEach(a => virusEkle(s, 'hizli', v.x + Math.cos(a + s.zaman) * 52, v.y + Math.sin(a + s.zaman) * 52, .9));
        s.olaylar.push({ tur: 'kral-cagri', x: v.x, y: v.y });
      }
      if (!v.korundu && v.can < v.tamCan / 2) {
        v.korundu = true; v.koruma = KRAL_KORUMA;
        [-.5, .5].forEach(a => virusEkle(s, 'kalkanli', v.x + Math.cos(a) * 60, v.y + Math.sin(a) * 60));
        s.olaylar.push({ tur: 'kral-koruma', x: v.x, y: v.y });
      }
    });
    s.yuvalar.forEach((k, i) => {
      if (!k) return;
      const ozellik = KULE[k.tur], yer = yuvaYeri(i), guc = ozellik.guc * kat(k), hiz = hizlanma(s, i);
      const yakindakiler = ozellik.menzil ? s.virusler.filter(v => v.can > 0 && uzaklik(v, yer) < ozellik.menzil + v.r) : [];
      k.calisiyor = yakindakiler.length > 0 || !ozellik.menzil;
      if (k.tur === 'mitokondri' || k.tur === 'kloroplast') s.atp += guc * hiz * dt;
      else if (k.tur === 'koful') {
        s.can = Math.min(s.enCokCan, s.can + guc * hiz * dt);
        // Bitki hücresinde lizozom yoktur, parçalama işini koful üstlenir.
        if (s.hucre === 'bitki') yakindakiler.forEach(v => hasarVer(s, v, 4 * kat(k) * hiz * dt));
      } else if (k.tur === 'lizozom') yakindakiler.forEach(v => hasarVer(s, v, guc * hiz * dt));
      else if (k.tur === 'sentrozom') yakindakiler.forEach(v => { v.yavas = Math.min(v.yavas, 1 - Math.min(.75, ozellik.guc + .13 * (k.seviye - 1))); });
      else if (k.tur === 'ribozom' || k.tur === 'golgi') {
        k.bekle = (k.bekle || 0) - dt * hiz;
        if (k.bekle > 0 || !yakindakiler.length) return;
        k.bekle = ozellik.aralik;
        const hedef = yakindakiler.reduce((a, b) => Math.hypot(a.x, a.y) < Math.hypot(b.x, b.y) ? a : b);   // zara en yakın virüs
        s.mermiler.push({ tur: k.tur, x: yer.x, y: yer.y, hedef, guc });
        s.olaylar.push({ tur: 'ates', ...yer });
      }
    });

    s.mermiler = s.mermiler.filter(m => {
      const d = uzaklik(m, m.hedef), yol = (m.tur === 'ribozom' ? 420 : 260) * dt;
      if (d <= yol + 4) {
        if (m.tur === 'golgi') {
          s.virusler.forEach(v => { if (uzaklik(v, m.hedef) < KULE.golgi.alan + v.r) hasarVer(s, v, m.guc); });
          s.olaylar.push({ tur: 'salgi', x: m.hedef.x, y: m.hedef.y });
        } else hasarVer(s, m.hedef, m.guc);
        return false;
      }
      m.x += (m.hedef.x - m.x) / d * yol;
      m.y += (m.hedef.y - m.y) / d * yol;
      return m.hedef.can > 0 || m.tur === 'golgi';
    });

    s.virusler.forEach(v => {
      if (v.can <= 0) return;
      // Kral Virüs zara yapışır ve yok edilene kadar belli aralıklarla hasar verir.
      if (v.yapisti) {
        if ((v.isir -= dt) <= 0) { v.isir = 1.6; s.can -= VIRUS.kral.hasar * .2; s.olaylar.push({ tur: 'hasar', x: v.x, y: v.y }); }
        return;
      }
      const d = Math.hypot(v.x, v.y), yol = v.hiz * v.yavas * dt;
      // Dosdoğru değil, hafifçe salınarak yaklaşırlar.
      const sal = Math.sin(s.zaman * 2 + v.faz) * .35;
      v.x -= (v.x / d * Math.cos(sal) - v.y / d * Math.sin(sal)) * yol;
      v.y -= (v.y / d * Math.cos(sal) + v.x / d * Math.sin(sal)) * yol;
      if (iceride(s, v) && v.tur === 'kral') {
        v.yapisti = true; v.isir = 1.6; s.can -= VIRUS.kral.hasar;
        s.olaylar.push({ tur: 'hasar', x: v.x, y: v.y });
      } else if (iceride(s, v)) {
        v.can = 0;
        s.can -= VIRUS[v.tur].hasar;
        s.olaylar.push({ tur: 'hasar', x: v.x, y: v.y });
      }
    });
    s.virusler = s.virusler.filter(v => v.can > 0);

    if (s.can <= 0) { s.can = 0; s.durum = 'bitti'; s.sonuc = 'kaybetti'; return; }
    if (!s.bekleyen.length && !s.virusler.length) dalgaBitti(s);
  }

  function dalgaBitti(s) {
    s.mermiler = [];
    s.gucKalan = 0;
    s.puan += 10 * s.dalga;
    s.soruHakki = SORU_HAKKI;
    s.durum = 'hazirlik';
    yonSec(s);
    s.olaylar.push({ tur: 'dalga-bitti' });
    if (s.dalga === s.sonDalga) s.olaylar.push({ tur: 'kazandi' });
  }

  /* ---------- Sorular ve organel yerleştirme ---------- */

  function soruCevapla(s, soru, secilen) {
    const dogru = secilen === soru.dogru;
    let kazanilan = 0;
    s.soruHakki--;
    if (dogru) {
      s.seri++;
      kazanilan = SORU_ATP + (s.seri % 3 === 0 ? SERI_ATP : 0);
      s.atp += kazanilan;
      s.puan += 5;
      if (s.gucHazir < GUC_EN_COK && ++s.gucDolu === GUC_DOGRU) { s.gucDolu = 0; s.gucHazir++; }
    } else s.seri = 0;
    s.cevaplar.push({ organel: soru.organel, secilen, dogru: dogru ? 1 : 0 });
    return { dogru, kazanilan };
  }

  /** Özel güç: görünen bütün virüslere hasar verir ve onları 5 saniye yavaşlatır. */
  function gucKullan(s) {
    if (!s.gucHazir || s.durum !== 'dalga' || s.gucKalan) return false;
    s.gucHazir--;
    s.gucKalan = GUC_SURE;
    s.virusler.slice().forEach(v => hasarVer(s, v, GUC_HASAR * dalgaPlani(s.dalga).guclenme));
    return true;
  }

  const uygunMu = (s, tur) => icerik.organeller.find(o => o.id === tur)[s.hucre];
  const yukseltBedeli = k => Math.round(KULE[k.tur].bedel * .9 * k.seviye / 5) * 5;

  /** Sonuç: 'kuruldu' | 'pahali' | 'tuzak' (organel bu hücrede bulunmaz) */
  function kur(s, yuva, tur) {
    if (!uygunMu(s, tur)) { s.atp = Math.max(0, s.atp - TUZAK_CEZASI); return 'tuzak'; }
    if (s.atp < KULE[tur].bedel) return 'pahali';
    s.atp -= KULE[tur].bedel;
    s.yuvalar[yuva] = { tur, seviye: 1, odenen: KULE[tur].bedel };
    return 'kuruldu';
  }

  function yukselt(s, yuva) {
    const k = s.yuvalar[yuva], b = yukseltBedeli(k);
    if (k.seviye >= EN_YUKSEK || s.atp < b) return false;
    s.atp -= b; k.odenen += b; k.seviye++;
    return true;
  }

  /** Organel sökülür, harcanan ATP'nin yarısı geri gelir. */
  const iade = k => Math.floor(k.odenen / 2);
  function sok(s, yuva) { s.atp += iade(s.yuvalar[yuva]); s.yuvalar[yuva] = null; }

  /** Atlatılan dalga sayısı (yarım kalan dalga sayılmaz). */
  const atlatilan = s => s.durum === 'hazirlik' ? s.dalga : s.dalga - 1;

  return {
    icerikAyarla: v => { icerik = v; }, baslat, dalgaBaslat, adim, soruCevapla, gucKullan, kur, yukselt, sok, iade, yukseltBedeli, uygunMu, yuvaYeri, dalgaPlani, atlatilan,
    OZEL_GUC, GUC_DOGRU, GUC_EN_COK, KULE, VIRUS, YUVA_SAYISI, HUCRE, DOGUS, SON_DALGA, EN_YUKSEK, SORU_HAKKI, SORU_ATP, TUZAK_CEZASI
  };
})();
