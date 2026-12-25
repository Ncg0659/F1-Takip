# Race Unfolded 4.1.1 — gerçek iPhone kontrol listesi (TR/EN)

Bu liste kullanıcının kendi iPhone'unda (Safari ve ana ekrana eklenmiş uygulama) yapacağı kontrol içindir. Claude bu testi yapmadı; bulut ortamında Safari/WebKit yok.
Önizleme: PR açıklamasındaki **sabit önizleme bağlantısı** (commit'e sabit). Merge sonrası canlı site: `https://ncg0659.github.io/F1-Takip/`.
İpucu: önizlemede TR için `?nav=v4&dil=tr`, EN için `?nav=v4&dil=en` (parametre o açılış için geçerli; seçici tercihi kalıcı yazar).

## A. Kurulum ve sürüm
- [ ] Safari'de aç; açılış animasyonu (start ışıkları → Race Unfolded logosu) sonrası ana sayfa geliyor.
- [ ] Ana ekrandaki eski uygulamayı aç: bir kez kapatıp açınca 4.1.0'a geçiyor (Ayarlar/hakkında yoksa: Keşfet sayfa sonu ya da yeni metinler İngilizce seçilebiliyor).
- [ ] Favori pilot, tema ve diğer kayıtlı tercihler korunmuş.

## B. Dil seçici
- [ ] Başlığın altındaki TR / EN seçici görünüyor, dokunması kolay (en az 44 pt).
- [ ] İlk açılış Türkçe. EN seçince ekran hemen İngilizce oluyor, sayfa yeniden yüklenmiyor, açık sekme aynı kalıyor.
- [ ] Uygulamayı tamamen kapatıp açınca seçilen dil korunuyor. TR'ye dönüş de korunuyor.
- [ ] Uçak modunda (çevrimdışı) uygulamayı aç: seçili dil ve Öğren / sözlük kartları çalışıyor.

## C. Ekran turu (her biri önce TR, sonra EN)
- [ ] Ana Sayfa: akıllı durum kartı, takvim, puan durumu, şampiyonluk senaryosu.
- [ ] Yarış Haftası: Program (seans adları, saatler TSİ / TRT), Sprint, Canlı, Race Feed (EN'de özgün İngilizce gönderi).
- [ ] Analiz: Yarış (kaçırdıysan, hikâye, lastik, Ghost Lap), Pilotlar & Takımlar (profil aç: biyografi / tarihçe), Pistler (pist profili), Grafikler, Tahmin, Sezon Özeti.
- [ ] Keşfet: Öğren (açıklama modu, lastik rehberi, sözlük araması), bir terime dokun → kart; Seriler (F2 aç → Takımlar tablosu).
- [ ] EN'de Türkçe kalmış bir arayüz yazısı görürsen ekran görüntüsü al (bilinçli istisnalar: pilot/pist adları, Race Feed özgün metni, kaynaktan gelen ülke/durum adları).

## D. Görünüm
- [ ] Dikey ve yatay konumda yatay kaydırma / taşan yazı yok (özellikle iPhone SE / mini boyutu).
- [ ] 4.1.1 tipografi: başlık, metin ve rakamlar aynı yazı tipiyle; Ç Ğ İ Ö Ş Ü ı doğru; uçak modunda da aynı görünüyor.
- [ ] 4.1.1: İngilizcede favori pilot satırları İngilizce; Türkçede takvim kartlarında ülke adları Türkçe.
- [ ] Açık ve koyu tema: dil seçici ve "TR" etiketi (görülürse) okunur.
- [ ] Çentik / Dynamic Island ve alt ana ekran çubuğu metinleri kesmiyor.

## E. Not
Sorun bulursan: ekran, dil (TR/EN), tema ve kısa açıklama yeterli. Gerçek iPhone sonucu gelmeden bu kontrol "doğrulandı" sayılmaz.
