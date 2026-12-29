// Glutechsen: kleine Tiere, die in der Glutkrypta am Ufer sitzen und sich wärmen. Kommt ihnen jemand zu nahe oder
// zerplatzt neben ihnen etwas, huschen sie zur Glut, tauchen unter – und kriechen nach einer Weile anderswo wieder heraus.
//
// Die Arena nennt dafür `newts`: Stellen, die höchstens anderthalb Schritte von der Glut entfernt liegen. Nichts davon
// beeinflusst den Kampf. Scene ruft update() und draw().
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { lerp, rand } from '../../core/util';
import { WHITE } from '../common';

const tmpL: [number, number, number] = [1, 1, 1];

/** So nah lassen sie den Spieler heran (stürmt er, fliehen sie früher) – und so nah ein Monster */
const SCARE = 3,
  SCARE_RUN = 4.6,
  SCARE_FOE = 1.5,
  SCARE_BLAST = 6;
/** Schritte je Sekunde: auf der Flucht und beim Herauskriechen */
const DASH = 4.6,
  CRAWL = 1.1;
const FAR = 26;
const SPARK: RGB[] = [
  [1, 0.72, 0.25],
  [1, 0.42, 0.1],
];

/** sitzt am Ufer, flieht, ist untergetaucht, kriecht heraus */
type State = 'sit' | 'dash' | 'under' | 'crawl';

interface Newt {
  spot: number;
  state: State;
  t: number;
  dur: number;
  x: number;
  z: number;
  left: boolean;
  /** sitzend: reckt den Kopf, und wie lange noch */
  up: boolean;
  hold: number;
}

export class Newts {
  private newts: Newt[] = [];
  /** je Stelle: der nächste Punkt in der Glut */
  private dive: [number, number][] = [];

  constructor(private readonly g: Game) {}

  init(): void {
    const S = this.g.arena.def.newts ?? [];
    this.dive = S.map(([x, z]) => this.lavaNear(x, z));
    // auf jeder zweiten Stelle sitzt eine: so findet jede, die flieht, eine freie
    for (let i = 0; i < S.length; i += 2) {
      this.newts.push({ spot: i, state: 'sit', t: 0, dur: 0, x: S[i][0], z: S[i][1], left: i % 4 === 0, up: false, hold: 1 + (i % 5) });
    }
  }

  private lavaNear(x: number, z: number): [number, number] {
    for (let r = 0.4; r < 2.2; r += 0.2) {
      for (let k = 0; k < 12; k++) {
        const X = x + Math.cos(k * 0.5236) * r,
          Z = z + Math.sin(k * 0.5236) * r;
        // ein Stück hinein, damit sie nicht auf der Kante verschwindet
        if (this.g.arena.inLava(X, Z)) return [X + Math.cos(k * 0.5236) * 0.3, Z + Math.sin(k * 0.5236) * 0.3];
      }
    }
    return [x, z];
  }

  update(dt: number): void {
    const g = this.g;
    const S = g.arena.def.newts;
    if (!S) return;
    for (const n of this.newts) {
      n.t += dt;
      const [sx, sz] = S[n.spot],
        [lx, lz] = this.dive[n.spot];
      if (n.state === 'under') {
        if (n.t < n.dur) continue;
        const spot = this.freeSpot();
        if (spot < 0) continue;
        n.spot = spot;
        this.go(n, 'crawl', CRAWL);
        this.splash(n, 5);
      } else if (n.state === 'sit') {
        if (this.scared(n)) {
          this.go(n, 'dash', DASH);
          continue;
        }
        n.hold -= dt;
        if (n.hold > 0) continue;
        n.up = !n.up;
        n.hold = n.up ? rand(0.6, 1.8) : rand(1.5, 5);
        if (Math.random() < 0.2) n.left = !n.left;
      } else {
        const k = Math.min(1, n.t / n.dur);
        const q = n.state === 'dash' ? k : 1 - k;
        n.x = lerp(sx, lx, q);
        n.z = lerp(sz, lz, q);
        if (n.state === 'crawl' && this.scared(n)) {
          // gleich wieder zurück, von dort, wo sie gerade ist
          n.state = 'dash';
          n.dur = Math.max(0.2, Math.hypot(lx - sx, lz - sz) / DASH);
          n.t = q * n.dur;
        } else if (k >= 1) {
          if (n.state === 'dash') {
            this.splash(n, 12);
            n.state = 'under';
            n.dur = rand(5, 12);
          } else {
            n.state = 'sit';
            n.up = true;
            n.hold = rand(1, 2);
          }
          n.t = 0;
        }
      }
    }
  }

  private go(n: Newt, state: State, speed: number): void {
    const [sx, sz] = this.g.arena.def.newts![n.spot],
      [lx, lz] = this.dive[n.spot];
    n.state = state;
    n.t = 0;
    n.dur = Math.max(0.2, Math.hypot(lx - sx, lz - sz) / speed);
    n.x = state === 'dash' ? sx : lx;
    n.z = state === 'dash' ? sz : lz;
  }

  private scared(n: Newt): boolean {
    const g = this.g;
    const d = Math.hypot(n.x - g.x, n.z - g.z);
    if (d > FAR) return false;
    if (!g.dead && d < (Math.hypot(g.pvx, g.pvz) > 4 ? SCARE_RUN : SCARE)) return true;
    for (const e of g.enemies) if (Math.abs(e.x - n.x) + Math.abs(e.z - n.z) < SCARE_FOE) return true;
    for (const f of g.flashes) if (f.t < 0.1 && f.ball > 0 && Math.hypot(f.x - n.x, f.z - n.z) < SCARE_BLAST) return true;
    return false;
  }

  /** Eine freie Stelle, die nicht neben dem Spieler liegt */
  private freeSpot(): number {
    const g = this.g;
    const S = g.arena.def.newts!;
    const free = S.map((_, i) => i).filter((i) => !this.newts.some((n) => n.state !== 'under' && n.spot === i) && Math.hypot(S[i][0] - g.x, S[i][1] - g.z) > 5);
    return free.length ? free[Math.floor(Math.random() * free.length)] : -1;
  }

  /** Glut spritzt auf, wo eine ein- oder auftaucht */
  private splash(n: Newt, count: number): void {
    const g = this.g;
    if (Math.hypot(n.x - g.x, n.z - g.z) > 18) return;
    const y = g.arena.surfaceAt(n.x, n.z) + 0.04;
    for (let i = 0; i < count; i++) g.parts.spawn(n.x, y, n.z, rand(-0.9, 0.9), rand(1, 2.6), rand(-0.9, 0.9), rand(0.3, 0.7), rand(0.03, 0.05), SPARK[i & 1], 6, 1);
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const g = this.g;
    for (const n of this.newts) {
      if (n.state === 'under' || (n.x - cam.x) ** 2 + (n.z - cam.z) ** 2 > FAR * FAR) continue;
      let pose = n.up ? 1 : 0,
        left = n.left;
      if (n.state !== 'sit') {
        const [sx, sz] = g.arena.def.newts![n.spot],
          [lx, lz] = this.dive[n.spot];
        const s = n.state === 'dash' ? 1 : -1;
        left = ((lx - sx) * rx + (lz - sz) * rz) * s < 0;
        pose = n.state === 'dash' && n.t > n.dur * 0.8 ? 4 : 2 + (Math.floor(time * (n.state === 'dash' ? 16 : 7)) & 1);
      }
      const rect = r.prop('kr_echse' + pose, Math.hypot(n.x - cam.x, n.z - cam.z));
      if (!rect) continue;
      const u = rect.ppu ?? 32;
      r.lights.sample(n.x, g.arena.groundAt(n.x, n.z) + 0.2, n.z, tmpL, 0.4);
      r.world.billboard(rect, rx, rz, n.x, g.arena.surfaceAt(n.x, n.z), n.z, rect.w / u, rect.h / u, tmpL, WHITE, 1, 0, 0, left);
    }
  }
}
