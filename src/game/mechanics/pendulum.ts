// Das Pendel der Totenuhr: ein Beil, so breit wie ein Tor, an einer Kette aus Wirbeln. Es schwingt durch das Pendelhaus, immer in
// seiner Rinne, im Takt der Uhr – und schneidet, was darin steht, gleich wen. Der Spieler büßt Leben ein und wird zur Seite
// geworfen; von der Brut bleibt wenig, wenn man sie hindurchlockt, und auch der Fürst spürt es.
//
// Von außen: Watch (watch.ts) ruft update() und draw(); der Bot fragt threat().
import type { Game } from '../game';
import type { Enemy } from '../entities';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import * as klang from '../../klang/totenuhr';
import { BLOOD, PLAYER_R, S_SPAWN, WHITE } from '../common';
import { Works } from './works';

const PX = 1 / 32;
const TAU = Math.PI * 2;
/** Halbe Länge der Schneide (Schritte), und um so viel liegen ihre Spitzen höher als die Mitte; halbe Dicke */
const HALF = 2.25,
  TIP = 1.15,
  THICK = 0.17;
/** Schaden am Spieler, und wie es ihn wirft; an der Brut (alles Kleine fällt), am Fürsten (Anteil seines Lebens) */
const DMG = 24,
  THROW = 9,
  CUT = 11,
  LORD_CUT = 0.03;
/** So hoch ist, was es treffen kann: der Spieler */
const TALL = 0.85;
/** So weit hört man es */
const HEARD = 17;
const EDGE: RGB = [1, 0.84, 0.5],
  GLOW: RGB = [1, 0.6, 0.22];

const tmpL: [number, number, number] = [1, 1, 1];

export class Pendulum {
  private t = 0;
  /** Ausschlag (rad; über 0: nach Süden) */
  a = 0;
  /** der wievielte Schwung – jeden trifft es je Schwung nur einmal */
  private pass = 0;
  private readonly met = new WeakMap<object, number>();
  /** noch nass (0..1) */
  private wet = 1;
  /** Treffer und Tote (für die Auswertung) */
  hits = 0;
  kills = 0;

  constructor(private readonly g: Game) {}

  private angle(t: number): number {
    const p = this.g.arena.def.watch!.pendulum;
    return p.swing * Math.sin((t * TAU) / p.time);
  }

  /** Steht (x, z) in der Bahn, wenn es in der nächsten halben Sekunde vorüberkommt? r = Abstand dazu */
  threat(x: number, z: number, r = 0.4): boolean {
    const p = this.g.arena.def.watch?.pendulum;
    if (!p || Math.abs(x - p.x) > r + THICK) return false;
    for (let s = 0; s <= 0.5; s += 0.1) if (this.cuts(this.angle(this.t + s), z, this.g.arena.groundAt(x, z), TALL, r)) return true;
    return false;
  }

  /** Berührt die Schneide beim Ausschlag a etwas, das bei z auf Höhe y steht und h hoch ist? */
  private cuts(a: number, z: number, y: number, h: number, r: number): boolean {
    const p = this.g.arena.def.watch!.pendulum;
    const s = Math.sin(a),
      c = Math.cos(a);
    for (let e = -HALF; e <= HALF; e += 0.25) {
      const up = TIP * (e / HALF) ** 2;
      const bz = p.z + s * (p.len - up) + c * e,
        by = p.y - c * (p.len - up) + s * e;
      if (Math.abs(bz - z) < r + 0.12 && by < y + h && by > y - 0.4) return true;
    }
    return false;
  }

  update(dt: number): void {
    const { g } = this;
    const p = g.arena.def.watch!.pendulum;
    const was = this.a;
    this.t += dt;
    this.a = this.angle(this.t);
    this.wet = Math.max(0.35, this.wet - dt * 0.03);
    if (was * this.a <= 0 && was !== this.a) {
      this.pass++;
      const d = Math.hypot(g.x - p.x, g.z - p.z);
      if (d < HEARD) g.sfx.play(klang.swoosh(clamp(1.1 - d / HEARD, 0, 1) * 0.75));
    }
    const dir = Math.sign(this.a - was);

    // ---- der Spieler
    if (!g.dead && this.met.get(g) !== this.pass && Math.abs(g.x - p.x) < PLAYER_R + THICK && g.iframes <= 0 && g.dash.t <= 0 && this.cuts(this.a, g.z, g.y, TALL, PLAYER_R)) {
      this.met.set(g, this.pass);
      const side = g.x < p.x ? -1 : 1;
      g.hurt(DMG, p.x, g.z - dir, 'beil');
      g.shove(side, dir * 0.6, THROW);
      g.sfx.play(klang.chop(1));
      this.hits++;
      this.wet = 1;
    }
    // ---- die Brut: sie kennt es nicht
    for (const e of g.enemies) {
      if (Math.abs(e.x - p.x) > e.def.radius + THICK || Math.abs(e.z - p.z) > 6.5 || e.state === S_SPAWN || !g.solidFoe(e) || this.met.get(e) === this.pass) continue;
      const y = e.y + e.def.fly;
      if (!this.cuts(this.a, e.z, y, e.def.h, e.def.radius)) continue;
      this.met.set(e, this.pass);
      this.cut(e, dir);
    }
    // es tropft
    if (Math.random() < dt * 5 * this.wet) {
      const e = rand(-1.6, 1.6);
      const up = TIP * (e / HALF) ** 2;
      const s = Math.sin(this.a),
        c = Math.cos(this.a);
      g.parts.spawn(p.x + rand(-0.06, 0.06), p.y - c * (p.len - up) + s * e, p.z + s * (p.len - up) + c * e, 0, 0, dir * 0.6, rand(0.4, 0.8), 0.045, BLOOD, 9, 0);
    }
  }

  private cut(e: Enemy, dir: number): void {
    const { g } = this;
    const y = e.y + e.def.fly + e.def.h * 0.55;
    const side = e.x < g.arena.def.watch!.pendulum.x ? -1 : 1;
    const lord = e.type === 'lord';
    g.damage(e, lord ? e.maxHp * LORD_CUT : CUT, side * 0.6, dir * 1.4, e.x, y, e.z, true, !lord);
    this.hits++;
    this.wet = 1;
    if (e.hp <= 0) this.kills++;
    else if (!lord) g.brood.stun(e, 0.9);
    g.parts.burst(e.x, y, e.z, 22, BLOOD, 4.5, 0.8, 0.06, 1.4, 0);
    const vol = clamp(1.1 - Math.hypot(e.x - g.x, e.z - g.z) / HEARD, 0, 1);
    if (vol > 0) {
      g.sfx.play(klang.chop(vol));
      g.learn('beil');
    }
  }

  /** In dem Schädel über der Schneide brennt es: sein Licht schwingt durch die Halle */
  lights(L: LightSet, time: number): void {
    const p = this.g.arena.def.watch!.pendulum;
    const d = p.len - 2;
    const k = 1.05 + 0.12 * Math.sin(time * 9);
    L.add(p.x, p.y - Math.cos(this.a) * d, p.z + Math.sin(this.a) * d, 6.5, GLOW[0] * k, GLOW[1] * k, GLOW[2] * k);
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const { g } = this;
    const p = g.arena.def.watch!.pendulum;
    if ((p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 > 1200) return;
    const s = Math.sin(this.a),
      c = Math.cos(this.a);
    /** Punkt der Stange, d Schritte unter der Achse */
    const at = (d: number): [number, number, number] => [p.x, p.y - c * d, p.z + s * d];
    const beil = r.rects.tu_beil,
      thin = r.rects.tu_beil_s,
      bone = r.rects.tu_wirbel;
    const top = p.len - beil.h * PX;
    // ---- die Kette aus Wirbeln
    const n = 4,
      len = (top + 0.1) / n;
    for (let k = 0; k < n; k++) {
      const O = at(len * k);
      const M = at(len * (k + 0.5));
      r.lights.sample(M[0], M[1], M[2], tmpL, 0.5);
      Works.spin(r, bone, O, [rx, 0, rz], [0, c, -s], bone.w / 2, 0, 0, PX * 1.3, tmpL, WHITE, 0, len / bone.h);
    }
    // ---- das Beil: von der Seite die ganze Schneide, von vorn nur ihre Kante
    const B = at(p.len);
    r.lights.sample(B[0], B[1] + 0.8, B[2], tmpL, 0.6);
    // (ein wenig sieht man es immer: auch in der Finsternis soll man ihm ausweichen können)
    const lit: RGB = [Math.max(0.3, tmpL[0]), Math.max(0.3, tmpL[1]), Math.max(0.34, tmpL[2])];
    const vx = Math.abs(B[0] - cam.x),
      vz = Math.abs(B[2] - cam.z);
    if (vz > vx * 2.6) Works.spin(r, thin, B, [rx > 0 ? 1 : -1, 0, 0], [0, c, -s], thin.w / 2, thin.h, 0, PX, lit);
    else Works.spin(r, beil, B, [0, 0, rz > 0 ? 1 : -1], [0, 1, 0], beil.w / 2, beil.h, (rz > 0 ? -1 : 1) * this.a, PX, lit);
    // ---- auf der Schneide läuft ein Glanz
    const N = 8;
    let was: [number, number, number] | null = null;
    for (let i = 0; i <= N; i++) {
      const e = -HALF + (i / N) * HALF * 2;
      const up = TIP * (e / HALF) ** 2;
      const P: [number, number, number] = [p.x, p.y - c * (p.len - up) + s * e, p.z + s * (p.len - up) + c * e];
      const k = 0.1 + 0.16 * g.dark + 0.22 * Math.max(0, Math.sin(time * 2.4 - i * 0.7)) ** 6;
      if (was) r.add.beam(was[0], was[1], was[2], P[0], P[1], P[2], cam.x, cam.y, cam.z, 0.03, EDGE[0], EDGE[1], EDGE[2], k);
      was = P;
    }
    // ---- sein Schatten läuft in der Rinne mit
    const h = clamp((B[1] - 0.75) / 2, 0, 1);
    for (let i = -2; i <= 2; i++) r.shadows.floorDisc(p.x, 0.77, B[2] + i * 0.75 * c, 0.6 + 0.2 * h, 0, 0, 0, (0.55 - 0.3 * h) * (1 - Math.abs(i) * 0.16));
  }
}
