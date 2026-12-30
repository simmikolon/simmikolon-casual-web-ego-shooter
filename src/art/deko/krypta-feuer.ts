// Die Feuerstellen der Glutkrypta in voller Feinheit: das steinerne Becken an der Freitreppe, die Schalen auf drei Beinen (auch mit kaltem
// Feuer), die Ampeln an ihren Ketten und die Flamme in den Händen der Könige. Der Körper wird einmal gezeichnet, dann brennt es je Bild darin:
// das Feuer steht in der Öffnung, also vor dem hinteren und hinter dem vorderen Rand.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { BRASS, KING, KING_WARM } from '../tiles/koenige';
import { funken, lohe, type Zunge } from './feuer';
import { chain } from './hoelle';
import { Gebein } from './gebein';
import { add, Bildwerk, cloud, crack, ID, iron, plate, rot, stone, TAU, zig, type Deko, type Skin, type V3 } from './werkzeug';

const OUT = hex('#0a0507');
const IRON = ramp('#0c090b', '#1b1518', '#2f262a', '#483b3e', '#67565a', '#94807f');
const RUST = ramp('#120908', '#2a1410', '#4a2216', '#70361e', '#985030');
const KOHLE = ramp('#0b0607', '#1a0f10', '#2e1c1b');
/** Glut der Krypta: vom Rand bis zum Kern */
export const FLAMME = ['#8c1e08', '#d9480f', '#ff8a1e', '#ffc84a', '#fff0b4'].map((c) => emi(c));
/** kaltes Feuer */
export const EIS = ['#0a3a4c', '#0f6480', '#1f9ec0', '#6fe8ff', '#d8fbff'].map((c) => emi(c));
/** Bilder je Feuer; die Bausteine in feuer.ts rechnen mit dreien */
const BILDER = 4;
const takt = (f: number): number => (f * 3) / BILDER;
const pair = [1, -1] as const;

/** Körper, in dem es brennt: `make` baut ihn einmal, `after` malt je Bild das Feuer dazwischen; `vorn` = ab dieser Zeile liegt der Körper wieder davor */
function brennt(name: string, w: number, h: number, make: () => Bildwerk, o: { tilt: number; ay: number; ax?: number }, after: (p: Pix, f: number) => void, vorn: (x: number, y: number) => boolean): Deko {
  let body: Pix | null = null;
  const bild = (f: number): Pix => {
    body ??= plate(make(), w, h, o);
    const p = new Pix(w, h);
    p.blit(body, 0, 0);
    after(p, takt(f));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (body.has(x, y) && vorn(x, y)) {
      const i = (y * w + x) * 4;
      p.d.set(body.d.subarray(i, i + 4), i);
    }
    return p;
  };
  return Object.fromEntries(Array.from({ length: BILDER }, (_, f) => [name + f, () => bild(f)]));
}

/** Vorderer Rand einer runden Öffnung: unterhalb dieser Ellipse liegt der Körper vor dem Feuer */
const rand = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number): boolean => {
  const u = (x + 0.5 - cx) / rx;
  return Math.abs(u) >= 1 ? y >= cy : y + 0.5 > cy + ry * Math.sqrt(1 - u * u);
};

/** Glühende Kohlen in einer Öffnung: schwarze Brocken, dazwischen die Glut; F = Farben des Feuers */
const kohlen = (F: Col[], seed: number, much = 0): Skin => (t, w) => {
  const n = Math.abs(cloud(w[0] / 5, w[1] / 4, w[2] / 5, seed) - 0.5);
  if (n < 0.07 + much) return F[n < 0.02 + much * 0.4 ? 3 : n < 0.045 + much * 0.7 ? 2 : 1];
  t.l += (cloud(w[0] / 2, w[1] / 2, w[2] / 2, seed + 1) - 0.5) * 0.5;
};

/** Ring um die y-Achse in Höhe y */
const ring = (y: number, r: number, n = 28): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [Math.sin((i / n) * TAU) * r, y, Math.cos((i / n) * TAU) * r]);

// ---------------------------------------------------------------- das Becken an der Freitreppe

/** Großes Feuerbecken: ein steinerner Kessel auf gestuftem Fuß, rings herum Totenköpfe unter dem Wulst; aus seinen Rissen glimmt es */
const becken = ((): Deko => {
  const W = 168,
    H = 164,
    /** Höhe des Rands, sein Halbmesser */
    Y = 62,
    R = 72,
    tilt = 7,
    ay = H - 5;
  const alt = stone(61, { cracks: 0 });
  const S: Skin = (t, w, up) => {
    // von innen durchgebrannt: in den tiefen Rissen steht die Glut
    const c = w[1] > 54 ? 0 : crack(w, 63, 21, 1.5);
    if (c > 1) return cloud(w[0] / 8, w[1] / 8, w[2] / 8, 64) > 0.44 ? FLAMME[cloud(w[0] / 4, w[1] / 4, w[2] / 4, 66) > 0.5 ? 1 : 0] : KING[0];
    if (c > 0) return KING[0];
    if (c < 0) t.l += 0.12;
    // Ruß läuft vom Rand herab
    if (cloud(w[0] / 2.4, w[1] / 22, w[2] / 2.4, 65) > 0.6 + (Y - w[1]) * 0.008) t.l -= 0.2;
    alt(t, w, up);
    // von unten strahlt ihn der Glutsee an
    if (up < -0.35) {
      t.ramp = KING_WARM;
      t.l = 0.12 + (t.l - 0.2) * 0.8 + (-up - 0.35) * 0.34 + (cloud(w[0] / 5, w[1] / 3, w[2] / 5, 62) - 0.5) * 0.34;
    }
  };
  const make = (): Bildwerk => {
    const p = new Bildwerk();
    // ---- Fuß: zwei Stufen und ein Hals mit Wulst
    const fuss: [number, number][] = [[0, 37], [5, 37], [5.6, 33], [9, 31], [13, 25], [17, 23], [20, 25], [22, 28]];
    p.lathe(ID, [0, 0, 0], [0, 0, 0], fuss, KING, { group: 1, tex: (t) => {
      if (Math.abs(t.y - 5.4) < 0.8 || Math.abs(t.y - 13) < 0.7) t.l -= 0.3;
      return S(t, [t.x, t.y, t.z], t.ny) as Col | undefined;
    } });
    // ---- Kessel: Rippen laufen vom Fuß zum Wulst
    p.lathe(ID, [0, 0, 0], [0, 0, 0], [[18, 20], [21, 34], [26, 47], [33, 57.6], [41, 64.4], [50, 68.6], [55, 70]], KING, { group: 2, tex: (t) => {
      if (t.t < 0) return KOHLE[1];
      const a = (Math.atan2(t.x, t.z) / TAU) * 26 + 40;
      if (t.y < 34) t.l += 0.24 + (zig(a * 2) > 0.5 ? -0.3 : zig(a * 2) < -0.4 ? 0.14 : 0);
      else if (t.y < 36) t.l -= 0.3;
      return S(t, [t.x, t.y, t.z], t.ny) as Col | undefined;
    } });
    // der Rand: ein dicker, bestoßener Wulst zwischen zwei Rillen
    for (const [y, r, q] of [[54.6, 70, 2], [59.6, R, 4.6]]) p.path(ring(y, r), [q, q], KING, (t, w, up) => {
      if (q > 3 && cloud(w[0] / 4, w[1] / 3, w[2] / 4, 67) > 0.72) t.l -= 0.3;
      else if (up > 0.4) t.l += 0.14;
      return S(t, w, up * 0.4);
    }, { group: 3 + q, step: 1 });
    // ---- die Köpfe: jeder schaut geradeaus nach außen, der Kiefer steht offen, in den Höhlen glimmt es
    const G = new Gebein(p, KING, 1, 68, { dirt: 0.7, much: 0.5 });
    for (let k = -3; k <= 3; k++) {
      const a = (k / 7) * Math.PI * 1.06;
      const c: V3 = [Math.sin(a) * 66, 41.4 - Math.abs(k & 1), Math.cos(a) * 66];
      G.schaedel(rot((a * 180) / Math.PI, 10, k * 2.2), c, 1.5, { jaw: 0.5 + 0.3 * (k & 1), gaps: [(k + 9) % 7, (k + 5) % 7], glow: [FLAMME[0], FLAMME[2]] });
    }
    // Kohlen
    p.orb([0, Y - 8, 0], [68, 10, 68], KOHLE, kohlen(FLAMME, 69, 0.05), { group: 9 });
    return p;
  };
  const cy = ay - Y * Math.cos((tilt * Math.PI) / 180);
  const Z: Zunge[] = [
    { x: 84, w: 62, h: 92, seed: 1, sway: 0.4 },
    { x: 60, w: 48, h: 70, seed: 2, sway: -0.5 },
    { x: 109, w: 50, h: 74, seed: 3, sway: 0.4 },
    { x: 38, w: 40, h: 46, seed: 4, sway: 0.3 },
    { x: 130, w: 40, h: 48, seed: 5, sway: -0.4 },
    { x: 24, w: 24, h: 24, seed: 6 },
    { x: 145, w: 24, h: 26, seed: 7 },
  ];
  return brennt('kr_becken', W, H, make, { tilt, ay }, (p, f) => {
    lohe(p, Math.round(cy + 3), Z, f, FLAMME);
    funken(p, 13, 70, f, 34, 134, 2, 80, FLAMME);
  }, rand(84, cy - 1, R - 5, (R - 5) * Math.sin((tilt * Math.PI) / 180) - 2));
})();

// ---------------------------------------------------------------- Schalen auf drei Beinen

/** Feuerschale auf drei Beinen mit Klauen, die Wand durchbrochen: in den Schlitzen steht das Feuer. F = seine Farben */
function schale(name: string, F: Col[], seed: number): Deko {
  const W = 80,
    H = 124,
    Y = 73,
    R = 31,
    tilt = 9,
    ay = H - 5,
    /** Richtung des ersten Beins: zwei stehen vorn, eines hinten */
    BEIN = Math.PI + 0.12;
  const fe = iron(seed, RUST, 0.34);
  const make = (): Bildwerk => {
    const p = new Bildwerk();
    // ---- Beine: oben ein Tierkopf am Kessel, dann schwingen sie nach außen und enden in einer Klaue
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + BEIN,
        u: V3 = [Math.sin(a), 0, Math.cos(a)];
      const q = (r: number, y: number): V3 => [u[0] * r, y, u[2] * r];
      p.path([q(25, 62), q(23, 48), q(18, 34), q(20, 18), q(29, 4)], (t) => 3.4 - 1.5 * Math.sin(Math.PI * Math.min(1, t * 1.1)), IRON, (t, w, up) => ((t.l += Math.abs(t.nx) < 0.24 ? 0.12 : 0), fe(t, w, up)), { group: 10 + k, step: 5 });
      // Kniestück
      p.orb(q(18.4, 32), [3.6, 3, 3.6], IRON, fe, { group: 14 + k });
      // drei Zehen mit Krallen
      for (const s of [-1, 0, 1]) {
        const b = a + s * 0.6,
          v: V3 = [Math.sin(b) * 6.4, -1.6, Math.cos(b) * 6.4];
        p.path([q(28, 4.4), add(q(28, 4), [v[0] * 0.6, 0.6, v[2] * 0.6]), add(q(28, 3), v)], [2, 0.8], IRON, (t, w, up) => ((t.l += 0.08), fe(t, w, up)), { group: 18 + k, step: 3 });
      }
    }
    // Ring, der sie zusammenhält, daran ein Stern aus Streben
    p.path(ring(29.6, 18.4), [1.7, 1.7], IRON, fe, { group: 22, step: 1 });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + BEIN;
      p.bar([0, 30, 0], [Math.sin(a) * 18, 29.6, Math.cos(a) * 18], 1.3, 1.3, IRON, fe, { group: 23 });
    }
    p.orb([0, 28.6, 0], [3, 4, 3], BRASS, undefined, { group: 24 });
    // ---- Kessel: Schlitze in Flammenform, dahinter brennt es
    p.lathe(ID, [0, 0, 0], [0, 0, 0], [[49, 3], [50.4, 10], [53, 17.4], [57, 23.4], [62, 27.6], [67, 29.8], [71, 30.6]], IRON, { group: 30, tex: (t) => {
      if (t.t < 0) return KOHLE[1];
      const a = ((Math.atan2(t.x, t.z) / TAU) * 13 + 40) % 1,
        y = (t.y - 58) / 9.6;
      if (y > 0 && y < 1) {
        const half = 0.25 * Math.sin(Math.PI * Math.min(1, 0.16 + y * 0.84)) ** 0.8 * (1 - y * 0.35),
          d = Math.abs(a - 0.5 - 0.07 * Math.sin(y * 5));
        if (d < half) return F[d < half * 0.5 && y < 0.6 ? 3 : y < 0.75 ? 2 : 1];
        if (d < half + 0.09) t.l -= 0.26;
      }
      t.l = 0.2 + t.l * 0.9;
      if (Math.abs(t.y - 56.4) < 0.7) t.l -= 0.26;
      else if (Math.abs(t.y - 55.2) < 0.6) t.l += 0.18;
      return fe(t, [t.x, t.y, t.z], t.ny) as Col | undefined;
    } });
    p.orb([0, 48, 0], [4.4, 3.4, 4.4], BRASS, undefined, { group: 31 });
    // Rand aus Messing, gehämmert und an einer Stelle eingerissen
    p.path(ring(Y - 1.4, R + 1.2), [2.5, 2.5], BRASS, (t, w, up) => {
      const n = cloud(w[0] / 2.6, w[1] / 2, w[2] / 2.6, seed + 4);
      t.l = t.l * 0.8 + 0.06 + (up > 0.4 ? 0.16 : 0) + (n > 0.62 ? 0.12 : n < 0.36 ? -0.2 : 0);
      if (cloud(w[0] / 9, 0, w[2] / 9, seed + 5) > 0.66) t.ramp = RUST;
    }, { group: 32, step: 1 });
    // drei Köpfe mit Hörnern, wo die Beine ansetzen
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + BEIN,
        c: V3 = [Math.sin(a) * 28.6, 63, Math.cos(a) * 28.6],
        m = rot((a * 180) / Math.PI, 8, 0);
      const at = (x: number, y: number, z: number): V3 => add(c, [m[0][0] * x + m[1][0] * y + m[2][0] * z, m[0][1] * x + m[1][1] * y + m[2][1] * z, m[0][2] * x + m[1][2] * y + m[2][2] * z]);
      p.orb(c, [4.2, 5.4, 3.6], BRASS, (t) => void (t.l = t.l * 0.86), { m, group: 34 + k });
      p.path([at(0, 1.4, 3), at(0, -2.6, 5), at(0, -4.8, 4)], [1.5, 1.8], BRASS, (t) => void (t.l += 0.06), { group: 34 + k, step: 3 });
      for (const s of pair) {
        p.path([at(s * 3, 4, 1), at(s * 6.6, 5, 1), at(s * 7.6, 9, 0)], [1.5, 0.5], BRASS, undefined, { group: 38 + k, step: 3 });
        p.orb(at(s * 1.9, 0.6, 3.6), [1.1, 0.8, 0.8], [OUT, OUT], () => OUT, { m, group: 42 + k });
      }
    }
    p.orb([0, Y - 5, 0], [28, 5, 28], KOHLE, kohlen(F, seed + 6, 0.04), { group: 50 });
    return p;
  };
  const cy = ay - Y * Math.cos((tilt * Math.PI) / 180);
  const Z: Zunge[] = [
    { x: 40, w: 28, h: 49, seed: seed + 1, sway: 0.4 },
    { x: 29, w: 22, h: 36, seed: seed + 2, sway: -0.5 },
    { x: 51, w: 22, h: 38, seed: seed + 3, sway: 0.4 },
    { x: 19, w: 16, h: 21, seed: seed + 4, sway: 0.4 },
    { x: 61, w: 16, h: 22, seed: seed + 5, sway: -0.4 },
  ];
  return brennt(name, W, H, make, { tilt, ay }, (p, f) => {
    lohe(p, Math.round(cy + 2), Z, f, F);
    funken(p, 7, seed + 9, f, 18, 62, 1, 40, F);
  }, rand(40, cy - 1, R, R * Math.sin((tilt * Math.PI) / 180) - 2));
}

// ---------------------------------------------------------------- Ampeln

/** Ampel an ihrer Kette: ein Korb aus Messingspangen voll glühender Kohlen, unten ein Dorn. `len` = so lang ist die Kette */
function ampel(name: string, len: number): Deko {
  const W = 52,
    H = len + 68,
    /** Höhe des Rands über der Unterkante, sein Halbmesser */
    Y = 38,
    R = 20.4,
    tilt = -7,
    ay = H - 1;
  const fe = iron(81, RUST, 0.36);
  const make = (): Bildwerk => {
    const p = new Bildwerk();
    const top = H - 1,
      eye = 68;
    // die Kette bis zur Decke, der Ring, an dem alles hängt
    chain(p, [0, top + 6, 0], [0, eye + 3, 0], 2.3, IRON, fe);
    p.path(ring(0, 3.6, 12).map(([x, , z]): V3 => [x, eye + z, 0]), [1.2, 1.2], IRON, fe, { group: 2, step: 1 });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + Math.PI + 0.16;
      chain(p, [0, eye - 3, 0], [Math.sin(a) * (R - 1), Y + 2.4, Math.cos(a) * (R - 1)], 1.6, IRON, fe, 1.4);
    }
    // ---- Korb: acht Spangen, zwei Reifen, dahinter die Kohlen
    const prof = (y: number): number => (R - 0.6) * Math.sqrt(Math.max(0, 1 - ((Y - y) / 27) ** 2.2));
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU + 0.2;
      p.path([Y, Y - 7, Y - 14, Y - 20, Y - 25.6].map((y): V3 => [Math.sin(a) * prof(y), y, Math.cos(a) * prof(y)]), [1.5, 1.3], BRASS, (t, w) => void (t.l = t.l * 0.84 + (cloud(w[0] / 3, w[1] / 3, w[2] / 3, 83) > 0.6 ? -0.18 : 0.04)), { group: 10, step: 3 });
      // jede Spange endet oben in einer Spitze
      p.path([[Math.sin(a) * (R + 0.4), Y, Math.cos(a) * (R + 0.4)], [Math.sin(a) * (R + 2), Y + 5.4, Math.cos(a) * (R + 2)]], [1.4, 0.4], BRASS, undefined, { group: 11, step: 2 });
    }
    for (const [y, q] of [[Y, 2], [Y - 11.6, 1.2]]) p.path(ring(y, prof(y) + 0.8), [q, q], BRASS, (t, w, up) => {
      t.l = t.l * 0.84 + (up > 0.3 ? 0.16 : 0) + (q > 1.5 && zig(Math.atan2(w[0], w[2]) * 9) > 0.7 ? -0.24 : 0);
      if (cloud(w[0] / 5, w[1], w[2] / 5, 84) > 0.68) t.ramp = RUST;
    }, { group: 12, step: 1 });
    p.orb([0, Y - 7, 0], [R - 2.4, 20, R - 2.4], KOHLE, (t, w, up) => {
      // Glut zwischen den Brocken, unten am heißesten
      const n = Math.abs(cloud(w[0] / 7, w[1] / 6, w[2] / 7, 85) - 0.5),
        k = 0.17 + (up < 0 ? 0.05 : 0);
      if (n < k) return FLAMME[n < k * 0.26 ? 3 : n < k * 0.72 ? 2 : 1];
      if (n < k + 0.05) return FLAMME[0];
      t.l += 0.1;
    }, { group: 13, clip: (_x, y) => y < 6 });
    // Dorn mit Knauf
    p.orb([0, Y - 27.4, 0], [4.4, 2.6, 4.4], BRASS, undefined, { group: 14 });
    p.path([[0, Y - 28, 0], [0, Y - 32, 0], [0, Y - 37, 0]], (t) => 2.6 - 2.2 * t + 0.8 * Math.sin(t * 6), BRASS, undefined, { group: 15, step: 4 });
    return p;
  };
  const cy = ay - Y;
  const Z: Zunge[] = [
    { x: 26, w: 15, h: 27, seed: 21, sway: 0.4 },
    { x: 19, w: 12, h: 18, seed: 22, sway: -0.4 },
    { x: 33.6, w: 12, h: 19, seed: 23, sway: 0.4 },
  ];
  return brennt(name, W, H, make, { tilt, ay }, (p, f) => {
    lohe(p, cy, Z, f, FLAMME);
    funken(p, 4, 87, f, 14, 38, cy - 34, cy - 8, FLAMME);
    // die Ketten hängen davor, nur der hintere Rand des Korbs verschwindet im Feuer
  }, (_x, y) => y >= cy - 1 || y < cy - 5);
}

/** Die Flamme in den Händen eines Königs: sie steht frei, ihren Fuß verdecken seine Finger */
function flamme(f: number): Pix {
  const p = new Pix(56, 60);
  const Z: Zunge[] = [
    { x: 28, w: 24, h: 53, seed: 31, sway: 0.4 },
    { x: 18, w: 18, h: 35, seed: 32, sway: -0.5 },
    { x: 38, w: 18, h: 38, seed: 33, sway: 0.4 },
    { x: 10, w: 12, h: 16, seed: 34 },
    { x: 46, w: 12, h: 18, seed: 35 },
  ];
  lohe(p, 59, Z, takt(f), FLAMME);
  funken(p, 7, 88, takt(f), 8, 48, 1, 36, FLAMME);
  return p;
}

export const kryptaFeuer: Deko = {
  ...becken,
  ...schale('kr_schale', FLAMME, 71),
  ...schale('kr_kalt', EIS, 75),
  ...ampel('kr_ampel', 12),
  ...ampel('kr_ampelh', 104),
  ...Object.fromEntries(Array.from({ length: BILDER }, (_, f) => ['kr_flamme' + f, () => flamme(f)])),
};
