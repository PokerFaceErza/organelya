#!/usr/bin/env python3
"""
yazi_kontrol.py: Oyuncuya "${...}" gibi kod parçası gösterebilecek yerleri bulur.

JavaScript'te ${...} yalnızca ters tırnak (`) içinde sayıya/yazıya dönüşür. Düz tırnak (' ya da ") içinde
kalırsa ekranda olduğu gibi görünür. Yayınlamadan önce çalıştırın:  python3 araclar/yazi_kontrol.py
"""
import pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parent.parent
REGEX_ONCESI = set('(,=:[!&|?{};>')   # bu işaretlerden sonra gelen / bölme değil, düzenli ifade başlatır


def hatalar(metin):
    """Kodu harf harf gezer; düz tırnaklı yazıların içinde ${ geçen satırları verir."""
    i, yigin, bulunan, onceki = 0, [], [], ''
    # yigin: iç içe ters tırnaklar için; her eleman, o ${ açıldıktan sonra açık kalan { sayısıdır
    def sablon(i):   # ters tırnaklı yazının içinde ilerler
        while metin[i] != '`':
            if metin[i] == '\\': i += 2; continue
            if metin.startswith('${', i): yigin.append(0); return i + 2
            i += 1
        return i + 1
    while i < len(metin):
        h = metin[i]
        if metin.startswith('//', i): i = metin.find('\n', i) % (len(metin) + 1); continue
        if metin.startswith('/*', i): i = metin.index('*/', i) + 2; continue
        if h in '\'"':
            son = i + 1
            while metin[son] != h: son += 2 if metin[son] == '\\' else 1
            if '${' in metin[i:son]: bulunan.append((metin.count('\n', 0, i) + 1, metin[i:son + 1]))
            i, onceki = son + 1, h; continue
        if h == '/' and onceki in REGEX_ONCESI:
            m = re.compile(r'/(?:\\.|\[(?:\\.|[^\]])*\]|[^/\\\n])+/').match(metin, i)
            if m: i, onceki = m.end(), '/'; continue
        if h == '`': i, onceki = sablon(i + 1), '`'; continue
        if h == '{' and yigin: yigin[-1] += 1
        if h == '}' and yigin:
            if yigin[-1] == 0: yigin.pop(); i = sablon(i + 1); onceki = '`'; continue
            yigin[-1] -= 1
        if not h.isspace(): onceki = h
        i += 1
    return bulunan


toplam = 0
for dosya in sorted((KOK / 'js').glob('*.js')):
    for satir, yazi in hatalar(dosya.read_text(encoding='utf-8')):
        toplam += 1
        print(f'{dosya.name}:{satir}  {yazi[:120]}')
print(f'{toplam} hata bulundu.' if toplam else 'Hata yok: Ekranda kod parçası görünmeyecek.')
sys.exit(bool(toplam))
