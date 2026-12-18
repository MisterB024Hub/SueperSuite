# SueperSuite

Eigene Spiele und Anwendungen für unseren **Multitouch-Spieletisch** im Gemeinschaftsraum.
Alles läuft offline im Browser (Chrome-Kiosk-Modus) – ohne Lizenzkosten, ohne Installation.

## Was gibt es schon?

| Was | Ordner | Stand |
|---|---|---|
| **Monopoly** für 2–6 Spieler, rundum am Tisch, mit Sitzwahl und Namen | `spiele/monopoly/` | 2.0.0, spielbar, getestet |
| **Schach** in 3D für 2 Spieler an den Längsseiten, mit Schachuhr (von Niko) | `spiele/schach/` | spielbar, offline |
| **Tischkicker** für 1 gegen 1 oder 2 gegen 2, Rot unten gegen Blau oben (von Niko) | `spiele/kicker/` | spielbar, offline |
| **Tageswort**: tägliches Worträtsel, liegt im Ball „Daily“ (von Niko) | `spiele/tageswort/` | 1.1.0, offline |
| **Startoberfläche**: treibende Bälle, Ordner als Fenster, Menüknopf, Admin-Bereich | `start.html`, `start/` | 1.2.0 |
| **Gemeinsame Bausteine**: Touch, Bildschirmtastatur, gedrehte Meldungen/Fragen, Sitzwahl (6 Plätze), Menüknopf | `gemeinsam/` | 1.1.0 |
| **Uhr · Timer** (läuft als Fenster auf der Startoberfläche) | `apps/uhr/` | 1.0.0 |
| **Whiteboard** (Malbrett): Stifte, Farben, Papierarten, mehrere Finger gleichzeitig | `apps/whiteboard/` | 1.0.0, offline |
| **Touch-Test** (wie viele Finger erkennt der Tisch?) | `werkzeuge/touchtest/` | fertig |
| **Baustein-Test** (Tastatur, Meldungen, Sitzwahl zum Ausprobieren; kleines Beispiel) | `werkzeuge/bausteintest/` | 1.0.0 |

Die Versionsnummern aller Module stehen in der jeweiligen `modul.js` und im Admin-Bereich.
Geplant: Info-Anwendung → `docs/OFFENE-PUNKTE.md`.

## Schnellstart

**Am eigenen PC ausprobieren:** `start.html` im Hauptordner doppelklicken (Chrome oder Edge).
Mit der Maus geht alles wie mit einem Finger; Drehen/Vergrößern mit zwei Fingern nur per Touch
(mit der Maus: Ecke unten rechts am Fenster ziehen).

**Auf dem Tisch (Vollbild, ohne Zugriff auf Windows):** Einrichtung siehe `docs/KIOSK.md`.
Startseite ist immer `file:///C:/Spiele/SueperSuite/start.html`.

**Menü für alle:** einen der runden Knöpfe (unten links, oben rechts) zur Mitte ziehen →
Ton, Lautstärke, Hilfe, in Apps „Schließen“ (zurück zur Startoberfläche).

**Admin-Bereich:** Tastatur **Strg+Umschalt+A**, PIN (Standard `1234` – bitte unter
„Sicherheit“ ändern). Versionen, Bälle ein-/ausblenden, Ruhezustand, Ton, Spielstände, Diagnose.

## Monopoly – Funktionen
- Klassischer Look, Standard-Preise/-Mieten, Startgeld 1500 €, Beispiel-Straßennamen
- 6 Sitzplätze (lange Seiten je 2, kurze je 1), Sitzwahl mit Farbe und Namen über die Bildschirmtastatur
- Würfel in der Mitte drehen sich zum Spieler am Zug; jeder hat seinen Bereich an der Tischkante
- Kaufen, Versteigern (gleichzeitiges Bieten), Häuser/Hotels, Hypotheken, Handel mit Gegenangebot,
  Gefängnis, Karten, Schulden, Bankrott
- Hausregeln: Versteigerung, Frei-Parken-Topf, doppeltes Geld auf Los; Spielmodus mit Zeitlimit
- Automatisches Speichern, Töne

Namen und Preise ändern: `spiele/monopoly/js/daten.js`.

## Tests
```
node tests/regeln_test.js
node tests/logik_test.js
node tests/start_logik_test.js
python tests/ui_funktionstest.py
python tests/ui_dauertest.py
python tests/ui_start_test.py
```
Siehe `tests/LIESMICH.md`.

## Dokumentation
- `docs/VERLAUF.md` – wie das Projekt entstanden ist (inkl. AppSuite-Versuche)
- `docs/TISCH.md` – Hardware, Startbefehle, Erkenntnisse zum Tisch
- `docs/KIOSK.md` – Tisch abschotten: Kiosk-Modus einrichten und verwalten
- `docs/STARTOBERFLAECHE.md` – Startoberfläche: Konzept, Aufbau der Dateien, neues Modul einbinden
- `docs/entwurf/` – abgenommener Design-Entwurf (Prototyp in einer Datei, nur zum Nachschlagen)
- `docs/ENTSCHEIDUNGEN.md` – warum wir was so gemacht haben
- `docs/OFFENE-PUNKTE.md` – Fahrplan, offene Fragen, nächste Schritte
- `CLAUDE.md` – Arbeitsregeln für Claude Code
