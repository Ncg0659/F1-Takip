# Geçmiş sezon şampiyonları yerel veri dosyasını (veri-sampiyonlar.js) üretir.
# Kaynak: F1DB — https://github.com/f1db/f1db (CC BY 4.0). Kullanım:
#   git clone --depth 1 https://github.com/f1db/f1db /tmp/f1db
#   python3 testler/araclar/sampiyon_veri_uret.py /tmp/f1db 2025
# Galibiyet sayısı F1DB yarış sonuçlarından (1. sıra) sayılır. DUZELTME: F1DB'nin bağımsız iki kaynakla
# (Jolpica + Wikipedia) çeliştiği satırlar; yalnız iki kaynak aynı değeri verdiğinde düzeltme yapılır.
import sys, os, glob, json, yaml
KOK = sys.argv[1] if len(sys.argv) > 1 else "/tmp/f1db"; SON = int(sys.argv[2]) if len(sys.argv) > 2 else 2025
R = os.path.join(KOK, "src", "data")
DUZELTME = {("takim", 1961): {"p": 45}}          # F1DB 40; Jolpica 1961 constructorstandings = 45, Wikipedia = 45 (Aralık 2026)
def Y(p):
    with open(p, encoding="utf-8") as f: return yaml.safe_load(f)
_d, _c = {}, {}
def dad(i):
    if i not in _d: _d[i] = Y(f"{R}/drivers/{i}.yml")
    return _d[i]["firstName"] + " " + _d[i]["lastName"]
def cad(i):
    if i not in _c: _c[i] = Y(f"{R}/constructors/{i}.yml")
    return _c[i]["name"]
def sayi(x): return int(x) if float(x).is_integer() else float(x)
pilot, takim = [], []
for s in range(1950, SON + 1):
    d = f"{R}/seasons/{s}"; sonuc = [Y(f) or [] for f in sorted(glob.glob(f"{d}/races/*/race-results.yml"))]
    ch = [x for x in Y(f"{d}/driver-standings.yml") if x.get("position") == 1][0]
    tk, g = [], 0
    for yr in sonuc:
        for r in yr:
            if r.get("driverId") == ch["driverId"]:
                if r.get("constructorId") not in tk: tk.append(r.get("constructorId"))
                if r.get("position") == 1: g += 1
    k = {"s": s, "a": dad(ch["driverId"]), "t": " / ".join(cad(t) for t in tk), "p": sayi(ch["points"]), "g": g}
    k.update(DUZELTME.get(("pilot", s), {})); pilot.append(k)
    cp = f"{d}/constructor-standings.yml"
    cs = Y(cp) if os.path.exists(cp) else None
    if cs:
        c = [x for x in cs if x.get("position") == 1][0]
        g = sum(1 for yr in sonuc for r in yr if r.get("constructorId") == c["constructorId"] and r.get("position") == 1)
        k = {"s": s, "t": cad(c["constructorId"]), "p": sayi(c["points"]), "g": g}
        k.update(DUZELTME.get(("takim", s), {})); takim.append(k)
P = [[k["s"], k["a"], k["t"], k["p"], k["g"]] for k in reversed(pilot)]
T = [[k["s"], k["t"], k["p"], k["g"]] for k in reversed(takim)]
js = ("/* GEÇMİŞ SEZON ŞAMPİYONLARI — yerel veri (ağ isteği yok). Üretildi: testler/araclar/sampiyon_veri_uret.py\n"
      "   Kaynak: F1DB (github.com/f1db/f1db), lisans CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/\n"
      "   Doğrulama (Aralık 2026): 76 pilot + 68 takım şampiyonu Wikipedia listeleriyle satır satır karşılaştırıldı;\n"
      "   tek fark 1961 Ferrari takım puanı (F1DB 40) → Jolpica ve Wikipedia ile aynı olan 45 kullanıldı. Ayrıntı: NOTICE-sampiyon-veri.txt\n"
      "   pilot: [sezon, pilot, takım(lar), puan, galibiyet] · takim: [sezon, takım, puan, galibiyet] · en yeni üstte. */\n"
      "window.SAMPIYON_ARSIV = " + json.dumps({"son": SON, "kaynak": "F1DB (CC BY 4.0)", "pilot": P, "takim": T}, ensure_ascii=False, separators=(",", ":")) + ";\n")
open(os.path.join(os.path.dirname(__file__), "..", "..", "veri-sampiyonlar.js"), "w", encoding="utf-8").write(js)
print("pilot", len(P), "takim", len(T), "bayt", len(js.encode()))
