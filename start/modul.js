/* =====================================================================
   modul.js – Angaben zum Modul "Startoberfläche"
   ---------------------------------------------------------------------
   Gilt für start.html und alles im Ordner start/.
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung die Version
   erhöhen und das Datum anpassen.
     FEHLER +1 = Fehlerbehebung · NEBEN +1 = neue Funktion · HAUPT +1 = Umbau

   Verlauf:
     1.0.0  2026-12-17  erste Version
     1.0.1  2026-12-18  nutzt die gemeinsamen Bausteine Gesten und Meldung
                        (gemeinsam/js/), Baustein-Test im Ordner Werkzeuge
     1.1.0  2026-12-18  neuer Ball „Daily“ für tägliche Spiele (Tageswort)
     1.2.0  2026-12-18  Ball „Whiteboard“ öffnet jetzt die App Malbrett (statt Platzhalter)
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'start',
  name: 'Startoberfläche',
  version: '1.2.0',
  datum: '2026-12-18',
  art: 'Startbildschirm mit Bällen, Ordnern und Admin-Bereich',
  hilfe: 'Ball antippen: öffnet ihn. Ball wegwischen: schießt ihn an. ' +
    'Fenster mit einem Finger ziehen (dreht sich mit), mit zwei Fingern drehen und vergrößern. ' +
    'In einem Ordner eine Kachel antippen, um die App zu starten.'
});
