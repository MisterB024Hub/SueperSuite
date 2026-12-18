// Gezielte Regeltests mit festgelegten Würfen
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
global.window = global;
const dir = path.join(__dirname, '..', 'spiele', 'monopoly', 'js');
for (const f of ['daten.js', 'logik.js']) vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
const { Spiel, PHASE, DATEN: D } = global.MONO;

let ok = 0, nok = 0;
function check(name, bed, info) { if (bed) ok++; else { nok++; console.log('✗', name, info !== undefined ? JSON.stringify(info) : ''); } }

function neu(einst, n) {
  const t = D.spielerVorlagen.slice(0, n || 2).map((v, k) => ({ id: v.id, name: v.name, farbe: v.farbe, sitz: ['unten-links', 'oben-rechts', 'links', 'rechts', 'unten-rechts', 'oben-links'][k] }));
  const sp = Spiel.neu(Object.assign({ versteigerung: true }, einst || {}), t);
  sp.wuerfe = [];
  sp.zufall = () => { const d = sp.wuerfe.shift(); if (d === undefined) throw new Error('Kein Wurf vorbereitet'); return (d - 1) / 6 + 0.01; };
  return sp;
}
const wurf = (sp, i, a, b) => { sp.wuerfe.push(a, b); return sp.wuerfeln(i); };
const geld = (sp, i) => sp.z.spieler[i].geld;

// 1) Kaufen + Miete einfach + doppelte Miete bei ganzer Gruppe
{
  const sp = neu();
  wurf(sp, 0, 1, 2);                   // Feld 3 Bachstraße? 0+3 = 3
  check('auf Feld 3', sp.z.spieler[0].pos === 3);
  check('Kaufphase', sp.phase === PHASE.KAUFEN);
  sp.kaufen(0);
  check('Preis 60 bezahlt', geld(sp, 0) === 1440, geld(sp, 0));
  sp.zugBeenden(0);
  wurf(sp, 1, 1, 2);                   // Blau landet auf 3 → Miete 4
  check('Miete 4', geld(sp, 1) === 1496 && geld(sp, 0) === 1444, [geld(sp, 0), geld(sp, 1)]);
  sp.z.besitz[1].b = 0;                // Rot besitzt jetzt beide Braunen
  check('doppelte Miete', sp.miete(3) === 8 && sp.miete(1) === 4);
  check('Bauen erlaubt (nicht am Zug → nein)', sp.pruefeBauen(0, 1) !== null);
}

// 2) Bahnhöfe 25/50/100/200 und Werke 4x/10x
{
  const sp = neu();
  [5, 15].forEach(f => sp.z.besitz[f].b = 0);
  check('2 Bahnhöfe = 50', sp.miete(5) === 50);
  [25, 35].forEach(f => sp.z.besitz[f].b = 0);
  check('4 Bahnhöfe = 200', sp.miete(5) === 200);
  sp.z.besitz[12].b = 0;
  check('1 Werk = 4x', sp.miete(12, 7) === 28);
  sp.z.besitz[28].b = 0;
  check('2 Werke = 10x', sp.miete(12, 7) === 70);
  sp.z.besitz[5].hyp = true;
  check('Hypothek = keine Miete', sp.miete(5) === 0);
}

// 3) Über Los = 200, genau auf Los mit Hausregel = 400
{
  const sp = neu({ doppeltLos: true });
  sp.z.spieler[0].pos = 34;
  wurf(sp, 0, 3, 3);                   // 34+6 = 40 → genau Los (Pasch)
  check('genau Los doppelt', geld(sp, 0) === 1900, geld(sp, 0));
  check('Pasch → nochmal würfeln', sp.phase === PHASE.WUERFELN && sp.aktiv === 0);
  const sp2 = neu();
  sp2.z.spieler[0].pos = 38;
  wurf(sp2, 0, 1, 3);                  // 38+4 = 42 → Feld 2 (Gemeinschaft) → Karte
  check('über Los 200', geld(sp2, 0) >= 1500 + 200 - 100 && sp2.z.spieler[0].pos !== 38);
}

// 4) Drei Pasche → Gefängnis
{
  const sp = neu();
  wurf(sp, 0, 1, 1); if (sp.phase === PHASE.KAUFEN) sp.ablehnen(0);
  while (sp.phase === PHASE.VERSTEIGERUNG) { sp.aussteigen(0); sp.aussteigen(1); }
  wurf(sp, 0, 2, 2); if (sp.phase === PHASE.KAUFEN) sp.ablehnen(0);
  while (sp.phase === PHASE.VERSTEIGERUNG) { sp.aussteigen(0); sp.aussteigen(1); }
  if (sp.phase === PHASE.ZUGENDE) { console.log('  (Test 4: Feld beendete Zug – übersprungen)'); }
  else {
    wurf(sp, 0, 3, 3);
    check('3. Pasch → Gefängnis', sp.z.spieler[0].gefaengnis && sp.z.spieler[0].pos === 10, sp.z.spieler[0]);
    check('Zug endet', sp.phase === PHASE.ZUGENDE);
  }
}

// 5) Gefängnis: 3 Versuche, dann 50 zahlen und ziehen
{
  const sp = neu();
  Object.assign(sp.z.spieler[0], { pos: 10, gefaengnis: true });
  wurf(sp, 0, 1, 2); check('Versuch 1', sp.z.spieler[0].versuche === 1 && sp.phase === PHASE.ZUGENDE);
  sp.zugBeenden(0); wurf(sp, 1, 1, 2); if (sp.phase === PHASE.KAUFEN) sp.ablehnen(1);
  while (sp.phase === PHASE.VERSTEIGERUNG) { sp.aussteigen(0); sp.aussteigen(1); }
  sp.zugBeenden(1);
  wurf(sp, 0, 1, 2); sp.zugBeenden(0);
  wurf(sp, 1, 2, 3); if (sp.phase === PHASE.KAUFEN) sp.ablehnen(1);
  while (sp.phase === PHASE.VERSTEIGERUNG) { sp.aussteigen(0); sp.aussteigen(1); }
  sp.zugBeenden(1);
  const vorher = geld(sp, 0);
  wurf(sp, 0, 1, 3);                   // 3. Versuch → 50 zahlen, 4 ziehen → Feld 14
  check('nach 3. Versuch frei + bezahlt', !sp.z.spieler[0].gefaengnis && sp.z.spieler[0].pos === 14 && geld(sp, 0) === vorher - 50, [sp.z.spieler[0], vorher]);
  // Pasch im Gefängnis: frei, aber kein weiterer Wurf
  const sp2 = neu();
  Object.assign(sp2.z.spieler[0], { pos: 10, gefaengnis: true });
  wurf(sp2, 0, 2, 2);
  check('Pasch → frei, kein Nochmal', !sp2.z.spieler[0].gefaengnis && sp2.z.spieler[0].pos === 14 && sp2.phase === PHASE.KAUFEN && !sp2.z.nochmal);
}

// 6) Frei-Parken-Topf
{
  const sp = neu({ freiParkenTopf: true });
  sp.z.spieler[0].pos = 1;
  wurf(sp, 0, 1, 2);                   // Feld 4 Einkommensteuer 200 → Topf
  check('Steuer in Topf', sp.z.topf === 200 && geld(sp, 0) === 1300, [sp.z.topf, geld(sp, 0)]);
  sp.zugBeenden(0);
  sp.z.spieler[1].pos = 15;
  wurf(sp, 1, 2, 3);                   // Feld 20 Frei Parken
  check('Topf gewonnen', sp.z.topf === 0 && geld(sp, 1) === 1700, [sp.z.topf, geld(sp, 1)]);
}

// 7) Hypothek: halber Preis, Ablösen +10 %
{
  const sp = neu();
  sp.z.besitz[39].b = 0;
  sp.hypothekAufnehmen(0, 39);
  check('Hypothek 200', geld(sp, 0) === 1700);
  sp.hypothekAbloesen(0, 39);
  check('Ablösen 220', geld(sp, 0) === 1480, geld(sp, 0));
}

// 8) Bauen nur mit ganzer Farbe, gleichmäßig, Hotel tauscht 4 Häuser
{
  const sp = neu();
  sp.z.besitz[37].b = 0;
  check('ohne ganze Farbe kein Bau', sp.pruefeBauen(0, 37) !== null);
  sp.z.besitz[39].b = 0;
  sp.z.spieler[0].geld = 5000;
  check('Bau erlaubt', sp.pruefeBauen(0, 37) === null);
  sp.hausBauen(0, 37);
  check('nicht 2x auf dieselbe', sp.pruefeBauen(0, 37) !== null);
  for (let k = 0; k < 9; k++) sp.hausBauen(0, k % 2 ? 37 : 39);
  check('2 Hotels', sp.z.besitz[37].h === 5 && sp.z.besitz[39].h === 5, [sp.z.besitz[37], sp.z.besitz[39]]);
  check('Vorrat', sp.z.vorrat.haeuser === 32 && sp.z.vorrat.hotels === 10, sp.z.vorrat);
  check('Miete Hotel', sp.miete(39) === 2000);
  check('Hypothek mit Häusern verboten', sp.pruefeHypothek(0, 37) !== null);
}

// 9) Schulden + Bankrott an Spieler: Besitz geht über
{
  const sp = neu();
  sp.z.besitz[39].b = 1; sp.z.besitz[37].b = 1; sp.z.besitz[39].h = 5; sp.z.besitz[37].h = 4;
  sp.z.vorrat.haeuser -= 4; sp.z.vorrat.hotels -= 1;
  sp.z.besitz[1].b = 0; sp.z.besitz[1].hyp = true;
  sp.z.spieler[0].geld = 100; sp.z.spieler[0].pos = 35;
  wurf(sp, 0, 1, 3);                   // Feld 39 → 2000 Miete
  check('Schuldenphase', sp.phase === PHASE.SCHULDEN && sp.schuldner() === 0);
  check('Bezahlen noch nicht möglich', !sp.schuldenBezahlen(0).ok);
  sp.bankrottErklaeren(0);
  check('Spiel vorbei', sp.phase === PHASE.ENDE && sp.z.rangliste[0].spieler === 1);
  check('Besitz an Gläubiger', sp.z.besitz[1].b === 1 && sp.z.besitz[1].hyp === true);
  check('Geld an Gläubiger', geld(sp, 1) === 1600, geld(sp, 1));
}

// 10) Schulden lösen sich durch Hypothek, dann Spiel geht weiter
{
  const sp = neu({}, 3);
  sp.z.besitz[39].b = 1;
  sp.z.besitz[1].b = 0;
  sp.z.spieler[0].geld = 10; sp.z.spieler[0].pos = 35;
  wurf(sp, 0, 1, 3);                   // 50 Miete
  check('Schulden 50', sp.phase === PHASE.SCHULDEN && sp.aktuelleSchuld().betrag === 50);
  check('Bauen in Schuldenphase verboten', sp.pruefeBauen(0, 1) !== null);
  sp.hypothekAufnehmen(0, 1);          // +30 → 40, reicht nicht
  check('noch Schulden', sp.phase === PHASE.SCHULDEN);
  sp.z.besitz[3].b = 0; sp.hypothekAufnehmen(0, 3);   // +30 → 70
  const r = sp.schuldenBezahlen(0);
  check('bezahlt, weiter', r.ok && sp.phase === PHASE.ZUGENDE && geld(sp, 0) === 20 && geld(sp, 1) === 1550, [sp.phase, geld(sp, 0), geld(sp, 1)]);
}

// 11) Versteigerung
{
  const sp = neu({}, 3);
  wurf(sp, 0, 1, 2);
  sp.ablehnen(0);
  check('Versteigerung läuft', sp.phase === PHASE.VERSTEIGERUNG);
  check('Gebot 0 verboten', !sp.bieten(1, 0).ok);
  sp.bieten(1, 20); sp.bieten(2, 30);
  check('Höchstbieter kann nicht aussteigen', !sp.aussteigen(2).ok);
  sp.aussteigen(0); sp.aussteigen(1);
  check('Grün ersteigert für 30', sp.z.besitz[3].b === 2 && geld(sp, 2) === 1470 && sp.phase === PHASE.ZUGENDE);
}

// 12) Handel mit Hypothekenzinsen
{
  const sp = neu();
  sp.z.besitz[39].b = 0; sp.z.besitz[39].hyp = true;
  const r = sp.handelVorschlagen(0, { an: 1, gibt: { felder: [39] }, bekommt: { geld: 100 } });
  check('Angebot ok', r.ok, r.fehler);
  check('Würfeln während Handel gesperrt', !sp.wuerfeln(0).ok);
  check('falscher Spieler nimmt an → nein', !sp.handelAnnehmen(0).ok);
  sp.handelAnnehmen(1);
  check('Besitz + Geld + 10% Zins', sp.z.besitz[39].b === 1 && geld(sp, 0) === 1600 && geld(sp, 1) === 1500 - 100 - 20, [geld(sp, 0), geld(sp, 1)]);
  check('Handel geschlossen', sp.z.handel === null);
  // Handel mit Gebäuden in der Farbe verboten
  sp.z.besitz[1].b = 0; sp.z.besitz[3].b = 0; sp.z.besitz[3].h = 1; sp.z.vorrat.haeuser--;
  check('Handel mit bebauter Farbe verboten', !sp.handelVorschlagen(0, { an: 1, gibt: { felder: [1] } }).ok);
  check('leeres Angebot verboten', !sp.handelVorschlagen(0, { an: 1 }).ok);
}

// 13) Karte "nächster Bahnhof" zahlt doppelt
{
  const sp = neu();
  sp.z.besitz[15].b = 1;
  const id = D.karten.ereignis.findIndex(k => k.aktion === 'naechster' && k.art === 'bahnhof');
  sp.z.stapel.ereignis = [id].concat(sp.z.stapel.ereignis.filter(x => x !== id));
  sp.z.spieler[0].pos = 4;
  wurf(sp, 0, 1, 2);                   // Feld 7 Ereignis → nächster Bahnhof 15
  check('doppelte Bahnhofsmiete 50', sp.z.spieler[0].pos === 15 && geld(sp, 0) === 1450 && geld(sp, 1) === 1550, [sp.z.spieler[0].pos, geld(sp, 0)]);
}

// 14) Zeitlimit: Ende nach dem Zug, Sieger = höchstes Vermögen
{
  const sp = neu({ zeitlimitMin: 1 });
  sp.z.besitz[39].b = 1;
  sp.zeitTick(61000);
  check('Zeit abgelaufen', sp.z.zeitAbgelaufen);
  wurf(sp, 0, 1, 2); if (sp.phase === PHASE.KAUFEN) sp.kaufen(0);
  sp.zugBeenden(0);
  check('Spielende', sp.phase === PHASE.ENDE && sp.z.rangliste[0].spieler === 1, sp.z.rangliste);
}

// 15) Speichern/Laden: kaputte Daten werden abgelehnt
{
  let fehlerErkannt = false;
  try { Spiel.laden('{"version":1,"spieler":[]}'); } catch (e) { fehlerErkannt = true; }
  check('kaputter Spielstand abgelehnt', fehlerErkannt);
  const sp = neu(); wurf(sp, 0, 1, 2);
  const sp2 = Spiel.laden(JSON.stringify(sp.z));
  check('Laden ok', JSON.stringify(sp2.z) === JSON.stringify(sp.z));
}

// 16) 2 bis 6 Spieler, Prüfung von Name, Farbe und Sitzplatz
{
  check('6 Spieler möglich', neu({}, 6).z.spieler.length === 6);
  const t7 = D.spielerVorlagen.concat([{ id: 'x', name: 'X', farbe: '#000000' }])
    .map((v, k) => ({ id: v.id, name: v.name, farbe: v.farbe, sitz: 's' + 'abcdefg'[k] }));
  let abgelehnt = false;
  try { Spiel.neu({}, t7); } catch (e) { abgelehnt = true; }
  check('7 Spieler abgelehnt', abgelehnt);
  const zwei = (a, b) => [Object.assign({ id: 'a', name: 'A', farbe: '#111111', sitz: 'links' }, a),
                          Object.assign({ id: 'b', name: 'B', farbe: '#222222', sitz: 'rechts' }, b)];
  const wirft = t => { try { Spiel.neu({}, t); return false; } catch (e) { return true; } };
  check('gleicher Sitz abgelehnt', wirft(zwei({}, { sitz: 'links' })));
  check('Farbe mit HTML abgelehnt', wirft(zwei({ farbe: 'red"><b>' }, {})));
  check('leerer Name abgelehnt', wirft(zwei({ name: '  ' }, {})));
  check('eigener Name mit Umlaut ok', !wirft(zwei({ name: 'Jürgen <3' }, {})));
  // Laden prüft dasselbe: manipulierte Farbe im Speicher → abgelehnt
  const sp = neu({}, 3);
  const roh = JSON.parse(JSON.stringify(sp.z));
  roh.spieler[1].farbe = 'url(javascript:alert(1))';
  let ladeFehler = false;
  try { Spiel.laden(roh); } catch (e) { ladeFehler = true; }
  check('manipulierte Farbe beim Laden abgelehnt', ladeFehler);
  const alt = JSON.parse(JSON.stringify(sp.z)); alt.version = 1;
  let altFehler = false;
  try { Spiel.laden(alt); } catch (e) { altFehler = true; }
  check('alter Spielstand (Version 1) abgelehnt', altFehler);
}

console.log(`Regeltests: ${ok} bestanden, ${nok} fehlgeschlagen`);
process.exit(nok ? 1 : 0);
