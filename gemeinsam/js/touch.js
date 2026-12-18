/* =====================================================================
   touch.js – Gemeinsame Touch-Auswertung für alle Apps
   ---------------------------------------------------------------------
   Warum nicht einfach "click"?
   Der Browser macht aus Fingern nur dann ein "click", wenn EIN Finger
   tippt. Am Tisch tippen aber oft mehrere Leute gleichzeitig. Deshalb
   werten wir pointerdown/pointerup selbst aus: Jeder Finger hat eine
   eigene Nummer (pointerId) und wird für sich verfolgt.

   1) SUITE.Touch.tippen(wurzel, optionen) – Antippen von Knöpfen
        Ein Tipp zählt, wenn der Finger auf einem passenden Element
        aufsetzt, sich kaum bewegt und auf demselben Element (oder einem
        mit gleichem Schlüssel) wieder losgelassen wird.
        optionen:
          auswahl:   CSS-Auswahl der antippbaren Elemente (Standard '[data-aktion]')
          schluessel(el): Kennung eines Elements. Baut die Anzeige den Knopf
                     zwischen Aufsetzen und Loslassen neu, zählt ein Knopf
                     mit gleicher Kennung als "derselbe". Standard: data-key
                     oder, wenn es das nicht gibt, das Element selbst.
          ausloesen(el, e): wird bei einem gültigen Tipp aufgerufen.
          beiBeruehrung(e): bei JEDEM Aufsetzen (z. B. Ton freischalten).
          toleranz:  erlaubte Bewegung in Pixeln (Standard 2,5 % der Höhe, min. 30)
        Liefert { abmelden() }.

   2) SUITE.Touch.ziehen(el, optionen) – Element verschieben, drehen, vergrößern
        Ein Finger zieht (und dreht mit, wenn man außen anfasst),
        zwei Finger verschieben, drehen und vergrößern gleichzeitig.
        Gerechnet wird in gesten.js (SUITE.Gesten).
        optionen:
          lage:      Startlage { x, y, w, s } (Mitte in Pixeln, Winkel, Größe)
          drehen:    darf gedreht werden? (Standard true)
          groesse:   [min, max] oder false (nicht vergrößerbar). Standard [0.6, 1.6]
          griff:     CSS-Auswahl: nur dort anfassen (Standard: überall)
          nichtAuf:  CSS-Auswahl: dort NICHT ziehen (z. B. Knöpfe im Element)
          beiAenderung(lage): nach jeder Bewegung
        Das Element braucht position:fixed/absolute mit left:0; top:0.
        Liefert { lage, setzen(lage), abmelden() }.
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE = window.SUITE || {};

  /* ============================ Antippen ============================ */

  function tippen(wurzel, opt) {
    const o = Object.assign({
      auswahl: '[data-aktion]',
      schluessel: el => (el.dataset && el.dataset.key) || el,
      ausloesen: () => {},
      beiBeruehrung: null,
      toleranz: null
    }, opt || {});
    const laufend = new Map();   // pointerId → { schl, x, y, el }
    const finden = ziel => (ziel && ziel.closest) ? ziel.closest(o.auswahl) : null;
    const toleranz = () => o.toleranz || Math.max(30, window.innerHeight * 0.025);

    function runter(e) {
      if (o.beiBeruehrung) o.beiBeruehrung(e);
      const el = finden(e.target);
      if (!el || !wurzel.contains(el)) return;
      laufend.set(e.pointerId, { schl: o.schluessel(el), x: e.clientX, y: e.clientY, el });
      el.classList.add('gedrueckt');
    }
    function ende(e, abbrechen) {
      const a = laufend.get(e.pointerId);
      if (!a) return;
      laufend.delete(e.pointerId);
      a.el.classList.remove('gedrueckt');
      if (abbrechen) return;
      // Gewischt statt getippt? Dann nichts auslösen.
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > toleranz()) return;
      // Element unter dem Finger. Hat die Anzeige sich inzwischen neu
      // aufgebaut, zählt ein Element mit gleichem Schlüssel.
      const el = finden(document.elementFromPoint(e.clientX, e.clientY));
      if (!el || !wurzel.contains(el) || o.schluessel(el) !== a.schl) return;
      o.ausloesen(el, e);
    }
    const hoch = e => ende(e, false);
    const weg = e => ende(e, true);
    wurzel.addEventListener('pointerdown', runter);
    document.addEventListener('pointerup', hoch);
    document.addEventListener('pointercancel', weg);
    return {
      abmelden() {
        wurzel.removeEventListener('pointerdown', runter);
        document.removeEventListener('pointerup', hoch);
        document.removeEventListener('pointercancel', weg);
      }
    };
  }

  /* ============================ Ziehen ============================ */

  function ziehen(el, opt) {
    const G = SUITE.Gesten;
    const o = Object.assign({ lage: { x: 200, y: 200, w: 0, s: 1 }, drehen: true, groesse: [G.GROESSE_MIN, G.GROESSE_MAX],
      griff: null, nichtAuf: null, beiAenderung: null }, opt || {});
    const st = { lage: Object.assign({ w: 0, s: 1 }, o.lage) };
    const finger = new Map();   // pointerId → { x, y } aktueller Ort
    let start = null;           // bei zwei Fingern: Lage + Fingerorte beim Aufsetzen

    function setzen(lage) {
      const neu = G.aufBildschirm(lage, window.innerWidth, window.innerHeight);
      if (!o.drehen) neu.w = st.lage.w;
      if (!o.groesse) neu.s = st.lage.s;
      st.lage = neu;
      el.style.transform = `translate(${neu.x}px, ${neu.y}px) translate(-50%, -50%) rotate(${neu.w}deg) scale(${neu.s})`;
      if (o.beiAenderung) o.beiAenderung(neu);
    }

    function zweiStart() {
      const [a, b] = [...finger.values()];
      start = { lage: Object.assign({}, st.lage), a: Object.assign({}, a), b: Object.assign({}, b) };
    }

    function runter(e) {
      if (o.nichtAuf && e.target.closest && e.target.closest(o.nichtAuf)) return;
      if (o.griff && !(e.target.closest && e.target.closest(o.griff))) return;
      if (finger.size >= 2) return;
      e.stopPropagation();
      try { el.setPointerCapture(e.pointerId); } catch (f) { /* egal */ }
      finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (finger.size === 2) zweiStart();
    }
    function bewegen(e) {
      const alt = finger.get(e.pointerId);
      if (!alt) return;
      const neu = { x: e.clientX, y: e.clientY };
      if (finger.size === 1) {
        // halbe Diagonale des Elements: bestimmt, wie stark es beim Ziehen mitdreht
        const halbDiag = Math.hypot(el.offsetWidth, el.offsetHeight) * st.lage.s / 2;
        const lage = G.einFinger(st.lage, alt, neu, halbDiag);
        if (!o.drehen) { lage.x = st.lage.x + neu.x - alt.x; lage.y = st.lage.y + neu.y - alt.y; lage.w = st.lage.w; }
        finger.set(e.pointerId, neu);
        setzen(lage);
      } else {
        finger.set(e.pointerId, neu);
        const [a1, b1] = [...finger.values()];
        const g = o.groesse || [st.lage.s, st.lage.s];
        setzen(G.zweiFinger(start.lage, start.a, start.b, a1, b1, g[0], g[1]));
      }
    }
    function hoch(e) {
      if (!finger.delete(e.pointerId)) return;
      start = null;
      if (finger.size === 2) zweiStart();
    }
    el.addEventListener('pointerdown', runter);
    el.addEventListener('pointermove', bewegen);
    el.addEventListener('pointerup', hoch);
    el.addEventListener('pointercancel', hoch);
    setzen(st.lage);
    return {
      get lage() { return Object.assign({}, st.lage); },
      setzen,
      abmelden() {
        el.removeEventListener('pointerdown', runter);
        el.removeEventListener('pointermove', bewegen);
        el.removeEventListener('pointerup', hoch);
        el.removeEventListener('pointercancel', hoch);
      }
    };
  }

  SUITE.Touch = { tippen, ziehen };
})();
