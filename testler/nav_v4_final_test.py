# F1 TAKİP v4.0 — AŞAMA 6: FİNAL TASARIM ve YAYIN HAZIRLIĞI (yalnız ?nav=v4 görünümünü etkiler)
#   H : ham veri kimliği yok — ANA SAYFA son yarış pist adı insan okunur (ör. "sepang" değil); sonuç tablosu durum metni Türkçe
#   R : kırmızı yalnız gerçek CANLI / kritik — başlık çizgisi, SPRINT etiketi, seçili filtre, bağlantılar, tamamlanmış yarış hero'su kırmızı değil
#   O : okunabilirlik — telefonda alt menü ve küçük etiketler ≥ 10,5 px; 320 px'te alt menü sığar
#   W : hava kartında aynı servis hatası iki kez yazılmaz
#   F : F4 İtalya / F1 Academy kaynak durumu "DOĞRULANMADI" kartta ve ayrıntıda; F2/F3'te yok
#   C : masaüstü CANLI — Race Feed sağ sütunda (≥1100 px), telefonda tek sütun
#   G : 4.0.0 — varsayılan geçiş anahtarı açık (__V4_VARSAYILAN=true): bayraksız açılış v4, önizleme çipi yok; sürüm/önbellek uyumlu (surum_esitle --kontrol)
#   V : eski görünüm (v3, ?nav=v3) değişmedi (polish-v4 kuralları v3'te etkisiz)
import sys, re, json, subprocess, os
sys.path.insert(0, '.')
exec(re.split(r"^with sync_playwright", open('nav_v4_analiz_test.py', encoding='utf-8').read(), flags=re.M)[0])
KF = open('nav_v4_kesfet_test.py', encoding='utf-8').read()
exec(KF[KF.index("# ---------- Wikipedia (Parsoid) benzeri fikstür ----------"):KF.index("def tasma(pg)")])

KIRMIZI_JS = r"""(sel)=>{const red=c=>{const m=c&&c.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/);if(!m)return false;const a=m[4]===undefined?1:+m[4];return a>0.3&&+m[1]>170&&+m[2]<70&&+m[3]<70;};
 const out=[];for(const e of document.querySelectorAll(sel)){if(!e.checkVisibility())continue;const cs=getComputedStyle(e),af=getComputedStyle(e,'::after');
  if(red(cs.color)||red(cs.borderLeftColor)&&parseFloat(cs.borderLeftWidth)>=2||red(cs.borderBottomColor)&&parseFloat(cs.borderBottomWidth)>=2||(af.content!=='none'&&red(af.backgroundColor)))out.push(e.className||e.id||e.tagName);}
 return out;}"""
FS_JS = "(sel)=>[...document.querySelectorAll(sel)].filter(e=>e.checkVisibility()).map(e=>parseFloat(getComputedStyle(e).fontSize))"

with sync_playwright() as p:
    # ===== telefon, koyu =====
    pg, errs, c, b = ac1(p, w=390, tema="koyu")
    kontrol("G1 ?nav=v4 ile v4 açık", pg.evaluate("document.documentElement.getAttribute('data-v4')==='1'"))
    yer = metin(pg, "#av4-son-kart .av4-son-yer")
    kontrol("H1 ANA SAYFA son yarış pist adı ham kimlik değil", yer and not re.fullmatch(r"[a-z0-9_]+", yer), yer)
    r = pg.evaluate(KIRMIZI_JS, "h2, .bg-sprint, .bg-btn-ana, .st-v2-cip.aktif")
    kontrol("R1 ANA SAYFA: başlık çizgisi, SPRINT etiketi, YARIŞ HAFTASI bağlantısı, seçili filtre kırmızı değil", not r, r)
    kontrol("R2 sıradaki yarış hero durum tonu korunur (kart-v4/bugun-v3 kuralı)", pg.evaluate("!!document.querySelector('.bg-hero')"))
    fs = pg.evaluate(FS_JS, "#nav-v4 button")
    kontrol("O1 telefonda alt menü yazısı ≥ 10,5 px", fs and min(fs) >= 10.5, fs)
    fs2 = pg.evaluate(FS_JS, ".bg-sprint, .st-ay-spr, .av4-ser-tarih")
    kontrol("O2 küçük etiketler ≥ 10,5 px", fs2 and min(fs2) >= 10.5, fs2)
    tik(pg, "#nv4-hafta", 6)
    t = pg.inner_text("#hv4-program") if pg.locator("#hv4-program").count() else ""
    kontrol("W1 hava servisi hatası tek kez yazılır", t.count("ulaşılamıyor") <= 1, t[:300])
    tik(pg, "#cx4-canli", 8)
    kontrol("C1 telefonda CANLI tek sütun (grid yok)", pg.evaluate("getComputedStyle(document.getElementById('sekme-gun')).display") != "grid")
    r = pg.evaluate(KIRMIZI_JS, "#gun-kutu .g3-hero, .v3-sek.aktif")
    kontrol("R3 CANLI: tamamlanmış yarış hero'su ve seçili sekme kırmızı değil", not r, r)
    tik(pg, "#nv4-analiz", 6); tik(pg, "#cx4-yaris", 10)
    r = pg.evaluate(KIRMIZI_JS, "#yv-hero, .yo-btn, .yo2-btn, #sekme-yaris h2")
    kontrol("R4 YARIŞ: hero, özet bağlantıları ve başlık çizgileri kırmızı değil", not r, r)
    sut = pg.evaluate("[...document.querySelectorAll('#sonuc-govde tr')].map(t=>t.children[5]&&t.children[5].textContent)")
    kontrol("H2 sonuç tablosunda İngilizce durum metni yok (Finished/Retired/Lap)", sut and not any(re.search(r"Finished|Retired|Lapped|\bLaps?\b", x or "") for x in sut), sut)
    kontrol("E1 telefonda yatay taşma 0, JS hatası yok", tasma(pg) == 0 and not errs, errs[:3])
    b.close()

    # ===== durumTr birim davranışı =====
    pg, errs, c, b = ac1(p, w=1100, tema="koyu")
    kontrol("H3 sonuç ekranı yalnız sunumda çevirir: kaynak kodda durumTr + bilinmeyen durum olduğu gibi kalır",
            "function durumTr(d)" in open("../index.html", encoding="utf-8").read() and "return T[d] || d;" in open("../index.html", encoding="utf-8").read())
    b.close()

    # ===== masaüstü CANLI iki sütun =====
    for tema in ("koyu", "acik"):
        pg, errs, c, b = ac1(p, w=1440, tema=tema)
        tik(pg, "#nv4-hafta", 6); tik(pg, "#cx4-canli", 8)
        d = pg.evaluate("""()=>{const s=document.getElementById('sekme-gun'),f=document.getElementById('gun-notlar-bolum'),k=document.getElementById('gun-kutu');
          if(!f||f.hidden)return {feed:false};const fr=f.getBoundingClientRect(),kr=k.getBoundingClientRect();return {feed:true,grid:getComputedStyle(s).display,sag:fr.left>kr.right-4,ust:Math.abs(fr.top-kr.top)<40,yapis:getComputedStyle(f).position}}""")
        kontrol("C2 masaüstü (%s): Race Feed sağ sütunda, hero ile aynı hizada, yapışkan" % tema, d.get("feed") and d.get("grid") == "grid" and d.get("sag") and d.get("ust") and d.get("yapis") == "sticky", d)
        pg.screenshot(path=OUT + "final-canli-1440-%s.png" % tema)
        kontrol("E2 masaüstü (%s) taşma 0, hata yok" % tema, tasma(pg) == 0 and not errs, errs[:3])
        b.close()

    # ===== 320 px alt menü =====
    pg, errs, c, b = ac1(p, w=320, tema="koyu")
    s = pg.evaluate("[...document.querySelectorAll('#nav-v4 .nv4-k')].filter(e=>e.checkVisibility()).map(e=>{const b=e.closest('button');return e.scrollWidth<=b.clientWidth+1})")
    kontrol("O3 320 px: alt menü yazıları düğmeye sığar", s and all(s), s)
    b.close()

    # ===== F4 / F1 Academy kaynak durumu =====
    pg, errs, c, b = yeni(p, "2026-12-03T10:00:00Z", w=390, tema="koyu")
    pg.route(re.compile(r"https://en\.wikipedia\.org/"), wiki)
    pg.goto(URL + "?nav=v4"); ilerle(pg, 10)
    tik(pg, "#nv4-kesfet", 4); tik(pg, "#cx4-seriler", 8)
    kd = pg.evaluate("[...document.querySelectorAll('[data-kf4-dogrulama]')].filter(e=>e.checkVisibility()).map(e=>e.dataset.kf4Dogrulama)")
    f4veri = pg.evaluate("(document.getElementById('kf4-s-f4it')||{}).textContent||''")
    kontrol("F1 kartlar: DOĞRULANMADI yalnız F4 İtalya / F1 Academy'de (veri varsa), F2/F3'te yok",
            not any(k in ("f2", "f3") for k in kd) and (("f4it" in kd) or ("alınamadı" in f4veri)), [kd, f4veri[:80]])
    pg.click("[data-kf4-seri='f4it']"); ilerle(pg, 4)
    det = metin(pg, "#kf4-detay")
    kontrol("F2 F4 ayrıntısı: veri varsa kaynak durumu açıkça yazılır, yoksa uydurma veri yok",
            ("KAYNAK DURUMU: DOĞRULANMADI" in det and "resmî seri tablosuyla karşılaştırılmadı" in det) or "Uydurma veri gösterilmez" in det, det[:300])
    pg.click("[data-kf4-kapat]"); ilerle(pg, 2); pg.click("[data-kf4-seri='f2']"); ilerle(pg, 4)
    kontrol("F3 F2 ayrıntısında doğrulanmadı uyarısı yok", "DOĞRULANMADI" not in metin(pg, "#kf4-detay"))
    b.close()

    # ===== 4.0.0: varsayılan v4 + eski v3 geri dönüş seçeneği =====
    os.environ["F1_V3_SABITLE"] = "0"
    pg, errs, c, b = yeni(p, NOW1, w=390, tema="koyu")
    pg.goto(URL); ilerle(pg, 8)
    kontrol("G2 4.0.0: bayraksız açılış v4 (varsayılan anahtar açık), önizleme çipi yok", pg.evaluate("document.documentElement.dataset.v4") == "1" and "var __V4_VARSAYILAN = true;" in open("../index.html", encoding="utf-8").read() and pg.locator("#nv4-onizleme").count() == 0)
    _sv = re.search(r'name="app-version" content="([^"]+)"', open("../index.html", encoding="utf-8").read()).group(1)   # 4.0.1'den beri sabit sayı yerine dosyadaki sürüm (en az 4.0.x)
    kontrol("G4 açılan sürüm index.html ile aynı (%s, 4.0.x)" % _sv, pg.evaluate("document.querySelector('meta[name=app-version]').content") == _sv and _sv.startswith("4.0."))
    pg.goto(URL + "?nav=v3"); ilerle(pg, 8)
    kontrol("V1 eski görünüm (v3): polish-v4 etkisiz (gövde kenar boşluğu 16 px, SPRINT etiketi v3 kırmızısında)", not pg.evaluate("document.documentElement.hasAttribute('data-v4')") and pg.evaluate("getComputedStyle(document.body).paddingLeft") == "16px" and pg.evaluate(KIRMIZI_JS, ".bg-sprint") != [])
    kontrol("V2 eski görünümde ÖNİZLEME çipi yok, JS hatası yok", pg.locator("#nv4-onizleme").count() == 0 and not errs, errs[:3])
    b.close()
    k = subprocess.run([sys.executable, "araclar/surum_esitle.py", "--kontrol"], capture_output=True, text=True)
    kontrol("G3 sürüm + önbellek uyumlu (app-version, ?v=, sw.js VERSION, PRECACHE)", k.returncode == 0, k.stdout[-300:])

print("TOPLAM %d/%d" % (sum(L.SONUC), len(L.SONUC)))
sys.exit(0 if all(L.SONUC) else 1)
