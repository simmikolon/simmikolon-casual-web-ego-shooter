// Was nur kurz aufleuchtet oder liegen bleibt, gleich wer es ausgelöst hat: Blutflecken, Leuchtspuren,
// Kettenblitze, Schockwellen, Blitze und Feuerbälle. Ihre Listen führt Game (decals, tracers, arcs, rings,
// flashes); hineingelegt wird überall, wo etwas einschlägt, platzt oder zündet.
//
// Von außen: Game.draw() ruft jede Funktion an ihrer Stelle – und nur einmal je Bild, denn drawArcs würfelt.
import type { Game } from '../game';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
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
    const h = Math.min(1, f * 1.5 + 0.25),
      tl = Math.max(0, h - 0.45);
    const ax = lerp(t.ax, t.bx, tl),
      ay = lerp(t.ay, t.by, tl),
      az = lerp(t.az, t.bz, tl);
    const bx = lerp(t.ax, t.bx, h),
      by = lerp(t.ay, t.by, h),
      bz = lerp(t.az, t.bz, h);
    const a = 1 - f * 0.6;
    r.add.beam(ax, ay, az, bx, by, bz, cam.x, cam.y, cam.z, t.w, t.col[0], t.col[1], t.col[2], a);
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
    for (let i = 0; i + 5 < pts.length; i += 3) {
      let px = pts[i] + ox,
        py = pts[i + 1],
        pz = pts[i + 2] + oz;
      const ex = pts[i + 3] + ox,
        ey = pts[i + 4],
        ez = pts[i + 5] + oz;
      const sx = px,
        sy = py,
        sz = pz;
      for (let k = 1; k <= 3; k++) {
        let qx = lerp(sx, ex, k / 3),
          qy = lerp(sy, ey, k / 3),
          qz = lerp(sz, ez, k / 3);
        if (k < 3) {
          qx += rand(-0.16, 0.16);
          qy += rand(-0.16, 0.16);
          qz += rand(-0.16, 0.16);
        }
        // (mit dem Relikt zucken viele auf einmal, auch dicht vor dem Gesicht: dort dünner und matter, sonst wird das Bild weiß)
        const nah = g.rules.relic ? Math.min(1, Math.hypot((px + qx) / 2 - cam.x, (pz + qz) / 2 - cam.z) / 4) : 1;
        r.add.beam(px, py, pz, qx, qy, qz, cam.x, cam.y, cam.z, 0.045 * nah, c[0], c[1], c[2], fade * 0.9 * nah);
        r.add.beam(px, py, pz, qx, qy, qz, cam.x, cam.y, cam.z, 0.016 * nah, 1, 1, 1, fade * nah);
        px = qx;
        py = qy;
        pz = qz;
      }
      const near = g.rules.relic ? Math.min(1, Math.hypot(ex - cam.x, ez - cam.z) / 5) : 1;
      r.add.disc(rx, rz, ex, ey, ez, 0.3 * near, c[0], c[1], c[2], fade * 0.8 * near);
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
