// Tests für die Rechenteile der Startoberfläche (ohne Browser):
//   - gemeinsam/js/einstellungen.js  (Prüfen und Reparieren der Einstellungen)
//   - start/js/physik.js             (Bälle: Gummiband, Abprallen, Zusammenstöße)
//   - start/js/gesten.js             (Fenster: ziehen, drehen, vergrößern)
//   - apps/uhr/uhr.js → zeitText     (Anzeige der Restzeit)
// Start:  node tests/start_logik_test.js
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

global.window = global;
const WURZEL = path.join(__dirname, '..');
for (const f of ['gemeinsam/js/einstellungen.js', 'start/js/physik.js', 'start/js/gesten.js', 'apps/uhr/uhr.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(WURZEL, f), 'utf8'), { filename: f });
}
const { Einstellungen: E, Physik: P, Gesten: G, fensterApps } = global.SUITE;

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

console.log(`Startoberfläche-Logiktests: ${bestanden} bestanden, ${fehlgeschlagen} fehlgeschlagen`);
process.exit(fehlgeschlagen ? 1 : 0);
