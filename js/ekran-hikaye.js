/*
 * ekran-hikaye.js — Hikâye modu: "Hücreköy'ün kurtuluşu". Dokuz bölümlük bir harita.
 * Her bölüm, var olan oyunlardan birini kısa bir görevle oynatır. Bölümlerin metni ve yıldız eşikleri
 * data/icerik.json'daki "hikaye" listesindedir; burada yalnızca harita ve bölüm akışı vardır.
 *
 * Yıldızlar: bölümün ölçüsü (başarı yüzdesi, doğru sayısı, puan...) eşikleri geçtikçe 1, 2, 3.
 * Bir bölümden en az 1 yıldız alınca sıradaki açılır.
 */
(() => {
  const { $, $$, goster, pencereAc, ekranlar } = Arayuz;
  const YILDIZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400 6.100 20.500l1.200-6.500L2.500 9.400l6.600-.9z"/></svg>';
  const bolumler = () => Arayuz.icerik().hikaye;
  const kayit = () => Depo.profil().hikaye;
  const acikMi = i => i === 0 || (kayit()[bolumler()[i - 1].id] || 0) > 0;

  /** Bölümün sonucundan yıldız sayısı */
  function yildizHesapla(b, s) {
    const deger = { yuzde: s.yuzde, dogru: s.dogru, teslim: s.teslim, cozulen: s.cozulen, puan: s.puan, bulunan: s.bulunan, zar: s.kazandi ? Math.round(100 * s.zar) : -1 }[b.olcu];
    return b.esik.filter(e => deger >= e).length;
  }

  const yildizlar = (n, sinif = '') => `<span class="yildizlar ${sinif}" role="img" aria-label="3 yıldızdan ${n}">${[0, 1, 2].map(i => `<i class="${i < n ? 'dolu' : ''}" style="--i:${i}">${YILDIZ}</i>`).join('')}</span>`;

  /* ---------- Harita ---------- */

  ekranlar.hikaye = () => {
    const liste = bolumler(), k = kayit(), toplam = liste.reduce((n, b) => n + (k[b.id] || 0), 0);
    const siradaki = liste.findIndex((b, i) => acikMi(i) && !k[b.id]);
    goster(`<div class="hk-ust"><div><h1>Hücreköy'ün kurtuluşu</h1>
        <p class="buyuk">Kral Virüs hücremize saldırmaya hazırlanıyor. Bölümleri sırayla geç, Hücreköy'ü kurtar!</p></div>
        <p class="hk-toplam">${YILDIZ}<b>${toplam}</b> / ${liste.length * 3}</p></div>
      <ol class="harita">${liste.map((b, i) => {
        const acik = acikMi(i), y = k[b.id] || 0;
        return `<li class="${i % 2 ? 'sag' : 'sol'} ${acik ? '' : 'kilitli'} ${i === siradaki ? 'siradaki' : ''} ${i === liste.length - 1 ? 'son' : ''}">
          <button type="button" data-bolum="${i}" ${acik ? '' : 'aria-disabled="true"'}>
            <span class="hk-resim"><img src="${Cizimler.yol(b.simge)}" alt=""></span>
            <span class="hk-yazi"><small>${i + 1}. bölüm</small><b>${b.ad}</b>${acik ? yildizlar(y) : '<em>Kilitli</em>'}</span></button></li>`;
      }).join('')}</ol>
      <button type="button" class="ikinci-dugme" id="anaya">Ana ekrana dön</button>`, 'hikaye');
    $$('[data-bolum]').forEach(d => { d.onclick = () => {
      const i = Number(d.dataset.bolum);
      if (!acikMi(i)) { Ses.cal('yanlis'); pencereAc(`<h2>Bu bölüm kilitli</h2><p>Önce "${liste[i - 1].ad}" bölümünden en az 1 yıldız al.</p>`, [['Tamam', null]]); return; }
      Ses.cal('tik'); bolumAc(i);
    }; });
    $('.siradaki')?.scrollIntoView({ block: 'center' });
    $('#anaya').onclick = ekranlar.ana;
  };

  /* ---------- Bölüm ---------- */

  function bolumAc(i) {
    const b = bolumler()[i];
    pencereAc(`<div class="olay hk-giris"><img src="${Cizimler.yol(b.simge)}" alt=""><p class="tur-adi">${i + 1}. bölüm</p><h2>${b.ad}</h2>
      ${Arayuz.sitoBalon('merak', b.giris)}<p><b>Görevin:</b> ${b.gorev}</p></div>`,
    [['Başla', () => baslat(i)], ['Haritaya dön', null, 'ikinci-dugme']], 'genis');
  }

  function baslat(i) {
    const b = bolumler()[i], { seviye } = Depo.ayar();
    const gorev = { ayar: b.ayar || {}, metin: b.gorev, bitince: sonuc => bolumSonu(i, sonuc) };
    if (b.tur === 'insa') {
      // Hücre İnşa Et'in kendi kayıtları ve rozetleri de işlenir.
      Arayuz.insa.oyunuBaslat({ mod: 'tek', seviye, hucre: b.ayar.hucre }, oyun => {
        Depo.oyunKaydet(oyun);
        bolumSonu(i, { yuzde: Oyun.yuzde(oyun.oyuncular[0]), yeniRozet: Arayuz.insa.rozetIsle(oyun) });
      });
    } else if (b.tur === 'soru') {
      // Seçilen organeller hakkında görev kartları ve "hangi hücrede?" soruları
      const sorular = Modlar.karistir(b.ayar.sorular.flatMap(id => {
        const ilk = Modlar.gorevSorusu(id, seviye); let ikinci;
        do ikinci = Modlar.gorevSorusu(id, seviye); while (ikinci.metin === ilk.metin);
        return [ilk, ikinci, Modlar.yerSorusu(id)];
      }));
      Arayuz.soruTuru(b.ad, sorular, cevaplar => {
        const { yeniRozet } = Depo.denemeKaydet({ mod: 'hikaye', seviye, skor: 0, puan: 0, cevaplar });
        bolumSonu(i, { dogru: cevaplar.filter(c => c.dogru).length, yeniRozet });
      });
    } else ekranlar[b.tur](gorev);
  }

  function bolumSonu(i, sonuc) {
    const liste = bolumler(), b = liste[i], y = yildizHesapla(b, sonuc), k = kayit(), eski = k[b.id] || 0, son = i === liste.length - 1;
    if (y > eski) k[b.id] = y;
    // Her yeni yıldız 15 puan; son bölüm geçilince kahraman rozeti verilir.
    const yeniRozet = [...(sonuc.yeniRozet || []), ...Depo.profilGuncelle(Math.max(0, y - eski) * 15, null, son && y ? ['kahraman'] : [])];
    goster(`<div class="hk-sonuc">
        <p class="tur-adi">${i + 1}. bölüm: ${b.ad}</p>
        <h1>${y ? (son ? 'Hücreköy kurtuldu!' : 'Bölüm tamam!') : 'Bir daha deneyelim'}</h1>
        ${yildizlar(y, 'buyuk-yildiz')}
        ${Arayuz.sitoBalon(y ? 'mutlu' : 'uzgun', y ? b.cikis : `Bu bölümü geçmek için en az 1 yıldız gerekiyor. ${b.gorev}`)}
        ${yeniRozet.length ? `<h2>Yeni rozetlerin</h2>${Arayuz.rozetListesi(Arayuz.icerik().rozetler.filter(r => yeniRozet.includes(r.id)), yeniRozet)}` : ''}
        ${son && y ? '<p class="buyuk">Sito\'nun dolabında altın taç seni bekliyor!</p>' : ''}
        <div class="dugmeler">${y && !son ? '<button type="button" class="ana-dugme" id="hk-sonraki">Sonraki bölüm</button>' : ''}
          <button type="button" class="${y && !son ? 'ikinci-dugme' : 'ana-dugme'}" id="hk-tekrar">${y < 3 ? 'Daha çok yıldız için tekrar oyna' : 'Tekrar oyna'}</button>
          <button type="button" class="ikinci-dugme" id="hk-harita">Haritaya dön</button></div></div>`, 'sayfa');
    Ses.cal(y ? 'bitis' : 'kayip');
    if (y) Efekt.konfeti();
    if ($('#hk-sonraki')) $('#hk-sonraki').onclick = () => bolumAc(i + 1);
    $('#hk-tekrar').onclick = () => baslat(i);
    $('#hk-harita').onclick = ekranlar.hikaye;
  }
})();
