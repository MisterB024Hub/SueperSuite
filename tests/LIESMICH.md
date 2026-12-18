# Tests

Nach **jeder** Änderung an Monopoly ausführen; nach Änderungen an Startoberfläche, `gemeinsam/`
oder der Einbindung einer App zusätzlich Abschnitt 3 und `ui_start_test.py`.
Alle Tests müssen ohne Fehler durchlaufen.

## 1. Regel- und Zufallstests (Node.js)
Voraussetzung: [Node.js](https://nodejs.org) (jede aktuelle Version).

```
node tests/regeln_test.js
node tests/logik_test.js
```

- **regeln_test.js** – 61 gezielte Prüfungen mit festgelegten Würfen: Mieten, Bahnhöfe, Werke,
  Los, drei Pasche, Gefängnis, Frei-Parken-Topf, Hypothek (+10 %), Bauen, Schulden, Bankrott,
  Versteigerung, Handel, Karten, Zeitlimit, Laden kaputter Spielstände, 2–6 Spieler mit
  Sitzplätzen (Prüfung von Name, Farbe, Sitz; alte Spielstand-Version wird abgelehnt).
- **logik_test.js** – 1500 zufällige Partien (2–6 Spieler, alle Hausregeln). Nach jeder Aktion
  werden Invarianten geprüft: Geld nie negativ, Häuser/Hotels-Vorrat bleibt erhalten,
  gleichmäßiges Bauen, Kartenstapel vollständig, Phasen stimmig. Abgelehnte Aktionen dürfen den
  Spielstand nicht verändern. Speichern/Laden wird zwischendurch geprüft. Dauer ca. 20 s.

## 2. Browsertests (Playwright)
Voraussetzung einmalig:
```
pip install playwright
python -m playwright install chromium
```

```
python tests/ui_funktionstest.py
python tests/ui_dauertest.py
python tests/ui_start_test.py
```

- **ui_funktionstest.py** – zwei Finger gleichzeitig (echte Touch-Ereignisse), Speichern und
  Fortsetzen, kaputter Spielstand, 6 Spieler mit Namen über die Bildschirmtastatur,
  Bildschirmfoto in 4K mit 6 Spielern nach `tests/bilder/4k.png`.
- **ui_dauertest.py** – sechs Partien mit tausenden zufälligen Klicks über die echte Oberfläche;
  prüft u. a., dass das angezeigte Geld immer dem Spielstand entspricht. Dauer einige Minuten.

- **ui_start_test.py** – Startoberfläche mit echten Touch-Ereignissen: Module und Bälle laden,
  Ordner öffnen, Fenster mit zwei Fingern drehen/vergrößern, Ball festhalten und anschießen,
  Uhr · Timer, Menüknopf und Rundmenü (Lautstärke wirkt auf den Hauptregler), Admin-Bereich
  (PIN, Versionen, Bälle ausblenden, Vorschau/Verwerfen), Monopoly/Schach/Kicker/Touch-Test
  öffnen und über den Menüknopf zurück, Ruhezustand (Uhr vorgespult), Baustein-Test
  (Tastatur, zwei Finger tippen gleichzeitig, Sitzwahl, gedrehte Ja/Nein-Frage). Bildschirmfotos nach
  `tests/bilder/`. Dauer ca. 1 Minute.

`tests/bilder/` ist in `.gitignore` und wird nicht eingecheckt.

## 3. Startoberfläche (Node.js)
```
node tests/start_logik_test.js
```
- Prüfen und Reparieren der Einstellungen (Unsinn im Speicher, Grenzen, Höchstlautstärke, PIN),
  Ballphysik (20 Läufe à 30 s mit harten Schüssen: keine NaN, Bälle bleiben im Bild, kaum
  Überlappung; Gummiband folgt dem Finger; Abbremsen; Tempo 0), Fenstergesten (Kanten, Einrasten,
  zwei Finger, Ziehen mit Mitdrehen, Grenzen), Zeitanzeige des Timers, Sitzplätze und
  Sitzwahl (Beitreten, Farben, Namen, Reihenfolge), Bildschirmtastatur (Umschalten, Umlaute,
  Löschen, Höchstlänge, Ziffernblock, kein @).
