# Organelya: Hücre İnşa Et

Organellerin görevlerini ve bitki-hayvan hücresi farkını öğreten, tarayıcıda çalışan bir biyoloji oyunu.
Kurulum veya hesap gerektirmez; bilgisayarda ve telefonda çalışır.

## Nasıl oynanır?

1. Tek kişi veya aynı cihazda iki kişi, ortaokul veya lise seviyesi seçilir.
2. Görev kartında organelin adı değil, **işi** yazar. Oyuncu doğru organeli seçer.
3. Organel kendi hücresinde varsa **Hücreme yerleştir**, yoksa **Hücremde bulunmaz** denir (tuzak kartlar).
4. Yanlış bilinen kart, farklı bir ipucuyla destenin sonuna döner.
5. Hücre tamamlanınca başarı yüzdesini gösteren bir sertifika verilir.

**Başarı yüzdesi** = doğru cevap ÷ verilen tüm cevaplar

| Durum | Puan |
|---|---|
| Doğru cevap | 10 |
| İpucu kullanılmışsa | 7 |
| Art arda her 3 doğru | +5 |
| Olay kartları | +5, iki kat puan, yarım puan, organel kaybı vb. |

İki kişilik oyunda iki oyuncu eşit sayıda tur oynar. İkisi de aynı turda bitirirse puanı yüksek olan kazanır.

## Dosyalar

| Dosya | Görevi |
|---|---|
| `data/icerik.json` | Soru bankası, olay kartları, rozetler, unvanlar |
| `js/oyun.js` | Oyunun kuralları (puan, deste, sıra, rozet) |
| `js/arayuz.js` | Ekranlar ve düğmeler |
| `js/cizimler.js` | Hücre ve organel çizimleri (SVG) |
| `js/sertifika.js` | Sertifika resmi |
| `js/depo.js` | Anonim kayıt ve CSV dosyaları |
| `css/stil.css` | Görünüm |
| `organelya-cevrimdisi.html` | İnternetsiz açılan tek dosyalık sürüm |

## Soru eklemek veya değiştirmek

`data/icerik.json` içindeki `gorevler` listelerini düzenleyin. Sonra çevrimdışı sürümü yenileyin:

```bash
python3 araclar/tek_dosya_yap.py
```

## Kayıtlar ve gizlilik

- Yalnızca **biten** oyunlar, yalnızca oyunun oynandığı cihazda saklanır. İnternete veri gönderilmez.
- İsim veya okul kaydedilmez. Her oyuncunun rastgele bir kodu vardır. Sertifikaya yazılan isim saklanmaz.
- "Kayıtlar" sayfasından oyun özetleri ve tüm cevaplar CSV olarak indirilir.
- `hata_turu` sütunu iki hatayı ayırır: `organel` (görevi bilmiyor) ve `hucre_farki` (organeli biliyor, hangi hücrede olduğunu bilmiyor).
- `tekrar_sorusu` 0 olan satırlar, oyuncunun o organeldeki ilk denemesidir.

Aynı cihazda oyuncu değişince "Yeni oyuncuya geç" düğmesi kullanılmalıdır.

## Yapay zekâ kullanımı

Bu projenin kodu, çizimleri ve soru metinlerinin ilk hâli bir yapay zekâ aracı (Claude) yardımıyla hazırlanmıştır.
Soru metinleri kullanılmadan önce ekip ve öğretmen tarafından ders kitabıyla karşılaştırılmalıdır.
