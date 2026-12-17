/* =====================================================================
   baelle.js – die Bälle der Startoberfläche anzeigen
   ---------------------------------------------------------------------
   Gerechnet wird in physik.js (ohne Anzeige). Diese Datei
   - baut für jeden Ball ein HTML-Element mit SVG-Bild,
   - setzt nach jedem Rechenschritt die Position der Elemente,
   - kennt Ballgröße und Tempo aus den Einstellungen.
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE;
  const Start = SUITE.Start = SUITE.Start || {};
  const esc = SUITE.esc;

  let baelle = [];            // { daten, el, x, y, vx, vy, … } – siehe physik.js
  let groesse = 15, tempo = 1;
  const zufall = Math.random;

  /* Ball als SVG zeichnen: weißer Ring mit Beschriftung, farbiger Kern
     mit Symbol. Der Text steht zweimal im Ring (oben und unten), damit
     man ihn von beiden Seiten des Tisches lesen kann. */
  function ballSVG(d) {
    const text = esc(d.name.toUpperCase());
    const id = esc(d.id);
    return `<svg viewBox="0 0 100 100">
      <defs>
        <path id="ring-oben-${id}" d="M 12 50 A 38 38 0 0 1 88 50"/>
        <path id="ring-unten-${id}" d="M 88 50 A 38 38 0 0 1 12 50"/>
      </defs>
      <circle cx="50" cy="50" r="30" fill="${esc(d.farbe)}"/>
      <g transform="translate(26 26) scale(.48)">${d.symbol}</g>
      <text class="ring-text" fill="${esc(d.farbe)}" text-anchor="middle"><textPath href="#ring-oben-${id}" startOffset="50%">${text}</textPath></text>
      <text class="ring-text" fill="${esc(d.farbe)}" text-anchor="middle"><textPath href="#ring-unten-${id}" startOffset="50%">${text}</textPath></text>
    </svg>`;
  }

  // Die "Welt" für physik.js: Bildschirmgröße, Ballradius, Treibtempo
  function welt() {
    const vmin = SUITE.vmin();
    return { W: window.innerWidth, H: window.innerHeight, r: groesse * vmin / 2, treib: 2.2 * vmin * tempo };
  }

  /* Alle Bälle neu aufbauen. liste = fertig aufbereitete Balldaten
     ({ id, name, farbe, symbol, … }, siehe main.js). */
  function aufbauen(liste) {
    const ebene = document.getElementById('ebene-baelle');
    ebene.innerHTML = '';
    const w = welt();
    const orte = SUITE.Physik.verteilen(liste.length, w, zufall);
    baelle = liste.map((daten, i) => {
      const el = document.createElement('div');
      el.className = 'ball';
      el.innerHTML = ballSVG(daten);
      ebene.appendChild(el);
      return Object.assign(SUITE.Physik.neuerBall(orte[i].x, orte[i].y, w, zufall), { daten, el });
    });
    zeichnen();
  }

  function schritt(dt) {
    SUITE.Physik.schritt(baelle, dt, welt(), zufall);
    zeichnen();
  }

  // Position per transform setzen: Das kann die Grafikkarte schnell verschieben
  function zeichnen() {
    for (const b of baelle) b.el.style.transform = `translate(${b.x}px, ${b.y}px) rotate(${b.dreh}deg)`;
  }

  // Größe (in % der kürzeren Seite) und Tempo übernehmen
  function einstellen(neueGroesse, neuesTempo) {
    groesse = neueGroesse;
    tempo = neuesTempo;
    document.documentElement.style.setProperty('--ball', groesse + 'vmin');
  }

  Start.Baelle = {
    aufbauen, schritt, einstellen, welt,
    finden: el => baelle.find(b => b.el === el),
    get alle() { return baelle; }
  };
})();
