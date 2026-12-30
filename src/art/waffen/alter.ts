// Was Jahrhunderte in der Gruft und ein paar Wellen Dämonen aus einem Stoff machen: Ruß und Rost auf dem Eisen, stumpfes Messing, vergilbter
// Knochen mit Haarrissen, brüchiges Leder. Jeder Stoff bringt sein Alter selbst mit (Stoff.alt, bank.ts): So altert alles, was aus ihm gebaut
// ist, auch der Arm beim Schub. Dazu, was man einzeln setzt: Nieten, Schrammen, Kerben.
//
// Flecken sind mindestens drei Punkte groß (kleinere putzt die Werkbank weg), Risse und Schrammen genau einen Punkt breit.
import { ramp, type Col } from '../../gfx/pix';
import { noise, type Spot, type Tex, type V3 } from '../puppe';
import type { Bank } from './bank';

/** Weiches Rauschen 0..1 */
export function wolke(x: number, y: number): number {
  const i = Math.floor(x),
    j = Math.floor(y);
  const w = (t: number): number => t * t * (3 - 2 * t);
  const u = w(x - i),
    v = w(y - j);
  return (noise(i, j) * (1 - u) + noise(i + 1, j) * u) * (1 - v) + (noise(i, j + 1) * (1 - u) + noise(i + 1, j + 1) * u) * v;
}
/** Die Stelle auf der Fläche (cm), je nachdem, wohin sie sieht */
const auf = (s: Spot): [number, number] => {
  const x = Math.abs(s.nx),
    y = Math.abs(s.ny),
    z = Math.abs(s.nz);
  return z >= x && z >= y ? [s.x + 31, s.y] : y >= x ? [s.x + 7, s.z * 0.6] : [s.y + 19, s.z * 0.6];
};
/** Ein Haarriss: Wo dieses Rauschen gerade die Mitte kreuzt, läuft eine Linie */
export const riss = (u: number, v: number, breit: number): boolean => Math.abs(wolke(u, v) - 0.5) < breit;

const ROST = ramp('#0a0608', '#1b1316', '#302422', '#4c3b35', '#6c5c55', '#938985');
const STUMPF = ramp('#1a0f0a', '#3b2614', '#654824', '#94733c', '#c6a765');
const VERGILBT = ramp('#19100e', '#3d2c23', '#6b543e', '#9b8260', '#c5af84', '#e6d6ab');

/** Eisen: in Flecken verrußt, dazwischen angerostet, von Hammerschlägen uneben */
export const altesEisen: Tex = (s) => {
  const [u, v] = auf(s);
  const n = wolke(u * 1.15, v * 1.15) * 0.62 + wolke(u * 2.9 + 5, v * 2.9) * 0.38;
  if (n < 0.38) s.l -= 0.17;
  else if (n > 0.68) {
    s.ramp = ROST;
    s.l -= 0.05;
  }
};
/** Messing: nur, was man anfasst, ist noch blank */
export const altesMessing: Tex = (s) => {
  const [u, v] = auf(s);
  const n = wolke(u * 1.5 + 3, v * 1.5) * 0.6 + wolke(u * 3.7, v * 3.7 + 9) * 0.4;
  if (n < 0.44) s.ramp = STUMPF;
  if (n < 0.32) s.l -= 0.16;
};
/** Knochen: vergilbt, hier und da ein Haarriss */
export const alterKnochen: Tex = (s) => {
  const [u, v] = auf(s);
  const n = wolke(u * 1.3 + 11, v * 1.3);
  if (n < 0.45) s.ramp = VERGILBT;
  if (n > 0.3 && n < 0.8 && riss(u * 0.9 + 2, v * 0.9 + 4, 0.022)) return s.ramp[1];
};
/** Leder: speckig, wo die Hand liegt, sonst rissig */
export const altesLeder: Tex = (s) => {
  const [u, v] = auf(s);
  if (riss(u * 1.4 + 3, v * 1.4 + 8, 0.05)) s.l -= 0.24;
  else if (wolke(u * 1.1, v * 1.1 + 20) > 0.66) s.l += 0.16;
};

// ---------------------------------------------------------------- Was man einzeln setzt

/** Eine Niete auf einer Fläche, die nach `n` sieht: ein runder Kopf, der ein wenig vorsteht */
export function niete(b: Bank, k: number, p: V3, n: V3, r = 0.24): void {
  b.rohr(k, p, [p[0] + n[0] * 0.14, p[1] + n[1] * 0.14, p[2] + n[2] * 0.14], r, r * 0.8, 7);
}
/** Eine Schramme: der Grat fängt das Licht, daneben liegt die Rille im Dunkeln (`unten`: dorthin, eine Punktbreite) */
export function schramme(b: Bank, k: number, a: V3, e: V3, unten: V3 = [0, -0.15, 0], hell = 2, dunkel = -2): void {
  b.strich(k, [a[0] + unten[0], a[1] + unten[1], a[2] + unten[2]], [e[0] + unten[0], e[1] + unten[1], e[2] + unten[2]], dunkel);
  b.strich(k, a, e, hell);
}
/** Eine Strichliste auf einer Fläche, die zum Spieler sieht: je vier Kerben, die fünfte schräg darüber. Jede ein erlegtes Ding aus der Tiefe */
export const FUENF = 3.1;
export function strichliste(b: Bank, k: number, x: number, y: number, z: number, h: number, anzahl: number): void {
  for (let i = 0; i < anzahl; i++) {
    const X = x + Math.floor(i / 5) * FUENF,
      j = i % 5;
    if (j < 4) b.strich(k, [X + j * 0.56, y - (noise(i, 8) > 0.6 ? 0.14 : 0), z], [X + j * 0.56, y - h + (noise(i, 5) > 0.6 ? 0.14 : 0), z], 3);
    else b.strich(k, [X - 0.35, y - h * 0.72, z], [X + 2.05, y - h * 0.22, z], 3);
  }
}
