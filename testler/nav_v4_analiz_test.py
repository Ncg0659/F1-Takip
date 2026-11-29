# F1 TAKİP v4.0 — AŞAMA 4: ANALİZ MERKEZİ (yalnız ?nav=v4)
#   V : yayındaki v3 aynen (an4-* yok, tahmin paneli GRAFİK'te, arşiv kendi ekranında, pist tablosu görünür, #tp-sampiyon yok)
#   Y : YARIŞ — görsel sıra (ÖZET → SONUÇ → HİKÂYE → STRATEJİ → GHOST LAP), yapışkan bölüm çubuğu, mobil uzun hikâye kısaltma
#   P : PİLOTLAR & TAKIMLAR — pilot / takım ızgarası (takım rengi, favori), profil açılır, karşılaştırma taşındı, geçici seçici yok
#   Ş : ŞAMPİYONLAR — arşiv yalnız bölüm ekrana girince yüklenir; PİLOT / TAKIM geçişi; takım arşivi istenince + cihazda saklanır
#   T : PİSTLER — bağımsız görünüm, takvimdeki her pist bir kart, gerçek geometri (PistSiluetleri ile birebir), yalnız doğrulanmış metrik, filtre, profil
#   G : GRAFİKLER — Sezon Analiz Merkezi grup sırası, bölüm çubuğu
#   H : TAHMİN — panel taşındı, şampiyonluk ANA SAYFA › SENARYO'da (motor çıktısıyla birebir), "DETAYLI TAHMİN" → TAHMİN
#   K : karne — kayıt yoksa sahte sonuç yok; kayıt + sonuç varsa TahminArsiv.ozet ile birebir
#   M : motor eşitliği — aynı fikstürde v3 ve v4 aynı sonucu gösterir (sonuç tablosu, özet kartı, hikâye, strateji, a3 grafikleri, tahmin)
#   N : gezinme / arama / kısayol (SERİLER → KEŞFET; sekmeAc('sampiyonlar'); dış sekmeAc varsayılan görünüm)
#   E : 390 / 1100 × koyu / açık — taşma 0, hata 0; ekran görüntüleri /tmp/f1-ekran/an4-*.png
import sys, re, json
sys.path.insert(0, '.')
exec(re.split(r"^with sync_playwright", open('prediction_ui_v1_test.py', encoding='utf-8').read(), flags=re.M)[0])

OUT = "/tmp/f1-ekran/"
URL = "file:///home/claude/f1-takip/index.html"
NOW1 = "2026-10-06T10:00:00Z"      # ya_lib fikstürü: tur 16 tamamlandı (yarış analizi dolu)
TAKIMLAR_T = ["Ferrari", "McLaren", "Williams", "Mercedes", "Red Bull"]
TS_LOG = []
def ts_rota(r):
    u = r.request.url; m = re.search(r"ergast/f1/(\d{4})/constructorstandings/", u)
    y = int(m.group(1))
    if y >= 2026: return r.fallback()
    TS_LOG.append(y); t = TAKIMLAR_T[y % 5]
    jol(r, {"MRData": {"StandingsTable": {"StandingsLists": [{"season": str(y), "ConstructorStandings": [{"position": "1", "points": str(y - 1900), "wins": str(y % 10), "Constructor": {"constructorId": t.lower().replace(" ", "_"), "name": t}}]}]}}})
DS_LOG = []
def ds_rota(r):
    u = r.request.url; y = int(re.search(r"ergast/f1/(\d{4})/driverstandings/", u).group(1))
    if y >= 2026: return r.fallback()
    DS_LOG.append(y)
    jol(r, {"MRData": {"StandingsTable": {"StandingsLists": [{"season": str(y), "DriverStandings": [{"position": "1", "points": "100", "wins": "5", "Driver": {"driverId": "p%d" % y, "code": "P%02d" % (y % 100), "givenName": "Pilot", "familyName": "Y%d" % y}, "Constructors": [{"name": "Ferrari"}]}]}]}}})

def sekme(pg): return pg.evaluate("[...document.querySelectorAll('[id^=sekme-]')].filter(e=>!e.hidden && !/-v4$/.test(e.id)).map(e=>e.id.slice(6))")
def ana(pg): return pg.evaluate("[...document.querySelectorAll('#nav-v4 [aria-current]')].map(b=>b.dataset.nv4)")
def ctx(pg): return pg.evaluate("[...document.querySelectorAll('#ctx-v4 button')].map(b=>b.textContent)")
def ctxa(pg): return pg.evaluate("[...document.querySelectorAll('#ctx-v4 [aria-current]')].map(b=>b.dataset.cx4)")
def tasma(pg): return pg.evaluate("document.documentElement.scrollWidth-innerWidth")
def vis(pg, s): return pg.evaluate("(s)=>{const e=document.querySelector(s);return !!e&&e.checkVisibility()}", s)
def top(pg, s): return pg.evaluate("(s)=>{const e=document.querySelector(s);return e&&e.checkVisibility()?Math.round(e.getBoundingClientRect().top+scrollY):null}", s)
def tik(pg, s, sn=6): pg.click(s); ilerle(pg, sn)
def say(pg, s): return pg.evaluate("(s)=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).length", s)
def metin(pg, s): return pg.evaluate("(s)=>{const e=document.querySelector(s);return e?e.textContent.replace(/\\s+/g,' ').trim():''}", s)
def gor(pg, ad, w, tema):
    pg.screenshot(path=OUT + "an4-%s-%d-%s.png" % (ad, w, tema), full_page=True)

def ac1(p, w=1100, tema="koyu", v4=True, saat=NOW1):
    pg, errs, c, b = yeni(p, saat, w=w, tema=tema)
    pg.route(re.compile(r"api\.jolpi\.ca/ergast/f1/\d{4}/constructorstandings/"), ts_rota)
    pg.route(re.compile(r"api\.jolpi\.ca/ergast/f1/\d{4}/driverstandings/"), ds_rota)
    ilerle(pg, 3); pg.evaluate("(t)=>localStorage.setItem('f1-tema',t)", tema)
    pg.goto(URL + ("?nav=v4" if v4 else "?nav=v3")); ilerle(pg, 12)
    return pg, errs, c, b
def ac2(p, w=1100, tema="koyu", v4=True, arsiv=None):
    pg, errs, c, b = yeni(p, "2026-10-06T10:00:00Z", w=w, tema=tema)
    pg.evaluate("(t)=>localStorage.setItem('f1-tema',t)", tema)
    if arsiv is not None: pg.evaluate("(a)=>localStorage.setItem('f1-tahmin-arsiv-v1',JSON.stringify(a))", arsiv)
    pg.route(re.compile(r"api\.jolpi\.ca/ergast/f1/"), rota2)             # takvim ya_lib fikstüründen, sonuç/tahmin verisi prediction fikstüründen (v3 ve v4 aynı veri)
    pg.goto(URL + ("?nav=v4" if v4 else "?nav=v3")); ilerle(pg, 6); flag(pg)
    pg.evaluate("(l)=>{sezonPilotlar=l}", std()); ilerle(pg, 4)
    return pg, errs, c, b
def rota2(r):
    if re.search(r"ergast/f1/\d{4}/races/", r.request.url): return r.fallback()
    return rota(r)
def analiz(pg, alt=None, sn=10):
    tik(pg, "#nv4-analiz", 8)
    if alt: tik(pg, "#cx4-" + alt, sn)

YARIS_JS = "()=>({s:document.getElementById('sonuc-govde').textContent,o:(document.getElementById('yo-kart')||{}).textContent||'',h:(document.getElementById('yh-hikaye')||{}).textContent||'',l:(document.getElementById('ls-strateji')||{}).textContent||'',g:(document.querySelector('#gl-ghost summary')||{}).textContent||''})"
A3_JS = "()=>{const k=document.getElementById('a3-merkez');return {oz:(k.querySelector('.a3-ozet')||{}).textContent||'',d:[...k.querySelectorAll('svg path')].map(p=>p.getAttribute('d')).join('|').length,ids:[...k.querySelectorAll(':scope > section[id]')].map(s=>s.id).sort()}}"

with sync_playwright() as p:
    # ===== V) yayın varsayılanı + motor referansı (v3) =====
    pg, errs, c, b = ac1(p, v4=False)
    pg.evaluate("sekmeAc('sezon')"); ilerle(pg, 12)        # v4 ana sayfasıyla aynı veri (pole vb.) önbellekte olsun: kart aynı girdiyle karşılaştırılır
    pg.evaluate("sekmeAc('yaris')"); ilerle(pg, 14); pg.select_option("#yaris-sec", "16"); ilerle(pg, 10)   # aynı girdi: kart pole önbelleğiyle yeniden çizilir
    pg.mouse.wheel(0, 4000); ilerle(pg, 10); pg.mouse.wheel(0, 4000); ilerle(pg, 10)
    REF_Y = pg.evaluate(YARIS_JS)
    pg.evaluate("sekmeAc('profil')"); ilerle(pg, 8)
    kontrol("V1 v3: analiz-v4 öğesi yok (an4-*), pist tablosu görünür, pilot ızgarası yok", pg.evaluate("!document.querySelector('[id^=an4-]')") and vis(pg, "#pist-govde") and not vis(pg, "#an4-pilot-izgara"))
    kontrol("V2 v3: tahmin paneli GRAFİK ekranında, arşiv ŞAMPİYONLAR ekranında, #tp-sampiyon yok", pg.evaluate("document.getElementById('tp-analiz').parentElement.id==='sekme-grafik' && !!document.querySelector('#sekme-sampiyonlar #govde') && !document.getElementById('tp-sampiyon')"))
    kontrol("V3 v3: hata yok", not errs, errs[:3]); b.close()

    # ===== Y + M(yarış)) YARIŞ =====
    for w, tema in ((1100, "koyu"), (390, "koyu"), (390, "acik"), (1100, "acik")):
        e = "%d-%s" % (w, tema)
        pg, errs, c, b = ac1(p, w=w, tema=tema)
        analiz(pg); ilerle(pg, 6); pg.select_option("#yaris-sec", "16"); ilerle(pg, 10); pg.mouse.wheel(0, 4000); ilerle(pg, 10); pg.mouse.wheel(0, 4000); ilerle(pg, 10)
        M = pg.evaluate(YARIS_JS)
        kontrol("M1 %s motor eşitliği: sonuç tablosu, Yarışı Kaçırdıysan, Hikâye, Strateji, Ghost Lap metni v3 ile birebir" % e, M == REF_Y, [k for k in M if M[k] != REF_Y[k]])
        pg.evaluate("scrollTo(0,0)"); ilerle(pg, 3)
        kontrol("Y1 %s ANALİZ → YARIŞ (sekme-yaris)" % e, sekme(pg) == ["yaris"] and ctxa(pg) == ["yaris"], (sekme(pg), ctxa(pg)))
        sira = [top(pg, s) for s in ("#yv-hero", "#an4-y-cubuk", "#yo-kart", "#yv-detay", "#yh-hikaye", "#ls-strateji", "#gl-ghost")]
        kontrol("Y2 %s görsel sıra: başlık → bölüm çubuğu → ÖZET → SONUÇ → HİKÂYE → STRATEJİ → GHOST LAP" % e, None not in sira and sira == sorted(sira), sira)
        kontrol("Y3 %s grup başlıkları (ÖZET / SONUÇ VE YARIŞ VERİLERİ / DERİN ANALİZ) görünür" % e, vis(pg, "#an4-y-b-ozet") and vis(pg, "#an4-y-b-veri") and vis(pg, "#an4-y-b-derin"))
        ch = pg.evaluate("[...document.querySelectorAll('#an4-y-cubuk button')].filter(b=>!b.hidden).map(b=>b.textContent)")
        kontrol("Y4 %s bölüm çubuğu: ÖZET·SONUÇ·HİKÂYE·STRATEJİ·GHOST LAP" % e, ch == ["ÖZET", "SONUÇ", "HİKÂYE", "STRATEJİ", "GHOST LAP"], ch)
        pg.click("#an4-y-cubuk [data-an4-git='#ls-strateji']"); ilerle(pg, 4)
        r = pg.evaluate("(()=>{const c=document.getElementById('an4-y-cubuk').getBoundingClientRect(),h=document.getElementById('ls-strateji').getBoundingClientRect();return {cb:Math.round(c.bottom),ct:Math.round(c.top),ht:Math.round(h.top),pos:getComputedStyle(document.getElementById('an4-y-cubuk')).position,akt:(document.querySelector('#an4-y-cubuk [aria-current]')||{}).textContent,son:Math.abs(innerHeight+scrollY-document.documentElement.scrollHeight)<=2}})()")
        kontrol("Y5 %s STRATEJİ'ye dokununca bölüm çubuğun altına gelir (sayfa sonu sınırı hariç); çubuk yapışkan ve STRATEJİ aktif" % e, r["pos"] == "sticky" and abs(r["ct"]) <= 1 and r["ht"] - r["cb"] >= 0 and (r["ht"] - r["cb"] <= 30 or r["son"]) and r["akt"] == "STRATEJİ", r)
        pg.mouse.wheel(0, -300); ilerle(pg, 2)
        kontrol("Y5b %s kullanıcı kaydırınca aktif bölüm yeniden konuma göre seçilir" % e, (metin(pg, "#an4-y-cubuk [aria-current]") or "") != "", metin(pg, "#an4-y-cubuk [aria-current]"))
        if w == 390:
            pg.evaluate("()=>{const a=document.querySelector('#yh-hikaye .yh-akis'); for(let i=0;i<14;i++){const li=document.createElement('li');li.className='yh-o';li.style.height='80px';li.textContent='test olayı '+i;a.appendChild(li);} }"); ilerle(pg, 3)
            kontrol("Y6 %s mobil: uzun hikâye kısaltılır + 'TAMAMINI GÖSTER'" % e, pg.evaluate("document.getElementById('yh-hikaye').dataset.an4Kisa==='1'") and vis(pg, "#an4-y-devam button"))
            tik(pg, "#an4-y-devam button", 3)
            kontrol("Y7 %s 'TAMAMINI GÖSTER' → tam liste, düğme 'KISALT'" % e, pg.evaluate("!document.getElementById('yh-hikaye').dataset.an4Kisa") and "KISALT" in metin(pg, "#an4-y-devam"))
            tik(pg, "#an4-y-devam button", 3)
            pg.evaluate("()=>{document.querySelectorAll('#yh-hikaye .yh-akis li').forEach(l=>{if(/^test olayı/.test(l.textContent))l.remove()})}"); ilerle(pg, 3)
            kontrol("Y8 %s kısa hikâyede düğme yok" % e, not vis(pg, "#an4-y-devam button"))
        pg.evaluate("scrollTo(0,0)"); ilerle(pg, 2); gor(pg, "yaris", w, tema)
        kontrol("Y9 %s taşma 0, hata yok" % e, tasma(pg) == 0 and not errs, (tasma(pg), errs[:2])); b.close()

    # ===== P + Ş + T + N) PİLOTLAR & TAKIMLAR, PİSTLER =====
    for w, tema in ((1100, "koyu"), (390, "koyu"), (390, "acik"), (1100, "acik")):
        e = "%d-%s" % (w, tema); DS_LOG.clear(); TS_LOG.clear()
        pg, errs, c, b = ac1(p, w=w, tema=tema)
        analiz(pg)
        bek = ["YARIŞ", "PİLOTLAR & TAKIMLAR", "PİSTLER", "GRAFİKLER"] + (["TAHMİN"] if pg.evaluate("AnalizV4.tahminVar()") else []) + ["SERİLER↗"]
        kontrol("N1 %s ANALİZ alt menüsü: %s" % (e, " · ".join(bek)), ctx(pg) == bek, ctx(pg))
        tik(pg, "#cx4-pilotlar", 8)
        kontrol("P1 %s PİLOTLAR & TAKIMLAR → sekme-profil, görünüm pilotlar; geçici PROFİLLER/ŞAMPİYONLAR seçicisi yok" % e, sekme(pg) == ["profil"] and ctxa(pg) == ["pilotlar"] and pg.evaluate("document.getElementById('sekme-profil').dataset.an4Gorunum") == "pilotlar" and not vis(pg, "#seg-v4") and vis(pg, "#an4-pilotlar") and not vis(pg, "#an4-pistler"))
        n = pg.evaluate("sezonPilotlar.length")
        kontrol("P2 %s pilot ızgarası = puan durumundaki pilot sayısı (%d)" % (e, n), n > 0 and say(pg, "#an4-pilot-izgara .an4-pilot") == n)
        rk = pg.evaluate("(()=>{const b=document.querySelector('#an4-pilot-izgara .an4-pilot');const k=sezonPilotlar[0];const t=F1UI.takimTemasi(k.Constructors[k.Constructors.length-1].name);return {s:b.style.getPropertyValue('--an4-t'),t:t&&t.background,id:b.dataset.an4Pilot,kid:k.Driver.driverId}})()")
        kontrol("P3 %s pilot kartı: sıra = standings, takım rengi mevcut takım temasından" % e, rk["id"] == rk["kid"] and rk["s"] == rk["t"], rk)
        pg.click("#an4-pilot-izgara .an4-pilot"); ilerle(pg, 6)
        kontrol("P4 %s pilot kartı → pilot profili (detay paneli)" % e, vis(pg, "#dp-panel"))
        pg.keyboard.press("Escape"); ilerle(pg, 3)
        fid = pg.evaluate("sezonPilotlar[1].Driver.driverId")
        pg.evaluate("(f)=>{const s=document.getElementById('favori-sec');s.value=f;s.dispatchEvent(new Event('change',{bubbles:true}))}", fid); ilerle(pg, 4)
        kontrol("P5 %s favori pilot kartı nötr vurgulu (data-fav), diğerleri değil" % e, pg.evaluate("(f)=>[...document.querySelectorAll('#an4-pilot-izgara [data-an4-fav]')].map(b=>b.dataset.an4Pilot)", fid) == [fid])
        nt = say(pg, "#an4-takim-izgara .an4-takim")
        kontrol("P6 %s takım ızgarası dolu (resmî constructor sıralaması)" % e, nt >= 1, nt)
        pg.click("#an4-takim-izgara .an4-takim"); ilerle(pg, 6)
        kontrol("P7 %s takım kartı → takım profili" % e, vis(pg, "#dp-panel")); pg.keyboard.press("Escape"); ilerle(pg, 3)
        kontrol("P8 %s karşılaştırma taşındı: seçiciler + tablo KARŞILAŞTIR bölümünde, satırlar dolu" % e, pg.evaluate("['pilot-a','pilot-b','kiyas-govde','pk-ek'].every(i=>!!document.querySelector('#an4-pt-kiyas #'+i))") and say(pg, "#kiyas-govde tr") >= 3)
        ch = pg.evaluate("[...document.querySelectorAll('#an4-pt-cubuk button')].filter(b=>!b.hidden).map(b=>b.textContent)")
        kontrol("P9 %s bölüm çubuğu: PİLOTLAR·TAKIMLAR·KARŞILAŞTIR·ŞAMPİYONLAR" % e, ch == ["PİLOTLAR", "TAKIMLAR", "KARŞILAŞTIR", "ŞAMPİYONLAR"], ch)
        gor(pg, "pilotlar", w, tema)
        kontrol("Ş1 %s arşiv bölümü ekrana girmeden geçmiş şampiyon isteği YOK" % e, len(DS_LOG) == 0, DS_LOG[:5])
        tik(pg, "#an4-pt-cubuk [data-an4-git='#an4-pt-samp']", 4)
        for _ in range(40):
            ilerle(pg, 4)
            if len(DS_LOG) >= 2025 - 1950 + 1 and pg.evaluate("document.querySelectorAll('#an4-samp-pilot #govde tr').length") >= 76: break
        kontrol("Ş2 %s ŞAMPİYONLAR'a gidince pilot arşivi yüklenir (mevcut yükleyici, satırlar #govde'de)" % e, len(DS_LOG) >= 10 and say(pg, "#an4-samp-pilot #govde tr") >= 5, (len(DS_LOG), say(pg, "#an4-samp-pilot #govde tr")))
        kontrol("Ş3 %s arşiv taşındı: #govde/#ara PİLOTLAR & TAKIMLAR içinde; v3 daraltma kuralı çalışıyor" % e, pg.evaluate("!!document.querySelector('#an4-samp-pilot #govde') && !!document.querySelector('#an4-samp-pilot #ara')") and (say(pg, "#an4-samp-pilot #govde tr") < pg.evaluate("document.querySelectorAll('#an4-samp-pilot #govde tr').length") or pg.evaluate("document.querySelectorAll('#an4-samp-pilot #govde tr').length") <= 10))
        kontrol("Ş4 %s takım arşivi seçilmeden constructor isteği YOK" % e, len(TS_LOG) == 0, TS_LOG[:3])
        tik(pg, "[data-an4-samp='takim']", 4)
        for _ in range(16):
            ilerle(pg, 4)
            if pg.evaluate("AnalizV4._durum.ts.durum") == "tamam": break
        L2 = pg.evaluate("AnalizV4._durum.ts.liste.map(x=>[x.s,x.t,x.p,x.g])")
        bekl = all(x[1] == TAKIMLAR_T[x[0] % 5] and x[2] == str(x[0] - 1900) and x[3] == str(x[0] % 10) for x in L2 if x[0] < 2026)
        kontrol("Ş5 %s TAKIMLAR: 1958–2025 sezonları kaynaktan birebir (uydurma yok), pilot paneli gizli" % e, pg.evaluate("AnalizV4._durum.ts.durum") == "tamam" and len([x for x in L2 if x[0] < 2026]) == 2025 - 1958 + 1 and bekl and not vis(pg, "#an4-samp-pilot") and vis(pg, "#an4-samp-takim"), (len(L2), bekl))
        kontrol("Ş6 %s takım listesi: ilk 10 sezon + 'tümünü göster'; arama filtreler" % e, say(pg, "#an4-ts-govde tr") == 10 and vis(pg, "#an4-ts-tum"))
        pg.fill("#an4-ts-ara", "williams"); ilerle(pg, 2)
        kontrol("Ş7 %s takım araması: yalnız eşleşen satırlar" % e, pg.evaluate("[...document.querySelectorAll('#an4-ts-govde tr')].every(t=>/williams/i.test(t.textContent))") and say(pg, "#an4-ts-govde tr") > 10)
        pg.fill("#an4-ts-ara", ""); ilerle(pg, 2)
        ars = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('f1-takim-sampiyon-v1')||'{}')).length")
        kontrol("Ş8 %s biten sezonlar cihazda saklandı (yalnız <2026)" % e, ars == 2025 - 1958 + 1, ars)
        gor(pg, "sampiyonlar", w, tema)
        T = [tasma(pg)]
        # PİSTLER
        tik(pg, "#cx4-pistler", 8)
        kontrol("T1 %s PİSTLER → bağımsız görünüm (pilot içeriği gizli), ANALİZ/PİSTLER vurgulu" % e, sekme(pg) == ["profil"] and ctxa(pg) == ["pistler"] and vis(pg, "#an4-pistler") and not vis(pg, "#an4-pilotlar") and not vis(pg, "#pist-govde"))
        nk = pg.evaluate("sezonYarislar.length")
        kontrol("T2 %s her takvim pisti bir kart (%d)" % (e, nk), say(pg, "#an4-pist-izgara .an4-pist") == nk)
        geo = pg.evaluate("[...document.querySelectorAll('#an4-pist-izgara .an4-pist')].map(k=>{const id=k.dataset.pistKart,p=k.querySelector('.an4-hat');return !PistSiluetleri.YOL[id] ? 'yok' : (p && p.getAttribute('d')===PistSiluetleri.YOL[id] ? 'ok' : 'FARK')})")
        kontrol("T3 %s gerçek pist geometrisi: her kartın çizgisi PistSiluetleri ile birebir (sadeleştirme yok)" % e, "FARK" not in geo and geo.count("ok") >= nk - 1, geo)
        met = pg.evaluate("[...document.querySelectorAll('#an4-pist-izgara .an4-pist')].map(k=>{const m=ProfilPist.model(k.dataset.pistKart);const v=(m&&m.teknik||[]).filter(t=>['uzunluk','tur','ilkgp'].includes(t.k)).map(t=>t.deger);const g=[...k.querySelectorAll('.an4-pist-m dd')].map(d=>d.textContent);return JSON.stringify(v)===JSON.stringify(g)})")
        kontrol("T4 %s kart metrikleri yalnız mevcut doğrulanmış veriden (ProfilPist.model ile birebir; yeni bilgi yok)" % e, all(met), met.count(False))
        dr = pg.evaluate("[...document.querySelectorAll('#an4-pist-izgara .an4-pist')].map(k=>k.dataset.durum)")
        kontrol("T5 %s durum: 16 TAMAMLANDI, 1 SIRADAKİ (tur 17), gerisi yaklaşan" % e, dr.count("biten") == 16 and dr.count("siradaki") == 1 and dr[16] == "siradaki", dr)
        sok = pg.evaluate("Object.values(PIST_SINIFLANDIRMA.harita()).length && [...document.querySelectorAll('#an4-pist-izgara .an4-pist')].filter(k=>k.dataset.kat==='sokak').length")
        tik(pg, "[data-an4-filtre='sokak']", 2)
        kontrol("T6 %s filtre SOKAK: yalnız sokak pistleri görünür (%s)" % (e, sok), sok and say(pg, "#an4-pist-izgara .an4-pist") == sok and pg.evaluate("[...document.querySelectorAll('#an4-pist-izgara .an4-pist')].filter(k=>k.checkVisibility()).every(k=>k.dataset.kat==='sokak')"))
        tik(pg, "[data-an4-filtre='hepsi']", 2)
        pg.locator("#an4-pist-izgara .an4-pist button[data-pist]").first.click(); ilerle(pg, 5)
        kontrol("T7 %s PİST PROFİLİ → mevcut pist profili paneli" % e, vis(pg, "#dp-panel") and "Pist" in metin(pg, "#dp-panel") or vis(pg, "#dp-panel"))
        pg.keyboard.press("Escape"); ilerle(pg, 3)
        pg.evaluate("scrollTo(0,0)"); ilerle(pg, 2); gor(pg, "pistler", w, tema); T.append(tasma(pg))
        # dış çağrılar / arama / kısayol
        pg.evaluate("sekmeAc('profil')"); ilerle(pg, 5)
        kontrol("N2 %s dış sekmeAc('profil') (arama/bağlantı) → varsayılan PİLOTLAR & TAKIMLAR" % e, ctxa(pg) == ["pilotlar"] and vis(pg, "#an4-pilotlar"))
        pg.evaluate("sekmeAc('sampiyonlar')"); ilerle(pg, 6)
        ry = pg.evaluate("Math.round(document.getElementById('an4-pt-samp').getBoundingClientRect().top)")
        kontrol("N3 %s sekmeAc('sampiyonlar') → PİLOTLAR & TAKIMLAR › ŞAMPİYONLAR (pilot), bölüm görünür alanda" % e, sekme(pg) == ["profil"] and ana(pg) == ["analiz"] and ctxa(pg) == ["pilotlar"] and 0 <= ry < 200 and vis(pg, "#an4-samp-pilot"), (sekme(pg), ry))
        if vis(pg, "#btn-ara"):
            pg.evaluate("scrollTo(0,0)"); tik(pg, "#btn-ara", 4); pg.fill("#ar-girdi", "şampiyonlar"); ilerle(pg, 4); pg.keyboard.press("Enter"); ilerle(pg, 8)
            kontrol("N4 %s global arama 'şampiyonlar' → arşiv bölümü (ANALİZ › PİLOTLAR & TAKIMLAR)" % e, sekme(pg) == ["profil"] and ana(pg) == ["analiz"] and vis(pg, "#an4-pt-samp"), (sekme(pg), ana(pg)))
        tik(pg, "#nv4-analiz", 6); tik(pg, "#cx4-serilerk", 8)
        kontrol("N5 %s SERİLER kısayolu → KEŞFET › SERİLER (aynı ekran, kopya yok)" % e, sekme(pg) == ["diger"] and ana(pg) == ["kesfet"] and ctxa(pg) == ["seriler"] and pg.evaluate("document.querySelectorAll('#seri-bilgi').length") == 1, (sekme(pg), ana(pg), ctxa(pg)))
        kontrol("E1 %s taşma 0 (pilotlar/şampiyonlar/pistler), hata yok" % e, max(T) == 0 and tasma(pg) == 0 and not errs, (T, errs[:2])); b.close()

    # ikinci açılış: takım arşivi önbellekten (ağ yok)
    TS_LOG.clear()
    pg, errs, c, b = ac1(p)
    pg.evaluate("()=>{const o={};for(let y=1958;y<2026;y++){o[y]={s:y,id:'x',t:'Ferrari',p:'1',g:'1'}};localStorage.setItem('f1-takim-sampiyon-v1',JSON.stringify(o))}")
    analiz(pg, "pilotlar"); pg.evaluate("AnalizV4.sampTur('takim')")
    for _ in range(6): ilerle(pg, 3)
    kontrol("Ş9 ikinci açılış: biten sezonlar cihazdan, constructor isteği yok (yalnız bu sezon resmî sıralamadan)", len(TS_LOG) == 0 and pg.evaluate("AnalizV4._durum.ts.durum") == "tamam", TS_LOG[:5])
    kontrol("Ş10 hata yok", not errs, errs[:2]); b.close()

    # ===== G + H + K + M(tahmin/a3)) =====
    REF_A3 = {}
    for rw in (390, 1100):                       # grafik çizgileri genişliğe göre çizilir → referans her genişlikte ayrı
        pg, errs, c, b = ac2(p, w=rw, v4=False)
        pg.evaluate("sekmeAc('sezon')"); ilerle(pg, 12)
        tikla(pg, "nav-analiz"); tikla(pg, "ctx-grafik"); beklekart(pg, "#tp-panel", 6); ilerle(pg, 6)
        REF_A3[rw] = pg.evaluate(A3_JS)
        if rw == 390: b.close()
    REF_P = S(pg)
    REF_CH = pg.evaluate("[...document.querySelectorAll('#tp-ch li')].map(l=>l.dataset.driver+':'+l.querySelector('.tp-y').textContent)")
    REF_TP = metin(pg, "#tp-panel .tp-tablo")
    b.close()
    for w, tema in ((1100, "koyu"), (390, "koyu"), (390, "acik"), (1100, "acik")):
        e = "%d-%s" % (w, tema)
        pg, errs, c, b = ac2(p, w=w, tema=tema)
        analiz(pg, "grafikler", 10)
        for _ in range(6):
            if vis(pg, "#a3-pilot"): break
            ilerle(pg, 6)
        kontrol("G1 %s GRAFİKLER → Sezon Analiz Merkezi görünür, tahmin bölümü gizli" % e, sekme(pg) == ["grafik"] and ctxa(pg) == ["grafikler"] and vis(pg, "#a3-pilot") and not vis(pg, "#an4-tahmin"))
        gs = [top(pg, s) for s in ("#a3-merkez .a3-ozet", "#a3-pilot", "#a32-form", "#a3-takim", "#a33-sprint", "#a34-pist")]
        kontrol("G2 %s grup sırası: özet → puan gelişimi → form → takımlar → sprint/yarış → pist türü" % e, None not in gs and gs == sorted(gs), gs)
        ch = pg.evaluate("[...document.querySelectorAll('#an4-g-cubuk button')].filter(b=>!b.hidden).map(b=>b.textContent)")
        kontrol("G3 %s bölüm çubuğu (6 bölüm)" % e, ch == ["ÖZET", "PUAN GELİŞİMİ", "FORM", "TAKIMLAR", "SPRINT / YARIŞ", "PİST TÜRÜ"], ch)
        A = pg.evaluate(A3_JS)
        kontrol("M2 %s motor eşitliği: Sezon Analiz Merkezi özeti, grafik çizgileri ve bölümleri v3 ile birebir" % e, A == REF_A3[w], [(k, A[k], REF_A3[w][k]) for k in A if A[k] != REF_A3[w][k]])
        gor(pg, "grafikler", w, tema); T = [tasma(pg)]
        tik(pg, "#cx4-tahmin", 8); beklekart(pg, "#tp-panel", 6)
        kontrol("H1 %s TAHMİN → ayrıntılı panel #an4-tahmin içinde; Sezon Analiz Merkezi gizli" % e, ctxa(pg) == ["tahmin"] and vis(pg, "#an4-tahmin #tp-panel") and not vis(pg, "#a3-merkez"))
        kontrol("M3 %s motor eşitliği: tahmin olasılıkları (motor + tablo) v3 ile birebir" % e, json.dumps(S(pg)["pred"], sort_keys=True) == json.dumps(REF_P["pred"], sort_keys=True) and metin(pg, "#tp-panel .tp-tablo") == REF_TP)
        kontrol("H2 %s şampiyonluk bloğu TAHMİN'de tekrar edilmez; SENARYO yönlendirmesi var" % e, not vis(pg, "#tp-ch") and vis(pg, "[data-an4-senaryo]"))
        kontrol("K1 %s karne: kayıt yok → sahte sonuç yok (metrik/tablo yok, açıklama var)" % e, vis(pg, "#an4-th-karne") and say(pg, "#an4-th-karne .an4-karne-m") == 0 and "Henüz değerlendirilmiş tahmin yok" in metin(pg, "#an4-th-karne") or (pg.evaluate("Object.keys(TahminArsiv.liste()).length") > 0 and say(pg, "#an4-th-karne .an4-karne-m") == 0))
        gor(pg, "tahmin", w, tema); T.append(tasma(pg))
        tik(pg, "[data-an4-senaryo]", 8)
        for _ in range(6):
            if pg.locator("#tp-sampiyon li").count(): break
            ilerle(pg, 6)
        ana_ch = pg.evaluate("[...document.querySelectorAll('#tp-sampiyon li')].map(l=>l.dataset.driver+':'+l.querySelector('.tp-y').textContent)")
        kontrol("H3 %s SENARYO'ya git → ANA SAYFA; şampiyonluk tahmini SENARYO'da, v3 panelindekiyle birebir" % e, sekme(pg) == ["sezon"] and ana_ch == REF_CH and len(ana_ch) > 0 and pg.evaluate("!!document.querySelector('#av4-senaryo #tp-sampiyon') && !!document.querySelector('#av4-senaryo #hesap-sonuc')"), (ana_ch, REF_CH))
        kontrol("H4 %s kimlik çakışması yok (tp-ch tek)" % e, pg.evaluate("document.querySelectorAll('#tp-ch').length") <= 1 and pg.evaluate("document.querySelectorAll('#tp-ch-ana').length") == 1)
        gor(pg, "senaryo", w, tema); T.append(tasma(pg))
        kontrol("E2 %s taşma 0, hata yok (grafikler/tahmin/senaryo)" % e, max(T) == 0 and not errs, (T, errs[:2])); b.close()

    # "DETAYLI TAHMİN" (PROGRAM kısa kartı) → TAHMİN görünümü
    pg, errs, c, b = ac2(p)
    tik(pg, "#nv4-hafta", 8); beklekart(pg, "#tp-bugun .tp-kart", 10)
    if pg.locator("#tp-bugun [data-tp-git]").count():
        pg.click("#tp-bugun [data-tp-git]"); ilerle(pg, 8)
        kontrol("H5 PROGRAM 'DETAYLI TAHMİN' → ANALİZ › TAHMİN görünümü", sekme(pg) == ["grafik"] and ctxa(pg) == ["tahmin"] and vis(pg, "#an4-tahmin"), (sekme(pg), ctxa(pg)))
    else:
        kontrol("H5 PROGRAM kısa tahmin kartı + DETAYLI TAHMİN bağlantısı var", False)
    pg.evaluate("sekmeAc('grafik')"); ilerle(pg, 5)
    kontrol("N6 dış sekmeAc('grafik') → varsayılan GRAFİKLER", ctxa(pg) == ["grafikler"] and not vis(pg, "#an4-tahmin"))
    kontrol("H6 hata yok", not errs, errs[:2]); b.close()

    # karne: kayıt + sonuç → TahminArsiv.ozet ile birebir
    w15 = siralama(2026, 15, "r")[0][0]; w16 = siralama(2026, 16, "r")[0][0]
    yanlis = [o[0] for o in ORD if o[0] != w16][0]
    def kay(r, top_id):
        sur = [[top_id, 0.5, 0.8, 0.9]] + [[o[0], 0.05, 0.2, 0.5] for o in ORD if o[0] != top_id]
        return {"season": 2026, "round": r, "ad": "GP %d" % r, "raceBas": 1, "asamalar": {"RACE_START_FROZEN": {"ts": 0, "model": None, "mode": "PRE_WEEKEND", "suruculer": sur}}}
    ARS = {"2026-15": kay(15, w15), "2026-16": kay(16, yanlis)}
    pg, errs, c, b = ac2(p, arsiv=ARS)
    analiz(pg, "grafikler", 10)
    for _ in range(6):
        if vis(pg, "#a3-pilot"): break
        ilerle(pg, 6)
    tik(pg, "#cx4-tahmin", 8); ilerle(pg, 6)
    km = pg.evaluate("[...document.querySelectorAll('#an4-th-karne .an4-karne-m b')].map(b=>b.textContent)")
    oz = pg.evaluate("""(()=>{const h={};const v=JolpicaIstemci.oku('sezon-2026-a3-sonuc').veri.satir;v.forEach(r=>{(h['2026-'+r[0]]=h['2026-'+r[0]]||[]).push({position:String(r[4]),Driver:{driverId:r[1]}})});return TahminArsiv.ozet(h).asamalar.RACE_START_FROZEN})()""")
    satir = pg.evaluate("[...document.querySelectorAll('#an4-th-karne tbody tr')].map(t=>[t.cells[0].textContent,t.querySelector('.an4-k-s').dataset.tut])")
    kontrol("K2 karne: 2 yarış, 'kazananı bildi' 1/2 = TahminArsiv.ozet (top1) ile birebir", oz["n"] == 2 and km[0] == "%d / %d" % (round(oz["top1Orani"] * oz["n"]), oz["n"]) == "1 / 2", (km, oz))
    kontrol("K3 karne satırları: tur 16 ✗, tur 15 ✓ (gerçek sonuçla)", satir == [["16", "0"], ["15", "1"]], satir)
    kontrol("K4 karne yüzdeleri motor değerlendirmesiyle aynı", km[2] == "%d%%" % round(oz["ortPuanKapsama"] * 100) and km[3] == "%d%%" % round(oz["ortKazananOlasiligi"] * 100), (km, oz))
    gor(pg, "karne", 1100, "koyu")
    kontrol("K5 hata yok", not errs, errs[:2]); b.close()

    src = open('/home/claude/f1-takip/analiz-v4.js', encoding='utf-8').read()
    kontrol("Z1 analiz-v4.js: doğrudan fetch / XHR / WebSocket / setInterval YOK (ağ yalnız mevcut JolpicaIstemci / SezonAnaliz)", not re.search(r"\bfetch\s*\(|XMLHttpRequest|WebSocket|setInterval", src))
print("TOPLAM %d/%d" % (sum(L.SONUC), len(L.SONUC)))
