# Sezon Sonu Özeti (v4.1) — FAZ 0: Veri, lisans ve algoritma doğrulaması

Tarih: 4 Aralık 2026 · Durum: **Faz 0 tamam (PR #17), kararlar alındı (§11); Faz 1 geliştiriliyor** · Bu rapor uygulama kodunu değiştirmedi.
Ölçüm aracı: `testler/araclar/sezon_kapsam_denetimi.py` (F1DB yerel kopya, 3 sn) · Ham çıktı: `docs/sezon-ozeti/kapsam-f1db.json`.
F1DB kopyası: commit `39e0fde`, 2 Aralık 2026 (2026'nın 22/23 yarışı; Abu Dhabi henüz koşulmadı).

> Hukuki not: Aşağıdaki lisans değerlendirmesi kaynak metinlerin özetidir, hukuki görüş değildir. Para kazanılan (ticari) yayınlardan önce
> belirsiz maddeler için kaynak sahibine yazılı soru sorulması önerilir.

---

## 1. Kısa sonuç

1. **Tek veri omurgası F1DB olmalı.** Hem site hem sosyal medya için ticari kullanıma izin veren tek kaynak F1DB (CC BY 4.0, atıf zorunlu).
2. **Jolpica ve OpenF1 verisi ticari sosyal medyada kullanılmamalı.** İkisi de "ticari olmayan" koşullu. Sitede (reklamsız, ücretsiz taraftar projesi) mevcut kullanım sürer.
3. **Wikipedia (CC BY-SA) türetilmiş görseller "aynı lisansla paylaş" yükümlülüğü getirir.** Sosyal medya şablonlarında kullanılmamalı (F2/F3/F4/F1 Academy).
4. **Kapsam yıllara göre değil ölçüme göre:** ayrıntılı istatistik 1995–2025 "TAM"; 1950–1994 arası modül modül değişiyor (aşağıda).
5. **Puan asla formülle yeniden hesaplanmamalı:** 1950–1967, 1979–80, 1985–90'da "en iyi N sonuç" kuralı nedeniyle yarış puanı toplamı resmî puandan farklı. Resmî tur tur puan durumu (F1DB, 1950–2026 her yarış) kullanılmalı.
6. **"Kişisel tahmin karnesi" için kullanıcının kendi tahmin verisi YOK.** Cihazda yalnız uygulama modelinin tahminleri var (22 Kasım 2026'dan beri). Gerçek kişisel karne için önce kayıt başlatılmalı.
7. **"F1" markası:** F1 rehberi, sosyal medya adında/kullanıcı adında F1 markasının kullanılmasına izin vermiyor; ticari hesaplar taraftar istisnasından yararlanamıyor. YouTube/Instagram planı için önemli risk (bkz. §3).
8. **0 TL ve ek API isteği yok:** geçmiş sezonlar uygulamayla gelen statik dosyalardan, içinde bulunulan sezon mevcut Jolpica isteklerinden; sezon bitince F1DB güncellemesinden üretilir.

---

## 2. Veri kaynakları ve kullanım hakları

| Kaynak | Lisans / koşul (birincil metin) | Site (ücretsiz taraftar) | Ticari sosyal medya (para kazanan kanal) | Not |
|---|---|---|---|---|
| **F1DB** (github.com/f1db/f1db) | CC BY 4.0 (repodaki LICENSE) | ✅ | ✅ atıf + değişiklik notu ile | Yarış, sıralama, grid, sprint, hızlı tur, pit stop, günün pilotu, tur tur puan durumu. Zaten `NOTICE-sampiyon-veri.txt` ile kullanılıyor |
| **Jolpica** (api.jolpi.ca) | TERMS.md (27 Ağu 2025): API **yalnız ticari olmayan** kullanım için serbest; veri **CC BY-NC-SA 4.0**; ticari kullanım için admin@jolpi.ca | ✅ (mevcut) | ❌ (izin alınmadan) | Canlı sezon puan durumu/sonuçlar. Hız sınırına uyulmalı |
| **OpenF1** (openf1.org) | Site: CC BY-NC-SA 4.0; ücretsiz katman "kişisel kullanım", geçmiş veri 2023'ten beri; canlı veri ücretli | ✅ (yalnız geçmiş, mevcut) | ❌ | Lastik/stint, telemetri (Ghost Lap). Sosyal medyada kullanılmaz |
| **Wikipedia** REST | CC BY-SA 4.0 | ✅ (mevcut, SERİLER) | ⚠️ türetilen görsel de CC BY-SA olmalı | Sosyal şablonlara girmez. F4/F1A "DOĞRULANMADI" kalır |
| **Cihaz içi kayıtlar** (localStorage) | Kullanıcının kendi cihazı | ✅ yalnız o cihazda | ⚠️ yalnız kullanıcı kendisi paylaşırsa | Sunucuya gönderilmez |

Ek kontrol — **F1DB ↔ Jolpica tutarlılığı (2026, 22. yarış sonrası):** 25 pilot, ilk 10'un puanları birebir aynı (Antonelli 427, Verstappen 316, Russell 282, Hamilton 275, Norris 274 …). Fark yalnız kimlik yazımında: F1DB `kimi-antonelli`, Jolpica `antonelli` → Faz 1'de **kimlik eşleme tablosu** gerekir (ad + numara + takım ile, elle doğrulanır).

Atıf satırı önerisi (site + her sosyal görsel): **"Veri: F1DB (CC BY 4.0) · Bağımsız taraftar projesi, Formula 1 ile bağlantılı değildir."**

## 3. Marka ve içerik riskleri (Formula 1 marka rehberi)

- Taraftarlar FORMULA 1 / F1 kelimelerini **bilgi vermek ve haber yapmak için** kullanabilir, **markalamak için** değil. İçeriğin resmî olmadığı açıkça yazılmalı.
- **F1 logoları taraftar kullanımında hiç kullanılamaz.** Mevcut kural zaten bu (resmî logo/yazı tipi yok).
- **Sosyal medya adı/kullanıcı adı, şirket veya ürün adında F1 markası kullanılamaz.** Ticari olmayan taraftar hesaplarında stilize edilmemiş kullanım takdire bağlı olarak tolere edilebilir. Şirketlerin sosyal hesapları genellikle ticari sayılır.
- Para kazanan YouTube kanalları rehberde açıkça ele alınmıyor; sorular için brandprotection@f1.com öneriliyor.
- **Sonuç:** "F1 TAKİP" adı sitede taraftar projesi olarak düşük risk. **Para kazanan YouTube/Instagram hesabının adında "F1" geçmesi rehberle çelişiyor.** Kanal açılmadan önce karar senin: (a) brandprotection@f1.com'a yazılı soru, (b) kanal adı/kullanıcı adında F1 geçmeyen bir varyant, (c) kanalı para kazanmayan taraftar hesabı olarak tutmak. Logo değişikliği önermiyorum; yalnız riski işaretliyorum.
- Takım adları bilgi amaçlı kullanılır; **takım logosu ve pilot fotoğrafı kullanılmaz** (mevcut kural). Takım renkleri `analiz-v4.js → KIMLIK`'ten gelir.

## 4. Üretim araçları (Faz 5–6 için ön kontrol, 0 TL)

| Araç | Lisans | Değerlendirme |
|---|---|---|
| Chart.js 4.4.1 (sitede mevcut) | MIT | Grafikler için yeterli; bar chart race kendi kodumuzla (Canvas/SVG) yazılabilir |
| Inter / JetBrains Mono (marka) | SIL OFL | Ticari kullanım serbest (`marka/logo/INTER-LISANS.txt`) |
| Tarayıcı Canvas + MediaRecorder | Tarayıcı yerleşik | PNG / WebM üretimi, ek bağımlılık yok. iPhone Safari'de video kaydı desteği Faz 6'da gerçek cihazda test edilmeli |
| ffmpeg (yerel, Mac) | LGPL/GPL | MP4/H.264 dönüştürme yerelde; dağıtılmaz |
| Remotion | Kaynak açık, özel lisans: bireyler ve **en çok 3 kişilik** şirketler için ücretsiz; 4+ kişide ücretli şirket lisansı | Şahıs şirketi (2 kişi) için bugün ücretsiz, ama ekip büyürse ücretli olur → **0 TL kuralı açısından riskli, önerilmez**; Faz 6'da tarayıcı yerleşik yöntem öncelikli |

## 5. Veri kapsamı (F1DB ölçümü, 1950–2026)

| Modül / istatistik | Güvenilir gösterilebilen sezonlar |
|---|---|
| Sezon özeti temel (bütün yarışların sonucu) | 1950–2025 (2026 sürüyor: 22/23) |
| **Hareketli puan grafiği (resmî tur tur puan)** | **1950–2026** (her sezonda son tur puanı = resmî sezon puanı) |
| Puanı yarış sonuçlarından toplama | 1968–1978, 1981–1984, 1991–2026 · **değil:** 1950–67, 1979–80, 1985–90 (en iyi N sonuç) |
| Pole / pole'den galibiyet | 1950–2026 |
| Grid kazanç/kayıp (start ↔ bitiş) | 1995–2026 (+ bazı tekil eski yıllar) |
| Hızlı tur | 1950–2026 (2021 Belçika: yarış koşulmadı, doğal eksik) |
| Pit stop | 1995–2026 |
| Saniye farkı (galibiyet farkı vb.) | 2003–2026 |
| Sprint olmasaydı | 2021–2026 |
| Günün pilotu | 2016–2026 |

Kapsam rozeti (yalnız ölçüme göre): **TAM** = sonuç + resmî tur puanı + sıralama/grid + grid kazanç + hızlı tur + pit stop eksiksiz → **1995–2025** ·
**GENİŞ** (pit yok) → 1951, 1967, 1969, 1972–73, 1985–87, 1993 · **KISMİ** → diğer 1950–1994 yılları · **SÜRÜYOR** → 2026.
Kural: rozet istatistik bazında da uygulanır; gerekli modül eksikse o kart **hiç gösterilmez** (boş/uydurma yok).
Ek riskler: paylaşılan sürüş (1950–81 arası 23 sezon), yarım puan (2021 Belçika), çift puan (2014 Abu Dhabi), hızlı tur puanı (2019–2024 var; 2025'te kaldırıldı). Hepsi F1DB'deki sonuç başına puan ve resmî puan durumu kullanılınca doğru çıkar; formülle hesaplanmaz.

## 6. Hesaplama yöntemleri (özellik → veri → yöntem → sınırlar)

**Çekirdek 4 özellik**
1. **Sezonun Hikâyesi (Wrapped tarzı):** şampiyon, liderlik değişimleri (tur tur puan), en uzun liderlik serisi, farklı kazanan sayısı, en büyük geri dönüş (grid→bitiş, 1995+), "sezonun anı" kartları yalnız ölçülebilir olgular. Yorum/sebep cümlesi yok (mevcut "Ne oldu?" ilkesi).
2. **Hareketli grafikler:** bar chart race ve puan çizgisi doğrudan F1DB tur tur resmî puan durumundan (pilot + takım). Eşitlikte resmî sıralama (F1DB `position`) kullanılır, yeniden sıralanmaz.
3. **Kişisel sezon özeti:** yalnız cihazda gerçekten kayıtlı veri (§7). Favori pilotun sezon kartı F1DB'den. Kayıt yoksa kart yok.
4. **Otomatik sosyal medya içerikleri:** aynı hesap motorunun çıktısı + marka şablonu (1080×1350, 1080×1920, 1920×1080, şeffaf PNG). Yalnız F1DB verisi, atıf satırı zorunlu.

**Ek öneriler**
- **Hızlı Bakış / Derin Analiz:** aynı veri, iki yoğunluk (ilk 3 kart + "tümü"). Veri sorunu yok.
- **Geçmiş sezonlar:** 1950–2025 statik dosyalar; rozet + modül filtresi.
- **Sezon karşılaştırma:** puan karşılaştırması dönemler arası **yanıltıcı** (sistem değişti). Yöntem: (a) galibiyet/podyum/pole oranları, (b) "alınabilecek puanın yüzdesi" (o sezonun resmî puanı ÷ o sezonun kazanabileceği en yüksek puan; en iyi N sonuç dönemleri hariç), (c) "2025 puan sistemiyle yeniden puanlama" yalnız **varsayımsal** etiketle ve yalnız puanı sonuçtan toplanabilen sezonlarda.
- **Sezon DNA'sı:** 5–6 ölçü, her biri kendi kapsamıyla: farklı kazanan oranı, pole→galibiyet oranı (1950+), liderlik değişim sayısı (1950+), şampiyonluğun kesinleştiği tur (aşağıdaki sayaç), ortalama galibiyet farkı (2003+), terk oranı (sınıflandırılmayan/terk, 1950+). Eksik ölçü radar/kartta gösterilmez.
- **Sprint olmasaydı:** tur tur puandan sprint puanları çıkarılıp yeniden sıralanır (2021–2026). Etiket: "varsayımsal — hafta sonu stratejileri aynı kalsaydı". Sprint kuralları yıla göre farklı (2021 ilk 3, 2022+ ilk 8); F1DB sprint puanı kullanılır.
- **Kişisel tahmin karnesi:** bkz. §7 — bugün yalnız "uygulama modelinin karnesi" mümkün.
- **Kaydırma Telemetrisi özeti:** bkz. §7 — yalnız toplam, sezon ayrımı yok.
- **Şampiyonluk kesinleşme sayacı:** lider, her rakibe karşı `fark > kalan en yüksek puan` olduğunda kesinleşir. 2025–2026: Grand Prix başına 25, sprint başına 8, hızlı tur puanı yok. Eşit kalma ihtimalinde F1 eşitlik kuralı (galibiyet sayısı, sonra 2.lik…) gerekir; v1'de **yalnız kesin üstünlük** "kesinleşti" sayılır, eşitlik durumu "matematiksel olarak hâlâ mümkün" diye yazılır. Geçmiş sezonlarda "en iyi N sonuç" dönemleri için sayaç gösterilmez.

## 7. Cihazda gerçekten kayıtlı kişisel veriler

| Anahtar | İçerik | Başlangıç | Sezon özeti için anlamı |
|---|---|---|---|
| `f1-favori` | Tek pilot kimliği (geçmişi yok) | — | "Favorin X" kartı: yalnız **bugünkü** favori; ne zaman seçildiği bilinmez |
| `f1-tahmin-arsiv-v1` | **Uygulama modelinin** yarış öncesi tahminleri (aşama başına ilk kayıt, en çok 60 yarış) | 22 Kasım 2026 (Prediction snapshot) | 2026'da en fazla son 1–2 yarış. **Kullanıcının kendi tahmini değil** → "Tahmin karnesi" 2026'da "uygulama modeli bu cihazda X yarışta…" olabilir; kişisel karne için 2027'de kullanıcı tahmini kaydı (Faz 4) gerekir |
| `f1-scroll-telemetry` | Toplam kaydırma: px, aktif süre, sanal km | Ekim 2026 (v3.0.1) | Yalnız **toplam** (tarih/sezon yok). 2026 özeti "kayıt başladığından beri" diye yazılmalı; sezonluk ayrım için kayıt biçimi Faz 4'te genişletilmeli |
| Ziyaret / okunan yarış / izleme | Kaydedilmiyor | — | Gösterilmez (uydurma yok) |

## 8. Veri yükleme, önbellek ve API stratejisi (0 yeni istek)

- **Geçmiş sezonlar:** F1DB'den üretilmiş sezon başına küçük statik JSON (uygulamayla aynı adreste, yalnız açılınca yüklenir; Service Worker'da çalışma anı önbelleği). Dış API isteği **0**. Üretim aracı `sampiyon_veri_uret.py` modelinde, depoda.
- **İçinde bulunulan sezon (2026):** sezon sürerken yalnız uygulamanın zaten yaptığı Jolpica istekleri (puan durumu, sonuçlar) kullanılır; tur tur puan için yarış başına ek istek **yapılmaz**. Sezon bitince (F1DB genelde birkaç gün içinde güncelliyor; 29 Kasım yarışı 2 Aralık'ta vardı) 2026 dosyası F1DB'den üretilir ve tam özet o zaman açılır.
- Sosyal medya üretimi her zaman statik F1DB dosyasından (lisans + tekrar üretilebilirlik).
- Bilinen performans notu (docs/YAYIN-v4.md §4) bu işle birleştirilmez; ayrı iş.

## 9. Geliştirme yol haritası ve kabul kriterleri

| Faz | Kapsam | Kabul kriterleri (özet) |
|---|---|---|
| **1** Hesap motoru + temel kartlar | F1DB → sezon JSON üretici, kimlik eşleme, kapsam rozeti, **Sezonun Hikâyesi** v1, **hareketli puan grafiği** v1, Hızlı Bakış/Derin Analiz, şampiyonluk kesinleşme sayacı | Motor çıktısı 2021–2025 için resmî sezon puanıyla %100 eşit; rozet ölçüme göre; eksik modülde kart yok; yeni dış istek 0; v4 kart sistemi (`data-v4k`); testler + gerçek iPhone |
| **2** Geçmiş sezonlar + karşılaştırma | 1950–2025 seçici, sezon karşılaştırma (oran + varsayımsal yeniden puanlama), Sezon DNA'sı | En iyi N sonuç dönemleri doğru etiketli; varsayımsal hesaplar açıkça işaretli; bütün sezonlar için motor testi |
| **3** Genişletilmiş istatistikler | grid kazanç, pit, galibiyet farkı, günün pilotu, sprint olmasaydı | Her istatistik yalnız §5'teki yıllarda; 2021 Belçika/2014 Abu Dhabi özel durum testleri |
| **4** Kişisel sezon özeti | favori pilot kartı, model karnesi (dürüst etiket), kaydırma özeti, **kullanıcı tahmini kaydı + sezonluk kayıt biçimi** (2027 için) | Yalnız gerçekten kayıtlı veri; eski kayıtlar bozulmadan taşınır (v4_gecis_test benzeri); veri cihazdan çıkmaz |
| **5** Sosyal medya grafik sistemi | ortak şablon motoru (sezon özeti + yarış analizi + pilot karşılaştırma + yarış haftası + tarihsel), PNG/şeffaf PNG, 4 format | Logo dosyadan; `f1-takip-brand-design` kontrol listesi; atıf satırı; yalnız F1DB verisi; site ile aynı hesap motoru |
| **6** Motion / video şablonları | bar chart race videosu, Wrapped kart geçişleri, Shorts/Reels/YouTube | Tarayıcı yerleşik kayıt (0 TL); 30/60 fps; iPhone'da test; Remotion yalnız ayrı onayla |

## 10. Senin kararını bekleyen konular

1. Sosyal medya hesabı para kazanacak mı? (Jolpica/OpenF1/Wikipedia verisinin kullanılabilirliği ve "F1" adlı hesap riski buna bağlı.)
2. Kanal adı riski: brandprotection@f1.com'a soru mu, F1 geçmeyen kullanıcı adı mı, para kazanmayan taraftar hesabı mı?
3. "Kişisel tahmin karnesi": 2026 için "uygulama modelinin karnesi" etiketi kabul mü; 2027 için kullanıcı tahmini kaydı Faz 4'e alınsın mı?
4. Sezon Sonu Özeti 2026 için tam açılış: F1DB'nin Abu Dhabi'yi eklemesini beklemek (önerilen) mi?

## 11. Kullanıcı kararları (4 Aralık 2026)

- Instagram kullanıcı adı **@f1_takip** alındı. Hesap adı ve proje kimliği şimdilik değişmiyor.
- Gelecekte sosyal medyadan gelir hedefleniyor; **ticari yayın ve mevcut logonun kullanım hakları netleşmeden gelir modeli devreye alınmayacak.** Şimdilik izin e-postası gönderilmeyecek.
- Sosyal medya üretim sistemi **F1DB verisini kaynak göstererek** kullanacak (Jolpica/OpenF1/Wikipedia verisi sosyal içerikte yok).
- Marka ve logo dosyaları **merkezi ve kolay değiştirilebilir** yönetilecek (tek kaynak `marka/`; Faz 5'te site ve sosyal şablonların okuduğu tek marka tanım dosyası).
- 2026 için **"uygulama modelinin tahmin karnesi"** etiketi onaylandı; 2027 için **kullanıcıların kendi tahminlerini kaydedeceği sistem** onaylandı (Faz 4).
- Sezon özeti geliştirmesi başladı; **final 2026 özeti F1DB Abu Dabi sonuçlarını ekleyince** tamamlanacak.
- Dört ana özellik ve onaylanan ek öneriler aynen sürüyor. 0 TL kuralı sürüyor.

## 12. Faz 1 durumu (gizli önizleme)

- Veri: `veri/sezon/2025.js`, `veri/sezon/2026.js` (F1DB `39e0fde`, 2 Aralık 2026; üretici `testler/araclar/sezon_ozeti_uret.py`; bildirim `NOTICE-sezon-veri.txt`). Betik olarak yüklenir (çevrimdışı + Service Worker önbelleği).
- Motor: `sezon-ozeti.js` (saf hesap). Arayüz: `sezon-ozeti-ui.js` / `sezon-ozeti.css`. Yer: ANALİZ › SEZON ÖZETİ, yalnız `?ozet=1` ile (kapat `?ozet=0`).
- İçerik: Sezonun Hikâyesi (9 kart, Hızlı Bakış 3 / Derin Analiz tümü), hareketli puan sıralaması (pilot/takım, oynat, kaydırıcı), şampiyonluk kesinleşme sayacı, liderlik tablosu, kapsam rozeti, F1DB atfı.
- Doğrulama: 1950–2025 bütün şampiyonlar arşivle aynı; kesinleşme yarışları 2015–2024 bilinen sonuçlarla aynı (ör. 2023 Katar 5 kala, 2022 Japonya 4 kala); 2025/2026 pilot kimlikleri Jolpica ile birebir eşleşiyor. Test: `nav_v4_ozet_test`.
- Henüz yok (sonraki fazlar): geçmiş sezon seçici (Faz 2), takımlar şampiyonluk sayacı, genişletilmiş istatistikler, kişisel özet, sosyal medya ve video üretimi.

## Kaynaklar

- F1DB lisansı: https://github.com/f1db/f1db (LICENSE: CC BY 4.0)
- Jolpica kullanım koşulları: https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md
- OpenF1: https://openf1.org (fiyat/SSS, CC BY-NC-SA 4.0), https://github.com/br-g/openf1 (LICENSE)
- Formula 1 marka rehberi: https://www.formula1.com/content/fom-website/en/toolbar/guidelines.html
- 2025 hızlı tur puanının kaldırılması: https://www.formula1.com/en/latest/article/fastest-lap-point-to-be-scrapped-in-2025-after-latest-fia-world-motor-sport.4pUjDzWnGRN7KVWENLc1BY
- Remotion lisansı: https://www.remotion.dev/docs/license/pricing
