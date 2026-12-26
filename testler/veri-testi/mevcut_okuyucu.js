// Sitedeki seri-veri-v4.js okuyucusunu DEĞİŞTİRMEDEN canlı Wikipedia sayfasında dener (jsdom).
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const kok = path.join(__dirname, "..", "..");
const UA = { "Api-User-Agent": "RaceUnfolded-veri-testi/1.0 (https://github.com/Ncg0659/F1-Takip)",
             "User-Agent": "RaceUnfolded-veri-testi/1.0 (https://github.com/Ncg0659/F1-Takip)" };
(async () => {
  const dom = new JSDOM("<!doctype html>", { runScripts: "outside-only", url: "https://example.org/" });
  dom.window.eval(fs.readFileSync(path.join(kok, "seri-veri-v4.js"), "utf8"));
  const cikti = {};
  for (const s of dom.window.SeriV4.SERILER) {
    try {
      const r = await fetch("https://en.wikipedia.org/api/rest_v1/page/html/" + encodeURIComponent(s.baslik(2026)), { headers: UA });
      if (!r.ok) throw new Error("HTTP " + r.status);
      cikti[s.kod] = dom.window.SeriV4._oku(await r.text(), s.kod);
    } catch (e) { cikti[s.kod] = { hata: String(e.message || e) }; }
  }
  fs.writeFileSync(path.join(__dirname, "sonuc", "mevcut_okuyucu.json"), JSON.stringify(cikti, null, 1));
})();
