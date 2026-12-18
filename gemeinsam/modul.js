/* =====================================================================
   modul.js – Angaben zum Modul "Gemeinsame Bausteine"
   ---------------------------------------------------------------------
   Jeder Modulordner hat so eine Datei. Die Startoberfläche liest sie,
   um im Admin-Bereich alle Versionsnummern anzuzeigen.
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung an einer Datei
   in diesem Ordner die Version erhöhen und das Datum anpassen.
     FEHLER +1 = Fehlerbehebung · NEBEN +1 = neue Funktion · HAUPT +1 = Umbau

   Verlauf:
     1.0.0  2026-12-17  Speicher, Navigation, Hauptlautstärke, Menüknopf
     1.1.0  2026-12-18  neue Bausteine: Gesten (von der Startoberfläche hierher
                        verschoben), Touch-Auswertung, Sitzplätze, Meldungen und
                        Ja/Nein-Fragen, Bildschirmtastatur, Sitzplatzwahl
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'gemeinsam',
  name: 'Gemeinsame Bausteine',
  version: '1.1.0',
  datum: '2026-12-18',
  art: 'Bausteine für alle Seiten (Speicher, Navigation, Ton, Menüknopf, Touch, Tastatur, Sitzplatzwahl)'
});
