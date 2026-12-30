// Feine Kacheln des Klosterhofs und der Nebelklamm: die Pfeiler der Kreuzgänge und die dicken Pfeiler im Hof. Beide stehen überall im Blick und
// tragen die Fackeln; darum sind sie bis in die Tiefe gemeißelt. In der Mitte jeder Seite bleibt Platz für die Platte der Fackel (deko/fackel.ts).
import { emi, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { Gebein } from '../../deko/gebein';
import { Bildwerk, cell, cloud, rot } from '../../deko/werkzeug';
import { DARK, STONE } from '../common';
import { T } from '../ids';
import { imBogen, moos } from './kloster-mauern';
import { bruch, Meissel, rauschen } from './meissel';
import { davor, FEIN, ort, schein, vorn, type Fein } from './werk';

const BAND = ['#8a3f14', '#d0701e', '#ff9a2e', '#ffd48a'].map((c) => emi(c));
const EISEN = ramp('#08080d', '#14141c', '#242530', '#393b49', '#555868', '#80849a');
const ROST = ramp('#0e0706', '#1d0e0a', '#331a12', '#4d291b', '#693c28', '#84553c');

const kreis = (u: number, r: number): number => Math.sqrt(Math.max(0, 1 - (u / r) ** 2));
/** Licht auf einem Rundstab: links der Mitte am hellsten, nach rechts fällt er in den Schatten */
const rundung = (u: number, r: number): number => 0.9 - Math.abs(u / r + 0.24) * 1.9 - (u > r * 0.55 ? 0.4 : 0);

// ---------------------------------------------------------------- Pfeiler der Kreuzgänge

/** Mitte der beiden Felder und ihre halbe Breite */
const FELD = [19.6, 44.4],
  HALB = 8.6;

/** Der Schaft: an den Ecken gewundene Säulchen, in der Mitte ein Dienst, dazwischen tiefe Felder, in denen steinerne Dornen ranken */
function schaft(seed: number): Meissel {
  const m = new Meissel([STONE]);
  const korn = rauschen(seed, 24, 20),
    gross = rauschen(seed + 1, 9, 6),
    fleck = rauschen(seed + 2, 7, 4);
  m.alle((x, y, i) => {
    const ecke = x < 32 ? x - 5.4 : x - 58.6,
      mitte = x - 32,
      v = Math.abs(x - (x < 32 ? FELD[0] : FELD[1]));
    const narbe = (gross(x, y) > 0.82 ? 1.5 : 0) + (korn(x, y) > 0.87 ? 0.9 : 0);
    const T = fleck(x, y) > 0.66 ? 0.5 : fleck(x, y) < 0.32 ? -0.5 : 0;
    if (Math.abs(ecke) < 5.2) {
      // gewunden wie ein Seil, links und rechts gegenläufig
      const w = (((y + (x < 32 ? 1 : -1) * ecke * 1.15) % 8) + 8) % 8;
      m.h[i] = 2.4 + kreis(ecke, 5.2) * 3.6 + Math.sin((w / 8) * Math.PI) * 1.5 - (w < 1.3 ? 1.6 : 0) - narbe;
      m.ton[i] = rundung(ecke, 5.2) * 0.8 + T;
    } else if (Math.abs(mitte) < 3.4) {
      m.h[i] = 2.6 + kreis(mitte, 3.4) * 3.2 - narbe;
      m.ton[i] = rundung(mitte, 3.4) + 0.2 + T;
    } else if (v < HALB) {
      // das Feld: Rahmen, Absatz, Grund
      const b = HALB - v;
      m.h[i] = b < 1.3 ? 4 : b < 2.5 ? 2 : 0.4 + (korn(x, y) - 0.5) * 0.7;
      m.ton[i] = b < 2.5 ? T : -0.7;
    } else (m.h[i] = 0.6), (m.ton[i] = -0.8);
  });
  return m;
}
/** Eine Dornenranke im Feld um cx, von Zeile a bis b; sie schlängelt sich alle 32 Punkte einmal und läuft so von Kachel zu Kachel weiter */
function ranke(m: Meissel, cx: number, a: number, b: number, s: number): void {
  const sx = (y: number): number => cx + s * Math.sin((y / 32) * Math.PI * 2) * 3;
  m.feld(cx - 6, a, 12, b - a, (x, y, i) => {
    const d = Math.abs(x - sx(y)) * 0.88;
    if (d < 1.7) (m.h[i] = Math.max(m.h[i], 1.4 + kreis(d, 1.7) * 2.2)), (m.ton[i] = 0.3);
  });
  for (let y = Math.ceil(a / 5.4) * 5.4 + 1; y < b - 3; y += 5.4) {
    const q = Math.round(y / 5.4) & 1 ? 1 : -1,
      x = sx(y);
    // Dorn: nach außen und nach oben
    m.kerbe(x + q, y, x + q * 4.6, y - 3.2, 1.15, 2.6);
  }
}
/** Rand um einen Bogen (cx, halbe Breite, Kämpfer ys): innen das Feld, darüber voller Stein */
function spitzbogen(m: Meissel, cx: number, ys: number, oben: number): void {
  m.feld(cx - 10, oben, 20, ys - oben, (x, y, i) => {
    if (Math.abs(x - cx) >= HALB + 1.2) return;
    const d = imBogen(x, y, cx, HALB - 2.2, ys);
    if (d > 0) return;
    m.h[i] = d > -1.6 ? 4.6 : 2.4 + (cloud(x / 2, y / 2, 0, 8717) - 0.5);
    m.ton[i] = d > -1.6 ? 0.5 : -0.4;
  });
}
/** Vierpass um (cx, cy): ein tiefes Loch aus vier Kreisen mit erhabenem Rand */
function vierpass(m: Meissel, cx: number, cy: number): void {
  m.feld(cx - 9, cy - 9, 18, 18, (x, y, i) => {
    const u = Math.abs(x - cx),
      v = Math.abs(y - cy);
    if (u > HALB || v > HALB) return;
    const d = Math.min(Math.hypot(u - 3.3, v), Math.hypot(u, v - 3.3)) - 3.7;
    m.h[i] = d < 0 ? 0 : d < 1.4 ? 4.6 : 2.6 + (cloud(x / 2, y / 2, 0, 8707) - 0.5);
    m.ton[i] = d < 0 ? -1.2 : d < 1.4 ? 0.5 : 0;
  });
}

/** 0 = unten, mit Zierring, Vierpässen und Sockel; 1 = oben, unter dem Gesims (Zeile 32) sitzt das Kapitell */
function pfeiler(oben: boolean): Pix {
  const m = schaft(oben ? 8710 : 8700);
  if (oben) {
    for (const [k, cx] of FELD.entries()) {
      ranke(m, cx, 57, 64, k ? -1 : 1);
      ranke(m, cx, 0, 23, k ? -1 : 1);
      spitzbogen(m, cx, 61, 47);
    }
    m.riss(28, 2, 1.7, 20, 8713);
    m.riss(56, 50, 1.9, 14, 8714);
    // Fuß des nächsten Geschosses
    m.profil(24, [3.6, 6, 6.8, 5.4, 4, 5.2, 6.8, 6.6], { ton: 0.4, seed: 50 });
    // Kapitell: Deckplatte mit Zahnschnitt, darunter zwei Reihen Blätter, die sich an der Spitze einrollen, darunter der Halsring
    m.profil(32, [5.4, 7.6, 8.2, 7.8, 6.4], { ton: 0.7, seed: 51 });
    m.feld(0, 36, 64, 2, (x, _y, i) => void (((x + 64) % 4) < 1.6 && ((m.h[i] = 2.4), (m.ton[i] = -0.8))));
    for (const reihe of [1, 0]) m.feld(0, 37, 64, 10, (x, y, i) => {
      const X = x + (reihe ? 5.33 : 0) + 64,
        n = Math.floor(X / 10.667),
        u = (X % 10.667) - 5.333,
        v = (y - 37) / (reihe ? 6.2 : 9);
      if (reihe === 0 && n === 9 && v > 0.45) return;
      // Blatt: oben schmal, in der Mitte breit, gezackt, unten zur Spitze eingerollt
      const w = 4.9 * Math.sin(Math.min(1, 0.34 + v * 0.62) * Math.PI) ** 0.6 - (Math.floor(y) % 3 === 0 ? 0.9 : 0);
      if (v < 0 || v > 1 || Math.abs(u) > w) return void (reihe && ((m.h[i] = 1.2), (m.ton[i] = -0.9)));
      const rolle = v > 0.66 ? Math.sin(((v - 0.66) / 0.34) * Math.PI) * 2.4 : 0;
      m.h[i] = (reihe ? 3 : 4.6) + v * 1.4 + rolle + kreis(u, 5.6) * 1.2 - (Math.abs(u) < 0.6 ? 1.3 : Math.abs(Math.abs(u) - 2.7 - v) < 0.5 ? 0.8 : 0);
      m.ton[i] = (reihe ? -0.5 : 0.4) - (u > 2 ? 0.5 : 0);
    });
    m.profil(46, [4.4, 6, 5.2, 2.2], { ton: 0.4, seed: 49 });
    return m.bild({ ref: 4.4, base: 2.7 });
  }
  for (const [k, cx] of FELD.entries()) {
    ranke(m, cx, 0, 21, k ? -1 : 1);
    vierpass(m, cx, 37.4);
  }
  m.riss(8, 30, 1.4, 18, 8703);
  m.riss(36, 2, 1.8, 18, 8704);
  // Zierring: zwei Wülste, dazwischen Nagelköpfe
  m.profil(20, [3.4, 5.8, 6.4, 4.6, 3, 3, 3, 3, 4.8, 6.6, 6, 3], { ton: 0.5, seed: 52 });
  m.feld(0, 23, 64, 5, (x, y, i) => {
    const u = ((x + 64) % 6.4) - 3.2,
      d = Math.abs(u) + Math.abs(y - 25.5);
    const fehlt = [2, 7].includes(Math.floor((((x % 64) + 64) % 64) / 6.4));
    if (d < 2.9 && !fehlt) (m.h[i] = 3.4 + (2.9 - d) * 1.5), (m.ton[i] = u < 0 ? 0.5 : -0.3);
    else m.ton[i] = -0.8;
  });
  // Sockel: Wulst, Kehle, Platte; eine Ecke ist abgeschlagen
  m.profil(47, [4, 6.4, 7.4, 7.4, 6, 3.8, 3.2, 5.4, 7.6, 8, 8, 8, 8, 8, 7.8, 5.6, 2], { ton: 0.5, seed: 53, rau: 1 });
  m.feld(0, 55, 64, 8, (x, y, i) => {
    if (Math.abs(((x + 64) % 32) - 31) < 0.8) m.h[i] -= 2.6;
    if (Math.hypot(x - 24, y - 55) < 4.6 + (cloud(x / 2, y / 2, 0, 8705) - 0.5) * 3) (m.h[i] -= 3), (m.ton[i] -= 0.5);
  });
  const o = m.bild({ ref: 4.4, base: 2.7 });
  // in den Vierpässen sitzen Schädel, aus demselben Stein gehauen
  const p = new Bildwerk(),
    G = new Gebein(p, STONE, 0.7, 8709, { much: 0.2 }),
    at = ort(FEIN);
  for (const [k, cx] of FELD.entries()) G.schaedel(rot(k ? 16 : -16, 6, 0), at(cx, 40.4, 0), 0.74, { jaw: 0.15 });
  davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 1, dy: 1, k: 0.6 });
  return moos(m, o, 8706, 0.05, 46);
}

// ---------------------------------------------------------------- dicke Pfeiler

/** Buckelquader: ein glatt geschlagener Rand, in der Mitte steht der rohe Stein */
function buckel(seed: number, R: Col[]): Meissel {
  const m = new Meissel([R, EISEN, ROST]).quader(Meissel.verband(32, 32), seed, { rau: 0.5, platten: 6, scharten: 1.4, wackel: 1.4, rund: 2 });
  const flach = bruch(8731, 9),
    grob = rauschen(8732, 13),
    korn = rauschen(8733, 30);
  m.alle((x, y, i) => {
    if (m.fuge[i]) return;
    const X = (((x + (y < 32 ? 0 : 16)) % 32) + 32) % 32,
      Y = y % 32;
    const e = Math.min(X, 32 - X, Y, 32 - Y) + (grob(x, y) - 0.5) * 2.6;
    if (e < 4.6) {
      // Randschlag: feine Hiebe quer zur Kante
      const quer = Math.min(X, 32 - X) < Math.min(Y, 32 - Y) ? y + x * 0.3 : x + y * 0.3;
      m.h[i] = Math.min(m.h[i], 2.6) - (((quer % 4) + 4) % 4 < 1 && korn(x, y) > 0.4 ? 0.5 : 0);
      return void (m.ton[i] += 0.3);
    }
    const t = Math.min(1, (e - 4.6) / 3.4);
    m.h[i] = 3 + Math.sin((t * Math.PI) / 2) * 3 + flach(x, y) * 0.62 * t - (korn(x, y) > 0.84 ? 1.1 : 0);
  });
  return m.fahnen(8722, -0.5, 0, 999, 0.3);
}
/** Eisen: wo es rostet, ein anderer Stoff */
function eisern(m: Meissel, i: number, x: number, y: number, h: number, ton = 0): void {
  const r = cloud(x / 4, y / 5, 0, 8734) * 0.7 + cloud(x / 1.6, y / 1.8, 0, 8735) * 0.3;
  m.h[i] = h;
  m.stoff[i] = r > 0.6 ? 2 : 1;
  m.ton[i] = ton;
  m.fest[i] = -1;
}
/** eine Klammer über der Fuge: zwei Köpfe, dazwischen ein Steg; darunter läuft der Rost */
function klammer(m: Meissel, cx: number, cy: number, L: number): void {
  m.feld(cx - 4, cy + 3, 8, 12, (x, y, i) => void (m.stoff[i] === 0 && cloud(x / 1.2, 0, 0, 8736) > 0.45 + (y - cy) * 0.025 && ((m.stoff[i] = 2), (m.ton[i] = -1))));
  m.feld(cx - 5, cy - L, 10, 2 * L, (x, y, i) => {
    const v = Math.abs(y - cy),
      u = Math.abs(x - cx);
    const kopf = v > L - 5,
      w = kopf ? 4 : 1.8;
    if (u < w && v < L - 0.5) eisern(m, i, x, y, 6.4 + (w - u) * 0.5 + (kopf && Math.hypot(u, v - L + 2.8) < 1.3 ? 1.6 : 0), 0.4);
  });
}

/** 0 = unten, mit Sockel, Klammern und Moos; 1 = oben: darum liegt ein eiserner Gurt, in dem Licht brennt */
export function hofpfeiler(oben: boolean, R: Col[] = DARK, F: Col[] = BAND, base = oben ? 1.62 : 1.7, tint: [number, number, number] = [1.14, 1, 0.86]): Pix {
  const m = buckel(oben ? 8721 : 8720, R);
  if (oben) {
    m.riss(12, 42, 1.3, 18, 8723);
    m.riss(50, 4, 1.8, 18, 8724);
    // Bänder: sie halten den Gurt und laufen oben und unten in eine Lilie aus
    m.feld(20, 0, 24, 64, (x, y, i) => {
      const u = Math.abs(x - 32),
        v = Math.abs(y - 29.5);
      if (v > 25) return;
      const w = v < 15 ? 2.8 : v < 17 ? 4 : v < 25 ? 2.8 * (1 - (v - 17) / 8) + 0.5 : 0;
      const blatt = v > 15 && v < 22 ? Math.abs(Math.hypot(u - 4.6, v - 17.6) - 2.6) < 1.1 && (u > 4 || v < 18) : false;
      if (u < w || blatt) eisern(m, i, x, y, 6.2 + kreis(u, 6) * 1.4 + (v < 15 && u < 1.5 && Math.abs((v % 6) - 4) < 1.4 ? 1.6 : 0), 0.2);
    });
    // Ruß über dem Gurt, Rost darunter
    m.feld(0, 12, 64, 12, (x, y, i) => void (m.stoff[i] === 0 && cloud(x / 4, y / 7, 0, 8737) > 0.4 + (24 - y) * 0.035 && (m.ton[i] -= 1)));
    m.feld(0, 37, 64, 14, (x, y, i) => void (m.stoff[i] === 0 && cloud(x / 1.4, y / 30, 0, 8738) > 0.56 + (y - 37) * 0.022 && ((m.stoff[i] = 2), (m.ton[i] = -1.2))));
    // der Gurt: zwei Schienen mit Nieten, dazwischen Schlitz an Schlitz das Licht; Dornen stehen nach oben und unten ab
    m.feld(0, 23, 64, 14, (x, y, i) => {
      const r = y - 23,
        u = ((x + 64) % 8) - 4;
      if (r < 5 || r > 8) {
        const q = r < 5 ? r : r - 8,
          niete = Math.hypot(((x + 60) % 8) - 4, q - 2.4) < 1.3;
        return eisern(m, i, x, y, [5.4, 7.2, 7, 6.6, 4.4, 2.4][clamp(Math.floor(q), 0, 5)] + (niete ? 1.6 : 0), niete ? 0.4 : 0);
      }
      if (Math.abs(u) > 3) return eisern(m, i, x, y, 6, 0.3);
      m.h[i] = 0.4;
      m.fest[i] = F[clamp(Math.floor(2.7 - Math.abs(u) * 0.42 - (y < 29 ? 0.7 : 0) + (cloud(x / 3, 0, 0, 8725) - 0.4)), 0, 3)];
    });
    for (let x = 8; x < 64; x += 16) for (const s of [-1, 1]) m.feld(x - 3, s < 0 ? 17 : 37, 6, 6, (X, y, i) => {
      const t = s < 0 ? (23 - y) / 6 : (y - 37) / 6;
      if (Math.abs(X - x) < 2.4 * (1 - t) + 0.3) eisern(m, i, X, y, 6.4 - t * 1.5 - Math.abs(X - x) * 0.5, X < x ? 0.6 : -0.2);
    });
    const o = m.bild({ base });
    schein(o, 32, 29.5, 44, tint, (_x, y) => Math.abs(y - 29.5) < 8);
    return o;
  }
  m.riss(11, 6, 1.4, 22, 8726);
  // Krallen: drei flache Furchen quer über den Stein
  for (let k = 0; k < 3; k++) for (let s = 0; s < 3; s++) m.kerbe(38 + k * 4 - s * 2.4, 6 + s * 6 + k * 1.3, 38 + k * 4 - s * 2.4 - 2.4, 12 + s * 6 + k * 1.3, s === 1 ? 1.3 : 0.9, -2.2);
  klammer(m, 32, 32, 9);
  // Sockel: Wulst, Kehle mit Nagelköpfen, Platte
  m.profil(43, [3.8, 6, 6.8, 6, 3.4, 2.6, 2.6, 2.6, 4.4, 6.4, 6.8, 6.6, 6.6, 6.6, 6.6, 6.6, 6.6, 6.6, 6.4, 4.6, 1.4], { ton: 0.5, seed: 56, rau: 1.1 });
  m.feld(0, 47, 64, 4, (x, y, i) => {
    const u = ((x + 64) % 8) - 4,
      n = Math.floor((((x % 64) + 64) % 64) / 8),
      d = Math.abs(u) + Math.abs(y - 49) * 1.2;
    m.stoff[i] = 0;
    if (d < 3.2 && n !== 5) (m.h[i] = 3 + (3.2 - d) * 1.4), (m.ton[i] = u < 0 ? 0.6 : -0.2);
    else m.ton[i] = -0.8;
  });
  m.feld(0, 43, 64, 21, (_x, _y, i) => void (m.stoff[i] = 0));
  m.feld(0, 53, 64, 10, (x, y, i) => {
    const X = (x + 80) % 32,
      e = Math.min(X, 32 - X, y - 53, 63 - y);
    if (Math.min(X, 32 - X) < 0.8) m.h[i] -= 2.8;
    else if (e > 2.4) m.h[i] += 0.5 + bruch(8739, 9)(x, y) * 0.3;
    if (Math.hypot(x - 50, y - 53) < 4.8 + (cloud(x / 2, y / 2, 0, 8728) - 0.5) * 3) (m.h[i] -= 2.6), (m.ton[i] -= 0.5);
  });
  return moos(m, m.bild({ base }), 8729, 0.08, 34);
}

export const klosterSaeulen: Fein = {
  [T.PILLAR]: () => pfeiler(false),
  [T.PILLAR_TOP]: () => pfeiler(true),
  [T.BIGPILLAR]: () => hofpfeiler(false),
  [T.BIGPILLAR2]: () => hofpfeiler(true),
};
