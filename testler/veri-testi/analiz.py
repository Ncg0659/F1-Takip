"""Çoklu seri veri testi - 2. adım: analiz (ağ kullanmaz). sonuc/ham.json.gz -> sonuc/ozet.json"""
import gzip, json, os, re, collections
B = os.path.dirname(os.path.abspath(__file__))
D = json.load(gzip.open(os.path.join(B, "sonuc", "ham.json.gz")))
ANA = [25,18,15,12,10,8,6,4,2,1]
KURAL = {
  "f2":   {"SR":[10,8,6,5,4,3,2,1], "FR":ANA, "FR1":ANA, "FR2":ANA, "pole":2, "fl":1},
  "f3":   {"SR":[10,9,8,7,6,5,4,3,2,1], "FR":ANA, "FR1":ANA, "FR2":ANA, "pole":2, "fl":1},
  "f1a":  {"RG":[10,8,6,5,4,3,2,1], "OR":ANA, "FR":ANA, "pole":2, "fl":1},
  "f4it": {"*":[30,26,22,20,18,16,14,12,10,9,8,6,4,2,1], "pole":0, "fl":0, "eniyi":16},
  "fe":   {"*":ANA, "pole":3, "fl":1},
}
def matris(tablolar, tip):
    for t in tablolar:
        g = t["g"]
        if len(g) < 5: continue
        h = [c["t"] for c in g[0]]
        if len(h) < 6 or not h[0].startswith("Pos") or not h[1].startswith(tip) or h[-1] not in ("Points","Pts"): continue
        ikili = g[1][0]["t"].startswith("Pos")
        ilk = 3 if len(g[0]) > 2 and h[2] == "No." else 2
        kodlar = h[ilk:-1]; yaris = [c["t"] for c in g[1]][ilk:-1] if ikili else ["*"]*len(kodlar)
        gruplar, onceki = [], None
        for i, c in enumerate(g[0][ilk:-1]):
            if c["i"] != onceki: gruplar.append({"kod": c["t"], "sutun": []}); onceki = c["i"]
            gruplar[-1]["sutun"].append(i)
        satirlar = []
        for r in g[2 if ikili else 1:]:
            if len(r) != len(g[0]) or not re.match(r"^(\d+|—|-)$", r[0]["t"]): continue
            top = re.match(r"^-?\d+", r[-1]["t"])
            satirlar.append({"sira": r[0]["t"], "ad": re.sub(r"[†‡*]", "", r[1]["t"]).strip(),
                             "h": [(c["t"].strip(), c["s"]) for c in r[ilk:-1]], "puan": int(top.group()) if top else None})
        return {"kodlar": kodlar, "yaris": yaris, "gruplar": gruplar, "satirlar": satirlar}
    return None
def konum(t):
    m = re.match(r"^\(?(\d+)", t); return int(m.group(1)) if m else None
def puan(k, tur, t, s, ek=None):
    tablo = k.get(tur) or k.get("*"); p = konum(t); v = 0
    if p and p <= len(tablo): v += tablo[p-1]
    pole = "P" in s.split(); fl = "F" in s.split()
    if ek is not None: pole, fl = ek
    if pole: v += k["pole"]
    if fl and p and p <= 10: v += k["fl"]
    return v
def fe_ek(tablolar):
    for t in tablolar:
        h = [c["t"] for c in t["g"][0]]
        if h[:4] == ["Round","E-Prix","Pole position","Fastest lap"]:
            return [(r[2]["t"], r[3]["t"], r[4]["t"]) for r in t["g"][1:] if r[0]["t"].isdigit()]
    return []
def kazananlar(tablolar):
    for t in tablolar:
        h = [c["t"] for c in t["g"][0]]
        if "Winning driver" in h:
            i = h.index("Winning driver")
            return [r[i]["t"] for r in t["g"][1:] if len(r) == len(h) and r[0]["t"].isdigit()]
    return []
# Veriden çıkarılan istisnalar (yazılı puanla fark bunlarla kapanıyor; resmî kaynaktan ayrıca doğrulanmadı)
ISTISNA = {("f3","ALB","SR"): [5,4,3,2,1], ("f2","YAS","FR"): [19,14,12,10,8,6,4,3,2,1]}
def hesapla(kod, tablolar, m, takim=False, istisna=True):
    k = KURAL[kod]; ek = fe_ek(tablolar) if kod == "fe" else []
    toplam = collections.defaultdict(list); yazili = {}
    for r in m["satirlar"]:
        yazili[r["ad"]] = r["puan"]
        for i, (t, s) in enumerate(r["h"]):
            e = None
            if kod == "fe":
                pole, fl = (ek[i][0], ek[i][1]) if i < len(ek) else ("", "")
                if not takim: e = (r["ad"] == pole, r["ad"] == fl)
                else: e = (False, False)   # takım matrisinde pilot adı yok; pole/en hızlı tur eklenemez
            tur, kk, kodu = m["yaris"][i], k, m["kodlar"][i]
            if istisna and (kod, kodu, tur) in ISTISNA: kk = dict(k, **{tur: ISTISNA[(kod, kodu, tur)]})
            if istisna and kod == "f1a" and tur == "OR": kk = dict(kk, pole=0)
            toplam[r["ad"]].append(puan(kk, tur, t, s, e))
    sonuc = {}
    for ad, v in toplam.items():
        if k.get("eniyi") and not takim: v = sorted(v, reverse=True)[:k["eniyi"]]
        sonuc[ad] = sum(v)
    fark = [{"ad": a, "hesap": sonuc[a], "yazili": yazili[a]} for a in sonuc if sonuc[a] != yazili[a]]
    return {"adet": len(sonuc), "tutan": len(sonuc) - len(fark), "fark": fark}

def sade(a): return re.sub(r"[†‡*]", "", a).strip()
def haftasonu(t, m):
    venue = {"Monte Carlo":"MON","Silverstone":"SIL","Monza":"MNZ","Monaco":"MCO","Shanghai":"SHA","London":"LDN"}
    ad = t["baslik"]; kodu = [v for k, v in venue.items() if k in ad][0]
    tb = t["tablolar"]; h = lambda x: [c["t"] for c in x["g"][0]]
    if "Entries" in [x["baslik"] for x in tb]: return {"sayfa": ad, "tur_sayfasi_yok": True}
    benzersiz = []; [benzersiz.append(x) for x in tb if x["g"] not in [y["g"] for y in benzersiz]]
    sir = [x for x in benzersiz if h(x)[:1] == ["Pos."] and "Driver" in h(x) and ("Grid SR" in h(x) or "QF" in h(x))]
    yarislar = [x for x in benzersiz if "Laps" in h(x) and "Driver" in h(x)]
    out = {"sayfa": ad, "siralama_tablosu": len(sir), "siralama_satir": sum(sum(1 for r in x["g"][1:] if r[0]["t"].isdigit()) for x in sir), "yaris_tablosu": len(yarislar)}
    g = [g for g in m["gruplar"] if g["kod"] == kodu][0]; sutunlar = list(g["sutun"])
    ayni = toplam = 0; uyusmayan = []
    for n, x in enumerate(yarislar[:len(sutunlar)]):
        i = sutunlar[n]; matr = {r["ad"]: r["h"][i][0] for r in m["satirlar"]}
        ix = h(x).index("Driver")
        for r in x["g"][1:]:
            if len(r) != len(x["g"][0]): continue
            p = sade(r[ix]["t"]); s0 = konum(r[0]["t"])
            if p in matr and s0:
                toplam += 1
                if konum(matr[p]) == s0: ayni += 1
                else: uyusmayan.append([p, s0, matr[p]])
    out["yaris_siniflamasi"] = f"{ayni}/{toplam}"; out["uyusmayan"] = uyusmayan[:6]
    # turdan sonraki puan durumu = sezon matrisinden o tura kadar toplanan puan
    for x in benzersiz:
        if x["baslik"].startswith("Standings") and h(x)[-2:] == ["Driver","Points"]:
            yazili = {sade(r[2]["t"]): int(r[3]["t"]) for r in x["g"][1:] if len(r) == 4 and r[3]["t"].isdigit()}
            out["tur_sonu_puan_durumu_ilk5"] = yazili
    return out

cikti = {"cekildi": D["cekildi"], "seri": {}}
oku = json.load(open(os.path.join(B, "sonuc", "mevcut_okuyucu.json")))
for kod, s in D["seri"].items():
    T = s["guncel"]["tablolar"]
    m = matris(T, "Driver"); tm = matris(T, "Team")
    o = {"revid": s["guncel"]["revid"]}
    o["yaris_sayisi"] = len(m["kodlar"]); o["tur_gruplari"] = [g["kod"] for g in m["gruplar"]]
    o["pilot_puan_istisnasiz"] = hesapla(kod, T, m, istisna=False)["tutan"]
    o["pilot_puan"] = hesapla(kod, T, m); o["takim_puan"] = hesapla(kod, T, tm, takim=True)
    # sınıflandırma bütünlüğü: her yarışta 1..N arasında eksik sıra var mı
    bos_yaris, delik, cift, dolu, hucre = [], 0, 0, 0, 0
    for i in range(len(m["kodlar"])):
        p = [konum(r["h"][i][0]) for r in m["satirlar"]]
        p = [x for x in p if x]
        if not p: bos_yaris.append(f"{m['kodlar'][i]} {m['yaris'][i]}"); continue
        delik += len(set(range(1, max(p)+1)) - set(p)); cift += len(p) - len(set(p))
        hucre += len(m["satirlar"]); dolu += sum(1 for r in m["satirlar"] if r["h"][i][0])
    o["sinif"] = {"sonucsuz_yaris": bos_yaris, "eksik_sira": delik, "cift_sira": cift, "bos_hucre_orani": round(1 - dolu / hucre, 3)}
    # takvimdeki kazanan = puan matrisindeki 1.
    w = kazananlar(T)
    birinci = []
    for i in range(len(m["kodlar"])):
        a = [r["ad"] for r in m["satirlar"] if konum(r["h"][i][0]) == 1]
        birinci.append(a[0] if a else None)
    o["kazanan"] = {"adet": len(w), "tutan": sum(1 for a, b in zip(w, birinci) if a == b),
                    "fark": [(i+1, a, b) for i, (a, b) in enumerate(zip(w, birinci)) if a != b]}
    # geçmiş sürümler
    o["gecmis"] = {}
    for anahtar, v in s["gecmis"].items():
        if anahtar.isdigit(): gi = int(anahtar) - 1
        else:
            venue = {"monaco": "MCO", "shanghai": "SHA", "london": "LDN"}[anahtar]
            gi = [g["kod"] for g in m["gruplar"]].index(venue)
        grup = m["gruplar"][gi]; kayit = {"kod": grup["kod"]}
        simdi = {r["ad"]: [r["h"][i][0] for i in grup["sutun"]] for r in m["satirlar"]}
        for ad in ("g1", "g14"):
            x = v[ad]
            mm = matris(x.get("tablolar", []), "Driver")
            if not mm or gi >= len(mm["gruplar"]): kayit[ad] = {"matris_yok": True}; continue
            gg = mm["gruplar"][gi]
            eski = {r["ad"]: [r["h"][i][0] for i in gg["sutun"]] for r in mm["satirlar"]}
            beklenen = bos = degisen = 0; ornek = []
            for p, h in simdi.items():
                for j, yeni in enumerate(h):
                    if not yeni: continue
                    beklenen += 1
                    e = eski.get(p, [""]*len(h)); e = e[j] if j < len(e) else ""
                    if not e: bos += 1
                    elif e != yeni:
                        degisen += 1; ornek.append([p, e, yeni])
            kayit[ad] = {"zaman": x["zaman"], "kod": gg["kod"], "beklenen": beklenen, "bos": bos, "degisen": degisen, "ornek": ornek[:6]}
        o["gecmis"][anahtar] = kayit
    # sitedeki okuyucu ile karşılaştır
    y = oku.get(kod) or {}
    benim = {r["ad"]: r["puan"] for r in m["satirlar"]}
    l = y.get("pilotlar") or []
    o["mevcut_okuyucu"] = {"pilot": len(l), "ayni": sum(1 for p in l if benim.get(p["ad"]) == p["puan"]), "matriste": len(benim)}
    # tur sayfaları: sıralama / yarış tabloları
    o["tur_sayfalari"] = []
    for t in s["tur_sayfalari"]:
        tb = t.get("tablolar", [])
        q = [x for x in tb if x["baslik"].startswith("Qualifying") and x["g"][0][0]["t"].startswith("Pos")]
        o["tur_sayfalari"].append({"baslik": t["baslik"], "siralama_tablosu": [len(x["g"]) for x in q], "tablo": len(tb), "yok": t.get("yok")})
    o["haftasonlari"] = [haftasonu(t, m) for t in s["tur_sayfalari"] if t.get("tablolar")]
    cikti["seri"][kod] = o
json.dump(cikti, open(os.path.join(B, "sonuc", "ozet.json"), "w"), ensure_ascii=False, indent=1)
for k, o in cikti["seri"].items():
    print("=====", k)
    for a, v in o.items():
        if a == "gecmis":
            for x, y in v.items(): print("  gecmis", x, json.dumps(y, ensure_ascii=False))
        else: print(" ", a, json.dumps(v, ensure_ascii=False)[:600])
