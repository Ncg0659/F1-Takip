/* A2.2 — "İzlerken öğren" arayüzü: ⓘ ipuçları, "Bu ne demek?" sözlüğü, lastik rehberi, açıklama modu.
   İçerik: icerik-sozluk.js ve icerik-lastik.js (yalnızca veri). Bu dosya içerik bilmez; terim eklemek buraya dokunmayı gerektirmez.
   Dokunmaz: Yarış Haftası, Sprint (taranmaz), OpenF1, Race Feed, Jolpica, mevcut render fonksiyonları. Hiçbir ağ çağrısı yapmaz.
   Açıklama modu (f1-ogren-v1-mod; varsayılan "sadece"): "acik" = ⓘ + "Ne oldu?" yorumları · "sadece" = yalnızca ⓘ · "kapali" = ⓘ ve yorum gizli (sözlük düğmesi kalır).
   Mod, <html data-a2-ogren="..."> özniteliği ve CSS ile uygulanır; yorum motoru koduna dokunulmaz.
   Eksik içerik/dosya durumunda sessizce çalışır (düz metin). */
(function () {
  var C = window.ICERIK || {};
  var SZ = C.sozluk || { terimler: {}, kategoriler: [], baslikEsler: {}, yorumEsler: [] };
  var LS = C.lastik || null;
  var ANAHTAR_MOD = "f1-ogren-v1-mod", ANAHTAR_GORULEN = "f1-ogren-v1-gorulen";
  var MODLAR = [["acik", "Açık", "On"], ["sadece", "Sadece ⓘ", "ⓘ only"], ["kapali", "Kapalı", "Off"]];
  var TARANAN = ["sekme-yaris", "sekme-gun", "sekme-sezon", "sekme-profil"]; // Yarış Haftası ve Sprint BİLİNÇLİ olarak taranmaz (A1 sürekli yeniden çizer)
  var LASTIK_TERIMLERI = { "lastik-bilesikleri": 1, "ara-lastik": 1, "yagmur-lastigi": 1, "stint": 1, "pit-stop": 1, "lastik-asinmasi": 1, "durus-sayisi": 1, "isinma": 1 };
  var gorulen = null, yigin = [], acanEl = null, dlg = null, planli = false;

  function esc(x) { return window.F1UI && F1UI.esc ? F1UI.esc(x) : String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function terim(k) { return Object.prototype.hasOwnProperty.call(SZ.terimler, k) ? SZ.terimler[k] : null; }
  function tl(s) { return String(s).toLocaleLowerCase("tr-TR"); }
  // E4 (TR/EN): arayüz metni seçili dilde; sözlük ve lastik rehberi içeriği EN'de icerik-sozluk.en.js / icerik-lastik.en.js eşinden,
  // eşte olmayan alan Türkçe aslıyla ve "TR" etiketiyle (RUDil.ozgunHtml). İçerik verisi ve sistem değişmez.
  function EN() { return !!(window.RUDil && RUDil.dil() === "en"); }
  function L(tr, en) { return EN() ? en : tr; }
  function enKayit(k) { var e = EN() && window.RUDil.icerik ? RUDil.icerik("sozluk") : null; return (e && e.terimler && e.terimler[k]) || {}; }
  function alan(t, k, a) {                                  // {m, ozgun} ya da null
    if (!t || !t[a]) { return null; }
    return window.RUDil && RUDil.metin ? RUDil.metin(t[a], enKayit(k)[a]) : { m: t[a], ozgun: false };
  }
  function alanHtml(x) { if (!x) { return ""; } var h = isle(x.m); return x.ozgun ? RUDil.ozgunHtml(h) : h; }
  function katAd(kt) { var e = EN() && window.RUDil.icerik ? RUDil.icerik("sozluk") : null; return (e && e.kategoriler && e.kategoriler[kt[0]]) || kt[1]; }
  function terimAd(k) {                                     // görünen terim adı (düz metin)
    var t = terim(k); if (!t) { return k; }
    if (!EN()) { return t.ad; }
    var e = enKayit(k).ad; if (e) { return e; }
    var a = AD_EN[k]; if (a) { a = a.replace(/^(the|a|an) /, ""); return a.charAt(0).toUpperCase() + a.slice(1); }
    return t.ad;
  }

  // ---- depolama (hepsi try/catch) ----
  function modOku() { try { var m = localStorage.getItem(ANAHTAR_MOD); return MODLAR.some(function (x) { return x[0] === m; }) ? m : "sadece"; } catch (e) { return "sadece"; } }
  function modYaz(m) {
    try { localStorage.setItem(ANAHTAR_MOD, m); } catch (e) { /* önemsiz */ }
    modUygula(m);
  }
  function modUygula(m) {
    document.documentElement.setAttribute("data-a2-ogren", m);
    var e = document.getElementById("a2-mod-dugme"); if (e) { e.textContent = L("Açıklama: ", "Explanations: ") + modAd(m); }
    document.querySelectorAll(".a2-mod-sec").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mod") === m)); b.className = "a2-mod-sec" + (b.getAttribute("data-mod") === m ? " aktif" : ""); });
  }
  function modAd(m) { var x = MODLAR.filter(function (y) { return y[0] === m; })[0]; return x ? (EN() ? x[2] : x[1]) : m; }
  function gorulenOku() {
    if (gorulen) { return gorulen; }
    try { var a = JSON.parse(localStorage.getItem(ANAHTAR_GORULEN)); gorulen = Array.isArray(a) ? a : []; } catch (e) { gorulen = []; }
    return gorulen;
  }
  function gorulduYaz(k) {
    var g = gorulenOku(); if (g.indexOf(k) >= 0) { return; }
    g.push(k); try { localStorage.setItem(ANAHTAR_GORULEN, JSON.stringify(g)); } catch (e) { /* önemsiz */ }
    document.querySelectorAll(".a2-i[data-terim='" + k + "']").forEach(function (el) { el.classList.add("a2-gorulen"); });
  }

  // ---- metin işleme: yalnızca [[terim]] ve **kalın**; her şey önce kaçışlanır ----
  function isle(metin) {
    return esc(metin).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\[\[([a-z0-9-]+)\]\]/g, function (_, k) {
      var t = terim(k);
      return t ? "<button type='button' class='a2-baglanti' data-terim='" + k + "'>" + esc(adGoster(k, t)) + "</button>" : esc(k);
    });
  }

  // ---- ⓘ ----
  // E2 (TR/EN): düğme etiketi seçili dilde. E4: açılan kartın içeriği de seçili dilde (icerik-sozluk.en.js).
  var AD_EN = { "fp": "free practice", "sprint": "the Sprint", "sq": "Sprint Qualifying", "siralama": "qualifying", "q123": "Q1 / Q2 / Q3", "pole": "pole position",
    "grid": "the grid", "grid-cezasi": "a grid penalty", "pit-cikisi": "a pit-lane start", "parc-ferme": "parc fermé", "formasyon-turu": "the formation lap",
    "start": "the start", "safety-car": "the Safety Car", "vsc": "the Virtual Safety Car", "kirmizi-bayrak": "a red flag", "tur-farki": "being lapped",
    "podyum": "the podium", "en-hizli-tur": "the fastest lap", "dnf": "a DNF", "dns-dsq": "DNS / DSQ", "degisim": "position change", "gap": "the gap",
    "pozisyon-kazanma": "gaining places", "gecis": "an overtake", "ceza-saniyesi": "a time penalty", "pist-limiti": "track limits", "pit-stop": "a pit stop",
    "stint": "a stint", "undercut": "the undercut", "overcut": "the overcut", "durus-sayisi": "one-stop / two-stop", "lastik-asinmasi": "tyre wear",
    "yakit-yuku": "fuel load", "lastik-bilesikleri": "Soft / Medium / Hard", "ara-lastik": "the intermediate tyre", "yagmur-lastigi": "the wet tyre",
    "isinma": "tyre warm-up", "puan-sistemi": "the points system", "sprint-puani": "Sprint points", "takimlar-sampiyonasi": "the Constructors' Championship",
    "sampiyonluk-matematigi": "title maths", "cekim": "the slipstream", "pist-turu": "a circuit type",
    "puan-dogrulama": "calculated vs official points", "ortalama-start": "average start", "ortalama-bitis": "average finish", "form": "form",
    "net-pozisyon": "net positions", "pole-donusumu": "pole conversion", "sprint-katkisi": "sprint contribution" };
  // metin içi terim bağlantısında görünen ad (EN): "the podium" → "Podium"
  function adGoster(k) { return terimAd(k); }
  function etiket(k) {
    var t = terim(k); if (!t) { return ""; }
    var R = window.RUDil;
    return R && R.dil() === "en" ? "What is " + (AD_EN[k] || terimAd(k)) + "?" : t.ad + " nedir?";
  }
  document.addEventListener("ru-dil-degisti", function () {
    document.querySelectorAll(".a2-i[data-terim]").forEach(function (b) { var e = etiket(b.getAttribute("data-terim")); if (e) { b.setAttribute("aria-label", e); b.title = e; } });
    try {
      modUygula(modOku()); ustBarYaz();
      ["[data-lastik-rehberi]", "[data-lastik-yagmur]"].forEach(function (s) { var el = document.querySelector(s); if (el) { el.innerHTML = ""; } });
      lastikSatirlari();
      if (dlg && dlg.open && yigin.length) {               // açık pencere aynı görünümle, seçili dilde yeniden çizilir
        var v = yigin[yigin.length - 1], uz = dlg.querySelector(".a2-uzun"), acik = uz && !uz.hidden;
        goster(v, true);
        if (acik) { var b = dlg.querySelector(".a2-daha"); if (b) { b.click(); } }
      }
    } catch (e) { /* sessiz */ }
  });
  function ikonHtml(k) {
    var t = terim(k); if (!t) { return null; }
    var b = document.createElement("button");
    b.type = "button"; b.className = "a2-i" + (gorulenOku().indexOf(k) >= 0 ? " a2-gorulen" : "");
    b.setAttribute("data-terim", k); b.setAttribute("aria-haspopup", "dialog");
    b.setAttribute("aria-label", etiket(k)); b.title = etiket(k);
    return b;
  }
  function ekle(hedef, k) {
    if (!hedef || hedef.querySelector(":scope > .a2-i[data-terim='" + k + "']")) { return; }
    var b = ikonHtml(k); if (b) { hedef.appendChild(b); }
  }

  function tara(kok) {
    if (!kok) { return; }
    var thler = kok.querySelectorAll("th");
    for (var i = 0; i < thler.length; i++) {
      var th = thler[i], anahtar = th.getAttribute("data-a2k");
      if (anahtar === null) {
        var m = SZ.baslikEsler[th.textContent.trim()];
        anahtar = m && terim(m) ? m : "";
        th.setAttribute("data-a2k", anahtar);
      }
      if (anahtar) { ekle(th, anahtar); }
    }
  }

  function kartEtiketleri() {
    var kok = document.getElementById("a2-takvim"); if (!kok) { return; }
    var harita = { "PODYUM": "podyum", "POLE": "pole", "SPRINT KAZANANI": "sprint" };
    kok.querySelectorAll(".st-et").forEach(function (el) {
      var t = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.nodeValue; }).join("").trim();
      var k = harita[t];
      if (k && terim(k)) { ekle(el, k); }
    });
  }

  function yorumIsaretle() {
    document.querySelectorAll(".ym-liste").forEach(function (kutu) {
      var yapildi = {};
      kutu.querySelectorAll(".a2-i").forEach(function (e) { yapildi[e.getAttribute("data-terim")] = true; });
      SZ.yorumEsler.forEach(function (es) {
        var kalip = es[0], k = es[1];
        if (yapildi[k] || !terim(k)) { return; }
        var yurut = document.createTreeWalker(kutu, NodeFilter.SHOW_TEXT, null), dugum;
        while ((dugum = yurut.nextNode())) {
          var i = tl(dugum.nodeValue).indexOf(kalip);
          if (i < 0) { continue; }
          var son = dugum.splitText(i + kalip.length);   // kalıp sonuna kadar kesilir
          var b = ikonHtml(k); if (b) { son.parentNode.insertBefore(b, son); yapildi[k] = true; }
          break;
        }
      });
    });
  }

  function lastikSatirlari() {
    var sat = document.querySelector("[data-lastik-rehberi]");
    if (sat && !sat.firstChild) { sat.className = "a2-lastik-satir"; sat.innerHTML = "<button type='button' class='a2-baglanti a2-lastik' data-lastik=''>" + (window.F1UI ? F1UI.ikon("tyre", 14) : "") + esc(L("Lastik rehberi", "Tyre guide")) + "</button>"; }
    var yag = document.querySelector("[data-lastik-yagmur]");
    if (yag) {
      if (!yag.firstChild) { yag.className = "a2-lastik-satir"; yag.innerHTML = "<button type='button' class='a2-baglanti a2-lastik' data-lastik='islak'>" + (window.F1UI ? F1UI.ikon("rain", 14) : "") + esc(L("Yağmur riskinde hangi lastik?", "Which tyre if it rains?")) + "</button>"; }
      yag.hidden = !document.querySelector("#yk-durumlar .dr.yagmur");   // mevcut RAIN RISK rozeti görünürken (yalnızca okunur)
    }
  }

  function taraHepsi() {
    planli = false;
    try {
      TARANAN.forEach(function (id) { tara(document.getElementById(id)); });
      kartEtiketleri(); yorumIsaretle(); lastikSatirlari();
    } catch (e) { /* sessiz: ekran etkilenmez */ }
  }
  function planla() { if (!planli) { planli = true; Promise.resolve().then(taraHepsi); } }

  // ---- açılır pencere (tek <dialog>; terim / sözlük / lastik görünümleri) ----
  function pencere() {
    if (dlg) { return dlg; }
    dlg = document.createElement("dialog");
    dlg.id = "a2-dlg"; dlg.className = "a2-dlg"; dlg.setAttribute("aria-labelledby", "a2-dlg-baslik");
    dlg.innerHTML = "<div class='a2-dlg-ust'><button type='button' class='a2-geri' hidden></button><h2 id='a2-dlg-baslik'></h2><button type='button' class='a2-kapat'>✕</button></div><div class='a2-dlg-govde' tabindex='-1'></div>";
    document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) { kapat(); return; }
      var b = e.target.closest ? e.target.closest("button") : null; if (!b) { return; }
      if (b.classList.contains("a2-kapat")) { kapat(); }
      else if (b.classList.contains("a2-geri")) { geri(); }
      else if (b.hasAttribute("data-terim")) { goster({ t: "terim", k: b.getAttribute("data-terim") }); }
      else if (b.hasAttribute("data-mod")) { modYaz(b.getAttribute("data-mod")); }
      else if (b.hasAttribute("data-lastik")) { goster({ t: "lastik", k: b.getAttribute("data-lastik") }); }
      else if (b.classList.contains("a2-daha")) { var u = dlg.querySelector(".a2-uzun"); if (u) { u.hidden = !u.hidden; b.textContent = u.hidden ? L("Daha fazla", "More") : L("Daha az", "Less"); b.setAttribute("aria-expanded", String(!u.hidden)); } }
      else if (b.hasAttribute("data-sozluk")) { goster({ t: "sozluk" }); }
    });
    dlg.addEventListener("close", function () { yigin = []; if (acanEl && document.contains(acanEl)) { try { acanEl.focus(); } catch (e) { /* önemsiz */ } } acanEl = null; });
    return dlg;
  }

  function terimGorunum(k) {
    var t = terim(k);
    if (!t) { return { baslik: L("Terim bulunamadı", "Term not found"), html: "<p>" + esc(L("Bu terim sözlükte yok.", "This term is not in the glossary.")) + "</p>" }; }
    gorulduYaz(k);
    var kat = katAd(SZ.kategoriler.filter(function (x) { return x[0] === t.kat; })[0] || [0, ""]);
    var h = "<p class='a2-kisa'>" + alanHtml(alan(t, k, "kisa")) + "</p>";
    if (t.neden) { h += "<p class='a2-neden'><b>" + esc(L("Neden önemli?", "Why it matters")) + "</b> " + alanHtml(alan(t, k, "neden")) + "</p>"; }
    if (t.uzun) { h += "<button type='button' class='a2-daha' aria-expanded='false'>" + esc(L("Daha fazla", "More")) + "</button><p class='a2-uzun' hidden>" + alanHtml(alan(t, k, "uzun")) + "</p>"; }
    if (LASTIK_TERIMLERI[k] && LS) { h += "<p><button type='button' class='a2-baglanti a2-lastik' data-lastik=''>" + esc(L("Lastik rehberini aç", "Open the tyre guide")) + "</button></p>"; }
    if (t.iliskili && t.iliskili.length) {
      var chips = t.iliskili.filter(terim).map(function (r) { return "<button type='button' class='a2-chip' data-terim='" + r + "'>" + esc(terimAd(r)) + "</button>"; }).join("");
      if (chips) { h += "<div class='a2-iliskili'><span class='a2-et'>" + esc(L("İlişkili terimler", "Related terms")) + "</span><div>" + chips + "</div></div>"; }
    }
    var meta = [esc(kat)];
    if (!EN() && t.en && String(t.en).toLowerCase() !== String(t.ad).toLowerCase()) { meta.unshift("<span class='a2-en' lang='en'>" + esc(t.en) + "</span>"); }
    if (t.donem) { meta.push("<span class='a2-donem'>" + esc(L(t.donem + " sezonu", t.donem + " season")) + "</span>"); }
    if (t.kaynak) {
      var ka = ""; try { ka = new URL(t.kaynak).hostname.replace(/^www\./, ""); } catch (e) { ka = L("kaynak", "source"); }
      meta.push(esc(L("Kaynak: ", "Source: ")) + "<a href='" + esc(t.kaynak) + "' target='_blank' rel='noopener noreferrer'>" + esc(ka) + "</a>" + (t.dogrulama === "ikincil" ? esc(L(" (ikincil kaynak)", " (secondary source)")) : ""));
    }
    h += "<p class='a2-meta'>" + meta.join(" · ") + "</p>";
    var ad = alan(t, k, "ad");
    return { baslik: EN() ? terimAd(k) : t.ad, html: h, baslikOzgun: !!(EN() && ad && ad.ozgun && !AD_EN[k]) };
  }

  function sozlukGorunum(sorgu) {
    var q = tl(sorgu || "");
    var modlar = MODLAR.map(function (m) { return "<button type='button' class='a2-mod-sec' data-mod='" + m[0] + "' aria-pressed='false'>" + esc(EN() ? m[2] : m[1]) + "</button>"; }).join("");
    var h = "<div class='a2-mod'><span class='a2-et'>" + esc(L("Açıklama modu", "Explanation mode")) + "</span><div role='group' aria-label='" + esc(L("Açıklama modu", "Explanation mode")) + "'>" + modlar + "</div>" +
            "<p class='a2-mod-not'>" + L("<b>Açık:</b> ⓘ işaretleri ve “Ne oldu?” yorumları. <b>Sadece ⓘ:</b> yalnızca ⓘ işaretleri. <b>Kapalı:</b> hiçbiri; bu düğme yine de çalışır.",
              "<b>On:</b> ⓘ markers and “What happened?” notes. <b>ⓘ only:</b> just the ⓘ markers. <b>Off:</b> none; this button still works.") + "</p></div>" +
            "<input type='search' class='a2-ara' placeholder='" + esc(L("Terim ara (örn. pole, undercut)", "Search terms (e.g. pole, undercut)")) + "' aria-label='" + esc(L("Terim ara", "Search terms")) + "' value='" + esc(sorgu || "") + "'>";
    var say = 0;
    SZ.kategoriler.forEach(function (kt) {
      var liste = Object.keys(SZ.terimler).filter(function (k) {
        var t = SZ.terimler[k], e = enKayit(k); return t.kat === kt[0] && (!q || tl(t.ad + " " + t.kisa + " " + (e.ad || "") + " " + (e.kisa || "") + " " + (t.en || "")).indexOf(q) >= 0);
      });
      if (!liste.length) { return; }
      say += liste.length;
      h += "<div class='a2-kat'><span class='a2-et'>" + esc(katAd(kt)) + "</span><div>" + liste.map(function (k) { return "<button type='button' class='a2-chip' data-terim='" + k + "'>" + esc(terimAd(k)) + "</button>"; }).join("") + "</div></div>";
    });
    if (!say) { h += "<p class='a2-bos'>" + esc(L("Bu aramayla eşleşen terim yok.", "No terms match this search.")) + "</p>"; }
    if (LS) { h += "<p><button type='button' class='a2-baglanti a2-lastik' data-lastik=''>" + esc(L("Lastik rehberini aç", "Open the tyre guide")) + "</button></p>"; }
    return { baslik: L("Bu ne demek?", "What does it mean?"), html: h };
  }

  function lastikGorunum() {
    if (!LS) { return { baslik: L("Lastik rehberi", "Tyre guide"), html: "<p>" + esc(L("Lastik rehberi içeriği yüklenemedi.", "The tyre guide content could not be loaded.")) + "</p>" }; }
    var LE = (EN() && window.RUDil.icerik ? RUDil.icerik("lastik") : null) || {}, KE = LE.kartlar || {};
    function lm(tr, en, html) { var x = window.RUDil && RUDil.metin ? RUDil.metin(tr, en) : { m: tr, ozgun: false }; var h = html ? isle(x.m) : esc(x.m); return x.ozgun ? RUDil.ozgunHtml(h) : h; }
    var h = LS.kartlar.map(function (k) {
      var ke = KE[k.id] || {};
      var g = "";
      if (k.gorsel) {
        g = "<div class='a2-bilesikler'>" + k.gorsel.map(function (b, j) {
          function cubuk(ad, n) { var s = ""; for (var i = 1; i <= 3; i++) { s += "<i class='" + (i <= n ? "dolu" : "") + "'></i>"; } return "<span class='a2-cubuk'><small>" + ad + "</small>" + s + "</span>"; }
          var ge = ke.gorsel && ke.gorsel[j] || {};
          return "<div class='a2-bilesik'><span class='a2-halka' style='--hc:" + esc(b.renk) + "'></span><b>" + lm(b.ad, ge.ad) + "</b>" + cubuk(esc(L("Tutuş", "Grip")), b.tutus) + cubuk(esc(L("Dayanım", "Durability")), b.dayanim) + "</div>";
        }).join("") + "</div>";
      }
      return "<section class='a2-lk' id='a2-lk-" + esc(k.id) + "'><h3>" + lm(k.baslik, ke.baslik) + (k.donem ? " <span class='a2-donem'>" + esc(k.donem) + "</span>" : "") + "</h3><p>" + lm(k.metin, ke.metin, true) + "</p>" + g + "</section>";
    }).join("");
    var ka = ""; try { ka = new URL(LS.kaynak).hostname.replace(/^www\./, ""); } catch (e) { ka = L("kaynak", "source"); }
    h += "<p class='a2-meta'>" + esc(L("Genel açıklamadır; belirli bir pilotun hangi lastikle koştuğunu göstermez. Kaynak: ", "General explanation only; it does not show which tyres a particular driver used. Source: ")) + "<a href='" + esc(LS.kaynak) + "' target='_blank' rel='noopener noreferrer'>" + esc(ka) + "</a></p>";
    return { baslik: EN() ? (LE.baslik || "Tyre guide") : LS.baslik, html: h };
  }

  function goster(v, geriDonus) {
    var d = pencere();
    if (!geriDonus) { yigin.push(v); }
    var g = v.t === "terim" ? terimGorunum(v.k) : v.t === "lastik" ? lastikGorunum() : sozlukGorunum(v.q);
    d.querySelector("#a2-dlg-baslik").textContent = g.baslik;
    d.querySelector(".a2-geri").textContent = L("‹ Geri", "‹ Back"); d.querySelector(".a2-kapat").setAttribute("aria-label", L("Kapat", "Close"));
    d.setAttribute("lang", EN() ? "en" : "tr");
    var govde = d.querySelector(".a2-dlg-govde"); govde.innerHTML = g.html; govde.scrollTop = 0;
    d.querySelector(".a2-geri").hidden = yigin.length < 2;
    if (v.t === "sozluk") {
      modUygula(modOku());
      var ara = govde.querySelector(".a2-ara");
      if (ara) { ara.addEventListener("input", function () { var pos = ara.selectionStart; yigin[yigin.length - 1].q = ara.value; goster(yigin[yigin.length - 1], true); var yeni = dlg.querySelector(".a2-ara"); if (yeni) { yeni.focus(); try { yeni.setSelectionRange(pos, pos); } catch (e) { /* önemsiz */ } } }); }
    }
    if (v.t === "lastik" && v.k) { var hedef = d.querySelector("#a2-lk-" + v.k); if (hedef && hedef.scrollIntoView) { hedef.scrollIntoView({ block: "start" }); } }
    if (!d.open) {
      acanEl = document.activeElement;
      try { d.showModal(); } catch (e) { d.setAttribute("open", ""); }
    }
    if (v.t !== "sozluk") { govde.focus(); }
  }
  function geri() { if (yigin.length > 1) { yigin.pop(); goster(yigin[yigin.length - 1], true); } }
  function kapat() { if (dlg && dlg.open) { try { dlg.close(); } catch (e) { dlg.removeAttribute("open"); } } }

  // ---- genel tıklama: ⓘ, [data-terim], lastik bağlantıları ----
  function tikla(e) {
    var b = e.target.closest ? e.target.closest("button") : null;
    if (!b || (dlg && dlg.contains(b))) { return; }
    if (b.classList.contains("a2-i") && b.hasAttribute("data-terim")) { e.preventDefault(); e.stopPropagation(); yigin = []; goster({ t: "terim", k: b.getAttribute("data-terim") }); }
    else if (b.classList.contains("a2-lastik") && b.hasAttribute("data-lastik")) { yigin = []; goster({ t: "lastik", k: b.getAttribute("data-lastik") }); }
    else if (b.id === "a2-sozluk-dugme") { yigin = []; goster({ t: "sozluk" }); }
    else if (b.id === "a2-mod-dugme") { var i = MODLAR.findIndex(function (x) { return x[0] === modOku(); }); modYaz(MODLAR[(i + 1) % MODLAR.length][0]); }
  }

  function ustBar() {
    if (document.getElementById("a2-sozluk-dugme")) { return; }
    var sag = document.querySelector("#rc-bar .rc-sag"), kap = document.createElement("span");
    kap.className = "a2-ustbar";
    kap.innerHTML = "<button type='button' id='a2-mod-dugme' class='a2-mod-dugme'></button><button type='button' id='a2-sozluk-dugme' class='a2-sozluk-dugme'></button>";
    if (sag) { sag.insertBefore(kap, sag.firstChild); }
    else { var nav = document.querySelector("body > nav"); if (nav) { nav.parentNode.insertBefore(kap, nav); } else { document.body.insertBefore(kap, document.body.firstChild); } }
    modUygula(modOku()); ustBarYaz();
  }
  function ustBarYaz() {
    var m = document.getElementById("a2-mod-dugme"), z = document.getElementById("a2-sozluk-dugme");
    if (m) { m.title = L("Açıklama modunu değiştir", "Change explanation mode"); }
    if (z) { z.title = L("Terim sözlüğü", "Glossary"); z.textContent = L("ⓘ Bu ne demek?", "ⓘ What does it mean?"); }
  }

  function baslat() {
    try {
      modUygula(modOku());
      ustBar();
      document.addEventListener("click", tikla, true);   // yakalama aşaması: ⓘ içindeki başlıklar/yorum düğmeleri tıklamayı yutmasın
      if (window.MutationObserver) {
        var mo = new MutationObserver(planla);
        ["sekme-yaris", "sekme-gun", "sekme-sezon", "sekme-profil"].forEach(function (id) { var el = document.getElementById(id); if (el) { mo.observe(el, { childList: true, subtree: true }); } });
      }
      taraHepsi();
    } catch (e) { /* sessiz */ }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", baslat); } else { baslat(); }

  window.Ogren = { etiket: etiket, isle: isle, ad: terimAd, katAd: katAd, alan: function (k, a) { return alan(terim(k), k, a); }, tara: tara, mod: modOku, modYaz: modYaz, ac: function (k) { yigin = []; goster({ t: "terim", k: k }); }, sozluk: function () { yigin = []; goster({ t: "sozluk" }); }, lastik: function (k) { yigin = []; goster({ t: "lastik", k: k || "" }); }, kapat: kapat };
})();
