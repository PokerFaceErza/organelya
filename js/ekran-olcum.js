/*
 * ekran-olcum.js — Ölçüm modunun ekranları: bilgilendirme, ön test, iki hücre, son test, anket ve sonuç.
 * Testin kuralları olcum.js dosyasındadır. Ana ekranın altından ya da ?olcum=1 adresiyle açılır.
 */
(() => {
  const { $, goster, duyur, cubuk, ekran, ekranlar } = Arayuz;
  const OYUNDA = { oyunda: true, cikis: 'Ölçüm yarım kalır ve hiçbir cevabın kaydedilmez.' };
  let olcum = null;

  function tanitim() {
    document.body.classList.add('olcumde');   // ölçüm boyunca müzik çalmaz
    Dil.ayarla('tr');                          // ölçüm Türkçedir; araştırmada herkes aynı metni okur
    goster(`<h1>Ölçüm moduna hoş geldin</h1>
      <p class="buyuk">Bu mod, oyunun öğrenmeye yardımcı olup olmadığını araştırmak için hazırlandı.</p>
      <ol class="adimlar"><li>10 soruluk ön test</li><li>Bitki hücresini kur</li><li>Hayvan hücresini kur</li><li>10 soruluk son test</li><li>4 maddelik anket</li></ol>
      <ul class="sartlar">
        <li>Katılmak gönüllüdür. İstediğin an üstteki düğmeyle çıkabilirsin; o zaman cevapların kaydedilmez.</li>
        <li>Adın sorulmaz. Cevapların rastgele bir kodla, yalnızca bu cihazda saklanır.</li>
        <li>Bu bir sınav değil, not verilmez. Bilmediğin soruda “Bilmiyorum” seçeneğini işaretle.</li>
        <li>18 yaşından küçüksen, başlamadan önce velinin onay vermiş olması gerekir.</li>
      </ul>
      <form id="ayarlar">${Arayuz.seviyeSecimi()}</form>
      <div class="dugmeler"><button type="button" class="ana-dugme" id="kabul">Katılmak istiyorum</button>
        <button type="button" class="ikinci-dugme" id="anaya">Vazgeç</button></div>`, 'sayfa');
    $('#menu').hidden = true;   // ön testten önce organel bilgilerine bakılmasın
    $('#ayarlar').onchange = () => Depo.ayarla({ seviye: $('[name=seviye]:checked').value });
    $('#kabul').onclick = () => { olcum = Olcum.baslat(Depo.ayar().seviye); testEkrani('on'); };
    $('#anaya').onclick = () => { document.body.classList.remove('olcumde'); ekranlar.ana(); };
  }

  /** tur: 'on' (ön test) veya 'son' (son test). Sorular tek tek gösterilir, geri dönülmez. */
  function testEkrani(tur) {
    const test = olcum[tur] = Olcum.testHazirla(olcum.seviye);
    const soruGoster = () => {
      const n = test.cevaplar.length, s = test.sorular[n], toplam = test.sorular.length;
      goster(`<p class="tur-adi">${tur === 'on' ? 'Ön test' : 'Son test'}, soru ${n + 1} / ${toplam}</p>
        ${cubuk('Test ilerlemesi', n, toplam)}
        <form id="soru"><fieldset><legend class="gorev">${s.soru}</legend>
          <div class="siklar">${s.siklar.map((x, i) => `<label><input type="radio" name="sik" value="${i}"><span>${x}</span></label>`).join('')}</div></fieldset>
          <button type="submit" class="ana-dugme dev" disabled>${n + 1 === toplam ? 'Testi bitir' : 'Sonraki soru'}</button></form>`, 'test', OYUNDA);
      $('#soru').onchange = () => { $('#soru button').disabled = false; };
      $('#soru').onsubmit = e => {
        e.preventDefault();
        const secim = $('[name=sik]:checked');
        if (!secim) return;
        Olcum.testCevapla(test, s.siklar[secim.value]);
        if (test.cevaplar.length < toplam) soruGoster();
        else if (tur === 'on') araEkran('Ön test tamam', 'Şimdi oyun zamanı. Önce bitki hücresini kuracaksın.', 'Bitki hücresine geç', hucreOyunu);
        else anketEkrani();
      };
      ekran.focus({ preventScroll: true });
      duyur(`Soru ${n + 1}. ${s.soru}`);
    };
    soruGoster();
  }

  function araEkran(baslik, metin, dugme, sonra) {
    goster(`<h1>${baslik}</h1><p class="buyuk">${metin}</p><button type="button" class="ana-dugme dev" id="gec">${dugme}</button>`, 'sayfa', OYUNDA);
    $('#gec').onclick = sonra;
    $('#gec').focus();
  }

  const hucreOyunu = () => Arayuz.insa.oyunuBaslat({ mod: 'tek', seviye: olcum.seviye, hucre: olcum.hucreler[olcum.oyunlar.length] }, oyunBitti);

  function oyunBitti(oyun) {
    olcum.oyunlar.push(oyun);
    const y = Oyun.yuzde(oyun.oyuncular[0]);
    if (olcum.oyunlar.length < olcum.hucreler.length) {
      araEkran('Bitki hücresi tamam!', `Başarın: %${y}. Sırada hayvan hücresi var.`, 'Hayvan hücresine geç', hucreOyunu);
    } else {
      araEkran('İki hücreyi de kurdun!', `Hayvan hücresindeki başarın: %${y}. Şimdi son testi çöz, ardından sertifikanı al.`, 'Son teste geç', () => testEkrani('son'));
    }
  }

  function anketEkrani() {
    const { maddeler, secenekler } = Olcum.anket();
    goster(`<h1>Son olarak, ne düşünüyorsun?</h1>
      <p class="buyuk">Doğru ya da yanlış cevap yok. İstemediğin maddeyi boş bırakabilirsin.</p>
      <form id="anket">${maddeler.map((m, i) => `<fieldset><legend>${m}</legend><div class="siklar yatay">${secenekler.map((s, j) =>
        `<label><input type="radio" name="m${i}" value="${j + 1}"><span>${s}</span></label>`).join('')}</div></fieldset>`).join('')}
      <button type="submit" class="ana-dugme dev">Bitir ve sertifikamı göster</button></form>`, 'sayfa', OYUNDA);
    $('#anket').onsubmit = e => {
      e.preventDefault();
      olcum.anket = maddeler.map((_, i) => { const x = $(`[name=m${i}]:checked`); return x ? Number(x.value) : null; });
      olcumSonu();
    };
  }

  /** Her şey bitti: kaydet, iki oyunu birleştir ve tek sertifika göster. */
  function olcumSonu() {
    const biten = olcum;
    olcum = null;
    Depo.olcumKaydet(biten);
    const yeniRozet = biten.oyunlar.flatMap(Arayuz.insa.rozetIsle);
    const [a, b] = biten.oyunlar.map(x => x.oyuncular[0]);
    const toplam = {
      ad: 'Oyuncu', hucre: 'bitki', ikiHucre: true, bitti: true, puan: a.puan + b.puan,
      dogru: a.dogru + b.dogru, yanlis: a.yanlis + b.yanlis, hatalar: { ...a.hatalar, ...b.hatalar }
    };
    Arayuz.insa.sonucEkrani({
      oyuncular: [toplam], yeniRozet, baslik: 'Tamamladın, teşekkürler!', ustKisim: testOzeti(biten),
      yeniden: ['Sıradaki oyuncuya geç', () => { Depo.yeniOyuncu(); tanitim(); }]
    });
  }

  function testOzeti(o) {
    const on = Olcum.puan(o.on.cevaplar), son = Olcum.puan(o.son.cevaplar), fark = son.dogru - on.dogru;
    const satir = (ad, p) => `<div class="cubuk-satiri"><span>${ad}</span><div class="cubuk"><i style="width:${p.yuzde}%"></i></div><b>${p.dogru} / ${p.toplam}</b></div>`;
    const yorum = fark > 0 ? `Son testte ${fark} soru daha fazla bildin.`
      : fark === 0 ? 'İki testte de aynı sayıda soru bildin.' : 'Bu kez son testin daha düşük çıktı. Bu olabilir, organellere göz atıp yeniden oynayabilirsin.';
    return `<div class="test-ozeti"><h2>Test sonuçların</h2>${satir('Ön test', on)}${satir('Son test', son)}<p>${yorum}</p></div>
      <h3>Oyundaki başarın</h3>`;
  }

  ekranlar.olcum = tanitim;
})();
