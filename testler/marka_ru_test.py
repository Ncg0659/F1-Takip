# Race Unfolded marka geçişi (v4 kontrolleri ?nav=v4 ile; K2 eski görünüm v3): logo/ikon/manifest/sw dosyaları, başlık logosu (tema + ekran genişliği), alt başlık TR/EN (?dil=en),
# bağımsız proje notu, giriş animasyonu logosu, logo → ana sayfa, kullanıcı ayarlarının (tema, favori, nav) korunması. Ağ: dış istekler boş yanıt.
import http.server, functools, threading, re, os, json
from playwright.sync_api import sync_playwright
from PIL import Image
SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SONUC = []
def kontrol(ad, ok, det=""):
    SONUC.append(bool(ok)); print(("PASS " if ok else "FAIL ") + ad + ("" if ok else " | " + str(det)[-400:]))
TR = "Formula 1 yarış analizleri ve sezon arşivi"; EN = "Formula 1 race analysis and season archive"
html = open(os.path.join(SITE, "index.html"), encoding="utf-8").read()
sw = open(os.path.join(SITE, "sw.js"), encoding="utf-8").read()
man = json.load(open(os.path.join(SITE, "manifest.webmanifest"), encoding="utf-8"))

# --- dosyalar ---
kontrol("M1 sayfa başlığı ve iOS ana ekran adı Race Unfolded", "<title>Race Unfolded</title>" in html and 'apple-mobile-web-app-title" content="Race Unfolded"' in html)
kontrol("M2 manifest adı/kısa adı Race Unfolded, açıklama TR alt başlık", man["name"] == "Race Unfolded" and man["short_name"] == "Race Unfolded" and TR in man["description"], man)
ik = {i["src"]: i for i in man["icons"]}
boyut_ok = all(os.path.exists(os.path.join(SITE, s)) and Image.open(os.path.join(SITE, s)).size == tuple(int(x) for x in i["sizes"].split("x")) for s, i in ik.items())
kontrol("M3 manifest ikonları (192/512/maskable) yeni dosyalar, boyutları doğru", set(ik) == {"ru-icon-192.png", "ru-icon-512.png", "ru-icon-maskable-512.png"} and boyut_ok, list(ik))
favs = [("ru-favicon-16.png", 16), ("ru-favicon-32.png", 32), ("ru-apple-touch-icon.png", 180)]
kontrol("M4 favicon 16/32, apple-touch 180, ico var", all(Image.open(os.path.join(SITE, f)).size == (n, n) for f, n in favs) and os.path.exists(os.path.join(SITE, "ru-favicon.ico")))
kontrol("M5 eski F1 TAKİP ikon dosyalarına bağlantı kalmadı", not re.search(r'href="\./(favicon|apple-touch-icon|icon-)', html) and not re.search(r'"\./(favicon|apple-touch-icon|icon-\d)', sw))
web = os.path.join(SITE, "marka", "race-unfolded", "web")
svgler = {f: open(os.path.join(web, f), encoding="utf-8").read() for f in ["ru-logo-koyu-zemin.svg", "ru-logo-acik-zemin.svg", "ru-simge.svg"]}
kontrol("M6 web logoları zeminsiz (rect yok), meta veri yok", all("<rect" not in s and "c2pa" not in s for s in svgler.values()))
kaynak = open(os.path.join(SITE, "marka", "race-unfolded", "kaynak", "RaceUnfolded_Logo.svg"), encoding="utf-8").read()
yol = lambda s: re.findall(r' d="([^"]+)"', s)
kontrol("M7 çizim aynen korundu (path verisi kaynakla birebir; açık sürümde yalnız yazı rengi lacivert)",
        yol(svgler["ru-logo-koyu-zemin.svg"]) == yol(kaynak) and yol(svgler["ru-logo-acik-zemin.svg"]) == yol(kaynak)
        and "#F7F2E8" not in svgler["ru-logo-acik-zemin.svg"] and "#FF521F" in svgler["ru-logo-acik-zemin.svg"])
kontrol("M8 logo dosyaları ve dil.js/marka-ru.css precache'te", all(x in sw for x in ["ru-logo-koyu-zemin.svg", "ru-logo-acik-zemin.svg", "ru-simge.svg", "./dil.js?v=", "./marka-ru.css?v="]))

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=SITE)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BOS = '{"MRData":{"RaceTable":{"Races":[]},"StandingsTable":{"StandingsLists":[]}}}'
def ag(r):
    if r.request.resource_type in ("script", "stylesheet", "image", "font"): return r.abort()   # dış kütüphane/CDN: erişilemez gibi
    return r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=BOS)

def ac(b, w, tema, sorgu="", depo=None, giris_atla=True):
    cx = b.new_context(viewport={"width": w, "height": 844})
    cx.route(re.compile(r"^https?://(?!127\.0\.0\.1).*"), ag)
    js = "try{"
    if giris_atla: js += "sessionStorage.setItem('f1-mo2-isik','1');"
    js += "localStorage.setItem('f1-tema','%s');" % tema
    for k, v in (depo or {}).items(): js += "localStorage.setItem(%s,%s);" % (json.dumps(k), json.dumps(v))
    js += "}catch(e){}"
    cx.add_init_script(js)
    pg = cx.new_page(); hata = []; pg.on("pageerror", lambda e: hata.append(str(e)))
    pg.goto("http://127.0.0.1:%d/index.html%s" % (PORT, sorgu)); pg.wait_for_timeout(2500)
    return cx, pg, hata

GORUNEN = """(()=>{const v=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);
  return c.display!=='none'&&c.visibility!=='hidden'&&r.width>0?{w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),ok:e.tagName!=='IMG'||(e.complete&&e.naturalWidth>0)}:null};
  return {k:v('#rc-bar .ru-logo-k'),a:v('#rc-bar .ru-logo-a'),s:v('#rc-bar .ru-simge'),alt:v('#rc-bar .ru-alt'),satir:v('#ru-alt-satir'),
    altMetin:(document.querySelector('#rc-bar .ru-alt')||{}).textContent,satirMetin:(document.querySelector('#ru-alt-satir')||{}).textContent,
    not:(document.querySelector('#ru-bagimsiz')||{}).textContent,aria:(document.querySelector('#rc-bar .rc-sol')||{getAttribute:()=>null}).getAttribute('aria-label'),
    ara:(()=>{const a=document.querySelector('#rc-bar .ru-alt'),s=document.querySelector('#rc-bar .rc-sag');if(!a||!s||!a.offsetWidth)return null;const sl=[...s.children].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect().left);return Math.round(Math.min(...sl,s.getBoundingClientRect().left)-a.getBoundingClientRect().right)})(),
    sag:(document.querySelector('#rc-bar .rc-sag')||document.body).getBoundingClientRect().right|0,vw:innerWidth}})()"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for w in [320, 390, 768, 1024, 1280, 1440]:
        for tema in ["koyu", "acik"]:
            cx, pg, hata = ac(b, w, tema, "?nav=v4")             # v4 görünüm açıkça (test sarmalayıcısı varsayılanı v3'e sabitler)
            g = pg.evaluate(GORUNEN)
            if w < 1000:
                ok = g["s"] and g["s"]["ok"] and not g["k"] and not g["a"] and 20 <= g["s"]["h"] <= 24 and g["satir"] and g["satirMetin"] == TR and not g["alt"]
            else:
                dogru, yanlis = (g["k"], g["a"]) if tema == "koyu" else (g["a"], g["k"])
                ok = dogru and dogru["ok"] and not yanlis and not g["s"] and 16 <= dogru["h"] <= 20
                ok = ok and g["satir"] and g["satirMetin"] == TR
            kontrol("B %d px %s: doğru logo sürümü yüklendi, alt başlık TR, hata yok" % (w, tema), ok and not hata, (g, hata))
            if w in (390, 1280) and tema == "koyu":
                kontrol("B %d px: bağımsız proje notu ve ana sayfa erişilebilir adı" % w, g["not"] and "bağımsız bir taraftar projesidir" in g["not"] and g["aria"] == "Race Unfolded — ana sayfa", g)
            cx.close()
    # EN önizleme (yalnız marka metinleri; kalıcı ayar yazılmaz)
    cx, pg, hata = ac(b, 1440, "koyu", "?nav=v4&dil=en")
    g = pg.evaluate(GORUNEN)
    kontrol("E1 ?dil=en: alt başlık ve not İngilizce, html lang tr kalır, dil ayarı depoya yazılmaz",
            g["satirMetin"] == EN and "independent fan project" in (g["not"] or "") and pg.evaluate("document.documentElement.lang") == "tr"
            and pg.evaluate("Object.keys(localStorage).filter(k=>/dil|lang/i.test(k)).length") == 0 and not hata, (g, hata))
    cx.close()
    cx, pg, hata = ac(b, 390, "koyu", "?nav=v4&dil=en")
    kontrol("E2 ?dil=en mobil: alt başlık satırı İngilizce", pg.evaluate(GORUNEN)["satirMetin"] == EN, pg.evaluate(GORUNEN))
    cx.close()
    # kullanıcı ayarları korunur (tema, favori, v3/v4 seçimi)
    depo = {"f1-favori-v1": json.dumps({"pilot": "antonelli"}), "f1-nav4": "0"}
    cx, pg, hata = ac(b, 390, "acik", "", depo)
    k = pg.evaluate("({t:localStorage.getItem('f1-tema'),f:localStorage.getItem('f1-favori-v1'),n:localStorage.getItem('f1-nav4'),attr:document.documentElement.getAttribute('data-tema'),v4:document.documentElement.getAttribute('data-v4')})")
    kontrol("K1 tema/favori/görünüm ayarları aynen (açık tema, v3 seçimi korunur)", k["t"] == "acik" and k["attr"] == "acik" and k["f"] == depo["f1-favori-v1"] and k["n"] == "0" and k["v4"] != "1", k)
    kontrol("K2 eski görünümde (v3) de Race Unfolded simgesi", pg.evaluate(GORUNEN)["s"] is not None, pg.evaluate(GORUNEN))
    cx.close()
    # logo → ana sayfa (v4)
    cx, pg, hata = ac(b, 390, "koyu", "?nav=v4")
    pg.evaluate("sekmeAc('yaris')"); pg.wait_for_timeout(600); pg.click("#rc-bar .rc-sol"); pg.wait_for_timeout(800)
    kontrol("L1 logoya dokununca ANA SAYFA", pg.evaluate("!!document.querySelector('#sekme-sezon') && getComputedStyle(document.querySelector('#sekme-sezon')).display!=='none'"))
    cx.close()
    # giriş animasyonu
    cx, pg, hata = ac(b, 390, "koyu", giris_atla=False)
    pg.wait_for_timeout(2200)
    y = pg.evaluate("(()=>{const i=document.querySelector('.mo2-marka img');return i?[i.getAttribute('src'),i.complete&&i.naturalWidth>0]:null})()")
    kontrol("G1 giriş animasyonunda Race Unfolded logosu (eski F1 TAKİP yazısı yok)", y and y[0].endswith("ru-logo-koyu-zemin.svg") and y[1] and "TAKİP" not in pg.evaluate("(document.querySelector('.mo2-marka')||{}).textContent||''"), y)
    cx.close()
    b.close()
srv.shutdown()
print(sum(SONUC), "/", len(SONUC))
