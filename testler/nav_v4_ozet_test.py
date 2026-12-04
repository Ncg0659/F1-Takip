# v4.1 SEZON SONU ÖZETİ — Faz 1 testi (hesap motoru + gizli önizleme arayüzü)
#   M : motor (node) — 2025 / 2026 gerçek veri, kesinleşme, eşitlik, 2014 çift puan, kapsam kapısı
#   B : bayrak — ?ozet=1 olmadan menüde yok; ?ozet=0 kapatır
#   A : arayüz — Hızlı Bakış 3 kart / Derin Analiz tümü, rozet, not, atıf; 2025 TAM; hareketli grafik (kaydırıcı, takımlar, oynat/dur)
#   K : kurallar — kırmızı/amber yok (takım rengi hariç), hareketi azalt, favori nötr vurgu, dış istek 0, taşma 0, JS hatası yok
import sys, re, json, subprocess, os
sys.path.insert(0, '.')
exec(re.split(r"^with sync_playwright", open('nav_v4_analiz_test.py', encoding='utf-8').read(), flags=re.M)[0])
KOK = os.path.abspath("..")

NODE = r"""
const fs=require('fs'),vm=require('vm');const S=require(process.argv[1]+'/sezon-ozeti.js');
function oku(y){const c={window:{}};vm.runInNewContext(fs.readFileSync(process.argv[1]+'/veri/sezon/'+y+'.js','utf8'),c);return c.window.F1Sezon[y];}
const out={};const v25=oku(2025),v26=oku(2026);const o25=S.hesapla(v25),o26=S.hesapla(v26);
out.p25=[o25.pilot1.id,o25.pilot1.puan,o25.durum,o25.rozet,o25.kartlar.length];
out.k25=o25.kesinlesme.kesinlesti&&[o25.kesinlesme.kesinlesti.yaris,o25.kesinlesme.kesinlesti.kalanYaris];
out.p26=[o26.pilot1.id,o26.pilot1.puan,o26.durum,o26.bitenYaris,o26.toplamYaris];
out.k26=o26.kesinlesme.kesinlesti&&[o26.kesinlesme.kesinlesti.yaris,o26.kesinlesme.kesinlesti.kalanYaris,o26.kesinlesme.kesinlesti.tur];
out.ilk26=o26.kartlar[0].ust;
out.g=S.grafikKare(v25,v25.puanP.length-1,'pilot',10).map(x=>x.id).slice(0,2);
out.gT=S.grafikKare(v25,v25.puanP.length-1,'takim',10).length;
// son tur resmî puan = sezon puanı (üretici öz denetimi) ve sıralama tutarlı
out.sira=v25.puanP.every(t=>t.slice().sort((a,b)=>a[2]-b[2]).every((x,i,a)=>i==0||a[i-1][1]>=x[1]));
// sentetik: 2 yarış kaldı, fark tam 50 → eşitlik mümkün, kesinleşmedi; fark 51 → kesinleşti
function sentez(fark){return {sezon:2030,durum:'SURUYOR',rozet:'SURUYOR',kapsam:{kesinlesme:true,grid:false,hizli:false,sprint:false},kural:{gp:25,sprint:8,ozel:{}},
 yarislar:[{t:1,ad:'A',bitti:true,sprint:false},{t:2,ad:'B',bitti:false,sprint:false},{t:3,ad:'C',bitti:false,sprint:false}],
 pilotlar:{a:{a:'A A',s:'A'},b:{a:'B B',s:'B'}},takimlar:{x:{a:'X'}},puanP:[[['a',fark,1],['b',0,2]]],puanT:[[['x',fark,1]]],
 sonuc:[{t:1,p:[['a','x',2,1,null,fark],['b','x',1,2,null,0]],pole:'b',hizli:null,sp:null}]};}
const e50=S.hesapla(sentez(50)),e51=S.hesapla(sentez(51));
out.esit=[!!e50.kesinlesme.kesinlesti,e50.kesinlesme.halaSansli.length,!!e51.kesinlesme.kesinlesti];
out.kapi=[e50.geriDonus===null,e50.hizliTur===null,e50.sprint===null];
const s2=sentez(51);s2.yarislar[2].sprint=true;out.sprint=S.kalanMax(s2,1).puan;          // 25+25+8
const s3=sentez(51);s3.sezon=2014;s3.kural={gp:25,sprint:0,ozel:{'2014-3':50}};out.cift=S.kalanMax(s3,1).puan;   // 25+50
const s4=sentez(51);s4.kural=null;out.kuralsiz=S.hesapla(s4).kesinlesme;
console.log(JSON.stringify(out));
"""
r = subprocess.run(["node", "-e", NODE, KOK], capture_output=True, text=True)
try:
    M = json.loads(r.stdout.strip().splitlines()[-1])
except Exception:
    M = {}; print("NODE ÇIKTI:", r.stdout[-500:], r.stderr[-800:])
kontrol("M1 2025: şampiyon Norris 423 puan, sezon bitti, rozet TAM, 9 kart", M.get("p25") == ["lando-norris", 423, "BITTI", "TAM", 9], M.get("p25"))
kontrol("M2 2025: şampiyonluk son yarışta (Abu Dhabi, 0 yarış kala) kesinleşti", M.get("k25") == ["Abu Dhabi GP", 0], M.get("k25"))
kontrol("M3 2026: lider Antonelli 427, sezon sürüyor, 22/23", M.get("p26") == ["kimi-antonelli", 427, "SURUYOR", 22, 23], M.get("p26"))
kontrol("M4 2026: kesinleşme Mexican GP (19. tur), 4 yarış kala; ilk kart 'ŞAMPİYON (KESİNLEŞTİ)'", M.get("k26") == ["Mexican GP", 4, 19] and M.get("ilk26") == "ŞAMPİYON (KESİNLEŞTİ)", [M.get("k26"), M.get("ilk26")])
kontrol("M5 grafik karesi resmî sırada (2025 son tur: Norris, Verstappen); takım karesi dolu", M.get("g") == ["lando-norris", "max-verstappen"] and M.get("gT", 0) >= 10, [M.get("g"), M.get("gT")])
kontrol("M6 her turda resmî sıra puana göre tutarlı", M.get("sira") is True)
kontrol("M7 eşitlik ihtimali varken kesinleşmez (fark = kalan), fark > kalan kesinleşir", M.get("esit") == [False, 1, True], M.get("esit"))
kontrol("M8 kapsam kapısı: grid/hızlı tur/sprint kapsamı yoksa kart verisi null", M.get("kapi") == [True, True, True], M.get("kapi"))
kontrol("M9 kalan en yüksek puan: sprint dahil (58) ve 2014 çift puan (75)", M.get("sprint") == 58 and M.get("cift") == 75, [M.get("sprint"), M.get("cift")])
kontrol("M10 kural tanımsız sezonda (en iyi N sonuç dönemi) sayaç yok", M.get("kuralsiz", "x") is None, M.get("kuralsiz"))

KIRMIZI = r"""(sel)=>{const red=c=>{const m=c&&c.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/);if(!m)return false;const a=m[4]===undefined?1:+m[4];return a>0.3&&+m[1]>170&&+m[2]<70&&+m[3]<70;};
 const amb=c=>{const m=c&&c.match(/rgba?\((\d+), (\d+), (\d+)/);return m&&+m[1]>200&&+m[2]>120&&+m[2]<190&&+m[3]<60;};
 const o=[];for(const e of document.querySelectorAll(sel)){if(!e.checkVisibility())continue;const cs=getComputedStyle(e);if(red(cs.color)||red(cs.borderColor)||amb(cs.color))o.push(e.className);}return o;}"""

def ac_oz(p, w=390, tema="koyu", bayrak=True, fav=None, hareket=None):
    pg, errs, c, b = yeni(p, NOW1, w=w, tema=tema)
    dis = []
    pg.on("request", lambda r: dis.append(r.url) if not r.url.startswith("file:") and "data:" not in r.url[:5] else None)
    if fav: pg.evaluate("(f)=>localStorage.setItem('f1-favori', f)", fav)
    if hareket: pg.emulate_media(reduced_motion="reduce")
    pg.goto(URL + "?nav=v4" + ("&ozet=1" if bayrak else "")); ilerle(pg, 12)
    tik(pg, "#nv4-analiz", 4)
    return pg, errs, b, dis

with sync_playwright() as p:
    # ---- B: bayrak ----
    pg, errs, b, dis = ac_oz(p, bayrak=False)
    kontrol("B1 bayraksız: ANALİZ alt menüsünde SEZON ÖZETİ yok", pg.locator("#cx4-ozet").count() == 0)
    pg.goto(URL + "?ozet=1"); ilerle(pg, 8); tik(pg, "#nv4-analiz", 4)
    kontrol("B2 ?ozet=1: SEZON ÖZETİ görünür (cihazda kalıcı)", pg.locator("#cx4-ozet").count() == 1 and pg.evaluate("localStorage.getItem('f1-ozet-onizleme')") == "1")
    pg.goto(URL + "?ozet=0"); ilerle(pg, 8); tik(pg, "#nv4-analiz", 4)
    kontrol("B3 ?ozet=0 kapatır", pg.locator("#cx4-ozet").count() == 0)
    b.close()

    # ---- A: arayüz, telefon ----
    for tema in ("koyu", "acik"):
        pg, errs, b, dis = ac_oz(p, tema=tema)
        dis.clear()
        tik(pg, "#cx4-ozet", 8); ilerle(pg, 4)
        kontrol("A1 [%s] SEZON ÖZETİ açılır, seçili, 2026 varsayılan" % tema, pg.evaluate("!document.getElementById('sekme-ozet').hidden") and pg.get_attribute("#cx4-ozet", "aria-current") == "page" and pg.get_attribute("[data-oz-sezon='2026']", "aria-pressed") == "true")
        kontrol("A2 [%s] Hızlı Bakış: 3 hikâye kartı + 'Tüm kartlar' düğmesi" % tema, pg.locator(".oz-h-kart").count() == 3 and pg.locator(".oz-tumu").count() == 1)
        t = metin(pg, "#oz-icerik")
        kontrol("A3 [%s] 2026: 'SEZON SÜRÜYOR' rozeti, 22 / 23 yarış, final notu, F1DB atfı" % tema, "SEZON SÜRÜYOR" in t and "22 / 23 yarış" in t and "Final özeti" in t and "F1DB (CC BY 4.0)" in t and "Formula 1 ile bağlantılı değildir" in t, t[:200])
        kontrol("A4 [%s] hareketli grafik: 10 çubuk, son tur etiketi" % tema, pg.locator(".oz-bar").count() == 10 and "22. tur" in metin(pg, "#oz-g-tur"))
        pg.evaluate("()=>{const k=document.getElementById('oz-kaydir');k.value=0;k.dispatchEvent(new Event('input',{bubbles:true}))}"); ilerle(pg, 1)
        kontrol("A5 [%s] kaydırıcı: 1. tur seçilir" % tema, metin(pg, "#oz-g-tur").startswith("1. tur"), metin(pg, "#oz-g-tur"))
        pg.click("#oz-oynat"); ilerle(pg, 3)
        tur_a = metin(pg, "#oz-g-tur")
        kontrol("A6 [%s] oynat: turlar ilerler, düğme DURAKLAT olur" % tema, not tur_a.startswith("1. tur") and "DURAKLAT" in metin(pg, "#oz-oynat"), tur_a)
        tik(pg, "#cx4-yaris", 4); ilerle(pg, 3)
        kontrol("A7 [%s] başka alt bölüme geçince oynatma durur" % tema, pg.evaluate("!SezonOzetiUI._durum.zam"))
        tik(pg, "#cx4-ozet", 4); pg.click("[data-oz-tip='takim']"); ilerle(pg, 1)
        kontrol("A8 [%s] TAKIMLAR: çubuklar takım adlarıyla" % tema, "Mercedes" in metin(pg, "#oz-yaris"))
        pg.click("[data-oz-mod='derin']"); ilerle(pg, 2)
        t2 = metin(pg, "#oz-icerik")
        kontrol("A9 [%s] Derin Analiz: 9 kart, kesinleşme sayacı, liderlik tablosu" % tema, pg.locator(".oz-h-kart").count() == 9 and "KESİNLEŞME SAYACI" in t2 and pg.locator(".oz-lider li").count() == 22)
        kontrol("K1 [%s] dekoratif kırmızı/amber yok (rozet, düğme, başlık, kart metni)" % tema, not pg.evaluate(KIRMIZI, "#sekme-ozet :is(.oz-rozet, .oz-btn, .oz-ust-et, .oz-k-baslik, .oz-k-deger, .oz-k-alt, h2, h3, .an4-seg button)"), pg.evaluate(KIRMIZI, "#sekme-ozet *"))
        kontrol("K2 [%s] dış ağ isteği yok (veri yerel)" % tema, not [u for u in dis if "jolpi" in u or "openf1" in u or "wikipedia" in u or "f1db" in u], dis[:5])
        kontrol("K3 [%s] taşma 0, JS hatası yok" % tema, tasma(pg) == 0 and not errs, errs[:3])
        pg.screenshot(path=OUT + "ozet-390-%s.png" % tema, full_page=True)
        b.close()

    # ---- 2025 + favori + hareketi azalt ----
    pg, errs, b, dis = ac_oz(p, w=1440, fav="norris", hareket=True)
    tik(pg, "#cx4-ozet", 8); pg.click("[data-oz-sezon='2025']"); ilerle(pg, 4)
    t = metin(pg, "#oz-icerik")
    kontrol("A10 2025: 'TAM VERİ' rozeti, ilk kart PİLOTLAR ŞAMPİYONU Lando Norris, final notu yok", "TAM VERİ" in t and "PİLOTLAR ŞAMPİYONU" in t and "Lando Norris" in t and "Final özeti" not in t, t[:200])
    kontrol("K4 favori pilot (norris) nötr çerçeveyle vurgulanır (kart + çubuk)", pg.locator(".oz-h-kart.oz-fav").count() >= 1 and pg.locator(".oz-bar.oz-fav").count() == 1)
    kontrol("K5 hareketi azalt: çubuk geçişi yok", all(float(x.strip().rstrip("s")) < 0.01 for x in pg.evaluate("getComputedStyle(document.querySelector('.oz-bar')).transitionDuration").split(",")))   # genel kural .01ms
    kontrol("A11 sezon seçimi cihazda hatırlanır", pg.evaluate("localStorage.getItem('f1-ozet-sezon')") == "2025")
    kontrol("K6 masaüstü: taşma 0, JS hatası yok", tasma(pg) == 0 and not errs, errs[:3])
    pg.screenshot(path=OUT + "ozet-1440-2025.png", full_page=True)
    b.close()

k = subprocess.run([sys.executable, "araclar/surum_esitle.py", "--kontrol"], capture_output=True, text=True)
kontrol("K7 sürüm + önbellek uyumlu (yeni dosyalar ve sezon verisi PRECACHE'te)", k.returncode == 0 and all(x in open("../sw.js", encoding="utf-8").read() for x in ("sezon-ozeti.js", "sezon-ozeti-ui.js", "sezon-ozeti.css", "veri/sezon/2025.js", "veri/sezon/2026.js")), k.stdout[-200:])
print("TOPLAM %d/%d" % (sum(L.SONUC), len(L.SONUC)))
sys.exit(0 if all(L.SONUC) else 1)
