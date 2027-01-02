// Die Regeln einer Partie: ihre Wellen – acht oder zwölf, jede vierte mit einem Fürsten, jede dritte unter einem Vorzeichen –,
// was in ihnen kommt, was sie einbringen und wann die Arena bezwungen ist. Rotten und Langfinger sind Zugaben. Zwischen zwei Wellen ist Pause – oder der Spieler ruft die nächste am Altar
// (Rufserie, Pakt). Kills füllen die Seelenschale. Die Brut kommt aus den Brutpforten (ai/rifts.ts). Mit der letzten Welle
// ist die Arena bezwungen, und am Altar öffnet sich das Tor (mechanics/portal.ts).
//
// Was man trägt, ist das Relikt, eine Waffe, die mit dem Spieler wächst (weapons/relic.ts); wie es dazu kam, steht in
// docs/waffensystem.md. Wer in den Einstellungen die klassischen Waffen wählt, trägt stattdessen das Arsenal (weapons/arsenal.ts,
// docs/arsenal.md): Dann ist `arsenal` gesetzt, und das Relikt rührt sich nicht.
//
// Wie viel, wie schnell und wie lange steht in data/waves.ts; durch die Welle selbst führt die Regie (ai/director.ts).
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { BLOOD, WHITE } from '../common';
import { CORES, STAGES } from '../data/arms';
import { ENEMIES, GOLD, SOUL_OF, type EType } from '../data/enemies';
import { WAGE_POINTS, WAGE_SOULS, type WageId } from '../data/pacts';
import { MUT_IDS, MUTATORS, type MutId, PERK_IDS, type PerkId, PERKS } from '../data/perks';
import { WAFFEN } from '../data/arsenal';
import * as W from '../data/waves';
import { BAT_FROM } from '../ai/bat';
import { Pact } from '../ai/pact';
import { THIEF_FROM } from '../ai/thief';
import { Portal } from '../mechanics/portal';
import { Arsenal } from '../weapons/arsenal';
import { Relic } from '../weapons/relic';
import type { Hint } from '../notes';
import { Loot } from './loot';
import { Souls } from './souls';

export interface Spot {
  x: number;
  z: number;
}

export class Rules {
  /** Was Gegner fallen lassen */
  readonly loot: Loot;
  /** Was der Spieler trägt */
  readonly relic: Relic;
  /** ... oder die klassischen Waffen, mit Magazin und Munition (null: Er trägt das Relikt) */
  arsenal: Arsenal | null;
  /** Seelenschale: Kills füllen sie, voll bringt sie einen Segen */
  readonly souls: Souls;
  /** Das Tor hinaus: es öffnet sich, wenn die Arena bezwungen ist */
  readonly portal: Portal;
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

  constructor(
    private readonly g: Game,
    klassisch: boolean,
  ) {
    this.loot = new Loot(g);
    this.relic = new Relic(g);
    this.arsenal = klassisch ? new Arsenal(g) : null;
    this.souls = new Souls(g);
    this.portal = new Portal(g);
  }

  // ---------------------------------------------------------------- Die Welle

  /**
   * Ankunft: ein Mensch beginnt die Partie (Bot, Zoo und Zeitraffer nicht: für sie geht es sofort los), und `time` Sekunden
   * lang ist es noch still. Im Bild stehen der Name der Arena und was an ihr anders ist, danach `hints`.
   */
  prelude(time: number, hints: readonly Hint[]): void {
    const g = this.g;
    const { def } = g.arena;
    g.director.lead = g.director.restT = time;
    g.notes.stage(def.name, time, { sub: def.tip ?? 'SURVIVE ALL ' + this.waves + ' WAVES', subCol: def.tipCol ?? WHITE });
    g.notes.hint(...hints);
  }

  /** Die nächste Welle beginnt: Kontingent, Banner, Vorzeichen; dazu stellt sie Langfinger und Rotten. */
  nextWave(): void {
    const g = this.g;
    const D = g.director;
    g.wave++;
    g.stations?.begin(g.wave);
    if (!this.called) {
      if (this.streak > 1) g.notes.tick('CALL STREAK OVER', [0.78, 0.72, 0.95]);
      this.streak = 0;
    }
    this.called = false;
    this.callT = 0;
    g.pact.begin();
    const plan = g.turm?.plan ?? W.wavePlan(g.wave, g.diff.ramp);
    const lord = this.fuerst;
    D.begin(plan, lord);
    const def = g.arena.def;
    // was an dieser Arena anders ist, steht gleich unter der ersten Welle (nach einer Ankunft stand es schon da)
    if (g.wave === 1 && def.tip && !D.lead) g.notes.stage('WAVE 1', 4.5, { sub: def.tip, subCol: def.tipCol ?? WHITE });
    else g.notes.stage(this.title, lord ? 2.8 : 2.2, { over: g.stations ? g.stations.now.name : this.last ? 'WAVE ' + g.wave : '', sub: lord ? 'AT ITS END AWAITS ' + g.lord.name : '', subCol: BLOOD });
    if (g.wave > 1 || D.lead) g.sfx.wave();
    // jede dritte Welle steht unter einem Vorzeichen
    const mut = this.always ?? (g.turm ? g.turm.vorzeichen : g.wave % W.MUT_EVERY === 0 ? this.pickMutator() : null);
    this.setMutator(mut);
    const cost = plan.cost * g.diff.flow * ((mut && W.MUT_FLOW[mut]) || 1) * (g.pact.load.flow ?? 1) * (g.turm?.mehr ?? 1);
    D.fund(cost, cost, W.EAGER.grow, W.ESCORT.cost);
    g.turm?.welle();
    if (g.wave >= 7 && g.wave % 3 === 1) {
      D.spawnPack('brute', 1, this.entry(true)!);
      D.spend(ENEMIES.brute.cost);
    }
    this.pactBrutes();
    // ab und zu schleicht ein Langfinger herein (zum Goldrausch immer)
    g.thief.due = 0;
    if ((g.wave >= g.thief.wave || mut === 'gold') && g.wave >= THIEF_FROM && !g.turm) {
      g.thief.due = rand(...W.THIEF_DUE);
      g.thief.wave = g.wave + Math.round(rand(...W.THIEF_EVERY));
    }
    // Rotten: ein fester Trupp zieht gemeinsam ein – nur nicht, wenn das Vorzeichen ohnehin bestimmt, was kommt
    g.squads.due = g.squads.left = 0;
    if (mut !== 'swarm' && mut !== 'powder' && !D.only) g.squads.left = W.SQUADS_AT.filter((w) => g.wave >= w).length;
    if (g.squads.left > 0) g.squads.due = rand(...W.SQUAD_PAUSE.first);
  }

  /** Wartet am Ende der laufenden Welle ein Fürst? */
  get fuerst(): boolean {
    return this.g.turm?.fuerst ?? W.lordWave(this.g.wave);
  }

  /** So heißt die laufende Welle in den Bannern – an einer Station zählen nur deren eigene */
  private get title(): string {
    const S = this.g.stations;
    return this.last ? 'FINAL WAVE' : S?.now.waves === 1 ? 'ONE WAVE' : 'WAVE ' + (S ? S.wave + ' OF ' + S.now.waves : this.g.wave);
  }

  /** Es geht zur nächsten Station: der Weg dorthin bricht die Rufserie nicht. */
  carry(): void {
    this.called = this.streak > 0;
  }

  /** Jedes Bild, solange eine Welle läuft: Rotten, Langfinger – und die Brutpforten wandern. */
  during(dt: number): void {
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

  /** Ein Schub ist verbraucht, der nächste (n, ab 1) beginnt */
  surged(n: number): void {
    const { list } = this.g.rifts;
    this.pactBrutes();
    // aus neuer Richtung: eine der Pforten zieht um
    if (list.length) list[n % list.length].life = 0;
    // die ersten beiden Kerne kommen schon mitten in der ersten Welle: bis dahin kennt man das nackte Relikt
    if (n !== 1) return;
    if (this.arsenal) {
      // (mit den klassischen Waffen gibt der Altar auch später manche mitten in einer Welle her)
      const id = this.arsenal.gift(this.g.wave - 0.5);
      if (id) this.g.notes.tick(this.arsenal.ansage(id), WAFFEN[id].col, 3.2);
    } else if (this.g.wave === 1) this.g.notes.tick('TWO CORES AT THE ALTAR', this.relic.present(), 3.2);
  }

  /** Der Pakt der Kolosse: sie kommen zu jedem Schub obendrauf (nicht aus dem Kontingent), so viele hineinpassen. */
  private pactBrutes(): void {
    const D = this.g.director;
    const n = D.fit('brute', this.g.pact.load.brutes ?? 0);
    for (let i = 0; i < n; i++) D.spawnPack('brute', 1, this.entry(true)!);
  }

  /** Wo die Brut antritt. Ist gerade keine Pforte recht: null, dann wartet der Nachschub – mit `force` nimmt sie irgendeine. */
  entry(force: boolean): Spot | null {
    return this.g.rifts.entry(force);
  }

  /** Welche Art als Nächstes nachrückt */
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
    const pool = MUT_IDS.filter((id) => MUTATORS[id].from <= g.wave && id !== this.lastMut);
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
    g.notes.stage(m.name, 3.8, { look: 'glow', col: m.col, over: g.wave > 0 ? this.title : '', sub: m.desc, subCol: m.col, instead: true });
    g.sfx.mutator();
    if (id === 'brittle') {
      // auch wer schon da ist, wird morsch
      for (const e of g.enemies) if (e.type !== 'lord') e.hp = Math.min(e.hp, e.type === 'brute' || e.type === 'flayer' || e.type === 'maw' ? Math.ceil(e.def.hp / 5) : e.type === 'thief' ? 3 : 1);
    }
  }

  // ---------------------------------------------------------------- Lohn und Pause

  /** Geschafft: was tobte, hat sich gelegt, die Belohnung kommt, die Pause beginnt. Liefert, wie lange sie ist (s). */
  cleared(): number {
    const g = this.g;
    this.restAge = this.callT = 0;
    g.squads.due = g.squads.left = g.thief.due = 0;
    // (Goldrausch, Finsternis und die übrigen enden mit ihrer Welle)
    this.setMutator(null);
    g.rifts.list.length = 0;
    if (this.last) {
      this.win();
      return 0;
    }
    const over = g.stations?.cleared() ? g.stations.now.name : '';
    g.sfx.waveDone();
    g.waveReward(g.wave % W.POWER_EVERY === 0);
    // (was am Altar wartet, färbt die Zeile)
    if (this.arsenal) {
      const { text, col } = this.arsenal.supply();
      g.notes.stage('CRUSHED!', 3.2, { look: 'glow', col: GOLD, over, sub: text, subCol: col });
    } else {
      this.relic.supply();
      g.notes.stage('CRUSHED!', 3.2, { look: 'glow', col: GOLD, over, sub: 'TWO CORES AT THE ALTAR - CHOOSE ONE', subCol: this.relic.present() });
    }
    const deal = g.pact.settle();
    if (deal) {
      this.pay(deal.wage);
      g.notes.sub('PACT FULFILLED - YOUR REWARD: ' + Pact.wage(deal), GOLD);
    }
    return g.turm ? g.turm.pause : this.fuerst ? W.REST_TIME_LORD : W.REST_TIME;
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
    g.notes.stage('CONQUERED!', 3, { look: 'glow', col: GOLD, over: g.arena.def.name, sub: g.turm ? 'THE TOWER IS YOURS' : 'ALL ' + (g.stations ? g.stations.list.length + ' STATIONS' : this.waves + ' WAVES') + ' SURVIVED', subCol: GOLD });
    this.portal.start();
  }

  /** So viele Wellen hat die Arena */
  get waves(): number {
    return this.g.stations?.waves ?? this.g.arena.def.waves ?? W.WAVES;
  }

  /** Ist die letzte davon an der Reihe? Was erst danach nützt – ein Segen –, wäre jetzt umsonst. */
  get last(): boolean {
    // (im Turm ist erst auf dem Dach Schluss)
    return this.g.wave >= this.waves && (!this.g.turm || this.g.turm.def.dach === true);
  }

  /** Bezwungen: es kommt nichts mehr, und nichts tut dem Spieler noch weh – er muss nur noch hinaus */
  get won(): boolean {
    return this.wonAt >= 0;
  }

  /** So lange dauert die Partie schon (s): was im Bild steht und als Zeit zählt */
  get clock(): number {
    return this.won ? this.wonAt : this.g.time;
  }

  /** Dort erscheinen Kerne, dort kommen die Herzen her */
  get altar(): Spot {
    return (this.g.stations?.now ?? this.g.arena.def).altar;
  }

  /** Er ist durch das Tor gegangen */
  get done(): boolean {
    return this.portal.through || this.g.turm?.oben === true;
  }

  /** Für den Autopiloten: Ist niemand in Sicht, geht er dorthin (null: der Kampf kommt zu ihm) */
  get quest(): Spot | null {
    return this.won ? this.portal.way : (this.g.stations?.goal ?? null);
  }

  /** Jedes Bild, gleich ob gerade eine Welle läuft */
  /** Er fängt noch einmal von vorn an: mit Pistole und Machete (Deathmatch) */
  ruestet(): void {
    if (this.arsenal) this.arsenal = new Arsenal(this.g, this.arsenal);
  }

  update(dt: number): void {
    this.relic.settle(dt);
    this.arsenal?.settle(dt);
    this.portal.update(dt);
  }

  lights(L: LightSet, time: number): void {
    const { relic } = this;
    relic.orbs.lights(L);
    relic.bonds.lights(L, CORES.arc.col);
    relic.rams.lights(L);
    relic.serpents.lights(L);
    relic.pyres.lights(L);
    this.arsenal?.plasma.lights(L);
    this.arsenal?.raketen.lights(L);
    this.arsenal?.granaten.lights(L);
    this.arsenal?.risse.lights(L);
    this.arsenal?.sprengsaetze.lights(L);
    this.arsenal?.bolzen.lights(L);
    this.arsenal?.laser.lights(L);
    this.arsenal?.wurf.lights(L);
    this.portal.lights(L, time);
  }

  draw(r: Renderer, time: number, rx: number, rz: number, cam: Camera): void {
    const { relic } = this;
    relic.lead.cases.draw(r, rx, rz);
    this.arsenal?.cases.draw(r, rx, rz);
    this.arsenal?.plasma.draw(r, rx, rz);
    this.arsenal?.raketen.draw(r, rx, rz);
    this.arsenal?.granaten.draw(r, rx, rz);
    this.arsenal?.risse.draw(r, rx, rz);
    this.arsenal?.sprengsaetze.draw(r, rx, rz);
    this.arsenal?.bolzen.draw(r, rx, rz, cam);
    this.arsenal?.laser.draw(r, rx, rz, cam);
    this.arsenal?.wurf.draw(r, rx, rz);
    this.arsenal?.zweitschuss.draw(r, rx, rz, cam);
    relic.orbs.draw(r, cam, rx, rz);
    relic.bonds.draw(r, cam, rx, rz, time, CORES.arc.col);
    relic.rams.draw(r, rx, rz, cam);
    relic.serpents.draw(r, cam, rx, rz);
    relic.pyres.draw(r, time, rx, rz);
    this.portal.draw(r, cam, time);
  }

  // ---------------------------------------------------------------- Waffen

  /** Jedes Bild: was der Spieler in der Hand hat. Mit dem Relikt zündet die zweite Taste die Entladung, im Arsenal tut sie, was die Waffe in der Hand
   * hergibt (`halt`: Er hält sie). `load` lädt nach; `slot` und `step` wechseln die Waffe, `sorte` ihre Munition (nur im Arsenal). */
  wield(dt: number, fire: boolean, alt: boolean, load = false, slot = -1, step = 0, sorte = false, halt = false): void {
    this.g.simmer(dt);
    if (this.arsenal) {
      this.arsenal.update(dt, fire, load, slot, step, sorte, alt, halt);
      return;
    }
    if (alt) this.g.discharge.fire();
    this.relic.update(dt, fire, load);
  }

  /** Unter diesen Wert kühlt es nicht ab: Es wird ganz kalt – nur vor einem Fürsten nicht. Wer da ausweichen muss, fiele sonst immer weiter zurück */
  get coldest(): number {
    // (die klassischen Waffen hängen nicht an ihm: Dort hält er vor einem Fürsten gerade so, dass etwas zu verdienen bleibt)
    return this.g.boss ? STAGES[this.arsenal ? 1 : this.relic.limit - 2].at : 0;
  }

  /** Heißer als so wird es nicht (0..1): nur so heiß, wie es schon wachsen darf, bis dicht vor die erste Stufe, die noch nicht frei ist */
  get hottest(): number {
    if (this.arsenal) return 1;
    const { limit } = this.relic;
    return limit < STAGES.length ? STAGES[limit].at - 0.01 : 1;
  }

  /** Welche Segen es zu wählen gibt */
  get perks(): readonly PerkId[] {
    // (zwei Waffen findet man im Arsenal am Altar, dafür braucht es keinen Segen; und was die Entladung verändert, hilft dort nichts)
    if (this.arsenal) return PERK_IDS.filter((id) => id !== 'twin' && id !== 'echo' && id !== 'chill');
    return PERK_IDS.filter((id) => this.relic.useful(id));
  }

  /** Was ein Segen tut, in einer Zeile – und was er aus dem Relikt gerade jetzt machen würde ('' = nichts Besonderes) */
  perkWords(id: PerkId): { desc: string; fits: string } {
    // (im Turm zahlt sich Gier auch in Geld aus: turm/kasse.ts)
    if (id === 'greed' && this.g.turm) return { desc: '+25% CASH, POINTS x1.5, -20 LIFE', fits: '' };
    if (this.arsenal) return { desc: id === 'calm' ? 'YOUR FRENZY COOLS MORE SLOWLY' : PERKS[id].desc, fits: '' };
    const form = this.relic.completes(id);
    const fits = form ? 'BECOMES: ' + form : '';
    // (Plasma fügt die beiden Zwillinge zusammen: Das muss auf der Karte stehen, sonst wartet man auf zwei)
    return { desc: id === 'twin' && this.g.core === 'plasma' ? 'PLASMA FUSES BOTH INTO ONE' : PERKS[id].desc, fits };
  }

  /** Für den Autopiloten: Was fehlt und herumliegt. Knapp an Ampullen oder Munition: die nächsten, die herumliegen (sonst nimmt er mit, was am Weg liegt) */
  get need(): Spot | null {
    const { relic, g } = this;
    let best: Spot | null = null,
      far = (this.arsenal ?? relic).low ? 1e9 : 4;
    for (const p of g.pickups) {
      // (im Turm liegt auch hinter Toren, die zu sind, noch etwas)
      if (g.turm && !g.stations!.hier(p.x, p.z)) continue;
      // (dort sind die Gänge eng: Es zählt der Fußweg, nicht die Luftlinie durch die Wand)
      const weg = g.turm ? g.arena.flowWalk[Math.floor(p.z) * g.arena.w + Math.floor(p.x)] : 0;
      if (weg < 0) continue;
      const d = p.kind === 'vial' || p.kind === 'mun' || p.kind === 'waffe' ? weg || Math.hypot(p.x - g.x, p.z - g.z) : 1e9;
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
    else for (const dx of [-0.5, 0.5]) g.pickups.push({ x: al.x + dx, y: g.arena.baseAt(al.x, al.z) + 1.4, z: al.z, kind: this.loot.nextPower(), t: 0, ttl: 12, orbit: false, homing: true });
  }

  /** Jedes Bild in der Pause: Die Uhr läuft ab (false: sie steht) – oder der Spieler bleibt am Altar stehen und ruft die nächste Welle selbst. */
  rest(dt: number): boolean {
    // (bezwungen: es kommt keine mehr)
    if (this.won) return false;
    const g = this.g;
    const { restT } = g.director;
    this.restAge += dt;
    // (solange die Wahl eines Segens oder Pakts aussteht, wartet die nächste Welle)
    if (g.choiceT > 0 || g.pact.offer) return false;
    // (an dieser Station ist alles überstanden: die nächste Welle wartet an der nächsten)
    if (g.stations?.done) {
      this.callT = 0;
      return false;
    }
    if (restT > W.CALL_LEAD && g.wave > 0) {
      const al = g.altar;
      if (this.restAge > W.CALL_AFTER && Math.hypot(g.x - al.x, g.z - al.z) < W.CALL_REACH) {
        this.callT += dt;
        // der Altar bietet erst einen Pakt an; mit der Wahl ist die Welle gerufen
        if (this.callT >= W.CALL_HOLD && (g.turm || !g.pact.propose())) this.call();
      } else this.callT = Math.max(0, this.callT - dt * 2);
    } else this.callT = 0;
    return true;
  }

  /** Der Spieler wartet nicht: die nächste Welle kommt gleich – und was an Pause übrig war, gibt Punkte. */
  call(): void {
    const g = this.g;
    const D = g.director;
    this.called = true;
    this.streak++;
    const bonus = Math.round((D.restT - W.CALL_LEAD) * W.CALL_SCORE * g.greed);
    D.restT = W.CALL_LEAD;
    this.callT = 0;
    this.calls++;
    g.score += bonus;
    g.notes.tick(this.streak > 1 ? 'CALL STREAK X' + this.streak : 'WAVE CALLED', WHITE);
    g.notes.award(bonus);
    g.sfx.wave();
  }

  // ---------------------------------------------------------------- Beute und Punkte

  /** Der Spieler hat ihn erlegt. Seelen füllen die Schale am Altar (Gezeichnete doppelt), dann erst fällt die Beute. */
  reward(e: Enemy): void {
    this.souls.add(SOUL_OF[e.type] * (e.mark !== null ? 2 : 1));
    this.loot.falls(e);
    (this.arsenal ?? this.relic).falls(e);
    this.g.turm?.kasse.kill(e);
  }

  /** Was ein Großer bei sich trägt (die Beute des Fürsten fliegt einem zu) */
  trove(x: number, z: number, lord = false): void {
    (this.arsenal ?? this.relic).trove(x, z, lord);
  }

  /** Rufserie: so viel mehr sind alle Punkte wert (0 … STREAK_MAX) */
  get bonus(): number {
    return Math.min(W.STREAK_MAX, W.STREAK_SCORE * this.streak);
  }

  /** 0..5: wie sehr die Musik treibt, solange gekämpft wird – unter dem Blutmond bleibt sie oben, auch wenn der Rausch gerade abgekühlt ist */
  get drive(): number {
    const g = this.g;
    return Math.max(g.level - 1 + (g.overdrive > 0 ? 1 : 0), g.boss ? 3 : 0);
  }
}
