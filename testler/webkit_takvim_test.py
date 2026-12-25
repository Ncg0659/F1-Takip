# A2 — WebKit motoru denetimi (WebKitGTK + WebKitWebDriver; Safari'nin KENDİSİ DEĞİL, gerçek iPhone da değil).
#   Gerekir: apt-get install webkit2gtk-driver xvfb · Çalıştır: xvfb-run -a python3 testler/webkit_takvim_test.py  (çekirdek regresyonda yok)
import functools, http.server, json, os, subprocess, threading, time, urllib.request, base64
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sonuc = []
def t(ad, kosul, ek=""):
    sonuc.append(bool(kosul)); print(("PASS " if kosul else "FAIL ") + ad + ("" if kosul else "  → %s" % str(ek)[:300]))
class Sessiz(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Sessiz, directory=REPO))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
D = "http://127.0.0.1:4466"
def wd(yontem, yol, veri=None):
    r = urllib.request.Request(D + yol, method=yontem, data=None if veri is None else json.dumps(veri).encode(), headers={"content-type": "application/json"})
    with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r, timeout=90) as y: return json.load(y)["value"]
surucu = subprocess.Popen(["WebKitWebDriver", "--port=4466"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
try:
    s = wd("POST", "/session", {"capabilities": {"alwaysMatch": {"browserName": "MiniBrowser", "webkitgtk:browserOptions": {"args": ["--automation"]}}}})
    K = "/session/" + s["sessionId"]
    print("bilgi: motor", s["capabilities"].get("browserName"), s["capabilities"].get("browserVersion"))
    js = lambda kod, *a: wd("POST", K + "/execute/sync", {"script": kod, "args": list(a)})
    def bekle(kosul, sn=30):
        for _ in range(sn * 4):
            if js("return !!(%s)" % kosul): return True
            time.sleep(.25)
        return False
    def git(u): wd("POST", K + "/url", {"url": u}); bekle("window.KesfetV4 && window.SeriTakvimUI")
    def seri(k):
        js("KesfetV4.seri(arguments[0])", k)
        ok = bekle("document.querySelector(\"#kf4 [data-stk-yuva='%s'] .stk-grup\")" % k, 20); time.sleep(.6); return ok
    def goruntu(ad): open("/tmp/f1-ekran/" + ad, "wb").write(base64.b64decode(wd("GET", K + "/screenshot")))
    git(URL + "?nav=v4&takvim=1"); time.sleep(3)
    js("window.__h=[]; addEventListener('error', e => __h.push(e.message)); addEventListener('unhandledrejection', e => __h.push(String(e.reason)))")
    for genislik in [1280, 500]:
        wd("POST", K + "/window/rect", {"width": genislik, "height": 900}); time.sleep(1)
        ic = js("return innerWidth")
        for dil in ["tr", "en"]:
            js("RUDil.sec(arguments[0])", dil); time.sleep(.8)
            for k in ["f2", "f3", "f1a", "fe"]:
                t("W %dpx %s %s: takvim üç grupla çiziliyor" % (ic, dil, k), seri(k) and js("return document.querySelectorAll('#kf4 [data-stk-grup]').length") == 3)
            t("W %dpx %s: yatay taşma yok" % (ic, dil), js("return document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0)
    js("RUDil.sec('tr')"); seri("f2")
    js("document.querySelector('#kf4 [data-stk-grup=gecmis] [data-stk-ac]').click()")
    t("W kart açılır, seans saatleri TSİ", js("return document.querySelector('#kf4 [data-stk-grup=gecmis] .stk-panel:not([hidden]) .stk-s-saat').textContent").endswith("TSİ"))
    t("W Intl Europe/Istanbul dönüşümü", js("return SeriTakvim.turkiye('2026-07-04T11:15:00Z').saat") == "14:15")
    js("document.querySelector('#kf4 [data-stk-yuva]').scrollIntoView()"); time.sleep(.5); goruntu("wk-500-f2.png")
    t("W sayfa hatası yok", js("return window.__h") == [], js("return window.__h"))
    # çevrimdışı: service worker kurulduktan sonra yerel sunucu kapatılır
    sw = bekle("navigator.serviceWorker && navigator.serviceWorker.controller", 40)
    t("W service worker kuruldu", sw)
    if sw:
        time.sleep(3); srv.shutdown(); srv.server_close()
        wd("POST", K + "/refresh", {}); ok = bekle("window.KesfetV4 && window.SeriTakvimUI", 40); time.sleep(2)
        t("W çevrimdışı (sunucu kapalı): uygulama açılıyor", ok)
        for k in ["f2", "fe"]:
            t("W çevrimdışı %s takvimi" % k, ok and seri(k) and js("return document.querySelectorAll('#kf4 .stk-kart').length") > 0)
    wd("DELETE", K)
finally:
    surucu.terminate()
print("TOPLAM %d/%d" % (sum(sonuc), len(sonuc)))
