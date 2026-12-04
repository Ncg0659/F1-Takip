# v4_gecis_test — Aşama 6: ESKİ yayın → YENİ sürüm PWA geçişi ve kullanıcı verisinin korunması.
# Gerçek tarayıcı + gerçek Service Worker, yerel HTTP sunucusu, dış ağ kesik. Çekirdek pakette değil (git geçmişine bağlı).
#   python3 testler/v4_gecis_test.py                      → eski: origin/main ; yeni: bu çalışma kopyası (beklenen görünüm index.html → __V4_VARSAYILAN'dan okunur)
#   python3 testler/v4_gecis_test.py 16861bb cbfcbda      → birden çok eski sürümden geçiş
#   python3 testler/v4_gecis_test.py --yayin400 [ref...]  → geçici kopyada 4.0.0 provası: __V4_VARSAYILAN=true + surum_esitle 4.0.0
#                                                           (repo değişmez; v4 varsayılan AÇIK beklenir)
# Denetlenen: yeni SW kurulur, eski F1-TAKIP-* önbellekleri silinir, yeni sürüm açılır, tema/favori/kayıtlı tahminler/öğren/scroll
# kayıtları BİREBİR korunur, v4 görünüm kararı (varsayılan / önizleme bayrağı / ?nav=v3 seçimi) doğru ve kalıcı, çevrimdışı açılış, JS hatası yok.
import http.server, threading, subprocess, tempfile, os, re, sys, time, json, shutil
from playwright.sync_api import sync_playwright
SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
ARG = [a for a in sys.argv[1:] if not a.startswith("--")]
YAYIN = "--yayin400" in sys.argv
REFLER = ARG or ["origin/main"]
SONUC = []
def kontrol(ad, ok, det=""):
    SONUC.append(bool(ok)); print(("PASS " if ok else "FAIL ") + ad + ("" if ok else "  | " + str(det)[:300]))

surum_oku = lambda d: re.search(r'<meta name="app-version" content="([^"]+)"', open(os.path.join(d, "index.html"), encoding="utf-8").read()).group(1)
YENI = SITE
if YAYIN:                                             # 4.0.0 provası: geçici kopya (yalnız yayınlanan dosyalar)
    YENI = tempfile.mkdtemp(prefix="v4-yayin-")
    subprocess.run("git ls-files -co --exclude-standard | grep -v '^testler/' | tar -cf - -T - | tar -xf - -C %s" % YENI, shell=True, cwd=SITE, check=True)
    os.makedirs(os.path.join(YENI, "testler", "araclar"), exist_ok=True)
    shutil.copy(os.path.join(SITE, "testler", "araclar", "surum_esitle.py"), os.path.join(YENI, "testler", "araclar"))
    p = os.path.join(YENI, "index.html"); s = open(p, encoding="utf-8").read()
    assert s.count("var __V4_VARSAYILAN = ") == 1     # 4.0.0'dan sonra anahtar zaten açık olabilir; prova yine aynı sonucu üretir
    open(p, "w", encoding="utf-8").write(s.replace("var __V4_VARSAYILAN = false;", "var __V4_VARSAYILAN = true;"))
    if surum_oku(YENI) != "4.0.0":
        subprocess.run([sys.executable, os.path.join(YENI, "testler", "araclar", "surum_esitle.py"), "4.0.0"], check=True)
surum = lambda d: re.search(r'<meta name="app-version" content="([^"]+)"', open(os.path.join(d, "index.html"), encoding="utf-8").read()).group(1)
swv = lambda d: re.search(r'var VERSION = "([^"]+)"', open(os.path.join(d, "sw.js"), encoding="utf-8").read()).group(1)
YS, YSW = surum(YENI), swv(YENI)
VARS = "var __V4_VARSAYILAN = true;" in open(os.path.join(YENI, "index.html"), encoding="utf-8").read()
print("yeni:", YS, YSW, "v4 varsayılan:", VARS)

KOK = {"d": None}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split("?", 1)[0].split("#", 1)[0]
        return os.path.join(KOK["d"], p.lstrip("/") or "index.html")
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache"); super().end_headers()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % PORT
def bekle(pg, js, sn=25):
    t = time.time()
    while time.time() - t < sn:
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(250)
    return False

# kullanıcının cihazında olabilecek kayıtlar (gerçek anahtar adları; içerik temsilî)
TOHUM = {
    "f1-tema": "acik",
    "f1-favori": json.dumps({"pilot": "norris", "takim": "mclaren"}),
    "f1-tahmin-arsiv-v1": json.dumps({"2026-17": {"zaman": "2026-10-08T10:00:00Z", "tahmin": [["norris", 0.31], ["piastri", 0.22]]}}),
    "f1-scroll-telemetry": json.dumps({"toplamPx": 1234567, "gun": "2026-10-08"}),
    "f1-ogren-v1-mod": "ikon",
    "f1-ogren-v1-gorulen": json.dumps(["drs", "pit"]),
    "f1-sampiyon-ek-v1": json.dumps({"surum": 1}),
}
def v4mu(pg): return pg.evaluate("document.documentElement.getAttribute('data-v4')==='1'")

def gecis(p, ref, senaryo):
    ESKI = tempfile.mkdtemp(prefix="v4g-eski-")
    subprocess.run("git archive %s | tar -x -C %s" % (ref, ESKI), shell=True, cwd=SITE, check=True)
    ES, ESW = surum(ESKI), swv(ESKI)
    ad = "[%s %s → %s · %s]" % (ref, ES, YS, senaryo)
    KOK["d"] = ESKI
    b = p.chromium.launch(); cx = b.new_context(viewport={"width": 390, "height": 844}, service_workers="allow")
    cx.add_init_script("try{sessionStorage.setItem('f1-mo2-isik','1')}catch(e){}")
    cx.route(re.compile(r"^https?://(?!127\.0\.0\.1).*"), lambda r: r.abort())
    hata = []; pg = cx.new_page(); pg.on("pageerror", lambda e: hata.append(str(e)))
    pg.goto(URL + ("?nav=v4" if senaryo == "onizleme" else ""))
    kontrol(ad + " E1 eski sürüm SW kontrolünde", bekle(pg, "!!navigator.serviceWorker.controller") and pg.evaluate("document.querySelector('meta[name=app-version]').content") == ES)
    kontrol(ad + " E2 eski önbellek (%s)" % ESW, bekle(pg, "caches.keys().then(k=>k.includes('%s'))" % ESW))
    pg.evaluate("(t)=>{for(const k in t){localStorage.setItem(k,t[k])}}", TOHUM)
    if senaryo == "onizleme": pg.evaluate("localStorage.setItem('f1-nav4','1');localStorage.setItem('f1-nav','v3')")   # v4 önizlemesini açmış kullanıcı
    once = pg.evaluate("()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o}")
    KOK["d"] = YENI
    pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r&&r.update())")
    kontrol(ad + " Y1 yeni SW kuruldu, eski önbellek silindi (yalnız %s)" % YSW, bekle(pg, "caches.keys().then(k=>k.filter(x=>x.startsWith('F1-TAKIP-')).join()==='%s')" % YSW, 35), pg.evaluate("caches.keys()"))
    pg.goto(URL); pg.wait_for_timeout(2500)
    kontrol(ad + " Y2 yeni sürüm açıldı (%s)" % YS, pg.evaluate("document.querySelector('meta[name=app-version]').content") == YS)
    sonra = pg.evaluate("()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o}")
    kayip = {k: (once[k], sonra.get(k)) for k in TOHUM if sonra.get(k) != once[k]}
    kontrol(ad + " Y3 tema, favori, kayıtlı tahminler, öğren ve scroll kayıtları birebir korundu", not kayip, kayip)
    silinen = [k for k in once if k not in sonra and k not in ("f1-nav4",)]
    kontrol(ad + " Y4 eski sürümün yazdığı hiçbir kullanıcı anahtarı silinmedi", not silinen, silinen)
    kontrol(ad + " Y5 tema korunarak uygulandı (açık)", pg.evaluate("document.documentElement.getAttribute('data-tema')") == "acik")
    beklenen = VARS or senaryo == "onizleme"
    kontrol(ad + " Y6 görünüm doğru: %s" % ("v4" if beklenen else "yayındaki v3"), v4mu(pg) == beklenen, pg.evaluate("[document.documentElement.getAttribute('data-v4'),localStorage.getItem('f1-nav4')]"))
    if VARS:
        pg.goto(URL + "?nav=v3"); pg.wait_for_timeout(1500)
        a = v4mu(pg); pg.goto(URL); pg.wait_for_timeout(1500); bb = v4mu(pg)
        kontrol(ad + " Y7 ?nav=v3 eski düzene döner ve seçim kalıcı", not a and not bb, [a, bb])
        pg.goto(URL + "?nav=v4"); pg.wait_for_timeout(1500); c1 = v4mu(pg); pg.goto(URL); pg.wait_for_timeout(1500)
        kontrol(ad + " Y8 ?nav=v4 yeniden açar ve kalıcı", c1 and v4mu(pg))
        kontrol(ad + " Y9 varsayılan v4'te 'ÖNİZLEME' çipi yok, eski görünüm bağlantısı var", pg.locator("#nv4-onizleme").count() == 0 and "Eski görünümü kullan" in pg.inner_text("#nv4-cikis"))
    cx.set_offline(True); pg.reload(); pg.wait_for_timeout(2000)
    kontrol(ad + " Y10 çevrimdışı açılış yeni sürümden", pg.evaluate("document.querySelector('meta[name=app-version]').content") == YS)
    kontrol(ad + " Y11 JS hatası yok", not hata, hata[:3])
    b.close()

with sync_playwright() as p:
    for ref in REFLER:
        for sen in ("normal", "onizleme"):
            gecis(p, ref, sen)
srv.shutdown()
print("\nTOPLAM %d/%d" % (sum(SONUC), len(SONUC)))
sys.exit(0 if all(SONUC) else 1)
