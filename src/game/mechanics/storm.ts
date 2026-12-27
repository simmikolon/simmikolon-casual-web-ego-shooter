// Unwetter (Sturmfeste): es regnet, Böen treiben den Regen, in der Ferne leuchtet es. Einzelne
// Blitze kündigen sich mit einem Mal am Boden an und schlagen dort ein; in Abständen (und auf Geheiß
// des Sturmfürsten) zieht die Gewitterfront auf, dann hagelt es Blitze. Unter Dach schlägt nichts
// ein; Blitzableiter fangen, was in ihrem Umkreis einschlüge, und schleudern es auf die Brut;
// Lachen leiten den Schlag an alle, die darin stehen.
//
// Die Böe (Game.gust) teilt sich das Unwetter mit Schnee und Funkenflug, ebenso Game.stormRoof und
// Game.exposed. Von außen lesen das HUD (Warnung), bot.ts und dev/ (Zoo, Test-Einstieg
// ?front, Auswertung).
//
// RAIN wird beim Laden des Moduls gewürfelt – vor FLAKES und CINDERS (README, „Umbauen“):
// game.ts muss dieses Modul vor allen anderen Modulen mit Zufall beim Laden importieren.
import type { Bolt, Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, damp, lerp, rand } from '../../core/util';
import { MARKS } from '../data/enemies';
import { mix3, PLAYER_R, S_DYING, WHITE } from '../common';

/** In diesem Umkreis trifft ein Blitz */
export const BOLT_R = 1.3;
/** Schaden am Spieler bzw. an der Brut */
const BOLT_DMG = 22,
  BOLT_HIT = 4;
/** So lange glimmt das Mal, bevor es einschlägt – einzeln und in der Gewitterfront */
const BOLT_WARN = 1.3,
  BOLT_WARN_FRONT = 0.95;
/** So lange steht der Blitz nach dem Einschlag am Himmel (nur Schau) */
const BOLT_GLOW = 0.32;
/** Ein Blitzableiter fängt, was in diesem Umkreis einschlüge ... */
export const ROD_REACH = 4.2;
/** ... und schleudert die Ladung auf die Brut in diesem Umkreis */
const ROD_ARC = 6,
  ROD_DMG = 5;
/** Schlägt es in eine Lache ein, trifft es alle, die darin stehen – so lange knistert sie nach */
const POOL_DMG = 12,
  POOL_HIT = 4,
  POOL_TIME = 0.6;
/** Gewitterfront: die erste nach so vielen Sekunden, dann in diesem Abstand; Vorwarnung, Dauer, Schonfrist */
const FRONT_FIRST = 50,
  FRONT_EVERY = 42,
  FRONT_WARN = 5,
  FRONT_WARN_LORD = 3.2,
  FRONT_TIME = 9,
  FRONT_COOL = 12;
/** Schwefelgelb der Male und Ableiter, fahles Violett der Blitze */
export const VOLT: RGB = [1, 0.88, 0.3];
const BOLT_COL: RGB = [0.72, 0.7, 1.0];
/** Regen: so viele Fäden fallen in einem Kasten dieser halben Breite und Höhe um die Kamera */
const RAIN_N = 420,
  RAIN_R = 10,
  RAIN_H = 9;
const RAIN = new Float32Array(RAIN_N * 4);
for (let i = 0; i < RAIN.length; i++) RAIN[i] = Math.random();
const RAIN_COL: RGB = [0.5, 0.58, 0.86];
/** Gewitterwolken und Wetterleuchten unter dem Blutmond (die Sturmfeste nutzt die Nordlichtfarben dafür) */
const BLOOD_CLOUD: RGB = [0.2, 0.022, 0.045];
const BLOOD_FLASH: RGB = [1, 0.5, 0.56];
/** Unter dem Blutmond regnet es rot, und rot fahren die Blitze herab: Regen, Schein, Kern und Mal */
const BLOOD_RAIN: RGB = [1, 0.17, 0.2];
const BLOOD_BOLT: RGB = [1, 0.16, 0.2];
const BLOOD_CORE: RGB = [1, 0.74, 0.7];
const BLOOD_MARK: RGB = [1, 0.26, 0.12];

export class Storm {
  /** Blitze: angekündigte und eben eingeschlagene */
  bolts: Bolt[] = [];
  /** Lachen, in die es eben eingeschlagen hat: sie knistern nach */
  private pools: { cells: number[]; t: number }[] = [];
  /** Gewitterfront: 0 = Ruhe, 1 = sie zieht auf, 2 = sie tobt */
  phase = 0;
  private t = 0;
  private warnSecs = FRONT_WARN;
  private holdSecs = FRONT_TIME;
  private next = FRONT_FIRST;
  cool = 0;
  private tick = 0;
  /** 0..1: wie sehr sich der Himmel zuzieht (weich nachgeführt) */
  private mood = 0;
  private strikeT = 6;
  /** Wetterleuchten: Helligkeit (klingt ab) und Richtung; dazu Nachzucken und verzögerter Donner */
  private flash = 0;
  private flashDir = 0;
  private sheetT = 3;
  private flickers: { t: number; v: number }[] = [];
  private thunders: { t: number; vol: number }[] = [];
  /** Wie oft der Blitz den Spieler getroffen hat – und wie viele der Brut er erschlug. */
  shocks = 0;
  kills = 0;

  constructor(private readonly g: Game) {}

  /** Sekunden, bis die Gewitterfront losbricht (0 = keine Warnung läuft) */
  get dueIn(): number {
    return this.phase === 1 ? this.warnSecs - this.t : 0;
  }

  /** Tobt die Gewitterfront gerade? Dann die Sekunden, die sie noch dauert (sonst 0). */
  get left(): number {
    return this.phase === 2 ? Math.max(0.01, this.holdSecs - this.t) : 0;
  }

  /** Farbe des Regens – unter dem Blutmond färbt sich das ganze Unwetter rot */
  private get rainCol(): RGB {
    const g = this.g;
    return g.moon > 0.004 ? mix3(RAIN_COL, BLOOD_RAIN, g.moon) : RAIN_COL;
  }

  /** Farbe des Blitzes: sein Schein und das Licht, das er wirft */
  private get boltCol(): RGB {
    const g = this.g;
    return g.moon > 0.004 ? mix3(BOLT_COL, BLOOD_BOLT, g.moon) : BOLT_COL;
  }

  /** Farbe seines weißglühenden Kerns */
  private get boltCore(): RGB {
    const g = this.g;
    return g.moon > 0.004 ? mix3(WHITE, BLOOD_CORE, g.moon) : WHITE;
  }

  /** Farbe der Male, Funken und Überschläge */
  private get markCol(): RGB {
    const g = this.g;
    return g.moon > 0.004 ? mix3(VOLT, BLOOD_MARK, g.moon) : VOLT;
  }

  /** Die Gewitterfront zieht auf: nach `warn` Sekunden schlägt es `secs` Sekunden lang Blitz auf Blitz ein. */
  start(warn: number, secs: number): void {
    const g = this.g;
    if (this.phase !== 0) return;
    this.phase = 1;
    this.t = 0;
    this.warnSecs = warn;
    this.holdSecs = secs;
    this.sheet(0.9, Math.random() * 6.283, 0.5, 0.6);
    g.sfx.frontWarn();
  }

  /** Der Sturmfürst ruft die Front: sie zieht schneller auf. */
  lordCall(secs: number): void {
    this.start(FRONT_WARN_LORD, secs);
  }

  /** Der Fürst ist gefallen: mit ihm legt sich die Front; Male, die noch glimmen, verlöschen. */
  end(): void {
    this.bolts = this.bolts.filter((b) => b.t >= b.at);
    this.stop();
  }

  /** Die Front legt sich (ihre Zeit ist um). */
  private stop(): void {
    const g = this.g;
    if (this.phase === 0) return;
    this.phase = 0;
    this.cool = FRONT_COOL;
    this.next = g.time + FRONT_EVERY + rand(0, 8);
  }

  /** Wetterleuchten: der Himmel zuckt auf (und noch ein-, zweimal nach), der Donner folgt mit Verzug. */
  private sheet(v: number, dir: number, delay: number, vol: number): void {
    if (v > this.flash) {
      this.flash = v;
      this.flashDir = dir;
    }
    const n = Math.random() < 0.6 ? 2 : 1;
    for (let i = 1; i <= n; i++) this.flickers.push({ t: i * rand(0.07, 0.16), v: v * rand(0.45, 0.85) });
    if (vol > 0) this.thunders.push({ t: delay, vol });
  }

  update(dt: number): void {
    const g = this.g;
    const A = g.arena;
    const out = A.openSky(g.x, g.z);
    // Böen: der Wind schwillt an und ab, in der Front stürmt es
    const tt = g.time;
    this.mood = damp(this.mood, this.phase ? 1 : 0, 1.2, dt);
    g.gust = clamp(0.42 + 0.3 * Math.sin(tt * 0.37) + 0.2 * Math.sin(tt * 0.83 + 1.3) + 0.45 * this.mood, 0.08, 1.2);

    // Wetterleuchten klingt ab und zuckt nach; in der Ferne blitzt es immer wieder
    this.flash = Math.max(0, this.flash - dt * (this.flash > 0.5 ? 6 : 2.2));
    for (const f of this.flickers) {
      f.t -= dt;
      if (f.t <= 0) this.flash = Math.max(this.flash, f.v);
    }
    if (this.flickers.length) this.flickers = this.flickers.filter((f) => f.t > 0);
    this.sheetT -= dt;
    if (this.sheetT <= 0) {
      this.sheetT = rand(3, 8) / (1 + 1.6 * this.mood);
      this.sheet(rand(0.3, 0.7), Math.random() * 6.283, rand(0.7, 2.2), rand(0.16, 0.4));
    }
    for (const th of this.thunders) {
      th.t -= dt;
      if (th.t <= 0) g.sfx.thunder(th.vol);
    }
    if (this.thunders.length) this.thunders = this.thunders.filter((th) => th.t > 0);

    // der Regen prasselt: Spritzer auf dem Boden rings um den Spieler
    let drops = dt * (70 + 60 * this.mood);
    const rc = this.rainCol;
    while (drops > 0 && Math.random() < drops--) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 8;
      const x = g.x + Math.cos(a) * d,
        z = g.z + Math.sin(a) * d;
      if (!A.openSky(x, z)) continue;
      g.parts.spawn(x, A.groundAt(x, z) + 0.02, z, rand(-0.5, 0.5), rand(0.7, 1.5), rand(-0.5, 0.5), rand(0.12, 0.22), 0.028, rc, 9, 0.5);
    }

    for (const r of A.rods) r.hot = Math.max(0, r.hot - dt);
    for (const p of this.pools) p.t += dt;
    if (this.pools.length) this.pools = this.pools.filter((p) => p.t < POOL_TIME);

    if (!g.dead) {
      // die Gewitterfront: sie kommt reihum – solange ein Fürst wütet, ruft nur er sie
      if (this.phase === 0) {
        this.cool = Math.max(0, this.cool - dt);
        if (g.director.hush || g.choice) this.next = Math.max(this.next, tt + 10);
        else if (g.wave >= 2 && tt >= this.next) this.start(FRONT_WARN, FRONT_TIME + Math.min(5, g.wave * 0.3));
      } else {
        this.t += dt;
        if (this.phase === 1) {
          if (this.t >= this.warnSecs) {
            this.phase = 2;
            this.t = 0;
            this.tick = 0;
            g.shake = Math.min(2.5, g.shake + 0.6);
          }
        } else {
          this.tick -= dt;
          if (this.tick <= 0) {
            // im Freien hagelt es Blitze; wer unter Dach steht, hört sie nur noch halb so dicht fallen
            this.tick = rand(0.24, 0.4) * Math.max(0.7, 1 - g.wave * 0.012) * (out ? 1 : 2);
            this.frontBolt(out);
          }
          if (this.t >= this.holdSecs) this.stop();
        }
      }
      // dazwischen: einzelne Blitze, mit den Wellen häufiger. Im Freien gilt ein guter Teil dem Spieler.
      // (in der Pause zwischen zwei Wellen schweigt auch das Gewitter)
      if (!g.director.resting) this.strikeT -= dt;
      if (this.strikeT <= 0 && g.wave >= 1) {
        this.strikeT = rand(0.7, 1.3) * Math.max(3, 6.6 - g.wave * 0.2);
        if (this.phase !== 2) {
          const r = Math.random();
          if (out && tt > 18 && r < 0.45) {
            const a = Math.random() * 6.283,
              d = Math.sqrt(Math.random()) * 1.7;
            this.call(g.x + g.pvx * 0.7 + Math.cos(a) * d, g.z + g.pvz * 0.7 + Math.sin(a) * d, BOLT_WARN);
          } else if (r < 0.7 || !this.atBrood(BOLT_WARN)) {
            // meist irgendwohin: wer die Brut vom Blitz erschlagen sehen will, muss sie ins Freie locken
            const p = A.randomSky(g.x, g.z, 3.5, 17);
            if (p) this.call(p.x, p.z, BOLT_WARN);
          }
        }
      }
    }

    // Male glimmen, Blitze schlagen ein
    const mc = this.markCol,
      core = this.boltCore;
    for (const b of this.bolts) {
      const before = b.t;
      b.t += dt;
      if (before >= b.at) continue;
      if (b.t >= b.at) {
        this.strike(b);
        continue;
      }
      // die Luft knistert: Funken steigen auf, immer dichter
      if (Math.random() < dt * (5 + 22 * (b.t / b.at))) {
        const a = Math.random() * 6.283,
          d = b.rod ? 0.3 : Math.sqrt(Math.random()) * BOLT_R;
        g.parts.spawn(b.x + Math.cos(a) * d, b.y + 0.05, b.z + Math.sin(a) * d, 0, rand(0.8, 2.4), 0, rand(0.2, 0.4), 0.04, Math.random() < 0.3 ? core : mc, -0.6, 1);
      }
    }
    if (this.bolts.length) this.bolts = this.bolts.filter((b) => b.t < b.at + BOLT_GLOW);
  }

  /** Ein Blitz der Front: dicht am Spieler, wenn der im Freien steht – sonst auf die Brut oder irgendwohin. */
  private frontBolt(out: boolean): void {
    const g = this.g;
    const r = Math.random();
    if (out && r < 0.55) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 3.4;
      if (this.call(g.x + g.pvx * 0.55 + Math.cos(a) * d, g.z + g.pvz * 0.55 + Math.sin(a) * d, BOLT_WARN_FRONT)) return;
    }
    if (r > 0.75 && this.atBrood(BOLT_WARN_FRONT)) return;
    const p = g.arena.randomSky(g.x, g.z, 2, 16);
    if (p) this.call(p.x, p.z, BOLT_WARN_FRONT);
  }

  /** Lässt es bei einem Monster einschlagen, das unter freiem Himmel steht. false, wenn es keines gibt. */
  private atBrood(warn: number): boolean {
    const g = this.g;
    const es = g.enemies;
    if (es.length === 0) return false;
    for (let tries = 0; tries < 6; tries++) {
      const e = es[Math.floor(Math.random() * es.length)];
      if (e.state === S_DYING || e.type === 'lord' || !g.arena.openSky(e.x, e.z)) continue;
      if (Math.hypot(e.x - g.x, e.z - g.z) > 22) continue;
      // ein Stück voraus – wer weiterläuft, läuft hinein
      if (this.call(e.x + e.vx * 0.5 + rand(-0.5, 0.5), e.z + e.vz * 0.5 + rand(-0.5, 0.5), warn)) return true;
    }
    return false;
  }

  /**
   * Kündigt einen Blitz an: ein Mal am Boden, nach `warn` Sekunden schlägt er dort ein. Unter Dach
   * schlägt nichts ein; im Schutzkreis eines Blitzableiters fährt der Blitz in dessen Fangstange.
   * (Auch zum Testen in der Konsole: `game.storm.call(x, z, 1)` mit &debug.)
   */
  call(x: number, z: number, warn: number): boolean {
    const g = this.g;
    const A = g.arena;
    if (!A.openSky(x, z) || this.bolts.length >= 40) return false;
    const seed = Math.random() * 100;
    const rod = A.rodNear(x, z, ROD_REACH);
    if (rod) {
      // ist schon einer zu diesem Ableiter unterwegs, bleibt es bei dem
      for (const b of this.bolts) if (b.rod === rod && b.t < b.at) return false;
      this.bolts.push({ x: rod.x, z: rod.z, y: rod.top + 0.9, t: 0, at: warn, rod, pool: [], pts: null, seed });
      return true;
    }
    // weg von Dachkanten: das Mal soll nicht unter die Arkade ragen, wo niemand getroffen wird
    for (let k = 0; k < 8; k++) {
      const dx = Math.cos((k * Math.PI) / 4),
        dz = Math.sin((k * Math.PI) / 4);
      if (!A.openSky(x + dx * BOLT_R * 0.8, z + dz * BOLT_R * 0.8) && !A.isSolid(x + dx * BOLT_R * 0.8, z + dz * BOLT_R * 0.8)) {
        x -= dx * 0.55;
        z -= dz * 0.55;
      }
    }
    if (!A.openSky(x, z)) return false;
    // nicht zwei Male übereinander
    for (const b of this.bolts) if (!b.rod && b.t < b.at && Math.hypot(b.x - x, b.z - z) < BOLT_R) return false;
    this.bolts.push({ x, z, y: A.groundAt(x, z), t: 0, at: warn, rod: null, pool: A.pool(x, z, 48), pts: null, seed });
    if (Math.hypot(x - g.x, z - g.z) < 8) g.sfx.boltWarn();
    return true;
  }

  /** Der Blitz schlägt ein: trifft, wer im Mal steht – oder fährt in den Ableiter, der ihn weiterschleudert. */
  private strike(b: Bolt): void {
    const g = this.g;
    const A = g.arena;
    const dp = Math.hypot(g.x - b.x, g.z - b.z);
    const bc = this.boltCol,
      mc = this.markCol,
      core = this.boltCore;
    // sein Weg: gezackt vom Himmel herab, mit ein, zwei Ästen, die im Leeren enden
    const top = b.y + 17;
    const main: number[] = [];
    let px = b.x + rand(-3, 3),
      pz = b.z + rand(-3, 3);
    const N = 9;
    for (let i = 0; i <= N; i++) {
      const k = i / N,
        j = 0.3 + (1 - k) * 0.95;
      main.push(lerp(px, b.x, k) + (i < N ? rand(-j, j) : 0), lerp(top, b.y, k), lerp(pz, b.z, k) + (i < N ? rand(-j, j) : 0));
    }
    b.pts = [main];
    for (let n = 0; n < 2; n++) {
      const i = 3 * (2 + Math.floor(Math.random() * 4));
      const br = [main[i], main[i + 1], main[i + 2]];
      const a = Math.random() * 6.283;
      for (let k = 1; k <= 3; k++) br.push(br[0] + Math.cos(a) * k * rand(0.7, 1.3), br[1] - k * rand(0.7, 1.5), br[2] + Math.sin(a) * k * rand(0.7, 1.3));
      b.pts.push(br);
    }
    this.sheet(clamp(1.5 - dp * 0.05, 0.55, 1.4), Math.atan2(b.z - g.z, b.x - g.x), 0, 0);
    g.flashes.push({ x: b.x, y: b.y + 1.2, z: b.z, radius: 15, col: bc, t: 0, life: 0.42, ball: 0 });
    g.shake = Math.min(2.5, g.shake + 1.5 / (1 + dp * 0.3));
    g.feel.blast(b.x, b.z, 1);
    if (dp < 7) g.screenFlash = Math.max(g.screenFlash, 0.2 * (1 - dp / 7));
    const vol = clamp(1 - dp / 28, 0.1, 1);
    g.sfx.strike(vol);

    if (b.rod) {
      // gefangen: die Fangstange glüht, die Ladung springt auf die Brut ringsum
      const rod = b.rod;
      rod.hot = 1.3;
      g.parts.burst(rod.x, rod.top + 0.6, rod.z, 26, mc, 5, 0.5, 0.05, 3);
      g.parts.burst(rod.x, rod.top + 0.6, rod.z, 10, core, 3, 0.35, 0.045, 3);
      let n = 0;
      for (const e of g.enemies) {
        if (e.state === S_DYING || e.type === 'lord' || !A.openSky(e.x, e.z)) continue;
        if (Math.hypot(e.x - rod.x, e.z - rod.z) > ROD_ARC) continue;
        g.arcs.push({ pts: [rod.x, rod.top - 0.6, rod.z, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z], t: 0, life: 0.24, col: mc });
        g.marauder.spark(e);
        this.zap(e, ROD_DMG, 0.9);
        if (++n >= 4) break;
      }
      g.sfx.rodCatch(vol);
      if (dp < ROD_REACH + 0.5) g.learn('ableiter');
      return;
    }

    g.rings.push({ x: b.x, z: b.z, radius: BOLT_R * 2.3, col: bc, t: 0, life: 0.32, glow: 1.1 });
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.283,
        v = rand(1.5, 6.5);
      g.parts.spawn(b.x, b.y + 0.1, b.z, Math.cos(a) * v, rand(1.5, 6), Math.sin(a) * v, rand(0.25, 0.6), 0.05, i % 3 === 0 ? core : i % 3 === 1 ? mc : bc, 9, 1);
    }
    g.addDecal(b.x, b.z, 1.9, [0.06, 0.06, 0.1]);
    // getroffen wird nur, wer unter freiem Himmel steht: ein Dach schützt, auch an seiner Kante
    if (!g.dead && dp < BOLT_R + PLAYER_R * 0.5 && A.openSky(g.x, g.z)) this.shock(BOLT_DMG, b.x, b.z);
    for (const e of g.enemies) {
      if (e.state === S_DYING || e.type === 'lord' || !A.openSky(e.x, e.z)) continue;
      if (Math.hypot(e.x - b.x, e.z - b.z) > BOLT_R + e.def.radius) continue;
      // (trockenes Pulver fängt dabei Feuer – in der Lache nicht)
      g.marauder.spark(e);
      this.zap(e, BOLT_HIT, 1.4);
    }
    if (b.pool.length > 0) {
      // das Wasser leitet: wer in der Lache steht, bekommt seinen Teil ab
      const w = A.w;
      const wet = new Set(b.pool);
      this.pools.push({ cells: b.pool, t: 0 });
      const inPool = (x: number, z: number): boolean => wet.has(Math.floor(z) * w + Math.floor(x));
      if (!g.dead && g.dash.t <= 0 && inPool(g.x, g.z)) this.shock(POOL_DMG, b.x, b.z);
      let hit = false;
      for (const e of g.enemies) {
        if (e.state === S_DYING || e.type === 'lord' || e.def.fly > 0 || !inPool(e.x, e.z)) continue;
        this.zap(e, POOL_HIT, 1.3);
        hit = true;
      }
      if (dp < 9 && (hit || inPool(g.x, g.z))) g.learn('lache');
    }
  }

  /** Der Blitz trifft den Spieler – ein Treffer wie jeder andere: Sprung und Schutzsiegel helfen. */
  private shock(dmg: number, x: number, z: number): void {
    const g = this.g;
    const hp = g.hp,
      wards = g.wards;
    g.hurt(dmg, x, z);
    if (g.hp >= hp && g.wards >= wards) return;
    this.shocks++;
    g.parts.burst(g.x, g.y + 0.7, g.z, 14, this.markCol, 3.5, 0.4, 0.045, 2);
  }

  /** Der Blitz trifft ein Monster: Schilde zerspringen, was überlebt, taumelt. Erschlagene zählen als Eigentor. */
  private zap(e: Enemy, dmg: number, daze: number): void {
    const g = this.g;
    const cy = e.y + e.def.fly + e.def.h * 0.5;
    if (e.ward > 0) {
      e.ward = 0;
      e.wardFlash = 1;
      g.parts.burst(e.x, cy, e.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
    }
    e.hp -= dmg;
    e.flash = 1;
    g.parts.burst(e.x, cy, e.z, 8, this.markCol, 3.2, 0.45, 0.05, 1.5);
    if (e.hp > 0) {
      g.brood.stun(e, daze);
      return;
    }
    g.brood.ownGoal(e);
    this.kills++;
    if (Math.hypot(e.x - g.x, e.z - g.z) < 16) g.learn('blitz');
  }

  /**
   * Blitze des Sturmfürsten: die erste Salve schlägt rings um den Spieler ein – das erste Mal dort,
   * wo er gleich steht. Die Nachsalve läuft als Spur vom Fürsten auf ihn zu. Unter Dach und im
   * Schutzkreis der Ableiter verpufft sie.
   */
  lordVolley(e: Enemy, second: boolean): void {
    const g = this.g;
    if (second) {
      const dx = g.x - e.x,
        dz = g.z - e.z;
      const l = Math.hypot(dx, dz) || 1;
      const n = Math.min(10, Math.ceil(l / 1.7) + 2);
      for (let i = 1; i <= n; i++) this.call(e.x + (dx / l) * i * 1.7, e.z + (dz / l) * i * 1.7, 0.6 + i * 0.12);
    } else {
      const n = Math.min(8, 4 + g.lord.count);
      for (let i = 0; i < n; i++) {
        let x = g.x + g.pvx * 0.45,
          z = g.z + g.pvz * 0.45;
        if (i > 0) {
          const a = e.aim + (i / (n - 1)) * 6.283,
            d = rand(1.9, 4);
          x = g.x + Math.cos(a) * d;
          z = g.z + Math.sin(a) * d;
        }
        this.call(x, z, 0.9 + i * 0.12);
      }
    }
    g.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: VOLT, t: 0, life: 0.25, ball: 0 });
    g.sfx.boltWarn();
  }

  /**
   * Farbstimmung: zieht die Front auf, wird es finsterer; zuckt ein Blitz, hellt er auf, was unter
   * freiem Himmel liegt – als kaltes Mondlicht, das der Shader nur dorthin lässt.
   */
  theme(t: Theme): Theme {
    const g = this.g;
    if (!g.arena.hasStorm) return t;
    const f = this.flash,
      m = this.mood;
    const d = 1 - 0.16 * m;
    const km = g.moon * 0.85,
      base = g.arena.def.theme.sky,
      bc = this.boltCol;
    return {
      fog: [t.fog[0] * d + bc[0] * f * 0.035, t.fog[1] * d + bc[1] * f * 0.035, t.fog[2] * d + bc[2] * f * 0.04],
      fogDensity: t.fogDensity * (1 + 0.25 * m),
      ambient: [t.ambient[0] * d + bc[0] * f * 0.07, t.ambient[1] * d + bc[1] * f * 0.07, t.ambient[2] * d + bc[2] * f * 0.07],
      moonDir: t.moonDir,
      moonCol: [t.moonCol[0] * d + bc[0] * f * 0.85, t.moonCol[1] * d + bc[1] * f * 0.85, t.moonCol[2] * d + bc[2] * f * 0.85],
      glow: t.glow,
      glow2: t.glow2,
      // unter dem Blutmond bleiben die Wolken Wolken: dunkelrot statt im grellen Rot des Nordlichts
      sky: km > 0.004 ? { ...t.sky, auroraA: mix3(base.auroraA, BLOOD_CLOUD, km), auroraB: mix3(base.auroraB, BLOOD_FLASH, km) } : t.sky,
      storm: { cover: 0.78 + 0.22 * m, flash: f, dir: this.flashDir },
      mist: t.mist,
    };
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const g = this.g;
    const A = g.arena;
    const w = A.w,
      h = A.h;
    // unter dem Blutmond fällt roter Regen, und rot zucken die Blitze
    const rc = this.rainCol,
      bc = this.boltCol,
      core = this.boltCore,
      mc = this.markCol;
    // roter Regen ist dunkler als fahler: etwas kräftiger, damit er sich vom Himmel abhebt
    const rainA = 1 + 0.5 * g.moon;
    // Regen: Fäden in einem Kasten um die Kamera, vom Wind schräg gelegt. Sie hängen an der Welt,
    // nicht am Blick – und wo ein Dach ist, fällt keiner.
    const gust = g.gust;
    const wx = 2.2 + 4.2 * gust,
      wz = 1.2 + 2.4 * gust;
    const fall = 15;
    const n = Math.round(RAIN_N * (0.62 + 0.38 * this.mood));
    const top = cam.y + 5.5;
    const box = RAIN_R * 2;
    for (let i = 0; i < n; i++) {
      const sp = 0.8 + 0.4 * RAIN[i * 4 + 3];
      const k = (RAIN[i * 4 + 2] + (time * sp * fall) / RAIN_H) % 1;
      const y = top - k * RAIN_H;
      // der Wind treibt den Faden, während er fällt
      let x = RAIN[i * 4] * box + wx * k * (RAIN_H / fall) - cam.x,
        z = RAIN[i * 4 + 1] * box + wz * k * (RAIN_H / fall) - cam.z;
      x = cam.x + (((x % box) + box) % box) - RAIN_R;
      z = cam.z + (((z % box) + box) % box) - RAIN_R;
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
      const ci = cz * w + cx;
      if (!A.sky[ci] || y < A.floor[ci]) continue;
      const len = 0.5 * sp;
      r.add.beam(x, y, z, x - (wx / fall) * len, y + len, z - (wz / fall) * len, cam.x, cam.y, cam.z, 0.013, rc[0], rc[1], rc[2], (0.16 + 0.1 * RAIN[i * 4 + 3]) * rainA);
    }

    // Blitzableiter: ihr Schutzkreis schimmert am Boden – deutlicher, wenn die Front tobt oder sie eben trafen.
    // Unter dem Blutmond wird er weiß, damit er sich von den roten Malen abhebt.
    const ring = g.moon > 0.004 ? mix3(VOLT, WHITE, g.moon) : VOLT;
    for (const rod of A.rods) {
      const d = Math.hypot(rod.x - cam.x, rod.z - cam.z);
      if (d > 22) continue;
      const a = (0.07 + 0.1 * this.mood + 0.5 * rod.hot) * (0.85 + 0.15 * Math.sin(time * 3 + rod.x));
      r.add.ring(rod.x, A.groundAt(rod.x + 1.2, rod.z) + 0.03, rod.z, ROD_REACH, ring[0], ring[1], ring[2], a);
      if (rod.hot > 0) r.add.disc(rx, rz, rod.x, rod.top + 0.6, rod.z, 0.5 + rod.hot * 0.5, VOLT[0], VOLT[1], VOLT[2], rod.hot * 0.8);
    }

    for (const b of this.bolts) {
      if (b.t < b.at) {
        const k = b.t / b.at;
        const flick = 0.62 + 0.38 * Math.sin(time * 34 + b.seed * 9);
        if (b.rod) {
          // der Ableiter zieht ihn auf sich: an der Fangstange sammeln sich die Funken
          r.add.disc(rx, rz, b.x, b.y - 0.2, b.z, 0.22 + 0.4 * k, mc[0], mc[1], mc[2], (0.3 + 0.6 * k) * flick);
        } else {
          // das Mal: ein Ring zieht sich zusammen, die Fläche darin flackert immer heller
          const fy = b.y + 0.03;
          r.add.ring(b.x, fy, b.z, BOLT_R * (1.9 - 0.9 * k), mc[0], mc[1], mc[2], 0.28 + 0.4 * k);
          r.add.floorDisc(b.x, fy - 0.005, b.z, BOLT_R, mc[0], mc[1] * 0.9, mc[2] * 0.75, (0.05 + 0.2 * k) * flick);
          // Lachen, in die er fährt, flimmern mit
          for (let i = 0; i < b.pool.length; i++) {
            const ci = b.pool[i];
            r.add.floorDisc((ci % w) + 0.5, A.floor[ci] + 0.02, ((ci / w) | 0) + 0.5, 0.62, mc[0], mc[1], mc[2], (0.05 + 0.13 * k) * (0.6 + 0.4 * Math.sin(time * 27 + ci)));
          }
        }
        // Vorentladung: ein dünner Faden tastet sich vom Himmel herab
        const sky = b.y + 16;
        const tip = lerp(sky, b.y + 0.3, k * k);
        const jx = Math.sin(time * 61 + b.seed) * 0.12,
          jz = Math.cos(time * 53 + b.seed * 2) * 0.12;
        r.add.beam(b.x + jx * 4, sky, b.z + jz * 4, b.x + jx, tip, b.z + jz, cam.x, cam.y, cam.z, 0.035, bc[0], bc[1], bc[2], (0.1 + 0.3 * k) * flick);
        continue;
      }
      if (!b.pts) continue;
      // der Blitz: breiter, fahler Schein um einen weißen Kern; er zuckt, bevor er verlischt
      const k = (b.t - b.at) / BOLT_GLOW;
      const fade = (1 - k) * (Math.sin(time * 85 + b.seed * 5) > -0.25 ? 1 : 0.3);
      for (let p = 0; p < b.pts.length; p++) {
        const pts = b.pts[p];
        const thin = p > 0 ? 0.5 : 1;
        for (let i = 0; i + 5 < pts.length; i += 3) {
          r.add.beam(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5], cam.x, cam.y, cam.z, 0.2 * thin, bc[0], bc[1], bc[2], fade * 0.3);
          r.add.beam(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5], cam.x, cam.y, cam.z, 0.055 * thin, core[0], core[1], core[2], fade);
        }
      }
      r.add.disc(rx, rz, b.x, b.y + 0.3, b.z, 1.0 - 0.4 * k, bc[0], bc[1], bc[2], fade * 0.7);
      r.add.disc(rx, rz, b.x, b.y + 0.3, b.z, 0.42, core[0], core[1], core[2] * 0.92, fade);
    }

    // Lachen, in die es einschlug: Funken zucken von Zelle zu Zelle über das Wasser
    for (const p of this.pools) {
      const fade = 1 - p.t / POOL_TIME;
      const cs = p.cells;
      for (let i = 0; i < cs.length; i++) {
        const ci = cs[i];
        r.add.floorDisc((ci % w) + 0.5, A.floor[ci] + 0.02, ((ci / w) | 0) + 0.5, 0.66, mc[0], mc[1], mc[2], fade * (0.1 + 0.2 * Math.random()));
      }
      const arcs = Math.min(10, cs.length);
      for (let i = 0; i < arcs; i++) {
        const a = cs[Math.floor(Math.random() * cs.length)],
          c = cs[Math.floor(Math.random() * cs.length)];
        const ax = (a % w) + Math.random(),
          az = ((a / w) | 0) + Math.random(),
          bx = (c % w) + Math.random(),
          bz = ((c / w) | 0) + Math.random();
        if (Math.hypot(ax - bx, az - bz) > 3) continue;
        r.add.beam(ax, A.floor[a] + 0.06, az, bx, A.floor[c] + 0.06, bz, cam.x, cam.y, cam.z, 0.035, core[0], core[1] * 0.95, core[2] * 0.6, fade);
      }
    }
  }

  /** Male glimmen schwefelgelb; getroffene Ableiter glühen nach. */
  lights(L: LightSet): void {
    const markCol = this.markCol;
    for (const b of this.bolts) {
      if (b.t >= b.at) continue;
      const k = 0.08 + 0.22 * (b.t / b.at);
      L.add(b.x, b.y + 0.4, b.z, b.rod ? 4 : 2.6, markCol[0] * k, markCol[1] * k, markCol[2] * k);
    }
    for (const rod of this.g.arena.rods) {
      if (rod.hot <= 0) continue;
      const k = rod.hot * 1.1;
      L.add(rod.x, rod.top - 0.5, rod.z, 9, VOLT[0] * k, VOLT[1] * k, VOLT[2] * k);
    }
  }
}
