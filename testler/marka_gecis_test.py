# marka_gecis_test — yüklü uygulamada ESKİ sürümden bu çalışma kopyasına geçiş, açılış açılış (gerçek kullanıcı gibi: yalnız uygulamayı açar,
# Service Worker güncellemesini elle tetiklemez). Her açılışta: sürüm, sayfa adı, başlık logosu (eski F1 TAKİP / Race Unfolded), RACE CONTROL,
# alt başlık, logo görselinin yüklenmesi, marka CSS'i, favicon, SW önbellekleri. Eski/yeni karışımı var mı ve her şey hangi açılışta yeni?
# Sonunda favori pilot, tema, kayıtlı tahminler ve diğer kullanıcı kayıtları birebir mi? Dış ağ kesik. Çekirdek pakette değil (git geçmişine bağlı).
#   python3 testler/marka_gecis_test.py                       → eski: origin/main
#   python3 testler/marka_gecis_test.py origin/main dac832c   → birden çok eski sürüm
import http.server, threading, subprocess, tempfile, os, re, sys, time, json
from playwright.sync_api import sync_playwright
SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
REFLER = [a for a in sys.argv[1:] if not a.startswith("--")] or ["origin/main"]
SONUC = []
def kontrol(ad, ok, det=""):
    SONUC.append(bool(ok)); print(("PASS " if ok else "FAIL ") + ad + ("" if ok else "  | " + str(det)[:400]))
surum = lambda d: re.search(r'<meta name="app-version" content="([^"]+)"', open(os.path.join(d, "index.html"), encoding="utf-8").read()).group(1)
swv = lambda d: re.search(r'var VERSION = "([^"]+)"', open(os.path.join(d, "sw.js"), encoding="utf-8").read()).group(1)
YS, YSW = surum(SITE), swv(SITE)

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

TOHUM = {   # gerçek anahtar adları; içerik temsilî
    "f1-tema": "acik",
    "f1-favori": json.dumps({"pilot": "antonelli", "takim": "mercedes"}),
    "f1-tahmin-arsiv-v1": json.dumps({"2026-22": {"zaman": "2026-11-27T10:00:00Z", "tahmin": [["antonelli", 0.34], ["verstappen", 0.21]]}}),
    "f1-scroll-telemetry": json.dumps({"toplamPx": 2345678, "gun": "2026-12-01"}),
    "f1-ogren-v1-mod": "ikon",
}
DURUM = """(()=>{
  const q=s=>document.querySelector(s), ver=(q('meta[name=app-version]')||{}).content;
  const ru=q('#rc-bar .ru-marka'), imgs=ru?[...ru.querySelectorAll('img')]:[], gor=imgs.find(i=>i.offsetWidth);
  const altS=q('#ru-alt-satir');
  return {ver, title:document.title, eskiLogo:!!q('#rc-bar .rc-logo'), ru:!!ru,
    logoYuklu: gor ? (gor.complete && gor.naturalWidth>0) : null, logoDosya: gor ? gor.getAttribute('src').split('/').pop() : null,
    logoBoy: gor ? Math.round(gor.getBoundingClientRect().height) : null,
    raceControl: !!q('#rc-bar') && q('#rc-bar').innerText.includes('RACE CONTROL'),
    altBaslik: altS ? altS.textContent : null, altGorunur: !!(altS && altS.offsetWidth),
    favicon: (q('link[rel=icon][sizes="32x32"]')||{getAttribute:()=>null}).getAttribute('href'),
    tema: document.documentElement.getAttribute('data-tema'),
    sw: navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL.split('/').pop() : null};
})()"""

def sinifla(d):
    if d["eskiLogo"] and not d["ru"] and d["title"] == "F1 Takip": return "eski F1 TAKİP"
    if d["ru"] and not d["eskiLogo"] and d["logoYuklu"] and d["ver"] != YS and d["title"] == "Race Unfolded": return "eski Race Unfolded (%s)" % d["ver"]
    tam = (d["ver"] == YS and d["title"] == "Race Unfolded" and d["ru"] and not d["eskiLogo"] and not d["raceControl"] and d["logoYuklu"]
           and d["logoBoy"] in (18, 22) and d["altGorunur"] and d["altBaslik"] == "Formula 1 yarış analizleri ve sezon arşivi"
           and (d["favicon"] or "").endswith("ru-favicon-32.png"))
    return "YENİ %s" % YS if tam else "KARIŞIK"

def gecis(p, ref, w):
    ESKI = tempfile.mkdtemp(prefix="mg-eski-")
    subprocess.run("git archive %s | tar -x -C %s" % (ref, ESKI), shell=True, cwd=SITE, check=True)
    ES, ESW = surum(ESKI), swv(ESKI)
    ad = "[%s %s → %s · %d px]" % (ref, ES, YS, w)
    KOK["d"] = ESKI
    b = p.chromium.launch(); cx = b.new_context(viewport={"width": w, "height": 844}, is_mobile=w < 600, has_touch=w < 600, service_workers="allow")
    cx.add_init_script("try{sessionStorage.setItem('f1-mo2-isik','1')}catch(e){}")
    cx.route(re.compile(r"^https?://(?!127\.0\.0\.1).*"), lambda r: r.abort())
    hata = []; pg = cx.new_page(); pg.on("pageerror", lambda e: hata.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(3000)
    pg.evaluate("(t)=>{for(const k in t){localStorage.setItem(k,t[k])}}", TOHUM)
    pg.goto(URL); pg.wait_for_timeout(3000)                              # eski sürüm SW kontrolünde, önbellek dolu
    d0 = pg.evaluate(DURUM)
    kontrol(ad + " E1 eski sürüm yüklü uygulama (SW kontrolünde): " + sinifla(d0), sinifla(d0) != "KARIŞIK" and d0["sw"] and d0["ver"] == ES and pg.evaluate("caches.keys().then(k=>k.includes('%s'))" % ESW), d0)
    once = pg.evaluate("()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o}")
    KOK["d"] = SITE                                                     # yayın: sunucu artık yeni sürümü veriyor
    satirlar, ilk_yeni, karisik = [], None, []
    for n in range(1, 5):                                               # kullanıcı uygulamayı kapatıp yeniden açar (ara: 4 sn)
        pg.goto(URL); pg.wait_for_timeout(3500)
        d = pg.evaluate(DURUM); s = sinifla(d)
        onb = pg.evaluate("caches.keys().then(k=>k.filter(x=>x.startsWith('F1-TAKIP-')).join(','))")
        satirlar.append("açılış %d: %s · sürüm %s · logo %s (%s px, yüklendi=%s) · RACE CONTROL=%s · önbellek %s" % (n, s, d["ver"], d["logoDosya"], d["logoBoy"], d["logoYuklu"], d["raceControl"], onb))
        if s == "KARIŞIK": karisik.append((n, d))
        if s.startswith("YENİ") and ilk_yeni is None: ilk_yeni = n
        pg.wait_for_timeout(500)
    for s in satirlar: print("      " + ad + " " + s)
    kontrol(ad + " G1 hiçbir açılışta eski ve yeni marka karışık değil", not karisik, karisik)
    kontrol(ad + " G2 yeni marka %s. açılışta tam (logo, ad, alt başlık, favicon, sürüm)" % ilk_yeni, ilk_yeni == 1, satirlar)
    kontrol(ad + " G3 sonraki açılışlarda yeni kalır (geri dönüş yok)", all("YENİ" in s for s in satirlar[(ilk_yeni or 1) - 1:]), satirlar)
    kontrol(ad + " G4 önbellekte yalnız yeni sürüm (%s)" % YSW, pg.evaluate("caches.keys().then(k=>k.filter(x=>x.startsWith('F1-TAKIP-')).join(','))") == YSW, pg.evaluate("caches.keys()"))
    sonra = pg.evaluate("()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o}")
    kayip = {k: (once.get(k), sonra.get(k)) for k in TOHUM if sonra.get(k) != once.get(k)}
    kontrol(ad + " K1 favori pilot, tema, kayıtlı tahminler, scroll ve öğren kayıtları birebir", not kayip, kayip)
    kontrol(ad + " K2 eski sürümün yazdığı hiçbir anahtar silinmedi", not [k for k in once if k not in sonra], [k for k in once if k not in sonra])
    kontrol(ad + " K3 açık tema uygulanmış", pg.evaluate("document.documentElement.getAttribute('data-tema')") == "acik")
    cx.set_offline(True); pg.goto(URL); pg.wait_for_timeout(2500); d = pg.evaluate(DURUM)
    kontrol(ad + " Ç1 çevrimdışı açılış yeni marka ile", sinifla(d).startswith("YENİ"), d)
    kontrol(ad + " H1 JS hatası yok", not hata, hata[:3])
    b.close()

with sync_playwright() as p:
    for ref in REFLER:
        for w in (390, 1280):
            gecis(p, ref, w)
srv.shutdown()
print("\nTOPLAM %d/%d" % (sum(SONUC), len(SONUC)))
sys.exit(0 if all(SONUC) else 1)
