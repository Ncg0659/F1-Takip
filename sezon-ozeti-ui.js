/* SEZON SONU ÖZETİ — ARAYÜZ v1 (Faz 1, gizli önizleme). Yalnız v4 ANALİZ › SEZON ÖZETİ (aç: ?ozet=1, kapat: ?ozet=0).
   • Veri: aynı adresteki statik veri/sezon/<yıl>.js (F1DB, CC BY 4.0). Dış API isteği YOK; Service Worker önbelleğinden çevrimdışı açılır.
   • Hesap: sezon-ozeti.js (SezonOzeti.hesapla). Burada yalnız çizim.
   • Hareketli puan grafiği yalnız oynat düğmesiyle ve yalnız ekran açıkken çalışır; başka sekmeye geçince / sayfa gizlenince durur.
     "Hareketi azalt" tercihinde geçiş animasyonu ve otomatik oynatma yok (kaydırıcı çalışır).
   • Favori pilot ("f1-favori", Jolpica kimliği) yalnız nötr çerçeveyle vurgulanır. Kırmızı/amber kullanılmaz. */
(function () {
  "use strict";
  // gizli önizleme bayrağı: ?ozet=1 açar (cihazda kalıcı), ?ozet=0 kapatır (nav-v4.js yalnız okur)
  try { var __oz = new URLSearchParams(location.search).get("ozet"); if (__oz === "1") { localStorage.setItem("f1-ozet-onizleme", "1"); } else if (__oz === "0") { localStorage.removeItem("f1-ozet-onizleme"); } } catch (e) {}
  var SEZONLAR = [2026, 2025];                                   // Faz 2: geçmiş sezon seçici
  var S = { sezon: null, veri: {}, yukleniyor: {}, mod: "hizli", tip: "pilot", tur: null, zam: null, kuruldu: false };
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function surum() { var m = document.querySelector("meta[name=app-version]"); return m ? m.content : ""; }
  function oku(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : x; } catch (e) { return v; } }
  function yaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function hareketAz() { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  function favori() { return oku("f1-favori", ""); }
  // E3 (TR/EN): arayüz metinleri seçili dilde; kart metinleri sezon-ozeti.js'te. Dil değişince aynı veriyle yeniden çizilir (istek yok).
  function T(tr, en) { return window.RUDil ? RUDil.L(tr, en) : tr; }
  function n1(n, a, b) { return Number(n) === 1 ? a : b; }
  var ROZET = { TAM: ["TAM VERİ", "FULL DATA"], GENIS: ["GENİŞ VERİ", "BROAD DATA"], KISMI: ["KISMİ VERİ", "PARTIAL DATA"], SURUYOR: ["SEZON SÜRÜYOR", "SEASON IN PROGRESS"] };
  function rozet(r) { var x = ROZET[r]; return x ? T(x[0], x[1]) : r; }

  function renk(v, takimId) {
    var ad = v && v.takimlar[takimId] ? v.takimlar[takimId].a : takimId, k = null;
    try { if (window.AnalizV4) { k = AnalizV4.KIMLIK[String(takimId).replace(/[^a-z0-9]/g, "")] || AnalizV4.takimKimlik(ad); } } catch (e) {}
    var koyu = document.documentElement.getAttribute("data-tema") === "koyu";
    return k ? (koyu ? k.koyu[0] : k.acik[0]) : "var(--soluk)";
  }
  function pilotTakim(v, id, tur) {                             // o turda pilotun takımı (sezon içi değişiklik için)
    for (var i = Math.min(tur, v.sonuc.length - 1); i >= 0; i--) {
      var r = v.sonuc[i].p.filter(function (x) { return x[0] === id; })[0]; if (r) { return r[1]; }
    }
    var p = v.pilotlar[id]; return p && p.t ? p.t[0] : null;
  }

  // ---------- veri ----------
  function yukle(y, bitti) {
    if (S.veri[y]) { bitti(S.veri[y]); return; }
    if (S.yukleniyor[y]) { return; } S.yukleniyor[y] = 1;
    var hazir = window.F1Sezon && window.F1Sezon[y];
    if (hazir) { S.veri[y] = hazir; S.yukleniyor[y] = 0; bitti(hazir); return; }
    var sc = document.createElement("script");                     // betik olarak: file:// + çevrimdışı (SW önbelleği) çalışır
    sc.src = "veri/sezon/" + y + ".js?v=" + surum(); sc.async = true;
    sc.onload = function () { var v = window.F1Sezon && window.F1Sezon[y]; S.yukleniyor[y] = 0; if (v) { S.veri[y] = v; } bitti(v || null); };
    sc.onerror = function () { S.yukleniyor[y] = 0; sc.remove(); bitti(null); };
    document.head.appendChild(sc);
  }

  // ---------- çizim ----------
  function kok() { return $("oz-kok"); }
  function iskelet() {
    var k = kok(); if (!k || S.kuruldu) { return; } S.kuruldu = true;
    k.innerHTML =
      "<div class='oz-ust'>" +
        "<div class='an4-seg oz-sezon' role='group' aria-label='" + T("Sezon", "Season") + "'>" + SEZONLAR.map(function (y) { return "<button type='button' data-oz-sezon='" + y + "' aria-pressed='false'>" + y + "</button>"; }).join("") + "</div>" +
        "<div class='an4-seg oz-mod' role='group' aria-label='" + T("Görünüm", "View") + "'><button type='button' data-oz-mod='hizli' aria-pressed='false'>" + T("HIZLI BAKIŞ", "QUICK LOOK") + "</button><button type='button' data-oz-mod='derin' aria-pressed='false'>" + T("DERİN ANALİZ", "DEEP DIVE") + "</button></div>" +
      "</div><div id='oz-icerik' aria-live='polite'></div>";
  }
  function ciz() {
    iskelet();
    var y = S.sezon; Array.prototype.forEach.call(document.querySelectorAll("[data-oz-sezon]"), function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-oz-sezon") === y)); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-oz-mod]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-oz-mod") === S.mod)); });
    var ic = $("oz-icerik"); if (!ic) { return; }
    if (!S.veri[y]) { ic.innerHTML = "<p class='oz-bos'>" + T("Sezon verisi yükleniyor…", "Loading season data…") + "</p>"; }
    yukle(y, function (v) {
      if (y !== S.sezon) { return; }
      if (!v) { ic.innerHTML = "<div class='oz-kart oz-hata' data-v4k='hikaye'><p>" + T("Sezon verisi yüklenemedi.", "Season data could not be loaded.") + "</p><button type='button' class='oz-btn' data-oz-tekrar>" + T("Yeniden dene", "Try again") + "</button></div>"; return; }
      var o = window.SezonOzeti ? SezonOzeti.hesapla(v) : null;
      if (!o) { ic.innerHTML = "<p class='oz-bos'>" + T("Bu sezon için özet hesaplanamadı.", "A review could not be calculated for this season.") + "</p>"; return; }
      ic.innerHTML = baslik(v, o) + hikaye(v, o) + grafikKabuk(v) + (S.mod === "derin" ? derin(v, o) : "") + atif(v);
      grafikKur(v);
    });
  }
  function baslik(v, o) {
    var surer = v.durum !== "BITTI";
    return "<div class='oz-kart oz-baslik' data-v4k='hikaye'>" +
      "<p class='oz-ust-et'>" + T("SEZON ÖZETİ", "SEASON REVIEW") + "</p><h2 class='oz-h'>" + T(v.sezon + " sezonu", v.sezon + " season") + "</h2>" +
      "<p class='oz-meta'><span class='oz-rozet' data-oz-rozet='" + esc(v.rozet) + "'>" + esc(rozet(v.rozet)) + "</span> " + o.bitenYaris + " / " + o.toplamYaris + T(" yarış", " races") + "</p>" +
      (surer ? "<p class='oz-not'>" + T("Final özeti, son yarışın sonuçları veri kaynağına (F1DB) eklenince tamamlanır. Şu an " + o.bitenYaris + ". yarışa kadarki durum gösteriliyor.", "The final review is completed once the last race's results are added to the data source (F1DB). Showing the picture up to race " + o.bitenYaris + ".") + "</p>" : "") +
      "</div>";
  }
  function hikaye(v, o) {
    var l = S.mod === "hizli" ? o.kartlar.slice(0, 3) : o.kartlar;
    var fav = favori();
    return "<h3 class='oz-bolum'>" + T("Sezonun hikâyesi", "Story of the season") + "</h3><ol class='oz-hikaye' aria-label='" + T("Sezonun hikâyesi kartları", "Story of the season cards") + "'>" + l.map(function (k, i) {
      var tk = k.takim || (k.pilot ? pilotTakim(v, k.pilot, v.sonuc.length - 1) : null);
      var isFav = k.pilot && fav && v.pilotlar[k.pilot] && v.pilotlar[k.pilot].j === fav;
      return "<li class='oz-kart oz-h-kart" + (isFav ? " oz-fav" : "") + "' data-v4k='" + esc(k.kat) + "' data-oz-kart='" + esc(k.tip) + "' style='--oz-renk:" + (tk ? renk(v, tk) : "var(--soluk)") + "'>" +
        "<span class='oz-sira' aria-hidden='true'>" + (i + 1) + "</span>" +
        "<p class='oz-ust-et'>" + esc(k.ust) + (isFav ? " · <span class='oz-fav-et'>" + T("FAVORİN", "YOUR FAVOURITE") + "</span>" : "") + "</p>" +
        "<p class='oz-k-baslik'>" + esc(k.baslik) + "</p><p class='oz-k-deger'>" + esc(k.deger) + "</p>" +
        (k.alt ? "<p class='oz-k-alt'>" + esc(k.alt) + "</p>" : "") + "</li>";
    }).join("") + "</ol>" +
    (S.mod === "hizli" && o.kartlar.length > 3 ? "<button type='button' class='oz-btn oz-tumu' data-oz-mod='derin'>" + T("Tüm kartlar ve derin analiz (", "All cards and deep dive (") + o.kartlar.length + ")</button>" : "");
  }
  function grafikKabuk(v) {
    var n = v.puanP.length;
    if (S.tur == null || S.tur > n - 1) { S.tur = n - 1; }
    return "<div class='oz-kart oz-grafik' data-v4k='grafik'>" +
      "<div class='oz-g-bas'><h3 class='oz-bolum'>" + T("Sezon boyunca puan sıralaması", "Standings through the season") + "</h3>" +
      "<div class='an4-seg oz-tip' role='group' aria-label='" + T("Sıralama", "Standings") + "'><button type='button' data-oz-tip='pilot' aria-pressed='" + (S.tip === "pilot") + "'>" + T("PİLOTLAR", "DRIVERS") + "</button><button type='button' data-oz-tip='takim' aria-pressed='" + (S.tip === "takim") + "'>" + T("TAKIMLAR", "CONSTRUCTORS") + "</button></div></div>" +
      "<p class='oz-g-tur' id='oz-g-tur'></p>" +
      "<div class='oz-yaris' id='oz-yaris' role='img' aria-label='" + T("Hareketli puan sıralaması", "Animated standings") + "'></div>" +
      "<div class='oz-g-kontrol'><button type='button' class='oz-btn oz-oynat' id='oz-oynat' aria-label='" + T("Oynat", "Play") + "'>▶ " + T("OYNAT", "PLAY") + "</button>" +
      "<input type='range' id='oz-kaydir' min='0' max='" + (n - 1) + "' value='" + S.tur + "' aria-label='" + T("Yarış seç", "Choose race") + "'></div>" +
      "<p class='oz-k-alt'>" + T("Her yarıştan sonraki resmî puan durumu (ilk 10). Eşitlikte resmî sıra.", "Official standings after each race (top 10). Ties follow the official order.") + "</p></div>";
  }
  function derin(v, o) {
    var h = "<h3 class='oz-bolum'>" + T("Derin analiz", "Deep dive") + "</h3><div class='oz-kart oz-derin' data-v4k='senaryo'>";
    var k = o.kesinlesme;
    if (k) {
      h += "<p class='oz-ust-et'>" + T("ŞAMPİYONLUK KESİNLEŞME SAYACI", "TITLE DECIDER COUNTER") + "</p>";
      if (k.kesinlesti) { h += "<p>" + T(esc(SezonOzeti.adi(v, k.kesinlesti.id)) + ", <b>" + esc(k.kesinlesti.yaris) + "</b> (" + k.kesinlesti.tur + ". tur) sonrasında şampiyonluğu matematiksel olarak garantiledi" + (k.kesinlesti.kalanYaris ? "; " + k.kesinlesti.kalanYaris + " yarış kalmıştı." : "."),
                                             esc(SezonOzeti.adi(v, k.kesinlesti.id)) + " mathematically sealed the title after <b>" + esc(k.kesinlesti.yaris) + "</b> (round " + k.kesinlesti.tur + ")" + (k.kesinlesti.kalanYaris ? ", with " + k.kesinlesti.kalanYaris + n1(k.kesinlesti.kalanYaris, " race", " races") + " to go." : ".")) + "</p>"; }
      else { h += "<p>" + T("Kalan yarışlarda alınabilecek en yüksek puan: ", "Most points still available: ") + "<b>" + k.kalan.puan + "</b> (" + k.kalan.yaris + T(" yarış", n1(k.kalan.yaris, " race", " races")) + (k.kalan.sprint ? ", " + k.kalan.sprint + T(" sprint", n1(k.kalan.sprint, " sprint", " sprints")) : "") + "). " + T("Matematiksel şansı olanlar: ", "Still in contention: ") + k.halaSansli.map(function (i) { return esc(SezonOzeti.soyadi(v, i)); }).join(", ") + ".</p>"; }
      h += "<p class='oz-k-alt'>" + T("Kesinleşme, eşitlik ihtimali de kalmadığında sayılır. Kural: Grand Prix başına en çok " + v.kural.gp + ", sprint başına " + v.kural.sprint + " puan.", "The title counts as decided only once even a tie is impossible. Rule: up to " + v.kural.gp + " points per Grand Prix and " + v.kural.sprint + " per sprint.") + "</p>";
    } else {
      h += "<p class='oz-k-alt'>" + T("Bu sezon için kesinleşme sayacı gösterilmiyor (en iyi sonuçların sayıldığı puan dönemi ya da yetersiz veri).", "No decider counter for this season (a best-results scoring era, or not enough data).") + "</p>";
    }
    var ld = o.liderlik;
    h += "<p class='oz-ust-et'>" + T("LİDERLİK TABLOSU", "LEADER BY ROUND") + "</p><ol class='oz-lider'>" + ld.liste.map(function (id, i) {
      return "<li><span>" + v.sonuc[i].t + ". " + esc(SezonOzeti.yarisAdi(v, v.sonuc[i].t)) + "</span><b>" + esc(SezonOzeti.soyadi(v, id)) + "</b></li>";
    }).join("") + "</ol></div>";
    return h;
  }
  function atif(v) {
    return "<p class='oz-atif'>" + T("Veri: F1DB (CC BY 4.0)", "Data: F1DB (CC BY 4.0)") + (v.f1dbTarih ? " · " + esc(v.f1dbTarih) + T(" sürümü", " release") : "") + T(" · Bağımsız taraftar projesi; Formula 1 ile bağlantılı değildir.", " · Independent fan project; not affiliated with Formula 1.") + "</p>";
  }

  // ---------- hareketli puan grafiği ----------
  function grafikKur(v) { grafikCiz(v, true); dugme(); }
  function grafikCiz(v, ilk) {
    var kap = $("oz-yaris"); if (!kap) { return; }
    var kare = SezonOzeti.grafikKare(v, S.tur, S.tip, 10);
    var max = kare.length ? Math.max(1, kare[0].puan) : 1, fav = favori();
    var ROW = 30;
    kap.style.height = (kare.length * ROW) + "px";
    var var_ = {}; Array.prototype.forEach.call(kap.children, function (c) { var_[c.getAttribute("data-id")] = c; });
    var gor = {};
    kare.forEach(function (x, i) {
      gor[x.id] = 1;
      var el = var_[x.id];
      if (!el) { el = document.createElement("div"); el.className = "oz-bar"; el.setAttribute("data-id", x.id); el.innerHTML = "<span class='oz-bar-ad'></span><span class='oz-bar-dolgu'></span><span class='oz-bar-puan'></span>"; el.style.transform = "translateY(" + (kare.length * ROW) + "px)"; kap.appendChild(el); }
      var tk = S.tip === "takim" ? x.id : pilotTakim(v, x.id, S.tur);
      el.style.setProperty("--oz-renk", renk(v, tk));
      el.classList.toggle("oz-fav", S.tip === "pilot" && !!fav && v.pilotlar[x.id] && v.pilotlar[x.id].j === fav);
      el.children[0].textContent = x.sira + ". " + x.ad;
      el.children[1].style.width = Math.max(1, 100 * x.puan / max) + "%";
      el.children[2].textContent = SezonOzeti._sayiYaz(x.puan);
      if (ilk && hareketAz()) { el.style.transition = "none"; }
      el.style.transform = "translateY(" + (i * ROW) + "px)";
    });
    Object.keys(var_).forEach(function (id) { if (!gor[id]) { kap.removeChild(var_[id]); } });
    var t = v.sonuc[S.tur];
    var e = $("oz-g-tur"); if (e && t) { e.textContent = T(t.t + ". tur · " + SezonOzeti.yarisAdi(v, t.t) + " sonrası", "Round " + t.t + " · after the " + SezonOzeti.yarisAdi(v, t.t)); }
    var k = $("oz-kaydir"); if (k) { k.value = S.tur; }
  }
  function dur() { if (S.zam) { clearInterval(S.zam); S.zam = null; } dugme(); }
  function oynat() {
    var v = S.veri[S.sezon]; if (!v) { return; }
    if (S.zam) { dur(); return; }
    if (S.tur >= v.puanP.length - 1) { S.tur = 0; grafikCiz(v); }
    S.zam = setInterval(function () {
      if (!gorunur()) { dur(); return; }
      if (S.tur >= v.puanP.length - 1) { dur(); return; }
      S.tur++; grafikCiz(v);
    }, hareketAz() ? 1400 : 900);
    dugme();
  }
  function dugme() { var b = $("oz-oynat"); if (b) { b.textContent = S.zam ? "❚❚ " + T("DURAKLAT", "PAUSE") : "▶ " + T("OYNAT", "PLAY"); b.setAttribute("aria-label", S.zam ? T("Duraklat", "Pause") : T("Oynat", "Play")); } }
  function gorunur() { var s = $("sekme-ozet"); return !!s && !s.hidden && document.visibilityState !== "hidden"; }

  // ---------- olaylar ----------
  function ac() {
    if (document.documentElement.getAttribute("data-v4") !== "1") { return; }
    if (S.sezon == null) { var k = +oku("f1-ozet-sezon", ""); S.sezon = SEZONLAR.indexOf(k) >= 0 ? k : SEZONLAR[0]; S.mod = oku("f1-ozet-mod", "hizli") === "derin" ? "derin" : "hizli"; }
    ciz();
  }
  document.addEventListener("f1-sekme", function (e) { if (e.detail === "ozet") { ac(); } else { dur(); } });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { dur(); } });
  document.addEventListener("click", function (e) {
    var t = e.target; if (!t.closest || !t.closest("#sekme-ozet")) { return; }
    var b;
    if ((b = t.closest("[data-oz-sezon]"))) { dur(); S.sezon = +b.getAttribute("data-oz-sezon"); S.tur = null; yaz("f1-ozet-sezon", S.sezon); ciz(); return; }
    if ((b = t.closest("[data-oz-mod]"))) { S.mod = b.getAttribute("data-oz-mod"); yaz("f1-ozet-mod", S.mod); dur(); ciz(); return; }
    if ((b = t.closest("[data-oz-tip]"))) { S.tip = b.getAttribute("data-oz-tip"); Array.prototype.forEach.call(document.querySelectorAll("[data-oz-tip]"), function (x) { x.setAttribute("aria-pressed", String(x === b)); }); var k = $("oz-yaris"); if (k) { k.innerHTML = ""; } grafikCiz(S.veri[S.sezon], true); return; }
    if (t.closest("#oz-oynat")) { oynat(); return; }
    if (t.closest("[data-oz-tekrar]")) { ciz(); return; }
  });
  document.addEventListener("input", function (e) {
    if (e.target && e.target.id === "oz-kaydir") { dur(); S.tur = +e.target.value; grafikCiz(S.veri[S.sezon]); }
  });
  document.addEventListener("ru-dil-degisti", function () { if (!S.kuruldu) { return; } dur(); S.kuruldu = false; var k = kok(); if (k) { k.innerHTML = ""; } ciz(); });   // E3: aynı veriyle (bellek; istek yok), seçimler korunur
  window.SezonOzetiUI = { _durum: S, ac: ac, dur: dur };
})();
