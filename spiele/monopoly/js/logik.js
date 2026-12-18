/* =====================================================================
   logik.js – die Spielregeln
   ---------------------------------------------------------------------
   Diese Datei kennt KEINE Anzeige (kein HTML, kein CSS). Sie verwaltet
   nur den Spielstand und prüft jede Aktion auf Gültigkeit.

   So arbeitet sie mit der Anzeige zusammen:
   - Die Anzeige ruft eine Aktion auf, z. B.  spiel.wuerfeln(0)
   - Jede Aktion liefert zurück:
        { ok: true,  ereignisse: [...] }   → hat geklappt
        { ok: false, fehler: 'Text' }      → nicht erlaubt, nichts geändert
   - "ereignisse" ist eine Liste dessen, was passiert ist (Würfelwurf,
     Bewegung, Geld, Karte ...). Die Anzeige spielt sie als Animation ab.

   Sicherheit: Jede Aktion wird zuerst vollständig geprüft. Falls trotzdem
   mittendrin ein Fehler auftritt, wird der alte Spielstand wiederhergestellt.
   Der Spielstand bleibt dadurch immer gültig.
   ===================================================================== */

(function () {
  'use strict';

  const G = (typeof window !== 'undefined') ? window : globalThis;
  const MONO = G.MONO;
  const D = MONO.DATEN;
  const R = D.regeln;

  /* ---------- Konstanten ---------- */
  const BANK = -1;            // "Empfänger" Bank
  const ANZAHL_FELDER = D.felder.length;
  const MIN_SPIELER = 2, MAX_SPIELER = 6;
  const VERSION = 2;          // Version des Spielstands (für das Speichern)
                              // 2 (18.12.2026): bis 6 Spieler, neue Sitzplatz-Namen

  const PHASE = Object.freeze({
    WUERFELN: 'wuerfeln',           // aktiver Spieler muss würfeln
    KAUFEN: 'kaufen',               // freies Grundstück: kaufen oder nicht
    VERSTEIGERUNG: 'versteigerung', // alle bieten
    ZUGENDE: 'zugEnde',             // aktiver Spieler kann Zug beenden
    SCHULDEN: 'schulden',           // jemand muss erst Geld beschaffen
    ENDE: 'ende'                    // Spiel vorbei
  });

  /* ---------- Einmal vorberechnen: wo liegt was? ---------- */
  const IDX_GEFAENGNIS = D.felder.findIndex(f => f.typ === 'gefaengnis');
  const GRUPPEN = {};   // z. B. GRUPPEN.braun = [1, 3]
  const BAHNHOEFE = [];
  const WERKE = [];
  D.felder.forEach((f, i) => {
    if (f.typ === 'strasse') (GRUPPEN[f.gruppe] = GRUPPEN[f.gruppe] || []).push(i);
    else if (f.typ === 'bahnhof') BAHNHOEFE.push(i);
    else if (f.typ === 'werk') WERKE.push(i);
  });

  // Namen vorbereiten: "Leucht|turm|platz" → name "Leuchtturmplatz",
  // trenn "Leucht\u00ADturm\u00ADplatz" (weiches Trennzeichen für die Anzeige)
  D.felder.forEach(f => {
    const roh = String(f.name);
    f.trenn = roh.replace(/\|/g, '\u00AD');
    f.name = roh.replace(/\|/g, '');
  });

  // Daten einmal grob prüfen – Tippfehler in daten.js fallen so sofort auf.
  (function datenPruefen() {
    if (ANZAHL_FELDER !== 40) throw new Error('daten.js: Es müssen genau 40 Felder sein.');
    if (IDX_GEFAENGNIS < 0) throw new Error('daten.js: Feld "gefaengnis" fehlt.');
    D.felder.forEach((f, i) => {
      if (f.typ === 'strasse' && (!Array.isArray(f.miete) || f.miete.length !== 6 || !(f.preis > 0) || !(f.haus > 0)))
        throw new Error('daten.js: Straße ' + i + ' (' + f.name + ') hat ungültige Preise/Mieten.');
      if (f.typ === 'bahnhof' && (!Array.isArray(f.miete) || f.miete.length !== BAHNHOEFE.length || !(f.preis > 0)))
        throw new Error('daten.js: Bahnhof ' + i + ' hat ungültige Mieten.');
    });
  })();

  function istKaufbar(feld) {
    const t = D.felder[feld].typ;
    return t === 'strasse' || t === 'bahnhof' || t === 'werk';
  }
  // Rechnen in ganzen Zahlen (Prozent), damit keine Rundungsfehler entstehen:
  // 200 * 1.1 ergäbe in JavaScript 220.00000000000003 → aufgerundet 221.
  const ZINS_PROZENT = Math.round(R.hypothekZins * 100);
  function hypothekWert(feld) { return Math.floor(D.felder[feld].preis / 2); }
  function zinsBetrag(feld) { return Math.ceil(hypothekWert(feld) * ZINS_PROZENT / 100); }
  function abloeseBetrag(feld) { return hypothekWert(feld) + zinsBetrag(feld); }
  function istGanzzahl(n) { return Number.isInteger(n) && n >= 0; }

  /* ---------- Zufall (fair, wenn möglich über crypto) ---------- */
  function standardZufall() {
    if (G.crypto && G.crypto.getRandomValues) {
      const a = new Uint32Array(1);
      G.crypto.getRandomValues(a);
      return a[0] / 4294967296;     // Zahl von 0 bis unter 1
    }
    return Math.random();
  }
  function mischen(liste, zufall) {          // Fisher-Yates
    for (let i = liste.length - 1; i > 0; i--) {
      const j = Math.floor(zufall() * (i + 1));
      [liste[i], liste[j]] = [liste[j], liste[i]];
    }
    return liste;
  }

  /* =====================================================================
     Die Klasse Spiel
     ===================================================================== */
  class Spiel {

    /* z = kompletter Spielstand (nur einfache Daten → lässt sich speichern) */
    constructor(zustand, zufall) {
      this.z = zustand;
      this.zufall = zufall || standardZufall;
      this.ev = [];
    }

    /* ---------- Neues Spiel ----------
       einst:       { freiParkenTopf, doppeltLos, versteigerung, zeitlimitMin }
       teilnehmer:  [{ id, name, farbe, sitz }]  (2 bis 6)
       sitz = Sitzplatz am Tisch (z. B. 'oben-links'); jeder Platz nur einmal.
       Welche Plätze es gibt, weiß die Logik nicht – das ist Sache der Anzeige. */
    static neu(einst, teilnehmer, zufall) {
      if (!Array.isArray(teilnehmer) || teilnehmer.length < MIN_SPIELER || teilnehmer.length > MAX_SPIELER)
        throw new Error('Es werden ' + MIN_SPIELER + ' bis ' + MAX_SPIELER + ' Spieler benötigt.');
      const fehler = Spiel._pruefeTeilnehmer(teilnehmer);
      if (fehler) throw new Error(fehler);
      const zf = zufall || standardZufall;
      const zeit = Number(einst && einst.zeitlimitMin) || 0;
      const z = {
        version: VERSION,
        einstellungen: {
          freiParkenTopf: !!(einst && einst.freiParkenTopf),
          doppeltLos: !!(einst && einst.doppeltLos),
          versteigerung: !(einst && einst.versteigerung === false), // Standard: an
          zeitlimitMin: zeit > 0 ? zeit : 0
        },
        spieler: teilnehmer.map(t => ({
          id: String(t.id), name: String(t.name), farbe: String(t.farbe), sitz: String(t.sitz),
          geld: R.startgeld, pos: 0,
          gefaengnis: false, versuche: 0,
          freikarten: [],            // [{ stapel, id }]
          bankrott: false
        })),
        // pro Feld: null (nicht kaufbar) oder { b: Besitzer (-1 = Bank), h: Häuser (5 = Hotel), hyp: Hypothek }
        besitz: D.felder.map((f, i) => istKaufbar(i) ? { b: BANK, h: 0, hyp: false } : null),
        aktiv: 0,
        phase: PHASE.WUERFELN,
        pasch: 0,                    // Pasch-Zähler im aktuellen Zug
        nochmal: false,              // nach einem Pasch nochmal würfeln
        letzterWurf: null,
        vorrat: { haeuser: R.haeuserVorrat, hotels: R.hotelsVorrat },
        topf: 0,                     // Frei-Parken-Topf (Hausregel)
        stapel: {
          ereignis: mischen(D.karten.ereignis.map((k, i) => i), zf),
          gemeinschaft: mischen(D.karten.gemeinschaft.map((k, i) => i), zf)
        },
        ausstehend: null,            // { feld } – Kaufentscheidung offen
        versteigerung: null,         // { feld, gebot, bieter, aktive: [...] }
        schulden: [],                // [{ von, an, betrag, text, topf }]
        nachSchulden: null,          // Phase, die nach dem Bezahlen weitergeht
        handel: null,                // offenes Handelsangebot
        restZeitMs: zeit > 0 ? zeit * 60000 : null,
        zeitAbgelaufen: false,
        rangliste: null,
        zug: 1
      };
      return new Spiel(z, zf);
    }

    /* ---------- Gespeicherten Stand laden (mit Prüfung) ---------- */
    static laden(daten, zufall) {
      const z = (typeof daten === 'string') ? JSON.parse(daten) : daten;
      const fehler = Spiel._pruefeZustand(z);
      if (fehler) throw new Error('Spielstand ungültig: ' + fehler);
      return new Spiel(z, zufall);
    }

    static _pruefeZustand(z) {
      if (!z || typeof z !== 'object') return 'kein Objekt';
      if (z.version !== VERSION) return 'falsche Version';
      if (!Array.isArray(z.spieler) || z.spieler.length < MIN_SPIELER || z.spieler.length > MAX_SPIELER) return 'Spieler';
      const tf = Spiel._pruefeTeilnehmer(z.spieler);
      if (tf) return tf;
      if (!Array.isArray(z.besitz) || z.besitz.length !== ANZAHL_FELDER) return 'Besitz';
      if (!Object.values(PHASE).includes(z.phase)) return 'Phase';
      if (!istGanzzahl(z.aktiv) || z.aktiv >= z.spieler.length) return 'aktiver Spieler';
      for (const s of z.spieler) {
        if (!Number.isFinite(s.geld) || !istGanzzahl(s.pos) || s.pos >= ANZAHL_FELDER) return 'Spielerdaten';
        if (!Array.isArray(s.freikarten)) return 'Freikarten';
      }
      for (let i = 0; i < ANZAHL_FELDER; i++) {
        const b = z.besitz[i];
        if (istKaufbar(i) !== (b !== null)) return 'Besitz Feld ' + i;
        if (b && (b.b < BANK || b.b >= z.spieler.length || !istGanzzahl(b.h) || b.h > 5)) return 'Besitz Feld ' + i;
      }
      if (!z.stapel || !Array.isArray(z.stapel.ereignis) || !Array.isArray(z.stapel.gemeinschaft)) return 'Kartenstapel';
      if (!Array.isArray(z.schulden)) return 'Schulden';
      return null;
    }

    /* Name, Farbe und Sitz jedes Spielers prüfen. Die Farbe landet später
       in einem style-Attribut – deshalb nur echte Farbcodes wie #1d4ed8.
       Liefert einen Fehlertext oder null. */
    static _pruefeTeilnehmer(liste) {
      const sitze = new Set();
      for (const t of liste) {
        if (!t || typeof t.name !== 'string' || !t.name.trim() || t.name.length > 30) return 'Spielername';
        if (typeof t.farbe !== 'string' || !/^#[0-9a-f]{6}$/i.test(t.farbe)) return 'Spielerfarbe';
        if (typeof t.sitz !== 'string' || !/^[a-z-]{1,20}$/.test(t.sitz) || sitze.has(t.sitz)) return 'Sitzplatz';
        sitze.add(t.sitz);
      }
      return null;
    }

    toJSON() { return this.z; }

    /* =================================================================
       Abfragen (für die Anzeige – ändern nichts)
       ================================================================= */
    get phase() { return this.z.phase; }
    get aktiv() { return this.z.aktiv; }
    spieler(i) { return this.z.spieler[i]; }
    besitzVon(feld) { return this.z.besitz[feld]; }

    /** Wer muss gerade Schulden bezahlen? (-1 = niemand) */
    schuldner() { return this.z.phase === PHASE.SCHULDEN && this.z.schulden.length ? this.z.schulden[0].von : -1; }
    aktuelleSchuld() { return this.z.phase === PHASE.SCHULDEN ? this.z.schulden[0] || null : null; }

    /** Darf Spieler i gerade bauen, verkaufen, Hypotheken verwalten? */
    darfVerwalten(i) {
      const z = this.z;
      if (z.phase === PHASE.SCHULDEN) return i === this.schuldner();
      if (z.handel) return false;
      return i === z.aktiv && [PHASE.WUERFELN, PHASE.KAUFEN, PHASE.ZUGENDE].includes(z.phase);
    }

    besitztGruppe(i, gruppe) { return GRUPPEN[gruppe].every(f => this.z.besitz[f].b === i); }
    felderVon(i) { return this.z.besitz.map((b, f) => (b && b.b === i) ? f : -1).filter(f => f >= 0); }

    anzahlGebaeude(i) {
      let haeuser = 0, hotels = 0;
      this.felderVon(i).forEach(f => {
        const h = this.z.besitz[f].h;
        if (h === 5) hotels++; else haeuser += h;
      });
      return { haeuser, hotels };
    }

    /** Gesamtvermögen: Bargeld + Grundstücke (mit Hypothek: halber Wert) + Gebäude */
    vermoegen(i) {
      const s = this.z.spieler[i];
      if (s.bankrott) return 0;
      let summe = s.geld;
      this.felderVon(i).forEach(f => {
        const b = this.z.besitz[f], fd = D.felder[f];
        summe += b.hyp ? fd.preis - hypothekWert(f) : fd.preis;
        if (fd.typ === 'strasse') summe += b.h * fd.haus;
      });
      return summe;
    }

    /** Miete, die auf diesem Feld gerade fällig wäre (ohne Karten-Sonderfälle) */
    miete(feld, augen) {
      const b = this.z.besitz[feld], fd = D.felder[feld];
      if (!b || b.b === BANK || b.hyp) return 0;
      if (fd.typ === 'strasse') {
        if (b.h > 0) return fd.miete[b.h];
        return fd.miete[0] * (this.besitztGruppe(b.b, fd.gruppe) ? 2 : 1);
      }
      if (fd.typ === 'bahnhof') {
        const n = BAHNHOEFE.filter(f => this.z.besitz[f].b === b.b).length;
        return fd.miete[n - 1];
      }
      if (fd.typ === 'werk') {
        const n = WERKE.filter(f => this.z.besitz[f].b === b.b).length;
        return D.werkFaktor[n - 1] * (augen || 0);
      }
      return 0;
    }

    /* ---------- Prüfungen fürs Verwalten (null = erlaubt, sonst Grund) ---------- */
    pruefeBauen(i, feld) {
      const z = this.z, b = z.besitz[feld], fd = D.felder[feld];
      if (!this.darfVerwalten(i)) return 'Du kannst gerade nicht bauen.';
      if (z.phase === PHASE.SCHULDEN) return 'Erst die Schulden bezahlen.';
      if (!b || fd.typ !== 'strasse') return 'Hier kann man nicht bauen.';
      if (b.b !== i) return 'Die Straße gehört dir nicht.';
      if (!this.besitztGruppe(i, fd.gruppe)) return 'Dir gehören noch nicht alle Straßen dieser Farbe.';
      if (GRUPPEN[fd.gruppe].some(f => z.besitz[f].hyp)) return 'Eine Straße dieser Farbe hat eine Hypothek.';
      if (b.h >= 5) return 'Hier steht schon ein Hotel.';
      const min = Math.min(...GRUPPEN[fd.gruppe].map(f => z.besitz[f].h));
      if (b.h > min) return 'Gleichmäßig bauen: erst auf den anderen Straßen der Farbe.';
      if (b.h === 4 && z.vorrat.hotels < 1) return 'Die Bank hat keine Hotels mehr.';
      if (b.h < 4 && z.vorrat.haeuser < 1) return 'Die Bank hat keine Häuser mehr.';
      if (z.spieler[i].geld < fd.haus) return 'Nicht genug Geld.';
      return null;
    }
    pruefeVerkaufen(i, feld) {
      const z = this.z, b = z.besitz[feld], fd = D.felder[feld];
      if (!this.darfVerwalten(i)) return 'Du kannst gerade nicht verkaufen.';
      if (!b || fd.typ !== 'strasse' || b.b !== i) return 'Die Straße gehört dir nicht.';
      if (b.h === 0) return 'Hier steht kein Gebäude.';
      const max = Math.max(...GRUPPEN[fd.gruppe].map(f => z.besitz[f].h));
      if (b.h < max) return 'Gleichmäßig verkaufen: erst auf den anderen Straßen der Farbe.';
      if (b.h === 5 && z.vorrat.haeuser < 4) return 'Die Bank hat nicht genug Häuser, um das Hotel zu tauschen.';
      return null;
    }
    pruefeHypothek(i, feld) {
      const z = this.z, b = z.besitz[feld], fd = D.felder[feld];
      if (!this.darfVerwalten(i)) return 'Gerade nicht möglich.';
      if (!b || b.b !== i) return 'Das Grundstück gehört dir nicht.';
      if (b.hyp) return 'Hat schon eine Hypothek.';
      if (fd.typ === 'strasse' && GRUPPEN[fd.gruppe].some(f => z.besitz[f].h > 0))
        return 'Erst alle Gebäude dieser Farbe verkaufen.';
      return null;
    }
    pruefeAbloesen(i, feld) {
      const z = this.z, b = z.besitz[feld];
      if (!this.darfVerwalten(i)) return 'Gerade nicht möglich.';
      if (z.phase === PHASE.SCHULDEN) return 'Erst die Schulden bezahlen.';
      if (!b || b.b !== i) return 'Das Grundstück gehört dir nicht.';
      if (!b.hyp) return 'Keine Hypothek vorhanden.';
      if (z.spieler[i].geld < abloeseBetrag(feld)) return 'Nicht genug Geld.';
      return null;
    }

    /** Kann Spieler i gerade ein Handelsangebot starten? */
    pruefeHandelStart(i) {
      const z = this.z;
      if (z.handel) return 'Es läuft schon ein Handel.';
      if (i !== z.aktiv) return 'Nur wer am Zug ist, kann handeln.';
      if (z.phase !== PHASE.WUERFELN && z.phase !== PHASE.ZUGENDE) return 'Gerade nicht möglich.';
      if (z.spieler.filter(s => !s.bankrott).length < 2) return 'Kein Mitspieler da.';
      return null;
    }

    /** Darf dieses Grundstück gehandelt werden? (keine Gebäude in der Farbe) */
    istHandelbar(feld) {
      const fd = D.felder[feld];
      if (!istKaufbar(feld)) return false;
      if (fd.typ !== 'strasse') return true;
      return GRUPPEN[fd.gruppe].every(f => this.z.besitz[f].h === 0);
    }

    /* =================================================================
       Aktionen (ändern den Spielstand)
       ================================================================= */

    wuerfeln(i) {
      return this._aktion(() => {
        const z = this.z, s = z.spieler[i];
        if (z.phase !== PHASE.WUERFELN) return 'Gerade nicht würfeln.';
        if (i !== z.aktiv) return 'Du bist nicht am Zug.';
        if (z.handel) return 'Erst den Handel abschließen.';

        const w = [this._wuerfel(), this._wuerfel()];
        const summe = w[0] + w[1], pasch = w[0] === w[1];
        z.letzterWurf = w;
        this._e({ typ: 'wurf', spieler: i, w, pasch });

        if (s.gefaengnis) {
          if (pasch) {
            s.gefaengnis = false; s.versuche = 0; z.nochmal = false;
            this._e({ typ: 'info', spieler: i, text: 'Pasch! Du kommst aus dem Gefängnis.' });
            this._vorwaerts(i, summe);
            this._betrete(i, summe);
          } else {
            s.versuche++;
            if (s.versuche >= 3) {
              this._e({ typ: 'info', spieler: i, text: 'Dritter Versuch ohne Pasch: ' + R.kaution + ' € zahlen und ziehen.' });
              s.gefaengnis = false; s.versuche = 0;
              this._zahle(i, BANK, R.kaution, 'Kaution', true);
              this._vorwaerts(i, summe);
              this._betrete(i, summe);
            } else {
              this._e({ typ: 'info', spieler: i, text: 'Kein Pasch – du bleibst im Gefängnis (Versuch ' + s.versuche + ' von 3).' });
            }
            z.nochmal = false;
          }
        } else if (pasch && z.pasch + 1 >= 3) {
          z.pasch = 0;
          this._e({ typ: 'info', spieler: i, text: 'Dritter Pasch hintereinander – ab ins Gefängnis!' });
          this._insGefaengnis(i);
        } else {
          if (pasch) { z.pasch++; z.nochmal = true; } else { z.nochmal = false; }
          this._vorwaerts(i, summe);
          this._betrete(i, summe);
        }
        this._weiter();
      });
    }

    kaufen(i) {
      return this._aktion(() => {
        const z = this.z;
        if (z.phase !== PHASE.KAUFEN || i !== z.aktiv || !z.ausstehend) return 'Gerade nichts zu kaufen.';
        const feld = z.ausstehend.feld, fd = D.felder[feld];
        if (z.spieler[i].geld < fd.preis) return 'Nicht genug Geld.';
        z.spieler[i].geld -= fd.preis;
        z.besitz[feld].b = i;
        this._e({ typ: 'geld', spieler: i, betrag: -fd.preis, text: fd.name + ' gekauft' });
        this._e({ typ: 'ton', art: 'kauf' });
        z.ausstehend = null;
        this._weiter();
      });
    }

    /** Nicht kaufen → Versteigerung (falls eingestellt) */
    ablehnen(i) {
      return this._aktion(() => {
        const z = this.z;
        if (z.phase !== PHASE.KAUFEN || i !== z.aktiv || !z.ausstehend) return 'Gerade nichts zu entscheiden.';
        const feld = z.ausstehend.feld;
        if (z.einstellungen.versteigerung) {
          z.versteigerung = {
            feld, gebot: 0, bieter: BANK,
            aktive: z.spieler.map((s, k) => k).filter(k => !z.spieler[k].bankrott)
          };
          z.phase = PHASE.VERSTEIGERUNG;
          this._e({ typ: 'info', text: 'Versteigerung: ' + D.felder[feld].name });
        } else {
          z.ausstehend = null;
          this._weiter();
        }
      });
    }

    bieten(i, betrag) {
      return this._aktion(() => {
        const z = this.z, v = z.versteigerung;
        if (z.phase !== PHASE.VERSTEIGERUNG || !v) return 'Keine Versteigerung.';
        if (!v.aktive.includes(i)) return 'Du bist ausgestiegen.';
        if (v.bieter === i) return 'Du hast schon das höchste Gebot.';
        if (!Number.isInteger(betrag) || betrag <= v.gebot) return 'Das Gebot muss höher sein.';
        if (betrag > z.spieler[i].geld) return 'So viel Geld hast du nicht.';
        v.gebot = betrag; v.bieter = i;
        this._e({ typ: 'ton', art: 'gebot' });
        this._versteigerungPruefen();
      });
    }

    aussteigen(i) {
      return this._aktion(() => {
        const z = this.z, v = z.versteigerung;
        if (z.phase !== PHASE.VERSTEIGERUNG || !v) return 'Keine Versteigerung.';
        if (!v.aktive.includes(i)) return 'Du bist schon ausgestiegen.';
        if (v.bieter === i) return 'Du hast das höchste Gebot und kannst nicht aussteigen.';
        v.aktive = v.aktive.filter(k => k !== i);
        this._versteigerungPruefen();
      });
    }

    zugBeenden(i) {
      return this._aktion(() => {
        const z = this.z;
        if (z.phase !== PHASE.ZUGENDE || i !== z.aktiv) return 'Du kannst den Zug gerade nicht beenden.';
        if (z.handel) return 'Erst den Handel abschließen.';
        this._naechsterSpieler();
      });
    }

    kautionZahlen(i) {
      return this._aktion(() => {
        const z = this.z, s = z.spieler[i];
        if (z.phase !== PHASE.WUERFELN || i !== z.aktiv || !s.gefaengnis) return 'Gerade nicht möglich.';
        if (z.handel) return 'Erst den Handel abschließen.';
        if (s.geld < R.kaution) return 'Nicht genug Geld.';
        this._zahle(i, BANK, R.kaution, 'Kaution', true);
        s.gefaengnis = false; s.versuche = 0;
        this._e({ typ: 'info', spieler: i, text: 'Kaution bezahlt – jetzt würfeln.' });
      });
    }

    freikarteNutzen(i) {
      return this._aktion(() => {
        const z = this.z, s = z.spieler[i];
        if (z.phase !== PHASE.WUERFELN || i !== z.aktiv || !s.gefaengnis) return 'Gerade nicht möglich.';
        if (z.handel) return 'Erst den Handel abschließen.';
        if (!s.freikarten.length) return 'Du hast keine Freikarte.';
        const k = s.freikarten.pop();
        z.stapel[k.stapel].push(k.id);          // Karte zurück unter den Stapel
        s.gefaengnis = false; s.versuche = 0;
        this._e({ typ: 'info', spieler: i, text: 'Freikarte genutzt – jetzt würfeln.' });
      });
    }

    hausBauen(i, feld) {
      return this._aktion(() => {
        const f = this.pruefeBauen(i, feld); if (f) return f;
        const z = this.z, b = z.besitz[feld], fd = D.felder[feld];
        if (b.h === 4) { z.vorrat.hotels--; z.vorrat.haeuser += 4; } else { z.vorrat.haeuser--; }
        b.h++;
        z.spieler[i].geld -= fd.haus;
        this._e({ typ: 'geld', spieler: i, betrag: -fd.haus, text: (b.h === 5 ? 'Hotel' : 'Haus') + ' gebaut' });
        this._e({ typ: 'ton', art: 'bauen' });
      });
    }

    hausVerkaufen(i, feld) {
      return this._aktion(() => {
        const f = this.pruefeVerkaufen(i, feld); if (f) return f;
        const z = this.z, b = z.besitz[feld], fd = D.felder[feld];
        if (b.h === 5) { z.vorrat.hotels++; z.vorrat.haeuser -= 4; } else { z.vorrat.haeuser++; }
        b.h--;
        const erloes = Math.floor(fd.haus / 2);
        z.spieler[i].geld += erloes;
        this._e({ typ: 'geld', spieler: i, betrag: erloes, text: 'Gebäude verkauft' });
      });
    }

    hypothekAufnehmen(i, feld) {
      return this._aktion(() => {
        const f = this.pruefeHypothek(i, feld); if (f) return f;
        const z = this.z, wert = hypothekWert(feld);
        z.besitz[feld].hyp = true;
        z.spieler[i].geld += wert;
        this._e({ typ: 'geld', spieler: i, betrag: wert, text: 'Hypothek aufgenommen' });
      });
    }

    hypothekAbloesen(i, feld) {
      return this._aktion(() => {
        const f = this.pruefeAbloesen(i, feld); if (f) return f;
        const z = this.z, betrag = abloeseBetrag(feld);
        z.besitz[feld].hyp = false;
        z.spieler[i].geld -= betrag;
        this._e({ typ: 'geld', spieler: i, betrag: -betrag, text: 'Hypothek abgelöst' });
      });
    }

    /** Schulden bezahlen, sobald genug Bargeld da ist */
    schuldenBezahlen(i) {
      return this._aktion(() => {
        const z = this.z, s = this.aktuelleSchuld();
        if (!s || s.von !== i) return 'Du hast gerade keine Schulden.';
        if (z.spieler[i].geld < s.betrag) return 'Noch nicht genug Bargeld.';
        z.schulden.shift();
        this._ueberweise(i, s.an, s.betrag, s.text, s.topf);
        this._schuldenWeiter();
      });
    }

    /** Aufgeben, wenn die Schulden nicht bezahlt werden können */
    bankrottErklaeren(i) {
      return this._aktion(() => {
        const z = this.z, s = this.aktuelleSchuld();
        if (!s || s.von !== i) return 'Bankrott ist nur bei offenen Schulden möglich.';
        this._bankrott(i);
        this._schuldenWeiter();
      });
    }

    /* ---------- Handel ----------
       angebot = { an: Spielerindex,
                   gibt:    { geld, felder: [..], freikarten: Anzahl },
                   bekommt: { geld, felder: [..], freikarten: Anzahl } }
       "gibt" = was der Anbietende abgibt, "bekommt" = was er dafür will. */
    handelVorschlagen(i, angebot) {
      return this._aktion(() => {
        const f = this.pruefeHandelStart(i); if (f) return f;
        const a = this._normalisiereAngebot(i, angebot);
        const fehler = this._pruefeAngebot(a); if (fehler) return fehler;
        this.z.handel = a;
        this._e({ typ: 'info', spieler: a.an, text: this.z.spieler[i].name + ' macht dir ein Angebot.' });
      });
    }

    handelGegenangebot(i, angebot) {
      return this._aktion(() => {
        const h = this.z.handel;
        if (!h || h.an !== i) return 'Kein Angebot an dich.';
        const a = this._normalisiereAngebot(i, Object.assign({}, angebot, { an: h.von }));
        const fehler = this._pruefeAngebot(a); if (fehler) return fehler;
        this.z.handel = a;
        this._e({ typ: 'info', spieler: a.an, text: this.z.spieler[i].name + ' macht ein Gegenangebot.' });
      });
    }

    handelAnnehmen(i) {
      return this._aktion(() => {
        const z = this.z, h = z.handel;
        if (!h || h.an !== i) return 'Kein Angebot an dich.';
        const fehler = this._pruefeAngebot(h); if (fehler) return fehler;
        this._handelAusfuehren(h);
        z.handel = null;
        this._e({ typ: 'info', text: 'Handel abgeschlossen.' });
        this._e({ typ: 'ton', art: 'kauf' });
      });
    }

    handelAblehnen(i) {
      return this._aktion(() => {
        const h = this.z.handel;
        if (!h || (h.an !== i && h.von !== i)) return 'Kein Handel offen.';
        this.z.handel = null;
        this._e({ typ: 'info', spieler: h.von, text: h.an === i ? 'Angebot abgelehnt.' : 'Angebot zurückgezogen.' });
      });
    }

    /** Wird von der Anzeige jede Sekunde aufgerufen (nur bei Zeitlimit). */
    zeitTick(ms) {
      const z = this.z;
      if (z.restZeitMs === null || z.phase === PHASE.ENDE || z.zeitAbgelaufen) return false;
      z.restZeitMs = Math.max(0, z.restZeitMs - ms);
      if (z.restZeitMs === 0) { z.zeitAbgelaufen = true; return true; }
      return false;
    }

    /* =================================================================
       Interne Hilfsfunktionen
       ================================================================= */

    /** Führt eine Aktion "transaktionssicher" aus. */
    _aktion(fn) {
      const sicherung = JSON.stringify(this.z);
      this.ev = [];
      try {
        const fehler = fn();
        if (fehler) {
          this.z = JSON.parse(sicherung);
          return { ok: false, fehler, ereignisse: [] };
        }
        this._abschliessen();
        return { ok: true, ereignisse: this.ev };
      } catch (e) {
        this.z = JSON.parse(sicherung);
        if (G.console) console.error(e);
        return { ok: false, fehler: 'Interner Fehler: ' + e.message, ereignisse: [] };
      }
    }

    _e(ereignis) { this.ev.push(ereignis); }
    _wuerfel() { return 1 + Math.floor(this.zufall() * 6); }
    _aktive() { return this.z.spieler.map((s, k) => k).filter(k => !this.z.spieler[k].bankrott); }

    /** Nach jeder Aktion: offene Schulden haben Vorrang. */
    _abschliessen() {
      const z = this.z;
      if (z.phase !== PHASE.ENDE && z.schulden.length && z.phase !== PHASE.SCHULDEN) {
        z.nachSchulden = z.phase;
        z.phase = PHASE.SCHULDEN;
        this._e({ typ: 'info', spieler: z.schulden[0].von, text: 'Nicht genug Bargeld – verkaufe Häuser oder nimm Hypotheken auf.' });
      }
    }

    /** Welche Phase kommt nach dem Ziehen? */
    _weiter() {
      const z = this.z;
      if (z.phase === PHASE.ENDE) return;
      if (z.ausstehend) z.phase = PHASE.KAUFEN;
      else if (z.nochmal && !z.spieler[z.aktiv].gefaengnis && !z.spieler[z.aktiv].bankrott) z.phase = PHASE.WUERFELN;
      else z.phase = PHASE.ZUGENDE;
    }

    _naechsterSpieler() {
      const z = this.z;
      const aktive = this._aktive();
      if (aktive.length <= 1 || z.zeitAbgelaufen) { this._spielEnde(); return; }
      let n = z.aktiv;
      do { n = (n + 1) % z.spieler.length; } while (z.spieler[n].bankrott);
      z.aktiv = n;
      z.pasch = 0; z.nochmal = false; z.ausstehend = null;
      z.phase = PHASE.WUERFELN;
      z.zug++;
      this._e({ typ: 'amZug', spieler: n });
    }

    _spielEnde() {
      const z = this.z;
      z.phase = PHASE.ENDE;
      z.handel = null; z.versteigerung = null; z.ausstehend = null;
      z.rangliste = z.spieler.map((s, k) => ({ spieler: k, vermoegen: this.vermoegen(k), bankrott: s.bankrott }))
        .sort((a, b) => (a.bankrott - b.bankrott) || (b.vermoegen - a.vermoegen));
      this._e({ typ: 'ende' });
    }

    _geld(i, betrag, text) {
      this.z.spieler[i].geld += betrag;
      this._e({ typ: 'geld', spieler: i, betrag, text });
    }

    /** Geld direkt überweisen (Bargeld muss reichen). */
    _ueberweise(von, an, betrag, text, zumTopf) {
      const z = this.z;
      z.spieler[von].geld -= betrag;
      this._e({ typ: 'geld', spieler: von, betrag: -betrag, text });
      if (an === BANK) {
        if (zumTopf && z.einstellungen.freiParkenTopf) z.topf += betrag;
      } else if (z.spieler[an].bankrott) {
        // Empfänger ist inzwischen ausgeschieden → Geld geht an die Bank
      } else {
        z.spieler[an].geld += betrag;
        this._e({ typ: 'geld', spieler: an, betrag, text });
      }
    }

    /** Zahlen – wenn das Bargeld nicht reicht, entsteht eine Schuld. */
    _zahle(von, an, betrag, text, zumTopf) {
      if (betrag <= 0) return;
      const z = this.z;
      const hatSchon = z.schulden.some(s => s.von === von);
      if (!hatSchon && z.spieler[von].geld >= betrag) this._ueberweise(von, an, betrag, text, zumTopf);
      else z.schulden.push({ von, an, betrag, text, topf: !!zumTopf });
    }

    /** Nach Bezahlen/Bankrott: nächste Schuld oder zurück ins Spiel. */
    _schuldenWeiter() {
      const z = this.z;
      // Schulden automatisch begleichen, wenn das Bargeld inzwischen reicht
      while (z.schulden.length && z.spieler[z.schulden[0].von].geld >= z.schulden[0].betrag) {
        const s = z.schulden.shift();
        this._ueberweise(s.von, s.an, s.betrag, s.text, s.topf);
      }
      if (z.schulden.length) return;            // weiter in Phase SCHULDEN
      const zurueck = z.nachSchulden || PHASE.ZUGENDE;
      z.nachSchulden = null;
      if (this._aktive().length <= 1) { this._spielEnde(); return; }
      if (z.spieler[z.aktiv].bankrott) { this._naechsterSpieler(); return; }
      z.phase = zurueck;
    }

    _bankrott(i) {
      const z = this.z, s = z.spieler[i];
      const meine = z.schulden.filter(x => x.von === i);
      const glaeubiger = meine.length && meine.every(x => x.an === meine[0].an) ? meine[0].an : BANK;
      const empfaenger = (glaeubiger !== BANK && !z.spieler[glaeubiger].bankrott) ? glaeubiger : BANK;

      // 1) Alle Gebäude gehen zum halben Preis an die Bank zurück
      this.felderVon(i).forEach(f => {
        const b = z.besitz[f], fd = D.felder[f];
        if (b.h > 0) {
          s.geld += Math.floor(fd.haus / 2) * b.h;
          if (b.h === 5) z.vorrat.hotels++; else z.vorrat.haeuser += b.h;
          b.h = 0;
        }
      });
      // 2) Besitz an den Gläubiger oder zurück an die Bank
      this.felderVon(i).forEach(f => {
        const b = z.besitz[f];
        if (empfaenger === BANK) { b.b = BANK; b.hyp = false; }
        else b.b = empfaenger;
      });
      // 3) Bargeld und Freikarten
      if (empfaenger !== BANK) {
        if (s.geld > 0) this._geld(empfaenger, s.geld, 'Besitz von ' + s.name);
        z.spieler[empfaenger].freikarten.push(...s.freikarten);
      } else {
        s.freikarten.forEach(k => z.stapel[k.stapel].push(k.id));
      }
      s.freikarten = [];
      s.geld = 0; s.gefaengnis = false; s.versuche = 0;
      s.bankrott = true;
      z.schulden = z.schulden.filter(x => x.von !== i);
      if (z.handel && (z.handel.von === i || z.handel.an === i)) z.handel = null;
      this._e({ typ: 'bankrott', spieler: i, an: empfaenger });
    }

    _vorwaerts(i, schritte) {
      const s = this.z.spieler[i];
      const von = s.pos, nach = (von + schritte) % ANZAHL_FELDER;
      this._e({ typ: 'bewegen', spieler: i, von, nach, schritte, richtung: 1 });
      s.pos = nach;
      if (von + schritte >= ANZAHL_FELDER) {
        const genau = nach === 0 && this.z.einstellungen.doppeltLos;
        this._geld(i, genau ? 2 * R.losGeld : R.losGeld, genau ? 'Genau auf Los: doppelt!' : 'Über Los');
      }
    }

    _zurueck(i, schritte) {
      const s = this.z.spieler[i];
      const von = s.pos, nach = (von - schritte + ANZAHL_FELDER) % ANZAHL_FELDER;
      this._e({ typ: 'bewegen', spieler: i, von, nach, schritte, richtung: -1 });
      s.pos = nach;
    }

    _insGefaengnis(i) {
      const z = this.z, s = z.spieler[i];
      this._e({ typ: 'bewegen', spieler: i, von: s.pos, nach: IDX_GEFAENGNIS, schritte: 0, richtung: 0, direkt: true });
      s.pos = IDX_GEFAENGNIS; s.gefaengnis = true; s.versuche = 0;
      if (i === z.aktiv) { z.nochmal = false; z.pasch = 0; }
      this._e({ typ: 'ton', art: 'gefaengnis' });
    }

    /** Was passiert auf dem Feld, auf dem Spieler i gelandet ist? */
    _betrete(i, augen, opt) {
      const z = this.z, s = z.spieler[i], feld = s.pos, fd = D.felder[feld];
      opt = opt || {};
      switch (fd.typ) {
        case 'strasse': case 'bahnhof': case 'werk': {
          const b = z.besitz[feld];
          if (b.b === BANK) { z.ausstehend = { feld }; return; }
          if (b.b === i) return;
          if (b.hyp) { this._e({ typ: 'info', spieler: i, text: fd.name + ' hat eine Hypothek – keine Miete.' }); return; }
          let miete;
          if (fd.typ === 'werk' && opt.werkZehn) {
            const w = [this._wuerfel(), this._wuerfel()];
            this._e({ typ: 'wurf', spieler: i, w, pasch: false, nurMiete: true });
            miete = 10 * (w[0] + w[1]);
          } else {
            miete = this.miete(feld, augen);
            if (fd.typ === 'bahnhof' && opt.bahnhofDoppelt) miete *= 2;
          }
          this._zahle(i, b.b, miete, 'Miete ' + fd.name);
          return;
        }
        case 'steuer':
          this._zahle(i, BANK, fd.betrag, fd.name, true);
          return;
        case 'ereignis':
        case 'gemeinschaft':
          this._karte(i, fd.typ, augen);
          return;
        case 'gehgefaengnis':
          this._insGefaengnis(i);
          return;
        case 'frei':
          if (z.einstellungen.freiParkenTopf && z.topf > 0) {
            const t = z.topf; z.topf = 0;
            this._geld(i, t, 'Frei-Parken-Topf');
            this._e({ typ: 'ton', art: 'jackpot' });
          }
          return;
        default:
          return;   // Los, Gefängnis (nur zu Besuch)
      }
    }

    _karte(i, stapel, augen) {
      const z = this.z, s = z.spieler[i];
      const id = z.stapel[stapel].shift();
      const k = D.karten[stapel][id];
      this._e({ typ: 'karte', spieler: i, stapel, text: k.text });
      if (k.aktion === 'freikarte') { s.freikarten.push({ stapel, id }); return; }
      z.stapel[stapel].push(id);                       // Karte unter den Stapel

      switch (k.aktion) {
        case 'geld':
          if (k.betrag >= 0) this._geld(i, k.betrag, 'Karte');
          else this._zahle(i, BANK, -k.betrag, 'Karte', true);
          break;
        case 'gehe': {
          const schritte = (k.ziel - s.pos + ANZAHL_FELDER) % ANZAHL_FELDER;
          this._vorwaerts(i, schritte === 0 ? ANZAHL_FELDER : schritte);
          this._betrete(i, augen);
          break;
        }
        case 'naechster': {
          const liste = k.art === 'bahnhof' ? BAHNHOEFE : WERKE;
          const ziel = liste.find(f => f > s.pos);
          const zielFeld = ziel === undefined ? liste[0] : ziel;
          this._vorwaerts(i, (zielFeld - s.pos + ANZAHL_FELDER) % ANZAHL_FELDER);
          this._betrete(i, augen, k.art === 'bahnhof' ? { bahnhofDoppelt: true } : { werkZehn: true });
          break;
        }
        case 'zurueck':
          this._zurueck(i, k.schritte);
          this._betrete(i, augen);
          break;
        case 'gefaengnis':
          this._insGefaengnis(i);
          break;
        case 'reparatur': {
          const g = this.anzahlGebaeude(i);
          this._zahle(i, BANK, g.haeuser * k.haus + g.hotels * k.hotel, 'Reparaturen', true);
          break;
        }
        case 'vonJedem':
          this._aktive().filter(k2 => k2 !== i).forEach(k2 => this._zahle(k2, i, k.betrag, 'Karte'));
          break;
        case 'anJeden':
          this._aktive().filter(k2 => k2 !== i).forEach(k2 => this._zahle(i, k2, k.betrag, 'Karte'));
          break;
        default:
          throw new Error('Unbekannte Kartenaktion: ' + k.aktion);
      }
    }

    _versteigerungPruefen() {
      const z = this.z, v = z.versteigerung;
      const fertig = v.aktive.length === 0 || (v.aktive.length === 1 && v.aktive[0] === v.bieter);
      if (!fertig) return;
      const fd = D.felder[v.feld];
      if (v.bieter !== BANK) {
        z.spieler[v.bieter].geld -= v.gebot;
        z.besitz[v.feld].b = v.bieter;
        this._e({ typ: 'geld', spieler: v.bieter, betrag: -v.gebot, text: fd.name + ' ersteigert' });
        this._e({ typ: 'ton', art: 'kauf' });
      } else {
        this._e({ typ: 'info', text: 'Niemand hat geboten – ' + fd.name + ' bleibt bei der Bank.' });
      }
      z.versteigerung = null;
      z.ausstehend = null;
      this._weiter();
    }

    _normalisiereAngebot(von, a) {
      const teil = t => ({
        geld: Number(t && t.geld) || 0,
        felder: Array.isArray(t && t.felder) ? Array.from(new Set(t.felder.map(Number))) : [],
        freikarten: Number(t && t.freikarten) || 0
      });
      return { von, an: Number(a && a.an), gibt: teil(a && a.gibt), bekommt: teil(a && a.bekommt) };
    }

    _pruefeAngebot(a) {
      const z = this.z;
      if (!istGanzzahl(a.an) || a.an >= z.spieler.length || a.an === a.von) return 'Ungültiger Handelspartner.';
      const sv = z.spieler[a.von], sa = z.spieler[a.an];
      if (sv.bankrott || sa.bankrott) return 'Ausgeschiedene Spieler können nicht handeln.';
      for (const [t, wer] of [[a.gibt, a.von], [a.bekommt, a.an]]) {
        if (!istGanzzahl(t.geld) || !istGanzzahl(t.freikarten)) return 'Ungültige Beträge.';
        if (t.geld > z.spieler[wer].geld) return z.spieler[wer].name + ' hat nicht so viel Geld.';
        if (t.freikarten > z.spieler[wer].freikarten.length) return 'Freikarte nicht vorhanden.';
        for (const f of t.felder) {
          if (!istGanzzahl(f) || f >= ANZAHL_FELDER || !istKaufbar(f)) return 'Ungültiges Grundstück.';
          if (z.besitz[f].b !== wer) return D.felder[f].name + ' gehört nicht ' + z.spieler[wer].name + '.';
          if (!this.istHandelbar(f)) return D.felder[f].name + ': Erst die Gebäude dieser Farbe verkaufen.';
        }
      }
      const leer = t => !t.geld && !t.freikarten && !t.felder.length;
      if (leer(a.gibt) && leer(a.bekommt)) return 'Das Angebot ist leer.';
      // Wer Grundstücke mit Hypothek bekommt, zahlt sofort 10 % Zinsen.
      const zinsen = felder => felder.reduce((s, f) => s + (z.besitz[f].hyp ? zinsBetrag(f) : 0), 0);
      if (sv.geld - a.gibt.geld + a.bekommt.geld - zinsen(a.bekommt.felder) < 0) return sv.name + ' kann die Hypothekenzinsen nicht bezahlen.';
      if (sa.geld - a.bekommt.geld + a.gibt.geld - zinsen(a.gibt.felder) < 0) return sa.name + ' kann die Hypothekenzinsen nicht bezahlen.';
      return null;
    }

    _handelAusfuehren(a) {
      const z = this.z, sv = z.spieler[a.von], sa = z.spieler[a.an];
      const tausch = (t, geber, nehmer, ng) => {
        if (t.geld) { geber.geld -= t.geld; nehmer.geld += t.geld; }
        for (let k = 0; k < t.freikarten; k++) nehmer.freikarten.push(geber.freikarten.pop());
        t.felder.forEach(f => {
          z.besitz[f].b = ng;
          if (z.besitz[f].hyp) {
            const zins = zinsBetrag(f);
            nehmer.geld -= zins;
            this._e({ typ: 'geld', spieler: ng, betrag: -zins, text: 'Hypothekenzinsen ' + D.felder[f].name });
          }
        });
      };
      tausch(a.gibt, sv, sa, a.an);
      tausch(a.bekommt, sa, sv, a.von);
      const netto = a.bekommt.geld - a.gibt.geld;
      if (netto) {
        this._e({ typ: 'geld', spieler: a.von, betrag: netto, text: 'Handel' });
        this._e({ typ: 'geld', spieler: a.an, betrag: -netto, text: 'Handel' });
      }
    }
  }

  /* ---------- Nach außen bereitstellen ---------- */
  MONO.Spiel = Spiel;
  MONO.PHASE = PHASE;
  MONO.BANK = BANK;
  MONO.SPIELER = { min: MIN_SPIELER, max: MAX_SPIELER };
  MONO.hilfe = { istKaufbar, hypothekWert, abloeseBetrag, zinsBetrag, GRUPPEN, BAHNHOEFE, WERKE, IDX_GEFAENGNIS };
})();
