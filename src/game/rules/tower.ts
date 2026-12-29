// Die Regeln des Turms: statt Wellen ohne Ende hat jede Etage eine Besatzung. Posten stehen von Anfang an da; schlägt
// einer Alarm, rückt durch die Treppenhäuser Verstärkung nach. Ist die letzte Welle der Etage überstanden, ist der
// Aufzug frei, und in der Kabine gibt es eine Verstärkung zur Wahl. Herzen kommen vom Depot.
//
// Der Weg durch die Etage – Posten, Alarm, Schlösser, Stromausfall, Lichtschalter, Aufzug – steht in mechanics/tower.ts
// (hier: way), die Etagen selbst in game/tower/, die Bande in ai/gang.ts. Was der Turm mit dem Überfall teilt, in crew.ts.
//
// Man trägt eine Pistole, dazu Flinte und Maschinenpistole, Pistole und Maschinenpistole später in jeder Hand
// (weapons/arsenal.ts). Ihre Munition ist knapp; Gegner lassen welche fallen, der Rest kommt vom Depot und aus verschlossenen
// Räumen (weapons/ammo.ts).
import type { FloorDef, FloorWave } from '../arena-def';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import { PLAYER_R, WHITE } from '../common';
import { Tower } from '../mechanics/tower';
import { floorName } from '../tower';
import type { Weapon } from '../weapons/belt';
import { CrewRules } from './crew';
import type { Spot } from './rules';

export class TowerRules extends CrewRules {
  /** der Weg durch die Etage */
  readonly way: Tower;

  constructor(
    g: Game,
    readonly floor: FloorDef,
  ) {
    super(g);
    this.way = new Tower(g, floor, (x, z) => this.arsenal.ammo.gift(x, z));
  }

  /** Die zweite Maschinenpistole gibt es erst, wenn er zwei Pistolen hat: immer eins nach dem anderen */
  protected wants(w: Weapon): boolean {
    const { pistol, smg } = this.arsenal;
    if (!w.owned) return true;
    return !w.twin && (w === pistol || (w === smg && pistol.twin));
  }

  protected get alarm(): boolean {
    return this.way.alarm;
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

  // ---------------------------------------------------------------- Die Welle

  protected get now(): FloorWave {
    return this.floor.waves[Math.max(0, this.way.wave)];
  }

  /** Die nächste Welle der Etage */
  nextWave(): void {
    const g = this.g;
    const f = this.floor;
    const n = this.way.nextWave();
    const w = f.waves[n];
    this.muster(w);
    const def = g.arena.def;
    const sub = (n === 0 ? def.tip : w.tip) ?? '',
      subCol = def.tipCol ?? WHITE;
    if (n === 0) g.notes.stage(def.name, 4.5, { over: floorName(f.no), sub, subCol });
    else g.notes.stage('WELLE ' + (n + 1) + ' VON ' + f.waves.length, 3.4, { sub, subCol });
    if (n > 0) g.sfx.wave();
  }

  entry(force: boolean): Spot | null {
    return this.way.entry(force);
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
    super.lights(L, time);
  }

  override draw(r: Renderer, time: number, rx: number, rz: number, cam: Camera): void {
    this.arsenal.draw(r, rx, rz, cam);
    this.way.draw(r, time, rx, rz);
  }

  /** In den Aufzug, wenn die Etage gesichert ist; sonst dorthin, wo das Schloss aufgeht; sonst zum nächsten Gegner. */
  override get quest(): Spot | null {
    const { way } = this;
    if (way.secured) return way.stage === 0 ? this.floor.exit : null;
    return way.goal ?? this.prey;
  }
}
