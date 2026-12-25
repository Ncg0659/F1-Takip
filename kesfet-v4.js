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
  // E4 (TR/EN): arayüz metni seçili dilde (RUDil.L); sözlük / lastik rehberi içeriği Ogren üzerinden icerik-*.en.js eşinden;
  // seri tanıtımı seri-veri-v4.js adEn/sinifEn/bilgiEn; elle kayıt diger-seriler.js "en". Eşte olmayan metin Türkçe aslı + "TR" etiketi.
  // Dil değişince #kf4 aynı durumla (görünüm, açık seri, tablo, kategori, arama) yeniden kurulur; seri verisi bellekten, yeni istek yok.
  function EN() { return !!(window.RUDil && RUDil.dil() === "en"); }
  function T(tr, en) { return EN() ? en : tr; }
  function sec(tr, en, html) {
    var x = window.RUDil && RUDil.metin ? RUDil.metin(tr, en) : { m: tr, ozgun: false };
    var h = html ? isle(x.m) : esc(x.m); return x.ozgun ? RUDil.ozgunHtml(h) : h;
  }
  function sayiYaz(n) { return n == null ? "—" : (EN() ? String(n) : String(n).replace(".", ",")); }
  function tarihYaz(iso) {
    if (!iso) { return null; }
    var d = new Date(iso); if (isNaN(d)) { return null; }
    if (EN()) { return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); }
    var ay = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    return d.getDate() + " " + ay[d.getMonth()] + " " + d.getFullYear();
  }
  var AY_EN = { "Ocak": "January", "Şubat": "February", "Mart": "March", "Nisan": "April", "Mayıs": "May", "Haziran": "June", "Temmuz": "July", "Ağustos": "August", "Eylül": "September", "Ekim": "October", "Kasım": "November", "Aralık": "December" };
  function ayEn(t) { return EN() ? String(t).replace(/Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık/g, function (a) { return AY_EN[a]; }) : t; }
  function terimAd(k) { try { if (window.Ogren && Ogren.ad) { return Ogren.ad(k); } } catch (e) {} var Tm = (window.ICERIK && ICERIK.sozluk && ICERIK.sozluk.terimler) || {}; return Tm[k] ? Tm[k].ad : k; }
  function isle(m) {        // sözlük metni: **kalın** ve [[terim]] (terim adına çevrilir; düğme değil, kart zaten tıklanır)
    var Tm = (window.ICERIK && ICERIK.sozluk && ICERIK.sozluk.terimler) || {};
    return esc(m).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\[\[([a-z0-9-]+)\]\]/g, function (_, k) { return esc(Tm[k] ? terimAd(k) : k); });
  }
  function seriAdi(s) { return EN() && s.adEn ? s.adEn : s.ad; }
  function TK() { return !!(window.SeriTakvimUI && SeriTakvimUI.acik()); }   // A2 gizli önizleme (?takvim=1)

  // ---------- iskelet ----------
  function kur() {
    if (S.kur || !v4()) { return !!S.kur; }
    var sek = $("sekme-diger"); if (!sek) { return false; }
    var k = document.createElement("div"); k.id = "kf4"; k.setAttribute("data-kf4-gorunum", S.gorunum);
    k.innerHTML =
      "<section id='kf4-ogren' class='kf4-gorunum' aria-labelledby='kf4-ogren-bas'>" +
        "<header class='kf4-bas'><h1 id='kf4-ogren-bas'>" + T("Öğren", "Learn") + "</h1><p>" + T("Yarışı izlerken karşına çıkan terimler, lastikler ve kurallar — kısa ve sade.", "The terms, tyres and rules you meet while watching a race — short and simple.") + "</p></header>" +
        "<div class='kf4-mod' id='kf4-mod'></div>" +
        "<h2 class='kf4-ara-bas'>" + T("Lastik rehberi", "Tyre guide") + "</h2><ul class='kf4-lastik' id='kf4-lastik'></ul>" +
        "<h2 class='kf4-ara-bas'>" + T("Sözlük", "Glossary") + "</h2>" +
        "<div class='kf4-szl-arac'><input type='search' id='kf4-ara' placeholder='" + esc(T("Terim ara: pit, DRS, pole…", "Search terms: pit, DRS, pole…")) + "' aria-label='" + esc(T("Sözlükte ara", "Search the glossary")) + "' autocomplete='off' value='" + esc(S.ara) + "'>" +
          "<div class='kf4-katlar' id='kf4-katlar' role='group' aria-label='" + esc(T("Kategori", "Category")) + "'></div></div>" +
        "<p class='kf4-szl-say' id='kf4-szl-say' aria-live='polite'></p><ul class='kf4-szl' id='kf4-szl'></ul>" +
      "</section>" +
      "<section id='kf4-seriler' class='kf4-gorunum' aria-labelledby='kf4-seri-bas'>" +
        "<header class='kf4-bas'><h1 id='kf4-seri-bas'>" + T("Seriler", "Series") + "</h1><p>" + (TK() ? T("Formula 2, Formula 3, Formula 4 İtalya, F1 Academy ve Formula E.", "Formula 2, Formula 3, Italian F4, F1 Academy and Formula E.") : T("F1'e giden yol: Formula 2, Formula 3, Formula 4 İtalya ve F1 Academy.", "The road to F1: Formula 2, Formula 3, Italian F4 and F1 Academy.")) + "</p></header>" +
        "<ul class='kf4-seri-izgara' id='kf4-seri-izgara'></ul>" +
        "<div id='kf4-detay' class='kf4-detay' hidden></div>" +
        "<p class='kf4-kaynak' id='kf4-kaynak'>" + T("Puan durumu, takvim ve sonuçlar Wikipedia'daki sezon sayfalarından otomatik okunur (lisans: <a href='https://creativecommons.org/licenses/by-sa/4.0/deed.tr' target='_blank' rel='noopener'>CC BY-SA 4.0</a>). Resmî sonuç için seri sitelerine bakın.",
          "Standings, calendar and results are read automatically from the season pages on Wikipedia (licence: <a href='https://creativecommons.org/licenses/by-sa/4.0/' target='_blank' rel='noopener'>CC BY-SA 4.0</a>). For official results, check the series websites.") + "</p>" +
      "</section>";
    k.setAttribute("lang", EN() ? "en" : "tr");
    if (TK()) { k.setAttribute("data-kf4-takvim", "1"); }
    sek.insertBefore(k, sek.firstChild);
    S.kur = true;
    ogrenKur(); serilerKur();
    return true;
  }
  function gorunum(g) {
    if (!kur()) { return; }
    S.gorunum = g === "ogren" ? "ogren" : "seriler"; S.gosterildi = true;
    $("kf4").setAttribute("data-kf4-gorunum", S.gorunum);
    if (S.gorunum === "ogren") { modCiz(); } else { serilerCiz(); }
  }

  // ---------- ÖĞREN ----------
  function modCiz() {
    var m = "sadece"; try { m = window.Ogren && Ogren.mod ? Ogren.mod() : "sadece"; } catch (e) {}
    var MOD = EN() ? [["acik", "On", "Terms on the pages show ⓘ and a short explanation."], ["sadece", "ⓘ only", "Only the ⓘ marker shows; tap it to open the explanation."], ["kapali", "Off", "Explanation markers are hidden."]]
      : [["acik", "Açık", "Sayfalardaki terimlerin yanında ⓘ ve kısa açıklama görünür."], ["sadece", "Sadece ⓘ", "Yalnız ⓘ işareti görünür; dokununca açıklama açılır."], ["kapali", "Kapalı", "Açıklama işaretleri gizlenir."]];
    var sec = MOD.filter(function (x) { return x[0] === m; })[0] || MOD[1];
    $("kf4-mod").innerHTML = "<div><b>" + T("Açıklama modu", "Explanation mode") + "</b><span>" + esc(sec[2]) + "</span></div>" +
      "<div class='kf4-mod-sec' role='radiogroup' aria-label='" + esc(T("Açıklama modu", "Explanation mode")) + "'>" + MOD.map(function (x) {
        return "<button type='button' role='radio' data-kf4-mod='" + x[0] + "' aria-checked='" + (x[0] === m) + "'>" + esc(x[1]) + "</button>";
      }).join("") + "</div>";
  }
  function ogrenKur() {
    var L = (window.ICERIK && ICERIK.lastik && ICERIK.lastik.kartlar) || [];
    var LE = ((window.RUDil && RUDil.icerik ? RUDil.icerik("lastik") : null) || {}).kartlar || {};
    function ilkCumle(m) { var m0 = /^[^.!?]*[.!?]/.exec(String(m || "")); return m0 ? m0[0] : String(m || ""); }
    $("kf4-lastik").innerHTML = L.map(function (k, i) {
      var e = LE[k.id] || {};
      return "<li><button type='button' class='kf4-lk' data-kf4-lastik='" + esc(k.id) + "'><span class='kf4-lk-no'>" + (i + 1) + "</span><b>" + sec(k.baslik, e.baslik) + "</b><span>" + sec(ilkCumle(k.metin), e.metin ? ilkCumle(e.metin) : null, true) + "</span></button></li>";
    }).join("") + "<li><button type='button' class='kf4-lk kf4-lk-tum' data-kf4-lastik=''><b>" + T("Tüm rehber", "Full guide") + "</b><span>" + T("Beş kart bir arada →", "All five cards together →") + "</span></button></li>";
    var Z = (window.ICERIK && ICERIK.sozluk) || { kategoriler: [], terimler: {} };
    $("kf4-katlar").innerHTML = [["", "Tümü", "All"]].concat(Z.kategoriler || []).map(function (k) {
      var ad = k[0] ? (window.Ogren && Ogren.katAd ? Ogren.katAd(k) : k[1]) : T(k[1], k[2]);
      return "<button type='button' data-kf4-kat='" + esc(k[0]) + "' aria-pressed='" + (k[0] === S.kat) + "'>" + esc(ad) + "</button>";
    }).join("");
    sozlukCiz(); modCiz();
  }
  function kucuk(t) { return String(t || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function sozlukCiz() {
    var Z = (window.ICERIK && ICERIK.sozluk) || { kategoriler: [], terimler: {} };
    var KAT = {}; (Z.kategoriler || []).forEach(function (k) { KAT[k[0]] = window.Ogren && Ogren.katAd ? Ogren.katAd(k) : k[1]; });
    var q = kucuk(S.ara);
    function kisaX(k, t) { try { if (window.Ogren && Ogren.alan) { return Ogren.alan(k, "kisa") || { m: t.kisa, ozgun: false }; } } catch (e) {} return { m: t.kisa, ozgun: false }; }
    var L = Object.keys(Z.terimler || {}).map(function (k) { return [k, Z.terimler[k], terimAd(k), kisaX(k, Z.terimler[k])]; }).filter(function (x) {
      if (S.kat && x[1].kat !== S.kat) { return false; }
      return !q || kucuk(x[1].ad + " " + x[1].kisa + " " + x[2] + " " + x[3].m + " " + (x[1].en || "")).indexOf(q) >= 0;
    }).sort(function (a, b) { return (a[1].seviye || 1) - (b[1].seviye || 1) || String(a[2]).localeCompare(String(b[2]), EN() ? "en" : "tr"); });
    var SEV = EN() ? { 1: "BASIC", 2: "INTERMEDIATE", 3: "ADVANCED" } : { 1: "TEMEL", 2: "ORTA", 3: "İLERİ" };
    $("kf4-szl").innerHTML = L.map(function (x) {
      var t = x[1], ki = isle(x[3].m);
      return "<li><button type='button' class='kf4-terim' data-kf4-terim='" + esc(x[0]) + "'><span class='kf4-terim-ust'><b>" + esc(x[2]) + "</b><i data-sev='" + (t.seviye || 1) + "'>" + (SEV[t.seviye] || SEV[1]) + "</i></span>" +
        "<span class='kf4-terim-kisa'>" + (x[3].ozgun ? RUDil.ozgunHtml(ki) : ki) + "</span><span class='kf4-terim-kat'>" + esc(KAT[t.kat] || "") + "</span></button></li>";
    }).join("");
    $("kf4-szl-say").textContent = L.length ? (EN() ? L.length + (L.length === 1 ? " term" : " terms") : L.length + " terim") : T("Bu aramayla eşleşen terim yok.", "No terms match this search.");
  }

  // ---------- SERİLER ----------
  function seriListesi() { var l = (window.SeriV4 && SeriV4.SERILER) || []; return TK() ? l.concat([SeriTakvimUI.FE]) : l; }
  function seriBul(kod) { return (window.SeriV4 && SeriV4.seri(kod)) || (TK() && kod === "fe" ? SeriTakvimUI.FE : null); }
  function serilerKur() {
    $("kf4-seri-izgara").innerHTML = seriListesi().map(function (s) {
      return "<li><button type='button' class='kf4-seri' data-kf4-seri='" + s.kod + "' aria-controls='kf4-detay' aria-expanded='false'>" +
        "<span class='kf4-s-filigran' aria-hidden='true'>" + esc(s.kisa) + "</span><span class='kf4-s-serit' aria-hidden='true'></span>" +
        "<span class='kf4-s-sinif'>" + esc(EN() && s.sinifEn ? s.sinifEn : s.sinif) + "</span><span class='kf4-s-ad'>" + esc(seriAdi(s)) + "</span>" +
        "<span class='kf4-s-govde' id='kf4-s-" + s.kod + "'><span class='kf4-s-yuk'>" + T("Veri yükleniyor…", "Loading data…") + "</span></span></button></li>";
    }).join("");
  }
  function durumRozet(d) {
    if (!d) { return "<span class='kf4-rozet' data-r='yok'>" + T("VERİ YOK", "NO DATA") + "</span>"; }
    if (d.bitti === true) { return "<span class='kf4-rozet' data-r='bitti'>" + T("SEZON BİTTİ", "SEASON OVER") + "</span>"; }
    if (d.bitti === false) { return "<span class='kf4-rozet' data-r='surer'>" + T("SEZON SÜRÜYOR", "SEASON IN PROGRESS") + "</span>"; }
    return "";
  }
  // Aşama 6: elle doğrulanmış kaydı olmayan seriler (F4 İtalya, F1 Academy) yalnız Wikipedia'dan okunur; puanlar resmî tabloyla
  // karşılaştırılmadığı için kaynak durumu açıkça yazılır (yalnız sunum, veri değişmez).
  var DOGRULANMAMIS = { f4it: 1, f1a: 1 };
  function kaynakDurumu(kod, d, kisa) {
    if (!d || !DOGRULANMAMIS[kod]) { return ""; }
    return "<span class='kf4-dogrulama' data-kf4-dogrulama='" + kod + "'><b>" + T("KAYNAK DURUMU: DOĞRULANMADI", "SOURCE STATUS: NOT VERIFIED") + "</b>" +
      (kisa ? T(" · puanlar Wikipedia'dan otomatik okunur", " · points read automatically from Wikipedia") : T(" · Puanlar Wikipedia'dan otomatik okunur; resmî seri tablosuyla karşılaştırılmadı. Kesin sonuç için resmî seri sitesine bakın.", " · Points are read automatically from Wikipedia and have not been checked against the official series table. For definitive results, check the official series website.")) + "</span>";
  }
  // Elle tutulan kayıt ara puan olabilir; sezon durumu bilinmiyorsa "lider" değil "son kayıt" denir.
  function onde(d, takim) {
    if (d.bitti) { return takim ? T("TAKIMLAR ŞAMPİYONU", "TEAMS' CHAMPION") : T("ŞAMPİYON", "CHAMPION"); }
    if (d.bitti !== false && d.kaynak === "elle") { return takim ? T("SON KAYITTA İLK TAKIM", "TOP TEAM IN LAST RECORD") : T("SON KAYITTA İLK SIRA", "TOP IN LAST RECORD"); }
    return takim ? T("TAKIMLAR LİDERİ", "TEAMS' LEADER") : T("LİDER", "LEADER");
  }
  function guncelYazi(d) {
    if (!d) { return ""; }
    if (d.kaynak === "wikipedia") {
      var t = tarihYaz(d.duzenleme);
      return T("Son veri güncelleme: ", "Data last updated: ") + esc(t || T("bilinmiyor", "unknown")) + " · Wikipedia" + (d.eski ? T(" (çevrimdışı, önbellek)", " (offline, cached)") : "");
    }
    if (d.kaynak === "elle") { return T("Son veri güncelleme: ", "Data last updated: ") + (d.elleGuncelleme ? sec(d.elleGuncelleme, d.elleEn && d.elleEn.guncelleme) : T("bilinmiyor", "unknown")) + T(" · elle doğrulanmış kayıt", " · manually verified record"); }
    return "";
  }
  function puanYaz(n) { return EN() ? sayiYaz(n) + (n === 1 ? " point" : " points") : sayiYaz(n) + " puan"; }
  function kartCiz(s, d) {
    var g = $("kf4-s-" + s.kod); if (!g) { return; }
    var btn = g.closest(".kf4-seri"); btn.setAttribute("data-durum", d ? (d.bitti === true ? "bitti" : "surer") : "yok");
    if (!d || !d.pilotlar || !d.pilotlar.length) {
      g.innerHTML = durumRozet(null) + "<span class='kf4-s-bos'>" + T("Puan durumu şu an alınamadı. Seri bilgisi ve kaynak bağlantısı için dokun.", "Standings are not available right now. Tap for series info and the source link.") + "</span>";
      return;
    }
    var p = d.pilotlar, l = p[0], f = p[1] ? l.puan - p[1].puan : null;
    var tur = d.turToplam ? ("<span class='kf4-s-tur'><b>" + d.turYapilan + "</b>/" + d.turToplam + T(" ayak", " rounds") + "</span>") : "";
    g.innerHTML = durumRozet(d) + tur +
      "<span class='kf4-s-lider'><small>" + onde(d) + "</small><b>" + esc(l.ad) + "</b><em>" + puanYaz(l.puan) + "</em></span>" +
      (p[1] ? "<span class='kf4-s-ikinci'>" + esc(p[1].ad) + " · " + (f === 0 ? T("eşit puan", "level on points") : (EN() ? puanYaz(f) + " behind" : sayiYaz(f) + " puan geride")) + "</span>" : "") +
      "<span class='kf4-s-guncel'>" + guncelYazi(d) + "</span>" + kaynakDurumu(s.kod, d, true);
  }
  function serilerCiz() {
    if (!window.SeriV4) { return; }
    seriListesi().forEach(function (s) {
      if (s.yalnizTakvim) { var g = $("kf4-s-" + s.kod); if (g) { g.innerHTML = SeriTakvimUI.kartGovde(s.kod); } SeriTakvimUI.yukle(s.kod); return; }
      if (S.veri[s.kod] !== undefined) { kartCiz(s, S.veri[s.kod]); return; }
      SeriV4.al(s.kod).then(function (d) {
        S.veri[s.kod] = d || null; kartCiz(s, S.veri[s.kod]);
        if (S.seri === s.kod) { detayCiz(); }
      }, function () { S.veri[s.kod] = null; kartCiz(s, null); });
    });
    if (S.seri) { detayCiz(); }
  }
  function tablo(l, tur) {
    if (!l || !l.length) { return "<p class='kf4-yok'>" + T("Bu tablo kaynakta bulunamadı.", "This table was not found in the source.") + "</p>"; }
    var ilk = 10, fazla = l.length > ilk;
    var satir = l.map(function (x, i) {
      return "<tr" + (i >= ilk ? " data-kf4-gizli" : "") + "><td>" + sayiYaz(x.sira) + "</td><td>" + esc(x.ad) + (x.takim ? "<small>" + esc(x.takim) + "</small>" : "") + "</td><td>" + sayiYaz(x.puan) + "</td></tr>";
    }).join("");
    return "<table class='kf4-tablo' data-kf4-tablo='" + tur + "'><thead><tr><th scope='col'>" + T("Sıra", "Pos") + "</th><th scope='col'>" + (tur === "pilot" ? T("Pilot", "Driver") : T("Takım", "Team")) + "</th><th scope='col'>" + T("Puan", "Pts") + "</th></tr></thead><tbody>" + satir + "</tbody></table>" +
      (fazla ? "<button type='button' class='kf4-tum' data-kf4-tum='" + tur + "'>" + T("Tümünü göster (", "Show all (") + l.length + ")</button>" : "");
  }
  function takvimCiz(tk) {
    if (!tk || !tk.length) { return "<p class='kf4-yok'>" + T("Takvim kaynakta okunamadı.", "The calendar could not be read from the source.") + "</p>"; }
    return "<ol class='kf4-takvim'>" + tk.map(function (t) {
      var k = t.kazananlar.length ? t.kazananlar.map(function (w) {
        return "<li>" + (w.yaris ? "<i>" + esc(w.yaris) + "</i>" : "") + "<b>" + esc(w.pilot) + "</b>" + (w.takim ? "<small>" + esc(w.takim) + "</small>" : "") + "</li>";
      }).join("") : "<li class='kf4-bekliyor'>" + T("Henüz koşulmadı", "Not yet raced") + "</li>";
      return "<li class='kf4-tk' data-yapildi='" + (t.kazananlar.length ? 1 : 0) + "'><span class='kf4-tk-no'>" + t.tur + "</span><span class='kf4-tk-pist'><b>" + esc(t.pist || "—") + "</b>" + (t.tarih ? "<small>" + esc(ayEn(t.tarih)) + "</small>" : "") + "</span><ul class='kf4-tk-kaz'>" + k + "</ul></li>";
    }).join("") + "</ol>";
  }
  function detayCiz() {
    var s = seriBul(S.seri), kutu = $("kf4-detay"); if (!s || !kutu) { return; }
    var d = S.veri[s.kod], yuva = TK() ? SeriTakvimUI.yuva(s.kod) : "";
    kutu.hidden = false; kutu.setAttribute("data-kf4-detay", s.kod);
    var sayfa = d && d.sayfa ? d.sayfa : (s.baslik ? "https://en.wikipedia.org/wiki/" + s.baslik(new Date().getFullYear()) : "");
    var ust = "<div class='kf4-d-ust'><button type='button' class='kf4-geri' data-kf4-kapat aria-label='" + esc(T("Seri listesine dön", "Back to the series list")) + "'>" + T("← Seriler", "← Series") + "</button>" +
      "<h2 tabindex='-1' id='kf4-d-bas'>" + esc(seriAdi(s)) + (d && d.sezon ? " <span>" + d.sezon + "</span>" : "") + "</h2>" + (s.yalnizTakvim ? "" : durumRozet(d)) + "</div>" +
      "<p class='kf4-d-bilgi'>" + sec(s.bilgi, s.bilgiEn) + "</p>";
    if (s.yalnizTakvim) {
      kutu.innerHTML = ust + yuva + "<p class='kf4-d-alt'>" + T("Formula E puan durumu ve sonuçları bu önizlemede yok.", "Formula E standings and results are not part of this preview.") + "</p>";
      return;
    }
    if (d === undefined) { kutu.innerHTML = ust + yuva + "<p class='kf4-yok'>" + T("Veri yükleniyor…", "Loading data…") + "</p>"; return; }
    if (!d) {
      kutu.innerHTML = ust + yuva + "<p class='kf4-yok'>" + T("Puan durumu, takvim ve sonuçlar şu an alınamadı (bağlantı yok ya da kaynak sayfa okunamadı). Uydurma veri gösterilmez.", "Standings, calendar and results are not available right now (no connection, or the source page could not be read). No made-up data is shown.") + "</p>" +
        "<p class='kf4-d-alt'><a href='" + esc(sayfa) + "' target='_blank' rel='noopener'>" + T("Kaynak sayfayı aç ↗", "Open the source page ↗") + "</a></p>";
      return;
    }
    var sek = S.tablo === "takim" && d.takimlar ? "takim" : "pilot";
    kutu.innerHTML = ust +
      "<div class='kf4-d-ozet'>" +
        "<span><small>" + onde(d) + "</small><b>" + esc(d.pilotlar[0].ad) + "</b><em>" + puanYaz(d.pilotlar[0].puan) + "</em></span>" +
        (d.takimlar ? "<span><small>" + onde(d, true) + "</small><b>" + esc(d.takimlar[0].ad) + "</b><em>" + puanYaz(d.takimlar[0].puan) + "</em></span>" : "") +
        (d.turToplam ? "<span><small>" + T("AYAK", "ROUNDS") + "</small><b>" + d.turYapilan + " / " + d.turToplam + "</b><em>" + (d.bitti ? T("tamamlandı", "completed") : T("koşuldu", "raced")) + "</em></span>" : "") +
      "</div>" + yuva +
      "<h3 class='kf4-d-bas'>" + T("Puan durumu", "Standings") + "</h3>" + kaynakDurumu(s.kod, d, false) +
      (d.takimlar ? "<div class='kf4-sekme' role='group' aria-label='" + esc(T("Puan tablosu", "Standings table")) + "'><button type='button' data-kf4-tablo='pilot' aria-pressed='" + (sek === "pilot") + "'>" + T("PİLOTLAR", "DRIVERS") + "</button><button type='button' data-kf4-tablo='takim' aria-pressed='" + (sek === "takim") + "'>" + T("TAKIMLAR", "TEAMS") + "</button></div>" : "") +
      tablo(sek === "takim" ? d.takimlar : d.pilotlar, sek) +
      "<h3 class='kf4-d-bas'>" + (TK() && s.kod !== "f4it" ? T("Sonuçlar", "Results") : T("Takvim ve sonuçlar", "Calendar and results")) + "</h3>" + (d.takvim ? takvimCiz(d.takvim) : "<p class='kf4-yok'>" + T("Bu kayıtta takvim yok.", "This record has no calendar.") + "</p>") +
      "<p class='kf4-d-alt'>" + guncelYazi(d) + (d.kaynak === "elle" && d.elleKaynak ? " · " + sec(d.elleKaynak, d.elleEn && d.elleEn.kaynak) : "") +
        " · <a href='" + esc(sayfa) + "' target='_blank' rel='noopener'>" + T("Kaynak ↗", "Source ↗") + "</a></p>";
  }
  function seriAc(kod, odak) {
    if (!kur() || !window.SeriV4 || !seriBul(kod)) { return; }
    S.seri = kod; S.tablo = "pilot";
    Array.prototype.forEach.call(document.querySelectorAll("#kf4 [data-kf4-seri]"), function (b) { b.setAttribute("aria-expanded", String(b.getAttribute("data-kf4-seri") === kod)); });
    $("kf4").setAttribute("data-kf4-acik", kod);
    detayCiz();
    if (TK() && kod !== "f4it") { SeriTakvimUI.yukle(kod); }
    if (S.veri[kod] === undefined && kod !== "fe") { serilerCiz(); }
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
  document.addEventListener("ru-dil-degisti", function () {    // aynı durumla yeniden kur (görünüm, açık seri, tablo, kategori, arama); veri bellekten
    if (!S.kur) { return; }
    var eski = $("kf4"), odak = document.activeElement && document.activeElement.id === "kf4-ara";
    var seri = S.seri, tbl = S.tablo, y = window.scrollY;
    if (eski) { eski.remove(); }
    S.kur = false; kur();
    if (S.gosterildi) { gorunum(S.gorunum); }           // hiç açılmamış ekran için veri istenmez (dil değişimi yeni istek başlatmaz)
    if (seri) { seriAc(seri, false); S.tablo = tbl; detayCiz(); }
    if (odak) { var a = $("kf4-ara"); if (a) { a.focus(); } }
    try { window.scrollTo(0, y); } catch (x) {}
  });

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
