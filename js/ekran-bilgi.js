/*
 * ekran-bilgi.js — Bilgi sayfaları: organel koleksiyonu, karşılaştırma, proje hakkında ve kayıtlar.
 */
(() => {
  const { $, $$, goster, pencereAc, ekranlar } = Arayuz;
  const USTALIK = ['Henüz açılmadı', 'Tanıştın', 'İyi biliyorsun', 'Ustasın'];

  /* ---------- Organeller: koleksiyon ve karşılaştırma ---------- */

  ekranlar.organeller = () => {
    const { organeller, karsilastirmalar } = Arayuz.icerik(), { ustalik } = Depo.profil();
    const duzey = id => Modlar.ustalik(ustalik[id]);
    const acik = organeller.filter(o => duzey(o.id) > 0).length;
    const secenek = secili => organeller.map(o => `<option value="${o.id}" ${o.id === secili ? 'selected' : ''}>${o.ad}</option>`).join('');

    goster(`<h1>Organel koleksiyonun</h1>
      <p class="buyuk">Bir organeli herhangi bir oyunda doğru bilince kartı renklenir ve gizli bilgisi açılır. Şu ana kadar ${acik} / ${organeller.length} kart açtın. Resme dokunursan organeli 3B inceleyebilirsin.</p>
      <ul class="koleksiyon">${organeller.map(o => {
        const d = duzey(o.id), u = ustalik[o.id];
        return `<li class="${d ? 'acik' : 'kapali'}">
          <button type="button" class="k-resim" data-3b="${o.id}" aria-label="${o.ad}, 3B incele">${Cizimler.organel(o.id)}</button>
          <div><h2>${o.ad}</h2>
          <p class="ustalik" aria-label="Ustalık: ${USTALIK[d]}">${[1, 2, 3].map(i => `<i class="${i <= d ? 'dolu' : ''}"></i>`).join('')}<span>${USTALIK[d]}${u ? `, ${u.d} doğru ${u.y} yanlış` : ''}</span></p>
          <p class="nerede"><span class="${o.bitki ? 'bitki' : 'yok'}">Bitkide ${o.bitki ? 'var' : 'yok'}</span> <span class="${o.hayvan ? 'hayvan' : 'yok'}">Hayvanda ${o.hayvan ? 'var' : 'yok'}</span></p>
          <p>${o.bilgi}</p>${o.neden ? `<p>${o.neden}</p>` : ''}
          ${d ? `<p class="gizli-bilgi"><b>Biliyor muydun?</b> ${o.sasirtici}</p>` : '<p class="gizli-bilgi kilitli">Gizli bilgiyi açmak için bu organeli bir oyunda doğru bil.</p>'}</div></li>`;
      }).join('')}</ul>
      <section id="karsilastirma"><h2>Karıştırdıklarını karşılaştır</h2>
        <p>En sık karışan ikililerden birini seç ya da kendi ikilini oluştur.</p>
        <div class="ikililer">${karsilastirmalar.map((k, i) => `<button type="button" data-ikili="${i}">${k.ikili.map(id => Cizimler.organel(id)).join('')}<span>${k.ikili.map(id => Arayuz.adlar()[id]).join(Dil.dil() === 'en' ? ' and ' : ' ve ')}</span></button>`).join('')}</div>
        <div class="kendi-ikilin"><label>1. organel <select id="k1">${secenek('mitokondri')}</select></label><label>2. organel <select id="k2">${secenek('kloroplast')}</select></label></div>
        <div id="karsi-sonuc"></div></section>
      <p class="kucuk">Çekirdek, hücrenin temel bir bölümüdür; pek çok kaynakta organellerden ayrı ele alınır. Oyunda kolaylık olsun diye diğerleriyle birlikte yer alır. Çizimler gerçek boyutları ve renkleri göstermez.</p>
      <button type="button" class="ana-dugme" id="anaya">Ana ekrana dön</button>`, 'sayfa');

    $$('[data-3b]').forEach(b => { b.onclick = () => ekranlar.mikroskop(b.dataset['3b']); });
    const ciz = () => {
      const [a, b] = [$('#k1').value, $('#k2').value];
      $('#karsi-sonuc').innerHTML = a === b ? '<p>İki farklı organel seç.</p>' : Arayuz.karsilastirma(a, b);
      $$('[data-ikili]').forEach(d => { const i = karsilastirmalar[d.dataset.ikili].ikili; d.setAttribute('aria-pressed', i.includes(a) && i.includes(b) && a !== b); });
    };
    $('#k1').onchange = $('#k2').onchange = ciz;
    $$('[data-ikili]').forEach(d => { d.onclick = () => {
      [$('#k1').value, $('#k2').value] = karsilastirmalar[d.dataset.ikili].ikili;
      ciz();
      $('#karsi-sonuc').scrollIntoView({ block: 'nearest' });
    }; });
    ciz();
    $('#anaya').onclick = ekranlar.ana;
  };

  /* ---------- Proje hakkında (jüri ve öğretmenler için) ---------- */

  ekranlar.proje = () => {
    const { organeller } = Arayuz.icerik();
    const kart = organeller.reduce((n, o) => n + o.gorevler.ortaokul.length + o.gorevler.lise.length, 0);
    goster(`<article class="yazi"><h1>Proje hakkında</h1>
      <p class="buyuk">Organelya, hücrenin organellerini ve bitki ile hayvan hücresi arasındaki farkları oyunla öğretmek için hazırlanmış bir biyoloji projesidir.</p>
      <h2>Cevabını aradığımız soru</h2>
      <p>Bu oyunu oynayan öğrencilerin organel bilgisi, oyundan sonra artıyor mu?</p>
      <h2>Oyun nasıl öğretiyor?</h2>
      <ul class="sartlar">
        <li><b>Adını değil, işini sorar.</b> Kartta organelin adı yazmaz. Oyuncu görevi okuyup organeli kendisi bulur.</li>
        <li><b>Tuzak kartlarla farkı öğretir.</b> Oyuncu organelin kendi hücresinde olup olmadığına da karar verir.</li>
        <li><b>Yanlışı hemen açıklar.</b> Yanlış bilinen kart, farklı bir ipucuyla geri gelir.</li>
        <li><b>Zorlanılan konuyu hatırlar.</b> Oyun, en çok yanlış yapılan organeller için özel bir tekrar hazırlar.</li>
      </ul>
      <p>Ortaokul ve lise için ayrı hazırlanmış ${kart} görev kartı ve ${Modlar.vakalar().length} hasta hücre vakası var.</p>
      <h2>Arkadaşlarınla paylaş</h2>
      <p>Bu kodu telefon kamerasıyla okutan herkes oyunu açabilir. Sınıfta tahtaya yansıtabilir ya da afişe koyabilirsin.</p>
      <button type="button" class="ikinci-dugme" id="qr-ac">QR kodu göster</button>
      <h2>Nasıl ölçüyoruz?</h2>
      <p>Katılımcı önce 10 soruluk ön testi çözer. Sonra bitki ve hayvan hücresini kurar. Ardından aynı 10 soruyu farklı sırayla yeniden çözer ve 4 maddelik bir ankete katılır. İki testin puanları karşılaştırılır.</p>
      <p><b>Sınırlılıklar:</b> Karşılaştırma grubu yoktur ve son test oyundan hemen sonra yapılır. Bu yüzden sonuçlar öğrenmenin kalıcı olduğunu ya da oyunun başka bir yöntemden daha iyi olduğunu tek başına göstermez.</p>
      <button type="button" class="ikinci-dugme" data-git="olcum">Ölçüm modunu aç</button>
      <h2>Gizlilik</h2>
      <p>Ad, okul ya da e-posta istenmez. Sonuçlar rastgele bir kodla, yalnızca oyunun oynandığı cihazda saklanır ve internete gönderilmez.</p>
      <button type="button" class="ikinci-dugme" data-git="kayit">Bu cihazdaki kayıtlar</button>
      <h2>Yapay zekâ kullanımı</h2>
      <p>Oyunun kodu, çizimleri ve soru, vaka, test ve anket metinlerinin ilk hâli bir yapay zekâ aracının (Claude) yardımıyla hazırlandı. İngilizce çeviri de aynı araçla yapıldı.</p>
      <h2>Oyun ile gerçek arasındaki fark</h2>
      <p>Virüs Savunması'nda organeller virüslere karşı savaşır. Gerçekte insanda bu savunmayı bağışıklık sistemi hücreleri yapar. Organellerin oyundaki güçleri, hücredeki gerçek görevlerinden esinlenerek seçildi.</p>
      <p>Ribozom Yolculuğu'nda ribozom hücrenin içinde uçar. Gerçekte amino asitler ribozoma taşınır ve protein, keseciklerle organelden organele gider. Oyun bu yolu bir yolculuk olarak anlatır.</p>
      <p>3B modeller bu proje için formüllerle oluşturuldu. Renkler, boyutlar ve oranlar öğretmek için seçildi, gerçek bir mikroskop görüntüsü değildir.</p>
      <button type="button" class="ana-dugme" id="anaya">Ana ekrana dön</button></article>`, 'sayfa');
    Arayuz.gitBagla(Arayuz.ekran);
    $('#qr-ac').onclick = () => pencereAc(`<h2>Kamerayla okut, oyna</h2>${Cizimler.qr()}<p class="qr-adres">pokerfaceerza.github.io/organelya</p>`, [['Kapat', null]], 'qr-pencere');
    $('#anaya').onclick = ekranlar.ana;
  };

  /* ---------- Öğretmen kontrol sayfası: adresin sonuna ?kontrol=1 eklenince açılır ----------
     Testin cevaplarını da içerdiği için sitede bu sayfaya giden bir düğme yoktur. */

  ekranlar.kontrol = () => {
    const { organeller, karsilastirmalar } = Arayuz.icerik(), ad = id => Oyun.organel(id).ad;
    const madde = html => `<li><i class="kutu" aria-hidden="true"></i><span>${html}</span></li>`;
    const liste = maddeler => `<ul class="kontrol">${maddeler.map(madde).join('')}</ul>`;
    const seviyeler = Object.entries(Arayuz.SEVIYE_ADI);
    goster(`<h1>Öğretmen kontrol sayfası</h1>
      <p class="buyuk">Oyundaki bütün bilgiler ve cevapları burada. Doğru olanların kutusunu işaretleyin, yanlış ya da belirsiz olanların yanına not düşün.</p>
      <p><b>Dikkat:</b> Ön test ve son testin cevapları da bu sayfada. Bağlantıyı katılımcılarla paylaşmayın.</p>
      <button type="button" class="ana-dugme" id="yazdir">Yazdır</button>
      <h2>Organel bilgileri ve görev kartları</h2>
      ${organeller.map(o => `<section class="kontrol-organel"><h3>${o.ad}</h3>
        ${liste([`<b>Hücre:</b> ${o.bitki && o.hayvan ? 'bitki ve hayvan' : o.bitki ? 'yalnızca bitki' : 'yalnızca hayvan'}. <b>Zar:</b> ${o.zar.toLocaleLowerCase('tr')}. <b>Benzetme:</b> ${o.benzetme.toLocaleLowerCase('tr')}.`,
          `<b>Kısa görev:</b> ${o.ozet}`, `<b>Bilgi:</b> ${o.bilgi}${o.neden ? ` ${o.neden}` : ''}`, `<b>Gizli bilgi:</b> ${o.sasirtici}`, `<b>İpucu:</b> ${o.ipucu}`, ...o.yapi.map(y => `<b>3B modelde ${y.ad}:</b> ${y.is}`)])}
        ${seviyeler.map(([s, yazi]) => `<h4>${yazi} kartları</h4>${liste(o.gorevler[s])}`).join('')}</section>`).join('')}
      <h2>Karşılaştırmalar</h2>${liste(karsilastirmalar.map(k => `<b>${k.ikili.map(ad).join(' ve ')}:</b> ${k.fark}`))}
      <h2>Hasta hücre vakaları</h2>${seviyeler.map(([s, yazi]) => `<h3>${yazi}</h3>${liste(Modlar.vakalar().filter(v => v.seviye === s).map(v =>
        `<b>${v.ad}</b> (${v.hucre === 'bitki' ? 'bitki' : 'hayvan'} hücresi). ${v.belirtiler.join(' ')} <b>Cevap: ${ad(v.organel)}.</b> ${v.tani}`))}`).join('')}
      <h2>Protein Fabrikası siparişleri</h2>${liste(Arayuz.icerik().siparisler.map(x => `<b>${x.ad}</b> (${x.seviye.map(v => Arayuz.SEVIYE_ADI[v].toLocaleLowerCase('tr')).join(', ')}). ${x.is} <b>Yol: ${x.yol.map(d => Arayuz.icerik().duraklar[d].ad).join(' → ')}.</b> ${x.son}`))}
      ${liste(Object.values(Arayuz.icerik().duraklar).filter(d => d.oldu).map(d => `<b>${d.ad}:</b> ${d.oldu}`))}
      <h2>Bölünme Laboratuvarı</h2><h3>Mitoz</h3>${liste(Arayuz.icerik().bolunme.mitoz.map(e => `<b>${e.ad}:</b> ${e.is}`))}
      <h3>Mayoz</h3>${liste(Arayuz.icerik().bolunme.mayoz.map(e => `<b>${e.ad}:</b> ${e.is}`))}
      <h3>Sorular</h3>${liste([...Arayuz.icerik().bolunme.olaylar.map(o => `${o.metin} <b>Cevap: ${o.evre}.</b>`), ...Arayuz.icerik().bolunme.karsilastir.map(k => `${k.soru} <b>Cevap: ${k.dogru}.</b> Diğer şıklar: ${k.yanlis.join(', ')}.`),
        `Kromozom sayıları (2n): ${Arayuz.icerik().bolunme.canlilar.map(c => `${c.ad} ${c.n}`).join(', ')}.`])}
      <h2>Hücre Çeşitleri</h2>${Arayuz.icerik().hucreler.map(c => `<h3>${c.ad}</h3>${liste([`<b>Kısa:</b> ${c.kisa} <b>Boyut:</b> ${c.boyut} <b>Soru tanımı:</b> ${c.tanim}`, ...c.ozellik.map(o => o.metin),
        `<b>Bol bulunur:</b> ${c.bol.map(o => Oyun.organel(o).ad).join(', ') || '-'}. <b>Bulunmaz:</b> ${c.yok.map(o => Oyun.organel(o).ad).join(', ') || '-'}.`, `<b>Biliyor muydun:</b> ${c.sasirtici}`])}`).join('')}
      <h2>Hikâye modu metinleri</h2>${liste(Arayuz.icerik().hikaye.map((b, i) => `<b>${i + 1}. ${b.ad}:</b> ${b.giris} <i>Görev:</i> ${b.gorev} <i>Bitince:</i> ${b.cikis}`))}
      <h2>Virüs Savunması'ndaki özel güçler</h2>${liste(Object.values(Savunma.OZEL_GUC).map(g => `<b>${g.ad}:</b> ${g.is}`))}
      <h2>Ön test ve son test</h2>${seviyeler.map(([s, yazi]) => `<h3>${yazi}</h3>${liste(Olcum.sorular(s).map(x => `${x.soru} <b>Cevap: ${x.dogru}.</b> Diğer şıklar: ${x.yanlis.join(', ')}.`))}`).join('')}
      <h2>Anket</h2>${liste(Olcum.anket().maddeler)}`, 'sayfa kontrol-sayfasi');
    $('#yazdir').onclick = () => print();
  };

  /* ---------- Kayıtlar (öğretmen / araştırma için) ---------- */

  function indirMetin(metin, ad) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([metin], { type: 'text/csv;charset=utf-8' }));
    a.download = ad;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  ekranlar.kayit = () => {
    const oyunlar = Depo.oyunlar(), denemeler = Depo.denemeler(), olcumler = Depo.olcumler();
    // Öğrenmeyi ölçmek için organel başına İLK cevaplara bakılır, tekrar soruları sayılmaz.
    const ilk = oyunlar.flatMap(o => o.cevaplar).filter(c => !c.tekrar);
    const satirlar = Arayuz.icerik().organeller.map(o => {
      const c = ilk.filter(x => x.organel === o.id), d = c.filter(x => x.dogru).length;
      return { o, n: c.length, d, y: c.length ? Math.round(100 * d / c.length) : 0 };
    });
    // Ortalamaya yalnızca her oyuncunun ilk ölçümü girer; daha önce oynamış olanlar da sayılmaz.
    const temiz = olcumler.filter(o => !o.oncekiOlcum && !o.oncekiOyun);
    const oranHucre = y => `<td><div class="oran"><i style="width:${y}%"></i></div><span>%${y}</span></td>`;
    // Ortaokul ve lise farklı sorular çözdüğü için ortalamaları ayrı tablolarda gösterilir.
    const seviyeTablosu = seviye => {
      const grup = temiz.filter(o => o.seviye === seviye);
      if (!grup.length) return '';
      const ort = (t, konu) => Math.round(grup.reduce((n, o) => n + Olcum.puan(o[t], konu).yuzde, 0) / grup.length);
      return `<h3>${Arayuz.SEVIYE_ADI[seviye]}, ${grup.length} kişi</h3>
        <table class="olcum-tablo"><thead><tr><th>Bölüm</th><th>Ön test</th><th>Son test</th></tr></thead><tbody>${
          [['Tüm sorular'], ['Organel görevleri', 'gorev'], ['Bitki-hayvan farkı', 'hucre_farki']].map(([ad, konu]) =>
            `<tr><th scope="row">${ad}</th>${oranHucre(ort('on', konu))}${oranHucre(ort('son', konu))}</tr>`).join('')}</tbody></table>`;
    };
    // [düğme yazısı, dosya adı, içeriği üreten işlev]
    const dosyalar = [
      ...(olcumler.length ? [['Ölçüm sonuçları', 'organelya-olcumler.csv', Depo.olcumCsv], ['Test cevapları', 'organelya-test-cevaplari.csv', Depo.testCsv]] : []),
      ...(oyunlar.length ? [['Oyun özetleri', 'organelya-oyunlar.csv', Depo.oyunCsv], ['Oyun cevapları', 'organelya-cevaplar.csv', Depo.cevapCsv]] : []),
      ...(denemeler.length ? [['Diğer modlar', 'organelya-diger-modlar.csv', Depo.denemeCsv]] : [])
    ];

    goster(`<h1>Kayıtlar</h1>
      <p class="buyuk">Biten oyunlar kimlik bilgisi olmadan, yalnızca bu cihazda saklanır. Buradan dosya olarak indirip analiz edebilirsin.</p>
      <section class="kod"><p>Şu anki oyuncu kodu: <b>${Depo.profil().kod}</b></p>
        <button type="button" class="ikinci-dugme" id="yeni-oyuncu">Yeni oyuncuya geç</button></section>
      ${olcumler.length ? `<h2>Ön test ve son test</h2>${seviyeTablosu('ortaokul')}${seviyeTablosu('lise')}
        <p>${olcumler.length} ölçüm kayıtlı. Ortalamalar ${temiz.length} kişiye dayanıyor: Oyunu daha önce oynamış veya testi ikinci kez çözmüş olanlar ortalamaya girmez, ama indirilen dosyada yer alır.</p>` : ''}
      ${oyunlar.length ? `<h2>Hücre İnşa Et'te ilk denemede doğru bilme oranı</h2>
        <table><thead><tr><th>Organel</th><th>Oran</th><th>Doğru / cevap</th></tr></thead><tbody>${satirlar.map(s =>
          `<tr><th scope="row">${s.o.ad}</th><td><div class="oran"><i style="width:${s.y}%"></i></div><span>${s.n ? `%${s.y}` : 'veri yok'}</span></td><td>${s.d} / ${s.n}</td></tr>`).join('')}</tbody></table>` : ''}
      ${dosyalar.length ? `<p>${oyunlar.length} hücre oyunu ve diğer modlardan ${denemeler.length} oyun kayıtlı.</p>
        <h2>CSV olarak indir</h2>
        <div class="dugmeler">${dosyalar.map(([yazi], i) => `<button type="button" class="${i ? 'ikinci-dugme' : 'ana-dugme'}" data-dosya="${i}">${yazi}</button>`).join('')}
          <button type="button" class="duz tehlike" id="sil">Kayıtları sil</button></div>`
      : '<p class="bos-durum">Henüz biten oyun yok. Bir oyun bittiğinde sonuçları burada görünür.</p>'}
      <button type="button" class="ikinci-dugme" id="anaya">Ana ekrana dön</button>`, 'sayfa');

    $('#anaya').onclick = ekranlar.ana;
    $('#yeni-oyuncu').onclick = () => pencereAc('<h2>Yeni oyuncuya geçilsin mi?</h2><p>Puan, rozetler, rekorlar ve koleksiyon sıfırlanır, yeni bir kod verilir. Biten oyunların kayıtları silinmez.</p>',
      [['Yeni oyuncuya geç', () => { Depo.yeniOyuncu(); ekranlar.kayit(); }], ['Vazgeç', null, 'ikinci-dugme']]);
    $$('[data-dosya]').forEach(b => { b.onclick = () => { const [, ad, uret] = dosyalar[b.dataset.dosya]; indirMetin(uret(), ad); }; });
    if ($('#sil')) $('#sil').onclick = () => pencereAc(`<h2>Bütün kayıtlar silinsin mi?</h2><p>${oyunlar.length + denemeler.length} oyunun ve ${olcumler.length} ölçümün sonuçları bu cihazdan kalıcı olarak silinir. Önce CSV dosyalarını indirdiğinden emin ol.</p>`,
      [['Vazgeç', null, 'ana-dugme'], ['Kayıtları sil', () => { Depo.kayitlariSil(); ekranlar.kayit(); }, 'ikinci-dugme']]);
  };
})();
