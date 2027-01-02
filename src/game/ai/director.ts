// Die Regie: eine Partie ist eine Folge von Wellen, und jede ist ein Level mit Anfang und Ende.
//
//   Auftakt (Banner) → Schübe mit Tälern dazwischen → Ausklang: nichts kommt mehr nach → (jede vierte: der Fürst)
//   → der Letzte fällt: GESCHAFFT, Belohnung → Pause → nächste Welle
//
// Die Regie führt durch eine Welle: wann Nachschub antritt, wie dicht, wann der Fürst an der
// Reihe ist, wann die Welle geschafft ist. Was in ihr steckt, sagen ihr die Regeln (Game.rules, rules/rules.ts): das
// Kontingent (nextWave ruft begin und fund), wer kommt (pick) und woher (entry), was dazugehört (during, surged), was
// es am Ende gibt (cleared) und was in der Pause geschieht (rest). Wie viel, wie schnell und wie lange: data/waves.ts.
//
// Welle und Vorzeichen selbst (g.wave, g.cleared, g.mutator) sind Stand der Partie und bleiben in Game, ebenso der
// Zorn (g.wrath, g.markChance): den braucht auch der Schaden.
import type { Game } from '../game';
import { rand } from '../../core/util';
import { BLOOD, S_CHASE, S_DOWN, S_DYING, S_SPAWN, SPAWN_TIME } from '../common';
import { ENEMIES, type EType } from '../data/enemies';
import * as W from '../data/waves';
import { BAT_PACK } from './bat';
import { TRACK_LOST } from './brood';
import { IMP_PACK } from './foot';

/**
 * Wichte und Feuerteufel sind Beigabe: ihr Auftritt verbraucht nur diesen Bruchteil des Takts, in dem der Regisseur
 * nachschiebt – sonst füllt das billige Kanonenfutter die Reihen langsamer wieder auf als ein Auftritt, der mehr kostet.
 */
const FODDER_BEAT = 0.25;
/** Ab so vielen Köpfen teilt sich ein Rudel auf zwei Pforten auf */
const PACK_SPLIT = 4;
/** So weit (m) steht ein Rudel auseinander, wenn es antritt */
const PACK_SPREAD = 1.2;
/** Pulverfass: Blählinge kommen zu dritt und platzen schon bei einem Streifschuss der Nachbarn */
const POWDER_PACK = 3;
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
  /** Pause: so lange noch */
  restT = 0;
  /** Ankunft: so lange (s) war es still, ehe die erste Welle begann (0: sie begann sofort) */
  lead = 0;

  /** so lange läuft die Welle schon (s) */
  waveT = 0;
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
  /** Die Welle hat eine Aufgabe (turm/auftrag.ts): so weit ist sie (0..1). Vorher ist die Welle nicht zu Ende, auch wenn gerade niemand mehr steht */
  ziel: number | null = null;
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
    // (in der Lüftung des Turms wird gekämpft, ohne dass eine Welle läuft)
    return !this.off && ((this.phase !== 'fight' && !this.g.turm?.lueftung.treibt) || this.alive === 0);
  }

  /** Die Ereignisse der Arena (Funkensturm, Nebelflut …) ruhen: Pause, oder ein Fürst kommt bzw. wütet */
  get hush(): boolean {
    // (im Deathmatch stört keiner)
    if (this.g.match) return true;
    return this.resting || this.bossIn > 0 || this.g.boss !== null;
  }

  /** Der Nachschub ist versiegt und nur noch eine Handvoll übrig: so viele – sonst 0 */
  get lastFew(): number {
    return this.phase === 'fight' && !this.off && this.left <= 0 && !this.offen && this.lordDone && !this.g.boss && this.bossIn <= 0 && this.alive <= W.LAST_FEW ? this.alive : 0;
  }

  /** Steht eine Aufgabe noch aus? */
  private get offen(): boolean {
    return this.ziel !== null && this.ziel < 1;
  }

  /** So viele Schübe hat die Welle, und wo (0..1) der nächste beginnt – für die Leiste im HUD */
  get marks(): number[] {
    if (this.ziel !== null) return [];
    let at = 0;
    return W.SHAPES[this.plan.shape].slice(0, -1).map((s) => (at += s.share));
  }

  /** 0..1: wie weitläufig die Arena ist (siehe WIDE) */
  wide = 0;

  /** So viel Platz hat die Brut in dieser Arena (siehe HEADS_MAX) */
  get crowd(): number {
    return W.HEADS_MAX * this.g.diff.flow * (1 + W.WIDE.heads * this.wide);
  }

  /** So viel Platz ist noch, bis die Arena voll ist */
  get free(): number {
    let used = 0;
    for (const e of this.g.enemies) if (e.state !== S_DYING) used += W.HEAD_OF[e.type] ?? 1;
    // (für die beiden, die gleich aus der Flasche eines Marodeurs kommen, bleibt Platz)
    used += this.g.marauder.hatching * (W.HEAD_OF.familiar ?? 1);
    return this.crowd - used;
  }

  /** So viele von `n` dieser Art passen noch hinein – für alles, was ohne die Regie entsteht (Beschworene, Brut aus Malen) */
  fit(type: EType, n: number): number {
    return this.off ? n : Math.max(0, Math.min(n, Math.floor(this.free / (W.HEAD_OF[type] ?? 1))));
  }

  // ---------------------------------------------------------------- Was die Regeln vorgeben

  /** Eine Welle beginnt: ihr Plan, und ob an ihrem Ende ein Fürst wartet. Danach gehört ihr noch ein Kontingent (fund). */
  begin(plan: W.WavePlan, lord: boolean): void {
    const g = this.g;
    this.wide = W.wideOf(g.arena.openCells.length);
    this.plan = plan;
    this.phase = 'herald';
    this.waveT = this.dryT = this.stallT = this.emptyT = this.astrayT = this.gapT = this.restT = 0;
    this.surge = this.progress = this.spawnT = 0;
    this.lordDone = !lord;
    this.ziel = null;
    this.speedMul = (1 + Math.min(W.SPEED_MAX, (Math.min(g.wave, W.SPEED_KNEE) - 1) * W.SPEED + Math.max(0, g.wave - W.SPEED_KNEE) * W.SPEED_LATE) + Math.min(WRATH_SPEED_MAX, WRATH_SPEED * g.wrath)) * g.diff.speed * (g.pact.load.speed ?? 1);
    // Schutzsiegel laden sich mit jedem Schub neu – aufgesammelte bleiben
    g.wards = Math.max(g.wards, g.perks.ward);
  }

  /**
   * Das Kontingent der Welle: so viel rückt nach – und so viel ist es für die Leiste insgesamt (mehr, wenn schon jemand
   * dasteht). grow, escort: um so viel darf es wachsen, wenn der Spieler schnell räumt, und so viel Gefolge hat der
   * Fürst (Anteile daran).
   */
  fund(cost: number, total = cost, grow = 0, escort = 0): void {
    this.left = cost;
    this.total = total;
    this.growth = total * grow;
    this.escortLeft = total * escort;
    this.budget = 1 + 0.25 * this.g.wave;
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
    if (g.arena.gates.length > 0) g.gates.direct();
    if (this.phase === 'rest') {
      this.hold = 8;
      if (!g.rules.rest(dt)) return;
      this.restT -= dt;
      if (this.restT <= 0) g.rules.nextWave();
      return;
    }
    this.waveT += dt;
    if (this.phase === 'herald' && (this.waveT >= W.HERALD_TIME || this.alive > 0)) this.phase = 'fight';
    if (this.bossIn > 0) {
      this.bossIn -= dt;
      if (this.bossIn <= 0) g.lord.appear();
    }
    g.rules.during(dt);
    if (this.phase === 'herald') {
      this.hold = 8;
      return;
    }
    this.progress = this.ziel ?? Math.max(this.progress, Math.min(1, 1 - (this.left + this.field) / Math.max(1, this.total)));
    if (this.left <= 0 && !this.offen) {
      this.dryT += dt;
      this.finale(dt);
      if (this.phase !== 'fight') return;
    } else this.dryT = 0;
    this.supply(dt);
  }

  /** Zählt, was lebt: Köpfe, Platz, Kosten – und was davon dem Spieler auf den Fersen ist. */
  private count(): void {
    const g = this.g;
    this.alive = this.heads = this.field = this.press = 0;
    for (const e of g.enemies) {
      if (e.state === S_DYING || e.type === 'thief') continue;
      // (auf den Jäger wartet keine Welle. Aber ist er am Spieler, zählt er für zwei, und die Regie schickt so lange weniger: turm/jaeger.ts)
      if (e.jagt) {
        if (Math.hypot(e.x - g.x, e.z - g.z) < W.PRESS_R) this.press += e.def.cost * 2;
        continue;
      }
      this.alive++;
      this.heads += W.HEAD_OF[e.type] ?? 1;
      this.field += e.def.cost;
      if (e.track <= TRACK_LOST && Math.hypot(e.x - g.x, e.z - g.z) < W.PRESS_R) this.press += e.def.cost;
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
      // (aus einer Flasche, die eben erst zerbricht, kommt noch etwas)
      if (!g.marauder.hatching) this.clear();
      return;
    }
    if (g.kills !== this.killsWas || this.alive > W.LAST_FEW) this.stallT = 0;
    else this.stallT += dt;
    this.killsWas = g.kills;
    if (this.lastFew) for (const e of g.enemies) e.track = Math.min(e.track, 0);
    if (this.stallT > W.LAST_FETCH) this.fetch();
  }

  /** Die Letzten lassen sich nicht blicken: wer außer Sicht ist, tritt beim Spieler neu an. */
  private fetch(): void {
    const g = this.g;
    this.stallT = 0;
    for (const e of g.enemies) {
      if ((e.state !== S_CHASE && e.state !== S_DOWN) || e.type === 'thief' || e.jagt) continue;
      if (Math.hypot(e.x - g.x, e.z - g.z) < 12 && g.arena.los(e.x, e.z, g.x, g.z, g.arena.shot)) continue;
      const p = e.type === 'bat' ? g.bat.swoopIn() : g.rules.entry(true)!;
      e.x = p.x;
      e.z = p.z;
      e.y = g.arena.hoverAt(p.x, p.z);
      e.vx = e.vy = e.vz = e.kx = e.kz = 0;
      e.state = S_SPAWN;
      e.t = 0;
      e.spawnT = SPAWN_TIME;
    }
  }

  /** Der laufende Schub ist verbraucht: der nächste beginnt – mit einem Tal davor und frischen Schutzsiegeln. */
  private nextSurge(): void {
    const g = this.g;
    const surges = W.SHAPES[this.plan.shape];
    this.gapT = surges[this.surge].gap;
    this.surge++;
    this.budget = Math.min(this.budget, 0);
    g.rules.surged(this.surge);
    g.wards = Math.max(g.wards, g.perks.ward);
    if (g.arena.gates.length > 0) g.gates.shift();
  }

  /** Füttert die Arena mit Nachschub, solange das Kontingent reicht, Platz ist und der Spieler Luft hat. */
  private supply(dt: number): void {
    const g = this.g;
    const D = g.diff;
    const w = g.wave;
    const lord = g.boss !== null || this.bossIn > 0;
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
      this.gapT -= dt * (this.alive === 0 ? 1.5 : 1);
      this.hold = 8;
      return;
    }
    const escort = Math.min(W.ESCORT.max, W.ESCORT.share + W.ESCORT.step * Math.max(0, g.lord.stufe - 1));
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
    this.emptyT = this.alive === 0 ? this.emptyT + dt : 0;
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

    const type = this.only ?? g.rules.pick();
    // (ein Marodeur braucht mehr als einen Platz: passt er nicht, ist gleich ein anderer an der Reihe)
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
    const p = this.budget >= cost || empty ? (type === 'bat' ? g.bat.swoopIn() : g.rules.entry(false)) : null;
    if (p) {
      // (der Schwarm bleibt beisammen: er fällt von oben ein)
      const side = n >= PACK_SPLIT && type !== 'bat' ? g.rules.entry(false) : null;
      const here = side ? Math.ceil(n / 2) : n;
      this.spawnPack(type, here, p);
      if (side) this.spawnPack(type, n - here, side);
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

  /** Der Fürst ist gefallen und mit ihm seine Brut: von dieser Welle kommt nichts mehr. */
  lordFell(): void {
    this.left = 0;
    this.lordDone = true;
    this.budget = Math.min(this.budget, 0);
  }

  /** Die Aufgabe ist erfüllt: Es kommt nichts mehr nach, was noch steht, muss fallen */
  genug(): void {
    this.ziel = 1;
    this.left = this.growth = 0;
    this.budget = Math.min(this.budget, 0);
  }
  /** ... oder nicht einmal das: Die Welle ist vorbei, auch wenn noch welche leben */
  bricht(): void {
    this.genug();
    if (this.phase !== 'rest') this.clear();
  }

  /** Geschafft: der Sturm legt sich, die Belohnung kommt, die Pause beginnt. */
  private clear(): void {
    const g = this.g;
    this.phase = 'rest';
    this.progress = 1;
    this.budget = 0;
    g.cleared = Math.max(g.cleared, g.wave);
    g.settleArena();
    this.restT = g.rules.cleared();
  }

  /** So viele dieser Art treten auf einmal an */
  private packOf(type: EType): number {
    const mut = this.g.mutator;
    return type === 'skull' ? (mut === 'swarm' ? 6 : 4) : type === 'imp' ? IMP_PACK : type === 'bat' ? BAT_PACK : type === 'bloater' && mut === 'powder' ? POWDER_PACK : 1;
  }

  /** n Stück einer Art treten an derselben Stelle an. */
  spawnPack(type: EType, n: number, p: { x: number; z: number }): void {
    const g = this.g;
    const bat = type === 'bat';
    for (let i = 0; i < n; i++) {
      let x = p.x,
        z = p.z;
      if (i > 0) {
        // (die Blählinge des Pulverfasses stehen dicht: einer soll alle mitreißen)
        const far = bat ? 1.3 : type === 'bloater' ? 0.3 : PACK_SPREAD;
        x += rand(-far, far);
        z += rand(-far, far);
        // wer neben der Pforte steht, darf nicht in der Mauer landen (wer auch nur ein Stück hineinragt, kommt nie wieder los), nicht dahinter
        // und nicht in der Glut
        if (g.arena.collides(x, z, Math.max(0.3, ENEMIES[type].radius * 0.8)) || (!bat && (g.arena.inPit(x, z) || !g.arena.los(x, z, p.x, p.z, g.arena.solid)))) {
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

  /** Kündigt den Fürsten an: Banner, Glocke, der Mond färbt sich rot. Kurz darauf erscheint er. */
  heraldBoss(): void {
    const g = this.g;
    this.lordDone = true;
    this.bossIn = W.LORD_DELAY;
    const t = g.turm?.auftritt.titel;
    if (t) g.notes.stage(t.text, 3.6, { look: 'glow', col: t.col, sub: g.lord.name + ' COMES OUT', subCol: t.col });
    else g.notes.stage('BLOOD MOON', 3.6, { look: 'blood', col: BLOOD, sub: g.lord.name + ' AWAKENS', subCol: BLOOD });
    g.sfx.bossWarn();
  }
}
