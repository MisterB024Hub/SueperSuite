/* =====================================================================
   meldung.js – Kurze Meldungen und Ja/Nein-Fragen, zum Spieler gedreht
   ---------------------------------------------------------------------
   Am Tisch sitzen Leute rundum. Eine Meldung, die nur von unten lesbar
   ist, nützt der Person oben nichts. Deshalb erscheinen Meldungen und
   Fragen immer VOR der Person, die gemeint ist, und zu ihr gedreht.

   Wohin? (gilt für beide Funktionen, Angaben in "ort")
     { sitz: 'oben-links' }   vor diesem Sitzplatz (siehe sitze.js)
     { x, y }                 an dieser Stelle (z. B. wo getippt wurde);
                              gedreht zur nächstgelegenen Tischkante
     { x, y, winkel }         an dieser Stelle mit festem Winkel
     nichts                   unten in der Mitte

   SUITE.Meldung.zeigen(text, ort, art, dauerMs)
       art: 'info' (Standard), 'ok' (grün), 'fehler' (rot)
       Verschwindet von selbst (Standard 2,6 Sekunden).

   SUITE.Frage.stellen(text, ort, { ja: 'Ja', nein: 'Nein', gefahr: false, zeitS: 30 })
       → Promise: true bei "Ja", false bei "Nein" oder wenn niemand antwortet.
       gefahr: true färbt "Ja" rot (z. B. "Spiel wirklich beenden?").
       Pro Sitzplatz ist höchstens eine Frage offen; eine neue ersetzt die alte
       (die alte zählt dann als "Nein").

   Texte werden immer mit textContent gesetzt – kein HTML, also sicher.
   Aussehen: gemeinsam/css/bausteine.css (Klassen "su-…").
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE = window.SUITE || {};

  /* Lage {x, y, w} auf dem Bildschirm aus den Ortsangaben berechnen.
     "abstand"     = Mindestabstand (in vmin) der Mitte von jeder Kante bei {x, y}.
     "sitzAbstand" = bei { sitz }: so weit (in vmin) von der Tischkante weg. Weiter
                     innen als der Rand, damit Meldungen nicht auf dem Bereich des
                     Spielers an der Kante (Geld, Knöpfe …) liegen. */
  function lage(ort, abstand, sitzAbstand) {
    const W = window.innerWidth, H = window.innerHeight, v = SUITE.vmin();
    ort = ort || {};
    if (ort.sitz && SUITE.Sitze.gibtEs(ort.sitz)) {
      const p = SUITE.Sitze.punkt(ort.sitz, W, H, (sitzAbstand || abstand) * v);
      return { x: p.x, y: p.y, w: SUITE.Sitze.sitz(ort.sitz).winkel };
    }
    if (typeof ort.x === 'number' && typeof ort.y === 'number') {
      const w = typeof ort.winkel === 'number' ? ort.winkel : SUITE.Gesten.kantenWinkel(ort.x, ort.y, W, H);
      // nicht am Rand kleben: mindestens "abstand" von jeder Kante
      const x = Math.min(Math.max(ort.x, abstand * v), W - abstand * v);
      const y = Math.min(Math.max(ort.y, abstand * v), H - abstand * v);
      return { x, y, w };
    }
    return { x: W / 2, y: H - abstand * v, w: 0 };
  }

  function platzieren(el, l) {
    el.style.transform = `translate(${l.x}px, ${l.y}px) translate(-50%, -50%) rotate(${l.w}deg)`;
  }

  /* ============================ Meldung ============================ */

  function zeigen(text, ort, art, dauerMs) {
    const el = document.createElement('div');
    el.className = 'su-meldung ' + (art || 'info');
    el.textContent = text;
    document.body.appendChild(el);
    platzieren(el, lage(ort, 14, 26));
    requestAnimationFrame(() => el.classList.add('zeigen'));
    setTimeout(() => {
      el.classList.remove('zeigen');
      setTimeout(() => el.remove(), 300);
    }, dauerMs || 2600);
    return el;
  }

  /* ============================= Frage ============================= */

  const offen = new Map();   // Sitzplatz (oder 'frei') → { el, fertig }

  function stellen(text, ort, opt) {
    const o = Object.assign({ ja: 'Ja', nein: 'Nein', gefahr: false, zeitS: 30 }, opt || {});
    const schluessel = (ort && ort.sitz) || 'frei-' + Math.random();
    if (offen.has(schluessel)) offen.get(schluessel).fertig(false);   // alte Frage ersetzen

    const el = document.createElement('div');
    el.className = 'su-frage';
    const p = document.createElement('p');
    p.textContent = text;
    const reihe = document.createElement('div');
    reihe.className = 'su-frage-knoepfe';
    [['nein', o.nein], ['ja', o.ja]].forEach(([wahl, beschriftung]) => {
      const k = document.createElement('div');
      k.className = 'su-knopf ' + (wahl === 'ja' ? (o.gefahr ? 'gefahr' : 'haupt') : 'zweit');
      k.dataset.wahl = wahl;
      k.textContent = beschriftung;
      reihe.appendChild(k);
    });
    el.appendChild(p);
    el.appendChild(reihe);
    document.body.appendChild(el);
    platzieren(el, lage(ort, 18, 34));
    requestAnimationFrame(() => el.classList.add('zeigen'));

    return new Promise(antwort => {
      let erledigt = false, uhr = null, tipp = null;
      function fertig(ergebnis) {
        if (erledigt) return;
        erledigt = true;
        clearTimeout(uhr);
        if (tipp) tipp.abmelden();
        offen.delete(schluessel);
        el.classList.remove('zeigen');
        setTimeout(() => el.remove(), 250);
        antwort(ergebnis);
      }
      tipp = SUITE.Touch.tippen(el, { auswahl: '[data-wahl]', ausloesen: k => fertig(k.dataset.wahl === 'ja') });
      // Tippen auf die Karte soll nicht "durchfallen" auf das, was darunter liegt
      el.addEventListener('pointerdown', e => e.stopPropagation());
      uhr = setTimeout(() => fertig(false), o.zeitS * 1000);
      offen.set(schluessel, { el, fertig });
    });
  }

  SUITE.Meldung = { zeigen, lage };
  SUITE.Frage = { stellen };
})();
