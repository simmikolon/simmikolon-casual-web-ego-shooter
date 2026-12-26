// Modus Turmsturm: der Weg durch eine Etage des Turms. Statt endloser Wellen gibt es eine Besatzung – Posten,
// die von Anfang an auf der Etage stehen (init), und Verstärkung, die in einer oder mehreren Wellen über die
// Treppenhäuser nachrückt (entry), sobald Alarm ist (raise). Ist die letzte Welle überstanden (waveDone), ist die
// Etage gesichert (secure): der Aufzug nach oben, bis dahin verriegelt, gibt die Fahrt frei. Wer einsteigt, fährt
// (update): die Tür schließt, in der Kabine wählt man eine Verstärkung – und die Hauptschleife lädt die nächste
// Etage (done).
//
// Flügel einer Etage können verriegelt sein (FloorDef.locks). Ihr Schloss geht auf (unlock), wenn eine Welle
// überstanden ist, wenn genug Gegner gefallen sind (fell) – oder wenn man die Schlüsselkarte, die der Letzte einer
// Welle fallen lässt, zur Tür bringt. Oder der Strom fällt aus (powerCut): dann liegt die Etage im Dunkeln, bis man
// am Sicherungskasten lange genug die Stellung gehalten hat (powerUp). Im Erdgeschoss versperrt das Sonnentor den Weg
// zu den Aufzügen: mehrere Lichtschalter sind umzulegen (leverStart, pull), jeder lässt einen Teil seiner Sonne leuchten.
// Im Grandhotel liegt der Weg unter Wasser: am Ventil lässt man das Schwimmbecken leerlaufen (pool.ts); im Hochbahnhof stellt
// man ein Signal und fährt mit dem Zug weiter (zug.ts). Erst wenn ein
// Schloss offen ist, stehen dort Posten, und erst dann zählt der Flügel für Wege, Beute und Verstärkung (Arena.lockDoor).
//
// Ihn hält das Regelwerk des Turms (rules/tower.ts: way), in den Arenen gibt es ihn nicht. Was in einer Welle kommt und
// wann die nächste beginnt, steht dort; wie sich die Bande verhält, in ai/gang.ts; die Etagen selbst in game/tower/.
import type { FloorDef, FuseDef, LeverDef, LeversDef, LockDef } from '../arena-def';
import type { Door } from '../arena';
import type { Game } from '../game';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { INTRO_TIME, S_CHASE, S_DYING, WHITE } from '../common';
import { above, FLOORS } from '../tower';
import type { EType } from '../data/enemies';
import { Basin } from './pool';
import { PINK, Rescue } from './rettung';
import { Train } from './zug';

/** so lange dauert die Fahrt nach oben (s) */
export const RIDE_TIME = 1.7;
/** der Schein am Aufzug: verriegelt, frei */
const LOCKED: RGB = [1, 0.16, 0.1];
export const OPEN: RGB = [0.3, 1, 0.5];
/** ... und die Schlüsselkarte, samt der Tür, zu der sie passt */
export const CARD: RGB = [1, 0.78, 0.25];
/** so nah an einem Treppenhaus (oder mit freier Sicht darauf) kommt dort gerade keine Verstärkung */
const ENTRY_NEAR = 6.5;
/** Atempause zwischen zwei Wellen einer Etage – und die kurze, nachdem die Schlüsselkarte ein Schloss geöffnet hat (s) */
const PAUSE = 6,
  PAUSE_CARD = 1.6,
  /** ... und die, in der man durch das leere Becken hinabsteigt */
  PAUSE_DIVE = 14;
/** so nah nimmt man die Karte auf, so nah an der Tür öffnet sie, und so nah an einer Tür sagt sie, was ihr fehlt */
const CARD_NEAR = 1.05,
  CARD_DOOR = 2.3,
  HINT_NEAR = 1.75;
/** so lange weist der Weg noch zu einer Tür, die eben aufgegangen ist (s) */
const LEAD_TIME = 14,
  /** ... durch ein leeres Becken ist er länger */
  LEAD_FAR = 60;
/** Sicherungskasten: so nah muss man stehen, so viel langsamer verfällt die Arbeit, und in diesem Abstand rücken Störenfriede an (s) */
const FUSE_NEAR = 1.35,
  FUSE_FADE = 0.22,
  FUSE_RAID = 1.5;
/** Lichtschalter: so nah muss man stehen, und so viel langsamer verfällt die Arbeit */
const LEVER_NEAR = 1.25,
  LEVER_FADE = 0.35;
/** so lange flackern die Leuchten, wenn der Strom ausfällt oder zurückkommt (s) */
const FLICKER = 0.9;
const VOLT: RGB = [0.55, 0.85, 1];
const SPARK: RGB = [1, 0.85, 0.45];
const tmpL: [number, number, number] = [1, 1, 1];

/** Ein Schloss dieser Partie: seine Türen, und ob es schon offen ist */
export interface Lock {
  def: LockDef;
  doors: Door[];
  open: boolean;
}

/** Der Stromausfall: zu welchem Schloss er gehört, wie weit die Arbeit am Sicherungskasten ist (0..1), und wer noch anrückt */
export interface Fuse {
  lock: Lock;
  def: FuseDef;
  k: number;
  /** gerade steht jemand davor */
  busy: boolean;
  raid: EType[];
  raidT: number;
}

/** Die Lichtschalter des Sonnentors: wie weit jeder ist (0..1), welcher zuletzt aufging, und wer noch anrückt */
export interface Levers {
  lock: Lock;
  def: LeversDef;
  at: { def: LeverDef; k: number; done: boolean; busy: boolean; begun: boolean }[];
  raid: EType[];
  raidT: number;
}

export class Tower {
  /** Alarm: der erste Posten hat den Spieler bemerkt – ab jetzt rückt Verstärkung nach */
  alarm = false;
  /** gesichert: niemand ist mehr übrig, der Aufzug ist frei */
  secured = false;
  /** 0 = unterwegs auf der Etage, 1 = eingestiegen (die Tür schließt), 2 = die Kabine fährt, 3 = Wahl in der Kabine, 4 = oben */
  stage = 0;
  /** Restzeit der Fahrt (s) */
  ride = 0;
  /** die Etage ist geschafft: die Hauptschleife lädt die nächste (oder zeigt das Ende) */
  done = false;
  /** die Tür des Aufzugs nach oben */
  private exitDoor: Door | null = null;
  /** die laufende Welle der Etage, ab 0 (-1 = noch keine) */
  wave = -1;
  /** so viele Gegner sind auf dieser Etage gefallen */
  kills = 0;
  /** verriegelte Flügel, in der Reihenfolge der Etage */
  locks: Lock[] = [];
  /** die Schlüsselkarte liegt auf der Etage – oder der Spieler trägt sie (keyed); beides gehört zu einem Schloss */
  card: { x: number; z: number; t: number; lock: Lock } | null = null;
  keyed: Lock | null = null;
  /** der Strom ist aus: am Sicherungskasten bringt man ihn zurück – null, solange er fließt */
  fuse: Fuse | null = null;
  /** die Lichtschalter sind in Betrieb: alle müssen umgelegt werden – null davor und danach */
  levers: Levers | null = null;
  /** das Schwimmbecken der Etage und sein Ventil (tut nichts, wo es keins gibt) */
  readonly basin: Basin;
  /** der Zug, mit dem es weitergeht, und sein Signal (tut nichts, wo keiner fährt) */
  readonly train: Train;
  /** die Geisel, die zu befreien ist, und ihr Boot (tut nichts, wo es keine gibt) */
  readonly rescue: Rescue;
  /** so lange brennt jeder Strahl der Sonne über dem Tor schon (s; 0 = noch nicht) */
  private rays: number[] = [];
  /** 0..1: so weit sind die Leuchten der Etage erloschen */
  outage = 0;
  /** Restzeit des Flackerns nach dem Ausfall und bei der Rückkehr */
  private flickT = 0;
  /** eine eben geöffnete Tür: dorthin weist noch eine Weile der Weg */
  private lead: { lock: Lock; t: number } | null = null;
  /** dort ist zuletzt einer gefallen */
  private readonly fallen = { x: 0, z: 0 };
  /** Atempause, bis eine verriegelte Tür wieder sagt, was ihr fehlt */
  private hintT = 0;

  constructor(
    private readonly g: Game,
    /** die Etage dieser Partie */
    readonly floor: FloorDef,
    /** ein verschlossener Raum mit Fund geht auf: was dort außer Herzen liegt, wissen die Regeln */
    private readonly found: (x: number, z: number) => void,
  ) {
    this.basin = new Basin(g, () => this.entry(true));
    this.train = new Train(g, () => this.entry(true));
    this.rescue = new Rescue(g, () => this.entry(true), found);
  }

  /** Ist dies die oberste Etage – oder ein Einsatz für sich? Dann ist man danach am Ziel. */
  get last(): boolean {
    return above(FLOORS.findIndex((f) => f.tower === this.floor)) < 0;
  }

  /** Das Schloss, an dem man gerade mit jedem Abschuss arbeitet */
  get due(): Lock | null {
    return this.locks.find((l) => !l.open && l.def.kills !== undefined && this.kills < l.def.kills) ?? null;
  }

  /** Dorthin muss man, damit es weitergeht: zum Sicherungskasten, zur Karte – oder mit ihr zur nächsten Tür, zu der sie passt */
  get goal(): { x: number; z: number } | null {
    if (this.fuse) return this.fuse.def;
    if (this.levers) return this.lever;
    if (this.basin.work) return this.basin.work.def;
    if (this.train.goal) return this.train.goal;
    if (this.rescue.goal) return this.rescue.goal;
    if (this.card || !this.keyed) return this.card;
    // (vor die Tür: solange sie zu ist, führt kein Weg in sie hinein)
    const d = this.nearest(this.keyed);
    return this.before(d) ?? d;
  }

  /** Die Stelle vor dieser Tür, an die man schon herankommt (null: sie liegt in einem Flügel, der noch zu ist) */
  private before(d: Door): { x: number; z: number } | null {
    for (const s of [1, -1]) {
      const x = d.x + (d.axis === 0 ? s : 0),
        z = d.z + (d.axis === 0 ? 0 : s);
      if (this.g.arena.reachable(x, z)) return { x, z };
    }
    return null;
  }

  /** Der nächste Lichtschalter, der noch umzulegen ist – zu Fuß gerechnet */
  get lever(): LeverDef | null {
    const g = this.g;
    const A = g.arena;
    let best: LeverDef | null = null,
      bd = 1e9;
    for (const s of this.levers?.at ?? []) {
      if (s.done) continue;
      const f = A.flowWalk[Math.floor(s.def.z) * A.w + Math.floor(s.def.x)];
      const dist = f >= 0 ? f : 500 + Math.hypot(s.def.x - g.x, s.def.z - g.z);
      if (dist < bd) {
        bd = dist;
        best = s.def;
      }
    }
    return best;
  }

  /** Die Tür, auf die der Weg gerade weist: die zur Karte passende – oder eine, die eben aufgegangen ist */
  get target(): { door: Door; col: RGB } | null {
    if (this.keyed) return { door: this.nearest(this.keyed), col: CARD };
    if (this.train.exitDoor) return { door: this.train.exitDoor, col: OPEN };
    return this.lead ? { door: this.nearest(this.lead.lock), col: OPEN } : null;
  }

  /** Die Tür eines Schlosses, die dem Spieler am nächsten ist – zu Fuß, soweit dorthin schon ein Weg führt. */
  private nearest(l: Lock): Door {
    const g = this.g;
    const A = g.arena;
    let best = l.doors[0],
      bd = 1e9;
    for (const d of l.doors) {
      let dist = Math.hypot(d.x - g.x, d.z - g.z) + 200;
      const i = d.cells[0];
      for (const s of d.axis === 0 ? [1, -1] : [A.w, -A.w]) if (A.flowWalk[i + s] >= 0) dist = Math.min(dist, A.flowWalk[i + s]);
      if (dist < bd) {
        bd = dist;
        best = d;
      }
    }
    return best;
  }

  private doorNear(x: number, z: number): Door | null {
    let best: Door | null = null,
      bd = 1e9;
    for (const d of this.g.arena.doors) {
      const dist = Math.hypot(d.x - x, d.z - z);
      if (dist < bd) {
        bd = dist;
        best = d;
      }
    }
    return best;
  }

  /** Zu Beginn der Partie: der Aufzug nach oben und die verriegelten Flügel gehen zu, die Posten beziehen ihre Plätze. */
  init(): void {
    const g = this.g;
    const A = g.arena;
    const f = this.floor;
    this.exitDoor = this.doorNear(f.exit.x, f.exit.z);
    if (this.exitDoor) A.lockDoor(this.exitDoor, true);
    for (const def of f.locks ?? []) {
      const l: Lock = { def, doors: def.doors.map((p) => this.doorNear(p.x, p.z)!), open: false };
      for (const d of l.doors) A.lockDoor(d, true);
      this.locks.push(l);
      if (def.levers) this.rays = def.levers.at.map(() => 0);
    }
    this.train.init((x, z) => this.doorNear(x, z));
    this.rescue.init();
    if (f.gift) this.found(f.gift.x, f.gift.z);
    this.post(f.posts);
  }

  /** Posten beziehen ihre Plätze. */
  private post(posts: LockDef['posts'] = []): void {
    for (const p of posts) {
      const e = this.g.brood.spawn(p.type, p.x, p.z);
      e.post = true;
      // (sie stehen schon da: niemand tritt erst aus der Tür)
      e.state = S_CHASE;
      e.t = 0;
    }
  }

  // ---- Wellen

  /** Die nächste Welle der Etage beginnt; nennt ihre Nummer (ab 0). Steht nirgends mehr ein Posten, rückt sie sofort an. */
  nextWave(): number {
    const g = this.g;
    this.wave++;
    if (this.wave > 0 && !g.enemies.some((e) => e.post && e.state !== S_DYING)) this.raise('VERSTÄRKUNG!');
    return this.wave;
  }

  /**
   * Die Welle ist überstanden. War es die letzte, ist die Etage gesichert (0) – sonst geht auf, was auf diese
   * Welle gewartet hat, und nach einer Atempause (so viele Sekunden) kommt die nächste.
   */
  waveDone(): number {
    const g = this.g;
    const n = this.wave + 1,
      of = this.floor.waves.length;
    if (n >= of) {
      // (im Zug: erst muss er halten)
      if (this.train.riding) this.train.arrive();
      else this.secure();
      return 0;
    }
    this.alarm = false;
    g.banner = 'WELLE ' + n + ' ÜBERSTANDEN';
    g.bannerCol = OPEN;
    g.bannerSub = this.rescue.def ? 'WEITER - ' + this.rescue.def.name + ' WARTET' : of - n === 1 ? 'NOCH EINE - DANN IST DER AUFZUG FREI' : 'NOCH ' + (of - n) + ' BIS ZUM AUFZUG';
    g.bannerSubCol = WHITE;
    g.bannerT = 4;
    g.sfx.waveDone();
    g.waveReward(false);
    const byWave = this.locks.find((l) => !l.open && l.def.wave === n),
      byCard = this.locks.find((l) => !l.open && l.def.card === n),
      byFuse = this.locks.find((l) => !l.open && l.def.fuse?.after === n),
      byLever = this.locks.find((l) => !l.open && l.def.levers?.after === n),
      byValve = this.locks.find((l) => !l.open && l.def.valve?.after === n),
      byTrain = this.locks.find((l) => !l.open && l.def.train?.after === n),
      byRescue = this.locks.find((l) => !l.open && l.def.rescue?.after === n);
    if (byFuse) this.powerCut(byFuse);
    if (byLever) this.leverStart(byLever);
    if (byValve) this.basin.start(byValve);
    if (byTrain) this.train.start(byTrain);
    if (byRescue) this.rescue.start(byRescue);
    if (byWave) {
      this.unlock(byWave);
      g.bannerSub = byWave.def.name + ' IST OFFEN';
      g.bannerSubCol = OPEN;
    }
    if (byCard) {
      // der Letzte hatte sie bei sich: sie liegt, wo er gefallen ist
      this.card = { x: this.fallen.x, z: this.fallen.z, t: 0, lock: byCard };
      g.flashes.push({ x: this.fallen.x, y: 0.6, z: this.fallen.z, radius: 7, col: CARD, t: 0, life: 0.7, ball: 0.6 });
      g.bannerSub = 'DER LETZTE HATTE EINE SCHLÜSSELKARTE BEI SICH';
      g.bannerSubCol = CARD;
    }
    return PAUSE;
  }

  // ---- Stromausfall

  /** Der Strom fällt aus: die Etage liegt im Dunkeln, die elektrischen Schlösser des nächsten Flügels sind tot. */
  private powerCut(l: Lock): void {
    const g = this.g;
    const def = l.def.fuse!;
    this.fuse = { lock: l, def, k: 0, busy: false, raid: [...def.raid], raidT: 0.6 };
    this.flickT = FLICKER;
    g.bannerSub = 'STROMAUSFALL - DER SICHERUNGSKASTEN IST IM TECHNIKRAUM';
    g.bannerSubCol = VOLT;
    g.introQueue.push({ title: 'STROMAUSFALL', tip: 'BLEIB AM SICHERUNGSKASTEN STEHEN, BIS DAS LICHT ANGEHT', col: VOLT, time: INTRO_TIME });
    g.sfx.powerCut();
  }

  /** Jedes Bild: wer am Sicherungskasten steht, bringt den Strom Stück für Stück zurück – und lockt damit die an, die ihn hören. */
  private work(dt: number): void {
    const g = this.g;
    this.flickT = Math.max(0, this.flickT - dt);
    const u = this.fuse;
    // im Flackern springt das Licht hin und her, danach steht es
    const t = this.flickT;
    this.outage = t > 0 ? (Math.sin(t * 61) + Math.sin(t * 23) > (u ? 0.2 : -0.4) ? (u ? 0.15 : 0.1) : 1) : u ? 1 : 0;
    if (!u) return;
    const near = Math.hypot(u.def.x - g.x, u.def.z - g.z) < FUSE_NEAR;
    if (near !== u.busy) {
      u.busy = near;
      if (near) g.sfx.spark(0.8);
    }
    if (!near) {
      u.k = Math.max(0, u.k - (dt / u.def.time) * FUSE_FADE);
    } else {
      const step = Math.floor(u.k * 5);
      u.k += dt / u.def.time;
      // Funken aus dem Kasten; alle zwanzig Hundertstel rastet eine Sicherung ein
      if (Math.random() < dt * 14) g.parts.spawn(u.def.x + rand(-0.5, 0.5), rand(0.5, 1), u.def.z + rand(-0.5, 0.5), rand(-1.2, 1.2), rand(0, 1.6), rand(-1.2, 1.2), rand(0.2, 0.5), 0.03, SPARK, 9, 1);
      if (Math.floor(u.k * 5) > step && u.k < 1) g.sfx.breaker(step);
    }
    // der Lärm lockt sie an: sie kommen auch, wenn man wieder weggeht
    if (u.k > 0 && u.raid.length) {
      u.raidT -= dt;
      if (u.raidT <= 0) {
        if (u.raid.length === u.def.raid.length) {
          g.popup = 'SIE HABEN DICH GEHÖRT!';
          g.popupCol = LOCKED;
          g.popupT = 1.8;
        }
        const at = this.entry(true)!;
        g.brood.spawn(u.raid.shift()!, at.x, at.z);
        u.raidT = FUSE_RAID;
      }
    }
    if (u.k >= 1) this.powerUp(u);
  }

  /** Der Strom ist wieder da: das Licht flackert auf, und mit ihm gehen die Türen des Flügels auf. */
  private powerUp(u: Fuse): void {
    const g = this.g;
    this.fuse = null;
    this.flickT = FLICKER;
    this.unlock(u.lock);
    g.sfx.powerUp();
    g.popup = u.lock.def.name + ' IST OFFEN';
    g.popupCol = OPEN;
    g.popupT = 2.4;
    g.screenFlash = Math.max(g.screenFlash, 0.18);
    g.director.restT = PAUSE_CARD;
  }

  // ---- Lichtschalter

  /** Die Lichtschalter gehen in Betrieb: über die Etage verteilt, jeder in seiner Farbe. */
  private leverStart(l: Lock): void {
    const g = this.g;
    const def = l.def.levers!;
    this.levers = { lock: l, def, at: def.at.map((d) => ({ def: d, k: 0, done: false, busy: false, begun: false })), raid: [], raidT: 0 };
    g.bannerSub = 'DREI LICHTER ÖFFNEN DAS ' + l.def.name;
    g.bannerSubCol = CARD;
    g.introQueue.push({ title: l.def.name, tip: 'LEGE DIE ' + def.at.length + ' LICHTSCHALTER UM: ' + def.at.map((d) => d.name).join(', '), col: CARD, time: INTRO_TIME * 1.4 });
    for (const d of def.at) g.flashes.push({ x: d.x, y: g.arena.groundAt(d.x, d.z) + 1, z: d.z, radius: 6, col: d.col, t: 0, life: 0.8, ball: 0 });
  }

  /** Jedes Bild: wer vor einem Schalter steht, legt ihn um – und wer dort beginnt, bekommt Besuch. */
  private pull(dt: number): void {
    const g = this.g;
    for (let i = 0; i < this.rays.length; i++) if (this.rays[i] > 0) this.rays[i] += dt;
    const u = this.levers;
    if (!u) return;
    for (let i = 0; i < u.at.length; i++) {
      const s = u.at[i];
      if (s.done) continue;
      const near = Math.hypot(s.def.x - g.x, s.def.z - g.z) < LEVER_NEAR;
      if (near !== s.busy) {
        s.busy = near;
        if (near) g.sfx.spark(0.7);
      }
      if (!near) {
        s.k = Math.max(0, s.k - (dt / u.def.time) * LEVER_FADE);
        continue;
      }
      if (!s.begun) {
        s.begun = true;
        u.raid.push(...u.def.raid);
        u.raidT = 0.5;
      }
      s.k += dt / u.def.time;
      const y = g.arena.groundAt(s.def.x, s.def.z);
      if (Math.random() < dt * 16) g.parts.spawn(s.def.x + rand(-0.5, 0.5), y + rand(0.1, 1.1), s.def.z + rand(-0.5, 0.5), rand(-0.5, 0.5), rand(0.5, 1.8), rand(-0.5, 0.5), rand(0.3, 0.6), 0.03, s.def.col, 0, 1);
      if (s.k < 1) continue;
      s.done = true;
      s.busy = false;
      this.rays[i] = 0.001;
      const left = u.at.filter((q) => !q.done).length;
      g.flashes.push({ x: s.def.x, y: y + 1, z: s.def.z, radius: 9, col: s.def.col, t: 0, life: 0.8, ball: 0.8 });
      g.flashes.push({ x: u.def.sun.x, y: u.def.sun.y, z: u.def.sun.z + 1.5, radius: 12, col: s.def.col, t: 0, life: 1.1, ball: 1.2 });
      g.screenFlash = Math.max(g.screenFlash, 0.14);
      g.sfx.breaker(u.at.length - left);
      g.popup = 'LICHT ' + (u.at.length - left) + ' VON ' + u.at.length;
      g.popupCol = s.def.col;
      g.popupT = 1.8;
    }
    // der Lärm lockt sie an
    if (u.raid.length) {
      u.raidT -= dt;
      if (u.raidT <= 0) {
        const at = this.entry(true);
        if (at) g.brood.spawn(u.raid.shift()!, at.x, at.z);
        u.raidT = FUSE_RAID;
      }
    }
    if (u.at.every((s) => s.done)) {
      this.levers = null;
      this.unlock(u.lock);
      g.sfx.powerUp();
      g.popup = u.lock.def.name + ' IST OFFEN';
      g.popupCol = OPEN;
      g.popupT = 2.6;
      g.shake = Math.min(2, g.shake + 0.8);
      g.director.restT = PAUSE_CARD * 2;
    }
  }

  // ---- Schlösser

  /** Einer der Bande ist gefallen: spätestens jetzt ist Alarm – und manches Schloss geht nach genug Abschüssen auf. */
  fell(x: number, z: number): void {
    this.raise();
    this.kills++;
    this.fallen.x = x;
    this.fallen.z = z;
    this.earned();
  }

  /**
   * Schlösser, für die genug gefallen sind, gehen auf – sobald man an ihre Tür herankommt. Liegt sie in einem Flügel, der noch
   * zu ist, wartet das Schloss auf ihn: sonst läge dahinter eine Waffe, die niemand holen kann, und das Depot hülfe nicht aus.
   */
  private earned(): void {
    for (const l of this.locks) {
      if (l.open || l.def.kills === undefined || this.kills < l.def.kills || !l.doors.some((d) => this.before(d))) continue;
      this.unlock(l);
      this.g.introQueue.push({ title: l.def.name + ' IST OFFEN', tip: 'DORT LIEGT, WAS DU BRAUCHST', col: OPEN, time: INTRO_TIME });
    }
  }

  /** Ein Schloss geht auf: seine Türen sind frei, dahinter stehen die Posten des Flügels – und was dort bereitliegt. */
  private unlock(l: Lock): void {
    const g = this.g;
    l.open = true;
    for (const d of l.doors) {
      g.arena.lockDoor(d, false);
      g.flashes.push({ x: d.x, y: 1, z: d.z, radius: 6, col: OPEN, t: 0, life: 0.6, ball: 0 });
    }
    // (die Wege neu berechnen: eben war dort noch eine Wand)
    g.flowT = 0;
    // (was in diesem Flügel schon verdient ist – der Wegweiser gilt ihm selbst)
    this.earned();
    this.lead = { lock: l, t: l.def.valve || l.def.train ? LEAD_FAR : LEAD_TIME };
    this.post(l.def.posts);
    if (l.def.gift) {
      const { x, z } = l.def.gift;
      for (const dx of [-0.7, 0.7]) g.pickups.push({ x: x + dx, y: 0.28, z: z + 0.6, kind: 'heart', core: 'split', t: 0, ttl: 90, orbit: false, homing: false });
      this.found(x, z - 0.2);
    }
    g.sfx.unbolt();
  }

  /** Für Sichtprüfungen (?tueren=auf): alle Flügel stehen offen – ohne die Posten dahinter. */
  openAll(): void {
    for (const l of this.locks) {
      l.open = true;
      for (const d of l.doors) this.g.arena.lockDoor(d, false);
      if (l.def.valve) this.basin.empty();
    }
    this.train.openAll();
    this.g.flowT = 0;
  }

  /** Karte und Türen: aufnehmen, was am Boden liegt, aufschließen, wozu sie passt – und wer vor einer verriegelten Tür steht, erfährt, was ihr fehlt. */
  private keys(dt: number): void {
    const g = this.g;
    if (this.lead && ((this.lead.t -= dt) <= 0 || this.lead.lock.doors.some((d) => Math.hypot(d.x - g.x, d.z - g.z) < 1.2))) this.lead = null;
    if (this.card) {
      this.card.t += dt;
      if (Math.hypot(this.card.x - g.x, this.card.z - g.z) < CARD_NEAR) {
        this.keyed = this.card.lock;
        this.card = null;
        g.popup = 'SCHLÜSSELKARTE!';
        g.popupCol = CARD;
        g.popupT = 2;
        g.screenFlash = Math.max(g.screenFlash, 0.12);
        g.sfx.keycard();
        // (neben einer der Türen aufgelesen, geht sie im selben Augenblick auf: der Hinweis lohnt dann nicht)
        g.introQueue.push({ title: 'SCHLÜSSELKARTE', tip: 'SIE ÖFFNET: ' + this.keyed.def.name, col: CARD, time: INTRO_TIME });
      }
    }
    if (this.keyed?.doors.some((d) => g.doors.at(d, g.x, g.z, CARD_DOOR))) {
      const l = this.keyed;
      this.keyed = null;
      this.unlock(l);
      g.popup = l.def.name + ' IST OFFEN';
      g.popupCol = OPEN;
      g.popupT = 2;
      g.director.restT = PAUSE_CARD;
    }
    this.hintT -= dt;
    if (this.hintT > 0 || this.stage > 0) return;
    const wait = (text: string): void => {
      this.hintT = 3.5;
      if (g.popupT < 0.3) {
        g.popup = text;
        g.popupCol = LOCKED;
        g.popupT = 1.8;
      }
      g.sfx.deny();
    };
    for (const l of this.locks) {
      if (l.open || !l.doors.some((d) => g.doors.at(d, g.x, g.z, HINT_NEAR))) continue;
      const left = (l.def.kills ?? 0) - this.kills;
      wait(l.def.kills !== undefined ? (left === 1 ? 'VERRIEGELT - NOCH EIN ABSCHUSS' : 'VERRIEGELT - NOCH ' + left + ' ABSCHÜSSE') : l.def.card !== undefined ? 'VERRIEGELT - SCHLÜSSELKARTE FEHLT' : l.def.fuse ? (this.fuse ? 'KEIN STROM - ERST DIE SICHERUNGEN' : 'VERRIEGELT - ERST WELLE ' + l.def.fuse.after + ' ÜBERSTEHEN') : l.def.levers ? (this.levers ? 'DAS TOR BRAUCHT ALLE DREI LICHTER' : 'VERRIEGELT - ERST WELLE ' + l.def.levers.after + ' ÜBERSTEHEN') : l.def.valve ? (this.basin.work ? 'ERST DAS BECKEN LEEREN - ZUM VENTIL' : 'VERRIEGELT - ERST WELLE ' + l.def.valve.after + ' ÜBERSTEHEN') : l.def.train ? (this.train.phase === 'signal' ? 'SIGNAL AUF HALT - ERST ZUM STELLWERK' : 'VERRIEGELT - ERST WELLE ' + l.def.train.after + ' ÜBERSTEHEN') : l.def.rescue ? 'NICHT OHNE ' + l.def.rescue.name + '!' : 'VERRIEGELT - ERST WELLE ' + l.def.wave + ' ÜBERSTEHEN');
      return;
    }
    if (this.exitDoor?.locked && !this.secured && g.doors.at(this.exitDoor, g.x, g.z, HINT_NEAR)) wait(this.rescue.def ? 'ERST DEN KAI FREIKÄMPFEN' : 'AUFZUG VERRIEGELT - ERST DIE ETAGE SICHERN');
  }

  /** Steht dieser Punkt in der Kabine des Aufzugs nach oben? */
  inExit(x: number, z: number, margin = 0): boolean {
    const f = this.floor;
    return Math.abs(x - f.exit.x) < f.exit.r - margin && Math.abs(z - f.exit.z) < f.exit.r - margin;
  }

  // ---- Alarm und Verstärkung

  /** Alarm: ein Posten hat den Spieler bemerkt (oder eine neue Welle rückt an). */
  raise(text = 'ALARM!'): void {
    const g = this.g;
    // (zwischen zwei Wellen schreckt niemand mehr auf)
    if (this.alarm || this.wave < 0) return;
    this.alarm = true;
    g.popup = text;
    g.popupCol = LOCKED;
    g.popupT = 1.8;
  }

  /**
   * Wo die Verstärkung antritt: in einem Treppenhaus, dem der Spieler nicht gerade vor der Tür steht. Sind
   * ihm alle zu nah, wartet sie – mit `force` nimmt sie das fernere.
   */
  entry(force: boolean): { x: number; z: number } | null {
    const g = this.g;
    const A = g.arena;
    const f = this.floor;
    let pick: { x: number; z: number } | null = null,
      far: { x: number; z: number } | null = null;
    let farD = -1,
      n = 0;
    for (const p of f.entries) {
      // (aus einem Flügel, der noch verriegelt ist, kommt niemand)
      if (!A.reachable(p.x, p.z)) continue;
      const d = Math.hypot(p.x - g.x, p.z - g.z);
      if (d > farD) {
        farD = d;
        far = p;
      }
      if (d < ENTRY_NEAR || A.los(p.x, p.z, g.x, g.z, A.shot)) continue;
      // unter denen, die taugen, entscheidet der Zufall – so kommt sie nicht immer von derselben Seite
      n++;
      if (Math.random() * n < 1) pick = p;
    }
    if (f.near) pick = this.close(f.near);
    const at = pick ?? (force ? far : null);
    if (!at) return null;
    // ein paar Schritte im Treppenhaus verteilt, damit sie nicht ineinander stehen
    for (let tries = 0; tries < 6; tries++) {
      const x = at.x + rand(-0.9, 0.9),
        z = at.z + rand(-1.2, 1.2);
      if (!A.collides(x, z, 0.42)) return { x, z };
    }
    return { x: at.x, z: at.z };
  }

  /**
   * Auf langen Karten (FloorDef.near): einer der Eingänge, die zu Fuß höchstens so weit weg sind – oder, wenn keiner davon taugt,
   * der nächste, den man gerade nicht sieht.
   */
  private close(reach: number): { x: number; z: number } | null {
    const g = this.g;
    const A = g.arena;
    let pick: { x: number; z: number } | null = null,
      next: { x: number; z: number } | null = null;
    let n = 0,
      bd = 1e9;
    for (const p of this.floor.entries) {
      if (!A.reachable(p.x, p.z) || Math.hypot(p.x - g.x, p.z - g.z) < ENTRY_NEAR || A.los(p.x, p.z, g.x, g.z, A.shot)) continue;
      const walk = A.flowWalk[Math.floor(p.z) * A.w + Math.floor(p.x)];
      if (walk < 0) continue;
      if (walk < bd) {
        bd = walk;
        next = p;
      }
      if (walk > reach) continue;
      n++;
      if (Math.random() * n < 1) pick = p;
    }
    return pick ?? next;
  }

  /** Niemand ist mehr übrig: die Etage ist gesichert, der Aufzug frei. */
  secure(): void {
    const g = this.g;
    if (this.secured) return;
    this.secured = true;
    if (this.exitDoor) g.arena.lockDoor(this.exitDoor, false);
    const boat = this.rescue.def;
    g.banner = boat ? 'DER KAI IST FREI' : 'ETAGE GESICHERT';
    g.bannerCol = OPEN;
    g.bannerSub = boat ? 'INS BOOT - NICHTS WIE WEG HIER' : this.last ? 'ZUM AUFZUG - HOL DIR DAS DACH' : 'ZUM AUFZUG - ES GEHT NACH OBEN';
    g.bannerSubCol = WHITE;
    g.bannerT = 4.2;
    g.sfx.waveDone();
    if (!boat) g.sfx.liftBell();
    g.waveReward(false);
  }

  /** Jedes Bild: steigt der Spieler in den freien Aufzug, schließt die Tür, und die Kabine fährt. */
  update(dt: number): void {
    const g = this.g;
    const d = this.exitDoor;
    if (!d || g.dead) return;
    this.work(dt);
    this.pull(dt);
    const dry = this.basin.update(dt);
    if (dry) {
      this.unlock(dry);
      g.sfx.powerUp();
      g.popup = dry.def.name + ' IST OFFEN';
      g.popupCol = OPEN;
      g.popupT = 2.6;
      g.director.restT = PAUSE_DIVE;
    }
    const stop = this.train.update(dt);
    if (stop === 'open') this.unlock(this.locks.find((l) => l.def.train)!);
    else if (stop === 'there') this.secure();
    if (this.rescue.update(dt)) {
      this.unlock(this.locks.find((l) => l.def.rescue)!);
      g.director.restT = PAUSE_CARD * 2;
    }
    this.keys(dt);
    if (this.stage === 0) {
      // eingestiegen ist, wer ganz in der Kabine steht – nicht mehr in der Tür
      if (this.secured && this.inExit(g.x, g.z, 0.3) && Math.abs(d.axis === 0 ? g.x - d.x : g.z - d.z) > 0.82) {
        this.stage = 1;
        d.locked = true;
        d.hold = 0;
      }
    } else if (this.stage === 1) {
      if (d.shut && d.pos <= 0) {
        this.stage = 2;
        this.ride = this.rescue.def ? this.rescue.board() : RIDE_TIME;
        if (!this.rescue.def) g.sfx.liftRide();
      } else if (!this.inExit(g.x, g.z)) {
        // doch wieder ausgestiegen, bevor sie zu war
        this.stage = 0;
        d.locked = false;
      }
    } else if (this.stage === 2) {
      this.ride -= dt;
      if (this.rescue.def) this.rescue.sail(dt);
      else g.shake = Math.max(g.shake, 0.22);
      if (this.ride <= 0) {
        // oben: in der Kabine gibt es eine Verstärkung zur Wahl – nach der letzten Etage nicht mehr
        if (!this.last && g.perkLeft) {
          this.stage = 3;
          g.offer('lift');
        } else this.stage = 4;
      }
    } else if (this.stage === 3) {
      if (!g.choice) this.stage = 4;
    }
    if (this.stage === 4) this.done = true;
  }

  /** Der Schein am Aufzug nach oben: rot, solange er verriegelt ist – grün, sobald die Etage gesichert ist. Ebenso an den Schlössern. */
  lights(L: LightSet, time: number): void {
    const f = this.floor;
    const d = this.exitDoor;
    if (!d) return;
    const g = this.g;
    const aim = this.target;
    for (const l of this.locks) {
      for (const k of l.doors) {
        const goal = aim?.door === k;
        if (l.open && !goal) continue;
        const dist = Math.hypot(k.x - g.x, k.z - g.z);
        if (dist > 15) continue;
        // auf der Seite, auf der der Spieler steht
        const s = k.axis === 0 ? Math.sign(g.x - k.x) || 1 : Math.sign(g.z - k.z) || 1;
        const col = goal ? aim.col : LOCKED;
        const w = (goal ? 0.6 + 0.2 * Math.sin(time * 5) : 0.3) * Math.min(1, (15 - dist) / 4);
        L.add(k.axis === 0 ? k.x + s : k.x, g.arena.groundAt(k.x, k.z) + 1.05, k.axis === 0 ? k.z : k.z + s, goal ? 4.6 : 2.8, col[0] * w, col[1] * w, col[2] * w);
      }
    }
    if (this.card) L.add(this.card.x, g.arena.groundAt(this.card.x, this.card.z) + 0.7, this.card.z, 4.4, CARD[0] * 0.55, CARD[1] * 0.55, CARD[2] * 0.55);
    if (this.fuse) {
      const u = this.fuse;
      const w = u.busy ? 0.2 + 0.3 * Math.random() : 0.45 + 0.2 * Math.sin(time * 5);
      L.add(u.def.x, 0.9, u.def.z, 5, VOLT[0] * w, VOLT[1] * w, VOLT[2] * w);
    }
    for (const s of this.levers?.at ?? []) {
      if (Math.hypot(s.def.x - g.x, s.def.z - g.z) > 26) continue;
      const w = s.done ? 0.7 : s.busy ? 0.5 + 0.4 * Math.random() : 0.42 + 0.2 * Math.sin(time * 4 + s.def.x);
      L.add(s.def.x, g.arena.groundAt(s.def.x, s.def.z) + 1, s.def.z, 5.4, s.def.col[0] * w, s.def.col[1] * w, s.def.col[2] * w);
    }
    this.basin.lights(L, time);
    this.train.lights(L, time);
    this.rescue.lights(L, time);
    const sun = this.locks.find((l) => l.def.levers)?.def.levers;
    if (sun && Math.hypot(sun.sun.x - g.x, sun.sun.z - g.z) < 44) {
      let r = 0.14,
        gr = 0.09,
        b = 0.04;
      sun.at.forEach((s, i) => {
        const w = Math.min(1, this.rays[i] / 1.2) * 0.42;
        r += s.col[0] * w;
        gr += s.col[1] * w;
        b += s.col[2] * w;
      });
      L.add(sun.sun.x, sun.sun.y, sun.sun.z + 1.6, 11, r, gr, b);
    }
    const c = this.secured ? OPEN : LOCKED;
    // (sitzt man schon in der Kabine, tritt er zurück: sonst überstrahlt er die Tür von innen)
    const k = this.stage > 0 ? 0.18 : this.secured ? 0.5 + 0.14 * Math.sin(time * 4) : 0.34;
    // vor der Tür, auf der Seite des Flurs
    const out = d.axis === 0 ? Math.sign(d.x - f.exit.x) : Math.sign(d.z - f.exit.z);
    L.add(d.axis === 0 ? d.x + out * 1.1 : d.x, g.arena.groundAt(d.x, d.z) + 1.3, d.axis === 0 ? d.z : d.z + out * 1.1, this.secured ? 5.5 : 3.4, c[0] * k, c[1] * k, c[2] * k);
  }

  /** Die Schlüsselkarte, der Pfeil auf die Tür, zu der man muss – und, ist die Etage gesichert, der Pfeil am Aufzug nach oben. */
  draw(r: Renderer, time: number, rx: number, rz: number): void {
    const f = this.floor;
    const d = this.exitDoor;
    const g = this.g;
    if (this.card) {
      const { x, z, t } = this.card;
      const y0 = g.arena.groundAt(x, z);
      const y = y0 + 0.42 + 0.06 * Math.sin(t * 3);
      r.world.billboard(r.rects['twkarte' + (Math.floor(t * 3) & 1)], rx, rz, x, y, z, 0.38, 0.285, [0.62, 0.62, 0.62]);
      r.add.disc(rx, rz, x, y + 0.18, z, 0.6, CARD[0], CARD[1], CARD[2], 0.1 + 0.05 * Math.sin(t * 5));
      r.add.floorDisc(x, y0 + 0.03, z, 0.7, CARD[0], CARD[1], CARD[2], 0.24);
      r.world.billboard(r.rects['twziel' + (Math.floor(time * 3) & 1)], rx, rz, x, y + 0.5, z, 0.3, 0.3, WHITE, CARD, 1, 0, 1);
    }
    if (this.fuse) {
      // der Kreis, in dem man stehen muss: er füllt sich, während der Strom zurückkommt
      const { def, k, busy } = this.fuse;
      const y = 1.12 + 0.05 * Math.sin(time * 3.2);
      r.add.floorDisc(def.x, 0.03, def.z, FUSE_NEAR, VOLT[0], VOLT[1], VOLT[2], busy ? 0.16 : 0.1 + 0.05 * Math.sin(time * 5));
      if (k > 0) r.add.floorDisc(def.x, 0.035, def.z, FUSE_NEAR * Math.sqrt(k), OPEN[0], OPEN[1], OPEN[2], 0.3);
      r.world.billboard(r.rects['twziel' + (Math.floor(time * 3) & 1)], rx, rz, def.x, y, def.z, 0.36, 0.36, WHITE, VOLT, 1, 0, 1);
    }
    this.drawLevers(r, time, rx, rz);
    this.basin.draw(r, time, rx, rz);
    const aim = this.target;
    if (aim && Math.hypot(aim.door.x - g.x, aim.door.z - g.z) < 24) {
      const k = aim.door;
      const s = k.axis === 0 ? Math.sign(g.x - k.x) || 1 : Math.sign(g.z - k.z) || 1;
      const y = g.arena.groundAt(k.x, k.z) + 0.86 + 0.05 * Math.sin(time * 3.2);
      r.world.billboard(r.rects['twziel' + (Math.floor(time * 3) & 1)], rx, rz, k.axis === 0 ? k.x + s * 0.8 : k.x, y, k.axis === 0 ? k.z : k.z + s * 0.8, 0.36, 0.36, WHITE, aim.col, 1, 0, 1);
    }
    if (!d || !this.secured || this.stage > 0) return;
    // (vor der Tür, auf der Seite, die nicht die Kabine ist)
    const out = d.axis === 0 ? Math.sign(d.x - f.exit.x) : Math.sign(d.z - f.exit.z);
    const x = d.axis === 0 ? d.x + out * 0.75 : d.x,
      z = d.axis === 0 ? d.z : d.z + out * 0.75;
    const bob = Math.sin(time * 3.2) * 0.05;
    const k = 0.8 + 0.2 * Math.sin(time * 6);
    r.world.billboard(r.rects['twpfeil' + (Math.floor(time * 3) & 1)], rx, rz, x, g.arena.groundAt(d.x, d.z) + 0.72 + bob, z, 0.36, 0.36, WHITE, [OPEN[0] * k, OPEN[1] * k, OPEN[2] * k], 1, 0, 1);
  }

  /** Die Lichtschalter mit ihren Kreisen – und die Sonne über dem Tor: jeder Schalter lässt ein Drittel ihrer Strahlen leuchten. */
  private drawLevers(r: Renderer, time: number, rx: number, rz: number): void {
    const def = this.locks.find((l) => l.def.levers)?.def.levers;
    if (!def) return;
    const g = this.g;
    const { x, y, z, w } = def.sun;
    const h = w / 2;
    def.at.forEach((s, i) => {
      // Schalter: der Hebel liegt oben oder unten, darüber seine Lampe
      const st = this.levers?.at[i];
      const y0 = g.arena.groundAt(s.x, s.z);
      const on = this.rays[i] > 0;
      const live = st && !st.done;
      const sw = r.rects['e0hebel' + (on ? 1 : 0)];
      r.lights.sample(s.box[0], s.box[1] + 0.5, s.box[2], tmpL, 0.3);
      r.world.billboard(sw, rx, rz, s.box[0], s.box[1], s.box[2], 0.66, (0.66 * sw.h) / sw.w, tmpL, WHITE, 1, 0, 0);
      r.add.disc(rx, rz, s.box[0], s.box[1] + 0.82, s.box[2], on || live ? 0.34 : 0.16, s.col[0], s.col[1], s.col[2], on ? 0.5 : live ? 0.3 + 0.2 * Math.sin(time * 5) : 0.12);
      if (live) {
        r.add.floorDisc(s.x, y0 + 0.03, s.z, LEVER_NEAR, s.col[0], s.col[1], s.col[2], st.busy ? 0.24 : 0.14 + 0.06 * Math.sin(time * 5));
        r.add.ring(s.x, y0 + 0.035, s.z, LEVER_NEAR * (0.7 + 0.3 * ((time * 0.7) % 1)), s.col[0], s.col[1], s.col[2], 0.5 * (1 - ((time * 0.7) % 1)));
        if (st.k > 0) r.add.floorDisc(s.x, y0 + 0.04, s.z, LEVER_NEAR * Math.sqrt(st.k), 1, 1, 0.9, 0.3);
        r.world.billboard(r.rects['twziel' + (Math.floor(time * 3) & 1)], rx, rz, s.x, y0 + 1.16 + 0.05 * Math.sin(time * 3.2), s.z, 0.36, 0.36, WHITE, s.col, 1, 0, 1);
      }
      // sein Teil der Sonne: er glüht auf, dann steht er
      const t = this.rays[i];
      const rect = r.rects['e0strahl' + i];
      const flare = on ? Math.min(1, t / 0.5) * (1 + 0.7 * Math.max(0, 1 - t / 1.4)) : 0;
      const k = on ? Math.min(1, flare) * (0.92 + 0.08 * Math.sin(time * 1.7 + i * 2)) : 0;
      r.world.wallQuad(rect, x - h, z, x + h, z, y, y + h, 0, 0, rect.w, rect.h, WHITE, on ? [s.col[0] * k + 0.1, s.col[1] * k + 0.1, s.col[2] * k + 0.1] : [0.2, 0.15, 0.08], on ? 1 : 0.3);
      if (flare > 1) r.add.disc(rx, rz, x, y + h * 0.5, z + 0.2, h * 1.4, s.col[0], s.col[1], s.col[2], 0.3 * (flare - 1));
    });
    const all = this.rays.every((t) => t > 0);
    const disc = r.rects.e0scheibe;
    const d = w * 0.22;
    r.world.wallQuad(disc, x - d, z + 0.02, x + d, z + 0.02, y, y + d, 0, 0, disc.w, disc.h, WHITE, all ? WHITE : [0.5, 0.38, 0.2], all ? 1 : 0.35);
  }
}
