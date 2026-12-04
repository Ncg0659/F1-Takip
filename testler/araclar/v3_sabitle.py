# 4.0.0'dan itibaren v4 varsayılan. Eski v3 çekirdek testleri v3 düzenini (geçici geri dönüş seçeneği) denetlemeye devam eder:
# calistir.sh her testi bu sarmalayıcıyla çalıştırır. Her yeni tarayıcı bağlamına, sayfa betiklerinden ÖNCE çalışan küçük bir başlangıç
# betiği eklenir: window.__V4_VARSAYILAN değiştirilemez biçimde false yapılır (index.html'deki "var __V4_VARSAYILAN = true;" ataması
# sessizce etkisiz kalır) → sayfa 3.9.0 davranışıyla açılır: v3, v4 yalnız ?nav=v4 ile. localStorage'a HİÇ yazılmaz (sayfa açılışında
# depolamaya yazmak, Chromium'da önceki sayfanın son yazmalarıyla yarışıp rastgele test hatalarına yol açıyordu).
# nav_v4_* testleri (güvenlik ağı hariç) sabitlemesiz çalışır; varsayılanı ölçen bölümler os.environ["F1_V3_SABITLE"] = "0" yapar.
# Kullanım: python3 araclar/v3_sabitle.py bugun_v3_test.py
import os, sys, runpy
from playwright.sync_api import _generated as G

JS = "try{ Object.defineProperty(window, '__V4_VARSAYILAN', { value: false, writable: false, configurable: false }); }catch(e){}"

def _ekle(ctx):
    if os.environ.get("F1_V3_SABITLE", "1") == "1":
        try: ctx.add_init_script(JS)
        except Exception: pass
    return ctx

_nc = G.Browser.new_context
def new_context(self, *a, **k): return _ekle(_nc(self, *a, **k))
G.Browser.new_context = new_context
_np = G.Browser.new_page
def new_page(self, *a, **k):
    pg = _np(self, *a, **k); _ekle(pg.context); return pg   # örtük bağlam: ilk yükleme öncesi eklenir (sayfa henüz boş)
G.Browser.new_page = new_page

if __name__ == "__main__":
    hedef = os.path.abspath(sys.argv[1]); sys.argv = sys.argv[1:]
    # v4 testleri (nav_v4_*, güvenlik ağı hariç: o eski ekranları v3 geri dönüşünde denetler) her sayfayı ?nav=v4 / ?nav=v3 ile açıkça ister ve varsayılanı kendileri ölçer: sabitleme yalnız eski v3 testlerine.
    # (Not: başlangıç betiğinin localStorage yazması, v4 testlerinin sahte saatli canlı/hava kontrollerinde zamanlama yan etkisi yaptı.)
    if os.path.basename(hedef).startswith("nav_v4_") and os.path.basename(hedef) != "nav_v4_guvenlik_test.py" and "F1_V3_SABITLE" not in os.environ: os.environ["F1_V3_SABITLE"] = "0"
    sys.path.insert(0, os.path.dirname(hedef))
    runpy.run_path(hedef, run_name="__main__")
