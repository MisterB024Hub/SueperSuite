# Offene Punkte

Reihenfolge = Vorschlag. Vor jeder Umsetzung: Vorschlag machen, Freigabe abwarten.
Wer an einem Punkt arbeitet, schreibt dahinter **[in Arbeit: Name]** (siehe `CLAUDE.md`,
„Zusammenarbeit und Git“), damit nicht zwei Chats dasselbe anfassen.

## Fahrplan Startoberfläche (Stand 17.12.)
1. [ ] **Vorab-Test am Tisch** nach `docs/KIOSK.md`, Schritt 1 (Nutzer): Startet Edge-Kiosk eine
       `file://`-Seite? Bleibt der Monopoly-Spielstand nach Neustart erhalten? Ergebnis in die
       Tabelle in `docs/KIOSK.md` → danach Entscheidung Variante A/B bzw. lokaler Server.
2. [x] **Fotos** der AppSuite-Startansicht geliefert; Konzept abgestimmt →
       `docs/STARTOBERFLAECHE.md` (17.12.).
3. [ ] **Design-Entwurf** der Startoberfläche gemeinsam erarbeiten, Freigabe abwarten.
       Dazu: Admin-Vorschläge freigeben (`docs/STARTOBERFLAECHE.md`, Abschnitt 6).
       **[in Arbeit: Branch claude/dazzling-einstein-ddghcl]**
4. [ ] **Erste Version**: Startbildschirm bis Einbindung der vorhandenen Apps/Spiele.
       Vorher die Fragen unten (Abschnitt „Vor der Startoberfläche zu klären“) beantworten.
5. [ ] Kiosk endgültig einrichten (`docs/KIOSK.md`, Schritte 2–4), mit der IT abstimmen.

## Weitere Tischtests
- [ ] **Touch-Test in Chrome/Edge auf dem Tisch** (`werkzeuge/touchtest.html`):
      Wie viele Finger gleichzeitig? Kommen Pointer Events an? Bildschirm-Faktor
      (Windows-Skalierung, z. B. 150 %)? Ergebnis in `docs/TISCH.md` eintragen.
- [ ] **Monopoly auf dem Tisch** im Kiosk testen, länger als 5 Minuten.
- [ ] **Schrift prüfen**: Monopoly nutzt zuerst „Arial Narrow“ – die gibt es auf Windows 10 nur
      mit Office. Fehlt sie, wird Segoe UI genommen (breiter) → Straßennamen auf Überlauf prüfen.

## Vor der Startoberfläche zu klären (mit Empfehlung, noch nicht entschieden)
1. **HTML oder Electron?** → entschieden: HTML (siehe ENTSCHEIDUNGEN Nr. 11).
2. **Ordnerstruktur:** Empfehlung `start.html` im Hauptordner, daneben `gemeinsam/` (CSS/JS),
   `spiele/…`, `apps/…` (Info, Whiteboard), `werkzeuge/`. Jede App eigener Namensraum
   (`window.START`, `window.KICKER` …).
3. **Gemeinsame Hilfsdateien teilen oder kopieren?** Empfehlung: teilen über `gemeinsam/`
   (`esc()`, Touch-Auswertung, Navigation, Speichern, Bildschirmtastatur) – klassische Skripte
   mit relativem Pfad funktionieren auch über `file://`. Monopoly vorerst **nicht** umbauen,
   später als eigener Schritt mit vollem Testlauf.
4. **Navigation:** Empfehlung: Browser startet einmal mit `start.html`; Apps wechseln mit
   `location.replace('../../start.html')` (kein Verlauf). Nur wenn eine App direkt gestartet
   wurde, ruft „Zurück“ `window.close()` auf.
5. **Ausgang aus der Übersicht:** Empfehlung: kein sichtbarer Schließen-Knopf; Admins kommen
   per Tastatur (Strg+Alt+Entf). Optional versteckte Admin-Geste für Neu laden/Diagnose.
6. **Speicher-Schlüssel:** Alle `file://`-Seiten teilen sich einen `localStorage` →
   Empfehlung: Präfixe wie `suite.<app>.…` (Monopoly-Schlüssel kann bleiben).
7. **Inhalt der Startoberfläche** → entschieden, siehe `docs/STARTOBERFLAECHE.md`
   (V1: Ordner Spiele und Werkzeuge; Apps Uhr/Timer, Whiteboard, Info).
8. **Git-Ablauf** → entschieden, siehe `CLAUDE.md`.
9. **Testen ohne Tisch:** Claude testet mit Node, Playwright (nachgestellte Touch-Ereignisse) und
   4K-Bildschirmfotos; für jeden Schritt eine kurze Checkliste für den echten Tisch.
10. **Windows-Skalierung** beim Touch-Test notieren (siehe oben).
11. **Schrift** für die ganze Suite festlegen (Empfehlung: Segoe UI, ist auf Windows vorhanden).
12. **Chrome/Edge-Startoptionen** (z. B. `--disable-pinch`, `--noerrdialogs`,
    `--disable-session-crashed-bubble`, `--autoplay-policy=no-user-gesture-required`, `--lang=de`)
    – nach Freigabe.
13. **Namen:** Titel „Spielname“ in Monopoly ersetzen? Anzeigename der Suite (z. B. „SueperSuite“)?

## Bekannte Auffälligkeiten im Code (nur notiert – nicht ohne Freigabe beheben)
- `spiele/monopoly/LIESMICH.txt` beschreibt noch Start über XStarter und Pfad `C:/Spiele/monopoly/`;
  README nennt `C:/Spiele/SueperSuite/…`. Kommentare in `main.js` („XStarter kehrt zur
  AppSuite zurück“) und `touchtest.html` ebenso veraltet.
- `werkzeuge/touchtest.html` nutzt `click` und feste `px`-Größen (auf 4K sehr klein).
- Monopoly `Spiel._pruefeZustand`: prüft `sitz`, Karten-IDs im Stapel, Aufbau von
  Versteigerung/Handel nicht → ein solcher kaputter Stand könnte die Anzeige stören.
- Spielende: bankrotte Spieler stehen in Sitzreihenfolge statt in der Reihenfolge des Ausscheidens.
- Zeitlimit läuft weiter, während das Menü offen ist.
- Während eine Karte angezeigt wird (bis 9 s), sind die Eingaben aller Spieler gesperrt.
- Würfel kann jeder antippen, nicht nur der Spieler am Zug (vermutlich gewollt – bestätigen).
- `knopf()` übernimmt den Text absichtlich als HTML (für `<br>`) – nie Daten ohne `esc()` hineingeben.
- Meldungen („Los geht's!“) verdecken kurz die äußeren Felderreihen des Bretts.

## Monopoly
- [ ] Im Spielmenü „Pausieren und zur Übersicht“ (Spielstand behalten). Bisher nur auf dem Startbildschirm.
- [ ] **Protokoll der letzten Aktionen in der Brettmitte** (vom Nutzer für später vorgemerkt).
- [ ] Eigene Straßennamen und Spieltitel (Platzhalter „Spielname“ in `js/anzeige.js`).
- [ ] Optional: die vier Vereinfachungen wie im Original (siehe `docs/ENTSCHEIDUNGEN.md`).
- [ ] Optional: Spielernamen über die eigene Bildschirmtastatur statt Farbnamen.
- [ ] Wenn die Startoberfläche steht: „Zurück zur Übersicht“ navigiert zur Übersicht statt `window.close()`.

## Schach
- [x] **Schach (3D, von Niko) offline-fähig gemacht** (17.12.): three.js lokal statt aus dem
      Internet, klassisches Skript statt ES-Modul (siehe ENTSCHEIDUNGEN Nr. 17).
- [x] **Schach-Code lesbarer gemacht** (17.12.): Inhaltsverzeichnis, Wörterbuch der Kurznamen,
      Erklärung zu jedem Abschnitt (A–M) und zu schwierigen Zeilen, Zeilenumbrüche statt dichter
      Einzeiler. Verhalten unverändert (Syntaxbaum vorher/nachher identisch).
- [ ] Optional: Namen im Schach-Code auf Deutsch umstellen (z. B. `attacked` → `istAngegriffen`);
      bewusst noch nicht gemacht.
- [ ] **Auf dem Tisch testen**: Läuft die 3D-Grafik flüssig in 4K (RTX 3060)? Touch-Ziehen der
      Figuren, zwei Spieler gleichzeitig (Uhr-Knöpfe beider Seiten)?
- Abweichungen von den Projektregeln (nur notiert – nicht ohne Freigabe ändern):
  - Knöpfe nutzen `click`/`onclick` statt eigener `pointerdown`/`pointerup`-Auswertung
    (das Ziehen der Figuren selbst nutzt Pointer Events).
  - Alles in einer Datei; Regeln (Zuggenerator) und Anzeige nicht getrennt, keine Node-Tests.
    Vorschlag: Regeln in `logik.js` auslagern und `tests/schach_regeln_test.js` schreiben
    (z. B. Zugzahlen-Test „Perft“, Rochade, en passant, Umwandlung, Patt, Remisregeln).
  - Kein Speichern des laufenden Spiels; nur die Ansicht (2D/3D) unter dem Schlüssel
    `tischschach-view` (ohne Präfix `suite.…`, siehe Frage 6 oben).
  - Kein Knopf „Zurück zur Übersicht“ (kommt mit der Startoberfläche).
  - Kein Browsertest im Ordner `tests/` (bisher nur ein einmaliger Test durch Claude).

## Tischkicker
- [ ] **Auf dem Tisch testen**: Wie viele Finger gleichzeitig? Läuft es flüssig in 4K
      (sonst `kicker.html?scale=0.5` = halbe interne Auflösung)? Griffe gut erreichbar?
- Abweichungen von den Projektregeln / Auffälligkeiten (nur notiert – nicht ohne Freigabe ändern):
  - Menüknöpfe nutzen `click`/`onclick` (das Spielfeld selbst nutzt Pointer Events).
  - Alles in einer Datei; Physik und Zeichnen nicht getrennt, keine Node-Tests.
  - Chrome meldet in der Konsole „Ignored attempt to cancel a touchmove event with
    cancelable=false“ (kommt von `preventDefault()` im `touchmove`-Empfänger) – harmlos.
  - Tastenkürzel `d` (Debug-Anzeige), `p`/`Esc` (Pause), `f` (Vollbild) – auf dem Tisch ohne
    Tastatur egal; beim Admin-Konzept bedenken.
  - Knopf „Vollbild“ / `requestFullscreen` ist im Kiosk überflüssig, schadet aber nicht.
  - Kein Knopf „Zurück zur Übersicht“ (kommt mit der Startoberfläche).
  - In `docs/STARTOBERFLAECHE.md` steht „später Kicker“ – kann jetzt in V1 (Datei gehört
    gerade dem anderen Branch, deshalb hier nicht geändert).

## Versionsnummern nachrüsten (Regel: `CLAUDE.md`, „Versionsnummern“)
- [ ] Monopoly, Schach und Touch-Test haben noch keine Modul-Versionsnummer → bei der
      nächsten Änderung am jeweiligen Modul einführen (Code-Änderung, nur nach Freigabe).

## Weitere Anwendungen
- [ ] **Uhr/Timer** (App, öffnet als Fenster, maximierbar) – Teil von V1 der Startoberfläche.
- [ ] **Bildschirmtastatur** als gemeinsamer Baustein (zum Spieler gedreht).
- [x] **Tischkicker** von Niko aufgenommen (17.12.): `spiele/kicker/kicker.html`, Version 1.0.0.
      Canvas, Multitouch (jeder Finger steuert eine Stange), ohne Bibliotheken, läuft offline.
- [ ] **Whiteboard** (Canvas, mehrere Finger gleichzeitig zeichnen).
- [ ] **Info-Anwendung** (Termine, Speiseplan, Ansprechpartner, Lageplan).
- [ ] Idle-Bildschirm / Rückkehr zur Startseite, wenn niemand den Tisch benutzt.
