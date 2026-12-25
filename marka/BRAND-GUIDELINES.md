# Race Unfolded — Marka Kimliği ve Logo Kullanım Kuralları

Sürüm 2.0 · 5 Aralık 2026 · Onaylayan: Nazım Can Gürseler (marka sahibi)

Bu klasör (`marka/`) Race Unfolded'ın **tek marka kaynağıdır** (eski adı F1 TAKİP). Web sitesi, uygulama, YouTube, Instagram, video ve bütün grafik üretimleri buradaki dosya ve kurallarla yapılır. Üretim yapan her kişi/asistan `f1-takip-brand-design` skill'ini kullanır (bkz. `.claude/skills/f1-takip-brand-design/SKILL.md`; skill adı geçmişle uyum için değişmedi).

---

## 0. Race Unfolded (geçerli marka, Aralık 2026)

### 0.1 Ad ve alt başlık
- Marka adı iki dilde de **Race Unfolded** (çevrilmez).
- Alt başlık logonun parçası **değildir**; arayüzde ayrı metin olarak gösterilir:
  - TR: **Formula 1 yarış analizleri ve sezon arşivi**
  - EN: **Formula 1 race analysis and season archive**
  - Metinler tek yerde: `dil.js` (`RUDil.t("altBaslik")`).

### 0.2 Dosyalar
| Dosya | Kullanım |
|---|---|
| `race-unfolded/kaynak/RaceUnfolded_Logo.svg` | **Ana logo** (yatay: çift eğik çizgi + RU + RACE UNFOLDED), lacivert zeminli asıl dosya. Değiştirilmez. |
| `race-unfolded/kaynak/RaceUnfolded_RU.svg` | **Kompakt simge** (çift eğik çizgi + RU). Değiştirilmez. |
| `race-unfolded/kaynak/RaceUnfolded_Avatar.png` | **Kare profil görseli** (1080×1080; YouTube/Instagram/X profili). |
| `race-unfolded/kaynak/*_Transparent.png` | Saydam PNG (4096 / 2048 px) — sunum, video, sosyal medya. |
| `race-unfolded/web/ru-logo-koyu-zemin.svg` | Site başlığı, koyu tema. Ana SVG'nin web kopyası: lacivert zemin çıkarıldı, boş tuval kırpıldı; çizim aynen. |
| `race-unfolded/web/ru-logo-acik-zemin.svg` | Site başlığı, açık tema. Aynı çizim; yalnız yazı rengi kırık beyaz → marka laciverti (#0C112D). Turuncu aynen. |
| `race-unfolded/web/ru-simge.svg` | Site başlığı, dar ekran (< 1000 px); kırpılmış kompakt simge. |
| Kökte `ru-favicon*.png/.ico`, `ru-apple-touch-icon.png`, `ru-icon-192/512.png`, `ru-icon-maskable-512.png` | Tarayıcı sekmesi, iPhone ana ekran, PWA ikonları (lacivert kare + RU simgesi). |

Web kopyaları ve ikonlar elle düzenlenmez: `python3 marka/araclar/ru_web_uret.py` kaynak SVG'lerden yeniden üretir.

### 0.3 Renkler (logo)
| Rol | Renk |
|---|---|
| RU simgesi / çift eğik çizgi | Turuncu **#FF521F** |
| RACE UNFOLDED yazısı (koyu zemin) | Kırık beyaz **#F7F2E8** |
| Zemin / açık zeminde yazı | Gece laciverti **#0C112D** |

- Logo yazı tipi **Kallisto Heavy Italic** (Adobe Fonts). Logo her zaman vektör dosyadan kullanılır; site bu yazı tipini yüklemez, logo yazıyla taklit edilmez.
- Site arayüz renkleri (§2) değişmedi. Turuncu logo rengidir; arayüzde **kırmızı = gerçek CANLI/kritik**, **amber = tahmini/gecikmeli** anlamları korunur, turuncu bunların yerine kullanılmaz.

### 0.4 Sitede kullanım
- < 1000 px (telefon/tablet): kompakt RU simgesi (22 px yükseklik). ≥ 1000 px: tam logo (18 px yükseklik).
- Alt başlık her genişlikte logonun altında ayrı satır (logoya eklenmez).
- 4.0.1'den beri üst çubukta "RACE CONTROL" yazısı ve ayraç yoktur; sol tarafta yalnız logo durur.
- Giriş animasyonunda koyu zemin logosu. Sayfa sonunda bağımsız proje notu (`dil.js` → `bagimsiz`).
- Logo kuralları (§1.4–1.6) Race Unfolded için de geçerli: oran/renk değişmez, efekt yok, güvenli alan, resmî F1 ilişkisi izlenimi yok. Bağımsız proje notu: **"Race Unfolded bağımsız bir taraftar projesidir; Formula 1, FIA veya takımlarla bağlantılı değildir."**

### 0.5 Henüz değişmeyenler (bilinçli)
- Site adresi (`ncg0659.github.io/F1-Takip`), GitHub repo adı, Instagram @f1_takip, cihazdaki kayıt anahtarları (`f1-*`) ve önbellek adı (`F1-TAKIP-*`): kullanıcı verisini korumak için aynen kaldı. Değişiklik ayrı karar.
- Aşağıdaki §1 (F1 TAKİP logosu) ve `marka/logo/` dosyaları **arşivdir**; yeni üretimlerde kullanılmaz. §2–§5 (arayüz renkleri, tipografi, kart standardı, sosyal medya ölçüleri) aynen geçerlidir; "F1 TAKİP" yazan yerler Race Unfolded olarak okunur.

---

## 1. Logo (ARŞİV — F1 TAKİP, Aralık 2026'ya kadar)

### 1.1 Ana logo
Ana logo, sitede kullanılan **"F1" rozeti + "TAKİP" yazısıdır**. Yeni çizim değildir; sitenin kendi kaynağından (`tasarim.js` → `.rc-logo` + `.rc-ad`, `tasarim.css`) birebir çıkarılmıştır.

- **RACE CONTROL** ifadesi logonun parçası **değildir**. Yalnız uygulamanın ilgili ekranlarında (üst çubuk vb.) arayüz metni olarak kullanılabilir.
- Logo dosyaları `marka/logo/` klasöründedir. **Her içerikte bu dosyalar kullanılır.** Logo yeniden yazılmaz, yeniden çizilmez, yapay zekâyla üretilmez, yazı tipiyle "taklit edilmez".

### 1.2 Dosyalar

| Dosya | Kullanım |
|---|---|
| `f1takip-logo-acik-zemin.svg` / `-4000.png` | Açık (beyaz / açık gri) zemin. Kırmızı #D4161C, yazı #14202E. |
| `f1takip-logo-koyu-zemin.svg` / `-4000.png` | Koyu zemin (varsayılan marka zemini). Kırmızı #E10600, yazı #E9EEF5. |
| `f1takip-logo-beyaz.svg` / `-4000.png` | Tek renk beyaz; fotoğraf/video üstü, koyu ve renkli zemin. "F1" harfleri rozetten oyuktur (zemin görünür). |
| `f1takip-logo-siyah.svg` / `-4000.png` | Tek renk siyah; tek renk baskı, açık zemin. |
| `f1takip-profil-ikonu.svg` / `-1080.png` | YouTube / Instagram / X profil fotoğrafı (kare, daire kırpmaya güvenli). |
| `f1takip-video-filigran.svg` / `-600.png` | Video filigranı (beyaz, saydam). Videoda %60–70 opaklık. |
| `onizleme-acik-zemin.png`, `onizleme-koyu-zemin.png` | Yalnız sunum/önizleme. Tasarımda kullanılmaz. |
| `logo-olculeri.json` | Kaynaktan ölçülen değerler (rozet boyu, eğim, punto, harf aralığı, renkler). |

SVG'ler yazı tipine bağlı değildir (harfler vektöre çevrilmiştir). PNG'ler saydamdır.

### 1.3 Geometri (kaynaktan ölçülen; değiştirilmez)
Birim: sitedeki CSS pikseli (logo her boyutta bu oranlarla ölçeklenir).

- Rozet: 37,05 × 24,03 · köşe yarıçapı 3 · **−10° yatay eğim** (skewX) · dolgu 1/8
- "F1": Inter ExtraBold (800), 15,2 punto, harf aralığı 0,608 (0,04 em), beyaz
- "TAKİP": Inter Bold (700), 14,4 punto, harf aralığı 2,88 (0,2 em); rozetle arası 9; dikeyde rozete ortalı
- "İ" noktalı büyük İ'dir (Türkçe). "TAKIP" yazılmaz.

### 1.4 Güvenli alan ve en küçük boyut
- Güvenli alan: logonun her yanında en az **rozet yüksekliğinin %50'si** kadar boşluk.
- En küçük boyut: dijitalde logo genişliği **≥ 96 px**; daha küçük alanda profil ikonu kullanılır.

### 1.5 Yapılmayacaklar
- Oranları bozmak, uzatmak/sıkıştırmak, eğimi değiştirmek veya kaldırmak, rozeti düz kutuya çevirmek
- Renkleri değiştirmek (takım rengine boyamak dahil), degrade, gölge, neon, parlama, dış çizgi eklemek
- "RACE CONTROL" veya başka metni logoya eklemek; "F1"i "TAKİP"siz tek başına marka olarak kullanmak
- Logoyu fotoğrafın karışık bölgesine okunaksız yerleştirmek (gerekirse beyaz tek renk + koyu zemin bandı)
- Logoyu yeniden yazmak / yeniden çizmek / yapay zekâyla üretmek

### 1.6 Formula 1 ile ilişki (zorunlu)
F1 TAKİP **bağımsız bir taraftar projesidir**; Formula 1, FIA veya takımlarla resmî bir bağı yoktur. "F1" ve "Formula 1" Formula One Licensing B.V.'nin tescilli markalarıdır.
- Resmî F1 logosu, F1 yazı tipi (Formula1 Display), resmî grafik şablonları, F1 TV görselleri **kullanılmaz**; resmî yayın grafiklerinin kopyası yapılmaz.
- "Resmî", "official", "F1 onaylı" gibi ifadeler kullanılmaz.
- Kanal açıklamalarında, video açıklamalarında ve sitede şu not yer alır: **"F1 TAKİP bağımsız bir taraftar projesidir; Formula 1, FIA veya takımlarla bağlantılı değildir."**
- Takım logoları kullanılmaz; takımlar adı ve (aşağıdaki) arayüz renkleriyle anılır. Pilot/yarış fotoğrafları yalnız kullanım hakkı açık kaynaklardan ve kaynak gösterilerek kullanılır.

---

## 2. Renkler

Kaynak: `tasarim.css` tokenları (site ile birebir). Koyu tema **varsayılan marka zeminidir**.

| Rol | Koyu (varsayılan) | Açık | Not |
|---|---|---|---|
| Zemin | #080C12 | #EEF1F5 | |
| Zemin 2 | #0C121B | #E3E8EF | |
| Kart | #111A26 | #FFFFFF | |
| Kart 2 | #0C141E | #F4F6F9 | |
| Yazı | #E9EEF5 | #14202E | |
| İkincil yazı | #8A9DB3 | #566578 | |
| Çizgi | #1F2C3D | #CCD4DF | |
| **Marka kırmızısı** | **#E10600** | **#D4161C** | Logo rozeti; vurgu çizgisi. Ayrıca **gerçek CANLI / kritik** durum. |
| Olumlu (kazanç) | #34D399 | #15803D | Pozisyon kazancı vb. |
| Olumsuz (kayıp) | #F87171 | #DC2626 | |
| Altın / Gümüş / Bronz | #E8C15A / #C0CAD6 / #D39A6A | #A8780A / #64748B / #A15C2A | Podyum |
| Tahmini / gecikmeli | amber | amber | Tahmin, gecikmeli veri |

Kurallar:
- **Kırmızı** yalnız logo, ince vurgu ve gerçek CANLI/kritik durum içindir; büyük kırmızı zemin kullanılmaz.
- **Amber** = tahmin/gecikmeli. **Favori pilot** = nötr vurgu.
- **Takım renkleri** yardımcı renktir: pilot/takım içerikleri `analiz-v4.js → KIMLIK` tablosundaki arayüz renkleriyle (ana, yardımcı, bant, açık/koyu vurgu) yapılır. Takım rengi logoya uygulanmaz. Bu renkler arayüz önerisidir, resmî marka kodu değildir.
- Seri renkleri (KEŞFET): F2 lacivert/elektrik mavi, F3 grafit/turuncu, F4 İtalya yeşil-beyaz-kırmızı şerit, F1 Academy mor/pembe (`kesfet-v4.css`).

## 3. Tipografi (kalıcı standart, 4.1.1)

| Rol | Yazı tipi | Not |
|---|---|---|
| Logo | Vektör dosya (Kallisto Heavy Italic) | Her zaman dosyadan; yazıyla taklit edilmez |
| Başlık | Inter Bold/ExtraBold, BÜYÜK HARF, harf aralığı +0,03–0,16 em | `--f-baslik` |
| Gövde, düğme, menü, alan, grafik yazısı | Inter Regular–SemiBold | `--f-govde` |
| Sayı / zaman / teknik etiket | JetBrains Mono | `--f-sayi`; puan, tur süresi, sayaç, fark |

- **Site ve tüm marka üretimleri** (grafik, video, sosyal medya) aynı iki aileyi kullanır. Lisans: SIL OFL 1.1 (ücretsiz, web'de barındırılabilir); metinler `fonts/OFL-*.txt`.
- Dosyalar yerel WOFF2: `fonts/ru-inter.woff2`, `ru-inter-italic.woff2` (Inter 4.1), `ru-jetbrains-mono.woff2` (2.304); Latin alt kümesi, Türkçe tam. Dış font servisi (Google Fonts, Adobe vb.) kullanılmaz.
- Font yalnız `tipografi.css` içinde tanımlanır; başka CSS/JS dosyasında aile adı yazılmaz, `var(--f-…)` kullanılır. Ağırlık: Inter 100–900, Mono 100–800.
- Emoji ve birkaç teknik işaret (ör. ▸ dışındaki oynatma/uyarı simgeleri) fontta yoksa cihazın simge fontundan gelir.

## 4. Tasarım dili
- **Premium %70 / Race Control %30**: koyu, teknik, temiz; bol boşluk; ince çizgi ve ızgara; veri önce.
- Kart sistemi: 12–16 köşe yarıçapı, 1 px çizgi, düz zemin; büyük filigran sayılar (pilot numarası, seri kodu) %16–24 opaklık.
- Neon, parlama (glow), lens flare, krom, 3B metin, aşırı degrade **yok**.

### 4.1 Kart standardı (site, grafik, video, sosyal medya)
- **Üst şerit:** kartın üst kenarında 3 px renk şeridi; rengin ilk %55'i kategori ana rengi, sona doğru ikinci renge geçer. Köşe yarıçapını izler.
- **Yansıma:** üstten aşağı kaybolan hafif renk perdesi (açık zemin %8, koyu zemin %12; ~150 px'te biter, mobilde ~120 px). Gölge, blur, parlama yok.
- **Kategori renkleri** (açık zemin → koyu zemin, ana · ikinci):

| Kategori | Açık | Koyu |
|---|---|---|
| Yarış Haftası / sıradaki yarış | #4f46e5 · #0ea5e9 | #818cf8 · #38bdf8 |
| Takvim | #2563eb · #06b6d4 | #60a5fa · #22d3ee |
| Hava | #0284c7 · #7dd3fc | #38bdf8 · #bae6fd |
| Tahmin | #7c3aed · #c026d3 | #a78bfa · #e879f9 |
| Şampiyonluk senaryosu / şampiyonlar | #a8780a · #d6b04a | #e8c15a · #f5dc8f |
| Puan durumu | #475569 · #2563eb | #94a3b8 · #60a5fa |
| Yarış analizi / karşılaştırma | #0f766e · #14b8a6 | #2dd4bf · #5eead4 |
| Yarışın hikâyesi | #475569 · #94a3b8 | #94a3b8 · #cbd5e1 |
| Lastik | #15803d · #65a30d | #4ade80 · #a3e635 |
| Ghost Lap / telemetri | #0891b2 · #7c3aed | #22d3ee · #a78bfa |
| Pistler | #334155 · #ea580c | #94a3b8 · #fb923c |
| Grafikler | #2563eb · #7c3aed | #60a5fa · #a78bfa |
| Öğren | #4d7c0f · #16a34a | #a3e635 · #4ade80 |

- **Takım ve seri kartları** kendi kimliklerini kullanır: takımlar `analiz-v4.js` → `KIMLIK`, seriler F2 lacivert/mavi, F3 grafit/turuncu, F4 İtalya yeşil-beyaz-kırmızı, F1 Academy mor/pembe.
- **Durum renkleri kategori rengi olarak kullanılmaz:** kırmızı = gerçek CANLI / kritik, amber = tahmini / gecikmeli, yeşil = bitti / olumlu.
- Yalnız ana içerik kartlarına; tablo satırı ve küçük alt kutulara uygulanmaz. Kaynak dosya: `kart-v4.css` (yeni kart: `data-v4k="<kategori>"`).
- Sosyal medya ve video kartları (bilgi kartı, puan tablosu, yarış özeti) aynı şerit + yansıma dilini ve aynı kategori rengini kullanır.
- Animasyon: kısa ve işlevsel (150–400 ms, yumuşak ease); yarış ışıkları/sayaç gibi race-control öğeleri ölçülü.
- Dil: Türkçe, sade, doğru. Veri uydurulmaz; kaynak ve tarih belirtilir; tahmin "tahmini" diye etiketlenir.

## 5. Sosyal medya ve video standartları

| Format | Boyut | Logo | Not |
|---|---|---|---|
| YouTube kanal görseli | 2560×1440 (güvenli alan 1546×423 ortada) | Koyu zemin logo, ortada | Koyu zemin + ince ızgara |
| YouTube profil | 800×800 (dosya 1080) | Profil ikonu | |
| YouTube kapak (thumbnail) | 1280×720 | Sol üst veya sağ üst, genişlik %14–18 | Büyük başlık (≤5 kelime), tek odak; sağ alt köşe zaman damgası için boş |
| Uzun video (15–30 dk) | 1920×1080 | Filigran sağ üst, genişlik %8–10, %60–70 opaklık | Alt bant: koyu kart + kırmızı ince çizgi |
| YouTube Shorts / Reels / Story | 1080×1920 | Üst güvenli alan içinde (üstten 250 px aşağı), genişlik %28–32 | Alttan 420 px ve sağdan 140 px arayüz için boş |
| Instagram post / carousel | 1080×1350 (4:5) | Sol üst veya alt orta, genişlik %18–22 | Carousel: sağ üstte "1/6" sayfa göstergesi |
| Yarış öncesi / sonrası grafik | 1080×1350 ve 1920×1080 | Koyu zemin logo | Başlık + tarih + kaynak satırı zorunlu |
| Pilot / takım karşılaştırma | aynı | Koyu zemin logo | Takım renkleri KIMLIK tablosundan; iki taraf eşit ağırlık |
| İstatistik / infografik | aynı | Koyu zemin logo | Sayılar monospace; kaynak + veri tarihi alt satırda |
| Intro (≤ 3 sn) / outro (5–10 sn) | 1920×1080, 1080×1920 | Logo dosyası; rozet önce, TAKİP sonra (konum sabit, ölçek değişmez) | Ses: kısa, temiz; neon/parlama yok |

Her içerikte: logo dosyası, marka renkleri, Inter, kaynak ve tarih satırı, gerekiyorsa "bağımsız taraftar projesi" notu.

## 6. Doğrulama ve yeniden üretme
- Üretici: `python3 marka/araclar/logo_uret.py` (Chromium ölçümü + fontTools vektör + rsvg-convert PNG).
- Karşılaştırma: `python3 marka/araclar/logo_karsilastir.py acik marka/logo/f1takip-logo-acik-zemin.svg` (ve `koyu`). Canlı site logosu ile SVG 8× büyütmede piksel piksel karşılaştırılır. 3 Aralık 2026 sonucu: ortalama fark 1,5/255, farklı piksel ≈ %1 (yalnız kenar yumuşatma).
- Logo değişikliği yalnız marka sahibinin onayıyla yapılır; değişirse bu dosya, `logo-olculeri.json` ve skill birlikte güncellenir.
