# Race Unfolded — TR/EN E2: YARIŞ HAFTASI (Program · Sprint · Canlı) İngilizce görünüm (yalnız ?nav=v4).
#   N : normal hafta sonu (Katar 2026, tur 22) — EN Program: Türkçe metin/erişilebilirlik metni kalmaz, seans adları, tarih en-GB, saat TSİ/TRT etiketi
#   S : sprint hafta sonu (Singapur, tur 17) — EN Program + Sprint sekmesi
#   C : canlı yarış (Katar yarışı sürüyor, Race Feed örneği) — EN Canlı: etiketler İngilizce, gönderi metni ÖZGÜN hâliyle, ticker
#   B : veri yok (Jolpica erişilemiyor) — EN hata/boş mesajları
#   D : dil değişimi açık sekmeyi korur (Sprint/Canlı), tercih cihazda kalır, TR varsayılan; TR görünüm Türkçe kalır; v3 hep Türkçe
#   Ölçüm: görünür metin + aria-label/title/placeholder/alt; özel adlar (pilot, pist, şehir, "Türkiye") istisna. 390 ve 1100 px.
import sys, re, json, datetime, os
import urllib.parse as up
sys.path.insert(0, '.')
from ya_lib import *
import a2_test_lib as L
kontrol = L.kontrol

OUT = "/tmp/f1-ekran/e2/"
os.makedirs(OUT, exist_ok=True)
URL = "file:///home/claude/f1-takip/index.html"
KATAR_HS = "2026-11-28T10:00:00Z"
KATAR_R = "2026-11-29T16:30:00Z"
SINGAPUR = "2026-10-08T21:00:00Z"
def ev(id, ts, cat, tr, orj): return {"id": id, "timestamp": ts, "category": cat, "priority": "high", "textTr": tr, "originalText": orj, "sourceUrl": "https://x", "sourceName": "Chris Medland", "sourceLevel": "B", "status": "confirmed", "drivers": []}
LV22 = [ev("k0", "2026-11-29T16:02:00Z", "RESTART", "Yarış başladı.", "Lights out in Lusail. The race has started."),
        ev("k1", "2026-11-29T16:20:00Z", "INCIDENT", "Pist kenarında enkaz var; sarı bayrak.", "Debris at Turn 6, yellow flag in sector two.")]

def om_yanit(u):
    q = dict(up.parse_qsl(up.urlparse(u).query))
    if "start_date" not in q:
        return {"current": {"time": "2026-11-28T18:00", "temperature_2m": 24, "precipitation": 0, "weather_code": 1, "wind_speed_10m": 14, "cloud_cover": 20}, "hourly": {"time": ["2026-11-28T18:00"], "precipitation_probability": [10]}}
    a = datetime.date.fromisoformat(q["start_date"]); b = datetime.date.fromisoformat(q["end_date"])
    H = {k: [] for k in ("time", "temperature_2m", "relative_humidity_2m", "precipitation_probability", "weather_code", "wind_speed_10m", "wind_direction_10m", "is_day")}
    d, i = a, 0
    while d <= b:
        for s in range(24):
            H["time"].append("%sT%02d:00" % (d.isoformat(), s)); H["temperature_2m"].append(22 + (i % 5)); H["relative_humidity_2m"].append(55)
            H["precipitation_probability"].append(20 if i % 7 else 60); H["weather_code"].append(61 if i % 11 == 0 else 2); H["wind_speed_10m"].append(12)
            H["wind_direction_10m"].append(90); H["is_day"].append(1 if 6 <= s <= 18 else 0); i += 1
        d += datetime.timedelta(days=1)
    return {"hourly": H}
def om_rota(r): r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps(om_yanit(r.request.url)))
BOS = '{"MRData":{"RaceTable":{"Races":[]}}}'

def ac(p, saat, w=1100, tema="koyu", feed=None, tur=22, dil="en", nav="v4", engelle=()):
    pg, errs, c, b = yeni(p, saat, w=w, tema=tema, engelle=engelle)
    pg.route(re.compile(r"api\.open-meteo\.com"), om_rota)
    pg.route(re.compile(r"api\.jolpi\.ca/ergast/f1/2026/(17|22)/(qualifying|sprint|results)"), lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=BOS))
    ilerle(pg, 4)
    if feed: pg.evaluate("""([o,t])=>localStorage.setItem('f1-feed-v1-2026-'+t, JSON.stringify({olaylar:o,gorulen:{},enYeniPost:null,motorSurum:RaceFeed.MOTOR_SURUM}))""", [feed, tur])
    pg.evaluate("([t,d])=>{localStorage.setItem('f1-tema',t); if(d) localStorage.setItem('ru-dil',d); else localStorage.removeItem('ru-dil');}", [tema, dil])
    pg.goto(URL + "?nav=" + nav); ilerle(pg, 12)
    return pg, errs, c, b

# Türkçe kalıntı ölçümü: Türkçe harf içeren kelimeler + sık Türkçe kelimeler (harfsiz). Özel adlar istisna.
ISTISNA = {"Türkiye", "Hülkenberg", "Pérez", "Räikkönen", "Gütschmid", "Grünwald", "Nürburgring", "Österreich", "Düsseldorf", "Pérez's", "TSİ"}
TRK = ["yarış", "seans", "sonuç", "pilot", "takım", "tahmin", "hafta", "sıralama", "antrenman", "bayrak", "yükleniyor", "göster", "gizle", "daralt",
       "kaynak", "henüz", "bilgi", "detay", "saat", "pist ", "tur ", "yenile", "canlı", "notlar", "veri yok", "güncel"]
KALINTI_JS = r"""([kokler, ist, trk]) => {
  const out = [], tr = /[çğıöşüÇĞİÖŞÜ]/;
  const bak = (metin, nerede) => {
    if (!metin) return;
    const kel = metin.split(/[\s·,.;:()\[\]"“”'’!?/—–-]+/).filter(Boolean);
    const kotu = kel.filter(k => tr.test(k) && !ist.includes(k) && !ist.includes(k.replace(/[^\wçğıöşüÇĞİÖŞÜéäö]/g, "")));
    const kucuk = " " + metin.toLocaleLowerCase("tr") + " ";
    const sozcuk = trk.filter(w => new RegExp("(^|[^a-zçğıöşü])" + w.trim() + "($|[^a-zçğıöşü])").test(kucuk));
    if (kotu.length || sozcuk.length) out.push(nerede + ": " + metin.trim().slice(0, 140) + "  ⟵ " + kotu.concat(sozcuk).slice(0, 4).join(", "));
  };
  for (const k of kokler) {
    const r = document.querySelector(k); if (!r || !r.checkVisibility()) continue;
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) {
      const el = n.parentElement; if (!el || !el.checkVisibility() || el.closest("[data-ozgun],script,style")) continue;
      if (n.textContent.trim()) bak(n.textContent, k);
    }
    r.querySelectorAll("[aria-label],[title],[placeholder],[alt]").forEach(el => {
      if (el.closest("[data-ozgun]")) return;
      ["aria-label", "title", "placeholder", "alt"].forEach(a => { const v = el.getAttribute(a); if (v && (el.checkVisibility() || a !== "title")) bak(v, k + " @" + a); });
    });
  }
  return [...new Set(out)];
}"""
def kalinti(pg, kokler): return pg.evaluate(KALINTI_JS, [kokler, sorted(ISTISNA), TRK])
def sekme(pg): return pg.evaluate("[...document.querySelectorAll('[id^=sekme-]')].filter(e=>!e.hidden).map(e=>e.id.slice(6))")
def tasma(pg): return pg.evaluate("document.documentElement.scrollWidth-innerWidth")
def foto(pg, ad): pg.screenshot(path=OUT + ad + ".png", full_page=True)
PROG = ["#sekme-hafta", "#sekme-hafta-v4", "#a43-bilmen", "#ctx-v4"]
SPR = ["#sekme-sprint", "#ctx-v4"]
CANLI = ["#sekme-gun", "#ctx-v4", "#a45-ticker"]
YAZ = os.environ.get("E2_YAZ") == "1"
def kalintiKontrol(ad, l):
    if YAZ:
        for x in l: print("   ·", x)
    kontrol(ad + " (Türkçe kalıntı 0)", not l, l[:6])

with sync_playwright() as p:
    # ===== N) normal hafta sonu, EN =====
    for w in (390, 1100):
        pg, errs, c, b = ac(p, KATAR_HS, w=w)
        pg.evaluate("sekmeAc('hafta')"); ilerle(pg, 12)
        kontrol("N1 %d EN: html lang en, Program bölümü lang en" % w, pg.evaluate("document.documentElement.lang==='en' && document.getElementById('sekme-hafta').lang==='en'"))
        kalintiKontrol("N2 %d EN Program" % w, kalinti(pg, PROG))
        t = pg.evaluate("document.getElementById('sekme-hafta').innerText")
        kontrol("N3 %d EN seans adları İngilizce (Practice 1 · Qualifying · Race)" % w, all(x.upper() in t.upper() for x in ("Practice 1", "Qualifying", "Race")), t[:300])
        kontrol("N4 %d EN tarih en-GB (SAT/SUN + NOV) ve saat dilimi etiketi TRT" % w, bool(re.search(r"\b\d{1,2} NOV · (SAT|SUN|FRI)\b", t)) and "TRT" in t, t[:400])
        hv = pg.evaluate("(document.getElementById('hv4-program')||{}).innerText||''")
        kontrol("N4b %d EN hava kartı tarihi 'SAT 28 NOV' sırasında" % w, bool(re.search(r"\b(SAT|SUN|FRI) \d{1,2} NOV\b", hv)) and not re.search(r"\b\d{1,2} NOV (SAT|SUN|FRI)\b", hv), hv[:200])
        kontrol("N5 %d taşma yok" % w, tasma(pg) <= 0, tasma(pg))
        kontrol("N6 %d JS hatası yok" % w, not errs, errs[:3])
        foto(pg, "N-program-%d-en" % w); b.close()

    # ===== S) sprint hafta sonu, EN =====
    for w in (390, 1100):
        pg, errs, c, b = ac(p, SINGAPUR, w=w, tur=17)
        pg.evaluate("sekmeAc('hafta')"); ilerle(pg, 12)
        kalintiKontrol("S1 %d EN Program (sprint haftası)" % w, kalinti(pg, PROG))
        t = pg.evaluate("document.getElementById('sekme-hafta').innerText")
        kontrol("S2 %d EN sprint seansları (SPRINT QUALIFYING · SPRINT)" % w, "SPRINT QUALIFYING" in t.upper(), t[:300])
        foto(pg, "S-program-%d-en" % w)
        pg.evaluate("sekmeAc('sprint')"); ilerle(pg, 10)
        kontrol("S3 %d Sprint sekmesi açık" % w, "sprint" in sekme(pg), sekme(pg))
        kalintiKontrol("S4 %d EN Sprint" % w, kalinti(pg, SPR))
        kontrol("S5 %d taşma yok, hata yok" % w, tasma(pg) <= 0 and not errs, (tasma(pg), errs[:3]))
        foto(pg, "S-sprint-%d-en" % w); b.close()

    # ===== C) canlı yarış + Race Feed, EN =====
    for w in (390, 1100):
        pg, errs, c, b = ac(p, KATAR_R, w=w, feed=LV22)
        pg.evaluate("sekmeAc('gun')"); ilerle(pg, 12)
        kontrol("C1 %d Canlı sekmesi açık, lang en" % w, "gun" in sekme(pg) and pg.evaluate("document.getElementById('sekme-gun').lang==='en'"), sekme(pg))
        kalintiKontrol("C2 %d EN Canlı" % w, kalinti(pg, CANLI))
        t = pg.evaluate("document.getElementById('sekme-gun').innerText")
        kontrol("C3 %d Race Feed gönderi metni ÖZGÜN (İngilizce kaynak), Türkçe çeviri gösterilmez" % w, "Debris at Turn 6" in t and "enkaz" not in t and "Yarış başladı" not in t, t[:500])
        kontrol("C4 %d taşma yok, hata yok" % w, tasma(pg) <= 0 and not errs, (tasma(pg), errs[:3]))
        foto(pg, "C-canli-%d-en" % w)
        pg.evaluate("sekmeAc('hafta')"); ilerle(pg, 8)
        kalintiKontrol("C5 %d EN Program (yarış sürerken)" % w, kalinti(pg, PROG))
        # dil değişimi ağ isteği başlatmaz (Program ve Canlı, yarış sürerken): saat ilerletilmeden yalnız dil değiştirilir
        istek = []
        pg.on("request", lambda r: istek.append(r.url) if r.url.startswith("http") and r.resource_type in ("fetch", "xhr", "script", "document", "websocket", "eventsource") else None)   # veri/API istekleri (bayrak görseli tarayıcı önbelleğinden gelir)
        for ek in ("hafta", "gun"):
            pg.evaluate("sekmeAc('%s')" % ek); pg.wait_for_timeout(300); istek.clear()
            for d in ("tr", "en", "tr", "en"): pg.select_option("#ru-dil-sec", d); pg.wait_for_timeout(250)
            kontrol("C6 %d dil değişimi (%s) yeni veri/API isteği yok" % (w, ek), not istek, istek[:5])
        foto(pg, "C-program-%d-en" % w); b.close()

    # ===== B) veri yok, EN =====
    pg, errs, c, b = ac(p, KATAR_HS, w=390, engelle=("api.jolpi.ca", "api.openf1.org", "open-meteo", "bsky"))
    pg.evaluate("sekmeAc('hafta')"); ilerle(pg, 14)
    kalintiKontrol("B1 EN Program, veri yok", kalinti(pg, PROG))
    foto(pg, "B-program-390-en")
    pg.evaluate("sekmeAc('gun')"); ilerle(pg, 12)
    kalintiKontrol("B2 EN Canlı, veri yok", kalinti(pg, CANLI))
    foto(pg, "B-canli-390-en"); b.close()

    # ===== D) dil değişimi =====
    pg, errs, c, b = ac(p, SINGAPUR, w=390, tur=17, dil=None)
    kontrol("D1 varsayılan Türkçe (kayıt yok → tr)", pg.evaluate("RUDil.dil()==='tr' && document.documentElement.lang==='tr'"))
    pg.evaluate("sekmeAc('sprint')"); ilerle(pg, 10)
    tr_t = pg.evaluate("document.getElementById('sekme-sprint').innerText")
    pg.select_option("#ru-dil-sec", "en"); ilerle(pg, 4)
    en_t = pg.evaluate("document.getElementById('sekme-sprint').innerText")
    kontrol("D2 TR→EN: Sprint sekmesi açık kaldı, içerik İngilizceye döndü", "sprint" in sekme(pg) and en_t != tr_t and "Sıralaması" in tr_t and "Qualifying" in en_t, (sekme(pg), en_t[:200]))
    kontrol("D3 tercih cihazda: ru-dil=en", pg.evaluate("localStorage.getItem('ru-dil')") == "en")
    pg.evaluate("sekmeAc('gun')"); ilerle(pg, 8); pg.select_option("#ru-dil-sec", "tr"); ilerle(pg, 4)
    kontrol("D4 EN→TR: Canlı sekmesi açık kaldı, Türkçe", "gun" in sekme(pg) and pg.evaluate("document.getElementById('sekme-gun').lang==='tr'"), sekme(pg))
    pg.reload(); ilerle(pg, 10)
    kontrol("D5 yeniden açılışta tercih korunur (tr)", pg.evaluate("RUDil.dil()") == "tr")
    kontrol("D6 hata yok", not errs, errs[:3]); b.close()
    # TR görünüm: Türkçe metinler yerinde
    pg, errs, c, b = ac(p, KATAR_HS, w=390, dil="tr")
    pg.evaluate("sekmeAc('hafta')"); ilerle(pg, 12)
    t = pg.evaluate("document.getElementById('sekme-hafta').innerText")
    kontrol("D7 TR Program Türkçe (ANTRENMAN 1, SIRALAMA, YARIŞ, TSİ)", all(x in t for x in ("ANTRENMAN 1", "SIRALAMA", "YARIŞ", "TSİ")), t[:300])
    foto(pg, "D-program-390-tr"); b.close()
    # v3 her zaman Türkçe (kayıtlı tercih en olsa da)
    pg, errs, c, b = ac(p, KATAR_HS, w=1100, nav="v3")
    pg.evaluate("sekmeAc('hafta')"); ilerle(pg, 12)
    kontrol("D8 v3: kayıt en olsa da Türkçe (lang tr, Antrenman 1)", pg.evaluate("RUDil.dil()") == "tr" and "Antrenman 1".upper() in pg.evaluate("document.getElementById('sekme-hafta').innerText").upper())
    b.close()

print("TOPLAM %d/%d" % (sum(L.SONUC), len(L.SONUC)))
sys.exit(0 if all(L.SONUC) else 1)
