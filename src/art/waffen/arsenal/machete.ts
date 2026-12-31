// Die Machete: ein Buschmesser, so lang wie ein Unterarm, vorn breit und schwer wie ein Beil. Der Rücken ist zur Säge gefeilt, die Schneide
// blank geschliffen und voller Scharten, und hinten hält sie der Kiefer von irgendetwas, dem sie einmal gehörte. Was sie trifft, bleibt eine
// Weile an ihr kleben (blut).
//
// Raum der Klinge (cm): z vom Griff zur Spitze, y zum Rücken hin, die Schneide liegt also unten; Ursprung mitten in der Faust.
import { hex, Pix, ramp } from '../../../gfx/pix';
import { cross, dot, mix, mul, norm, sub, type Tex, type V3 } from '../../puppe';
import { niete, schramme, wolke } from '../alter';
import { at, type Bank, type Bild, bild, type Ort, type Stoff } from '../bank';
import { faust, LEDER, MESSING, narben, stulpe } from '../faust';
import { Fleisch } from '../fleisch';
import { KNOCHEN, type P2 } from '../relikt-teile';
import { NUSS, ROHSTAHL } from './teile';

export const LANG = 56;
/** Halbe Dicke, und so breit ist der Schliff an der Schneide */
const DICK = 0.34,
  SCHLIFF = 1.5;
/** Der Umriss: Rücken und Schneide an jeder Stelle. Zur Spitze hin wird sie breit, dann läuft der Rücken schräg herunter */
const UMRISS: [z: number, r: number, s: number][] = [
  [7, 1.7, -2], [10, 1.9, -2.3], [18, 2.1, -2.5], [26, 2.3, -3.1], [34, 2.45, -4.1], [42, 2.4, -5.2], [47, 2, -5.5], [51, 0.5, -4.7], [54, -1.2, -3.3], [LANG, -2.6, -2.7],
];
/** Scharten: hier fehlt ein Stück Schneide, so tief */
const SCHARTEN: [z: number, tief: number][] = [[22.6, 0.5], [30.5, 0.95], [38.2, 0.55], [44.5, 0.8]];
const an = (z: number): [r: number, s: number] => {
  const i = Math.min(UMRISS.length - 1, Math.max(1, UMRISS.findIndex(([a]) => a >= z)));
  const [a, r0, s0] = UMRISS[i - 1],
    [c, r1, s1] = UMRISS[i];
  const k = (z - a) / (c - a);
  return [r0 + (r1 - r0) * k, s0 + (s1 - s0) * k];
};

/** Schwarz vom Schmieden, in den Tiefen Rost */
const KLINGE: Stoff = { ramp: ramp('#06070b', '#0f1118', '#1a1e28', '#2a303d', '#3f4758', '#5d677b', '#8791a4'), blank: 0.3, tief: 0.36, alt: (s) => {
  const n = wolke(s.z * 0.34 + 3, s.y * 0.7 + 9) * 0.7 + wolke(s.z * 1.1, s.y * 1.7 + 4) * 0.3;
  if (n < 0.36) s.l -= 0.16;
  else if (n > 0.745) {
    s.ramp = ROST;
    s.l -= 0.2;
  } else if (n > 0.58) s.l += 0.12;
} };
/** ... nur der Schliff ist blank */
const SCHNEIDE: Stoff = { ramp: ramp('#1a1e28', '#39404f', '#646e82', '#97a2b6', '#cbd5e2', '#f6f9fc'), blank: 0.4, tief: 0.1, alt: (s) => {
  if (wolke(s.z * 0.8 + 7, s.y * 1.2) < 0.34) s.l -= 0.2;
} };
const ROST = ramp('#0b0708', '#221614', '#3c2822', '#5b4034', '#7d5d4b', '#a38670');
/** Frisch läuft es, alt ist es fast schwarz */
const BLUT = ramp('#0e0204', '#1d0406', '#31080a', '#460e0f', '#5e1817', '#7c3029');
/** Es sammelt sich an der Schneide und vorn, wo sie trifft, und läuft von dort in Fäden zum Griff */
const blutig = (blut: number): Tex => (s) => {
  if (!blut) return;
  const [r, e] = an(s.z);
  const hoch = (s.y - e) / (r - e),
    vorn = Math.min(1, Math.max(0, (s.z - 12) / 34));
  const n = wolke(s.z * 0.42 + 13, s.y * 0.9 + 2) * 0.6 + wolke(s.z * 1.3 + 5, s.y * 2.2) * 0.4;
  const faden = wolke(s.y * 2.4 + 6, s.z * 0.16) * 0.9;
  const voll = (blut === 1 ? 0.3 : 0.62) * (0.35 + 0.65 * vorn);
  if (Math.max(n, faden * (blut === 1 ? 0.7 : 0.94)) < 1 - voll - 0.12 + hoch * 0.24) return;
  s.ramp = BLUT;
  s.l = Math.min(0.8, s.l * 0.7 + 0.14);
};

/** `blut`: 0 = sauber (so sauber sie eben wird), 1 = befleckt, 2 = trieft */
export function machete(b: Bank, q: Ort, blut: 0 | 1 | 2): void {
  // ---- Klinge: flach, unten der Schliff
  const k = b.teil(q, KLINGE, { group: 10, tex: blutig(blut) });
  const s0 = b.teil(q, SCHNEIDE, { group: 10, tex: blutig(blut) });
  const grat = (r: number, s: number): number => Math.min(s + SCHLIFF, r - 0.1);
  b.strang(k, UMRISS.map(([z, r, s]) => ({ z, q: [[-DICK, r], [DICK, r], [DICK, grat(r, s)], [-DICK, grat(r, s)]] })));
  const schliff = (z: number, tief = 0): { z: number; q: P2[] } => {
    const [r, s] = an(z);
    return { z, q: [[-DICK, grat(r, s)], [DICK, grat(r, s)], [0.05, s + tief], [-0.05, s + tief]] };
  };
  b.strang(s0, [...UMRISS.map(([z]) => schliff(z)), ...SCHARTEN.flatMap(([z, tief]) => [schliff(z - 0.7), schliff(z - 0.1, tief), schliff(z + 0.55)])].sort((a, c) => a.z - c.z));
  for (const x of [-1, 1]) {
    const X = x * DICK;
    // eine Hohlkehle, darunter die Strichliste: je vier, die fünfte quer darüber
    b.strich(k, [X, 1.25, 11.5], [X, 1.5, 33], -3);
    b.strich(k, [X, 0.95, 11.5], [X, 1.18, 33], 1);
    for (let i = 0; i < 4; i++) b.strich(k, [X, 0.35, 14 + i * 1.15], [X, -0.95, 14.2 + i * 1.15], 3);
    b.strich(k, [X, -0.9, 13.3], [X, 0.25, 18.6], 3);
    for (let i = 0; i < 2; i++) b.strich(k, [X, 0.35, 21 + i * 1.15], [X, -0.95, 21.2 + i * 1.15], 3);
    schramme(b, k, [X, 1, 36.5], [X, -2.2, 41], [0, 0, 0.35]);
    schramme(b, k, [X, -0.2, 44], [X, -2.6, 46.4], [0, 0, 0.35]);
    // (der Grat, an dem der Schliff beginnt)
    for (let i = 1; i + 2 < UMRISS.length; i++) {
      const [z0, , s0] = UMRISS[i],
        [z1, , s1] = UMRISS[i + 1];
      b.strich(k, [X, s0 + SCHLIFF, z0], [X, s1 + SCHLIFF, z1], 1);
    }
  }
  // ---- der Rücken: Haken, die im Zurückziehen reißen
  const saege = b.teil(q, ROHSTAHL, { group: 11, tex: blutig(blut) });
  for (let z = 25; z < 44; z += 2.6) {
    const [r] = an(z + 1);
    b.platte(saege, [[z, r - 0.4], [z + 2.1, r - 0.4], [z + 0.1, r + 1.35]], -DICK * 0.8, DICK * 0.8);
  }
  // ---- ein Loch in der Spitze: Daran hing sie einmal
  const loch = b.teil(q, NUSS, { group: 10, kalt: true, tex: () => hex('#08080c') });
  for (const x of [-1, 1]) b.rohr(loch, [x * DICK, -0.6, 47.6], [x * (DICK + 0.05), -0.6, 47.6], 0.62, 0.62, 10);

  // ---- der Kiefer, der sie hält: ein Wulst aus Knochen, Fänge an beiden Flanken
  const kiefer = b.teil(q, KNOCHEN, { group: 14 });
  const wulst = (x: number, o: number, u: number): P2[] => [[-x * 0.6, o], [x * 0.6, o], [x, o - 0.9], [x, u + 0.9], [x * 0.6, u], [-x * 0.6, u], [-x, u + 0.9], [-x, o - 0.9]];
  b.strang(kiefer, [{ z: 5.4, q: wulst(1.5, 2, -2.2) }, { z: 6.4, q: wulst(1.95, 2.9, -3.3) }, { z: 8.2, q: wulst(1.7, 2.7, -3) }, { z: 9.2, q: wulst(1.1, 2.3, -2.6) }]);
  for (const x of [-1, 1]) for (const [y, l, r] of [[1.9, 4.4, 0.6], [0.5, 2.6, 0.46], [-0.8, 2.4, 0.46], [-2.1, 4, 0.6]]) b.rohr(kiefer, [x * 1.1, y, 8.2], [x * 0.5, y * 0.86, 8.4 + l], r, 0.05, 6);
  // zwei Sporne wie an einer Parierstange
  b.rohr(kiefer, [0, 2.6, 7.2], [0, 5, 8.9], 0.8, 0.06, 7);
  b.rohr(kiefer, [0, -3, 7.2], [0, -5.8, 9.4], 0.9, 0.06, 7);

  // ---- Griff: Holz, mit Leder umwickelt, hinten ein Haken aus Eisen, an dem ein Riemen hängt
  const oval = (x: number, y: number): P2[] => [[-x * 0.5, y], [x * 0.5, y], [x, y * 0.5], [x, -y * 0.5], [x * 0.5, -y], [-x * 0.5, -y], [-x, -y * 0.5], [-x, y * 0.5]];
  const griff = b.teil(q, LEDER, { group: 16 });
  for (let i = 0; i < 9; i++) {
    const z = -6.4 + i * 1.32;
    b.strang(griff, [{ z, q: oval(1.22, 1.62) }, { z: z + 0.66, q: oval(1.42, 1.85) }, { z: z + 1.32, q: oval(1.22, 1.62) }]);
  }
  const knauf = b.teil(q, ROHSTAHL, { group: 17 });
  b.strang(knauf, [{ z: -9.2, q: oval(1.2, 1.7) }, { z: -8.4, q: oval(1.75, 2.4) }, { z: -6.8, q: oval(1.6, 2.1) }, { z: -6.2, q: oval(1.3, 1.7) }]);
  b.rohr(knauf, [0, -1.6, -7.6], [0, -4, -8.9], 0.95, 0.12, 7);
  niete(b, b.teil(q, MESSING, { group: 17 }), [0, 0, -9.1], [0, 0, -1], 0.6);
  const riemen = b.teil(q, LEDER, { group: 18 });
  // (er hängt nach unten, wie auch immer sie gerade steht)
  const ab = (cm: number, z = 0): V3 => [-q.m[0][1] * cm + 0.6, -q.m[1][1] * cm - 0.4, -q.m[2][1] * cm - 9 - z];
  b.rohr(riemen, ab(0), ab(3.4, 0.7), 0.34, 0.34, 6);
  b.rohr(riemen, ab(3.4, 0.7), ab(6.6, 0.3), 0.34, 0.3, 6);
}

/** Wie sie im Raum steht: Anders als ein Lauf zeigt eine Klinge überallhin. `spitze` und `schneide` = wohin (Raum der Kamera, ungefähr rechtwinklig) */
export function steht(p: V3, spitze: V3, schneide: V3): Ort {
  const z = norm(spitze);
  const y = norm(mul(sub(schneide, mul(z, dot(schneide, z))), -1));
  return { m: [cross(y, z), y, z], o: p };
}
/** Der Raum der Faust (faust.ts): y den Griff entlang zur Klinge, z dorthin, wohin die Schneide zeigt */
const inFaust = (q: Ort): Ort => ({ m: [q.m[0], q.m[2], [-q.m[1][0], -q.m[1][1], -q.m[1][2]]], o: q.o });
/** Die Faust um den Griff. `knick`: so weit (0..1) zeigt die Mittelhand zur Spitze hin statt zur Schneide; `arm`: wohin der Ellbogen geht (Raum der Kamera) */
export function fasse(b: Bank, q: Ort, arm: V3, knick = 0.4): void {
  const f = new Fleisch();
  const hand = faust(f, inFaust(q), 1, {
    k: [2.5, 1.4 + knick * 2, 1.5],
    hin: [0.2, knick, 0.95],
    ruecken: [0.95, 0.2, -0.24],
    finger: [[46, 86, 46, 4], [48, 92, 50, 0], [50, 94, 50, -2], [54, 94, 50, -5]],
    daumen: [[0.55, 0.62, -0.62], [0.42, 0.86, -0.2], [0.2, 0.96, 0.05]],
    nagel: [0.6, -0.3, -0.75],
  });
  stulpe(b, f, hand, arm, 60, 60);
  b.fleisch(f, 100);
  narben(b, hand, 100);
}
/** Dort ist sie am breitesten: Damit trifft sie */
export const MUENDUNG: V3 = [0, -2, 48];

export interface Lage {
  p: V3;
  spitze: V3;
  schneide: V3;
}
/** Hell, wo sie eben war, dahinter dunkler: Knochen, kein Blut */
const SPUR = ramp('#2d2a3c', '#4d4b62', '#85859c', '#c3c5d2', '#f3f4f2');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Die Spur, die sie in der Luft lässt, wenn sie durch diese Lagen fährt; die letzte ist die, in der sie gerade ist. Gerastert, zum Ende hin immer dünner */
export function spur(lagen: Lage[]): Bild {
  const [X0, Y0, W, H] = [-224, -120, 448, 256];
  const pix = new Pix(W, H);
  const N = 14,
    n = (lagen.length - 1) * N;
  const wo = (i: number): [aussen: [number, number], innen: [number, number]] => {
    const j = Math.min(lagen.length - 2, Math.floor(i / N)),
      k = i / N - j;
    const [a, c] = [lagen[j], lagen[j + 1]];
    const q = steht(mix(a.p, c.p, k), mix(norm(a.spitze), norm(c.spitze), k), mix(norm(a.schneide), norm(c.schneide), k));
    const an = (v: V3): [number, number] => {
      const p = at(q, v);
      return bild([p[0], p[1], Math.max(6, p[2])]);
    };
    return [an([0, -3, 53]), an([0, -2.6, 22])];
  };
  let vor = wo(0);
  for (let i = 1; i <= n; i++) {
    const jetzt = wo(i),
      alt = i / n;
    const ecken = [vor[0], jetzt[0], jetzt[1], vor[1]];
    const y0 = Math.max(Y0, Math.floor(Math.min(...ecken.map((p) => p[1])))),
      y1 = Math.min(Y0 + H - 1, Math.ceil(Math.max(...ecken.map((p) => p[1]))));
    const x0 = Math.max(X0, Math.floor(Math.min(...ecken.map((p) => p[0])))),
      x1 = Math.min(X0 + W - 1, Math.ceil(Math.max(...ecken.map((p) => p[0]))));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      // (liegt der Punkt in dem Viereck? und wie weit vom Griff weg?)
      let v = 0,
        r = 0;
      for (let e = 0; e < 4; e++) {
        const [ax, ay] = ecken[e],
          [bx, by] = ecken[(e + 1) % 4];
        const s = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
        if (s > 0) v++;
        else if (s < 0) r++;
      }
      if (v && r) continue;
      const da = Math.hypot(x - jetzt[0][0], y - jetzt[0][1]),
        di = Math.hypot(x - jetzt[1][0], y - jetzt[1][1]);
      const weit = di / (da + di || 1);
      const dicht = alt ** 1.5 * (0.2 + 0.95 * weit);
      if (dicht * 16 <= BAYER[(y & 3) * 4 + (x & 3)] + 0.5) continue;
      pix.set(x - X0, y - Y0, SPUR[Math.min(4, Math.floor(alt * (0.35 + 0.75 * weit) * 5))]);
    }
    vor = jetzt;
  }
  return { pix, x: X0, y: Y0 };
}
