/*
 * dil.js — Dil seçimi: Türkçe (tr) ve İngilizce (en).
 *
 * Oyunun yazıları iki yerden gelir:
 *  1) İçerik (organeller, kartlar, vakalar, hikâye...): data/icerik.json, İngilizcesi data/icerik.en.json
 *  2) Ekran yazıları (düğmeler, başlıklar, Sito'nun sözleri...): kodda Türkçe yazılıdır.
 *     İngilizce seçilince sayfaya eklenen her yazı, js/dil-en.js sözlüğünden bulunup değiştirilir.
 *
 * Sözlükte değişen kısımlar yer tutucuyla yazılır: {0} herhangi bir yazı, {#0} bir sayı.
 * Örnek: "Sipariş {#0} / {#1}" → "Order {0} / {1}"
 * Ölçüm modu (ön test, son test, anket) ve öğretmen sayfası yalnızca Türkçedir; araştırma için herkes aynı metni okur.
 */
const Dil = (() => {
  const SOZLUK = {}, eksikler = new Set();
  const OZELLIKLER = ['aria-label', 'alt', 'placeholder', 'title'];
  const TURKCE = /[çğıöşüÇĞİÖŞÜ]/;
  let dil = 'tr', tam = new Map(), kaliplar = [], bellek = new Map(), gozcu = null;

  /** Sözlük dosyaları kendilerini buradan ekler. */
  const sozlukEkle = (d, s) => { SOZLUK[d] = { ...SOZLUK[d], ...s }; };

  /** "Sipariş {#0} / {#1}" gibi kalıpları düzenli ifadeye çevirir. */
  function kalip(anahtar) {
    const sira = [];
    const govde = anahtar.split(/(\{#?\d\})/).map(p => {
      const m = p.match(/^\{(#?)(\d)\}$/);
      if (!m) return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      sira.push(Number(m[2]));
      return m[1] ? '(-?\\d+(?:[.,]\\d+)?)' : '(.+?)';
    }).join('');
    return { re: new RegExp(`^${govde}$`, 's'), sira };
  }

  function hazirla() {
    const s = SOZLUK[dil] || {};
    tam = new Map(); kaliplar = []; bellek = new Map();
    Object.entries(s).forEach(([k, v]) => {
      if (/\{#?\d\}/.test(k)) kaliplar.push({ ...kalip(k), ceviri: v });
      else tam.set(k, v);
    });
  }

  /** Tek bir yazıyı sözlükte arar: önce birebir, sonra kalıplarla. Bulamazsa null verir. */
  function bul(ic, derin) {
    if (tam.has(ic)) return tam.get(ic);
    const nokta = ic.match(/^(.*?)([.!?:]?)$/s);   // "Bölüm tamam." sözlükte "Bölüm tamam" olarak da aranır
    if (nokta[2] && tam.has(nokta[1])) return tam.get(nokta[1]) + nokta[2];
    if (derin > 2) return null;
    for (const k of kaliplar) {
      const m = ic.match(k.re);
      if (!m) continue;
      const degerler = [];
      k.sira.forEach((n, i) => { degerler[n] = m[i + 1]; });
      // Değişen kısımlar da (örneğin "bitki hücresi") çevrilir.
      const sonuc = k.ceviri.replace(/\{(\d)\}/g, (_, n) => { const d = (degerler[n] ?? '').trim(); return bul(d, derin + 1) ?? d; });
      if (!TURKCE.test(sonuc)) return sonuc;
    }
    return null;
  }

  /** Bir yazıyı seçili dile çevirir. Bulamazsa cümlelerine ayırıp tek tek dener; yine bulamazsa olduğu gibi bırakır. */
  function cevir(metin) {
    if (dil === 'tr' || !metin) return metin;
    const bas = metin.match(/^\s*/)[0], son = metin.match(/\s*$/)[0], ic = metin.trim();
    if (!ic || !/\p{L}/u.test(ic)) return metin;
    if (bellek.has(ic)) return bas + bellek.get(ic) + son;
    let sonuc = bul(ic, 0);
    if (sonuc === null) {
      const cumleler = ic.split(/(?<=[.!?])\s+/);
      if (cumleler.length > 1) {
        const parca = cumleler.map(c => bul(c, 1) ?? c).join(' ');
        if (parca !== ic) sonuc = parca;
      }
    }
    if (sonuc === null) sonuc = ic;
    if (TURKCE.test(sonuc)) eksikler.add(ic);
    bellek.set(ic, sonuc);
    return bas + sonuc + son;
  }

  /** Bir öğenin ve içindekilerin bütün yazılarını çevirir. */
  function agaciCevir(kok) {
    if (kok.nodeType === 3) { cevirDugum(kok); return; }
    if (kok.nodeType !== 1 || kok.closest?.('[data-dil-yok], script, style')) return;
    OZELLIKLER.forEach(o => { if (kok.hasAttribute(o)) ozellikCevir(kok, o); });
    const yuru = document.createTreeWalker(kok, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: d => (d.nodeType === 1 && d.matches('[data-dil-yok], script, style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    });
    for (let d = yuru.nextNode(); d; d = yuru.nextNode()) {
      if (d.nodeType === 3) cevirDugum(d);
      else OZELLIKLER.forEach(o => { if (d.hasAttribute(o)) ozellikCevir(d, o); });
    }
  }
  function cevirDugum(d) {
    if (d.parentElement?.closest('[data-dil-yok]')) return;
    const yeni = cevir(d.nodeValue);
    if (yeni !== d.nodeValue) d.nodeValue = yeni;
  }
  function ozellikCevir(e, o) {
    const eski = e.getAttribute(o), yeni = cevir(eski);
    if (yeni !== eski) e.setAttribute(o, yeni);
  }

  /** Dili ayarlar. İngilizcede sayfadaki değişiklikler izlenir ve yeni yazılar hemen çevrilir. */
  function ayarla(d) {
    dil = SOZLUK[d] || d === 'tr' ? d : 'tr';
    document.documentElement.lang = dil;
    hazirla();
    gozcu?.disconnect();
    if (dil === 'tr') return;
    document.title = cevir(document.title);
    agaciCevir(document.body);
    gozcu = new MutationObserver(degisenler => degisenler.forEach(m => {
      if (m.type === 'characterData') cevirDugum(m.target);
      else if (m.type === 'attributes') ozellikCevir(m.target, m.attributeName);
      else m.addedNodes.forEach(agaciCevir);
    }));
    gozcu.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: OZELLIKLER });
  }

  return {
    ayarla, cevir, sozlukEkle, eksikler, dil: () => dil,
    /** Dile göre küçük harf (Türkçede I → ı, İngilizcede I → i) */
    kucuk: metin => metin.toLocaleLowerCase(dil)
  };
})();
