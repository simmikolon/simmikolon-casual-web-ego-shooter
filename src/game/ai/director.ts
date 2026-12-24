// Die Regie: eine Partie ist eine Folge von Wellen, und jede ist ein Level mit Anfang und Ende.
//
//   Auftakt (Banner) → Schübe mit Tälern dazwischen → Ausklang: nichts kommt mehr nach → (jede vierte: der Fürst)
//   → der Letzte fällt: GESCHAFFT, Belohnung → Pause → nächste Welle
//
// Hier steht, wann was geschieht: wann Nachschub antritt und wer (pickType, spawnPack), wann Rotten, Langfinger,
// Sonderwaffen und Fürst an der Reihe sind, wann die Welle geschafft ist. Wie viel, wie schnell und wie lange steht
// in data/waves.ts; wo die Brut antritt, wissen die Brutpforten (ai/rifts.ts).
//
// Welle und Vorzeichen selbst (g.wave, g.cleared, g.mutator) sind Stand der Partie und bleiben in Game, ebenso der
// Zorn (g.wrath, g.markChance): den braucht auch der Schaden.
import { floorName } from '../tower';
import type { Game } from '../game';
import type { FloorDef } from '../arena-def';
import { rand } from '../../core/util';
import { BLOOD, S_CHASE, S_DOWN, S_DYING, S_SPAWN, SPAWN_TIME, WHITE } from '../common';
import { ENEMIES, GOLD, type EType } from '../data/enemies';
import { MUT_IDS, MUTATORS, type MutId } from '../data/perks';
import * as W from '../data/waves';
import { BAT_FROM, BAT_PACK } from './bat';
import { TRACK_LOST } from './brood';
import { IMP_PACK } from './foot';
import { Pact } from './pact';
import { THIEF_FROM } from './thief';

/**
 * Wichte und Feuerteufel sind Beigabe: ihr Auftritt verbraucht nur diesen Bruchteil des Takts, in dem der Regisseur
 * nachschiebt – sonst füllt das billige Kanonenfutter die Reihen langsamer wieder auf als ein Auftritt, der mehr kostet.
 */
const FODDER_BEAT = 0.25;
/** Pulverfass: Blählinge kommen zu dritt und platzen schon bei einem Streifschuss der Nachbarn */
const POWDER_PACK = 3;
/** Turm: sind nur noch ahnungslose Posten übrig, machen sie sich nach so vielen Sekunden selbst auf die Suche */
const POSTS_SEEK = 9;
/** Der Zorn (g.wrath) macht die Brut schneller, ihren Nachschub dichter und hebt die Druckgrenze – aber nur bis hierhin. */
const WRATH_SPEED = 0.01,
  WRATH_SPEED_MAX = 0.1,
  WRATH_FLOW = 0.1,
  WRATH_FLOW_MAX = 0.5,
  WRATH_PRESS = 0.5,
  WRATH_PRESS_MAX = 5;

/** Wo die Partie gerade steht: im Auftakt, im Kampf (Schübe, Ausklang, Fürst) oder in der Pause zwischen zwei Wellen */
export type Phase = 'herald' | 'fight' | 'rest';

export class Director {
  /** (die Partie beginnt mit einer Pause, die schon um ist) */
  phase: Phase = 'rest';
  /** Pause: so lange noch – und wie lange sie schon dauert */
  restT = 0;
  private restAge = 0;
  /** So lange steht der Spieler schon am Altar, um die nächste Welle zu rufen (s, bis CALL_HOLD) */
  callT = 0;
  /** gerufene Wellen (für die Auswertung) */
  calls = 0;
  /** Rufserie: so viele Wellen in Folge hat der Spieler gerufen – und: auch die, die gleich kommt? */
  streak = 0;
  private called = false;

  /** Sekunden seit Beginn der Welle */
  private waveT = 0;
  private plan = W.wavePlan(1);
  /** Kontingent der Welle und was davon noch kommt (in Kosten der Brut) */
  private total = 0;
  left = 0;
  /** ... und so viel darf es noch wachsen, weil der Spieler schnell räumt (siehe EAGER) */
  private growth = 0;
  /** ... und so viel Gefolge bringt der Fürst noch mit */
  private escortLeft = 0;
  /** 0..1: so viel der Welle ist gefallen (läuft nie zurück) */
  progress = 0;
  /** der wievielte Schub läuft – und > 0: das Tal danach */
  surge = 0;
  gapT = 0;
  /** Sekunden, seit der Nachschub versiegt ist, und seit zuletzt etwas gefallen ist */
  private dryT = 0;
  private stallT = 0;
  private killsWas = 0;
  /** Sekunden, die schon niemand mehr steht */
  private emptyT = 0;

  /** Nachschub: der Vorrat (in Kosten der Brut) und > 0: Pause bis zum nächsten Auftritt */
  budget = 0;
  private spawnT = 0;
  /** Tempo der Brut: wächst mit Welle und Zorn */
  speedMul = 1;
  /** s, die der Nachschub schon auf Abgehängte wartet */
  private astrayT = 0;
  /** Was gerade lebt: Köpfe, belegter Platz (siehe HEADS_MAX) und Kosten – ohne den Langfinger */
  alive = 0;
  heads = 0;
  private field = 0;
  /** Turm: so viele Posten ahnen noch nichts – und was sie kosten; sie stehen nicht im Gedränge */
  posted = 0;
  private postedCost = 0;
  /** Turm: so lange (s) ist außer ahnungslosen Posten niemand mehr übrig */
  private quietT = 0;
  /** Druck auf den Spieler und seine Grenze, wie der Regisseur sie zuletzt gemessen hat (für die Auswertung) */
  press = 0;
  pressCap = 0;
  /**
   * Was den Nachschub zuletzt aufgehalten hat (für die Auswertung): 0 nichts, 1 Druck, 2 Feld, 3 auf dem
   * Weg, 4 Abgehängte, 5 kein Platz, 6 Vorrat leer, 7 keine Pforte recht, 8 Ruhe (Pause, Auftakt, Tal, Ausklang)
   */
  hold = 0;

  /** > 0: der Fürst ist angekündigt und erscheint gleich */
  bossIn = 0;
  /** In dieser Welle war der Fürst schon an der Reihe (oder sie hat keinen) */
  private lordDone = true;
  private lastMut: MutId | null = null;
  /** alle Vorzeichen der Partie, in der Reihenfolge ihres Auftretens (für die Auswertung) */
  mutLog: MutId[] = [];
  /** > 0: gleich liegt eine Sonderwaffe bereit */
  private armIn = 0;

  /** Zum Testen: nur diese Art kommt als Nachschub – bzw. diese Arten kommen gar nicht */
  only: EType | null = null;
  readonly banned = new Set<EType>();
  /** Zum Testen: die Regie rührt sich nicht – keine Wellen, kein Nachschub */
  off = false;

  constructor(private readonly g: Game) {}

  /** Pause zwischen zwei Wellen? */
  get resting(): boolean {
    return this.phase === 'rest' && !this.off;
  }

  /**
   * Hier gibt es gerade nichts zu töten: Pause, Auftakt, oder es steht niemand mehr. So lange hält sich, was sonst
   * abläuft – Rausch, Kern, Kraftgaben.
   */
  get idle(): boolean {
    return !this.off && (this.phase !== 'fight' || this.alive === 0);
  }

  /** So viel mehr sind alle Punkte durch die Rufserie wert (0 … STREAK_MAX) */
  get streakBonus(): number {
    return Math.min(W.STREAK_MAX, W.STREAK_SCORE * this.streak);
  }

  /** Die Ereignisse der Arena (Front, Funkensturm, Abriegelung …) ruhen: Pause, oder ein Fürst kommt bzw. wütet */
  get hush(): boolean {
    return this.resting || this.bossIn > 0 || this.g.boss !== null;
  }

  /** Der Nachschub ist versiegt und nur noch eine Handvoll übrig: so viele – sonst 0 */
  get lastFew(): number {
    return this.phase === 'fight' && !this.off && this.left <= 0 && this.lordDone && !this.g.boss && this.bossIn <= 0 && this.alive <= W.LAST_FEW ? this.alive : 0;
  }

  /** So viele Schübe hat die Welle, und wo (0..1) der nächste beginnt – für die Leiste im HUD */
  get marks(): number[] {
    let at = 0;
    return W.SHAPES[this.plan.shape].slice(0, -1).map((s) => (at += s.share));
  }

  /** Endet diese Welle mit einem Fürsten? */
  static lordWave(wave: number): boolean {
    return wave > 0 && wave % W.LORD_EVERY === 0;
  }

  /** 0..1: wie weitläufig die Arena ist (siehe WIDE) – je Welle neu, denn Siegel geben Teile erst nach und nach frei */
  wide = 0;

  /** So viel Platz hat die Brut in dieser Arena (siehe HEADS_MAX) */
  get crowd(): number {
    return W.HEADS_MAX * this.g.diff.flow * (1 + W.WIDE.heads * this.wide);
  }

  /** So viel Platz ist noch, bis die Arena voll ist */
  get free(): number {
    let used = 0;
    for (const e of this.g.enemies) if (e.state !== S_DYING && !e.post) used += W.HEAD_OF[e.type] ?? 1;
    // (für das, was gleich aus einem Gallert schlüpft, bleibt Platz)
    for (const t of this.g.foot.hatching) used += 2 * (W.HEAD_OF[t] ?? 1);
    return this.crowd - used;
  }

  /** So viele von `n` dieser Art passen noch hinein – für alles, was ohne die Regie entsteht (Beschworene, Brut aus Malen) */
  fit(type: EType, n: number): number {
    return this.off ? n : Math.max(0, Math.min(n, Math.floor(this.free / (W.HEAD_OF[type] ?? 1))));
  }

  /** Brut ist angetreten: ihr Preis geht vom Vorrat ab und vom Kontingent der Welle – oder, steht der Fürst, von seinem Gefolge. */
  spend(cost: number): void {
    this.budget = Math.max(-12, this.budget - cost);
    if (this.g.boss || this.bossIn > 0) this.escortLeft -= cost;
    else this.left = Math.max(0, this.left - cost);
  }

  /** Die Gruft hat ein abgehängtes Monster zurückgeholt: es tritt noch einmal an. */
  refund(cost: number): void {
    this.budget += cost;
    if (this.g.boss) this.escortLeft += cost;
    else if (this.phase === 'fight' && this.bossIn <= 0) this.left += cost;
  }

  update(dt: number): void {
    const g = this.g;
    if (this.off) {
      this.hold = 8;
      return;
    }
    this.count();
    if (g.arena.gates.length > 0 && !g.arena.sealed) g.gates.direct();
    if (this.phase === 'rest') {
      this.hold = 8;
      this.rest(dt);
      return;
    }
    this.waveT += dt;
    if (this.phase === 'herald' && (this.waveT >= W.HERALD_TIME || this.alive > 0)) this.phase = 'fight';
    this.extras(dt);
    g.rifts.update(dt);
    if (this.phase === 'herald') {
      this.hold = 8;
      return;
    }
    this.progress = Math.max(this.progress, Math.min(1, 1 - (this.left + this.field + this.postedCost) / Math.max(1, this.total)));
    if (this.left <= 0) {
      this.dryT += dt;
      this.finale(dt);
      if (this.phase !== 'fight') return;
    } else this.dryT = 0;
    this.supply(dt);
  }

  /** Zählt, was lebt: Köpfe, Platz, Kosten – und was davon dem Spieler auf den Fersen ist. */
  private count(): void {
    const g = this.g;
    this.alive = this.heads = this.field = this.press = this.posted = this.postedCost = 0;
    for (const e of g.enemies) {
      if (e.state === S_DYING || e.type === 'thief') continue;
      this.alive++;
      if (e.post) {
        // (wer noch auf Posten steht, kämpft nicht mit: er zählt weder zum Gedränge noch zum Druck)
        this.posted++;
        this.postedCost += e.def.cost;
        continue;
      }
      this.heads += W.HEAD_OF[e.type] ?? 1;
      this.field += e.def.cost;
      if (e.track <= TRACK_LOST && Math.hypot(e.x - g.x, e.z - g.z) < W.PRESS_R) this.press += e.def.cost;
    }
  }

  /** Was neben dem Nachschub an der Reihe ist: Sonderwaffe, Rotten, Langfinger, der angekündigte Fürst. */
  private extras(dt: number): void {
    const g = this.g;
    if (this.armIn > 0) {
      this.armIn -= dt;
      if (this.armIn <= 0) g.arms.spawn();
    }
    const lord = g.boss !== null || this.bossIn > 0;
    if (g.squads.due > 0) {
      g.squads.due -= dt;
      // im Tal und solange ein Fürst wütet, wartet die Rotte vor der Tür; ist kein Platz, stockt so lange der übrige Nachschub
      if (g.squads.due <= 0) {
        if (lord || this.gapT > 0 || this.free < W.SQUAD_ROOM || !g.squads.send()) g.squads.due = 0.25;
        else g.squads.due = --g.squads.left > 0 ? rand(...W.SQUAD_PAUSE.next) : 0;
      }
      // ist das Kontingent verbraucht, kommt keine mehr
      if (this.left <= 0) g.squads.due = g.squads.left = 0;
    }
    if (g.thief.due > 0) {
      g.thief.due -= dt;
      if (g.thief.due <= 0 && !lord && !this.banned.has('thief')) g.thief.appear();
    }
    if (this.bossIn > 0) {
      this.bossIn -= dt;
      if (this.bossIn <= 0) g.lord.appear();
    }
  }

  /** Ausklang: der Nachschub ist versiegt. Der Fürst erwacht – oder, wenn auch der Letzte gefallen ist, ist die Welle geschafft. */
  private finale(dt: number): void {
    const g = this.g;
    if (!this.lordDone) {
      if (this.heads <= W.LORD_HEADS || (this.dryT > W.LORD_WAIT && this.free >= 1)) {
        this.heraldBoss();
        // eine Stärkung vor dem Kampf
        g.waveReward(false, W.LORD_HEARTS);
      }
      return;
    }
    if (g.boss || this.bossIn > 0) return;
    if (this.alive === 0) {
      // (was eben zerplatzt ist, kann noch schlüpfen)
      if (!g.foot.hatching.length) this.clear();
      return;
    }
    if (this.posted > 0) {
      // Turm: nur noch Posten übrig, die nichts ahnen – nach einer Weile machen sie sich selbst auf die Suche
      this.quietT = this.alive === this.posted ? this.quietT + dt : 0;
      if (this.quietT > POSTS_SEEK) {
        this.quietT = 0;
        g.gang.rouse();
        g.popup = 'SIE SUCHEN DICH!';
        g.popupCol = BLOOD;
        g.popupT = 2;
      }
      return;
    }
    if (g.kills !== this.killsWas || this.alive > W.LAST_FEW) this.stallT = 0;
    else this.stallT += dt;
    this.killsWas = g.kills;
    if (this.lastFew) for (const e of g.enemies) e.track = Math.min(e.track, 0);
    if (this.stallT > W.LAST_FETCH) this.fetch();
  }

  /** Die Letzten lassen sich nicht blicken: wer außer Sicht ist, tritt an einer Pforte beim Spieler neu an. */
  private fetch(): void {
    const g = this.g;
    this.stallT = 0;
    for (const e of g.enemies) {
      if ((e.state !== S_CHASE && e.state !== S_DOWN) || e.type === 'thief' || e.post) continue;
      if (Math.hypot(e.x - g.x, e.z - g.z) < 12 && g.arena.los(e.x, e.z, g.x, g.z, g.arena.shot)) continue;
      const p = e.type === 'bat' ? g.bat.swoopIn() : g.rifts.entry(true)!;
      e.x = p.x;
      e.z = p.z;
      e.y = g.arena.groundAt(p.x, p.z);
      e.vx = e.vy = e.vz = e.kx = e.kz = 0;
      e.state = S_SPAWN;
      e.t = 0;
      e.spawnT = SPAWN_TIME;
    }
  }

  /** Der laufende Schub ist verbraucht: der nächste beginnt – mit einem Tal davor, neuer Beute und frischen Siegeln. */
  private nextSurge(): void {
    const g = this.g;
    const surges = W.SHAPES[this.plan.shape];
    this.gapT = surges[this.surge].gap;
    this.surge++;
    this.pactBrutes();
    this.budget = Math.min(this.budget, 0);
    // aus neuer Richtung: eine der Pforten zieht um
    if (g.rifts.list.length) g.rifts.list[this.surge % g.rifts.list.length].life = 0;
    if (!g.coreWaiting) {
      const core = g.altarCore();
      g.popup = g.tower.on ? 'KERN AM DEPOT!' : 'KERN AM ALTAR!';
      g.popupCol = core.col;
      g.popupT = 1.8;
    }
    g.wards = Math.max(g.wards, g.perks.ward);
    if (this.surge === 1 && !g.arms.none && g.wave >= W.ARM_MID_FROM) this.armIn = W.ARM_DELAY;
    if (g.arena.gates.length > 0 && !g.arena.sealed) g.gates.shift();
  }

  /** Füttert die Arena mit Nachschub, solange das Kontingent reicht, Platz ist und der Spieler Luft hat. */
  private supply(dt: number): void {
    const g = this.g;
    const D = g.diff;
    const w = g.wave;
    const lord = g.boss !== null || this.bossIn > 0;
    // Turm: solange kein Posten Alarm geschlagen hat, rückt niemand nach
    if (g.tower.on && !g.tower.alarm) {
      this.hold = 8;
      return;
    }
    // (steht ein Fürst, zieht sein Gefolge ein – es zählt nicht zum Kontingent; nach seinem Banner erst mit ihm)
    if (g.boss ? g.boss.state === S_DYING || this.escortLeft <= 0 : this.left <= 0) {
      this.hold = 8;
      return;
    }
    const surges = W.SHAPES[this.plan.shape];
    if (!lord) {
      let at = 0;
      for (let i = 0; i <= this.surge; i++) at += surges[i].share;
      if (this.surge < surges.length - 1 && this.total - this.left >= at * this.total) this.nextSurge();
    }
    if (this.gapT > 0) {
      // das Tal: Zeit, aufzuräumen – ist alles gefallen, geht es früher weiter
      this.gapT -= dt * (this.alive - this.posted === 0 ? 1.5 : 1);
      this.hold = 8;
      return;
    }
    const escort = Math.min(W.ESCORT.max, W.ESCORT.share + W.ESCORT.step * Math.max(0, g.lord.count - 1));
    const room = this.crowd * (g.boss ? escort : this.plan.room);
    const mutK = (g.mutator && W.MUT_FLOW[g.mutator]) || 1;
    const flow =
      this.plan.rate * (g.pact.load.pace ?? 1) * (g.boss ? escort : surges[this.surge].pace) * mutK * (1 + Math.min(WRATH_FLOW_MAX, WRATH_FLOW * g.wrath)) * D.flow;
    // wer schnell räumt, bekommt mehr und schneller – und die Welle wächst um das, was so dazukommt
    // (kurz vor einer Rotte nicht: sie braucht Platz)
    const soon = g.squads.left > 0 && g.squads.due > 0 && g.squads.due < W.EAGER.squad;
    const lack = lord || soon || g.hp < g.maxHp * W.EAGER.hp ? 0 : Math.max(0, 1 - this.heads / (room * W.EAGER.below));
    const extra = flow * (W.EAGER.max - 1) * lack * dt;
    const stock = Math.min(W.STOCK.max, W.STOCK.base + W.STOCK.wave * w);
    if (this.budget < stock) {
      const usual = Math.min(stock, this.budget + flow * dt);
      this.budget = Math.min(stock, usual + extra);
      const more = Math.min(this.growth, this.budget - usual);
      this.growth -= more;
      this.left += more;
      this.total += more;
    }
    this.spawnT -= dt;
    this.emptyT = this.alive - this.posted === 0 ? this.emptyT + dt : 0;
    const P = W.PRESS;
    const cap =
      Math.min(P.max, P.base + P.wave * Math.min(w, P.knee) + P.late * D.ramp * Math.max(0, w - P.knee) + Math.min(WRATH_PRESS_MAX, WRATH_PRESS * g.wrath)) *
      (g.boss ? Math.min(1, W.ESCORT.press + W.ESCORT.pressStep * Math.max(0, w - W.ESCORT.pressFrom)) : 1) *
      (mutK > 1 ? 1.3 : 1) *
      D.flow;
    this.pressCap = cap;
    // (in weiten Arenen darf insgesamt mehr unterwegs sein – aber nicht mehr zugleich am Spieler)
    const roomy = 1 + W.WIDE.heads * this.wide;
    // Abgehängte halten den Nachschub auf – aber nur eine Weile: wer sich bloß versteckt und die
    // Verirrten im Kreis führt, bekommt nach ein paar Sekunden trotzdem wieder Besuch.
    let astray = 0;
    for (const e of g.enemies) if (e.state !== S_DYING && e.track > TRACK_LOST) astray += e.def.cost;
    const strayed = astray > this.field * W.LOST_HOLD;
    this.astrayT = strayed ? this.astrayT + dt : Math.max(0, this.astrayT - dt * 0.5);
    // steht niemand mehr, wartet niemand auf den Vorrat
    const empty = this.emptyT > W.EMPTY_WAIT;
    if (this.spawnT > 0 && !empty) return;
    // (frisch gezählt: eben kann eine Rotte eingezogen sein)
    const space = this.free - Math.max(0, this.crowd - room);
    const squad = g.squads.left > 0 && g.squads.due > 0 && g.squads.due <= 0.25;
    this.hold =
      this.press >= cap
        ? 1
        : this.field >= cap * W.FIELD_PER_PRESS * roomy
          ? 2
          : this.field - this.press >= cap * W.ROUTE_PER_PRESS * roomy
            ? 3
            : strayed && this.astrayT < W.LOST_HOLD_MAX
              ? 4
              : space < 1 || squad
                ? 5
                : 0;
    if (this.hold) {
      this.spawnT = 0.15;
      return;
    }

    const type = this.pickType();
    // (ein großer Gallert braucht mehr als einen Platz: passt er nicht, ist gleich ein anderer an der Reihe)
    if ((W.HEAD_OF[type] ?? 1) > space && !empty) {
      this.hold = 5;
      this.spawnT = 0.15;
      return;
    }
    // Irrlichter, Wichte und Blutschwingen kommen im Rudel – so viele, wie noch hineinpassen
    const n = Math.min(this.packOf(type), Math.max(1, Math.floor(space / (W.HEAD_OF[type] ?? 1))));
    // (die Dreierrotte des Pulverfasses gibt es zum Preis von zweien)
    const cost = ENEMIES[type].cost * (type === 'bloater' && n > 2 ? 2 : n);
    // (liegen gerade alle Pforten zu fern, wartet der Nachschub, bis eine nachgerückt ist – der
    // Schwarm braucht keine Pforte: er kommt von oben)
    const p = this.budget >= cost || empty ? (type === 'bat' ? g.bat.swoopIn() : g.rifts.entry(false)) : null;
    if (p) {
      this.spawnPack(type, n, p);
      this.spend(cost);
      this.emptyT = 0;
      // im Takt, nicht im Schwall: auch ein voller Vorrat kommt Stück für Stück
      this.spawnT = rand(0.2, 0.7) / (1 + Math.min(1, 0.05 * w));
      // (Wichte und Feuerteufel sind Beigabe: nach ihnen geht es fast ohne Pause weiter – außer es
      // kommt zum Testen ohnehin nichts anderes)
      if (!this.only && (type === 'imp' || type === 'pyro')) this.spawnT *= FODDER_BEAT;
    } else {
      this.hold = this.budget >= cost || empty ? 7 : 6;
      this.spawnT = 0.15;
    }
  }

  /** Die nächste Welle beginnt: Kontingent, Banner, Vorzeichen; dazu stellt sie Sonderwaffe, Langfinger und Rotten. */
  private startWave(): void {
    const g = this.g;
    if (g.tower.floor) {
      this.startFloor(g.tower.floor);
      return;
    }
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
    g.pact.begin();
    this.wide = W.wideOf(g.arena.openCells.length);
    this.plan = W.wavePlan(g.wave, g.diff.ramp);
    this.phase = 'herald';
    this.waveT = this.dryT = this.stallT = this.emptyT = this.astrayT = this.gapT = this.callT = this.restT = 0;
    this.surge = this.progress = this.spawnT = 0;
    this.lordDone = !Director.lordWave(g.wave);
    this.speedMul = (1 + Math.min(W.SPEED_MAX, (Math.min(g.wave, W.SPEED_KNEE) - 1) * W.SPEED + Math.max(0, g.wave - W.SPEED_KNEE) * W.SPEED_LATE) + Math.min(WRATH_SPEED_MAX, WRATH_SPEED * g.wrath)) * g.diff.speed * (g.pact.load.speed ?? 1);
    g.banner = 'WELLE ' + g.wave;
    g.bannerCol = WHITE;
    g.bannerSub = this.lordDone ? '' : 'AN IHREM ENDE WARTET ' + g.lord.name;
    g.bannerSubCol = BLOOD;
    g.bannerT = 2.6;
    const def = g.arena.def;
    if (g.wave === 1 && def.tip) {
      // was an dieser Arena anders ist, steht gleich unter der ersten Welle
      g.bannerSub = def.tip;
      g.bannerSubCol = def.tipCol ?? WHITE;
      g.bannerT = 4.5;
    }
    if (g.wave > 1) g.sfx.wave();
    // Schutzsiegel laden sich mit jedem Schub neu – aufgesammelte bleiben
    g.wards = Math.max(g.wards, g.perks.ward);
    this.armIn = !g.arms.none && g.wave >= W.ARM_FROM ? W.ARM_DELAY : 0;
    // jede dritte Welle steht unter einem Vorzeichen
    const mut = g.wave % W.MUT_EVERY === 0 ? this.pickMutator() : null;
    this.setMutator(mut);
    this.total = this.left = this.plan.cost * g.diff.flow * ((mut && W.MUT_FLOW[mut]) || 1) * (g.pact.load.flow ?? 1);
    this.growth = this.total * W.EAGER.grow;
    this.escortLeft = this.total * W.ESCORT.cost;
    this.budget = 1 + 0.25 * g.wave;
    if (g.wave >= 7 && g.wave % 3 === 1) {
      this.spawnPack('brute', 1, g.rifts.entry(true)!);
      this.spend(ENEMIES.brute.cost);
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
    if (mut !== 'swarm' && mut !== 'powder' && !this.only) g.squads.left = W.SQUADS_AT.filter((w) => g.wave >= w).length;
    if (g.squads.left > 0) g.squads.due = rand(...W.SQUAD_PAUSE.first);
  }

  /**
   * Turm: die nächste Welle der Etage. Ihr Kontingent ist die Verstärkung, die nachrückt; die Posten
   * stehen schon da (mechanics/tower.ts) und zählen für die Leiste mit. Kein Fürst, kein Vorzeichen, keine
   * Rotten, kein Pakt – aber so schnell und so dicht wie die Welle, die `grade` nennt.
   */
  private startFloor(f: FloorDef): void {
    const g = this.g;
    const n = g.tower.nextWave();
    const w = f.waves[n];
    g.wave = w.grade;
    this.called = false;
    this.wide = W.wideOf(g.arena.openCells.length);
    this.plan = w.plan;
    this.phase = 'herald';
    this.waveT = this.dryT = this.stallT = this.emptyT = this.astrayT = this.gapT = this.callT = this.restT = this.quietT = 0;
    this.surge = this.progress = this.spawnT = 0;
    this.lordDone = true;
    this.speedMul = (1 + Math.min(W.SPEED_MAX, (Math.min(g.wave, W.SPEED_KNEE) - 1) * W.SPEED + Math.max(0, g.wave - W.SPEED_KNEE) * W.SPEED_LATE)) * g.diff.speed;
    const def = g.arena.def;
    g.banner = n === 0 ? floorName(f.no) + ': ' + def.name : 'WELLE ' + (n + 1) + ' VON ' + f.waves.length;
    g.bannerCol = WHITE;
    g.bannerSub = (n === 0 ? def.tip : w.tip) ?? '';
    g.bannerSubCol = def.tipCol ?? WHITE;
    g.bannerT = n === 0 ? 4.5 : 3.4;
    if (n > 0) g.sfx.wave();
    g.wards = Math.max(g.wards, g.perks.ward);
    this.armIn = g.arms.none ? 0 : W.ARM_DELAY;
    this.setMutator(null);
    this.left = w.plan.cost * g.diff.flow;
    this.total = this.left;
    for (const e of g.enemies) if (e.post && e.state !== S_DYING) this.total += e.def.cost;
    this.growth = this.escortLeft = 0;
    this.budget = 1 + 0.25 * g.wave;
    g.thief.due = g.squads.due = g.squads.left = 0;
    // am Depot liegt von Anfang an ein Kern bereit
    if (!g.coreWaiting) g.altarCore();
  }

  /** Der Pakt der Kolosse: sie kommen zu jedem Schub obendrauf (nicht aus dem Kontingent), so viele hineinpassen. */
  private pactBrutes(): void {
    const n = this.fit('brute', this.g.pact.load.brutes ?? 0);
    for (let i = 0; i < n; i++) this.spawnPack('brute', 1, this.g.rifts.entry(true)!);
  }

  /** Der Fürst ist gefallen und mit ihm seine Brut: von dieser Welle kommt nichts mehr. */
  lordFell(): void {
    this.left = 0;
    this.lordDone = true;
    this.budget = Math.min(this.budget, 0);
  }

  /** Geschafft: das Unwetter legt sich, die Belohnung kommt, die Pause beginnt. */
  private clear(): void {
    const g = this.g;
    if (g.tower.on) {
      // Turm: eine kurze Atempause bis zur nächsten Welle – nach der letzten ist die Etage gesichert, und der
      // Aufzug gibt die Fahrt frei
      this.phase = 'rest';
      this.progress = 1;
      this.armIn = this.budget = 0;
      g.cleared = Math.max(g.cleared, g.wave);
      g.settleArena();
      this.restT = g.tower.waveDone();
      return;
    }
    const lord = Director.lordWave(g.wave);
    this.phase = 'rest';
    this.restT = lord ? W.REST_TIME_LORD : W.REST_TIME;
    this.restAge = this.callT = 0;
    this.progress = 1;
    this.armIn = this.budget = 0;
    g.cleared = Math.max(g.cleared, g.wave);
    g.squads.due = g.squads.left = g.thief.due = 0;
    // (Goldrausch, Finsternis und die übrigen enden mit ihrer Welle)
    this.setMutator(null);
    g.rifts.list.length = 0;
    g.settleArena();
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
      g.bannerSub = 'PAKT ERFÜLLT - DEIN LOHN: ' + Pact.wage(deal);
      g.bannerSubCol = GOLD;
    }
  }

  /** Pause: die Uhr läuft ab – oder der Spieler bleibt am Altar stehen und ruft die nächste Welle selbst. */
  private rest(dt: number): void {
    const g = this.g;
    if (g.tower.on) {
      // Turm: die Etage beginnt sofort; zwischen ihren Wellen läuft eine kurze Pause – sie steht, solange der
      // Weg zur nächsten noch verriegelt ist (Schlüsselkarte)
      if (g.tower.secured || g.tower.goal) return;
      this.restT -= dt;
      if (this.restT <= 0) this.startWave();
      return;
    }
    this.restAge += dt;
    // (solange die Wahl eines Segens oder Pakts aussteht, wartet die nächste Welle)
    if (g.choiceT > 0 || g.pact.offer) return;
    if (this.restT > W.CALL_LEAD && g.wave > 0) {
      const al = g.arena.def.altar;
      if (this.restAge > W.CALL_AFTER && Math.hypot(g.x - al.x, g.z - al.z) < W.CALL_REACH) {
        this.callT += dt;
        // der Altar bietet erst einen Pakt an; mit der Wahl ist die Welle gerufen
        if (this.callT >= W.CALL_HOLD && !g.pact.propose()) this.call();
      } else this.callT = Math.max(0, this.callT - dt * 2);
    } else this.callT = 0;
    this.restT -= dt;
    if (this.restT <= 0) this.startWave();
  }

  /** Der Spieler wartet nicht: die nächste Welle kommt gleich – und was an Pause übrig war, gibt Punkte. */
  call(): void {
    const g = this.g;
    this.called = true;
    this.streak++;
    const bonus = Math.round((this.restT - W.CALL_LEAD) * W.CALL_SCORE * g.greed);
    this.restT = W.CALL_LEAD;
    this.callT = 0;
    this.calls++;
    g.score += bonus;
    g.popup = (this.streak > 1 ? 'RUFSERIE X' + this.streak : 'WELLE GERUFEN') + '! +' + bonus;
    g.popupCol = WHITE;
    g.popupT = 1.8;
    g.sfx.wave();
  }

  /** So viele dieser Art treten auf einmal an */
  private packOf(type: EType): number {
    const mut = this.g.mutator;
    return type === 'skull' ? (mut === 'swarm' ? 6 : 4) : type === 'imp' ? IMP_PACK : type === 'bat' ? BAT_PACK : type === 'bloater' && mut === 'powder' ? POWDER_PACK : 1;
  }

  private spawnPack(type: EType, n: number, p: { x: number; z: number }): void {
    const g = this.g;
    const bat = type === 'bat';
    for (let i = 0; i < n; i++) {
      let x = p.x,
        z = p.z;
      if (i > 0) {
        // (der Schwarm erscheint locker verteilt – aber nicht in der Mauer)
        const far = bat ? 1.3 : 0.3;
        x += rand(-far, far);
        z += rand(-far, far);
        if (bat && g.arena.collides(x, z, 0.3)) {
          x = p.x;
          z = p.z;
        }
      }
      const e = g.brood.spawn(type, x, z);
      // (Wichte purzeln einer nach dem anderen aus der Pforte, Blutschwingen fallen nacheinander ein)
      if (type === 'imp') e.spawnT = SPAWN_TIME + i * 0.1;
      else if (bat) e.spawnT = SPAWN_TIME + i * 0.09;
      // der Zorn der Gruft zeichnet einen Teil des Nachschubs
      if (Math.random() < g.markChance) g.brood.brand(e);
    }
  }

  private pickType(): EType {
    const g = this.g;
    // (in härteren Arenen kommen die gefährlichen Arten früher)
    const w = g.wave + g.diff.early;
    if (this.only) return this.only;
    const cast = g.tower.cast;
    if (cast) {
      // Turm: die Besetzung der Etage – von jeder Art nie mehr als ihr Höchstmaß zugleich
      let sum = 0;
      const fits = cast.filter((c) => g.enemies.reduce((n, e) => n + (e.type === c.type && e.state !== S_DYING ? 1 : 0), 0) < c.max && !this.banned.has(c.type));
      for (const c of fits) sum += c.weight;
      let r = Math.random() * sum;
      for (const c of fits) {
        r -= c.weight;
        if (r <= 0) return c.type;
      }
      return cast[0].type;
    }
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
    if (w >= 4 && has('slime') < Math.min(4, 1 + w / 5)) opts.push(['slime', 0.9]);
    if (w >= 5 && has('wraith') < Math.min(5, 1 + w / 4)) opts.push(['wraith', 0.9 + w * 0.04]);
    if (w >= 6 && has('brute') < 1 + w / 6) opts.push(['brute', 0.3 + w * 0.03]);
    if (w >= 6 && has('toad') < Math.min(3, 1 + w / 7)) opts.push(['toad', 0.8 + w * 0.03]);
    if (w >= 7 && has('ringer') < (w >= 12 ? 2 : 1)) opts.push(['ringer', 0.5]);
    // das Grauen: erst die Wiedergänger, dann nach und nach, was schlimmer ist
    if (w >= 5 && has('revenant') < Math.min(5, 1 + w / 4)) opts.push(['revenant', 1.1 + w * 0.03]);
    if (w >= 7 && has('alb') < Math.min(4, 2 + Math.floor((w - 6) / 6))) opts.push(['alb', 0.8 + w * 0.03]);
    if (w >= 8 && has('basilisk') < (w >= 14 ? 2 : 1)) opts.push(['basilisk', 0.6 + w * 0.02]);
    if (w >= 9 && has('banshee') < (w >= 15 ? 2 : 1)) opts.push(['banshee', 0.55]);
    if (w >= 10 && has('flayer') < (w >= 18 ? 2 : 1)) opts.push(['flayer', 0.3 + w * 0.015]);
    // die Wichte: Kanonenfutter im Rudel – und die Feuerteufel, die aus der zweiten Reihe werfen
    if (w >= 2 && has('imp') < 12) opts.push(['imp', 1.7]);
    if (w >= 4 && has('pyro') < Math.min(5, 1 + w / 3)) opts.push(['pyro', 1 + w * 0.05]);
    // der Schwarm: Blutschwingen – ein neuer erst, wenn vom letzten kaum noch welche kreisen
    if (w >= BAT_FROM && has('bat') < Math.min(8, 2 + w / 3)) opts.push(['bat', 0.9 + w * 0.03]);
    // manche Arenen mischen anders, z. B. mehr Flieger, wo Läufer Umwege machen müssen
    const mix = g.arena.def.mix;
    if (mix) for (const o of opts) o[1] *= mix[o[0]] ?? 1;
    if (this.banned.size) for (const o of opts) if (this.banned.has(o[0])) o[1] = 0;
    let sum = 0;
    for (const o of opts) sum += o[1];
    let r = Math.random() * sum;
    for (const o of opts) {
      r -= o[1];
      if (r <= 0) return o[0];
    }
    return 'grunt';
  }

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
      for (const e of g.enemies) if (e.type !== 'lord') e.hp = Math.min(e.hp, e.type === 'brute' || e.type === 'flayer' ? Math.ceil(e.def.hp / 5) : e.type === 'thief' ? 3 : 1);
    }
  }

  /** Kündigt den Fürsten an: Banner, Glocke, der Mond färbt sich rot. Kurz darauf erscheint er. */
  heraldBoss(): void {
    const g = this.g;
    this.lordDone = true;
    this.bossIn = W.LORD_DELAY;
    g.banner = 'BLUTMOND';
    g.bannerCol = BLOOD;
    g.bannerSub = g.lord.name + ' ERWACHT';
    g.bannerSubCol = BLOOD;
    g.bannerT = 4;
    g.sfx.bossWarn();
  }
}
