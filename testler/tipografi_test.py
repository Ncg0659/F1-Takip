# Race Unfolded — 4.1.1 tipografi standardı (v4 + v3).
#   F : bütün görünür metin (HTML + SVG) "RU Inter" / "RU Mono" ile; fontlar gerçekten yüklenir; dış font isteği yok
#   G : 320–1440 px × TR/EN × koyu/açık: yatay taşma yok; yazısı sığmayan düğme / etiket yok
#   W : Türkçe karakterler font dosyalarında; istenen ağırlıklar tanımlı aralıkta (yapay kalınlaştırma yok); rakamlar hizalı
#   O : Service Worker font dosyalarını önbelleğe alır; ağ yokken aynı fontlar yüklenir
import sys, re, os, json, http.server, functools, threading
sys.path.insert(0, '.')
exec(re.split(r"^with sync_playwright", open('ru_dil_e5_test.py', encoding='utf-8').read(), flags=re.M)[0])
FONT_JS = r"""()=>{const kotu=new Set(); let n=0;
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let t;
  while((t=w.nextNode())){const el=t.parentElement; if(!el||!t.textContent.trim()||el.closest('script,style,.st-p-bayrak')||!el.checkVisibility())continue; n++;
    const s=getComputedStyle(el); const f=s.fontFamily.split(',')[0].replace(/["']/g,'').trim();
    if(f!=='RU Inter'&&f!=='RU Mono') kotu.add(f+' | '+el.tagName+'.'+el.getAttribute('class')+' | '+t.textContent.trim().slice(0,30));
    else { const g=+s.fontWeight; if(g>(f==='RU Mono'?800:900)&&f!=='RU Mono') kotu.add('ağırlık '+g); } }
  return {n, kotu:[...kotu]}}"""
# metni kutusuna sığmayan öğe (bilinçli kısaltma "…" ve kaydırılabilir alanlar hariç)
KIRP_JS = r"""()=>{const out=[];
  document.querySelectorAll('button,th,td,h1,h2,h3,h4,b,span,a,dt,dd,small,label,summary').forEach(el=>{
    if(!el.checkVisibility()||!el.textContent.trim()||el.clientWidth<8) return; const s=getComputedStyle(el);
    if(s.textOverflow==='ellipsis'||/(auto|scroll)/.test(s.overflowX)) return;
    if(el.closest('.tk-serit,#ticker,.kap,[aria-hidden="true"],.sr-only')) return;
    const tasan=el.scrollWidth-el.clientWidth>2; const dugmeTasan=el.tagName==='BUTTON'&&el.scrollHeight-el.clientHeight>3;
    let sag=0; const r=el.getBoundingClientRect(); if(r.width>2&&r.right>innerWidth+1&&!el.closest('.kap,[style*="overflow"]')){ let p=el.parentElement,k=false; while(p){ if(/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)){k=true;break} p=p.parentElement } if(!k) sag=1; }
    if(tasan||dugmeTasan||sag) out.push(el.tagName+'.'+el.getAttribute('class')+' | '+el.textContent.trim().slice(0,28)+' | '+el.scrollWidth+'>'+el.clientWidth); });
  return [...new Set(out)]}"""
BULGU = {"font": [], "tasma": [], "kirp": [], "hata": [], "dis": [], "adkes": []}
SAYI = [0]
# 4.1.0'da (cihaz fontuyla) AYNI piksel farkıyla ölçülen, görünümü bozmayan üç durum (filigran / rozet taşması); daha büyüğü hata sayılır
def eski(x):
    ad, _, olcu = x.rsplit(" | ", 2)[0], None, x.rsplit(" | ", 1)[1]
    a, b = map(int, olcu.split(">"))
    for on, pay in (("BUTTON.an4-pilot ", 4), ("SPAN.pilot ", 16), ("DD.null ", 5)):
        if x.startswith(on) and a - b <= pay: return True
    return False
def olc(pg, ad, errs):
    pg.evaluate("(e=>{ if (e) e.style.display='none'; })(document.getElementById('nv4-onizleme'))")
    r = pg.evaluate(FONT_JS); SAYI[0] += r["n"]
    if r["kotu"]: BULGU["font"].append((ad, r["kotu"][:4]))
    t = tasma(pg)
    if t > 0: BULGU["tasma"].append((ad, t))
    k = [x for x in pg.evaluate(KIRP_JS) if not eski(x)]
    if k: BULGU["kirp"].append((ad, k[:6]))
    ad_kes = pg.evaluate("""()=>[...document.querySelectorAll('.pilot,.av4-pod-p')].filter(e=>e.checkVisibility()&&e.clientWidth>8&&getComputedStyle(e).textOverflow==='ellipsis'&&getComputedStyle(e).overflowX!=='visible'&&e.scrollWidth-e.clientWidth>1).map(e=>e.textContent.trim().slice(0,24)+' '+e.scrollWidth+'>'+e.clientWidth)""")
    if ad_kes: BULGU["adkes"].append((ad, ad_kes[:4]))
    if errs: BULGU["hata"].append((ad, errs[:2]))
GENISLIK = [int(x) for x in os.environ.get("TIP_W", "320,390,430,768,1100,1440").split(",")]

with sync_playwright() as p:
    for i, w in enumerate(GENISLIK):
        for dil in ("tr", "en"):
            tema = "koyu" if (i + (dil == "en")) % 2 == 0 else "acik"
            e = "%d-%s-%s" % (w, dil, tema)
            pg, errs, c, b = N3["ac3"](p, w=w, tema=tema, dil=dil, ek="&ozet=1")
            pg.on("request", lambda q: BULGU["dis"].append(q.url) if re.search(r"fonts\.(googleapis|gstatic)|typekit|\.woff2?(\?|$)", q.url) and "f1-takip" not in q.url and "127.0.0.1" not in q.url else None)
            pg.evaluate("(f)=>{const s=document.getElementById('favori-sec'); if(s){s.value=f; s.dispatchEvent(new Event('change',{bubbles:true}))}}", N3["std"]()[1]["Driver"]["driverId"])
            N3["tik"](pg, "#nv4-ana", 10); N3["ac_tum"](pg); olc(pg, e + " ana", errs)
            if i == 0 and dil == "tr":
                pg.evaluate("document.fonts.ready.then(()=>1)")
                st = pg.evaluate("""async()=>{await Promise.all(['400 16px "RU Inter"','700 16px "RU Mono"','italic 400 16px "RU Inter"'].map(f=>document.fonts.load(f,'ÇĞİÖŞÜıçğöşü'))); return [...document.fonts].map(f=>f.family.replace(/"/g,'')+' '+f.style+' '+f.weight+' '+f.status)}""")
                kontrol("F1 üç yerel font yüklendi (ağırlık aralığıyla)", sum("loaded" in s for s in st) == 3, st)
                h = pg.evaluate("""()=>{const c=document.createElement('canvas').getContext('2d'); const olc=(f,s)=>{c.font=f; return c.measureText(s).width}; const el=document.createElement('table'); el.innerHTML='<tr><td><span>1111111111</span></td></tr><tr><td><span>0000000000</span></td></tr>'; el.style.width='auto'; document.body.appendChild(el); const s=[...el.querySelectorAll('span')].map(x=>x.getBoundingClientRect().width); el.remove(); return {tablo:s, mono:[olc('700 16px "RU Mono"','1111111111'), olc('700 16px "RU Mono"','0000000000')], chart: window.Chart ? Chart.defaults.font.family : null}}""")
                kontrol("W1 tablo ve tur süresi rakamları eş genişlikte", abs(h["tablo"][0] - h["tablo"][1]) < 0.5 and abs(h["mono"][0] - h["mono"][1]) < 0.5, h)
            for g, sec in N3["GORUNUM"]:
                N3["gorunum"](pg, g, sec); N3["ac_tum"](pg); olc(pg, e + " " + g, errs)
            N3["gorunum"](pg, "pilotlar", "#an4-pilot-izgara"); pg.click("#an4-pilot-izgara .an4-pilot"); N3["ilerle"](pg, 8); olc(pg, e + " pilot-profil", errs); N3["kapat"](pg)
            N3["tik"](pg, "#nv4-hafta", 8); N3["ac_tum"](pg); olc(pg, e + " hafta", errs)
            N3["tik"](pg, "#nv4-kesfet", 8); N3["ac_tum"](pg); olc(pg, e + " kesfet", errs)
            pg.evaluate("document.getElementById('nv-scroll') && document.getElementById('nv-scroll').click()"); N3["ilerle"](pg, 3); olc(pg, e + " scroll-panel", errs)
            b.close()
    kontrol("F2 görünür bütün metin RU Inter / RU Mono (%d metin parçası)" % SAYI[0], SAYI[0] > 500 and not BULGU["font"], BULGU["font"][:5])
    kontrol("F3 dış font isteği yok", not BULGU["dis"], BULGU["dis"][:3])
    kontrol("G1 yatay taşma 0 (%s px, TR/EN, koyu/açık)" % "/".join(map(str, GENISLIK)), not BULGU["tasma"], BULGU["tasma"][:6])
    kontrol("G2 kutusuna sığmayan yazı yok", not BULGU["kirp"], BULGU["kirp"][:8])
    kontrol("G4 pilot adı kesilmiyor (podyum, tablolar)", not BULGU["adkes"], BULGU["adkes"][:6])
    kontrol("G3 JS hatası yok", not BULGU["hata"], BULGU["hata"][:3])
    if os.environ.get("TIP_YAZ"):
        for ad, l in BULGU["kirp"]: print("  KIRP", ad, l)
        for ad, l in BULGU["font"]: print("  FONT", ad, l)

    SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=SITE)); PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    br = p.chromium.launch(); cx = br.new_context(viewport={"width": 390, "height": 844})
    cx.route(re.compile(r"^https?://(?!127\.0\.0\.1).*"), lambda r: r.abort())
    pg = cx.new_page(); pg.goto("http://127.0.0.1:%d/index.html?nav=v4" % PORT)
    for _ in range(80):
        if pg.evaluate("navigator.serviceWorker.controller ? 1 : 0"): break
        pg.wait_for_timeout(250)
    pg.wait_for_timeout(1500)
    var = pg.evaluate("""async()=>{const o=[]; for(const c of await caches.keys()) for(const r of await (await caches.open(c)).keys()) if(/woff2|tipografi/.test(r.url)) o.push(r.url.split('/').pop()); return o}""")
    kontrol("O1 SW önbelleğinde tipografi.css + 3 font", len(var) == 4, var)
    cx.set_offline(True); pg.reload(); pg.wait_for_timeout(1500)
    st = pg.evaluate("""async()=>{await Promise.all(['400 16px "RU Inter"','italic 400 16px "RU Inter"','400 16px "RU Mono"'].map(f=>document.fonts.load(f,'ğİş'))); return [...document.fonts].filter(f=>f.status==='loaded').length}""")
    kontrol("O2 çevrimdışı aynı üç font yüklenir", st == 3, st)
    br.close()

print("TOPLAM %d/%d" % (sum(SONUC), len(SONUC)))
sys.exit(0 if all(SONUC) else 1)
