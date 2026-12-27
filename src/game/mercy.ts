// Der Gnadenstoß: Wer schwer angeschlagen ist, taumelt manchmal – er leuchtet blau, schleppt sich nur noch dahin und greift
// nicht mehr an. Rammt man ihn mit dem Schub, zerreißt es ihn, gleich wie groß er ist: das gibt Leben, und der Schub ist
// sofort wieder geladen. So geht man bei wenig Leben nach vorn, statt wegzulaufen.
//
// Es trifft nur wenige (fits): die Großen einmal, sobald sie fast am Ende sind; Mittlere, wenn gleich der erste Treffer sie so
// weit bringt; und wer selbst kaum noch Leben hat, dem hilft jeder Angeschlagene. Leichte erschlägt der Schub ohnehin.
//
// Von außen: Game.damage merkt vor, wen der Spieler getroffen hat (note); der Schub sucht sich sein Ziel (lure) und meldet den
// Stoß (reap). Wer taumelt (Enemy.reel), den zeichnet draw/brood.ts; dass er dabei schleicht, steht in ai/brood.ts, und das
// Auto-Feuer lässt ihn aus (weapons/gun.ts).
import type { Enemy } from './entities';
import type { Game } from './game';
import type { RGB } from '../gfx/renderer';
import { rand } from '../core/util';
import { reap, reel } from '../klang/gnade';
import { PLAYER_R, S_DOWN, S_DYING, S_FADE, S_SPAWN, WHITE } from './common';

/** Das Blau der Taumelnden: satter als Schild, Frost und Schub, damit man es nicht verwechselt */
export const MERCY: RGB = [0.08, 0.25, 1];

// ---------------------------------------------------------------- Wer taumelt

/** Ab so viel Leben von Haus aus zählt einer zu den Großen (Koloss, Schinder, Rippenmaul, Brecher, Söldner) bzw. den Mittleren */
const BIG_HP = 14,
  MID_HP = 5;
/** So wenig (Anteil) muss ihm noch bleiben: den Großen, allen anderen */
const LOW_BIG = 0.25,
  LOW = 0.34;
/** Unter diesem Anteil Leben ist der Spieler in Not */
const NEED = 0.4;
/** Pause zwischen zweien, die nicht zu den Großen gehören (s) */
const GAP = 8;
/** Weiter weg taumelt keiner: dorthin käme man nicht mehr rechtzeitig */
const FAR = 12;

// ---------------------------------------------------------------- Wie er taumelt

/** So lange (s), und mit diesem Anteil seines Tempos schleppt er sich dahin */
const REEL = 4;
export const REEL_PACE = 0.2;
/** So lange (s) prallt erst einmal alles an ihm ab: man schießt ja noch, wenn er zu leuchten beginnt */
const PROOF = 0.6;
/** So schnell pulsiert er (rad/s) – und so schnell, wenn der Schub ihn von hier aus erreicht */
const BEAT = 6,
  BEAT_NEAR = 15;

// ---------------------------------------------------------------- Der Stoß

/** So weit (von Mitte zu Mitte) zieht der Schub zu ihm hin, wenn er höchstens so weit neben der Richtung steht (cos). LURE_OFF: so viel zählt die Richtung gegen die Nähe */
const LURE = 4.8,
  LURE_COS = 0.82,
  LURE_OFF = 8;
/** Leben für einen Großen, für jeden anderen – und in Not so viel mal mehr (im Turm gibt es weniger: Rules.mercy) */
const HEAL_BIG = 25,
  HEAL = 10,
  HEAL_NEED = 1.5;
/** ... in so vielen kleinen Herzen */
const HEARTS_BIG = 4,
  HEARTS = 2;
/** So lange (s) trifft einen danach nichts */
const SAFE = 0.5;

export class Mercy {
  // für die Auswertung: so viele haben getaumelt (davon Große), so viele hat der Spieler erlöst, so viel Leben gab es dafür
  reeled = 0;
  big = 0;
  reaped = 0;
  healed = 0;

  /** wen der Spieler in diesem Bild getroffen hat – geurteilt wird erst, wenn alle Schrote und Splitter angekommen sind */
  private hit = new Set<Enemy>();
  private gap = 0;

  constructor(private readonly g: Game) {}

  /** Turmsturm: was in die nächste Etage mitkommt (Game.inherit). */
  inherit(prev: Mercy): void {
    this.reeled = prev.reeled;
    this.big = prev.big;
    this.reaped = prev.reaped;
    this.healed = prev.healed;
  }

  /** Der Spieler hat ihn getroffen. */
  note(e: Enemy): void {
    this.hit.add(e);
  }

  /** Prallt gerade alles an ihm ab? Dann stiebt es blau. */
  deflects(e: Enemy, x: number, y: number, z: number): boolean {
    if (e.proof <= 0) return false;
    this.g.parts.burst(x, y, z, 3, MERCY, 2.6, 0.3, 0.045, 1);
    return true;
  }

  /** Hat der Spieler kaum noch Leben? */
  private get need(): boolean {
    return this.g.hp < this.g.maxHp * NEED;
  }

  /** Taumelt er nach diesem Treffer? first: es war sein erster */
  private fits(e: Enemy, first: boolean): boolean {
    const g = this.g;
    const d = e.def;
    if (d.minor || e.type === 'lord' || e.type === 'thief' || e.reeled || e.powder > 0) return false;
    if (e.state === S_DYING || e.state === S_SPAWN || e.state === S_DOWN || e.state === S_FADE) return false;
    // (unter Morsch zerfällt ohnehin alles beim ersten Treffer)
    if (g.dead || g.mutator === 'brittle' || Math.hypot(e.x - g.x, e.z - g.z) > FAR) return false;
    // (in der Glut oder mitten in einer Mauer – der Schemen – ist er nicht zu rammen)
    if (g.arena.isSolid(e.x, e.z) || g.arena.inLava(e.x, e.z)) return false;
    const left = e.hp / e.maxHp;
    if (d.hp >= BIG_HP) return left <= LOW_BIG;
    return this.gap <= 0 && left <= LOW && (this.need || (first && d.hp >= MID_HP));
  }

  /** Er beginnt zu taumeln. */
  begin(e: Enemy): void {
    const g = this.g;
    const big = e.def.hp >= BIG_HP;
    e.reel = e.reeled = true;
    e.proof = PROOF;
    e.throb = Math.PI / 2;
    e.burn = 0;
    g.brood.stun(e, REEL);
    if (!big) this.gap = GAP;
    this.reeled++;
    if (big) this.big++;
    const y = e.y + e.def.fly + e.def.h * 0.5;
    g.parts.burst(e.x, y, e.z, 18, MERCY, 3.4, 0.6, 0.055, 2);
    g.parts.burst(e.x, y, e.z, 6, WHITE, 2.4, 0.4, 0.04, 1.6);
    g.flashes.push({ x: e.x, y, z: e.z, radius: 4.5, col: MERCY, t: 0, life: 0.35, ball: 0 });
    g.rings.push({ x: e.x, z: e.z, radius: 1.3 + e.def.radius, col: MERCY, t: 0, life: 0.4, glow: 0.4 });
    g.sfx.play(reel(g.volAt(e.x, e.z), big));
    g.learn('gnade');
  }

  /** Erreicht ihn der Schub von hier aus – und ist einer geladen? */
  near(e: Enemy): boolean {
    const g = this.g;
    return g.dash.charges > 0 && Math.abs(e.y - g.y) <= 1 && Math.hypot(e.x - g.x, e.z - g.z) <= LURE;
  }

  /** 0..1: wie hell er gerade pulsiert */
  glow(e: Enemy): number {
    return (0.64 + 0.36 * Math.sin(e.throb)) * Math.min(1, e.daze * 3);
  }

  /** Einmal je Bild, wenn alles getroffen hat, was treffen wollte. */
  update(dt: number): void {
    const g = this.g;
    this.gap = Math.max(0, this.gap - dt);
    for (const e of this.hit) {
      const first = e.fresh;
      e.fresh = false;
      if (this.fits(e, first)) this.begin(e);
    }
    this.hit.clear();
    for (const e of g.enemies) {
      if (!e.reel) continue;
      if (e.proof > 0) e.burn = 0;
      e.proof = Math.max(0, e.proof - dt);
      e.throb += dt * (this.near(e) ? BEAT_NEAR : BEAT);
      if (e.state !== S_DYING && e.state !== S_DOWN && e.daze > 0) continue;
      e.reel = false;
      e.proof = 0;
    }
  }

  // ---------------------------------------------------------------- Der Stoß

  /** Zu wem zieht es den Schub, der in Richtung (dx, dz) losgeht? Zu dem, der am ehesten in dieser Richtung steht, sonst zum Nächsten – wenn die Bahn frei ist. */
  lure(dx: number, dz: number): { x: number; z: number; way: number } | null {
    const g = this.g;
    const A = g.arena;
    let best: { x: number; z: number; way: number } | null = null,
      least = Infinity;
    for (const e of g.enemies) {
      if (!e.reel || !g.solidFoe(e) || Math.abs(e.y - g.y) > 1) continue;
      const nx = e.x - g.x,
        nz = e.z - g.z;
      const d = Math.hypot(nx, nz);
      const cos = (nx * dx + nz * dz) / (d || 1);
      if (d > LURE || d < 0.05 || cos < LURE_COS || A.inLava(e.x, e.z) || !A.los(g.x, g.z, e.x, e.z, A.shot)) continue;
      const off = d * (1 + LURE_OFF * (1 - cos));
      if (off >= least) continue;
      least = off;
      best = { x: nx / d, z: nz / d, way: d - e.def.radius - PLAYER_R };
    }
    return best;
  }

  /** Der Schub hat ihn zerrissen: Leben, ein neuer Schub, ein Augenblick Ruhe. */
  reap(e: Enemy): void {
    const g = this.g;
    const big = e.def.hp >= BIG_HP;
    const y = e.y + e.def.fly + e.def.h * 0.5;
    this.reaped++;
    // (unter der Dürre lässt niemand Herzen fallen, auch er nicht)
    if (!g.pact.load.dearth) this.hearts(e, y, Math.round((big ? HEAL_BIG : HEAL) * (this.need ? HEAL_NEED : 1) * g.rules.mercy), big ? HEARTS_BIG : HEARTS);
    g.rules.loot.pause();
    g.dash.recharge();
    g.iframes = Math.max(g.iframes, SAFE);
    g.parts.burst(e.x, y, e.z, big ? 40 : 24, MERCY, big ? 6 : 4.6, 0.7, 0.06, 2.4);
    g.parts.burst(e.x, y, e.z, 10, WHITE, 3.6, 0.4, 0.045, 2);
    // (man steht mitten darin: es soll blau aufleuchten, nicht blenden)
    g.flashes.push({ x: e.x, y, z: e.z, radius: big ? 5 : 4, col: [MERCY[0] * 0.25, MERCY[1] * 0.25, MERCY[2] * 0.25], t: 0, life: 0.4, ball: 0 });
    g.rings.push({ x: e.x, z: e.z, radius: big ? 3 : 2.2, col: MERCY, t: 0, life: 0.38, glow: 0.7 });
    g.shake = Math.min(2.2, g.shake + (big ? 0.7 : 0.4));
    g.sfx.play(reap(big));
    g.notes.tick('GNADENSTOSS', MERCY_TEXT);
  }

  /** Kleine Herzen springen aus ihm heraus und fliegen einem eins nach dem anderen zu. */
  private hearts(e: Enemy, y: number, heal: number, n: number): void {
    const g = this.g;
    this.healed += heal;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + rand(-0.4, 0.4);
      let x = e.x + Math.cos(a) * 0.55,
        z = e.z + Math.sin(a) * 0.55;
      if (g.arena.isSolid(x, z)) {
        x = e.x;
        z = e.z;
      }
      // (so geteilt, dass die Summe stimmt)
      const part = Math.floor(((i + 1) * heal) / n) - Math.floor((i * heal) / n);
      g.pickups.push({ x, y, z, kind: 'heart', core: 'split', t: 0, ttl: 16, orbit: false, homing: true, heal: part, wait: 0.22 + i * 0.09 });
    }
  }
}

/** (als Schrift heller, damit es im Ticker zu lesen ist) */
export const MERCY_TEXT: RGB = [0.34, 0.54, 1];
