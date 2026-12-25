/* A4.1 — Pilot profili ekranı (DetayPanel içinde). Veri: ProfilVeri (mevcut katmanlar). Hesap yok, ağ çağrısı yok (yükleme ProfilVeri.modelAl üzerinden, ortak).
   Profil = hızlı tanıma + KISA sezon özeti; A3'ün derin analizi ve grafikleri tekrar edilmez. Yorum/sebep metni yoktur.
   Kimlik ve sezon (sıra/puan/galibiyet) anında gelir; A3 tabanlı bloklar hazır olunca aynı ekranda dolar (iskelet → veri), profil bekletilmez. */
(function () {
  "use strict";
  var PV = window.ProfilVeri, DP = window.DetayPanel, F = window.F1UI;
  if (!PV || !DP || !F) { return; }
  var ACIK = [];      // { id, node, hata }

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
  function o1(x) { return x == null ? "—" : x.toFixed(1); }
  function net(n) { return n > 0 ? "+" + n : String(n); }
  function dv(x) { return x == null || x === "" ? "—" : esc(x); }

  function metrik(deger, ad, ipucu, ek, sinif) {
    return "<div class='pf-m" + (sinif ? " " + sinif : "") + "'><span class='pf-mv'>" + deger + "</span><span class='pf-ml'>" + esc(ad) + (ipucu ? " " + bilgi(ipucu) : "") + "</span>" + (ek ? "<span class='pf-me'>" + esc(ek) + "</span>" : "") + "</div>";
  }
  function bolum(baslik, ic, ipucu) { return "<section class='dp-bolum pf-b'><h3 class='dp-bolum-baslik'>" + esc(baslik) + (ipucu ? " " + bilgi(ipucu) : "") + "</h3>" + ic + "</section>"; }
  function iskelet(m) { return "<p class='pf-yuk' aria-busy='true'>" + esc(m || T("Analiz yükleniyor…", "Loading analysis…")) + "</p><div class='pf-isk' aria-hidden='true'><i></i><i></i><i></i></div>"; }

  function kimlikHtml(v) {
    var k = v.kimlik;
    return bolum(T("Kimlik", "Profile"), "<dl class='pf-kimlik'>" +
      "<div><dt>" + T("Pilot kodu", "Driver code") + "</dt><dd>" + (k.kod ? "<span class='kod'>" + esc(k.kod) + "</span>" : "—") + "</dd></div>" +
      "<div><dt>" + T("Numara", "Number") + "</dt><dd>" + dv(k.numara) + "</dd></div>" +
      "<div><dt>" + T("Takım", "Team") + "</dt><dd>" + (k.takim ? (PV.takimId && PV.takimId(k.takim) && window.ProfilTakim ? "<button type='button' class='pf-tbtn' data-pf-takim='" + esc(k.takim) + "' aria-label='" + esc(T(k.takim + " takım profilini aç", "Open team profile: " + k.takim)) + "' title='" + T("Takım profilini aç", "Open team profile") + "'>" + F.takimRozeti(k.takim) + "<span class='pf-ok' aria-hidden='true'>›</span></button>" : F.takimRozeti(k.takim)) : "—") + "</dd></div>" +
      "<div><dt>" + T("Uyruk", "Nationality") + "</dt><dd>" + dv(k.uyruk) + "</dd></div>" +
      "<div><dt>" + T("Yaş", "Age") + "</dt><dd>" + dv(k.yas) + "</dd></div></dl>");
  }
  function sezonHtml(v, durum) {
    var s = v.sezon, bek = !v.analizHazir;
    var yuk = durum.hata ? "—" : "<span class='pf-nokta' aria-label='" + T("yükleniyor", "loading") + "'>…</span>";
    var poleTxt = v.poleHazir ? esc(s.pole) : "—", poleEk = v.analizHazir && !v.poleHazir ? T("Pole verisi henüz önbellekte yok", "Pole data not cached yet") : null;
    return bolum(T("Güncel sezon", "Current season"), "<div class='pf-izgara pf-sezon'>" +
      metrik(dv(s.sira), T("Şampiyona sırası", "Championship position")) + metrik(dv(s.puan), T("Puan", "Points")) + metrik(dv(s.galibiyet), T("Galibiyet", "Wins")) +
      metrik(bek ? yuk : dv(s.podyum), T("Podyum", "Podiums"), "podyum") + metrik(bek ? yuk : poleTxt, T("Pole", "Poles"), "pole", poleEk) + "</div>");
  }
  function formKutu(f) {
    var s, y, u;
    if (f.durum === "SIN") { s = f.poz <= 3 ? "pod" : (f.poz <= 10 ? "nor" : "dus"); y = "P" + f.poz; u = "P" + f.poz + " · " + f.puan + T(" puan", n1(f.puan, " point", " points")); }
    else if (f.durum === "DNF") { s = "dnf"; y = "DNF"; u = "DNF"; } else if (f.durum === "DNS") { s = "dns"; y = "DNS"; u = "DNS"; }
    else if (f.durum === "DSQ") { s = "dsq"; y = "DSQ"; u = "DSQ"; } else if (f.durum === "YOK") { s = "yok"; y = "—"; u = T("yarışta yer almadı", "did not take part"); } else { s = "yok"; y = "?"; u = T("sınıflandırılamadı", "not classified"); }
    return "<span class='pf-fi pf-f-" + s + "' title='" + T("Tur ", "Round ") + esc(f.tur) + ": " + esc(u) + "'>" + esc(y) + "</span>";
  }
  function perfHtml(v, durum) {
    if (!v.analizHazir) { return bolum(T("Performans", "Performance"), durum.hata ? hataHtml() : iskelet(), null); }
    var p = v.perf, o = p.ornek;
    var tablo = "<div class='pf-izgara pf-perf'>" + metrik(o1(o.ortStart), T("Ort. Start", "Avg. grid"), "ortalama-start") + metrik(o1(o.ortBitis), T("Ort. Bitiş", "Avg. finish"), "ortalama-bitis") +
      metrik(o.n ? net(o.net) : "—", T("Net Pozisyon", "Net positions"), "net-pozisyon") + metrik(esc(p.dnf), "DNF", "dnf") + metrik(esc(p.dns + p.dsq), "DNS / DSQ", "dns-dsq", p.dns + " / " + p.dsq) + "</div>" +
      "<p class='pf-not'>" + T(o.n + " / " + p.yarisSayisi + " yarış üzerinden (sınıflandırılmış, grid sırası olan yarışlar).", "From " + o.n + " / " + p.yarisSayisi + " races (classified, with a grid position).") + "</p>";
    var f = (p.form || []).map(formKutu).join("");
    var form = "<div class='pf-form'><span class='pf-ml'>" + T("Son 5 form ", "Last 5 form ") + bilgi("form") + "</span>" + (f ? "<span class='pf-fl'>" + f + "</span>" : "<span class='pf-soluk'>" + T("Henüz ana yarış yok", "No main races yet") + "</span>") + "</div>";
    return bolum(T("Performans", "Performance"), tablo + form);
  }
  function sprintHtml(v, durum) {
    if (!v.analizHazir) { return bolum("Sprint", durum.hata ? hataHtml() : iskelet(T("Sprint verisi yükleniyor…", "Loading sprint data…"))); }
    if (!v.sprint) { return ""; }
    if (!v.sprint.mevcut) { return bolum("Sprint", "<p class='pf-soluk'>" + T("Bu sezon henüz sprint yarışı yapılmadı.", "No sprint races have been held this season yet.") + "</p>", "sprint"); }
    var d = v.sprint.d || { gp: { puan: 0 }, sprint: { puan: 0, galibiyet: 0, podyum: 0, basladi: 0 }, katki: null };
    return bolum("Sprint", "<div class='pf-izgara pf-sprint'>" + metrik(esc(d.gp.puan), T("GP puanı", "GP points")) + metrik(esc(d.sprint.puan), T("Sprint puanı", "Sprint points"), "sprint-puani") +
      metrik(d.katki == null ? "—" : esc(EN() ? String(d.katki) : String(d.katki).replace(".", ",")) + "%", T("Sprint katkısı", "Sprint share"), "sprint-katkisi", d.katki == null ? T("Toplam puan 0", "Total points 0") : null) +
      metrik(esc(d.sprint.galibiyet) + " / " + esc(d.sprint.podyum), T("Sprint galibiyet / podyum", "Sprint wins / podiums"), null, d.sprint.basladi + T(" sprint", n1(d.sprint.basladi, " sprint", " sprints"))) + "</div>", "sprint");
  }
  function pistHtml(v, durum) {
    if (!v.analizHazir) { return bolum(T("Pist türü", "Circuit type"), durum.hata ? hataHtml() : iskelet(T("Pist türü verisi yükleniyor…", "Loading circuit type data…"))); }
    if (!v.pist) { return ""; }
    var P = v.pist, h = "<div class='pf-izgara pf-pist'>";
    P.siralama.forEach(function (k) {
      var x = P.kat[k], n = P.yarisSayisi[k];
      h += "<div class='pf-m'><span class='pf-ml pf-kat'>" + esc(KA(P.kategoriler[k])) + "</span><span class='pf-mv'>" + (x && x.ortPuan != null ? esc(EN() ? x.ortPuan.toFixed(1) : String(x.ortPuan.toFixed(1)).replace(".", ",")) : "—") + "</span>" +
           "<span class='pf-me'>" + (x ? T(x.yaris + " yarış · ort. puan", x.yaris + n1(x.yaris, " race", " races") + " · avg. points") : (n ? T("Yarışmadı", "Did not race") : T("Takvimde yok", "Not on the calendar"))) + "</span>" + (x && x.kucuk ? "<span class='pf-kucuk' title='" + T("3 yarıştan az", "Fewer than 3 races") + "'>" + T("Küçük örneklem", "Small sample") + "</span>" : "") + "</div>";
    });
    h += "</div>";
    if (P.enYuksek) {
      h += "<p class='pf-not'>" + T("En yüksek puan ortalaması: ", "Highest points average: ") + "<b>" + P.enYuksek.kategoriler.map(function (k) { return esc(KA(P.kategoriler[k])); }).join(", ") + "</b> (" + esc(EN() ? P.enYuksek.deger.toFixed(1) : String(P.enYuksek.deger.toFixed(1)).replace(".", ",")) + ")</p>";
    }
    h += "<p class='pf-not'>" + T("Uygulama içi pist sınıflandırması (resmî FIA kategorisi değildir). Yalnızca ana yarışlar.", "This app's own circuit classification (not an official FIA category). Main races only.") + "</p>";
    return bolum(T("Pist türü", "Circuit type"), h, "pist-turu");
  }
  function bioHtml(v) {
    var b = v.bio; if (!b) { return ""; }
    var I = window.ICERIK_PILOTLAR || {}, s = v.sampiyonluk, h = "<dl class='pf-bio'>", e = ic("pilotlar", v.id);
    h += "<div><dt>" + T("F1'e giriş", "F1 debut") + "</dt><dd>" + dv(b.giris) + "</dd></div>";
    if (b.takimlar && b.takimlar.length) { h += "<div><dt>" + T("Takımlar ", "Teams ") + "<span class='pf-soluk'>(" + esc(T(I.takimKapsami || "2025 sonuna kadar", "to the end of 2025")) + ")</span></dt><dd>" + b.takimlar.map(function (m, i) { return e.takimlar && e.takimlar[i] ? esc(e.takimlar[i]) : esc(m); }).join(" → ") + "</dd></div>"; }
    if (s) { h += "<div><dt>" + T("Dünya şampiyonluğu", "World titles") + "</dt><dd>" + esc(s.sayi) + (s.sayi > 0 && s.yillar && s.yillar.length ? " (" + s.yillar.map(esc).join(", ") + ")" : "") + "</dd></div>"; }
    h += "</dl>";
    if (b.maddeler && b.maddeler.length) { h += "<ul class='pf-maddeler'>" + b.maddeler.map(function (m, i) { return "<li>" + sec(m, e.maddeler && e.maddeler[i]) + "</li>"; }).join("") + "</ul>"; }
    h += "<p class='pf-kaynak'>" + T("Kaynak: ", "Source: ") + esc(kaynakEn(I.kaynak || "Formula 1")) + (s && s.kaynak === "uygulama" ? T("; şampiyonluk sayısı: Şampiyonlar sekmesi verisi", "; title count: Champions archive data") : "") + ".<br>" + T("Doğrulama: ", "Verified: ") + esc(ayEn(I.dogrulama || "")) + "</p>";
    return bolum(T("Kısa biyografi", "Short biography"), h);
  }
  function hataHtml() { return "<p class='pf-hata' role='status'>" + T("Analiz verisi şu anda yüklenemedi.", "Analysis data could not be loaded right now.") + " <button type='button' class='pf-link' data-pf-tekrar>" + T("Tekrar dene", "Try again") + "</button></p>"; }

  // Bağlamsal bilgi (baglam-ui.js): yalnızca aktif hafta sonunda bu pilotu doğrudan ilgilendiren kritik bilgi (grid/pit lane/resmi ceza); yoksa boş
  function bagl(v) { try { return window.BaglamUI && v.kimlik.kod ? BaglamUI.profil("pilot", v.kimlik.kod) : ""; } catch (e) { return ""; } }
  function icerik(v, durum) {
    return "<div class='pf-govde'>" + bagl(v) + kimlikHtml(v) + sezonHtml(v, durum) + perfHtml(v, durum) + sprintHtml(v, durum) + pistHtml(v, durum) + bioHtml(v) + "</div>";
  }

  function ciz(k) {
    var v = PV.pilot(k.id); if (!v) { return; }
    k.node.innerHTML = icerik(v, k);
    try { if (window.Ogren && Ogren.tara) { Ogren.tara(k.node); } } catch (e) { /* ⓘ olmadan devam */ }
  }
  function analizBaslat(k) {
    k.hata = false;
    PV.modelAl().then(function () { ciz(k); }, function () { k.hata = true; ciz(k); });
  }

  function ac(id, donus) {
    var v0 = PV.pilot(id);
    if (!v0) { return false; }
    var k = { id: id, node: document.createElement("div"), hata: false };
    k.node.className = "pf";
    k.node.addEventListener("click", function (e) { var b = e.target.closest ? e.target.closest("[data-pf-tekrar]") : null; if (b) { analizBaslat(k); ciz(k); return; }
      var tb = e.target.closest ? e.target.closest("[data-pf-takim]") : null; if (tb && window.ProfilTakim) { window.ProfilTakim.ac(tb.getAttribute("data-pf-takim"), tb); } });
    var alt = [v0.kimlik.kod, v0.kimlik.numara ? "#" + v0.kimlik.numara : null, v0.kimlik.takim].filter(Boolean).join(" · ");
    var ok = DP.ac({ id: "pilot-" + id, baslik: v0.kimlik.ad, lang: "en", alt: alt, donus: donus ? function () { return donus; } : null,
      yukle: async function () { ACIK = ACIK.filter(function (x) { return x.node.isConnected || x.id !== id; }); ACIK.push(k); ciz(k); analizBaslat(k); return k.node; } });
    return ok;
  }

  // pole sonradan önbelleğe düşerse açık profil yenilenir
  try { if (window.AnalizMerkezi && AnalizMerkezi.dinle) { AnalizMerkezi.dinle(function (neden) { if (neden === "pole") { PV.yenile(); ACIK.forEach(function (k) { if (k.node.isConnected) { ciz(k); } }); } }); } } catch (e) { /* önemsiz */ }

  document.addEventListener("ru-dil-degisti", function () { ACIK.forEach(function (k) { if (k.node.isConnected) { ciz(k); } }); });   // E3: açık profil bellekteki modelden (istek yok)
  window.ProfilPilot = { ac: ac, _acik: function () { return ACIK; } };
})();
