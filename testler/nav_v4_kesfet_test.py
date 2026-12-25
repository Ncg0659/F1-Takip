# F1 TAKİP v4.0 — AŞAMA 5: KEŞFET (ÖĞREN + SERİLER), yalnız ?nav=v4
#   V : yayındaki v3 aynen (#kf4 yok, eski seri ekranı + Formula E düğmesi duruyor)
#   K : gezinme — KEŞFET → ÖĞREN, alt menü SERİLER, ANA SAYFA ve ANALİZ SERİLER kısayolları aynı ekrana
#   Ö : ÖĞREN — açıklama modu (Ogren.mod ile aynı), lastik kartları (ICERIK.lastik), sözlük (tüm terimler, arama, kategori), pencere açılır
#   S : SERİLER kartları — 4 seri sırası, Formula E yok, Wikipedia / elle kayıt / veri yok durumları
#   A : Wikipedia tablo okuyucu — bayrak/dipnot temizliği, rowspan/colspan, takım tekrarları, takvim + sonuç birleşimi, Türkçe ay, bozuk tabloyu reddetme
#   D : seri ayrıntısı — özet, pilot/takım tablosu, tümünü göster, takvim ve sonuçlar, son veri güncelleme, kaynak bağlantısı
#   C : önbellek — 6 saat içinde ağ yok, süre dolunca yeniden alınır, çevrimdışı eski önbellek gösterilir
#   E : 390 / 1100 × koyu / açık — taşma 0, hata 0; ekran görüntüleri /tmp/f1-ekran/kf4-*.png
import sys, re, json, time
sys.path.insert(0, '.')
exec(re.split(r"^with sync_playwright", open('prediction_ui_v1_test.py', encoding='utf-8').read(), flags=re.M)[0])

OUT = "/tmp/f1-ekran/"
URL = "file:///home/claude/f1-takip/index.html"
NOW = "2026-12-03T10:00:00Z"

# ---------- Wikipedia (Parsoid) benzeri fikstür ----------
def bayrak(ulke): return "<span class='flagicon'><span><img alt='%s' src='x.png'></span></span> " % ulke
def sup(n): return "<sup class='mw-ref reference'><a href='#c%s'>[%s]</a></sup>" % (n, n)
def satir_pilot(pos, ad, sonuc, puan):
    return "<tr><th>%s</th><td>%s<a href='./x'>%s</a>%s</td>%s<th>%s</th></tr>" % (pos, bayrak("X"), ad, sup(pos), "".join("<td>%s</td>" % s for s in sonuc), puan)
def sayfa(pilotlar, takimlar, turlar, birlesik=False, ek=""):
    n = len(turlar)
    giris = ("<table class='wikitable'><tbody><tr><th>Teams</th><th>No.</th><th>Driver</th><th>Rounds</th></tr>"
             "<tr><td>Takım A</td><td>1</td><td>Pilot</td><td>All</td></tr></tbody></table>")
    if birlesik:      # F4 tipi: tek tablo (takvim + sonuç)
        tk = "<table class='wikitable'><tbody><tr><th>Round</th><th>Circuit</th><th>Date</th><th>Pole position</th><th>Winning driver</th><th>Winning team</th><th>Rookie winner</th></tr>"
        for t in turlar:
            for i, w in enumerate(t["kaz"] or [None]):
                tk += "<tr>" + ("<th rowspan='%d'>%d</th><td rowspan='%d'>%s%s</td><td rowspan='%d'>%s</td>" % (max(1, len(t["kaz"])), t["n"], max(1, len(t["kaz"])), bayrak("Italy"), t["pist"], max(1, len(t["kaz"])), t["tarih"]) if i == 0 else "") + \
                      "<td>%s</td><td>%s</td><td>%s</td><td>Rookie</td></tr>" % ("Pole", (bayrak("X") + w[0]) if w else "TBA", w[1] if w else "TBA")
        tk += "</tbody></table>"; sonuc = ""
    else:
        tk = "<table class='wikitable'><tbody><tr><th>Round</th><th>Circuit</th><th>Date</th></tr>" + "".join(
            "<tr><th>%d</th><td>%s%s</td><td>%s%s</td></tr>" % (t["n"], bayrak("X"), t["pist"], t["tarih"], sup(t["n"])) for t in turlar) + "</tbody></table>"
        sonuc = "<table class='wikitable'><tbody><tr><th colspan='2'>Round</th><th>Circuit</th><th>Pole position</th><th>Fastest lap</th><th>Winning driver</th><th>Winning team</th></tr>"
        for t in turlar:
            kz = t["kaz"]
            if not kz: continue
            for i, w in enumerate(kz):
                sonuc += "<tr>" + ("<th rowspan='%d'>%d</th>" % (len(kz), t["n"]) if i == 0 else "") + "<th>%s</th>" % w[2] + \
                         ("<td rowspan='%d'>%s%s</td>" % (len(kz), bayrak("X"), t["pist"]) if i == 0 else "") + "<td></td><td>X</td><td>%s%s%s</td><td>%s%s</td></tr>" % (bayrak("X"), w[0], sup("d"), bayrak("X"), w[1])
        sonuc += "</tbody></table>"
    ust = "<tr><th rowspan='2'>Pos.</th><th rowspan='2'>Driver</th>" + "".join("<th colspan='2'>T%d</th>" % t["n"] for t in turlar) + "<th rowspan='2'>Points</th></tr><tr>" + "<th>R1</th><th>R2</th>" * n + "</tr>"
    psat = "".join(satir_pilot(i + 1, ad, ["1"] * (2 * n), puan) for i, (ad, puan) in enumerate(pilotlar))
    pil = "<table><tbody><tr><td><table class='wikitable'><tbody>" + ust + psat + "</tbody></table></td><td>legend</td></tr></tbody></table>"
    tak = ""
    if takimlar:
        tak = "<table><tbody><tr><td><table class='wikitable'><tbody><tr><th rowspan='2'>Pos.</th><th rowspan='2'>Team</th>" + "".join("<th colspan='2'>T%d</th>" % t["n"] for t in turlar) + "<th rowspan='2'>Points</th></tr><tr>" + "<th>R1</th><th>R2</th>" * n + "</tr>"
        for i, (ad, puan) in enumerate(takimlar):
            tak += "<tr><th rowspan='2'>%d</th><td rowspan='2'>%s%s</td>%s<th rowspan='2'>%s</th></tr><tr>%s</tr>" % (i + 1, bayrak("X"), ad, "<td>2</td>" * (2 * n), puan, "<td>3</td>" * (2 * n))
        tak += "</tbody></table></td></tr></tbody></table>"
    return "<!DOCTYPE html><html><head><meta charset='utf-8'></head><body><section><h2>Entries</h2>" + giris + "</section><section><h2>Calendar</h2>" + tk + "</section><section><h2>Results</h2>" + sonuc + \
           "</section><section><h2>Championship standings</h2><h3>Drivers' championship</h3>" + pil + "<h3>Teams' championship</h3>" + tak + "</section>" + ek + "</body></html>"

F2_P = [("Rafael Câmara", 232), ("Nikola Tsolov", 228), ("Alex Dunne", 199), ("Gabriele Minì", 170), ("Dino Beganovic", 150), ("Noel León", 141),
        ("Martinius Stenshorne", 120), ("Joshua Dürksen", 98), ("Kush Maini", 95), ("Laurens van Hoepen", 91), ("Ritomo Miyata", 77), ("John Bennett", 40)]
F2_T = [("Campos Racing", 369), ("Invicta Racing", 330), ("Rodin Motorsport", 319), ("MP Motorsport", 210), ("DAMS Lucas Oil", 180), ("ART Grand Prix", 170)]
F2_TUR = [{"n": 1, "pist": "Albert Park Circuit", "tarih": "6–8 March", "kaz": [("Joshua Dürksen", "Invicta Racing", "SR"), ("Rafael Câmara", "Invicta Racing", "FR")]},
          {"n": 2, "pist": "Bahrain International Circuit", "tarih": "10–12 April", "kaz": [("Alex Dunne", "Rodin Motorsport", "SR"), ("Nikola Tsolov", "Campos Racing", "FR")]},
          {"n": 3, "pist": "Yas Marina Circuit", "tarih": "4–6 December", "kaz": []}]
F1A_P = [("Alisha Palmowski", 209), ("Nina Gademan", 134), ("Emma Felbermayr", 120), ("Alba Larsen", 99), ("Payton Westcott", 70), ("Mathilda Paatz", 60)]
F1A_T = [("Campos Racing", 300), ("MP Motorsport", 280), ("Rodin Motorsport", 200), ("Prema Racing", 150), ("ART Grand Prix", 60)]
F1A_TUR = [{"n": i, "pist": "Pist %d" % i, "tarih": ("%d–%d May" % (i, i + 2)) if i < 6 else "11–13 December", "kaz": [("Alisha Palmowski", "Campos Racing", "R1")] if i < 6 else []} for i in range(1, 7)]
F4_P = [("Luka Sammalisto", 400), ("Alp Aksoy", 380), ("Kenzo Craigie", 300), ("Oscar Repetto", 280), ("Levi Arn", 200)]
F4_TUR = [{"n": 1, "pist": "Misano World Circuit", "tarih": "8–10 May", "kaz": [("Alp Aksoy", "Prema Racing"), ("Alp Aksoy", "Prema Racing"), ("Luka Sammalisto", "US Racing")]},
          {"n": 2, "pist": "Mugello Circuit", "tarih": "24–26 July", "kaz": [("Luka Sammalisto", "US Racing")]}]
SAYFALAR = {
    "2026_Formula_2_Championship": sayfa(F2_P, F2_T, F2_TUR),
    "2026_F1_Academy_season": sayfa(F1A_P, F1A_T, F1A_TUR),
    "2026_Italian_F4_Championship": sayfa(F4_P, None, F4_TUR, birlesik=True),
}
OZET = {"2026_Formula_2_Championship": "2026-12-01T16:33:45Z", "2026_F1_Academy_season": "2026-11-22T09:00:00Z", "2026_Italian_F4_Championship": "2026-11-18T11:15:29Z"}
WLOG = []
DURUM = {"f4": "iyi"}
def wiki(r):
    u = r.request.url; WLOG.append(u)
    m = re.search(r"/api/rest_v1/page/(html|summary)/([^?#]+)", u)
    b = m.group(2) if m else ""
    if DURUM.get("cevrimdisi"): return r.abort()
    if b.startswith("2026_Italian_F4") and DURUM["f4"] == "bozuk" and m.group(1) == "html":
        return r.fulfill(status=200, content_type="text/html", headers={"access-control-allow-origin": "*"}, body="<html><body><table><tr><th>Pos.</th><th>Driver</th><th>Points</th></tr><tr><th>1</th><td>Tek</td><th>abc</th></tr></table></body></html>")
    if m and b in SAYFALAR:
        if m.group(1) == "html": return r.fulfill(status=200, content_type="text/html", headers={"access-control-allow-origin": "*"}, body=SAYFALAR[b])
        return r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps({"title": b, "timestamp": OZET[b]}))
    return r.fulfill(status=404, content_type="application/json", headers={"access-control-allow-origin": "*"}, body="{}")

def bayrak_rota(r):              # bayrak görseli: tarayıcı isteği iptal etmiş olabilir (yeniden çizim) → Playwright hatası yutulur
    try: r.fulfill(status=404, body="")
    except Exception: pass
def tasma(pg): return pg.evaluate("document.documentElement.scrollWidth-innerWidth")
def vis(pg, s): return pg.evaluate("(s)=>{const e=document.querySelector(s);return !!e&&e.checkVisibility()}", s)
def metin(pg, s): return pg.evaluate("(s)=>{const e=document.querySelector(s);return e?e.textContent.replace(/\\s+/g,' ').trim():''}", s)
def say(pg, s): return pg.evaluate("(s)=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).length", s)
def ctxa(pg): return pg.evaluate("[...document.querySelectorAll('#ctx-v4 [aria-current]')].map(b=>b.dataset.cx4)")
def sekme(pg): return pg.evaluate("[...document.querySelectorAll('[id^=sekme-]')].filter(e=>!e.hidden && !/-v4$/.test(e.id)).map(e=>e.id.slice(6))")
def tik(pg, s, sn=4): pg.click(s); ilerle(pg, sn)
def ac(p, w=1100, tema="koyu", v4=True, temiz=True):
    pg, errs, c, b = yeni(p, NOW, w=w, tema=tema)
    pg.route(re.compile(r"https://en\.wikipedia\.org/"), wiki)
    pg.route(re.compile(r"https://flagcdn\.com/"), bayrak_rota)
    pg.evaluate("(t)=>localStorage.setItem('f1-tema',t)", tema)
    pg.goto(URL + ("?nav=v4" if v4 else "?nav=v3")); ilerle(pg, 10)
    return pg, errs, c, b
def kesfet(pg, alt=None):
    tik(pg, "#nv4-kesfet", 4)
    if alt: tik(pg, "#cx4-" + alt, 6)

with sync_playwright() as p:
    # ===== V) v3 aynen =====
    pg, errs, c, b = ac(p, v4=False)
    pg.evaluate("sekmeAc('diger')"); ilerle(pg, 6)
    kontrol("V1 v3: #kf4 yok, eski seri düğmeleri görünür (Formula E dahil), kesfet-v4 hiçbir şey çizmedi", pg.evaluate("!document.getElementById('kf4')") and vis(pg, "#seri-dugmeleri") and pg.evaluate("!!document.querySelector(\"#seri-dugmeleri button[data-kod='fe']\")"))
    kontrol("V2 v3: Wikipedia'ya istek yok", not WLOG, WLOG[:2])
    kontrol("V3 v3: hata yok", not errs, errs[:3]); b.close()

    # ===== K + Ö) gezinme ve ÖĞREN =====
    pg, errs, c, b = ac(p)
    kesfet(pg)
    kontrol("K1 KEŞFET → ÖĞREN görünümü, alt menüde ÖĞREN etkin, #sekme-diger açık", vis(pg, "#kf4-ogren") and not vis(pg, "#kf4-seriler") and ctxa(pg) == ["ogren"] and sekme(pg) == ["diger"], (ctxa(pg), sekme(pg)))
    kontrol("K2 v4: eski seri içeriği gizli (#seri-dugmeleri görünmez)", not vis(pg, "#seri-dugmeleri"))
    m0 = pg.evaluate("Ogren.mod()")
    kontrol("Ö1 açıklama modu: seçili düğme Ogren.mod() ile aynı", pg.evaluate("document.querySelector('#kf4 [data-kf4-mod][aria-checked=true]').dataset.kf4Mod") == m0, m0)
    tik(pg, "#kf4 [data-kf4-mod='acik']", 2)
    kontrol("Ö2 mod değişince Ogren.mod() = 'acik' ve düğme seçili", pg.evaluate("Ogren.mod()") == "acik" and pg.evaluate("document.querySelector('#kf4 [data-kf4-mod=acik]').getAttribute('aria-checked')") == "true")
    pg.evaluate("Ogren.modYaz('%s')" % m0)
    nl = pg.evaluate("ICERIK.lastik.kartlar.length")
    kontrol("Ö3 lastik rehberi: ICERIK.lastik kartlarının hepsi + 'Tüm rehber'", say(pg, "#kf4-lastik [data-kf4-lastik]") == nl + 1 and nl >= 3, nl)
    tik(pg, "#kf4-lastik li:first-child button", 2)
    kontrol("Ö4 lastik kartı mevcut Ogren penceresini açar", pg.evaluate("[...document.querySelectorAll('dialog')].some(d=>d.open)"))
    pg.keyboard.press("Escape"); ilerle(pg, 2)
    nt = pg.evaluate("Object.keys(ICERIK.sozluk.terimler).length")
    kontrol("Ö5 sözlük: ICERIK.sozluk'taki tüm terimler listelenir", say(pg, "#kf4-szl [data-kf4-terim]") == nt and nt > 20, (say(pg, "#kf4-szl [data-kf4-terim]"), nt))
    pg.fill("#kf4-ara", "pit"); ilerle(pg, 1)
    na = say(pg, "#kf4-szl [data-kf4-terim]")
    kontrol("Ö6 arama 'pit' listeyi daraltır, her sonuç 'pit' içerir", 0 < na < nt and pg.evaluate("[...document.querySelectorAll('#kf4-szl .kf4-terim')].every(b=>/pit/i.test(b.textContent))"), na)
    pg.fill("#kf4-ara", "zzqqxx"); ilerle(pg, 1)
    kontrol("Ö7 eşleşme yoksa açık mesaj", say(pg, "#kf4-szl [data-kf4-terim]") == 0 and "eşleşen terim yok" in metin(pg, "#kf4-szl-say"))
    pg.fill("#kf4-ara", ""); ilerle(pg, 1)
    tik(pg, "#kf4 [data-kf4-kat='lastik']", 1)
    nk = pg.evaluate("Object.values(ICERIK.sozluk.terimler).filter(t=>t.kat==='lastik').length")
    kontrol("Ö8 kategori 'Lastik' yalnız o kategorinin terimlerini gösterir", say(pg, "#kf4-szl [data-kf4-terim]") == nk and nk > 0, nk)
    tik(pg, "#kf4-szl li:first-child button", 2)
    kontrol("Ö9 terim kartı mevcut sözlük penceresini açar", pg.evaluate("[...document.querySelectorAll('dialog')].some(d=>d.open)"))
    pg.keyboard.press("Escape"); ilerle(pg, 2)

    # ===== S + A + D) SERİLER =====
    tik(pg, "#cx4-seriler", 8)
    kontrol("K3 alt menü SERİLER → seriler görünümü, SERİLER etkin", vis(pg, "#kf4-seriler") and not vis(pg, "#kf4-ogren") and ctxa(pg) == ["seriler"], ctxa(pg))
    kontrol("S1 4 seri kartı, sıra F2 · F3 · F4 İtalya · F1 Academy", pg.evaluate("[...document.querySelectorAll('#kf4 [data-kf4-seri]')].map(b=>b.dataset.kf4Seri).join()") == "f2,f3,f4it,f1a")
    kontrol("S2 Formula E v4 KEŞFET'te yok", "Formula E" not in metin(pg, "#kf4"))
    kontrol("S3 F2 kartı (Wikipedia): SEZON SÜRÜYOR, lider Câmara 232, 2/3 ayak, son güncelleme 1 Aralık 2026", all(x in metin(pg, "#kf4-s-f2") for x in ["SEZON SÜRÜYOR", "Rafael Câmara", "232 puan", "2/3 ayak", "1 Aralık 2026", "Wikipedia", "Nikola Tsolov · 4 puan geride"]), metin(pg, "#kf4-s-f2"))
    kontrol("S4 F3 kartı: Wikipedia yok (404) → elle doğrulanmış kayıt (diger-seriler.js), uydurma yok", all(x in metin(pg, "#kf4-s-f3") for x in ["SEZON BİTTİ", "ŞAMPİYON", "Ugo Ugochukwu", "159 puan", "elle doğrulanmış"]), metin(pg, "#kf4-s-f3"))
    kontrol("S5 F4 İtalya kartı (birleşik tablo): lider Sammalisto 400, 2/2 ayak → SEZON BİTTİ, takım tablosu yok", all(x in metin(pg, "#kf4-s-f4it") for x in ["SEZON BİTTİ", "Luka Sammalisto", "400 puan", "2/2 ayak"]), metin(pg, "#kf4-s-f4it"))
    kontrol("S6 F1 Academy kartı: 5/6 ayak, SEZON SÜRÜYOR, lider Palmowski 209", all(x in metin(pg, "#kf4-s-f1a") for x in ["SEZON SÜRÜYOR", "Alisha Palmowski", "209 puan", "5/6 ayak"]), metin(pg, "#kf4-s-f1a"))
    A = pg.evaluate("""()=>{const h=%s; const d=SeriV4._oku(h,'f2'); return {p:d.pilotlar.map(x=>[x.sira,x.ad,x.puan]), t:d.takimlar.map(x=>[x.sira,x.ad,x.puan]), tk:d.takvim}}""" % json.dumps(SAYFALAR["2026_Formula_2_Championship"]))
    kontrol("A1 pilot tablosu: bayrak ve dipnot temizlenir, sıra/puan sayısal, fikstürle birebir", A["p"] == [[i + 1, a, pt] for i, (a, pt) in enumerate(F2_P)], A["p"][:3])
    kontrol("A2 takım tablosu: rowspan'lı iki satır tek takım, fikstürle birebir", A["t"] == [[i + 1, a, pt] for i, (a, pt) in enumerate(F2_T)], A["t"][:3])
    kontrol("A3 takvim: tarih (Türkçe ay) + pist + sprint/ana yarış kazananları birleşti", A["tk"][0]["tarih"] == "6–8 Mart" and A["tk"][0]["pist"] == "Albert Park Circuit" and [(w["yaris"], w["pilot"], w["takim"]) for w in A["tk"][0]["kazananlar"]] == [("SR", "Joshua Dürksen", "Invicta Racing"), ("FR", "Rafael Câmara", "Invicta Racing")] and A["tk"][2]["kazananlar"] == [] and A["tk"][2]["tarih"] == "4–6 Aralık", A["tk"][0])
    B = pg.evaluate("""()=>[SeriV4._oku('<table><tr><th>Pos.</th><th>Driver</th><th>Points</th></tr><tr><th>1</th><td>A</td><th>10</th></tr><tr><th>2</th><td>B</td><th>20</th></tr><tr><th>3</th><td>C</td><th>5</th></tr><tr><th>4</th><td>D</td><th>4</th></tr><tr><th>5</th><td>E</td><th>3</th></tr></table>','x'), SeriV4._oku('<p>tablo yok</p>','x')]""")
    kontrol("A4 sağlamlık: puanı sırayla çelişen tablo ve tablosuz sayfa reddedilir (null)", B == [None, None], B)
    F4 = pg.evaluate("""()=>{const d=SeriV4._oku(%s,'f4it'); return d.takvim.map(t=>[t.tur,t.pist,t.tarih,t.kazananlar.length])}""" % json.dumps(SAYFALAR["2026_Italian_F4_Championship"]))
    kontrol("A5 F4 tipi birleşik takvim-sonuç tablosu okunur (3 + 1 yarış)", F4 == [[1, "Misano World Circuit", "8–10 Mayıs", 3], [2, "Mugello Circuit", "24–26 Temmuz", 1]], F4)

    tik(pg, "#kf4 [data-kf4-seri='f2']", 3)
    kontrol("D1 F2 ayrıntısı açılır: başlık, bilgi metni, özet (lider, takım lideri, ayak)", vis(pg, "#kf4-detay") and all(x in metin(pg, "#kf4-detay") for x in ["Formula 2 2026", "Dallara F2 2024", "LİDER", "Rafael Câmara", "TAKIMLAR LİDERİ", "Campos Racing", "2 / 3"]), metin(pg, "#kf4-detay")[:200])
    gor_y = pg.evaluate("document.getElementById('kf4-detay').getBoundingClientRect().top")
    kontrol("D7 ayrıntı açılınca ekrana kaydırılır ve başlık odaklanır", -5 < gor_y < 200 and pg.evaluate("document.activeElement && document.activeElement.id") == "kf4-d-bas", gor_y)
    kontrol("D2 pilot tablosu ilk 10 satır + 'Tümünü göster (12)'", say(pg, "#kf4-detay tbody tr") == 10 and "Tümünü göster (12)" in metin(pg, "#kf4-detay"))
    tik(pg, "#kf4-detay [data-kf4-tum]", 1)
    kontrol("D3 tümünü göster → 12 satır", say(pg, "#kf4-detay tbody tr") == 12)
    tik(pg, "#kf4-detay button[data-kf4-tablo='takim']", 1)
    kontrol("D4 TAKIMLAR sekmesi takım tablosunu gösterir", say(pg, "#kf4-detay tbody tr") == 6 and "Campos Racing" in metin(pg, "#kf4-detay tbody tr:first-child"))
    kontrol("D5 takvim: 3 ayak, koşulmamış ayak 'Henüz koşulmadı', kazanan + yarış etiketi", say(pg, "#kf4-detay .kf4-tk") == 3 and "Henüz koşulmadı" in metin(pg, "#kf4-detay .kf4-tk:last-child") and "SR" in metin(pg, "#kf4-detay .kf4-tk:first-child") and "Joshua Dürksen" in metin(pg, "#kf4-detay .kf4-tk:first-child"))
    kontrol("D6 son veri güncelleme + Wikipedia sayfasına kaynak bağlantısı + lisans notu", "Son veri güncelleme: 1 Aralık 2026" in metin(pg, "#kf4-detay") and pg.evaluate("document.querySelector('#kf4-detay .kf4-d-alt a').href") == "https://en.wikipedia.org/wiki/2026_Formula_2_Championship" and "CC BY-SA 4.0" in metin(pg, "#kf4-kaynak"))
    tik(pg, "#kf4-detay [data-kf4-kapat]", 1)
    kontrol("D8 '← Seriler' ayrıntıyı kapatır, odak kartta", not vis(pg, "#kf4-detay") and pg.evaluate("document.activeElement.dataset.kf4Seri") == "f2")
    tik(pg, "#kf4 [data-kf4-seri='f3']", 2)
    kontrol("D9 F3 (elle kayıt): takvim yok notu, elle kaynak notu, uydurma takvim yok", "Bu kayıtta takvim yok" in metin(pg, "#kf4-detay") and "elle doğrulanmış" in metin(pg, "#kf4-detay") and say(pg, "#kf4-detay .kf4-tk") == 0)
    n0 = len(WLOG)
    b.close()

    # ===== C) önbellek =====
    pg, errs, c, b = ac(p)
    WLOG.clear()
    pg.evaluate("""()=>{const v={t:Date.now(),d:{kod:'f1a',kaynak:'wikipedia',sezon:2026,duzenleme:'2026-11-22T09:00:00Z',pilotlar:[{sira:1,ad:'Önbellek Pilot',puan:99},{sira:2,ad:'B',puan:50}],takimlar:null,takvim:null,turYapilan:null,turToplam:null,bitti:false,sayfa:'https://en.wikipedia.org/wiki/2026_F1_Academy_season'}};localStorage.setItem('f1-seri-v4:f1a',JSON.stringify(v))}""")
    kesfet(pg, "seriler")
    kontrol("C1 taze önbellek (6 saat içinde): F1 Academy için ağ isteği yok, önbellek gösterilir", not [u for u in WLOG if "F1_Academy" in u] and "Önbellek Pilot" in metin(pg, "#kf4-s-f1a"), [u for u in WLOG if "F1_Academy" in u][:1])
    kontrol("C2 diğer seriler Wikipedia'dan alındı ve önbelleğe yazıldı", pg.evaluate("!!localStorage.getItem('f1-seri-v4:f2') && !!localStorage.getItem('f1-seri-v4:f4it')"))
    b.close()
    pg, errs, c, b = ac(p)
    WLOG.clear()
    pg.evaluate("""()=>{const v={t:Date.now()-7*3600*1000,d:{kod:'f1a',kaynak:'wikipedia',sezon:2026,duzenleme:'2026-11-01T09:00:00Z',pilotlar:[{sira:1,ad:'Eski Pilot',puan:1},{sira:2,ad:'B',puan:0}],takimlar:null,takvim:null,bitti:false}};localStorage.setItem('f1-seri-v4:f1a',JSON.stringify(v))}""")
    kesfet(pg, "seriler")
    kontrol("C3 süresi dolan önbellek (7 saat) → yeniden alınır, yeni veri gösterilir", [u for u in WLOG if "F1_Academy" in u] and "Alisha Palmowski" in metin(pg, "#kf4-s-f1a"), metin(pg, "#kf4-s-f1a"))
    b.close()
    DURUM["cevrimdisi"] = True
    pg, errs, c, b = ac(p)
    pg.evaluate("""()=>{const v={t:Date.now()-30*3600*1000,d:{kod:'f1a',kaynak:'wikipedia',sezon:2026,duzenleme:'2026-11-01T09:00:00Z',pilotlar:[{sira:1,ad:'Eski Pilot',puan:1},{sira:2,ad:'B',puan:0}],takimlar:null,takvim:null,bitti:false}};localStorage.setItem('f1-seri-v4:f1a',JSON.stringify(v))}""")
    kesfet(pg, "seriler")
    kontrol("C4 çevrimdışı: eski önbellek '(çevrimdışı, önbellek)' notuyla; önbelleği olmayan F4 'VERİ YOK'; F2 elle kayda düşer", "Eski Pilot" in metin(pg, "#kf4-s-f1a") and "çevrimdışı, önbellek" in metin(pg, "#kf4-s-f1a") and "VERİ YOK" in metin(pg, "#kf4-s-f4it") and "elle doğrulanmış" in metin(pg, "#kf4-s-f2"), (metin(pg, "#kf4-s-f4it"), metin(pg, "#kf4-s-f2")))
    tik(pg, "#kf4 [data-kf4-seri='f4it']", 2)
    kontrol("C5 veri yoksa ayrıntıda açık mesaj + kaynak bağlantısı, tablo yok", "Uydurma veri gösterilmez" in metin(pg, "#kf4-detay") and say(pg, "#kf4-detay table") == 0 and pg.evaluate("!!document.querySelector('#kf4-detay a[href*=\"Italian_F4\"]')"))
    kontrol("C5b bayat önbellek / elle kayıt 'SEZON SÜRÜYOR' demez", all("SEZON SÜRÜYOR" not in metin(pg, "#kf4-s-" + k) for k in ("f1a", "f2", "f3")) and "SON KAYITTA İLK SIRA" in metin(pg, "#kf4-s-f2"), (metin(pg, "#kf4-s-f1a"), metin(pg, "#kf4-s-f2")))
    kontrol("C6 hata yok", not errs, errs[:3])
    b.close(); DURUM["cevrimdisi"] = False
    DURUM["f4"] = "bozuk"
    pg, errs, c, b = ac(p)
    kesfet(pg, "seriler")
    kontrol("C7 Wikipedia sayfası bozuk/okunamaz → F4 'VERİ YOK' (yanlış tablo gösterilmez)", "VERİ YOK" in metin(pg, "#kf4-s-f4it") and "Tek" not in metin(pg, "#kf4-s-f4it"), metin(pg, "#kf4-s-f4it"))
    b.close(); DURUM["f4"] = "iyi"

    # ===== K) kısayollar =====
    pg, errs, c, b = ac(p)
    pg.evaluate("sekmeAc('sezon')"); ilerle(pg, 6)
    kontrol("K3b ANA SAYFA F2 kartı KEŞFET ile aynı veriyi gösterir (Wikipedia lideri + son veri güncelleme)", "Rafael Câmara" in metin(pg, "#av4 [data-av4-seri='f2']") and "232" in metin(pg, "#av4 [data-av4-seri='f2']") and "Wikipedia" in metin(pg, "#av4 [data-av4-seri='f2']"), metin(pg, "#av4 [data-av4-seri='f2']"))
    kontrol("K3c ANA SAYFA F3 kartı: Wikipedia yoksa elle doğrulanmış kayıt (ŞAMPİYON Ugochukwu)", "ŞAMPİYON" in metin(pg, "#av4 [data-av4-seri='f3']") and "Ugo Ugochukwu" in metin(pg, "#av4 [data-av4-seri='f3']"), metin(pg, "#av4 [data-av4-seri='f3']"))
    if pg.evaluate("!!document.querySelector('#av4 [data-av4-seri=\"f2\"]')"):
        pg.evaluate("document.querySelector('#av4 [data-av4-seri=\"f2\"]').click()"); ilerle(pg, 6)
        kontrol("K4 ANA SAYFA › SERİLER F2 kartı → KEŞFET › SERİLER, F2 ayrıntısı açık", sekme(pg) == ["diger"] and ctxa(pg) == ["seriler"] and vis(pg, "#kf4-seriler") and pg.evaluate("KesfetV4._durum().seri") == "f2" and vis(pg, "#kf4-detay"), (sekme(pg), ctxa(pg)))
    else:
        kontrol("K4 ANA SAYFA › SERİLER kartı (fikstürde F2 kartı yok → KesfetV4.seri ile)", False, "av4 seri kartı yok")
    tik(pg, "#nv4-analiz", 6); tik(pg, "#cx4-serilerk", 6)
    kontrol("K5 ANALİZ › SERİLER↗ → aynı ekran (KEŞFET › SERİLER)", sekme(pg) == ["diger"] and ctxa(pg) == ["seriler"] and vis(pg, "#kf4-seriler"), (sekme(pg), ctxa(pg)))
    pg.evaluate("sekmeAc('diger')"); ilerle(pg, 4)
    kontrol("K6 dış sekmeAc('diger') → SERİLER görünümü (varsayılan)", vis(pg, "#kf4-seriler") and ctxa(pg) == ["seriler"])
    kontrol("K7 hata yok", not errs, errs[:3]); b.close()

    # ===== E) 390 / 1100 × koyu / açık =====
    for w, tema in ((390, "koyu"), (390, "acik"), (1100, "koyu"), (1100, "acik")):
        e = "%d/%s" % (w, tema)
        pg, errs, c, b = ac(p, w=w, tema=tema)
        kesfet(pg)
        kontrol("E1 %s ÖĞREN: taşma yok" % e, tasma(pg) <= 0, tasma(pg))
        pg.screenshot(path=OUT + "kf4-ogren-%d-%s.png" % (w, tema), full_page=True)
        tik(pg, "#cx4-seriler", 8)
        kontrol("E2 %s SERİLER: taşma yok, 4 kart görünür" % e, tasma(pg) <= 0 and say(pg, "#kf4 [data-kf4-seri]") == 4, tasma(pg))
        pg.evaluate("scrollTo(0,0)"); pg.screenshot(path=OUT + "kf4-seriler-%d-%s.png" % (w, tema), full_page=True)
        tik(pg, "#kf4 [data-kf4-seri='f2']", 3)
        kontrol("E3 %s seri ayrıntısı: taşma yok" % e, tasma(pg) <= 0, tasma(pg))
        pg.screenshot(path=OUT + "kf4-detay-%d-%s.png" % (w, tema), full_page=True)
        if w == 390:
            kontrol("E4 %s dokunma hedefleri ≥ 36px (kartlar, sekmeler, geri)" % e, pg.evaluate("[...document.querySelectorAll('#kf4 .kf4-seri, #kf4 .kf4-geri, #kf4 .kf4-sekme button, #nav-v4 button')].filter(x=>x.checkVisibility()).every(x=>x.getBoundingClientRect().height>=36)"))
        kontrol("E5 %s hata yok" % e, not errs, errs[:3]); b.close()

    src = open('/home/claude/f1-takip/kesfet-v4.js', encoding='utf-8').read()
    kontrol("Z1 kesfet-v4.js: doğrudan ağ yok (fetch/XHR yalnız seri-veri-v4.js'te), setInterval yok", not re.search(r"\bfetch\s*\(|XMLHttpRequest|WebSocket|setInterval", src))
    src2 = open('/home/claude/f1-takip/seri-veri-v4.js', encoding='utf-8').read()
    kontrol("Z2 seri-veri-v4.js: ağ yalnız en.wikipedia.org REST API, setInterval yok, anahtar/ücretli servis yok", set(re.findall(r"https://[a-z0-9.-]+", src2)) == {"https://en.wikipedia.org"} and "setInterval" not in src2)
print("TOPLAM %d/%d" % (sum(L.SONUC), len(L.SONUC)))
