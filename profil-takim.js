/* A4.2 — Takım profili ekranı (DetayPanel içinde). Veri: ProfilVeri.takim (mevcut katmanlar). Hesap yok, ağ çağrısı yok (yükleme ProfilVeri.modelAl üzerinden, ortak).
   Profil = hızlı tanıma + KISA sezon özeti; A3'ün grafikleri tekrar edilmez. Yorum/sebep metni yoktur. Statik kayıt yoksa o bloklar gizlenir, profil yine açılır. */
(function () {
  "use strict";
  var PV = window.ProfilVeri, DP = window.DetayPanel, F = window.F1UI;
  if (!PV || !PV.takim || !DP || !F) { return; }
  var ACIK = [];

  // E3 (TR/EN): arayüz metinleri seçili dilde. Statik biyografi/tarihçe/merkez kayıtları E4'te çevrilecek: EN'de özgün Türkçe metin lang='tr' data-ozgun ile gösterilir.
  function T(tr, en) { return window.RUDil ? RUDil.L(tr, en) : tr; }
  function EN() { return !!(window.RUDil && RUDil.dil() === "en"); }
  function n1(n, a, b) { return Number(n) === 1 ? a : b; }
  var AY_EN = { "Ocak": "January", "Şubat": "February", "Mart": "March", "Nisan": "April", "Mayıs": "May", "Haziran": "June", "Temmuz": "July", "Ağustos": "August", "Eylül": "September", "Ekim": "October", "Kasım": "November", "Aralık": "December" };
  function ayEn(s) { return EN() ? String(s).replace(/Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık/g, function (a) { return AY_EN[a]; }) : s; }
  // E4: statik içerik EN'de icerik-*.en.js eşinden; eşte yoksa Türkçe aslı + "TR" etiketi
  function sec(tr, en) { var x = window.RUDil && RUDil.metin ? RUDil.metin(tr, en) : { m: tr, ozgun: false }; return x.ozgun ? RUDil.ozgunHtml(esc(x.m)) : esc(x.m); }
  function ic(bolum, id) { return (window.RUDil && RUDil.icerik ? RUDil.icerik(bolum, id) : null) || {}; }
  function oz(h) { return EN() ? "<span lang='tr' data-ozgun='1'>" + h + "</span>" : h; }
  function KA(K) { return K ? T(K.ad, K.adEn || K.ad) : ""; }
  function esc(x) { return F.esc(x); }
  function soz(k) { try { return window.ICERIK && ICERIK.sozluk && ICERIK.sozluk.terimler[k] || null; } catch (e) { return null; } }
  function kaynakEn(k) { return T(k, String(k).replace("; Wikipedia ile çapraz kontrol", "; cross-checked with Wikipedia").replace(", Wikipedia ile çapraz kontrol", ", cross-checked with Wikipedia").replace(" ve takım siteleri", " and team websites")); }
  function bilgi(k) { var t = soz(k); if (!t) { return ""; } var e = ""; try { e = window.Ogren && Ogren.etiket ? Ogren.etiket(k) : ""; } catch (x) { e = ""; } e = e || t.ad + " nedir?"; return "<button type='button' class='a2-i' data-terim='" + k + "' aria-haspopup='dialog' aria-label='" + esc(e) + "' title='" + esc(e) + "'></button>"; }
  function dv(x) { return x == null || x === "" ? "—" : esc(x); }
  function ond(x) { return EN() ? x.toFixed(1) : String(x.toFixed(1)).replace(".", ","); }
  function metrik(deger, ad, ipucu, ek) {
    return "<div class='pf-m'><span class='pf-mv'>" + deger + "</span><span class='pf-ml'>" + esc(ad) + (ipucu ? " " + bilgi(ipucu) : "") + "</span>" + (ek ? "<span class='pf-me'>" + esc(ek) + "</span>" : "") + "</div>";
  }
  function bolum(baslik, ic, ipucu) { return "<section class='dp-bolum pf-b'><h3 class='dp-bolum-baslik'>" + esc(baslik) + (ipucu ? " " + bilgi(ipucu) : "") + "</h3>" + ic + "</section>"; }
  function iskelet(m) { return "<p class='pf-yuk' aria-busy='true'>" + esc(m || T("Analiz yükleniyor…", "Loading analysis…")) + "</p><div class='pf-isk' aria-hidden='true'><i></i><i></i><i></i></div>"; }
  function hataHtml() { return "<p class='pf-hata' role='status'>" + T("Analiz verisi şu anda yüklenemedi.", "Analysis data could not be loaded right now.") + " <button type='button' class='pf-link' data-pf-tekrar>" + T("Tekrar dene", "Try again") + "</button></p>"; }
  function satir(ad, deger, ipucu) { return deger ? "<div><dt>" + esc(ad) + (ipucu ? " " + bilgi(ipucu) : "") + "</dt><dd>" + deger + "</dd></div>" : ""; }

  function liderlikHtml(l) {
    if (!l || !l.length) { return ""; }
    if (l.length === 1 && /^team principal$/i.test(l[0].rol)) { return satir(T("Takım Patronu", "Team Principal"), esc(l[0].ad), "team-principal"); }
    return satir(T("Takım Liderliği", "Team leadership"), "<ul class='pf-lider'>" + l.map(function (x) { return "<li>" + esc(x.ad) + " — " + (/[çğıöşüİÇĞÖŞÜ]/.test(x.rol) ? oz(esc(x.rol)) : esc(x.rol)) + "</li>"; }).join("") + "</ul>", "team-principal");
  }
  function kimlikHtml(v) {
    var k = v.kimlik, b = v.bio;
    var pil = k.pilotlar.length ? "<span class='pf-pil'>" + k.pilotlar.map(function (p) {
      return "<button type='button' class='pf-pbtn' data-pf-pilot='" + esc(p.id) + "'>" + (p.kod ? "<span class='kod'>" + esc(p.kod) + "</span> " : "") + esc(p.ad) + "</button>";
    }).join("") + "</span>" : null;
    var uy = k.uyruk || k.uyrukUlke, e = ic("takimlar", v.id);
    return bolum(T("Temel bilgi", "Key facts"), "<dl class='pf-kimlik pf-tk'>" +
      satir(T("Takım", "Team"), F.takimRozeti(k.ad)) + satir(T("Takım uyruğu", "Team nationality"), uy ? (k.uyruk ? esc(uy) : sec(uy, e.uyruk)) : null) + satir(T("Merkez", "Base"), k.merkez ? sec(k.merkez, e.merkez) + (k.merkezNot ? "<br><span class='pf-soluk'>" + sec(k.merkezNot, e.merkezNot) + "</span>" : "") : null) + liderlikHtml(k.liderlik) + satir(T("Güç Ünitesi", "Power unit"), k.powerUnit ? esc(k.powerUnit) : null, "power-unit") +
      satir(T("Mevcut pilotlar", "Current drivers"), pil) + "</dl>");
  }
  function sezonHtml(v, durum) {
    var s = v.sezon, bek = !v.analizHazir;
    var yuk = durum.hata ? "—" : "<span class='pf-nokta' aria-label='" + T("yükleniyor", "loading") + "'>…</span>";
    var poleEk = v.analizHazir && !v.poleHazir ? T("Pole verisi henüz önbellekte yok", "Pole data not cached yet") : null;
    var h = "<div class='pf-izgara pf-sezon'>" + metrik(dv(s.sira), T("Constructor sırası", "Constructors' position"), "takimlar-sampiyonasi") + metrik(dv(s.puan), T("Puan", "Points")) + metrik(dv(s.galibiyet), T("Galibiyet", "Wins")) +
      metrik(bek ? yuk : dv(s.podyum), T("Podyum", "Podiums"), "podyum") + metrik(bek ? yuk : (v.poleHazir ? dv(s.pole) : "—"), T("Pole", "Poles"), "pole", poleEk) + "</div>";
    var d = v.dogrulama;
    if (d && !d.uyumlu) {
      var ad = { sira: T("sıra", "position"), puan: T("puan", "points"), galibiyet: T("galibiyet", "wins") };
      h += "<p class='pf-not pf-uyari' role='note'>" + T("Uygulamanın hesapladığı değer resmî tablodan farklı: ", "The app's calculated value differs from the official table: ") + d.farklar.map(function (x) { return esc(ad[x.alan]) + " " + esc(x.hesap) + T(" (resmî ", " (official ") + esc(x.resmi) + ")"; }).join("; ") + T(". Resmî değer gösteriliyor; hiçbir değer kendiliğinden değiştirilmedi.", ". The official value is shown; nothing was changed automatically.") + "</p>";
    } else if (!v.resmi && v.analizHazir) {
      h += "<p class='pf-not'>" + T("Resmî constructor tablosu henüz yüklenmedi; sıra, puan ve galibiyet uygulamanın hesabından alındı.", "The official constructors' table has not loaded yet; position, points and wins come from the app's own calculation.") + "</p>";
    }
    h += "<p class='pf-not'>" + T("Podyum ve pole takımın iki pilotunun toplamıdır; podyum yalnızca ana yarıştır.", "Podiums and poles are both drivers combined; podiums count main races only.") + "</p>";
    return bolum(T("Güncel sezon", "Current season"), h);
  }
  function katkiHtml(v, durum) {
    if (!v.analizHazir) { return bolum(T("Pilot katkısı", "Driver contribution"), durum.hata ? hataHtml() : iskelet(T("Pilot katkısı yükleniyor…", "Loading driver contribution…"))); }
    if (!v.katki || !v.katki.length) { return bolum(T("Pilot katkısı", "Driver contribution"), "<p class='pf-soluk'>" + T("Bu takım için henüz yarış sonucu yok.", "No race results for this team yet.") + "</p>"); }
    var top = v.katki.reduce(function (t, x) { return t + x.toplam; }, 0);
    var h = "<p class='pf-tp'>" + esc(v.kimlik.ad) + " — <b>" + esc(top) + T(" puan", " points") + "</b></p><div class='pf-katki'>";
    v.katki.forEach(function (x) {
      h += "<div class='pf-kp'><button type='button' class='pf-pbtn pf-kad' data-pf-pilot='" + esc(x.id) + "'>" + (x.kod ? "<span class='kod'>" + esc(x.kod) + "</span> " : "") + esc(x.ad) + "</button>" +
        "<span class='pf-kd'><b>" + esc(x.toplam) + "</b> " + T("toplam", "total") + "</span><span class='pf-kd'>" + esc(x.gp) + " GP</span><span class='pf-kd'>" + esc(x.sprint) + " Sprint</span>" +
        (!x.mevcut ? "<span class='pf-etiket'>" + T("Şu an bu takımda değil", "No longer with this team") + "</span>" : "") + (x.digerTakim ? "<span class='pf-etiket'>" + T("Sezon içinde takım değiştirdi", "Changed teams during the season") + "</span>" : "") + "</div>";
    });
    h += "</div>";
    if (v.katki.some(function (x) { return x.digerTakim; })) { h += "<p class='pf-not'>" + T("Takım değiştiren pilotun puanı, her turda hangi takım adına yarıştıysa o takıma yazılır; yukarıda yalnızca bu takım adına alınan puanlar vardır.", "A driver who changed teams scores for whichever team they raced for in each round; only points scored for this team are shown above.") + "</p>"; }
    return bolum(T("Pilot katkısı", "Driver contribution"), h);
  }
  function sparkline(toplam) {
    if (!toplam || toplam.length < 2) { return ""; }
    var W = 120, Hh = 28, mx = Math.max.apply(null, toplam) || 1, n = toplam.length;
    var pts = toplam.map(function (t, i) { return (i * (W - 2) / (n - 1) + 1).toFixed(1) + "," + (Hh - 2 - (t / mx) * (Hh - 4)).toFixed(1); }).join(" ");
    return "<svg class='pf-spark' viewBox='0 0 " + W + " " + Hh + "' width='" + W + "' height='" + Hh + "' role='img' aria-label='" + T("Sezon boyu kümülatif takım puanı", "Cumulative team points across the season") + "'><polyline points='" + pts + "' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round' stroke-linecap='round'/></svg>";
  }
  function gelisimHtml(v, durum) {
    if (!v.analizHazir) { return bolum(T("Puan gelişimi", "Points progression"), durum.hata ? hataHtml() : iskelet(T("Puan gelişimi yükleniyor…", "Loading points progression…"))); }
    var g = v.gelisim; if (!g || !g.toplam.length) { return ""; }
    var a = g.sonTurlar[0], b = g.sonTurlar[g.sonTurlar.length - 1];
    var h = "<div class='pf-gel'><div class='pf-m'><span class='pf-mv'>" + (g.sonPuan >= 0 ? "+" : "") + esc(g.sonPuan) + T(" puan", " points") + "</span><span class='pf-ml'>" + T("Son " + esc(g.sonTurSayisi) + " tur", "Last " + esc(g.sonTurSayisi) + " rounds") + "</span><span class='pf-me'>" + T("Tur ", "Rounds ") + esc(a) + (a !== b ? "–" + esc(b) : "") + "</span></div>" +
      sparkline(g.toplam) + "</div><p class='pf-not'><button type='button' class='pf-link' data-pf-grafik>" + T("Grafikte incele ›", "Explore in charts ›") + "</button></p>";
    return bolum(T("Puan gelişimi", "Points progression"), h);
  }
  function pistHtml(v, durum) {
    if (!v.analizHazir) { return bolum(T("Pist türü", "Circuit type"), durum.hata ? hataHtml() : iskelet(T("Pist türü verisi yükleniyor…", "Loading circuit type data…"))); }
    if (!v.pist) { return ""; }
    var P = v.pist, e = P.enYuksek;
    var kisa = P.siralama.map(function (k) { var x = P.kat[k]; return esc(KA(P.kategoriler[k])) + " " + (x && x.ortPuan != null ? ond(x.ortPuan) : "—"); }).join(" · ");
    var h = e ? "<p class='pf-pist-ust'>" + T("En yüksek puan ortalaması:", "Highest points average:") + "<br><b>" + e.kategoriler.map(function (k) { return esc(KA(P.kategoriler[k])); }).join(", ") + " — " + ond(e.deger) + T(" puan/yarış", " pts/race") + "</b></p>"
              : "<p class='pf-soluk'>" + T("Karşılaştırmak için yeterli pist türü verisi yok.", "Not enough circuit type data to compare.") + "</p>";
    h += "<p class='pf-pist-alt'>" + kisa + "</p><p class='pf-not'>" + T("Uygulama içi pist sınıflandırması (resmî FIA kategorisi değildir). Yalnızca ana yarışlar; değerler yarış başına takım puanıdır.", "This app's own circuit classification (not an official FIA category). Main races only; values are team points per race.") + "</p>";
    return bolum(T("Pist türü", "Circuit type"), h, "pist-turu");
  }
  function tarihHtml(v) {
    var b = v.bio; if (!b) { return ""; }
    var I = window.ICERIK_TAKIMLAR || {}, s = b.sampiyonluk, h = "<dl class='pf-bio'>", e = ic("takimlar", v.id);
    if (b.kurulus) { h += "<div><dt>" + T("Kuruluş / F1'e giriş", "Founded / F1 debut") + "</dt><dd>" + sec(b.kurulus, e.kurulus) + "</dd></div>"; }
    if (b.oncekiIsim && b.oncekiIsim.length) { h += "<div><dt>" + T("Önceki adlar", "Previous names") + "</dt><dd>" + b.oncekiIsim.map(esc).join(" → ") + "</dd></div>"; }
    if (s) { h += "<div><dt>" + T("Constructors' şampiyonluğu ", "Constructors' titles ") + "<span class='pf-soluk'>(" + esc(T(I.sampiyonlukKapsami || "2025 sonu itibarıyla", "as of the end of 2025")) + ")</span></dt><dd>" + esc(s.constructors) + (s.constructors > 0 && s.yillar && s.yillar.length ? " (" + s.yillar.map(esc).join(", ") + ")" : "") + "</dd></div>"; }
    h += "</dl>";
    if (b.tarihce && b.tarihce.length) { h += "<ul class='pf-maddeler'>" + b.tarihce.slice(0, 5).map(function (m, i) { return "<li>" + sec(m, e.tarihce && e.tarihce[i]) + "</li>"; }).join("") + "</ul>"; }
    h += "<p class='pf-kaynak'>" + T("Kaynak: ", "Source: ") + esc(kaynakEn(I.kaynak || "Formula 1")) + ".<br>" + T("Doğrulama: ", "Verified: ") + esc(ayEn(I.dogrulama || "")) + "</p>";
    return bolum(T("Kısa tarihçe", "Short history"), h);
  }
  function bagl(v) { try { return window.BaglamUI ? BaglamUI.profil("takim", v.kimlik.ad) : ""; } catch (e) { return ""; } }   // aktif hafta sonu: resmi ceza / teknik güncelleme / kesin karar
  function icerik(v, durum) { return "<div class='pf-govde'>" + bagl(v) + kimlikHtml(v) + sezonHtml(v, durum) + katkiHtml(v, durum) + gelisimHtml(v, durum) + pistHtml(v, durum) + tarihHtml(v) + "</div>"; }

  function ciz(k) {
    var v = PV.takim(k.id); if (!v) { return; }
    k.node.innerHTML = icerik(v, k);
    try { if (window.Ogren && Ogren.tara) { Ogren.tara(k.node); } } catch (e) { /* ⓘ olmadan devam */ }
  }
  function analizBaslat(k) { k.hata = false; PV.modelAl().then(function () { ciz(k); }, function () { k.hata = true; ciz(k); }); }

  function grafigeGit() {
    DP.kapat();
    var b = document.getElementById("btn-grafik"); if (b) { b.click(); }
    setTimeout(function () { var el = document.getElementById("a3-takim"); if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: "start" }); } catch (e) { /* önemsiz */ } } }, 600);
  }

  function ac(id, donus) {
    id = PV.takimId(id) || id;
    var v0 = PV.takim(id);
    if (!v0) { return false; }
    var k = { id: id, node: document.createElement("div"), hata: false };
    k.node.className = "pf pf-takim";
    k.node.addEventListener("click", function (e) {
      var t = e.target; if (!t || !t.closest) { return; }
      if (t.closest("[data-pf-tekrar]")) { analizBaslat(k); ciz(k); return; }
      var p = t.closest("[data-pf-pilot]"); if (p && window.ProfilPilot) { window.ProfilPilot.ac(p.getAttribute("data-pf-pilot"), p); return; }
      if (t.closest("[data-pf-grafik]")) { grafigeGit(); }
    });
    var pl = v0.kimlik.pilotlar.map(function (p) { return p.kod || p.ad; }).join(" · ");
    return DP.ac({ id: "takim-" + id, baslik: v0.kimlik.ad, lang: "en", alt: pl, donus: donus ? function () { return donus; } : null,
      yukle: async function () { ACIK = ACIK.filter(function (x) { return x.node.isConnected || x.id !== id; }); ACIK.push(k); ciz(k); analizBaslat(k); return k.node; } });
  }

  try { if (window.AnalizMerkezi && AnalizMerkezi.dinle) { AnalizMerkezi.dinle(function (neden) { if (neden === "pole") { PV.yenile(); ACIK.forEach(function (k) { if (k.node.isConnected) { ciz(k); } }); } }); } } catch (e) { /* önemsiz */ }
  document.addEventListener("ru-dil-degisti", function () { ACIK.forEach(function (k) { if (k.node.isConnected) { ciz(k); } }); });   // E3: açık profil bellekteki modelden (istek yok)
  window.ProfilTakim = { ac: ac, _acik: function () { return ACIK; } };
})();
