// Das Gerippe im Bild (die Bilder selbst: art/gerippe.ts; was es tut: ai/rattler.ts; wie es klingt: klang/gerippe.ts).
// draw/bande.ts fragt an diesen Stellen her: march() einmal je Bild und Mann (Blick, Gang, Geräusche), guise() nach dem Bild, das es gerade zeigt,
// topple() danach, wie es fällt, echo() und land() für das, was dabei zu hören ist, stand() führt es im Zoo vor. ai/rattler.ts meldet jeden Schuss
// (rattled), und draw/brood.ts lässt sich von eyes() die Augen anzünden.
//
// Alles hier ist nur Schau, wie in bande.ts: gewürfelt wird mit dem Keim der Figur (dice), nie mit Math.random.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { angDiff, clamp } from '../../core/util';
import type { MoveName } from '../../art/figur';
import { GERIPPE } from '../../art/gerippe';
import { aimTime, DO_GUN, DO_LULL, DO_ROLL, GAP, MUZZLE_Y, ROLL_TIME, ROUNDS } from '../ai/rattler';
import { S_CHASE, S_RECOVER, S_SPAWN, S_WINDUP } from '../common';
import { GLARE } from '../data/enemies';
import { bowl, clack, clunk, cock, collapse, cooling, crackle, hammer, jug, skid, strip, tumble } from '../../klang/gerippe';
import { dice, shrink, standing, type Body, type Figure, type Look } from './bande';

/** Welche Bewegung und das wievielte Bild davon */
interface Guise {
  move: MoveName;
  n: number;
}
const shown: Guise = { move: 'bereit', n: 0 };
const as = (move: MoveName, n: number): Guise => {
  shown.move = move;
  shown.n = n;
  return shown;
};

/** Beim Anlegen (Anteil der Zeit): er rutscht, reißt die Waffe herum, greift den Spannhebel, zieht, lässt los – dann hat er einen im Visier */
const AIMS = [0.13, 0.27, 0.39, 0.52, 0.63];
/** ... und dann hört man es spannen */
const COCKED = 0.36;
/** Bilder je Sekunde, wenn es nach dem Feuerstoß dasteht und nachglüht – und wann ihm dabei ein Schauer durch die Knochen läuft */
const SAG = 8,
  SHUDDER = 0.37;
/** Ab diesem Winkel zum Spieler (Bogenmaß) läuft es seitwärts: Die Beine rennen, Schädel und Lauf bleiben bei ihm; dahinter kehrt es ihm den Rücken */
const BESIDE = 0.62,
  AWAY = 2.55,
  // (weicht es schräg zurück, dreht sich der Leib nur so weit mit: Weiter reicht der Hals nicht, und es sähe am Spieler vorbei)
  TWIST = 1.6;
/** Kehrt es um, wirft es sich so lange herum */
const WHIRL = 0.42;
/** Betäubt: Bilder je Sekunde */
const REEL = 11;
/** So lange bleibt der abgerissene Kiefer liegen */
const JAW_LIE = 8;

const BONE: RGB = [0.82, 0.74, 0.54],
  DUSTY: RGB = [0.5, 0.45, 0.34],
  FLESH: RGB = [0.55, 0.09, 0.08],
  RAW: RGB = [0.72, 0.2, 0.15],
  BRASS: RGB = [0.95, 0.72, 0.3],
  SMOKE: RGB = [0.5, 0.5, 0.52],
  DIRT: RGB = [0.42, 0.4, 0.38],
  FIRE: RGB = [1, 0.74, 0.3];

/** n Teilchen, die von (x, y, z) wegspritzen */
function scatter(g: Game, seed: number, n: number, x: number, y: number, z: number, v: number, up: number, life: number, size: number, cols: readonly RGB[], fall: number, glow = 0.15): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed,
      w = v * (0.4 + 0.9 * dice(seed, i + 20));
    g.parts.spawn(x, y, z, Math.cos(a) * w, up * (0.3 + dice(seed, i + 40)), Math.sin(a) * w, life * (0.7 + 0.5 * dice(seed, i + 60)), i % 3 ? size : size * 1.6, cols[i % cols.length], fall, glow);
  }
}

/** Die Hülse springt rechts aus der Waffe, im hohen Bogen. (c, s) = wohin er zielt */
function shell(g: Game, seed: number, n: number, x: number, y: number, z: number, c: number, s: number): void {
  const k = dice(seed, n),
    q = dice(seed, n + 50);
  g.parts.spawn(x + c * 0.1 - s * 0.14, y + 0.05, z + s * 0.1 + c * 0.14, -s * (1.2 + k) - c * 0.5 * q, 1.7 + 1.1 * k, c * (1.2 + k) - s * 0.5 * q, 1.2, 0.036, BRASS, 9, 0.4);
}

/** Hülsen, die ihm in den Rippen steckten, fallen heraus */
function shake(g: Game, e: Enemy, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = dice(e.seed + e.t, i) * 6.3,
      q = dice(e.seed + e.t, i + 9);
    g.parts.spawn(e.x + Math.cos(a) * 0.12, e.y + 0.72 + 0.16 * q, e.z + Math.sin(a) * 0.12, Math.cos(a) * 0.5, 0.3 * q, Math.sin(a) * 0.5, 1.1, 0.034, BRASS, 9, 0.35);
  }
}

/** Der Unterkiefer reißt ab und fliegt davon: zur Seite und nach hinten, nicht dem Spieler ins Gesicht */
function unhinge(g: Game, e: Enemy): Body {
  const k = dice(e.seed, 31) - 0.5;
  const way = Math.atan2(e.z - g.z, e.x - g.x) + Math.sign(k) * (0.9 + Math.abs(k) * 0.8);
  return { who: GERIPPE, x: e.x, y: e.y, z: e.z, vx: Math.cos(way) * 1.2, vz: Math.sin(way) * 1.2, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: JAW_LIE };
}

/** Ein Schuss (ai/rattler.ts): Er hämmert, eine Hülse fliegt; nach dem letzten raucht der Lauf */
export function rattled(g: Game, e: Enemy): void {
  const f = e.fig;
  if (!f) return;
  f.shots++;
  const vol = g.volAt(e.x, e.z);
  const c = Math.cos(e.aim),
    s = Math.sin(e.aim),
    y = e.y + MUZZLE_Y;
  g.sfx.play(hammer(vol));
  shell(g, e.seed, f.shots, e.x, y, e.z, c, s);
  if (e.volley > 0) return;
  g.sfx.play(cooling(vol));
}

/** Einmal je Bild: wohin er schaut, wie er läuft, was dabei zu hören ist. (mx, mz) = der Weg seit dem letzten Bild, d = seine Länge */
export function march(g: Game, e: Enemy, f: Figure, dt: number, mx: number, mz: number, d: number): void {
  const vol = g.volAt(e.x, e.z);
  // ---- was er anfängt (chain: was er zuletzt tat)
  if (e.state !== f.was || e.act !== f.chain) {
    if (e.state === S_WINDUP) {
      f.cue = 0;
      g.sfx.play((e.act === DO_ROLL ? tumble : skid)(vol));
    }
    f.was = e.state;
    f.chain = e.act;
  }
  if (e.state === S_WINDUP && e.act === DO_GUN && f.cue === 0 && e.t > COCKED * aimTime(e)) {
    f.cue = 1;
    g.sfx.play(cock(Math.min(1, vol * 1.4)));
  }
  if (e.state === S_RECOVER && e.act === DO_LULL) {
    if (f.cue !== 2 && e.t > SHUDDER) {
      f.cue = 2;
      shake(g, e, 3);
      g.sfx.play(crackle(vol * 0.35));
    }
    // der Lauf raucht, solange er dasteht
    f.puff -= dt;
    if (f.puff <= 0) {
      f.puff = 0.07;
      const n = Math.floor(e.t * 30);
      g.parts.spawn(e.x + Math.cos(e.aim) * 0.5, e.y + 0.42, e.z + Math.sin(e.aim) * 0.5, (dice(e.seed, n) - 0.5) * 0.18, 0.3 + 0.2 * dice(e.seed, n + 7), (dice(e.seed, n + 13) - 0.5) * 0.18, 0.7, 0.04, SMOKE, -0.3, 0);
    }
  }

  if (e.daze > 0) {
    // betäubt: es klappert mit allem, was es hat
    f.puff -= dt;
    if (f.puff <= 0) {
      f.puff = 0.24;
      g.sfx.play(crackle(vol * 0.3));
    }
  }

  // ---- getroffen: Knochen splittern, und mit der Hälfte seiner Kraft reißen ihm Kiefer und Fleisch herunter (whim: so viel hatte er noch)
  if (e.hp < f.whim - 0.01 && e.flash > 0.9) {
    const n = Math.floor(e.hp * 10);
    scatter(g, e.seed + n, 7, e.x, e.y + 0.85, e.z, 1.7, 2, 0.7, 0.036, [BONE, BONE, DUSTY], 8);
    g.sfx.play(crackle(vol * 0.8));
    if (!f.bare) scatter(g, e.seed + n + 1, 4, e.x, e.y + 0.6, e.z, 1.1, 1.4, 0.7, 0.042, [FLESH, RAW], 8, 0);
  }
  f.whim = e.hp;
  if (!f.bare && e.hp <= e.maxHp / 2) {
    f.bare = true;
    // (unter „Morsch“ kommt er schon so aus dem Licht: da fliegt nichts mehr)
    if (e.flash > 0) {
      scatter(g, e.seed, 16, e.x, e.y + 0.75, e.z, 1.5, 2, 0.9, 0.055, [FLESH, RAW, FLESH, BONE], 8, 0);
      g.gang.bodies.push(unhinge(g, e));
      g.sfx.play(strip(vol));
    }
  }

  // ---- wohin es schaut: im Laufen mit dem Leib dorthin, wohin es rennt (Schädel und Lauf bleiben beim Spieler: seit); beim Schießen dorthin,
  // wohin es zielt
  const foe = Math.atan2(g.z - e.z, g.x - e.x);
  let want = foe,
    speed = 14;
  // (es kehrt um: am Spieler vorbei auf die andere Seite)
  const turned = f.wheel !== 0 && e.wheel !== f.wheel;
  f.wheel = e.wheel;
  const over = angDiff(foe, f.yaw);
  if (turned && f.gait !== '' && Math.abs(over) > 0.4 && Math.abs(over) < AWAY && e.state === S_CHASE && e.daze <= 0) {
    f.whirl = 0;
    f.from = f.yaw;
    f.sweep = 2 * over;
    f.flees = over >= 0;
    g.sfx.play(skid(vol * 0.5));
  }
  if (f.whirl >= 0) {
    f.whirl += dt;
    if (f.whirl >= WHIRL || e.state !== S_CHASE || e.daze > 0) f.whirl = -1;
  }
  if (e.state === S_CHASE) {
    if (f.pace > 0.5 && d > 1e-4) {
      want = Math.atan2(mz, mx);
      const q = angDiff(want, foe);
      if (Math.abs(q) > TWIST && Math.abs(q) < (f.gait === 'seit' ? AWAY + 0.18 : AWAY)) want = foe + Math.sign(q) * TWIST;
    }
    speed = 9;
  } else if (e.state === S_WINDUP && e.act === DO_ROLL) {
    want = Math.atan2(e.leapZ, e.leapX);
    speed = 60;
  } else if (e.state === S_RECOVER) want = e.aim;
  if (f.whirl >= 0) {
    const k = f.whirl / WHIRL;
    f.yaw = f.from + f.sweep * k * k * (3 - 2 * k);
  } else f.yaw += clamp(angDiff(want, f.yaw), -speed * dt, speed * dt);

  // ---- und in welchem Gang: der Schritt folgt dem Weg, damit kein Fuß rutscht
  // (off < 0: der Spieler steht links von ihm)
  const off = angDiff(foe, f.yaw),
    wide = Math.abs(off);
  if (f.whirl >= 0) {
    f.gait = 'wirbel';
    return;
  }
  f.gait =
    e.state !== S_CHASE || f.pace < 0.25 ? ''
    : f.pace > (f.gait === 'seit' ? 0.5 : 0.8) && wide > (f.gait === 'seit' ? BESIDE - 0.18 : BESIDE) && wide < (f.gait === 'seit' ? AWAY + 0.18 : AWAY) ? 'seit'
    : f.pace < (f.gait === 'gehen' ? 1.4 : 1.1) ? 'gehen'
    : 'rennen';
  f.flees = off >= 0;
  if (f.gait === '') return;
  const ph = f.ph;
  f.ph += d / GERIPPE.stride[f.gait]!;
  const beat = Math.floor(f.ph * 2 - 0.1);
  if (beat !== Math.floor(ph * 2 - 0.1)) g.sfx.play(clack(vol, (beat & 1) === 0));
}

/** Was er beim Anlegen zeigt: k = 0..1. Zuletzt glühen die Augen im Wechsel auf */
const aiming = (k: number, time: number): number => {
  let n = 0;
  while (n < AIMS.length && k >= AIMS[n]) n++;
  return n < AIMS.length ? n : 5 + (Math.floor(time * 16) & 1);
};
const rolling = (t: number): number => Math.min(7, Math.floor((t / ROLL_TIME) * 8));

/** Was er gerade zeigt */
export function guise(e: Enemy, f: Figure, time: number): Guise {
  if (e.daze <= 0) {
    if (e.state === S_WINDUP) return e.act === DO_ROLL ? as('rolle', rolling(e.t)) : as('zielen', aiming(e.t / aimTime(e), time));
    if (e.state === S_RECOVER && e.act === DO_GUN) return as('feuer', clamp(ROUNDS - 1 - e.volley, 0, ROUNDS - 1) * 2 + (e.fuse > 0 ? 0 : 1));
  }
  if (f.hurtT > 0) return as('treffer', f.hurtK * 2 + (f.hurtT < 0.09 ? 1 : 0));
  if (e.daze > 0) return as('taumel', Math.floor(time * REEL + e.seed * 8) & 7);
  if (e.state === S_RECOVER) return as('bereit', Math.floor(e.t * SAG) & 7);
  if (e.state === S_SPAWN) return as('rennen', Math.floor(time * 11 + e.seed) & 7);
  if (f.gait === 'wirbel') return as('wirbel', spun(f.whirl) + (f.flees ? 8 : 0));
  if (f.gait) return as(f.gait, (Math.floor(f.ph * 8) & 7) + (f.gait === 'seit' && f.flees ? 8 : 0));
  return idle(time + e.seed * 7);
}
const spun = (t: number): number => Math.max(0, Math.min(7, Math.floor((t / WHIRL) * 8)));
/** Auf Wache [bis, Bild]: es schwankt, sieht über die Schulter, klappert mit allem, was es hat (6), sieht an der Waffe hinunter und reißt am Hebel (10, 11) */
const VIGIL: readonly (readonly [number, number])[] = [
  [0.36, 0], [0.72, 1], [1.08, 2], [1.44, 3], [1.8, 0], [2.16, 1], [2.52, 2], [2.88, 3], [3.6, 4], [3.9, 0], [4.7, 6], [4.86, 0], [5.22, 1], [5.58, 2], [5.94, 3], [6.5, 10],
  [6.75, 11], [7.05, 10], [7.4, 5],
];
const idle = (t: number): Guise => {
  const c = t % 7.4;
  const n = (VIGIL.find((q) => c < q[0]) ?? VIGIL[0])[1];
  // (es klappert: erst den Kopf nach vorn, dann in den Nacken)
  if (n === 6) return as('ruf', (c > 4.3 ? 2 : 0) + (Math.floor(t * 18) & 1));
  return n > 6 ? as('ruf', n - 6) : as('wache', n);
};

// ---------------------------------------------------------------- Die Augen

/**
 * Sie leuchten immer: auch von weitem, wo der Schädel nur noch ein heller Fleck ist, und auch im Dunkeln. Legt er an, schwillt der Schein an – das ist
 * die Warnung. (Wo sie sitzen, weiß das Bild selbst: Puppet.glow. Zeigt er einem den Hinterkopf, sieht man nichts.)
 */
export function eyes(r: Renderer, cam: Camera, q: Look, e: Enemy, y: number, time: number, rx: number, rz: number): void {
  const F = q.frame;
  if (!F.glow) return;
  const vx = cam.x - e.x,
    vz = cam.z - e.z;
  const d = Math.hypot(vx, vz) || 1e-3;
  // (das Bild steht, wo put() es hinstellt: reicht es unter den Fußpunkt, rückt es näher heran statt in den Boden)
  const s = shrink(F, cam.y - y);
  const k = s / F.ppu;
  const front = s < 1 ? d * (1 - s) : standing(F, d);
  const near = Math.min(front + 0.07, d - 0.5),
    foot = y + Math.max(0, F.ay + 1 - F.h) * k - (front > 0 ? 0 : Math.max(0, F.h - F.ay - 1) * k);
  const hot = e.state === S_WINDUP && e.act === DO_GUN ? clamp(e.t / aimTime(e) / 0.5, 0, 1) : e.state === S_RECOVER && e.act === DO_GUN ? 0.7 : 0;
  const beat = hot === 1 ? 0.8 + 0.2 * Math.sin(time * 55) : 0.94 + 0.06 * Math.sin(time * 9 + e.seed * 5);
  // (nah dran steht das Auge schon im Bild, da kommt nur ein Hauch dazu; von weitem schrumpft der Punkt nicht mehr mit: man soll ihn sehen)
  const far = clamp((d - 2) / 5, 0, 1);
  const size = Math.max(0.045, 0.0064 * d) * (1 + 0.35 * hot);
  for (let i = 0; i < F.glow.length; i += 2) {
    const u = (F.glow[i] - F.ax) * k * (q.flip ? -1 : 1);
    const x = e.x + rx * u + (vx / d) * near,
      h = foot + (F.h - F.glow[i + 1]) * k,
      z = e.z + rz * u + (vz / d) * near;
    r.add.disc(rx, rz, x, h, z, size, GLARE[0], GLARE[1], GLARE[2], (0.05 + 0.6 * far + 0.1 * hot) * beat);
    // (und darum ein Hof – nah dran nur ein Hauch: auf hellem Knochen liefe er ins Weiße)
    r.add.disc(rx, rz, x, h, z, 0.07 + 0.003 * d + 0.03 * hot, GLARE[0], GLARE[1], GLARE[2], (0.015 + 0.035 * far + 0.03 * hot) * beat);
  }
}

// ---------------------------------------------------------------- Sterben

/** Wie er fällt: ahead = kam der Schlag von hinten (> 0)? r = Würfel, back = Blick dorthin, woher er kam */
export function topple(g: Game, e: Enemy, f: Figure, ahead: number, r: number, back: number): { move: MoveName; yaw: number; push: number } {
  const vol = g.volAt(e.x, e.z);
  // mitten im Feuerstoß geht die Garbe weiter: rücklings in die Decke – oder der Schädel ist weg, und der Rest hat es noch nicht gemerkt.
  // Von hinten bricht er in die Knie, in der Rolle fällt er auseinander. Sonst: alles davon
  let move: MoveName;
  if (f.was === S_RECOVER && f.chain === DO_GUN) move = r < 0.5 ? 'todR' : 'todM';
  else if (f.was === S_WINDUP && f.chain === DO_ROLL) move = 'todS';
  else if (e.burn > 0) move = r < 0.6 ? 'todS' : 'todK';
  else if (ahead > 0.35) move = r < 0.45 ? 'todK' : r < 0.85 ? 'todS' : 'todD';
  else move = r < 0.36 ? 'todS' : r < 0.56 ? 'todM' : r < 0.76 ? 'todK' : r < 0.9 ? 'todD' : 'todR';
  g.sfx.play((move === 'todM' ? jug : crackle)(vol));
  // (schräg zu ihm: mit den Füßen voran sähe er im Liegen aus wie eine kleine Puppe, die steht)
  const yaw = move === 'todR' ? back + (dice(e.seed, 8) < 0.5 ? 0.6 : -0.6) : move === 'todM' ? Math.atan2(g.z - e.z, g.x - e.x) : f.yaw;
  scatter(g, e.seed + 3, 12, e.x, e.y + (move === 'todM' ? 1.05 : 0.7), e.z, 1.9, 2.6, 0.9, 0.04, move === 'todM' ? [BONE, BONE, DUSTY] : [BONE, DUSTY, FLESH], 8);
  return { move, yaw, push: move === 'todR' ? 1.3 : move === 'todD' ? 0.8 : move === 'todK' ? 0.3 : 0.4 };
}

/** In diesen Bildern feuert die Waffe noch */
const LAST: Partial<Record<MoveName, readonly number[]>> = { todR: [1, 2, 3, 5], todM: [1, 2, 3, 4] };
/** ... und in diesen ist etwas zu hören: er zerfällt, die Waffe schlägt auf, der Schädel kullert */
const CUES: Partial<Record<MoveName, readonly [number, 'heap' | 'gun' | 'skull'][]>> = {
  todK: [[3, 'gun'], [12, 'skull']],
  todD: [[4, 'gun']],
  todS: [[2, 'heap'], [6, 'gun'], [11, 'skull']],
  todM: [[8, 'heap'], [11, 'gun']],
  todX: [[1, 'heap'], [7, 'gun'], [9, 'skull']],
};

/** Im Fallen: was zwischen den Bildern a und b (a < n ≤ b) geschieht */
export function echo(g: Game, b: Body, from: number, to: number): void {
  if (from === to) return;
  const vol = g.volAt(b.x, b.z);
  const c = Math.cos(b.yaw),
    s = Math.sin(b.yaw);
  for (const n of LAST[b.move] ?? []) {
    if (n <= from || n > to) continue;
    const y = b.y + (b.move === 'todR' ? 0.9 : 0.7);
    g.sfx.play(hammer(vol));
    shell(g, b.seed, n, b.x, y - 0.2, b.z, c, s);
    g.flashes.push({ x: b.x + c * 0.3, y, z: b.z + s * 0.3, radius: 3.4, col: FIRE, t: 0, life: GAP, ball: 0 });
    // (die Kugeln gehen in die Luft: man sieht sie nur wegspritzen)
    scatter(g, b.seed + n, 3, b.x + c * 0.2, y + 0.3, b.z + s * 0.2, 1, 6, 0.25, 0.03, [FIRE], 0, 1);
  }
  for (const [n, what] of CUES[b.move] ?? []) {
    if (n <= from || n > to) continue;
    g.sfx.play((what === 'heap' ? collapse : what === 'gun' ? clunk : bowl)(vol));
  }
}

/** Es liegt: es staubt (der Kiefer klappert nur) */
export function land(g: Game, b: Body): void {
  if (b.move === 'hut') {
    g.sfx.play(crackle(g.volAt(b.x, b.z) * 0.5));
    return;
  }
  if (b.move === 'todR' || b.move === 'todD') g.sfx.play(collapse(g.volAt(b.x, b.z) * 0.8));
  scatter(g, b.seed, 10, b.x, b.y + 0.05, b.z, 1, 0.9, 0.5, 0.042, [DIRT, DIRT, BONE], 4, 0.1);
}

// ---------------------------------------------------------------- Im Zoo

/** Führt eine Bewegung in Schleife vor. dies: welches Bild eines Tods nach t Sekunden dran ist (null = kein Tod) */
export function stand(e: Enemy, m: MoveName, time: number, dies: ((t: number) => number) | null): Guise {
  const at = time + e.seed * 4;
  if (dies) return as(m, dies(at % 4.4));
  if (m === 'treffer') return at % 0.8 > 0.3 ? as('bereit', 0) : as(m, (Math.floor(at / 0.8) % 3) * 2 + (at % 0.8 > 0.15 ? 1 : 0));
  if (m === 'wache') return idle(at);
  if (m === 'gehen' || m === 'rennen') return as(m, Math.floor(at * (m === 'gehen' ? 9 : 12)) & 7);
  if (m === 'seit') return as(m, (Math.floor(at * 12) & 7) + (at % 4 > 2 ? 8 : 0));
  if (m === 'taumel') return as(m, Math.floor(at * REEL) & 7);
  if (m === 'wirbel') {
    // (hin und her: herumgeworfen, ein Stück gerannt, wieder herum)
    const q = at % 1.2,
      right = at % 2.4 > 1.2;
    return q < WHIRL ? as(m, spun(q) + (right ? 8 : 0)) : as('seit', (Math.floor(at * 12) & 7) + (right ? 0 : 8));
  }
  if (m === 'rolle') {
    const q = at % 1.3;
    return q < ROLL_TIME ? as(m, rolling(q)) : as('rennen', Math.floor(at * 12) & 7);
  }
  // rennen, bremsen, anlegen, feuern – und dastehen
  const q = at % 3.6;
  if (q < 0.7) return as('rennen', Math.floor(at * 12) & 7);
  if (q < 1.34) return as('zielen', aiming((q - 0.7) / 0.64, at));
  const shot = Math.floor((q - 1.34) / (GAP / 2));
  return shot < 2 * ROUNDS ? as('feuer', shot) : as('bereit', Math.floor((q - 1.34 - GAP * ROUNDS) * SAG) & 7);
}
