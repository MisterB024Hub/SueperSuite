/* =====================================================================
   einstellungen.js – Einstellungen der ganzen Suite prüfen
   ---------------------------------------------------------------------
   Diese Datei kennt KEINE Anzeige und KEINEN Speicher. Sie beantwortet
   nur eine Frage: "Sind diese Einstellungen gültig?" – und repariert sie,
   wenn nicht. Deshalb lässt sie sich mit Node testen
   (tests/start_logik_test.js).

   Wer benutzt sie?
   - basis.js lädt die Einstellungen aus dem Browser-Speicher und schickt
     sie hier durch pruefen(). Was kaputt ist, wird durch den Standardwert
     ersetzt. So kann ein verdorbener Speicher die Suite nie lahmlegen.
   - Der Admin-Bereich prüft damit jede Eingabe vor dem Speichern.

   Aufbau der Einstellungen (Version 1):
     ton:    an (ja/nein), lautstaerke (Nutzer, 0–100), gesamt (Admin,
             0–100), hoechstwert (Admin: so laut dürfen Nutzer höchstens)
     ruhe:   startMinuten (Startoberfläche: offene Fenster schließen),
             appMinuten (App: zurück zur Startoberfläche); 0 = aus
     baelle: groesse (in % der kürzeren Bildschirmseite), tempo
             (Treiben, 0 = stillstehend), versteckt (Liste von Ball-IDs)
     pin:    Prüfsumme der Admin-PIN (nicht die PIN selbst)
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE = window.SUITE || {};

  // Ändert sich der Aufbau so, dass alte gespeicherte Einstellungen nicht
  // mehr passen, wird diese Zahl erhöht. Alte Stände werden dann verworfen.
  const VERSION = 1;

  /* Prüfsumme für die PIN (Verfahren "FNV-1a", 32 Bit).
     WICHTIG: Das ist KEINE echte Verschlüsselung. Es verhindert nur, dass
     die PIN im Klartext im Browser-Speicher steht. Wer an den PC mit
     Tastatur kommt, ist ohnehin Admin. */
  function pinPruefsumme(pin) {
    const text = 'suite-pin:' + String(pin);
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;   // >>> 0 = als positive 32-Bit-Zahl
    }
    return h.toString(16).padStart(8, '0');
  }

  // Die Standardwerte. Jede Seite bekommt eine eigene Kopie (standard()),
  // damit niemand aus Versehen die Vorlage verändert.
  function standard() {
    return {
      version: VERSION,
      ton: { an: true, lautstaerke: 70, gesamt: 100, hoechstwert: 100 },
      ruhe: { startMinuten: 5, appMinuten: 30 },
      baelle: { groesse: 15, tempo: 1, versteckt: [] },
      pin: pinPruefsumme('1234')
    };
  }

  // Grenzen für Zahlen: [kleinster Wert, größter Wert, nur ganze Zahlen?]
  const GRENZEN = {
    'ton.lautstaerke': [0, 100, true],
    'ton.gesamt': [0, 100, true],
    'ton.hoechstwert': [0, 100, true],
    'ruhe.startMinuten': [0, 120, true],
    'ruhe.appMinuten': [0, 240, true],
    'baelle.groesse': [10, 22, false],
    'baelle.tempo': [0, 3, false]
  };

  /* Prüft eine Zahl. Ist sie gültig, kommt sie (auf die Grenzen begrenzt)
     zurück. Ist sie keine Zahl, kommt der Standardwert zurück und ein
     Hinweis landet in der Fehlerliste. */
  function zahl(wert, name, vorgabe, fehler) {
    const [min, max, ganz] = GRENZEN[name];
    if (typeof wert !== 'number' || !Number.isFinite(wert)) {
      if (wert !== undefined) fehler.push(name + ': keine Zahl');
      return vorgabe;
    }
    let w = Math.min(max, Math.max(min, wert));
    if (ganz) w = Math.round(w);
    if (w !== wert) fehler.push(name + ': auf ' + w + ' begrenzt');
    return w;
  }

  function wahrheitswert(wert, name, vorgabe, fehler) {
    if (typeof wert === 'boolean') return wert;
    if (wert !== undefined) fehler.push(name + ': nicht ja/nein');
    return vorgabe;
  }

  const istObjekt = x => x !== null && typeof x === 'object' && !Array.isArray(x);

  /* pruefen(roh) – Herzstück dieser Datei.
     Bekommt irgendetwas (auch Unsinn) und liefert IMMER gültige
     Einstellungen zurück:
       { werte: {...gültige Einstellungen...}, fehler: ['Hinweis', ...] }
     "fehler" ist leer, wenn alles in Ordnung war. */
  function pruefen(roh) {
    const s = standard();
    const fehler = [];
    if (!istObjekt(roh)) {
      if (roh !== undefined && roh !== null) fehler.push('Einstellungen unlesbar – Standard verwendet');
      return { werte: s, fehler };
    }
    if (roh.version !== VERSION) {
      fehler.push('Einstellungen aus anderer Version – Standard verwendet');
      return { werte: s, fehler };
    }

    const ton = istObjekt(roh.ton) ? roh.ton : {};
    s.ton.an = wahrheitswert(ton.an, 'ton.an', s.ton.an, fehler);
    s.ton.gesamt = zahl(ton.gesamt, 'ton.gesamt', s.ton.gesamt, fehler);
    s.ton.hoechstwert = zahl(ton.hoechstwert, 'ton.hoechstwert', s.ton.hoechstwert, fehler);
    s.ton.lautstaerke = zahl(ton.lautstaerke, 'ton.lautstaerke', s.ton.lautstaerke, fehler);
    // Nutzer dürfen nie lauter stellen als der Admin erlaubt
    if (s.ton.lautstaerke > s.ton.hoechstwert) {
      s.ton.lautstaerke = s.ton.hoechstwert;
      fehler.push('ton.lautstaerke: auf Höchstwert begrenzt');
    }

    const ruhe = istObjekt(roh.ruhe) ? roh.ruhe : {};
    s.ruhe.startMinuten = zahl(ruhe.startMinuten, 'ruhe.startMinuten', s.ruhe.startMinuten, fehler);
    s.ruhe.appMinuten = zahl(ruhe.appMinuten, 'ruhe.appMinuten', s.ruhe.appMinuten, fehler);

    const b = istObjekt(roh.baelle) ? roh.baelle : {};
    s.baelle.groesse = zahl(b.groesse, 'baelle.groesse', s.baelle.groesse, fehler);
    s.baelle.tempo = zahl(b.tempo, 'baelle.tempo', s.baelle.tempo, fehler);
    if (Array.isArray(b.versteckt)) {
      // Nur kurze Texte aus Buchstaben, Ziffern, - und _ (so sehen Ball-IDs aus)
      s.baelle.versteckt = b.versteckt.filter(id => typeof id === 'string' && /^[a-z0-9_-]{1,40}$/i.test(id));
      if (s.baelle.versteckt.length !== b.versteckt.length) fehler.push('baelle.versteckt: ungültige Einträge entfernt');
    } else if (b.versteckt !== undefined) fehler.push('baelle.versteckt: keine Liste');

    if (typeof roh.pin === 'string' && /^[0-9a-f]{8}$/.test(roh.pin)) s.pin = roh.pin;
    else if (roh.pin !== undefined) fehler.push('pin: ungültig – Standard-PIN gilt wieder');

    return { werte: s, fehler };
  }

  /* Wie laut ist es wirklich? 0 bis 1.
     Gesamtlautstärke (Admin) × Lautstärke (Nutzer); Ton aus = 0. */
  function tonFaktor(s) {
    if (!s.ton.an) return 0;
    return (s.ton.gesamt / 100) * (s.ton.lautstaerke / 100);
  }

  // Eine PIN ist gültig, wenn sie aus 4 bis 8 Ziffern besteht.
  const pinGueltig = pin => typeof pin === 'string' && /^[0-9]{4,8}$/.test(pin);

  SUITE.Einstellungen = { VERSION, standard, pruefen, tonFaktor, pinPruefsumme, pinGueltig };
})();
