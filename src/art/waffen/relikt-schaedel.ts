// Der Schädel auf dem Kragen der dritten Stufe (relikt-koepfe.ts), beim Blei vorn auf dem Gurtkasten: ein Menschenschädel, dem Spieler
// zugewandt, die Brauen zornig, in den Höhlen das Licht der Kammer. Was der Kern aus der Waffe macht, hat er auch ihm angetan:
//   - ohne Kern: alt, ein Sprung über der Stirn, ein Zahn fehlt
//   - Blitz: Der Einschlag hat sich verästelt eingebrannt und glimmt noch; in den Schläfen stecken Bolzen
//   - Spreng: Die Schädeldecke ist aufgesprengt, darin glüht es
//   - Plasma: Er schmilzt; was von ihm herabrinnt, ist wieder erstarrt
//   - Säge: quer durchgesägt und mit Klammern geflickt, die Kappe sitzt schief
//   - Brand: verkohlt, in den Rissen glüht es
//   - Blei: durchschossen
// Alles misst in Schädelbreiten: x −0,5…0,5, y 0 (Zähne) … 1,1 (Scheitel).
import { hex, ramp, type Col } from '../../gfx/pix';
import { noise, norm, rot, type Spot, times, type V3 } from '../puppe';
import { altesEisen, wolke } from './alter';
import { at, type Bank, type Ort, type Stoff } from './bank';
import { EISEN, MESSING } from './faust';
import type { Kern } from './relikt-koepfe';
import { KNOCHEN, type Licht } from './relikt-teile';

const KOHLE: Stoff = { ramp: ramp('#070506', '#181111', '#2e2320', '#4c3d35', '#77635a', '#a8978a'), blank: 0.35, tief: 0.1 };
const LOCH = hex('#0f0a12');

/** Von oben nach unten: Höhe, halbe Breite, so weit steht er vor */
const FORM: [number, number, number][] = [
  [1.06, 0.15, -0.3], [1.03, 0.28, -0.18], [0.96, 0.39, -0.08], [0.86, 0.47, 0], [0.74, 0.5, 0.05], [0.64, 0.48, 0.08], [0.57, 0.46, 0.13], [0.5, 0.43, 0.08],
  [0.42, 0.43, 0.05], [0.35, 0.46, 0.08], [0.28, 0.41, 0.08], [0.21, 0.29, 0.1], [0.11, 0.255, 0.13], [0.0, 0.24, 0.11],
];
const N = 10,
  TIEF = 0.32;
/** Ort auf der Haut: Zeile `i`, `a` = −1 (links) … 1 (rechts) */
const haut = (i: number, a: number, schief: number): V3 => {
  const [y, w, vor] = FORM[Math.max(0, Math.min(FORM.length - 1, i))];
  const u = (a * Math.PI) / 2;
  return [Math.sin(u) * w + (y > SCHNITT ? schief : 0), y, -vor - Math.cos(u) * TIEF * (0.4 + w)];
};
/** Hier geht die Säge durch */
const SCHNITT = 0.76;

const strecke = (x: number, y: number, [ax, ay, bx, by]: readonly number[]): number => {
  const dx = bx - ax,
    dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
const zug = (x: number, y: number, z: readonly (readonly number[])[]): number => Math.min(...z.map((s) => strecke(x, y, s)));

/** Sprünge und Adern: gerade Stücke (x, y nach x, y) */
const SPRUNG = [[0.16, 1.08, 0.08, 0.95], [0.08, 0.95, 0.19, 0.86], [0.19, 0.86, 0.13, 0.76], [0.13, 0.76, 0.24, 0.66], [0.19, 0.86, 0.32, 0.82]] as const;
const AST = [[-0.12, 1.08, -0.06, 0.92], [-0.06, 0.92, -0.17, 0.8], [-0.17, 0.8, -0.1, 0.68], [-0.06, 0.92, 0.12, 0.83], [0.12, 0.83, 0.18, 0.7], [0.12, 0.83, 0.3, 0.87], [-0.17, 0.8, -0.34, 0.74], [0.3, 0.87, 0.38, 0.77]] as const;
const RISSE = [[-0.3, 0.98, -0.2, 0.84], [-0.2, 0.84, -0.34, 0.7], [-0.2, 0.84, -0.02, 0.78], [-0.02, 0.78, 0.04, 0.64], [-0.02, 0.78, 0.16, 0.9], [0.16, 0.9, 0.2, 1.04], [0.16, 0.9, 0.38, 0.78], [-0.4, 0.36, -0.28, 0.24], [0.3, 0.3, 0.42, 0.36]] as const;
/** Einschüsse: Ort und Halbmesser */
const SCHUSS = [[0.13, 0.86, 0.07], [-0.27, 0.72, 0.055], [-0.33, 0.33, 0.045]] as const;

/** Was der Kern ihm angetan hat. Gibt eine Farbe zurück oder ändert nur das Licht */
type Wunde = (x: number, y: number, s: Spot, c: Licht) => Col | void;
const WUNDE: Record<Kern, Wunde> = {
  leer: (x, y, s) => {
    const d = zug(x, y, SPRUNG);
    if (d < 0.02) return LOCH;
    if (d < 0.05) s.l += 0.12;
  },
  arc: (x, y, s, c) => {
    const d = zug(x, y, AST);
    if (d < 0.021) return c[y > 0.84 ? 3 : 2];
    if (d < 0.07) return s.ramp === KNOCHEN.ramp ? hex('#3a2a26') : undefined;
    if (d < 0.12) s.l -= 0.18;
  },
  blast: (x, y, s, c) => {
    // (das Loch: ein zackiger Rand, darin glimmt es)
    const w = Math.atan2(y - 0.93, x - 0.2);
    const r = Math.hypot(x - 0.2, y - 0.93) / (0.2 + 0.05 * Math.sin(w * 5) + 0.03 * Math.sin(w * 9 + 2));
    if (r < 0.45) return c[2];
    if (r < 0.62) return c[1];
    if (r < 1) return LOCH;
    if (r < 1.18) s.l += 0.22;
    else if (r < 1.9) s.l -= 0.14 + 0.2 * wolke(x * 12, y * 12);
    if (r < 2.3 && Math.abs(((w * 1.1 + 9) % 1) - 0.5) < 0.05) return hex('#2a1d18');
  },
  plasma: (x, y, s, c) => {
    // (Rinnsale: Bahnen von oben nach unten, an ihren Rändern dunkel; in der Tiefe scheint es durch)
    const b = Math.sin(x * 26 + Math.sin(y * 7) * 1.1);
    if (y > 0.6 || Math.abs(x) > 0.36) {
      if (b > 0.72) s.l += 0.16;
      else if (b < -0.62) s.l -= 0.22;
    }
    const d = Math.abs(x - 0.02 + Math.sin(y * 13) * 0.05);
    if (y > 0.66 && y < 1.02 && d < 0.024) return c[2];
    if (y > 0.62 && y < 1.06 && d < 0.062) return c[0];
  },
  saw: (x, y, s) => {
    if (Math.abs(y - SCHNITT) < 0.024) return LOCH;
    if (y < SCHNITT && y > SCHNITT - 0.06) s.l += 0.16;
    // (Scharten: Beim ersten Mal ist das Blatt abgerutscht)
    if (strecke(x, y, [-0.42, 0.9, -0.14, 0.97]) < 0.018 || strecke(x, y, [0.24, 0.31, 0.42, 0.25]) < 0.018) return hex('#2a1d18');
  },
  burn: (x, y, s, c) => {
    const d = zug(x, y, RISSE);
    if (d < 0.02) return c[wolke(x * 9 + 3, y * 9) > 0.45 ? 2 : 1];
    if (d < 0.05) s.l -= 0.15;
    // (Asche liegt auf dem Scheitel)
    if (y > 0.92 && noise(Math.floor(x * 14), Math.floor(y * 14)) > 0.45) s.l += 0.2;
  },
  lead: (x, y, s) => {
    for (const [X, Y, r] of SCHUSS) {
      const d = Math.hypot(x - X, y - Y);
      if (d < r) return LOCH;
      if (d < r * 1.7) s.l += y < Y ? 0.2 : -0.1;
      else if (d < r * 3.6 && Math.abs(((Math.atan2(y - Y, x - X) * 0.8 + X * 7 + 9) % 1) - 0.5) < 0.07) return hex('#3a2a26');
    }
  },
};
/** Diese Zähne (von links 0…3) fehlen */
const LUECKE: Partial<Record<Kern, number>> = { leer: 2, blast: 1, lead: 0 };

/** `y`: hier stehen die Zähne auf; `w`: so breit ist er; `neigung`: so weit legt er den Kopf in den Nacken, damit er dem Spieler in die Augen sieht (Grad) */
export function schaedel(b: Bank, q0: Ort, kern: Kern, c: Licht, z: number, y: number, w: number, neigung = 24): void {
  const q: Ort = { m: times(q0.m, rot(0, neigung, 0)), o: at(q0, [0, y, z]) };
  const stoff = kern === 'burn' ? KOHLE : { ...KNOCHEN, tief: 0.06 };
  const loch = (x: number, Y: number, s: Spot): Col | void => {
    const X = Math.abs(x);
    // Augenhöhlen, von den Brauen schräg abgeschnitten
    s.l = s.l * 0.9 - (Y > 0.6 ? 0.05 : 0);
    const braue = 0.42 + X * 0.62;
    const e = Math.hypot((X - 0.225) / 0.155, (Y - 0.48) / 0.14);
    if (Y < braue && e < 1) {
      const g = Math.hypot((X - 0.21) / 0.078, (Y - 0.46 - (X - 0.21) * 0.5) / 0.05);
      return g < 0.6 ? c[3] : g < 1.1 ? c[2] : LOCH;
    }
    // (die Brauen: ein Wulst, der zur Nase hin abfällt, darüber eine Falte)
    if (Y >= braue && Y < braue + 0.08 && X < 0.4) s.l += 0.24;
    else if (Y >= braue + 0.08 && Y < braue + 0.15 && X < 0.34) s.l -= 0.2;
    else if (Y < braue && e < 1.3) s.l -= 0.12;
    // Nase: ein Keil, unten die Scheidewand
    if (Y > 0.235 && Y < 0.385 && X < (0.4 - Y) * 0.62 && !(Y < 0.28 && X < 0.02)) return LOCH;
    // eingefallene Schläfen und Wangen
    if (X > 0.4 && Y > 0.56 && Y < 0.8) s.l -= 0.12;
    if (X > 0.24 && Y < 0.27 && Y > 0.1) s.l -= 0.3;
    if (Y < 0.165) {
      const t = (x + 0.25) / 0.125,
        i = Math.floor(t);
      if (i === LUECKE[kern] && Y < 0.13) return LOCH;
      if (t - i < 0.3 || Y > 0.145) return LOCH;
      s.l += 0.08;
    }
  };
  const k = b.teil(q, stoff, { group: 48, kalt: true, tex: (s) => {
    const [x, Y] = [s.x / w, s.y / w];
    return loch(x, Y, s) ?? WUNDE[kern](x, Y, s, c);
  } });
  // ---- der Schädel, rund schattiert
  const schief = kern === 'saw' ? 0.045 : 0;
  const p = (i: number, j: number): V3 => {
    const v = haut(i, (j / N) * 2 - 1, schief);
    return [v[0] * w, v[1] * w, v[2] * w];
  };
  const nor = (i: number, j: number): V3 => {
    const [a, e] = [p(i, Math.max(0, j - 1)), p(i, Math.min(N, j + 1))],
      [o, u] = [p(i - 1, j), p(i + 1, j)];
    const [h, v] = [[e[0] - a[0], e[1] - a[1], e[2] - a[2]], [o[0] - u[0], o[1] - u[1], o[2] - u[2]]];
    const n = norm([h[1] * v[2] - h[2] * v[1], h[2] * v[0] - h[0] * v[2], h[0] * v[1] - h[1] * v[0]]);
    return n[2] > 0 ? [-n[0], -n[1], -n[2]] : n;
  };
  const M: V3 = [0, 0.55 * w, 0.4 * w];
  for (let i = 0; i + 1 < FORM.length; i++) for (let j = 0; j < N; j++) b.flaeche(k, [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], M, [nor(i, j), nor(i, j + 1), nor(i + 1, j + 1), nor(i + 1, j)]);
  // ---- Reißzähne
  const spitz = b.teil(q, stoff, { group: 48, kalt: true, tex: (s) => void (s.l += 0.1) });
  for (const s of [-1, 1]) if (kern !== 'blast' || s < 0) b.rohr(spitz, [s * 0.21 * w, 0.07 * w, -0.32 * w], [s * 0.19 * w, -0.16 * w, -0.34 * w], 0.05 * w, 0.012 * w, 6);
  // ---- was in ihm steckt
  const g = (x: number, Y: number, t: number): V3 => [x * w, Y * w, t * w];
  if (kern === 'arc') {
    const m = b.teil(q, MESSING, { group: 47, kalt: true });
    for (const s of [-1, 1]) {
      b.rohr(m, g(s * 0.44, 0.68, -0.05), g(s * 0.62, 0.7, -0.05), 0.05 * w, 0.05 * w, 8);
      b.rohr(m, g(s * 0.58, 0.695, -0.05), g(s * 0.66, 0.705, -0.05), 0.085 * w, 0.085 * w, 8);
    }
  }
  if (kern === 'plasma') for (const [x, Y, l] of [[-0.42, 0.3, 0.26], [-0.3, 0.24, 0.16], [0.36, 0.28, 0.3], [0.26, 0.2, 0.13], [0.45, 0.36, 0.14]]) {
    b.rohr(spitz, g(x, Y, -0.12), g(x, Y - l, -0.14), 0.045 * w, 0.022 * w, 6);
    b.rohr(spitz, g(x, Y - l, -0.14), g(x, Y - l - 0.05, -0.14), 0.038 * w, 0.02 * w, 6);
  }
  if (kern === 'saw') {
    const e = b.teil(q, { ...EISEN, tief: 0, alt: altesEisen }, { group: 47, kalt: true, tex: (s) => void (s.l = s.y > SCHNITT * w ? 0.86 : 0.6) });
    for (const x of [-0.3, -0.02, 0.27]) b.quader(e, (x - 0.022) * w, (x + 0.022) * w, (SCHNITT - 0.09) * w, (SCHNITT + 0.1) * w, -0.4 * w * (1 - x * x * 1.6), -0.1 * w);
  }
  if (kern === 'lead') {
    // (eine Kugel steckt noch)
    const m = b.teil(q, MESSING, { group: 47, kalt: true });
    b.rohr(m, g(-0.27, 0.72, -0.34), g(-0.27, 0.72, -0.28), 0.035 * w, 0.05 * w, 7);
  }
}
