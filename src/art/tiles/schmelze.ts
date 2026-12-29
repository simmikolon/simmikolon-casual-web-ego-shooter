// Was in der Totenuhr fließt und steht: das flüssige Gold der Glockengießer, der schwarze Teich im Garten, Lachen in den Gassen.
// Fläche und Fall des Goldes laufen im Shader (ArenaDef.melt), im Teich und in den Lachen spiegelt sich, was darüber ist.
import { Pix, emi, ramp, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { BLUT, HAUT, face, grasp, rauh } from '../graus';
import { drawSkull } from '../schaedel';
import { BONE, cobble, mul, shine, tileNoise } from './common';
import { T, TILE, WET } from './ids';

/** Schmelze, von der erkaltenden Haut bis zur Weißglut */
export const GUSS = ['#3c1a05', '#6b3407', '#a45a0c', '#d58d1e', '#f4bb42', '#ffde7c', '#fff5c6'].map((c) => emi(c));
/** Schlacke, die darauf treibt */
const SCHLACKE = ramp('#0b0706', '#1a100a', '#2e1c10', '#4a2f18');
const TEICH = ramp('#02040a', '#040812', '#070d1b', '#0c1526', '#152238');
const SCHLAMM = ramp('#05060a', '#0c0f14', '#171a1c', '#262723', '#3b382c');
const GASSE = ramp('#080c18', '#121a31', '#1f2b4a', '#314367', '#4c618a', '#7890b6');

/** Das Gold: es kriecht unter einer Haut aus Schlacke, und wo sie reißt, ist es weiß. In beide Richtungen kachelbar */
function pan(): Pix {
  const p = new Pix(TILE, TILE);
  const big = tileNoise(2101, 4, 4),
    mid = tileNoise(2102, 9, 9),
    wx = tileNoise(2103, 4, 4),
    wy = tileNoise(2104, 4, 4),
    grain = tileNoise(2105, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const a = u + 1 + (wx(u, v) - 0.5) * 0.3,
        b = v + 1 + (wy(u, v) - 0.5) * 0.3;
      const n = big(a, b) * 0.62 + mid(a, b) * 0.38;
      // ab hier liegt Schlacke; an ihrem Rand glüht es am hellsten
      const k = (n - 0.47) * 10 + (grain(u, v) - 0.5) * 0.5;
      let c: Col;
      if (k > 0.95) c = SCHLACKE[clamp(Math.floor((k - 0.95) * 1.3 + grain(v, u) * 1.3), 0, 3)];
      else if (k > 0.55) c = GUSS[1];
      else if (k > 0.15) c = GUSS[2];
      else if (k > -0.2) c = GUSS[4];
      else if (k > -0.6) c = GUSS[5];
      else if (k > -1.1) c = GUSS[4];
      else c = GUSS[k > -2.2 ? 3 : 2];
      p.set(x, y, c);
    }
  }
  return p;
}

/** Sein Fall: dicke Strähnen */
function pour(): Pix {
  const p = new Pix(TILE, TILE);
  const streak = tileNoise(2111, 11, 2),
    fine = tileNoise(2112, 16, 4),
    clot = tileNoise(2113, 5, 5);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const n = streak(u, v) * 0.7 + fine(u, v) * 0.3;
      p.set(x, y, clot(u, v) > 0.8 ? SCHLACKE[2] : GUSS[clamp(Math.floor(n * 8.4 - 0.4), 1, 6)]);
    }
  }
  return p;
}

/** Saum: Stein, an dem es hochgeleckt hat. Zu sehen ist meist nur das obere Viertel */
function seam(): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(2121, 8, 4),
    lick = tileNoise(2122, 6, 1);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE;
      const edge = 5.2 - lick(u, 0.5) * 3.6;
      if (y < 1) p.set(x, y, SCHLACKE[3]);
      else if (y < edge) p.set(x, y, SCHLACKE[n(u, y / TILE) > 0.6 ? 2 : y < 2 ? 2 : 1]);
      else p.set(x, y, GUSS[clamp(Math.floor((y - edge) * 0.9 + 1), 1, 5)]);
    }
  }
  return p;
}

/** Schwarzes Wasser; 1: ein Ertrunkener sieht herauf, 2: zwei, und eine Hand tastet unter der Oberfläche */
function pond(k: number): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(2131, 5, 5);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, TEICH[1 + Math.floor(n((x + 0.5) / TILE, (y + 0.5) / TILE) * 2.4)]);
  if (k === 1) face(p, 9, 6, 0);
  if (k === 2) {
    face(p, 3, 13, 1);
    drawSkull(p, 23, 4, { size: 13, yaw: -0.5, pitch: -0.25, R: BONE, base: -0.6 });
    grasp(p, 17, 19);
  }
  if (k) {
    // … unter Wasser sind sie blau und trüb
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const i = (y * TILE + x) * 4;
        const l = (p.d[i] * 0.35 + p.d[i + 1] * 0.45 + p.d[i + 2] * 0.2) * (0.62 + 0.2 * n((x + 0.5) / TILE, (y + 0.5) / TILE));
        p.set(x, y, (Math.round(l * 0.42 + 2) << 16) | (Math.round(l * 0.66 + 4) << 8) | Math.round(l * 0.82 + 10));
      }
    }
  }
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) shine(p, x, y, WET);
  return p;
}

/** Ufer: Schlamm, aus dem Knochen ragen, unten vom Wasser blank. Zu sehen sind nur die obersten sechs Zeilen */
function bank(): Pix {
  const rng = mulberry32(2141);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, SCHLAMM[clamp(Math.floor(3.4 - y * 0.42 + rng() * 1.1), 0, 4)]);
  for (const x of [3, 14, 23]) {
    p.rect(x, 2, 5, 2, BONE[3]);
    p.rect(x, 2, 5, 1, BONE[4]);
    p.rect(x + 5, 1, 2, 3, BONE[4]);
  }
  p.rect(9, 1, 2, 5, HAUT[4]);
  p.rect(12, 2, 2, 4, HAUT[3]);
  for (let x = 0; x < TILE; x++) p.set(x, 5, SCHLAMM[(x * 7) % 5 < 2 ? 4 : 3]);
  return p;
}

/** Eine Lache in den Gassen: 0 = Regen, 1 = kein Regen */
function pool(kind: number): Pix {
  const p = cobble(2151 + kind, GASSE, 5, 1, 3);
  const rim = tileNoise(2153 + kind, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const d = Math.hypot((u - (kind ? 0.47 : 0.53)) / 0.47, (v - 0.5) / (kind ? 0.42 : 0.44)) + (rim(u, v) - 0.5) * 0.42;
      if (d > 0.98) continue;
      if (d > 0.88) p.set(x, y, kind ? BLUT[1] : mul(p, x, y, 0.6, 0.62, 0.7));
      else {
        p.set(x, y, kind ? BLUT[d > 0.8 ? 3 : rauh(x * 0.2, y * 0.2, 9) > 0.6 ? 2 : 1] : d > 0.81 ? GASSE[4] : mul(p, x, y, 0.3, 0.34, 0.42));
        shine(p, x, y, WET);
      }
    }
  }
  return p;
}

export function schmelzeTiles(list: Pix[]): void {
  list[T.TU_GLUT] = pan();
  list[T.TU_GUSS] = pour();
  list[T.TU_SAUM] = seam();
  for (const k of [0, 1, 2]) list[T.TU_TEICH + k] = pond(k);
  list[T.TU_UFER] = bank();
  for (const k of [0, 1]) list[T.TU_LACHE + k] = pool(k);
}
