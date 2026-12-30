// Was nur kurz aufleuchtet oder liegen bleibt, gleich wer es ausgelöst hat: Blutflecken, Leuchtspuren,
// Kettenblitze, Schockwellen, Blitze und Feuerbälle. Ihre Listen führt Game (decals, tracers, arcs, rings,
// flashes); hineingelegt wird überall, wo etwas einschlägt, platzt oder zündet.
//
// Von außen: Game.draw() ruft jede Funktion an ihrer Stelle – und nur einmal je Bild, denn drawArcs würfelt.
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { clamp, lerp, rand } from '../../core/util';
import { CORES } from '../data/arms';
import type { Tracer } from '../entities';

const tmpL: [number, number, number] = [1, 1, 1];

/** Schockwellen, die leuchten */
export function ringLights(g: Game, L: LightSet): void {
  const A = g.arena;
  for (const ring of g.rings) {
    if (ring.glow <= 0) continue;
    const k = (1 - ring.t / ring.life) * ring.glow;
    L.add(ring.x, A.groundAt(ring.x, ring.z) + 0.6, ring.z, ring.radius * 1.9, ring.col[0] * k, ring.col[1] * k, ring.col[2] * k);
  }
}

/** Blitze und Feuerbälle */
export function flashLights(g: Game, L: LightSet): void {
  for (const f of g.flashes) {
    const k = (1 - f.t / f.life) * 2.2;
    L.add(f.x, f.y, f.z, f.radius * (f.far || 1), f.col[0] * k, f.col[1] * k, f.col[2] * k);
  }
}

/** Lachen und Brandstellen (art/deko/flecken.ts) */
export function drawDecals(g: Game, r: Renderer): void {
  const L = r.lights;
  for (const d of g.decals) {
    L.sample(d.x, d.y + 0.1, d.z, tmpL);
    const fade = d.t > 26 ? 1 - (d.t - 26) / 4 : Math.min(1, d.t * 8);
    // (flach am Boden sieht man sie schräg: das kleine Bild kommt früher)
    const pic = r.prop((d.soot ? 'brand' : 'splat') + d.spr, 1.6 * Math.hypot(d.x - g.x, d.z - g.z), d.size)!;
    r.decals.floorQuad(pic, d.x, d.y + 0.012, d.z, d.size, d.rot, tmpL, d.col, fade, 0.3);
  }
}

/**
 * Leuchtspur einer Kugel: vorn ein weißglühender Kopf, der davonrast, dahinter das Band, das sie in die Luft brennt. Erst steht es scharf da,
 * dann franst es aus und verblasst. Zur Mündung hin wird es schmal, sonst läge ein Balken vor dem Auge.
 */
function drawBand(t: Tracer, f: number, r: Renderer, cam: Camera): void {
  const [cr, cg, cb] = t.col;
  const at = (k: number): [number, number, number] => [lerp(t.ax, t.bx, k), lerp(t.ay, t.by, k), lerp(t.az, t.bz, k)];
  // (die lange ist nach einem Drittel ihrer Zeit am Ziel, die kurze nach der Hälfte)
  const head = Math.min(1, f * (t.band === 2 ? 3 : 1.7) + 0.16);
  const wide = (p: readonly [number, number, number]): number => clamp(Math.hypot(p[0] - cam.x, p[1] - cam.y, p[2] - cam.z) / 5, 0.12, 3);
  const line = (k0: number, k1: number, w: number, c0: number, c1: number, c2: number, a: number): void => {
    if (k1 <= k0 || a <= 0.01) return;
    const p = at(k0),
      q = at(k1);
    r.add.beam(...p, ...q, cam.x, cam.y, cam.z, w * wide(p), c0, c1, c2, a, w * wide(q));
  };
  // das Band: in der Mitte hell, außen die Farbe
  const fade = (1 - f) ** 1.4,
    tail = t.band === 2 ? 0 : Math.max(0, head - 0.55);
  const len = Math.hypot(t.bx - t.ax, t.bz - t.az) || 1;
  // (in zwei Stücken: nah am Auge ändert sich die Breite schnell)
  const knick = clamp(1.6 / len, tail, head);
  for (const [k0, k1] of [[tail, knick], [knick, head]]) {
    line(k0, k1, t.w * (1.7 + f * 1.8), cr, cg, cb, fade * 0.45);
    line(k0, k1, t.w * 0.7, cr * 0.8 + 0.2, cg, cb * 0.8 + 0.2, fade);
  }
  // der Kopf
  if (head < 1) {
    const k0 = Math.max(0, head - Math.min(0.3, 2.4 / len));
    line(k0, head, t.w * 3, cr, cg, cb, 0.8);
    line(k0, head, t.w * 1.2, 1, 1, 1, 1);
  }
}

/** Leuchtspuren: ein kurzes Stück Licht, das den Strahl entlangrast */
export function drawTracers(g: Game, r: Renderer, cam: Camera): void {
  for (const t of g.tracers) {
    if (t.t < 0) continue;
    const f = t.t / t.life;
    if (t.band) {
      drawBand(t, f, r, cam);
      continue;
    }
    if (t.bolt) {
      // ein Blitz ist gleich ganz da, zuckt ein paarmal um und verlischt
      const l = Math.hypot(t.bx - t.ax, t.by - t.ay, t.bz - t.az),
        n = clamp(Math.round(l / 0.9), 2, 9),
        s = Math.floor(t.t * 36) + t.bx * 31 + t.bz * 17;
      const P = Array.from({ length: n + 1 }, (_, i): Node => {
        const k = i / n,
          x = lerp(t.ax, t.bx, k),
          z = lerp(t.az, t.bz, k),
          size = slim(Math.hypot(x - cam.x, z - cam.z)),
          w = i && i < n ? 0.16 * size : 0;
        return [x + jig(s, i) * w, lerp(t.ay, t.by, k) + jig(s, i + 20) * w, z + jig(s, i + 40) * w, size];
      });
      drawBolt(r, cam, P, t.col, 1 - f * 0.7, s);
      continue;
    }
    const h = Math.min(1, f * 1.5 + 0.25),
      tl = Math.max(0, h - 0.45);
    const ax = lerp(t.ax, t.bx, tl),
      ay = lerp(t.ay, t.by, tl),
      az = lerp(t.az, t.bz, tl);
    const bx = lerp(t.ax, t.bx, h),
      by = lerp(t.ay, t.by, h),
      bz = lerp(t.az, t.bz, h);
    const a = 1 - f * 0.6;
    // (zum Auge hin schmal, sonst läge ein Keil davor)
    const wide = (x: number, y: number, z: number): number => t.w * clamp(Math.hypot(x - cam.x, y - cam.y, z - cam.z) / 4, 0.12, 1.4);
    r.add.beam(ax, ay, az, bx, by, bz, cam.x, cam.y, cam.z, wide(ax, ay, az), t.col[0], t.col[1], t.col[2], a * 0.6, wide(bx, by, bz));
    r.add.beam(ax, ay, az, bx, by, bz, cam.x, cam.y, cam.z, wide(ax, ay, az) * 0.35, 1, 1, 0.9, a, wide(bx, by, bz) * 0.35);
  }
}

/** -1..1, immer gleich für dieselben Zahlen */
const jig = (a: number, b: number): number => {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/** Ein Punkt im Raum, und wie groß dort gezeichnet wird (1 = wie immer) */
export type Node = readonly [x: number, y: number, z: number, size: number];
/** So groß zeichnet man einen Blitz, der d Schritte entfernt ist: dicht vor dem Gesicht dünner, sonst würde das Bild weiß */
export const slim = (d: number): number => clamp((d / 4.5) ** 1.3, 0.05, 1);

/**
 * Ein Blitz durch diese Punkte: ein haarfeiner weißer Kern in einem farbigen Saum. Zwischen den Punkten zackt er in immer kleineren Stücken,
 * und von den Knicken gehen Äste ab, die dünner werden und verlöschen. `seed` = welcher; `a` = Deckkraft; `rough` = so weit schlägt er aus (m).
 */
export function drawBolt(r: Renderer, cam: Camera, P: Node[], col: RGB, a: number, seed: number, rough = 0.09, branch = 1): void {
  const wide = 0.02,
    thin = 0.0058;
  const piece = (p: Node, q: Node, w: number, k: number, glow: boolean): void => {
    const s = ((p[3] + q[3]) / 2) * w;
    if (glow) r.add.beam(p[0], p[1], p[2], q[0], q[1], q[2], cam.x, cam.y, cam.z, wide * s, col[0], col[1], col[2], 0.36 * k);
    r.add.beam(p[0], p[1], p[2], q[0], q[1], q[2], cam.x, cam.y, cam.z, thin * s, 0.55 + col[0] * 0.45, 0.55 + col[1] * 0.45, 0.55 + col[2] * 0.45, k);
  };
  for (let i = 0; i + 1 < P.length; i++) {
    const p = P[i],
      q = P[i + 1];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const size = (p[3] + q[3]) / 2,
      n = clamp(Math.round(l / (0.16 * clamp(size, 0.1, 1))), 2, 7),
      amp = Math.min(rough * size, l * 0.16);
    let u = p;
    for (let k = 1; k <= n; k++) {
      const t = k / n,
        e = k < n ? amp : 0,
        s = seed + i * 17 + k * 3.7;
      const v: Node = [lerp(p[0], q[0], t) + jig(s, 1) * e, lerp(p[1], q[1], t) + jig(s, 2) * e, lerp(p[2], q[2], t) + jig(s, 3) * e, lerp(p[3], q[3], t)];
      piece(u, v, 1, a, true);
      // ein Ast: ein Stück mit dem Blitz, dann zur Seite weg
      if (branch > 0 && k < n && jig(s, 4) > 1 - 0.75 * branch) {
        const len = (0.16 + 0.2 * Math.abs(jig(s, 5))) * v[3];
        let x = v;
        const dx = ((q[0] - p[0]) / (l || 1)) * 0.55 + jig(s, 6),
          dy = ((q[1] - p[1]) / (l || 1)) * 0.55 + jig(s, 7),
          dz = ((q[2] - p[2]) / (l || 1)) * 0.55 + jig(s, 8);
        for (let j = 1; j <= 3; j++) {
          const y: Node = [x[0] + (dx + jig(s + j, 9)) * len * 0.4, x[1] + (dy + jig(s + j, 10)) * len * 0.4, x[2] + (dz + jig(s + j, 11)) * len * 0.4, x[3] * 0.72];
          piece(x, y, 0.8, a * (0.8 - 0.22 * j), j === 1);
          x = y;
        }
      }
      u = v;
    }
  }
}

/** Wo ein Blitz einschlägt: feine Entladungen kriechen von der Stelle weg über den Leib */
export function drawStrike(r: Renderer, cam: Camera, rx: number, rz: number, [x, y, z, size]: Node, col: RGB, a: number, seed: number): void {
  r.add.disc(rx, rz, x, y, z, 0.16 * size, col[0], col[1], col[2], a * 0.4);
  r.add.disc(rx, rz, x, y, z, 0.035 * size, 1, 1, 1, a * 0.9);
  for (let i = 0; i < 5; i++) {
    const w = (i / 5) * 6.283 + jig(seed, i) * 0.6,
      l = (0.16 + 0.16 * Math.abs(jig(seed, i + 9))) * size;
    const c = Math.cos(w) * l,
      h = Math.sin(w) * l * 1.25;
    drawBolt(r, cam, [[x, y, z, size * 0.8], [x + rx * c, y + h, z + rz * c, size * 0.3]], col, a * 0.75, seed + i * 5, 0.07, 0);
  }
}

/** Kettenblitze: gezackt und jedes Bild neu gewürfelt, damit sie knistern */
export function drawArcs(g: Game, r: Renderer, cam: Camera, rx: number, rz: number): void {
  for (const a of g.arcs) {
    const fade = 1 - (a.t / a.life) * 0.7;
    const c = a.col ?? CORES.arc.col;
    const pts = a.pts;
    // ein Stück zur Kamera gezogen, sonst verschwindet der Blitz hinter den Monstern
    const ox = -Math.cos(cam.yaw) * 0.4,
      oz = -Math.sin(cam.yaw) * 0.4;
    // (mit dem Relikt zucken viele auf einmal, auch dicht vor dem Gesicht)
    const node = (x: number, y: number, z: number, wild: () => number): Node => {
      const size = g.rules.relic ? slim(Math.hypot(x - cam.x, z - cam.z)) : 1;
      return [x + wild() * size, y + wild() * size, z + wild() * size, size];
    };
    const fest = (): number => 0,
      wild = (): number => rand(-0.16, 0.16);
    for (let i = 0; i + 5 < pts.length; i += 3) {
      const s = [pts[i] + ox, pts[i + 1], pts[i + 2] + oz] as const,
        e = [pts[i + 3] + ox, pts[i + 4], pts[i + 5] + oz] as const;
      // zwei große Knicke, dazwischen zackt er fein
      const P = [node(...s, fest)];
      for (let k = 1; k < 3; k++) P.push(node(lerp(s[0], e[0], k / 3), lerp(s[1], e[1], k / 3), lerp(s[2], e[2], k / 3), wild));
      P.push(node(...e, fest));
      const seed = P[1][0] * 91 + P[2][1] * 57;
      drawBolt(r, cam, P, c, fade, seed);
      drawStrike(r, cam, rx, rz, P[3], c, fade, seed);
    }
  }
}

/** Schockwelle der Entladung: Ring, der über den Boden rast */
export function drawRings(g: Game, r: Renderer): void {
  const A = g.arena;
  for (const ring of g.rings) {
    if (ring.t < 0) continue;
    const k = ring.t / ring.life;
    const rad = ring.radius * (0.25 + 0.75 * (1 - (1 - k) * (1 - k)));
    r.add.ring(ring.x, Math.max(A.groundAt(ring.x, ring.z), 0) + 0.03, ring.z, rad, ring.col[0], ring.col[1], ring.col[2], (1 - k) * 1.3);
  }
}

/** Explosionen und Todesblitze als Feuerball */
export function drawFlashes(g: Game, r: Renderer, rx: number, rz: number): void {
  for (const f of g.flashes) {
    const k = f.t / f.life;
    // (im Schub steht man mitten in den Blitzen derer, die man erschlägt: dann bleiben sie matt)
    const near = g.dash.rush > 0 ? Math.max(0.12, Math.min(1, (Math.hypot(f.x - g.x, f.z - g.z) - 0.6) / 2.4)) : 1;
    if (f.ball > 0) {
      r.add.disc(rx, rz, f.x, f.y, f.z, f.ball * (0.5 + k * 0.9), f.col[0], f.col[1], f.col[2], (1 - k) * 1.2);
      r.add.disc(rx, rz, f.x, f.y, f.z, f.ball * (0.25 + k * 0.5), 1, 0.95, 0.7, (1 - k) * 1.2);
    } else {
      r.add.disc(rx, rz, f.x, f.y, f.z, 0.3 + k * 0.5, f.col[0], f.col[1], f.col[2], (1 - k) * 0.8 * near);
    }
  }
}
