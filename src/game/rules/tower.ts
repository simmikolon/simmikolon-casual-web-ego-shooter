// Die Regeln des Turms: statt Wellen ohne Ende hat jede Etage eine Besatzung. Posten stehen von Anfang an da; schlägt
// einer Alarm, rückt durch die Treppenhäuser Verstärkung nach. Ist die letzte Welle der Etage überstanden, ist der
// Aufzug frei, und in der Kabine gibt es eine Verstärkung zur Wahl. Kein Altar, keine Seelenschale, kein Fürst, keine
// Vorzeichen; Herzen kommen vom Depot.
//
// Der Weg durch die Etage – Posten, Alarm, Schlösser, Stromausfall, Lichtschalter, Aufzug – steht in mechanics/tower.ts
// (hier: way), die Etagen selbst in game/tower/, die Bande in ai/gang.ts.
//
// Rausch, Kerne und Entladung gibt es hier nicht: man trägt eine Pistole, dazu Flinte und Maschinenpistole, Pistole und
// Maschinenpistole später in jeder Hand (weapons/arsenal.ts, im Bild hud/belt.ts). Ihre Munition ist knapp; Gegner lassen welche
// fallen, der Rest kommt vom Depot und aus verschlossenen Räumen (weapons/ammo.ts).
import type { FloorDef, FloorWave } from '../arena-def';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import { BLOOD, PLAYER_R, S_DYING, WHITE } from '../common';
import type { EType } from '../data/enemies';
import { PERK_IDS, type PerkId } from '../data/perks';
import { Tower } from '../mechanics/tower';
import { floorName } from '../tower';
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
const TOWER_PERKS = PERK_IDS.filter((id) => !CRYPT_PERKS.includes(id));

export class TowerRules extends Rules {
  /** der Weg durch die Etage */
  readonly way: Tower;
  override readonly arsenal: Arsenal;
  /** So sehr nehmen sie ihn in dieser Welle ernst */
  private force = FORCE[0];
  /** so lange (s) ist außer ahnungslosen Posten niemand mehr übrig */
  private quietT = 0;

  constructor(
    g: Game,
    readonly floor: FloorDef,
  ) {
    super(g);
    this.way = new Tower(g, floor, (x, z) => this.arsenal.ammo.gift(x, z));
    this.arsenal = new Arsenal(g, { ...PLAIN, wants: (w) => this.wants(w) });
  }

  /** Die zweite Maschinenpistole gibt es erst, wenn er zwei Pistolen hat: immer eins nach dem anderen */
  private wants(w: Weapon): boolean {
    const { pistol, smg } = this.arsenal;
    if (!w.owned) return true;
    return !w.twin && (w === pistol || (w === smg && pistol.twin));
  }

  get place(): string {
    return 'DEPOT';
  }

  override init(): void {
    this.g.arms.none = true;
    this.way.init();
  }

  /** Man steht in der Kabine, wie man unten eingestiegen ist (sie ist überall gleich groß, liegt aber nicht überall gleich). */
  override arrive(prev: Game): void {
    const g = this.g;
    const from = prev.rules;
    const at = this.floor.arrive;
    if (!(from instanceof TowerRules)) return;
    this.arsenal.inherit(from.arsenal);
    if (!at) return;
    const out = from.floor.exit;
    const x = prev.x - out.x + at.x,
      z = prev.z - out.z + at.z;
    if (from.way.inExit(prev.x, prev.z) && !g.arena.collides(x, z, PLAYER_R)) g.place(x, z, prev.yaw);
  }

  override update(dt: number): void {
    this.arsenal.update(dt, this.way.stage === 0);
    this.way.update(dt);
  }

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
    return TOWER_PERKS;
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
    if (!this.way.alarm) return 0;
    return Math.min(4, 2 + this.g.enemies.reduce((n, e) => n + (e.post || e.state === S_DYING ? 0 : 1), 0) * 0.25);
  }

  /** Herzen und Kraftgaben wie überall – dazu Munition */
  override reward(e: Enemy): void {
    super.reward(e);
    this.arsenal.ammo.falls(e);
  }

  // ---------------------------------------------------------------- Die Welle

  /** die Welle, die gerade läuft (oder zuletzt lief) */
  private get now(): FloorWave {
    return this.floor.waves[Math.max(0, this.way.wave)];
  }

  /**
   * Die nächste Welle der Etage. Ihr Kontingent ist die Verstärkung, die nachrückt; die Posten stehen schon da und
   * zählen für die Leiste mit. Sie kommt so schnell und so dicht wie die Arena-Welle, die `grade` nennt.
   */
  nextWave(): void {
    const g = this.g;
    const D = g.director;
    const f = this.floor;
    const n = this.way.nextWave();
    const w = f.waves[n];
    g.wave = w.grade;
    this.quietT = 0;
    const { plan } = w;
    this.force = FORCE[this.arsenal.guns.filter((w) => w.twin).length];
    const { cost: k, rate, room, max } = this.force;
    const more = max ? { ...plan, cost: plan.cost * k, rate: plan.rate * rate, room: Math.min(1, plan.room * room) } : plan;
    D.begin(more, false);
    const def = g.arena.def;
    const sub = (n === 0 ? def.tip : w.tip) ?? '',
      subCol = def.tipCol ?? WHITE;
    if (n === 0) g.notes.stage(def.name, 4.5, { over: floorName(f.no), sub, subCol });
    else g.notes.stage('WELLE ' + (n + 1) + ' VON ' + f.waves.length, 3.4, { sub, subCol });
    if (n > 0) g.sfx.wave();
    const cost = more.cost * g.diff.flow;
    let posts = 0;
    for (const e of g.enemies) if (e.post && e.state !== S_DYING) posts += e.def.cost;
    D.fund(cost, cost + posts);
  }

  /** Solange kein Posten Alarm geschlagen hat, rückt niemand nach */
  override get held(): boolean {
    return !this.way.alarm;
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

  entry(force: boolean): Spot | null {
    return this.way.entry(force);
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

  /** Eine kurze Atempause bis zur nächsten Welle – nach der letzten ist die Etage gesichert, und der Aufzug gibt die Fahrt frei. */
  cleared(): number {
    this.arsenal.ammo.supply();
    return this.way.waveDone();
  }

  /** Die Pause steht, solange der Weg zur nächsten Welle noch verriegelt ist (Schlüsselkarte, Strom, Lichtschalter). */
  rest(): boolean {
    return !this.way.secured && !this.way.goal;
  }

  /** Der Aufzug ist oben: es geht auf der nächsten Etage weiter – oder der Turm ist bezwungen */
  override get done(): boolean {
    return this.way.done;
  }

  // ---------------------------------------------------------------- Orte, Alarm, Licht

  /** Das Depot, von dem gerade die Herzen kommen: jede Welle kann ihr eigenes haben */
  override get altar(): Spot {
    return (this.way.wave < 0 ? null : this.now.depot) ?? this.g.arena.def.altar;
  }

  override get view(): Spot {
    return this.floor.view ?? this.g.arena.def.altar;
  }

  /** Im Turm hören es die Posten nebenan, wenn einer fällt – und spätestens jetzt ist Alarm */
  override fell(e: Enemy): void {
    this.way.fell(e.x, e.z);
  }

  override raise(): void {
    this.way.raise();
  }

  override get presents(): boolean {
    return true;
  }

  /** Bei Stromausfall */
  override get gloomy(): boolean {
    return this.way.fuse !== null;
  }

  /** (der Strom fällt schlagartig aus – und kommt ebenso wieder) */
  override darkness(): number {
    return this.way.outage;
  }

  override get outage(): number {
    return this.way.outage;
  }

  override lights(L: LightSet, time: number): void {
    this.way.lights(L, time);
    this.arsenal.lights(L);
  }

  override draw(r: Renderer, time: number, rx: number, rz: number, cam: Camera): void {
    this.arsenal.draw(r, rx, rz, cam);
    this.way.draw(r, time, rx, rz);
  }

  /** In den Aufzug, wenn die Etage gesichert ist; sonst dorthin, wo das Schloss aufgeht; sonst zum nächsten Gegner. */
  override get quest(): Spot | null {
    const { way, g } = this;
    if (way.secured) return way.stage === 0 ? this.floor.exit : null;
    if (way.goal) return way.goal;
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
