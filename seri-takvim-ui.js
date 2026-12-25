/* Race Unfolded — TAKVİM VE SEANSLAR arayüzü (A2, gizli önizleme). Yalnız v4 KEŞFET › SERİLER (aç: ?takvim=1, kapat: ?takvim=0).
   Veri: SeriTakvim (seri-takvim.js). Canlı veri YOK: durumlar programa göre hesaplanır, hiçbir seans CANLI etiketlenmez.
   Saatler her iki dilde Türkiye saati. kesfet-v4.js yalnız bu modülün verdiği parçaları yerleştirir; bayrak kapalıyken hiçbir şey yapmaz. */
(function () {
  "use strict";
  var ANAHTAR = "f1-takvim-onizleme", bayrak = false;
  try { var q = new URLSearchParams(location.search).get("takvim");
    if (q === "1") { bayrak = true; localStorage.setItem(ANAHTAR, "1"); }
    else if (q === "0") { localStorage.removeItem(ANAHTAR); }
    else { bayrak = localStorage.getItem(ANAHTAR) === "1"; }
  } catch (e) { /* depolama kapalı: yalnız adres bayrağı geçerli */ }

  var FE = { kod: "fe", kisa: "FE", ad: "Formula E", sinif: "Elektrikli tek koltuklu", sinifEn: "All-electric single-seaters", yalnizTakvim: true,
    bilgi: "FIA'nın tamamen elektrikli tek koltuklu yarış araçları şampiyonası. Bir sezon iki takvim yılına yayılır.",
    bilgiEn: "The FIA championship for all-electric single-seater race cars. A season spans two calendar years." };
  var GECMIS_ILK = 4;
  var S = { veri: {}, imza: {}, yil: {}, acik: {}, tum: {}, sorulan: {} };
  var YENIDEN_SOR = 5 * 60 * 1000;

  function v4() { return document.documentElement.getAttribute("data-v4") === "1"; }
  function acik() { return bayrak && v4() && !!window.SeriTakvim; }
  function EN() { return !!(window.RUDil && RUDil.dil() === "en"); }
  function T(tr, en) { return EN() ? en : tr; }
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; }); }
  function tarih(iso, o) { return RUDil.tarih(new Date(iso), o); }
  function saat(iso) { return RUDil.saatHM(new Date(iso)); }
  function aralik(a, b) {                              // "6–8 Mart 2026" / "30 Mayıs – 1 Haziran 2026" (Türkiye saatine göre)
    var g = { day: "numeric" }, ga = { day: "numeric", month: "long" }, tam = { day: "numeric", month: "long", year: "numeric" };
    if (tarih(a, tam) === tarih(b, tam)) { return tarih(a, tam); }
    if (tarih(a, { month: "long", year: "numeric" }) === tarih(b, { month: "long", year: "numeric" })) { return tarih(a, g) + "–" + tarih(b, tam); }
    return tarih(a, ga) + " – " + tarih(b, tam);
  }
  var ULKE_YERI = { "USA": 1, "Netherlands": 1, "GB": 1 };      // kaynak bazen şehir yerine ülke yazar: başlık yarış adından
  function basliklar(seri, r) {
    var kisaAd = String(r.ad).replace(/\s*ePrix$/i, "");
    if (seri === "fe") { return [r.ad, r.yer && r.yer !== kisaAd && !ULKE_YERI[r.yer] ? r.yer : null]; }
    if (!r.yer || ULKE_YERI[r.yer]) { return [kisaAd, r.yer && r.yer !== "GB" ? RUDil.ulke(r.yer) : null]; }
    return [r.yer, null];
  }

  // ---------- veri ----------
  function yukle(kod) {                                 // 5 dk içinde yeniden sorulmaz (dil değişimi istek başlatmaz); sonrası SeriTakvim 6 saat kuralına bağlı
    if (!acik()) { return; }
    var simdi = Date.now(); if (S.sorulan[kod] !== undefined && simdi - S.sorulan[kod] < YENIDEN_SOR) { return; }
    S.sorulan[kod] = simdi;
    SeriTakvim.al(kod).then(function (d) { yerlestir(kod, d); }, function () { if (!S.veri[kod]) { yerlestir(kod, null); } });
  }
  function yerlestir(kod, d) {
    var imza = JSON.stringify(d);
    if (S.imza[kod] === imza) { return; }
    S.imza[kod] = imza; S.veri[kod] = d; ciz(kod);
  }
  function sezonSec(d, kod) {
    var y = S.yil[kod] || d.guncelYil;
    return d.sezonlar.filter(function (z) { return z.yil === y; })[0] || d.sezonlar[d.sezonlar.length - 1];
  }
  function ayir(z, simdi) {
    var g = { siradaki: null, gelecek: [], gecmis: [] };
    z.yarislar.forEach(function (r) {
      var d = SeriTakvim.durum(r, simdi);
      if (d === "gecmis" || (d === "iptal" && r.bitis && Date.parse(r.bitis) <= +simdi)) { g.gecmis.unshift(r); }
      else if (!g.siradaki && (d === "programda" || d === "gelecek")) { g.siradaki = r; }
      else { g.gelecek.push(r); }
    });
    return g;
  }

  // ---------- çizim ----------
  function rozet(tur) {
    var R = { gecmis: ["GEÇMİŞ", "PAST"], siradaki: ["SIRADAKİ", "NEXT"], programda: ["PROGRAMA GÖRE ŞU AN", "ON SCHEDULE NOW"], iptal: ["İPTAL", "CANCELLED"], kesinDegil: ["TARİH KESİN DEĞİL", "DATE TBC"] }[tur];
    return R ? "<span class='stk-rozet' data-r='" + tur + "'>" + T(R[0], R[1]) + "</span>" : "";
  }
  function seanslar(r, simdi) {
    if (!r.oturumlar.length) { return "<p class='stk-bos'>" + T("Bu yarış için seans saati yayımlanmadı.", "No session times have been published for this event.") + "</p>"; }
    return "<ol class='stk-seanslar'>" + r.oturumlar.map(function (o) {
      var d = r.iptal ? "iptal" : SeriTakvim.durum({ baslangic: o.baslangic, bitis: o.bitis }, simdi);
      return "<li data-d='" + d + "' data-tur='" + o.tur + "'><span class='stk-s-ad'><b>" + esc(EN() ? o.adEn : o.adTr) + "</b><small>" + esc(tarih(o.baslangic, { weekday: "long", day: "numeric", month: "long" })) + "</small></span>" +
        "<span class='stk-s-saat'><time datetime='" + esc(o.baslangic) + "'>" + saat(o.baslangic) + "</time> <small>" + RUDil.t("saatBolgesi") + "</small></span>" +
        "<span class='stk-s-durum'>" + (d === "gecmis" || d === "programda" ? rozet(d) : "") + "</span></li>";
    }).join("") + "</ol>";
  }
  function kart(seri, r, simdi, siradaki) {
    var d = SeriTakvim.durum(r, simdi), b = basliklar(seri, r);
    var secili = S.acik[r.kimlik], acikMi = secili === undefined ? siradaki : secili;
    var alt = [b[1], r.baslangic ? aralik(r.baslangic, r.oturumlar[r.oturumlar.length - 1].baslangic) : T("Tarih yayımlanmadı", "Date not published")].filter(Boolean);
    var roz = d === "iptal" ? rozet("iptal") : (d === "programda" ? rozet("programda") : (siradaki ? rozet("siradaki") : (d === "gecmis" ? rozet("gecmis") : ""))) + (r.kesinDegil ? rozet("kesinDegil") : "");
    var kimlik = "stk-p-" + r.kimlik.replace(/[^a-z0-9-]/gi, "");
    return "<li class='stk-kart' data-d='" + d + "'" + (siradaki ? " data-v4k='takvim' data-stk-siradaki" : "") + ">" +
      "<button type='button' class='stk-ust' data-stk-ac='" + esc(r.kimlik) + "' aria-expanded='" + acikMi + "' aria-controls='" + kimlik + "'>" +
        "<span class='stk-no'>" + esc(r.tur) + "</span><span class='stk-ad'><b>" + esc(b[0]) + "</b><small>" + esc(alt.join(" · ")) + "</small></span>" +
        "<span class='stk-rozetler'>" + roz + "</span><span class='stk-ok' aria-hidden='true'></span></button>" +
      "<div class='stk-panel' id='" + kimlik + "'" + (acikMi ? "" : " hidden") + ">" + seanslar(r, simdi) + "</div></li>";
  }
  function grup(ad, baslik, liste, bos, seri, simdi) {
    return "<section class='stk-grup' data-stk-grup='" + ad + "'><h4>" + baslik + "</h4>" +
      (liste.length ? "<ol class='stk-liste'>" + liste.map(function (r) { return kart(seri, r, simdi, ad === "siradaki"); }).join("") + "</ol>" : "<p class='stk-bos'>" + bos + "</p>") + "</section>";
  }
  function uyarilar(d, z) {
    var u = z.uyari.join(" "), n = [];
    if (d.yeniTakvimBekleniyor) { n.push(T("Yeni sezon takvimi henüz kaynakta yayımlanmadı.", "The new season calendar has not been published by the source yet.")); }
    if (u.indexOf("eksik-veri") >= 0) { n.push(T("Kaynaktaki yeni dosya eksik göründüğü için önceki takvim gösteriliyor. İptal ya da tarih değişikliği olabilir.", "The new source file looks incomplete, so the previous calendar is shown. There may be cancellations or date changes.")); }
    else if (/kaynak-reddedildi|kaynak-hatasi|kaynaga-erisilemedi|kaynakta-dosya-yok/.test(u)) { n.push(T("Güncel kaynağa ulaşılamadı ya da okunamadı; kayıtlı takvim gösteriliyor.", "The latest source could not be reached or read; a saved calendar is shown.")); }
    return n.map(function (x) { return "<p class='stk-uyari'>" + x + "</p>"; }).join("");
  }
  function govde(kod) {
    var bas = "<h3 class='kf4-d-bas'>" + T("Takvim ve seanslar", "Calendar and sessions") + "</h3>";
    if (kod === "f4it") { return bas + "<p class='stk-bos'>" + T("İtalya F4 için otomatik takvim ve seans kaynağı henüz yok; seans saati gösterilmiyor.", "There is no automatic calendar and session source for Italian F4 yet, so session times are not shown.") + "</p>"; }
    var d = S.veri[kod];
    if (d === undefined) { return bas + "<p class='stk-bos' aria-live='polite'>" + T("Takvim yükleniyor…", "Loading calendar…") + "</p>"; }
    if (!d || !d.sezonlar.length) { return bas + "<p class='stk-bos'>" + T("Takvim şu an alınamadı. Uydurma veri gösterilmez.", "The calendar is not available right now. No made-up data is shown.") + "</p>"; }
    var z = sezonSec(d, kod), simdi = new Date(), g = ayir(z, simdi);
    var gecmis = S.tum[kod + z.yil] ? g.gecmis : g.gecmis.slice(0, GECMIS_ILK);
    var sec = d.sezonlar.length > 1 ? "<div class='kf4-sekme stk-sezonlar' role='group' aria-label='" + esc(T("Sezon", "Season")) + "'>" + d.sezonlar.map(function (x) {
      return "<button type='button' data-stk-yil='" + x.yil + "' aria-pressed='" + (x.yil === z.yil) + "'>" + esc(x.etiket) + "</button>";
    }).join("") + "</div>" : "";
    return bas + sec + uyarilar(d, z) +
      grup("siradaki", T("Sıradaki yarış", "Next event"), g.siradaki ? [g.siradaki] : [], T("Bu sezonda sıradaki yarış yok.", "No upcoming event in this season."), kod, simdi) +
      grup("gelecek", T("Gelecek yarışlar", "Upcoming events"), g.gelecek, T("Listelenecek başka gelecek yarış yok.", "No further upcoming events to list."), kod, simdi) +
      grup("gecmis", T("Geçmiş yarışlar", "Past events"), gecmis, T("Bu sezonda henüz geçmiş yarış yok.", "No past events in this season yet."), kod, simdi) +
      (g.gecmis.length > gecmis.length ? "<button type='button' class='kf4-tum' data-stk-tum='" + z.yil + "'>" + T("Tüm geçmiş yarışlar (", "All past events (") + g.gecmis.length + ")</button>" : "") +
      "<p class='stk-kaynak'>" + T("Saatler Türkiye saatidir. Canlı veri yoktur; durumlar yayımlanan programa göre hesaplanır. Takvim: ", "Times are shown in Türkiye time. There is no live data; statuses are calculated from the published schedule. Calendar: ") +
        "<a href='https://github.com/sportstimes/f1' target='_blank' rel='noopener'>sportstimes/f1</a> (MIT)" +
        (z.alindi ? T(" · veri tarihi ", " · data as of ") + esc(tarih(z.alindi, { day: "numeric", month: "long", year: "numeric" })) : "") + "</p>";
  }
  function kartGovde(kod) {                             // puan durumu olmayan seri (Formula E) liste kartı
    var d = S.veri[kod];
    if (d === undefined) { return "<span class='kf4-s-yuk'>" + T("Takvim yükleniyor…", "Loading calendar…") + "</span>"; }
    var z = d && d.sezonlar.length ? sezonSec({ sezonlar: d.sezonlar, guncelYil: d.guncelYil }, "kart") : null;
    if (!z) { return "<span class='kf4-s-bos'>" + T("Takvim şu an alınamadı.", "The calendar is not available right now.") + "</span>"; }
    var r = SeriTakvim.siradaki(d, new Date());
    if (r) { return "<span class='kf4-s-lider'><small>" + T("SIRADAKİ", "NEXT") + "</small><b>" + esc(r.ad) + "</b><em>" + esc(tarih(r.baslangic, { day: "numeric", month: "long" })) + "</em></span>"; }
    return "<span class='kf4-s-lider'><small>" + T("SEZON ", "SEASON ") + esc(z.etiket) + "</small><b>" + z.yarislar.filter(function (x) { return !x.iptal; }).length + T(" yarış", " races") + "</b></span>" +
      (d.yeniTakvimBekleniyor ? "<span class='kf4-s-ikinci'>" + T("Yeni takvim henüz yayımlanmadı", "New calendar not published yet") + "</span>" : "");
  }
  function yuva(kod) { return "<div class='stk' data-stk-yuva='" + esc(kod) + "'>" + govde(kod) + "</div>"; }
  function ciz(kod) {
    if (!acik()) { return; }
    var y = document.querySelector("#kf4 [data-stk-yuva='" + kod + "']");
    if (y) {
      var o = document.activeElement, sec = o && y.contains(o) ? (o.getAttribute("data-stk-ac") ? "[data-stk-ac='" + o.getAttribute("data-stk-ac") + "']" : o.getAttribute("data-stk-yil") ? "[data-stk-yil='" + o.getAttribute("data-stk-yil") + "']" : null) : null;
      var h = govde(kod);
      if (y.innerHTML !== h) { y.innerHTML = h; }
      if (sec) { var n = y.querySelector(sec); if (n && document.activeElement !== n) { try { n.focus({ preventScroll: true }); } catch (e) {} } }
    }
    var k = document.getElementById("kf4-s-" + kod);
    if (k && kod === "fe") { k.innerHTML = kartGovde(kod); }
  }

  document.addEventListener("click", function (e) {
    if (!acik() || !e.target.closest) { return; }
    var b = e.target.closest("#kf4 [data-stk-ac], #kf4 [data-stk-yil], #kf4 [data-stk-tum]"); if (!b) { return; }
    var y = b.closest("[data-stk-yuva]"), kod = y.getAttribute("data-stk-yuva");
    if (b.hasAttribute("data-stk-ac")) {
      var yeni = b.getAttribute("aria-expanded") !== "true";
      S.acik[b.getAttribute("data-stk-ac")] = yeni; b.setAttribute("aria-expanded", String(yeni));
      var p = document.getElementById(b.getAttribute("aria-controls")); if (p) { p.hidden = !yeni; }
      return;
    }
    if (b.hasAttribute("data-stk-yil")) { S.yil[kod] = +b.getAttribute("data-stk-yil"); }
    else { S.tum[kod + b.getAttribute("data-stk-tum")] = true; }
    ciz(kod);
  });
  // program durumu zamanla değişir: açık bölüm dakikada bir yenilenir (ağ isteği yok)
  setInterval(function () { if (!document.hidden) { Object.keys(S.veri).forEach(ciz); } }, 60000);

  window.SeriTakvimUI = { acik: acik, FE: FE, yuva: yuva, yukle: yukle, kartGovde: kartGovde };
})();
