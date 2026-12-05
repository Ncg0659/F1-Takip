/* UI v4 — NAVİGASYON KABUĞU (v4.0 Aşama 1). YALNIZ GİZLİ ÖNİZLEMEDE etkin: html[data-v4="1"] (adres: ?nav=v4; çıkış: ?nav=v3).
   • Yayındaki v3 düzeni DEĞİŞMEZ: bayrak yoksa bu dosya hiçbir DOM/stil değişikliği yapmaz (yalnız olay dinleyicisi kurar ve döner).
   • İçerik TAŞINMAZ (Aşama 2+). Her düğme mevcut window.sekmeAc(ad)'ı çağırır; ekranların kimlikleri ve yan etkileri aynen kalır.
   • 4 ana sekme: ANA SAYFA · YARIŞ HAFTASI · ANALİZ · KEŞFET. Alt menüler kullanıcı onaylı listedir.
   • ANA SAYFA (Aşama 2) = #sekme-sezon + akıllı durum kartı (ana-v4.js). v4'te "bugun" ekranı açılmaz; sekmeAc("bugun") ana sayfaya yönlenir.
   • Aşama 4: ANALİZ alt bölümleri kalıcı içerik düzeninde (analiz-v4.js). Geçici PROFİLLER / ŞAMPİYONLAR seçicisi kalktı (#seg-v4 boş ve gizli kalır);
     PİLOTLAR & TAKIMLAR ve PİSTLER aynı ekranın (#sekme-profil) iki görünümü, GRAFİKLER ve TAHMİN #sekme-grafik'in iki görünümü (f1-v4-ctx olayı).
     sekmeAc("sampiyonlar") v4'te PİLOTLAR & TAKIMLAR › ŞAMPİYONLAR'a yönlenir. Alt menüde SERİLER kısayolu → KEŞFET › SERİLER (içerik tek yerde).
     Dışarıdan gelen sekmeAc("profil"/"grafik") (arama, bağlantılar) varsayılan görünümü açar; yalnız alt menü / "DETAYLI TAHMİN" bağlantısı görünüm seçer.
   • Canlı durum: YENİ HESAP YOK — BugunV3.modBelirle() okunur. canli + gercek (Race Feed doğrulaması) → kırmızı LIVE;
     canli ama doğrulanmamış → amber LIVE TAHMİNİ. Canlıyken YARIŞ HAFTASI tek dokunuşla CANLI (sekme-gun) açar.
   • Yeni fetch / zamanlayıcı / polling / depolama anahtarı YOK (bayrak f1-nav4 index.html başlığında yazılır). Yeniden değerlendirme:
     f1-sekme olayı + mevcut saat çubuğu (#rc-saat) gözlemcisi (10 sn'de bir okuma). */
(function () {
  "use strict";
  var ANA = { bugun: "ana", sezon: "ana", hafta: "hafta", sprint: "hafta", gun: "hafta", yaris: "analiz", profil: "analiz", sampiyonlar: "analiz", grafik: "analiz", ozet: "analiz", diger: "kesfet" };
  var CTX = {
    hafta: ["program", "sprint", "canli"],
    analiz: ["yaris", "pilotlar", "pistler", "grafikler", "tahmin", "ozet", "serilerk"],
    kesfet: ["ogren", "seriler"]
  };
  var HEDEF = { ozet: "ozet", program: "hafta", sprint: "sprint", canli: "gun", yaris: "yaris", pilotlar: "profil", pistler: "profil", grafikler: "grafik", tahmin: "grafik", seriler: "diger", serilerk: "diger", ogren: "diger" };
  var KISAYOL = { serilerk: 1 };                      // alt menüde başka ana sekmeye giden kısayol (vurgulanmaz)
  var IK = {
    ana: "<path d='M3 11l9-7 9 7'/><path d='M5 10v10h14V10'/>",
    hafta: "<path d='M5 21V4M5 4h11l-2 4 2 4H5'/>",
    analiz: "<path d='M4 20V10M10 20V4M16 20v-8M22 20H2'/>",
    kesfet: "<circle cx='12' cy='12' r='9'/><path d='M15 9l-2 5-5 1 2-5z'/>"
  };
  var T = window.RUDil.t;
  var ANA_SEKMELER = ["ana", "hafta", "analiz", "kesfet"];
  var S = { sekme: null, ctx: null, seg: null, canli: null, imza: null, tik: 0, kuruldu: false, haftaSon: "program", istek: null };

  function $(id) { return document.getElementById(id); }
  function v4() { return document.documentElement.getAttribute("data-v4") === "1"; }
  // v4.1 Sezon Sonu Özeti — gizli önizleme: bayrak sezon-ozeti-ui.js'te yazılır (?ozet=1 / ?ozet=0); burada yalnız okunur. Bayrak yoksa menüde görünmez.
  function ozetVar() { try { var q = new URLSearchParams(location.search).get("ozet"); if (q === "1") { return true; } if (q === "0") { return false; } return localStorage.getItem("f1-ozet-onizleme") === "1"; } catch (e) { return false; } }
  function git(ad) { if (typeof window.sekmeAc === "function") { window.sekmeAc(ad); } }
  function sprintVar() { var b = $("btn-sprint"); return !!b && !b.hidden; }
  function tahminVar() {                            // TAHMİN: sıradaki yarış hedefi, dolu panel ya da karnede kayıt varsa (analiz-v4.js); yoksa gizli
    try { if (window.AnalizV4 && AnalizV4.tahminVar) { return !!AnalizV4.tahminVar(); } } catch (e) { /* aşağıya düş */ }
    var t = $("tp-analiz"); return !!t && !t.hidden && !!t.firstElementChild;
  }

  // ---------- canlı durum (yalnız okuma) ----------
  function canliOku() {
    var m = null;
    try { if (window.BugunV3 && BugunV3.modBelirle) { m = BugunV3.modBelirle(Date.now()); } } catch (e) { m = null; }
    if (!m || m.mod !== "A" || !m.canli) { return null; }
    return m.gercek ? "live" : "tahmin";
  }

  // ---------- kurulum ----------
  function kur() {
    if (S.kuruldu) { return true; }
    var eski = $("nav-v3"); if (!eski || !eski.parentNode) { return false; }
    var nav = document.createElement("div");
    nav.id = "nav-v4"; nav.setAttribute("role", "navigation"); nav.setAttribute("aria-label", T("anaMenu"));
    nav.innerHTML = ANA_SEKMELER.map(function (k) {
      return "<button type='button' id='nv4-" + k + "' data-nv4='" + k + "' aria-label='" + T(k) + "'>" +
        "<svg class='nv4-ik' viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + IK[k] + "</svg>" +
        "<span class='nv4-u'>" + T(k) + "</span><span class='nv4-k'>" + T(k) + "</span>" +
        (k === "hafta" ? "<span class='nv4-durum' id='nv4-durum' hidden></span>" : "") + "</button>";
    }).join("");
    var ctx = document.createElement("div"); ctx.id = "ctx-v4"; ctx.setAttribute("role", "navigation"); ctx.setAttribute("aria-label", T("altMenu")); ctx.hidden = true;
    var seg = document.createElement("div"); seg.id = "seg-v4"; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", T("bolumSecimi")); seg.hidden = true;
    eski.parentNode.insertBefore(nav, eski);
    var ectx = $("ctx-v3"); var sonra = ectx && ectx.parentNode === eski.parentNode ? ectx.nextSibling : eski.nextSibling;
    eski.parentNode.insertBefore(ctx, sonra); eski.parentNode.insertBefore(seg, ctx.nextSibling);
    S.kuruldu = true; return true;
  }
  function logoKur() {
    var sol = document.querySelector("#rc-bar .rc-sol"); if (!sol || sol.getAttribute("data-nv4-logo")) { return; }
    sol.setAttribute("data-nv4-logo", "1"); sol.setAttribute("role", "button"); sol.setAttribute("tabindex", "0"); sol.setAttribute("aria-label", window.RUDil ? window.RUDil.t("anaSayfa") : "Race Unfolded — ana sayfa");
    var vars = window.__V4_VARSAYILAN === true;   // Aşama 6: v4 varsayılansa "önizleme" dili yok; yalnız sayfa sonunda eski düzene dönüş bağlantısı
    if (!vars) {
      var cip = document.createElement("a"); cip.id = "nv4-onizleme"; cip.href = "?nav=v3"; cip.className = "nv4-onizleme";
      sol.parentNode.insertBefore(cip, sol.nextSibling);
    }
    if (!$("nv4-cikis")) {                         // mobil: üst çubuk dar → çıkış bağlantısı sayfa sonunda
      var alt = document.createElement("p"); alt.id = "nv4-cikis"; alt.className = "nv4-cikis" + (vars ? " nv4-cikis-hep" : "");
      document.body.appendChild(alt);
    }
  }

  // ---------- çizim ----------
  function ctxVarsayilan(ad) {
    if (ad === "hafta") { return "program"; } if (ad === "sprint") { return "sprint"; } if (ad === "gun") { return "canli"; }
    if (ad === "yaris") { return "yaris"; } if (ad === "sampiyonlar") { return "pilotlar"; }
    var ist = S.istek; S.istek = null;
    if (ad === "diger") { return ist === "ogren" ? "ogren" : "seriler"; }   // KEŞFET: ÖĞREN / SERİLER aynı ekranın (#sekme-diger) iki görünümü              // yalnız alt menü / "DETAYLI TAHMİN" görünüm seçer; dış çağrı varsayılanı açar
    if (ad === "profil") { return ist === "pistler" ? "pistler" : "pilotlar"; }
    if (ad === "grafik") { return ist === "tahmin" ? "tahmin" : "grafikler"; }
    if (ad === "ozet") { return "ozet"; }
    return null;
  }
  function render(ad) {
    if (!v4() || !kur()) { return; }
    if (ad === "bugun") {                                       // v4: BUGÜN özeti ana sayfanın içinde → ana sayfaya yönlen
      try { if (window.AnaV4 && AnaV4.kur) { AnaV4.kur(); } } catch (e) {}
      git("sezon"); return;
    }
    if (ad === "sampiyonlar") {                                 // v4: şampiyonlar arşivi PİLOTLAR & TAKIMLAR'ın bölümü
      S.istek = "pilotlar"; git("profil");
      try { if (window.AnalizV4) { AnalizV4.sampTur("pilot"); AnalizV4.bolumeGit("#an4-pt-samp"); } } catch (e) {}
      return;
    }
    S.sekme = ad; var ana = ANA[ad] || null;
    S.ctx = ctxVarsayilan(ad);
    S.seg = null;
    if (ana === "hafta") { S.haftaSon = S.ctx; }
    ["ana", "hafta", "analiz", "kesfet"].forEach(function (k) {
      var b = $("nv4-" + k); if (!b) { return; }
      if (k === ana) { b.setAttribute("aria-current", "page"); } else { b.removeAttribute("aria-current"); }
    });
    yaz();
    try { document.dispatchEvent(new CustomEvent("f1-v4-ctx", { detail: { sekme: ad, ctx: S.ctx } })); } catch (e) {}
  }
  function yaz() {
    var ana = ANA[S.sekme] || null;
    var liste = (ana && CTX[ana] ? CTX[ana] : []).filter(function (x) {
      if (x === "sprint") { return sprintVar(); }
      if (x === "tahmin") { return tahminVar(); }
      if (x === "ozet") { return ozetVar(); }
      return true;
    });
    var sl = [];
    var imza = [ana, S.ctx, S.seg, liste.join(",")].join("|");
    if (imza === S.imza) { return; }
    S.imza = imza;
    var c = $("ctx-v4"), g = $("seg-v4");
    c.hidden = !liste.length;
    c.innerHTML = liste.map(function (x) {
      var a = x === S.ctx, ad = T(KISAYOL[x] ? "seriler" : x);
      if (KISAYOL[x]) { return "<button type='button' id='cx4-" + x + "' data-cx4='" + x + "' class='cx4-kisayol' aria-label='" + T("kesfetteAc", { ad: ad }) + "'>" + ad + "<span aria-hidden='true'>↗</span></button>"; }
      return "<button type='button' id='cx4-" + x + "' data-cx4='" + x + "'" + (a ? " aria-current='page'" : "") + ">" + ad + "</button>";
    }).join("");
    yatayOrtala(c);
    g.hidden = !sl.length;
    g.innerHTML = sl.length ? sl.map(function (x) {
      var a = x[0] === S.seg;
      return "<button type='button' id='sg4-" + x[0] + "' data-sg4='" + x[0] + "' aria-pressed='" + (a ? "true" : "false") + "'>" + x[1] + "</button>";
    }).join("") : "";
  }
  // Aşama 4.1: yatay kaydırılan alt menü — seçili öğe görünür alana gelir (yalnız yatay kaydırma, sayfa dikey kaymaz),
  // taşan kenar data-tas ile işaretlenir (CSS soluk kenar = "devamı var"). Zamanlayıcı/rAF yok; çizim anında ölçülür, resize/load'da yeniden ortalanır.
  function tasIsaretle(k) {
    if (!k) { return; }
    var m = k.scrollWidth - k.clientWidth, t = [];
    if (m > 2 && k.scrollLeft > 2) { t.push("sol"); }
    if (m > 2 && k.scrollLeft < m - 2) { t.push("sag"); }
    var v = t.join(" "); if ((k.getAttribute("data-tas") || "") !== v) { if (v) { k.setAttribute("data-tas", v); } else { k.removeAttribute("data-tas"); } }
  }
  function yatayOrtala(k) {
    if (!k) { return; }
    var f = function () {
      var a = k.querySelector("[aria-current]");
      if (a && k.scrollWidth > k.clientWidth + 2) {
        var hedef = a.offsetLeft - (k.clientWidth - a.offsetWidth) / 2;
        k.scrollLeft = Math.max(0, Math.min(hedef, k.scrollWidth - k.clientWidth));
      }
      tasIsaretle(k);
    };
    f();  // offsetLeft/scrollWidth okuması düzeni o an hesaplatır; ek kare beklemeye gerek yok
    k.__f = f;
    if (!k.__tas) { k.__tas = 1; k.addEventListener("scroll", function () { tasIsaretle(k); }, { passive: true }); window.addEventListener("resize", function () { k.__f(); }); window.addEventListener("load", function () { k.__f(); }); }
  }
  function durumYaz() {
    var d = $("nv4-durum"), b = $("nv4-hafta"); if (!d || !b) { return; }
    var c = canliOku(); if (c === S.canli) { return; }
    S.canli = c;
    d.hidden = !c; d.className = "nv4-durum" + (c ? " nv4-" + c : "");
    d.textContent = c === "live" ? "LIVE" : (c === "tahmin" ? T("canliTahmini") : "");
    b.setAttribute("aria-label", T("hafta") + (c === "live" ? T("canliDogrulandi") : c === "tahmin" ? T("canliOlasi") : ""));
    b.setAttribute("data-canli", c || "");
  }

  function dilYaz() {
    if (!v4() || !$("nav-v4")) { return; }
    $("nav-v4").setAttribute("aria-label", T("anaMenu"));
    $("ctx-v4").setAttribute("aria-label", T("altMenu"));
    $("seg-v4").setAttribute("aria-label", T("bolumSecimi"));
    ANA_SEKMELER.forEach(function (k) {
      var b = $("nv4-" + k);
      b.setAttribute("aria-label", T(k));
      b.querySelector(".nv4-u").textContent = T(k);
      b.querySelector(".nv4-k").textContent = T(k);
    });
    var logo = document.querySelector("#rc-bar .rc-sol[data-nv4-logo]");
    if (logo) { logo.setAttribute("aria-label", T("anaSayfa")); }
    var vars = window.__V4_VARSAYILAN === true;
    var cip = $("nv4-onizleme"), alt = $("nv4-cikis");
    if (cip) {
      cip.title = T("yayindakiGorunum");
      cip.innerHTML = "<span>v4</span><span class='nv4-oz-u'>" + T("onizleme") + "</span><span>· " + T("cik") + "</span>";
    }
    if (alt) {
      alt.innerHTML = T(vars ? "yeniGorunum" : "onizlemeAcik") + " · <a href='?nav=v3'>" +
        T(vars ? "eskiGorunum" : "yayindakiGorunum") + "</a>";
    }
    S.imza = null;
    S.canli = undefined;
    yaz();
    durumYaz();
  }

  // ---------- olaylar ----------
  document.addEventListener("ru-dil-degisti", dilYaz);
  document.addEventListener("f1-sekme", function (e) { render(e.detail); });
  document.addEventListener("click", function (e) {
    if (!v4()) { return; }
    var t = e.target;
    var lg = t.closest && t.closest("#rc-bar .rc-sol[data-nv4-logo]");
    if (lg) { git("sezon"); window.scrollTo(0, 0); return; }
    var n = t.closest && t.closest("#nav-v4 [data-nv4]");
    if (n) {
      var k = n.getAttribute("data-nv4");
      if (k === "ana") { git("sezon"); }
      else if (k === "hafta") {
        if (canliOku()) { git("gun"); }                                   // canlıyken tek dokunuş: CANLI
        else { var h = S.haftaSon === "sprint" && !sprintVar() ? "program" : S.haftaSon; git(HEDEF[h] || "hafta"); }
      }
      else if (k === "analiz") { S.ctx = "yaris"; git("yaris"); }
      else if (k === "kesfet") { S.istek = "ogren"; git("diger"); }
      window.scrollTo(0, 0); return;
    }
    var c = t.closest && t.closest("#ctx-v4 [data-cx4]");
    if (c) {
      var h2 = c.getAttribute("data-cx4");
      var hd = HEDEF[h2];
      if (KISAYOL[h2]) { git(hd); window.scrollTo(0, 0); return; }
      S.istek = h2;
      if (S.sekme === hd) { render(hd); } else { git(hd); }
      window.scrollTo(0, 0);
      return;
    }
    var g = t.closest && t.closest("#seg-v4 [data-sg4]");
    if (g) { var sg = g.getAttribute("data-sg4"); git(sg); window.scrollTo(0, 0); }
  });
  document.addEventListener("click", function (e) {             // tahmin kısa kartı "DETAYLI TAHMİN" → ANALİZ › TAHMİN (prediction-ui sekmeAc("grafik") çağırır)
    if (v4() && e.target && e.target.closest && e.target.closest("[data-tp-git]")) { S.istek = "tahmin"; }
  }, true);
  document.addEventListener("keydown", function (e) {
    if (!v4() || (e.key !== "Enter" && e.key !== " ")) { return; }
    var lg = e.target && e.target.closest && e.target.closest("#rc-bar .rc-sol[data-nv4-logo]");
    if (lg) { e.preventDefault(); git("sezon"); }
  });

  function gorunen() {
    var b = Object.keys(ANA);
    for (var i = 0; i < b.length; i++) { var e = $("sekme-" + b[i]); if (e && !e.hidden) { return b[i]; } }
    return null;
  }
  function hazir() {
    if (!v4()) { return; }
    if (!kur()) { return; }
    logoKur();
    var a = gorunen(); if (a) { render(a); }
    dilYaz();
    if (window.MutationObserver) {
      var sb = $("btn-sprint"); if (sb) { new MutationObserver(function () { S.imza = null; yaz(); }).observe(sb, { attributes: true, attributeFilter: ["hidden"] }); }
      var tp = $("tp-analiz"); if (tp) { new MutationObserver(function () { S.imza = null; yaz(); }).observe(tp, { attributes: true, attributeFilter: ["hidden"], childList: true }); }
      var bar = $("rc-bar");
      if (bar) { new MutationObserver(function () { logoKur(); }).observe(bar, { childList: true }); }
      var saat = $("rc-saat");
      if (saat) { new MutationObserver(function () { S.tik = (S.tik + 1) % 10; if (S.tik === 0) { durumYaz(); } }).observe(saat, { childList: true, characterData: true, subtree: true }); }
      document.addEventListener("f1-feed-guncel", durumYaz);
      document.addEventListener("f1-sezon-durumu", function () { S.imza = null; yaz(); });   // TAHMİN hedefi veri gelince belirir
      document.addEventListener("f1-sekme", durumYaz);
    }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", hazir); } else { hazir(); }
  window.NavV4 = { render: render, canliOku: canliOku, durumYaz: durumYaz, _durum: S, _yeniden: function () { S.imza = null; S.canli = undefined; hazir(); } };
})();
