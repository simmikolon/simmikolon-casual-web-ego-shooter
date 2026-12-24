// Der Schütze im Bild (die Bilder selbst: art/schuetze.ts). Hier steht, welches davon er gerade zeigt: wohin er schaut,
// in welchem Gang er läuft und in welcher Phase der Schritt ist, wie er anlegt, feuert, getroffen wird – und wie er fällt.
//
// Alles hier ist nur Schau: das Verhalten steht in ai/gang.ts, und gewürfelt wird aus dem Keim der Figur, nicht mit
// Math.random – eine Partie verläuft mit und ohne diese Bilder gleich.
//
// Von außen: Gang.tick() ruft animate() und stir(), Gang.falls() legt einen Toten ab, drawBrood() fragt nach Bild (look)
// und stellt es auf (put); Game.draw() zeichnet die Toten (drawBodies).
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { angDiff, clamp } from '../../core/util';
import { DIRS, frameOf, lengthOf, poolSprite, SCALE, STRIDE, type Frame, type MoveName } from '../../art/schuetze';
import { S_RECOVER, S_SPAWN, S_WINDUP, WHITE } from '../common';

/** Wie einer dieser Männer gerade dasteht */
export interface Figure {
  /** Blickrichtung in der Welt (Bogenmaß) */
  yaw: number;
  /** Phase des Schritts (ganze Zahlen = ganze Schrittpaare) und in welchem Gang er ist */
  ph: number;
  gait: MoveName | '';
  /** Ort und geglättetes Tempo des letzten Bilds */
  px: number;
  pz: number;
  pace: number;
  /** eben getroffen: Restzeit, wo – und das Aufblitzen, an dem man es merkt */
  hurtT: number;
  hurtK: number;
  flash: number;
  /** so viele Schüsse hat er abgegeben */
  shots: number;
  /** Streife eines Postens: sein Platz, das Ziel und wie lange er dort noch steht */
  hx: number;
  hz: number;
  tx: number;
  tz: number;
  wait: number;
  turns: number;
  /** nur im Zoo: führt diese Bewegung vor */
  demo: MoveName | '';
}

/** Ein Toter: er fällt, bleibt eine Weile liegen und verblasst dann */
export interface Body {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  move: MoveName;
  t: number;
  seed: number;
  /** ist er schon aufgeschlagen? */
  down: boolean;
}

/** So lange liegt ein Toter, so lange verblasst er; mehr als so viele liegen nie herum */
const LIE = 22,
  FADE = 1.6,
  BODIES = 18;
/** Bilder je Sekunde im Sterben – und das Bild, in dem er aufschlägt */
const FALL: Partial<Record<MoveName, { fps: number; hit: number; pool: number }>> = {
  todR: { fps: 14, hit: 5, pool: -0.42 },
  todK: { fps: 11, hit: 8, pool: 0.22 },
  todD: { fps: 13, hit: 7, pool: -0.18 },
  todX: { fps: 14, hit: 8, pool: -0.2 },
};
const HURT = 0.26;
/** ab dieser Größe auf dem Schirm (Anteil der vollen) zeigt er die gröbere Fassung */
const NEAR = 0.8;
const BRASS: RGB = [0.95, 0.72, 0.3],
  SMOKE: RGB = [0.5, 0.5, 0.52],
  DIRT: RGB = [0.42, 0.4, 0.38];
/** Blut auf dem Boden: dunkel, nicht leuchtend wie das der Brut */
export const STAIN: RGB = [0.2, 0.012, 0.014];
/** Mehr Licht nimmt er nicht an: neben Mündungsfeuer und Explosionen bliebe sonst nur ein weißer Umriss. */
const BRIGHT = 1.12;
export function calm(l: [number, number, number]): void {
  const m = Math.max(l[0], l[1], l[2]);
  if (m > BRIGHT) for (let i = 0; i < 3; i++) l[i] *= BRIGHT / m;
}
const TILT_IN = 1 / Math.sin((13 * Math.PI) / 180);

/** Fester Zufall 0..1 aus Keim und Zähler */
const dice = (seed: number, n: number): number => {
  const v = Math.sin(seed * 91.7 + n * 47.3) * 43758.5453;
  return v - Math.floor(v);
};

export function figureOf(e: Enemy): Figure {
  return (e.fig ??= {
    yaw: e.seed,
    ph: e.seed,
    gait: '',
    px: e.x,
    pz: e.z,
    pace: 0,
    hurtT: 0,
    hurtK: 0,
    flash: 1,
    shots: 0,
    hx: e.x,
    hz: e.z,
    tx: e.x,
    tz: e.z,
    wait: 1 + 3 * dice(e.seed, 0),
    turns: 0,
    demo: '',
  });
}

/** Einmal je Bild und Schütze: Blick, Gang und Schritt folgen dem, was er tut. */
export function animate(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  if (dt <= 0) return;
  f.hurtT = Math.max(0, f.hurtT - dt);
  if (e.flash > f.flash + 0.05) {
    // getroffen – jedes Mal reißt es ihn anders herum
    f.hurtT = HURT;
    f.hurtK = (f.hurtK + 1 + Math.floor(dice(e.seed, e.hp) * 2)) % 3;
  }
  f.flash = e.flash;

  const mx = e.x - f.px,
    mz = e.z - f.pz;
  f.px = e.x;
  f.pz = e.z;
  const d = Math.min(Math.hypot(mx, mz), 0.3);
  f.pace += (d / dt - f.pace) * Math.min(1, dt * 14);

  // ---- wohin er schaut
  const foe = Math.atan2(g.z - e.z, g.x - e.x);
  let want = foe,
    speed = 11;
  if (e.post) {
    want = f.wait > 0 ? e.seed + f.turns * 1.9 : Math.atan2(f.tz - e.z, f.tx - e.x);
    speed = 3.6;
  } else if (e.state === S_WINDUP) want = Math.atan2(e.leapZ, e.leapX);
  else if (e.state === S_RECOVER) want = e.aim;
  else if (e.act === 0 && f.pace > 0.5 && d > 1e-4) want = Math.atan2(mz, mx);
  f.yaw += clamp(angDiff(want, f.yaw), -speed * dt, speed * dt);

  // ---- und in welchem Gang er läuft; der Schritt folgt dem Weg, damit kein Fuß rutscht
  if (f.pace < 0.22) f.gait = '';
  else {
    const c = Math.cos(f.yaw),
      s = Math.sin(f.yaw);
    const ahead = mx * c + mz * s,
      left = mx * s - mz * c;
    let sign = 1;
    if (e.post) f.gait = 'gehen';
    else if (e.act === 0) f.gait = 'rennen';
    else if (Math.abs(ahead) > Math.abs(left)) {
      f.gait = 'vor';
      sign = Math.sign(ahead);
    } else {
      f.gait = 'seit';
      sign = Math.sign(left);
    }
    f.ph += (sign * d) / STRIDE[f.gait as keyof typeof STRIDE];
  }
}

/** Ein ahnungsloser Posten geht um seinen Platz Streife: ein paar Schritte, stehen, umsehen, weiter. */
export function stroll(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  const A = g.arena;
  if (f.wait > 0) {
    f.wait -= dt;
    if (f.wait > 0) return;
    f.turns++;
    // jedes zweite Mal zurück an seinen Platz, sonst irgendwohin, wo der Boden eben und der Weg frei ist
    const a = dice(e.seed, f.turns) * 6.283,
      r = f.turns % 2 ? 1.1 + 1.3 * dice(e.seed, f.turns + 40) : 0;
    const x = f.hx + Math.cos(a) * r,
      z = f.hz + Math.sin(a) * r;
    const free = !A.collides(x, z, 0.45) && A.losWalk(e.x, e.z, x, z) && Math.abs(A.groundAt(x, z) - e.y) < 0.05 && Math.abs(A.groundAt((x + e.x) / 2, (z + e.z) / 2) - e.y) < 0.05;
    f.tx = free ? x : e.x;
    f.tz = free ? z : e.z;
  }
  const dx = f.tx - e.x,
    dz = f.tz - e.z;
  const d = Math.hypot(dx, dz);
  // (erst wenden, dann losgehen)
  const turned = d < 0.05 || Math.abs(angDiff(Math.atan2(dz, dx), f.yaw)) < 0.7;
  const step = turned ? 0.72 * dt : 0;
  if (d <= Math.max(step, 0.05) || (step > 0 && A.moveStep(e, (dx / d) * step, (dz / d) * step, e.def.radius))) f.wait = 2.2 + 3.4 * dice(e.seed, f.turns + 80);
}

/** Ein Schuss: die Hülse springt nach rechts aus der Waffe; nach dem letzten kräuselt sich Rauch. */
export function fired(g: Game, e: Enemy): void {
  const f = figureOf(e);
  f.shots++;
  const c = Math.cos(e.aim),
    s = Math.sin(e.aim);
  const k = dice(e.seed, f.shots);
  g.parts.spawn(e.x + c * 0.16 - s * 0.12, e.y + 0.72, e.z + s * 0.16 + c * 0.12, -s * (1.1 + k) - c * 0.4, 1.7 + k, c * (1.1 + k) - s * 0.4, 1.3, 0.034, BRASS, 9, 0.35);
  if (e.volley === 0) for (let i = 0; i < 4; i++) g.parts.spawn(e.x + c * 0.44, e.y + 0.74, e.z + s * 0.44, (dice(e.seed, i) - 0.5) * 0.2, 0.25 + 0.12 * i, (dice(e.seed, i + 9) - 0.5) * 0.2, 0.5 + 0.12 * i, 0.034, SMOKE, -0.3, 0);
}

/** Er fällt. Wie, hängt davon ab, was ihn traf und von wo. */
export function fall(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  // Richtung des Schlags: der Rückstoß – eine Explosion hat keinen, die drückt vom Spieler weg
  let kx = e.kx,
    kz = e.kz;
  if (e.struck || Math.hypot(kx, kz) < 0.2) {
    kx = e.x - g.x;
    kz = e.z - g.z;
  }
  const kl = Math.hypot(kx, kz) || 1;
  kx /= kl;
  kz /= kl;
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  const ahead = kx * c + kz * s;
  const r = dice(e.seed, 5);
  let move: MoveName,
    yaw = f.yaw,
    push = 2.2;
  if (e.struck) {
    move = 'todX';
    yaw = Math.atan2(-kz, -kx);
    push = 5.2;
  } else if (e.burn > 0) {
    move = 'todK';
    push = 0.4;
  } else if (ahead > 0.35) {
    // in den Rücken geschossen: er stürzt nach vorn
    move = r < 0.75 ? 'todK' : 'todD';
    push = 1.2;
  } else if (ahead < -0.35) {
    move = r < 0.42 ? 'todR' : r < 0.74 ? 'todK' : 'todD';
    if (move === 'todR') yaw = Math.atan2(-kz, -kx);
    push = move === 'todK' ? 0.6 : 2.4;
  } else move = r < 0.6 ? 'todD' : 'todR';
  return { x: e.x, y: e.y, z: e.z, vx: kx * push, vz: kz * push, yaw, move, t: 0, seed: e.seed, down: false };
}

/** Die Toten: rutschen aus, schlagen auf, liegen, verblassen. */
export function stir(g: Game, bodies: Body[], dt: number): void {
  const A = g.arena;
  while (bodies.length > BODIES) bodies.shift();
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    b.t += dt;
    if (b.t > LIE + FADE) {
      bodies.splice(i, 1);
      continue;
    }
    const v = Math.hypot(b.vx, b.vz);
    if (v > 0.05) {
      A.moveStep(b, b.vx * dt, b.vz * dt, 0.24);
      const k = Math.exp(-(b.down ? 7 : 2.6) * dt);
      b.vx *= k;
      b.vz *= k;
    }
    const y = A.groundAt(b.x, b.z);
    b.y = b.y > y ? Math.max(y, b.y - 3.5 * dt) : y;
    const F = FALL[b.move]!;
    if (!b.down && b.t * F.fps >= F.hit) {
      b.down = true;
      g.sfx.sack(g.volAt(b.x, b.z));
      for (let k = 0; k < 9; k++) {
        const a = k * 0.7 + b.seed;
        g.parts.spawn(b.x + Math.cos(a) * 0.3, b.y + 0.04, b.z + Math.sin(a) * 0.3, Math.cos(a) * 0.9, 0.5 + 0.5 * dice(b.seed, k), Math.sin(a) * 0.9, 0.45, 0.045, DIRT, 2.5, 0);
      }
    }
  }
}

// ---------------------------------------------------------------- Das Bild

export interface Look {
  frame: Frame;
  flip: boolean;
}
const shown: Look = { frame: null as unknown as Frame, flip: false };

/** Welches Bild einer Bewegung man von der Kamera aus sieht. */
function pick(r: Renderer, cam: Camera, x: number, z: number, yaw: number, move: MoveName, f: number, rx: number, rz: number): Look {
  const vx = cam.x - x,
    vz = cam.z - z;
  const d = Math.hypot(vx, vz) || 1e-3;
  // rechts im Bild, quer zum Blick auf ihn
  let sx = vz / d,
    sz = -vx / d;
  if (sx * rx + sz * rz < 0) {
    sx = -sx;
    sz = -sz;
  }
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const a = (Math.atan2(c * sx + s * sz, (c * vx + s * vz) / d) * 180) / Math.PI;
  const n = DIRS[move];
  let k: number,
    flip = false;
  if (n === 3) k = Math.round(clamp(a, -45, 45) / 45) + 1;
  else {
    k = Math.round(a / 45);
    if (n === 5) {
      flip = k < 0;
      k = Math.abs(k);
    } else k = (k + 8) & 7;
  }
  const px = (r.resScale * 208) / d;
  shown.frame = frameOf(r, move, k, f, px < SCALE * NEAR);
  shown.flip = flip;
  return shown;
}

/** Was der Schütze gerade zeigt. */
export function look(r: Renderer, cam: Camera, e: Enemy, time: number, rx: number, rz: number): Look {
  const f = figureOf(e);
  let move: MoveName = 'bereit',
    n = Math.floor(time * 1.6 + e.seed) & 1;
  if (f.demo) return parade(r, cam, e, f, time, rx, rz);
  if (e.fuse > 0) {
    move = 'feuer';
    n = f.shots % 3;
  } else if (f.hurtT > 0 || e.daze > 0) {
    move = 'treffer';
    n = f.hurtT > 0 ? f.hurtK * 2 + (f.hurtT < HURT * 0.45 ? 1 : 0) : Math.floor(time * 3 + e.seed) & 1 ? 5 : 3;
  } else if (e.state === S_WINDUP) {
    const k = e.t / e.def.windup;
    move = 'zielen';
    n = k < 0.16 ? 0 : k < 0.34 ? 1 : k < 0.6 ? 2 : 3;
  } else if (e.state === S_RECOVER) {
    move = 'feuer';
    n = e.volley > 0 || e.t < 0.42 ? 3 : 4;
  } else if (e.post && f.gait === '') {
    // er atmet; ab und zu sieht er nach links und nach rechts
    move = 'wache';
    const c = (time * 0.24 + e.seed) % 1;
    n = c < 0.6 ? [0, 1, 2, 3][Math.floor((c / 0.3) * 4) & 3] : c < 0.76 ? 4 : c < 0.82 ? 0 : c < 0.96 ? 5 : 0;
  } else if (e.state === S_SPAWN || f.gait) {
    move = f.gait || 'rennen';
    n = Math.floor((f.gait ? f.ph : time * 1.5) * 8) & 7;
  }
  return pick(r, cam, e.x, e.z, f.yaw, move, n, rx, rz);
}

/** Stellt das Bild auf: der Fußpunkt steht auf (x, y, z). Was vor den Füßen liegt, rückt es zur Kamera hin. */
export function put(r: Renderer, cam: Camera, q: Look, rx: number, rz: number, x: number, y: number, z: number, light: RGB, tint: RGB, alpha: number, flash: number, glow: number): void {
  const F = q.frame;
  const rect = r.rects[F.name];
  if (!rect) return;
  const k = 1 / F.ppu;
  const side = (F.w / 2 - F.ax) * k * (q.flip ? -1 : 1);
  const vx = cam.x - x,
    vz = cam.z - z;
  const d = Math.hypot(vx, vz) || 1e-3;
  const low = Math.max(0, F.h - F.ay - 1) * k;
  const near = Math.max(0, Math.min(low * TILT_IN, d - 0.7));
  const y0 = y - (near > 0 ? 0 : low);
  r.world.billboard(rect, rx, rz, x + rx * side + (vx / d) * near, y0, z + rz * side + (vz / d) * near, F.w * k, F.h * k, light, tint, alpha, flash, glow, q.flip);
}

const muzzle = { x: 0, y: 0, z: 0 };
/** Wo auf dem Schirm die Mündung dieses Bilds sitzt (Ort in der Welt). */
export function muzzleOf(cam: Camera, q: Look, rx: number, rz: number, x: number, y: number, z: number): typeof muzzle {
  const F = q.frame;
  const vx = cam.x - x,
    vz = cam.z - z;
  const d = Math.hypot(vx, vz) || 1e-3;
  const u = ((F.mx - F.ax) / F.ppu) * (q.flip ? -1 : 1);
  const near = Math.min(0.2, d - 0.6);
  muzzle.x = x + rx * u + (vx / d) * near;
  muzzle.y = y + (F.ay - F.my) / F.ppu;
  muzzle.z = z + rz * u + (vz / d) * near;
  return muzzle;
}

const tmpL: [number, number, number] = [1, 1, 1];
/** Die Toten und das Blut unter ihnen */
export function drawBodies(r: Renderer, cam: Camera, bodies: Body[], rx: number, rz: number): void {
  for (const b of bodies) {
    const F = FALL[b.move]!;
    const n = Math.min(lengthOf(b.move) - 1, Math.floor(b.t * F.fps));
    const alpha = b.t < LIE ? 1 : 1 - (b.t - LIE) / FADE;
    r.lights.sample(b.x, b.y + 0.25, b.z, tmpL, 0.2);
    calm(tmpL);
    if (b.down) {
      // die Lache wächst erst schnell, dann immer langsamer
      const k = 1 - Math.exp(-(b.t - F.hit / F.fps) * 0.7);
      const px = b.x + Math.cos(b.yaw) * F.pool,
        pz = b.z + Math.sin(b.yaw) * F.pool;
      const pool = poolSprite(r, Math.floor(b.seed * 7) % 2);
      if (pool) r.decals.floorQuad(pool, px, b.y + 0.016, pz, 0.25 + 1.05 * k, b.seed, tmpL, WHITE, alpha, 0);
    }
    r.shadows.floorDisc(b.x, b.y + 0.01, b.z, b.down ? 0.5 : 0.4, 0, 0, 0, (b.down ? 0.5 : 0.55) * alpha);
    put(r, cam, pick(r, cam, b.x, b.z, b.yaw, b.move, n, rx, rz), rx, rz, b.x, b.y, b.z, tmpL, WHITE, alpha, 0.3 * Math.max(0, 1 - b.t * 9), 0);
  }
}

/** Im Zoo (?zoo=schuetze): führt eine Bewegung in Schleife vor und dreht sich dabei langsam. */
function parade(r: Renderer, cam: Camera, e: Enemy, f: Figure, time: number, rx: number, rz: number): Look {
  const m = f.demo as MoveName;
  const toCam = Math.atan2(cam.z - e.z, cam.x - e.x);
  const spin = toCam + (DIRS[m] === 3 ? 0 : time * 0.5);
  let n: number;
  const D = FALL[m];
  if (D) {
    const c = (time + e.seed) % 3.4;
    n = Math.min(lengthOf(m) - 1, Math.floor(c * D.fps));
  } else if (m === 'feuer') {
    // anlegen, drei Schuss, absetzen
    const c = (time + e.seed) % 2.2;
    if (c < 0.6) return pick(r, cam, e.x, e.z, spin, 'zielen', c < 0.1 ? 0 : c < 0.22 ? 1 : c < 0.4 ? 2 : 3, rx, rz);
    if (c > 1.45) return pick(r, cam, e.x, e.z, spin, 'bereit', Math.floor(c * 2) & 1, rx, rz);
    const s = c - 0.6;
    n = s < 0.33 ? (s % 0.11 < 0.065 ? Math.floor(s / 0.11) : 3) : s < 0.5 ? 3 : 4;
  } else if (m === 'treffer') {
    const c = ((time + e.seed) % 2.4) / 0.8;
    const k = Math.floor(c),
      q = (c - k) * 0.8;
    if (q > 0.3) return pick(r, cam, e.x, e.z, toCam, 'bereit', 0, rx, rz);
    return pick(r, cam, e.x, e.z, toCam, m, k * 2 + (q > 0.15 ? 1 : 0), rx, rz);
  } else if (m === 'wache') n = [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 4, 0, 5, 5, 5, 0][Math.floor(time * 2.6) & 15];
  else n = Math.floor(time * (m === 'rennen' ? 12.6 : m === 'gehen' ? 10 : 14)) & 7;
  return pick(r, cam, e.x, e.z, spin, m, n, rx, rz);
}
