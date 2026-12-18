/* =====================================================================
   admin.js – Admin-Bereich der Startoberfläche
   ---------------------------------------------------------------------
   Zugang: Tastatur Strg+Umschalt+A, dann PIN (Standard 1234 – bitte
   unter "Sicherheit" ändern). Esc schließt. Nach 5 Minuten ohne Eingabe
   meldet sich der Admin-Bereich selbst ab.

   Bewusst anders als der Rest der Suite:
   - nicht gedreht, normale Pixelgrößen: Der Admin sitzt mit Maus und
     Tastatur an EINER Seite des Tisches;
   - Bedienung mit "click" und echten Eingabefeldern: Hier bedient nur
     eine Person mit Maus, Mehrfinger-Touch ist nicht nötig.

   Änderungen landen zuerst in einem ENTWURF (Kopie der Einstellungen).
   Ballgröße und Tempo sieht man sofort im Hintergrund. Erst "Speichern"
   prüft alles (einstellungen.js) und schreibt es in den Browser-Speicher.
   "Verwerfen" holt den gespeicherten Stand zurück.

   Hinweis: Die PIN ist kein echter Schutz (siehe einstellungen.js) – sie
   hält nur Neugierige ab, die zufällig eine Tastatur anstecken.
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE;
  const Start = SUITE.Start;
  const E = SUITE.Einstellungen;
  const esc = SUITE.esc;

  const REITER = ['Versionen', 'Bälle', 'Ruhezustand', 'Ton', 'Verhalten', 'Spielstände', 'Diagnose', 'Sicherheit'];
  const ABMELDEN_NACH_MS = 5 * 60 * 1000;

  let offen = false;
  let reiter = 'Versionen';
  let entwurf = null;            // bearbeitete Kopie der Einstellungen
  let abmeldeTimer = 0, diagnoseTimer = 0;
  let fehlversuche = 0, gesperrtBis = 0;
  let nachfrage = null;          // Knopf, der gerade "nochmal klicken" verlangt

  const wurzel = () => document.getElementById('admin');
  const kopie = obj => JSON.parse(JSON.stringify(obj));
  const geaendert = () => entwurf && JSON.stringify(entwurf) !== JSON.stringify(SUITE.einstellungen);

  /* ----------------------- Öffnen, PIN, Schließen ----------------------- */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyA') { e.preventDefault(); if (!offen) pinZeigen(); }
    else if (e.key === 'Escape' && offen) schliessen(true);
  });

  function pinZeigen() {
    offen = true;
    SUITE.Menueknopf.zu();
    wurzel().innerHTML = `<div class="pin">
      <h3 style="margin:0">Admin-Bereich</h3>
      <div class="klein">PIN eingeben</div>
      <input id="admin-pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off">
      <div id="admin-pin-fehler" class="fehlertext"></div>
      <button class="knopf" id="admin-pin-ab">Abbrechen</button>
      <button class="knopf primaer" id="admin-pin-ok">Anmelden</button></div>`;
    wurzel().classList.add('offen');
    const feld = document.getElementById('admin-pin');
    feld.focus();
    const pruefen = () => {
      const fehler = document.getElementById('admin-pin-fehler');
      if (Date.now() < gesperrtBis) { fehler.textContent = 'Zu viele Versuche – bitte kurz warten.'; return; }
      if (E.pinPruefsumme(feld.value) === SUITE.einstellungen.pin) { fehlversuche = 0; anmelden(); return; }
      fehlversuche++;
      if (fehlversuche >= 5) { gesperrtBis = Date.now() + 60000; fehlversuche = 0; }
      fehler.textContent = 'Falsche PIN';
      feld.value = '';
      feld.focus();
    };
    document.getElementById('admin-pin-ok').onclick = pruefen;
    document.getElementById('admin-pin-ab').onclick = () => schliessen(true);
    feld.addEventListener('keydown', e => { if (e.key === 'Enter') pruefen(); });
  }

  function anmelden() {
    entwurf = kopie(SUITE.einstellungen);
    reiter = 'Versionen';
    zeichnen();
    // Jede Eingabe im Admin-Bereich verlängert die Anmeldung
    ['pointerdown', 'keydown', 'input', 'wheel'].forEach(a => wurzel().addEventListener(a, aktiv, true));
    aktiv();
  }

  function aktiv() {
    clearTimeout(abmeldeTimer);
    abmeldeTimer = setTimeout(() => schliessen(true), ABMELDEN_NACH_MS);
  }

  // verwerfen = true: ungespeicherte Änderungen zurücknehmen
  function schliessen(verwerfen) {
    if (verwerfen && entwurf) vorschauAnwenden(SUITE.einstellungen);
    clearTimeout(abmeldeTimer);
    clearInterval(diagnoseTimer);
    ['pointerdown', 'keydown', 'input', 'wheel'].forEach(a => wurzel().removeEventListener(a, aktiv, true));
    entwurf = null;
    offen = false;
    wurzel().classList.remove('offen');
    wurzel().innerHTML = '';
  }

  // Ballgröße und Tempo sofort im Hintergrund zeigen
  function vorschauAnwenden(e) {
    Start.Baelle.einstellen(e.baelle.groesse, e.baelle.tempo);
  }

  /* ----------------------- Seite aufbauen ----------------------- */
  function zeichnen() {
    clearInterval(diagnoseTimer);
    nachfrage = null;
    wurzel().innerHTML = `<div class="seite">
      <div class="kopfzeile"><b>SueperSuite · Admin-Bereich</b>
        <span class="klein" style="color:#cbd5e0">Abmeldung nach 5 Minuten ohne Eingabe · Esc schließt</span></div>
      <div class="koerper">
        <div class="reiter">${REITER.map(r => `<button data-reiter="${esc(r)}" class="${r === reiter ? 'aktiv' : ''}">${esc(r)}</button>`).join('')}</div>
        <div class="bereich" id="admin-bereich"></div>
      </div>
      <div class="fusszeile"><span class="status" id="admin-status"></span>
        <button class="knopf" id="admin-verwerfen">Verwerfen</button>
        <button class="knopf" id="admin-zu">Schließen</button>
        <button class="knopf primaer" id="admin-speichern">Speichern</button></div></div>`;
    wurzel().querySelectorAll('[data-reiter]').forEach(k => { k.onclick = () => { reiter = k.dataset.reiter; zeichnen(); }; });
    document.getElementById('admin-speichern').onclick = speichern;
    document.getElementById('admin-verwerfen').onclick = () => {
      entwurf = kopie(SUITE.einstellungen);
      vorschauAnwenden(entwurf);
      zeichnen();
      status('Änderungen verworfen.');
    };
    document.getElementById('admin-zu').onclick = e => {
      if (geaendert() && !nochmal(e.target, 'Nicht gespeichert! Nochmal klicken zum Verwerfen')) return;
      schliessen(true);
    };
    INHALT[reiter](document.getElementById('admin-bereich'));
    statusAenderungen();
  }

  function status(text, gut) {
    const s = document.getElementById('admin-status');
    if (s) { s.textContent = text; s.className = 'status' + (gut ? ' gut' : ''); }
  }
  function statusAenderungen() { if (geaendert()) status('Ungespeicherte Änderungen'); }

  /* Gefährliche Knöpfe (Löschen, ungespeichert schließen) wollen einen
     zweiten Klick. Liefert true, wenn es der zweite Klick ist. */
  function nochmal(knopf, text) {
    if (nachfrage === knopf) { nachfrage = null; return true; }
    nachfrage = knopf;
    status(text);
    return false;
  }

  function speichern() {
    const versteckteVorher = JSON.stringify(SUITE.einstellungen.baelle.versteckt);
    const hinweise = SUITE.einstellungenSpeichern(entwurf);
    entwurf = kopie(SUITE.einstellungen);
    vorschauAnwenden(entwurf);
    if (JSON.stringify(entwurf.baelle.versteckt) !== versteckteVorher) Start.neuAufbauen();
    zeichnen();
    if (!SUITE.speicher.verfuegbar()) status('Achtung: Browser-Speicher nicht verfügbar – gilt nur bis zum Neuladen.');
    else status(hinweise.length ? 'Gespeichert, mit Korrekturen: ' + hinweise.join('; ') : 'Gespeichert.', !hinweise.length);
  }

  /* Schieberegler für eine Zahl im Entwurf.
     pfad z. B. 'ton.gesamt' → entwurf.ton.gesamt */
  function regler(titel, pfad, min, max, schritt, einheit, beschreibung) {
    const [teil, feld] = pfad.split('.');
    const wert = entwurf[teil][feld];
    return `<div class="zeile"><div><b>${esc(titel)}</b>${beschreibung ? `<div class="klein">${esc(beschreibung)}</div>` : ''}</div>
      <span><input type="range" data-pfad="${pfad}" min="${min}" max="${max}" step="${schritt}" value="${wert}">
      <output>${esc(wert)} ${esc(einheit)}</output></span></div>`;
  }
  function reglerVerbinden(bereich, einheiten) {
    bereich.querySelectorAll('input[type=range][data-pfad]').forEach(r => {
      r.oninput = () => {
        const [teil, feld] = r.dataset.pfad.split('.');
        entwurf[teil][feld] = Number(r.value);
        r.nextElementSibling.textContent = r.value + ' ' + (einheiten[r.dataset.pfad] || '');
        vorschauAnwenden(entwurf);
        statusAenderungen();
      };
    });
  }

  // Ordner eines Moduls relativ zum Hauptordner (für die Anzeige)
  const relativ = adresse => decodeURIComponent(String(adresse).replace(SUITE.wurzel, ''));

  /* ----------------------- Inhalt der Reiter ----------------------- */
  const INHALT = {
    'Versionen'(c) {
      const K = SUITE.START_KONFIGURATION;
      const zeilen = K.module.map(ordner => {
        const m = Object.values(SUITE.module).find(x => relativ(x.ordner) === ordner + '/');
        if (!m) return `<tr><td>${esc(ordner)}</td><td colspan="3" style="color:#c53030">modul.js nicht gefunden</td></tr>`;
        return `<tr><td>${m.farbe ? `<span class="farbpunkt" style="background:${esc(m.farbe)}"></span>` : ''}${esc(m.name)}</td>
          <td><b>${esc(m.version)}</b></td><td>${esc(m.datum || '')}</td><td><code>${esc(ordner)}</code></td></tr>`;
      }).join('');
      c.innerHTML = `<h2>Versionen</h2>
        <p class="klein">Jedes Modul hat eine eigene Versionsnummer (HAUPT.NEBEN.FEHLER). So sieht man nach einer
        Änderung, ob auf dem Tisch wirklich die richtige Version läuft. Die Angaben stehen in der Datei
        <code>modul.js</code> im Ordner des Moduls.</p>
        <table><tr><th>Modul</th><th>Version</th><th>Datum</th><th>Ordner</th></tr>${zeilen}</table>`;
    },

    'Bälle'(c) {
      const K = SUITE.START_KONFIGURATION;
      const zeilen = K.baelle.map(b => {
        const m = b.app ? SUITE.module[b.app] : null;
        const name = m ? m.name : b.name;
        const farbe = m ? m.farbe : b.farbe;
        const art = b.ordner ? 'Ordner' : b.app ? 'App (' + (m ? m.oeffnen : 'fehlt') + ')' : 'Platzhalter';
        const inhalt = b.ordner ? b.ordner.map(id => SUITE.module[id] ? SUITE.module[id].name : id + ' (fehlt)').join(', ') : '–';
        const sichtbar = !entwurf.baelle.versteckt.includes(b.id);
        return `<tr><td><span class="farbpunkt" style="background:${esc(farbe || '#888')}"></span>${esc(name || b.id)}</td>
          <td>${esc(art)}</td><td>${esc(inhalt)}</td>
          <td><input type="checkbox" data-ball="${esc(b.id)}" ${sichtbar ? 'checked' : ''}></td></tr>`;
      }).join('');
      c.innerHTML = `<h2>Bälle</h2>
        <table><tr><th>Ball</th><th>Art</th><th>Inhalt</th><th>Sichtbar</th></tr>${zeilen}</table>
        <p class="klein">Welche Bälle und Ordner es gibt, steht in <code>start/js/konfiguration.js</code>
        (Name, Farbe, Symbol, Ordnerinhalt). Hier lassen sie sich nur ein- und ausblenden,
        z. B. eine App „in Wartung“.</p>`;
      c.querySelectorAll('[data-ball]').forEach(k => {
        k.onchange = () => {
          const v = entwurf.baelle.versteckt.filter(id => id !== k.dataset.ball);
          if (!k.checked) v.push(k.dataset.ball);
          entwurf.baelle.versteckt = v;
          statusAenderungen();
        };
      });
    },

    'Ruhezustand'(c) {
      c.innerHTML = `<h2>Ruhezustand</h2>
        ${regler('Startoberfläche: Fenster schließen nach', 'ruhe.startMinuten', 0, 60, 1, 'Min',
          'So lange ohne Berührung, dann werden alle offenen Fenster geschlossen. 0 = nie.')}
        ${regler('App: zurück zur Startoberfläche nach', 'ruhe.appMinuten', 0, 120, 5, 'Min',
          'Gilt für Apps, die von der Startoberfläche geöffnet wurden. Monopoly speichert vorher. 0 = nie.')}
        <p class="klein">Änderungen gelten nach dem Speichern ab dem nächsten Laden der Seite.
        Bildschirmschoner und Nachtruhe kommen später.</p>`;
      reglerVerbinden(c, { 'ruhe.startMinuten': 'Min', 'ruhe.appMinuten': 'Min' });
    },

    'Ton'(c) {
      c.innerHTML = `<h2>Ton</h2>
        ${regler('Gesamtlautstärke', 'ton.gesamt', 0, 100, 5, '%', 'Wirkt in allen Apps zusätzlich zur Lautstärke der Nutzer.')}
        ${regler('Höchste Lautstärke für Nutzer', 'ton.hoechstwert', 0, 100, 10, '%', 'So weit dürfen Nutzer im Menü aufdrehen.')}
        ${regler('Lautstärke der Nutzer (aktuell)', 'ton.lautstaerke', 0, 100, 10, '%', 'Stellen die Nutzer selbst im Menü ein.')}
        <div class="zeile"><div><b>Ton an</b><div class="klein">Schalten Nutzer selbst im Menü.</div></div>
          <input type="checkbox" id="admin-ton-an" ${entwurf.ton.an ? 'checked' : ''}></div>`;
      reglerVerbinden(c, { 'ton.gesamt': '%', 'ton.hoechstwert': '%', 'ton.lautstaerke': '%' });
      document.getElementById('admin-ton-an').onchange = e => { entwurf.ton.an = e.target.checked; statusAenderungen(); };
    },

    'Verhalten'(c) {
      c.innerHTML = `<h2>Verhalten</h2>
        <p class="klein">Änderungen sind sofort im Hintergrund zu sehen – gespeichert wird erst mit „Speichern“.</p>
        ${regler('Ballgröße', 'baelle.groesse', 10, 22, 1, '%', 'In Prozent der kürzeren Bildschirmseite.')}
        ${regler('Treib-Tempo', 'baelle.tempo', 0, 3, 0.1, '×', '0 = Bälle bleiben liegen, 1 = normal.')}
        <div class="zeile"><div><b>Fenstergröße</b><div class="klein">Kleinste / größte Größe beim Vergrößern mit zwei Fingern.</div></div>
          <span>${Math.round(SUITE.Gesten.GROESSE_MIN * 100)} % – ${Math.round(SUITE.Gesten.GROESSE_MAX * 100)} %</span></div>`;
      reglerVerbinden(c, { 'baelle.groesse': '%', 'baelle.tempo': '×' });
    },

    'Spielstände'(c) {
      const eintraege = [];
      Object.values(SUITE.module).forEach(m => (m.speicher || []).forEach(s => eintraege.push({ m, s })));
      c.innerHTML = `<h2>Spielstände</h2>
        <table><tr><th>Modul</th><th>Eintrag</th><th>Vorhanden</th><th></th></tr>
        ${eintraege.map((x, i) => {
          const da = SUITE.speicher.fremdVorhanden(x.s.schluessel);
          return `<tr><td>${esc(x.m.name)}</td><td>${esc(x.s.name)}<div class="klein"><code>${esc(x.s.schluessel)}</code></div></td>
            <td>${da ? 'ja' : 'nein'}</td>
            <td>${da ? `<button class="knopf gefahr" data-loeschen="${i}">Löschen</button>` : ''}</td></tr>`;
        }).join('')}</table>
        <p class="klein">Löschen wirkt sofort (ohne „Speichern“) und lässt sich nicht rückgängig machen.</p>`;
      c.querySelectorAll('[data-loeschen]').forEach(k => {
        k.onclick = () => {
          const x = eintraege[+k.dataset.loeschen];
          if (!nochmal(k, 'Wirklich löschen? Nochmal auf „Löschen“ klicken.')) return;
          SUITE.speicher.fremdLoeschen(x.s.schluessel);
          zeichnen();
          status(x.m.name + ': „' + x.s.name + '“ gelöscht.', true);
        };
      });
    },

    'Diagnose'(c) {
      const fehler = SUITE.fehlerListe().slice().reverse();
      const touch = SUITE.module.touchtest;
      c.innerHTML = `<h2>Diagnose</h2><table>
        <tr><td>Bildschirm</td><td>${window.innerWidth} × ${window.innerHeight} Pixel (CSS),
          Skalierung ${window.devicePixelRatio} → ${Math.round(window.innerWidth * window.devicePixelRatio)} × ${Math.round(window.innerHeight * window.devicePixelRatio)} echte Pixel</td></tr>
        <tr><td>Bilder pro Sekunde</td><td id="admin-fps">${Start.bilderProSekunde}</td></tr>
        <tr><td>Gleichzeitige Berührungen (laut Browser)</td><td>${navigator.maxTouchPoints}</td></tr>
        <tr><td>Browser-Speicher</td><td>${SUITE.speicher.verfuegbar() ? 'verfügbar' : '<b style="color:#c53030">NICHT verfügbar</b>'}</td></tr>
        <tr><td>Browser</td><td class="klein">${esc(navigator.userAgent)}</td></tr>
        <tr><td>Hauptordner</td><td class="klein"><code>${esc(decodeURIComponent(SUITE.wurzel))}</code></td></tr>
        </table>
        <h3>Letzte Fehlermeldungen (${fehler.length})</h3>
        ${fehler.length ? `<table>${fehler.map(f => `<tr><td class="klein">${esc(f.zeit.replace('T', ' ').slice(0, 19))}</td>
          <td class="klein">${esc(f.seite)}</td><td>${esc(f.text)}</td></tr>`).join('')}</table>` : '<p class="klein">keine</p>'}
        <p><button class="knopf" id="admin-neu">Startoberfläche neu laden</button>
        ${touch ? '<button class="knopf" id="admin-touch">Touch-Test öffnen</button>' : ''}
        ${fehler.length ? '<button class="knopf gefahr" id="admin-fehler-leeren">Fehlerliste leeren</button>' : ''}</p>`;
      document.getElementById('admin-neu').onclick = () => location.reload();
      if (touch) document.getElementById('admin-touch').onclick = () => SUITE.appStarten(touch);
      const leeren = document.getElementById('admin-fehler-leeren');
      if (leeren) leeren.onclick = () => { SUITE.fehlerLeeren(); zeichnen(); };
      diagnoseTimer = setInterval(() => {
        const el = document.getElementById('admin-fps');
        if (el) el.textContent = Start.bilderProSekunde;
      }, 1000);
    },

    'Sicherheit'(c) {
      c.innerHTML = `<h2>Sicherheit</h2>
        ${SUITE.einstellungen.pin === E.pinPruefsumme('1234') ? '<p style="color:#c53030"><b>Es gilt noch die Standard-PIN 1234 – bitte ändern.</b></p>' : ''}
        <div class="zeile"><b>Neue PIN (4–8 Ziffern)</b><input type="password" id="admin-pin1" inputmode="numeric" maxlength="8" autocomplete="off"></div>
        <div class="zeile"><b>PIN wiederholen</b><input type="password" id="admin-pin2" inputmode="numeric" maxlength="8" autocomplete="off"></div>
        <p><button class="knopf primaer" id="admin-pin-aendern">PIN ändern</button></p>
        <p class="klein">Die PIN hält nur Neugierige ab – sie ist kein echter Schutz. Wer eine Tastatur hat,
        kommt auch über Windows (Strg+Alt+Entf) an den PC. Vergessen? Im Browser-Speicher den Eintrag
        <code>suite.einstellungen</code> löschen, dann gilt wieder 1234.</p>`;
      document.getElementById('admin-pin-aendern').onclick = () => {
        const p1 = document.getElementById('admin-pin1').value, p2 = document.getElementById('admin-pin2').value;
        if (!E.pinGueltig(p1)) { status('Die PIN muss aus 4 bis 8 Ziffern bestehen.'); return; }
        if (p1 !== p2) { status('Die beiden Eingaben stimmen nicht überein.'); return; }
        // Nur die PIN sofort speichern – andere ungespeicherte Änderungen bleiben im Entwurf
        const neu = kopie(SUITE.einstellungen);
        neu.pin = E.pinPruefsumme(p1);
        SUITE.einstellungenSpeichern(neu);
        entwurf.pin = neu.pin;
        zeichnen();
        status('PIN geändert.', true);
      };
    }
  };

  Start.Admin = {
    get offen() { return offen; },
    // Für die Browsertests
    pinZeigen, reiterZeigen: r => { reiter = r; zeichnen(); }
  };
})();
