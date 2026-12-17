/*
 * modlar.js — Kısa oyun modlarının kuralları: Hasta Hücre, Zamana Karşı, Günün Görevi ve Sana Özel Tekrar.
 * oyun.js gibi bu dosya da ekrana hiçbir şey çizmez; yalnızca soru hazırlar ve hesap yapar.
 */
const Modlar = (() => {
  let icerik = null, vakalar = [];
  const YER = { bitki: 'Yalnızca bitki hücresinde', hayvan: 'Yalnızca hayvan hücresinde', ikisi: 'Her ikisinde de' };

  /** Aynı metinden her cihazda aynı sayıları üreten rastgele sayı üreteci (Günün Görevi herkeste aynı olsun diye). */
  function tohumlu(metin) {
    let h = 1779033703;
    for (const k of metin) h = Math.imul(h ^ k.codePointAt(0), 3432918353), h = h << 13 | h >>> 19;
    return () => {
      h = h + 0x6D2B79F5 | 0;
      let t = Math.imul(h ^ h >>> 15, 1 | h);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function karistir(dizi, r = Math.random) {
    const d = [...dizi];
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  }

  const kimlikler = () => icerik.organeller.map(o => o.id);
  const organel = id => icerik.organeller.find(o => o.id === id);
  const digerleri = (id, r) => karistir(kimlikler().filter(x => x !== id), r).slice(0, 3);

  /* Bütün sorular aynı yapıdadır: { tur, organel, metin, secenekler: [{ id, ad }], dogru } */

  function gorevSorusu(id, seviye, r = Math.random) {
    const metinler = organel(id).gorevler[seviye];
    return { tur: 'gorev', organel: id, metin: metinler[Math.floor(r() * metinler.length)], dogru: id,
      secenekler: karistir([id, ...digerleri(id, r)], r).map(x => ({ id: x, ad: organel(x).ad })) };
  }

  function yerSorusu(id) {
    const o = organel(id);
    return { tur: 'yer', organel: id, metin: `${o.ad} hangi hücrede bulunur?`, dogru: o.bitki && o.hayvan ? 'ikisi' : o.bitki ? 'bitki' : 'hayvan',
      secenekler: Object.entries(YER).map(([id, ad]) => ({ id, ad })) };
  }

  function vakaSorusu(v, r = Math.random) {
    return { tur: 'vaka', organel: v.organel, metin: `${v.belirtiler[0]} ${v.belirtiler[1]} Hangi organel bozulmuş olabilir?`, dogru: v.organel,
      secenekler: karistir([v.organel, ...digerleri(v.organel, r)], r).map(x => ({ id: x, ad: organel(x).ad })) };
  }

  /** Zor soru: 3B modeldeki bir parçanın hangi organele ait olduğu. Yalnızca adında organel geçmeyen parçalar sorulur. */
  function yapiSorusu(r = Math.random) {
    const parcalar = icerik.organeller.flatMap(o => o.yapi.filter(y => y.soru).map(y => ({ o, y })));
    const { o, y } = parcalar[Math.floor(r() * parcalar.length)];
    return { tur: 'yapi', organel: o.id, metin: `"${y.ad}" hangi organelin parçasıdır?`, aciklama: `${y.ad}: ${y.is}`, dogru: o.id,
      secenekler: karistir([o.id, ...digerleri(o.id, r)], r).map(x => ({ id: x, ad: organel(x).ad })) };
  }

  /** Cihazın takvimine göre bugünün tarihi: 2026-12-16 */
  function bugun(t = new Date()) {
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
  const dun = gun => { const [y, a, g] = gun.split('-').map(Number); return bugun(new Date(y, a - 1, g - 1)); };

  /** Kolaydan zora 5 soru. Her soruda farklı bir organel vardır. */
  function gununSorulari(tarih) {
    const r = tohumlu('organelya-' + tarih);
    const sira = karistir(kimlikler(), r);
    const vaka = karistir(vakalar.filter(v => v.seviye === 'lise' && !sira.slice(0, 4).includes(v.organel)), r)[0];
    return [gorevSorusu(sira[0], 'ortaokul', r), gorevSorusu(sira[1], 'ortaokul', r), yerSorusu(sira[2]),
      gorevSorusu(sira[3], 'lise', r), vakaSorusu(vaka, r)];
  }

  /** Arkadaşa gönderilecek metin. Cevapları ele vermez. */
  const gunMetni = (tarih, sonuc, seri, adres) => {
    const [y, ay, gun] = tarih.split('-').map(Number), en = Dil.dil() === 'en';
    const gunAdi = new Date(y, ay - 1, gun).toLocaleDateString(en ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long' });
    return `Organelya, ${gunAdi}\n${sonuc.map(x => x ? '🟢' : '🔴').join('')} ${sonuc.filter(Boolean).length}/5${seri > 1 ? `\n${en ? `${seri} days in a row` : `${seri} gün üst üste`}` : ''}\n${adres}`;
  };

  /* ---------- Ustalık ve sana özel tekrar ---------- */

  /** u: { d: doğru sayısı, y: yanlış sayısı, son: son 6 cevap }. 0 = kapalı, 3 = usta */
  function ustalik(u) {
    if (!u || !u.d) return 0;
    const oran = u.son.reduce((a, b) => a + b, 0) / u.son.length;
    if (u.d >= 6 && oran >= .8) return 3;
    return u.d >= 3 && oran >= .6 ? 2 : 1;
  }

  /** En çok zorlanılan en fazla 3 organel: son cevaplarında yanlış olanlar, en zayıf önce. */
  function zayiflar(tablo) {
    return Object.entries(tablo).filter(([, u]) => u.son.includes(0))
      .map(([id, u]) => ({ id, oran: u.son.reduce((a, b) => a + b, 0) / u.son.length }))
      .filter(x => x.oran < .8).sort((a, b) => a.oran - b.oran).slice(0, 3).map(x => x.id);
  }

  /** Her zayıf organel için 2 farklı görev kartı ve 1 "hangi hücrede" sorusu. */
  function tekrarSorulari(idler, seviye) {
    const sorular = idler.flatMap(id => {
      const ilk = gorevSorusu(id, seviye);
      let ikinci; do ikinci = gorevSorusu(id, seviye); while (ikinci.metin === ilk.metin);
      return [ilk, yerSorusu(id), ikinci];
    });
    // Aynı organel art arda gelmesin diye sırayla dağıtılır.
    return [0, 1, 2].flatMap(k => idler.map((_, i) => sorular[i * 3 + k]));
  }

  /* ---------- Hasta Hücre ---------- */

  const VAKA_PUANI = [30, 20, 10];   // açılan belirti sayısına göre
  const vakaTuru = seviye => karistir(vakalar.filter(v => v.seviye === seviye)).slice(0, 5)
    .map(v => ({ ...v, acik: 1, elenen: [], cozuldu: null }));

  /** Şüpheli seçilir. 2 yanlış hakkı vardır; yanlış seçim bir belirti daha açtırır. */
  function teshis(vaka, id) {
    if (id === vaka.organel) { vaka.cozuldu = true; vaka.puan = VAKA_PUANI[vaka.acik - 1]; return 'dogru'; }
    vaka.elenen.push(id);
    if (vaka.elenen.length === 2) { vaka.cozuldu = false; vaka.puan = 0; return 'bitti'; }
    vaka.acik = Math.min(3, vaka.acik + 1);
    return 'yanlis';
  }

  /* ---------- Zamana Karşı ---------- */

  const SURE = 60, EK_SURE = 2, CEZA = 3;
  function zamanBaslat(seviye) {
    return { seviye, kalan: SURE, puan: 0, seri: 0, enIyiSeri: 0, cevaplar: [], deste: [], soru: null };
  }
  function zamanSoru(z) {
    if (!z.deste.length) {
      // Deste bu seviyedeki bütün kartlardır; aynı organel art arda gelmez.
      const tur = k => karistir(kimlikler()).map(id => ({ id, k }));
      z.deste = karistir(organel('ribozom').gorevler[z.seviye].map((_, k) => k)).flatMap(tur);
    }
    let i = z.deste.findIndex(x => x.id !== z.soru?.organel);
    const { id, k } = z.deste.splice(Math.max(0, i), 1)[0];
    z.soru = { ...gorevSorusu(id, z.seviye), metin: organel(id).gorevler[z.seviye][k] };
    return z.soru;
  }
  /**
   * Virüs Savunması'nın soruları: çoğu görev kartıdır. Her 5 sorunun 3.sü "hangi hücrede bulunur?",
   * 3. dalgadan sonra 5.si ise küçük bir hasta hücre vakasıdır.
   */
  function savunmaSorusu(z, no, dalga, zor = false) {
    if (zor && no % 5 === 3) return z.soru = yapiSorusu();
    if (no % 5 === 2) return z.soru = yerSorusu(karistir(kimlikler().filter(id => id !== z.soru?.organel))[0]);
    if (no % 5 === 4 && dalga >= 3) {
      if (!z.vakalar?.length) z.vakalar = karistir(vakalar.filter(v => v.seviye === z.seviye));
      return z.soru = vakaSorusu(z.vakalar.pop());
    }
    return zamanSoru(z);
  }
  function zamanCevap(z, secilen) {
    const dogru = secilen === z.soru.dogru;
    if (dogru) {
      z.seri++;
      z.enIyiSeri = Math.max(z.enIyiSeri, z.seri);
      z.sonPuan = 10 + Math.min(10, 2 * (z.seri - 1));   // seri büyüdükçe cevap 20 puana kadar çıkar
      z.puan += z.sonPuan;
      // Her 12 doğruda kazanılan süre 1 saniye azalır; yoksa çok hızlı bir oyuncunun oyunu hiç bitmezdi.
      z.dogru = (z.dogru || 0) + 1;
      z.kalan += Math.max(0, EK_SURE - Math.floor(z.dogru / 12));
    } else { z.seri = 0; z.kalan = Math.max(0, z.kalan - CEZA); }
    z.cevaplar.push({ organel: z.soru.organel, secilen, dogru: dogru ? 1 : 0 });
    return dogru;
  }

  return {
    icerikAyarla: (i, v) => { icerik = i; vakalar = v.vakalar; }, vakalar: () => vakalar, karistir, YER,
    gorevSorusu, yerSorusu, yapiSorusu, vakaSorusu, bugun, dun, gununSorulari, gunMetni, ustalik, zayiflar, tekrarSorulari,
    vakaTuru, teshis, VAKA_PUANI, zamanBaslat, zamanSoru, zamanCevap, savunmaSorusu, SURE, EK_SURE, CEZA
  };
})();
