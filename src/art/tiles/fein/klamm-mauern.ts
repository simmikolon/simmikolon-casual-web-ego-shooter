// Feine Kacheln der Nebelklamm, dritter Teil: was Menschen gebaut haben – die Mauern, Zinnen und Runensteine der Höfe, Brunnen und Türsturz,
// der Mondhof mit seinen Pfeilern, dazu Mondstein, Menhir und die Kohlebecken. Fugen, Gesimse und Bänder liegen, wo sie in den groben
// Kacheln liegen (tiles/klamm.ts, tiles/stadt.ts), denn dort passen die Nachbarn an.
import { emi, hex, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { cell, cloud, zig } from '../../deko/werkzeug';
import { CRYPT, DARK, HEAT, IRON, STONE, TOWN } from '../common';
import { OBSID } from '../hoelle';
import { T } from '../ids';
import { bewuchs, fels, KLAMMOOS } from './klamm-fels';
import { EIS, gesims, laeufer, LAEUFER, LILA, mauerchen, moos, NACHT, PINK } from './kloster-mauern';
import { rundung, runenstein, schaft, stab } from './kloster-pfeiler';
import { hofpfeiler } from './kloster-saeulen';
import { raute } from './krypta-mauern';
import { bruch, Meissel, rauschen, zellen, ZEICHEN, type Hieb } from './meissel';
import { FEIN, schein, type Fein } from './werk';

const TOWN_DARK = ramp('#12141f', '#212534', '#343a4e', '#4b526a', '#666e88', '#8890a8');
const ROST = ramp('#0e0706', '#1d0e0a', '#331a12', '#4d291b', '#693c28');
const BLEICH = ramp('#04070c', '#081019', '#0d1b28', '#15303f', '#23495a');
export const GEIST = ['#0b4a32', '#17865a', '#29bd82', '#3dffa6'].map((c) => emi(c));
const FAHL = ['#4a8a74', '#8fd8b8', '#d4ffe9', '#f4fffa'].map((c) => emi(c));
const LIMONE = ['#3c6a10', '#74b81c', '#b6ff3d', '#ecffc4'].map((c) => emi(c));
const AMBER = ['#6c3408', '#b8640f', '#ffb52e', '#ffe6a8'].map((c) => emi(c));
const MOND = ['#24406c', '#3f6aa0', '#7fb2e6', '#c9e6ff'].map((c) => emi(c));
const VOLLMOND = ['#4a78ac', '#7fb2e6', '#c9e6ff', '#f2fbff'].map((c) => emi(c));

// ---------------------------------------------------------------- Mauern

const GROSS: Hieb = { fuge: 2, rau: 0.5, platten: 4, kante: 2.8, hoch: 3.6, scharten: 1.8, ton: 0.9, wackel: 2.2 };

/** Große Quader, einen Schritt breit, jede zweite Reihe um die Hälfte versetzt; das Wasser läuft daran herab */
export function quaderwerk(seed: number, R: Col[], risse = 1): Meissel {
  const m = new Meissel([R]).quader(Meissel.verband(64, 32), seed, GROSS).fahnen(seed + 3, -0.6, 0, 999, 0.3);
  const fleck = rauschen(seed + 4, 7),
    flechte = rauschen(seed + 5, 16),
    hieb = rauschen(seed + 6, 9);
  m.alle((x, y, i) => {
    if (m.fuge[i]) return;
    m.ton[i] += fleck(x, y) > 0.66 ? 0.5 : fleck(x, y) < 0.34 ? -0.5 : 0;
    // Spuren vom Zweispitz: kurze schräge Schläge, die nur hier und da noch zu sehen sind
    if (hieb(x, y) > 0.72 && (((x * 1.4 + y + hieb(y, x) * 9) % 7) + 7) % 7 < 1.2) m.h[i] -= 0.6;
    // Flechten: kleine helle Krusten
    if (flechte(x, y) > 0.8) (m.h[i] += 0.5), (m.ton[i] += 0.5);
  });
  m.riss(14, 5, 1.1, 24, seed + 7, { ast: 0.12 });
  if (risse > 1) m.riss(46, 38, 1.9, 24, seed + 8);
  // eine Ecke ist abgesprengt
  m.feld(24, 26, 16, 12, (x, y, i) => {
    const d = Math.hypot(x - 31.5, (y - 33) * 1.2) - 4.6 + (flechte(y, x) - 0.5) * 4;
    if (d < 0) (m.h[i] = Math.min(m.h[i], 1 - d * 0.1)), (m.ton[i] = -0.6);
  });
  return m;
}
export function quaderwand(seed: number, R: Col[], base: number, o: { risse?: number; moos?: number } = {}): Pix {
  const m = quaderwerk(seed, R, o.risse),
    p = m.bild({ base });
  return o.moos ? moos(m, p, seed + 9, o.moos, 34, KLAMMOOS) : p;
}

/** Zinnenkranz: Zinne, Scharte, Zinne, Scharte; darunter ein Gesims und ein Band, in das leuchtende Steine gefasst sind */
function zinnen(seed: number, R: Col[], base: number, F: Col[][]): Pix {
  const m = laeufer(seed, [R]);
  const korn = rauschen(seed + 1, 22),
    flach = bruch(seed + 2, 8),
    zack = rauschen(8851, 18);
  m.feld(0, 0, 64, 24, (x, y, i) => {
    const n = Math.floor(x / 32),
      u = x - n * 32,
      e = Math.min(u, 20 - u);
    // die Ecke der zweiten Zinne ist weggeschlagen, die erste nur bestoßen
    const weg = n ? 7 - (20 - u) * 0.75 : 2.4 - e * 0.9;
    m.fuge[i] = 0;
    if (u < 20 && y > weg + (zack(x, y) - 0.5) * 4) {
      const stein = y < 5 ? 0 : y < 14 ? 1 : 2,
        fuge = Math.abs(y - 5.4) < 0.7 || Math.abs(y - 14.4) < 0.8 || (stein === 1 && Math.abs(u - 12.5) < 0.7) || (stein === 2 && Math.abs(u - 7) < 0.7);
      const id = stein * 3 + (stein === 1 && u > 12.5 ? 1 : 0) + (stein === 2 && u > 7 ? 1 : 0);
      // oben die Deckplatte, sie steht vor
      m.h[i] = (stein ? 3.2 : 5) - (e < 1.2 ? 1.2 : 0) - (fuge ? 2 : 0) + flach(x, y) * 0.22 - (korn(x, y) > 0.85 ? 1 : 0);
      m.ton[i] = (cell(id, n, 0, seed) - 0.5) * 1.5 + (stein ? 0 : 0.6);
      return;
    }
    // die Scharte: dahinter ist Nacht, links sieht man die Wange der Zinne, unten die Sohle
    m.h[i] = -3;
    const wange = u > 19 && u < 23.4 - (y > 18 ? 0 : (18 - y) * 0.06) && y > 3 + (n ? 6 : 0);
    m.fest[i] = y > 20.6 ? R[korn(x, y) > 0.5 ? 2 : 1] : wange ? R[korn(x, y) > 0.62 ? 1 : 0] : NACHT;
  });
  m.profil(23, [2, 4.8, 6, 6, 5.4, 4.4, 2.4, 0.6, 0.2], { ton: 0.6, seed: 41 });
  // das Band: vertieft, zwischen den Steinen Nagelköpfe
  m.feld(0, 32, 64, 7, (x, y, i) => {
    const u = (x % 16) - 0.5 - 15.5,
      d = Math.min(Math.abs(u), Math.abs(u + 16)) + Math.abs(y - 35.4);
    m.fuge[i] = 0;
    m.h[i] = d < 2.4 ? 2 + (2.4 - d) * 1.3 : 0.8 + (korn(x, y) - 0.5) * 0.7;
    m.ton[i] = d < 2.4 ? 0 : -0.6;
  });
  m.profil(39, [3, 5, 5, 3.4, 1.6, 0.4], { ton: 0.5, seed: 42 });
  m.riss(8, 6, 1.5, 15, seed + 3, { tief: 1.8 });
  m.riss(46, 24, 1.7, 26, seed + 4);
  // unter den Scharten hat der Regen gestanden
  m.feld(0, 23, 64, 41, (x, y, i) => void ((x % 32) > 18 && cloud(x / 1.6, y / 16, 0, seed + 5) > 0.42 + (y - 23) * 0.008 && (m.ton[i] -= 0.8)));
  const o = moos(m, m.bild({ base }), seed + 6, 0.02, 20, KLAMMOOS);
  raute(o, [8, 24, 40, 56], 35.4, 2.6, (k) => F[k & 1], R);
  for (const [k, x] of [8, 24, 40, 56].entries()) {
    const c = F[k & 1][1];
    schein(o, x, 35.4, 7, [1 + ((c >> 16) & 255) / 640, 1 + ((c >> 8) & 255) / 640, 1 + (c & 255) / 640]);
  }
  return o;
}

/** Sturz über einer Steintür: ein schwerer Balken, darin zwei Reihen Zacken, tief geschnitten wie ein Gebiss */
function tuersturz(): Pix {
  const m = new Meissel([DARK, STONE]).quader([{ x: 0, y: 0, w: 64, h: 32 }], 10101, GROSS).fahnen(10102, -0.6, 0, 32, 0.3);
  const korn = rauschen(10103, 24),
    flach = bruch(10104, 8),
    fleck = rauschen(10105, 6);
  m.feld(0, 37, 64, 22, (x, y, i) => {
    // Zacken wie im groben Bild: alle 16 Punkte einer, die Spitzen bei 44, die Täler bei 52
    const z = 44 + Math.abs((x % 16) - 8),
      d = y - z;
    m.fuge[i] = 0;
    m.stoff[i] = 1;
    m.ton[i] = (fleck(x, y) - 0.5) * 1.6;
    m.h[i] = 3.4 + flach(x, y) * 0.2;
    if (Math.abs(d) < 3.2) (m.h[i] = 5.6 - Math.abs(d) * 0.6), (m.ton[i] += 0.5);
    else if (d > 0 && d < 5.4) (m.h[i] = -0.4), (m.ton[i] = -1);
    else if (d < -3.2 && d > -4.8) m.h[i] = 1.4;
    // unter jedem Zahn sitzt noch einer, kleiner
    else if (d >= 5.4) m.h[i] = 4 - (korn(x, y) > 0.8 ? 1 : 0);
    if (korn(x, y) > 0.86) m.h[i] -= 1.1;
  });
  m.profil(32, [0.4, 3.6, 5.6, 6, 5, 2.6], { ton: 0.5, stoff: 1, seed: 43 });
  m.profil(58, [2, 4.6, 5.2, 4.4, 2.4, 0.4], { ton: 0.4, stoff: 1, seed: 44 });
  m.riss(20, 4, 1.3, 26, 10106);
  m.riss(51, 34, 1.7, 24, 10107);
  // zwei Zähne fehlen
  for (const x0 of [24, 56]) m.feld(x0 - 4, 40, 9, 9, (x, y, i) => void (Math.hypot(x - x0, y - 44) + (korn(x, y) - 0.5) * 3 < (x0 === 24 ? 4.4 : 2.6) && ((m.h[i] = 1.6), (m.ton[i] = -0.6))));
  return m.bild({ base: 1.95, ref: 3.2 });
}

/** Brunnen von oben: ein Kranz aus Keilsteinen, vom Seil eingekerbt; tief unten steht schwarzes Wasser */
function brunnen(): Pix {
  const m = new Meissel([STONE]).quader(Meissel.verband(32, 32), 10111, { rau: 0.7, ton: 0.6 });
  const korn = rauschen(10112, 22),
    flach = bruch(10113, 8),
    welle = rauschen(10114, 8);
  const N = 14;
  m.alle((x, y, i) => {
    const X = x - 32,
      Y = y - 32,
      r = Math.hypot(X, Y) + (korn(x, y) - 0.5) * 0.7,
      a = (Math.atan2(Y, X) / Math.PI / 2 + 1.02) * N,
      n = Math.floor(a) % N;
    if (r > 30.6) return void (r < 32 && (m.h[i] = 0));
    m.fuge[i] = 0;
    if (r > 19.6) {
      const fuge = Math.min(a % 1, 1 - (a % 1)) * r * ((Math.PI * 2) / N) < 0.9,
        e = Math.min(30.6 - r, r - 19.6);
      // Kerben, die das Seil geschliffen hat
      const seil = [2, 3, 9].includes(n) && Math.abs((a % 1) - 0.5) < 0.16 && r < 25;
      m.h[i] = fuge ? 0.6 : 2 + Math.min(1, e / 2.6) * 2.8 + flach(x, y) * 0.24 - (korn(x, y) > 0.85 ? 1 : 0) - (seil ? 1.8 : 0) + (cell(n, 0, 0, 10115) - 0.5) * 1.2;
      m.ton[i] = (cell(n, 1, 0, 10115) - 0.5) * 1.4 + 0.3;
      return;
    }
    // die Wand des Schachts: oben links liegt sie im Schatten, unten rechts fällt noch Licht hinein
    const licht = (X + Y * 1.4) / 26;
    if (r > 14) {
      const reihe = Math.floor((19.6 - r) / 2.8);
      const fuge = (19.6 - r) % 2.8 < 0.8 || (a * 1.5 + reihe * 0.5) % 1 < 0.12;
      m.fest[i] = STONE[clamp(Math.floor(1.1 + licht * 1.3 - reihe * 0.8 - (fuge ? 1 : 0) + (korn(x, y) > 0.7 ? 0.5 : 0)), 0, 3)];
      return;
    }
    const w = zig(r / 4.4 + (welle(x, y) - 0.5) * 0.7);
    m.fest[i] = BLEICH[clamp(Math.floor(1 + licht * 0.9 + (w > 0.72 ? 1.7 : w > 0.4 ? 0.7 : 0)), 0, 4)];
    if (Math.hypot(X + 5, (Y + 6) * 2) < 2.6 && korn(x, y) > 0.35) m.fest[i] = hex('#5c8c9c');
  });
  m.riss(38, 2, 1.2, 10, 10116, { ast: 0 });
  return moos(m, m.bild({ base: 2.3 }), 10117, 0.02, 0, KLAMMOOS);
}

// ---------------------------------------------------------------- Mondhof

/** Bruchstein der Stadt, hell und fleckig, mit Moos in den Fugen */
function stadtmauer(): Pix {
  const m = laeufer(10121, [TOWN], { ...LAEUFER, ton: 0.9 });
  const fleck = rauschen(10122, 6);
  m.alle((x, y, i) => void (!m.fuge[i] && (m.ton[i] += fleck(x, y) > 0.64 ? 0.5 : fleck(x, y) < 0.36 ? -0.6 : 0)));
  m.riss(40, 6, 1.5, 28, 10123, { ast: 0.12 });
  m.riss(12, 34, 1.9, 24, 10124);
  return moos(m, m.bild({ base: 2.05 }), 10125, 0.09, 26, KLAMMOOS);
}
/** Oben auf den Mäuerchen: vier Platten, ausgewaschen */
function abdeckung(): Pix {
  const m = new Meissel([TOWN]).quader(Meissel.verband(32, 32), 10131, { rau: 0.9, ton: 0.7, scharten: 2 });
  const naepfe = rauschen(10132, 14);
  m.alle((x, y, i) => void (!m.fuge[i] && naepfe(x, y) > 0.74 && ((m.h[i] -= (naepfe(x, y) - 0.74) * 8), (m.ton[i] -= 0.5))));
  m.riss(10, 40, -0.6, 24, 10133);
  return moos(m, m.bild({ base: 2.1 }), 10134, 0.04, 0, KLAMMOOS);
}

/** Pfeiler des Mondhofs: vier Rundstäbe, dazwischen dünne; 0 = unten mit Perlring und Sockel, 1 = oben mit dem Kapitell (ab Zeile 32) */
function mondpfeiler(oben: boolean): Pix {
  const m = new Meissel([TOWN]);
  const h = (x: number): number => {
    const u = ((x % 16) + 16) % 16;
    return 1.2 + Math.max(stab(u - 8, 5.3), stab(u, 1.8) - 0.4, stab(u - 16, 1.8) - 0.4);
  };
  const ton = (x: number): number => {
    const u = ((x % 16) + 16) % 16;
    return u > 2.4 && u < 13.6 ? rundung(u - 8, 5.3) + 0.2 : -0.9;
  };
  schaft(m, oben ? 10150 : 10140, h, ton, 0.8);
  /** ein Perlstab zwischen zwei Wülsten */
  const perlen = (y0: number, seed: number): void => {
    m.profil(y0, [3.2, 5.8, 6.4, 4.4, 2.4, 2.4, 2.4, 2.4, 2.4, 4.8, 6.6, 6, 3], { ton: 0.4, seed });
    m.feld(0, y0 + 4, 64, 5, (x, y, i) => {
      const n = Math.floor(x / 5.333),
        u = x - n * 5.333 - 2.667,
        d = Math.hypot(u, y - y0 - 6.5);
      const da = cell(n, y0, 0, 10141) > 0.12;
      if (d < 2.4 && da) (m.h[i] = 3.4 + Math.sqrt(5.8 - d * d)), (m.ton[i] = u < 0 ? 0.4 : -0.3);
      else (m.h[i] = 1), (m.ton[i] = -1);
    });
  };
  if (oben) {
    m.riss(24, 4, 1.7, 18, 10151);
    m.riss(56, 46, 1.4, 16, 10152);
    m.profil(32, [5, 7.4, 8, 7.8, 6.6, 3.4], { ton: 0.6, seed: 45 });
    // Kehle mit stehenden Pfeifen
    m.feld(0, 38, 64, 9, (x, y, i) => {
      const u = ((x % 8) + 8) % 8,
        v = (y - 38) / 9;
      const p = Math.abs(u - 4),
        rund = v > 0.62 ? (v - 0.62) * 7 : 0;
      m.h[i] = p < 2.6 - rund ? 1.6 + v * 1.2 : 5.4 - v * 1.4;
      m.ton[i] = p < 2.6 - rund ? -0.7 : 0.3;
    });
    m.profil(47, [4, 6, 5.6, 3], { ton: 0.4, seed: 46 });
    return m.bild({ ref: 5, base: 2.5 });
  }
  m.riss(10, 30, 1.5, 18, 10142);
  m.riss(41, 0, 1.8, 20, 10143);
  perlen(20, 47);
  m.profil(47, [4, 6.4, 7.2, 6, 3.6, 4.8, 7, 7.4, 7.4, 7.4, 7.4, 7.4, 7.4, 7.2, 6.8, 5, 1.8], { ton: 0.4, seed: 48, rau: 1 });
  m.feld(0, 54, 64, 9, (x, y, i) => {
    if (Math.abs((x % 16) - 15) < 0.8) m.h[i] -= 2.4;
    if (Math.hypot(x - 34, y - 54) < 4.8 + (cloud(x / 2, y / 2, 0, 10144) - 0.5) * 3) (m.h[i] -= 2.8), (m.ton[i] -= 0.5);
  });
  return moos(m, m.bild({ ref: 5, base: 2.5 }), 10145, 0.05, 44, KLAMMOOS);
}

// ---------------------------------------------------------------- Steine, die älter sind als die Höfe

/** Mondstein: ein fahler Monolith; oben ist eine Sichel hineingehauen, in der das Licht steht, unten glimmen Sterne in kleinen Näpfen */
function mondstein(oben: boolean): Pix {
  const F = fels(oben ? 10170 : 10160, [TOWN]),
    m = F.m;
  const korn = rauschen(10171, 20),
    glut = rauschen(10172, 7);
  if (oben) m.alle((x, y, i) => {
    const a = Math.hypot(x - 32, y - 32) + (korn(x, y) - 0.5) * 0.8,
      b = Math.hypot(x - 39, y - 27) + (korn(y, x) - 0.5) * 0.8;
    const d = Math.min(19.6 - a, b - 15.4);
    if (d > 0) {
      // die Wand der Mulde liegt links oben im Schatten; auf dem Grund ist das Licht zur Mitte hin am hellsten
      m.h[i] = 0;
      const k = d < 1.2 ? -1 : 0.4 + Math.min(2.4, (d - 1.2) * 0.62) + (glut(x, y) - 0.5) * 1.7 - (korn(x, y) > 0.8 ? 0.8 : 0);
      m.fest[i] = k < 0 ? TOWN[0] : VOLLMOND[clamp(Math.floor(k), 0, 3)];
    } else if (d > -2.2) (m.h[i] = 5.6 + d * 0.5), (m.ton[i] = 0.6);
    else m.ton[i] += y < 3 ? 1 : 0;
  });
  const S: [number, number, number][] = oben ? [] : [[17, 14, 2.6], [45, 10, 2], [31, 27, 3], [51, 33, 2.2], [12, 37, 2]];
  for (const [cx, cy, r] of S) m.feld(cx - 6, cy - 6, 12, 12, (x, y, i) => {
    const u = Math.abs(x - cx),
      v = Math.abs(y - cy),
      d = Math.hypot(u, v);
    // ein Napf, darin ein Stern mit vier Strahlen
    if (d < r + 1.6) (m.h[i] = -1), (m.ton[i] = -0.8);
    else if (d < r + 2.8) m.h[i] += 1;
    const s = u + v + Math.min(u, v) * 2.4;
    if (s < r * 1.9) m.fest[i] = VOLLMOND[clamp(Math.floor((1 - s / r / 1.9) * 4.4 - 0.2), 0, 3)];
  });
  const o = m.bild({ base: 2.05 });
  if (oben) schein(o, 26, 36, 30, [0.94, 1.1, 1.26]);
  for (const [x, y, r] of S) schein(o, x, y, r + 7, [0.96, 1.14, 1.32]);
  return oben ? o : bewuchs(o, F, 10165, 0.02, 34);
}

/** Menhir: um den Stein windet sich eine Rinne, in der es glimmt (oben); unten zwei Zeichen, die niemand mehr kennt */
function menhir(oben: boolean): Pix {
  const F = fels(oben ? 10190 : 10180, [DARK]),
    m = F.m;
  const korn = rauschen(10191, 18);
  if (oben) {
    m.alle((x, y, i) => {
      const X = x - 32,
        Y = y - 32.5,
        r = Math.hypot(X, Y) + (korn(x, y) - 0.5) * 1.1,
        a = (Math.atan2(Y, X) / Math.PI / 2 + 1) % 1;
      // Abstand zum nächsten Gang der Spirale: je Umlauf 7,8 Punkte nach außen
      const g = (r - 2.4) / 7.8 - a,
        n = clamp(Math.round(g), 0, 2);
      const d = Math.abs(g - n) * 7.8;
      const ende = n === 2 && a > 0.62;
      if (ende || r > 23) return;
      if (d < 1.5) {
        m.h[i] = -0.4;
        const k = 2.5 - d * 1.5 + (korn(y, x) - 0.5) * 1.6;
        m.fest[i] = (n + a) % 0.42 < 0.21 ? PINK[clamp(Math.floor(k), 0, 3)] : LILA[clamp(Math.floor(k), 0, 3)];
      } else if (d < 2.6) (m.h[i] = 3.8), (m.ton[i] = -0.4);
      else (m.h[i] = m.h[i] * 0.4 + 1.8), (m.ton[i] -= 0.4);
    });
    m.feld(0, 0, 64, 4, (_x, y, i) => void (m.ton[i] += y < 2 ? 1 : 0.5));
  } else {
    m.zeichen(10.6, 11.4, ZEICHEN[0], 2.1, LILA, { r: 1.35, hof: 1.4 });
    m.zeichen(40.6, 23.4, ZEICHEN[1], 2.1, PINK, { r: 1.35, hof: 1.4 });
  }
  const o = m.bild({ base: 2.2 });
  if (oben) {
    schein(o, 32, 32, 29, [1.16, 0.94, 1.24]);
    return o;
  }
  schein(o, 17, 20, 17, [1.14, 0.94, 1.24]);
  schein(o, 47, 32, 17, [1.22, 0.92, 1.2]);
  return bewuchs(o, F, 10185, 0.02, 30);
}

// ---------------------------------------------------------------- Kohlebecken

/** Kohlen, dicht an dicht: schwarze Brocken mit weißer Asche, dazwischen steht die Glut. In die Rampe HEAT oder in Stein */
const KOHLE = ramp('#0c0708', '#1c100f', '#33201c', '#54403a', '#85746c');
function kohlen(seed: number): (x: number, y: number) => Col {
  const z = zellen(seed, 8),
    zug = rauschen(seed + 1, 11),
    hitze = rauschen(seed + 2, 4),
    korn = rauschen(seed + 3, 28);
  return (x, y) => {
    const X = x + (zug(x, y) - 0.5) * 5,
      Y = y + (zug(y, x) - 0.5) * 5;
    const [a, b, k, dx, dy] = z(X, Y);
    const w = hitze(x, y),
      q = b - a;
    // in der Fuge ist es am heißesten; je weiter hinein in den Brocken, desto dunkler
    const g = 4.6 + (w - 0.5) * 3.4 - q * 13;
    if (g > 0.8 || cell(k, 1, 0, seed) > 0.84) return HEAT[clamp(Math.floor(g > 0.8 ? g : 1 + w * 1.6 - a * 2), 0, 5)];
    const l = 1.6 - (dx + dy * 1.4) * 1.7 + (cell(k, 2, 0, seed) - 0.5) * 1.2 + (korn(x, y) > 0.72 ? 1 : 0);
    return g > 0.1 ? HEAT[0] : KOHLE[clamp(Math.round(l), 0, 4)];
  };
}

/** Kohlebecken der Hölle: ein Klotz aus Obsidian mit eisernem Rand, vorn ein Gitter, hinter dem es glüht; von oben sieht man die Kohlen */
function kohlebecken(oben: boolean): Pix {
  const m = new Meissel([OBSID, IRON, ROST]).quader(Meissel.verband(32, 32), 10201, { rau: 0.8, scharten: 1.6 });
  const korn = rauschen(10202, 24),
    rost = rauschen(10203, 9),
    kohle = kohlen(oben ? 10210 : 10220);
  const eisen = (i: number, x: number, y: number, h: number, ton = 0): void => {
    m.h[i] = h - (korn(x, y) > 0.86 ? 0.8 : 0);
    m.stoff[i] = rost(x, y) * 0.7 + korn(x, y) * 0.3 > 0.62 ? 2 : 1;
    m.ton[i] = ton;
    m.fuge[i] = 0;
    m.fest[i] = -1;
  };
  if (oben) {
    m.alle((x, y, i) => {
      const d = 32 - Math.max(Math.abs(x - 32), Math.abs(y - 32));
      if (d > 9 + (cloud(x / 4, y / 4, 0, 10204) - 0.5) * 1.4) return void (m.fest[i] = kohle(x, y));
      const laengs = Math.abs(x - 32) > Math.abs(y - 32) ? y : x,
        niete = Math.hypot((laengs % 10.667) - 5.333, d - 3.4);
      eisen(i, x, y, d < 1.2 ? 1.6 : d < 6 ? 5 - Math.abs(d - 3.6) * 0.3 + (niete < 1.7 ? 1.8 : 0) : d < 7.4 ? 3 : 1, d < 6 ? 0.5 : -0.4);
    });
    const o = m.bild({ base: 2.5, ref: 3.4 });
    schein(o, 32, 32, 40, [1.35, 1.06, 0.86], (x, y) => Math.max(Math.abs(x - 32), Math.abs(y - 32)) > 22);
    return o;
  }
  // die Öffnung mit dem Gitter
  m.feld(12, 16, 40, 34, (x, y, i) => {
    const e = Math.min(x - 12, 52 - x, y - 16, 50 - y);
    if (e < 3) return eisen(i, x, y, 5.4 - Math.abs(e - 1.5) * 0.9 + (Math.hypot(((x + 2) % 9) - 4.5, ((y + 2) % 8.5) - 4.2) < 1.2 ? 1 : 0), 0.4);
    const stange = Math.min(Math.abs(x - 20.5), Math.abs(x - 28.2), Math.abs(x - 35.8), Math.abs(x - 43.5)),
      quer = Math.abs(y - 33);
    if (stange < 1.4 || quer < 1.6) return eisen(i, x, y, 5 - Math.min(stange, quer), stange < 1.4 && x % 7.65 > 0.5 ? 0.2 : 0);
    m.fuge[i] = 0;
    m.h[i] = -2;
    // hinter den Stangen liegen unten Kohlen, darüber wabert es
    const k = y > 27 + (cloud(x / 4, 0, 0, 10205) - 0.5) * 9;
    m.fest[i] = k ? kohle(x, y) : HEAT[clamp(Math.floor(2.4 - (27 - y) * 0.24 + (cloud(x / 3, y / 6, 0, 10206) - 0.5) * 3), 0, 3)];
  });
  // eiserner Rand mit Nieten, unten eine Schiene
  m.feld(0, 0, 64, 10, (x, y, i) => {
    const r = Math.floor(y),
      niete = Math.hypot((x % 8) - 4, y - 6.6);
    eisen(i, x, y, [4.6, 5.8, 6, 5, 2.6, 4, 4.4, 4.4, 3.4, 0.8][r] + (niete < 1.7 ? 1.6 : 0), r < 4 ? 0.6 : 0);
  });
  m.profil(59, [2.4, 4.6, 5, 3.6, 0.6], { ton: 0.4, seed: 49 });
  // Ruß über dem Loch, Rost darunter
  m.feld(8, 9, 48, 8, (x, y, i) => void (m.stoff[i] === 0 && cloud(x / 4, y / 5, 0, 10207) > 0.36 && (m.ton[i] -= 1)));
  m.feld(12, 50, 40, 10, (x, y, i) => void (m.stoff[i] === 0 && cloud(x / 1.3, y / 24, 0, 10208) > 0.54 + (y - 50) * 0.02 && ((m.stoff[i] = 2), (m.ton[i] = -0.6))));
  const o = m.bild({ base: 1.75, ref: 3.2 });
  schein(o, 32, 33, 28, [1.4, 1.08, 0.86]);
  return o;
}

export const klammMauern: Fein = {
  [T.BLOCKS]: () => quaderwand(10221, DARK, 2.05, { risse: 2 }),
  [T.TOWN_BLOCKS]: () => quaderwand(10231, TOWN, 2.05, { risse: 2, moos: 0.04 }),
  [T.KL_CREN]: () => zinnen(10241, STONE, 2.1, [PINK, EIS]),
  [T.KL_CREN_G]: () => zinnen(10251, CRYPT, 2.1, [GEIST, FAHL]),
  [T.KL_CREN_M]: () => zinnen(10261, TOWN, 2, [MOND, VOLLMOND]),
  [T.KL_CREN_V]: () => zinnen(10271, DARK, 2.15, [LILA, PINK]),
  [T.KL_RUNE_V]: () => runenstein(10281, 2, LILA, { R: DARK, D: DARK, tint: [1.12, 0.94, 1.2] }),
  [T.KL_RUNE_G]: () => runenstein(10291, 1, GEIST, { R: CRYPT, D: CRYPT, tint: [0.88, 1.2, 1.02] }),
  [T.KL_RUNE_L]: () => runenstein(10301, 0, LIMONE, { tint: [1.06, 1.18, 0.84] }),
  [T.KL_RUNE_A]: () => runenstein(10311, 2, AMBER, { tint: [1.24, 1.06, 0.8] }),
  [T.KL_DOOR_ARCH]: tuersturz,
  [T.KL_WELL]: () => mauerchen(10321, STONE, 2.2, KLAMMOOS, 0.08),
  [T.KL_WELL_TOP]: brunnen,
  [T.TOWN_STONE]: stadtmauer,
  [T.TOWN_LOW]: () => mauerchen(10331, TOWN, 2.05, KLAMMOOS, 0.07),
  [T.TOWN_CAP]: abdeckung,
  [T.TOWN_TRIM]: () => gesims(TOWN, TOWN_DARK, AMBER, EIS),
  [T.TOWN_PILLAR]: () => mondpfeiler(false),
  [T.TOWN_PILLAR_TOP]: () => mondpfeiler(true),
  [T.TOWN_OBELISK]: () => hofpfeiler(false, TOWN_DARK, EIS, 2),
  [T.TOWN_OBELISK2]: () => hofpfeiler(true, TOWN_DARK, EIS, 2, [0.9, 1.1, 1.2]),
  [T.KL_MOONSTONE]: () => mondstein(false),
  [T.KL_MOONSTONE2]: () => mondstein(true),
  [T.KL_MENHIR]: () => menhir(false),
  [T.KL_MENHIR2]: () => menhir(true),
  [T.HELL_BRAZIER]: () => kohlebecken(false),
  [T.HELL_BRAZIER_TOP]: () => kohlebecken(true),
};
