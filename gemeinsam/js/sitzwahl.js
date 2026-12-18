/* =====================================================================
   sitzwahl.js – Sitzplatzwahl vor einem Spiel (Anzeige)
   ---------------------------------------------------------------------
   Jede Person tippt an IHREM Platz am Tisch auf „Mitspielen“. Danach
   weiß die App, wer wo sitzt, und kann alles, was dieser Person gehört,
   zu ihrer Tischkante drehen.

   An jedem belegten Platz kann man:
     - die Farbe wechseln (auf den Farbpunkt tippen → nächste freie Farbe),
     - optional einen Namen eingeben (eigene Bildschirmtastatur),
     - wieder gehen (✕),
     - das Spiel starten („Los geht's“), sobald genug Leute dabei sind.

   SUITE.Sitzwahl.starten({
       titel:   'Monopoly',             Überschrift in der Mitte
       min: 2, max: 6,                  wie viele Spieler
       farben:  [{ id, name, farbe }],  mögliche Spielerfarben (mind. max Stück)
       namen:   true,                   Namensfeld anbieten?
       nameMax: 12,                     höchstens so viele Zeichen
       beiFertig(spieler),              spieler = [{ sitz, id, farbe, farbName, name }]
                                        im Uhrzeigersinn, der Erste beginnt
       beiAbbruch()                     „Zurück“ getippt
   })  → { beenden() }

   Die Logik (wer sitzt wo mit welcher Farbe) steht in sitze.js
   (SUITE.Sitze.Wahl) und ist dort mit Node getestet.
   Aussehen: gemeinsam/css/bausteine.css (Klassen "su-sw-…").
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE = window.SUITE || {};

  function starten(opt) {
    const o = Object.assign({ titel: '', min: 2, max: 6, farben: [], namen: true, nameMax: 12,
      beiFertig: () => {}, beiAbbruch: () => {} }, opt || {});
    const S = SUITE.Sitze, Wahl = S.Wahl;
    let z = Wahl.neu();
    const tastaturMaxVorher = SUITE.Tastatur.max;
    SUITE.Tastatur.max = S.LISTE.length;      // jede Person darf gleichzeitig tippen

    const ebene = document.createElement('div');
    ebene.className = 'su-sitzwahl';
    document.body.appendChild(ebene);

    /* ---------- Mitte: Titel, Hinweis, Zurück (zweimal: für unten und oben lesbar) ---------- */
    const mitte = [0, 180].map(w => {
      const el = document.createElement('div');
      el.className = 'su-sw-mitte';
      el.dataset.winkel = w;
      el.innerHTML = `<b></b><p></p><div class="su-knopf zweit" data-a="zurueck">Zurück</div>`;
      el.querySelector('b').textContent = o.titel;
      ebene.appendChild(el);
      return el;
    });

    /* ---------- Die sechs Plätze ---------- */
    const plaetze = {};   // sitzId → { el, feld }
    S.LISTE.forEach(s => {
      const el = document.createElement('div');
      el.className = 'su-sw-platz';
      el.dataset.sitz = s.id;
      ebene.appendChild(el);
      plaetze[s.id] = { el, feld: null };
    });

    function platzZeichnen(id) {
      const p = plaetze[id], belegt = z.plaetze[id];
      const anzahl = Wahl.anzahl(z);
      if (p.feld && !belegt) { p.feld.abmelden(); p.feld = null; }
      if (!belegt) {
        p.el.className = 'su-sw-platz frei' + (anzahl >= o.max ? ' voll' : '');
        p.el.style.removeProperty('--sf');
        p.el.innerHTML = anzahl >= o.max
          ? '<div class="su-sw-info">Alle Plätze belegt</div>'
          : '<div class="su-sw-mit" data-a="mit">＋ Mitspielen</div>';
        return;
      }
      const f = o.farben.find(x => x.id === belegt.farbe);
      p.el.className = 'su-sw-platz belegt';
      p.el.style.setProperty('--sf', f.farbe);
      if (!p.el.querySelector('.su-sw-zeile')) {
        // Beim ersten Mal aufbauen; danach nur Teile ändern, damit ein offenes
        // Namensfeld (mit Tastatur) beim Neuzeichnen nicht verloren geht.
        p.el.innerHTML = `
          <div class="su-sw-zeile">
            <div class="su-sw-farbe" data-a="farbe"></div>
            ${o.namen ? '<div class="su-sw-name"></div>' : '<div class="su-sw-fname"></div>'}
            <div class="su-knopf zweit su-sw-weg" data-a="weg">✕</div>
          </div>
          <div class="su-knopf haupt su-sw-los" data-a="los"></div>`;
        if (o.namen) {
          p.feld = SUITE.Tastatur.feld(p.el.querySelector('.su-sw-name'), {
            max: o.nameMax, wo: { sitz: id }, titel: 'Dein Name',
            beiAenderung: t => { z = Wahl.nameSetzen(z, id, t, o.nameMax) || z; }
          });
        }
      }
      if (p.feld) p.feld.platzhalter = 'Name? (' + f.name + ')';
      const fnameEl = p.el.querySelector('.su-sw-fname');
      if (fnameEl) fnameEl.textContent = f.name;
      const los = p.el.querySelector('.su-sw-los');
      const fehlen = o.min - anzahl;
      los.classList.toggle('aus', fehlen > 0);
      los.textContent = fehlen > 0 ? (fehlen === 1 ? 'Noch 1 Spieler fehlt' : 'Noch ' + fehlen + ' Spieler fehlen')
        : "Los geht's (" + anzahl + ' Spieler)';
    }

    function allesZeichnen() {
      S.LISTE.forEach(s => platzZeichnen(s.id));
      const n = Wahl.anzahl(z);
      mitte.forEach(m => {
        m.querySelector('p').textContent = n === 0
          ? 'Tippt an eurem Platz auf „Mitspielen“ (' + o.min + '–' + o.max + ' Spieler).'
          : n + ' dabei. Wer noch mitspielt, tippt auf „Mitspielen“.';
      });
    }

    /* ---------- Lage der Plätze am Bildschirmrand (in Pixeln) ---------- */
    function anordnen() {
      const W = window.innerWidth, H = window.innerHeight, v = SUITE.vmin();
      const D = 24 * v, m = 1.5 * v, g = 1.5 * v;            // Tiefe, Rand, Abstand
      const laengeSeite = H - 2 * (D + m + g);
      const xAnfang = m + D + g, laengeHalb = W / 2 - g / 2 - xAnfang;
      S.LISTE.forEach(s => {
        let x, y, laenge;
        if (s.kante === 'links' || s.kante === 'rechts') {
          laenge = laengeSeite; y = H / 2; x = s.kante === 'links' ? m + D / 2 : W - m - D / 2;
        } else {
          laenge = laengeHalb;
          x = s.teil === 'links' ? xAnfang + laenge / 2 : W - xAnfang - laenge / 2;
          y = s.kante === 'unten' ? H - m - D / 2 : m + D / 2;
        }
        const el = plaetze[s.id].el;
        el.style.width = laenge + 'px';
        el.style.height = D + 'px';
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${s.winkel}deg)`;
      });
      mitte.forEach(el => {
        const w = Number(el.dataset.winkel);
        const y = H / 2 + (w === 0 ? 1 : -1) * 11 * v;
        el.style.transform = `translate(${W / 2}px, ${y}px) translate(-50%, -50%) rotate(${w}deg)`;
      });
    }

    /* ---------- Antippen ---------- */
    const tipp = SUITE.Touch.tippen(ebene, {
      auswahl: '[data-a]',
      schluessel: el => el.dataset.a + '|' + ((el.closest('[data-sitz]') || {}).dataset || {}).sitz,
      ausloesen: el => {
        const a = el.dataset.a, sitzEl = el.closest('[data-sitz]'), id = sitzEl && sitzEl.dataset.sitz;
        if (a === 'zurueck') { beenden(); o.beiAbbruch(); return; }
        if (a === 'los') {
          if (Wahl.anzahl(z) < o.min) return;
          SUITE.Tastatur.alleSchliessen();
          const spieler = Wahl.ergebnis(z, o.farben);
          beenden();
          o.beiFertig(spieler);
          return;
        }
        let neu = null;
        if (a === 'mit') neu = Wahl.beitreten(z, id, o.farben, o.max);
        if (a === 'farbe') neu = Wahl.farbeWechseln(z, id, o.farben);
        if (a === 'weg') neu = Wahl.verlassen(z, id);
        if (neu) { z = neu; allesZeichnen(); }
      }
    });
    // Nichts soll zur App darunter durchrutschen
    ebene.addEventListener('pointerdown', e => e.stopPropagation());

    let aktiv = true;
    window.addEventListener('resize', anordnen);
    function beenden() {
      if (!aktiv) return;
      aktiv = false;
      tipp.abmelden();
      window.removeEventListener('resize', anordnen);
      Object.values(plaetze).forEach(p => { if (p.feld) p.feld.abmelden(); });
      SUITE.Tastatur.max = tastaturMaxVorher;
      ebene.remove();
    }

    allesZeichnen();
    anordnen();
    return { beenden, get zustand() { return z; } };
  }

  SUITE.Sitzwahl = { starten };
})();
