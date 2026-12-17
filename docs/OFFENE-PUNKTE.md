# Offene Punkte

Reihenfolge = Vorschlag. Vor jeder Umsetzung: Vorschlag machen, Freigabe abwarten.

## Als Nächstes
- [ ] **Touch-Test in Chrome auf dem Tisch** (`werkzeuge/touchtest.html` per Kiosk-Befehl):
      Wie viele Finger gleichzeitig? Kommen Pointer Events an? Ergebnis in `docs/TISCH.md` eintragen.
- [ ] **Monopoly auf dem Tisch** per Kiosk-Befehl testen (ohne AppSuite), länger als 5 Minuten.
- [ ] **Eigene Startoberfläche** („Übersicht“) als Ersatz für die AppSuite: große Kacheln für
      Spiele/Info/Whiteboard; Spiele öffnen und per „Zurück zur Übersicht“ zurückkehren.
      Klären: reine HTML-Seite im Kiosk (Spiele als Unterseiten, Rückkehr per Link) oder Electron.
      Achtung: wenn die Spiele von der Übersicht aus geöffnet werden, muss „Zurück zur Übersicht“
      zur Übersicht navigieren statt `window.close()` aufzurufen.
- [ ] Mit der IT: Autostart und Windows-Kiosk einrichten.

## Monopoly
- [ ] Im Spielmenü „Pausieren und zur Übersicht“ (Spielstand behalten). Bisher nur auf dem Startbildschirm.
- [ ] **Protokoll der letzten Aktionen in der Brettmitte** (vom Nutzer für später vorgemerkt).
- [ ] Eigene Straßennamen und Spieltitel (Platzhalter „Spielname“ in `js/anzeige.js`).
- [ ] Optional: die vier Vereinfachungen wie im Original (siehe `docs/ENTSCHEIDUNGEN.md`).
- [ ] Optional: Spielernamen per Bildschirmtastatur statt Farbnamen.

## Weitere Anwendungen
- [ ] **Tischkicker** (Canvas, Multitouch, ohne Backend): erst eine Stange per Finger,
      dann Ball/Banden, dann Kollision und Tore.
- [ ] **Whiteboard** (Canvas, mehrere Finger gleichzeitig zeichnen).
- [ ] **Info-Anwendung** (Termine, Speiseplan, Ansprechpartner, Lageplan).
- [ ] Idle-Bildschirm / Bildschirmschoner, wenn niemand den Tisch benutzt.
