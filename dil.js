/* Race Unfolded — dil sözlüğü (TR/EN altyapısının ilk adımı).
   • Şimdilik yalnız marka metinleri buradadır; ekranların geri kalanı Türkçe (tam çeviri: docs/race-unfolded/TR-EN-ENVANTER.md).
   • Varsayılan dil: tr. Önizleme: adres sonuna ?dil=en (yalnız o açılış; kalıcı ayar yazılmaz, html lang değişmez).
   • Marka adı iki dilde de "Race Unfolded"; çevrilmez.
   • Ağ isteği, zamanlayıcı, depolama YOK. */
(function () {
  "use strict";
  var METIN = {
    tr: {
      marka: "Race Unfolded",
      altBaslik: "Formula 1 yarış analizleri ve sezon arşivi",
      anaSayfa: "Race Unfolded — ana sayfa",
      bagimsiz: "Race Unfolded bağımsız bir taraftar projesidir; Formula 1, FIA veya takımlarla bağlantılı değildir."
    },
    en: {
      marka: "Race Unfolded",
      altBaslik: "Formula 1 race analysis and season archive",
      anaSayfa: "Race Unfolded — home",
      bagimsiz: "Race Unfolded is an independent fan project and is not affiliated with Formula 1, the FIA or any team."
    }
  };
  var aktif = "tr";
  try {
    var q = new URLSearchParams(window.location.search).get("dil");
    if (q && METIN[q]) { aktif = q; }
  } catch (e) { /* eski tarayıcı: tr */ }
  function t(anahtar) {
    var m = METIN[aktif] || METIN.tr;
    return m[anahtar] != null ? m[anahtar] : (METIN.tr[anahtar] != null ? METIN.tr[anahtar] : anahtar);
  }
  window.RUDil = { dil: function () { return aktif; }, t: t, diller: Object.keys(METIN), _metin: METIN };
})();
