/* =====================================================================
   fenster.js – Fenster auf der Startoberfläche
   ---------------------------------------------------------------------
   Drei Arten von Fenstern:
   - ORDNER:      zeigt App-Kacheln (z. B. "Spiele")
   - APP:         eine kleine App, die im Fenster läuft (z. B. Uhr · Timer);
                  lässt sich maximieren und wieder verkleinern
   - PLATZHALTER: für Apps, die es noch nicht gibt ("kommt bald")

   Fenster kollidieren mit nichts. Man kann sie mit einem Finger ziehen
   (dreht sich mit wie ein Blatt Papier) und mit zwei Fingern verschieben,
   drehen und vergrößern – gerechnet wird das in gemeinsam/js/gesten.js.

   Jedes Fenster-Element trägt seine Lage in el._lage = { x, y, w, s, max }.

   Kleine Apps im Fenster melden sich so an (Beispiel: apps/uhr/uhr.js):
     SUITE.fensterApps.uhr = {
       erstellen(inhaltElement) {         // baut den Inhalt auf
         return { tippen(name, el) {},    // ein Knopf mit data-tu="knopf" data-knopf="name"
                  beenden() {} };         // Fenster wird geschlossen: Zeitgeber stoppen …
       }
     };
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE;
  const Start = SUITE.Start = SUITE.Start || {};
  const G = SUITE.Gesten;
  const esc = SUITE.esc;
  SUITE.fensterApps = SUITE.fensterApps || {};

  let oberstes = 10;            // z-index des obersten Fensters

  function ebene() { return document.getElementById('ebene-fenster'); }
  function alle() { return [...ebene().querySelectorAll('.fenster')]; }

  /* Fenster nach vorn holen. Damit die z-index-Zahlen nicht endlos wachsen,
     werden sie ab und zu wieder klein durchnummeriert. */
  function nachVorne(el) {
    if (oberstes > 5000) {
      const sortiert = alle().sort((a, b) => (+a.style.zIndex) - (+b.style.zIndex));
      oberstes = 10;
      sortiert.forEach(f => { f.style.zIndex = ++oberstes; });
    }
    el.style.zIndex = ++oberstes;
  }

  /* Ein Fenster öffnen. daten = aufbereitete Balldaten (siehe main.js),
     (x, y) = wo es erscheinen soll (dort, wo der Ball angetippt wurde). */
  function oeffnen(daten, x, y) {
    // Schon offen? Dann nur nach vorne holen und zum Finger drehen.
    const offen = alle().find(f => f.dataset.id === daten.id);
    if (offen) { nachVorne(offen); return offen; }

    const el = document.createElement('div');
    el.className = 'fenster';
    el.dataset.id = daten.id;
    el.style.setProperty('--fc', daten.farbe);

    let inhalt = '';
    if (daten.art === 'ordner') {
      inhalt = '<div class="kacheln">' + daten.inhalt.map(m => `
        <div class="kachel" data-tu="app" data-app="${esc(m.id)}">
          <div class="bild" style="background:${esc(m.farbe || daten.farbe)}22">${m.symbol || ''}</div>
          <div class="name">${esc(m.name)}</div>
          <div class="art">${esc(m.art || '')}</div>
        </div>`).join('') + '</div>';
    } else if (daten.art === 'platzhalter') {
      inhalt = `<div class="platzhalter"><b>${esc(daten.name)}</b><span>${esc(daten.text)}</span><small>kommt bald</small></div>`;
    }
    const maxKnopf = daten.art === 'app' ? '<div class="fk" data-tu="max" title="Maximieren">⤢</div>' : '';
    el.innerHTML = `<div class="kopf"><span class="titel">${esc(daten.name)}</span>${maxKnopf}` +
      `<div class="fk" data-tu="zu" title="Schließen">✕</div></div>` +
      `<div class="inhalt">${inhalt}</div><div class="griff" data-tu="griff"></div>`;

    // Eigene Fenstergröße der App (aus modul.js, in vmin)?
    if (daten.modul && Array.isArray(daten.modul.fensterGroesse)) {
      el.style.width = daten.modul.fensterGroesse[0] + 'vmin';
      el.style.height = daten.modul.fensterGroesse[1] + 'vmin';
      el.dataset.breite = el.style.width;
      el.dataset.hoehe = el.style.height;
    }
    ebene().appendChild(el);

    // Kleine App: Inhalt von der App selbst aufbauen lassen
    if (daten.art === 'app') {
      const app = SUITE.fensterApps[daten.modul.id];
      try {
        el._app = app ? app.erstellen(el.querySelector('.inhalt')) : null;
      } catch (e) {
        SUITE.fehlerMerken(daten.modul.id + ': ' + e.message);
        el._app = null;
      }
      if (!el._app) el.querySelector('.inhalt').innerHTML = '<div class="platzhalter">Diese App ließ sich nicht starten.</div>';
    }

    // Startlage: am Ball, zur nächsten Tischkante gedreht, ganz auf dem Bildschirm
    const halbB = el.offsetWidth / 2, halbH = el.offsetHeight / 2;
    const w = G.kantenWinkel(x, y, window.innerWidth, window.innerHeight);
    const quer = Math.abs(w) === 90;            // seitlich gedreht: Breite und Höhe tauschen
    const rx = quer ? halbH : halbB, ry = quer ? halbB : halbH;
    el._lage = {
      x: Math.min(Math.max(x, rx), window.innerWidth - rx),
      y: Math.min(Math.max(y, ry), window.innerHeight - ry),
      w, s: 1, max: false
    };
    nachVorne(el);
    setzen(el);
    return el;
  }

  // Lage auf das Element übertragen
  function setzen(el) {
    const z = el._lage;
    if (z.max) {
      // Maximiert: ganzer Bildschirm, auf die nächste Tischkante eingerastet
      const w = G.einrasten(z.w);
      const quer = Math.abs(w) === 90;
      el.style.width = (quer ? window.innerHeight : window.innerWidth) + 'px';
      el.style.height = (quer ? window.innerWidth : window.innerHeight) + 'px';
      el.style.transform = `translate(${window.innerWidth / 2}px, ${window.innerHeight / 2}px) translate(-50%, -50%) rotate(${w}deg)`;
      return;
    }
    el.style.width = el.dataset.breite || '';
    el.style.height = el.dataset.hoehe || '';
    el.style.transform = `translate(${z.x}px, ${z.y}px) translate(-50%, -50%) rotate(${z.w}deg) scale(${z.s})`;
  }

  function maxUmschalten(el, knopf) {
    el._lage.max = !el._lage.max;
    el.classList.toggle('maximiert', el._lage.max);
    knopf.textContent = el._lage.max ? '⤡' : '⤢';
    knopf.title = el._lage.max ? 'Verkleinern' : 'Maximieren';
    setzen(el);
  }

  function schliessen(el) {
    if (el._app && el._app.beenden) {
      try { el._app.beenden(); } catch (e) { SUITE.fehlerMerken('beenden: ' + e.message); }
    }
    el.remove();
  }

  function alleSchliessen() { alle().forEach(schliessen); }

  /* ----------------------- Gesten -----------------------
     main.js verwaltet die Finger. Hier kommt pro Fenster die Liste der
     Finger an, die gerade auf diesem Fenster liegen: { x, y, ax, ay, lx, ly }
       x, y   = jetzt,  ax, ay = beim Gestenstart,  lx, ly = vorige Position */

  // Neuer Ausgangspunkt: aktuelle Fingerorte und Fensterlage merken.
  // Wird bei jedem Aufsetzen und Abheben eines Fingers aufgerufen.
  function gesteStart(el, finger) {
    finger.forEach(f => { f.ax = f.x; f.ay = f.y; });
    el._start = Object.assign({}, el._lage);
  }

  function gesteBewegen(el, finger, f) {
    const s = el._start;
    let neu;
    if (finger.length >= 2) {
      const [a, b] = finger;
      neu = G.zweiFinger(s, { x: a.ax, y: a.ay }, { x: b.ax, y: b.ay }, a, b);
    } else if (f.art === 'griff') {
      neu = G.eckeZiehen(s, { x: f.ax, y: f.ay }, f);
    } else {
      const halbDiag = Math.hypot(el.offsetWidth, el.offsetHeight) / 2 * el._lage.s;
      neu = G.einFinger(el._lage, { x: f.lx, y: f.ly }, f, halbDiag);
    }
    neu = G.aufBildschirm(neu, window.innerWidth, window.innerHeight);
    Object.assign(el._lage, { x: neu.x, y: neu.y, w: neu.w, s: neu.s });
    setzen(el);
  }

  // Bildschirmgröße geändert: maximierte Fenster anpassen, alle zurück auf den Bildschirm
  window.addEventListener('resize', () => alle().forEach(el => {
    Object.assign(el._lage, G.aufBildschirm(el._lage, window.innerWidth, window.innerHeight));
    setzen(el);
  }));

  Start.Fenster = { oeffnen, setzen, nachVorne, maxUmschalten, schliessen, alleSchliessen, gesteStart, gesteBewegen, alle };
})();
