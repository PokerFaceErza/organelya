# Organelya: Hücre İnşa Et

Organellerin görevlerini ve bitki-hayvan hücresi farkını öğreten, tarayıcıda çalışan bir biyoloji oyunu.
Kurulum veya hesap gerektirmez; bilgisayarda ve telefonda çalışır.

**Oyna:** https://pokerfaceerza.github.io/organelya/

## Oyun modları

| Mod | Ne yapılır? |
|---|---|
| **Hücreköy'ün kurtuluşu** | 9 bölümlük hikâye modu: Her bölüm bir oyunu kısa bir görevle oynatır, yıldız kazanılır |
| **Hücre İnşa Et** | Görev kartlarıyla hücre kurulur, sonunda sertifika verilir (1 veya 2 kişi) |
| **Virüs Savunması** | Sorularla ATP kazanılır, organeller hücreye yerleştirilir, 10 virüs dalgası atlatılır |
| **Ribozom Yolculuğu** | Ribozom olarak hücrenin içinde 3B uçulur: çekirdekten çıkış, tarifteki sırayla amino asit toplama, ER kanalı, organel kapıları (görev soruları), Golgi'de paketleme ve hücre zarından teslim |
| **Hücre Çeşitleri** | Sinir, kas, alyuvar, akyuvar, bakteri ve yaprak hücresi 3B incelenir; yapının göreve uyumu sorulur |
| **Bölünme Laboratuvarı** | Mitoz ve mayoz 3B izlenir (krossing-over dâhil); evre sıralama, evre bulma ve kromozom sayısı soruları |
| **Protein Fabrikası** | Siparişler (salgı proteini, lizozom enzimi, zar lipidi...) organellerden doğru sırayla geçirilir |
| **Hücre içinde 3B yolculuk** | Bütün hücre 3B çizilir; içinde dönülür, organellere yaklaşılır |
| **3B Mikroskop** | Organeller döndürülür, kesilir ve iç yapıları etiketlerle incelenir |
| **Hasta Hücre** | Belirtilere bakıp bozulan organel bulunur (18 vaka) |
| **Zamana Karşı** | 60 saniyede en çok organeli bilme yarışı |
| **Günün Görevi** | Her gün herkese aynı 5 soru |
| **Sana Özel Tekrar** | En çok yanlış yapılan organellerden kısa bir tur |

## Hücre İnşa Et nasıl oynanır?

1. Tek kişi veya aynı cihazda iki kişi, ortaokul veya lise seviyesi seçilir.
2. Görev kartında organelin adı değil, **işi** yazar. Oyuncu doğru organeli seçer.
3. Organel kendi hücresinde varsa **Hücreme yerleştir**, yoksa **Hücremde bulunmaz** denir (tuzak kartlar).
4. Yanlış bilinen kart, farklı bir ipucuyla destenin sonuna döner.
5. Hücrenin 3 canı vardır: Yanlış cevap 1 can götürür, art arda 3 doğru 1 can getirir. Can bitince 10 puan düşer ve canlar yenilenir.
6. Hücre tamamlanınca başarı yüzdesini gösteren bir sertifika verilir.

**Başarı yüzdesi** = doğru cevap ÷ verilen tüm cevaplar

| Durum | Puan |
|---|---|
| Doğru cevap | 10 |
| İpucu kullanılmışsa | 7 |
| Art arda her 3 doğru | +5 |
| Olay kartları | +5, iki kat puan, yarım puan, organel kaybı vb. |

İki kişilik oyunda iki oyuncu eşit sayıda tur oynar. İkisi de aynı turda bitirirse puanı yüksek olan kazanır.

## Virüs Savunması

Her organel, gerçek görevine benzeyen bir iş yapar:

| Organel | Oyundaki işi | Gerçekteki görevi |
|---|---|---|
| Ribozom | Savunma proteini atar | Protein sentezi |
| Golgi aygıtı | Salgı keseciği gönderir, birden çok virüsü etkiler | Paketleme ve salgılama |
| Lizozom | Yakındaki virüsleri parçalar | Hücre içi sindirim |
| Sentrozom | Virüsleri yavaşlatır | İğ ipliklerini oluşturma |
| Mitokondri, kloroplast | ATP kazandırır | Enerji dönüşümü |
| Endoplazmik retikulum | Komşu organelleri hızlandırır | Madde taşıma |
| Koful | Hücrenin dayanıklılığını yeniler; bitkide ayrıca parçalar | Depolama; bitkide parçalama |

- Doğru cevap 20 ATP, art arda her 3 doğru ek 10 ATP kazandırır. Her dalga için 5 soru hakkı vardır.
- Sorular karışıktır: görev kartları, "hangi hücrede bulunur?" soruları ve 3. dalgadan sonra hasta hücre vakaları.
- Her 4 doğru cevap bir özel güç kazandırır. Hayvan hücresinde antikor, bitki hücresinde virüs RNA'sını kesme gücüdür. Güç, bütün virüslere hasar verir ve onları 5 saniye yavaşlatır.
- Yarım kalan oyun saklanır; oyuncu son dalganın başından devam eder.
- 8. dalgadan sonra kalkanlı virüsler gelir. 10. dalgada Kral Virüs gelir: yardımcı virüs çağırır, canı yarıya inince bir süre korunur ve zara ulaşırsa yapışıp yok edilene kadar hasar verir.
- Uzman zorluğunda virüsler daha dayanıklıdır ve lisede olduğu gibi 3B modeldeki parçalarla ilgili zor sorular gelir.
- Bölüm ayarları (başlangıç dalgası, ATP, hazır güç, virüs dayanıklılığı) `data/icerik.json` içindeki `hikaye` listesindedir.
- Hücrede bulunmayan bir organel seçilirse 10 ATP boşa gider.
- Bu bir benzetmedir: Gerçekte insanda virüslere karşı savunmayı bağışıklık sistemi hücreleri yapar.

## Dil: Türkçe ve İngilizce

Üst çubuktaki **EN / TR** düğmesi dili değiştirir; seçim cihazda hatırlanır.

- İçerik iki dosyadadır: `data/icerik.json` ve `data/vakalar.json` (Türkçe), `data/icerik.en.json` ve `data/vakalar.en.json` (İngilizce).
  Bir kart ya da bilgi değişirse iki dosyada da değiştirilmelidir.
- Ekran yazıları kodda Türkçedir. İngilizce seçilince `js/dil.js` sayfadaki her yazıyı `js/dil-en.js` sözlüğünde arar ve değiştirir.
  Sözlükte `{0}` herhangi bir yazının, `{#0}` bir sayının yerini tutar.
- **Ölçüm modu ve öğretmen sayfası yalnızca Türkçedir.** `?olcum=1` ve `?kontrol=1` adresleri her zaman Türkçe açılır; İngilizcede ölçüm modunun bağlantıları gizlenir.

## Müzik, açılış ve Sito

- Müzik ve sesler hazır dosya değildir; tarayıcıda notalarla üretilir (`js/ses.js`). Üst çubuktaki nota düğmesi müziği kapatır. Ölçüm modunda müzik çalmaz.
- Açılış animasyonu oturum başına bir kez oynar; dokununca geçilir. Cihazda hareketi azaltma ayarı açıksa oynamaz.
- Sito'nun renkleri ve eşyaları puan, rozet ve hikâye bölümleriyle açılır (`js/ekran-sito.js`).

## Dosyalar

| Dosya | Görevi |
|---|---|
| `data/icerik.json` | Soru bankası, gizli bilgiler, karşılaştırmalar, olay kartları, rozetler, Sito'nun sözleri |
| `data/vakalar.json` | Hasta Hücre vakaları |
| `js/oyun.js` | Hücre İnşa Et'in kuralları (puan, can, deste, sıra, rozet) |
| `js/dil.js`, `js/dil-en.js` | Dil seçimi ve ekran yazılarının İngilizcesi |
| `js/macera.js`, `js/ekran-macera.js` | Ribozom Yolculuğu: kurallar ve ekran (perspektif çizimi, kontroller) |
| `js/ekran-cesitler.js` | Hücre Çeşitleri (modeller: `uc-boyut.js` içinde `h-` ile başlayanlar) |
| `js/ekran-bolunme.js` | Bölünme Laboratuvarı (model: `uc-boyut.js` içindeki `bolunme`) |
| `js/fabrika.js`, `js/ekran-fabrika.js` | Protein Fabrikası'nın kuralları ve ekranı |
| `js/ekran-hikaye.js`, `js/ekran-yolculuk.js`, `js/ekran-sito.js` | Hikâye haritası, 3B yolculuk ve Sito'nun dolabı |
| `js/savunma.js` | Virüs Savunması'nın kuralları (dalgalar, organellerin güçleri) |
| `js/modlar.js` | Kısa modların kuralları, ustalık ve tekrar önerisi |
| `js/arayuz.js` | Ortak ekran parçaları, ana ekran ve açılış |
| `js/ekran-insa.js`, `ekran-savunma.js`, `ekran-modlar.js`, `ekran-olcum.js`, `ekran-bilgi.js`, `ekran-mikroskop.js` | Her bölümün ekranları |
| `js/uc-boyut.js` | Organel, virüs ve hücrelerin 3B modelleri |
| `js/cizimler.js` | 3B resimlerin, etiketlerin ve animasyonların ekrana yerleştirilmesi |
| `gorsel/3b/` | Modellerden üretilen resimler |
| `araclar/gorsel_uret.py`, `gorsel_uret.html` | 3B modellerden resimleri yeniden üretir |
| `js/ses.js`, `js/efekt.js` | Sesler; arka plan ve konfeti |
| `js/sertifika.js` | Sertifika resmi |
| `js/olcum.js` | Ölçüm modu: testler ve puanlama |
| `data/test.json` | Ön test, son test ve anket soruları |
| `js/depo.js` | Anonim kayıt ve CSV dosyaları |
| `css/stil.css` | Görünüm |
| `gorsel/*.png`, `gorsel/*.jpg`, `organelya.webmanifest` | Paylaşım resmi ve telefonun ana ekranı için uygulama simgeleri |
| `araclar/yazi_kontrol.py` | Ekranda kod parçası (`${...}`) görünmesine yol açan hataları bulur |
| `organelya-cevrimdisi.html` | İnternetsiz açılan tek dosyalık sürüm |

## Soru eklemek veya değiştirmek

`data/icerik.json` içindeki `gorevler` listelerini düzenleyin. Her organelin her seviyede 5 kartı vardır. Sonra hataları kontrol edip çevrimdışı sürümü yenileyin:

```bash
python3 araclar/yazi_kontrol.py
python3 araclar/tek_dosya_yap.py
```

İnternetteki sürümde tarayıcıların eski dosyayı kullanmaması için `index.html`, `js/arayuz.js` ve `js/cizimler.js` içindeki `?v=4` sayısını da artırın.

## 3B modeller

Bütün görseller bu proje için matematiksel formüllerle modellendi; hazır model veya çizim kullanılmadı. `js/uc-boyut.js`
her piksel için bir ışın gönderir ve ışının modele nerede değdiğini hesaplar ("ray marching"). Mikroskop ekranı modeli canlı çizer;
diğer oyunlar aynı modelden önceden üretilmiş resimleri kullanır. Model değişirse resimler şöyle yenilenir:

```bash
python3 araclar/gorsel_uret.py
```

Sonra yazdığı adres Chrome'da açılır. Modeller öğretim amaçlıdır: renkler, boyutlar ve oranlar gerçeği göstermez.

## Öğretmen kontrolü

Site adresinin sonuna `?kontrol=1` eklenince bütün kartlar, gizli bilgiler, vakalar ve test soruları cevaplarıyla tek sayfada listelenir ve yazdırılabilir.
Bu sayfa testin cevaplarını da içerir, bu yüzden bağlantısı katılımcılarla paylaşılmamalıdır.

## Ölçüm modu (ön test ve son test)

Oyunun öğrenmeye etkisini araştırmak için hazırlandı. Ana ekranın altından açılır; site adresinin sonuna `?olcum=1` eklenirse doğrudan açılır.

Sıra herkes için aynıdır: 10 soruluk ön test → bitki hücresi → hayvan hücresi → 10 soruluk son test → 4 maddelik anket.

- Ön test ve son test aynı soruları farklı sırayla sorar. Sorular `data/test.json` dosyasındadır.
- Her testte 7 soru organel görevlerini (`gorev`), 3 soru bitki-hayvan farkını (`hucre_farki`) ölçer.
- Test sırasında doğru cevaplar gösterilmez ve organel rehberi kapalıdır.
- Yarıda bırakılan ölçüm kaydedilmez.
- Anket maddeleri bu proje için yazılmıştır, hazır bir ölçek değildir. 1 = Hiç katılmıyorum, 5 = Tamamen katılıyorum, boş = cevaplanmadı.
- `oyun_surumu` sütunu hangi sürümün oynandığını gösterir. Farklı sürümlerle toplanan veriler birlikte değerlendirilmemelidir.
- `onceki_oyun` ve `onceki_olcum` sütunları 0 değilse oyuncu oyunu daha önce görmüştür; analizde ayrı tutulmalıdır.

**Sınırlılıklar:** Karşılaştırma grubu yoktur ve son test oyundan hemen sonra yapılır. Bu yüzden sonuçlar kalıcı öğrenmeyi
veya oyunun başka bir yöntemden daha iyi olduğunu tek başına göstermez.

Uygulamadan önce gönüllü katılım ve veli onam formları alınmalıdır; oyundaki bilgilendirme ekranı bu formların yerine geçmez.

## Kayıtlar ve gizlilik

- Yalnızca **biten** oyunlar ve ölçümler, yalnızca oyunun oynandığı cihazda saklanır. İnternete veri gönderilmez.
- İsim veya okul kaydedilmez. Her oyuncunun rastgele bir kodu vardır. Sertifikaya yazılan isim saklanmaz.
- "Kayıtlar" sayfasından oyun özetleri, oyun cevapları, ölçüm sonuçları, test cevapları ve diğer modların cevapları CSV olarak indirilir.
- `hata_turu` sütunu iki hatayı ayırır: `organel` (görevi bilmiyor) ve `hucre_farki` (organeli biliyor, hangi hücrede olduğunu bilmiyor).
- `tekrar_sorusu` 0 olan satırlar, oyuncunun o organeldeki ilk denemesidir.

Aynı cihazda oyuncu değişince "Yeni oyuncuya geç" düğmesi kullanılmalıdır.

## Yapay zekâ kullanımı

Bu projenin kodu, çizimleri ve soru, vaka, test ve anket metinlerinin ilk hâli bir yapay zekâ aracı (Claude) yardımıyla hazırlanmıştır. İngilizce çeviri de aynı araçla yapılmıştır.
Soru metinleri kullanılmadan önce ekip ve öğretmen tarafından ders kitabıyla karşılaştırılmalıdır.
