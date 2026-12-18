# Offene Punkte

Reihenfolge = Vorschlag. Vor jeder Umsetzung: Vorschlag machen, Freigabe abwarten.
Wer an einem Punkt arbeitet, schreibt dahinter **[in Arbeit: Name]** (siehe `CLAUDE.md`,
„Zusammenarbeit und Git“), damit nicht zwei Chats dasselbe anfassen.

## Fahrplan Startoberfläche (Stand 18.12.)
1. [ ] **Vorab-Test am Tisch** nach `docs/KIOSK.md`, Schritt 1 (Nutzer): Startet Edge-Kiosk eine
       `file://`-Seite? Bleibt der Monopoly-Spielstand nach Neustart erhalten? Ergebnis in die
       Tabelle in `docs/KIOSK.md` → danach Entscheidung Variante A/B bzw. lokaler Server.
2. [x] **Fotos** der AppSuite-Startansicht geliefert; Konzept abgestimmt →
       `docs/STARTOBERFLAECHE.md` (17.12.).
3. [x] **Design-Entwurf** abgenommen, Admin-Bereich freigegeben (17.12.) → Entwurf in
       `docs/entwurf/`.
4. [x] **Erste Version** gebaut (17.12.): Startoberfläche 1.0.0, gemeinsame Bausteine 1.0.0,
       Uhr · Timer 1.0.0; Monopoly, Schach, Kicker, Touch-Test eingebunden (je 1.1.0).
       Siehe `docs/STARTOBERFLAECHE.md`.
4a. [ ] **Startoberfläche auf dem Tisch testen** – Checkliste in `docs/STARTOBERFLAECHE.md`,
       Abschnitt 9 (Nutzer). Danach Feinschliff (Ballgefühl, Größen, Farben).
5. [ ] Kiosk endgültig einrichten (`docs/KIOSK.md`, Schritte 2–4), mit der IT abstimmen.

## Weitere Tischtests
- [ ] **Touch-Test in Chrome/Edge auf dem Tisch** (`werkzeuge/touchtest/touchtest.html`,
      auch über Startoberfläche → Werkzeuge):
      Wie viele Finger gleichzeitig? Kommen Pointer Events an? Bildschirm-Faktor
      (Windows-Skalierung, z. B. 150 %)? Ergebnis in `docs/TISCH.md` eintragen.
- [ ] **Monopoly auf dem Tisch** im Kiosk testen, länger als 5 Minuten.
- [ ] **Schrift prüfen**: Monopoly nutzt zuerst „Arial Narrow“ – die gibt es auf Windows 10 nur
      mit Office. Fehlt sie, wird Segoe UI genommen (breiter) → Straßennamen auf Überlauf prüfen.

## Grundsatzfragen zur Startoberfläche – alle entschieden (17.12.)
Fragen 1–9, 11, 13 → ENTSCHEIDUNGEN Nr. 11, 16, 19–28. Noch offen, aber erst nach dem Tischtest:
- **Windows-Skalierung** beim Touch-Test notieren (Admin → Diagnose zeigt sie an).
- **Chrome/Edge-Startoptionen** (z. B. `--disable-pinch`, `--noerrdialogs`,
  `--disable-session-crashed-bubble`, `--autoplay-policy=no-user-gesture-required`, `--lang=de`)
  – nach dem Vorab-Test festlegen, nur nach Freigabe.

## Startoberfläche – als Nächstes / später
- [ ] Bildschirmschoner und Nachtruhe (Admin → Ruhezustand).
- [ ] Bälle im Admin bearbeiten (Name, Farbe, Reihenfolge, Ordnerinhalt) – bisher nur in
      `start/js/konfiguration.js`; im Admin nur ein-/ausblenden.
- [ ] Hintergrundbild wählbar.
- [ ] „Drehen“ im Rundmenü, sobald eine App es anbietet.
- [ ] Ruhezustand-Änderungen gelten erst nach Neuladen der Seite (bewusst einfach gehalten).

## Bekannte Auffälligkeiten im Code (nur notiert – nicht ohne Freigabe beheben)
- ~~XStarter-Texte in `LIESMICH.txt`, `main.js`, `touchtest.html`~~ → mit der Startoberfläche
  behoben (17.12.).
- `werkzeuge/touchtest/touchtest.html` nutzt `click` und feste `px`-Größen (auf 4K sehr klein).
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
- [x] „Zurück zur Übersicht“ und Menüknopf → „Schließen“ führen zur Startoberfläche;
      Spielstand wird vorher gespeichert (Monopoly 1.1.0, 17.12.).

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
  - ~~Kein Knopf „Zurück zur Übersicht“~~ → Menüknopf der Suite (Schach 1.1.0, 17.12.).
  - Browsertest: nur Öffnen und Schließen über die Startoberfläche (`tests/ui_start_test.py`),
    kein Test des Spiels selbst.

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
  - ~~Kein Knopf „Zurück zur Übersicht“~~ → Menüknopf der Suite; Version steht jetzt in
    `spiele/kicker/modul.js` (Kicker 1.1.0, 17.12.). Kicker ist in V1 im Ordner „Spiele“.
  - Die Menüknöpfe sitzen beim Kicker etwas weiter innen (über/unter den Pause-Knöpfen).

## Versionsnummern nachrüsten (Regel: `CLAUDE.md`, „Versionsnummern“)
- [x] Alle Module haben eine Versionsnummer in ihrer `modul.js` (17.12.); der Admin-Bereich
      zeigt sie unter „Versionen“.

## Weitere Anwendungen
- [x] **Uhr · Timer** 1.0.0 (17.12.): Fenster auf der Startoberfläche, maximierbar.
- [ ] Uhr · Timer: optional Stoppuhr, mehrere Timer, eigener Signalton wählbar.
- [x] **Grundgerüst Teil 2** (18.12.): gemeinsame Bausteine 1.1.0 – Bildschirmtastatur,
      Touch-Auswertung, Meldungen/Ja-Nein-Fragen, Sitzplatzwahl (6 Plätze); Monopoly 2.0.0
      mit 2–6 Spielern und Namen; Baustein-Test 1.0.0 im Ordner Werkzeuge; Startoberfläche 1.0.1.
- [ ] **Bausteine am Tisch prüfen** mit dem Baustein-Test (Werkzeuge): Tastaturgröße und
      -lage an allen 6 Plätzen, mehrere Tastaturen gleichzeitig, Lesbarkeit gedrehter
      Meldungen, Sitzwahl mit 6 Personen; Monopoly mit 5–6 Spielern (halbe Spielerbereiche).
- [ ] **Schach und Kicker auf die gemeinsame Sitzwahl** umstellen – nur mit Niko absprechen.
- [ ] Bildschirmtastatur später evtl. mit @ und Sonderzeichen (Nutzer: „erstmal kein @“).
- [x] **Tischkicker** von Niko aufgenommen (17.12.): `spiele/kicker/kicker.html`, Version 1.0.0.
      Canvas, Multitouch (jeder Finger steuert eine Stange), ohne Bibliotheken, läuft offline.
- [x] **Whiteboard** 1.0.0 (18.12.): Malbrett (`apps/whiteboard/malbrett.html`), der Ball
      „Whiteboard“ öffnet es direkt. Mehrere Finger zeichnen gleichzeitig, läuft offline.
- [ ] Malbrett, bewusst noch nicht geändert (Nutzer: erst nur Mehrfinger): Bedienleisten sind in
      Pixeln gebaut → auf echtem 4K sehr klein; die Menüknöpfe der Suite liegen auf dem Bleistift
      (unten links) und auf „Neues Blatt“ (oben rechts). Am Tisch ansehen und entscheiden.
- [ ] Malbrett: „Kopieren“ (Zwischenablage) und die eigene Farbe (Windows-Farbdialog) im
      Kiosk prüfen; Knöpfe reagieren auf `click`, nicht `pointerdown`.
- [x] **Ball „Daily“** (18.12.) mit Nikos **Tageswort** 1.0.0 (`spiele/tageswort/`): tägliches
      Worträtsel, offline. Startoberfläche 1.1.0.
- [x] Tageswort 1.1.0 (18.12.): Knopf „Zur Tischübersicht“ (Haus) links in der Kopfzeile –
      ohne den Menüknopf zur Mitte ziehen zu müssen.
- [ ] Tageswort am Tisch prüfen: Größe von Tastatur und Kopfzeile in echtem 4K (Breiten sind
      teils in px begrenzt: Kopfzeile 1100 px, Tastatur 1200 px), Bedienung von der Gegenseite (⟲).
- [ ] Tageswort, Kleinigkeiten (nur mit Niko): Knöpfe reagieren auf `click` statt `pointerdown`;
      je Tag bleiben zwei Speicher-Einträge liegen (alte Tage nie gelöscht, wenig Platz, wächst aber).
- [ ] Weitere Daily-Spiele (eigene Offline-Spiele). Online-Tagesrätsel fremder Seiten zurückgestellt
      (ENTSCHEIDUNGEN Nr. 34) – nur mit Erlaubnis des Betreibers und Freigabe der IT.
- [ ] **Info-Anwendung** (Termine, Speiseplan, Ansprechpartner, Lageplan).
- [x] Rückkehr zur Startseite, wenn niemand den Tisch benutzt (Ruhezustand, im Admin einstellbar).
- [ ] Idle-Bildschirm (Bildschirmschoner) – siehe „Startoberfläche – später“.
