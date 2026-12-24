// Die Pistole im Bild: Hand und Waffe, Mündungsfeuer, Rauch, fliegende Hülsen – und unten in der Mitte, was im Magazin steckt.
// Gezeichnet ist sie in art/waffen/, was sie tut, steht in game/weapons/pistol.ts.
import { EYE } from '../game/common';
import { towerOf } from '../game/rules';
import { BRASS } from '../game/weapons/ammo';
import { casePhase } from '../game/weapons/casings';
import { PISTOL } from '../game/weapons/pistol';
import { ADLER, muendungIm, RUHE_BILD } from '../art/waffen/adler-ablauf';
import { vorrat } from '../art/waffen/munition';
import { MESSING } from '../art/waffen/adler';
import { feuer, FEUER_ARTEN, huelse, HUELSE_BILDER, rauch, RAUCH_BILDER } from '../art/waffen/feuer';
import { type Bild, F, KORN } from '../art/waffen/bank';
import { hex, Pix } from '../gfx/pix';
import type { Renderer, RGB } from '../gfx/renderer';
import type { Frame } from './face';
import { DIM, INK, LAV, OFF, WHITE } from './kit';

const HOT: RGB = [1, 0.36, 0.2];

// ---- Bilder, die einmal gezeichnet und bei Bedarf in den Atlas gelegt werden
const drawn = new Map<string, Bild>();
function sprite(r: Renderer, name: string, make: () => Bild): { name: string; x: number; y: number } | null {
  let b = drawn.get(name);
  if (!b) drawn.set(name, (b = make()));
  if (!r.rects[name] && !r.addSprite(name, b.pix)) return null;
  return { name, x: b.x, y: b.y };
}
const mid = (pix: Pix): Bild => ({ pix, x: -Math.round(pix.w / 2), y: -Math.round(pix.h / 2) });
const flash = (r: Renderer, n: number, age: number) => sprite(r, `feuer${n}_${age}`, () => mid(feuer(n, age)));
const smoke = (r: Renderer, n: number) => sprite(r, `rauch${n}`, () => mid(rauch(n)));
const casing = (r: Renderer, n: number) => sprite(r, `huelse${n}`, () => huelse(MESSING, n, 36));

/** Patrone der Anzeige: Messing und Geschoss – oder nur noch ihr Umriss */
function round(full: boolean): Bild {
  const rows = ['.o.', 'Ooo', 'Bbb', 'Bbb', 'Bbb', 'ddd', 'Bbb'];
  const ink: Record<string, string> = full ? { o: '#a8562c', O: '#f0a468', b: '#c98a22', B: '#ffe07a', d: '#6e4410' } : { o: '#2a2440', O: '#1b1730', b: '#2a2440', B: '#1b1730', d: '#2a2440' };
  const p = new Pix(3, rows.length);
  rows.forEach((s, y) => [...s].forEach((c, x) => ink[c] && p.set(x, y, hex(ink[c]))));
  return { pix: p, x: 0, y: 0 };
}

/** Zeichnet Bilder auf Vorrat, damit später nichts ruckelt: bei jedem `jeden`-ten Aufruf eines (im Titel zügig, im Spiel nur nebenbei) */
let turn = 0;
export function preparePistol(jeden = 2): void {
  if (turn >= 0 && ++turn % jeden === 0 && !ADLER.vorrat() && !vorrat()) turn = -1;
}

/** Alles, was der Spieler in Händen hält, hat dasselbe grobe Korn: Abstände rasten darauf ein */
const grid = (v: number): number => Math.round(v / KORN) * KORN;

const tmpL: [number, number, number] = [1, 1, 1];
/** Das Licht am Ort des Spielers – aber blankes Metall darf nie ausbrennen, und kräftige Farben färben es nur halb */
function light(L: [number, number, number]): void {
  const top = Math.max(L[0], L[1], L[2]);
  const k = top > 0.86 ? (0.86 + 0.1 * (1 - Math.exp(-(top - 0.86) * 1.5))) / top : 1;
  const grey = (L[0] + L[1] + L[2]) / 3;
  for (let i = 0; i < 3; i++) L[i] = (L[i] * 0.65 + grey * 0.35) * k;
}

export function drawPistol({ r, g, H, cx }: Frame): void {
  const p = towerOf(g)!.pistol;
  const out = r.hands;
  preparePistol(6);
  const n = ADLER.nummer(p.clip, p.t);
  const art = ADLER.sprite(r, p.clip, n);
  if (!art) return;
  r.lights.sample(g.x, EYE, g.z, tmpL, 0.36);
  light(tmpL);
  // Gehen wiegt sie, ein Schwenk lässt sie nachziehen; im Stehen atmet er. Ihr Platz hängt an der Bildmitte und nicht am Rand:
  // in Ruhe laufen ihre Kanten damit auf jedem Schirm aufs Fadenkreuz zu (zielen in art/waffen/bank.ts).
  const bobX = Math.cos(g.bobT * 0.5) * 6 * g.bobAmp,
    bobY = Math.abs(Math.sin(g.bobT * 0.5)) * 5 * g.bobAmp;
  const breath = Math.sin(g.time * 1.7) * 0.9 * (1 - Math.min(1, g.bobAmp * 2));
  const drop = g.dead ? g.deadT * g.deadT * 600 : 0;
  const ox = Math.round(cx + bobX + g.sway * 1.15);
  const oy = Math.round(H / 2 + bobY + breath + drop + Math.max(-4, Math.min(8, -g.vy * 1.5)));

  const shot = p.clip === 'schuss' || p.clip === 'letzter';
  const [mx, my] = muendungIm(p.clip, n).map(grid);
  if (shot && p.t < 0.07) {
    const f = flash(r, p.shots % FEUER_ARTEN, p.t < 0.035 ? 0 : 1);
    if (f) out.sprite2d(f.name, ox + mx + f.x * KORN, oy + my + f.y * KORN, KORN, WHITE, 1);
  }
  out.sprite2d(art.name, ox + art.x * KORN, oy + art.y * KORN, KORN, WHITE, 0, 1, tmpL);

  // Rauch: drei Wölkchen nach dem Schuss, dann ein Faden aus der Mündung, solange der Lauf heiß ist
  if (!g.dead && !p.reloading) {
    const [rx, ry] = RUHE_BILD.map(grid);
    for (let i = 0; i < 3; i++) {
      const k = (p.since - 0.06 - i * 0.045) / (0.34 + i * 0.05);
      if (k <= 0 || k >= 1) continue;
      const s = smoke(r, Math.min(RAUCH_BILDER - 1, Math.floor(k * RAUCH_BILDER)));
      if (s) out.sprite2d(s.name, ox + rx + s.x * KORN + grid([-9, 7, 1][i] * k + 2), oy + ry + s.y * KORN - grid((20 + i * 9) * k + 6 + i * 3), KORN, WHITE, 0, 1, tmpL);
    }
    if (p.since > 0.4 && p.since < 1.9 && p.shots > 0) {
      const fade = Math.min(1, (1.9 - p.since) / 0.8);
      for (let i = 0; i < 16; i++) {
        const y = i * KORN;
        const x = Math.sin(g.time * 3.1 - y * 0.16) * (1 + y * 0.09);
        out.fill(ox + rx + grid(x), oy + ry - 4 - y, KORN, KORN, [0.62 * tmpL[0] * fade, 0.62 * tmpL[1] * fade, 0.68 * tmpL[2] * fade]);
      }
    }
  }
  // Hülsen: vor allem anderen
  for (const c of p.cases.flight) {
    const s = casing(r, casePhase(c.phase));
    if (s) out.sprite2d(s.name, ox + grid((c.p[0] / c.p[2]) * F - bobX) + s.x * KORN, oy - grid((c.p[1] / c.p[2]) * F + bobY) + s.y * KORN, KORN, WHITE, 0.06, 1, tmpL);
  }
}

/**
 * Unten in der Mitte, auf einer Höhe mit dem Leben: was im Magazin steckt (Zahl und Patronen), dahinter der Vorrat, darüber der
 * Name. Dort liegt weder die Waffe noch die Hand, auch nicht beim Rückstoß – und links wie rechts bleibt Platz für eine zweite.
 */
export function drawAmmo({ r, g, ui, W, H, cx }: Frame): void {
  const { pistol: p, ammo } = towerOf(g)!;
  const hud = r.hud;
  const step = 8,
    wide = PISTOL.mag * step - 2;
  // (in einem schmalen Bild rückt sie von Leben, Siegeln und Kerzen ab)
  const x0 = Math.round(cx - wide / 2 - 4 + Math.max(0, Math.min(14, (400 - W) / 4)));
  const top = H - 24;
  const mid = x0 + wide / 2;
  const low = p.ammo <= 2;
  const out = p.ammo + p.rest === 0;
  const blink = Math.floor(ui.clock * 6) & 1;
  // beim Laden rutschen sie eine nach der anderen nach
  const show = p.reloading && p.ammo < p.next ? Math.max(p.ammo, Math.floor(p.loaded * p.next)) : p.ammo;
  for (let i = 0; i < PISTOL.mag; i++) {
    const full = i < show;
    const s = sprite(r, full ? 'patrone1' : 'patrone0', () => round(full));
    if (!s) continue;
    // die eben verschossene springt noch kurz hoch
    const jump = !full && i === p.ammo && p.since < 0.09 ? -2 : 0;
    const x = x0 + i * step;
    hud.sprite2d(s.name, x + 1, top + 1, KORN, INK);
    hud.sprite2d(s.name, x, top + jump, KORN, full && p.reloading ? [0.75, 0.75, 0.75] : WHITE, full && low && blink ? 0.4 : 0);
  }
  if (p.reloading) hud.text('' + show, x0 - 5, top, 2, DIM, 1);
  else hud.text('' + p.ammo, x0 - 5, top, 2, p.ammo === 0 ? (blink ? HOT : OFF) : low ? HOT : WHITE, 1, low ? 0.4 : 0.1);
  // der Vorrat: leuchtet auf, wenn etwas dazukommt – und was es war, steigt darüber auf
  const xr = x0 + wide + 6;
  const { n, t } = ammo.got;
  const fresh = Math.max(0, 1 - t / 0.5);
  hud.text('' + p.rest, xr, top, 2, p.rest === 0 ? (blink ? HOT : OFF) : fresh > 0 ? BRASS : p.rest <= PISTOL.mag ? [1, 0.62, 0.3] : LAV, 0, fresh * 0.8);
  if (t < 1.1) hud.text('+' + n, xr, top - 11 - Math.round(Math.min(1, t * 4) * 4), 1, BRASS, 0, 0.6 * (1 - t / 1.1));
  // darüber ihr Name – oder was gerade wichtiger ist (auf dem Handy sagt vom Laden der Knopf)
  const say = (text: string, col: RGB, glow = 0): void => hud.text(text, mid, top - 11, 1, col, 0.5, glow);
  if (out) say(ammo.lying.length ? 'HOL MUNITION' : 'LEER - SCHLAG ZU', blink ? HOT : BRASS, 0.4);
  else if (ui.touch) return;
  else if (p.reloading) say('LÄDT ...', blink ? BRASS : DIM, 0.3);
  else if (low && p.ammo > 0 && p.canReload) say(ui.pad ? 'B: LADEN' : 'R: LADEN', blink ? BRASS : LAV, 0.2);
  else if (p.rest === 0) say('LETZTES MAGAZIN', blink ? HOT : LAV, 0.2);
  else say(PISTOL.name, LAV);
}
