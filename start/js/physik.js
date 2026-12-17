/* =====================================================================
   physik.js – wie sich die Bälle der Startoberfläche bewegen
   ---------------------------------------------------------------------
   Diese Datei kennt KEINE Anzeige (kein HTML, kein CSS). Sie rechnet nur
   mit Zahlen: Ort (x, y) und Geschwindigkeit (vx, vy) jedes Balls.
   Deshalb ist sie mit Node testbar (tests/start_logik_test.js).

   Ein Ball ist ein einfaches Objekt:
     { x, y,          Mitte in Pixeln
       vx, vy,        Geschwindigkeit in Pixeln pro Sekunde
       dreh, drehV,   Drehwinkel (Grad) und Drehgeschwindigkeit (Grad/s)
       gehalten,      true, solange ein Finger den Ball festhält
       zx, zy }       dort ist der haltende Finger gerade

   Die "Welt" beschreibt den Tisch:
     { W, H,          Breite und Höhe in Pixeln
       r,             Ballradius in Pixeln
       treib }        gewünschte Treibgeschwindigkeit in Pixeln pro Sekunde

   Was passiert pro Zeitschritt?
   1. Gehaltene Bälle hängen an einem "Gummiband" am Finger: Sie werden
      zum Finger gezogen, laufen leicht hinterher und schwingen kurz nach.
   2. Freie Bälle werden nach einem Schuss langsam abgebremst, bis sie
      wieder gemütlich treiben – ganz stehen bleiben sie nie (außer bei
      Tempo 0).
   3. Am Bildschirmrand prallen sie ab.
   4. Stoßen zwei Bälle zusammen, prallen sie voneinander ab.
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE = window.SUITE || {};

  // Einstellschrauben (vom Nutzer im Entwurf abgenommen: "Passt so")
  const FEDER = 600;            // Stärke des Gummibands zwischen Finger und Ball
  const DAEMPFUNG = 34;         // bremst das Nachschwingen (größer = weniger Schwingen)
  const MASSE_GEHALTEN = 4;     // ein gehaltener Ball ist "schwerer" und schiebt andere weg
  const STOSSZAHL = 0.9;        // 1 = verlustfreier Stoß, 0 = Bälle kleben aneinander
  const RAND_STOSS = 0.85;      // Anteil der Geschwindigkeit, der beim Abprallen am Rand bleibt
  const TEILSCHRITTE_PRO_S = 240;  // feine Teilschritte → Feder bleibt stabil
  const BREMSE = 0.9;           // wie schnell ein geschossener Ball auf Treibtempo abbremst

  /* Bälle zu Beginn so verteilen, dass sie sich nicht überlappen.
     zufall() liefert Zahlen zwischen 0 und 1 (im Test: immer dieselben). */
  function verteilen(anzahl, welt, zufall) {
    const orte = [];
    const { W, H, r } = welt;
    for (let i = 0; i < anzahl; i++) {
      let ort = null;
      // Bis zu 200 Versuche, einen freien Platz zu finden
      for (let versuch = 0; versuch < 200 && !ort; versuch++) {
        const x = r + zufall() * Math.max(1, W - 2 * r);
        const y = r + zufall() * Math.max(1, H - 2 * r);
        if (orte.every(o => Math.hypot(o.x - x, o.y - y) >= 2.2 * r)) ort = { x, y };
      }
      // Kein Platz gefunden (winziger Bildschirm)? Dann eben irgendwo –
      // die Stoßauflösung schiebt die Bälle danach auseinander.
      orte.push(ort || { x: W / 2 + i, y: H / 2 });
    }
    return orte;
  }

  function neuerBall(x, y, welt, zufall) {
    const w = zufall() * Math.PI * 2;
    return {
      x, y,
      vx: Math.cos(w) * welt.treib, vy: Math.sin(w) * welt.treib,
      dreh: zufall() * 360, drehV: (zufall() - 0.5) * 12,
      gehalten: false, zx: x, zy: y
    };
  }

  /* Ein Bild weiterrechnen. dt = vergangene Zeit in Sekunden.
     Damit das Gummiband auch bei einem ruckelnden Bild stabil bleibt,
     wird die Zeit in kleine Teilschritte zerlegt. */
  function schritt(baelle, dt, welt, zufall) {
    const anzahl = Math.max(1, Math.ceil(dt * TEILSCHRITTE_PRO_S));
    for (let k = 0; k < anzahl; k++) teilschritt(baelle, dt / anzahl, welt, zufall);
  }

  function teilschritt(baelle, dt, welt, zufall) {
    const { W, H, r, treib } = welt;

    for (const b of baelle) {
      if (b.gehalten) {
        // 1. Gummiband: Kraft zum Finger hin, Dämpfung gegen Nachschwingen
        b.vx += (FEDER * (b.zx - b.x) - DAEMPFUNG * b.vx) * dt;
        b.vy += (FEDER * (b.zy - b.y) - DAEMPFUNG * b.vy) * dt;
      } else {
        // 2. Auf Treibtempo bringen
        const v = Math.hypot(b.vx, b.vy);
        if (v > treib) {
          // zu schnell (nach einem Schuss): sanft abbremsen, aber nicht unter Treibtempo
          const f = Math.max(treib / v, 1 - BREMSE * dt);
          b.vx *= f; b.vy *= f;
        } else if (v < treib * 0.6 && treib > 0) {
          // zu langsam (z. B. nach einem Zusammenstoß): in zufälliger Richtung anschubsen
          const w = zufall() * Math.PI * 2;
          b.vx += Math.cos(w) * treib * dt;
          b.vy += Math.sin(w) * treib * dt;
        } else if (treib === 0) {
          // Tempo 0: ausrollen lassen
          const f = Math.max(0, 1 - 2 * dt);
          b.vx *= f; b.vy *= f;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.dreh = (b.dreh + b.drehV * dt) % 360;

      // 3. Am Rand abprallen (ein Teil des Schwungs geht verloren)
      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * RAND_STOSS; }
      if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx) * RAND_STOSS; }
      if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) * RAND_STOSS; }
      if (b.y > H - r) { b.y = H - r; b.vy = -Math.abs(b.vy) * RAND_STOSS; }
    }

    // 4. Zusammenstöße – jedes Paar einmal prüfen
    for (let i = 0; i < baelle.length; i++) {
      for (let j = i + 1; j < baelle.length; j++) stoss(baelle[i], baelle[j], r);
    }
  }

  /* Zwei Bälle a und c: Berühren sie sich, werden sie auseinandergeschoben
     und ihre Geschwindigkeiten wie beim Billard getauscht (entlang der
     Verbindungslinie). Ein gehaltener Ball ist schwerer, weicht also
     weniger aus und schiebt den anderen weg. */
  function stoss(a, c, r) {
    const dx = c.x - a.x, dy = c.y - a.y;
    const abstand = Math.hypot(dx, dy);
    if (abstand >= 2 * r) return;                 // berühren sich nicht
    // Liegen genau aufeinander: irgendeine Richtung wählen
    const nx = abstand > 0 ? dx / abstand : 1, ny = abstand > 0 ? dy / abstand : 0;
    const ueberlappung = 2 * r - abstand;

    const ma = a.gehalten ? MASSE_GEHALTEN : 1;
    const mc = c.gehalten ? MASSE_GEHALTEN : 1;
    const anteilA = mc / (ma + mc), anteilC = ma / (ma + mc);   // der Leichtere weicht mehr aus

    // Überlappung pro Teilschritt nur zur Hälfte auflösen → weich statt ruckartig
    const schieben = ueberlappung * 0.5;
    a.x -= nx * schieben * anteilA; a.y -= ny * schieben * anteilA;
    c.x += nx * schieben * anteilC; c.y += ny * schieben * anteilC;

    // Nur wenn sie sich aufeinander zu bewegen, gibt es einen Stoß
    const annaeherung = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
    if (annaeherung > 0) {
      const impuls = (1 + STOSSZAHL) * annaeherung / (1 / ma + 1 / mc);
      a.vx -= impuls / ma * nx; a.vy -= impuls / ma * ny;
      c.vx += impuls / mc * nx; c.vy += impuls / mc * ny;
    }
  }

  /* Wie schnell darf ein Ball beim Loslassen höchstens fliegen?
     (in Pixeln pro Sekunde; 160 % der kürzeren Bildschirmseite pro Sekunde) */
  function schussBegrenzen(b, vmin) {
    const max = 160 * vmin, v = Math.hypot(b.vx, b.vy);
    if (v > max) { b.vx *= max / v; b.vy *= max / v; }
  }

  SUITE.Physik = { verteilen, neuerBall, schritt, schussBegrenzen, FEDER, DAEMPFUNG };
})();
