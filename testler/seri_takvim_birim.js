// seri-takvim.js birim testleri (ağ yok). Çalıştır: node testler/seri_takvim_birim.js
"use strict";
const fs = require("fs"), path = require("path");
const KOK = path.join(__dirname, "..");
const T = require(path.join(KOK, "seri-takvim.js"));
let hata = 0, sayi = 0;
function t(ad, kosul, ek) { sayi++; if (!kosul) { hata++; } console.log((kosul ? "PASS " : "FAIL ") + ad + (kosul || ek === undefined ? "" : "  → " + JSON.stringify(ek))); }

const yaris = (n, yil, ek) => Object.assign({ name: "Yarış " + n, slug: "y-" + n, round: n, location: "Yer",
  sessions: { qualifying: `${yil}-0${n}-03T12:00:00Z`, feature: `${yil}-0${n}-04T10:00:00Z` } }, ek);
const dosya = (yil, adet) => ({ races: Array.from({ length: adet }, (_, i) => yaris(i + 1, yil)) });
const yanit = (kod, veri) => ({ ok: kod === 200, status: kod, json: async () => { if (veri === "BOZUK") { throw new SyntaxError("json"); } return JSON.parse(JSON.stringify(veri)); } });

function ortam(secenek) {
  const o = { uzak: {}, yedek: {}, istek: [], an: Date.parse("2026-12-25T12:00:00Z"), kapali: false, kutu: {} };
  o.depo = { getItem: k => (k in o.kutu ? o.kutu[k] : null), setItem: (k, v) => { o.kutu[k] = String(v); } };
  o.getir = async u => {
    o.istek.push(u);
    if (u.startsWith("https://")) {
      if (o.kapali) { throw new TypeError("ağ yok"); }
      const k = u.replace(T.KAYNAK_KOK, "");
      return k in o.uzak ? (typeof o.uzak[k] === "number" ? yanit(o.uzak[k]) : yanit(200, o.uzak[k])) : yanit(404);
    }
    const k = u.replace("veri/takvim/", "");
    return k in o.yedek ? yanit(200, o.yedek[k]) : yanit(404);
  };
  o.yeni = ek => T.olustur(Object.assign({ getir: o.getir, depo: o.depo, simdi: () => new Date(o.an) }, secenek, ek));
  o.ileri = saat => { o.an += saat * 3600000; };
  return o;
}
const paket = veri => ({ alindi: "2026-12-09T00:00:00Z", degisti: "2026-12-09T00:00:00Z", kaynakSurumu: "abc", veri });
const z = (r, yil) => r.sezonlar.find(x => x.yil === yil);

(async function () {
  // 1. normal akış + önbellek
  let o = ortam(); o.uzak["f2/2026.json"] = dosya(2026, 3); let m = o.yeni();
  let r = await m.al("f2");
  t("kaynaktan okunur", z(r, 2026).katman === "kaynak" && z(r, 2026).yarislar.length === 3);
  t("kaynak, lisans ve güncelleme tarihi saklanır", /sportstimes\/f1\/main\/_db\/f2\/2026\.json$/.test(z(r, 2026).kaynak) && z(r, 2026).lisans.startsWith("MIT") && z(r, 2026).alindi === "2026-12-25T12:00:00.000Z" && z(r, 2026).degisti === z(r, 2026).alindi);
  let once = o.istek.length; o.ileri(5); r = await o.yeni().al("f2");
  t("6 saat içinde ağ isteği yok (404 sonuçları dahil)", o.istek.slice(once).filter(u => u.startsWith("https")).length === 0 && z(r, 2026).katman === "onbellek", o.istek.slice(once));
  o.ileri(2); r = await o.yeni().al("f2");
  t("süre dolunca yeniden alınır; içerik aynıysa 'degisti' korunur", z(r, 2026).katman === "kaynak" && z(r, 2026).degisti === "2026-12-25T12:00:00.000Z" && z(r, 2026).alindi !== z(r, 2026).degisti);

  // 2. kaynak sorunları: son geçerli önbellek korunur
  const durumlar = [["kaynağa erişilemiyor", () => { o.kapali = true; }, "kaynaga-erisilemedi"],
    ["sunucu hatası 500", () => { o.uzak["f2/2026.json"] = 500; }, "kaynak-hatasi:500"],
    ["JSON bozuk", () => { o.uzak["f2/2026.json"] = "BOZUK"; }, "kaynaga-erisilemedi"],
    ["yapı bozuk", () => { o.uzak["f2/2026.json"] = { hata: 1 }; }, "kaynak-reddedildi:yapi"],
    ["boş liste", () => { o.uzak["f2/2026.json"] = { races: [] }; }, "kaynak-reddedildi:bos-liste"],
    ["eksik yarış sayısı", () => { o.uzak["f2/2026.json"] = dosya(2026, 2); }, "kaynak-reddedildi:eksik-veri"],
    ["eksik seans", () => { const d = dosya(2026, 3); delete d.races[1].sessions.feature; o.uzak["f2/2026.json"] = d; }, "kaynak-reddedildi:eksik-veri"],
    ["geçersiz saat", () => { const d = dosya(2026, 3); d.races[0].sessions.feature = "TBA"; o.uzak["f2/2026.json"] = d; }, "kaynak-reddedildi:seans-zamani"],
    ["yanlış yıl", () => { o.uzak["f2/2026.json"] = dosya(2019, 3); }, "kaynak-reddedildi:seans-yili"],
    ["adsız yarış", () => { const d = dosya(2026, 3); d.races[2].name = ""; o.uzak["f2/2026.json"] = d; }, "kaynak-reddedildi:yaris-alani"],
    ["sezon dosyası kaldırılmış (404)", () => { delete o.uzak["f2/2026.json"]; }, "kaynakta-dosya-yok"]];
  for (const [ad, boz, neden] of durumlar) {
    o = ortam(); o.uzak["f2/2026.json"] = dosya(2026, 3); await o.yeni().al("f2");
    const saklanan = JSON.parse(o.kutu["f1-takvim-v1:f2:2026"]).veri;
    boz(); o.ileri(7); r = await o.yeni().al("f2");
    const s = z(r, 2026);
    t(ad + " → son geçerli önbellek, üzerine yazılmaz", s && s.katman === "onbellek" && s.yarislar.length === 3 && s.uyari.includes(neden) &&
      JSON.stringify(JSON.parse(o.kutu["f1-takvim-v1:f2:2026"]).veri) === JSON.stringify(saklanan), s && [s.katman, s.uyari]);
  }

  // 3. yedek
  o = ortam(); o.kapali = true; o.yedek["f2-2026.json"] = paket(dosya(2026, 3)); r = await o.yeni().al("f2");
  t("önbellek yok + kaynak kapalı → depodaki yedek", z(r, 2026).katman === "yedek" && z(r, 2026).kaynakSurumu === "abc" && z(r, 2026).alindi === "2026-12-09T00:00:00Z");
  t("yedek gösterimi önbelleğe kaynak verisi gibi yazılmaz", !o.kutu["f1-takvim-v1:f2:2026"]);
  o.kapali = false; o.uzak["f2/2026.json"] = dosya(2026, 2); r = await o.yeni().al("f2");
  t("yedekten küçük kaynak verisi reddedilir", z(r, 2026).katman === "yedek" && z(r, 2026).uyari.includes("kaynak-reddedildi:eksik-veri"));
  o.uzak["f2/2026.json"] = dosya(2026, 3); r = await o.yeni().al("f2");
  t("kaynak düzelince yeniden kaynaktan", z(r, 2026).katman === "kaynak");
  o = ortam(); o.kapali = true; r = await o.yeni().al("f2");
  t("hiçbir katmanda veri yok → 'veri-yok', uydurma yok", r.durum === "veri-yok" && r.sezonlar.length === 0 && r.yeniTakvimBekleniyor === false);
  o = ortam(); o.kapali = true; o.yedek["f2-2026.json"] = paket({ races: [{}] }); r = await o.yeni().al("f2");
  t("bozuk yedek kullanılmaz", r.durum === "veri-yok");
  o = ortam(); o.uzak["f2/2026.json"] = dosya(2026, 3); o.kutu["f1-takvim-v1:f2:2026"] = "{bozuk"; r = await o.yeni().al("f2");
  t("bozuk önbellek yok sayılır", z(r, 2026).katman === "kaynak");
  o = ortam(); o.uzak["f2/2026.json"] = dosya(2026, 3);
  const dolu = { getItem: () => { throw new Error("kapalı"); }, setItem: () => { throw new Error("kota"); } };
  let m2 = o.yeni({ depo: dolu }); await m2.al("f2"); o.kapali = true; o.ileri(7); r = await m2.al("f2");
  t("depolama kapalıysa bellekte tutulur", z(r, 2026) && z(r, 2026).katman === "onbellek");

  // 4. iptal / yeni seans türü
  o = ortam(); o.uzak["f2/2026.json"] = dosya(2026, 3); await o.yeni().al("f2");
  let d = dosya(2026, 3); d.races[1] = yaris(2, 2026, { canceled: true, sessions: {} }); o.uzak["f2/2026.json"] = d; o.ileri(7); r = await o.yeni().al("f2");
  t("iptal edilen yarış (seanssız) kabul edilir ve işaretlenir", z(r, 2026).katman === "kaynak" && z(r, 2026).yarislar.some(x => x.iptal && x.oturumlar.length === 0));
  d = dosya(2026, 3); d.races[0].sessions.yenitur = "2026-01-03T08:00:00Z"; o = ortam(); o.uzak["f2/2026.json"] = d; r = await o.yeni().al("f2");
  t("tanınmayan seans türü gösterilmez, uyarı bırakılır", z(r, 2026).uyari.includes("bilinmeyen-seans:yenitur") && z(r, 2026).yarislar.every(x => x.oturumlar.length === 2));

  // 5. yeni sezon algılama
  o = ortam(); o.uzak["f2/2026.json"] = dosya(2026, 3); r = await o.yeni().al("f2");
  t("sezon bitti, 2027 yok → yeniTakvimBekleniyor", r.guncelYil === 2026 && r.yeniTakvimBekleniyor === true && T.siradaki(r, new Date(o.an)) === null);
  o.uzak["f2/2027.json"] = dosya(2027, 2); o.ileri(7); r = await o.yeni().al("f2");
  t("2027 yayımlanınca kod değişmeden algılanır", r.guncelYil === 2027 && r.yeniTakvimBekleniyor === false && T.siradaki(r, new Date(o.an)).kimlik === "f2-2027-1-y-1");
  o = ortam(); o.an = Date.parse("2028-01-10T00:00:00Z"); o.uzak["f2/2027.json"] = dosya(2027, 2); o.uzak["f2/2028.json"] = dosya(2028, 2); o.uzak["f2/2029.json"] = dosya(2029, 1); r = await o.yeni().al("f2");
  t("yıllar tarihe göre kayar (2028: 2027–2029)", r.sezonlar.map(x => x.yil).join() === "2027,2028,2029" && r.guncelYil === 2028);
  o = ortam(); o.an = Date.parse("2026-12-31T22:00:00Z"); await o.yeni().al("f2");
  t("yıl dönümü Türkiye saatine göre (31 Aralık 22:00 UTC = 2027)", o.istek.some(u => u.endsWith("f2/2028.json")) && !o.istek.some(u => u.endsWith("f2/2025.json")));

  // 6. Formula E: iki yıla yayılan sezon, çiftli yarışta aynı slug
  const fe = { races: [
    { name: "Sao Paulo ePrix", slug: "sp", round: 1, sessions: { qualifying: "2026-12-05T12:40:00Z", race: "2026-12-05T17:05:00Z" } },
    { name: "Jeddah ePrix", slug: "j", round: 2, sessions: { race: "2027-02-13T17:00:00Z" } },
    { name: "Jeddah ePrix", slug: "j", round: 3, sessions: { race: "2027-02-14T17:00:00Z" } }] };
  o = ortam(); o.uzak["fe/2027.json"] = fe; r = await o.yeni().al("fe");
  t("FE 2027 dosyası = 2026–27 sezonu; Aralık 2026'da güncel sezon", z(r, 2027).etiket === "2026–27" && r.guncelYil === 2027 && z(r, 2027).yarislar.length === 3);
  t("çiftli yarışlar ayrı kimlik alır", new Set(z(r, 2027).yarislar.map(x => x.kimlik)).size === 3);
  t("sezon etiketi: 2000 → 1999–00", T.sezonEtiketi(T.seri("fe"), 2000) === "1999–00" && T.sezonEtiketi(T.seri("f2"), 2027) === "2027");

  // 7. saat ve durum
  t("Türkiye saati: gün değişimi", JSON.stringify(T.turkiye("2026-03-05T23:00:00Z")) === '{"tarih":"2026-03-06","saat":"02:00"}', T.turkiye("2026-03-05T23:00:00Z"));
  t("Türkiye saati: yaz ayında da UTC+3", T.turkiye("2026-07-04T11:15:00Z").saat === "14:15" && T.turkiye("2026-01-10T20:05:00Z").saat === "23:05");
  t("geçersiz zaman → null", T.turkiye("yok") === null);
  const k = { baslangic: "2026-07-03T10:00:00.000Z", bitis: "2026-07-05T10:00:00.000Z", iptal: false };
  t("durum: gelecek / programda / geçmiş / iptal", T.durum(k, new Date("2026-07-01Z".replace("Z", "T00:00:00Z"))) === "gelecek" && T.durum(k, new Date("2026-07-04T00:00:00Z")) === "programda" && T.durum(k, new Date("2026-07-05T10:00:00Z")) === "gecmis" && T.durum(Object.assign({}, k, { iptal: true }), new Date()) === "iptal");

  // 8. F4 ve eşzamanlı çağrı
  o = ortam(); r = await o.yeni().al("f4it");
  t("İtalya F4 kapsamda, beklemede, ağ isteği yok", r.durum === "beklemede" && o.istek.length === 0 && T.SERILER.map(s => s.kod).join() === "f2,f3,f1a,fe,f4it");
  o = ortam(); o.uzak["f2/2026.json"] = dosya(2026, 1); m = o.yeni(); await Promise.all([m.al("f2"), m.al("f2")]);
  t("eşzamanlı iki çağrı tek istek yapar", o.istek.filter(u => u.endsWith("f2/2026.json") && u.startsWith("https")).length === 1);
  o = ortam(); o.getir = () => new Promise(() => {});
  const asili = T.olustur({ getir: o.getir, depo: o.depo, simdi: () => new Date(o.an), sureAsimi: 50 });
  t("yanıt vermeyen kaynak zaman aşımına uğrar", (await asili.al("f2")).durum === "veri-yok");

  // 9. depodaki gerçek yedek dosyaları
  for (const s of T.SERILER.filter(x => x.klasor)) {
    for (const yil of [2025, 2026]) {
      const p = JSON.parse(fs.readFileSync(path.join(KOK, "veri", "takvim", `${s.klasor}-${yil}.json`)));
      t(`yedek ${s.klasor}-${yil} geçerli, sürüm ve tarih var`, T._dogrula(p.veri, s, yil) === null && /^[0-9a-f]{40}$/.test(p.kaynakSurumu) && !isNaN(Date.parse(p.alindi)), T._dogrula(p.veri, s, yil));
    }
  }
  console.log(`BİRİM TOPLAM ${sayi - hata}/${sayi}`);
  process.exit(hata ? 1 : 0);
})().catch(e => { console.log("FAIL beklenmeyen hata " + e.stack); process.exit(1); });
