/* UI v4 — ANALİZ MERKEZİ (v4.0 Aşama 4). YALNIZ gizli önizlemede (html[data-v4="1"]) etkin; bayrak yoksa hiçbir şey yapmaz.
   Mevcut DOM düğümleri TAŞINIR (kopya yok, kimlikler aynı). Analiz motorlarına (Prediction, Race Feed, Ghost Lap, Lastik Stratejisi,
   Sezon Analiz Merkezi hesapları) dokunulmaz; bu dosya yalnız yerleşim, görünüm seçimi ve mevcut verinin sunumunu yapar.
   • YARIŞ        (#sekme-yaris): içerik sırası CSS order ile (ÖZET → SONUÇ VE YARIŞ VERİLERİ → DERİN ANALİZ), yapışkan bölüm çubuğu,
                    mobilde uzun Yarışın Hikâyesi kısaltılır ("tamamını göster"). DOM sırası ve motorlar değişmez.
   • PİLOTLAR & TAKIMLAR (#sekme-profil, görünüm "pilotlar"): pilot profilleri ızgarası (standings), takım profilleri ızgarası (resmî
                    constructor sıralaması), mevcut pilot karşılaştırma (taşındı), şampiyonlar arşivi (#sekme-sampiyonlar içeriği taşındı)
                    + Pilot / Takım geçişi. Aşama 4.1: geçmiş sezonlar YEREL veri dosyasından (veri-sampiyonlar.js; F1DB, CC BY 4.0,
                    Wikipedia + Jolpica ile doğrulandı) → arşiv için ağ isteği YOK. İçinde bulunulan sezon canlı puan durumundan.
                    Dosyanın son sezonu ile bu sezon arasında boşluk olursa (ör. yıl dönünce) yalnız o sezonlar JolpicaIstemci ile
                    bir kez alınıp cihazda saklanır (f1-sampiyon-ek-v1). v4'te eski 77 istekli yükleyici (sampiyonBaslat) çalıştırılmaz.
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
  var EK_ANAH = "f1-sampiyon-ek-v1", KISA_LISTE = 10;
  var S = {
    kuruldu: {}, gorunum: { profil: "pilotlar", grafik: "grafikler" }, cubuklar: {}, raf: 0,
    ct: null, ar: { pilot: { tum: false, durum: "bos", hata: false }, takim: { tum: false, durum: "bos", hata: false } }, sampTur: "pilot",
    pistFiltre: "hepsi", pistImza: null, pilotImza: null, takimImza: null, hikayeAcik: false, hikayeTur: null,
    modul: [], karneImza: null, karneIstek: {}
  };

  // E3 (TR/EN): dinamik metinler T(tr, en); kurulumda yazılan sabit metinler data-en niteliği taşır (RUDil.statik dil değişince değiştirir).
  function T(tr, en) { return window.RUDil ? RUDil.L(tr, en) : tr; }
  function de(en) { return " data-en='" + String(en).replace(/'/g, "&#39;") + "'"; }
  function dk(t) { return Array.isArray(t) ? t : [t, t]; }                       // [tr, en] çifti
  function stat(k) { if (window.RUDil && k) { RUDil.statik(k); } }
  function loc() { return window.RUDil ? RUDil.locale() : "tr-TR"; }
  function $(id) { return document.getElementById(id); }
  function v4() { return document.documentElement.getAttribute("data-v4") === "1"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function bul(f, d) { try { var v = f(); return v === undefined ? d : v; } catch (e) { return d; } }
  function mk(tag, id, cls) { var e = document.createElement(tag); if (id) { e.id = id; } if (cls) { e.className = cls; } return e; }
  function gorunur(e) { return !!e && (e.checkVisibility ? e.checkVisibility() : e.offsetParent !== null); }
  function mobil() { return bul(function () { return window.matchMedia("(max-width: 699px)").matches; }, false); }
  function hamKimlik(ad, id) { return !!ad && !!id && String(ad) === String(id) && /^[a-z0-9]+(_[a-z0-9]+)*$/.test(String(ad)); }
  function sayiYaz(x) { var n = Number(x); return isFinite(n) ? (window.RUDil && RUDil.dil() === "en" ? String(n) : String(n).replace(".", ",")) : esc(x); }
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
    baslik = dk(baslik); alt = alt ? dk(alt) : null;
    return "<section class='an4-bolum' id='" + id + "' aria-labelledby='" + id + "-b'><p class='an4-b' id='" + id + "-b'" + de(baslik[1]) + ">" + esc(baslik[0]) + "</p>" +
      (alt ? "<p class='an4-alt'" + de(alt[1]) + ">" + esc(alt[0]) + "</p>" : "") + ic + "</section>";
  }

  // ================= ORTAK: yapışkan bölüm çubuğu =================
  // liste: [[hedefSeçici, etiket]] — hedef görünmüyorsa düğmesi gizlenir; aktif bölüm kaydırmaya göre işaretlenir (rAF, zamanlayıcı yok).
  function cubukKur(id, kap, once, liste) {
    var n = mk("div", id, "an4-cubuk"); n.setAttribute("role", "navigation"); n.setAttribute("aria-label", "Bölümler"); n.setAttribute("data-en-aria-label", "Sections");
    n.innerHTML = "<div class='an4-cubuk-ic'>" + liste.map(function (x) { var e = dk(x[1]); return "<button type='button' data-an4-git='" + esc(x[0]) + "'" + de(e[1]) + ">" + esc(e[0]) + "</button>"; }).join("") + "</div>";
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
      var degisti = false;
      Array.prototype.forEach.call(el.querySelectorAll("[data-an4-git]"), function (b) {
        var a = b === aktif; if ((b.getAttribute("aria-current") === "true") !== a) { degisti = degisti || a; if (a) { b.setAttribute("aria-current", "true"); } else { b.removeAttribute("aria-current"); } }
      });
      var ic = el.querySelector(".an4-cubuk-ic");
      if (ic && aktif && degisti && ic.scrollWidth > ic.clientWidth + 2) {              // aktif kısayol yatayda görünür alana gelir (sayfa dikey kaymaz)
        var l = aktif.offsetLeft, r = l + aktif.offsetWidth;
        if (l < ic.scrollLeft + 8 || r > ic.scrollLeft + ic.clientWidth - 8) { ic.scrollLeft = Math.max(0, l - (ic.clientWidth - aktif.offsetWidth) / 2); }
      }
      if (ic) { tas(ic); }
      var gizle = n < 2; if (el.hidden !== gizle) { el.hidden = gizle; }
    });
  }
  function tas(k) {
    var m = k.scrollWidth - k.clientWidth, t = [];
    if (m > 2 && k.scrollLeft > 2) { t.push("sol"); }
    if (m > 2 && k.scrollLeft < m - 2) { t.push("sag"); }
    var v = t.join(" "); if ((k.getAttribute("data-tas") || "") !== v) { if (v) { k.setAttribute("data-tas", v); } else { k.removeAttribute("data-tas"); } }
    if (!k.__tas) { k.__tas = 1; k.addEventListener("scroll", function () { tas(k); }, { passive: true }); }
  }
  function bolumeGit(sec) {
    var e = hedef(sec); if (!e) { return false; }
    var c = e.closest && e.closest("[data-an4-grup], #sekme-yaris, #sekme-grafik"), bar = c ? c.querySelector(".an4-cubuk:not([hidden])") : null;
    var y = e.getBoundingClientRect().top + window.pageYOffset - ((bar ? bar.offsetHeight : 0) + 10);
    try { window.scrollTo(0, Math.max(0, y)); } catch (x) { /* önemsiz */ }
    var cb = bar && bar.id; S.secili = cb ? { cubuk: cb, sec: sec, y: window.pageYOffset } : null;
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
    [["an4-y-b-ozet", "ÖZET", "SUMMARY"], ["an4-y-b-veri", "SONUÇ VE YARIŞ VERİLERİ", "RESULT AND RACE DATA"], ["an4-y-b-derin", "DERİN ANALİZ", "DEEP DIVE"]].forEach(function (b) {
      var p = mk("p", b[0], "an4-b an4-y-b"); p.textContent = b[1]; p.setAttribute("data-en", b[2]); s.appendChild(p);
    });
    var dv = mk("div", "an4-y-devam", "an4-devam"); dv.hidden = true;
    dv.innerHTML = "<button type='button' class='an4-btn' data-an4-hikaye aria-expanded='false' aria-controls='yh-hikaye'>" + hikayeDugme(false) + "</button>";
    s.appendChild(dv);
    cubukKur("an4-y-cubuk", s, null, [["#yo-kart", ["ÖZET", "SUMMARY"]], ["#yv-detay", ["SONUÇ", "RESULT"]], ["#yh-hikaye", ["HİKÂYE", "STORY"]], ["#ls-strateji", ["STRATEJİ", "STRATEGY"]], ["#gl-ghost", "GHOST LAP"]]);
    stat(s);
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
      b.innerHTML = hikayeDugme(S.hikayeAcik);
    }
  }
  function hikayeDugme(acik) { return acik ? T("HİKÂYEYİ KISALT", "SHOW LESS OF THE STORY") + " <span aria-hidden='true'>↑</span>" : T("HİKÂYENİN TAMAMINI GÖSTER", "SHOW THE FULL STORY") + " <span aria-hidden='true'>↓</span>"; }

  // ================= PİLOTLAR & TAKIMLAR + PİSTLER =================
  function arsivPane(tur) {
    var P = tur === "pilot", ilk = P ? "<th" + de("Driver") + ">Pilot</th><th" + de("Team") + ">Takım</th>" : "<th" + de("Team") + ">Takım</th>";
    return "<div class='an4-samp-pane' id='an4-samp-" + tur + "'" + (P ? "" : " hidden") + ">" +
      "<p class='an4-alt'" + de(P ? "Drivers' championship since 1950." : "Constructors' championship since 1958.") + ">" + (P ? "Pilotlar şampiyonası 1950'den bugüne." : "Takımlar şampiyonası 1958'den bugüne.") + "</p>" +
      "<input id='an4-" + tur + "-ara' class='an4-ar-ara' data-an4-ara='" + tur + "' type='search' placeholder='" + (P ? "Pilot, takım veya sezon ara" : "Takım veya sezon ara") + "' aria-label='" + (P ? "Pilot şampiyonlarında ara" : "Takım şampiyonlarında ara") + "'" +
      " data-en-placeholder='" + (P ? "Search driver, team or season" : "Search team or season") + "' data-en-aria-label='" + (P ? "Search drivers' champions" : "Search constructors' champions") + "'>" +
      "<div class='kap an4-ar-kap'><table><thead><tr><th" + de("Season") + ">Sezon</th>" + ilk + "<th" + de("Pts") + ">Puan</th><th" + de("Wins") + ">Gal.</th></tr></thead><tbody id='an4-" + tur + "-govde'></tbody></table></div>" +
      "<button type='button' class='ui-daralt' id='an4-" + tur + "-tum' data-an4-tum='" + tur + "' hidden aria-controls='an4-" + tur + "-govde' aria-expanded='false'></button></div>";
  }
  function sampHtml() {
    return "<div class='an4-seg' role='group' aria-label='Şampiyon türü' data-en-aria-label='Champion type'>" +
      "<button type='button' data-an4-samp='pilot' aria-pressed='true'" + de("DRIVERS") + ">PİLOTLAR</button><button type='button' data-an4-samp='takim' aria-pressed='false'" + de("CONSTRUCTORS") + ">TAKIMLAR</button></div>" +
      arsivPane("pilot") + arsivPane("takim") +
      "<p class='an4-not' id='an4-ar-kaynak'" + de("Past seasons: F1DB (CC BY 4.0), cross-checked with Wikipedia and Jolpica · this season: live standings (Jolpica).") + ">Geçmiş sezonlar: F1DB (CC BY 4.0), Wikipedia ve Jolpica ile karşılaştırıldı · bu sezon: canlı puan durumu (Jolpica).</p>";
  }
  function kurProfil() {
    var s = $("sekme-profil"); if (!s || S.kuruldu.profil) { return; }
    S.kuruldu.profil = 1;
    var pt = $("pist-govde"), pistKap = pt ? pt.closest(".kap") : null, pistH = null;
    if (pistKap) { var h = pistKap.previousElementSibling; if (h && h.tagName === "H2") { pistH = h; } }
    var g1 = mk("div", "an4-pilotlar", "an4-grup"); g1.setAttribute("data-an4-grup", "pilotlar");
    g1.innerHTML = "<header class='an4-bas'><h1" + de("Drivers & Teams") + ">Pilotlar &amp; Takımlar</h1><p" + de("Profiles, comparisons and every champion since 1950.") + ">Profiller, karşılaştırma ve 1950'den bugüne şampiyonlar.</p></header>" +
      bolumHtml("an4-pt-pilot", ["PİLOTLAR", "DRIVERS"], "<ul class='an4-izgara an4-pilot-izgara' id='an4-pilot-izgara'></ul>", ["Profili açmak için pilota dokun.", "Tap a driver to open their profile."]) +
      bolumHtml("an4-pt-takim", ["TAKIMLAR", "TEAMS"], "<ul class='an4-izgara an4-takim-izgara' id='an4-takim-izgara'></ul>", ["Takım profili: pilotlar, puan katkısı ve sezon.", "Team profile: drivers, points contribution and season."]) +
      bolumHtml("an4-pt-kiyas", ["KARŞILAŞTIR", "COMPARE"], "<div class='an4-ic' id='an4-kiyas-ic'></div>") +
      bolumHtml("an4-pt-samp", ["ŞAMPİYONLAR", "CHAMPIONS"], sampHtml());
    var g2 = mk("div", "an4-pistler", "an4-grup"); g2.setAttribute("data-an4-grup", "pistler");
    g2.innerHTML = "<header class='an4-bas'><h1" + de("Circuits") + ">Pistler</h1><p id='an4-pist-alt'>" + T("Sezon takvimindeki pistler: gerçek pist geometrisi, temel bilgiler ve pist profili.", "Circuits on this season's calendar: real track layouts, key facts and circuit profiles.") + "</p></header>" +
      "<div class='an4-filtre' id='an4-pist-filtre' role='group' aria-label='Pist sınıfı' data-en-aria-label='Circuit category'></div>" +
      "<ul class='an4-izgara an4-pist-izgara' id='an4-pist-izgara' data-filtre='hepsi'></ul>" +
      "<p class='an4-not'" + de("Circuit categories are this app's own classification, not an official FIA category. Layouts: bacinger/f1-circuits (MIT).") + ">Pist sınıfı uygulama içi sınıflandırmadır, resmî FIA kategorisi değildir. Geometri: bacinger/f1-circuits (MIT).</p>" +
      "<div id='an4-pist-tablo' hidden></div>";
    var kiyas = g1.querySelector("#an4-kiyas-ic");
    Array.prototype.slice.call(s.children).forEach(function (c) { if (c !== pistH && c !== pistKap) { kiyas.appendChild(c); } });
    var tb = g2.querySelector("#an4-pist-tablo"); if (pistH) { tb.appendChild(pistH); } if (pistKap) { tb.appendChild(pistKap); }
    s.appendChild(g1); s.appendChild(g2);
    cubukKur("an4-pt-cubuk", g1, g1.querySelector("#an4-pt-pilot"), [["#an4-pt-pilot", ["PİLOTLAR", "DRIVERS"]], ["#an4-pt-takim", ["TAKIMLAR", "TEAMS"]], ["#an4-pt-kiyas", ["KARŞILAŞTIR", "COMPARE"]], ["#an4-pt-samp", ["ŞAMPİYONLAR", "CHAMPIONS"]]]);
    stat(g1); stat(g2);
    if (window.MutationObserver) {
      if (pt) { new MutationObserver(pistIzgara).observe(pt, { childList: true }); }
      var pg = $("pilot-govde"); if (pg) { new MutationObserver(function () { pilotIzgara(); takimIzgara(); arsivCiz("pilot"); }).observe(pg, { childList: true }); }
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (g) { g.forEach(function (x) { if (x.isIntersecting && gorunur($("an4-pt-samp"))) { arsivEk(S.sampTur); } }); }).observe($("an4-pt-samp"));
    }
    gorunumUygula("profil");
    pilotIzgara(); takimIzgara(); pistIzgara(); arsivCiz("pilot"); arsivCiz("takim");
  }

  // ---- pilot profilleri (Aşama 4.1: numara filigranı, sıra + lidere fark, takım rengi bandı, güçlü puan) ----
  function sonTakim(x) { return x.Constructors && x.Constructors.length ? x.Constructors[x.Constructors.length - 1] : {}; }
  function parlaklik(h) {                                  // göreli parlaklık (sRGB) — koyu zeminli takımlarda imza rengi yazı/vurgu rengidir
    var m = /^#?([0-9a-f]{6})$/i.exec(String(h || "")); if (!m) { return 0; }
    var n = parseInt(m[1], 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  // ---- Aşama 4.2: merkezî takım renk kimliği (yalnız v4 kartları; v3 rozetleri / tasarim.js değişmez) ----
  // ana + yardımcı renk; bant = takım kartı başlığı (zemin/yazı, ≥4.5:1); açık/koyu tema için vurgu (üst çizgi),
  // yard (çizginin ikinci rengi + 2. pilot katkısı), numara (filigran), geçiş (kart arka plan tonu).
  // Arayüz için önerilen tonlardır, resmî marka kodu olarak doğrulanmadı. Kırmızı/amber yalnız takımın kendi kimliğinde;
  // LIVE / kritik durum rozetleri bu değişkenleri kullanmaz.
  var KIMLIK = {
    mercedes:    { ana: "#00a19c", yard: "#0b0f12", bant: ["#0b0f12", "#27f4d2"], acik: ["#00a19c", "#0b0f12", "#00a19c", "#00a19c"], koyu: ["#27f4d2", "#c8ccd0", "#27f4d2", "#27f4d2"] },
    redbull:     { ana: "#1e2a6e", yard: "#e30b17", bant: ["#1e2a6e", "#ffffff"], acik: ["#1e2a6e", "#e30b17", "#1e2a6e", "#1e2a6e"], koyu: ["#5b78f0", "#ff3340", "#5b78f0", "#3d5bd9"] },
    ferrari:     { ana: "#d40000", yard: "#ffc800", bant: ["#b80000", "#ffd400"], acik: ["#d40000", "#ffc800", "#d40000", "#d40000"], koyu: ["#ff3b30", "#ffe600", "#ff3b30", "#ff3b30"] },
    mclaren:     { ana: "#ff8000", yard: "#2b2f33", bant: ["#ff8000", "#111111"], acik: ["#e86f00", "#2b2f33", "#ff8000", "#ff8000"], koyu: ["#ff8a1a", "#aeb6bf", "#ff8a1a", "#ff8a1a"] },
    astonmartin: { ana: "#00594f", yard: "#a8b400", bant: ["#00594f", "#e2f0a0"], acik: ["#00594f", "#a8b400", "#00594f", "#00594f"], koyu: ["#2fb38f", "#d7e84a", "#2fb38f", "#1f8a70"] },
    alpine:      { ana: "#0062d1", yard: "#e8338a", bant: ["#0062d1", "#ffffff"], acik: ["#0062d1", "#e8338a", "#e8338a", "#0062d1"], koyu: ["#3d94ff", "#ff7ab8", "#ff7ab8", "#3d94ff"] },
    williams:    { ana: "#1559c7", yard: "#00a3e0", bant: ["#00205b", "#7fd4ff"], acik: ["#1559c7", "#00a3e0", "#1559c7", "#1559c7"], koyu: ["#38b6ff", "#e8f2ff", "#38b6ff", "#38b6ff"] },
    racingbulls: { ana: "#3a5cf0", yard: "#ffffff", bant: ["#f4f6ff", "#1634cc"], acik: ["#3a5cf0", "#9aa8d6", "#6a8cff", "#6a8cff"], koyu: ["#7a9bff", "#ffffff", "#e8eeff", "#7a9bff"] },
    haas:        { ana: "#a0a7b0", yard: "#da291c", bant: ["#d9dde2", "#14171b"], acik: ["#8b929b", "#da291c", "#a0a7b0", "#a0a7b0"], koyu: ["#c3c9d0", "#ff4a3d", "#e1e5ea", "#c3c9d0"] },
    audi:        { ana: "#4a4f55", yard: "#e1002d", bant: ["#2f3337", "#eef0f2"], acik: ["#4a4f55", "#e1002d", "#3d4247", "#4a4f55"], koyu: ["#9aa1a8", "#ff3355", "#8d949b", "#6c737a"] },
    cadillac:    { ana: "#14161a", yard: "#a8904f", bant: ["#0d0e10", "#d4bc7c"], acik: ["#14161a", "#a8904f", "#a8904f", "#a8904f"], koyu: ["#6c727a", "#d4bc7c", "#d4bc7c", "#d4bc7c"] }
  };
  function kimlik(t) {
    if (!t) { return null; }
    var k = KIMLIK[t.key];
    if (k) { return k; }
    var i = parlaklik(t.background) >= 0.035 ? t.background : (t.accent || t.text);   // tanımsız takım: tema rengiyle aynı yapı
    return { ana: i, yard: t.accent || i, bant: [t.background, t.text], acik: [i, t.accent || i, i, i], koyu: [i, t.accent || i, i, i] };
  }
  function stil(t) {
    var k = kimlik(t); if (!k) { return ""; }
    return " style='--an4-t:" + k.bant[0] + ";--an4-tt:" + k.bant[1] + ";--an4-i:" + k.acik[0] + ";--an4-y:" + k.acik[1] + ";--an4-n:" + k.acik[2] + ";--an4-g:" + k.acik[3] +
      ";--an4-ik:" + k.koyu[0] + ";--an4-yk:" + k.koyu[1] + ";--an4-nk:" + k.koyu[2] + ";--an4-gk:" + k.koyu[3] + "'";
  }
  function pilotIzgara() {
    var k = $("an4-pilot-izgara"); if (!k) { return; }
    var l = pilotlar(), fav = favori();
    var imza = l.map(function (x) { return x.Driver && x.Driver.driverId + ":" + x.points + ":" + x.position; }).join("|") + "#" + fav;
    if (imza === S.pilotImza) { return; } S.pilotImza = imza;
    if (!l.length) { k.innerHTML = "<li class='an4-bos'>" + T("Puan durumu yüklenince pilotlar burada görünür.", "Drivers appear here once the standings load.") + "</li>"; return; }
    var lider = Number(l[0].points) || 0;
    k.innerHTML = l.map(function (x, i) {
      var d = x.Driver || {}, c = sonTakim(x), t = tema(c.name), ad = ((d.givenName || "") + " " + (d.familyName || "")).trim();
      var fark = i === 0 ? T("LİDER", "LEADER") : (isFinite(Number(x.points)) ? "−" + sayiYaz(lider - Number(x.points)) : "");
      var f = fav && fav === d.driverId;
      return "<li><button type='button' class='an4-pilot' data-an4-pilot='" + esc(d.driverId) + "'" + (f ? " data-an4-fav='1'" : "") + stil(t) +
        " aria-label='" + esc(T(ad + ", şampiyonada " + x.position + ". sıra, " + x.points + " puan" + (f ? ", favori pilot" : "") + ". Pilot profilini aç", ad + ", P" + x.position + " in the championship, " + x.points + " points" + (f ? ", favourite driver" : "") + ". Open driver profile")) + "'>" +
        (d.permanentNumber ? "<span class='an4-p-filigran' aria-hidden='true'>" + esc(d.permanentNumber) + "</span>" : "") +
        "<span class='an4-p-ust'><span class='an4-p-sira'>P" + esc(x.position) + "</span>" + (fark ? "<span class='an4-p-fark'>" + fark + "</span>" : "") +
        (f ? "<span class='an4-p-fav' title='" + T("Favori pilot", "Favourite driver") + "'>★</span>" : "") + "</span>" +
        "<span class='an4-p-kod'>" + esc(d.code || "") + (d.permanentNumber ? "<small>#" + esc(d.permanentNumber) + "</small>" : "") + "</span>" +
        "<span class='an4-p-ad' lang='en'><small>" + esc(d.givenName || "") + "</small> <b>" + esc(d.familyName || "") + "</b></span>" +
        "<span class='an4-p-takim'>" + rozet(c.name || "-") + "</span>" +
        "<span class='an4-p-alt'><span class='an4-p-puan'><b>" + sayiYaz(x.points) + "</b><small>" + T("PUAN", "POINTS") + "</small></span>" +
        "<span class='an4-p-gal'><b>" + esc(x.wins || 0) + "</b><small>" + T("GALİBİYET", "WINS") + "</small></span></span></button></li>";
    }).join("");
  }
  // ---- takım profilleri (Aşama 4.1: takım bandı, sıra/puan/galibiyet/lidere fark, pilot puan katkısı) ----
  function takimIzgara() {
    var k = $("an4-takim-izgara"); if (!k) { return; }
    var liste = S.ct && S.ct.length ? S.ct : bul(function () { return ProfilVeri.takimlar().map(function (x) { return { id: x.id, ad: x.ad, sira: null, puan: null, galibiyet: null }; }); }, []);
    var pl = pilotlar();
    var imza = liste.map(function (x) { return x.id + ":" + x.puan; }).join("|") + "#" + pl.map(function (p) { return p.points; }).join(",");
    if (imza === S.takimImza) { return; } S.takimImza = imza;
    if (!liste.length) { k.innerHTML = "<li class='an4-bos'>" + T("Takım sıralaması yüklenince takımlar burada görünür.", "Teams appear here once the constructors' standings load.") + "</li>"; return; }
    var lider = liste[0] && liste[0].puan != null ? liste[0].puan : null;
    k.innerHTML = liste.map(function (x, i) {
      var t = tema(x.ad), ad = (t && t.displayName) || x.ad;
      var ps = pl.filter(function (p) { var c = sonTakim(p); return c && (c.constructorId ? c.constructorId === x.id : String(c.name || "").toLowerCase() === String(x.ad || "").toLowerCase()); });
      var top = ps.reduce(function (a, p) { return a + (Number(p.points) || 0); }, 0);
      var pay = top > 0 ? "<span class='an4-t-pay' aria-hidden='true'>" + ps.map(function (p, j) { return "<i style='width:" + (Math.round((Number(p.points) || 0) / top * 1000) / 10) + "%' class='an4-t-pay-" + j + "'></i>"; }).join("") + "</span>" : "";
      var satir = ps.map(function (p, j) {
        return "<span class='an4-t-ps'><i class='an4-t-pay-" + j + "' aria-hidden='true'></i><b>" + esc(p.Driver && p.Driver.code || "") + "</b><span>" + esc(p.Driver && p.Driver.familyName || "") + "</span><em>" + sayiYaz(p.points) + "</em></span>";
      }).join("");
      var fark = x.puan == null ? null : (i === 0 ? T("LİDER", "LEADER") : "−" + sayiYaz(lider - x.puan));
      return "<li><button type='button' class='an4-takim' data-an4-takim='" + esc(x.id) + "'" + stil(t) + " aria-label='" + esc(x.ad + (x.sira != null ? T(", " + x.sira + ". sıra, " + x.puan + " puan", ", P" + x.sira + ", " + x.puan + " points") : "") + T(". Takım profilini aç", ". Open team profile")) + "'>" +
        "<span class='an4-t-bant'>" + (x.sira != null ? "<span class='an4-t-sira'>P" + esc(x.sira) + "</span>" : "") + "<span class='an4-t-ad' lang='en'>" + esc(ad) + "</span>" + (fark ? "<span class='an4-t-fark'>" + fark + "</span>" : "") + "</span>" +
        "<span class='an4-t-govde'>" +
        (x.puan != null ? "<span class='an4-t-m'><span><b>" + sayiYaz(x.puan) + "</b><small>" + T("PUAN", "POINTS") + "</small></span><span><b>" + esc(x.galibiyet || 0) + "</b><small>" + T("GALİBİYET", "WINS") + "</small></span></span>" : "") +
        (satir ? "<span class='an4-t-pl'>" + satir + "</span>" + pay : "") + "</span></button></li>";
    }).join("");
  }
  document.addEventListener("f1-takim-siralama", function (e) {
    try {
      S.ct = ((e.detail && e.detail.liste) || []).map(function (k) { var c = k.Constructor || {}; return { id: c.constructorId, ad: c.name, sira: Number(k.position), puan: Number(k.points), galibiyet: Number(k.wins) }; }).filter(function (x) { return x.id; });
    } catch (x) { S.ct = null; }
    if (v4()) { takimIzgara(); arsivCiz("takim"); }
  });

  // ---- pist kartları ----
  var KAT_SIRA = ["sokak", "yuksek", "teknik", "karma"];
  function katlar() { return bul(function () { return PIST_SINIFLANDIRMA.KATEGORILER; }, {}); }
  function siniflar() { return bul(function () { return PIST_SINIFLANDIRMA.harita(); }, {}); }
  function cizim(id) {
    var Y = bul(function () { return PistSiluetleri.YOL; }, {});
    if (!Y[id]) { return "<div class='an4-pist-yedek' role='img' aria-label='" + T("Pist silueti yok", "No circuit outline") + "'></div>"; }
    return "<svg class='an4-pist-svg' viewBox='0 0 300 200' role='img' aria-label='" + T("Pist geometrisi", "Circuit layout") + "' preserveAspectRatio='xMidYMid meet'>" +
      "<path class='an4-hat-alt' d='" + Y[id] + "'/><path class='an4-hat' d='" + Y[id] + "'/></svg>";
  }
  function pistIzgara() {
    var k = $("an4-pist-izgara"); if (!k) { return; }
    var tk = takvim(), now = Date.now(), sh = siniflar(), K = katlar();
    var imza = tk.map(function (y) { return y.round + ":" + (y.Circuit && y.Circuit.circuitId); }).join("|") + "#" + Math.floor(now / 3600000);
    if (imza === S.pistImza) { return; } S.pistImza = imza;
    if (!tk.length) { k.innerHTML = "<li class='an4-bos'>" + T("Takvim yayınlanınca sezonun pistleri burada görünür.", "This season's circuits appear here once the calendar is published.") + "</li>"; filtreYaz({}); return; }
    var siradaki = null, sayac = {}, sprint = 0;
    var html = tk.map(function (y) {
      var C = y.Circuit || {}, L = C.Location || {}, id = C.circuitId, m = bul(function () { return ProfilPist.model(id); }, null);
      var t0 = zaman(y), bitti = t0 != null && t0 + 3 * 3600 * 1000 < now, durum = bitti ? "biten" : (siradaki === null ? "siradaki" : "yaklasan");
      if (!bitti && siradaki === null) { siradaki = y.round; }
      var kat = sh[id] ? sh[id].kategori : null; if (kat) { sayac[kat] = (sayac[kat] || 0) + 1; }
      var spr = !!(y.Sprint && y.Sprint.date); if (spr) { sprint++; }
      var enG = window.RUDil && RUDil.dil() === "en";   // E3: EN'de yer adları kaynağın (Jolpica) İngilizce adlarıyla; statik Türkçe adlar E4'te
      var yer = (enG ? [L.locality || (m && m.kimlik.sehir), L.country || (m && m.kimlik.ulke)] : [m && m.kimlik.sehir || L.locality, m && m.kimlik.ulke || L.country]).filter(Boolean).map(function (x) { return bul(function () { return window.SezonTakvim && SezonTakvim.sehirGorunen ? SezonTakvim.sehirGorunen(x) : x; }, x); }).join(", ");
      var bay = bul(function () { return PistSiluetleri.bayrak(L.country); }, "");
      var metr = (m && m.teknik ? m.teknik : []).filter(function (t) { return t.k === "uzunluk" || t.k === "tur" || t.k === "ilkgp"; })
        .map(function (t) { return "<div><dt>" + esc(t.k === "uzunluk" ? T("Uzunluk", "Length") : t.k === "tur" ? T("Tur", "Laps") : T("İlk GP", "First GP")) + "</dt><dd>" + esc(enG ? String(t.deger).replace(/(\d),(\d)/g, "$1.$2") : t.deger) + "</dd></div>"; }).join("");
      var kaz = bitti && m && m.sezon && m.sezon.sonuc && m.sezon.sonuc.kazanan ? m.sezon.sonuc.kazanan : null;
      var harita = L.lat != null && L.long != null ? "https://www.google.com/maps?q=" + encodeURIComponent(L.lat + "," + L.long) : null;
      var ad = (m && m.kimlik.ad) || C.circuitName || "";
      if (!ad || hamKimlik(ad, id)) { ad = y.raceName || ""; }            // ham veri kimliği (ör. albert_park) kullanıcıya gösterilmez
      return "<li class='an4-pist" + (kat ? " pp-k-" + esc(kat) : "") + "' data-pist-kart='" + esc(id) + "' data-kat='" + esc(kat || "yok") + "' data-durum='" + durum + "'>" +
        "<div class='an4-pist-ust'><span class='an4-pist-tur'>" + T("TUR ", "ROUND ") + esc(y.round) + "</span>" + (spr ? "<span class='an4-et'>SPRINT</span>" : "") +
        "<span class='an4-pist-durum'>" + (durum === "biten" ? T("TAMAMLANDI", "FINISHED") : durum === "siradaki" ? T("SIRADAKİ", "NEXT") : esc(bul(function () { return new Date(t0).toLocaleDateString(loc(), { day: "numeric", month: "short", timeZone: "Europe/Istanbul" }).toLocaleUpperCase(loc()); }, ""))) + "</span></div>" +
        "<div class='an4-pist-cizim'>" + cizim(id) + "</div>" +
        "<h3 class='an4-pist-ad'>" + esc(ad) + "</h3>" +
        (yer ? "<p class='an4-pist-yer'>" + (bay ? "<span aria-hidden='true'>" + bay + "</span> " : "") + esc(yer) + "</p>" : "") +
        (y.raceName && y.raceName !== ad ? "<p class='an4-pist-gp' lang='en'>" + esc(y.raceName) + "</p>" : "") +
        (metr ? "<dl class='an4-pist-m'>" + metr + "</dl>" : "") +
        (kaz ? "<p class='an4-pist-kaz'><span>" + T("KAZANAN", "WINNER") + "</span> <b>" + esc(kaz.k || kaz.a) + "</b></p>" : "") +
        "<div class='an4-pist-alt'>" + (kat && K[kat] ? "<span class='pp-sinifrozet pp-k-" + esc(kat) + "'>" + esc(T(K[kat].ad, K[kat].adEn || K[kat].ad)) + "</span>" : "<span></span>") +
        "<span class='an4-pist-aks'>" + (harita ? "<a href='" + esc(harita) + "' target='_blank' rel='noopener'>" + T("Harita", "Map") + " ↗</a>" : "") +
        "<button type='button' class='an4-btn' data-pist='" + esc(id) + "' aria-label='" + esc(T(ad + " pist profilini aç", "Open circuit profile: " + ad)) + "'>" + T("PİST PROFİLİ", "CIRCUIT PROFILE") + "</button></span></div></li>";
    }).join("");
    k.innerHTML = html;
    var alt = $("an4-pist-alt");
    if (alt) { alt.textContent = T(yil() + " takvimi · " + tk.length + " pist" + (sprint ? " · " + sprint + " sprint hafta sonu" : "") + ". Gerçek pist geometrisi, temel bilgiler ve pist profili.", yil() + " calendar · " + tk.length + " circuits" + (sprint ? " · " + sprint + " sprint " + (sprint === 1 ? "weekend" : "weekends") : "") + ". Real track layouts, key facts and circuit profiles."); }
    filtreYaz(sayac, tk.length);
  }
  function filtreYaz(sayac, top) {
    var f = $("an4-pist-filtre"); if (!f) { return; }
    var K = katlar(), l = KAT_SIRA.filter(function (k) { return sayac[k]; });
    if (!l.length) { f.innerHTML = ""; f.hidden = true; return; }
    f.hidden = false;
    if (S.pistFiltre !== "hepsi" && !sayac[S.pistFiltre]) { S.pistFiltre = "hepsi"; }
    f.innerHTML = [["hepsi", T("TÜMÜ", "ALL"), top]].concat(l.map(function (k) { return [k, (K[k] ? T(K[k].ad, K[k].adEn || K[k].ad) : k).toLocaleUpperCase(loc()), sayac[k]]; })).map(function (x) {
      return "<button type='button' data-an4-filtre='" + esc(x[0]) + "' aria-pressed='" + (S.pistFiltre === x[0] ? "true" : "false") + "'>" + esc(x[1]) + " <span>" + esc(x[2]) + "</span></button>";
    }).join("");
    var g = $("an4-pist-izgara"); if (g) { g.setAttribute("data-filtre", S.pistFiltre); }
  }

  // ---- şampiyonlar arşivi: yerel veri + bu sezon canlı + (gerekirse) aradaki sezonlar bir kez ağdan ----
  function ekOku() { try { var o = JSON.parse(localStorage.getItem(EK_ANAH) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function ekYaz(o) { try { localStorage.setItem(EK_ANAH, JSON.stringify(o)); } catch (e) { /* kayıtsız devam */ } }
  function yerel() { return bul(function () { return window.SAMPIYON_ARSIV; }, null); }
  function arsivSatirlar(tur) {
    var A = yerel(), bu = yil(), l = [], ek = ekOku();
    var bitti = bul(function () { return typeof buYilBitti === "function" ? buYilBitti() : false; }, false);
    var son = A && A.son ? A.son : bu - 1;
    if (tur === "pilot") {
      var p0 = pilotlar()[0];
      if (p0 && p0.Driver) { var c = sonTakim(p0); l.push({ s: bu, a: (p0.Driver.givenName || "") + " " + (p0.Driver.familyName || ""), t: c.name || "-", p: p0.points, g: p0.wins, lider: !bitti }); }
    } else if (S.ct && S.ct.length) { l.push({ s: bu, t: S.ct[0].ad, p: S.ct[0].puan, g: S.ct[0].galibiyet, lider: !bitti }); }
    for (var y = bu - 1; y > son; y--) { var k = ek[tur + y]; if (k) { l.push(k); } }
    ((A && A[tur]) || []).forEach(function (r) {
      if (r[0] >= bu) { return; }
      l.push(tur === "pilot" ? { s: r[0], a: r[1], t: r[2], p: r[3], g: r[4] } : { s: r[0], t: r[1], p: r[2], g: r[3] });
    });
    return l;
  }
  async function arsivEk(tur) {                          // yalnız dosyanın son sezonu ile bu sezon arasında eksik varsa (ör. yıl dönümü)
    var st = S.ar[tur], A = yerel(), bu = yil(), JI = window.JolpicaIstemci;
    if (!A || !JI || st.durum !== "bos") { return; }
    var ek = ekOku(), eksik = [];
    for (var y = A.son + 1; y < bu; y++) { if (!ek[tur + y]) { eksik.push(y); } }
    if (!eksik.length) { st.durum = "tamam"; return; }
    st.durum = "yukleniyor"; st.hata = false; arsivCiz(tur);
    try {
      for (var i = 0; i < eksik.length; i++) {
        var y2 = eksik[i], r = await JI.al("f1/" + y2 + (tur === "pilot" ? "/driverstandings/" : "/constructorstandings/"));
        var L = r && r.veri && r.veri.StandingsTable && r.veri.StandingsTable.StandingsLists && r.veri.StandingsTable.StandingsLists[0];
        var x = L && (tur === "pilot" ? L.DriverStandings : L.ConstructorStandings); x = x && x[0];
        if (!x) { continue; }
        ek[tur + y2] = tur === "pilot" ? { s: y2, a: x.Driver.givenName + " " + x.Driver.familyName, t: x.Constructors && x.Constructors[0] ? x.Constructors[0].name : "-", p: x.points, g: x.wins }
          : { s: y2, t: x.Constructor.name, p: x.points, g: x.wins };
        ekYaz(ek);
      }
      st.durum = "tamam";
    } catch (e) { st.durum = "bos"; st.hata = true; }
    arsivCiz(tur);
  }
  function arsivCiz(tur) {
    var g = $("an4-" + tur + "-govde"); if (!g) { return; }
    var st = S.ar[tur], a = $("an4-" + tur + "-ara"), q = a ? a.value.trim().toLocaleLowerCase("tr") : "";
    var l = arsivSatirlar(tur).filter(function (x) { return !q || (String(x.a || "") + " " + String(x.t || "")).toLocaleLowerCase("tr").indexOf(q) >= 0 || String(x.s) === q; });
    var gorulen = !q && !st.tum ? l.slice(0, KISA_LISTE) : l;
    var satir = gorulen.map(function (x) {
      var canli = x.lider ? " <small class='ui-soluk'>" + T("lider", "leader") + "</small><br><span class='ui-rozet ui-rozet-canli'><i class='ui-nokta' aria-hidden='true'></i>" + T("SEZON DEVAM EDİYOR", "SEASON IN PROGRESS") + "</span>" : "";
      return "<tr" + (x.lider ? " class='ui-canli'" : "") + "><td class='sezon'>" + esc(x.s) + "</td>" +
        (tur === "pilot" ? "<td><b class='an4-ar-ad'>" + esc(x.a) + "</b>" + canli + "</td><td class='an4-ar-t'>" + esc(x.t) + "</td>" : "<td>" + rozet(x.t) + canli + "</td>") +
        "<td>" + sayiYaz(x.p) + "</td><td>" + esc(x.g) + "</td></tr>";
    }).join("");
    var cs = tur === "pilot" ? 5 : 4;
    if (st.durum === "yukleniyor") { satir += "<tr class='an4-yuk'><td colspan='" + cs + "'>" + T("Son sezonlar yükleniyor…", "Loading recent seasons…") + "</td></tr>"; }
    if (st.hata) { satir += "<tr class='kaynak-satir'><td colspan='" + cs + "'>" + bul(function () { return KaynakDurum.kart(null, true); }, T("Veri alınamadı.", "Data could not be loaded.")) + "</td></tr>"; }
    if (!satir) { satir = "<tr><td colspan='" + cs + "'>" + (q ? T("Eşleşen kayıt yok.", "No matching records.") : T("Veri yok.", "No data.")) + "</td></tr>"; }
    g.innerHTML = satir;
    var b = $("an4-" + tur + "-tum");
    if (b) {
      var goster = !q && l.length > KISA_LISTE;
      b.hidden = !goster; b.setAttribute("aria-expanded", st.tum ? "true" : "false");
      b.innerHTML = "<span>" + (st.tum ? T("Listeyi daralt", "Show fewer") : (tur === "pilot" ? T("Tüm pilot şampiyonlarını göster (", "Show all drivers' champions (") + l.length + ")" : T("Tüm takım şampiyonlarını göster (", "Show all constructors' champions (") + l.length + ")")) + "</span>";
    }
  }
  document.addEventListener("f1-kaynak-yeniden", function () { ["pilot", "takim"].forEach(function (t) { if (S.ar[t].hata) { S.ar[t].hata = false; arsivEk(t); } }); });
  function sampTurSec(t) {
    S.sampTur = t === "takim" ? "takim" : "pilot";
    Array.prototype.forEach.call(document.querySelectorAll("[data-an4-samp]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-an4-samp") === S.sampTur ? "true" : "false"); });
    var p = $("an4-samp-pilot"), k = $("an4-samp-takim"); if (p) { p.hidden = S.sampTur !== "pilot"; } if (k) { k.hidden = S.sampTur !== "takim"; }
    arsivCiz(S.sampTur); if (gorunur($("an4-pt-samp"))) { arsivEk(S.sampTur); }
  }

  // ================= GRAFİKLER + TAHMİN =================
  function kurGrafik() {
    var s = $("sekme-grafik"); if (!s || S.kuruldu.grafik) { return; }
    S.kuruldu.grafik = 1;
    var t = mk("div", "an4-tahmin", "an4-grup"); t.setAttribute("data-an4-grup", "tahmin");
    t.innerHTML = "<header class='an4-bas'><h1" + de("Predictions") + ">Tahmin</h1><p" + de("Probabilities for the next race and a scorecard of the predictions saved on this device.") + ">Sıradaki yarış için olasılıklar ve bu cihazda kaydedilen tahminlerin başarı karnesi.</p></header>" +
      "<div id='an4-th-moduller'></div>";
    s.appendChild(t);
    var a3 = $("a3-merkez");
    cubukKur("an4-g-cubuk", s, a3, [["#a3-merkez .a3-ozet", ["ÖZET", "SUMMARY"]], ["#a3-pilot", ["PUAN GELİŞİMİ", "POINTS PROGRESSION"]], ["#a32-form", "FORM"], ["#a3-takim", ["TAKIMLAR", "TEAMS"]], ["#a33-sprint", ["SPRINT / YARIŞ", "SPRINT / RACE"]], ["#a34-pist", ["PİST TÜRÜ", "CIRCUIT TYPE"]]]);
    if (window.MutationObserver && a3) { new MutationObserver(planla).observe(a3, { childList: true }); }
    tahminModulu({ id: "yaris", baslik: ["YARIŞ TAHMİNİ", "RACE PREDICTION"], sira: 10, kur: function (kap) { var tp = $("tp-analiz"); if (tp) { kap.appendChild(tp); } var b = mk("p", "an4-th-bos", "an4-bos"); b.hidden = true; kap.appendChild(b); }, ciz: tahminDurum });
    tahminModulu({ id: "sampiyon", baslik: ["ŞAMPİYONLUK", "CHAMPIONSHIP"], sira: 20, ciz: sampiyonYonlendir });
    tahminModulu({ id: "karne", baslik: ["BAŞARI KARNESİ", "SCORECARD"], sira: 30, ciz: karneCiz });
    stat(s);
    if (window.MutationObserver) { var tp = $("tp-analiz"); if (tp) { new MutationObserver(function () { tahminCiz(); }).observe(tp, { childList: true }); } }
    gorunumUygula("grafik");
  }

  // ---- Prediction v2 genişletme noktası: modül kaydı (sıra + kendi kabı). v1 modülleri: yaris, sampiyon, karne. ----
  function tahminModulu(m) {
    if (!m || !m.id || S.modul.some(function (x) { return x.id === m.id; })) { return false; }
    S.modul.push(m); S.modul.sort(function (a, b) { return (a.sira || 0) - (b.sira || 0); });
    var kok = $("an4-th-moduller"); if (!kok) { return true; }
    var sec = mk("section", "an4-th-" + m.id, "an4-bolum an4-th"); sec.setAttribute("aria-labelledby", "an4-th-" + m.id + "-b");
    var mb = dk(m.baslik || m.id);   // E3: başlık "metin" ya da [tr, en]
    sec.innerHTML = "<p class='an4-b' id='an4-th-" + m.id + "-b'" + de(mb[1]) + ">" + esc(mb[0]) + "</p>"; stat(sec);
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
    if (b) { b.hidden = false; b.textContent = yukleniyor ? T("Tahmin hazırlanıyor…", "Preparing prediction…") : T("Bu yarış için tahmin şu an hesaplanamıyor (yeterli veri yok).", "A prediction can't be calculated for this race right now (not enough data)."); }
    return true;
  }
  function sampiyonYonlendir(ic) {
    var ana = $("av4-senaryo"), tc = $("tp-sampiyon");
    if (!ana || ana.hidden || !tc) { ic.innerHTML = ""; return false; }       // SENARYO gizliyse (şampiyon belli) panelin kendi şampiyonluk bloğu görünür
    if (!ic.firstElementChild) {
      ic.innerHTML = "<div class='an4-yon'><p>" + T("Şampiyonluk tahmini, puan durumu senaryosuyla birlikte <b>ANA SAYFA › SENARYO</b> bölümünde.", "The championship prediction sits with the standings scenarios under <b>HOME › SCENARIOS</b>.") + "</p>" +
        "<button type='button' class='an4-btn' data-an4-senaryo>" + T("SENARYOYA GİT", "GO TO SCENARIOS") + " <span aria-hidden='true'>→</span></button></div>";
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
    var not = "<p class='an4-not'>" + T("Yalnız bu cihazda, yarış başlamadan önce kaydedilen tahminler değerlendirilir. Sonuçlar Jolpica'dan.", "Only predictions saved on this device before the race starts are scored. Results from Jolpica.") + "</p>";
    if (!de.length) {
      ic.innerHTML = "<p class='an4-bos'>" + (kay.length ? T("Kaydedilen tahminlerin yarış sonucu henüz yok; sonuç yayımlanınca burada puanlanır.", "The saved predictions have no race result yet; they will be scored here once results are published.") : T("Henüz değerlendirilmiş tahmin yok. Yarış öncesi tahminler kaydedildikçe, sonuç gelince burada puanlanır.", "No predictions have been scored yet. Pre-race predictions are saved and scored here once the result is in.")) + "</p>" + not;
      return true;
    }
    var oz = A.ozet(h), AS = ["RACE_START_FROZEN", "POST_QUALIFYING", "PRE_WEEKEND"], asama = AS.filter(function (a) { return oz.asamalar[a] && oz.asamalar[a].n; })[0];
    var ETK = { RACE_START_FROZEN: T("Yarış başlarken geçerli tahmin", "Prediction locked at race start"), POST_QUALIFYING: T("Sıralama sonrası tahmin", "Post-qualifying prediction"), PRE_WEEKEND: T("Hafta sonu öncesi tahmin", "Pre-weekend prediction") };
    var m = oz.asamalar[asama], yz = function (x) { return x == null ? "—" : Math.round(x * 100) + "%"; };
    var kod = function (id) { var p = pilotlar().filter(function (x) { return x.Driver && x.Driver.driverId === id; })[0]; return p && p.Driver.code ? p.Driver.code : String(id || "").slice(0, 3).toUpperCase(); };
    var satir = de.slice().sort(function (a, b) { return (b.k.season - a.k.season) || (b.k.round - a.k.round); }).slice(0, 6).map(function (x) {
      var v = x.k.asamalar[asama] || x.k.asamalar.RACE_START_FROZEN || x.k.asamalar.POST_QUALIFYING || x.k.asamalar.PRE_WEEKEND;
      var en = (v && v.suruculer || []).slice().sort(function (a, b) { return (b[1] || 0) - (a[1] || 0); })[0];
      var gercek = (h[x.k.season + "-" + x.k.round] || []).slice().sort(function (a, b) { return Number(a.position) - Number(b.position); })[0];
      var tut = en && gercek && en[0] === gercek.Driver.driverId;
      return "<tr><td>" + esc(x.k.round) + "</td><td lang='en'>" + esc(x.k.ad || (T("Tur ", "Round ") + x.k.round)) + "</td><td>" + esc(en ? kod(en[0]) : "—") + "</td><td>" + esc(gercek ? kod(gercek.Driver.driverId) : "—") +
        "</td><td class='an4-k-s' data-tut='" + (tut ? "1" : "0") + "'>" + (tut ? "✓" : "✗") + "<span class='bg-sr'>" + (tut ? T("doğru", "correct") : T("yanlış", "wrong")) + "</span></td></tr>";
    }).join("");
    ic.innerHTML = "<p class='an4-alt'>" + esc(ETK[asama] || "") + " · " + esc(m.n) + T(" yarış", m.n === 1 ? " race" : " races") + "</p>" +
      "<div class='an4-karne-m'><div><b>" + esc(Math.round(m.top1Orani * m.n)) + " / " + esc(m.n) + "</b><span>" + T("Kazananı ilk sırada bildi", "Winner predicted as favourite") + "</span></div>" +
      "<div><b>" + (m.ortPodyumIsabet == null ? "—" : esc(sayiYaz(Math.round(m.ortPodyumIsabet * 10) / 10)) + " / 3") + "</b><span>" + T("Podyum isabeti (ortalama)", "Podium hits (average)") + "</span></div>" +
      "<div><b>" + yz(m.ortPuanKapsama) + "</b><span>" + T("İlk 10 kapsaması", "Top 10 coverage") + "</span></div>" +
      "<div><b>" + yz(m.ortKazananOlasiligi) + "</b><span>" + T("Kazanana verilen olasılık (ort.)", "Probability given to the winner (avg.)") + "</span></div></div>" +
      "<div class='kap'><table class='an4-karne-t'><thead><tr><th>" + T("Tur", "Rd") + "</th><th>" + T("Yarış", "Race") + "</th><th>" + T("Tahmin", "Predicted") + "</th><th>" + T("Kazanan", "Winner") + "</th><th><span class='bg-sr'>" + T("Sonuç", "Result") + "</span></th></tr></thead><tbody>" + satir + "</tbody></table></div>" + not;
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
    if (e.detail === "profil") { pilotIzgara(); takimIzgara(); pistIzgara(); arsivCiz("pilot"); }
    if (e.detail === "grafik") { tahminCiz(); }
    planla();
  });
  document.addEventListener("f1-sezon-durumu", function () { if (v4()) { pistIzgara(); arsivCiz("pilot"); arsivCiz("takim"); tahminCiz(); } });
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
    if ((c = t.closest && t.closest("[data-an4-tum]"))) { var tr = c.getAttribute("data-an4-tum"); S.ar[tr].tum = !S.ar[tr].tum; arsivCiz(tr); return; }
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
  document.addEventListener("input", function (e) { var a = v4() && e.target && e.target.getAttribute && e.target.getAttribute("data-an4-ara"); if (a) { arsivCiz(a); } });
  document.addEventListener("change", function (e) { if (v4() && e.target && e.target.id === "favori-sec") { S.pilotImza = null; pilotIzgara(); } });

  // E3: dil değişince bu dosyanın çizdiği bölümler mevcut veriden yeniden yazılır (sabit başlıklar dil.js statik ile); istek yok
  document.addEventListener("ru-dil-degisti", function () {
    if (!v4()) { return; }
    S.pilotImza = S.takimImza = S.pistImza = S.karneImza = null;
    var y = document.querySelector("#an4-th-sampiyon .an4-th-ic"); if (y) { y.innerHTML = ""; }
    var hb = document.querySelector("#an4-y-devam button"); if (hb) { hb.innerHTML = hikayeDugme(S.hikayeAcik); }
    try { pilotIzgara(); takimIzgara(); pistIzgara(); arsivCiz("pilot"); arsivCiz("takim"); tahminCiz(); } catch (e) { /* önemsiz */ }
    planla();
  });
  function hazir() {
    if (!v4()) { return; }
    try { window.sampiyonBaslat = function () { /* v4: arşiv yerel veriden (veri-sampiyonlar.js); eski sezon sezon yükleyici çalışmaz */ }; } catch (e) { /* önemsiz */ }
    kur();
    var N = bul(function () { return NavV4._durum; }, null);
    if (N && N.sekme === "profil") { gorunumUygula("profil", N.ctx === "pistler" ? "pistler" : "pilotlar"); }
    if (N && N.sekme === "grafik") { gorunumUygula("grafik", N.ctx === "tahmin" ? "tahmin" : "grafikler"); }
    planla();
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", hazir); } else { hazir(); }
  window.AnalizV4 = { gorunum: gorunumUygula, bolumeGit: bolumeGit, tahminVar: tahminVar, tahminModulu: tahminModulu, takimKimlik: function (ad) { return kimlik(tema(ad)); }, KIMLIK: KIMLIK, tahminCiz: tahminCiz, sampTur: sampTurSec, _durum: S };
})();
