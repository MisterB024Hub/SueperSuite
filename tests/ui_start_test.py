# Browsertests für die Startoberfläche und das Zusammenspiel mit den Apps.
# Mit echten Touch-Ereignissen (über die Chrome-Schnittstelle CDP), wie auf dem Tisch.
#
#  1) Startoberfläche lädt: alle Module angemeldet, alle Bälle da, keine Fehler
#  2) Ball antippen öffnet den Ordner "Spiele" (Kacheln Monopoly, Schach, Kicker)
#  3) Zwei Finger auf dem Fenster: verschieben, drehen, vergrößern
#  4) Ball festhalten und ziehen: folgt dem Finger, fliegt nach dem Loslassen weiter
#  5) Uhr · Timer: Timer stellen und starten, maximieren rastet zur Kante ein
#  6) Menüknopf zur Mitte ziehen → Rundmenü; Lauter/Ton aus wirken auf den Hauptregler
#  7) Admin-Bereich: falsche PIN abgelehnt, Versionen vollständig, Ball ausblenden
#  8) Kachel Monopoly → Monopoly startet; Menüknopf → Schließen → zurück zur Startoberfläche
#  9) Schach und Kicker: Menüknopf da, Schließen fragt "Sicher?", dann zurück
# 10) Ruhezustand: Fenster schließen sich, App kehrt zurück (Uhr vorgespult)
# 11) Bildschirmfotos in 4K nach tests/bilder/ (Sichtkontrolle)
# 12) Baustein-Test: Feld antippen → Tastatur, mit Fingern tippen; Sitzplatzwahl;
#     Ja/Nein-Frage an einem Platz (gemeinsame Bausteine aus gemeinsam/js/)
#
# Start:  python tests/ui_start_test.py
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright

BASIS = pathlib.Path(__file__).resolve().parent
WURZEL = BASIS.parent
START = (WURZEL / 'start.html').as_uri()
BILDER = BASIS / 'bilder'

ergebnisse = []
def pruefe(name, ok, info=''):
    ergebnisse.append(ok)
    print(('OK     ' if ok else 'FEHLER ') + name + (f'  ({info})' if info != '' else ''))


class Finger:
    """Touch-Ereignisse über CDP. Mehrere Finger gleichzeitig: jeder hat eine id."""
    def __init__(self, cdp):
        self.cdp, self.liegen = cdp, {}

    async def _senden(self, art, punkte=None):
        await self.cdp.send('Input.dispatchTouchEvent', {'type': art, 'touchPoints': punkte if punkte is not None else
                            [{'x': x, 'y': y, 'id': i} for i, (x, y) in self.liegen.items()]})

    async def auf(self, i, x, y):
        self.liegen[i] = (x, y); await self._senden('touchStart')

    async def bewege(self, i, x, y):
        self.liegen[i] = (x, y); await self._senden('touchMove')

    async def ab(self, i):
        self.liegen.pop(i); await self._senden('touchEnd')

    async def tippen(self, x, y, i=9):
        await self.auf(i, x, y); await asyncio.sleep(0.05); await self.ab(i)

    async def ziehen(self, i, von, nach, schritte=12, pause=0.016):
        await self.auf(i, *von)
        for k in range(1, schritte + 1):
            await self.bewege(i, von[0] + (nach[0] - von[0]) * k / schritte, von[1] + (nach[1] - von[1]) * k / schritte)
            await asyncio.sleep(pause)
        await self.ab(i)


async def neue_seite(browser, breite=1920, hoehe=1080, faktor=1):
    ctx = await browser.new_context(viewport={'width': breite, 'height': hoehe}, has_touch=True, device_scale_factor=faktor)
    page = await ctx.new_page()
    page.fehler = []
    page.on('pageerror', lambda e: page.fehler.append('PAGEERROR: ' + str(e)))
    page.on('console', lambda m: page.fehler.append(m.text) if m.type == 'error' else None)
    return ctx, page, Finger(await ctx.new_cdp_session(page))


async def bereit(page):
    await page.wait_for_selector('body[data-bereit="1"]', timeout=8000)


async def ball(page, id_):
    return await page.evaluate(f"(() => {{ const b = SUITE.Start.Baelle.alle.find(x => x.daten.id === '{id_}'); return b ? [b.x, b.y] : null; }})()")


async def ball_antippen(page, f, id_):
    # Bälle treiben: Tempo kurz auf 0, damit der Finger sicher trifft
    await page.evaluate("SUITE.Start.Baelle.einstellen(SUITE.einstellungen.baelle.groesse, 0); SUITE.Start.Baelle.alle.forEach(b => { b.vx = 0; b.vy = 0; })")
    await asyncio.sleep(0.05)
    x, y = await ball(page, id_)
    await f.tippen(x, y)
    await asyncio.sleep(0.3)


async def mitte(page, selektor):
    return await page.evaluate(f"(() => {{ const r = document.querySelector('{selektor}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})()")


async def menue_oeffnen(page, f, seite='untenlinks'):
    von = await mitte(page, f'.sm-knopf[data-seite="{seite}"]')
    w, h = await page.evaluate('[innerWidth, innerHeight]')
    await f.ziehen(3, von, (w / 2, h / 2), schritte=15)
    await asyncio.sleep(0.2)
    return await page.evaluate("SUITE.Menueknopf.offen")


async def menue_punkt(page, f, p):
    x, y = await mitte(page, f'.sm-ebene [data-p="{p}"]')
    await f.tippen(x, y)
    await asyncio.sleep(0.15)


async def main():
    BILDER.mkdir(exist_ok=True)
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()

        # ---------------------------------------------------------------- 1
        ctx, page, f = await neue_seite(browser)
        await page.goto(START)
        await bereit(page)
        module = await page.evaluate("Object.keys(SUITE.module).sort().join(',')")
        pruefe('1) Alle Module angemeldet', module == 'bausteintest,gemeinsam,kicker,monopoly,schach,start,tageswort,touchtest,uhr,whiteboard', module)
        baelle = await page.evaluate("SUITE.Start.Baelle.alle.map(b => b.daten.id).join(',')")
        pruefe('1) Alle Bälle da', baelle == 'spiele,daily,werkzeuge,uhr,whiteboard,info', baelle)
        pruefe('1) Keine Fehler im Protokoll', await page.evaluate("SUITE.fehlerListe().length") == 0,
               await page.evaluate("JSON.stringify(SUITE.fehlerListe())"))
        vorher = await ball(page, 'info'); await asyncio.sleep(0.5); nachher = await ball(page, 'info')
        pruefe('1) Bälle treiben', vorher != nachher)

        # ---------------------------------------------------------------- 2
        await ball_antippen(page, f, 'spiele')
        kacheln = await page.evaluate("[...document.querySelectorAll('.fenster[data-id=\"spiele\"] .kachel .name')].map(e => e.textContent).join(',')")
        pruefe('2) Ordner Spiele öffnet sich', kacheln == 'Monopoly,Schach,Tischkicker', kacheln)

        # ---------------------------------------------------------------- 3
        await page.evaluate("(() => { const el = document.querySelector('.fenster[data-id=\"spiele\"]'); el._lage.x = 900; el._lage.y = 540; el._lage.w = 0; el._lage.s = 1; SUITE.Start.Fenster.setzen(el); })()")
        # Beide Finger auf die Kopfleiste (nicht auf Kacheln – dort beginnt eine
        # Fenster-Geste erst, wenn sich der Finger ein Stück bewegt hat)
        await f.auf(1, 800, 350); await f.auf(2, 1000, 350)
        for k in range(1, 11):
            # auseinander und im Uhrzeigersinn drehen
            await f.bewege(1, 800 - 4 * k, 350 - 3 * k); await f.bewege(2, 1000 + 4 * k, 350 + 3 * k)
            await asyncio.sleep(0.016)
        await f.ab(2); await f.ab(1)
        lage = await page.evaluate("document.querySelector('.fenster[data-id=\"spiele\"]')._lage")
        pruefe('3) Zwei Finger: vergrößert und gedreht', lage['s'] > 1.2 and lage['w'] > 5, f"Größe {lage['s']:.2f}, Winkel {lage['w']:.1f}°")
        # Ein Finger auf einer Kachel, der sich bewegt, verschiebt das Fenster (startet keine App)
        kx, ky = await mitte(page, '.fenster[data-id="spiele"] .kachel')
        await f.ziehen(4, (kx, ky), (kx + 150, ky + 40))
        lage2 = await page.evaluate("document.querySelector('.fenster[data-id=\"spiele\"]')._lage")
        pruefe('3) Ziehen auf einer Kachel verschiebt das Fenster', lage2['x'] > lage['x'] + 100 and page.url.endswith('start.html'))

        # ---------------------------------------------------------------- 4
        await page.evaluate("SUITE.Start.Fenster.alleSchliessen()")
        await page.evaluate("SUITE.Start.Baelle.alle.forEach(b => { b.vx = 0; b.vy = 0; })")
        x, y = await ball(page, 'info')
        await f.auf(5, x, y)
        ziel = (960, 540) if abs(x - 960) > 300 else (300, 540)
        for k in range(1, 21):
            await f.bewege(5, x + (ziel[0] - x) * k / 20, y + (ziel[1] - y) * k / 20)
            await asyncio.sleep(0.016)
        gehalten = await page.evaluate("SUITE.Start.Baelle.alle.find(b => b.daten.id === 'info').gehalten")
        await asyncio.sleep(0.5)
        bx, by = await ball(page, 'info')
        pruefe('4) Gehaltener Ball folgt dem Finger', gehalten and abs(bx - ziel[0]) < 30 and abs(by - ziel[1]) < 30, f'{bx:.0f},{by:.0f}')
        # schnell wischen und loslassen → fliegt weiter
        for k in range(1, 6):
            await f.bewege(5, ziel[0] + 40 * k, ziel[1]); await asyncio.sleep(0.016)
        await f.ab(5)
        v = await page.evaluate("(() => { const b = SUITE.Start.Baelle.alle.find(b => b.daten.id === 'info'); return Math.hypot(b.vx, b.vy); })()")
        pruefe('4) Losgelassener Ball fliegt weiter', v > 300, f'{v:.0f} px/s')

        # ---------------------------------------------------------------- 5
        await ball_antippen(page, f, 'uhr')
        offen = await page.evaluate("!!document.querySelector('.fenster[data-id=\"uhr\"] .uhr-app')")
        pruefe('5) Uhr öffnet als Fenster', offen)
        for knopf in ['ansicht-timer', 'setze-1', 'startpause']:
            await f.tippen(*await mitte(page, f'.fenster[data-id="uhr"] [data-knopf="{knopf}"]'))
            await asyncio.sleep(0.1)
        await asyncio.sleep(1.4)
        rest = await page.evaluate("document.querySelector('.uhr-rest').textContent")
        pruefe('5) Timer läuft', rest in ('00:59', '00:58'), rest)
        await page.evaluate("(() => { const el = document.querySelector('.fenster[data-id=\"uhr\"]'); el._lage.w = 100; })()")
        await f.tippen(*await mitte(page, '.fenster[data-id="uhr"] [data-tu="max"]'))
        await asyncio.sleep(0.2)
        trafo = await page.evaluate("document.querySelector('.fenster[data-id=\"uhr\"]').style.transform")
        pruefe('5) Maximiert und auf 90° eingerastet', 'rotate(90deg)' in trafo, trafo)
        await page.screenshot(path=str(BILDER / 'start-uhr-maximiert.png'))
        await f.tippen(*await mitte(page, '.fenster[data-id="uhr"] [data-tu="max"]'))
        await f.tippen(*await mitte(page, '.fenster[data-id="uhr"] [data-tu="zu"]'))
        await asyncio.sleep(0.1)
        pruefe('5) Fenster schließt', await page.evaluate("!document.querySelector('.fenster[data-id=\"uhr\"]')"))

        # ---------------------------------------------------------------- 6
        pruefe('6) Menüknopf zur Mitte ziehen öffnet das Rundmenü', await menue_oeffnen(page, f))
        await page.evaluate("window.__ctx = new AudioContext()")
        vorher = await page.evaluate("SUITE.einstellungen.ton.lautstaerke")
        await menue_punkt(page, f, 'lauter')
        nachher = await page.evaluate("SUITE.einstellungen.ton.lautstaerke")
        gain = await page.evaluate("window.__ctx.destination.gain.value")
        pruefe('6) Lauter: +10 und Hauptregler angepasst', nachher == vorher + 10 and abs(gain - nachher / 100) < 0.01, f'{vorher}→{nachher}, Regler {gain:.2f}')
        await menue_punkt(page, f, 'ton')
        gain = await page.evaluate("window.__ctx.destination.gain.value")
        gespeichert = await page.evaluate("JSON.parse(localStorage.getItem('suite.einstellungen')).daten.ton.an")
        pruefe('6) Ton aus: Regler 0 und gespeichert', gain == 0 and gespeichert is False)
        await menue_punkt(page, f, 'ton')
        await menue_punkt(page, f, 'hilfe')
        hilfe = await page.evaluate("document.querySelector('.sm-hilfe h2') && document.querySelector('.sm-hilfe h2').textContent")
        pruefe('6) Hilfe zeigt sich', hilfe == 'Startoberfläche', hilfe)
        await page.screenshot(path=str(BILDER / 'start-hilfe.png'))
        await menue_punkt(page, f, 'hilfeZu')
        await page.screenshot(path=str(BILDER / 'start-rundmenue.png'))
        pruefe('6) Kein "Schließen" auf der Startoberfläche', await page.evaluate("!document.querySelector('.sm-ebene [data-p=\"schliessen\"]')"))
        await f.tippen(80, 540)       # neben das Menü
        await asyncio.sleep(0.1)
        pruefe('6) Tippen neben das Menü schließt es', not await page.evaluate("SUITE.Menueknopf.offen"))
        # Menü vom oberen Knopf: um 180° gedreht
        await menue_oeffnen(page, f, 'obenrechts')
        trafo = await page.evaluate("document.querySelector('.sm-rund').style.transform")
        pruefe('6) Menü vom oberen Knopf ist gedreht', 'rotate(180deg)' in trafo, trafo)
        await menue_punkt(page, f, 'zu')

        # ---------------------------------------------------------------- 7
        await page.keyboard.press('Control+Shift+A')
        await page.fill('#admin-pin', '9999'); await page.click('#admin-pin-ok')
        fehler = await page.text_content('#admin-pin-fehler')
        pruefe('7) Falsche PIN abgelehnt', fehler == 'Falsche PIN', fehler)
        await page.fill('#admin-pin', '1234'); await page.click('#admin-pin-ok')
        zeilen = await page.evaluate("[...document.querySelectorAll('#admin-bereich tr')].slice(1).map(z => z.cells[0].textContent.trim() + ' ' + z.cells[1].textContent.trim())")
        alle_version = all(z.split(' ')[-1].count('.') == 2 for z in zeilen)
        pruefe('7) Versionen: 10 Module mit Versionsnummer', len(zeilen) == 10 and alle_version, '; '.join(zeilen))
        await page.screenshot(path=str(BILDER / 'start-admin-versionen.png'))
        await page.click('[data-reiter="Bälle"]')
        await page.uncheck('[data-ball="info"]')
        await page.click('#admin-speichern')
        anzahl = await page.evaluate("SUITE.Start.Baelle.alle.length")
        pruefe('7) Ball ausblenden wirkt', anzahl == 5, anzahl)
        await page.check('[data-ball="info"]'); await page.click('#admin-speichern')
        await page.click('[data-reiter="Verhalten"]')
        await page.evaluate("(() => { const r = document.querySelector('[data-pfad=\"baelle.groesse\"]'); r.value = 20; r.dispatchEvent(new Event('input')); })()")
        groesse = await page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--ball').trim()")
        await page.click('#admin-verwerfen')
        groesse2 = await page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--ball').trim()")
        pruefe('7) Vorschau der Ballgröße, Verwerfen nimmt sie zurück', groesse == '20vmin' and groesse2 == '15vmin', f'{groesse} / {groesse2}')
        for r in ['Ruhezustand', 'Ton', 'Spielstände', 'Diagnose', 'Sicherheit']:
            await page.click(f'[data-reiter="{r}"]')
        await page.fill('#admin-pin1', '4711'); await page.fill('#admin-pin2', '4711'); await page.click('#admin-pin-aendern')
        pin_ok = await page.evaluate("SUITE.einstellungen.pin === SUITE.Einstellungen.pinPruefsumme('4711')")
        pruefe('7) PIN ändern', pin_ok)
        await page.keyboard.press('Escape')
        pruefe('7) Esc schließt den Admin-Bereich', not await page.evaluate("SUITE.Start.Admin.offen"))
        pruefe('1–7) Keine Konsolenfehler', not page.fehler, page.fehler)
        await ctx.close()

        # ---------------------------------------------------------------- 8
        ctx, page, f = await neue_seite(browser)
        await page.goto(START); await bereit(page)
        await ball_antippen(page, f, 'spiele')
        await page.evaluate("(() => { const el = document.querySelector('.fenster[data-id=\"spiele\"]'); el._lage.x = 960; el._lage.y = 540; el._lage.w = 0; SUITE.Start.Fenster.setzen(el); })()")
        await asyncio.sleep(0.1)
        await f.tippen(*await mitte(page, '.kachel[data-app="monopoly"]'))
        await page.wait_for_url('**/spiele/monopoly/monopoly.html?von=start', timeout=5000)
        await asyncio.sleep(0.4)
        pruefe('8) Kachel startet Monopoly', 'monopoly.html?von=start' in page.url)
        await page.screenshot(path=str(BILDER / 'monopoly-mit-menueknopf.png'))
        pruefe('8) Monopoly: Rundmenü öffnet sich', await menue_oeffnen(page, f))
        hilfe_version = await page.evaluate("SUITE.module.monopoly.version")
        await menue_punkt(page, f, 'schliessen')
        await page.wait_for_url('**/start.html', timeout=5000)
        await bereit(page)
        pruefe('8) Schließen führt zurück zur Startoberfläche', page.url.endswith('/start.html'), f'Monopoly {hilfe_version}')

        # ---------------------------------------------------------------- 9
        for modul, datei, soll in [('schach', 'spiele/schach/schach.html', '1.1.0'), ('kicker', 'spiele/kicker/kicker.html', '1.1.0'),
                                   ('tageswort', 'spiele/tageswort/tageswort.html', '1.1.0'),
                                   ('whiteboard', 'apps/whiteboard/malbrett.html', '1.0.0'),
                                   ('touchtest', 'werkzeuge/touchtest/touchtest.html', '1.1.0'),
                                   ('bausteintest', 'werkzeuge/bausteintest/bausteintest.html', '1.0.0')]:
            await page.evaluate(f"SUITE.appStarten(SUITE.module.{modul})")
            await page.wait_for_url(f'**/{datei}?von=start', timeout=5000)
            await asyncio.sleep(1.0)
            await page.screenshot(path=str(BILDER / f'{modul}-mit-menueknopf.png'))
            knoepfe = await page.evaluate("document.querySelectorAll('.sm-knopf').length")
            version = await page.evaluate(f"SUITE.module.{modul} && SUITE.module.{modul}.version")
            await menue_oeffnen(page, f)
            await menue_punkt(page, f, 'schliessen')
            if modul not in ('touchtest', 'bausteintest', 'tageswort', 'whiteboard'):
                frage = await page.evaluate("document.querySelector('.sm-ebene [data-p=\"schliessen\"]').textContent")
                pruefe(f'9) {modul}: Schließen fragt nach', frage.strip() == 'Sicher?', frage)
                await menue_punkt(page, f, 'schliessen')
            await page.wait_for_url('**/start.html', timeout=5000)
            await bereit(page)
            pruefe(f'9) {modul}: Menüknöpfe, Version {version}, zurück zur Startoberfläche', knoepfe == 2 and version == soll)
        pruefe('8–9) Keine Konsolenfehler', not [x for x in page.fehler if 'WebGL' not in x and 'GPU' not in x], page.fehler)
        await ctx.close()

        # --------------------------------------------------------------- 10
        ctx, page, f = await neue_seite(browser)
        await page.clock.install()
        await page.goto(START)
        await page.evaluate("localStorage.setItem('suite.einstellungen', JSON.stringify({ v: 1, daten: Object.assign(SUITE.Einstellungen.standard(), { ruhe: { startMinuten: 1, appMinuten: 5 } }) }))")
        await page.reload(); await bereit(page)
        await page.evaluate("SUITE.Start.Fenster.oeffnen({ id: 'info', name: 'Info', farbe: '#b7791f', art: 'platzhalter', text: 'x' }, 500, 500)")
        await page.clock.run_for('00:30')
        noch = await page.evaluate("document.querySelectorAll('.fenster').length")
        await page.clock.run_for('00:40')
        danach = await page.evaluate("document.querySelectorAll('.fenster').length")
        pruefe('10) Ruhezustand: Fenster schließen nach 1 Minute', noch == 1 and danach == 0, f'{noch} → {danach}')
        await page.evaluate("SUITE.appStarten(SUITE.module.monopoly)")
        await page.wait_for_url('**/monopoly.html?von=start')
        await page.clock.run_for('05:10')
        await page.wait_for_url('**/start.html', timeout=5000)
        pruefe('10) Ruhezustand: App kehrt nach 5 Minuten zurück', page.url.endswith('/start.html'))
        await ctx.close()

        # --------------------------------------------------------------- 11
        ctx, page, f = await neue_seite(browser, 1920, 1080, 2)
        await page.goto(START); await bereit(page)
        # Fenster direkt öffnen (per Finger könnte ein Ball unter einem Fenster liegen)
        await page.evaluate("""(() => {
          const ball = id => SUITE.Start.Baelle.alle.find(b => b.daten.id === id).daten;
          SUITE.Start.Fenster.oeffnen(ball('spiele'), 700, 900);
          SUITE.Start.Fenster.oeffnen(ball('uhr'), 1500, 150);
        })()""")
        await asyncio.sleep(0.5)
        await page.screenshot(path=str(BILDER / 'start-4k.png'))
        print('11) Bildschirmfotos: ' + str(BILDER))
        await ctx.close()

        # --------------------------------------------------------------- 12
        ctx, page, f = await neue_seite(browser)
        await page.goto(START.replace('start.html', 'werkzeuge/bausteintest/bausteintest.html'))
        await asyncio.sleep(0.4)
        # Textfeld antippen → eigene Tastatur, unten (Feld liegt in der unteren Hälfte? egal: Winkel prüfen)
        await f.tippen(*await mitte(page, '#feld-text')); await asyncio.sleep(0.3)
        pruefe('12) Feld antippen öffnet die Bildschirmtastatur', await page.evaluate("document.querySelectorAll('.su-tastatur').length") == 1)
        for t in ['h', 'a', 'l', 'l', 'o']:
            await f.tippen(*await mitte(page, f'.su-tastatur [data-t="{t}"]'))
        # zwei Finger gleichzeitig auf zwei Tasten: beide zählen
        a = await mitte(page, '.su-tastatur [data-t="x"]'); b = await mitte(page, '.su-tastatur [data-t="y"]')
        await f.auf(1, *a); await f.auf(2, *b); await asyncio.sleep(0.05); await f.ab(1); await f.ab(2)
        await f.tippen(*await mitte(page, '.su-tastatur [data-t="fertig"]')); await asyncio.sleep(0.3)
        text = await page.text_content('#feld-text')
        pruefe('12) Getippt mit Fingern (auch zwei gleichzeitig)', text in ('Halloxy', 'Halloyx'), text)
        pruefe('12) Fertig schließt die Tastatur', await page.evaluate("document.querySelectorAll('.su-tastatur').length") == 0)
        # Sitzplatzwahl: zwei Plätze, Farbe wechseln, Start
        await f.tippen(*await mitte(page, '[data-aktion="sitzwahl"]')); await asyncio.sleep(0.2)
        for sitz in ['oben-rechts', 'links']:
            await f.tippen(*await mitte(page, f'.su-sw-platz[data-sitz="{sitz}"] [data-a="mit"]'))
        await f.tippen(*await mitte(page, '.su-sw-platz[data-sitz="links"] [data-a="farbe"]'))
        trafo = await page.evaluate("document.querySelector('.su-sw-platz[data-sitz=\"links\"]').style.transform")
        pruefe('12) Platz links ist zur linken Kante gedreht', 'rotate(90deg)' in trafo, trafo)
        await f.tippen(*await mitte(page, '.su-sw-platz[data-sitz="links"] [data-a="los"]')); await asyncio.sleep(0.3)
        karten = await page.evaluate("[...document.querySelectorAll('.spielerkarte')].map(k => k.dataset.sitz + ':' + k.querySelector('b').textContent).join(',')")
        pruefe('12) Sitzplatzwahl: Erster beginnt, Farbe gewechselt', karten == 'oben-rechts:Rot,links:Grün', karten)
        # Ja/Nein-Frage am Platz oben rechts: gedreht, "Abbrechen" antippen
        await f.tippen(*await mitte(page, '.spielerkarte[data-sitz="oben-rechts"] [data-aktion="frageSitz"]')); await asyncio.sleep(0.3)
        trafo = await page.evaluate("document.querySelector('.su-frage').style.transform")
        pruefe('12) Frage am oberen Platz ist um 180° gedreht', 'rotate(180deg)' in trafo, trafo)
        await page.screenshot(path=str(BILDER / 'bausteintest.png'))
        await f.tippen(*await mitte(page, '.su-frage [data-wahl="nein"]')); await asyncio.sleep(0.3)
        meldung = await page.evaluate("[...document.querySelectorAll('.su-meldung')].map(m => m.textContent).join('|')")
        pruefe('12) Antwort "Nein" kommt an', 'Abgebrochen' in meldung, meldung)
        pruefe('12) Keine Konsolenfehler', not page.fehler, page.fehler)
        await ctx.close()
        await browser.close()

    fehlgeschlagen = ergebnisse.count(False)
    print(f'\nStartoberfläche-Browsertests: {len(ergebnisse) - fehlgeschlagen} bestanden, {fehlgeschlagen} fehlgeschlagen')
    sys.exit(1 if fehlgeschlagen else 0)

asyncio.run(main())
