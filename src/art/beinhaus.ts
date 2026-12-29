// Kulisse des Beinhauses: Rose und Giebel der Schauseite, die Gurte im Schiff und der Schädel des Riesen, der sich nach einem umdreht. Alles
// andere – der Organist, der Leuchter, Gebein, Kessel, Gräber, Lichter – steht in deko/beinhaus.ts. 32 Pixel sind ein Schritt.
import { Pix, hex } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { Relief } from './relief';
import { PETALS, roseFrame, rosePetal } from './rose';
import { GREEN_EYES, drawSkull } from './schaedel';
import { BONE } from './tiles/common';
import { CHALK } from './tiles/ossuar';

const OUT = hex('#080a09');
/** Blickrichtungen eines Schädels, der sich umdreht: 0 = genau her, dann in Achteldrehungen nach rechts */
export const TURNS = 8;

// ---------------------------------------------------------------- Schauseite und Chor

/** Giebel über der Rose: ein Kamm aus Rippen, in der Mitte das Kreuz aus Schenkelknochen; ein Stück fehlt */
function gable(): Pix {
  const W = 384,
    H = 104,
    C = W / 2;
  const m = new Relief(W, H);
  // ansteigende Schrägen, darauf Krabben
  m.box(0, H - 16, W, 16, 14, 4).poly([[C, 32], [C + 122, H - 10], [C - 122, H - 10]], 13, 4);
  m.add(0, 0, W, H - 16, (x, y) => (y - 50 > Math.abs(x - C) * 0.63 ? -4 : 0));
  m.dent(C, 78, 13, 13, 9);
  const s = m.carve(CHALK, { seed: 1821, base: 0.1 });
  const p = new Pix(W, H);
  p.blit(s, 0, 0);
  // im Giebelfeld ein Schädel mit Flügeln aus Schulterblättern
  for (const q of [-1, 1]) for (let k = 0; k < 6; k++) p.capsule(C + q * 11, 80 + k * 0.6, C + q * (40 - k * 4), 84 - k * 5 + k * k * 0.7, 1.8, 0.8, BONE);
  p.disc(C, 78, 12, 12, OUT);
  drawSkull(p, C, 65, { size: 27, pitch: 0.14, glow: GREEN_EYES });
  // Krabben: Rippen, die aus der Schräge wachsen
  for (let k = 1; k < 9; k++) {
    for (const q of [-1, 1]) {
      const x = C + q * k * 11.6,
        y = 32 + k * 7;
      p.capsule(x, y + 2, x + q * 4, y - 6, 1.8, 1.4, BONE);
      p.capsule(x + q * 4, y - 6, x + q * 1, y - 11, 1.4, 0.8, BONE);
    }
  }
  for (const q of [-1, 1]) for (let k = 0; k < 6; k++) {
    const x = C + q * (118 + k * 13);
    drawSkull(p, x, H - 27, { size: 16, jaw: false, yaw: -q * 0.4, pitch: 0.1 });
  }
  // das Kreuz
  p.capsule(C, 34, C, 6, 3, 2.6, BONE);
  p.capsule(C - 11, 16, C + 11, 16, 2.4, 2.4, BONE);
  for (const [x, y] of [[C - 1.8, 4], [C + 1.8, 4], [C - 13, 14.6], [C - 13, 17.6], [C + 13, 14.6], [C + 13, 17.6]]) p.ball(x, y, 2.7, 2.6, BONE);
  // die rechte Ecke ist eingestürzt
  const rng = mulberry32(1822);
  for (let x = C + 134; x < W; x++) {
    const cut = 22 + (x - C - 134) * 0.9 + rng() * 5;
    for (let y = 0; y < H; y++) if (y < H - 44 + cut) p.erase(x, y);
  }
  p.outline(OUT);
  return p;
}

/** Fiale auf den niedrigen Flanken: ein Turm aus Wirbeln und Schädeln */
function pinnacle(): Pix {
  const p = new Pix(36, 78);
  p.rect(5, 66, 26, 12, CHALK[3]);
  p.rect(5, 66, 26, 2, CHALK[5]);
  p.rect(5, 75, 26, 3, CHALK[1]);
  for (let k = 0; k < 9; k++) {
    const y = 60 - k * 5.6,
      r = 8 - k * 0.65;
    p.ball(18, y + 2, r, 3.4, BONE);
    p.ball(18 - r, y + 1, 2.2, 1.8, BONE);
    p.ball(18 + r, y + 1, 2.2, 1.8, BONE.slice(0, 5));
  }
  drawSkull(p, 18, 1, { size: 18, pitch: 0.1 });
  p.outline(OUT);
  return p;
}

/** Gurtbogen, der von der eingestürzten Decke des Chors übrig ist: neun Schritte von Säule zu Säule */
function rib(broken: boolean): Pix {
  const W = 320,
    H = 92,
    C = W / 2;
  const m = new Relief(W, H);
  // flacher Spitzbogen: außen und innen je eine Kurve über dem Kämpfer
  const up = (u: number, half: number, rise: number): number => (u >= half ? -1 : rise * Math.sqrt(1 - (u / half) ** 2) + 9 * Math.max(0, 1 - u / 58));
  m.each(0, 0, W, H, (x, y, h) => {
    const u = Math.abs(x - C),
      v = H - y;
    const out = up(u, 152, 80),
      inn = up(u, 136, 64);
    if (v > out || v < inn || (broken && x > C + 26 && x < C + 74 + ((y * 7) % 9))) return h;
    const t = u > 120 ? (152 - u) / 16 : (out - v) / Math.max(1, out - inn);
    return 12 - Math.abs(t - 0.4) * 9 + (Math.floor((Math.atan2(v + 40, x - C) + 4) * 26) % 2 ? 0.7 : 0);
  });
  const p = new Pix(W, H);
  p.blit(m.carve(CHALK, { seed: 1831, base: 0.2 }), 0, 0);
  // unter dem Bogen hängen Wirbel wie Zapfen
  for (let k = -9; k <= 9; k++) {
    const u = Math.abs(k) * 15.5;
    if (broken && k > 1 && k < 6) continue;
    const y = H - up(u, 136, 64);
    if (y > H - 8) continue;
    p.ball(C + k * 15.5, y + 2, 2.6, 2.4, BONE);
    p.ball(C + k * 15.5, y + 6, 1.8, 1.8, BONE);
  }
  p.outline(OUT);
  return p;
}

export function beinhausSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.bh_rose = roseFrame();
  for (let k = 0; k < PETALS; k++) s['bh_blatt' + k] = rosePetal(k).pix;
  s.bh_giebel = gable();
  s.bh_fiale = pinnacle();
  s.bh_gurt0 = rib(false);
  s.bh_gurt1 = rib(true);
  // Schädel, die sich umdrehen: je Richtung einmal mit leeren Höhlen, einmal mit Glut darin
  const turn = (size: number, k: number, glow: boolean): Pix => {
    const p = new Pix(Math.ceil(size * 0.92) + 2, size + 2);
    drawSkull(p, p.w / 2, 1, { size, yaw: (k / TURNS) * Math.PI * 2, pitch: 0.08, glow: glow ? GREEN_EYES : undefined });
    p.outline(OUT);
    return p;
  };
  for (let k = 0; k < TURNS; k++) {
    for (const g of [0, 1]) {
      s[`bh_riese${g}${k}`] = turn(112, k, g === 1);
    }
  }
  return s;
}
