/* YARIŞIN HİKÂYESİ v1 — tamamlanmış yarış için tek dikey olay akışı (3.1.0).
   1) SAF katman (YarisHikaye.kur; DOM/ağ/depolama YOK, Node'da test edilir): Jolpica sonuç + OpenF1 historical (race_control, pit, stints,
      position, kazananın tur başlangıçları) → deterministik, az sayıda anlamlı olay. Veri uydurulmaz; eksik veri = olay yok.
   2) VERİ katmanı (YarisHikayeVeri.yukle; tarayıcı): mevcut historical modüller (RaceControlVeri, PitVeri, LastikVeri) + aynı OpenF1 kuyruğu
      (OpenF1Veri.sirali) ile yalnız position + kazananın laps'i. Tembel (bölüm görünür olunca), tek seferlik, sezon+tur anahtarlı önbellek.
   KURALLAR (v1):
     • Pozisyon olayı yalnız: P1 değişimi · podyuma giriş/çıkış · ilk 10'a giriş/çıkış · tek turda ≥3 sıra değişimi. Aynı tur + aynı tür birleşir.
       Pit yapan pilotun pit turu ve sonraki turdaki değişimi pozisyon olayı sayılmaz (pit kartında anlatılır). ≥4 pilotun pit yaptığı turlarda
       ilk 10 / büyük değişim kartı üretilmez (pit döngüsü gürültüsü); P1/podyum değişimi kalır. En çok 8 pozisyon kartı (önem sırasıyla seçilir).
     • Pit: lider/podyum pilotu, favori pilot veya ≥3 sıra kaybettiren pit; aynı turda ≥4 pit → tek grup kartı. Pit kaybı / strateji sebebi yazılmaz.
     • Lastik: yalnız stint verisi o pite birebir eşleşirse (yeni stint pit turunda ya da bir sonraki turda başlıyorsa) "MEDIUM → HARD".
     • SC / VSC: başlangıç–bitiş tek kart (race_control). Kırmızı bayrak ve açıkça "RESUMED" yazan yeniden başlama ayrı kart. "Kime yaradı" yorumu yok.
     • DNF: yalnız sonuçta sınıflandırılmamış ("R") pilot; tamamladığı tur sayısı. Sebep yazılmaz.
     • START: pole = sıralama P1 (grid P1 ile karıştırılmaz); grid ilk 3; ilk tur sonunda lider (pozisyon verisi varsa).
     • FINISH: kazanan, podyum, gridden en çok yükselen (≥3). Şampiyonluk: yalnız sampiyonluk-durum.js çıktısı (önce / sonra). */
(function (kok) {
  "use strict";
  // E3 (TR/EN): metin seçili dilde; RUDil yoksa (Node testleri, v3) Türkçe. Olay tipleri/anahtarlar dilden bağımsız.
  function D(tr, en) { try { return kok && kok.RUDil && kok.RUDil.L ? kok.RUDil.L(tr, en) : tr; } catch (e) { return tr; } }
  function sr(n) { var k = n % 100, s = n % 10; return n + (k >= 11 && k <= 13 ? "th" : s === 1 ? "st" : s === 2 ? "nd" : s === 3 ? "rd" : "th"); }
  var TERIM_TR = {
    SC: "Güvenlik aracı pistte; araçlar arkasında dizilir, sollama yapılmaz.",
    VSC: "Pilotlar belirlenen delta hızına uyar; sollama yapılmaz.",
    RED: "Seans durduruldu; araçlar pit yoluna döner."
  };
  var TERIM_EN = {
    SC: "The safety car is on track; cars queue behind it and overtaking is not allowed.",
    VSC: "Drivers must stay above a set delta time; no overtaking.",
    RED: "The session is stopped; cars return to the pit lane."
  };
  var TERIM = {};
  Object.keys(TERIM_TR).forEach(function (k) { Object.defineProperty(TERIM, k, { enumerable: true, get: function () { return D(TERIM_TR[k], TERIM_EN[k]); } }); });
  var SIRA = { START: 0, RED: 1, RESUMED: 1, SC: 1, VSC: 1, DNF: 2, PIT: 3, LIDER: 4, PODYUM: 5, BUYUK: 6, ILK10: 7, FINISH: 8, SAMPIYONLUK: 9 };
  var ONEM = { LIDER: 100, PODYUM: 60, BUYUK: 40, ILK10: 30 };
  var EN_COK_POZ = 8;

  function sayi(x) { var n = Number(x); return x !== null && x !== "" && isFinite(n) ? n : null; }
  function ms(x) { if (typeof x === "number") { return x; } var t = Date.parse(x); return isFinite(t) ? t : null; }
  function al(o, a, b) { return o == null ? null : (o[a] != null ? o[a] : o[b]); }

  // ---- pilotlar (Jolpica sonuç) ----
  function pilotlar(sonuc) {
    var m = {}, no = {};
    (sonuc || []).forEach(function (r) {
      if (!r || !r.Driver) { return; }
      var d = r.Driver, g = sayi(r.grid), pt = String(r.positionText == null ? "" : r.positionText);
      var p = { id: d.driverId, kod: d.code || (d.familyName || "").slice(0, 3).toUpperCase(), soyad: d.familyName || d.code || "", no: sayi(r.number),
                takim: r.Constructor ? r.Constructor.name : "", grid: g && g > 0 ? g : null, pitYolu: !(g && g > 0), bitis: sayi(r.position),
                siniflandi: /^\d+$/.test(pt), kod2: pt, tur: sayi(r.laps) || 0, durum: String(r.status || "") };
      m[p.id] = p; if (p.no != null) { no[p.no] = p.id; }
    });
    return { id: m, no: no };
  }

  // ---- tur sonu sıralamaları (OpenF1 position + kazananın tur başlangıçları) ----
  function anlikSiralar(P, poz, turBas, N) {
    if (!poz || !poz.length || !turBas) { return null; }
    var rows = poz.map(function (r, i) { return { t: ms(al(r, "date", "t")), dn: sayi(al(r, "driver_number", "dn")), p: sayi(al(r, "position", "p")), i: i }; })
      .filter(function (r) { return r.t != null && r.dn != null && r.p != null && P.no[r.dn]; })
      .sort(function (a, b) { return a.t - b.t || a.i - b.i; });
    rows = gecicileriAt(rows);
    var sinir = [], eksik = 0;
    for (var L = 1; L <= N; L++) { var b = turBas[L + 1]; if (L < N && b == null) { eksik++; } sinir.push(L < N ? b : null); }
    if (!rows.length || eksik > Math.max(2, N * 0.1)) { return null; }
    var S = [], cur = {}, k = 0;
    for (L = 1; L <= N; L++) {
      var lim = sinir[L - 1];
      if (lim == null && L < N) { S[L] = null; continue; }
      while (k < rows.length && (lim == null ? false : rows[k].t < lim)) { cur[P.no[rows[k].dn]] = rows[k].p; k++; }
      var kopya = {}; Object.keys(cur).forEach(function (id) { kopya[id] = cur[id]; }); S[L] = kopya;
    }
    // son tur: resmî sonuç (ceza sonrası) esas
    var son = {}; Object.keys(P.id).forEach(function (id) { var x = P.id[id]; if (x.siniflandi && x.bitis) { son[id] = x.bitis; } }); S[N] = son;
    return S;
  }
  // Geçici sıra titremesi: bir pilot A → B → A dönüşünü GECICI_MS içinde yaparsa B kaydı (ve dönüş kaydı) yok sayılır.
  // OpenF1 position akışında tur çizgisi yakınında kısa süreli sahte yer değişimleri olur (2026 Las Vegas: P1/P2 her ~5 dk'da ~20–30 sn ters).
  // Net değişim olmadığı için olay da yoktur; gerçek ve kalıcı geçişler etkilenmez. Deterministik, veri eklemez.
  var GECICI_MS = 60000;
  function gecicileriAt(rows) {
    var son = {}, at = {};
    rows.forEach(function (r) {
      var l = son[r.dn] || (son[r.dn] = []);
      if (l.length >= 2) {
        var b = l[l.length - 1], a = l[l.length - 2];
        if (r.p === a.p && b.p !== a.p && r.t - b.t <= GECICI_MS) { at[b.i] = 1; at[r.i] = 1; l.pop(); return; }
      }
      l.push(r);
    });
    return rows.filter(function (r) { return !at[r.i]; });
  }
  function liderOf(s) { if (!s) { return null; } var l = null; Object.keys(s).forEach(function (id) { if (s[id] === 1) { l = id; } }); return l; }
  function aktif(P, id, L) { var x = P.id[id]; return !!x && (x.cekildi ? L <= x.tur : (x.siniflandi || L <= x.tur)); }

  function pd(n) { return "P" + n; }
  // Türkçe ayrılma eki: P1'den, P3'ten, P6'dan, P10'dan, P20'den (sayının okunuşuna göre)
  function pdan(n) {
    var x = Number(n), son = x % 10, ek;
    if (son === 0) { ek = { 10: "'dan", 20: "'den", 30: "'dan" }[x] || "'dan"; }
    else { ek = { 1: "'den", 2: "'den", 3: "'ten", 4: "'ten", 5: "'ten", 6: "'dan", 7: "'den", 8: "'den", 9: "'dan" }[son]; }
    return "P" + n + ek;
  }
  function adlar(P, ids) { return ids.map(function (id) { return P.id[id] ? P.id[id].soyad : id; }); }
  function olay(tur, tip, baslik, aciklama, ids, ek) {
    var o = { tur: tur, tip: tip, baslik: baslik, aciklama: aciklama || "", pilotlar: ids || [] };
    if (ek) { Object.keys(ek).forEach(function (k) { o[k] = ek[k]; }); }
    return o;
  }

  // ---- race_control → SC / VSC / RED / RESUMED ----
  function bayraklar(rc) {
    var out = [], acik = { SAFETY_CAR: null, VSC: null };
    (rc || []).forEach(function (e) {
      var tip = e.normalizedType, alt = e.subType, tur = sayi(e.lapNumber);
      if (tip === "SAFETY_CAR" || tip === "VSC") {
        // Başlangıç yalnız açık "... DEPLOYED" mesajıyla. SC sırasındaki bilgi mesajları ("LAPPED CARS MAY NOW OVERTAKE…", "SAFETY CAR LIGHTS OFF")
        // yeni bir SC başlatmaz (2026 Las Vegas smoke testinde ikinci, bitişsiz SC kartı üretiyordu).
        if (alt !== "END") { if (!acik[tip] && /DEPLOYED/i.test(String(e.message || ""))) { acik[tip] = { tur: tur }; } }
        else if (acik[tip]) { out.push({ tip: tip === "VSC" ? "VSC" : "SC", bas: acik[tip].tur, bit: tur }); acik[tip] = null; }
      } else if (tip === "RED_FLAG") { if (!out.some(function (o) { return o.tip === "RED" && o.bas === tur; })) { out.push({ tip: "RED", bas: tur }); } }
      else if (tip === "SESSION_RESUMED" && alt === "EXPLICIT") { out.push({ tip: "RESUMED", bas: tur }); }
    });
    Object.keys(acik).forEach(function (k) { if (acik[k]) { out.push({ tip: k === "VSC" ? "VSC" : "SC", bas: acik[k].tur, bit: null }); } });
    return out.filter(function (o) { return o.bas != null; });
  }
  function bayrakAktif(bay, L, tip) { return bay.some(function (b) { return b.tip === tip && b.bas <= L && (b.bit == null || L <= b.bit); }); }

  function kur(g) {
    g = g || {};
    var P = pilotlar(g.sonuc), ids = Object.keys(P.id);
    if (!ids.length) { return { olaylar: [], sinirli: true, kaynak: {} }; }
    var kazanan = ids.filter(function (id) { return P.id[id].bitis === 1; })[0] || null;
    var N = kazanan ? P.id[kazanan].tur : Math.max.apply(null, ids.map(function (id) { return P.id[id].tur; }));
    // yarıştan çekilen: sınıflandırılmamış (R / DNF) ya da sınıflandırılmış ama tur eksik ve durum "Finished / +N Lap" değil (ör. Retired). D (DSQ) / W (DNS) hariç.
    ids.forEach(function (id) { var x = P.id[id]; x.cekildi = (/^(R|DNF|RET)$/i.test(x.kod2) || (x.siniflandi && x.tur < N && !/Finished|Lap/i.test(x.durum))) && x.tur < N; });
    var turBas = null;
    if (g.turBas) { turBas = {}; Object.keys(g.turBas).forEach(function (k) { var t = ms(g.turBas[k]); if (t != null) { turBas[Number(k)] = t; } }); }
    var S = N > 0 ? anlikSiralar(P, g.pozisyon, turBas, N) : null;
    var grid = {}; ids.forEach(function (id) { if (P.id[id].grid) { grid[id] = P.id[id].grid; } });
    var bay = bayraklar(g.rc), fav = g.favori || null;
    var pitler = (g.pit || []).map(function (r) { return { dn: sayi(al(r, "driverNumber", "driver_number")), tur: sayi(al(r, "lapNumber", "lap_number")) }; })
      .filter(function (r) { return r.dn != null && r.tur != null && P.no[r.dn]; }).map(function (r) { return { id: P.no[r.dn], tur: r.tur }; });
    var pitTur = {}, pitSay = {}; pitler.forEach(function (p) { (pitTur[p.id] = pitTur[p.id] || {})[p.tur] = 1; pitSay[p.tur] = (pitSay[p.tur] || 0) + 1; });
    var stint = {};
    (g.stint || []).forEach(function (r) { var dn = sayi(al(r, "driver_number", "dn")), id = P.no[dn]; if (!id) { return; } (stint[id] = stint[id] || []).push({ n: sayi(r.stint_number), bas: sayi(r.lap_start), bit: sayi(r.lap_end), lastik: r.compound ? String(r.compound).toUpperCase() : null }); });
    Object.keys(stint).forEach(function (id) { stint[id].sort(function (a, b) { return (a.bas || 0) - (b.bas || 0); }); });
    var out = [];

    // START
    var gridSira = ids.filter(function (id) { return grid[id]; }).sort(function (a, b) { return grid[a] - grid[b]; });
    var pole = g.pole && P.id[g.pole] ? g.pole : (g.pole ? ids.filter(function (id) { return P.id[id].kod === g.pole; })[0] || null : null);   // driverId ya da 3 harfli kod
    var st1 = S && S[1], l1 = liderOf(st1), satir = [];
    if (pole) { var pg = P.id[pole]; satir.push("Pole: " + pg.soyad + (pg.grid === 1 ? "" : (pg.pitYolu ? D(" — sıralamada P1, yarışa pit yolundan başladı", " — P1 in qualifying, started from the pit lane") : D(" — sıralamada P1, gridde ", " — P1 in qualifying, lined up ") + pd(pg.grid)))); }
    if (gridSira.length >= 3) { satir.push(D("Grid ilk 3: ", "Top 3 on the grid: ") + adlar(P, gridSira.slice(0, 3)).join(" · ")); }
    var bas = D("Yarış başladı", "Race started"), acik1 = "";
    if (l1) {
      var lg = P.id[l1];
      if (lg.grid === 1) { bas = D(lg.soyad + " ilk turu önde tamamladı", lg.soyad + " led at the end of lap 1"); }
      else { bas = D(lg.soyad + " ilk turda liderliği aldı", lg.soyad + " took the lead on lap 1"); acik1 = D((lg.grid ? pdan(lg.grid) + " başladı" : "Pit yolundan başladı") + ", ilk tur sonunda P1'e çıktı.", (lg.grid ? "Started " + pd(lg.grid) : "Started from the pit lane") + " and was P1 at the end of lap 1."); }
    }
    out.push(olay(1, "START", bas, acik1, l1 ? [l1] : (gridSira[0] ? [gridSira[0]] : []), { satirlar: satir }));

    // BAYRAKLAR
    bay.forEach(function (b) {
      if (b.tip === "SC" || b.tip === "VSC") {
        out.push(olay(b.bas, b.tip, b.tip === "SC" ? D("Güvenlik aracı", "Safety Car") : D("Sanal güvenlik aracı", "Virtual Safety Car"), TERIM[b.tip], [], { turBit: b.bit != null && b.bit !== b.bas ? b.bit : null }));
      } else if (b.tip === "RED") { out.push(olay(b.bas, "RED", D("Kırmızı bayrak", "Red flag"), TERIM.RED, [])); }
      else if (b.tip === "RESUMED") { out.push(olay(b.bas, "RESUMED", D("Yarış yeniden başladı", "Race resumed"), D("Race Control seansın yeniden başladığını bildirdi.", "Race Control announced that the session had resumed."), [])); }
    });

    // PİT
    var liderPit = {};      // tur → pit yapan lider (liderlik değişimi pit kartına katlanır)
    var pitKart = {};
    pitler.forEach(function (p) {
      var once = S && S[p.tur - 1] ? S[p.tur - 1][p.id] : (p.tur === 1 ? grid[p.id] : null);
      var sonra = S && S[p.tur + 1] ? S[p.tur + 1][p.id] : null;
      if (!aktif(P, p.id, p.tur + 1)) { sonra = null; }
      var onemli = (once != null && once <= 3) || (sonra != null && sonra <= 3) || p.id === fav;      // lider/podyum ya da favori
      if (once === 1) { liderPit[p.tur] = p.id; }
      var ls = stint[p.id] || [], yeni = ls.filter(function (s) { return s.bas === p.tur || s.bas === p.tur + 1; })[0], eski = yeni ? ls[ls.indexOf(yeni) - 1] : null;
      var lastik = yeni && yeni.lastik && eski && eski.lastik ? eski.lastik + " → " + yeni.lastik : null;
      var x = P.id[p.id];
      var en = D("", "x") === "x";
      var govde = en ? ((once != null ? "Pitted from " + pd(once) : "Pitted") + (sonra != null ? ", rejoined " + pd(sonra) : "") + "." + (lastik ? " " + lastik : ""))
                     : ((once != null ? pdan(once) + " pit yaptı" : "Pit yaptı") + (sonra != null ? ", piste " + pd(sonra) + " döndü" : "") + "." + (lastik ? " " + lastik : ""));
      var metin = en ? x.soyad + " " + govde.charAt(0).toLowerCase() + govde.slice(1) : x.soyad + " " + (once != null ? govde : "pit yaptı" + govde.slice(9));
      (pitKart[p.tur] = pitKart[p.tur] || []).push({ id: p.id, onemli: onemli, govde: govde, metin: metin, once: once });
    });
    Object.keys(pitKart).map(Number).sort(function (a, b) { return a - b; }).forEach(function (t) {
      var l = pitKart[t], sec = l.filter(function (x) { return x.onemli; }).sort(function (a, b) { return (a.once || 99) - (b.once || 99); });
      var sc = bayrakAktif(bay, t, "SC") ? D(" (güvenlik aracı sırasında)", " (under the Safety Car)") : (bayrakAktif(bay, t, "VSC") ? D(" (VSC sırasında)", " (under the VSC)") : "");
      if (l.length >= 4) {
        if (!sec.length && !sc) { return; }                                                    // önemli pilot yok, bayrak yok: döngü gürültüsü
        out.push(olay(t, "PIT", D(l.length + " pilot pite girdi", l.length + " drivers pitted") + sc, "", sec.slice(0, 4).map(function (x) { return x.id; }), { satirlar: sec.slice(0, 4).map(function (x) { return x.metin; }), grup: l.length }));
      } else {
        sec.forEach(function (x) { out.push(olay(t, "PIT", P.id[x.id].soyad + D(" pite girdi", " pitted") + sc, x.govde, [x.id])); });
      }
    });

    // POZİSYON
    var aday = [];
    if (S) {
      // L = 1: grid → ilk tur sonu (lider değişimi START kartında). L = N atlanır: resmî sonuç cezaları içerir; FINISH kartı anlatır.
      for (var L = 1; L < N; L++) {
        var A = L === 1 ? grid : S[L - 1], B = S[L]; if (!A || !B) { continue; }
        var pitPencere = (pitSay[L] || 0) + (pitSay[L - 1] || 0) + (pitSay[L - 2] || 0);
        var gurultu = pitPencere >= 4;                                   // pit döngüsü: ilk 10 / büyük değişim kartı yok
        var la = liderOf(A), lb = liderOf(B);
        if (L > 1 && lb && la && lb !== la && aktif(P, lb, L)) {
          if (liderPit[L] === la || liderPit[L - 1] === la || (pitTur[la] && (pitTur[la][L] || pitTur[la][L - 1]))) {
            var pk = out.filter(function (o) { return o.tip === "PIT" && (o.tur === L || o.tur === L - 1) && o.pilotlar.indexOf(la) >= 0; })[0];
            if (pk) { (pk.satirlar = pk.satirlar || (pk.aciklama ? [pk.aciklama] : [])).push(P.id[lb].soyad + D(" liderliğe geçti.", " took the lead.")); if (pk.pilotlar.indexOf(lb) < 0) { pk.pilotlar.push(lb); } continue; }
          }
          aday.push({ tur: L, tip: "LIDER", ids: [lb], metin: [D(P.id[lb].soyad + " " + pdan(A[lb]) + " P1'e yükseldi.", P.id[lb].soyad + " moved up from " + pd(A[lb]) + " to P1.")], onem: ONEM.LIDER });
        }
        var gir = { PODYUM: [], ILK10: [] }, cik = { PODYUM: [], ILK10: [] }, buyuk = [];
        Object.keys(B).forEach(function (id) {
          var a = A[id], b = B[id]; if (a == null || b == null || a === b || !aktif(P, id, L)) { return; }
          if (pitTur[id] && (pitTur[id][L] || pitTur[id][L - 1])) { return; }          // pit kaynaklı: pit kartında
          if (id === lb && la !== lb) { return; }
          if (L === 1 && id === lb) { return; }
          if (a > 3 && b <= 3) { gir.PODYUM.push(id); } else if (a <= 3 && b > 3) { cik.PODYUM.push(id); }
          else if (!gurultu && a > 10 && b <= 10) { gir.ILK10.push(id); } else if (!gurultu && a <= 10 && b > 10) { cik.ILK10.push(id); }
          else if (!gurultu && Math.abs(a - b) >= 3 && (b > a || pitPencere < 2)) { buyuk.push(id); }   // başkalarının pitiyle "yükselme" sayılmaz
        });
        ["PODYUM", "ILK10"].forEach(function (t) {
          if (!gir[t].length && !cik[t].length) { return; }
          var ya = t === "PODYUM" ? D("podyuma", "the podium places") : D("ilk 10'a", "the top 10"), da = t === "PODYUM" ? D("podyumdan", "the podium places") : D("ilk 10'dan", "the top 10");
          var m = gir[t].map(function (id) { return P.id[id].soyad + D(" " + ya + " girdi (", " moved into " + ya + " (") + pd(A[id]) + " → " + pd(B[id]) + ")."; })
            .concat(cik[t].map(function (id) { return P.id[id].soyad + D(" " + da + " çıktı (", " dropped out of " + da + " (") + pd(A[id]) + " → " + pd(B[id]) + ")."; }));
          aday.push({ tur: L, tip: t, ids: gir[t].concat(cik[t]), metin: m, onem: ONEM[t] });
        });
        buyuk.forEach(function (id) {
          var d = A[id] - B[id];
          aday.push({ tur: L, tip: "BUYUK", ids: [id], yuk: d > 0, metin: [D(P.id[id].soyad + " bir turda " + Math.abs(d) + " sıra " + (d > 0 ? "yükseldi" : "geriledi"), P.id[id].soyad + (d > 0 ? " gained " : " lost ") + Math.abs(d) + " places in one lap") + " (" + pd(A[id]) + " → " + pd(B[id]) + ")."], onem: ONEM.BUYUK + Math.abs(d) });
        });
      }
    }
    aday.sort(function (a, b) { return b.onem - a.onem || a.tur - b.tur; }).slice(0, EN_COK_POZ).forEach(function (a) {
      var bas2 = a.tip === "LIDER" ? P.id[a.ids[0]].soyad + D(" liderliğe geçti", " took the lead") : a.tip === "PODYUM" ? D("Podyum sırası değişti", "Podium order changed") : a.tip === "ILK10" ? D("İlk 10 değişti", "Top 10 changed") : P.id[a.ids[0]].soyad + " " + (a.yuk ? D("yükseldi", "moved up") : D("geriledi", "dropped back"));
      out.push(olay(a.tur, a.tip, bas2, a.metin.length === 1 ? a.metin[0] : "", a.ids, a.metin.length > 1 ? { satirlar: a.metin } : null));
    });

    // DNF (yalnız "R": sınıflandırılmadı / yarıştan çekildi). Sebep yazılmaz.
    ids.forEach(function (id) {
      var x = P.id[id]; if (!x.cekildi) { return; }
      var t = Math.min(N, x.tur + 1), son = S && S[x.tur] && x.tur >= 1 ? S[x.tur][id] : null;
      out.push(olay(t, "DNF", x.soyad + D(" yarışı tamamlayamadı", " retired"), D(x.tur + " tur tamamladı" + (son ? "; son kayıtlı sırası " + pd(son) : "") + ".", "Completed " + x.tur + (x.tur === 1 ? " lap" : " laps") + (son ? "; last recorded position " + pd(son) : "") + "."), [id]));
    });

    // FINISH
    if (kazanan) {
      var podyum = ids.filter(function (id) { return P.id[id].bitis && P.id[id].bitis <= 3; }).sort(function (a, b) { return P.id[a].bitis - P.id[b].bitis; });
      var fs = [D("Podyum: ", "Podium: ") + adlar(P, podyum).join(" · ")];
      var yuk = ids.filter(function (id) { var x = P.id[id]; return x.siniflandi && x.grid && x.bitis; }).map(function (id) { return { id: id, d: P.id[id].grid - P.id[id].bitis }; })
        .sort(function (a, b) { return b.d - a.d; })[0];
      if (yuk && yuk.d >= 3) { fs.push(D("Gridden en çok yükselen: ", "Biggest gainer from the grid: ") + P.id[yuk.id].soyad + " (" + pd(P.id[yuk.id].grid) + " → " + pd(P.id[yuk.id].bitis) + ", +" + yuk.d + ")"); }
      ids.filter(function (id) { var x = P.id[id]; return x.pitYolu && x.siniflandi && x.bitis && x.bitis <= 10; }).forEach(function (id) { fs.push(D(P.id[id].soyad + " pit yolundan başlayıp " + pd(P.id[id].bitis) + " bitirdi", P.id[id].soyad + " started from the pit lane and finished " + pd(P.id[id].bitis))); });
      var kg = P.id[kazanan];
      out.push(olay(N, "FINISH", kg.soyad + D(" kazandı", " won"), kg.grid ? D("Yarışa " + pdan(kg.grid) + " başladı.", "Started " + pd(kg.grid) + ".") : "", podyum, { satirlar: fs }));
    }

    // ŞAMPİYONLUK (yalnız sampiyonluk-durum.js çıktıları)
    var so = g.samp && g.samp.once, ss = g.samp && g.samp.sonra;
    if (ss && ss.durum && ss.durum !== "yok") {
      var cs = [], bas3, ton = ss.durum === "belli" && (!so || so.durum !== "belli") ? "sampiyon" : null;
      if (ton) { bas3 = D(ss.sampiyon.ad + " " + ss.sezon + " Dünya Şampiyonu", ss.sampiyon.ad + " is the " + ss.sezon + " World Champion"); cs.push(D("Matematiksel olarak belli: fark " + ss.fark + ", kalan en fazla " + ss.kalanMaks + " puan.", "Mathematically decided: gap " + ss.fark + ", only " + ss.kalanMaks + " points left to play for.")); }
      else if (so && so.durum !== "yok" && so.lider && so.lider.id !== ss.lider.id) { bas3 = D("Şampiyonada liderlik değişti", "Change of championship leader"); cs.push(so.lider.soyad + " → " + ss.lider.soyad + " (" + ss.lider.puan + D(" puan, fark ", " points, gap ") + ss.fark + ")."); }
      else if (so && so.durum !== "yok" && so.ikinci && ss.ikinci && so.ikinci.id === ss.ikinci.id && so.fark !== ss.fark) {
        bas3 = ss.fark > so.fark ? D("Şampiyonada fark açıldı", "Championship gap grew") : D("Şampiyonada fark kapandı", "Championship gap shrank"); cs.push(ss.lider.soyad + " – " + ss.ikinci.soyad + ": " + so.fark + " → " + ss.fark + D(" puan.", " points."));
      } else { bas3 = D("Şampiyona: lider ", "Championship: leader ") + ss.lider.soyad; cs.push(D(ss.lider.soyad + " " + ss.lider.puan + " puan; " + ss.ikinci.soyad + " ile fark " + ss.fark + ".", ss.lider.soyad + " on " + ss.lider.puan + " points; " + ss.fark + " clear of " + ss.ikinci.soyad + ".")); }
      if (!ton && ss.durum === "acik" && so && so.durum === "acik" && ss.adaySayisi < so.adaySayisi) { cs.push(D("Şampiyonluk şansı olan pilot sayısı ", "Drivers still in title contention: ") + so.adaySayisi + " → " + ss.adaySayisi + "."); }
      if (ss.durum === "belli" && !ton) { cs.push(ss.manset + "."); }
      out.push(olay(N, "SAMPIYONLUK", bas3, "", [ss.lider.id], { satirlar: cs, ton: ton || "" }));
    }

    out.forEach(function (o, i) { o._i = i; o.fav = !!(fav && o.pilotlar.indexOf(fav) >= 0); });
    out.sort(function (a, b) { return (a.tur - b.tur) || (SIRA[a.tip] - SIRA[b.tip]) || (a._i - b._i); });
    out.forEach(function (o) { delete o._i; });
    var sinirli = !S && !(g.rc && g.rc.length);
    return { olaylar: out, sinirli: sinirli, kaynak: { pozisyon: !!S, rc: !!(g.rc && g.rc.length), pit: pitler.length > 0, stint: Object.keys(stint).length > 0 }, toplamTur: N };
  }

  var API = { kur: kur, _pdan: pdan, _gecicileriAt: gecicileriAt, GECICI_MS: GECICI_MS, _anlikSiralar: anlikSiralar, _bayraklar: bayraklar, TERIM: TERIM, EN_COK_POZ: EN_COK_POZ };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; }
  if (kok) { kok.YarisHikaye = API; }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
