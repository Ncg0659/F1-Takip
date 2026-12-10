# Race Unfolded — TR/EN E5 FINAL: genel dil denetimi + fonksiyonel kontroller (v4).
#   T : bütün ekranlar (Ana Sayfa, Program, Sprint, Canlı, Analiz görünümleri, profiller, Keşfet/Öğren/Seriler, sözlük kartı)
#       320 / 430 / 768 px × koyu/açık × TR/EN: EN'de Türkçe kalıntı 0; TR'de yanlışlıkla İngilizce kalan arayüz metni 0; yatay taşma 0; JS hatası 0
#       (kaynak dilinde kalan içerik hata sayılmaz: pist adları, Race Feed özgün gönderisi, sözlükte yayın jargonu olarak bilinçli İngilizce terimler)
#   F : TR varsayılan · tercih cihazda (ru-dil) · sayfa yenilenince korunur · v3 hep Türkçe · gerçek varsayılan açılışta (parametresiz) 320–1440 px taşma yok
#   O : çevrimdışı: Service Worker İngilizce içerik dosyalarını önbelleğe alır; ağ yokken EN açılış, Öğren ve sözlük kartı İngilizce
import sys, re, os, json, http.server, functools, threading
sys.path.insert(0, '.')
from playwright.sync_api import sync_playwright
def bas(f): return re.split(r"^with sync_playwright", open(f, encoding='utf-8').read(), flags=re.M)[0]
N2, N3, N4 = {}, {}, {}
exec(bas('ru_dil_e2_test.py'), N2); exec(bas('ru_dil_e3_test.py'), N3); exec(bas('ru_dil_e4_test.py'), N4)
SONUC = []
def kontrol(ad, ok, det=""):
    SONUC.append(bool(ok)); print(("PASS " if ok else "FAIL ") + ad + ("" if ok else " | " + str(det)[:400]), flush=True)
YAZ = os.environ.get("E5_YAZ") == "1"

# TR görünümde İngilizce kalıntı: sık İngilizce arayüz sözcükleri. Hariç: lang="en" / data-ozgun (kaynak dilindeki içerik),
# sözlük terim adları ve "İzlerken öğren" çipleri (yayında duyulan İngilizce terimi bilinçli öğretir), pist adları, marka/özellik adları.
EN_JS = r"""([kokler, istisna]) => {
  const EN = /\b(the|and|of|with|from|your|this|that|loading|show|hide|back|close|open|search|points|standings|calendar|drivers?|teams?|races?|laps|next|previous|no data|error|season|rounds?|results?|not available|unknown|today|tomorrow|weekend|schedule|practice|qualifying|wins|podiums?|leader|champion|ago|minutes?|hours?|days?|more|less|track|tyres?|weather|finished|retired|lapped|winner|gap|interval|fastest|source|updated|offline|explore|learn|analysis|home|series|glossary|charts?|summary|profile|history|country|nationality)\b/i;
  const out = new Set();
  const atla = el => el.closest('[lang="en"],[data-ozgun],script,style,code,.ru-dil-tr,#ru-dil-sec,.kf4-terim-ust,.a2-chip,.ls-ogren,.a2-baglanti,#a2-dlg-baslik');
  const temizle = t => { t = t.replace(/[A-Z][\w'’.\- ]*?(Circuit|Ring|Park|Raceway|Speedway|Autodrome|Autódromo|Strip|Island|International)( [A-Z][\w\-]*)*/g, " ");
    for (const i of istisna) t = t.split(i).join(" "); return t; };
  for (const k of kokler) {
    const kok = document.querySelector(k); if (!kok) continue;
    const w = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const el = n.parentElement; if (!el || atla(el) || !el.checkVisibility()) continue;
      const t = temizle(n.textContent.replace(/\s+/g, " ").trim()); if (t.trim().length < 3) continue;
      if (EN.test(t)) out.add(n.textContent.trim().slice(0, 90) + "  ⟵ " + ((el.closest("[id]") || {}).id || ""));
    }
    kok.querySelectorAll("[aria-label],[title],[placeholder],img[alt]").forEach(el => {
      if (atla(el) || !el.checkVisibility()) return;
      for (const a of ["aria-label", "title", "placeholder", "alt"]) { const v = el.getAttribute(a); if (v && EN.test(temizle(v))) out.add("@" + a + ": " + v.slice(0, 80) + "  ⟵ " + ((el.closest("[id]") || {}).id || "")); }
    });
  }
  return [...out];
}"""
IST_EN = ["Race Unfolded", "Formula 1", "Formula 2", "Formula 3", "Formula E", "F1 Academy", "Grand Prix", "Safety Car", "Virtual Safety Car", "DRS", "Sprint", "LIVE",
          "GHOST LAP", "Ghost Lap", "RACE FEED", "Race Feed", "Wikipedia", "OpenF1", "Jolpica", "F1DB", "Open-Meteo", "Bluesky", "Red Bull Racing", "Racing Bulls",
          "Campos Racing", "Invicta Racing", "Rodin Motorsport", "Aston Martin", "Haas F1 Team", "Kick Sauber", "Williams", "Alpine", "McLaren", "Mercedes", "Ferrari",
          "Cadillac", "Audi", "CC BY-SA", "CC BY", "Creative Commons", "Marina Bay", "Yas Marina", "Las Vegas", "Pit lane", "pit lane", "Circuit of the Americas", "(lapped)"]
def tr_kalinti(pg): return pg.evaluate(EN_JS, [["body"], IST_EN])
def en_kalinti(pg): return N3["kalinti"](pg)
def tasma(pg): return pg.evaluate("document.documentElement.scrollWidth-innerWidth")
BULGU = {}
def tara(pg, dil, ad, errs):
    pg.evaluate("(e=>{ if (e) e.style.display='none'; })(document.getElementById('nv4-onizleme'))")   # ?nav=v4 test parametresinin önizleme çipi (gerçek açılışta yok; F6 gerçek açılışı ölçer)
    l = en_kalinti(pg) if dil == "en" else tr_kalinti(pg)
    if l: BULGU.setdefault(("kalinti", dil), []).append((ad, l[:3]))
    t = tasma(pg)
    if t > 0: BULGU.setdefault(("tasma", dil), []).append((ad, t))
    if errs: BULGU.setdefault(("hata", dil), []).append((ad, errs[:2]))
    if YAZ and (l or t > 0): print("  ·", ad, t, l[:3])

with sync_playwright() as p:
    # ===== T) genel dil denetimi =====
    for dil in ("tr", "en"):
        for w, tema in ((320, "koyu"), (430, "acik"), (768, "koyu")):
            e = "%s-%d-%s" % (dil, w, tema)
            for saat, sek, tur, feed in ((N2["KATAR_HS"], "hafta", 22, None), (N2["SINGAPUR"], "sprint", 17, None), (N2["KATAR_R"], "gun", 22, N2["LV22"])):
                pg, errs, c, b = N2["ac"](p, saat, w=w, tema=tema, tur=tur, feed=feed, dil=dil)
                if sek == "sprint": pg.evaluate("sekmeAc('hafta')"); N2["ilerle"](pg, 6)
                pg.evaluate("sekmeAc('%s')" % sek); N2["ilerle"](pg, 12)
                pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); N2["ilerle"](pg, 3)
                tara(pg, dil, e + " " + sek, errs); b.close()
            pg, errs, c, b = N3["ac3"](p, w=w, tema=tema, dil=dil, ek="&ozet=1")
            N3["tik"](pg, "#nv4-ana", 10); N3["ac_tum"](pg); tara(pg, dil, e + " ana", errs)
            for g, sec in N3["GORUNUM"]:
                N3["gorunum"](pg, g, sec); N3["ac_tum"](pg); tara(pg, dil, e + " " + g, errs)
            N3["gorunum"](pg, "pilotlar", "#an4-pilot-izgara"); pg.click("#an4-pilot-izgara .an4-pilot"); N3["ilerle"](pg, 8); tara(pg, dil, e + " pilot-profil", errs)
            N3["gorunum"](pg, "pilotlar", "#an4-takim-izgara"); pg.click("#an4-takim-izgara .an4-takim"); N3["ilerle"](pg, 8); tara(pg, dil, e + " takim-profil", errs)
            N3["gorunum"](pg, "pistler", "#an4-pist-izgara"); pg.locator("#an4-pist-izgara .an4-pist button[data-pist]").first.click(); N3["ilerle"](pg, 8); tara(pg, dil, e + " pist-profil", errs)
            b.close()
            pg, errs, c, b = N4["ac4"](p, w=w, tema=tema, dil=dil)
            N4["kesfet"](pg, "ogren"); tara(pg, dil, e + " ogren", errs)
            N4["kesfet"](pg, "seriler"); N4["ilerle"](pg, 8); tara(pg, dil, e + " seriler", errs)
            N4["tik"](pg, "[data-kf4-seri='f2']", 6); tara(pg, dil, e + " seri-f2", errs)
            pg.evaluate("Ogren.ac('undercut')"); pg.wait_for_timeout(80); tara(pg, dil, e + " sozluk-karti", errs)
            N4["kapat"](pg); pg.evaluate("Ogren.lastik('')"); pg.wait_for_timeout(80); tara(pg, dil, e + " lastik-rehberi", errs)
            b.close()
    for dil, ad in (("en", "EN: Türkçe kalıntı 0"), ("tr", "TR: yanlışlıkla İngilizce kalan arayüz metni 0")):
        kontrol("T1 %s (bütün ekranlar, 320/430/768 px, koyu/açık)" % ad, not BULGU.get(("kalinti", dil)), BULGU.get(("kalinti", dil), [])[:5])
        kontrol("T2 %s: yatay taşma 0" % dil.upper(), not BULGU.get(("tasma", dil)), BULGU.get(("tasma", dil), [])[:6])
        kontrol("T3 %s: JS hatası 0" % dil.upper(), not BULGU.get(("hata", dil)), BULGU.get(("hata", dil), [])[:3])

    # ===== F) varsayılan, kalıcılık, yenileme, v3, gerçek varsayılan açılışta taşma =====
    os.environ["F1_V3_SABITLE"] = "0"
    pg, errs, c, b = N3["ac3"](p, w=390, dil=None)
    pg.goto(N3["URL"]); N3["ilerle"](pg, 8)
    kontrol("F1 kayıt yokken Türkçe (parametresiz gerçek varsayılan açılış, v4)", pg.evaluate("RUDil.dil()==='tr' && document.documentElement.lang==='tr' && document.documentElement.dataset.v4==='1'"))
    pg.select_option("#ru-dil-sec", "en"); N3["ilerle"](pg, 3)
    kontrol("F2 tercih cihazda saklanır (localStorage ru-dil=en)", pg.evaluate("localStorage.getItem('ru-dil')") == "en")
    pg.reload(); N3["ilerle"](pg, 8)
    kontrol("F3 sayfa yenilenince İngilizce korunur (html lang, seçici, ana sayfa başlığı)", pg.evaluate("RUDil.dil()==='en' && document.documentElement.lang==='en' && document.getElementById('ru-dil-sec').value==='en'") and "STANDINGS" in pg.evaluate("document.getElementById('sekme-sezon').innerText").upper())
    pg.select_option("#ru-dil-sec", "tr"); N3["ilerle"](pg, 2); pg.reload(); N3["ilerle"](pg, 8)
    kontrol("F4 Türkçeye dönüş de yenilemede korunur", pg.evaluate("RUDil.dil()==='tr' && localStorage.getItem('ru-dil')==='tr'"))
    kontrol("F5 hata yok", not errs, errs[:3]); b.close()
    tas = []
    for dil in ("tr", "en"):
        for w in (320, 360, 390, 430, 768, 820, 1024, 1440):
            for tema in ("koyu", "acik"):
                pg, errs, c, b = N3["ac3"](p, w=w, tema=tema, dil=dil)
                pg.goto(N3["URL"]); N3["ilerle"](pg, 6)
                for g in ("#nv4-ana", "#nv4-hafta", "#nv4-analiz", "#nv4-kesfet"):
                    N3["tik"](pg, g, 4)
                    t = tasma(pg)
                    if t > 0: tas.append((dil, w, tema, g, t))
                b.close()
    kontrol("F6 gerçek varsayılan açılışta 4 ana sekme × 320–1440 px (8 genişlik) × koyu/açık × TR/EN taşma yok", not tas, tas[:6])
    os.environ["F1_V3_SABITLE"] = "1"
    pg, errs, c, b = N3["ac3"](p, nav="v3")
    pg.evaluate("sekmeAc('diger')"); N3["ilerle"](pg, 6)
    kontrol("F7 v3 eski görünüm: kayıt en olsa da Türkçe, dil seçici gizli", pg.evaluate("RUDil.dil()==='tr' && !document.getElementById('ru-dil-sec').checkVisibility()"))
    b.close()

    # ===== O) çevrimdışı + önbellek (Service Worker) =====
    SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=SITE)); PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    br = p.chromium.launch(); cx = br.new_context(viewport={"width": 390, "height": 844})
    cx.route(re.compile(r"^https?://(?!127\.0\.0\.1).*"), lambda r: r.abort() if ("cdnjs" in r.request.url or "chart" in r.request.url.lower()) else r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"MRData":{"RaceTable":{"Races":[]},"StandingsTable":{"StandingsLists":[]}}}'))
    pg = cx.new_page(); hata = []; pg.on("pageerror", lambda e: hata.append(str(e)))
    pg.goto("http://127.0.0.1:%d/index.html?nav=v4" % PORT)      # v4 açıkça (test sarmalayıcısı parametresiz açılışı v3'e sabitler)
    for _ in range(80):
        if pg.evaluate("navigator.serviceWorker.controller ? 1 : 0"): break
        pg.wait_for_timeout(250)
    pg.wait_for_timeout(1500)
    sw = open(os.path.join(SITE, "sw.js"), encoding="utf-8").read(); CACHE = re.search(r'VERSION = "([^"]+)"', sw).group(1)
    enler = sorted(f for f in os.listdir(SITE) if f.endswith(".en.js"))
    var = pg.evaluate("async([c,l])=>{const k=(await (await caches.open(c)).keys()).map(x=>x.url.split('/').pop().split('?')[0]);return l.filter(f=>!k.includes(f));}", [CACHE, enler])
    kontrol("O1 SW önbelleği (%s) bütün İngilizce içerik dosyalarını içerir (%d dosya)" % (CACHE, len(enler)), len(enler) >= 5 and not var, var)
    pg.evaluate("localStorage.setItem('ru-dil','en')")
    cx.set_offline(True)
    pg.reload(); pg.wait_for_timeout(7500)          # açılış animasyonu (~6 sn) bitsin
    kontrol("O2 çevrimdışı yeniden açılış İngilizce (html lang en, alt başlık İngilizce)", pg.evaluate("document.documentElement.lang") == "en" and "Formula 1 race analysis" in pg.evaluate("document.body.innerText"))
    pg.evaluate("document.getElementById('nv4-kesfet') && document.getElementById('nv4-kesfet').click()"); pg.wait_for_timeout(800)
    pg.evaluate("document.getElementById('cx4-ogren') && document.getElementById('cx4-ogren').click()"); pg.wait_for_timeout(800)
    kontrol("O3 çevrimdışı Öğren İngilizce (başlık Learn, sözlük listesi İngilizce)", pg.evaluate("(document.getElementById('kf4-ogren-bas')||{}).textContent") == "Learn" and "Glossary" in pg.evaluate("(document.getElementById('kf4-ogren')||{}).textContent||''"))
    pg.evaluate("Ogren.ac('undercut')"); pg.wait_for_timeout(300)
    kontrol("O4 çevrimdışı sözlük kartı İngilizce içerikle açılır", "Pitting before a rival" in pg.evaluate("(document.getElementById('a2-dlg')||{}).innerText||''"))
    kontrol("O5 çevrimdışında JS hatası yok", not hata, hata[:3])
    br.close()

print("TOPLAM %d/%d" % (sum(SONUC), len(SONUC)))
sys.exit(0 if all(SONUC) else 1)
