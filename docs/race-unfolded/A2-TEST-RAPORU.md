# A2 — Takvim ve Seans Arayüzü: test raporu (26 Aralık 2026)

Dal `gelistirme/takvim-a2`, sürüm 4.2.0. Önizleme: yalnız adreste `?takvim=1` varken (cihazda saklanmaz).

## Sonuçlar
| Test | Ortam | Sonuç |
|---|---|---|
| Çekirdek regresyon (`testler/calistir.sh`, yeni takvim testi dahil) | Chromium | tüm dosyalar geçti |
| `nav_v4_takvim_test` | Chromium, 320–1440 px, açık/koyu, TR/EN, çevrimdışı | 57/57 |
| `webkit_takvim_test` | WebKitGTK 2.52.6 (1280 ve 500 px, çevrimdışı) | 27/27 |
| `seri_takvim_test` canlı kaynakla | sportstimes/f1 | 13/13 |

## Denenmeyenler
- Gerçek Safari (macOS) ve gerçek iPhone: denenmedi. WebKitGTK aynı motor ailesidir, Safari değildir.
- WebKit penceresi 500 px'in altına inmedi; 320–390 px yalnız Chromium'da ölçüldü.
- Puan durumu kaynağı (Wikipedia) test ortamında engelliydi; mevcut puan bölümü `nav_v4_kesfet_test` fikstürleriyle doğrulandı.

## Bilinen sınırlar / teknik borç
1. İptal edilip kaynaktan silinen yarış, eksik veri sayılıp ekranda kalabilir (uyarı gösterilir).
2. `veri/takvim/` yedeği elle güncellenir.
3. Seans bitişleri sabit sürelerle tahmin edilir; ekranda yalnız başlangıç saati gösterilir.
4. 2027 ve Formula E 2026–27 takvimi kaynakta yok; bugün sıradaki yarış görünmez.
5. İtalya F4: otomatik kaynak yok, seans saati gösterilmez.
6. Formula E puan durumu ve sonuçları bu aşamada yok.
