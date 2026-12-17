# CLAUDE.md – Anweisungen für Claude Code

## Projekt in einem Satz
Eigene Spiele und Anwendungen für einen **4K-Multitouch-Tisch** im Gemeinschaftsraum
auf der Arbeit – als HTML/CSS/JavaScript, die im **Chrome-Kiosk-Modus** offline laufen.
Die eyefactive AppSuite wird **nicht mehr** verwendet (Gründe: `docs/ENTSCHEIDUNGEN.md`).

Vorgeschichte und alle Erkenntnisse: `docs/VERLAUF.md`.
Hardware und Startbefehle: `docs/TISCH.md`. Aufgaben und Fahrplan: `docs/OFFENE-PUNKTE.md`.
Kiosk-Einrichtung (Windows abschotten): `docs/KIOSK.md`. Konzept Startoberfläche: `docs/STARTOBERFLAECHE.md`. Warum was so ist: `docs/ENTSCHEIDUNGEN.md`.

## Arbeitsweise (WICHTIG – vom Nutzer so gewünscht)
- **Nichts eigenmächtig ändern.** Änderungen erst vorschlagen und klären,
  umsetzen erst nach ausdrücklicher Freigabe. Bei Unklarheiten: pausieren und fragen.
- **Sprache: Deutsch** – in Antworten, Kommentaren, Bezeichnern, Commit-Nachrichten.
- Der Nutzer lernt gerade HTML/JS und will den Code **verstehen**, nicht nur kopieren:
  ausführliche, verständliche deutsche Kommentare; Aufbau erklären.
- Qualität "wie von einem Profi": logisch, sicher, performant. Nach jeder Änderung testen
  und sich selbst prüfen (Tests + Sichtkontrolle per Bildschirmfoto).

## Zusammenarbeit und Git
- **Zwei Entwickler**, jeder mit eigenem Claude-Code-Chat und **eigenem Claude-Branch**.
  Gemeinsamer Stand ist immer `main` + die Doku in `docs/`.
- **Vor Arbeitsbeginn** den aktuellen `main` holen und den eigenen Branch darauf aufsetzen.
- In `docs/OFFENE-PUNKTE.md` hinter den Punkt **[in Arbeit: Name]** schreiben, bevor man
  anfängt, damit nicht beide Chats dieselben Dateien ändern.
- **Nach Freigabe** darf Claude anlegen/ändern, committen, pushen und einen **Pull Request nach
  `main`** erstellen. **Mergen nur ein Mensch.** Kein Force-Push auf fremde Branches.
- Ein Commit pro freigegebenem, getestetem Schritt; Commit-Nachrichten auf Deutsch.
- Jeder Pull Request aktualisiert die Doku mit (`ENTSCHEIDUNGEN.md`, `OFFENE-PUNKTE.md`,
  bei Bedarf `VERLAUF.md`), wenn sich Entscheidungen oder der Stand geändert haben –
  so hat der andere Chat nach dem Merge denselben Wissensstand.

## Versionsnummern (Pflicht – vom Nutzer so gewünscht)
Damit man im Admin-Bereich sieht, ob auf dem Tisch wirklich die richtige Version läuft:
- **Jedes Modul hat eine eigene Versionsnummer**: die Startoberfläche, die gemeinsamen
  Bausteine (`gemeinsam/`) und jedes Spiel / jede App / jedes Werkzeug (Monopoly, Schach,
  Whiteboard, Touch-Test …). Der Admin-Bereich zeigt alle an.
- **Format** `HAUPT.NEBEN.FEHLER`, z. B. `1.4.2`, dazu das Datum der Änderung:
  - **FEHLER** +1: Fehlerbehebung, Text- oder Layoutkorrektur
  - **NEBEN** +1 (FEHLER auf 0): neue Funktion
  - **HAUPT** +1 (Rest auf 0): grundlegender Umbau oder alte Spielstände passen nicht mehr
- **Jede Änderung an einem Modul erhöht dessen Version im selben Commit.** Wer ein neues
  Modul anlegt, gibt ihm `1.0.0`. Hat ein bestehendes Modul noch keine Version, wird sie
  bei der nächsten Änderung eingeführt (`1.0.0` = Stand vor der Änderung, die Änderung selbst
  erhöht dann normal).
- Neue Version in **Commit-Nachricht und Pull-Request-Beschreibung** nennen
  (z. B. „Monopoly 1.1.0: Protokoll in der Brettmitte“).
- **Ablageort:** wird mit der Startoberfläche festgelegt (geplant: eine kleine Angaben-Datei
  `modul.js` je Modulordner mit Name, Version, Datum und Öffnungsart). Bis dahin steht die
  Version als Konstante mit Kommentar oben in der Hauptdatei des Moduls.
- **Nicht verwechseln:** Die Versionsnummer des *Spielstands* (z. B. `VERSION` in
  Monopoly `logik.js`) ist etwas anderes – sie ändert sich nur, wenn sich das Speicherformat ändert.

## Zielumgebung
- Tisch-PC: ZOTAC ZBOX, Windows 10, NVIDIA RTX 3060 (+ Intel UHD 630), **3840 × 2160**.
- Start: `chrome.exe --kiosk "file:///…/xyz.html" --user-data-dir="…\chrome-profil"`.
- **Kein Internet voraussetzen.** Keine CDNs, keine Online-Schriften. Alles lokal.
- Spieler sitzen **rundum** am Tisch. Alles, was einem Spieler gehört, wird zu seiner
  Tischkante gedreht; das Spielbrett selbst wird nie gedreht.

## Technische Regeln
- Reines HTML/CSS/JS. **Kein Build-Schritt, keine Frameworks, keine Bibliotheken**
  (Ausnahme nur nach Freigabe und dann lokal im Repo abgelegt).
- **Keine ES-Module** (`type="module"`): die laufen über `file://` nicht.
  Stattdessen klassische `<script>`-Dateien und ein gemeinsames Objekt `window.MONO`.
- **Logik und Anzeige trennen**: `logik.js` kennt kein DOM und ist mit Node testbar.
- **Touch**: eigene Auswertung über `pointerdown`/`pointerup` (nicht `click`), damit
  mehrere Finger gleichzeitig funktionieren. `touch-action: none` global,
  scrollbare Bereiche mit `touch-action: pan-x pan-y`.
- Größen in `vh`/`vw` bzw. CSS-Variablen, damit es auf jeder Auflösung skaliert.
- Texte aus Daten immer escapen (`esc()`), bevor sie in `innerHTML` landen.
- Spielstand in `localStorage` mit Versionsnummer und Prüfung beim Laden.
- Jede Spielaktion ist "transaktionssicher": erst vollständig prüfen, bei Fehler
  wird der alte Stand wiederhergestellt.

## Tests (nach JEDER Änderung an Monopoly ausführen)
```
node tests/regeln_test.js      # 55 gezielte Regeltests
node tests/logik_test.js       # 1500 Zufallspartien mit Invarianten-Prüfung
python tests/ui_funktionstest.py   # Multitouch, Speichern, 4K-Bild (Playwright)
python tests/ui_dauertest.py       # tausende zufällige Klicks über die Oberfläche
```
Details: `tests/LIESMICH.md`. Neue Regeln → neue Tests in `regeln_test.js`.

## Ordner
```
spiele/monopoly/   Monopoly (fertige Basis, siehe spiele/monopoly/LIESMICH.txt)
werkzeuge/         touchtest.html (Multitouch-Testseite)
tests/             Regel-, Zufalls- und Browsertests
docs/              Verlauf, Tisch/Hardware, Kiosk, Entscheidungen, offene Punkte
```

## Datenschutz
Logs des Tisches enthalten E-Mail-Adresse und Geräte-ID → nie ins Repo übernehmen.
