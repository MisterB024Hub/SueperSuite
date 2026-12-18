/* =====================================================================
   sitze.js – Die Sitzplätze rund um den Tisch (ohne Anzeige, mit Node testbar)
   ---------------------------------------------------------------------
   Der Tisch ist querformatig. Es gibt 6 feste Plätze:
     - an jeder LANGEN Seite (unten, oben) zwei: links und rechts,
     - an jeder KURZEN Seite (links, rechts) einen.

            oben-links      oben-rechts
          ┌──────────────┬──────────────┐
    links │                             │ rechts
          │            Tisch            │
          └──────────────┴──────────────┘
            unten-links     unten-rechts

   Jeder Platz hat einen Drehwinkel: So weit muss man etwas drehen, damit
   es die Person an diesem Platz lesen kann (unten 0°, oben 180°,
   links 90°, rechts -90°).

   Außerdem steht hier die Logik der Sitzplatzwahl (wer sitzt wo mit
   welcher Farbe) als reine Funktionen – die Anzeige dazu ist sitzwahl.js.
   Alle Funktionen ändern nichts an ihren Eingaben, sondern liefern einen
   neuen Zustand zurück. So lassen sie sich leicht testen.
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE = window.SUITE || {};

  /* Reihenfolge = im Uhrzeigersinn um den Tisch, beginnend unten rechts.
     (Uhrzeigersinn von oben auf den Tisch geschaut: unten → links → oben → rechts.)
     kante: an welcher Bildschirmkante der Platz liegt
     teil:  bei langen Seiten die Bildschirmhälfte ('links'/'rechts'), sonst null
     rahmenTeil: dieselbe Hälfte, aber vom Platz aus gesehen ('l'/'r').
            Für die Person oben ist "ihr links" auf dem Bildschirm rechts. */
  const LISTE = [
    { id: 'unten-rechts', name: 'unten rechts', kante: 'unten',  winkel: 0,   teil: 'rechts', rahmenTeil: 'r' },
    { id: 'unten-links',  name: 'unten links',  kante: 'unten',  winkel: 0,   teil: 'links',  rahmenTeil: 'l' },
    { id: 'links',        name: 'links',        kante: 'links',  winkel: 90,  teil: null,     rahmenTeil: null },
    { id: 'oben-links',   name: 'oben links',   kante: 'oben',   winkel: 180, teil: 'links',  rahmenTeil: 'r' },
    { id: 'oben-rechts',  name: 'oben rechts',  kante: 'oben',   winkel: 180, teil: 'rechts', rahmenTeil: 'l' },
    { id: 'rechts',       name: 'rechts',       kante: 'rechts', winkel: -90, teil: null,     rahmenTeil: null }
  ];
  const NACH_ID = {};
  LISTE.forEach(s => { NACH_ID[s.id] = s; });

  const ids = () => LISTE.map(s => s.id);
  const sitz = id => NACH_ID[id] || null;
  const gibtEs = id => Object.prototype.hasOwnProperty.call(NACH_ID, id);

  /** Der andere Platz an derselben Kante (nur lange Seiten), sonst null. */
  function partner(id) {
    const s = sitz(id);
    if (!s || !s.teil) return null;
    return LISTE.find(x => x.kante === s.kante && x.id !== id).id;
  }

  /** Plätze im Uhrzeigersinn sortieren, beginnend mit "startId". */
  function reihenfolge(liste, startId) {
    const alle = ids();
    const start = Math.max(0, alle.indexOf(startId));
    const rang = id => (alle.indexOf(id) - start + alle.length) % alle.length;
    return liste.slice().sort((a, b) => rang(a) - rang(b));
  }

  /* Mittelpunkt eines Platzes auf dem Bildschirm (in Pixeln), "tiefe" Pixel
     von der Kante entfernt. W/H = Bildschirmbreite/-höhe. */
  function punkt(id, W, H, tiefe) {
    const s = sitz(id);
    if (!s) return { x: W / 2, y: H / 2 };
    const x = s.teil === 'links' ? W * 0.3 : s.teil === 'rechts' ? W * 0.7 : null;
    switch (s.kante) {
      case 'unten':  return { x, y: H - tiefe };
      case 'oben':   return { x, y: tiefe };
      case 'links':  return { x: tiefe, y: H / 2 };
      default:       return { x: W - tiefe, y: H / 2 };
    }
  }

  /** Welcher Platz liegt dem Punkt (x, y) am nächsten? */
  function naechster(x, y, W, H) {
    let best = LISTE[0].id, abstand = Infinity;
    LISTE.forEach(s => {
      const p = punkt(s.id, W, H, 0);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < abstand) { abstand = d; best = s.id; }
    });
    return best;
  }

  /* =================== Logik der Sitzplatzwahl ===================
     Zustand: { plaetze: { [sitzId]: { farbe, name, nr } }, zaehler }
       farbe = id der Farbe (aus der Farbliste der App)
       nr    = in welcher Reihenfolge jemand dazukam (der Erste beginnt)
     farben: [{ id, name, farbe }] – die möglichen Spielerfarben der App
     ================================================================= */

  const wahlNeu = () => ({ plaetze: {}, zaehler: 0 });
  const anzahl = z => Object.keys(z.plaetze).length;

  function freieFarbe(z, farben, abIndex) {
    const belegt = Object.values(z.plaetze).map(p => p.farbe);
    for (let k = 0; k < farben.length; k++) {
      const f = farben[(abIndex + k) % farben.length];
      if (!belegt.includes(f.id)) return f.id;
    }
    return null;
  }

  /** Jemand tippt an seinem Platz auf "Mitspielen". Liefert den neuen Zustand
      oder null, wenn das nicht geht (Platz belegt, alle Plätze voll …). */
  function beitreten(z, sitzId, farben, max) {
    if (!gibtEs(sitzId) || z.plaetze[sitzId] || anzahl(z) >= max) return null;
    const farbe = freieFarbe(z, farben, 0);
    if (!farbe) return null;
    const plaetze = Object.assign({}, z.plaetze);
    plaetze[sitzId] = { farbe, name: '', nr: z.zaehler };
    return { plaetze, zaehler: z.zaehler + 1 };
  }

  /** Farbe wechseln: zur nächsten Farbe, die noch niemand hat. */
  function farbeWechseln(z, sitzId, farben) {
    const p = z.plaetze[sitzId];
    if (!p) return null;
    const jetzt = farben.findIndex(f => f.id === p.farbe);
    const ohneMich = { plaetze: Object.assign({}, z.plaetze), zaehler: z.zaehler };
    delete ohneMich.plaetze[sitzId];
    const neu = freieFarbe(ohneMich, farben, jetzt + 1);
    if (!neu || neu === p.farbe) return z;
    ohneMich.plaetze[sitzId] = Object.assign({}, p, { farbe: neu });
    return ohneMich;
  }

  function nameSetzen(z, sitzId, name, maxLaenge) {
    const p = z.plaetze[sitzId];
    if (!p) return null;
    const plaetze = Object.assign({}, z.plaetze);
    plaetze[sitzId] = Object.assign({}, p, { name: String(name || '').trim().slice(0, maxLaenge || 12) });
    return { plaetze, zaehler: z.zaehler };
  }

  function verlassen(z, sitzId) {
    if (!z.plaetze[sitzId]) return null;
    const plaetze = Object.assign({}, z.plaetze);
    delete plaetze[sitzId];
    return { plaetze, zaehler: z.zaehler };
  }

  /* Ergebnis für die App: Liste der Spieler im Uhrzeigersinn, beginnend mit
     dem, der zuerst dazukam. Ohne eigenen Namen gilt der Farbname. */
  function ergebnis(z, farben) {
    const belegt = Object.keys(z.plaetze);
    if (!belegt.length) return [];
    const erster = belegt.reduce((a, b) => z.plaetze[a].nr <= z.plaetze[b].nr ? a : b);
    return reihenfolge(belegt, erster).map(id => {
      const p = z.plaetze[id], f = farben.find(x => x.id === p.farbe);
      return { sitz: id, id: f.id, farbe: f.farbe, farbName: f.name, name: p.name || f.name };
    });
  }

  SUITE.Sitze = {
    LISTE, ids, sitz, gibtEs, partner, reihenfolge, punkt, naechster,
    Wahl: { neu: wahlNeu, anzahl, beitreten, farbeWechseln, nameSetzen, verlassen, ergebnis }
  };
})();
