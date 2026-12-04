# Sezon Sonu Özeti — FAZ 0 veri kapsamı denetimi (uygulama kodu değil; Pages'te yayınlanmaz).
# Kaynak: F1DB (CC BY 4.0) yerel kopya. Her sezon için hangi veri modülünün GERÇEKTEN eksiksiz olduğunu ölçer;
# kapsam rozeti yıla göre değil bu ölçümlere göre verilir.
#   git clone --depth 1 https://github.com/f1db/f1db /tmp/f1db
#   python3 testler/araclar/sezon_kapsam_denetimi.py /tmp/f1db [cikti.json]
import sys, os, glob, json, collections
import yaml
try:
    Loader = yaml.CSafeLoader
except AttributeError:
    Loader = yaml.SafeLoader
KOK = sys.argv[1] if len(sys.argv) > 1 else "/tmp/f1db"
CIKTI = sys.argv[2] if len(sys.argv) > 2 else None
R = os.path.join(KOK, "src", "data", "seasons")

def Y(p):
    if not os.path.exists(p): return None
    with open(p, encoding="utf-8") as f: return yaml.load(f, Loader=Loader)

MODUL = {   # dosya → modül adı
    "race-results.yml": "sonuc", "qualifying-results.yml": "saralama", "starting-grid-positions.yml": "grid",
    "fastest-laps.yml": "hizli_tur", "pit-stops.yml": "pit", "driver-standings.yml": "tur_puan_pilot",
    "constructor-standings.yml": "tur_puan_takim", "driver-of-the-day-results.yml": "gunun_pilotu",
}
def sayi(x):
    try: return float(x)
    except (TypeError, ValueError): return 0.0

rapor = {}
for sd in sorted(glob.glob(R + "/*")):
    s = int(os.path.basename(sd)); yarislar = sorted(glob.glob(sd + "/races/*"))
    toplam = len(yarislar); bitmis = []; mod = collections.Counter(); sprint = 0; sprint_sonuc = 0
    alan = collections.Counter(); alan_n = 0; paylasim = 0; sinif_disi = 0
    pilot_toplam = collections.defaultdict(float)   # yarış + sprint puan toplamı
    son_tur_puan = None; kisa = 0   # kisa: yeşil bayrak altında yarış yapılmamış/çok kısa yarış (ör. 2021 Belçika, 3 tur güvenlik aracı arkasında)
    for yd in yarislar:
        dosyalar = set(os.listdir(yd))
        if "race-results.yml" not in dosyalar: continue
        bitmis.append(yd)
        for f, m in MODUL.items():
            if f in dosyalar: mod[m] += 1
        if "sprint-race-results.yml" in dosyalar or "sprint-qualifying-results.yml" in dosyalar or "sprint-starting-grid-positions.yml" in dosyalar:
            sprint += 1
        sr = Y(yd + "/sprint-race-results.yml")
        if sr:
            sprint_sonuc += 1
            for r in sr: pilot_toplam[r.get("driverId")] += sayi(r.get("points"))
        rr = Y(yd + "/race-results.yml") or []
        if max((r.get("laps") or 0) for r in rr) <= 3: kisa += 1
        sur = collections.Counter((r.get("constructorId"), r.get("driverNumber")) for r in rr)
        paylasim += sum(1 for v in sur.values() if v > 1)      # aynı araçta birden çok pilot (paylaşılan sürüş)
        for r in rr:
            alan_n += 1
            for k in ("time", "gap", "laps", "gridPosition", "points", "reasonRetired"):
                if r.get(k) not in (None, ""): alan[k] += 1
            if r.get("time") not in (None, "") or r.get("gap") not in (None, ""): alan["zaman_veya_fark"] += 1
            if r.get("position") is None: sinif_disi += 1
            pilot_toplam[r.get("driverId")] += sayi(r.get("points"))
        ds = Y(yd + "/driver-standings.yml")
        if ds: son_tur_puan = {x["driverId"]: sayi(x.get("points")) for x in ds}
    sezon_puan = {x["driverId"]: sayi(x.get("points")) for x in (Y(sd + "/driver-standings.yml") or [])}
    # Puan tutarlılığı: sonuçlardaki puan toplamı = resmî sezon puanı mı? (atılan sonuçlar, yarım puan, paylaşılan sürüş farkı gösterir)
    fark = {d: (round(pilot_toplam.get(d, 0), 2), p) for d, p in sezon_puan.items() if abs(pilot_toplam.get(d, 0) - p) > 0.01}
    son_tur_esit = (son_tur_puan is not None and all(abs(son_tur_puan.get(d, 0) - p) < 0.01 for d, p in sezon_puan.items()))
    n = len(bitmis)
    def tam(m): return n > 0 and mod[m] == n
    def tam_kisa_haric(m): return n > 0 and mod[m] >= n - kisa   # kısa yarışta hızlı tur / pit / günün pilotu verisi doğal olarak yoktur
    k = {
        "takvim": toplam, "bitmis": n, "sprint_hafta": sprint, "sprint_sonuc": sprint_sonuc,
        "modul": {m: mod[m] for m in MODUL.values()},
        "alan_dolu_oran": {a: round(alan[a] / alan_n, 3) if alan_n else 0 for a in ("time", "gap", "zaman_veya_fark", "laps", "gridPosition", "points", "reasonRetired")},
        "kisa_yaris": kisa, "paylasilan_surus": paylasim, "puan_farki_pilot": len(fark), "puan_farki_ornek": dict(list(fark.items())[:3]),
        "son_tur_puan_esit_sezon": son_tur_esit,
    }
    # Kapsam kararları (rozet): her istatistik yalnız gerekli modül eksiksizse gösterilir
    k["gosterilebilir"] = {
        "sezon_ozeti_temel": n == toplam and tam("sonuc"),
        "hareketli_puan_grafigi_resmi": tam("tur_puan_pilot") and son_tur_esit,
        "puan_toplami_ile_yeniden_hesap": len(fark) == 0,
        "pole_ve_cevirme": tam("saralama") or tam("grid"),
        "grid_kazanc_kayip": tam("grid") and k["alan_dolu_oran"]["gridPosition"] > 0.95,
        "hizli_tur": tam_kisa_haric("hizli_tur"),
        "pit_stop": tam_kisa_haric("pit"),
        "fark_saniye": k["alan_dolu_oran"]["zaman_veya_fark"] > 0.60,
        "sprint_olmasaydi": sprint_sonuc > 0 and len(fark) == 0,
        "gunun_pilotu": tam_kisa_haric("gunun_pilotu"),
    }
    kosullar = [k["gosterilebilir"][x] for x in ("sezon_ozeti_temel", "hareketli_puan_grafigi_resmi", "pole_ve_cevirme", "grid_kazanc_kayip", "hizli_tur")]
    k["rozet"] = "SÜRÜYOR" if n < toplam else ("TAM" if all(kosullar) and k["gosterilebilir"]["pit_stop"] else ("GENİŞ" if all(kosullar) else "KISMİ"))
    rapor[s] = k

if CIKTI:
    json.dump({"kaynak": "F1DB (CC BY 4.0) https://github.com/f1db/f1db", "sezonlar": rapor}, open(CIKTI, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
roz = collections.Counter(v["rozet"] for v in rapor.values())
print("Sezon:", min(rapor), "-", max(rapor), "| rozet:", dict(roz))
def aralik(f):
    yil = [s for s, v in rapor.items() if f(v)]
    if not yil: return "-"
    out, bas, onc = [], yil[0], yil[0]
    for y in yil[1:]:
        if y != onc + 1: out.append(f"{bas}-{onc}" if bas != onc else str(bas)); bas = y
        onc = y
    out.append(f"{bas}-{onc}" if bas != onc else str(bas)); return ", ".join(out)
for ad in ("hareketli_puan_grafigi_resmi", "puan_toplami_ile_yeniden_hesap", "pole_ve_cevirme", "grid_kazanc_kayip", "hizli_tur", "pit_stop", "fark_saniye", "sprint_olmasaydi", "gunun_pilotu"):
    print(f"{ad:32s}", aralik(lambda v: v["gosterilebilir"][ad]))
for r in ("TAM", "GENİŞ", "KISMİ", "SÜRÜYOR"): print(f"rozet {r:8s}", aralik(lambda v: v["rozet"] == r))
print("puan farkı olan sezonlar      ", aralik(lambda v: v["puan_farki_pilot"] > 0))
print("paylaşılan sürüş olan sezonlar", aralik(lambda v: v["paylasilan_surus"] > 0))
print("son tur puanı ≠ sezon puanı   ", aralik(lambda v: not v["son_tur_puan_esit_sezon"]))
