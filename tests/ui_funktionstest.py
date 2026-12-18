# Gezielte Browsertests:
#  1) Zwei Finger GLEICHZEITIG bieten in der Versteigerung (echtes Multitouch)
#  2) Speichern → Neuladen → "Gespeichertes Spiel fortsetzen" → Stand identisch
#  3) Kaputter Speicherstand wird verworfen
#  4) Sitzplatzwahl mit 6 Spielern, Name über die Bildschirmtastatur
#  5) Bildschirmfoto in 4K mit 6 Spielern (tests/bilder/4k.png) zur Sichtkontrolle
#
# Start:  python tests/ui_funktionstest.py
import asyncio, pathlib
from playwright.async_api import async_playwright

BASIS = pathlib.Path(__file__).resolve().parent
URL = (BASIS.parent / 'spiele' / 'monopoly' / 'monopoly.html').as_uri()
BILDER = BASIS / 'bilder'

async def plaetze_waehlen(page, sitze):
    # Sitzplatzwahl (gemeinsam/js/sitzwahl.js): an jedem Platz "Mitspielen", dann "Los geht's"
    await page.click('text=Plätze wählen'); await page.wait_for_timeout(150)
    for s in sitze:
        await page.click(f'.su-sw-platz[data-sitz="{s}"] [data-a="mit"]'); await page.wait_for_timeout(40)
    await page.click(f'.su-sw-platz[data-sitz="{sitze[0]}"] [data-a="los"]'); await page.wait_for_timeout(300)

async def main():
    BILDER.mkdir(exist_ok=True)
    ok = True
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1920, 'height': 1080}, has_touch=True)
        page = await ctx.new_page()
        fehler = []
        page.on('pageerror', lambda e: fehler.append('PAGEERROR: ' + str(e)))
        page.on('console', lambda m: fehler.append(m.text) if m.type == 'error' else None)
        await page.goto(URL); await page.wait_for_timeout(300)
        await plaetze_waehlen(page, ['unten-links', 'links', 'oben-links', 'rechts'])

        # 1) Versteigerung: Würfel festlegen → Feld 6, nicht kaufen
        await page.evaluate("""() => { const sp = MONO.debug.spiel; const q=[2,4]; sp.zufall = () => q.length ? (q.shift()-1)/6+0.01 : Math.random(); }""")
        await page.click('.wuerfelpaar'); await page.wait_for_timeout(3500)
        await page.click('.sitz[data-sitz="unten-links"] .dialog >> text=Nicht kaufen'); await page.wait_for_timeout(400)
        pos = await page.evaluate("""() => ['oben-links','rechts'].map(s => { const el = [...document.querySelectorAll('.sitz[data-sitz="'+s+'"] .panel [data-aktion="bieten"]')].find(e => e.textContent.trim() === (s==='oben-links'?'+10':'+50')); const r = el.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; })""")
        cdp = await ctx.new_cdp_session(page)
        p1, p2 = pos
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': p1[0], 'y': p1[1], 'id': 1}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': p1[0], 'y': p1[1], 'id': 1}, {'x': p2[0], 'y': p2[1], 'id': 2}]})
        await page.wait_for_timeout(80)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': [{'x': p2[0], 'y': p2[1], 'id': 2}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        await page.wait_for_timeout(300)
        v = await page.evaluate("MONO.debug.spiel.z.versteigerung")
        t1 = v['gebot'] == 60
        print('1) Zwei Finger gleichzeitig:', 'OK' if t1 else 'FEHLER', '(Gebot', v['gebot'], ', erwartet 60)')

        # 2) Speichern + Neuladen + Fortsetzen
        vorher = await page.evaluate("JSON.stringify(MONO.debug.spiel.z)")
        await page.reload(); await page.wait_for_timeout(400)
        angeboten = await page.is_visible('text=Gespeichertes Spiel fortsetzen')
        await page.click('text=Gespeichertes Spiel fortsetzen'); await page.wait_for_timeout(400)
        nachher = await page.evaluate("JSON.stringify(MONO.debug.spiel.z)")
        t2 = angeboten and vorher == nachher
        print('2) Speichern/Fortsetzen:', 'OK' if t2 else 'FEHLER')

        # 3) Kaputter Speicherstand
        await page.evaluate("localStorage.setItem('monopoly-spielstand-v1', '{kaputt')")
        await page.reload(); await page.wait_for_timeout(400)
        t3 = not await page.is_visible('text=Gespeichertes Spiel fortsetzen')
        print('3) Kaputter Spielstand verworfen:', 'OK' if t3 else 'FEHLER')

        # 4) 6 Spieler, einer gibt über die Bildschirmtastatur einen Namen ein
        await page.evaluate("localStorage.removeItem('monopoly-spielstand-v1')")
        await page.reload(); await page.wait_for_timeout(400)
        await page.click('text=Plätze wählen'); await page.wait_for_timeout(150)
        alle = ['unten-rechts', 'unten-links', 'links', 'oben-links', 'oben-rechts', 'rechts']
        for s in alle:
            await page.click(f'.su-sw-platz[data-sitz="{s}"] [data-a="mit"]'); await page.wait_for_timeout(30)
        await page.click('.su-sw-platz[data-sitz="oben-links"] .su-sw-name'); await page.wait_for_timeout(250)
        for t in ['j', 'ü', 'r', 'g', 'e', 'n']:
            await page.click(f'.su-tastatur [data-t="{t}"]')
        await page.click('.su-tastatur [data-t="fertig"]'); await page.wait_for_timeout(250)
        await page.click('.su-sw-platz[data-sitz="unten-rechts"] [data-a="los"]'); await page.wait_for_timeout(400)
        sp = await page.evaluate("MONO.debug.spiel.z.spieler.map(s => [s.sitz, s.name])")
        t4 = len(sp) == 6 and ['oben-links', 'Jürgen'] in sp and sp[0][0] == 'unten-rechts'
        print('4) 6 Spieler + Name über Tastatur:', 'OK' if t4 else 'FEHLER', sp)

        # 5) 4K-Bild mit 6 Spielern
        p4 = await b.new_page(viewport={'width': 3840, 'height': 2160})
        await p4.goto(URL); await p4.wait_for_timeout(300)
        await plaetze_waehlen(p4, alle)
        await p4.wait_for_timeout(500)
        await p4.screenshot(path=str(BILDER / '4k.png'))
        print('5) Bildschirmfoto:', BILDER / '4k.png')

        print('Konsolenfehler:', fehler or 'keine')
        ok = t1 and t2 and t3 and t4 and not fehler
        await b.close()
    raise SystemExit(0 if ok else 1)

asyncio.run(main())
