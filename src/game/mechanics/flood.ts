// Wasser: die Flut des Flutfürsten und die Gischt am Fuß der Wasserfälle.
//
// Die Flut kündigt sich an, steigt, steht, läuft ab und ruht dann eine Weile. Wer tief genug in
// ihr steht, wird langsam (Spieler wie Brut) und verliert im Takt Leben. Den Pegel lesen auch der
// Renderer (Wasserfläche), der Bot (bot.ts) und das HUD (Warnung), dazu Game überall dort, wo etwas
// auf dem Boden liegt oder landet.
//
// Wo ArenaDef.magma gilt (Weltenriss), ist sie aus Glut: sie kommt von selbst, immer wieder – und wenn der Glutfürst sie
// ruft –, lässt mehr Zeit zur Flucht nach oben, und auch die Brut verbrennt in ihr.
import { FLOOD_TOP } from '../arena';
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import { lerp, rand } from '../../core/util';
import { EMBER_COLS } from '../common';

/** Wasser bremst – den Spieler wenig, Läufer deutlich; Flieger gar nicht */
export const WATER_SLOW = 0.76,
  WATER_SLOW_MOB = 0.6;
/** Die Flut des Flutfürsten: Vorwarnung, Anstieg, Dauer, Ablauf – und die Pause bis zur nächsten */
const FLOOD_WARN = 3,
  FLOOD_RISE = 0.7,
  FLOOD_HOLD = 4.5,
  FLOOD_FALL = 1.3,
  FLOOD_COOL = 15;
/** Während der Vorwarnung sickert sie schon über das Pflaster */
const FLOOD_SEEP = 0.07;
/** Schaden je Schlag, solange der Spieler in der Flut steht, und der Takt dazu */
const FLOOD_DMG = 5,
  FLOOD_TICK = 0.5;
export const FLOOD_SLOW = 0.62;
/** So tief muss man in ihr stehen, damit sie zählt */
const FLOOD_DEEP = 0.14;
/** Die Glutflut: Vorwarnung (der Weg hinauf ist weit), die erste nach so vielen Sekunden Kampf und dann in diesem Abstand */
const MAGMA_WARN = 5.5,
  MAGMA_FIRST = 48,
  MAGMA_EVERY: [number, number] = [44, 62];
export const SPRAY: RGB = [0.62, 0.9, 0.95];
export const TIDE: RGB = [0.72, 0.36, 1.0];
const GOLD: RGB = [1.0, 0.74, 0.3];

export class Flood {
  /** Pegel der Flut über Höhe null (0 = keine) */
  level = 0;
  /** 0 = Ruhe, 1 = sie kündigt sich an, 2 = steigt, 3 = steht, 4 = läuft ab */
  phase = 0;
  /** Zeit in der laufenden Phase */
  t = 0;
  /** Pause bis zur nächsten Flut */
  cool = 0;
  /** Takt, in dem sie den Spieler auszehrt (< 0: er ist eben dem Tod entkommen und hat kurz Ruhe) */
  soakT = 0;
  /** Wie oft die Flut den Spieler erwischt hat. */
  drownings = 0;
  /** Glutflut: Kampfzeit bis zur nächsten */
  private magmaIn = MAGMA_FIRST;

  constructor(private readonly g: Game) {}

  /** Ist sie aus Glut? */
  get hot(): boolean {
    return this.g.arena.def.magma === true;
  }

  private get warn(): number {
    return this.hot ? MAGMA_WARN : FLOOD_WARN;
  }

  /** Verbrennt sich, wer (von der Brut) auf dieser Höhe steht? */
  scalds(y: number): boolean {
    return this.hot && this.deep(y);
  }

  /** Der Flutfürst ruft das Wasser: erst sickert es über das Pflaster, dann steigt es. */
  start(): void {
    if (this.phase !== 0) return;
    this.phase = 1;
    this.t = 0;
    this.g.sfx.floodWarn();
    if (this.hot) this.g.notes.stage('DIE GLUT STEIGT', 2, { look: 'glow', col: GOLD, slight: true });
  }

  /** Lässt die Flut sofort ablaufen (der Fürst ist gefallen). */
  end(): void {
    if (this.phase === 0 || this.phase === 4) return;
    // läuft von dem Pegel ab, den sie gerade hat
    this.t = FLOOD_FALL * (1 - this.level / FLOOD_TOP);
    this.phase = 4;
  }

  /** Sekunden, bis die Flut steigt (0 = keine Warnung läuft) */
  get dueIn(): number {
    return this.phase === 1 ? this.warn - this.t : 0;
  }

  /** Steht die Flut hoch genug, um zu schaden (oder ist sie auf dem Weg dorthin)? */
  get up(): boolean {
    return this.phase === 2 || this.phase === 3;
  }

  /** Steht, wer bei Höhe y steht, tief genug in ihr, dass sie bremst (und den Spieler auszehrt)? */
  deep(y: number): boolean {
    return this.phase >= 2 && this.level - y > FLOOD_DEEP;
  }

  update(dt: number): void {
    const g = this.g;
    if (this.hot && this.phase === 0 && !g.dead && !g.director.resting && (this.magmaIn -= dt) <= 0) {
      this.magmaIn = rand(...MAGMA_EVERY);
      this.start();
    }
    if (this.phase === 0 && this.cool <= 0) return;
    this.cool = Math.max(0, this.cool - dt);
    if (this.phase === 0) return;
    this.t += dt;
    const t = this.t;
    if (this.phase === 1) {
      this.level = FLOOD_SEEP * Math.min(1, t / (this.warn * 0.6));
      if (t >= this.warn) {
        this.phase = 2;
        this.t = 0;
        g.shake = Math.min(2.5, g.shake + 0.7);
        g.sfx.floodRise();
      }
    } else if (this.phase === 2) {
      const k = Math.min(1, t / FLOOD_RISE);
      this.level = lerp(FLOOD_SEEP, FLOOD_TOP, k * k * (3 - 2 * k));
      if (t >= FLOOD_RISE) {
        this.phase = 3;
        this.t = 0;
      }
    } else if (this.phase === 3) {
      // sie wogt leicht
      this.level = FLOOD_TOP + Math.sin(t * 2.6) * 0.012;
      if (t >= FLOOD_HOLD) {
        this.phase = 4;
        this.t = 0;
      }
    } else {
      const k = Math.min(1, t / FLOOD_FALL);
      this.level = FLOOD_TOP * (1 - k) * (1 - k);
      if (t >= FLOOD_FALL) {
        this.phase = 0;
        this.level = 0;
        this.cool = FLOOD_COOL;
      }
    }
    // Blasen steigen auf, wo sie steht – nur in der Nähe des Spielers
    if (this.level > 0.02 && Math.random() < dt * (this.phase === 1 ? 26 : 40)) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 9;
      const x = g.x + Math.cos(a) * d,
        z = g.z + Math.sin(a) * d;
      if (!g.arena.isSolid(x, z) && g.arena.groundAt(x, z) < this.level) {
        g.parts.spawn(x, this.level + 0.02, z, rand(-0.2, 0.2), rand(0.5, 1.5), rand(-0.2, 0.2), rand(0.3, 0.7), 0.04, this.hot ? EMBER_COLS[(Math.random() * 3) | 0] : TIDE, -0.4, 1);
      }
    }
  }

  /** Wer in ihr steht, den zehrt sie aus; draußen läuft der Takt langsam auf null zurück. */
  soak(dt: number, flooded: boolean): void {
    if (flooded) {
      this.soakT += dt;
      if (this.soakT >= FLOOD_TICK) {
        this.soakT -= FLOOD_TICK;
        this.drown();
      }
    } else this.soakT = Math.max(0, this.soakT - dt * 0.5);
  }

  /** Die Flut zehrt am Spieler – wie die Glut kein Treffer von außen. */
  private drown(): void {
    const g = this.g;
    if (g.dead || g.rules.won) return;
    g.hp -= FLOOD_DMG * g.toll;
    this.drownings++;
    g.hurtFlash = Math.max(g.hurtFlash, 0.45);
    g.shake = Math.min(2.5, g.shake + 0.35);
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.283;
      g.parts.spawn(g.x + Math.cos(a) * 0.3, this.level + 0.03, g.z + Math.sin(a) * 0.3, Math.cos(a) * rand(0.3, 1.2), rand(1.2, 2.8), Math.sin(a) * rand(0.3, 1.2), rand(0.3, 0.6), 0.05, this.hot ? EMBER_COLS[i % 3] : TIDE, 5, 1);
    }
    if (this.hot) g.sfx.sizzle(true);
    else g.sfx.drown();
    if (g.hp <= 0) g.die();
  }

  /** Gischt am Fuß der Wasserfälle – nur in Sichtweite des Spielers. */
  spray(dt: number): void {
    const g = this.g;
    for (const f of g.arena.falls) {
      const d = Math.hypot(f.x - g.x, f.z - g.z);
      if (d > 22) continue;
      if (Math.random() > dt * 46 * f.w) continue;
      const along = rand(-0.5, 0.5) * f.w;
      const x = f.x + (f.dz !== 0 ? along : f.dx * rand(0.05, 0.4)),
        z = f.z + (f.dx !== 0 ? along : f.dz * rand(0.05, 0.4));
      // feiner Dunst, der aufsteigt und abtreibt
      if (Math.random() < 0.6) g.parts.spawn(x, f.y + rand(0, 0.25), z, f.dx * rand(0.2, 1.3) + rand(-0.3, 0.3), rand(0.5, 2.2), f.dz * rand(0.2, 1.3) + rand(-0.3, 0.3), rand(0.4, 0.9), rand(0.035, 0.06), SPRAY, 4, 0.35);
      else g.parts.spawn(x, f.y + rand(0.1, 0.5), z, f.dx * rand(0.1, 0.5), rand(0.1, 0.5), f.dz * rand(0.1, 0.5), rand(0.7, 1.5), rand(0.05, 0.085), [0.5, 0.72, 0.8], -0.5, 0.2);
    }
  }
}
