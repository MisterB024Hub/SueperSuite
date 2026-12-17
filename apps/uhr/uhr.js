/* =====================================================================
   uhr.js – Uhr und Timer (kleine App im Fenster der Startoberfläche)
   ---------------------------------------------------------------------
   Zwei Ansichten, oben umschaltbar:
   - UHR:   aktuelle Uhrzeit mit Sekunden und Datum
   - TIMER: Zeit einstellen (Schnellwahl oder ±1 Minute), Start/Pause,
            Zurücksetzen. Ist die Zeit um, blinkt die Anzeige und es piept,
            bis jemand "Stopp" tippt (höchstens eine Minute lang).

   Bedienung: Alle Knöpfe tragen data-tu="knopf" und data-knopf="…".
   Die Startoberfläche wertet die Berührung aus (mehrere Finger, Ziehen
   des Fensters …) und ruft bei einem Tipp tippen(name) auf.
   Keine Eingabefelder → keine Bildschirmtastatur nötig.

   Jedes Uhr-Fenster ist unabhängig: Alle Werte stecken in der Funktion
   erstellen() – öffnet man zwei Fenster, hat jedes seinen eigenen Timer.
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE;

  const SCHNELLWAHL = [1, 3, 5, 10, 15, 30];   // Minuten
  const MAX_MINUTEN = 180;
  const PIEPEN_HOECHSTENS_MS = 60000;

  // 125 Sekunden → "02:05"; ab einer Stunde "1:02:05"
  function zeitText(ms) {
    const s = Math.ceil(Math.max(0, ms) / 1000);
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sek = s % 60;
    const zwei = n => String(n).padStart(2, '0');
    return (h ? h + ':' + zwei(m) : zwei(m)) + ':' + zwei(sek);
  }

  function erstellen(inhalt) {
    let ansicht = 'uhr';
    // Timer: eingestellte Dauer, Restzeit, läuft er? Wann ist er fertig?
    const timer = { dauer: 5 * 60000, rest: 5 * 60000, laeuft: false, ende: 0, fertig: false, fertigSeit: 0 };
    let audio = null, letzterPiep = 0;

    inhalt.innerHTML = `<div class="uhr-app">
      <div class="uhr-reiter">
        <div class="uhr-tab" data-tu="knopf" data-knopf="ansicht-uhr">Uhr</div>
        <div class="uhr-tab" data-tu="knopf" data-knopf="ansicht-timer">Timer</div>
      </div>
      <div class="uhr-seite uhr-seite-uhr">
        <div class="uhr-zeit">--:--:--</div>
        <div class="uhr-datum"></div>
      </div>
      <div class="uhr-seite uhr-seite-timer">
        <div class="uhr-zeit uhr-rest">05:00</div>
        <div class="uhr-reihe uhr-schnell">${SCHNELLWAHL.map(m => `<div class="uhr-k" data-tu="knopf" data-knopf="setze-${m}">${m} Min</div>`).join('')}</div>
        <div class="uhr-reihe">
          <div class="uhr-k" data-tu="knopf" data-knopf="minus">− 1 Min</div>
          <div class="uhr-k uhr-haupt" data-tu="knopf" data-knopf="startpause">Start</div>
          <div class="uhr-k" data-tu="knopf" data-knopf="plus">+ 1 Min</div>
          <div class="uhr-k" data-tu="knopf" data-knopf="zurueck">Zurücksetzen</div>
        </div>
      </div>
    </div>`;
    const $ = sel => inhalt.querySelector(sel);

    function zeichnen() {
      inhalt.querySelector('.uhr-app').dataset.ansicht = ansicht;
      inhalt.querySelectorAll('.uhr-tab').forEach(t => t.classList.toggle('aktiv', t.dataset.knopf === 'ansicht-' + ansicht));
      const jetzt = new Date();
      $('.uhr-seite-uhr .uhr-zeit').textContent = jetzt.toLocaleTimeString('de-DE');
      $('.uhr-datum').textContent = jetzt.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

      const rest = timer.laeuft ? timer.ende - Date.now() : timer.rest;
      $('.uhr-rest').textContent = timer.fertig ? 'Zeit ist um!' : zeitText(rest);
      $('.uhr-rest').classList.toggle('blinkt', timer.fertig);
      $('[data-knopf=startpause]').textContent = timer.fertig ? 'Stopp' : timer.laeuft ? 'Pause' : 'Start';
    }

    // Kurzer Piepton (läuft über den Hauptregler der Suite → Ton an/aus wirkt)
    function piep() {
      try {
        if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === 'suspended') audio.resume();
        const t = audio.currentTime;
        [0, 0.18, 0.36].forEach(v => {
          const o = audio.createOscillator(), g = audio.createGain();
          o.frequency.value = 1046;
          g.gain.setValueAtTime(0.0001, t + v);
          g.gain.exponentialRampToValueAtTime(0.3, t + v + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + v + 0.14);
          o.connect(g).connect(audio.destination);
          o.start(t + v); o.stop(t + v + 0.16);
        });
      } catch (e) { /* ohne Ton weiter */ }
    }

    // Läuft viermal pro Sekunde: Anzeige erneuern, Timerende erkennen
    const takt = setInterval(() => {
      if (timer.laeuft && Date.now() >= timer.ende) {
        timer.laeuft = false;
        timer.rest = 0;
        timer.fertig = true;
        timer.fertigSeit = Date.now();
        ansicht = 'timer';               // Timer-Ansicht zeigen, damit man sieht, warum es piept
      }
      if (timer.fertig) {
        if (Date.now() - timer.fertigSeit > PIEPEN_HOECHSTENS_MS) timer.fertig = false;
        else if (Date.now() - letzterPiep > 1200) { letzterPiep = Date.now(); piep(); }
      }
      zeichnen();
    }, 250);

    function dauerSetzen(ms) {
      timer.dauer = Math.min(MAX_MINUTEN * 60000, Math.max(60000, ms));
      timer.rest = timer.dauer;
      timer.laeuft = false;
      timer.fertig = false;
    }

    function tippen(name) {
      if (name === 'ansicht-uhr') ansicht = 'uhr';
      else if (name === 'ansicht-timer') ansicht = 'timer';
      else if (name.startsWith('setze-')) dauerSetzen(Number(name.slice(6)) * 60000);
      else if (name === 'plus' || name === 'minus') {
        const d = name === 'plus' ? 60000 : -60000;
        if (timer.laeuft) {
          // Läuft der Timer, verschiebt sich nur das Ende (nie unter 1 Sekunde Rest)
          timer.ende = Math.max(Date.now() + 1000, Math.min(Date.now() + MAX_MINUTEN * 60000, timer.ende + d));
        } else dauerSetzen(timer.rest + d);
      } else if (name === 'startpause') {
        if (timer.fertig) { timer.fertig = false; timer.rest = timer.dauer; }
        else if (timer.laeuft) { timer.rest = timer.ende - Date.now(); timer.laeuft = false; }
        else if (timer.rest > 0) { timer.ende = Date.now() + timer.rest; timer.laeuft = true; }
      } else if (name === 'zurueck') {
        dauerSetzen(timer.dauer);
      }
      zeichnen();
    }

    zeichnen();
    return {
      tippen,
      beenden() {
        clearInterval(takt);
        if (audio) { try { audio.close(); } catch (e) { /* egal */ } }
      }
    };
  }

  SUITE.fensterApps = SUITE.fensterApps || {};
  SUITE.fensterApps.uhr = { erstellen, zeitText };
})();
