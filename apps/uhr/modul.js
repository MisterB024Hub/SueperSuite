/* =====================================================================
   modul.js – Angaben zum Modul "Uhr · Timer"
   ---------------------------------------------------------------------
   Kleine App, die als Fenster auf der Startoberfläche läuft
   (oeffnen: 'fenster'). Code: uhr.js, Aussehen: uhr.css.
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung die Version
   erhöhen und das Datum anpassen.
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'uhr',
  name: 'Uhr · Timer',
  version: '1.0.0',
  datum: '2026-12-17',
  art: 'App · Fenster',
  oeffnen: 'fenster',               // als Fenster auf der Startoberfläche, maximierbar
  fensterSkript: 'uhr.js',
  fensterStil: 'uhr.css',
  fensterGroesse: [60, 42],         // Breite, Höhe in vmin
  farbe: '#1d7a8c',
  symbol: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="32" fill="#fff"/><path d="M50 30v21l14 9" stroke="#1d7a8c" stroke-width="7" fill="none" stroke-linecap="round"/></svg>'
});
