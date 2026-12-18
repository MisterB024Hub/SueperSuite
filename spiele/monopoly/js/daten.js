/* =====================================================================
   daten.js – ALLE Spieldaten an einer Stelle
   ---------------------------------------------------------------------
   Hier passt du Namen, Preise, Mieten, Farben und Kartentexte an.
   Die Spiellogik (logik.js) und die Anzeige (anzeige.js) lesen nur
   aus diesem Objekt – du musst dort nichts ändern, wenn du hier
   Namen oder Zahlen austauschst.

   WICHTIG beim Anpassen:
   - Die Reihenfolge der 40 Felder ist die Reihenfolge auf dem Brett
     (Feld 0 = Los, dann gegen den Uhrzeigersinn ... wie im Original).
   - "typ" und "gruppe" bitte nicht ändern, nur Name/Preise/Mieten.
   - Mieten bei Straßen: [ohne Haus, 1 Haus, 2, 3, 4 Häuser, Hotel]
   - Ein senkrechter Strich | im Namen ist eine mögliche Trennstelle
     für lange Namen auf dem Brett (z. B. 'Leucht|turm|platz').
     Er wird nirgends angezeigt. Kurze Namen brauchen keinen.
   ===================================================================== */

// Ein gemeinsames Objekt für das ganze Spiel. So kommen sich die
// Dateien nicht in die Quere (keine globalen Einzelvariablen).
window.MONO = window.MONO || {};

MONO.DATEN = {

  /* ---------- Grundregeln (Standard-Werte wie im Original) ---------- */
  regeln: {
    waehrung: '€',
    startgeld: 1500,      // Geld für jeden Spieler zu Beginn
    losGeld: 200,         // beim Überqueren von "Los"
    kaution: 50,          // aus dem Gefängnis freikaufen
    haeuserVorrat: 32,    // so viele Häuser hat die Bank insgesamt
    hotelsVorrat: 12,     // so viele Hotels hat die Bank insgesamt
    hypothekZins: 0.10    // 10 % Aufschlag beim Zurückzahlen
  },

  /* ---------- Farben der Straßengruppen ---------- */
  gruppen: {
    braun:     { farbe: '#955436', name: 'Braun' },
    hellblau:  { farbe: '#aae0fa', name: 'Hellblau' },
    pink:      { farbe: '#d93a96', name: 'Pink' },
    orange:    { farbe: '#f7941d', name: 'Orange' },
    rot:       { farbe: '#ed1b24', name: 'Rot' },
    gelb:      { farbe: '#fef200', name: 'Gelb' },
    gruen:     { farbe: '#1fb25a', name: 'Grün' },
    dunkelblau:{ farbe: '#0072bb', name: 'Dunkelblau' }
  },

  /* ---------- Spieler (Farbe = Name, erstmal) ---------- */
  spielerVorlagen: [
    { id: 'rot',  name: 'Rot',  farbe: '#d62828' },
    { id: 'blau', name: 'Blau', farbe: '#1d4ed8' },
    { id: 'gruen',name: 'Grün', farbe: '#15803d' },
    { id: 'gelb', name: 'Gelb', farbe: '#eab308' },
    { id: 'lila', name: 'Lila', farbe: '#7e22ce' },
    { id: 'tuerkis', name: 'Türkis', farbe: '#0891b2' }
  ],

  /* ---------- Die 40 Felder ---------- */
  felder: [
    { typ: 'los',          name: 'Los' },
    { typ: 'strasse', gruppe: 'braun',     name: 'Mühlen|weg',       preis: 60,  haus: 50,  miete: [2, 10, 30, 90, 160, 250] },
    { typ: 'gemeinschaft', name: 'Gemeinschafts|feld' },
    { typ: 'strasse', gruppe: 'braun',     name: 'Bach|straße',      preis: 60,  haus: 50,  miete: [4, 20, 60, 180, 320, 450] },
    { typ: 'steuer',       name: 'Einkommen|steuer', betrag: 200 },
    { typ: 'bahnhof',      name: 'Nord|bahnhof',      preis: 200, miete: [25, 50, 100, 200] },
    { typ: 'strasse', gruppe: 'hellblau',  name: 'Feldweg',         preis: 100, haus: 50,  miete: [6, 30, 90, 270, 400, 550] },
    { typ: 'ereignis',     name: 'Ereignis|feld' },
    { typ: 'strasse', gruppe: 'hellblau',  name: 'Wiesen|straße',    preis: 100, haus: 50,  miete: [6, 30, 90, 270, 400, 550] },
    { typ: 'strasse', gruppe: 'hellblau',  name: 'Wald|allee',       preis: 120, haus: 50,  miete: [8, 40, 100, 300, 450, 600] },

    { typ: 'gefaengnis',   name: 'Gefängnis' },
    { typ: 'strasse', gruppe: 'pink',      name: 'Hafen|straße',     preis: 140, haus: 100, miete: [10, 50, 150, 450, 625, 750] },
    { typ: 'werk',         name: 'Elektri|zitäts|werk', preis: 150 },
    { typ: 'strasse', gruppe: 'pink',      name: 'Kaiweg',          preis: 140, haus: 100, miete: [10, 50, 150, 450, 625, 750] },
    { typ: 'strasse', gruppe: 'pink',      name: 'Leucht|turm|platz', preis: 160, haus: 100, miete: [12, 60, 180, 500, 700, 900] },
    { typ: 'bahnhof',      name: 'Ost|bahnhof',       preis: 200, miete: [25, 50, 100, 200] },
    { typ: 'strasse', gruppe: 'orange',    name: 'Markt|gasse',      preis: 180, haus: 100, miete: [14, 70, 200, 550, 750, 950] },
    { typ: 'gemeinschaft', name: 'Gemeinschafts|feld' },
    { typ: 'strasse', gruppe: 'orange',    name: 'Rathaus|straße',   preis: 180, haus: 100, miete: [14, 70, 200, 550, 750, 950] },
    { typ: 'strasse', gruppe: 'orange',    name: 'Dom|platz',        preis: 200, haus: 100, miete: [16, 80, 220, 600, 800, 1000] },

    { typ: 'frei',         name: 'Frei Parken' },
    { typ: 'strasse', gruppe: 'rot',       name: 'Rosenweg',        preis: 220, haus: 150, miete: [18, 90, 250, 700, 875, 1050] },
    { typ: 'ereignis',     name: 'Ereignis|feld' },
    { typ: 'strasse', gruppe: 'rot',       name: 'Tulpen|allee',     preis: 220, haus: 150, miete: [18, 90, 250, 700, 875, 1050] },
    { typ: 'strasse', gruppe: 'rot',       name: 'Lilien|platz',     preis: 240, haus: 150, miete: [20, 100, 300, 750, 925, 1100] },
    { typ: 'bahnhof',      name: 'Süd|bahnhof',       preis: 200, miete: [25, 50, 100, 200] },
    { typ: 'strasse', gruppe: 'gelb',      name: 'Sonnen|straße',    preis: 260, haus: 150, miete: [22, 110, 330, 800, 975, 1150] },
    { typ: 'strasse', gruppe: 'gelb',      name: 'Sternweg',        preis: 260, haus: 150, miete: [22, 110, 330, 800, 975, 1150] },
    { typ: 'werk',         name: 'Wasser|werk',       preis: 150 },
    { typ: 'strasse', gruppe: 'gelb',      name: 'Mond|allee',       preis: 280, haus: 150, miete: [24, 120, 360, 850, 1025, 1200] },

    { typ: 'gehgefaengnis', name: 'Gehe ins Gefängnis' },
    { typ: 'strasse', gruppe: 'gruen',     name: 'Ahorn|straße',     preis: 300, haus: 200, miete: [26, 130, 390, 900, 1100, 1275] },
    { typ: 'strasse', gruppe: 'gruen',     name: 'Eichen|allee',     preis: 300, haus: 200, miete: [26, 130, 390, 900, 1100, 1275] },
    { typ: 'gemeinschaft', name: 'Gemeinschafts|feld' },
    { typ: 'strasse', gruppe: 'gruen',     name: 'Linden|platz',     preis: 320, haus: 200, miete: [28, 150, 450, 1000, 1200, 1400] },
    { typ: 'bahnhof',      name: 'West|bahnhof',      preis: 200, miete: [25, 50, 100, 200] },
    { typ: 'ereignis',     name: 'Ereignis|feld' },
    { typ: 'strasse', gruppe: 'dunkelblau', name: 'Seeblick',       preis: 350, haus: 200, miete: [35, 175, 500, 1100, 1300, 1500] },
    { typ: 'steuer',       name: 'Zusatz|steuer', betrag: 100 },
    { typ: 'strasse', gruppe: 'dunkelblau', name: 'Villen|hügel',    preis: 400, haus: 200, miete: [50, 200, 600, 1400, 1700, 2000] }
  ],

  /* ---------- Werke: Miete = Augenzahl × Faktor ---------- */
  werkFaktor: [4, 10],   // [ein Werk, beide Werke]

  /* ---------- Karten ----------
     Mögliche Aktionen (aktion):
       geld        betrag (+ bekommen, − zahlen)
       gehe        ziel (Feldnummer), über Los gibt es Geld
       naechster   art: 'bahnhof' | 'werk'
       zurueck     schritte
       gefaengnis  direkt ins Gefängnis
       freikarte   "Du kommst aus dem Gefängnis frei" (behalten)
       reparatur   haus, hotel (Kosten pro Gebäude)
       vonJedem    betrag (jeder Mitspieler zahlt dir)
       anJeden     betrag (du zahlst jedem Mitspieler)
  */
  karten: {
    ereignis: [
      { text: 'Rücke vor bis zum Villenhügel.',                                   aktion: 'gehe', ziel: 39 },
      { text: 'Rücke vor bis auf Los.',                                           aktion: 'gehe', ziel: 0 },
      { text: 'Rücke vor bis zum Lilienplatz. Kommst du über Los, ziehe 200 € ein.', aktion: 'gehe', ziel: 24 },
      { text: 'Rücke vor bis zur Hafenstraße. Kommst du über Los, ziehe 200 € ein.', aktion: 'gehe', ziel: 11 },
      { text: 'Rücke vor bis zum nächsten Bahnhof. Gehört er einem Mitspieler, zahle die doppelte Miete.', aktion: 'naechster', art: 'bahnhof' },
      { text: 'Rücke vor bis zum nächsten Bahnhof. Gehört er einem Mitspieler, zahle die doppelte Miete.', aktion: 'naechster', art: 'bahnhof' },
      { text: 'Rücke vor bis zum nächsten Werk. Gehört es einem Mitspieler, würfle und zahle das Zehnfache der Augenzahl.', aktion: 'naechster', art: 'werk' },
      { text: 'Die Bank zahlt dir eine Dividende von 50 €.',                      aktion: 'geld', betrag: 50 },
      { text: 'Du kommst aus dem Gefängnis frei. Behalte diese Karte, bis du sie brauchst.', aktion: 'freikarte' },
      { text: 'Gehe 3 Felder zurück.',                                            aktion: 'zurueck', schritte: 3 },
      { text: 'Gehe direkt ins Gefängnis. Gehe nicht über Los.',                  aktion: 'gefaengnis' },
      { text: 'Renoviere deine Gebäude: Zahle 25 € pro Haus und 100 € pro Hotel.', aktion: 'reparatur', haus: 25, hotel: 100 },
      { text: 'Strafzettel wegen zu schnellen Fahrens: Zahle 15 €.',              aktion: 'geld', betrag: -15 },
      { text: 'Mache einen Ausflug zum Nordbahnhof. Kommst du über Los, ziehe 200 € ein.', aktion: 'gehe', ziel: 5 },
      { text: 'Du wurdest zum Vorsitzenden gewählt. Zahle jedem Mitspieler 50 €.', aktion: 'anJeden', betrag: 50 },
      { text: 'Dein Bausparvertrag wird fällig. Ziehe 150 € ein.',                aktion: 'geld', betrag: 150 }
    ],
    gemeinschaft: [
      { text: 'Rücke vor bis auf Los.',                                           aktion: 'gehe', ziel: 0 },
      { text: 'Bankirrtum zu deinen Gunsten: Ziehe 200 € ein.',                   aktion: 'geld', betrag: 200 },
      { text: 'Arztkosten: Zahle 50 €.',                                          aktion: 'geld', betrag: -50 },
      { text: 'Du verkaufst Aktien und erhältst 50 €.',                           aktion: 'geld', betrag: 50 },
      { text: 'Du kommst aus dem Gefängnis frei. Behalte diese Karte, bis du sie brauchst.', aktion: 'freikarte' },
      { text: 'Gehe direkt ins Gefängnis. Gehe nicht über Los.',                  aktion: 'gefaengnis' },
      { text: 'Dein Urlaubsgeld wird ausgezahlt: Ziehe 100 € ein.',               aktion: 'geld', betrag: 100 },
      { text: 'Steuerrückzahlung: Ziehe 20 € ein.',                               aktion: 'geld', betrag: 20 },
      { text: 'Du hast Geburtstag! Jeder Mitspieler schenkt dir 10 €.',           aktion: 'vonJedem', betrag: 10 },
      { text: 'Deine Lebensversicherung wird fällig: Ziehe 100 € ein.',           aktion: 'geld', betrag: 100 },
      { text: 'Krankenhausrechnung: Zahle 100 €.',                                aktion: 'geld', betrag: -100 },
      { text: 'Schulgeld: Zahle 50 €.',                                           aktion: 'geld', betrag: -50 },
      { text: 'Beratungshonorar: Ziehe 25 € ein.',                                aktion: 'geld', betrag: 25 },
      { text: 'Straßenausbesserung: Zahle 40 € pro Haus und 115 € pro Hotel.',    aktion: 'reparatur', haus: 40, hotel: 115 },
      { text: 'Zweiter Preis im Schönheitswettbewerb: Ziehe 10 € ein.',           aktion: 'geld', betrag: 10 },
      { text: 'Du erbst 100 €.',                                                  aktion: 'geld', betrag: 100 }
    ]
  }
};
