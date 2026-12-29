// Mondfinsternis (Totenuhr). Einmal in jeder Welle – und auf Geheiß des Stundenfürsten – schiebt sich eine schwarze Scheibe vor
// den Mond. Die Glocke schlägt an, Raben sammeln sich über dem Kristall; ist der Mond bedeckt, erlöschen alle Lichter, und der
// Kristall erscheint an einem anderen Altar. Erst jetzt erfährt man, an welchem: ein Lichtstrahl steht über ihm, Totenlichter weisen
// den Weg. Laufen muss man im Finstern, und solange es finster ist, rennt auch die Brut und verliert niemandes Fährte.
// Wer den Kristall erreicht, bringt das Licht zurück: Es wirft die Brut ringsum ins Taumeln, trifft den Fürsten und bringt Munition.
// Wer es nicht schafft, muss die Finsternis überstehen. So oder so bleibt der Kristall, wo er ist, bis der nächste Schatten kommt:
// Kerne, Segen und Ruf der nächsten Welle warten jetzt dort. Mit den Stunden zieht der Kampf so durch das ganze Bauwerk.
//
// Von außen: ArenaRules fragt altar, total und quest; HUD, Bot, Ton und dev/ lesen dueIn und left; ai/lord.ts ruft lordCall().
import type { AltarDef } from '../arena-def';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, damp, rand } from '../../core/util';
import { MARKS } from '../data/enemies';
import * as klang from '../../klang/totenuhr';
import { mix3, S_DYING, WHITE } from '../common';

/** Vorwarnung (s) – ruft ihn der Fürst, ist sie kürzer – und so lange nach Beginn der Welle kommt der Schatten */
const WARN = 5.5,
  WARN_LORD = 3.6;
const FIRST: [number, number] = [20, 30];
/** Pause, bis der Fürst ihn wieder rufen kann: zwei-, dreimal je Kampf, nicht öfter */
const LORD_COOL = 34;
/** So nah muss man an den Altar */
const REACH = 2.7;
/** So lange dauert sie: der Fußweg, reichlich bemessen (Schritte je Sekunde), mindestens und höchstens so lange (s) */
const PACE = 3.6,
  SPARE = 7,
  SHORT = 12,
  LONG = 24;
/** Weiter als so (Schritte Fußweg) zieht der Kristall ungern */
const FAR = 62;
/** Das Licht: läuft so schnell so weit, wirft höchstens so viele ins Taumeln, die übrigen macht es benommen (s) – und so viel nimmt es dem Fürsten */
const RING_SPEED = 17,
  RING_R = 12,
  RING_MAX = 6,
  RING_DAZE = 1.7,
  LORD_HIT = 0.03;
/** So viel schneller ist die Brut, solange es finster ist – und sie verliert die Fährte nicht (ai/brood.ts) */
const RUSH = 1.2;
/** Raben, die mit dem Kristall ziehen: Zahl, Tempo, so lange sieht man sie (s) */
const FLOCK = 9,
  FLY = 11,
  FLOWN = 4;

export const ECLIPSE: RGB = [1, 0.78, 0.36];
const BLUE: RGB = [0.3, 0.46, 1];
const tmpL: [number, number, number] = [1, 1, 1];

export class Eclipse {
  /** an diesem Altar liegt der Kristall */
  at = 0;
  /** ... und dorthin zieht er: das zeigt sich erst, wenn es finster ist (-1: er sucht es sich dann aus) */
  to = -1;
  /** 0 = der Mond scheint, 1 = der Schatten kommt, 2 = Finsternis */
  phase = 0;
  private t = 0;
  private warn = WARN;
  private secs = 0;
  private next = 24;
  cool = 0;
  /** in dieser Welle war sie schon */
  private wave = 0;
  private bells = 0;
  /** wann jeder Altar zuletzt an der Reihe war */
  private turn: number[] = [];
  /** 0..1: so weit ist der Mond bedeckt */
  cover = 0;
  /** Fußweg zum Kristall, je Zelle in Schritten */
  private field = new Int16Array(0);
  /** das Licht, das zurückkehrt: sein Rand (Schritte, -1 = keins), wen es schon erfasst hat und wie viele noch taumeln dürfen */
  private ring = -1;
  private met = new Set<object>();
  private left0 = 0;
  /** die Raben: von wo nach wo, und seit wann */
  private flown = 99;
  private from: AltarDef | null = null;
  /** wie oft sie kam, wie oft der Spieler das Licht zurückbrachte (für die Auswertung) */
  count = 0;
  reached = 0;

  constructor(private readonly g: Game) {}

  private get altars(): readonly AltarDef[] {
    return this.g.arena.def.watch?.altars ?? [];
  }

  /** Wo der Kristall liegt – null: diese Arena hat nur den einen */
  get altar(): AltarDef | null {
    return this.altars[this.at] ?? null;
  }

  /** Ist der Mond ganz bedeckt? */
  get total(): boolean {
    return this.phase === 2;
  }

  /** Tempo der Brut */
  get rush(): number {
    return this.phase === 2 ? RUSH : 1;
  }

  /** Kündigt sie sich an? Dann die Sekunden bis dahin (sonst 0). */
  get dueIn(): number {
    return this.phase === 1 ? Math.max(0.01, this.warn - this.t) : 0;
  }

  /** So lange (s) bleibt es noch finster */
  get left(): number {
    return this.phase === 2 ? Math.max(0.01, this.secs - this.t) : 0;
  }

  /** Wohin man laufen soll, wie es im Bild steht */
  get where(): string {
    return this.altar?.to ?? '';
  }

  /** So viele Schritte sind es vom Spieler bis zu diesem Altar (-1: kein Weg) */
  private way(i: number): number {
    const A = this.g.arena;
    if (this.field.length !== A.w * A.h) this.field = new Int16Array(A.w * A.h);
    A.fillField(this.field, this.altars[i].x, this.altars[i].z, true);
    return this.field[Math.floor(this.g.z) * A.w + Math.floor(this.g.x)];
  }

  /** Der Schatten kommt: nach `warn` Sekunden ist es finster. to: an diesen Altar (sonst sucht er sich einen) */
  start(warn: number, to = -1): void {
    const { g } = this;
    if (this.phase !== 0 || this.altars.length < 2 || g.rules.won) return;
    this.to = to;
    this.phase = 1;
    this.t = 0;
    this.warn = warn;
    this.bells = 0;
    this.count++;
    this.from = this.altar;
    this.flown = -1;
    g.sfx.caw(0.9);
    g.learn('finsternis');
  }

  /** Wohin zieht er? Dorthin, wo er am längsten nicht war – aber nicht ans andere Ende der Welt */
  private pick(): number {
    if (this.altars[this.to] && this.to !== this.at) return this.to;
    const open = this.altars.map((_, i) => ({ i, way: i === this.at ? -1 : this.way(i), last: (this.turn[i] ?? -1) + Math.random() * 0.5 })).filter((o) => o.way > 0);
    const near = open.filter((o) => o.way <= FAR).sort((a, b) => a.last - b.last);
    return (near[0] ?? open.sort((a, b) => a.way - b.way)[0])?.i ?? this.at;
  }

  /** Der Stundenfürst löscht den Mond: weniger Vorwarnung, danach eine Pause. */
  lordCall(): void {
    this.start(WARN_LORD);
    this.cool = LORD_COOL;
  }

  /** Jetzt ist es finster: der Kristall verschwindet hier und erscheint dort. */
  private fall(): void {
    const { g } = this;
    const A = g.arena;
    const from = this.altar!;
    this.burst(from, BLUE);
    this.turn[this.at] = this.count;
    this.at = this.to = this.pick();
    const al = this.altar!;
    this.phase = 2;
    this.t = 0;
    const way = this.way(this.at);
    this.secs = clamp(SPARE + Math.max(0, way) / PACE, SHORT, LONG);
    // was am Altar wartet, zieht mit
    for (const p of g.pickups) {
      if (!p.orbit) continue;
      p.y += A.baseAt(al.x, al.z) - A.baseAt(from.x, from.z);
      p.x = al.x;
      p.z = al.z;
    }
    this.burst(al, ECLIPSE);
    this.flown = 0;
    g.sfx.play(klang.eclipse);
    // (wohin man soll, steht gleich darüber in der Statuszeile)
    g.notes.stage('FINSTERNIS', 2.4, { look: 'glow', col: ECLIPSE, sub: 'DIE BRUT RENNT - RENN SCHNELLER!', slight: true });
    g.shake = Math.max(g.shake, 0.35);
  }

  private burst(al: AltarDef, col: RGB, bright = 1, ring = true): void {
    const { g } = this;
    g.parts.burst(al.x, al.y + 1.3, al.z, 26, col, 4.2, 0.9, 0.055, 2.5);
    g.flashes.push({ x: al.x, y: al.y + 1.3, z: al.z, radius: 9, col: mix3([0, 0, 0], col, bright), t: 0, life: 0.6, ball: 0.8 * bright });
    if (ring) g.rings.push({ x: al.x, z: al.z, radius: 4, col, t: 0, life: 0.6, glow: 0.5 });
  }

  /** Es wird hell. won: der Spieler steht am Kristall */
  private dawn(won: boolean): void {
    const { g } = this;
    this.phase = 0;
    this.t = 0;
    this.next = rand(...FIRST);
    g.sfx.play(klang.dawn(won));
    if (!won) return;
    this.reached++;
    const al = this.altar!;
    // (nicht zu grell – man steht dicht davor –, und der Ring am Boden kommt gleich aus spread())
    this.burst(al, ECLIPSE, 0.3, false);
    this.ring = 0;
    this.left0 = RING_MAX;
    this.met.clear();
    g.screenFlash = Math.max(g.screenFlash, 0.2);
    g.shake = Math.max(g.shake, 0.5);
    g.iframes = Math.max(g.iframes, 0.6);
    const bonus = 150 * g.wave;
    g.score += bonus;
    g.notes.stage('DAS LICHT KEHRT ZURÜCK', 2, { look: 'glow', col: ECLIPSE, slight: true });
    g.notes.award(bonus);
    // (Herzen bringt es nicht: die stecken in denen, die jetzt taumeln)
    g.rules.relic?.supply();
  }

  /** Die Welle ist geschafft (oder der Fürst gefallen): der Mond kommt wieder hervor. */
  end(): void {
    if (this.phase === 1) this.phase = 0;
    else if (this.phase === 2) this.dawn(false);
    this.next = rand(...FIRST);
  }

  update(dt: number): void {
    const { g } = this;
    if (this.altars.length < 2) return;
    const D = g.director;
    this.t += dt;
    this.cool = Math.max(0, this.cool - dt);
    if (this.flown >= 0) this.flown += dt;
    this.cover = damp(this.cover, this.phase === 1 ? clamp(this.t / this.warn, 0, 1) * 0.94 : this.phase === 2 ? 1 : 0, this.phase === 2 ? 5 : 2.4, dt);
    if (this.phase === 0) {
      // einmal je Welle, solange noch genug Brut kommt, dass es sich lohnt
      if (!g.dead && g.wave >= 1 && !D.hush && this.wave !== g.wave) {
        this.next -= dt;
        if (this.next <= 0) {
          this.wave = g.wave;
          if (D.left > 0) this.start(WARN);
        }
      }
    } else if (this.phase === 1) {
      // die Glocke zählt die Sekunden
      if (this.t >= this.bells * 1.3) {
        this.bells++;
        g.sfx.play(klang.strike(0.5 + 0.1 * this.bells));
        if (this.bells === 1 || Math.random() < 0.4) g.sfx.caw(0.6);
      }
      if (this.t >= this.warn) this.fall();
    } else {
      const al = this.altar!;
      if (!g.dead && Math.hypot(g.x - al.x, g.z - al.z) < REACH && Math.abs(g.y - al.y) < 1.2) this.dawn(true);
      else if (this.t >= this.secs || g.dead) this.dawn(false);
    }
    if (this.ring >= 0) this.spread(dt);
  }

  /** Das Licht läuft vom Altar aus durch den Raum: wen es erreicht, den wirft es ins Taumeln. */
  private spread(dt: number): void {
    const { g } = this;
    const al = this.altar!;
    this.ring += RING_SPEED * dt;
    // (die Nächsten zuerst: was sich taumelnd rammen lässt, soll in Reichweite stehen)
    const near = g.enemies
      .map((e) => ({ e, d: Math.hypot(e.x - al.x, e.z - al.z) }))
      .filter(({ e, d }) => d <= this.ring && d <= RING_R && e.state !== S_DYING && !this.met.has(e))
      .sort((a, b) => a.d - b.d);
    for (const { e } of near) {
      this.met.add(e);
      if (!g.arena.los(al.x, al.z, e.x, e.z, g.arena.shot)) continue;
      if (e.type === 'lord') {
        g.damage(e, e.maxHp * LORD_HIT, e.x - al.x, e.z - al.z, e.x, e.y + 1.4, e.z, true);
        g.parts.burst(e.x, e.y + 1.6, e.z, 30, MARKS.shield.col, 4, 0.8, 0.06, 2);
        continue;
      }
      if (this.left0 > 0 && g.mercy.reel(e)) this.left0--;
      else g.brood.stun(e, RING_DAZE);
    }
    if (this.ring >= RING_R) this.ring = -1;
  }

  /** Der Mond wird schwarz, um ihn steht ein goldener Kranz; die Schleier am Himmel verlöschen. */
  theme(t: Theme): Theme {
    const k = this.cover;
    if (k < 0.004 || !t.sky.disc) return t;
    const dim = (c: RGB, by: number): RGB => [c[0] * (1 - by * k), c[1] * (1 - by * k), c[2] * (1 - by * k)];
    const s = t.sky;
    return {
      ...t,
      ambient: dim(t.ambient, 0.25),
      moonCol: dim(t.moonCol, 0.6),
      sky: { ...s, top: dim(s.top, 0.5), horizon: dim(s.horizon, 0.45), auroraA: dim(s.auroraA, 0.9), auroraB: dim(s.auroraB, 0.9), halo: mix3(s.halo, [1, 0.62, 0.2], k), disc: { ...s.disc!, dark: k } },
    };
  }

  lights(L: LightSet, time: number): void {
    if (this.phase === 2) {
      const al = this.altar!;
      const k = 1.5 + 0.3 * Math.sin(time * 5);
      L.add(al.x, al.y + 2, al.z, 12, ECLIPSE[0] * k, ECLIPSE[1] * k, ECLIPSE[2] * k);
    }
    if (this.ring >= 0) {
      const al = this.altar!;
      const k = 1.5 * (1 - this.ring / RING_R);
      L.add(al.x, al.y + 2, al.z, RING_R + 4, ECLIPSE[0] * k, ECLIPSE[1] * k, ECLIPSE[2] * k);
    }
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    if (this.ring >= 0) {
      const al = this.altar!;
      const k = 1 - this.ring / RING_R;
      for (const [d, a] of [
        [0, 0.42],
        [0.35, 0.22],
        [0.8, 0.1],
      ])
        if (this.ring > d) r.add.ring(al.x, al.y + 0.08, al.z, this.ring - d, ECLIPSE[0], ECLIPSE[1], ECLIPSE[2], a * k);
    }
    if (this.phase === 2) {
      const al = this.altar!;
      // der Strahl: er steht über allen Dächern
      const k = 0.8 + 0.2 * Math.sin(time * 4.3);
      for (const [w, a] of [
        [1.5, 0.1],
        [0.7, 0.16],
        [0.24, 0.34],
      ])
        r.add.beam(al.x, al.y + 0.4, al.z, al.x, al.y + 42, al.z, cam.x, cam.y, cam.z, w, ECLIPSE[0], ECLIPSE[1], ECLIPSE[2], a * k);
      this.trail(r, time, rx, rz);
    }
    this.flock(r, cam, time, rx, rz);
  }

  /** Totenlichter am Boden: sie laufen dem Spieler voraus, den Weg entlang, der zum Kristall führt. */
  private trail(r: Renderer, time: number, rx: number, rz: number): void {
    const { g } = this;
    const A = g.arena;
    const { w } = A;
    let x = Math.floor(g.x),
      z = Math.floor(g.z);
    let d = this.field[z * w + x];
    let px = g.x,
      pz = g.z;
    const fade = clamp(this.t * 1.5, 0, 1);
    for (let i = 0; i < 16 && d > 1; i++) {
      // bergab im Feld; zwischen gleich guten Zellen geht es geradeaus zum Altar
      let bx = x,
        bz = z,
        best = 1e9;
      const al = this.altar!;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const v = this.field[(z + dz) * w + x + dx];
        if (v < 0 || v >= d) continue;
        const s = v * 100 + Math.hypot(x + dx + 0.5 - al.x, z + dz + 0.5 - al.z);
        if (s < best) [best, bx, bz] = [s, x + dx, z + dz];
      }
      if (best > 1e8) break;
      x = bx;
      z = bz;
      d = this.field[z * w + x];
      const nx = x + 0.5,
        nz = z + 0.5;
      if (i > 0) {
        const cx = (px + nx) / 2,
          cz = (pz + nz) / 2;
        const run = 0.5 + 0.5 * Math.cos((i - time * 7) * 0.9);
        const a = fade * (1 - i / 17) * (0.25 + 0.75 * run * run);
        const y = A.surfaceAt(cx, cz);
        const bob = 0.24 + 0.08 * Math.sin(time * 3 + i);
        r.add.disc(rx, rz, cx, y + bob, cz, 0.07 + 0.05 * run, ECLIPSE[0], ECLIPSE[1], ECLIPSE[2], 0.9 * a);
        r.add.disc(rx, rz, cx, y + bob, cz, 0.26, BLUE[0], BLUE[1], BLUE[2], 0.3 * a);
        r.add.floorDisc(cx, y + 0.03, cz, 0.42, ECLIPSE[0], ECLIPSE[1], ECLIPSE[2], 0.34 * a);
      }
      px = nx;
      pz = nz;
    }
  }

  /** Die Raben: solange der Schatten kommt, kreisen sie über dem Kristall; dann ziehen sie mit ihm davon. */
  private flock(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const a = this.from,
      b = this.altars[this.to];
    if (!a || !b || (this.phase === 0 && (this.flown < 0 || this.flown > FLOWN)) || this.flown > FLOWN) return;
    const gone = Math.max(0, this.flown);
    const come = this.phase === 1 ? clamp(this.t / 1.2, 0, 1) : 1;
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    for (let i = 0; i < FLOCK; i++) {
      const turn = time * (2.1 + (i % 3) * 0.3) + i * 0.7;
      const wide = 1.1 + (i % 4) * 0.35 + (1 - come) * 6;
      const s = Math.min(gone * FLY * (0.9 + (i % 3) * 0.08), len);
      const x = a.x + ((b.x - a.x) * s) / len + Math.cos(turn) * wide,
        z = a.z + ((b.z - a.z) * s) / len + Math.sin(turn) * wide;
      const y = a.y + 2.2 + (i % 5) * 0.32 + (1 - come) * 3 + Math.min(7, gone * 5);
      if (Math.hypot(x - cam.x, z - cam.z) > 44) continue;
      const rect = r.rects['kh_rabe' + (3 + ([0, 1, 2, 1][Math.floor(time * 13 + i * 1.7) & 3] ?? 0))];
      r.lights.sample(x, y, z, tmpL, 0.4);
      const left = -Math.sin(turn) * rx + Math.cos(turn) * rz < 0;
      r.world.billboard(rect, rx, rz, x, y, z, rect.w / 32, rect.h / 32, tmpL, WHITE, 1, 0, 0, left);
    }
  }
}
