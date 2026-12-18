/* =====================================================================
   tastatur.js – Eigene Bildschirmtastatur, zum Spieler gedreht
   ---------------------------------------------------------------------
   Warum eine eigene? Die Windows-Bildschirmtastatur erscheint immer an
   der unteren Bildschirmkante und lässt sich nicht drehen – wer oben
   sitzt, müsste um den Tisch laufen. Außerdem wäre sie im Kiosk ein
   möglicher Fluchtweg (über ihre Einstellungen). Unsere Tastatur
   erscheint direkt vor der Person, die in ein Feld getippt hat, und ist
   zu ihrer Tischkante gedreht. Es können mehrere gleichzeitig offen sein
   (jede Person ihre eigene).

   Wir benutzen dafür KEINE echten <input>-Felder, sonst würde Windows
   seine eigene Tastatur trotzdem aufklappen. Ein "Feld" ist ein normales
   <div>, das wir selbst beschriften.

   Teil 1 – reine Logik (ohne Anzeige, mit Node testbar):
     SUITE.Tastatur.belegung(z)        Tastenreihen für den Zustand z
     SUITE.Tastatur.anwenden(z, taste) neuer Zustand nach einem Tastendruck
     SUITE.Tastatur.beschriftung(taste, z)
     Zustand z = { text, max, art: 'text'|'zahl', ebene: 'buchstaben'|'zeichen',
                   gross, grossAnfang, fertig }

   Teil 2 – Anzeige:
     SUITE.Tastatur.max = 1           wie viele Tastaturen gleichzeitig offen
                                      sein dürfen. Eine App mit mehreren
                                      Spielern setzt das z. B. auf 6.
     SUITE.Tastatur.oeffnen(opt)       Tastatur zeigen. opt:
         text, max (Standard 20), art ('text' | 'zahl'), titel,
         wo: { sitz } oder { x, y } oder { x, y, winkel } (wie bei meldung.js)
         beiAenderung(text), beiFertig(text)
       → { schliessen(), el }
     SUITE.Tastatur.feld(el, opt)      macht aus einem <div> ein Eingabefeld.
         opt wie oben plus platzhalter, wert. Antippen öffnet die Tastatur
         vor dem Feld. → { wert (lesen/setzen), oeffnen(), schliessen() }

   Echte Tastatur (Admins): Solange eine Bildschirmtastatur offen ist, kann
   man auch auf einer angesteckten Tastatur tippen; das geht in die zuletzt
   geöffnete. Enter/Esc = Fertig.

   Bewusst NICHT dabei: das @-Zeichen (gewünscht: keine E-Mail-Adressen).
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE = window.SUITE || {};

  /* ======================= Teil 1: Logik ======================= */

  // Sondertasten haben Namen statt Zeichen
  const SONDER = ['umschalt', 'loeschen', 'leer', 'ebene', 'fertig'];

  const REIHEN = {
    buchstaben: [
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'ß'],
      ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä'],
      ['umschalt', 'y', 'x', 'c', 'v', 'b', 'n', 'm', '-', 'loeschen'],
      ['ebene', ',', 'leer', '.', 'fertig']
    ],
    zeichen: [
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      ['!', '?', '"', "'", '(', ')', '/', '&', '€', '%'],
      ['+', '=', '*', '#', ':', ';', '_', '<', '>', 'loeschen'],
      ['ebene', ',', 'leer', '.', 'fertig']
    ],
    zahl: [
      ['7', '8', '9'],
      ['4', '5', '6'],
      ['1', '2', '3'],
      ['loeschen', '0', 'fertig']
    ]
  };

  // Breite einer Taste (1 = normale Taste); Sondertasten sind breiter
  const BREITE = { umschalt: 1.5, loeschen: 1.5, leer: 5, ebene: 2, fertig: 2 };

  function neuerZustand(opt) {
    const o = opt || {};
    const art = o.art === 'zahl' ? 'zahl' : 'text';
    const grossAnfang = art === 'text' && o.grossAnfang !== false;
    const text = String(o.text || '');
    return { text, max: o.max || 20, art, ebene: 'buchstaben', gross: grossAnfang && text === '', grossAnfang, fertig: false };
  }

  function belegung(z) {
    if (z.art === 'zahl') return REIHEN.zahl;
    return REIHEN[z.ebene] || REIHEN.buchstaben;
  }

  const istBuchstabe = t => t.toLowerCase() !== t.toUpperCase();

  function anwenden(z, taste) {
    const n = Object.assign({}, z);
    const zeichen = Array.from(n.text);          // Array.from: Umlaute/€ zählen als EIN Zeichen
    switch (taste) {
      case 'umschalt': n.gross = !n.gross; return n;
      case 'ebene': n.ebene = n.ebene === 'buchstaben' ? 'zeichen' : 'buchstaben'; return n;
      case 'fertig': n.fertig = true; return n;
      case 'loeschen':
        zeichen.pop();
        n.text = zeichen.join('');
        if (n.grossAnfang && n.text === '') n.gross = true;
        return n;
      case 'leer':
        // kein Leerzeichen am Anfang und keine zwei hintereinander
        if (zeichen.length && zeichen[zeichen.length - 1] !== ' ' && zeichen.length < n.max) n.text += ' ';
        return n;
      default: {
        if (typeof taste !== 'string' || Array.from(taste).length !== 1) return n;
        if (n.art === 'zahl' && !/^[0-9]$/.test(taste)) return n;
        if (zeichen.length >= n.max) return n;
        let t = taste;
        if (n.gross && istBuchstabe(t)) { t = t === 'ß' ? 'ß' : t.toUpperCase(); n.gross = false; }
        n.text += t;
        return n;
      }
    }
  }

  function beschriftung(taste, z) {
    switch (taste) {
      case 'umschalt': return '⇧';
      case 'loeschen': return '⌫';
      case 'leer': return 'Leertaste';
      case 'ebene': return z.ebene === 'buchstaben' ? '?123' : 'ABC';
      case 'fertig': return 'Fertig ✓';
      default: return z.gross && istBuchstabe(taste) && taste !== 'ß' ? taste.toUpperCase() : taste;
    }
  }

  // Taste der echten Tastatur → unsere Taste (oder null)
  function echteTaste(e) {
    if (e.key === 'Backspace') return 'loeschen';
    if (e.key === 'Enter' || e.key === 'Escape') return 'fertig';
    if (e.key === ' ') return 'leer';
    if (e.key && Array.from(e.key).length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey && e.key !== '@') return e.key;
    return null;
  }

  /* ======================= Teil 2: Anzeige ======================= */

  const offen = [];   // offene Tastaturen, älteste zuerst

  function oeffnen(opt) {
    const o = Object.assign({ beiAenderung: null, beiFertig: null, wo: null, titel: '' }, opt || {});
    // Zu viele offen? Dann die älteste schließen (zählt als "Fertig").
    const max = Math.max(1, Number(SUITE.Tastatur.max) || 1);
    while (offen.length >= max) offen[0].schliessen();

    let z = neuerZustand(o);
    const el = document.createElement('div');
    el.className = 'su-tastatur' + (z.art === 'zahl' ? ' zahl' : '');
    el.innerHTML = '<div class="su-tt-kopf"><span class="su-tt-titel"></span><span class="su-tt-text"></span></div><div class="su-tt-tasten"></div>';
    el.querySelector('.su-tt-titel').textContent = o.titel;
    const textEl = el.querySelector('.su-tt-text');
    const tastenEl = el.querySelector('.su-tt-tasten');
    document.body.appendChild(el);

    function zeichnen() {
      textEl.textContent = z.text;
      tastenEl.innerHTML = belegung(z).map(reihe => '<div class="su-tt-reihe">' + reihe.map(t =>
        `<div class="su-taste${SONDER.includes(t) ? ' sonder ' + t : ''}${t === 'umschalt' && z.gross ? ' an' : ''}" data-t="${SUITE.esc(t)}" style="flex-grow:${BREITE[t] || 1}">${SUITE.esc(beschriftung(t, z))}</div>`
      ).join('') + '</div>').join('');
    }

    let geschlossen = false;
    const griff = { el, schliessen, druecken };
    function druecken(taste) {
      if (geschlossen) return;
      const vorher = z.text;
      z = anwenden(z, taste);
      zeichnen();
      if (z.text !== vorher && o.beiAenderung) o.beiAenderung(z.text);
      if (z.fertig) schliessen();
    }
    function schliessen() {
      if (geschlossen) return;
      geschlossen = true;
      const i = offen.indexOf(griff);
      if (i >= 0) offen.splice(i, 1);
      el.classList.remove('zeigen');
      setTimeout(() => el.remove(), 200);
      if (o.beiFertig) o.beiFertig(z.text);
    }

    /* Tasten: jeder Finger für sich. Eine Taste zählt beim Loslassen auf
       derselben Taste. "⌫" gedrückt halten löscht wiederholt. */
    const finger = new Map();   // pointerId → { taste, el, wiederholt, uhr }
    el.addEventListener('pointerdown', e => {
      e.stopPropagation();                 // die App darunter soll nichts davon merken
      const k = e.target.closest && e.target.closest('.su-taste');
      if (!k) return;
      const f = { taste: k.dataset.t, el: k, wiederholt: false, uhr: null };
      k.classList.add('gedrueckt');
      if (f.taste === 'loeschen') {
        f.uhr = setTimeout(function nochmal() {
          f.wiederholt = true;
          druecken('loeschen');
          f.uhr = setTimeout(nochmal, 70);
        }, 450);
      }
      finger.set(e.pointerId, f);
    });
    const loslassen = (e, abbrechen) => {
      const f = finger.get(e.pointerId);
      if (!f) return;
      finger.delete(e.pointerId);
      clearTimeout(f.uhr);
      f.el.classList.remove('gedrueckt');
      if (abbrechen || f.wiederholt) return;
      const unter = document.elementFromPoint(e.clientX, e.clientY);
      const k = unter && unter.closest && unter.closest('.su-taste');
      if (k && el.contains(k) && k.dataset.t === f.taste) druecken(f.taste);
    };
    el.addEventListener('pointerup', e => loslassen(e, false));
    el.addEventListener('pointercancel', e => loslassen(e, true));

    // Platz und Drehung: vor der Person an ihrer Tischkante
    zeichnen();
    platzieren(el, o.wo);
    offen.push(griff);
    requestAnimationFrame(() => el.classList.add('zeigen'));
    return griff;
  }

  /* Die Tastatur an die Tischkante legen, an der die Person sitzt, und
     entlang der Kante dorthin schieben, wo das Feld ist. */
  function platzieren(el, wo) {
    const W = window.innerWidth, H = window.innerHeight, v = SUITE.vmin();
    wo = wo || {};
    let x, y, w;
    const breite = el.offsetWidth, hoehe = el.offsetHeight, rand = 1.5 * v;
    if (wo.sitz && SUITE.Sitze.gibtEs(wo.sitz)) {
      // Fester Platz: an langen Seiten zur Tischmitte hin rücken (nicht in die
      // Ecke). So stoßen auch sechs gleichzeitig offene Tastaturen nicht zusammen.
      const s = SUITE.Sitze.sitz(wo.sitz);
      w = s.winkel; y = H / 2;
      x = s.teil === 'links' ? W / 2 - breite / 2 - 0.5 * v : s.teil === 'rechts' ? W / 2 + breite / 2 + 0.5 * v : W / 2;
    } else if (typeof wo.x === 'number') {
      x = wo.x; y = wo.y;
      w = typeof wo.winkel === 'number' ? wo.winkel : SUITE.Gesten.kantenWinkel(x, y, W, H);
    } else { x = W / 2; y = H; w = 0; }
    w = SUITE.Gesten.einrasten(w);
    const zwischen = (a, min, max) => Math.min(Math.max(a, min), max);
    let mx, my;
    if (w === 0)        { mx = zwischen(x, breite / 2 + rand, W - breite / 2 - rand); my = H - hoehe / 2 - rand; }
    else if (w === 180) { mx = zwischen(x, breite / 2 + rand, W - breite / 2 - rand); my = hoehe / 2 + rand; }
    else if (w === 90)  { mx = hoehe / 2 + rand; my = zwischen(y, breite / 2 + rand, H - breite / 2 - rand); }
    else                { mx = W - hoehe / 2 - rand; my = zwischen(y, breite / 2 + rand, H - breite / 2 - rand); }
    el.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%) rotate(${w}deg)`;
    el.dataset.winkel = w;
  }

  // Echte Tastatur → zuletzt geöffnete Bildschirmtastatur
  // (die Abfrage auf "document" erlaubt, die Logik auch in Node zu testen)
  if (typeof document !== 'undefined') document.addEventListener('keydown', e => {
    if (!offen.length) return;
    const ziel = e.target;
    if (ziel && (ziel.tagName === 'INPUT' || ziel.tagName === 'TEXTAREA')) return;   // z. B. Admin-Bereich
    const t = echteTaste(e);
    if (!t) return;
    e.preventDefault();
    offen[offen.length - 1].druecken(t);
  });

  /* ============================ Feld ============================ */

  function feld(el, opt) {
    const o = Object.assign({ wert: '', platzhalter: '', max: 20, art: 'text', titel: '', wo: null,
      beiAenderung: null, beiFertig: null }, opt || {});
    let wert = String(o.wert || '');
    let tastatur = null;
    el.classList.add('su-feld');

    function zeichnen() {
      el.textContent = wert || o.platzhalter;
      el.classList.toggle('leer', !wert);
    }
    function oeffnenHier() {
      if (tastatur) return;
      const r = el.getBoundingClientRect();
      const wo = o.wo || { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      el.classList.add('aktiv');
      tastatur = oeffnen({
        text: wert, max: o.max, art: o.art, titel: o.titel || o.platzhalter, wo,
        beiAenderung: t => { wert = t; zeichnen(); if (o.beiAenderung) o.beiAenderung(t); },
        beiFertig: t => { tastatur = null; el.classList.remove('aktiv'); wert = t; zeichnen(); if (o.beiFertig) o.beiFertig(t); }
      });
    }
    const tipp = SUITE.Touch.tippen(el, { auswahl: '.su-feld', ausloesen: oeffnenHier });
    zeichnen();
    return {
      get wert() { return wert; },
      set wert(t) { wert = String(t || ''); zeichnen(); },
      set platzhalter(t) { o.platzhalter = String(t || ''); zeichnen(); },
      oeffnen: oeffnenHier,
      schliessen() { if (tastatur) tastatur.schliessen(); },
      abmelden() { tipp.abmelden(); if (tastatur) tastatur.schliessen(); }
    };
  }

  SUITE.Tastatur = {
    max: 1,
    // Logik
    neuerZustand, belegung, anwenden, beschriftung, echteTaste,
    // Anzeige
    oeffnen, feld,
    get offen() { return offen.length; },
    alleSchliessen() { offen.slice().forEach(t => t.schliessen()); }
  };
})();
