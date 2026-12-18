/* =====================================================================
   modul.js – Angaben zum Modul "Tageswort" (von Niko)
   ---------------------------------------------------------------------
   Tägliches Worträtsel: jeden Tag um Mitternacht ein neues Wort mit
   5 Buchstaben, 6 Versuche. Liegt auf der Startoberfläche im Ball "Daily".
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung an
   tageswort.html oder dieser Datei die Version erhöhen und das Datum anpassen.

   Verlauf:
     1.0.0  2026-12-18  Tageswort aufgenommen, mit Menüknopf und Speicher der Suite
     1.1.0  2026-12-18  Knopf „Zur Tischübersicht“ (Haus) in der Kopfzeile
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'tageswort',
  name: 'Tageswort',
  version: '1.1.0',
  datum: '2026-12-18',
  art: 'Tägliches Worträtsel · 1 oder mehr Personen',
  oeffnen: 'vollbild',
  datei: 'tageswort.html',
  farbe: '#4cb85c',
  // Eigenes Symbol: drei Buchstabenfelder in den Spielfarben (grün, gelb, grau)
  symbol: '<svg viewBox="0 0 100 100"><rect x="10" y="34" width="24" height="32" rx="4" fill="#4cb85c"/>' +
    '<rect x="38" y="34" width="24" height="32" rx="4" fill="#e6b83a"/><rect x="66" y="34" width="24" height="32" rx="4" fill="#5d6678"/>' +
    '<g fill="#fff" font-family="sans-serif" font-weight="900" font-size="22" text-anchor="middle">' +
    '<text x="22" y="58">W</text><text x="50" y="58">O</text><text x="78" y="58">R</text></g></svg>',
  hilfe: 'Errate das Wort des Tages in 6 Versuchen (je 5 Buchstaben). Grün: richtiger Buchstabe an ' +
    'richtiger Stelle. Gelb: kommt vor, aber woanders. Grau: kommt nicht vor. ' +
    'Das Haus führt zurück zur Tischübersicht, ↻ leert das Brett für die nächste Person, ⟲ dreht die Ansicht zur anderen Tischseite.'
});
