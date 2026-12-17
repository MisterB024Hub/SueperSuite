# Entscheidungen

| # | Entscheidung | Warum |
|---|---|---|
| 1 | **Spiele in HTML/CSS/JS** statt eyefactive-SDK (C++) | Passt zum Lernziel (HTML), läuft überall, testbar am eigenen PC; SDK wäre viel Aufwand und nur über eyefactive verfügbar. |
| 2 | **Kein Backend** für Monopoly und Kicker | Alles passiert an einem Gerät; Echtzeit-Physik im Browser hat keine Verzögerung. Backend erst bei mehreren Geräten/Bestenlisten. |
| 3 | **AppSuite fällt raus** | FREE-Plan = Demo: Webbrowser gesperrt, Demo-Hinweis beendet externe Programme nach 5 Minuten. Lizenz kostet monatlich. |
| 4 | **Chrome im Kiosk-Modus** als Laufzeitumgebung | Funktioniert auf dem Tisch, kostenlos, Vollbild, Touch, `localStorage`. |
| 5 | **Ordnerstruktur pro Spiel** mit getrennten Dateien | Übersichtlich zum Anpassen und Lernen; `daten.js` enthält alle Namen/Preise. |
| 6 | **Keine ES-Module**, gemeinsames Objekt `window.MONO` | Module funktionieren über `file://` nicht. |
| 7 | **Eigene Touch-Auswertung** (pointerdown/up) | `click` ist bei mehreren Fingern unzuverlässig; so kann z. B. in der Versteigerung gleichzeitig geboten werden. |
| 8 | **Brett wird nie gedreht**, nur Würfel drehen sich | Wunsch des Nutzers: wie am echten Tisch; jeder hat seine Sachen vor sich. |
| 9 | **Versteigerung im Spielerbereich** statt in Dialogen | Bei 4 Spielern hätten 4 Dialoge das Brett verdeckt. |
| 10 | **Logs nie ins Repo** | Enthalten E-Mail-Adresse und Geräte-ID. |
| 11 | **HTML im Browser, kein Electron** (17.12.) | Abschotten („niemand kommt an Windows“) leistet Windows, nicht die App – auch eine Electron-App wäre nur ein Vollbildprogramm. Electron brächte Node, Build-Schritt und Installation, aber keine zusätzliche Sicherheit. |
| 12 | **Kiosk: Variante A** – Edge mit Windows „Zugewiesener Zugriff“; **Variante B** (eigenes Konto, Chrome statt Desktop) als Rückfall (17.12.) | A ist der offizielle Kiosk-Modus von Windows, ohne Registry-Bastelei, leicht mit der IT abzustimmen. Offen: Startet A eine `file://`-Seite, und bleiben Spielstände erhalten (Edge-Kiosk läuft vermutlich InPrivate)? → Vorab-Test in `docs/KIOSK.md`. |
| 13 | **Eingabefelder erlaubt, mit eigener Bildschirmtastatur** (17.12.) | Die Windows-Tastatur erscheint nur an der unteren Kante und lässt sich nicht drehen; Spieler sitzen rundum. Eigene HTML-Tastatur erscheint vor dem Spieler, zu seiner Kante gedreht. Windows-Tastatur wird abgeschaltet (kein Fluchtweg). |
| 14 | **Dauerhaftes Speichern: Entscheidung nach dem Vorab-Test** (17.12.) | Ein Browser darf keine Dateien schreiben (JSON/.js nur lesbar, z. B. für Einstellungen). Löscht Edge-Kiosk die Spielstände, dann entweder Variante B (Chrome-Profil behält `localStorage`) oder ein kleiner lokaler Server (z. B. PowerShell), der echte JSON-Dateien schreibt. |
| 15 | **Startoberfläche interaktiv und verspielt** nach dem Vorbild der AppSuite-Startansichten, aber **eigenes Design** (17.12.) | Wunsch des Nutzers. Bedienprinzip übernehmen (z. B. schwebende, verschiebbare Kacheln), Aussehen selbst gestalten – keine Kopie von eyefactive. Vorlage: Fotos/Videos vom Nutzer. |
| 16 | **Zwei Entwickler, je eigener Claude-Branch, Mergen nur durch Menschen** (17.12.) | Siehe Abschnitt „Zusammenarbeit und Git“ in `CLAUDE.md`. |
| 17 | **Ausnahme Bibliothek: three.js 0.160.0 für das 3D-Schach**, lokal in `spiele/schach/bibliothek/` (17.12., freigegeben von Niko) | 3D-Grafik ohne Bibliothek wäre unverhältnismäßig viel Arbeit. Verwendet wird die offizielle, unveränderte Datei `build/three.min.js` (klassisches Skript, legt `window.THREE` an) – kein Build-Schritt, läuft über `file://` und ohne Internet. `RoomEnvironment` gibt es nur als ES-Modul und wurde von Hand in ein klassisches Skript umgewandelt. Neuere three.js-Versionen haben kein `three.min.js` mehr → Version nur nach Absprache ändern. Ablage beim Spiel, weil die gemeinsame Ordnerstruktur (`gemeinsam/`) noch nicht entschieden ist. |
| 18 | **Eigene Versionsnummer für jedes Modul**, angezeigt im Admin-Bereich (17.12.) | Wunsch des Nutzers: nach einer Änderung prüfen können, ob auf dem Tisch die richtige Version läuft. Regeln für alle Claude-Chats in `CLAUDE.md`, Abschnitt „Versionsnummern“. |
| 19 | **Konzept Startoberfläche**: treibende, anschießbare Bälle; Ordner als freie Fenster; Spiele nur im Vollbild, kleine Apps als Fenster mit Maximieren/Minimieren; zwei Menüknöpfe (unten links, oben rechts) zum Zur-Mitte-Ziehen; Admin-Bereich per Tastenkombination (17.12.) | Antworten des Nutzers auf die Konzeptfragen; Einzelheiten in `docs/STARTOBERFLAECHE.md`. |

## Bewusste Vereinfachungen in Monopoly (gegenüber dem Original)
1. Bankrott gegenüber der Bank: Grundstücke gehen **unversteigert** an die Bank zurück.
2. Bankrott gegenüber einem Spieler: die 10 % Hypothekenzinsen für übernommene Grundstücke entfallen.
3. Ein Hotel kann nur verkauft werden, wenn die Bank noch 4 Häuser hat.
4. Handeln kann nur, wer gerade am Zug ist.

Jede davon kann auf Wunsch wie im Original umgesetzt werden (siehe OFFENE-PUNKTE).
