/* =====================================================================
   konfiguration.js – WAS auf der Startoberfläche liegt
   ---------------------------------------------------------------------
   Hier wird festgelegt, welche Bälle es gibt und was in den Ordnern
   steckt. Wer ein neues Spiel oder eine neue App hinzufügt:
     1. Modulordner mit modul.js anlegen (Vorlage: spiele/monopoly/modul.js)
     2. Den Ordner unten in "module" eintragen
     3. Die ID in einen Ordner (z. B. "spiele") oder als eigenen Ball eintragen
   Ausblenden einzelner Bälle geht ohne Code im Admin-Bereich.

   Ein Ball ist entweder
     - ein ORDNER:      { id, name, farbe, symbol, ordner: [Modul-IDs] }
     - eine APP:        { id, app: 'Modul-ID' }  (Name, Farbe, Symbol aus modul.js)
     - ein PLATZHALTER: { id, name, farbe, symbol, platzhalter: 'Text' }
                        für Apps, die es noch nicht gibt
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE;

  // Selbst gezeichnete Symbole (SVG, 100 × 100)
  const SYMBOLE = {
    spiele: '<svg viewBox="0 0 100 100"><rect x="18" y="18" width="64" height="64" rx="12" fill="#fff"/><g fill="#d62828"><circle cx="35" cy="35" r="7"/><circle cx="65" cy="35" r="7"/><circle cx="50" cy="50" r="7"/><circle cx="35" cy="65" r="7"/><circle cx="65" cy="65" r="7"/></g></svg>',
    werkzeuge: '<svg viewBox="0 0 100 100"><path d="M70 18a16 16 0 0 0-19 20L22 67a7 7 0 0 0 10 10l29-29a16 16 0 0 0 20-19l-10 10-9-2-2-9z" fill="#fff"/></svg>',
    whiteboard: '<svg viewBox="0 0 100 100"><rect x="20" y="22" width="60" height="48" rx="5" fill="#fff"/><path d="M30 58c8-14 14 6 22-8s12 2 18-6" stroke="#1d4ed8" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 78h20" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>',
    // Daily: Kalenderblatt mit Stern (= jeden Tag etwas Neues)
    daily: '<svg viewBox="0 0 100 100"><rect x="20" y="24" width="60" height="56" rx="7" fill="#fff"/><rect x="20" y="24" width="60" height="15" rx="7" fill="#d9f2dd"/><path d="M34 18v14M66 18v14" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M50 46l4.7 9.5 10.5 1.5-7.6 7.4 1.8 10.4L50 70l-9.4 4.8 1.8-10.4-7.6-7.4 10.5-1.5z" fill="#2f8f3e"/></svg>',
    info: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="#fff"/><circle cx="50" cy="36" r="5" fill="#b7791f"/><rect x="45" y="46" width="10" height="24" rx="4" fill="#b7791f"/></svg>'
  };

  SUITE.START_KONFIGURATION = {
    /* Alle Modulordner (relativ zum Hauptordner). Von jedem wird die
       modul.js geladen → Name, Version, Symbol … Auch Module, die auf
       keinem Ball liegen (gemeinsam, start), stehen hier, damit der
       Admin-Bereich ihre Version anzeigt. */
    module: [
      'gemeinsam',
      'start',
      'spiele/monopoly',
      'spiele/schach',
      'spiele/kicker',
      'spiele/tageswort',
      'werkzeuge/touchtest',
      'werkzeuge/bausteintest',
      'apps/uhr'
    ],

    baelle: [
      { id: 'spiele', name: 'Spiele', farbe: '#d62828', symbol: SYMBOLE.spiele,
        ordner: ['monopoly', 'schach', 'kicker'] },
      // Daily: Spiele, die sich jeden Tag ändern (tägliches Rätsel)
      { id: 'daily', name: 'Daily', farbe: '#2f8f3e', symbol: SYMBOLE.daily,
        ordner: ['tageswort'] },
      { id: 'werkzeuge', name: 'Werkzeuge', farbe: '#4a5568', symbol: SYMBOLE.werkzeuge,
        ordner: ['touchtest', 'bausteintest'] },
      { id: 'uhr', app: 'uhr' },
      { id: 'whiteboard', name: 'Whiteboard', farbe: '#1d4ed8', symbol: SYMBOLE.whiteboard,
        platzhalter: 'Hier entsteht ein Whiteboard: mit mehreren Fingern gleichzeitig zeichnen und schreiben.' },
      { id: 'info', name: 'Info', farbe: '#b7791f', symbol: SYMBOLE.info,
        platzhalter: 'Hier entstehen Infos für den Gemeinschaftsraum: Termine, Speiseplan, Ansprechpartner.' }
    ]
  };
})();
