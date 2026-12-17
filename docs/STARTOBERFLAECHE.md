# Startoberfläche – Konzept (Entwurf, Stand 17.12.)

Ersatz für die Startansicht der eyefactive AppSuite. Vorlage waren Bildschirmfotos der
AppSuite (nicht im Repo). **Bedienprinzip übernehmen, Aussehen selbst gestalten** – keine
Logos, Symbole oder Grafiken von eyefactive (siehe ENTSCHEIDUNGEN Nr. 15).

Status: Konzept abgestimmt, **Design-Entwurf und Umsetzung noch nicht freigegeben**.

---

## 1. Bälle
- Runde Symbole mit Beschriftung im Ring (Text läuft im Kreis, damit man ihn von allen
  Seiten lesen kann).
- **Treiben langsam** über den Tisch, auch ohne Berührung.
- Lassen sich **wie beim Airhockey anschießen** (wischen), prallen voneinander und vom
  Bildschirmrand ab.
- **Antippen** öffnet:
  - eine **App** direkt (z. B. Whiteboard), oder
  - einen **Ordner** (z. B. „Spiele“) mit App-Kacheln.

## 2. Ordner (Fenster)
- Öffnen sich beim Antippen des Balls als Fenster („Fenster in Fenster“).
- **Frei verschiebbar, drehbar, vergrößerbar** (mit zwei Fingern) – mit Mindest- und
  Höchstgröße, damit es ein Fenster bleibt.
- Kollidieren **weder** mit Bällen **noch** mit anderen Fenstern.
- Mehrere Ordner gleichzeitig offen, auch von verschiedenen Personen.
- **App-Kachel antippen** öffnet die App.

## 3. Wie sich Apps öffnen
Jede App legt in ihren Angaben fest, **wie sie sich standardmäßig öffnet**:

| Art | Verhalten | Beispiele |
|---|---|---|
| **Vollbild** | ersetzt den Startbildschirm, Größe nicht veränderbar | alle Spiele (Monopoly, Schach, Kicker) |
| **Fenster** | öffnet klein bzw. als Fenster wie die Ordner; lässt sich **maximieren und wieder minimieren** | Uhr/Timer, später Notizen o. Ä. |

## 4. Menüknopf (für alle Nutzer)
- **Zwei** kleine Knöpfe: **unten links** und **oben rechts**.
- Den Knopf **zur Mitte ziehen** → ein Rundmenü erscheint.
- Inhalt (V1): **Ton an/aus, Lautstärke, Drehen um 180°, Hilfe**; in Apps zusätzlich
  **Schließen** (zurück zur Startoberfläche). Weitere Punkte können später dazukommen.
- Derselbe Knopf ist **in jeder App** der Weg zum Schließen → gemeinsamer Baustein für alle
  Apps.

## 5. Inhalt der ersten Version (V1)
| Ball | Art | Inhalt |
|---|---|---|
| Spiele | Ordner | Monopoly, Schach (später Kicker …) |
| Werkzeuge | Ordner | Touch-Test (ggf. nur für Admins sichtbar – noch klären) |
| Uhr/Timer | App (Fenster) | neu zu bauen |
| Whiteboard | App | neu zu bauen bzw. Platzhalter |
| Info | App | neu zu bauen bzw. Platzhalter |

## 6. Admin-Bereich (Vorschlag – noch nicht freigegeben, außer Versionsanzeige)
- **Zugang:** Tastenkombination auf der Tastatur (Vorschlag **Strg+Umschalt+A**), danach
  **PIN**. Automatisches Abmelden nach einigen Minuten ohne Eingabe. Keine von Windows
  belegten Kombinationen (Strg+Alt+Entf, Win-Taste).
- **Aussehen:** bewusst nüchtern und **nicht gedreht** (Admin sitzt mit Maus und Tastatur an
  einer Seite): Einstellungsseite über dem abgedunkelten Startbildschirm, links Reiter,
  rechts Einstellungen, unten Speichern / Verwerfen / Schließen, Prüfung jeder Eingabe.
- **Inhalt:**
  1. **Versionen** *(vom Nutzer ausdrücklich gewünscht)*: Versionsnummer der Startoberfläche,
     der gemeinsamen Bausteine und **jedes einzelnen Moduls** (Monopoly, Schach, Whiteboard …),
     jeweils mit Datum. Regeln dazu: `CLAUDE.md`, Abschnitt „Versionsnummern“.
  2. Bälle und Ordner: Name, Symbol, Farbe, Art, Ordnerinhalt, Reihenfolge, ausblenden.
  3. Ruhezustand: nach X Minuten ohne Berührung alles schließen, optional Bildschirmschoner,
     Nachtzeiten.
  4. Ton: Gesamtlautstärke und Höchstwert für Nutzer.
  5. Verhalten: Ballgröße, Tempo, Abprallen, Fenstergrößen, Hintergrundbild.
  6. Spielstände anzeigen und löschen.
  7. Diagnose: Bildschirmgröße/Skalierung, Bilder pro Sekunde, letzte Fehlermeldungen,
     Touch-Test, Neu laden.
  8. PIN ändern.
- **Speicherort der Admin-Einstellungen:** Grundeinstellungen in einer Datei
  (`einstellungen.js`, im Repo), Änderungen aus dem Admin-Bereich im Browser-Speicher.
  Achtung: Falls Edge-Kiosk alles löscht (InPrivate), sind Admin-Änderungen nach jedem
  Neustart weg → Vorab-Test in `docs/KIOSK.md` entscheidet (ENTSCHEIDUNGEN Nr. 14).

## 7. Noch offen
- Freigabe der Admin-Vorschläge (Abschnitt 6).
- Design-Entwurf (Farben, Ballgestaltung, Hintergrund) – Hintergrund ist vorerst egal.
- Fragen 2–6 und 9–13 in `docs/OFFENE-PUNKTE.md` (Ordnerstruktur, gemeinsame Bausteine,
  Navigation, Speicher-Schlüssel, Schrift …).
- Ist der Ordner „Werkzeuge“ für alle sichtbar oder nur im Admin-Modus?
