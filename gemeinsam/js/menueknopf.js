/* =====================================================================
   menueknopf.js – Menüknopf und Rundmenü für alle Seiten der Suite
   ---------------------------------------------------------------------
   So funktioniert er (wie mit dem Nutzer abgestimmt):
   - Zwei kleine runde Knöpfe: unten links und oben rechts.
   - Den Knopf mit dem Finger ZUR MITTE ZIEHEN. Dort erscheint ein
     gestrichelter Zielkreis. Loslassen im Kreis öffnet das Rundmenü.
     (Absichtlich Ziehen statt Antippen: so öffnet niemand das Menü aus
     Versehen beim Spielen.)
   - Das Rundmenü ist zu der Seite gedreht, von der der Knopf kam.
   - Punkte: Ton an/aus, Leiser, Lauter, Hilfe – in Apps zusätzlich
     "Schließen" (zurück zur Startoberfläche).
   - Antippen der Mitte oder neben das Menü schließt es wieder.

   Einbinden in eine Seite (nach einstellungen.js und basis.js):
     <link rel="stylesheet" href=".../gemeinsam/css/menueknopf.css">
     <script src=".../gemeinsam/js/menueknopf.js"></script>
   und dann:
     SUITE.Menueknopf.einrichten({
       modul: 'monopoly',          // ID aus modul.js (für Hilfe-Titel und Version)
       schliessen: true,           // Punkt "Schließen" anzeigen?
       nachfrage: true,            // vor dem Schließen einmal "Sicher?" fragen
       beimSchliessen: () => {},   // z. B. Spielstand speichern
       abstand: 6,                 // Abstand der Knöpfe von der Kante (vmin), falls
                                   // die App dort selbst einen Knopf hat
     });

   Touch: eigene Auswertung mit Pointer Events (pointerdown/-move/-up),
   nicht "click" – damit andere Finger auf dem Tisch weiterspielen können,
   während jemand das Menü bedient.
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE;

  // Kleine Bilder (SVG) für Knopf und Menüpunkte – selbst gezeichnet
  const SYMBOL_KNOPF = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#163650"/>' +
    '<g fill="#9be15d"><circle cx="50" cy="26" r="7"/><circle cx="74" cy="50" r="7"/>' +
    '<circle cx="50" cy="74" r="7"/><circle cx="26" cy="50" r="7"/></g></svg>';
  const LAUTSPRECHER = '<path d="M4 9h4l5-4v14l-5-4H4z" fill="#163650"/>';
  const SYMBOLE = {
    ton: '<svg viewBox="0 0 24 24">' + LAUTSPRECHER + '<path d="M16 8a5 5 0 0 1 0 8" stroke="#163650" stroke-width="2" fill="none"/></svg>',
    tonAus: '<svg viewBox="0 0 24 24">' + LAUTSPRECHER + '<path d="M16 9l5 6M21 9l-5 6" stroke="#163650" stroke-width="2"/></svg>',
    leiser: '<svg viewBox="0 0 24 24">' + LAUTSPRECHER + '<path d="M16 12h5" stroke="#163650" stroke-width="2"/></svg>',
    lauter: '<svg viewBox="0 0 24 24">' + LAUTSPRECHER + '<path d="M16 12h5M18.5 9.5v5" stroke="#163650" stroke-width="2"/></svg>',
    hilfe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="#163650" stroke-width="2" fill="none"/>' +
      '<path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7" stroke="#163650" stroke-width="2" fill="none"/>' +
      '<circle cx="12" cy="17" r="1.2" fill="#163650"/></svg>',
    schliessen: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#163650" stroke-width="2.4"/></svg>'
  };

  // Die zwei Knöpfe: wo sie sitzen und wie das Menü gedreht wird
  // (h = Abstand von der oberen bzw. unteren Kante in vmin, Standard 6;
  //  eine App kann ihn mit der Option "abstand" ändern, wenn dort schon etwas liegt)
  const SEITEN = {
    untenlinks: { drehung: 0, ort: h => [6 * SUITE.vmin(), window.innerHeight - h * SUITE.vmin()] },
    obenrechts: { drehung: 180, ort: h => [window.innerWidth - 6 * SUITE.vmin(), h * SUITE.vmin()] }
  };

  let opt = null;          // Optionen aus einrichten()
  let ziel, ebene, rund;   // HTML-Elemente
  let offeneSeite = null;  // von welcher Seite das Menü geöffnet wurde
  let ansicht = 'menue';   // 'menue' oder 'hilfe'
  let sicherFragen = false;  // zeigt "Schließen" gerade "Sicher?"
  let zuTimer = 0;         // schließt das Menü nach einer Weile von selbst
  const finger = new Map();  // pointerId → was dieser Finger gerade tut

  function einrichten(optionen) {
    opt = Object.assign({ modul: null, schliessen: false, nachfrage: false, beimSchliessen: null, abstand: 6 }, optionen);

    ziel = neu('div', 'sm-ziel');
    ebene = neu('div', 'sm-ebene');
    rund = neu('div', 'sm-rund');
    ebene.appendChild(rund);
    Object.keys(SEITEN).forEach(seite => {
      const k = neu('div', 'sm-knopf zurueck');
      k.dataset.seite = seite;
      k.innerHTML = SYMBOL_KNOPF;
      k.style.transform = 'rotate(' + SEITEN[seite].drehung + 'deg)';
      knopfZurueck(k);
      k.addEventListener('pointerdown', e => knopfAnfassen(e, k));
    });
    ebene.addEventListener('pointerdown', ebeneAnfassen);
    document.addEventListener('pointermove', bewegen);
    document.addEventListener('pointerup', e => loslassen(e, false));
    document.addEventListener('pointercancel', e => loslassen(e, true));
    window.addEventListener('resize', () => document.querySelectorAll('.sm-knopf').forEach(knopfZurueck));

    // In einer App, die von der Startoberfläche kam: Nach langer Ruhe
    // (Admin-Einstellung) automatisch zurück zur Startoberfläche.
    if (opt.schliessen && SUITE.vonStart) {
      SUITE.ruhe(SUITE.einstellungen.ruhe.appMinuten, schliessenJetzt);
    }
  }

  function neu(tag, klasse) {
    const el = document.createElement(tag);
    el.className = klasse;
    document.body.appendChild(el);
    return el;
  }

  function knopfZurueck(k) {
    const [x, y] = SEITEN[k.dataset.seite].ort(opt.abstand);
    k.style.left = x + 'px';
    k.style.top = y + 'px';
  }

  const imZiel = (x, y) => Math.hypot(x - window.innerWidth / 2, y - window.innerHeight / 2) < 17 * SUITE.vmin();

  /* ----------------------- Knopf ziehen ----------------------- */
  function knopfAnfassen(e, k) {
    e.preventDefault();
    e.stopPropagation();                 // die App soll diesen Finger nicht sehen
    if ([...finger.values()].some(f => f.knopf === k)) return;   // hält schon jemand
    // t0 = Zeitpunkt der Berührung laut Browser (e.timeStamp). Nicht "jetzt" messen:
    // Ist die App gerade stark beschäftigt (z. B. 3D-Grafik), kommt das Ereignis
    // verspätet an – ein kurzer Tipp sähe sonst wie langes Drücken aus.
    finger.set(e.pointerId, { art: 'knopf', knopf: k, sx: e.clientX, sy: e.clientY, t0: e.timeStamp });
    k.classList.remove('zurueck');
    ziel.classList.add('sichtbar');
  }

  function bewegen(e) {
    const f = finger.get(e.pointerId);
    if (!f || f.art !== 'knopf') return;
    f.knopf.style.left = e.clientX + 'px';
    f.knopf.style.top = e.clientY + 'px';
    ziel.classList.toggle('treffer', imZiel(e.clientX, e.clientY));
  }

  function loslassen(e, abbruch) {
    const f = finger.get(e.pointerId);
    if (!f) return;
    finger.delete(e.pointerId);
    // Getippt = kaum bewegt. Beim Knopf zusätzlich kurz (< 0,5 s); im offenen
    // Menü zählt auch langsames Antippen – dort gibt es nichts zu verwechseln.
    const kaumBewegt = !abbruch && Math.hypot(e.clientX - f.sx, e.clientY - f.sy) < 2.5 * SUITE.vmin();
    const getippt = kaumBewegt && (f.art !== 'knopf' || e.timeStamp - f.t0 < 500);

    if (f.art === 'knopf') {
      if (![...finger.values()].some(x => x.art === 'knopf')) ziel.classList.remove('sichtbar', 'treffer');
      f.knopf.classList.add('zurueck');
      knopfZurueck(f.knopf);
      if (!abbruch && imZiel(e.clientX, e.clientY)) oeffnen(f.knopf.dataset.seite);
      else if (getippt) {
        // Nur angetippt: kurz zeigen, wohin man ziehen muss
        f.knopf.classList.remove('anstupsen');
        void f.knopf.offsetWidth;          // Animation neu starten
        f.knopf.classList.add('anstupsen');
        ziel.classList.add('sichtbar');
        setTimeout(() => { if (!finger.size) ziel.classList.remove('sichtbar'); }, 900);
      }
      return;
    }

    // Finger im offenen Menü
    if (f.el) f.el.classList.remove('gedrueckt');
    if (!getippt) return;
    const unter = document.elementFromPoint(e.clientX, e.clientY);
    const el = unter && unter.closest('[data-p]');
    if (f.el && el === f.el) punktGewaehlt(f.el.dataset.p);
    else if (!f.el && !el && !f.aufKarte) zu();   // neben das Menü getippt
  }

  /* ----------------------- Rundmenü ----------------------- */
  function oeffnen(seite) {
    offeneSeite = seite;
    ansicht = 'menue';
    sicherFragen = false;
    zeichnen();
    ebene.classList.add('offen');
    zeitNeu();
  }

  function zu() {
    ebene.classList.remove('offen');
    offeneSeite = null;
    clearTimeout(zuTimer);
  }

  // Nach 30 Sekunden ohne Auswahl schließt sich das Menü von selbst
  function zeitNeu() {
    clearTimeout(zuTimer);
    zuTimer = setTimeout(zu, 30000);
  }

  function ebeneAnfassen(e) {
    e.stopPropagation();
    const el = e.target.closest('[data-p]');
    // aufKarte: Finger liegt auf der Hilfe-Karte (aber nicht auf "OK") → nichts tun
    const aufKarte = !!e.target.closest('.sm-hilfe');
    finger.set(e.pointerId, { art: 'menue', el, aufKarte, sx: e.clientX, sy: e.clientY, t0: e.timeStamp });
    if (el) el.classList.add('gedrueckt');
    zeitNeu();
  }

  function modulInfo() {
    return opt.modul && SUITE.module[opt.modul] ? SUITE.module[opt.modul] : null;
  }

  function zeichnen() {
    const esc = SUITE.esc;
    rund.style.transform = 'rotate(' + SEITEN[offeneSeite].drehung + 'deg)';

    if (ansicht === 'hilfe') {
      const m = modulInfo();
      const titel = m ? m.name : 'Hilfe';
      const text = (m && m.hilfe) || 'Tippe auf etwas, um es zu öffnen.';
      rund.innerHTML = `<div class="sm-hilfe"><h2>${esc(titel)}</h2><div>${esc(text)}</div>
        <div class="sm-hilfe-allgemein">Menü: einen der runden Knöpfe in den Ecken zur Mitte ziehen.</div>
        ${m ? `<div class="sm-version">Version ${esc(m.version)} · ${esc(m.datum || '')}</div>` : ''}
        <div class="sm-ok" data-p="hilfeZu">OK</div></div>`;
      return;
    }

    const ton = SUITE.Ton;
    const punkte = [
      ['ton', ton.an ? 'Ton an' : 'Ton aus', ton.an ? SYMBOLE.ton : SYMBOLE.tonAus],
      ['leiser', 'Leiser', SYMBOLE.leiser],
      ['lauter', 'Lauter', SYMBOLE.lauter],
      ['hilfe', 'Hilfe', SYMBOLE.hilfe]
    ];
    if (opt.schliessen) punkte.push(['schliessen', sicherFragen ? 'Sicher?' : 'Schließen', SYMBOLE.schliessen]);

    const r = 17 * SUITE.vmin();
    const mitte = ton.an ? `Lautstärke<br>${ton.lautstaerke} %` : 'Ton<br>aus';
    rund.innerHTML = `<div class="sm-mitte" data-p="zu">${mitte}<small>Antippen: zurück</small></div>` +
      punkte.map(([p, text, symbol], k) => {
        // Punkte gleichmäßig im Kreis verteilen, der erste oben
        const winkel = (-90 + k * 360 / punkte.length) * Math.PI / 180;
        let klasse = 'sm-punkt';
        if (p === 'ton' && !ton.an) klasse += ' aus';
        if (p === 'schliessen' && sicherFragen) klasse += ' warnung';
        return `<div class="${klasse}" data-p="${p}" style="left:${Math.cos(winkel) * r}px;top:${Math.sin(winkel) * r}px">` +
          `${symbol}<span>${esc(text)}</span></div>`;
      }).join('');
  }

  function punktGewaehlt(p) {
    const ton = SUITE.Ton;
    if (p === 'zu') { zu(); return; }
    if (p === 'ton') ton.umschalten();
    else if (p === 'leiser') ton.leiser();
    else if (p === 'lauter') ton.lauter();
    else if (p === 'hilfe') ansicht = 'hilfe';
    else if (p === 'hilfeZu') ansicht = 'menue';
    else if (p === 'schliessen') {
      if (opt.nachfrage && !sicherFragen) { sicherFragen = true; }
      else { schliessenJetzt(); return; }
    }
    if (p !== 'schliessen') sicherFragen = false;
    zeichnen();
  }

  function schliessenJetzt() {
    zu();
    try { if (opt.beimSchliessen) opt.beimSchliessen(); }
    catch (e) { SUITE.fehlerMerken('beimSchliessen: ' + e.message); }
    SUITE.zurueckZurStart();
  }

  SUITE.Menueknopf = {
    einrichten,
    // Für Tests und für die Startoberfläche: Menü direkt öffnen/schließen
    oeffnen, zu,
    get offen() { return offeneSeite !== null; }
  };
})();
