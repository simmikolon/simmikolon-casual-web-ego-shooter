// Die Glocken im Mahlstrom: An vier Türmen im Hof (ArenaDef.bells) hängen sie, und niemand zieht mehr am Seil. Trifft ein Schuss einen Turm, läutet
// seine Glocke: Ihr Schall rast als Ring über den Hof, betäubt die Brut, zerschlägt Schilde und wirft zurück, wer ihm im Weg steht. Dann braucht sie
// eine Weile, bis sie wieder klingt – so lange scheppert sie nur. Steht niemand in Reichweite, wird nichts vergeudet: dann schlägt sie leise an.
//
// Der Ertrunkene Abt läutet sie statt des Fluchrings, alle vier: Nach einer Frist läuft von jeder ein violetter Ring aus, der den Spieler trifft. Eine
// Mauer hält ihn auf, der Schub trägt einen hindurch – und wer eine Glocke rechtzeitig anschießt, nimmt sie ihm weg.
//
// Mit jedem Schlag läuft ein Ring aus Licht vom Mond her über den Himmel (theme → Sky.blitz). Von außen: die Waffe meldet ihre Schüsse (shot); HUD (Warnung), bot.ts, app/ambience.ts und dev/ (Test-Einstieg ?glocken, Auswertung) lesen mit.
import type { BellDef } from '../arena-def';
import type { Game } from '../game';
import type { Camera, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import { anschlag, gelaeut, klirr, schlag } from '../../klang/glocken';
import { S_DYING, S_SPAWN, WHITE } from '../common';

/** Türkis: der Schall, der dem Spieler hilft – violett: der des Abts */
export const SCHALL_COL: RGB = [0.24, 1, 0.86],
  ABT_COL: RGB = [0.92, 0.36, 1];
/** So weit trägt der Schlag, so schnell läuft er, so lange betäubt er – und so lange schweigt die Glocke danach (s) */
export const REACH = 9.5;
const SPEED = 17,
  STUN = 2.4,
  HARM_FOE = 1,
  PUSH = 5,
  REST = 24;
/** Der Ring des Abts: Reichweite, Tempo, Schaden; so lange kündigt er sich an, so weit schlagen sie auseinander, und so lange ruht er danach */
const REACH_LORD = 17,
  SPEED_LORD = 6.2,
  HARM = 11,
  WARN = 2.5,
  GAP = 0.75,
  LORD_COOL = 13;
/** Halbe Dicke der Front, und wer so viel höher oder tiefer steht, den trifft sie nicht */
const FRONT = 0.34,
  LEVEL = 1.2;
/** So schnell ist ein Schuss drüben (Schritte je Sekunde), und von weiter weg trifft man keine */
const FLIGHT = 38,
  RANGE = 30;
/** Durchs Meer läuft das Licht so lange (s) */
const GLIMMER = 1.7;

interface Bell extends BellDef {
  /** der Boden, auf dem ihr Turm steht */
  y: number;
  /** > 0: so lange schweigt sie noch */
  rest: number;
  /** ein Schuss ist unterwegs zu ihr: so lange noch (sonst -1) */
  due: number;
  /** der Abt läutet sie in so vielen Sekunden (sonst -1) */
  armed: number;
  /** Zeit seit dem letzten Schlag, und seine Farbe */
  t: number;
  col: RGB;
  /** gegen das Scheppern im Dauerfeuer */
  hush: number;
}
/** Ein Ring aus Schall: r = so weit ist er; hit = wen er schon hatte */
interface Wave {
  b: Bell;
  y: number;
  r: number;
  lord: boolean;
  hit: Set<unknown>;
}

export class Glocken {
  bells: Bell[] = [];
  waves: Wave[] = [];
  cool = 0;
  /** 1 = eben hat eine geschlagen, klingt gleichmäßig ab: so weit ist das Licht im Meer */
  flash = 0;
  private flashCol: RGB = SCHALL_COL;
  private nr = 0;
  /** Für die Auswertung: Schläge des Spielers, Betäubte, dem Abt entrissen, sein Geläut, seine Treffer */
  tolls = 0;
  stunned = 0;
  stolen = 0;
  peals = 0;
  hits = 0;

  constructor(private readonly g: Game) {}

  get on(): boolean {
    return this.bells.length > 0;
  }

  init(): void {
    const A = this.g.arena;
    this.bells = (A.def.bells ?? []).map((b) => ({ ...b, y: A.groundAt(b.x, b.z + b.half + 0.5), rest: 0, due: -1, armed: -1, t: 99, col: SCHALL_COL, hush: 0 }));
  }

  /** Sekunden, bis der Abt die erste läutet (0 = er ruft nicht) */
  get dueIn(): number {
    let s = 0;
    for (const b of this.bells) if (b.armed > 0) s = s ? Math.min(s, b.armed) : b.armed;
    return s;
  }

  /** Läuft gerade ein Ring des Abts auf diesen Punkt zu? Dann, wie weit er noch weg ist */
  threat(x: number, z: number): number {
    let d = Infinity;
    for (const w of this.waves) if (w.lord && this.open(w.b, x, z)) {
      const q = Math.hypot(x - w.b.x, z - w.b.z) - w.r;
      if (q > -FRONT && q < REACH_LORD - w.r) d = Math.min(d, q);
    }
    return d;
  }

  /** Hört man sie hier – oder steht eine Mauer dazwischen? */
  private open(b: Bell, x: number, z: number): boolean {
    const dx = x - b.x,
      dz = z - b.z;
    const d = Math.hypot(dx, dz) || 1;
    // (der Turm selbst zählt nicht: gemessen wird von seinem Rand)
    const k = (b.half + 0.06) / Math.max(Math.abs(dx), Math.abs(dz), 1e-3);
    return k >= 1 || d < b.half + 0.3 || this.g.arena.los(b.x + dx * k, b.z + dz * k, x, z, this.g.arena.shot);
  }

  /** Der Spieler schießt geradeaus, `far` Schritte weit: trifft es einen Turm? */
  shot(far = RANGE): void {
    const { g } = this;
    const A = g.arena;
    const dx = Math.cos(g.yaw),
      dz = Math.sin(g.yaw);
    const t = A.ray(g.x, g.z, dx, dz, Math.min(far, RANGE), A.shot);
    if (t >= Math.min(far, RANGE)) return;
    const x = g.x + dx * (t + 0.05),
      z = g.z + dz * (t + 0.05);
    const b = this.bells.find((q) => Math.abs(x - q.x) <= q.half && Math.abs(z - q.z) <= q.half);
    if (!b || b.due >= 0) return;
    // wer davor steht, fängt den Schuss ab
    for (const e of g.enemies) if (g.rayHit(e, dx, dz, t) >= 0) return;
    b.due = t / FLIGHT;
  }

  /** Der Schuss ist angekommen. */
  private struck(b: Bell): void {
    const { g } = this;
    const near = g.enemies.some((e) => e.state !== S_DYING && e.state !== S_SPAWN && e.type !== 'lord' && Math.hypot(e.x - b.x, e.z - b.z) < REACH - 0.5);
    // dem Abt entrissen: sie schlägt, gleich wie lange sie noch schweigen müsste
    if (b.armed > 0) {
      b.armed = -1;
      this.stolen++;
      g.notes.tick('DEM ABT ENTRISSEN', SCHALL_COL, 1.6);
    } else if (b.rest > 0 || !near) {
      if (b.hush > 0) return;
      b.hush = 0.4;
      g.sfx.play(klirr(g.volAt(b.x, b.z), b.rest > 0));
      this.spark(b, b.rest > 0 ? 3 : 6);
      return;
    }
    this.tolls++;
    this.toll(b, false);
    g.learn('glocke');
  }

  /** Sie schlägt. lord = für den Abt */
  private toll(b: Bell, lord: boolean): void {
    const { g } = this;
    b.t = 0;
    b.col = lord ? ABT_COL : SCHALL_COL;
    b.rest = Math.max(b.rest, lord ? 0 : REST);
    this.flash = 1;
    this.flashCol = b.col;
    this.nr++;
    this.waves.push({ b, y: b.y, r: b.half, lord, hit: new Set() });
    const d = Math.hypot(g.x - b.x, g.z - b.z);
    // (wer daneben steht, wird nicht geblendet)
    const k = clamp((d - 1) / 9, 0.12, 0.8);
    g.flashes.push({ x: b.x, y: b.y + b.h, z: b.z, radius: lord ? 8 : 11, col: [b.col[0] * k, b.col[1] * k, b.col[2] * k], t: 0, life: 0.5, ball: 0 });
    g.shake = Math.min(2.2, g.shake + (lord ? 0.7 : 1) / (1 + d * 0.12));
    g.sfx.play(schlag(clamp(1.15 - d / 34, 0.3, 1), lord ? -4 : [0, 3, -2, 5][this.bells.indexOf(b) % 4]));
    this.spark(b, 26);
    // Staub und Tropfen springen vom Boden
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.283,
        q = b.half * 1.3 + rand(0.2, 2.4);
      const x = b.x + Math.cos(a) * q,
        z = b.z + Math.sin(a) * q;
      if (!g.arena.isSolid(x, z)) g.parts.spawn(x, g.arena.groundAt(x, z) + 0.05, z, Math.cos(a) * 1.5, rand(0.8, 2.6), Math.sin(a) * 1.5, rand(0.3, 0.6), 0.04, b.col, 7, 0.6);
    }
  }

  private spark(b: Bell, n: number): void {
    const { g } = this;
    const a = Math.atan2(g.z - b.z, g.x - b.x);
    g.parts.burst(b.x + Math.cos(a) * (b.half + 0.3), b.y + b.h * 0.7, b.z + Math.sin(a) * (b.half + 0.3), n, b.armed > 0 ? ABT_COL : SCHALL_COL, 3.2, 0.5, 0.045, 1.4);
  }

  /** Der Abt läutet: alle, eine nach der anderen; die dem Spieler nächste zuletzt – sie hat er am ehesten noch in der Hand. */
  lordCall(warn = WARN): void {
    const { g } = this;
    if (this.dueIn > 0) return;
    this.cool = LORD_COOL;
    this.peals++;
    const far = [...this.bells].sort((p, q) => Math.hypot(q.x - g.x, q.z - g.z) - Math.hypot(p.x - g.x, p.z - g.z));
    far.forEach((b, i) => (b.armed = warn + i * GAP));
    g.sfx.play(gelaeut(warn));
    g.learn('gelaeut');
  }

  /** Zum Testen: alle auf einmal, für den Spieler oder für den Abt. */
  test(lord: boolean): void {
    if (lord) this.lordCall();
    else for (const b of this.bells) this.toll(b, false);
  }

  /** Die Welle ist geschafft: was er noch läuten wollte, bleibt still. */
  end(): void {
    for (const b of this.bells) b.armed = -1;
    this.waves = this.waves.filter((w) => !w.lord);
  }

  update(dt: number): void {
    const { g } = this;
    this.cool = Math.max(0, this.cool - dt);
    this.flash = Math.max(0, this.flash - dt / GLIMMER);
    for (const b of this.bells) {
      b.t += dt;
      b.hush = Math.max(0, b.hush - dt);
      if (b.rest > 0) {
        b.rest = Math.max(0, b.rest - dt);
        // sie klingt wieder
        if (b.rest === 0) {
          this.spark(b, 10);
          g.sfx.play(anschlag(0.6 * g.volAt(b.x, b.z)));
        }
      }
      if (b.due >= 0 && (b.due -= dt) < 0) {
        b.due = -1;
        this.struck(b);
      }
      if (b.armed > 0) {
        b.armed -= dt;
        if (Math.random() < dt * 26) this.spark(b, 1);
        if (b.armed <= 0) {
          b.armed = -1;
          this.toll(b, true);
        }
      }
    }
    if (!this.waves.length) return;
    for (const w of this.waves) {
      const was = w.r;
      w.r += dt * (w.lord ? SPEED_LORD : SPEED);
      if (w.lord) this.strike(w, was);
      else this.stun(w);
    }
    this.waves = this.waves.filter((w) => w.r < (w.lord ? REACH_LORD : REACH));
  }

  /** Der Ring des Abts erreicht den Spieler. */
  private strike(w: Wave, was: number): void {
    const { g } = this;
    if (g.dead || w.hit.has(g)) return;
    const d = Math.hypot(g.x - w.b.x, g.z - w.b.z);
    if (d < was - FRONT || d > w.r + FRONT || Math.abs(g.y - w.y) > LEVEL || !this.open(w.b, g.x, g.z)) return;
    // (wer gerade im Schub ist, ist hindurch)
    w.hit.add(g);
    if (g.dash.t > 0 || g.iframes > 0) return;
    const hp = g.hp,
      wards = g.wards;
    g.hurt(HARM, w.b.x, w.b.z, 'glocke');
    if (g.hp < hp || g.wards < wards) this.hits++;
  }

  /** Der Ring des Spielers läuft durch die Brut. */
  private stun(w: Wave): void {
    const { g } = this;
    for (const e of g.enemies) {
      if (w.hit.has(e) || e.state === S_DYING || e.state === S_SPAWN || e.type === 'lord') continue;
      const dx = e.x - w.b.x,
        dz = e.z - w.b.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d > w.r || !this.open(w.b, e.x, e.z)) continue;
      w.hit.add(e);
      this.stunned++;
      const y = e.y + e.def.fly + e.def.h * 0.5;
      g.parts.burst(e.x, y, e.z, 8, SCHALL_COL, 2.6, 0.45, 0.045, 1.6);
      g.damage(e, HARM_FOE, (dx / d) * PUSH, (dz / d) * PUSH, e.x, y, e.z, true, true);
      if (!e.reel && e.hp > 0) g.brood.stun(e, STUN);
    }
  }

  /** Das Licht läuft über den Himmel und fällt in den Hof. */
  theme(t: Theme): Theme {
    const k = this.flash;
    if (k < 0.01) return t;
    const c = this.flashCol,
      q = k * k;
    const add = (o: RGB, by: number): RGB => [o[0] + c[0] * by, o[1] + c[1] * by, o[2] + c[2] * by];
    return { ...t, ambient: add(t.ambient, 0.05 * q), moonCol: add(t.moonCol, 0.24 * q), sky: { ...t.sky, blitz: [k, this.nr] } };
  }

  lights(r: Renderer, time: number): void {
    const { g } = this;
    for (const b of this.bells) {
      const nah = clamp((Math.hypot(b.x - g.x, b.z - g.z) - 1) / 7, 0.3, 1);
      const c = b.armed > 0 ? ABT_COL : b.t < 1.2 ? b.col : SCHALL_COL;
      const k = b.armed > 0 ? 0.7 + 0.5 * Math.sin(time * 17 + b.x) : b.t < 1.2 ? nah * (1 - b.t / 1.2) : b.rest > 0 ? 0 : 0.34 + 0.07 * Math.sin(time * 1.9 + b.x + b.z);
      if (k > 0.02) r.lights.add(b.x, b.y + b.h, b.z, b.armed > 0 || b.t < 1.2 ? 8 : 5, c[0] * k, c[1] * k, c[2] * k);
    }
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    for (const b of this.bells) {
      // bereit glimmt es in den Schalllöchern; hat der Abt sie in der Hand, flackert es violett, immer schneller
      const armed = b.armed > 0;
      const c = armed ? ABT_COL : b.t < 1 ? b.col : SCHALL_COL;
      const k = armed ? 0.55 + 0.45 * Math.sin(time * (8 + 16 / (0.5 + b.armed))) : b.t < 1 ? 1.5 * (1 - b.t) : b.rest > 0 ? 0 : 0.3 + 0.08 * Math.sin(time * 1.9 + b.x + b.z);
      if (k > 0.02) {
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          // (nur die Seiten, die zur Kamera schauen)
          if (dx * (cam.x - b.x) + dz * (cam.z - b.z) < b.half) continue;
          const o = b.half + 0.12;
          r.add.disc(rx, rz, b.x + dx * o, b.y + b.h * 0.72, b.z + dz * o, 0.6 + 0.25 * Math.min(1, k), c[0], c[1], c[2], 0.36 * k);
          if (armed) r.add.disc(rx, rz, b.x + dx * o, b.y + b.h * 0.72, b.z + dz * o, 0.3, WHITE[0], WHITE[1], WHITE[2], 0.3 * k);
        }
      }
      // so weit trüge der Ring des Abts: am Fuß des Turms zieht sich ein Kreis zu
      if (armed && b.armed < 1.6) r.add.ring(b.x, b.y + 0.04, b.z, b.half + 0.5 + 2.6 * b.armed, c[0], c[1], c[2], 0.5 * (1 - b.armed / 1.6));
    }
    for (const w of this.waves) this.drawWave(r, cam, w);
  }

  /** Der Ring: eine Wand aus Licht, unten hell, nach oben verloren – Mauern schneiden Stücke heraus */
  private drawWave(r: Renderer, cam: Camera, w: Wave): void {
    const A = this.g.arena;
    const [cr, cg, cb] = w.lord ? ABT_COL : SCHALL_COL;
    const far = w.lord ? REACH_LORD : REACH;
    const a = clamp((far - w.r) / (w.lord ? 3 : 4), 0, 1);
    const N = w.lord ? 56 : 44;
    for (let i = 0; i < N; i++) {
      const u = (i / N) * 6.283,
        v = ((i + 1) / N) * 6.283;
      const ax = w.b.x + Math.cos(u) * w.r,
        az = w.b.z + Math.sin(u) * w.r,
        bx = w.b.x + Math.cos(v) * w.r,
        bz = w.b.z + Math.sin(v) * w.r;
      const mx = (ax + bx) / 2,
        mz = (az + bz) / 2;
      if (A.isSolid(mx, mz) || !this.open(w.b, mx, mz)) continue;
      const y = A.groundAt(mx, mz);
      if (Math.abs(y - w.y) > LEVEL) continue;
      const d = Math.hypot(mx - cam.x, mz - cam.z);
      const s = clamp(d / 5, 0.5, 2.2),
        q = a * clamp(d / 1.6, 0.15, 1);
      r.add.beam(ax, y + 0.06, az, bx, y + 0.06, bz, cam.x, cam.y, cam.z, 0.07 * s, cr, cg, cb, 0.7 * q);
      r.add.beam(ax, y + 0.06, az, bx, y + 0.06, bz, cam.x, cam.y, cam.z, 0.02 * s, 0.9, 0.95, 1, 0.8 * q);
      r.add.beam(ax, y + 0.34, az, bx, y + 0.34, bz, cam.x, cam.y, cam.z, 0.2, cr, cg, cb, 0.22 * q);
      r.add.beam(ax, y + 0.72, az, bx, y + 0.72, bz, cam.x, cam.y, cam.z, 0.24, cr, cg, cb, 0.1 * q);
    }
    r.add.ring(w.b.x, w.y + 0.03, w.b.z, Math.max(0.1, w.r - 0.7), cr, cg, cb, 0.3 * a);
  }
}
