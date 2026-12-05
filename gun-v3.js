/* UI v3 — Yarış Günü / LIVE RACE CONTROL sunum katmanı.
   YALNIZ sunum: durum, veri, fetch, zamanlayıcı YOK. index.html'deki mevcut 1 sn'lik gunSaatGuncelle çağrısından render() tetiklenir.
   Girdi: window.GunCtx() (index.html; mevcut durum çıktıları). Canlı tur sayacı / canlı sıralama verisi olmadığı için ÜRETİLMEZ. */
(function () {
  var V3 = window.V3, esc = V3.esc;
  // E2 (TR/EN): görünen metinler seçili dilde; durum anahtarları (anahtar/ton/faz) değişmez
  function L(tr, en) { return window.RUDil ? RUDil.L(tr, en) : tr; }
  var G = { aktif: "sonuc", feedAcik: false, podyum: [], sekImza: "", panelK: "" };
  var A7 = [["olay", ["OLAYLAR", "EVENTS"], "SeansOlaylari", "so"], ["tur", ["TURLAR", "LAPS"], "TurAnalizi", "ta"], ["gecis", ["GEÇİŞ", "OVERTAKES"], "Gecisler", "gc"], ["pit", ["PİT", "PIT STOPS"], "Pitler", "pt"], ["hava", ["HAVA", "WEATHER"], "SeansHava", "sh"]];
  var TERIM_KISA = { "kirmizi-bayrak": "Kırmızı bayrakta ne olur?", "vsc": "VSC nedir?", "safety-car": "Safety Car nedir?", "restart": "Restart nedir?", "start": "Start nedir?", "tur-farki": "Tur farkı nedir?" };
  var TERIM_KISA_EN = { "kirmizi-bayrak": "What happens under a red flag?", "vsc": "What is the VSC?", "safety-car": "What is the Safety Car?", "restart": "What is a restart?", "start": "What is the start?", "tur-farki": "What does being lapped mean?" };
  function $(id) { return document.getElementById(id); }

  // ---- CANONICAL STATE: hero rozeti + durum şeridi + kritik çip TEK kaynaktan ----
  // Kaynak (yeni durum mantığı YOK): GunCtx() = HaftaState.durum(Race) çıktısı (st.chip = çözülmüş SC/VSC) + gunFeedDurumu() (fst) + program (pg).
  // Hero rozeti (index.html gunDurumCiz) da bu fonksiyonu çağırır; geçmiş feed olayı ham taranmaz.
  // rozet: [css sınıfı, etiket, ipucu]
  var FEED = {
    POSTPONED: ["POSTPONED", "bekle", "Postponed", ["Yarış ertelendi", "Race postponed"], "start", "canli"],
    CANCELLED: ["CANCELLED", "kirmizi", "Cancelled", ["Yarış iptal edildi", "Race cancelled"], "start", "canli"],
    DELAYED: ["DELAYED", "bekle", "Delayed", ["Başlangıç gecikti", "Start delayed"], "start", "once"],
    RED_FLAG: ["RED_FLAG", "kirmizi", "Red flag", ["Yarış durduruldu", "Race suspended"], "kirmizi-bayrak", "canli"],
    SESSION_STOPPED: ["STOPPED", "bekle", "Stopped", ["Yarış durduruldu", "Race suspended"], "kirmizi-bayrak", "canli"],
    RESUMED: ["RESUMED", "live", "Resumed", ["YARIŞ YENİDEN BAŞLADI", "RACE RESUMED"], "restart", "canli"]
  };
  var RF = function () { return L("Race Feed'e göre", "According to Race Feed"); };
  function K(anahtar, ton, etiket, baslik, terim, faz, rozetSinif, ipucu) {
    return { anahtar: anahtar, ton: ton, baslik: baslik, terim: terim, faz: faz, etiket: etiket, rozet: [rozetSinif || ton, etiket, ipucu || ""] };
  }
  function kanonik(c) {
    if (!c || !c.yaris) { return null; }
    var chip = c.st && c.st.chip, f = c.fst && FEED[c.fst.durum];
    if (f && c.fst.restartAciklandi && (f[0] === "RED_FLAG" || f[0] === "STOPPED")) {      // yeniden başlama AÇIKLANDI ≠ RESUMED: yarış hâlâ durmuş
      return K(f[0], "bekle", L("YENİDEN BAŞLAMA AÇIKLANDI", "RESTART ANNOUNCED"), L("Yarış henüz yeniden başlamadı", "The race has not restarted yet"), f[4], f[5], "bekle", RF());
    }
    if (f && !(c.fst.durum === "RESUMED" && chip)) {      // RESUMED'dan SONRA yeni SC/VSC çıktıysa güncel olan chip'tir
      return K(f[0], f[1], f[2], L(f[3][0], f[3][1]), f[4], f[5], f[1] === "kirmizi" ? "kirmizi" : (f[1] === "live" ? "live" : (f[0] === "STOPPED" ? "sc" : "bekle")), RF());
    }
    if (c.fark > 0) {
      if (c.pg && c.pg.tip === "NEW_TIME_CONFIRMED") { return K("RESCHEDULED", "bekle", "Rescheduled", L("Başlangıç saati değişti", "Start time changed"), "start", "once", "bekle", L("Program değişikliği", "Schedule change")); }
      return c.fark < 12 * 3600 * 1000 ? K("RACE_DAY", "yaklasan", "Race day", L("Yarış başlamadı", "The race has not started"), "start", "once", "yakinda") : K("UPCOMING", "yaklasan", "Upcoming", L("Yarış başlamadı", "The race has not started"), "start", "once", "yakinda");
    }
    if (c.sonuc) { return K("COMPLETED", "bitti", "Finished", L("Yarış tamamlandı", "Race finished"), "tur-farki", "bitti", "bitti"); }
    if (-c.fark < 3 * 3600 * 1000) {
      if (chip === "VSC") { return K("VSC", "bekle", "VSC", L("VSC devrede", "Virtual Safety Car deployed"), "vsc", "canli", "sc", RF()); }
      if (chip === "SAFETY CAR") { return K("SAFETY_CAR", "bekle", "Safety car", L("Safety Car devrede", "Safety Car deployed"), "safety-car", "canli", "sc", RF()); }
      return (c.st && c.st.kaynak === "feed" && c.st.durum === "LIVE") ? K("LIVE", "live", "Live", L("Yarış devam ediyor", "Race in progress"), "safety-car", "canli", "live") : K("LIVE", "bekle", L("LIVE TAHMİNİ", "LIVE (ESTIMATED)"), L("Yarış devam ediyor olmalı", "The race should be under way"), "safety-car", "canli", "bekle", L("Saat tahmini", "Estimated from the schedule"));
    }
    return K("PENDING", "bekle", "Results pending", L("Sonuçlar bekleniyor", "Waiting for results"), "tur-farki", "bitti", "bekle");
  }
  var ALT = { RED_FLAG: ["Yeniden başlama bekleniyor", "Waiting for the restart"], STOPPED: ["Yeniden başlama bekleniyor", "Waiting for the restart"] }, ALT_ACIK = ["Yeniden başlama açıklandı · yarış henüz yeniden başlamadı", "Restart announced · the race has not restarted yet"];
  var DURUM_ALT = { LIVE: 1, SAFETY_CAR: 1, VSC: 1, RESUMED: 1, RACE_DAY: 1, UPCOMING: 1, PENDING: 1, RESCHEDULED: 1, DELAYED: 1 };
  function kisa(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }

  // tek durum bloğu: kod (hero rozetiyle AYNI etiket) + başlık + (gerekirse) tek alt satır; kritik bağlam kartları (#gun-baglam) aynı bloğun içinde
  function serit(c, d) {
    var kap = $("gun-v3-serit"), blok = $("gun-v3-durum"); if (!kap || !blok) { return; }
    var bg = $("gun-baglam"), bgVar = !!(bg && bg.children.length), sayac = $("gun-sayac"), satir = "";
    if (ALT[d.anahtar]) { var a = c && c.fst && c.fst.restartAciklandi ? ALT_ACIK : ALT[d.anahtar]; satir = bgVar ? "" : L(a[0], a[1]); }
    else if (DURUM_ALT[d.anahtar]) { satir = (d.anahtar === "DELAYED" && bgVar) ? "" : kisa(sayac && sayac.textContent, 110); }
    var anahtar = d.anahtar + "|" + d.ton + "|" + d.etiket + "|" + d.baslik;
    if (kap.dataset.k !== anahtar) {
      kap.dataset.k = anahtar;
      kap.innerHTML = "<span class='g3-kod'>" + esc(window.RUDil ? RUDil.buyuk(d.etiket) : d.etiket.toUpperCase()) + "</span><b class='g3-baslik'>" + esc(d.baslik) + "</b><span class='g3-satir'></span>";
    }
    blok.setAttribute("data-k", d.anahtar); blok.setAttribute("data-ton", d.ton);
    var s = kap.querySelector(".g3-satir");
    if (s && s.textContent !== satir) { s.textContent = satir; }
  }

  // ---- özet çipleri: YALNIZ gerçek/yüklenmiş veri ----
  function modDurum(mod, h, s) {
    var m = window[mod], id = h.sezon + "-" + h.tur + "-" + s.anahtar, d = m && m._durum && m._durum[id];
    return d && d.durum === "ok" ? d : null;
  }
  function cipler(c, d) {
    var out = [];
    if (c.sonuc) { G.podyum.slice(0, 3).forEach(function (r) { out.push(V3.cip("P" + r.sira, r.kod, "p")); }); }
    if (d.anahtar === "VSC" || d.anahtar === "SAFETY_CAR") { out.push(V3.cip(d.anahtar === "VSC" ? "VSC" : "SAFETY CAR", "", "durum")); }
    if (c.r) {
      var h = c.r.h, s = c.r.s;
      var o = modDurum("SeansOlaylari", h, s);
      if (o && o.veri && o.veri.ozet && o.veri.ozet.kritik > 0) { out.push(V3.cip(o.veri.ozet.kritik, L("KRİTİK OLAY", o.veri.ozet.kritik === 1 ? "KEY EVENT" : "KEY EVENTS"))); }
      var g = modDurum("Gecisler", h, s);
      if (g && g.veri && g.veri.ozet && g.veri.ozet.toplam > 0) { out.push(V3.cip(g.veri.ozet.toplam, L("GEÇİŞ KAYDI", g.veri.ozet.toplam === 1 ? "OVERTAKE" : "OVERTAKES"))); }
      var p = modDurum("Pitler", h, s);
      if (p && p.veri && p.veri.ozet && p.veri.ozet.toplam > 0) { out.push(V3.cip(p.veri.ozet.toplam, L("PİT", p.veri.ozet.toplam === 1 ? "PIT STOP" : "PIT STOPS"))); }
    }
    var hv = $("gun-hava");
    if (!c.sonuc && hv && hv.dataset.sicak) { out.push(V3.cip(hv.dataset.sicak + "°C", L("HAVA", "WEATHER"))); }
    return out;
  }
  function cipYaz(c, d) {
    var kap = $("gun-v3-cipler"); if (!kap) { return; }
    var h = V3.cipSerit(cipler(c, d), L("Yarış özeti", "Race summary"));
    var imza = h;
    if (kap.dataset.imza !== imza) { kap.dataset.imza = imza; kap.innerHTML = h; }
  }

  // ---- pist silüeti (mevcut GeoJSON'dan üretilmiş PistSiluetleri; yeni veri yok) ----
  function pist(c) {
    var kap = $("gun-v3-pist"); if (!kap || kap.dataset.id || !c.r) { return; }
    var id = c.r.h.pistId, PS = window.PistSiluetleri;
    kap.dataset.id = id || "-";
    if (!PS || !PS.YOL || !PS.YOL[id]) { kap.hidden = true; return; }
    kap.innerHTML = "<svg class='g3-svg' viewBox='0 0 300 200' role='img' aria-label='" + esc(L("Pist silueti (dekoratif çizim)", "Circuit outline (decorative drawing)")) + "' preserveAspectRatio='xMidYMid meet'><path class='g3-hat-alt' d='" + PS.YOL[id] + "'/><path class='g3-hat' d='" + PS.YOL[id] + "'/></svg>";
  }

  // ---- ayrıntı sekmeleri (tek seçili); A7 modülleri aynen, lazy-load modülün kendi düğmesiyle ----
  function a7Liste(c) {
    var out = [];
    if (!c.sonuc || !c.r) { return out; }
    A7.forEach(function (m) {
      var mod = window[m[2]]; if (!mod) { return; }
      var x = ""; try { x = mod.html(c.r.h, c.r.s, "tamamlandi", c.st); } catch (e) { x = ""; }
      if (x) { out.push({ k: m[0], ad: L(m[1][0], m[1][1]), on: m[3], html: x }); }
    });
    return out;
  }
  function panelGoster() {
    var sp = $("gun-sonuc-panel"), ap = $("gun-a7-panel"); if (!sp || !ap) { return; }
    var sonuc = G.aktif === "sonuc";
    sp.hidden = !sonuc; ap.hidden = sonuc;
    if (sonuc) { ap.innerHTML = ""; G.panelK = ""; }
  }
  function sekmeler(c) {
    var bar = $("gun-v3-sek"); if (!bar) { return; }
    var liste = a7Liste(c), imza = liste.map(function (x) { return x.k; }).join(",") + "|" + G.aktif;
    if (!liste.length) {
      if (bar.innerHTML) { bar.innerHTML = ""; }
      if (G.aktif !== "sonuc") { G.aktif = "sonuc"; }
      panelGoster(); G.sekImza = ""; return;
    }
    if (!liste.some(function (x) { return x.k === G.aktif; }) && G.aktif !== "sonuc") { G.aktif = "sonuc"; }
    var yeni = liste.map(function (x) { return x.k; }).join(",") + "|" + G.aktif;
    if (G.sekImza !== yeni) {
      G.sekImza = yeni;
      bar.innerHTML = V3.sekmeler([{ k: "sonuc", ad: L("SONUÇ", "RESULT") }].concat(liste), G.aktif, "gsek", L("Yarış ayrıntıları", "Race details"));
    }
    panelGoster();
    if (G.aktif !== "sonuc" && G.panelK !== G.aktif) {      // modül kutusu yalnız sekme değişince kurulur (modülün kendi durumu ezilmez)
      var m = liste.filter(function (x) { return x.k === G.aktif; })[0], ap = $("gun-a7-panel");
      if (m && ap) {
        ap.innerHTML = m.html; G.panelK = G.aktif;
        var b = ap.querySelector("[data-" + m.on + "-act='ac']");
        if (b && b.getAttribute("aria-expanded") === "false") { b.click(); }
      }
    }
  }

  // ---- İzlerken öğren: duruma göre TEK mini kart (mevcut sözlükten) ----
  var KART_DURUM = { SAFETY_CAR: 1, VSC: 1, RED_FLAG: 1, STOPPED: 1, RESUMED: 1 };
  function ogren(c, d) {
    var kap = $("gun-ogren"); if (!kap) { return; }
    var S = window.ICERIK && window.ICERIK.sozluk && window.ICERIK.sozluk.terimler, t = S && S[d.terim];
    var anahtar = t && KART_DURUM[d.anahtar] ? d.terim + "|" + (window.RUDil ? RUDil.dil() : "tr") : "";        // yalnız anlamlı bağlam: SC / VSC / kırmızı bayrak / restart. LIVE, UPCOMING, COMPLETED… → kart yok
    if (!anahtar) { t = null; }
    if (kap.dataset.k === anahtar) { return; }
    kap.dataset.k = anahtar;
    if (!t) { kap.innerHTML = ""; kap.hidden = true; return; }
    kap.hidden = false;
    // sözlük açıklaması (t.kisa) Keşfet aşamasında çevrilecek: şimdilik Türkçe kaynak metin, lang='tr'
    kap.innerHTML = "<b class='g3-ogr-b'>" + L("İZLERKEN ÖĞREN", "LEARN WHILE YOU WATCH") + "</b><div class='g3-ogr-g'><div><strong>" + esc(L(TERIM_KISA[d.terim] || (t.ad + " nedir?"), TERIM_KISA_EN[d.terim] || "What does this mean?")) + "</strong><p" + (window.RUDil && RUDil.dil() === "en" ? " lang='tr' data-ozgun='1'" : "") + ">" + esc(t.kisa || "") + "</p></div>" +
      "<button type='button' class='g3-mini' data-gun-terim='" + esc(d.terim) + "'>" + L("DETAY", "DETAILS") + "</button></div>";
  }

  function render() {
    var c = window.GunCtx && window.GunCtx(); if (!c || !c.yaris) { return; }
    var d = kanonik(c);
    pist(c); serit(c, d); cipYaz(c, d); sekmeler(c); ogren(c, d);
    var kok = $("sekme-gun"); if (kok) { kok.setAttribute("data-g3-faz", d.faz); kok.setAttribute("data-g3-ton", d.ton); }
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-act='gsek']");
    if (t && $("sekme-gun") && $("sekme-gun").contains(t)) {
      var k = t.getAttribute("data-v"); if (k === G.aktif) { return; }
      G.aktif = k; G.sekImza = ""; G.panelK = ""; render(); return;
    }
    var f = e.target.closest && e.target.closest("[data-gun-feed]");
    if (f) { G.feedAcik = !G.feedAcik; if (typeof window.gunNotlariYenile === "function") { window.gunNotlariYenile(); } return; }
    var o = e.target.closest && e.target.closest("[data-gun-terim]");
    if (o && window.Ogren) { window.Ogren.ac(o.getAttribute("data-gun-terim")); }
  });

  // Race Feed satırlarını race-control düzenine çevirir (yalnız DOM yeniden düzeni; ortak olaySatiri'na dokunulmaz): sabit zaman sütunu
  function satirlar(kok) {
    if (!kok) { return; }
    kok.querySelectorAll(".tl-oge").forEach(function (r) {
      if (r.querySelector(":scope > .g3-t")) { return; }
      var t = r.querySelector(".tl-saat"); if (!t) { return; }
      var e = document.createElement("div"); e.className = "g3-t"; e.textContent = t.textContent;
      var n = r.querySelector(".tl-nokta"); if (n) { n.remove(); }
      t.remove(); r.insertBefore(e, r.firstChild);
    });
  }

  // E2: dil değişince önbellek imzaları sıfırlanır; çizim mevcut GunCtx'ten (yeni istek yok)
  document.addEventListener("ru-dil-degisti", function () {
    var s = $("gun-v3-serit"), o = $("gun-ogren"), p = $("gun-v3-pist");
    if (s) { s.dataset.k = ""; } if (o) { o.dataset.k = "x"; } G.sekImza = ""; G.panelK = "";
    if (p && p.dataset.id) { var sv = p.querySelector("svg"); if (sv) { sv.setAttribute("aria-label", L("Pist silueti (dekoratif çizim)", "Circuit outline (decorative drawing)")); } }
    try { render(); } catch (e) { /* görünüm sonraki saniyede */ }
  });

  window.GunV3 = {
    satirlar: satirlar,
    render: render, kanonik: kanonik, _durum: G,
    sonucAyarla: function (liste) {      // yalnız mevcut Jolpica sonucundan P1–P3
      G.podyum = (liste || []).slice(0, 3).map(function (r) { return { sira: r.position, kod: r.Driver && (r.Driver.code || r.Driver.familyName) }; }).filter(function (r) { return r.kod && /^\d+$/.test(String(r.sira)); });
    },
    feedAcik: function () { return G.feedAcik; }
  };
})();
