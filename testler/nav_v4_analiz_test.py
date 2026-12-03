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
#   R : takım renk kimliği (Aşama 4.2) — 11 takım tanımlı, ayırt edilir, kontrast, kart/bant temanın rengini kullanır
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
import time
def tara(pg):                     # görünürlükle tetiklenen çizim animasyonları (pist, puan grafiği) için sayfayı gerçek zamanlı gez
    h = pg.evaluate("document.documentElement.scrollHeight"); y0 = pg.evaluate("scrollY")
    for y in range(0, h, 500):
        pg.evaluate("(y)=>scrollTo(0,y)", y); time.sleep(0.12)
    pg.evaluate("(y)=>scrollTo(0,y)", y0); time.sleep(1.1)
def gor(pg, ad, w, tema):
    tara(pg)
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

R_JS = r"""(tema)=>{
  const K=AnalizV4.KIMLIK, keys=Object.keys(K), hx=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.substr(i,2),16))};
  const Lm=h=>{const c=hx(h).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
  const kr=(a,b)=>{const x=[Lm(a),Lm(b)].sort((m,n)=>n-m);return (x[0]+.05)/(x[1]+.05)};
  const tv=tema==='koyu'?'koyu':'acik', zem=tema==='koyu'?'#182333':'#ffffff';
  const eksik=keys.filter(k=>{const v=K[k];return !(v.ana&&v.yard&&v.bant&&v.bant.length==2&&v.acik&&v.acik.length==4&&v.koyu&&v.koyu.length==4)});
  const d=(a,b)=>{const x=hx(a),y=hx(b);return Math.abs(x[0]-y[0])+Math.abs(x[1]-y[1])+Math.abs(x[2]-y[2])};
  const yakin=[];for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){const A=K[keys[i]][tv],B=K[keys[j]][tv];if(Math.max(d(A[0],B[0]),d(A[2],B[2]))<60||(d(A[0],B[0])<60&&d(A[1],B[1])<60))yakin.push(keys[i]+'~'+keys[j])}
  const kontrast=[];keys.forEach(k=>{const v=K[k];if(kr(v.bant[0],v.bant[1])<4.5)kontrast.push(k+' bant '+kr(v.bant[0],v.bant[1]).toFixed(2));if(kr(v[tv][0],zem)<3)kontrast.push(k+' vurgu '+kr(v[tv][0],zem).toFixed(2))});
  const F=K.ferrari[tv],B=K.redbull[tv],r=hx(F[0]),y=hx(F[1]),n=hx(B[0]),rd=hx(B[1]);
  const fer=r[0]>180&&r[1]<70&&r[2]<70&&y[0]>200&&y[1]>180&&y[2]<80, rbr=n[2]>n[0]&&n[2]>100&&rd[0]>200&&rd[1]<80;
  const kartlar=[...document.querySelectorAll('#an4-pilot-izgara .an4-pilot')], c0=kartlar[0], cs=getComputedStyle(c0), bf=getComputedStyle(c0,'::before').backgroundImage;
  const v0=tema==='koyu'?['--an4-ik','--an4-yk','--an4-nk']:['--an4-i','--an4-y','--an4-n'], rgb=h=>'rgb('+hx(h).join(', ')+')';
  const iv=c0.style.getPropertyValue(v0[0]),yv=c0.style.getPropertyValue(v0[1]),nv=c0.style.getPropertyValue(v0[2]);
  const fg=getComputedStyle(c0.querySelector('.an4-p-filigran')).color;
  const kart={ok:bf.includes(rgb(iv))&&bf.includes(rgb(yv))&&fg===rgb(nv),bf:bf.slice(0,120),fg,nv};
  const grup={};kartlar.forEach(k=>{const t=k.querySelector('.an4-p-takim').textContent.trim();(grup[t]=grup[t]||new Set()).add(k.getAttribute('style'))});
  const ayni=Object.values(grup).every(s=>s.size===1);
  const tk=document.querySelector('#an4-takim-izgara .an4-takim'), ba=tk.querySelector('.an4-t-bant'), p1=tk.querySelector('.an4-t-ps .an4-t-pay-1');
  const takim={ok:getComputedStyle(ba).backgroundColor===rgb(tk.style.getPropertyValue('--an4-t'))&&getComputedStyle(ba).color===rgb(tk.style.getPropertyValue('--an4-tt'))&&(!p1||getComputedStyle(p1).backgroundColor===rgb(yv===undefined?'':tk.style.getPropertyValue(v0[1])))};
  return {n:keys.length,eksik,yakin,kontrast,fer,rbr,frb:{F,B},kart,ayni,grup:Object.fromEntries(Object.entries(grup).map(([a,b])=>[a,b.size])),takim};
}"""
# 11 takımın temsilî kartları (gerçek 2026 sonu verisi; yalnız karşılaştırma görüntüsü için, sayfaya eklenip hemen kaldırılır)
VITRIN_JS = r"""()=>{
  const T=[["Mercedes","ANT","12","Andrea Kimi","Antonelli",1,427,10,709,13,[["ANT","Antonelli",427],["RUS","Russell",282]]],
   ["Red Bull","VER","3","Max","Verstappen",2,316,4,456,4,[["VER","Verstappen",316],["HAD","Hadjar",126]]],
   ["Ferrari","LEC","16","Charles","Leclerc",6,256,1,531,2,[["HAM","Hamilton",275],["LEC","Leclerc",256]]],
   ["McLaren","NOR","1","Lando","Norris",5,274,3,456,3,[["NOR","Norris",274],["PIA","Piastri",182]]],
   ["Aston Martin","ALO","14","Fernando","Alonso",18,7,0,7,0,[["ALO","Alonso",7],["STR","Stroll",0]]],
   ["Alpine F1 Team","GAS","10","Pierre","Gasly",10,52,0,87,0,[["GAS","Gasly",52],["COL","Colapinto",35]]],
   ["Williams","SAI","55","Carlos","Sainz",16,11,0,16,0,[["SAI","Sainz",11],["ALB","Albon",5]]],
   ["RB F1 Team","LIN","41","Arvid","Lindblad",11,38,0,116,0,[["LIN","Lindblad",38],["TSU","Tsunoda",1]]],
   ["Haas F1 Team","BEA","87","Oliver","Bearman",13,23,0,31,0,[["BEA","Bearman",23],["OCO","Ocon",7]]],
   ["Audi","BOR","5","Gabriel","Bortoleto",14,15,0,29,0,[["BOR","Bortoleto",15],["HUL","Hülkenberg",14]]],
   ["Cadillac F1 Team","BOT","77","Valtteri","Bottas",23,0,0,0,0,[["BOT","Bottas",0],["PER","Pérez",0]]]];
  const st=k=>`--an4-t:${k.bant[0]};--an4-tt:${k.bant[1]};--an4-i:${k.acik[0]};--an4-y:${k.acik[1]};--an4-n:${k.acik[2]};--an4-g:${k.acik[3]};--an4-ik:${k.koyu[0]};--an4-yk:${k.koyu[1]};--an4-nk:${k.koyu[2]};--an4-gk:${k.koyu[3]}`;
  const v=document.createElement('section');v.id='an4-vitrin';v.style.cssText='padding:16px;background:var(--zemin);width:1060px;box-sizing:border-box';
  let h='<p class="an4-bolum-bas" style="margin:0 0 10px">TAKIM RENK KİMLİĞİ · '+(document.documentElement.dataset.tema==='koyu'?'KOYU':'AÇIK')+' TEMA · temsilî kartlar (2026 sonu)</p><ul class="an4-izgara an4-pilot-izgara" style="grid-template-columns:repeat(6,1fr)">';
  T.forEach(t=>{const k=AnalizV4.takimKimlik(t[0]);h+=`<li><button type="button" class="an4-pilot" style="${st(k)}"><span class="an4-p-filigran">${t[2]}</span><span class="an4-p-ust"><span class="an4-p-sira">P${t[5]}</span></span><span class="an4-p-kod">${t[1]}<small>#${t[2]}</small></span><span class="an4-p-ad"><small>${t[3]}</small> <b>${t[4]}</b></span><span class="an4-p-takim">${F1UI.takimRozeti(t[0])}</span><span class="an4-p-alt"><span class="an4-p-puan"><b>${t[6]}</b><small>PUAN</small></span><span class="an4-p-gal"><b>${t[7]}</b><small>GALİBİYET</small></span></span></button></li>`});
  h+='</ul><ul class="an4-izgara an4-takim-izgara" style="grid-template-columns:repeat(4,1fr);margin-top:14px">';
  T.forEach(t=>{const k=AnalizV4.takimKimlik(t[0]),tm=F1UI.takimTemasi(t[0]),top=t[10].reduce((a,p)=>a+p[2],0);
    h+=`<li><button type="button" class="an4-takim" style="${st(k)}"><span class="an4-t-bant"><span class="an4-t-ad">${tm.displayName}</span></span><span class="an4-t-govde"><span class="an4-t-m"><span><b>${t[8]}</b><small>PUAN</small></span><span><b>${t[9]}</b><small>GALİBİYET</small></span></span><span class="an4-t-pl">`+
      t[10].map((p,j)=>`<span class="an4-t-ps"><i class="an4-t-pay-${j}"></i><b>${p[0]}</b><span>${p[1]}</span><em>${p[2]}</em></span>`).join('')+'</span>'+
      (top?'<span class="an4-t-pay">'+t[10].map((p,j)=>`<i class="an4-t-pay-${j}" style="width:${p[2]/top*100}%"></i>`).join('')+'</span>':'')+'</span></button></li>'});
  v.innerHTML=h+'</ul>';document.getElementById('an4-pt-pilot').prepend(v);v.scrollIntoView();
}"""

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
        pg.click("#an4-y-cubuk [data-an4-git='#gl-ghost']"); ilerle(pg, 3)
        cg = pg.evaluate("(()=>{const k=document.querySelector('#an4-y-cubuk .an4-cubuk-ic'),a=k.querySelector('[aria-current]');const r=k.getBoundingClientRect(),q=a.getBoundingClientRect();return {akt:a.textContent,ic:q.left>=r.left-1&&q.right<=r.right+1}})()")
        kontrol("Y5c %s GHOST LAP kısayolu: aktif kısayol yatayda görünür alanda" % e, cg["akt"] == "GHOST LAP" and cg["ic"], cg)
        pg.evaluate("scrollTo(0,document.documentElement.scrollHeight)"); ilerle(pg, 2)
        bn = pg.evaluate("(()=>{const g=document.getElementById('gl-ghost').getBoundingClientRect(),n=document.getElementById('nav-v4');const nr=n.getBoundingClientRect(),f=getComputedStyle(n).position==='fixed';return {alt:Math.round(g.bottom),navUst:Math.round(nr.top),sabit:f}})()")
        kontrol("Y5d %s sabit alt menü son içeriği örtmüyor (sayfa sonunda son bölüm menünün üstünde)" % e, (not bn["sabit"]) or bn["alt"] <= bn["navUst"], bn)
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
        rk = pg.evaluate("(()=>{const b=document.querySelector('#an4-pilot-izgara .an4-pilot');const k=sezonPilotlar[0];const t=AnalizV4.takimKimlik(k.Constructors[k.Constructors.length-1].name);return {s:b.style.getPropertyValue('--an4-t'),t:t&&t.bant[0],id:b.dataset.an4Pilot,kid:k.Driver.driverId}})()")
        kontrol("P3 %s pilot kartı: sıra = standings, takım rengi merkezî takım kimliğinden" % e, rk["id"] == rk["kid"] and rk["s"] == rk["t"], rk)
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
        P10 = pg.evaluate("""(()=>{const l=sezonPilotlar,b=[...document.querySelectorAll('#an4-pilot-izgara .an4-pilot')];return b.slice(0,3).map((x,i)=>({sira:x.querySelector('.an4-p-sira').textContent,fark:(x.querySelector('.an4-p-fark')||{}).textContent||'',puan:x.querySelector('.an4-p-puan b').textContent,beklSira:'P'+l[i].position,beklFark:i?'−'+String(Number(l[0].points)-Number(l[i].points)).replace('.',','):'LİDER',beklPuan:String(Number(l[i].points)).replace('.',','),no:(x.querySelector('.an4-p-filigran')||{}).textContent||'',beklNo:l[i].Driver.permanentNumber||''}))})()""")
        kontrol("P10 %s pilot kartı hiyerarşisi: P sırası, lidere fark, puan ve yarış numarası standings ile birebir" % e, all(x["sira"] == x["beklSira"] and x["fark"] == x["beklFark"] and x["puan"] == x["beklPuan"] and x["no"] == x["beklNo"] for x in P10), P10)
        P11 = pg.evaluate("""(()=>{const k=document.querySelector('#an4-takim-izgara .an4-takim');const id=k.dataset.an4Takim;const ps=sezonPilotlar.filter(p=>{const c=p.Constructors[p.Constructors.length-1];return c.constructorId?c.constructorId===id:false});const bant=getComputedStyle(k.querySelector('.an4-t-bant')).backgroundColor;return {kodlar:[...k.querySelectorAll('.an4-t-ps b')].map(b=>b.textContent),bek:ps.map(p=>p.Driver.code),bant,puan:(k.querySelector('.an4-t-m b')||{}).textContent}})()""")
        kontrol("P11 %s takım kartı: renk bandı (kimlik), pilotları ve puanı resmî sıralamadan" % e, P11["bant"] not in ("rgba(0, 0, 0, 0)", "") and P11["puan"] and (P11["kodlar"] == P11["bek"] or not P11["bek"]), P11)
        # ---- R) Aşama 4.2: takım renk kimliği ----
        R = pg.evaluate(R_JS, tema)
        kontrol("R1 %s 11 takımın kimliği tanımlı (ana, yardımcı, bant, açık/koyu vurgu·yard·numara·geçiş)" % e, R["eksik"] == [] and R["n"] == 11, R["eksik"])
        kontrol("R2 %s her takımın vurgu+numara rengi bu temada diğerlerinden ayırt edilir (ΔRGB ≥ 60)" % e, R["yakin"] == [], R["yakin"])
        kontrol("R3 %s Ferrari ≠ Red Bull: Ferrari kırmızı+sarı, Red Bull lacivert/mavi+kırmızı detay" % e, R["fer"] and R["rbr"], R["frb"])
        kontrol("R4 %s kontrast: bant yazısı ≥ 4.5:1, kart üst çizgisi (vurgu) kart zeminine ≥ 3:1" % e, R["kontrast"] == [], R["kontrast"])
        kontrol("R5 %s kart gerçekten temanın rengini kullanır (üst şerit vurgu→yardımcı, filigran = numara rengi)" % e, R["kart"]["ok"], R["kart"])
        kontrol("R6 %s aynı takımın pilot kartları aynı kimliği taşır" % e, R["ayni"], R["grup"])
        kontrol("R7 %s takım kartı: bant zemini/yazısı kimlikten, 2. pilot katkısı yardımcı renkte" % e, R["takim"]["ok"], R["takim"])
        gor(pg, "pilotlar", w, tema)
        if w == 1100:
            pg.evaluate(VITRIN_JS); ilerle(pg, 2)
            pg.locator("#an4-vitrin").screenshot(path=OUT + "an4-renk-kimlik-%s.png" % tema)
            pg.evaluate("document.getElementById('an4-vitrin').remove()")
        tik(pg, "#an4-pt-cubuk [data-an4-git='#an4-pt-samp']", 6)
        A0 = pg.evaluate("window.SAMPIYON_ARSIV && [SAMPIYON_ARSIV.son, SAMPIYON_ARSIV.pilot.length, SAMPIYON_ARSIV.takim.length]")
        kontrol("Ş1 %s yerel arşiv yüklü (son 2025; 76 pilot, 68 takım şampiyonu)" % e, A0 == [2025, 76, 68], A0)
        satir = pg.evaluate("[...document.querySelectorAll('#an4-pilot-govde tr')].map(t=>[...t.cells].map(c=>c.textContent.replace(/\\s+/g,' ').trim()))")
        kontrol("Ş2 %s pilot arşivi: önce bu sezon (canlı lider, 'SEZON DEVAM EDİYOR'), sonra 2025 Lando Norris · McLaren · 423 · 7; ilk 10 satır" % e, len(satir) == 10 and satir[0][0] == "2026" and "SEZON DEVAM" in satir[0][1] and satir[1] == ["2025", "Lando Norris", "McLaren", "423", "7"], satir[:2])
        kontrol("Ş3 %s arşiv için ağ isteği YOK (geçmiş sezonlar yerel veriden; eski 77 istekli yükleyici çalışmadı)" % e, DS_LOG == [] and TS_LOG == [] and pg.evaluate("Object.keys(localStorage).filter(k=>/^f1-19|^f1-20/.test(k)).length") == 0, (DS_LOG[:4], TS_LOG[:4]))
        tik(pg, "#an4-pilot-tum", 2)
        kontrol("Ş4 %s 'Tüm pilot şampiyonları' → 77 satır (1950–2026)" % e, say(pg, "#an4-pilot-govde tr") == 77)
        pg.fill("#an4-pilot-ara", "senna"); ilerle(pg, 2)
        kontrol("Ş5 %s arama 'senna' → 1991, 1990, 1988" % e, pg.evaluate("[...document.querySelectorAll('#an4-pilot-govde td.sezon')].map(t=>t.textContent)") == ["1991", "1990", "1988"])
        pg.fill("#an4-pilot-ara", ""); ilerle(pg, 2); tik(pg, "#an4-pilot-tum", 2)
        tik(pg, "[data-an4-samp='takim']", 4)
        TT = pg.evaluate("[...document.querySelectorAll('#an4-takim-govde tr')].map(t=>[...t.cells].map(c=>c.textContent.replace(/\\s+/g,' ').trim()))")
        kontrol("Ş6 %s TAKIMLAR: pilot paneli gizli; bu sezon lider + 2025 McLaren 833 / 14" % e, not vis(pg, "#an4-samp-pilot") and vis(pg, "#an4-samp-takim") and TT[0][0] == "2026" and TT[1][0] == "2025" and "MCLAREN" in TT[1][1].upper() and TT[1][2:] == ["833", "14"], TT[:2])
        tik(pg, "#an4-takim-tum", 2)
        f61 = pg.evaluate("[...document.querySelectorAll('#an4-takim-govde tr')].filter(t=>t.cells[0].textContent==='1961').map(t=>[t.cells[2].textContent,t.cells[3].textContent])")
        kontrol("Ş7 %s takım arşivi 69 satır (1958–2026); 1961 Ferrari 45 puan (iki kaynakla doğrulanmış düzeltme)" % e, say(pg, "#an4-takim-govde tr") == 69 and f61 == [["45", "5"]], (say(pg, "#an4-takim-govde tr"), f61))
        tik(pg, "#an4-takim-tum", 2)
        kontrol("Ş8 %s kaynak notu görünür (F1DB, CC BY 4.0)" % e, "CC BY 4.0" in metin(pg, "#an4-ar-kaynak"))
        gor(pg, "sampiyonlar", w, tema)
        T = [tasma(pg)]
        # PİSTLER
        tik(pg, "#cx4-pistler", 8)
        if w == 390:
            pg.evaluate("document.getElementById('ctx-v4').scrollLeft=0"); tik(pg, "#cx4-grafikler", 6); tik(pg, "#nv4-analiz", 4); tik(pg, "#cx4-pistler", 6)
            cv = pg.evaluate("(()=>{const k=document.getElementById('ctx-v4'),a=k.querySelector('[aria-current]');const r=k.getBoundingClientRect(),q=a.getBoundingClientRect();return {ic:q.left>=r.left-1&&q.right<=r.right+1,tas:k.getAttribute('data-tas')||'',tasma:k.scrollWidth>k.clientWidth}})()")
            kontrol("N7 %s yatay alt menü: seçili sekme otomatik görünür alanda; taşan kenar işaretli (soluk kenar)" % e, cv["ic"] and (not cv["tasma"] or cv["tas"] != ""), cv)
        kontrol("T1 %s PİSTLER → bağımsız görünüm (pilot içeriği gizli), ANALİZ/PİSTLER vurgulu" % e, sekme(pg) == ["profil"] and ctxa(pg) == ["pistler"] and vis(pg, "#an4-pistler") and not vis(pg, "#an4-pilotlar") and not vis(pg, "#pist-govde"))
        nk = pg.evaluate("sezonYarislar.length")
        kontrol("T2 %s her takvim pisti bir kart (%d)" % (e, nk), say(pg, "#an4-pist-izgara .an4-pist") == nk)
        geo = pg.evaluate("[...document.querySelectorAll('#an4-pist-izgara .an4-pist')].map(k=>{const id=k.dataset.pistKart,p=k.querySelector('.an4-hat');return !PistSiluetleri.YOL[id] ? 'yok' : (p && p.getAttribute('d')===PistSiluetleri.YOL[id] ? 'ok' : 'FARK')})")
        kontrol("T3 %s gerçek pist geometrisi: her kartın çizgisi PistSiluetleri ile birebir (sadeleştirme yok)" % e, "FARK" not in geo and geo.count("ok") >= nk - 1, geo)
        met = pg.evaluate("[...document.querySelectorAll('#an4-pist-izgara .an4-pist')].map(k=>{const m=ProfilPist.model(k.dataset.pistKart);const v=(m&&m.teknik||[]).filter(t=>['uzunluk','tur','ilkgp'].includes(t.k)).map(t=>t.deger);const g=[...k.querySelectorAll('.an4-pist-m dd')].map(d=>d.textContent);return JSON.stringify(v)===JSON.stringify(g)})")
        adl = pg.evaluate("[...document.querySelectorAll('#an4-pist-izgara .an4-pist')].map(k=>[k.dataset.pistKart,(k.querySelector('.an4-pist-ad')||{}).textContent||''])")
        kontrol("T8 %s ham veri kimliği (ör. albert_park) hiçbir kartta başlık olarak görünmüyor; başlık dolu" % e, all(a and a != i and not re.fullmatch(r"[a-z0-9]+(_[a-z0-9]+)*", a) for i, a in adl), [x for x in adl if not x[1] or x[1] == x[0]][:3])
        sv = pg.evaluate("(()=>{const k=document.querySelector('#an4-pist-izgara .an4-pist .an4-pist-cizim').getBoundingClientRect();const h=getComputedStyle(document.querySelector('#an4-pist-izgara .an4-hat'));return {w:Math.round(k.width),h:Math.round(k.height),sw:parseFloat(h.strokeWidth)}})()")
        kontrol("T9 %s siluet alanı 3:2 ve çizgi belirgin (kalınlık ≥ 2.4)" % e, abs(sv["w"] / sv["h"] - 1.5) < 0.08 and sv["sw"] >= 2.4, sv)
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

    # yıl dönümü: yerel dosya 2023'te bitiyorsa yalnız 2024–2025 bir kez ağdan, sonra cihazdan
    DS_LOG.clear(); TS_LOG.clear()
    pg, errs, c, b = ac1(p)
    pg.evaluate("()=>{const A=SAMPIYON_ARSIV;A.son=2023;A.pilot=A.pilot.filter(r=>r[0]<=2023);A.takim=A.takim.filter(r=>r[0]<=2023)}")
    analiz(pg, "pilotlar"); tik(pg, "#an4-pt-cubuk [data-an4-git='#an4-pt-samp']", 6)
    for _ in range(6): ilerle(pg, 3)
    r9 = pg.evaluate("[...document.querySelectorAll('#an4-pilot-govde tr')].slice(1,3).map(t=>t.cells[0].textContent+' '+t.cells[1].textContent)")
    kontrol("Ş9 eksik sezonlar (2024–2025) yalnız bir kez ağdan; tabloya eklendi", sorted(DS_LOG) == [2024, 2025] and r9 == ["2025 Pilot Y2025", "2024 Pilot Y2024"], (DS_LOG, r9))
    pg.evaluate("AnalizV4.sampTur('takim')"); 
    for _ in range(6): ilerle(pg, 3)
    kontrol("Ş10 takım için de yalnız 2024–2025 istendi", sorted(TS_LOG) == [2024, 2025], TS_LOG)
    DS_LOG.clear(); TS_LOG.clear()
    pg.reload(); ilerle(pg, 10)
    pg.evaluate("()=>{const A=SAMPIYON_ARSIV;A.son=2023;A.pilot=A.pilot.filter(r=>r[0]<=2023);A.takim=A.takim.filter(r=>r[0]<=2023)}")
    analiz(pg, "pilotlar"); tik(pg, "#an4-pt-cubuk [data-an4-git='#an4-pt-samp']", 6); pg.evaluate("AnalizV4.sampTur('takim')")
    for _ in range(6): ilerle(pg, 3)
    kontrol("Ş11 ikinci açılış: eksik sezonlar cihazdan, ağ isteği yok", DS_LOG == [] and TS_LOG == [], (DS_LOG, TS_LOG))
    kontrol("Ş12 hata yok", not errs, errs[:2]); b.close()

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
        pg.evaluate("scrollTo(0,0)"); ilerle(pg, 1)
        g0 = pg.evaluate("[...document.querySelectorAll('#a3-pilot .sg-cizgi.mo2-duz')].map(p=>parseFloat(getComputedStyle(p).strokeDashoffset))")
        pg.click("#an4-g-cubuk [data-an4-git='#a3-pilot']"); ilerle(pg, 2); time.sleep(1.2); ilerle(pg, 1)
        g1 = pg.evaluate("(()=>{const c=document.getElementById('an4-g-cubuk').getBoundingClientRect(),h=document.getElementById('a3-pilot').getBoundingClientRect();return {cb:Math.round(c.bottom),ht:Math.round(h.top),off:[...document.querySelectorAll('#a3-pilot .sg-cizgi.mo2-duz')].map(p=>parseFloat(getComputedStyle(p).strokeDashoffset)),n:document.querySelectorAll('#a3-pilot .sg-cizgi').length}})()")
        kontrol("G4 %s neden: çizgiler ekrana girince çizilir (görünmeden önce bekler) — kısayolla gelince Puan Gelişimi çubuğun altında ve tüm çizgiler tamamen çizilmiş" % e, g1["n"] >= 3 and 0 <= g1["ht"] - g1["cb"] <= 30 and g1["off"] and max(g1["off"]) < 0.01, (g0[:3], g1))
        bb = pg.evaluate("(()=>{const s=document.querySelector('#a3-pilot .sg-svg').getBoundingClientRect();return [Math.round(s.left+s.width*0.6),Math.round(s.top+s.height*0.5)]})()")
        if w == 390: pg.mouse.click(bb[0], bb[1])          # dokunma = pointerdown
        else: pg.mouse.move(bb[0], bb[1])
        ilerle(pg, 2)
        ip = pg.evaluate("(()=>{const i=document.querySelector('#a3-pilot .sg-ipucu');return i&&!i.hidden?i.textContent.replace(/\\s+/g,' ').trim():''})()")
        kontrol("G5 %s etkileşim: grafiğe dokununca / üzerine gelince o turun puanları görünür" % e, "Tur" in ip or "tur" in ip, ip[:80])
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
