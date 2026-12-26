// Kacheln des Hochbahnhofs (Turmsturm, Etage 3): glasierte Keramik in Honiggelb, Flaschengrün und Elfenbein, Messing, ein
// Terrazzo aus Rauten – dahinter die Bahnsteighalle mit ihren genieteten Bögen, die Werkstatt, das Umformerwerk mit seinen
// Quecksilberdampf-Gleichrichtern und das Stellwerk. Der Zug selbst steht in zug.ts.
//
// Wie in den Etagen darunter hat jede Höhe einer Wand ihre eigene Kachel (strata() in game/tower/bahnhof.ts); Möbel sind einen
// halben Schritt hoch und zeigen die untere Hälfte. Große Lichtflächen stehen in SOFT, blanke Böden in GLOSS (index.ts).
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { tileNoise } from './common';
import { BURL, CHROME, DUSK, GLOW, GOLD, IVORY, NAVY, NERO, OX, STONE, bar, burl, fan, full, furn, marble, pick, speckle, wood } from './erdgeschoss';
import { BRICK, BULB, IRON, PEARL, SILVER, WALN, arc, each, line0, over, pane, silk, tiles } from './grandhotel';
import { T, TILE } from './ids';
import { INK, bevel, write } from './turm';

// ---------------------------------------------------------------- Farben

/** Honigglasur, Flaschengrün, Stahl der Halle (blaugrün gestrichen), Ahorn, Signalrot, Schotter */
export const HONEY = ramp('#5e370a', '#8f5a16', '#bd8026', '#dfa642', '#f3ca6c', '#fdeaae');
export const BOTTLE = ramp('#06201a', '#0b3127', '#114838', '#1a614b', '#2c8064', '#54a886');
export const STEELB = ramp('#0a1a20', '#112a33', '#1b3f4a', '#295866', '#3c7483', '#5f98a5');
export const MAPLE = ramp('#5e3a1a', '#865a2e', '#ae7e46', '#cfa062', '#e6c186', '#f6dcac');
export const SIGNAL = ramp('#3a0a08', '#6a1410', '#a0221a', '#cc3a2a', '#e8654c');
const BALLAST = ramp('#141518', '#24262a', '#383a3f', '#505258', '#6b6d73', '#8b8c90');
/** Quecksilberdampf, Wegweiserlicht, Laternengelb */
const MERC = ['#1a2a7a', '#3f62e8', '#8fb4ff', '#eaf4ff'].map((c) => emi(c));
const GREENL = ['#0c4a24', '#28c864', '#a8ffc8'].map((c) => emi(c));
const REDL = ['#5a0c0a', '#e83020', '#ffb09a'].map((c) => emi(c));
/** Himmel hinter Glas: die Kuppel bei Nacht, von unten beleuchtet */
const JADEG = ['#1d5a50', '#35877a', '#63b3a2', '#a0dcca', '#dcf8ec'].map((c) => emi(c));

// ---------------------------------------------------------------- Bausteine

/** Glasierte Kacheln, versetzt wie Mauerwerk: jede ein wenig anders im Ton, mit einem Glanzpunkt */
function glazed(p: Pix, R: Col[], base: number, w: number, h: number, seed: number, x0 = 0, y0 = 0, W = TILE, H = TILE): void {
  tiles(p, R, base, w, h, seed, x0, y0, W, H, true);
  const rng = mulberry32(seed + 7);
  for (let y = y0; y < y0 + H; y += h) for (let x = x0; x < x0 + W; x += w) if (rng() < 0.5) p.set(x + 1 + rng() * (w - 3), y + 1, pick(R, base + 2));
}
/** Stufengiebel: Treppen, die zur Mitte hin steigen */
function ziggurat(p: Pix, cx: number, y: number, w: number, h: number, steps: number, R: Col[], base: number): void {
  for (let k = 0; k < steps; k++) {
    const b = (w / 2) * (1 - k / steps);
    const yy = y - ((k + 1) * h) / steps;
    p.rect(cx - b, yy, b * 2, h / steps, pick(R, base + (k & 1)));
    p.rect(cx - b, yy, b * 2, 1, pick(R, base + 2));
  }
}
/** Nieten auf Stahl */
const rivets = (p: Pix, pts: [number, number][], R: Col[] = STEELB): void => {
  for (const [x, y] of pts) {
    p.set(x, y, R[5]);
    p.set(x + 1, y, R[4]);
    p.set(x, y + 1, R[4]);
    p.set(x + 1, y + 1, R[1]);
  }
};
/** Flügelrad: das Zeichen der Bahn */
export function wing(p: Pix, cx: number, cy: number, s: number, R: Col[] = GOLD): void {
  for (const m of [-1, 1]) for (let k = 0; k < 4; k++) p.rect(m < 0 ? cx - s * (1.9 - k * 0.32) : cx + s * 0.5, cy - s * 0.5 + k * s * 0.3, s * (1.4 - k * 0.32), Math.max(1, s * 0.18), R[k & 1 ? 3 : 4]);
  p.disc(cx, cy, s * 0.62, s * 0.62, R[2]);
  p.disc(cx, cy, s * 0.46, s * 0.46, R[5]);
  p.disc(cx, cy, s * 0.2, s * 0.2, R[1]);
}
const plate = (p: Pix, R: Col[], base: number, seed: number, x0 = 0, y0 = 0, w = TILE, h = TILE): void => {
  speckle(p, R, base, seed, 0.07, x0, y0, w, h);
};

// ---------------------------------------------------------------- Überall im Bahnhof

/** Fuß erhöhter Böden: grün glasierte Quader, oben ein Band aus Honig */
const ashlar = (upper: boolean): Pix =>
  full((p) => {
    glazed(p, BOTTLE, 2, 16, 8, upper ? 9603 : 9602);
    if (upper) {
      bar(p, 0, 0, TILE, 2);
      p.rect(0, 2, TILE, 9, HONEY[2]);
      for (let x = 0; x < TILE; x += 8) ziggurat(p, x + 4, 11, 7, 7, 3, HONEY, 2);
      bar(p, 0, 11, TILE, 1);
    } else {
      p.rect(0, 27, TILE, 5, NERO[1]);
      p.rect(0, 27, TILE, 1, GOLD[4]);
      line0(p);
    }
  });
const jamb = full((p) => {
  glazed(p, BOTTLE, 2, 16, 8, 9604);
  for (const x of [0, 30]) p.rect(x, 0, 2, TILE, GOLD[3]);
  p.rect(0, 0, 1, TILE, GOLD[5]);
  p.rect(30, 0, 1, TILE, GOLD[5]);
});
const tread = full((p) => {
  marble(p, IVORY, 4, 9606, [IVORY[2], IVORY[3], HONEY[3]], 1);
  for (let y = 0; y < TILE; y += 8) {
    p.rect(0, y, TILE, 1, GOLD[4]);
    p.rect(0, y + 1, TILE, 1, BOTTLE[2]);
  }
});
const stairfront = full((p) => {
  tiles(p, HONEY, 2, 4, 4, 9607);
  for (let y = 0; y < TILE; y += 8) {
    p.rect(0, y, TILE, 1, GOLD[5]);
    p.rect(0, y + 1, TILE, 1, PEARL[2]);
  }
});
/** Säule: gelbe Keramik mit grünen Kehlen; das Kapitell sind aufsteigende Stufen vor Licht */
const column = (kind: 'base' | 'shaft' | 'ring' | 'cap'): Pix =>
  full((p) => {
    for (let x = 0; x < TILE; x++) {
      const u = x & 7;
      p.rect(x, 0, 1, TILE, u === 0 ? BOTTLE[2] : u === 1 ? BOTTLE[3] : HONEY[[0, 0, 2, 3, 4, 4, 3, 2][u]]);
    }
    for (let y = 7; y < TILE; y += 8) for (let x = 0; x < TILE; x++) if ((x & 7) > 1) p.set(x, y, HONEY[1]);
    if (kind === 'base') {
      marble(p, NERO, 2, 9611, [GOLD[0], BOTTLE[2], GOLD[3]], 2, 0, 12, TILE, 19);
      bar(p, 0, 10, TILE, 3);
      bar(p, 0, 17, TILE, 1);
      bar(p, 0, 25, TILE, 2);
      line0(p);
    } else if (kind === 'ring') {
      p.rect(0, 8, TILE, 14, BOTTLE[1]);
      for (let x = 0; x < TILE; x += 16) wing(p, x + 8, 15, 4);
      bar(p, 0, 7, TILE, 2);
      bar(p, 0, 21, TILE, 2);
    } else if (kind === 'cap') {
      p.rect(0, 0, TILE, TILE, BOTTLE[1]);
      for (let x = 0; x < TILE; x += 16) {
        ziggurat(p, x + 8, 30, 15, 26, 5, GOLD, 2);
        for (let y = 6; y < 30; y++) p.rect(x + 7, y, 2, 1, PEARL[y < 14 ? 4 : 3]);
      }
      bar(p, 0, 0, TILE, 3);
      bar(p, 0, 29, TILE, 3);
    }
  });
/** Geländer: Räder und Schienen aus Messing */
const rail = furn((p) => {
  p.rect(0, 16, TILE, 16, NERO[1]);
  for (const cx of [8, 24]) {
    arc(p, cx - 0.5, 24, 5, GOLD[4], 0, 6.3);
    arc(p, cx - 0.5, 24, 1.6, GOLD[5], 0, 6.3);
    for (let k = 0; k < 6; k++) p.line(cx - 0.5, 24, cx - 0.5 + Math.cos(k * 1.047) * 4.4, 24 + Math.sin(k * 1.047) * 4.4, GOLD[2]);
  }
  for (const x of [0, 15, 16, 31]) p.rect(x, 16, 1, 15, GOLD[2]);
  bar(p, 0, 16, TILE, 2);
  p.rect(0, 29, TILE, 2, GOLD[2]);
});
const railTop = full((p) => {
  p.rect(0, 0, TILE, TILE, BOTTLE[1]);
  p.rect(0, 4, TILE, 24, GOLD[3]);
  p.rect(0, 5, TILE, 2, GOLD[5]);
  p.rect(0, 25, TILE, 2, GOLD[1]);
});
/** Brüstung der Schalter und Fenster */
const sill = furn((p) => {
  glazed(p, BOTTLE, 2, 8, 5, 9626, 0, 18, TILE, 10);
  bar(p, 0, 16, TILE, 2);
  p.rect(0, 28, TILE, 3, NERO[1]);
});

// ---------------------------------------------------------------- Schalterhalle

/** Sockel: Flaschengrün, darin eine Raute aus Honig */
const hallDado = full((p) => {
  glazed(p, BOTTLE, 2, 8, 8, 9630, 0, 2, TILE, 22);
  bar(p, 0, 0, TILE, 2);
  for (const cx of [16]) for (let y = 4; y < 23; y++) {
    const b = 9 - Math.abs(y - 13);
    if (b > 0) p.rect(cx - b, y, b * 2, 1, b < 3 || Math.abs(y - 13) > 6 ? GOLD[4] : HONEY[y < 13 ? 4 : 3]);
  }
  for (let y = 9; y < 18; y++) {
    const b = 5 - Math.abs(y - 13);
    if (b > 0) p.rect(16 - b, y, b * 2, 1, BOTTLE[1]);
  }
  p.rect(0, 25, TILE, 6, NERO[1]);
  p.rect(0, 25, TILE, 1, GOLD[4]);
  p.rect(0, 28, TILE, 1, NERO[3]);
  line0(p);
});
/** Wand: Honigkacheln; pilaster: ein Bündel aus drei Stäben */
const hallWall = (kind: '' | 'pilaster' | 'sconce', upper = false): Pix =>
  full((p) => {
    glazed(p, HONEY, 3, 16, 8, upper ? 9634 : 9633);
    if (kind === '') {
      p.rect(0, 0, 1, TILE, HONEY[1]);
      return;
    }
    p.rect(7, 0, 18, TILE, BOTTLE[2]);
    for (let k = 0; k < 3; k++) {
      const x = 9 + k * 5;
      p.rect(x, 0, 4, TILE, IVORY[4]);
      p.rect(x, 0, 1, TILE, IVORY[5]);
      p.rect(x + 3, 0, 1, TILE, IVORY[2]);
    }
    p.rect(7, 0, 1, TILE, GOLD[4]);
    p.rect(24, 0, 1, TILE, GOLD[2]);
    if (kind === 'sconce') {
      for (let k = 0; k < 5; k++) p.rect(16 - 9 + k * 1.6, 7 + k * 3, 18 - k * 3.2, 3, PEARL[Math.min(4, 1 + k)]);
      p.rect(6, 6, 20, 2, GOLD[4]);
      p.rect(13, 21, 6, 7, GOLD[3]);
      p.rect(13, 21, 1, 7, GOLD[5]);
      p.rect(15, 28, 2, 3, GOLD[2]);
    }
  });
/** Bogenfenster hoch über der Halle, zwei Kacheln hoch: Milchglas in Grün und Honig, von hinten beleuchtet */
const arch = (upper: boolean): Pix => over(hallWall('', true), (p) => {
  const paint = (x: number, y: number): Col | undefined => {
    const dx = x - 15.5,
      dy = upper ? 31 - y : -1;
    const r = Math.hypot(dx, Math.max(0, dy));
    if (upper && r > 15.4) return undefined;
    if ((upper ? r : Math.abs(dx)) > 13) return GOLD[Math.abs(dx) > 14.4 ? 2 : 4];
    if (!upper && y > 28) return y === 29 ? GOLD[5] : GOLD[2];
    const a = upper ? Math.floor((Math.atan2(dy, dx) / Math.PI) * 9) : Math.floor((x - 2) / 4);
    const edge = upper ? Math.abs(((Math.atan2(dy, dx) / Math.PI) * 9) % 1) < 0.14 && r > 6 : (x - 2) % 7 === 0;
    if (edge || (upper && Math.abs(r - 6) < 0.6) || (!upper && y % 11 === 5)) return GOLD[2];
    if (upper && r < 6) return PEARL[3];
    return a & 1 ? JADEG[2 + (y & 8 ? 1 : 0)] : PEARL[2 + (y & 8 ? 1 : 0)];
  };
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const c = paint(x, y);
    if (c !== undefined) p.set(x, y, c);
  }
});
/** Fries: stilisierte Züge fahren um die Halle */
const frieze = full((p) => {
  p.rect(0, 0, TILE, TILE, BOTTLE[1]);
  bar(p, 0, 0, TILE, 2);
  for (let x = 0; x < TILE; x += 8) p.rect(x + 1, 4, 6, 2, HONEY[4]);
  // Stromlinienzug von der Seite, vier Kacheln wiederholen sich nahtlos: Wagen mit Fenstern
  p.rect(0, 11, TILE, 11, HONEY[3]);
  p.rect(0, 11, TILE, 1, HONEY[5]);
  p.rect(0, 18, TILE, 1, OX[4]);
  p.rect(0, 21, TILE, 1, HONEY[1]);
  for (let x = 2; x < TILE; x += 6) p.rect(x, 13, 4, 4, PEARL[3]);
  p.rect(0, 11, 1, 11, BOTTLE[0]);
  for (const x of [5, 11, 21, 27]) p.disc(x, 23, 2, 2, GOLD[2]);
  p.rect(0, 25, TILE, 1, GOLD[4]);
  bar(p, 0, 30, TILE, 2);
});
/** Lichtkehle unter der Kuppel */
const hallTop = full((p) => {
  for (const [y, h, c] of [
    [0, 6, 2],
    [6, 5, 4],
    [11, 5, 3],
  ]) {
    p.rect(0, y, TILE, h, HONEY[c]);
    p.rect(0, y, TILE, 1, GOLD[5]);
    p.rect(0, y + h - 1, TILE, 1, HONEY[1]);
  }
  for (let y = 16; y < 28; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(PEARL, 4.2 - (y - 16) / 3.4 + ((x ^ y) & 1 ? 0.2 : -0.2)));
  for (let x = 0; x < TILE; x += 8) p.rect(x, 16, 1, 12, GOLD[2]);
  bar(p, 0, 28, TILE, 4);
});
/** Kuppel: Glas in Jade zwischen Rippen aus Messing */
const dome = (kind: 0 | 1 | 'rib' | 'sun'): Pix =>
  full((p) => {
    if (kind === 'rib') {
      p.rect(0, 0, TILE, TILE, HONEY[3]);
      bevel(p, 0, 0, TILE, TILE, HONEY[5], HONEY[1]);
      p.rect(4, 4, 24, 24, BOTTLE[2]);
      bevel(p, 4, 4, 24, 24, GOLD[2], GOLD[4]);
      p.disc(16, 16, 8, 8, GOLD[3]);
      p.disc(16, 16, 6.4, 6.4, PEARL[3]);
      p.disc(16, 16, 3, 3, PEARL[4]);
      return;
    }
    if (kind === 'sun') {
      for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(PEARL, 2.6 + ((x + y) % 8 < 4 ? 0.8 : 0)));
      for (const o of [0, 16]) {
        p.rect(o, 0, 1, TILE, GOLD[3]);
        p.rect(0, o, TILE, 1, GOLD[3]);
      }
      return;
    }
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) pane(p, x * 16 + 1, y * 16 + 1, 15, 15, 7, kind ? JADEG : JADEG.slice(0, 4));
    for (const o of [0, 16]) {
      p.rect(o, 0, 1, TILE, GOLD[4]);
      p.rect(0, o, TILE, 1, GOLD[4]);
    }
    for (const a of [0, 16]) for (const b of [0, 16]) p.disc(a, b, 2, 2, GOLD[5]);
  });
const coffer = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, IVORY[4]);
    bevel(p, 0, 0, TILE, TILE, IVORY[5], IVORY[2]);
    p.rect(3, 3, 26, 26, HONEY[3]);
    bevel(p, 3, 3, 26, 26, IVORY[2], GOLD[4]);
    p.rect(6, 6, 20, 20, BOTTLE[2]);
    bevel(p, 6, 6, 20, 20, BOTTLE[0], GOLD[3]);
    if (lamp) for (let k = 0; k < 4; k++) p.rect(8 + k * 2, 8 + k * 2, 16 - k * 4, 16 - k * 4, k === 0 ? GOLD[3] : PEARL[1 + k]);
    else {
      for (let k = 0; k < 7; k++) {
        p.rect(16 - k, 9 + k, k * 2, 1, HONEY[k & 1 ? 2 : 4]);
        p.rect(16 - k, 22 - k, k * 2, 1, HONEY[k & 1 ? 2 : 4]);
      }
      p.rect(15, 15, 2, 2, GOLD[5]);
    }
  });
/** Terrazzo in Rauten: hell, grün, und schräg geteilt (die Ecke k ist hell) – dazwischen Fugen aus Messing */
const terrazzo = (R: Col[], base: number, chips: Col[], seed: number): Pix =>
  full((p) => {
    speckle(p, R, base, seed, 0.16);
    const rng = mulberry32(seed + 3);
    for (let k = 0; k < 70; k++) p.set(rng() * 32, rng() * 32, chips[Math.floor(rng() * chips.length)]);
  });
const light = terrazzo(IVORY, 4, [HONEY[3], HONEY[4], BOTTLE[4], IVORY[2], OX[4]], 9650);
const deep = terrazzo(BOTTLE, 2, [BOTTLE[4], HONEY[3], IVORY[3], BOTTLE[1]], 9651);
const honeyT = terrazzo(HONEY, 3, [HONEY[5], HONEY[1], IVORY[4], BOTTLE[3]], 9652);
const jointed = (q: Pix): Pix => {
  const p = new Pix(TILE, TILE);
  p.d.set(q.d);
  p.rect(0, 0, TILE, 1, GOLD[2]);
  p.rect(0, 0, 1, TILE, GOLD[2]);
  return p;
};
const split = (a: Pix, b: Pix, k: number): Pix => {
  const px = (q: Pix, x: number, y: number): Col => {
    const i = (y * TILE + x) * 4;
    return (q.d[i] << 16) | (q.d[i + 1] << 8) | q.d[i + 2];
  };
  return each((x, y) => {
    // k: 0 = Nordwest, 1 = Nordost, 2 = Südost, 3 = Südwest gehört zu `a`
    const d = k === 0 ? 31 - x - y : k === 1 ? x - y : k === 2 ? x + y - 31 : y - x;
    return Math.abs(d) < 1 ? GOLD[4] : px(d > 0 ? a : b, x, y);
  });
};

// ---------------------------------------------------------------- Querhalle

const conDado = full((p) => {
  glazed(p, IVORY, 4, 8, 8, 9660, 0, 0, TILE, 25);
  p.rect(0, 8, TILE, 3, BOTTLE[2]);
  p.rect(0, 8, TILE, 1, BOTTLE[4]);
  p.rect(0, 25, TILE, 6, BOTTLE[1]);
  p.rect(0, 25, TILE, 1, GOLD[4]);
  line0(p);
});
const conWall = (upper: boolean): Pix =>
  full((p) => {
    glazed(p, IVORY, 4, 16, 8, upper ? 9662 : 9661);
    if (!upper) return;
    p.rect(0, 14, TILE, 6, BOTTLE[2]);
    p.rect(0, 14, TILE, 1, GOLD[4]);
    p.rect(0, 19, TILE, 1, GOLD[2]);
    for (let x = 0; x < TILE; x += 8) {
      p.rect(x + 2, 16, 4, 2, HONEY[4]);
      p.set(x + 2, 16, HONEY[5]);
    }
  });
const skylight = (lit: boolean): Pix =>
  full((p) => {
    const L = lit ? JADEG : DUSK;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(L, 1.6 + ((x * 2 + y) % 19 < 4 ? 0.8 : 0) + (((x * 7 + y * 13) % 29) / 29) * 0.6));
    if (!lit) {
      const rng = mulberry32(9665);
      for (let k = 0; k < 5; k++) p.set(3 + rng() * 26, 3 + rng() * 26, GLOW[3]);
    }
    for (const o of [0, 11, 22]) {
      p.rect(o, 0, 1, TILE, STEELB[3]);
      p.rect(o + 1, 0, 1, TILE, STEELB[1]);
    }
    p.rect(0, 0, TILE, 2, STEELB[4]);
    p.rect(0, 2, TILE, 1, STEELB[1]);
    rivets(p, [
      [5, 0],
      [16, 0],
      [27, 0],
    ]);
  });
const conFloor = (alt: boolean): Pix =>
  full((p) => {
    speckle(p, alt ? HONEY : IVORY, alt ? 3 : 4, alt ? 9667 : 9666, 0.14);
    for (const [x, y] of [
      [0, 0],
      [16, 16],
    ]) {
      p.rect(x, y, 16, 16, alt ? BOTTLE[3] : HONEY[4]);
      speckle(p, alt ? BOTTLE : IVORY, 3, 9668, 0.16, x + 1, y + 1, 15, 15);
    }
    for (const o of [0, 16]) {
      p.rect(o, 0, 1, TILE, GOLD[2]);
      p.rect(0, o, TILE, 1, GOLD[2]);
    }
  });
const kiosk = furn((p) => {
  p.rect(0, 16, TILE, 16, BOTTLE[2]);
  for (let x = 0; x < TILE; x += 4) p.rect(x, 18, 1, 10, BOTTLE[x % 8 ? 1 : 4]);
  bar(p, 0, 16, TILE, 2);
  bar(p, 0, 27, TILE, 1);
  wing(p, 16, 23, 4);
  p.rect(0, 28, TILE, 3, NERO[1]);
});
/** Auslage: Zeitungen, Hefte, Zigarren */
const kioskTop = full((p) => {
  wood(p, MAPLE, 2, 9670, 0, 0, TILE, TILE, false);
  const rng = mulberry32(9671);
  for (let y = 1; y < 30; y += 10) for (let x = 1; x < 30; x += 8) {
    const R = [IVORY, OX, HONEY, BOTTLE, NAVY][Math.floor(rng() * 5)];
    p.rect(x, y, 7, 9, pick(R, 4));
    bevel(p, x, y, 7, 9, pick(R, 5), pick(R, 1));
    p.rect(x + 1, y + 2, 5, 1, pick(R, 1));
    p.rect(x + 2, y + 4, 3, 3, pick(R, 2));
  }
});

// ---------------------------------------------------------------- Wartesäle, Buffet

/** Dritte Klasse: geöltes Holz bis zur Schulter, darüber Kalkfarbe mit Schablonenband */
const third = (upper: boolean): Pix =>
  full((p) => {
    if (upper) {
      speckle(p, IVORY, 4, 9675, 0.05);
      p.rect(0, 3, TILE, 5, HONEY[3]);
      for (let x = 0; x < TILE; x += 8) p.rect(x + 1, 4, 3, 3, BOTTLE[2]);
      return;
    }
    speckle(p, IVORY, 4, 9676, 0.05);
    for (let x = 0; x < TILE; x += 8) wood(p, BOTTLE, 2, 9677 + x, x, 9, 7, 18);
    for (let x = 7; x < TILE; x += 8) p.rect(x, 9, 1, 18, BOTTLE[0]);
    p.rect(0, 7, TILE, 3, BOTTLE[4]);
    p.rect(0, 9, TILE, 1, BOTTLE[1]);
    p.rect(0, 26, TILE, 5, BOTTLE[1]);
    p.rect(0, 26, TILE, 1, BOTTLE[4]);
    line0(p);
  });
const thirdFloor = full((p) => {
  // sechseckige Fliesen, abgelaufen
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const row = Math.floor(y / 8),
      u = (x + (row & 1 ? 4 : 0)) % 8,
      v = y % 8;
    const edge = u === 0 || (v === 0 && u > 1 && u < 7) || (v === 1 && (u === 1 || u === 7));
    const dark = ((Math.floor((x + (row & 1 ? 4 : 0)) / 8) + row * 2) % 4) === 0;
    p.set(x, y, edge ? STONE[1] : pick(dark ? BOTTLE : IVORY, (dark ? 2 : 3) + ((x * 5 + y * 3) % 13 === 0 ? -1 : 0)));
  }
});
const slatBench = furn((p) => {
  p.rect(0, 16, TILE, 4, MAPLE[3]);
  p.rect(0, 16, TILE, 1, MAPLE[5]);
  for (let y = 20; y < 27; y += 3) {
    p.rect(0, y, TILE, 2, MAPLE[2]);
    p.rect(0, y, TILE, 1, MAPLE[4]);
  }
  for (const x of [2, 27]) {
    p.rect(x, 17, 3, 14, IRON[2]);
    p.rect(x, 17, 1, 14, IRON[4]);
  }
});
const slatBenchTop = full((p) => {
  p.rect(0, 0, TILE, TILE, MAPLE[0]);
  for (let y = 0; y < TILE; y += 5) {
    wood(p, MAPLE, 3, 9680 + y, 0, y, TILE, 4, false);
    p.rect(0, y, TILE, 1, MAPLE[5]);
  }
});
/** Erste Klasse: Wurzelholz in Feldern, darüber Seide; alt: ein Spiegel mit geätzten Strahlen */
const first = (kind: 0 | 1 | 'up' | 'top'): Pix =>
  full((p) => {
    if (kind === 'up') {
      silk(p, OX, 3, 9684);
      for (let y = 4; y < TILE; y += 8) for (let x = (y >> 3) & 1 ? 0 : 8; x < TILE; x += 16) wing(p, x + 0.5, y, 2.4);
      bar(p, 0, 30, TILE, 2);
      return;
    }
    if (kind === 'top') {
      p.rect(0, 0, TILE, 12, IVORY[4]);
      for (let k = 0; k < 3; k++) p.rect(0, k * 4, TILE, 1, IVORY[k === 0 ? 5 : 2]);
      for (let y = 12; y < 26; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(PEARL, 4 - (y - 12) / 4.4 + ((x ^ y) & 1 ? 0.2 : -0.2)));
      for (let x = 0; x < TILE; x += 16) p.rect(x, 12, 2, 14, GOLD[3]);
      bar(p, 0, 26, TILE, 3);
      silk(p, OX, 3, 9685, 0, 29, TILE, 3);
      return;
    }
    burl(p, 3, 9686 + kind);
    if (kind === 1) {
      p.rect(5, 1, 22, 22, GOLD[4]);
      for (let y = 2; y < 22; y++) for (let x = 6; x < 26; x++) p.set(x, y, SILVER[(x + y) % 15 < 3 ? 4 : (x + y) % 15 < 5 ? 3 : 2]);
      for (let k = 0; k < 7; k++) p.line(16, 21, 16 + Math.cos((k / 6) * Math.PI) * 9, 21 - Math.sin((k / 6) * Math.PI) * 17, SILVER[5]);
    } else {
      bevel(p, 2, 2, 28, 21, BURL[5], BURL[0]);
      p.rect(4, 4, 24, 1, GOLD[3]);
      p.rect(4, 20, 24, 1, GOLD[3]);
      p.rect(4, 4, 1, 17, GOLD[4]);
      p.rect(27, 4, 1, 17, GOLD[2]);
    }
    p.rect(0, 25, TILE, 6, NERO[1]);
    bar(p, 0, 24, TILE, 2);
    line0(p);
  });
const firstFloor = full((p) => {
  speckle(p, OX, 2, 9690, 0.14);
  for (const [cx, cy] of [
    [0, 0],
    [32, 0],
    [0, 32],
    [32, 32],
    [16, 16],
  ]) for (const r of [13, 10]) arc(p, cx, cy, r, r === 13 ? HONEY[3] : BOTTLE[3], 0, 6.3);
  wing(p, 16, 16, 4.4);
});
const leather = furn((p) => {
  p.rect(0, 16, TILE, 15, OX[1]);
  p.rect(0, 16, TILE, 9, OX[3]);
  p.rect(0, 16, TILE, 1, OX[5]);
  for (let x = 0; x < TILE; x += 8) {
    p.rect(x, 17, 1, 8, OX[1]);
    p.rect(x + 1, 17, 1, 8, OX[4]);
    p.set(x + 4, 20, GOLD[4]);
  }
  p.rect(0, 25, TILE, 1, OX[0]);
  p.rect(0, 28, TILE, 3, GOLD[2]);
  p.rect(0, 28, TILE, 1, GOLD[5]);
});
const leatherTop = full((p) => {
  silk(p, OX, 3, 9692);
  for (let y = 0; y < TILE; y += 8) for (let x = (y >> 3) & 1 ? 0 : 4; x < TILE; x += 8) {
    p.set(x, y + 4, GOLD[4]);
    p.set(x + 1, y + 5, OX[1]);
  }
  bevel(p, 0, 0, TILE, TILE, OX[5], OX[1]);
});
/** Buffet: Spiegelglas und Chrom über mintgrünen Kacheln */
const buffet = (upper: boolean): Pix =>
  full((p) => {
    if (upper) {
      silk(p, IVORY, 4, 9694);
      for (let k = 0; k < 3; k++) p.rect(0, 6 + k * 5, TILE, 2, [OX[4], HONEY[4], BOTTLE[4]][k]);
      return;
    }
    glazed(p, IVORY, 4, 8, 8, 9695);
    p.rect(0, 0, TILE, 2, CHROME[5]);
    p.rect(0, 2, TILE, 1, CHROME[2]);
    p.rect(0, 14, TILE, 6, OX[3]);
    for (let x = 0; x < TILE; x += 8) p.rect(x + 2, 16, 4, 2, HONEY[4]);
    p.rect(0, 26, TILE, 5, OX[2]);
    p.rect(0, 26, TILE, 1, CHROME[5]);
    line0(p);
  });
const buffetFloor = (alt: boolean): Pix => full((p) => {
  marble(p, alt ? OX : IVORY, alt ? 3 : 4, alt ? 9697 : 9696, alt ? [OX[1], OX[5], HONEY[3]] : [IVORY[2], IVORY[5], HONEY[3]], 2);
  p.rect(0, 0, TILE, 1, alt ? OX[1] : IVORY[2]);
  p.rect(0, 0, 1, TILE, alt ? OX[1] : IVORY[2]);
});
const counter = furn((p) => {
  p.rect(0, 16, TILE, 15, OX[2]);
  for (let k = 0; k < 4; k++) {
    p.rect(0, 18 + k * 3, TILE, 2, k & 1 ? CHROME[4] : CHROME[5]);
    p.rect(0, 20 + k * 3, TILE, 1, CHROME[1]);
  }
  for (const x of [0, 16]) p.rect(x, 17, 2, 13, OX[4]);
  bar(p, 0, 16, TILE, 2);
});
const counterTop = full((p) => {
  marble(p, NERO, 2, 9698, [BOTTLE[2], BOTTLE[4], GOLD[3]], 3);
  bevel(p, 0, 0, TILE, TILE, CHROME[5], CHROME[2]);
});
/** Vitrine mit Kuchen, von innen beleuchtet */
const cakes = furn((p) => {
  p.rect(0, 16, TILE, 15, CHROME[2]);
  p.rect(1, 18, 30, 10, GLOW[2]);
  for (let x = 2; x < 30; x += 7) {
    p.rect(x, 24, 6, 3, [OX[4], HONEY[4], IVORY[5], BOTTLE[4]][(x >> 3) & 3]);
    p.rect(x, 23, 6, 1, IVORY[5]);
    p.set(x + 3, 22, OX[5]);
  }
  p.rect(1, 27, 30, 1, CHROME[5]);
  p.rect(0, 16, TILE, 2, CHROME[5]);
  p.rect(15, 18, 1, 10, CHROME[4]);
});
const cakesTop = full((p) => {
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(GLOW, (x + y) % 17 < 4 ? 3 : 2));
  for (const [x, y, R] of [
    [8, 9, OX],
    [23, 8, HONEY],
    [9, 23, IVORY],
    [23, 24, BOTTLE],
  ] as [number, number, Col[]][]) {
    p.disc(x, y, 6, 6, IVORY[5]);
    p.disc(x, y, 5, 5, R[4]);
    p.disc(x, y, 2, 2, R[2]);
    for (let k = 0; k < 6; k++) p.set(x + Math.cos(k * 1.05) * 3.6, y + Math.sin(k * 1.05) * 3.6, IVORY[5]);
  }
  bevel(p, 0, 0, TILE, TILE, CHROME[6], CHROME[3]);
});

// ---------------------------------------------------------------- Gepäck, Schließfächer, Büros

const luggage = (upper: boolean): Pix =>
  full((p) => {
    glazed(p, upper ? IVORY : HONEY, 3, 16, 8, upper ? 9701 : 9700);
    if (upper) {
      p.rect(0, 0, TILE, 3, IRON[2]);
      p.rect(0, 0, TILE, 1, IRON[4]);
      return;
    }
    p.rect(0, 12, TILE, 4, BOTTLE[2]);
    p.rect(0, 12, TILE, 1, BOTTLE[4]);
    p.rect(0, 26, TILE, 5, IRON[1]);
    for (let x = 0; x < TILE; x++) if ((x >> 2) & 1) p.rect(x, 27, 1, 3, HONEY[4]);
    line0(p);
  });
const luggageFloor = full((p) => {
  // Hirnholzpflaster: Klötzchen, blank gewetzt
  const rng = mulberry32(9702);
  for (let y = 0; y < TILE; y += 4) for (let x = (y >> 2) & 1 ? -4 : 0; x < TILE; x += 8) {
    const c = 2 + (rng() < 0.3 ? 1 : 0) - (rng() < 0.3 ? 1 : 0);
    p.rect(x, y, 8, 4, WALN[c]);
    p.rect(x, y, 8, 1, WALN[c + 1]);
    p.rect(x + 7, y, 1, 4, WALN[0]);
    p.rect(x, y + 3, 8, 1, WALN[0]);
  }
});
/** Regal voller Koffer; upper: das obere Fach */
const rack = (seed: number): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, INK);
    const rng = mulberry32(seed);
    const kinds = [BURL, OX, BOTTLE, NAVY, MAPLE, STONE];
    for (const y0 of [2, 17]) {
      let x = 2;
      while (x < 27) {
        const w = 6 + Math.floor(rng() * 8),
          h = 7 + Math.floor(rng() * 6);
        const W = Math.min(w, 30 - x);
        const R = kinds[Math.floor(rng() * kinds.length)];
        p.rect(x, y0 + 13 - h, W, h, pick(R, 3));
        bevel(p, x, y0 + 13 - h, W, h, pick(R, 4), pick(R, 1));
        if (W > 7) {
          p.rect(x + 2, y0 + 13 - h, 1, h, pick(R, 1));
          p.rect(x + W - 3, y0 + 13 - h, 1, h, pick(R, 1));
          p.rect(x + W / 2 - 1, y0 + 15 - h, 3, 2, GOLD[4]);
          if (rng() < 0.6) p.rect(x + 4, y0 + 17 - h, 3, 3, [OX[5], HONEY[4], IVORY[5]][Math.floor(rng() * 3)]);
        }
        x += W + 1;
      }
      p.rect(0, y0 + 13, TILE, 2, WALN[3]);
      p.rect(0, y0 + 13, TILE, 1, WALN[5]);
    }
    for (const x of [0, 30]) {
      p.rect(x, 0, 2, TILE, WALN[3]);
      p.rect(x, 0, 1, TILE, WALN[4]);
    }
  });
const belt = furn((p) => {
  p.rect(0, 16, TILE, 15, IRON[2]);
  p.rect(0, 16, TILE, 2, IRON[5]);
  for (let x = 4; x < TILE; x += 8) {
    p.disc(x, 21, 2.6, 2.6, IRON[4]);
    p.disc(x, 21, 1, 1, IRON[0]);
  }
  for (const x of [1, 28]) p.rect(x, 24, 3, 7, HONEY[3]);
});
const beltTop = full((p) => {
  p.rect(0, 0, TILE, TILE, IRON[3]);
  p.rect(0, 3, TILE, 26, NERO[1]);
  for (let x = 0; x < TILE; x += 8) {
    p.rect(x, 3, 1, 26, NERO[3]);
    p.rect(x + 1, 3, 1, 26, NERO[0]);
  }
  p.rect(0, 2, TILE, 1, IRON[5]);
  p.rect(0, 29, TILE, 1, IRON[5]);
});
/** Schließfächer: Messingtüren mit Nummern */
const locker = (seed: number): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, BOTTLE[1]);
    const rng = mulberry32(seed);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      const X = x * 16 + 1,
        Y = y * 15 + 1;
      silk(p, BOTTLE, 3, seed + x + y * 2, X, Y, 14, 13);
      bevel(p, X, Y, 14, 13, BOTTLE[5], BOTTLE[0]);
      p.rect(X + 2, Y + 2, 7, 5, HONEY[4]);
      p.rect(X + 3, Y + 3, 1 + rng() * 2, 3, NERO[0]);
      p.rect(X + 6, Y + 3, 2, 3, NERO[0]);
      p.disc(X + 11, Y + 9, 1.4, 1.4, GOLD[5]);
      if (rng() < 0.3) p.rect(X + 10, Y + 3, 2, 2, REDL[1]);
      else p.rect(X + 10, Y + 3, 2, 2, GREENL[1]);
    }
    line0(p);
  });
/** Kassenraum: Fahrkarten in Fächern bis unter die Decke */
const tickets = (upper: boolean): Pix =>
  full((p) => {
    wood(p, WALN, 2, upper ? 9711 : 9710);
    if (upper) {
      silk(p, IVORY, 4, 9712, 0, 0, TILE, 24);
      p.rect(0, 24, TILE, 2, WALN[4]);
      return;
    }
    const rng = mulberry32(9713);
    for (let y = 1; y < 24; y += 6) for (let x = 1; x < 30; x += 5) {
      p.rect(x, y, 4, 5, WALN[0]);
      const R = [HONEY, OX, BOTTLE, IVORY][Math.floor(rng() * 4)];
      const h = 1 + Math.floor(rng() * 4);
      p.rect(x, y + 5 - h, 4, h, pick(R, 4));
      p.rect(x, y + 5 - h, 4, 1, pick(R, 5));
    }
    p.rect(0, 25, TILE, 6, WALN[3]);
    p.rect(0, 25, TILE, 1, GOLD[4]);
    line0(p);
  });
/** Reisebüro: Plakate ferner Orte – Pyramiden, Palmen, Berge, ein Dampfer */
const poster = (k: number): Pix =>
  full((p) => {
    silk(p, IVORY, 4, 9716);
    p.rect(4, 1, 24, 23, NERO[1]);
    const sky = [
      ['#1a4a7a', '#3f8ab8', '#8fcbd8', '#f6dc9a'],
      ['#7a2a3a', '#c4553a', '#ec9a4a', '#fbd98a'],
      ['#123a5a', '#1f6a8a', '#58a8b0', '#dceed8'],
    ].map((c) => ramp(...c))[k];
    for (let y = 2; y < 23; y++) p.rect(5, y, 22, 1, pick(sky, (y - 2) / 6));
    if (k === 0) {
      p.disc(21, 7, 3, 3, HONEY[5]);
      for (let y = 10; y < 19; y++) {
        p.rect(13 - (y - 10), y, (y - 10) + 1, 1, HONEY[4]);
        p.rect(14, y, y - 9, 1, HONEY[2]);
      }
      p.rect(5, 18, 22, 5, HONEY[3]);
    } else if (k === 1) {
      p.disc(16, 13, 6, 6, HONEY[5]);
      p.rect(5, 16, 22, 7, ramp('#1a4a5a')[0]);
      for (let y = 16; y < 22; y += 2) p.rect(12 + (y & 2), y, 8, 1, HONEY[4]);
      p.line(8, 23, 10, 8, BOTTLE[0]);
      for (let a = 0; a < 5; a++) p.line(10, 8, 10 + Math.cos(a * 0.8 - 0.4) * 6, 8 + Math.sin(a * 0.8 - 0.4) * 4 - 1, BOTTLE[2]);
    } else {
      p.tri(6, 19, 14, 5, 22, 19, STONE[4]);
      p.tri(11, 10, 14, 5, 17, 10, IVORY[5]);
      p.tri(15, 19, 22, 9, 27, 19, STONE[3]);
      p.rect(5, 18, 22, 5, BOTTLE[3]);
      p.rect(5, 20, 22, 1, OX[4]);
    }
    bevel(p, 4, 1, 24, 23, GOLD[5], GOLD[2]);
    p.rect(0, 26, TILE, 5, BOTTLE[2]);
    p.rect(0, 26, TILE, 1, GOLD[4]);
    line0(p);
  });
/** Telegrafenamt: grüner Marmor, Wanduhren für alle Städte (Lampen: laufende Leitungen) */
const wire = (upper: boolean): Pix =>
  full((p) => {
    marble(p, BOTTLE, 2, upper ? 9721 : 9720, [BOTTLE[1], BOTTLE[4], GOLD[3]], 3);
    if (upper) {
      bar(p, 0, 26, TILE, 2);
      return;
    }
    for (let x = 4; x < TILE; x += 8) {
      p.rect(x, 3, 1, 20, GOLD[2]);
      p.disc(x, 6 + ((x * 7) % 11), 2, 2, IVORY[5]);
      p.set(x, 18, x % 16 === 4 ? GREENL[1] : REDL[1]);
    }
    p.rect(0, 25, TILE, 6, NERO[1]);
    bar(p, 0, 24, TILE, 2);
    line0(p);
  });
/** Modellbahn: Kasten aus Nussbaum – oben eine Landschaft (0 Wiese mit Dorf, 1 Berg mit Tunnel, 2 See) */
const modelSide = furn((p) => {
  burl(p, 3, 9725, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 2);
  bevel(p, 2, 20, 28, 9, BURL[5], BURL[0]);
  p.rect(13, 23, 6, 3, GOLD[4]);
});
const modelTop = (k: number): Pix =>
  full((p) => {
    const G = ramp('#23481f', '#33652a', '#4a8237', '#6fa04a');
    const n = tileNoise(9726 + k, 4, 4);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(G, n((x + 0.5) / TILE, (y + 0.5) / TILE) * 4));
    if (k === 0) {
      for (const [x, y, c] of [
        [9, 9, 4],
        [17, 12, 3],
        [11, 19, 4],
        [21, 20, 3],
      ]) {
        p.rect(x, y, 5, 4, SIGNAL[c]);
        p.rect(x, y + 4, 5, 2, IVORY[5]);
        p.set(x + 1, y + 5, BULB[1]);
        p.set(x + 3, y + 5, BULB[1]);
      }
      p.line(0, 17, 31, 16, MAPLE[4]);
    } else if (k === 1) {
      p.disc(16, 16, 12, 11, STONE[2]);
      p.disc(15, 14, 8, 7, STONE[4]);
      p.disc(14, 12, 4, 3, IVORY[5]);
    } else {
      p.disc(16, 16, 12, 9, NAVY[3]);
      p.disc(16, 16, 10, 7, ramp('#2f7a94')[0]);
      p.rect(12, 13, 5, 1, IVORY[5]);
    }
  });

// ---------------------------------------------------------------- Bahnsteighalle

/** Bahnsteig: Platten mit Noppen; edge: weiße Kante und gelber Strich (0 = Nord-, 1 = Südkante) */
const platform = (alt: boolean, edge = -1): Pix =>
  full((p) => {
    speckle(p, STONE, alt ? 4 : 5, alt ? 9731 : 9730, 0.12);
    for (const o of [0, 16]) {
      p.rect(o, 0, 1, TILE, STONE[2]);
      p.rect(0, o, TILE, 1, STONE[2]);
    }
    if (edge < 0) {
      for (const [x, y] of [
        [8, 8],
        [24, 24],
      ]) p.rect(x - 1, y - 1, 3, 3, alt ? BOTTLE[3] : HONEY[3]);
      return;
    }
    const y0 = edge ? 21 : 0;
    p.rect(0, y0, TILE, 11, IVORY[4]);
    for (let y = 0; y < 11; y += 3) for (let x = (y & 1) * 2; x < TILE; x += 4) p.set(x, y0 + y, IVORY[2]);
    p.rect(0, edge ? 14 : 15, TILE, 3, HONEY[4]);
    p.rect(0, edge ? 14 : 17, TILE, 1, HONEY[2]);
    p.rect(0, edge ? 31 : 0, TILE, 1, IVORY[5]);
  });
const platformFace = full((p) => {
  tiles(p, IVORY, 3, 16, 8, 9733, 0, 0, TILE, TILE, true);
  p.rect(0, 0, TILE, 4, IVORY[5]);
  p.rect(0, 4, TILE, 1, STONE[0]);
  const n = tileNoise(9734, 5, 3);
  for (let y = 8; y < TILE; y++) for (let x = 0; x < TILE; x++) if (n(x / TILE, y / TILE) * (y / 28) > 0.42) p.set(x, y, BALLAST[y > 22 ? 0 : 1]);
});
const ballast = (kind: 'bed' | 'rail'): Pix =>
  full((p) => {
    const rng = mulberry32(9736);
    p.rect(0, 0, TILE, TILE, BALLAST[1]);
    for (let k = 0; k < 190; k++) {
      const x = rng() * 32,
        y = rng() * 32,
        c = 2 + Math.floor(rng() * 3);
      p.rect(x, y, 2, 2, BALLAST[c]);
      p.set(x, y, BALLAST[c + 1]);
    }
    if (kind === 'bed') return;
    // zwei Schwellen je Feld, darüber die Schiene (entlang x)
    for (const x of [3, 19]) {
      wood(p, WALN, 1, 9737 + x, x, 0, 9, TILE);
      p.rect(x, 0, 1, TILE, WALN[3]);
      p.rect(x + 8, 0, 1, TILE, WALN[0]);
      p.rect(x + 1, 11, 7, 10, IRON[2]);
      rivets(p, [
        [x + 2, 12],
        [x + 5, 12],
        [x + 2, 18],
        [x + 5, 18],
      ], IRON);
    }
    p.rect(0, 13, TILE, 6, INK);
    p.rect(0, 13, TILE, 1, IRON[2]);
    p.rect(0, 14, TILE, 3, SILVER[3]);
    p.rect(0, 14, TILE, 1, SILVER[5]);
    p.rect(0, 17, TILE, 1, IRON[3]);
  });
/** Wand der Halle: weiße Kacheln mit dem Namen des Bahnhofs in Grün, darüber Backstein zwischen Stahl */
const platWall = (kind: 'low' | 'name' | 'up' | 'top'): Pix =>
  full((p) => {
    if (kind === 'low' || kind === 'name') {
      glazed(p, IVORY, 4, 8, 8, 9740, 0, 0, TILE, 27);
      p.rect(0, 3, TILE, kind === 'name' ? 13 : 3, BOTTLE[2]);
      p.rect(0, 2, TILE, 1, GOLD[4]);
      p.rect(0, kind === 'name' ? 16 : 6, TILE, 1, GOLD[4]);
      if (kind === 'name') write(p, 'ZENIT', 1.5, 6, IVORY[5]);
      p.rect(0, 26, TILE, 5, BOTTLE[1]);
      line0(p);
      return;
    }
    if (kind === 'up') {
      tiles(p, BRICK, 3, 8, 4, 9741, 0, 0, TILE, TILE, true);
      return;
    }
    tiles(p, BRICK, 3, 8, 4, 9742, 0, 0, TILE, TILE, true);
    plate(p, STEELB, 3, 9743, 0, 10, TILE, 12);
    p.rect(0, 10, TILE, 1, STEELB[5]);
    p.rect(0, 21, TILE, 1, STEELB[0]);
    for (let x = 2; x < TILE; x += 8) rivets(p, [
      [x, 12],
      [x, 18],
    ]);
    for (let x = 0; x < 16; x++) {
      p.rect(x, 22 + Math.abs(8 - x) * 0.6, 1, 2, STEELB[4]);
      p.rect(x + 16, 22 + Math.abs(8 - x) * 0.6, 1, 2, STEELB[4]);
    }
  });
/** Dach der Halle: Glas zwischen Sprossen, genietete Binder, Lampen darin */
const vault = (kind: 'glass' | 'rib' | 'lamp'): Pix =>
  full((p) => {
    if (kind === 'glass') {
      for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(DUSK, 2 + ((x + y * 2) % 21 < 5 ? 1 : 0) + (((x * 11 + y * 7) % 23) / 23) * 0.8));
      const rng = mulberry32(9745);
      for (let k = 0; k < 4; k++) p.set(2 + rng() * 28, 2 + rng() * 28, GLOW[3]);
      for (const o of [0, 8, 16, 24]) {
        p.rect(o, 0, 1, TILE, STEELB[4]);
        p.rect(o + 1, 0, 1, TILE, STEELB[1]);
      }
      p.rect(0, 0, TILE, 1, STEELB[4]);
      p.rect(0, 16, TILE, 1, STEELB[3]);
      return;
    }
    plate(p, STEELB, 3, 9746);
    p.rect(4, 0, 24, TILE, STEELB[2]);
    for (let y = -16; y < 48; y += 16) for (let k = 0; k < 16; k++) {
      p.rect(6 + k * 1.3, y + k, 2, 2, STEELB[4]);
      p.rect(25 - k * 1.3, y + k, 2, 2, STEELB[4]);
    }
    for (const x of [0, 28]) {
      p.rect(x, 0, 4, TILE, STEELB[3]);
      p.rect(x, 0, 1, TILE, STEELB[5]);
      p.rect(x + 3, 0, 1, TILE, STEELB[1]);
      for (let y = 3; y < TILE; y += 8) rivets(p, [[x + 1, y]]);
    }
    if (kind === 'lamp') {
      p.disc(16, 16, 11, 11, STEELB[1]);
      p.disc(16, 16, 10, 10, GOLD[3]);
      p.disc(16, 16, 8.4, 8.4, PEARL[2]);
      p.disc(16, 16, 6.4, 6.4, PEARL[3]);
      p.disc(16, 16, 4, 4, PEARL[4]);
    }
  });
/** Genietete Stütze; das Kapitell trägt eine Blüte aus Blech */
const pillar = (kind: 'base' | 'shaft' | 'cap'): Pix =>
  full((p) => {
    for (let x = 0; x < TILE; x++) {
      const u = x & 15;
      p.rect(x, 0, 1, TILE, STEELB[u < 2 ? 4 : u > 13 ? 1 : 2 + (u < 6 ? 1 : 0)]);
    }
    for (let y = 3; y < TILE; y += 6) rivets(p, [
      [3, y],
      [11, y],
      [19, y],
      [27, y],
    ]);
    if (kind === 'base') {
      p.rect(0, 16, TILE, 15, HONEY[3]);
      for (let y = 16; y < 31; y++) for (let x = 0; x < TILE; x++) if ((x + y) % 12 < 6) p.set(x, y, NERO[1]);
      bar(p, 0, 14, TILE, 2);
      line0(p);
    } else if (kind === 'cap') {
      for (let x = 0; x < TILE; x += 16) fan(p, x + 8, 26, 9, 7, GOLD, [STEELB[0], STEELB[1], STEELB[2], STEELB[3], STEELB[4]]);
      bar(p, 0, 26, TILE, 2);
      bar(p, 0, 0, TILE, 2);
    }
  });
/** Tunnelmund: Quader im Bogen; das Dunkel dahinter */
const portal = (upper: boolean): Pix =>
  full((p) => {
    tiles(p, STONE, 4, 16, 10, upper ? 9751 : 9750, 0, 0, TILE, TILE, true);
    if (upper) {
      bar(p, 0, 12, TILE, 2);
      wing(p, 16, 22, 6);
    }
  });
const tunnel = full((p) => {
  const n = tileNoise(9752, 4, 4);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, n(x / TILE, y / TILE) > 0.6 ? 0x0a0c12 : 0x06070b);
});

// ---------------------------------------------------------------- Werkstatt, Umformerwerk, Stellwerk

const shed = (kind: 'low' | 'up' | 'win'): Pix =>
  full((p) => {
    tiles(p, BRICK, kind === 'low' ? 3 : 4, 8, 4, 9755 + kind.length, 0, 0, TILE, TILE, true);
    if (kind === 'low') {
      p.rect(0, 0, TILE, 14, BOTTLE[2]);
      speckle(p, BOTTLE, 2, 9757, 0.1, 0, 0, TILE, 14);
      p.rect(0, 14, TILE, 1, HONEY[4]);
      p.rect(0, 27, TILE, 4, IRON[1]);
      line0(p);
    } else if (kind === 'win') {
      for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) p.set(x, y, pick(DUSK, 2 + ((x >> 2) * 3 + (y >> 2) * 5) % 3 * 0.7));
      for (let k = 2; k < 30; k += 7) {
        p.rect(k, 2, 1, 28, IRON[3]);
        p.rect(2, k, 28, 1, IRON[3]);
      }
      p.rect(9, 9, 7, 7, GLOW[1]);
      bevel(p, 1, 1, 30, 30, IRON[5], IRON[2]);
    }
  });
const shedFloor = full((p) => {
  const n = tileNoise(9760, 3, 3);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(STONE, 3 + (n(x / TILE, y / TILE) > 0.62 ? -1 : 0) + ((x * 7 + y * 5) % 31 === 0 ? 1 : 0)));
  p.rect(0, 0, TILE, 1, STONE[1]);
  p.rect(0, 0, 1, TILE, STONE[1]);
});
const pitWall = full((p) => {
  tiles(p, IVORY, 2, 16, 8, 9761, 0, 0, TILE, TILE, true);
  p.rect(0, 0, TILE, 4, HONEY[4]);
  for (let x = 0; x < TILE; x++) if ((x >> 2) & 1) p.rect(x, 0, 1, 4, NERO[1]);
  const n = tileNoise(9762, 4, 4);
  for (let y = 5; y < TILE; y++) for (let x = 0; x < TILE; x++) if (n(x / TILE, y / TILE) > 0.66) p.set(x, y, WALN[1]);
});
const workbench = furn((p) => {
  wood(p, MAPLE, 2, 9764, 0, 16, TILE, 4, false);
  p.rect(0, 16, TILE, 1, MAPLE[4]);
  p.rect(0, 20, TILE, 11, IRON[1]);
  for (const x of [1, 17]) {
    p.rect(x, 21, 14, 4, SIGNAL[2]);
    bevel(p, x, 21, 14, 4, SIGNAL[4], SIGNAL[1]);
    p.rect(x, 26, 14, 4, SIGNAL[2]);
    bevel(p, x, 26, 14, 4, SIGNAL[4], SIGNAL[1]);
    p.rect(x + 5, 22, 4, 1, SILVER[4]);
    p.rect(x + 5, 27, 4, 1, SILVER[4]);
  }
});
const workbenchTop = full((p) => {
  wood(p, MAPLE, 2, 9765, 0, 0, TILE, TILE, false);
  p.capsule(5, 6, 18, 9, 1.4, 1.4, SILVER);
  p.disc(4.5, 6, 2.6, 2.6, SILVER[4]);
  p.capsule(20, 22, 28, 14, 1.2, 1.2, IRON);
  p.rect(26, 11, 5, 4, SILVER[3]);
  p.disc(9, 21, 4, 4, IRON[3]);
  p.disc(9, 21, 1.6, 1.6, MAPLE[1]);
  for (let k = 0; k < 7; k++) p.set(9 + Math.cos(k * 0.9) * 4.6, 21 + Math.sin(k * 0.9) * 4.6, IRON[4]);
  bevel(p, 0, 0, TILE, TILE, MAPLE[4], MAPLE[1]);
});
/** Alte Lokomotive: Kessel in Grün mit Messingbändern; unten Räder */
const boiler = (kind: 'low' | 'high' | 'top'): Pix =>
  full((p) => {
    if (kind === 'low') {
      p.rect(0, 0, TILE, TILE, IRON[0]);
      p.disc(16, 14, 14, 14, SIGNAL[2]);
      p.disc(16, 14, 12, 12, SIGNAL[3]);
      p.disc(16, 14, 10, 10, IRON[0]);
      for (let k = 0; k < 10; k++) p.line(16, 14, 16 + Math.cos(k * 0.6283) * 11, 14 + Math.sin(k * 0.6283) * 11, SIGNAL[3]);
      p.disc(16, 14, 3.4, 3.4, SIGNAL[4]);
      p.disc(16, 14, 1.4, 1.4, SILVER[4]);
      p.rect(0, 13, TILE, 3, SILVER[3]);
      p.rect(0, 13, TILE, 1, SILVER[5]);
      p.rect(0, 29, TILE, 2, SILVER[2]);
      line0(p);
      return;
    }
    if (kind === 'top') {
      for (let y = 0; y < TILE; y++) p.rect(0, y, TILE, 1, BOTTLE[1 + Math.round(Math.sin(((y + 0.5) / 32) * Math.PI) * 3)]);
      p.rect(0, 0, 3, TILE, GOLD[3]);
      p.rect(0, 0, 1, TILE, GOLD[5]);
      return;
    }
    for (let y = 0; y < TILE; y++) p.rect(0, y, TILE, 1, BOTTLE[Math.round(4 - (y / 32) * 3.4)]);
    p.rect(0, 0, 3, TILE, GOLD[3]);
    p.rect(0, 0, 1, TILE, GOLD[5]);
    p.rect(0, 5, TILE, 1, BOTTLE[5]);
    for (let x = 6; x < TILE; x += 8) p.set(x, 26, GOLD[4]);
    p.rect(0, 28, TILE, 4, SIGNAL[2]);
    p.rect(0, 28, TILE, 1, GOLD[4]);
  });
const shedCeil = (lamp: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) p.rect(0, y, TILE, 1, IRON[y % 4 === 0 ? 4 : y % 4 === 1 ? 3 : 2]);
    p.rect(0, 0, 5, TILE, STEELB[3]);
    p.rect(0, 0, 1, TILE, STEELB[5]);
    p.rect(4, 0, 1, TILE, STEELB[0]);
    for (let y = 2; y < TILE; y += 8) rivets(p, [[1, y]]);
    if (lamp) {
      p.disc(18, 16, 11, 11, BOTTLE[2]);
      p.disc(18, 16, 9, 9, PEARL[2]);
      p.disc(18, 16, 6, 6, PEARL[4]);
    }
  });
/** Umformerwerk: weiße Kacheln, Schalttafeln aus Marmor mit Messern und Zeigern */
const converter = (kind: 'low' | 'up' | 'gear'): Pix =>
  full((p) => {
    glazed(p, SILVER, 4, 8, 8, 9770 + kind.length, 0, 0, TILE, kind === 'up' ? TILE : 27);
    if (kind === 'up') {
      p.rect(0, 20, TILE, 3, STEELB[3]);
      return;
    }
    if (kind === 'gear') {
      marble(p, NERO, 2, 9773, [STONE[3], STONE[4], STONE[5]], 3, 1, 0, 30, 26);
      bevel(p, 1, 0, 30, 26, GOLD[4], GOLD[1]);
      for (const x of [8, 23]) {
        p.disc(x, 7, 5, 5, GOLD[4]);
        p.disc(x, 7, 4, 4, IVORY[5]);
        p.line(x, 9, x + (x > 16 ? 2 : -2), 5, SIGNAL[3]);
      }
      for (const x of [5, 11, 20, 26]) {
        p.rect(x, 15, 2, 8, GOLD[3]);
        p.rect(x, 15, 1, 8, GOLD[5]);
        p.rect(x - 1, 13 + (x % 3), 4, 2, NERO[4]);
      }
      p.set(16, 13, REDL[1]);
      p.set(15, 13, REDL[1]);
    }
    p.rect(0, 26, TILE, 5, STEELB[2]);
    p.rect(0, 26, TILE, 1, STEELB[5]);
    line0(p);
  });
/** Gleichrichter: im Schrank ein Glaskolben, in dem Quecksilber brennt */
const rectifier = full((p) => {
  plate(p, STEELB, 2, 9775);
  bevel(p, 0, 0, TILE, TILE, STEELB[5], STEELB[0]);
  p.rect(4, 3, 24, 24, INK);
  for (let y = 3; y < 27; y++) for (let x = 4; x < 28; x++) {
    const d = Math.hypot((x - 15.5) / 9, (y - 13) / 8.5);
    if (d < 1) p.set(x, y, pick(MERC, 2.5 - d * 2.3 + ((x * 3 + y * 5) % 7 === 0 ? 0.6 : 0)));
  }
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) p.rect(15 + s * (7 + k * 0.6), 16 - k * 1.6, 2, 2, MERC[k > 5 ? 2 : 1]);
  p.disc(15.5, 23, 3, 2, MERC[2]);
  bevel(p, 3, 2, 26, 26, GOLD[4], GOLD[1]);
  p.rect(24, 28, 4, 2, REDL[1]);
  line0(p);
});
const rectifierTop = full((p) => {
  plate(p, STEELB, 3, 9776);
  for (const [x, y] of [
    [8, 8],
    [24, 8],
    [8, 24],
    [24, 24],
  ]) {
    p.disc(x, y, 4, 4, IVORY[3]);
    p.disc(x, y, 3, 3, IVORY[5]);
    p.disc(x, y, 1, 1, GOLD[3]);
  }
  bevel(p, 0, 0, TILE, TILE, STEELB[5], STEELB[0]);
});
/** Stellwerk: Holz in Mint; das Hebelwerk mit seinen farbigen Schilden */
const cabin = (upper: boolean): Pix =>
  full((p) => {
    for (let x = 0; x < TILE; x += 8) {
      wood(p, upper ? IVORY : BOTTLE, upper ? 4 : 3, 9780 + x, x, 0, 7, TILE);
      p.rect(x + 7, 0, 1, TILE, upper ? IVORY[2] : BOTTLE[1]);
    }
    if (!upper) {
      p.rect(0, 0, TILE, 3, MAPLE[3]);
      p.rect(0, 0, TILE, 1, MAPLE[5]);
      p.rect(0, 26, TILE, 5, BOTTLE[1]);
      line0(p);
    }
  });
const levers = furn((p) => {
  p.rect(0, 16, TILE, 15, IRON[1]);
  for (let x = 0; x < TILE; x += 8) {
    p.rect(x + 1, 18, 6, 6, [SIGNAL[3], NAVY[4], HONEY[4], IVORY[5]][(x >> 3) & 3]);
    bevel(p, x + 1, 18, 6, 6, SILVER[4], IRON[0]);
    p.rect(x + 3, 25, 2, 5, SILVER[2]);
  }
  p.rect(0, 16, TILE, 2, GOLD[3]);
  p.rect(0, 16, TILE, 1, GOLD[5]);
});
const leversTop = full((p) => {
  p.rect(0, 0, TILE, TILE, IRON[2]);
  for (let x = 0; x < TILE; x += 8) {
    p.rect(x + 2, 3, 4, 26, INK);
    p.rect(x + 3, (x * 5) % 13, 2, 14, SILVER[4]);
    p.rect(x + 3, (x * 5) % 13, 1, 14, SILVER[5]);
  }
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[1]);
});

// ---------------------------------------------------------------- Endstation

/** Endstation: weißer Marmor, Gold und Nachtblau; oben eine Lichtkehle */
const terminus = (kind: 0 | 1 | 'up' | 'top'): Pix =>
  full((p) => {
    marble(p, SILVER, 4, 9790 + (kind === 'up' ? 3 : 0), [SILVER[2], SILVER[3], GOLD[4]], 2);
    if (kind === 'top') {
      p.rect(0, 0, TILE, 14, NAVY[2]);
      for (let x = 0; x < TILE; x += 8) fan(p, x + 4, 13, 4, 5, GOLD, [NAVY[1], NAVY[1], NAVY[2], NAVY[2], NAVY[3]]);
      for (let y = 14; y < 27; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(PEARL, 4 - (y - 14) / 4 + ((x ^ y) & 1 ? 0.2 : -0.2)));
      bar(p, 0, 26, TILE, 3);
      return;
    }
    if (kind === 1) {
      p.rect(10, 0, 12, kind === 1 ? 26 : TILE, NAVY[2]);
      for (let k = 0; k < 3; k++) {
        p.rect(11 + k * 4, 0, 2, 26, GOLD[3]);
        p.rect(11 + k * 4, 0, 1, 26, GOLD[5]);
      }
    }
    if (kind === 'up') {
      for (let x = 0; x < TILE; x += 16) {
        p.rect(x, 0, 2, TILE, GOLD[3]);
        p.rect(x, 0, 1, TILE, GOLD[5]);
      }
      return;
    }
    p.rect(0, 25, TILE, 6, NAVY[1]);
    bar(p, 0, 24, TILE, 2);
    line0(p);
  });
const terminusFloor = (alt: boolean): Pix =>
  full((p) => {
    marble(p, alt ? NAVY : SILVER, alt ? 2 : 4, alt ? 9795 : 9794, alt ? [NAVY[1], NAVY[4], GOLD[3]] : [SILVER[2], SILVER[3], GOLD[4]], 2);
    bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[2]);
    if (alt) wing(p, 16, 16, 5);
  });
const terminusCeil = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, NAVY[2]);
    bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[1]);
    const rng = mulberry32(9797);
    for (let k = 0; k < 14; k++) p.set(3 + rng() * 26, 3 + rng() * 26, GLOW[2 + Math.floor(rng() * 2)]);
    if (lamp) {
      for (let k = 0; k < 16; k++) p.line(16, 16, 16 + Math.cos(k * 0.3927) * 13, 16 + Math.sin(k * 0.3927) * 13, GOLD[k & 1 ? 3 : 5]);
      p.disc(16, 16, 7, 7, PEARL[3]);
      p.disc(16, 16, 4, 4, PEARL[4]);
    }
  });

export function bahnhofTiles(list: Pix[]): void {
  const put: Record<number, Pix> = {
    [T.E3_ASHLAR]: ashlar(false),
    [T.E3_ASHLAR_UP]: ashlar(true),
    [T.E3_JAMB]: jamb,
    [T.E3_TREAD]: tread,
    [T.E3_STAIRFRONT]: stairfront,
    [T.E3_COL]: column('shaft'),
    [T.E3_COL_BASE]: column('base'),
    [T.E3_COL_RING]: column('ring'),
    [T.E3_COL_CAP]: column('cap'),
    [T.E3_RAIL]: rail,
    [T.E3_RAIL_TOP]: railTop,
    [T.E3_SILL]: sill,
    [T.E3_HALL_DADO]: hallDado,
    [T.E3_HALL_WALL]: hallWall(''),
    [T.E3_HALL_PIL]: hallWall('pilaster'),
    [T.E3_HALL_UP]: hallWall('', true),
    [T.E3_HALL_SCONCE]: hallWall('sconce'),
    [T.E3_ARCH]: arch(false),
    [T.E3_ARCH_UP]: arch(true),
    [T.E3_FRIEZE]: frieze,
    [T.E3_HALL_TOP]: hallTop,
    [T.E3_DOME]: dome(0),
    [T.E3_DOME2]: dome(1),
    [T.E3_DOME_RIB]: dome('rib'),
    [T.E3_DOME_SUN]: dome('sun'),
    [T.E3_COFFER]: coffer(false),
    [T.E3_COFFER_LAMP]: coffer(true),
    [T.E3_TERR]: jointed(light),
    [T.E3_TERR_DEEP]: jointed(deep),
    [T.E3_TERR_HONEY]: jointed(honeyT),
    [T.E3_CON_DADO]: conDado,
    [T.E3_CON_WALL]: conWall(false),
    [T.E3_CON_UP]: conWall(true),
    [T.E3_SKY]: skylight(false),
    [T.E3_SKY_LIT]: skylight(true),
    [T.E3_CON_FLOOR]: conFloor(false),
    [T.E3_CON_FLOOR2]: conFloor(true),
    [T.E3_KIOSK]: kiosk,
    [T.E3_KIOSK_TOP]: kioskTop,
    [T.E3_THIRD]: third(false),
    [T.E3_THIRD_UP]: third(true),
    [T.E3_THIRD_FLOOR]: thirdFloor,
    [T.E3_SLAT]: slatBench,
    [T.E3_SLAT_TOP]: slatBenchTop,
    [T.E3_FIRST]: first(0),
    [T.E3_FIRST2]: first(1),
    [T.E3_FIRST_UP]: first('up'),
    [T.E3_FIRST_TOP]: first('top'),
    [T.E3_FIRST_FLOOR]: firstFloor,
    [T.E3_LEATHER]: leather,
    [T.E3_LEATHER_TOP]: leatherTop,
    [T.E3_BUF]: buffet(false),
    [T.E3_BUF_UP]: buffet(true),
    [T.E3_BUF_FLOOR]: buffetFloor(false),
    [T.E3_BUF_FLOOR2]: buffetFloor(true),
    [T.E3_COUNTER]: counter,
    [T.E3_COUNTER_TOP]: counterTop,
    [T.E3_CAKES]: cakes,
    [T.E3_CAKES_TOP]: cakesTop,
    [T.E3_LUG]: luggage(false),
    [T.E3_LUG_UP]: luggage(true),
    [T.E3_LUG_FLOOR]: luggageFloor,
    [T.E3_RACK]: rack(9703),
    [T.E3_RACK2]: rack(9704),
    [T.E3_BELT]: belt,
    [T.E3_BELT_TOP]: beltTop,
    [T.E3_LOCKER]: locker(9707),
    [T.E3_LOCKER2]: locker(9708),
    [T.E3_TICKETS]: tickets(false),
    [T.E3_TICKETS_UP]: tickets(true),
    [T.E3_POSTER]: poster(0),
    [T.E3_POSTER + 1]: poster(1),
    [T.E3_POSTER + 2]: poster(2),
    [T.E3_WIRE]: wire(false),
    [T.E3_WIRE_UP]: wire(true),
    [T.E3_MODEL]: modelSide,
    [T.E3_MODEL_TOP]: modelTop(0),
    [T.E3_MODEL_TOP + 1]: modelTop(1),
    [T.E3_MODEL_TOP + 2]: modelTop(2),
    [T.E3_PLAT]: platform(false),
    [T.E3_PLAT2]: platform(true),
    [T.E3_EDGE_N]: platform(false, 0),
    [T.E3_EDGE_S]: platform(false, 1),
    [T.E3_FACE]: platformFace,
    [T.E3_BED]: ballast('bed'),
    [T.E3_TRACK]: ballast('rail'),
    [T.E3_PWALL]: platWall('low'),
    [T.E3_PNAME]: platWall('name'),
    [T.E3_PWALL_UP]: platWall('up'),
    [T.E3_PWALL_TOP]: platWall('top'),
    [T.E3_VAULT]: vault('glass'),
    [T.E3_VAULT_RIB]: vault('rib'),
    [T.E3_VAULT_LAMP]: vault('lamp'),
    [T.E3_PILLAR]: pillar('shaft'),
    [T.E3_PILLAR_BASE]: pillar('base'),
    [T.E3_PILLAR_CAP]: pillar('cap'),
    [T.E3_PORTAL]: portal(false),
    [T.E3_PORTAL_UP]: portal(true),
    [T.E3_TUNNEL]: tunnel,
    [T.E3_SHED]: shed('low'),
    [T.E3_SHED_UP]: shed('up'),
    [T.E3_SHED_WIN]: shed('win'),
    [T.E3_SHED_FLOOR]: shedFloor,
    [T.E3_PIT]: pitWall,
    [T.E3_BENCHW]: workbench,
    [T.E3_BENCHW_TOP]: workbenchTop,
    [T.E3_WHEELS]: boiler('low'),
    [T.E3_BOILER]: boiler('high'),
    [T.E3_BOILER_TOP]: boiler('top'),
    [T.E3_SHED_CEIL]: shedCeil(false),
    [T.E3_SHED_LAMP]: shedCeil(true),
    [T.E3_CONV]: converter('low'),
    [T.E3_CONV_UP]: converter('up'),
    [T.E3_GEAR]: converter('gear'),
    [T.E3_RECT]: rectifier,
    [T.E3_RECT_TOP]: rectifierTop,
    [T.E3_CABIN]: cabin(false),
    [T.E3_CABIN_UP]: cabin(true),
    [T.E3_LEVERS]: levers,
    [T.E3_LEVERS_TOP]: leversTop,
    [T.E3_END]: terminus(0),
    [T.E3_END2]: terminus(1),
    [T.E3_END_UP]: terminus('up'),
    [T.E3_END_TOP]: terminus('top'),
    [T.E3_END_FLOOR]: terminusFloor(false),
    [T.E3_END_FLOOR2]: terminusFloor(true),
    [T.E3_END_CEIL]: terminusCeil(false),
    [T.E3_END_LAMP]: terminusCeil(true),
  };
  // (die schräg geteilten Platten: welche Ecke hell ist)
  for (let k = 0; k < 4; k++) {
    put[T.E3_TERR_CUT + k] = split(light, deep, k);
    put[T.E3_TERR_CUT + 4 + k] = split(honeyT, deep, k);
  }
  for (const [i, p] of Object.entries(put)) list[+i] = p;
}
