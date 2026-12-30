// Feine Kacheln der Hölle: die Gesichter im Fels, die gehörnte Fratze in den Hallen, das eiserne Tor.
import { Pix, hex, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { Bildwerk, cloud, crack, zig, type Skin, type V3 } from '../../deko/werkzeug';
import { BONE, HEAT } from '../common';
import { HELLR, SCORCH } from '../hoelle';
import { T } from '../ids';
import { HALLE, hallenmauer } from './hoelle-bau';
import { kraterfels, kraterlicht } from './hoelle-fels';
import { FEIN, davor, ort, rund, vorn, type Fein } from './werk';

const VOID: Col = hex('#060303');
const DARK: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
const pair = [1, -1] as const;
const at = ort(FEIN);
/** Geschmiedetes Eisen des Tors, dunkel nach hell, und wo der Rost sitzt */
export const EISEN = ramp('#08080b', '#14131a', '#23222d', '#373644', '#525166', '#7b7a94', '#a9a9c0');
export const ROST = ramp('#0d0807', '#1f110c', '#371d13', '#54301d', '#774a2c', '#9a6a42');

// ---------------------------------------------------------------- Fels

/** Fels, aus dem die Verdammten schreien: Der Stein spannt sich über ihre Gesichter; in manchen Augenhöhlen glimmt es noch. */
function gesichter(seed: number): Pix {
  const o = kraterlicht(kraterfels(seed));
  const sm = (t: number): number => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
  for (const [cx, cy, tilt, s, lit, side] of [
    [15, 16, -0.2, 1.04, 0, 0.25],
    [47, 23, 0.16, 1.1, 0, -0.2],
    [28, 47, -0.06, 1.16, 1, 0.1],
  ]) {
    // u, v = Ort im Gesicht (halbe Breite 9, halbe Höhe 12)
    const local = (x: number, y: number): [number, number] => {
      const dx = (x - cx) / s,
        dy = (y - cy) / s;
      return [dx * Math.cos(tilt) + dy * Math.sin(tilt), dy * Math.cos(tilt) - dx * Math.sin(tilt)];
    };
    const eye = (u: number, v: number, q: number): number => Math.hypot((u - q * 3.7 - side) / 2.5, (v + 1.6 - q * side) / 2.7);
    const mouth = (u: number, v: number): number => Math.hypot((u - side * 2) / (3.5 - (v - 7) * 0.12), (v - 7.4) / 4);
    const nose = (u: number, v: number): number => Math.hypot((Math.abs(u - side) - 1) / 0.7, (v - 1.8) / 0.8);
    const h = (x: number, y: number): number => {
      const [u, v] = local(x, y);
      const r = Math.hypot(u / (v > 2 ? 9 - (v - 2) * 0.24 : 9), v / 12.4);
      let z = 7 * Math.sqrt(Math.max(0, 1 - r * r));
      // Stirn und Brauen: vor Qual hochgezogen; Jochbeine, Nasenrücken, Lippen
      for (const q of pair) {
        z += 1.7 * sm(1 - Math.abs(v + 5.2 - Math.abs(u) * 0.42) / 1.5) * sm((7 - Math.abs(u)) / 2);
        z += 1.5 * sm(1 - Math.hypot((u - q * 5.4) / 2.8, (v - 2.2) / 1.8));
        z -= 5 * sm(1.3 - eye(u, v, q));
      }
      z += 2 * sm(1 - Math.abs(u - side) / 1.5) * sm((v + 4) / 2) * sm((2.4 - v) / 1.2);
      const m = mouth(u, v);
      z += 1.4 * sm(1 - Math.abs(m - 1.24) / 0.3) - 6 * sm(1.2 - m);
      // Haut wie nasses Tuch: Falten ziehen vom Mund zu den Wangen
      const a = Math.atan2(v - 6, Math.abs(u) + 0.01);
      if (m > 1.4) z += 0.36 * Math.sin(a * 13 + 2 * cloud(u / 3, v / 3, 0, seed));
      return z + 0.7 * cloud(x / 2.4, y / 2.4, 0, seed + 5);
    };
    for (let y = Math.max(0, cy - 17); y < Math.min(FEIN, cy + 18); y++) for (let x = Math.max(0, cx - 14); x < Math.min(FEIN, cx + 15); x++) {
      const [u, v] = local(x + 0.5, y + 0.5);
      const r = Math.hypot(u / (v > 2 ? 9 - (v - 2) * 0.24 : 9), v / 12.4) + 0.12 * (cloud(x / 3, y / 3, 0, seed + 9) - 0.5);
      if (r > 1.2) continue;
      const i = (y * FEIN + x) * 4;
      // um das Gesicht herum fällt der Fels zurück: rechts unten liegt sein Schatten
      if (r > 1) {
        const k = u + v > 2 ? 0.5 : 0.74;
        for (let c = 0; c < 3; c++) o.d[i + c] = Math.round(o.d[i + c] * k);
        continue;
      }
      const X = x + 0.5,
        Y = y + 0.5;
      const gx = h(X + 1, Y) - h(X - 1, Y),
        gy = h(X, Y + 1) - h(X, Y - 1);
      let q = 2.5 + clamp(gx * 0.5 + gy * 0.8, -2.2, 2.2) + (h(X, Y) - 5) * 0.16;
      const c = crack([x * 2 + cx * 9, y * 2, 0], seed + 3, 22, 1.7, 0.02);
      if (c > 0) q -= 1.3;
      let col: Col = HELLR[clamp(Math.round(q), 0, 5)];
      const e = Math.min(eye(u, v, 1), eye(u, v, -1));
      if (e < 0.9) col = lit && e < 0.26 ? HEAT[3] : lit && e < 0.5 ? HEAT[1] : VOID;
      else if (nose(u, v) < 1) col = VOID;
      const m = mouth(u, v);
      if (m < 1) {
        col = VOID;
        // Zähne oben und unten, manche fehlen; hinten im Schlund ein Rest Glut
        const k = Math.floor((u + 9) / 1.25);
        if (v < 5.1 + (k % 3) * 0.35 && k % 5 !== 2) col = HELLR[(u + 9) % 1.25 < 0.36 ? 1 : 5];
        else if (v > 9.9 && k % 4 !== 1) col = HELLR[(u + 9) % 1.25 < 0.36 ? 1 : 4];
        else if (lit && v > 7 && m < 0.5) col = HEAT[0];
      }
      o.set(x, y, col);
    }
  }
  return o;
}

// ---------------------------------------------------------------- Die gehörnte Fratze

/** Relief: eine gehörnte Fratze, in deren Augen und Maul es glüht. */
function fratze(): Pix {
  const o = hallenmauer(9112).bild({ base: HALLE });
  for (let y = 8; y < 56; y++) for (let x = 10; x < 54; x++) {
    const e = Math.min(x - 10, y - 8, 53 - x, 55 - y);
    const lit = e === 53 - x || e === 55 - y;
    const n = cloud(x / 5, y / 5, 0, 911);
    o.set(x, y, SCORCH[e === 0 ? (lit ? 4 : 0) : e === 1 ? (lit ? 2 : 0) : n > 0.6 ? 1 : 0]);
  }
  const p = new Bildwerk();
  const R = SCORCH;
  const S: Skin = (t, w) => {
    const n = cloud(w[0] / 5, w[1] / 5, w[2] / 5, 21);
    t.l = 0.1 + t.l * 0.98 + (n > 0.66 ? 0.08 : n < 0.32 ? -0.1 : 0);
    const c = crack(w, 23, 15, 1.2);
    if (c > 0) return c > 1 ? VOID : R[1];
    if (c < 0) t.l += 0.1;
  };
  const f = { group: 1 };
  // Hörner: geringelt, erst zur Seite, dann steil hinauf
  for (const s of pair) p.path([at(32 + s * 9, 23, 3), at(32 + s * 15, 22.6, 5), at(32 + s * 18.6, 18, 5), at(32 + s * 18.8, 10.6, 3)], (t) => 3.9 * (1 - t) ** 0.75 + 0.5, R, (t, w) => {
    const a = Math.hypot(w[0] - 32 - s * 9, FEIN - w[1] - 24);
    const u = (a / 2.7) % 1;
    t.l += u < 0.3 ? -0.26 : u < 0.6 ? 0.2 : 0.04;
  }, { group: 10 + s, step: 5 });
  // Schädel, Schnauze, Kinn mit Bart
  p.orb(at(32, 29), [12.4, 11.6, 8], R, S, f);
  p.orb(at(32, 38, 2), [8.8, 9, 8], R, S, f);
  for (const s of pair) {
    // Ohren: spitz, nach unten gestellt
    p.path([at(32 + s * 11, 30, 0), at(32 + s * 16, 31.6, 2), at(32 + s * 19.6, 35.4, 1)], [2.8, 0.5], R, S, { group: 14 + s, step: 4 });
    p.path([at(32 + s * 12, 28.6, 3), at(32 + s * 10, 34.4, 7), at(32 + s * 5.6, 37, 9.4)], [2.3, 1.9], R, (t, w, up) => ((t.l += 0.06), S(t, w, up)), { group: 1, step: 4 });
    p.orb(at(32 + s * 5.9, 29.2, 7.4), [4.6, 3, 3.4], DARK, black, { group: 2, });
    // das Auge steht schräg
    p.path([at(32 + s * 3.4, 30.8, 10.6), at(32 + s * 6, 29.4, 10.8), at(32 + s * 9, 27.8, 8.6)], (t) => 1.35 * Math.sin(Math.PI * (0.16 + 0.72 * t)), [HEAT[1], HEAT[3], HEAT[5]], (t) => HEAT[t.f > 0.8 ? 5 : t.f > 0.5 ? 4 : 2], { group: 3, step: 4 });
    p.path([at(32 + s * 1, 28.6, 11.4), at(32 + s * 5.4, 25, 11.4), at(32 + s * 12.4, 22.6, 5)], [2.5, 2], R, (t, w, up) => ((t.l += 0.1), S(t, w, up)), { group: 1, step: 4 });
    // die Lefze ist hochgezogen
    p.path([at(32 + s * 2.4, 36.4, 12), at(32 + s * 7.4, 37.4, 10.4), at(32 + s * 9.8, 42, 7.4)], [1.5, 1.2], R, S, { group: 5, step: 4 });
  }
  // Nasenrücken in Runzeln, breite Nüstern
  p.path([at(32, 26, 10.4), at(32, 31, 13), at(32, 34.6, 14)], [2, 2.7], R, (t, w, up) => ((t.l += zig((FEIN - w[1]) * 0.86) > 0.3 ? -0.18 : 0.08), S(t, w, up)), { group: 6, step: 4 });
  for (const s of pair) {
    p.orb(at(32 + s * 2.7, 35, 12.4), [2.1, 1.7, 2], R, S, { group: 6 });
    p.orb(at(32 + s * 2, 35.8, 14.4), [1.1, 0.8, 1], DARK, black, { group: 7 });
  }
  // Maul: ein breiter Schlitz, dahinter Glut; vier Hauer, dazwischen kleine Zähne
  p.orb(at(32, 42, 8), [8, 3.9, 3], DARK, (_t, w) => {
    const y = FEIN - w[1],
      x = Math.abs(w[0] - 32);
    const k = 1 - x / 9 - Math.abs(y - 43) / 5 + 0.3 * (cloud(w[0] / 2, w[1] / 2, 0, 5) - 0.5);
    return k > 0.62 ? HEAT[3] : k > 0.4 ? HEAT[2] : k > 0.16 ? HEAT[1] : k > 0 ? HEAT[0] : VOID;
  }, { group: 8 });
  p.path([at(23.4, 43, 6.6), at(27, 46.6, 9), at(32, 47.6, 10.6), at(37, 46.6, 9), at(40.6, 43, 6.6)], [1.5, 1.5], R, S, { group: 9, step: 3 });
  const Z = ramp('#5a4432', '#8d7050', '#bfa47a', '#e6d3a6');
  const zahn = (x: number, y: number, L: number, r: number, z: number, g: number): void => void p.path([at(x, y, z), at(x + (32 - x) * 0.03, y + L * 0.5, z + 0.7), at(x + (32 - x) * 0.08, y + L, z)], [r, 0.3], Z, (t) => void (t.l += 0.14), { group: g, step: 3 });
  for (const s of pair) {
    zahn(32 + s * 5.6, 38.8, 6, 1.25, 11, 20 + s);
    zahn(32 + s * 1.5, 38.6, 2.8, 0.9, 12.6, 24 + s);
    zahn(32 + s * 3.5, 38.6, 2.4, 0.8, 12, 28 + s);
    zahn(32 + s * 4, 46.4, -3.6, 1, 11, 32 + s);
    zahn(32 + s * 1.3, 47, -2, 0.8, 11.6, 36 + s);
  }
  // Kinnbart aus drei Zotteln
  for (const s of [-1, 1, 0]) p.path([at(32 + s * 3, 47.6, 9), at(32 + s * 3.4, 50.4, 9), at(32 + s * 1.8, s ? 52.6 : 54.4, 7)], [1.9, 0.5], R, S, { group: 40 + s, step: 3 });
  davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 3, dy: 3, k: 0.55 });
  return o;
}

// ---------------------------------------------------------------- Das Höllentor

/** Eiserne Bohlen, je acht Punkte der groben Kachel breit: gehämmert, verkratzt, in den Fugen rostig */
function bohlen(seed: number): Pix {
  const p = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const u = x % 16,
      k = Math.floor(x / 16);
    let q = u < 2 ? 0 : u === 2 ? 3.4 : u === 3 ? 2.8 : u > 14 ? 1 : 2.2;
    // Hammerschläge: flache Dellen, oben dunkel, unten hell
    if (u > 1) {
      const d = cloud(x / 4.4 + k * 9, y / 3.6, 0, seed) - cloud(x / 4.4 + k * 9, (y + 1.4) / 3.6, 0, seed);
      q += clamp(d * 3.4, -0.8, 0.8);
      if (cloud(x / 1.3 + k * 5, y / 21, 0, seed + 1) > 0.83) q += 0.9;
    }
    const rust = cloud(x / 5, y / 9, 0, seed + 2) + (u < 4 || u > 13 ? 0.16 : 0) > 0.78;
    p.set(x, y, (rust ? ROST : EISEN)[clamp(Math.round(q), 0, 5)]);
  }
  return p;
}

/** Ein Band quer über die Bohlen, y = seine Oberkante, mit runden Nieten; darunter liegt sein Schatten */
function band(p: Pix, y0: number, seed: number): void {
  for (let x = 0; x < FEIN; x++) {
    for (let k = 0; k < 6; k++) {
      const n = rund(x, 4, (y0 + k) / 2, seed);
      const rust = rund(x, 8, y0 + k / 5, seed + 1) > 0.72;
      p.set(x, y0 + k, k > 4 ? EISEN[0] : (rust ? ROST : EISEN)[clamp(Math.round([5, 4, 3, 2.4, 1][k] + (n > 0.68 ? 0.8 : n < 0.3 ? -0.8 : 0)), 0, 5)]);
    }
    const i = ((y0 + 6) * FEIN + x) * 4;
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * 0.55);
  }
  for (let x = 7; x < FEIN; x += 16) {
    p.rect(x - 1, y0, 4, 5, EISEN[1]);
    p.rect(x - 1, y0 + 1, 3, 3, EISEN[4]);
    p.rect(x, y0, 2, 4, EISEN[4]);
    p.set(x, y0 + 1, EISEN[6]);
    p.set(x - 1, y0 + 1, EISEN[5]);
    p.set(x, y0, EISEN[5]);
    p.set(x + 1, y0 + 3, EISEN[2]);
  }
}

const schmiede =
  (seed: number): Skin =>
  (t, w) => {
    t.l = 0.06 + t.l * 0.98;
    if (cloud(w[0] / 5, w[1] / 6, w[2] / 5, seed) > 0.68) t.ramp = ROST;
    const n = cloud(w[0] / 2.6, w[1] / 2.6, w[2] / 2.6, seed + 1);
    t.l += n > 0.7 ? 0.1 : n < 0.28 ? -0.1 : 0;
  };

/** Gehörnter Schädel aus Eisen: (cx, cy) die Mitte zwischen den Augen, s = Punkte je Einheit; seine Hörner sind so weit wie der große oder eng */
function eisenschaedel(p: Bildwerk, cx: number, cy: number, s: number, big: boolean): void {
  const S = schmiede(big ? 61 : 71),
    E = EISEN.slice(0, 6);
  const q = (x: number, y: number, z = 0): V3 => at(cx + x * s, cy + y * s, z * s);
  const g = big ? 100 : 200;
  const r = (...v: number[]): V3 => [v[0] * s, v[1] * s, v[2] * s];
  p.orb(q(0, -1.6), r(10, 8.4, 6), E, S, { group: g });
  p.orb(q(0, 6, 1), r(6.8, 6.4, 5.4), E, S, { group: g });
  for (const k of pair) {
    p.path(big ? [q(k * 7, -5, 2), q(k * 12, -5.4, 3.4), q(k * 15.4, -9, 3), q(k * 15.8, -14.6, 1)] : [q(k * 6, -5, 2), q(k * 10, -7, 3), q(k * 11.4, -12.4, 2)], (t) => (big ? 3 : 2.7) * s * (1 - t) ** 0.8 + 0.4, E, (t, w, up) => {
      const u = (Math.hypot(w[0] - cx, FEIN - w[1] - cy) / (2.3 * s)) % 1;
      t.l += u < 0.3 ? -0.2 : u < 0.6 ? 0.16 : 0;
      return S(t, w, up);
    }, { group: g + 10 + k, step: 4 });
    p.path([q(k * 9.4, -1, 2), q(k * 8.6, 3.4, 4.4), q(k * 4.6, 5, 6)], [1.8 * s, 1.5 * s], E, S, { group: g, step: 3 });
    p.orb(q(k * 4.5, 0.4, 5), r(3.5, 2.7, 2.8), DARK, black, { group: g + 2 });
    p.path([q(k * 2.4, 1.6, 7.4), q(k * 4.6, 0.8, 7.6), q(k * 6.8, -0.4, 6)], (t) => (big ? 1.1 : 1.2) * s * Math.sin(Math.PI * (0.2 + 0.7 * t)), [HEAT[1], HEAT[3], HEAT[5]], (t) => HEAT[t.f > 0.76 ? 5 : t.f > 0.46 ? 3 : 1], { group: g + 3, step: 3 });
    p.path([q(k * 0.8, -0.8, 8), q(k * 4.6, -3, 8), q(k * 9.4, -3.4, 4)], [1.8 * s, 1.4 * s], E, (t, w, up) => ((t.l += 0.12), S(t, w, up)), { group: g, step: 3 });
    p.orb(q(k * 1.1, 4.8, 7), r(0.9, 1.6, 1.4), DARK, black, { group: g + 2 });
  }
  // Zähne: zwei Reihen, aufeinandergebissen
  p.orb(q(0, 9.4, 3.4), r(5.4, 2.8, 3), DARK, black, { group: g + 4 });
  const n = big ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * (9.4 / n);
    for (const k of [0, 1]) if (big || k === 0) p.slab(q(u, 8.2 + k * 2.5 - Math.abs(u) * 0.08 * (k ? 1 : 0), 6.4 - u * u * 0.06), r((4.2 / n), k ? 1 : 1.2, 0.5), EISEN, (t) => EISEN[t.x > 0.3 * s ? 3 : k ? 4 : 5], { group: g + 20 + i + k * 10 });
  }
}

/** Das Höllentor: eiserne Torflügel mit Bändern und Nieten. teil: 0 = unten, wo Licht unter ihm hervordringt, 1 = der große Schädel darüber, 2 = der Sturz mit den Fangzähnen */
function tor(teil: number): Pix {
  const o = bohlen(962 + teil);
  if (teil === 2) {
    const r = hallenmauer(9632).bild({ base: HALLE });
    for (let y = 0; y < 28; y++) o.d.set(r.d.subarray(y * FEIN * 4, (y + 1) * FEIN * 4), y * FEIN * 4);
    for (let x = 0; x < FEIN; x++) {
      for (let y = 36; y < 41; y++) o.set(x, y, EISEN[0]);
    }
    const p = new Bildwerk();
    const Z = BONE;
    for (let k = -1; k < 5; k++) {
      const h = (n: number): number => cloud((((k + 4) % 4) + 1) * 3.7, n, 0, 77);
      const x = k * 16 + 7.4,
        L = 17 + h(1) * 5;
      p.path([at(x, 34, 1), at(x + h(2) - 0.5, 34 + L * 0.5, 3), at(x + (h(3) - 0.5) * 3, 34 + L, 1)], (t) => 4.3 * (1 - t ** 1.5) + 0.3, Z, (t, w) => {
        const y = FEIN - w[1];
        t.l = 0.1 + t.l * 0.94 + (y > 34 + L * 0.7 ? 0.12 : 0) - Math.max(0, 0.34 - (y - 36) * 0.06);
        if (zig(w[0] * 0.62 + k) > 0.84) t.l -= 0.14;
        if (cloud(w[0] / 3, y / 2, 0, 78 + ((k + 4) % 4)) > 0.7) t.l -= 0.12;
      }, { group: 10 + k, step: 5 });
      // die kleinen dazwischen
      p.path([at(x + 8, 34, -1), at(x + 8, 43 + h(4) * 2, 0)], [2.2, 0.4], Z, (t) => void (t.l = t.l * 0.7 - 0.02), { group: 20 + k, step: 3 });
    }
    davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 3, k: 0.5 });
    // vor ihren Wurzeln ein Spalt, in dem es glüht, darunter der eiserne Balken
    for (let x = 0; x < FEIN; x++) {
      const n = rund(x, 4, 0, 31);
      p4(o, x, 28, [SCORCH[0], HEAT[n > 0.6 ? 3 : 1], HEAT[n > 0.7 ? 4 : n > 0.4 ? 2 : 1], SCORCH[0], EISEN[5], EISEN[4], EISEN[n > 0.6 ? 4 : 3], EISEN[1]]);
    }
    return o;
  }
  for (const y of [8, 30, 50]) band(o, y, 81 + teil * 7 + y);
  const p = new Bildwerk();
  if (teil === 1) eisenschaedel(p, 32, 28, 1.24, true);
  else eisenschaedel(p, 32, 22, 0.92, false);
  davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 4, k: 0.45 });
  if (teil === 0) {
    // unter dem Tor dringt es hervor: Glut in Zungen, die an der Kante lecken
    for (let x = 0; x < FEIN; x++) {
      const n = rund(x, 3, 0, 41),
        lick = 57 - 3 * Math.max(0, n - 0.45) * 2;
      for (let y = 54; y < FEIN; y++) {
        const t = (y - lick) / (FEIN - lick);
        o.set(x, y, y < lick ? EISEN[0] : HEAT[clamp(Math.floor(t * 5.4 + (n - 0.5) * 1.6), 0, 6)]);
      }
    }
  }
  return o;
}
/** Punkte untereinander */
function p4(p: Pix, x: number, y: number, c: Col[]): void {
  c.forEach((v, k) => p.set(x, y + k, v));
}

export const hoelleFein: Fein = {
  [T.HELL_FACES]: () => gesichter(907),
  [T.HELL_RELIEF]: fratze,
  [T.HELL_GATE]: () => tor(0),
  [T.HELL_GATE2]: () => tor(1),
  [T.HELL_GATE_TOP]: () => tor(2),
};
