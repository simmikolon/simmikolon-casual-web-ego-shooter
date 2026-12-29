// Die Regeln des Überfalls: eine Konzernzentrale, Abteil für Abteil. Wer eines betritt, wird darin eingeschlossen und muss es
// klären: erst die Posten, dann Welle auf Welle. Ist die letzte überstanden, zieht man am Terminal die Daten, wählt eine
// Verstärkung, und das Schott zum nächsten Abteil geht auf. Im letzten wartet der Reaktor.
//
// Der Weg durch das Haus – Schotten, Wellen, Terminale, Finale – steht in mechanics/raid.ts (hier: way), das Haus selbst in
// game/raid/, was der Überfall mit dem Turm teilt, in crew.ts.
//
// Man trägt die ADLER und sonst nichts; ab dem dritten Abteil kann ein Söldner eine zweite fallen lassen.
import type { FloorWave, RaidDef, TitleView } from '../arena-def';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import { gong } from '../../klang/konzern';
import { LIME, Raid } from '../mechanics/raid';
import type { Weapon } from '../weapons/belt';
import { CrewRules } from './crew';
import type { Spot } from './rules';

/** Ab diesem Abteil (ab 0 gezählt) hat ein Söldner eine zweite ADLER dabei */
const TWIN_FROM = 2;

export class RaidRules extends CrewRules {
  /** der Weg durch das Haus */
  readonly way: Raid;

  constructor(
    g: Game,
    readonly def: RaidDef,
  ) {
    super(g);
    this.way = new Raid(g, def);
  }

  /** Nur die ADLER – irgendwann in jeder Hand */
  protected wants(w: Weapon): boolean {
    return w === this.arsenal.pistol && (!w.owned || (!w.twin && this.way.no >= TWIN_FROM));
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

  override update(dt: number): void {
    this.arsenal.update(dt, !this.way.won);
    this.way.update(dt);
  }

  // ---------------------------------------------------------------- Die Welle

  protected get now(): FloorWave {
    return this.way.now;
  }

  /** Die nächste Welle des Abteils. Mit der ersten stellt es sich vor. */
  nextWave(): void {
    const { way, g } = this;
    const n = way.nextWave();
    const s = way.sector;
    const w = s.waves[n];
    this.muster(w);
    if (n === 0) {
      // (was in den Abteilen davor liegen blieb, ist hinter dem Schott)
      this.arsenal.ammo.leave((x, z) => way.inside(x, z));
      g.pickups = g.pickups.filter((p) => p.homing || way.inside(p.x, p.z));
      g.notes.stage(s.name, 4.2, { over: 'ABTEIL ' + (way.no + 1) + ' VON ' + this.def.sectors.length, sub: s.tip, subCol: LIME });
      return;
    }
    g.notes.stage('WELLE ' + (n + 1) + ' VON ' + s.waves.length, 3.2, { sub: w.tip ?? '', subCol: LIME });
    g.sfx.wave();
    // (davor der Gong: das Haus macht eine Durchsage)
    if (w.tip) g.sfx.play(gong);
  }

  /** Verstärkung kommt erst, wenn die Posten Alarm geschlagen haben */
  entry(force: boolean): Spot | null {
    return this.way.entry(force);
  }

  cleared(): number {
    this.arsenal.ammo.supply();
    return this.way.waveDone();
  }

  /** Zwischen zwei Abteilen steht die Uhr: weiter geht es, wenn man im nächsten steht. */
  rest(): boolean {
    return this.way.ready();
  }

  override get won(): boolean {
    return this.way.won;
  }

  override get done(): boolean {
    return this.way.done;
  }

  // ---------------------------------------------------------------- Orte, Alarm, Licht

  override get altar(): Spot {
    return this.way.sector.depot;
  }

  override get view(): TitleView {
    return this.way.sector.view;
  }

  override fell(): void {
    this.way.raise();
  }

  override raise(): void {
    this.way.raise();
  }

  /** Sie haben den Strom gekappt */
  override get gloomy(): boolean {
    return this.way.dark;
  }

  /** (er fällt schlagartig aus – und kommt ebenso wieder) */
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

  /** Zum nächsten Gegner im Haus – ist niemand da, zum Terminal oder ins nächste Abteil */
  override get quest(): Spot | null {
    const { way } = this;
    if (way.step === 'weg' && !way.alarm) return way.goal;
    return this.prey ?? way.goal;
  }
}
