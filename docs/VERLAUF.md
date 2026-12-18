# Verlauf – wie das Projekt entstanden ist

Ausführliche Zusammenfassung des ursprünglichen Chats (16.–17.12.2026) mit Claude.
Kein wörtliches Protokoll, aber alle Erkenntnisse, Befehle und Einstellungen.

---

## 1. Ausgangslage
- Im Gemeinschaftsraum auf der Arbeit steht ein **eyefactive-Multitouch-Tisch**.
- Ziel: eigenes Projekt mit **Spielen**, einer **Info-Anwendung** und einem **Whiteboard**.
- Ursprünglicher Plan: alles über die **eyefactive AppSuite** (deren Verwaltungssoftware).

## 2. Was die AppSuite ist (Erkenntnisse)
- **AppSuite** = Verwaltung (Projekte, „Mods“ = angepasste App-Versionen, Views als Startmenüs).
- **AppLoader** = das Programm, das die Projekte abspielt (Vollbild-Kiosk über Windows).
- Mitgelieferte Apps u. a.: Airhockey, JumpUp, LineRacer, MagicPairs, QuizMe, VideoPuzzle,
  Whiteboard, HotSpots, ClickThrough, Webbrowser, XStarter (startet Windows-Programme),
  Start-Views: AreaView, CardsView, MatrixView, PucksView.
- Eigene Apps nur über das **eyefactive-SDK** (C++, Boost, OpenGL, Lua, Poco) → zu aufwendig.
- Idee daher: **eigene Spiele in HTML/JS**, angezeigt über die Webbrowser-App der AppSuite.

## 3. Touch-Testseite
- `werkzeuge/touchtest.html` gebaut: zeigt jeden Finger als Kreis, zählt gleichzeitige
  Berührungen, prüft Pointer-/Touch-/Maus-Ereignisse, Knöpfe an allen vier Tischkanten.
- Wichtig im Code: `touch-action: none`, sonst schluckt der Browser Gesten.
- **Noch offen:** echter Test direkt in Chrome auf dem Tisch (siehe OFFENE-PUNKTE).

## 4. Problem: Webbrowser-App zeigt nur grau
Einstellungen der Webbrowser-Mod gefunden (Startseite, „Startseite als Dateipfad“, Mobilen
Browser simulieren, Zoom, Maus-Interaktionen, Filter, Fenstereinstellungen …).
Ergebnis: **jede Seite grau** – auch example.com und google.com, auch eine frische App.
In normalem Chrome auf dem Tisch-PC lädt die HTML-Datei problemlos.

Fehlersuche, Schritt für Schritt:
1. Pfad/`file:///`-Schreibweise → nicht die Ursache (AppSuite setzt `file:///` selbst davor).
2. Internet → nicht die Ursache (lokale Datei braucht keins).
3. Zwei Grafikchips (Intel UHD 630, Treiber 2020 / NVIDIA RTX 3060, Treiber 2024) als Verdacht
   → **widerlegt**: Log zeigt `Renderer: NVIDIA GeForce RTX 3060`, OpenGL 4.6.
4. **Die echte Ursache im Log des AppLoaders:**
   ```
   Attempt to load blacklisted library blocked: libyfWebbrowser-1.dll
   yfWebbrowser API failure @yfWebbrowser_initialize   (… und alle weiteren Browser-Funktionen)
   ```
   Der AppLoader sperrt das Browser-Modul selbst.
5. Die Meldung `Can not use glFenceSync … OpenGL multithreading has been disabled` ist nur eine
   Warnung (Rückfall ohne Multithreading), nicht die Ursache.
6. `GetPointerTouchInfo konnten nicht ausgelesen werden` – unkritisch, tritt bei Maus/Touch auf.

## 5. Lizenz
- Zuerst: Gerät nicht mit Konto verbunden (`device/config` → HTTP 401, Pairing → HTTP 400).
- Konto angelegt und verknüpft → `User` gesetzt, `Realtime: connected`, 401 weg.
- Aber weiterhin: `Plan Licence: -`, `Lizenzdateien: 0`, **„Dies ist eine DEMO … blendet alle
  5 Minuten einen Splash-Screen ein“**, Browser-Bibliothek weiter auf der Blacklist.
- Kostenloser Plan („FREE“) = Demo. Bezahlpläne laut Vergleichsportalen ab ca. 69–179 €/Monat,
  XStarter laut AppStore ab 69 €/Monat.

## 6. Umweg XStarter
- XStarter startet ein Windows-Programm aus einer View heraus; schließt sich das Programm,
  geht es zurück zur AppSuite.
- Einstellungen der XStarter-Mod (funktionierend):
  - Dateipfad zur Anwendung: `chrome.exe` (Google Chrome)
  - Optionale Programmparameter:
    `--kiosk "file:///C:/…/monopoly.html" --user-data-dir="C:\…\chrome-profil" --no-first-run --overscroll-history-navigation=0`
  - Skalierungsmodus: Vollbild
  - Experteneinstellungen: Wartezeit nach Start **10 s**, Identifizierungsversuche **30**,
    Anwendung in den Vordergrund **An**, Anwendungsfenster finden über **Fenstertitel** = `Monopoly`
    (= `<title>` der Seite; Touch-Test: `Touch-Test`).
  - „Dauer der AppSuite-Inaktivität“ = **Sekunden** Sperre direkt nach dem Start (5 s ok).
- Vorher erschien ein XStarter-Steuerbildschirm („Anwendung neustarten / maximieren …“),
  weil XStarter das Chrome-Fenster nicht schnell genug fand → mit obigen Werten behoben.
- Schließen-Knopf in Monopoly und Touch-Test eingebaut (`window.close()`); funktioniert, weil
  Chrome direkt per Befehl gestartet wird. Chrome beendet sich danach komplett.

## 7. Das Aus für die AppSuite
- Mit XStarter lief Monopoly, wurde aber **nach exakt 5:00 Minuten beendet** (im Log zweimal
  belegt). Ursache: der **Demo-Hinweis** der AppSuite („Demo version – tap to continue“),
  der alle 5 Minuten erscheint. Ohne Lizenz nicht abschaltbar.
- **Entscheidung: AppSuite fällt raus.** Eigene Lösung mit Chrome im Kiosk-Modus.

## 8. Monopoly – wie es gebaut wurde
Wünsche des Nutzers (alle umgesetzt):
- Look wie Monopoly, Beispiel-Straßennamen (werden später selbst angepasst), Datei `monopoly.html`
- 2–4 Spieler; bei 2 gegenüber, ab 3 frei wählbare Tischseite
- Rundum sitzen, Brett wird nicht gedreht; **nur die Würfel** in der Mitte drehen sich zum
  Spieler am Zug; alles andere liegt vor dem jeweiligen Spieler
- Handel und Versteigerung von Anfang an dabei
- Hausregeln wählbar; Startgeld, Währung, Preise wie Standard-Monopoly (1500 €, Los 200 €)
- Einfarbige Spielsteine, Spielername = Farbe (Rot, Blau, Grün, Gelb)
- Zeitlimit oder normal als Einstellung vor dem Spiel
- Häuser erst, wenn alle Straßen einer Farbe gehören
- Würfelanimation ja, echte Würfel nein, Töne wenn sinnvoll, Speichern ja
- Protokoll der letzten Aktionen: **später**

Architektur und Qualität:
- Ordner mit `monopoly.html`, `css/style.css`, `js/daten.js`, `js/logik.js`, `js/anzeige.js`,
  `js/ton.js`, `js/main.js`.
- Logik komplett ohne DOM, transaktionssicher, mit Ereignisliste für Animationen.
- Getestet: 55 Regeltests, tausende Zufallspartien, >4000 echte Klicks, echtes Multitouch,
  Speichern/Fortsetzen, 4K. Dabei gefunden und behoben: Rundungsfehler bei Hypotheken
  (200 × 1,1 = 220,000…03 → hätte 221 € ergeben).
- Layout-Verbesserungen nach Sichtkontrolle: Dialoge bei 2 Spielern neben dem Brett,
  Versteigerung direkt in den Spielerbereichen (Brett bleibt frei), seitliche Plätze mit eigenem
  Layout, Trennstellen in Straßennamen (`Leucht|turm|platz`).

## 9. Weitere Ideen aus dem Chat
- **Tischkicker**: kein Backend nötig; Physik im Browser (Canvas), Multitouch Pflicht,
  ggf. Matter.js lokal. Schritte: Touchtest → eine Stange → Ball/Banden → Kollision/Tore.
- **Backend (Java)** nur sinnvoll für mehrere Geräte, Bestenlisten, dauerhafte Speicherung –
  dann als lokaler Webserver (z. B. Javalin) auf `localhost`, Frontend bleibt HTML/JS.
- **Eigene Startoberfläche** als Ersatz für die AppSuite (HTML im Kiosk oder Electron).

## 10. Folgechat (17.12.2026) – Bestandsaufnahme und Kiosk-Konzept
- Repo vollständig gelesen und geprüft: Regeltests 55/55, 1500 Zufallspartien ohne Fehler,
  Browser-Funktionstest 4/4 bestanden. Gefundene Auffälligkeiten → `docs/OFFENE-PUNKTE.md`.
- Frage „HTML oder Electron?“: **HTML bleibt.** Abschotten muss Windows leisten, nicht die App.
- Kiosk: **Variante A** (Edge, Windows „Zugewiesener Zugriff“) wird zuerst getestet,
  Variante B (Chrome statt Desktop in eigenem Konto) ist Rückfall. Anleitung: `docs/KIOSK.md`.
- Offene Kernfrage: Edge-Kiosk läuft vermutlich InPrivate → Spielstände nach Neustart weg?
  Speichern in eigene Dateien kann der Browser nicht; Alternativen: Variante B oder kleiner
  lokaler Server. Entscheidung nach dem Vorab-Test.
- Eingabefelder sind erlaubt – mit eigener, zum Spieler gedrehter Bildschirmtastatur.
- Startoberfläche: interaktiv und verspielt wie die AppSuite-Startansichten, eigenes Design.
  Nutzer liefert Fotos/Videos → Design-Entwurf → erste Version.
- Zusammenarbeit: zweiter Entwickler mit eigenem Claude-Chat und Branch; Regeln in `CLAUDE.md`.

## 11. Schach (17.12.2026)
- Niko bringt ein eigenes 3D-Schach mit (eine HTML-Datei, three.js aus dem Internet als ES-Modul).
- Erst unverändert übernommen, dann offline-fähig gemacht: three.js 0.160.0 lokal
  (`build/three.min.js`, unverändert) und `RoomEnvironment` als klassisches Skript;
  der Spielcode steht jetzt in einer sofort ausgeführten Funktion statt in einem Modul.
- Geprüft mit Playwright über `file://` bei blockiertem Netzwerk, 4K: keine Netzwerkanfragen,
  keine Fehler, Touch-Züge e2–e4 / e7–e5 funktionieren; fehlt der Ordner `bibliothek/`,
  erscheint sofort ein Hinweis. Offene Punkte → `docs/OFFENE-PUNKTE.md`, Abschnitt Schach.
- Danach Code lesbarer gemacht (Wunsch von Niko): nur Kommentare und Zeilenumbrüche, Namen
  unverändert. Geprüft, dass sich nichts am Verhalten ändert: JavaScript-Syntaxbaum (acorn),
  CSS-Regeln und HTML-Struktur vorher/nachher identisch; Browsertest erneut bestanden.

## 12. Konzept Startoberfläche und Versionsnummern (17.12.2026)
- Nutzer liefert Bildschirmfotos der AppSuite-Startansicht (Bälle, Ordnerfenster, Rundmenü).
  Konzept daraus abgestimmt → `docs/STARTOBERFLAECHE.md`:
  Bälle treiben langsam und lassen sich anschießen; Ordner sind freie Fenster; Spiele nur im
  Vollbild, kleine Apps (Uhr/Timer) als Fenster mit Maximieren/Minimieren; zwei Menüknöpfe
  (unten links, oben rechts) zum Zur-Mitte-Ziehen; App-Kachel antippen öffnet die App.
  V1: Ordner Spiele und Werkzeuge, Apps Uhr/Timer, Whiteboard, Info.
- Admin-Bereich per Tastenkombination + PIN vorgeschlagen (noch nicht freigegeben).
- Neue Pflichtregel: **jedes Modul hat eine eigene Versionsnummer**, alle werden im
  Admin-Bereich angezeigt → `CLAUDE.md`, Abschnitt „Versionsnummern“.

## 13. Tischkicker (17.12.2026)
- Niko bringt einen fertigen Tischkicker mit (eine HTML-Datei, Canvas, keine Bibliotheken,
  läuft ohne Umbau offline). Aufgenommen als `spiele/kicker/kicker.html`, einzige Änderung:
  Versionsnummer `1.0.0` (Pflichtregel).
- Geprüft mit Playwright über `file://` bei blockiertem Netzwerk, 4K: Anstoß, zwei Finger
  gleichzeitig an zwei Stangen (Rot unten, Blau oben) schieben, seitlich wischen dreht die
  Stange, 20 s Spiel ohne Fehler, keine Netzwerkanfragen.

## 14. Erste Version der Startoberfläche (17.12.2026)
- Design-Entwurf (klickbarer Prototyp) vom Nutzer abgenommen; Wünsche dabei: gehaltener Ball
  hängt wie an einem Gummiband am Finger, weichere Zusammenstöße; Ordner mit einem Finger
  ziehen und dabei drehen, mit zwei Fingern vergrößern. Admin-Bereich freigegeben,
  Ordner „Werkzeuge“ für alle sichtbar, übrige Empfehlungen übernommen (ENTSCHEIDUNGEN 20–28).
- Gebaut: `start.html` + `start/` (Startoberfläche 1.0.0), `gemeinsam/` (1.0.0: Speicher,
  Navigation, Hauptlautstärke, Fehlerprotokoll, Menüknopf), `apps/uhr/` (Uhr · Timer 1.0.0).
  Monopoly, Schach, Kicker und Touch-Test bekamen Menüknopf und `modul.js` (je 1.1.0);
  Touch-Test liegt jetzt in `werkzeuge/touchtest/`.
- Beim Testen gefunden und behoben: Ist eine App stark beschäftigt (3D-Schach im Test), kam
  ein kurzer Tipp im Rundmenü als „lang gedrückt“ an → im Menü zählt nur noch, dass der Finger
  sich kaum bewegt hat. Beim Kicker lagen die Menüknöpfe auf seinen Pause-Knöpfen → Abstand
  zur Kante je App einstellbar.
- Neue Tests: `tests/start_logik_test.js` (111 Prüfungen), `tests/ui_start_test.py`
  (38 Prüfungen mit echten Touch-Ereignissen). Noch nicht auf dem echten Tisch getestet.

## 15. Grundgerüst Teil 2 (18.12.2026)
- Nutzer gab die Punkte 1–5 frei: eigene Bildschirmtastatur (ohne @, je Spieler eine),
  gemeinsame Touch-Auswertung, gedrehte Meldungen und Ja/Nein-Fragen, Sitzplatzwahl mit
  6 Plätzen (lange Seiten je 2, kurze je 1) und Monopoly als großes Beispiel umgebaut
  (2–6 Spieler). Statt einer leeren Vorlage: Baustein-Test im Ordner Werkzeuge.
- Gebaut: `gemeinsam/` 1.1.0 (`touch.js`, `sitze.js`, `meldung.js`, `tastatur.js`,
  `sitzwahl.js`, `css/bausteine.css`, `gesten.js` aus `start/` hierher verschoben),
  Startoberfläche 1.0.1 (nutzt die gemeinsamen Meldungen), Monopoly 2.0.0 (Sitzwahl, Namen,
  2–6 Spieler, zwei neue Farben Lila/Türkis, Spielstand-Version 2 – alte Spielstände passen
  nicht mehr), `werkzeuge/bausteintest/` 1.0.0.
- Beim Testen gefunden und behoben: Sechs Tastaturen überlappten sich in den Ecken → kleiner und
  an den langen Seiten zur Mitte gerückt. Monopoly-Spielerbereiche bei zwei Spielern an einer
  Seite zu eng → kompakte halbe Bereiche, Dialoge zur Brettmitte verankert. Meldungen lagen auf
  dem Spielerbereich → weiter zur Tischmitte gerückt.
- Tests: 61 Regeltests, 1500 Zufallspartien mit 2–6 Spielern, 148 Logikprüfungen der
  Startoberfläche/Bausteine, Browsertests (Monopoly 5, Startoberfläche 47) alle bestanden.
  Noch nicht auf dem echten Tisch getestet.

## 16. Ball „Daily“ und Tageswort (18.12.2026)
- Wunsch: eine Kugel mit Spielen, die sich täglich ändern. Zuerst geprüft: Online-Rätsel
  (spelltower.org, wordleplay.com) abgeschottet im iframe + Browser-Richtlinie. Technisch
  machbar, aber rechtlich nicht sauber (kein Betreiber bzw. Einbett-Verbot in den
  Nutzungsbedingungen) → zurückgestellt (ENTSCHEIDUNGEN Nr. 34).
- Stattdessen bringt Niko ein eigenes Spiel mit: **Tageswort** (eine HTML-Datei, offline).
  Aufgenommen als `spiele/tageswort/` 1.0.0 im neuen Ball „Daily“ (Startoberfläche 1.1.0).
  Änderungen gegenüber dem Original: Menüknopf/gemeinsame Bausteine, `touch-action: none`
  (sonst Zoomen mit zwei Fingern), Speicher über `SUITE.speicher` (Präfix `suite.`).
- Tests: Startoberfläche-Browsertest 48/48, eigener Test (Ball öffnen, Wort per Touch erraten,
  Speicher, Neuladen, keine Netzwerkanfragen) bei 3840×2160 und 1920×1080. Noch nicht am Tisch.

## 17. Whiteboard = Malbrett (18.12.2026)
- Niko bringt ein fertiges Malbrett mit (eine HTML-Datei). Es ersetzt den Platzhalter
  „Whiteboard“: Der Ball heißt weiter so und öffnet direkt `apps/whiteboard/malbrett.html`
  (Whiteboard 1.0.0, Startoberfläche 1.2.0).
- Angepasst: Google Fonts entfernt (offline), Menüknopf, `touch-action: none`, Speicher
  `suite.malbrett`, Vorschau-Reste entfernt, und – vom Nutzer gewählt – **mehrere Finger
  gleichzeitig**: vorher verbanden sich zwei Finger zu einer Zickzack-Linie, jetzt hat jeder
  Finger seinen eigenen Strich.
- Bewusst offen gelassen: kleine Bedienleisten auf echtem 4K, Menüknöpfe über Bleistift und
  „Neues Blatt“ (siehe OFFENE-PUNKTE).
