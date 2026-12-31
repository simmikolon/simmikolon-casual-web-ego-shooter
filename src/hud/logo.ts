// Das Logo im Titel: der Stahl steht still (art/logo.ts), darüber fließt das Blut (logoblut.ts), und in den Augen des
// Schädels flackert die Glut. Was vom Logo tropft, schlägt auf der Platte darunter auf und läuft über ihre Kante.
import { buildLogo, FIRE, LETTER_COUNT, LOGO, type LogoArt, tone } from '../art/logo';
import { clamp } from '../core/util';
import { emi, Pix } from '../gfx/pix';
import type { Renderer, RGB } from '../gfx/renderer';
import { ease, night } from './eisen';
import { LogoBlood } from './logoblut';

const WET: RGB = [0.69, 0.07, 0.09],
  SHINE: RGB = [0.86, 0.15, 0.13],
  DARK: RGB = [0.49, 0.04, 0.06];
/** Die Nachbearbeitung hebt Helles an: so bleibt im Stahl jede Stufe der Zeichnung stehen, statt weiß auszubrennen */
const STEEL: RGB = [0.87, 0.87, 0.89],
  BLOOD: RGB = [0.95, 0.95, 0.95];
/** So lange (s) blutet es schon, wenn man es zum ersten Mal sieht */
const BEFORE = 9;

interface Live {
  art: LogoArt;
  blood: LogoBlood;
  /** es blutet schon (im Vorspann erst nach dem letzten Schlag) */
  runs: boolean;
}
let live: Live | null = null;
let last = 0;
/** Linker und oberer Rand des Logos im Bild – und der Boden darunter, in Spalten des Bildes (die Tropfen fragen danach) */
let left = 0;
let top = 0;
let ground: (x: number) => number = () => 1e3;
/** im Atlas steht das fertige Logo (im Vorspann entsteht es dort erst) */
let still = true;
/** Was auf der Platte steht: wie hoch, je Spalte des Logos */
const spill = new Float32Array(LOGO.w);

/**
 * Zeichnet es mittig, Oberkante in Zeile y0. much: wie viel Blut (die Einstellung, 0 = keins); floor(x) = in welcher Zeile des Bildes
 * bei Spalte x etwas ist, worauf ein Tropfen landet.
 */
export function drawLogo(r: Renderer, clock: number, much: number, y0: number, floor: (x: number) => number): void {
  const { hud } = r;
  left = Math.round((r.W - LOGO.w) / 2);
  top = y0;
  ground = floor;
  const { art, blood } = (live ??= forge());
  if (!live.runs) {
    // (kein Vorspann, oder jemand hatte es eilig)
    live.runs = true;
    blood.skip(much > 0 ? BEFORE : 0, much);
    last = clock;
  }
  const dt = clamp(clock - last, 0, 0.1);
  last = clock;
  blood.update(dt, much);
  if (!still) still = r.repaint('logo', art.logo);
  if (!r.rects.logo && !r.addSprite('logo', art.logo)) return;
  if (!r.rects.logo_glut && !r.addSprite('logo_glut', art.eyes)) return;
  if (!r.rects.logo_blut) {
    if (!r.addSprite('logo_blut', blood.paint())) return;
  } else if (blood.dirty) r.repaint('logo_blut', blood.paint());

  show(r, clock);
  puddle(dt);
}

/** Stahl, Blut, Glut in den Augen, fallende Tropfen – so, wie es gerade steht. dy: so weit hat es ein Schlag verrückt */
function show(r: Renderer, clock: number, dy = 0): void {
  const { hud } = r;
  hud.sprite2d('logo', left, top + dy, 1, STEEL);
  hud.sprite2d('logo_blut', left, top + dy, 1, BLOOD);
  // die Augen: sie leuchten ohnehin, und darüber flackert ein Schein
  const eyes = 0.5 + 0.3 * Math.sin(clock * 2.3) + 0.2 * Math.sin(clock * 11.3 + Math.sin(clock * 3.7));
  hud.sprite2d('logo_glut', left, top + dy, 1, [0.6 + 0.4 * eyes, 0.45 + 0.4 * eyes, 0.3 + 0.4 * eyes], 0.35 + 0.65 * eyes);
  for (const d of live!.blood.drops) {
    const x = left + Math.floor(d.x),
      y = top + dy + Math.floor(d.y);
    // je schneller, desto länger
    if (!d.big) hud.fill(x, y, 1, Math.abs(d.vy) > 60 ? 2 : 1, SHINE);
    else {
      hud.fill(x, y - 1, 2, d.vy > 90 ? 4 : 3, WET);
      hud.fill(x, y, 1, 1, SHINE);
    }
  }
}

function forge(): Live {
  const art = buildLogo();
  return { art, blood: new LogoBlood(art, (x) => ground(x + left) - top), runs: false };
}

/** Was gelandet ist, verläuft und trocknet */
function puddle(dt: number): void {
  const { landed } = live!.blood;
  for (const { x, big } of landed) {
    const wide = big ? 3 : 1;
    for (let i = -wide; i <= wide; i++) {
      const c = Math.floor(x) + i;
      if (c >= 0 && c < spill.length) spill[c] = Math.min(6, spill[c] + (big ? 1.5 : 0.7) * (1 - Math.abs(i) / (wide + 1)));
    }
  }
  landed.length = 0;
  for (let i = 0; i < spill.length; i++) if (spill[i] > 0) spill[i] = Math.max(0, spill[i] - dt * (0.06 + 0.12 * spill[i]));
}

/** Das Blut auf der Platte – nach ihr zu zeichnen: es liegt auf ihrer Kante und läuft vorn herunter */
export function drawSpill(r: Renderer): void {
  const { hud } = r;
  for (let i = 0; i < spill.length; i++) {
    const v = spill[i];
    if (v < 0.25) continue;
    const x = left + i,
      y = ground(x);
    if (y >= r.H) continue;
    const down = v > 1.3 ? Math.floor((v - 1.1) * 2.2) : 0;
    hud.fill(x, y - (v > 0.8 ? 1 : 0), 1, 1 + (v > 0.8 ? 1 : 0), v > 0.8 ? WET : DARK);
    if (down > 0) hud.fill(x, y + 1, 1, down, v > 2.4 ? WET : DARK);
  }
}

// ---------------------------------------------------------------- Vorspann
//
// Schwarz. Zwei Augen glimmen auf, der Schädel tritt aus dem Dunkel. Dann wird das Logo geschmiedet: Letter um Letter fliegt
// weißglühend heran, schlägt ein und kühlt ab. Mit der letzten reißt ein Blitz die Arena dahinter auf, und es beginnt zu bluten;
// das Logo rückt hinauf an seinen Platz, und die Startseite geht auf (hud/titel.ts).

/** Wann (s): die Augen, der Schädel, die Hörner, der erste Schlag, der Abstand zum nächsten, so lange fliegt eine Letter */
const EYES = 0.35,
  SKULL = 0.85,
  HORNS = 1.1,
  WORD = 1.65,
  BEAT = 0.13,
  FLY = 0.1;
/** Der letzte Schlag; dann rückt es hinauf */
export const CRASH = WORD + BEAT * (LETTER_COUNT - 1) + FLY;
const RISE = CRASH + 0.5,
  RISE_TIME = 0.45;
/** So lange dauert der ganze Vorspann */
export const INTRO_TIME = RISE + RISE_TIME * 0.7;
/** So lange glüht eine Letter nach */
const COOL = 0.75;
/** Der Blitz beim letzten Schlag: so hell ist das ganze Bild (für die Nachbearbeitung) */
export const introFlash = (t: number): number => (t < CRASH ? 0 : 0.85 * clamp(1 - (t - CRASH) / 0.4, 0, 1) ** 2);

/** Was zu hören ist, und wann (klang/vorspann.ts); bei den Schlägen: die wievielte Letter */
export const CUES: readonly { at: number; what: 'eyes' | 'skull' | 'blow' | 'crash'; i: number }[] = [
  { at: EYES, what: 'eyes', i: 0 },
  { at: SKULL, what: 'skull', i: 0 },
  ...Array.from({ length: LETTER_COUNT - 1 }, (_, i) => ({ at: WORD + BEAT * i + FLY, what: 'blow' as const, i })),
  { at: CRASH, what: 'crash', i: LETTER_COUNT - 1 },
];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Immer dieselbe Zahl (0..1) für dieselbe Stelle */
const noise = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** die Lettern einzeln, und wo sie hingehören */
let letters: { x: number; y: number; pix: Pix }[] = [];
let board: Pix | null = null;

/** Schneidet die Lettern auseinander */
function cut({ layers }: LogoArt): typeof letters {
  const { w, h } = LOGO;
  return Array.from({ length: LETTER_COUNT }, (_, id) => {
    let x0 = w,
      y0 = h,
      x1 = 0,
      y1 = 0;
    for (let i = 0; i < layers.who.length; i++) {
      if (layers.who[i] !== id + 1) continue;
      const x = i % w,
        y = Math.floor(i / w);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const pix = new Pix(x1 - x0 + 1, y1 - y0 + 1);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) if (layers.who[y * w + x] === id + 1) pix.d.set(layers.word.d.subarray((y * w + x) * 4, (y * w + x) * 4 + 4), ((y - y0) * pix.w + x - x0) * 4);
    return { x: x0, y: y0, pix };
  });
}

/** Was nach t Sekunden schon steht */
function compose({ layers, eyes }: LogoArt, t: number, out: Pix): void {
  const { w, h } = LOGO;
  const { d } = out;
  d.fill(0);
  const cx = w / 2;
  const take = (src: Pix, i: number): boolean => {
    const k = i * 4;
    if (!src.d[k + 3]) return false;
    for (let j = 0; j < 4; j++) d[k + j] = src.d[k + j];
    return true;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      // was aus dem Dunkel tritt, tut es Punkt für Punkt im Raster
      const b = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      if (t < EYES) continue;
      if (t < SKULL + 0.6 && layers.skull.d[i * 4 + 3]) {
        if (b < (t - SKULL) / 0.6) take(layers.skull, i);
        else if (b < (t - EYES) / 0.25) take(eyes, i);
        continue;
      }
      if (take(layers.skull, i)) continue;
      const id = layers.who[i];
      const age = id ? t - (WORD + BEAT * (id - 1) + FLY) : -1;
      if (age >= 0) {
        take(layers.word, i);
        const heat = 1 - age / COOL + (noise(x >> 1, y >> 1) - 0.5) * 0.3;
        if (heat > 0.05) {
          const lum = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765;
          const v = lum * 0.55 + heat * 0.8;
          if (heat > 0.3 || v > lum + 0.12) out.set(x, y, heat > 0.3 ? emi(tone(FIRE, v, x, y)) : tone(FIRE, v, x, y));
        }
        continue;
      }
      if (b < ((t - HORNS) / 0.5) * 2 - (Math.abs(x - cx) / cx) * 1.1 && take(layers.horns, i)) continue;
      if (t > CRASH && Math.hypot(x - cx, (y - h / 2) * 1.6) < (t - CRASH) * 900) take(layers.wall, i);
    }
}

/** Ein Bild des Vorspanns, t Sekunden nach dem Anfang. y0: dort steht das Logo am Ende */
export function drawIntro(r: Renderer, t: number, clock: number, much: number, y0: number): void {
  const { hud } = r;
  const { art, blood } = (live ??= forge());
  left = Math.round((r.W - LOGO.w) / 2);
  top = Math.round(y0 + ((r.H - LOGO.h) / 2 - 4 - y0) * (1 - ease((t - RISE) / RISE_TIME)));
  ground = () => r.H;
  board ??= new Pix(LOGO.w, LOGO.h);
  compose(art, t, board);
  still = false;
  if (!r.repaint('logo', board) && !r.addSprite('logo', board)) return;
  if (!r.rects.logo_blut && !r.addSprite('logo_blut', blood.paint())) return;
  if (!r.rects.logo_glut && !r.addSprite('logo_glut', art.eyes)) return;
  if (t >= CRASH && much > 0) {
    if (!live.runs) blood.burst();
    live.runs = true;
    blood.update(clamp(clock - last, 0, 0.1), much);
    if (blood.dirty) r.repaint('logo_blut', blood.paint());
    blood.landed.length = 0;
  }
  last = clock;

  night(r, 1 - (t - CRASH) / 0.2);
  // jeder Schlag geht durch das ganze Bild
  let dy = 0;
  for (let i = 0; i < LETTER_COUNT; i++) {
    const age = t - (WORD + BEAT * i + FLY);
    const big = i === LETTER_COUNT - 1 ? 5 : 1.6,
      out = i === LETTER_COUNT - 1 ? 0.45 : 0.12;
    if (age > 0 && age < out) dy += big * Math.cos(age * 48) * (1 - age / out);
  }
  dy = Math.round(dy);
  if (t >= SKULL) show(r, clock, dy);
  else if (t > EYES) {
    // noch sind da nur die Augen: sie zucken, ehe sie brennen
    const on = t > EYES + 0.3 || noise(Math.floor(t * 24), 3) > 0.45 ? 1 : 0.25;
    hud.sprite2d('logo', left, top, 1, [on, on * 0.9, on * 0.8], 0);
  }

  if (!letters.length) letters = cut(art);
  letters.forEach((l, i) => {
    const age = t - (WORD + BEAT * i);
    if (age < 0 || age > FLY + 0.5) return;
    const mx = left + l.x + l.pix.w / 2,
      my = top + l.y + l.pix.h / 2;
    if (age < FLY) {
      // sie kommt von vorn: groß und weißglühend
      const name = 'logo_l' + i;
      if (!r.rects[name] && !r.addSprite(name, l.pix)) return;
      const k = 1 + 2.6 * (1 - age / FLY) ** 1.5;
      hud.rect2d(r.rects[name], Math.round(mx - (l.pix.w * k) / 2), Math.round(my - (l.pix.h * k) / 2), Math.round(l.pix.w * k), Math.round(l.pix.h * k), [2, 1.5, 0.9], 1, 0.4 + 0.6 * (age / FLY));
    } else sparks(r, mx, top + LOGO.foot - 6, i, age - FLY);
  });
}

/** Funken unter dem Schlag */
function sparks(r: Renderer, x: number, y: number, i: number, age: number): void {
  const n = i === LETTER_COUNT - 1 ? 26 : 12;
  for (let k = 0; k < n; k++) {
    const a = noise(i + 5, k),
      b = noise(i + 41, k);
    const life = 0.2 + 0.3 * b;
    if (age > life) continue;
    const vx = (a - 0.5) * 320,
      vy = -40 - 150 * b;
    const c: RGB = age < life * 0.35 ? [1, 0.95, 0.75] : age < life * 0.7 ? [1, 0.62, 0.18] : [0.75, 0.24, 0.05];
    r.hud.fill(Math.round(x + (a - 0.5) * 30 + vx * age), Math.round(y + vy * age + 380 * age * age), b > 0.6 ? 2 : 1, b > 0.3 ? 2 : 1, c, 0.9);
  }
}
