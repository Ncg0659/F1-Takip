# 4.0.0'dan itibaren v4 varsayılan. Eski v3 çekirdek testleri v3 düzenini (geçici geri dönüş seçeneği) denetlemeye devam eder:
# calistir.sh her testi bu sarmalayıcıyla çalıştırır. Her yeni tarayıcı bağlamına, sayfa betiklerinden ÖNCE çalışan küçük bir
# başlangıç betiği eklenir: adreste ?nav= yoksa ve cihazda görünüm seçimi ("f1-nav4") hiç yoksa "0" yazılır = "Eski görünümü
# kullan"ı seçmiş kullanıcı. ?nav=v4 açan v4 testleri etkilenmez ("1" yazılır). Varsayılanı (v4) ölçen testler bağlam açmadan önce
# os.environ["F1_V3_SABITLE"] = "0" yapar. Kullanım: python3 araclar/v3_sabitle.py bugun_v3_test.py
import os, sys, runpy
from playwright.sync_api import _generated as G

JS = "try{ if(!/[?&]nav=/.test(location.search) && localStorage.getItem('f1-nav4')===null) localStorage.setItem('f1-nav4','0'); }catch(e){}"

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
    sys.path.insert(0, os.path.dirname(hedef))
    runpy.run_path(hedef, run_name="__main__")
