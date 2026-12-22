// Das Tech-Labor: die Laserschranken in den Gängen schalten reihum (Pause, Warnung, Strahl), und
// von Zeit zu Zeit – oder auf Geheiß des Maschinenfürsten (lordCall) – riegelt der Alarm alles ab:
// dann brennen alle zugleich, und der Nachschub tritt im Sektor des Spielers an (Game.entry fragt
// sectorSpawn). Die Versuchstanks bersten unter Beschuss und setzen frei, was in ihnen steckt –
// Kryo, Tesla, Plasma, Sog. Treffer meldet Game aus Schüssen, Kettensäge, Raketen, Klingen und
// Explosionen (tankRay/tankOnRay, tankAt, hitTank, burstTanks). Dazu der Schneidstrahl des
// Maschinenfürsten (sweep), den Game in seiner Salve zündet.
//
// Von außen lesen das HUD (Warnung, Radar), bot.ts, app/ambience.ts (Ton) und dev/ (Test-Einstiege
// ?alarm und ?strahl, Auswertung); die Kulisse taucht ihre Lampen im Alarm in ALARM_LAMP.
import type { Cutter, Enemy, Laser, Tank } from '../entities';
import type { Game } from '../game';
import type { Camera, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, damp, rand } from '../../core/util';
import { MARKS, PLASM } from '../data/enemies';
import { BURN_TIME, FROST, ICE, mix3, PLAYER_R, S_DYING, S_SPAWN, WHITE } from '../common';

const tmpL: [number, number, number] = [1, 1, 1];

/**
 * Laserschranken: jede läuft in ihrem eigenen Takt um – erst ist sie aus, dann flackert die
 * Warnung, dann brennt der Strahl. So lange dauern Pause, Warnung und Brennen.
 */
const LASER_OFF = 3.6,
  LASER_WARN = 1.1,
  LASER_ON = 1.7;
const LASER_CYCLE = LASER_OFF + LASER_WARN + LASER_ON;
/** So nah an der Linie trifft der Strahl */
export const LASER_R = 0.3;
/** Schaden am Spieler bzw. an der Brut – die trifft er höchstens in diesem Takt */
const LASER_DMG = 14,
  LASER_HIT = 2,
  LASER_TICK = 0.4;
/** Höhen der vier Strahlen einer Schranke: dort sitzen die Linsen in der Wand */
const LASER_Y = [0.27, 0.7, 1.27, 1.7];
export const LASER_COL: RGB = [1, 0.16, 0.1];
/**
 * Abriegelung: Alarm, dann brennen alle Schranken zugleich. Die erste nach so vielen Sekunden,
 * dann in diesem Abstand; Vorwarnung (die des Fürsten ist kürzer), Dauer, Schonfrist.
 */
const LOCK_FIRST = 50,
  LOCK_EVERY = 46,
  LOCK_WARN = 5,
  LOCK_WARN_LORD = 3.2,
  LOCK_TIME = 8,
  LOCK_COOL = 12;
/** Alarmlicht: dorthin kippen Nebel, Grundlicht und Deckenlicht, solange der Alarm läuft */
const ALARM_FOG: RGB = [0.1, 0.016, 0.014],
  ALARM_AMB: RGB = [0.36, 0.07, 0.06];
export const ALARM_LAMP: RGB = [1, 0.14, 0.1];
/**
 * Versuchstanks: so viel halten sie aus, so nah an ihrer Mitte trifft ein Schuss, so lange
 * dauert es, bis ein geborstener nachgefüllt ist – und zwischen diesen Höhen steht das Glas
 * (der Tank steht auf seinem Sockel).
 */
export const TANK_HP = 4;
const TANK_REFILL = 26;
export const TANK_Y0 = 0.5,
  TANK_Y1 = 1.94;
export const TANK_R = 0.4;
/** Was in ihnen steckt (TankDef.kind): Kryo, Tesla, Plasma, Sog – Name, Farbe und Bild */
export const TANKS: { name: string; col: RGB; sprite: string }[] = [
  { name: 'KRYO', col: [0.4, 0.9, 1], sprite: 'labkryo' },
  { name: 'TESLA', col: [1, 0.88, 0.3], sprite: 'labtesla' },
  { name: 'PLASMA', col: [1, 0.45, 0.14], sprite: 'labplasma' },
  { name: 'SOG', col: [0.6, 0.36, 1], sprite: 'labsog' },
];
/** Kryo: in diesem Umkreis erstarrt alles so lange – die Splitter richten etwas Schaden an */
const KRYO_R = 4.6,
  KRYO_CHILL = 4.5,
  KRYO_DMG = 2;
/** Tesla: so viele Blitze fahren in die nächste Brut in diesem Umkreis; was überlebt, taumelt */
const TESLA_N = 6,
  TESLA_R = 7,
  TESLA_DMG = 5,
  TESLA_DAZE = 1.6;
/** Plasma: Radius, Schaden und Rückstoß der Explosion – was sie überlebt, brennt */
const PLASMA_R = 3.8,
  PLASMA_DMG = 9,
  PLASMA_PUSH = 9;
/** Sog: so groß ist der Schlund, der sich auftut */
const SOG_SIZE = 1.3;
const GLASS: RGB = [0.75, 0.93, 1];
/**
 * Schneidstrahl des Maschinenfürsten: so lange glimmt die Warnung, so lange brennt er, so
 * schnell dreht er sich (rad/s) und so weit reicht er; so nah an der Linie trifft er – mit
 * diesem Schaden an der Brut, höchstens im Takt der Laserschranken.
 */
const CUT_WARN = 1.05,
  CUT_TIME = 2.8,
  CUT_SPEED = 0.95,
  CUT_REACH = 26,
  CUT_R = 0.3,
  CUT_HIT = 2;
/** Erst ab diesem Abstand vom Fürsten trifft er: der Strahl beginnt an seinem Leib */
const CUT_FROM = 0.9;

/** Wo steht eine Schranke in ihrem Umlauf? 0 = aus, 1 = die Warnung flackert, 2 = sie brennt */
const laserState = (t: number): number => (t < LASER_OFF ? 0 : t < LASER_OFF + LASER_WARN ? 1 : 2);

/** Quadrat des Abstands eines Punkts von der Linie einer Laserschranke */
function laserDist2(l: Laser, x: number, z: number): number {
  const t = clamp((x - l.ax) * l.ux + (z - l.az) * l.uz, 0, l.len);
  const dx = x - (l.ax + l.ux * t),
    dz = z - (l.az + l.uz * t);
  return dx * dx + dz * dz;
}

export class Lab {
  /** Versuchstanks auf ihren Sockeln und die Laserschranken in den Gängen */
  tanks: Tank[] = [];
  lasers: Laser[] = [];
  /** Abstand des Tanks, den tankRay() zuletzt gefunden hat */
  tankT = 0;
  /** Abriegelung: 0 = Ruhe, 1 = der Alarm läuft, 2 = alle Schranken brennen */
  lockPhase = 0;
  private lockT = 0;
  private lockWarn = LOCK_WARN;
  private lockLen = LOCK_TIME;
  private lockNext = LOCK_FIRST;
  lockCool = 0;
  private sirenT = 0;
  /** 0..1: Alarmlicht (weich nachgeführt) – danach richten sich Nebel, Grundlicht und Lampen */
  alarm = 0;
  /** der Schneidstrahl des Maschinenfürsten, solange er glimmt oder brennt */
  cutter: Cutter | null = null;
  /**
   * Sektoren des Labors: je Zelle die Nummer des Abschnitts, in dem sie liegt (-1 = Wand oder
   * Schwelle einer Schranke) – das, was man erreicht, ohne durch eine Laserschranke zu gehen.
   * Dazu je Sektor seine Zellen. Abgeriegelt kommt der Nachschub in den Sektor des Spielers.
   */
  private sector: Int16Array | null = null;
  private sectorCells: number[][] = [];
  /**
   * Für die Auswertung: Abriegelungen, wie oft eine Schranke den Spieler versengt und wie viele der
   * Brut sie zerschnitten hat, geborstene Tanks und was dabei fiel, Treffer und Opfer des Schneidstrahls
   */
  lockdowns = 0;
  laserHits = 0;
  laserKills = 0;
  tankBursts = 0;
  tankKills = 0;
  beamHits = 0;
  beamKills = 0;

  constructor(private readonly g: Game) {}

  /** Stellt die Versuchstanks auf ihre Sockel und schaltet die Laserschranken ein. */
  init(): void {
    const g = this.g;
    const def = g.arena.def;
    for (const t of def.tanks ?? []) this.tanks.push({ x: t.x, z: t.z, kind: t.kind, hp: TANK_HP, down: 0, flash: 0, seed: Math.random() * 6.283 });
    for (const l of def.lasers ?? []) {
      const len = Math.hypot(l.bx - l.ax, l.bz - l.az) || 1;
      const t = (l.phase % 1) * LASER_CYCLE;
      const state = laserState(t);
      this.lasers.push({ ax: l.ax, az: l.az, bx: l.bx, bz: l.bz, ux: (l.bx - l.ax) / len, uz: (l.bz - l.az) / len, len, x: (l.ax + l.bx) / 2, z: (l.az + l.bz) / 2, t, state, k: state === 2 ? 1 : 0 });
    }
    if (this.lasers.length === 0) return;
    // ---- Sektoren: alles, was zusammenhängt, ohne dass eine Schranke dazwischenliegt
    const A = g.arena;
    const W = A.w,
      H = A.h;
    const sec = new Int16Array(W * H).fill(-1);
    const sill = new Uint8Array(W * H);
    for (const l of this.lasers) {
      for (let d = 0.25; d < l.len; d += 0.5) sill[Math.floor(l.az + l.uz * d) * W + Math.floor(l.ax + l.ux * d)] = 1;
    }
    const stack: number[] = [];
    for (let i0 = 0; i0 < W * H; i0++) {
      if (A.solid[i0] || sill[i0] || sec[i0] >= 0) continue;
      const id = this.sectorCells.length;
      const cells: number[] = [];
      sec[i0] = id;
      stack.push(i0);
      while (stack.length) {
        const i = stack.pop()!;
        // (Glut, Wasser und Treppen gehören zum Sektor – nur erscheint dort nichts)
        if (!A.lava[i] && !A.water[i] && !A.stair[i]) cells.push(i);
        const x = i % W;
        for (const j of [i - W, i + W, x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1]) {
          if (j < 0 || j >= W * H || A.solid[j] || sill[j] || sec[j] >= 0) continue;
          sec[j] = id;
          stack.push(j);
        }
      }
      this.sectorCells.push(cells);
    }
    this.sector = sec;
  }

  /**
   * Abgeriegelt: der Nachschub tritt im Sektor des Spielers aus dem Licht – er ist mit der Brut
   * eingeschlossen. Eine freie Stelle dort, nicht zu nah und nicht zu fern; null, wenn sich keine
   * findet (dann kommt der Nachschub wie sonst von irgendwo).
   */
  sectorSpawn(): { x: number; z: number } | null {
    const g = this.g;
    const sec = this.sector;
    if (!sec || this.lockPhase !== 2) return null;
    const W = g.arena.w;
    const id = sec[Math.floor(g.z) * W + Math.floor(g.x)];
    if (id === undefined || id < 0) return null;
    const cells = this.sectorCells[id];
    if (cells.length === 0) return null;
    // in einem kurzen Gangstück ist nirgends Platz in gebührendem Abstand: dort darf es näher sein
    for (const min of [6.5, 4.5]) {
      for (let tries = 0; tries < 24; tries++) {
        const i = cells[Math.floor(Math.random() * cells.length)];
        const x = (i % W) + 0.5,
          z = ((i / W) | 0) + 0.5;
        const d = Math.hypot(x - g.x, z - g.z);
        if (d >= min && d <= 17) return { x, z };
      }
    }
    return null;
  }

  /** Sekunden, bis die Abriegelung greift (0 = kein Alarm läuft) */
  get lockIn(): number {
    return this.lockPhase === 1 ? this.lockWarn - this.lockT : 0;
  }

  /** Sind die Gänge abgeriegelt? Dann die Sekunden, die es noch dauert (sonst 0). */
  get lockLeft(): number {
    return this.lockPhase === 2 ? Math.max(0.01, this.lockLen - this.lockT) : 0;
  }

  /** Alarm: nach `warn` Sekunden brennen `secs` Sekunden lang alle Laserschranken zugleich. */
  startLockdown(warn: number, secs: number): void {
    const g = this.g;
    if (this.lockPhase !== 0 || this.lasers.length === 0) return;
    this.lockPhase = 1;
    this.lockT = 0;
    this.lockWarn = warn;
    this.lockLen = secs;
    this.sirenT = 0.85;
    this.lockdowns++;
    g.sfx.alarm();
  }

  /** Der Maschinenfürst löst die Abriegelung aus: der Alarm heult kürzer. */
  lordCall(secs: number): void {
    this.startLockdown(LOCK_WARN_LORD, secs);
  }

  /** Die Abriegelung ist aufgehoben (ihre Zeit ist um, oder der Fürst ist gefallen). */
  private endLockdown(): void {
    const g = this.g;
    if (this.lockPhase === 0) return;
    const open = this.lockPhase === 2;
    this.lockPhase = 0;
    this.lockCool = LOCK_COOL;
    this.lockNext = g.time + LOCK_EVERY + rand(0, 8);
    if (!open) return;
    // alle Schranken erlöschen; die, die ohnehin gleich wieder dran wären, lassen sich etwas Zeit
    for (const l of this.lasers) if (laserState(l.t) !== 0) l.t = rand(0, LASER_OFF - 1.4);
    g.sfx.lockEnd();
  }

  /** Der Fürst ist gefallen: die Abriegelung ist aufgehoben, sein Schneidstrahl erloschen. */
  end(): void {
    this.cutter = null;
    this.endLockdown();
  }

  /**
   * Brennt an dieser Stelle eine Laserschranke – oder zündet sie im nächsten Augenblick? Für alles,
   * was ihr aus dem Weg gehen will (der Bot) oder sie anzeigt (das Radar).
   */
  laserNear(x: number, z: number, pad = 0.6): boolean {
    const all = this.lockPhase === 1 && this.lockWarn - this.lockT < 0.6;
    for (const l of this.lasers) {
      if (l.state !== 2 && !all && !(l.state === 1 && this.lockPhase === 0 && LASER_OFF + LASER_WARN - l.t < 0.5)) continue;
      if (laserDist2(l, x, z) < pad * pad) return true;
    }
    return false;
  }

  /**
   * Das Labor läuft weiter, auch wenn niemand mehr forscht: die Laserschranken in den Gängen
   * schalten reihum – Pause, Warnung, Strahl –, und von Zeit zu Zeit riegelt der Alarm alles ab:
   * dann brennen sie alle zugleich. Wer hindurchmuss, springt; die Brut läuft hinein und wird
   * zerschnitten. Dazu die Versuchstanks, die sich nach dem Bersten wieder füllen, und der
   * Schneidstrahl des Maschinenfürsten.
   */
  update(dt: number): void {
    const g = this.g;
    const tt = g.time;
    if (!g.dead && this.lasers.length) {
      // die Abriegelung kommt reihum – solange ein Fürst wütet oder sich ankündigt, löst nur er sie aus
      if (this.lockPhase === 0) {
        this.lockCool = Math.max(0, this.lockCool - dt);
        if (g.boss || g.director.bossIn > 0 || g.director.heraldIn > 0 || g.director.calmT > 0 || g.choice) this.lockNext = Math.max(this.lockNext, tt + 10);
        else if (g.wave >= 2 && tt >= this.lockNext) this.startLockdown(LOCK_WARN, LOCK_TIME + Math.min(4, g.wave * 0.25));
      } else {
        this.lockT += dt;
        if (this.lockPhase === 1) {
          this.sirenT -= dt;
          if (this.sirenT <= 0) {
            this.sirenT += 0.85;
            g.sfx.siren();
          }
          if (this.lockT >= this.lockWarn) {
            this.lockPhase = 2;
            this.lockT = 0;
            g.shake = Math.min(2.5, g.shake + 0.6);
            g.sfx.lockdown();
          }
        } else if (this.lockT >= this.lockLen) this.endLockdown();
      }
    }
    const locked = this.lockPhase === 2;
    this.alarm = damp(this.alarm, locked ? 1 : this.lockPhase === 1 ? 0.55 : 0, locked ? 5 : 2.2, dt);

    // ---- Laserschranken: jede in ihrem Takt; abgeriegelt brennen alle, und ihre Uhren stehen
    for (const l of this.lasers) {
      let state = 2;
      if (!locked) {
        l.t = (l.t + dt) % LASER_CYCLE;
        state = laserState(l.t);
        // der Alarm läuft: was noch aus ist, flackert schon
        if (this.lockPhase === 1 && state === 0) state = 1;
      }
      if (state !== l.state) {
        // einzelne Schranken hört man schalten – im Alarm geht das in der Sirene unter
        if (this.lockPhase === 0 && state !== 0) {
          const d = Math.hypot(l.x - g.x, l.z - g.z);
          if (d < 22) {
            const vol = clamp(1.15 - d / 20, 0.08, 1);
            if (state === 2) g.sfx.laserOn(vol);
            else g.sfx.laserWarn(vol);
          }
        }
        l.state = state;
      }
      l.k = damp(l.k, state === 2 ? 1 : 0, state === 2 ? 30 : 16, dt);
    }
    // wer in einem brennenden Strahl steht, wird versengt – ein Treffer wie jeder andere: im Sprung geht man hindurch
    if (!g.dead && g.iframes <= 0) {
      const rr = LASER_R + PLAYER_R * 0.35;
      for (const l of this.lasers) {
        if (l.state !== 2 || laserDist2(l, g.x, g.z) > rr * rr) continue;
        // der Schlag kommt von dem Sender, der näher ist
        const a = Math.hypot(l.ax - g.x, l.az - g.z) < Math.hypot(l.bx - g.x, l.bz - g.z);
        g.hurt(LASER_DMG, a ? l.ax : l.bx, a ? l.az : l.bz);
        this.laserHits++;
        g.parts.burst(g.x, g.y + 0.7, g.z, 14, LASER_COL, 3.5, 0.4, 0.045, 2);
        g.sfx.laserBurn();
        g.learn('laser');
        break;
      }
    }
    // ... und die Brut erst recht: sie kennt die Schranken nicht
    for (const e of g.enemies) {
      e.laserT = Math.max(0, e.laserT - dt);
      if (e.laserT > 0 || e.type === 'lord' || e.state === S_SPAWN || !g.solidFoe(e)) continue;
      // (eine Blutschwinge, die hoch genug fliegt, zieht über den obersten Strahl hinweg)
      if (e.type === 'bat' && e.y + e.def.fly > LASER_Y[LASER_Y.length - 1] + 0.1) continue;
      const rr = LASER_R + e.def.radius * 0.5;
      for (const l of this.lasers) {
        if (l.state !== 2 || laserDist2(l, e.x, e.z) > rr * rr) continue;
        this.cutBrood(e, LASER_HIT, LASER_COL);
        break;
      }
    }

    // ---- Versuchstanks: geborstene füllen sich wieder
    for (const t of this.tanks) {
      t.flash = Math.max(0, t.flash - dt * 5);
      if (t.down <= 0) continue;
      t.down -= dt;
      if (t.down > 0) continue;
      t.down = 0;
      t.hp = TANK_HP;
      t.flash = 1;
      const c = TANKS[t.kind].col;
      const d = Math.hypot(t.x - g.x, t.z - g.z);
      if (d < 30) {
        g.parts.burst(t.x, TANK_Y0 + 0.7, t.z, 12, c, 1.6, 0.6, 0.045, 1.2);
        g.flashes.push({ x: t.x, y: TANK_Y0 + 0.7, z: t.z, radius: 4.5, col: c, t: 0, life: 0.4, ball: 0 });
      }
      if (d < 16) g.sfx.tankFill(g.volAt(t.x, t.z));
    }
    if (this.cutter) this.updateCutter(dt);
  }

  /**
   * Ein Strahl schneidet ein Monster – die Laserschranke oder (beam) der Schneidstrahl des Fürsten.
   * Ein Schild fängt den Schnitt ab und zerspringt. Was daran zugrunde geht, zählt für den Spieler
   * und bringt seine Punkte – aber mehr nicht: kein Rausch, keine Beute, keine Seelen. Die Arbeit
   * hat ja das Labor getan. (Nur der Langfinger lässt seinen Sack auch hier fallen.)
   */
  private cutBrood(e: Enemy, dmg: number, col: RGB, beam = false): void {
    const g = this.g;
    const cy = e.y + e.def.fly + e.def.h * 0.5;
    e.laserT = LASER_TICK;
    g.parts.burst(e.x, cy, e.z, 6, col, 3, 0.35, 0.045, 1.5);
    const near = Math.hypot(e.x - g.x, e.z - g.z);
    if (e.ward > 0) {
      e.ward = 0;
      e.wardFlash = 1;
      g.parts.burst(e.x, cy, e.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
      if (near < 14) g.sfx.shatter();
      return;
    }
    e.hp -= dmg;
    e.flash = 1;
    if (near < 14) g.sfx.laserCut(g.volAt(e.x, e.z));
    if (e.hp > 0) return;
    if (e.type === 'thief') g.kill(e, true);
    else {
      g.kill(e, false);
      g.kills++;
      g.score += Math.round(e.def.score * g.level * g.greed);
      if (near < 12 && g.popupT < 0.5) {
        g.popup = 'ZERSCHNITTEN!';
        g.popupCol = col;
        g.popupT = 1;
      }
    }
    if (beam) this.beamKills++;
    else {
      this.laserKills++;
      if (near < 16) g.learn('schranke');
    }
  }

  /** Trifft ein Strahl vom Spieler aus das Glas dieses Tanks? Dann der Abstand bis dorthin, sonst -1. */
  tankOnRay(t: Tank, dx: number, dz: number, maxT: number): number {
    const g = this.g;
    if (t.down > 0) return -1;
    const ex = t.x - g.x,
      ez = t.z - g.z;
    const along = ex * dx + ez * dz;
    if (along < 0.05 || along > maxT + TANK_R) return -1;
    const off2 = ex * ex + ez * ez - along * along;
    if (off2 >= TANK_R * TANK_R) return -1;
    const hit = Math.max(0.05, along - Math.sqrt(TANK_R * TANK_R - off2));
    return hit > maxT ? -1 : hit;
  }

  /** Der vorderste Versuchstank auf einem Strahl vom Spieler aus – sein Abstand steht danach in tankT. */
  tankRay(dx: number, dz: number, maxT: number): Tank | null {
    let best: Tank | null = null;
    this.tankT = maxT;
    for (const t of this.tanks) {
      const d = this.tankOnRay(t, dx, dz, this.tankT);
      if (d < 0) continue;
      best = t;
      this.tankT = d;
    }
    return best;
  }

  /** Der Versuchstank, der an dieser Stelle steht (im Umkreis r um sein Glas) – oder null. */
  tankAt(x: number, z: number, r: number): Tank | null {
    for (const t of this.tanks) {
      if (t.down > 0) continue;
      const dx = t.x - x,
        dz = t.z - z;
      const rr = TANK_R + r;
      if (dx * dx + dz * dz < rr * rr) return t;
    }
    return null;
  }

  /** Alle Versuchstanks im Umkreis R, die von dort aus zu sehen sind, bersten (Explosion, Druckwelle). */
  burstTanks(x: number, z: number, R: number): void {
    const g = this.g;
    const A = g.arena;
    for (const t of this.tanks) {
      if (t.down > 0 || Math.hypot(t.x - x, t.z - z) > R + TANK_R || !A.los(x, z, t.x, t.z, A.shot)) continue;
      this.burstTank(t);
    }
  }

  /** Ein Treffer schlägt ins Glas: es splittert – und birst, wenn es genug abbekommen hat. */
  hitTank(t: Tank, dmg: number): void {
    const g = this.g;
    if (t.down > 0) return;
    t.hp -= dmg;
    t.flash = 1;
    g.hitMarker = 1;
    g.parts.burst(t.x, TANK_Y0 + rand(0.3, 1.1), t.z, 4, GLASS, 2.6, 0.35, 0.04, 2);
    if (t.hp <= 0) this.burstTank(t);
    else g.sfx.tankHit(g.volAt(t.x, t.z));
  }

  /**
   * Der Tank birst, und was in ihm steckt, bricht aus: Kryo lässt alles ringsum erstarren, Tesla
   * schleudert Blitze in die nächste Brut, Plasma geht als Feuerball hoch, Sog reißt einen Schlund
   * auf. Dem Spieler tut nichts davon etwas – wer die Brut an einen Tank lockt, hat eine Falle.
   */
  private burstTank(t: Tank): void {
    const g = this.g;
    if (t.down > 0) return;
    // zuallererst: eine Explosion kann den nächsten Tank mitreißen – diesen hier nicht noch einmal
    t.down = TANK_REFILL + rand(0, 6);
    t.hp = 0;
    t.flash = 0;
    this.tankBursts++;
    const A = g.arena;
    const { col, name } = TANKS[t.kind];
    const y = TANK_Y0 + 0.7;
    const kills = g.kills;
    const dp = Math.hypot(t.x - g.x, t.z - g.z);
    // Glas und Brühe
    g.parts.burst(t.x, y, t.z, 26, GLASS, 5, 0.6, 0.045, 3);
    g.parts.burst(t.x, y, t.z, 30, col, 4, 0.8, 0.06, 2.5);
    g.flashes.push({ x: t.x, y, z: t.z, radius: 8, col, t: 0, life: 0.4, ball: 0.7 });
    g.shake = Math.min(2.2, g.shake + 0.7 / (1 + dp * 0.25));
    g.sfx.tankBreak(t.kind, 1 / (1 + dp * 0.08));

    if (t.kind === 0) {
      // Kryo: Kältewelle – alles ringsum erstarrt, die Splitter ritzen
      for (const e of g.enemies) {
        if (!g.solidFoe(e)) continue;
        const d = Math.hypot(e.x - t.x, e.z - t.z);
        if (d > KRYO_R + e.def.radius || !A.los(t.x, t.z, e.x, e.z, A.shot)) continue;
        const cy = e.y + e.def.fly + e.def.h * 0.5;
        e.chill = Math.max(e.chill, KRYO_CHILL);
        g.damage(e, KRYO_DMG, 0, 0, e.x, cy, e.z, true, true);
        e.flash = Math.min(e.flash, 0.5);
        if (e.state !== S_DYING) g.parts.burst(e.x, cy, e.z, 6, FROST, 1.6, 0.5, 0.045, 0.5);
      }
      g.rings.push({ x: t.x, z: t.z, radius: KRYO_R, col: ICE, t: 0, life: 0.5, glow: 0.7 });
      g.parts.burst(t.x, y, t.z, 40, FROST, 6, 0.7, 0.05, 1);
    } else if (t.kind === 1) {
      // Tesla: Blitze fahren in die Nächsten – was überlebt, taumelt
      const near: [number, Enemy][] = [];
      for (const e of g.enemies) {
        if (!g.solidFoe(e)) continue;
        const d = Math.hypot(e.x - t.x, e.z - t.z);
        if (d <= TESLA_R + e.def.radius && A.los(t.x, t.z, e.x, e.z, A.shot)) near.push([d, e]);
      }
      near.sort((p, q) => p[0] - q[0]);
      for (const [, e] of near.slice(0, TESLA_N)) {
        if (e.state === S_DYING) continue;
        const cy = e.y + e.def.fly + e.def.h * 0.55;
        g.arcs.push({ pts: [t.x, y + 0.3, t.z, e.x, cy, e.z], t: 0, life: 0.24, col });
        g.damage(e, TESLA_DMG, 0, 0, e.x, cy, e.z, true, true);
        e.flash = Math.min(e.flash, 0.6);
        if (e.type !== 'lord' && e.state !== S_DYING) g.brood.stun(e, TESLA_DAZE);
      }
      // ein paar Blitze schlagen ins Leere, damit es auch ohne Opfer knistert
      for (let i = near.length; i < 3; i++) {
        const a = Math.random() * 6.283,
          d = Math.min(rand(1.5, 3.2), A.ray(t.x, t.z, Math.cos(a), Math.sin(a), 3.2, A.shot) - 0.1);
        if (d > 0.4) g.arcs.push({ pts: [t.x, y + 0.3, t.z, t.x + Math.cos(a) * d, rand(0.1, 1.6), t.z + Math.sin(a) * d], t: 0, life: 0.2, col });
      }
      g.rings.push({ x: t.x, z: t.z, radius: TESLA_R * 0.6, col, t: 0, life: 0.3, glow: 0.8 });
    } else if (t.kind === 2) {
      // Plasma: ein Feuerball – was ihn überlebt, brennt
      for (const e of g.enemies) {
        if (!g.solidFoe(e)) continue;
        if (Math.hypot(e.x - t.x, e.z - t.z) <= PLASMA_R + e.def.radius && A.los(t.x, t.z, e.x, e.z, A.shot)) e.burn = Math.max(e.burn, BURN_TIME);
      }
      g.explode(t.x, 1, t.z, PLASMA_R, PLASMA_DMG, PLASMA_PUSH, col, 1);
    } else {
      // Sog: ein Schlund tut sich auf, wo der Tank stand
      g.vortices.open(t.x, t.z, SOG_SIZE);
    }

    const fell = g.kills - kills;
    this.tankKills += fell;
    if (g.popupT < 0.5 || fell > 0) {
      g.popup = name + '!';
      g.popupCol = col;
      g.popupT = 1.2;
    }
    g.learn('tank');
  }

  /**
   * Schneidstrahl des Maschinenfürsten: Arme aus Licht fahren aus ihm heraus und drehen sich um
   * ihn – erst glimmen sie nur, dann brennen sie. Mauern halten sie auf; wer im Freien steht,
   * springt hindurch oder läuft mit. In Raserei sind es drei statt zwei.
   */
  sweep(e: Enemy, rage: boolean): void {
    const g = this.g;
    const arms = rage ? 3 : 2;
    this.cutter = {
      t: 0,
      warn: CUT_WARN,
      len: CUT_TIME + Math.min(1.5, 0.5 * (g.lord.count - 1)),
      // der Spieler steht zu Beginn genau zwischen zwei Armen
      a: Math.atan2(g.z - e.z, g.x - e.x) + Math.PI / arms,
      w: (Math.random() < 0.5 ? 1 : -1) * CUT_SPEED * (rage ? 1.2 : 1),
      arms,
      dmg: e.def.damage + 6,
      reach: new Array<number>(arms).fill(0),
    };
    g.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: PLASM, t: 0, life: 0.25, ball: 0 });
    g.sfx.beamWarn();
  }

  /** Zum Testen: der Maschinenfürst zündet sofort den Schneidstrahl – `hot`: er brennt schon. */
  castSweep(hot = false): void {
    const g = this.g;
    const e = g.boss;
    if (!g.lord.tech || !e || e.state === S_DYING || this.cutter) return;
    this.sweep(e, false);
    if (hot) this.cutter!.t = CUT_WARN + 0.4;
    // gleich vermessen, damit er auch im stehenden Bild zu sehen ist
    this.updateCutter(0);
  }

  private updateCutter(dt: number): void {
    const g = this.g;
    const c = this.cutter!;
    const e = g.boss;
    // fällt der Fürst, erlischt der Strahl mit ihm
    if (!e || e.state === S_DYING) {
      this.cutter = null;
      return;
    }
    const A = g.arena;
    // erstarrt der Fürst, dreht sich auch sein Strahl langsamer
    const sdt = dt * g.brood.slowOf(e);
    const cold = c.t < c.warn;
    c.t += sdt;
    const hot = c.t >= c.warn;
    if (c.t >= c.warn + c.len) {
      this.cutter = null;
      return;
    }
    if (hot && cold) {
      g.shake = Math.min(2.5, g.shake + 0.5);
      g.sfx.beam();
    }
    if (hot) c.a += c.w * sdt;
    const cy = e.y + e.def.fly + e.def.h * 0.42;
    const near = Math.hypot(e.x - g.x, e.z - g.z) < 34;
    for (let i = 0; i < c.arms; i++) {
      const a = c.a + (i / c.arms) * 6.283;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      // jedes Bild neu vermessen: die nächste Mauer hält den Arm auf
      const reach = A.ray(e.x, e.z, dx, dz, CUT_REACH, A.shot);
      c.reach[i] = reach;
      if (!hot) continue;
      // Funken, wo er sich in die Wand frisst
      if (near && Math.random() < dt * 34) {
        g.parts.spawn(e.x + dx * (reach - 0.06), cy + rand(-0.1, 0.1), e.z + dz * (reach - 0.06), -dx * rand(0.5, 3) + rand(-1.5, 1.5), rand(0, 3), -dz * rand(0.5, 3) + rand(-1.5, 1.5), rand(0.15, 0.4), 0.04, PLASM, 9, 1);
      }
      // der Spieler: ein Treffer wie jeder andere – der Sprung trägt hindurch
      const px = g.x - e.x,
        pz = g.z - e.z;
      const along = px * dx + pz * dz;
      if (!g.dead && g.iframes <= 0 && along > CUT_FROM && along < reach + 0.1 && Math.abs(px * dz - pz * dx) < CUT_R + PLAYER_R * 0.35) {
        g.hurt(c.dmg, e.x, e.z, 'strahl');
        this.beamHits++;
        g.parts.burst(g.x, g.y + 0.7, g.z, 14, PLASM, 3.5, 0.4, 0.045, 2);
        g.sfx.laserBurn();
      }
      // die eigene Brut schont er nicht
      for (const o of g.enemies) {
        if (o.laserT > 0 || o.type === 'lord' || o.state === S_SPAWN || !g.solidFoe(o)) continue;
        const ox = o.x - e.x,
          oz = o.z - e.z;
        const al = ox * dx + oz * dz;
        if (al < CUT_FROM || al > reach + 0.1 || Math.abs(ox * dz - oz * dx) > CUT_R + o.def.radius * 0.5) continue;
        this.cutBrood(o, CUT_HIT, PLASM, true);
      }
      // ... und die Tanks, über die er streicht, bersten
      for (const t of this.tanks) {
        if (t.down > 0) continue;
        const tx = t.x - e.x,
          tz = t.z - e.z;
        const al = tx * dx + tz * dz;
        if (al < CUT_FROM || al > reach + TANK_R || Math.abs(tx * dz - tz * dx) > TANK_R) continue;
        this.burstTank(t);
      }
    }
  }

  /** Alarm: Nebel, Grundlicht und Arbeitslicht kippen ins Rot und pulsieren mit der Sirene. */
  theme(t: Theme): Theme {
    const g = this.g;
    const a = this.alarm;
    if (a < 0.004) return t;
    const k = a * (0.72 + 0.28 * Math.sin(g.time * 5.2));
    return { ...t, fog: mix3(t.fog, ALARM_FOG, 0.8 * k), ambient: mix3(t.ambient, ALARM_AMB, 0.78 * k), moonCol: mix3(t.moonCol, ALARM_AMB, 0.7 * k) };
  }

  /** Lichter des Labors: der Schneidstrahl, brennende Schranken in der Nähe, der Schimmer der Tanks. */
  lights(r: Renderer, cam: Camera, time: number): void {
    const g = this.g;
    const L = r.lights;
    const dk = g.dark;
    const c = this.cutter,
      e = g.boss;
    if (c && e && c.t >= c.warn) {
      const k = 0.75 * Math.min(1, (c.warn + c.len - c.t) * 4) * (0.9 + 0.1 * Math.sin(time * 47));
      for (let i = 0; i < c.arms; i++) {
        const a = c.a + (i / c.arms) * 6.283;
        // zwei Lichter je Arm: eines nah am Fürsten, eines weiter draußen
        for (const f of [3, 9]) {
          const d = Math.min(f, c.reach[i] - 0.4);
          if (d > 1) L.add(e.x + Math.cos(a) * d, e.y + 1, e.z + Math.sin(a) * d, 5.5, PLASM[0] * k, PLASM[1] * k, PLASM[2] * k);
        }
      }
    }
    // brennende Schranken tauchen ihren Gang in Rot
    for (const l of this.lasers) {
      if (l.k < 0.05) continue;
      const d = Math.hypot(l.x - cam.x, l.z - cam.z);
      if (d > 17) continue;
      const k = 0.8 * l.k * clamp((17 - d) / 4, 0, 1);
      L.add(l.x, 1, l.z, 4.6, LASER_COL[0] * k, LASER_COL[1] * k, LASER_COL[2] * k);
    }
    // die Tanks schimmern in der Farbe dessen, was in ihnen steckt
    for (const t of this.tanks) {
      if (t.down > 0) continue;
      const d = Math.hypot(t.x - cam.x, t.z - cam.z);
      if (d > 15) continue;
      const col = TANKS[t.kind].col;
      const k = (0.5 + 0.08 * Math.sin(time * 2.6 + t.seed) + 0.6 * t.flash) * (1 - 0.5 * dk) * clamp((15 - d) / 4, 0, 1);
      L.add(t.x, TANK_Y0 + 0.75, t.z, 4.2, col[0] * k, col[1] * k, col[2] * k);
    }
  }

  /** Was das Labor ausmacht: die Versuchstanks, die Strahlen der Laserschranken, der Schneidstrahl. */
  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const g = this.g;
    const L = r.lights;
    // ---- Versuchstanks: ein Glaszylinder auf seinem Sockel; geborsten bleibt ein Stumpf mit Scherben
    for (const t of this.tanks) {
      const dx = t.x - cam.x,
        dz = t.z - cam.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > 52 * 52) continue;
      L.sample(t.x, TANK_Y0 + 0.7, t.z, tmpL, 0.3);
      const { col, sprite } = TANKS[t.kind];
      if (t.down > 0) {
        const rect = r.rects.labscherben;
        r.world.billboard(rect, rx, rz, t.x, TANK_Y0, t.z, 0.75, (0.75 * rect.h) / rect.w, tmpL);
        // kurz bevor er wieder voll ist, steigt die Brühe schon: ein Schimmer über dem Stumpf
        if (t.down < 1.5 && d2 < 30 * 30) r.add.disc(rx, rz, t.x, TANK_Y0 + 0.5, t.z, 0.5, col[0], col[1], col[2], 0.3 * (1 - t.down / 1.5));
        continue;
      }
      const rect = r.rects[sprite + (Math.floor(time * 2.6 + t.seed) & 1)];
      r.world.billboard(rect, rx, rz, t.x, TANK_Y0, t.z, 0.75, (0.75 * rect.h) / rect.w, tmpL, WHITE, 1, t.flash * 0.55);
      if (d2 < 30 * 30) r.add.disc(rx, rz, t.x, TANK_Y0 + 0.72, t.z, 0.95, col[0], col[1], col[2], 0.1 + 0.03 * Math.sin(time * 2.6 + t.seed) + 0.25 * t.flash);
    }

    // ---- Laserschranken: vier Strahlen von Linse zu Linse. Die Warnung flackert als dünner Faden.
    const C = LASER_COL;
    for (const l of this.lasers) {
      if (l.state === 0 && l.k < 0.02) continue;
      if (Math.hypot(l.x - cam.x, l.z - cam.z) > 48) continue;
      if (l.state === 1) {
        // im Alarm flackern sie hastiger
        const fl = Math.sin(time * (this.lockPhase === 1 ? 52 : 34) + l.x * 3 + l.z) > 0 ? 0.7 : 0.2;
        for (const y of LASER_Y) {
          r.add.beam(l.ax, y, l.az, l.bx, y, l.bz, cam.x, cam.y, cam.z, 0.016, C[0], C[1], C[2], fl);
          // die Linsen glimmen schon
          r.add.disc(rx, rz, l.ax, y, l.az, 0.09, C[0], C[1], C[2], fl);
          r.add.disc(rx, rz, l.bx, y, l.bz, 0.09, C[0], C[1], C[2], fl);
        }
        r.add.beam(l.ax, 0.025, l.az, l.bx, 0.025, l.bz, l.x, 60, l.z, 0.3, C[0], C[1], C[2], 0.17 * fl);
      }
      if (l.k < 0.02) continue;
      const k = l.k * (0.9 + 0.1 * Math.sin(time * 53 + l.x * 2 + l.z));
      for (const y of LASER_Y) {
        r.add.beam(l.ax, y, l.az, l.bx, y, l.bz, cam.x, cam.y, cam.z, 0.075, C[0], C[1], C[2], 0.42 * k);
        r.add.beam(l.ax, y, l.az, l.bx, y, l.bz, cam.x, cam.y, cam.z, 0.022, 1, 0.82, 0.74, 0.95 * k);
        // die Linsen glühen
        r.add.disc(rx, rz, l.ax, y, l.az, 0.13, C[0], C[1], C[2], 0.8 * k);
        r.add.disc(rx, rz, l.bx, y, l.bz, 0.13, C[0], C[1], C[2], 0.8 * k);
      }
      // Widerschein auf dem Boden
      r.add.beam(l.ax, 0.025, l.az, l.bx, 0.025, l.bz, l.x, 60, l.z, 0.5, C[0], C[1], C[2], 0.16 * k);
    }

    // ---- Schneidstrahl: erst dünne Fäden und ein Streifen am Boden, dann gleißende Balken
    const c = this.cutter,
      e = g.boss;
    if (!c || !e) return;
    const P = PLASM;
    const y = e.y + e.def.fly + e.def.h * 0.42;
    const hot = c.t >= c.warn;
    for (let i = 0; i < c.arms; i++) {
      const a = c.a + (i / c.arms) * 6.283;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const reach = Math.max(CUT_FROM, c.reach[i]);
      const x0 = e.x + dx * CUT_FROM * 0.5,
        z0 = e.z + dz * CUT_FROM * 0.5;
      const x1 = e.x + dx * reach,
        z1 = e.z + dz * reach;
      const mx = (x0 + x1) * 0.5,
        mz = (z0 + z1) * 0.5;
      if (!hot) {
        const w = c.t / c.warn;
        const fl = (0.2 + 0.6 * w) * (Math.sin(time * 44 + i * 2.1) > 0 ? 1 : 0.45);
        r.add.beam(x0, y, z0, x1, y, z1, cam.x, cam.y, cam.z, 0.02, P[0], P[1], P[2], fl);
        r.add.beam(x0, 0.03, z0, x1, 0.03, z1, mx, 60, mz, 0.34, P[0], P[1], P[2], 0.08 + 0.2 * w);
      } else {
        const fade = Math.min(1, (c.warn + c.len - c.t) * 4, (c.t - c.warn) * 9);
        const fl = 0.86 + 0.14 * Math.sin(time * 61 + i * 2.1);
        r.add.beam(x0, y, z0, x1, y, z1, cam.x, cam.y, cam.z, 0.3, P[0], P[1], P[2], 0.22 * fade * fl);
        r.add.beam(x0, y, z0, x1, y, z1, cam.x, cam.y, cam.z, 0.13, P[0], P[1], P[2], 0.7 * fade * fl);
        r.add.beam(x0, y, z0, x1, y, z1, cam.x, cam.y, cam.z, 0.045, 1, 1, 1, fade);
        r.add.beam(x0, 0.03, z0, x1, 0.03, z1, mx, 60, mz, 0.55, P[0], P[1], P[2], 0.2 * fade);
        // wo er auftrifft, gleißt es
        r.add.disc(rx, rz, x1 - dx * 0.1, y, z1 - dz * 0.1, 0.55 + 0.1 * fl, P[0], P[1], P[2], 0.75 * fade);
        r.add.disc(rx, rz, x1 - dx * 0.1, y, z1 - dz * 0.1, 0.22, 1, 1, 1, 0.9 * fade);
      }
    }
    // der Kern, aus dem er kommt
    const kk = hot ? 1 : c.t / c.warn;
    r.add.disc(rx, rz, e.x, y, e.z, 0.5 + 0.3 * kk, P[0], P[1], P[2], 0.5 * kk);
  }
}
