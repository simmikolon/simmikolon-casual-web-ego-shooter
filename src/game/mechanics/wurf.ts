// Wurfkreise (ArenaDef.leaps): Runenringe am Rand der Inseln. Wer einen betritt, den schleudern sie in hohem Bogen über die Leere auf die nächste –
// im Flug zielt und schießt man weiter. Die Brut nimmt sie auch: im Wegenetz (Arena.linkLeaps) zählt der Flug als ein paar Schritte, und wem
// er den Weg zum Spieler abkürzt, der springt.
//
// Von außen: Game.updatePlayer ruft carry (solange er fliegt, bewegt ihn nichts anderes), ai/brood.ts lift und fly, Game.draw lights und draw.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { LeapDef } from '../arena-def';
import type { Camera, Renderer } from '../../gfx/renderer';
import { clamp, damp, rand } from '../../core/util';
import { S_CHASE } from '../common';
import { landung, wurf } from '../../klang/sonnengrab';

/** Halbmesser eines Kreises; so nah muss man seiner Mitte kommen */
export const KREIS = 1.05;
const NEAR = 0.85;
/** Dauer (Sekunden) und Scheitelhöhe eines Wurfs, dazu, was je Schritt Weite hinzukommt */
const TIME = 0.72,
  TIME_FAR = 0.034,
  HIGH = 1.5,
  HIGH_FAR = 0.11;
/** Wo der Spieler aufschlägt, stößt es die Brut im Umkreis zurück */
const SHOVE_R = 2.2,
  SHOVE = 7;

export interface Flight {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  t: number;
  T: number;
  h: number;
}

interface Kreis extends LeapDef {
  y: number;
  /** 0..1: eben hat er geworfen */
  glow: number;
}

export class Wurf {
  list: Kreis[] = [];
  /** der Spieler fliegt gerade */
  flight: Flight | null = null;
  /** in diesem Kreis steht er noch seit der Landung: der wirft erst wieder, wenn er ihn verlassen hat (-1 = in keinem) */
  private inside = -1;
  /** Für die Auswertung: Würfe des Spielers, der Brut */
  thrown = 0;
  brood = 0;

  constructor(private readonly g: Game) {}

  get on(): boolean {
    return this.list.length > 0;
  }

  init(): void {
    const A = this.g.arena;
    this.flight = null;
    this.inside = -1;
    this.list = (A.def.leaps ?? []).map((l) => ({ ...l, y: A.groundAt(l.x, l.z), glow: 0 }));
  }

  private at(x: number, z: number, r: number): number {
    return this.list.findIndex((k) => Math.hypot(k.x - x, k.z - z) < r);
  }

  private launch(k: Kreis, x: number, y: number, z: number): Flight {
    const A = this.g.arena;
    const d = Math.hypot(k.tx - x, k.tz - z);
    k.glow = 1;
    const y1 = A.groundAt(k.tx, k.tz);
    // (geht es hinauf, muss der Bogen über die Kante reichen)
    return { x0: x, y0: y, z0: z, x1: k.tx, y1, z1: k.tz, t: 0, T: TIME + TIME_FAR * d, h: HIGH + HIGH_FAR * d + 0.3 * Math.max(0, y1 - y) };
  }

  private static move(o: { x: number; y: number; z: number }, f: Flight, dt: number): boolean {
    f.t = Math.min(f.T, f.t + dt);
    const s = f.t / f.T;
    o.x = f.x0 + (f.x1 - f.x0) * s;
    o.z = f.z0 + (f.z1 - f.z0) * s;
    o.y = f.y0 + (f.y1 - f.y0) * s + 4 * f.h * s * (1 - s);
    return f.t >= f.T;
  }

  /** Bewegt den Spieler, solange er fliegt – und wirft ihn, wenn er in einen Kreis tritt. true = er ist in der Luft. */
  carry(dt: number): boolean {
    const { g } = this;
    if (!this.flight) {
      const i = g.dead ? -1 : this.at(g.x, g.z, this.inside >= 0 ? KREIS + 0.35 : NEAR);
      if (i < 0) this.inside = -1;
      if (i < 0 || i === this.inside || g.vy < 0 || Math.abs(g.y - this.list[i].y) > 0.6) return false;
      const k = this.list[i];
      this.flight = this.launch(k, g.x, g.y, g.z);
      this.thrown++;
      g.dash.t = 0;
      g.shake = Math.min(2, g.shake + 0.4);
      this.burst(k);
      g.sfx.play(wurf(1));
      g.learn('wurf');
    }
    const f = this.flight!;
    const done = Wurf.move(g, f, dt);
    g.eyeY = g.y;
    g.vy = 0;
    // (im selben Schwung läuft er nach der Landung weiter)
    g.pvx = ((f.x1 - f.x0) / f.T) * 0.6;
    g.pvz = ((f.z1 - f.z0) / f.T) * 0.6;
    if (!done) return true;
    this.flight = null;
    this.inside = this.at(g.x, g.z, KREIS + 0.35);
    g.dip = 0.15;
    g.shake = Math.min(2, g.shake + 0.35);
    g.sfx.land(0.8);
    g.sfx.play(landung());
    g.rings.push({ x: g.x, z: g.z, radius: SHOVE_R, col: [0.8, 0.8, 1], t: 0, life: 0.3, glow: 0.6 });
    for (const e of g.enemies) {
      const dx = e.x - g.x,
        dz = e.z - g.z;
      const d = Math.hypot(dx, dz) || 0.01;
      if (d > SHOVE_R || e.type === 'lord' || Math.abs(e.y - g.y) > 1.2) continue;
      e.kx += (dx / d) * SHOVE * e.def.knock;
      e.kz += (dz / d) * SHOVE * e.def.knock;
    }
    return true;
  }

  /** Steht dieser auf einem Kreis, der ihm den Weg abkürzt? Dann hebt er ab. */
  lift(e: Enemy): boolean {
    if (e.state !== S_CHASE || e.vy !== 0 || e.def.fly > 0 || e.type === 'lord' || e.daze > 0) return false;
    const i = this.at(e.x, e.z, NEAR);
    if (i < 0) return false;
    const { g } = this;
    const A = g.arena;
    const k = this.list[i];
    // (ein Söldner hat sein eigenes Ziel: match/rivale.ts)
    const step = (x: number, z: number): number => (e.rival ? e.rival.schritte(x, z) : A.flowWalk[Math.floor(z) * A.w + Math.floor(x)]);
    const here = step(e.x, e.z),
      there = step(k.tx, k.tz);
    if (there < 0 || Math.abs(e.y - k.y) > 0.6 || (here >= 0 && here < there + 3)) return false;
    e.wurf = this.launch(k, e.x, e.y, e.z);
    // (nicht alle auf denselben Fleck)
    const x = k.tx + rand(-0.5, 0.5),
      z = k.tz + rand(-0.5, 0.5);
    if (!A.collides(x, z, e.def.radius) && !A.inPit(x, z)) {
      e.wurf.x1 = x;
      e.wurf.z1 = z;
    }
    this.brood++;
    g.sfx.play(wurf(0.5 * g.volAt(e.x, e.z)));
    this.burst(k);
    return true;
  }

  /** ... und so lange fliegt er. true = noch in der Luft */
  fly(e: Enemy, dt: number): boolean {
    const f = e.wurf!;
    e.kx = e.kz = e.vx = e.vz = e.vy = 0;
    e.anim += dt * 1.6;
    if (!Wurf.move(e, f, dt)) return true;
    e.wurf = null;
    e.cool = Math.max(e.cool, 0.45);
    return false;
  }

  private burst(k: Kreis): void {
    const { g } = this;
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * 6.283,
        d = rand(0.5, KREIS);
      g.parts.spawn(k.x + Math.cos(a) * d, k.y + 0.05, k.z + Math.sin(a) * d, (k.tx - k.x) * 0.12, rand(2, 6), (k.tz - k.z) * 0.12, rand(0.3, 0.7), 0.045, k.col, 4, 1);
    }
  }

  update(dt: number): void {
    const { g } = this;
    for (const k of this.list) {
      k.glow = damp(k.glow, 0, 3, dt);
      // Funken steigen aus dem Ring
      if (Math.random() < dt * 9 && Math.hypot(k.x - g.x, k.z - g.z) < 24) {
        const a = Math.random() * 6.283;
        g.parts.spawn(k.x + Math.cos(a) * KREIS, k.y + 0.04, k.z + Math.sin(a) * KREIS, 0, rand(0.8, 2), 0, rand(0.5, 1), 0.035, k.col, -0.4, 1);
      }
    }
  }

  lights(r: Renderer, time: number): void {
    for (const k of this.list) {
      const s = 0.62 + 0.14 * Math.sin(time * 2.1 + k.x) + 1.6 * k.glow;
      r.lights.add(k.x, k.y + 0.7, k.z, 4.6, k.col[0] * s, k.col[1] * s, k.col[2] * s);
    }
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    for (const k of this.list) {
      const [cr, cg, cb] = k.col;
      const d = Math.hypot(k.x - cam.x, k.z - cam.z);
      const y = k.y + 0.025;
      const a = 0.75 + 0.6 * k.glow;
      r.add.floorDisc(k.x, y, k.z, KREIS * 1.05, cr, cg, cb, 0.16 + 0.5 * k.glow);
      r.add.ring(k.x, y + 0.004, k.z, KREIS, cr, cg, cb, a);
      // Ringe steigen auf, enger und blasser: hier geht es hinauf
      for (let i = 0; i < 3; i++) {
        const u = (time * 0.55 + i / 3) % 1;
        r.add.ring(k.x, y + u * 1.5, k.z, KREIS * (1 - 0.5 * u), cr, cg, cb, 0.55 * (1 - u) * Math.min(1, u * 5));
      }
      // Zacken laufen in Wurfrichtung über den Boden
      const l = Math.hypot(k.tx - k.x, k.tz - k.z);
      const ux = (k.tx - k.x) / l,
        uz = (k.tz - k.z) / l;
      const w = 0.035 * clamp(d / 5, 0.6, 2.2);
      for (let i = 0; i < 3; i++) {
        const u = (time * 1.1 + i / 3) % 1;
        const q = -0.75 + 1.5 * u,
          b = a * 0.9 * Math.sin(u * 3.14159);
        const tx = k.x + ux * (q + 0.28),
          tz = k.z + uz * (q + 0.28);
        for (const s of [1, -1]) r.add.beam(k.x + ux * q - uz * 0.36 * s, y + 0.01, k.z + uz * q + ux * 0.36 * s, tx, y + 0.01, tz, cam.x, cam.y, cam.z, w, cr, cg, cb, b);
      }
    }
  }
}
