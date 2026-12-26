// Eine Geisel befreien (LockDef.rescue, Einsatz „Neonviertel“): nach der Welle, die das Schloss nennt, weist der Weg zu ihr. Man
// bleibt bei ihr stehen, bis die Fesseln durch sind – das hören sie. Danach läuft sie mit: immer auf der Spur des Spielers, ein
// paar Schritte hinter ihm, so kommt sie überall durch; knallt es in der Nähe, duckt sie sich. Niemand schießt auf sie.
//
// Sobald sie frei ist, kommt draußen ihr Boot (RescueDef.boat) und macht am Anleger fest, wenn der Kai gehalten ist. Der „Aufzug“
// dieses Einsatzes ist der Anleger: wer ihn betritt, springt an Bord, und das Boot fährt davon (sail) – unterwegs geht über dem
// Kai die Krake aus.
import type { RescueDef } from '../arena-def';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { MIRA } from '../../art/mira';
import type { MoveName } from '../../art/figur';
import { angDiff, clamp, lerp, rand } from '../../core/util';
import * as klang from '../../klang/neon';
import { INTRO_TIME, S_DYING, WHITE } from '../common';
import type { EType } from '../data/enemies';
import { pick, put } from '../draw/bande';
import type { Lock } from './tower';

/** so nah muss man bei ihr stehen; so viel langsamer verfällt die Arbeit; in diesem Abstand rücken Störenfriede an (s) */
const NEAR = 1.75,
  FADE = 0.3,
  RAID = 1.5;
/** Abstand zweier Punkte der Spur, so viele Punkte bleibt sie zurück, so schnell läuft sie höchstens */
const STEP = 0.35,
  BEHIND = 6,
  FAST = 6.6;
/** Boot: so lange braucht es bis zum Anleger, so lange dauert die Fahrt (s), so hoch liegt sein Deck, Länge und Breite */
const COME = 16,
  TRIP = 8.4,
  DECK = 0.62,
  LONG = 5.4,
  WIDE = 2.1;
/** Fahrt: an Bord springen, ablegen, Tempo – und dann geht die Krake aus */
const HOP = 0.75,
  CAST_OFF = 1.1,
  SPEED = 5.4,
  DARK = 2.6;
export const PINK: RGB = [1, 0.36, 0.66];
const FREE: RGB = [0.35, 1, 0.55],
  ALARM: RGB = [1, 0.16, 0.1],
  LAMP: RGB = [1, 0.8, 0.5];
const tmpL: [number, number, number] = [1, 1, 1];

export class Rescue {
  readonly def: RescueDef | null;
  /** noch nicht dran – der Weg weist zu ihr – sie läuft mit – an Bord */
  phase: 'idle' | 'bound' | 'free' | 'aboard' = 'idle';
  /** so weit sind die Fesseln durch (0..1); steht gerade jemand bei ihr? */
  k = 0;
  busy = false;
  private raid: EType[] = [];
  private raidT = 0;
  /** wo sie ist, wohin sie schaut, Phase ihres Schritts, ihr Tempo */
  x = 0;
  z = 0;
  private y = 0;
  private yaw = Math.PI / 2;
  private step = 0;
  private pace = 0;
  private fear = 0;
  private trail: { x: number; z: number }[] = [];
  /** Boot: Zeit, seit es unterwegs ist bzw. seit es abgelegt hat, sein Ort */
  private t = 0;
  private bx = 0;
  private bz = 0;
  private from = { x: 0, z: 0 };

  constructor(
    private readonly g: Game,
    private readonly entry: () => { x: number; z: number } | null,
    /** sie hat für den Spieler etwas beiseitegeschafft: was dort liegt, wissen die Regeln */
    private readonly found: (x: number, z: number) => void,
  ) {
    this.def = g.arena.def.tower?.locks?.find((l) => l.rescue)?.rescue ?? null;
    if (!this.def) return;
    this.x = this.def.x;
    this.z = this.def.z;
    this.y = g.arena.groundAt(this.x, this.z);
  }

  /** Zu Beginn des Einsatzes: ihre Nachricht */
  init(): void {
    if (!this.def) return;
    this.g.introQueue.push({ title: 'NACHRICHT VON ' + this.def.name, tip: this.def.call, col: PINK, time: INTRO_TIME * 1.5 });
  }

  /** Dorthin muss man, damit es weitergeht */
  get goal(): { x: number; z: number } | null {
    return this.phase === 'bound' ? this.def : null;
  }

  /** Die Welle davor ist überstanden: auf zu ihr. */
  start(_lock: Lock): void {
    const g = this.g;
    const { name, raid, hint } = this.def!;
    this.phase = 'bound';
    this.raid = [...raid];
    this.raidT = 0.7;
    g.introQueue.push({ title: 'BEFREIE ' + name, tip: hint, col: PINK, time: INTRO_TIME * 1.3 });
  }

  /** Jedes Bild; true: eben ist sie frei. */
  update(dt: number): boolean {
    if (!this.def) return false;
    if (this.phase === 'bound') return this.untie(dt);
    if (this.phase === 'free') {
      this.follow(dt);
      this.t += dt;
      const u = clamp(this.t / COME, 0, 1);
      this.bx = lerp(this.def.boat.from.x, this.def.boat.x, 1 - (1 - u) * (1 - u));
      this.bz = lerp(this.def.boat.from.z, this.def.boat.z, u * u * (3 - 2 * u));
    }
    return false;
  }

  private untie(dt: number): boolean {
    const g = this.g;
    const def = this.def!;
    const near = Math.hypot(def.x - g.x, def.z - g.z) < NEAR;
    if (near && !this.busy) g.sfx.play(klang.tug);
    this.busy = near;
    if (near) {
      const step = Math.floor(this.k * 6);
      this.k += dt / def.time;
      if (Math.floor(this.k * 6) > step && this.k < 1) {
        g.sfx.play(klang.tug);
        g.parts.burst(def.x, this.y + 0.75, def.z, 5, [0.9, 0.7, 0.4], 1.4, 0.4, 0.03, 5);
      }
    } else this.k = Math.max(0, this.k - (dt / def.time) * FADE);
    if (this.k > 0 && this.raid.length && (this.raidT -= dt) <= 0) {
      if (this.raid.length === def.raid.length) this.tell('SIE HABEN DICH GEHÖRT!', ALARM, 1.8);
      const at = this.entry();
      if (at) g.brood.spawn(this.raid.shift()!, at.x, at.z);
      this.raidT = RAID;
    }
    if (this.k < 1) return false;
    this.phase = 'free';
    this.t = 0;
    this.busy = false;
    this.trail = [{ x: this.x, z: this.z }];
    this.found(def.gift.x, def.gift.z);
    g.sfx.play(klang.freed);
    g.flashes.push({ x: def.x, y: this.y + 1, z: def.z, radius: 8, col: PINK, t: 0, life: 0.7, ball: 0.25 });
    g.screenFlash = Math.max(g.screenFlash, 0.16);
    g.banner = def.name + ' IST FREI';
    g.bannerCol = PINK;
    g.bannerSub = def.thanks;
    g.bannerSubCol = WHITE;
    g.bannerT = 4.6;
    return true;
  }

  /** Sie läuft auf der Spur des Spielers. */
  private follow(dt: number): void {
    const g = this.g;
    const A = g.arena;
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(g.x - last.x, g.z - last.z) > STEP) this.trail.push({ x: g.x, z: g.z });
    const behind = this.trail.length - BEHIND;
    let v = behind > 0 ? clamp(1.6 + behind * STEP * 1.5, 1.6, FAST) : 0;
    if (Math.hypot(g.x - this.x, g.z - this.z) < 1.5) v = 0;
    this.pace += (v - this.pace) * Math.min(1, dt * 9);
    let left = v > 0 ? this.pace * dt : 0;
    while (left > 0 && this.trail.length > 1) {
      const to = this.trail[0];
      const dx = to.x - this.x,
        dz = to.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.02) this.yaw += angDiff(Math.atan2(dz, dx), this.yaw) * Math.min(1, dt * 12);
      if (d <= left) {
        this.x = to.x;
        this.z = to.z;
        this.trail.shift();
        left -= d;
      } else {
        this.x += (dx / d) * left;
        this.z += (dz / d) * left;
        left = 0;
      }
    }
    this.step += (this.pace * dt) / (MIRA.stride[this.pace > 3 ? 'rennen' : 'gehen'] ?? 1);
    const y = A.groundBox(this.x, this.z, 0.2);
    this.y += clamp(y - this.y, -9 * dt, 6 * dt);
    // knallt es in der Nähe, macht sie sich klein
    const near = g.enemies.some((e) => e.state !== S_DYING && !e.post && Math.hypot(e.x - this.x, e.z - this.z) < 9);
    this.fear = near ? 1.2 : Math.max(0, this.fear - dt);
    if (this.pace < 0.4) {
      // sonst schaut sie zu ihm
      this.yaw += angDiff(Math.atan2(g.z - this.z, g.x - this.x), this.yaw) * Math.min(1, dt * 4);
    }
  }

  // ---------------------------------------------------------------- Das Boot

  /** Er steht auf dem Anleger: so lange dauert die Fahrt (s) */
  board(): number {
    const g = this.g;
    this.phase = 'aboard';
    this.t = 0;
    this.from = { x: g.x, z: g.z };
    this.bx = this.def!.boat.x;
    this.bz = this.def!.boat.z;
    this.trail = [{ x: this.x, z: this.z }];
    g.sfx.play(klang.engine, 1);
    g.banner = this.def!.bye;
    g.bannerCol = PINK;
    g.bannerSub = '';
    g.bannerT = 5;
    return TRIP;
  }

  /** Unterwegs: der Spieler steht am Heck, sie am Bug. */
  sail(dt: number): void {
    const g = this.g;
    const { boat } = this.def!;
    const was = this.t;
    this.t += dt;
    const s = Math.max(0, this.t - CAST_OFF);
    // (zieht an, dann gleichmäßig)
    const run = s < 2 ? (SPEED * s * s) / 4 : SPEED * (s - 1);
    this.bx = Math.max(boat.end, boat.x - run);
    this.bz = boat.z - 1.3 * clamp(s / 3, 0, 1);
    // der Blick geht von selbst zurück zum Kai, bis das Boot fährt; danach schaut man, wohin man will
    if (this.t < DARK + 1.3) {
      const { krake } = this.def!.boat;
      g.yaw += angDiff(Math.atan2(krake.z - this.bz, krake.x - this.bx - 1.1), g.yaw) * Math.min(1, dt * 3.4);
    }
    const sea = 0.03 * Math.sin(this.t * 2.3);
    const hop = clamp(this.t / HOP, 0, 1);
    const e = hop * hop * (3 - 2 * hop);
    g.carry(lerp(this.from.x, this.bx + 1.1, e), lerp(1, DECK, e) + 1.2 * hop * (1 - hop) + sea, lerp(this.from.z, this.bz + 0.1, e));
    this.x = this.bx - 0.9;
    this.z = this.bz - 0.15;
    this.y = DECK + sea;
    this.yaw = Math.PI / 2;
    // über dem Kai geht die Krake aus
    if (was < DARK && this.t >= DARK) {
      g.sfx.play(klang.blackout);
      g.shake = Math.max(g.shake, 0.5);
    }
    if (this.t >= DARK) g.foyer.city.lit = clamp(1 - (this.t - DARK) / 2.2, 0, 1);
    // Bugwelle und Kielwasser
    if (s > 0.3 && Math.random() < dt * 40) for (const o of [-1, 1]) g.parts.spawn(this.bx - LONG / 2 + rand(0, 1.4), 0.4, this.bz + o * (WIDE / 2), rand(-0.6, 0.4), rand(0.6, 1.6), o * rand(0.6, 1.6), rand(0.3, 0.6), 0.05, [0.5, 0.66, 0.8], 7, 0);
    if (s > 0.3 && Math.random() < dt * 30) g.parts.spawn(this.bx + LONG / 2 + rand(0, 0.8), 0.36, this.bz + rand(-0.6, 0.6), rand(0.5, 2), rand(0.4, 1.2), rand(-0.4, 0.4), rand(0.4, 0.8), 0.06, [0.6, 0.74, 0.86], 5, 0);
  }

  private tell(text: string, col: RGB, time: number): void {
    const g = this.g;
    g.popup = text;
    g.popupCol = col;
    g.popupT = time;
  }

  // ---------------------------------------------------------------- Bild

  lights(L: LightSet, time: number): void {
    if (!this.def) return;
    const g = this.g;
    if (Math.hypot(this.x - g.x, this.z - g.z) < 30) {
      const w = this.phase === 'bound' ? 0.3 + 0.14 * Math.sin(time * 4) : 0.26;
      L.add(this.x, this.y + 1.2, this.z + 0.4, 4.2, PINK[0] * w, PINK[1] * w, PINK[2] * w);
    }
    if (this.boatOut) {
      L.add(this.bx - 1.9, 1.7, this.bz, 6.5, LAMP[0] * 0.45, LAMP[1] * 0.45, LAMP[2] * 0.45);
      L.add(this.bx + 2.2, 1.1, this.bz, 3.6, 0.7, 0.12, 0.08);
    }
  }

  private get boatOut(): boolean {
    return this.phase === 'free' || this.phase === 'aboard';
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const def = this.def;
    if (!def) return;
    const g = this.g;
    const L = r.lights;
    if (this.boatOut) this.drawBoat(r, cam, time, rx, rz);
    if (this.phase === 'idle' || this.phase === 'bound') {
      const c = r.rects.n_stuhl;
      L.sample(def.x, this.y + 0.6, def.z, tmpL, 0.3);
      r.world.wallQuad(c, def.x - 0.3, def.z - 0.2, def.x + 0.3, def.z - 0.2, this.y, this.y + 0.92, 0, 0, c.w, c.h, tmpL);
    }
    const d = Math.hypot(this.x - cam.x, this.z - cam.z);
    if (d > 46 || d < 0.35) return;
    let move: MoveName = 'wache',
      f = 0;
    if (this.phase === 'idle' || this.phase === 'bound') {
      move = 'bereit';
      f = Math.floor(time * (this.busy ? 5 : 1.4)) % 4;
    } else if (this.phase === 'aboard') {
      move = this.t > 1.4 ? 'hoch' : 'wache';
      f = Math.floor(time * 3) % 2;
    } else if (this.pace > 3) {
      move = 'rennen';
      f = Math.floor(this.step * 8) & 7;
    } else if (this.pace > 0.4) {
      move = 'gehen';
      f = Math.floor(this.step * 8) & 7;
    } else if (this.fear > 0) {
      move = 'zielen';
      f = Math.floor(time * 6) & 1;
    } else f = [0, 1, 2, 2, 1, 0, 4, 4, 0, 1, 2, 5, 5, 1][Math.floor(time * 2) % 14];
    L.sample(this.x, this.y + 0.8, this.z, tmpL, 0.45);
    r.shadows.floorDisc(this.x, this.y + 0.012, this.z, 0.36, 0, 0, 0, 0.5);
    put(r, cam, pick(MIRA, r, cam, this.x, this.z, this.yaw, move, f, rx, rz), rx, rz, this.x, this.y, this.z, tmpL, WHITE, 1, 0, 0.1);
    if (this.phase === 'bound') {
      // der Kreis, in dem man stehen muss: er füllt sich, während die Fesseln nachgeben
      r.add.floorDisc(def.x, this.y + 0.03, def.z, NEAR, PINK[0], PINK[1], PINK[2], this.busy ? 0.18 : 0.12 + 0.05 * Math.sin(time * 5));
      r.add.ring(def.x, this.y + 0.035, def.z, NEAR * (0.7 + 0.3 * ((time * 0.7) % 1)), PINK[0], PINK[1], PINK[2], 0.5 * (1 - ((time * 0.7) % 1)));
      if (this.k > 0) r.add.floorDisc(def.x, this.y + 0.04, def.z, NEAR * Math.sqrt(Math.min(1, this.k)), FREE[0], FREE[1], FREE[2], 0.32);
    }
    if (this.phase === 'bound' || (this.phase === 'free' && g.time % 9 < 2.4)) {
      const h = this.phase === 'bound' ? 1.55 : 1.95;
      r.world.billboard(r.rects['n_herz' + (Math.floor(time * 3) & 1)], rx, rz, this.x, this.y + h + 0.06 * Math.sin(time * 3.2), this.z, 0.36, 0.34, WHITE, WHITE, 1, 0, 1);
    }
  }

  private drawBoat(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const L = r.lights;
    const { bx, bz } = this;
    const sea = 0.03 * Math.sin(time * 2.3);
    const x0 = bx - LONG / 2,
      x1 = bx + LONG / 2,
      z0 = bz - WIDE / 2,
      z1 = bz + WIDE / 2;
    const y0 = 0.12 + sea,
      y1 = 1.02 + sea;
    const side = r.rects.n_bord,
      back = r.rects.n_heck,
      deck = r.rects.n_deck,
      helm = r.rects.n_steuer;
    for (let i = 0; i < 3; i++) {
      const x = x0 + 1.05 + i * 1.65;
      L.sample(x, DECK + 0.5, bz, tmpL, 0.4);
      r.decals.floorQuad(deck, x, DECK - 0.02 + sea, bz, 1.9, 0, tmpL, WHITE, 1, 0);
    }
    // (der Bug zeigt nach Westen: das Bild läuft von rechts nach links; innen ist die Bordwand dunkler)
    for (const z of [z0, z1]) {
      L.sample(bx, 0.9, z + (z === z1 ? 0.5 : -0.5), tmpL, 0.35);
      r.world.wallQuad(side, x1, z, x0, z, y0, y1, 0, 0, side.w, side.h, tmpL);
    }
    L.sample(x1 + 0.5, 0.9, bz, tmpL, 0.35);
    r.world.wallQuad(back, x1, z1, x1, z0, y0, y1, 0, 0, back.w, back.h, tmpL);
    // ihr Name am Bug
    [...this.def!.name].forEach((c, i) => {
      const q = r.rects['f_' + c];
      const x = x0 + 0.95 + i * 0.27;
      if (q) r.world.wallQuad(q, x, z1 + 0.012, x + 0.24, z1 + 0.012, y0 + 0.44, y0 + 0.72, 0, 0, q.w, q.h, WHITE, [0.7, 0.9, 1], 0.8);
    });
    L.sample(x0 + 1.4, 1.2, bz, tmpL, 0.4);
    r.world.wallQuad(helm, x0 + 1.5, z1 - 0.25, x0 + 1.5, z0 + 0.25, DECK + sea, DECK + 1.05 + sea, 0, 0, helm.w, helm.h, tmpL, WHITE, 0.15);
    // Laterne vorn, Schlusslicht, Schein auf dem Wasser
    r.add.disc(rx, rz, x0 + 0.5, 1.35, bz, 0.5, LAMP[0], LAMP[1], LAMP[2], 0.7);
    r.add.disc(rx, rz, x0 + 0.5, 1.35, bz, 0.14, 1, 1, 0.9, 1);
    for (let i = 0; i < 5; i++) r.add.beam(x0 + 0.4 - i * 1.3, 1.34 - i * 0.16, bz, x0 + 0.4 - (i + 1) * 1.3, 1.34 - (i + 1) * 0.16, bz, cam.x, cam.y, cam.z, 0.1 + i * 0.28, LAMP[0], LAMP[1], LAMP[2], 0.15 * (1 - i / 5), 0.1 + (i + 1) * 0.28);
    r.add.disc(rx, rz, x1, 1.1, bz, 0.3, 1, 0.15, 0.1, 0.6);
    r.add.ring(bx, 0.33, bz, 2.2 + 0.5 * ((time * 0.6) % 1), 0.4, 0.7, 0.9, 0.16 * (1 - ((time * 0.6) % 1)));
  }
}
