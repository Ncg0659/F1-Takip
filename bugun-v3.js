/* UI v3 — BUGÜN HUB (Faz 3). "F1 Today / Race Control Home": MEVCUT sistemlerin ÖZET katmanı.
   • YENİ fetch / zamanlayıcı / polling / depolama YAZIMI YOK. Yalnız okur: sezonYarislar, sezonPilotlar (BugunKaynak), HaftaVeri (saat tabanlı seans durumu),
     Yarış Günü'nün kanonik durumu (BugunCtx → GunV3.kanonik), FeedCanli.tickerOturum, RaceFeed deposu, SezonTakvim modeli / JolpicaIstemci ÖNBELLEĞİ (sonuç özeti), YorumMotoru, PistSiluetleri.
   • Yeniden çizim tetikleyicileri: f1-sekme, f1-feed-guncel, f1-yaris-sonuc olayları + mevcut saat çubuğunun (#rc-saat) saniyelik güncellemesi (yeni zamanlayıcı değil).
   • MOD seçimi deterministik (modBelirle): A canlı/kritik > C yarış yeni bitti > A aktif hafta sonu > B normal (sıradaki yarış).
   • Her blok savunmalı: veri yoksa blok üretilmez; kullanıcıya ham hata/anahtar çıkmaz. */
(function () {
  "use strict";
  var SA = 3600 * 1000, C_PENCERE = 36 * SA, HAFTA_ONCE = 12 * SA;
  var KRITIK = { RED_FLAG: 1, STOPPED: 1, SAFETY_CAR: 1, VSC: 1, DELAYED: 1, POSTPONED: 1, CANCELLED: 1, RESCHEDULED: 1 };
  var CANLI_K = { LIVE: 1, RESUMED: 1, SAFETY_CAR: 1, VSC: 1, RED_FLAG: 1, STOPPED: 1 };
  var TERIM = { VSC: ["vsc", "VSC · Pilotlar belirlenen delta hızına uyar; sollama yapılmaz.", "VSC · Drivers must stay above a set delta time; no overtaking."],
                SAFETY_CAR: ["safety-car", "SC · Güvenlik aracı pistte; araçlar arkasında dizilir, sollama yapılmaz.", "SC · The safety car is on track; cars queue behind it and overtaking is not allowed."],
                RED_FLAG: ["kirmizi-bayrak", "Kırmızı bayrak · Seans durduruldu; araçlar pit yoluna döner.", "Red flag · The session is stopped; cars return to the pit lane."],
                STOPPED: ["kirmizi-bayrak", "Kırmızı bayrak · Seans durduruldu; araçlar pit yoluna döner.", "Red flag · The session is stopped; cars return to the pit lane."] };
  // E3 (TR/EN): ekran metinleri L(tr, en); v3'te RUDil.dil() hep "tr" (bu dosya v3 BUGÜN ekranında da çalışır).
  function RUDil_cogul(n, tek, cok) { return Number(n) === 1 ? tek : cok; }
  var L = function (tr, en) { return window.RUDil ? RUDil.L(tr, en) : tr; };
  function buyuk(x) { return window.RUDil ? RUDil.buyuk(String(x)) : String(x).toLocaleUpperCase("tr"); }
  function tzE() { return window.RUDil ? RUDil.t("saatBolgesi") : "TSİ"; }
  function tzAc() { return window.RUDil ? RUDil.t("saatAciklama") : ""; }
  var UZATMA = 3 * SA, FEED_AKTIF = { LIVE: 1, RESUMED: 1, RED_FLAG: 1, SESSION_STOPPED: 1 }, FEED_K = { RED_FLAG: 1, STOPPED: 1, SAFETY_CAR: 1, VSC: 1, RESUMED: 1 };
  var S = { html: null, tick: 0, istendi: false, liste: {}, gozlendi: false, model: null, feedHepsi: false };

  function $(id) { return document.getElementById(id); }
  function bul(f, d) { try { var v = f(); return v === undefined ? d : v; } catch (e) { return d; } }
  function esc(x) { return window.F1UI && F1UI.esc ? F1UI.esc(x) : String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; }); }
  function sehir(t) { return bul(function () { return window.SezonTakvim && SezonTakvim.sehirGorunen ? SezonTakvim.sehirGorunen(t) : t; }, t); }
  function tz() { return bul(function () { return HaftaVeri.ANA_TZ; }, "Europe/Istanbul") || "Europe/Istanbul"; }
  function gunSaat(d) { return buyuk(bul(function () { return HaftaVeri.kisaGunYaz(d, tz(), true); }, "") || "") + " · " + (bul(function () { return HaftaVeri.saatYaz(d, tz()); }, "") || ""); }
  function saat(d) { return bul(function () { return HaftaVeri.saatYaz(d, tz()); }, "") || ""; }
  function tarihZ(y) { return bul(function () { return window.BugunKaynak().zaman(y).getTime(); }, NaN); }

  // ---------- pist / yer ----------
  function pistAd(y) { return bul(function () { return SezonTakvim.pistGorunen(y); }, "") || ""; }
  function yerHtml(y) {
    var l = (y.Circuit && y.Circuit.Location) || {}, p = pistAd(y), s = sehir(l.locality || "");
    var bayrak = bul(function () { return F1UI.bayrak(l.country); }, "");
    return "<p class='bg-yer'>" + bayrak + "<span>" + esc([s, p].filter(Boolean).join(" · ")) + "</span></p>";
  }
  function pistSvg(y) {
    var id = y.Circuit && y.Circuit.circuitId, PS = window.PistSiluetleri;
    if (!PS || !PS.YOL || !PS.YOL[id]) { return "<div class='bg-pist bg-pist-yok' role='img' aria-label='" + L("Pist silueti hazırlanıyor", "Circuit outline loading") + "'></div>"; }
    return "<svg class='bg-pist' viewBox='0 0 300 200' role='img' aria-label='" + L("Pist silueti (dekoratif çizim)", "Circuit outline (decorative)") + "' preserveAspectRatio='xMidYMid meet'><path class='bg-hat-alt' d='" + PS.YOL[id] + "'/><path class='bg-hat' d='" + PS.YOL[id] + "'/></svg>";
  }

  // ---------- MOD HESABI ----------
  // Race Feed (BUGÜN): kapalıyken son 5 ÖNEMLİ not (TickerHesap.uygun: kritik kategori, Türkçe; ham İngilizce gösterilmez).
  // "TÜMÜNÜ GÖSTER" ile bu hafta sonunun tüm notları (en çok 40): çevirisi bulunamayan not özgün İngilizce metniyle ve EN etiketiyle gösterilir.
  // Tekrar yok: aynı kimlik bir kez; aynı metin 5 dk içinde bir kez. Yalnız mevcut depodan okur (yeni fetch/timer yok).
  var FEED_KISA = 5, FEED_UZUN = 40;
  function feedNotlari(K, y, hBas, hepsi) {
    var out = [];
    // 3.3.0: hafta sonunun TÜM seans depoları (FP1-3, SQ, Sprint, Q, Yarış); kimlik ve metin tekrarı aşağıda elenir
    var ekler = ["", "-sprint", "-fp1", "-fp2", "-fp3", "-sq", "-q"];
    ekler.forEach(function (ek) {
      var o = bul(function () { return RaceFeed.yukle(K.sezon + "-" + y.round + ek).olaylar; }, []) || [];
      o.forEach(function (e) {
        var ts = Date.parse(e && e.timestamp); if (isNaN(ts) || ts < hBas) { return; }
        var id = e.id || (e.category + "|" + ts), metin, en = false;
        var u = bul(function () { return TickerHesap.uygun(e, { maxMetin: 110 }); }, null);
        if (u) { metin = u.metin; }
        else if (hepsi && e.status !== "unconfirmed" && (e.textTr || e.originalText)) { metin = String(e.textTr || e.originalText); en = !!e.translationFallback; }
        if (!metin) { return; }
        out.push({ ts: ts, metin: metin, id: id, en: en, kat: e.category || "", onemli: !!u });
      });
    });
    out.sort(function (a, b) { return b.ts - a.ts; });
    out = out.filter(function (e, i, a) {
      return a.findIndex(function (x) { return x.id === e.id || (x.metin === e.metin && Math.abs(x.ts - e.ts) < 5 * 60000); }) === i;
    });
    return { liste: out.slice(0, hepsi ? FEED_UZUN : FEED_KISA), onemli: out.filter(function (e) { return e.onemli; }).length, toplam: out.length };
  }

  // Race Feed'in DOĞRULADIĞI seans durumu (HaftaState.feedDurumu, yalnız okur). null = feed yok → saat tabanlı tahmin
  function feedTip(K, y, s, now) {
    if (!s) { return null; }
    return bul(function () {
      var key = RaceFeed.oturumAnahtari ? RaceFeed.oturumAnahtari(K.sezon, y.round, s.anahtar) : K.sezon + "-" + y.round + (s.anahtar === "Sprint" ? "-sprint" : "");
      var o = RaceFeed.yukle(key).olaylar || [];
      var fd = HaftaState.feedDurumu(o, { anahtar: s.anahtar, baslangic: s.baslangic, bitis: s.bitis, planliBaslangic: s.baslangic }, now);
      return fd && fd.tip ? fd.tip : null;
    }, null);
  }

  function modBelirle(now) {
    var K = bul(function () { return window.BugunKaynak(); }, null);
    if (!K || !K.yarislar || !K.yarislar.length || !window.HaftaVeri) { return { mod: "bos" }; }
    var y = bul(function () { return K.secYaris(); }, null), h = y ? bul(function () { return HaftaVeri.haftaKur(y, "f1"); }, null) : null;
    var race = h && h.seanslar.filter(function (s) { return s.anahtar === "Race"; })[0];
    if (y && h && race) {
      var ses = h.seanslar, raceBas = race.baslangic.getTime(), raceBit = race.bitis.getTime(), hBas = ses[0].baslangic.getTime();
      var ctx = bul(function () { return window.BugunCtx(y); }, null), kan = bul(function () { return GunV3.kanonik(ctx); }, null);
      var tk = bul(function () { return FeedCanli.tickerOturum(now); }, null);
      var dur = ses.map(function (s) { return bul(function () { return HaftaVeri.seansDurumu(s, h, now); }, "yaklasan"); });
      var iA = dur.indexOf("canli"), aktif = iA >= 0 ? ses[iA] : null, sonraki = null;
      ses.forEach(function (s, i) { if (!sonraki && dur[i] === "yaklasan") { sonraki = s; } });
      var kanCanli = !!(kan && CANLI_K[kan.anahtar] && now < raceBit + (kan.anahtar === "LIVE" ? 0 : UZATMA));   // feed kaynaklı durumlar uzayan yarışta da (sınırlı) geçerli
      var rFd = feedTip(K, y, race, now), aFd = aktif ? feedTip(K, y, aktif, now) : null;
      var feedAktif = !!(FEED_AKTIF[rFd] && now >= raceBas && now < raceBit + UZATMA);
      var sonucVar = now >= raceBas && !!((kan && kan.anahtar === "COMPLETED") || podyum(K, y, true));   // a) kanonik COMPLETED  b) var olan yarış sonucu
      var gercek = !!(FEED_AKTIF[aktif ? aFd : rFd] || (kan && FEED_K[kan.anahtar]));                    // Race Feed doğrulaması
      var canli = !!(tk && tk.durum === "canli") || !!aktif || kanCanli;
      var gecik = !!(tk && (tk.durum === "gecikti" || tk.durum === "ertelendi" || tk.durum === "iptal")) || !!(kan && ({ DELAYED: 1, POSTPONED: 1, CANCELLED: 1, RESCHEDULED: 1 })[kan.anahtar]);
      var mod = null;
      if (sonucVar && now < raceBit + C_PENCERE) { mod = "C"; }
      else if (canli || gecik || feedAktif) { mod = "A"; }
      else if (now >= raceBit && now < raceBit + C_PENCERE) { mod = "C"; }   // c) yalnız FALLBACK: start+120 dk, sonuç/COMPLETED/doğrulanmış uzama yok
      else if (now >= hBas - HAFTA_ONCE && now < raceBit) { mod = "A"; }
      if (mod) { return { mod: mod, K: K, y: y, h: h, ses: ses, dur: dur, kan: kan, tk: tk, aktif: aktif, sonraki: sonraki, canli: canli || feedAktif, gercek: gercek, gecik: gecik, race: race, raceBas: raceBas, hBas: hBas, now: now }; }
    }
    // B: normal — Güncel Sezon'daki onaylı "sıradaki yarış" kuralı (HaftaVeri.varsayilanTur: başlangıç + 6 sa)
    var sir = bul(function () { return HaftaVeri.varsayilanTur(K.yarislar, now); }, null);
    var bitti = !sir || !(tarihZ(sir) + 6 * SA > now);
    return { mod: "B", K: K, y: bitti ? null : sir, bitti: bitti, now: now };
  }

  // ---------- parçalar ----------
  function sureYaz(ms) {
    var f = Math.max(0, Math.floor(ms / 1000)), g = Math.floor(f / 86400); f %= 86400;
    var sa = Math.floor(f / 3600); f %= 3600; var dk = Math.floor(f / 60), sn = f % 60;
    return (g ? g + L(" gün ", "d ") : "") + (g || sa ? sa + L(" sa ", "h ") : "") + dk + L(" dk ", "m ") + (sn < 10 ? "0" : "") + sn + L(" sn", "s");
  }
  function kutular(bas) {
    var b = [["gun", L("GÜN", "DAYS")], ["saat", L("SAAT", "HRS")], ["dk", L("DK", "MIN")], ["sn", L("SN", "SEC")]];
    return "<div class='bg-sayac' data-bas='" + bas + "' role='timer' aria-label='" + L("Yarışa kalan süre", "Time until the race") + "'>" + b.map(function (x) { return "<div class='bg-kutu'><span class='bg-sayi' data-u='" + x[0] + "'>--</span><span class='bg-birim'>" + x[1] + "</span></div>"; }).join("") + "</div>";
  }
  function kod(ton, yazi) { return "<b class='bg-kod bg-ton-" + esc(ton) + "'>" + esc(yazi) + "</b>"; }
  function cta(hedef, ad, ana, alt) { return "<button type='button' class='bg-btn" + (ana ? " bg-btn-ana" : "") + "' data-git='" + esc(hedef) + "'>" + esc(ad) + (alt ? " <small>" + esc(alt) + "</small>" : "") + " <span aria-hidden='true'>→</span></button>"; }
  function turYazi(y, K) { return L("TUR ", "ROUND ") + esc(y.round) + (K.yarislar.length ? " / " + K.yarislar.length : ""); }
  function sprintMi(h) { return !!(h && h.sprintMi); }

  // ---- MOD A ----
  function htmlA(m) {
    var y = m.y, h = m.h, K = m.K, kan = m.kan, tk = m.tk, ton = "yaklasan", etiket = "UPCOMING";
    if (kan && (KRITIK[kan.anahtar] || CANLI_K[kan.anahtar])) { etiket = String(kan.etiket || "").toLocaleUpperCase("en"); ton = kan.ton; }
    else if (m.aktif || (tk && tk.durum === "canli") || m.canli) { etiket = m.gercek ? "LIVE" : L("LIVE TAHMİNİ", "EST. LIVE"); ton = m.gercek ? "live" : "bekle"; }
    else if (kan && kan.anahtar === "RACE_DAY") { etiket = "RACE DAY"; }
    if (m.aktif && m.aktif.anahtar !== "Race" && !(kan && KRITIK[kan.anahtar])) { etiket = m.gercek ? "LIVE" : L("LIVE TAHMİNİ", "EST. LIVE"); ton = m.gercek ? "live" : "bekle"; }
    if (kan && !KRITIK[kan.anahtar] && kan.anahtar === "LIVE" && !m.gercek) { etiket = L("LIVE TAHMİNİ", "EST. LIVE"); ton = "bekle"; }   // kanonik LIVE yalnız saatten geliyorsa dürüst etiket
    if (kan && kan.anahtar === "LIVE" && m.gercek) { etiket = "LIVE"; ton = "live"; }   // bugun-v3 gerçek-feed kararı esas (gun-v3 kanonik yalnız Yarış Günü verisine bakar)
    var tahmini = !m.gercek;
    var secili = m.aktif || m.sonraki;
    var ses = "";
    if (secili) {
      ses = "<div class='bg-ses'><span class='bg-ses-et'>" + (m.aktif ? L("ŞU AN", "NOW") : L("SIRADAKİ SEANS", "NEXT SESSION")) + "</span><b class='bg-ses-ad'>" + esc(buyuk(secili.adDil || secili.ad).replace(/SPRİNT/g, "SPRINT")) + "</b>" +
            "<span class='bg-ses-z'>" + esc(gunSaat(secili.baslangic)) + " <small title='" + esc(tzAc()) + "'>" + esc(tzE()) + "</small></span>" +
            (m.aktif ? "<span class='bg-ses-sayac" + (tahmini ? " bg-ses-tahmin" : "") + "'>" + (tahmini ? L("SAATE GÖRE SÜRÜYOR OLMALI", "SHOULD BE RUNNING (BY SCHEDULE)") : L("DEVAM EDİYOR", "IN PROGRESS")) + "</span>" : "<span class='bg-ses-sayac' data-bas='" + secili.baslangic.getTime() + "' data-bicim='s' role='timer'>--</span>") + "</div>";
    }
    // kritik durum: tek satır
    var kr = "";
    if (kan && KRITIK[kan.anahtar]) { kr = String(kan.baslik || "") + (({ RED_FLAG: "Yeniden başlama bekleniyor", STOPPED: "Yeniden başlama bekleniyor" })[kan.anahtar] ? L(" · Yeniden başlama bekleniyor", " · Restart awaited") : ""); }
    else if (tk && tk.durum && tk.durum !== "canli") { kr = L((tk.oturum === "Sprint" ? "Sprint" : "Yarış") + " " + ({ gecikti: "başlangıcı gecikti", ertelendi: "ertelendi", iptal: "iptal edildi" })[tk.durum],
                                                                      (tk.oturum === "Sprint" ? "Sprint" : "Race") + " " + ({ gecikti: "start delayed", ertelendi: "postponed", iptal: "cancelled" })[tk.durum]); }
    if (!kr && m.canli && !m.aktif && m.now >= m.race.bitis.getTime()) { kr = L("Planlı bitiş geçti · yarış sürüyor (Race Feed'e göre)", "Scheduled finish passed · race still running (per Race Feed)"); }
    var kritik = kr ? "<p class='bg-kritik' role='status'><b>" + L("KRİTİK", "CRITICAL") + "</b><span>" + esc(kr) + "</span></p>" : "";
    var te = kan && TERIM[kan.anahtar];       // izlerken öğren: durum rozeti için tek satır (sözlükteki terime bağlı)
    if (te) { kritik += "<p class='bg-terim'><span>" + esc(L(te[1], te[2])) + "</span> <button type='button' class='a2-baglanti bg-terim-b' data-terim='" + esc(te[0]) + "'>" + L("Nedir?", "What is it?") + "</button></p>"; }
    var zaman = "<ul class='bg-zaman' aria-label='" + L("Seans durumu", "Session status") + "'>" + m.ses.map(function (s, i) {
      return "<li class='bg-z bg-z-" + esc(m.dur[i]) + "'><span class='bg-z-ad'>" + esc(s.kisa) + "</span><span class='bg-z-sa'>" + esc(saat(s.baslangic)) + "</span></li>";
    }).join("") + "</ul>";
    var hero = "<section class='bg-hero bg-ton-b-" + esc(ton) + "' data-mod='A' data-ton='" + esc(ton) + "'><div class='bg-hero-g'><div class='bg-sol'>" +
      "<p class='bg-ust'>" + kod(ton, etiket) + "<span class='bg-meta'>" + turYazi(y, K) + "</span>" + (sprintMi(h) ? "<span class='bg-sprint'>SPRINT</span>" : "") + "</p>" +
      "<h2 class='bg-ad' lang='en'>" + esc(y.raceName) + "</h2>" + yerHtml(y) + ses + kritik + "</div><div class='bg-sag'>" + pistSvg(y) + "</div></div>" + zaman + "</section>";
    // race feed (yalnız mevcut depoda varsa)
    var fk = feedNotlari(m.K, y, m.hBas, false), fh = S.feedHepsi ? feedNotlari(m.K, y, m.hBas, true) : null, fd = (fh || fk).liste;
    var fDug = "";
    if (S.feedHepsi) { fDug = "<button type='button' class='bg-feed-dug' data-feed-hepsi aria-expanded='true'>" + L("DARALT", "SHOW LESS") + "</button>"; }
    else if (fk.toplam > fd.length || feedNotlari(m.K, y, m.hBas, true).toplam > fd.length) { fDug = "<button type='button' class='bg-feed-dug' data-feed-hepsi aria-expanded='false'>" + L("TÜMÜNÜ GÖSTER", "SHOW ALL") + "</button>"; }
    var feed = fd.length ? "<section class='bg-blok bg-feed' aria-label='Race Feed'><div class='bg-feed-ust'><h3 class='bg-h'>RACE FEED</h3>" + fDug + "</div><ul>" + fd.map(function (e) {
      return "<li><time>" + esc(saat(new Date(e.ts))) + "</time><span>" + (e.en ? "<b class='bg-feed-en' title='" + L("Çeviri bulunamadı: özgün İngilizce not", "Original English note") + "'>EN</b> " : "") + esc(e.metin) + "</span></li>"; }).join("") + "</ul></section>" : "";
    // CTA doğru alt moda
    var a = m.aktif || m.sonraki || m.race, hedef = a.anahtar === "Race" ? "gun" : (a.anahtar === "Sprint" && sprintMi(h) ? "sprint" : "hafta");
    if (m.tk && m.tk.oturum === "Race") { hedef = "gun"; } else if (m.tk && m.tk.oturum === "Sprint") { hedef = "sprint"; }
    return hero + feed + "<div class='bg-cta'>" + cta(hedef, L("HAFTA SONU'NA GİT", "RACE WEEKEND"), true, hedef === "gun" ? L("YARIŞ GÜNÜ", "LIVE") : (hedef === "sprint" ? "SPRINT" : "")) + "</div>";
  }

  // ---- sonuç özeti (yalnız mevcut kaynaklardan: SezonTakvim modeli / JolpicaIstemci önbelleği) ----
  function podyum(K, y, sessiz) {
    var tur = Number(y.round), t = bul(function () { return SezonTakvim._durum.model.turlar[tur]; }, null), p = null, pole = null;
    if (t && t.kazanan) { p = [t.kazanan, t.p2, t.p3]; pole = t.pole || null; }
    else {
      var oku = function (k) { return bul(function () { return JolpicaIstemci.oku("sezon-" + K.sezon + "-" + k).veri.turlar[tur]; }, null) || null; };
      var k1 = oku("sonuc1"); if (k1) { p = [k1, oku("sonuc2"), oku("sonuc3")]; pole = oku("pole"); }
    }
    if (!p) {
      if (!sessiz && !S.istendi && window.SezonTakvim && SezonTakvim.ac) { S.istendi = true; bul(function () { SezonTakvim.ac(); }); }   // MEVCUT sezon yükleyicisi (kendi önbelleğiyle); BUGÜN kendisi istek yapmaz
      return null;
    }
    p = p.filter(Boolean);
    return p.length ? { p: p, pole: pole } : null;
  }
  function yorumCumlesi(y, pd) {
    if (!window.YorumMotoru || !YorumMotoru._uret) { return ""; }
    var tur = Number(y.round), liste = S.liste[tur];
    if (liste && pd && pd.p[0] && liste[0] && liste[0].Driver && pd.p[0].k && liste[0].Driver.code !== pd.p[0].k) { liste = null; }   // kaynaklar çelişirse podyumla tutarlı kalan kaynağı kullan
    if (!liste && pd) {      // tam sonuç satırları henüz yok → eldeki GERÇEK podyum kayıtlarından aynı motorun cümlesi
      liste = pd.p.map(function (r, i) { return { position: String(i + 1), positionText: String(i + 1), grid: r.g, laps: "", status: r.d || "Finished", Time: r.s ? { time: r.s } : undefined, Driver: { code: r.k, givenName: "", familyName: r.a }, Constructor: { name: r.t } }; });
    }
    var o = bul(function () { return YorumMotoru._uret(liste, pd && pd.pole ? pd.pole : null); }, []);
    return o && o[0] ? o[0] : "";
  }
  function modulCipleri(h) {
    var out = [], s = h.seanslar.filter(function (x) { return x.anahtar === "Race"; })[0]; if (!s) { return out; }
    var d = function (mod) { var id = h.sezon + "-" + h.tur + "-" + s.anahtar, e = bul(function () { return window[mod]._durum[id]; }, null); return e && e.durum === "ok" ? e.veri : null; };
    var o = d("SeansOlaylari"), g = d("Gecisler"), p = d("Pitler");
    if (o && o.ozet && o.ozet.kritik > 0) { out.push([o.ozet.kritik, L("KRİTİK OLAY", RUDil_cogul(o.ozet.kritik, "CRITICAL EVENT", "CRITICAL EVENTS"))]); }
    if (p && p.ozet && p.ozet.toplam > 0) { out.push([p.ozet.toplam, L("PİT", RUDil_cogul(p.ozet.toplam, "PIT STOP", "PIT STOPS"))]); }
    if (g && g.ozet && g.ozet.toplam > 0) { out.push([g.ozet.toplam, L("GEÇİŞ KAYDI", RUDil_cogul(g.ozet.toplam, "OVERTAKE", "OVERTAKES"))]); }
    return out;
  }
  // ---- MOD C ----
  function htmlC(m) {
    var y = m.y, h = m.h, K = m.K, pd = podyum(K, y), ton = pd ? "bitti" : "bekle";
    var pod = "";
    if (pd) {
      pod = "<ol class='bg-pod' aria-label='" + L("Podyum", "Podium") + "'>" + pd.p.slice(0, 3).map(function (r, i) {
        return "<li class='bg-pod-s'>" + bul(function () { return F1UI.pozRozet(String(i + 1)); }, "<b>" + (i + 1) + "</b>") + "<span class='bg-pod-p'>" + bul(function () { return F1UI.pilotHucresi(r.k, r.a); }, esc(r.a)) + "</span>" + bul(function () { return F1UI.takimRozeti(r.t); }, "") + "</li>";
      }).join("") + "</ol>";
    }
    var hero = "<section class='bg-hero bg-ton-b-" + ton + "' data-mod='C' data-ton='" + ton + "'><div class='bg-hero-g'><div class='bg-sol'>" +
      "<p class='bg-ust'>" + kod(ton, pd ? L("YARIŞ TAMAMLANDI", "RACE FINISHED") : L("SONUÇLAR BEKLENİYOR", "RESULTS PENDING")) + "<span class='bg-meta'>" + turYazi(y, K) + "</span>" + (sprintMi(h) ? "<span class='bg-sprint'>SPRINT</span>" : "") + "</p>" +
      "<h2 class='bg-ad' lang='en'>" + esc(y.raceName) + "</h2>" + yerHtml(y) + pod + "</div><div class='bg-sag'>" + pistSvg(y) + "</div></div></section>";
    var c = pd ? yorumCumlesi(y, pd) : "", mc = modulCipleri(h);
    var ne = (c || mc.length) ? "<section class='bg-blok bg-ne' aria-label='" + L("Ne oldu?", "What happened?") + "'><h3 class='bg-h'>" + L("NE OLDU?", "WHAT HAPPENED?") + "</h3>" + (c ? "<p class='bg-cumle'>" + esc(c) + "</p>" : "") +
             (mc.length ? "<p class='bg-cipler'>" + mc.map(function (x) { return "<span class='bg-cip'><b>" + esc(x[0]) + "</b> " + esc(x[1]) + "</span>"; }).join("") + "</p>" : "") + "</section>" : "";
    var sm = pd ? sampManset() : "", samp = sm ? "<section class='bg-blok bg-sampiyona' aria-label='" + L("Şampiyona", "Championship") + "'><h3 class='bg-h'>" + L("ŞAMPİYONA", "CHAMPIONSHIP") + "</h3>" + sm + "</section>" : "";
    return hero + samp + ne + "<div class='bg-cta'>" + cta("yaris", L("YARIŞ ANALİZİNE GİT", "RACE ANALYSIS"), true) + "</div>";
  }

  // Şampiyonluk manşeti: ortak mantık (sampiyonluk-durum.js). Hesaplanamıyorsa boş (iddia yok).
  function sampManset() {
    var SD = bul(function () { return window.SampiyonlukDurumu.mevcut(); }, null);
    if (!SD || SD.durum === "yok") { return ""; }
    return "<p class='bg-samp-m' data-samp='" + esc(SD.durum) + "'><b>" + esc(SD.manset) + "</b><small>" + esc(SD.kisa) + "</small></p>";
  }
  // ---- MOD B ----
  function htmlB(m) {
    var K = m.K, y = m.y, pil = (K.pilotlar || []).slice(0, 3);
    var sip = pil.length ? "<section class='bg-blok bg-sampiyona' aria-label='" + L("Şampiyona", "Championship") + "'><h3 class='bg-h'>" + L("ŞAMPİYONA", "CHAMPIONSHIP") + "</h3>" + sampManset() + "<ol class='bg-std'>" + pil.map(function (r, i) {
      var d = r.Driver || {}, ad = ((d.givenName || "") + " " + (d.familyName || "")).trim(), tk = r.Constructors && r.Constructors[0] ? r.Constructors[0].name : "";
      return "<li>" + bul(function () { return F1UI.pozRozet(String(i + 1)); }, "<b>" + (i + 1) + "</b>") + "<span class='bg-std-p'>" + bul(function () { return F1UI.pilotHucresi(d.code || "", ad); }, esc(ad)) + "</span><span class='bg-std-t'>" + (tk ? bul(function () { return F1UI.takimRozeti(tk); }, "") : "") + "</span><span class='bg-std-pt'>" + esc(r.points) + " <small>" + L("PUAN", "PTS") + "</small></span></li>";
    }).join("") + "</ol></section>" : "";
    if (!y) {
      return "<section class='bg-hero bg-ton-b-bitti' data-mod='B' data-ton='bitti'><div class='bg-hero-g'><div class='bg-sol'><p class='bg-ust'>" + kod("bitti", L("SEZON TAMAMLANDI", "SEASON COMPLETE")) + "</p><h2 class='bg-ad'>" + esc(L(K.sezon + " Sezonu", K.sezon + " Season")) + "</h2></div></div></section>" + sip +
             "<div class='bg-cta'>" + cta("sezon", L("SEZONA GİT", "SEASON"), true) + "</div>";
    }
    var h = bul(function () { return HaftaVeri.haftaKur(y, "f1"); }, null), bas = tarihZ(y), ilk = h && h.seanslar[0];
    var tarih = bul(function () { return HaftaVeri.kisaGunYaz(new Date(bas), tz(), true); }, "");
    var hero = "<section class='bg-hero bg-ton-b-yaklasan' data-mod='B' data-ton='yaklasan'><div class='bg-hero-g'><div class='bg-sol'>" +
      "<p class='bg-ust'>" + kod("yaklasan", L("SIRADAKİ YARIŞ", "NEXT RACE")) + "<span class='bg-meta'>" + turYazi(y, K) + "</span>" + (sprintMi(h) ? "<span class='bg-sprint'>SPRINT</span>" : "") + "</p>" +
      "<h2 class='bg-ad' lang='en'>" + esc(y.raceName) + "</h2>" + yerHtml(y) +
      "<p class='bg-tarih'>" + esc(buyuk(tarih)) + " · " + esc(saat(new Date(bas))) + " <small title='" + esc(tzAc()) + "'>" + esc(tzE()) + "</small>" + (ilk ? " <span class='bg-tarih-h'>" + L("HAFTA SONU: ", "WEEKEND: ") + esc(gunSaat(ilk.baslangic)) + "</span>" : "") + "</p>" +
      kutular(bas) + "</div><div class='bg-sag'>" + pistSvg(y) + "</div></div></section>";
    return hero + sip + "<div class='bg-cta'>" + cta("sezon", L("SEZONA GİT", "SEASON"), false) + cta("hafta", L("HAFTA SONU'NA GİT", "RACE WEEKEND"), true) + "</div>";
  }

  // ---------- çizim ----------
  function bosHtml() {
    var sd = window.SezonDurumu;
    if (sd && sd.takvimYok) {                                   // sezon arası: yeni sezonun takvimi henüz yayınlanmadı (hata değil)
      return "<section class='bg-hero bg-ton-b-bitti' data-mod='ara' data-ton='bitti'><div class='bg-sol'><p class='bg-ust'>" + kod("bitti", L("SEZON ARASI", "OFF-SEASON")) + "</p><h2 class='bg-ad'>" + esc(L(sd.sezon + " takvimi henüz yayınlanmadı", "The " + sd.sezon + " calendar has not been published yet")) + "</h2>" +
        "<p class='bg-tarih'>" + L("Takvim yayınlanınca sıradaki yarış ve geri sayım burada görünür.", "Once the calendar is out, the next race and countdown will appear here.") + "</p></div></section><div class='bg-cta'>" + cta("sampiyonlar", L("GEÇMİŞ ŞAMPİYONLAR", "PAST CHAMPIONS"), false) + cta("sezon", L("SEZONA GİT", "SEASON"), true) + "</div>";
    }
    var KD = window.KaynakDurum;      // 3.0.10: Jolpica erişilemiyor → sonsuz YÜKLENİYOR yerine sade kart + YENİDEN DENE (teknik metin yok)
    if ((sd && sd.hata) || (KD && (KD.erisilemez() || KD.deneniyor()) && !(sd && sd.sezon && !sd.hata))) {
      return "<div class='bg-kaynak' data-mod='kaynak'>" + KD.kart(null, true) + "</div><div class='bg-cta'>" + cta("sampiyonlar", L("GEÇMİŞ ŞAMPİYONLAR", "PAST CHAMPIONS"), false) + cta("sezon", L("SEZONA GİT", "SEASON"), true) + "</div>";
    }
    var hata = ($("sonraki") && /Veri alınamadı|could not be loaded/.test($("sonraki").textContent || ""));
    return "<section class='bg-hero bg-ton-b-bekle' data-mod='bos' data-ton='bekle'><div class='bg-sol'><p class='bg-ust'>" + kod("bekle", hata ? L("VERİ YOK", "NO DATA") : L("YÜKLENİYOR", "LOADING")) + "</p><h2 class='bg-ad'>" + (hata ? L("Takvim bilgisi şu an alınamadı", "The calendar can't be loaded right now") : L("Bugünün özeti hazırlanıyor", "Preparing today's summary")) + "</h2></div></section><div class='bg-cta'>" + cta("sezon", L("SEZONA GİT", "SEASON"), true) + "</div>";
  }
  function olustur(now) {
    var m; try { m = modBelirle(now); } catch (e) { m = { mod: "hata" }; }
    S.model = m;
    try {
      if (m.mod === "A") { return htmlA(m); }
      if (m.mod === "C") { return htmlC(m); }
      if (m.mod === "B") { return htmlB(m); }
    } catch (e) { if (window.console) { console.warn("[bugun] özet çizilemedi", e); } }
    return bosHtml();
  }
  function sayacYaz() {
    var kok = $("bg-kok"); if (!kok) { return false; }
    var gec = false, now = Date.now();
    Array.prototype.forEach.call(kok.querySelectorAll("[data-bas]"), function (e) {
      var fark = Number(e.getAttribute("data-bas")) - now;
      if (fark <= 0) { gec = true; return; }
      if (e.getAttribute("data-bicim") === "s") { var t = sureYaz(fark); if (e.textContent !== t) { e.textContent = t; } return; }
      var f = Math.floor(fark / 1000), g = Math.floor(f / 86400); f %= 86400; var sa = Math.floor(f / 3600); f %= 3600; var dk = Math.floor(f / 60), sn = f % 60, v = { gun: g, saat: sa, dk: dk, sn: sn };
      Array.prototype.forEach.call(e.querySelectorAll("[data-u]"), function (b) { var u = b.getAttribute("data-u"), t = u === "gun" ? String(v[u]) : (v[u] < 10 ? "0" : "") + v[u]; if (b.textContent !== t) { b.textContent = t; } });
      e.setAttribute("aria-label", L("Yarışa kalan süre: " + g + " gün " + sa + " saat " + dk + " dakika", "Time until the race: " + g + (g === 1 ? " day " : " days ") + sa + (sa === 1 ? " hour " : " hours ") + dk + (dk === 1 ? " minute" : " minutes")));
    });
    return gec;
  }
  // Özetin bulunduğu ekran: v3'te #sekme-bugun (davranış aynı); v4 önizlemesinde #bg-kok ana sayfaya (#sekme-sezon) taşınır.
  function kokSekme() { var k = $("bg-kok"), s = k && k.closest ? k.closest("[id^='sekme-']") : null; return s || $("sekme-bugun"); }
  function ciz() {
    var kok = $("bg-kok"), sekme = kokSekme(); if (!kok || !sekme || sekme.hidden) { return; }
    var h = olustur(Date.now());
    if (S.html !== h) { S.html = h; kok.innerHTML = h; }
    sayacYaz();
  }
  function tikSaat() {                    // mevcut saat çubuğunun saniyelik güncellemesi: sayaç her sn, tam yeniden değerlendirme seyrek
    var sekme = kokSekme(); if (!sekme || sekme.hidden) { return; }
    S.tick++;
    var beklemede = !S.model || S.model.mod === "bos" || S.model.mod === "hata" || (S.model.mod === "C" && /SONUÇLAR BEKLENİYOR|RESULTS PENDING/.test(S.html || ""));
    if (beklemede || S.tick % 5 === 0 || sayacYaz()) { ciz(); }
  }
  function saatGozle() {
    if (S.gozlendi) { return; }
    var e = $("rc-saat"); if (!e || !window.MutationObserver) { return; }
    S.gozlendi = true; new MutationObserver(tikSaat).observe(e, { childList: true, characterData: true, subtree: true });
  }

  document.addEventListener("click", function (e) {
    var fb = e.target.closest && e.target.closest("#bg-kok [data-feed-hepsi]");
    if (fb) { S.feedHepsi = !S.feedHepsi; S.html = null; ciz(); var yb = document.querySelector("#bg-kok [data-feed-hepsi]"); if (yb) { try { yb.focus(); } catch (x) { /* önemsiz */ } } return; }
    var b = e.target.closest && e.target.closest("#bg-kok [data-git]"); if (!b) { return; }
    var h = b.getAttribute("data-git"); if (typeof window.sekmeAc === "function") { window.sekmeAc(h); }
  });
  document.addEventListener("f1-sekme", function (e) { var ks = kokSekme(); if (e.detail === (ks ? ks.id.slice(6) : "bugun")) { S.tick = 0; saatGozle(); ciz(); } });
  document.addEventListener("f1-feed-guncel", function () { ciz(); });
  document.addEventListener("f1-sezon-durumu", function () { ciz(); });   // yalnız içerik değiştiyse DOM yenilenir (odak korunur)
  document.addEventListener("f1-kaynak-durum", function () { if (S.model && S.model.mod && S.model.mod !== "hata" && S.model.mod !== "bos") { return; } S.html = null; ciz(); });
  document.addEventListener("f1-yaris-sonuc", function (e) { try { if (e.detail && e.detail.liste) { S.liste[Number(e.detail.tur)] = e.detail.liste; } } catch (x) { /* önemsiz */ } ciz(); });
  document.addEventListener("ru-dil-degisti", function () { S.html = null; ciz(); });   // E3: mevcut veriden yeniden çizim (istek yok)
  function hazir() { saatGozle(); ciz(); }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", hazir); } else { hazir(); }
  window.BugunV3 = { modBelirle: modBelirle, ciz: ciz, _durum: S };
})();
