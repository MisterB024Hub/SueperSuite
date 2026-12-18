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
| 20 | **Ordnerstruktur** (17.12., Frage 2): `start.html` im Hauptordner, `start/`, `gemeinsam/`, `spiele/…`, `apps/…`, `werkzeuge/…`; **jeder Modulordner hat eine `modul.js`** mit Name, Version, Datum, Öffnungsart, Symbol | Startseite liegt dort, wo der Kiosk sie findet; jedes Modul bleibt einzeln kopier- und testbar. `modul.js` ist der festgelegte Ablageort der Versionsnummer (Regel in `CLAUDE.md`) und liefert der Startoberfläche Kachel und Admin-Anzeige aus einer Quelle. |
| 21 | **Gemeinsame Bausteine teilen statt kopieren** über `gemeinsam/` (`window.SUITE`) (17.12., Frage 3) | Eine Fehlerbehebung wirkt überall; klassische Skripte mit relativem Pfad laufen über `file://`. Monopoly, Schach und Kicker wurden **nicht umgebaut** – sie binden nur Menüknopf und `modul.js` ein. |
| 22 | **Navigation** (17.12., Fragen 4/5): Startoberfläche öffnet Vollbild-Apps mit `location.replace()` und `?von=start`; „Schließen“ im Menüknopf führt zurück. **Kein Ausgang für normale Nutzer**; Admins über Tastatur (Admin-Bereich bzw. Strg+Alt+Entf) | Kein Browser-Verlauf, keine Sackgasse. Kleine Apps laufen als Fenster direkt auf der Startoberfläche. |
| 23 | **Speicher-Schlüssel mit Präfix `suite.`** (17.12., Frage 6); alte Schlüssel (`monopoly-spielstand-v1`, `tischschach-view`) bleiben | Alle `file://`-Seiten teilen einen `localStorage`. Alte Spielstände sollen nicht verloren gehen. |
| 24 | **Ein Hauptregler für den Ton aller Apps** (17.12.): `basis.js` ersetzt `AudioContext` durch eine Variante, deren `destination` ein Lautstärkeregler ist | Ton an/aus und Lautstärke aus dem Rundmenü wirken in jeder App, ohne deren Ton-Code zu ändern. Admin legt Gesamtlautstärke und Höchstwert fest. |
| 25 | **Admin-Bereich wie vorgeschlagen freigegeben** (17.12.): Strg+Umschalt+A, PIN (Standard 1234), nüchtern, nicht gedreht, mit Maus/Tastatur; dort sind `click` und echte Eingabefelder erlaubt | Nur eine Person mit Maus bedient ihn; Mehrfinger-Auswertung ist dort unnötig. PIN ist nur eine Hürde, kein Schutz (wer eine Tastatur hat, kommt auch an Windows). |
| 26 | **Ordner „Werkzeuge“ für alle sichtbar** (17.12., Nutzer: „erstmal“) | Ausblenden geht jederzeit im Admin-Bereich (Reiter „Bälle“). |
| 27 | **Rundmenü V1 ohne „Drehen“** (17.12.) | Nutzer: mit Ton, Lautstärke, Hilfe anfangen; auf der Startoberfläche gibt es nichts sinnvoll zu drehen. Kann nachgerüstet werden, wenn eine App es braucht. |
| 28 | **Schrift Segoe UI, Name „SueperSuite“, Testen mit Node + Playwright + Tisch-Checkliste** (17.12., Fragen 9/11/13); Windows-Skalierung und Edge/Chrome-Startoptionen erst nach dem Test am Tisch (Fragen 10/12) | Segoe UI ist auf Windows vorhanden (keine Online-Schriften). „Spielname“ in Monopoly bleibt vorerst. |

## Bewusste Vereinfachungen in Monopoly (gegenüber dem Original)
1. Bankrott gegenüber der Bank: Grundstücke gehen **unversteigert** an die Bank zurück.
2. Bankrott gegenüber einem Spieler: die 10 % Hypothekenzinsen für übernommene Grundstücke entfallen.
3. Ein Hotel kann nur verkauft werden, wenn die Bank noch 4 Häuser hat.
4. Handeln kann nur, wer gerade am Zug ist.

Jede davon kann auf Wunsch wie im Original umgesetzt werden (siehe OFFENE-PUNKTE).
