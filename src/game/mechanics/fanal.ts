// Das Totenlicht (Walstatt): Der Strahl des Leuchtturms kreist über den Strand. Was er unter freiem Himmel trifft, überzieht er mit Salz – die Brut
// erstarrt, dem Spieler werden die Beine schwer. Hinter Rümpfen, Rippen und Mauern ist man sicher, unter einem Dach auch; ein Schub trägt hindurch.
//
// Von Zeit zu Zeit (oder auf Geheiß des Salzfürsten) heult das Nebelhorn: dann bleibt die Lampe stehen und SUCHT. Sie dreht sich dem Spieler nach,
// langsamer, als er dicht am Turm läuft, und schneller, als er draußen am Rand davonkäme – da hilft nur Deckung. Das Radar zeigt die nächste.
//
// Zwischen den Wellen glimmt die Lampe nur und tut niemandem etwas. Wohin ihr Licht nie kommt, steht in fanalkarte.ts – Shader, Spiel und Bot
// fragen dieselbe Karte. Von außen lesen das HUD (Warnung, Radar), bot.ts, app/ambience.ts und dev/ (Test-Einstieg ?totenlicht).
import type { Enemy } from '../entities';
import type { FanalDef } from '../arena-def';
import type { Game } from '../game';
import type { Camera, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, damp, rand } from '../../core/util';
import { halt, horn, pass, salt } from '../../klang/totenlicht';
import { EYE, S_DYING, S_SPAWN, WHITE } from '../common';
import { FANAL_TOP, lee, seen } from '../fanalkarte';

/** Salz: davon wird die Brut fahl, und so stiebt es */
export const SALT: RGB = [0.92, 1, 0.8];
/** So lange ist die Brut erstarrt – und so lange schleppt sich der Spieler */
const CRUST = 2.1,
  LEADEN = 1.1;
/** Schaden, wenn der Strahl im Vorbeigehen trifft, und je Schlag, solange er einen festhält; so lange ist danach Ruhe */
const BITE = 5,
  BITE_HELD = 4,
  GRACE = 2.6,
  GRACE_HELD = 0.6;
/** Die Jagd: die erste nach so vielen Sekunden, dann in diesem Abstand; Vorwarnung, Dauer, Schonfrist danach */
const HUNT_FIRST = 58,
  HUNT_EVERY = 46,
  HUNT_WARN = 4,
  HUNT_WARN_LORD = 3,
  HUNT_TIME = 6.5,
  HUNT_COOL = 11;
/** So schnell dreht sich die Lampe dem Spieler höchstens nach (Bogenmaß je Sekunde) */
const TURN = 0.42;
const TAU = Math.PI * 2;

/** Winkel zwischen -π und π */
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class Fanal {
  /** wohin der Strahl gerade zeigt */
  ang = 0;
  /** 0 = er kreist, 1 = das Horn heult, die Lampe bleibt stehen, 2 = sie sucht */
  phase = 0;
  private t = 0;
  private warnSecs = HUNT_WARN;
  private holdSecs = HUNT_TIME;
  private next = HUNT_FIRST;
  cool = 0;
  /** 0..1: so hell brennt sie (weich nachgeführt) – zwischen den Wellen glimmt sie nur */
  power = 0;
  private spin = 0;
  private grace = 0;
  private near = 9;
  /** 0..1: das Licht liegt auf dem Spieler (fürs Bild) */
  glare = 0;
  /** Zellen, in die nie Licht fällt; und die nächste davon, solange die Jagd droht oder läuft und man im Licht stünde (Radar) */
  safe: Uint8Array | null = null;
  shelter: { x: number; z: number } | null = null;
  private shelterT = 0;
  private hazeSent = false;
  /** Für die Auswertung: Jagden, Treffer am Spieler, wie oft Brut erstarrte */
  hunts = 0;
  bites = 0;
  crusts = 0;

  constructor(private readonly g: Game) {}

  init(): void {
    const A = this.g.arena;
    const f = A.def.fanal;
    if (!f || !A.fanal) return;
    this.safe = lee(A, A.fanal, EYE);
    // die Runde beginnt so, dass man ihn einmal kommen sieht, bevor er einen erreicht
    this.ang = Math.atan2(A.def.start.z - f.z, A.def.start.x - f.x) - 2.2;
  }

  private get def(): FanalDef {
    return this.g.arena.def.fanal!;
  }

  /** Beißt das Licht gerade? (nicht zwischen den Wellen) */
  get live(): boolean {
    return this.power > 0.55 && !this.g.director.resting && !this.g.rules.won;
  }

  /** Sekunden, bis die Jagd beginnt (0 = keine Warnung läuft) */
  get dueIn(): number {
    return this.phase === 1 ? this.warnSecs - this.t : 0;
  }

  /** Sucht die Lampe gerade? Dann die Sekunden, die sie noch sucht (sonst 0). */
  get left(): number {
    return this.phase === 2 ? Math.max(0.01, this.holdSecs - this.t) : 0;
  }

  /** So weit (Bogenmaß) ist die Mitte des Strahls von der Richtung zu diesem Punkt entfernt */
  off(x: number, z: number): number {
    const f = this.def;
    return wrap(Math.atan2(z - f.z, x - f.x) - this.ang);
  }

  /** In so vielen Sekunden streicht der Strahl über diesen Punkt (weit weg oder schon vorbei: Infinity) */
  comesIn(x: number, z: number): number {
    const o = this.off(x, z) - this.def.half;
    return this.spin > 0.05 && o > 0 ? o / this.spin : Infinity;
  }

  /** Sieht man von hier aus die Lampe? Dann ist die Stelle im Licht, sobald der Strahl herüberkommt. */
  bare(x: number, z: number, y = this.g.arena.groundAt(x, z)): boolean {
    const f = this.def;
    return Math.hypot(x - f.x, z - f.z) < f.reach && seen(this.g.arena.fanal!, x, y + EYE, z);
  }

  /** Liegt der Strahl jetzt auf diesem Punkt? */
  lit(x: number, z: number, y?: number): boolean {
    const f = this.def;
    const d = Math.hypot(x - f.x, z - f.z);
    // (am Rand ist er schon blass: dort trifft er noch nicht)
    return Math.abs(this.off(x, z)) * d < d * Math.sin(f.half) * 0.86 + 0.2 && this.bare(x, z, y);
  }

  /** Das Horn heult: nach `warn` Sekunden sucht die Lampe `secs` Sekunden lang den Spieler. */
  start(warn: number, secs: number): void {
    const g = this.g;
    if (this.phase !== 0) return;
    this.phase = 1;
    this.t = 0;
    this.warnSecs = warn;
    this.holdSecs = secs;
    this.hunts++;
    g.sfx.play(horn(1));
  }

  /** Der Salzfürst hetzt das Licht auf den Spieler. */
  lordCall(secs: number): void {
    this.start(HUNT_WARN_LORD, secs);
  }

  /** Der Fürst ist gefallen, die Welle geschafft: die Lampe nimmt ihre Runde wieder auf. */
  end(): void {
    if (this.phase === 0) return;
    this.phase = 0;
    this.cool = HUNT_COOL;
    this.next = this.g.time + HUNT_EVERY + rand(0, 10);
  }

  update(dt: number): void {
    const g = this.g;
    const f = this.def;
    // eine träge Brise vom Meer: Fahnen, Seile und Nebel richten sich danach
    g.gust = clamp(0.3 + 0.14 * Math.sin(g.time * 0.27) + 0.1 * Math.sin(g.time * 0.71 + 1.3), 0.08, 0.6);
    g.windA = 1.35 + 0.3 * Math.sin(g.time * 0.07);
    this.power = damp(this.power, g.rules.won ? 0.12 : g.director.resting ? 0.3 : 1, 1.3, dt);
    this.grace = Math.max(0, this.grace - dt);
    this.cool = Math.max(0, this.cool - dt);
    const want = this.phase === 0 ? TAU / f.period : 0;
    if (this.phase === 2) {
      const o = this.off(g.x + g.pvx * 0.15, g.z + g.pvz * 0.15);
      this.spin = damp(this.spin, clamp(o * 2.4, -TURN, TURN), 6, dt);
    } else this.spin = damp(this.spin, want, this.phase === 1 ? 2.4 : 1.2, dt);
    this.ang = wrap(this.ang + this.spin * dt);
    if (!g.dead) this.hunt(dt);
    if (this.live) {
      this.crust();
      if (!g.dead) this.bite();
    }
    const on = !g.dead && this.power > 0.4 && this.lit(g.x, g.z, g.y);
    this.glare = damp(this.glare, on ? this.power : 0, on ? 16 : 5, dt);
    if (this.glare > 0.1 && Math.random() < dt * 40) {
      // Salz und Gischt funkeln darin
      const a = Math.random() * TAU,
        q = 0.6 + Math.random() * 2.2;
      g.parts.spawn(g.x + Math.cos(a) * q, g.y + EYE + rand(-0.4, 0.5), g.z + Math.sin(a) * q, rand(-0.2, 0.2), rand(-0.1, 0.3), rand(-0.2, 0.2), 0.5, 0.02, Math.random() < 0.4 ? WHITE : SALT, -0.1, 1);
    }
    // er streicht vorüber: man hört ihn, auch in Deckung
    const by = Math.abs(this.off(g.x, g.z));
    if (by < 0.2 && this.near >= 0.2 && this.live && !on) g.sfx.play(pass(0.8));
    this.near = by;
    this.seek(dt);
  }

  /** Wann die Jagd beginnt und endet */
  private hunt(dt: number): void {
    const g = this.g;
    if (this.phase === 0) {
      // solange ein Fürst wütet oder sich ankündigt, ruft nur er sie
      if (g.director.hush || g.choice || g.director.resting) this.next = Math.max(this.next, g.time + 14);
      else if (g.wave >= 3 && g.time >= this.next) this.start(HUNT_WARN, HUNT_TIME + Math.min(3, g.wave * 0.25));
      return;
    }
    this.t += dt;
    if (this.phase === 1 && this.t >= this.warnSecs) {
      this.phase = 2;
      this.t = 0;
      this.grace = Math.max(this.grace, 0.3);
      g.shake = Math.min(2.5, g.shake + 0.5);
      g.sfx.play(halt);
    } else if (this.phase === 2 && this.t >= this.holdSecs) this.end();
  }

  /** Die Brut im Strahl erstarrt zu Salz (der Fürst nicht: er ist es schon) */
  private crust(): void {
    const g = this.g;
    for (const e of g.enemies) {
      if (e.state === S_DYING || e.state === S_SPAWN || e.type === 'lord' || !this.lit(e.x, e.z, e.y + e.def.fly)) continue;
      if (e.chill < CRUST - 0.6) {
        this.crusts++;
        this.puff(e);
        const d = Math.hypot(e.x - g.x, e.z - g.z);
        if (d < 14) g.sfx.play(salt(0.5 * (1 - d / 14)));
      }
      e.chill = Math.max(e.chill, CRUST);
    }
  }

  private puff(e: Enemy): void {
    const d = e.def;
    this.g.parts.burst(e.x, e.y + d.fly + d.h * 0.55, e.z, d.minor ? 5 : 11, SALT, 1.7, 0.6, 0.05, 1.2);
  }

  private bite(): void {
    const g = this.g;
    if (this.grace > 0 || !this.lit(g.x, g.z, g.y)) return;
    if (g.dash.t > 0) {
      // im Schub ist man hindurch, bevor es greift
      this.grace = 0.6;
      return;
    }
    if (g.iframes > 0) return;
    const f = this.def;
    const held = this.phase === 2;
    this.grace = held ? GRACE_HELD : GRACE;
    this.bites++;
    if (g.snow.numb <= 0) g.notes.shout('SALZ IN DEN KNOCHEN', SALT, 1.1, true);
    // (wer gejagt wird, muss laufen können: dann beißt es nur)
    if (!held) g.snow.numb = LEADEN;
    g.hurt(held ? BITE_HELD : BITE, f.x, f.z, 'licht');
    g.sfx.play(salt(1));
    g.parts.burst(g.x + Math.cos(g.yaw) * 0.6, g.y + EYE - 0.1, g.z + Math.sin(g.yaw) * 0.6, 14, SALT, 2.2, 0.6, 0.04, 1.2);
  }

  /** Droht die Jagd und stünde man im Licht, sucht das Radar die nächste Deckung */
  private seek(dt: number): void {
    const g = this.g;
    if (g.dead || this.phase === 0 || !this.safe || !this.bare(g.x, g.z, g.y)) {
      this.shelter = null;
      this.shelterT = 0;
      return;
    }
    this.shelterT -= dt;
    if (this.shelterT > 0) return;
    this.shelterT = 0.3;
    this.shelter = g.arena.nearestRoof(g.x, g.z, this.safe);
  }

  /** Zieht die Jagd auf, sinkt der Himmel ins Dunkel: umso heller steht der Strahl darin */
  theme(t: Theme): Theme {
    if (!this.g.arena.fanal || this.phase === 0) return t;
    const k = this.phase === 1 ? Math.min(1, this.t / 1.5) : 1;
    const dim = (c: RGB, by: number): RGB => [c[0] * (1 - by * k), c[1] * (1 - by * k), c[2] * (1 - by * k)];
    return { ...t, ambient: dim(t.ambient, 0.28), moonCol: dim(t.moonCol, 0.45) };
  }

  /** Der Strahl selbst: er beleuchtet Welt und Figuren im Shader; dazu Schein an der Lampe und auf den Händen des Spielers */
  lights(r: Renderer, cam: Camera, time: number): void {
    const f = this.def;
    const L = r.lights;
    const dk = 1 - 0.35 * this.g.dark;
    // die Flamme atmet; in der Jagd flackert sie vor Gier
    const k = this.power * dk * (this.phase === 1 ? 0.55 + 0.45 * Math.abs(Math.sin(time * 7)) : this.phase === 2 ? 1.15 : 0.96 + 0.04 * Math.sin(time * 5.3));
    L.fanalPos.set([f.x, f.y, f.z, f.reach]);
    L.fanalDir.set([Math.cos(this.ang), Math.sin(this.ang), Math.sin(f.half), 1.55 * k]);
    L.fanalCol.set([f.col[0], f.col[1], f.col[2], FANAL_TOP]);
    if (this.glare > 0.03) L.add(cam.x, cam.y + 0.25, cam.z, 3.4, f.col[0] * 0.65 * this.glare, f.col[1] * 0.65 * this.glare, f.col[2] * 0.65 * this.glare);
    const d = Math.hypot(f.x - cam.x, f.z - cam.z);
    if (d < 60) L.add(f.x, f.y - 0.4, f.z, 9, f.col[0] * 0.9 * k, f.col[1] * 0.9 * k, f.col[2] * 0.9 * k);
  }

  /** Lampe und Lichtbahn in der Luft */
  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const f = this.def;
    const A = this.g.arena;
    if (!this.hazeSent && f.haze) {
      const data = new Uint8Array(A.w * A.h * 4);
      for (let z = 0; z < A.h; z++) for (let x = 0; x < A.w; x++) {
        const [dens, high] = f.haze(x + 0.5, z + 0.5);
        const i = (z * A.w + x) * 4;
        data[i] = Math.round(clamp(dens, 0, 1) * 255);
        data[i + 2] = Math.round(clamp(high, 0, 1) * 255);
        data[i + 3] = 255;
      }
      r.setMist(data, A.w, A.h);
      this.hazeSent = true;
    }
    const k = this.power * (1 - 0.3 * this.g.dark) * (this.phase === 1 ? 0.6 + 0.4 * Math.abs(Math.sin(time * 7)) : 1);
    const [cr, cg, cb] = f.col;
    // zeigt er auf einen, blendet die Lampe
    const face = Math.max(0, Math.cos(wrap(Math.atan2(cam.z - f.z, cam.x - f.x) - this.ang)));
    const dazzle = face ** 40;
    const seenK = seen(A.fanal!, cam.x, cam.y, cam.z) ? 1 : 0.35;
    r.add.disc(rx, rz, f.x, f.y, f.z, 1.9 + 3.2 * dazzle * seenK, cr, cg, cb, (0.34 + 0.4 * dazzle) * k);
    r.add.disc(rx, rz, f.x, f.y, f.z, 0.8 + 0.8 * dazzle * seenK, 1, 1, 1, (0.6 + 0.4 * dazzle) * k);
    // der Fächer: mehrere Bahnen übereinander, von der Lampe hinab auf den Strand – je weiter draußen, desto dünner
    const N = 12;
    const ux = Math.cos(this.ang),
      uz = Math.sin(this.ang);
    // (viele dünne Lagen: einzeln sähe man ihre Kanten)
    for (let l = 0; l < 6; l++) {
      const y1 = -0.5 + (f.y + 1.4) * (l / 5),
        wide = 1.7 + 0.5 * Math.sin(l * 2.4);
      for (let i = 0; i < N; i++) {
        const t0 = i / N,
          t1 = (i + 1) / N;
        const d0 = 0.9 + (f.reach * 0.8 - 0.9) * t0,
          d1 = 0.9 + (f.reach * 0.8 - 0.9) * t1;
        r.add.beam(f.x + ux * d0, f.y + (y1 - f.y) * t0, f.z + uz * d0, f.x + ux * d1, f.y + (y1 - f.y) * t1, f.z + uz * d1, cam.x, cam.y, cam.z, 0.25 + d0 * Math.sin(f.half) * wide, cr, cg, cb, 0.062 * (1 - t0) ** 1.5 * k, 0.25 + d1 * Math.sin(f.half) * wide);
      }
    }
  }
}
