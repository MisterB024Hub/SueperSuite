# Dauertest über die echte Oberfläche: zufällige Klicks auf alles, was antippbar ist.
# Prüft nach jedem Klick: Geld nie negativ, Häuser/Hotels-Vorrat stimmt,
# angezeigtes Geld = Geld im Spielstand, keine Fehler in der Browser-Konsole.
#
# Start:  python tests/ui_dauertest.py
# Voraussetzung: pip install playwright  und  python -m playwright install chromium
import asyncio, random, json, pathlib
from playwright.async_api import async_playwright

URL = (pathlib.Path(__file__).resolve().parent.parent / 'spiele' / 'monopoly' / 'monopoly.html').as_uri()
random.seed(11)
GEWICHT = {'wuerfeln': 6, 'zugBeenden': 6, 'kaufen': 5, 'ablehnen': 2, 'bieten': 3, 'aussteigen': 3, 'schuldenBezahlen': 8,
  'bankrottFrage': 0.4, 'bankrottJa': 3, 'feld': 0.6, 'bauen': 4, 'hypothek': 1.5, 'verkaufen': 1, 'abloesen': 1,
  'handelStart': 0.3, 'handelFeld': 2, 'handelGeld': 1, 'handelSenden': 2, 'handelAnnehmen': 2, 'handelAblehnen': 1,
  'handelGegen': 0.5, 'dialogZu': 1, 'karteOk': 5, 'kaution': 2, 'freikarte': 2, 'handelPartner': 3, 'handelKarte': 0.5}

# Alle sichtbaren, nicht verdeckten antippbaren Elemente mit Bildschirmposition
KANDIDATEN = """() => {
  const out = [];
  document.querySelectorAll('.sitz:not(.leer) [data-aktion], .wuerfelpaar.bereit').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width < 3 || r.height < 3) return;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
    const oben = document.elementFromPoint(x, y);
    if (!oben || !(el === oben || el.contains(oben))) return;
    out.push([el.dataset.aktion, x, y]);
  });
  return out;
}"""
PRUEFEN = """() => {
  const sp = MONO.debug.spiel; if (!sp) return '';
  const z = sp.z; const f = [];
  z.spieler.forEach((s,i) => { if (!Number.isInteger(s.geld) || s.geld < 0) f.push('geld ' + i + ' ' + s.geld); });
  let h = 0, ho = 0; z.besitz.forEach(b => { if (!b) return; if (b.h === 5) ho++; else h += b.h; });
  if (h + z.vorrat.haeuser !== 32 || ho + z.vorrat.hotels !== 12) f.push('vorrat');
  if (!MONO.debug.anzeige.sperre) z.spieler.forEach(s => {
    const el = document.querySelector('.sitz[data-sitz="' + s.sitz + '"] .geld');
    const soll = s.geld.toLocaleString('de-DE') + '\\u00a0€';
    if (el && el.textContent !== soll) f.push('anzeige geld ' + s.name + ': ' + el.textContent + ' statt ' + soll);
  });
  return f.join('; ');
}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1920, 'height': 1080})
        # Animationen 12x schneller
        await page.add_init_script("""(() => { const st = window.setTimeout; window.setTimeout = (fn, ms, ...a) => st(fn, (ms||0) > 20 ? ms/12 : ms, ...a); })()""")
        fehler = []
        def melde(t):
            fehler.append(t); print('FEHLER', t, flush=True)
        page.on('console', lambda m: melde(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: melde('PAGEERROR: ' + str(e)))
        await page.goto(URL); await page.wait_for_timeout(300)
        stat = {'klicks': 0, 'beendet': 0, 'aktionen': {}}
        for nr, anzahl in enumerate([2, 3, 6, 2, 5, 4]):
            await page.evaluate("MONO.debug.anzeige.handler.neuJa()"); await page.wait_for_timeout(150)
            if nr == 3: await page.click('text=Mit Zeitlimit'); await page.click('text=30 Min')
            if nr in (1, 4): await page.click('text=Frei-Parken-Topf'); await page.click('text=Doppeltes Geld auf Los')
            if nr == 5: await page.click('text=Versteigerung')
            # Sitzplatzwahl: zufällige Plätze von den 6 möglichen
            await page.click('text=Plätze wählen'); await page.wait_for_timeout(150)
            sitze = random.sample(['unten-rechts', 'unten-links', 'links', 'oben-links', 'oben-rechts', 'rechts'], anzahl)
            for s in sitze:
                await page.click(f'.su-sw-platz[data-sitz="{s}"] [data-a="mit"]'); await page.wait_for_timeout(30)
            await page.click(f'.su-sw-platz[data-sitz="{sitze[0]}"] [data-a="los"]'); await page.wait_for_timeout(150)
            # Wenig Startgeld, damit Partien schneller enden
            await page.evaluate("() => { MONO.debug.spiel.z.spieler.forEach(s => s.geld = 600); MONO.debug.anzeige.render(); }")
            for schritt in range(900):
                if nr == 3 and schritt == 200: await page.evaluate("() => { MONO.debug.spiel.z.restZeitMs = 1500; }")
                if await page.evaluate("document.querySelector('.ueberlagerung.offen') !== null"):
                    stat['beendet'] += 1; break
                for _ in range(100):
                    if not await page.evaluate('MONO.debug.anzeige.sperre'): break
                    kand = [k for k in await page.evaluate(KANDIDATEN) if k[0] == 'karteOk']
                    if kand: await page.mouse.click(kand[0][1], kand[0][2])
                    await page.wait_for_timeout(20)
                kand = [k for k in await page.evaluate(KANDIDATEN) if GEWICHT.get(k[0], 0) > 0]
                if not kand: await page.wait_for_timeout(30); continue
                a, x, y = random.choices(kand, weights=[GEWICHT[k[0]] for k in kand])[0]
                await page.mouse.click(x, y)
                stat['klicks'] += 1; stat['aktionen'][a] = stat['aktionen'].get(a, 0) + 1
                await page.wait_for_timeout(10)
                r = await page.evaluate(PRUEFEN)
                if r: melde(f'Spiel {nr} Schritt {schritt}: {r}')
                if len(fehler) > 8: break
            z = await page.evaluate("MONO.debug.spiel ? [MONO.debug.spiel.phase, MONO.debug.spiel.z.zug] : ['-','-']")
            print(f'Spiel {nr+1} ({anzahl} Spieler): Phase {z[0]}, Zug {z[1]}', flush=True)
            if len(fehler) > 8: break
        print(json.dumps(stat, ensure_ascii=False))
        print('Fehler gesamt:', len(fehler))
        await b.close()

asyncio.run(main())
