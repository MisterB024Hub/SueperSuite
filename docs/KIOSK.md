# Kiosk-Modus – Einrichtung und Verwaltung

Ziel: Der Tisch startet von selbst in unsere Startseite. Normale Nutzer bedienen nur per
Touch und kommen nicht an Windows heran. Admins kommen mit angesteckter Tastatur und Maus
an ihr eigenes Windows-Konto.

Gewählter Weg: **Variante A – „Zugewiesener Zugriff“ (Windows) mit Microsoft Edge.**
Edge ist wie Chrome ein Chromium-Browser; unsere Seiten laufen darin unverändert.
Falls Variante A an einem der Tests in Schritt 1 scheitert, wechseln wir auf Variante B
(eigenes Windows-Konto mit Chrome statt Desktop) – siehe ganz unten.

> Hinweis: Diese Anleitung ist **noch nicht am Tisch erprobt**. Die Menünamen können je nach
> Windows-10-Version leicht abweichen. Was am Tisch anders aussieht, bitte hier korrigieren.

---

## 0. Voraussetzungen prüfen

| Was | Wo nachsehen | Nötig |
|---|---|---|
| Windows-Edition | Einstellungen → System → Info → „Edition“ | **Pro, Enterprise oder Education** (Home geht nicht) |
| Windows-Version | dort → „Version“ | 1809 oder neuer (besser 21H2/22H2) |
| Edge-Version | Edge → `edge://settings/help` | 87 oder neuer |
| Admin-Rechte | – | lokales Admin-Konto auf dem Tisch |
| IT | – | klären, ob der PC zentral verwaltet wird (Domäne, Richtlinien) |

**Ablageort der Dateien:** Die Suite muss in einem Ordner liegen, den **jedes** Konto lesen
darf, also z. B. `C:\Spiele\SueperSuite\` – **nicht** im Benutzerordner des Admins
(`C:\Users\…`), denn darauf hat das Kiosk-Konto keinen Zugriff.

---

## 1. Vorab-Test am normalen Desktop (ohne etwas einzurichten)

Edge hat einen Kiosk-Modus, den man auch von Hand starten kann. Damit prüfen wir die zwei
offenen Fragen, **bevor** wir Windows umstellen.

Eingabeaufforderung (cmd) öffnen und eingeben (eine Zeile, Pfad anpassen):

```
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --kiosk "file:///C:/Spiele/SueperSuite/spiele/monopoly/monopoly.html" --edge-kiosk-type=fullscreen --no-first-run
```

Beenden: **Alt+F4**.

Checkliste:

- [ ] **Startet die lokale Datei?** Monopoly erscheint im Vollbild, ohne Adressleiste.
- [ ] **Touch funktioniert?** Würfeln, zwei Finger gleichzeitig (Versteigerung).
- [ ] **Bleibt der Spielstand erhalten?** Spiel starten, ein paar Züge, mit Alt+F4 beenden,
      Befehl erneut starten → erscheint „Gespeichertes Spiel fortsetzen“?
      (Edge-Kiosk läuft vermutlich „InPrivate“ – dann ist der Stand weg. Genau das prüfen wir.)
- [ ] **Töne** hörbar (nach der ersten Berührung)?
- [ ] **Startoberfläche:** denselben Befehl mit `…/SueperSuite/start.html` statt
      `…/monopoly.html` starten. Bälle bewegen sich flüssig? Ball „Spiele“ antippen →
      Monopoly starten → Menüknopf in der Ecke zur Mitte ziehen → „Schließen“ führt zurück?
- [ ] **Bleiben Einstellungen erhalten?** Im Rundmenü auf „Lauter“ tippen (z. B. 80 %),
      mit Alt+F4 beenden, neu starten → steht die Lautstärke noch auf 80 %?

Ergebnis bitte unten unter „Testergebnisse“ eintragen. Danach entscheiden wir, ob Variante A
bleibt.

---

## 2. Kiosk einrichten (Zugewiesener Zugriff)

Als **Admin** angemeldet:

1. Einstellungen → Konten → **Familie & andere Benutzer** → **Zugewiesenen Zugriff einrichten**
   (bzw. „Kiosk einrichten“) → **Erste Schritte**.
2. **Name für das Kiosk-Konto** eingeben, z. B. `Tisch`. Windows legt dieses lokale Konto
   selbst an und meldet es künftig beim Hochfahren **automatisch** an.
3. **App auswählen:** Microsoft Edge.
4. **Art:** „**Als digitale oder interaktive Anzeige**“ (Vollbild, keine Bedienelemente).
   *Nicht* „Als öffentlicher Browser“ – der zeigt eine Adressleiste.
5. **URL:** `file:///C:/Spiele/SueperSuite/start.html`
   (die Startoberfläche; von dort werden alle Spiele und Apps geöffnet).
6. Falls angeboten: **Neustart nach Leerlauf** – fürs Erste **aus** lassen (sonst wird ein
   laufendes Spiel zurückgesetzt). Die Rückkehr zur Startseite übernimmt später unsere Seite.
7. Schließen und den PC **neu starten**. Er sollte direkt in die Seite starten.

---

## 3. Fluchtwege schließen

Diese Einstellungen gelten für den ganzen PC oder werden im Kiosk-Konto gemacht. Für die
Gruppenrichtlinien: als Admin `gpedit.msc` starten (gibt es ab Windows Pro).

| Fluchtweg | Abhilfe |
|---|---|
| Wischen vom Bildschirmrand (Info-Center, Taskansicht) | gpedit: Computerkonfiguration → Administrative Vorlagen → Windows-Komponenten → **Edgebenutzeroberfläche** → „**Wischen vom Rand zulassen**“ = **Deaktiviert**. Gleiches unter Benutzerkonfiguration, falls vorhanden. |
| Langes Drücken = Rechtsklick | Systemsteuerung → **Stift und Toucheingabe** → Toucheingabe → „Gedrückt halten“ → Einstellungen → Haken bei „Gedrückt halten für Rechtsklick“ **entfernen**. (Unsere Seiten sperren das Kontextmenü zusätzlich selbst.) |
| Windows-Bildschirmtastatur springt auf | Einstellungen → Geräte → Eingabe → „Bildschirmtastatur anzeigen, wenn … keine Tastatur angeschlossen“ = **Aus**. Wir verwenden eine eigene, zum Spieler gedrehte Tastatur. |
| Neustart-Hinweise von Windows Update | Einstellungen → Update und Sicherheit → **Nutzungszeit ändern** (z. B. 6–23 Uhr). Neustarts dann nachts. |
| Bildschirm geht aus / Energiesparen | Einstellungen → System → Netzbetrieb und Energiesparen → Bildschirm und Energiesparmodus: **Nie**. |
| Benachrichtigungen | Einstellungen → System → Benachrichtigungen → **Aus** (im Kiosk-Konto). |

Was keine Software verhindert: Einschaltknopf, USB-Anschlüsse, Stecker. Das muss das Gehäuse
leisten.

### Test nach der Einrichtung

- [ ] PC startet ohne Eingabe in die Seite.
- [ ] Wischen von allen vier Rändern → nichts passiert.
- [ ] Langes Drücken → kein Menü.
- [ ] Mit mehreren Fingern wild wischen/zoomen → Seite bleibt, wie sie ist.
- [ ] Nach einer Weile Leerlauf: Bildschirm bleibt an.
- [ ] Admin-Zugang (Abschnitt 4) funktioniert.

---

## 4. Verwaltung durch Admins

**Hineinkommen:** Tastatur anstecken → **Strg+Alt+Entf** → **Abmelden** (bzw. „Benutzer
wechseln“) → mit dem **Admin-Konto** anmelden. Dort gibt es den normalen Desktop.

**Zurück in den Kiosk:** Admin abmelden und PC neu starten – das Kiosk-Konto meldet sich
wieder automatisch an.

**Neue Version der Suite einspielen:**
1. Als Admin anmelden.
2. Den Ordner `C:\Spiele\SueperSuite\` durch die neue Version ersetzen (USB-Stick oder
   `git pull`, falls Git installiert ist).
3. Optional vorher am Desktop testen (Befehl aus Schritt 1).
4. Neu starten.

**Startseite (URL) ändern oder Kiosk entfernen:** Einstellungen → Konten → Familie & andere
Benutzer → Zugewiesener Zugriff → Kiosk anklicken → ändern bzw. **Kiosk entfernen**.

**Fehlersuche:** Am Admin-Desktop die Seite mit dem Befehl aus Schritt 1 **ohne** `--kiosk`
öffnen und **F12** drücken (Entwicklerwerkzeuge, Konsole).

**Logs:** Windows- und Browser-Logs können persönliche Daten enthalten → nie ins Repo.

---

## 5. Rückfall: Variante B (nur falls Variante A scheitert)

Eigenes Windows-Konto `Tisch` mit automatischer Anmeldung; statt der Windows-Oberfläche
startet ein kleines Skript, das Chrome im Kiosk-Modus mit eigenem Profil startet und bei
Absturz neu startet. Spielstände bleiben dauerhaft erhalten. Wird ausgearbeitet, wenn nötig.

---

## Testergebnisse

| Datum | Test | Ergebnis | Bemerkung |
|---|---|---|---|
| | Edition / Version / Edge-Version | | |
| | Schritt 1: lokale Datei startet | | |
| | Schritt 1: Spielstand nach Neustart erhalten | | |
| | Schritt 3: Fluchtwege geschlossen | | |
