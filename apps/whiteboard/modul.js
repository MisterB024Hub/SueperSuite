/* =====================================================================
   modul.js – Angaben zum Modul "Whiteboard" (App: Malbrett)
   ---------------------------------------------------------------------
   Zeichnen und Malen auf einem großen Blatt: Bleistift, Fineliner, Pinsel,
   Marker, Kreide, Spray, Radierer; Papier weiß/kariert/liniert/Tafel.
   Der Ball „Whiteboard“ auf der Startoberfläche öffnet direkt diese App.
   Regel (CLAUDE.md, „Versionsnummern“): Bei JEDER Änderung an
   malbrett.html oder dieser Datei die Version erhöhen und das Datum anpassen.

   Verlauf:
     1.0.0  2026-12-18  Malbrett aufgenommen, ersetzt den Platzhalter „Whiteboard“;
                        offline (ohne Google Fonts), Menüknopf, Speicher der Suite,
                        mehrere Finger gleichzeitig zeichnen
   ===================================================================== */
SUITE.modulAnmelden({
  id: 'whiteboard',
  name: 'Whiteboard',
  version: '1.0.0',
  datum: '2026-12-18',
  art: 'Malbrett · zeichnen und malen',
  oeffnen: 'vollbild',
  datei: 'malbrett.html',
  farbe: '#1d4ed8',
  // Symbol wie bisher beim Platzhalter: Tafel mit Kritzel-Linie
  symbol: '<svg viewBox="0 0 100 100"><rect x="20" y="22" width="60" height="48" rx="5" fill="#fff"/><path d="M30 58c8-14 14 6 22-8s12 2 18-6" stroke="#1d4ed8" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 78h20" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>',
  hilfe: 'Unten einen Stift und eine Farbe wählen, dann auf dem Blatt zeichnen. ' +
    'Oben: Papierart, Rückgängig, Wiederholen, Neues Blatt. Das Bild bleibt gespeichert.'
});
