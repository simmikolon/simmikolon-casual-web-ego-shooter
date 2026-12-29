// Der Gnadenstoß: Wer schwer angeschlagen ist, taumelt manchmal – er leuchtet blau, schleppt sich nur noch dahin und greift
// nicht mehr an. Rammt man ihn mit dem Schub, zerreißt es ihn, gleich wie groß er ist: das gibt Leben, und der Schub ist
// sofort wieder geladen. So geht man bei wenig Leben nach vorn, statt wegzulaufen.
//
// Es trifft nur wenige (fits): die Großen einmal, sobald sie fast am Ende sind; Mittlere, wenn gleich der erste Treffer sie so
// weit bringt; und wer selbst kaum noch Leben hat, dem hilft jeder Angeschlagene. Leichte erschlägt der Schub ohnehin.
//
// Zwei Segen des Schubs bauen darauf auf: Mit dem Henker reicht dafür schon mehr Rest, die Mittleren brauchen keinen ersten
// Treffer mehr, und alle taumeln länger. Mit dem Schlachtfest läuft vom Zerrissenen eine Welle aus (feast) und steckt
// die Umstehenden an. Rammt man einen von ihnen, springt es nur noch auf die über, die schon verletzt sind: so geht es vom einen
// zum nächsten, aber nicht endlos durch die ganze Horde.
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
import { MARKS } from './data/enemies';

/** Das Blau der Taumelnden: satter als Schild, Frost und Schub, damit man es nicht verwechselt */
export const MERCY: RGB = [0.08, 0.25, 1];

// ---------------------------------------------------------------- Wer taumelt

/** Ab so viel Leben von Haus aus zählt einer zu den Großen (Koloss, Schinder, Rippenmaul, Brecher, Söldner) bzw. den Mittleren */
const BIG_HP = 14,
  MID_HP = 5;
/** So wenig (Anteil) muss ihm noch bleiben: den Großen, allen anderen – ohne den Henker, mit einer Stufe, mit zweien */
const LOW_BIG = [0.25, 0.35, 0.45],
  LOW = [0.34, 0.45, 0.55];
/** Unter diesem Anteil Leben ist der Spieler in Not */
const NEED = 0.4;
/** Pause zwischen zweien, die nicht zu den Großen gehören (s; wieder je Stufe des Henkers) */
const GAP = [8, 5, 3];
/** Weiter weg taumelt keiner: dorthin käme man nicht mehr rechtzeitig */
const FAR = 12;

// ---------------------------------------------------------------- Wie er taumelt

/** So lange (s, je Stufe des Henkers), und mit diesem Anteil seines Tempos schleppt er sich dahin */
const REEL = [4, 5, 6];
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

// ---------------------------------------------------------------- Das Schlachtfest

/** So weit und so schnell läuft die Welle, und so viele geraten höchstens unter ihr ins Taumeln */
const FEAST_R = 5.5,
  FEAST_SPEED = 13,
  FEAST_MAX = 3;
/** Einem Großen darf dafür höchstens so viel (Anteil) geblieben sein */
const FEAST_BIG = 0.5;
const FEAST_COL: RGB = [0.2, 0.17, 1];

/** Die Welle: läuft von (x, y, z) aus und ist bei r; left = so viele dürfen noch, sore = nur schon Verletzte */
interface Feast {
  x: number;
  y: number;
  z: number;
  r: number;
  left: number;
  sore: boolean;
}

export class Mercy {
  // für die Auswertung: so viele haben getaumelt (davon Große), so viele hat der Spieler erlöst, so viel Leben gab es dafür
  reeled = 0;
  big = 0;
  reaped = 0;
  healed = 0;
  /** ... und so viele davon hat das Schlachtfest angesteckt */
  spread = 0;

  private feasts: Feast[] = [];
  /** wen eine Welle angesteckt hat */
  private caught = new WeakSet<Enemy>();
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
    this.spread = prev.spread;
  }

  /** Der Spieler hat ihn getroffen. */
  note(e: Enemy): void {
    this.hit.add(e);
  }

  /** Prallt gerade alles an ihm ab? Dann stiebt es blau. (Auch am Fürsten, wenn er sich zwischen zwei Akten entzieht: lord.hit) */
  deflects(e: Enemy, x: number, y: number, z: number): boolean {
    if (e.proof <= 0) return false;
    this.g.parts.burst(x, y, z, 3, e.type === 'lord' ? MARKS.shield.col : MERCY, 2.6, 0.3, 0.045, 1);
    return true;
  }

  /** Hat der Spieler kaum noch Leben? */
  private get need(): boolean {
    return this.g.hp < this.g.maxHp * NEED;
  }

  /** Kann er überhaupt (noch) taumeln? */
  private able(e: Enemy): boolean {
    const g = this.g;
    if (e.def.minor || e.type === 'lord' || e.type === 'thief' || e.reeled || e.powder > 0) return false;
    if (e.state === S_DYING || e.state === S_SPAWN || e.state === S_DOWN || e.state === S_FADE) return false;
    // (unter Morsch zerfällt ohnehin alles beim ersten Treffer)
    if (g.dead || g.mutator === 'brittle' || Math.hypot(e.x - g.x, e.z - g.z) > FAR) return false;
    // (in der Glut oder mitten in einer Mauer – der Schemen – ist er nicht zu rammen)
    return !g.arena.isSolid(e.x, e.z) && !g.arena.inLava(e.x, e.z);
  }

  /** Taumelt er nach diesem Treffer? first: es war sein erster */
  private fits(e: Enemy, first: boolean): boolean {
    if (!this.able(e)) return false;
    const { axe } = this.g.perks;
    const { hp } = e.def;
    const left = e.hp / e.maxHp;
    if (hp >= BIG_HP) return left <= LOW_BIG[axe];
    return this.gap <= 0 && left <= LOW[axe] && (this.need || (hp >= MID_HP && (first || axe > 0)));
  }

  /** Bringt ihn ins Taumeln, wenn er das überhaupt (noch) kann – gleich wie viel Leben ihm geblieben ist. */
  reel(e: Enemy): boolean {
    if (!this.able(e)) return false;
    this.begin(e);
    return true;
  }

  /** Er beginnt zu taumeln. */
  begin(e: Enemy): void {
    const g = this.g;
    const big = e.def.hp >= BIG_HP;
    e.reel = e.reeled = true;
    e.proof = PROOF;
    e.throb = Math.PI / 2;
    e.burn = 0;
    // (ein Posten, der noch nichts ahnte, weiß jetzt Bescheid – sonst drehte er leuchtend weiter seine Runde)
    if (e.post) g.gang.wake(e);
    e.reelT = REEL[g.perks.axe];
    g.brood.stun(e, e.reelT);
    if (!big) this.gap = GAP[g.perks.axe];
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
    return (0.64 + 0.36 * Math.sin(e.throb)) * Math.min(1, e.reelT * 3);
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
    this.feast(dt);
    for (const e of g.enemies) {
      if (!e.reel) continue;
      if (e.proof > 0) e.burn = 0;
      e.proof = Math.max(0, e.proof - dt);
      e.throb += dt * (this.near(e) ? BEAT_NEAR : BEAT);
      e.reelT -= dt;
      if (e.state !== S_DYING && e.state !== S_DOWN && e.daze > 0 && e.reelT > 0) continue;
      // vorbei: er macht weiter wie gewohnt, auch wenn ihn inzwischen noch etwas benommen gemacht hat (nur wer liegt, steht erst auf)
      e.reel = false;
      e.reelT = e.proof = 0;
      if (e.toss <= 0) e.daze = 0;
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
    if (g.perks.feast) {
      this.feasts.push({ x: e.x, y: e.y, z: e.z, r: 0, left: FEAST_MAX, sore: this.caught.has(e) });
      g.rings.push({ x: e.x, z: e.z, radius: FEAST_R, col: FEAST_COL, t: 0, life: (FEAST_R / FEAST_SPEED) * 1.5, glow: 0.25 });
    }
    g.shake = Math.min(2.2, g.shake + (big ? 0.7 : 0.4));
    g.sfx.play(reap(big));
    g.notes.tick('GNADENSTOSS', MERCY_TEXT);
  }

  // ---------------------------------------------------------------- Das Schlachtfest

  /** Die Wellen laufen weiter; wen sie auf freier Bahn erreichen, der taumelt. */
  private feast(dt: number): void {
    if (this.feasts.length === 0) return;
    const g = this.g;
    for (const f of this.feasts) {
      f.r += FEAST_SPEED * dt;
      for (const e of g.enemies) {
        if (f.left <= 0) break;
        const share = e.hp / e.maxHp;
        if ((f.sore && share >= 1) || (e.def.hp >= BIG_HP && share > FEAST_BIG) || !this.able(e)) continue;
        if (Math.hypot(e.x - f.x, e.z - f.z) > Math.min(f.r, FEAST_R) + e.def.radius || Math.abs(e.y - f.y) > 1.5) continue;
        if (!g.arena.los(f.x, f.z, e.x, e.z, g.arena.shot)) continue;
        f.left--;
        this.spread++;
        this.caught.add(e);
        this.begin(e);
      }
    }
    this.feasts = this.feasts.filter((f) => f.left > 0 && f.r < FEAST_R);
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
