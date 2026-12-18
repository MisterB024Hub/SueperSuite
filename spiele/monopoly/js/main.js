/* =====================================================================
   main.js – Startbildschirm, Sitzplatzwahl, Menü, Speichern, Zeitlimit
   ---------------------------------------------------------------------
   Gemeinsame Bausteine der Suite, die Monopoly benutzt (gemeinsam/js/):
     SUITE.Sitzwahl  – jede Person tippt an ihrem Platz auf "Mitspielen",
                       wählt Farbe und optional einen Namen (eigene Tastatur)
     SUITE.Sitze     – die 6 Plätze am Tisch und ihre Drehwinkel (anzeige.js)
     SUITE.Touch     – Antippen mit mehreren Fingern gleichzeitig (anzeige.js)
     SUITE.Menueknopf – Ton, Hilfe, Schließen in den Ecken
   ===================================================================== */
(function () {
  'use strict';

  const MONO = window.MONO;
  const D = MONO.DATEN, PH = MONO.PHASE;
  const { esc, geldText, knopf } = MONO.ui;
  const SCHLUESSEL = 'monopoly-spielstand-v1';

  const anzeige = new MONO.Anzeige();
  const ueber = anzeige.ueberlagerung;
  const h = anzeige.handler;
  let spiel = null;
  let endeGezeigt = false;

  // Einstellungen auf dem Startbildschirm
  // (Die Spielerzahl ergibt sich aus der Sitzplatzwahl: 2 bis 6.)
  const wahl = { modus: 'normal', minuten: 45, freiParkenTopf: false, doppeltLos: false, versteigerung: true };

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
      if (!text) return null;
      const g = MONO.Spiel.laden(text);
      // Die Logik prüft den Spielstand; ob es die Sitzplätze wirklich gibt,
      // weiß nur die Anzeige (gemeinsam/js/sitze.js).
      if (!g.z.spieler.every(s => SUITE.Sitze.gibtEs(s.sitz))) throw new Error('unbekannter Sitzplatz');
      return g;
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
        ${knopf('Plätze wählen (' + MONO.SPIELER.min + '–' + MONO.SPIELER.max + ' Spieler)', 'starten', null, 'start aktiv')}
      </div>
    `);
  }

  /* Zurück zur Startoberfläche der Suite (gemeinsam/js/basis.js).
     Ein laufendes Spiel bleibt gespeichert und kann später fortgesetzt werden. */
  h.schliessen = () => {
    speichern();
    SUITE.zurueckZurStart();
  };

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

  /* ========================= Sitzplatzwahl =========================
     Gemeinsamer Baustein (gemeinsam/js/sitzwahl.js): An jedem der 6 Plätze
     tippt man auf "Mitspielen", kann die Farbe wechseln und einen Namen
     eingeben. "Los geht's" startet, sobald mindestens 2 dabei sind. */
  h.starten = () => {
    fensterZu();
    SUITE.Sitzwahl.starten({
      titel: 'Monopoly – wer spielt mit?',
      min: MONO.SPIELER.min,
      max: MONO.SPIELER.max,
      farben: D.spielerVorlagen,
      namen: true,
      nameMax: 12,
      beiFertig: spieler => beginnen(spieler),
      beiAbbruch: () => startZeigen()
    });
  };

  /* ============================ Spielstart ============================ */

  /* spieler = Ergebnis der Sitzplatzwahl: schon im Uhrzeigersinn sortiert,
     wer zuerst "Mitspielen" getippt hat, beginnt. */
  function beginnen(spieler) {
    const teilnehmer = spieler.map(sp => ({ id: sp.id, name: sp.name, farbe: sp.farbe, sitz: sp.sitz }));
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

  /* Menüknopf der Suite in den Ecken (gemeinsam/js/menueknopf.js):
     Ton, Lautstärke, Hilfe und "Schließen". Vor dem Schließen wird der
     Spielstand gespeichert – deshalb keine Nachfrage nötig. */
  SUITE.Menueknopf.einrichten({ modul: 'monopoly', schliessen: true, nachfrage: false, beimSchliessen: speichern });

  startZeigen();
})();
