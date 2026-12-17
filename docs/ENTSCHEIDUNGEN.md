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

## Bewusste Vereinfachungen in Monopoly (gegenüber dem Original)
1. Bankrott gegenüber der Bank: Grundstücke gehen **unversteigert** an die Bank zurück.
2. Bankrott gegenüber einem Spieler: die 10 % Hypothekenzinsen für übernommene Grundstücke entfallen.
3. Ein Hotel kann nur verkauft werden, wenn die Bank noch 4 Häuser hat.
4. Handeln kann nur, wer gerade am Zug ist.

Jede davon kann auf Wunsch wie im Original umgesetzt werden (siehe OFFENE-PUNKTE).
