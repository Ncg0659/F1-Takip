/* YARIŞI KAÇIRDIYSAN v2 — SAF HESAP KATMANI (DOM/ağ/depolama YOK; Node'da test edilir).
   A6'nın (yaris-ozet-hesap.js) sonuç özetini DEĞİŞTİRMEZ; üzerine, OpenF1 historical katmanlarından gelen HAZIR verilerle kısa, deterministik, ölçülebilir özet ekler.
   Kaynaklar (yalnızca mevcut hesap katmanları): RaceControl (olaylar/ozet), LapsHesap, OvertakesHesap, PitHesap, SeansHavaHesap.
   Veri yoksa ilgili madde hiç üretilmez (placeholder yok). Nedensel/yorum dili YOK: yalnızca "N kayıt", süre, sayı. "Geçiş" yerine "geçiş kaydı".
   Girdi: { rc, laps, ovt, pit, hava } — her biri ilgili Veri.yukle()/oku() sonucu ({durum:"ok", ...}) ya da null.
   Çıktı: { var, hizliTur, kartlar:[{anahtar, etiket, satirlar:[string], not?}], detay:{olaylar, gecis, pit, hava, tur} }  (hepsi düz metin/sayı; arayüz kaçışlar) */
(function (kok) {
  "use strict";
  function K(ad, dosya) { return kok && kok[ad] ? kok[ad] : (typeof require !== "undefined" ? require(dosya) : null); }
  var RC = K("RaceControl", "./race-control.js"), LH = K("LapsHesap", "./laps-veri.js"), OH = K("OvertakesHesap", "./overtakes-veri.js"),
      PH = K("PitHesap", "./pit-veri.js"), HH = K("SeansHavaHesap", "./seans-hava-veri.js");
  var KRITIK_TIPLER = { RED_FLAG: 1, SESSION_RESUMED: 1, SAFETY_CAR: 1, VSC: 1, PENALTY: 1, CHEQUERED: 1, RESTART: 1 };
  var MAKS_OLAY = 12;
  // E3 (TR/EN): metinler seçili dilde (RUDil yoksa — Node testleri, v3 — Türkçe)
  function L(tr, en) { try { return kok && kok.RUDil && kok.RUDil.L ? kok.RUDil.L(tr, en) : tr; } catch (e) { return tr; } }
  function kay(n, tr, en1, enN) { return n + " " + L(tr, n === 1 ? en1 : enN); }

  function ok(x) { return !!(x && x.durum === "ok"); }
  // driver_number → kod: laps/ovt/pit isimler + Race Control olay sürücüleri (kod mesajdan). Bilinmeyen: "#no"
  function isimHaritasi(g) {
    var m = {};
    [g.laps, g.ovt, g.pit].forEach(function (k) { if (ok(k) && k.isimler) { Object.keys(k.isimler).forEach(function (n) { if (k.isimler[n] && k.isimler[n].kod && !m[n]) { m[n] = k.isimler[n].kod; } }); } });
    if (ok(g.rc)) { (g.rc.olaylar || []).forEach(function (e) { (e.drivers || []).forEach(function (d) { if (d.kod && !m[d.no]) { m[d.no] = d.kod; } }); }); }
    return m;
  }
  function kod(m, no) { return no == null ? "?" : (m[no] || "#" + no); }
  function sayiMetin(n, ek) { return n + " " + ek; }

  // ---- AKIŞ (Race Control) ----
  function akis(rc) {
    if (!ok(rc) || !rc.ozet) { return null; }
    var o = rc.ozet, p = [];
    if (o.kirmiziBayrak) { p.push(kay(o.kirmiziBayrak, "kırmızı bayrak kaydı", "red flag", "red flags")); }
    if (o.safetyCar) { p.push(kay(o.safetyCar, "Safety Car kaydı", "Safety Car period", "Safety Car periods")); }
    if (o.vsc) { p.push(kay(o.vsc, "VSC kaydı", "VSC period", "VSC periods")); }
    var yb = (o.yenidenBaslama || 0) + (o.restart || 0);
    if (yb) { p.push(kay(yb, "yeniden başlama kaydı", "restart", "restarts")); }
    if (o.ceza) { p.push(kay(o.ceza, "ceza kaydı", "penalty", "penalties")); }
    if (o.sariBayrak) { p.push(kay(o.sariBayrak, "sarı bayrak kaydı", "yellow flag", "yellow flags")); }
    var satirlar = p.length ? [p.join(" · ")] : [L("Kırmızı bayrak, Safety Car veya VSC kaydı yok", "No red flag, Safety Car or VSC recorded")];
    if (!o.listelenen && !o.toplam) { return null; }
    return { anahtar: "akis", etiket: L("Yarışın akışı", "How the race unfolded"), satirlar: satirlar };
  }
  function olaylar(rc) {
    if (!ok(rc)) { return null; }
    var l = RC.listelenen(rc.olaylar).filter(function (e) { return KRITIK_TIPLER[e.normalizedType]; });
    var satirlar = l.slice(0, MAKS_OLAY).map(function (e) { var s = RC.satir(e, { seansAd: L("Yarış", "Race") }); return { saat: s.saat, ikon: s.ikon, baslik: s.baslik, metin: s.metin }; });
    return { satirlar: satirlar, fazla: Math.max(0, l.length - MAKS_OLAY), sari: rc.ozet ? rc.ozet.sariBayrak || 0 : 0 };
  }

  // ---- POZİSYON HAREKETİ (Overtakes) ----
  function hareket(ovt, m) {
    if (!ok(ovt) || !ovt.gecisler || !ovt.gecisler.length) { return null; }
    var P = OH.pilotSayilari(ovt.gecisler).filter(function (x) { return x.yapilan > 0; });
    var satirlar = [L("Toplam " + ovt.gecisler.length + " geçiş kaydı", ovt.gecisler.length + (ovt.gecisler.length === 1 ? " overtake recorded" : " overtakes recorded"))].concat(P.slice(0, 2).map(function (x) { return L(kod(m, x.driverNumber) + " için " + x.yapilan + " geçiş kaydı", kod(m, x.driverNumber) + ": " + x.yapilan + (x.yapilan === 1 ? " overtake" : " overtakes")); }));
    return { anahtar: "hareket", etiket: L("Pozisyon hareketi", "Position changes"), satirlar: satirlar, not: L("OpenF1 kayıtları pit/ceza kaynaklı sıra değişimlerini de içerebilir.", "OpenF1 records may also include position changes caused by pit stops or penalties.") };
  }
  function gecisDetay(ovt, m) {
    if (!ok(ovt) || !ovt.gecisler || !ovt.gecisler.length) { return null; }
    var P = OH.pilotSayilari(ovt.gecisler);
    return { toplam: ovt.gecisler.length,
             pilotlar: P.filter(function (x) { return x.yapilan > 0; }).slice(0, 5).map(function (x) { return { kod: kod(m, x.driverNumber), yapilan: x.yapilan, yapilanGecis: x.yapilanGecis }; }),
             son: ovt.gecisler.slice(-3).map(function (e) { return { ms: e.ms, metin: kod(m, e.overtakingDriverNumber) + " → " + kod(m, e.overtakenDriverNumber), pozisyon: e.position }; }) };
  }

  // ---- PİT ----
  function pitKart(pit, m) {
    if (!ok(pit) || !pit.kayitlar || !pit.kayitlar.length) { return null; }
    var P = PH.pilotOzetleri(pit.kayitlar), ek = PH.enKisaStoplar(pit.kayitlar, 1), en = P[0];
    var satirlar = [L(pit.kayitlar.length + " pit kaydı", pit.kayitlar.length + (pit.kayitlar.length === 1 ? " pit stop" : " pit stops"))];
    if (en) { var esit = P.filter(function (x) { return x.toplamPit === en.toplamPit; }); satirlar[0] += L(" · En çok: ", " · Most: ") + esit.slice(0, 2).map(function (x) { return kod(m, x.driverNumber); }).join(", ") + (esit.length > 2 ? " +" + (esit.length - 2) : "") + " (" + en.toplamPit + ")"; }
    if (ek.length) { satirlar.push(L("En kısa kayıtlı stop: ", "Shortest recorded stop: ") + kod(m, ek[0].driverNumber) + " " + PH.stopYaz(ek[0].stopDuration)); }
    return { anahtar: "pit", etiket: L("Pit", "Pit stops"), satirlar: satirlar };
  }
  function pitDetay(pit, m) {
    if (!ok(pit) || !pit.kayitlar || !pit.kayitlar.length) { return null; }
    var P = PH.pilotOzetleri(pit.kayitlar), lane = null, stopYok = 0;
    pit.kayitlar.forEach(function (e) { if (e.laneDuration != null && (!lane || e.laneDuration > lane.laneDuration)) { lane = e; } if (e.stopDuration == null) { stopYok++; } });
    return { toplam: pit.kayitlar.length, pilotlar: P.map(function (x) { return kod(m, x.driverNumber) + " " + x.toplamPit; }),
             enKisa: PH.enKisaStoplar(pit.kayitlar, 3).map(function (x) { return { kod: kod(m, x.driverNumber), stop: PH.stopYaz(x.stopDuration) }; }),
             enUzunLane: lane ? { kod: kod(m, lane.driverNumber), lane: PH.laneYaz(lane.laneDuration), tur: lane.lapNumber } : null, stopSuresiYok: stopYok };
  }

  // ---- HAVA ----
  function havaKart(hava) {
    if (!ok(hava) || !hava.ozet || !hava.ozet.veriVar) { return null; }
    var o = hava.ozet, s = [], b = o.baslangic, e = o.bitis;
    if (o.yagis && o.yagis.olcumVar) { s.push(o.yagis.goruldu ? L("Seans içinde yağış kaydedildi", "Rain was recorded during the session") : L("Seans içinde yağış kaydı yok", "No rain recorded during the session")); }
    if (b && e && b.trackTemperature != null && e.trackTemperature != null) { s.push(b.ms === e.ms ? L("Pist sıcaklığı ", "Track temperature ") + HH.derece(b.trackTemperature) : L("Pist sıcaklığı ", "Track temperature ") + HH.derece(b.trackTemperature) + " → " + HH.derece(e.trackTemperature)); }
    else if (o.pist) { s.push(L("Pist sıcaklığı ", "Track temperature ") + HH.derece(o.pist.min) + (o.pist.min === o.pist.max ? "" : " – " + HH.derece(o.pist.max))); }
    if (b && e && b.airTemperature != null && e.airTemperature != null && b.ms !== e.ms) { s.push(L("Hava sıcaklığı ", "Air temperature ") + HH.derece(b.airTemperature) + " → " + HH.derece(e.airTemperature)); }
    if (!s.length) { return null; }
    return { anahtar: "hava", etiket: L("Hava (seans içi OpenF1 ölçümleri)", "Weather (OpenF1 in-session readings)"), satirlar: s };
  }
  function havaDetay(hava) {
    if (!ok(hava) || !hava.ozet || !hava.ozet.veriVar) { return null; }
    var o = hava.ozet;
    function olc(b) {
      if (!b) { return null; }
      var s = [];
      if (b.airTemperature != null) { s.push(L("Hava ", "Air ") + HH.derece(b.airTemperature)); }
      if (b.trackTemperature != null) { s.push(L("Pist ", "Track ") + HH.derece(b.trackTemperature)); }
      if (b.humidity != null) { s.push(L("Nem ", "Humidity ") + HH.yuzde(b.humidity)); }
      if (b.windSpeed != null) { s.push(L("Rüzgâr ", "Wind ") + HH.ruzgar(b.windSpeed)); }
      if (b.rainfall != null) { s.push(L("Yağış: ", "Rain: ") + HH.yagisYaz(b.rainfall)); }
      return { ms: b.ms, metin: s.join(" · ") };
    }
    var ayni = o.baslangic && o.bitis && o.baslangic.ms === o.bitis.ms, ek = [];
    if (o.hava) { ek.push(L("Hava ", "Air ") + HH.derece(o.hava.min) + (o.hava.min === o.hava.max ? "" : " – " + HH.derece(o.hava.max))); }
    if (o.pist) { ek.push(L("Pist ", "Track ") + HH.derece(o.pist.min) + (o.pist.min === o.pist.max ? "" : " – " + HH.derece(o.pist.max))); }
    if (o.maxRuzgar != null) { ek.push(L("En yüksek rüzgâr ", "Peak wind ") + HH.ruzgar(o.maxRuzgar)); }
    if (o.yagis && o.yagis.olcumVar) { ek.push(o.yagis.goruldu ? L("Yağış kaydı: " + o.yagis.yagisliKayit + " / " + o.yagis.kayit + " ölçüm", "Rain recorded: " + o.yagis.yagisliKayit + " / " + o.yagis.kayit + " readings") : L("Yağış kaydı yok (" + o.yagis.kayit + " ölçüm)", "No rain recorded (" + o.yagis.kayit + " readings)")); }
    return { baslangic: olc(o.baslangic), bitis: ayni ? null : olc(o.bitis), boyunca: ek };
  }

  // ---- LAPS ----
  function hizli(laps, m) {
    if (!ok(laps) || !laps.turlar || !laps.turlar.length) { return null; }
    var P = LH.pilotOzetleri(laps.turlar).filter(function (x) { return x.enHizli; });
    if (!P.length) { return null; }
    var l = P[0];
    return { kod: kod(m, l.driverNumber), sure: LH.sureYaz(l.enHizli.lapDuration), tur: l.enHizli.lapNumber,
             ilk3: P.slice(0, 3).map(function (x) { return { kod: kod(m, x.driverNumber), sure: LH.sureYaz(x.enHizli.lapDuration), tur: x.enHizli.lapNumber }; }),
             sureliTur: P.reduce(function (a, x) { return a + x.sureliTur; }, 0) };
  }

  function ozet(g) {
    g = g || {};
    var m = isimHaritasi(g), kartlar = [], a = akis(g.rc), h = hareket(g.ovt, m), p = pitKart(g.pit, m), v = havaKart(g.hava), f = hizli(g.laps, m);
    if (a) { kartlar.push(a); } if (h) { kartlar.push(h); } if (p) { kartlar.push(p); } if (v) { kartlar.push(v); }
    var d = { olaylar: olaylar(g.rc), gecis: gecisDetay(g.ovt, m), pit: pitDetay(g.pit, m), hava: havaDetay(g.hava), tur: f };
    return { var: kartlar.length > 0 || !!f, hizliTur: f ? { kod: f.kod, sure: f.sure, tur: f.tur } : null, kartlar: kartlar, detay: d };
  }

  var API = { ozet: ozet, MAKS_OLAY: MAKS_OLAY };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; }
  if (kok) { kok.YarisOzetV2Hesap = API; }
})(typeof window !== "undefined" ? window : null);
