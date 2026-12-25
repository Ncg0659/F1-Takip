"""Çoklu seri veri testi - 1. adım: toplama. Yalnız Wikipedia (CC BY-SA 4.0) okur; üretim koduna dokunmaz.
Çıktı: sonuc/ham.json.gz (tablo ızgaraları; güncel + örnek hafta sonlarının geçmiş sürümleri)."""
import gzip, json, os, re, time, datetime, urllib.parse, urllib.request
from bs4 import BeautifulSoup

API = "https://en.wikipedia.org/w/api.php"
UA = {"User-Agent": "RaceUnfolded-veri-testi/1.0 (https://github.com/Ncg0659/F1-Takip)"}
SERILER = {
    "f2": {"sayfa": "2026 Formula 2 Championship",
           "ornek": {4: "2026-06-07", 7: "2026-07-05", 10: "2026-09-06"}},
    "f3": {"sayfa": "2026 FIA Formula 3 Championship",
           "ornek": {2: "2026-06-07", 5: "2026-07-05", 8: "2026-09-06"}},
    "f1a": {"sayfa": "2026 F1 Academy season",
            "ornek": {2: "2026-05-24", 3: "2026-07-05", 4: "2026-08-23"}},
    "f4it": {"sayfa": "2026 Italian F4 Championship",
             "ornek": {2: "2026-05-24", 3: "2026-06-21", 4: "2026-07-26"}},
    "fe": {"sayfa": "2025–26 Formula E World Championship",
           "ornek": {"monaco": "2026-05-17", "shanghai": "2026-07-05", "london": "2026-08-16"}},
}
# Tur sayfaları (sıralama sonuçları için aday başlıklar; olmayan başlık "yok" diye kaydedilir)
TUR_SAYFALARI = {
    "f2": ["2026 Monte Carlo Formula 2 round", "2026 Silverstone Formula 2 round", "2026 Monza Formula 2 round"],
    "f3": ["2026 Monte Carlo Formula 3 round", "2026 Silverstone Formula 3 round", "2026 Monza Formula 3 round"],
    "f1a": ["2026 Montreal F1 Academy round", "2026 Silverstone F1 Academy round", "2026 Zandvoort F1 Academy round"],
    "f4it": [],
    "fe": ["2026 Monaco ePrix", "2026 Shanghai ePrix", "2026 London ePrix"],
}

def api(**p):
    p.update(format="json", formatversion="2", maxlag="5")
    url = API + "?" + urllib.parse.urlencode(p)
    for deneme in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                j = json.load(r)
            if j.get("error", {}).get("code") == "maxlag":
                time.sleep(10); continue
            time.sleep(1.5)
            return j
        except Exception as e:
            print("yeniden deneme", deneme, e); time.sleep(10 * (deneme + 1))
    return {"error": {"code": "erisim"}}

def tablolar(html):
    soup = BeautifulSoup(html, "html.parser")
    for x in soup.select("style, .mw-ref, sup.reference, .reference, .navbox"):
        x.decompose()
    cikti, baslik = [], ""
    for el in soup.find_all(["h2", "h3", "h4", "table"]):
        if el.name != "table":
            baslik = el.get_text(" ", strip=True).replace("[ edit ]", "").strip(); continue
        if "wikitable" not in (el.get("class") or []):
            continue
        izgara = {}
        trs = [tr for tr in el.find_all("tr") if tr.find_parent("table") is el]
        for r, tr in enumerate(trs):
            c = 0
            for td in tr.find_all(["td", "th"], recursive=False):
                while (r, c) in izgara: c += 1
                rs = int(re.sub(r"\D", "", td.get("rowspan", "1")) or 1)
                cs = int(re.sub(r"\D", "", td.get("colspan", "1")) or 1)
                ust = " ".join(s.get_text(" ", strip=True) for s in td.find_all("sup"))
                kopya = BeautifulSoup(str(td), "html.parser")
                for s in kopya.select("sup, .flagicon"): s.decompose()
                h = {"t": re.sub(r"\s+", " ", kopya.get_text(" ", strip=True)), "s": ust, "b": td.name == "th",
                     "i": f"{r}:{c}"}
                for i in range(rs):
                    for j in range(cs): izgara[(r + i, c + j)] = h
                c += cs
        if not izgara: continue
        satir = max(k[0] for k in izgara) + 1
        cikti.append({"baslik": baslik, "g": [[izgara[k] for k in sorted(izgara) if k[0] == r] for r in range(satir)]})
    return cikti

def guncel(baslik):
    j = api(action="parse", page=baslik, prop="text|revid", redirects="1")
    if "parse" not in j: return {"baslik": baslik, "yok": j.get("error", {}).get("code")}
    return {"baslik": baslik, "revid": j["parse"]["revid"], "tablolar": tablolar(j["parse"]["text"])}

def surum(baslik, an):
    j = api(action="query", prop="revisions", titles=baslik, rvlimit="1", rvstart=an, rvdir="older",
            rvprop="ids|timestamp", redirects="1")
    try: rv = j["query"]["pages"][0]["revisions"][0]
    except Exception: return {"an": an, "yok": True}
    p = api(action="parse", oldid=str(rv["revid"]), prop="text")
    if "parse" not in p: return {"an": an, "yok": True}
    return {"an": an, "revid": rv["revid"], "zaman": rv["timestamp"], "tablolar": tablolar(p["parse"]["text"])}

cikti = {"cekildi": datetime.datetime.now(datetime.timezone.utc).isoformat(), "seri": {}}
for kod, s in SERILER.items():
    print("==", kod, flush=True)
    kayit = {"guncel": guncel(s["sayfa"]), "gecmis": {}, "tur_sayfalari": [guncel(b) for b in TUR_SAYFALARI[kod]]}
    for anahtar, gun in s["ornek"].items():
        g = datetime.date.fromisoformat(gun)
        kayit["gecmis"][str(anahtar)] = {
            ad: surum(s["sayfa"], (g + datetime.timedelta(days=d)).isoformat() + "T23:59:00Z")
            for ad, d in (("g1", 1), ("g14", 14))}
    cikti["seri"][kod] = kayit
os.makedirs(os.path.join(os.path.dirname(__file__), "sonuc"), exist_ok=True)
with gzip.open(os.path.join(os.path.dirname(__file__), "sonuc", "ham.json.gz"), "wt", encoding="utf-8") as f:
    json.dump(cikti, f, ensure_ascii=False, separators=(",", ":"))
print("bitti")
