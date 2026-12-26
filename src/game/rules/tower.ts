// Die Regeln des Turms: statt Wellen ohne Ende hat jede Etage eine Besatzung. Posten stehen von Anfang an da; schlägt
// einer Alarm, rückt durch die Treppenhäuser Verstärkung nach. Ist die letzte Welle der Etage überstanden, ist der
// Aufzug frei, und in der Kabine gibt es eine Verstärkung zur Wahl. Kein Altar, keine Seelenschale, kein Fürst, keine
// Vorzeichen; Herzen kommen vom Depot.
//
// Der Weg durch die Etage – Posten, Alarm, Schlösser, Stromausfall, Lichtschalter, Aufzug – steht in mechanics/tower.ts
// (hier: way), die Etagen selbst in game/tower/, die Bande in ai/gang.ts.
//
// Das Arsenal der Gruft gibt es hier nicht (crypt): man trägt eine Pistole (weapons/pistol.ts), dazu die Flinte (weapons/shotgun.ts)
// und die Maschinenpistole (weapons/smg.ts), Pistole und Maschinenpistole später in jeder Hand; welche in der Hand liegt, weiß der Gürtel (weapons/belt.ts), im Bild sind sie in hud/belt.ts.
// Ihre Munition ist knapp; Gegner lassen welche fallen, der Rest kommt vom Depot und aus verschlossenen Räumen
// (weapons/ammo.ts). Eine neue Waffe kommt unten im Konstruktor dazu, als letzte in guns: ihr Platz dort ist ihre Ziffer.
import type { Sorte } from '../../art/waffen/munition';
import type { FloorDef, FloorWave } from '../arena-def';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import { BLOOD, PLAYER_R, S_DYING, WHITE } from '../common';
import type { EType } from '../data/enemies';
import { PERK_IDS, type PerkId } from '../data/perks';
import { Bangs, type InWay } from '../mechanics/knall';
import { Tower } from '../mechanics/tower';
import { floorName } from '../tower';
import { Ammo } from '../weapons/ammo';
import { Belt, type Weapon } from '../weapons/belt';
import { Casings } from '../weapons/casings';
import { Pistol, PISTOL } from '../weapons/pistol';
import { Shotgun } from '../weapons/shotgun';
import { Smg } from '../weapons/smg';
import { Rules, type Spot } from './rules';

/** Sind nur noch ahnungslose Posten übrig, machen sie sich nach so vielen Sekunden selbst auf die Suche */
const POSTS_SEEK = 9;
/** So nah am Aufzug (Schritte) holt niemand mehr Nachschub, wenn die Etage gesichert ist */
const AT_LIFT = 3;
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
  readonly pistol: Pistol;
  readonly shotgun: Shotgun;
  readonly smg: Smg;
  /** alle, der Reihe nach */
  private readonly guns: readonly Weapon[];
  readonly belt: Belt;
  readonly ammo: Ammo;
  readonly cases: Casings;
  /** Gasflaschen und Stromkästen */
  readonly bangs: Bangs;
  /** So sehr nehmen sie ihn in dieser Welle ernst */
  private force = FORCE[0];
  /** so lange (s) ist außer ahnungslosen Posten niemand mehr übrig */
  private quietT = 0;

  constructor(
    g: Game,
    readonly floor: FloorDef,
  ) {
    super(g);
    this.way = new Tower(g, floor, (x, z) => this.ammo.gift(x, z));
    this.ammo = new Ammo(g, {
      sorts: () => this.guns.filter((w) => w.owned).map((w) => w.sort),
      loaded: (s) => this.gun(s).ammo,
      pair: (s) => this.gun(s).twin,
      wants: (s) => this.wants(s),
      arm: (s) => this.arm(s),
    });
    this.cases = new Casings(g);
    this.bangs = new Bangs(g);
    this.pistol = new Pistol(g, this.ammo, this.cases);
    this.shotgun = new Shotgun(g, this.ammo, this.cases);
    this.smg = new Smg(g, this.ammo, this.cases);
    this.guns = [this.pistol, this.shotgun, this.smg];
    this.belt = new Belt(g, this.guns);
  }

  /** Die Waffe zu dieser Munition */
  private gun(s: Sorte): Weapon {
    return this.guns.find((w) => w.sort === s)!;
  }

  /** Kann er noch eine solche tragen? Die zweite Maschinenpistole gibt es erst, wenn er zwei Pistolen hat: immer eins nach dem anderen */
  private wants(s: Sorte): boolean {
    const w = this.gun(s);
    if (!w.owned) return true;
    return !w.twin && (w === this.pistol || (w === this.smg && this.pistol.twin));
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
    this.pistol.inherit(from.pistol);
    this.shotgun.inherit(from.shotgun);
    this.smg.inherit(from.smg);
    this.belt.inherit(from.belt);
    this.ammo.inherit(from.ammo);
    if (!at) return;
    const out = from.floor.exit;
    const x = prev.x - out.x + at.x,
      z = prev.z - out.z + at.z;
    if (from.way.inExit(prev.x, prev.z) && !g.arena.collides(x, z, PLAYER_R)) g.place(x, z, prev.yaw);
  }

  override update(dt: number): void {
    this.belt.hand.settle(dt);
    this.cases.update(dt);
    this.ammo.update(dt, this.way.stage === 0);
    this.way.update(dt);
    if (this.bangs.any) this.bangs.update(dt);
  }

  override inWay(dx: number, dz: number, maxT: number): InWay | null {
    return this.bangs.any ? this.bangs.inWay(dx, dz, maxT) : null;
  }

  override shaken(x: number, z: number, R: number): void {
    this.bangs.shaken(x, z, R);
  }

  // ---------------------------------------------------------------- Waffen

  override get crypt(): boolean {
    return false;
  }

  override get perks(): readonly PerkId[] {
    return TOWER_PERKS;
  }

  /** Er hat eine Waffe aufgehoben: sie kommt gleich in die Hand, eine zweite zur ersten */
  arm(s: Sorte): void {
    const w = this.gun(s);
    w.give();
    this.belt.take(w);
  }

  /** Die zweite Taste lädt nach */
  override wield(dt: number, fire: boolean, alt: boolean, swap: boolean, slot = 0): void {
    const g = this.g;
    if (!g.director.idle) g.frost = Math.max(0, g.frost - dt);
    this.belt.update(dt, fire, alt, swap, slot);
  }

  override get altReady(): boolean {
    return this.belt.hand.canReload;
  }

  override get canSwap(): boolean {
    return this.belt.others.length > 0;
  }

  override get care(): 'reload' | number {
    return this.belt.care;
  }

  override better(e: Enemy, d: number): number {
    return this.belt.better(d, e.def.hp >= 10);
  }

  /** Unentdeckt schleicht sie, nach dem Alarm treibt sie – umso mehr, je mehr hinter einem her sind */
  override get drive(): number {
    if (!this.way.alarm) return 0;
    return Math.min(4, 2 + this.g.enemies.reduce((n, e) => n + (e.post || e.state === S_DYING ? 0 : 1), 0) * 0.25);
  }

  /** Herzen und Kraftgaben wie überall – dazu Munition */
  override reward(e: Enemy): void {
    super.reward(e);
    this.ammo.falls(e);
  }

  /** Eine Waffe holt man sich; wer knapp an Munition ist, macht einen Umweg dafür; wer noch hat, nimmt mit, was am Weg liegt */
  override get need(): Spot | null {
    const { way, g } = this;
    // vor dem offenen Aufzug kehrt niemand mehr um: sonst pendelt er ewig zwischen der Tür und einem Magazin in der Nähe
    if (way.secured && Math.hypot(this.floor.exit.x - g.x, this.floor.exit.z - g.z) < AT_LIFT) return null;
    const n = this.ammo.best;
    return this.ammo.weapon ?? this.ammo.nearest(n <= 12 ? 1e9 : n <= 40 ? 7 : 3);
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
    this.force = FORCE[this.guns.filter((w) => w.twin).length];
    const { cost: k, rate, room, max } = this.force;
    const more = max ? { ...plan, cost: plan.cost * k, rate: plan.rate * rate, room: Math.min(1, plan.room * room) } : plan;
    D.begin(more, false);
    const def = g.arena.def;
    g.banner = n === 0 ? floorName(f.no) + ': ' + def.name : 'WELLE ' + (n + 1) + ' VON ' + f.waves.length;
    g.bannerCol = WHITE;
    g.bannerSub = (n === 0 ? def.tip : w.tip) ?? '';
    g.bannerSubCol = def.tipCol ?? WHITE;
    g.bannerT = n === 0 ? 4.5 : 3.4;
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
    g.popup = 'SIE SUCHEN DICH!';
    g.popupCol = BLOOD;
    g.popupT = 2;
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
    this.ammo.supply();
    return this.way.waveDone();
  }

  /** Die Pause steht, solange der Weg zur nächsten Welle noch verriegelt ist (Schlüsselkarte, Strom, Lichtschalter) – oder der Zug bremst. */
  rest(): boolean {
    return !this.way.secured && !this.way.goal && this.way.train.phase !== 'brake';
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

  override get torch(): boolean {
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

  override get run(): number {
    return this.way.train.way;
  }

  override moved(inside: (x: number, z: number) => boolean, to: Spot): void {
    this.ammo.moved(inside, to);
  }

  override get outage(): number {
    return this.way.outage;
  }

  override lights(L: LightSet, time: number): void {
    this.way.lights(L, time);
    this.ammo.lights(L);
    this.bangs.lights(L);
  }

  override draw(r: Renderer, time: number, rx: number, rz: number, cam: Camera): void {
    this.cases.draw(r, rx, rz);
    this.ammo.draw(r, rx, rz);
    this.way.draw(r, time, rx, rz);
    this.way.train.draw(r, cam, time, rx, rz);
    this.way.rescue.draw(r, cam, time, rx, rz);
    this.bangs.draw(r, time, rx, rz);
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
