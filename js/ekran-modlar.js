/*
 * ekran-modlar.js — Kısa modların ekranları: Hasta Hücre, Zamana Karşı, Günün Görevi ve Sana Özel Tekrar.
 * Kurallar modlar.js dosyasındadır.
 */
(() => {
  const { $, $$, goster, duyur, rastgele, pencere, rozetListesi, cubuk, ekranlar } = Arayuz;
  const CIKIS = { oyunda: true, cikis: 'Bu oyun yarım kalır ve sonuçları kaydedilmez.' };
  const soz = tur => rastgele(Arayuz.icerik().karakter[tur]);

  /**
   * Bütün kısa modların ortak bitiş ekranı.
   * yanlislar: tekrar gösterilecek organel kimlikleri (hiç soru cevaplanmadıysa null), ek: başlığın altına eklenecek bölüm
   */
  function modSonu({ baslik, sayi, metin, yanlislar, yeniRozet, ek = '', duygu = 'mutlu', kutla = true, yeniden }) {
    const tekil = [...new Set(yanlislar || [])];
    goster(`<div class="mod-sonu">
      <div class="mod-sonuc">${Cizimler.sito(duygu)}<div><h1>${baslik}</h1><p class="sayi-dev">${sayi}</p></div></div>
      <p class="buyuk">${metin}</p>${ek}
      ${yeniRozet.length ? `<h2>Yeni rozetlerin</h2>${rozetListesi(Arayuz.icerik().rozetler.filter(r => yeniRozet.includes(r.id)), yeniRozet)}` : ''}
      ${tekil.length ? `<h2>Bunlara tekrar bak</h2><ul class="tekrar iki-sutun">${tekil.map(id => {
        const x = Oyun.organel(id);
        return `<li>${Cizimler.organel(id)}<div><b>${x.ad}</b><p>${x.bilgi}</p></div></li>`;
      }).join('')}</ul>` : yanlislar ? '<p><b>Hiç yanlış yapmadın!</b></p>' : ''}
      <div class="dugmeler">${yeniden ? `<button type="button" class="ana-dugme" id="yeniden">${yeniden[0]}</button>` : ''}
        <button type="button" class="${yeniden ? 'ikinci-dugme' : 'ana-dugme'}" id="anaya">Ana ekrana dön</button></div></div>`, 'sayfa');
    if (yeniden) $('#yeniden').onclick = yeniden[1];
    $('#anaya').onclick = ekranlar.ana;
    Ses.cal(yeniRozet.length ? 'rozet' : kutla ? 'bitis' : 'kayip');
    if (kutla) Efekt.konfeti();
    duyur(`${baslik}. ${sayi}`);
  }
  Arayuz.modSonu = modSonu;
  const gorevMi = g => (g?.bitince ? g : null);   // düğmeden açılınca tıklama olayı gelir, görev değildir

  /* ---------- Soru turu: Günün Görevi ve Sana Özel Tekrar aynı ekranı kullanır ---------- */

  function soruTuru(ad, sorular, bitince) {
    const cevaplar = [];
    function goster_() {
      const n = cevaplar.length, s = sorular[n];
      goster(`<p class="tur-adi">${ad}, soru ${n + 1} / ${sorular.length}</p>${cubuk('İlerleme', n, sorular.length)}
        <p class="gorev">${s.metin}</p>
        <div class="siklar">${s.secenekler.map(x => `<button type="button" class="sik" data-id="${x.id}">${s.tur === 'yer' ? '' : Cizimler.organel(x.id)}<span>${x.ad}</span></button>`).join('')}</div>
        <div id="geri-bildirim"></div>`, 'test', CIKIS);
      duyur(s.metin);
      $$('.sik').forEach(b => { b.onclick = () => {
        const dogru = b.dataset.id === s.dogru, o = Oyun.organel(s.organel);
        cevaplar.push({ organel: s.organel, secilen: b.dataset.id, dogru: dogru ? 1 : 0 });
        $$('.sik').forEach(x => { x.disabled = true; x.classList.toggle('dogru', x.dataset.id === s.dogru); });
        if (!dogru) b.classList.add('yanlis');
        Ses.cal(dogru ? 'dogru' : 'yanlis');
        const karsi = !dogru && s.tur !== 'yer';
        $('#geri-bildirim').innerHTML = `<div class="sonuc ${dogru ? 'dogru' : 'yanlis'}">${Cizimler.sito(dogru ? 'mutlu' : 'uzgun')}
          <div><h2>${dogru ? soz('dogru') : `Doğrusu: ${s.secenekler.find(x => x.id === s.dogru).ad}`}</h2><p>${s.tur === 'yer' && o.neden ? o.neden : o.bilgi}</p></div>
          <div class="dugmeler"><button type="button" class="ana-dugme" id="devam">${cevaplar.length === sorular.length ? 'Sonucu gör' : 'Sonraki soru'}</button>
          ${karsi ? '<button type="button" class="ikinci-dugme" id="karsilastir">İkisini karşılaştır</button>' : ''}</div></div>`;
        if (karsi) $('#karsilastir').onclick = () => Arayuz.karsilastirPenceresi(s.organel, b.dataset.id);
        $('#devam').onclick = () => cevaplar.length === sorular.length ? bitince(cevaplar) : goster_();
        $('#devam').focus({ preventScroll: true });
        $('#geri-bildirim').scrollIntoView({ block: 'nearest' });
        duyur($('#geri-bildirim h2').textContent);
      }; });
    }
    goster_();
  }
  const yanlislari = c => c.filter(x => !x.dogru).map(x => x.organel);
  Arayuz.soruTuru = soruTuru;

  ekranlar.gun = () => {
    const tarih = Modlar.bugun();
    if (Depo.profil().gun.son === tarih) { gunSonucu(tarih, [], []); return; }
    soruTuru('Günün Görevi', Modlar.gununSorulari(tarih), cevaplar => {
      const sonuc = cevaplar.map(c => c.dogru), d = sonuc.filter(Boolean).length, seri = Depo.gunKaydet(tarih, sonuc);
      const { yeniRozet } = Depo.denemeKaydet({ mod: 'gun', seviye: 'karma', skor: d, puan: d * 10, cevaplar, rozetler: seri >= 3 ? ['gunluk'] : [] });
      gunSonucu(tarih, yanlislari(cevaplar), yeniRozet);
    });
  };

  function gunSonucu(tarih, yanlislar, yeniRozet) {
    const { sonuc, seri } = Depo.profil().gun, d = sonuc.filter(Boolean).length;
    modSonu({
      baslik: 'Günün Görevi tamam', sayi: `${d} / 5`, yeniRozet, duygu: d >= 3 ? 'mutlu' : 'normal', kutla: d >= 3,
      // Gün içinde tekrar açılırsa hangi sorunun yanlış olduğu artık bilinmez; bugünün sorularından yeniden bulunur.
      yanlislar: yanlislar.length ? yanlislar : Modlar.gununSorulari(tarih).filter((_, i) => !sonuc[i]).map(s => s.organel),
      metin: seri > 1 ? `${seri} gün üst üste oynadın. Yarın yeni 5 soru gelecek.` : 'Yarın yeni 5 soru gelecek. Her gün oynarsan serin büyür.',
      ek: `<div class="gun-sonuc" role="img" aria-label="5 sorunun ${d} tanesi doğru">${sonuc.map(x => `<i class="${x ? 'd' : 'y'}"></i>`).join('')}</div>
        <p><button type="button" class="ikinci-dugme" id="paylas">Sonucumu arkadaşıma gönder</button> <span id="paylas-notu" role="status"></span></p><textarea id="paylas-metni" readonly hidden rows="4" aria-label="Paylaşılacak metin"></textarea>`
    });
    $('#paylas').onclick = async () => {
      const metin = Modlar.gunMetni(tarih, sonuc, seri, location.protocol === 'file:' ? '' : location.origin + location.pathname);
      try {
        if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ text: metin }); return; }
        await navigator.clipboard.writeText(metin);
        $('#paylas-notu').textContent = 'Kopyalandı, istediğin yere yapıştır.';
      } catch (e) {
        if (e.name === 'AbortError') return;   // paylaşma penceresi kapatıldı
        $('#paylas-notu').textContent = 'Buradan kopyalayabilirsin:';
        $('#paylas-metni').hidden = false;
        $('#paylas-metni').value = metin;
        $('#paylas-metni').select();
      }
    };
  }

  ekranlar.tekrar = () => {
    const idler = Modlar.zayiflar(Depo.profil().ustalik), { seviye } = Depo.ayar();
    if (!idler.length) { ekranlar.ana(); return; }
    soruTuru('Sana özel tekrar', Modlar.tekrarSorulari(idler, seviye), cevaplar => {
      const d = cevaplar.filter(c => c.dogru).length;
      const { yeniRozet } = Depo.denemeKaydet({ mod: 'tekrar', seviye, skor: d, puan: d * 5, cevaplar });
      const kalan = Modlar.zayiflar(Depo.profil().ustalik);
      modSonu({
        baslik: 'Tekrar bitti', sayi: `${d} / ${cevaplar.length}`, yanlislar: yanlislari(cevaplar), yeniRozet, kutla: d >= cevaplar.length / 2,
        metin: kalan.length ? `Biraz daha çalışman iyi olur: ${kalan.map(id => Arayuz.adlar()[id]).join(', ')}.` : 'Zorlandığın organel kalmadı!',
        yeniden: kalan.length ? ['Bir tur daha', ekranlar.tekrar] : null
      });
    });
  };

  /* ---------- Zamana Karşı ---------- */

  ekranlar.zaman = gorev => {
    gorev = gorevMi(gorev);
    const { seviye } = Depo.ayar(), z = Modlar.zamanBaslat(seviye);
    let son = performance.now(), bekle = 3, bitti = false, no;
    goster(`<div class="zaman-ust"><div class="saat" id="saat" role="timer"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle id="saat-dolu" cx="50" cy="50" r="44" pathLength="100"/></svg><b id="kalan">60</b></div>
        <div><p class="sayi-dev" id="puan">0</p><p id="seri" class="seri-yazi"></p></div></div>
      <p class="gorev" id="metin">Hazır ol: 3</p><div class="siklar dortlu" id="siklar"></div>
      <p class="kucuk" id="kural">Doğru cevap başta ${Modlar.EK_SURE} saniye kazandırır, sonra bu süre azalır. Yanlış cevap ${Modlar.CEZA} saniye götürür.</p>`, 'zaman', { ...CIKIS, kapaninca: () => { bitti = true; cancelAnimationFrame(no); } });

    function yeniSoru() {
      const s = Modlar.zamanSoru(z);
      $('#metin').textContent = s.metin;
      $('#siklar').innerHTML = s.secenekler.map(x => `<button type="button" class="sik" data-id="${x.id}">${Cizimler.organel(x.id)}<span>${Arayuz.adlar()[x.id]}</span></button>`).join('');
      $$('.sik').forEach(b => { b.onclick = () => {
        if (z.kilit || bitti) return;
        const dogru = Modlar.zamanCevap(z, b.dataset.id);
        z.kilit = true;
        b.classList.add(dogru ? 'dogru' : 'yanlis');
        if (!dogru) $(`.sik[data-id=${s.dogru}]`).classList.add('dogru');
        Ses.cal(dogru ? 'dogru' : 'yanlis');
        Efekt.ucanYazi(dogru ? `+${z.sonPuan}` : `−${Modlar.CEZA} sn`, b);
        $('#puan').textContent = z.puan;
        $('#seri').textContent = z.seri >= 2 ? `${z.seri} doğru üst üste` : '';
        setTimeout(() => { z.kilit = false; if (!bitti) yeniSoru(); }, dogru ? 350 : 1100);
      }; });
    }

    function dongu(an) {
      const dt = Math.min(.25, (an - son) / 1000);
      son = an;
      // Çıkış penceresi açıkken ya da yanlış cevabın doğrusu gösterilirken süre işlemez.
      if (!pencere.open && !z.kilit) {
        if (bekle > 0) {
          const once = Math.ceil(bekle);
          bekle -= dt;
          if (bekle <= 0) { Ses.cal('dalga'); yeniSoru(); }
          else if (Math.ceil(bekle) !== once || once === 3) $('#metin').textContent = `Hazır ol: ${Math.ceil(bekle)}`;
        } else {
          const once = Math.ceil(z.kalan);
          z.kalan -= dt;
          if (z.kalan <= 5 && Math.ceil(z.kalan) !== once) Ses.cal('saat');
          if (z.kalan <= 0) { bit(); return; }
        }
        $('#kalan').textContent = Math.ceil(z.kalan);
        $('#saat').classList.toggle('az', z.kalan <= 10);
        $('#saat-dolu').style.strokeDasharray = `${Math.min(100, 100 * z.kalan / Modlar.SURE)} 100`;
      }
      no = requestAnimationFrame(dongu);
    }
    function bit() {
      bitti = true;
      const d = z.cevaplar.filter(c => c.dogru).length;
      const { yeniRozet, rekorMu, rekor } = Depo.denemeKaydet({ mod: gorev ? 'hikaye' : 'zaman', seviye, skor: z.puan, puan: Math.round(z.puan / 4), cevaplar: z.cevaplar, rozetler: z.puan >= 200 ? ['simsek'] : [] });
      if (gorev) { gorev.bitince({ puan: z.puan, yeniRozet }); return; }
      modSonu({
        baslik: rekorMu ? 'Yeni rekor!' : 'Süre doldu!', sayi: `${z.puan} puan`, yanlislar: z.cevaplar.length ? yanlislari(z.cevaplar) : null, yeniRozet, kutla: d >= 5, duygu: d >= 5 ? 'mutlu' : 'normal',
        metin: `${z.cevaplar.length} sorunun ${d} tanesini bildin, en uzun serin ${z.enIyiSeri}. En iyi skorun ${rekor} puan.`, yeniden: ['Yeniden dene', ekranlar.zaman]
      });
    }
    no = requestAnimationFrame(t => { son = t; dongu(t); });
  };

  /* ---------- Hasta Hücre ---------- */

  ekranlar.hasta = gorev => {
    gorev = gorevMi(gorev);
    const { seviye } = Depo.ayar(), tur = Modlar.vakaTuru(seviye).slice(0, gorev?.ayar.vaka || 5), cevaplar = [];
    let n = 0, puan = 0;

    function vakaGoster() {
      const v = tur[n], bitti = v.cozuldu !== null, o = Oyun.organel(v.organel);
      const varOlan = Arayuz.icerik().organeller.filter(x => x[v.hucre]).map(x => x.id);
      goster(`<div class="vaka-ust"><p class="tur-adi">Vaka ${n + 1} / ${tur.length}, ${Arayuz.HUCRE_ADI[v.hucre].toLocaleLowerCase('tr')}</p><p class="puan">${puan} puan</p></div>
        <div class="vaka-hucre ${bitti ? 'iyilesti' : 'hasta'}" id="vaka-hucre">${Cizimler.hucre(v.hucre, varOlan, Arayuz.adlar(), { secilir: !bitti, calisir: bitti, elenen: v.elenen, yeni: bitti ? v.organel : null })}</div>
        <section class="dosya"><h1>${v.ad}</h1>
          <ol class="belirtiler">${v.belirtiler.map((b, i) => i < v.acik || bitti ? `<li>${b}</li>` : '').join('')}</ol>
          <div id="vaka-alt">${bitti ? `<div class="sonuc ${v.cozuldu ? 'dogru' : 'yanlis'}">${Cizimler.organel(v.organel)}<div>
              <h2>${v.cozuldu ? `Teşhis doğru! +${v.puan} puan` : `Bozulan organel: ${o.ad}`}</h2><p>${v.tani} ${o.bilgi}</p></div>
              <div class="dugmeler"><button type="button" class="ana-dugme" id="devam">${n + 1 === tur.length ? 'Sonucu gör' : 'Sıradaki vaka'}</button></div></div>`
          : `${v.elenen.length ? `<p class="elendi-notu"><b>${Oyun.organel(v.elenen[0]).ad} değilmiş.</b> Onun işi şu: ${Oyun.organel(v.elenen[0]).ozet} Bir hakkın daha var.</p>` : '<p>Hangi organel bozulmuş? Hücrenin üzerinde ona dokun.</p>'}
            ${v.acik < 3 ? `<button type="button" class="ikinci-dugme" id="belirti">Bir belirti daha göster (${Modlar.VAKA_PUANI[v.acik - 1]} yerine ${Modlar.VAKA_PUANI[v.acik]} puan)</button>` : ''}`}</div></section>`, 'vaka', CIKIS);

      if (bitti) {
        $('#devam').onclick = () => { if (++n < tur.length) vakaGoster(); else bit(); };
        $('#devam').focus({ preventScroll: true });
        $('#vaka-alt').scrollIntoView({ block: 'nearest' });
        return;
      }
      if ($('#belirti')) $('#belirti').onclick = () => { v.acik++; Ses.cal('tik'); vakaGoster(); };
      Arayuz.hucreTiklama($('#vaka-hucre'), id => {
        if (v.elenen.includes(id)) return;
        const sonuc = Modlar.teshis(v, id);
        // Her vaka için bir cevap kaydedilir: ilk seçim.
        if (cevaplar.length === n) cevaplar.push({ organel: v.organel, secilen: id, dogru: sonuc === 'dogru' ? 1 : 0 });
        Ses.cal(sonuc === 'dogru' ? 'dogru' : 'yanlis');
        puan += v.puan || 0;
        vakaGoster();
        duyur(sonuc === 'dogru' ? 'Teşhis doğru' : sonuc === 'bitti' ? `Bozulan organel ${o.ad}` : 'Bu değil, bir hakkın daha var');
      });
    }

    function bit() {
      const c = tur.filter(v => v.cozuldu).length;
      const { yeniRozet, rekorMu } = Depo.denemeKaydet({ mod: gorev ? 'hikaye' : 'hasta', seviye, skor: puan, puan, cevaplar, rozetler: c === tur.length && !gorev ? ['dedektif'] : [] });
      if (gorev) { gorev.bitince({ cozulen: c, yeniRozet }); return; }
      modSonu({
        baslik: rekorMu ? 'Yeni rekor!' : c === tur.length ? 'Bütün hücreler iyileşti!' : 'Muayene bitti', sayi: `${c} / ${tur.length} vaka`, yanlislar: yanlislari(cevaplar), yeniRozet,
        kutla: c >= 3, duygu: c >= 3 ? 'mutlu' : 'normal', metin: `${puan} puan topladın. Ne kadar az belirtiyle çözersen o kadar çok puan alırsın.`, yeniden: ['Yeni hastalar gelsin', ekranlar.hasta]
      });
    }
    vakaGoster();
  };
})();
