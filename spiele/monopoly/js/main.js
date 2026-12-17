/* =====================================================================
   main.js – Startbildschirm, Sitzplatzwahl, Menü, Speichern, Zeitlimit
   ===================================================================== */
(function () {
  'use strict';

  const MONO = window.MONO;
  const D = MONO.DATEN, PH = MONO.PHASE;
  const { esc, geldText, knopf, SITZE } = MONO.ui;
  const SCHLUESSEL = 'monopoly-spielstand-v1';

  const anzeige = new MONO.Anzeige();
  const ueber = anzeige.ueberlagerung;
  const h = anzeige.handler;
  let spiel = null;
  let endeGezeigt = false;

  // Einstellungen auf dem Startbildschirm
  const wahl = { anzahl: 2, modus: 'normal', minuten: 45, freiParkenTopf: false, doppeltLos: false, versteigerung: true };

  /* ============================ Speichern ============================ */

  function speichern() {
    try {
      if (spiel && spiel.phase !== PH.ENDE) localStorage.setItem(SCHLUESSEL, JSON.stringify(spiel.z));
      else localStorage.removeItem(SCHLUESSEL);
    } catch (e) { /* Speichern nicht möglich (z. B. privater Modus) – Spiel läuft trotzdem */ }
  }
  function gespeichertesSpiel() {
    try {
      const text = localStorage.getItem(SCHLUESSEL);
      return text ? MONO.Spiel.laden(text) : null;
    } catch (e) {
      try { localStorage.removeItem(SCHLUESSEL); } catch (e2) { /* egal */ }
      return null;
    }
  }

  anzeige.beiAenderung = speichern;
  anzeige.beiEnde = () => { if (!endeGezeigt) { endeGezeigt = true; speichern(); endeZeigen(); } };

  /* ============================ Fenster ============================ */

  function fenster(html) {
    ueber.innerHTML = `<div class="fenster">${html}</div>`;
    ueber.classList.add('offen');
  }
  function fensterZu() {
    ueber.classList.remove('offen');
    ueber.innerHTML = '';
  }
  const aktivKlasse = b => b ? 'aktiv' : '';

  function startZeigen() {
    spiel = null;
    anzeige.leeren();
    const gespeichert = gespeichertesSpiel();
    const regel = (key, titel, text) => `
      <div class="schalter" data-aktion="setRegel" data-args="r=${key}" data-key="setRegel|r=${key}">
        <div><b>${titel}</b><small>${text}</small></div>
        <div class="knopf ${aktivKlasse(wahl[key])}">${wahl[key] ? 'An' : 'Aus'}</div>
      </div>`;
    fenster(`
      <h1>Neues Spiel</h1>
      ${gespeichert ? `<div class="wahl">${knopf('Gespeichertes Spiel fortsetzen', 'fortsetzen', null, 'aktiv')}</div>` : ''}
      <h2>Anzahl Spieler</h2>
      <div class="wahl">${[2, 3, 4].map(n => knopf(n + ' Spieler', 'setAnzahl', { n }, aktivKlasse(wahl.anzahl === n))).join('')}</div>
      <h2>Spielmodus</h2>
      <div class="wahl">${knopf('Normal (bis zum Bankrott)', 'setModus', { m: 'normal' }, aktivKlasse(wahl.modus === 'normal'))}${knopf('Mit Zeitlimit', 'setModus', { m: 'zeit' }, aktivKlasse(wahl.modus === 'zeit'))}</div>
      ${wahl.modus === 'zeit' ? `<div class="wahl" style="margin-top:1vh">${[30, 45, 60, 90].map(m => knopf(m + ' Min', 'setMinuten', { m }, aktivKlasse(wahl.minuten === m))).join('')}</div>
        <small>Ist die Zeit um, endet das Spiel nach dem laufenden Zug. Es gewinnt das größte Vermögen.</small>` : ''}
      <h2>Hausregeln</h2>
      ${regel('versteigerung', 'Versteigerung', 'Kauft jemand ein Grundstück nicht, wird es versteigert (Originalregel).')}
      ${regel('freiParkenTopf', 'Frei-Parken-Topf', 'Steuern und Strafen kommen in die Mitte. Wer auf Frei Parken landet, bekommt alles.')}
      ${regel('doppeltLos', 'Doppeltes Geld auf Los', 'Wer genau auf Los landet, bekommt ' + geldText(2 * D.regeln.losGeld) + ' statt ' + geldText(D.regeln.losGeld) + '.')}
      <div class="schalter" data-aktion="setTon" data-args="" data-key="setTon|">
        <div><b>Töne</b><small>Würfel, Geld, Karten …</small></div>
        <div class="knopf ${aktivKlasse(MONO.Ton.an)}">${MONO.Ton.an ? 'An' : 'Aus'}</div>
      </div>
      <div class="wahl startreihe">
        ${knopf('✕ Zurück zur Übersicht', 'schliessen', null, 'start zweit')}
        ${knopf('Spiel starten', 'starten', null, 'start aktiv')}
      </div>
      <p id="schliessen-hinweis" style="display:none;text-align:center;color:#b42318">
        Das Fenster ließ sich nicht schließen. Bitte Alt+F4 drücken.</p>
    `);
  }

  /* Browserfenster schließen → XStarter kehrt zur AppSuite zurück.
     Klappt, wenn Chrome direkt per Befehl gestartet wurde (--kiosk ...).
     Ein laufendes Spiel bleibt gespeichert und kann später fortgesetzt werden. */
  h.schliessen = () => {
    speichern();
    window.close();
    setTimeout(() => {
      const hinweis = document.getElementById('schliessen-hinweis');
      if (hinweis) hinweis.style.display = 'block';
    }, 500);
  };

  h.setAnzahl = a => { wahl.anzahl = a.n; startZeigen(); };
  h.setModus = a => { wahl.modus = a.m; startZeigen(); };
  h.setMinuten = a => { wahl.minuten = a.m; startZeigen(); };
  h.setRegel = a => { if (a.r in wahl) wahl[a.r] = !wahl[a.r]; startZeigen(); };
  h.setTon = () => { MONO.Ton.an = !MONO.Ton.an; startZeigen(); };

  h.fortsetzen = () => {
    const g = gespeichertesSpiel();
    if (!g) { startZeigen(); return; }
    fensterZu();
    spielSetzen(g);
    anzeige.meldung('alle', 'Spiel fortgesetzt. ' + g.z.spieler[g.z.aktiv].name + ' ist am Zug.');
  };

  h.starten = () => {
    if (wahl.anzahl === 2) {
      beginnen([{ v: 0, sitz: 'unten' }, { v: 1, sitz: 'oben' }]);   // 2 Spieler: gegenüber
    } else {
      fensterZu();
      platzwahlStarten();
    }
  };

  /* ========================= Sitzplatzwahl ========================= */

  const platzEl = {};
  SITZE.forEach(s => {
    const el = document.createElement('div');
    el.className = 'platzwahl';
    el.dataset.sitz = s;
    el.dataset.aktion = 'platz';
    el.dataset.args = 'sitz=' + s;
    el.dataset.key = 'platz|sitz=' + s;
    document.body.appendChild(el);
    platzEl[s] = el;
  });
  const platzHinweis = document.createElement('div');
  platzHinweis.className = 'platz-hinweis';
  document.body.appendChild(platzHinweis);
  let platz = null;   // { zuordnung: [{ v, sitz }] }

  function platzwahlStarten() {
    platz = { zuordnung: [] };
    platzwahlZeigen();
  }
  function platzwahlZeigen() {
    const n = platz.zuordnung.length;
    const naechster = D.spielerVorlagen[n];
    SITZE.forEach(s => {
      const el = platzEl[s];
      const belegt = platz.zuordnung.find(z => z.sitz === s);
      el.classList.add('offen');
      el.classList.toggle('belegt', !!belegt);
      el.style.setProperty('--sf', belegt ? D.spielerVorlagen[belegt.v].farbe : 'transparent');
      el.innerHTML = `<span>${belegt ? esc(D.spielerVorlagen[belegt.v].name) : esc(naechster.name) + ':<br>hier sitzen'}</span>`;
    });
    platzHinweis.innerHTML = `<div style="color:${naechster.farbe}">${esc(naechster.name)}</div>tippt auf die eigene Tischseite
      <div style="margin-top:2vh">${knopf('Zurück', 'platzZurueck', null, 'zweit')}</div>`;
    platzHinweis.classList.add('offen');
  }
  function platzwahlEnde() {
    SITZE.forEach(s => platzEl[s].classList.remove('offen'));
    platzHinweis.classList.remove('offen');
  }
  h.platz = a => {
    if (!platz || platz.zuordnung.some(z => z.sitz === a.sitz)) return;
    platz.zuordnung.push({ v: platz.zuordnung.length, sitz: a.sitz });
    MONO.Ton.spielen('kauf');
    if (platz.zuordnung.length === wahl.anzahl) {
      const z = platz.zuordnung;
      platz = null;
      platzwahlEnde();
      beginnen(z);
    } else platzwahlZeigen();
  };
  h.platzZurueck = () => { platz = null; platzwahlEnde(); startZeigen(); };

  /* ============================ Spielstart ============================ */

  function beginnen(zuordnung) {
    // Zugreihenfolge im Uhrzeigersinn um den Tisch, beginnend bei Rot
    const start = SITZE.indexOf(zuordnung[0].sitz);
    const sortiert = zuordnung.slice().sort((a, b) =>
      ((SITZE.indexOf(a.sitz) - start + 4) % 4) - ((SITZE.indexOf(b.sitz) - start + 4) % 4));
    const teilnehmer = sortiert.map(z => Object.assign({}, D.spielerVorlagen[z.v], { sitz: z.sitz }));
    const neu = MONO.Spiel.neu({
      freiParkenTopf: wahl.freiParkenTopf,
      doppeltLos: wahl.doppeltLos,
      versteigerung: wahl.versteigerung,
      zeitlimitMin: wahl.modus === 'zeit' ? wahl.minuten : 0
    }, teilnehmer);
    fensterZu();
    spielSetzen(neu);
    speichern();
    anzeige.meldung('alle', "Los geht's! " + neu.z.spieler[0].name + ' beginnt.');
    MONO.Ton.spielen('amZug');
  }

  function spielSetzen(s) {
    spiel = s;
    endeGezeigt = false;
    anzeige.setSpiel(s);
  }

  /* ============================== Menü ============================== */

  h.menu = () => {
    if (!spiel) return;
    const e = spiel.z.einstellungen;
    const regeln = [
      e.versteigerung ? 'Versteigerung an' : 'Versteigerung aus',
      e.freiParkenTopf ? 'Frei-Parken-Topf an' : null,
      e.doppeltLos ? 'Doppeltes Geld auf Los' : null,
      e.zeitlimitMin ? 'Zeitlimit ' + e.zeitlimitMin + ' Min' : 'ohne Zeitlimit'
    ].filter(Boolean).join(' · ');
    fenster(`
      <h1>Menü</h1>
      <p style="text-align:center">${esc(regeln)}</p>
      <div class="schalter" data-aktion="menuTon" data-args="" data-key="menuTon|">
        <div><b>Töne</b></div><div class="knopf ${aktivKlasse(MONO.Ton.an)}">${MONO.Ton.an ? 'An' : 'Aus'}</div>
      </div>
      <div class="wahl" style="margin-top:3vh">${knopf('Weiterspielen', 'menuZu', null, 'aktiv')}${knopf('Spiel beenden', 'neuFrage', null, 'rot')}</div>
    `);
  };
  h.menuZu = () => fensterZu();
  h.menuTon = () => { MONO.Ton.an = !MONO.Ton.an; h.menu(); };
  h.neuFrage = () => fenster(`
      <h1>Spiel beenden?</h1>
      <p style="text-align:center">Der aktuelle Spielstand wird gelöscht.</p>
      <div class="wahl">${knopf('Ja, beenden', 'neuJa', null, 'rot')}${knopf('Nein, weiterspielen', 'menuZu', null, 'aktiv')}</div>`);
  h.neuJa = () => {
    try { localStorage.removeItem(SCHLUESSEL); } catch (e) { /* egal */ }
    startZeigen();
  };

  /* ============================ Spielende ============================ */

  function endeZeigen() {
    const z = spiel.z;
    const zeilen = z.rangliste.map((r, n) => {
      const s = z.spieler[r.spieler];
      return `<tr><td><b>${n + 1}.</b></td><td><span class="punkt" style="display:inline-block;vertical-align:middle;--sf:${s.farbe};background:${s.farbe}"></span> ${esc(s.name)}</td>
        <td>${r.bankrott ? 'bankrott' : geldText(r.vermoegen)}</td></tr>`;
    }).join('');
    const sieger = z.spieler[z.rangliste[0].spieler];
    fenster(`
      <h1 style="color:${sieger.farbe}">${esc(sieger.name)} gewinnt!</h1>
      <p style="text-align:center">${z.zeitAbgelaufen ? 'Die Zeit ist abgelaufen – gewertet wird das Gesamtvermögen.' : 'Alle anderen sind bankrott.'}</p>
      <table class="rangliste">${zeilen}</table>
      <small>Vermögen = Bargeld + Grundstücke (mit Hypothek zum halben Wert) + Gebäude</small>
      ${knopf('Neues Spiel', 'neuJa', null, 'start')}`);
  }

  /* ============================ Zeitlimit ============================ */

  let sekunden = 0;
  setInterval(() => {
    if (!spiel || spiel.z.restZeitMs === null || spiel.phase === PH.ENDE) return;
    if (spiel.zeitTick(1000)) {
      anzeige.meldung('alle', 'Die Zeit ist abgelaufen! Das Spiel endet nach diesem Zug.', 'fehler');
      MONO.Ton.spielen('gefaengnis');
      speichern();
    }
    anzeige.zeitRendern();
    if (++sekunden % 10 === 0) speichern();
  }, 1000);

  // Zugriff für Tests und Fehlersuche in der Browser-Konsole (F12): MONO.debug.spiel
  MONO.debug = { get spiel() { return spiel; }, anzeige };

  /* ============================== Start ============================== */

  startZeigen();
})();
