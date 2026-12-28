// Der Schub: ein kurzer Satz in Laufrichtung, in dem einen nichts trifft – und der rammt, was im Weg steht. Leichte
// Gegner erschlägt er, mittlere wirft er um, schwere stecken ihn ein und bleiben stehen. Dazu die Segen, die an ihm
// hängen: Doppelschub (Ladungen), Rammbock (Wucht), Einschlag (die Explosion am Ende), Domino (wer fliegt, reißt um),
// Schwung (Kills laden nach) und Glutsprung (Feuer).
//
// Wer leuchtend taumelt, zu dem zieht der Schub hin, und den zerreißt er, gleich wie groß: der Gnadenstoß (mercy.ts).
//
// Von außen: wer durch den Schub hindurch nicht trifft, fragt nach t; Anzeige, Touch-Ebene und Bot nach charges, cool und
// wait; die Hauptschleife hält das Bild an, solange stop > 0 (app/play.ts), und das Bild reißt mit rush auf
// (app/picture.ts, hud/dash.ts). Was gerammt wurde und liegt, zeichnet draw/brood.ts (Enemy.toss).
import type { Enemy } from './entities';
import type { Game } from './game';
import type { RGB } from '../gfx/renderer';
import { clamp, rand } from '../core/util';
import { burstUp, ram, ready } from '../klang/schub';
import { BURN_TIME, DASH_STEP, DUST, FLAME, PLAYER_R, S_DOWN, S_DYING, WHITE } from './common';
import { DOWN_GRACE } from './ai/foot';
import { PERKS } from './data/perks';

/** Dauer (s) und Weite – weit genug für die Glutrinnen der Krypta, wenn man am Rand abspringt */
const TIME = 0.17;
const DIST = 3.3;
/** Pause bis zur nächsten Ladung; der Windläufer verkürzt sie je Stufe auf diesen Anteil */
const COOL = 1.6,
  COOL_SWIFT = 0.65;
/** Unverwundbar ist man noch so lange über den Schub hinaus – und nach jedem Rammstoß wenigstens so lange */
const AFTER = 0.12,
  AFTER_RAM = 0.24;
/** Wer noch im Schub (oder kurz bevor er wieder bereit ist) drückt, dessen Druck gilt so lange (s) */
const BUFFER = 0.2;
/** So lange nach einem Schub zählt der nächste noch zu derselben Kette: die Getroffenen zählen zusammen */
const CHAIN = 0.45;

// ---------------------------------------------------------------- Rammen

/** So weit von Rand zu Rand reicht der Rammstoß zur Seite; der Glutsprung greift etwas weiter */
const REACH = PLAYER_R + 0.3,
  REACH_EMBER = 0.22;
/** Schaden mit voller Wucht, je Stufe des Rammbocks – 4 erschlägt alles Leichte, 7 auch Gerippe, Unke und Gardist, 10 den Marodeur */
const DMG = [4, 7, 10];
/** So viele trifft die volle Wucht ohne Rammbock (Kleinvieh zählt nicht mit), jeden weiteren streift er nur */
const FULL = 3;
const GRAZE = 1;
/** Ab so wenig Rückstoß (Enemy.def.knock) gilt einer als schwer: Koloss, Brecher, Schinder, Fürst. Ihn wirft nichts um. */
const HEAVY = 1;
/** So hart fliegt, wen es erwischt – weit genug, dass er nicht vor der Nase landet, wenn der Schub endet –, und so lange liegt er (s) */
const THROW = 21;
const DAZE = 1.15;
/** ... und so schnell der, den es erschlägt */
const HURL = 16;
/** Mit dem Rammbock taumeln auch die Schweren (nur der Fürst nicht) */
const DAZE_HEAVY = 0.7;

// ---------------------------------------------------------------- Segen

/** Einschlag: ab so vielen Getroffenen in einer Kette, und ab so vielen wächst er nicht weiter */
const BOOM_FROM = 3,
  BOOM_FULL = 9;
/** Domino: Schaden, wie weit einer fliegen darf, ehe er zu langsam ist, wie viele er mitreißt und wie oft es weitergeht */
const DOMINO_DMG = 3,
  DOMINO_SLOW = 3,
  DOMINO_HITS = 2,
  DOMINO_GEN = 2;
/** Schwung: so viel Pause (s) spart jeder Kill je Stufe, höchstens diesen Anteil – und schneller als FLOW_MIN lädt nichts */
const FLOW = [0, 0.2, 0.35],
  FLOW_MAX = 0.5,
  FLOW_MIN = 0.55;

// ---------------------------------------------------------------- Wucht im Bild

/** Beim Aufprall steht das Bild so lange still (s): beim ersten, bei jedem weiteren, höchstens je Schub – und beim Einschlag, beim Gnadenstoß noch dazu */
const STOP = 0.05,
  STOP_MORE = 0.018,
  STOP_MAX = 0.12,
  STOP_BOOM = 0.06,
  STOP_MERCY = 0.05;
/** So lange steht der Zähler am Fadenkreuz */
const COUNT_TIME = 1.1;
const WIND: RGB = [0.6, 0.9, 1];
const IMPACT: RGB = [0.75, 0.95, 1];
/** (die Druckwelle des Einschlags geht unter einem selbst hoch: matter als die Farbe des Segens) */
const BLAST: RGB = [0.62, 0.36, 0.1];
/** (Ring und Blitz des Aufpralls: man steht mitten darin, sie dürfen nicht blenden) */
const GLINT: RGB = [0.2, 0.32, 0.4];

/** Einer, der gerade durch die Luft fliegt (Domino) – ist er tot, fliegt er hier weiter, bis er zu langsam ist */
interface Flung {
  who: Enemy;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  left: number;
  gen: number;
}

export class Dash {
  /** Restzeit des laufenden Schubs: solange trifft einen nichts */
  t = 0;
  /** so viele Schübe sind bereit */
  charges = 1;
  /** Zeit bis zur nächsten Ladung und ihre volle Pause (für die Anzeige) */
  cool = 0;
  wait = COOL;
  /** so oft in dieser Partie */
  count = 0;
  /** > 0: Hinweis auf den Schub, wenn der erste Fürst zum ersten Mal zaubert */
  tipT = 0;

  // für Bild und Klang
  /** so viele hat die laufende Kette getroffen, und so lange steht das noch da */
  combo = 0;
  comboT = 0;
  /** > 0: das Bild steht (Echtzeit – die Hauptschleife zählt es herunter) */
  stop = 0;
  /** 0..1: Fahrt – reißt im Schub auf und klingt danach ab */
  rush = 0;
  /** blitzt auf, wenn eine Ladung wieder da ist */
  fresh = 0;
  /** Zeit seit dem letzten Absprung (s), so lange dauerte er, und so sehr ging er nach vorn (1) oder nach hinten (−1) */
  since = 9;
  span = TIME;
  ahead = 0;
  /** 1..0: der letzte Aufprall klingt ab */
  bump = 0;

  // für die Auswertung
  hits = 0;
  kills = 0;
  booms = 0;
  dominoes = 0;

  /** so lange dauert der laufende Schub – länger als TIME, wenn er sonst knapp vor einem Taumelnden endete */
  private len = TIME;
  private dx = 0;
  private dz = 0;
  private id = 0;
  /** der erste Schub der laufenden Kette, und so lange nimmt sie noch einen auf */
  private first = 1;
  private chainT = 0;
  private want = 0;
  /** in diesem Schub: Stöße mit voller Wucht, die er noch hat; Getroffene; gesparte Pause; so lange stand das Bild */
  private full = FULL;
  private struck = 0;
  private saved = 0;
  private held = 0;
  /** ein Einschlag steht aus: der nächste Schub der Kette war schon gedrückt */
  private owes = false;
  private flung: Flung[] = [];

  constructor(private readonly g: Game) {}

  /** So viele Ladungen passen hinein */
  get max(): number {
    return 1 + this.g.perks.double;
  }

  /** Bereit – und nicht gerade unterwegs? */
  get ready(): boolean {
    return this.charges > 0 && this.t <= 0;
  }

  /** Doppelschub gewählt oder im Turm eine Etage weiter: alles ist geladen. */
  refill(): void {
    this.charges = this.max;
    this.cool = 0;
  }

  /** Gnadenstoß: eine Ladung ist sofort wieder da. */
  recharge(): void {
    if (this.charges >= this.max) return;
    this.charges++;
    this.fresh = 1;
    if (this.charges >= this.max) this.cool = 0;
  }

  /** Turmsturm: was in die nächste Etage mitkommt (Game.inherit). */
  inherit(prev: Dash): void {
    this.count = prev.count;
    this.hits = prev.hits;
    this.kills = prev.kills;
    this.booms = prev.booms;
    this.dominoes = prev.dominoes;
    this.refill();
  }

  /** Vor dem Schritt: die Ladungen füllen sich, und ist die Taste gedrückt (oder war es eben noch), geht es in Richtung (dx, dz) los. */
  steer(dt: number, press: boolean, dx: number, dz: number): void {
    if (this.charges < this.max) {
      this.cool = Math.max(0, this.cool - dt);
      if (this.cool <= 0) {
        this.charges++;
        this.fresh = 1;
        if (this.max > 1) this.g.sfx.play(ready(this.charges));
        if (this.charges < this.max) this.cool = this.wait = this.pause;
      }
    }
    this.want = press ? BUFFER : Math.max(0, this.want - dt);
    if (this.want > 0 && this.ready) this.launch(dx, dz);
  }

  private get pause(): number {
    return COOL * Math.pow(COOL_SWIFT, this.g.perks.swift);
  }

  private launch(dx: number, dz: number): void {
    const g = this.g;
    const l = Math.hypot(dx, dz) || 1;
    const prey = g.mercy.lure(dx / l, dz / l);
    this.dx = prey ? prey.x : dx / l;
    this.dz = prey ? prey.z : dz / l;
    this.len = prey ? Math.max(TIME, (prey.way / DIST) * TIME) : TIME;
    this.since = 0;
    this.span = this.len;
    this.ahead = this.dx * Math.cos(g.yaw) + this.dz * Math.sin(g.yaw);
    this.id++;
    if (this.chainT <= 0) {
      this.first = this.id;
      this.combo = 0;
    }
    this.want = 0;
    this.t = this.len;
    this.chainT = this.len + CHAIN;
    if (this.charges === this.max) this.cool = this.wait = this.pause;
    this.charges--;
    this.count++;
    this.full = g.perks.ram ? Infinity : FULL;
    this.struck = this.saved = this.held = 0;
    g.iframes = Math.max(g.iframes, this.len + AFTER);
    g.gun.kicks[0] = Math.max(g.gun.kicks[0], 1.4);
    g.gun.kicks[1] = Math.max(g.gun.kicks[1], 1.4);
    g.sfx.dash();
  }

  /** Ein Stück des Satzes: in kleinen Schritten, damit er nicht durch eine Mauer schlägt. Er läuft im normalen Tempo aus. */
  move(dt: number, speed: number, terrain: boolean): void {
    const g = this.g;
    const A = g.arena;
    let left = (DIST / TIME) * Math.min(dt, this.t);
    this.t -= dt;
    while (left > 0) {
      const s = Math.min(0.2, left);
      A.moveStep(g, this.dx * s, this.dz * s, PLAYER_R, DASH_STEP);
      // der Satz trägt auf jede Stufe, die er erreicht – und über alles Tiefere hinweg
      if (terrain) g.y = Math.max(g.y, A.groundBox(g.x, g.z, PLAYER_R));
      left -= s;
      this.strike();
    }
    g.vy = 0;
    g.pvx = this.dx * speed;
    g.pvz = this.dz * speed;
    this.rush = 1;
    this.trail(dt);
    if (this.t <= 0) this.land();
  }

  /** So neigt sich die Kamera im Schub in die Kurve (fx, fz = Blickrichtung) */
  lean(fx: number, fz: number): number {
    return this.t > 0 ? (this.dx * -fz + this.dz * fx) * -0.07 : 0;
  }

  /** 0..1..0: der Schub ist ein flacher Satz */
  get hop(): number {
    return this.t > 0 ? Math.sin((1 - this.t / this.len) * Math.PI) : 0;
  }

  // ---------------------------------------------------------------- Rammen

  /** Wen berührt er gerade? Jeden einmal je Schub – aber keinen, der hinter einem steht: wer davonspringt, rammt nicht seinen Verfolger. */
  private strike(): void {
    const g = this.g;
    const A = g.arena;
    const reach = REACH + (g.perks.ember ? REACH_EMBER : 0);
    for (const e of g.enemies) {
      if (e.dashHit === this.id || !g.solidFoe(e) || (e.state === S_DOWN && e.t < DOWN_GRACE)) continue;
      const nx = e.x - g.x,
        nz = e.z - g.z;
      const d = Math.hypot(nx, nz) || 0.001;
      if (d > e.def.radius + reach || Math.abs(e.y - g.y) > 1 || nx * this.dx + nz * this.dz < -0.15) continue;
      if (!A.los(g.x, g.z, e.x, e.z, A.shot)) continue;
      this.ram(e, nx / d, nz / d);
    }
  }

  private ram(e: Enemy, nx: number, nz: number): void {
    const g = this.g;
    const d = e.def;
    const lord = e.type === 'lord',
      heavy = d.knock < HEAVY;
    // (wen die Kette schon einmal erwischt hat, der zählt nicht noch einmal)
    const again = e.dashHit >= this.first;
    e.dashHit = this.id;
    // wer taumelt, den zerreißt es – und das kostet nichts von der Wucht für die anderen
    const mercy = e.reel;
    const full = mercy || d.minor || this.full > 0;
    if (!d.minor && !mercy) this.full--;
    if (mercy) e.proof = 0;
    const y = e.y + d.fly + d.h * 0.5;
    // er fliegt in Richtung des Schubs und dabei nach der Seite, auf der er stand
    // (steht er genau davor, geht es trotzdem etwas zur Seite: sonst läge er danach mitten im Weg)
    const side = this.dx * nz - this.dz * nx >= 0 ? 1 : -1;
    const wx = this.dx * 0.75 + nx * 0.35 - this.dz * side * 0.4,
      wz = this.dz * 0.75 + nz * 0.35 + this.dx * side * 0.4;
    if (g.perks.ember) e.burn = BURN_TIME;
    const lying = g.gang.bodies.length;
    const killed = this.count1(() => {
      this.toss(e, wx, wz, full ? 1 : 0.75);
      g.damage(e, mercy ? e.maxHp * 2 : full ? DMG[g.perks.ram] : g.perks.ember ? 2 : GRAZE, 0, 0, e.x, y, e.z, true, full);
    });
    if (e.state !== S_DYING) {
      if (!heavy) this.topple(e, DAZE, wx, wz);
      else if (g.perks.ram && !lord) g.brood.stun(e, DAZE_HEAVY);
    }
    // wer erschlagen ist, fliegt davon – schneller, als man hinterherkommt, sonst führe man durch ihn hindurch
    for (const b of g.gang.bodies.slice(lying)) {
      const v = heavy ? HURL * (mercy ? 0.6 : 0.35) : HURL;
      b.vx = wx * v;
      b.vz = wz * v;
    }
    if (g.perks.domino && (mercy || !heavy)) this.fling(e, wx, wz, 0);
    if (mercy) {
      this.stop += STOP_MERCY;
      g.mercy.reap(e);
    }
    this.gain(killed, d.minor ? 0.4 : 1);

    this.struck++;
    this.hits++;
    if (!again) this.combo++;
    this.comboT = COUNT_TIME;
    // was man rammt, schlägt im Fallen nicht noch zu – und ein Blähling platzt, wenn man schon hindurch ist
    g.iframes = Math.max(g.iframes, AFTER_RAM);
    g.learn('ramme');
    this.smash(e, y, wx, wz, nx, nz, heavy);
  }

  /** Rückstoß eines Stoßes in Richtung (wx, wz) – wer schwer ist, rührt sich kaum, der Fürst gar nicht. */
  private toss(e: Enemy, wx: number, wz: number, k: number): void {
    if (e.type === 'lord') return;
    const p = THROW * k * (e.def.knock < HEAVY ? 0.12 : 0.55 + 0.45 * Math.min(1, e.def.knock / 3.2));
    e.kx = wx * p;
    e.kz = wz * p;
  }

  /** Er liegt: aus allem gerissen, was er vorhatte, bis er sich aufrappelt. */
  private topple(e: Enemy, secs: number, wx: number, wz: number): void {
    if (e.state === S_DOWN || e.state === S_DYING) return;
    this.g.brood.stun(e, secs);
    e.toss = e.tossLen = e.daze;
    e.tossX = wx;
    e.tossZ = wz;
  }

  /** So viele Kills bringt `act` dem Spieler ein? (kill() zählt auch, was daran hängt) */
  private count1(act: () => void): number {
    const was = this.g.kills;
    act();
    const n = this.g.kills - was;
    this.kills += n;
    return n;
  }

  /** Schwung: jeder Kill verkürzt die Pause. */
  private gain(kills: number, worth = 1): void {
    const lv = this.g.perks.flow;
    if (!lv || kills <= 0 || this.charges >= this.max) return;
    const room = Math.max(0, Math.min(this.wait * FLOW_MAX, this.wait - FLOW_MIN) - this.saved);
    const cut = Math.min(room, this.cool, FLOW[lv] * kills * worth);
    this.saved += cut;
    this.cool -= cut;
  }

  /** Der Aufprall: das Bild stockt, die Kamera ruckt, es splittert, und mit jedem weiteren klingt es höher. */
  private smash(e: Enemy, y: number, wx: number, wz: number, nx: number, nz: number, heavy: boolean): void {
    const g = this.g;
    const n = this.struck;
    const small = !!e.def.minor;
    this.hold((n === 1 ? STOP : STOP_MORE) * (small ? 0.5 : 1));
    this.bump = Math.max(this.bump, small ? 0.4 : heavy ? 1 : 0.8);
    // er steht rechts oder links der Bahn: dorthin reißt es den Kopf
    const side = this.dx * nz - this.dz * nx;
    g.roll = clamp(g.roll + (side >= 0 ? 1 : -1) * (small ? 0.012 : heavy ? 0.045 : 0.03), -0.12, 0.12);
    g.shake = Math.min(1.7, g.shake + (small ? 0.18 : heavy ? 0.7 : 0.45));
    g.feel.ram((small ? 0.4 : heavy ? 1 : 0.8) * (n === 1 ? 1 : 0.6));
    g.screenFlash = Math.max(g.screenFlash, n === 1 && !small ? 0.07 : 0.03);
    // Splitter in Richtung des Stoßes, dazu Staub vom Boden
    const px = e.x - nx * e.def.radius,
      pz = e.z - nz * e.def.radius;
    for (let i = small ? 5 : 12; i > 0; i--) {
      const v = rand(3, 9);
      g.parts.spawn(px, y + rand(-0.2, 0.25), pz, wx * v + rand(-2, 2), rand(0.2, 3), wz * v + rand(-2, 2), rand(0.18, 0.38), i % 3 ? 0.045 : 0.065, i % 3 ? IMPACT : WHITE, 7, 1);
    }
    if (!small) g.parts.burst(e.x, e.y + 0.08, e.z, 5, DUST, 2.2, 0.45, 0.055, 1.6, 0.2);
    g.flashes.push({ x: px, y, z: pz, radius: 2, col: GLINT, t: 0, life: 0.12, ball: 0 });
    if (!small && n % 3 === 1) g.rings.push({ x: e.x, z: e.z, radius: 1.1 + 0.15 * Math.min(6, n), col: GLINT, t: 0, life: 0.26, glow: 0 });
    g.sfx.play(ram(n, small ? 0.5 : 1, heavy));
  }

  /** Das Bild steht einen Augenblick – im ganzen Schub nie länger als STOP_MAX. */
  private hold(secs: number): void {
    const add = Math.min(secs, STOP_MAX - this.held);
    if (add <= 0) return;
    this.held += add;
    this.stop += add;
  }

  // ---------------------------------------------------------------- Einschlag

  /** Der Satz ist zu Ende: Hat er genug getroffen, schlägt er ein – war der nächste schon gedrückt, erst nach dem. */
  private land(): void {
    this.t = 0;
    const g = this.g;
    if (!g.perks.boom || (this.struck === 0 && !this.owes) || this.combo < BOOM_FROM) return;
    if (this.want > 0 && this.charges > 0) {
      this.owes = true;
      return;
    }
    this.owes = false;
    this.boom();
  }

  private boom(): void {
    const g = this.g;
    const A = g.arena;
    const n = Math.min(this.combo, BOOM_FULL);
    const R = 2.4 + 0.3 * (n - BOOM_FROM);
    const { col } = PERKS.boom;
    this.booms++;
    const near = g.enemies.filter((e) => g.solidFoe(e) && Math.hypot(e.x - g.x, e.z - g.z) <= R + e.def.radius && A.los(g.x, g.z, e.x, e.z, A.shot));
    this.gain(this.count1(() => g.discharge.shock(R, n >= 8 ? 6 : n >= 5 ? 4 : 3, 10, BLAST, 34 + n * 4)));
    for (const e of near) if (e.def.knock >= HEAVY) this.topple(e, DAZE, e.x - g.x, e.z - g.z);
    g.flashes.push({ x: g.x + this.dx * 0.9, y: g.y + 0.35, z: g.z + this.dz * 0.9, radius: R + 2, col: [col[0] * 0.5, col[1] * 0.5, col[2] * 0.5], t: 0, life: 0.3, ball: 0 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      g.parts.spawn(g.x + Math.cos(a) * 0.6, g.y + 0.1, g.z + Math.sin(a) * 0.6, Math.cos(a) * rand(2, 4), rand(2, 5), Math.sin(a) * rand(2, 4), rand(0.4, 0.8), 0.07, DUST, 9, 0.2);
    }
    g.addDecal(g.x, g.z, R * 0.55, [0.12, 0.1, 0.1]);
    g.shake = Math.min(2.4, g.shake + 0.9 + n * 0.08);
    g.feel.blast(g.x, g.z, 0.8);
    g.screenFlash = Math.max(g.screenFlash, 0.12);
    this.stop += STOP_BOOM;
    g.sfx.play(burstUp(n));
    g.notes.tick('EINSCHLAG', col);
  }

  // ---------------------------------------------------------------- Domino

  private fling(who: Enemy, wx: number, wz: number, gen: number): void {
    const p = THROW * 0.75;
    this.flung.push({ who, x: who.x, y: who.y, z: who.z, vx: wx * p, vz: wz * p, left: DOMINO_HITS, gen });
  }

  /** Wer fliegt, reißt mit, wen er trifft – und der wieder den Nächsten. */
  private tumble(dt: number): void {
    const g = this.g;
    const A = g.arena;
    const k = Math.exp(-6 * dt);
    // (wer in dieser Runde dazukommt, ist erst im nächsten Bild dran)
    const list = this.flung;
    this.flung = [];
    for (const f of list) {
      const { who } = f;
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      f.vx *= k;
      f.vz *= k;
      const v = Math.hypot(f.vx, f.vz);
      if (v < DOMINO_SLOW || A.isSolid(f.x, f.z)) continue;
      for (const o of g.enemies) {
        if (f.left <= 0) break;
        // (wen derselbe Schub schon erwischt hat, der fliegt ja selbst; und zwei auf einmal reißen einen nur einmal um)
        if (o === who || o.dashHit === this.id || o.jolt > 0 || !g.solidFoe(o)) continue;
        const nx = o.x - f.x,
          nz = o.z - f.z;
        const d = Math.hypot(nx, nz) || 0.001;
        if (d > o.def.radius + who.def.radius + 0.2 || Math.abs(o.y - f.y) > 1) continue;
        f.left--;
        o.jolt = 0.45;
        const wx = (f.vx / v) * 0.7 + (nx / d) * 0.5,
          wz = (f.vz / v) * 0.7 + (nz / d) * 0.5;
        const y = o.y + o.def.fly + o.def.h * 0.5;
        this.gain(
          this.count1(() => {
            this.toss(o, wx, wz, 0.8);
            g.damage(o, DOMINO_DMG, 0, 0, o.x, y, o.z, true);
          }),
        );
        this.dominoes++;
        this.combo++;
        this.comboT = COUNT_TIME;
        if (o.def.knock >= HEAVY) {
          this.topple(o, DAZE * 0.8, wx, wz);
          if (f.gen + 1 < DOMINO_GEN) this.fling(o, wx, wz, f.gen + 1);
        }
        g.parts.burst(o.x, y, o.z, 7, PERKS.domino.col, 3, 0.4, 0.05, 1.6);
        g.sfx.bump(g.volAt(o.x, o.z));
        f.vx *= 0.6;
        f.vz *= 0.6;
      }
      if (f.left > 0) this.flung.push(f);
    }
  }

  // ---------------------------------------------------------------- Bild

  /** Fahrtwind: Funken, die an der Kamera vorbeirasen; mit Glutsprung eine Feuerspur am Boden. */
  private trail(dt: number): void {
    const g = this.g;
    const rx = -this.dz,
      rz = this.dx;
    const n = Math.max(1, Math.round(dt * 240));
    for (let i = 0; i < n; i++) {
      const f = rand(2, 5.5),
        s = rand(0.5, 1.6) * (Math.random() < 0.5 ? -1 : 1);
      g.parts.spawn(g.x + this.dx * f + rx * s, g.y + rand(0.15, 1.15), g.z + this.dz * f + rz * s, -this.dx * 9, 0, -this.dz * 9, 0.22, 0.045, WIND, 0, 1);
    }
    if (!g.perks.ember) return;
    for (let i = 0; i < 2; i++) {
      g.parts.spawn(g.x + rand(-0.25, 0.25), g.y + 0.05, g.z + rand(-0.25, 0.25), rand(-0.3, 0.3), rand(0.8, 2), rand(-0.3, 0.3), rand(0.4, 0.8), 0.07, FLAME[Math.floor(Math.random() * 3)], -1.2, 1);
    }
  }

  /** Jedes Bild: wer noch fliegt, und was abklingt. */
  update(dt: number): void {
    if (this.flung.length) this.tumble(dt);
    this.chainT = Math.max(0, this.chainT - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    this.tipT = Math.max(0, this.tipT - dt);
    this.fresh = Math.max(0, this.fresh - dt * 4);
    this.since += dt;
    this.bump = Math.max(0, this.bump - dt * 6);
    if (this.t <= 0) this.rush = Math.max(0, this.rush - dt * 5);
  }
}
