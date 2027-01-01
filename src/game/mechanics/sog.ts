// Der Sog: das Schwarze Loch im Norden atmet ein (ArenaDef.pull). Erst flammt seine Scheibe auf und ein Grollen steigt, dann zerrt es ein paar
// Sekunden lang an allem, was im Freien steht – am Spieler wie an der Brut, und wer dabei über den Rand gerät, den holt die Leere (leere.ts).
// Schutz bietet, was zwischen einem und ihm steht: eine Mauer im Norden oder ein Dach. Wer die Brut an den Nordrand lockt, lässt ziehen.
// Der Sonnenfresser ruft ihn statt des Fluchrings.
//
// Dazu treibt ständig Sternenstaub nach Norden; im Sog werden Striche daraus. Von außen lesen das HUD (Warnung), bot.ts, der gemalte Himmel
// (theme → Sky.blitz) und dev/ (Test-Einstieg ?sog, Auswertung).
import type { Game } from '../game';
import type { Camera, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, damp, rand } from '../../core/util';
import { PLAYER_R, S_DYING, S_SPAWN } from '../common';
import { sogRuf, sogZug } from '../../klang/sonnengrab';

/** Weißgold: die Farbe der Scheibe um das Loch */
export const SOG_COL: RGB = [1, 0.8, 0.42];
/** Der erste nach so vielen Sekunden einer Welle, dann in diesem Abstand; so lange kündigt er sich an (beim Fürsten kürzer) und hält er an */
const FIRST = 18,
  EVERY = [25, 34],
  WARN = 3.2,
  WARN_LORD = 2,
  LAST = 5,
  LAST_LORD = 6,
  LORD_COOL = 14;
/** So stark zieht er (Schritte je Sekunde): am Spieler, an der Brut – und an dem, was fliegt */
const DRAG = 2.7,
  DRAG_FOE = 2.1,
  DRAG_FLY = 1.3;
/** So nah hinter einer Mauer steht man geschützt */
const LEE = 2.8;
/** Sternenstaub in einem Kasten dieser halben Breite und Höhe um die Kamera */
const MOTES = 190,
  BOX = 13,
  HIGH = 9;
const DUST: RGB[] = [[1, 0.8, 0.45], [0.62, 0.42, 1], [0.35, 0.85, 1], [1, 0.45, 0.85], [0.9, 0.92, 1]];

const hash = (a: number, b: number): number => {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

export class Sog {
  on = false;
  /** Sekunden bis zum Sog (0 = keiner angekündigt), und so lange zieht er noch */
  dueIn = 0;
  left = 0;
  private long = LAST;
  private warn = WARN;
  private next = FIRST;
  cool = 0;
  /** Stärke 0..1: schwillt an und ab */
  k = 0;
  /** So weit ist der Staub schon getrieben (damit er im Sog schneller wird, ohne zu springen) */
  private drift = 0;
  /** Für die Auswertung */
  count = 0;

  constructor(private readonly g: Game) {}

  /** In einem Level zieht es nur an der Station, die es will: Stations ruft das an jedem neuen Ort. */
  init(): void {
    this.on = (this.g.stations?.now ?? this.g.arena.def).pull === true;
    this.dueIn = this.left = this.k = this.cool = 0;
    this.next = FIRST;
  }

  start(warn = WARN, long = LAST): void {
    if (this.dueIn > 0 || this.left > 0) return;
    this.warn = this.dueIn = warn;
    this.long = long;
    this.g.sfx.play(sogRuf(warn));
    this.g.learn('sog');
  }

  /** Der Sonnenfresser ruft ihn herbei: weniger Vorwarnung, und er hält länger an. */
  lordCall(): void {
    this.start(WARN_LORD, LAST_LORD);
    this.cool = LORD_COOL;
    this.next = Math.max(this.next, LORD_COOL);
  }

  /** Die Welle ist geschafft: er lässt los. */
  end(): void {
    this.dueIn = this.left = 0;
    this.next = FIRST;
  }

  /** Wie sehr es an diesem Punkt zieht (0..1): unter einem Dach und dicht hinter einer Mauer gar nicht */
  grip(x: number, z: number): number {
    const A = this.g.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.ceil[cz * A.w + cx] > 0) return 0;
    const d = A.ray(x, z, 0, -1, LEE, A.shot);
    return d >= LEE - 1e-3 ? 1 : clamp((d - LEE + 1.1) / 1.1, 0, 1);
  }

  update(dt: number): void {
    const { g } = this;
    this.cool = Math.max(0, this.cool - dt);
    if (this.dueIn > 0) {
      this.dueIn -= dt;
      if (this.dueIn <= 0) {
        this.dueIn = 0;
        this.left = this.long;
        this.count++;
        g.shake = Math.min(2.5, g.shake + 1);
        g.sfx.play(sogZug(this.long));
      }
    } else if (this.left > 0) this.left = Math.max(0, this.left - dt);
    else if (!g.dead && !g.rules.won && g.wave >= 1 && !g.director.resting) {
      this.next -= dt;
      if (this.next <= 0) {
        this.start();
        this.next = rand(EVERY[0], EVERY[1]);
      }
    }
    this.k = damp(this.k, this.left > 0.4 ? 1 : 0, this.left > 0.4 ? 4 : 5, dt);
    if (this.k < 0.01) this.k = 0;
    this.drift += dt * (0.7 + 2.2 * this.rise + 15 * this.k);
    if (this.k > 0) this.haul(dt);
  }

  /** 0..1: so weit ist die Ankündigung */
  get rise(): number {
    return this.dueIn > 0 ? 1 - this.dueIn / this.warn : 0;
  }

  /** Alles, was draußen steht, rutscht nach Norden. */
  private haul(dt: number): void {
    const { g, k } = this;
    const A = g.arena;
    if (!g.dead && !g.wurf.flight && g.dash.t <= 0 && g.leere.hold <= 0) {
      const q = this.grip(g.x, g.z) * k;
      if (q > 0) A.moveStep(g, 0, -DRAG * q * dt, PLAYER_R);
      g.shake = Math.max(g.shake, 0.22 * q);
    }
    for (const e of g.enemies) {
      if (e.state === S_DYING || e.state === S_SPAWN || e.type === 'lord' || e.type === 'wraith' || e.wurf || e.posed) continue;
      const q = this.grip(e.x, e.z) * k * dt;
      if (q <= 0) continue;
      const r = e.def.radius * 0.8;
      if (e.type === 'bat') A.moveAir(e, 0, -DRAG_FLY * q, r, e.y + e.def.fly, e.y + e.def.fly + e.def.h);
      else if (e.def.fly > 0) A.move(e, 0, -DRAG_FLY * q, r);
      // (wer schwer ist, den rückt er kaum)
      else A.moveStep(e, 0, -DRAG_FOE * (0.45 + 0.55 * Math.min(1, e.def.knock)) * q, r);
    }
    // Flüche und Galle fliegen im Bogen
    for (const s of g.shots.list) if (this.grip(s.x, s.z) > 0) s.vz -= 3.4 * k * dt;
    // Staub und Splitter heben sich vom Boden
    if (Math.random() < dt * 60 * k) {
      const x = g.x + rand(-9, 9),
        z = g.z + rand(-9, 9);
      if (A.openSky(x, z) && this.grip(x, z) > 0.5) g.parts.spawn(x, A.groundAt(x, z) + 0.05, z, rand(-0.4, 0.4), rand(0.8, 2.4), -rand(5, 11), rand(0.5, 1.1), 0.03, DUST[Math.floor(Math.random() * 5)], -1.2, 0.8);
    }
  }

  /** Die Scheibe flammt auf: goldenes Licht fällt über die Inseln. */
  theme(t: Theme): Theme {
    const k = Math.max(0.55 * this.rise ** 2, this.k);
    if (!this.on || k < 0.01) return t;
    const add = (c: RGB, q: number): RGB => [c[0] + SOG_COL[0] * q, c[1] + SOG_COL[1] * q, c[2] + SOG_COL[2] * q];
    return { ...t, ambient: add(t.ambient, 0.05 * k), moonCol: add(t.moonCol, 0.4 * k), sky: { ...t.sky, blitz: [k, this.count] } };
  }

  draw(r: Renderer, cam: Camera): void {
    const A = this.g.arena;
    const box = BOX * 2;
    const wrap = (v: number, m: number): number => ((v % m) + m) % m;
    const fast = this.k;
    for (let i = 0; i < MOTES; i++) {
      const s = hash(i, 3);
      const way = this.drift * (0.6 + 0.8 * s);
      const x = cam.x - BOX + wrap(hash(i, 0) * box - cam.x, box);
      const z = cam.z - BOX + wrap(hash(i, 1) * box * 7 - way - cam.z, box);
      // (sie steigen dabei: das Loch steht hoch am Himmel)
      const y = cam.y - HIGH * 0.45 + wrap(hash(i, 2) * HIGH * 5 + way * 0.16 - cam.y, HIGH);
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx >= 0 && cz >= 0 && cx < A.w && cz < A.h) {
        const c = cz * A.w + cx;
        if (A.ceil[c] > 0 || (A.solid[c] && y < A.base[c] + 9)) continue;
      }
      const d = Math.hypot(x - cam.x, z - cam.z);
      const a = (0.3 + 0.5 * hash(i, 5)) * clamp((BOX - d) / 4, 0, 1) * clamp((d - 0.8) / 1.5, 0, 1) * (1 + 0.6 * fast);
      if (a < 0.02) continue;
      const c = DUST[Math.floor(hash(i, 6) * DUST.length)];
      const l = 0.035 + 0.02 * this.rise + 1.5 * fast * (0.5 + 0.5 * s);
      r.add.beam(x, y, z, x, y + l * 0.16, z - l, cam.x, cam.y, cam.z, 0.006 + 0.0022 * d, c[0], c[1], c[2], a);
    }
  }
}
