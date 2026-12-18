# Startoberfläche (Stand 17.12.)

Ersatz für die Startansicht der eyefactive AppSuite. Vorlage waren Bildschirmfotos der
AppSuite (nicht im Repo). **Bedienprinzip übernehmen, Aussehen selbst gestalten** – keine
Logos, Symbole oder Grafiken von eyefactive (siehe ENTSCHEIDUNGEN Nr. 15).

Status: Konzept, Design-Entwurf und Admin-Bereich **freigegeben**; **erste Version 1.0.0
umgesetzt** (`start.html`). Der abgenommene Entwurf liegt zum Nachschlagen in
`docs/entwurf/startoberflaeche-entwurf.html`. Noch nicht auf dem echten Tisch getestet
(Checkliste unten).

---

## 1. Bälle
- Runde Symbole mit Beschriftung im Ring (Text oben und unten, damit man ihn von beiden
  Seiten lesen kann).
- **Treiben langsam** über den Tisch, auch ohne Berührung.
- **Festhalten:** Der Ball hängt wie an einem Gummiband am Finger (läuft leicht hinterher,
  schwingt kurz nach). Gehaltene Bälle sind „schwerer“ und schieben andere weg.
- **Anschießen wie beim Airhockey:** wischen und loslassen; prallen voneinander und vom
  Bildschirmrand ab und bremsen danach auf Treibtempo ab.
- **Antippen** öffnet eine **App** oder einen **Ordner** mit App-Kacheln.

## 2. Fenster (Ordner und kleine Apps)
- Öffnen sich am Ball, **zur nächsten Tischkante gedreht**.
- **Ein Finger:** ziehen wie ein Blatt Papier – außerhalb der Mitte angefasst, dreht sich das
  Fenster in Zugrichtung mit. **Zwei Finger:** verschieben, drehen, vergrößern (60–160 %).
  Mit der Maus: Ecke unten rechts ziehen = Größe.
- Ein Finger auf einer Kachel, der sich bewegt, wird zur Fenster-Geste (öffnet nichts).
- Die Fenstermitte bleibt immer auf dem Bildschirm. Kollidieren mit nichts.
- **App-Kachel antippen** öffnet die App.

## 3. Wie sich Apps öffnen
Jede App legt in ihrer `modul.js` fest, wie sie sich öffnet (`oeffnen`):

| Art | Verhalten | Beispiele |
|---|---|---|
| `vollbild` | ersetzt die Startoberfläche (eigene Seite), Größe nicht veränderbar | Monopoly, Schach, Kicker, Touch-Test |
| `fenster` | läuft als Fenster auf der Startoberfläche; **maximieren** (rastet auf die nächste Tischkante ein) und wieder verkleinern | Uhr · Timer |

## 4. Menüknopf (für alle Nutzer, in jeder App)
- **Zwei** Knöpfe: **unten links** und **oben rechts** (eine App darf den Abstand zur Kante
  ändern, z. B. der Kicker wegen seiner Pause-Knöpfe).
- Knopf **zur Mitte ziehen** → gestrichelter Zielkreis → loslassen öffnet das Rundmenü,
  gedreht zur Seite des Knopfes. Nur antippen zeigt kurz, wohin man ziehen muss.
- Punkte: **Ton an/aus, Leiser, Lauter, Hilfe** (Text und Version des Moduls); in Apps
  zusätzlich **Schließen** → zurück zur Startoberfläche. Bei Spielen ohne Speichern (Schach,
  Kicker) fragt „Schließen“ einmal nach („Sicher?“); Monopoly speichert vorher.
- Mitte oder daneben antippen schließt das Menü; nach 30 s schließt es sich selbst.
- „Drehen um 180°“ ist vorerst **nicht** dabei: Auf der Startoberfläche gibt es nichts
  Sinnvolles zu drehen, und noch keine App bietet es an (Nutzer: „erstmal mit den anfangen“).
- **Ton und Lautstärke wirken in allen Apps**, ohne deren Ton-Code zu ändern: `basis.js`
  schaltet einen Hauptregler vor den Lautsprecher (siehe ENTSCHEIDUNGEN Nr. 24).

## 5. Inhalt (V1)
| Ball | Art | Inhalt |
|---|---|---|
| Spiele | Ordner | Monopoly, Schach, Tischkicker |
| Daily | Ordner | Tageswort (Spiele, die sich täglich ändern) |
| Werkzeuge | Ordner | Touch-Test, Baustein-Test (für alle sichtbar – vom Nutzer so entschieden) |
| Uhr · Timer | App (Fenster) | Uhrzeit mit Datum; Timer mit Schnellwahl, ±1 Min, Start/Pause, Piepen am Ende |
| Whiteboard | App (Vollbild) | Malbrett: zeichnen und malen, mehrere Finger gleichzeitig |
| Info | Platzhalter | „kommt bald“ |

## 6. Admin-Bereich (freigegeben)
- **Zugang:** Tastatur **Strg+Umschalt+A**, dann **PIN** (Standard `1234`, bitte ändern).
  5 Fehlversuche → 1 Minute Sperre. Abmeldung nach 5 Minuten ohne Eingabe, Esc schließt.
  Die PIN ist nur eine Hürde für Neugierige, kein echter Schutz.
- **Aussehen:** nüchtern, nicht gedreht, normale Pixelgrößen, Maus und Tastatur.
- Änderungen landen in einem **Entwurf**; Ballgröße/Tempo sieht man sofort. **Speichern**
  prüft alles (`gemeinsam/js/einstellungen.js`), **Verwerfen** holt den alten Stand zurück.
- **Reiter:**
  1. **Versionen** – alle Module mit Version, Datum, Ordner (aus den `modul.js`).
  2. **Bälle** – ein-/ausblenden (Name, Farbe, Inhalt stehen in `start/js/konfiguration.js`).
  3. **Ruhezustand** – Startoberfläche: Fenster schließen nach X Min (Standard 5);
     Apps: zurück zur Startoberfläche nach X Min (Standard 30). 0 = nie.
  4. **Ton** – Gesamtlautstärke, Höchstwert für Nutzer, aktuelle Nutzer-Lautstärke.
  5. **Verhalten** – Ballgröße, Treib-Tempo (Vorschau sofort).
  6. **Spielstände** – anzeigen und löschen (Einträge aus `speicher` in den `modul.js`).
  7. **Diagnose** – Bildschirm/Skalierung, Bilder pro Sekunde, Finger laut Browser,
     Speicher verfügbar?, letzte 20 Fehlermeldungen aller Seiten, Neu laden, Touch-Test.
  8. **Sicherheit** – PIN ändern.
- **Speicherort:** Browser-Speicher, Schlüssel `suite.einstellungen` (mit Version und
  Prüfung). Falls Edge-Kiosk alles löscht (InPrivate), sind Änderungen nach jedem Neustart
  weg → Vorab-Test in `docs/KIOSK.md` (ENTSCHEIDUNGEN Nr. 14).
- **Später:** Bildschirmschoner, Nachtruhe, Namen/Farben/Reihenfolge der Bälle im Admin
  bearbeiten, Hintergrundbild.

---

## 7. Aufbau der Dateien

```
start.html                 die Seite, die der Kiosk startet
start/
  modul.js                 Version der Startoberfläche
  css/start.css            Aussehen (Bälle, Fenster, Kacheln, Meldungen, Admin)
  js/konfiguration.js      WAS auf der Startoberfläche liegt (Module, Bälle, Ordner)
  js/physik.js             Ballphysik – ohne Anzeige, mit Node getestet
  js/baelle.js             Bälle anzeigen
  js/fenster.js            Fenster (Ordner, kleine Apps, Platzhalter)
  js/admin.js              Admin-Bereich
  js/main.js               Module laden, Touch-Auswertung, Hauptschleife, Ruhezustand
gemeinsam/                 für ALLE Seiten
  modul.js                 Version der gemeinsamen Bausteine
  js/einstellungen.js      Einstellungen prüfen/reparieren – ohne Anzeige, mit Node getestet
  js/basis.js              window.SUITE: esc(), Speicher (Präfix suite.), Navigation,
                           Module, Hauptlautstärke, Ruhe erkennen, Fehlerprotokoll
  js/gesten.js             Rechnen für Fenstergesten – ohne Anzeige, mit Node getestet
  js/touch.js              Tippen und Ziehen/Drehen/Vergrößern mit mehreren Fingern
  js/sitze.js              6 Sitzplätze und Sitzwahl-Logik – ohne Anzeige, mit Node getestet
  js/meldung.js            gedrehte Meldungen (SUITE.Meldung) und Ja/Nein-Fragen (SUITE.Frage)
  js/tastatur.js           Bildschirmtastatur (SUITE.Tastatur), Logik mit Node getestet
  js/sitzwahl.js           Sitzplatzwahl vor einem Spiel (SUITE.Sitzwahl)
  css/bausteine.css        Aussehen von Knöpfen, Meldungen, Tastatur, Sitzwahl
  js/menueknopf.js, css/menueknopf.css   Menüknopf und Rundmenü
werkzeuge/bausteintest/    kleines Beispiel für alle Bausteine (zum Ausprobieren am Tisch)
apps/uhr/                  modul.js, uhr.js, uhr.css (kleine App im Fenster)
```

**Navigation:** Die Startoberfläche öffnet eine Vollbild-App mit `location.replace()` und
hängt `?von=start` an. „Schließen“ in der App führt mit `SUITE.zurueckZurStart()` zurück.
Wurde eine App direkt gestartet, versucht „Schließen“ zuerst das Fenster zu schließen und
geht sonst zur Startoberfläche.

**Speicher:** Alle `file://`-Seiten teilen sich einen `localStorage`. Neue Schlüssel der
Suite beginnen mit `suite.` (`suite.einstellungen`, `suite.fehler`). Ältere Schlüssel
(`monopoly-spielstand-v1`, `tischschach-view`) bleiben, damit alte Spielstände erhalten bleiben.

## 8. Neues Spiel / neue App einbinden
1. Eigenen Ordner anlegen, z. B. `spiele/memory/` mit `memory.html`.
2. `modul.js` daneben (Vorlage `spiele/monopoly/modul.js`): `id`, `name`, `version: '1.0.0'`,
   `datum`, `art`, `oeffnen` (`vollbild`/`fenster`), `datei`, `farbe`, `symbol` (SVG),
   optional `speicher` (Schlüssel für den Admin) und `hilfe`.
3. In der HTML-Datei einbinden (Pfade relativ):
   ```html
   <link rel="stylesheet" href="../../gemeinsam/css/menueknopf.css">
   <link rel="stylesheet" href="../../gemeinsam/css/bausteine.css">
   <script src="../../gemeinsam/js/einstellungen.js"></script>
   <script src="../../gemeinsam/js/basis.js"></script>
   <script src="../../gemeinsam/js/gesten.js"></script>
   <script src="../../gemeinsam/js/touch.js"></script>
   <script src="../../gemeinsam/js/sitze.js"></script>
   <script src="../../gemeinsam/js/meldung.js"></script>
   <script src="../../gemeinsam/js/tastatur.js"></script>
   <script src="../../gemeinsam/js/sitzwahl.js"></script>
   <script src="../../gemeinsam/js/menueknopf.js"></script>
   <script src="modul.js"></script>
   ```
   Wer nur den Menüknopf braucht, kann die Bausteine dazwischen weglassen (die Reihenfolge
   der übrigen bleibt). Wie man sie benutzt, zeigt `werkzeuge/bausteintest/bausteintest.html`
   (klein) und `spiele/monopoly/` (groß: Sitzwahl, Namen, gedrehte Bereiche).
   und am Ende: `SUITE.Menueknopf.einrichten({ modul: 'memory', schliessen: true, nachfrage: true });`
4. In `start/js/konfiguration.js` den Ordner in `module` eintragen und die ID in einen
   Ordner-Ball (z. B. `spiele`) oder als eigenen Ball.
5. `node tests/start_logik_test.js` und `python tests/ui_start_test.py` ausführen
   (Test 1 prüft die Liste der Module – dort die neue ID ergänzen).

Kleine Apps im Fenster (`oeffnen: 'fenster'`) bringen statt einer HTML-Datei ein Skript mit
(`fensterSkript`, `fensterStil`), das `SUITE.fensterApps.<id> = { erstellen(inhalt) {…} }`
setzt – Beispiel `apps/uhr/uhr.js`.

## 9. Checkliste für den echten Tisch
- [ ] Bälle laufen flüssig in 4K (Admin → Diagnose: Bilder pro Sekunde, Ziel 60).
- [ ] Ball festhalten/anschießen mit dem Finger fühlt sich gut an (sonst `FEDER`/`DAEMPFUNG`
      in `start/js/physik.js`).
- [ ] Mehrere Personen gleichzeitig: zwei Bälle halten, zwei Fenster bewegen.
- [ ] Fenster mit zwei Fingern drehen/vergrößern; maximierte Uhr von allen Seiten lesbar.
- [ ] Menüknopf aus beiden Ecken ziehen; „Schließen“ in Monopoly, Schach, Kicker, Touch-Test.
- [ ] Kicker: Menüknöpfe stören die Pause-Knöpfe nicht.
- [ ] Ton an/aus und Lautstärke wirken in Monopoly, Schach, Kicker und beim Timer.
- [ ] Admin mit angesteckter Tastatur: Strg+Umschalt+A, PIN ändern, Versionen prüfen.
- [ ] Nach Neustart: Einstellungen und Monopoly-Spielstand noch da? (Vorab-Test KIOSK.md)
