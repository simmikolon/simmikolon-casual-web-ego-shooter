// Das Relikt: die eine Waffe, die der Spieler in den Arenen trägt und die mit ihm wächst (gezeichnet in art/waffen/relikt.ts, im
// Bild in hud/relic.ts). Vier Dinge formen sie, und jedes hat seine eigene Quelle:
//
//   Kills    lassen sie wachsen, in drei Stufen: Mit jeder bekommt sie eine Mündung mehr, und aus jeder fliegt etwas (SIDE). Danach
//            erwacht sie (Stufe IV) – sobald ein Kern in ihr steckt: In jedem schläft ein Tier (BEAST), ohne Kern keins. Auf dem Weg
//            dorthin geht an der Rosette ein Blatt nach dem anderen an, und jedes bringt ein wenig: Tempo, Schaden, Ladezeit (LEAVES)
//   Kerne    vom Altar geben ihr einen anderen Kopf (Schuss: CAST unten). Einer bleibt drin, bis man ihn tauscht; derselbe noch
//            einmal macht ihn stärker, und wer behält, was er hat, dem schleift der Altar das Relikt: mehr Tempo (HONE)
//   Segen    bauen sie aus: Der passende vollendet den Kern (MASTER), der Zwilling legt eine zweite in die linke Hand
//   Rausch   lässt sie glühen und bis zu zweieinhalbmal so schnell schießen – er ändert nichts an ihrer Form. Kalt ist sie schwer und
//            langsam, und kalt wird sie auch, wenn der Kampf stillsteht (Rules.wanes)
//
// Begrenzt ist sie durch ihr Magazin und den Vorrat: Ampullen fallen von dem, was sie erlegt, und nach jeder Welle bringt der Altar
// welche. Ist alles leer, sammelt sie sich selbst ein halbes Magazin – das dauert, aber man steht nie mit leeren Händen da.
//
// Wie stark sie ist, richtet sich nach den Wellen, und die sind für das alte Arsenal gemacht (?waffen=alt): kalt 3,6 Schaden in
// der Sekunde, im vollen Rausch um die 17. Sie fängt darunter an (2,4) und kommt am Ende ebenso weit: Dazwischen liegt, was man sich
// erspielt. Ein Ghul (3 Leben) fällt ohne Kern nie auf einen Schuss, sonst merkte man von Kern und Stufe nichts.
//
// Von außen: die Regeln rufen update, falls und present, Game open und take, die Wahl am Altar choose.
import { fasst, type Gestalt, hoechste, type Stufe } from '../../art/waffen/relikt';
import { angDiff, clamp, rand } from '../../core/util';
import type { RGB } from '../../gfx/renderer';
import * as klang from '../../klang/relikt';
import { ALTAR_Y, BURN_TIME, EYE, FLAME } from '../common';
import { type CoreKind, CORES } from '../data/arms';
import type { PerkId } from '../data/perks';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import { IMPACT } from './gun';
import { atMuzzle, type Bond, Bonds } from './bonds';
import { Lead, POWDER } from './lead';
import { Orbs } from './orbs';
import { Pyres } from './pyres';
import { Rams } from './rams';
import { Serpents } from './serpents';

/** Diese Kerne passen hinein */
export type RelicCore = Extract<CoreKind, 'arc' | 'blast' | 'plasma' | 'saw' | 'burn' | 'lead'>;
export const RELIC_CORES: readonly RelicCore[] = ['arc', 'blast', 'plasma', 'saw', 'burn', 'lead'];
/** Ohne Kern leuchtet sie wie der Mond */
export const MOON: RGB = [0.56, 0.68, 1];
/** Welcher Segen einen Kern vollendet, und wie sie dann heißt */
export const MASTER: Record<RelicCore, { perk: PerkId; name: string }> = {
  arc: { perk: 'calm', name: 'DAUERSTRAHL' },
  blast: { perk: 'heavy', name: 'MÖRSER' },
  plasma: { perk: 'twin', name: 'DOPPELPLASMA' },
  saw: { perk: 'vamp', name: 'BLUTSÄGE' },
  burn: { perk: 'ember', name: 'FLAMMENWERFER' },
  // (Kugeln, die durch die ganze Reihe gehen; auch sie mögen schweres Kaliber)
  lead: { perk: 'heavy', name: 'SENSE' },
};
/** Was sie mit ihm tut, in einer Zeile */
export const TIP: Record<RelicCore, string> = {
  arc: 'SPRINGT VON GEGNER ZU GEGNER',
  blast: 'SCHWER: JEDER SCHUSS EXPLODIERT',
  plasma: 'DAUERFEUER, DAS SCHILDE BRICHT',
  saw: 'DURCHSCHLÄGT ALLES, PRALLT AB',
  burn: 'FÜR NAH: SETZT ALLES IN BRAND',
  lead: 'MG: SCHNELL, GENAU, WEIT',
};
/** Welches Tier in ihm erwacht (Stufe IV), und was es kann */
export const BEAST: Record<RelicCore, { wakes: string; can: string }> = {
  arc: { wakes: 'WECKT DEN HIRSCH, DER DARIN RUHT', can: 'BLITZE BLEIBEN AM GEGNER HÄNGEN' },
  blast: { wakes: 'WECKT DEN WIDDER, DER DARIN RUHT', can: 'DER WIDDER RENNT DURCH DIE MEUTE' },
  plasma: { wakes: 'WECKT DIE KOBRA, DIE DARIN RUHT', can: 'SCHLANGEN JAGEN VON SELBST' },
  saw: { wakes: 'WECKT DEN WOLF, DER DARIN RUHT', can: 'BLÄTTER KOMMEN ZURÜCK' },
  burn: { wakes: 'WECKT DEN DRACHEN DARIN', can: 'DER BODEN BRENNT WEITER' },
  lead: { wakes: 'WECKT DEN STIER, DER DARIN RUHT', can: 'DER STIER STÖSST DURCH DIE REIHE' },
};
/** Die Stufe, wie sie überall steht. Ein verstärkter Kern trägt stattdessen ein Plus (strength), sonst verwechselte man beide. */
export const ROMAN = ['', 'I', 'II', 'III', 'IV'] as const;
export const strength = (level: number): string => (level > 1 ? ' ' + '+'.repeat(Math.min(3, level - 1)) : '');

type Kern = RelicCore | 'leer';
interface Cast {
  /** Pause zwischen zwei Schüssen (s), wenn sie kalt und noch kein Blatt an ist, und Schaden – und dasselbe, wenn der Kern vollendet ist */
  pace: number;
  dmg: number;
  masterPace: number;
  masterDmg: number;
  /** Rückstoß im Bild */
  kick: number;
}
const CAST: Record<Kern, Cast> = {
  leer: { pace: 0.63, dmg: 1.5, masterPace: 0.63, masterDmg: 1.5, kick: 1 },
  // (Dauerstrahl und Flammenwerfer schießen nicht mehr, sie laufen: Das hier ist ein Tick)
  arc: { pace: 0.74, dmg: 1.5, masterPace: 0.158, masterDmg: 0.44, kick: 0.9 },
  blast: { pace: 1.4, dmg: 1.2, masterPace: 1.66, masterDmg: 1.6, kick: 2 },
  plasma: { pace: 0.262, dmg: 0.86, masterPace: 0.192, masterDmg: 0.84, kick: 0.45 },
  saw: { pace: 1.19, dmg: 1.9, masterPace: 1.05, masterDmg: 2.1, kick: 1.5 },
  burn: { pace: 0.88, dmg: 1.3, masterPace: 0.14, masterDmg: 0.24, kick: 1.1 },
  // (wie schnell es hämmert, hängt an der Stufe: lead.ts)
  lead: { pace: 0.19, dmg: 0.6, masterPace: 0.19, masterDmg: 0.6, kick: 0.34 },
};
/** So viele Ticks reicht im Dauerfeuer eine Ampulle */
const STREAM = 5;
/**
 * Aus so vielen Mündungen schießt sie wie sie Stufen hat: in welche Richtungen (Bogenmaß neben dem Fadenkreuz) und mit wie viel vom
 * Schaden jedes Geschoss. Auf einen allein wird sie so nur mäßig stärker, auf eine Gruppe deutlich. (Blitz und Feuer verteilen
 * sich selbst: lightning, flame. Das Blei schießt aus seinen Mündungen reihum, dafür schneller: lead.ts.)
 * Erwacht schießt sie wie auf der dritten Stufe, nur meist etwas schwächer (AWAKE), denn dazu kommt das Tier. (Die Blätter des Wolfs prallen
 * nicht mehr ab, sie kehren um und schneiden zweimal.)
 */
const SIDE: Record<'blast' | 'plasma' | 'saw', { fan: readonly (readonly number[])[]; dmg: readonly number[] }> = {
  blast: { fan: [[0], [-0.03, 0.03], [-0.12, 0, 0.12]], dmg: [1, 0.72, 0.6] },
  plasma: { fan: [[0], [-0.018, 0.018], [-0.07, 0, 0.07], [-0.09, -0.02, 0.02, 0.09]], dmg: [1, 0.6, 0.46, 0.42] },
  saw: { fan: [[0], [-0.05, 0.05], [-0.12, 0, 0.12]], dmg: [1, 0.7, 0.6] },
};
const AWAKE = { blast: 0.96, plasma: 0.88, saw: 0.93, burn: 0.88 } as const;
/** Was das Tier macht, gemessen am Schaden eines Schusses (ohne den Anteil je Mündung): ein Tritt des Widders, ein Biss der Schlange, die Glut je Tick */
const RAM = 1.05,
  BITE = 1.7,
  PYRE = 0.16;
/** So viel mehr Schaden macht jede Stufe (ohne Kern, und Blitz und Feuer), jede Verstärkung des Kerns, das schwere Kaliber (das dafür bremst) */
const GROWN = [1, 1.16, 1.28] as const,
  GROWN_SELF = [1, 1.12, 1.26, 1.22] as const,
  BOOST = 0.18,
  HEAVY = 1.35,
  HEAVY_PACE = 1.12;
/** Zwei schießen abwechselnd: zusammen so viel öfter als eine */
const TWO = 0.76;
/**
 * Schneller als so (s) schießt sie nie, und zu zweit erst recht nicht, sonst klingt es wie eine MG (die eine ist, darf es: so schnell, wie es
 * Bilder gibt). Was sie darüber hinaus schaffte, geht nicht verloren: Dafür schlägt jeder Schuss härter ein.
 */
const LEAST: Record<Kern, number> = { leer: 0.2, arc: 0.2, blast: 0.2, plasma: 0.07, saw: 0.2, burn: 0.2, lead: 0.034 },
  LEAST_TWO = 0.24,
  LEAST_STREAM = 0.034;
/** Mehr macht ein Schuss ohne Kern nie: Ein Ghul hat 3 Leben und braucht zwei */
const LIGHT = 2.9;
/**
 * Was die acht Blätter der Rosette bringen, eines nach dem anderen, auf jeder Stufe wieder: Tempo, Schaden, Ladezeit. Mit allen 24 sind
 * es 30 % Tempo, 16 % Schaden, und sie lädt um 35 % schneller.
 */
type Boon = 'pace' | 'dmg' | 'load';
const LEAVES: readonly Boon[] = ['pace', 'load', 'pace', 'dmg', 'pace', 'load', 'pace', 'dmg'];
const LEAF: Record<Boon, { more: number; says: string }> = {
  pace: { more: 0.025, says: 'DEIN RELIKT WIRD SCHNELLER' },
  dmg: { more: 0.027, says: 'DEIN RELIKT WIRD STÄRKER' },
  load: { more: 0.058, says: 'DEIN RELIKT LÄDT SCHNELLER' },
};
/** Der Schliff: Wer am Altar behält, was er hat, bekommt so viel mehr Tempo, höchstens so oft */
export const HONE = 0.08,
  HONE_MAX = 3;
/** Die Orgelpfeifen der Stufen II und III: in diesen Winkeln fliegen die kleinen Geschosse neben dem Schuss */
const PIPES: readonly (readonly number[])[] = [[], [-0.1, 0.1], [-0.3, -0.2, -0.1, 0.1, 0.2, 0.3]];
/** Kugelblitz: so viel vom Schaden eines Schusses macht er mit jedem Zucken */
const ORB = 0.2;
const PIPE_DMG = 0.6,
  PIPE_REACH = 12;
/** Feuerstoß: Reichweite und halber Winkel je Stufe */
const FIRE_REACH = [5.6, 6.2, 6.8, 6.8] as const,
  FIRE_FAN = [0.22, 0.34, 0.48, 0.48] as const;

/**
 * So viele Kills (Kleinvieh zählt halb, Große mehr) braucht sie von I nach II, von II nach III und bis sie erwacht. Im Klosterhof ist das
 * in der zweiten, der vierten und der sechsten Welle.
 */
const GROW = [45, 110, 200] as const;
/** Laden (s) je Stufe – und mit zweien, wo die andere solange weiterschießt; ist der Vorrat leer, dauert es so viel länger */
const LOAD = [0.95, 1.05, 1.15, 1.15] as const,
  LOAD_TWO = 1.3,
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
const TURN = 0.6,
  /** ... und das Wachsen: Das soll man sehen. Solange hält eine Druckwelle ihm die Brut vom Leib. */
  TURN_GROW = 1.15,
  TURN_READY = 0.16;
/** Der volle Rausch: so viel schneller schießt und lädt sie. Dazwischen steigt es mit jedem Kill, nicht erst mit der nächsten Stufe */
const HOT = 1.5,
  HOT_LOAD = 0.36;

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
  /** im Dauerfeuer: so viele Ticks brennt die Ampulle schon */
  burnt: number;
}

export class Relic {
  /** So weit haben die Kills sie gebracht (1..4). Was man davon sieht, hängt am Kern: stufe */
  wuchs: Stufe = 1;
  /** Kills auf dem Weg zur nächsten Stufe */
  private grown = 0;
  /** 1..3: so oft hat derselbe Kern sie schon verstärkt */
  boost = 1;
  /** 0..HONE_MAX: so oft hat der Altar sie geschliffen */
  honed = 0;
  pieces: Piece[] = [];
  /** Wie sie gerade aussieht (je Hand eine), wie sie vorher aussah, und so viel (s) ist von der Verwandlung noch übrig */
  forms: Gestalt[] = [];
  was: Gestalt[] = [];
  turn = 0;
  private turnAll = TURN;
  /** Wie sie sich verwandelt: sie wächst, zwei verschmelzen zu einer (Zwilling und Plasma) – oder sie tauscht nur den Kopf */
  how: 'grow' | 'merge' | 'swap' = 'swap';
  /** eben gewachsen: Das nächste Bild feiert es */
  private grew = false;
  /** Zeit, seit auf der Rosette das letzte Blatt anging (s) */
  leaf = 9;
  /** Welcher Segen bei der letzten Wahl eigens für sie dabei war (null: keiner) */
  private lastFit: PerkId | null = null;
  /** ... und war es dabei zuletzt der Zwilling? Dann ist nächstes Mal der andere dran */
  private twinShown = false;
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
  /** was nur der Kern Blei hat: Tempo, Leuchtspuren, Hülsen */
  readonly lead: Lead;
  /** ... und was die Tiere tun: Hirsch (Kugelblitz, stehende Blitze), Widder, Kobra, Drache. (Der Wolf: blades.ts, der Stier: lead.ts) */
  readonly orbs: Orbs;
  readonly bonds: Bonds;
  readonly rams: Rams;
  readonly serpents: Serpents;
  readonly pyres: Pyres;

  constructor(private readonly g: Game) {
    this.lead = new Lead(g);
    this.orbs = new Orbs(g);
    this.bonds = new Bonds(g);
    this.rams = new Rams(g);
    this.serpents = new Serpents(g);
    this.pyres = new Pyres(g);
  }

  // ---------------------------------------------------------------- Was sie gerade ist

  get kern(): Kern {
    return (this.g.core as RelicCore | null) ?? 'leer';
  }

  /** Die Stufe, auf der sie aussieht und schießt: Nur mit einem Kern geht es über die dritte hinaus */
  get stufe(): Stufe {
    return Math.min(this.wuchs, this.top) as Stufe;
  }

  /** So weit kann sie mit diesem Kern wachsen */
  get top(): Stufe {
    return hoechste(this.kern);
  }

  /** Erwacht sie, wenn dieser Kern hineinkommt? */
  wakes(kind: CoreKind): boolean {
    return Math.min(this.wuchs, hoechste(kind as RelicCore)) > Math.max(3, this.stufe);
  }

  get master(): boolean {
    const { core, perks } = this.g;
    return core !== null && perks[MASTER[core as RelicCore].perk] > 0;
  }

  /** Eine in jeder Hand? Der Plasma-Kern fügt beide zu einer zusammen. */
  get dual(): boolean {
    return this.g.perks.twin > 0 && this.kern !== 'plasma';
  }

  /** Mehr geht nicht: ganz gewachsen und vollendet */
  get full(): boolean {
    return this.stufe > 2 && this.master;
  }

  /**
   * Brächte dieser Segen der Waffe noch etwas? Wer eine fertige trägt, soll keinen mehr sehen, der nur für sie da ist (der Zwilling
   * bleibt: Den gibt es ohnehin nur einmal, und er legt ja eine zweite dazu).
   */
  useful(id: PerkId): boolean {
    if (id === 'core') return this.g.core !== null && !this.full && this.level < 3;
    if (id === 'heavy') return !this.full;
    return true;
  }

  /** So stark ist der Kern (Kernschmied legt eine Stufe drauf) */
  get level(): number {
    return this.g.core ? this.boost + this.g.perks.core : 0;
  }

  get color(): RGB {
    const { core } = this.g;
    return core ? CORES[core].col : MOON;
  }

  /** 1..0: so viel ist von der Verwandlung noch übrig */
  get turning(): number {
    return this.turn / this.turnAll;
  }

  /** 0..1: so weit ist es zur nächsten Stufe */
  get growth(): number {
    return this.wuchs >= this.top ? 1 : this.grown / GROW[this.wuchs - 1];
  }

  /** 0..24: so viele Blätter sind an ihr schon angegangen (ohne Kern kommt sie über die dritte Stufe nicht hinaus) */
  get leaves(): number {
    return Math.min(8 * (this.top - 1), 8 * (this.wuchs - 1) + (this.wuchs < 4 ? Math.floor((8 * this.grown) / GROW[this.wuchs - 1]) : 0));
  }

  /** So viel machen sie zusammen aus (1: noch nichts) */
  private gain(what: Boon): number {
    const { leaves } = this;
    let n = 0;
    LEAVES.forEach((b, i) => {
      if (b === what) n += Math.floor(leaves / 8) + (i < leaves % 8 ? 1 : 0);
    });
    return 1 + LEAF[what].more * n;
  }

  /** So viele Schuss passen in eine */
  get size(): number {
    return fasst(this.kern, this.stufe, this.dual);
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

  /** So sähe sie aus – jetzt, oder mit diesem Kern und so weit gewachsen (dann kann hud/relic.ts sie schon zeichnen) */
  look(kern = this.kern, wuchs: number = this.wuchs): Gestalt[] {
    const { perks } = this.g;
    const stufe = Math.min(wuchs, hoechste(kern)) as Stufe;
    const meister = kern !== 'leer' && perks[MASTER[kern].perk] > 0;
    return perks.twin > 0 && kern !== 'plasma' ? [{ stufe, kern, seite: 1, meister }, { stufe, kern, seite: -1, meister }] : [{ stufe, kern, seite: 0, meister }];
  }

  // ---------------------------------------------------------------- Ein Bild lang

  update(dt: number, fire: boolean, load: boolean): void {
    if (this.grew) this.celebrate();
    this.shape();
    this.turn = Math.max(0, this.turn - dt);
    this.got.t += dt;
    this.leaf += dt;
    for (const w of this.pieces) {
      if (w.load >= 0) this.fill(w, dt);
      // eine leere lädt von selbst, sobald ihr Schuss verklungen ist
      else if (w.ammo <= 0 && w.since > 0.16) this.reload(w);
    }
    if (load) this.reload([...this.pieces].filter((w) => w.load < 0).sort((a, b) => a.ammo - b.ammo)[0]);
    const { pace } = this.beat;
    this.cool -= dt;
    this.lead.update(dt, this.kern === 'lead' && fire && this.turn <= TURN_READY && this.ready() !== null, this.stufe);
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
    this.lead.settle(dt);
    this.orbs.update(dt);
    this.bonds.update(dt);
    this.rams.update(dt);
    this.serpents.update(dt);
    this.pyres.update(dt);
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

  /** Pause bis zum nächsten Schuss (s) – und so viel mehr Schaden macht er, weil sie noch schneller könnte, aber nicht darf (LEAST) */
  get beat(): { pace: number; more: number } {
    const c = CAST[this.kern];
    const { heat, perks } = this.g;
    const { stream } = this;
    const lead = this.kern === 'lead';
    const both = this.dual && !stream && this.pieces.every((w) => w.load < 0);
    const cold = lead ? this.lead.pace(this.stufe) : this.master ? c.masterPace : c.pace;
    const could = (cold * (perks.heavy && !stream ? HEAVY_PACE : 1) * (both ? TWO : 1)) / ((1 + HOT * heat) * this.gain('pace') * (1 + HONE * this.honed));
    const pace = Math.max(could, stream ? LEAST_STREAM : this.dual && !lead ? LEAST_TWO : LEAST[this.kern]);
    return { pace, more: pace / could };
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
    this.clack(0);
  }

  private clack(step: 0 | 1 | 2): void {
    this.g.sfx.play(this.kern === 'lead' ? klang.belt : klang.mag, step);
  }

  private fill(w: Piece, dt: number): void {
    const time = (this.dual ? LOAD_TWO : LOAD[this.stufe - 1]) * (w.poor ? LOAD_POOR : 1);
    const p = w.load;
    w.load += (dt * (1 + HOT_LOAD * this.g.heat) * this.gain('load')) / time;
    if (p < LOAD_IN && w.load >= LOAD_IN) this.clack(1);
    if (p < LOAD_LOCK && w.load >= LOAD_LOCK) this.clack(2);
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
  private shape(grown = false): void {
    const next = this.look();
    const now = this.forms;
    if (now.length === next.length && now.every((f, i) => f.stufe === next[i].stufe && f.kern === next[i].kern && f.meister === next[i].meister)) return;
    this.was = now;
    this.forms = next;
    this.turnOf = 0;
    this.pieces = next.map((f): Piece => ({ side: f.seite, ammo: this.size, since: 9, shots: 0, kick: 0, load: -1, poor: false, burnt: 0 }));
    if (!now.length) return;
    const { g } = this;
    // (der Zwilling mit Plasma: Erst sind es zwei, dann schieben sie sich ineinander)
    const fused = !grown && next.length < 2 && g.perks.twin > 0 && !(now[0].kern === 'plasma' && now[0].meister);
    this.how = grown ? 'grow' : fused ? 'merge' : 'swap';
    if (fused) this.was = ([1, -1] as const).map((seite) => ({ ...next[0], seite, meister: false }));
    this.turn = this.turnAll = this.how === 'swap' ? TURN : TURN_GROW;
    this.cool = 0;
    const col = this.color;
    g.screenFlash = Math.max(g.screenFlash, 0.1);
    g.flashes.push({ x: g.x + Math.cos(g.yaw) * 0.7, y: g.eyeY + EYE - 0.2, z: g.z + Math.sin(g.yaw) * 0.7, radius: this.how === 'swap' ? 7 : 11, col, t: -this.turn / 2, life: 0.4, ball: 0 });
    // was eben noch keine Meisterform war, ist jetzt eine
    const { core } = g;
    if (core && this.master && !(now[0].meister && now[0].kern === this.kern)) g.notes.stage(MASTER[core as RelicCore].name, 2.4, { look: 'glow', col, sub: this.how === 'merge' ? 'PLASMA VERSCHMILZT DEINE ZWEI ZU EINER' : 'DEIN RELIKT IST VOLLENDET', subCol: col, slight: true });
    g.sfx.play(klang.turn, this.stufe, this.master);
    // (ein anderer Kern, ein anderes Tier: Auch das meldet sich)
    if (core && !grown && this.stufe > 3 && now[0].kern !== this.kern) {
      g.sfx.play(klang.wake, this.kern);
      g.notes.tick(BEAST[core as RelicCore].can, col, 3.2);
    }
  }

  /** Sie ist gewachsen oder erwacht, und das soll keiner übersehen: Eine Druckwelle macht Platz (sie tut nichts, sie stößt nur), und die Bühne gehört ihr */
  private celebrate(): void {
    const { g } = this;
    const col = this.color;
    this.grew = false;
    this.shape(true);
    const awake = this.stufe > 3;
    const what: Record<Kern, readonly string[]> = {
      leer: ['ZWEI PFEIFEN SCHIESSEN MIT', 'SECHS PFEIFEN, UND SIE DURCHSCHLÄGT'],
      arc: ['ZWEI BLITZE AUF EINMAL', 'DREI BLITZE AUF EINMAL'],
      blast: ['ZWEI ROHRE, ZWEI EXPLOSIONEN', 'DREI ROHRE, DREI EXPLOSIONEN'],
      plasma: ['ZWEI LÄUFE, ZWEI BOLZEN', 'DREI LÄUFE, DREI BOLZEN'],
      saw: ['ZWEI BLÄTTER AUF EINMAL', 'DREI BLÄTTER AUF EINMAL'],
      burn: ['ZWEI DÜSEN, BREITERE FLAMME', 'DREI DÜSEN, EINE WAND AUS FEUER'],
      lead: ['ZWEI LÄUFE, DOPPELTER HAGEL', 'DREI LÄUFE, DIE SICH DREHEN'],
    };
    g.notes.stage('STUFE ' + ROMAN[this.stufe], 2.8, { look: 'glow', col, over: awake ? 'DEIN RELIKT ERWACHT' : 'DEIN RELIKT WÄCHST', sub: awake ? BEAST[this.kern as RelicCore].can : what[this.kern][this.stufe - 2], subCol: col, slight: true });
    g.discharge.shock(awake ? 7 : 5.5, 0, 8, col, 40);
    if (awake) g.sfx.play(klang.wake, this.kern);
    g.iframes = Math.max(g.iframes, TURN_GROW);
    g.screenFlash = Math.max(g.screenFlash, 0.2);
  }

  /** Eine Stufe höher */
  private grow(): void {
    const before = this.stufe;
    this.wuchs++;
    this.grown = 0;
    this.log.grew.push(Math.round(this.g.time));
    this.grew = this.stufe > before;
    // (sie könnte erwachen, aber ohne Kern schläft nichts in ihr)
    if (!this.grew) this.g.notes.tick('EIN KERN WECKT DEIN RELIKT', this.color, 3.2);
  }

  /** Zum Testen: gleich so weit gewachsen */
  growTo(n: number): void {
    this.wuchs = clamp(Math.floor(n), 1, 4) as Stufe;
  }

  // ---------------------------------------------------------------- Beute

  /** Der Spieler hat einen erlegt: Sie wächst, und Ampullen fallen */
  falls(e: Enemy): void {
    const { type, def, mark } = e;
    if (this.wuchs < 4) {
      const leaves = Math.floor(this.growth * 8);
      this.grown += (type === 'lord' ? 12 : type === 'brute' || type === 'flayer' || type === 'maw' ? 3 : def.minor ? 0.5 : 1) * (mark ? 2 : 1);
      if (this.grown >= GROW[this.wuchs - 1]) this.grow();
      else if (Math.floor(this.growth * 8) > leaves) {
        this.leaf = 0;
        this.g.notes.tick(LEAF[LEAVES[leaves]].says, this.color);
      }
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
    // (den ersten darf man sich nicht entgehen lassen: Beim ersten Mal liegt Blei immer dabei, links oder rechts)
    if (!own && !this.log.picks.length) pool.splice(Math.random() < 0.5 ? 0 : 1, 0, ...pool.splice(pool.indexOf('lead'), 1));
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

  /** Er nimmt den i-ten – oder behält, was er hat: Dann schleift der Altar das Relikt und füllt den Vorrat ganz */
  choose(i: number): void {
    const { g } = this;
    const kind = this.offer?.[i];
    this.offer = null;
    this.log.picks.push(kind ?? '-');
    if (kind) g.loadCore(kind, g.x, g.z);
    else {
      this.take(RESERVE_MAX);
      for (const w of this.pieces) if (w.load < 0) w.ammo = this.size;
      if (this.honed < HONE_MAX) {
        this.honed++;
        g.notes.tick('GESCHLIFFEN: +' + Math.round(HONE * 100) + '% TEMPO', this.color, 2.6);
      }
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
    if (this.wakes(kind)) this.grew = true;
  }

  /** Vollendet dieser Segen, was er in der Hand hat? Der Name der Form, sonst null. */
  completes(id: PerkId): string | null {
    const { core, perks } = this.g;
    if (!core) return null;
    const m = MASTER[core as RelicCore];
    return m.perk === id && !perks[id] ? m.name : null;
  }

  /**
   * Bei jeder zweiten Wahl ist einer der drei Segen eigens für sie dabei – öfter nicht, sonst sähe man immer dieselben. Zuerst der
   * Zwilling, sobald sie auf Stufe II ist; danach der, der ihren Kern vollendet. Ohne etwas Passendes bleibt die Wahl dem Zufall.
   */
  fitting(pool: readonly PerkId[]): PerkId | null {
    const last = this.lastFit;
    this.lastFit = null;
    if (last) return null;
    const twin = this.stufe > 1 && pool.includes('twin') ? 'twin' : null;
    const form = pool.find((id) => this.completes(id)) ?? null;
    this.lastFit = this.twinShown && form ? form : (twin ?? form);
    if (this.lastFit === 'twin') this.twinShown = !this.twinShown;
    else this.twinShown = false;
    return this.lastFit;
  }

  // ---------------------------------------------------------------- Der Schuss

  private shoot(w: Piece): void {
    const { g, kern, master, stream, level: lv, stufe: n } = this;
    const c = CAST[kern];
    const { more } = this.beat;
    const first = w.since > 0.2;
    if (this.dual) this.turnOf = (this.pieces.indexOf(w) + 1) % 2;
    w.since = 0;
    w.shots++;
    this.log.shots++;
    w.kick = stream ? Math.max(w.kick, 0.35) : c.kick;
    if (stream) {
      if (++w.burnt >= STREAM) {
        w.burnt = 0;
        w.ammo--;
      }
    } else w.ammo--;

    const muzzle: V3 = [w.side * 0.17, w.side ? -0.13 : -0.1, 0.5];
    const base = (master ? c.masterDmg : c.dmg) * more * this.gain('dmg') * (1 + BOOST * Math.max(0, lv - 1)) * (g.perks.heavy ? HEAVY : 1);
    const a = g.yaw + (Math.random() - 0.5) * 0.02;
    const col = this.color;
    if (kern === 'leer') {
      const dmg = Math.min(LIGHT, base * GROWN[n - 1]);
      const hit = g.gun.ray(a, col, null, muzzle, n > 2, dmg);
      // (wen der Schuss selbst trifft, den lassen die kleinen aus: So bleibt er für einen allein, was er ist, und räumt daneben auf)
      g.gun.spare = hit;
      for (const da of PIPES[n - 1]) g.gun.ray(a + da, col, null, muzzle, false, PIPE_DMG * (g.perks.heavy ? HEAVY : 1), PIPE_REACH);
      g.gun.spare = null;
    } else if (kern === 'lead') {
      // (die zwei Läufe hämmern im Wechsel, im Bündel schießt, wer gerade oben ist)
      const lat = n === 2 ? (w.shots & 1 ? 0.045 : -0.045) : 0;
      this.lead.bullet(g.yaw, [muzzle[0] + lat, muzzle[1], muzzle[2]], base, n, master, col);
      this.lead.eject(w.side, n);
    } else if (kern === 'arc') {
      this.lightning(a, muzzle, base * GROWN_SELF[n - 1], w, stream);
      // (auch der Dauerstrahl wirft ihn, und er ist dann so stark wie aus einem einzelnen Schuss)
      if (n > 3 && this.orbs.charge >= 1) this.orbs.launch(a, muzzle, (base / (master ? c.masterDmg : c.dmg)) * c.dmg * ORB, col);
    }
    else if (kern === 'burn') {
      this.flame(a, muzzle, base * (n > 3 ? GROWN_SELF[2] * AWAKE.burn : GROWN_SELF[n - 1]), n, lv, stream);
      if (n > 3) this.scorch(a, (base / (master ? c.masterDmg : c.dmg)) * c.dmg * PYRE, w, stream);
    } else {
      const m = Math.min(n, 3);
      // (vollendet hat jede Mündung des Plasmas zwei Läufe: noch ein Bolzen mehr)
      const i = m - 1 + (kern === 'plasma' && master ? 1 : 0);
      const { fan, dmg: share } = SIDE[kern];
      const dmg = base * share[i] * (n > 3 ? AWAKE[kern] : 1);
      fan[i].forEach((da, k) => {
        const lat = (k - (fan[i].length - 1) / 2) * 0.09;
        const mz: V3 = [muzzle[0] + lat, muzzle[1], muzzle[2]];
        if (kern === 'plasma') g.missiles.bolt(a + da, mz, dmg, col);
        else if (kern === 'saw') g.blades.throw(a + da, mz[0], { dmg, cuts: 3 + m + lv, bounces: m + (master ? 2 : 0), heal: master ? 2 : 0, home: n > 3 ? 1 : 0 });
        else {
          const r = 1.6 + 0.08 * m + 0.15 * (lv - 1) + (master ? 0.4 : 0);
          g.gun.ray(a + da, col, 'blast', mz, false, dmg, 40, 1, { ...IMPACT, blast: [r, dmg * 1.6, 5] });
          // der Mörser: Wo es einschlug, gehen noch Ladungen hoch
          if (master) this.charges(3 - i);
          // der Widder: Der mittlere rennt weiter
          if (n > 3 && k === 1) {
            const { bx, by, bz } = g.tracers[g.tracers.length - 1];
            this.rams.charge(bx, by, bz, a + da, base * RAM, col);
          }
        }
      });
      // die Kobra: Ist wieder eine so weit, fliegt sie mit
      if (kern === 'plasma' && n > 3 && this.serpents.charge >= 1) this.serpents.launch(a, muzzle, base * BITE, col);
    }

    g.gun.muzzle = 1;
    g.gun.muzzleLat = muzzle[0];
    g.shake = Math.min(1.5, g.shake + (stream ? 0.03 : kern === 'lead' ? 0.045 : 0.1 + 0.1 * c.kick));
    g.feel.fire(stream ? 0.12 : kern === 'lead' ? 0.22 : c.kick, w.side);
    g.flare.fire('relikt', muzzle[0], kern === 'lead' ? POWDER : col);
    g.sfx.play(klang.shot, kern, n, stream, first, w.side);
  }

  /** Der Drache: Wo seine Flamme hinging, brennt der Boden weiter – ein Fleck vorn, dahinter drei nebeneinander. (Der Flammenwerfer legt sie nach und nach) */
  private scorch(a: number, dmg: number, w: Piece, stream: boolean): void {
    const { g } = this;
    const all = [[0, 2.6], [-0.42, 4.6], [0, 5], [0.42, 4.6]];
    for (const [da, d] of stream ? (w.shots % 3 ? [] : [all[(w.shots / 3) % 4]]) : all) this.pyres.light(g.x + Math.cos(a + da) * d, g.z + Math.sin(a + da) * d, dmg);
  }

  /** Mörser: um die Stelle, an der der letzte Schuss einschlug, zünden gleich noch `n` Ladungen */
  private charges(n: number): void {
    const { g } = this;
    const { bx, by, bz } = g.tracers[g.tracers.length - 1];
    const t = Math.random() * 6.283;
    for (let i = 0; i < n; i++) g.cores.fuses.push({ x: bx + Math.cos(t + (i / n) * 6.283) * 1.5, y: by, z: bz + Math.sin(t + (i / n) * 6.283) * 1.5, delay: 0.14 + i * 0.07 });
  }

  /**
   * Blitz: der erste trifft, worauf er zielt, und springt weiter. Jede weitere Mündung sucht sich ihren eigenen Gegner vor ihm; ist
   * keiner mehr da, geht auch ihr Blitz in den ersten.
   * Ist sie erwacht, bleiben alle hängen (bonds.ts).
   * (Der Dauerstrahl springt nur bei jedem dritten Tick, dafür dreifach: sonst sähe man vor lauter Blitzen nichts.)
   */
  private lightning(a: number, muzzle: V3, dmg: number, w: Piece, stream: boolean): void {
    const { g, master, level: lv, stufe } = this;
    const n = Math.min(stufe, 3);
    const col = this.color;
    const leap = !stream || w.shots % 3 === 0;
    const range = stream ? 14 : 40;
    // (am Dauerstrahl hängen sie so fest wie an einem einzelnen Schuss)
    const grip = stream ? (dmg / CAST.arc.masterDmg) * CAST.arc.dmg : dmg;
    const tie = (m: V3) => (path: readonly Enemy[]) => {
      let last: Bond | null = null;
      for (const e of path) last = this.bonds.tie(last, m, e, grip);
    };
    const stays = stufe > 3 && leap;
    const hit = g.gun.ray(a, col, 'arc', muzzle, false, dmg, range, 1, { ...IMPACT, jumps: leap ? 1 + lv + (master ? 1 : 0) : 0, zap: dmg * (stream ? 2.25 : 0.75), path: stays ? tie(muzzle) : undefined });
    if (stream) this.beam(muzzle, hit);
    // (auch wo er in eine Mauer schlägt, bleibt er stehen)
    if (stays && !hit) {
      const { bx, by, bz } = g.tracers[g.tracers.length - 1];
      if (Math.hypot(bx - g.x, bz - g.z) < 13) this.bonds.tie(null, muzzle, [bx, by, bz], grip);
    }
    if (!leap || n < 2) return;
    const near = g.enemies
      .filter((e) => e !== hit && g.solidFoe(e))
      .map((e) => ({ e, d: Math.hypot(e.x - g.x, e.z - g.z), off: angDiff(Math.atan2(e.z - g.z, e.x - g.x), g.yaw) }))
      .filter(({ e, d, off }) => d < 14 && Math.abs(off) < 0.62 && g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot))
      .sort((p, q) => p.d - q.d);
    for (let i = 1; i < n; i++) {
      const to = near[i - 1];
      const mz: V3 = [muzzle[0] + (i === 1 ? 0.1 : -0.1), muzzle[1], muzzle[2]];
      const k = (stream ? 3 : 1) * (to ? 0.55 : 0.22);
      const e = g.gun.ray(to ? g.yaw + to.off : a, col, 'arc', mz, false, dmg * k, 14, 1, { ...IMPACT, jumps: to ? 1 : 0, zap: dmg * 0.4, path: stays ? tie(mz) : undefined });
      this.beam(mz, e);
    }
  }

  /** Ein Blitz, den man sieht: zuckt von der Mündung zu dem, den er trifft – oder ins Leere */
  private beam(m: V3, hit: Enemy | null): void {
    const { g } = this;
    const t = g.tracers[g.tracers.length - 1];
    const to = hit ? [hit.x, hit.y + hit.def.fly + hit.def.h * 0.55, hit.z] : [t.bx, t.by, t.bz];
    g.arcs.push({ pts: [...atMuzzle(g, m), ...to], t: 0, life: 0.1 });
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
    for (let i = 0; i < (stream ? 5 + 2 * n : 22 + 12 * n); i++) {
      // (aus jeder Düse eine Zunge)
      const b = a + (n > 1 ? ((i % n) / (n - 1) - 0.5) * 1.5 * fan + rand(-0.4, 0.4) * fan : rand(-1, 1) * fan),
        v = (reach / 0.42) * rand(0.35, 1.05);
      g.parts.spawn(x, g.eyeY + EYE + m[1], z, Math.cos(b) * v, rand(-0.5, 1.1), Math.sin(b) * v, rand(0.26, 0.46), rand(0.07, 0.13), FLAME[i % 3], -2.2, 1);
    }
  }
}
