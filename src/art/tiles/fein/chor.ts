// Feine Kacheln am Chor des Beinhauses und davor: Blendbogen und Lisene der Schauseite, die Brüstung, das Gewölbe – und der Nachen im Totenwasser.
import { Pix, hex, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { Gebein } from '../../deko/gebein';
import { Bildwerk, cloud, rot } from '../../deko/werkzeug';
import { CRYPT, IRON, MOSS, bricks, inArch } from '../common';
import { T } from '../ids';
import { CHALK, WOOD } from '../ossuar';
import { GRUEN, kopf } from './beinhaus';
import { ALT, BEIN, tiefe } from './gebein';
import { FEIN, bogen, davor, dunkler, grund, ort, rund, vorn, type Fein } from './werk';

const PITCH = hex('#070908');
const pair = [1, -1] as const;
const at = ort(FEIN);

/** Blendbogen in der Schauseite, darin gestapelte Schädel */
function blendbogen(): Pix {
  const o = grund(bricks(1511, CHALK, 16, 8, 0.1, 1));
  const back = tiefe(1511);
  bogen(o, 32, 22, 28, 62, [CHALK[5], CHALK[5], CHALK[3], CHALK[2], CHALK[0]], (x, y) => {
    const i = (y * FEIN + x) * 4;
    return y < 16 + Math.abs(x - 32) * 0.5 ? PITCH : (back.d[i] << 16) | (back.d[i + 1] << 8) | back.d[i + 2];
  });
  const drin = (x: number, y: number): boolean => y < 62 && inArch(x + 0.5, y + 0.5, 32, 17, 28);
  const nur = (fig: Pix): Pix => {
    for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) if (!drin(x, y)) fig.erase(x, y);
    return fig;
  };
  // von hinten nach vorn: jede Reihe steht auf der darunter
  const reihe = (list: [number, number, number, number, Col[], number?][]): void => {
    const p = new Bildwerk();
    for (const [i, [x, y, yaw, roll, R, jaw]] of list.entries()) kopf(p, x, y, 1.5, { seed: 1512 + i * 3 + y, yaw, roll, pitch: 4, R, jaw, lose: true, glow: y < 32 ? GRUEN : undefined, z: i });
    davor(o, nur(vorn(p, FEIN, FEIN)), 0, 0, { dx: 2, dy: 1, k: 0.5 });
  };
  const fern = new Bildwerk();
  for (const [x, y] of [[32, 44], [24, 58], [41, 59]]) kopf(fern, x, y, 1.4, { seed: 1530 + x, R: [0x0f0d09, 0x17140e, 0x201c13, 0x2a2519, 0x342e20, 0x3d3626] });
  davor(o, nur(vorn(fern, FEIN, FEIN)), 0, 0, { dx: 1, dy: 1, k: 0.7 });
  reihe([[32, 29.4, 5, -4, BEIN, 0.34]]);
  reihe([[22.6, 47, 20, 6, BEIN], [41.8, 47, -16, -5, ALT]]);
  reihe([[16.6, 62, 24, 4, ALT], [32.4, 62, -3, 0, BEIN], [47.8, 62, -26, -7, BEIN]]);
  return o;
}

/** Die Schauseite mit einer Lisene: Wirbel an Wirbel, so hoch wie die Kirche */
function lisene(): Pix {
  const o = grund(bricks(1501, CHALK, 32, 16, 0.1, 2));
  for (let y = 0; y < FEIN; y++) {
    for (let x = 18; x < 46; x++) {
      const n = cloud(x / 4, 50 + Math.sin((y / FEIN) * 6.283) * 4, 50 + Math.cos((y / FEIN) * 6.283) * 4, 1502);
      const e = Math.min(x - 18, 45 - x);
      // eine Rinne zwischen zwei Stäben
      const i = x < 20 ? 5 : x < 24 ? 4 : x < 26 ? 2 : x > 43 ? 0 : x > 40 ? 3 : x > 38 ? 4 : 1;
      o.set(x, y, CHALK[clamp(i + (e > 1 && n > 0.68 ? 1 : n < 0.3 ? -1 : 0), 0, 5)]);
    }
    for (let x = 46; x < 50; x++) dunkler(o, x, y, 0.6);
  }
  const p = new Bildwerk();
  for (let k = -1; k < 6; k++) {
    const y = k * 16 + 6,
      j = (k + 4) % 4;
    const G = new Gebein(p, j === 2 ? ALT : BEIN, 3.3, 1503 + j, { dirt: 0.6, much: 0 });
    // Bandscheibe, der Körper mit Lippen oben und unten, seine Fortsätze
    p.orb(at(32, y + 8, 0), [5, 2.6, 4], ALT, (t) => void (t.l = t.l * 0.5 - 0.05), { group: 10 + k });
    G.wirbel(rot(0, 0, (cloud(j * 3.1, 0, 0, 1504) - 0.5) * 9), at(32, y, 2), 1, 1.5);
    for (const s of pair) p.path([at(32 + s * 7, y - 0.6, 1), at(32 + s * 11, y - 2.4, 3), at(32 + s * 12.4, y + 1.4, 3)], [1.9, 1.3], j === 2 ? ALT : BEIN, G.B, { group: 30 + k, step: 3 });
  }
  return davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 3, dy: 2, k: 0.5 });
}

/** Brüstung der Terrasse: Schenkelknochen statt Säulchen (untere Hälfte) */
function bruestung(): Pix {
  const o = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) o.set(x, y, y < 38 ? CHALK[5] : cloud(50 + Math.cos((x / FEIN) * 6.283) * 2.6, y / 5, 50 + Math.sin((x / FEIN) * 6.283) * 2.6, 1521) > 0.62 ? CHALK[1] : CHALK[0]);
  const p = new Bildwerk();
  for (let k = 0; k < 4; k++) new Gebein(p, k === 2 ? ALT : BEIN, 1, 1522 + k, { dirt: 0.7, much: 0 }).shaft(at(k * 16 + 8, 40.6), at(k * 16 + 8, 55.6), 2.5);
  davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 3, dy: 1, k: 0.45 });
  for (let x = 0; x < FEIN; x++) {
    const n = rund(x, 5, 0, 1523) > 0.7 ? 1 : 0;
    [5, 5 - n, 4, 4 - n, 1, 0].forEach((i, k) => o.set(x, 32 + k, CHALK[i]));
    [5, 5 - n, 3, 3 - n, 1, 0].forEach((i, k) => o.set(x, 58 + k, CHALK[i]));
    for (let k = 38; k < 41; k++) dunkler(o, x, k, 0.6);
  }
  return o;
}

/** Gewölbe: Stein zwischen Gurten aus Knochen, im Scheitel ein Kranz mit Schädel */
function gewoelbe(): Pix {
  const o = grund(bricks(1411, CRYPT, 16, 8, 0.12, 1));
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) dunkler(o, x, y, 0.75);
  const p = new Bildwerk();
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const G = new Gebein(p, a * b > 0 ? BEIN : ALT, 1, 1412 + a + b * 3, { dirt: 0.8, much: 0 });
    // drei Speichen bis in die Ecke: dort treffen sie die der Nachbarn
    for (let k = 0; k < 3; k++) {
      const r = (i: number): [number, number] => [32 + a * (9 + i * 7.67), 32 + b * (9 + i * 7.67)];
      const [x0, y0] = r(k + 0.09),
        [x1, y1] = r(k + 0.91);
      G.shaft(at(x0, y0), at(x1, y1), 1.25);
    }
  }
  davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.5 });
  const q = new Bildwerk();
  q.orb(at(32, 32, -6), [13.4, 13.4, 3], [PITCH, PITCH], () => PITCH, { group: 1 });
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * 6.283;
    const G = new Gebein(q, k % 3 ? BEIN : ALT, 1.1, 1420 + k, { dirt: 0.6, much: 0 });
    G.wirbel(rot(0, 0, (-a * 180) / Math.PI + 90), at(32 + Math.cos(a) * 11.6, 32 + Math.sin(a) * 11.6, 0), 1.1, 1.5);
  }
  kopf(q, 32, 40, 1.42, { seed: 1414, pitch: -4, z: 4, lose: true });
  return davor(o, vorn(q, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.45 });
}

/** Nasses, altes Holz, der Länge nach gemasert; läuft links und rechts weiter */
const planke = (x: number, y: number, i: number): Col => {
  const n = rund(x, 14, y / 1.7, 1541),
    m = rund(x, 4, y / 3, 1542);
  return WOOD[clamp(Math.round(i + (n > 0.62 ? 0.9 : n < 0.34 ? -0.9 : 0) + (m > 0.72 ? -1 : 0)), 0, 5)];
};

/** Bordwand des Nachens (untere Hälfte): Planken über Spanten aus Rippen, unten hängt Algenbart */
function bordwand(): Pix {
  const o = new Pix(FEIN, FEIN);
  for (let y = 32; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const e = (y - 32) % 10;
    o.set(x, y, planke(x, y, y < 34 ? 5.2 : y < 36 ? 4 : e > 7 ? 0 : e < 1 ? 4.4 : 3 - e * 0.12));
  }
  for (const x of [4, 36]) for (const y of [37, 47]) {
    o.rect(x, y, 2, 2, IRON[4]);
    o.set(x + 1, y + 1, IRON[2]);
    for (let k = 2; k < 6; k++) dunkler(o, x, y + k, 0.7);
  }
  const p = new Bildwerk();
  for (const [k, x] of [16, 48].entries()) {
    const G = new Gebein(p, k ? ALT : BEIN, 1, 1543 + k, { dirt: 1, much: 0.6 });
    p.path([at(x + 0.6, 36.6, 2), at(x - 0.6, 46, 3), at(x + 0.8, 56, 1.4)], [2.8, 2], G.R, G.B, { group: 1 + k, step: 4 });
    p.orb(at(x + 0.6, 36.4, 2), [3.4, 2.4, 2.6], G.R, G.B, { group: 1 + k });
  }
  davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 1, k: 0.55 });
  for (let x = 0; x < FEIN; x++) {
    const L = 5 + rund(x, 2.4, 0, 1544) * 5 - rund(x, 9, 3, 1545) * 2;
    for (let y = Math.round(FEIN - L); y < FEIN; y++) {
      const n = rund(x, 1.8, y / 6, 1546);
      o.set(x, y, MOSS[n > 0.6 ? 1 : 0]);
    }
  }
  return o;
}

/** Der Blick in den Nachen: seine Fracht */
function nachen(): Pix {
  const o = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const r = y < 8 ? y : y > 55 ? y - 56 : -1;
    o.set(x, y, r >= 0 ? planke(x, y, [5.2, 4.6, 4, 4, 3.6, 3, 1.4, 0.6][r]) : y % 12 < 2 ? WOOD[0] : planke(x, y, 1.1));
  }
  for (let x = 0; x < FEIN; x++) for (let k = 8; k < 12; k++) dunkler(o, x, k, 0.5);
  const lage = (draw: (p: Bildwerk, dx: number) => void): void => {
    const p = new Bildwerk();
    for (const dx of [-FEIN, 0, FEIN]) draw(p, dx);
    const fig = vorn(p, FEIN, FEIN);
    for (let y = 0; y < FEIN; y++) if (y < 9 || y > 55) for (let x = 0; x < FEIN; x++) fig.erase(x, y);
    davor(o, fig, 0, 0, { dx: 2, dy: 3, k: 0.42 });
  };
  const h = (k: number, i: number): number => cloud(k * 5.7, i * 3.1, 0, 1547);
  // drei Lagen: unten dunkles Gebein, dann Röhrenknochen, obenauf Schädel
  for (const [n, from] of [[7, 0], [7, 20]]) lage((p, dx) => {
    for (let k = 0; k < n; k++) {
      const G = new Gebein(p, from ? (k % 3 ? BEIN : ALT) : ALT, 1, 1548 + k + from, { dirt: from ? 0.6 : 1.2, much: 0 });
      const x = (((k + h(k + from, 0) * 0.8) / n) * FEIN) + dx,
        y = 16 + h(k + from, 1) * 34,
        a = (h(k + from, 2) - 0.5) * 1.5,
        L = 9 + h(k + from, 3) * 4;
      G.shaft(at(x - Math.cos(a) * L, y - Math.sin(a) * L, k), at(x + Math.cos(a) * L, y + Math.sin(a) * L, k), 1.9, undefined, { l: from ? 0 : -0.24 });
    }
  });
  lage((p, dx) => {
    for (const [k, [x, y, yaw, roll]] of [[13, 27, 28, -14], [38, 44, -22, 12], [55, 28, 8, 24], [21, 52, -34, 30]].entries()) kopf(p, x + dx, y, 1.42, { seed: 1560 + k, R: k === 2 ? ALT : BEIN, yaw, roll, pitch: -12, z: 12 + k, lose: true });
  });
  return o;
}

export const chorFein: Fein = {
  [T.BH_BLIND]: blendbogen,
  [T.BH_LISENE]: lisene,
  [T.BH_BALU]: bruestung,
  [T.BH_VAULT]: gewoelbe,
  [T.BH_BOAT]: bordwand,
  [T.BH_BOATTOP]: nachen,
};
