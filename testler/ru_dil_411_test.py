# Race Unfolded — 4.1.1 regresyonu: dinamik metinler favori pilot SEÇİLİ ve SEÇİLİ DEĞİL iken iki dilde (v4).
#   K : favori pilot satırları (sıra, puan, lider farkı; Ana Sayfa + Bugün bloğu), dil değişince yerinde, tercih ve tahmin arşivi aynen
#   T : bütün ana ekranlarda EN'de Türkçe kalıntı 0, TR'de İngilizce kalıntı 0 (görünür metin + aria-label/title)
#   U : takvim kartlarındaki ülke adları TR'de Türkçe, EN'de İngilizce
#   N : pilot/takım adları TR arayüzde de özgün yazımla (büyük harfte NORRİS / ANTONELLİ yok)
#   S : kaydırma göstergesi (ekran okuyucu etiketi, ipucu, açılır panel) seçili dilde; aria-label'lar gizli öğelerde de denetlenir
import sys, re, json, os
sys.path.insert(0, '.')
exec(re.split(r"^with sync_playwright", open('ru_dil_e5_test.py', encoding='utf-8').read(), flags=re.M)[0])
import json
PIL = lambda: N3["std"]()

AD_JS = """()=>{const ad=new Set();
 const ekle=s=>String(s||'').split(/[\\s\\/\\-]+/).forEach(t=>{ if(t.length>2&&/i/.test(t)) ad.add(t)});
 ((window.BugunKaynak&&BugunKaynak().pilotlar)||[]).forEach(k=>{ekle(k.Driver.givenName);ekle(k.Driver.familyName);(k.Constructors||[]).forEach(c=>ekle(c.name))});
 'Williams Ferrari Alpine Aston Martin Racing Bulls Cadillac Audi Antonelli Norris Piastri Hamilton Lindblad Bortoleto Colapinto Sainz Bearman Kimi Arvid Oliver Nico Liam Valtteri Gabriel Invicta Rodin Hitech Trident'.split(' ').forEach(ekle);
 const out=[], w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
 while((n=w.nextNode())){const el=n.parentElement; if(!el||!el.checkVisibility()||el.closest('script,style,select')) continue; const t=n.textContent;
  const kirik=[...ad].some(a=>t.includes(a.replace(/i/g,'İ').toLocaleUpperCase('tr')));
  const css=getComputedStyle(el).textTransform==='uppercase' && (el.closest('[lang]')||document.documentElement).lang==='tr' &&
    [...ad].some(a=>new RegExp('(^|[^\\\\p{L}])'+a+'($|[^\\\\p{L}])','u').test(t));
  if(kirik||css) out.push(el.tagName+'.'+(el.getAttribute('class')||'')+' < '+(el.parentElement.getAttribute('class')||el.parentElement.id)+' | '+t.trim().slice(0,40));}
 return out}"""
ST_JS = """()=>{const b=document.getElementById('nv-scroll'),p=document.getElementById('nv-scroll-pop'); if(!b||!p) return null;
  return [b.getAttribute('aria-label'), b.title, p.getAttribute('aria-label'), p.textContent].join(' | ')}"""
FAV_JS = """()=>['fv-sezon','fv-bugun'].map(i=>{const e=document.getElementById(i); return e?e.getAttribute('aria-label')+' | '+e.textContent:''}).join(' || ')"""
TR_IZ = re.compile(r"Sıra\b|puan|Lidere|Şampiyon|Yarış|Sıradaki|pozisyon|Favori pilot|Oturum|Toplam|kaydır|Ortalama|Sanal|cihaz|sanal|ekran/sn")
EN_IZ = re.compile(r"Position|points|leader|Championship|Race result|Next session|Favourite driver|session|Total|scrolling|Average|Virtual|virtual|screens/s")

with sync_playwright() as p:
    ikinci = PIL()[1]["Driver"]["driverId"]; lider = PIL()[0]["Driver"]["driverId"]
    for fav in (ikinci, lider, ""):
        ad = "favori=" + (fav or "yok")
        for w in (390, 1100):
            pg, errs, c, b = N3["ac3"](p, w=w, dil="tr", arsiv={"v": 1, "kayitlar": {}})
            pg.evaluate("(f)=>{ localStorage.setItem('f1-favori', f); const s=document.getElementById('favori-sec'); if(s){ s.value=f; s.dispatchEvent(new Event('change',{bubbles:true})); } }", fav)
            N3["ilerle"](pg, 6)
            once = pg.evaluate("[localStorage.getItem('f1-favori'), localStorage.getItem('f1-tahmin-arsiv-v1'), localStorage.getItem('f1-tema')]")
            for dil in ("tr", "en", "tr", "en"):
                pg.evaluate("(d)=>{const s=document.getElementById('ru-dil-sec'); s.value=d; s.dispatchEvent(new Event('change',{bubbles:true}))}", dil); N3["ilerle"](pg, 4)
                e = "%s %d px %s" % (ad, w, dil)
                N3["tik"](pg, "#nv4-ana", 8); N3["ac_tum"](pg)
                f = pg.evaluate(FAV_JS)
                if fav:
                    ters = (TR_IZ if dil == "en" else EN_IZ).findall(f)
                    kontrol("K1 %s favori satırları doğru dilde" % e, ("puan" if dil == "tr" else "points") in f and not ters, (ters, f))
                    if fav == ikinci: kontrol("K2 %s lider farkı yazıyor" % e, ("Lidere" if dil == "tr" else "to the leader") in f, f)
                    else: kontrol("K2 %s şampiyona lideri yazıyor" % e, ("Şampiyona lideri" if dil == "tr" else "Championship leader") in f, f)
                else:
                    kontrol("K3 %s favori yokken favori bloğu yok" % e, f.strip(" |") == "", f)
                st = pg.evaluate(ST_JS)
                ters = (TR_IZ if dil == "en" else EN_IZ).findall(st or "")
                kontrol("S1 %s kaydırma göstergesi doğru dilde" % e, st and not ters, (ters, st))
                k = (en_kalinti if dil == "en" else tr_kalinti)(pg)
                kontrol("T1 %s ana sayfa dil kalıntısı 0" % e, not k, k[:5])
                u = pg.evaluate("[...document.querySelectorAll('#a2-takvim .st-ay-ad')].map(x=>x.textContent)")
                EN_ULKE = {"Australia", "Japan", "China", "Canada", "Italy", "Spain", "Hungary", "Belgium", "Netherlands", "Mexico", "Brazil", "Qatar", "Austria", "Bahrain", "Saudi Arabia", "Singapore", "Azerbaijan", "Monaco", "Great Britain"}
                TR_ULKE = {"Avustralya", "Japonya", "Çin", "Kanada", "İtalya", "İspanya", "Macaristan", "Belçika", "Hollanda", "Meksika", "Brezilya", "Katar", "Avusturya", "Bahreyn", "Suudi Arabistan", "Singapur", "Azerbaycan", "Monako", "Birleşik Krallık"}
                yanlis = [x for x in u if x in (EN_ULKE if dil == "tr" else TR_ULKE)]
                kontrol("U1 %s takvim ülke adları doğru dilde (%d kart)" % (e, len(u)), u and not yanlis and any(x in (TR_ULKE if dil == "tr" else EN_ULKE) for x in u), (yanlis, u[:8]))
                for g, sec in N3["GORUNUM"]:
                    if g not in ("yaris", "pilotlar", "grafikler", "tahmin"): continue
                    N3["gorunum"](pg, g, sec); N3["ac_tum"](pg)
                    k = (en_kalinti if dil == "en" else tr_kalinti)(pg)
                    kontrol("T2 %s %s dil kalıntısı 0" % (e, g), not k, k[:5])
                N3["kapat"](pg); N3["tik"](pg, "#nv4-hafta", 8); N3["ac_tum"](pg)
                k = (en_kalinti if dil == "en" else tr_kalinti)(pg)
                kontrol("T3 %s yarış haftası dil kalıntısı 0" % e, not k, k[:5])
            sonra = pg.evaluate("[localStorage.getItem('f1-favori'), localStorage.getItem('f1-tahmin-arsiv-v1'), localStorage.getItem('f1-tema')]")
            kontrol("K4 %s %d px favori, tahmin arşivi ve tema dil değişiminde aynen" % (ad, w), once == sonra, (once, sonra))
            kontrol("E %s %d px JS hatası yok" % (ad, w), not errs, errs[:3]); b.close()

    for dil, bekle in (("tr", "YARIŞI YAŞA"), ("en", "LIVE THE RACE")):   # açılış animasyonu metni
        br = p.chromium.launch(); pg = br.new_page()
        pg.route(re.compile(r"^https?://.*"), lambda q: q.abort())
        pg.add_init_script("localStorage.setItem('ru-dil','%s'); new MutationObserver(()=>{const e=document.querySelector('.mo2-kelime'); if(e) window.__acilis=e.textContent}).observe(document,{childList:true,subtree:true})" % dil)
        pg.goto("file:///home/claude/f1-takip/index.html?nav=v4"); pg.wait_for_timeout(2500)
        m = pg.evaluate("window.__acilis||''")
        kontrol("A %s açılış animasyonu metni seçili dilde" % dil, bekle in m, m); br.close()


    out = {}   # N: büyük harfe çevrilen adlar
    for w in (390,1100):
        pg,errs,c,b=N3["ac3"](p,w=w,dil="tr",ek="&ozet=1")
        def al(ad):
            for x in pg.evaluate(AD_JS):
                k=x.split(' | ')[0]; out.setdefault(k,(ad,x.split(' | ')[1]))
        pg.evaluate("(f)=>{const s=document.getElementById('favori-sec'); if(s){s.value=f; s.dispatchEvent(new Event('change',{bubbles:true}))}}", "antonelli")
        N3["tik"](pg,"#nv4-ana",10); N3["ac_tum"](pg); al("ana")
        for g,sec in N3["GORUNUM"]:
            N3["gorunum"](pg,g,sec); N3["ac_tum"](pg); al(g)
        for sec,kart in (("#an4-pilot-izgara","#an4-pilot-izgara .an4-pilot"),("#an4-takim-izgara","#an4-takim-izgara .an4-takim")):
            N3["gorunum"](pg,"pilotlar",sec); pg.click(kart); N3["ilerle"](pg,8); N3["ac_tum"](pg); al("profil "+sec); N3["kapat"](pg)
        for t in ("hafta","kesfet"):
            N3["tik"](pg,"#nv4-"+t,8); N3["ac_tum"](pg); al(t)
        N4["kesfet"](pg,"seriler"); N4["ilerle"](pg,8); al("seriler"); N4["tik"](pg,"[data-kf4-seri='f2']",6); al("f2")
        b.close()
    kontrol("N pilot/takım adları özgün yazımda (TR, 390+1100 px)", not out, sorted(out.items())[:6])

print("TOPLAM %d/%d" % (sum(SONUC), len(SONUC)))
sys.exit(0 if all(SONUC) else 1)
