// Kerzen in voller Feinheit: die Opferkerzen, der Stand- und der Kronleuchter des Klosterhofs, die kalten Totenlichter der Krypta, die
// Kerzen der Klamm – und das Lebenslicht, das man aufhebt. Schädel mit Kerzen stehen in beinhaus.ts, Wachs und Flamme selbst in licht.ts.
import { Pix, ramp } from '../../gfx/pix';
import { FLAME, IRON } from '../kloster';
import { lohe } from './feuer';
import { chain } from './hoelle';
import { EIS } from './krypta-feuer';
import { kerze, lit, WACHS, type Docht } from './licht';
import { Bildwerk, cloud, iron, TAU, type Deko, type Skin, type V3 } from './werkzeug';

const RUST = ramp('#150d12', '#29171b', '#472524', '#6c3a2c', '#94583c');
const MESSING = ramp('#1c0f08', '#3a210e', '#6b4517', '#a5752a', '#dcae52', '#ffe6a0');
const pair = [1, -1] as const;

/** Altes Messing: blank, wo Hände hinkommen, in den Winkeln angelaufen */
const metall = (seed: number): Skin => (s, w, up) => {
  if (cloud(w[0] / 4, w[1] / 5, w[2] / 4, seed) > 0.62) s.l -= 0.16;
  if (up > 0.7) s.l += 0.1;
};

/** Wachs, das am Fuß der Kerzen zusammengelaufen und erstarrt ist: flache Lappen übereinander, an den Enden laufen sie aus */
function lache(p: Bildwerk, x0: number, x1: number, n: number, seed: number, high = 2.4): void {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      q = cloud(i * 1.7, seed, 2),
      e = Math.sin(Math.PI * (0.12 + 0.76 * t));
    p.orb([x0 + (x1 - x0) * t, 0, 1 + 9 * cloud(i * 2.3, seed, 5)], [((x1 - x0) / n) * (0.7 + 0.8 * q), high * (0.5 + q) * e, 3 + 3 * q], WACHS, (s, _w, up) => void (s.l = s.l * 0.6 + (up > 0.6 ? 0.16 : 0.02)), { group: 900 + (i % 3) });
  }
}

/** Opferkerzen: heruntergebrannt, zusammengeschmolzen */
const opferkerzen = lit(() => {
  const p = new Bildwerk();
  const dochte: Docht[] = [];
  [[4, 5, 1], [9, 9, -1], [15, 14, 0], [21, 7, 1.4], [26, 11, -0.6], [31, 4, 1]].forEach(([x, h, z], i) => {
    dochte.push(kerze(p, [2 * x - 35, 1, z * 4], h * 2, i % 3 === 2 ? 3.7 : 3.1, i * 3 + 1, { flame: 9 + (i % 3) }));
  });
  lache(p, -35, 35, 14, 3, 3.6);
  return { p, dochte };
}, 76, 48, FLAME, { tilt: 8, ay: 44 });

/** Tropfteller, darauf eine Kerze, von der das Wachs über den Rand läuft */
function teller(p: Bildwerk, c: V3, w: number, h: number, seed: number): Docht {
  const g = 300 + seed * 4;
  p.orb([c[0], c[1] - 2.6, c[2]], [w * 0.4, 2.8, w * 0.4], MESSING, metall(seed), { group: g });
  p.orb(c, [w, 1.5, w], MESSING, metall(seed), { group: g + 1 });
  p.orb([c[0], c[1] + 1.1, c[2]], [w * 0.66, 1, w * 0.66], WACHS, (s) => void (s.l = s.l * 0.6 + 0.12), { group: g + 2 });
  // ein, zwei Nasen sind über den Rand gelaufen und in der Luft erstarrt
  for (let i = 0; i < 1 + (seed & 1); i++) {
    const a = (cloud(seed * 2.7 + i * 5.1, 6) - 0.5) * 3 + (i ? 0.7 : -0.4),
      L = 3 + 7 * cloud(seed * 1.9 + i * 3.3, 4);
    const q = (k: number): V3 => [c[0] + Math.sin(a) * w * k, c[1], c[2] + Math.cos(a) * w * k];
    p.path([[...q(0.5)].map((v, j) => (j === 1 ? v + 1.4 : v)) as V3, [q(1)[0], c[1] + 0.8, q(1)[2]], [q(1.06)[0], c[1] - L, q(1.06)[2]]], [1.5, 0.8], WACHS, (s) => void (s.l = s.l * 0.8 + 0.1), { group: g + 3, step: 3 });
  }
  return kerze(p, [c[0], c[1] + 1, c[2]], h, 2.7, seed, { flame: 10 });
}

/** Standleuchter mit fünf Kerzen */
const leuchter = lit(() => {
  const H = 124;
  const p = new Bildwerk();
  const M = metall(11);
  const at = (x: number, y: number, z = 0): V3 => [2 * x - 39, H - 2 * y, z];
  const C = 19.5;
  // ---- drei Füße mit Tatzen
  for (const [x, z] of [[-19, 4], [19, 4], [0, 15]]) {
    p.path([[0, 15, 0], [x * 0.42, 11.4, z * 0.42], [x * 0.8, 3.4, z * 0.8], [x, 2.4, z]], [2.7, 1.8], MESSING, M, { group: 10 + x, step: 5 });
    p.orb([x, 2, z], [3.6, 2, 3], MESSING, M, { group: 40 + x });
  }
  // ---- Schaft: gedrehte Säule, zwei Knäufe, dazwischen Ringe
  const rib: Skin = (s, w, up) => {
    const f = Math.sin(w[1] * 0.55 + Math.atan2(s.nx, s.nz) * 2);
    s.l += f > 0.5 ? 0.12 : f < -0.4 ? -0.2 : 0;
    return M(s, w, up);
  };
  p.bar([0, 13, 0], at(C, 22), 3, 2.5, MESSING, rib, { group: 1 });
  for (const [y, r] of [[28, 6.2], [40, 7]]) {
    p.orb(at(C, y), [r, r * 0.8, r], MESSING, (s, w, up) => {
      if (Math.abs(s.y) < 0.9) s.l -= 0.3;
      return M(s, w, up);
    }, { group: 2 + y });
    for (const s of pair) p.orb(at(C, y + s * 3.1), [r * 0.66, 1.2, r * 0.66], MESSING, M, { group: 3 + y + s });
  }
  p.orb(at(C, 55), [5.6, 3, 5.6], MESSING, M, { group: 4 });
  // ---- Arme: ein S vom oberen Knauf hinaus und hinauf zum Teller, darunter eine Schnecke
  const dochte: Docht[] = [];
  const arm = (x: number, y: number, z: number): void => {
    const s = Math.sign(x - C);
    p.path([at(C, 28, z * 0.2), at(C + (x - C) * 0.36, 32, z * 0.6), at(C + (x - C) * 0.82, 29.6, z), at(x, y + 1.4, z)], [2.1, 1.5], MESSING, M, { group: 60 + x, step: 6 });
    const c = at(C + (x - C) * 0.44, 27.6, z * 0.6);
    p.path(Array.from({ length: 9 }, (_, i): V3 => {
      const a = i * 0.62 + 0.6,
        r = 4.4 - i * 0.42;
      return [c[0] - s * Math.cos(a) * r, c[1] - Math.sin(a) * r, c[2]];
    }), [1.1, 0.7], MESSING, M, { group: 90 + x, step: 2 });
  };
  // (x, y des Tellers, Höhe der Kerze, Tiefe) im alten Bild
  [[5, 17, 6, 0], [12, 20, 6, 9], [19.5, 18, 8, 0], [27, 20, 6, 9], [34, 17, 6, 0]].forEach(([x, y, h, z], k) => {
    if (k !== 2) arm(x, y, z);
    dochte.push(teller(p, at(x, y, z), k === 2 ? 6.4 : 5.6, h * 2, k + 1));
  });
  return { p, dochte };
}, 76, 124, FLAME, { tilt: 5, ay: 119 });

/** Kronleuchter: ein eiserner Reif an vier Ketten (hängt: Oberkante = Decke) */
const luester = lit(() => {
  const p = new Bildwerk();
  const fe = iron(21, RUST, 0.34);
  // y zählt von der Mitte des Reifs aus; die Decke liegt 118 darüber
  const R = 73;
  chain(p, [0, 74, 0], [0, 120, 0], 3, IRON, fe);
  p.orb([0, 72, 0], [6.8, 6, 6.8], MESSING, metall(22), { group: 1 });
  p.orb([0, 64.6, 0], [4, 2.4, 4], MESSING, metall(23), { group: 2 });
  for (const [x, z] of [[66, 30], [-66, 30], [33, -64], [-33, -64]]) {
    chain(p, [x * 0.05, 69, z * 0.05], [x, 6, z], 2.1, IRON, fe, 3);
    p.orb([x, 4.4, z], [2.6, 3, 2.6], IRON, fe, { group: 5 + x });
  }
  // ---- der Reif: ein Band mit zwei Wülsten, dazwischen Nieten, hinten sieht man seine Innenseite
  const ring = (y: number, r: number, R0: number, g: number, col = IRON, skin: Skin = fe): void => void p.path(Array.from({ length: 49 }, (_, i): V3 => [Math.sin((i / 48) * TAU) * R0, y, Math.cos((i / 48) * TAU) * R0]), [r, r], col, skin, { group: g, step: 2 });
  ring(3.4, 1.7, R, 20, MESSING, metall(24));
  ring(0, 3.2, R - 0.6, 21);
  ring(-3.6, 1.7, R, 22);
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * TAU;
    if (Math.cos(a) > 0) p.orb([Math.sin(a) * (R + 2), 0, Math.cos(a) * (R + 2)], [1.2, 1.2, 1.2], MESSING, metall(25), { group: 23 });
  }
  // vorn hängt ein Knauf, von dem es tropft
  p.bar([0, -4, R], [0, -10, R], 1.4, 1.2, IRON, fe, { group: 30 });
  p.orb([0, -13, R], [5, 5.6, 5], MESSING, metall(26), { group: 31 });
  p.bar([0, -18, R], [0, -22, R], 1.8, 0.5, MESSING, metall(26), { group: 32 });
  // ---- sieben Kerzen auf dem Reif
  const dochte = [-1.46, -0.6, 0, 0.6, 1.46, 2.76, -2.76].map((a, k) => teller(p, [Math.sin(a) * R, 7, Math.cos(a) * R], 6, 12 + 3 * cloud(k * 1.3, 8), k + 11));
  return { p, dochte };
}, 168, 156, FLAME, { tilt: 9, ay: 118 });

/** Totenlichter in kaltem Feuer: kleine Schalen auf dem Rand der Zisterne */
const SCHALEN = [[-24, 1, 0], [0, 0, 5], [24, 3, 0]];
const totenlichter = lit(() => {
  const p = new Bildwerk();
  SCHALEN.forEach(([x, y, z], k) => {
    const M = metall(31 + k);
    // die Schale: außen gebuckelt, der Rand blank
    p.lathe([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [x, y, z], [0, 0, 0], [[0, 4], [1.6, 7], [5, 9.8], [9, 10.6], [10, 10.8]], MESSING, {
      group: 10 + k,
      tex: (s) => {
        if (s.t < 0) return MESSING[0];
        const f = Math.sin(Math.atan2(s.nx, s.nz) * 7);
        s.l = 0.16 + s.l * 0.84;
        if (s.y > 2 && s.y < 7) s.l += f > 0.3 ? 0.14 : f < -0.5 ? -0.26 : 0;
        return M(s, [s.x + x, s.y + y, s.z + z], 0);
      },
    });
    p.path(Array.from({ length: 17 }, (_, i): V3 => [x + Math.sin((i / 16) * TAU) * 10.8, y + 10, z + Math.cos((i / 16) * TAU) * 10.8]), [1.2, 1.2], MESSING, (s) => void (s.l += 0.2), { group: 20 + k, step: 1 });
    for (const s of pair) p.orb([x + s * 5, y, z + 3], [1.8, 1.7, 1.8], MESSING, M, { group: 40 + k });
  });
  return { p, dochte: [] };
}, 76, 44, EIS, {
  tilt: 5,
  ay: 41,
  // das Feuer der Schalen, nur kalt; es steht hinter ihrem Rand
  after: (q, f) => SCHALEN.forEach(([x, y], k) => {
    const X = 38 + x;
    lohe(q, 41 - y - 10, [{ x: X, w: 14, h: 25 - k * 2, seed: 41 + k, sway: k & 1 ? -0.4 : 0.4 }, { x: X - 5, w: 9, h: 13, seed: 45 + k }, { x: X + 5, w: 9, h: 14, seed: 49 + k }], f * 0.75, EIS);
  }),
});

/** Kerzen auf einem Wachsstock: drei Flammen, die in zwei Bildern flackern */
const wachsstock = lit(() => {
  const p = new Bildwerk();
  const dochte = [[-8, 6, 1], [1.6, 9, -1], [9.4, 5, 1.6]].map(([x, h, z], i) => kerze(p, [x, 1, z * 2], h * 1.8, 2.8, i * 4 + 2, { flame: 8 }));
  lache(p, -14, 14, 8, 9, 3);
  return { p, dochte };
}, 32, 32, FLAME, { tilt: 8, ay: 29 });

/** Das Lebenslicht zum Aufheben: eine Kerze im Messinghalter mit Henkel. Sie leuchtet ganz, damit man sie auch im Dunkeln liegen sieht. */
const lebenslicht = lit(() => {
  const p = new Bildwerk();
  p.orb([0, 1.8, 0], [7, 1.8, 6], MESSING, metall(41), { group: 1 });
  p.orb([0, 4, 0], [9.4, 1.5, 8], MESSING, metall(42), { group: 2 });
  p.orb([0, 5.4, 0], [6.8, 1.2, 5.6], WACHS, (s) => void (s.l = s.l * 0.7 + 0.2), { group: 3 });
  p.path(Array.from({ length: 11 }, (_, i): V3 => [7.8 + Math.sin((i / 10) * Math.PI) * 2.8, 4.4 + (i / 10) * 4.6 - Math.sin((i / 10) * Math.PI) * 1.4, 1]), [0.9, 0.8], MESSING, metall(43), { group: 4, step: 1 });
  return { p, dochte: [kerze(p, [0, 5, 0], 14, 4.4, 5, { flame: 14 })] };
}, 24, 40, FLAME, {
  tilt: 8,
  ay: 37,
  after: (q) => {
    // Alpha 128 = leuchtet; die Kontur bleibt dunkel, und Wachs und Messing leuchten gedämpft, sonst gingen sie im Schein der Flamme unter
    for (let i = 0; i < q.d.length; i += 4) {
      if (q.d[i + 3] !== 255 || q.d[i] + q.d[i + 1] + q.d[i + 2] <= 60) continue;
      q.d[i + 3] = 128;
      for (const [k, v] of [0.62, 0.5, 0.42].entries()) q.d[i + k] = Math.round(q.d[i + k] * v);
    }
  },
});

const reihe = (name: string, n: number, make: (f: number) => Pix): Deko => Object.fromEntries(Array.from({ length: n }, (_, f) => [name + f, () => make(f)]));

export const kerzenDeko: Deko = {
  ...reihe('kh_kerzen', 3, opferkerzen),
  ...reihe('kh_leuchter', 3, leuchter),
  ...reihe('kh_luester', 3, luester),
  ...reihe('kr_lichter', 4, totenlichter),
  ...reihe('klkerzen', 2, wachsstock),
  ...reihe('candle', 2, lebenslicht),
};
