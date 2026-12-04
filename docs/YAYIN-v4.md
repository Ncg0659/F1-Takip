# F1 TAKİP v4.0 — Yayın ve geri dönüş planı

Durum (4 Aralık 2026): **4.0.0 hazır (PR #16).** Gerçek iPhone testi kullanıcı tarafından yapıldı ve onaylandı.
v4 varsayılan; eski v3 görünümü geçici geri dönüş seçeneği. `main`'e birleştirmeyi kullanıcı yapar; birleştirilince GitHub Pages yayınlar.

## 1. Yayından önce (kullanıcı)

1. PR'daki önizleme adresini iPhone Safari'de aç (adres belirli bir commit'e sabittir, `main` değişse de aynı kalır).
2. Aşağıdaki iPhone kontrol listesini uygula. Sorun görürsen PR'a yaz; düzeltme aynı dalda yapılır.
3. PR'ı birleştir (`main` → 3.9.0). Canlı sitede görünüm değişmez; yalnız `?nav=v4` daha cilalı açılır.

### iPhone kontrol listesi (bilgisayarda test edildi; gerçek cihazda ayrıca bakılmalı)
- A. Alt menü: dört düğme tek el ile rahat; yazılar okunur, ana ekran çubuğu (home indicator) düğmelerin üstüne binmiyor.
- B. Üstte saat/çentik alanı içeriği kesmiyor. Telefonu yatay çevir: içerik çentiğin altına girmiyor.
- C. Alt menüde yatay kaydırma (ANALİZ: YARIŞ … TAHMİN): kaydırma akıcı, seçili düğme görünür alana geliyor.
- D. Açık ve koyu tema (üstteki ay/güneş): kartların üst renk şeritleri ve yazılar iki temada da okunur.
- E. Kırmızı yalnız gerçek CANLI / kritik durumda; SPRINT etiketi, filtreler, başlık çizgileri kırmızı değil.
- F. Grafiklerde (ANALİZ › GRAFİKLER) parmakla dokununca değer balonu çıkıyor; sayfa kaydırması takılmıyor.
- G. Tablolar (puan durumu, yarış sonucu) yatay taşmıyor; "Tümünü göster" çalışıyor.
- H. Pilot / takım / pist profili açılıp kapanıyor; geri dönünce sayfa aynı yerde.
- I. KEŞFET › SERİLER: F4 İtalya ve F1 Academy kartında "KAYNAK DURUMU: DOĞRULANMADI" yazıyor.
- J. Ana ekrana ekli uygulamada (PWA) aynı kontroller; uçak modunda açılış çalışıyor (veri yerine "veri yok / güncel değil" notları).

## 2. 4.0.0 yayını (UYGULANDI — 4 Aralık 2026, kullanıcı onayıyla, PR #16 içinde)

Yapılan adımlar:

1. `index.html` → `var __V4_VARSAYILAN = false;` satırını `true` yap.
2. `python3 testler/araclar/surum_esitle.py 4.0.0` (app-version, bütün `?v=` etiketleri, `sw.js` VERSION ve PRECACHE birlikte).
3. `VERSION.txt` ve README'deki "önizleme" ifadelerini güncelle.
4. Testler: `bash testler/calistir.sh` + `python3 testler/v4_gecis_test.py origin/main` (v4 varsayılan açık beklenir).
   Prova bu adımlardan önce de çalıştırılabilir: `python3 testler/v4_gecis_test.py --yayin400` (repo değişmez).
5. PR → kullanıcı onayı → merge. GitHub Pages birkaç dakikada yayınlar.

4.0.0'da ne olur:
- Bayrağı olmayan herkes v4 görür. `?nav=v4` ile önizlemeyi açmış olanlar v4'te kalır.
- `?nav=v3` eski düzene döndürür ve bu seçim cihazda kalıcıdır (`f1-nav4 = "0"`). Sayfa sonunda "Eski görünümü kullan" bağlantısı vardır.
- Tema, favori pilot/takım, kayıtlı tahminler, öğren ayarları ve scroll kayıtları korunur (anahtar adları değişmez; test: `v4_gecis_test` Y3/Y4).
- Yeni Service Worker eski `F1-TAKIP-*` önbelleklerini siler; uygulama ilk açılışta yeni dosyaları alır.

## 3. Geri dönüş planı

Sorun büyüklüğüne göre, en hafiften en ağıra:

| Durum | Yapılacak | Etki |
|---|---|---|
| Tek kullanıcı v4'ü beğenmedi | Adrese `?nav=v3` | Yalnız o cihaz eski düzene döner (kalıcı) |
| v4'te ciddi hata, hızlı geri alma | Yeni PR: `__V4_VARSAYILAN = false` + `surum_esitle.py 4.0.1` | Herkes v3'e döner; v4 yine `?nav=v4` ile açılır. Kullanıcı verisi etkilenmez |
| Sürümün tamamı sorunlu | GitHub'da birleştirilen PR sayfasında **Revert** → yeni PR → merge | `main` önceki sürüme döner. Önbelleğin yenilenmesi için revert sonrası sürüm bir kez daha yükseltilir (`surum_esitle.py 4.0.2`) |

Notlar:
- Sürüm numarası **asla geri alınmaz** (4.0.0 → 3.9.0 yapılmaz): telefonlar eski önbelleği tutar. Geri dönüş her zaman daha yüksek bir sürümle yayınlanır.
- Geri dönüşte veri anahtarları silinmez; kullanıcı ayarları ve tahmin arşivi yerinde kalır.
- Her adımdan sonra iPhone'da uygulamayı tamamen kapatıp yeniden aç; sayfa kaynağında `app-version` yeni numarayı göstermeli.

## 4. Sonraki geliştirme listesi — performans (4.0.0'da yapılmadı)

- **Gereksiz başlangıç istekleri (~4 Jolpica isteği):** v4 açılışında Sezon verisi yüklenince eski akış (`profilHazirla` → `yarisHazirla`)
  YARIŞ analizi verisini de hemen çeker: son yarış sonucu, iki pilotun tur verisi ve pit stopları. Ekran açılmadan gerekmez.
  Öneri: YARIŞ analizi görünür olana kadar ertelemek. Dikkat: v3 BUGÜN akıllı durumu ve `f1-yaris-sonuc` olayına bağlı ekranlar
  (bugun-v3, ana-v4) bu veriyi kullanıyor; erteleme önce bu bağımlılıklar testle doğrulanarak yapılmalı. Veri motoru değişeceği için ayrı dal + onay.
