# Sezon Sonu Özeti — F1DB → veri/sezon/<yıl>.json üretici (Faz 1). Depoda; Pages'te yayınlanmaz.
# Kaynak: F1DB (CC BY 4.0) https://github.com/f1db/f1db — atıf + değişiklik notu NOTICE-sezon-veri.txt'de.
#   git clone --depth 1 https://github.com/f1db/f1db /tmp/f1db
#   python3 testler/araclar/sezon_ozeti_uret.py /tmp/f1db 2025 2026          → veri/sezon/2025.js, 2026.js
#   Biçim: (window.F1Sezon = window.F1Sezon || {})[yıl] = {...};  — betik olarak yüklenir (file:// ve çevrimdışı çalışır; veri-sampiyonlar.js gibi)
#   python3 testler/araclar/sezon_ozeti_uret.py /tmp/f1db 1950-2026 --cikti /tmp/sezon   (bütün sezonlar, deneme)
# İlkeler: puan formülle hesaplanmaz (F1DB sonuç başına puan + resmî tur tur puan durumu); veri uydurulmaz (eksik = null);
# kapsam bayrakları ölçümle (testler/araclar/sezon_kapsam_denetimi.py ile aynı eşikler). Kendi kendini denetler: son tur puanı = sezon puanı.
import sys, os, glob, json, re, subprocess, datetime, unicodedata
import yaml
L = getattr(yaml, "CSafeLoader", yaml.SafeLoader)
KOK = sys.argv[1]
ARG = [a for a in sys.argv[2:] if not a.startswith("--")]
CIKTI = sys.argv[sys.argv.index("--cikti") + 1] if "--cikti" in sys.argv else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "veri", "sezon")
if "--cikti" in sys.argv: ARG = [a for a in ARG if a != CIKTI]
D = os.path.join(KOK, "src", "data")

def Y(p):
    if not os.path.exists(p): return None
    with open(p, encoding="utf-8") as f: return yaml.load(f, Loader=L)

# Jolpica kimlikleri (yalnız eşleme için; veri kullanılmaz). Kaynak: api.jolpi.ca/ergast/f1/{2025,2026}/drivers, 4 Aralık 2026'da okundu.
JOLPICA = {
 2025: "albon alonso antonelli paul_aron bearman dino_beganovic bortoleto luke_browning colapinto jak_crawford doohan felipe_drugovich alexander_dunne antonio_fuoco gasly hadjar hamilton ryo_hirakawa hulkenberg ayumu_iwasa lawson leclerc arthur_leclerc arvid_lindblad victor_martins norris patricio_o_ward ocon piastri russell sainz cian_shields stroll tsunoda max_verstappen frederik_vesti",
 2026: "paul_aron colton_herta albon alonso antonelli bearman dino_beganovic bortoleto bottas luke_browning rafael_camara colapinto jak_crawford leonardo_fornaroli gasly hadjar hamilton ryo_hirakawa hulkenberg ayumu_iwasa lawson leclerc arvid_lindblad gabriele_mini norris ocon piastri perez russell sainz freddie_slater stroll nikola_tsolov tsunoda vandoorne max_verstappen frederik_vesti",
}
def sade(s): return re.sub(r"[^a-z]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())
def jolpica_id(yil, pilot):
    l = JOLPICA.get(yil)
    if not l: return None
    ad, soy = sade(pilot.get("firstName")), sade(re.sub(r"\s+Jr\.?$", "", pilot.get("lastName") or ""))   # "Sainz Jr." → sainz
    aday = [j for j in l.split() if j.replace("_", "") in (soy, ad + soy)]
    tam = [j for j in aday if j.replace("_", "") == ad + soy]
    if len(tam) == 1: return tam[0]
    tek = [j for j in aday if "_" not in j]
    return tek[0] if len(tek) == 1 and len(aday) == 1 else (aday[0] if len(aday) == 1 else None)

# En yüksek alınabilir puan (kesinleşme sayacı). Yalnız "en iyi N sonuç" kuralının olmadığı dönemler (1991+); öncesi null → sayaç gösterilmez.
def kural(yil):
    if yil < 1991: return None
    gp = 10 if yil < 2010 else (25 if yil < 2019 else (26 if yil < 2025 else 25))   # 2019–2024 hızlı tur +1; 2025'te kaldırıldı
    sp = 3 if yil == 2021 else (8 if yil >= 2022 else 0)
    ozel = {"2014-19": 50} if yil == 2014 else {}                                    # 2014 Abu Dhabi çift puan (tur: 19)
    return {"gp": gp, "sprint": sp, "ozel": ozel}

def sayi(x):
    try:
        f = float(x); return int(f) if f.is_integer() else f
    except (TypeError, ValueError): return None
def poz(x):
    return x if isinstance(x, int) else None

_dr, _co, _gp = {}, {}, {}
def pilot(i):
    if i not in _dr: _dr[i] = Y(f"{D}/drivers/{i}.yml") or {}
    return _dr[i]
def takim(i):
    if i not in _co: _co[i] = Y(f"{D}/constructors/{i}.yml") or {}
    return _co[i]
def gp(i):
    if i not in _gp: _gp[i] = Y(f"{D}/grands-prix/{i}.yml") or {}
    return _gp[i]

def commit():
    try: return subprocess.check_output(["git", "-C", KOK, "log", "-1", "--format=%h|%cs"], text=True).strip().split("|")
    except Exception: return [None, None]

def sezon(yil):
    sd = f"{D}/seasons/{yil}"; yarislar, puanP, puanT, sonuc = [], [], [], []
    pil, tak = {}, {}
    n_grid = n_satir = n_zaman = 0; pit_tam = hizli_tam = gunun_tam = True; kisa = 0; sprint_say = 0
    for yd in sorted(glob.glob(sd + "/races/*")):
        r = Y(yd + "/race.yml"); g = gp(r["grandPrixId"]); f = set(os.listdir(yd))
        bitti = "race-results.yml" in f
        sp = bool(r.get("sprintRaceDate")) or "sprint-race-results.yml" in f
        yarislar.append({"t": r["round"], "ad": g.get("shortName") or g.get("name"), "tam": g.get("fullName"), "ulke": g.get("countryId"),
                         "tarih": str(r.get("date")), "sprint": sp, "bitti": bitti})
        if not bitti: continue
        if sp: sprint_say += 1
        rr = Y(yd + "/race-results.yml") or []
        if max((x.get("laps") or 0) for x in rr) <= 3: kisa += 1
        else:
            pit_tam &= "pit-stops.yml" in f; hizli_tam &= "fastest-laps.yml" in f; gunun_tam &= "driver-of-the-day-results.yml" in f
        satir = []
        for x in rr:
            pil.setdefault(x["driverId"], set()).add(x["constructorId"]); tak[x["constructorId"]] = 1
            n_satir += 1; n_grid += x.get("gridPosition") not in (None, ""); n_zaman += (x.get("time") not in (None, "") or x.get("gap") not in (None, ""))
            satir.append([x["driverId"], x["constructorId"], poz(x.get("gridPosition")), poz(x.get("position")),
                          None if isinstance(x.get("position"), int) else str(x.get("position")), sayi(x.get("points")) or 0])
        q = Y(yd + "/qualifying-results.yml") or []; sg = Y(yd + "/starting-grid-positions.yml") or []
        pole = next((x["driverId"] for x in sg if x.get("position") == 1), None) or next((x["driverId"] for x in q if x.get("position") == 1), None)
        fl = Y(yd + "/fastest-laps.yml") or []
        hz = next((x["driverId"] for x in fl if x.get("position") == 1), None)
        spr = Y(yd + "/sprint-race-results.yml")
        sps = [[x["driverId"], poz(x.get("position")), sayi(x.get("points")) or 0] for x in spr] if spr else None
        for x in (spr or []): pil.setdefault(x["driverId"], set()).add(x["constructorId"]); tak[x["constructorId"]] = 1
        sonuc.append({"t": r["round"], "p": satir, "pole": pole, "hizli": hz, "sp": sps})
        ds = Y(yd + "/driver-standings.yml") or []; cs = Y(yd + "/constructor-standings.yml") or []
        puanP.append([[x["driverId"], sayi(x.get("points")) or 0, poz(x.get("position"))] for x in ds])
        puanT.append([[x["constructorId"], sayi(x.get("points")) or 0, poz(x.get("position"))] for x in cs])
    son_p = {x["driverId"]: sayi(x.get("points")) for x in (Y(sd + "/driver-standings.yml") or [])}
    # öz denetim: son tur resmî puanı = sezon puanı
    if puanP:
        a = {i: p for i, p, _ in puanP[-1]}
        hata = [i for i, p in son_p.items() if abs((a.get(i) or 0) - (p or 0)) > 0.01]
        if hata: raise SystemExit(f"{yil}: son tur puanı sezon puanından farklı: {hata[:5]}")
    # puan sonuçlardan toplanabiliyor mu (en iyi N sonuç dönemleri hayır)
    top = {}
    for s in sonuc:
        for x in s["p"]: top[x[0]] = top.get(x[0], 0) + (x[5] or 0)
        for x in (s["sp"] or []): top[x[0]] = top.get(x[0], 0) + (x[2] or 0)
    puan_toplam = all(abs(top.get(i, 0) - (p or 0)) < 0.01 for i, p in son_p.items())
    n = len(sonuc); bitmis = n == len(yarislar) and n > 0
    kap = {
        "grid": n_satir > 0 and n_grid / n_satir > 0.95, "pit": n > 0 and pit_tam, "hizli": n > 0 and hizli_tam,
        "fark": n_satir > 0 and n_zaman / n_satir > 0.60, "sprint": sprint_say > 0 and puan_toplam, "gunun": n > 0 and gunun_tam,
        "puanToplam": puan_toplam, "kesinlesme": kural(yil) is not None and puan_toplam,
    }
    temel = [n > 0, True, True, kap["grid"], kap["hizli"]]
    rozet = "SURUYOR" if not bitmis else ("TAM" if all(temel) and kap["pit"] else ("GENIS" if all(temel) else "KISMI"))
    cm = commit()
    return {
        "v": 1, "sezon": yil, "kaynak": "F1DB (CC BY 4.0) — github.com/f1db/f1db", "f1db": cm[0], "f1dbTarih": cm[1],
        "uretim": datetime.date.today().isoformat(), "durum": "BITTI" if bitmis else "SURUYOR", "rozet": rozet, "kapsam": kap,
        "kural": kural(yil) if kap["kesinlesme"] else None, "kisaYaris": kisa,
        "yarislar": yarislar,
        "pilotlar": {i: {"a": pilot(i).get("name"), "s": pilot(i).get("lastName"), "k": pilot(i).get("abbreviation"), "n": pilot(i).get("permanentNumber"),
                         "u": pilot(i).get("nationalityCountryId"), "t": sorted(pil[i]), "j": jolpica_id(yil, pilot(i))} for i in sorted(pil)},
        "takimlar": {i: {"a": takim(i).get("name")} for i in sorted(tak)},
        "puanP": puanP, "puanT": puanT, "sonuc": sonuc,
    }

def yillar(a):
    out = []
    for x in a:
        if "-" in x: b, e = x.split("-"); out += list(range(int(b), int(e) + 1))
        else: out.append(int(x))
    return out

os.makedirs(CIKTI, exist_ok=True)
for y in yillar(ARG):
    v = sezon(y)
    p = os.path.join(CIKTI, f"{y}.js")
    with open(p, "w", encoding="utf-8") as f:
        f.write("/* F1 TAKİP sezon özeti verisi — F1DB (CC BY 4.0) türevi; bkz. NOTICE-sezon-veri.txt. Elle düzenlenmez: testler/araclar/sezon_ozeti_uret.py */\n")
        f.write("(window.F1Sezon = window.F1Sezon || {})[" + str(y) + "] = " + json.dumps(v, ensure_ascii=False, separators=(",", ":")) + ";\n")
    eslesmeyen = [i for i, x in v["pilotlar"].items() if v["sezon"] in JOLPICA and x["j"] is None and any(i == r[0] for r in v["puanP"][-1])] if v["puanP"] else []
    print(f"{y}: {v['durum']:7s} {v['rozet']:7s} yarış {sum(1 for r in v['yarislar'] if r['bitti'])}/{len(v['yarislar'])} "
          f"pilot {len(v['pilotlar'])} · {os.path.getsize(p)//1024} KB" + (f" · Jolpica eşleşmeyen: {eslesmeyen}" if eslesmeyen else ""))
