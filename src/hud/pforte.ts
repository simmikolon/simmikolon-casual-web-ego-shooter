// Die Pforte: das Erste, was man sieht. Ein eisernes Tor, hinter dem es brennt; davor liegt ein Riegel, und darauf steht, was
// dahinter wartet und ab welchem Alter. Von dem, worum es geht, ist hier noch nichts zu sehen. Wer 18 ist, dem fällt der
// Riegel, und die Flügel fahren auf; vor allen anderen spannen sich Ketten. Den Ablauf führt app/pforte.ts.
import { buildGate, type GateArt } from '../art/pforte';
import { clamp } from '../core/util';
import type { Pix } from '../gfx/pix';
import type { Renderer, RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import { ASH, BONE, ease, ember, GLOW, HOT, HOT_INK, night, plate, pointers, row, STEEL_INK, word } from './eisen';
import { COL_W, inked, WHITE } from './kit';
import { badge } from './knoepfe';

/** ask: sie fragt; open: sie geht auf; shut: sie bleibt zu. t: seit wann (s); sel: markierte Antwort */
export interface GateUi {
  state: 'ask' | 'open' | 'shut';
  t: number;
  sel: number;
}
export const GATE_YES = 0,
  GATE_NO = 1,
  GATE_ITEMS = 2;
const ANSWERS = ['I AM 18', 'NOT YET'] as const;

/** Wann (s) nach der Antwort die Flügel losfahren, und wie lange sie brauchen */
const DROP = 0.32,
  SWING = 0.95;
export const GATE_TIME = DROP + SWING;

/** Der Riegel: Oberkante, Höhe, Breite; darauf die Antworten: Oberkante der ersten, Höhe, Abstand */
const BAR_Y = 82,
  BAR_H = 136,
  BAR_W = 306;
const ANSWER_Y = 144,
  ANSWER_H = 28,
  ANSWER_GAP = 8;
const answerTop = (i: number): number => ANSWER_Y + i * (ANSWER_H + ANSWER_GAP);
/** Oberkante der Ziffern */
const SIGN_Y = 9;

/** Trifft (fx, fy), in Anteilen des Bildes, eine Antwort? Ihre Nummer oder -1 */
export function gateHit(W: number, H: number, fx: number, fy: number): number {
  const y = fy * H;
  if (Math.abs(fx * W - W / 2) > COL_W / 2 + 4) return -1;
  for (let i = 0; i < GATE_ITEMS; i++) if (y >= answerTop(i) - 3 && y < answerTop(i) + ANSWER_H + 3) return i;
  return -1;
}

let art: GateArt | null = null;

export function drawGate(r: Renderer, ui: Ui): void {
  const { hud, W, H } = r;
  const { state, t, sel } = ui.gate!;
  const { clock } = ui;
  const cx = W / 2;
  art ??= buildGate();
  const put = (name: string, pix: Pix, x: number, y: number, tint: RGB): void => {
    if (r.rects[name] || r.addSprite(name, pix)) hud.sprite2d(name, x, y, 1, tint);
  };
  night(r, 1);
  // hinter dem Tor brennt es; bleibt es zu, geht das Feuer aus
  const fire = state === 'shut' ? 1 - clamp(t / 1.2, 0, 1) * 0.9 : ember(clock);
  const go = state === 'open' ? clamp((t - DROP) / SWING, 0, 1) : 0;
  const wide = Math.round(cx * go ** 2.2);

  for (const side of [-1, 1]) {
    // ein Flügel: drei Felder aus Eisen, dazwischen Bänder mit Nieten, an der Fuge ein Balken
    const x0 = side < 0 ? -wide : Math.ceil(cx) + wide,
      w = Math.floor(cx);
    if (wide >= cx) break;
    for (const [y, h] of [
      [-6, 88],
      [90, 62],
      [160, 88],
    ])
      plate(r, side < 0 ? x0 - 20 : x0 + 2, y, w + 18, h);
    for (const y of [76, 150]) {
      plate(r, side < 0 ? x0 - 20 : x0 + 2, y, w + 18, 15);
      for (let x = side < 0 ? x0 + w - 34 : x0 + 30; x > -20 && x < W + 20; x += side * 34) hud.sprite2d('m_niete', x, y + 5);
    }
    // (die Flügel liegen im Schatten: kein heller Rand lenkt vom Riegel ab)
    for (let y = 0; y < H; y += 64) for (let x = 0; x < w + 64; x += 64) hud.sprite2d('dither', (side < 0 ? x0 + w - 64 - x : x0 + x) | 0, y);
    const bx = side < 0 ? x0 + w - 13 : x0 + 1;
    plate(r, bx, -4, 12, H + 8);
    for (let y = 8; y < H; y += 29) hud.sprite2d('m_niete', bx + 4, y);
    // der Schein in der Fuge; gehen sie auseinander, fällt er heraus und erlischt
    const k = fire * (1 - go * 0.6);
    const ex = side < 0 ? x0 + w - 1 : x0;
    for (let i = 1; i <= Math.min(26, wide); i++) {
      const g = k * (1 - i / 27) ** 2 * (1 - go) * 0.75;
      hud.fill(ex - side * i, 0, 1, H, [GLOW[0] * g, GLOW[1] * g * 0.55, GLOW[2] * g * 0.3], 0.4 * g);
    }
    hud.fill(ex, 0, 1, H, [HOT[0] * k, HOT[1] * k * 0.8, HOT[2] * k * 0.5], 0.9 * k);
    hud.fill(ex + side, 0, 1, H, [GLOW[0] * k * 0.8, GLOW[1] * k * 0.55, GLOW[2] * k * 0.4], 0.5 * k);
    const lit = 0.35 + 0.6 * fire;
    if (side < 0) put('pforte_1', art.one, x0 + w - art.one.w + 2, SIGN_Y, [lit, lit, lit]);
    else put('pforte_8', art.eight, x0 - 2, SIGN_Y, [lit, lit, lit]);
  }

  if (state === 'shut') chains(r, art.link, put, clamp(t / 0.35, 0, 1));
  // der Riegel fällt
  const fall = state === 'open' ? Math.round(clamp(t / DROP, 0, 1) ** 2 * (H - BAR_Y + 10)) : 0;
  const x0 = Math.round(cx - BAR_W / 2);
  const y0 = BAR_Y + fall;
  if (y0 < H) {
    plate(r, x0, y0, BAR_W, BAR_H);
    for (const x of [x0 + 6, x0 + BAR_W - 10]) for (const y of [y0 + 6, y0 + BAR_H - 10]) hud.sprite2d('m_niete', x, y);
    if (state === 'shut') {
      const on = ease((t - 0.25) / 0.4);
      const c = (k: RGB): RGB => [k[0] * on, k[1] * on, k[2] * on];
      word(hud, 'TURN BACK', cx, y0 + 26, { ...STEEL_INK, face: c(STEEL_INK.face), edge: c(STEEL_INK.edge), gloss: c(STEEL_INK.gloss) });
      hud.text('HELLSPAM IS FOR AGES 18 AND UP ONLY.', cx, y0 + 64, 1, c(BONE), 0.5);
      hud.text('COME BACK WHEN YOUR TIME HAS COME.', cx, y0 + 77, 1, c(ASH), 0.5);
      hud.text('THE GATE IS WAITING.', cx, y0 + 90, 1, c(ASH), 0.5);
    } else {
      hud.text('THIS GAME IS FOR AGES 18 AND UP ONLY.', cx, y0 + 12, 1, WHITE, 0.5);
      warn(r, ['LOTS OF BLOOD', 'GRAPHIC VIOLENCE', 'HORROR'], cx, y0 + 27);
      hud.text('PLUS LIGHTNING AND FLASHING LIGHTS.', cx, y0 + 42, 1, ASH, 0.5);
      for (let i = 0; i < GATE_ITEMS; i++) {
        const y = answerTop(i) + fall;
        const on = i === sel;
        const x = Math.round(cx - COL_W / 2);
        row(r, x, y, COL_W, ANSWER_H, on, clock);
        word(hud, ANSWERS[i], cx, y + 3, on ? HOT_INK : STEEL_INK, on ? 0.35 : 0);
        if (on && ui.pad) badge(r, 'A', x + COL_W - 4, y + ANSWER_H / 2);
      }
      if (!fall) pointers(r, Math.round(cx - COL_W / 2), answerTop(sel), COL_W, ANSWER_H, clock);
    }
  }
  if (state !== 'open') drawLegal(r, ui.legal);
}

/** Wovor gewarnt wird, zwischen kleinen Totenköpfen */
function warn(r: Renderer, what: readonly string[], cx: number, y: number): void {
  const { hud } = r;
  const GAP = 19;
  let w = -GAP;
  for (const s of what) w += hud.textWidth(s) + GAP;
  let x = Math.round(cx - w / 2);
  what.forEach((s, i) => {
    if (i) hud.sprite2d('m_tote', x - GAP / 2 - 3, y, 1, ASH);
    hud.text(s, x, y, 1, HOT, 0, 0.25);
    x += hud.textWidth(s) + GAP;
  });
}

/** Zwei Ketten über Kreuz, sie schnellen aus den Ecken heran (k: 0 → 1) */
function chains(r: Renderer, pix: Pix, put: (name: string, pix: Pix, x: number, y: number, tint: RGB) => void, k: number): void {
  const { W, H } = r;
  const STEP = 9;
  const slope = (H - 24) / W;
  for (let x = 0; x < W; x += STEP) {
    if (x > W * k) break;
    const y = 6 + x * slope;
    put('pforte_kette', pix, x, y, WHITE);
    const at = r.rects.pforte_kette;
    // (gespiegelt: von rechts nach links gezeichnet)
    if (at) r.hud.rect2d(at, W - x, Math.round(y), -at.w, at.h, WHITE);
  }
}

// ---------------------------------------------------------------- Impressum und Datenschutz

export const LEGAL = ['LEGAL NOTICE', 'PRIVACY'] as const;
const LEGAL_Y = 12;
/** Wo die Links unten im Bild stehen: linke Kante, Oberkante, Breite, Höhe – darüber liegen echte Links (app/recht.ts) */
export function legalBox(W: number, H: number, i: number): [number, number, number, number] {
  const w = LEGAL[i].length * 6 - 1;
  return [i ? W - 9 - w : 9, H - LEGAL_Y, w, 7];
}

/** hover: worüber der Zeiger steht (-1: keiner) */
export function drawLegal(r: Renderer, hover: number): void {
  LEGAL.forEach((s, i) => {
    const [x, y] = legalBox(r.W, r.H, i);
    inked(r.hud, s, x, y, 1, i === hover ? HOT : ASH);
    if (i === hover) r.hud.fill(x, y + 8, s.length * 6 - 1, 1, HOT, 0.3);
  });
}
