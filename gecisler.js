/* OPENF1 A7.3 — "Geçişler" arayüzü (yalnızca tamamlanmış Sprint/Race kartı, kullanıcı açınca tarihsel overtakes yüklenir). Polling/zamanlayıcı yok; yorum yok. */
(function () {
  "use strict";
  var OH = window.OvertakesHesap, OV = window.OvertakesVeri, ST = {};
  function L(tr, en) { return window.RUDil ? RUDil.L(tr, en) : tr; }   // E2 (TR/EN): v3'te hep Türkçe

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function kimlik(h, s) { return h.sezon + "-" + h.tur + "-" + s.anahtar; }
  function durum(id) { return ST[id] || (ST[id] = { acik: false, tumu: false, durum: null, veri: null }); }
  function ad(im, no) { var i = im && im[no]; return no == null ? "?" : (i && i.kod ? i.kod : "#" + no); }
  function tamAd(im, no) { var i = im && im[no]; return i && i.ad ? " " + esc(i.ad) : ""; }
  function saat(ms) { try { return new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms)); } catch (e) { return ""; } }
  function gecisSatir(e, im) {
    var zaman = e.lapNumber != null ? L("Tur ", "Lap ") + e.lapNumber : saat(e.ms);
    return "<li class='gc-sat'><span class='gc-zaman'>" + esc(zaman) + "</span><span class='gc-metin'><b>" + esc(ad(im, e.overtakingDriverNumber)) + " → " + esc(ad(im, e.overtakenDriverNumber)) + "</b>" +
      (e.position != null ? " <span>" + L("P" + e.position + "'e yükseldi", "up to P" + e.position) + "</span>" : "") + "</span></li>";
  }
  function govde(id, h, s) {
    var d = durum(id);
    if (d.durum === "yukleniyor") { return "<p class='gc-not'>" + L("Yükleniyor…", "Loading…") + "</p>"; }
    if (d.durum && d.durum !== "ok") { return "<p class='gc-not'>" + esc(OH.durumMesaji(d.durum)) + "</p>" + (d.durum === "hata" || d.durum === "kisit" ? "<button class='gc-btn' data-gc-act='tekrar' type='button'>" + L("Yeniden dene", "Try again") + "</button>" : ""); }
    if (!d.veri) { return ""; }
    var v = d.veri, im = v.isimler, oz = v.ozet;
    var ilk = oz.enCokGecis.map(function (p, i) {
      return "<li class='gc-pilot'><span class='gc-no'>" + (i + 1) + "</span><b>" + esc(ad(im, p.driverNumber)) + "</b>" + tamAd(im, p.driverNumber) + " <span class='gc-say'>— " + L(p.yapilan + " geçiş kaydı", p.yapilan + (p.yapilan === 1 ? " overtake" : " overtakes")) + (p.yapilanGecis ? " · " + L(p.yapilanGecis + " geçilme kaydı", "overtaken " + p.yapilanGecis + (p.yapilanGecis === 1 ? " time" : " times")) : "") + "</span></li>";
    }).join("");
    var liste = d.tumu ? d.gecisler : oz.sonGecisler;
    return "<p class='gc-toplam'>" + L("Toplam", "Total") + ": <b>" + oz.toplam + "</b> " + L("geçiş kaydı", oz.toplam === 1 ? "overtake" : "overtakes") + "</p>" +
      (ilk ? "<p class='gc-bas'>" + L("En çok geçiş kaydı", "Most overtakes") + "</p><ol class='gc-liste'>" + ilk + "</ol>" : "") +
      "<p class='gc-bas'>" + (d.tumu ? L("Tüm geçişler (kronolojik)", "All overtakes (in order)") : L("Son geçişler", "Latest overtakes")) + "</p><ul class='gc-liste'>" + liste.map(function (e) { return gecisSatir(e, im); }).join("") + "</ul>" +
      (oz.toplam > oz.sonGecisler.length ? "<button class='gc-btn' data-gc-act='tumu' type='button' aria-expanded='" + d.tumu + "'>" + (d.tumu ? L("Yalnızca son geçişleri göster", "Show latest overtakes only") : L("Tüm geçişleri göster (", "Show all overtakes (") + oz.toplam + ")") + "</button>" : "") +
      "<p class='gc-not'>" + L("OpenF1 kayıtlarına göre; pit ve ceza kaynaklı sıra değişimlerini de içerebilir, eksik olabilir.", "Based on OpenF1 records; may include position changes from pit stops and penalties, and may be incomplete.") + "</p><p class='gc-kaynak'>" + L("Kaynak", "Source") + ": OpenF1 / Overtakes</p>";
  }
  function blok(id, h, s) {
    var d = durum(id);
    return "<button class='gc-ac' data-gc-act='ac' type='button' aria-expanded='" + d.acik + "'>" + L("Geçişler", "Overtakes") + (d.acik ? " ▴" : " ▾") + "</button>" + (d.acik ? "<div class='gc-govde'>" + govde(id, h, s) + "</div>" : "");
  }
  function html(h, s, dd, st) {
    if (!OH || !OV || !OH.SEANSLAR[s.anahtar]) { return ""; }
    if (dd !== "tamamlandi" && dd !== "bitti") { return ""; }
    if (st && (st.durum === "POSTPONED" || st.durum === "CANCELLED")) { return ""; }
    var id = kimlik(h, s);
    return "<div class='gc' data-gc='" + esc(id) + "' data-seans='" + esc(s.anahtar) + "'>" + blok(id, h, s) + "</div>";
  }
  function bulHS(kutu) {
    var S = window.YarisHaftasi && window.YarisHaftasi._durum, h = S && S.hafta; if (kutu.closest && kutu.closest("#sekme-gun") && window.A7Hafta) { h = window.A7Hafta() || h; } else if (kutu.closest && kutu.closest("#sekme-yaris") && window.A7HaftaYaris) { h = window.A7HaftaYaris() || h; } if (!h) { return null; }
    var s = (h.seanslar || []).filter(function (x) { return x.anahtar === kutu.getAttribute("data-seans"); })[0];
    return s ? { h: h, s: s } : null;
  }
  async function yukle(kutu, id, hs) {
    var d = durum(id); d.durum = "yukleniyor"; kutu.innerHTML = blok(id, hs.h, hs.s);
    var sonuc; try { sonuc = await OV.yukle(hs.h, hs.s); } catch (e) { sonuc = { durum: "hata" }; }
    d.durum = sonuc.durum; d.veri = sonuc.durum === "ok" ? { isimler: sonuc.isimler, ozet: sonuc.ozet } : null; d.gecisler = sonuc.durum === "ok" ? sonuc.gecisler : null;
    var yeni = document.querySelector("[data-gc='" + id + "']") || kutu; yeni.innerHTML = blok(id, hs.h, hs.s);
  }
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-gc-act]"); if (!el) { return; }
    var kutu = el.closest("[data-gc]"); if (!kutu) { return; }
    var hs = bulHS(kutu); if (!hs) { return; }
    var id = kutu.getAttribute("data-gc"), d = durum(id), a = el.getAttribute("data-gc-act");
    if (a === "ac") { d.acik = !d.acik; if (d.acik && !d.veri && d.durum !== "yukleniyor" && (!d.durum || d.durum === "ok")) { yukle(kutu, id, hs); } else { kutu.innerHTML = blok(id, hs.h, hs.s); } }
    else if (a === "tumu") { d.tumu = !d.tumu; kutu.innerHTML = blok(id, hs.h, hs.s); }
    else if (a === "tekrar") { yukle(kutu, id, hs); }
  });
  window.Gecisler = { html: html, _durum: ST };
})();
