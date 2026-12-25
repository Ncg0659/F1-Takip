"""Takvim yedeğini (veri/takvim/) sportstimes/f1 deposunun yerel kopyasından üretir. Yedek elle düzenlenmez.
Kullanım: git clone https://github.com/sportstimes/f1 <klasör>
          python3 -I testler/araclar/seri_takvim_yedek.py <klasör> 2025 2026
Bozuk ya da eskisinden küçük dosya yazılmaz (seri-takvim.js'teki denetimle)."""
import json, os, subprocess, sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERILER = {"f2": "f2", "f3": "f3", "f1a": "f1-academy", "fe": "fe"}
DENETIM = """
const T = require(process.argv[1]); const [kod, yil, yeni, eski] = process.argv.slice(2);
const fs = require("fs"); const s = T.seri(kod); const y = JSON.parse(fs.readFileSync(yeni));
let h = T._dogrula(y, s, Number(yil));
if (!h && eski && T._geriledi(y, JSON.parse(fs.readFileSync(eski)).veri, s)) h = "eksik-veri";
if (h) { console.log(h); process.exit(1); }
"""

def git(klon, *a):
    return subprocess.check_output(["git", "-C", klon, *a], text=True)

def main():
    klon, yillar = sys.argv[1], sys.argv[2:]
    surum, tarih = git(klon, "log", "-1", "--format=%H %cI").split()
    hedef = os.path.join(REPO, "veri", "takvim")
    os.makedirs(hedef, exist_ok=True)
    hata = 0
    for kod, klasor in SERILER.items():
        for yil in yillar:
            kaynak = os.path.join(klon, "_db", klasor, yil + ".json")
            if not os.path.isfile(kaynak):
                print(f"{klasor}-{yil}: kaynakta yok, atlandı"); continue
            cikti = os.path.join(hedef, f"{klasor}-{yil}.json")
            eski = [cikti] if os.path.isfile(cikti) else []
            d = subprocess.run(["node", "-e", DENETIM, os.path.join(REPO, "seri-takvim.js"), kod, yil, kaynak, *eski], capture_output=True, text=True)
            if d.returncode:
                print(f"{klasor}-{yil}: REDDEDİLDİ ({d.stdout.strip() or d.stderr.strip()[-200:]})"); hata = 1; continue
            with open(kaynak, encoding="utf-8") as f:
                veri = json.load(f)
            with open(cikti, "w", encoding="utf-8") as f:
                json.dump({"alindi": tarih, "degisti": tarih, "kaynakSurumu": surum, "veri": veri}, f, ensure_ascii=False, separators=(",", ":"))
                f.write("\n")
            print(f"{klasor}-{yil}: {len(veri['races'])} yarış")
    sys.exit(hata)

main()
