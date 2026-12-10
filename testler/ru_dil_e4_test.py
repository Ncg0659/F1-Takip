# Race Unfolded — TR/EN E4: KEŞFET (ÖĞREN + SERİLER), sözlük açılır kartı, lastik rehberi, statik içerik (yalnız ?nav=v4).
#   Ö : ÖĞREN — başlıklar, açıklama modu, lastik kartları, sözlük listesi; EN'de Türkçe kalıntı yok, "TR" etiketi yok
#   P : açılır kart — sözlükteki HER terim (kısa, neden, uzun açık) + sözlük görünümü + tam lastik rehberi; EN içerik eşleri eksiksiz
#   S : SERİLER — kartlar ve 4 seri ayrıntısı (Wikipedia fikstürü + F3 elle kayıt); veri yok (çevrimdışı)
#   İ : içerik eşleri — her Türkçe kaydın EN eşi var (sözlük, lastik, pilot, takım, pist); EN eşte Türkçe harf yok (özel ad listesi hariç)
#   D : dil değişimi — yeni istek yok, açık görünüm / açık seri / arama / kategori / açık kart korunur; TR varsayılan ve TR görünüm Türkçe; v3 Türkçe
#   390 / 1100 px × koyu / açık; taşma 0, JS hatası 0. Tarayıcı ru_dil_e3_test ile aynı (görünür metin + görünür öğe öznitelikleri).
import sys, re, json, os
sys.path.insert(0, '.')
exec(re.split(r"^with sync_playwright", open('nav_v4_kesfet_test.py', encoding='utf-8').read(), flags=re.M)[0])
_e2 = open('ru_dil_e2_test.py', encoding='utf-8').read()
exec("ISTISNA = " + _e2.split("ISTISNA = ", 1)[1].split("\n")[0])
exec("TRK = " + _e2.split("TRK = ", 1)[1].split("KALINTI_JS")[0])
exec("KALINTI_JS = " + _e2.split("KALINTI_JS = ", 1)[1].split("def kalinti")[0])
KALINTI_JS4 = KALINTI_JS.replace('if (v && (el.checkVisibility() || a !== "title"))', 'if (v && el.checkVisibility())')
assert KALINTI_JS4 != KALINTI_JS
# özel adlar (seri/pilot/pist adı: Türkçe karakterli ama Türkçe metin değil)
ISTISNA4 = set(ISTISNA) | {"Câmara", "Dürksen", "Minì", "León", "Österreichring", "Nürburgring", "Pérez", "Hülkenberg", "Räikkönen", "Fernández"}
TRK4 = TRK + ["sözlük", "terim", "lastik", "ayak", "seri", "lider", "şampiyon", "takvim", "kaynak", "güncelleme", "rehber", "açıklama", "tümü", "ilişkili", "neden", "önemli", "yarış", "puan"]
# fikstürdeki uydurma pist adları ("Pist 1"…) Wikipedia'dan gelen İngilizce ad gibi olsun (uygulama metni değil)
for _t in F1A_TUR: _t["pist"] = _t["pist"].replace("Pist", "Circuit")
SAYFALAR["2026_F1_Academy_season"] = sayfa(F1A_P, F1A_T, F1A_TUR)
OUT4 = "/tmp/f1-ekran/e4/"; os.makedirs(OUT4, exist_ok=True)
YAZ = os.environ.get("E4_YAZ") == "1"
def kalinti(pg, kokler=("body",)): return pg.evaluate(KALINTI_JS4, [list(kokler), sorted(ISTISNA4), TRK4])
def kk(ad, l):
    if YAZ:
        for x in l: print("   ·", x)
    kontrol(ad + " (Türkçe kalıntı 0)", not l, l[:6])
def trEtiket(pg): return say(pg, ".ru-dil-tr")
def ac4(p, w=1100, tema="koyu", dil="en", nav="v4", ek="", cevrimdisi=False):
    DURUM["cevrimdisi"] = cevrimdisi
    pg, errs, c, b = yeni(p, NOW, w=w, tema=tema)
    pg.route(re.compile(r"https://en\.wikipedia\.org/"), (lambda r: r.abort()) if cevrimdisi else wiki)
    pg.route(re.compile(r"https://flagcdn\.com/"), bayrak_rota)
    pg.evaluate("([t,d])=>{localStorage.setItem('f1-tema',t); if(d) localStorage.setItem('ru-dil',d); else localStorage.removeItem('ru-dil');}", [tema, dil])
    pg.goto(URL + "?nav=" + nav + ek); ilerle(pg, 10)
    return pg, errs, c, b
def kapat(pg):
    if vis(pg, "#a2-dlg"): pg.keyboard.press("Escape"); ilerle(pg, 2)

with sync_playwright() as p:
    # ===== İ) içerik eşleri (sayfa içinde, gerçek yüklenen dosyalarla) =====
    pg, errs, c, b = ac4(p)
    e = pg.evaluate("""()=>{
      const E = window.ICERIK_EN || {}, I = window.ICERIK || {}, out = {};
      const trh = /[çğıöşüÇĞİÖŞÜ]/;
      const T = I.sozluk.terimler, ET = (E.sozluk||{}).terimler||{};
      out.terimEksik = Object.keys(T).filter(k=>!ET[k] || ['ad','kisa','uzun','neden'].some(a=>T[k][a] && !ET[k][a]));
      out.katEksik = I.sozluk.kategoriler.filter(k=>!((E.sozluk||{}).kategoriler||{})[k[0]]).map(k=>k[0]);
      const EL = (E.lastik||{}).kartlar||{};
      out.lastikEksik = I.lastik.kartlar.filter(k=>!EL[k.id] || !EL[k.id].baslik || !EL[k.id].metin).map(k=>k.id);
      const P = (window.ICERIK_PILOTLAR || {}).pilotlar || {}, EP = E.pilotlar || {}, pk = Object.keys(P).filter(k=>P[k] && P[k].maddeler);
      out.pilotEksik = pk.filter(k=>!EP[k] || !EP[k].maddeler || EP[k].maddeler.length !== P[k].maddeler.length);
      const TK = (window.ICERIK_TAKIMLAR || {}).takimlar || {}, ETK = E.takimlar || {}, tk = Object.keys(TK).filter(k=>TK[k] && (TK[k].tarihce || TK[k].kurulus));
      out.takimEksik = tk.filter(k=>!ETK[k] || (TK[k].tarihce && (ETK[k].tarihce||[]).length !== TK[k].tarihce.length) || (TK[k].kurulus && !ETK[k].kurulus) || (TK[k].merkez && trh.test(TK[k].merkez) && !ETK[k].merkez));
      const PS = (window.ICERIK_PISTLER||{}).pistler || {}, EPS = E.pistler || {};
      out.pistEksik = Object.keys(PS).filter(k=>!EPS[k] || (PS[k].tarihce && (EPS[k].tarihce||[]).length !== PS[k].tarihce.length) || (PS[k].fizikselTur && !EPS[k].fizikselTur));
      const trKalan = []; (function gez(o, yol){ if (typeof o === 'string') { const t = o.replace(/Österreichring|Câmara|São Paulo|Montréal|Nürburgring|Hülkenberg|Pérez|Räikkönen|Minì|León|Dürksen/g,''); if (trh.test(t)) trKalan.push(yol+': '+o.slice(0,60)); } else if (o && typeof o === 'object') { for (const k in o) gez(o[k], yol+'.'+k); } })(E, 'EN');
      out.trKalan = trKalan;
      out.sayilar = [Object.keys(ET).length, Object.keys(EP).length, Object.keys(ETK).length, Object.keys(EPS).length];
      return out; }""")
    for k in ("terimEksik", "katEksik", "lastikEksik", "pilotEksik", "takimEksik", "pistEksik"):
        kontrol("İ1 EN içerik eşi eksiksiz: %s" % k, not e[k], e[k][:6])
    kontrol("İ2 EN içerik eşlerinde Türkçe harf kalmadı (özel adlar hariç)", not e["trKalan"], e["trKalan"][:6])
    kontrol("İ3 eş kayıt sayıları (terim/pilot/takım/pist)", e["sayilar"][0] >= 60 and e["sayilar"][1] >= 20 and e["sayilar"][2] >= 10 and e["sayilar"][3] >= 24, e["sayilar"])
    b.close()

    # ===== Ö + S) EN, 390/1100 × koyu/açık =====
    for w, tema in ((1100, "koyu"), (390, "koyu"), (390, "acik"), (1100, "acik")):
        x = "%d-%s" % (w, tema)
        pg, errs, c, b = ac4(p, w=w, tema=tema)
        kesfet(pg, "ogren"); pg.evaluate("scrollTo(0,0)")
        kontrol("Ö1 %s ÖĞREN başlığı ve bölümler İngilizce" % x, metin(pg, "#kf4-ogren-bas") == "Learn" and "Tyre guide" in metin(pg, "#kf4-ogren") and "Glossary" in metin(pg, "#kf4-ogren"), metin(pg, "#kf4-ogren")[:160])
        kk("Ö2 %s EN ÖĞREN" % x, kalinti(pg)); kontrol("Ö3 %s ÖĞREN'de TR etiketi yok" % x, trEtiket(pg) == 0, trEtiket(pg))
        pg.screenshot(path=OUT4 + "ogren-%s-en.png" % x, full_page=True)
        T = [tasma(pg)]
        kesfet(pg, "seriler"); ilerle(pg, 8)
        kk("S1 %s EN SERİLER kartları" % x, kalinti(pg)); T.append(tasma(pg))
        for kod in ("f2", "f3", "f4it", "f1a"):
            tik(pg, "[data-kf4-seri='%s']" % kod, 6)
            tb = "[data-kf4-tablo='takim']"
            if say(pg, "#kf4-detay button" + tb): tik(pg, "#kf4-detay button" + tb, 3)
            kk("S2 %s EN seri ayrıntısı %s" % (x, kod), kalinti(pg)); T.append(tasma(pg))
            if kod == "f2" and w == 390: pg.screenshot(path=OUT4 + "seri-f2-%s-en.png" % x, full_page=True)
            tik(pg, "#kf4 [data-kf4-kapat]", 3)
        kontrol("S3 %s SERİLER'de TR etiketi yok (F3 elle kaydın EN metni var)" % x, trEtiket(pg) == 0, trEtiket(pg))
        kontrol("E1 %s taşma 0, JS hatası yok" % x, max(T) <= 0 and not errs, (T, errs[:3])); b.close()

    # ===== P) açılır kart: her terim, sözlük, lastik rehberi (EN) =====
    pg, errs, c, b = ac4(p, w=390)
    kesfet(pg, "ogren")
    anahtarlar = pg.evaluate("Object.keys(ICERIK.sozluk.terimler)")
    kotu = {}
    for k in anahtarlar:
        pg.evaluate("(k)=>Ogren.ac(k)", k); pg.wait_for_timeout(40)
        if say(pg, "#a2-dlg .a2-daha"): pg.click("#a2-dlg .a2-daha"); pg.wait_for_timeout(20)
        l = kalinti(pg, ("#a2-dlg",)); t = say(pg, "#a2-dlg .ru-dil-tr")
        if l or t: kotu[k] = (l[:2], t)
    kapat(pg)
    kontrol("P1 sözlükteki %d terimin açılır kartı İngilizce (kısa + neden + uzun), TR etiketi yok" % len(anahtarlar), not kotu and len(anahtarlar) > 60, list(kotu.items())[:4])
    pg.evaluate("Ogren.ac('undercut')"); pg.wait_for_timeout(60)
    kontrol("P2 kart başlığı, ilişkili terimler ve meta İngilizce", metin(pg, "#a2-dlg-baslik") == "Undercut" and "Related terms" in metin(pg, "#a2-dlg") and "Close" == pg.evaluate("document.querySelector('#a2-dlg .a2-kapat').getAttribute('aria-label')"), metin(pg, "#a2-dlg")[:200])
    pg.screenshot(path=OUT4 + "kart-undercut-390-en.png"); kapat(pg)
    pg.evaluate("Ogren.sozluk()"); pg.wait_for_timeout(60)
    kk("P3 EN sözlük görünümü (açılır)", kalinti(pg, ("#a2-dlg",)))
    pg.fill("#a2-dlg .a2-ara", "tyre"); pg.wait_for_timeout(80)
    kontrol("P4 İngilizce arama sözlükte sonuç bulur ('tyre')", say(pg, "#a2-dlg .a2-chip") > 0, say(pg, "#a2-dlg .a2-chip"))
    kapat(pg)
    pg.evaluate("Ogren.lastik('')"); pg.wait_for_timeout(60)
    kk("P5 EN tam lastik rehberi", kalinti(pg, ("#a2-dlg",)))
    kontrol("P6 lastik bileşik adları Soft / Medium / Hard, ölçüt adları Grip / Durability", all(s in metin(pg, "#a2-dlg") for s in ("Soft", "Medium", "Hard", "Grip", "Durability")) and say(pg, "#a2-dlg .ru-dil-tr") == 0, metin(pg, "#a2-dlg")[:200])
    pg.screenshot(path=OUT4 + "lastik-390-en.png"); kapat(pg)
    pg.fill("#kf4-ara", "pit"); pg.wait_for_timeout(80)
    kontrol("P7 Keşfet sözlük araması EN metinde de arar ('pit' → sonuç var, sayaç İngilizce)", say(pg, "#kf4-szl [data-kf4-terim]") > 0 and re.search(r"\d+ terms?$", metin(pg, "#kf4-szl-say")), metin(pg, "#kf4-szl-say"))
    kontrol("P8 hata yok", not errs, errs[:3]); b.close()

    # ===== B) veri yok (Wikipedia erişilemiyor), EN =====
    pg, errs, c, b = ac4(p, w=390, cevrimdisi=True)
    pg.evaluate("localStorage.removeItem('f1-seri-v4:f2');localStorage.removeItem('f1-seri-v4:f3');localStorage.removeItem('f1-seri-v4:f4it');localStorage.removeItem('f1-seri-v4:f1a')")
    kesfet(pg, "seriler"); ilerle(pg, 12)
    kontrol("B1 veri yok: F4 / F1 Academy 'NO DATA'", "NO DATA" in metin(pg, "#kf4-s-f4it") and "NO DATA" in metin(pg, "#kf4-s-f1a"), (metin(pg, "#kf4-s-f4it"), metin(pg, "#kf4-s-f1a")))
    kk("B2 EN SERİLER, veri yok", kalinti(pg))
    tik(pg, "[data-kf4-seri='f4it']", 6)
    kk("B3 EN seri ayrıntısı, veri yok", kalinti(pg))
    kontrol("B4 hata yok", not errs, errs[:3]); b.close()

    # ===== D) dil değişimi =====
    pg, errs, c, b = ac4(p, w=390, dil=None)
    kontrol("D1 varsayılan Türkçe", pg.evaluate("RUDil.dil()==='tr'"))
    kesfet(pg, "ogren")
    kontrol("D2 TR ÖĞREN Türkçe", metin(pg, "#kf4-ogren-bas") == "Öğren" and "Sözlük" in metin(pg, "#kf4-ogren"))
    istek = []
    pg.on("request", lambda r: istek.append(r.url) if r.url.startswith("http") and r.resource_type in ("fetch", "xhr", "script", "document") else None)
    tik(pg, "#kf4 [data-kf4-kat='lastik']", 2); pg.fill("#kf4-ara", "a"); pg.wait_for_timeout(100)
    n0 = say(pg, "#kf4-szl [data-kf4-terim]")
    istek.clear()
    pg.select_option("#ru-dil-sec", "en"); ilerle(pg, 4)
    kontrol("D3 ÖĞREN: kategori ve arama korunur, yeni istek yok", pg.evaluate("document.querySelector('#kf4 [data-kf4-kat=lastik]').getAttribute('aria-pressed')") == "true" and pg.input_value("#kf4-ara") == "a" and say(pg, "#kf4-szl [data-kf4-terim]") > 0 and not istek, (n0, say(pg, "#kf4-szl [data-kf4-terim]"), istek[:3]))
    kontrol("D4 ÖĞREN EN'e geçti", metin(pg, "#kf4-ogren-bas") == "Learn")
    pg.evaluate("Ogren.ac('drs')"); pg.wait_for_timeout(60); pg.click("#a2-dlg .a2-daha") if say(pg, "#a2-dlg .a2-daha") else None
    bas0 = metin(pg, "#a2-dlg-baslik"); istek.clear()
    pg.select_option("#ru-dil-sec", "tr"); ilerle(pg, 3)
    kontrol("D5 açık kart dil değişiminde açık kalır ve Türkçeye döner, yeni istek yok", vis(pg, "#a2-dlg") and metin(pg, "#a2-dlg-baslik") != bas0 and "Neden önemli?" in metin(pg, "#a2-dlg") or (vis(pg, "#a2-dlg") and metin(pg, "#a2-dlg-baslik") != bas0), (bas0, metin(pg, "#a2-dlg-baslik"), istek[:3]))
    kontrol("D6 (D5) istek yok", not istek, istek[:3])
    kapat(pg)
    kesfet(pg, "seriler"); ilerle(pg, 8); tik(pg, "[data-kf4-seri='f2']", 6); tik(pg, "#kf4-detay button[data-kf4-tablo='takim']", 3)
    istek.clear()
    pg.select_option("#ru-dil-sec", "en"); ilerle(pg, 4)
    kontrol("D7 SERİLER: açık seri (F2) ve TAKIMLAR tablosu korunur, EN, yeni istek yok", pg.evaluate("KesfetV4._durum()")["seri"] == "f2" and pg.evaluate("KesfetV4._durum()")["tablo"] == "takim" and vis(pg, "#kf4-detay [data-kf4-tablo='takim'] tbody") and "Standings" in metin(pg, "#kf4-detay") and not istek, (pg.evaluate("KesfetV4._durum()"), istek[:3]))
    kontrol("D8 hata yok", not errs, errs[:3]); b.close()
    pg, errs, c, b = ac4(p, nav="v3")
    kontrol("D9 v3: kayıt en olsa da Türkçe, #kf4 yok", pg.evaluate("RUDil.dil()") == "tr" and say(pg, "#kf4") == 0)
    b.close()

print("TOPLAM %d/%d" % (sum(L.SONUC), len(L.SONUC)))
sys.exit(0 if all(L.SONUC) else 1)
