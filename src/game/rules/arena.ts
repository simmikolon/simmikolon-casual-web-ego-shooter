// Die Regeln der Arenen: Wellen ohne Ende, jede vierte mit einem Fürsten, jede dritte unter einem Vorzeichen; Rotten,
// Langfinger, Sonderwaffen als Zugaben. Zwischen zwei Wellen ist Pause – oder der Spieler ruft die nächste am Altar
// (Rufserie, Pakt). Kills füllen die Seelenschale. Die Brut kommt aus den Brutpforten (ai/rifts.ts).
//
// Wie viel, wie schnell und wie lange steht in data/waves.ts; durch die Welle selbst führt die Regie (ai/director.ts).
import type { Enemy } from '../entities';
import { rand } from '../../core/util';
import { BLOOD, WHITE } from '../common';
import { ENEMIES, GOLD, SOUL_OF, type EType } from '../data/enemies';
import { WAGE_SOULS, type WageId } from '../data/pacts';
import { MUT_IDS, MUTATORS, type MutId } from '../data/perks';
import * as W from '../data/waves';
import { BAT_FROM } from '../ai/bat';
import { Pact } from '../ai/pact';
import { THIEF_FROM } from '../ai/thief';
import { Rules, type Hint, type Spot } from './rules';
import { Souls } from './souls';

export class ArenaRules extends Rules {
  /** Seelenschale: Kills füllen sie, voll bringt sie einen Segen */
  readonly souls = new Souls(this.g);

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

  get place(): string {
    return 'ALTAR';
  }

  // ---------------------------------------------------------------- Die Welle

  /** Ankunft: es ist noch still. Im Bild stehen der Name der Arena und was an ihr anders ist. */
  override prelude(time: number, hints: readonly Hint[]): void {
    const g = this.g;
    const { def } = g.arena;
    g.director.lead = g.director.restT = time;
    g.banner = def.name;
    g.bannerCol = WHITE;
    g.bannerSub = def.tip ?? 'ÜBERLEBE WELLE UM WELLE';
    g.bannerSubCol = def.tipCol ?? WHITE;
    g.bannerT = time;
    g.introQueue.push(...hints);
  }

  /** Die nächste Welle beginnt: Kontingent, Banner, Vorzeichen; dazu stellt sie Sonderwaffe, Langfinger und Rotten. */
  nextWave(): void {
    const g = this.g;
    const D = g.director;
    g.wave++;
    if (!this.called) {
      if (this.streak > 1) {
        g.popup = 'RUFSERIE VORBEI';
        g.popupCol = [0.78, 0.72, 0.95];
        g.popupT = 1.8;
      }
      this.streak = 0;
    }
    this.called = false;
    this.callT = 0;
    g.pact.begin();
    const plan = W.wavePlan(g.wave, g.diff.ramp);
    const lord = W.lordWave(g.wave);
    D.begin(plan, lord);
    g.banner = 'WELLE ' + g.wave;
    g.bannerCol = WHITE;
    g.bannerSub = lord ? 'AN IHREM ENDE WARTET ' + g.lord.name : '';
    g.bannerSubCol = BLOOD;
    g.bannerT = 2.6;
    const def = g.arena.def;
    if (g.wave === 1 && def.tip && !D.lead) {
      // was an dieser Arena anders ist, steht gleich unter der ersten Welle (nach einer Ankunft stand es schon da)
      g.bannerSub = def.tip;
      g.bannerSubCol = def.tipCol ?? WHITE;
      g.bannerT = 4.5;
    }
    if (g.wave > 1 || D.lead) g.sfx.wave();
    this.armIn = 0;
    if (g.wave >= W.ARM_FROM) this.layArm();
    // jede dritte Welle steht unter einem Vorzeichen
    const mut = g.wave % W.MUT_EVERY === 0 ? this.pickMutator() : null;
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
    super.surged(n);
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
    g.banner = m.name;
    g.bannerCol = m.col;
    g.bannerSub = m.desc;
    g.bannerSubCol = m.col;
    g.bannerT = 4.2;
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
    g.banner = 'GESCHAFFT!';
    g.bannerCol = WHITE;
    g.bannerT = 3.6;
    g.sfx.waveDone();
    g.waveReward(g.wave % W.POWER_EVERY === 0);
    // (was am Altar wartet, färbt die Zeile)
    const core = g.altarCore();
    g.bannerSub = 'WELLE ' + g.wave + ' ÜBERSTANDEN - KERN AM ALTAR: ' + core.name;
    g.bannerSubCol = core.col;
    const deal = g.pact.settle();
    if (deal) {
      this.pay(deal.wage);
      g.bannerSub = 'PAKT ERFÜLLT - DEIN LOHN: ' + Pact.wage(deal);
      g.bannerSubCol = GOLD;
    }
    return W.lordWave(g.wave) ? W.REST_TIME_LORD : W.REST_TIME;
  }

  /** Ein Pakt ist erfüllt: der Lohn kommt – ein Segen, sobald keine andere Wahl ansteht, alles übrige sofort. */
  private pay(wage: WageId): void {
    const g = this.g;
    const al = g.altar;
    if (wage === 'boon') g.owed++;
    else if (wage === 'life') g.hp = g.maxHp;
    else if (wage === 'souls') this.souls.add(this.souls.goal * WAGE_SOULS);
    else for (const dx of [-0.5, 0.5]) g.pickups.push({ x: al.x + dx, y: g.arena.baseAt(al.x, al.z) + 1.4, z: al.z, kind: this.loot.nextPower(), core: 'split', t: 0, ttl: 12, orbit: false, homing: true });
  }

  /** Pause: die Uhr läuft ab – oder der Spieler bleibt am Altar stehen und ruft die nächste Welle selbst. */
  rest(dt: number): boolean {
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
    g.popup = (this.streak > 1 ? 'RUFSERIE X' + this.streak : 'WELLE GERUFEN') + '! +' + bonus;
    g.popupCol = WHITE;
    g.popupT = 1.8;
    g.sfx.wave();
  }

  // ---------------------------------------------------------------- Beute und Punkte

  /** Seelen füllen die Schale am Altar (Gezeichnete doppelt), dann erst fällt die Beute. */
  override reward(e: Enemy): void {
    this.souls.add(SOUL_OF[e.type] * (e.mark !== null ? 2 : 1));
    super.reward(e);
  }

  /** Rufserie: so viel mehr sind alle Punkte wert (0 … STREAK_MAX) */
  override get bonus(): number {
    return Math.min(W.STREAK_MAX, W.STREAK_SCORE * this.streak);
  }
}
