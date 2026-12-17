/* =====================================================================
   main.js – Steuerung der Startoberfläche
   ---------------------------------------------------------------------
   Ablauf:
   1. Die modul.js aller Module laden (Liste in konfiguration.js).
      Jede meldet Name, Version, Symbol, wie sie sich öffnet …
   2. Aus der Konfiguration die Bälle bauen (ausgeblendete weglassen).
   3. Hauptschleife: jedes Bild die Physik weiterrechnen.
   4. Berührungen auswerten: Ball, Fenster, Kachel …
   5. Menüknopf einrichten, Ruhezustand überwachen, Admin-Taste.

   Touch: eigene Auswertung mit Pointer Events (nicht "click"). Jeder
   Finger wird einzeln verfolgt (Map "finger"), damit mehrere Personen
   gleichzeitig verschiedene Dinge tun können.
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE;
  const Start = SUITE.Start;
  const K = SUITE.START_KONFIGURATION;

  /* ======================= 1. Module laden ======================= */
  /* Ein Skript nachladen. Klassische <script>-Elemente funktionieren auch
     über file:// (anders als fetch() oder ES-Module). */
  function skriptLaden(adresse) {
    return new Promise(fertig => {
      const s = document.createElement('script');
      s.src = adresse;
      s.onload = () => fertig(true);
      s.onerror = () => { SUITE.fehlerMerken('Nicht gefunden: ' + adresse); fertig(false); };
      document.head.appendChild(s);
    });
  }
  function stilLaden(adresse) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = adresse;
    document.head.appendChild(l);
  }

  async function moduleLaden() {
    for (const ordner of K.module) {
      // Nacheinander laden: modulAnmelden() erkennt den Ordner am gerade
      // laufenden Skript (document.currentScript)
      await skriptLaden(SUITE.wurzel + ordner + '/modul.js');
    }
    // Kleine Apps, die im Fenster laufen, bringen eigenen Code und eigenes Aussehen mit
    for (const m of Object.values(SUITE.module)) {
      if (m.oeffnen !== 'fenster') continue;
      if (m.fensterStil) stilLaden(m.ordner + m.fensterStil);
      if (m.fensterSkript) await skriptLaden(m.ordner + m.fensterSkript);
    }
  }

  /* ======================= 2. Balldaten aufbereiten =======================
     Aus der Konfiguration wird eine einheitliche Liste:
       { id, name, farbe, symbol, art: 'ordner'|'app'|'platzhalter',
         inhalt: [Module] (Ordner), modul (App), text (Platzhalter) } */
  function balldaten() {
    const versteckt = SUITE.einstellungen.baelle.versteckt;
    const liste = [];
    for (const b of K.baelle) {
      if (versteckt.includes(b.id)) continue;
      if (b.ordner) {
        const inhalt = b.ordner.map(id => SUITE.module[id]).filter(Boolean);
        liste.push({ id: b.id, name: b.name, farbe: b.farbe, symbol: b.symbol, art: 'ordner', inhalt });
      } else if (b.app) {
        const m = SUITE.module[b.app];
        if (!m) continue;                         // Modul fehlt → Ball weglassen (Fehler steht in der Diagnose)
        liste.push({ id: b.id, name: m.name, farbe: m.farbe || '#555', symbol: m.symbol || '', art: 'app', modul: m });
      } else {
        liste.push({ id: b.id, name: b.name, farbe: b.farbe, symbol: b.symbol, art: 'platzhalter', text: b.platzhalter });
      }
    }
    return liste;
  }

  function baelleAufbauen() {
    const e = SUITE.einstellungen.baelle;
    Start.Baelle.einstellen(e.groesse, e.tempo);
    Start.Baelle.aufbauen(balldaten());
  }

  /* ======================= Kurze Meldungen =======================
     Erscheinen nahe (x, y) und sind zur nächsten Tischkante gedreht,
     damit die Person, die etwas angetippt hat, sie lesen kann. */
  function meldung(text, x, y) {
    if (x === undefined) { x = window.innerWidth / 2; y = window.innerHeight * 0.85; }
    const el = document.createElement('div');
    el.className = 'meldung';
    el.textContent = text;
    document.getElementById('ebene-meldungen').appendChild(el);
    const w = SUITE.Gesten.kantenWinkel(x, y, window.innerWidth, window.innerHeight);
    // 12 vmin von der Kante weg zur Bildschirmmitte hin, damit sie nicht am Rand klebt
    const px = Math.min(Math.max(x, 32 * SUITE.vmin()), window.innerWidth - 32 * SUITE.vmin());
    const py = Math.min(Math.max(y, 12 * SUITE.vmin()), window.innerHeight - 12 * SUITE.vmin());
    el.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%) rotate(${w}deg)`;
    requestAnimationFrame(() => el.classList.add('zeigen'));
    setTimeout(() => { el.classList.remove('zeigen'); setTimeout(() => el.remove(), 300); }, 2600);
  }
  Start.meldung = meldung;

  /* ======================= Öffnen ======================= */
  function ballGetippt(b) {
    const d = b.daten;
    if (d.art === 'app' && d.modul.oeffnen === 'vollbild') appStarten(d.modul, b.x, b.y);
    else Start.Fenster.oeffnen(d, b.x, b.y);
  }

  function appStarten(modul, x, y) {
    if (modul.oeffnen === 'fenster') {
      Start.Fenster.oeffnen({ id: modul.id, name: modul.name, farbe: modul.farbe, art: 'app', modul }, x, y);
      return;
    }
    meldung(modul.name + ' startet …', x, y);
    SUITE.appStarten(modul);
  }

  /* ======================= 4. Touch-Auswertung ======================= */
  const finger = new Map();   // pointerId → { art, x, y, sx, sy, t0, … }
  const TIPP_WEG = () => 2.5 * SUITE.vmin();   // weiter bewegt = kein Tippen mehr
  const TIPP_ZEIT = 450;                       // länger gehalten = kein Tippen mehr (ms)

  // Alle Finger, die gerade ein bestimmtes Fenster bewegen
  const fingerAuf = fen => [...finger.values()].filter(f => f.fen === fen && (f.art === 'fenster' || f.art === 'griff'));

  function anfassen(e) {
    if (Start.Admin.offen) return;              // Admin-Bereich bedient man mit der Maus
    const t = e.target;
    const p = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, sx: e.clientX, sy: e.clientY, t0: e.timeStamp };

    // a) Fenster: Knopf/Kachel antippen, Ecke ziehen oder Fenster bewegen
    const fen = t.closest('.fenster');
    if (fen) {
      Start.Fenster.nachVorne(fen);
      const tu = t.closest('[data-tu]');
      if (tu && tu.dataset.tu !== 'griff') {
        finger.set(e.pointerId, Object.assign(p, { art: 'tippen', el: tu, fen }));
        tu.classList.add('gedrueckt');
        return;
      }
      if (fen._lage.max) return;                 // maximierte Fenster stehen fest
      finger.set(e.pointerId, Object.assign(p, { art: tu ? 'griff' : 'fenster', fen }));
      Start.Fenster.gesteStart(fen, fingerAuf(fen));
      return;
    }

    // b) Ball: festhalten (Gummiband), loslassen = anschießen, kurz tippen = öffnen
    const ballEl = t.closest('.ball');
    if (ballEl) {
      const b = Start.Baelle.finden(ballEl);
      if (!b || b.gehalten) return;              // hält schon ein anderer Finger
      b.gehalten = true;
      b.zx = b.x; b.zy = b.y;
      ballEl.classList.add('gedrueckt');
      finger.set(e.pointerId, Object.assign(p, { art: 'ball', b }));
    }
  }

  function bewegen(e) {
    const f = finger.get(e.pointerId);
    if (!f) return;
    f.lx = f.x; f.ly = f.y;                      // vorige Position merken
    f.x = e.clientX; f.y = e.clientY;

    if (f.art === 'ball') {
      f.b.zx = f.x; f.b.zy = f.y;                // Ziel des Gummibands = Finger
    } else if (f.art === 'tippen') {
      // Finger lag auf einer Kachel oder einem Knopf, bewegt sich aber → wird
      // zur Fenster-Geste. So lässt sich ein Fenster überall anfassen.
      if (!f.fen._lage.max && Math.hypot(f.x - f.sx, f.y - f.sy) > TIPP_WEG()) {
        f.el.classList.remove('gedrueckt');
        f.art = 'fenster';
        Start.Fenster.gesteStart(f.fen, fingerAuf(f.fen));
      }
    } else if (f.art === 'fenster' || f.art === 'griff') {
      Start.Fenster.gesteBewegen(f.fen, fingerAuf(f.fen), f);
    }
  }

  function loslassen(e, abbruch) {
    const f = finger.get(e.pointerId);
    if (!f) return;
    finger.delete(e.pointerId);
    const weg = Math.hypot(e.clientX - f.sx, e.clientY - f.sy);
    // Dauer aus den Zeitstempeln der Ereignisse (wann der Finger wirklich
    // aufsetzte und abhob) – unabhängig davon, wie beschäftigt die Seite war
    const getippt = !abbruch && weg < TIPP_WEG() && e.timeStamp - f.t0 < TIPP_ZEIT;

    if (f.art === 'ball') {
      const b = f.b;
      b.gehalten = false;
      b.el.classList.remove('gedrueckt');
      if (getippt) { b.vx = 0; b.vy = 0; ballGetippt(b); return; }
      // Der Ball fliegt mit dem Schwung weiter, den ihm das Gummiband gab
      SUITE.Physik.schussBegrenzen(b, SUITE.vmin());
    } else if (f.art === 'tippen') {
      f.el.classList.remove('gedrueckt');
      const unter = document.elementFromPoint(e.clientX, e.clientY);
      if (!getippt || !unter || f.el !== unter.closest('[data-tu]')) return;
      const tu = f.el.dataset.tu;
      if (tu === 'zu') Start.Fenster.schliessen(f.fen);
      else if (tu === 'max') Start.Fenster.maxUmschalten(f.fen, f.el);
      else if (tu === 'app') {
        const m = SUITE.module[f.el.dataset.app];
        if (m) appStarten(m, e.clientX, e.clientY);
      } else if (tu === 'knopf' && f.fen._app && f.fen._app.tippen) {
        try { f.fen._app.tippen(f.el.dataset.knopf, f.el); }
        catch (err) { SUITE.fehlerMerken(f.fen.dataset.id + ': ' + err.message); }
      }
    } else if (f.fen && f.fen.isConnected) {
      // Ein Finger hebt ab: die übrigen Finger werden der neue Ausgangspunkt
      Start.Fenster.gesteStart(f.fen, fingerAuf(f.fen));
    }
  }

  /* ======================= 3. Hauptschleife ======================= */
  let letzte = performance.now();
  let bilder = 0, zaehlStart = letzte;
  Start.bilderProSekunde = 0;

  function schleife(jetzt) {
    // dt = vergangene Zeit in Sekunden, höchstens 0,05 (sonst springen die
    // Bälle nach einer Pause, z. B. wenn der Browser kurz hing)
    const dt = Math.min(0.05, (jetzt - letzte) / 1000);
    letzte = jetzt;
    Start.Baelle.schritt(dt);
    bilder++;
    if (jetzt - zaehlStart >= 1000) {
      Start.bilderProSekunde = bilder;
      bilder = 0;
      zaehlStart = jetzt;
    }
    requestAnimationFrame(schleife);
  }

  /* ======================= 5. Start ======================= */
  async function starten() {
    await moduleLaden();
    baelleAufbauen();

    document.addEventListener('pointerdown', anfassen);
    document.addEventListener('pointermove', bewegen);
    document.addEventListener('pointerup', e => loslassen(e, false));
    document.addEventListener('pointercancel', e => loslassen(e, true));

    SUITE.Menueknopf.einrichten({ modul: 'start', schliessen: false });

    // Ruhezustand: Nach X Minuten ohne Berührung alle Fenster schließen
    SUITE.ruhe(SUITE.einstellungen.ruhe.startMinuten, () => {
      Start.Fenster.alleSchliessen();
      SUITE.Menueknopf.zu();
    });

    requestAnimationFrame(schleife);
    document.body.dataset.bereit = '1';      // für die Browsertests: alles geladen
  }

  // Für den Admin-Bereich: nach dem Speichern alles neu aufbauen
  Start.neuAufbauen = baelleAufbauen;
  Start.appStarten = appStarten;

  starten();
})();
