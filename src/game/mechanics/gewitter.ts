// Das Gewitter über dem Rabenstein. Vier Räder ragen auf ihren Pfählen aus vier großen Lachen (ArenaDef.rods), und in sie fährt der Blitz.
// Erst lädt sich ein Rad auf: es knistert, die Lache leuchtet bis an ihren Rand. Dann schlägt er ein, und was im Wasser steht, den trifft er
// mit – den Spieler wie die Brut. Wer sie hineinlockt, spart sich die Schüsse. Reihum lädt sich eines auf, in späteren Wellen mehrere zugleich;
// ruft der Rabenfürst, sind es alle vier.
//
// Dazu das Wetter: Regen, der im Freien fällt, Ringe und Spritzer, wo er aufkommt, und fernes Wetterleuchten. Jeder Blitz hellt für einen
// Augenblick Himmel und Platz auf (theme) – der gemalte Himmel liest ihn aus Sky.blitz. Von außen lesen das HUD (Warnung), bot.ts,
// app/ambience.ts (Regen) und dev/ (Test-Einstieg ?gewitter, Auswertung).
import type { RodDef } from '../arena-def';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import { drawBolt, type Node } from '../draw/effects';
import { MARKS } from '../data/enemies';
import { S_DYING, S_SPAWN } from '../common';
import { donner, einschlag, laden } from '../../klang/gewitter';

/** Blauweiß: die Farbe des Blitzes */
export const BLITZ_COL: RGB = [0.5, 0.74, 1];
/** Der erste Schlag nach so vielen Sekunden einer Welle, dann in diesem Abstand; so lange lädt sich ein Rad auf – und wenn der Fürst ruft */
const FIRST = 15,
  EVERY = [20, 29],
  WARN = 2.6,
  WARN_LORD = 1.9,
  LORD_COOL = 9;
/** Ab dieser Welle laden sich zwei auf einmal auf, ab dieser drei */
const TWO = 4,
  THREE = 8;
/** So lange steht das Wasser danach unter Strom */
const LIVE = 0.55;
/** Schaden am Spieler; an der Brut, und so lange taumelt, was es überlebt */
const HARM = 18,
  HIT = 6,
  DAZE = 1.7;
/** Wer höher steht als so über dem Wasser, den trifft es nicht */
const CLEAR = 0.7;
/** Regen: Tropfen in einem Kasten dieser halben Breite und Höhe um die Kamera, ihr Fall (Schritte je Sekunde), Spritzer am Boden */
const DROPS = 520,
  BOX = 9,
  HIGH = 9,
  FALL = 15,
  SPLASH = 70;
const RAIN: RGB = [0.42, 0.56, 0.78];

/** 0..1, immer gleich für dieselben Zahlen: das Wetter würfelt nicht */
const hash = (a: number, b: number): number => {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** Ein Rad: t < 0 = ruht, sonst die Zeit, seit es sich auflädt; bei `at` schlägt es ein */
interface Rod extends RodDef {
  y: number;
  t: number;
  at: number;
  seed: number;
}

export class Gewitter {
  rods: Rod[] = [];
  private next = FIRST;
  cool = 0;
  /** So hell ist der Himmel gerade vom Blitz (0..1), und der wievielte es ist – ganze Zahlen, daraus folgt im Himmel, wo er steht */
  flash = 0;
  private nr = 0;
  /** Nachflackern: so lange noch, dann hellt derselbe Blitz ein zweites Mal auf, und so hell */
  private again = 0;
  private echo = 0;
  private far = 4;
  /** Für die Auswertung: Einschläge, Treffer am Spieler, erschlagene Brut */
  strikes = 0;
  hits = 0;
  kills = 0;

  constructor(private readonly g: Game) {}

  /** Gibt es hier Räder? Sonst schweigt das Wetter. */
  get on(): boolean {
    return this.rods.length > 0;
  }

  /** In einem Level gewittert es nur an der Station, die Räder hat: Stations ruft das an jedem neuen Ort. */
  init(): void {
    const g = this.g;
    this.rods = ((g.stations?.now ?? g.arena.def).rods ?? []).map((r, i) => ({ ...r, y: g.arena.groundAt(r.x + 1.2, r.z), t: -1, at: 1, seed: i * 17 }));
  }

  /** Lädt sich ein Rad auf? Dann die Sekunden, bis das erste einschlägt (sonst 0). */
  get dueIn(): number {
    let s = 0;
    for (const r of this.rods) if (r.t >= 0 && r.t < r.at) s = s ? Math.min(s, r.at - r.t) : r.at - r.t;
    return s;
  }

  /** Steht dieser Punkt in der Lache des Rads (pad = um so viel weiter)? */
  within(r: RodDef, x: number, z: number, pad = 0): boolean {
    return ((x - r.x) / (r.rx + pad)) ** 2 + ((z - r.z) / (r.rz + pad)) ** 2 < 1;
  }

  /** Das Rad, das sich gerade auflädt (oder noch unter Strom steht) und in dessen Lache dieser Punkt liegt */
  danger(x: number, z: number, pad = 0): Rod | null {
    for (const r of this.rods) if (r.t >= 0 && r.t < r.at + LIVE && this.within(r, x, z, pad)) return r;
    return null;
  }

  /** n Räder laden sich auf, nach `warn` Sekunden schlägt es ein – am ehesten dort, wo der Spieler gerade ist */
  start(n: number, warn: number): void {
    const g = this.g;
    const idle = this.rods.filter((r) => r.t < 0);
    if (!idle.length) return;
    const near = (r: Rod): number => Math.hypot(r.x - g.x, r.z - g.z) * rand(0.35, 1);
    const order = idle.map((r) => ({ r, d: near(r) })).sort((a, b) => a.d - b.d);
    order.slice(0, n).forEach(({ r }, i) => {
      r.t = 0;
      // (mehrere schlagen kurz nacheinander ein: so hört und sieht man jeden)
      r.at = warn + i * 0.28;
      r.seed = Math.random() * 100;
      g.sfx.play(laden(clamp(1.1 - Math.hypot(r.x - g.x, r.z - g.z) / 26, 0.25, 1), r.at));
    });
    if (order[0].d < 14) g.learn('blitz');
  }

  /** Der Rabenfürst ruft: alle Räder auf einmal, und weniger Vorwarnung. */
  lordCall(): void {
    this.start(this.rods.length, WARN_LORD);
    this.cool = LORD_COOL;
    this.next = Math.max(this.next, LORD_COOL);
  }

  /** Die Welle ist geschafft: was sich nur erst auflädt, verlischt. */
  end(): void {
    for (const r of this.rods) if (r.t < r.at) r.t = -1;
    this.next = FIRST;
  }

  update(dt: number): void {
    const g = this.g;
    this.cool = Math.max(0, this.cool - dt);
    this.flash = Math.max(0, this.flash - dt * (0.6 + 4.4 * this.flash));
    if (this.again > 0) {
      this.again -= dt;
      if (this.again <= 0) this.flash = Math.max(this.flash, this.echo);
    }
    // fernes Wetterleuchten
    this.far -= dt;
    if (this.far <= 0) {
      this.far = rand(6, 14);
      if (this.dueIn === 0 && this.flash < 0.05) this.light(0.32, rand(1.2, 2.6));
    }
    if (!g.dead && !g.rules.won && g.wave >= 1 && !g.director.resting && this.dueIn === 0) {
      this.next -= dt;
      if (this.next <= 0) {
        this.start(g.wave >= THREE ? 3 : g.wave >= TWO ? 2 : 1, WARN);
        this.next = rand(EVERY[0], EVERY[1]);
      }
    }
    for (const r of this.rods) {
      if (r.t < 0) continue;
      const before = r.t;
      r.t += dt;
      if (before < r.at) {
        if (r.t >= r.at) this.strike(r);
        else if (Math.random() < dt * (6 + 40 * (r.t / r.at))) {
          // Funken springen aus der Lache
          const a = Math.random() * 6.283,
            d = Math.sqrt(Math.random());
          g.parts.spawn(r.x + Math.cos(a) * d * r.rx, r.y + 0.04, r.z + Math.sin(a) * d * r.rz, rand(-0.3, 0.3), rand(0.8, 2.4), rand(-0.3, 0.3), rand(0.16, 0.34), 0.035, BLITZ_COL, 5, 1);
        }
        continue;
      }
      // das Wasser steht noch unter Strom: wer jetzt hineintritt, den trifft es auch
      this.shock(r, false);
      if (r.t >= r.at + LIVE) r.t = -1;
    }
  }

  /** Der Himmel hellt auf; ist es weit weg, kommt der Donner später. */
  private light(k: number, late: number): void {
    this.flash = Math.max(this.flash, k);
    this.nr++;
    this.again = 0.16;
    this.echo = 0.55 * k;
    if (late > 0) this.g.sfx.play(donner(0.5 + 0.4 * Math.random(), late));
  }

  /** Er schlägt ein. */
  private strike(r: Rod): void {
    const g = this.g;
    const d = Math.hypot(g.x - r.x, g.z - r.z);
    this.strikes++;
    this.light(1, 0);
    g.flashes.push({ x: r.x, y: r.top, z: r.z, radius: 15, col: BLITZ_COL, t: 0, life: 0.34, ball: 0.9 });
    g.flashes.push({ x: r.x, y: r.y + 0.4, z: r.z, radius: 9, col: BLITZ_COL, t: 0, life: 0.5, ball: 0 });
    g.rings.push({ x: r.x, z: r.z, radius: r.rx * 1.15, col: BLITZ_COL, t: 0, life: 0.36, glow: 1 });
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * 6.283,
        q = Math.sqrt(Math.random());
      // das Wasser spritzt hoch, oben fliegen Funken vom Rad
      if (i % 2) g.parts.spawn(r.x + Math.cos(a) * q * r.rx, r.y + 0.05, r.z + Math.sin(a) * q * r.rz, Math.cos(a) * rand(0.2, 1.2), rand(1.6, 5), Math.sin(a) * rand(0.2, 1.2), rand(0.25, 0.6), 0.05, RAIN, 9, 0.5);
      else g.parts.spawn(r.x, r.top - 0.6, r.z, Math.cos(a) * rand(1, 5), rand(-1, 4), Math.sin(a) * rand(1, 5), rand(0.3, 0.8), 0.05, BLITZ_COL, 8, 1);
    }
    g.shake = Math.min(2.5, g.shake + 1.7 / (1 + d * 0.16));
    g.feel.blast(r.x, r.z, 1.2);
    g.screenFlash = Math.max(g.screenFlash, 0.22 * clamp(1 - d / 20, 0, 1));
    g.sfx.play(einschlag(clamp(1.15 - d / 30, 0.25, 1)));
    this.shock(r, true);
  }

  /** Strom im Wasser. first = im Augenblick des Einschlags: nur dann trifft es die Brut */
  private shock(r: Rod, first: boolean): void {
    const g = this.g;
    if (!g.dead && g.dash.t <= 0 && g.y - r.y < CLEAR && this.within(r, g.x, g.z)) {
      const hp = g.hp,
        wards = g.wards;
      g.hurt(HARM, r.x, r.z, 'blitz');
      if (g.hp < hp || g.wards < wards) this.hits++;
    }
    if (!first) return;
    for (const e of g.enemies) {
      if (e.state === S_DYING || e.state === S_SPAWN || e.type === 'lord' || e.def.fly > 0) continue;
      if (e.y - r.y < CLEAR && this.within(r, e.x, e.z, e.def.radius * 0.5)) this.sear(e, r);
    }
  }

  /** Den hat es im Wasser erwischt: Schilde zerspringen; was überlebt, taumelt. Erschlagene zählen als Eigentor. */
  private sear(e: Enemy, r: Rod): void {
    const g = this.g;
    const cy = e.y + e.def.h * 0.5;
    if (e.ward > 0) {
      e.ward = 0;
      e.wardFlash = 1;
      g.parts.burst(e.x, cy, e.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
    }
    g.arcs.push({ pts: [r.x, r.y + 0.1, r.z, e.x, cy, e.z], t: 0, life: 0.3, col: BLITZ_COL });
    g.parts.burst(e.x, cy, e.z, 12, BLITZ_COL, 3.4, 0.45, 0.045, 1.5);
    e.hp -= HIT;
    e.flash = 1;
    if (e.hp > 0) {
      g.brood.stun(e, DAZE);
      return;
    }
    g.brood.ownGoal(e);
    this.kills++;
  }

  /** Ein Blitz reißt Himmel und Platz für einen Augenblick aus dem Dunkel. */
  theme(t: Theme): Theme {
    const k = this.flash;
    if (k < 0.01) return t;
    const add = (c: RGB, by: RGB, q: number): RGB => [c[0] + by[0] * q, c[1] + by[1] * q, c[2] + by[2] * q];
    return {
      ...t,
      fog: add(t.fog, BLITZ_COL, 0.1 * k),
      ambient: add(t.ambient, BLITZ_COL, 0.2 * k),
      moonCol: add(t.moonCol, BLITZ_COL, 0.75 * k),
      sky: { ...t.sky, blitz: [Math.min(1, k * 1.1), this.nr] },
    };
  }

  lights(r: Renderer, time: number): void {
    for (const q of this.rods) {
      if (q.t < 0) continue;
      const k = q.t < q.at ? (0.15 + 0.85 * (q.t / q.at) ** 1.5) * (0.75 + 0.25 * Math.sin(time * 37 + q.seed)) : 2.4 * (1 - (q.t - q.at) / LIVE);
      r.lights.add(q.x, q.top - 0.4, q.z, 7, BLITZ_COL[0] * k, BLITZ_COL[1] * k, BLITZ_COL[2] * k);
      r.lights.add(q.x, q.y + 0.5, q.z, q.rx + 2, BLITZ_COL[0] * k * 0.8, BLITZ_COL[1] * k * 0.8, BLITZ_COL[2] * k * 0.8);
    }
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    for (const q of this.rods) if (q.t >= 0) this.drawRod(r, cam, time, rx, rz, q);
    this.drawRain(r, cam, time);
  }

  private drawRod(r: Renderer, cam: Camera, time: number, rx: number, rz: number, q: Rod): void {
    const load = q.t < q.at;
    const k = load ? q.t / q.at : 1 - (q.t - q.at) / LIVE;
    const [cr, cg, cb] = BLITZ_COL;
    const y = q.y + 0.03;
    // sechzehnmal je Sekunde springt alles um
    const beat = Math.floor(time * 16) + q.seed;
    const size = (x: number, z: number): number => clamp(Math.hypot(x - cam.x, z - cam.z) / 4, 0.35, 2.4);
    // der Rand der Lache: bis hierher läuft der Strom
    const N = 36,
      a = (load ? 0.22 + 0.6 * k : 0.9 * k) * (0.8 + 0.2 * Math.sin(time * 22 + q.seed));
    for (let i = 0; i < N; i++) {
      const u = (i / N) * 6.283,
        v = ((i + 1) / N) * 6.283;
      const ax = q.x + Math.cos(u) * q.rx,
        az = q.z + Math.sin(u) * q.rz,
        bx = q.x + Math.cos(v) * q.rx,
        bz = q.z + Math.sin(v) * q.rz;
      const w = 0.03 * size(ax, az);
      r.add.beam(ax, y, az, bx, y, bz, cam.x, cam.y, cam.z, w, cr, cg, cb, a * 0.7);
      r.add.beam(ax, y, az, bx, y, bz, cam.x, cam.y, cam.z, w * 0.3, 0.8, 0.9, 1, a);
    }
    r.add.floorDisc(q.x, y - 0.01, q.z, q.rz, cr, cg, cb, (load ? 0.05 + 0.2 * k * k : 0.5 * k) * (0.8 + 0.2 * Math.sin(time * 31)));
    // über das Wasser kriechen Entladungen vom Pfahl zum Rand
    const n = load ? 2 + Math.floor(6 * k) : 11;
    for (let i = 0; i < n; i++) {
      const w = hash(beat, i + 1) * 6.283,
        far = load ? 0.4 + 0.6 * k * hash(beat, i + 20) : 0.6 + 0.4 * hash(beat, i + 20);
      const P: Node[] = [];
      for (let j = 0; j <= 3; j++) {
        const u = w + (hash(beat + j, i + 40) - 0.5) * 0.7,
          d = 0.12 + (far - 0.12) * (j / 3);
        const x = q.x + Math.cos(u) * q.rx * d,
          z = q.z + Math.sin(u) * q.rz * d;
        P.push([x, y + 0.02 + 0.05 * hash(beat + j, i + 60), z, 1.3 * size(x, z)]);
      }
      drawBolt(r, cam, P, BLITZ_COL, load ? 0.35 + 0.5 * k : k, beat * 3.1 + i, 0.06, 0.4);
    }
    // oben glüht das Rad, und an seinen Speichen züngelt es
    const glow = load ? 0.18 + 0.6 * k : 1.3 * k;
    r.add.disc(rx, rz, q.x, q.top - 0.7, q.z, (0.7 + 0.8 * k) * (0.9 + 0.1 * Math.sin(time * 41)), cr, cg, cb, glow * 0.5);
    for (let i = 0; i < (load ? 1 + Math.floor(4 * k) : 5); i++) {
      const w = hash(beat, i + 80) * 6.283,
        l = 0.5 + 0.7 * hash(beat, i + 90);
      const c = Math.cos(w),
        s = Math.sin(w) * 0.6;
      const sz = 1.5 * size(q.x, q.z);
      drawBolt(r, cam, [[q.x + rx * c * 0.4, q.top - 0.75 + s * 0.4, q.z + rz * c * 0.4, sz], [q.x + rx * c * (0.5 + l), q.top - 0.75 + s * (0.5 + l), q.z + rz * c * (0.5 + l), sz * 0.5]], BLITZ_COL, Math.min(1, glow), beat + i * 7, 0.1, 0.5);
    }
    // der Strahl selbst: steht einen Augenblick, flackert und ist fort
    const since = q.t - q.at;
    if (since >= 0 && since < 0.3) {
      const flick = since < 0.1 ? 1 : since < 0.15 ? 0.25 : 0.85 * (1 - (since - 0.15) / 0.15);
      const which = since < 0.12 ? 0 : 1;
      const P: Node[] = [];
      for (let j = 0; j <= 9; j++) {
        const u = j / 9,
          off = (1 - u) * (j ? 1 : 1.4);
        P.push([q.x + (hash(q.seed + which, j) - 0.5) * 3.4 * off, q.top - 0.5 + (1 - u) * 17, q.z + (hash(q.seed + which, j + 30) - 0.5) * 3.4 * off, 9 - 3 * u]);
      }
      drawBolt(r, cam, P, BLITZ_COL, flick, q.seed + which * 9, 0.09, 1);
      drawBolt(r, cam, [P[9], [q.x, y + 0.1, q.z, 5]], BLITZ_COL, flick, q.seed + 50, 0.07, 0.6);
    }
  }

  /** Regen: Striche in einem Kasten um die Kamera, die an der Welt hängen – unter einem Dach fällt keiner –, und Spritzer, wo er aufkommt */
  private drawRain(r: Renderer, cam: Camera, time: number): void {
    const A = this.g.arena;
    const k = 1 + 1.4 * this.flash;
    const box = BOX * 2;
    const wrap = (v: number, m: number): number => ((v % m) + m) % m;
    const sx = 0.16,
      sz = 0.09;
    for (let i = 0; i < DROPS; i++) {
      const s = hash(i, 3);
      const y = cam.y - HIGH * 0.3 + wrap(hash(i, 2) * HIGH * 7 - time * FALL * (0.85 + 0.3 * s) - cam.y, HIGH);
      const x = cam.x - BOX + wrap(hash(i, 0) * box - y * sx - cam.x, box),
        z = cam.z - BOX + wrap(hash(i, 1) * box - y * sz - cam.z, box);
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h) continue;
      const ci = cz * A.w + cx;
      if (!A.sky[ci] || y < A.floor[ci]) continue;
      const d = Math.hypot(x - cam.x, z - cam.z);
      const a = (0.13 + 0.12 * s) * k * clamp((BOX - d) / 3, 0, 1) * clamp((d - 0.7) / 1.6, 0, 1);
      if (a < 0.01) continue;
      const l = 0.42 + 0.3 * s;
      r.add.beam(x, y, z, x - sx * l, y + l, z - sz * l, cam.x, cam.y, cam.z, 0.0045 + 0.0011 * d, RAIN[0], RAIN[1], RAIN[2], a);
    }
    const water = A.def.wet;
    for (let i = 0; i < SPLASH; i++) {
      // jeder Spritzer lebt eine Drittelsekunde, dann kommt er anderswo wieder
      const u = time * 3 + hash(i, 7),
        n = Math.floor(u),
        t = u - n;
      const x = cam.x - BOX + wrap(hash(i, n % 997) * box - cam.x, box),
        z = cam.z - BOX + wrap(hash(i + 0.5, n % 991) * box - cam.z, box);
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h) continue;
      const ci = cz * A.w + cx;
      if (!A.sky[ci] || A.solid[ci] || A.stair[ci]) continue;
      const d = Math.hypot(x - cam.x, z - cam.z);
      const a = (1 - t) * 0.5 * k * clamp((BOX - d) / 3, 0, 1);
      const y = A.floor[ci] + 0.015;
      if (water?.(x, z)) r.add.ring(x, y, z, 0.05 + 0.15 * t, RAIN[0], RAIN[1], RAIN[2], a * clamp(d / 3, 0.25, 0.8));
      else r.add.beam(x, y, z, x, y + 0.05 + 0.07 * Math.sin(t * 3.1), z, cam.x, cam.y, cam.z, 0.012, RAIN[0], RAIN[1], RAIN[2], a * 0.7);
    }
  }
}
