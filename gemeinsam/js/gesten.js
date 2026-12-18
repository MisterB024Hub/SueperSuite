/* =====================================================================
   gesten.js – Rechnen für Gesten (ohne Anzeige, mit Node testbar)
   ---------------------------------------------------------------------
   Gemeinsamer Baustein: genutzt von der Startoberfläche (Fenster) und von
   SUITE.Touch.ziehen (touch.js) – also von jeder App, die etwas mit den
   Fingern verschieben, drehen oder vergrößern lässt.

   Ein Fenster (oder ein anderes verschiebbares Element) hat eine Lage:
     { x, y,   Mitte in Pixeln
       w,      Drehwinkel in Grad (0 = lesbar von der unteren Tischkante)
       s }     Größe als Faktor (1 = normal)

   Gesten:
   - EIN Finger: Ziehen wie ein Blatt Papier auf dem Tisch. Der angefasste
     Punkt folgt dem Finger. Fasst man außerhalb der Mitte an, dreht sich
     das Fenster in Zugrichtung mit (wie ein Blatt, das man an der Ecke zieht).
   - ZWEI Finger: verschieben, drehen und vergrößern/verkleinern zugleich.
   ===================================================================== */
(function () {
  'use strict';
  const SUITE = window.SUITE = window.SUITE || {};

  // Standardgrenzen für die Größe: "nicht zu groß", ein Fenster bleibt ein Fenster.
  // zweiFinger/eckeZiehen nehmen auf Wunsch eigene Grenzen (min, max).
  const GROESSE_MIN = 0.6, GROESSE_MAX = 1.6;

  const begrenzt = (wert, min, max) => Math.min(max, Math.max(min, wert));

  // Winkel auf den Bereich -180 … 180 Grad bringen
  function normWinkel(w) {
    w = ((w + 180) % 360 + 360) % 360 - 180;
    return w === -180 ? 180 : w;
  }

  /* Welche Tischkante liegt dem Punkt (x, y) am nächsten?
     Liefert den Drehwinkel, mit dem ein Fenster für eine Person an dieser
     Kante lesbar ist: unten 0°, oben 180°, links 90°, rechts -90°. */
  function kantenWinkel(x, y, W, H) {
    const abstaende = [[H - y, 0], [y, 180], [x, 90], [W - x, -90]];
    abstaende.sort((a, b) => a[0] - b[0]);
    return abstaende[0][1];
  }

  // Auf das nächste Vielfache von 90° einrasten (für maximierte Fenster)
  function einrasten(w) {
    return normWinkel(Math.round(w / 90) * 90);
  }

  /* Zwei Finger. start = Lage des Fensters beim Aufsetzen.
     a0/b0 = Fingerorte beim Aufsetzen, a1/b1 = jetzt. Jeweils {x, y}.
     Verschiebung = Bewegung der Mitte zwischen den Fingern,
     Drehung = Änderung des Winkels der Verbindungslinie,
     Größe = Änderung des Fingerabstands. */
  function zweiFinger(start, a0, b0, a1, b1, min, max) {
    const w0 = Math.atan2(b0.y - a0.y, b0.x - a0.x), w1 = Math.atan2(b1.y - a1.y, b1.x - a1.x);
    const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y), d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
    return {
      x: start.x + ((a1.x + b1.x) - (a0.x + b0.x)) / 2,
      y: start.y + ((a1.y + b1.y) - (a0.y + b0.y)) / 2,
      w: normWinkel(start.w + (w1 - w0) * 180 / Math.PI),
      s: begrenzt(start.s * d1 / Math.max(1, d0), min || GROESSE_MIN, max || GROESSE_MAX)
    };
  }

  /* Ein Finger, ein kleiner Bewegungsschritt von "alt" nach "neu".
     halbDiag = halbe Diagonale des Fensters in Pixeln: Je weiter außen der
     Finger anfasst, desto stärker dreht sich das Fenster mit. In der Mitte
     angefasst dreht es sich gar nicht. */
  function einFinger(lage, alt, neu, halbDiag) {
    const rx = lage.x - alt.x, ry = lage.y - alt.y;   // vom Finger zur Mitte (vorher)
    const nx = lage.x - neu.x, ny = lage.y - neu.y;   // dasselbe nach der Bewegung
    const laenge = Math.hypot(rx, ry);
    let dreh = 0;
    if (laenge > 1 && Math.hypot(nx, ny) > 1) {
      dreh = Math.atan2(ny, nx) - Math.atan2(ry, rx);
      if (dreh > Math.PI) dreh -= 2 * Math.PI; else if (dreh < -Math.PI) dreh += 2 * Math.PI;
      dreh *= 0.5 * Math.min(1, laenge / Math.max(1, halbDiag));   // nahe der Mitte: kaum Drehung
    }
    const cos = Math.cos(dreh), sin = Math.sin(dreh);
    return {
      x: neu.x + rx * cos - ry * sin,     // der angefasste Punkt bleibt unter dem Finger
      y: neu.y + rx * sin + ry * cos,
      w: normWinkel(lage.w + dreh * 180 / Math.PI),
      s: lage.s
    };
  }

  /* Größe über die Ecke ändern (mit der Maus): Abstand des Mauszeigers zur
     Fenstermitte vorher/nachher. */
  function eckeZiehen(start, a0, a1, min, max) {
    const d0 = Math.hypot(a0.x - start.x, a0.y - start.y), d1 = Math.hypot(a1.x - start.x, a1.y - start.y);
    return Object.assign({}, start, { s: begrenzt(start.s * d1 / Math.max(1, d0), min || GROESSE_MIN, max || GROESSE_MAX) });
  }

  // Die Fenstermitte bleibt immer auf dem Bildschirm
  function aufBildschirm(lage, W, H) {
    return Object.assign({}, lage, { x: begrenzt(lage.x, 0, W), y: begrenzt(lage.y, 0, H) });
  }

  SUITE.Gesten = { kantenWinkel, einrasten, normWinkel, zweiFinger, einFinger, eckeZiehen, aufBildschirm, GROESSE_MIN, GROESSE_MAX };
})();
