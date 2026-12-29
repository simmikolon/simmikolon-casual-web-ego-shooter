// Die Regeln der Spiele, in denen man gegen Menschen antritt – Turm (tower.ts) und Überfall (raid.ts). Gemeinsam ist ihnen, was man
// trägt und wer kommt: gezeichnete Waffen mit knapper Munition (weapons/arsenal.ts, im Bild hud/belt.ts), kein Rausch, keine Kerne,
// keine Entladung. Posten stehen von Anfang an da und ahnen nichts; schlägt einer Alarm, rückt Verstärkung nach, Welle für Welle
// und in der Besetzung, die die Karte nennt (FloorWave). Kein Altar, keine Seelenschale, kein Fürst, keine Vorzeichen.
//
// Der Weg durch die Karte – was verriegelt ist und wann es weitergeht – ist in jedem Spiel ein anderer: mechanics/tower.ts, mechanics/raid.ts.
import type { FloorWave } from '../arena-def';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { LightSet } from '../../gfx/renderer';
import { BLOOD, S_DYING } from '../common';
import type { EType } from '../data/enemies';
import { PERK_IDS, type PerkId } from '../data/perks';
import { Arsenal, PLAIN } from '../weapons/arsenal';
import type { Weapon } from '../weapons/belt';
import { Rules, type Spot } from './rules';

/** Sind nur noch ahnungslose Posten übrig, machen sie sich nach so vielen Sekunden selbst auf die Suche */
const POSTS_SEEK = 9;
/**
 * Wer in jeder Hand eine Waffe hat, dem schicken sie mehr Leute, dichter hintereinander: Kontingent, Nachschub, Gedränge – und von
 * jeder Art so viele mehr zugleich. Der Reihe nach: ohne, mit zwei Pistolen, mit zwei Maschinenpistolen dazu.
 */
const FORCE = [
  { cost: 1, rate: 1, room: 1, max: 0 },
  { cost: 1.3, rate: 1.5, room: 1.35, max: 1 },
  { cost: 1.5, rate: 1.8, room: 1.5, max: 2 },
];
/** Segen, die nur mit Rausch, Kernen und Entladung etwas taugen */
const CRYPT_PERKS: readonly PerkId[] = ['calm', 'core', 'echo', 'chill'];
const CREW_PERKS = PERK_IDS.filter((id) => !CRYPT_PERKS.includes(id));

export abstract class CrewRules extends Rules {
  override readonly arsenal: Arsenal;
  /** So sehr nehmen sie ihn in dieser Welle ernst */
  private force = FORCE[0];
  /** so lange (s) ist außer ahnungslosen Posten niemand mehr übrig */
  private quietT = 0;

  constructor(g: Game) {
    super(g);
    this.arsenal = new Arsenal(g, { ...PLAIN, wants: (w) => this.wants(w) });
  }

  // ---- Was das einzelne Spiel weiß

  /** Kann er noch eine solche Waffe tragen? */
  protected abstract wants(w: Weapon): boolean;
  /** Hat einer Alarm geschlagen? Vorher rückt niemand nach. */
  protected abstract get alarm(): boolean;
  /** die Welle, die gerade läuft (oder zuletzt lief) */
  protected abstract get now(): FloorWave;

  // ---------------------------------------------------------------- Waffen

  override get rage(): boolean {
    return false;
  }

  override get cores(): boolean {
    return false;
  }

  override get feel(): boolean {
    return false;
  }

  /** Brecher und Söldner kommen hier viel öfter als in der Gruft die Kolosse: jeder gibt entsprechend weniger */
  override get mercy(): number {
    return 0.4;
  }

  override get perks(): readonly PerkId[] {
    return CREW_PERKS;
  }

  /** Die zweite Taste lädt nach */
  override wield(dt: number, fire: boolean, alt: boolean, swap: boolean, slot = 0, load = false): void {
    const g = this.g;
    if (!g.director.idle) g.frost = Math.max(0, g.frost - dt);
    this.arsenal.belt.update(dt, fire, alt || load, swap, slot);
  }

  override get altReady(): boolean {
    return this.arsenal.belt.hand.canReload;
  }

  /** Unentdeckt schleicht sie, nach dem Alarm treibt sie – umso mehr, je mehr hinter einem her sind */
  override get drive(): number {
    if (!this.alarm) return 0;
    return Math.min(4, 2 + this.g.enemies.reduce((n, e) => n + (e.post || e.state === S_DYING ? 0 : 1), 0) * 0.25);
  }

  /** Herzen und Kraftgaben wie überall – dazu Munition */
  override reward(e: Enemy): void {
    super.reward(e);
    this.arsenal.ammo.falls(e);
  }

  // ---------------------------------------------------------------- Die Welle

  /**
   * Beginnt die Welle `w`. Ihr Kontingent ist die Verstärkung, die nachrückt; die Posten stehen schon da und zählen für die
   * Leiste mit. Sie kommt so schnell und so dicht wie die Arena-Welle, die `grade` nennt.
   */
  protected muster(w: FloorWave): void {
    const g = this.g;
    const D = g.director;
    g.wave = w.grade;
    this.quietT = 0;
    const { plan } = w;
    this.force = FORCE[this.arsenal.guns.filter((w) => w.twin).length];
    const { cost: k, rate, room, max } = this.force;
    const more = max ? { ...plan, cost: plan.cost * k, rate: plan.rate * rate, room: Math.min(1, plan.room * room) } : plan;
    D.begin(more, false);
    const cost = more.cost * g.diff.flow;
    let posts = 0;
    for (const e of g.enemies) if (e.post && e.state !== S_DYING) posts += e.def.cost;
    D.fund(cost, cost + posts);
  }

  /** Solange kein Posten Alarm geschlagen hat, rückt niemand nach */
  override get held(): boolean {
    return !this.alarm;
  }

  /** Nur noch Posten übrig, die nichts ahnen: nach einer Weile machen sie sich selbst auf die Suche. */
  override unaware(dt: number, alone: boolean): void {
    const g = this.g;
    this.quietT = alone ? this.quietT + dt : 0;
    if (this.quietT <= POSTS_SEEK) return;
    this.quietT = 0;
    g.gang.rouse();
    g.notes.shout('SIE SUCHEN DICH!', BLOOD, 2);
  }

  /** Die Besetzung der Welle – von jeder Art nie mehr als ihr Höchstmaß zugleich */
  pick(): EType {
    const g = this.g;
    const { cast } = this.now;
    const { banned } = g.director;
    let sum = 0;
    const fits = cast.filter((c) => g.enemies.reduce((n, e) => n + (e.type === c.type && e.state !== S_DYING ? 1 : 0), 0) < c.max + this.force.max && !banned.has(c.type));
    for (const c of fits) sum += c.weight;
    let r = Math.random() * sum;
    for (const c of fits) {
      r -= c.weight;
      if (r <= 0) return c.type;
    }
    return cast[0].type;
  }

  override get presents(): boolean {
    return true;
  }

  override lights(L: LightSet, _time: number): void {
    this.arsenal.lights(L);
  }

  /** Der nächste Gegner, zu Fuß gerechnet (für den Autopiloten) */
  protected get prey(): Spot | null {
    const { g } = this;
    const A = g.arena;
    let near: Spot | null = null,
      best = 1e9;
    for (const e of g.enemies) {
      if (e.state === S_DYING) continue;
      const f = A.flowWalk[Math.floor(e.z) * A.w + Math.floor(e.x)];
      if (f >= 0 && f < best) {
        best = f;
        near = e;
      }
    }
    return near;
  }
}
