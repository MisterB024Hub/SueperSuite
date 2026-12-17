/* =====================================================================
   ton.js – kurze Klänge, direkt im Browser erzeugt (keine Audiodateien)
   ---------------------------------------------------------------------
   Browser erlauben Ton erst nach der ersten Berührung. Deshalb wird
   der Audio-Kontext erst beim ersten Antippen erzeugt.
   ===================================================================== */
(function () {
  'use strict';
  const MONO = window.MONO;
  let ctx = null;
  let an = true;

  function kontext() {
    if (!an) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { an = false; return null; }
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { an = false; return null; }
  }

  // Ein einzelner Ton mit weichem Ein- und Ausblenden
  function ton(freq, start, dauer, lautstaerke, art) {
    const c = kontext(); if (!c) return;
    const t = c.currentTime + start;
    const o = c.createOscillator(), g = c.createGain();
    o.type = art || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(lautstaerke, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dauer + 0.02);
  }

  // Kurzes Rauschen (für das Würfelklackern)
  function klack(start) {
    const c = kontext(); if (!c) return;
    const laenge = Math.floor(c.sampleRate * 0.03);
    const puffer = c.createBuffer(1, laenge, c.sampleRate);
    const d = puffer.getChannelData(0);
    for (let i = 0; i < laenge; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / laenge);
    const q = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 2200;
    g.gain.value = 0.35;
    q.buffer = puffer;
    q.connect(f).connect(g).connect(c.destination);
    q.start(c.currentTime + start);
  }

  const KLAENGE = {
    wuerfeln()   { for (let i = 0; i < 6; i++) klack(i * 0.07 + Math.random() * 0.02); },
    schritt()    { ton(660, 0, 0.05, 0.05, 'triangle'); },
    geldPlus()   { ton(988, 0, 0.12, 0.12); ton(1319, 0.08, 0.22, 0.12); },
    geldMinus()  { ton(523, 0, 0.12, 0.10, 'triangle'); ton(392, 0.09, 0.2, 0.10, 'triangle'); },
    kauf()       { [523, 659, 784, 1047].forEach((f, i) => ton(f, i * 0.07, 0.18, 0.1)); },
    bauen()      { ton(330, 0, 0.08, 0.15, 'square'); ton(440, 0.09, 0.1, 0.12, 'square'); },
    gebot()      { ton(880, 0, 0.08, 0.08); },
    gefaengnis() { [392, 330, 262, 196].forEach((f, i) => ton(f, i * 0.12, 0.2, 0.1, 'sawtooth')); },
    jackpot()    { [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, i * 0.06, 0.25, 0.1)); },
    amZug()      { ton(740, 0, 0.15, 0.07); ton(988, 0.1, 0.2, 0.07); },
    karte()      { ton(1175, 0, 0.1, 0.06); ton(1568, 0.06, 0.15, 0.05); },
    fehler()     { ton(160, 0, 0.18, 0.12, 'square'); },
    ende()       { [523, 659, 784, 659, 784, 1047].forEach((f, i) => ton(f, i * 0.14, 0.3, 0.1)); }
  };

  MONO.Ton = {
    spielen(name) { if (an && KLAENGE[name]) { try { KLAENGE[name](); } catch (e) { /* Ton ist nie wichtig */ } } },
    freischalten() { kontext(); },
    get an() { return an; },
    set an(wert) { an = !!wert; if (an) kontext(); }
  };
})();
