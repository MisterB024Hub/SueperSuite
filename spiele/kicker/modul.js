/* =====================================================================
   modul.js – Angaben zum Modul "Tischkicker" (von Niko)
   ---------------------------------------------------------------------
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung an kicker.html
   oder dieser Datei die Version erhöhen und das Datum anpassen.

   Verlauf:
     1.0.0  2026-12-17  Tischkicker aufgenommen (Version stand in kicker.html)
     1.1.0  2026-12-17  Menüknopf der Suite, Version in diese Datei verschoben
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'kicker',
  name: 'Tischkicker',
  version: '1.1.0',
  datum: '2026-12-17',
  art: 'Spiel · 2 oder 4 Spieler',
  oeffnen: 'vollbild',
  datei: 'kicker.html',
  farbe: '#2e7d32',
  symbol: '<svg viewBox="0 0 100 100"><rect x="12" y="22" width="76" height="56" rx="4" fill="#2e7d32"/><path d="M50 22v56" stroke="#fff" stroke-width="2"/><circle cx="50" cy="50" r="9" fill="none" stroke="#fff" stroke-width="2"/><path d="M30 14v72M70 14v72" stroke="#cfd8dc" stroke-width="4"/><rect x="25" y="40" width="10" height="7" rx="2" fill="#c62828"/><rect x="65" y="53" width="10" height="7" rx="2" fill="#1565c0"/><circle cx="57" cy="36" r="4" fill="#fff"/></svg>',
  hilfe: 'Jede Seite steuert ihre Stangen: Griff an der eigenen Tischkante oder die Stange berühren. ' +
    'Zu dir / von dir weg schiebt die Stange, seitlich wischen schießt, Doppeltipp stellt die Figuren hoch.'
});
