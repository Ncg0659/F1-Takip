# A2 — TAKVİM VE SEANSLAR arayüzü (gizli önizleme ?takvim=1). Gerçek Chromium + yerel sunucu; dış istekler engellenir (yedek veri okunur).
#   B: bayrak kapalı → hiçbir şey değişmez · G: gruplar/durumlar (saat sabitlenir) · T: TR/EN, Türkiye saati, CANLI yok
#   E: genişlik/tema taşma · O: gerçek service worker ile çevrimdışı. Ekran görüntüleri /tmp/f1-ekran/tk-*.png
import functools, http.server, json, os, threading
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = "/tmp/f1-ekran/"; os.makedirs(OUT, exist_ok=True)
sonuc = []
def t(ad, kosul, ek=""):
    sonuc.append(bool(kosul)); print(("PASS " if kosul else "FAIL ") + ad + ("" if kosul else "  → %s" % str(ek)[:300]))

class Sessiz(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Sessiz, directory=REPO))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
ARA = datetime(2026, 12, 25, 20, 0, tzinfo=timezone.utc)          # sezon arası (bugün)
YAZ = datetime(2026, 7, 3, 9, 0, tzinfo=timezone.utc)             # Silverstone hafta sonu (benzetim)

def ac(br, q="?nav=v4&takvim=1", saat=YAZ, w=390, h=844, sw="block", tz="America/New_York"):
    cx = br.new_context(viewport={"width": w, "height": h}, timezone_id=tz, service_workers=sw)
    istek = []
    def dis(r):
        istek.append(r.request.url)
        if "jolpi" in r.request.url:
            return r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"},
                             body='{"MRData":{"RaceTable":{"Races":[]},"StandingsTable":{"StandingsLists":[]}}}')
        return r.abort()
    cx.route(lambda u: u.startswith("http") and not u.startswith("http://127.0.0.1"), dis)
    pg = cx.new_page(); hata = []; pg.on("pageerror", lambda e: hata.append(str(e)))
    pg.clock.set_fixed_time(saat)
    pg.goto(URL + q); pg.wait_for_function("!!window.KesfetV4")
    pg.wait_for_timeout(2500)
    return cx, pg, hata, istek

def seri(pg, kod):
    pg.evaluate("k => KesfetV4.seri(k)", kod)
    if kod != "f4it": pg.wait_for_selector("#kf4 [data-stk-yuva='%s'] .stk-grup" % kod, timeout=15000)
    pg.wait_for_timeout(400)

TASMA = "() => { const d=document.documentElement; const k=[...document.querySelectorAll('#kf4 .stk *, #kf4 .kf4-seri')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>0 && (r.right>d.clientWidth+1 || r.left<-1)}); return [d.scrollWidth-d.clientWidth, k.length] }"
BINME = "() => [...document.querySelectorAll('#kf4 .stk-seanslar li')].filter(li=>{const r=li.querySelector('.stk-rozet'); if(!r||!r.offsetParent) return false; const a=r.getBoundingClientRect(), b=li.querySelector('.stk-s-saat').getBoundingClientRect(); return a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top}).length"
GRUP = "() => Object.fromEntries([...document.querySelectorAll('#kf4 [data-stk-grup]')].map(g=>[g.dataset.stkGrup, g.querySelectorAll('.stk-kart').length]))"
METIN = "() => document.querySelector('#kf4 [data-stk-yuva]').innerText"

with sync_playwright() as p:
    br = p.chromium.launch()

    # B — bayrak kapalı
    cx, pg, hata, istek = ac(br, "?nav=v4")
    pg.evaluate("KesfetV4.seri('f2')"); pg.wait_for_timeout(800)
    d = pg.evaluate("[document.querySelectorAll('#kf4 [data-kf4-seri]').length, !!document.querySelector('#kf4 .stk'), !!document.querySelector('[data-kf4-takvim]')]")
    t("B1 bayrak kapalı: 4 seri, takvim bölümü yok", d == [4, False, False], d)
    t("B2 bayrak kapalı: takvim kaynağına/yedeğine istek yok", not [u for u in istek if "sportstimes" in u], istek[-5:])
    t("B3 bayrak kapalı: Formula E açılamaz", pg.evaluate("KesfetV4.seri('fe'), KesfetV4._durum().seri") != "fe")
    t("B4 sayfa hatası yok", not hata, hata); cx.close()

    # G — gruplar, durumlar
    cx, pg, hata, istek = ac(br)
    seri(pg, "f2")
    t("G1 5 seri kartı (Formula E ve İtalya F4 dahil)", pg.evaluate("[...document.querySelectorAll('#kf4 [data-kf4-seri]')].map(e=>e.dataset.kf4Seri)") == ["f2", "f3", "f4it", "f1a", "fe"])
    g = pg.evaluate(GRUP)
    t("G2 sıradaki 1 / gelecek 7 / geçmiş ilk 4", g == {"siradaki": 1, "gelecek": 7, "gecmis": 4}, g)
    m = pg.evaluate(METIN)
    t("G3 sıradaki Silverstone, program başlamış → amber 'PROGRAMA GÖRE ŞU AN'", "Silverstone" in m.split("\n\n")[2] + m[:600] and "PROGRAMA GÖRE ŞU AN" in m.upper(), m[:400])
    t("G4 sıradaki kart açık, seanslar listeli", pg.locator("#kf4 [data-stk-siradaki] .stk-seanslar li").count() == 4)
    t("G5 hiçbir yerde CANLI / canlı etiketi yok (yalnız açıklama cümlesi)", "CANLI" not in m.replace("Canlı veri yoktur", ""), m)
    pg.click("#kf4 [data-stk-tum]"); t("G6 tüm geçmiş yarışlar", pg.evaluate(GRUP)["gecmis"] == 6, pg.evaluate(GRUP))
    b = pg.locator("#kf4 [data-stk-grup='gelecek'] [data-stk-ac]").first
    b.click(); t("G7 gelecek kart açılır", b.get_attribute("aria-expanded") == "true" and pg.locator("#kf4 [data-stk-grup='gelecek'] .stk-seanslar").first.is_visible())
    b.click(); t("G8 tekrar dokununca kapanır", b.get_attribute("aria-expanded") == "false")
    pg.click("#kf4 [data-stk-yil='2025']"); g = pg.evaluate(GRUP)
    t("G9 2025 sezonu: sıradaki ve gelecek boş, geçmiş dolu", g["siradaki"] == 0 and g["gelecek"] == 0 and g["gecmis"] >= 4, g)
    t("G10 mevcut puan durumu ve sonuç bölümü yerinde", pg.locator("#kf4-detay .kf4-tablo").count() == 1)

    # T — saat ve dil
    pg.click("#kf4 [data-stk-yil='2026']")
    ham = json.load(open(os.path.join(REPO, "veri/takvim/f2-2026.json"), encoding="utf-8"))["veri"]["races"]
    iso = [r for r in ham if r["location"] == "Silverstone"][0]["sessions"]["feature"]
    tsi = "%02d:%s" % ((int(iso[11:13]) + 3) % 24, iso[14:16])
    saatler = pg.locator("#kf4 [data-stk-siradaki] time").all_inner_texts()
    t("T1 cihaz New York'ta: saatler Türkiye saati (%s → %s TSİ)" % (iso[11:16], tsi), tsi in saatler and "TSİ" in pg.evaluate(METIN), saatler)
    once = len(istek)
    pg.evaluate("RUDil.sec('en')"); pg.wait_for_timeout(1200)
    m = pg.evaluate(METIN); U = m.upper()
    t("T2 EN: başlıklar ve durumlar İngilizce", all(x in U for x in ["CALENDAR AND SESSIONS", "NEXT EVENT", "UPCOMING EVENTS", "PAST EVENTS", "FEATURE RACE", "QUALIFYING", "TRT"]), m[:500])
    tr = [x for x in ["Sıradaki", "Geçmiş", "Gelecek", "Antrenman", "Sıralama", "Yarış", "TSİ", "Saatler", "PROGRAMA"] if x in m]
    t("T3 EN: takvim bölümünde Türkçe metin kalmadı", not tr, tr)
    t("T4 dil değişimi yeni takvim isteği başlatmadı", not [u for u in istek[once:] if "sportstimes" in u], istek[once:])
    pg.evaluate("RUDil.sec('tr')"); pg.wait_for_timeout(800)
    for kod in ["f3", "f1a", "fe"]:
        seri(pg, kod); t("T5 %s ortak arayüz: üç grup" % kod, len(pg.evaluate(GRUP)) == 3)
    t("T5b Formula E ayrıntısında 'VERİ YOK' rozeti yok", pg.locator("#kf4-detay .kf4-rozet").count() == 0)
    seri(pg, "f4it")
    t("T6 İtalya F4 kapsamda: kart duruyor, 'kaynak yok' açıklaması", "otomatik takvim" in pg.evaluate(METIN) and pg.locator("#kf4 .stk-kart").count() == 0)
    t("T7 sayfa hatası yok", not hata, hata); cx.close()

    # G — sezon arası (bugün)
    cx, pg, hata, istek = ac(br, saat=ARA)
    for kod in ["f2", "f3", "f1a", "fe"]:
        seri(pg, kod); g = pg.evaluate(GRUP); m = pg.evaluate(METIN)
        t("A %s sezon arası: sıradaki yok, 'henüz yayımlanmadı' notu, geçmiş dolu" % kod, g["siradaki"] == 0 and g["gecmis"] > 0 and "henüz kaynakta yayımlanmadı" in m, (g, m[:200]))
    t("A sayfa hatası yok", not hata, hata); cx.close()

    # E — genişlik / tema / dil taşması + görüntüler
    for w, h in [(320, 700), (390, 844), (768, 1000), (1100, 900), (1440, 900)]:
        for tema in ["koyu", "acik"]:
            cx, pg, hata, istek = ac(br, w=w, h=h)
            pg.evaluate("t => t==='koyu' ? document.documentElement.setAttribute('data-tema','koyu') : document.documentElement.removeAttribute('data-tema')", tema)
            kotu = []
            for dil in ["tr", "en"]:
                pg.evaluate("d => RUDil.sec(d)", dil); pg.wait_for_timeout(500)
                for kod in ["f2", "f1a", "fe"]:
                    seri(pg, kod); r = pg.evaluate(TASMA)
                    if r != [0, 0]: kotu.append((dil, kod, r))
            pg.evaluate("RUDil.sec('en')"); seri(pg, "f2"); bin1 = pg.evaluate(BINME); pg.evaluate("RUDil.sec('tr')"); seri(pg, "f2")
            t("E %d px %s: saat ile durum rozeti üst üste binmiyor" % (w, tema), bin1 == 0 and pg.evaluate(BINME) == 0, (bin1, pg.evaluate(BINME)))
            t("E %d px %s: TR/EN taşma yok, hata yok" % (w, tema), not kotu and not hata, (kotu, hata))
            if (w, tema) in [(390, "koyu"), (390, "acik"), (1440, "koyu")]:
                for dil in (["tr", "en"] if w == 390 and tema == "koyu" else ["tr"]):
                    pg.evaluate("d => RUDil.sec(d)", dil); pg.wait_for_timeout(500); seri(pg, "f2")
                    pg.locator("#kf4 [data-stk-yuva]").screenshot(path=OUT + "tk-%d-%s-%s-f2.png" % (w, tema, dil))
                pg.evaluate("RUDil.sec('tr')"); seri(pg, "fe")
                pg.screenshot(path=OUT + "tk-%d-%s-fe-ekran.png" % (w, tema))
                pg.evaluate("KesfetV4.seri('f2')"); pg.click("#kf4 [data-kf4-kapat]"); pg.wait_for_timeout(600); pg.evaluate("scrollTo(0,0)")
                pg.screenshot(path=OUT + "tk-%d-%s-seriler.png" % (w, tema), full_page=True)
            cx.close()
    cx, pg, hata, istek = ac(br, saat=ARA, w=390)
    pg.evaluate("document.documentElement.setAttribute('data-tema','koyu')"); seri(pg, "f2")
    pg.wait_for_timeout(6000); seri(pg, "f2")                     # açılış animasyonu bitsin
    pg.screenshot(path=OUT + "tk-390-bugun-f2.png"); cx.close()

    # O — gerçek service worker ile çevrimdışı
    cx, pg, hata, istek = ac(br, sw="allow")
    pg.wait_for_function("!!navigator.serviceWorker.controller", timeout=30000); pg.wait_for_timeout(2000)
    cx.set_offline(True); pg.reload(); pg.wait_for_function("!!window.KesfetV4"); pg.wait_for_timeout(2000)
    for kod in ["f2", "f3", "f1a", "fe"]:
        seri(pg, kod); t("O %s çevrimdışı: takvim önbellekten" % kod, pg.locator("#kf4 .stk-kart").count() > 0)
    t("O çevrimdışı: sayfa hatası yok", not hata, hata)
    cx.close()

    # V — bayrak yalnız adresten, cihazda saklanmaz; v3
    cx, pg, hata, istek = ac(br)
    pg.goto(URL); pg.wait_for_function("!!window.SeriTakvimUI"); pg.wait_for_timeout(1500)
    pg.evaluate("KesfetV4.seri('f2')"); pg.wait_for_timeout(800)
    t("V1 aynı cihazda parametresiz açılışta takvim yok", pg.evaluate("!SeriTakvimUI.acik() && !document.querySelector('#kf4 .stk')"))
    pg.goto(URL + "?takvim=0"); pg.wait_for_function("!!window.SeriTakvimUI"); t("V2 ?takvim=0 kapalı", not pg.evaluate("SeriTakvimUI.acik()"))
    pg.goto(URL + "?nav=v3&takvim=1"); pg.wait_for_function("!!window.SeriTakvimUI"); pg.wait_for_timeout(1500)
    t("V3 eski v3 görünümünde takvim arayüzü yok", pg.evaluate("!SeriTakvimUI.acik() && !document.querySelector('#kf4 .stk')"))
    cx.close(); br.close()
srv.shutdown()
print("TOPLAM %d/%d" % (sum(sonuc), len(sonuc)))
