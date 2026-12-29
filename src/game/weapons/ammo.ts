// Munition: wie viel der Spieler bei sich trägt, was Gegner davon fallen lassen, und was am Boden liegt.
//
// Jede Waffe hat ihre eigene Sorte (AMMO); fallen lässt ein Gegner nur, wofür der Spieler eine Waffe hat (Bearer). Wie oft
// etwas fällt, ist kein Würfelspiel: Jeder Gefallene legt in eine unsichtbare Kasse, was er an Kugeln kostet (BRINGS), und wer
// knapp ist, bekommt mehr. Ist genug darin, lässt der Nächste ein Stück fallen, das zu ihm passt. Jede Sorte hat ihre eigene
// Kasse: Eine zweite Waffe nimmt der ersten nichts weg.
//
// Niemand sitzt fest: ist alles verschossen, lässt jeder Gefallene etwas da, und liegt nichts mehr herum, steht am Depot
// eine Schachtel bereit. (Zuschlagen kann man dann auch, siehe pistol.ts.)
//
// Auch Waffen liegen hier, geladen: wer eine solche noch brauchen kann, nimmt sie; sonst nur ihre Kugeln. Fallen lassen sie
// Brecher, Gardisten und Söldner, bis man alles hat (ARMED).
//
// In der Gruft ist es dasselbe, nur bringt dort jede Art, was sie an Nachschub kostet (brings), Waffen liegen in der Arena bereit
// (offer), und die Pistole geht nie aus: ihr Vorrat ist unendlich (Terms.endless), für sie fällt nichts.
//
// Von außen: die Regeln rufen falls (ein Gegner ist erlegt), supply (eine Welle ist geschafft), gift (ein Fund in einem
// verschlossenen Raum), update, draw und lights; Waffen nehmen mit load, was sie brauchen. Was der Spieler trägt, sagt Bearer.
// Gezeichnet sind die Funde in art/waffen/munition.ts.
import { FLUG, fund, type Fund, type Sorte } from '../../art/waffen/munition';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { land, take } from '../../klang/munition';
import { WHITE } from '../common';
import type { EType } from '../data/enemies';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Spot } from '../rules/rules';

/**
 * most: so viel trägt er im Vorrat – und so viel mit zwei Waffen dafür (pair). worth: so viele Kugeln der Pistole ist eine davon
 * wert. share: so viel vom Wert eines Gefallenen kommt in ihre Kasse. holds: so viel steckt in jedem Fund.
 */
export const AMMO: Record<Sorte, { start: number; most: number; pair: number; worth: number; share: number; holds: Record<Fund, number> }> = {
  fuenfzig: { start: 24, most: 56, pair: 80, worth: 1, share: 1, holds: { lose: 4, magazin: 8, schachtel: 16, waffe: 8 } },
  kaliber12: { start: 0, most: 24, pair: 24, worth: 2.4, share: 0.5, holds: { lose: 2, magazin: 4, schachtel: 8, waffe: 6 } },
  neun: { start: 0, most: 96, pair: 144, worth: 0.42, share: 0.45, holds: { lose: 8, magazin: 20, schachtel: 40, waffe: 32 } },
};
/** Vorräte vergleicht man so: ein voller zählt wie dieser */
const FULL = AMMO.fuenfzig.most;
export const BRASS: RGB = [1, 0.8, 0.36];
/** Die Waffe dazu: was dasteht, wenn sie einem Gegner aus der Hand fällt – und wenn man sie aufhebt */
type Words = readonly [falls: string, got: string];
const WEAPON: Record<Sorte, Words> = {
  fuenfzig: ['EINE ZWEITE ADLER!', 'DOPPEL-ADLER!'],
  kaliber12: ['HOL DIR SEINE FLINTE!', 'KEILER 12!'],
  neun: ['HOL DIR SEINE MP!', 'WESPE 9!'],
};
/** ... und wenn er schon eine davon hat */
const SECOND: Partial<Record<Sorte, Words>> = { neun: ['HOL DIR DIE ZWEITE WESPE!', 'DOPPEL-WESPE!'] };
/** In verschlossenen Räumen liegt die erste davon, die er noch brauchen kann */
const GIFTS: readonly Sorte[] = ['kaliber12', 'neun', 'fuenfzig'];

/** So viele Kugeln kostet einer etwa, samt denen, die danebengehen – und was er bei sich trägt */
const BRINGS: Partial<Record<EType, [number, Fund]>> = {
  thug: [1.9, 'lose'],
  gunner: [2.3, 'magazin'],
  trooper: [3.4, 'magazin'],
  merc: [8, 'magazin'],
  heavy: [13, 'schachtel'],
  // (die beiden rufen keinen Nachschub auf den Plan, also stehen sie hier)
  thief: [6, 'magazin'],
  lord: [20, 'schachtel'],
};
/** Wer eine Waffe fallen lässt, wenn sie dem Spieler noch fehlt – die erste zuerst. Brecher und Gardist tragen sie selbst, der Söldner hat eine ADLER im Holster. */
const ARMED: Partial<Record<EType, readonly Sorte[]>> = { heavy: ['kaliber12', 'fuenfzig'], trooper: ['neun'], merc: ['fuenfzig'] };
/** In der Gruft: so viele Kugeln je Punkt, den einer an Nachschub kostet – und ab so vielen Punkten trägt er eine Schachtel */
const CRYPT_WORTH = 2.7,
  CRYPT_BIG = 5;
/** Was einer in die Kasse legt, und worin er es bei sich trägt (null: Kleinvieh trägt nichts, es zählt nur mit) */
const brings = (e: Enemy): readonly [number, Fund | null] | undefined =>
  BRINGS[e.type] ?? (e.def.human ? undefined : [e.def.cost * CRYPT_WORTH, e.def.minor ? null : e.def.cost >= CRYPT_BIG ? 'schachtel' : 'magazin']);
const SIZE: Record<Fund, 0 | 1 | 2> = { lose: 0, magazin: 1, schachtel: 2, waffe: 2 };

/** Punkte der Zeichnung je Einheit der Welt (wie bei den Gegnern) */
const PPU = 56;
/** So nah hebt man es auf, ab hier kommt es einem entgegen */
const TAKE = 0.6,
  PULL = 1.9;
/** Mit Seelensog kommt es aus der Ferne */
const PULL_FAR = 11;
/** So lange (s) bleibt etwas liegen; davor blinkt es */
const LIE = 100,
  BLINK = 5;
/** So lange (s) ohne eine Kugel und ohne Fund, dann hilft das Depot */
const HELP = 1.4;

/** Was der Spieler in Händen hält */
export interface Bearer {
  /** für welche Sorten er Waffen hat */
  sorts(): readonly Sorte[];
  /** wie viel davon in ihnen steckt, und ob es zwei sind */
  loaded(s: Sorte): number;
  pair(s: Sorte): boolean;
  /** Kann er noch eine solche Waffe tragen? Und: hier ist sie. */
  wants(s: Sorte): boolean;
  arm(s: Sorte): void;
}

export interface Lying extends Spot {
  sort: Sorte;
  find: Fund;
  n: number;
  y: number;
  vx: number;
  vy: number;
  vz: number;
  /** im Flug: wie weit überschlagen, wie schnell */
  turn: number;
  spin: number;
  hops: number;
  still: boolean;
  /** fliegt dem Spieler zu, gleich wie weit er weg ist */
  homing: boolean;
  /** steht in einer Lichtsäule: weithin zu sehen */
  beam: boolean;
  t: number;
  flip: boolean;
}

const tmpL: [number, number, number] = [1, 1, 1];

export class Ammo {
  /** Vorrat je Sorte, ohne das, was in den Waffen steckt */
  readonly stock: Record<Sorte, number>;
  readonly lying: Lying[] = [];
  /** eben aufgehoben: wovon wie viel, und wie lange das her ist (für die Anzeige) */
  readonly got: { sort: Sorte; n: number; t: number } = { sort: 'fuenfzig', n: 0, t: 9 };
  /** Zahlen für die Balance (?sim): gefunden, Sekunden ganz ohne Munition, Hilfen vom Depot */
  readonly log = { found: 0, dry: 0, help: 0 };
  private purse: Record<Sorte, number> = { fuenfzig: 4, kaliber12: 0, neun: 0 };
  private dryT = 0;
  private fullT = 0;

  constructor(
    private readonly g: Game,
    private readonly bearer: Bearer,
  ) {
    this.stock = Object.fromEntries((Object.keys(AMMO) as Sorte[]).map((s) => [s, AMMO[s].start])) as Record<Sorte, number>;
  }

  /** Eine Etage höher: was man bei sich hat, kommt mit */
  inherit(prev: Ammo): void {
    Object.assign(this.stock, prev.stock);
    Object.assign(this.log, prev.log);
    Object.assign(this.purse, prev.purse);
  }

  /** Eine Waffe wird geladen: gibt her, was da ist, höchstens `want` */
  load(s: Sorte, want: number): number {
    const n = Math.min(want, this.stock[s]);
    this.stock[s] -= n;
    return n;
  }

  /** Vorrat und was in der Waffe steckt */
  total(s: Sorte): number {
    return this.stock[s] + this.bearer.loaded(s);
  }

  /** So viel trägt er höchstens im Vorrat */
  most(s: Sorte): number {
    return this.bearer.pair(s) ? AMMO[s].pair : AMMO[s].most;
  }

  /** Vorrat, gemessen an dem, was er davon tragen kann */
  private measure(s: Sorte): number {
    return (this.total(s) * FULL) / this.most(s);
  }

  /** Wie viel er noch für die Waffe hat, für die er am meisten hat: ist das wenig, wird es ernst */
  get best(): number {
    return Math.max(...this.bearer.sorts().map((s) => this.measure(s)));
  }

  /** Hat er gar nichts mehr, womit er schießen könnte? */
  get out(): boolean {
    return this.bearer.sorts().every((s) => this.total(s) === 0);
  }

  /** Wofür er am wenigsten hat, gemessen an dem, was er tragen kann */
  private get scarce(): Sorte {
    return this.bearer.sorts().reduce((a, b) => (this.total(b) / this.most(b) < this.total(a) / this.most(a) ? b : a));
  }

  // ---------------------------------------------------------------- Woher sie kommt

  /** Der Spieler hat ihn erlegt */
  falls(e: Enemy): void {
    const has = brings(e);
    if (!has) return;
    const [worth, own] = has;
    const y = e.y + e.def.h * 0.55;
    const arm = this.lacks(ARMED[e.type] ?? []);
    if (arm) {
      this.toss(arm, 'waffe', e.x, e.z, y);
      this.tell(this.words(arm)[0], 2.6);
      return;
    }
    for (const s of this.bearer.sorts()) {
      if (this.stock[s] === Infinity) continue;
      const { holds, worth: each, share } = AMMO[s];
      const have = this.measure(s);
      const need = have <= 10 ? 2.7 : have <= 22 ? 1.9 : have <= 40 ? 1.1 : have < FULL ? 0.65 : 0.25;
      // (mit zweien geht mehr daneben)
      this.purse[s] += worth * need * share * (this.bearer.pair(s) ? 1.25 : 1) * Math.sqrt(this.g.rules.loot.odds);
      if (!own) continue;
      // wer nur ein paar Patronen in der Tasche hätte, hat ein ganzes Magazin dabei, wenn so viel fällig ist
      const find: Fund = own === 'lose' && this.purse[s] >= holds.magazin * each ? 'magazin' : own;
      const cost = holds[find] * each;
      // (für die Pistole lässt der Brecher immer etwas da – und jeder, wenn sie ganz leer ist)
      const sure = share === 1 && (own === 'schachtel' || have === 0);
      if (this.purse[s] < cost * 0.85 && !sure) continue;
      this.purse[s] = Math.max(-AMMO.fuenfzig.holds.magazin, this.purse[s] - cost);
      this.toss(s, find, e.x, e.z, y);
    }
  }

  /** Vom Depot fliegt ihm für jede Waffe etwas zu, wenn er es brauchen kann: eine Schachtel oder ein Magazin */
  supply(): void {
    const { x, z } = this.g.altar;
    this.bearer.sorts().forEach((s, i) => {
      const k = this.total(s) / this.most(s);
      if (k <= 0.85) this.put(s, k < 0.55 ? 'schachtel' : 'magazin', x + 0.4 - i * 0.5, this.g.arena.baseAt(x, z) + 1 + i * 0.4, z).homing = true;
    });
  }

  /** Liegt bereit, wo man es finden soll */
  lay(find: Fund, x: number, z: number, s = this.scarce): void {
    this.put(s, find, x, this.g.arena.groundAt(x, z), z).still = true;
  }

  /** Es liegt in der Arena bereit, weithin zu sehen: diese Waffe – oder eine Schachtel für die, die es am nötigsten hat */
  offer(w: { sort: Sorte; name: string } | null, at: Spot): void {
    const s = w?.sort ?? this.scarce;
    if (this.stock[s] === Infinity) return;
    const g = this.g;
    const y = g.arena.groundAt(at.x, at.z);
    // (eine liegengebliebene verschwindet)
    for (let i = this.lying.length - 1; i >= 0; i--) if (this.lying[i].beam) this.lying.splice(i, 1);
    const p = this.put(s, w ? 'waffe' : 'schachtel', at.x, y, at.z);
    p.still = p.beam = true;
    this.tell(w ? w.name + ' LIEGT BEREIT' : 'MUNITION LIEGT BEREIT', 3.2);
    g.flashes.push({ x: at.x, y: y + 1, z: at.z, radius: 8, col: BRASS, t: 0, life: 0.6, ball: 0.7 });
    g.parts.burst(at.x, y + 0.8, at.z, 22, BRASS, 3.5, 0.8, 0.05, 2.5);
    g.sfx.armSpawn();
  }

  /** In einem Raum, der verschlossen war: eine Schachtel – und daneben eine Waffe, wenn er sie noch brauchen kann */
  gift(x: number, z: number): void {
    this.lay('schachtel', x, z);
    const arm = this.lacks(GIFTS);
    if (!arm) return;
    const at = this.near({ x, z }, 0.8) ?? { x, z };
    this.lay('waffe', at.x, at.z, arm);
  }

  /** Welche dieser Waffen ihm noch fehlt (und auch nirgends liegt) */
  private lacks(some: readonly Sorte[]): Sorte | null {
    return some.find((s) => this.bearer.wants(s) && !this.lying.some((p) => p.find === 'waffe' && p.sort === s)) ?? null;
  }

  private words(s: Sorte): Words {
    return (this.bearer.sorts().includes(s) && SECOND[s]) || WEAPON[s];
  }

  private tell(text: string, time: number): void {
    this.g.notes.tick(text, BRASS, time);
  }

  /** Es fällt ihm aus der Hand: ein Bogen vom Spieler weg oder zur Seite, je nachdem, wo Platz ist */
  private toss(s: Sorte, find: Fund, x: number, z: number, y: number): void {
    const p = this.put(s, find, x, y, z);
    const a = Math.atan2(this.g.z - z, this.g.x - x) + (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.9);
    const v = 0.9 + Math.random() * 0.6;
    p.vx = Math.cos(a) * v;
    p.vz = Math.sin(a) * v;
    p.vy = 2.1 + Math.random() * 0.6;
    p.spin = (1.3 + Math.random() * 0.8) * (Math.random() < 0.5 ? -1 : 1);
  }

  private put(sort: Sorte, find: Fund, x: number, y: number, z: number): Lying {
    const p: Lying = { sort, find, n: AMMO[sort].holds[find], x, y, z, vx: 0, vy: 0, vz: 0, turn: Math.random(), spin: 1, hops: 0, still: false, homing: false, beam: false, t: 0, flip: Math.random() < 0.5 };
    this.lying.push(p);
    return p;
  }

  /** Was außerhalb dieser Fläche liegt, ist verloren (Überfall: das Schott ist hinter ihm zugefallen) */
  leave(kept: (x: number, z: number) => boolean): void {
    for (let i = this.lying.length - 1; i >= 0; i--) if (!kept(this.lying[i].x, this.lying[i].z)) this.lying.splice(i, 1);
  }

  /** Nichts mehr da, auch nicht am Boden: am Depot steht eine Schachtel bereit */
  private help(): void {
    const g = this.g;
    const at = this.near(g.rules.altar) ?? this.near(g.arena.def.altar) ?? { x: g.x, z: g.z };
    this.lay('schachtel', at.x, at.z);
    this.log.help++;
    g.flashes.push({ x: at.x, y: g.arena.groundAt(at.x, at.z) + 0.6, z: at.z, radius: 6, col: BRASS, t: 0, life: 0.8, ball: 0 });
    this.tell('MUNITION AM ' + g.rules.place, 3);
  }

  /** Die freie Stelle neben dem Depot, an die man herankommt – mindestens so weit weg */
  private near({ x, z }: Spot, away = 0): Spot | null {
    const A = this.g.arena;
    let best: Spot | null = null,
      far = 1e9;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const cx = Math.floor(x) + dx + 0.5,
        cz = Math.floor(z) + dz + 0.5;
      if (A.collides(cx, cz, 0.3) || !A.reachable(cx, cz) || (A.flowWalk[Math.floor(cz) * A.w + Math.floor(cx)] ?? -1) < 0) continue;
      const d = Math.hypot(cx - x, cz - z);
      if (d >= far || d < away) continue;
      far = d;
      best = { x: cx, z: cz };
    }
    return best;
  }

  /** Liegt irgendwo eine Waffe, die er nehmen würde? */
  get weapon(): Lying | null {
    return this.lying.find((p) => this.arms(p)) ?? null;
  }

  /** Der nächste Fund, den er brauchen kann – `within` = höchstens so weit weg */
  nearest(within = 1e9): Lying | null {
    let best: Lying | null = null;
    for (const p of this.lying) {
      const d = Math.hypot(p.x - this.g.x, p.z - this.g.z);
      if (d >= within || !this.fits(p)) continue;
      within = d;
      best = p;
    }
    return best;
  }

  // ---------------------------------------------------------------- Jedes Bild

  private arms(p: Lying): boolean {
    return p.find === 'waffe' && this.bearer.wants(p.sort);
  }

  private fits(p: Lying): boolean {
    return this.arms(p) || this.stock[p.sort] < this.most(p.sort);
  }

  /** depot: kann es ihm gerade aushelfen? (nicht mehr, wenn er schon im Aufzug fährt) */
  update(dt: number, depot: boolean): void {
    const g = this.g;
    this.got.t += dt;
    this.fullT -= dt;
    if (this.out && !g.dead) {
      this.log.dry += dt;
      this.dryT = this.lying.length || !depot ? 0 : this.dryT + dt;
      if (this.dryT > HELP) {
        this.dryT = 0;
        this.help();
      }
    } else this.dryT = 0;
    for (let i = this.lying.length - 1; i >= 0; i--) {
      const p = this.lying[i];
      p.t += dt;
      const d = Math.hypot(g.x - p.x, g.z - p.z);
      if (!g.dead && d < TAKE && Math.abs(p.y - g.y) < 1.4 && this.pick(p)) this.lying.splice(i, 1);
      else if (p.t > LIE && !this.out && !g.director.resting && !this.arms(p)) this.lying.splice(i, 1);
      else this.move(p, d, dt);
    }
  }

  private pick(p: Lying): boolean {
    const g = this.g;
    if (!this.fits(p)) {
      if (this.fullT <= 0) {
        this.tell('MEHR KANNST DU NICHT TRAGEN', 1.2);
      }
      // (erst wieder, wenn er weg war)
      this.fullT = 1.5;
      return false;
    }
    if (this.arms(p)) {
      this.tell(this.words(p.sort)[1], 2.6);
      this.bearer.arm(p.sort);
      g.parts.burst(p.x, g.y + 0.4, p.z, 18, BRASS, 2.2, 0.6, 0.04, 2);
      g.sfx.play(take, 2);
      return true;
    }
    const n = Math.min(p.n, this.most(p.sort) - this.stock[p.sort]);
    this.stock[p.sort] += n;
    this.log.found += n;
    this.got.n = this.got.t < 0.8 && this.got.sort === p.sort ? this.got.n + n : n;
    this.got.sort = p.sort;
    this.got.t = 0;
    g.parts.burst(p.x, g.y + 0.35, p.z, 5 + SIZE[p.find] * 3, BRASS, 1.6, 0.4, 0.035, 2);
    g.sfx.play(take, SIZE[p.find]);
    return true;
  }

  private move(p: Lying, d: number, dt: number): void {
    const g = this.g;
    const A = g.arena;
    const pull = p.homing || d < (g.perks.magnet ? PULL_FAR : PULL);
    if (pull && !g.dead && d > 0.01 && (p.homing || p.t > 0.45) && this.fits(p)) {
      const step = Math.min(d, (p.homing || d > PULL ? 9 : 8 - d * 2) * dt);
      p.x += ((g.x - p.x) / d) * step;
      p.z += ((g.z - p.z) / d) * step;
      p.y += (g.y + (d < 1.2 ? 0.2 : 0.35) - p.y) * Math.min(1, dt * 7);
      p.turn += p.spin * dt * 0.8;
      p.still = false;
      p.vy = 0;
      return;
    }
    if (p.still) return;
    p.vy -= 8.5 * dt;
    p.turn += p.spin * dt;
    const nx = p.x + p.vx * dt,
      nz = p.z + p.vz * dt;
    if (A.collides(nx, p.z, 0.12)) p.vx *= -0.4;
    else p.x = nx;
    if (A.collides(p.x, nz, 0.12)) p.vz *= -0.4;
    else p.z = nz;
    p.y += p.vy * dt;
    const floor = A.groundAt(p.x, p.z);
    if (p.y > floor || p.vy > 0) return;
    p.y = floor;
    if (p.hops++ < 2) g.sfx.play(land, SIZE[p.find], g.volAt(p.x, p.z) * (p.hops > 1 ? 0.4 : 1));
    p.vy *= -0.3;
    p.vx *= 0.5;
    p.vz *= 0.5;
    if (p.vy < 0.35) p.still = true;
  }

  // ---------------------------------------------------------------- Bild

  /** Ein schwacher Schein, damit man es auch im Halbdunkel liegen sieht */
  lights(L: LightSet): void {
    for (const p of this.lying) {
      if (this.arms(p)) {
        // (eine Waffe leuchtet kräftiger, und sie pulst: an ihr läuft man nicht vorbei)
        const k = 0.75 + 0.25 * Math.sin(p.t * 3.4);
        L.add(p.x, p.y + 0.5, p.z, 3.4, 0.7 * k, 0.55 * k, 0.28 * k);
      } else L.add(p.x, p.y + 0.3, p.z, 1.8, 0.34, 0.25, 0.1);
    }
  }

  draw(r: Renderer, rx: number, rz: number, cam: Camera): void {
    for (const p of this.lying) {
      const arms = this.arms(p);
      if (p.t > LIE - BLINK && !arms && Math.floor(p.t * 8) & 1) continue;
      const n = p.still ? FLUG : (((Math.floor(p.turn * FLUG) % FLUG) + FLUG) % FLUG);
      const name = 'fund_' + p.sort + p.find + n;
      const b = fund(p.sort, p.find, n);
      if (!r.rects[name] && !r.addSprite(name, b.pix)) continue;
      r.lights.sample(p.x, p.y + 0.15, p.z, tmpL, 0.4);
      // (sein eigener Schein darf es nicht ausbleichen, blankes Metall schon gar nicht)
      const most = p.find === 'waffe' ? 0.74 : 0.92;
      const top = Math.max(tmpL[0], tmpL[1], tmpL[2], most) / most;
      for (let i = 0; i < 3; i++) tmpL[i] /= top;
      const w = b.pix.w / PPU,
        h = b.pix.h / PPU;
      // alle anderthalb Sekunden läuft ein Glanz darüber
      const glint = Math.max(0, 1 - ((p.t + p.x) % 1.5) * 4);
      r.shadows.floorDisc(p.x, this.g.arena.surfaceAt(p.x, p.z) + 0.01, p.z, w * 0.5, 0, 0, 0, 0.5);
      r.world.billboard(r.rects[name], rx, rz, p.x, p.y + (p.still ? 0.004 : 0), p.z, w, h, tmpL, WHITE, 1, glint * 0.14, 0.05 + glint * 0.12, p.flip && p.find !== 'schachtel');
      if (arms) r.add.disc(rx, rz, p.x, p.y + h * 0.5, p.z, 0.55, BRASS[0], BRASS[1], BRASS[2], 0.1 + 0.05 * Math.sin(p.t * 3.4));
      if (p.beam) {
        const k = 0.75 + 0.25 * Math.sin(p.t * 5);
        r.add.beam(p.x, p.y + 0.3, p.z, p.x, p.y + 9, p.z, cam.x, cam.y, cam.z, 0.16, ...BRASS, 0.1 * k);
        r.add.beam(p.x, p.y + 0.3, p.z, p.x, p.y + 9, p.z, cam.x, cam.y, cam.z, 0.045, ...BRASS, 0.34 * k);
        r.add.ring(p.x, this.g.arena.surfaceAt(p.x, p.z) + 0.03, p.z, 0.5 + 0.12 * Math.sin(p.t * 3), ...BRASS, 0.5);
      }
      if (glint > 0) r.add.disc(rx, rz, p.x, p.y + h * 0.5, p.z, 0.26, BRASS[0], BRASS[1], BRASS[2], 0.14 * glint);
    }
  }
}
