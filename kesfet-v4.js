/* v4 Aşama 5 — KEŞFET: ÖĞREN ve SERİLER (yalnız ?nav=v4; html[data-v4="1"]). v3 #sekme-diger içeriği ve davranışı değişmez.
   • #kf4 kökü #sekme-diger'in başına eklenir; v4'te eski seri içeriği gizlenir (CSS). Görünüm: data-kf4-gorunum = "ogren" | "seriler"
     (nav-v4 f1-v4-ctx olayı). ANA SAYFA ve ANALİZ'deki SERİLER kısayolları bu ekrana gelir (KesfetV4.seri(kod)).
   • ÖĞREN: açıklama modu, lastik rehberi kartları, aranabilir sözlük. İçerik mevcut ICERIK.sozluk / ICERIK.lastik;
     açılan pencere mevcut Ogren arayüzü (ogren-ui.js) — içerik ve sistem değişmez.
   • SERİLER: F2, F3, F4 İtalya, F1 Academy kartları + seri ayrıntısı (bilgi, puan durumu, takvim ve sonuçlar, son veri güncelleme).
     Veri: SeriV4 (seri-veri-v4.js). Veri yoksa yalnız kaynak bağlantısı gösterilir; veri uydurulmaz. */
(function () {
  "use strict";
  var S = { kur: false, gorunum: "seriler", seri: null, veri: {}, tablo: "pilot", kat: "", ara: "" };
  function v4() { return document.documentElement.getAttribute("data-v4") === "1"; }
  function $(id) { return document.getElementById(id); }
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; }); }
  function sayiYaz(n) { return n == null ? "—" : String(n).replace(".", ","); }
  function tarihYaz(iso) {
    if (!iso) { return null; }
    var d = new Date(iso); if (isNaN(d)) { return null; }
    var ay = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    return d.getDate() + " " + ay[d.getMonth()] + " " + d.getFullYear();
  }
  function isle(m) {        // sözlük metni: **kalın** ve [[terim]] (terim adına çevrilir; düğme değil, kart zaten tıklanır)
    var T = (window.ICERIK && ICERIK.sozluk && ICERIK.sozluk.terimler) || {};
    return esc(m).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\[\[([a-z0-9-]+)\]\]/g, function (_, k) { return esc(T[k] ? T[k].ad : k); });
  }

  // ---------- iskelet ----------
  function kur() {
    if (S.kur || !v4()) { return !!S.kur; }
    var sek = $("sekme-diger"); if (!sek) { return false; }
    var k = document.createElement("div"); k.id = "kf4"; k.setAttribute("data-kf4-gorunum", S.gorunum);
    k.innerHTML =
      "<section id='kf4-ogren' class='kf4-gorunum' aria-labelledby='kf4-ogren-bas'>" +
        "<header class='kf4-bas'><h1 id='kf4-ogren-bas'>Öğren</h1><p>Yarışı izlerken karşına çıkan terimler, lastikler ve kurallar — kısa ve sade.</p></header>" +
        "<div class='kf4-mod' id='kf4-mod'></div>" +
        "<h2 class='kf4-ara-bas'>Lastik rehberi</h2><ul class='kf4-lastik' id='kf4-lastik'></ul>" +
        "<h2 class='kf4-ara-bas'>Sözlük</h2>" +
        "<div class='kf4-szl-arac'><input type='search' id='kf4-ara' placeholder='Terim ara: pit, DRS, pole…' aria-label='Sözlükte ara' autocomplete='off'>" +
          "<div class='kf4-katlar' id='kf4-katlar' role='group' aria-label='Kategori'></div></div>" +
        "<p class='kf4-szl-say' id='kf4-szl-say' aria-live='polite'></p><ul class='kf4-szl' id='kf4-szl'></ul>" +
      "</section>" +
      "<section id='kf4-seriler' class='kf4-gorunum' aria-labelledby='kf4-seri-bas'>" +
        "<header class='kf4-bas'><h1 id='kf4-seri-bas'>Seriler</h1><p>F1'e giden yol: Formula 2, Formula 3, Formula 4 İtalya ve F1 Academy.</p></header>" +
        "<ul class='kf4-seri-izgara' id='kf4-seri-izgara'></ul>" +
        "<div id='kf4-detay' class='kf4-detay' hidden></div>" +
        "<p class='kf4-kaynak' id='kf4-kaynak'>Puan durumu, takvim ve sonuçlar Wikipedia'daki sezon sayfalarından otomatik okunur (lisans: <a href='https://creativecommons.org/licenses/by-sa/4.0/deed.tr' target='_blank' rel='noopener'>CC BY-SA 4.0</a>). Resmî sonuç için seri sitelerine bakın.</p>" +
      "</section>";
    sek.insertBefore(k, sek.firstChild);
    S.kur = true;
    ogrenKur(); serilerKur();
    return true;
  }
  function gorunum(g) {
    if (!kur()) { return; }
    S.gorunum = g === "ogren" ? "ogren" : "seriler";
    $("kf4").setAttribute("data-kf4-gorunum", S.gorunum);
    if (S.gorunum === "ogren") { modCiz(); } else { serilerCiz(); }
  }

  // ---------- ÖĞREN ----------
  function modCiz() {
    var m = "sadece"; try { m = window.Ogren && Ogren.mod ? Ogren.mod() : "sadece"; } catch (e) {}
    var MOD = [["acik", "Açık", "Sayfalardaki terimlerin yanında ⓘ ve kısa açıklama görünür."], ["sadece", "Sadece ⓘ", "Yalnız ⓘ işareti görünür; dokununca açıklama açılır."], ["kapali", "Kapalı", "Açıklama işaretleri gizlenir."]];
    var sec = MOD.filter(function (x) { return x[0] === m; })[0] || MOD[1];
    $("kf4-mod").innerHTML = "<div><b>Açıklama modu</b><span>" + esc(sec[2]) + "</span></div>" +
      "<div class='kf4-mod-sec' role='radiogroup' aria-label='Açıklama modu'>" + MOD.map(function (x) {
        return "<button type='button' role='radio' data-kf4-mod='" + x[0] + "' aria-checked='" + (x[0] === m) + "'>" + esc(x[1]) + "</button>";
      }).join("") + "</div>";
  }
  function ogrenKur() {
    var L = (window.ICERIK && ICERIK.lastik && ICERIK.lastik.kartlar) || [];
    $("kf4-lastik").innerHTML = L.map(function (k, i) {
      var m0 = /^[^.!?]*[.!?]/.exec(String(k.metin || "")), ilk = m0 ? m0[0] : String(k.metin || "");
      return "<li><button type='button' class='kf4-lk' data-kf4-lastik='" + esc(k.id) + "'><span class='kf4-lk-no'>" + (i + 1) + "</span><b>" + esc(k.baslik) + "</b><span>" + isle(ilk) + "</span></button></li>";
    }).join("") + "<li><button type='button' class='kf4-lk kf4-lk-tum' data-kf4-lastik=''><b>Tüm rehber</b><span>Beş kart bir arada →</span></button></li>";
    var Z = (window.ICERIK && ICERIK.sozluk) || { kategoriler: [], terimler: {} };
    $("kf4-katlar").innerHTML = [["", "Tümü"]].concat(Z.kategoriler || []).map(function (k) {
      return "<button type='button' data-kf4-kat='" + esc(k[0]) + "' aria-pressed='" + (k[0] === S.kat) + "'>" + esc(k[1]) + "</button>";
    }).join("");
    sozlukCiz(); modCiz();
  }
  function kucuk(t) { return String(t || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function sozlukCiz() {
    var Z = (window.ICERIK && ICERIK.sozluk) || { kategoriler: [], terimler: {} };
    var KAT = {}; (Z.kategoriler || []).forEach(function (k) { KAT[k[0]] = k[1]; });
    var q = kucuk(S.ara);
    var L = Object.keys(Z.terimler || {}).map(function (k) { return [k, Z.terimler[k]]; }).filter(function (x) {
      if (S.kat && x[1].kat !== S.kat) { return false; }
      return !q || kucuk(x[1].ad + " " + x[1].kisa).indexOf(q) >= 0;
    }).sort(function (a, b) { return (a[1].seviye || 1) - (b[1].seviye || 1) || String(a[1].ad).localeCompare(String(b[1].ad), "tr"); });
    var SEV = { 1: "TEMEL", 2: "ORTA", 3: "İLERİ" };
    $("kf4-szl").innerHTML = L.map(function (x) {
      var t = x[1];
      return "<li><button type='button' class='kf4-terim' data-kf4-terim='" + esc(x[0]) + "'><span class='kf4-terim-ust'><b>" + esc(t.ad) + "</b><i data-sev='" + (t.seviye || 1) + "'>" + (SEV[t.seviye] || "TEMEL") + "</i></span>" +
        "<span class='kf4-terim-kisa'>" + isle(t.kisa) + "</span><span class='kf4-terim-kat'>" + esc(KAT[t.kat] || "") + "</span></button></li>";
    }).join("");
    $("kf4-szl-say").textContent = L.length ? (L.length + " terim") : "Bu aramayla eşleşen terim yok.";
  }

  // ---------- SERİLER ----------
  function seriListesi() { return (window.SeriV4 && SeriV4.SERILER) || []; }
  function serilerKur() {
    $("kf4-seri-izgara").innerHTML = seriListesi().map(function (s) {
      return "<li><button type='button' class='kf4-seri' data-kf4-seri='" + s.kod + "' aria-controls='kf4-detay' aria-expanded='false'>" +
        "<span class='kf4-s-filigran' aria-hidden='true'>" + esc(s.kisa) + "</span><span class='kf4-s-serit' aria-hidden='true'></span>" +
        "<span class='kf4-s-sinif'>" + esc(s.sinif) + "</span><span class='kf4-s-ad'>" + esc(s.ad) + "</span>" +
        "<span class='kf4-s-govde' id='kf4-s-" + s.kod + "'><span class='kf4-s-yuk'>Veri yükleniyor…</span></span></button></li>";
    }).join("");
  }
  function durumRozet(d) {
    if (!d) { return "<span class='kf4-rozet' data-r='yok'>VERİ YOK</span>"; }
    if (d.bitti === true) { return "<span class='kf4-rozet' data-r='bitti'>SEZON BİTTİ</span>"; }
    if (d.bitti === false) { return "<span class='kf4-rozet' data-r='surer'>SEZON SÜRÜYOR</span>"; }
    return "";
  }
  // Aşama 6: elle doğrulanmış kaydı olmayan seriler (F4 İtalya, F1 Academy) yalnız Wikipedia'dan okunur; puanlar resmî tabloyla
  // karşılaştırılmadığı için kaynak durumu açıkça yazılır (yalnız sunum, veri değişmez).
  var DOGRULANMAMIS = { f4it: 1, f1a: 1 };
  function kaynakDurumu(kod, d, kisa) {
    if (!d || !DOGRULANMAMIS[kod]) { return ""; }
    return "<span class='kf4-dogrulama' data-kf4-dogrulama='" + kod + "'><b>KAYNAK DURUMU: DOĞRULANMADI</b>" +
      (kisa ? " · puanlar Wikipedia'dan otomatik okunur" : " · Puanlar Wikipedia'dan otomatik okunur; resmî seri tablosuyla karşılaştırılmadı. Kesin sonuç için resmî seri sitesine bakın.") + "</span>";
  }
  function guncelYazi(d) {
    if (!d) { return ""; }
    if (d.kaynak === "wikipedia") {
      var t = tarihYaz(d.duzenleme);
      return "Son veri güncelleme: " + (t || "bilinmiyor") + " · Wikipedia" + (d.eski ? " (çevrimdışı, önbellek)" : "");
    }
    if (d.kaynak === "elle") { return "Son veri güncelleme: " + esc(d.elleGuncelleme || "bilinmiyor") + " · elle doğrulanmış kayıt"; }
    return "";
  }
  function kartCiz(s, d) {
    var g = $("kf4-s-" + s.kod); if (!g) { return; }
    var btn = g.closest(".kf4-seri"); btn.setAttribute("data-durum", d ? (d.bitti === true ? "bitti" : "surer") : "yok");
    if (!d || !d.pilotlar || !d.pilotlar.length) {
      g.innerHTML = durumRozet(null) + "<span class='kf4-s-bos'>Puan durumu şu an alınamadı. Seri bilgisi ve kaynak bağlantısı için dokun.</span>";
      return;
    }
    var p = d.pilotlar, l = p[0], f = p[1] ? l.puan - p[1].puan : null;
    var tur = d.turToplam ? ("<span class='kf4-s-tur'><b>" + d.turYapilan + "</b>/" + d.turToplam + " ayak</span>") : "";
    g.innerHTML = durumRozet(d) + tur +
      "<span class='kf4-s-lider'><small>" + (d.bitti ? "ŞAMPİYON" : "LİDER") + "</small><b>" + esc(l.ad) + "</b><em>" + sayiYaz(l.puan) + " puan</em></span>" +
      (p[1] ? "<span class='kf4-s-ikinci'>" + esc(p[1].ad) + " · " + (f === 0 ? "eşit puan" : sayiYaz(f) + " puan geride") + "</span>" : "") +
      "<span class='kf4-s-guncel'>" + guncelYazi(d) + "</span>" + kaynakDurumu(s.kod, d, true);
  }
  function serilerCiz() {
    if (!window.SeriV4) { return; }
    seriListesi().forEach(function (s) {
      if (S.veri[s.kod] !== undefined) { kartCiz(s, S.veri[s.kod]); return; }
      SeriV4.al(s.kod).then(function (d) {
        S.veri[s.kod] = d || null; kartCiz(s, S.veri[s.kod]);
        if (S.seri === s.kod) { detayCiz(); }
      }, function () { S.veri[s.kod] = null; kartCiz(s, null); });
    });
    if (S.seri) { detayCiz(); }
  }
  function tablo(l, tur) {
    if (!l || !l.length) { return "<p class='kf4-yok'>Bu tablo kaynakta bulunamadı.</p>"; }
    var ilk = 10, fazla = l.length > ilk;
    var satir = l.map(function (x, i) {
      return "<tr" + (i >= ilk ? " data-kf4-gizli" : "") + "><td>" + sayiYaz(x.sira) + "</td><td>" + esc(x.ad) + (x.takim ? "<small>" + esc(x.takim) + "</small>" : "") + "</td><td>" + sayiYaz(x.puan) + "</td></tr>";
    }).join("");
    return "<table class='kf4-tablo' data-kf4-tablo='" + tur + "'><thead><tr><th scope='col'>Sıra</th><th scope='col'>" + (tur === "pilot" ? "Pilot" : "Takım") + "</th><th scope='col'>Puan</th></tr></thead><tbody>" + satir + "</tbody></table>" +
      (fazla ? "<button type='button' class='kf4-tum' data-kf4-tum='" + tur + "'>Tümünü göster (" + l.length + ")</button>" : "");
  }
  function takvimCiz(tk) {
    if (!tk || !tk.length) { return "<p class='kf4-yok'>Takvim kaynakta okunamadı.</p>"; }
    return "<ol class='kf4-takvim'>" + tk.map(function (t) {
      var k = t.kazananlar.length ? t.kazananlar.map(function (w) {
        return "<li>" + (w.yaris ? "<i>" + esc(w.yaris) + "</i>" : "") + "<b>" + esc(w.pilot) + "</b>" + (w.takim ? "<small>" + esc(w.takim) + "</small>" : "") + "</li>";
      }).join("") : "<li class='kf4-bekliyor'>Henüz koşulmadı</li>";
      return "<li class='kf4-tk' data-yapildi='" + (t.kazananlar.length ? 1 : 0) + "'><span class='kf4-tk-no'>" + t.tur + "</span><span class='kf4-tk-pist'><b>" + esc(t.pist || "—") + "</b>" + (t.tarih ? "<small>" + esc(t.tarih) + "</small>" : "") + "</span><ul class='kf4-tk-kaz'>" + k + "</ul></li>";
    }).join("") + "</ol>";
  }
  function detayCiz() {
    var s = SeriV4.seri(S.seri), kutu = $("kf4-detay"); if (!s || !kutu) { return; }
    var d = S.veri[s.kod];
    kutu.hidden = false; kutu.setAttribute("data-kf4-detay", s.kod);
    var sayfa = d && d.sayfa ? d.sayfa : "https://en.wikipedia.org/wiki/" + s.baslik(new Date().getFullYear());
    var ust = "<div class='kf4-d-ust'><button type='button' class='kf4-geri' data-kf4-kapat aria-label='Seri listesine dön'>← Seriler</button>" +
      "<h2 tabindex='-1' id='kf4-d-bas'>" + esc(s.ad) + (d && d.sezon ? " <span>" + d.sezon + "</span>" : "") + "</h2>" + durumRozet(d) + "</div>" +
      "<p class='kf4-d-bilgi'>" + esc(s.bilgi) + "</p>";
    if (d === undefined) { kutu.innerHTML = ust + "<p class='kf4-yok'>Veri yükleniyor…</p>"; return; }
    if (!d) {
      kutu.innerHTML = ust + "<p class='kf4-yok'>Puan durumu, takvim ve sonuçlar şu an alınamadı (bağlantı yok ya da kaynak sayfa okunamadı). Uydurma veri gösterilmez.</p>" +
        "<p class='kf4-d-alt'><a href='" + esc(sayfa) + "' target='_blank' rel='noopener'>Kaynak sayfayı aç ↗</a></p>";
      return;
    }
    var sek = S.tablo === "takim" && d.takimlar ? "takim" : "pilot";
    kutu.innerHTML = ust +
      "<div class='kf4-d-ozet'>" +
        "<span><small>" + (d.bitti ? "ŞAMPİYON" : "LİDER") + "</small><b>" + esc(d.pilotlar[0].ad) + "</b><em>" + sayiYaz(d.pilotlar[0].puan) + " puan</em></span>" +
        (d.takimlar ? "<span><small>TAKIMLAR" + (d.bitti ? " ŞAMPİYONU" : " LİDERİ") + "</small><b>" + esc(d.takimlar[0].ad) + "</b><em>" + sayiYaz(d.takimlar[0].puan) + " puan</em></span>" : "") +
        (d.turToplam ? "<span><small>AYAK</small><b>" + d.turYapilan + " / " + d.turToplam + "</b><em>" + (d.bitti ? "tamamlandı" : "koşuldu") + "</em></span>" : "") +
      "</div>" +
      "<h3 class='kf4-d-bas'>Puan durumu</h3>" + kaynakDurumu(s.kod, d, false) +
      (d.takimlar ? "<div class='kf4-sekme' role='group' aria-label='Puan tablosu'><button type='button' data-kf4-tablo='pilot' aria-pressed='" + (sek === "pilot") + "'>PİLOTLAR</button><button type='button' data-kf4-tablo='takim' aria-pressed='" + (sek === "takim") + "'>TAKIMLAR</button></div>" : "") +
      tablo(sek === "takim" ? d.takimlar : d.pilotlar, sek) +
      "<h3 class='kf4-d-bas'>Takvim ve sonuçlar</h3>" + (d.takvim ? takvimCiz(d.takvim) : "<p class='kf4-yok'>Bu kayıtta takvim yok.</p>") +
      "<p class='kf4-d-alt'>" + guncelYazi(d) + (d.kaynak === "elle" && d.elleKaynak ? " · " + esc(d.elleKaynak) : "") +
        " · <a href='" + esc(sayfa) + "' target='_blank' rel='noopener'>Kaynak ↗</a></p>";
  }
  function seriAc(kod, odak) {
    if (!kur() || !window.SeriV4 || !SeriV4.seri(kod)) { return; }
    S.seri = kod; S.tablo = "pilot";
    Array.prototype.forEach.call(document.querySelectorAll("#kf4 [data-kf4-seri]"), function (b) { b.setAttribute("aria-expanded", String(b.getAttribute("data-kf4-seri") === kod)); });
    $("kf4").setAttribute("data-kf4-acik", kod);
    detayCiz();
    if (S.veri[kod] === undefined) { serilerCiz(); }
    if (odak) { var h = $("kf4-d-bas"); if (h) { try { h.focus({ preventScroll: true }); } catch (e) {} } var k = $("kf4-detay"); if (k && k.scrollIntoView) { k.scrollIntoView({ block: "start" }); } }
  }
  function seriKapat() {
    S.seri = null; var k = $("kf4-detay"); if (k) { k.hidden = true; k.innerHTML = ""; }
    $("kf4").removeAttribute("data-kf4-acik");
    Array.prototype.forEach.call(document.querySelectorAll("#kf4 [data-kf4-seri]"), function (b) { b.setAttribute("aria-expanded", "false"); });
  }

  // ---------- olaylar ----------
  document.addEventListener("click", function (e) {
    if (!v4() || !e.target.closest) { return; }
    var t = e.target, b;
    if ((b = t.closest("#kf4 [data-kf4-seri]"))) { var kod = b.getAttribute("data-kf4-seri"); if (S.seri === kod) { seriKapat(); } else { seriAc(kod, true); } return; }
    if ((b = t.closest("#kf4 [data-kf4-kapat]"))) { var eski = S.seri; seriKapat(); var kb = document.querySelector("#kf4 [data-kf4-seri='" + eski + "']"); if (kb) { kb.focus(); } return; }
    if ((b = t.closest("#kf4 [data-kf4-tablo]")) && b.tagName === "BUTTON") { S.tablo = b.getAttribute("data-kf4-tablo"); detayCiz(); return; }
    if ((b = t.closest("#kf4 [data-kf4-tum]"))) { var tb = b.previousElementSibling; if (tb) { tb.setAttribute("data-kf4-acik", "1"); } b.remove(); return; }
    if ((b = t.closest("#kf4 [data-kf4-mod]"))) { try { if (window.Ogren && Ogren.modYaz) { Ogren.modYaz(b.getAttribute("data-kf4-mod")); } } catch (x) {} modCiz(); return; }
    if ((b = t.closest("#kf4 [data-kf4-kat]"))) { S.kat = b.getAttribute("data-kf4-kat"); Array.prototype.forEach.call(document.querySelectorAll("#kf4 [data-kf4-kat]"), function (x) { x.setAttribute("aria-pressed", String(x === b)); }); sozlukCiz(); return; }
    if ((b = t.closest("#kf4 [data-kf4-terim]"))) { try { if (window.Ogren && Ogren.ac) { Ogren.ac(b.getAttribute("data-kf4-terim")); } } catch (x) {} return; }
    if ((b = t.closest("#kf4 [data-kf4-lastik]"))) { try { if (window.Ogren && Ogren.lastik) { Ogren.lastik(b.getAttribute("data-kf4-lastik")); } } catch (x) {} return; }
  });
  document.addEventListener("input", function (e) { if (v4() && e.target && e.target.id === "kf4-ara") { S.ara = e.target.value; sozlukCiz(); } });
  document.addEventListener("f1-v4-ctx", function (e) {
    var d = e.detail || {}; if (d.sekme !== "diger") { return; }
    gorunum(d.ctx === "ogren" ? "ogren" : "seriler");
  });
  document.addEventListener("f1-sekme", function (e) { if (v4() && e.detail === "diger") { kur(); } });

  window.KesfetV4 = {
    gorunum: gorunum,
    seri: function (kod) {                                 // ANA SAYFA / ANALİZ kısayolları: KEŞFET › SERİLER (+ isteğe bağlı seri)
      if (typeof window.sekmeAc === "function") { window.sekmeAc("diger"); }
      gorunum("seriler"); if (kod) { seriAc(kod, true); }
    },
    _durum: function () { return { gorunum: S.gorunum, seri: S.seri, tablo: S.tablo, veri: Object.keys(S.veri) }; }
  };
  function hazir() { if (v4()) { kur(); } }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", hazir); } else { hazir(); }
})();
