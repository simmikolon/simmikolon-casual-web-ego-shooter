// Woraus die Menüs gebaut sind: Eisen aus derselben Schmiede wie das Logo. Kalte Platten mit abgeschlagenen Ecken, Nieten
// und Kratzern; liegt eine im Feuer, glüht sie von unten. Dazu der Schädel, der auf die gewählte Zeile starrt, Pfeilspitzen
// zum Blättern, für jede Arena ein Grabstein und für jede Stufe ein kleiner Totenkopf mehr.
import { Pix, emi, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { BONE, buildIcon, cloud, FIRE, INK, STEEL, tone } from './logo';

/**
 * Eine Platte im Rohmaß: Ränder von `cap` Punkten bleiben, wie sie sind, die Mitte wiederholt sich (hud/eisen.ts). Im Atlas liegt
 * sie in Streifen von `band` Zeilen. Alles hier ist höchstens 30 Punkte hoch: So passt es in eine Lücke, und die
 * Kulisse der Karten behält ihren Platz – daran hängt der Rauchtest (gfx/atlas.ts).
 */
export const PLATE = { w: 96, h: 48, cap: 16, band: 8 };
/** Kantenlänge des Schädels, der die gewählte Zeile zeigt */
export const POINTER = 28;
/** Ein Stück Nacht (Kantenlänge) */
export const NIGHT = 30;
/** Ein Grabstein */
export const GRAVE = { w: 21, h: 25 };

/** heat: 0 = kalt, 1 = sie liegt im Feuer */
function platePix(heat: number): Pix {
  const { w, h, cap } = PLATE;
  const p = new Pix(w, h);
  const rng = mulberry32(666);
  const rough = cloud(31);
  // (die Mitte wiederholt sich: dort gehen die Flecken an den Nähten ineinander über)
  const loop = (v: number, n: number): number => (v < cap || v >= n - cap ? 0 : Math.sin(((v - cap) / (n - 2 * cap)) * Math.PI));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      // abgeschlagene Ecken
      const cx = Math.min(x, w - 1 - x),
        cy = Math.min(y, h - 1 - y);
      if (cx + cy < 2) continue;
      if (cx === 0 || cy === 0 || cx + cy < 3) {
        p.set(x, y, INK);
        continue;
      }
      const up = h - 1 - y;
      const spot = (rough(x * 0.13, y * 0.16) - 0.5) * loop(x, w) * 0.16;
      if (heat) {
        // unten weiß, nach oben hin nur noch dunkelrot
        const glow = clamp(1 - up / 17, 0, 1);
        let v = 0.1 + 0.32 * glow ** 1.6 + spot;
        if (up === 1) v = 0.86;
        else if (up === 2) v = 0.66;
        else if (cx === 1) v = 0.3 + 0.45 * glow;
        else if (y === 1) v = 0.5;
        const c = tone(FIRE, v, x, y, 0.9);
        p.set(x, y, up <= 2 || cx === 1 || y === 1 ? emi(c) : c);
        continue;
      }
      // (genau auf einer Stufe der Farbreihe: glattes Eisen, nur die Flecken sind gerastert)
      let v = 1 / 7 + spot;
      if (y === 1) v = 0.74;
      else if (y === 2) v = 0.34;
      else if (x === 1) v = 0.52;
      else if (x === w - 2) v = 0.24;
      else if (up === 1) v = 0.2;
      else if (up === 2) v = 0.26;
      p.set(x, y, tone(STEEL, v, x, y, y === 1 || cx === 1 ? 0 : 0.6));
    }
  // Scharten in der oberen Kante, Kratzer in der Fläche
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(cap + rng() * (w - 2 * cap - 3)),
      n = 1 + Math.floor(rng() * 3);
    for (let k = 0; k < n; k++) p.set(x + k, 1, heat ? FIRE[2] : STEEL[2]);
  }
  if (!heat)
    for (let i = 0; i < 5; i++) {
      const x = cap + 4 + rng() * (w - 2 * cap - 16),
        y = 5 + rng() * 8 + (i & 1) * 24,
        n = 4 + rng() * 6;
      p.line(x, y, x + n, y + (rng() - 0.5) * 3, STEEL[2]);
    }
  return p;
}

/** Eine Niete */
function rivet(heat: number): Pix {
  const p = new Pix(4, 4);
  p.stamp(0, 0, ['.ab.', 'abcd', 'bccd', '.dd.'], heat ? { a: FIRE[6], b: FIRE[4], c: FIRE[3], d: FIRE[1] } : { a: STEEL[6], b: STEEL[4], c: STEEL[3], d: INK });
  return p;
}

/** Eine Pfeilspitze, die nach rechts zeigt: geschmiedet, die Schneide hell */
function barb(hot: boolean, left: boolean): Pix {
  const W = 11,
    H = 17;
  const p = new Pix(W + 2, H + 2);
  const R = hot ? FIRE : STEEL;
  for (let y = 0; y < H; y++) {
    const k = Math.abs(y - (H - 1) / 2) / ((H - 1) / 2);
    // vorn die Spitze, hinten eine Kerbe
    const x1 = Math.round((W - 1) * (1 - k)),
      x0 = Math.round(Math.max(0, 5 - k * 9));
    for (let x = x0; x <= x1; x++) {
      let v = y < H / 2 ? 0.62 : 0.34;
      if (x === x1) v = y < H / 2 ? 0.98 : 0.6;
      else if (x === x0) v -= 0.16;
      const c = tone(R, v, x, y, 0.5);
      p.set((left ? W - 1 - x : x) + 1, y + 1, hot ? emi(c) : c);
    }
  }
  p.outline(INK);
  return p;
}

const TOTEN = ['.xxxxx.', 'xxxxxxx', 'x..x..x', 'x..x..x', 'xxx.xxx', '.xxxxx.', '.x.x.x.'];
/** Ein kleiner Totenkopf, gezählt je Schwierigkeitsgrad; er wird beim Zeichnen gefärbt */
function tally(): Pix {
  const p = new Pix(7, 7);
  p.stamp(0, 0, TOTEN, { x: 0xffffff });
  return p;
}

const ROMAN = [
  ['x', 'x', 'x', 'x', 'x'],
  ['x.x', 'x.x', 'x.x', 'x.x', 'x.x'],
  ['x.x.x', 'x.x.x', 'x.x.x', 'x.x.x', 'x.x.x'],
  ['x.x...x', 'x.x...x', 'x.x...x', 'x..x.x.', 'x...x..'],
  ['x...x', 'x...x', 'x...x', '.x.x.', '..x..'],
  ['x...x.x', 'x...x.x', 'x...x.x', '.x.x..x', '..x...x'],
  ['x...x.x.x', 'x...x.x.x', 'x...x.x.x', '.x.x..x.x', '..x...x.x'],
  ['x...x.x.x.x', 'x...x.x.x.x', 'x...x.x.x.x', '.x.x..x.x.x', '..x...x.x.x'],
  ['x.x...x', 'x..x.x.', 'x...x..', 'x..x.x.', 'x.x...x'],
  ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'],
];

/** Der Grabstein der Arena i. look: 0 = offen, 1 = noch zu (Ketten darüber), 2 = bezwungen (ein Schädel obenauf) */
function grave(i: number, look: number): Pix {
  const { w, h } = GRAVE;
  const p = new Pix(w, h);
  const rough = cloud(70 + i);
  const top = 7,
    foot = h - 2,
    half = 7.5;
  const mx = (w - 1) / 2;
  const inside = (x: number, y: number): boolean => {
    if (y >= foot - 2) return y < foot && Math.abs(x - mx) <= half + 1.5;
    if (y < top || Math.abs(x - mx) > half) return false;
    return y >= top + half || Math.hypot(x - mx, (y - top - half) * 1.15) <= half + 0.3;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      let v = 0.42 + (rough(x * 0.35, y * 0.35) - 0.5) * 0.34 - (y - top) * 0.006;
      if (!inside(x, y - 1) || !inside(x - 1, y)) v = 0.76;
      else if (!inside(x + 1, y) || !inside(x, y + 1)) v = 0.2;
      p.set(x, y, tone(STEEL, look === 1 ? v * 0.62 : v, x, y, 0.5));
    }
  // ein Riss
  if (i % 2 === 0) p.line(mx + 4, top + 5, mx + 6, top + 9, STEEL[1]);
  else p.line(mx - 6, top + 9, mx - 4, top + 12, STEEL[1]);
  // die Nummer, eingemeißelt
  const num = ROMAN[i] ?? ROMAN[0];
  const nx = Math.round(mx - (num[0].length - 1) / 2),
    ny = top + 6;
  p.stamp(nx + 1, ny + 1, num, { x: look === 1 ? STEEL[2] : STEEL[5] });
  p.stamp(nx, ny, num, { x: INK });
  if (look === 1) {
    // Ketten über Kreuz
    const link: [Col, Col] = [STEEL[5], STEEL[2]];
    for (let k = 0; k <= 16; k++) {
      const y = top + 3 + Math.round(k * 0.62);
      p.set(mx - 8 + k, y, link[k & 1]);
      p.set(mx - 8 + k, y + 1, INK);
      p.set(mx + 8 - k, y, link[k & 1]);
      p.set(mx + 8 - k, y + 1, INK);
    }
  }
  p.outline(INK);
  if (look === 2) {
    // wer sie bezwungen hat, hat dem Fürsten den Kopf genommen
    const skull = new Pix(11, 9);
    skull.stamp(1, 1, TOTEN, { x: BONE[4] });
    skull.stamp(2, 1, ['xxx', '', '', '', '', '.xx'], { x: BONE[5] });
    for (const x of [2, 5]) skull.stamp(x, 3, ['oo', 'oo'], { o: INK });
    skull.outline(INK);
    p.blit(skull, Math.round(mx) - 4, 0);
  }
  return p;
}

/** Eine Platte in ihren Streifen */
function bands(name: string, p: Pix): Record<string, Pix> {
  const { w, h, band } = PLATE;
  const size = w * 4 * band;
  return Object.fromEntries(Array.from({ length: h / band }, (_, i) => [name + i, new Pix(w, band, p.d.slice(i * size, (i + 1) * size))]));
}

/** Alle Bilder der Menüs */
export function menuSprites(arenas: number): Record<string, Pix> {
  const out: Record<string, Pix> = {
    ...bands('m_platte', platePix(0)),
    ...bands('m_glut', platePix(1)),
    m_niete: rivet(0),
    m_niete_heiss: rivet(1),
    m_tote: tally(),
  };
  for (const [side, left] of [
    ['l', true],
    ['r', false],
  ] as const) {
    out['m_pfeil_' + side] = barb(false, left);
    out['m_pfeil_' + side + '_heiss'] = barb(true, left);
  }
  const head = buildIcon(POINTER);
  const eyes = new Pix(POINTER, POINTER);
  for (let i = 0; i < head.d.length; i += 4) if (head.d[i + 3] === 128) eyes.d.set(head.d.subarray(i, i + 4), i);
  out.m_kopf = head;
  out.m_blick = eyes;
  for (let i = 0; i < arenas; i++) for (let look = 0; look < 3; look++) out['m_grab' + i + '_' + look] = grave(i, look);
  // tiefe Nacht: löst sich beim Zeichnen punktweise auf
  const night = new Pix(NIGHT, NIGHT);
  night.rect(0, 0, NIGHT, NIGHT, 0x050208);
  out.m_nacht = night;
  return out;
}
