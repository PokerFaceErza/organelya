/*
 * macera.js — "Ribozom Yolculuğu": hücrenin içinde 3B macera oyununun kuralları. Ekrana bir şey çizmez.
 *
 * Oyuncu küçük bir ribozom aracıdır ve ileri doğru uçar. Bir proteinin üretiliş yolunu baştan sona izler:
 *   1) Çekirdek: Porlardan geçerek çıkar. Çekirdekteki DNA'dan kopyalanan tarif (mRNA) alınır.
 *   2) Sitoplazma: Tarifteki sırayla amino asit toplanır. Virüslerden kaçılır.
 *   3) Endoplazmik retikulum: Kıvrımlı kanalda halkaların içinden geçilir.
 *   4) Organel kapıları: Görev kartını oku, doğru organelin kapısından geç.
 *   5) Golgi aygıtı: Keselerden geçip paketlenir.
 *   6) Hücre zarı: Protein hücre dışına teslim edilir.
 *
 * Konumlar: x yatay (-1..1), y dikey (-0.65..0.65), z ileri uzaklık (0 = oyuncunun hizası).
 */
const Macera = (() => {
  const ASAMALAR = [
    { id: 'cekirdek', uzunluk: 85 },
    { id: 'sitoplazma', uzunluk: 0 },   // tarif tamamlanınca biter
    { id: 'er', uzunluk: 150 },
    { id: 'kapilar', uzunluk: 0 },      // 3 kapıdan geçince biter
    { id: 'golgi', uzunluk: 110 },
    { id: 'zar', uzunluk: 110 }
  ];
  const AMINO = ['kirmizi', 'mavi', 'sari', 'yesil'], TARIF = 5, UZAK = 34, OYUNCU_R = .13, CAN = 3, HIZ = 10;
  const SAHNE = { cekirdek: ['cekirdek'], sitoplazma: ['mitokondri', 'lizozom', 'koful', 'golgi', 'er', 'mitokondri'], er: ['er', 'er', 'mitokondri'], kapilar: ['mitokondri', 'lizozom', 'koful'], golgi: ['golgi'], zar: ['lizozom', 'mitokondri'] };
  let icerik = null;

  const rastgele = (a, b) => a + Math.random() * (b - a);
  const sec = d => d[Math.floor(Math.random() * d.length)];

  function baslat(seviye) {
    const s = {
      seviye, asama: 0, mesafe: 0, toplam: 0, x: 0, y: 0, hedefX: 0, hedefY: 0, hiz: HIZ, yavas: 1, can: CAN, puan: 0, zaman: 0,
      tarif: Array.from({ length: TARIF }, () => sec(AMINO)), toplanan: [], kapi: 0, paket: false,
      nesneler: [], olaylar: [], sonraki: 8, sahneSonraki: 3, yol: { x: 0, y: 0 }, cevaplar: [], hasarsiz: true, bitti: false, kazandi: false, korunma: 0
    };
    s.olaylar.push({ tur: 'asama', asama: 0 });
    return s;
  }

  const asama = s => ASAMALAR[s.asama];

  function ekle(s, nesne) { s.nesneler.push({ z: UZAK, ...nesne }); }

  /** ER kanalı ve Golgi kıvrılır: halkaların merkezi zamanla yumuşakça kayar. */
  function yolMerkezi(s) {
    const t = s.toplam * .045;
    return { x: .45 * Math.sin(t) + .15 * Math.sin(t * 2.3), y: .25 * Math.sin(t * .8 + 1) };
  }

  /** Aşamaya göre yeni nesneler ekler. */
  function uret(s) {
    const a = asama(s).id;
    if (a === 'cekirdek') { ekle(s, { tur: 'halka', x: rastgele(-.4, .4), y: rastgele(-.2, .2), r: .34, renk: 'por' }); s.sonraki = 26; }
    else if (a === 'sitoplazma') {
      const gerekli = s.tarif[s.toplanan.length];
      if (Math.random() < .16) ekle(s, { tur: 'virus', virus: sec(['normal', 'hizli', 'zarfli']), x: rastgele(-.9, .9), y: rastgele(-.55, .55), r: .14, salin: rastgele(0, 6) });
      else if (Math.random() < .08) ekle(s, { tur: 'atp', x: rastgele(-.8, .8), y: rastgele(-.5, .5), r: .09 });
      else ekle(s, { tur: 'amino', amino: Math.random() < .45 ? gerekli : sec(AMINO), x: rastgele(-.85, .85), y: rastgele(-.5, .5), r: .1 });
      s.sonraki = rastgele(3.2, 5.5);
    } else if (a === 'er' || a === 'golgi') {
      s.yol = yolMerkezi(s);
      ekle(s, { tur: 'halka', x: s.yol.x, y: s.yol.y, r: a === 'golgi' ? .38 : .33, renk: a });
      if (a === 'er' && Math.random() < .3) ekle(s, { tur: 'virus', virus: 'hizli', x: s.yol.x + rastgele(-.15, .15), y: s.yol.y + rastgele(-.12, .12), r: .1, salin: rastgele(0, 6), z: UZAK + 5 });
      s.sonraki = a === 'golgi' ? 11 : 8;
      if (a === 'golgi' && s.mesafe > asama(s).uzunluk - 60 && !s.kesecikVar) { s.kesecikVar = true; ekle(s, { tur: 'kesecik', x: s.yol.x, y: s.yol.y, r: .2 }); }
    } else if (a === 'kapilar') {
      if (s.kapi < 3 && !s.nesneler.some(n => n.tur === 'kapi')) {
        const soru = Modlar.gorevSorusu(sec(icerik.organeller).id, s.seviye);
        const secenek = Modlar.karistir([soru.secenekler.find(x => x.id === soru.dogru), ...soru.secenekler.filter(x => x.id !== soru.dogru).slice(0, 2)]);
        ekle(s, { tur: 'kapi', soru, kapilar: secenek.map((x, i) => ({ id: x.id, ad: x.ad, x: (i - 1) * .62, y: 0 })), r: .26, z: UZAK + 14 });
        s.olaylar.push({ tur: 'soru', soru });
      }
      s.sonraki = 12;
    } else if (a === 'zar') {
      if (s.mesafe < asama(s).uzunluk - 30) ekle(s, { tur: 'virus', virus: sec(['normal', 'zarfli', 'kume']), x: rastgele(-.85, .85), y: rastgele(-.5, .5), r: .16, salin: rastgele(0, 6) });
      else if (!s.nesneler.some(n => n.tur === 'cikis')) ekle(s, { tur: 'cikis', x: 0, y: 0, r: .5 });
      s.sonraki = rastgele(5, 8);
    }
  }

  /** Arka planda yavaşça geçen organeller (dokunulmaz). */
  function sahneUret(s) {
    const adlar = SAHNE[asama(s).id], yan = Math.random() < .5 ? -1 : 1;
    ekle(s, { tur: 'sahne', ad: sec(adlar), x: yan * rastgele(2, 3), y: rastgele(-1.3, .5), r: rastgele(.45, .8), z: UZAK + 8, aci: rastgele(-1, 1) });
    s.sahneSonraki = rastgele(4, 9);
  }

  function sonrakiAsama(s) {
    if (asama(s).id === 'golgi') s.paket = true;   // kesecik yakalanmasa da Golgi proteini paketler (yalnızca bonus kaçar)
    s.asama++; s.mesafe = 0; s.sonraki = 6;
    s.nesneler = s.nesneler.filter(n => n.tur === 'sahne');
    if (s.asama >= ASAMALAR.length) { s.bitti = true; s.kazandi = true; s.olaylar.push({ tur: 'kazandi' }); return; }
    s.olaylar.push({ tur: 'asama', asama: s.asama });
  }

  /** Oyuncu nesnenin hizasına gelince ne olacağı */
  function carpisma(s, n) {
    const d = Math.hypot(n.x - s.x, n.y - s.y), ic = d < n.r - OYUNCU_R * .4;
    const ol = o => s.olaylar.push({ x: n.x, y: n.y, ...o });
    switch (n.tur) {
      case 'amino': {
        if (d > n.r + OYUNCU_R) return false;
        const gerekli = s.tarif[s.toplanan.length];
        if (n.amino === gerekli) { s.toplanan.push(n.amino); s.puan += 20; ol({ tur: 'amino', dogru: true, amino: n.amino }); }
        else { s.puan = Math.max(0, s.puan - 10); ol({ tur: 'amino', dogru: false, amino: n.amino, gerekli }); }
        return true;
      }
      case 'atp': if (d > n.r + OYUNCU_R) return false; s.puan += 15; ol({ tur: 'atp' }); return true;
      case 'virus':
        if (d > n.r + OYUNCU_R || s.korunma > 0) return false;
        hasar(s); ol({ tur: 'virus' }); return true;
      case 'halka':
        if (ic) { s.puan += 5; ol({ tur: 'halka', dogru: true }); } else { s.puan = Math.max(0, s.puan - 5); ol({ tur: 'halka', dogru: false }); }
        return true;
      case 'kesecik': s.paket = true; s.puan += 25; ol({ tur: 'paket' }); return true;
      case 'cikis': s.puan += 50; ol({ tur: 'cikis' }); sonrakiAsama(s); return true;
      case 'kapi': {
        const k = n.kapilar.reduce((a, b) => (Math.hypot(b.x - s.x, b.y - s.y) < Math.hypot(a.x - s.x, a.y - s.y) ? b : a));
        const dogru = k.id === n.soru.dogru;
        s.cevaplar.push({ organel: n.soru.organel, secilen: k.id, dogru: dogru ? 1 : 0 });
        if (dogru) s.puan += 50; else hasar(s);
        s.kapi++;
        ol({ tur: 'kapi', dogru, soru: n.soru, secilen: k.id });
        if (s.kapi >= 3) sonrakiAsama(s);
        return true;
      }
      default: return false;
    }
  }

  function hasar(s) {
    s.can--; s.hasarsiz = false; s.korunma = 1.2;
    if (s.can <= 0) { s.bitti = true; s.kazandi = false; s.olaylar.push({ tur: 'kaybetti' }); }
  }

  /** Oyunu dt saniye ilerletir. */
  function adim(s, dt) {
    if (s.bitti) return;
    s.zaman += dt;
    s.korunma = Math.max(0, s.korunma - dt);
    // Araç, dokunulan yere yumuşakça kayar.
    s.x += (s.hedefX - s.x) * Math.min(1, dt * 7);
    s.y += (s.hedefY - s.y) * Math.min(1, dt * 7);
    const yol = s.hiz * s.yavas * dt;
    s.mesafe += yol; s.toplam += yol;
    if ((s.sonraki -= yol) <= 0) uret(s);
    if ((s.sahneSonraki -= yol) <= 0) sahneUret(s);
    s.nesneler = s.nesneler.filter(n => {
      const once = n.z;
      n.z -= yol;
      if (n.tur === 'virus') n.x += Math.sin(s.zaman * 2 + n.salin) * dt * .25;
      if (n.tur !== 'sahne' && once > 0 && n.z <= 0) return !carpisma(s, n) && n.z > -2;
      return n.z > -2;
    });
    if (s.bitti) return;
    // Soru kapısı yaklaşırken zaman yavaşlar; oyuncu kartı okuyabilsin.
    const kapi = s.nesneler.find(n => n.tur === 'kapi');
    s.yavas = kapi && kapi.z < 26 ? .32 : 1;
    const a = asama(s).id;
    if (a === 'sitoplazma' && s.toplanan.length >= TARIF) { s.puan += 40; s.olaylar.push({ tur: 'tarif-tamam' }); sonrakiAsama(s); }
    else if (asama(s).uzunluk && s.mesafe >= asama(s).uzunluk && a !== 'zar') sonrakiAsama(s);
  }

  return { icerikAyarla: v => { icerik = v; }, baslat, adim, ASAMALAR, AMINO, UZAK, OYUNCU_R, CAN, TARIF };
})();
