// Automatischer Härtetest der Spiellogik: viele zufällige Partien,
// nach jeder Aktion werden alle Regeln (Invarianten) geprüft.
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

global.window = global;
const dir = path.join(__dirname, '..', 'spiele', 'monopoly', 'js');
for (const f of ['daten.js', 'logik.js']) vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });

const { Spiel, PHASE, BANK, DATEN: D, hilfe: H } = global.MONO;

// reproduzierbarer Zufall
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

let fehlerAnzahl = 0;
function fehler(msg, spiel) { fehlerAnzahl++; if (fehlerAnzahl < 15) { console.log('FEHLER:', msg); console.log(JSON.stringify(spiel.z).slice(0, 600)); } }

function invarianten(sp) {
  const z = sp.z;
  z.spieler.forEach((s, i) => {
    if (!Number.isInteger(s.geld) || s.geld < 0) fehler('Geld ungültig bei ' + i + ': ' + s.geld, sp);
    if (s.bankrott && (s.geld !== 0 || sp.felderVon(i).length || s.freikarten.length)) fehler('Bankrotter Spieler besitzt noch etwas', sp);
  });
  let hausSumme = 0, hotels = 0;
  z.besitz.forEach((b, f) => {
    if (!b) return;
    if (b.h === 5) hotels++; else hausSumme += b.h;
    if (b.h > 0 && b.hyp) fehler('Haus auf Hypothek ' + f, sp);
    if (b.h > 0 && D.felder[f].typ !== 'strasse') fehler('Haus auf Nicht-Straße', sp);
    if (b.b === BANK && (b.h || b.hyp)) fehler('Bankfeld mit Haus/Hypothek ' + f, sp);
  });
  if (hausSumme + z.vorrat.haeuser !== D.regeln.haeuserVorrat) fehler('Häuser nicht erhalten: ' + hausSumme + '+' + z.vorrat.haeuser, sp);
  if (hotels + z.vorrat.hotels !== D.regeln.hotelsVorrat) fehler('Hotels nicht erhalten', sp);
  if (z.vorrat.haeuser < 0 || z.vorrat.hotels < 0) fehler('Vorrat negativ', sp);
  for (const g in H.GRUPPEN) {
    const fs_ = H.GRUPPEN[g], hs = fs_.map(f => z.besitz[f].h);
    if (Math.max(...hs) - Math.min(...hs) > 1) fehler('Ungleichmäßig gebaut ' + g + ' ' + hs, sp);
    if (Math.max(...hs) > 0) {
      const b0 = z.besitz[fs_[0]].b;
      if (!fs_.every(f => z.besitz[f].b === b0)) fehler('Häuser ohne ganze Farbgruppe ' + g, sp);
      if (fs_.some(f => z.besitz[f].hyp)) fehler('Hypothek in bebauter Gruppe ' + g, sp);
    }
  }
  for (const st of ['ereignis', 'gemeinschaft']) {
    const ids = z.stapel[st].slice();
    z.spieler.forEach(s => s.freikarten.filter(k => k.stapel === st).forEach(k => ids.push(k.id)));
    ids.sort((a, b) => a - b);
    if (ids.length !== D.karten[st].length || ids.some((v, k) => v !== k)) fehler('Kartenstapel ' + st + ' kaputt: ' + ids, sp);
  }
  if (z.phase === PHASE.KAUFEN && (!z.ausstehend || z.besitz[z.ausstehend.feld].b !== BANK)) fehler('Kaufphase ohne freies Feld', sp);
  if (z.phase === PHASE.VERSTEIGERUNG && !z.versteigerung) fehler('Versteigerung fehlt', sp);
  if ((z.phase === PHASE.SCHULDEN) !== (z.schulden.length > 0) && z.phase !== PHASE.ENDE) fehler('Schulden/Phase passt nicht: ' + z.phase + ' ' + z.schulden.length, sp);
  if (z.phase !== PHASE.ENDE && z.spieler[z.aktiv].bankrott) fehler('Aktiver Spieler ist bankrott', sp);
  if (z.phase !== PHASE.SCHULDEN && z.nachSchulden) fehler('nachSchulden hängt', sp);
  z.schulden.forEach(s => { if (z.spieler[s.von].bankrott) fehler('Schuld von bankrottem Spieler', sp); });
  if (z.handel && (z.spieler[z.handel.von].bankrott || z.spieler[z.handel.an].bankrott)) fehler('Handel mit bankrottem Spieler', sp);
  z.spieler.forEach(s => { if (s.gefaengnis && s.pos !== H.IDX_GEFAENGNIS) fehler('Im Gefängnis, aber nicht auf Feld 10', sp); });
}

function zufallsAngebot(sp, von, r) {
  const z = sp.z;
  const andere = z.spieler.map((s, k) => k).filter(k => k !== von && !z.spieler[k].bankrott);
  if (!andere.length) return null;
  const an = andere[Math.floor(r() * andere.length)];
  const wahl = (wer) => sp.felderVon(wer).filter(f => sp.istHandelbar(f) && r() < 0.3);
  return {
    an,
    gibt: { geld: r() < 0.5 ? Math.floor(r() * z.spieler[von].geld * 0.5) : 0, felder: wahl(von), freikarten: r() < 0.3 ? z.spieler[von].freikarten.length : 0 },
    bekommt: { geld: r() < 0.5 ? Math.floor(r() * z.spieler[an].geld * 0.5) : 0, felder: wahl(an), freikarten: 0 }
  };
}

const statistik = { spiele: 0, aktionen: 0, beendet: 0, bankrotte: 0, versteigerungen: 0, handel: 0, gebaut: 0, hotels: 0, schulden: 0, ungueltigOk: 0, zeitEnde: 0, gefaengnis: 0, karten: 0 };

function eineRunde(seed, einst, spielerZahl) {
  const r = rng(seed);
  const teilnehmer = D.spielerVorlagen.slice(0, spielerZahl).map((v, k) => ({ id: v.id, name: v.name, farbe: v.farbe, sitz: ['unten-rechts', 'unten-links', 'links', 'oben-links', 'oben-rechts', 'rechts'][k] }));
  let sp = Spiel.neu(einst, teilnehmer, r);
  statistik.spiele++;
  for (let schritt = 0; schritt < 6000; schritt++) {
    const z = sp.z;
    if (z.phase === PHASE.ENDE) { statistik.beendet++; if (z.zeitAbgelaufen) statistik.zeitEnde++; return; }

    // ab und zu: ungültige Aktion muss abgelehnt werden UND darf nichts ändern
    if (r() < 0.05) {
      const vorher = JSON.stringify(sp.z);
      const fremd = (z.aktiv + 1) % z.spieler.length;
      const res = [() => sp.wuerfeln(fremd), () => sp.kaufen(fremd), () => sp.zugBeenden(fremd), () => sp.hausBauen(fremd, 39), () => sp.bieten(fremd, -5), () => sp.handelAnnehmen(fremd), () => sp.schuldenBezahlen(fremd), () => sp.hypothekAbloesen(fremd, 1)][Math.floor(r() * 8)]();
      if (!res.ok) { if (JSON.stringify(sp.z) !== vorher) fehler('Abgelehnte Aktion hat Zustand geändert', sp); else statistik.ungueltigOk++; }
    }

    // ab und zu speichern + laden
    if (r() < 0.02) sp = Spiel.laden(JSON.stringify(sp.z), r);
    // Zeit vergehen lassen
    if (z.restZeitMs !== null && r() < 0.1) sp.zeitTick(15000);

    let res;
    if (z.phase === PHASE.VERSTEIGERUNG) {
      statistik.versteigerungen += 0.0;
      const v = z.versteigerung, wer = v.aktive[Math.floor(r() * v.aktive.length)];
      if (wer !== v.bieter && r() < 0.6 && z.spieler[wer].geld > v.gebot) res = sp.bieten(wer, Math.min(z.spieler[wer].geld, v.gebot + 1 + Math.floor(r() * 50)));
      else res = sp.aussteigen(wer);
      if (!sp.z.versteigerung) statistik.versteigerungen++;
    } else if (z.phase === PHASE.SCHULDEN) {
      statistik.schulden++;
      const s = z.schulden[0], i = s.von;
      if (z.spieler[i].geld >= s.betrag) res = sp.schuldenBezahlen(i);
      else {
        const felder = sp.felderVon(i);
        const v = felder.find(f => !sp.pruefeVerkaufen(i, f));
        const h = felder.find(f => !sp.pruefeHypothek(i, f));
        if (v !== undefined && r() < 0.8) res = sp.hausVerkaufen(i, v);
        else if (h !== undefined && r() < 0.8) res = sp.hypothekAufnehmen(i, h);
        else { res = sp.bankrottErklaeren(i); statistik.bankrotte++; }
      }
    } else if (z.handel) {
      const h = z.handel, x = r();
      if (x < 0.4) { res = sp.handelAnnehmen(h.an); if (res.ok) statistik.handel++; }
      else if (x < 0.6) { const a = zufallsAngebot(sp, h.an, r); res = a ? sp.handelGegenangebot(h.an, a) : sp.handelAblehnen(h.an); }
      else res = sp.handelAblehnen(r() < 0.5 ? h.an : h.von);
      if (!res.ok) res = sp.handelAblehnen(h.an);
    } else {
      const i = z.aktiv, s = z.spieler[i];
      const x = r();
      if (x < 0.15) {                                  // bauen
        const f = sp.felderVon(i).find(f2 => !sp.pruefeBauen(i, f2));
        if (f !== undefined) { res = sp.hausBauen(i, f); if (res.ok) { statistik.gebaut++; if (sp.z.besitz[f].h === 5) statistik.hotels++; } continue; }
      } else if (x < 0.18) {
        const f = sp.felderVon(i).find(f2 => !sp.pruefeHypothek(i, f2));
        if (f !== undefined) { sp.hypothekAufnehmen(i, f); continue; }
      } else if (x < 0.22) {
        const f = sp.felderVon(i).find(f2 => !sp.pruefeAbloesen(i, f2));
        if (f !== undefined) { sp.hypothekAbloesen(i, f); continue; }
      } else if (x < 0.24) {
        const f = sp.felderVon(i).find(f2 => !sp.pruefeVerkaufen(i, f2));
        if (f !== undefined) { sp.hausVerkaufen(i, f); continue; }
      } else if (x < 0.27 && !sp.pruefeHandelStart(i)) {
        const a = zufallsAngebot(sp, i, r);
        if (a) { sp.handelVorschlagen(i, a); continue; }
      }
      if (z.phase === PHASE.WUERFELN) {
        if (s.gefaengnis) {
          statistik.gefaengnis++;
          const y = r();
          if (y < 0.2 && s.freikarten.length) res = sp.freikarteNutzen(i);
          else if (y < 0.4 && s.geld >= 50) res = sp.kautionZahlen(i);
          else res = sp.wuerfeln(i);
        } else res = sp.wuerfeln(i);
        if (res.ok) statistik.karten += res.ereignisse.filter(e => e.typ === 'karte').length;
      } else if (z.phase === PHASE.KAUFEN) {
        res = (r() < 0.7 && s.geld >= D.felder[z.ausstehend.feld].preis) ? sp.kaufen(i) : sp.ablehnen(i);
      } else if (z.phase === PHASE.ZUGENDE) {
        res = sp.zugBeenden(i);
      }
    }
    statistik.aktionen++;
    if (res && !res.ok && !/Gebot|höher/.test(res.fehler)) fehler('Erwartete Aktion fehlgeschlagen: ' + res.fehler + ' (Phase ' + z.phase + ')', sp);
    invarianten(sp);
    if (fehlerAnzahl > 30) return;
  }
}

const start = Date.now();
let seed = 1;
const varianten = [
  { freiParkenTopf: false, doppeltLos: false, versteigerung: true, zeitlimitMin: 0 },
  { freiParkenTopf: true, doppeltLos: true, versteigerung: true, zeitlimitMin: 0 },
  { freiParkenTopf: true, doppeltLos: false, versteigerung: false, zeitlimitMin: 30 },
  { freiParkenTopf: false, doppeltLos: true, versteigerung: false, zeitlimitMin: 0 }
];
for (let n = 0; n < 1500; n++) {
  eineRunde(seed++, varianten[n % 4], 2 + (n % 5));   // 2 bis 6 Spieler
  if (fehlerAnzahl > 30) break;
}
console.log(JSON.stringify(statistik));
console.log('Fehler:', fehlerAnzahl, ' Dauer:', (Date.now() - start) + ' ms');
process.exit(fehlerAnzahl ? 1 : 0);
