// Der Mond über der Glutkrypta: riesig, fahl und geborsten. Ein Stück ist herausgebrochen, seine Trümmer treiben als Band quer über den Himmel.
// Auch in ihm steckt ein Schädel; vom Eingang aus blicken die Augenhöhlen gerade über die Krone der Totenmaske. Wenn der Fürst kommt, laufen
// sie über: Glut rinnt über das Gestein, wie sie unten aus den Augen der Maske rinnt.
import { clamp, mulberry32 } from '../../../core/util';
import { type Flaeche, rausch, stufe } from '../feld';
import { MOND_H, MOND_R, MOND_W } from './masse';

/** Krater: Ort und Halbmesser (Mondradien), Tiefe */
const KRATER = [
  [-0.3, 0.74, 0.17, 0.9], [-0.66, 0.5, 0.1, 0.7], [0.1, 0.66, 0.1, 0.8], [-0.04, 0.9, 0.07, 0.6], [-0.86, 0.12, 0.1, 0.8], [0.88, -0.02, 0.09, 0.8],
  [-0.74, -0.36, 0.15, 0.8], [0.72, -0.44, 0.13, 0.9], [-0.44, -0.8, 0.12, 0.7], [0.34, -0.86, 0.1, 0.8], [-0.48, 0.9, 0.05, 0.6],
  [0.36, 0.8, 0.06, 0.7], [-0.92, -0.14, 0.05, 0.7], [0.6, -0.72, 0.06, 0.7],
] as const;

function boden(x: number, y: number): number {
  let h = (rausch(x * 5 + 20, y * 5 + 20, 99, 203) - 0.5) * 0.12 + (rausch(x * 12 + 20, y * 12 + 20, 99, 204) - 0.5) * 0.07 + (rausch(x * 25 + 40, y * 25 + 40, 199, 205) - 0.5) * 0.03;
  for (const [kx, ky, r, t] of KRATER) {
    const d = Math.hypot(x - kx, y - ky) / r;
    if (d < 1.5) h += t * r * (d < 1 ? 0.55 * (d * d * 1.5 - 1) : 0.28 * (1.5 - d) * 2);
  }
  return h;
}

const oval = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => Math.hypot((x - cx) / rx, (y - cy) / ry);

/** Augenhöhlen: < 1 = darin. Unter schrägen Brauen */
const auge = (x: number, y: number): number => oval(Math.abs(x), y - (Math.abs(x) - 0.36) * (y > 0.24 ? 0.42 : -0.12), 0.36, 0.24, 0.25, 0.21);

/** Das Gesicht: wie dunkel das Gestein hier ist, 0..1 */
function schaedel(x: number, y: number): number {
  const n = (rausch(x * 8 + 40, y * 8 + 40, 99, 206) - 0.5) * 0.7;
  let d = stufe(1.28, 0.74, auge(x, y) + n * 0.5);
  d = Math.max(d, 0.95 * stufe(1.25, 0.8, Math.min(oval(Math.abs(x), y, 0.06, -0.12, 0.07, 0.13), oval(x, y, 0, -0.03, 0.05, 0.1)) + n * 0.4));
  d = Math.max(d, 0.5 * stufe(1.2, 0.6, oval(Math.abs(x), y, 0.55, -0.3, 0.16, 0.2) + n));
  if (Math.abs(x) < 0.44) {
    const reihe = y + 0.44 + x * x * 0.5;
    if (Math.abs(reihe) < 0.14) d = Math.max(d, Math.abs(((x / 0.11 + 20.5) % 1) - 0.5) < 0.16 ? 0.8 : 0);
    d = Math.max(d, 0.75 * stufe(0.05, 0.015, Math.abs(reihe)));
  }
  return clamp(d, 0, 1);
}

/** Wie tief man hier in der Bruchkante steckt: < 0 = heiles Gestein, darüber die Bruchfläche, ab 0.16 ist nichts mehr da */
function bruch(x: number, y: number): number {
  const w = Math.atan2(y - 0.86, x - 0.84);
  return 0.56 + 0.13 * (rausch(w * 2.3 + 20, 0, 99, 207) - 0.5) * 2 + 0.05 * (rausch(w * 7 + 40, 0, 199, 208) - 0.5) * 2 - Math.hypot(x - 0.84, y - 0.86);
}

const strecke = (x: number, y: number, ax: number, ay: number, bx: number, by: number): number => {
  const dx = bx - ax,
    dy = by - ay,
    t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
/** Risse, die von der Bruchstelle und den Augenhöhlen ausgehen */
const RISSE = [
  [0.4, 0.62, 0.24, 0.52, 0.12, 0.6, -0.02, 0.44],
  [0.62, 0.36, 0.52, 0.2, 0.66, 0.02, 0.6, -0.2],
  [-0.56, 0.3, -0.72, 0.38, -0.78, 0.24, -0.96, 0.28],
  [-0.2, 0.42, -0.14, 0.56, -0.26, 0.66, -0.2, 0.96],
  [0.6, -0.2, 0.74, -0.34, 0.7, -0.5, 0.84, -0.54],
];
const riss = (x: number, y: number): number => {
  let d = 9;
  for (const r of RISSE) for (let k = 0; k < 6; k += 2) d = Math.min(d, strecke(x, y, r[k], r[k + 1], r[k + 2], r[k + 3]));
  return d;
};

/** Glut, die aus den Augenhöhlen läuft: 1 = Mitte des Stroms, 0 = daneben; dazu, wie weit unten (Mondradien unter dem Auge) */
function strom(x: number, y: number): readonly [number, number] {
  let k = 0,
    tief = 0;
  for (const s of [-1, 1]) {
    for (const [q, ende, breit] of [[0.36, -1.24, 0.1], [0.46, -0.52, 0.05], [0.25, -0.34, 0.045]]) {
      if (y > 0.2 || y < ende) continue;
      const t = 0.2 - y;
      const mitte = s * (q + 0.05 * Math.sin(t * 7 + s + q * 20) - (y < -0.6 ? 0.05 : 0));
      const b = breit * (1 - 0.45 * (t / (0.2 - ende))) * (0.85 + 0.4 * rausch(t * 9, s + 2, 99, 209));
      const v = 1 - Math.abs(x - mitte) / b;
      if (v > k) [k, tief] = [v, t];
    }
  }
  return [k, tief];
}

/** Das ganze Bild, MOND_W × MOND_H: R = Gestein (0 = nichts), G = Gestein im Blutmond, B = Glut darin, A = ab welchem Stand des Blutmonds das zweite gilt */
export function mond(): Flaeche {
  const d = new Uint8Array(MOND_W * MOND_H * 4);
  const setze = (i: number, j: number, heil: number, offen: number, glut: number, ab: number): void => {
    if (i < 0 || j < 0 || i >= MOND_W || j >= MOND_H) return;
    d.set([heil < 0 ? 0 : 1 + clamp(heil, 0, 1) * 254, offen < 0 ? 0 : 1 + clamp(offen, 0, 1) * 254, clamp(glut, 0, 1) * 255, clamp(ab, 0.04, 0.9) * 255], (j * MOND_W + i) * 4);
  };
  // ---- die Trümmer: ein Band, das hinter dem Mond hindurchzieht, je weiter draußen, desto feiner. Dicht an der Bruchstelle große Brocken
  const r = mulberry32(2024);
  const brocken: [number, number, number][] = [[1.14, 1.0, 0.13], [0.98, 0.72, 0.1], [1.34, 0.74, 0.085], [0.86, 1.14, 0.07], [1.56, 0.9, 0.06], [1.2, 0.56, 0.05]];
  for (let n = 0; n < 190; n++) {
    const s = r() < 0.6 ? 1 : -1,
      fern = 1.08 + r() ** 1.5 * 4.1;
    const x = s * fern;
    brocken.push([x, 0.16 * x + 0.1 + (r() + r() - 1) * (0.1 + 0.05 * fern), (0.01 + 0.062 * r() ** 5) * (1.25 - fern * 0.14)]);
  }
  for (const [bx, by, br] of brocken) {
    const n = Math.ceil(br * MOND_R * 1.4) + 1,
      ci = MOND_W / 2 + bx * MOND_R,
      cj = MOND_H / 2 + by * MOND_R,
      saat = r() * 50,
      ab = 0.35 + r() * 0.45;
    for (let j = -n; j <= n; j++) {
      for (let i = -n; i <= n; i++) {
        const x = i / (br * MOND_R),
          y = j / (br * MOND_R);
        // kantig: aus wenigen Flächen gebrochen, nicht rund
        const w = Math.atan2(y, x) + saat,
          seite = 0.9 + 0.5 * ((saat * 7) % 1),
          kante = Math.round(w / seite) * seite;
        const weit = (Math.hypot(x, y) * Math.cos(w - kante)) / (0.55 + 0.4 * rausch(kante * 3 + 9, saat, 999, 210));
        if (weit > 1 && (i || j)) continue;
        const hell = 0.33 + (Math.cos(kante - saat) * -0.24 + Math.sin(kante - saat) * 0.24) * (br > 0.03 ? 1 : 0.5) + (rausch(i * 0.6 + saat, j * 0.6, 999, 211) - 0.5) * 0.2;
        setze(Math.floor(ci) + i, Math.floor(cj) + j, hell, hell * 0.8, br > 0.03 ? stufe(0.1, 0.9, (x - y) * 0.7) * 0.62 : r() < 0.4 ? 0.5 : 0, ab);
      }
    }
  }
  // ---- der Mond
  // (das Relief einmal vorweg, daraus das Gefälle)
  const n = MOND_R + 2,
    N = 2 * n + 1,
    hoehe = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) hoehe[j * N + i] = boden((i - n + 0.5) / MOND_R, (j - n + 0.5) / MOND_R);
  for (let j = MOND_H / 2 - MOND_R - 14; j < MOND_H; j++) {
    for (let i = MOND_W / 2 - MOND_R; i < MOND_W / 2 + MOND_R; i++) {
      if (j < 0) continue;
      const x = (i + 0.5 - MOND_W / 2) / MOND_R,
        y = (j + 0.5 - MOND_H / 2) / MOND_R,
        rr = x * x + y * y;
      if (rr > 1 && y > -0.7) continue;
      const [rinne, tief] = strom(x, y);
      if (rr > 1) {
        // unten tropft es ins Leere
        if (rinne > 0.3) setze(i, j, -1, 0.4, 0.5 + 0.4 * rinne, 0.75 + (tief - 1) * 0.4);
        continue;
      }
      const b = bruch(x, y);
      if (b > 0.16) continue;
      const z = Math.sqrt(1 - rr);
      const h = (j - MOND_H / 2 + n) * N + i - MOND_W / 2 + n;
      const gx = (hoehe[h + 1] - hoehe[h - 1]) * 1.4,
        gy = (hoehe[h + N] - hoehe[h - N]) * 1.4;
      const nx = x * 0.9 - gx * 5.2,
        ny = y * 0.9 - gy * 5.2,
        l = Math.hypot(nx, ny, z);
      const licht = clamp((nx * -0.46 + ny * 0.5 + z * 0.74) / l + 0.06, 0, 1);
      const meer = stufe(0.42, 0.64, rausch(x * 2.7 + 31, y * 2.7 + 30, 99, 212) * 0.65 + rausch(x * 8 + 31, y * 8 + 30, 99, 213) * 0.35) * 0.32;
      let heil = clamp((0.08 + 0.86 * licht) * (1 - meer) * (1 - 0.6 * schaedel(x, y)), 0.04, 1);
      const f = riss(x, y) + (rausch(x * 18 + 60, y * 18 + 60, 199, 214) - 0.5) * 0.03;
      if (f < 0.016) heil *= 0.35;
      else if (f < 0.034) heil = Math.min(1, heil * 1.15);
      let offen = heil * 0.92,
        glut = 0,
        ab = 0.9;
      if (b > 0) {
        // Bruchfläche: Schichten im Schatten, die Kante davor steht hell
        heil = b < 0.022 ? 0.85 : 0.1 + 0.16 * rausch(b * 60, Math.atan2(y - 0.86, x - 0.84) * 5 + 20, 999, 215) + 0.1 * stufe(0.02, 0.1, 0.1 - b);
        offen = heil * 0.7;
        glut = b < 0.022 ? 0.35 : 0.5 + 0.4 * stufe(0.16, 0.05, b);
        ab = 0.3 + b * 1.6;
      }
      const a = auge(x, y);
      const g = stufe(0.95, 0.35, a);
      if (g > 0) {
        glut = Math.max(glut, g);
        ab = Math.min(ab, 0.08 + a * 0.14);
      }
      if (rinne > 0) {
        glut = Math.max(glut, 0.55 + 0.45 * rinne);
        ab = Math.min(ab, 0.2 + tief * 0.42 - 0.05 * rinne);
      } else if (rinne > -0.7 && a > 1) offen *= 0.5;
      if (f < 0.022 && glut < 0.5) {
        glut = 0.5;
        ab = Math.min(ab, 0.45 + f * 6 + 0.2 * rausch(x * 6 + 60, y * 6 + 60, 99, 216));
      } else if (f < 0.05 && glut === 0) offen *= 0.65;
      setze(i, j, heil, offen, glut, ab);
    }
  }
  return { w: MOND_W, h: MOND_H, d };
}
