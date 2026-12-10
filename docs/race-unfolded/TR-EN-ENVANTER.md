# Race Unfolded — TR/EN geçişi: ekran ve metin envanteri

Durum: E1 ortak v4 arayüzü ve E2 YARIŞ HAFTASI TR/EN (main). E3 dalında ANA SAYFA + ANALİZ TR/EN. Keşfet ve statik içerik E4'te. Kararlar §4'te.
Yapılan ilk adım (marka PR'ı): `dil.js` sözlüğü kuruldu; marka adı, alt başlık, ana sayfa erişilebilir adı ve bağımsız proje notu TR/EN hazır.
Önizleme: `?dil=en` ortak arayüzü o açılış için İngilizce gösterir. Başlığın alt satırındaki TR/EN seçici tercih yazar ve önizleme parametresini kaldırır.

## 1. Ölçek (kaba sayım, 5 Aralık 2026)
- JS dosyalarında Türkçe karakter içeren ~**2.500** dize (Türkçe karaktersiz Türkçe metinler bu sayıya girmez; gerçek sayı daha yüksek).
- `index.html` içinde Türkçe metin içeren ~**256** satır (sekme adları, başlıklar, düğmeler, boş durum metinleri, `aria-label` / `title` / `placeholder`).
- 30 JS dosyasında büyük harf çevirisi (`toUpperCase`), 24 dosyada tarih/saat biçimi (`tr-TR`, `Europe/Istanbul`).

## 2. Ekranlar (v4) ve kaynak dosyaları

| Ekran | Alt bölüm | Dosyalar (metin yoğunluğu) |
|---|---|---|
| Ortak kabuk | Üst çubuk, alt menü, arama, favori, scroll telemetrisi, tema, giriş animasyonu kelimeleri, "Eski görünümü kullan" | `nav-v4.js` (37), `tasarim.js` (13), `arama-ui.js` (76), `arama.js` (16), `favori-v1.js` (14), `scroll-telemetry.js`, `motion-v2.js`, `ui-final.js` (16), `gecisler.js` (14), `detay-panel.js` |
| ANA SAYFA | Akıllı durum kartı, sıradaki yarış, sezon takvimi, puan durumu, SENARYO (şampiyonluk hesaplayıcı), hava | `ana-v4.js` (26), `bugun-v3.js` (60), `sezon-takvim.js` (62), `sampiyonluk-durum.js`, `hava-v4-hesap.js` (16), `seans-hava.js` (17) |
| YARIŞ HAFTASI | PROGRAM (seanslar, tahmin, Bilmen Gereken 5 Şey, bağlamsal bilgi), SPRINT, CANLI (Race Feed, ticker, seans olayları) | `hafta-v4.js` (58), `hafta-ui.js` (99), `hafta-state.js` (35), `hafta-bilmen.js` (28), `hafta-baglam.js` (24), `program-yardimci.js` (36), `program-degisiklik.js`, `gun-v3.js` (37), `ticker.js` (32), `notlar-motor.js` (113), `race-control.js` (50), `seans-olaylari.js`, `kaynak-durum.js` (18) |
| ANALİZ › YARIŞ | Sonuç tablosu, "Ne oldu?", Yarışı Kaçırdıysan, Yarışın Hikâyesi, lastik stratejisi, Ghost Lap, form | `yaris-v3.js` (14), `yorum-motoru.js` (50), `yaris-ozet*.js` (~80), `yaris-hikaye*.js` (~62), `analiz-lastik.js` (44), `lastik-hesap.js` (14), `ghost-lap.js` (40), `analiz-form.js` (58) |
| ANALİZ › PİLOTLAR & TAKIMLAR | Profiller, karşılaştırma, şampiyonlar arşivi | `analiz-v4.js` (85), `profil-pilot.js` (34), `profil-takim.js` (41), `profil-veri.js` (19), `pilot-karsilastirma.js` (30), `analiz-sprint.js` (16) |
| ANALİZ › PİSTLER | Pist profili, pist türü analizi | `analiz-pist.js` (47), `profil-pist.js` (14), `pist-siniflandirma.js` (34) |
| ANALİZ › GRAFİKLER | Sezon analiz merkezi | `analiz-merkezi.js` (58), `svg-grafik.js` |
| ANALİZ › TAHMİN | Yarış tahmini, başarı karnesi | `prediction-ui.js` (32), `prediction-engine.js` (30) |
| ANALİZ › SEZON ÖZETİ | (gizli önizleme `?ozet=1`) | `sezon-ozeti.js` (33), `sezon-ozeti-ui.js` (36) |
| KEŞFET › ÖĞREN | Sözlük, terim paneli, izlerken öğren | `ogren-ui.js` (24), `ogren-v2.js`, `icerik-sozluk*.js` (~170) |
| KEŞFET › SERİLER | F2, F3, F4 İtalya, F1 Academy | `kesfet-v4.js` (57), `seri-veri-v4.js` (16), `seri-ayarlari.js` (14), `diger-seriler.js` (14) |
| Statik içerik | Pilot/takım/pist profilleri (doğrulanmış biyografiler) | `icerik-pilotlar.js` (88), `icerik-takimlar.js` (83), `icerik-pistler.js` (82), `icerik-lastik.js` |
| Eski görünüm (v3) | Geçici geri dönüş | `nav-v3.js` (16) ve v3 ekranları — **öneri: çevrilmesin**, EN yalnız v4'te |

(Parantez içi: dosyadaki Türkçe karakterli dize sayısı.)

## 3. Dinamik metin türleri (çeviride dikkat)
1. **Şablon cümleler** ("Ne oldu?", Yarışı Kaçırdıysan, Yarışın Hikâyesi, Bilmen Gereken 5 Şey, bağlamsal bilgi, ticker): Türkçe ekler (-'nin, -'da, -'ı) parça birleştirerek kuruluyor. EN için parça çevirisi değil, **cümle başına ayrı şablon** gerekir (`{pilot} won from P{grid}` gibi yer tutuculu).
2. **Çoğul ve sayı:** TR "3 yarış" / EN "3 races"; ondalık virgül (TR 0,5 sn) ↔ nokta (EN 0.5 s); sıra sayıları (TR "3." / EN "3rd").
3. **Tarih ve saat:** `tr-TR` ve Türkiye saati sabit. EN için `en-GB` biçimi ve saat dilimi kararı gerekir (Türkiye saati mi, cihaz saati mi).
4. **Büyük harf:** Türkçe kural (i → İ) 30 dosyada. EN'de `toLocaleUpperCase("en")`; yarış adları zaten `lang="en"`.
5. **Veri kaynağından gelen metinler:** Jolpica durum metinleri şu an TR'ye çevriliyor (EN'de ham hâli kullanılır); Race Feed (Bluesky) gönderileri İngilizce — çevrilmez, yalnız etiketler çevrilir; Wikipedia seri verisi zaten İngilizce.
6. **Durum etiketleri:** CANLI, TAHMİNİ, GECİKMELİ, DOĞRULANMADI, VERİ YOK, KAYNAK DURUMU — anlamı ve rengi korunarak tek sözlükten.
7. **Erişilebilirlik:** `aria-label`, `title`, `placeholder`, `alt` metinleri (ekranda görünmez ama çevrilmeli).
8. **Statik uzun içerik:** pilot/takım/pist biyografileri ve sözlük: doğrulanmış bilgi; çeviri sonrası "Kaynak/Doğrulama" notları korunur, yeni bilgi eklenmez.
9. **Terimler:** Pole, Sprint, DNF, Safety Car, DRS gibi terimler EN'de doğal karşılığıyla; TR'deki açıklama metinleri EN'de kısa tanıma dönüşür.
10. **Sayfa üst bilgisi:** `html lang`, `meta description`, manifest `lang`/`description` dil seçimine göre.

## 4. Kararlar (kullanıcı, 5 Aralık 2026)
- **Varsayılan dil Türkçe.** Cihaz dilinden otomatik seçim yok.
- **Dil tercihi cihazda kalır** (yerel kayıt; mevcut `f1-*` anahtarlarına dokunulmaz, yeni anahtar ör. `ru-dil`).
- **İngilizce görünümde tarih ve sayı biçimi `en-GB`.**
- **Yarış saatleri iki dilde de Türkiye saatiyle** ve saat dilimi etiketiyle gösterilir (ör. TR "15:00 TR saati", EN "15:00 Turkey time (GMT+3)"; etiket metni E1'de kesinleşir).
- **İngilizce yalnız v4 görünümü için** planlanır; eski v3 görünümü Türkçe kalır.
- **Alan adı, repo adı ve sosyal kullanıcı adları şimdilik aynı.**
- **Sıra:** 4.0.1 yayınından sonra E1 ortak menü ve arayüz → Yarış Haftası → Analiz → Keşfet ve statik içerik → şablon cümle motorları → son kontrol.

## 5. Önerilen teknik yol
- `dil.js` sözlüğü ekran ekran genişletilir (anahtar → `tr`/`en`); metin dosyaya gömülmez, `RUDil.t("anahtar", {yer: tutucu})`.
- Ortak biçimleyiciler: `RUDil.tarih()`, `RUDil.saat()`, `RUDil.sayi()`, `RUDil.buyuk()`; dosyalardaki doğrudan `tr-TR` çağrıları bunlara taşınır.
- Dil seçimi: v4 başlık satırında TR/EN seçici, cihazda kalıcı (`ru-dil`). Mevcut `f1-*` kayıt anahtarları değişmez. Saatler her iki dilde `Europe/Istanbul`; EN biçimleyici `en-GB`.
- Statik içerik dosyaları: `icerik-*.en.js` eşleri (yalnız seçilen dilde yüklenir, ağ maliyeti artmaz).
- Test: her ekranın TR ve EN ekran görüntüsü; "EN ekranda Türkçe karakter kaldı mı" taraması; mevcut TR testleri değişmeden geçmeli.

## 6. Aşamalar (her biri ayrı dal, test, PR, onay)
1. **E1 Altyapı + ortak menü ve arayüz:** dil düğmesi, biçimleyiciler (`en-GB`, Türkiye saati + etiket), üst çubuk/alt menü/arama/favori/hata ve boş durum metinleri.
2. **E2 YARIŞ HAFTASI** (program, sprint, canlı ekranlar; yarış hafta sonu dışında fikstürle test edilir).
   - Yapılan: başlıklar, seans adları (`adEn`; ekranda `s.adDil` / `s.aciklaDil`, `s.ad` hep Türkçe kalır: çevrilmemiş ekranlar ve Race Feed eşleşmesi buna dayanır), tarih (`gunYaz/kisaGunYaz/gunParcalari(..., dilli=true)`), durum etiketleri, boş/hata mesajları, erişilebilirlik metinleri, otomatik durum cümleleri (`hafta-state.js`, `hafta-baglam.js`, `hafta-bilmen.js`), yarış haftası havası, Canlı sekmesi (index.html Yarış Günü + `gun-v3.js`), ticker, seans ayrıntı sekmeleri (olaylar/turlar/geçişler/pit/hava), Program'daki kısa tahmin kartı, kaynak hata kartı (`KaynakDurum.kart(ek, true)`).
   - Race Feed ve ticker: EN'de kaynak gönderinin özgün metni (`originalText`, `data-ozgun`), arayüz etiketleri çevrilir. Seans olaylarında EN'de OpenF1 Race Control mesajı olduğu gibi. Olay seçimi/durum makinesi Türkçe çeviri üzerinden aynen çalışır.
   - Kalıp: `RUDil.L(tr, en)`; saf (Node'da test edilen) modüllerde yerel `L` (RUDil yoksa Türkçe). Dil değişince `ru-dil-degisti` olayıyla mevcut veriden yeniden çizim (yeni istek/zamanlayıcı yok), açık sekme korunur.
   - Kalan (sonraki aşamalar): sözlük açılır kartı içeriği ve "İzlerken öğren" açıklaması (E4), ANALİZ tahmin paneli ve Analiz'deki kaynak kartı (E3), elle yazılmış yedek yarış notları (E4, aşağıdaki plan).
   - Test: `ru_dil_e2_test` (normal, sprint, canlı + Race Feed, veri yok; 390/1100 px; dil değişimi; EN hava kartı tarihi "SAT 28 NOV").
   - Birleştirme sırası: PR #21 (E1) → PR #22 (E2). E2 dalı E1'in üstünde; #21 birleşince #22 yalnız E2 değişikliklerini gösterir.

### Kalan aşamalar (5 Aralık 2026 güncel sıra; bağlantılı çeviriler aynı fazda, küçük revizyon döngüsü yok)
3. **E3 ANA SAYFA + ANALİZ + bunların cümle motorları (tek faz):** ana sayfa kartları (hero, puan durumu, sıradaki yarış, senaryo), ANALİZ (yarış, pilot/takım/pist profilleri, grafikler, tahmin paneli ve şampiyonluk bloğu, sezon özeti, şampiyonlar arşivi), Analiz'deki kaynak kartı ve şablon cümle motorları (Ne oldu?, Yarışı Kaçırdıysan, Hikâye, strateji ve yorum metinleri). Gerekçe: aynı bileşenleri ve cümle motorlarını paylaşıyorlar; ayrı fazlarda yarım kalan ekranlar oluşur.
   - Yapılan (dal `gelistirme/tr-en-e3`): akıllı durum kartı (`bugun-v3.js`), ana sayfa (`ana-v4.js`), takvim (`sezon-takvim.js`), puan durumu / karşılaştırma / şampiyonluk senaryosu (index.html satır içi betik, `ui-final.js`, `sampiyonluk-durum.js`), YARIŞ (`yaris-v3.js`, `yorum-motoru.js`, `yaris-ozet*`, `yaris-hikaye*`, `analiz-lastik.js`, `lastik-hesap.js`, `ghost-lap.js`), PİLOTLAR & TAKIMLAR / PİSTLER / ŞAMPİYONLAR (`analiz-v4.js`, `profil-*.js`, `pist-hesap.js`, `pist-siniflandirma.js`, `pilot-karsilastirma.js`), GRAFİKLER (`analiz-merkezi.js`, `analiz-form/sprint/pist.js`, `svg-grafik.js`), TAHMİN + başarı karnesi (`prediction-ui.js`), SEZON ÖZETİ (`sezon-ozeti*.js`), metin içi sözlük bağlantısı ve ⓘ etiketleri (`ogren-ui.js` `AD_EN`, `ogren-v2.js`).
   - index.html'deki sabit metinler: `data-en` / `data-en-html` / `data-en-aria-label` / `data-en-title` / `data-en-placeholder` öznitelikleri; `RUDil.statik()` dil değişiminde Türkçe aslını `data-tr*` olarak saklayıp değiştirir.
   - EN'de olduğu gibi kalanlar: Jolpica'dan gelen yarış durumu (Finished, +1 Lap, Accident…), uyruk, pist/şehir adları.
   - Kalan (E4): biyografi, takım tarihçesi, pist anlatıları ve merkez/fiziksel tur metinleri EN'de özgün Türkçe (`lang="tr"`, `data-ozgun`); sözlük açılır kartı içeriği ve sözlük ekranındaki terim adları.
   - Test: `ru_dil_e3_test` (ana sayfa + tüm Analiz görünümleri + pilot/takım/pist profili; 390/1100 × koyu/açık; şampiyonlar arşivi ve dolu başarı karnesi; veri yok; dil değişiminde yeni istek yok, açık görünüm ve açık profil korunur; TR varsayılan; v3 Türkçe).
4. **E4 KEŞFET + statik içerik (tek faz):** sözlük (terimler, açılır kart, "İzlerken öğren" açıklaması), öğren/rehberler, lastik rehberi, biyografiler, seriler ekranı; `icerik-*.en.js` eşleri (yalnız seçili dilde yüklenir). Elle yazılmış yedek yarış notları da bu fazda iki dilli olur (plan aşağıda).
5. **E5 Son kontrol + tek sürüm (tek faz):** tüm ekranlarda EN Türkçe kalıntı taraması, PWA adı/açıklaması, iPhone'da iki dilde tam tur, v4 geçiş testi, sürüm/önbellek eşitleme (`surum_esitle.py`). Sürüm numarası bütün TR/EN çalışması bitince bir kez yükseltilir.
   Eski plandaki ayrı "şablon cümle motorları" fazı kaldırıldı: motorlar kullanıldıkları ekranla birlikte çevrilir (E2'de Yarış Haftası, E3'te Analiz/Ana Sayfa).

### Elle yazılmış yedek yarış notları — iki dil planı (E4)
- Bugün: `YARIS_NOTLARI.notlar` Türkçe dizgiler; EN görünümde kaynak metin olarak Türkçe gösteriliyor (`lang='tr'`, `data-ozgun`).
- Hedef biçim: her not düz metin (eski biçim, geriye uyumlu) **veya** `{ tr: "...", en: "..." }`. Ekran seçili dildeki metni gösterir; EN metni yoksa Türkçe metin "TR" rozetiyle gösterilir (uydurma/otomatik çeviri yok).
- `guncelleme` alanı tarih olarak tutulur, ekranda `RUDil.tarih` ile biçimlenir. Not ekleme talimatı dokümana eklenir.
- Test: TR/EN gösterim, eski düz metin biçimi, EN eksikken TR yedeği.

### Korunan kurallar (tüm fazlar)
- Türkçe varsayılan; tercih cihazda (`ru-dil`); v3 hep Türkçe.
- Dil değişimi yeni API isteği veya zamanlayıcı başlatmaz; yalnız mevcut veriden yeniden çizim (`ru-dil-degisti`).
- Veri motorları (Race Feed seçimi, durum makinesi, tahmin, sonuç akışı) Türkçe iç anahtarlarla aynen çalışır; dil yalnız gösterim katmanındadır.
- Race Unfolded tasarımı (kart-v4, polish-v4) değişmez; çeviri metin uzunluğu taşma testiyle denetlenir.
- Sürüm numarası yalnız E5'te.
- Paket dışı eski test hataları: `docs/race-unfolded/ESKI-TEST-HATALARI.md` (kapsam dışı, ayrı iş).

## 7. Açık konular
- Saat dilimi etiketi TR’de **TSİ**, EN’de **TRT**. Tam açıklamada Türkiye saati ve UTC+3 belirtilir.
- Site adresi/repo adı değişikliği ileride istenirse ayrı geçiş planı (kullanıcı verisi ve PWA kısayolları).
