/* =====================================================================
   modul.js – Angaben zum Modul "Schach" (Tisch-Schach 3D, von Niko)
   ---------------------------------------------------------------------
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung an schach.html
   oder dieser Datei die Version erhöhen und das Datum anpassen.

   Verlauf:
     1.0.0  Stand vor der Startoberfläche (offline-fähig, kommentiert)
     1.1.0  2026-12-17  Menüknopf der Suite (zurück zur Startoberfläche)
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'schach',
  name: 'Schach',
  version: '1.1.0',
  datum: '2026-12-17',
  art: 'Spiel · 2 Spieler · 3D',
  oeffnen: 'vollbild',
  datei: 'schach.html',
  farbe: '#5a4632',
  symbol: '<svg viewBox="0 0 100 100"><path d="M40 80h20l-3-22c6-3 8-9 6-14l-7-6 6-6-8-4h-8l-8 4 6 6-7 6c-2 5 0 11 6 14z" fill="#222"/><rect x="34" y="80" width="32" height="6" rx="2" fill="#222"/></svg>',
  speicher: [{ schluessel: 'tischschach-view', name: 'Ansicht 2D/3D' }],
  hilfe: 'Weiß sitzt unten, Schwarz oben. Figuren mit dem Finger auf ihr Zielfeld ziehen. ' +
    'Nach dem Zug die eigene Uhr-Taste antippen. Die Partie wird nicht gespeichert.'
});
