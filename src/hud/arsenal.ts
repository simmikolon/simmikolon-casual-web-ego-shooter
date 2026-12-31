// Das klassische Arsenal im Bild (game/weapons/arsenal.ts): die Waffe in der Hand – oder zwei, eine an jedem Rand – und ihre Anzeige unten rechts:
// was im Magazin steckt, Patrone für Patrone, was in den Taschen ist, und was sonst noch am Gürtel hängt.
//
// Jede Haltung ist ein gezeichnetes Bild (art/waffen/arsenal/arsenal.ts), an dem der Lauf schon richtig steht. Hier wird nur entschieden, welches
// gerade dran ist (pose), und es wird im Ganzen geschoben: beim Gehen, Schwenken, Wechseln, im Rückstoß. Nie verzerrt oder gedreht – sonst zeigte
// der Lauf nicht mehr aufs Fadenkreuz.
import { type Ansicht, nameVon, type Zeichnung } from '../art/waffen/arsenal/arsenal';
import { seitlich } from '../art/waffen/arsenal/fund';
import { ansicht, bereite } from '../art/waffen/arsenal/vorrat';
import { koerne } from '../art/waffen/bank';
import { clamp } from '../core/util';
import type { Pix } from '../gfx/pix';
import { stageAt, STAGES } from '../game/data/arms';
import { KALIBER, WAFFEN, WAFFEN_IDS, type WaffenId, WAHN } from '../game/data/arsenal';
import { LEVEL_TIME } from '../game/notes';
import { type Arsenal, DRIN, type Hand, KOMMT, PUMPE, RASTET, SCHNAPPT } from '../game/weapons/arsenal';
import { DISCHARGE_LEVEL } from '../game/weapons/discharge';
import type { RGB } from '../gfx/renderer';
import type { Frame } from './frame';
import { flash, flying, grid, hang, HOT, light, lit, place, smokes, sprite } from './hand';
import { CYAN, DIM, INK, LAV, OFF, radarSpot, RADAR_SCALE, WHITE, YELLOW } from './kit';
import { drawArm, foreseeArm, raised } from './schubarm';

/** Was in jeder Hand zuletzt zu sehen war: Fehlt ein Bild noch, bleibt es stehen */
const shown = new Map<number, [Ansicht, Zeichnung]>();
/** Mündungsfeuer: halbe Größe; und so viel Rauch */
const FEUER: Record<WaffenId, number> = { pistole: 21, flinte: 34, uzi: 16, plasma: 21 };
/** Nach dem Schuss (s): So lange stehen die Klauen offen, so lange ist die Kammer dunkel, bis dahin sammelt sie sich neu */
const PLASMA = [0.06, 0.17, 0.33] as const;

/** Welche Haltung – und wohin geschoben (Bildpunkte; dx nach außen) */
interface Pose {
  haltung: string;
  dx: number;
  dy: number;
}
const weich = (k: number): number => {
  const c = clamp(k, 0, 1);
  return c * c * (3 - 2 * c);
};

function pose(a: Arsenal, h: Hand, schnell: number, zeit: number): Pose {
  const { laden, paar, id } = a;
  // (in der Kammer der Plasmakanone tobt es, auch wenn er sie nur hält)
  const ruhe = h.ammo <= 0 && (id === 'pistole' || id === 'plasma') ? 'leer' : id === 'plasma' ? ['ruhe', 'ruhe1', 'ruhe2'][Math.floor(zeit * 7) % 3] : 'ruhe';
  if (laden.t < 0) {
    const s = h.since / schnell;
    let haltung = ruhe;
    if (id === 'flinte') {
      const [zu, vor] = PUMPE;
      if (s < 0.06) haltung = 'feuer';
      else if (s < zu - 0.03) haltung = 'rueck';
      else if (s < zu + 0.04 || (s > vor - 0.02 && s < vor + 0.05)) haltung = 'pump1';
      else if (s < vor) haltung = 'pump2';
    } else if (id === 'plasma') {
      if (s < PLASMA[0]) haltung = 'feuer';
      else if (s < PLASMA[1]) haltung = 'rueck';
      else if (s < PLASMA[2] && h.ammo > 0) haltung = 'sammelt';
    } else if (s < (id === 'uzi' ? 0.03 : 0.04)) haltung = 'feuer';
    else if (s < (id === 'uzi' ? 0.056 : 0.095)) haltung = 'rueck';
    return { haltung, dx: h.kick * 2.4, dy: h.kick * (a.def.beide ? 5 : 3.2) };
  }
  const p = laden.t;
  if (id === 'flinte') {
    if (laden.phase === 'auf') return p < 0.45 ? { haltung: 'ruhe', dx: 0, dy: weich(p / 0.45) * 16 } : { haltung: 'lade1', dx: 16 * (1 - weich((p - 0.45) / 0.55)), dy: 40 * (1 - weich((p - 0.45) / 0.55)) };
    if (laden.phase === 'zu') {
      if (!laden.leer) return { haltung: 'ruhe', dx: 0, dy: 26 * (1 - weich(p)) };
      return { haltung: p < 0.22 || (p > 0.62 && p < 0.8) ? 'pump1' : p < 0.8 ? 'pump2' : 'ruhe', dx: 0, dy: 20 * (1 - weich(p * 3)) };
    }
    // (die Hand kommt, drückt sie hinein, und die Waffe gibt einen Ruck nach)
    const haltung = p < 0.34 ? 'lade1' : p < DRIN ? 'lade2' : p < 0.86 ? 'lade3' : 'lade1';
    return { haltung, dx: 0, dy: p > DRIN && p < 0.75 ? -3 : 0 };
  }
  // ein neues Magazin: Sie kippt und kommt zur Mitte, das alte fällt, die linke Hand bringt das volle
  const z = id === 'pistole' && laden.leer ? 'z' : '';
  const ein = (1 - weich(p / 0.13)) ** 1;
  if (!paar) {
    if (p < 0.2) return { haltung: 'lade1' + z, dx: 26 * ein, dy: 44 * ein };
    if (p < 0.45) return { haltung: 'lade2' + z, dx: 0, dy: 0 };
    if (p < RASTET) return { haltung: 'lade3' + z, dx: 0, dy: 0 };
    if (p < SCHNAPPT) return { haltung: 'lade4' + z, dx: 0, dy: -5 * (1 - weich((p - RASTET) / 0.08)) };
    if (p < 0.92) return { haltung: 'lade5', dx: 0, dy: 4 * (1 - weich((p - SCHNAPPT) / 0.06)) };
    return { haltung: ruhe, dx: 0, dy: 6 * (1 - weich((p - 0.92) / 0.08)) };
  }
  // mit einer in jeder Hand: Beide werfen das Magazin ab, sinken aus dem Bild und kommen geladen wieder (die linke einen Hauch später)
  const q = p - (h.side < 0 ? 0.03 : 0);
  if (q < KOMMT) return { haltung: 'lade1' + z, dx: 26 * (1 - weich(q / 0.13)), dy: 44 * (1 - weich(q / 0.13)) + 190 * clamp((q - 0.17) / 0.2, 0, 1) ** 2 };
  return { haltung: q < SCHNAPPT && z ? 'leer' : 'ruhe', dx: 0, dy: 150 * (1 - weich((q - RASTET) / 0.24)) };
}

export function drawArsenal(f: Frame): void {
  const { g } = f;
  const a = g.rules.arsenal!;
  koerne(1);
  light(f);
  foreseeArm(g);
  // was er gleich brauchen könnte, wird schon gezeichnet: was er trägt, und was am Altar schwebt
  for (const b of a.besitz.values()) bereite(b.id, b.haende.length > 1);
  for (const p of g.pickups) if (p.waffe && (WAFFEN[p.waffe].paar || !a.besitz.has(p.waffe))) bereite(p.waffe, a.besitz.has(p.waffe));
  for (const h of [...a.haende].sort((x, y) => x.side - y.side)) hold(f, a, h);
  flying(f, a.cases);
  drawArm(f);
}

function hold(f: Frame, a: Arsenal, h: Hand): void {
  const { r, g } = f;
  const { side } = h;
  const zwei = a.paar;
  const schnell = g.overdrive > 0 ? WAHN : 1;
  const { haltung, dx, dy } = pose(a, h, schnell, g.time);
  const will: Ansicht = { art: a.id, haltung, seite: side, zwei };
  const before = shown.get(side);
  const fremd = !before || before[0].art !== a.id || before[0].zwei !== zwei;
  let z = ansicht(will);
  let zeigt = will;
  if (!z && fremd) z = ansicht((zeigt = { ...will, haltung: 'ruhe' }), true);
  if (z) shown.set(side, [zeigt, z]);
  else [zeigt, z] = before!;

  const at = hang(f, side);
  // beim Schub nach vorn braucht er den linken Arm: Die Waffe weicht zur Seite, die in der linken Hand (und die mit beiden gehaltene) sinkt ganz weg
  const arm = raised(g.dash);
  const both = !!a.def.beide;
  const s = a.sunk * a.sunk;
  const x = at.x + grid(side * (dx + s * 26) + arm * (side < 0 ? -40 : 50)),
    y = at.y + grid(dy + s * 150 + arm * (side < 0 || both ? 130 : 14));
  const [mx, my] = z.muendung;
  const feuer = h.since < 0.07 && a.laden.t < 0;
  if (feuer) flash(f, h.since, h.shots, x + Math.round(mx), y + Math.round(my), FEUER[a.id], a.def.kugel ? [a.id, a.color] : undefined);
  const pic = z.bild;
  const p = sprite(place(r), 'arsenal_' + nameVon(zeigt), () => pic);
  if (p) r.hands.sprite2d(p.name, x + p.x, y + p.y, 1, WHITE, 0, 1, lit);
  if (!a.def.hagel && !a.def.kugel && a.laden.t < 0 && a.sunk < 0.2) smokes(f, h.since, x + Math.round(mx), y + Math.round(my), side, both ? 1.3 : 0.8);
}

// ---------------------------------------------------------------- Anzeige

const TROUGH: RGB = [0.14, 0.09, 0.22];
/** So breit ist der Balken des Rauschs; alles steht rechtsbündig darüber, damit die Waffe frei bleibt */
const WIDE = 54;
/** ... links davon steht, wie oft die Punkte zählen */
const BALKEN = WIDE - 16;
/** Patronen: Breite, Höhe, Abstand von einer zur nächsten */
const PATRONE: Record<WaffenId, readonly [number, number, number]> = { pistole: [2, 5, 3], flinte: [4, 6, 6], uzi: [1, 4, 2], plasma: [4, 6, 5] };
/** So lange (s) stehen nach dem Wechseln Name und Gürtel da */
const ZEIGT = 2.2;

/** ∞ */
function endlos(hud: Frame['r']['hud'], x: number, y: number, col: RGB): void {
  for (const [dx, dy, w, h] of [[1, 0, 2, 1], [0, 1, 1, 2], [1, 3, 2, 1], [3, 1, 1, 1], [4, 2, 1, 1], [3, 2, 1, 1], [4, 1, 1, 1], [5, 0, 2, 1], [7, 1, 1, 2], [5, 3, 2, 1]]) hud.fill(x + dx, y + dy, w, h, col, 0.2);
}

export function drawArsenalPanel(f: Frame): void {
  const { r, g, ui, W, H } = f;
  const { hud } = r;
  const a = g.rules.arsenal!;
  const now = stageAt(g.level);
  const x1 = W - 8;
  const blink = (Math.floor(ui.clock * 6) & 1) === 1;
  const col = a.color;
  const od = g.overdrive > 0;

  // ---- Rausch: So viel zählen gerade die Punkte, und so weit ist es bis zur Entladung
  const y = H - 12;
  const pulse = od ? 0.6 + 0.4 * Math.sin(ui.clock * 14) : 1;
  const c: RGB = [now.col[0] * pulse, now.col[1] * pulse, now.col[2] * pulse];
  const x0 = x1 - BALKEN;
  hud.fill(x0 - 1, y - 1, BALKEN + 2, 5, INK);
  hud.fill(x0, y, BALKEN, 3, TROUGH);
  const full = Math.round(BALKEN * g.heat);
  if (full > 0) hud.fill(x0, y, full, 3, c, 0.12 + g.heat * 0.14);
  for (const s of STAGES) if (s.at > 0) hud.fill(x0 + Math.round(BALKEN * s.at), y, 1, 3, g.heat >= s.at ? INK : OFF);
  const up = g.notes.levelT > 0 ? LEVEL_TIME - g.notes.levelT : -1;
  const fades = g.fading > 0 && Math.floor(ui.clock * 10) & 1;
  hud.text('X' + g.level, x0 - 4, y - 2, 1, fades ? OFF : up >= 0 && up < 0.25 ? WHITE : now.col, 1, 0.4);
  // (von hier an ist sie bereit)
  const { ready } = g.discharge;
  hud.fill(x0 + Math.round(BALKEN * STAGES.find((s) => s.level >= DISCHARGE_LEVEL)!.at) - 1, y - 3, 3, 2, ready ? WHITE : OFF, ready ? 0.6 : 0);

  // ---- Magazin und Vorrat: groß, was drinsteckt, daneben, was noch in den Taschen ist
  const { ammo, size, loading } = a;
  const spare = a.spare();
  const ay = y - 19;
  const low = ammo <= size / 4;
  const got = a.got.cal && a.got.cal === a.def.kaliber ? Math.max(0, 1 - a.got.t / 0.6) : 0;
  const rest = spare === Infinity ? '/' : '/' + spare;
  const sx = x1 - hud.textWidth(rest) - (spare === Infinity ? 9 : 0);
  if (spare === Infinity) endlos(hud, x1 - 8, ay + 8, LAV);
  hud.text(rest, sx, ay + 6, 1, spare === 0 ? (blink ? HOT : OFF) : got > 0 ? WHITE : spare < size ? [1, 0.62, 0.3] : LAV, 0, got);
  hud.text('' + ammo, sx - 3, ay, 2, loading ? DIM : od ? YELLOW : ammo === 0 ? (blink ? HOT : OFF) : low ? HOT : WHITE, 1, (low || od) && !loading ? 0.4 : 0.1);

  // ---- Patrone für Patrone, je Hand eine Reihe
  const [pw, ph, step] = PATRONE[a.id];
  const { magazin } = a.def;
  let py = ay - 3;
  for (const h of a.haende) {
    py -= ph + 1;
    const wide = magazin * step - (step - pw);
    const px = x1 - wide;
    hud.fill(px - 1, py - 1, wide + 2, ph + 1, INK);
    for (let i = 0; i < magazin; i++) {
      const da = i < h.ammo;
      // (die eben verschossene blitzt noch auf)
      const eben = i === h.ammo && h.since < 0.09;
      if (da || eben) hud.fill(px + i * step, py, pw, ph - 1, eben ? WHITE : col, eben ? 0.9 : 0.15);
      else hud.fill(px + i * step, py + ph - 2, pw, 1, OFF);
      if (da && !a.def.hagel && !a.def.kugel) hud.fill(px + i * step, py + ph - 2, pw, 1, [0.85, 0.6, 0.22], 0.1);
    }
  }

  // ---- Darüber der Gürtel: Wechselt er, stehen Name und Waffen da, sonst nur ihre Tasten
  const zeigt = a.held < ZEIGT || a.next !== null;
  let gy = py - 10,
    gx = x1;
  if (a.besitz.size > 1) {
    if (zeigt) gy -= 5;
    gx = guertel(f, a, x1, gy, zeigt);
  }
  // Entladung: Ihr Zeichen leuchtet daneben, sobald sie bereit ist (mit Touch-Steuerung leuchtet stattdessen deren Knopf)
  if (ready && !ui.touch && !zeigt) {
    const throb = 0.85 + 0.15 * Math.sin(ui.clock * 9);
    hud.sprite2d('waveicon', gx - 17, gy - 3, 1, [(now.col[0] * 0.7 + 0.3) * throb, (now.col[1] * 0.7 + 0.3) * throb, (now.col[2] * 0.7 + 0.3) * throb], 0.6);
  }
  let ty = a.besitz.size > 1 || (ready && !zeigt) ? gy - 12 : py - 11;
  // (auf dem Touchscreen steht dort schon der Knopf für den Schub)
  if (zeigt && !ui.touch) {
    hud.text(a.werte().name, x1, ty, 1, col, 1, a.held < 0.5 ? 0.8 : 0.35);
    ty -= 11;
  }

  // ---- was zu tun ist
  const say = (s: string, tint: RGB, glow = 0.3): void => hud.text(s, x1, ty, 1, tint, 1, glow);
  if (a.got.t < 1.2 && a.got.cal && a.got.n > 0) say('+' + a.got.n + ' ' + KALIBER[a.got.cal].name, KALIBER[a.got.cal].col, 0.6);
  else if (low && a.canLoad && !ui.touch) say(ui.pad ? 'X: LADEN' : 'R: LADEN', blink ? col : LAV, 0.2);
  calls(f, ready, now.col, od);
}

/** Klein am Gürtel: hell genug, dass jede Farbe darauf steht */
function zeichen(id: WaffenId): Pix {
  const p = seitlich(id, 430);
  for (let i = 0; i < p.d.length; i += 4) p.d.fill(Math.round(255 * Math.min(1, 0.5 + (p.d[i] + p.d[i + 1] + p.d[i + 2]) / 700)), i, i + 3);
  return p;
}

/**
 * Alles, was er trägt, mit der Taste davor – oder (`voll` = false) nur die Tasten. Die in der Hand leuchtet, wofür nichts mehr da ist, ist fast
 * erloschen. Liefert, wo es links beginnt.
 */
function guertel({ r }: Frame, a: Arsenal, x1: number, y: number, voll: boolean): number {
  const { hud } = r;
  let x = x1;
  const now = a.next ?? a.id;
  for (const id of [...WAFFEN_IDS].reverse()) {
    const b = a.besitz.get(id);
    if (!b) continue;
    const on = id === now;
    const leer = a.bleibt(id) <= 0;
    const tint: RGB = on ? WAFFEN[id].col : leer ? OFF : LAV;
    if (voll) {
      const name = 'guertel_' + id;
      if (!r.rects[name] && !r.addSprite(name, zeichen(id))) continue;
      const q = r.rects[name];
      const zwei = b.haende.length > 1;
      x -= q.w;
      const at = y + 3 - Math.round(q.h / 2);
      hud.sprite2d(name, x + 1, at + 1, 1, INK);
      if (zwei) hud.sprite2d(name, x - 3, at - 3, 1, [tint[0] * 0.6, tint[1] * 0.6, tint[2] * 0.6], on ? 0.2 : 0);
      hud.sprite2d(name, x, at, 1, tint, on ? 0.35 : 0);
      x -= zwei ? 5 : 2;
    }
    x -= 5;
    hud.text('' + WAFFEN[id].platz, x, y, 1, on ? (voll ? WHITE : WAFFEN[id].col) : leer ? OFF : DIM, 0, on ? 0.4 : 0);
    if (on && !voll) hud.fill(x, y + 8, 5, 1, WAFFEN[id].col, 0.4);
    x -= voll ? 7 : 5;
  }
  return x + 5;
}

/** Am Fadenkreuz: die Tasten, solange man sie noch nicht kennt */
function calls({ g, r, ui, cx, H }: Frame, ready: boolean, col: RGB, od: boolean): void {
  const { hud } = r;
  const { cry } = g.notes;
  if (cry.t < cry.time) return;
  if (g.dash.tipT > 0 && g.dash.count === 0) {
    if (Math.floor(ui.clock * 5) & 1) hud.text(ui.touch ? 'KNOPF RECHTS UNTEN: SCHUB!' : ui.pad ? 'A: SCHUB!' : 'SHIFT: SCHUB!', cx, H / 2 + 24, 1, CYAN, 0.5, 0.8);
  } else if (g.discharge.tipT > 0 && ready && Math.floor(ui.clock * 3) % 3 !== 0) {
    hud.text(ui.touch ? 'KNOPF RECHTS: ENTLADUNG' : ui.pad ? 'B: ENTLADUNG' : 'RECHTSKLICK: ENTLADUNG', cx, H / 2 + 24, 1, od ? YELLOW : col, 0.5, 0.6);
  }
}

const spot = { x: 0, y: 0 };
/** Munition auf dem Radar; wer knapp ist, sieht die nächste auch von weit her */
export function radarMunition({ g, r, ui }: Frame, cx: number, cy: number): void {
  const { low } = g.rules.arsenal!;
  for (const p of g.pickups) {
    if (p.kind !== 'mun' || (!low && Math.hypot(p.x - g.x, p.z - g.z) * RADAR_SCALE > 18)) continue;
    radarSpot(g, p.x, p.z, spot);
    const big = low && Math.floor(ui.clock * 5) & 1 ? 3 : 2;
    r.hud.fill(Math.round(cx + spot.x - big / 2), Math.round(cy + spot.y - big / 2), big, big, KALIBER[p.cal!].col, 0.7);
  }
}
