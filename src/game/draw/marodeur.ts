// Der Marodeur und seine Flaschenteufel im Bild (die Bilder selbst: art/marodeur.ts, art/flaschenteufel.ts; was sie tun: ai/marauder.ts).
// draw/bande.ts fragt an diesen Stellen her: drill() und caper() einmal je Bild und Mann (Blick, Gang, Geräusche), guise() nach dem Bild, das
// er gerade zeigt, topple() nach der Art, wie er fällt, smash() und thud() für das, was dabei zu Bruch geht, stand() führt ihn im Zoo vor.
//
// Alles hier ist nur Schau, wie in bande.ts: gewürfelt wird mit dem Keim der Figur (dice), nie mit Math.random.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import { angDiff, clamp } from '../../core/util';
import type { Figur, MoveName } from '../../art/figur';
import { FLASCHENTEUFEL } from '../../art/flaschenteufel';
import { MARODEUR } from '../../art/marodeur';
import { CLUB_TIME, CLUBBED, JOB_BACK, JOB_CLUB, JOB_KICK, JOB_LOAD, JOB_SHOT, JOB_STAB, KICK_TIME, LOAD_TIME, MUZZLE_Y, PAN_TIME, SCRAMBLE } from '../ai/marauder';
import { S_CHASE, S_LEAP, S_RECOVER, S_SPAWN, S_WINDUP } from '../common';
import { giggle, jab, shrivel, splosh, squeal } from '../../klang/flaschenteufel';
import { apostles, blowOn, charge, due, flask, guffaw, heap, heft, helm, hissing, musket, pan, prop, settled, tramp } from '../../klang/marodeur';
import { dice, figureOf, type Body, type Figure } from './bande';

/** Welche Bewegung und das wievielte Bild davon */
export interface Guise {
  move: MoveName;
  n: number;
}
const shown: Guise = { move: 'bereit', n: 0 };
const as = (move: MoveName, n: number): Guise => {
  shown.move = move;
  shown.n = n;
  return shown;
};
/** Im wievielten Abschnitt man nach t Sekunden ist, wenn sie zu diesen Zeiten enden */
const upto = (ends: readonly number[], t: number): number => {
  let n = 0;
  while (n < ends.length && t >= ends[n]) n++;
  return n;
};

/** Er zieht die Gabel, rammt sie in den Boden, legt die Muskete hinein, bläst die Lunte an – und dann zielt er */
const AIMS = [0.1, 0.24, 0.38, 0.56];
/** Nach dem Schuss: zweimal Feuer, einmal Rauch, der Rückstoß – dann lacht er */
const RECOILS = [0.05, 0.1, 0.17, 0.44];
/** ... und so spät jubelt er, wenn er getroffen hat */
const CHEERS = 0.3;
const HOISTS = [0.07, 0.15, 0.24, 0.33],
  SMASHES = [0.05, 0.11, 0.24, 0.32, 0.41],
  KICKS = [0.12],
  KICKED = [0.06, 0.17, 0.3],
  STABS = [0.08, 0.17],
  LANDS = [0.12, 0.24, 0.37];
/** Wann im Laden ein Handgriff zu hören ist (Anteil der Ladezeit; welcher: charge in klang/marodeur.ts) */
const HANDLING = [0.12, 0.22, 0.3, 0.5, 0.66, 0.84];
/** So schräg steht er beim Laden: Man soll sehen, was er tut – und die Flasche */
const ATHWART = 0.85;
/** Ab diesem Winkel hat er den Spieler zur Seite, ab diesem im Rücken */
const BESIDE = 0.7,
  BEHIND = 2.25;

const SMOKE: RGB = [0.56, 0.55, 0.53],
  ASHEN: RGB = [0.36, 0.35, 0.36],
  SPARK: RGB = [1, 0.62, 0.2],
  WHITE_HOT: RGB = [1, 0.92, 0.66],
  STEEL: RGB = [0.46, 0.5, 0.54],
  RUST: RGB = [0.6, 0.32, 0.17],
  DIRT: RGB = [0.42, 0.4, 0.38],
  GORE: RGB = [0.5, 0.03, 0.04],
  SPIRITS: RGB = [0.6, 1, 0.24],
  BOTTLE: RGB = [0.24, 0.55, 0.16],
  WICKER: RGB = [0.52, 0.4, 0.2];

/** n Teilchen, die von (x, y, z) wegspritzen */
function scatter(g: Game, seed: number, n: number, x: number, y: number, z: number, v: number, up: number, life: number, size: number, cols: readonly RGB[], fall: number, glow: number): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed,
      w = v * (0.4 + 0.9 * dice(seed, i + 20));
    g.parts.spawn(x, y, z, Math.cos(a) * w, up * (0.4 + dice(seed, i + 40)), Math.sin(a) * w, life * (0.7 + 0.5 * dice(seed, i + 60)), i % 3 ? size : size * 1.5, cols[i % cols.length], fall, glow);
  }
}

// ---------------------------------------------------------------- Der Marodeur

/** Der Schuss: Schwarzpulver macht mehr Rauch als Feuer, und auch aus der Pfanne schlägt es */
function discharge(g: Game, e: Enemy, f: Figure): void {
  f.shots++;
  const vol = g.volAt(e.x, e.z);
  g.sfx.play(musket(vol));
  const c = e.leapX,
    s = e.leapZ,
    y = e.y + MUZZLE_Y;
  // (der Rauch bleibt vor ihm stehen und zieht nur langsam ab)
  for (let i = 0; i < 20; i++) {
    const a = dice(e.seed + f.shots, i),
      b = dice(e.seed + f.shots, i + 30) - 0.5;
    g.parts.spawn(e.x + c * (0.7 + 0.5 * a) - s * b * 0.2, y + b * 0.1, e.z + s * (0.7 + 0.5 * a) + c * b * 0.2, c * 0.5 * a - s * b * 0.8, 0.02 + 0.1 * a, s * 0.5 * a + c * b * 0.8, 0.8 + 1.1 * dice(e.seed + f.shots, i + 60), 0.06 + 0.05 * a, i % 3 ? SMOKE : ASHEN, -0.05, 0);
  }
  scatter(g, e.seed + f.shots, 6, e.x + c * 0.2, y + 0.05, e.z + s * 0.2, 0.5, 1.2, 0.4, 0.03, [SPARK, SMOKE], 2, 0.6);
}

/** Der Helm fliegt ihm vom Kopf, der Harnisch bekommt ein Loch, die Flasche einen Sprung */
function doff(g: Game, e: Enemy, f: Figure): Body {
  f.hurtT = 0.34;
  scatter(g, e.seed, 14, e.x, e.y + 1.05, e.z, 1.5, 1.8, 0.9, 0.042, [STEEL, RUST, BOTTLE], 8, 0.3);
  g.sfx.play(helm(g.volAt(e.x, e.z)));
  // zur Seite und nach hinten weg, nicht dem Spieler ins Gesicht
  const k = dice(e.seed, 31) - 0.5;
  const way = Math.atan2(e.z - g.z, e.x - g.x) + Math.sign(k) * (0.9 + Math.abs(k) * 0.8);
  return { who: MARODEUR, face: f.turns, x: e.x, y: e.y, z: e.z, vx: Math.cos(way) * 1.4, vz: Math.sin(way) * 1.4, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: 8 };
}

/** ... und daraus tropft es seitdem grün */
function drip(g: Game, e: Enemy, f: Figure, dt: number): void {
  f.puff -= dt;
  if (f.puff > 0 || Math.hypot(e.x - g.x, e.z - g.z) > 12) return;
  f.puff = 0.12;
  const n = dice(e.seed, Math.floor(g.time * 20));
  g.parts.spawn(e.x - Math.cos(f.yaw) * 0.26, e.y + 0.62 + 0.2 * n, e.z - Math.sin(f.yaw) * 0.26, (n - 0.5) * 0.5, 0.3 * n, (0.5 - n) * 0.5, 0.6, 0.028, SPIRITS, 5, 1);
}

/** Einmal je Bild: wohin er schaut, wie er läuft, was dabei zu hören ist. (mx, mz) = der Weg seit dem letzten Bild, d = seine Länge */
export function drill(g: Game, e: Enemy, f: Figure, dt: number, mx: number, mz: number, d: number): void {
  const vol = g.volAt(e.x, e.z);
  const foe = Math.atan2(g.z - e.z, g.x - e.x);
  // ---- was er anfängt
  if (e.state !== f.was || e.actN !== f.chain) {
    if (e.state === S_WINDUP) {
      f.blows++;
      f.cue = 0;
      g.sfx.play((e.actN === JOB_SHOT ? prop : heft)(vol));
    } else if (f.was === S_WINDUP && e.state === S_RECOVER) {
      if (e.actN === JOB_SHOT) discharge(g, e, f);
      else if (e.actN === JOB_KICK) g.sfx.boot(vol);
      else g.sfx.swing(vol, true);
      f.cue = 0;
    } else if (e.state === S_RECOVER) f.cue = 0;
    f.was = e.state;
    f.chain = e.actN;
  }
  if (e.state === S_WINDUP && e.actN === JOB_SHOT) {
    if (f.cue === 0 && e.t > AIMS[2]) {
      f.cue = 1;
      g.sfx.play(blowOn(vol));
    }
    if (f.cue < 2 && e.struck) {
      f.cue = 2;
      g.sfx.play(pan(Math.min(1, vol * 1.3)));
      scatter(g, e.seed + f.blows, 9, e.x + e.leapX * 0.24, e.y + MUZZLE_Y + 0.06, e.z + e.leapZ * 0.24, 0.6, 1.8, 0.35, 0.034, [WHITE_HOT, SPARK, SMOKE], 1.5, 1);
    }
  } else if (e.state === S_RECOVER && e.actN === JOB_LOAD) {
    if (f.cue < HANDLING.length && e.t > HANDLING[f.cue] * LOAD_TIME) g.sfx.play(charge(vol * 0.9, f.cue++));
  } else if (e.state === S_RECOVER && e.actN === JOB_SHOT && f.cue === 0 && e.t > CHEERS) {
    f.cue = 1;
    if (f.glee || dice(e.seed, f.shots) < 0.6) g.sfx.play(guffaw(vol, f.glee));
  }
  if (!(e.state === S_RECOVER && e.actN === JOB_SHOT)) f.glee = g.dead;
  if (e.powder > 0 && f.rump < 0) {
    f.rump = 0;
    g.sfx.play(hissing(vol));
  }
  // ---- angeschlagen
  if (!f.bare && e.hp <= e.maxHp / 2) {
    f.bare = true;
    // (unter „Morsch“ kommt er schon so aus dem Licht: da fliegt nichts mehr)
    if (e.flash > 0) g.gang.bodies.push(doff(g, e, f));
  }
  if (f.bare) drip(g, e, f, dt);

  // ---- wohin er schaut: im Laufen mit dem Leib dorthin, wohin er will, und nur der Kopf bleibt beim Spieler
  let want = foe,
    speed = 12;
  if (e.state === S_CHASE) {
    speed = e.powder > 0 ? 20 : 8;
    if (f.pace > 0.35 && d > 1e-4) want = Math.atan2(mz, mx);
  } else if (e.actN === JOB_SHOT && (e.state === S_WINDUP || (e.state === S_RECOVER && e.t < RECOILS[3]))) want = e.aim;
  else if (e.actN === JOB_LOAD && e.state === S_RECOVER) {
    want = foe + (dice(e.seed, f.shots) < 0.5 ? ATHWART : -ATHWART);
    speed = 4;
  }
  f.yaw += clamp(angDiff(want, f.yaw), -speed * dt, speed * dt);

  // ---- und in welchem Gang: der Schritt folgt dem Weg, damit kein Fuß rutscht
  const off = angDiff(foe, f.yaw),
    wide = Math.abs(off);
  f.gait =
    f.pace < 0.22 ? ''
    : e.powder > 0 || wide > (f.gait === 'flucht' ? BEHIND - 0.25 : BEHIND) ? 'flucht'
    : wide > (f.gait === 'seit' ? BESIDE - 0.2 : BESIDE) ? 'seit'
    : f.pace > (f.gait === 'rennen' ? 1.15 : 1.4) ? 'rennen'
    : 'gehen';
  // (steht der Spieler rechts von ihm?)
  f.flees = off >= 0;
  if (f.gait === '') return;
  const ph = f.ph;
  f.ph += d / MARODEUR.stride[f.gait]!;
  const beat = Math.floor(f.ph * 2 - 0.16);
  if (beat !== Math.floor(ph * 2 - 0.16)) g.sfx.play(tramp(vol, (beat & 1) === 0));
}

/** Er hat den Spieler getroffen: statt nachzusehen, reckt er die Muskete hoch. */
export function gloat(e: Enemy): void {
  figureOf(e).glee = true;
}

function soldier(e: Enemy, f: Figure, time: number): Guise {
  if (e.daze <= 0 && e.state === S_WINDUP) {
    if (e.actN === JOB_CLUB) return as('hoch', upto(HOISTS, e.t));
    if (e.actN === JOB_KICK) return as('quer', upto(KICKS, e.t));
    // (es brennt auf der Pfanne: gleich kracht es)
    if (e.struck) return as('feuer', 0);
    const n = upto(AIMS, e.t);
    return as('zielen', n < 4 ? n : 4 + (Math.floor(time * 7 + e.seed) & 1));
  }
  if (e.daze <= 0 && e.state === S_RECOVER && e.actN !== JOB_LOAD) {
    if (e.actN === JOB_CLUB) return as('hieb', upto(SMASHES, e.t));
    if (e.actN === JOB_KICK) return as('schwung', upto(KICKED, e.t));
    if (f.glee && e.t > CHEERS) return as('ruf', Math.floor(e.t * 13) & 7);
    const n = 1 + upto(RECOILS, e.t);
    return as('feuer', n < 5 ? n : 5 + (Math.floor(time * 8) & 1));
  }
  if (f.hurtT > 0 || e.daze > 0) return as('treffer', f.hurtT > 0 ? f.hurtK * 2 + (f.hurtT < 0.09 ? 1 : 0) : Math.floor(time * 3 + e.seed) & 1 ? 5 : 3);
  if (e.state === S_RECOVER) {
    const n = MARODEUR.span('laden');
    return as('laden', Math.min(n - 1, Math.floor((e.t / LOAD_TIME) * n)));
  }
  if (e.state === S_SPAWN) return as('rennen', Math.floor(time * 12) & 7);
  if (f.gait) return as(f.gait, (Math.floor(f.ph * 8) & 7) + (f.gait === 'seit' && f.flees ? 8 : 0));
  if (f.glee) return as('ruf', Math.floor(time * 11 + e.seed * 3) & 7);
  // er steht da: die Muskete geschultert, oder er lauert
  const c = (time * 0.2 + e.seed) % 1;
  return c < 0.6 ? as('wache', [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 5, 5][Math.floor((c / 0.6) * 12)]) : as('bereit', Math.floor(c * 14) & 1);
}

// ---------------------------------------------------------------- Der Flaschenteufel

/** Jeder hat seine Stimme */
const voice = (e: Enemy): number => 0.85 + 0.4 * dice(e.seed, 3);

export function caper(g: Game, e: Enemy, f: Figure, dt: number, mx: number, mz: number, d: number): void {
  const vol = g.volAt(e.x, e.z);
  if (f.cue === 9) {
    // eben frei
    f.cue = 0;
    f.rump = 0;
    if (e.state === S_LEAP) {
      f.yaw = Math.atan2(e.leapZ, e.leapX);
      g.sfx.play(giggle(vol, 7, voice(e)));
    }
  }
  if (e.state !== f.was) {
    if (e.state === S_WINDUP) {
      f.blows++;
      g.sfx.play(giggle(vol * 0.8, 3, voice(e)));
    } else if (e.state === S_LEAP) g.sfx.play(e.actN === JOB_BACK ? giggle(vol, 4, voice(e)) : jab(vol, voice(e)));
    else if (e.state === S_RECOVER && e.actN !== JOB_STAB) g.sfx.play(splosh(vol));
    f.was = e.state;
  }
  // anfangs tropft er noch
  f.rump += dt;
  f.puff -= dt;
  if (f.rump < 4 && f.puff < 0) {
    f.puff = 0.05 + 0.05 * f.rump;
    const n = dice(e.seed, Math.floor(g.time * 30));
    g.parts.spawn(e.x + (n - 0.5) * 0.3, e.y + 0.3 + 0.4 * n, e.z + (0.5 - n) * 0.3, -mx * 6, 0.3, -mz * 6, 0.45, 0.026, SPIRITS, 5, 1);
  }
  let want = Math.atan2(g.z - e.z, g.x - e.x),
    speed = 14;
  if (e.state === S_LEAP && e.actN !== JOB_BACK) {
    want = Math.atan2(e.leapZ, e.leapX);
    speed = 40;
  } else if (e.state === S_CHASE && f.pace > 0.4 && d > 1e-4) want = Math.atan2(mz, mx);
  f.yaw += clamp(angDiff(want, f.yaw), -speed * dt, speed * dt);
  f.gait = f.pace < 0.22 ? '' : f.pace > (f.gait === 'rennen' ? 1 : 1.3) ? 'rennen' : 'gehen';
  if (f.gait) f.ph += d / FLASCHENTEUFEL.stride[f.gait]!;
}

function imp(e: Enemy, f: Figure, time: number): Guise {
  if (e.actN !== JOB_STAB && e.state === S_LEAP) return as('sturz', Math.min(4, Math.floor((1 - e.leapT / e.leapD) * 5)));
  if (e.actN !== JOB_STAB && e.state === S_RECOVER) return as('sturz', 5 + Math.min(2, Math.floor((e.t / SCRAMBLE) * 3)));
  if (e.state === S_LEAP) return as('hieb', 0);
  if (e.daze <= 0 && e.state === S_WINDUP) return as('hoch', upto(STABS, e.t));
  if (e.daze <= 0 && e.state === S_RECOVER) return as('hieb', 1 + upto(LANDS, e.t));
  if (f.hurtT > 0 || e.daze > 0) return as('treffer', f.hurtT > 0 ? f.hurtK * 2 + (f.hurtT < 0.09 ? 1 : 0) : Math.floor(time * 3 + e.seed) & 1 ? 5 : 3);
  if (f.gait || e.state === S_SPAWN) return as(f.gait || 'rennen', Math.floor((f.gait ? f.ph : time * 1.6) * 8) & 7);
  // wer frei ist und nichts zu tun hat, tanzt
  const c = (time * 0.3 + e.seed) % 1;
  return c < 0.35 ? as('wache', Math.floor(c * 24) % 6) : as('bereit', Math.floor(time * 10 + e.seed * 3) & 7);
}

/** Was er gerade zeigt */
export const guise = (e: Enemy, f: Figure, time: number): Guise => (e.type === 'marauder' ? soldier(e, f, time) : imp(e, f, time));

// ---------------------------------------------------------------- Sterben

/** Wie einer von ihnen fällt: ahead = kam der Schlag von hinten (> 0)? r = Würfel, back = Blick dorthin, woher er kam */
export function topple(g: Game, e: Enemy, f: Figure, ahead: number, r: number, back: number): { move: MoveName; yaw: number; push: number } {
  const vol = g.volAt(e.x, e.z);
  if (e.type === 'familiar') {
    // er ist leicht: es überschlägt ihn, nach hinten oder nach vorn – oder er trocknet ein wie ein Regenwurm
    const move: MoveName = e.burn > 0 ? 'todK' : ahead > 0.35 ? (r < 0.8 ? 'todD' : 'todK') : r < 0.45 ? 'todR' : r < 0.72 ? 'todD' : 'todK';
    g.sfx.play(squeal(vol, voice(e)));
    if (move === 'todK') g.sfx.play(shrivel(vol));
    return { move, yaw: move === 'todR' ? back : f.yaw, push: move === 'todK' ? 0.2 : move === 'todR' ? 2 : 1.1 };
  }
  // hatte er die Muskete im Anschlag, geht der Schuss noch los, in die Luft. Beim Laden ist das Papier fällig: Sie holen ihn. Sonst kracht er
  // rücklings auf seine Flasche – oder er kniet noch einmal nieder und fällt aufs Gesicht
  let move: MoveName;
  if (e.actN === JOB_SHOT && f.was === S_WINDUP) move = 'todD';
  else if (e.actN === JOB_LOAD && f.was === S_RECOVER) move = r < 0.6 ? 'todM' : 'todK';
  else if (ahead > 0.35) move = r < 0.75 ? 'todK' : 'todD';
  else move = r < 0.42 ? 'todR' : r < 0.7 ? 'todK' : r < 0.88 ? 'todM' : 'todD';
  if (move === 'todD') g.sfx.play(musket(vol * 0.7));
  else if (move === 'todM') g.sfx.play(due(vol));
  // (schräg zu ihm: mit den Füßen voran sähe er im Liegen aus wie eine kleine Puppe, die steht)
  const yaw = move === 'todR' ? back + (dice(e.seed, 8) < 0.5 ? 0.6 : -0.6) : move === 'todM' ? Math.atan2(g.z - e.z, g.x - e.x) : f.yaw;
  return { move, yaw, push: move === 'todR' ? 1 : move === 'todD' ? 0.6 : move === 'todK' ? 0.3 : 0 };
}

/** Im Fallen: hinter ihm zerbricht die Flasche – oder die zwölf Apostel gehen los */
export function smash(g: Game, b: Body): void {
  const vol = g.volAt(b.x, b.z);
  const c = Math.cos(b.yaw),
    s = Math.sin(b.yaw);
  if (b.move === 'todX') {
    g.sfx.play(apostles(vol));
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + b.seed,
        w = 1.6 + 1.6 * dice(b.seed, i);
      g.parts.spawn(b.x, b.y + 0.8, b.z, Math.cos(a) * w, 1.2 + 2.6 * dice(b.seed, i + 9), Math.sin(a) * w, 0.7, 0.055, i % 3 === 0 ? WHITE_HOT : i % 3 === 1 ? SPARK : SMOKE, 5, i % 3 === 2 ? 0 : 1);
    }
    scatter(g, b.seed + 1, 18, b.x, b.y + 0.7, b.z, 2.6, 2.6, 0.9, 0.05, [SPIRITS, BOTTLE, GORE], 7, 0.6);
    return;
  }
  g.sfx.play(flask(vol));
  scatter(g, b.seed, 26, b.x - c * 0.24, b.y + 0.42, b.z - s * 0.24, 1.7, 2.6, 0.8, 0.042, [SPIRITS, BOTTLE, SPIRITS, WICKER], 7, 0.8);
}

/** Er liegt */
export function thud(g: Game, b: Body): void {
  const vol = g.volAt(b.x, b.z);
  if (b.who === FLASCHENTEUFEL) {
    if (b.move !== 'todK') g.sfx.play(splosh(vol * 0.8));
    scatter(g, b.seed, 7, b.x, b.y + 0.06, b.z, 0.9, 1, 0.5, 0.034, [SPIRITS, BOTTLE], 7, 0.6);
    return;
  }
  if (b.move === 'hut') {
    g.sfx.play(helm(vol * 0.5));
    return;
  }
  g.sfx.play((b.move === 'todM' ? settled : heap)(vol));
  scatter(g, b.seed, b.move === 'todM' ? 18 : 11, b.x, b.y + 0.05, b.z, 1, 1, 0.5, 0.045, b.move === 'todM' ? [DIRT, SPARK, DIRT] : [DIRT, DIRT, STEEL], 4, 0.1);
}

// ---------------------------------------------------------------- Im Zoo

/** Was zusammengehört: eine Bewegung nach der anderen, jede so lange (Sekunden). (Erst beim Aufruf: ai/marauder.ts lädt diese Datei mit) */
const drills = (): Partial<Record<MoveName, [MoveName, number][]>> => ({
  feuer: [['zielen', 0.85], ['feuer', 0.95], ['laden', LOAD_TIME], ['bereit', 0.8]],
  hoch: [['hoch', CLUB_TIME], ['hieb', CLUBBED], ['bereit', 0.8]],
  quer: [['quer', KICK_TIME], ['schwung', CLUBBED], ['bereit', 0.8]],
});

/** Führt eine Bewegung in Schleife vor, ein Gesicht nach dem anderen. fps, len: aus der Tabelle der Tode (0 = kein Tod) */
export function stand(who: Figur, e: Enemy, m: MoveName, time: number, dies: ((t: number) => number) | null): Guise {
  const at = time + e.seed * 4,
    turn = 4.6;
  const c = at % turn;
  if (dies) return as(m, dies(c));
  if (m === 'treffer') return c % 0.8 > 0.3 ? as('bereit', 0) : as(m, (Math.floor(c / 0.8) % 3) * 2 + (c % 0.8 > 0.15 ? 1 : 0));
  if (who === FLASCHENTEUFEL) {
    const q = c % 1.6;
    if (m === 'sturz') return q < 0.46 ? as(m, Math.floor((q / 0.46) * 5)) : q < 0.76 ? as(m, 5 + Math.floor((q - 0.46) * 10)) : as('bereit', Math.floor(q * 10) & 7);
    if (m === 'hoch') return q < 0.28 ? as(m, upto(STABS, q)) : q < 0.42 ? as('hieb', 0) : q < 0.92 ? as('hieb', 1 + upto(LANDS, q - 0.42)) : as('bereit', Math.floor(q * 10) & 7);
    if (m === 'wache') return as(m, Math.floor(time * 4) % 6);
    return as(m, Math.floor(time * (m === 'bereit' ? 10 : m === 'gehen' ? 9 : 16)) & 7);
  }
  const row = drills()[m];
  if (row) {
    let q = at % row.reduce((a, l) => a + l[1], 0);
    for (const [move, len] of row) {
      if (q >= len) {
        q -= len;
        continue;
      }
      if (move === 'zielen') return q > 0.85 - PAN_TIME ? as('feuer', 0) : as(move, upto([0.08, 0.2, 0.32, 0.48], q));
      if (move === 'laden') return as(move, Math.floor((q / len) * who.span(move)));
      if (move === 'bereit') return as(move, Math.floor(q * 3) & 1);
      if (move === 'feuer') {
        const n = 1 + upto(RECOILS, q);
        return as(move, n < 5 ? n : 5 + (Math.floor(q * 8) & 1));
      }
      return as(move, upto(move === 'hoch' ? HOISTS : move === 'hieb' ? SMASHES : move === 'quer' ? KICKS : KICKED, q));
    }
  }
  if (m === 'wache') return as(m, [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 4, 0, 5, 5, 5][Math.floor(time * 3.4) % 15]);
  return as(m, (Math.floor(time * (m === 'gehen' ? 9 : m === 'ruf' ? 12 : 11)) & 7) + (m === 'seit' && c > turn / 2 ? 8 : 0));
}
/** ... und wer von ihnen dran ist */
export const turnOf = (who: Figur, e: Enemy, time: number): number => Math.floor((time + e.seed * 4) / 4.6) % who.faces;
