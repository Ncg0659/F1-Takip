/* SEZON SONU ÖZETİ — HESAP MOTORU v1 (Faz 1). Saf hesap: ağ isteği, zamanlayıcı, DOM yok.
   Girdi: veri/sezon/<yıl>.js (F1DB'den üretilmiş; testler/araclar/sezon_ozeti_uret.py). Çıktı: ölçülebilir olgular + hikâye kartları.
   İlkeler: puan formülle hesaplanmaz (resmî tur tur puan durumu); yorum/sebep cümlesi yok; kapsam bayrağı yoksa kart üretilmez (null);
   eşitlikte resmî sıra (F1DB position) korunur. Hem tarayıcıda (window.SezonOzeti) hem node testlerinde (module.exports) çalışır. */
(function (kok) {
  "use strict";

  function son(a) { return a && a.length ? a[a.length - 1] : null; }
  function adi(v, id) { var p = v.pilotlar[id]; return p ? (p.a || id) : id; }
  function soyadi(v, id) { var p = v.pilotlar[id]; return p ? (p.s || p.a || id) : id; }
  function takimAdi(v, id) { var t = v.takimlar[id]; return t ? (t.a || id) : id; }
  function yarisAdi(v, tur) { for (var i = 0; i < v.yarislar.length; i++) { if (v.yarislar[i].t === tur) { return v.yarislar[i].ad; } } return L("Tur ", "Round ") + tur; }
  function sirala(o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); }
  // E3 (TR/EN): kart metinleri seçili dilde (RUDil yoksa — Node testleri, v3 — Türkçe). Hesap ve kart anahtarları (tip/kat) dilden bağımsız.
  function EN() { try { return !!(kok && kok.RUDil && kok.RUDil.dil() === "en"); } catch (e) { return false; } }
  function L(tr, en) { return EN() ? en : tr; }
  function n1(n, a, b) { return Number(n) === 1 ? a : b; }
  function pt(n) { return L(sayiYaz(n) + " puan", sayiYaz(n) + n1(n, " point", " points")); }
  function sayiYaz(n) { return (Math.round(n * 10) / 10).toLocaleString(EN() ? "en-GB" : "tr-TR"); }

  // --- temel sayımlar ---
  function sayimlar(v) {
    var gal = {}, pod = {}, pole = {}, hiz = {}, spP = {}, poleKazandi = 0, poleVar = 0;
    v.sonuc.forEach(function (s) {
      var kazanan = null;
      s.p.forEach(function (x) {
        if (x[3] === 1) { gal[x[0]] = (gal[x[0]] || 0) + 1; kazanan = x[0]; }
        if (x[3] && x[3] <= 3) { pod[x[0]] = (pod[x[0]] || 0) + 1; }
      });
      if (s.pole) { pole[s.pole] = (pole[s.pole] || 0) + 1; poleVar++; if (s.pole === kazanan) { poleKazandi++; } }
      if (s.hizli) { hiz[s.hizli] = (hiz[s.hizli] || 0) + 1; }
      (s.sp || []).forEach(function (x) { spP[x[0]] = (spP[x[0]] || 0) + (x[2] || 0); });
    });
    return { gal: gal, pod: pod, pole: pole, hiz: hiz, spP: spP, poleKazandi: poleKazandi, poleVar: poleVar };
  }

  // --- liderlik: her turdan sonra puan lideri (resmî sıra 1) ---
  function liderlik(v) {
    var l = v.puanP.map(function (t) { var b = t.filter(function (x) { return x[2] === 1; })[0] || t[0]; return b ? b[0] : null; });
    var degisim = 0, farkli = {}, enUzun = null, bas = 0;
    for (var i = 0; i < l.length; i++) {
      if (l[i]) { farkli[l[i]] = 1; }
      if (i > 0 && l[i] !== l[i - 1]) { degisim++; bas = i; }
      var uz = i - bas + 1;
      if (!enUzun || uz > enUzun.tur) { enUzun = { id: l[i], tur: uz, basTur: v.sonuc[bas].t, sonTur: v.sonuc[i].t }; }
    }
    return { liste: l, degisim: degisim, farkliLider: Object.keys(farkli).length, enUzun: enUzun };
  }

  // --- şampiyonluk kesinleşme (yalnız kural tanımlı + puanı sonuçlardan toplanabilen sezonlar). Eşitlik ihtimali "kesin" sayılmaz. ---
  function kalanMax(v, sonrakiIndeks) {
    var k = v.kural, m = 0, s = 0, gp = 0;
    for (var i = sonrakiIndeks; i < v.yarislar.length; i++) {
      var y = v.yarislar[i], oz = k.ozel && k.ozel[v.sezon + "-" + y.t];
      m += oz || k.gp; gp++;
      if (y.sprint && k.sprint) { m += k.sprint; s++; }
    }
    return { puan: m, yaris: gp, sprint: s };
  }
  function kesinlesme(v) {
    if (!v.kural || !v.kapsam || !v.kapsam.kesinlesme || !v.puanP.length) { return null; }
    var bitenSay = v.sonuc.length, sonuc = null;
    for (var i = 0; i < bitenSay; i++) {
      var t = v.puanP[i], lid = t.filter(function (x) { return x[2] === 1; })[0] || t[0];
      var yIdx = v.yarislar.map(function (y) { return y.t; }).indexOf(v.sonuc[i].t);
      var km = kalanMax(v, yIdx + 1);
      var rakip = t.filter(function (x) { return x[0] !== lid[0]; });
      var acik = rakip.filter(function (x) { return lid[1] - x[1] <= km.puan; });      // eşitlik dahil: hâlâ yakalayabilir
      if (!acik.length) { sonuc = { tur: v.sonuc[i].t, yaris: yarisAdi(v, v.sonuc[i].t), id: lid[0], kalanYaris: km.yaris, kalanSprint: km.sprint }; break; }
    }
    var sonT = son(v.puanP), lider = sonT.filter(function (x) { return x[2] === 1; })[0] || sonT[0];
    var kmS = kalanMax(v, v.yarislar.map(function (y) { return y.t; }).indexOf(son(v.sonuc).t) + 1);
    var sansli = sonT.filter(function (x) { return x[0] !== lider[0] && lider[1] - x[1] <= kmS.puan; }).map(function (x) { return x[0]; });
    var ikinci = sonT.filter(function (x) { return x[0] !== lider[0]; })[0] || null;
    return { kesinlesti: sonuc, lider: lider[0], fark: ikinci ? lider[1] - ikinci[1] : null, ikinci: ikinci ? ikinci[0] : null,
             kalan: kmS, halaSansli: sansli };
  }

  // --- en büyük geri dönüş (grid → bitiş; yalnız grid kapsamı tam sezonlar, sınıflandırılmış bitiriş) ---
  function geriDonus(v) {
    if (!v.kapsam || !v.kapsam.grid) { return null; }
    var en = null;
    v.sonuc.forEach(function (s) {
      s.p.forEach(function (x) {
        if (!x[2] || !x[3]) { return; }
        var k = x[2] - x[3];
        if (k > 0 && (!en || k > en.kazanc)) { en = { id: x[0], tur: s.t, yaris: yarisAdi(v, s.t), grid: x[2], bitis: x[3], kazanc: k }; }
      });
    });
    return en;
  }

  function hesapla(v) {
    if (!v || !v.puanP || !v.puanP.length) { return null; }
    var sy = sayimlar(v), ld = liderlik(v), ks = kesinlesme(v), gd = geriDonus(v);
    var sonP = son(v.puanP), sonT = son(v.puanT) || [];
    var p1 = sonP.filter(function (x) { return x[2] === 1; })[0] || sonP[0], p2 = sonP.filter(function (x) { return x[2] === 2; })[0] || sonP[1];
    var t1 = sonT.filter(function (x) { return x[2] === 1; })[0] || sonT[0] || null, t2 = sonT.filter(function (x) { return x[2] === 2; })[0] || sonT[1] || null;
    var bitti = v.durum === "BITTI";
    var galS = sirala(sy.gal), kazananSay = galS.length;
    var o = {
      sezon: v.sezon, durum: v.durum, rozet: v.rozet, bitenYaris: v.sonuc.length, toplamYaris: v.yarislar.length,
      pilot1: { id: p1[0], puan: p1[1], galibiyet: sy.gal[p1[0]] || 0, podyum: sy.pod[p1[0]] || 0, pole: sy.pole[p1[0]] || 0, fark: p2 ? p1[1] - p2[1] : null, ikinci: p2 ? p2[0] : null },
      takim1: t1 ? { id: t1[0], puan: t1[1], fark: t2 ? t1[1] - t2[1] : null, ikinci: t2 ? t2[0] : null } : null,
      kazananSay: kazananSay, enCokGalibiyet: galS[0] ? { id: galS[0][0], sayi: galS[0][1] } : null,
      liderlik: ld, kesinlesme: ks, geriDonus: gd,
      pole: sy.poleVar ? { kazandi: sy.poleKazandi, toplam: sy.poleVar } : null,
      hizliTur: v.kapsam && v.kapsam.hizli ? (sirala(sy.hiz)[0] ? { id: sirala(sy.hiz)[0][0], sayi: sirala(sy.hiz)[0][1] } : null) : null,
      sprint: v.kapsam && v.kapsam.sprint && Object.keys(sy.spP).length ? (function () { var s = sirala(sy.spP)[0]; return { sayi: v.sonuc.filter(function (x) { return x.sp; }).length, id: s[0], puan: s[1] }; })() : null
    };
    o.kartlar = kartlar(v, o, bitti);
    return o;
  }

  // --- hikâye kartları (yalnız ölçülebilir olgu; oncelik küçük = Hızlı Bakış'ta önce) ---
  function kartlar(v, o, bitti) {
    var K = [];
    var p = o.pilot1;
    var kesin = o.kesinlesme && o.kesinlesme.kesinlesti && o.kesinlesme.kesinlesti.id === p.id;
    K.push({ tip: "sampiyon", kat: "puan", oncelik: 1, ust: bitti ? L("PİLOTLAR ŞAMPİYONU", "DRIVERS' CHAMPION") : (kesin ? L("ŞAMPİYON (KESİNLEŞTİ)", "CHAMPION (DECIDED)") : L("ŞAMPİYONA LİDERİ", "CHAMPIONSHIP LEADER")),
      baslik: adi(v, p.id), deger: pt(p.puan), pilot: p.id,
      alt: L(p.galibiyet + " galibiyet · " + p.podyum + " podyum", p.galibiyet + n1(p.galibiyet, " win · ", " wins · ") + p.podyum + n1(p.podyum, " podium", " podiums")) + (p.ikinci != null && p.fark != null ? " · " + L(soyadi(v, p.ikinci) + "'den " + sayiYaz(p.fark) + " puan önde", pt(p.fark) + " ahead of " + soyadi(v, p.ikinci)) : "") });
    if (o.kesinlesme && o.kesinlesme.kesinlesti) {
      var k = o.kesinlesme.kesinlesti;
      K.push({ tip: "kesinlesme", kat: "senaryo", oncelik: 2, ust: L("ŞAMPİYONLUK KESİNLEŞTİ", "TITLE DECIDED"), baslik: k.yaris, deger: k.kalanYaris ? L(k.kalanYaris + " yarış kala", "with " + k.kalanYaris + n1(k.kalanYaris, " race", " races") + " to go") : L("son yarışta", "at the final race"),
        pilot: k.id, alt: L(soyadi(v, k.id) + ", " + k.tur + ". turdan sonra hiçbir rakibin matematiksel şansı kalmadı" + (k.kalanSprint ? " (" + k.kalanSprint + " sprint dahil)" : "") + ".",
                         "After round " + k.tur + ", no rival could mathematically catch " + soyadi(v, k.id) + (k.kalanSprint ? " (including " + k.kalanSprint + n1(k.kalanSprint, " sprint", " sprints") + ")" : "") + ".") });
    } else if (o.kesinlesme && !bitti) {
      var s = o.kesinlesme;
      K.push({ tip: "kesinlesme", kat: "senaryo", oncelik: 2, ust: L("ŞAMPİYONLUK HESABI", "TITLE MATHS"), baslik: L("Henüz kesinleşmedi", "Not decided yet"), deger: L("en çok " + s.kalan.puan + " puan kaldı", "up to " + s.kalan.puan + " points left"),
        alt: L(soyadi(v, s.lider) + " " + (s.fark != null ? sayiYaz(s.fark) + " puan önde. " : "") + s.halaSansli.length + " pilotun matematiksel şansı var (eşitlik ihtimali dahil).",
               soyadi(v, s.lider) + (s.fark != null ? " leads by " + pt(s.fark) + ". " : ". ") + s.halaSansli.length + n1(s.halaSansli.length, " driver still has", " drivers still have") + " a mathematical chance (including a tie).") });
    }
    if (o.takim1) {
      K.push({ tip: "takim", kat: "puan", oncelik: 3, ust: bitti ? L("TAKIMLAR ŞAMPİYONU", "CONSTRUCTORS' CHAMPION") : L("TAKIMLAR LİDERİ", "CONSTRUCTORS' LEADER"), baslik: takimAdi(v, o.takim1.id), deger: pt(o.takim1.puan), takim: o.takim1.id,
        alt: o.takim1.ikinci ? L(takimAdi(v, o.takim1.ikinci) + "'den " + sayiYaz(o.takim1.fark) + " puan önde", pt(o.takim1.fark) + " ahead of " + takimAdi(v, o.takim1.ikinci)) : "" });
    }
    var ld = o.liderlik;
    if (ld && ld.enUzun) {
      K.push({ tip: "liderlik", kat: "hikaye", oncelik: 4, ust: L("LİDERLİK", "THE LEAD"), baslik: ld.degisim ? L(ld.degisim + " kez el değiştirdi", "Changed hands " + ld.degisim + n1(ld.degisim, " time", " times")) : L("Lider hiç değişmedi", "The leader never changed"), deger: L(ld.farkliLider + " farklı lider", ld.farkliLider + n1(ld.farkliLider, " leader", " different leaders")),
        pilot: ld.enUzun.id, alt: L("En uzun liderlik serisi: " + soyadi(v, ld.enUzun.id) + ", " + ld.enUzun.tur + " yarış (" + ld.enUzun.basTur + "–" + ld.enUzun.sonTur + ". tur).", "Longest spell in the lead: " + soyadi(v, ld.enUzun.id) + ", " + ld.enUzun.tur + n1(ld.enUzun.tur, " race", " races") + " (rounds " + ld.enUzun.basTur + "–" + ld.enUzun.sonTur + ").") });
    }
    if (o.enCokGalibiyet) {
      K.push({ tip: "kazananlar", kat: "hikaye", oncelik: 5, ust: L("KAZANANLAR", "WINNERS"), baslik: L(o.kazananSay + " farklı kazanan", o.kazananSay + n1(o.kazananSay, " winner", " different winners")), deger: L(o.bitenYaris + " yarışta", "in " + o.bitenYaris + n1(o.bitenYaris, " race", " races")),
        pilot: o.enCokGalibiyet.id, alt: L("En çok galibiyet: ", "Most wins: ") + soyadi(v, o.enCokGalibiyet.id) + " (" + o.enCokGalibiyet.sayi + ")." });
    }
    if (o.geriDonus) {
      var g = o.geriDonus;
      K.push({ tip: "geridonus", kat: "hikaye", oncelik: 6, ust: L("EN BÜYÜK GERİ DÖNÜŞ", "BIGGEST COMEBACK"), baslik: soyadi(v, g.id) + " · " + g.yaris, deger: L("+" + g.kazanc + " sıra", "+" + g.kazanc + n1(g.kazanc, " place", " places")),
        pilot: g.id, alt: L(g.grid + ". sıradan başladı, " + g.bitis + ". bitirdi.", "Started P" + g.grid + ", finished P" + g.bitis + ".") });
    }
    if (o.pole) {
      var oran = Math.round(100 * o.pole.kazandi / o.pole.toplam);
      K.push({ tip: "pole", kat: "analiz", oncelik: 7, ust: L("POLE'DEN GALİBİYET", "WINS FROM POLE"), baslik: L("%" + oran, oran + "%"), deger: o.pole.kazandi + " / " + o.pole.toplam + L(" yarış", " races"),
        alt: L("Pole pozisyonundan başlayan pilotun yarışı kazandığı yarışlar.", "Races won by the driver starting from pole position.") });
    }
    if (o.sprint) {
      K.push({ tip: "sprint", kat: "analiz", oncelik: 8, ust: "SPRINT", baslik: o.sprint.sayi + L(" sprint", n1(o.sprint.sayi, " sprint", " sprints")), deger: pt(o.sprint.puan),
        pilot: o.sprint.id, alt: L("Sprintlerde en çok puan: ", "Most sprint points: ") + soyadi(v, o.sprint.id) + "." });
    }
    if (o.hizliTur) {
      K.push({ tip: "hizli", kat: "telemetri", oncelik: 9, ust: L("EN HIZLI TURLAR", "FASTEST LAPS"), baslik: soyadi(v, o.hizliTur.id), deger: L(o.hizliTur.sayi + " kez", o.hizliTur.sayi + n1(o.hizliTur.sayi, " time", " times")),
        pilot: o.hizliTur.id, alt: L("Yarışın en hızlı turunu en çok atan pilot.", "The driver who set the race's fastest lap most often.") });
    }
    return K.sort(function (a, b) { return a.oncelik - b.oncelik; });
  }

  // --- hareketli puan grafiği: tur indeksine göre ilk N (resmî sıra) ---
  function grafikKare(v, tur, tip, n) {
    var t = (tip === "takim" ? v.puanT : v.puanP)[tur];
    if (!t) { return []; }
    return t.slice().sort(function (a, b) { return (a[2] || 999) - (b[2] || 999); }).slice(0, n || 10)
      .map(function (x) { return { id: x[0], puan: x[1], sira: x[2], ad: tip === "takim" ? takimAdi(v, x[0]) : soyadi(v, x[0]) }; });
  }

  var API = { hesapla: hesapla, grafikKare: grafikKare, kesinlesme: kesinlesme, liderlik: liderlik, kalanMax: kalanMax, adi: adi, soyadi: soyadi, takimAdi: takimAdi, yarisAdi: yarisAdi, _sayiYaz: sayiYaz };
  if (typeof module === "object" && module.exports) { module.exports = API; } else { kok.SezonOzeti = API; }
})(typeof window !== "undefined" ? window : this);
