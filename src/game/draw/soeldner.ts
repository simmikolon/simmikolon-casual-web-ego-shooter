// Der Söldner im Bild (die Bilder selbst: art/soeldner.ts; was er tut: match/rivale.ts; wie er klingt: klang/soeldner.ts).
// draw/bande.ts fragt an diesen Stellen her: march() einmal je Bild und Mann (Blick, Gang, Geräusche), guise() nach dem Bild, das er gerade zeigt,
// topple() danach, wie er fällt, echo() und land() für das, was dabei zu hören ist, stand() führt ihn im Zoo vor. draw/brood.ts holt sich hier
// seine Farbe (tintOf), lässt sich von eyes() sein Glas anzünden und von flare() das Mündungsfeuer im Laufen.
//
// Alles hier ist nur Schau, wie in bande.ts: gewürfelt wird mit dem Keim der Figur (dice), nie mit Math.random.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { angDiff, clamp } from '../../core/util';
import type { MoveName } from '../../art/figur';
import { SOELDNER } from '../../art/soeldner';
import { TRAEGT } from '../../art/soeldner-waffen';
import { S_SPAWN } from '../common';
import { WAFFEN } from '../data/arsenal';
import { grunzt, jubelt, scheppert, schlaegtHin, schreit, schub, schuss, springt, stiefel } from '../../klang/soeldner';
import { dice, muzzleOf, shrink, standing, type Body, type Figure, type Look } from './bande';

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

/** So weit darf sein Ziel aus der Laufrichtung stehen (Bogenmaß), bis er quer läuft – und ab hier geht er rückwärts */
const BESIDE = 0.68,
  BACK = 2.46,
  /** Spiel an diesen Grenzen: Sonst flackerte er zwischen zwei Gängen */
  PLAY = 0.16;
/** So lange (s) steht die Flamme vor der Mündung, so lange rückt die Waffe noch nach, so lange bleibt er danach im Anschlag */
export const FLAMME = 0.055;
const RUECKT = 0.19,
  ANSCHLAG = 1.1;
/** So lange dauert ein Hieb mit der Machete */
const HIEB = 0.36;
/** Betäubt: Bilder je Sekunde; so lange reißt er die Waffe hoch, wenn er einen erwischt hat */
const REEL = 11;
export const JUBEL = 1.5;
/** So lange bleibt seine Kappe liegen */
const KAPPE_LIEGT = 9;
/** Ohne einen, dem er gehört (im Zoo), ist er türkis */
const KEINE: RGB = [0.12, 0.95, 0.85];

const BRASS: RGB = [0.95, 0.72, 0.3],
  GLAS: RGB = [0.75, 0.95, 1],
  IRON: RGB = [0.5, 0.54, 0.62],
  CLOTH: RGB = [0.2, 0.17, 0.17],
  GORE: RGB = [0.5, 0.03, 0.04],
  DIRT: RGB = [0.42, 0.4, 0.38],
  MUZZLE: RGB = [1, 0.74, 0.3];
/** Was nicht mit Pulver schießt, blitzt in seiner eigenen Farbe */
export const blitz = (w: number): RGB => {
  const d = WAFFEN[TRAEGT[w]];
  return d.kugel || d.bolzen || d.strahl ? d.col : MUZZLE;
};

/** n Teilchen, die von (x, y, z) wegspritzen */
function scatter(g: Game, seed: number, n: number, x: number, y: number, z: number, v: number, up: number, life: number, size: number, cols: readonly RGB[], fall: number, glow = 0.15): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed,
      w = v * (0.4 + 0.9 * dice(seed, i + 20));
    g.parts.spawn(x, y, z, Math.cos(a) * w, up * (0.3 + dice(seed, i + 40)), Math.sin(a) * w, life * (0.7 + 0.5 * dice(seed, i + 60)), i % 3 ? size : size * 1.6, cols[i % cols.length], fall, glow);
  }
}

/** Seine Farbe, wie der Shader sie erwartet: negativ heißt „setz sie für den Schlüssel ein“ */
const tint: [number, number, number] = [0, 0, 0];
export function keyed(col: RGB | undefined): RGB {
  const c = col ?? KEINE;
  for (let i = 0; i < 3; i++) tint[i] = -Math.max(0.01, c[i]);
  return tint;
}
export const colorOf = (e: Enemy): RGB => e.rival?.col ?? KEINE;

/** Seine Stirnlampe samt Kappe fliegt davon */
function cap(g: Game, e: Enemy, face: number): Body {
  const k = dice(e.seed, 31) - 0.5;
  const way = Math.atan2(e.z - g.z, e.x - g.x) + Math.sign(k) * (0.9 + Math.abs(k) * 0.8);
  return { who: SOELDNER, face, col: e.rival?.col, x: e.x, y: e.y, z: e.z, vx: Math.cos(way) * 1.3, vz: Math.sin(way) * 1.3, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: KAPPE_LIEGT };
}

/** Einmal je Bild: wohin er schaut, wie er läuft, was dabei zu hören ist. (mx, mz) = der Weg seit dem letzten Bild, d = seine Länge */
export function march(g: Game, e: Enemy, f: Figure, dt: number, mx: number, mz: number, d: number): void {
  const vol = g.volAt(e.x, e.z);
  const q = e.rival;
  if (q) f.turns = Math.max(0, TRAEGT.indexOf(q.waffe));
  // ---- was er anfängt (chain: 1 = er war im Schub, 2 = er jubelte)
  const tut = !q ? 0 : q.schubT > 0 ? 1 : q.jubelT > 0 ? 2 : 0;
  if (tut !== f.chain) {
    f.chain = tut;
    if (tut === 1) g.sfx.play(schub(vol));
    else if (tut === 2) g.sfx.play(jubelt(vol * 0.8));
  }

  // ---- getroffen: Mit der Hälfte seines Lebens springt ihm das Glas, und der Maulkorb ist ab (whim: so viel hatte er noch)
  if (e.hp < f.whim - 0.9 && e.flash > 0.9 && e.hp > 0) g.sfx.play(grunzt(vol * 0.7));
  f.whim = e.hp;
  if (!f.bare && e.hp <= e.maxHp / 2) {
    f.bare = true;
    if (e.flash > 0) {
      const c = Math.cos(f.yaw),
        s = Math.sin(f.yaw);
      scatter(g, e.seed, 12, e.x + c * 0.2, e.y + 1.12, e.z + s * 0.2, 1.6, 2.2, 0.8, 0.032, [GLAS, GLAS, IRON], 8, 0.5);
      g.sfx.play(springt(vol));
    }
  }

  // ---- wohin er schaut: Solange er einen im Visier hat, bleibt die Waffe bei dem, und die Beine laufen, wohin sie wollen
  const runs = f.pace > 0.6 && d > 1e-4;
  const go = runs ? Math.atan2(mz, mx) : f.yaw;
  const look = q ? q.look : f.yaw;
  const keen = !!q && (q.scharf || q.schussT < ANSCHLAG) && q.laedtK < 0;
  let want = look,
    speed = 13;
  if (q && q.schubT > 0) {
    want = go;
    speed = 40;
    f.gait = '';
  } else if (!runs) f.gait = '';
  else if (!keen) {
    want = go;
    f.gait = f.pace < 1.7 ? 'gehen' : 'rennen';
  } else {
    // (off: so weit steht sein Ziel neben dem Weg, den er läuft)
    const off = angDiff(look, go),
      wide = Math.abs(off);
    const was = f.gait === 'vor' ? (f.flees ? 2 : 0) : f.gait === 'seit' ? 1 : -1;
    const near = BESIDE + (was === 0 ? PLAY : was === 1 ? -PLAY : 0),
      far = BACK + (was === 2 ? -PLAY : was === 1 ? PLAY : 0);
    if (wide < near || wide > far) {
      f.gait = 'vor';
      f.flees = wide > far;
    } else {
      f.gait = 'seit';
      f.glee = off >= 0;
      want = go;
    }
  }
  f.yaw += clamp(angDiff(want, f.yaw), -speed * dt, speed * dt);
  if (f.gait === '') return;
  const ph = f.ph;
  // (rückwärts laufen dieselben Bilder andersherum)
  f.ph += ((f.gait === 'vor' && f.flees ? -1 : 1) * d) / SOELDNER.stride[f.gait]!;
  const beat = Math.floor(f.ph * 2 - 0.1);
  if (beat !== Math.floor(ph * 2 - 0.1)) g.sfx.play(stiefel(vol * (f.gait === 'gehen' ? 0.6 : 1), (beat & 1) === 0));
}

const eighth = (ph: number): number => ((Math.floor(ph * 8) % 8) + 8) % 8;

/** Was er gerade zeigt */
export function guise(e: Enemy, f: Figure, time: number): Guise {
  const q = e.rival;
  if (e.daze > 0) return as('taumel', Math.floor(time * REEL + e.seed * 8) & 7);
  if (!q) return idle(time + e.seed * 7);
  if (q.schubT > 0) return as('rolle', clamp(Math.floor(q.schubK * 6), 0, 5));
  if (q.waffe === 'machete' && q.schussT < HIEB) return as('feuer', Math.min(4, Math.floor((q.schussT / HIEB) * 5)));
  if (f.hurtT > 0 && q.schussT > 0.12) return as('treffer', f.hurtK * 2 + (f.hurtT < 0.09 ? 1 : 0));
  if (f.gait === 'seit') return as('seit', eighth(f.ph) + (f.glee ? 0 : 8));
  if (f.gait === 'vor') return as('vor', eighth(f.ph));
  if (q.laedtK >= 0 && f.gait !== 'rennen') return as('laden', clamp(Math.floor(q.laedtK * 6), 0, 5));
  if (f.gait) return as(f.gait, eighth(f.ph));
  if (e.state === S_SPAWN) return as('zielen', 0);
  if (q.schussT < FLAMME) return as('feuer', q.schuesse % 3);
  if (q.schussT < RUECKT) return as('feuer', q.schussT < 0.11 ? 3 : 4);
  if (q.jubelT > 0) return as('ruf', jubel(JUBEL - q.jubelT));
  if (q.scharf || q.schussT < ANSCHLAG) return q.zielK < 0.3 ? as('zielen', 0) : as('bereit', Math.floor(time * 2.4 + e.seed) & 1);
  return idle(time + e.seed * 7);
}
/** Er reißt die Waffe hoch, zweimal – dann schlägt er sich an den Harnisch */
const jubel = (t: number): number => (t < 0.75 ? [0, 1, 2, 1, 2][Math.min(4, Math.floor(t / 0.15))] : 3 + (Math.floor((t - 0.75) / 0.13) % 3));
/** Auf Wache: er atmet, sieht über die Schulter, lässt den Nacken knacken */
const idle = (t: number): Guise => {
  const c = t % 7.2;
  return as('wache', c > 5.2 && c < 5.9 ? 4 : c > 6.4 && c < 6.7 ? 5 : Math.floor(c * 2.6) & 3);
};

// ---------------------------------------------------------------- Licht an ihm

/**
 * Sein Glas leuchtet in seiner Farbe: Daran erkennt man auch von weitem und im Dunkeln, wer das ist. (Wo es sitzt, weiß das Bild selbst: Puppet.glow.
 * Zeigt er einem den Hinterkopf, sieht man nichts.)
 */
export function eyes(r: Renderer, cam: Camera, q: Look, e: Enemy, y: number, time: number, rx: number, rz: number): void {
  const F = q.frame;
  if (!F.glow) return;
  const vx = cam.x - e.x,
    vz = cam.z - e.z;
  const d = Math.hypot(vx, vz) || 1e-3;
  const s = shrink(F, cam.y - y);
  const k = s / F.ppu;
  const front = s < 1 ? d * (1 - s) : standing(F, d);
  const near = Math.min(front + 0.07, d - 0.5),
    foot = y + Math.max(0, F.ay + 1 - F.h) * k - (front > 0 ? 0 : Math.max(0, F.h - F.ay - 1) * k);
  const beat = 0.94 + 0.06 * Math.sin(time * 9 + e.seed * 5);
  const far = clamp((d - 2) / 6, 0, 1),
    c = colorOf(e);
  const size = Math.max(0.04, 0.0058 * d);
  for (let i = 0; i < F.glow.length; i += 2) {
    const u = (F.glow[i] - F.ax) * k * (q.flip ? -1 : 1);
    const x = e.x + rx * u + (vx / d) * near,
      h = foot + (F.h - F.glow[i + 1]) * k,
      z = e.z + rz * u + (vz / d) * near;
    r.add.disc(rx, rz, x, h, z, size, c[0], c[1], c[2], (0.04 + 0.5 * far) * beat);
    r.add.disc(rx, rz, x, h, z, 0.08 + 0.004 * d, c[0], c[1], c[2], (0.02 + 0.06 * far) * beat);
  }
}

/** Mündungsfeuer: Im Stehen steht es im Bild, hier ist nur sein Hof. Im Laufen zeigen seine Bilder keins: Dann steht hier alles */
export function flare(r: Renderer, cam: Camera, q: Look, e: Enemy, f: Figure, y: number, time: number, rx: number, rz: number): void {
  const R = e.rival;
  if (!R || R.waffe === 'machete' || R.schussT >= FLAMME) return;
  const m = muzzleOf(cam, q, rx, rz, e.x, y, e.z),
    c = blitz(f.turns),
    k = 1 - (0.5 * R.schussT) / FLAMME;
  const moves = f.gait !== '';
  r.add.disc(rx, rz, m.x, m.y, m.z, moves ? 0.3 : 0.42, c[0], c[1], c[2], (moves ? 0.34 : 0.22) * k);
  if (moves) r.add.disc(rx, rz, m.x, m.y, m.z, 0.1 + 0.03 * Math.sin(time * 140), 1, 0.95, 0.8, 0.8 * k);
}

// ---------------------------------------------------------------- Sterben

/** Wie er fällt: ahead = kam der Schlag von hinten (> 0)? r = Würfel, back = Blick dorthin, woher er kam */
export function topple(g: Game, e: Enemy, f: Figure, ahead: number, r: number, back: number): { move: MoveName; yaw: number; push: number } {
  const vol = g.volAt(e.x, e.z);
  const running = f.pace > 2.4;
  let move: MoveName;
  if (e.burn > 0) move = r < 0.5 ? 'todK' : 'todS';
  else if (ahead > 0.35) move = running ? 'todS' : r < 0.6 ? 'todK' : 'todS';
  else if (ahead < -0.35) move = r < 0.34 ? 'todR' : r < 0.56 ? 'todM' : r < 0.78 ? 'todK' : 'todD';
  else move = running && r < 0.35 ? 'todS' : r < 0.62 ? 'todD' : r < 0.8 ? 'todK' : 'todR';
  g.sfx.play(schreit(vol, move === 'todM'));
  if (move === 'todM') {
    g.gang.bodies.push(cap(g, e, f.turns));
    scatter(g, e.seed + 5, 16, e.x, e.y + 1.15, e.z, 1.6, 3, 0.9, 0.045, [GORE, GORE, [0.82, 0.74, 0.54]], 8, 0);
  }
  scatter(g, e.seed + 3, 10, e.x, e.y + 0.75, e.z, 1.7, 2.3, 0.9, 0.038, [IRON, CLOTH, BRASS], 8);
  return { move, yaw: move === 'todR' ? back + (dice(e.seed, 8) < 0.5 ? 0.35 : -0.35) : move === 'todM' ? back : f.yaw, push: move === 'todR' ? 1.6 : move === 'todD' ? 0.9 : move === 'todS' ? 1.2 : 0.3 };
}

/** In diesen Bildern schießt der Kopflose noch */
const LAST = [1, 2, 3, 4, 5];
/** Im Fallen: was zwischen den Bildern a und b (a < n ≤ b) geschieht */
export function echo(g: Game, b: Body, from: number, to: number): void {
  if (from === to || b.move !== 'todM' || !b.face) return;
  const was = TRAEGT[b.face];
  if (was === 'machete') return;
  for (const n of LAST) {
    if (n <= from || n > to) continue;
    const c = Math.cos(b.yaw),
      s = Math.sin(b.yaw),
      col = blitz(b.face);
    // (die Kugeln gehen in die Luft)
    if (n % 2) g.sfx.play(schuss(g.volAt(b.x, b.z) * 0.8, was));
    g.flashes.push({ x: b.x + c * 0.3, y: b.y + 0.8, z: b.z + s * 0.3, radius: 3, col, t: 0, life: 0.06, ball: 0 });
    scatter(g, b.seed + n, 3, b.x + c * 0.3, b.y + 0.9, b.z + s * 0.3, 1, 6, 0.25, 0.03, [col], 0, 1);
  }
}

/** Er schlägt auf (die Kappe scheppert nur) */
export function land(g: Game, b: Body): void {
  const vol = g.volAt(b.x, b.z);
  if (b.move === 'hut') {
    g.sfx.play(scheppert(vol * 0.7));
    return;
  }
  g.sfx.play(schlaegtHin(vol));
  scatter(g, b.seed, 10, b.x, b.y + 0.05, b.z, 1, 0.9, 0.5, 0.042, [DIRT, DIRT, IRON], 4, 0.1);
}

// ---------------------------------------------------------------- Im Zoo

/** Welche Waffe er im Zoo gerade trägt: alle paar Sekunden eine andere */
export const shows = (e: Enemy, time: number): number => Math.floor((time + e.seed * 4) / 4.4 + e.seed * 5) % TRAEGT.length;

/** Führt eine Bewegung in Schleife vor. dies: welches Bild eines Tods nach t Sekunden dran ist (null = kein Tod) */
export function stand(e: Enemy, m: MoveName, time: number, dies: ((t: number) => number) | null): Guise {
  const at = time + e.seed * 4;
  if (dies) return as(m, dies(at % 4.4));
  if (m === 'treffer') return at % 0.8 > 0.3 ? as('bereit', 0) : as(m, (Math.floor(at / 0.8) % 3) * 2 + (at % 0.8 > 0.15 ? 1 : 0));
  if (m === 'wache') return idle(at);
  if (m === 'gehen' || m === 'rennen') return as(m, Math.floor(at * (m === 'gehen' ? 9 : 13)) & 7);
  if (m === 'vor') return as(m, at % 4 > 2 ? Math.floor(at * 13) & 7 : 7 - (Math.floor(at * 13) & 7));
  if (m === 'seit') return as(m, (Math.floor(at * 13) & 7) + (at % 4 > 2 ? 8 : 0));
  if (m === 'taumel') return as(m, Math.floor(at * REEL) & 7);
  if (m === 'laden') return as(m, Math.floor((at % 1.5) * 4) % 6);
  if (m === 'ruf') return as(m, jubel(at % JUBEL));
  if (m === 'rolle') return at % 1.2 < 0.3 ? as(m, Math.floor((at % 1.2) * 20)) : as('rennen', Math.floor(at * 13) & 7);
  // anlegen, feuern – und im Anschlag bleiben
  const q = at % 2;
  if (q < 0.15) return as('zielen', 0);
  if (q < 0.3) return as('zielen', 1);
  return q < 1.3 ? as('feuer', shows(e, time) ? Math.floor((q % 0.25) * 20) : Math.floor(((q - 0.3) % 0.5) * 10)) : as('bereit', Math.floor(at * 2.4) & 1);
}
