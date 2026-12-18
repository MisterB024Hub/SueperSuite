/* =====================================================================
   anzeige.js – Brett zeichnen, Spielerbereiche, Dialoge, Touch
   ---------------------------------------------------------------------
   Aufbau:
   - Das Brett wird EINMAL gebaut. Danach werden nur noch Besitzer,
     Häuser, Hypotheken und Figuren aktualisiert (schnell).
   - Jeder Spieler hat einen "Sitz" an seiner Tischkante. Der Sitz ist
     ein gedrehter Rahmen; alles darin ist automatisch zum Spieler hin
     ausgerichtet. Das Brett selbst wird nie gedreht.
     Es gibt 6 Sitze (gemeinsam/js/sitze.js): an den langen Seiten je zwei,
     an den kurzen je einer. Sitzen an einer langen Seite zwei Spieler,
     teilen sie sich die Kante ("halb"); sonst bekommt einer die ganze Kante.
   - Touch: gemeinsamer Baustein SUITE.Touch.tippen (gemeinsam/js/touch.js).
     So funktionieren mehrere Finger gleichzeitig (z. B. Bieten in der
     Versteigerung).
   ===================================================================== */
(function () {
  'use strict';

  const MONO = window.MONO;
  const D = MONO.DATEN, PH = MONO.PHASE, H = MONO.hilfe, BANK = MONO.BANK;
  const W = D.regeln.waehrung;
  // Sitzplätze aus dem gemeinsamen Baustein (im Uhrzeigersinn) und ihre Drehwinkel
  const SITZE = SUITE.Sitze.ids();
  const WINKEL = {};
  SUITE.Sitze.LISTE.forEach(s => { WINKEL[s.id] = s.winkel; });
  const istOU = id => { const k = SUITE.Sitze.sitz(id).kante; return k === 'unten' || k === 'oben'; };
  const DUNKLE_GRUPPEN = ['braun', 'pink', 'rot', 'gruen', 'dunkelblau'];

  /* ---------- kleine Helfer ---------- */
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const geldText = n => Math.round(n).toLocaleString('de-DE') + '\u00a0' + W;
  const pause = ms => new Promise(r => setTimeout(r, ms));

  /** Knopf-HTML. Ist "grund" gesetzt, ist der Knopf gesperrt und zeigt beim Antippen den Grund. */
  function knopf(text, aktion, args, klasse, grund) {
    if (grund) return `<div class="knopf aus ${klasse || ''}" data-grund="${esc(grund)}"><span>${text}</span></div>`;
    const a = args ? Object.keys(args).map(k => k + '=' + args[k]).join(';') : '';
    return `<div class="knopf ${klasse || ''}" data-aktion="${aktion}" data-args="${a}" data-key="${aktion}|${a}"><span>${text}</span></div>`;
  }
  function argsLesen(text) {
    const r = {};
    (text || '').split(';').filter(Boolean).forEach(p => {
      const [k, v] = p.split('=');
      r[k] = (v !== '' && !isNaN(v)) ? Number(v) : v;
    });
    return r;
  }

  /* ---------- Symbole (einfache, eigene Zeichnungen) ---------- */
  const SYM = {
    zug: '<svg class="symbol" viewBox="0 0 100 70"><rect x="8" y="22" width="56" height="26" rx="4"/><rect x="56" y="8" width="26" height="40" rx="3"/><rect x="18" y="8" width="10" height="16"/><rect x="61" y="13" width="16" height="12" fill="#cde6d0"/><circle cx="22" cy="54" r="9"/><circle cx="45" cy="54" r="9"/><circle cx="71" cy="54" r="9"/><path d="M82 40 L97 58 L82 58 Z"/></svg>',
    birne: '<svg class="symbol" viewBox="0 0 60 90"><path d="M30 4C14 4 6 16 6 28c0 12 10 18 12 30h24c2-12 12-18 12-30C54 16 46 4 30 4Z" fill="#fde047" stroke="#000" stroke-width="3"/><path d="M22 50 L26 34 L30 44 L34 34 L38 50" fill="none" stroke="#000" stroke-width="2.5"/><rect x="18" y="60" width="24" height="8"/><rect x="20" y="70" width="20" height="6"/><rect x="24" y="78" width="12" height="6"/></svg>',
    hahn: '<svg class="symbol" viewBox="0 0 90 80"><rect x="6" y="22" width="48" height="16" rx="3"/><rect x="24" y="8" width="12" height="16"/><rect x="10" y="2" width="40" height="8" rx="3"/><path d="M52 22h18a14 14 0 0 1 14 14v12H70V38H52z"/><path d="M77 54q-6 11 0 16q6-5 0-16z" fill="#38bdf8" stroke="#000" stroke-width="1.5"/></svg>',
    truhe: '<svg class="symbol" viewBox="0 0 100 80"><rect x="8" y="30" width="84" height="44" rx="3" fill="#b45309" stroke="#000" stroke-width="4"/><path d="M8 32Q50 0 92 32Z" fill="#d97706" stroke="#000" stroke-width="4"/><rect x="44" y="34" width="12" height="16" fill="#fbbf24" stroke="#000" stroke-width="3"/></svg>',
    diamant: '<svg class="symbol" viewBox="0 0 100 80"><path d="M20 8h60l16 22-46 46L4 30z" fill="#e5e7eb" stroke="#000" stroke-width="4"/><path d="M4 30h92M36 8 26 30l24 46 24-46-10-22" fill="none" stroke="#000" stroke-width="3"/></svg>',
    auto: '<svg class="symbol gross" viewBox="0 0 120 60"><path d="M10 40 18 24q6-10 22-10h36q12 0 20 12l14 4q6 2 6 10v6H10z" fill="#c0161f" stroke="#000" stroke-width="4"/><rect x="42" y="19" width="18" height="10" fill="#bfdbfe"/><rect x="64" y="19" width="20" height="10" fill="#bfdbfe"/><circle cx="32" cy="48" r="9" fill="#333" stroke="#000" stroke-width="3"/><circle cx="92" cy="48" r="9" fill="#333" stroke="#000" stroke-width="3"/></svg>',
    pfeil: '<svg class="symbol gross" viewBox="0 0 100 60"><path d="M6 22h56V6l32 24-32 24V38H6z" fill="#1d4ed8" stroke="#000" stroke-width="4"/></svg>',
    losPfeil: '<svg class="los-pfeil" viewBox="0 0 160 50"><path d="M154 18H48V4L6 25l42 21V32h106z" fill="#c0161f" stroke="#000" stroke-width="3"/></svg>'
  };

  /* ---------- Geometrie des Bretts (in % der Brettgröße) ---------- */
  const E = 1.6 / 12.2 * 100;   // Ecke / Feldtiefe
  const F = 100 / 12.2;         // schmale Feldbreite

  function rasterPlatz(i) {      // [Zeile, Spalte] im 11×11-Raster
    if (i === 0) return [11, 11];
    if (i < 10) return [11, 11 - i];
    if (i === 10) return [11, 1];
    if (i < 20) return [11 - (i - 10), 1];
    if (i === 20) return [1, 1];
    if (i < 30) return [1, 1 + (i - 20)];
    if (i === 30) return [1, 11];
    return [1 + (i - 30), 11];
  }
  function seite(i) { return i < 10 ? 'unten' : i < 20 ? 'links' : i < 30 ? 'oben' : 'rechts'; }

  /** Mittelpunkt für Spielfigur k (0–5) auf Feld i, in % (x, y).
      Bis zu 6 Figuren stehen in einem kleinen Raster (3 × 2) nebeneinander. */
  const FIGUR_RASTER = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]];
  function figurPunkt(i, k, imGefaengnis) {
    const v = FIGUR_RASTER[k % 6];
    if (i === 10) {
      if (imGefaengnis) return [E * (0.65 + v[0] * 0.15), 100 - E + E * (0.35 + v[1] * 0.14)];
      // "Nur zu Besuch": außen um die Zelle herum
      const p = [[0.15, 0.62], [0.15, 0.38], [0.42, 0.86], [0.68, 0.86], [0.15, 0.86], [0.9, 0.86]][k % 6];
      return [E * p[0], 100 - E + E * p[1]];
    }
    let x, y;
    if (i === 0) { x = 100 - E / 2; y = 100 - E / 2; }
    else if (i === 20) { x = E / 2; y = E / 2; }
    else if (i === 30) { x = 100 - E / 2; y = E / 2; }
    else if (i < 10) { x = 100 - E - (i - 0.5) * F; y = 100 - 0.42 * E; }
    else if (i < 20) { x = 0.42 * E; y = 100 - E - (i - 10 - 0.5) * F; }
    else if (i < 30) { x = E + (i - 20 - 0.5) * F; y = 0.42 * E; }
    else { x = 100 - 0.42 * E; y = E + (i - 30 - 0.5) * F; }
    return [x + v[0] * 0.27 * F, y + v[1] * 0.26 * F];
  }

  /* ---------- Würfelaugen ---------- */
  const AUGEN = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

  /* =====================================================================
     Klasse Anzeige
     ===================================================================== */
  class Anzeige {
    constructor() {
      this.spiel = null;
      this.sperre = false;              // während Animationen keine Eingaben
      this.anzeigeGeld = [];
      this.uiDialog = [];               // pro Spieler: { art: 'feld'|'handel'|'bankrott', ... }
      this.karte = [];                  // pro Spieler: gezogene Karte (wird angezeigt)
      this.karteWeiter = [];
      this.cache = new WeakMap();       // Element → zuletzt gesetztes HTML
      this.handler = {};                // Aktionsname → Funktion
      this.beiAenderung = null;         // wird nach jeder erfolgreichen Aktion aufgerufen
      this.beiEnde = null;              // wird aufgerufen, wenn das Spiel vorbei ist
      this.gen = 0;                     // erhöht sich bei jedem neuen Spiel

      this._brettBauen();
      this._sitzeBauen();
      this.ueberlagerung = document.getElementById('ueberlagerung');
      this._tippenEinrichten();
      this._handlerEinrichten();
    }

    /* =========================== Aufbau =========================== */

    _brettBauen() {
      const brett = document.getElementById('brett');
      this.felder = [];
      D.felder.forEach((fd, i) => {
        const el = document.createElement('div');
        const [z, s] = rasterPlatz(i);
        const ecke = i % 10 === 0;
        el.className = 'feld ' + (ecke ? 'ecke' : 'seite-' + seite(i));
        el.style.gridRow = String(z);
        el.style.gridColumn = String(s);
        el.innerHTML = `<div class="inhalt">${this._feldInhalt(i)}<div class="besitzer"></div></div>`;
        brett.appendChild(el);
        this.felder.push({ el, farbe: el.querySelector('.farbe'), sig: '' });
      });

      const mitte = document.createElement('div');
      mitte.className = 'mitte';
      mitte.innerHTML = `
        <div class="titel">Spielname</div>
        <div class="stapel stapel-gemeinschaft">Gemeinschaft</div>
        <div class="stapel stapel-ereignis">Ereignis</div>
        <div class="wuerfelbox">
          <div class="wuerfelpaar" data-aktion="wuerfeln" data-args="" data-key="wuerfeln|">
            <div class="wuerfel">${'<span class="auge"></span>'.repeat(9)}</div>
            <div class="wuerfel">${'<span class="auge"></span>'.repeat(9)}</div>
          </div>
          <div class="wuerfel-hinweis"></div>
          <div class="mitte-info"></div>
        </div>`;
      brett.appendChild(mitte);
      this.wuerfelbox = mitte.querySelector('.wuerfelbox');
      this.wuerfelpaar = mitte.querySelector('.wuerfelpaar');
      this.wuerfelEl = Array.from(mitte.querySelectorAll('.wuerfel'));
      this.hinweisEl = mitte.querySelector('.wuerfel-hinweis');
      this.infoEl = mitte.querySelector('.mitte-info');
      this._wuerfelZeigen([5, 2]);

      this.figurenEbene = document.createElement('div');
      this.figurenEbene.className = 'figuren';
      brett.appendChild(this.figurenEbene);
      this.figuren = [];
    }

    _feldInhalt(i) {
      const fd = D.felder[i];
      const name = `<div class="fname">${esc(fd.trenn)}</div>`;
      switch (fd.typ) {
        case 'strasse':
          return `<div class="farbe" style="background:${D.gruppen[fd.gruppe].farbe}"></div>${name}<div class="fpreis">${geldText(fd.preis)}</div>`;
        case 'bahnhof':
          return `${name}${SYM.zug}<div class="fpreis">${geldText(fd.preis)}</div>`;
        case 'werk':
          return `${name}${H.WERKE.indexOf(i) === 0 ? SYM.birne : SYM.hahn}<div class="fpreis">${geldText(fd.preis)}</div>`;
        case 'ereignis':
          return `<div class="fname">Ereignis</div><div class="fragezeichen">?</div>`;
        case 'gemeinschaft':
          return `<div class="fname">Gemein\u00ADschaft</div>${SYM.truhe}`;
        case 'steuer':
          return `${name}${SYM.diamant}<div class="ftext">Zahle ${geldText(fd.betrag)}</div>`;
        case 'los':
          return `<div class="eckinhalt" style="--eck:-45deg"><div class="eck-klein">Ziehe ${geldText(D.regeln.losGeld)} ein,<br>wenn du über Los kommst</div><div class="los-wort">LOS</div>${SYM.losPfeil}</div>`;
        case 'gefaengnis':
          return `<div class="gefaengnis-ecke"><div class="zelle"><span>Im Gefängnis</span></div><div class="besuch-links">Nur</div><div class="besuch-unten">Zu Besuch</div></div>`;
        case 'frei':
          return `<div class="eckinhalt" style="--eck:135deg"><div class="eck-titel">Frei</div>${SYM.auto}<div class="eck-titel">Parken</div></div>`;
        case 'gehgefaengnis':
          return `<div class="eckinhalt" style="--eck:-135deg"><div class="eck-titel">Gehe ins</div>${SYM.pfeil}<div class="eck-titel">Gefängnis</div></div>`;
        default:
          return name;
      }
    }

    _sitzeBauen() {
      this.sitze = {};
      SITZE.forEach(name => {
        const el = document.createElement('div');
        el.className = 'sitz leer ' + (istOU(name) ? 'ou' : 'lr');
        el.dataset.sitz = name;
        el.style.setProperty('--w', WINKEL[name] + 'deg');
        // Hälfte der Kante, vom Spieler aus gesehen ('l'/'r'), nur an langen Seiten
        if (SUITE.Sitze.sitz(name).rahmenTeil) el.dataset.rteil = SUITE.Sitze.sitz(name).rahmenTeil;
        el.innerHTML = '<div class="dialog"></div><div class="panel"></div>';
        document.body.appendChild(el);
        // Meldungen in einem eigenen, gleich gedrehten Rahmen UNTER den Dialogen,
        // damit sie nie einen Dialog eines anderen Spielers verdecken.
        const ebene = document.createElement('div');
        ebene.className = 'sitz meldeebene ' + (istOU(name) ? 'ou' : 'lr');
        ebene.dataset.sitz = name;
        ebene.style.setProperty('--w', WINKEL[name] + 'deg');
        if (el.dataset.rteil) ebene.dataset.rteil = el.dataset.rteil;
        ebene.innerHTML = '<div class="meldungen"></div>';
        document.body.appendChild(ebene);
        this.sitze[name] = {
          el, ebene,
          panel: el.querySelector('.panel'),
          dialog: el.querySelector('.dialog'),
          meldungen: ebene.querySelector('.meldungen')
        };
      });
    }

    /* ========================= Touch-Eingabe ========================= */

    _tippenEinrichten() {
      // Gemeinsamer Baustein: Tipp zählt, wenn derselbe Knopf (gleicher
      // data-key) unter dem Finger losgelassen wird – auch wenn die Anzeige
      // den Knopf inzwischen neu gezeichnet hat.
      SUITE.Touch.tippen(document, {
        auswahl: '[data-aktion],[data-grund]',
        schluessel: el => el.dataset.grund !== undefined ? 'grund|' + el.dataset.grund : (el.dataset.key || ''),
        beiBeruehrung: () => MONO.Ton.freischalten(),
        ausloesen: el => {
          if (el.dataset.grund !== undefined) this._grundZeigen(el, el.dataset.grund);
          else this._ausloesen(el.dataset.aktion, argsLesen(el.dataset.args));
        }
      });
      document.addEventListener('contextmenu', e => e.preventDefault());
    }

    _ausloesen(aktion, args) {
      if (this.sperre && aktion !== 'karteOk') return;
      const h = this.handler[aktion];
      if (h) h(args);
    }

    _grundZeigen(el, grund) {
      const sitzEl = el.closest('.sitz');
      if (sitzEl) this._meldungAnSitz(sitzEl.dataset.sitz, grund, 'fehler');
      else this.meldung('alle', grund, 'fehler');
      MONO.Ton.spielen('fehler');
    }

    /* =================== Aktionen der Spieler =================== */

    _handlerEinrichten() {
      const h = this.handler;
      const S = () => this.spiel;

      h.wuerfeln = () => { if (S() && S().phase === PH.WUERFELN) this._tue(S().aktiv, 'wuerfeln', S().aktiv); };
      h.kaufen = a => this._tue(a.s, 'kaufen', a.s);
      h.ablehnen = a => this._tue(a.s, 'ablehnen', a.s);
      h.zugBeenden = a => this._tue(a.s, 'zugBeenden', a.s);
      h.kaution = a => this._tue(a.s, 'kautionZahlen', a.s);
      h.freikarte = a => this._tue(a.s, 'freikarteNutzen', a.s);
      h.bieten = a => { const v = S().z.versteigerung; if (v) this._tue(a.s, 'bieten', a.s, v.gebot + a.plus); };
      h.aussteigen = a => this._tue(a.s, 'aussteigen', a.s);
      h.schuldenBezahlen = a => this._tue(a.s, 'schuldenBezahlen', a.s);
      h.bankrottFrage = a => { this.uiDialog[a.s] = { art: 'bankrott' }; this.render(); };
      h.bankrottJa = a => { this.uiDialog[a.s] = null; this._tue(a.s, 'bankrottErklaeren', a.s); };
      h.dialogZu = a => { this.uiDialog[a.s] = null; this.render(); };
      h.karteOk = a => { const f = this.karteWeiter[a.s]; if (f) f(); };

      // Grundstück antippen → Besitzrechtkarte mit Verwaltung
      h.feld = a => { this.uiDialog[a.s] = { art: 'feld', feld: a.f }; this.render(); };
      h.bauen = a => this._tue(a.s, 'hausBauen', a.s, a.f);
      h.verkaufen = a => this._tue(a.s, 'hausVerkaufen', a.s, a.f);
      h.hypothek = a => this._tue(a.s, 'hypothekAufnehmen', a.s, a.f);
      h.abloesen = a => this._tue(a.s, 'hypothekAbloesen', a.s, a.f);

      // Handel
      const leererTeil = () => ({ geld: 0, felder: [], freikarten: 0 });
      h.handelStart = a => {
        const sp = S(), andere = sp.z.spieler.map((x, k) => k).filter(k => k !== a.s && !sp.z.spieler[k].bankrott);
        this.uiDialog[a.s] = { art: 'handel', gegen: false, an: andere.length === 1 ? andere[0] : null, gibt: leererTeil(), bekommt: leererTeil() };
        this.render();
      };
      h.handelPartner = a => { const d = this.uiDialog[a.s]; if (d && d.art === 'handel') { d.an = a.an; d.gibt = leererTeil(); d.bekommt = leererTeil(); this.render(); } };
      h.handelFeld = a => {
        const d = this.uiDialog[a.s]; if (!d || d.art !== 'handel') return;
        const besitzer = S().z.besitz[a.f].b;
        const teil = besitzer === a.s ? d.gibt : besitzer === d.an ? d.bekommt : null;
        if (!teil) return;
        const pos = teil.felder.indexOf(a.f);
        if (pos >= 0) teil.felder.splice(pos, 1); else teil.felder.push(a.f);
        this.render();
      };
      h.handelGeld = a => {
        const d = this.uiDialog[a.s]; if (!d || d.art !== 'handel') return;
        const teil = a.seite === 'g' ? d.gibt : d.bekommt;
        const wer = a.seite === 'g' ? a.s : d.an;
        teil.geld = Math.max(0, Math.min(S().z.spieler[wer].geld, teil.geld + a.d));
        this.render();
      };
      h.handelKarte = a => {
        const d = this.uiDialog[a.s]; if (!d || d.art !== 'handel') return;
        const teil = a.seite === 'g' ? d.gibt : d.bekommt;
        const wer = a.seite === 'g' ? a.s : d.an;
        const max = S().z.spieler[wer].freikarten.length;
        teil.freikarten = (teil.freikarten + 1) % (max + 1);
        this.render();
      };
      h.handelSenden = async a => {
        const d = this.uiDialog[a.s]; if (!d || d.art !== 'handel') return;
        const angebot = { an: d.an, gibt: d.gibt, bekommt: d.bekommt };
        const res = await this._tue(a.s, d.gegen ? 'handelGegenangebot' : 'handelVorschlagen', a.s, angebot);
        if (res && res.ok) { this.uiDialog[a.s] = null; this.render(); }
      };
      h.handelGegen = a => {
        const hd = S().z.handel; if (!hd || hd.an !== a.s) return;
        const kopie = t => ({ geld: t.geld, felder: t.felder.slice(), freikarten: t.freikarten });
        this.uiDialog[a.s] = { art: 'handel', gegen: true, an: hd.von, gibt: kopie(hd.bekommt), bekommt: kopie(hd.gibt) };
        this.render();
      };
      h.handelAnnehmen = a => this._tue(a.s, 'handelAnnehmen', a.s);
      h.handelAblehnen = a => this._tue(a.s, 'handelAblehnen', a.s);
    }

    /** Aktion im Spiel ausführen, Fehler anzeigen, Ereignisse abspielen. */
    async _tue(spieler, methode, ...args) {
      if (this.sperre || !this.spiel) return null;
      const res = this.spiel[methode](...args);
      if (!res.ok) {
        this.meldung(spieler, res.fehler, 'fehler');
        MONO.Ton.spielen('fehler');
        return res;
      }
      if (this.beiAenderung) this.beiAenderung();
      await this.abspielen(res.ereignisse);
      return res;
    }

    /* ======================= Spiel setzen ======================= */

    /** Alles vom alten Spiel ausblenden (Startbildschirm, Platzwahl). */
    leeren() {
      this.gen++;
      this.sperre = false;
      this.karteWeiter.forEach(f => f && f());
      this.spiel = null;
      this.figurenEbene.innerHTML = '';
      this.figuren = [];
      this.felder.forEach(f => {
        f.sig = '';
        f.el.classList.remove('besessen', 'hypothek');
        if (f.farbe) f.farbe.innerHTML = '';
      });
      SITZE.forEach(n => {
        const st = this.sitze[n];
        st.el.classList.add('leer');
        st.dialog.className = 'dialog';
        st.meldungen.innerHTML = '';
      });
      this.wuerfelpaar.classList.remove('bereit');
      this.hinweisEl.textContent = '';
      this._setze(this.infoEl, '');
    }

    setSpiel(spiel) {
      this.gen++;
      this.sperre = false;
      this.karteWeiter.forEach(f => f && f());   // offene Karten schließen
      this.spiel = spiel;
      this.uiDialog = []; this.karte = []; this.karteWeiter = [];
      this.anzeigeGeld = spiel.z.spieler.map(s => s.geld);
      this.figurenEbene.innerHTML = '';
      this.figuren = spiel.z.spieler.map(s => {
        const f = document.createElement('div');
        f.className = 'figur';
        f.style.setProperty('--sf', s.farbe);
        this.figurenEbene.appendChild(f);
        return f;
      });
      this.felder.forEach(f => { f.sig = ''; });
      SITZE.forEach(n => {
        const st = this.sitze[n];
        st.el.classList.add('leer');
        this.cache.delete(st.panel); this.cache.delete(st.dialog);
        st.panel.innerHTML = ''; st.dialog.innerHTML = ''; st.dialog.className = 'dialog';
      });
      this._sitzeAnordnen(spiel.z.spieler.map(s => s.sitz));
      spiel.z.spieler.forEach(s => {
        const st = this.sitze[s.sitz];
        st.el.classList.remove('leer');
        st.el.style.setProperty('--sf', s.farbe);
      });
      this.render();
    }

    /* Wie viel Platz bekommt jeder Sitz? (nur Klassen setzen, Rest macht das CSS)
       - halb:  an dieser langen Kante sitzen zwei → jeder bekommt eine Hälfte.
       - neben: der Dialog (Besitzrechtkarte, Handel …) darf NEBEN das Brett,
                weil an der kurzen Seite auf dieser Bildschirmseite niemand sitzt.
                So bleibt das Brett frei.
       - hoch:  der Dialog neben dem Brett darf die ganze Höhe nutzen, weil
                kein anderer Dialog auf diese Bildschirmseite will. */
    _sitzeAnordnen(belegt) {
      const S = SUITE.Sitze;
      const daneben = {};   // Bildschirmseite 'links'/'rechts' → Sitze, deren Dialog dorthin will
      SITZE.forEach(id => {
        const st = this.sitze[id], s = S.sitz(id);
        const dabei = belegt.includes(id);
        const halb = dabei && !!s.teil && belegt.includes(S.partner(id));
        let seite = null;
        if (dabei && istOU(id)) {
          // Halbe Kante: Dialog auf die eigene Hälfte. Ganze Kante: vom Spieler aus rechts
          // (unten → Bildschirm rechts, oben → Bildschirm links).
          seite = halb ? s.teil : (s.kante === 'unten' ? 'rechts' : 'links');
          if (belegt.includes(seite)) seite = null;            // dort sitzt jemand
        }
        if (seite) (daneben[seite] = daneben[seite] || []).push(id);
        [st.el, st.ebene].forEach(el => {
          el.classList.toggle('halb', halb);
          el.classList.toggle('neben', !!seite);
          el.classList.remove('hoch');
        });
      });
      Object.values(daneben).forEach(liste => {
        if (liste.length === 1) [this.sitze[liste[0]].el, this.sitze[liste[0]].ebene].forEach(el => el.classList.add('hoch'));
      });
    }

    /* ===================== Ereignisse abspielen ===================== */

    async abspielen(ereignisse) {
      const gen = this.gen;
      this.sperre = true;
      try {
        for (const ev of ereignisse) {
          if (this.gen !== gen) return;          // inzwischen neues Spiel gestartet
          await this._ereignis(ev);
        }
      } finally {
        if (this.gen === gen) {
          this.sperre = false;
          this.render();
        }
      }
    }

    async _ereignis(ev) {
      const z = this.spiel.z;
      switch (ev.typ) {
        case 'wurf':
          await this._wurfAnimation(ev.w);
          if (ev.pasch) this.hinweisEl.textContent = 'Pasch!';
          await pause(200);
          break;
        case 'bewegen':
          await this._bewegen(ev);
          break;
        case 'geld':
          this.anzeigeGeld[ev.spieler] += ev.betrag;
          this._geldNeu(ev.spieler);
          this.meldung(ev.spieler, (ev.betrag > 0 ? '+' : '−') + geldText(Math.abs(ev.betrag)) + ' · ' + ev.text, ev.betrag > 0 ? 'plus' : 'minus');
          MONO.Ton.spielen(ev.betrag > 0 ? 'geldPlus' : 'geldMinus');
          await pause(260);
          break;
        case 'karte':
          await this._karteZeigen(ev);
          break;
        case 'info':
          this.meldung(ev.spieler === undefined ? 'alle' : ev.spieler, ev.text);
          await pause(300);
          break;
        case 'ton':
          MONO.Ton.spielen(ev.art);
          break;
        case 'amZug':
          MONO.Ton.spielen('amZug');
          break;
        case 'bankrott':
          this.meldung('alle', z.spieler[ev.spieler].name + ' ist bankrott' + (ev.an !== BANK ? ' – alles geht an ' + z.spieler[ev.an].name : '') + '.', 'fehler');
          await pause(600);
          break;
        case 'ende':
          MONO.Ton.spielen('ende');
          break;
      }
    }

    async _wurfAnimation(w) {
      MONO.Ton.spielen('wuerfeln');
      this.wuerfelEl.forEach(d => d.classList.add('rollt'));
      for (let k = 0; k < 7; k++) {
        this._wuerfelZeigen([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
        await pause(70);
      }
      this.wuerfelEl.forEach(d => d.classList.remove('rollt'));
      this._wuerfelZeigen(w);
    }

    _wuerfelZeigen(w) {
      this.wuerfelEl.forEach((d, n) => {
        const an = AUGEN[w[n]] || [];
        Array.from(d.children).forEach((auge, k) => auge.classList.toggle('an', an.includes(k)));
      });
    }

    async _bewegen(ev) {
      const f = this.figuren[ev.spieler];
      if (ev.direkt) {
        f.classList.add('sprung');
        this._figurSetzen(ev.spieler, ev.nach, true);
        await pause(650);
        f.classList.remove('sprung');
        return;
      }
      // Lange Wege (Karten) laufen schneller, damit es nicht ewig dauert
      const dauer = Math.max(55, Math.min(170, 2000 / Math.max(1, ev.schritte)));
      f.style.transitionDuration = (dauer * 0.9) + 'ms';
      let p = ev.von;
      for (let k = 0; k < ev.schritte; k++) {
        p = (p + ev.richtung + 40) % 40;
        this._figurSetzen(ev.spieler, p, false);
        MONO.Ton.spielen('schritt');
        await pause(dauer);
      }
      f.style.transitionDuration = '';
      await pause(120);
    }

    _figurSetzen(i, feld, imGefaengnis) {
      const [x, y] = figurPunkt(feld, i, imGefaengnis);
      const f = this.figuren[i];
      f.style.left = x + '%';
      f.style.top = y + '%';
    }

    async _karteZeigen(ev) {
      const gen = this.gen;
      MONO.Ton.spielen('karte');
      this.karte[ev.spieler] = { stapel: ev.stapel, text: ev.text };
      this._sitzRendern(ev.spieler);
      await new Promise(weiter => {
        const t = setTimeout(weiter, 9000);           // weiter auch ohne Antippen
        this.karteWeiter[ev.spieler] = () => { clearTimeout(t); weiter(); };
      });
      if (this.gen !== gen) return;               // Spiel wurde inzwischen beendet
      this.karte[ev.spieler] = null;
      this.karteWeiter[ev.spieler] = null;
      this._sitzRendern(ev.spieler);
    }

    /* =========================== Meldungen =========================== */

    meldung(ziel, text, art) {
      if (!this.spiel) return;
      const z = this.spiel.z;
      if (ziel === 'alle') z.spieler.forEach(s => { if (!s.bankrott) this._meldungAnSitz(s.sitz, text, art); });
      else if (z.spieler[ziel]) this._meldungAnSitz(z.spieler[ziel].sitz, text, art);
    }

    _meldungAnSitz(sitz, text, art) {
      const box = this.sitze[sitz].meldungen;
      const m = document.createElement('div');
      m.className = 'meldung ' + (art || '');
      m.textContent = text;
      box.appendChild(m);
      while (box.children.length > 3) box.firstChild.remove();
      setTimeout(() => m.remove(), 3300);
    }

    /* ============================ Rendern ============================ */

    _setze(el, html) {                     // nur ändern, wenn sich etwas geändert hat
      if (this.cache.get(el) === html) return false;
      this.cache.set(el, html);
      el.innerHTML = html;
      return true;
    }

    render() {
      if (!this.spiel) return;
      const z = this.spiel.z;
      if (!this.sperre) this.anzeigeGeld = z.spieler.map(s => s.geld);
      this._felderRendern();
      if (!this.sperre) this._figurenRendern();
      this._mitteRendern();
      z.spieler.forEach((s, i) => this._sitzRendern(i));
      if (z.phase === PH.ENDE && !this.sperre && this.beiEnde) this.beiEnde();
    }

    _felderRendern() {
      const z = this.spiel.z;
      z.besitz.forEach((b, i) => {
        if (!b) return;
        const f = this.felder[i];
        const sig = b.b + '|' + b.h + '|' + b.hyp;
        if (f.sig === sig) return;
        f.sig = sig;
        f.el.classList.toggle('besessen', b.b !== BANK);
        f.el.classList.toggle('hypothek', b.hyp);
        f.el.style.setProperty('--bf', b.b !== BANK ? z.spieler[b.b].farbe : 'transparent');
        if (f.farbe) f.farbe.innerHTML = b.h === 5 ? '<span class="hotel"></span>' : '<span class="haus"></span>'.repeat(b.h);
      });
    }

    _figurenRendern() {
      const z = this.spiel.z;
      z.spieler.forEach((s, i) => {
        const f = this.figuren[i];
        f.style.display = s.bankrott ? 'none' : '';
        f.classList.toggle('amzug', i === z.aktiv && z.phase !== PH.ENDE);
        this._figurSetzen(i, s.pos, s.gefaengnis);
      });
    }

    _mitteRendern() {
      const sp = this.spiel, z = sp.z, a = z.spieler[z.aktiv];
      this.wuerfelbox.style.setProperty('--w', WINKEL[a.sitz] + 'deg');
      this.wuerfelpaar.style.setProperty('--sf', a.farbe);
      const bereit = z.phase === PH.WUERFELN && !z.handel && !this.sperre;
      this.wuerfelpaar.classList.toggle('bereit', bereit);
      if (z.letzterWurf && !this.sperre) this._wuerfelZeigen(z.letzterWurf);

      if (!this.sperre) {
        let t = '';
        const n = a.name;
        if (z.handel) t = 'Handel läuft …';
        else if (z.phase === PH.WUERFELN) t = n + (z.nochmal ? ': Pasch – nochmal würfeln!' : (a.gefaengnis ? ': Pasch würfeln oder freikaufen' : ': Würfel antippen'));
        else if (z.phase === PH.KAUFEN) t = n + ' entscheidet …';
        else if (z.phase === PH.VERSTEIGERUNG) t = 'Versteigerung läuft';
        else if (z.phase === PH.ZUGENDE) t = n + ': Zug beenden';
        else if (z.phase === PH.SCHULDEN) t = z.spieler[sp.schuldner()].name + ' muss bezahlen';
        else if (z.phase === PH.ENDE) t = 'Spiel beendet';
        this.hinweisEl.textContent = t;
      }

      let info = '';
      if (z.einstellungen.freiParkenTopf) info += `<span class="chip">Topf: ${geldText(z.topf)}</span>`;
      info += `<span class="chip">Häuser ${z.vorrat.haeuser} · Hotels ${z.vorrat.hotels}</span>`;
      if (z.restZeitMs !== null) {
        const sek = Math.ceil(z.restZeitMs / 1000);
        info += z.zeitAbgelaufen
          ? '<span class="chip warnung">Zeit um – letzter Zug</span>'
          : `<span class="chip${sek <= 300 ? ' warnung' : ''}">⏱ ${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, '0')}</span>`;
      }
      info += '<span class="menuknopf" data-aktion="menu" data-args="" data-key="menu|">☰ Menü</span>';
      this._setze(this.infoEl, info);
    }

    /** Nur die Zeitanzeige aktualisieren (wird jede Sekunde aufgerufen) */
    zeitRendern() { if (this.spiel) this._mitteRendern(); }

    _geldNeu(i) {
      const el = this.sitze[this.spiel.z.spieler[i].sitz].panel.querySelector('.geld');
      if (el) el.textContent = geldText(this.anzeigeGeld[i]);
    }

    /* ------------------------- Sitzplatz ------------------------- */

    _sitzRendern(i) {
      const sp = this.spiel, z = sp.z, s = z.spieler[i];
      const st = this.sitze[s.sitz];
      st.el.classList.remove('leer');

      // Panel
      const amZug = z.aktiv === i && z.phase !== PH.ENDE;
      const chips = [];
      if (s.bankrott) chips.push('<span class="chip-s rot">Bankrott</span>');
      if (s.gefaengnis) chips.push(`<span class="chip-s rot">Gefängnis ${s.versuche}/3</span>`);
      if (s.freikarten.length) chips.push(`<span class="chip-s">Freikarte ×${s.freikarten.length}</span>`);
      const kopf = `
        <div class="kopf">
          <div class="pname"><span class="punkt"></span><span class="ptext">${esc(s.name)}</span><span class="chips">${chips.join('')}</span></div>
          <div class="geld">${geldText(this.anzeigeGeld[i])}</div>
        </div>`;
      let panel;
      if (z.phase === PH.VERSTEIGERUNG && z.versteigerung && !s.bankrott) {
        // Versteigerung direkt im Spielerbereich – das Brett bleibt frei
        panel = kopf + this._versteigerungPanel(i);
      } else {
        const felder = sp.felderVon(i);
        const liste = felder.length
          ? felder.map(f => this._mini(f, 'feld', { s: i, f })).join('')
          : '<div class="leer">Noch keine Grundstücke</div>';
        panel = kopf + `<div class="besitzliste">${liste}</div><div class="aktionen">${this._aktionenHTML(i)}</div>`;
      }
      this._setze(st.panel, panel);
      st.panel.classList.toggle('amzug', amZug);
      st.panel.classList.toggle('bankrott', s.bankrott);

      // Dialog
      const d = this._dialogHTML(i);
      const html = d ? d.html : '';
      this._setze(st.dialog, html);
      st.dialog.className = 'dialog' + (d ? ' offen' : '') + (d && d.kompakt ? ' kompakt' : '');
    }

    _mini(f, aktion, args, extraKlasse) {
      const fd = D.felder[f], b = this.spiel.z.besitz[f];
      let kopf = '';
      if (fd.typ === 'strasse') kopf = `<div class="mf" style="background:${D.gruppen[fd.gruppe].farbe}">${b.h === 5 ? '<span class="hotel"></span>' : '<span class="haus"></span>'.repeat(b.h)}</div>`;
      else {
        const sym = fd.typ === 'bahnhof' ? SYM.zug : (H.WERKE.indexOf(f) === 0 ? SYM.birne : SYM.hahn);
        kopf = `<div class="mf" style="background:#ececec">${sym.replace('class="symbol', 'style="height:80%;width:auto" class="symbol')}</div>`;
      }
      const a = Object.keys(args).map(k => k + '=' + args[k]).join(';');
      const attr = aktion ? `data-aktion="${aktion}" data-args="${a}" data-key="${aktion}|${a}"` : '';
      return `<div class="mini${b.hyp ? ' hyp' : ''} ${extraKlasse || ''}" ${attr}>${kopf}<div class="mn">${esc(fd.trenn)}</div></div>`;
    }

    _aktionenHTML(i) {
      const sp = this.spiel, z = sp.z, s = z.spieler[i], R = D.regeln;
      if (s.bankrott) return '<div class="hinweis">Ausgeschieden</div>';
      if (z.phase === PH.ENDE) return '<div class="hinweis">Spiel beendet</div>';

      if (z.phase === PH.SCHULDEN) {
        if (sp.schuldner() !== i) return `<div class="hinweis">Warte auf ${esc(z.spieler[sp.schuldner()].name)} …</div>`;
        const sch = sp.aktuelleSchuld();
        const an = sch.an === BANK ? 'die Bank' : z.spieler[sch.an].name;
        return `<div class="hinweis">${geldText(sch.betrag)} an ${esc(an)} zahlen<br><small>Grundstücke antippen → Geld beschaffen</small></div>
          <div class="reihe">${knopf('Bezahlen', 'schuldenBezahlen', { s: i }, '', s.geld < sch.betrag ? 'Noch ' + geldText(sch.betrag - s.geld) + ' zu wenig. Tippe deine Grundstücke an.' : null)}
          ${knopf('Aufgeben', 'bankrottFrage', { s: i }, 'rot')}</div>`;
      }
      if (i !== z.aktiv) {
        if (z.phase === PH.VERSTEIGERUNG) return '<div class="hinweis">Versteigerung läuft</div>';
        return '';
      }
      if (z.handel) return '<div class="hinweis">Handel läuft …</div>';
      const handeln = sp.pruefeHandelStart(i) ? '' : knopf('Handeln', 'handelStart', { s: i }, 'zweit klein');

      if (z.phase === PH.WUERFELN) {
        const hinweis = z.nochmal ? 'Pasch! Nochmal würfeln.' : (s.gefaengnis ? 'Im Gefängnis: Pasch würfeln oder freikaufen.' : 'Du bist dran: Würfel antippen.');
        let reihe = '';
        if (s.gefaengnis) {
          reihe += knopf(geldText(R.kaution) + ' zahlen', 'kaution', { s: i }, 'klein', s.geld < R.kaution ? 'Nicht genug Geld.' : null);
          if (s.freikarten.length) reihe += knopf('Freikarte', 'freikarte', { s: i }, 'klein');
        }
        if (handeln) reihe += handeln;
        return `<div class="hinweis">${hinweis}</div>` + (reihe ? `<div class="reihe">${reihe}</div>` : '');
      }
      if (z.phase === PH.ZUGENDE) {
        return `<div class="reihe">${knopf('Zug beenden', 'zugBeenden', { s: i })}${handeln}</div>`;
      }
      if (z.phase === PH.KAUFEN) return '<div class="hinweis">Kaufen oder nicht?</div>';
      if (z.phase === PH.VERSTEIGERUNG) return '<div class="hinweis">Versteigerung läuft</div>';
      return '';
    }

    /* -------------------------- Dialoge -------------------------- */

    _dialogHTML(i) {
      const sp = this.spiel, z = sp.z, s = z.spieler[i];

      // 1) Gezogene Karte
      const k = this.karte[i];
      if (k) {
        return {
          kompakt: true,
          html: `<div class="karte ${k.stapel}"><div class="kart">${k.stapel === 'ereignis' ? 'Ereignis' : 'Gemeinschaft'}</div>
                 <div class="ktext">${esc(k.text)}</div>${knopf('OK', 'karteOk', { s: i })}</div>`
        };
      }
      if (z.phase === PH.ENDE || s.bankrott) { this.uiDialog[i] = null; return null; }

      // 2) Vom Spieler geöffnete Dialoge (nur solange sie noch Sinn ergeben)
      const u = this.uiDialog[i];
      if (u) {
        if (u.art === 'bankrott' && sp.schuldner() === i) return this._bankrottDialog(i);
        if (u.art === 'feld' && z.besitz[u.feld] && z.besitz[u.feld].b === i) return this._feldDialog(i, u.feld);
        if (u.art === 'handel' && this._handelEntwurfGueltig(i, u)) return this._handelEditor(i, u);
        this.uiDialog[i] = null;
      }

      // 3) Was das Spiel gerade verlangt (Versteigerung läuft im Panel)
      if (z.phase === PH.KAUFEN && i === z.aktiv && z.ausstehend) return this._kaufDialog(i, z.ausstehend.feld);
      if (z.handel && z.handel.an === i) return this._angebotDialog(i);
      if (z.handel && z.handel.von === i) return this._wartenDialog(i);
      return null;
    }

    _urkunde(f) {
      const fd = D.felder[f], b = this.spiel.z.besitz[f], z = this.spiel.z;
      const zeile = (a, w, klasse) => `<span class="${klasse || ''}">${a}</span><span class="${klasse || ''}">${w}</span>`;
      const besitzer = b.b !== BANK ? b.b : -2;
      let kopf, rows = '';
      if (fd.typ === 'strasse') {
        const dunkel = DUNKLE_GRUPPEN.includes(fd.gruppe);
        const ganz = besitzer >= 0 && this.spiel.besitztGruppe(besitzer, fd.gruppe);
        const jetzt = n => (besitzer >= 0 && !b.hyp && n === (b.h > 0 ? b.h + 1 : (ganz ? 1 : 0))) ? 'jetzt' : '';
        kopf = `<div class="ukopf" style="background:${D.gruppen[fd.gruppe].farbe};color:${dunkel ? '#fff' : '#000'}"><small>Besitzrechtkarte</small><b>${esc(fd.trenn)}</b></div>`;
        rows += zeile('Miete', geldText(fd.miete[0]), jetzt(0));
        rows += zeile('Ganze Farbgruppe', geldText(fd.miete[0] * 2), jetzt(1));
        for (let h = 1; h <= 4; h++) rows += zeile(`${h} ${h === 1 ? 'Haus' : 'Häuser'}`, geldText(fd.miete[h]), jetzt(h + 1));
        rows += zeile('Hotel', geldText(fd.miete[5]), jetzt(6));
        rows += zeile('Je Haus/Hotel', geldText(fd.haus), 'trenn');
      } else if (fd.typ === 'bahnhof') {
        const n = besitzer >= 0 ? H.BAHNHOEFE.filter(x => z.besitz[x].b === besitzer).length : 0;
        kopf = `<div class="ukopf">${SYM.zug.replace('class="symbol"', 'class="symbol" style="width:22%;margin:0"')}<b>${esc(fd.trenn)}</b></div>`;
        fd.miete.forEach((m, k) => { rows += zeile(`${k + 1} Bahnh${k ? 'öfe' : 'of'}`, geldText(m), (!b.hyp && n === k + 1) ? 'jetzt' : ''); });
      } else {
        kopf = `<div class="ukopf">${(H.WERKE.indexOf(f) === 0 ? SYM.birne : SYM.hahn).replace('class="symbol"', 'class="symbol" style="width:14%;margin:0"')}<b>${esc(fd.trenn)}</b></div>`;
        rows += zeile('Ein Werk', D.werkFaktor[0] + ' × Augen');
        rows += zeile('Beide Werke', D.werkFaktor[1] + ' × Augen');
      }
      rows += zeile('Hypothekwert', geldText(H.hypothekWert(f)), fd.typ === 'strasse' ? '' : 'trenn');
      let status;
      if (b.b !== BANK) {
        status = 'Besitzer: ' + esc(z.spieler[b.b].name);
        if (b.h === 5) status += ' · Hotel'; else if (b.h) status += ` · ${b.h} ${b.h === 1 ? 'Haus' : 'Häuser'}`;
        if (b.hyp) status += ' · <span style="color:#b42318">Hypothek</span>';
      } else status = 'Preis: ' + geldText(fd.preis);
      return `<div class="urkunde">${kopf}<div class="mieten">${rows}</div><div class="status">${status}</div></div>`;
    }

    _feldDialog(i, f) {
      const sp = this.spiel, fd = D.felder[f], b = sp.z.besitz[f];
      let knoepfe = '';
      if (sp.darfVerwalten(i)) {
        if (fd.typ === 'strasse') {
          const gr = sp.pruefeBauen(i, f);
          knoepfe += knopf((b.h === 4 ? 'Hotel' : 'Haus') + ' bauen<br>(' + geldText(fd.haus) + ')', 'bauen', { s: i, f }, '', gr);
          if (b.h > 0) knoepfe += knopf('Verkaufen<br>(+' + geldText(Math.floor(fd.haus / 2)) + ')', 'verkaufen', { s: i, f }, 'zweit', sp.pruefeVerkaufen(i, f));
        }
        if (!b.hyp) knoepfe += knopf('Hypothek aufnehmen<br>(+' + geldText(H.hypothekWert(f)) + ')', 'hypothek', { s: i, f }, 'zweit', sp.pruefeHypothek(i, f));
        else knoepfe += knopf('Hypothek ablösen<br>(' + geldText(H.abloeseBetrag(f)) + ')', 'abloesen', { s: i, f }, '', sp.pruefeAbloesen(i, f));
      } else {
        knoepfe = '<div class="grund">Bauen und Hypotheken gehen, wenn du am Zug bist.</div>';
      }
      knoepfe += knopf('Schließen', 'dialogZu', { s: i }, 'zweit');
      return { html: `<div class="zwei-spalten">${this._urkunde(f)}<div>${knoepfe}</div></div>` };
    }

    _kaufDialog(i, f) {
      const sp = this.spiel, fd = D.felder[f], s = sp.z.spieler[i];
      const versteigern = sp.z.einstellungen.versteigerung;
      const zuWenig = s.geld < fd.preis ? 'Nicht genug Geld. Tippe deine Grundstücke an, um Geld zu beschaffen.' : null;
      return {
        html: `<div class="zwei-spalten">${this._urkunde(f)}<div>
          <h3>Kaufen?</h3>
          ${knopf('Kaufen<br>' + geldText(fd.preis), 'kaufen', { s: i }, '', zuWenig)}
          ${knopf(versteigern ? 'Nicht kaufen<br><small>→ Versteigerung</small>' : 'Nicht kaufen', 'ablehnen', { s: i }, 'zweit')}
        </div></div>`
      };
    }

    _versteigerungPanel(i) {
      const z = this.spiel.z, v = z.versteigerung, fd = D.felder[v.feld], s = z.spieler[i];
      const farbe = fd.typ === 'strasse' ? D.gruppen[fd.gruppe].farbe : '#bbb';
      const fuehrt = v.bieter === BANK ? 'Noch kein Gebot' : geldText(v.gebot) + ' · ' + esc(z.spieler[v.bieter].name);
      let knoepfe;
      if (!v.aktive.includes(i)) knoepfe = '<div class="hinweis">Du bist ausgestiegen.</div>';
      else if (v.bieter === i) knoepfe = '<div class="hinweis">Du hast das höchste Gebot.</div>';
      else {
        knoepfe = '<div class="reihe">' + [1, 10, 50, 100].map(p => knopf('+' + p, 'bieten', { s: i, plus: p }, 'klein',
          v.gebot + p > s.geld ? 'So viel Geld hast du nicht (' + geldText(s.geld) + ').' : null)).join('') + '</div>' +
          `<div class="reihe">${knopf('Aussteigen', 'aussteigen', { s: i }, 'rot klein')}</div>`;
      }
      return `<div class="auktion" style="--gf:${farbe}">
          <div class="a-titel">Versteigerung: <b>${esc(fd.name)}</b></div>
          <div class="gebot">${fuehrt}</div>
          <div class="a-info">Listenpreis ${geldText(fd.preis)} · ${v.aktive.length} bieten noch</div>
        </div>
        <div class="aktionen">${knoepfe}</div>`;
    }

    _bankrottDialog(i) {
      const sp = this.spiel, sch = sp.aktuelleSchuld(), z = sp.z;
      const an = sch.an === BANK ? 'die Bank' : z.spieler[sch.an].name;
      return {
        kompakt: true,
        html: `<h3>Wirklich aufgeben?</h3><p>Du scheidest aus dem Spiel aus. Dein Besitz geht an <b>${esc(an)}</b>.</p>
          <div class="knopfreihe">${knopf('Ja, aufgeben', 'bankrottJa', { s: i }, 'rot')}${knopf('Nein', 'dialogZu', { s: i }, 'zweit')}</div>`
      };
    }

    /* --------------------------- Handel --------------------------- */

    _handelEntwurfGueltig(i, u) {
      const z = this.spiel.z;
      if (u.gegen) return !!z.handel && z.handel.an === i;
      return !this.spiel.pruefeHandelStart(i);
    }

    _teilListe(t) {
      const z = this.spiel.z, l = [];
      if (t.geld) l.push(geldText(t.geld));
      t.felder.forEach(f => l.push(esc(D.felder[f].name) + (z.besitz[f].hyp ? ' <small>(mit Hypothek)</small>' : '')));
      if (t.freikarten) l.push(t.freikarten + '× Gefängnis-Freikarte');
      return l.length ? '<ul class="zusammenfassung">' + l.map(x => '<li>• ' + x + '</li>').join('') + '</ul>' : '<p>nichts</p>';
    }

    _handelEditor(i, u) {
      const sp = this.spiel, z = sp.z;
      if (u.an === null) {
        const partner = z.spieler.map((s, k) => k).filter(k => k !== i && !z.spieler[k].bankrott)
          .map(k => `<div class="knopf" style="--pf:${z.spieler[k].farbe}" data-aktion="handelPartner" data-args="s=${i};an=${k}" data-key="handelPartner|s=${i};an=${k}"><span>${esc(z.spieler[k].name)}</span></div>`).join('');
        return { kompakt: true, html: `<h3>Mit wem möchtest du handeln?</h3><div class="partnerwahl">${partner}</div><div class="knopfreihe">${knopf('Abbrechen', 'dialogZu', { s: i }, 'zweit')}</div>` };
      }
      const spalte = (wer, teil, seite, titel) => {
        const felder = sp.felderVon(wer);
        const auswahl = felder.length ? felder.map(f => {
          if (!sp.istHandelbar(f)) return this._mini(f, null, {}, 'gesperrt').replace('class="mini', `data-grund="Erst alle Gebäude dieser Farbe verkaufen." class="mini`);
          return this._mini(f, 'handelFeld', { s: i, f }, teil.felder.includes(f) ? 'gewaehlt' : '');
        }).join('') : '<small>keine Grundstücke</small>';
        const geldMax = z.spieler[wer].geld;
        const karten = z.spieler[wer].freikarten.length
          ? `<div class="geldwahl">${knopf('Freikarten: ' + teil.freikarten, 'handelKarte', { s: i, seite }, 'klein zweit')}</div>` : '';
        return `<div><h4>${titel}</h4><div class="auswahl">${auswahl}</div>
          <div class="betrag">Geld: ${geldText(teil.geld)} <small>(max. ${geldText(geldMax)})</small></div>
          <div class="geldwahl">${[-100, -10, 10, 100].map(d => knopf((d > 0 ? '+' : '−') + Math.abs(d), 'handelGeld', { s: i, seite, d }, 'klein zweit')).join('')}</div>
          ${karten}</div>`;
      };
      const partnerName = esc(z.spieler[u.an].name);
      return {
        html: `<h3>${u.gegen ? 'Gegenangebot an ' : 'Handel mit '}${partnerName}</h3>
          <div class="handel-spalten">${spalte(i, u.gibt, 'g', 'Du gibst')}${spalte(u.an, u.bekommt, 'b', 'Du bekommst von ' + partnerName)}</div>
          <div class="grund">Grundstücke mit Hypothek: Der neue Besitzer zahlt sofort 10 % Zinsen.</div>
          <div class="knopfreihe">${knopf(u.gegen ? 'Gegenangebot senden' : 'Angebot senden', 'handelSenden', { s: i })}${knopf('Abbrechen', 'dialogZu', { s: i }, 'zweit')}</div>`
      };
    }

    _angebotDialog(i) {
      const z = this.spiel.z, h = z.handel, von = esc(z.spieler[h.von].name);
      return {
        html: `<h3>Angebot von ${von}</h3>
          <div class="handel-spalten"><div><h4>Du bekommst</h4>${this._teilListe(h.gibt)}</div><div><h4>Du gibst</h4>${this._teilListe(h.bekommt)}</div></div>
          <div class="knopfreihe">${knopf('Annehmen', 'handelAnnehmen', { s: i })}${knopf('Gegenangebot', 'handelGegen', { s: i }, 'zweit')}${knopf('Ablehnen', 'handelAblehnen', { s: i }, 'rot')}</div>`
      };
    }

    _wartenDialog(i) {
      const z = this.spiel.z, h = z.handel;
      return {
        kompakt: true,
        html: `<h3>Angebot an ${esc(z.spieler[h.an].name)} gesendet</h3><p>Warte auf Antwort …</p>
          <div class="handel-spalten"><div><h4>Du gibst</h4>${this._teilListe(h.gibt)}</div><div><h4>Du bekommst</h4>${this._teilListe(h.bekommt)}</div></div>
          <div class="knopfreihe">${knopf('Zurückziehen', 'handelAblehnen', { s: i }, 'zweit')}</div>`
      };
    }
  }

  MONO.Anzeige = Anzeige;
  MONO.ui = { esc, geldText, knopf, SITZE, WINKEL };
})();
