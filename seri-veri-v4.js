/* v4 Aşama 5 — SERİLER veri katmanı (yalnız ?nav=v4 kullanır; v3 diger-seriler.js / diger-ui.js değişmez).
   Kapsam: Formula 2, Formula 3, Formula 4 (İtalya), F1 Academy. Formula E v4 kapsamında değil.

   Kaynak (otomatik, 0 TL): Wikipedia sezon sayfaları — Wikimedia REST API (anahtarsız, CORS açık).
     • /api/rest_v1/page/summary/<başlık> → son düzenleme zamanı ("son veri güncelleme")
     • /api/rest_v1/page/html/<başlık>    → puan tabloları, takvim, yarış sonuçları (tarayıcıda DOMParser ile okunur)
     Lisans: CC BY-SA 4.0 — arayüzde kaynak bağlantısı + lisans adı gösterilir. Resmî seri sitelerinin herkese açık
     API'si yok; kullanım koşulları otomatik toplamaya izin vermediği için kullanılmaz.
   Doğruluk: okunan tablo sağlamlık kontrolünden geçmezse (sıra, sayısal puan, azalan puan, en az 5 satır) kullanılmaz.
     Sırası: taze önbellek (6 saat) → Wikipedia → eski önbellek → elle doğrulanmış kayıt (yalnız F2/F3, diger-seriler.js) → yok.
   Eksik veri = null; veri uydurulmaz. */
(function () {
  "use strict";
  var WIKI = "https://en.wikipedia.org";
  var TTL = 6 * 3600 * 1000;           // önbellek ömrü
  var ZAMAN_ASIMI = 12000;             // tek istek için (ms)
  var LS_ON = "f1-seri-v4:";

  // Kısa bilgiler kendi Türkçe metnimizdir (genel, değişmeyen olgular). Sezon verisi her zaman kaynaktan okunur.
  // E4 (TR/EN): adEn / sinifEn / bilgiEn aynı metnin İngilizcesi (yalnız gösterim; KesfetV4 seçili dile göre okur).
  var SERILER = [
    { kod: "f2", ad: "Formula 2", kisa: "F2", sinif: "FIA · 2. basamak", sinifEn: "FIA · second tier",
      bilgiEn: "The rung directly below F1. Every team uses the same car (Dallara F2 2024) and races take place on F1 weekends. Each weekend has a Sprint and a Feature race.",
      bilgi: "F1'in hemen altındaki basamak. Bütün takımlar aynı aracı kullanır (Dallara F2 2024) ve yarışlar F1 hafta sonlarında koşulur. Her hafta sonu bir sprint ve bir ana yarış vardır.",
      baslik: function (y) { return y + "_Formula_2_Championship"; } },
    { kod: "f3", ad: "Formula 3", kisa: "F3", sinif: "FIA · 3. basamak", sinifEn: "FIA · third tier",
      bilgiEn: "One rung below F2. A spec car (Dallara F3 2025) is used; races take place on selected F1 weekends as a Sprint and a Feature race.",
      bilgi: "F2'nin bir altındaki basamak. Tek tip araç (Dallara F3 2025) kullanılır; yarışlar seçili F1 hafta sonlarında, sprint ve ana yarış olarak koşulur.",
      baslik: function (y) { return y + "_FIA_Formula_3_Championship"; } },
    { kod: "f4it", ad: "Formula 4 İtalya", adEn: "Italian F4", kisa: "F4", sinif: "FIA sertifikalı F4 · İtalya", sinifEn: "FIA-certified F4 · Italy",
      bilgiEn: "The longest-established of the FIA-certified F4 championships. It is run by ACI Sport and WSK Promotion; the car is a Tatuus chassis with an Abarth engine. Races are held at Italian circuits, with several races per round.",
      bilgi: "FIA sertifikalı F4 şampiyonalarının en köklüsü. ACI Sport ve WSK Promotion düzenler; araç Tatuus şasi ve Abarth motordur. Yarışlar İtalya pistlerinde, her ayakta birden fazla yarış olarak koşulur.",
      baslik: function (y) { return y + "_Italian_F4_Championship"; } },
    { kod: "f1a", ad: "F1 Academy", kisa: "F1A", sinif: "Kadın pilotlar · F4 seviyesi", sinifEn: "Female drivers · F4 level",
      bilgiEn: "An F4-level championship for female drivers, set up by Formula 1. A spec car (Tatuus F4-T421) is used and races take place on selected F1 weekends.",
      bilgi: "Formula 1'in kurduğu, kadın pilotlara yönelik F4 seviyesinde şampiyona. Tek tip araç (Tatuus F4-T421) kullanılır ve yarışlar seçili F1 hafta sonlarında koşulur.",
      baslik: function (y) { return y + "_F1_Academy_season"; } }
  ];

  var AY = { january: "Ocak", february: "Şubat", march: "Mart", april: "Nisan", may: "Mayıs", june: "Haziran", july: "Temmuz",
             august: "Ağustos", september: "Eylül", october: "Ekim", november: "Kasım", december: "Aralık" };

  function seri(kod) { for (var i = 0; i < SERILER.length; i++) { if (SERILER[i].kod === kod) { return SERILER[i]; } } return null; }
  function yil() {
    var y = null;
    try { var s = window.sezonVerisi && sezonVerisi.season; if (s) { y = parseInt(s, 10); } } catch (e) {}
    return y || new Date().getFullYear();
  }

  // ---------- tablo okuma (rowspan/colspan aware ızgara) ----------
  function metin(td) {
    if (!td) { return ""; }
    var c = td.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll("sup, .flagicon, style, .mw-ref, .reference, img"), function (x) { x.parentNode && x.parentNode.removeChild(x); });
    return (c.textContent || "").replace(/ /g, " ").replace(/[†‡*]/g, "").replace(/\s+/g, " ").trim();
  }
  function izgara(tablo) {
    var satirlar = [], dolu = [];
    var trs = [];
    Array.prototype.forEach.call(tablo.rows || [], function (tr) { if (tr.closest("table") === tablo) { trs.push(tr); } });
    trs.forEach(function (tr, r) {
      satirlar[r] = satirlar[r] || [];
      var col = 0;
      Array.prototype.forEach.call(tr.cells, function (td) {
        while (satirlar[r][col] !== undefined) { col++; }
        var rs = Math.max(1, parseInt(td.getAttribute("rowspan") || "1", 10) || 1);
        var cs = Math.max(1, parseInt(td.getAttribute("colspan") || "1", 10) || 1);
        for (var i = 0; i < rs; i++) {
          satirlar[r + i] = satirlar[r + i] || [];
          for (var j = 0; j < cs; j++) { satirlar[r + i][col + j] = { td: td, bas: td.tagName === "TH", ilk: i === 0 && j === 0 }; }
        }
        col += cs;
      });
    });
    return satirlar;
  }
  function baslikSatiri(g) {      // ilk satırda en az 3 başlık hücresi olan satır
    for (var r = 0; r < Math.min(g.length, 3); r++) {
      var row = g[r] || []; var th = row.filter(function (c) { return c && c.bas; }).length;
      if (th >= 3 && row.length >= 3) { return r; }
    }
    return -1;
  }
  function basliklar(g, r) { return (g[r] || []).map(function (c) { return c ? metin(c.td).toLowerCase() : ""; }); }
  function sutun(bas, re) { for (var i = 0; i < bas.length; i++) { if (re.test(bas[i])) { return i; } } return -1; }
  function sayi(t) { var m = /^-?\d+(?:[.,]\d+)?/.exec(String(t || "").replace(/\s/g, "")); return m ? parseFloat(m[0].replace(",", ".")) : null; }

  function puanTablosu(doc, tur) {          // tur: "pilot" | "takim"
    var ad = tur === "pilot" ? /^driver/ : /^(team|entrant)/;
    var tablolar = doc.querySelectorAll("table");
    for (var t = 0; t < tablolar.length; t++) {
      var g = izgara(tablolar[t]); var hr = baslikSatiri(g); if (hr < 0) { continue; }
      var bas = basliklar(g, hr);
      var cPos = sutun(bas, /^pos/), cAd = sutun(bas, ad), cPuan = -1;
      for (var i = bas.length - 1; i >= 0; i--) { if (/^(points|pts)/.test(bas[i])) { cPuan = i; break; } }
      if (cPos !== 0 || cAd < 0 || cPuan < 0) { continue; }
      var liste = [], gor = {};
      for (var r = hr + 1; r < g.length; r++) {
        var row = g[r] || []; if (!row[cPos] || !row[cAd] || !row[cPuan]) { continue; }
        var sira = sayi(metin(row[cPos].td)), isim = metin(row[cAd].td), puan = sayi(metin(row[cPuan].td));
        if (sira == null || !isim || puan == null || gor[isim]) { continue; }
        gor[isim] = 1; liste.push({ sira: sira, ad: isim, puan: puan });
      }
      if (gecerli(liste)) { return liste; }
    }
    return null;
  }
  function gecerli(l) {
    if (!l || l.length < 5) { return false; }
    for (var i = 1; i < l.length; i++) {
      if (l[i].sira < l[i - 1].sira) { return false; }
      if (l[i].puan > l[i - 1].puan) { return false; }
    }
    return l[0].sira === 1;
  }
  function trTarih(t) {
    return String(t || "").replace(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/gi, function (m) { return AY[m.toLowerCase()]; });
  }
  function takvim(doc) {            // { tur, pist, tarih, kazananlar:[{yaris, pilot, takim}] }
    var turlar = {}, sira = [];
    function tur(n) { if (!turlar[n]) { turlar[n] = { tur: n, pist: null, tarih: null, kazananlar: [] }; sira.push(n); } return turlar[n]; }
    var tablolar = doc.querySelectorAll("table");
    for (var t = 0; t < tablolar.length; t++) {
      var g = izgara(tablolar[t]); var hr = baslikSatiri(g); if (hr < 0) { continue; }
      var bas = basliklar(g, hr);
      var cTur = sutun(bas, /^(round|rnd)/), cPist = sutun(bas, /^(circuit|track|venue)/), cTarih = sutun(bas, /(^|\s)dates?$/),
          cPilot = sutun(bas, /^winning driver/), cTakim = sutun(bas, /^winning team/);
      if (cTur < 0 || cPist < 0) { continue; }
      if (cPilot < 0 && cTarih < 0) { continue; }
      if (/^pos/.test(bas[0])) { continue; }
      for (var r = hr + 1; r < g.length; r++) {
        var row = g[r] || []; if (!row[cTur]) { continue; }
        var n = sayi(metin(row[cTur].td)); if (n == null || n < 1 || n > 40) { continue; }
        var k = tur(n);
        if (row[cPist] && !k.pist) { k.pist = metin(row[cPist].td) || null; }
        if (cTarih >= 0 && row[cTarih] && !k.tarih) { k.tarih = trTarih(metin(row[cTarih].td)) || null; }
        if (cPilot >= 0 && row[cPilot]) {
          var p = metin(row[cPilot].td); if (/^(tba|tbd|—|-|)$/i.test(p)) { p = ""; }
          var etiket = "";
          if (cTur + 1 < row.length && row[cTur + 1] && row[cTur + 1].td !== row[cTur].td && cTur + 1 !== cPist) { etiket = metin(row[cTur + 1].td); }
          if (p) { k.kazananlar.push({ yaris: etiket || null, pilot: p, takim: cTakim >= 0 && row[cTakim] ? (metin(row[cTakim].td) || null) : null }); }
        }
      }
    }
    var l = sira.sort(function (a, b) { return a - b; }).map(function (n) { return turlar[n]; });
    return l.length ? l : null;
  }

  function oku(html, kod) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    var p = puanTablosu(doc, "pilot"); if (!p) { return null; }
    var tk = takvim(doc);
    var yapilan = tk ? tk.filter(function (x) { return x.kazananlar.length; }).length : null;
    return {
      kod: kod, pilotlar: p, takimlar: puanTablosu(doc, "takim"), takvim: tk,
      turYapilan: yapilan, turToplam: tk ? tk.length : null,
      bitti: tk ? (yapilan === tk.length && tk.length > 0) : null
    };
  }

  // ---------- ağ + önbellek ----------
  function getir(url, tur) {
    var ctl = window.AbortController ? new AbortController() : null;
    var z = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, ZAMAN_ASIMI) : null;
    return fetch(url, { signal: ctl ? ctl.signal : undefined, headers: { "Api-User-Agent": "F1-TAKIP (github.com/Ncg0659/F1-Takip)" } })
      .then(function (r) { if (z) { clearTimeout(z); } if (!r.ok) { throw new Error("HTTP " + r.status); } return tur === "json" ? r.json() : r.text(); },
            function (e) { if (z) { clearTimeout(z); } throw e; });
  }
  function lsOku(kod) { try { var v = JSON.parse(localStorage.getItem(LS_ON + kod) || "null"); return v && v.d && v.t ? v : null; } catch (e) { return null; } }
  function lsYaz(kod, d) { try { localStorage.setItem(LS_ON + kod, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} }

  function wiki(s, y) {
    var b = encodeURIComponent(s.baslik(y));
    return Promise.all([getir(WIKI + "/api/rest_v1/page/html/" + b, "text"), getir(WIKI + "/api/rest_v1/page/summary/" + b, "json").catch(function () { return null; })])
      .then(function (r) {
        var d = oku(r[0], s.kod); if (!d) { throw new Error("tablo okunamadı"); }
        d.sezon = y; d.duzenleme = r[1] && r[1].timestamp ? r[1].timestamp : null;
        d.sayfa = WIKI + "/wiki/" + s.baslik(y);
        d.kaynak = "wikipedia"; d.alindi = new Date().toISOString();
        return d;
      });
  }
  function elle(kod) {              // elle doğrulanmış kayıt (yalnız F2/F3; v3 ile ortak dosya)
    var L = window.DIGER_SERILER || [], x = null;
    L.forEach(function (k) { if (k.kod === kod) { x = k; } });
    if (!x || !x.pilotlar || !x.pilotlar.length) { return null; }
    return {
      kod: kod, kaynak: "elle", sezon: null, takvim: null, turYapilan: null, turToplam: null,
      bitti: /^\s*Sezon bitti/i.test(x.durum || "") ? true : (/^\s*Sezon sürüyor/i.test(x.durum || "") ? false : null),
      pilotlar: x.pilotlar.map(function (p) { return { sira: p[0], ad: p[1], takim: p[2] || null, puan: p[3] }; }),
      takimlar: (x.takimlar || []).length ? x.takimlar.map(function (p) { return { sira: p[0], ad: p[1], puan: p[2] }; }) : null,
      elleGuncelleme: x.guncelleme || null, elleKaynak: x.kaynak || null, elleEn: x.en || null
    };
  }

  // "Sezon sürüyor" yalnız kanıtla söylenir: takvimde henüz bitmemiş (bugün ya da ileri) bir tarih olmalı.
  // Yoksa (elle tutulan eski kayıt, bayat önbellek, okunamayan sonuç tablosu) durum bilinmiyor (null) sayılır; etiket gösterilmez.
  var AY_NO = { "Ocak": 0, "Şubat": 1, "Mart": 2, "Nisan": 3, "Mayıs": 4, "Haziran": 5, "Temmuz": 6, "Ağustos": 7, "Eylül": 8, "Ekim": 9, "Kasım": 10, "Aralık": 11 };
  function ileriTarihVar(d, simdi) {
    var re = /(\d{1,2})\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)/g;
    return (d.takvim || []).some(function (t) {
      var m, var_ = false; re.lastIndex = 0;
      while ((m = re.exec(t.tarih || ""))) { if (d.sezon && new Date(d.sezon, AY_NO[m[2]], +m[1], 23, 59, 59) >= simdi) { var_ = true; } }
      return var_;
    });
  }
  function durust(d) {
    if (d && d.bitti === false && !ileriTarihVar(d, new Date())) { d.bitti = null; }
    return d;
  }

  var bekleyen = {};
  function al(kod, zorla) {
    var s = seri(kod); if (!s) { return Promise.resolve(null); }
    var c = lsOku(kod);
    if (c && !zorla && Date.now() - c.t < TTL) { c.d.onbellek = true; return Promise.resolve(durust(c.d)); }
    if (bekleyen[kod]) { return bekleyen[kod]; }
    var y = yil();
    var p = wiki(s, y)
      .catch(function () { return wiki(s, y - 1); })            // yeni sezon sayfası henüz yoksa bir önceki sezon
      .then(function (d) { lsYaz(kod, d); return d; })
      .catch(function () {
        if (c) { c.d.onbellek = true; c.d.eski = true; return c.d; }
        return elle(kod);
      })
      .then(function (d) { delete bekleyen[kod]; return durust(d); });
    bekleyen[kod] = p;
    return p;
  }

  window.SeriV4 = { SERILER: SERILER, seri: seri, al: al, _oku: oku, _elle: elle, TTL: TTL };
})();
