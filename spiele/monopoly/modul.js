/* =====================================================================
   modul.js – Angaben zum Modul "Monopoly"
   ---------------------------------------------------------------------
   Die Startoberfläche liest diese Datei: Name und Symbol für die Kachel
   im Ordner "Spiele", die Versionsnummer für den Admin-Bereich.
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung an Monopoly
   die Version erhöhen und das Datum anpassen.
     FEHLER +1 = Fehlerbehebung · NEBEN +1 = neue Funktion · HAUPT +1 = Umbau
   Nicht verwechseln mit VERSION in js/logik.js: Das ist die Version des
   SPIELSTANDS (ändert sich nur, wenn sich das Speicherformat ändert).

   Verlauf:
     1.0.0  Stand vor der Startoberfläche
     1.1.0  2026-12-17  Menüknopf der Suite, "Zurück" führt zur Startoberfläche
     2.0.0  2026-12-18  2–6 Spieler auf 6 festen Plätzen (lange Seiten je 2,
                        kurze je 1); Sitzplatzwahl mit Farbwahl und eigenem
                        Namen über die Bildschirmtastatur; nutzt die gemeinsamen
                        Bausteine (Touch, Sitze, Sitzwahl, Tastatur).
                        Alte Spielstände passen nicht mehr (Spielstand-VERSION 2).
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'monopoly',
  name: 'Monopoly',
  version: '2.0.0',
  datum: '2026-12-18',
  art: 'Spiel · 2–6 Spieler',
  oeffnen: 'vollbild',
  datei: 'monopoly.html',
  farbe: '#2f855a',
  symbol: '<svg viewBox="0 0 100 100"><rect x="14" y="14" width="72" height="72" fill="#cde6d0" stroke="#000" stroke-width="3"/><rect x="30" y="30" width="40" height="40" fill="none" stroke="#000" stroke-width="2"/><rect x="14" y="14" width="16" height="16" fill="#ed1b24"/><rect x="70" y="70" width="16" height="16" fill="#0072bb"/></svg>',
  // Einträge im Browser-Speicher, die der Admin-Bereich anzeigen und löschen kann
  speicher: [{ schluessel: 'monopoly-spielstand-v1', name: 'Laufendes Spiel' }],
  hilfe: 'Nach „Plätze wählen“ tippt jede Person an ihrem Platz auf „Mitspielen“ (2–6 Spieler) und kann dort ' +
    'die Farbe wechseln und einen Namen eingeben. Gewürfelt wird mit den Würfeln in der Mitte. ' +
    'Alles, was einem Spieler gehört, liegt an seiner Tischkante. Das Spiel wird laufend gespeichert und kann später fortgesetzt werden.'
});
