/* Race Unfolded — TR/EN sözlüğü ve ortak biçimleyiciler. */
(function () {
  "use strict";
  var METIN = {
    tr: {
      dilSecimi: "Arayüz dili",
      anaMenu: "Ana menü",
      altMenu: "Alt menü",
      bolumSecimi: "Bölüm seçimi",
      ana: "ANA SAYFA",
      hafta: "YARIŞ HAFTASI",
      analiz: "ANALİZ",
      kesfet: "KEŞFET",
      program: "PROGRAM",
      sprint: "SPRINT",
      canli: "CANLI",
      yaris: "YARIŞ",
      pilotlar: "PİLOTLAR & TAKIMLAR",
      pistler: "PİSTLER",
      grafikler: "GRAFİKLER",
      tahmin: "TAHMİN",
      ozet: "SEZON ÖZETİ",
      seriler: "SERİLER",
      ogren: "ÖĞREN",
      kesfetteAc: "{ad} — KEŞFET bölümünde aç",
      canliTahmini: "LIVE TAHMİNİ",
      canliDogrulandi: " — canlı seans (Race Feed doğruladı); dokun: CANLI",
      canliOlasi: " — canlı seans tahmini (saate göre, doğrulanmadı); dokun: CANLI",
      onizleme: "ÖNİZLEME",
      cik: "ÇIK",
      yeniGorunum: "Yeni görünüm (v4)",
      onizlemeAcik: "v4 önizleme açık",
      eskiGorunum: "Eski görünümü kullan",
      yayindakiGorunum: "Yayındaki görünüme dön",
      saatBolgesi: "TSİ",
      saatAciklama: "Türkiye saati (UTC+3)",
      temaDegistir: "Tema değiştir",
      temaAd: "Koyu / Açık",
      ogrenDugme: "Öğren",
      ogrenYardim: "Öğren: açıklama modu ve sözlük",
      favori: "Favori pilot",
      favoriSec: "Favori pilot seç",
      favoriKisa: "Favori seç",
      secilmedi: "Seçilmedi",
      arama: "Ara",
      hizliAra: "Hızlı ara",
      aramaDugme: "Ara: pilot, takım, yarış, pist, terim, bölüm",
      aramaUzun: "Pilot, takım, yarış, pist, terim veya bölüm ara",
      aramaKisa: "Pilot, takım, pist, terim…",
      aramayiKapat: "Aramayı kapat",
      aramaSonuclari: "Arama sonuçları",
      gezin: "gezin",
      ac: "aç",
      kapat: "kapat",
      geri: "Geri",
      kapatDugme: "Kapat",
      yukleniyor: "Yükleniyor…",
      bolumHata: "Bu bölüm şu anda yüklenemedi.",
      icerikHata: "İçerik şu anda yüklenemedi.",
      tekrar: "Tekrar dene",
      hizliErisim: "Hızlı erişim",
      aramaBos: "“{sorgu}” için sonuç yok.",
      aramaOneri: "Pilot, takım, yarış, pist, terim veya bölüm adı deneyin.",
      aramaVeri: "Pilot ve takım listesi, Güncel Sezon verisi yüklenince eklenir.",
      sonucYok: "Sonuç yok",
      sonucTek: "{sayi} sonuç",
      sonucCok: "{sayi} sonuç",
      marka: "Race Unfolded",
      altBaslik: "Formula 1 yarış analizleri ve sezon arşivi",
      anaSayfa: "Race Unfolded — ana sayfa",
      bagimsiz: "Race Unfolded bağımsız bir taraftar projesidir; Formula 1, FIA veya takımlarla bağlantılı değildir."
    },
    en: {
      dilSecimi: "Interface language",
      anaMenu: "Main navigation",
      altMenu: "Section navigation",
      bolumSecimi: "Section selection",
      ana: "HOME",
      hafta: "RACE WEEKEND",
      analiz: "ANALYSIS",
      kesfet: "EXPLORE",
      program: "SCHEDULE",
      sprint: "SPRINT",
      canli: "LIVE",
      yaris: "RACE",
      pilotlar: "DRIVERS & TEAMS",
      pistler: "CIRCUITS",
      grafikler: "CHARTS",
      tahmin: "PREDICTIONS",
      ozet: "SEASON REVIEW",
      seriler: "SERIES",
      ogren: "LEARN",
      kesfetteAc: "{ad} — open in Explore",
      canliTahmini: "EST. LIVE",
      canliDogrulandi: " — live session confirmed by Race Feed; open Live",
      canliOlasi: " — estimated live session based on schedule; open Live",
      onizleme: "PREVIEW",
      cik: "EXIT",
      yeniGorunum: "New layout (v4)",
      onizlemeAcik: "v4 preview enabled",
      eskiGorunum: "Use classic layout",
      yayindakiGorunum: "Return to current layout",
      saatBolgesi: "TRT",
      saatAciklama: "Türkiye time (UTC+3)",
      temaDegistir: "Switch theme",
      temaAd: "Dark / Light",
      ogrenDugme: "Learn",
      ogrenYardim: "Learn: explanations and glossary",
      favori: "Favourite driver",
      favoriSec: "Choose a favourite driver",
      favoriKisa: "Favourite",
      secilmedi: "None selected",
      arama: "Search",
      hizliAra: "Quick search",
      aramaDugme: "Search drivers, teams, races, circuits, terms or sections",
      aramaUzun: "Search drivers, teams, races, circuits, terms or sections",
      aramaKisa: "Driver, team, circuit, term…",
      aramayiKapat: "Close search",
      aramaSonuclari: "Search results",
      gezin: "navigate",
      ac: "open",
      kapat: "close",
      geri: "Back",
      kapatDugme: "Close",
      yukleniyor: "Loading…",
      bolumHata: "This section could not be loaded.",
      icerikHata: "This content could not be loaded.",
      tekrar: "Try again",
      hizliErisim: "Quick access",
      aramaBos: "No results for “{sorgu}”.",
      aramaOneri: "Try a driver, team, race, circuit, term or section name.",
      aramaVeri: "Drivers and teams appear once current-season data loads.",
      sonucYok: "No results",
      sonucTek: "{sayi} result",
      sonucCok: "{sayi} results",
      marka: "Race Unfolded",
      altBaslik: "Formula 1 race analysis and season archive",
      anaSayfa: "Race Unfolded — home",
      bagimsiz: "Race Unfolded is an independent fan project and is not affiliated with Formula 1, the FIA or any team."
    }
  };
  var kok = document.documentElement;
  var anahtar = "ru-dil";
  function v4() { return kok.getAttribute("data-v4") === "1"; }
  function gecerli(ad) { return ad === "tr" || ad === "en"; }
  var tercih = "tr", onizleme;
  try { var kayit = localStorage.getItem(anahtar); if (gecerli(kayit)) { tercih = kayit; } } catch (e) {}
  try { onizleme = new URLSearchParams(location.search).get("dil"); } catch (e) {}
  function dil() { return v4() ? (gecerli(onizleme) ? onizleme : tercih) : "tr"; }
  function locale() { return dil() === "en" ? "en-GB" : "tr-TR"; }
  function t(ad, alanlar) {
    var metin = METIN[dil()][ad] || METIN.tr[ad] || ad;
    return alanlar ? metin.replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(alanlar, k) ? alanlar[k] : m;
    }) : metin;
  }
  function sec(ad) {
    if (!v4() || !gecerli(ad)) { return; }
    tercih = ad;
    try { localStorage.setItem(anahtar, ad); } catch (e) {}
    if (onizleme != null) {
      onizleme = null;
      try {
        var url = new URL(location.href);
        url.searchParams.delete("dil");
        history.replaceState(history.state, "", url);
      } catch (e) {}
    }
    uygula();
  }
  function uygula() {
    kok.lang = dil();
    document.dispatchEvent(new CustomEvent("ru-dil-degisti"));
  }
  kok.lang = dil();
  new MutationObserver(uygula).observe(kok, { attributes: true, attributeFilter: ["data-v4"] });
  function tarih(deger, secenekler) {
    return new Intl.DateTimeFormat(locale(), Object.assign({}, secenekler, { timeZone: "Europe/Istanbul" })).format(deger);
  }
  var saatBicimi = {};
  function saat(deger) {
    var l = locale();
    if (!saatBicimi[l]) { saatBicimi[l] = new Intl.DateTimeFormat(l, { timeZone: "Europe/Istanbul", hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
    return saatBicimi[l].format(deger);
  }
  // ---- E2 yardımcıları (Yarış Haftası) ----
  // L(tr, en): yerinde iki dilli metin (tek kullanımlık ekran metinleri için; ortak terimler METIN'de). v3'te dil() hep "tr".
  function L(tr, en) { return dil() === "en" && en != null ? en : tr; }
  var hmBicimi = {};
  function saatHM(deger) {                         // HH:MM, her iki dilde Türkiye saati
    var l = locale();
    if (!hmBicimi[l]) { hmBicimi[l] = new Intl.DateTimeFormat(l, { timeZone: "Europe/Istanbul", hourCycle: "h23", hour: "2-digit", minute: "2-digit" }); }
    return hmBicimi[l].format(deger);
  }
  // Bölüm kökünün lang niteliği: çevrilen bölümler seçili dili, çevrilmeyenler "tr" taşır (CSS büyük harf kuralı için)
  function langYaz(el) { if (el) { el.setAttribute("lang", dil()); } }
  function cogul(n, tek, cok) { return dil() === "en" ? (Number(n) === 1 ? tek : cok) : tek; }
  // ---- E3: index.html'deki sabit metinler ----
  // data-en="…" → metin; data-en-html → iç HTML; data-en-aria-label / data-en-title / data-en-placeholder → nitelik.
  // Türkçe asıl, ilk çağrıda data-tr* olarak saklanır; dil değişince ikisi arasında geçilir (yalnız gösterim, veri yok).
  var NITELIK = ["aria-label", "title", "placeholder"];
  var E3_BOLUM = ["sekme-bugun", "sekme-sezon", "sekme-yaris", "sekme-profil", "sekme-grafik", "sekme-ozet", "sekme-sampiyonlar", "sekme-diger"];
  // E4 (TR/EN): statik içerik. Türkçe asıl icerik-*.js; İngilizce eşi icerik-*.en.js → window.ICERIK_EN[bolum][id] (her zaman yüklü, ağ isteği yok).
  // icerik(bolum, id): yalnız EN görünümde eş kayıt (yoksa null). metin(tr, en): {m, ozgun} — EN'de çeviri yoksa Türkçe asıl, ozgun=true.
  // ozgunHtml(html): Türkçe aslı lang='tr' + görünür "TR" etiketiyle sarar (uydurma/otomatik çeviri yok).
  function icerik(bolum, id) {
    if (dil() !== "en") { return null; }
    var b = window.ICERIK_EN && window.ICERIK_EN[bolum];
    if (!b) { return null; }
    return id == null ? b : (Object.prototype.hasOwnProperty.call(b, id) ? b[id] : null);
  }
  // E5: kaynaktan (Jolpica) gelen İngilizce ülke adı TR görünümde Türkçe; EN'de ve eşlemede yoksa aynen (uydurma yok)
  var ULKE_TR = { "Australia": "Avustralya", "Austria": "Avusturya", "Azerbaijan": "Azerbaycan", "Bahrain": "Bahreyn", "Belgium": "Belçika", "Brazil": "Brezilya",
    "Canada": "Kanada", "China": "Çin", "France": "Fransa", "Germany": "Almanya", "Hungary": "Macaristan", "Italy": "İtalya", "Japan": "Japonya",
    "Malaysia": "Malezya", "Mexico": "Meksika", "Monaco": "Monako", "Netherlands": "Hollanda", "Portugal": "Portekiz", "Qatar": "Katar", "Russia": "Rusya",
    "Saudi Arabia": "Suudi Arabistan", "Singapore": "Singapur", "Spain": "İspanya", "Sweden": "İsveç", "Switzerland": "İsviçre", "Turkey": "Türkiye",
    "UAE": "BAE", "United Arab Emirates": "BAE", "UK": "Birleşik Krallık", "United Kingdom": "Birleşik Krallık", "Great Britain": "Birleşik Krallık",
    "USA": "ABD", "United States": "ABD", "Argentina": "Arjantin", "South Africa": "Güney Afrika", "Korea": "Güney Kore", "India": "Hindistan", "Vietnam": "Vietnam" };
  function ulke(en) { if (!en) { return en; } return dil() === "en" ? en : (ULKE_TR[en] || en); }
  function metin(tr, en) {
    if (dil() !== "en" || tr == null || tr === "") { return { m: tr, ozgun: false }; }
    if (en != null && en !== "") { return { m: en, ozgun: false }; }
    return { m: tr, ozgun: true };
  }
  function ozgunHtml(html) {
    return "<span lang='tr' data-ozgun='1'>" + html + "</span><abbr class='ru-dil-tr' lang='en' title='Original Turkish text (no English version yet)'>TR</abbr>";
  }
  function statik(kok) {
    var en = dil() === "en";
    if (!kok) { E3_BOLUM.forEach(function (id) { langYaz(document.getElementById(id)); }); }   // çevrilen bölümler seçili dili taşır (CSS büyük harf kuralı)
    Array.prototype.forEach.call((kok || document).querySelectorAll("[data-en],[data-en-html],[data-en-aria-label],[data-en-title],[data-en-placeholder]"), function (e) {
      if (e.hasAttribute("data-en")) { if (!e.hasAttribute("data-tr")) { e.setAttribute("data-tr", e.textContent); } e.textContent = en ? e.getAttribute("data-en") : e.getAttribute("data-tr"); }
      if (e.hasAttribute("data-en-html")) { if (!e.hasAttribute("data-tr-html")) { e.setAttribute("data-tr-html", e.innerHTML); } e.innerHTML = en ? e.getAttribute("data-en-html") : e.getAttribute("data-tr-html"); }
      NITELIK.forEach(function (n) {
        var k = "data-en-" + n; if (!e.hasAttribute(k)) { return; }
        if (!e.hasAttribute("data-tr-" + n)) { e.setAttribute("data-tr-" + n, e.getAttribute(n) || ""); }
        e.setAttribute(n, en ? e.getAttribute(k) : e.getAttribute("data-tr-" + n));
      });
    });
  }
  document.addEventListener("ru-dil-degisti", function () { statik(); });
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", function () { statik(); }); } else { statik(); }
  window.RUDil = {
    dil: dil, t: t, sec: sec, tarih: tarih, saat: saat, L: L, locale: locale, v4: v4, saatHM: saatHM, langYaz: langYaz, cogul: cogul, statik: statik, ulke: ulke, icerik: icerik, metin: metin, ozgunHtml: ozgunHtml,
    sayi: function (deger, secenekler) { return new Intl.NumberFormat(locale(), secenekler).format(deger); },
    buyuk: function (metin) { return metin.toLocaleUpperCase(locale()); },
    diller: Object.keys(METIN), _metin: METIN
  };
})();
