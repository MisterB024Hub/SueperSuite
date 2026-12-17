# Tests

Nach **jeder** Änderung an Monopoly ausführen. Alle Tests müssen ohne Fehler durchlaufen.

## 1. Regel- und Zufallstests (Node.js)
Voraussetzung: [Node.js](https://nodejs.org) (jede aktuelle Version).

```
node tests/regeln_test.js
node tests/logik_test.js
```

- **regeln_test.js** – 55 gezielte Prüfungen mit festgelegten Würfen: Mieten, Bahnhöfe, Werke,
  Los, drei Pasche, Gefängnis, Frei-Parken-Topf, Hypothek (+10 %), Bauen, Schulden, Bankrott,
  Versteigerung, Handel, Karten, Zeitlimit, Laden kaputter Spielstände.
- **logik_test.js** – 1500 zufällige Partien (2–4 Spieler, alle Hausregeln). Nach jeder Aktion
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
```

- **ui_funktionstest.py** – zwei Finger gleichzeitig (echte Touch-Ereignisse), Speichern und
  Fortsetzen, kaputter Spielstand, Bildschirmfoto in 4K nach `tests/bilder/4k.png`.
- **ui_dauertest.py** – sechs Partien mit tausenden zufälligen Klicks über die echte Oberfläche;
  prüft u. a., dass das angezeigte Geld immer dem Spielstand entspricht. Dauer einige Minuten.

`tests/bilder/` ist in `.gitignore` und wird nicht eingecheckt.
