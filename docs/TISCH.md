# Der Tisch – Hardware, Start, Erkenntnisse

## Hardware (aus dem AppLoader-Log)
| | |
|---|---|
| Rechner | ZOTAC ZBOX (ECM73070C) |
| Betriebssystem | Windows 10 |
| Grafik | NVIDIA GeForce RTX 3060 (Treiber 2024) + Intel UHD Graphics 630 (Treiber 2020) |
| Bildschirm | 3840 × 2160 (4K), Querformat |
| OpenGL | 4.6 |
| Touch | Windows-Touch (Pointer Events); TUIO-Port 3333 im AppLoader aktiv |

## Spiele starten (ohne AppSuite)
```
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk "file:///C:/Spiele/SueperSuite/spiele/monopoly/monopoly.html" --user-data-dir="C:\Spiele\chrome-profil" --no-first-run --overscroll-history-navigation=0
```
- `--kiosk`: Vollbild, keine Adressleiste, keine Bedienelemente.
- `--user-data-dir`: eigenes Profil. Sonst übergibt Chrome an ein bereits laufendes Fenster und
  beendet sich sofort; außerdem bleibt dort der Spielstand (`localStorage`) gespeichert.
- `--overscroll-history-navigation=0`: Wischen löst kein „Zurück“ aus.
- Beenden: Knopf „Zurück zur Übersicht“ (ruft `window.close()`), sonst Alt+F4.
- `window.close()` funktioniert nur, wenn Chrome **direkt per Befehl** mit der Seite gestartet
  wurde – nicht bei Doppelklick in ein offenes Chrome.

## Noch einzurichten (mit der IT)
- Autostart beim Hochfahren (Aufgabenplanung oder Autostart-Ordner).
- Windows-Kiosk („Zugewiesener Zugriff“ / Shell-Ersatz), damit niemand an den Desktop kommt.
- Grafiktreiber Intel aktualisieren (optional, nicht ursächlich für irgendetwas bisher).

## AppSuite – nur noch zur Info
- Version: AppLoader 4.4.18.0, SDK 10.4.4.0; Apps u. a. Airhockey 2.10.2, Webbrowser 1.19.4,
  XStarter 1.7.2, MatrixView 1.20.1, PucksView 1.24.0.3.
- Ohne Lizenz (FREE-Plan) läuft alles als **Demo**: Splash-Screen alle 5 Minuten,
  Webbrowser-Modul gesperrt (`Attempt to load blacklisted library blocked: libyfWebbrowser-1.dll`).
- Über XStarter gestartete Programme werden durch den Demo-Hinweis nach 5 Minuten beendet.
- Harmlose Log-Meldungen: `Theme Update fehlgeschlagen` (Demo-Projekte), `… API is missing from app`,
  `GetPointerTouchInfo konnten nicht ausgelesen werden`, `monitoring … 409`,
  fehlender Ordner `mods\…\config\lang\`.
- Logs liegen unter `C:\eyefactive\AppSuite\…` – enthalten E-Mail und Geräte-ID, nicht teilen.
