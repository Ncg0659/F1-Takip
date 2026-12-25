/* A3.2 — Form ve pozisyon analizi (Grafik sekmesi, Sezon Analiz Merkezi'nin devamı).
   Bölümler: Son 5 yarış formu · Start → Bitiş (tek kompakt tablo) · Pole → Galibiyet · DNF/DNS/DSQ.
   VERİ: yalnızca A3.1'in zaten yüklediği model (AnalizMerkezi._durum) ve A2 SezonVeri'den gelen pole haritası. YENİ AĞ ÇAĞRISI YOKTUR.
   HESAP: sezon-hesap-a32.js (saf). GÖRSEL: HTML/CSS çubuk ve kutular (Chart.js yok, CDN yok).
   ENTEGRASYON: A3.1'in olay kancasına (AnalizMerkezi.dinle) abone olur; A3.1 bölümlerini yeniden yazmaz, yalnızca yanlarına yeni bölümler ekler.
   Pilot seçimi A3.1 ile ORTAKTIR (AnalizMerkezi.secim / secimYaz; aynı tercih anahtarı). Yeni tercih anahtarı yoktur.
   A3.1 yoksa ya da bozuksa bu dosya hiçbir şey yapmaz. */
(function () {
  "use strict";
  var AM = window.AnalizMerkezi, HA = window.SezonHesapA32, F = window.F1UI;
  if (!AM || !AM.dinle || !AM.secim || !AM.secimYaz || !HA) { return; }
  var S = AM._durum;
  var C = { model: null, poleKod: undefined, h: null, p: null, sonTakim: {} };
  var AC = { net: false, pole: false, dnf: false };          // "Tümünü göster" durumu (yalnızca bellekte; kalıcı tercih değil)
  var ILK = { net: 10, pole: 8, dnf: 10 };
  var odak = false, planli = false, bagli = false;

  function esc(x) { return F && F.esc ? F.esc(x) : String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; }); }
  function kok() { return document.getElementById("a3-merkez"); }
  function soz(k) { try { return window.ICERIK && ICERIK.sozluk && ICERIK.sozluk.terimler[k] || null; } catch (e) { return null; } }
  // A2'nin ⓘ düğmesiyle aynı işaretleme: tıklamayı A2'nin belge düzeyindeki dinleyicisi sözlük penceresine bağlar
  function bilgi(k) { var t = soz(k); if (!t) { return ""; } var e = ""; try { e = window.Ogren && Ogren.etiket ? Ogren.etiket(k) : ""; } catch (x) { e = ""; } e = e || t.ad + " nedir?"; return "<button type='button' class='a2-i' data-terim='" + k + "' aria-haspopup='dialog' aria-label='" + esc(e) + "' title='" + esc(e) + "'></button>"; }

  function kod(id) { var p = S.model.pilotlar[id]; return p ? p.k : id; }
  function soyad(id) { var p = S.model.pilotlar[id]; return p ? p.a.split(" ").slice(-1)[0] : id; }
  function takimAd(tid) { return S.model.takimlar[tid] || tid; }
  function takimKey(tid) { var t = F && F.takimTemasi ? F.takimTemasi(takimAd(tid)) : null; return t ? t.key : "diger"; }
  function renk(id) { return "var(--a3-c-" + takimKey(C.sonTakim[id]) + ")"; }
  function rozet(id) { return F && F.takimRozeti && C.sonTakim[id] ? F.takimRozeti(takimAd(C.sonTakim[id])) : ""; }

  // ---- hesap (model/pole değişince bir kez) ----
  function hesap() {
    if (C.model === S.model && C.poleKod === S.poleKod && C.h) { return C; }
    C.model = S.model; C.poleKod = S.poleKod;
    C.h = HA.hesapla(S.model, 5);
    C.p = HA.poleDonusumu(S.model, S.poleKod || null);
    C.sonTakim = {};
    HA.yarisTurlari(S.model).concat(Object.keys(S.model.turlar).map(Number)).sort(function (a, b) { return a - b; }).forEach(function (n) {
      var t = S.model.turlar[n]; if (!t) { return; }
      ["yaris", "sprint"].forEach(function (a) { (t[a] || []).forEach(function (r) { C.sonTakim[r.p] = r.t; }); });
    });
    return C;
  }
  function bilgiPilot(id) {
    return C.h.pilot[id] || { id: id, yarisSayisi: C.h.yarisSayisi, katildi: 0, sin: 0, dnf: 0, dns: 0, dsq: 0, diger: 0, haric: { grid0: 0, yok: C.h.yarisSayisi },
                              ornek: { n: 0, ortStart: null, ortBitis: null, net: 0 }, form: [], form5Puan: 0 };
  }

  // E3 (TR/EN): ekran metinleri seçili dilde (v3 hep Türkçe). Yeniden çizim: A3.1 "ciz" bildirimi (dil değişince analiz-merkezi.js tetikler)
  function T(tr, en) { return window.RUDil ? RUDil.L(tr, en) : tr; }
  function n1(n, a, b) { return Number(n) === 1 ? a : b; }
  // ---- biçim ----
  function net(n) { return n > 0 ? "+" + n : String(n); }
  function o1(x) { return x == null ? "—" : x.toFixed(1); }
  function yuzde(w, n) { return n > 0 ? T("%" + (Math.round(w / n * 1000) / 10), (Math.round(w / n * 1000) / 10) + "%") : "—"; }
  function adlar(ids) { var a = ids.slice(0, 3).map(function (id) { return esc(soyad(id)); }).join(" · "); return a + (ids.length > 3 ? " +" + (ids.length - 3) : ""); }
  function ornekMetni(a) { return a.ornek.n + " / " + a.yarisSayisi; }
  function haricMetni(a) {
    var p = [];
    if (a.dnf) { p.push(a.dnf + " DNF"); } if (a.dns) { p.push(a.dns + " DNS"); } if (a.dsq) { p.push(a.dsq + " DSQ"); }
    if (a.diger) { p.push(a.diger + T(" diğer sonuç", n1(a.diger, " other result", " other results"))); } if (a.haric.grid0) { p.push(a.haric.grid0 + T(" pit çıkışı (grid 0)", " pit-lane start (grid 0)")); } if (a.haric.yok) { p.push(a.haric.yok + T(" yarışmadı", " did not race")); }
    return p.length ? T("Örneklem dışı: ", "Excluded: ") + p.join(", ") : T("Tüm yarışlar örneklemde", "All races included");
  }
  function pilotBas(id) { return "<header class='a32-bas'><span class='a32-kod'>" + esc(kod(id)) + "</span><span class='a32-ad' lang='en'>" + esc(soyad(id)) + "</span>" + rozet(id) + "</header>"; }

  // ---- seçici (A3.1 ile ortak seçim) ----
  function secici() {
    var sec = AM.secim(), dolu = sec.length >= AM.maksSecim;
    var chips = sec.map(function (id) {
      return "<span class='a3-chip' style='--c:" + renk(id) + "'><span class='a32-chip-ad'><i class='a3-nokta'></i>" + esc(kod(id)) + "</span>" +
             "<button type='button' class='a3-chip-x' data-a32-cikar data-id='" + esc(id) + "' aria-label='" + esc(T(soyad(id) + " kartlardan çıkar", "Remove " + soyad(id) + " from the cards")) + "'>×</button></span>";
    }).join("");
    var kalan = S.sira.filter(function (id) { return sec.indexOf(id) < 0; });
    var secenek = "<option value=''>" + (dolu ? T("En çok " + AM.maksSecim + " seçim", "Up to " + AM.maksSecim + " selections") : T("+ Pilot ekle", "+ Add driver")) + "</option>" +
      kalan.map(function (id) { return "<option value='" + esc(id) + "'>" + esc(kod(id) + " · " + soyad(id)) + "</option>"; }).join("");
    return "<div class='a3-chipler'>" + chips + "<select class='a3-ekle' data-a32-ekle aria-label='" + T("Pilot ekle", "Add driver") + "'" + (dolu ? " disabled" : "") + ">" + secenek + "</select></div>";
  }

  // ---- 1) SON 5 FORM ----
  function kutu(f) {
    var yarisAd = S.model.turlar[f.tur] ? S.model.turlar[f.tur].ad : "";
    var bas = T("Tur ", "Round ") + f.tur + (yarisAd ? " · " + yarisAd : "") + ": ", sinif, yaz, uzun, yuk = 0;
    if (f.durum === "SIN") {
      sinif = f.poz <= 3 ? "pod" : (f.poz <= 10 ? "nor" : "dus"); yaz = "P" + f.poz; uzun = "P" + f.poz + " · " + f.puan + T(" puan", n1(f.puan, " point", " points"));
      yuk = Math.max(8, Math.round((22 - Math.min(f.poz, 22)) / 21 * 100));
    }
    else if (f.durum === "DNF") { sinif = "dnf"; yaz = "DNF"; uzun = T("DNF (yarışı bitiremedi)", "DNF (did not finish)"); }
    else if (f.durum === "DNS") { sinif = "dns"; yaz = "DNS"; uzun = T("DNS (yarışa başlamadı)", "DNS (did not start)"); }
    else if (f.durum === "DSQ") { sinif = "dsq"; yaz = "DSQ"; uzun = T("DSQ (diskalifiye)", "DSQ (disqualified)"); }
    else if (f.durum === "YOK") { sinif = "yok"; yaz = "—"; uzun = T("yarışta yer almadı", "did not take part"); }
    else { sinif = "yok"; yaz = "?"; uzun = T("sonuç sınıflandırılamadı", "result could not be classified"); }
    return { html: "<li class='a32-k a32-k-" + sinif + "' title='" + esc(bas + uzun) + "'><span class='a32-kt'>T" + f.tur + "</span><b class='a32-kd'>" + esc(yaz) + "</b>" +
                   "<span class='a32-bar' aria-hidden='true'><i style='height:" + yuk + "%'></i></span></li>", metin: T("Tur ", "Round ") + f.tur + " " + uzun };
  }
  function formKart(id) {
    var a = bilgiPilot(id), ks = a.form.map(kutu);
    var gövde = ks.length
      ? "<ol class='a32-kutular' aria-label='" + T("Son " + ks.length + " ana yarış, eskiden yeniye: ", "Last " + ks.length + " main races, oldest to newest: ") + esc(ks.map(function (k) { return k.metin; }).join("; ")) + "'>" + ks.map(function (k) { return k.html; }).join("") + "</ol>" +
        "<p class='a32-alt'>" + T("Bu " + ks.length + " yarışta ana yarış puanı: ", "Main race points in these " + ks.length + " races: ") + "<b>" + a.form5Puan + "</b></p>"
      : "<p class='a3-bos'>" + T("Henüz ana yarış yok.", "No main races yet.") + "</p>";
    return "<article class='a32-kart' style='--c:" + renk(id) + "' data-a32-pilot='" + esc(id) + "'>" + pilotBas(id) + gövde + "</article>";
  }
  // Tek cümle özet: son N Grand Prix'de en çok puanı toplayan (tüm pilotlar; seçimden bağımsız). Veri yoksa gösterilmez.
  function formCumlesi() {
    var h = C.h, n = h && h.formTurlari ? h.formTurlari.length : 0; if (!h || !h.pilot || n < 2) { return ""; }
    var l = Object.keys(h.pilot).map(function (id) { return { id: id, p: Number(h.pilot[id].form5Puan) || 0 }; }).sort(function (x, y) { return y.p - x.p; });
    if (!l.length || l[0].p <= 0) { return ""; }
    var en = l.filter(function (x) { return x.p === l[0].p; }).map(function (x) { return soyad(x.id); });
    var ikinci = l.filter(function (x) { return x.p < l[0].p; })[0];
    return T("Son " + n + " Grand Prix'de en çok puanı " + (en.length === 1 ? en[0] + " topladı" : en.join(" ve ") + " topladı (eşit)") + ": " + l[0].p + " puan (sprint hariç)" +
      (ikinci && en.length === 1 ? "; ardından " + soyad(ikinci.id) + " " + ikinci.p + " puan." : "."),
      "Most points over the last " + n + " Grands Prix: " + (en.length === 1 ? en[0] : en.join(" and ") + " (tied)") + " with " + l[0].p + " points (sprints excluded)" +
      (ikinci && en.length === 1 ? "; followed by " + soyad(ikinci.id) + " on " + ikinci.p + "." : "."));
  }
  function formBolum() {
    var sec = AM.secim(), fc = formCumlesi();
    return "<h2>" + T("Son 5 yarış formu ", "Form over the last 5 races ") + bilgi("form") + "</h2>" + (fc ? "<p class='a3-cumle'>" + esc(fc) + "</p>" : "") +
      "<p class='a3-not'>" + T("Her pilotun son 5 ana yarıştaki bitiş sırası (soldan sağa: eskiden yeniye). Sonuçlar olduğu gibi gösterilir, sebep yorumu yapılmaz. Yüksek çubuk = öndeki sıra. Pilot seçimi puan grafiğiyle ortaktır.", "Each driver's finishing position in the last 5 main races (left to right: oldest to newest). Results are shown as they are, with no explanation of causes. A taller bar means a higher position. The driver selection is shared with the points chart.") + "</p>" +
      secici() + (sec.length ? "<div class='a32-liste'>" + sec.map(formKart).join("") + "</div>" : "<p class='a3-bos'>" + T("Kart görmek için en az bir pilot seçin.", "Select at least one driver to see the cards.") + "</p>");
  }

  // ---- 2) START → BİTİŞ — tek kompakt karşılaştırma (seçili pilotlar). Sezon net pozisyon sıralaması kaldırıldı (performans ölçüsü değildi). ----
  function sfSatir(id, secili) {
    var a = bilgiPilot(id), o = a.ornek;
    var cls = o.n ? (o.net > 0 ? "a32-up" : (o.net < 0 ? "a32-down" : "")) : "";
    return "<tr" + (secili ? " class='a32-sf-sec' style='--c:" + renk(id) + "'" : "") + " data-a32-pilot='" + esc(id) + "'><th scope='row'><span class='a32-sf-k'>" + esc(kod(id)) + "</span> <span class='a3-soluk a32-sf-a' lang='en'>" + esc(soyad(id)) + "</span></th>" +
      "<td>" + o1(o.ortStart) + "</td><td>" + o1(o.ortBitis) + "</td><td class='a32-net-d " + cls + "'>" + (o.n ? net(o.net) : "—") + "</td><td title='" + esc(haricMetni(a)) + "'>" + esc(ornekMetni(a)) + "</td></tr>";
  }
  function sfTablo(ids, secili) {
    return "<div class='a3-tablo-kap'><table class='a3-tablo a32-sf'><thead><tr><th scope='col'>" + T("Pilot", "Driver") + "</th><th scope='col'>" + T("Ort. start ", "Avg. grid ") + bilgi("ortalama-start") + "</th><th scope='col'>" + T("Ort. bitiş ", "Avg. finish ") + bilgi("ortalama-bitis") + "</th><th scope='col'>" + T("Fark ", "Diff. ") + bilgi("net-pozisyon") + "</th><th scope='col'>" + T("Yarış", "Races") + "</th></tr></thead><tbody>" +
      ids.map(function (id) { return sfSatir(id, secili); }).join("") + "</tbody></table></div>";
  }
  function sfBolum() {
    var sec = AM.secim();
    return "<h2>" + T("Start → Bitiş", "Grid → Finish") + "</h2>" +
      "<p class='a3-not'>" + T("Ana yarışta ortalama başlangıç ve bitiş sırası; fark = start − bitiş (sezon toplamı). Yalnızca sınıflandırılmış bitirilen yarışlar sayılır (sprint, DNF, DNS, DSQ, pit çıkışı hariç). Sayılar sonucu gösterir, sebebini söylemez.", "Average grid and finishing positions in main races; difference = grid − finish (season total). Only classified finishes count (sprints, DNF, DNS, DSQ and pit-lane starts excluded). The numbers show the outcome, not the reason.") + "</p>" +
      (sec.length ? sfTablo(sec, true) : "<p class='a3-bos'>" + T("Karşılaştırma için yukarıdan pilot seçin.", "Select drivers above to compare.") + "</p>") +
      "<details class='a3-detay'><summary>" + T("Tüm pilotlar (tablo)", "All drivers (table)") + "</summary>" + sfTablo(S.sira, false) + "</details>";
  }

  // ---- 3) POLE → GALİBİYET (ve ayrı ölçü: P1 start → galibiyet) ----
  function oran(baslik, ipucuK, sayi, galibiyet, yok, durum, birim) {
    var ust = "<span>" + baslik + " " + bilgi(ipucuK) + "</span>";
    if (durum) { return "<div class='a32-oran'><div class='a32-oran-bas'>" + ust + "<b>—</b></div><p class='a32-oran-alt'>" + esc(durum) + "</p></div>"; }
    if (!sayi) { return "<div class='a32-oran'><div class='a32-oran-bas'>" + ust + "<b>—</b></div><p class='a32-oran-alt'>" + esc(yok) + "</p></div>"; }
    var y = Math.round(galibiyet / sayi * 1000) / 10;
    return "<div class='a32-oran'><div class='a32-oran-bas'>" + ust + "<b>" + T("%" + y, y + "%") + "</b></div>" +
      "<div class='a32-prog' role='img' aria-label='" + T(sayi + " için " + galibiyet + " galibiyet, ", galibiyet + " " + n1(galibiyet, "win", "wins") + " from " + sayi + ", ") + yuzde(galibiyet, sayi) + "'><i style='width:" + y + "%'></i></div>" +
      "<p class='a32-oran-alt'>" + sayi + " " + birim + " · " + galibiyet + T(" galibiyet", n1(galibiyet, " win", " wins")) + "</p></div>";
  }
  function poleKart(id) {
    var d = C.p.pilot[id], poleDurum = S.pole === true ? "" : (S.pole === null ? T("Pole verisi yükleniyor", "Loading pole data") : T("Pole verisi alınamadı", "Pole data could not be loaded"));
    var notlar = [];
    if (S.pole === true && d.poleP1Degil) { notlar.push(T("Pole sahibiydi ama P1'den başlamadığı yarış: " + d.poleP1Degil + " (pole sayısına girer, P1 start sayısına girmez)", "Races on pole but not starting from P1: " + d.poleP1Degil + " (counts as a pole, not as a P1 start)")); }
    if (S.pole === true && d.p1PoleDegil) { notlar.push(T("P1'den başladı ama pole sahibi değildi: " + d.p1PoleDegil + " yarış (yalnızca P1 start sayısına girer)", "Started from P1 without being on pole: " + d.p1PoleDegil + n1(d.p1PoleDegil, " race", " races") + " (counts as a P1 start only)")); }
    return "<article class='a32-kart' style='--c:" + renk(id) + "' data-a32-pilot='" + esc(id) + "'>" + pilotBas(id) +
      oran(T("Pole → galibiyet", "Pole → win"), "pole-donusumu", d.pole, d.poleGalibiyet, T("Pole yok", "No poles"), poleDurum, T("pole", n1(d.pole, "pole", "poles"))) +
      oran(T("P1 start → galibiyet", "P1 start → win"), "pole-donusumu", d.p1Start, d.p1Galibiyet, T("P1'den başlamadı", "Never started from P1"), "", T("P1 start", n1(d.p1Start, "P1 start", "P1 starts"))) +
      (notlar.length ? "<p class='a32-oran-not'>" + notlar.map(esc).join("<br>") + "</p>" : "") + "</article>";
  }
  function poleBolum() {
    var ids = S.sira.filter(function (id) { var d = C.p.pilot[id]; return d && (d.pole > 0 || d.p1Start > 0); });
    ids = ids.map(function (id, i) { return { id: id, i: i }; }).sort(function (a, b) {
      var A = C.p.pilot[a.id], B = C.p.pilot[b.id];
      return (B.pole - A.pole) || (B.p1Start - A.p1Start) || (a.i - b.i);
    }).map(function (x) { return x.id; });
    var goster = AC.pole ? ids : ids.slice(0, ILK.pole);
    var durum = S.pole === null ? "<p class='a3-uyari' role='status'>" + T("Pole verisi yükleniyor; yalnızca P1 start gösteriliyor.", "Loading pole data; showing P1 starts only.") + "</p>"
      : (S.pole === false ? "<p class='a3-uyari' role='status'>" + T("Pole verisi alınamadı; yalnızca P1 start gösteriliyor.", "Pole data could not be loaded; showing P1 starts only.") + " <button type='button" + "' class='a3-link' data-a3-pole-yeniden>" + T("Tekrar dene", "Try again") + "</button></p>" : "");
    var ayr = S.pole === true && C.p.ayrisan.length
      ? "<p class='a3-not'>" + T("Pole sahibi ile grid P1'in farklı olduğu yarışlar: ", "Races where the pole-sitter and the P1 starter differed: ") + C.p.ayrisan.map(function (x) { return T("Tur ", "Round ") + x.tur + " (pole " + esc(x.pole ? kod(x.pole) : "?") + ", P1 start " + esc(x.grid1 ? kod(x.grid1) : "?") + ")"; }).join(", ") + ".</p>" : "";
    return "<h2>" + T("Pole → Galibiyet ", "Pole → Win ") + bilgi("pole-donusumu") + "</h2>" +
      "<p class='a3-not'>" + T("İki ayrı ölçü: <b>Pole</b> sıralamada en hızlı olmaktır; <b>P1 start</b> yarışa gridin ilk sırasından çıkmaktır. Grid cezası olduğunda ikisi farklı pilotlar olabilir, bu yüzden ayrı hesaplanır. Yalnızca ana yarışı yapılmış turlar sayılır.", "Two separate measures: <b>Pole</b> means being fastest in qualifying; <b>P1 start</b> means starting the race from the front of the grid. With a grid penalty these can be different drivers, so they are counted separately. Only rounds whose main race has taken place are counted.") + "</p>" +
      durum + ayr +
      (goster.length ? "<div class='a32-liste'>" + goster.map(poleKart).join("") + "</div>" : "<p class='a3-bos'>" + T("Henüz kayıt yok.", "Nothing recorded yet.") + "</p>") +
      (ids.length > ILK.pole ? "<button type='button' class='a3-link' data-a32-tum='pole' aria-expanded='" + AC.pole + "'>" + (AC.pole ? T("İlk " + ILK.pole + " pilotu göster", "Show top " + ILK.pole + " drivers") : T("Tümünü göster (", "Show all (") + ids.length + ")") + "</button>" : "");
  }

  // ---- 4) DNF / DNS / DSQ ----
  function dnfBolum() {
    var tp = HA.toplamDurum(C.h);
    var ids = S.sira.filter(function (id) { var a = C.h.pilot[id]; return a && (a.dnf || a.dns || a.dsq); });
    ids = ids.map(function (id, i) { return { id: id, i: i }; }).sort(function (a, b) {
      var A = C.h.pilot[a.id], B = C.h.pilot[b.id]; return ((B.dnf + B.dns + B.dsq) - (A.dnf + A.dns + A.dsq)) || (a.i - b.i);
    }).map(function (x) { return x.id; });
    var maks = 1; ids.forEach(function (id) { var a = C.h.pilot[id], t = a.dnf + a.dns + a.dsq; if (t > maks) { maks = t; } });
    var goster = AC.dnf ? ids : ids.slice(0, ILK.dnf);
    function sayac(ad, n, sinif, k) { return "<span class='a32-sayac " + sinif + (n ? "" : " sifir") + "'>" + ad + " " + (k ? bilgi(k) : "") + "<b>" + n + "</b></span>"; }
    var satirlar = goster.map(function (id) {
      var a = C.h.pilot[id], t = a.dnf + a.dns + a.dsq;
      return "<li class='a32-dr' style='--c:" + renk(id) + "' aria-label='" + esc(soyad(id) + ": " + a.dnf + " DNF, " + a.dns + " DNS, " + a.dsq + " DSQ") + "'>" +
        "<span class='a32-dk'><span class='a32-nk'>" + esc(kod(id)) + "</span><span class='a32-na'>" + esc(soyad(id)) + "</span></span>" +
        "<span class='a32-say'>" + sayac("DNF", a.dnf, "dnf", "") + sayac("DNS", a.dns, "dns", "") + sayac("DSQ", a.dsq, "dsq", "") + "</span>" +
        "<span class='a32-dbar' aria-hidden='true'><i style='width:" + Math.round(t / maks * 100) + "%'></i></span></li>";
    }).join("");
    return "<h2>DNF · DNS · DSQ " + bilgi("dnf") + "</h2>" +
      "<p class='a3-not'>" + T("Pilot bazında üç durum ayrı sayılır. Nedenler (teknik arıza, kaza vb.) ayrılmaz ve tahmin edilmez. Bu yarışlar Ortalama Start, Ortalama Bitiş ve Net Pozisyon hesabına girmez. DNF: yarışı bitiremedi; DNS: başlayamadı; DSQ: diskalifiye ", "The three outcomes are counted separately for each driver. Causes (technical failure, crash, etc.) are not split out or guessed. These races are excluded from average grid, average finish and net positions. DNF: did not finish; DNS: did not start; DSQ: disqualified ") + bilgi("dns-dsq") + "</p>" +
      "<p class='a32-toplam'>" + T("Sezon toplamı (", "Season total (") + C.h.yarisSayisi + T(" yarış): ", n1(C.h.yarisSayisi, " race): ", " races): ")) + "<b>" + tp.dnf + "</b> DNF · <b>" + tp.dns + "</b> DNS · <b>" + tp.dsq + "</b> DSQ" + (tp.diger ? " · " + tp.diger + T(" diğer sonuç", n1(tp.diger, " other result", " other results")) : "") + "</p>" +
      (ids.length ? "<ul class='a32-dnf'>" + satirlar + "</ul>" : "<p class='a3-bos'>" + T("Henüz DNF, DNS veya DSQ kaydı yok.", "No DNF, DNS or DSQ recorded yet.") + "</p>") +
      (ids.length > ILK.dnf ? "<button type='button' class='a3-link' data-a32-tum='dnf' aria-expanded='" + AC.dnf + "'>" + (AC.dnf ? T("İlk " + ILK.dnf + " pilotu göster", "Show top " + ILK.dnf + " drivers") : T("Tümünü göster (", "Show all (") + ids.length + ")") + "</button>" : "");
  }

  // ---- özet kartı ----
  function takimR(ids) {
    var gor = {}, h = [];
    (ids || []).slice(0, 3).forEach(function (id) { var t = C.sonTakim[id]; if (t && !gor[t]) { gor[t] = 1; h.push(rozet(id)); } });
    return h.length ? "<span class='a3-oz-takim'>" + h.join(" ") + "</span>" : "";
  }
  function ozetKarti(k) {   // "EN ÇOK POZİSYON KAZANAN" kaldırıldı (net pozisyon performans ölçüsü değil); eski kalıntıyı temizle
    var kap = k.querySelector("[data-a3-ozet]"); if (!kap) { return; }
    var eski = kap.querySelector("[data-a32-oz]"); if (eski && eski.parentNode) { eski.parentNode.removeChild(eski); }
    kap.classList.remove("a32-5");
  }

  // ---- yerleştirme ----
  function bolum(k, id, oncekiId) {
    var el = k.querySelector("#" + id);
    if (!el) {
      var ref = k.querySelector("#" + oncekiId); if (!ref) { return null; }
      el = document.createElement("section"); el.id = id; el.className = "a3-kart a32-bolum"; el.setAttribute("data-a32", "1");
      ref.parentNode.insertBefore(el, ref.nextSibling);
    }
    return el;
  }
  function yenile() {
    planli = false;
    var k = kok();
    if (!k || S.durum !== "hazir" || !S.model || !k.querySelector("#a3-pilot")) { return; }
    hesap();
    var form = bolum(k, "a32-form", "a3-pilot"), sf = bolum(k, "a32-sf", "a32-form"), pole = bolum(k, "a32-pole", "a3-wpp"), dnf = bolum(k, "a32-dnf", "a3-takim");
    if (form) { form.innerHTML = formBolum(); }
    if (sf) { sf.innerHTML = sfBolum(); }
    if (pole) { pole.innerHTML = poleBolum(); }
    if (dnf) { dnf.innerHTML = dnfBolum(); }
    ozetKarti(k);
    if (odak) {
      odak = false;
      var s = k.querySelector("#a32-form [data-a32-ekle]"); if (s && !s.disabled) { s.focus(); }
    }
  }
  function planla() { if (planli) { return; } planli = true; Promise.resolve().then(yenile); }

  // ---- etkileşim ----
  function olaylar(k) {
    if (bagli) { return; } bagli = true;
    k.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null; if (!b) { return; }
      if (b.hasAttribute("data-a32-cikar")) {
        var id = b.getAttribute("data-id"); odak = true;
        AM.secimYaz(AM.secim().filter(function (x) { return x !== id; })); return;
      }
      if (b.hasAttribute("data-a32-tum")) { var g = b.getAttribute("data-a32-tum"); AC[g] = !AC[g]; planla(); }
    });
    k.addEventListener("change", function (e) {
      var s = e.target; if (!s || !s.hasAttribute || !s.hasAttribute("data-a32-ekle")) { return; }
      var id = s.value; if (!id || AM.secim().indexOf(id) >= 0) { return; }
      odak = true; AM.secimYaz(AM.secim().concat([id]));
    });
  }

  function baslat() {
    var k = kok(); if (!k) { return; }
    olaylar(k);
    AM.dinle(function () { planla(); });
    if (AM.durum() === "hazir") { planla(); }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", baslat); } else { baslat(); }
})();
