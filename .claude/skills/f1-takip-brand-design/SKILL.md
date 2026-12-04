---
name: f1-takip-brand-design
description: F1 TAKİP için her grafik, video, motion, sosyal medya (YouTube, Instagram, Shorts/Reels, Story) ve site görseli üretiminde kullan; logo, renk, tipografi ve format kurallarını korur.
---

# F1 TAKİP Brand Design

Tek kaynak: repo içindeki `marka/` klasörü. Kurallar `marka/BRAND-GUIDELINES.md` dosyasındadır; üretime başlamadan önce onu oku. Bu skill o dosyanın kısa uygulama listesidir; çelişki olursa BRAND-GUIDELINES geçerlidir.

## Her üretimde zorunlu
1. **Logo yalnız dosyadan:** `marka/logo/` içindeki SVG/PNG kullanılır. Logo yeniden yazılmaz, çizilmez, yazı tipiyle taklit edilmez, yapay zekâyla üretilmez. Oran, eğim (−10°), renk değiştirilmez; efekt eklenmez.
   - Koyu zemin → `f1takip-logo-koyu-zemin`; açık zemin → `f1takip-logo-acik-zemin`; fotoğraf/video üstü → `f1takip-logo-beyaz`; tek renk baskı → `f1takip-logo-siyah`; profil → `f1takip-profil-ikonu`; video → `f1takip-video-filigran` (%60–70 opaklık).
   - "RACE CONTROL" logonun parçası değildir.
2. **Renk:** `tasarim.css` tokenları (BRAND-GUIDELINES §2). Koyu zemin #080C12 varsayılan. Kırmızı (#E10600 / #D4161C) yalnız logo, ince vurgu, gerçek CANLI/kritik. Amber = tahmini. Takım renkleri yardımcı renktir ve `analiz-v4.js → KIMLIK` tablosundan alınır; logoya uygulanmaz.
3. **Tipografi:** Inter (başlık Bold/ExtraBold BÜYÜK HARF, geniş harf aralığı; gövde Regular/Medium), sayılar monospace. Türkçe karakterler (İ, ğ, ş) doğru.
4. **Dil:** Premium %70 / Race Control %30 — koyu, teknik, temiz, veri önce. Neon, glow, lens flare, krom, 3B metin yok.
5. **Formula 1 ilişkisi:** Resmî F1 logosu, F1 yazı tipi, resmî yayın grafikleri, takım logoları kullanılmaz; "resmî/official" denmez. Açıklamalarda: "F1 TAKİP bağımsız bir taraftar projesidir; Formula 1, FIA veya takımlarla bağlantılı değildir."
6. **Veri:** Uydurulmaz. Her grafik/infografikte kaynak + veri tarihi satırı. Tahmin "tahmini" diye etiketlenir.
7. **Görsel hakları:** Fotoğraf yalnız kullanım hakkı açık kaynaktan, kaynak gösterilerek. Gerçek kişi fotoğrafı yapay zekâyla üretilmez.
8. **Kart standardı:** bilgi/puan/özet kartları sitedeki v4 kart dilini kullanır — üstte 3 px kategori renk şeridi + yukarıdan kaybolan hafif renk yansıması; kategori renkleri BRAND-GUIDELINES §4.1 tablosundan (`kart-v4.css`). Durum renkleri (kırmızı canlı, amber tahmini) kategori rengi yapılmaz.

## Format ölçüleri (özet)
- YouTube kapak 1280×720 · kanal görseli 2560×1440 (güvenli 1546×423) · uzun video 1920×1080 (filigran sağ üst %8–10)
- Shorts / Reels / Story 1080×1920 (üst 250 px ve alt 420 px, sağ 140 px arayüz payı)
- Instagram post / carousel 1080×1350
- Ayrıntı: BRAND-GUIDELINES §5.

## Teslim öncesi kontrol
- [ ] Logo orijinal dosya, doğru zemin sürümü, güvenli alan (rozet yüksekliğinin %50'si), en az 96 px genişlik
- [ ] Renkler token tablosundan; kırmızı yalnız izinli yerlerde
- [ ] Inter + monospace sayılar; Türkçe karakterler doğru
- [ ] Kaynak + tarih satırı; tahmin etiketi; bağımsız proje notu (açıklama alanında)
- [ ] Neon/glow/efekt yok; resmî F1 / takım logosu yok
- [ ] Platform güvenli alanları korunmuş

Logo yeniden üretilecekse: `python3 marka/araclar/logo_uret.py`, ardından `python3 marka/araclar/logo_karsilastir.py acik|koyu <svg>` ile canlı siteyle karşılaştır. Logo değişikliği yalnız marka sahibinin onayıyla.
