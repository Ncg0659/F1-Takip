# Çekirdek paket dışındaki eski test hataları (kayıt)

Tarih: 5 Aralık 2026 · Dal: `gelistirme/tr-en-e2` · Durum: **kapsam dışı, düzeltilmedi** (ayrı iş olarak ele alınacak).

Bu testler `bash testler/calistir.sh` çekirdek listesinde değil. Kendi klasörlerinden (`cd testler/state/baglam && python3 <dosya>`) çalıştırıldı.
Çekirdek paket (37 dosya) bu dalda tamamen geçiyor.

| Test | Sonuç (E2) | E1 dalında | Not |
|---|---|---|---|
| `state/baglam/baglam_ui_test.py` | 42/43 · G1 rozet 'RESCHEDULED' | 42/43 · aynı | E2'nin yol açtığı 4 farklılık düzeltildi (saat etiketi TSİ beklentisi, "SPRINT" büyük harf). Kalan hata eski. |
| `state/baglam/ticker_prog_test.py` | 26/27 · 5 dk'da bsky çağrı sayısı | 26/27 · aynı | Eski. |
| `state/baglam/yo2_ui_test.py` | Y15, Y16 (yeniden çizimde OpenF1 çağrısı) | aynı | Eski. |
| `state/baglam/rc_ui_test.py` | R1 'Seans Olayları' bulunamadı, tıklama zaman aşımı | aynı | Eski; test v4 varsayılanından önce yazılmış (v3 düzenini bekliyor). |
| `state/baglam/hava_ui_test.py`, `laps_ui_test.py`, `ovt_ui_test.py`, `pit_ui_test.py` | İlk adımda bölüm bulunamadı, tıklama zaman aşımı | E1'de ayrıca ölçülmedi | `rc_ui_test` ile aynı kalıp (aynı yardımcı ve aynı v3 beklentisi). |
| `state/baglam/ticker_unit.js` | 59/60 · "planlı süre dışı (Sprint 09:41Z, Q arası)" | 59/60 · aynı | Eski; gerçek saate bağlı. |
| `a7-v3/*_ui_test.py` | Çıktı yok | — | `uyarla.py` ile çalıştırılan yardımcı dosyalar; tek başına sonuç basmıyor. |

Olası ortak neden: bu testler 4.0.0 öncesinde yazıldı ve `v3_sabitle` sarmalayıcısı olmadan v4 varsayılan düzende açılıyor. Düzeltme ayrı bir test bakım işi olarak planlanmalı.

## Çekirdek pakette tarihe bağlı hata (9 Aralık 2026) — ÇÖZÜLDÜ (E5, 11 Aralık 2026)
- Çözüm: `motion_v2_test` sayfayı sabit test saatiyle açar (`page.clock.set_system_time("2026-11-20T10:00:00Z")`, fikstür takviminin içinde). Yalnız test değişti; production kodu aynı. Sonuç 28/28 (pist bulunduğu için ek pist kontrolleri de koşuyor).
- Eski kayıt:
- `motion_v2_test` · 19/20 · "BUGÜN pisti bulundu": sezon bittiği için BUGÜN ekranında pist çizimi yok (`#sekme-bugun .bg-hat` bulunmuyor). `main` (d2215be) üzerinde aynı sonuç alındı; E2'den kaynaklanmıyor. Sezon arası fikstürüyle test bakımı ayrı iş.
- Aynı turda çekirdek paketin kalan 36 dosyası E2 dalında (8423270) tamamen geçti.

## E5 yeniden ölçümü (11 Aralık 2026, dal `gelistirme/tr-en-e5`, sürüm 4.1.0 öncesi)
Paket dışı eski testler yeniden koşturuldu; sonuçlar yukarıdaki tabloyla aynı. Hiçbiri dil entegrasyonundan kaynaklanmıyor, bu yüzden TR/EN kapsamı dışında bırakıldı:
- `baglam_ui_test` 42/43 (G1 rozet 'RESCHEDULED' ↔ 'YENİ SAAT': v3 rozet metni beklentisi), `ticker_prog_test` 26/27 (bsky çağrı sıklığı), `yo2_ui_test` Y15/Y16 (yeniden çizimde OpenF1 çağrısı),
  `rc_ui_test` ve `hava_ui_test` (v3 düzeni beklentisi, tıklama zaman aşımı), `ticker_unit.js` 59/60 (gerçek saate bağlı).
- Ortak neden aynı: 4.0.0 öncesi yazılmış, v3 düzenini ve gerçek saati bekleyen testler. Ayrı test bakım işi olarak kalır.
