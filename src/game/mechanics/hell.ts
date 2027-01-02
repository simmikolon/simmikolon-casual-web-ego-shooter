// Die Hölle: Funken treiben im heißen Wind, ab und zu stürzt ein Glutbrocken herab, und reihum
// (oder auf Geheiß des Höllenfürsten) bricht der Funkensturm los. Dann regnet es Glut: wer unter
// freiem Himmel bleibt, wird heiß und fängt Feuer – nur ein Dach schützt, das Radar zeigt das
// nächste. Wo ein Glutbrocken einschlägt, brennt es eine Weile weiter (Brandherd).
//
// Glut auf der Haut sammelt sich auch anderswo: in der Lava, durch die Pechschädel des Fürsten
// und die Glutsäulen des Aschefürsten (Game ruft addSear). Böe und Wind (Game.gust, windA,
// driftX/Z) teilen sich Funkenflug und Kulisse. Von außen lesen das HUD
// (Warnung, Glut, Radar), bot.ts, app/ambience.ts (Ton) und dev/ (Zoo, Test-Einstieg ?funkensturm,
// Auswertung).
//
// CINDERS wird beim Laden des Moduls gewürfelt (README, „Umbauen“).
import type { Enemy, Meteor, Blaze } from '../entities';
import type { Game } from '../game';
import type { Camera, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, damp, rand } from '../../core/util';
import { INFERNO, MARKS } from '../data/enemies';
import { BURN_TIME, EMBER_COLS, FLAME, mix3, PLAYER_R, S_DYING, S_SPAWN, WHITE } from '../common';

/** Die helle Glut der Funken – ihr Rot ist INFERNO, die Farbe des Höllenfürsten */
const CINDER_HOT: RGB = [1, 0.8, 0.34];
/** Schlacke, die ein Glutbrocken beim Einschlag verspritzt */
const SLAG: RGB = [0.2, 0.1, 0.07];
/** Funkenflug: so viele Funken treiben in einem Kasten dieser halben Breite und Höhe um die Kamera (x, z, Phase, Eigenart je Funke) */
const CINDER_N = 900,
  CINDER_R = 10,
  CINDER_H = 8;
/** ... so viele davon treiben schon bei ruhigem Himmel; der Rest kommt mit dem Sturm */
const CINDER_CALM = 0.3;
/** Glutfegen: so viele Schlieren aus Funken jagt der Sturm dicht über den Boden */
const CINDER_SWEEP = 110;
const CINDERS = new Float32Array(CINDER_N * 4);
for (let i = 0; i < CINDERS.length; i++) CINDERS[i] = Math.random();
/** ... so schnell steigen sie, solange der Himmel ruhig ist – und so schnell stürzen sie im Sturm */
const CINDER_UP = 0.55,
  CINDER_DOWN = 3.6;
/** Funkensturm: der erste nach so vielen Sekunden, dann in diesem Abstand; Vorwarnung, Dauer, Schonfrist */
const CINDER_FIRST = 46,
  CINDER_EVERY = 44,
  CINDER_WARN = 5,
  CINDER_WARN_LORD = 3.2,
  CINDER_TIME = 9,
  CINDER_COOL = 12;
/** Dorthin verglühen Nebel, Grundlicht und Himmel im Funkensturm */
const CINDER_VEIL: RGB = [0.3, 0.085, 0.03],
  CINDER_AMB: RGB = [0.4, 0.17, 0.09],
  CINDER_TOP: RGB = [0.12, 0.02, 0.012],
  CINDER_GLOW: RGB = [0.95, 0.3, 0.06];
/**
 * Glut auf der Haut: so schnell wird man im Funkensturm unter freiem Himmel heiß – und so schnell
 * kühlt man wieder ab: unter einem Dach bzw. im Freien, wenn der Himmel ruhig ist.
 */
const SEAR_RISE = 1 / 3.4,
  SEAR_COOL = 1 / 1.3,
  SEAR_FADE = 1 / 3.2;
/** Wer brennt, verliert so viel je Schlag, in diesem Takt ... */
const SEAR_DMG = 4,
  SEAR_TICK = 0.5;
/** ... bis die Glut unter diese Marke gekühlt ist */
export const SEAR_OUT = 0.45;
/** So viel Glut bleibt je Schlag kleben, wenn man durch die Lava watet */
export const LAVA_SEAR = 0.22;
/** Glutbrocken: in diesem Umkreis trifft er */
export const METEOR_R = 1.35;
/** ... mit diesem Schaden am Spieler bzw. an der Brut; so viel Glut bleibt an einem Getroffenen kleben */
const METEOR_DMG = 20,
  METEOR_HIT = 6;
export const METEOR_SEAR = 0.3;
/** So lange glimmt sein Mal, bevor er einschlägt – einzeln und im Funkensturm; die letzten Augenblicke davon sieht man ihn stürzen */
const METEOR_WARN = 1.5,
  METEOR_WARN_STORM = 1.05,
  METEOR_FALL = 0.6;
/** ... aus dieser Höhe; danach glüht der Krater so lange nach (nur Schau) */
const METEOR_TOP = 15,
  METEOR_REST = 0.5;
/** Brandherd: was ein Glutbrocken hinterlässt – Dauer, Radius, Schaden je Schlag samt Takt, Glut je Schlag, Höchstzahl */
const FIRE_TIME = 5.5,
  FIRE_R = 1.0,
  FIRE_DMG = 4,
  FIRE_GRACE = 0.12,
  FIRE_TICK = 0.5,
  FIRE_SEAR = 0.2,
  FIRE_MAX = 22;
/** Pechschädel des Höllenfürsten: so viel Glut bleibt an einem kleben */
export const PITCH_SEAR = 0.34;

export class Hell {
  /** Funkensturm: 0 = Ruhe, 1 = er zieht auf, 2 = er tobt */
  phase = 0;
  private t = 0;
  private warnSecs = CINDER_WARN;
  private holdSecs = CINDER_TIME;
  private next = CINDER_FIRST;
  cool = 0;
  private tick = 0;
  /** 0..1: wie sehr er tobt (weich nachgeführt) – danach richten sich Himmel, Nebel und Funkenflug */
  fury = 0;
  /** so weit sind die Funken schon gestiegen (im Sturm: gefallen) */
  private rise = 0;
  /** Zeit bis zum nächsten einzelnen Glutbrocken zwischen den Stürmen */
  private meteorT = 9;
  meteors: Meteor[] = [];
  blazes: Blaze[] = [];
  /** 0..1: Glut auf der Haut – ist sie voll, brennt man */
  sear = 0;
  /** der Spieler brennt, bis er abgekühlt ist */
  ablaze = false;
  private searT = 0;
  /** das nächste Dach (zu Fuß), solange der Funkensturm droht oder tobt und man im Freien steht – das Radar zeigt dorthin */
  shelter: { x: number; z: number } | null = null;
  private shelterT = 0;
  /** Uhr für die Schläge der Brandherde (wie Game.lavaT) */
  blazeT = 0;
  /** Für die Auswertung: Funkenstürme, wie oft der Spieler Feuer fing, in einem Brandherd stand und von einem Glutbrocken getroffen wurde – und wie viele der Brut einer erschlug */
  storms = 0;
  ignitions = 0;
  fireBurns = 0;
  meteorHits = 0;
  meteorKills = 0;

  constructor(private readonly g: Game) {}

  /** Sekunden, bis der Funkensturm losbricht (0 = keine Warnung läuft) */
  get dueIn(): number {
    return this.phase === 1 ? this.warnSecs - this.t : 0;
  }

  /** Tobt der Funkensturm gerade? Dann die Sekunden, die er noch dauert (sonst 0). */
  get left(): number {
    return this.phase === 2 ? Math.max(0.01, this.holdSecs - this.t) : 0;
  }

  /** Der Funkensturm zieht auf: nach `warn` Sekunden regnet es `secs` Sekunden lang Funken und Glutbrocken. */
  start(warn: number, secs: number): void {
    const g = this.g;
    if (this.phase !== 0) return;
    this.phase = 1;
    this.t = 0;
    this.warnSecs = warn;
    this.holdSecs = secs;
    this.storms++;
    g.sfx.cinderWarn();
  }

  /** Der Höllenfürst ruft den Funkensturm: er zieht schneller auf. */
  lordCall(secs: number): void {
    this.start(CINDER_WARN_LORD, secs);
  }

  /** Der Fürst ist gefallen: der Funkensturm legt sich; Glutbrocken, deren Mal erst glimmt, bleiben am Himmel. */
  end(): void {
    this.meteors = this.meteors.filter((m) => m.t >= m.at - METEOR_FALL);
    this.stop();
  }

  /** Der Spieler kommt erst jetzt unter diesen Himmel (mechanics/stationen.ts): bis zum ersten Sturm bleibt ihm so viel Zeit wie sonst zu Beginn. */
  wake(): void {
    this.next = this.g.time + CINDER_FIRST;
    this.meteorT = 9;
  }

  /** Der Funkensturm legt sich (seine Zeit ist um, oder der Fürst ist gefallen). */
  private stop(): void {
    const g = this.g;
    if (this.phase === 0) return;
    this.phase = 0;
    this.cool = CINDER_COOL;
    this.next = g.time + CINDER_EVERY + rand(0, 8);
  }

  /**
   * Der Himmel der Hölle: Funken treiben im heißen Wind, ab und zu stürzt ein Glutbrocken herab –
   * und reihum bricht der Funkensturm los. Dann regnet es Glut: wer unter freiem Himmel bleibt,
   * fängt Feuer. Nur ein Dach schützt.
   */
  update(dt: number): void {
    const g = this.g;
    const A = g.arena;
    const out = A.openSky(g.x, g.z);
    const tt = g.time;
    // er schwillt an, sobald er sich ankündigt, und flaut danach langsam ab
    const raging = this.phase === 2;
    this.fury = damp(this.fury, raging ? 1 : this.phase === 1 ? 0.3 : 0, raging ? 2.2 : 0.8, dt);
    const c = this.fury;
    // der heiße Wind dreht langsam und trägt die Funken mit; im Sturm fegt er über den Krater
    g.gust = clamp(0.3 + 0.14 * Math.sin(tt * 0.33) + 0.1 * Math.sin(tt * 0.81 + 1.3) + 0.85 * c, 0.08, 1.3);
    g.windA = 2.2 + 0.6 * Math.sin(tt * 0.06) + 0.3 * Math.sin(tt * 0.17 + 2);
    const ws = 0.4 + 6 * g.gust;
    const ux = Math.cos(g.windA),
      uz = Math.sin(g.windA);
    g.driftX += ux * ws * dt;
    g.driftZ += uz * ws * dt;
    this.rise += (CINDER_UP * (1 - c) - CINDER_DOWN * c * c) * dt;

    // im Sturm prasseln die Funken auf den Boden rings um den Spieler und zerstieben
    let hits = dt * 90 * c * c;
    while (hits > 0 && Math.random() < hits--) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 9;
      const x = g.x + Math.cos(a) * d,
        z = g.z + Math.sin(a) * d;
      if (!A.openSky(x, z)) continue;
      g.parts.spawn(x, A.surfaceAt(x, z) + 0.03, z, ux * 1.4 + rand(-0.8, 0.8), rand(0.6, 1.9), uz * 1.4 + rand(-0.8, 0.8), rand(0.2, 0.5), 0.035, Math.random() < 0.3 ? CINDER_HOT : INFERNO, 7, 1);
      if (Math.random() < 0.3) g.sfx.crackle(out ? c : 0.35 * c);
    }

    if (!g.dead) {
      // der Funkensturm kommt reihum – solange ein Fürst wütet oder sich ankündigt, ruft nur er ihn
      if (this.phase === 0) {
        this.cool = Math.max(0, this.cool - dt);
        if (g.director.hush || g.choice) this.next = Math.max(this.next, tt + 10);
        else if (g.wave >= 2 && tt >= this.next) this.start(CINDER_WARN, CINDER_TIME + Math.min(5, g.wave * 0.3));
      } else {
        this.t += dt;
        if (this.phase === 1) {
          if (this.t >= this.warnSecs) {
            this.phase = 2;
            this.t = 0;
            this.tick = 0.25;
            g.shake = Math.min(2.5, g.shake + 0.7);
            g.sfx.cinderBreak();
          }
        } else {
          this.tick -= dt;
          if (this.tick <= 0) {
            // im Freien hagelt es Glutbrocken; wer unter Dach steht, hört sie nur noch halb so dicht fallen
            this.tick = rand(0.34, 0.56) * Math.max(0.7, 1 - g.wave * 0.012) * (out ? 1 : 1.8);
            this.stormMeteor(out);
          }
          if (this.t >= this.holdSecs) this.stop();
        }
      }
      // dazwischen: einzelne Glutbrocken, mit den Wellen häufiger. Im Freien gilt ein guter Teil dem Spieler.
      // (in der Pause zwischen zwei Wellen fällt keiner)
      if (!g.director.resting && !g.match) this.meteorT -= dt;
      if (this.meteorT <= 0 && g.wave >= 1) {
        this.meteorT = rand(0.7, 1.3) * Math.max(3.4, 7.4 - g.wave * 0.2);
        if (this.phase !== 2) {
          const r = Math.random();
          if (out && tt > 18 && r < 0.4) {
            const a = Math.random() * 6.283,
              d = Math.sqrt(Math.random()) * 1.8;
            this.call(g.x + g.pvx * 0.8 + Math.cos(a) * d, g.z + g.pvz * 0.8 + Math.sin(a) * d, METEOR_WARN);
          } else if (r < 0.7 || !this.atBrood(METEOR_WARN)) {
            // meist irgendwohin: wer die Brut erschlagen sehen will, muss sie ins Freie locken
            const p = A.randomSky(g.x, g.z, 3.5, 18);
            if (p) this.call(p.x, p.z, METEOR_WARN);
          }
        }
      }
      // im Sturm fängt auch die Brut Feuer, die unter freiem Himmel steht – sie schwelt aber nur
      // (Blutschwingen sind im Funkenflug zu Hause: ihnen tut er nichts)
      if (this.phase === 2) {
        for (const e of g.enemies) {
          if (e.state === S_DYING || e.state === S_SPAWN || e.type === 'lord' || e.type === 'skull' || e.type === 'wraith' || e.type === 'bat') continue;
          if (e.burn > 0.4 || Math.random() > dt * 0.16 || !A.openSky(e.x, e.z)) continue;
          e.burn = 1.3;
        }
      }
      this.updateSear(dt, out);
    }
    // wohin? Solange der Sturm droht oder tobt (oder man brennt), sucht das Radar das nächste Dach
    if (!g.dead && out && (this.phase !== 0 || this.ablaze)) {
      this.shelterT -= dt;
      if (this.shelterT <= 0) {
        this.shelterT = 0.3;
        this.shelter = A.nearestRoof(g.x, g.z);
      }
    } else {
      this.shelter = null;
      this.shelterT = 0;
    }
    if (this.meteors.length) this.updateMeteors(dt);
    if (this.blazes.length || this.blazeT !== 0) this.updateBlazes(dt);
  }

  /** Ein Glutbrocken des Sturms: dicht am Spieler, wenn der im Freien steht – sonst auf die Brut oder irgendwohin. */
  private stormMeteor(out: boolean): void {
    const g = this.g;
    const r = Math.random();
    if (out && r < 0.5) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 3.6;
      if (this.call(g.x + g.pvx * 0.6 + Math.cos(a) * d, g.z + g.pvz * 0.6 + Math.sin(a) * d, METEOR_WARN_STORM)) return;
    }
    if (r > 0.72 && this.atBrood(METEOR_WARN_STORM)) return;
    const p = g.arena.randomSky(g.x, g.z, 2, 17);
    if (p) this.call(p.x, p.z, METEOR_WARN_STORM);
  }

  /** Lässt einen Glutbrocken auf ein Monster stürzen, das unter freiem Himmel steht. false, wenn es keines gibt. */
  private atBrood(warn: number): boolean {
    const g = this.g;
    const es = g.enemies;
    if (es.length === 0) return false;
    for (let tries = 0; tries < 6; tries++) {
      const e = es[Math.floor(Math.random() * es.length)];
      if (e.state === S_DYING || e.type === 'lord' || !g.arena.openSky(e.x, e.z)) continue;
      if (Math.hypot(e.x - g.x, e.z - g.z) > 22) continue;
      // ein Stück voraus – wer weiterläuft, läuft hinein
      if (this.call(e.x + e.vx * 0.6 + rand(-0.5, 0.5), e.z + e.vz * 0.6 + rand(-0.5, 0.5), warn)) return true;
    }
    return false;
  }

  /**
   * Kündigt einen Glutbrocken an: ein Mal am Boden, nach `warn` Sekunden schlägt er dort ein.
   * Unter ein Dach fällt keiner. (Auch zum Testen in der Konsole: `game.hell.call(x, z, 1.5)` mit &debug.)
   */
  call(x: number, z: number, warn: number): boolean {
    const g = this.g;
    const A = g.arena;
    if (!A.openSky(x, z) || this.meteors.length >= 36) return false;
    // weg von Dachkanten: das Mal soll nicht unter den Baldachin ragen, wo niemand getroffen wird
    for (let k = 0; k < 8; k++) {
      const dx = Math.cos((k * Math.PI) / 4),
        dz = Math.sin((k * Math.PI) / 4);
      if (!A.openSky(x + dx * METEOR_R * 0.8, z + dz * METEOR_R * 0.8) && !A.isSolid(x + dx * METEOR_R * 0.8, z + dz * METEOR_R * 0.8)) {
        x -= dx * 0.55;
        z -= dz * 0.55;
      }
    }
    if (!A.openSky(x, z)) return false;
    // nicht zwei Male übereinander
    for (const m of this.meteors) if (m.t < m.at && Math.hypot(m.x - x, m.z - z) < METEOR_R) return false;
    // er kommt mit dem Wind schräg herein
    const slant = 3 + 4 * g.gust;
    this.meteors.push({
      x,
      z,
      y: A.surfaceAt(x, z),
      r: METEOR_R,
      t: 0,
      at: Math.max(warn, METEOR_FALL),
      dmg: METEOR_DMG,
      ox: -Math.cos(g.windA) * slant + rand(-1.2, 1.2),
      oz: -Math.sin(g.windA) * slant + rand(-1.2, 1.2),
      seed: Math.random() * 100,
    });
    if (Math.hypot(x - g.x, z - g.z) < 9) g.sfx.meteorWarn();
    return true;
  }

  private updateMeteors(dt: number): void {
    const g = this.g;
    for (const m of this.meteors) {
      const before = m.t;
      m.t += dt;
      if (before >= m.at) continue;
      if (m.t >= m.at) {
        this.impact(m);
        continue;
      }
      // das Mal glimmt: Funken steigen auf, immer dichter
      if (Math.random() < dt * (5 + 20 * (m.t / m.at))) {
        const a = Math.random() * 6.283,
          d = Math.sqrt(Math.random()) * m.r;
        g.parts.spawn(m.x + Math.cos(a) * d, m.y + 0.05, m.z + Math.sin(a) * d, 0, rand(0.7, 2), 0, rand(0.22, 0.42), 0.04, Math.random() < 0.3 ? CINDER_HOT : INFERNO, -0.5, 1);
      }
      // im Sturz zieht er einen Schweif aus Glut hinter sich her
      const left = m.at - m.t;
      if (left < METEOR_FALL) {
        const k = left / METEOR_FALL;
        let n = dt * 80;
        while (n > 0 && Math.random() < n--) {
          g.parts.spawn(m.x + m.ox * k + rand(-0.18, 0.18), m.y + METEOR_TOP * k + rand(-0.18, 0.18), m.z + m.oz * k + rand(-0.18, 0.18), rand(-0.6, 0.6), rand(-0.4, 1.2), rand(-0.6, 0.6), rand(0.3, 0.65), 0.07, FLAME[Math.floor(Math.random() * 3)], 1.5, 1);
        }
      }
    }
    this.meteors = this.meteors.filter((m) => m.t < m.at + METEOR_REST);
  }

  /**
   * Der Glutbrocken schlägt ein: trifft, wer im Mal unter freiem Himmel steht – auch die eigene
   * Brut – und hinterlässt einen Brandherd.
   */
  private impact(m: Meteor): void {
    const g = this.g;
    const A = g.arena;
    const dp = Math.hypot(g.x - m.x, g.z - m.z);
    const lava = A.inLava(m.x, m.z);
    g.flashes.push({ x: m.x, y: m.y + 0.8, z: m.z, radius: 11, col: INFERNO, t: 0, life: 0.4, ball: 1.1 });
    g.rings.push({ x: m.x, z: m.z, radius: m.r * 2.3, col: INFERNO, t: 0, life: 0.34, glow: 1 });
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.283,
        v = rand(1.5, 7);
      g.parts.spawn(m.x, m.y + 0.12, m.z, Math.cos(a) * v, rand(2, 7.5), Math.sin(a) * v, rand(0.3, 0.8), i % 4 === 0 ? 0.09 : 0.055, i % 3 === 0 ? CINDER_HOT : FLAME[i % 3], 9, 1);
    }
    // Schlacke fliegt davon
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * 6.283,
        v = rand(1, 4);
      g.parts.spawn(m.x, m.y + 0.15, m.z, Math.cos(a) * v, rand(3, 6.5), Math.sin(a) * v, rand(0.5, 0.9), 0.07, SLAG, 12, 0);
    }
    g.shake = Math.min(2.5, g.shake + 1.6 / (1 + dp * 0.3));
    g.feel.blast(m.x, m.z, 1.3);
    if (dp < 7) g.screenFlash = Math.max(g.screenFlash, 0.16 * (1 - dp / 7));
    g.sfx.meteor(clamp(1 - dp / 30, 0.08, 1));
    if (!lava) g.sootMark(m.x, m.z, 2.1, [0.07, 0.035, 0.03]);

    // getroffen wird nur, wer unter freiem Himmel steht: ein Dach schützt, auch an seiner Kante
    if (!g.dead && dp < m.r + PLAYER_R * 0.5 && Math.abs(g.y - m.y) < 1.3 && A.openSky(g.x, g.z)) {
      const hp = g.hp,
        wards = g.wards;
      g.hurt(m.dmg, m.x, m.z);
      if (g.hp < hp || g.wards < wards) this.meteorHits++;
      if (g.hp < hp && !g.dead) this.addSear(METEOR_SEAR);
    }
    for (const e of g.enemies) {
      if (e.state === S_DYING || e.type === 'lord' || !A.openSky(e.x, e.z)) continue;
      if (Math.hypot(e.x - m.x, e.z - m.z) > m.r + e.def.radius || Math.abs(e.y - m.y) > 1.6) continue;
      this.crush(e);
    }
    // was er trifft, brennt eine Weile weiter – in der Glut und im Wasser nicht
    if (!lava && !A.inWater(m.x, m.z)) {
      if (this.blazes.length >= FIRE_MAX) this.blazes.shift();
      this.blazes.push({ x: m.x, y: m.y, z: m.z, r: FIRE_R, t: 0, life: FIRE_TIME * rand(0.85, 1.15), seed: Math.random() * 100 });
    }
  }

  /** Der Glutbrocken trifft ein Monster: Schilde zerspringen; was überlebt, brennt und taumelt. Erschlagene zählen als Eigentor. */
  private crush(e: Enemy): void {
    const g = this.g;
    const cy = e.y + e.def.fly + e.def.h * 0.5;
    if (e.ward > 0) {
      e.ward = 0;
      e.wardFlash = 1;
      g.parts.burst(e.x, cy, e.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
    }
    e.hp -= METEOR_HIT;
    e.flash = 1;
    e.burn = Math.max(e.burn, BURN_TIME);
    g.parts.burst(e.x, cy, e.z, 8, INFERNO, 3.2, 0.45, 0.05, 1.5);
    if (e.hp > 0) {
      g.brood.stun(e, 0.8);
      return;
    }
    g.brood.ownGoal(e);
    this.meteorKills++;
    if (Math.hypot(e.x - g.x, e.z - g.z) < 16) g.learn('brocken');
  }

  /** Brandherde: es brennt, wo ein Glutbrocken einschlug – wer hindurchläuft, fängt Feuer. */
  private updateBlazes(dt: number): void {
    const g = this.g;
    let inFire = false;
    for (const b of this.blazes) {
      b.t += dt;
      const k = Math.min(1, b.t * 5, (b.life - b.t) / 1.2);
      if (k <= 0) continue;
      // Flammen züngeln, Funken steigen (nur in Sichtweite)
      if (Math.random() < dt * 20 * k && Math.hypot(b.x - g.x, b.z - g.z) < 26) {
        const a = Math.random() * 6.283,
          d = Math.sqrt(Math.random()) * b.r * 0.8;
        g.parts.spawn(b.x + Math.cos(a) * d, b.y + 0.08, b.z + Math.sin(a) * d, rand(-0.25, 0.25), rand(0.9, 2.4), rand(-0.25, 0.25), rand(0.3, 0.7), rand(0.04, 0.075), FLAME[Math.floor(Math.random() * 3)], -1.2, 1);
      }
      // was erlischt, brennt nicht mehr
      if (k < 0.4) continue;
      if (!g.dead && g.dash.t <= 0 && Math.abs(g.y - b.y) < 1 && Math.hypot(g.x - b.x, g.z - b.z) < b.r + PLAYER_R * 0.4) inFire = true;
      for (const e of g.enemies) {
        if (e.burn > 1 || e.def.fly > 0 || e.state === S_DYING || e.type === 'lord') continue;
        if (Math.abs(e.y - b.y) > 1 || Math.hypot(e.x - b.x, e.z - b.z) > b.r + e.def.radius * 0.5) continue;
        e.burn = BURN_TIME;
      }
    }
    if (this.blazes.length) this.blazes = this.blazes.filter((b) => b.t < b.life);
    // die Uhr läuft wie in der Glut: eine kurze Schonfrist, dann Schlag auf Schlag
    if (inFire) {
      this.blazeT += dt;
      if (this.blazeT >= FIRE_GRACE) {
        this.blazeT -= FIRE_TICK;
        this.fireBurns++;
        this.flame(FIRE_DMG);
        this.addSear(FIRE_SEAR);
      }
    } else this.blazeT = this.blazeT > 0 ? Math.max(0, this.blazeT - dt * 0.5) : Math.min(0, this.blazeT + dt);
  }

  /**
   * Glut auf der Haut: im Funkensturm wird heiß, wer unter freiem Himmel steht – und fängt Feuer,
   * wenn er bleibt. Dann brennt er, bis er abgekühlt ist: unter einem Dach geht das schnell.
   */
  private updateSear(dt: number, out: boolean): void {
    const g = this.g;
    if (this.phase === 2 && out) this.sear = Math.min(1, this.sear + SEAR_RISE * dt);
    else this.sear = Math.max(0, this.sear - (out ? SEAR_FADE : SEAR_COOL) * dt);
    if (!this.ablaze) {
      if (this.sear >= 1) {
        this.ablaze = true;
        this.searT = SEAR_TICK * 0.5;
        this.ignitions++;
        g.notes.shout("YOU'RE BURNING!", INFERNO, 1.4);
        g.sfx.ignite();
      }
      return;
    }
    if (this.sear < SEAR_OUT) {
      this.ablaze = false;
      g.sfx.douse();
      return;
    }
    this.searT += dt;
    if (this.searT >= SEAR_TICK) {
      this.searT -= SEAR_TICK;
      this.flame(SEAR_DMG);
    }
  }

  /** Glut bleibt an einem kleben: Glutbrocken, Brandherd, Pechschädel, Lava. Nur in der Hölle. */
  addSear(k: number): void {
    const g = this.g;
    if (g.arena.hasEmbers && !g.dead) this.sear = Math.min(1, this.sear + k);
  }

  /** Flammen zehren am Spieler – wie die Glut kein Treffer von außen: keine Unverwundbarkeit, kein Richtungspfeil. */
  private flame(dmg: number): void {
    const g = this.g;
    if (g.dead || g.rules.won) return;
    g.hp -= dmg * g.toll;
    g.hurtFlash = Math.max(g.hurtFlash, 0.42);
    g.shake = Math.min(2.5, g.shake + 0.3);
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * 6.283;
      g.parts.spawn(g.x + Math.cos(a) * 0.3, g.y + rand(0.1, 0.9), g.z + Math.sin(a) * 0.3, Math.cos(a) * rand(0.2, 1), rand(1.2, 2.8), Math.sin(a) * rand(0.2, 1), rand(0.25, 0.5), 0.05, EMBER_COLS[i % 3], -1, 1);
    }
    g.sfx.sizzle(true);
    if (g.hp <= 0) g.die();
  }

  /**
   * Glutbrocken des Höllenfürsten: die erste Salve stürzt rings um den Spieler herab – der erste
   * dorthin, wo er gleich steht. Die Nachsalve läuft als Spur vom Fürsten auf ihn zu. Unter ein
   * Dach fällt keiner (dort lässt er stattdessen Glutsäulen aus dem Boden brechen, siehe volley).
   */
  lordVolley(e: Enemy, second: boolean): void {
    const g = this.g;
    if (second) {
      const dx = g.x - e.x,
        dz = g.z - e.z;
      const l = Math.hypot(dx, dz) || 1;
      const n = Math.min(9, Math.ceil(l / 1.9) + 2);
      for (let i = 1; i <= n; i++) this.call(e.x + (dx / l) * i * 1.9, e.z + (dz / l) * i * 1.9, 0.75 + i * 0.12);
    } else {
      const n = Math.min(8, 4 + g.lord.stufe);
      for (let i = 0; i < n; i++) {
        let x = g.x + g.pvx * 0.5,
          z = g.z + g.pvz * 0.5;
        if (i > 0) {
          const a = e.aim + (i / (n - 1)) * 6.283,
            d = rand(2.2, 4.4);
          x = g.x + Math.cos(a) * d;
          z = g.z + Math.sin(a) * d;
        }
        this.call(x, z, 1.0 + i * 0.12);
      }
    }
    g.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: INFERNO, t: 0, life: 0.25, ball: 0 });
    g.sfx.meteorWarn();
  }

  /** Funkensturm: Nebel, Grundlicht und Himmel verglühen – der Krater steht in Flammen, die Vulkane brechen aus. */
  theme(t: Theme): Theme {
    const g = this.g;
    const c = this.fury;
    if (!g.arena.hasEmbers || c < 0.004) return t;
    const s = t.sky;
    return {
      fog: mix3(t.fog, CINDER_VEIL, 0.62 * c),
      fogDensity: t.fogDensity * (1 + 1.1 * c),
      ambient: mix3(t.ambient, CINDER_AMB, 0.55 * c),
      moonDir: t.moonDir,
      moonCol: mix3(t.moonCol, CINDER_GLOW, 0.28 * c),
      glow: t.glow,
      glow2: t.glow2,
      // (hell über 1: so sehr wütet der Himmel – siehe SKY_FS)
      sky: { ...s, top: mix3(s.top, CINDER_TOP, 0.7 * c), horizon: mix3(s.horizon, CINDER_GLOW, 0.5 * c), hell: (s.hell ?? 1) + c },
      clouds: t.clouds && Math.min(1, t.clouds + 0.32 * c),
      mist: t.mist,
    };
  }

  /** Lichter der Hölle: Male glimmen, Krater glühen nach, Brandherde flackern (nur in der Nähe – die Lichter sind knapp). */
  lights(r: Renderer, cam: Camera, time: number): void {
    const L = r.lights;
    let n = 0;
    for (const m of this.meteors) {
      if (n >= 8) break;
      if (Math.hypot(m.x - cam.x, m.z - cam.z) > 28) continue;
      if (m.t < m.at) {
        const k = 0.12 + 0.34 * (m.t / m.at);
        L.add(m.x, m.y + 0.5, m.z, 3, k, 0.36 * k, 0.07 * k);
      } else {
        const k = (1 - (m.t - m.at) / METEOR_REST) * 0.6;
        L.add(m.x, m.y + 0.8, m.z, 4.5, k, 0.4 * k, 0.08 * k);
      }
      n++;
    }
    n = 0;
    for (const b of this.blazes) {
      if (n >= 6) break;
      if (Math.hypot(b.x - cam.x, b.z - cam.z) > 24) continue;
      const k = Math.min(1, b.t * 5, (b.life - b.t) / 1.2) * (0.62 + 0.12 * Math.sin(time * 13 + b.seed));
      L.add(b.x, b.y + 0.6, b.z, 4.2, k, 0.4 * k, 0.08 * k);
      n++;
    }
  }

  /**
   * Funkenflug: Funken in einem Kasten um die Kamera. Sie hängen an der Welt, nicht am Blick.
   * Solange der Himmel ruhig ist, steigen sie träge aus dem Krater auf; im Funkensturm jagt sie
   * der Wind fast waagerecht vor sich her, und sie stürzen herab – wo ein Dach ist, fällt keiner.
   * Dazu die Glutbrocken (Mal, Sturz, Krater) und die Brandherde, die sie hinterlassen.
   */
  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const g = this.g;
    const A = g.arena;
    const w = A.w,
      h = A.h;
    const c = this.fury;
    const ws = 0.4 + 6 * g.gust;
    const wx = Math.cos(g.windA) * ws,
      wz = Math.sin(g.windA) * ws;
    const vy = CINDER_UP * (1 - c) - CINDER_DOWN * c * c;
    const n = Math.round(CINDER_N * (CINDER_CALM + (1 - CINDER_CALM) * Math.min(1, c * 1.3)));
    const bottom = cam.y - CINDER_H * 0.42;
    const box = CINDER_R * 2;
    for (let i = 0; i < n; i++) {
      const s = CINDERS[i * 4 + 3];
      const par = 0.6 + 0.8 * s;
      const k = (((CINDERS[i * 4 + 2] + (this.rise * par) / CINDER_H) % 1) + 1) % 1;
      const y = bottom + k * CINDER_H;
      // jeder Funke lässt sich etwas anders treiben und taumelt dabei
      let x = CINDERS[i * 4] * box + g.driftX * par + Math.sin(time * (0.9 + s) + i * 1.7) * 0.3 - cam.x,
        z = CINDERS[i * 4 + 1] * box + g.driftZ * par + Math.cos(time * (0.8 + s) + i * 2.3) * 0.3 - cam.z;
      x = cam.x + (((x % box) + box) % box) - CINDER_R;
      z = cam.z + (((z % box) + box) % box) - CINDER_R;
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
      const ci = cz * w + cx;
      if (!A.sky[ci] || y < A.floor[ci]) continue;
      // sie glimmen auf und verlöschen, jeder in seinem Takt; am Rand des Kastens blenden sie aus,
      // und dicht vor dem Auge wären sie Kleckse: dort blasser
      const flick = 0.55 + 0.45 * Math.sin(time * (5 + 9 * s) + i * 3.1);
      const dh = Math.hypot(x - cam.x, z - cam.z);
      const d = Math.hypot(dh, y - cam.y);
      const a = (0.4 + 0.5 * s + 0.2 * c) * flick * clamp((k < 0.5 ? k : 1 - k) * 8, 0, 1) * clamp((CINDER_R - dh) / 2, 0, 1) * clamp(d / 1.4, 0.15, 1);
      if (a <= 0.01) continue;
      // in der Ferne wären sie dünner als ein Bildpunkt und fielen durchs Raster: dort mindestens einen breit
      const px = d * 0.0048;
      const size = 0.016 + 0.02 * s + 0.008 * c;
      const col = s > 0.7 ? CINDER_HOT : INFERNO;
      if (ws > 2.4) {
        // im Wind ziehen sie Striche
        // (dicht vor dem Auge wären es Balken quer durchs Bild: dort verblassen sie ganz)
        const len = 0.009 * (ws - 2.4) * par;
        r.add.beam(x, y, z, x - wx * len, y - vy * par * len, z - wz * len, cam.x, cam.y, cam.z, Math.min(Math.max(size * 0.7, px), px * 2), col[0], col[1], col[2], a * clamp((d - 1.3) / 2.6, 0, 1));
      } else r.add.disc(rx, rz, x, y, z, Math.max(size, px * 0.75), col[0], col[1], col[2], a);
    }

    // Glutfegen: im Sturm jagt der Wind Schlieren aus Funken dicht über den Boden
    if (c > 0.12) {
      const ux = Math.cos(g.windA),
        uz = Math.sin(g.windA);
      const sweep = clamp((c - 0.12) * 1.5, 0, 1);
      for (let i = 0; i < CINDER_SWEEP; i++) {
        const s = CINDERS[i * 4 + 2];
        const par = 1.5 + 1.3 * s;
        let x = CINDERS[i * 4 + 1] * box + g.driftX * par - cam.x,
          z = CINDERS[i * 4 + 3] * box + g.driftZ * par - cam.z;
        x = cam.x + (((x % box) + box) % box) - CINDER_R;
        z = cam.z + (((z % box) + box) % box) - CINDER_R;
        const cx = Math.floor(x),
          cz = Math.floor(z);
        if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
        const ci = cz * w + cx;
        if (!A.sky[ci] || A.solid[ci]) continue;
        const d = Math.hypot(x - cam.x, z - cam.z);
        // zum Rand des Kastens hin blenden sie aus, damit keine auftaucht oder verschwindet
        const a = (0.16 + 0.3 * s) * sweep * clamp((CINDER_R - d) / 2.5, 0, 1) * clamp(d / 1.2, 0, 1) * (0.7 + 0.3 * Math.sin(time * 11 + i * 2.7));
        if (a <= 0.006) continue;
        const y = A.floor[ci] + 0.04 + 0.16 * s + 0.03 * Math.sin(time * 4 + i);
        const len = (0.5 + 0.8 * s) * (0.5 + 0.6 * sweep);
        const col = i % 3 === 0 ? CINDER_HOT : INFERNO;
        r.add.beam(x, y, z, x - ux * len, y + 0.03, z - uz * len, cam.x, cam.y + 2, cam.z, 0.016 + 0.014 * s, col[0], col[1], col[2], a);
      }
    }

    // ---- Glutbrocken
    const mal = r.rects.hmal;
    for (const m of this.meteors) {
      if (Math.hypot(m.x - cam.x, m.z - cam.z) > 64) continue;
      const fy = m.y + 0.03;
      if (m.t < m.at) {
        // das Mal: ein Ring zieht sich zusammen, die Fläche darin glüht immer heller – und in ihr
        // wächst der Schatten des Brockens
        const k = m.t / m.at;
        const pulse = 0.65 + 0.35 * Math.sin(time * 24 + m.seed);
        r.add.ring(m.x, fy, m.z, m.r * (1.9 - 0.9 * k), 1, 0.4, 0.08, 0.35 + 0.45 * k);
        r.add.floorDisc(m.x, fy - 0.005, m.z, m.r, 1, 0.26, 0.04, (0.1 + 0.36 * k) * pulse);
        r.shadows.floorDisc(m.x, fy - 0.01, m.z, m.r * (0.25 + 0.6 * k), 0, 0, 0, 0.2 + 0.3 * k);
        r.decals.floorQuad(mal, m.x, fy + 0.004, m.z, m.r * 2, m.seed + time * 0.9, WHITE, INFERNO, 0.35 + 0.6 * k, 1);
        const left = m.at - m.t;
        if (left < METEOR_FALL) {
          // er stürzt: ein glühender Brocken, schräg aus dem Himmel, mit einem Schweif aus Feuer
          const q = left / METEOR_FALL,
            tq = Math.min(1, q + 0.17);
          const x = m.x + m.ox * q,
            y = m.y + METEOR_TOP * q,
            z = m.z + m.oz * q;
          const tx = m.x + m.ox * tq,
            ty = m.y + METEOR_TOP * tq,
            tz = m.z + m.oz * tq;
          // der Schweif: am Brocken breit und hell, nach hinten läuft er dünn aus
          const dq = (tq - q) / 5;
          for (let i = 0; i < 5; i++) {
            const q0 = q + dq * i,
              q1 = q + dq * (i + 1.15);
            const f = 1 - i / 5;
            r.add.beam(m.x + m.ox * q0, m.y + 0.35 + METEOR_TOP * q0, m.z + m.oz * q0, m.x + m.ox * q1, m.y + 0.35 + METEOR_TOP * q1, m.z + m.oz * q1, cam.x, cam.y, cam.z, 0.05 + 0.27 * f, 1, 0.28, 0.045, 0.5 * f * f + 0.05);
          }
          r.add.beam(x, y + 0.35, z, m.x + m.ox * (q + dq * 2), m.y + 0.35 + METEOR_TOP * (q + dq * 2), m.z + m.oz * (q + dq * 2), cam.x, cam.y, cam.z, 0.1, 1, 0.72, 0.3, 0.6);
          r.add.disc(rx, rz, x, y + 0.3, z, 0.7, 1, 0.34, 0.06, 0.32);
          r.world.billboard(r.rects['hbrocken' + (Math.floor(time * 12 + m.seed) & 1)], rx, rz, x, y - 0.3, z, 22 / 32, 40 / 32, WHITE, WHITE, 1, 0, 1);
        }
      } else {
        // der Krater glüht nach: eine Stichflamme, die in sich zusammenfällt
        const k = (m.t - m.at) / METEOR_REST;
        const a = (1 - k) * clamp(0.35 + 0.11 * Math.hypot(m.x - cam.x, m.z - cam.z), 0.35, 1);
        r.add.floorDisc(m.x, fy, m.z, m.r * (1 + 0.5 * k), 1, 0.4, 0.07, a * 0.5);
        r.add.beam(m.x, fy, m.z, m.x, m.y + 2.6 * (1 - 0.5 * k), m.z, cam.x, cam.y, cam.z, m.r * 0.5 * (1 - 0.4 * k), 1, 0.26, 0.04, a * 0.32);
        r.add.beam(m.x, fy, m.z, m.x, m.y + 1.7 * (1 - 0.5 * k), m.z, cam.x, cam.y, cam.z, m.r * 0.24, 1, 0.66, 0.26, a * 0.45);
      }
    }

    // ---- Brandherde: drei Flammenzungen über einem glühenden Fleck
    for (const b of this.blazes) {
      if (Math.hypot(b.x - cam.x, b.z - cam.z) > 46) continue;
      const k = Math.min(1, b.t * 5, (b.life - b.t) / 1.2);
      if (k <= 0) continue;
      const fl = 0.85 + 0.15 * Math.sin(time * 17 + b.seed);
      r.add.floorDisc(b.x, b.y + 0.02, b.z, b.r * 1.25, 1, 0.3, 0.05, 0.3 * k * fl);
      for (let i = 0; i < 3; i++) {
        const a = b.seed + i * 2.094;
        const hh = (0.6 + 0.16 * Math.sin(time * 9 + b.seed + i * 2)) * k * (i === 0 ? 1.3 : 1);
        const rect = r.rects['hbrand' + (Math.floor(time * 10 + b.seed + i * 1.3) % 3)];
        r.world.billboard(rect, rx, rz, b.x + Math.cos(a) * b.r * 0.42, b.y, b.z + Math.sin(a) * b.r * 0.42, hh * 1.25, hh, WHITE, WHITE, 1, 0, 1, i === 1);
      }
    }
  }
}
