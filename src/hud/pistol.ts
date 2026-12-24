// Die Pistole im Bild, oder beide: Hand und Waffe, Mündungsfeuer, Rauch, fliegende Hülsen – und unten in der Mitte, was in den
// Magazinen steckt.
// Gezeichnet ist sie in art/waffen/, was sie tut, steht in game/weapons/pistol.ts.
import { EYE } from '../game/common';
import { towerOf } from '../game/rules';
import { BRASS } from '../game/weapons/ammo';
import { casePhase } from '../game/weapons/casings';
import { PISTOL, type Piece } from '../game/weapons/pistol';
import { ADLER } from '../art/waffen/adler-ablauf';
import { HAND, LINKE } from '../art/waffen/adler-doppel';
import { vorrat } from '../art/waffen/munition';
import { MESSING } from '../art/waffen/adler';
import { feuer, FEUER_ARTEN, huelse, HUELSE_BILDER, rauch, RAUCH_BILDER } from '../art/waffen/feuer';
import { type Bild, F, KORN } from '../art/waffen/bank';
import { hex, Pix } from '../gfx/pix';
import type { Renderer, RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import type { Frame, Shift } from './face';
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
  if (turn >= 0 && ++turn % jeden === 0 && !ADLER.vorrat() && !vorrat() && !LINKE.vorrat()) turn = -1;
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

export function drawPistol(f: Frame): void {
  const { r, g, H, cx } = f;
  const { guns, cases } = towerOf(g)!.pistol;
  preparePistol(6);
  r.lights.sample(g.x, EYE, g.z, tmpL, 0.36);
  light(tmpL);
  // Gehen wiegt sie, ein Schwenk lässt sie nachziehen; im Stehen atmet er. Ihr Platz hängt an der Bildmitte und nicht am Rand:
  // in Ruhe laufen ihre Kanten damit auf jedem Schirm aufs Fadenkreuz zu (zielen in art/waffen/bank.ts).
  const bobX = Math.cos(g.bobT * 0.5) * 6 * g.bobAmp;
  const breath = 0.9 * (1 - Math.min(1, g.bobAmp * 2));
  const drop = g.dead ? g.deadT * g.deadT * 600 : 0;
  const ox = Math.round(cx + bobX + g.sway * 1.15);
  // (die Arme schwingen gegeneinander, und die linke atmet eine Spur später)
  const bobY = guns.map(({ side }) => Math.abs(side > 0 ? Math.sin(g.bobT * 0.5) : Math.cos(g.bobT * 0.5)) * 5 * g.bobAmp);
  const oy = guns.map(({ side }, i) => Math.round(H / 2 + bobY[i] + Math.sin(g.time * 1.7 - (side > 0 ? 0 : 0.7)) * breath + drop + Math.max(-4, Math.min(8, -g.vy * 1.5))));
  // (die rechte liegt vorn – es sei denn, die linke holt zum Schlag aus)
  const front = guns.length > 1 && guns[1].clip === 'hieb' ? 1 : 0;
  for (let i = 0; i < guns.length; i++) if (i !== front) drawGun(f, guns[i], ox, oy[i]);
  drawGun(f, guns[front], ox, oy[front]);
  // Hülsen: vor allem anderen
  for (const c of cases.flight) {
    const s = casing(r, casePhase(c.phase));
    if (s) r.hands.sprite2d(s.name, ox + grid((c.p[0] / c.p[2]) * F - bobX) + s.x * KORN, oy[0] - grid((c.p[1] / c.p[2]) * F + bobY[0]) + s.y * KORN, KORN, WHITE, 0.06, 1, tmpL);
  }
}

/** Eine von ihnen, mit Feuer und Rauch */
function drawGun({ r, g }: Frame, p: Piece, ox: number, oy: number): void {
  const { art: gun, muendung, muendungIm } = HAND[p.side];
  const out = r.hands;
  const { shots } = towerOf(g)!.pistol;
  const n = gun.nummer(p.clip, p.t);
  const art = gun.sprite(r, p.clip, n);
  if (!art) return;
  const shot = p.clip === 'schuss' || p.clip === 'letzter';
  const [mx, my] = muendungIm(p.clip, n).map(grid);
  if (shot && p.t < 0.07) {
    const f = flash(r, shots % FEUER_ARTEN, p.t < 0.035 ? 0 : 1);
    if (f) out.sprite2d(f.name, ox + mx + f.x * KORN, oy + my + f.y * KORN, KORN, WHITE, 1);
  }
  out.sprite2d(art.name, ox + art.x * KORN, oy + art.y * KORN, KORN, WHITE, 0, 1, tmpL);

  // Rauch: drei Wölkchen nach dem Schuss, dann ein Faden aus der Mündung, solange der Lauf heiß ist
  if (g.dead || p.reloading) return;
  const [rx, ry] = muendung.map(grid);
  for (let i = 0; i < 3; i++) {
    const k = (p.since - 0.06 - i * 0.045) / (0.34 + i * 0.05);
    if (k <= 0 || k >= 1) continue;
    const s = smoke(r, Math.min(RAUCH_BILDER - 1, Math.floor(k * RAUCH_BILDER)));
    if (s) out.sprite2d(s.name, ox + rx + s.x * KORN + grid(([-9, 7, 1][i] * k + 2) * p.side), oy + ry + s.y * KORN - grid((20 + i * 9) * k + 6 + i * 3), KORN, WHITE, 0, 1, tmpL);
  }
  if (p.since <= 0.4 || p.since >= 1.9 || shots === 0) return;
  const fade = Math.min(1, (1.9 - p.since) / 0.8);
  for (let i = 0; i < 16; i++) {
    const y = i * KORN;
    const x = Math.sin(g.time * 3.1 - y * 0.16 + (p.side > 0 ? 0 : 2)) * (1 + y * 0.09);
    out.fill(ox + rx + grid(x), oy + ry - 4 - y, KORN, KORN, [0.62 * tmpL[0] * fade, 0.62 * tmpL[1] * fade, 0.68 * tmpL[2] * fade]);
  }
}

const STEP = 8,
  WIDE = PISTOL.mag * STEP - 2;

/** Mit zwei Waffen steht das Leben zwischen ihnen, über den Patronen: links das Herz, rechts der Sprung */
const REST = 20;
export const between = ({ ui }: Frame): { life: Shift; dash: Shift } => ({ life: { fromMid: -REST - WIDE - 8, y: -20 - nose(ui) }, dash: { fromMid: REST + WIDE - 53, y: -1 - nose(ui) } });
/** Im Helm ragt unten in der Mitte der Nasenbügel ins Bild: dort rückt alles um so viel höher */
const nose = (ui: Ui): number => (ui.helm ? 14 : 0);

/** Die Patronen eines Magazins, von x aus nach rechts (dir 1) oder links (−1): die letzte ist die, die zuerst fehlt */
function rounds({ r, ui }: Frame, p: Piece, show: number, low: boolean, x: number, top: number, dir: 1 | -1): void {
  const blink = Math.floor(ui.clock * 6) & 1;
  for (let i = 0; i < PISTOL.mag; i++) {
    const full = i < show;
    const s = sprite(r, full ? 'patrone1' : 'patrone0', () => round(full));
    if (!s) continue;
    // die eben verschossene springt noch kurz hoch
    const jump = !full && i === p.ammo && p.since < 0.09 ? -2 : 0;
    const at = dir > 0 ? x + i * STEP : x - i * STEP - 6;
    r.hud.sprite2d(s.name, at + 1, top + 1, KORN, INK);
    r.hud.sprite2d(s.name, at, top + jump, KORN, full && p.reloading ? [0.75, 0.75, 0.75] : WHITE, full && low && blink ? 0.4 : 0);
  }
}

/**
 * Unten in der Mitte, auf einer Höhe mit dem Leben: was im Magazin steckt (Zahl und Patronen), dahinter der Vorrat, darüber der
 * Name. Dort liegt weder die Waffe noch die Hand, auch nicht beim Rückstoß. Mit zweien liegen links und rechts die Patronen der
 * einen und der anderen, dazwischen der Vorrat.
 */
export function drawAmmo(f: Frame): void {
  const { r, g, ui, W, H, cx } = f;
  const { pistol, ammo } = towerOf(g)!;
  const { guns, right } = pistol;
  const hud = r.hud;
  const two = guns.length > 1;
  // (in einem schmalen Bild rückt sie von Leben, Siegeln und Kerzen ab)
  const x0 = Math.round(cx - WIDE / 2 - 4 + Math.max(0, Math.min(14, (400 - W) / 4)));
  const top = H - 24 - nose(ui);
  const low = pistol.ammo <= 2 * guns.length;
  const loading = guns.every((p) => p.reloading || p.ammo === 0) && guns.some((p) => p.reloading);
  const out = pistol.ammo + pistol.rest === 0;
  const blink = Math.floor(ui.clock * 6) & 1;
  // beim Laden rutschen sie eine nach der anderen nach
  const show = (p: Piece): number => (p.reloading ? Math.max(p.ammo, Math.floor(p.loaded * pistol.next(p))) : p.ammo);
  if (two) for (const p of guns) rounds(f, p, show(p), low, Math.round(cx) + REST * p.side, top, p.side);
  else {
    rounds(f, right, show(right), low, x0, top, 1);
    if (right.reloading) hud.text('' + show(right), x0 - 5, top, 2, DIM, 1);
    else hud.text('' + right.ammo, x0 - 5, top, 2, right.ammo === 0 ? (blink ? HOT : OFF) : low ? HOT : WHITE, 1, low ? 0.4 : 0.1);
  }
  // der Vorrat: leuchtet auf, wenn etwas dazukommt – und was es war, steigt darüber auf
  const xr = two ? Math.round(cx) + 1 : x0 + WIDE + 6;
  const { n, t } = ammo.got;
  const { rest } = pistol;
  const fresh = Math.max(0, 1 - t / 0.5);
  hud.text('' + rest, xr, top, 2, rest === 0 ? (blink ? HOT : OFF) : fresh > 0 ? BRASS : rest <= PISTOL.mag * guns.length ? [1, 0.62, 0.3] : LAV, two ? 0.5 : 0, fresh * 0.8);
  if (t < 1.1) hud.text('+' + n, two ? xr + 13 : xr, top - 11 - Math.round(Math.min(1, t * 4) * 4), 1, BRASS, 0, 0.6 * (1 - t / 1.1));
  // darüber ihr Name – oder was gerade wichtiger ist (auf dem Handy sagt vom Laden der Knopf)
  const mid = two ? cx : x0 + WIDE / 2,
    line = two ? top - (ui.touch ? 47 : 33) : top - 11;
  const say = (text: string, col: RGB, glow = 0): void => hud.text(text, mid, line, 1, col, 0.5, glow);
  if (out) say(ammo.lying.length ? 'HOL MUNITION' : 'LEER - SCHLAG ZU', blink ? HOT : BRASS, 0.4);
  else if (ui.touch) return;
  else if (loading) say('LÄDT ...', blink ? BRASS : DIM, 0.3);
  else if (low && pistol.ammo > 0 && pistol.canReload) say(ui.pad ? 'B: LADEN' : 'R: LADEN', blink ? BRASS : LAV, 0.2);
  else if (rest === 0) say(two ? 'LETZTE MAGAZINE' : 'LETZTES MAGAZIN', blink ? HOT : LAV, 0.2);
  // (mit zweien sagt es das Bild)
  else if (!two) say(PISTOL.name, LAV);
}
