/* UI v4 — ANALİZ MERKEZİ (v4.0 Aşama 4). YALNIZ gizli önizlemede (html[data-v4="1"]) etkin; bayrak yoksa hiçbir şey yapmaz.
   Mevcut DOM düğümleri TAŞINIR (kopya yok, kimlikler aynı). Analiz motorlarına (Prediction, Race Feed, Ghost Lap, Lastik Stratejisi,
   Sezon Analiz Merkezi hesapları) dokunulmaz; bu dosya yalnız yerleşim, görünüm seçimi ve mevcut verinin sunumunu yapar.
   • YARIŞ        (#sekme-yaris): içerik sırası CSS order ile (ÖZET → SONUÇ VE YARIŞ VERİLERİ → DERİN ANALİZ), yapışkan bölüm çubuğu,
                    mobilde uzun Yarışın Hikâyesi kısaltılır ("tamamını göster"). DOM sırası ve motorlar değişmez.
   • PİLOTLAR & TAKIMLAR (#sekme-profil, görünüm "pilotlar"): pilot profilleri ızgarası (standings), takım profilleri ızgarası (resmî
                    constructor sıralaması), mevcut pilot karşılaştırma (taşındı), şampiyonlar arşivi (#sekme-sampiyonlar içeriği taşındı)
                    + Pilot / Takım geçişi. Pilot arşivi bölüm EKRANA GİRİNCE yüklenir (v3.3.0 kuralı: açılışta 77 istek yok).
                    Takım şampiyonları: yalnız TAKIMLAR seçilince, mevcut JolpicaIstemci kuyruğundan sezon sezon (1958–bugün);
                    biten sezonlar bu cihazda saklanır (f1-takim-sampiyon-v1), ikinci açılışta ağ yok. Veri uydurulmaz.
   • PİSTLER      (#sekme-profil, görünüm "pistler"): sezon takvimindeki pistler kart olarak — gerçek geometri (PistSiluetleri),
                    doğrulanmış statik bilgi (ICERIK_PISTLER, ProfilPist.model), uygulama içi sınıf filtresi. Yeni bilgi eklenmez.
                    Eski tablo DOM'da kalır (gizli; arama ve dekorasyon modülleri onu okumaya devam eder).
   • GRAFİKLER    (#sekme-grafik, görünüm "grafikler"): Sezon Analiz Merkezi aynen; bölüm çubuğu + grup sırası (CSS order).
   • TAHMİN       (#sekme-grafik, görünüm "tahmin"): ayrıntılı tahmin paneli (#tp-analiz taşındı) + başarı karnesi (TahminArsiv
                    değerlendirmesi; geçmiş kayıt yoksa sonuç üretilmez). Şampiyonluk tahmini ANA SAYFA › SENARYO'da (prediction-ui #tp-sampiyon).
                    Prediction v2 için genişletme noktası: AnalizV4.tahminModulu({ id, baslik, sira, ciz(kap) }) — v2 içeriği YOK.
   Ağ: yalnız takım şampiyonları (kullanıcı isteyince) ve karne için sezon sonuçları önbellekte yoksa mevcut SezonAnaliz.yukle (tek, önbellekli).
   Zamanlayıcı / polling YOK; yeniden çizim: f1-sekme, f1-v4-ctx (nav-v4), gözlemciler (MutationObserver/IntersectionObserver), kaydırma (rAF). */
(function () {
  "use strict";
  var TS_ANAH = "f1-takim-sampiyon-v1", TS_ILK = 1958, KISA_LISTE = 10;
  var S = {
    kuruldu: {}, gorunum: { profil: "pilotlar", grafik: "grafikler" }, cubuklar: {}, raf: 0,
    ct: null, ts: { durum: "bos", liste: [], hata: false }, tsTum: false, sampBasladi: false, sampTur: "pilot",
    pistFiltre: "hepsi", pistImza: null, pilotImza: null, takimImza: null, hikayeAcik: false, hikayeTur: null,
    modul: [], karneImza: null, karneIstek: {}
  };

  function $(id) { return document.getElementById(id); }
  function v4() { return document.documentElement.getAttribute("data-v4") === "1"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function bul(f, d) { try { var v = f(); return v === undefined ? d : v; } catch (e) { return d; } }
  function mk(tag, id, cls) { var e = document.createElement(tag); if (id) { e.id = id; } if (cls) { e.className = cls; } return e; }
  function gorunur(e) { return !!e && (e.checkVisibility ? e.checkVisibility() : e.offsetParent !== null); }
  function mobil() { return bul(function () { return window.matchMedia("(max-width: 699px)").matches; }, false); }
  function rozet(ad) { return bul(function () { return F1UI.takimRozeti(ad); }, "<span class='takim'>" + esc(ad) + "</span>"); }
  function tema(ad) { return bul(function () { return F1UI.takimTemasi(ad); }, null); }
  function yil() { return bul(function () { return typeof SEZON !== "undefined" ? SEZON : new Date().getFullYear(); }, new Date().getFullYear()); }
  function pilotlar() { return bul(function () { return typeof sezonPilotlar !== "undefined" && sezonPilotlar ? sezonPilotlar : []; }, []); }
  function takvim() {
    var a = bul(function () { return typeof sezonYarislar !== "undefined" ? sezonYarislar : []; }, []);
    if (a && a.length) { return a; }
    a = bul(function () { return window.YarisHaftasi && YarisHaftasi._durum && YarisHaftasi._durum.yarislar; }, null);
    return a && a.length ? a : [];
  }
  function zaman(y) { var t = Date.parse(y.date + "T" + (y.time || "12:00:00Z")); return isNaN(t) ? null : t; }
  function favori() { return bul(function () { return localStorage.getItem("f1-favori") || ""; }, ""); }
  function bolumHtml(id, baslik, ic, alt) {
    return "<section class='an4-bolum' id='" + id + "' aria-labelledby='" + id + "-b'><p class='an4-b' id='" + id + "-b'>" + esc(baslik) + "</p>" +
      (alt ? "<p class='an4-alt'>" + esc(alt) + "</p>" : "") + ic + "</section>";
  }

  // ================= ORTAK: yapışkan bölüm çubuğu =================
  // liste: [[hedefSeçici, etiket]] — hedef görünmüyorsa düğmesi gizlenir; aktif bölüm kaydırmaya göre işaretlenir (rAF, zamanlayıcı yok).
  function cubukKur(id, kap, once, liste) {
    var n = mk("div", id, "an4-cubuk"); n.setAttribute("role", "navigation"); n.setAttribute("aria-label", "Bölümler");
    n.innerHTML = "<div class='an4-cubuk-ic'>" + liste.map(function (x) { return "<button type='button' data-an4-git='" + esc(x[0]) + "'>" + esc(x[1]) + "</button>"; }).join("") + "</div>";
    kap.insertBefore(n, once || null);
    S.cubuklar[id] = { el: n, liste: liste };
    return n;
  }
  function hedef(sec) { try { return document.querySelector(sec); } catch (e) { return null; } }
  function cubukGuncelle() {
    Object.keys(S.cubuklar).forEach(function (id) {
      var c = S.cubuklar[id], el = c.el; if (!el.isConnected || !gorunur(el.parentNode)) { return; }
      var alt = el.getBoundingClientRect().bottom, aktif = null, ilk = null, n = 0;
      Array.prototype.forEach.call(el.querySelectorAll("[data-an4-git]"), function (b) {
        var h = hedef(b.getAttribute("data-an4-git")), var_ = gorunur(h);
        if (b.hidden === var_) { b.hidden = !var_; }
        if (!var_) { return; }
        n++; if (!ilk) { ilk = b; }
        if (h.getBoundingClientRect().top <= alt + 28) { aktif = b; }     // üstünden geçilen son bölüm = aktif
      });
      aktif = aktif || ilk;
      if (S.secili && S.secili.cubuk === id && Math.abs(window.pageYOffset - S.secili.y) < 4) {   // dokunulan bölüm (sayfa sonu yüzünden üste gelemese de) aktif kalır
        var sb = el.querySelector("[data-an4-git='" + S.secili.sec + "']"); if (sb && !sb.hidden) { aktif = sb; }
      }
      Array.prototype.forEach.call(el.querySelectorAll("[data-an4-git]"), function (b) {
        var a = b === aktif; if ((b.getAttribute("aria-current") === "true") !== a) { if (a) { b.setAttribute("aria-current", "true"); } else { b.removeAttribute("aria-current"); } }
      });
      var gizle = n < 2; if (el.hidden !== gizle) { el.hidden = gizle; }
    });
  }
  function bolumeGit(sec) {
    var e = hedef(sec); if (!e) { return false; }
    var c = e.closest && e.closest("[data-an4-grup], #sekme-yaris, #sekme-grafik"), bar = c ? c.querySelector(".an4-cubuk:not([hidden])") : null;
    var y = e.getBoundingClientRect().top + window.pageYOffset - ((bar ? bar.offsetHeight : 0) + 10);
    try { window.scrollTo(0, Math.max(0, y)); } catch (x) { /* önemsiz */ }
    var cb = bar && bar.id; S.secili = cb ? { cubuk: cb, sec: sec, y: window.pageYOffset } : null;
    if (sec === "#an4-pt-samp") { sampBaslat(); }
    planla();
    return true;
  }
  function planla() {
    if (S.raf) { return; }
    S.raf = (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(function () {
      S.raf = 0;
      try { cubukGuncelle(); } catch (e) { /* önemsiz */ }
      try { yarisDuzen(); } catch (e) { /* önemsiz */ }
    });
  }

  // ================= YARIŞ =================
  function kurYaris() {
    var s = $("sekme-yaris"); if (!s || S.kuruldu.yaris) { return; }
    S.kuruldu.yaris = 1;
    [["an4-y-b-ozet", "ÖZET"], ["an4-y-b-veri", "SONUÇ VE YARIŞ VERİLERİ"], ["an4-y-b-derin", "DERİN ANALİZ"]].forEach(function (b) {
      var p = mk("p", b[0], "an4-b an4-y-b"); p.textContent = b[1]; s.appendChild(p);
    });
    var dv = mk("div", "an4-y-devam", "an4-devam"); dv.hidden = true;
    dv.innerHTML = "<button type='button' class='an4-btn' data-an4-hikaye aria-expanded='false' aria-controls='yh-hikaye'>HİKÂYENİN TAMAMINI GÖSTER <span aria-hidden='true'>↓</span></button>";
    s.appendChild(dv);
    cubukKur("an4-y-cubuk", s, null, [["#yo-kart", "ÖZET"], ["#yv-detay", "SONUÇ"], ["#yh-hikaye", "HİKÂYE"], ["#ls-strateji", "STRATEJİ"], ["#gl-ghost", "GHOST LAP"]]);
    if (window.MutationObserver) { new MutationObserver(planla).observe(s, { childList: true, subtree: true }); }
    var sec = $("yaris-sec"); if (sec) { sec.addEventListener("change", function () { S.hikayeAcik = false; planla(); }); }
  }
  // Mobilde uzun Yarışın Hikâyesi: ilk bölümü göster, "tamamını göster" ile aç (içerik ve sıra aynı; yalnız görünüm yüksekliği)
  function yarisDuzen() {
    var h = $("yh-hikaye"), dv = $("an4-y-devam"); if (!h || !dv) { if (dv && !dv.hidden) { dv.hidden = true; } return; }
    var ak = h.querySelector(".yh-akis"), uzun = !!ak && mobil() && ak.scrollHeight > 720;
    var kisa = uzun && !S.hikayeAcik;
    if ((h.getAttribute("data-an4-kisa") === "1") !== kisa) { if (kisa) { h.setAttribute("data-an4-kisa", "1"); } else { h.removeAttribute("data-an4-kisa"); } }
    var goster = uzun && gorunur(h);
    if (dv.hidden === goster) { dv.hidden = !goster; }
    var b = dv.querySelector("button");
    if (b && b.getAttribute("aria-expanded") !== (S.hikayeAcik ? "true" : "false")) {
      b.setAttribute("aria-expanded", S.hikayeAcik ? "true" : "false");
      b.innerHTML = S.hikayeAcik ? "HİKÂYEYİ KISALT <span aria-hidden='true'>↑</span>" : "HİKÂYENİN TAMAMINI GÖSTER <span aria-hidden='true'>↓</span>";
    }
  }

  // ================= PİLOTLAR & TAKIMLAR + PİSTLER =================
  function sampHtml() {
    return "<div class='an4-seg' role='group' aria-label='Şampiyon türü'>" +
      "<button type='button' data-an4-samp='pilot' aria-pressed='true'>PİLOTLAR</button><button type='button' data-an4-samp='takim' aria-pressed='false'>TAKIMLAR</button></div>" +
      "<div class='an4-samp-pane' id='an4-samp-pilot'></div>" +
      "<div class='an4-samp-pane' id='an4-samp-takim' hidden><p class='an4-alt'>Takımlar şampiyonası 1958'den bugüne.</p>" +
      "<input id='an4-ts-ara' type='search' placeholder='Takım ara' aria-label='Takım şampiyonlarında ara'>" +
      "<div class='kap an4-ts-kap'><table><thead><tr><th>Sezon</th><th>Takım</th><th>Puan</th><th>Galibiyet</th></tr></thead><tbody id='an4-ts-govde'></tbody></table></div>" +
      "<button type='button' class='ui-daralt' id='an4-ts-tum' hidden aria-controls='an4-ts-govde' aria-expanded='false'></button></div>";
  }
  function kurProfil() {
    var s = $("sekme-profil"); if (!s || S.kuruldu.profil) { return; }
    S.kuruldu.profil = 1;
    var pt = $("pist-govde"), pistKap = pt ? pt.closest(".kap") : null, pistH = null;
    if (pistKap) { var h = pistKap.previousElementSibling; if (h && h.tagName === "H2") { pistH = h; } }
    var g1 = mk("div", "an4-pilotlar", "an4-grup"); g1.setAttribute("data-an4-grup", "pilotlar");
    g1.innerHTML = "<header class='an4-bas'><h1>Pilotlar &amp; Takımlar</h1><p>Profiller, karşılaştırma ve 1950'den bugüne şampiyonlar.</p></header>" +
      bolumHtml("an4-pt-pilot", "PİLOTLAR", "<ul class='an4-izgara an4-pilot-izgara' id='an4-pilot-izgara'></ul>", "Profili açmak için pilota dokun.") +
      bolumHtml("an4-pt-takim", "TAKIMLAR", "<ul class='an4-izgara an4-takim-izgara' id='an4-takim-izgara'></ul>", "Takım profili: pilotlar, puan katkısı ve sezon.") +
      bolumHtml("an4-pt-kiyas", "KARŞILAŞTIR", "<div class='an4-ic' id='an4-kiyas-ic'></div>") +
      bolumHtml("an4-pt-samp", "ŞAMPİYONLAR", sampHtml());
    var g2 = mk("div", "an4-pistler", "an4-grup"); g2.setAttribute("data-an4-grup", "pistler");
    g2.innerHTML = "<header class='an4-bas'><h1>Pistler</h1><p id='an4-pist-alt'>Sezon takvimindeki pistler: gerçek pist geometrisi, temel bilgiler ve pist profili.</p></header>" +
      "<div class='an4-filtre' id='an4-pist-filtre' role='group' aria-label='Pist sınıfı'></div>" +
      "<ul class='an4-izgara an4-pist-izgara' id='an4-pist-izgara' data-filtre='hepsi'></ul>" +
      "<p class='an4-not'>Pist sınıfı uygulama içi sınıflandırmadır, resmî FIA kategorisi değildir. Geometri: bacinger/f1-circuits (MIT).</p>" +
      "<div id='an4-pist-tablo' hidden></div>";
    var kiyas = g1.querySelector("#an4-kiyas-ic");
    Array.prototype.slice.call(s.children).forEach(function (c) { if (c !== pistH && c !== pistKap) { kiyas.appendChild(c); } });
    var tb = g2.querySelector("#an4-pist-tablo"); if (pistH) { tb.appendChild(pistH); } if (pistKap) { tb.appendChild(pistKap); }
    s.appendChild(g1); s.appendChild(g2);
    var ss = $("sekme-sampiyonlar"), pane = g1.querySelector("#an4-samp-pilot");
    if (ss) { Array.prototype.slice.call(ss.children).forEach(function (c) { if (c.tagName !== "SCRIPT") { pane.appendChild(c); } }); }
    cubukKur("an4-pt-cubuk", g1, g1.querySelector("#an4-pt-pilot"), [["#an4-pt-pilot", "PİLOTLAR"], ["#an4-pt-takim", "TAKIMLAR"], ["#an4-pt-kiyas", "KARŞILAŞTIR"], ["#an4-pt-samp", "ŞAMPİYONLAR"]]);
    if (window.MutationObserver) {
      if (pt) { new MutationObserver(pistIzgara).observe(pt, { childList: true }); }
      var pg = $("pilot-govde"); if (pg) { new MutationObserver(function () { pilotIzgara(); takimIzgara(); }).observe(pg, { childList: true }); }
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (g) { g.forEach(function (x) { if (x.isIntersecting && S.sampTur === "pilot" && gorunur($("an4-pt-samp"))) { sampBaslat(); } }); }).observe($("an4-pt-samp"));
    }
    gorunumUygula("profil");
    pilotIzgara(); takimIzgara(); pistIzgara();
  }
  function sampBaslat() {                                  // pilot arşivi: mevcut yükleyici (index.html sampiyonBaslat; tek sefer)
    if (S.sampBasladi) { return; }
    S.sampBasladi = true;
    try { if (typeof sampiyonBaslat === "function") { sampiyonBaslat(); } } catch (e) { /* önemsiz */ }
  }

  // ---- pilot profilleri ----
  function pilotIzgara() {
    var k = $("an4-pilot-izgara"); if (!k) { return; }
    var l = pilotlar(), fav = favori();
    var imza = l.map(function (x) { return x.Driver && x.Driver.driverId + ":" + x.points + ":" + x.position; }).join("|") + "#" + fav;
    if (imza === S.pilotImza) { return; } S.pilotImza = imza;
    if (!l.length) { k.innerHTML = "<li class='an4-bos'>Puan durumu yüklenince pilotlar burada görünür.</li>"; return; }
    k.innerHTML = l.map(function (x) {
      var d = x.Driver || {}, c = x.Constructors && x.Constructors.length ? x.Constructors[x.Constructors.length - 1] : {}, t = tema(c.name), ad = ((d.givenName || "") + " " + (d.familyName || "")).trim();
      return "<li><button type='button' class='an4-pilot' data-an4-pilot='" + esc(d.driverId) + "'" + (fav && fav === d.driverId ? " data-an4-fav='1'" : "") +
        (t ? " style='--an4-t:" + t.background + ";--an4-ta:" + t.accent + "'" : "") + " aria-label='" + esc(ad) + " pilot profilini aç'>" +
        "<span class='an4-p-ust'><span class='an4-p-sira'>" + esc(x.position) + "</span>" + (d.permanentNumber ? "<span class='an4-p-no'>#" + esc(d.permanentNumber) + "</span>" : "") + "</span>" +
        "<span class='an4-p-kod'>" + esc(d.code || "") + "</span>" +
        "<span class='an4-p-ad'>" + esc(d.givenName || "") + " <b>" + esc(d.familyName || "") + "</b></span>" +
        "<span class='an4-p-takim'>" + rozet(c.name || "-") + "</span>" +
        "<span class='an4-p-puan'><b>" + esc(x.points) + "</b> puan" + (Number(x.wins) ? " · " + esc(x.wins) + " gal." : "") + "</span></button></li>";
    }).join("");
  }
  // ---- takım profilleri ----
  function takimIzgara() {
    var k = $("an4-takim-izgara"); if (!k) { return; }
    var liste = S.ct && S.ct.length ? S.ct : bul(function () { return ProfilVeri.takimlar().map(function (x, i) { return { id: x.id, ad: x.ad, sira: null, puan: null, galibiyet: null }; }); }, []);
    var pl = pilotlar();
    var imza = liste.map(function (x) { return x.id + ":" + x.puan; }).join("|") + "#" + pl.length;
    if (imza === S.takimImza) { return; } S.takimImza = imza;
    if (!liste.length) { k.innerHTML = "<li class='an4-bos'>Takım sıralaması yüklenince takımlar burada görünür.</li>"; return; }
    k.innerHTML = liste.map(function (x) {
      var t = tema(x.ad), kodlar = pl.filter(function (p) { var c = p.Constructors && p.Constructors.length ? p.Constructors[p.Constructors.length - 1] : null; return c && (c.constructorId ? c.constructorId === x.id : String(c.name || "").toLowerCase() === String(x.ad || "").toLowerCase()); })
        .map(function (p) { return "<span class='an4-t-p'>" + esc(p.Driver && p.Driver.code || "") + "</span>"; }).join("");
      return "<li><button type='button' class='an4-takim' data-an4-takim='" + esc(x.id) + "'" + (t ? " style='--an4-t:" + t.background + ";--an4-ta:" + t.accent + "'" : "") + " aria-label='" + esc(x.ad) + " takım profilini aç'>" +
        (x.sira != null ? "<span class='an4-p-sira'>" + esc(x.sira) + "</span>" : "") + "<span class='an4-t-rozet'>" + rozet(x.ad) + "</span>" +
        (kodlar ? "<span class='an4-t-pl'>" + kodlar + "</span>" : "") +
        (x.puan != null ? "<span class='an4-p-puan'><b>" + esc(x.puan) + "</b> puan" + (x.galibiyet ? " · " + esc(x.galibiyet) + " gal." : "") + "</span>" : "") + "</button></li>";
    }).join("");
  }
  document.addEventListener("f1-takim-siralama", function (e) {
    try {
      S.ct = ((e.detail && e.detail.liste) || []).map(function (k) { var c = k.Constructor || {}; return { id: c.constructorId, ad: c.name, sira: Number(k.position), puan: Number(k.points), galibiyet: Number(k.wins) }; }).filter(function (x) { return x.id; });
    } catch (x) { S.ct = null; }
    if (v4()) { takimIzgara(); }
  });

  // ---- pist kartları ----
  var KAT_SIRA = ["sokak", "yuksek", "teknik", "karma"];
  function katlar() { return bul(function () { return PIST_SINIFLANDIRMA.KATEGORILER; }, {}); }
  function siniflar() { return bul(function () { return PIST_SINIFLANDIRMA.harita(); }, {}); }
  function cizim(id) {
    var Y = bul(function () { return PistSiluetleri.YOL; }, {});
    if (!Y[id]) { return "<div class='an4-pist-yedek' role='img' aria-label='Pist silueti yok'></div>"; }
    return "<svg class='an4-pist-svg' viewBox='0 0 300 200' role='img' aria-label='Pist geometrisi' preserveAspectRatio='xMidYMid meet'>" +
      "<path class='an4-hat-alt' d='" + Y[id] + "'/><path class='an4-hat' d='" + Y[id] + "'/></svg>";
  }
  function pistIzgara() {
    var k = $("an4-pist-izgara"); if (!k) { return; }
    var tk = takvim(), now = Date.now(), sh = siniflar(), K = katlar();
    var imza = tk.map(function (y) { return y.round + ":" + (y.Circuit && y.Circuit.circuitId); }).join("|") + "#" + Math.floor(now / 3600000);
    if (imza === S.pistImza) { return; } S.pistImza = imza;
    if (!tk.length) { k.innerHTML = "<li class='an4-bos'>Takvim yayınlanınca sezonun pistleri burada görünür.</li>"; filtreYaz({}); return; }
    var siradaki = null, sayac = {}, sprint = 0;
    var html = tk.map(function (y) {
      var C = y.Circuit || {}, L = C.Location || {}, id = C.circuitId, m = bul(function () { return ProfilPist.model(id); }, null);
      var t0 = zaman(y), bitti = t0 != null && t0 + 3 * 3600 * 1000 < now, durum = bitti ? "biten" : (siradaki === null ? "siradaki" : "yaklasan");
      if (!bitti && siradaki === null) { siradaki = y.round; }
      var kat = sh[id] ? sh[id].kategori : null; if (kat) { sayac[kat] = (sayac[kat] || 0) + 1; }
      var spr = !!(y.Sprint && y.Sprint.date); if (spr) { sprint++; }
      var yer = [m && m.kimlik.sehir || L.locality, m && m.kimlik.ulke || L.country].filter(Boolean).map(function (x) { return bul(function () { return window.SezonTakvim && SezonTakvim.sehirGorunen ? SezonTakvim.sehirGorunen(x) : x; }, x); }).join(", ");
      var bay = bul(function () { return PistSiluetleri.bayrak(L.country); }, "");
      var metr = (m && m.teknik ? m.teknik : []).filter(function (t) { return t.k === "uzunluk" || t.k === "tur" || t.k === "ilkgp"; })
        .map(function (t) { return "<div><dt>" + esc(t.k === "uzunluk" ? "Uzunluk" : t.k === "tur" ? "Tur" : "İlk GP") + "</dt><dd>" + esc(t.deger) + "</dd></div>"; }).join("");
      var kaz = bitti && m && m.sezon && m.sezon.sonuc && m.sezon.sonuc.kazanan ? m.sezon.sonuc.kazanan : null;
      var harita = L.lat != null && L.long != null ? "https://www.google.com/maps?q=" + encodeURIComponent(L.lat + "," + L.long) : null;
      var ad = (m && m.kimlik.ad) || C.circuitName || id;
      return "<li class='an4-pist" + (kat ? " pp-k-" + esc(kat) : "") + "' data-pist-kart='" + esc(id) + "' data-kat='" + esc(kat || "yok") + "' data-durum='" + durum + "'>" +
        "<div class='an4-pist-ust'><span class='an4-pist-tur'>TUR " + esc(y.round) + "</span>" + (spr ? "<span class='an4-et'>SPRINT</span>" : "") +
        "<span class='an4-pist-durum'>" + (durum === "biten" ? "TAMAMLANDI" : durum === "siradaki" ? "SIRADAKİ" : esc(bul(function () { return new Date(t0).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "Europe/Istanbul" }).toLocaleUpperCase("tr"); }, ""))) + "</span></div>" +
        "<div class='an4-pist-cizim'>" + cizim(id) + "</div>" +
        "<h3 class='an4-pist-ad'>" + esc(ad) + "</h3>" +
        (yer ? "<p class='an4-pist-yer'>" + (bay ? "<span aria-hidden='true'>" + bay + "</span> " : "") + esc(yer) + "</p>" : "") +
        (y.raceName ? "<p class='an4-pist-gp' lang='en'>" + esc(y.raceName) + "</p>" : "") +
        (metr ? "<dl class='an4-pist-m'>" + metr + "</dl>" : "") +
        (kaz ? "<p class='an4-pist-kaz'><span>KAZANAN</span> <b>" + esc(kaz.k || kaz.a) + "</b></p>" : "") +
        "<div class='an4-pist-alt'>" + (kat && K[kat] ? "<span class='pp-sinifrozet pp-k-" + esc(kat) + "'>" + esc(K[kat].ad) + "</span>" : "<span></span>") +
        "<span class='an4-pist-aks'>" + (harita ? "<a href='" + esc(harita) + "' target='_blank' rel='noopener'>Harita ↗</a>" : "") +
        "<button type='button' class='an4-btn' data-pist='" + esc(id) + "' aria-label='" + esc(ad) + " pist profilini aç'>PİST PROFİLİ</button></span></div></li>";
    }).join("");
    k.innerHTML = html;
    var alt = $("an4-pist-alt");
    if (alt) { alt.textContent = yil() + " takvimi · " + tk.length + " pist" + (sprint ? " · " + sprint + " sprint hafta sonu" : "") + ". Gerçek pist geometrisi, temel bilgiler ve pist profili."; }
    filtreYaz(sayac, tk.length);
  }
  function filtreYaz(sayac, top) {
    var f = $("an4-pist-filtre"); if (!f) { return; }
    var K = katlar(), l = KAT_SIRA.filter(function (k) { return sayac[k]; });
    if (!l.length) { f.innerHTML = ""; f.hidden = true; return; }
    f.hidden = false;
    if (S.pistFiltre !== "hepsi" && !sayac[S.pistFiltre]) { S.pistFiltre = "hepsi"; }
    f.innerHTML = [["hepsi", "TÜMÜ", top]].concat(l.map(function (k) { return [k, (K[k] && K[k].ad || k).toLocaleUpperCase("tr"), sayac[k]]; })).map(function (x) {
      return "<button type='button' data-an4-filtre='" + esc(x[0]) + "' aria-pressed='" + (S.pistFiltre === x[0] ? "true" : "false") + "'>" + esc(x[1]) + " <span>" + esc(x[2]) + "</span></button>";
    }).join("");
    var g = $("an4-pist-izgara"); if (g) { g.setAttribute("data-filtre", S.pistFiltre); }
  }

  // ---- takım şampiyonları (yalnız istenince; biten sezonlar cihazda saklanır) ----
  function tsOku() { try { var h = localStorage.getItem(TS_ANAH); var o = h ? JSON.parse(h) : null; return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function tsYaz(o) { try { localStorage.setItem(TS_ANAH, JSON.stringify(o)); } catch (e) { /* dolu/engelli: kayıtsız devam */ } }
  function tsAyikla(mr, y) {
    var l = mr && mr.StandingsTable && mr.StandingsTable.StandingsLists && mr.StandingsTable.StandingsLists[0];
    var s = l && l.ConstructorStandings && l.ConstructorStandings[0];
    if (!s || !s.Constructor) { return null; }
    return { s: Number(y), id: s.Constructor.constructorId || null, t: s.Constructor.name || "", p: s.points, g: s.wins };
  }
  async function tsYukle() {
    if (S.ts.durum === "yukleniyor" || S.ts.durum === "tamam") { return; }
    var JI = window.JolpicaIstemci; if (!JI) { S.ts.durum = "hata"; tsCiz(); return; }
    S.ts.durum = "yukleniyor"; S.ts.hata = false;
    var ars = tsOku(), bu = yil(), mevcut = {}, l = S.ts.liste;
    l.forEach(function (x) { mevcut[x.s] = 1; });
    tsCiz();
    try {
      for (var y = bu; y >= TS_ILK; y--) {
        if (mevcut[y]) { continue; }
        var k = null;
        if (y < bu && ars[y]) { k = ars[y]; }
        else if (y === bu && S.ct && S.ct.length) { k = { s: y, id: S.ct[0].id, t: S.ct[0].ad, p: String(S.ct[0].puan), g: String(S.ct[0].galibiyet) }; }   // bu sezon: zaten yüklenmiş resmî sıralama
        else {
          var r = await JI.al("f1/" + y + "/constructorstandings/");
          k = tsAyikla(r && r.veri, y);
          if (k && y < bu) { ars[y] = k; tsYaz(ars); }
        }
        if (k) { l.push(k); mevcut[y] = 1; }
        if (l.length <= KISA_LISTE || y % 8 === 0) { tsCiz(); }
      }
      S.ts.durum = "tamam";
    } catch (e) { S.ts.durum = "bos"; S.ts.hata = true; }
    l.sort(function (a, b) { return b.s - a.s; });
    tsCiz();
  }
  function tsCiz() {
    var g = $("an4-ts-govde"); if (!g) { return; }
    var a = $("an4-ts-ara"), q = a ? a.value.trim().toLocaleLowerCase("tr") : "", bu = yil();
    var bitti = bul(function () { return typeof buYilBitti === "function" ? buYilBitti() : false; }, false);
    var l = S.ts.liste.slice().sort(function (x, y) { return y.s - x.s; }).filter(function (x) { return !q || String(x.t).toLocaleLowerCase("tr").indexOf(q) >= 0; });
    var kisa = !q && !S.tsTum, gorulen = kisa ? l.slice(0, KISA_LISTE) : l;
    var satir = gorulen.map(function (x) {
      var lider = x.s === bu && !bitti;
      return "<tr" + (lider ? " class='ui-canli'" : "") + "><td class='sezon'>" + esc(x.s) + "</td><td>" + rozet(x.t) + (lider ? " <small class='ui-soluk'>lider</small><br><span class='ui-rozet ui-rozet-canli'><i class='ui-nokta' aria-hidden='true'></i>SEZON DEVAM EDİYOR</span>" : "") +
        "</td><td>" + esc(x.p) + "</td><td>" + esc(x.g) + "</td></tr>";
    }).join("");
    if (S.ts.durum === "yukleniyor") { satir += "<tr class='an4-yuk'><td colspan='4'>Yükleniyor… " + (l.length ? "(" + l.length + " sezon)" : "") + "</td></tr>"; }
    if (S.ts.hata) { satir += "<tr id='an4-ts-kaynak' class='kaynak-satir'><td colspan='4'>" + bul(function () { return KaynakDurum.kart(); }, "Veri alınamadı.") + "</td></tr>"; }
    if (!satir) { satir = "<tr><td colspan='4'>" + (q ? "Eşleşen takım yok." : "Yükleniyor…") + "</td></tr>"; }
    g.innerHTML = satir;
    var b = $("an4-ts-tum");
    if (b) {
      var goster = !q && l.length > KISA_LISTE;
      b.hidden = !goster; b.setAttribute("aria-expanded", S.tsTum ? "true" : "false");
      b.innerHTML = "<span>" + (S.tsTum ? "Listeyi daralt" : "Tüm takım şampiyonlarını göster") + "</span>";
    }
  }
  document.addEventListener("f1-kaynak-yeniden", function () { if (S.ts.hata) { S.ts.hata = false; S.ts.durum = "bos"; tsYukle(); } });
  function sampTurSec(t) {
    S.sampTur = t === "takim" ? "takim" : "pilot";
    Array.prototype.forEach.call(document.querySelectorAll("[data-an4-samp]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-an4-samp") === S.sampTur ? "true" : "false"); });
    var p = $("an4-samp-pilot"), k = $("an4-samp-takim"); if (p) { p.hidden = S.sampTur !== "pilot"; } if (k) { k.hidden = S.sampTur !== "takim"; }
    if (S.sampTur === "takim") { tsYukle(); tsCiz(); } else { sampBaslat(); }
  }

  // ================= GRAFİKLER + TAHMİN =================
  function kurGrafik() {
    var s = $("sekme-grafik"); if (!s || S.kuruldu.grafik) { return; }
    S.kuruldu.grafik = 1;
    var t = mk("div", "an4-tahmin", "an4-grup"); t.setAttribute("data-an4-grup", "tahmin");
    t.innerHTML = "<header class='an4-bas'><h1>Tahmin</h1><p>Sıradaki yarış için olasılıklar ve bu cihazda kaydedilen tahminlerin başarı karnesi.</p></header>" +
      "<div id='an4-th-moduller'></div>";
    s.appendChild(t);
    var a3 = $("a3-merkez");
    cubukKur("an4-g-cubuk", s, a3, [["#a3-merkez .a3-ozet", "ÖZET"], ["#a3-pilot", "PUAN GELİŞİMİ"], ["#a32-form", "FORM"], ["#a3-takim", "TAKIMLAR"], ["#a33-sprint", "SPRINT / YARIŞ"], ["#a34-pist", "PİST TÜRÜ"]]);
    if (window.MutationObserver && a3) { new MutationObserver(planla).observe(a3, { childList: true }); }
    tahminModulu({ id: "yaris", baslik: "YARIŞ TAHMİNİ", sira: 10, kur: function (kap) { var tp = $("tp-analiz"); if (tp) { kap.appendChild(tp); } var b = mk("p", "an4-th-bos", "an4-bos"); b.hidden = true; kap.appendChild(b); }, ciz: tahminDurum });
    tahminModulu({ id: "sampiyon", baslik: "ŞAMPİYONLUK", sira: 20, ciz: sampiyonYonlendir });
    tahminModulu({ id: "karne", baslik: "BAŞARI KARNESİ", sira: 30, ciz: karneCiz });
    if (window.MutationObserver) { var tp = $("tp-analiz"); if (tp) { new MutationObserver(function () { tahminCiz(); }).observe(tp, { childList: true }); } }
    gorunumUygula("grafik");
  }

  // ---- Prediction v2 genişletme noktası: modül kaydı (sıra + kendi kabı). v1 modülleri: yaris, sampiyon, karne. ----
  function tahminModulu(m) {
    if (!m || !m.id || S.modul.some(function (x) { return x.id === m.id; })) { return false; }
    S.modul.push(m); S.modul.sort(function (a, b) { return (a.sira || 0) - (b.sira || 0); });
    var kok = $("an4-th-moduller"); if (!kok) { return true; }
    var sec = mk("section", "an4-th-" + m.id, "an4-bolum an4-th"); sec.setAttribute("aria-labelledby", "an4-th-" + m.id + "-b");
    sec.innerHTML = "<p class='an4-b' id='an4-th-" + m.id + "-b'>" + esc(m.baslik || m.id) + "</p>";
    var ic = mk("div", null, "an4-th-ic"); sec.appendChild(ic);
    var sonraki = null; S.modul.forEach(function (x) { if (!sonraki && (x.sira || 0) > (m.sira || 0)) { sonraki = $("an4-th-" + x.id); } });
    kok.insertBefore(sec, sonraki);
    if (m.kur) { try { m.kur(ic); } catch (e) { /* modül kurulamadı */ } }
    return true;
  }
  function tahminCiz() {
    if (!v4() || !gorunur($("an4-tahmin"))) { return; }
    S.modul.forEach(function (m) {
      var sec = $("an4-th-" + m.id), ic = sec && sec.querySelector(".an4-th-ic"); if (!ic || !m.ciz) { return; }
      var r; try { r = m.ciz(ic); } catch (e) { r = false; }
      sec.hidden = r === false;
    });
  }
  function hedefT() { return bul(function () { var t = TahminUI.hedefBul(Date.now(), false); return t && !t.gizle ? t : null; }, null); }
  function tahminDurum(ic) {
    var tp = $("tp-analiz"), dolu = !!(tp && tp.firstElementChild), b = $("an4-th-bos");
    var t = hedefT(), key = t ? t.season + "-" + t.round : null, D = bul(function () { return TahminUI._durum; }, {}) || {};
    if (dolu) { if (b) { b.hidden = true; } return true; }
    if (!t) { return false; }                                               // hedef yarış yok (sezon arası): bölüm gizli
    var yukleniyor = !!(D.devam && D.devam[key]) || !(D.deneme && D.deneme[key]);
    if (b) { b.hidden = false; b.textContent = yukleniyor ? "Tahmin hazırlanıyor…" : "Bu yarış için tahmin şu an hesaplanamıyor (yeterli veri yok)."; }
    return true;
  }
  function sampiyonYonlendir(ic) {
    var ana = $("av4-senaryo"), tc = $("tp-sampiyon");
    if (!ana || ana.hidden || !tc) { ic.innerHTML = ""; return false; }       // SENARYO gizliyse (şampiyon belli) panelin kendi şampiyonluk bloğu görünür
    if (!ic.firstElementChild) {
      ic.innerHTML = "<div class='an4-yon'><p>Şampiyonluk tahmini, puan durumu senaryosuyla birlikte <b>ANA SAYFA › SENARYO</b> bölümünde.</p>" +
        "<button type='button' class='an4-btn' data-an4-senaryo>SENARYOYA GİT <span aria-hidden='true'>→</span></button></div>";
    }
    return true;
  }
  function tahminVar() { return !!hedefT() || !!bul(function () { return $("tp-analiz").firstElementChild; }, null) || karneKayit().length > 0; }

  // ---- başarı karnesi: TahminArsiv (cihazdaki yarış öncesi tahminler) + sezon sonuçları (SezonAnaliz önbelleği) ----
  function karneKayit() {
    var o = bul(function () { return TahminArsiv.liste(); }, {}) || {};
    return Object.keys(o).map(function (k) { return o[k]; }).filter(function (k) { return k && k.asamalar && Object.keys(k.asamalar).length; });
  }
  function sonucHaritasi(kayitlar, eksik) {
    var h = {}, sezonlar = {};
    kayitlar.forEach(function (k) { sezonlar[k.season] = 1; });
    Object.keys(sezonlar).forEach(function (s) {
      var c = bul(function () { return JolpicaIstemci.oku("sezon-" + s + "-a3-sonuc"); }, null), v = c && c.veri, satir = v && v.satir;
      if (!satir) { eksik.push(Number(s)); return; }
      satir.forEach(function (r) { var key = s + "-" + r[0]; (h[key] = h[key] || []).push({ position: String(r[4]), Driver: { driverId: r[1] } }); });
    });
    return h;
  }
  function karneCiz(ic) {
    var A = window.TahminArsiv; if (!A) { return false; }
    var kay = karneKayit(), eksik = [], h = sonucHaritasi(kay, eksik);
    eksik.forEach(function (s) {                                             // sonuçlar bu cihazda yoksa mevcut sezon yükleyicisi (önbellekli) bir kez
      if (S.karneIstek[s] || !window.SezonAnaliz) { return; } S.karneIstek[s] = 1;
      SezonAnaliz.yukle(s).then(function () { S.karneImza = null; tahminCiz(); }, function () { /* sonuç yok: değerlendirilmez */ });
    });
    var de = kay.map(function (k) { return { k: k, d: A.degerlendir(k, h[k.season + "-" + k.round]) }; }).filter(function (x) { return x.d && x.d.sonucVar; });
    var imza = kay.length + "|" + de.length + "|" + de.map(function (x) { return x.k.season + "-" + x.k.round; }).join(",");
    if (imza === S.karneImza && ic.firstElementChild) { return true; }
    S.karneImza = imza;
    var not = "<p class='an4-not'>Yalnız bu cihazda, yarış başlamadan önce kaydedilen tahminler değerlendirilir. Sonuçlar Jolpica'dan.</p>";
    if (!de.length) {
      ic.innerHTML = "<p class='an4-bos'>" + (kay.length ? "Kaydedilen tahminlerin yarış sonucu henüz yok; sonuç yayımlanınca burada puanlanır." : "Henüz değerlendirilmiş tahmin yok. Yarış öncesi tahminler kaydedildikçe, sonuç gelince burada puanlanır.") + "</p>" + not;
      return true;
    }
    var oz = A.ozet(h), AS = ["RACE_START_FROZEN", "POST_QUALIFYING", "PRE_WEEKEND"], asama = AS.filter(function (a) { return oz.asamalar[a] && oz.asamalar[a].n; })[0];
    var ETK = { RACE_START_FROZEN: "Yarış başlarken geçerli tahmin", POST_QUALIFYING: "Sıralama sonrası tahmin", PRE_WEEKEND: "Hafta sonu öncesi tahmin" };
    var m = oz.asamalar[asama], yz = function (x) { return x == null ? "—" : Math.round(x * 100) + "%"; };
    var kod = function (id) { var p = pilotlar().filter(function (x) { return x.Driver && x.Driver.driverId === id; })[0]; return p && p.Driver.code ? p.Driver.code : String(id || "").slice(0, 3).toUpperCase(); };
    var satir = de.slice().sort(function (a, b) { return (b.k.season - a.k.season) || (b.k.round - a.k.round); }).slice(0, 6).map(function (x) {
      var v = x.k.asamalar[asama] || x.k.asamalar.RACE_START_FROZEN || x.k.asamalar.POST_QUALIFYING || x.k.asamalar.PRE_WEEKEND;
      var en = (v && v.suruculer || []).slice().sort(function (a, b) { return (b[1] || 0) - (a[1] || 0); })[0];
      var gercek = (h[x.k.season + "-" + x.k.round] || []).slice().sort(function (a, b) { return Number(a.position) - Number(b.position); })[0];
      var tut = en && gercek && en[0] === gercek.Driver.driverId;
      return "<tr><td>" + esc(x.k.round) + "</td><td lang='en'>" + esc(x.k.ad || ("Tur " + x.k.round)) + "</td><td>" + esc(en ? kod(en[0]) : "—") + "</td><td>" + esc(gercek ? kod(gercek.Driver.driverId) : "—") +
        "</td><td class='an4-k-s' data-tut='" + (tut ? "1" : "0") + "'>" + (tut ? "✓" : "✗") + "<span class='bg-sr'>" + (tut ? "doğru" : "yanlış") + "</span></td></tr>";
    }).join("");
    ic.innerHTML = "<p class='an4-alt'>" + esc(ETK[asama] || "") + " · " + esc(m.n) + " yarış</p>" +
      "<div class='an4-karne-m'><div><b>" + esc(Math.round(m.top1Orani * m.n)) + " / " + esc(m.n) + "</b><span>Kazananı ilk sırada bildi</span></div>" +
      "<div><b>" + (m.ortPodyumIsabet == null ? "—" : esc(String(Math.round(m.ortPodyumIsabet * 10) / 10).replace(".", ",")) + " / 3") + "</b><span>Podyum isabeti (ortalama)</span></div>" +
      "<div><b>" + yz(m.ortPuanKapsama) + "</b><span>İlk 10 kapsaması</span></div>" +
      "<div><b>" + yz(m.ortKazananOlasiligi) + "</b><span>Kazanana verilen olasılık (ort.)</span></div></div>" +
      "<div class='kap'><table class='an4-karne-t'><thead><tr><th>Tur</th><th>Yarış</th><th>Tahmin</th><th>Kazanan</th><th><span class='bg-sr'>Sonuç</span></th></tr></thead><tbody>" + satir + "</tbody></table></div>" + not;
    return true;
  }

  // ================= GÖRÜNÜM SEÇİMİ (nav-v4 alt menüsü) =================
  function gorunumUygula(ekran, ad) {
    if (ad) { S.gorunum[ekran] = ad; }
    var s = $(ekran === "profil" ? "sekme-profil" : "sekme-grafik"); if (!s) { return; }
    var g = S.gorunum[ekran];
    if (s.getAttribute("data-an4-gorunum") !== g) { s.setAttribute("data-an4-gorunum", g); }
    if (ekran === "grafik") { tahminCiz(); }
    if (ekran === "profil" && g === "pistler") { pistIzgara(); }
    planla();
  }
  function kur() {
    if (!v4()) { return; }
    kurYaris(); kurProfil(); kurGrafik();
  }
  document.addEventListener("f1-v4-ctx", function (e) {
    if (!v4()) { return; }
    kur();
    var d = e.detail || {};
    if (d.sekme === "profil") { gorunumUygula("profil", d.ctx === "pistler" ? "pistler" : "pilotlar"); }
    if (d.sekme === "grafik") { gorunumUygula("grafik", d.ctx === "tahmin" ? "tahmin" : "grafikler"); }
  });
  document.addEventListener("f1-sekme", function (e) {
    if (!v4()) { return; }
    kur();
    if (e.detail === "profil") { pilotIzgara(); takimIzgara(); pistIzgara(); }
    if (e.detail === "grafik") { tahminCiz(); }
    planla();
  });
  document.addEventListener("f1-sezon-durumu", function () { if (v4()) { pistIzgara(); tsCiz(); tahminCiz(); } });
  window.addEventListener("scroll", function () { if (v4()) { planla(); } }, { passive: true });
  window.addEventListener("resize", function () { if (v4()) { planla(); } });
  document.addEventListener("click", function (e) {
    if (!v4()) { return; }
    var t = e.target, c;
    if ((c = t.closest && t.closest("[data-an4-git]"))) { bolumeGit(c.getAttribute("data-an4-git")); return; }
    if ((c = t.closest && t.closest("[data-an4-pilot]"))) { if (window.ProfilPilot) { ProfilPilot.ac(c.getAttribute("data-an4-pilot"), c); } return; }
    if ((c = t.closest && t.closest("[data-an4-takim]"))) { if (window.ProfilTakim) { ProfilTakim.ac(c.getAttribute("data-an4-takim"), c); } return; }
    if ((c = t.closest && t.closest("[data-an4-filtre]"))) { S.pistFiltre = c.getAttribute("data-an4-filtre"); S.pistImza = null; pistIzgara(); return; }
    if ((c = t.closest && t.closest("[data-an4-samp]"))) { sampTurSec(c.getAttribute("data-an4-samp")); return; }
    if ((c = t.closest && t.closest("#an4-ts-tum"))) { S.tsTum = !S.tsTum; tsCiz(); return; }
    if ((c = t.closest && t.closest("[data-an4-hikaye]"))) {
      S.hikayeAcik = !S.hikayeAcik; yarisDuzen();
      if (!S.hikayeAcik) { var h = $("yh-hikaye"); if (h) { bolumeGit("#yh-hikaye"); } }
      return;
    }
    if ((c = t.closest && t.closest("[data-an4-senaryo]"))) {
      if (typeof window.sekmeAc === "function") { window.sekmeAc("sezon"); }
      var sn = $("av4-senaryo"); if (sn) { try { window.scrollTo(0, Math.max(0, sn.getBoundingClientRect().top + window.pageYOffset - 12)); } catch (x) { /* önemsiz */ } }
    }
  });
  document.addEventListener("input", function (e) { if (v4() && e.target && e.target.id === "an4-ts-ara") { tsCiz(); } });
  document.addEventListener("change", function (e) { if (v4() && e.target && e.target.id === "favori-sec") { S.pilotImza = null; pilotIzgara(); } });

  function hazir() {
    if (!v4()) { return; }
    kur();
    var N = bul(function () { return NavV4._durum; }, null);
    if (N && N.sekme === "profil") { gorunumUygula("profil", N.ctx === "pistler" ? "pistler" : "pilotlar"); }
    if (N && N.sekme === "grafik") { gorunumUygula("grafik", N.ctx === "tahmin" ? "tahmin" : "grafikler"); }
    planla();
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", hazir); } else { hazir(); }
  window.AnalizV4 = { gorunum: gorunumUygula, bolumeGit: bolumeGit, tahminVar: tahminVar, tahminModulu: tahminModulu, tahminCiz: tahminCiz, sampTur: sampTurSec, _durum: S };
})();
