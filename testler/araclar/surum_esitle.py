# F1 TAKİP — sürüm ve önbellek eşitleme (Aşama 6). Pages'te yayınlanmaz (testler/ hariç tutulur).
#   python3 testler/araclar/surum_esitle.py 3.9.0          → index.html app-version + tüm ?v= etiketleri + sw.js VERSION/PRECACHE ?v= aynı sürüme
#   python3 testler/araclar/surum_esitle.py --kontrol      → yalnız denetler (değiştirmez); uyumsuzlukta çıkış kodu 1
# Denetim: üç yer aynı sürümde mi, index.html'in yüklediği her yerel JS/CSS sw.js PRECACHE listesinde mi, PRECACHE'teki her dosya diskte var mı.
import os, re, sys
KOK = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
IDX, SW = os.path.join(KOK, "index.html"), os.path.join(KOK, "sw.js")

def oku(p): return open(p, encoding="utf-8").read()
def yaz(p, s): open(p, "w", encoding="utf-8").write(s)

def denetle():
    i, w = oku(IDX), oku(SW); sorun = []
    app = re.search(r'<meta name="app-version" content="([^"]+)"', i).group(1)
    swv = re.search(r'var VERSION = "F1-TAKIP-v([^"]+)-PWA1"', w).group(1)
    iv = set(re.findall(r'(?:src|href)="[^"#:]+\?v=([^"]+)"', i))
    wv = set(re.findall(r'"\./[^"]+\?v=([^"]+)"', w))
    if swv != app: sorun.append("sw.js VERSION %s ≠ app-version %s" % (swv, app))
    if iv != {app}: sorun.append("index.html ?v= etiketleri: %s (beklenen yalnız %s)" % (sorted(iv), app))
    if wv and wv != {app}: sorun.append("sw.js PRECACHE ?v= etiketleri: %s" % sorted(wv))
    yerel = re.findall(r'(?:<script src|<link rel="stylesheet" href)="([^"#:]+?)(?:\?v=[^"]+)?"', i)
    pre = set(x.split("?")[0] for x in re.findall(r'"\./([^"]+)"', w))
    eksik = [y for y in yerel if y not in pre]
    if eksik: sorun.append("PRECACHE'te olmayan yerel dosyalar: %s" % eksik)
    yok = [x for x in pre if x and not os.path.exists(os.path.join(KOK, x))]
    if yok: sorun.append("PRECACHE'te olup diskte olmayan: %s" % yok)
    return app, sorun

def esitle(yeni):
    if not re.fullmatch(r"\d+\.\d+\.\d+", yeni): sys.exit("Sürüm X.Y.Z biçiminde olmalı")
    i = oku(IDX)
    i = re.sub(r'(<meta name="app-version" content=")[^"]+(")', r"\g<1>%s\2" % yeni, i)
    i = re.sub(r'((?:src|href)="[^"#:]+\?v=)[^"]+(")', r"\g<1>%s\2" % yeni, i)
    yaz(IDX, i)
    w = oku(SW)
    w = re.sub(r'(var VERSION = "F1-TAKIP-v)[^"]+(-PWA1")', r"\g<1>%s\2" % yeni, w)
    w = re.sub(r'("\./[^"]+\?v=)[^"]+(")', r"\g<1>%s\2" % yeni, w)
    yaz(SW, w)

if __name__ == "__main__":
    a = sys.argv[1] if len(sys.argv) > 1 else "--kontrol"
    if a != "--kontrol": esitle(a)
    app, sorun = denetle()
    print("Sürüm:", app)
    for s in sorun: print("SORUN:", s)
    print("SONUÇ:", "UYUMLU" if not sorun else "UYUMSUZ")
    sys.exit(1 if sorun else 0)
