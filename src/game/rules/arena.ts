// Die Regeln der Arenen: acht oder zwölf Wellen, jede vierte mit einem Fürsten, jede dritte unter einem Vorzeichen; Rotten,
// Langfinger, Sonderwaffen als Zugaben. Zwischen zwei Wellen ist Pause – oder der Spieler ruft die nächste am Altar
// (Rufserie, Pakt). Kills füllen die Seelenschale. Die Brut kommt aus den Brutpforten (ai/rifts.ts). Mit der letzten Welle
// ist die Arena bezwungen, und am Altar öffnet sich das Tor (mechanics/portal.ts).
//
// Was man trägt, hängt noch an der Arena (def.relic): das Relikt, eine Waffe, die mit dem Spieler wächst (weapons/relic.ts) – oder
// das alte Arsenal, MG, Uzis und Sonderwaffen (Game.arsenal). Der Plan dazu steht in docs/waffensystem.md.
//
// Wie viel, wie schnell und wie lange steht in data/waves.ts; durch die Welle selbst führt die Regie (ai/director.ts).
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { BLOOD, WHITE } from '../common';
import { type CoreKind, CORES, HEAT_LORD_RELIC, RELIC_STAGES, type Stage } from '../data/arms';
import { ENEMIES, GOLD, SOUL_OF, type EType } from '../data/enemies';
import { WAGE_POINTS, WAGE_SOULS, type WageId } from '../data/pacts';
import { MUT_IDS, MUTATORS, type MutId, type PerkId, RELIC_PERKS } from '../data/perks';
import * as W from '../data/waves';
import { BAT_FROM } from '../ai/bat';
import { Pact } from '../ai/pact';
import { THIEF_FROM } from '../ai/thief';
import { Portal } from '../mechanics/portal';
import { CLINGS, Relic, RELIC_CORES, type RelicCore, TIP } from '../weapons/relic';
import type { Hint } from '../notes';
import { Rules, type Spot } from './rules';
import { Souls } from './souls';

/** So lange (s) nach dem letzten Kill hält sich die Hitze des Relikts noch, wenn niemand in Sicht ist. (Seine Stufe hält sich länger: CLINGS) */
const WANES = 1;

export class ArenaRules extends Rules {
  override readonly relic: Relic | null;
  /** Seelenschale: Kills füllen sie, voll bringt sie einen Segen */
  readonly souls = new Souls(this.g);
  /** Das Tor hinaus: es öffnet sich, wenn die Arena bezwungen ist */
  readonly portal = new Portal(this.g);
  /** Bezwungen nach so vielen Sekunden (-1: noch nicht) */
  private wonAt = -1;

  /** So lange dauert die Pause schon */
  private restAge = 0;
  /** So lange steht der Spieler schon am Altar, um die nächste Welle zu rufen (s, bis CALL_HOLD) */
  callT = 0;
  /** gerufene Wellen (für die Auswertung) */
  calls = 0;
  /** Rufserie: so viele Wellen in Folge hat der Spieler gerufen – und: auch die, die gleich kommt? */
  streak = 0;
  private called = false;

  private lastMut: MutId | null = null;
  /** alle Vorzeichen der Partie, in der Reihenfolge ihres Auftretens (für die Auswertung) */
  mutLog: MutId[] = [];

  constructor(g: Game, relic: boolean) {
    super(g);
    this.relic = relic ? new Relic(g) : null;
  }

  override init(): void {
    // (wer das Relikt trägt, braucht keine Sonderwaffen)
    if (this.relic) this.g.arms.none = true;
  }

  get place(): string {
    return 'ALTAR';
  }

  // ---------------------------------------------------------------- Die Welle

  /** Ankunft: es ist noch still. Im Bild stehen der Name der Arena und was an ihr anders ist. */
  override prelude(time: number, hints: readonly Hint[]): void {
    const g = this.g;
    const { def } = g.arena;
    g.director.lead = g.director.restT = time;
    g.notes.stage(def.name, time, { sub: def.tip ?? 'ÜBERLEBE ALLE ' + this.waves + ' WELLEN', subCol: def.tipCol ?? WHITE });
    g.notes.hint(...hints);
  }

  /** Die nächste Welle beginnt: Kontingent, Banner, Vorzeichen; dazu stellt sie Sonderwaffe, Langfinger und Rotten. */
  nextWave(): void {
    const g = this.g;
    const D = g.director;
    g.wave++;
    if (!this.called) {
      if (this.streak > 1) g.notes.tick('RUFSERIE VORBEI', [0.78, 0.72, 0.95]);
      this.streak = 0;
    }
    this.called = false;
    this.callT = 0;
    g.pact.begin();
    const plan = W.wavePlan(g.wave, g.diff.ramp);
    const lord = W.lordWave(g.wave);
    D.begin(plan, lord);
    const def = g.arena.def;
    // was an dieser Arena anders ist, steht gleich unter der ersten Welle (nach einer Ankunft stand es schon da)
    if (g.wave === 1 && def.tip && !D.lead) g.notes.stage('WELLE 1', 4.5, { sub: def.tip, subCol: def.tipCol ?? WHITE });
    else g.notes.stage(this.last ? 'LETZTE WELLE' : 'WELLE ' + g.wave, lord ? 2.8 : 2.2, { over: this.last ? 'WELLE ' + g.wave : '', sub: lord ? 'AN IHREM ENDE WARTET ' + g.lord.name : '', subCol: BLOOD });
    if (g.wave > 1 || D.lead) g.sfx.wave();
    this.armIn = 0;
    if (g.wave >= W.ARM_FROM) this.layArm();
    // jede dritte Welle steht unter einem Vorzeichen
    const mut = this.always ?? (g.wave % W.MUT_EVERY === 0 ? this.pickMutator() : null);
    this.setMutator(mut);
    const cost = plan.cost * g.diff.flow * ((mut && W.MUT_FLOW[mut]) || 1) * (g.pact.load.flow ?? 1);
    D.fund(cost, cost, W.EAGER.grow, W.ESCORT.cost);
    if (g.wave >= 7 && g.wave % 3 === 1) {
      D.spawnPack('brute', 1, this.entry(true)!);
      D.spend(ENEMIES.brute.cost);
    }
    this.pactBrutes();
    // ab und zu schleicht ein Langfinger herein (zum Goldrausch immer)
    g.thief.due = 0;
    if ((g.wave >= g.thief.wave || mut === 'gold') && g.wave >= THIEF_FROM) {
      g.thief.due = rand(...W.THIEF_DUE);
      g.thief.wave = g.wave + Math.round(rand(...W.THIEF_EVERY));
    }
    // Rotten: ein fester Trupp zieht gemeinsam ein – nur nicht, wenn das Vorzeichen ohnehin bestimmt, was kommt
    g.squads.due = g.squads.left = 0;
    if (mut !== 'swarm' && mut !== 'powder' && !D.only) g.squads.left = W.SQUADS_AT.filter((w) => g.wave >= w).length;
    if (g.squads.left > 0) g.squads.due = rand(...W.SQUAD_PAUSE.first);
  }

  /** Sonderwaffe, Rotten, Langfinger – und die Brutpforten wandern. */
  override during(dt: number): void {
    super.during(dt);
    const g = this.g;
    const D = g.director;
    const lord = g.boss !== null || D.bossIn > 0;
    if (g.squads.due > 0) {
      g.squads.due -= dt;
      // im Tal und solange ein Fürst wütet, wartet die Rotte vor der Tür; ist kein Platz, stockt so lange der übrige Nachschub
      if (g.squads.due <= 0) {
        if (lord || D.gapT > 0 || D.free < W.SQUAD_ROOM || !g.squads.send()) g.squads.due = 0.25;
        else g.squads.due = --g.squads.left > 0 ? rand(...W.SQUAD_PAUSE.next) : 0;
      }
      // ist das Kontingent verbraucht, kommt keine mehr
      if (D.left <= 0) g.squads.due = g.squads.left = 0;
    }
    if (g.thief.due > 0) {
      g.thief.due -= dt;
      if (g.thief.due <= 0 && !lord && !D.banned.has('thief')) g.thief.appear();
    }
    g.rifts.update(dt);
  }

  override surged(n: number): void {
    const { list } = this.g.rifts;
    this.pactBrutes();
    // aus neuer Richtung: eine der Pforten zieht um
    if (list.length) list[n % list.length].life = 0;
    if (!this.relic) super.surged(n);
    // die ersten beiden Kerne kommen schon mitten in der ersten Welle: bis dahin kennt man das nackte Relikt
    else if (this.g.wave === 1 && n === 1) this.g.notes.tick('ZWEI KERNE AM ALTAR', this.relic.present(), 3.2);
  }

  /** Der Pakt der Kolosse: sie kommen zu jedem Schub obendrauf (nicht aus dem Kontingent), so viele hineinpassen. */
  private pactBrutes(): void {
    const D = this.g.director;
    const n = D.fit('brute', this.g.pact.load.brutes ?? 0);
    for (let i = 0; i < n; i++) D.spawnPack('brute', 1, this.entry(true)!);
  }

  // (die Brut soll nicht als Klumpen aus einem Punkt quellen)
  override readonly splitPacks = true;
  override readonly packSpread = 1.2;

  entry(force: boolean): Spot | null {
    return this.g.rifts.entry(force);
  }

  pick(): EType {
    const g = this.g;
    // (in härteren Arenen kommen die gefährlichen Arten früher)
    const w = g.wave + g.diff.early;
    if (g.mutator === 'swarm') return 'skull';
    if (g.mutator === 'powder') return Math.random() < 0.7 ? 'bloater' : 'grunt';
    // von den Besonderen sind nie zu viele zugleich unterwegs
    const count: Partial<Record<EType, number>> = {};
    for (const e of g.enemies) count[e.type] = (count[e.type] ?? 0) + 1;
    const has = (t: EType): number => count[t] ?? 0;
    const opts: [EType, number][] = [['grunt', 5]];
    if (w >= 2) opts.push(['skull', 2]);
    if (w >= 3 && has('spitter') < 2 + w / 3) opts.push(['spitter', 1.5 + w * 0.1]);
    if (w >= 3 && has('leaper') < Math.min(6, 2 + w / 4)) opts.push(['leaper', 1.2 + w * 0.05]);
    if (w >= 4) opts.push(['bloater', 1.4]);
    if (w >= 4 && has('marauder') < Math.min(4, 1 + w / 5)) opts.push(['marauder', 0.9]);
    if (w >= 5 && has('wraith') < Math.min(5, 1 + w / 4)) opts.push(['wraith', 0.9 + w * 0.04]);
    if (w >= 6 && has('brute') < 1 + w / 6) opts.push(['brute', 0.3 + w * 0.03]);
    if (w >= 6 && has('toad') < Math.min(3, 1 + w / 7)) opts.push(['toad', 0.8 + w * 0.03]);
    // das Gerippe: erst eines, damit man das Spannen heraushört, später bis zu vier
    if (w >= 6 && has('rattler') < (w >= 14 ? 4 : w >= 11 ? 3 : w >= 8 ? 2 : 1)) opts.push(['rattler', 1 + w * 0.03]);
    if (w >= 7 && has('ringer') < (w >= 12 ? 2 : 1)) opts.push(['ringer', 0.5]);
    // das Grauen: erst die Wiedergänger, dann nach und nach, was schlimmer ist
    if (w >= 5 && has('revenant') < Math.min(5, 1 + w / 4)) opts.push(['revenant', 1.1 + w * 0.03]);
    if (w >= 7 && has('alb') < Math.min(4, 2 + Math.floor((w - 6) / 6))) opts.push(['alb', 0.8 + w * 0.03]);
    if (w >= 8 && has('basilisk') < (w >= 14 ? 2 : 1)) opts.push(['basilisk', 0.6 + w * 0.02]);
    if (w >= 9 && has('banshee') < (w >= 15 ? 2 : 1)) opts.push(['banshee', 0.55]);
    if (w >= 10 && has('flayer') < (w >= 18 ? 2 : 1)) opts.push(['flayer', 0.3 + w * 0.015]);
    // das Rippenmaul: erst eines für sich, damit man es kennenlernt, später bis zu drei
    if (w >= 5 && has('maw') < (w >= 16 ? 3 : w >= 9 ? 2 : 1)) opts.push(['maw', 2.6 + w * 0.04]);
    // die Wichte: Kanonenfutter im Rudel – und die Feuerteufel, die aus der zweiten Reihe werfen
    if (w >= 2 && has('imp') < 12) opts.push(['imp', 1.7]);
    if (w >= 4 && has('pyro') < Math.min(5, 1 + w / 3)) opts.push(['pyro', 1 + w * 0.05]);
    // der Schwarm: Blutschwingen – ein neuer erst, wenn vom letzten kaum noch welche kreisen
    if (w >= BAT_FROM && has('bat') < Math.min(8, 2 + w / 3)) opts.push(['bat', 0.9 + w * 0.03]);
    // manche Arenen mischen anders, z. B. mehr Flieger, wo Läufer Umwege machen müssen
    const mix = g.arena.def.mix;
    if (mix) for (const o of opts) o[1] *= mix[o[0]] ?? 1;
    const { banned } = g.director;
    if (banned.size) for (const o of opts) if (banned.has(o[0])) o[1] = 0;
    let sum = 0;
    for (const o of opts) sum += o[1];
    let r = Math.random() * sum;
    for (const o of opts) {
      r -= o[1];
      if (r <= 0) return o[0];
    }
    return 'grunt';
  }

  // ---------------------------------------------------------------- Vorzeichen

  /** Zum Testen (?mut=dark): jede Welle steht unter diesem Vorzeichen */
  always: MutId | null = null;

  /** Ein Vorzeichen, das zu dieser Welle passt – nie dasselbe zweimal hintereinander. */
  private pickMutator(): MutId {
    const g = this.g;
    // (Kerne regnen nicht, wo man den einen, den man trägt, am Altar wählt)
    const pool = MUT_IDS.filter((id) => MUTATORS[id].from <= g.wave && id !== this.lastMut && !(this.relic && id === 'cores'));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /** Stellt die Welle unter ein Vorzeichen (oder hebt es auf). Öffentlich nur zum Testen. */
  setMutator(id: MutId | null): void {
    const g = this.g;
    g.mutator = id;
    if (!id) return;
    this.lastMut = id;
    this.mutLog.push(id);
    const m = MUTATORS[id];
    // (die Nummer der Welle steht in der Zeile darüber)
    g.notes.stage(m.name, 3.8, { look: 'glow', col: m.col, over: g.wave > 0 ? (this.last ? 'LETZTE WELLE' : 'WELLE ' + g.wave) : '', sub: m.desc, subCol: m.col, instead: true });
    g.sfx.mutator();
    if (id === 'brittle') {
      // auch wer schon da ist, wird morsch
      for (const e of g.enemies) if (e.type !== 'lord') e.hp = Math.min(e.hp, e.type === 'brute' || e.type === 'flayer' || e.type === 'maw' ? Math.ceil(e.def.hp / 5) : e.type === 'thief' ? 3 : 1);
    }
  }

  // ---------------------------------------------------------------- Lohn und Pause

  /** Geschafft: das Unwetter hat sich gelegt, die Belohnung kommt, die Pause beginnt. */
  cleared(): number {
    const g = this.g;
    this.restAge = this.callT = 0;
    this.armIn = 0;
    g.squads.due = g.squads.left = g.thief.due = 0;
    // (Goldrausch, Finsternis und die übrigen enden mit ihrer Welle)
    this.setMutator(null);
    g.rifts.list.length = 0;
    if (this.last) {
      this.win();
      return 0;
    }
    g.sfx.waveDone();
    g.waveReward(g.wave % W.POWER_EVERY === 0);
    // (was am Altar wartet, färbt die Zeile)
    let sub = 'ZWEI KERNE AM ALTAR - WÄHLE EINEN',
      subCol: RGB;
    if (this.relic) {
      this.relic.supply();
      subCol = this.relic.present();
    } else {
      const core = g.altarCore();
      sub = 'KERN AM ALTAR: ' + core.name;
      subCol = core.col;
    }
    g.notes.stage('GESCHAFFT!', 3.2, { look: 'glow', col: GOLD, sub, subCol });
    const deal = g.pact.settle();
    if (deal) {
      this.pay(deal.wage);
      g.notes.sub('PAKT ERFÜLLT - DEIN LOHN: ' + Pact.wage(deal), GOLD);
    }
    return W.lordWave(g.wave) ? W.REST_TIME_LORD : W.REST_TIME;
  }

  /**
   * Die letzte Welle ist geschafft: die Arena ist bezwungen, auch wenn der Spieler nicht mehr durch das Tor geht. Die Uhr
   * steht, und statt Segen und Kernen, die niemand mehr braucht, gibt es Punkte. Öffentlich nur zum Testen.
   */
  win(): void {
    const g = this.g;
    if (this.won) return;
    this.wonAt = g.time;
    const deal = g.pact.settle();
    const was = g.score;
    if (deal) this.pay(deal.wage);
    g.score += Math.round(g.score * W.WON_SCORE);
    g.notes.award(g.score - was);
    // was noch aussteht oder am Altar wartet, entfällt: dort steht gleich das Tor
    g.owed = g.choiceT = 0;
    g.choice = null;
    g.pickups = g.pickups.filter((p) => !p.orbit);
    g.notes.stage('BEZWUNGEN!', 3, { look: 'glow', col: GOLD, over: g.arena.def.name, sub: 'ALLE ' + this.waves + ' WELLEN ÜBERSTANDEN', subCol: GOLD });
    this.portal.start();
  }

  override get waves(): number {
    return this.g.arena.def.waves ?? W.WAVES;
  }

  override get won(): boolean {
    return this.wonAt >= 0;
  }

  override get clock(): number {
    return this.won ? this.wonAt : this.g.time;
  }

  /** Er ist durch das Tor gegangen */
  override get done(): boolean {
    return this.portal.through;
  }

  override get quest(): Spot | null {
    return this.won ? this.portal.way : this.g.watch.eclipse.total ? this.altar : null;
  }

  // (in der Totenuhr zieht der Kristall umher, und solange der Mond verfinstert ist, sind alle Lichter aus)
  override get altar(): Spot {
    return this.g.watch.eclipse.altar ?? super.altar;
  }

  override get gloomy(): boolean {
    return super.gloomy || this.g.watch.eclipse.total;
  }

  override update(dt: number): void {
    this.relic?.settle(dt);
    this.portal.update(dt);
  }

  override lights(L: LightSet, time: number): void {
    this.relic?.orbs.lights(L);
    this.relic?.bonds.lights(L, CORES.arc.col);
    this.relic?.rams.lights(L);
    this.relic?.serpents.lights(L);
    this.relic?.pyres.lights(L);
    this.portal.lights(L, time);
  }

  override draw(r: Renderer, time: number, rx: number, rz: number, cam: Camera): void {
    this.relic?.lead.cases.draw(r, rx, rz);
    this.relic?.orbs.draw(r, cam, rx, rz);
    this.relic?.bonds.draw(r, cam, rx, rz, time, CORES.arc.col);
    this.relic?.rams.draw(r, cam, rx, rz);
    this.relic?.serpents.draw(r, cam, rx, rz);
    this.relic?.pyres.draw(r, time, rx, rz);
    this.portal.draw(r, cam, time);
  }

  // ---------------------------------------------------------------- Waffen

  /** Mit dem Relikt: die zweite Taste zündet die Entladung, R lädt nach. */
  override wield(dt: number, fire: boolean, alt: boolean, swap: boolean, _slot = 0, load = false): void {
    if (!this.relic) return super.wield(dt, fire, alt, swap);
    this.g.simmer(dt);
    if (alt) this.g.discharge.fire();
    this.relic.update(dt, fire, load);
  }

  override get stages(): readonly Stage[] {
    return this.relic ? RELIC_STAGES : super.stages;
  }

  override get clings(): number {
    return this.relic ? CLINGS : super.clings;
  }

  /** Das Relikt wird ganz kalt – nur vor einem Fürsten nicht: Wer da ausweichen muss, fiele sonst immer weiter zurück */
  override get coldest(): number {
    const { relic, g } = this;
    return !relic ? super.coldest : g.boss ? RELIC_STAGES[relic.limit - 2].at : 0;
  }

  /** Das Relikt wird nur so heiß, wie es schon wachsen darf: bis dicht vor die erste Stufe, die noch nicht frei ist */
  override get hottest(): number {
    const { relic } = this;
    return relic && relic.limit < RELIC_STAGES.length ? RELIC_STAGES[relic.limit].at - 0.01 : super.hottest;
  }

  override lordHeat(life: number): number {
    return this.relic ? HEAT_LORD_RELIC / life : super.lordHeat(life);
  }

  /** Im Relikt bleibt ein Kern, bis man ihn tauscht */
  override get coreSpan(): number {
    return this.relic ? Infinity : 1;
  }

  override offers(kind: CoreKind): boolean {
    return this.relic ? RELIC_CORES.includes(kind as RelicCore) : super.offers(kind);
  }

  override trove(x: number, z: number): void {
    if (this.relic) this.relic.trove(x, z);
    else super.trove(x, z);
  }

  override coreWords(kind: CoreKind): { name: string; loaded: string; tip: string } {
    if (!this.relic) return super.coreWords(kind);
    const { name } = CORES[kind];
    return { name, loaded: name + '-KERN', tip: TIP[kind as RelicCore] };
  }

  override get perks(): readonly PerkId[] {
    const { relic } = this;
    return relic ? RELIC_PERKS.filter((id) => relic.useful(id)) : super.perks;
  }

  override fitting(pool: readonly PerkId[]): PerkId | null {
    return this.relic?.fitting(pool) ?? null;
  }

  /** Auf der Karte steht, was der Segen mit dem Relikt macht */
  override perkWords(id: PerkId): { desc: string; fits: string } {
    const words = super.perkWords(id);
    if (!this.relic) return words;
    const form = this.relic.completes(id);
    // (Plasma fügt die beiden Zwillinge zusammen: Das muss auf der Karte stehen, sonst wartet man auf zwei)
    if (id === 'twin' && this.g.core === 'plasma') return { desc: 'PLASMA FÜGT BEIDE ZU EINER', fits: 'WIRD: ' + form };
    const own: Partial<Record<PerkId, string>> = { heavy: '+35% SCHADEN, ETWAS LANGSAMER', calm: 'DEIN RELIKT KÜHLT LANGSAMER AB', echo: 'ENTLADUNG LÄSST DIE HALBE HITZE' };
    return { desc: own[id] ?? words.desc, fits: form ? 'WIRD: ' + form : '' };
  }

  /** Wer lädt, kann nicht schießen: solange kühlt es langsamer ab */
  override get steady(): boolean {
    return !!this.relic?.loading;
  }

  /** Das Relikt will gefüttert werden: Steht der Kampf still, erkaltet es, auch in der Pause */
  override get wanes(): number {
    return this.relic ? WANES : super.wanes;
  }

  /** ... und gegen eine Waffe, die so weit wächst, muss auch der Fürst mehr aushalten */
  override get lord(): { hp: number; step: number; acts: number } {
    return this.relic ? W.LORD_RELIC : super.lord;
  }

  override get close(): boolean {
    return this.relic ? this.relic.reach !== null : super.close;
  }

  override get reach(): number | null {
    return this.relic?.reach ?? null;
  }

  override get care(): 'reload' | number {
    return this.relic?.canLoad ? 'reload' : 0;
  }

  /** Knapp an Ampullen: die nächsten, die herumliegen (sonst nimmt er mit, was am Weg liegt) */
  override get need(): Spot | null {
    const { relic, g } = this;
    if (!relic) return null;
    let best: Spot | null = null,
      far = relic.low ? 1e9 : 4;
    for (const p of g.pickups) {
      const d = p.kind === 'vial' ? Math.hypot(p.x - g.x, p.z - g.z) : 1e9;
      if (d >= far) continue;
      far = d;
      best = p;
    }
    return best;
  }

  /** Ein Pakt ist erfüllt: der Lohn kommt – ein Segen, sobald keine andere Wahl ansteht, alles übrige sofort. */
  private pay(wage: WageId): void {
    const g = this.g;
    const al = g.altar;
    if (wage === 'boon') g.owed++;
    else if (wage === 'life') g.hp = g.maxHp;
    else if (wage === 'souls') this.souls.add(this.souls.goal * WAGE_SOULS);
    else if (wage === 'points' || wage === 'riches') g.score += Math.round(g.score * WAGE_POINTS[wage]);
    else for (const dx of [-0.5, 0.5]) g.pickups.push({ x: al.x + dx, y: g.arena.baseAt(al.x, al.z) + 1.4, z: al.z, kind: this.loot.nextPower(), core: 'split', t: 0, ttl: 12, orbit: false, homing: true });
  }

  /** Pause: die Uhr läuft ab – oder der Spieler bleibt am Altar stehen und ruft die nächste Welle selbst. */
  rest(dt: number): boolean {
    // (bezwungen: es kommt keine mehr)
    if (this.won) return false;
    const g = this.g;
    const { restT } = g.director;
    this.restAge += dt;
    // (solange die Wahl eines Segens oder Pakts aussteht, wartet die nächste Welle)
    if (g.choiceT > 0 || g.pact.offer) return false;
    if (restT > W.CALL_LEAD && g.wave > 0) {
      const al = g.altar;
      if (this.restAge > W.CALL_AFTER && Math.hypot(g.x - al.x, g.z - al.z) < W.CALL_REACH) {
        this.callT += dt;
        // der Altar bietet erst einen Pakt an; mit der Wahl ist die Welle gerufen
        if (this.callT >= W.CALL_HOLD && !g.pact.propose()) this.call();
      } else this.callT = Math.max(0, this.callT - dt * 2);
    } else this.callT = 0;
    return true;
  }

  /** Der Spieler wartet nicht: die nächste Welle kommt gleich – und was an Pause übrig war, gibt Punkte. */
  override call(): void {
    const g = this.g;
    const D = g.director;
    this.called = true;
    this.streak++;
    const bonus = Math.round((D.restT - W.CALL_LEAD) * W.CALL_SCORE * g.greed);
    D.restT = W.CALL_LEAD;
    this.callT = 0;
    this.calls++;
    g.score += bonus;
    g.notes.tick(this.streak > 1 ? 'RUFSERIE X' + this.streak : 'WELLE GERUFEN', WHITE);
    g.notes.award(bonus);
    g.sfx.wave();
  }

  // ---------------------------------------------------------------- Beute und Punkte

  /** Seelen füllen die Schale am Altar (Gezeichnete doppelt), dann erst fällt die Beute. */
  override reward(e: Enemy): void {
    this.souls.add(SOUL_OF[e.type] * (e.mark !== null ? 2 : 1));
    super.reward(e);
    this.relic?.falls(e);
  }

  /** Rufserie: so viel mehr sind alle Punkte wert (0 … STREAK_MAX) */
  override get bonus(): number {
    return Math.min(W.STREAK_MAX, W.STREAK_SCORE * this.streak);
  }
}
