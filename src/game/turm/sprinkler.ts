// Die Sprinkleranlage: An den Wänden sitzen ihre Köpfe, mit einem leuchtenden Fässchen darin. Geht eines zu Bruch – ein Schuss, eine Explosion im Raum –,
// brennt es oder verriegelt sich das Haus (alarm.ts), dann regnet es im ganzen Raum. Feuer geht aus, Feuerbälle verzischen, und der Boden wird nass:
// Er spiegelt, erst in Pfützen, dann überall. Eine Weile nach dem Regen ist er wieder trocken.
//
// Solange er nass ist, ist jeder Schaltkasten (sprengt.ts) eine Waffe: Wird er zerstört, kriecht der Strom durchs Wasser, es knistert und blitzt cyan –
// und einen Augenblick später trifft der Schlag alle, die im Nassen stehen, die Brut wie den Spieler. Wer fliegt oder gerade im Schub ist, bleibt verschont.
//
// Welche Räume eine haben, sagt die Etage (TurmDef.sprinkler).
import { clamp, rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { knistert, regnet, spannt, zischt } from '../../klang/turm';
import { FIREBALL } from '../ai/pyro';
import { S_DYING } from '../common';
import type { Game } from '../game';
import type { Sprinkleranlage } from './plan';

/** So lange (s) regnet es, so lange füllt sich dann der Tank */
const REGNET = 9,
  FUELLT = 13;
/** In so viel Zeit (s) ist der Boden nass; so lange nach dem Regen bleibt er es, und so lange trocknet er */
const NASS_IN = 1.6,
  BLEIBT = 8,
  TROCKNET = 4;
/** Ab so viel Wasser (0..1) leitet er */
const LEITET = 0.3;
/** So nah (Schritte) muss ein Schuss am Kopf enden; so lange (s) muss jemand brennen, bis es regnet */
const TRIFFT = 0.6,
  BRENNT = 0.5;
/** Der Schlag: so lange (s) kündigt er sich an, so viel nimmt er der Brut und dem Spieler */
const LADET = 0.9,
  BRUT = 16,
  SELBST = 14;
/** So viele Tropfen sind zugleich zu sehen, so weit (Schritte) um einen herum, so schnell fallen sie, so viele spritzen je Sekunde auf */
const TROPFEN = 150,
  UMKREIS = 7.5,
  TEMPO = 8.5,
  SPRITZER = 90;
/** So hoch sitzt der Kopf: dort, wo man hinzielt */
const HOCH = 1.25,
  LANG = 1.5;
const CYAN: RGB = [0.45, 0.95, 1],
  WASSER: RGB = [0.62, 0.86, 1],
  SCHWADEN: RGB = [0.6, 0.66, 0.7];
const tmpL: [number, number, number] = [1, 1, 1];

interface Ding extends Sprinkleranlage {
  /** Zeit, seit es regnet (-1: Der Tank ist voll) */
  t: number;
  /** So nass (0..1) ist der Boden, und so lange (s) bleibt er es noch */
  nass: number;
  rest: number;
  brennt: number;
}

/** Was vom nassen Boden zu sehen ist: seine Ecken, und wie nass er ist (renderer.ts) */
export interface Nass {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  k: number;
}

export class Sprinkler {
  readonly list: Ding[];
  /** so oft hat es schon geregnet, so oft schlug der Strom zu, so viele traf er (Funk, Auswertung) */
  geregnet = 0;
  geschlagen = 0;
  getroffen = 0;
  /** Strom, der gleich zuschlägt */
  private strom: { a: Ding; x: number; z: number; t: number }[] = [];
  private gesagt = false;
  private spritzt = 0;

  constructor(
    private readonly g: Game,
    def: readonly Sprinkleranlage[],
  ) {
    this.list = def.map((a) => ({ ...a, t: -1, nass: 0, rest: 0, brennt: 0 }));
  }

  private in(a: Sprinkleranlage, x: number, z: number): boolean {
    return x > a.x0 && x < a.x1 + 1 && z > a.z0 && z < a.z1 + 1;
  }

  schuss(_ax: number, _az: number, bx: number, bz: number): void {
    for (const a of this.list) if (a.t < 0 && a.koepfe.some((k) => Math.hypot(bx - k.x, bz - k.z) < TRIFFT)) this.an(a);
  }
  /** Eine Explosion im Raum: Die Hitze reicht */
  druckwelle(x: number, z: number): void {
    for (const a of this.list) if (a.t < 0 && this.in(a, x, z)) this.an(a);
  }
  /** Alle hier auf einmal (alarm.ts) */
  platzt(): void {
    const { stations } = this.g;
    for (const a of this.list) if (a.t < 0 && (this.in(a, this.g.x, this.g.z) || a.koepfe.some((k) => stations!.hier(k.x + k.a * 0.5, k.z + k.b * 0.5)))) this.an(a);
  }

  private an(a: Ding): void {
    const { g } = this;
    a.t = a.brennt = 0;
    this.geregnet++;
    const laut = this.in(a, g.x, g.z) ? 1 : g.volAt((a.x0 + a.x1 + 1) / 2, (a.z0 + a.z1 + 1) / 2) * 0.6;
    g.sfx.play(zischt, laut);
    g.sfx.play(regnet, laut, REGNET);
    for (const k of a.koepfe) for (let i = 0; i < 14; i++) g.parts.spawn(k.x + k.a * 0.15, HOCH + 0.1, k.z + k.b * 0.15, k.a * rand(0.5, 3) + rand(-1, 1), rand(-0.5, 2), k.b * rand(0.5, 3) + rand(-1, 1), rand(0.4, 0.8), 0.035, WASSER, 8, 0.6);
  }

  /** Die Schaltkästen in diesem Raum, die noch stehen */
  private kaesten(a: Ding): { x: number; z: number }[] {
    return this.g.turm!.sprengt.list.filter((s) => s.art === 'kasten' && !s.weg && this.in(a, s.x, s.z));
  }

  /** Ein Schaltkasten geht hoch. Steht er im Nassen? Dann geht sein Strom ins Wasser (true), statt überzuspringen */
  nimmt(x: number, z: number): boolean {
    const a = this.list.find((o) => o.nass > LEITET && this.in(o, x, z));
    if (!a) return false;
    const { g } = this;
    this.strom.push({ a, x, z, t: 0 });
    g.sfx.play(spannt, this.in(a, g.x, g.z) ? 1 : g.volAt(x, z), LADET);
    if (this.in(a, g.x, g.z)) g.notes.tick('THE WATER IS LIVE', CYAN, 1.6);
    return true;
  }

  update(dt: number): void {
    const { g } = this;
    for (const a of this.list) {
      const regen = a.t >= 0 && a.t < REGNET;
      if (a.t >= 0) a.t = a.t + dt > REGNET + FUELLT ? -1 : a.t + dt;
      if (regen) {
        a.nass = Math.min(1, a.nass + dt / NASS_IN);
        a.rest = BLEIBT;
        this.loescht(a, dt);
        // einmal sagen, was man davon hat – aber nicht unter den großen Schriftzug des Lockdowns
        if (!this.gesagt && !g.notes.title && this.in(a, g.x, g.z)) {
          this.gesagt = true;
          g.notes.tick(this.kaesten(a).length ? 'WET FLOOR - SHOOT THE SWITCH BOX' : 'WET FLOOR', CYAN, 3.4);
        }
      } else if (a.nass > 0) {
        a.rest -= dt;
        if (a.rest <= 0) a.nass = Math.max(0, a.nass - dt / TROCKNET);
      }
      if (a.t >= 0) continue;
      // brennt hier einer, oder fliegt Feuer durch den Raum?
      const feuer = g.enemies.some((e) => e.burn > 0 && e.state !== S_DYING && this.in(a, e.x, e.z));
      a.brennt = feuer ? a.brennt + dt : 0;
      if (a.brennt > BRENNT || g.shots.list.some((s) => s.kind === FIREBALL && this.in(a, s.x, s.z))) this.an(a);
    }
    for (const s of this.strom) {
      s.t += dt;
      this.kriecht(s.a, s.x, s.z, dt, s.t / LADET);
      if (s.t >= LADET) this.schlaegt(s.a);
    }
    if (this.strom.length) this.strom = this.strom.filter((s) => s.t < LADET);
  }

  /** Was brennt, geht aus */
  private loescht(a: Ding, dt: number): void {
    const { g } = this;
    const dampft = (x: number, y: number, z: number, n: number): void => {
      for (let i = 0; i < n; i++) g.parts.spawn(x + rand(-0.25, 0.25), y + rand(-0.2, 0.3), z + rand(-0.25, 0.25), rand(-0.4, 0.4), rand(0.5, 1.4), rand(-0.4, 0.4), rand(0.5, 0.9), rand(0.06, 0.13), SCHWADEN, -0.6, 0.3);
    };
    for (const e of g.enemies) {
      if (e.burn <= 0 || !this.in(a, e.x, e.z)) continue;
      e.burn = 0;
      dampft(e.x, e.y + e.def.h * 0.6, e.z, 12);
    }
    for (const s of g.shots.list) {
      if (s.kind !== FIREBALL || s.life <= 0 || !this.in(a, s.x, s.z)) continue;
      s.life = 0;
      dampft(s.x, s.y, s.z, 16);
      g.sfx.sizzle(false);
    }
    if (Math.hypot(clamp(g.x, a.x0, a.x1 + 1) - g.x, clamp(g.z, a.z0, a.z1 + 1) - g.z) > UMKREIS) return;
    for (this.spritzt += dt * SPRITZER; this.spritzt > 1; this.spritzt--) {
      const x = g.x + rand(-UMKREIS, UMKREIS),
        z = g.z + rand(-UMKREIS, UMKREIS);
      if (this.in(a, x, z) && !g.arena.collides(x, z, 0.05)) g.parts.spawn(x, 0.03, z, rand(-0.5, 0.5), rand(0.5, 1.3), rand(-0.5, 0.5), 0.22, 0.02, WASSER, 9, 0.5);
    }
  }

  /** Der Strom sucht sich seinen Weg: Blitze laufen über den Boden, immer mehr, je näher der Schlag kommt */
  private kriecht(a: Ding, x: number, z: number, dt: number, k: number): void {
    const { g } = this;
    if (Math.random() > dt * (14 + 40 * k)) return;
    const w = rand(0, 6.283),
      l = rand(1.5, 2.5 + 7 * k),
      u = clamp(x + Math.cos(w) * l, a.x0 + 0.1, a.x1 + 0.9),
      v = clamp(z + Math.sin(w) * l, a.z0 + 0.1, a.z1 + 0.9);
    g.arcs.push({ pts: [x, 0.06, z, u, 0.06, v], t: 0, life: 0.16, col: CYAN });
    for (let i = 0; i < 4; i++) g.parts.spawn(u, 0.05, v, rand(-1, 1), rand(0.6, 2), rand(-1, 1), 0.3, 0.025, CYAN, 7, 1, true);
  }

  private schlaegt(a: Ding): void {
    const { g } = this;
    this.geschlagen++;
    g.sfx.play(knistert, this.in(a, g.x, g.z) ? 1.5 : 0.8);
    const mx = (a.x0 + a.x1 + 1) / 2,
      mz = (a.z0 + a.z1 + 1) / 2;
    for (const e of [...g.enemies]) {
      if (!g.solidFoe(e) || e.def.fly > 0.4 || !this.in(a, e.x, e.z)) continue;
      this.getroffen++;
      const y = e.y + e.def.h * 0.55;
      if (this.getroffen < 400) g.arcs.push({ pts: [e.x + rand(-0.8, 0.8), 0.05, e.z + rand(-0.8, 0.8), e.x, y, e.z], t: 0, life: 0.36, col: CYAN });
      g.damage(e, BRUT * g.turm!.jaeger.mal(e, 'strom'), 0, 0, e.x, y, e.z, true);
    }
    for (let i = 0; i < 26; i++) {
      const x = rand(a.x0, a.x1 + 1),
        z = rand(a.z0, a.z1 + 1),
        w = rand(0, 6.283);
      g.arcs.push({ pts: [x, 0.06, z, x + Math.cos(w) * 1.6, 0.06, z + Math.sin(w) * 1.6], t: 0, life: rand(0.2, 0.45), col: CYAN });
      g.parts.burst(x, 0.1, z, 4, CYAN, 2.4, 0.5, 0.028, 2.4, 1, true);
    }
    g.flashes.push({ x: this.in(a, g.x, g.z) ? g.x : mx, y: 0.6, z: this.in(a, g.x, g.z) ? g.z : mz, radius: 11, col: CYAN, t: 0, life: 0.4, ball: 0 });
    if (!this.in(a, g.x, g.z) || g.dash.t > 0) return;
    g.shake = Math.max(g.shake, 0.7);
    g.hurt(SELBST, g.x + Math.cos(g.yaw), g.z + Math.sin(g.yaw), 'strom');
  }

  // ---------------------------------------------------------------- Bild

  /** Der nasse Boden, den man von hier aus am ehesten sieht */
  nass(x: number, z: number): Nass | null {
    let best: Ding | null = null,
      nah = 14;
    for (const a of this.list) {
      if (a.nass <= 0.01) continue;
      const d = Math.hypot(clamp(x, a.x0, a.x1 + 1) - x, clamp(z, a.z0, a.z1 + 1) - z);
      if (d < nah) (nah = d), (best = a);
    }
    return best && { x0: best.x0, z0: best.z0, x1: best.x1 + 1, z1: best.z1 + 1, k: best.nass };
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    for (const a of this.list) {
      const nx = clamp(cam.x, a.x0, a.x1 + 1),
        nz = clamp(cam.z, a.z0, a.z1 + 1);
      if (Math.hypot(nx - cam.x, nz - cam.z) > 26) continue;
      this.koepfe(r, cam, a, time);
      if (a.t >= 0 && a.t < REGNET) this.regen(r, cam, a, time);
      if (a.nass <= 0.05) continue;
      // wer jetzt schießen soll, sieht, worauf
      const geladen = this.strom.some((s) => s.a === a),
        puls = 0.6 + 0.4 * Math.sin(time * 7);
      for (const s of this.kaesten(a)) {
        r.lights.add(s.x, 1.3, s.z, 4.2, CYAN[0] * puls * a.nass, CYAN[1] * puls * a.nass, CYAN[2] * puls * a.nass);
        r.add.floorDisc(s.x, 0.02, s.z, 1.25, CYAN[0], CYAN[1], CYAN[2], 0.34 * puls * a.nass);
      }
      if (geladen) {
        // kurz vor dem Schlag flackert das ganze Wasser
        const k = (Math.sin(time * 61) > 0 ? 0.3 : 0.1) * a.nass;
        for (let z = a.z0 + 1.5; z < a.z1 + 1; z += 3) for (let x = a.x0 + 1.5; x < a.x1 + 1; x += 3) if (Math.hypot(x - cam.x, z - cam.z) < 16) r.add.floorDisc(x, 0.018, z, 2.3, CYAN[0], CYAN[1], CYAN[2], k);
        r.lights.add(nx, 0.5, nz, 9, CYAN[0] * k * 3, CYAN[1] * k * 3, CYAN[2] * k * 3);
      }
    }
  }

  private koepfe(r: Renderer, cam: Camera, a: Ding, time: number): void {
    for (const k of a.koepfe) {
      const d = Math.hypot(k.x - cam.x, k.z - cam.z);
      if (d > 30 || (cam.x - k.x) * k.a + (cam.z - k.z) * k.b < 0) continue;
      const rect = r.prop(a.t < 0 ? 'tu_sprinkler' : 'tu_sprinkler_an', d, 0.6);
      if (!rect) continue;
      r.lights.sample(k.x + k.a * 0.5, HOCH + 0.5, k.z + k.b * 0.5, tmpL, 0.3);
      const X = k.x + k.a * 0.025,
        Z = k.z + k.b * 0.025,
        w = (LANG * rect.w) / rect.h / 2;
      r.world.wallQuad(rect, X + k.b * w, Z - k.a * w, X - k.b * w, Z + k.a * w, HOCH - 0.15, HOCH - 0.15 + LANG, 0, 0, rect.w, rect.h, tmpL);
      if (a.t >= 0) continue;
      const puls = 0.8 + 0.2 * Math.sin(time * 2.4 + k.x);
      r.lights.add(k.x + k.a * 0.35, HOCH + 0.1, k.z + k.b * 0.35, 2.2, 0.14 * puls, 0.5 * puls, 0.58 * puls);
      r.add.disc(-Math.sin(cam.yaw), Math.cos(cam.yaw), k.x + k.a * 0.08, HOCH + 0.08, k.z + k.b * 0.08, 0.26, CYAN[0], CYAN[1], CYAN[2], 0.55 * puls);
    }
  }

  /** Tropfen in einem Raster um die Kamera: Jeder fällt auf seiner Bahn, unabhängig davon, wohin man sieht */
  private regen(r: Renderer, cam: Camera, a: Ding, time: number): void {
    const stark = Math.min(1, a.t * 2.5, (REGNET - a.t) * 1.2),
      S = UMKREIS * 2;
    for (let i = 0; i < TROPFEN * stark; i++) {
      const zyklus = time * (TEMPO / a.y) + i * 0.618,
        n = Math.floor(zyklus),
        f = zyklus - n;
      const zufall = (q: number): number => {
        const v = Math.sin((i + 1) * 12.9898 + n * 78.233 + q * 37.7) * 43758.5453;
        return v - Math.floor(v);
      };
      // (auf die Welt gelegt, nicht auf die Kamera: Sonst zöge man den Regen mit sich)
      const x = cam.x + ((((zufall(0) * S - cam.x) % S) + S) % S) - UMKREIS,
        z = cam.z + ((((zufall(1) * S - cam.z) % S) + S) % S) - UMKREIS;
      if (!this.in(a, x, z) || Math.hypot(x - cam.x, z - cam.z) < 1.5) continue;
      const y = a.y * (1 - f);
      r.add.beam(x, y, z, x, Math.min(a.y, y + 0.55), z, cam.x, cam.y, cam.z, 0.012, WASSER[0], WASSER[1], WASSER[2], 0.34);
    }
  }
}
