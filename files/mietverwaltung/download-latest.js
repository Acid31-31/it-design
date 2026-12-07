(function () {
  "use strict";

  // Auf HTTPS zuerst lokaler Katalog (kein Mixed-Content zum LAN).
  // Im Heimnetz zusätzlich der Lizenzserver.
  var onHttps = location.protocol === "https:";
  var CATALOG_URLS = onHttps
    ? ["./katalog.json", "files/mietverwaltung/katalog.json"]
    : [
        "http://192.168.178.50:8791/v1/update/catalog",
        "./katalog.json",
        "files/mietverwaltung/katalog.json"
      ];

  function normalize(offer) {
    if (!offer) return null;
    var version = offer.version || offer.Version;
    var datei = offer.datei || offer.Datei;
    var ready = offer.ready;
    if (ready === undefined || ready === null) {
      ready = !!(version && datei);
    }
    if (!ready || !version || !datei) return null;
    return {
      ready: true,
      version: String(version),
      datei: String(datei),
      note: offer.note || offer.Hinweis || offer.hinweis || "",
      bytes: offer.bytes || offer.Bytes || 0,
      downloadUrl: offer.downloadUrl || offer.DownloadUrl || "",
      sha256: offer.sha256 || offer.Sha256 || ""
    };
  }

  function applyOffer(raw) {
    var offer = normalize(raw);
    if (!offer) return false;

    var scriptBase =
      document.currentScript && document.currentScript.src
        ? document.currentScript.src.replace(/[^/]+$/, "")
        : "./";
    var localHref = scriptBase + encodeURIComponent(offer.datei);
    var href = offer.downloadUrl || localHref;
    var buttons = [
      document.getElementById("download-btn"),
      document.getElementById("download-btn-2"),
      document.getElementById("download-btn-dl")
    ];
    var label = "MietVerwaltung Pro " + offer.version + " herunterladen";
    buttons.forEach(function (btn) {
      if (!btn) return;
      btn.textContent = label;
      // Immer die Katalog-URL bevorzugen (Release/lokal), sonst Datei neben dem Skript.
      var pageHref = href || localHref;
      if (!offer.downloadUrl) {
        pageHref =
          btn.id === "download-btn-dl"
            ? "files/mietverwaltung/" + encodeURIComponent(offer.datei)
            : localHref;
      }
      btn.setAttribute("href", pageHref);
      btn.dataset.catalogHref = href;
      btn.dataset.version = offer.version;
    });

    var eyebrow = document.getElementById("version-eyebrow");
    if (eyebrow) {
      eyebrow.textContent = "Windows · Version " + offer.version;
    }

    var meta = document.getElementById("download-meta");
    if (meta) {
      var mb = offer.bytes ? Math.round(offer.bytes / 1048576) : 0;
      meta.textContent =
        "Aktuell: " +
        offer.version +
        (mb ? " · ca. " + mb + " MB" : "") +
        " · Zip komplett entpacken, dann Installieren.exe starten";
    }

    var detail = document.getElementById("download-detail");
    if (detail) {
      detail.innerHTML =
        "Version <strong>" +
        offer.version +
        "</strong>" +
        (offer.note ? " — " + offer.note : "") +
        ". Zip vollständig entpacken, danach <strong>Installieren.exe</strong> starten (nicht nur einzelne Dateien herauskopieren).";
    }

    var dlMeta = document.getElementById("download-meta-dl");
    if (dlMeta) {
      dlMeta.textContent =
        "Paket: " +
        offer.datei +
        " · Version " +
        offer.version +
        " · nach dem Entpacken Installieren.exe starten";
    }

    return true;
  }

  function tryUrl(index) {
    if (index >= CATALOG_URLS.length) {
      var meta = document.getElementById("download-meta");
      if (meta) {
        meta.textContent = "Katalog nicht erreichbar. Bitte später erneut öffnen.";
      }
      var dlMeta = document.getElementById("download-meta-dl");
      if (dlMeta) {
        dlMeta.textContent = "Katalog nicht erreichbar. Bitte Produktseite öffnen.";
      }
      return;
    }

    fetch(CATALOG_URLS[index], { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (offer) {
        if (!applyOffer(offer)) throw new Error("empty");
      })
      .catch(function () {
        tryUrl(index + 1);
      });
  }

  tryUrl(0);
})();
