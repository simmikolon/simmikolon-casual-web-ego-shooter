// Tasten im Bild: die kleinen Zeichen auf den Schaltflächen (nur für den, der einen Controller hält) und in den Einstellungen
// der ganze Controller mit dem, was jeder Knopf tut. Gezeichnet sind sie in art/knoepfe.ts.
import { BUTTONS, buildPad, type Key, PAD, type PadArt, STICK, STICK_WAY, STICKS } from '../art/knoepfe';
import type { Renderer, RGB } from '../gfx/renderer';
import type { PadState } from '../input';
import { ASH, BONE, ember, HOT, plate } from './eisen';

const AS_IS: RGB = [1, 1, 1];

/** Ein Knopf als Zeichen: rechter Rand bei x, Mitte in Zeile y. Liefert seinen linken Rand */
export function badge(r: Renderer, key: Key, x: number, y: number, on = false): number {
  const name = 'k_' + key + (on ? '_an' : '');
  const { w, h } = r.hud.rects[name];
  r.hud.sprite2d(name, x - w, Math.round(y - h / 2), 1, AS_IS, on ? 0.35 : 0);
  return x - w;
}

/** Eine Taste der Tastatur: rechter Rand bei x, Oberkante y. Liefert ihren linken Rand */
export function cap(r: Renderer, text: string, x: number, y: number): number {
  const w = r.hud.textWidth(text) + 6;
  plate(r, x - w, y, w, 10);
  r.hud.text(text, x - w + 3, y + 1, 1, BONE, 0, 0, false);
  return x - w;
}

/** Was die Knöpfe im Spiel tun – links und rechts vom Controller. Was dasselbe tut, steht in einer Zeile */
const LEFT: readonly (readonly [string, readonly Key[]])[] = [
  ['ENTLADUNG', ['LT', 'RB', 'B']],
  ['SCHUB', ['LB', 'A']],
  ['LAUFEN', ['L']],
  ['MENÜ', ['KREUZ']],
];
const RIGHT: readonly (readonly [string, readonly Key[]])[] = [
  ['FEUERN', ['RT', 'X']],
  ['ZIELEN', ['R']],
  ['PAUSE', ['START']],
  ['EINSTELLUNGEN', ['Y']],
];
/** ... und mit den klassischen Waffen in der Hand */
const LEFT_ARSENAL: typeof LEFT = [['ZWEITSCHUSS', LEFT[0][1]], ...LEFT.slice(1, 3), ['WAFFE, MUNITION', ['KREUZ']]];
const RIGHT_ARSENAL: typeof RIGHT = [
  ['FEUERN', ['RT']],
  ['ZIELEN', ['R']],
  ['LADEN', ['X']],
  ['NÄCHSTE WAFFE', ['Y']],
];
const STEP = 17;

/** Wird diese Taste gerade gedrückt (oder der Stick bewegt)? */
function down(key: Key, now: PadState | null): boolean {
  if (!now) return false;
  if (key === 'KREUZ') return [12, 13, 14, 15].some((i) => now.on[i]);
  if (key === 'L') return now.on[10] || Math.hypot(now.lx, now.ly) > 0.3;
  if (key === 'R') return now.on[11] || Math.hypot(now.rx, now.ry) > 0.3;
  return now.on[BUTTONS.indexOf(key)] || (key === 'Y' && now.on[8]);
}

let art: PadArt | null = null;

/** Der Controller, mittig um (cx, cy); now: was gerade gedrückt ist – es glüht (null: es ist keiner da) */
export function drawPad(r: Renderer, cx: number, cy: number, now: PadState | null, clock: number, arsenal = false): void {
  const { hud } = r;
  art ??= buildPad();
  // (links steht mehr als rechts: so passt es auch ins schmalste Bild)
  cx += 3;
  const x0 = Math.round(cx - PAD.w / 2),
    y0 = Math.round(cy - PAD.h / 2);
  // (ist im Atlas gerade kein Platz, fehlt das Bild einen Augenblick lang)
  const put = (name: string, pix: PadArt['base'], x: number, y: number, tint: RGB = AS_IS, glow = 0): void => {
    if (r.rects[name] || r.addSprite(name, pix)) hud.sprite2d(name, x0 + x, y0 + y, 1, tint, glow);
  };
  const cold: RGB = now ? AS_IS : [0.72, 0.72, 0.76];
  put('pad', art.base, 0, 0, cold);
  if (now)
    for (const [i, name] of BUTTONS.entries()) {
      const h = art.hot[name];
      if (h && now.on[i]) put('pad_' + name, h.pix, h.x, h.y, AS_IS, 0.5);
    }
  for (const [side, x, y, pressed] of [
    ['L', now?.lx ?? 0, now?.ly ?? 0, now?.on[10]],
    ['R', now?.rx ?? 0, now?.ry ?? 0, now?.on[11]],
  ] as const) {
    const [sx, sy] = STICKS[side];
    const hot = pressed || Math.hypot(x, y) > 0.3;
    const half = (STICK - 1) / 2;
    put(hot ? 'pad_kappe_an' : 'pad_kappe', hot ? art.stickHot : art.stick, sx - half + Math.round(x * STICK_WAY), sy - half + Math.round(y * STICK_WAY), hot ? AS_IS : cold, hot ? 0.4 : 0);
  }
  const top = cy - ((LEFT.length - 1) * STEP) / 2;
  for (const [rows, dir] of [
    [arsenal ? LEFT_ARSENAL : LEFT, -1],
    [arsenal ? RIGHT_ARSENAL : RIGHT, 1],
  ] as const)
    rows.forEach(([what, keys], i) => {
      const y = Math.round(top + i * STEP);
      const hit = keys.some((k) => down(k, now));
      let x = cx + dir * (PAD.w / 2 + 4);
      for (const k of dir < 0 ? [...keys].reverse() : keys) {
        const w = hud.rects['k_' + k].w;
        badge(r, k, dir < 0 ? x : x + w, y, down(k, now));
        x += dir * (w + 2);
      }
      const e = ember(clock);
      const col: RGB = hit ? [HOT[0] * e, HOT[1] * e, HOT[2] * e] : now ? BONE : ASH;
      hud.text(what, x + dir * 3, y - 3, 1, col, dir < 0 ? 1 : 0, hit ? 0.5 : 0);
    });
}
