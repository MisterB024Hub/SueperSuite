# SueperSuite

Eigene Spiele und Anwendungen für unseren **Multitouch-Spieletisch** im Gemeinschaftsraum.
Alles läuft offline im Browser (Chrome-Kiosk-Modus) – ohne Lizenzkosten, ohne Installation.

## Was gibt es schon?

| Was | Ordner | Stand |
|---|---|---|
| **Monopoly** für 2–4 Spieler, rundum am Tisch | `spiele/monopoly/` | spielbar, getestet |
| **Schach** in 3D für 2 Spieler an den Längsseiten, mit Schachuhr (von Niko) | `spiele/schach/` | spielbar, offline |
| **Tischkicker** für 1 gegen 1 oder 2 gegen 2, Rot unten gegen Blau oben (von Niko) | `spiele/kicker/` | spielbar, offline, Version 1.0.0 |
| **Touch-Test** (wie viele Finger erkennt der Tisch?) | `werkzeuge/touchtest.html` | fertig |

Geplant: Startoberfläche, Whiteboard, Info-Anwendung → `docs/OFFENE-PUNKTE.md`.

## Schnellstart

**Am eigenen PC ausprobieren:** `spiele/monopoly/monopoly.html` doppelklicken.

**Auf dem Tisch (Vollbild, ohne Zugriff auf Windows):**
```
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk "file:///C:/Spiele/SueperSuite/spiele/monopoly/monopoly.html" --user-data-dir="C:\Spiele\chrome-profil" --no-first-run --overscroll-history-navigation=0
```
Pfade anpassen. Beenden über den Knopf „Zurück zur Übersicht“ auf dem Startbildschirm.

## Monopoly – Funktionen
- Klassischer Look, Standard-Preise/-Mieten, Startgeld 1500 €, Beispiel-Straßennamen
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
python tests/ui_funktionstest.py
python tests/ui_dauertest.py
```
Siehe `tests/LIESMICH.md`.

## Dokumentation
- `docs/VERLAUF.md` – wie das Projekt entstanden ist (inkl. AppSuite-Versuche)
- `docs/TISCH.md` – Hardware, Startbefehle, Erkenntnisse zum Tisch
- `docs/KIOSK.md` – Tisch abschotten: Kiosk-Modus einrichten und verwalten
- `docs/STARTOBERFLAECHE.md` – Konzept der Startoberfläche (Bälle, Ordner, Menüknopf, Admin-Bereich)
- `docs/ENTSCHEIDUNGEN.md` – warum wir was so gemacht haben
- `docs/OFFENE-PUNKTE.md` – Fahrplan, offene Fragen, nächste Schritte
- `CLAUDE.md` – Arbeitsregeln für Claude Code
