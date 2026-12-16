/*
 * oyun.js — Oyunun kuralları. Ekranla ilgili hiçbir şey içermez, sadece hesap yapar.
 *
 * Özet:
 *  - Her oyuncunun 9 görev kartı (her organel için bir tane) ve 2 olay kartı olan bir destesi vardır.
 *  - Oyuncu karttaki görevin hangi organele ait olduğunu VE o organelin kendi hücresinde
 *    bulunup bulunmadığını bilmelidir.
 *  - Yanlış bilinen kart desteden çıkmaz; farklı bir ipucuyla destenin sonuna döner.
 *  - Deste bitince hücre tamamlanmış olur.
 *  - Hücrenin 3 canı vardır: Yanlış cevap 1 can götürür, art arda 3 doğru 1 can getirir.
 *    Can biterse hücre zayıflar, puan düşer ve canlar yenilenir; oyun bitmez.
 */
const Oyun = (() => {
  const PUAN_DOGRU = 10;      // her doğru cevap
  const PUAN_SERI = 5;        // art arda her 3 doğruda ek puan
  const PUAN_GUNES = 5;       // "Güneş Açtı" olay kartı
  const IPUCU_BEDELI = 3;     // ipucu kullanılan kartta düşülen puan
  const OLAY_SAYISI = 2;      // oyuncu başına olay kartı
  const CAN = 3;              // hücrenin canı
  const ZAYIFLAMA = 10;       // can bitince düşen puan

  let icerik = null;
  const rastgele = n => Math.floor(Math.random() * n);

  /** Fisher-Yates karıştırma: her sıralama eşit olasılıklıdır. */
  function karistir(dizi) {
    const d = [...dizi];
    for (let i = d.length - 1; i > 0; i--) {
      const j = rastgele(i + 1);
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  }

  const organel = id => icerik.organeller.find(o => o.id === id);
  const hucredeVar = (id, hucre) => organel(id)[hucre];

  /** Bir organel için görev kartı hazırlar. oncekiNo verilirse farklı bir metin seçilir. */
  function gorevKarti(id, seviye, oncekiNo = -1) {
    const metinler = organel(id).gorevler[seviye];
    let no = rastgele(metinler.length);
    if (no === oncekiNo) no = (no + 1) % metinler.length;
    return { tur: 'gorev', organel: id, no, metin: metinler[no] };
  }

  function oyuncuOlustur(ad, hucre, seviye) {
    const deste = karistir(icerik.organeller.map(o => gorevKarti(o.id, seviye)));
    // Olay kartları: biri destenin başlarına, biri ortasına karıştırılır.
    karistir(icerik.olaylar).slice(0, OLAY_SAYISI).forEach((olay, i) => {
      deste.splice(2 + i * 4 + rastgele(2), 0, { tur: 'olay', id: olay.id });
    });
    return {
      ad, hucre, deste, yerlesen: [], taninan: [], puan: 0, dogru: 0, yanlis: 0,
      seri: 0, enIyiSeri: 0, carpan: 1, hatalar: {}, duzeltilen: [], sorulan: [], can: CAN, bitti: false
    };
  }

  /** ayar: { mod: 'tek' | 'iki', seviye: 'ortaokul' | 'lise', hucre: 'bitki' | 'hayvan' | 'surpriz' } */
  function baslat(ayar) {
    const tipler = karistir(['bitki', 'hayvan']);
    const ilk = ayar.mod === 'tek' && ayar.hucre !== 'surpriz' ? ayar.hucre : tipler[0];
    const oyuncular = [oyuncuOlustur(ayar.mod === 'iki' ? '1. Oyuncu' : 'Oyuncu', ilk, ayar.seviye)];
    if (ayar.mod === 'iki') oyuncular.push(oyuncuOlustur('2. Oyuncu', tipler[1], ayar.seviye));
    return {
      id: 'O' + Date.now().toString(36).toUpperCase(), tarih: new Date().toISOString(),
      mod: ayar.mod, seviye: ayar.seviye, oyuncular, sira: 0, ekstra: 0, bitti: false,
      kart: null, secenekler: [], ipucuAcik: false, kartZamani: 0, cevaplar: []
    };
  }

  const aktif = oyun => oyun.oyuncular[oyun.sira];

  /** Sıradaki oyuncunun destesinden kart çeker. */
  function kartCek(oyun) {
    const kart = aktif(oyun).deste.shift();
    oyun.kart = kart;
    oyun.ipucuAcik = false;
    oyun.kartZamani = Date.now();
    if (kart.tur === 'gorev') {
      // Lise seviyesinde havuzda 9 organelin hepsi, ortaokulda doğru cevapla birlikte 4 organel bulunur.
      const tumu = icerik.organeller.map(o => o.id);
      oyun.secenekler = oyun.seviye === 'lise'
        ? tumu
        : karistir([kart.organel, ...karistir(tumu.filter(id => id !== kart.organel)).slice(0, 3)]);
    }
    return kart;
  }

  /** Olay kartının etkisini uygular; ekranda gösterilecek metni ve sıranın geçip geçmediğini döndürür. */
  function olayUygula(oyun) {
    const o = aktif(oyun);
    const olay = icerik.olaylar.find(x => x.id === oyun.kart.id);
    const iyiMetin = olay[oyun.mod];
    let sonuc = iyiMetin, siraGecer = false;
    if (olay.id === 'oksijen') {
      if (oyun.mod === 'tek') o.carpan = 0.5; else siraGecer = true;
    } else if (olay.id === 'protein') {
      if (!o.yerlesen.includes('ribozom')) sonuc = olay.yok;
      else if (oyun.mod === 'tek') o.carpan = 2;
      else oyun.ekstra += 1;
    } else if (olay.id === 'gunes') {
      if (o.hucre === 'bitki') o.puan += PUAN_GUNES; else sonuc = olay.yok;
    } else if (olay.id === 'virus' && !o.yerlesen.includes('cekirdek')) {
      if (o.yerlesen.length === 0) sonuc = `${olay.yok} ${olay.bos}`;
      else {
        // Rastgele bir organel kaybedilir ve kartı desteye geri döner.
        const kayip = o.yerlesen.splice(rastgele(o.yerlesen.length), 1)[0];
        o.deste.push(gorevKarti(kayip, oyun.seviye));
        sonuc = `${olay.yok} ${organel(kayip).ad} kaybedildi; kartı desteye geri döndü.`;
      }
    }
    return { olay, sonuc, siraGecer };
  }

  /**
   * Cevabı değerlendirir.
   * secilen: seçilen organel, yerlestir: true = "Hücreme yerleştir", false = "Hücremde bulunmaz"
   */
  function cevapla(oyun, secilen, yerlestir) {
    const o = aktif(oyun);
    const { organel: dogruId, no } = oyun.kart;
    const var_ = hucredeVar(dogruId, o.hucre);
    const organelDogru = secilen === dogruId;
    const dogruMu = organelDogru && yerlestir === var_;
    const oncedenHatali = Boolean(o.hatalar[dogruId]);
    // Aynı organel daha önce sorulduysa (yanlış cevap veya virüs yüzünden) bu bir tekrar sorusudur.
    const tekrar = o.sorulan.includes(dogruId);
    if (!tekrar) o.sorulan.push(dogruId);
    let kazanilan = 0, seriOdulu = false, canArtti = false, zayifladi = false;

    if (dogruMu) {
      o.dogru++;
      o.seri++;
      o.enIyiSeri = Math.max(o.enIyiSeri, o.seri);
      kazanilan = Math.round((PUAN_DOGRU - (oyun.ipucuAcik ? IPUCU_BEDELI : 0)) * o.carpan);
      if (o.seri % 3 === 0) {
        kazanilan += PUAN_SERI; seriOdulu = true;
        if (o.can < CAN) { o.can++; canArtti = true; }
      }
      o.carpan = 1;
      o.puan += kazanilan;
      (var_ ? o.yerlesen : o.taninan).push(dogruId);
      if (oncedenHatali) o.duzeltilen.push(dogruId);
    } else {
      o.yanlis++;
      o.seri = 0;
      if (--o.can === 0) { zayifladi = true; o.can = CAN; o.puan = Math.max(0, o.puan - ZAYIFLAMA); }
      o.hatalar[dogruId] = (o.hatalar[dogruId] || 0) + 1;
      o.deste.push(gorevKarti(dogruId, oyun.seviye, no));
    }
    o.bitti = !o.deste.some(k => k.tur === 'gorev');

    // Hata türü analiz için önemlidir: görevi mi, yoksa hücre farkını mı bilmiyor?
    const hata = dogruMu ? '' : organelDogru ? 'hucre_farki' : 'organel';
    oyun.cevaplar.push({
      oyuncu: oyun.sira + 1, hucre: o.hucre, organel: dogruId, kart: no + 1, secilen,
      karar: yerlestir ? 'yerlestir' : 'bulunmaz', dogru: dogruMu ? 1 : 0, hata,
      tekrar: tekrar ? 1 : 0, ipucu: oyun.ipucuAcik ? 1 : 0,
      sure: ((Date.now() - oyun.kartZamani) / 1000).toFixed(1)
    });
    return { dogruMu, organelDogru, var_, kazanilan, seriOdulu, canArtti, zayifladi, dogruId, secilen };
  }

  /** Sırayı ilerletir ve oyunun bitip bitmediğine bakar. */
  function sonrakiTur(oyun, siraGecer = false) {
    if (oyun.mod === 'tek') {
      oyun.bitti = oyun.oyuncular[0].bitti;
      return;
    }
    if (!siraGecer && oyun.ekstra > 0 && !aktif(oyun).bitti) { oyun.ekstra--; return; }
    oyun.ekstra = 0;
    oyun.sira = 1 - oyun.sira;
    // Adil olsun diye iki oyuncu da eşit sayıda tur oynar: oyun yalnızca tur başında biter.
    if (oyun.sira === 0) oyun.bitti = oyun.oyuncular.some(o => o.bitti);
  }

  /** Başarı yüzdesi = doğru cevap / verilen tüm cevaplar */
  const yuzde = o => (o.dogru + o.yanlis === 0 ? 0 : Math.round(100 * o.dogru / (o.dogru + o.yanlis)));

  /** İki kişilik oyunda kazanan: hücresini bitiren; ikisi de bitirdiyse puanı yüksek olan. null = berabere */
  function kazanan(oyun) {
    const [a, b] = oyun.oyuncular;
    if (a.bitti !== b.bitti) return a.bitti ? a : b;
    if (a.puan !== b.puan) return a.puan > b.puan ? a : b;
    return null;
  }

  const unvan = y => icerik.unvanlar.find(u => y >= u.enAz);

  /** Koleksiyondaki 9 organelin de en az bir kez doğru bilinip bilinmediği. */
  const hepsiAcik = ustalik => icerik.organeller.every(x => ustalik[x.id]?.d > 0);

  /** Tek kişilik oyun sonunda hak edilen rozetlerin kimlikleri. tamamlanan: daha önce bitirilen hücre tipleri */
  function rozetKazan(oyun, tamamlanan, ustalik = {}) {
    const o = oyun.oyuncular[0], y = yuzde(o), r = ['ilk'];
    const tuzaklar = icerik.organeller.filter(x => !x[o.hucre]).map(x => x.id);
    if (o.hucre === 'bitki' && y >= 80) r.push('bitki');
    if (o.hucre === 'hayvan' && y >= 80) r.push('hayvan');
    if (new Set([...tamamlanan, o.hucre]).size === 2) r.push('iki');
    if (tuzaklar.every(id => !o.hatalar[id])) r.push('tuzak');
    if (o.enIyiSeri >= 6) r.push('seri');
    if (o.duzeltilen.length) r.push('azim');
    if (oyun.seviye === 'lise' && o.yanlis === 0) r.push('kusursuz');
    if (hepsiAcik(ustalik)) r.push('koleksiyon');
    return r;
  }

  return {
    icerikAyarla: v => { icerik = v; }, baslat, aktif, kartCek, olayUygula, cevapla, sonrakiTur,
    yuzde, kazanan, unvan, rozetKazan, hepsiAcik, organel, hucredeVar, IPUCU_BEDELI, CAN, ZAYIFLAMA
  };
})();
