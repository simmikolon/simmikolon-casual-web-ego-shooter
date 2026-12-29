// Die Regeln eines Spiels: was die Arenen (arena.ts) und der Turm (tower.ts) verschieden machen – Ablauf, Beute, Waffen,
// Ort der Gaben. Alles Übrige (Bewegung, Schaden, Waffen, KI, Licht, Bild) ist der gemeinsame Kern: er weiß nicht,
// welches Spiel gerade läuft, sondern fragt hier (Game.rules). Wie das Spiel aussieht – Titel, Anzeige, Radar –,
// steht genauso getrennt in hud/arena.ts und hud/tower.ts.
//
// Zwei Grundsätze halten das sauber:
//   - Der Kern fragt nie „bin ich im Turm?“, sondern nach dem, was er wissen will (held, entry, falls …). Braucht er
//     etwas Neues, kommt hier eine Frage dazu, und jedes Spiel antwortet in seiner Datei.
//   - Was hier schon beantwortet ist, gilt für jedes Spiel, bis eines es anders macht. Was nur eines kennt
//     (Seelenschale, Pakt, Rufserie – Alarm, Schlösser, Aufzug), steht nur in dessen Datei.
//
// Welche Regeln gelten, bestimmt die Karte (rulesFor in index.ts).
import type { TitleView } from '../arena-def';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import { damp } from '../../core/util';
import { type CoreKind, CORES, CRYPT_STAGES, HEAT_LORD, type Stage } from '../data/arms';
import type { EType } from '../data/enemies';
import { PERK_IDS, type PerkId, PERKS } from '../data/perks';
import * as W from '../data/waves';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Hint } from '../notes';
import type { Arsenal } from '../weapons/arsenal';
import type { Relic } from '../weapons/relic';
import { Loot } from './loot';

export interface Spot {
  x: number;
  z: number;
}

export abstract class Rules {
  /** Was Gegner fallen lassen */
  readonly loot: Loot;
  /**
   * Was der Spieler trägt: im Turm die gezeichneten Waffen (weapons/arsenal.ts), in den ersten Arenen das Relikt
   * (weapons/relic.ts). Ist beides null, das alte Arsenal der Gruft: MG, Uzis und Sonderwaffen (Game.arsenal).
   */
  readonly arsenal: Arsenal | null = null;
  readonly relic: Relic | null = null;
  /** > 0: gleich liegt eine Sonderwaffe bereit */
  protected armIn = 0;

  constructor(protected readonly g: Game) {
    this.loot = new Loot(g);
  }

  // ---------------------------------------------------------------- Ablauf
  // (Eine Welle führt die Regie, ai/director.ts: Schübe, Druck, Gedränge. Was in ihr kommt und was zwischen zwei
  // Wellen geschieht, steht hier.)

  /**
   * Ein Mensch beginnt die Partie (Bot, Zoo und Zeitraffer nicht: für sie geht es sofort los). `time`: so lange (s) darf er
   * erst ankommen; `hints`: was dabei nacheinander eingeblendet wird. Im Turm geschieht nichts – dort ahnen die Posten noch
   * nichts, man hat also ohnehin Zeit.
   */
  prelude(_time: number, _hints: readonly Hint[]): void {}

  /** Einmal, wenn die Partie gebaut wird – die Arena steht schon, der Spieler auch */
  init(): void {}

  /** Der Spieler kommt aus einer anderen Partie herüber (Game.inherit) – für alles, was nur dieses Spiel mitnimmt */
  arrive(_prev: Game): void {}

  /** Jedes Bild, gleich ob gerade eine Welle läuft */
  update(_dt: number): void {}

  /** Die nächste Welle: Banner, Umfang, Zugaben. Muss director.begin und director.fund rufen. */
  abstract nextWave(): void;

  /** Jedes Bild, solange eine Welle läuft: was neben dem Nachschub an der Reihe ist */
  during(dt: number): void {
    if (this.armIn > 0) {
      this.armIn -= dt;
      if (this.armIn <= 0) this.bring();
    }
  }

  /** Ein Schub ist verbraucht, der nächste (n, ab 1) beginnt: neuer Kern, und mit dem ersten noch eine Sonderwaffe */
  surged(n: number): void {
    const g = this.g;
    if (!this.cores) return;
    if (!g.coreWaiting) {
      const core = g.altarCore();
      g.notes.tick('KERN AM ' + this.place, core.col, 3.2);
    }
    if (n === 1 && g.wave >= W.ARM_MID_FROM) this.layArm();
  }

  /** Die Welle ist geschafft: Lohn und Banner. Liefert, wie lange Pause ist (s). */
  abstract cleared(): number;

  /** Jedes Bild in der Pause. false: die Uhr steht – es geht erst weiter, wenn etwas erledigt ist. */
  abstract rest(dt: number): boolean;

  /** Der Spieler wartet nicht: die nächste Welle kommt gleich – wo man sie rufen kann */
  call(): void {}

  /** Hält der Nachschub gerade still, obwohl die Welle läuft? */
  get held(): boolean {
    return false;
  }

  /** Der Nachschub ist versiegt, aber es stehen noch Posten, die nichts ahnen – mit `alone` ist sonst niemand übrig */
  unaware(_dt: number, _alone: boolean): void {}

  /** Welche Art als Nächstes nachrückt */
  abstract pick(): EType;

  /** Wo sie antritt. Ist gerade keine Stelle recht: null, dann wartet der Nachschub – mit `force` nimmt sie irgendeine. */
  abstract entry(force: boolean): Spot | null;

  /** Tritt ein großes Rudel auf zwei Stellen verteilt an? */
  readonly splitPacks: boolean = false;
  /** So locker steht ein Rudel, wenn es antritt (Schritte um seine Mitte) */
  readonly packSpread: number = 0.3;

  /** So viele Wellen hat das Level (Infinity: das Ende hängt nicht an ihrer Zahl) */
  get waves(): number {
    return Infinity;
  }

  /** Ist die letzte davon an der Reihe? Was erst danach nützt – ein Segen –, wäre jetzt umsonst. */
  get last(): boolean {
    return this.g.wave >= this.waves;
  }

  /** Bezwungen: es kommt nichts mehr, und nichts tut dem Spieler noch weh – er muss nur noch hinaus */
  get won(): boolean {
    return false;
  }

  /** So lange dauert die Partie schon (s): was im Bild steht und als Zeit zählt */
  get clock(): number {
    return this.g.time;
  }

  /** Ist hier alles getan? Dann lädt die Hauptschleife, was danach kommt. */
  get done(): boolean {
    return false;
  }

  // ---------------------------------------------------------------- Ort der Gaben

  /** Dort erscheinen Kerne, dort kommen die Herzen her ... */
  get altar(): Spot {
    return this.g.arena.def.altar;
  }

  /** ... und so heißt dieser Ort im Bild */
  abstract get place(): string;

  // ---------------------------------------------------------------- Beute und Punkte

  /** Ein Gegner ist gefallen, gleich durch wen – ehe es Punkte und Beute gibt */
  fell(_e: Enemy): void {}

  /** Der Spieler hat ihn erlegt: was es dafür gibt */
  reward(e: Enemy): void {
    this.loot.falls(e);
  }

  /** So viel mehr sind alle Punkte gerade wert (Anteil) */
  get bonus(): number {
    return 0;
  }

  // ---------------------------------------------------------------- Waffen

  /** Gibt es den Rausch – und mit ihm Overdrive und Entladung? Ohne ihn lädt die zweite Taste nach. */
  get rage(): boolean {
    return true;
  }

  /** Seine Stufen (data/arms.ts) */
  get stages(): readonly Stage[] {
    return CRYPT_STAGES;
  }

  /** So lange (s) hält sich eine Stufe noch, wenn es für sie schon zu kalt ist – danach fällt sie, immer nur um eine (0: gleich, so weit es geht) */
  get clings(): number {
    return 0;
  }

  /** Unter diesen Wert kühlt er nicht von selbst ab – er steigt mit den Wellen leicht an */
  get coldest(): number {
    return Math.min(0.3, Math.max(0, this.g.wave - 1) * 0.03);
  }

  /** Heißer als so wird er nicht (0..1): Was darüber liegt, ist noch nicht frei */
  get hottest(): number {
    return 1;
  }

  /** So viel heizt ein Punkt Schaden an einem Fürsten, der so viel Leben hat */
  lordHeat(_life: number): number {
    return HEAT_LORD;
  }

  /** Kühlt er gerade nur so langsam ab wie gleich nach einem Kill? */
  get steady(): boolean {
    return false;
  }

  /** Ist nichts in Sicht oder gerade Pause, hält sich der Rausch. Nach so vielen Sekunden ohne Kill erkaltet er trotzdem (Infinity: nie) */
  get wanes(): number {
    return Infinity;
  }

  /** Der Fürst (ai/lord.ts): Leben des ersten, so viel mehr hat jeder weitere (mal bossHp des Schwierigkeitsgrads), und in so vielen Akten kämpft er */
  get lord(): { hp: number; step: number; acts: number } {
    return W.LORD;
  }

  /** Gibt es Kerne? */
  get cores(): boolean {
    return true;
  }

  /** So viel länger hält ein Kern */
  get coreSpan(): number {
    return 1;
  }

  /** Kommt dieser Kern jetzt schon vor? */
  offers(kind: CoreKind): boolean {
    return CORES[kind].from <= Math.max(2, this.g.wave);
  }

  /** Was ein Großer bei sich trägt, bleibt an dieser Stelle liegen: ein Kern */
  trove(x: number, z: number): void {
    this.g.drop('core', x, z, this.g.nextCore());
  }

  /** Wie ein Kern heißt: am Altar, wenn er geladen ist, und was er tut */
  coreWords(kind: CoreKind): { name: string; loaded: string; tip: string } {
    const { name, desc } = CORES[kind];
    return { name, loaded: name + '-KERN', tip: desc };
  }

  /**
   * Fahren Treffer, Schüsse und Explosionen dem Spieler in die Glieder (feel.ts), und leuchtet sein Mündungsfeuer weit
   * (weapons/flare.ts)? Sonst ruckelt nur das Bild ein wenig, und das Licht vor der Mündung reicht für enge, helle Räume.
   */
  get feel(): boolean {
    return true;
  }

  /** So viel vom Leben eines Gnadenstoßes gibt es in diesem Spiel (mercy.ts): je öfter hier Große kommen, desto weniger */
  get mercy(): number {
    return 1;
  }

  /** Welche Segen es zu wählen gibt */
  get perks(): readonly PerkId[] {
    return PERK_IDS;
  }

  /** Welcher davon passt gerade zu dem, was er in Händen hält? Der ist dann bei der Wahl dabei. */
  fitting(_pool: readonly PerkId[]): PerkId | null {
    return null;
  }

  /** Was er tut, in einer Zeile – und was er gerade jetzt bewirken würde ('' = nichts Besonderes) */
  perkWords(id: PerkId): { desc: string; fits: string } {
    return { desc: PERKS[id].desc, fits: '' };
  }

  /** Lohnt gerade ein Druck auf die zweite Taste (Entladung)? Danach leuchtet ihr Knopf auf dem Touchscreen. */
  get altReady(): boolean {
    return this.g.discharge.ready;
  }

  /** 0..5: wie sehr die Musik treibt, solange gekämpft wird – unter dem Blutmond bleibt sie oben, auch wenn der Rausch gerade abgekühlt ist */
  get drive(): number {
    const g = this.g;
    return Math.max(g.level - 1 + (g.overdrive > 0 ? 1 : 0), g.boss ? 3 : 0);
  }

  /**
   * Jedes Bild: was der Spieler in der Hand hat und womit er es füttert. Hier das alte Arsenal der Gruft – MG und Uzis, die
   * mit dem Rausch wachsen, Kerne, Sonderwaffen, Entladung. Wo man die gezeichneten Waffen trägt (arsenal), antwortet das Spiel
   * selbst. `slot`: die Ziffer einer Waffe (0 = keine), `load`: nachladen.
   */
  wield(dt: number, fire: boolean, alt: boolean, swap: boolean, _slot = 0, _load = false): void {
    this.g.arsenal(dt, fire, alt, swap);
  }

  /** Gibt es gerade etwas zu wechseln? */
  get canSwap(): boolean {
    if (this.arsenal) return this.arsenal.belt.others.length > 0;
    const { arms } = this.g;
    return arms.kind !== null && arms.ammo > 0;
  }

  /** So weit trägt die Waffe in der Hand das Auto-Feuer (null: wie weit, weiß Gun.inSights) */
  get reach(): number | null {
    return null;
  }

  /** Hält er eine Waffe für die Nähe in der Hand? (der Autopilot geht dann dicht heran) */
  get close(): boolean {
    return this.g.arms.armed === 'shotgun';
  }

  /** ... was ist an den Waffen zu tun, solange es ruhig ist? */
  get care(): 'reload' | number {
    return this.arsenal?.belt.care ?? 0;
  }

  /** ... und taugt für dieses Ziel in dieser Entfernung eine andere besser? */
  better(e: Enemy, d: number): number {
    return this.arsenal?.belt.better(d, e.def.hp >= 10) ?? 0;
  }

  /** Jetzt liegt sie da */
  protected bring(): void {
    this.g.arms.spawn();
  }

  /** Gleich liegt eine Sonderwaffe bereit – sofern es welche gibt */
  protected layArm(): void {
    if (!this.g.arms.none) this.armIn = W.ARM_DELAY;
  }

  // ---------------------------------------------------------------- Alarm
  // (für alles, was Posten kennt; die Bande selbst: ai/gang.ts)

  /** Ein Posten hat den Spieler bemerkt */
  raise(): void {}

  /** Stellt sich die Bande vor, wenn einer von ihr zum ersten Mal auftritt? */
  get presents(): boolean {
    return false;
  }

  // ---------------------------------------------------------------- Licht und Bild

  /** Ist es gerade überall finster? */
  get gloomy(): boolean {
    return this.g.mutator === 'dark';
  }

  /** 0..1: so weit sind die Lichter erloschen – jedes Bild nachgeführt (Game.dark) */
  darkness(was: number, dt: number): number {
    return damp(was, this.gloomy ? 1 : 0, 1.3, dt);
  }

  /** 0..1: so weit sind Leuchten und Schirme der Kulisse ohne Strom */
  get outage(): number {
    return 0;
  }

  /** Lichter und Bilder, die nur dieses Spiel kennt */
  lights(_L: LightSet, _time: number): void {}
  draw(_r: Renderer, _time: number, _rx: number, _rz: number, _cam: Camera): void {}

  /** Titelbild: um diese Stelle kreist die Kamera (oder sie steht dort, siehe TitleView) */
  get view(): TitleView {
    return this.g.arena.def.altar;
  }

  // ---------------------------------------------------------------- Autopilot

  /** Ist niemand in Sicht: dorthin geht, wer in diesem Spiel weiterkommen will (null: der Kampf kommt zu ihm) */
  get quest(): Spot | null {
    return null;
  }

  /**
   * Was dem Spieler fehlt und herumliegt: das holt er sich, auch wenn noch jemand in Sicht ist. Eine Waffe immer; wer knapp an
   * Munition ist, macht einen Umweg dafür; wer noch hat, nimmt mit, was am Weg liegt.
   */
  get need(): Spot | null {
    if (!this.arsenal) return null;
    const { ammo } = this.arsenal;
    const n = ammo.best;
    return ammo.weapon ?? ammo.nearest(n <= 12 ? 1e9 : n <= 40 ? 7 : 3);
  }
}
