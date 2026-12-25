# A1 takvim veri katmanı: birim testleri (node) + gerçek tarayıcıda kontrol (Chromium, yerel sunucu; kaynak istekleri taklit edilir).
#   Canlı kaynakla denemek için: F1_CANLI_TAKVIM=1 (ağ gerekir; çekirdek regresyonda kapalıdır).
import functools, http.server, json, os, subprocess, sys, threading
from playwright.sync_api import sync_playwright

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sonuc = []
def t(ad, kosul, ek=""):
    sonuc.append(bool(kosul)); print(("PASS " if kosul else "FAIL ") + ad + ("" if kosul else "  → %s" % (ek,)))

b = subprocess.run(["node", os.path.join(REPO, "testler", "seri_takvim_birim.js")], capture_output=True, text=True)
print(b.stdout, end="")
t("birim testleri çıkış kodu 0", b.returncode == 0, b.stderr[-300:])

class Sessiz(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Sessiz, directory=REPO))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/" % srv.server_address[1]

with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(timezone_id="America/New_York")   # cihaz saat dilimi sonucu etkilememeli
    pg = ctx.new_page(); hatalar = []
    pg.on("pageerror", lambda e: hatalar.append(str(e)))
    kaynak = {"acik": False}
    veri = {"races": [{"name": "A", "slug": "a", "round": 1, "sessions": {"feature": "2026-07-04T11:15:00Z"}}]}
    def yonlendir(route):
        if not kaynak["acik"]: return route.abort()
        if route.request.url.endswith("/f2/2026.json"):
            return route.fulfill(status=200, headers={"access-control-allow-origin": "*"}, content_type="text/plain", body=json.dumps(veri))
        return route.fulfill(status=404, headers={"access-control-allow-origin": "*"}, body="yok")
    ctx.route("https://raw.githubusercontent.com/**", yonlendir)
    pg.route(URL + "bos.html", lambda r: r.fulfill(content_type="text/html", body="<!doctype html><meta charset=utf-8><title>t</title><script src='seri-takvim.js'></script>"))
    AL = "k => SeriTakvim.al(k).then(r => ({durum: r.durum, z: r.sezonlar.map(z => [z.yil, z.katman, z.yarislar.length])}))"

    pg.goto(URL + "bos.html")
    r = pg.evaluate(AL, "f2")
    t("tarayıcı: kaynak engelli → depodaki yedek", r["durum"] == "hazir" and r["z"] == [[2025, "yedek", 14], [2026, "yedek", 14]], r)
    for kod in ("f3", "f1a", "fe"):
        r = pg.evaluate(AL, kod)
        t("tarayıcı: %s yedekten okunur" % kod, r["durum"] == "hazir" and len(r["z"]) == 2, r)
    t("tarayıcı: cihaz New York'ta olsa da Türkiye saati", pg.evaluate("SeriTakvim.turkiye('2026-07-04T11:15:00Z').saat") == "14:15")

    pg.evaluate("localStorage.clear()"); pg.reload(); kaynak["acik"] = True
    veri = {"races": json.load(open(os.path.join(REPO, "veri/takvim/f2-2026.json"), encoding="utf-8"))["veri"]["races"]}
    r = pg.evaluate(AL, "f2")
    t("tarayıcı: kaynak açık → kaynaktan, 404 yıl yedekten", r["z"] == [[2025, "yedek", 14], [2026, "kaynak", 14]], r)
    kaynak["acik"] = False; pg.reload()
    r = pg.evaluate(AL, "f2")
    t("tarayıcı: yeniden açılışta localStorage önbelleği", [2026, "onbellek", 14] in r["z"], r)
    t("tarayıcı: sayfa hatası yok", not hatalar, hatalar)

    if os.environ.get("F1_CANLI_TAKVIM") == "1":
        proxy = os.environ.get("HTTPS_PROXY")
        br2 = p.chromium.launch(proxy={"server": proxy, "bypass": "127.0.0.1"} if proxy else None)
        pg2 = br2.new_context(ignore_https_errors=False).new_page()
        pg2.route(URL + "bos.html", lambda r: r.fulfill(content_type="text/html", body="<!doctype html><script src='seri-takvim.js'></script>"))
        pg2.goto(URL + "bos.html")
        for kod in ("f2", "f3", "f1a", "fe"):
            r = pg2.evaluate(AL, kod)
            t("CANLI %s: güncel veri kaynaktan" % kod, any(z[1] == "kaynak" for z in r["z"]), r)
        br2.close()
    br.close()
srv.shutdown()
print("TOPLAM %d/%d" % (sum(sonuc), len(sonuc)))
sys.exit(0 if all(sonuc) else 1)
