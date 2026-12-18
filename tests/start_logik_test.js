// Tests für die Rechenteile der Startoberfläche (ohne Browser):
//   - gemeinsam/js/einstellungen.js  (Prüfen und Reparieren der Einstellungen)
//   - start/js/physik.js             (Bälle: Gummiband, Abprallen, Zusammenstöße)
//   - gemeinsam/js/gesten.js         (Fenster: ziehen, drehen, vergrößern)
//   - gemeinsam/js/sitze.js          (6 Sitzplätze, Logik der Sitzplatzwahl)
//   - gemeinsam/js/tastatur.js       (Bildschirmtastatur: Tastenlogik)
//   - apps/uhr/uhr.js → zeitText     (Anzeige der Restzeit)
// Start:  node tests/start_logik_test.js
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

global.window = global;
const WURZEL = path.join(__dirname, '..');
for (const f of ['gemeinsam/js/einstellungen.js', 'start/js/physik.js', 'gemeinsam/js/gesten.js',
                 'gemeinsam/js/sitze.js', 'gemeinsam/js/tastatur.js', 'apps/uhr/uhr.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(WURZEL, f), 'utf8'), { filename: f });
}
const { Einstellungen: E, Physik: P, Gesten: G, Sitze: S, Tastatur: T, fensterApps } = global.SUITE;

let bestanden = 0, fehlgeschlagen = 0;
function pruefe(name, bedingung, info) {
  if (bedingung) bestanden++;
  else { fehlgeschlagen++; console.log('FEHLER:', name, info !== undefined ? JSON.stringify(info) : ''); }
}
const nahe = (a, b, toleranz = 1e-6) => Math.abs(a - b) <= toleranz;

// reproduzierbarer Zufall
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ======================= Einstellungen ======================= */
{
  const std = E.standard();
  pruefe('Standard ist gültig', E.pruefen(std).fehler.length === 0, E.pruefen(std).fehler);
  pruefe('Standard-PIN ist 1234', std.pin === E.pinPruefsumme('1234'));
  pruefe('PIN-Prüfsumme unterscheidet', E.pinPruefsumme('1234') !== E.pinPruefsumme('1235'));

  for (const unsinn of [undefined, null, 42, 'text', [], { version: 99 }]) {
    const r = E.pruefen(unsinn);
    pruefe('Unsinn → Standard: ' + JSON.stringify(unsinn), JSON.stringify(r.werte) === JSON.stringify(std));
  }

  const roh = E.standard();
  roh.ton.lautstaerke = 500; roh.ton.gesamt = 'laut'; roh.ruhe.startMinuten = -3;
  roh.baelle.groesse = 99; roh.baelle.versteckt = ['info', '<b>', 5]; roh.pin = 'xyz';
  const r = E.pruefen(roh);
  pruefe('Lautstärke begrenzt', r.werte.ton.lautstaerke === 100);
  pruefe('Text statt Zahl → Standard', r.werte.ton.gesamt === 100);
  pruefe('Negative Minuten → 0', r.werte.ruhe.startMinuten === 0);
  pruefe('Ballgröße begrenzt', r.werte.baelle.groesse === 22);
  pruefe('Versteckt gefiltert', JSON.stringify(r.werte.baelle.versteckt) === '["info"]');
  pruefe('Kaputte PIN → Standard-PIN', r.werte.pin === E.pinPruefsumme('1234'));
  pruefe('Fehler werden gemeldet', r.fehler.length >= 6, r.fehler);
  pruefe('Eingabe nicht verändert', roh.ton.lautstaerke === 500);

  const h = E.standard(); h.ton.hoechstwert = 50; h.ton.lautstaerke = 80;
  pruefe('Nutzer nie über Höchstwert', E.pruefen(h).werte.ton.lautstaerke === 50);

  const t = E.standard(); t.ton.gesamt = 50; t.ton.lautstaerke = 60;
  pruefe('Tonfaktor = gesamt × nutzer', nahe(E.tonFaktor(t), 0.3));
  t.ton.an = false;
  pruefe('Ton aus → Faktor 0', E.tonFaktor(t) === 0);

  pruefe('PIN 4 Ziffern gültig', E.pinGueltig('0000'));
  pruefe('PIN 3 Ziffern ungültig', !E.pinGueltig('123'));
  pruefe('PIN mit Buchstaben ungültig', !E.pinGueltig('12a4'));
}

/* ======================= Physik ======================= */
{
  const welt = { W: 1920, H: 1080, r: 81, treib: 23.76 };   // Ballgröße 15 % bei Full HD

  // Verteilen: keine Überlappung
  const z = rng(1);
  const orte = P.verteilen(5, welt, z);
  let ueberlapp = 0;
  for (let i = 0; i < orte.length; i++) for (let j = i + 1; j < orte.length; j++) {
    if (Math.hypot(orte[i].x - orte[j].x, orte[i].y - orte[j].y) < 2 * welt.r) ueberlapp++;
  }
  pruefe('Verteilen ohne Überlappung', ueberlapp === 0);

  // Lange Simulation mit wilden Schüssen: Bälle bleiben im Bild, kaum Überlappung, keine NaN
  for (let seed = 1; seed <= 20; seed++) {
    const zz = rng(seed);
    const baelle = P.verteilen(6, welt, zz).map(o => P.neuerBall(o.x, o.y, welt, zz));
    let maxUeber = 0, kaputt = false, raus = false;
    for (let bild = 0; bild < 60 * 30; bild++) {                // 30 Sekunden bei 60 Bildern/s
      if (bild % 120 === 0) {                                    // alle 2 s ein harter Schuss
        const b = baelle[Math.floor(zz() * baelle.length)];
        b.vx = (zz() - 0.5) * 6000; b.vy = (zz() - 0.5) * 6000;
        P.schussBegrenzen(b, 10.8);
      }
      P.schritt(baelle, 1 / 60, welt, zz);
      for (const b of baelle) {
        if (![b.x, b.y, b.vx, b.vy].every(Number.isFinite)) kaputt = true;
        if (b.x < welt.r - 0.5 || b.x > welt.W - welt.r + 0.5 || b.y < welt.r - 0.5 || b.y > welt.H - welt.r + 0.5) raus = true;
      }
      for (let i = 0; i < baelle.length; i++) for (let j = i + 1; j < baelle.length; j++) {
        maxUeber = Math.max(maxUeber, 2 * welt.r - Math.hypot(baelle[i].x - baelle[j].x, baelle[i].y - baelle[j].y));
      }
    }
    pruefe('Physik ohne NaN (Lauf ' + seed + ')', !kaputt);
    pruefe('Bälle bleiben im Bild (Lauf ' + seed + ')', !raus);
    pruefe('Überlappung höchstens 25 % des Radius (Lauf ' + seed + ')', maxUeber < welt.r * 0.25, maxUeber);
  }

  // Gummiband: Ball folgt dem Finger, läuft hinterher, kommt zur Ruhe
  {
    const b = P.neuerBall(500, 500, welt, rng(3));
    b.gehalten = true;
    let maxAbstand = 0;
    for (let k = 0; k < 30; k++) {                    // Finger zieht 0,5 s lang nach rechts
      b.zx = 500 + k * 20; b.zy = 500;
      P.schritt([b], 1 / 60, welt, Math.random);
      maxAbstand = Math.max(maxAbstand, Math.hypot(b.zx - b.x, b.zy - b.y));
    }
    pruefe('Gummiband: Ball läuft hinterher', maxAbstand > 5 && maxAbstand < 150, maxAbstand);
    for (let k = 0; k < 60; k++) P.schritt([b], 1 / 60, welt, Math.random);   // Finger hält 1 s still
    pruefe('Gummiband: Ball kommt unter dem Finger zur Ruhe', Math.hypot(b.zx - b.x, b.zy - b.y) < 2, [b.x, b.zx]);
    b.gehalten = false;
  }

  // Geschossener Ball bremst auf Treibtempo ab
  {
    const b = P.neuerBall(960, 540, welt, rng(4));
    b.vx = 1500; b.vy = 0;
    for (let k = 0; k < 60 * 15; k++) P.schritt([b], 1 / 60, welt, rng(5));
    const v = Math.hypot(b.vx, b.vy);
    pruefe('Schuss bremst auf Treibtempo ab', v <= welt.treib * 1.05 && v > 0, v);
  }

  // Gehaltener Ball ist schwerer: schiebt den anderen weg, wird selbst kaum verschoben
  {
    const a = P.neuerBall(500, 500, welt, rng(6)), c = P.neuerBall(600, 500, welt, rng(7));
    a.vx = a.vy = c.vx = c.vy = 0;
    a.gehalten = true; a.zx = 500; a.zy = 500;
    P.schritt([a, c], 1 / 60, Object.assign({}, welt, { treib: 0 }), Math.random);
    pruefe('Gehaltener Ball schiebt den anderen weg', (c.x - 600) > 3 * Math.abs(a.x - 500), [a.x, c.x]);
  }

  // Tempo 0: Bälle rollen aus
  {
    const w0 = Object.assign({}, welt, { treib: 0 });
    const b = P.neuerBall(960, 540, w0, rng(8));
    b.vx = 300;
    for (let k = 0; k < 60 * 10; k++) P.schritt([b], 1 / 60, w0, rng(9));
    pruefe('Tempo 0: Ball rollt aus', Math.hypot(b.vx, b.vy) < 1);
  }
}

/* ======================= Gesten ======================= */
{
  pruefe('Kante unten → 0°', G.kantenWinkel(960, 1000, 1920, 1080) === 0);
  pruefe('Kante oben → 180°', G.kantenWinkel(960, 30, 1920, 1080) === 180);
  pruefe('Kante links → 90°', G.kantenWinkel(20, 540, 1920, 1080) === 90);
  pruefe('Kante rechts → -90°', G.kantenWinkel(1900, 540, 1920, 1080) === -90);

  pruefe('Einrasten 40° → 0°', G.einrasten(40) === 0);
  pruefe('Einrasten 50° → 90°', G.einrasten(50) === 90);
  pruefe('Einrasten 200° → -180/180', Math.abs(G.einrasten(200)) === 180);
  pruefe('Einrasten -100° → -90°', G.einrasten(-100) === -90);
  pruefe('Winkel normieren 370 → 10', G.normWinkel(370) === 10);

  const start = { x: 500, y: 500, w: 0, s: 1 };
  // Zwei Finger auseinander: doppelter Abstand → Größe begrenzt auf 1,6
  let r = G.zweiFinger(start, { x: 450, y: 500 }, { x: 550, y: 500 }, { x: 400, y: 500 }, { x: 600, y: 500 });
  pruefe('Zwei Finger: Vergrößern', nahe(r.s, 1.6) && nahe(r.x, 500) && nahe(r.w, 0), r);
  // Zwei Finger zusammen: begrenzt auf 0,6
  r = G.zweiFinger(start, { x: 400, y: 500 }, { x: 600, y: 500 }, { x: 490, y: 500 }, { x: 510, y: 500 });
  pruefe('Zwei Finger: Verkleinern begrenzt', nahe(r.s, 0.6), r);
  // Zwei Finger um 90° drehen und verschieben
  r = G.zweiFinger(start, { x: 450, y: 500 }, { x: 550, y: 500 }, { x: 600, y: 550 }, { x: 600, y: 650 });
  pruefe('Zwei Finger: Drehen + Verschieben', nahe(r.w, 90) && nahe(r.x, 600) && nahe(r.y, 600) && nahe(r.s, 1), r);

  // Ein Finger in der Mitte: nur verschieben, keine Drehung
  r = G.einFinger(start, { x: 500, y: 500 }, { x: 560, y: 520 }, 300);
  pruefe('Ein Finger in der Mitte: verschiebt', nahe(r.x, 560) && nahe(r.y, 520) && nahe(r.w, 0), r);
  // Ein Finger am rechten Rand, nach oben gezogen: dreht sich, angefasster Punkt bleibt unter dem Finger
  let lage = { x: 500, y: 500, w: 0, s: 1 }, fx = 780, fy = 500;
  for (let k = 0; k < 40; k++) {
    const neu = { x: fx, y: fy - 5 };
    lage = G.einFinger(lage, { x: fx, y: fy }, neu, 330);
    fx = neu.x; fy = neu.y;
  }
  pruefe('Ein Finger am Rand: Fenster dreht sich mit', lage.w < -5, lage.w);
  pruefe('Ein Finger: Abstand Finger–Mitte bleibt gleich', nahe(Math.hypot(lage.x - fx, lage.y - fy), 280, 1e-6));

  r = G.aufBildschirm({ x: -50, y: 2000, w: 0, s: 1 }, 1920, 1080);
  pruefe('Fenstermitte bleibt auf dem Bildschirm', r.x === 0 && r.y === 1080);

  r = G.eckeZiehen(start, { x: 600, y: 600 }, { x: 650, y: 650 });
  pruefe('Ecke ziehen vergrößert', r.s > 1 && r.s <= 1.6 && r.x === 500, r);
}

/* ======================= Uhr · Timer ======================= */
{
  const t = fensterApps.uhr.zeitText;
  pruefe('Zeit 0', t(0) === '00:00');
  pruefe('Zeit 125 s', t(125000) === '02:05');
  pruefe('Zeit wird aufgerundet (0,2 s → 00:01)', t(200) === '00:01');
  pruefe('Zeit über 1 Stunde', t(3725000) === '1:02:05');
  pruefe('Negative Zeit → 00:00', t(-5000) === '00:00');
}

/* ======================= Sitzplätze ======================= */
{
  pruefe('6 Plätze', S.ids().length === 6, S.ids());
  pruefe('lange Seiten je 2, kurze je 1', ['unten', 'oben', 'links', 'rechts'].map(k => S.LISTE.filter(s => s.kante === k).length).join() === '2,2,1,1');
  pruefe('Partner unten-links ist unten-rechts', S.partner('unten-links') === 'unten-rechts');
  pruefe('kurze Seite hat keinen Partner', S.partner('links') === null);
  pruefe('Winkel oben 180°, links 90°', S.sitz('oben-rechts').winkel === 180 && S.sitz('links').winkel === 90);
  pruefe('oben-links liegt links auf dem Bildschirm', S.punkt('oben-links', 1600, 900, 50).x < 800);
  pruefe('vom Spieler oben aus ist oben-links seine rechte Hälfte', S.sitz('oben-links').rahmenTeil === 'r');
  pruefe('Uhrzeigersinn ab links', S.reihenfolge(['rechts', 'unten-links', 'oben-links', 'links'], 'links').join() === 'links,oben-links,rechts,unten-links');
  pruefe('nächster Platz zu einem Punkt unten links', S.naechster(300, 880, 1600, 900) === 'unten-links');
  pruefe('unbekannter Platz', !S.gibtEs('mitte') && S.sitz('mitte') === null);
}

/* ======================= Sitzplatzwahl (Logik) ======================= */
{
  const W = S.Wahl;
  const F = [{ id: 'rot', name: 'Rot', farbe: '#f00' }, { id: 'blau', name: 'Blau', farbe: '#00f' }, { id: 'gruen', name: 'Grün', farbe: '#0f0' }];
  let z = W.neu();
  z = W.beitreten(z, 'oben-links', F, 3);
  z = W.beitreten(z, 'unten-rechts', F, 3);
  pruefe('erste Farben der Reihe nach', z.plaetze['oben-links'].farbe === 'rot' && z.plaetze['unten-rechts'].farbe === 'blau');
  pruefe('Platz doppelt belegen geht nicht', W.beitreten(z, 'oben-links', F, 3) === null);
  pruefe('unbekannter Platz geht nicht', W.beitreten(z, 'mitte', F, 3) === null);
  const z2 = W.farbeWechseln(z, 'oben-links', F);
  pruefe('Farbwechsel überspringt belegte Farbe', z2.plaetze['oben-links'].farbe === 'gruen', z2.plaetze['oben-links']);
  pruefe('Eingabe bleibt unverändert', z.plaetze['oben-links'].farbe === 'rot');
  z = W.beitreten(z, 'links', F, 3);
  pruefe('Maximum erreicht', W.beitreten(z, 'rechts', F, 3) === null && W.anzahl(z) === 3);
  pruefe('alle Farben vergeben → Farbwechsel bleibt', W.farbeWechseln(z, 'links', F).plaetze['links'].farbe === 'gruen');
  z = W.nameSetzen(z, 'unten-rechts', '  Anna Lena Maria Sophie  ', 12);
  pruefe('Name gekürzt und ohne Leerzeichen außen', z.plaetze['unten-rechts'].name === 'Anna Lena Ma', z.plaetze['unten-rechts'].name);
  const e = W.ergebnis(z, F);
  pruefe('Ergebnis: Erster beginnt, dann Uhrzeigersinn', e.map(x => x.sitz).join() === 'oben-links,unten-rechts,links', e.map(x => x.sitz));
  pruefe('ohne Namen gilt der Farbname', e[0].name === 'Rot' && e.find(x => x.sitz === 'unten-rechts').name === 'Anna Lena Ma');
  z = W.verlassen(z, 'oben-links');
  pruefe('verlassen gibt Farbe frei', W.beitreten(z, 'rechts', F, 3).plaetze['rechts'].farbe === 'rot');
  pruefe('neuer Erster nach Verlassen', W.ergebnis(z, F)[0].sitz === 'unten-rechts');
}

/* ======================= Bildschirmtastatur (Logik) ======================= */
{
  const tippe = (z, ...tasten) => tasten.reduce((a, t) => T.anwenden(a, t), z);
  let z = T.neuerZustand({ max: 8 });
  pruefe('Anfang groß', z.gross === true);
  z = tippe(z, 'j', 'ü', 'r', 'g', 'e', 'n');
  pruefe('erster Buchstabe groß, Rest klein, Umlaut', z.text === 'Jürgen', z.text);
  z = tippe(z, 'leer', 'leer', 'x', 'y', 'z');
  pruefe('kein doppeltes Leerzeichen, höchstens 8 Zeichen', z.text === 'Jürgen x', z.text);
  z = tippe(z, 'loeschen', 'loeschen', 'loeschen');
  pruefe('Löschen entfernt ein Zeichen (auch Umlaute)', z.text === 'Jürge', z.text);
  pruefe('Leerzeichen am Anfang wird ignoriert', tippe(T.neuerZustand({}), 'leer').text === '');
  let leer = tippe(T.neuerZustand({}), 'a', 'loeschen');
  pruefe('nach Löschen bis leer wieder groß', leer.text === '' && leer.gross);
  pruefe('Umschalt nur für einen Buchstaben', tippe(T.neuerZustand({ grossAnfang: false }), 'umschalt', 'a', 'b').text === 'Ab');
  pruefe('ß bleibt ß', tippe(T.neuerZustand({}), 'ß').text === 'ß');
  pruefe('Zeichenebene umschalten', tippe(T.neuerZustand({}), 'ebene').ebene === 'zeichen' && T.belegung(tippe(T.neuerZustand({}), 'ebene')).flat().includes('€'));
  pruefe('kein @ auf der Tastatur', ![...T.belegung({ ebene: 'buchstaben' }), ...T.belegung({ ebene: 'zeichen' })].flat().includes('@'));
  let zahl = tippe(T.neuerZustand({ art: 'zahl', max: 3 }), '1', 'a', '2', '3', '4');
  pruefe('Zahlenfeld: nur Ziffern, höchstens 3', zahl.text === '123', zahl.text);
  pruefe('Fertig setzt fertig', tippe(T.neuerZustand({}), 'fertig').fertig === true);
  pruefe('echte Tastatur: Enter = fertig, @ = nichts', T.echteTaste({ key: 'Enter' }) === 'fertig' && T.echteTaste({ key: '@' }) === null);
  pruefe('echte Tastatur: Strg+A wird ignoriert', T.echteTaste({ key: 'a', ctrlKey: true }) === null);
  pruefe('Beschriftung groß bei Umschalt', T.beschriftung('a', { gross: true }) === 'A' && T.beschriftung('loeschen', {}) === '⌫');
}

console.log(`Startoberfläche-Logiktests: ${bestanden} bestanden, ${fehlgeschlagen} fehlgeschlagen`);
process.exit(fehlgeschlagen ? 1 : 0);
