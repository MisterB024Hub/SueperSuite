# Gezielte Browsertests:
#  1) Zwei Finger GLEICHZEITIG bieten in der Versteigerung (echtes Multitouch)
#  2) Speichern → Neuladen → "Gespeichertes Spiel fortsetzen" → Stand identisch
#  3) Kaputter Speicherstand wird verworfen
#  4) Bildschirmfoto in 4K (tests/bilder/4k.png) zur Sichtkontrolle
#
# Start:  python tests/ui_funktionstest.py
import asyncio, pathlib
from playwright.async_api import async_playwright

BASIS = pathlib.Path(__file__).resolve().parent
URL = (BASIS.parent / 'spiele' / 'monopoly' / 'monopoly.html').as_uri()
BILDER = BASIS / 'bilder'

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
        await page.click('text=4 Spieler'); await page.click('text=Spiel starten'); await page.wait_for_timeout(200)
        for s in ['unten', 'links', 'oben', 'rechts']:
            await page.click(f'.platzwahl[data-sitz="{s}"]'); await page.wait_for_timeout(50)

        # 1) Versteigerung: Würfel festlegen → Feld 6, nicht kaufen
        await page.evaluate("""() => { const sp = MONO.debug.spiel; const q=[2,4]; sp.zufall = () => q.length ? (q.shift()-1)/6+0.01 : Math.random(); }""")
        await page.click('.wuerfelpaar'); await page.wait_for_timeout(3500)
        await page.click('.sitz[data-sitz="unten"] .dialog >> text=Nicht kaufen'); await page.wait_for_timeout(400)
        pos = await page.evaluate("""() => ['oben','rechts'].map(s => { const el = [...document.querySelectorAll('.sitz[data-sitz="'+s+'"] .panel [data-aktion="bieten"]')].find(e => e.textContent.trim() === (s==='oben'?'+10':'+50')); const r = el.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; })""")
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

        # 4) 4K-Bild
        p4 = await b.new_page(viewport={'width': 3840, 'height': 2160})
        await p4.goto(URL); await p4.wait_for_timeout(300)
        await p4.click('text=3 Spieler'); await p4.click('text=Spiel starten'); await p4.wait_for_timeout(200)
        for s in ['unten', 'rechts', 'oben']:
            await p4.click(f'.platzwahl[data-sitz="{s}"]'); await p4.wait_for_timeout(50)
        await p4.wait_for_timeout(500)
        await p4.screenshot(path=str(BILDER / '4k.png'))
        print('4) Bildschirmfoto:', BILDER / '4k.png')

        print('Konsolenfehler:', fehler or 'keine')
        ok = t1 and t2 and t3 and not fehler
        await b.close()
    raise SystemExit(0 if ok else 1)

asyncio.run(main())
