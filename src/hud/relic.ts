// Das Relikt im Bild (game/weapons/relic.ts): die Waffe selbst mit allem, was sich an ihr bewegt, und ihre Anzeige unten rechts –
// Schuss und Vorrat, der Kern, der Rausch mit der Entladung. Gezeichnet ist sie in Lagen (art/waffen/relikt.ts); hier werden sie
// jedes Bild neu übereinandergelegt: hinten das Magazin mit seinen Ampullen, der Kopf, der Leib, und darauf, was leuchtet.
import { ampullen, type Gestalt, JE, type Lagen, schluessel } from '../art/waffen/relikt';
import { type Bild, koerne } from '../art/waffen/bank';
import { lagen } from '../art/waffen/relikt-vorrat';
import { clamp } from '../core/util';
import { CORES, stageAt } from '../game/data/arms';
import { PERKS } from '../game/data/perks';
import { DISCHARGE_LEVEL } from '../game/weapons/discharge';
import { LEVEL_TIME } from '../game/notes';
import { BEAST, HONE, HONE_MAX, LOAD_IN, LOAD_LOCK, MASTER, type Piece, type Relic, type RelicCore, ROMAN, strength, TIP } from '../game/weapons/relic';
import type { RGB } from '../gfx/renderer';
import type { Frame } from './face';
import { flash, flying, grid, hang, HOT, light, lit, place, smokes, sprite } from './hand';
import { drawArm, foreseeArm, raised } from './schubarm';
import { CYAN, DIM, INK, LAV, OFF, radarSpot, RADAR_SCALE, WHITE, YELLOW } from './kit';

/** Was in jeder Hand zuletzt zu sehen war: Solange die neue Gestalt noch gezeichnet wird, bleibt es im Bild */
const shown = new Map<number, [Gestalt, Lagen]>();
/** Wie schnell der Kopf sich regt (Bilder je Sekunde): Lichtbögen zucken, das Blatt läuft, die Flamme flackert */
const SPEED = { leer: 0, arc: 14, blast: 0, plasma: 9, saw: 16, burn: 10, lead: 0 } as const;
/** So lange (s) fehlt das Sägeblatt nach dem Schuss */
const NO_BLADE = 0.3;

export function drawRelic(f: Frame): void {
  const relic = f.g.rules.relic!;
  koerne(1);
  light(f);
  foresee(f);
  const t = relic.turning;
  const old = t > 0.5 && relic.was.length > 0;
  const forms = old ? relic.was : relic.forms;
  forms.forEach((form, i) => hold(f, form, relic.pieces[Math.min(i, relic.pieces.length - 1)], t > 0 ? change(relic.how, old, t, form.seite, f.ui.clock) : STILL));
  flying(f, relic.lead.cases);
  drawArm(f);
}

/** Wie eine Verwandlung sie bewegt und zum Leuchten bringt (`white`: 0..1, so weit ist sie weißglühend) */
interface Change {
  dx: number;
  dy: number;
  white: number;
  /** frisch da: 1..0 */
  fresh: number;
}
const STILL: Change = { dx: 0, dy: 0, white: 0, fresh: 0 };
function change(how: Relic['how'], old: boolean, t: number, side: number, clock: number): Change {
  // k: 0..1 durch die Hälfte, in der wir gerade sind
  const k = old ? 1 - (t - 0.5) * 2 : 1 - t * 2;
  if (how === 'swap') {
    // Kopf getauscht: Die alte taucht weg, die neue kommt herauf
    const dip = old ? k : 1 - k;
    return { dx: 0, dy: dip * dip * 128, white: 0, fresh: old ? 0 : 1 - k };
  }
  const tremble = Math.sin(clock * 95) * 1.6 * (old ? k : 0);
  // sie wächst: hebt sich ins Bild, zittert, glüht weiß – und schlägt als neue Waffe wieder herunter
  if (how === 'grow') return { dx: tremble, dy: old ? -16 * k * (2 - k) : -16 * (1 - k) ** 3, white: old ? k * k : (1 - k) ** 2, fresh: old ? 0 : 1 - k };
  // zwei verschmelzen: Beide schieben sich zur Mitte, dort bleibt eine
  return { dx: old ? -side * 62 * k * k + tremble : 0, dy: old ? 0 : -8 * (1 - k) ** 2, white: old ? k ** 3 : (1 - k) ** 2, fresh: old ? 0 : 1 - k };
}

/** Was gleich gebraucht werden könnte, wird schon gezeichnet: die nächste Stufe und was am Altar zur Wahl steht */
function foresee({ g }: Frame): void {
  const relic = g.rules.relic!;
  // (nimmt er zum Plasma den Zwilling, sieht man kurz beide)
  const fuse = (k: string | null): void => {
    if (k === 'plasma') for (const seite of [1, -1] as const) lagen({ stufe: relic.stufe, kern: 'plasma', seite, meister: false });
  };
  if (g.choice?.includes('twin')) fuse(g.core);
  foreseeArm(g);
  if (relic.growth > 0.6 && relic.wuchs < relic.top) for (const next of relic.look(relic.kern, relic.wuchs + 1)) lagen(next);
  for (const p of g.pickups) {
    if (!p.orbit || p.kind !== 'core') continue;
    for (const next of relic.look(p.core as RelicCore)) lagen(next);
    if (g.perks.twin) fuse(p.core);
  }
}

/** Blei: der Lauf, der eben geschossen hat, ist zurückgelaufen; ab der dritten Stufe dreht sich das Bündel */
const leadPic = (stufe: number, w: Piece, turned: number): number => (stufe > 2 ? Math.floor(turned) % 4 : w.since > 0.045 ? 0 : stufe === 1 ? 1 : w.shots & 1 ? 1 : 2);

function hold(f: Frame, form: Gestalt, w: Piece, { dx: ox, dy: oy, white, fresh }: Change): void {
  const { r, g } = f;
  const relic = g.rules.relic!;
  const before = shown.get(form.seite);
  const found = lagen(form, !before);
  // (beim Wachsen ist die neue Form noch die alte Zeichnung, bis der Gehilfe fertig ist: Dann sieht man eben sie noch einen Augenblick)
  const [look, L] = found ? [form, found] : before!;
  if (found) shown.set(form.seite, [form, found]);
  const key = 'relikt_' + schluessel(look);
  const side = form.seite || 1;
  const out = r.hands;

  const at = hang(f, side);
  const load = w.load;
  // beim Laden kippt sie nach unten weg, beim Verwandeln ganz aus dem Bild; der Rückstoß schiebt sie am Lauf entlang zurück
  const low = load >= 0 ? Math.sin(Math.PI * clamp(load / 0.92, 0, 1)) * 22 : 0;
  const back = w.kick;
  const shake = look.meister && w.since < 0.12 && relic.kern !== 'blast' ? Math.sin(f.ui.clock * 90) * 0.8 : 0;
  // beim Schub nach vorn braucht er den linken Arm: Die Waffe weicht nach rechts unten, die in der linken Hand verschwindet ganz
  const arm = raised(g.dash);
  const x = at.x + grid(form.seite * back * 4 + shake + ox + arm * (form.seite < 0 ? -40 : form.seite ? 44 : 78)),
    y = at.y + grid(low + oy + back * 7 + arm * (form.seite < 0 ? 130 : 14));
  // weißglühend: heller als hell, dann überstrahlt es
  const hot: RGB | null = white > 0.02 ? [lit[0] + white * 3.2, lit[1] + white * 3.2, lit[2] + white * 3.2] : null;
  const put = (name: string, b: Bild, dx = 0, dy = 0, glow = 0, alpha = 1, bright = false): void => {
    if (b.pix.w < 2 && b.pix.h < 2) return;
    const s = sprite(place(r), key + name, () => b);
    if (s) out.sprite2d(s.name, x + s.x + grid(dx), y + s.y + grid(dy), 1, WHITE, hot ? Math.max(glow, white * 0.8) : glow, alpha, hot ?? (bright ? WHITE : lit));
  };

  // ---- Mündungsfeuer: hinter dem Kopf
  const col = relic.color;
  if (oy < 6 && (!arm || form.seite >= 0)) {
    const R = { leer: 17, arc: 15, blast: 26, plasma: 13, saw: 12, burn: 20, lead: 16 }[look.kern];
    // (es blitzt aus jeder; bei mehreren ist jeder Blitz kleiner)
    const r1 = L.muendungen.length > 1 ? Math.round(R * 0.74) : R;
    // (beim Blei nur aus der, die eben dran war – und dort brennt Pulver)
    if (look.kern === 'lead') {
      // (das Bündel feuert immer oben: Dort ist bei jedem Schuss ein anderer Lauf)
      const [mx, my] = L.muendungen[look.stufe > 2 ? 0 : (w.shots + 1) % L.muendungen.length];
      flash(f, w.since, w.shots, x + Math.round(mx), y + Math.round(my), R);
    } else L.muendungen.forEach(([mx, my], i) => flash(f, w.since, w.shots + i, x + Math.round(mx), y + Math.round(my), r1, [look.kern, col]));
    const [mx, my] = L.muendungen[0];
    if (look.kern === 'leer' || look.kern === 'blast' || look.kern === 'lead') smokes(f, w.since, x + Math.round(mx), y + Math.round(my), side, 0.8);
  }

  // ---- Magazin: das leere rutscht zur Seite hinaus und fällt, ein volles gleitet von dort herein
  const n = ampullen(look),
    je = JE[look.kern];
  const { gurt } = L;
  let full = Math.ceil(w.ammo / je),
    slide = 0,
    fall = 0,
    there = true;
  if (load >= 0) {
    if (load < LOAD_IN) {
      const k = load / 0.2;
      slide = Math.min(1, k * k) * 30 + Math.max(0, k - 1) * 16;
      fall = k > 1 ? (k - 1) * (k - 1) * 60 : 0;
      there = fall < 130;
    } else {
      slide = (1 - clamp((load - LOAD_IN) / (LOAD_LOCK - LOAD_IN), 0, 1)) ** 2 * 44;
      fall = slide * 0.5;
      // die Ampullen gehen eine nach der anderen an, sobald es eingerastet ist
      full = gurt ? n : Math.floor(clamp((load - LOAD_LOCK) / (0.96 - LOAD_LOCK), 0, 1) * (w.poor ? Math.ceil(n / 2) : Math.min(n, Math.ceil((w.ammo + relic.spare) / je))));
    }
  }
  if (there) {
    put('_mag', L.magazin, side * slide, fall);
    const last = w.since < 0.1 && load < 0 ? full : -1;
    // der Gurt läuft: Mit jedem Schuss rückt jede Patrone an den Platz der vor ihr
    const step = gurt && load < 0 ? Math.max(0, 1 - w.since / 0.05) : 0;
    for (let i = 0; gurt && i < n; i++) if (i < full) put('_amp' + i, L.ampulle[i], side * slide - gurt[i][0] * step, fall - gurt[i][1] * step);
    for (let i = 0; !gurt && i < n; i++) {
      // die eben verschossene blitzt noch einmal auf
      if (i < full) put('_amp' + i, L.ampulle[i], side * slide, fall, 0.45, 1, true);
      else if (i === last) put('_amp' + i, L.ampulle[i], side * slide, fall - 1, 1, 0.8, true);
    }
  }

  // ---- Kopf
  const beat = Math.floor(f.ui.clock * SPEED[look.kern]);
  const frames = L.kopf.length;
  const pic = look.kern === 'lead' ? leadPic(look.stufe, w, relic.lead.turned) : look.kern === 'saw' ? (w.since < NO_BLADE || (load >= 0 && load < LOAD_LOCK) ? 3 : beat % 3) : look.kern === 'plasma' ? (w.since < 0.08 ? 1 : (beat >> 2) & 1) : look.kern === 'arc' && look.stufe > 3 ? (beat % 3) + (relic.orbs.charge < 0.75 ? 3 : 0) : beat % frames;
  put('_kopf' + pic, L.kopf[pic]);

  // ---- Leib, die Blätter der Rosette (so weit ist es zur nächsten Stufe), die Kammer
  if (arm > 0 && L.frei) put('_frei', L.frei);
  else put('_leib', L.leib);
  const leaves = Math.floor(relic.growth * 8);
  for (let i = 0; i < 8; i++) {
    // (das eben erst angegangene leuchtet auf)
    if (i < leaves) put('_blatt' + i, L.blatt[i], 0, 0, i === leaves - 1 && relic.leaf < 0.7 ? 1 - relic.leaf : 0.35, 1, true);
    else if (i === leaves) {
      // das nächste glimmt, je näher es ist, desto heller
      const k = (relic.growth * 8) % 1;
      if (k > 0.1) put('_blatt' + i, L.blatt[i], 0, 0, 0, 0.55 * k, true);
    }
  }
  // die Kammer: glüht mit jedem Schuss auf, im Rausch pulst sie, und frisch verwandelt gleißt sie
  const heat = g.level >= 4 ? (0.16 + 0.12 * Math.sin(f.ui.clock * (g.level >= 6 ? 13 : 8))) * (g.level >= 6 ? 1.7 : 1) : g.level >= 2 ? 0.08 : 0;
  const glow = clamp(Math.max(1 - w.since / 0.22, heat, fresh * 2.4, relic.got.t < 0.4 ? 0.5 - relic.got.t : 0), 0, 1);
  if (glow > 0.03) put('_glut', L.glut, 0, 0, glow * 0.5, glow * 0.8, true);
}

// ---------------------------------------------------------------- Anzeige

const TROUGH: RGB = [0.14, 0.09, 0.22];
/** So breit ist sie, rechts unten */
const WIDE = 72;

export function drawRelicPanel(f: Frame): void {
  const { r, g, ui, cx, W, H } = f;
  const { hud } = r;
  const relic = g.rules.relic!;
  const { stages } = g.rules;
  const now = stageAt(stages, g.level);
  const x1 = W - 8,
    x0 = x1 - WIDE;
  const blink = (Math.floor(ui.clock * 6) & 1) === 1;
  const col = relic.color;

  // ---- Rausch: vier Felder, eines je Stufe. Fällt er gleich eine, flackert die Leiste.
  const y = H - 12;
  const od = g.overdrive > 0;
  const up = g.notes.levelT > 0 ? LEVEL_TIME - g.notes.levelT : -1;
  const fades = g.fading > 0 && Math.floor(ui.clock * 14) & 1;
  const pulse = od ? 0.6 + 0.4 * Math.sin(ui.clock * 14) : 1;
  const c: RGB = fades ? OFF : [now.col[0] * pulse, now.col[1] * pulse, now.col[2] * pulse];
  const bar = WIDE - 22;
  hud.fill(x0 - 1, y - 1, bar + 2, 7, INK);
  hud.fill(x0, y, bar, 5, TROUGH);
  const full = Math.round(bar * g.heat);
  if (full > 0) hud.fill(x0, y, full, 5, c, fades ? 0 : 0.12 + g.heat * 0.14);
  for (const { at } of stages) if (at > 0) hud.fill(x0 + Math.round(bar * at), y, 1, 5, g.heat >= at ? INK : OFF);
  if (up >= 0 && up < 0.5) {
    const sx = Math.round((up / 0.3) * (bar + 12)) - 12;
    const a = Math.max(0, sx),
      b = Math.min(full, sx + 12);
    if (b > a) hud.fill(x0 + a, y, b - a, 5, WHITE, 1);
  }
  hud.text('x' + g.level, x1, y - 5, 2, up >= 0 && up < 0.2 ? WHITE : fades ? OFF : now.col, 1, up >= 0 && up < 0.5 ? 0.9 : 0.15 + g.heat * 0.2);

  // ---- Entladung: ihr Zeichen leuchtet, sobald sie bereit ist (mit Touch-Steuerung leuchtet stattdessen deren Knopf)
  const ready = g.discharge.ready;
  const throb = 0.85 + 0.15 * Math.sin(ui.clock * 9);
  const base = g.core ? col : now.col;
  const dc: RGB = ready ? [(base[0] * 0.7 + 0.3) * throb, (base[1] * 0.7 + 0.3) * throb, (base[2] * 0.7 + 0.3) * throb] : OFF;
  hud.fill(x0 + Math.round(bar * stages.find((s) => s.level >= DISCHARGE_LEVEL)!.at) - 1, y - 3, 3, 2, ready ? WHITE : OFF, ready ? 0.6 : 0);
  if (!ui.touch) hud.sprite2d('waveicon', x1 - 14, y - 20, 1, dc, ready ? 0.6 : 0);

  // ---- Schuss und Vorrat: groß, was drinsteckt, daneben, was noch da ist
  const { ammo, spare, loading } = relic;
  const ay = y - 21;
  const low = ammo <= Math.ceil((relic.size * relic.pieces.length) / 4);
  const text = '' + ammo;
  hud.text(text, x0, ay, 2, loading ? DIM : ammo === 0 ? (blink ? HOT : OFF) : low ? HOT : WHITE, 0, low && !loading ? 0.4 : 0.1);
  const got = Math.max(0, 1 - relic.got.t / 0.6);
  const sx = x0 + hud.textWidth(text, 2) + 4;
  hud.text('/' + spare, sx, ay + 6, 1, spare === 0 ? (blink ? HOT : OFF) : got > 0 ? WHITE : relic.low ? [1, 0.62, 0.3] : LAV, 0, got);
  if (relic.got.t < 1.1 && relic.got.n > 0) hud.text('+' + relic.got.n, x0 - 5, ay + 6 - Math.round(Math.min(1, relic.got.t * 4) * 4), 1, col, 1, 0.6);

  // ---- Kern: Zeichen, Name, wie stark er ist – ohne Kern steht da, wie weit sie gewachsen ist
  const ky = ay - 22;
  const name = relic.master ? MASTER[g.core as RelicCore].name : g.core ? CORES[g.core].name : 'RELIKT';
  const grade = strength(relic.level);
  hud.text(name + grade, x1, ky, 1, col, 1, 0.35);
  if (g.core) hud.sprite2d('core_' + g.core + (Math.floor(ui.clock * 6) & 1), x1 - hud.textWidth(name + grade) - 20, ky - 5, 1, WHITE);

  // ---- Stufe: drei Felder – mit einem Kern, in dem ein Tier schläft, vier –, das nächste füllt sich mit jedem Kill
  const gy = ay - 9;
  const now3 = relic.how === 'grow' && relic.turning > 0;
  const label = ROMAN[relic.stufe];
  hud.text(label, x1, gy - 2, 1, now3 && blink ? WHITE : col, 1, now3 ? 1 : 0.5);
  const fields = relic.top,
    seg = fields > 3 ? 11 : 15;
  for (let i = 0; i < fields; i++) {
    const sx = x0 + i * (seg + 2);
    hud.fill(sx - 1, gy - 1, seg + 2, 5, INK);
    hud.fill(sx, gy, seg, 3, TROUGH);
    const k = i < relic.stufe ? 1 : i === relic.stufe ? relic.growth : 0;
    const w = Math.round(seg * k);
    const flare = (now3 && i === relic.stufe - 1) || (i === relic.stufe && relic.leaf < 0.35);
    if (w > 0) hud.fill(sx, gy, w, 3, flare ? WHITE : i < relic.stufe ? col : [col[0] * 0.7, col[1] * 0.7, col[2] * 0.7], flare ? 0.9 : i < relic.stufe ? 0.4 : 0.1);
  }

  // ---- was zu tun ist
  const say = (s: string, tint: RGB, glow = 0.3): void => hud.text(s, x1, ky - 12, 1, tint, 1, glow);
  if (loading) say(relic.pieces.every((w) => w.poor) ? 'SAMMELT SICH ...' : 'LÄDT ...', blink ? col : DIM);
  else if (relic.low && spare < relic.size && !ui.touch) say('HOL AMPULLEN', blink ? [1, 0.62, 0.3] : LAV);
  else if (low && relic.canLoad && !ui.touch && !ui.pad && relic.pieces.length === 1) say('R: LADEN', blink ? col : LAV, 0.2);

  calls(f, up, od, ready, now.col);
}

/** Am Fadenkreuz: der Ruf einer neuen Stufe des Rauschs, und die Tasten, solange man sie noch nicht kennt */
function calls({ g, r, ui, cx, H }: Frame, up: number, od: boolean, ready: boolean, col: RGB): void {
  const { hud } = r;
  const { stages } = g.rules;
  const called = up >= 0 && g.level < stages[stages.length - 1].level;
  if (called) {
    const { name } = stageAt(stages, g.level);
    // (rechts neben der Waffe, sonst stünde es auf ihrem Kopf; zwischen zweien ist in der Mitte Platz)
    const nx = g.rules.relic!.dual ? Math.round(cx - hud.textWidth(name) / 2) : cx + 64;
    for (let i = 0; i < name.length; i++) {
      const k = clamp(1 - Math.abs(up - 0.08 - i * 0.03) / 0.09, 0, 1);
      hud.text(name[i], nx + i * 6, H / 2 + 24 - Math.round(4 * k), 1, k > 0.3 || (up < 0.7 && Math.floor(up * 14) & 1) ? WHITE : col, 0, 0.6 + 0.4 * k);
    }
  }
  const { cry } = g.notes;
  if (cry.t < cry.time) return;
  if (g.dash.tipT > 0 && g.dash.count === 0) {
    if (Math.floor(ui.clock * 5) & 1) hud.text(ui.touch ? 'KNOPF RECHTS UNTEN: SCHUB!' : ui.pad ? 'A: SCHUB!' : 'SHIFT: SCHUB!', cx, H / 2 + 24, 1, CYAN, 0.5, 0.8);
  } else if (g.discharge.tipT > 0 && ready && !called && Math.floor(ui.clock * 3) % 3 !== 0) {
    // (erst, wenn der Ruf der neuen Stufe verklungen ist, er steht auf derselben Zeile)
    hud.text(ui.touch ? 'KNOPF RECHTS: ENTLADUNG' : ui.pad ? 'B: ENTLADUNG' : 'RECHTSKLICK: ENTLADUNG', cx, H / 2 + 24, 1, od ? YELLOW : col, 0.5, 0.6);
  }
}

/** Die Wahl am Altar: zwei Kerne – oder behalten, was man hat. Rechts oben steht, was sie vollendet. */
export function coreCards(relic: Relic, core: string | null, owned: Record<string, number>): { name: string; desc: string; col: RGB; icon?: string; note?: string; noteCol?: RGB }[] {
  const cards = relic.offer!.map((k) => {
    const m = MASTER[k];
    const n = relic.would(k);
    const own = k === core;
    return {
      name: CORES[k].name + (own ? strength(n) : ''),
      desc: relic.wakes(k) ? BEAST[k].wakes : own ? 'DEIN KERN WIRD NOCH STÄRKER' : relic.wuchs > 3 ? BEAST[k].can : TIP[k],
      col: CORES[k].col,
      icon: 'corn_' + k,
      note: owned[m.perk] ? '= ' + m.name : '+ ' + PERKS[m.perk].name,
      noteCol: owned[m.perk] ? YELLOW : PERKS[m.perk].col,
    };
  });
  return [...cards, {
    name: core ? 'BEHALTEN' : 'OHNE KERN',
    ...(relic.honed < HONE_MAX ? { desc: '+' + Math.round(HONE * 100) + '% TEMPO UND VOLLE MAGAZINE', note: `SCHLIFF ${relic.honed + 1}/${HONE_MAX}`, noteCol: YELLOW } : { desc: 'DAFÜR SIND ALLE MAGAZINE VOLL' }),
    col: LAV,
    icon: 'corn_vial',
  } as (typeof cards)[0]];
}

const spot = { x: 0, y: 0 };
/** Ampullen auf dem Radar; wer knapp ist, sieht die nächsten auch von weit her */
export function radarVials({ g, r, ui }: Frame, cx: number, cy: number): void {
  const { low } = g.rules.relic!;
  for (const p of g.pickups) {
    if (p.kind !== 'vial' || (!low && Math.hypot(p.x - g.x, p.z - g.z) * RADAR_SCALE > 18)) continue;
    radarSpot(g, p.x, p.z, spot);
    const big = low && Math.floor(ui.clock * 5) & 1 ? 3 : 2;
    r.hud.fill(Math.round(cx + spot.x - big / 2), Math.round(cy + spot.y - big / 2), big, big, CORES[p.core].col, 0.7);
  }
}
