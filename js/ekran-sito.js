/*
 * ekran-sito.js — "Sito'nu giydir" ekranı. Renkler ve eşyalar oynadıkça açılır.
 * Eşyaların çizimleri cizimler.js'tedir; burada yalnızca adları ve açılma şartları vardır.
 */
(() => {
  const { $, $$, goster, ekranlar } = Arayuz;
  const rozet = id => Depo.profil().rozetler.includes(id), rozetSayisi = () => Depo.profil().rozetler.length;
  const puan = () => Depo.profil().puan, bolum = () => Object.keys(Depo.profil().hikaye || {}).length;
  const rozetAdi = id => Arayuz.icerik().rozetler.find(r => r.id === id).ad;

  // [kimlik, ad, açık mı?, açılma şartı]
  const SECENEK = {
    renk: { ad: 'Renk', liste: [
      ['nane', 'Nane', () => true, ''], ['deniz', 'Deniz', () => puan() >= 100, '100 puan topla'], ['mercan', 'Mercan', () => rozetSayisi() >= 3, '3 rozet kazan'],
      ['mor', 'Mor', () => puan() >= 400, '400 puan topla'], ['pembe', 'Pembe', () => bolum() >= 3, 'Hikâye modunda 3 bölüm bitir'], ['altin', 'Altın', () => rozetSayisi() >= 10, '10 rozet kazan']] },
    sapka: { ad: 'Şapka', liste: [
      ['', 'Yok', () => true, ''], ['bere', 'Bere', () => rozetSayisi() >= 2, '2 rozet kazan'], ['kep', 'Mezuniyet kepi', () => puan() >= 250, '250 puan topla'],
      ['yaprak', 'Yaprak', () => rozet('bitki'), `"${'Yaprak Ustası'}" rozetini kazan`], ['parti', 'Parti şapkası', () => rozet('gunluk'), 'Günün Görevi\'ni 3 gün art arda çöz'],
      ['tac', 'Taç', () => rozet('kahraman') || rozet('kral'), 'Kral Virüs\'ü yen']] },
    gozluk: { ad: 'Gözlük', liste: [
      ['', 'Yok', () => true, ''], ['bilim', 'Bilim gözlüğü', () => puan() >= 50, '50 puan topla'], ['gunes', 'Güneş gözlüğü', () => rozet('simsek'), 'Zamana Karşı\'da 200 puana ulaş'],
      ['koruma', 'Laboratuvar gözlüğü', () => rozet('dedektif'), 'Hasta Hücre\'de 5 vakanın hepsini çöz']] },
    aksesuar: { ad: 'Aksesuar', liste: [
      ['', 'Yok', () => true, ''], ['papyon', 'Papyon', () => puan() >= 150, '150 puan topla'], ['atki', 'Atkı', () => rozet('kalkan'), 'Virüs Savunması\'nda 10 dalgayı atlat'],
      ['madalya', 'Madalya', () => rozet('fabrika'), 'Protein Fabrikası\'nda bütün siparişleri hatasız teslim et']] }
  };
  /** Açılan eşya sayısı (ana ekranda gösterilir) */
  Arayuz.sitoAcik = () => Object.values(SECENEK).flatMap(k => k.liste).filter(([id, , acik]) => id && id !== 'nane' && acik()).length;

  ekranlar.sito = () => {
    let duygu = 'mutlu';
    const ciz = () => {
      const g = Depo.ayar().sito || {};
      goster(`<h1>Sito'nu giydir</h1>
        <p class="buyuk">Oynadıkça yeni renkler ve eşyalar açılır. Seçtiklerin bütün oyunlarda görünür.</p>
        <div class="sito-dolap">
          <div class="sito-vitrin"><div id="sito-buyuk">${Cizimler.sito(duygu, g)}</div>
            <div class="duygular" role="group" aria-label="Sito'nun yüzü">${[['mutlu', 'Mutlu'], ['normal', 'Sakin'], ['merak', 'Meraklı'], ['uzgun', 'Üzgün']].map(([d, ad]) =>
              `<button type="button" data-duygu="${d}" aria-pressed="${d === duygu}">${ad}</button>`).join('')}</div></div>
          <div class="dolap">${Object.entries(SECENEK).map(([tur, k]) => `<section><h2>${k.ad}</h2><div class="esyalar">${k.liste.map(([id, ad, acik, sart]) => {
            const ac = acik(), secili = (g[tur] || (tur === 'renk' ? 'nane' : '')) === id;
            return `<button type="button" class="esya ${ac ? '' : 'kilitli'}" data-tur="${tur}" data-id="${id}" aria-pressed="${secili}" ${ac ? '' : 'aria-disabled="true"'}>
              ${Cizimler.sito('normal', { ...g, [tur]: id })}<b>${ad}</b>${ac ? '' : `<small>${sart}</small>`}</button>`;
          }).join('')}</div></section>`).join('')}</div>
        </div>
        <button type="button" class="ana-dugme" id="anaya">Ana ekrana dön</button>`, 'sayfa');
      $$('[data-duygu]').forEach(b => { b.onclick = () => { duygu = b.dataset.duygu; $('#sito-buyuk').innerHTML = Cizimler.sito(duygu, Depo.ayar().sito); $$('[data-duygu]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
      $$('.esya').forEach(b => { b.onclick = () => {
        if (b.classList.contains('kilitli')) { Ses.cal('yanlis'); b.classList.remove('salla'); void b.offsetWidth; b.classList.add('salla'); return; }
        Ses.cal('yerles');
        Depo.ayarla({ sito: { ...Depo.ayar().sito, [b.dataset.tur]: b.dataset.id } });
        const y = scrollY; ciz(); scrollTo(0, y);
      }; });
      $('#anaya').onclick = ekranlar.ana;
    };
    ciz();
  };
})();
