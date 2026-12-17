/*
 * ekran-macera.js — "Ribozom Yolculuğu"nun ekranı. Kurallar macera.js dosyasındadır.
 * Derinlik perspektifle çizilir: uzaktaki nesneler küçük ve merkeze yakın, yakındakiler büyük ve kenara doğrudur.
 * Organeller ve virüsler, uc-boyut.js'teki 3B modellerden üretilen resimlerdir.
 * Kontrol: parmakla ya da fareyle sürükle, veya ok tuşları / WASD.
 */
(() => {
  const { $, goster, duyur, pencere, pencereAc, ekranlar } = Arayuz;
  const F = 2.6;   // perspektif: z uzaklığındaki nesne F / (F + z) oranında küçülür
  const UFUK = .38, KAMERA = .32;   // kamera aracın biraz üstünde ve arkasında: ilerideki yol aracın üstünde görünür
  const AMINO_RENK = { kirmizi: '#FF4D6D', mavi: '#4D8BFF', sari: '#FFD23F', yesil: '#3DDC84' };
  const AMINO_SEKIL = { kirmizi: 'daire', mavi: 'ucgen', sari: 'kare', yesil: 'elmas' };   // renk körü oyuncular için şekil de farklı
  const ZEMIN = { cekirdek: ['#3A1F6B', '#140A2E'], sitoplazma: ['#5C1F3C', '#1A0812'], er: ['#6B1F4E', '#200716'], kapilar: ['#1F4F5C', '#071A20'], golgi: ['#6B4A12', '#1F1404'], zar: ['#5C2638', '#150609'] };
  const HALKA = { por: '#B79CFF', er: '#FF7AC0', golgi: '#FFCB4F' };
  const DUVAR = { cekirdek: '#9C7BFF', sitoplazma: '#FF7AA8', er: '#FF8AC8', kapilar: '#6FE0D0', golgi: '#FFCB4F', zar: '#FF9AA8' };
  const AD = { cekirdek: 'Çekirdekten çıkış', sitoplazma: 'Amino asit avı', er: 'Endoplazmik retikulum kanalı', kapilar: 'Organel kapıları', golgi: 'Golgi aygıtı', zar: 'Hücre zarı' };
  const ANLAT = {
    cekirdek: 'Çekirdekteki DNA\'dan proteinin tarifi kopyalandı. Porların içinden geçerek çekirdekten çık!',
    sitoplazma: 'Şimdi tarifteki sırayla amino asitleri topla. Üstteki sırayı izle. Virüslere çarpma!',
    er: 'Protein, endoplazmik retikulumun kanalında taşınıyor. Halkaların içinden geç!',
    kapilar: 'Kapıların üstünde organel adları var. Görev kartını oku ve doğru kapıdan geç!',
    golgi: 'Golgi aygıtında protein işlenip paketlenecek. Keselerin içinden geç ve keseciği yakala!',
    zar: 'Son adım: Keseciği hücre zarına ulaştır. Dışarıdan gelen virüslere dikkat!'
  };

  ekranlar.macera = () => {
    const { seviye } = Depo.ayar(), s = Macera.baslat(seviye), azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let resimler = {}, bitti = false, no, son = 0, g = 0, y = 0, tuval, c, efekt = [], toz = [], sarsinti = 0, mesaj = null, mesajSure = 0;

    goster(`<div class="mc-alan" id="mc-alan"><canvas id="mc-tuval" aria-hidden="true"></canvas>
        <div class="mc-ust"><span class="mc-asama" id="mc-asama"></span><span class="mc-can" id="mc-can" role="img"></span><span class="mc-puan" id="mc-puan"></span></div>
        <div class="mc-tarif" id="mc-tarif" role="img"></div>
        <div class="mc-soru" id="mc-soru" hidden aria-live="polite"></div>
        <div class="mc-mesaj" id="mc-mesaj" hidden></div>
        <p class="mk-ipucu mc-ipucu" id="mc-ipucu">Yönlendirmek için sürükle ya da ok tuşlarını kullan</p></div>`, 'macera',
    { oyunda: true, cikis: 'Yolculuk yarım kalır ve puanın kaydedilmez.', kapaninca: () => { bitti = true; cancelAnimationFrame(no); removeEventListener('keydown', tus); removeEventListener('keyup', tusBirak); } });

    tuval = $('#mc-tuval'); c = tuval.getContext('2d');
    const alan = $('#mc-alan');
    function boyutla() {
      const yogun = Math.min(2, devicePixelRatio || 1);
      g = alan.clientWidth; y = alan.clientHeight;
      tuval.width = g * yogun; tuval.height = y * yogun;
      c.setTransform(yogun, 0, 0, yogun, 0, 0);
    }
    const gozlem = new ResizeObserver(boyutla); gozlem.observe(alan); boyutla();
    toz = Array.from({ length: 70 }, () => ({ x: Math.random() * 6 - 3, y: Math.random() * 4 - 2, z: Math.random() * Macera.UZAK }));

    /* ---------- Kontroller ---------- */
    const olcek = () => Math.min(g, y * 1.5) * .46;
    function hedefle(e) {
      const k = alan.getBoundingClientRect();
      s.hedefX = Math.max(-1, Math.min(1, (e.clientX - k.left - g / 2) / olcek()));
      s.hedefY = Math.max(-.65, Math.min(.65, (e.clientY - k.top - y * UFUK) / olcek() - KAMERA));
      $('#mc-ipucu').classList.add('gitti');
    }
    alan.onpointerdown = e => { hedefle(e); try { alan.setPointerCapture(e.pointerId); } catch { /* izin yok */ } alan.onpointermove = hedefle; };
    alan.onpointerup = alan.onpointercancel = () => { alan.onpointermove = e => { if (e.pointerType === 'mouse') hedefle(e); }; };
    alan.onpointermove = e => { if (e.pointerType === 'mouse') hedefle(e); };
    const basili = new Set();
    function tus(e) {
      const k = { ArrowLeft: 'sol', ArrowRight: 'sag', ArrowUp: 'yukari', ArrowDown: 'asagi', a: 'sol', d: 'sag', w: 'yukari', s: 'asagi' }[e.key];
      if (!k || pencere.open) return;
      e.preventDefault(); basili.add(k); $('#mc-ipucu').classList.add('gitti');
    }
    function tusBirak(e) { basili.delete({ ArrowLeft: 'sol', ArrowRight: 'sag', ArrowUp: 'yukari', ArrowDown: 'asagi', a: 'sol', d: 'sag', w: 'yukari', s: 'asagi' }[e.key]); }
    addEventListener('keydown', tus); addEventListener('keyup', tusBirak);

    /* ---------- Göstergeler ---------- */
    setTimeout(() => $('#mc-ipucu')?.classList.add('gitti'), 9000);
    function gosterge() {
      $('#mc-asama').textContent = `${Math.min(s.asama + 1, Macera.ASAMALAR.length)}/${Macera.ASAMALAR.length}: ${AD[Macera.ASAMALAR[Math.min(s.asama, 5)].id]}`;
      $('#mc-puan').textContent = `${s.puan} puan`;
      $('#mc-can').innerHTML = Array.from({ length: Macera.CAN }, (_, i) => `<i class="${i < s.can ? 'dolu' : ''}"></i>`).join('');
      $('#mc-can').setAttribute('aria-label', `${s.can} can`);
      const t = $('#mc-tarif');
      t.hidden = s.asama !== 1;
      t.innerHTML = `<b>Tarif</b>${s.tarif.map((a, i) => `<i class="amino ${a} ${i < s.toplanan.length ? 'tamam' : i === s.toplanan.length ? 'sirada' : ''}"></i>`).join('')}`;
      t.setAttribute('aria-label', `Tarif: ${s.tarif.length} amino asitten ${s.toplanan.length} tanesi toplandı`);
    }
    function mesajGoster(metin, sure = 3) {
      $('#mc-mesaj').innerHTML = Arayuz.sitoBalon('mutlu', metin); $('#mc-mesaj').hidden = false; mesajSure = sure;
      setTimeout(() => duyur($('#mc-mesaj .balon')?.textContent || ''), 0);   // ekrandaki (çevrilmiş) yazı okunur
    }

    /* ---------- Çizim ---------- */
    const yans = (x, yy, z) => { const k = F / (F + Math.max(z, -F * .9)); return [g / 2 + x * k * olcek(), y * UFUK + (yy + KAMERA) * k * olcek(), k]; };
    function daire(x, yy, r) { c.beginPath(); c.arc(x, yy, Math.max(0, r), 0, 7); }

    function zeminCiz(t) {
      const [a, b] = ZEMIN[Macera.ASAMALAR[Math.min(s.asama, 5)].id];
      const d = c.createRadialGradient(g / 2, y * UFUK, 0, g / 2, y * UFUK, Math.max(g, y) * .75);
      d.addColorStop(0, a); d.addColorStop(1, b);
      c.fillStyle = d; c.fillRect(0, 0, g, y);
      // Tünel duvarı: aynı aralıkla dizilmiş halkalar yaklaştıkça büyür, ilerleme hissi verir.
      const renk = DUVAR[Macera.ASAMALAR[Math.min(s.asama, 5)].id], ara = 3.2, kay = s.toplam % ara;
      for (let i = 11; i >= 0; i--) {
        const z = i * ara - kay + .4, [x, yy, k] = yans(0, -.2, z), r = 2.5 * k * olcek();
        c.globalAlpha = Math.min(.5, (1 - z / (12 * ara)) * .55);
        c.strokeStyle = renk; c.lineWidth = Math.max(1, 26 * k); daire(x, yy, r); c.stroke();
        c.fillStyle = renk;   // duvardaki kabarcıklar (zar proteinleri, ribozomlar)
        for (let j = 0; j < 9; j++) { const a = j * .7 + i * 1.3; daire(x + Math.cos(a) * r, yy + Math.sin(a) * r, Math.max(1, 16 * k)); c.fill(); }
      }
      c.globalAlpha = 1;
      // Hız hissi: tanecikler merkezden dışarı akar
      c.fillStyle = 'rgb(255 255 255 / .55)';
      toz.forEach(p => {
        p.z -= s.hiz * s.yavas * .016 * 2; if (p.z < .2) { p.z = Macera.UZAK; p.x = Math.random() * 6 - 3; p.y = Math.random() * 4 - 2; }
        const [x, yy, k] = yans(p.x, p.y - KAMERA, p.z); c.globalAlpha = Math.min(.6, (1 - p.z / Macera.UZAK) * .7); daire(x, yy, 1.2 + k * 3); c.fill();
      });
      c.globalAlpha = 1;
    }

    function aminoCiz(x, yy, r, tur) {
      const d = c.createRadialGradient(x - r * .3, yy - r * .35, r * .1, x, yy, r);
      d.addColorStop(0, '#fff'); d.addColorStop(.35, AMINO_RENK[tur]); d.addColorStop(.85, AMINO_RENK[tur]); d.addColorStop(1, '#00000055');
      c.fillStyle = d; daire(x, yy, r); c.fill();
      c.fillStyle = 'rgb(20 10 30 / .75)'; c.beginPath();
      const k = r * .42, sekil = AMINO_SEKIL[tur];
      if (sekil === 'daire') daire(x, yy, k * .8);
      else if (sekil === 'ucgen') { c.moveTo(x, yy - k); c.lineTo(x + k, yy + k * .8); c.lineTo(x - k, yy + k * .8); c.closePath(); }
      else if (sekil === 'kare') c.rect(x - k * .75, yy - k * .75, k * 1.5, k * 1.5);
      else { c.moveTo(x, yy - k); c.lineTo(x + k, yy); c.lineTo(x, yy + k); c.lineTo(x - k, yy); c.closePath(); }
      c.fill();
    }

    function nesneCiz(n, t) {
      const [x, yy, k] = yans(n.x, n.y, n.z), r = n.r * k * olcek();
      if (n.z < -.5 || r < .5) return;
      c.globalAlpha = Math.min(1, (Macera.UZAK + 5 - n.z) / 8, n.z < 0 ? 1 + n.z / 2 : 1);
      if (n.tur === 'sahne') { const im = resimler[n.ad]; if (im) { c.save(); c.translate(x, yy); c.rotate(n.aci + t * .1); c.globalAlpha *= .85; c.drawImage(im, -r, -r, 2 * r, 2 * r); c.restore(); } }
      else if (n.tur === 'amino') { c.shadowColor = AMINO_RENK[n.amino]; c.shadowBlur = 18 * k; aminoCiz(x, yy, r, n.amino); c.shadowBlur = 0; }
      else if (n.tur === 'atp') { c.fillStyle = '#FFE27A'; c.shadowColor = '#FFE27A'; c.shadowBlur = 20 * k; c.font = `800 ${Math.max(8, r * 1.1)}px ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ATP', x, yy); c.shadowBlur = 0; }
      else if (n.tur === 'virus') { const im = resimler['v-' + n.virus]; if (im) { c.save(); c.translate(x, yy); c.rotate(t * 1.5 + n.salin); c.drawImage(im, -r * 1.5, -r * 1.5, r * 3, r * 3); c.restore(); } }
      else if (n.tur === 'halka' || n.tur === 'cikis') {
        const renk = n.tur === 'cikis' ? '#FFD35C' : HALKA[n.renk];
        c.lineWidth = Math.max(2, (n.tur === 'cikis' ? .07 : .045) * k * olcek()); c.strokeStyle = renk; c.shadowColor = renk; c.shadowBlur = 16 * k;
        if (n.renk === 'golgi') { c.beginPath(); c.ellipse(x, yy, r * 1.15, r * .8, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(x, yy, r * 1.35, r * .95, 0, 3.6, 5.8); c.stroke(); }
        else { daire(x, yy, r); c.stroke(); }
        if (n.renk === 'er') { c.fillStyle = '#6FA8FF'; for (let i = 0; i < 10; i++) { const a = i * .628 + t; daire(x + Math.cos(a) * r, yy + Math.sin(a) * r, Math.max(1, .022 * k * olcek())); c.fill(); } }
        if (n.tur === 'cikis') { c.fillStyle = 'rgb(255 211 92 / .12)'; daire(x, yy, r); c.fill(); }
        c.shadowBlur = 0;
      } else if (n.tur === 'kesecik') { c.strokeStyle = '#FFE9A8'; c.lineWidth = Math.max(1.5, .02 * k * olcek()); c.fillStyle = 'rgb(255 203 79 / .25)'; daire(x, yy, r); c.fill(); c.stroke(); }
      else if (n.tur === 'kapi') {
        n.kapilar.forEach(kp => {
          const [kx, ky] = yans(kp.x, kp.y, n.z), kr = n.r * k * olcek();
          c.fillStyle = 'rgb(4 18 21 / .55)'; c.strokeStyle = '#BFEFEF'; c.lineWidth = Math.max(2, .03 * k * olcek());
          c.beginPath(); c.roundRect(kx - kr, ky - kr * 1.25, kr * 2, kr * 2.5, kr * .3); c.fill(); c.stroke();
          const im = resimler[kp.id]; if (im) c.drawImage(im, kx - kr * .6, ky - kr * .95, kr * 1.2, kr * 1.2);
          c.fillStyle = '#fff'; c.font = `700 ${Math.max(9, kr * .3)}px ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(kp.ad, kx, ky + kr * .65, kr * 1.9);
        });
      }
      c.globalAlpha = 1;
    }

    function oyuncuCiz(t) {
      const [x, yy] = yans(s.x, s.y, 0), r = Macera.OYUNCU_R * olcek();
      // Toplanan amino asitler aracın arkasında zincir gibi uzanır.
      s.toplanan.forEach((a, i) => { const gec = (i + 1) * .5; aminoCiz(x - Math.sin(t * 2 + i) * r * .3, yy + r * (1 + gec * .9), r * (.42 - i * .03), a); });
      if (s.korunma > 0 && Math.floor(t * 12) % 2) c.globalAlpha = .4;
      c.fillStyle = 'rgb(0 0 0 / .35)'; c.beginPath(); c.ellipse(x, yy + r * 1.2, r * .9, r * .3, 0, 0, 7); c.fill();
      const im = resimler.ribozom; if (im) c.drawImage(im, x - r * 1.3, yy - r * 1.3, r * 2.6, r * 2.6);
      if (s.paket) { c.strokeStyle = '#FFE9A8'; c.lineWidth = 2.5; c.fillStyle = 'rgb(255 203 79 / .18)'; daire(x, yy, r * 1.55); c.fill(); c.stroke(); }
      c.globalAlpha = 1;
    }

    function efektCiz(dt) {
      efekt = efekt.filter(e => (e.t += dt) < e.sure);
      efekt.forEach(e => {
        const k = e.t / e.sure, [x, yy] = yans(e.x, e.y, 0);
        c.globalAlpha = 1 - k;
        if (e.tur === 'yazi') { c.fillStyle = e.renk; c.font = '800 22px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(e.metin, x, yy - 30 - 40 * k); }
        else { c.strokeStyle = e.renk; c.lineWidth = 6 * (1 - k) + 1; daire(x, yy, 20 + 90 * k); c.stroke(); }
      });
      c.globalAlpha = 1;
    }

    /* ---------- Olaylar ---------- */
    function olaylar() {
      s.olaylar.forEach(o => {
        const yazi = (metin, renk) => efekt.push({ tur: 'yazi', metin, renk, x: s.x, y: s.y, t: 0, sure: .9 });
        const halka = renk => efekt.push({ tur: 'halka', renk, x: s.x, y: s.y, t: 0, sure: .5 });
        if (o.tur === 'asama') {
          const id = Macera.ASAMALAR[o.asama].id;
          Ses.cal('dalga'); mesajGoster(`<b>${AD[id]}.</b> ${ANLAT[id]}`, 4);
          $('#mc-soru').hidden = true;
        } else if (o.tur === 'amino') {
          if (o.dogru) { Ses.cal('dogru'); yazi('+20', AMINO_RENK[o.amino]); halka(AMINO_RENK[o.amino]); }
          else { Ses.cal('yanlis'); yazi('−10', '#FF8A8A'); mesajGoster('Yanlış amino asit! Tarifte sıradaki parlayan şekli topla.', 2.2); }
        } else if (o.tur === 'atp') { Ses.cal('yerles'); yazi('+15 ATP', '#FFE27A'); }
        else if (o.tur === 'virus') { Ses.cal('hasar'); halka('#FF3B5C'); if (!azHareket) sarsinti = 1; }
        else if (o.tur === 'halka') { if (o.dogru) { Ses.cal('tik'); yazi('+5', '#fff'); } else { Ses.cal('yanlis'); yazi('−5', '#FF8A8A'); } }
        else if (o.tur === 'paket') { Ses.cal('rozet'); yazi('+25', '#FFE27A'); mesajGoster('Golgi aygıtı proteini bir keseciğe paketledi!', 2.5); }
        else if (o.tur === 'tarif-tamam') { Ses.cal('rozet'); yazi('+40', '#FFE27A'); }
        else if (o.tur === 'soru') { $('#mc-soru').hidden = false; $('#mc-soru').innerHTML = `<p class="tur-adi">Görev kartı</p><p>${o.soru.metin}</p>`; }
        else if (o.tur === 'kapi') {
          $('#mc-soru').hidden = true;
          if (o.dogru) { Ses.cal('dogru'); yazi('+50', '#9BE15D'); }
          else { Ses.cal('hasar'); if (!azHareket) sarsinti = 1; mesajGoster(`<b>Yanlış kapı.</b> Doğrusu: ${Oyun.organel(o.soru.dogru).ad}. ${Oyun.organel(o.soru.dogru).ozet}`, 3.5); }
        } else if (o.tur === 'kazandi' || o.tur === 'kaybetti') setTimeout(bit, 700);
      });
      s.olaylar = [];
    }

    function dongu(an) {
      if (bitti) return;
      no = requestAnimationFrame(dongu);
      const dt = Math.min(.05, (an - son) / 1000); son = an;
      const durdu = pencere.open || s.bitti;
      if (!durdu) {
        const h = dt * 1.6;
        if (basili.has('sol')) s.hedefX = Math.max(-1, s.hedefX - h);
        if (basili.has('sag')) s.hedefX = Math.min(1, s.hedefX + h);
        if (basili.has('yukari')) s.hedefY = Math.max(-.65, s.hedefY - h);
        if (basili.has('asagi')) s.hedefY = Math.min(.65, s.hedefY + h);
        Macera.adim(s, dt);
        if (mesajSure > 0 && (mesajSure -= dt) <= 0) $('#mc-mesaj').hidden = true;
        sarsinti = Math.max(0, sarsinti - dt * 3);
      }
      if (s.olaylar.length) olaylar();
      c.save();
      if (sarsinti) c.translate(Math.sin(an * .07) * 8 * sarsinti, Math.cos(an * .09) * 8 * sarsinti);
      zeminCiz(an / 1000);
      [...s.nesneler].sort((a, b) => b.z - a.z).forEach(n => { if (n.z >= 0) nesneCiz(n, an / 1000); });
      oyuncuCiz(an / 1000);
      s.nesneler.forEach(n => { if (n.z < 0) nesneCiz(n, an / 1000); });   // yanından geçen nesneler aracın önünde kalır
      efektCiz(durdu ? 0 : dt);
      c.restore();
      gosterge();
    }

    function bit() {
      if (bitti) return;
      bitti = true; gozlem.disconnect();
      const rozetler = s.kazandi && s.hasarsiz ? ['pilot'] : [];
      const { yeniRozet, rekorMu, rekor } = Depo.denemeKaydet({ mod: 'macera', seviye, skor: s.puan, puan: Math.round(s.puan / 4), cevaplar: s.cevaplar, rozetler });
      Arayuz.modSonu({
        baslik: s.kazandi ? (rekorMu ? 'Yeni rekor!' : 'Protein teslim edildi!') : 'Ribozom yolda kaldı', sayi: `${s.puan} puan`, yeniRozet,
        yanlislar: s.cevaplar.length ? s.cevaplar.filter(x => !x.dogru).map(x => x.organel) : null, kutla: s.kazandi, duygu: s.kazandi ? 'mutlu' : 'uzgun',
        metin: s.kazandi ? `Bir proteinin bütün yolculuğunu tamamladın: çekirdek → ribozom → endoplazmik retikulum → Golgi aygıtı → hücre zarı. En iyi skorun ${rekor} puan.`
          : `Virüsler aracını durdurdu. ${Macera.ASAMALAR.length} aşamanın ${s.asama} tanesini geçtin. En iyi skorun ${rekor} puan.`,
        ek: '<p class="kucuk">Gerçekte ribozom yüzerek yolculuk etmez; amino asitler ona taşınır ve protein, keseciklerle organelden organele gider. Oyun bu yolu bir yolculuk olarak anlatıyor.</p>',
        yeniden: ['Yeniden uç', ekranlar.macera]
      });
    }

    (async () => {
      const adlar = [...Object.keys(Cizimler.ORGANEL), ...['normal', 'hizli', 'zarfli', 'kume'].map(v => 'v-' + v)];
      resimler = Object.fromEntries(await Promise.all(adlar.map(async a => [a, await Cizimler.resim(a)])));
      if (bitti) return;
      pencereAc(`<div class="olay">${Cizimler.organel('ribozom')}<h2>Ribozom Yolculuğu</h2>
        <p>Sen küçük bir ribozomsun. Bir proteini üretip hücrenin dışına teslim edeceksin: çekirdekten çık, amino asitleri topla, kanallardan ve Golgi aygıtından geç.</p>
        <p><b>Kontrol:</b> Ekrana dokunup sürükle ya da ok tuşlarını kullan. Virüslere çarpma; 3 canın var.</p></div>`, [['Uçmaya başla', () => { son = performance.now(); }]]);
      son = performance.now();
      no = requestAnimationFrame(dongu);
    })();
  };
})();
