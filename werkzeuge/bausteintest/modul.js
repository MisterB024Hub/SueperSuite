/* =====================================================================
   modul.js – Angaben zum Modul "Baustein-Test"
   ---------------------------------------------------------------------
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung die Version
   erhöhen und das Datum anpassen.

   Verlauf:
     1.0.0  2026-12-18  erste Version: Sitzplatzwahl, Tastatur, Meldungen,
                        Ja/Nein-Fragen und Ziehen/Drehen zum Ausprobieren
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'bausteintest',
  name: 'Baustein-Test',
  version: '1.0.0',
  datum: '2026-12-18',
  art: 'Werkzeug · gemeinsame Bausteine ausprobieren',
  oeffnen: 'vollbild',
  datei: 'bausteintest.html',
  farbe: '#6b46c1',
  symbol: '<svg viewBox="0 0 100 100"><rect x="18" y="18" width="30" height="30" rx="5" fill="#fff"/><rect x="52" y="18" width="30" height="30" rx="5" fill="#d6bcfa"/><rect x="18" y="52" width="30" height="30" rx="5" fill="#d6bcfa"/><rect x="52" y="52" width="30" height="30" rx="5" fill="#fff"/></svg>',
  hilfe: 'Hier lassen sich die gemeinsamen Bausteine der Suite ausprobieren: Sitzplatzwahl, Bildschirmtastatur, ' +
    'Meldungen und Ja/Nein-Fragen (jeweils zum Spieler gedreht) sowie eine Karte, die man mit einem Finger ' +
    'ziehen und drehen und mit zwei Fingern vergrößern kann. Gleichzeitig zeigt die Seite, wie eine kleine App ' +
    'die Bausteine einbindet – siehe Quelltext von bausteintest.html.'
});
