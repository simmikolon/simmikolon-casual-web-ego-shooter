// Die Knochenorgel im Chor des Beinhauses: ein Bild aus ORGEL_W × ORGEL_H Kacheln. Schienbeine sind ihre Pfeifen, in jedem Labium steht es grün.
import { Pix, hex, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { Gebein } from '../../deko/gebein';
import { Bildwerk, ID, cloud, rot, type Skin } from '../../deko/werkzeug';
import { CRYPT, GHOST, GHOST_HI, bricks } from '../common';
import { ORGEL_H, ORGEL_W, T } from '../ids';
import { GRUEN } from './beinhaus';
import { ALT, BEIN } from './gebein';
import { STEIN } from './verfeinern';
import { FEIN, davor, dunkler, grund, ort, tafelbild, vorn, type Fein } from './werk';

const HOLZ = ramp('#0a0808', '#17110f', '#271c17', '#3a2a20', '#54402e', '#75593c', '#94734e');
const EBEN = ramp('#07090a', '#12181b', '#26333a', '#4a5f69');
const PITCH = hex('#070908');
const W = ORGEL_W * FEIN,
  H = ORGEL_H * FEIN,
  C = W / 2;
/** Hier steht das Pfeifenwerk auf dem Unterbau */
const BASE = H - 112;
const pair = [1, -1] as const;
const at = ort(H);

/** Umriss des Prospekts: in der Mitte ein Turm, außen zwei, dazwischen geschwungene Felder */
function krone(x: number): number {
  const u = Math.abs(x - C);
  if (u < 50) return 26;
  if (u > 224 && u < 292) return 68;
  return 76 + Math.abs(Math.sin(((u - 50) / 174) * Math.PI)) * 40;
}

/** Holz: lange Maserung, Äste, vom Rauch geschwärzt; i = der Ton, um den es spielt, quer = es liegt */
function holz(x: number, y: number, i: number, quer = false): Col {
  const [a, b] = quer ? [y, x] : [x, y];
  const n = cloud(a / 1.8, b / 26, 0, 1371),
    m = cloud(a / 7, b / 34, 0, 1372);
  return HOLZ[clamp(Math.round(i + (n > 0.66 ? 0.8 : n < 0.32 ? -0.8 : 0) + (m - 0.5) * 1.6), 0, 6)];
}

/** Gesims: ein Profil aus zehn Zeilen, das Licht liegt auf der Oberkante; stellenweise ist sie bestoßen */
function gesims(o: Pix, y: number, x0: number, x1: number): void {
  for (let x = x0; x < x1; x++) {
    const chip = cloud(x / 4, y, 0, 1373) > 0.74 ? 1 : 0;
    [5.4 - chip * 2, 5, 4, 3, 1, 3.4, 2.4, 1, 0, 0].forEach((i, k) => o.set(x, y + k, holz(x, y + k, i, true)));
    for (let k = 10; k < 14; k++) dunkler(o, x, y + k, 0.5 + (k - 10) * 0.12);
  }
}

/** Ein Schienbein als Orgelpfeife: Fuß, Labium, Schaft, oben der Gelenkkopf */
function pfeife(p: Bildwerk, x: number, top: number, bottom: number, w: number, seed: number): { x: number; y: number; r: number } {
  const mouth = bottom - w * 1.6 - 10,
    r = w / 2,
    alt = cloud(seed * 3.7, 0, 0, 1374) > 0.6;
  const R = alt ? ALT : BEIN;
  const S: Skin = (t, q) => {
    t.l = 0.03 + t.l * 0.95;
    // Riefen längs, darin sitzt der Schmutz; ein scharfer Grat, wie ihn jedes Schienbein hat
    const n = cloud(q[0] / 1.5, q[1] / 34, 0, seed);
    t.l += n > 0.68 ? -0.16 : n < 0.28 ? 0.06 : 0;
    if (cloud(q[0] / 5, q[1] / 9, 0, seed + 1) > 0.72) t.l -= 0.12;
    if (Math.abs(q[0] - x + r * 0.34) < 0.5) t.l += 0.1;
    // unter dem Kopf liegt sein Schatten
    const y = H - q[1];
    if (y < top + r * 2.6) t.l -= 0.16 * (1 - (y - top) / (r * 2.6));
  };
  const g = 100 + seed * 8;
  p.path([at(x, top + r * 0.5), at(x, top + (mouth - top) * 0.3), at(x, top + (mouth - top) * 0.62), at(x, mouth)], (t) => r * (1 - 0.2 * Math.sin(Math.min(1, t * 1.3) * Math.PI)), R, S, { group: g, step: 3 });
  // der Fuß wird spitz
  p.bar(at(x, mouth), at(x, bottom), r, r * 0.46, R, S, { group: g });
  // zwei Rollen, dahinter das Wadenbein-Köpfchen
  for (const s of pair) p.orb(at(x + s * r * 0.56, top + (s > 0 ? 1 : 0), 1), [r * 0.84, r * 0.82, r * 0.8], R, S, { group: g + 1 + (s > 0 ? 1 : 0) });
  p.orb(at(x, top + r * 0.8, -1), [r * 1.2, r * 0.5, r * 0.6], R, (t, q, up) => (S(t, q, up), void (t.l -= 0.14)), { group: g + 3 });
  return { x, y: mouth, r };
}

/** Das Labium: ein Mund mit aufgeworfenen Lippen, in dem es grün steht */
function labium(o: Pix, { x, y, r }: { x: number; y: number; r: number }): void {
  const a = r * 0.7,
    b = r > 7 ? 2.8 : 2.1;
  for (let Y = Math.floor(y - b - 3); Y <= y + b + 3; Y++) for (let X = Math.floor(x - a - 2); X <= x + a + 2; X++) {
    const u = (X + 0.5 - x) / a,
      v = (Y + 0.5 - y) / b,
      d = Math.hypot(u, v);
    if (d < 0.5) o.set(X, Y, GHOST_HI);
    else if (d < 0.86) o.set(X, Y, GHOST);
    else if (d < 1.16) o.set(X, Y, BEIN[0]);
    else if (d < 1.62 && Math.abs(u) < 1.2) o.set(X, Y, BEIN[v < 0 ? 5 : u < 0 ? 3 : 2]);
  }
}

/** Das Totenbild in einer Füllung: ein Brustkorb, darüber der Schädel */
function totenbild(p: Bildwerk, cx: number, s: number, seed: number, glow: boolean): void {
  const G = new Gebein(p, seed % 3 === 1 ? ALT : BEIN, 1.86, 1380 + seed, { dirt: 0.6, much: 0 });
  const o = at(cx, H - 24, -8);
  G.korb(ID, o, seed % 2 ? [3, 12] : [14]);
  G.saeule(ID, at(cx, H - 18, -13), at(cx, H - 25, -13), 2);
  G.saeule(ID, at(cx, BASE + 58, -8), at(cx, BASE + 48, -4), 2, 0.8);
  G.schaedel(rot(-s * 20, 7, s * (seed % 3 ? 7 : -4)), at(cx, BASE + 46, 6), 1.7, { jaw: 0.2 + (seed % 3) * 0.24, glow: glow ? GRUEN : undefined, gaps: [seed % 8, 5] });
}

function orgel(): Pix {
  const o = new Pix(W, H);
  for (let y = 0; y < ORGEL_H; y++) for (let x = 0; x < ORGEL_W; x++) o.blit(grund(bricks(1371 + ((x * 3 + y * 5) % 7), CRYPT, 16, 16, 0.1, 1), STEIN, 1371 + ((x * 3 + y * 5) % 7)), x * FEIN, y * FEIN);
  // ---- Schatten des Gehäuses auf der Mauer, das Gehäuse
  for (let y = 0; y < H; y++) for (let x = 14; x < W - 8; x++) if (y >= krone(x - 6) - 6) dunkler(o, x, y, 0.55);
  for (let x = 20; x < W - 20; x++) {
    const top = Math.round(krone(x + 0.5)) - 12;
    for (let y = top; y < H; y++) {
      const e = y - top;
      o.set(x, y, e < 7 ? holz(x, e, [5.6, 5, 4.4, 3.4, 2.4, 1, 0][e], true) : holz(x, y, 1.1 - (e < 14 ? 0.8 : 0)));
    }
  }
  // ---- Pfeifen: fünf in der Mitte, drei in jedem Turm, dreizehn in jedem Feld
  const p = new Bildwerk();
  const muender: ReturnType<typeof pfeife>[] = [];
  let n = 0;
  for (let k = -2; k <= 2; k++) muender.push(pfeife(p, C + k * 18.8, 40 + Math.abs(k) * 14, BASE + 6, 17.4, n++));
  for (const s of pair) {
    for (let k = 0; k < 13; k++) {
      const u = 62 + k * 12.8;
      muender.push(pfeife(p, C + s * u, Math.round(krone(C + u) + 12 + (k % 2) * 4), BASE - 2, 11, n++));
    }
    for (let k = -1; k <= 1; k++) muender.push(pfeife(p, C + s * (258 + k * 20), 84 + Math.abs(k) * 12, BASE + 6, 18, n++));
  }
  davor(o, vorn(p, W, H), 0, 0, { dx: 3, dy: 2, k: 0.4 });
  for (const m of muender) labium(o, m);
  // ---- Pfosten zwischen den Feldern: gekehlt, mit Wirbeln beschlagen
  const q = new Bildwerk();
  for (const s of pair) for (const u of [53, 226, 292]) {
    const cx = C + s * u,
      top = Math.round(krone(C + u - 4)) - 4;
    for (let y = top; y < H - 12; y++) [5.2, 4, 3, 3, 2.4, 1.6, 1, 0].forEach((i, k) => o.set(cx + k - 4, y, holz(cx + k, y, i)));
    for (let y = top; y < H - 12; y++) for (let k = 4; k < 7; k++) dunkler(o, cx + k, y, 0.6);
    const G = new Gebein(q, ALT, 1.7, 1390 + u, { dirt: 1, much: 0 });
    for (let y = top + 22; y < BASE - 8; y += 22) G.wirbel(ID, at(cx - 0.4, y, 4), 1);
  }
  davor(o, vorn(q, W, H), 0, 0, { dx: 2, dy: 2, k: 0.5 });
  gesims(o, BASE + 4, 16, W - 16);
  // ---- Unterbau: Füllungen mit Totenbildern, mittig der Spieltisch
  for (let y = BASE + 18; y < H - 12; y++) for (let x = 24; x < W - 24; x++) {
    const d = Math.min(...[53, 226, 292].map((u) => Math.abs(Math.abs(x - C) - u)));
    if (d > 4) o.set(x, y, holz(x, y, y < BASE + 21 ? 1 : 2));
  }
  const bild = new Bildwerk();
  let b = 0;
  for (const s of pair) for (const u of [108, 184, 258]) {
    const cx = C + s * u,
      w = u === 258 ? 27 : 32,
      y0 = BASE + 22,
      y1 = H - 18;
    for (let y = y0; y < y1; y++) for (let x = cx - w; x < cx + w; x++) {
      const e = Math.min(x - cx + w, cx + w - 1 - x, y - y0, y1 - 1 - y);
      const hell = e === x - cx + w || e === y - y0;
      // Rahmen mit Kehle, dahinter eine Kammer, in der es dunkel wird
      o.set(x, y, e < 4 ? holz(x, y, hell ? [5.4, 4, 2, 0][e] : [3.4, 4.4, 5, 1][e], e === y - y0 || e === y1 - 1 - y) : cloud(x / 5, y / 6, 0, 1375) > 0.68 ? HOLZ[1] : PITCH);
    }
    totenbild(bild, cx, s, b++, u === 184);
  }
  davor(o, vorn(bild, W, H), 0, 0, { dx: 2, dy: 2, k: 0.5 });
  spieltisch(o);
  gesims(o, H - 12, 12, W - 12);
  bekroenung(o);
  return o;
}

/** Drei Manuale aus Zähnen, eines über dem anderen, in der Lade darüber Register aus Fingerknochen */
function spieltisch(o: Pix): void {
  const y0 = BASE + 18;
  for (let y = y0; y < H - 14; y++) for (let x = C - 53; x < C + 53; x++) {
    const e = Math.min(x - C + 53, C + 52 - x, y - y0);
    o.set(x, y, e < 4 ? holz(x, y, [5.4, 4, 2, 0][e], e === y - y0) : cloud(x / 6, y / 5, 0, 1376) > 0.7 ? HOLZ[1] : PITCH);
  }
  for (let r = 0; r < 3; r++) {
    const y = BASE + 32 + r * 14,
      half = 44 + r * 2;
    // die Bank, auf der die Zähne sitzen: blasses, trockenes Zahnfleisch
    for (let x = C - half - 2; x < C + half + 2; x++) {
      o.set(x, y - 2, holz(x, y, 3.4, true));
      o.set(x, y - 1, HOLZ[1]);
      for (let k = 10; k < 13; k++) o.set(x, y + k, holz(x, y + k, [3, 2, 0][k - 10], true));
    }
    const count = 15 + r;
    for (let i = 0; i < count; i++) {
      const w = (half * 2) / count,
        cx = C - half + (i + 0.5) * w,
        h = cloud(i * 3.3, r * 5, 0, 1377);
      if (h > 0.8) continue; // ausgefallen
      const tall = 8.4 + (h - 0.5) * 2.4,
        R = h < 0.36 ? ALT : BEIN;
      for (let j = 0; j < tall; j++) for (let k = Math.floor(-w / 2); k < w / 2; k++) {
        const u = (cx % 1) + k + 0.5,
          t = j / tall;
        const e = Math.abs(u) / (w / 2 - 0.4 - (t > 0.7 ? (t - 0.7) * 3 : 0));
        if (e > 1) continue;
        o.set(Math.floor(cx) + k, y + j, R[clamp((j < 1 ? 3 : 5) - (u > w * 0.18 ? 1 : 0) - (t > 0.72 ? 1 : 0) - (e > 0.8 ? 1 : 0), 1, 5)]);
      }
    }
    // schwarze Tasten aus Ebenholz
    for (let i = 0; i < count - 1; i++) if ([0, 1, 3, 4, 5].includes((i + r * 2) % 7)) {
      const x = Math.round(C - half + ((i + 1) * half * 2) / count) - 1;
      for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) o.set(x + k, y + j, EBEN[j === 4 ? 0 : k === 0 ? 3 : k === 1 ? 2 : 1]);
    }
  }
  const p = new Bildwerk();
  const G = new Gebein(p, ALT, 0.8, 1379, { dirt: 0.8, much: 0 });
  for (let r = 0; r < 3; r++) for (const s of pair) G.knob(at(C + s * (48 + r * 1.4), BASE + 38 + r * 14, 2), [3, 3, 3]);
  davor(o, vorn(p, W, H), 0, 0, { dx: 1, dy: 2, k: 0.5 });
}

/** Schädel auf den Türmen und Feldern, um den mittleren ein Kranz aus Rippen */
function bekroenung(o: Pix): void {
  const p = new Bildwerk();
  for (let k = -6; k <= 6; k++) {
    if (!k) continue;
    const a = Math.PI / 2 - k * 0.24,
      R = k & 1 ? ALT : BEIN,
      L = 47 - Math.abs(k) * 1.4;
    const c = Math.cos(a),
      v = Math.sin(a);
    p.path([at(C + c * 18, 34 - v * 14, -8), at(C + c * (L * 0.72) - v * 1.5 * Math.sign(k), 34 - v * L * 0.56, -7), at(C + c * L, 35 - v * L * 0.74 + Math.abs(k) * 0.8, -5)], [2.7, 1.1], R, (t, q) => void (t.l += cloud(q[0] / 3, q[1] / 3, 0, 1378) > 0.68 ? -0.14 : t.nx < 0 ? 0.06 : 0), { group: 20 + k, step: 4 });
  }
  const G = new Gebein(p, BEIN, 1, 1381, { dirt: 0.6, much: 1 });
  G.schaedel(rot(0, 7, 0), at(C, 34, 6), 3, { jaw: 0.42, glow: GRUEN, gaps: [2, 6], hole: [2.6, 9.6, 2.2, 1.1] });
  for (const s of pair) {
    const A = new Gebein(p, BEIN, 1, 1384 + s, { dirt: 0.6, much: 0.8 });
    A.schaedel(rot(-s * 24, 8, s * 5), at(C + s * 258, 54.6, 4), 2.5, { jaw: s > 0 ? 0.24 : 0.6, glow: GRUEN, gaps: [3] });
    for (const u of [120, 164]) {
      const B = new Gebein(p, u === 120 ? ALT : BEIN, 1, 1386 + u + s, { dirt: 0.8, much: 0 });
      B.schaedel(rot(-s * (u === 120 ? 26 : 14), 9, s * (u === 120 ? -8 : 6)), at(C + s * u, krone(C + u) - 13.6, 2), 1.7, { gaps: [u % 7], jaw: u === 164 ? 0.12 : undefined });
    }
  }
  davor(o, vorn(p, W, H), 0, 0, { dx: 3, dy: 3, k: 0.45 });
}

export const orgelFein: Fein = tafelbild(T.BH_ORGEL, ORGEL_W, ORGEL_H, orgel);
