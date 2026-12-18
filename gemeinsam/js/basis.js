/* =====================================================================
   basis.js – gemeinsame Grundlage für ALLE Seiten der Suite
   ---------------------------------------------------------------------
   Jede Seite (Startoberfläche, Monopoly, Schach, Kicker, Werkzeuge …)
   bindet diese Datei ein. Sie stellt im gemeinsamen Objekt window.SUITE
   bereit:

     SUITE.esc(text)           Text sicher für innerHTML machen
     SUITE.speicher            Browser-Speicher mit Präfix "suite." und Prüfung
     SUITE.einstellungen       die geprüften Einstellungen (siehe einstellungen.js)
     SUITE.einstellungenSpeichern(neu)
     SUITE.modulAnmelden(...)  von jeder modul.js aufgerufen (Name, Version …)
     SUITE.module              alle angemeldeten Module
     SUITE.appStarten(modul)   von der Startoberfläche in eine App wechseln
     SUITE.zurueckZurStart()   aus einer App zurück zur Startoberfläche
     SUITE.vonStart            true, wenn die App von der Startoberfläche kam
     SUITE.Ton                 Ton an/aus und Lautstärke – wirkt in allen Apps
     SUITE.ruhe(...)           "Niemand fasst den Tisch an" erkennen
     SUITE.fehlerListe()       die letzten Fehlermeldungen (für den Admin)

   Reihenfolge beim Einbinden (klassische Skripte, KEIN type="module",
   weil das über file:// nicht läuft):
     1. gemeinsam/js/einstellungen.js
     2. gemeinsam/js/basis.js            ← diese Datei
     3. gemeinsam/js/menueknopf.js       (nur wenn die Seite den Knopf zeigt)
     4. modul.js des eigenen Ordners
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE = window.SUITE || {};

  /* -------------------------------------------------------------------
     Pfade: Wo liegt die Suite?
     Diese Datei liegt immer in <wurzel>/gemeinsam/js/basis.js. Aus ihrer
     eigenen Adresse lässt sich deshalb die Wurzel ablesen – egal, wie
     tief die aufrufende Seite im Ordnerbaum steckt.
     (document.currentScript = das Skript, das gerade ausgeführt wird)
     ------------------------------------------------------------------- */
  const eigeneAdresse = document.currentScript ? document.currentScript.src : '';
  SUITE.wurzel = eigeneAdresse.replace(/gemeinsam\/js\/basis\.js(\?.*)?$/, '');
  SUITE.startSeite = SUITE.wurzel + 'start.html';

  /* -------------------------------------------------------------------
     esc() – macht Text ungefährlich, bevor er in innerHTML landet.
     Aus  <b>  wird  &lt;b&gt;  → der Browser zeigt die Zeichen an, statt
     sie als HTML auszuführen.
     ------------------------------------------------------------------- */
  SUITE.esc = function (text) {
    return String(text).replace(/[&<>"']/g, z =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]);
  };

  /* -------------------------------------------------------------------
     Speicher
     Alle Seiten unter file:// teilen sich EINEN localStorage. Damit sich
     die Apps nicht gegenseitig überschreiben, beginnen alle Schlüssel der
     Suite mit "suite." (z. B. "suite.einstellungen").
     Gespeichert wird immer { v: Versionsnummer, daten: ... }. Passt die
     Version beim Laden nicht, gilt der Eintrag als nicht vorhanden.
     Jeder Zugriff steht in try/catch: Ist der Speicher gesperrt oder voll,
     läuft die Seite trotzdem weiter (nur eben ohne Speichern).
     ------------------------------------------------------------------- */
  const PRAEFIX = 'suite.';
  SUITE.speicher = {
    lesen(name, version) {
      try {
        const text = localStorage.getItem(PRAEFIX + name);
        if (text === null) return null;
        const eintrag = JSON.parse(text);
        if (!eintrag || eintrag.v !== version) return null;
        return eintrag.daten;
      } catch (e) { return null; }
    },
    schreiben(name, version, daten) {
      try { localStorage.setItem(PRAEFIX + name, JSON.stringify({ v: version, daten })); return true; }
      catch (e) { return false; }
    },
    loeschen(name) {
      try { localStorage.removeItem(PRAEFIX + name); } catch (e) { /* egal */ }
    },
    // Für Schlüssel anderer Module ohne Präfix (z. B. "monopoly-spielstand-v1"),
    // die der Admin-Bereich anzeigen und löschen kann.
    fremdVorhanden(schluessel) {
      try { return localStorage.getItem(schluessel) !== null; } catch (e) { return false; }
    },
    fremdLoeschen(schluessel) {
      try { localStorage.removeItem(schluessel); return true; } catch (e) { return false; }
    },
    // Funktioniert der Speicher überhaupt? (für die Diagnose)
    verfuegbar() {
      try { localStorage.setItem(PRAEFIX + 'test', '1'); localStorage.removeItem(PRAEFIX + 'test'); return true; }
      catch (e) { return false; }
    }
  };

  /* -------------------------------------------------------------------
     Fehlerprotokoll
     Unerwartete Fehler (in irgendeinem Skript der Seite) werden
     mitgeschrieben – die letzten 20. Der Admin sieht sie unter "Diagnose".
     Auf dem Tisch gibt es keine Entwicklerkonsole, deshalb ist das die
     einzige Möglichkeit, später nachzuvollziehen, was schiefging.
     ------------------------------------------------------------------- */
  const FEHLER_VERSION = 1;
  SUITE.fehlerListe = () => {
    const liste = SUITE.speicher.lesen('fehler', FEHLER_VERSION);
    return Array.isArray(liste) ? liste : [];
  };
  SUITE.fehlerMerken = function (text) {
    const liste = SUITE.fehlerListe();
    const seite = decodeURIComponent(location.pathname.split('/').slice(-2).join('/'));
    liste.push({ zeit: new Date().toISOString(), seite, text: String(text).slice(0, 300) });
    SUITE.speicher.schreiben('fehler', FEHLER_VERSION, liste.slice(-20));
  };
  SUITE.fehlerLeeren = () => SUITE.speicher.loeschen('fehler');
  window.addEventListener('error', e => SUITE.fehlerMerken((e.message || 'Fehler') + (e.lineno ? ' (Zeile ' + e.lineno + ')' : '')));
  window.addEventListener('unhandledrejection', e => SUITE.fehlerMerken('Promise: ' + (e.reason && e.reason.message || e.reason)));

  /* -------------------------------------------------------------------
     Einstellungen laden (Prüfung: einstellungen.js)
     ------------------------------------------------------------------- */
  const E = SUITE.Einstellungen;
  SUITE.einstellungen = E.pruefen(SUITE.speicher.lesen('einstellungen', E.VERSION)).werte;
  SUITE.einstellungenSpeichern = function (neu) {
    const geprueft = E.pruefen(neu);
    SUITE.einstellungen = geprueft.werte;
    SUITE.speicher.schreiben('einstellungen', E.VERSION, geprueft.werte);
    SUITE.Ton.anwenden();
    return geprueft.fehler;   // leer = alles war in Ordnung
  };

  /* -------------------------------------------------------------------
     Module
     Jeder Modulordner hat eine kleine Datei modul.js mit den Angaben des
     Moduls: Name, Versionsnummer, Datum, wie es sich öffnet … Sie ruft
     SUITE.modulAnmelden({...}) auf. Den Ordner des Moduls merken wir uns
     aus der Adresse der modul.js selbst.
     ------------------------------------------------------------------- */
  SUITE.module = {};
  const VERSIONSMUSTER = /^\d+\.\d+\.\d+$/;
  SUITE.modulAnmelden = function (angaben) {
    const skript = document.currentScript;
    const ordner = skript ? skript.src.replace(/[^/]*$/, '') : '';
    if (!angaben || typeof angaben.id !== 'string' || typeof angaben.name !== 'string' ||
        !VERSIONSMUSTER.test(angaben.version || '')) {
      SUITE.fehlerMerken('Ungültige modul.js in ' + ordner);
      return;
    }
    SUITE.module[angaben.id] = Object.assign({ ordner }, angaben);
  };

  /* -------------------------------------------------------------------
     Navigation zwischen Startoberfläche und Apps
     - Die Startoberfläche öffnet eine Vollbild-App mit location.replace():
       Die neue Seite ersetzt die alte, es entsteht kein "Zurück"-Verlauf.
     - Angehängt wird "?von=start". Daran erkennt die App, dass sie zur
       Startoberfläche zurückkehren soll.
     - Wurde die App direkt gestartet (z. B. per Startbefehl im Kiosk),
       versucht "Zurück" zuerst, das Fenster zu schließen. Klappt das nicht,
       geht es zur Startoberfläche.
     ------------------------------------------------------------------- */
  SUITE.vonStart = new URLSearchParams(location.search).get('von') === 'start';

  SUITE.appStarten = function (modul) {
    location.replace(modul.ordner + modul.datei + '?von=start');
  };

  SUITE.zurueckZurStart = function () {
    if (SUITE.vonStart) { location.replace(SUITE.startSeite); return; }
    window.close();
    // Ist die Seite eine halbe Sekunde später noch da, ging Schließen nicht.
    setTimeout(() => location.replace(SUITE.startSeite), 500);
  };

  /* -------------------------------------------------------------------
     Ton – ein Hauptregler für alle Apps
     Die Apps erzeugen ihre Klänge selbst mit der Web-Audio-Schnittstelle
     (AudioContext). Damit Ton an/aus und Lautstärke überall wirken, ohne
     jede App umzubauen, tauschen wir AudioContext gegen eine eigene
     Variante aus:
       App-Klang → [unser Hauptregler] → Lautsprecher
     Fragt eine App nach "ctx.destination" (dem Lautsprecher), bekommt sie
     in Wahrheit unseren Hauptregler. Ihr Code bleibt unverändert.
     ------------------------------------------------------------------- */
  const alleRegler = [];
  const Original = window.AudioContext || window.webkitAudioContext;
  if (Original) {
    class SuiteAudioContext extends Original {
      constructor(...argumente) {
        super(...argumente);
        const regler = this.createGain();         // Lautstärkeregler
        regler.connect(super.destination);       // → echter Lautsprecher
        regler.gain.value = E.tonFaktor(SUITE.einstellungen);
        // Eigene Eigenschaft "destination" verdeckt die des Browsers
        Object.defineProperty(this, 'destination', { value: regler });
        alleRegler.push(regler);
      }
    }
    window.AudioContext = SuiteAudioContext;
    if (window.webkitAudioContext) window.webkitAudioContext = SuiteAudioContext;
  }

  SUITE.Ton = {
    get an() { return SUITE.einstellungen.ton.an; },
    get lautstaerke() { return SUITE.einstellungen.ton.lautstaerke; },
    get hoechstwert() { return SUITE.einstellungen.ton.hoechstwert; },
    // Neue Lautstärke auf alle vorhandenen Regler übertragen
    anwenden() {
      const f = E.tonFaktor(SUITE.einstellungen);
      alleRegler.forEach(r => { try { r.gain.value = f; } catch (e) { /* egal */ } });
    },
    umschalten() { this._aendern(t => { t.an = !t.an; }); },
    lauter() { this._aendern(t => { t.lautstaerke = Math.min(t.hoechstwert, t.lautstaerke + 10); t.an = true; }); },
    leiser() { this._aendern(t => { t.lautstaerke = Math.max(0, t.lautstaerke - 10); }); },
    _aendern(fn) {
      const neu = JSON.parse(JSON.stringify(SUITE.einstellungen));   // Kopie
      fn(neu.ton);
      SUITE.einstellungenSpeichern(neu);
    }
  };

  /* -------------------------------------------------------------------
     Ruhe erkennen: Hat seit X Minuten niemand den Tisch berührt?
     SUITE.ruhe(minuten, wennRuhig) ruft wennRuhig() einmal auf, sobald so
     lange keine Berührung (und keine Taste) kam. Danach beginnt die Zeit
     neu. minuten = 0 schaltet die Überwachung ab.
     ------------------------------------------------------------------- */
  let letzteEingabe = Date.now();
  const merken = () => { letzteEingabe = Date.now(); };
  ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(art =>
    document.addEventListener(art, merken, { capture: true, passive: true }));

  SUITE.ruhe = function (minuten, wennRuhig) {
    if (!(minuten > 0)) return;
    setInterval(() => {
      if (Date.now() - letzteEingabe >= minuten * 60000) {
        letzteEingabe = Date.now();
        wennRuhig();
      }
    }, 5000);
  };
  SUITE.sekundenSeitEingabe = () => (Date.now() - letzteEingabe) / 1000;

  /* -------------------------------------------------------------------
     Kleine Hilfen für die Anzeige
     ------------------------------------------------------------------- */
  // 1 % der kürzeren Bildschirmseite in Pixeln (wie die CSS-Einheit vmin)
  SUITE.vmin = () => Math.min(window.innerWidth, window.innerHeight) / 100;

  // Langes Drücken öffnet sonst das Kontextmenü (= Rechtsklick) – sperren
  document.addEventListener('contextmenu', e => e.preventDefault());
})();
