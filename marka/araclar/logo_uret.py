# F1 TAKİP logo paketi üretici — logoyu SİTENİN KENDİ KAYNAĞINDAN birebir çıkarır (yeniden çizim yok).
#   Kaynak: tasarim.js (rc-sol: <span class='rc-logo'>F1</span><span class='rc-ad'>TAKİP</span>) + tasarim.css (.rc-logo, .rc-ad, .rc-sol, renk değişkenleri).
#   Onaylanan görüntülerde (Chromium) çözülen yazı tipi: Inter ExtraBold (F1) ve Inter Bold (TAKİP) — SIL OFL 1.1, harflere dönüştürülebilir.
#   Yöntem: 1) Chromium sayfadaki CSS'i aynen uygular (boyut, harf aralığı, dolgu, köşe, eğim), harf konumları ve taban çizgisi ölçülür;
#           2) fontTools ile her harf vektöre (path) çevrilir; 3) SVG'ler yazılır, PNG'ler rsvg-convert ile üretilir.
#   Çalıştırma: python3 marka/araclar/logo_uret.py   (RACE CONTROL bilerek dahil değildir.)
import json, os, re, subprocess
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from playwright.sync_api import sync_playwright

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CIKTI = os.path.join(KOK, "marka", "logo")
FONT = {800: "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf", 700: "/usr/share/fonts/opentype/inter/Inter-Bold.otf"}
S = 1   # ölçüm sitedeki gerçek boyutta yapılır (CSS px; alt piksel konumlarıyla) — px değerleri (dolgu, köşe) ölçeklenmediği için büyütme kullanılmaz

def css():
    t = open(os.path.join(KOK, "tasarim.css"), encoding="utf-8").read()
    def kural(sec):
        m = re.search(re.escape(sec) + r"\s*\{([^}]*)\}", t); return m.group(1)
    def renk(blok_re, ad):
        m = re.search(blok_re, t, re.S); return re.search("--" + ad + r":\s*(#[0-9a-fA-F]{3,6})", m.group(0)).group(1)
    acik = re.search(r":root\s*\{[^}]*\}", t).group(0)
    koyu = re.search(r"\[data-tema=.koyu.\][^{]*\{[^}]*\}", t).group(0)
    r = lambda b, a: re.search("--" + a + r":\s*(#[0-9a-fA-F]{3,6})", b).group(1)
    lh = re.search(r"line-height:\s*([\d.]+)", kural("body")).group(1)     # sitenin gövde satır yüksekliği (rozet yüksekliğini belirler)
    return {"lh": lh, "logo": kural(".rc-logo"), "ad": kural(".rc-ad"), "sol": kural(".rc-sol, .rc-sag"),
            "acik": {"vurgu": r(acik, "vurgu"), "yazi": r(acik, "yazi"), "zemin": r(acik, "zemin")},
            "koyu": {"vurgu": r(koyu, "vurgu"), "yazi": r(koyu, "yazi"), "zemin": r(koyu, "zemin")}}

def olc(c):
    html = """<!DOCTYPE html><html><head><style>
    html{font-size:%dpx} body{margin:40px;font-family:Inter;line-height:%s}
    .rc-sol{%s}
    .rc-logo{%s} .rc-ad{%s} .rc-logo{transform:none;font-family:Inter} .rc-ad{font-family:Inter}
    i.b{display:inline-block;width:0;height:0;vertical-align:baseline}
    </style></head><body><div class='rc-sol'><span class='rc-logo'>F1<i class='b'></i></span><span class='rc-ad'>TAKİP<i class='b'></i></span></div></body></html>""" % (16, c["lh"], c["sol"], c["logo"], c["ad"])
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={"width": 3000, "height": 1200}); pg.set_content(html); pg.wait_for_timeout(300)
        d = pg.evaluate("""()=>{
          const q=s=>document.querySelector(s), R=e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}};
          const harf=(el)=>{const t=el.firstChild, o=[]; for(let i=0;i<t.length;i++){const r=document.createRange(); r.setStart(t,i); r.setEnd(t,i+1); const b=r.getBoundingClientRect(); o.push({c:t.data[i],x:b.left,w:b.width});} return o};
          const L=q('.rc-logo'), A=q('.rc-ad'), cs=getComputedStyle(L), ca=getComputedStyle(A);
          return {logo:R(L), ad:R(A), lh:harf(L), ah:harf(A), lb:q('.rc-logo i').getBoundingClientRect().top, ab:q('.rc-ad i').getBoundingClientRect().top,
                  fl:parseFloat(cs.fontSize), fa:parseFloat(ca.fontSize), wl:+cs.fontWeight, wa:+ca.fontWeight, ls:parseFloat(cs.letterSpacing), la:parseFloat(ca.letterSpacing),
                  rad:parseFloat(cs.borderTopLeftRadius), skew:(cs.getPropertyValue('--x')||'')}
        }""")
        b.close()
    k = 1.0 / S
    for g in ("logo", "ad"):
        for a in ("x", "y", "w", "h"): d[g][a] *= k
    for g in ("lh", "ah"):
        for h in d[g]: h["x"] *= k; h["w"] *= k
    for a in ("lb", "ab", "fl", "fa", "ls", "la", "rad"): d[a] *= k
    m = re.search(r"skewX\((-?[\d.]+)deg\)", c["logo"]); d["egim"] = float(m.group(1)) if m else 0.0
    d["lb_olcum"], d["ab_olcum"] = d["lb"], d["ab"]
    # Ölçüm sayfasındaki sıfır yükseklikli işaret TAKİP taban çizgisini canlı sayfadan ~0,5 px aşağıda verir (alt-piksel yuvarlama).
    # Değer, canlı site ile piksel karşılaştırmasında en düşük farkı veren ofsettir (bkz. BRAND-GUIDELINES "Doğrulama"). Rozet ölçümü birebirdir.
    d["lb"] = d["lb_olcum"] + float(os.environ.get("YL", "0"))
    d["ab"] = d["ab_olcum"] + float(os.environ.get("YA", "-0.5"))
    return d

def yol(font, ch, x, taban, boy):
    f = TTFont(font); gs = f.getGlyphSet(); ad = f.getBestCmap()[ord(ch)]; upm = f["head"].unitsPerEm; s = boy / upm
    pen = SVGPathPen(gs); gs[ad].draw(TransformPen(pen, (s, 0, 0, -s, x, taban)))
    return pen.getCommands()

def geometri():
    c = css(); d = olc(c)
    x0, y0 = d["logo"]["x"], min(d["logo"]["y"], d["ad"]["y"])
    L = {k: d["logo"][k] - (x0 if k == "x" else y0 if k == "y" else 0) for k in d["logo"]}
    f1 = " ".join(yol(FONT[d["wl"]], h["c"], h["x"] - x0, d["lb"] - y0, d["fl"]) for h in d["lh"])
    takip = " ".join(yol(FONT[d["wa"]], h["c"], h["x"] - x0, d["ab"] - y0, d["fa"]) for h in d["ah"])
    sag = d["ah"][-1]["x"] - x0 + d["ah"][-1]["w"] - d["la"]          # son harften sonraki CSS harf aralığı dahil edilmez
    # eğik kutunun taşmasını hesaba kat: skewX(a) merkezden; köşeler ±h/2·tan(a) kayar
    import math
    t = math.tan(math.radians(-d["egim"])) * L["h"] / 2
    ust = 0.0; alt = max(L["y"] + L["h"], d["ad"]["y"] - y0 + d["ad"]["h"])
    return {"c": c, "d": d, "L": L, "f1": f1, "takip": takip, "sol": -t, "sag": sag, "alt": alt, "kayma": t}

def svg(G, kutu, f1, yazi, zemin=None, pad=None, f1_oyuk=False, ad=True, olcek=1.0):
    L = G["L"]; cx = L["x"] + L["w"] / 2; cy = L["y"] + L["h"] / 2
    sol = G["sol"]; sag = G["sag"] if ad else L["x"] + L["w"] + G["kayma"]
    p = pad if pad is not None else 0
    W = (sag - sol) + 2 * p; H = G["alt"] + 2 * p
    eg = "translate(%.3f %.3f) skewX(%.3f) translate(%.3f %.3f)" % (cx, cy, G["d"]["egim"], -cx, -cy)
    rect = "<rect x='%.3f' y='%.3f' width='%.3f' height='%.3f' rx='%.3f'/>" % (L["x"], L["y"], L["w"], L["h"], G["d"]["rad"])
    if f1_oyuk:   # tek renk: F1 harfleri kutudan oyulur (zemin görünür)
        rozet = "<g transform='%s'><path fill='%s' fill-rule='evenodd' d='M%.3f %.3fh%.3fv%.3fh%.3fz %s'/></g>" % (eg, kutu, L["x"], L["y"], L["w"], L["h"], -L["w"], G["f1"]) if False else \
                "<defs><mask id='m'><rect x='-50' y='-50' width='%.1f' height='%.1f' fill='#fff'/><path d='%s' fill='#000' transform='%s'/></mask></defs><g transform='%s' fill='%s' mask='url(#m)'>%s</g>" % (W + 100, H + 100, G["f1"], eg, eg, kutu, rect)
        # maske kutu ile aynı eğimle uygulanır
        rozet = "<defs><mask id='m' maskUnits='userSpaceOnUse' x='-50' y='-50' width='%.1f' height='%.1f'><rect x='-50' y='-50' width='%.1f' height='%.1f' fill='#fff'/><path d='%s' fill='#000'/></mask></defs><g transform='%s'><g fill='%s' mask='url(#m)'>%s</g></g>" % (W + 100, H + 100, W + 100, H + 100, G["f1"], eg, kutu, rect)
    else:
        rozet = "<g transform='%s'><g fill='%s'>%s</g><path fill='%s' d='%s'/></g>" % (eg, kutu, rect, f1, G["f1"])
    govde = rozet + ("<path fill='%s' d='%s'/>" % (yazi, G["takip"]) if ad else "")
    zm = "<rect x='%.3f' y='%.3f' width='%.3f' height='%.3f' fill='%s'/>" % (sol - p, -p, W, H, zemin) if zemin else ""
    return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='%.3f %.3f %.3f %.3f' width='%.0f' height='%.0f' role='img' aria-label='F1 TAKİP'>"
            "<title>F1 TAKİP</title>%s%s</svg>\n") % (sol - p, -p, W, H, W * olcek, H * olcek, zm, govde)

def kare(G, boyut, zemin, kutu, f1, yazi, oran=0.62, ad=True):
    """Kare kompozisyon (profil ikonu): rozet üstte, TAKİP altta, ortalı. Yalnız mevcut parçalar yeniden konumlanır; ölçek oranı korunur."""
    L = G["L"]; d = G["d"]
    rw = L["w"] + 2 * G["kayma"]; tw = G["sag"] - (d["ah"][0]["x"] - d["logo"]["x"])
    tx0 = d["ah"][0]["x"] - d["logo"]["x"]; ty0 = d["ad"]["y"] - min(d["logo"]["y"], d["ad"]["y"])
    aralik = L["h"] * 0.32; th = d["ad"]["h"]
    blok_w = max(rw, tw); blok_h = L["h"] + aralik + th
    s = boyut * oran / blok_w
    ox = (boyut - blok_w * s) / 2; oy = (boyut - blok_h * s) / 2
    cx = L["x"] + L["w"] / 2; cy = L["y"] + L["h"] / 2
    eg = "translate(%.3f %.3f) skewX(%.3f) translate(%.3f %.3f)" % (cx, cy, d["egim"], -cx, -cy)
    rect = "<rect x='%.3f' y='%.3f' width='%.3f' height='%.3f' rx='%.3f'/>" % (L["x"], L["y"], L["w"], L["h"], d["rad"])
    rz = "<g transform='translate(%.3f %.3f) scale(%.5f) translate(%.3f %.3f)'><g transform='%s'><g fill='%s'>%s</g><path fill='%s' d='%s'/></g></g>" % (
        ox + (blok_w - rw) / 2 * s, oy, s, G["kayma"] - L["x"], -L["y"], eg, kutu, rect, f1, G["f1"])
    ty = "<g transform='translate(%.3f %.3f) scale(%.5f) translate(%.3f %.3f)'><path fill='%s' d='%s'/></g>" % (
        ox + (blok_w - tw) / 2 * s, oy + (L["h"] + aralik) * s, s, -tx0, -ty0, yazi, G["takip"]) if ad else ""
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 %d %d' width='%d' height='%d' role='img' aria-label='F1 TAKİP'><title>F1 TAKİP</title><rect width='%d' height='%d' fill='%s'/>%s%s</svg>\n" % (boyut, boyut, boyut, boyut, boyut, boyut, zemin, rz, ty)

def png(svgdosya, pngdosya, gen):
    subprocess.run(["rsvg-convert", "-w", str(gen), "-o", pngdosya, svgdosya], check=True)

def main():
    G = geometri(); c = G["c"]; A, K = c["acik"], c["koyu"]
    os.makedirs(CIKTI, exist_ok=True)
    def yaz(ad, icerik): open(os.path.join(CIKTI, ad), "w", encoding="utf-8").write(icerik); return os.path.join(CIKTI, ad)
    paket = {
        "f1takip-logo-acik-zemin.svg":  svg(G, A["vurgu"], "#ffffff", A["yazi"]),
        "f1takip-logo-koyu-zemin.svg":  svg(G, K["vurgu"], "#ffffff", K["yazi"]),
        "f1takip-logo-beyaz.svg":       svg(G, "#ffffff", None, "#ffffff", f1_oyuk=True),
        "f1takip-logo-siyah.svg":       svg(G, "#000000", None, "#000000", f1_oyuk=True),
    }
    for ad, s in paket.items():
        f = yaz(ad, s); png(f, f.replace(".svg", "-4000.png"), 4000)
    # önizleme (zeminli) PNG'ler — sunum için
    yaz("_onizleme-acik.svg", svg(G, A["vurgu"], "#ffffff", A["yazi"], zemin=A["zemin"], pad=14)); png(os.path.join(CIKTI, "_onizleme-acik.svg"), os.path.join(CIKTI, "onizleme-acik-zemin.png"), 1600)
    yaz("_onizleme-koyu.svg", svg(G, K["vurgu"], "#ffffff", K["yazi"], zemin=K["zemin"], pad=14)); png(os.path.join(CIKTI, "_onizleme-koyu.svg"), os.path.join(CIKTI, "onizleme-koyu-zemin.png"), 1600)
    for x in ("_onizleme-acik.svg", "_onizleme-koyu.svg"): os.remove(os.path.join(CIKTI, x))
    # sosyal medya profil ikonu (koyu zemin, rozet + TAKİP ortalı; Instagram/YouTube daire kırpmasına güvenli alan)
    f = yaz("f1takip-profil-ikonu.svg", kare(G, 1080, K["zemin"], K["vurgu"], "#ffffff", K["yazi"], oran=0.58)); png(f, f.replace(".svg", "-1080.png"), 1080)
    # video filigranı: tek renk beyaz, saydam; videoda %60–70 opaklıkla kullanılır
    f = yaz("f1takip-video-filigran.svg", svg(G, "#ffffff", None, "#ffffff", f1_oyuk=True, pad=4)); png(f, f.replace(".svg", "-600.png"), 600)
    json.dump({"kaynak": "tasarim.js + tasarim.css (.rc-logo / .rc-ad / .rc-sol)", "yazi_tipi": {"F1": "Inter ExtraBold (800)", "TAKİP": "Inter Bold (700)", "lisans": "SIL OFL 1.1"},
               "olcu_css_px": {"rozet": [round(G["L"]["w"], 3), round(G["L"]["h"], 3)], "rozet_koşe": G["d"]["rad"], "egim_derece": G["d"]["egim"],
                               "f1_punto": G["d"]["fl"], "f1_harf_araligi": G["d"]["ls"], "takip_punto": G["d"]["fa"], "takip_harf_araligi": G["d"]["la"], "rozet_yazi_boslugu": 9},
               "renk": {"acik": A, "koyu": K}}, open(os.path.join(CIKTI, "logo-olculeri.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("tamam:", sorted(os.listdir(CIKTI)))

if __name__ == "__main__":
    main()
