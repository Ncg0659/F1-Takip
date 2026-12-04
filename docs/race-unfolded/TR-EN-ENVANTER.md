# Race Unfolded — TR/EN geçişi: ekran ve metin envanteri

Durum: 5 Aralık 2026. Bu belge yalnız **plan ve envanterdir**; çeviri henüz yapılmadı.
Yapılan ilk adım (marka PR'ı): `dil.js` sözlüğü kuruldu; marka adı, alt başlık, ana sayfa erişilebilir adı ve bağımsız proje notu TR/EN hazır.
Önizleme: adres sonuna `?dil=en` (yalnız bu metinler değişir, kalıcı ayar yazılmaz).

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

## 4. Önerilen teknik yol
- `dil.js` sözlüğü ekran ekran genişletilir (anahtar → `tr`/`en`); metin dosyaya gömülmez, `RUDil.t("anahtar", {yer: tutucu})`.
- Ortak biçimleyiciler: `RUDil.tarih()`, `RUDil.saat()`, `RUDil.sayi()`, `RUDil.buyuk()`; dosyalardaki doğrudan `tr-TR` çağrıları bunlara taşınır.
- Dil seçimi: üst çubukta TR/EN düğmesi, cihazda kalıcı (`ru-dil`). Mevcut `f1-*` kayıt anahtarları değişmez.
- Statik içerik dosyaları: `icerik-*.en.js` eşleri (yalnız seçilen dilde yüklenir, ağ maliyeti artmaz).
- Test: her ekranın TR ve EN ekran görüntüsü; "EN ekranda Türkçe karakter kaldı mı" taraması; mevcut TR testleri değişmeden geçmeli.

## 5. Önerilen aşamalar (her biri ayrı dal, test, PR, onay)
1. **E1 Altyapı + ortak kabuk:** dil düğmesi, biçimleyiciler, üst çubuk/alt menü/arama/favori/hata ve boş durum metinleri.
2. **E2 ANA SAYFA + YARIŞ HAFTASI** (canlı ekranlar dahil; yarış hafta sonu dışında test edilir).
3. **E3 ANALİZ** (yarış, profiller, pistler, grafikler, tahmin, sezon özeti).
4. **E4 KEŞFET + statik içerik** (sözlük, biyografiler, seriler).
5. **E5 Şablon cümle motorları** (Ne oldu?, Yarışı Kaçırdıysan, Hikâye, ticker, bağlamsal bilgi).
6. **E6 Son kontrol:** iPhone'da iki dilde tam tur, PWA adı/açıklaması.

## 6. Senin kararın gereken konular
- Varsayılan dil: her zaman TR mi, yoksa cihaz dili İngilizce olanlara EN mi?
- EN'de saat dilimi: Türkiye saati mi, cihaz saati mi?
- Eski v3 görünümü çevrilsin mi? (Öneri: hayır.)
- Site adresi/repo adı değişecek mi? (`F1-Takip` → ör. `race-unfolded`; ayrı geçiş planı gerekir, kullanıcı verisi ve PWA ana ekran kısayolları etkilenir.)
