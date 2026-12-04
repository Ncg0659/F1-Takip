#!/usr/bin/env python3
"""Race Unfolded — web kopyaları ve uygulama ikonları üretici.

Kaynak (değiştirilmez): marka/race-unfolded/kaynak/RaceUnfolded_Logo.svg ve RaceUnfolded_RU.svg
Çizimler yeniden çizilmez: yol (path) verisi aynen kopyalanır. Yapılanlar yalnız:
  - lacivert zemin dikdörtgeni ve C2PA meta verisi web kopyasından çıkarılır,
  - boş tuval kırpılır (viewBox, çizimin gerçek sınırına göre),
  - açık tema için yazı rengi (#F7F2E8) marka laciverti (#0C112D) yapılır; turuncu aynen kalır.
İkonlar: lacivert zemin (#0C112D) + RU simgesi, ortalanmış.

Çalıştır (repo kökünden):  python3 marka/araclar/ru_web_uret.py
Gereken: rsvg-convert, ImageMagick (convert), Pillow.
"""
import os, re, subprocess, tempfile
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KAYNAK = os.path.join(KOK, "marka", "race-unfolded", "kaynak")
WEB = os.path.join(KOK, "marka", "race-unfolded", "web")
LACIVERT, KIRIK_BEYAZ, TURUNCU = "#0C112D", "#F7F2E8", "#FF521F"


def oku(ad):
    with open(os.path.join(KAYNAK, ad), encoding="utf-8") as f:
        return f.read()


def temizle(svg):
    svg = re.sub(r"<metadata>.*?</metadata>", "", svg, flags=re.S)
    svg = re.sub(r"<rect[^>]*/>", "", svg)                 # zemin dikdörtgeni
    svg = svg.replace(' xmlns:c2pa="http://c2pa.org/manifest"', "")
    return svg


def sinir(svg, olcek=4):
    """Çizimin saydam olmayan sınırı (SVG birimiyle)."""
    vb = [float(x) for x in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]
    with tempfile.TemporaryDirectory() as d:
        s, p = os.path.join(d, "a.svg"), os.path.join(d, "a.png")
        open(s, "w", encoding="utf-8").write(svg)
        subprocess.run(["rsvg-convert", "-w", str(int(vb[2] * olcek)), s, "-o", p], check=True)
        im = Image.open(p)
        x0, y0, x1, y1 = im.getchannel("A").getbbox()
        k = vb[2] / im.width
    return (vb[0] + x0 * k, vb[1] + y0 * k, (x1 - x0) * k, (y1 - y0) * k)


def kirp(svg, pay=0.0):
    x, y, w, h = sinir(svg)
    x, y, w, h = x - pay, y - pay, w + 2 * pay, h + 2 * pay
    vb = "%.2f %.2f %.2f %.2f" % (x, y, w, h)
    svg = re.sub(r'viewBox="[^"]+"', 'viewBox="%s"' % vb, svg, count=1)
    svg = re.sub(r' width="[^"]+"', ' width="%d"' % round(w), svg, count=1)
    svg = re.sub(r' height="[^"]+"', ' height="%d"' % round(h), svg, count=1)
    return svg


def yaz(ad, metin):
    with open(os.path.join(WEB, ad), "w", encoding="utf-8") as f:
        f.write(metin.strip() + "\n")
    print("yazıldı", os.path.relpath(os.path.join(WEB, ad), KOK))


def svg_png(svg_yol, genislik, png_yol):
    subprocess.run(["rsvg-convert", "-w", str(genislik), svg_yol, "-o", png_yol], check=True)


def ikon(boyut, oran, cikti, simge_svg):
    """Lacivert kare + ortada RU simgesi; oran = simge genişliği / kare kenarı."""
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "s.png")
        svg_png(simge_svg, max(8, round(boyut * oran * 4)), p)
        s = Image.open(p)
        s = s.resize((round(boyut * oran), round(s.height * boyut * oran / s.width)), Image.LANCZOS)
        zemin = Image.new("RGBA", (boyut, boyut), LACIVERT)
        zemin.alpha_composite(s, ((boyut - s.width) // 2, (boyut - s.height) // 2))
        zemin.convert("RGB").save(cikti, optimize=True)
    print("yazıldı", os.path.relpath(cikti, KOK), "%dx%d" % (boyut, boyut))


def main():
    os.makedirs(WEB, exist_ok=True)
    ana = kirp(temizle(oku("RaceUnfolded_Logo.svg")))
    yaz("ru-logo-koyu-zemin.svg", ana)                                    # koyu tema: kırık beyaz yazı
    yaz("ru-logo-acik-zemin.svg", ana.replace(KIRIK_BEYAZ, LACIVERT))     # açık tema: lacivert yazı
    simge = kirp(temizle(oku("RaceUnfolded_RU.svg")))
    yaz("ru-simge.svg", simge)
    simge_yol = os.path.join(WEB, "ru-simge.svg")

    # Uygulama ikonları (kökte, yeni adlarla: eski önbelleğe takılmaz)
    for boyut, oran, ad in [
        (16, 0.94, "ru-favicon-16.png"),
        (32, 0.90, "ru-favicon-32.png"),
        (48, 0.86, "ru-favicon-48.png"),
        (180, 0.70, "ru-apple-touch-icon.png"),
        (192, 0.70, "ru-icon-192.png"),
        (512, 0.70, "ru-icon-512.png"),
        (512, 0.56, "ru-icon-maskable-512.png"),                         # maskable: simge %80 güvenli dairenin içinde
    ]:
        ikon(boyut, oran, os.path.join(KOK, ad), simge_yol)
    subprocess.run(["convert", os.path.join(KOK, "ru-favicon-16.png"), os.path.join(KOK, "ru-favicon-32.png"),
                    os.path.join(KOK, "ru-favicon-48.png"), os.path.join(KOK, "ru-favicon.ico")], check=True)
    os.remove(os.path.join(KOK, "ru-favicon-48.png"))
    print("yazıldı ru-favicon.ico (16/32/48)")


if __name__ == "__main__":
    main()
