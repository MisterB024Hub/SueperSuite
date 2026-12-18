/* =====================================================================
   modul.js – Angaben zum Modul "Touch-Test"
   ---------------------------------------------------------------------
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung die Version
   erhöhen und das Datum anpassen.

   Verlauf:
     1.0.0  Stand vor der Startoberfläche (werkzeuge/touchtest.html)
     1.1.0  2026-12-17  eigener Ordner, Menüknopf der Suite, "Schließen"
                        führt zur Startoberfläche
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'touchtest',
  name: 'Touch-Test',
  version: '1.1.0',
  datum: '2026-12-17',
  art: 'Werkzeug · Finger zählen',
  oeffnen: 'vollbild',
  datei: 'touchtest.html',
  farbe: '#4a5568',
  symbol: '<svg viewBox="0 0 100 100"><circle cx="38" cy="45" r="12" fill="#2f81f7"/><circle cx="64" cy="40" r="12" fill="#7ee787"/><circle cx="54" cy="66" r="12" fill="#ff7b72"/></svg>',
  hilfe: 'Mit beliebig vielen Fingern auf den Tisch tippen: Jeder Finger bekommt einen Kreis. ' +
    'Oben steht, wie viele Finger der Tisch gleichzeitig erkennt. Die Knöpfe an den Kanten testen normales Antippen.'
});
