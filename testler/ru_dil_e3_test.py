# Race Unfolded — TR/EN E3: ANA SAYFA ve ANALİZ İngilizce görünüm (yalnız ?nav=v4).
#   A : ANA SAYFA (akıllı durum kartı, takvim, puan durumu, senaryo/şampiyonluk) — EN'de Türkçe kalıntı yok
#   Y : ANALİZ › YARIŞ (yarış analizi, kaçırdıysan, hikâye, lastik, Ghost Lap) · PİLOTLAR & TAKIMLAR (+ profil paneli) · PİSTLER (+ pist profili)
#   G : GRAFİKLER · TAHMİN (+ başarı karnesi) · SEZON ÖZETİ (?ozet=1) · ŞAMPİYONLAR arşivi
#   B : veri yok (Jolpica/OpenF1 erişilemiyor) — EN hata/boş mesajları
#   D : dil değişimi yeni veri/API isteği başlatmaz, açık görünüm ve açık profil korunur; TR varsayılan; TR görünüm Türkçe; v3 hep Türkçe
#   Ölçüm: ru_dil_e2_test ile aynı tarayıcı (görünür metin + aria-label/title/placeholder/alt). Özgün içerik (data-ozgun:
#   biyografi, tarihçe, pist anlatıları — E4) ve özel adlar istisna. 390 / 1100 px, koyu / açık tema.
import sys, re, json, os, time
sys.path.insert(0, '.')
exec(re.split(r"^with sync_playwright", open('nav_v4_analiz_test.py', encoding='utf-8').read(), flags=re.M)[0])
_e2 = open('ru_dil_e2_test.py', encoding='utf-8').read()
exec("ISTISNA = " + _e2.split("ISTISNA = ", 1)[1].split("\n")[0])
exec("TRK = " + _e2.split("TRK = ", 1)[1].split("KALINTI_JS")[0])
exec("KALINTI_JS = " + _e2.split("KALINTI_JS = ", 1)[1].split("def kalinti")[0])
OUT = "/tmp/f1-ekran/e3/"; os.makedirs(OUT, exist_ok=True)
ISTISNA = set(ISTISNA) | {"Österreichring", "Dürksen", "Câmara", "Minì", "León"}       # özel adlar (pistin eski adı, pilot adları; Türkçe metin değil)
TRK3 = TRK + ["sezon", "puan", "galibiyet", "takvim", "podyum", "harita", "profil", "yaş", "uyruk", "kazanan", "sonraki", "tablo", "tüm", "seç"]
YAZ = os.environ.get("E3_YAZ") == "1"
KALINTI_JS3 = KALINTI_JS.replace('if (v && (el.checkVisibility() || a !== "title"))', 'if (v && el.checkVisibility())')   # gizli (display:none) öğe ekran okuyucuya da kapalıdır
assert KALINTI_JS3 != KALINTI_JS
def kalinti(pg, kokler=("body",)): return pg.evaluate(KALINTI_JS3, [list(kokler), sorted(ISTISNA), TRK3])
def kk(ad, l):
    if YAZ:
        for x in l: print("   ·", x)
    kontrol(ad + " (Türkçe kalıntı 0)", not l, l[:6])
def foto(pg, ad): pg.screenshot(path=OUT + ad + ".png", full_page=True)
def ac3(p, w=1100, tema="koyu", dil="en", nav="v4", ek="", arsiv=None, engelle=(), saat="2026-10-06T10:00:00Z"):
    pg, errs, c, b = yeni(p, saat, w=w, tema=tema, engelle=engelle)
    pg.evaluate("([t,d])=>{localStorage.setItem('f1-tema',t); if(d) localStorage.setItem('ru-dil',d); else localStorage.removeItem('ru-dil');}", [tema, dil])
    if arsiv is not None: pg.evaluate("(a)=>localStorage.setItem('f1-tahmin-arsiv-v1',JSON.stringify(a))", arsiv)
    if not engelle: pg.route(re.compile(r"api\.jolpi\.ca/ergast/f1/"), rota2)
    pg.goto(URL + "?nav=" + nav + ek); ilerle(pg, 6)
    if not engelle: flag(pg); pg.evaluate("(l)=>{sezonPilotlar=l}", std())
    ilerle(pg, 6)
    return pg, errs, c, b
def ac_tum(pg):                      # açılır bölümler (details) açılır, sayfa gezilir
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); ilerle(pg, 4); tara(pg); ilerle(pg, 2)
def kapat(pg):                       # açık profil penceresi (#dp-panel) kapatılır
    if vis(pg, "#dp-panel"): pg.keyboard.press("Escape"); ilerle(pg, 3)
def gorunum(pg, alt, bekle=None):
    kapat(pg); pg.evaluate("scrollTo(0,0)"); tik(pg, "#nv4-analiz", 6); tik(pg, "#cx4-" + alt, 10)
    if bekle:
        for _ in range(6):
            if vis(pg, bekle): break
            ilerle(pg, 6)
GORUNUM = [("yaris", "#sonuc-govde"), ("pilotlar", "#an4-pilot-izgara"), ("pistler", "#an4-pist-izgara"), ("grafikler", "#a3-pilot"), ("tahmin", "#tp-panel"), ("ozet", None)]

with sync_playwright() as p:
    # ===== A + Y + G) gerçek veri, EN, 390/1100 × koyu/açık =====
    for w, tema in ((1100, "koyu"), (390, "koyu"), (390, "acik"), (1100, "acik")):
        e = "%d-%s" % (w, tema)
        pg, errs, c, b = ac3(p, w=w, tema=tema, ek="&ozet=1")
        kontrol("A1 %s html lang en, ana sayfa bölümleri lang en" % e, pg.evaluate("document.documentElement.lang==='en' && document.getElementById('sekme-sezon').lang==='en' && document.getElementById('sekme-bugun').lang==='en'"))
        tik(pg, "#nv4-ana", 10); ac_tum(pg)
        kk("A2 %s EN ANA SAYFA" % e, kalinti(pg)); foto(pg, "A-ana-%s-en" % e)
        t = pg.evaluate("document.getElementById('sekme-sezon').innerText")
        kontrol("A3 %s EN ana sayfa başlıkları İngilizce (STANDINGS / CALENDAR)" % e, "STANDINGS" in t.upper() and "CALENDAR" in t.upper(), t[:300])
        T = [tasma(pg)]
        for g, sec in GORUNUM:
            gorunum(pg, g, sec); ac_tum(pg)
            kk("Y/G %s EN %s" % (e, g.upper()), kalinti(pg)); foto(pg, "G-%s-%s-en" % (g, e)); T.append(tasma(pg))
        # profil panelleri (pilot, takım, pist)
        gorunum(pg, "pilotlar", "#an4-pilot-izgara")
        pg.click("#an4-pilot-izgara .an4-pilot"); ilerle(pg, 8); ac_tum(pg)
        kk("Y1 %s EN pilot profili" % e, kalinti(pg)); kontrol("Y14 %s EN pilot profili: statik içerik İngilizce (özgün TR metin / TR etiketi yok)" % e, say(pg, "#dp-panel [data-ozgun], #dp-panel .ru-dil-tr") == 0, say(pg, "#dp-panel [data-ozgun], #dp-panel .ru-dil-tr")); T.append(tasma(pg))
        gorunum(pg, "pilotlar", "#an4-takim-izgara")
        pg.click("#an4-takim-izgara .an4-takim"); ilerle(pg, 8); ac_tum(pg)
        kk("Y2 %s EN takım profili" % e, kalinti(pg)); kontrol("Y24 %s EN takım profili: statik içerik İngilizce (özgün TR metin / TR etiketi yok)" % e, say(pg, "#dp-panel [data-ozgun], #dp-panel .ru-dil-tr") == 0, say(pg, "#dp-panel [data-ozgun], #dp-panel .ru-dil-tr")); T.append(tasma(pg))
        gorunum(pg, "pistler", "#an4-pist-izgara")
        pg.locator("#an4-pist-izgara .an4-pist button[data-pist]").first.click(); ilerle(pg, 8); ac_tum(pg)
        kk("Y3 %s EN pist profili" % e, kalinti(pg)); kontrol("Y34 %s EN pist profili: statik içerik İngilizce (özgün TR metin / TR etiketi yok)" % e, say(pg, "#dp-panel [data-ozgun], #dp-panel .ru-dil-tr") == 0, say(pg, "#dp-panel [data-ozgun], #dp-panel .ru-dil-tr")); foto(pg, "Y-pist-profil-%s-en" % e); T.append(tasma(pg))
        kontrol("E1 %s taşma 0, JS hatası yok" % e, max(T) <= 0 and not errs, (T, errs[:3])); b.close()

    # ===== E4) TÜM pilot / takım / pist profilleri EN: statik içerik (biyografi, tarihçe, merkez, fiziksel tip) İngilizce =====
    pg, errs, c, b = ac3(p)
    kotu = {}
    for izg, sec, kart in (("pilotlar", "#an4-pilot-izgara", "#an4-pilot-izgara .an4-pilot"), ("pilotlar", "#an4-takim-izgara", "#an4-takim-izgara .an4-takim"), ("pistler", "#an4-pist-izgara", "#an4-pist-izgara .an4-pist button[data-pist]")):
        gorunum(pg, izg, sec); n = pg.locator(kart).count()
        for i in range(n):
            kapat(pg); gorunum(pg, izg, sec)
            pg.locator(kart).nth(i).click(); ilerle(pg, 6)
            pg.evaluate("document.querySelectorAll('#dp-panel details').forEach(d=>d.open=true)"); ilerle(pg, 2)
            l = kalinti(pg, ("#dp-panel",)); oz = say(pg, "#dp-panel [data-ozgun], #dp-panel .ru-dil-tr")
            if l or oz: kotu["%s %d %s" % (izg, i, metin(pg, "#dp-baslik"))] = (l[:2], oz)
        kontrol("P1 EN tüm %s profilleri (%d): Türkçe kalıntı ve özgün TR metin yok" % (sec, n), not kotu and n > 0, list(kotu.items())[:4]); kotu = {}
    # fikstürde olmayanlar dahil statik içeriği olan HER pilot ve takım (profil API'siyle açılır; veri yoksa yalnız statik bloklar)
    for api, liste in (("ProfilPilot", "Object.keys(ICERIK_PILOTLAR.pilotlar)"), ("ProfilTakim", "Object.keys(ICERIK_TAKIMLAR.takimlar)")):
        ids = pg.evaluate(liste); acilan = 0
        for i in ids:
            kapat(pg); pg.evaluate("([a,i])=>window[a].ac(i)", [api, i]); ilerle(pg, 4)
            pg.evaluate("document.querySelectorAll('#dp-panel details').forEach(d=>d.open=true)"); ilerle(pg, 1)
            l = kalinti(pg, ("#dp-panel",)); oz = say(pg, "#dp-panel [data-ozgun], #dp-panel .ru-dil-tr")
            if not vis(pg, "#dp-panel"): continue          # fikstürde sezon kaydı olmayan profil açılmaz (içerik eşi ru_dil_e4_test İ1'de denetlenir)
            acilan += 1
            if l or oz: kotu["%s %s" % (api, i)] = (l[:2], oz)
        kontrol("P1 EN %s: açılan %d profil (statik içerikli %d kayıttan) İngilizce" % (api, acilan, len(ids)), not kotu and acilan > 0, list(kotu.items())[:4]); kotu = {}
    kapat(pg)
    kontrol("P2 hata yok", not errs, errs[:3]); b.close()

    # ===== ŞAMPİYONLAR arşivi + başarı karnesi (kayıt + sonuç) =====
    w15 = siralama(2026, 15, "r")[0][0]; w16 = siralama(2026, 16, "r")[0][0]
    yanlis = [o[0] for o in ORD if o[0] != w16][0]
    def kay(r, top_id):
        sur = [[top_id, 0.5, 0.8, 0.9]] + [[o[0], 0.05, 0.2, 0.5] for o in ORD if o[0] != top_id]
        return {"season": 2026, "round": r, "ad": "GP %d" % r, "raceBas": 1, "asamalar": {"RACE_START_FROZEN": {"ts": 0, "model": None, "mode": "PRE_WEEKEND", "suruculer": sur}}}
    pg, errs, c, b = ac3(p, arsiv={"2026-15": kay(15, w15), "2026-16": kay(16, yanlis)})
    pg.route(re.compile(r"api\.jolpi\.ca/ergast/f1/\d{4}/constructorstandings/"), ts_rota)
    pg.route(re.compile(r"api\.jolpi\.ca/ergast/f1/\d{4}/driverstandings/"), ds_rota)
    gorunum(pg, "grafikler", "#a3-pilot"); gorunum(pg, "tahmin", "#tp-panel"); ilerle(pg, 6)
    kontrol("K1 karne dolu (2 yarış)", say(pg, "#an4-th-karne tbody tr") == 2)
    kk("K2 EN TAHMİN + başarı karnesi", kalinti(pg)); foto(pg, "K-karne-1100-en")
    gorunum(pg, "pilotlar", "#an4-pilot-izgara")
    tik(pg, "#an4-pt-cubuk [data-an4-git='#an4-pt-samp']", 8); ac_tum(pg)
    kk("K3 EN şampiyonlar arşivi (pilot)", kalinti(pg))
    tik(pg, "[data-an4-samp='takim']", 8); ac_tum(pg)
    kk("K4 EN şampiyonlar arşivi (takım)", kalinti(pg)); foto(pg, "K-sampiyonlar-1100-en")
    kontrol("K5 hata yok", not errs, errs[:3]); b.close()

    # ===== B) veri yok, EN =====
    pg, errs, c, b = ac3(p, w=390, ek="&ozet=1", engelle=("api.jolpi.ca", "api.openf1.org", "open-meteo", "bsky"))
    tik(pg, "#nv4-ana", 12); ac_tum(pg)
    kk("B1 EN ANA SAYFA, veri yok", kalinti(pg)); foto(pg, "B-ana-390-en")
    tik(pg, "#nv4-analiz", 6); yok = [g for g, _ in GORUNUM if not pg.locator("#cx4-" + g).count()]
    kontrol("B0 veri yokken TAHMİN sekmesi gizli, diğer görünümler var", yok == ["tahmin"], yok)
    for g, sec in GORUNUM:
        if g in yok: continue
        gorunum(pg, g); ilerle(pg, 8); ac_tum(pg)
        kk("B2 EN %s, veri yok" % g.upper(), kalinti(pg))
    foto(pg, "B-ozet-390-en"); b.close()

    # ===== D) dil değişimi =====
    pg, errs, c, b = ac3(p, w=390, dil=None)
    kontrol("D1 varsayılan Türkçe (kayıt yok → tr)", pg.evaluate("RUDil.dil()==='tr' && document.documentElement.lang==='tr'"))
    tik(pg, "#nv4-ana", 10)
    t = pg.evaluate("document.getElementById('sekme-sezon').innerText")
    kontrol("D2 TR ana sayfa Türkçe (PUAN DURUMU, TAKVİM)", "PUAN DURUMU" in t.upper() and "TAKVİM" in t.upper(), t[:300])
    istek = []
    pg.on("request", lambda r: istek.append(r.url) if r.url.startswith("http") and r.resource_type in ("fetch", "xhr", "script", "document", "websocket", "eventsource") else None)
    for g, sec in [("ana", None)] + GORUNUM[:5]:
        if g == "ana": tik(pg, "#nv4-ana", 6)
        else: gorunum(pg, g, sec)
        ilerle(pg, 4); pg.wait_for_timeout(300); istek.clear()
        for d in ("en", "tr", "en", "tr"): pg.select_option("#ru-dil-sec", d); pg.wait_for_timeout(250)
        kontrol("D3 dil değişimi (%s) yeni veri/API isteği yok" % g, not istek, istek[:5])
    # açık pilot profili korunur
    gorunum(pg, "pilotlar", "#an4-pilot-izgara")
    pg.click("#an4-pilot-izgara .an4-pilot"); ilerle(pg, 8)
    ad0 = metin(pg, "#dp-baslik")
    s0 = sekme(pg); c0 = ctxa(pg)
    pg.select_option("#ru-dil-sec", "en"); ilerle(pg, 6)
    ad1 = metin(pg, "#dp-baslik")
    kontrol("D4 TR→EN: aynı görünüm ve aynı pilot profili açık kaldı", sekme(pg) == s0 and ctxa(pg) == c0 and vis(pg, "#dp-panel") and ad0 and ad0 == ad1, (s0, c0, ad0, sekme(pg), ctxa(pg), ad1))
    kontrol("D5 tercih cihazda: ru-dil=en", pg.evaluate("localStorage.getItem('ru-dil')") == "en")
    gorunum(pg, "tahmin", "#tp-panel"); pg.select_option("#ru-dil-sec", "tr"); ilerle(pg, 6)
    kontrol("D6 EN→TR: TAHMİN görünümü açık kaldı, Türkçe", ctxa(pg) == ["tahmin"] and pg.evaluate("document.getElementById('sekme-grafik').lang==='tr'"), ctxa(pg))
    kontrol("D7 hata yok", not errs, errs[:3]); b.close()
    # v3 her zaman Türkçe
    pg, errs, c, b = ac3(p, nav="v3")
    pg.evaluate("sekmeAc('sezon')"); ilerle(pg, 10)
    kontrol("D8 v3: kayıt en olsa da Türkçe", pg.evaluate("RUDil.dil()") == "tr" and pg.evaluate("document.getElementById('sekme-sezon').lang") in ("tr", ""))
    kontrol("D9 v3 hata yok", not errs, errs[:3]); b.close()

print("TOPLAM %d/%d" % (sum(L.SONUC), len(L.SONUC)))
sys.exit(0 if all(L.SONUC) else 1)
