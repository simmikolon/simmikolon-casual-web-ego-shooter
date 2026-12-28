// Das Relikt: die eine Waffe, die der Spieler in den Arenen trägt und die mit ihm wächst (gezeichnet in art/waffen/relikt.ts, im
// Bild in hud/relic.ts). Vier Dinge formen sie, und jedes hat seine eigene Quelle:
//
//   Kills    lassen sie wachsen, in drei Stufen: Sie schießt dann anders, nicht nur härter
//   Kerne    vom Altar geben ihr einen anderen Kopf (Schuss: CAST unten). Einer bleibt drin, bis man ihn tauscht; derselbe noch
//            einmal macht ihn stärker
//   Segen    bauen sie aus: Der passende vollendet den Kern (MASTER), der Zwilling legt eine zweite in die linke Hand
//   Rausch   lässt sie nur glühen und schneller schießen und laden – er ändert nichts an ihrer Form
//
// Begrenzt ist sie durch ihr Magazin und den Vorrat: Ampullen fallen von dem, was sie erlegt, und nach jeder Welle bringt der Altar
// welche. Ist alles leer, sammelt sie sich selbst ein halbes Magazin – das dauert, aber man steht nie mit leeren Händen da.
//
// Wie stark sie ist, richtet sich nach den Wellen, und die sind für das alte Arsenal gemacht (?waffen=alt): kalt 3,6 Schaden in
// der Sekunde, im vollen Rausch um die 15. Ein Ghul (3 Leben) fällt ohne Kern nie auf einen Schuss, sonst merkte man von Kern
// und Stufe nichts.
//
// Von außen: die Regeln rufen update, falls und present, Game open und take, die Wahl am Altar choose.
import { type Gestalt, MAGAZIN, type Stufe } from '../../art/waffen/relikt';
import { clamp, rand } from '../../core/util';
import type { RGB } from '../../gfx/renderer';
import * as klang from '../../klang/relikt';
import { ALTAR_Y, BURN_TIME, EYE, FLAME } from '../common';
import { type CoreKind, CORES } from '../data/arms';
import type { PerkId } from '../data/perks';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import { IMPACT } from './gun';

/** Diese Kerne passen hinein */
export type RelicCore = Extract<CoreKind, 'arc' | 'blast' | 'plasma' | 'saw' | 'burn'>;
export const RELIC_CORES: readonly RelicCore[] = ['arc', 'blast', 'plasma', 'saw', 'burn'];
/** Ohne Kern leuchtet sie wie der Mond */
export const MOON: RGB = [0.56, 0.68, 1];
/** Welcher Segen einen Kern vollendet, und wie sie dann heißt */
export const MASTER: Record<RelicCore, { perk: PerkId; name: string }> = {
  arc: { perk: 'calm', name: 'DAUERSTRAHL' },
  blast: { perk: 'heavy', name: 'MÖRSER' },
  plasma: { perk: 'twin', name: 'DOPPELPLASMA' },
  saw: { perk: 'vamp', name: 'BLUTSÄGE' },
  burn: { perk: 'ember', name: 'FLAMMENWERFER' },
};
/** Was sie mit ihm tut, in einer Zeile */
export const TIP: Record<RelicCore, string> = {
  arc: 'SPRINGT VON GEGNER ZU GEGNER',
  blast: 'SCHWER: JEDER SCHUSS EXPLODIERT',
  plasma: 'DAUERFEUER, DAS SCHILDE BRICHT',
  saw: 'DURCHSCHLÄGT ALLES, PRALLT AB',
  burn: 'FÜR NAH: SETZT ALLES IN BRAND',
};
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'] as const;

type Kern = RelicCore | 'leer';
interface Cast {
  /** Pause zwischen zwei Schüssen (s) und Schaden – und dasselbe, wenn der Kern vollendet ist */
  pace: number;
  dmg: number;
  masterPace: number;
  masterDmg: number;
  /** Rückstoß im Bild */
  kick: number;
}
const CAST: Record<Kern, Cast> = {
  leer: { pace: 0.36, dmg: 1.5, masterPace: 0.36, masterDmg: 1.5, kick: 1 },
  // (Dauerstrahl und Flammenwerfer schießen nicht mehr, sie laufen: Das hier ist ein Tick)
  arc: { pace: 0.42, dmg: 1.5, masterPace: 0.09, masterDmg: 0.44, kick: 0.9 },
  blast: { pace: 0.8, dmg: 1.2, masterPace: 0.95, masterDmg: 1.6, kick: 2 },
  plasma: { pace: 0.15, dmg: 0.86, masterPace: 0.11, masterDmg: 0.84, kick: 0.45 },
  saw: { pace: 0.68, dmg: 1.9, masterPace: 0.6, masterDmg: 2.1, kick: 1.5 },
  burn: { pace: 0.5, dmg: 1.3, masterPace: 0.08, masterDmg: 0.24, kick: 1.1 },
};
/** So lange (s) reicht im Dauerfeuer eine Ampulle */
const STREAM = 0.3;
/** So viel mehr Schaden macht jede Stufe, jede Verstärkung des Kerns, das schwere Kaliber (das dafür bremst) */
const GROWN = [1, 1.22, 1.42] as const,
  BOOST = 0.18,
  HEAVY = 1.35,
  HEAVY_PACE = 1.12;
/** Zwei schießen abwechselnd: zusammen so viel öfter als eine – aber nie schneller als so (s), sonst klingt es wie eine MG */
const TWO = 0.76,
  TWO_LEAST = 0.24;
/** Die Orgelpfeifen der Stufen II und III: in diesen Winkeln fliegen die kleinen Geschosse neben dem Schuss */
const PIPES: readonly (readonly number[])[] = [[], [-0.1, 0.1], [-0.3, -0.2, -0.1, 0.1, 0.2, 0.3]];
const PIPE_DMG = 0.6,
  PIPE_REACH = 12;
/** Feuerstoß: Reichweite und halber Winkel je Stufe */
const FIRE_REACH = [5.6, 6.4, 7.2] as const,
  FIRE_FAN = [0.24, 0.3, 0.36] as const;

/** So viele Kills (Kleinvieh zählt halb, Große mehr) braucht sie von I nach II und von II nach III */
const GROW = [45, 110] as const;
/** Laden (s) je Stufe – und mit zweien, wo die andere solange weiterschießt; ist der Vorrat leer, dauert es so viel länger */
const LOAD = [0.95, 1.05, 1.15, 1.3] as const,
  LOAD_POOR = 1.8;
/** Augenblicke darin (0..1): das neue Magazin gleitet hinein, es rastet ein */
export const LOAD_IN = 0.52,
  LOAD_LOCK = 0.76;
/** Vorrat in Magazinen: am Anfang, höchstens */
const RESERVE = 4,
  RESERVE_MAX = 7;
/** Magazine in einer Handvoll Ampullen, und wie viel Leben dafür fallen muss */
const VIAL = 1.5,
  VIAL_HP = 30;
/** So lange (s) dauert eine Verwandlung; schießen kann man, sobald nur noch so viel davon übrig ist */
export const TURN = 0.6;
const TURN_READY = 0.16;
/** Der Rausch: so viel schneller schießt und lädt sie */
const paceAt = (level: number): number => (level >= 6 ? 1.36 : level >= 4 ? 1.22 : level >= 2 ? 1.1 : 1);

/** Eine Waffe in der Hand */
export interface Piece {
  /** 0: für beide Hände, sonst rechts (1) oder links (−1) */
  side: 0 | 1 | -1;
  ammo: number;
  /** Zeit seit ihrem letzten Schuss (s), und der wievielte es war */
  since: number;
  shots: number;
  kick: number;
  /** 0..1: so weit ist sie mit dem Laden (−1: sie lädt nicht) – und lädt sie sich selbst, weil nichts mehr da ist? */
  load: number;
  poor: boolean;
  /** im Dauerfeuer: so lange (s) brennt die Ampulle schon */
  burnt: number;
}

export class Relic {
  stufe: Stufe = 1;
  /** Kills auf dem Weg zur nächsten Stufe */
  private grown = 0;
  /** 1..3: so oft hat derselbe Kern sie schon verstärkt */
  boost = 1;
  pieces: Piece[] = [];
  /** Wie sie gerade aussieht (je Hand eine), wie sie vorher aussah, und so viel (s) ist von der Verwandlung noch übrig */
  forms: Gestalt[] = [];
  was: Gestalt[] = [];
  turn = 0;
  /** Vorrat, in Magazinen */
  rest = RESERVE;
  /** Was am Altar zur Wahl steht, solange das Spiel dafür anhält */
  offer: RelicCore[] | null = null;
  /** Zeit seit dem letzten Fund (s) und wie viel es war */
  got = { t: 9, n: 0 };
  /** für die Auswertung: verschossen, gefunden, so oft alles leer, wann sie gewachsen ist, welche Kerne gewählt wurden */
  readonly log = { shots: 0, found: 0, poor: 0, grew: [] as number[], picks: [] as string[] };
  private cool = 0;
  private purse = 0;
  /** mit zweien: welche als Nächstes schießt */
  private turnOf = 0;

  constructor(private readonly g: Game) {}

  // ---------------------------------------------------------------- Was sie gerade ist

  get kern(): Kern {
    return (this.g.core as RelicCore | null) ?? 'leer';
  }

  get master(): boolean {
    const { core, perks } = this.g;
    return core !== null && perks[MASTER[core as RelicCore].perk] > 0;
  }

  /** Eine in jeder Hand? Der Plasma-Kern fügt beide zu einer zusammen. */
  get dual(): boolean {
    return this.g.perks.twin > 0 && this.kern !== 'plasma';
  }

  /** So stark ist der Kern (Kernschmied legt eine Stufe drauf) */
  get level(): number {
    return this.g.core ? this.boost + this.g.perks.core : 0;
  }

  get color(): RGB {
    const { core } = this.g;
    return core ? CORES[core].col : MOON;
  }

  /** 0..1: so weit ist es zur nächsten Stufe */
  get growth(): number {
    return this.stufe === 3 ? 1 : this.grown / GROW[this.stufe - 1];
  }

  /** So viele Schuss passen in eine */
  get size(): number {
    return MAGAZIN[this.kern][this.dual ? 3 : this.stufe - 1];
  }

  /** Schuss in beiden zusammen, und im Vorrat */
  get ammo(): number {
    return this.pieces.reduce((n, w) => n + w.ammo, 0);
  }

  get spare(): number {
    return Math.round(this.rest * this.size);
  }

  /** Wird es knapp? */
  get low(): boolean {
    return this.rest * this.pieces.length < 1.2;
  }

  /** Kann er gerade nicht schießen, weil alles lädt? */
  get loading(): boolean {
    return this.pieces.length > 0 && this.pieces.every((w) => w.load >= 0);
  }

  get canLoad(): boolean {
    return this.rest > 0 && this.pieces.some((w) => w.load < 0 && w.ammo < this.size);
  }

  /** So weit trägt sie das Auto-Feuer (null: so weit wie jede) */
  get reach(): number | null {
    return this.kern === 'burn' ? FIRE_REACH[this.stufe - 1] * 0.92 : null;
  }

  /** So sähe sie aus – jetzt, oder mit dieser Stufe und diesem Kern (dann kann hud/relic.ts sie schon zeichnen) */
  look(stufe = this.stufe, kern = this.kern): Gestalt[] {
    const { perks } = this.g;
    const meister = kern !== 'leer' && perks[MASTER[kern].perk] > 0;
    return perks.twin > 0 && kern !== 'plasma' ? [{ stufe, kern, seite: 1, meister }, { stufe, kern, seite: -1, meister }] : [{ stufe, kern, seite: 0, meister }];
  }

  // ---------------------------------------------------------------- Ein Bild lang

  update(dt: number, fire: boolean, load: boolean): void {
    this.shape();
    this.turn = Math.max(0, this.turn - dt);
    this.got.t += dt;
    for (const w of this.pieces) {
      if (w.load >= 0) this.fill(w, dt);
      // eine leere lädt von selbst, sobald ihr Schuss verklungen ist
      else if (w.ammo <= 0 && w.since > 0.16) this.reload(w);
    }
    if (load) this.reload([...this.pieces].filter((w) => w.load < 0).sort((a, b) => a.ammo - b.ammo)[0]);
    const { pace } = this;
    this.cool -= dt;
    if (!fire || this.turn > TURN_READY) {
      this.cool = Math.max(this.cool, 0);
      return;
    }
    if (this.cool > 0) return;
    const w = this.ready();
    if (!w) {
      this.cool = 0;
      return;
    }
    this.cool = Math.max(this.cool, -pace / 2) + pace;
    this.shoot(w);
  }

  /** Jedes Bild, auch wenn der Spieler fällt */
  settle(dt: number): void {
    for (const w of this.pieces) {
      w.since += dt;
      w.kick = Math.max(0, w.kick - dt * (6 + w.kick * 8));
    }
    if (this.g.dead) this.offer = null;
  }

  /** Die Hand, die dran ist – lädt sie gerade, springt die andere ein */
  private ready(): Piece | null {
    const { pieces } = this;
    for (let i = 0; i < pieces.length; i++) {
      const w = pieces[(this.turnOf + i) % pieces.length];
      if (w.load < 0 && w.ammo > 0) return w;
    }
    return null;
  }

  /** Pause bis zum nächsten Schuss (s) */
  private get pace(): number {
    const c = CAST[this.kern];
    const { level, perks } = this.g;
    const stream = this.stream;
    const p = ((this.master ? c.masterPace : c.pace) * (perks.heavy && !stream ? HEAVY_PACE : 1)) / paceAt(level);
    return this.dual && !stream && this.pieces.every((w) => w.load < 0) ? Math.max(TWO_LEAST, p * TWO) : p;
  }

  /** Läuft sie, statt zu schießen? */
  private get stream(): boolean {
    return this.master && (this.kern === 'arc' || this.kern === 'burn');
  }

  // ---------------------------------------------------------------- Laden

  private reload(w: Piece | undefined): void {
    if (!w || w.load >= 0 || w.ammo >= this.size) return;
    w.poor = this.rest <= 0;
    if (w.poor && w.ammo > 0) return;
    if (w.poor) this.log.poor++;
    w.load = 0;
    this.g.sfx.play(klang.mag, 0);
  }

  private fill(w: Piece, dt: number): void {
    const time = (this.dual ? LOAD[3] : LOAD[this.stufe - 1]) * (w.poor ? LOAD_POOR : 1);
    const p = w.load;
    w.load += (dt * paceAt(this.g.level)) / time;
    if (p < LOAD_IN && w.load >= LOAD_IN) this.g.sfx.play(klang.mag, 1);
    if (p < LOAD_LOCK && w.load >= LOAD_LOCK) this.g.sfx.play(klang.mag, 2);
    if (w.load < 1) return;
    w.load = -1;
    w.burnt = 0;
    const { size } = this;
    if (w.poor) w.ammo = Math.ceil(size / 2);
    else {
      const n = Math.min(this.rest, (size - w.ammo) / size);
      w.ammo = Math.min(size, w.ammo + Math.max(1, Math.round(n * size)));
      this.rest = Math.max(0, this.rest - n);
      if (this.rest < 0.5 / size) this.rest = 0;
    }
  }

  // ---------------------------------------------------------------- Verwandlung

  /** Sieht sie noch so aus, wie sie müsste? Sonst verwandelt sie sich – und kommt geladen wieder hoch. */
  private shape(): void {
    const next = this.look();
    const now = this.forms;
    if (now.length === next.length && now.every((f, i) => f.stufe === next[i].stufe && f.kern === next[i].kern && f.meister === next[i].meister)) return;
    this.was = now;
    this.forms = next;
    this.turnOf = 0;
    this.pieces = next.map((f): Piece => ({ side: f.seite, ammo: this.size, since: 9, shots: 0, kick: 0, load: -1, poor: false, burnt: 0 }));
    if (!now.length) return;
    const { g } = this;
    this.turn = TURN;
    this.cool = 0;
    const col = this.color;
    g.screenFlash = Math.max(g.screenFlash, 0.1);
    g.flashes.push({ x: g.x + Math.cos(g.yaw) * 0.7, y: g.eyeY + EYE - 0.2, z: g.z + Math.sin(g.yaw) * 0.7, radius: 7, col, t: -TURN / 2, life: 0.4, ball: 0 });
    // was eben noch keine Meisterform war, ist jetzt eine
    const { core } = g;
    if (core && this.master && !(now[0].meister && now[0].kern === this.kern)) g.notes.stage(MASTER[core as RelicCore].name, 2.4, { look: 'glow', col, sub: 'DEIN RELIKT IST VOLLENDET', subCol: col, slight: true });
    g.sfx.play(klang.turn, this.stufe, this.master);
  }

  /** Eine Stufe höher */
  private grow(): void {
    const { g } = this;
    this.stufe++;
    this.grown = 0;
    this.log.grew.push(Math.round(g.time));
    const col = this.color;
    const what: Record<Kern, readonly [string, string]> = {
      leer: ['ZWEI PFEIFEN SCHIESSEN MIT', 'SECHS PFEIFEN, UND SIE DURCHSCHLÄGT'],
      arc: ['DER BLITZ SPRINGT WEITER', 'DER BLITZ SPRINGT NOCH WEITER'],
      blast: ['DIE EXPLOSION WÄCHST', 'DIE EXPLOSION WÄCHST'],
      plasma: ['MEHR BOLZEN IM MAGAZIN', 'ZWEI BOLZEN AUF EINMAL'],
      saw: ['DIE BLÄTTER HALTEN LÄNGER', 'ZWEI BLÄTTER AUF EINMAL'],
      burn: ['DIE FLAMME REICHT WEITER', 'DIE FLAMME REICHT NOCH WEITER'],
    };
    g.notes.stage('DEIN RELIKT WÄCHST', 2.4, { look: 'glow', col, over: 'STUFE ' + ROMAN[this.stufe], sub: what[this.kern][this.stufe - 2], subCol: col, slight: true });
    g.parts.burst(g.x, g.y + 0.5, g.z, 24, col, 3.5, 0.7, 0.05, 2.5);
  }

  /** Zum Testen: gleich so weit gewachsen */
  growTo(n: number): void {
    this.stufe = clamp(Math.floor(n), 1, 3) as Stufe;
  }

  // ---------------------------------------------------------------- Beute

  /** Der Spieler hat einen erlegt: Sie wächst, und Ampullen fallen */
  falls(e: Enemy): void {
    const { type, def, mark } = e;
    if (this.stufe < 3) {
      this.grown += (type === 'lord' ? 12 : type === 'brute' || type === 'flayer' || type === 'maw' ? 3 : def.minor ? 0.5 : 1) * (mark ? 2 : 1);
      if (this.grown >= GROW[this.stufe - 1]) this.grow();
    }
    // (Grabräuber und die Stufe der Schwierigkeit zählen auch hier; ist der Vorrat voll, bleibt liegen, was schon liegt)
    this.purse = Math.min(VIAL_HP * 1.2, this.purse + clamp(def.hp, 1, 20) * (0.7 + 0.3 * this.g.rules.loot.odds));
    if (this.purse < VIAL_HP || type === 'lord' || this.rest > RESERVE_MAX - 0.7) return;
    this.purse -= VIAL_HP;
    this.vial(e.x, e.z);
  }

  /** Was ein Großer bei sich trägt: eine ganze Kiste Ampullen – und der Fürst einen Splitter, der den Kern in ihr verstärkt */
  trove(x: number, z: number, lord = false): void {
    const { g } = this;
    if (lord && g.core && this.boost < 3) g.pickups.push({ x, y: g.arena.groundAt(x, z) + 1, z, kind: 'core', core: g.core, t: 0, ttl: 12, orbit: false, homing: true });
    else this.vial(x, z, 2 * VIAL, lord);
  }

  private vial(x: number, z: number, mags = VIAL, homing = false): void {
    const { g } = this;
    g.pickups.push({ x, y: g.arena.groundAt(x, z) + (homing ? 1 : 0.28), z, kind: 'vial', core: g.core ?? 'arc', mags, t: 0, ttl: 28, orbit: false, homing });
  }

  /** Aufgehoben */
  take(mags: number): void {
    const was = this.rest;
    this.rest = Math.min(RESERVE_MAX, this.rest + mags);
    this.got = { t: 0, n: Math.round((this.rest - was) * this.size) };
    this.log.found += this.rest - was;
    this.g.sfx.play(klang.vials);
  }

  /** Die Welle ist geschafft: Der Altar füllt auf */
  supply(): void {
    const al = this.g.altar;
    for (const dx of [0.3, 0.7]) this.vial(al.x + dx, al.z, VIAL, true);
  }

  // ---------------------------------------------------------------- Altar

  /** Zwei Kerne kreisen über dem Altar. Liefert ihre Farbe. */
  present(): RGB {
    const { g } = this;
    const al = g.altar;
    g.pickups = g.pickups.filter((p) => !(p.orbit && p.kind === 'core'));
    const pool: RelicCore[] = RELIC_CORES.filter((k) => k !== g.core);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    // der eigene ist meistens dabei, solange er noch stärker werden kann: erst dann ist es eine Wahl
    const own = g.core as RelicCore | null;
    if (own && this.boost < 3 && Math.random() < 0.75) pool.unshift(own);
    const two = g.onlyCore ? [g.onlyCore as RelicCore] : pool.slice(0, 2);
    const ay = g.arena.baseAt(al.x, al.z);
    // (dem Segen gegenüber, auf zwei Seiten)
    two.forEach((core, i) => g.pickups.push({ x: al.x, y: ay + ALTAR_Y, z: al.z, kind: 'core', core, t: 0.7 + i * 2.8, ttl: 1e9, orbit: true, homing: false }));
    const { col } = CORES[two[0]];
    g.flashes.push({ x: al.x, y: ay + 1.1, z: al.z, radius: 9, col, t: 0, life: 0.7, ball: 0.8 });
    for (const k of two) g.parts.burst(al.x, ay + 1.1, al.z, 16, CORES[k].col, 3.5, 0.8, 0.05, 2.5);
    g.sfx.coreSpawn();
    return col;
  }

  /** Er tritt an den Altar: Jetzt wird gewählt */
  open(): void {
    const { g } = this;
    if (this.offer || g.choice || g.pact.offer) return;
    const there = g.pickups.filter((p) => p.orbit && p.kind === 'core');
    this.offer = there.map((p) => p.core as RelicCore);
    for (const p of there) p.ttl = 0;
  }

  /** Er nimmt den i-ten – oder behält, was er hat: Dann füllt der Altar den Vorrat ganz */
  choose(i: number): void {
    const { g } = this;
    const kind = this.offer?.[i];
    this.offer = null;
    this.log.picks.push(kind ?? '-');
    if (kind) g.loadCore(kind, g.x, g.z);
    else {
      this.take(RESERVE_MAX);
      for (const w of this.pieces) if (w.load < 0) w.ammo = this.size;
      g.notes.tick('ALLE MAGAZINE VOLL', this.color);
    }
    // die Wahl soll nicht mit einem Treffer enden
    g.iframes = Math.max(g.iframes, 0.8);
  }

  /** So stark wäre dieser Kern, nähme er ihn jetzt */
  would(kind: CoreKind): number {
    return kind === this.g.core ? Math.min(3, this.boost + 1) : 1;
  }

  /** Ein Kern kommt hinein (gerufen, ehe Game ihn setzt) */
  loads(kind: CoreKind): void {
    this.boost = this.would(kind);
  }

  /** Vollendet dieser Segen, was er in der Hand hat? Der Name der Form, sonst null. */
  completes(id: PerkId): string | null {
    const { core, perks } = this.g;
    if (!core) return null;
    const m = MASTER[core as RelicCore];
    return m.perk === id && !perks[id] ? m.name : null;
  }

  /** Einer der drei Segen passt immer zu ihr: der, der ihren Kern vollendet, oder der Zwilling, sobald sie gewachsen ist */
  fitting(pool: readonly PerkId[]): PerkId | null {
    const fit = pool.filter((id) => this.completes(id) || (id === 'twin' && this.stufe > 1));
    return fit.length ? fit[Math.floor(Math.random() * fit.length)] : (pool.find((id) => id === 'core' || id === 'heavy') ?? null);
  }

  // ---------------------------------------------------------------- Der Schuss

  private shoot(w: Piece): void {
    const { g, kern, master, stream, level: lv, stufe: n } = this;
    const c = CAST[kern];
    const first = w.since > 0.2;
    if (this.dual) this.turnOf = (this.pieces.indexOf(w) + 1) % 2;
    w.since = 0;
    w.shots++;
    this.log.shots++;
    w.kick = stream ? Math.max(w.kick, 0.35) : c.kick;
    if (stream) {
      w.burnt += this.pace;
      if (w.burnt >= STREAM) {
        w.burnt -= STREAM;
        w.ammo--;
      }
    } else w.ammo--;

    const muzzle: V3 = [w.side * 0.17, w.side ? -0.13 : -0.1, 0.5];
    const dmg = (master ? c.masterDmg : c.dmg) * GROWN[n - 1] * (1 + BOOST * Math.max(0, lv - 1)) * (g.perks.heavy ? HEAVY : 1);
    const a = g.yaw + (Math.random() - 0.5) * 0.02;
    const col = this.color;
    if (kern === 'leer') {
      const hit = g.gun.ray(a, col, null, muzzle, n === 3, dmg);
      // (wen der Schuss selbst trifft, den lassen die kleinen aus: So bleibt er für einen allein, was er ist, und räumt daneben auf)
      g.gun.spare = hit;
      for (const da of PIPES[n - 1]) g.gun.ray(a + da, col, null, muzzle, false, PIPE_DMG * (g.perks.heavy ? HEAVY : 1), PIPE_REACH);
      g.gun.spare = null;
    } else if (kern === 'arc') {
      // (der Dauerstrahl springt nur bei jedem dritten Tick, dafür dreifach: sonst sähe man vor lauter Blitzen nichts)
      const leap = !stream || w.shots % 3 === 0;
      const jumps = leap ? n + lv + (master ? 1 : 0) : 0;
      const hit = g.gun.ray(a, col, 'arc', muzzle, false, dmg, stream ? 14 : 40, 1, { ...IMPACT, jumps, zap: dmg * (stream ? 2.25 : 0.75) });
      if (stream) this.beam(muzzle, hit);
    } else if (kern === 'blast') {
      const r = 1.5 + 0.2 * n + 0.15 * (lv - 1) + (master ? 0.5 : 0);
      g.gun.ray(a, col, 'blast', muzzle, false, dmg, 40, 1, { ...IMPACT, blast: [r, dmg * 1.6, 5] });
      if (master) {
        // der Mörser: Wo es einschlug, gehen noch drei Ladungen hoch
        const { bx, by, bz } = g.tracers[g.tracers.length - 1];
        const t = Math.random() * 6.283;
        for (let i = 0; i < 3; i++) g.cores.fuses.push({ x: bx + Math.cos(t + i * 2.094) * 1.5, y: by, z: bz + Math.sin(t + i * 2.094) * 1.5, delay: 0.14 + i * 0.07 });
      }
    } else if (kern === 'plasma') {
      const two = n === 3 || master;
      for (const s of two ? [-1, 1] : [0]) g.missiles.bolt(a + s * 0.012, [s * 0.07, muzzle[1], muzzle[2]], two ? dmg * 0.62 : dmg, col);
    } else if (kern === 'saw') {
      const spec = { dmg, cuts: 3 + n + lv, bounces: n + (master ? 2 : 0), heal: master ? 2 : 0 };
      if (n === 3 && !this.dual) for (const s of [-1, 1]) g.blades.throw(a + s * 0.07, s * 0.2, { ...spec, dmg: dmg * 0.7 });
      else g.blades.throw(a, muzzle[0], spec);
    } else this.flame(a, muzzle, dmg, n, lv, stream);

    g.gun.muzzle = 1;
    g.gun.muzzleLat = muzzle[0];
    g.shake = Math.min(1.5, g.shake + (stream ? 0.03 : 0.1 + 0.1 * c.kick));
    g.feel.fire(stream ? 0.12 : c.kick, w.side);
    g.flare.fire('relikt', muzzle[0], col);
    g.sfx.play(klang.shot, kern, n, stream, first, w.side);
  }

  /** Der Dauerstrahl: zuckt von der Mündung zu dem, den er trifft – oder ins Leere */
  private beam(m: V3, hit: Enemy | null): void {
    const { g } = this;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    const t = g.tracers[g.tracers.length - 1];
    const to = hit ? [hit.x, hit.y + hit.def.fly + hit.def.h * 0.55, hit.z] : [t.bx, t.by, t.bz];
    // (er beginnt ein Stück vor der Mündung: Blitze zeichnet draw/effects.ts näher, als sie sind)
    const k = 2.4;
    g.arcs.push({ pts: [g.x + (fx * m[2] - fz * m[0]) * k, g.eyeY + EYE + m[1] * k, g.z + (fz * m[2] + fx * m[0]) * k, ...to], t: 0, life: 0.1 });
  }

  /** Ein Stoß Feuer: trifft alles in einem Kegel vor ihm und setzt es in Brand */
  private flame(a: number, m: V3, dmg: number, n: Stufe, lv: number, stream: boolean): void {
    const { g } = this;
    const A = g.arena;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const reach = Math.min(FIRE_REACH[n - 1] + 0.4 * (lv - 1), A.ray(g.x, g.z, dx, dz, 9, A.shot) + 0.6);
    const fan = FIRE_FAN[n - 1] * (stream ? 0.8 : 1);
    for (const e of g.enemies) {
      if (!g.solidFoe(e)) continue;
      const ex = e.x - g.x,
        ez = e.z - g.z;
      const d = Math.hypot(ex, ez);
      const along = ex * dx + ez * dz;
      if (d > reach + e.def.radius || along <= 0) continue;
      // (dicht davor zählt die Breite des Gegners, nicht nur der Winkel)
      if (Math.abs(ex * dz - ez * dx) > Math.tan(fan) * along + e.def.hitR || !A.los(g.x, g.z, e.x, e.z, A.shot)) continue;
      const cy = e.y + e.def.fly + e.def.h * rand(0.35, 0.65);
      if (Math.abs(cy - (g.y + 0.7)) > 1.6 + along * 0.25) continue;
      e.burn = Math.max(e.burn, BURN_TIME * (0.8 + 0.2 * lv));
      const push = stream ? 0.12 : 0.7;
      g.damage(e, dmg * (1 - 0.35 * (d / reach)), (ex / (d || 1)) * push, (ez / (d || 1)) * push, e.x, cy, e.z, true);
    }
    for (const tk of g.lab.tanks) if (g.lab.tankOnRay(tk, dx, dz, reach) >= 0) g.lab.hitTank(tk, dmg);
    if (g.shots.list.length) g.gun.quell(g.x + dx * reach * 0.6, g.z + dz * reach * 0.6, reach * 0.4);
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    const x = g.x + fx * m[2] - fz * m[0],
      z = g.z + fz * m[2] + fx * m[0];
    for (let i = 0; i < (stream ? 7 : 34); i++) {
      const b = a + rand(-1, 1) * fan,
        v = (reach / 0.42) * rand(0.35, 1.05);
      g.parts.spawn(x, g.eyeY + EYE + m[1], z, Math.cos(b) * v, rand(-0.5, 1.1), Math.sin(b) * v, rand(0.26, 0.46), rand(0.07, 0.13), FLAME[i % 3], -2.2, 1);
    }
  }
}
