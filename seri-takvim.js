/* Race Unfolded — ortak takvim ve seans veri katmanı (A1). Arayüz YOK; index.html henüz yüklemez.
   Kaynak: sportstimes/f1 (MIT, bkz. NOTICE-takvim-veri.txt). Ücretli servis / anahtar yok.
   Sıra: taze önbellek (6 sa) → kaynak → son geçerli önbellek → depodaki yedek (veri/takvim/).
   Bozuk ya da küçülen kaynak verisi geçerli verinin üzerine YAZILMAZ. Eksik veri uydurulmaz. */
(function (kok, fabrika) {
  if (typeof module === "object" && module.exports) { module.exports = fabrika(); }
  else { kok.SeriTakvim = fabrika(); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var KAYNAK_KOK = "https://raw.githubusercontent.com/sportstimes/f1/main/_db/";
  var YEDEK_KOK = "veri/takvim/";
  var ONEK = "f1-takvim-v1:";
  var TTL = 6 * 60 * 60 * 1000;
  var SURE_ASIMI = 8000;
  var DILIM = "Europe/Istanbul";

  function oturum(adTr, adEn, tur, dakika) { return { adTr: adTr, adEn: adEn, tur: tur, dakika: dakika }; }
  // Süreler kaynağın config.json dosyalarından (9 Aralık 2026 sürümü).
  function f23(sprint, ana) {
    return {
      practice: oturum("Antrenman", "Practice", "antrenman", 45),
      qualifying: oturum("Sıralama", "Qualifying", "siralama", 30),
      sprint: oturum("Sprint Yarışı", "Sprint Race", "sprint", sprint),
      feature: oturum("Ana Yarış", "Feature Race", "yaris", ana)
    };
  }
  var SERILER = [
    { kod: "f2", ad: "Formula 2", klasor: "f2", oturumlar: f23(45, 60) },
    { kod: "f3", ad: "Formula 3", klasor: "f3", oturumlar: f23(40, 45) },
    { kod: "f1a", ad: "F1 Academy", klasor: "f1-academy", oturumlar: {
      fp1: oturum("1. Antrenman", "Practice 1", "antrenman", 40),
      fp2: oturum("2. Antrenman", "Practice 2", "antrenman", 40),
      qualifying1: oturum("1. Sıralama", "Qualifying 1", "siralama", 15),
      qualifying2: oturum("2. Sıralama", "Qualifying 2", "siralama", 15),
      race1: oturum("1. Yarış", "Race 1", "yaris", 30),
      race2: oturum("2. Yarış", "Race 2", "yaris", 20),
      race3: oturum("3. Yarış", "Race 3", "yaris", 30) } },
    { kod: "fe", ad: "Formula E", klasor: "fe", ikiYil: true, oturumlar: {
      practice1: oturum("1. Antrenman", "Practice 1", "antrenman", 45),
      practice2: oturum("2. Antrenman", "Practice 2", "antrenman", 30),
      practice3: oturum("3. Antrenman", "Practice 3", "antrenman", 45),
      qualifying: oturum("Sıralama", "Qualifying", "siralama", 60),
      race: oturum("Yarış", "Race", "yaris", 57) } },
    { kod: "f4it", ad: "İtalya F4", klasor: null, beklemede: "otomatik-takvim-kaynagi-yok" }
  ];
  function seri(kod) { for (var i = 0; i < SERILER.length; i++) { if (SERILER[i].kod === kod) { return SERILER[i]; } } return null; }

  // ---------- zaman ----------
  var bicim = null;
  function turkiye(iso) {                       // → {tarih:"YYYY-AA-GG", saat:"SS:DD"} Türkiye saati
    var d = new Date(iso); if (isNaN(d)) { return null; }
    if (!bicim) {
      bicim = new Intl.DateTimeFormat("en-GB", { timeZone: DILIM, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    }
    var p = {}; bicim.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return { tarih: p.year + "-" + p.month + "-" + p.day, saat: p.hour + ":" + p.minute };
  }
  function sezonEtiketi(s, yil) { return s.ikiYil ? (yil - 1) + "–" + String(yil % 100 + 100).slice(1) : String(yil); }

  // ---------- doğrulama ----------
  var ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
  function metin(x) { return typeof x === "string" && x.trim() !== ""; }
  // Ham kaynak dosyasını denetler. Tek kayıt bile bozuksa dosyanın tamamı reddedilir.
  function dogrula(ham, s, yil) {
    if (!ham || typeof ham !== "object" || !Array.isArray(ham.races)) { return "yapi"; }
    if (!ham.races.length) { return "bos-liste"; }
    if (ham.races.length > 60) { return "yaris-sayisi"; }
    var gorulen = {};
    for (var i = 0; i < ham.races.length; i++) {
      var r = ham.races[i];
      if (!r || !metin(r.name) || !metin(r.slug) || typeof r.round !== "number" || !isFinite(r.round)) { return "yaris-alani"; }
      var k = r.round + "|" + r.slug;
      if (gorulen[k]) { return "yinelenen-yaris"; }
      gorulen[k] = 1;
      var o = r.sessions;
      if (!o || typeof o !== "object") { return "seans-yok"; }
      var bilinen = 0;
      for (var a in o) {
        if (!Object.prototype.hasOwnProperty.call(s.oturumlar, a)) { continue; }
        if (typeof o[a] !== "string" || !ISO.test(o[a]) || isNaN(Date.parse(o[a]))) { return "seans-zamani"; }
        var y = new Date(o[a]).getUTCFullYear();
        if (y < yil - 1 || y > yil + 1) { return "seans-yili"; }
        bilinen++;
      }
      if (!bilinen && !r.canceled) { return "seans-yok"; }
    }
    return null;
  }
  function seansSayisi(r, s) { return Object.keys(r.sessions || {}).filter(function (a) { return Object.prototype.hasOwnProperty.call(s.oturumlar, a); }).length; }
  // Yeni dosya eldeki geçerli veriden eksikse true. İptal işaretli yarışın seans kaybı normal sayılır.
  function geriledi(yeni, eski, s) {
    if (yeni.races.length < eski.races.length) { return true; }
    var iptal = {};
    yeni.races.forEach(function (r) { if (r.canceled) { iptal[r.round + "|" + r.slug] = 1; } });
    var y = 0, e = 0;
    yeni.races.forEach(function (r) { if (!r.canceled) { y += seansSayisi(r, s); } });
    eski.races.forEach(function (r) { if (!r.canceled && !iptal[r.round + "|" + r.slug]) { e += seansSayisi(r, s); } });
    return y < e;
  }

  // ---------- düzenleme ----------
  function duzenle(ham, s, yil, uyari) {
    var bilinmeyen = {};
    var liste = ham.races.map(function (r) {
      var oturumlar = [];
      Object.keys(r.sessions || {}).forEach(function (a) {
        if (!Object.prototype.hasOwnProperty.call(s.oturumlar, a)) { bilinmeyen[a] = 1; return; }
        var t = s.oturumlar[a], bas = new Date(r.sessions[a]);
        oturumlar.push({ anahtar: a, adTr: t.adTr, adEn: t.adEn, tur: t.tur, baslangic: bas.toISOString(), bitis: new Date(bas.getTime() + t.dakika * 60000).toISOString() });
      });
      oturumlar.sort(function (x, y) { return x.baslangic < y.baslangic ? -1 : x.baslangic > y.baslangic ? 1 : 0; });
      return {
        kimlik: s.kod + "-" + yil + "-" + r.round + "-" + r.slug, tur: r.round, slug: r.slug, ad: r.name,
        yer: metin(r.location) ? r.location : null, iptal: !!r.canceled, kesinDegil: !!r.tbc, oturumlar: oturumlar,
        baslangic: oturumlar.length ? oturumlar[0].baslangic : null,
        bitis: oturumlar.length ? oturumlar[oturumlar.length - 1].bitis : null
      };
    });
    Object.keys(bilinmeyen).forEach(function (a) { uyari.push("bilinmeyen-seans:" + a); });
    liste.sort(function (x, y) { return String(x.baslangic || "~").localeCompare(String(y.baslangic || "~")) || x.tur - y.tur; });
    return liste;
  }
  // "gecmis" | "programda" (programa göre şu an; canlı veri DEĞİL) | "gelecek" | "iptal" | "belirsiz"
  function durum(kayit, simdi) {
    if (kayit.iptal) { return "iptal"; }
    if (!kayit.baslangic) { return "belirsiz"; }
    var t = +simdi;
    if (t >= Date.parse(kayit.bitis)) { return "gecmis"; }
    return t >= Date.parse(kayit.baslangic) ? "programda" : "gelecek";
  }
  function siradaki(sonuc, simdi) {             // süren ya da sıradaki ilk hafta sonu; yoksa null
    var aday = null;
    (sonuc.sezonlar || []).forEach(function (z) {
      z.yarislar.forEach(function (r) {
        var d = durum(r, simdi);
        if ((d === "programda" || d === "gelecek") && (!aday || r.baslangic < aday.baslangic)) { aday = r; }
      });
    });
    return aday;
  }

  // ---------- katmanlar ----------
  function varsayilanDepo() {
    try { var d = typeof localStorage !== "undefined" ? localStorage : null; if (d) { d.getItem(ONEK); return d; } } catch (e) { /* kapalı depolama */ }
    return null;
  }
  function olustur(secenek) {
    secenek = secenek || {};
    var getir = secenek.getir || function (u, o) { return fetch(u, o); };
    var depo = secenek.depo !== undefined ? secenek.depo : varsayilanDepo();
    var saat = secenek.simdi || function () { return new Date(); };
    var yedekKok = secenek.yedekKok !== undefined ? secenek.yedekKok : YEDEK_KOK;
    var sureAsimi = secenek.sureAsimi || SURE_ASIMI;
    var bellek = {}, surenler = {};

    function oku(k) {
      var m = bellek[k] || null;
      try { var x = depo && depo.getItem(ONEK + k); if (x) { var y = JSON.parse(x); if (!m || y.denetlendi >= m.denetlendi) { m = y; } } } catch (e) { /* bozuk önbellek yok sayılır */ }
      return m && typeof m === "object" && typeof m.denetlendi === "number" ? m : null;
    }
    function yaz(k, v) {
      bellek[k] = v;
      try { if (depo) { depo.setItem(ONEK + k, JSON.stringify(v)); } } catch (e) { /* kota / gizli mod: bellekte kalır */ }
    }
    function cek(url) {                          // → {kod, veri}
      return new Promise(function (coz, red) {
        var kes = typeof AbortController !== "undefined" ? new AbortController() : null;
        var z = setTimeout(function () { if (kes) { kes.abort(); } red(new Error("zaman-asimi")); }, sureAsimi);
        Promise.resolve(getir(url, { cache: "no-cache", signal: kes ? kes.signal : undefined })).then(function (y) {
          if (!y.ok) { clearTimeout(z); coz({ kod: y.status, veri: null }); return null; }
          return y.json().then(function (v) { clearTimeout(z); coz({ kod: y.status, veri: v }); });
        }).catch(function (e) { clearTimeout(z); red(e); });
      });
    }
    function yedek(s, yil) {
      return cek(yedekKok + s.klasor + "-" + yil + ".json").then(function (c) {
        var v = c.veri;
        if (!v || dogrula(v.veri, s, yil)) { return null; }
        return v;
      }).catch(function () { return null; });
    }
    function yilYukle(s, yil) {
      var k = s.kod + ":" + yil;
      if (surenler[k]) { return surenler[k]; }
      var p = yilYukleIc(s, yil, k).then(function (r) { delete surenler[k]; return r; }, function (e) { delete surenler[k]; throw e; });
      surenler[k] = p;
      return p;
    }
    function yilYukleIc(s, yil, k) {
      var url = KAYNAK_KOK + s.klasor + "/" + yil + ".json";
      var simdi = saat().getTime();
      var kayit = oku(k);
      var gecerli = kayit && kayit.veri && !dogrula(kayit.veri, s, yil) ? kayit : null;
      var taze = kayit && simdi - kayit.denetlendi >= 0 && simdi - kayit.denetlendi < TTL;
      function sezon(v, katman, alindi, degisti, surum, uyari) {
        var u = uyari.slice();
        return { yil: yil, etiket: sezonEtiketi(s, yil), katman: katman, alindi: alindi, degisti: degisti,
          kaynak: url, kaynakSurumu: surum || null, lisans: "MIT (sportstimes/f1)", yarislar: duzenle(v, s, yil, u), uyari: u };
      }
      function geriDus(neden) {
        var u = neden ? [neden] : [];
        if (gecerli) { return Promise.resolve(sezon(gecerli.veri, "onbellek", gecerli.alindi, gecerli.degisti, null, u)); }
        return yedek(s, yil).then(function (y) { return y ? sezon(y.veri, "yedek", y.alindi, y.degisti, y.kaynakSurumu, u) : null; });
      }
      if (taze && gecerli) { return Promise.resolve(sezon(gecerli.veri, "onbellek", gecerli.alindi, gecerli.degisti, null, [])); }
      if (taze && kayit.yok) { return geriDus(null); }

      return cek(url).then(function (c) {
        if (c.kod === 404) {                     // henüz yayımlanmamış sezon: hata değil; eldeki veri silinmez
          if (!gecerli) { yaz(k, { denetlendi: simdi, yok: true }); }
          return gecerli ? geriDus("kaynakta-dosya-yok") : geriDus(null);
        }
        if (!c.veri) { return geriDus("kaynak-hatasi:" + c.kod); }
        var hata = dogrula(c.veri, s, yil);
        if (hata) { return geriDus("kaynak-reddedildi:" + hata); }
        return (gecerli ? Promise.resolve(gecerli) : yedek(s, yil)).then(function (onceki) {
          if (onceki && geriledi(c.veri, onceki.veri, s)) { return geriDus("kaynak-reddedildi:eksik-veri"); }
          var alindi = new Date(simdi).toISOString();
          var degisti = onceki && JSON.stringify(onceki.veri) === JSON.stringify(c.veri) ? onceki.degisti : alindi;
          yaz(k, { denetlendi: simdi, alindi: alindi, degisti: degisti, veri: c.veri });
          return sezon(c.veri, "kaynak", alindi, degisti, null, []);
        });
      }, function () { return geriDus("kaynaga-erisilemedi"); });
    }

    /* → { seri, ad, durum: "hazir"|"veri-yok"|"beklemede", sezonlar:[...], guncelYil, yeniTakvimBekleniyor }
       Sorulan yıllar tarihe göre kayar (geçen, bu, gelecek yıl): yeni sezon dosyası kod değişmeden algılanır. */
    function al(kod) {
      var s = seri(kod);
      if (!s) { return Promise.reject(new Error("bilinmeyen-seri:" + kod)); }
      if (s.beklemede) { return Promise.resolve({ seri: s.kod, ad: s.ad, durum: "beklemede", neden: s.beklemede, sezonlar: [], guncelYil: null, yeniTakvimBekleniyor: false }); }
      var bu = Number(turkiye(saat().toISOString()).tarih.slice(0, 4));
      return Promise.all([bu - 1, bu, bu + 1].map(function (y) { return yilYukle(s, y); })).then(function (l) {
        var sezonlar = l.filter(Boolean), t = saat().getTime();
        function acik(z) { return z.yarislar.some(function (r) { return !r.iptal && r.bitis && Date.parse(r.bitis) > t; }); }
        var suren = sezonlar.filter(acik)[0];
        var guncel = suren || sezonlar[sezonlar.length - 1] || null;
        return { seri: s.kod, ad: s.ad, durum: sezonlar.length ? "hazir" : "veri-yok", sezonlar: sezonlar,
          guncelYil: guncel ? guncel.yil : null, yeniTakvimBekleniyor: sezonlar.length > 0 && !suren };
      });
    }
    return { al: al };
  }

  var varsayilan = null;
  return {
    SERILER: SERILER, seri: seri, TTL: TTL, KAYNAK_KOK: KAYNAK_KOK, olustur: olustur,
    al: function (kod) { if (!varsayilan) { varsayilan = olustur(); } return varsayilan.al(kod); },
    turkiye: turkiye, sezonEtiketi: sezonEtiketi, durum: durum, siradaki: siradaki,
    _dogrula: dogrula, _geriledi: geriledi
  };
});
