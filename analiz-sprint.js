/* A3.3 — SPRINT vs ANA YARIŞ. Seçili pilotun puanını ana yarış ve sprint olarak ikiye ayırır; sprint katkısını gösterir.
   VERİ: yalnızca A3.1'in zaten yüklediği model (AnalizMerkezi._durum). YENİ AĞ ÇAĞRISI YOKTUR; yeni tercih anahtarı YOKTUR
   (varsayılan: favori pilot, yoksa şampiyonluk lideri; seçim yalnızca bellekte). Hesap: sezon-hesap-a33.js (saf).
   ENTEGRASYON: A3.1 olay kancası (AnalizMerkezi.dinle); A3.1/A3.2 bölümlerini yeniden yazmaz, #a32-dnf'in (yoksa #a3-takim'in) altına bölüm ekler. */
(function () {
  "use strict";
  var AM = window.AnalizMerkezi, H3 = window.SezonHesapA33, F = window.F1UI;
  if (!AM || !AM.dinle || !H3) { return; }
  var S = AM._durum;
  var C = { model: null, h: null, sec: null, tum: false };
  var planli = false, bagli = false;

  function esc(x) { return F && F.esc ? F.esc(x) : String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; }); }
  function kok() { return document.getElementById("a3-merkez"); }
  function soz(k) { try { return window.ICERIK && ICERIK.sozluk && ICERIK.sozluk.terimler[k] || null; } catch (e) { return null; } }
  function bilgi(k) { var t = soz(k); if (!t) { return ""; } var e = ""; try { e = window.Ogren && Ogren.etiket ? Ogren.etiket(k) : ""; } catch (x) { e = ""; } e = e || t.ad + " nedir?"; return "<button type='button' class='a2-i' data-terim='" + k + "' aria-haspopup='dialog' aria-label='" + esc(e) + "' title='" + esc(e) + "'></button>"; }
  // E3 (TR/EN): ekran metinleri seçili dilde (v3 hep Türkçe); yeniden çizim A3.1 "ciz" bildirimiyle
  function T(tr, en) { return window.RUDil ? RUDil.L(tr, en) : tr; }
  function n1(n, a, b) { return Number(n) === 1 ? a : b; }
  function favori() { try { return localStorage.getItem("f1-favori") || ""; } catch (e) { return ""; } }
  function ad(id) { var p = S.model.pilotlar[id]; return p ? p.a : id; }
  function kod(id) { var p = S.model.pilotlar[id]; return p ? p.k : id; }
  function yuzde(x) { return x == null ? "—" : T(x.toFixed(1).replace(".", ",") + "%", x.toFixed(1) + "%"); }
  function ort(x) { return x == null ? "—" : x.toFixed(1); }

  function hesap() {
    if (C.model !== S.model) { C.model = S.model; C.h = H3.hesapla(S.model); }
  }
  function liste() { return (S.sira || []).filter(function (id) { return C.h.pilot[id]; }); }
  function aktif(l) {
    if (C.sec && l.indexOf(C.sec) >= 0) { return C.sec; }
    var f = favori();
    return (f && l.indexOf(f) >= 0) ? f : l[0];
  }
  function ikincil(k) {
    var p = [];
    p.push(k.dnf + " DNF"); p.push(k.dns + " DNS"); p.push(k.dsq + " DSQ");
    return p.join(" · ");
  }
  function blok(baslik, k, ornekMetni, bos) {
    var h = "<div class='a33-blok'><h3>" + baslik + "</h3>";
    if (bos) { return h + "<p class='a3-bos'>" + esc(bos) + "</p></div>"; }
    h += "<dl class='a33-say'>" +
      "<div><dt>" + (baslik === "SPRINT" ? T("Sprint", "Sprints") : T("Yarış", "Races")) + "</dt><dd>" + k.basladi + "</dd></div>" +
      "<div><dt>" + T("Puan", "Points") + "</dt><dd>" + k.puan + "</dd></div>" +
      "<div><dt>" + T("Galibiyet", "Wins") + "</dt><dd>" + k.galibiyet + "</dd></div>" +
      "<div><dt>" + T("Podyum ", "Podiums ") + bilgi("podyum") + "</dt><dd>" + k.podyum + "</dd></div>" +
      "<div><dt>" + T("Ort. Bitiş ", "Avg. finish ") + bilgi("ortalama-bitis") + "</dt><dd>" + ort(k.ortBitis) + "</dd></div></dl>" +
      "<p class='a33-alt'>" + esc(ornekMetni) + "</p>" +
      "<p class='a33-alt'>" + esc(ikincil(k)) + " " + bilgi("dns-dsq") + "</p></div>";
    return h;
  }
  function secici(l, sec) {
    return "<label class='a33-sec'><span>" + T("Pilot", "Driver") + "</span><select data-a33-pilot aria-label='" + T("Pilot seç", "Choose driver") + "'>" +
      l.map(function (id) { return "<option value='" + esc(id) + "'" + (id === sec ? " selected" : "") + ">" + esc(ad(id)) + "</option>"; }).join("") + "</select></label>";
  }
  function tablo(l) {
    return "<details class='a33-tum'" + (C.tum ? " open" : "") + "><summary>" + T("Tam tabloyu göster", "Show full table") + "</summary>" +
      "<div class='a33-kay'><table><thead><tr><th>" + T("Pilot", "Driver") + "</th><th>" + T("GP Puan", "GP points") + "</th><th>" + T("Sprint Puan", "Sprint points") + "</th><th>" + T("Toplam", "Total") + "</th><th>" + T("Sprint Katkısı", "Sprint share") + "</th></tr></thead><tbody>" +
      l.map(function (id) {
        var p = C.h.pilot[id];
        return "<tr data-a33-satir='" + esc(id) + "'><td>" + esc(ad(id)) + "</td><td>" + p.gp.puan + "</td><td>" + p.sprint.puan + "</td><td>" + p.toplam + "</td><td>" + yuzde(p.katki) + "</td></tr>";
      }).join("") + "</tbody></table></div></details>";
  }
  function govde() {
    hesap();
    var l = liste(), h = C.h;
    var bas = "<h2>" + T("Sprint vs Ana Yarış", "Sprint vs Main Race") + "</h2>";
    if (!l.length) { return bas + "<p class='a3-bos'>" + T("Gösterilecek pilot yok.", "No drivers to show.") + "</p>"; }
    var sec = aktif(l), p = h.pilot[sec];
    var sprintYok = !h.sprintTurSayisi, gp = p.gp, sp = p.sprint;
    var gpOrnek = T(gp.n + " / " + h.gpTurSayisi + " yarış üzerinden", "from " + gp.n + " / " + h.gpTurSayisi + " races");
    var spOrnek = sprintYok ? "" : (sp.n ? T(sp.n + " sınıflandırılmış sprint üzerinden", "from " + sp.n + n1(sp.n, " classified sprint", " classified sprints")) : T("Sınıflandırılmış sprint yok", "No classified sprints"));
    var spBos = sprintYok ? T("Bu sezon henüz sprint yarışı yapılmadı.", "No sprint races have been held this season yet.") : (sp.basladi + sp.dns === 0 ? T("Bu pilot sprint yarışmadı.", "This driver has not raced in a sprint.") : null);
    var katki = p.katki;
    return bas +
      "<p class='a3-not'>" + T("Toplam puan ana yarış ve sprint puanlarının toplamıdır; galibiyet ve podyum her bölümde ayrı sayılır. Sprint Ort. Bitiş yalnızca sınıflandırılmış sprint sonuçlarından hesaplanır.", "Total points are main race plus sprint points; wins and podiums are counted separately for each. Sprint average finish uses classified sprint results only.") + "</p>" +
      secici(l, sec) +
      "<div class='a33-kart' data-a33-kart='" + esc(sec) + "'>" +
        "<div class='a33-toplam'><span class='a33-et'>" + T("TOPLAM", "TOTAL") + "</span><b>" + p.toplam + T(" puan", n1(p.toplam, " point", " points")) + "</b><span class='a33-alt'>" + esc(ad(sec)) + " · " + p.gp.puan + T(" ana yarış + ", " main race + ") + p.sprint.puan + " sprint</span></div>" +
        "<div class='a33-iki'>" + blok(T("ANA YARIŞ", "MAIN RACE"), gp, gpOrnek, null) + blok("SPRINT", sp, spOrnek, spBos) + "</div>" +
        "<div class='a33-katki' data-a33-katki><span class='a33-et'>" + T("SPRINT KATKISI ", "SPRINT SHARE ") + bilgi("sprint-katkisi") + "</span><b>" + yuzde(katki) + "</b>" +
          "<span class='a33-alt'>" + (katki == null ? T("Toplam puan 0 olduğu için oran hesaplanmaz", "No share is calculated because total points are 0") : sp.puan + " / " + p.toplam + T(" puan", " points")) + "</span>" +
          (katki == null ? "" : "<span class='a33-cubuk' aria-hidden='true'><i style='width:" + Math.min(100, katki) + "%'></i></span>") + "</div>" +
      "</div>" + tablo(l);
  }
  function yenile() {
    planli = false;
    var k = kok();
    if (!k || S.durum !== "hazir" || !S.model || !k.querySelector("#a3-pilot")) { return; }
    var el = k.querySelector("#a33-sprint");
    if (!el) {
      var ref = k.querySelector("#a32-dnf") || k.querySelector("#a3-takim"); if (!ref) { return; }
      el = document.createElement("section"); el.id = "a33-sprint"; el.className = "a3-kart a33-bolum"; el.setAttribute("data-a33", "1");
      ref.parentNode.insertBefore(el, ref.nextSibling);
    }
    var odak = document.activeElement && document.activeElement.hasAttribute && document.activeElement.hasAttribute("data-a33-pilot");
    el.innerHTML = govde();
    if (odak) { var s = el.querySelector("[data-a33-pilot]"); if (s) { s.focus(); } }
  }
  function planla() { if (planli) { return; } planli = true; Promise.resolve().then(yenile); }

  function olaylar(k) {
    if (bagli) { return; } bagli = true;
    k.addEventListener("change", function (e) {
      var s = e.target; if (!s || !s.hasAttribute || !s.hasAttribute("data-a33-pilot")) { return; }
      C.sec = s.value; planla();
    });
    k.addEventListener("toggle", function (e) { if (e.target && e.target.classList && e.target.classList.contains("a33-tum")) { C.tum = e.target.open; } }, true);
  }
  function baslat() {
    var k = kok(); if (!k) { return; }
    olaylar(k);
    AM.dinle(function () { planla(); });
    if (AM.durum() === "hazir") { planla(); }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", baslat); } else { baslat(); }
})();
