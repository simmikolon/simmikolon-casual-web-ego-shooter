// Tasten und Knöpfe als kleine Zeichen: die runden A, B, X, Y, die Schultertasten, die Sticks, das Steuerkreuz, dazu eine Maus.
// Sie stehen auf den Schaltflächen, solange ein Controller benutzt wird, und in den Einstellungen neben dem, was sie tun
// (hud/knoepfe.ts). Dort liegt auch der ganze Controller, aus demselben Eisen wie die Menüs: Was man drückt, glüht.
import { emi, Pix, type Col } from '../gfx/pix';
import { FIRE, INK, STEEL, tone } from './logo';
import { bevel } from './schraege';

/** Die Zeichen; in dieser Reihenfolge meldet der Browser die Knöpfe nicht – siehe BUTTONS */
export const KEYS = ['A', 'B', 'X', 'Y', 'LT', 'RT', 'LB', 'RB', 'START', 'SELECT', 'L', 'R', 'KREUZ'] as const;
export type Key = (typeof KEYS)[number];

/** Die vier runden Knöpfe tragen ihre Farben, gedämpft */
const HUE: Record<string, Col> = { A: 0x8fd05a, B: 0xf0684a, X: 0x5fb0f0, Y: 0xf2cc52 };

/** Schmale Schrift, 3 × 5 */
const TINY: Record<string, string[]> = {
  A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'],
  B: ['xx.', 'x.x', 'xx.', 'x.x', 'xx.'],
  X: ['x.x', 'x.x', '.x.', 'x.x', 'x.x'],
  Y: ['x.x', 'x.x', '.x.', '.x.', '.x.'],
};
/** ... und eine kräftigere, 5 × 7, für die Zeichen auf den Schaltflächen */
const BOLD: Record<string, string[]> = {
  A: ['.xxx.', 'xx.xx', 'xx.xx', 'xxxxx', 'xx.xx', 'xx.xx', 'xx.xx'],
  B: ['xxxx.', 'xx.xx', 'xx.xx', 'xxxx.', 'xx.xx', 'xx.xx', 'xxxx.'],
  X: ['xx.xx', 'xx.xx', '.xxx.', '.xxx.', '.xxx.', 'xx.xx', 'xx.xx'],
  Y: ['xx.xx', 'xx.xx', 'xx.xx', '.xxx.', '..x..', '..x..', '..x..'],
  L: ['x...', 'x...', 'x...', 'x...', 'xxxx'],
  R: ['xxx.', 'x..x', 'xxx.', 'x.x.', 'x..x'],
  T: ['xxx', '.x.', '.x.', '.x.', '.x.'],
  b: ['xxx.', 'x..x', 'xxx.', 'x..x', 'xxx.'],
};

const inRound = (w: number, h: number, r: number) => (x: number, y: number): boolean => {
  const dx = Math.max(r - x, 0, x - (w - r)),
    dy = Math.max(r - y, 0, y - (h - r));
  return dx * dx + dy * dy <= r * r;
};

/** Eine Kappe: dunkle Fläche in einem Rand aus Stahl – gedrückt glüht sie */
function cap(w: number, h: number, r: number, hot: boolean): Pix {
  return bevel(w, h, inRound(w, h, r), 3, (x, y, s) => {
    if (hot) return emi(s.d < 1.5 ? FIRE[s.ny > 0.2 ? 4 : 6] : tone(FIRE, 0.72 - (y / h) * 0.18, x, y, 0.6));
    if (s.d < 1.5) return s.ny < -0.2 || s.nx < -0.5 ? STEEL[5] : s.ny > 0.4 ? STEEL[2] : STEEL[3];
    return INK;
  });
}

/** Das Zeichen einer Taste */
function sign(key: Key, hot: boolean): Pix {
  const lit = hot ? INK : (HUE[key] ?? STEEL[6]);
  if (key === 'KREUZ') {
    return bevel(
      11,
      11,
      (x, y) => Math.min(Math.abs(x - 5.5), Math.abs(y - 5.5)) < 2 && Math.max(Math.abs(x - 5.5), Math.abs(y - 5.5)) < 5.5,
      2,
      (x, y, s) => (hot ? emi(s.ny > 0.2 ? FIRE[4] : FIRE[6]) : s.d < 1.5 && (s.ny < -0.2 || s.nx < -0.4) ? STEEL[6] : s.ny > 0.3 || s.nx > 0.4 ? STEEL[3] : STEEL[4]),
    );
  }
  if (key === 'START' || key === 'SELECT') {
    const p = cap(13, 11, 5, hot);
    if (key === 'START') for (const y of [3, 5, 7]) p.rect(4, y, 5, 1, lit);
    else p.stamp(4, 3, ['xxxx.', 'x..x.', 'x.xxx', 'xxx.x', '..xxx'], { x: lit });
    return p;
  }
  if (key === 'L' || key === 'R') {
    // ein Stick von oben: im Rand ein zweiter Rand
    const p = cap(11, 11, 5.5, hot);
    p.stamp(4, 3, BOLD[key], { x: lit });
    return p;
  }
  if (key.length === 2) {
    const p = cap(17, 11, 3, hot);
    p.stamp(4, 3, BOLD[key[0]], { x: lit });
    p.stamp(key[1] === 'T' ? 10 : 9, 3, BOLD[key[1] === 'T' ? 'T' : 'b'], { x: lit });
    return p;
  }
  const p = cap(11, 11, 5.5, hot);
  p.stamp(3, 2, BOLD[key], { x: lit });
  return p;
}

/** Eine Maus; which: welche Taste leuchtet (-1 links, 1 rechts, 0 keine: sie bewegt sich) */
function mouse(which: number): Pix {
  const p = bevel(9, 11, inRound(9, 11, 4), 3, (x, y, s) => {
    if (y < 5 && s.d >= 1.5 && which && (which < 0 ? x < 4 : x > 4)) return emi(FIRE[5]);
    if (s.d < 1.5) return s.ny < -0.2 || s.nx < -0.5 ? STEEL[6] : STEEL[4];
    return x === 4 && y < 5 ? STEEL[4] : y === 5 ? STEEL[3] : STEEL[1];
  });
  return p;
}

/** Alle kleinen Zeichen */
export function keySprites(): Record<string, Pix> {
  const out: Record<string, Pix> = { k_maus: mouse(0), k_maus_l: mouse(-1), k_maus_r: mouse(1) };
  for (const k of KEYS) {
    out['k_' + k] = sign(k, false);
    out['k_' + k + '_an'] = sign(k, true);
  }
  return out;
}

// ---------------------------------------------------------------- der Controller

export const PAD = { w: 96, h: 66 };
const MID = PAD.w / 2;
/** Mitten der Sticks; so weit wandern sie */
export const STICKS = { L: [26, 26], R: [59, 39] } as const;
export const STICK_WAY = 3;
/** Kantenlänge einer Stickkappe */
export const STICK = 13;
const FACE: Record<string, readonly [number, number]> = { Y: [70, 18], X: [62, 26], B: [78, 26], A: [70, 34] };
const CROSS = [37, 39] as const;

/** Was zu drücken ist, in der Reihenfolge, in der der Browser es meldet (Standardbelegung); das Steuerkreuz hat vier Seiten */
export const BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'L', 'R', 'KREUZ0', 'KREUZ1', 'KREUZ2', 'KREUZ3'] as const;

export interface PadArt {
  /** kalt, ohne die Kappen der Sticks */
  base: Pix;
  /** je Knopf: er allein, glühend, und wo er sitzt */
  hot: Record<string, { x: number; y: number; pix: Pix }>;
  stick: Pix;
  stickHot: Pix;
}

/** Ein Teil des Controllers: Form (in seinen Bildpunkten) und ob er glüht */
function part(name: string, hot: boolean): Pix {
  const p = new Pix(PAD.w, PAD.h);
  const steel = (x: number, y: number, s: { d: number; nx: number; ny: number }): Col => {
    if (hot) return emi(tone(FIRE, s.d < 1.5 ? (s.ny > 0.2 ? 0.55 : 0.95) : 0.76, x, y, 0.5));
    const v = 0.36 + 0.3 * -(s.nx * 0.5 + s.ny * 0.8) * (s.d < 2.5 ? 1 : 0.3);
    return tone(STEEL, v, x, y, 0.4);
  };
  const cut = (inside: (x: number, y: number) => boolean): Pix => bevel(PAD.w, PAD.h, inside, 3, steel);
  const flip = name[0] === 'R' ? (x: number): number => PAD.w - x : (x: number): number => x;
  if (name === 'LT' || name === 'RT') p.blit(cut((X, y) => ((X = flip(X)), X > 15 + Math.max(0, 5 - y) * 0.9 && X < 31 - Math.max(0, 3 - y) && y < 10)), 0, 0);
  else if (name === 'LB' || name === 'RB') p.blit(cut((X, y) => ((X = flip(X)), X > 10 + Math.max(0, 11 - y) * 0.8 && X < 37 && y > 8 && y < 19)), 0, 0);
  else if (FACE[name]) {
    const [cx, cy] = FACE[name];
    p.disc(cx + 0.5, cy + 0.5, 4.6, 4.6, INK);
    p.disc(cx + 0.5, cy + 0.5, 3.7, 3.7, hot ? emi(FIRE[5]) : STEEL[1]);
    p.stamp(cx - 1, cy - 2, TINY[name], { x: hot ? INK : emi(HUE[name]) });
  } else if (name === 'START' || name === 'SELECT') {
    const x = name === 'START' ? 53 : 39;
    p.rect(x - 1, 25, 6, 5, INK);
    p.rect(x, 26, 4, 3, hot ? emi(FIRE[6]) : STEEL[4]);
    if (!hot) p.rect(x, 26, 4, 1, STEEL[6]);
  } else if (name.startsWith('KREUZ')) {
    const side = Number(name[5]);
    const [cx, cy] = CROSS;
    const [dx, dy] = [[0, -1], [0, 1], [-1, 0], [1, 0]][side];
    p.blit(cut((x, y) => Math.abs(x - cx - 0.5 - dx * 4.5) < (dx ? 2.5 : 2) && Math.abs(y - cy - 0.5 - dy * 4.5) < (dy ? 2.5 : 2)), 0, 0);
  }
  return p;
}

/** Schneidet den leeren Rand weg */
function trim(p: Pix): { x: number; y: number; pix: Pix } {
  let x0 = p.w,
    y0 = p.h,
    x1 = 0,
    y1 = 0;
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++)
      if (p.has(x, y)) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  const pix = new Pix(x1 - x0 + 1, y1 - y0 + 1);
  pix.blit(p, -x0, -y0);
  return { x: x0, y: y0, pix };
}

const SKULL = ['.xxxxx.', 'xxxxxxx', 'x..x..x', 'x..x..x', 'xxx.xxx', '.xxxxx.', '.x.x.x.'];

export function buildPad(): PadArt {
  const base = new Pix(PAD.w, PAD.h);
  for (const n of ['LT', 'RT', 'LB', 'RB']) {
    const p = part(n, false);
    p.outline(INK);
    base.blit(p, 0, 0);
  }
  // das Gehäuse: breit, mit zwei Griffen, die auseinanderlaufen
  const body = bevel(
    PAD.w,
    PAD.h,
    (X, y) => {
      const x = X > MID ? PAD.w - X : X;
      if (Math.abs((x - MID) / 38) ** 3 + Math.abs((y - 30) / 17) ** 3 < 1) return true;
      const t = Math.max(0, Math.min(1, ((x - 18) * -8 + (y - 32) * 24) / 640));
      return Math.hypot(x - 18 + 8 * t, y - 32 - 24 * t) < 14 - 6 * t;
    },
    7,
    (x, y, s) => {
      const k = Math.max(0, 1 - (s.d - 1) / 6);
      // oben kaltes Licht, unten der Schein der Hölle – wie beim Logo
      const cold = 0.27 + k * 0.42 * -(s.nx * 0.45 + s.ny * 0.85) - y * 0.0012;
      const heat = k * (s.ny * 0.62) - 0.12;
      return heat > cold ? tone(FIRE, heat, x, y) : tone(STEEL, cold, x, y, 0.6);
    },
  );
  // Mulden, in denen die Sticks sitzen
  for (const [cx, cy] of [STICKS.L, STICKS.R]) {
    body.disc(cx + 0.5, cy + 0.5, 9.5, 9.5, STEEL[1]);
    body.disc(cx + 0.5, cy + 1.1, 8.9, 8.9, STEEL[3]);
    body.disc(cx + 0.5, cy + 0.5, 8.3, 8.3, INK);
  }
  // die Mulde des Steuerkreuzes
  body.rect(CROSS[0] - 3, CROSS[1] - 8, 7, 17, INK);
  body.rect(CROSS[0] - 8, CROSS[1] - 3, 17, 7, INK);
  body.rect(CROSS[0] - 1, CROSS[1] - 1, 3, 3, STEEL[2]);
  body.outline(INK);
  base.blit(body, 0, 0);
  for (const n of BUTTONS) if (n.length > 2 || FACE[n]) base.blit(part(n, false), 0, 0);
  // ein Totenkopf, wo sonst das Zeichen des Herstellers sitzt
  base.stamp(MID - 3, 15, SKULL, { x: STEEL[5] });
  const hot: PadArt['hot'] = {};
  for (const n of BUTTONS) if (n !== 'L' && n !== 'R') hot[n] = trim(part(n, true));
  const thumb = (glow: boolean): Pix => {
    const p = bevel(STICK, STICK, inRound(STICK, STICK, STICK / 2), 4, (x, y, s) => {
      const v = s.d < 1.5 ? 0.6 - s.ny * 0.35 - s.nx * 0.2 : s.d < 3 ? 0.42 : 0.24 + s.ny * 0.12;
      return glow ? emi(tone(FIRE, v + 0.28, x, y, 0.5)) : tone(STEEL, v, x, y, 0.4);
    });
    return p;
  };
  return { base, hot, stick: thumb(false), stickHot: thumb(true) };
}
