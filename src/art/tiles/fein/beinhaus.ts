// Feine Kacheln des Beinhauses: alles, woraus einen jemand ansieht – die Schädelreihen und der Verband aus Schienbeinen, die Wandgräber, der
// Fries, die Mönche in ihren Nischen, die Regale des Archivs, die Pfeiler und Kisten aus Gebein und die Stürze über den Toren.
import { Pix, emi, hex, ramp, type Col } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { Gebein } from '../../deko/gebein';
import { letters } from '../../deko/kloster';
import { flamme, kerze } from '../../deko/licht';
import { Bildwerk, cloud, rot, zig, type Skin, type V3 } from '../../deko/werkzeug';
import { CRYPT, GHOST, GHOST_HI, IRON, bricks } from '../common';
import { T } from '../ids';
import { CHALK, WOOD, sturzStein } from '../ossuar';
import { ALT, BEIN, tiefe } from './gebein';
import { SCHRIFT, STEIN } from './verfeinern';
import { FEIN, bogen, davor, dunkler, grund, ohneSchlund, ort, schein, tafelbild, vorn, zeile, type Fein } from './werk';

const TUCH = ramp('#15110c', '#2a2118', '#44382a', '#64543d', '#85714f');
const NACHT = [hex('#050606'), hex('#0b0d0d')];
const PITCH = hex('#070908');
const WACHS = ramp('#5c4a30', '#8f7a50', '#c4b07c', '#ece0b4');
const FLAMME = ['#c9601a', '#ff9a34', '#ffc860', '#fff0b8'].map((c) => emi(c));
/** was in den Höhlen glimmt: Totenlicht oder Glut */
export const GRUEN: [Col, Col] = [GHOST, GHOST_HI];
export const GLUT: [Col, Col] = [emi('#ff8a2a'), emi('#ffe6a0')];
/** Schädel, die weiter hinten im Dunkeln liegen */
const FERN = ramp('#0f0d09', '#17140e', '#201c13', '#2a2519', '#342e20', '#3d3626');
const pair = [1, -1] as const;
const at = ort(FEIN);

// ---------------------------------------------------------------- Knochen im Verband

/** Reihen von Gelenkköpfen, je zwei Rollen nebeneinander, sechs in jeder Reihe; `frei` = dort liegt etwas anderes davor */
export function rollen(p: Bildwerk, seed: number, y0: number, y1: number, frei?: (x: number, y: number) => boolean): void {
  let row = 0;
  for (let y = y0 + 4; y < y1; y += 8, row++) for (let k = -1; k < 7; k++) {
    const h = mulberry32(seed + row * 13 + ((k + 6) % 6) * 7);
    h();
    const x = (k + (row & 1 ? 0.75 : 0.25)) * (FEIN / 6) + (h() - 0.5) * 1.4,
      a = (h() - 0.5) * 1.1,
      R = h() < 0.3 ? ALT : BEIN,
      big = 1 + h() * 0.14;
    if (frei?.(x, y)) continue;
    const g = 3000 + row * 20 + k;
    const skin: Skin = (t, w) => void (t.l += cloud(w[0] / 3, w[1] / 3, 0, seed + row) > 0.66 ? -0.12 : 0);
    p.orb(at(x, y - 1.4, -4), [3.4 * big, 2.6, 2], R, (t) => void (t.l -= 0.2), { group: g });
    for (const s of pair) p.orb(at(x + s * 2.05 * big, y + s * a + 0.4, -2), [2.4 * big, 3.3, 3], R, skin, { group: g + (s > 0 ? 200 : 400) });
  }
}

/** Ein Schädel; (x, y) = Mitte seiner Unterkante, h = die Höhe des Bilds, in dem er steht */
export function kopf(p: Bildwerk, x: number, y: number, s: number, o: { seed: number; R?: Col[]; yaw?: number; pitch?: number; roll?: number; jaw?: number; glow?: [Col, Col]; z?: number; gaps?: number[]; lose?: boolean; h?: number }): void {
  const G = new Gebein(p, o.R ?? BEIN, 1, o.seed, { dirt: o.R === ALT ? 1 : 0.4, much: s > 1.6 && o.seed % 3 === 0 ? 1.1 : 0 });
  G.schaedel(rot(o.yaw ?? 0, o.pitch ?? 3, o.roll ?? 0), ort(o.h ?? FEIN)(x, y - (o.jaw === undefined ? -1 : 1.9 + o.jaw * 1.4) * s, o.z ?? 0), s, { jaw: o.jaw, lose: o.lose, glow: o.glow, gaps: o.gaps ?? [o.seed % 9] });
}

/** Zwei Reihen großer Schädel auf Simsen aus Schenkelknochen; `lit`: in manchen glimmt es */
function reihen(seed: number, lit: number): Pix {
  const p = new Bildwerk(),
    back = new Bildwerk();
  for (let r = 0; r < 2; r++) {
    const base = r * 32 + 28;
    for (let k = -1; k < 3; k++) {
      const h = mulberry32(seed + r * 9 + ((k + 2) % 2) * 5);
      const yaw = (h() - 0.5) * 66,
        pitch = -2 + h() * 12;
      const R = h() < 0.35 ? ALT : BEIN,
        glow = h() < lit ? GRUEN : undefined,
        jaw = h() < 0.7 ? 0.06 + h() * 0.3 : undefined;
      const x = k * 32 + 16 + (r ? 16 : 0);
      kopf(p, x, base + (jaw === undefined ? -1 : 0), 1.72, { seed: seed + r * 4 + ((k + 2) % 2), R, yaw, pitch, roll: (h() - 0.5) * 10, jaw, glow });
      // dahinter, halb verdeckt, die nächste Lage
      kopf(back, x + 16, base - 2, 1.5, { seed: seed + 50 + r, R: FERN, yaw: -yaw * 0.6, pitch });
    }
    const G = new Gebein(p, r ? ALT : BEIN, 1, seed + 70 + r, { dirt: 0.5, much: 0 });
    for (let k = -1; k < 3; k++) G.shaft(at(k * 32 + r * 14 + 3, base + 2, 3), at(k * 32 + r * 14 + 29, base + 2, 3), 1.55);
  }
  const o = tiefe(seed);
  o.blit(vorn(back, FEIN, FEIN), 0, 0);
  return davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 1, k: 0.6 });
}

/** Pariser Verband: Schienbeine, dazwischen 0 = ein Band aus Schädeln, 1 = ein Schädel über gekreuzten Knochen, 2 = ein Kreuz aus Schädeln */
function verband(seed: number, kind: number): Pix {
  const p = new Bildwerk(),
    q = new Bildwerk();
  if (kind === 0) {
    rollen(p, seed, 0, FEIN, (_x, y) => y > 18 && y < 48);
    for (let k = -1; k < 4; k++) {
      const h = mulberry32(seed + ((k + 3) % 3) * 3);
      kopf(q, (k + 0.5) * (FEIN / 3), 41.6, 2, { seed: seed + ((k + 3) % 3), R: h() < 0.3 ? ALT : BEIN, yaw: (h() - 0.5) * 56, pitch: 4 });
    }
    const G = new Gebein(q, BEIN, 1, seed + 9, { dirt: 0.5, much: 0 }),
      A = new Gebein(q, ALT, 1, seed + 10, { dirt: 0.8, much: 0 });
    for (const k of [-1, 0, 1]) {
      G.shaft(at(k * FEIN + 3, 44.6, 3), at(k * FEIN + 29, 44.6, 3), 1.8);
      A.shaft(at(k * FEIN + 35, 44.6, 3), at(k * FEIN + 61, 44.6, 3), 1.8);
    }
  } else if (kind === 1) {
    rollen(p, seed, 0, FEIN, (x, y) => Math.hypot((x - 32) / 25, (y - 34) / 21) < 1);
    const G = new Gebein(q, BEIN, 1, seed, { dirt: 0.6, much: 0.8 });
    G.shaft(at(11, 50, -4), at(53, 20, -4), 2.5);
    G.shaft(at(11, 20, -6), at(53, 50, -6), 2.5);
    kopf(q, 32, 51, 2.5, { seed: 6, jaw: 0.28, glow: GRUEN, pitch: 3, gaps: [2, 7] });
  } else {
    const five: [number, number][] = [[32, 19], [12, 39], [32, 39], [52, 39], [32, 59]];
    rollen(p, seed, 0, FEIN, (x, y) => five.some(([a, b]) => Math.hypot(x - a, y - b + 9) < 10));
    five.forEach(([x, y], i) => kopf(q, x, y, 1.72, { seed: seed + i, pitch: 2, yaw: (i - 2) * 7, R: i === 3 ? ALT : BEIN }));
  }
  const o = tiefe(seed);
  o.blit(vorn(p, FEIN, FEIN), 0, 0);
  return davor(o, ohneSchlund(vorn(q, FEIN, FEIN), kind === 1 ? 99 : kind ? 58 : 41), 0, 0, { dx: 2, dy: 2, k: 0.45 });
}

/** Stützmauer: derselbe Verband unter einer Kante aus Stein */
function stuetze(): Pix {
  const p = verband(1584, 0);
  [5, 4, 2, 0].forEach((i, y) => zeile(p, y, CRYPT[i]));
  return p;
}

/** Fries: Schädel über gekreuzten Knochen zwischen zwei Wülsten; unter dem Himmel der Abschluss der Mauern */
function fries(seed: number, R: Col[]): Pix {
  const o = grund(bricks(seed, R, 16, 8, 0.08, 0), STEIN, seed);
  [5, 4, 2, 0].forEach((i, y) => zeile(o, y, R[i]));
  for (let y = 14; y < 58; y++) for (let x = 0; x < FEIN; x++) o.set(x, y, R[cloud(x / 5, y / 5, 0, seed) > 0.7 ? 2 : 1]);
  [5, 3, 1].forEach((i, k) => {
    zeile(o, 7 + k, R[i]);
    zeile(o, 26 + k, R[i]);
  });
  const p = new Bildwerk();
  const G = new Gebein(p, BEIN, 1, seed, { dirt: 0.7, much: 0 });
  for (const x of [0, 32, 64]) {
    G.shaft(at(x - 5.4, 45, -3), at(x + 5.4, 27, -3), 1.3);
    G.shaft(at(x - 5.4, 27, -5), at(x + 5.4, 45, -5), 1.3);
  }
  for (const [x, s] of [[16, 1], [48, -1]]) kopf(p, x, 51, 1.86, { seed: seed + x, yaw: s * 13, pitch: 4, jaw: 0.14, R: s > 0 ? BEIN : ALT });
  return davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 3, dy: 3, k: 0.45 });
}

// ---------------------------------------------------------------- Wandgräber

/** Ein Toter in seinem Fach (oben bei y0): der Kopf ist zur Seite gerollt, ein Knie angezogen – länger ist das Fach nicht */
function toter(kind: number, y0: number): Pix {
  const p = new Bildwerk();
  const R = kind ? ALT : BEIN;
  const G = new Gebein(p, R, 1, 71 + kind, { dirt: 0.5, much: 0 });
  const B: Skin = (t, _w, up) => void (t.l = (up > 0.3 ? 0.9 : up > -0.35 ? 0.64 : 0.3) - (t.l < 0.25 ? 0.16 : 0));
  // Rippen: vom Rückgrat unten herauf zum Brustbein
  for (let i = 0; i < 6; i++) {
    if (i === (kind ? 3 : 4)) continue;
    const x = 26 + i * 2.7,
      top = y0 + 9 + Math.abs(i - 2) * 0.5;
    p.path([at(x + 1.6, y0 + 20.4, 0), at(x - 0.4, y0 + 17, 4), at(x - 0.2, top + 2, 4), at(x + 1.4, top, 1)], [0.95, 0.85], R, (t, w) => void ((t.l = 0.4 + (FEIN - w[1] < y0 + 14 ? 0.44 : 0.16)), (t.l -= t.nx > 0.3 ? 0.3 : 0)), { group: 20 + i, step: 4 });
  }
  p.path([at(26, y0 + 9, 2), at(33, y0 + 8.4, 2), at(38, y0 + 10, 2)], [1.1, 0.8], R, B, { group: 30, step: 3 });
  for (let i = 0; i < 8; i++) p.orb(at(24.6 + i * 2.3, y0 + 21, -1), [1.1, 1.3, 1.2], R, B, { group: 40 + i });
  // Becken, das liegende Bein, das angezogene
  p.orb(at(44, y0 + 16.4, 0), [2.6, 4.6, 2], R, (t) => void (t.l -= Math.hypot(t.x - 0.4, t.y) < 1.7 ? 0.5 : 0), { group: 50 });
  G.shaft(at(45.6, y0 + 20, 2), at(56, y0 + 21, 2), 1.2);
  G.shaft(at(45, y0 + 15, 4), at(50.6, y0 + 7.4, 5), 1.35);
  G.shaft(at(51.6, y0 + 8.4, 4), at(55.6, y0 + 19.4, 4), 1.1, undefined, { l: -0.1 });
  // Arm: neben dem Leib, die Hand auf dem Bauch – oder über die Brust gelegt
  const el: [number, number] = kind ? [35.4, y0 + 13.6] : [35.6, y0 + 20.4];
  G.shaft(at(25, y0 + 14, 7), at(el[0], el[1], 8), 1.15);
  G.shaft(at(el[0] + 0.6, el[1] - 0.4, 8), kind ? at(27.6, y0 + 9.6, 8) : at(42, y0 + 13, 8), 0.95);
  // der Schädel
  G.schaedel(rot(kind ? 34 : 14, kind ? -8 : 4, kind ? 62 : 78), at(kind ? 20 : 21, y0 + (kind ? 18.4 : 16.4), 3), 1.24, { jaw: kind ? 0.7 : 0.35, gaps: [3] });
  const o = vorn(p, FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) if (x < 5 || x > 58 || y < y0 + 3 || y > y0 + 25) o.erase(x, y);
  return o;
}

/** Wandgräber: ein offenes, in dem noch einer liegt, und ein verschlossenes mit Namen und Licht. `open`: das obere ist offen */
function wandgrab(seed: number, open: boolean): Pix {
  const p = grund(bricks(seed, CRYPT, 32, 16, 0.08, 1), STEIN, seed);
  const rng = mulberry32(seed + 1);
  for (const y0 of [2, 34]) {
    const o = (y0 === 2) === open;
    // Rahmen aus Stein: oben im Schatten, unten und links trifft ihn Licht; innen eine Kehle
    for (let y = 0; y < 28; y++) for (let x = 2; x < 62; x++) {
      const e = Math.min(x - 2, 61 - x, y, 27 - y);
      const n = cloud(x / 5, (y + y0) / 5, 0, seed);
      const low = 27 - y === e || x - 2 === e;
      let c = CRYPT[e === 0 ? (low ? 5 : 3) : e === 1 ? (low ? 4 : 2) : e === 2 ? 1 : 3];
      if (e > 2) c = o ? (n > 0.6 ? NACHT[1] : NACHT[0]) : e === 3 ? CRYPT[low ? 2 : 5] : CRYPT[n > 0.68 ? 4 : n < 0.3 ? 2 : 3];
      p.set(x, y0 + y, c);
    }
    if (o) {
      // vermodertes Tuch, das über die Kante hängt
      for (let x = 5; x < 59; x++) {
        const top = 23 + 1.6 * Math.sin(x * 0.5 + seed) * cloud(x / 9, 0, 0, seed),
          low = 27 + 3 * cloud(x / 3.4, 1, 0, seed + 3) - (cloud(x / 7, 2, 0, seed) > 0.56 ? 0 : 3);
        for (let y = Math.round(top); y < low; y++) p.set(x, y0 + y, TUCH[y < top + 1 ? 4 : Math.sin(x * 1.1 + 3 * cloud(x / 6, y / 9, 0, 2)) > 0.2 ? 3 : y > low - 1.6 ? 1 : 2]);
      }
      davor(p, toter(open ? 0 : 1, y0), 0, 0, { dx: 1, dy: 2, k: 0.6 });
    } else {
      // eingemeißelt: ein Kreuz und der Name; darunter auf einem Sims das Licht, das ihn noch lesen lässt
      const nut = (x: number, y: number, w: number, h: number): void => {
        p.rect(x, y, w, h, CRYPT[1]);
        p.rect(x, y + h, w, 1, CRYPT[5]);
      };
      nut(11, y0 + 6, 2, 15);
      nut(7, y0 + 10, 10, 2);
      p.rect(11, y0 + 10, 2, 11, CRYPT[1]);
      letters(p, 20, y0 + 6, 27, rng, CRYPT[1], CRYPT[4]);
      letters(p, 20, y0 + 13, 24, rng, CRYPT[1], CRYPT[4]);
      letters(p, 20, y0 + 20, 17, rng, CRYPT[1], CRYPT[4]);
      const k = new Bildwerk();
      k.slab(at(53, y0 + 25, 1), [5, 1, 3], CRYPT, undefined, { group: 1 });
      const d = kerze(k, at(53, y0 + 23.6, 2), 5.4, 1.6, seed + 2, { run: 2 });
      davor(p, vorn(k, FEIN, FEIN), 0, 0, { dx: 2, dy: 1, k: 0.6 });
      flamme(p, Math.round(d.at[0]), Math.round(FEIN - d.at[1]), 6, 0, FLAMME);
      // ihr Schein auf dem Stein
      schein(p, 53, y0 + 13, 11, [1.5, 1.24, 0.92]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Die Mönche

const KUTTE = [ramp('#0c0807', '#1c130f', '#30211a', '#483327', '#644a38', '#80624c'), ramp('#0a0a0b', '#161718', '#262829', '#3a3d3e', '#53585a', '#6e7476'), ramp('#100a06', '#241810', '#40301e', '#5f4a2f', '#816744', '#a0845c')];

/** Ein Mönch, aufrecht in seiner Nische, wie man sie dort an Nägeln aufgehängt hat; zwei Kacheln hoch */
function mumie(kind: number): Pix {
  const W = FEIN,
    H = FEIN * 2;
  const o = new Pix(W, H);
  o.blit(grund(bricks(1301 + kind, CRYPT, 16, 8, 0.1, 1), STEIN, 1301 + kind), 0, 0);
  o.blit(grund(bricks(1304 + kind, CRYPT, 16, 8, 0.1, 0), STEIN, 1304 + kind), 0, FEIN);
  bogen(o, 32, 24, 30, 118, [CRYPT[5], CRYPT[5], CRYPT[4], CRYPT[3], CRYPT[1], CRYPT[0]], (x, y) => (cloud(x / 5, y / 6, 0, 1301) > 0.68 ? hex('#12130f') : PITCH));
  const q = ort(H);
  const p = new Bildwerk();
  const R = KUTTE[kind];
  /** grobes Tuch, das an den Knochen klebt: Falten längs, Löcher, Moder */
  const tuch: Skin = (t, w) => {
    t.l = 0.04 + t.l * 0.92;
    const f = Math.sin(w[0] * 0.62 + 3.4 * cloud(w[0] / 14, w[1] / 26, 0, 1310 + kind));
    t.l += f > 0.55 ? 0.13 : f < -0.6 ? -0.18 : 0;
    const n = cloud(w[0] / 5, w[1] / 7, w[2] / 5, 1312 + kind);
    if (n > 0.76) return PITCH;
    t.l += n > 0.68 ? -0.16 : n < 0.28 ? 0.06 : 0;
  };
  const G = new Gebein(p, ALT, 0.92, 1320 + kind, { dirt: 0.6, much: 0 });
  const saum = (x: number): number => 112 + 4 * zig(x * 0.31 + kind) + 5 * (cloud(x / 4, kind, 0, 9) - 0.5);
  // ---- Schienbeine und Füße hängen unter dem zerfetzten Saum
  for (const s of pair) {
    G.shaft(q(32 + s * 7, 100, -4), q(32 + s * 7.6, 113.4, -3), 1.5);
    for (let i = 0; i < 4; i++) p.path([q(32 + s * (6 + i * 1.3), 113, -2), q(32 + s * (6.4 + i * 1.6), 116.4, 1)], [0.95, 0.6], ALT, undefined, { group: 10 + i, step: 2 });
  }
  // ---- Leib: das Tuch fällt über Schultern, Rippen und Becken
  p.path([q(32, 48, -3), q(32, 62, -1), q(32, 84, -2), q(32, 112, -3)], (t) => 14.4 - 3.4 * Math.sin(t * 3.1) + t * 2.6, R, tuch, { group: 20, step: 6 });
  for (const s of pair) p.orb(q(32 + s * 12.4, 51, 0), [6.4, 8, 6], R, tuch, { group: 20 });
  p.path([q(19.6, 47, 3), q(26, 50.6, 9), q(32, 52, 10.6), q(38, 50.6, 9), q(44.4, 47, 3)], [3.2, 3.2], R, (t, w, up) => ((t.l += 0.06), tuch(t, w, up)), { group: 21, step: 4 });
  // ---- Ärmel und Hände: gefaltet, erhoben oder schlaff herab
  const arm = (s: number, way: V3[], g: number): void => void p.path(way, [5.4, 4.4], R, tuch, { group: g + s, step: 5 });
  const hand = (s: number, w: V3, down: V3, curl: number): void => {
    const y = norm(down);
    const z: V3 = [0, 0, 1];
    const x: V3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
    G.hand([x, y, z], w, s, curl, 1);
  };
  if (kind === 0) {
    for (const s of pair) {
      arm(s, [q(32 + s * 14, 52, 3), q(32 + s * 15, 72, 6), q(32 + s * 6, 79, 13)], 30);
      hand(s, q(32 + s * 3.4, 78, 16), [-s * 0.5, -0.86, 0], 0.3);
    }
  } else if (kind === 1) {
    arm(-1, [q(18, 52, 3), q(16, 72, 6), q(17, 86, 8)], 30);
    hand(-1, q(17, 90, 9), [0, -1, 0], 0.5);
    arm(1, [q(46, 52, 3), q(47, 70, 9), q(34, 68, 15)], 30);
    hand(1, q(30, 66, 17), [-0.9, 0.4, 0], 0.5);
  } else for (const s of pair) {
    arm(s, [q(32 + s * 14, 52, 3), q(32 + s * 16, 74, 5), q(32 + s * 16, 88, 6)], 30);
    hand(s, q(32 + s * 16, 92, 7), [0, -1, 0], 0.4);
  }
  // ---- Strick mit Knoten
  p.path([q(18, 84, 9), q(28, 87, 13), q(38, 86.4, 13), q(46, 83.4, 9)], [1.3, 1.3], WACHS, (t, w) => void (t.l = 0.3 + 0.3 * t.l + zig(w[0] * 0.8 + w[1] * 0.4) * 0.2), { group: 40, step: 4 });
  p.path([q(37.4, 87, 14), q(38, 97, 13), q(37.6, 106, 12)], [1.1, 1], WACHS, (t, w) => void (t.l = 0.3 + 0.3 * t.l + zig(w[1] * 0.8) * 0.2), { group: 41, step: 4 });
  for (const y of [90, 97, 105]) p.orb(q(37.8, y, 14), [2, 1.8, 1.8], WACHS, (t) => void (t.l = t.l * 0.6 + 0.1), { group: 42 });
  // ---- der Kopf ist auf die Brust gesunken; das Fleisch ist fort, die Kiefer klaffen
  G.schaedel(rot((kind - 1) * -26, 13, (kind - 1) * 9 + (kind === 1 ? -5 : 0)), q(32 + (kind - 1) * 2, 43.6, 5), 1.62, { jaw: kind === 1 ? 0.8 : 0.45, glow: kind === 1 ? GLUT : undefined, gaps: [kind + 1, 7] });
  const vor = vorn(p, W, H);
  // Saum: ausgefranst
  for (let x = 0; x < W; x++) for (let y = Math.round(saum(x)); y < H; y++) {
    const i = (y * W + x) * 4;
    const c = (vor.d[i] << 16) | (vor.d[i + 1] << 8) | vor.d[i + 2];
    if (R.includes(c)) vor.erase(x, y);
  }
  // ---- Kapuze: hinter dem Schädel, ein Wulst rahmt ihn
  const k = new Bildwerk();
  k.orb(q(32, 34, -6), [15.4, 19, 8], R, tuch, { group: 1 });
  k.path(Array.from({ length: 15 }, (_, i): V3 => {
    const a = (i / 14) * Math.PI * 1.36 - Math.PI * 0.18;
    return q(32 + Math.cos(a) * 12.4, 35 - Math.sin(a) * 15.6, 1 + 2 * Math.sin(a));
  }), [2.9, 2.9], R, (t, w, up) => ((t.l += 0.08), tuch(t, w, up)), { group: 2, step: 2 });
  k.orb(q(32, 36, -1), [10.6, 13.6, 5], [PITCH, PITCH], () => PITCH, { group: 3 });
  davor(o, vorn(k, W, H), 0, 0, { dx: 3, dy: 3, k: 0.6 });
  davor(o, vor, 0, 0, { dx: 3, dy: 3, k: 0.55 });
  // ---- der Zettel mit seinem Namen, an die Brust geheftet
  const rng = mulberry32(1330 + kind);
  for (let y = 0; y < 11; y++) for (let x = 0; x < 15; x++) {
    if ((x + y > 22 && kind === 1) || (x < 2 && y > 9 - kind)) continue;
    o.set(24 + x, 55 + y + (x > 8 ? kind - 1 : 0), WACHS[x === 14 || y === 10 ? 0 : cloud(x / 4, y / 3, kind, 7) > 0.66 ? 1 : 2]);
  }
  for (const [y, w] of [[2, 12], [6, 9]]) letters(o, 26, 55 + y, w, rng, WACHS[0], WACHS[2]);
  o.set(31, 55, CRYPT[0]);
  // ---- Schwelle der Nische
  for (let x = 6; x < 58; x++) [5, 5, 4, 3, 2, 1, 0, 0].forEach((i, j) => o.set(x, 118 + j, CRYPT[Math.max(0, i - (cloud(x / 4, j / 2, 0, 1340 + kind) > 0.7 ? 1 : 0))]));
  return o;
}
const norm = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

// ---------------------------------------------------------------- Das Archiv

/** Regal im Archiv: bemalte Schädel mit Namen auf der Stirn, Zettel am Brett – kind 2: oben Verzeichnisse und Kästen */
function regal(seed: number, kind: number): Pix {
  const rng = mulberry32(seed);
  const o = new Pix(FEIN, FEIN);
  // Rückwand aus Brettern, kaum zu sehen
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) o.set(x, y, WOOD[x % 21 === 0 ? 0 : cloud(x / 2, y / 14, 0, seed) > 0.62 ? 1 : 0]);
  const LAUB = ramp('#17382a', '#1f4a30', '#3a7a48', '#5a9a5c');
  const BLUETE = [ramp('#5c1a22', '#8f2a34', '#c24a50'), ramp('#7a341f', '#c25a3a', '#e08a5c'), ramp('#28466e', '#3f6aa8', '#6c94cc'), ramp('#7c6220', '#c9a23c', '#ecd07a')];
  const p = new Bildwerk();
  const kraenze: (() => void)[] = [];
  for (const y0 of [0, 32]) {
    if (kind === 2 && y0 === 0) {
      // Folianten: Rücken mit Bünden, manche lehnen, oben Staub
      for (let x = 4; x < 59; ) {
        const w = 4 + Math.floor(rng() * 6),
          h = 16 + Math.floor(rng() * 8);
        const c = [ramp('#140a08', '#2f160f', '#4a2318', '#6e3a24', '#8a5236'), ramp('#0b100d', '#1a271e', '#26382c', '#3d5a45', '#557760'), ramp('#120d07', '#2c2112', '#43331d', '#6a5330', '#8b7148')][Math.floor(rng() * 3)];
        const label = rng() < 0.5;
        for (let i = 0; i < w && x + i < 60; i++) for (let j = 0; j < h; j++) {
          const u = (i + 0.5) / w;
          let q = u < 0.18 ? 2 : u < 0.5 ? 3 : u < 0.8 ? 2 : 1;
          if (j % 6 === 3) q += 1;
          else if (j % 6 === 4) q -= 1;
          if (cloud((x + i) / 2, j / 4, 0, seed) > 0.72) q -= 1;
          o.set(x + i, 26 - h + j, j === 0 ? WACHS[1] : label && j > 6 && j < 11 && i > 0 && i < w - 1 ? WACHS[j === 8 ? 0 : 2] : c[Math.max(0, Math.min(4, q))]);
        }
        x += w + (rng() < 0.16 ? 4 : 0);
      }
    } else for (const x of [16, 48]) {
      const h = mulberry32(seed + x / 2 + (y0 / 2) * 3);
      const yaw = (h() - 0.5) * 46;
      const R = h() < 0.4 ? ALT : BEIN,
        glow = h() < 0.14 ? GLUT : undefined,
        jaw = h() < 0.5 ? 0.06 : undefined;
      const s = 1.62;
      const base = y0 + (jaw === undefined ? 25 : 26);
      kopf(p, x, base, s, { seed: seed + x + y0, R, yaw, pitch: 3, jaw, glow });
      const bl = BLUETE[Math.floor(h() * 4)];
      // Kranz aus Blättern um die Stirn, drei Blüten, darunter der Name
      kraenze.push(() => {
        const cx = x + yaw * 0.085,
          top = base - (jaw === undefined ? -1 : 1.9 + jaw * 1.4) * s - 10.2 * s;
        for (let i = 0; i <= 14; i++) {
          const u = i / 7 - 1;
          const X = Math.round(cx + u * 6.4),
            Y = Math.round(top + 1 + u * u * 3);
          o.set(X, Y, LAUB[1 + (i % 3)]);
          o.set(X, Y + (i & 1 ? 1 : -1), LAUB[i & 1 ? 0 : 2]);
        }
        for (const u of [-0.72, 0, 0.72]) {
          const X = Math.round(cx + u * 6.4),
            Y = Math.round(top + 1 + u * u * 3);
          o.rect(X - 1, Y - 1, 3, 2, bl[1]);
          o.set(X, Y - 1, bl[2]);
          o.set(X + 1, Y, bl[0]);
        }
        for (let i = -4; i < 5; i++) if (i % 3 !== 2 && i % 3 !== -1) o.set(Math.round(cx) + i, Math.round(top + 4.6), ALT[1]);
      });
    }
  }
  davor(o, ohneSchlund(vorn(p, FEIN, FEIN), FEIN), 0, 0, { dx: 2, dy: 1, k: 0.6 });
  for (const f of kraenze) f();
  for (const y0 of [0, 32]) {
    // das Brett: Maserung, vorn eine Lichtkante, darunter sein Schatten
    for (let x = 0; x < FEIN; x++) {
      const n = cloud(x / 9, y0, 0, seed + 3),
        m = cloud(x / 2, y0, 2, seed + 3);
      [5, 4 + (n > 0.6 ? 1 : 0), 3 + (m > 0.6 ? 1 : 0), m < 0.3 ? 2 : 3, 1, 0].forEach((i, k) => o.set(x, y0 + 26 + k, WOOD[i]));
    }
    // Zettel, mit einem Nagel ans Brett geheftet
    for (const x of [12, 44]) {
      for (let j = 0; j < 7; j++) for (let i = 0; i < 10; i++) if (!(i === 9 && j === 6)) o.set(x + i, y0 + 25 + j, WACHS[j === 6 || i === 9 ? 1 : cloud(i / 3, j / 2, x + y0, seed) > 0.7 ? 2 : 3]);
      for (let i = 1; i < 8; i++) {
        if ((i * 7 + x + y0) % 5) o.set(x + i, y0 + 27, WOOD[2]);
        if (i < 6 && (i * 3 + x) % 4) o.set(x + i, y0 + 29, WOOD[2]);
      }
      o.set(x + 4, y0 + 25, WOOD[0]);
    }
  }
  // die Seitenbretter
  for (let y = 0; y < FEIN; y++) {
    const n = cloud(0, y / 7, 0, seed) > 0.6 ? 1 : 0;
    [4 + n, 3].forEach((i, k) => o.set(k, y, WOOD[i]));
    [2, 0].forEach((i, k) => o.set(62 + k, y, WOOD[i]));
  }
  return o;
}

// ---------------------------------------------------------------- Pfeiler und Kiste

/** Pfeiler aus Schenkelknochen, in Ketten gebunden: 0 = Fuß, 1 = Mitte mit drei Schädeln (lässt sich stapeln), 2 = Kapitell aus Schulterblättern */
function pfeiler(part: number): Pix {
  const o = tiefe(1391);
  const p = new Bildwerk();
  const buendel = (y0: number, y1: number): void => {
    for (let k = 0; k < 4; k++) {
      new Gebein(p, ALT, 1, 1391 + k, { dirt: 0.9, much: 0 }).shaft(at(k * 16, y0 + 1, -5), at(k * 16, y1 - 1, -5), 2.2);
      new Gebein(p, (k + part) % 3 === 1 ? ALT : BEIN, 1, 1395 + k + part * 5, { dirt: 0.5, much: 0 }).shaft(at(k * 16 + 8, y0, 0), at(k * 16 + 8, y1, 0), 3.3);
    }
  };
  // die Knochen stehen genau auf der Fuge zweier Kacheln aufeinander
  if (part < 2) buendel(4, part ? 60 : 38);
  if (part === 1) for (let y = 16; y < 48; y++) for (let x = 0; x < FEIN; x++) if (y > 17 || (x >> 1) & 1) o.set(x, y, PITCH);
  davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 1, k: 0.5 });
  /** Kette quer herum: Glied für Glied, mit ihrem Schatten auf den Knochen */
  const kette = (y: number): void => {
    for (let x = 0; x < FEIN; x++) {
      const k = x % 8;
      dunkler(o, x, y + 5, 0.55);
      dunkler(o, x, y + 6, 0.75);
      for (let j = 0; j < 5; j++) {
        const flach = k < 5;
        if (flach ? (k === 0 || k === 4) && (j === 0 || j === 4) : j < 1 || j > 3) continue;
        const loch = flach && k > 0 && k < 4 && j === 2;
        o.set(x, y + j, loch ? IRON[0] : IRON[j === 0 ? 4 : j === 1 ? 3 : j === 4 ? 1 : flach ? 3 : 2]);
      }
    }
  };
  if (part === 0) {
    kette(12);
    for (let y = 40; y < FEIN; y++) for (let x = 0; x < FEIN; x++) o.set(x, y, CRYPT[cloud(x / 3, y / 3, 0, 1398) > 0.68 ? 2 : 3]);
    [5, 4, 1].forEach((i, k) => zeile(o, 20 + k, CRYPT[i]));
    zeile(o, 31, CRYPT[0]);
    // drei vertiefte Felder
    for (const x of [8, 26, 44]) {
      o.rect(x, 50, 12, 7, CRYPT[1]);
      o.rect(x, 50, 12, 1, CRYPT[0]);
      o.rect(x, 50, 1, 7, CRYPT[0]);
      o.rect(x, 57, 12, 1, CRYPT[4]);
    }
  } else if (part === 1) {
    const q = new Bildwerk();
    for (const [x, yaw] of [[10.7, -9], [32, 0], [53.3, 9]]) kopf(q, x, 47, 1.86, { seed: 1392 + x, yaw, pitch: 5, jaw: yaw ? 0.1 : 0.34, R: yaw < 0 ? ALT : BEIN, glow: yaw ? undefined : GRUEN });
    davor(o, vorn(q, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.5 });
    kette(9);
    kette(48);
  } else {
    // Schulterblätter, die sich nach oben öffnen; dazwischen liegt es im Dunkeln
    const q = new Bildwerk();
    for (const [k, x] of [16, 48].entries()) {
      const R = k ? ALT : BEIN;
      q.cloth(at(x - 13, 38, -2), at(x - 2.4, 63, 0), at(x + 13, 38, -2), at(x + 2.4, 63, 0), R, { group: 10 + k, tex: (t) => void (t.l = 0.62 - 0.3 * t.y + (cloud(t.x * 6, t.y * 5, k, 1396) > 0.68 ? -0.14 : 0)) });
      q.bar(at(x - 13, 38, 0), at(x - 2.4, 62, 1), 1.5, 1.9, R, undefined, { group: 20 + k });
      q.bar(at(x + 13, 38, 0), at(x + 2.4, 62, 1), 1.1, 1.7, R, (t) => void (t.l -= 0.16), { group: 20 + k });
      // die Gräte
      q.path([at(x - 9, 44, 1), at(x - 1, 47, 3), at(x + 8, 42, 4)], [0.9, 1.7], R, (t) => void (t.l += 0.14), { group: 30 + k });
      q.orb(at(x, 63, 2), [3.8, 3, 3], R, undefined, { group: 40 + k });
    }
    davor(o, vorn(q, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.5 });
    [5, 4, 2, 0].forEach((i, k) => zeile(o, 16 + k, CRYPT[i]));
  }
  return o;
}

/** Sockel (untere Hälfte): eine Kiste aus Gebein in steinernem Rahmen */
function kiste(): Pix {
  const p = new Bildwerk();
  rollen(p, 1531, 36, 60);
  const o = davor(tiefe(1531), vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.45 });
  for (const x of [0, 30, 60]) for (let y = 38; y < 58; y++) {
    [4, 4, 1, 1].forEach((i, k) => o.set(x + k, y, CRYPT[i]));
    if (x < 60) dunkler(o, x + 4, y, 0.55);
  }
  for (let x = 0; x < FEIN; x++) dunkler(o, x, 38, 0.55);
  [5, 4, 1].forEach((i, k) => zeile(o, 16 + k, CRYPT[i]));
  [4, 2, 0].forEach((i, k) => zeile(o, 29 + k, CRYPT[i]));
  return o;
}

// ---------------------------------------------------------------- Stürze

/**
 * Sturz über einem Fallgitter, `cells` Schritte breit. Oben eine Girlande aus Knochen, unten das Band mit dem großen Schädel: seine
 * Augenhöhlen (genau in der Mitte) lässt das Spiel glühen (mechanics/gates.ts). Mit `text` steht dort statt der Girlande die Inschrift.
 */
function torsturz(cells: number, text: boolean, R = CRYPT): Pix {
  const W = cells * FEIN,
    C = W / 2;
  const o = grund(sturzStein(cells, text, R), text ? SCHRIFT : STEIN);
  const p = new Bildwerk();
  if (!text) {
    // Girlande: ein durchhängendes Seil, daran Wirbel, in der Mitte jeder Kachel ein kleiner Schädel
    for (let k = 0; k < cells; k++) {
      const X = k * FEIN;
      const hang = (u: number): V3 => at(X + u * FEIN, 6 + Math.sin(u * Math.PI) * 13, 0);
      p.path(Array.from({ length: 9 }, (_, i) => hang(i / 8)), [0.8, 0.8], TUCH, undefined, { group: 5, step: 2 });
      for (let i = 0; i < 9; i++) if (i !== 4) {
        const c = hang((i + 0.5) / 9);
        p.orb(c, [2.1, 2.5, 2], i % 3 ? BEIN : ALT, (t) => void (t.l += t.x > 0.8 ? -0.2 : 0), { group: 100 + k * 10 + i });
        for (const s of pair) p.orb([c[0], c[1] + s * 2.7, c[2] - 0.6], [0.9, 1.4, 1], BEIN, undefined, { group: 100 + k * 10 + i });
      }
      kopf(p, X + 32, 28, 1.02, { seed: 3 + k, pitch: 5 });
    }
    // Gelenkköpfe im Band
    for (let x = 13; x < W; x += 18) if (Math.abs(x - C) > 29) for (const s of pair) p.orb(at(x + s * 1.9, 46, 0), [2.1, 3, 2.4], x % 4 ? BEIN : ALT, undefined, { group: 300 + x * 2 + s });
    const g = ohneSchlund(vorn(p, W, FEIN), 27);
    davor(o, g, 0, 0, { dx: 2, dy: 2, k: 0.6 });
  }
  // gekreuzte Knochen, davor der Schlussstein
  const q = new Bildwerk();
  const K = new Gebein(q, BEIN, 1, 1403, { dirt: 0.8, much: 0.8 });
  K.shaft(at(C - 25, 37, -4), at(C + 25, 57, -4), 2.3);
  K.shaft(at(C - 25, 57, -6), at(C + 25, 37, -6), 2.3);
  K.schaedel(rot(0, -8, 0), at(C, 64.4, 4), 3.5, { gaps: [] });
  return davor(o, ohneSchlund(vorn(q, W, FEIN), 54), 0, 0, { dx: 3, dy: 3, k: 0.45 });
}

export const beinhausFein: Fein = {
  [T.BH_SKULLS0]: () => reihen(1591, 0.06),
  [T.BH_SKULLS1]: () => reihen(1611, 0.35),
  [T.BH_SKULLS2]: () => reihen(1631, 0.06),
  [T.BH_SHINS0]: () => verband(1601, 0),
  [T.BH_SHINS1]: () => verband(1602, 1),
  [T.BH_SHINS2]: () => verband(1603, 2),
  [T.BH_RETAIN]: stuetze,
  [T.BH_LOCULI]: () => wandgrab(1611, true),
  [T.BH_LOCULI2]: () => wandgrab(1612, false),
  [T.BH_FRIES]: () => fries(1613, CRYPT),
  [T.BH_FRIESF]: () => fries(1614, CHALK),
  ...tafelbild(T.BH_MOENCH0, 1, 2, () => mumie(0)),
  ...tafelbild(T.BH_MOENCH2, 1, 2, () => mumie(1)),
  ...tafelbild(T.BH_MOENCH4, 1, 2, () => mumie(2)),
  [T.BH_REGAL0]: () => regal(1621, 0),
  [T.BH_REGAL1]: () => regal(1628, 1),
  [T.BH_REGAL2]: () => regal(1635, 2),
  [T.BH_PIER0]: () => pfeiler(0),
  [T.BH_PIER1]: () => pfeiler(1),
  [T.BH_PIER2]: () => pfeiler(2),
  [T.BH_BOX]: kiste,
  ...tafelbild(T.BH_ARCH0, 2, 1, () => torsturz(2, false)),
  ...tafelbild(T.BH_PORTAL0, 4, 1, () => torsturz(4, false, CHALK)),
  ...tafelbild(T.BH_INSCR0, 4, 1, () => torsturz(4, true)),
};
