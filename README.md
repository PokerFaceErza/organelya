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
| `js/olcum.js` | Ölçüm modu: testler ve puanlama |
| `data/test.json` | Ön test, son test ve anket soruları |
| `js/depo.js` | Anonim kayıt ve CSV dosyaları |
| `css/stil.css` | Görünüm |
| `organelya-cevrimdisi.html` | İnternetsiz açılan tek dosyalık sürüm |

## Soru eklemek veya değiştirmek

`data/icerik.json` içindeki `gorevler` listelerini düzenleyin. Sonra çevrimdışı sürümü yenileyin:

```bash
python3 araclar/tek_dosya_yap.py
```

## Ölçüm modu (ön test ve son test)

Oyunun öğrenmeye etkisini araştırmak için hazırlandı. Ana ekrandan seçilir; site adresinin sonuna `?olcum=1` eklenirse seçili gelir.

Sıra herkes için aynıdır: 10 soruluk ön test → bitki hücresi → hayvan hücresi → 10 soruluk son test → 4 maddelik anket.

- Ön test ve son test aynı soruları farklı sırayla sorar. Sorular `data/test.json` dosyasındadır.
- Her testte 7 soru organel görevlerini (`gorev`), 3 soru bitki-hayvan farkını (`hucre_farki`) ölçer.
- Test sırasında doğru cevaplar gösterilmez ve organel rehberi kapalıdır.
- Yarıda bırakılan ölçüm kaydedilmez.
- Anket maddeleri bu proje için yazılmıştır, hazır bir ölçek değildir. 1 = Hiç katılmıyorum, 5 = Tamamen katılıyorum, boş = cevaplanmadı.
- `onceki_oyun` ve `onceki_olcum` sütunları 0 değilse oyuncu oyunu daha önce görmüştür; analizde ayrı tutulmalıdır.

**Sınırlılıklar:** Karşılaştırma grubu yoktur ve son test oyundan hemen sonra yapılır. Bu yüzden sonuçlar kalıcı öğrenmeyi
veya oyunun başka bir yöntemden daha iyi olduğunu tek başına göstermez.

Uygulamadan önce gönüllü katılım ve veli onam formları alınmalıdır; oyundaki bilgilendirme ekranı bu formların yerine geçmez.

## Kayıtlar ve gizlilik

- Yalnızca **biten** oyunlar ve ölçümler, yalnızca oyunun oynandığı cihazda saklanır. İnternete veri gönderilmez.
- İsim veya okul kaydedilmez. Her oyuncunun rastgele bir kodu vardır. Sertifikaya yazılan isim saklanmaz.
- "Kayıtlar" sayfasından oyun özetleri, oyun cevapları, ölçüm sonuçları ve test cevapları CSV olarak indirilir.
- `hata_turu` sütunu iki hatayı ayırır: `organel` (görevi bilmiyor) ve `hucre_farki` (organeli biliyor, hangi hücrede olduğunu bilmiyor).
- `tekrar_sorusu` 0 olan satırlar, oyuncunun o organeldeki ilk denemesidir.

Aynı cihazda oyuncu değişince "Yeni oyuncuya geç" düğmesi kullanılmalıdır.

## Yapay zekâ kullanımı

Bu projenin kodu, çizimleri ve soru, test ve anket metinlerinin ilk hâli bir yapay zekâ aracı (Claude) yardımıyla hazırlanmıştır.
Soru metinleri kullanılmadan önce ekip ve öğretmen tarafından ders kitabıyla karşılaştırılmalıdır.
