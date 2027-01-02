// Das klassische Arsenal: Pistole, Schrotflinte, Uzi, Plasmakanone, Chaingun, Doppelflinte, Raketenwerfer, Granatwerfer, Plasmagewehr, Laser und die
// Machete – mit Magazin, Vorrat und Nachladen. Es ist die andere Art zu spielen neben dem Relikt (relic.ts): Man wählt sie in den Einstellungen, dann baut Rules ein
// Arsenal auf, und das Relikt bleibt im Schrank.
//
// Man beginnt mit der Pistole; die Machete hängt von Anfang an daneben. Weitere Waffen bringt der Altar (data/arsenal.ts, GABEN); von Pistole und Uzi
// eine zweite, dann trägt man ein Paar, eine in jeder Hand. Für die Pistole reicht der Vorrat immer, alles andere frisst Munition, die Gegner fallen
// lassen.
//
//   Laden      ein Magazin auf einmal – beim Paar beide zugleich –, Schrotflinte, Raketen- und Granatwerfer Schuss für Schuss; wer dabei abdrückt, hört auf und schießt
//   Rausch     macht hier nicht stärker: Er gibt Punkte und treibt die Musik. Eine Entladung gibt es nicht, die gehört dem Relikt
//   Zweitens   die zweite Taste tut, was in WAFFEN unter `zweit` steht: Sie kostet nichts als Munition oder Zeit
//   Overdrive  acht Sekunden lang kostet kein Schuss etwas, und alles geht schneller
//
// Von außen: Rules ruft update (jedes Bild, in dem man handeln kann), settle (immer), falls, trove, supply und gift; Game ruft take, wenn etwas
// aufgehoben ist. Das Bild steht in hud/arsenal.ts, die Zeichnung in art/waffen/arsenal/.
import { clamp, rand } from '../../core/util';
import { EYE, PLAYER_R, S_DYING, S_SPAWN } from '../common';
import * as klang from '../../klang/arsenal';
import { BOX_HP, GABEN, gabenNach, GREIFT_ZU, JEDE, KALIBER, type Kaliber, pulver, SCHWER, stamm, STARTWAFFEN, WAFFEN, WAFFEN_IDS, type WaffenDef, type WaffenId, WAHN, type Werte, type Zweit } from '../data/arsenal';
import type { Enemy, Pickup, V3 } from '../entities';
import type { Game } from '../game';
import type { CoreKind } from '../data/arms';
import type { RGB } from '../../gfx/renderer';
import { doppelt } from '../turm/laden';
import { BolzenFlug } from './bolzen';
import { Casings, type Huelse } from './casings';
import { Granaten } from './granaten';
import { BEUTE, Kerne, LAEDT, SCHNITT } from './kerne';
import { Klinge } from './klinge';
import { Laeufe } from './laeufe';
import { Laser } from './laser';
import { Lead, POWDER } from './lead';
import { Plasma } from './plasma';
import { Raketen } from './raketen';
import { Risse } from './riss';
import { Sprengsaetze } from './sprengsatz';
import { Wunden } from './wunden';
import { Wurf } from './wurf';
import { Zweitschuss } from './zweitschuss';

/** Wechseln: So lange (s) sinkt die alte, so lange kommt die neue hoch; schießen kann man kurz davor */
const SENKEN = 0.13,
  HEBEN = 0.22,
  BEREIT = 0.07;
/** Wer während einer Pause abdrückt, dessen Schuss merkt sie sich so lange (s) */
const MERKT = 0.18;
/** ... und wer nachladen will, solange sie noch durchlädt oder erst hochkommt, dessen Wunsch so lange */
const MERKT_LADEN = 0.7;
/** ... und die zweite Taste: So lange dauert es, bis er nach einem Hieb werfen kann */
const MERKT_ZWEIT = 0.4;
/** Nur ein Lauf: so kurz (s) ist die Pause danach, und so viel vom Rückstoß bleibt */
const EIN_LAUF = { pace: 0.24, kick: 0.6 };
/** Die Chaingun: Tippt er die zweite Taste nur an, drehen sich die Läufe trotzdem so lange (s) */
const VORLAUF = 1.2;
/** Die Schrotflinte leert ihr Rohr: Pause und Pumpen dauern nur so viel, die Kugeln fliegen um so viel (Bogenmaß) breiter und jede richtet nur so viel an
 * (`spreng`: ein Explosionsgeschoss), auch der Rückstoß ist kleiner; Explosionsgeschosse schlagen reihum so weit neben dem Fadenkreuz ein */
const HAST = { pace: 0.4, breit: 0.2, dmg: 0.8, spreng: 0.7, kick: 0.72 },
  HAST_AB = [0, -0.17, 0.17, -0.09, 0.09, -0.24, 0.24] as const;
/** Der Hinweis, was die zweite Taste tut: So lange (s) steht er da, sobald die Waffe oben ist */
const HINWEIS = 4.5;
/** Augenblicke im Laden eines Magazins (0..1): das alte fällt, das neue ist da, es rastet ein, der Schlitten schnappt vor */
export const FAELLT = 0.2,
  KOMMT = 0.38,
  RASTET = 0.62,
  SCHNAPPT = 0.8;
/** Die Schrotflinte: so lange (s) hebt er sie zum Laden an und setzt sie wieder ab; so weit in einer Patrone ist sie drin */
const ANSETZEN = 0.2,
  ABSETZEN = 0.3;
export const DRIN = 0.6;
/** ... und nach dem Schuss (s): zurück, wieder vor (oder die Trommel setzt sich in Bewegung und rastet wieder ein) */
export const PUMPE = [0.22, 0.44] as const;

/** Eine Waffe in einer Hand */
export interface Hand {
  /** 1 = rechts, −1 = links */
  side: 1 | -1;
  ammo: number;
  /** Zeit seit ihrem letzten Schuss (s), und der wievielte es war */
  since: number;
  shots: number;
  kick: number;
  /** Doppelflinte: so viele Läufe feuerte sie zuletzt, und war es nur einer, welcher (1 = rechts, −1 = links; 0 = beide) */
  auf?: number;
  lauf?: -1 | 0 | 1;
}
/** Wie ein Schuss von dem abweicht, was die Waffe sonst tut */
export interface Schuss {
  /** aus dieser Hand (sonst abwechselnd) */
  hand?: Hand;
  /** Doppelflinte: nur aus einem Lauf */
  solo?: boolean;
  /** so weit neben dem Fadenkreuz (Bogenmaß); Schrot: um so viel breiter */
  ab?: number;
  breit?: number;
  /** so viel vom Schaden, vom Rückstoß */
  mal?: number;
  wucht?: number;
  /** Pistole: Er hat gezielt */
  gezielt?: boolean;
  /** Uzi: Wen es trifft, der bleibt so lange (s) stehen, wenn er nicht zu schwer ist */
  steht?: number;
  /** Plasmagewehr: Der Bolzen gehört diesem */
  ziel?: Enemy;
}
/** Wer mindestens so viel Leben hat, den hält kein Schwenk auf */
const SCHWER_AB = 12;
/** So hart (Gun.ray, kick) trifft ein gezielter Schuss der Pistole */
const GEZIELT = 2.2;
/** So viel vom Kristall frisst ein Stoß des Lasers, wenn er ganz heiß ist */
const STOSS_KOSTET = 12;
/** Was er von einer Waffe hat */
export interface Besitz {
  id: WaffenId;
  haende: Hand[];
}
/** ... und alles zusammen, mit Magazinen und Vorrat */
export interface Tasche {
  waffen: { id: WaffenId; ammo: number[] }[];
  vorrat: Record<Kaliber, number>;
  id: WaffenId;
  /** seltene Kerne (ältere Spielstände kennen sie nicht) */
  kerne?: CoreKind[];
}
/** Woran er gerade ist: −1 = nichts, sonst 0..1 */
export interface Laden {
  t: number;
  /** war sie ganz leer? (dann steht der Schlitten offen) */
  leer: boolean;
  /** Patrone für Patrone: ansetzen, laden, absetzen */
  phase: 'auf' | 'patrone' | 'zu';
}

/** Der Wachdienst des Turms (turm/alarm.ts) hat so viel mehr Munition dabei */
const WACHDIENST = 2;

export class Arsenal {
  /** Hülsen in der Luft und am Boden; das Dauerfeuer der Uzi leiht sich seine Leuchtspuren vom Blei */
  readonly lead: Lead;
  readonly cases: Casings;
  /** Was die Plasmakanone verschossen hat und noch fliegt */
  readonly plasma: Plasma;
  /** ... und der Raketenwerfer */
  readonly raketen: Raketen;
  /** ... und der Granatwerfer: Was liegen bleibt, wartet als Mine */
  readonly granaten: Granaten;
  /** ... und was seine Gravitationsgranaten aufreißen */
  readonly risse: Risse;
  /** ... und die Flinte, wenn Explosionsgeschosse in ihr stecken */
  readonly sprengsaetze: Sprengsaetze;
  /** Wer von einem Dum-Dum-Geschoss blutet */
  readonly wunden: Wunden;
  /** ... und das Plasmagewehr */
  readonly bolzen: BolzenFlug;
  /** Der Strahl des Lasers */
  readonly laser: Laser;
  /** Die Klinge der Machete */
  readonly klinge: Klinge;
  /** ... und wo sie ist, wenn er sie geworfen hat */
  readonly wurf: Wurf;
  /** Die zweite Taste, wo man sie hält oder wo auf einen Druck mehrere Schüsse folgen */
  readonly zweitschuss: Zweitschuss;
  /** Die drehenden Läufe der Chaingun */
  readonly laeufe: Laeufe;
  /** Seltene Kerne, aus den verschlossenen Räumen des Turms */
  readonly kerne: Kerne;
  /** Was er trägt */
  readonly besitz = new Map<WaffenId, Besitz>();
  /** Was er in der Hand hat – und was gleich, wenn er gerade wechselt */
  id: WaffenId = 'pistole';
  next: WaffenId | null = null;
  /** Wechseln: so weit ist sie gerade unten (0 = oben, 1 = ganz weg) */
  sunk = 1;
  /** Beim letzten Wechsel blieb die Waffe, nur ihre Munition ist eine andere */
  blieb = false;
  laden: Laden = { t: -1, leer: false, phase: 'auf' };
  /** Vorrat je Kaliber */
  readonly vorrat: Record<Kaliber, number> = { schrot: 0, neun: 0, zelle: 0, gurt: 0, rakete: 0, kristall: 0, granate: 0, riss: 0, dumdum: 0, spreng: 0, super: 0 };
  /** Zum Testen und im Raum der Brut: Nichts geht aus */
  endlos = false;
  /** Zeit seit dem letzten Fund (s), was es war und wie viel */
  got: { t: number; cal: Kaliber | null; n: number } = { t: 9, cal: null, n: 0 };
  /** Zeit, seit die Waffe in der Hand ist (s) */
  held = 0;
  /** für die Auswertung */
  readonly log = { shots: 0, zweit: 0, found: 0, dry: 0, per: Object.fromEntries(WAFFEN_IDS.map((id) => [id, 0])) as Record<WaffenId, number> };
  /** Zeit, seit die zweite Taste zuletzt etwas tat (s) */
  zweitSeit = 9;
  /** So lange (s) steht noch da, was sie mit dieser Waffe tut */
  tipT = 0;
  /** ... und bei welchen er es schon weiß */
  private readonly kennt = new Set<WaffenId>();
  private zweitT = 0;
  private vorlauf = 0;
  /** die zweite Taste liegt noch an, seit er sie mit dieser Waffe gedrückt hat */
  private liegt = false;
  /** So lange (s) dauert es noch bis zum nächsten Schuss */
  cool = 0;
  /** Die Schrotflinte leert gerade ihr Rohr, so oft schon */
  private hast = 0;
  private want = 0;
  private wantLoad = 0;
  private wasFire = false;
  /** beim Paar: wer als Nächstes schießt */
  private turnOf = 0;
  private purse = 0;
  /** so viele Schachteln fielen schon, seit er besondere Munition brauchen kann */
  private boxes = 0;
  /** der Rückstoß trägt ihn noch (Schritt je Sekunde) */
  private readonly schub = { x: 0, z: 0 };
  /** Vor der ersten Welle: Diese stehen zur Wahl, eine nimmt er mit (null: nichts zu wählen) */
  wahl: readonly WaffenId[] | null = null;
  /** Was der Altar wann hergibt */
  private gaben = GABEN;
  /** so viele Gaben des Altars sind schon vergeben */
  private given = 0;
  private pumped = 0;
  /** so viele leere Hülsen stecken noch in der Trommel */
  private leere = 0;
  /** Teilen sich zwei eine Taste: die, die er dort zuletzt in der Hand hatte */
  private readonly zuletzt = new Map<number, WaffenId>();
  /** ... und mit welcher Munition er jede Waffe zuletzt geladen hatte */
  private readonly geladen = new Map<WaffenId, WaffenId>();

  /** `vorher`: das Arsenal, das er eben noch trug. Was die zweite Taste tut, weiß er dann schon */
  constructor(
    private readonly g: Game,
    vorher?: Arsenal,
  ) {
    if (vorher) this.kennt = vorher.kennt;
    this.lead = new Lead(g);
    this.cases = this.lead.cases;
    this.plasma = new Plasma(g);
    this.raketen = new Raketen(g);
    this.granaten = new Granaten(g);
    this.risse = new Risse(g);
    this.sprengsaetze = new Sprengsaetze(g);
    this.wunden = new Wunden(g);
    this.bolzen = new BolzenFlug(g);
    this.laser = new Laser(g);
    this.klinge = new Klinge(g);
    this.wurf = new Wurf(g);
    this.zweitschuss = new Zweitschuss(g, this);
    this.laeufe = new Laeufe(g);
    this.kerne = new Kerne(g);
    this.nimm('pistole');
    this.nimm('machete');
  }

  // ---------------------------------------------------------------- Was er hat

  get def(): WaffenDef {
    return WAFFEN[this.id];
  }
  get haende(): Hand[] {
    return this.besitz.get(this.id)!.haende;
  }
  get paar(): boolean {
    return this.haende.length > 1;
  }
  /** Ihre Werte: einzeln oder als Paar */
  werte(id = this.id): Werte {
    const d = WAFFEN[id];
    return (this.besitz.get(id)?.haende.length ?? 1) > 1 && d.paar ? d.paar : d.eine;
  }
  get color(): RGB {
    return this.def.col;
  }
  /** Schuss in beiden Händen; so viele gingen hinein */
  get ammo(): number {
    return this.haende.reduce((n, h) => n + h.ammo, 0);
  }
  get size(): number {
    return this.def.magazin * this.haende.length;
  }
  /** Vorrat für diese Waffe, in Schuss (Infinity: geht nie aus) */
  spare(id = this.id): number {
    const { kaliber: k, je = 1 } = WAFFEN[id];
    return k && !this.endlos ? Math.floor(this.vorrat[k] * je) : Infinity;
  }
  /** Schuss insgesamt, die ihm mit dieser Waffe bleiben */
  bleibt(id: WaffenId): number {
    const b = this.besitz.get(id);
    return b ? b.haende.reduce((n, h) => n + h.ammo, 0) + this.spare(id) : 0;
  }
  get loading(): boolean {
    return this.laden.t >= 0;
  }
  get canLoad(): boolean {
    return !this.loading && this.next === null && this.spare() > 0 && this.ammo < this.size;
  }
  /** Fehlt es an Munition für irgendetwas, das er trägt? (Besondere ist immer knapp) */
  get low(): boolean {
    return this.kaliber.some((k) => !KALIBER[k].selten && this.vorrat[k] < KALIBER[k].box * 1.2);
  }
  /** Kaliber, die er brauchen kann */
  get kaliber(): Kaliber[] {
    return [...new Set(WAFFEN_IDS.flatMap((id) => (this.besitz.has(id) && WAFFEN[id].kaliber ? [WAFFEN[id].kaliber!] : [])))];
  }
  /** Was die zweite Taste mit der in der Hand tut (null: nichts) */
  get zweit(): WaffenDef['zweit'] | null {
    return WAFFEN[stamm(this.id)].zweit ?? null;
  }
  /** ... und ob sie es gerade könnte */
  get zweitBereit(): boolean {
    if (this.next !== null) return false;
    switch (this.zweit?.art) {
      case 'zuendet': return this.granaten.list.length > 0;
      case 'platzt': return this.plasma.list.length > 0;
      case 'wirft': return this.wurf.bereit;
      case 'stoss': return !this.loading && this.ammo > 0 && this.laser.reif;
      case undefined: return false;
      default: return !this.loading && this.ammo > 0;
    }
  }
  /** So viel länger oder kürzer dauert gerade, was nach einem Schuss mit ihr geschieht (Pumpen, Trommel) */
  get takt(): number {
    return (this.g.overdrive > 0 ? WAHN : 1) * (this.hast ? HAST.pace : 1);
  }
  /** So schnell kommt er mit ihr voran (1 = wie sonst) */
  get tempo(): number {
    // (die Machete ist leicht: Mit ihr läuft er schneller, sobald er sie oben hat)
    return 1 - (this.def.dreht?.last ?? 0) * this.laeufe.fahrt + ((this.def.klinge?.tempo ?? 1) - 1) * (1 - this.sunk) - this.zweitschuss.last;
  }
  /** So weit trägt sie das Auto-Feuer (null: so weit wie jede) */
  get reach(): number | null {
    const { schrot, klinge } = this.def;
    return schrot?.weit ?? (klinge ? klinge.weit + 0.15 : null);
  }

  // ---------------------------------------------------------------- Ein Bild lang

  /** `slot`: Taste 0, 1, 2, 3 … (−1 = keine); `step`: eine weiter (1) oder zurück (−1); `sorte`: dieselbe, aber mit anderer Munition; `alt`: die zweite Taste, eben
   * gedrückt, `halt`: ... und gehalten */
  update(dt: number, fire: boolean, load: boolean, slot = -1, step = 0, sorte = false, alt = false, halt = false): void {
    this.got.t += dt;
    this.held += dt;
    this.waehle(slot, step, sorte);
    this.wechsle(dt);
    // (wer kurz tippt, während sie noch nachlädt oder durchlädt, dessen Schuss kommt gleich danach)
    this.want = fire ? MERKT : Math.max(0, this.want - dt);
    const pressed = fire && !this.wasFire;
    this.wasFire = fire;
    const will = fire || this.want > 0;
    this.cool -= dt;
    this.pumpe();
    this.wantLoad = load ? MERKT_LADEN : Math.max(0, this.wantLoad - dt);
    const zweit = this.zweit?.art;
    this.zweitT = alt ? MERKT_ZWEIT : Math.max(0, this.zweitT - dt);
    // (wer sie beim Wechseln weiter hält, meint die alte Waffe: Die neue wartet, bis er sie neu drückt)
    this.liegt = halt && (this.liegt || alt);
    const leert = zweit === 'leert' && (this.liegt || this.zweitT > 0);
    if (this.hast && !leert && this.haende[0].since > PUMPE[1]) this.hast = 0;
    if (this.loading) this.lade(dt, will, leert || (zweit === 'faecher' && this.zweitT > 0));
    else if (this.wantLoad > 0) this.beginne();
    const oben = this.next === null && this.sunk < BEREIT / HEBEN;
    const ready = oben && !this.loading && !(this.def.klinge && this.wurf.weg);
    this.vorlauf = alt ? VORLAUF : Math.max(0, this.vorlauf - dt);
    if (alt && oben) this.zweitens(zweit);
    this.erklaert(dt, oben);
    const wartet = this.zweitschuss.update(dt, zweit, ready && this.ammo > 0, this.zweitT > 0, this.liegt);
    const { dreht } = this.def;
    const an = ready && will && this.ammo > 0 && !wartet && !this.laser.kalt;
    // (drehende Läufe müssen erst in Fahrt kommen)
    const laeuft = !dreht || this.laeufe.fahrt >= dreht.ab;
    // (die zweite Taste dreht sie schon an, ohne zu schießen)
    const vor = ready && zweit === 'dreht' && this.ammo > 0 && (halt || this.vorlauf > 0);
    if (vor && !an) this.zweitSeit = 0;
    this.laeufe.update(dt, dreht, an || vor, an && laeuft);
    const hagelt = an && fire && !!this.def.hagel && laeuft;
    this.lead.update(dt, hagelt, 1);
    this.laser.update(dt, this.def.strahl, an);
    this.klinge.update(dt, !!this.def.klinge && this.next === null && !this.wurf.weg);
    if (!ready) {
      this.cool = Math.max(this.cool, 0);
      return;
    }
    if (this.ammo <= 0) {
      this.cool = Math.max(this.cool, 0);
      // leer: Sie lädt von selbst, sobald der Schuss verklungen ist – oder er greift zur nächsten, die noch etwas hat
      if (Math.min(...this.haende.map((h) => h.since)) < 0.2) return;
      if (this.spare() > 0) this.beginne();
      else {
        if (pressed) this.g.sfx.play(klang.klick);
        this.log.dry++;
        this.zieh(this.beste());
      }
      return;
    }
    const solo = this.zweitT > 0 && zweit === 'einlauf',
      stoss = this.zweitT > 0 && zweit === 'stoss' && this.laser.reif,
      wirft = this.zweitT > 0 && zweit === 'wirft' && this.wurf.bereit;
    if (wartet || this.laser.kalt || (!will && !solo && !leert && !stoss && !wirft)) {
      this.cool = Math.max(this.cool, 0);
      return;
    }
    if (this.cool > 0) return;
    if (!laeuft) {
      this.cool = 0;
      return;
    }
    if (wirft) {
      this.tat();
      this.log.per[this.id]++;
      this.wurf.wirf();
      return;
    }
    if (stoss) {
      this.stoesst();
      return;
    }
    const { perks, overdrive } = this.g;
    const { klinge } = this.def;
    // (schwere Munition macht eine Klinge nicht schwerer)
    const pace = ((solo ? EIN_LAUF.pace : this.werte().pace * (leert ? HAST.pace : 1)) / (dreht ? this.laeufe.fahrt : 1)) * (perks.heavy && !klinge ? SCHWER.pace : 1) * (overdrive > 0 ? WAHN : 1);
    if (leert) {
      // (das Ganze zählt als einmal, solange er drückt)
      if (!this.hast) this.tat();
      this.zweitT = this.zweitSeit = 0;
      this.hast++;
    } else this.hast = 0;
    if (solo) this.tat();
    else if (!leert) this.want = 0;
    if (klinge) {
      this.cool = pace * this.schlage(klinge, pace);
      return;
    }
    this.cool = Math.max(this.cool, -pace / 2) + pace;
    if (!leert) this.schuss({ solo });
    else if (this.def.spreng) this.schuss({ ab: HAST_AB[(this.hast - 1) % HAST_AB.length], wucht: HAST.kick, mal: HAST.spreng });
    else this.schuss({ breit: HAST.breit, wucht: HAST.kick, mal: HAST.dmg });
  }

  /** Der Laser gibt seine ganze Hitze auf einmal her: Je heißer er war, desto mehr kostet und trifft es */
  private stoesst(): void {
    const { g, laser } = this;
    const [h] = this.haende;
    const { heiss } = laser;
    if (g.overdrive <= 0) h.ammo = Math.max(0, h.ammo - Math.ceil(STOSS_KOSTET * heiss));
    h.since = 0;
    h.shots++;
    h.kick = 1.6 * heiss;
    this.log.shots++;
    this.log.per[this.id]++;
    const { vorn } = this.werte();
    laser.stoesst([h.side * vorn[0], vorn[1], 0.5], g.perks.heavy ? SCHWER.dmg : 1, this.def.col);
    g.gun.muzzle = 1;
    g.shake = Math.min(1.5, g.shake + 0.7 * heiss);
    g.feel.fire(1.6 * heiss, 0);
    this.tat();
  }

  // ---------------------------------------------------------------- Die zweite Taste

  /** Eben gedrückt. Zünden geht immer, auch mitten im Laden; was ein Schuss ist oder ein Wurf, kommt, sobald sie so weit ist (update) */
  private zweitens(art: Zweit | undefined): void {
    const { sfx } = this.g;
    if (art === 'zuendet' || art === 'platzt') {
      const n = art === 'zuendet' ? this.granaten.zuendeAlle() : this.plasma.sprenge();
      if (n) {
        this.tat();
        sfx.play(klang.gezuendet);
        this.haende[0].kick = Math.max(this.haende[0].kick, 0.5);
      } else sfx.play(klang.klick);
    } else if (!art) sfx.play(klang.klick);
    else if (art === 'stoss' && !this.laser.reif) {
      // (er ist noch zu kalt)
      this.zweitT = 0;
      sfx.play(klang.klick);
    }
    else if (art === 'dreht') this.kann();
  }

  /** Sie hat etwas getan */
  tat(): void {
    this.zweitT = 0;
    this.zweitSeit = 0;
    this.log.zweit++;
    this.kann();
  }

  /** Jetzt weiß er, was sie tut */
  kann(): void {
    this.kennt.add(stamm(this.id));
    this.tipT = 0;
  }

  /** Hat er eine Waffe zum ersten Mal oben, steht einen Augenblick lang am Fadenkreuz, was die zweite Taste mit ihr tut */
  private erklaert(dt: number, oben: boolean): void {
    this.tipT = Math.max(0, this.tipT - dt);
    if (this.next !== null) this.tipT = 0;
    const id = stamm(this.id);
    if (!oben || this.held < 0.5 || !this.zweit || this.kennt.has(id)) return;
    this.kennt.add(id);
    this.tipT = HINWEIS;
  }

  /** Jedes Bild, auch wenn der Spieler fällt */
  settle(dt: number): void {
    for (const { haende } of this.besitz.values()) for (const h of haende) {
      h.since += dt;
      h.kick = Math.max(0, h.kick - dt * (5 + h.kick * 8));
    }
    this.lead.settle(dt);
    this.plasma.update(dt);
    this.raketen.update(dt);
    this.granaten.update(dt);
    this.risse.update(dt);
    this.sprengsaetze.update(dt);
    this.wunden.update(dt);
    this.wurf.update(dt);
    this.zweitschuss.settle(dt);
    this.zweitSeit += dt;
    this.kerne.update(dt);
    this.bolzen.update(dt);
    this.weicht(dt);
  }

  // ---------------------------------------------------------------- Wechseln

  /** Womit er diese Waffe laden kann, die gewöhnliche Munition zuerst */
  sorten(id = this.next ?? this.id): WaffenId[] {
    const s = stamm(id);
    return WAFFEN_IDS.filter((i) => stamm(i) === s && this.besitz.has(i));
  }
  /** Die nächste davon, für die er etwas hat (null: keine) */
  private andere(alle: readonly WaffenId[], id: WaffenId): WaffenId | null {
    const i = alle.indexOf(id);
    return [...alle.slice(i + 1), ...alle.slice(0, Math.max(0, i))].find((id) => this.bleibt(id) > 0) ?? null;
  }
  private waehle(slot: number, step: number, sorte: boolean): void {
    const now = this.next ?? this.id;
    if (slot >= 0) {
      // (liegen dort mehrere, wechselt noch einmal drücken reihum zur nächsten, für die er etwas hat; sonst kommt die, die er dort zuletzt hatte – hat sie
      // nichts mehr, eine andere)
      const hier = WAFFEN_IDS.filter((id) => WAFFEN[id].platz === slot && this.besitz.has(id));
      const i = hier.indexOf(now),
        alt = this.zuletzt.get(slot);
      const id = i >= 0 ? this.andere(hier, now) : alt && this.bleibt(alt) > 0 ? alt : (hier.find((id) => this.bleibt(id) > 0) ?? hier[0]);
      if (id) this.zieh(id);
    } else if (step) {
      // (Waffe für Waffe, jede mit der Munition, die zuletzt darin war)
      const alle = WAFFEN_IDS.filter((id) => !WAFFEN[id].statt && this.besitz.has(id) && (id === stamm(now) || this.sorten(id).some((i) => this.bleibt(i) > 0)));
      const s = alle[(alle.indexOf(stamm(now)) + step + alle.length) % alle.length];
      if (s === stamm(now)) return;
      const alt = this.geladen.get(s) ?? s;
      this.zieh(this.bleibt(alt) > 0 ? alt : (this.andere(this.sorten(s), alt) ?? s));
    } else if (sorte) {
      const alle = this.sorten(now),
        id = this.andere(alle, now);
      if (id) this.zieh(id);
      else if (alle.length > 1) this.g.sfx.play(klang.klick);
    }
  }

  /** Greift zu dieser */
  zieh(id: WaffenId): void {
    if (id === (this.next ?? this.id)) return;
    // (kehrt er um, ehe die alte unten ist, kommt sie einfach wieder hoch)
    this.next = id === this.id ? null : id;
    this.liegt = false;
    if (this.loading && this.laden.phase !== 'zu') this.laden.t = -1;
  }

  private wechsle(dt: number): void {
    if (this.next === null) {
      this.sunk = Math.max(0, this.sunk - dt / HEBEN);
      return;
    }
    this.sunk += dt / SENKEN;
    if (this.sunk < 1) return;
    this.sunk = 1;
    this.blieb = this.id !== this.next && stamm(this.id) === stamm(this.next);
    this.id = this.next;
    this.next = null;
    this.zuletzt.set(this.def.platz, this.id);
    this.geladen.set(stamm(this.id), this.id);
    this.held = 0;
    this.laden.t = -1;
    this.turnOf = 0;
    this.cool = 0;
    this.hast = 0;
    this.want = 0;
    this.pumped = 2;
    if (this.def.klinge) this.g.sfx.play(klang.blank);
    else if (this.blieb) this.g.sfx.play(klang.umgeladen, stamm(this.id));
    else this.g.sfx.play(klang.ziehen, !!this.def.beide);
  }

  /** Die nächste, für die noch etwas da ist */
  private beste(): WaffenId {
    const { statt } = this.def;
    return statt && this.bleibt(statt) > 0 ? statt : GREIFT_ZU.find((id) => this.bleibt(id) > 0) ?? 'pistole';
  }

  // ---------------------------------------------------------------- Laden

  private beginne(): void {
    if (!this.canLoad) return;
    // (nach einem Schuss muss erst durchgeladen sein)
    if (this.def.einzeln && this.pumped < 2) return;
    this.laden = { t: 0, leer: this.ammo <= 0 && !this.def.trommel, phase: 'auf' };
    this.want = this.wantLoad = 0;
    if (!this.def.einzeln) this.g.sfx.play(this.wechselt().laut, 0);
    else if (this.def.granate) this.g.sfx.play(klang.schwenkt, 0);
  }

  /** Womit er sie lädt: wie es klingt, was dabei zu Boden fällt (null: nichts, sie wirft ihre Hülsen aus) und wo */
  private wechselt(): { laut: typeof klang.magazin; leer: Huelse | null; wo: (h: Hand) => V3 } {
    const { kugel, bolzen, strahl, dreht, kipp } = this.def;
    if (kipp) return { laut: klang.klappt, leer: null, wo: () => [0, 0, 0] };
    if (kugel) return { laut: klang.zelle, leer: 'zelle', wo: () => [3, -14, 46] };
    if (bolzen) return { laut: klang.zelle, leer: 'zelle', wo: () => [9, -26, 44] };
    if (strahl) return { laut: klang.kristall, leer: 'kristall', wo: () => [3, -14, 46] };
    if (dreht) return { laut: klang.gurt, leer: 'kiste', wo: () => [5, -20, 46] };
    return { laut: klang.magazin, leer: 'magazin', wo: (h) => [h.side * (this.paar ? 17 : 9), -26, 44] };
  }

  /** `will`, `rechts`: Er will schießen, mit der ersten oder der zweiten Taste */
  private lade(dt: number, will: boolean, rechts: boolean): void {
    const L = this.laden;
    const { sfx, overdrive } = this.g;
    const schnell = (overdrive > 0 ? 1 / WAHN : 1) * (this.kerne.has('plasma') ? LAEDT : 1);
    const p = L.t;
    if (!this.def.einzeln) {
      const { laut, leer, wo } = this.wechselt();
      L.t += (dt * schnell) / this.werte().laden;
      if (p < FAELLT && L.t >= FAELLT) for (const h of this.haende) {
        if (leer) this.cases.toss(wo(h), leer);
        // (was verschossen ist, springt nach hinten heraus, die eine nach links, die andere nach rechts)
        else for (let i = h.ammo; i < this.def.magazin; i++) this.cases.eject([i & 1 ? -2.5 : -5.5, -6, 44], i & 1 ? 0.9 : -1, this.huelse);
      }
      if (p < RASTET && L.t >= RASTET) {
        sfx.play(laut, 1);
        // (ab hier ist es drin: Wer jetzt wechselt, hat es nicht umsonst getan)
        for (const h of this.haende) this.fuelle(h, this.def.magazin - h.ammo);
      }
      if (p < SCHNAPPT && L.t >= SCHNAPPT) sfx.play(laut, 2);
      if (L.t >= 1) L.t = -1;
      return;
    }
    const [h] = this.haende;
    // (ein kurzer Druck genügt: Er lädt die eine noch zu Ende, dann schießt er)
    if (will && h.ammo > 0) this.want = MERKT;
    if (rechts && h.ammo > 0) this.zweitT = MERKT_ZWEIT;
    will ||= rechts;
    if (L.phase === 'auf') {
      L.t += (dt * schnell) / ANSETZEN;
      if (L.t >= 1) {
        L.phase = 'patrone';
        L.t = 0;
        // (die Trommel ist offen: Was darin verschossen ist, fällt heraus)
        for (; this.leere > 0; this.leere--) this.cases.toss([1 + this.leere * 2.4, -30 - (this.leere % 3) * 3, 46], 'granate');
      }
    } else if (L.phase === 'patrone') {
      L.t += (dt * schnell) / this.def.eine.laden;
      if (p < DRIN && L.t >= DRIN) {
        this.fuelle(h, 1);
        sfx.play(this.def.granate ? klang.granate : this.def.trommel ? klang.eingesteckt : klang.patrone, h.ammo);
      }
      // voll, nichts mehr da – oder er will schießen
      if (L.t >= 1 || (will && h.ammo > 0 && L.t >= DRIN + 0.1)) {
        L.t = 0;
        if (h.ammo >= this.def.magazin || this.spare() <= 0 || will) {
          L.phase = 'zu';
          if (this.def.granate) sfx.play(klang.schwenkt, 1);
          if (L.leer) {
            sfx.play(klang.pumpe, 0);
            this.pumped = 1;
          }
        }
      }
    } else {
      // (war sie leer, muss er noch einmal durchladen)
      L.t += (dt * schnell) / (L.leer ? ABSETZEN : ABSETZEN * 0.6);
      if (L.leer && this.pumped < 2 && L.t >= 0.6) {
        this.pumped = 2;
        sfx.play(klang.pumpe, 1);
      }
      if (L.t >= 1) {
        L.t = -1;
        this.pumped = 2;
      }
    }
  }

  private fuelle(h: Hand, n: number): void {
    const { kaliber: k, je = 1 } = this.def;
    const m = Math.min(n, this.spare());
    h.ammo += m;
    if (k && !this.endlos) this.vorrat[k] -= m / je;
  }

  /** Nach jedem Schuss mit der Schrotflinte: zurück (die Hülse springt heraus), wieder vor. Eine Trommel rückt stattdessen weiter */
  private pumpe(): void {
    if (!this.def.einzeln || this.pumped > 1 || this.loading) return;
    if (this.haende[0].since < PUMPE[this.pumped] * this.takt) return;
    if (!this.pumped && !this.def.trommel) this.cases.eject([15, -13.5, 48], 1.5, this.huelse);
    this.g.sfx.play(this.def.trommel ? klang.trommel : klang.pumpe, this.pumped as 0 | 1);
    this.pumped++;
  }

  /** Was aus einer Flinte springt */
  private get huelse(): Huelse {
    const { spreng, stoss } = this.def;
    return spreng ? 'spreng' : stoss ? 'super' : 'schrot';
  }

  // ---------------------------------------------------------------- Der Hieb

  /** Liefert, wie viel länger als sonst er danach braucht */
  private schlage(werte: NonNullable<WaffenDef['klinge']>, pace: number): number {
    const [h] = this.haende;
    h.since = 0;
    h.shots++;
    this.log.per[this.id]++;
    return this.klinge.hieb(this.kerne.has('saw') ? { ...werte, dritter: { ...werte.dritter, dmg: werte.dritter.dmg * SCHNITT } } : werte, this.werte().dmg * (this.kerne.has('saw') ? SCHNITT : 1), pace);
  }

  // ---------------------------------------------------------------- Der Schuss

  /** Liefert, wen er traf, sofern es gleich feststeht */
  schuss({ hand, solo, ab = 0, breit = 0, mal = 1, wucht: ruck = 1, gezielt, steht, ziel }: Schuss = {}): Enemy | null {
    const { g, haende, def } = this;
    let h = hand ?? haende[this.turnOf % haende.length];
    if (h.ammo <= 0) h = haende.find((h) => h.ammo > 0)!;
    this.turnOf = (haende.indexOf(h) + 1) % haende.length;
    const w = this.werte();
    h.since = 0;
    h.shots++;
    const wucht = solo ? EIN_LAUF.kick : ruck;
    h.kick = w.kick * wucht;
    this.log.shots++;
    this.log.per[this.id]++;
    // (aus allen Läufen auf einmal – kostet es gerade nichts, steckt er dafür zwei neue ein)
    const auf = def.kipp && !solo ? h.ammo : 1;
    if (def.kipp) {
      h.auf = auf;
      h.lauf = auf > 1 ? 0 : h.ammo > 1 ? 1 : -1;
      h.ammo -= auf;
      if (g.overdrive > 0 && def.kaliber) this.vorrat[def.kaliber] = Math.min(KALIBER[def.kaliber].most, this.vorrat[def.kaliber] + auf);
    } else if (g.overdrive <= 0) h.ammo--;

    const muzzle: V3 = [h.side * w.vorn[0], w.vorn[1], 0.5];
    const dmg = w.dmg * mal * (g.perks.heavy ? SCHWER.dmg : 1);
    const yaw = g.yaw + ab;
    let traf: Enemy | null = null;
    if (def.schrot) {
      g.gun.volley(yaw, def.schrot.streuung + breit, def.kipp ? Math.round((def.schrot.zahl * auf) / def.magazin) : def.schrot.zahl, def.schrot.nah, muzzle, dmg, POWDER, def.schrot.schwund, def.schrot.fuerst);
      if (def.stoss) this.wirft(def.stoss * Math.sqrt(auf / def.magazin), def.schrot.streuung, muzzle, def.col);
    } else if (def.hagel) {
      traf = this.lead.bullet(yaw, muzzle, dmg, 1, false, POWDER);
      if (traf && steht && traf.type !== 'lord' && traf.def.hp < SCHWER_AB && !traf.reel && traf.state !== S_DYING && traf.state !== S_SPAWN) g.brood.stun(traf, steht);
      // (von so vielen Hülsen sieht man nur jede zweite)
      if (!def.dreht || h.shots & 1) this.cases.eject([h.side * (this.paar ? 20 : 16.5), -9.5, 50], h.side * 1.3);
    } else if (def.kugel) this.plasma.fire(g.yaw, muzzle, dmg, def.col);
    else if (def.rakete) this.raketen.fire(yaw, muzzle, dmg);
    else if (def.granate) {
      this.granaten.fire(g.yaw, muzzle, def.granate, dmg);
      this.leere = Math.min(def.magazin, this.leere + 1);
    } else if (def.spreng) this.sprengsaetze.fire(yaw, muzzle, dmg);
    else if (def.bolzen) this.bolzen.fire(g.yaw, muzzle, dmg, def.col, ziel);
    else if (def.strahl) this.laser.brennt(muzzle, dmg * (1 + (def.strahl.mal - 1) * this.laser.heiss), def.col);
    else {
      // (die erste Kugel sitzt; wer sie herausjagt, streut ein wenig)
      const a = gezielt ? g.yaw : g.yaw + rand(-1, 1) * 0.008;
      // (ein gezielter wirft um, wen er trifft, und reißt eine doppelt so tiefe Wunde)
      const kick = gezielt ? GEZIELT : 1;
      if (def.wunde) this.wunden.schuss(a, muzzle, dmg, def.wunde * (gezielt ? 2 : 1), def.col, kick);
      else traf = g.gun.ray(a, POWDER, null, muzzle, false, dmg, 40, kick);
      const t = g.tracers[g.tracers.length - 1];
      t.band = 1;
      t.w = gezielt ? 0.034 : 0.026;
      t.life += 0.04;
      // (hinter einem gezielten steht noch einen Augenblick lang seine Bahn in der Luft)
      if (gezielt) g.tracers.push({ ...t, w: 0.012, band: undefined, life: 0.34, col: def.col });
      this.cases.eject([h.side * (this.paar ? 20 : 15.5), -10, 48], h.side * 1.4);
    }
    if (def.einzeln) this.pumped = 0;
    g.gun.muzzle = 1;
    g.shake = Math.min(1.5, g.shake + w.shake * wucht);
    g.feel.fire(def.hagel || def.bolzen ? 0.22 : def.strahl ? 0.05 : h.kick, haende.length > 1 ? h.side : 0);
    // (was so dicht aufeinander folgt, leuchtet jedes Mal nur halb: Sonst stünde der Boden vor ihm dauernd in Farbe)
    const hell = def.bolzen || def.strahl ? 0.38 : 1;
    g.flare.fire(muzzle[0], pulver(def) ? POWDER : [def.col[0] * hell, def.col[1] * hell, def.col[2] * hell]);
    // (der Strahl summt, solange er steht)
    // (ein Lauf klingt wie die Flinte, einer mit Super Schrot wie sonst beide)
    if (!def.strahl && this.id !== 'machete') g.sfx.play(klang.knall, def.kipp && auf < def.magazin ? (def.stoss ? 'doppelflinte' : 'flinte') : this.id, h.side);
    return traf;
  }

  /** Super Schrot: Es stößt ihn zurück, und vor ihm steht einen Augenblick lang eine Wand aus Funken */
  private wirft(v: number, breit: number, [mx, my, mz]: V3, col: RGB): void {
    const { g } = this;
    const c = Math.cos(g.yaw),
      s = Math.sin(g.yaw);
    this.schub.x -= c * v;
    this.schub.z -= s * v;
    const x = g.x + c * mz - s * mx,
      z = g.z + s * mz + c * mx,
      y = g.eyeY + EYE + my;
    for (let i = 0; i < 44; i++) {
      const a = g.yaw + rand(-1, 1) * breit,
        w = rand(7, 17);
      g.parts.spawn(x, y, z, Math.cos(a) * w, rand(-1.6, 2.4), Math.sin(a) * w, rand(0.12, 0.3), rand(0.014, 0.026), i % 3 ? POWDER : col, 3, 1, true);
    }
    g.flashes.push({ x: x + c * 1.2, y, z: z + s * 1.2, radius: 8, col: [1, 0.72, 0.5], t: 0, life: 0.16, ball: 0 });
    g.feel.blast(x + c, z + s, 0.5);
  }

  /** ... und trägt ihn einen Schritt weit, aber nie in die Glut und nie in die Leere */
  private weicht(dt: number): void {
    const { g, schub } = this;
    if (!schub.x && !schub.z) return;
    const v = Math.hypot(schub.x, schub.z);
    if (v < 0.15 || g.dead || g.dash.t > 0 || g.arena.inPit(g.x + (schub.x / v) * 0.45, g.z + (schub.z / v) * 0.45)) {
      schub.x = schub.z = 0;
      return;
    }
    g.arena.moveStep(g, schub.x * dt, schub.z * dt, PLAYER_R);
    const k = Math.exp(-9 * dt);
    schub.x *= k;
    schub.z *= k;
  }

  // ---------------------------------------------------------------- Fundstücke

  /** Er bekommt diese Waffe – oder, hat er schon eine, die zweite für die linke Hand. Hat er alles, gibt es Munition – im Turm Geld, wenn er die nicht braucht. `still`: ohne Fanfare */
  nimm(id: WaffenId, still = true): void {
    const { g } = this;
    const d = WAFFEN[id];
    // (Munition allein nützt nichts: Die Waffe dazu bekommt er mit)
    if (d.statt && !this.besitz.has(d.statt)) this.nimm(d.statt);
    const da = this.besitz.get(id);
    const hand = (side: 1 | -1, magazin = d.magazin): Hand => ({ side, ammo: magazin, since: 9, shots: 0, kick: 0 });
    if (!da) this.besitz.set(id, { id, haende: d.statt && this.besitz.get(d.statt)!.haende.length > 1 ? [hand(1), hand(-1)] : [hand(1)] });
    else if (d.paar && !d.statt && da.haende.length < 2) {
      da.haende.push(hand(-1));
      // (auch seine andere Munition verschießt er jetzt mit beiden)
      for (const b of this.besitz.values()) if (WAFFEN[b.id].statt === id) b.haende.push(hand(-1, WAFFEN[b.id].magazin));
    } else {
      if (g.turm && (!d.kaliber || KALIBER[d.kaliber].most - this.vorrat[d.kaliber] < KALIBER[d.kaliber].start / 2)) {
        const n = doppelt(id);
        g.turm.kasse.gibt(n, g.x + Math.cos(g.yaw), g.y + 0.4, g.z + Math.sin(g.yaw));
        g.notes.tick(`${d.eine.name} SOLD - $${n}`, d.col, 2.4);
      } else if (d.kaliber) this.munition(d.kaliber, KALIBER[d.kaliber].start);
      return;
    }
    if (d.kaliber) this.vorrat[d.kaliber] = Math.min(KALIBER[d.kaliber].most, this.vorrat[d.kaliber] + KALIBER[d.kaliber].start);
    if (still) return;
    const zwei = !!da;
    // (im Deathmatch hebt er alle paar Sekunden etwas auf: Da genügt eine Zeile am Rand)
    if (g.match) g.notes.tick(this.werte(id).name, d.col, 2);
    else g.notes.stage(this.werte(id).name, 2.4, { look: 'glow', col: d.col, sub: zwei ? 'ONE IN EACH HAND' : d.sagt, subCol: d.col, slight: true });
    g.sfx.play(klang.gefunden);
    g.screenFlash = Math.max(g.screenFlash, 0.14);
    g.flashes.push({ x: g.x, y: g.y + 0.7, z: g.z, radius: 7, col: d.col, t: 0, life: 0.4, ball: 0 });
    // gleich in die Hand damit
    if (this.id === id && this.next === null) {
      this.next = id;
      this.laden.t = -1;
    } else this.zieh(id);
  }

  private munition(k: Kaliber, n: number): void {
    const was = this.vorrat[k];
    this.vorrat[k] = Math.min(KALIBER[k].most, was + n);
    // (was kurz hintereinander kommt, zählt zusammen)
    const more = this.got.cal === k && this.got.t < 0.8 ? this.got.n : 0;
    const mehr = Math.ceil(this.vorrat[k] - was);
    this.got = { t: 0, cal: k, n: more + mehr };
    this.log.found += mehr;
    this.g.sfx.play(klang.schachtel);
  }

  /** Aufgehoben */
  /** Was er trägt, zum Mitnehmen in die nächste Etage des Turms ... */
  get tasche(): Tasche {
    return { waffen: [...this.besitz.values()].map((b) => ({ id: b.id, ammo: b.haende.map((h) => h.ammo) })), vorrat: { ...this.vorrat }, id: this.id, kerne: [...this.kerne.list] };
  }
  /** ... und dort wieder angelegt */
  pack({ waffen, vorrat, id, kerne = [] }: Tasche): void {
    for (const k of kerne) this.kerne.nimm(k, true);
    for (const w of waffen) {
      if (!this.besitz.has(w.id)) this.nimm(w.id);
      if (this.besitz.get(w.id)!.haende.length < w.ammo.length) this.nimm(w.id);
    }
    for (const w of waffen) this.besitz.get(w.id)!.haende.forEach((h, i) => (h.ammo = w.ammo[i] ?? h.ammo));
    Object.assign(this.vorrat, vorrat);
    this.id = id;
  }

  take(p: Pickup): void {
    if (p.core) this.kerne.nimm(p.core);
    else if (p.waffe) this.nimm(p.waffe, false);
    else if (p.cal) this.munition(p.cal, p.zahl ?? KALIBER[p.cal].box);
  }

  /** Der Spieler hat einen erlegt: ab und zu liegt eine Schachtel da, eher von dem, was ihm fehlt – und viel öfter, wenn es die Machete war */
  falls(e: Enemy): void {
    const { kaliber } = this;
    this.kerne.kill(e);
    if (!kaliber.length || e.type === 'lord') return;
    this.purse = Math.min(BOX_HP * 1.5, this.purse + clamp(e.def.hp, 1, 20) * (0.7 + 0.3 * this.g.rules.loot.odds) * (this.klinge.schneidet ? WAFFEN.machete.klinge!.beute : 1) * (this.kerne.has('lead') ? BEUTE : 1) * (e.wach ? WACHDIENST : 1));
    if (this.purse < BOX_HP) return;
    const voll = (k: Kaliber): number => this.vorrat[k] / KALIBER[k].most;
    const alle = kaliber.filter((k) => voll(k) < 1),
      selten = alle.filter((k) => KALIBER[k].selten),
      sonst = alle.filter((k) => !KALIBER[k].selten);
    if (!alle.length) return;
    const pool = selten.length && (++this.boxes % JEDE === 0 || !sonst.length) ? selten : sonst;
    this.purse -= BOX_HP;
    pool.sort((a, b) => voll(a) - voll(b));
    const k = pool[Math.random() < 0.7 ? 0 : pool.length - 1];
    this.lege({ cal: k, zahl: KALIBER[k].box }, e.x, e.z);
  }

  /** Was ein Großer bei sich trägt: von allem eine doppelte Schachtel, von besonderer Munition eine einfache (die des Fürsten fliegt einem zu) */
  trove(x: number, z: number, lord = false): void {
    const A = this.g.arena;
    this.kaliber.forEach((k, i, all) => {
      const X = x + (i - (all.length - 1) / 2) * 0.5;
      // (was in der Mauer landete, bekäme er nie)
      this.lege({ cal: k, zahl: KALIBER[k].box * (KALIBER[k].selten ? 1 : 2) }, A.los(x, z, X, z, A.solid) ? X : x, z, lord);
    });
  }

  private lege(was: Pick<Pickup, 'cal' | 'zahl' | 'waffe'>, x: number, z: number, homing = false): void {
    const { g } = this;
    // (was über der Leere liegen bliebe, treibt ans nächste Ufer)
    if (!homing) ({ x, z } = g.arena.landNear(x, z));
    g.pickups.push({ x, y: g.arena.hoverAt(x, z) + (homing ? 1 : 0.28), z, kind: was.waffe ? 'waffe' : 'mun', ...was, t: 0, ttl: 28, orbit: false, homing });
  }

  /** Die Welle ist geschafft: Der Altar füllt auf – und gibt vielleicht eine Waffe her. Liefert, was unter „Geschafft“ steht. */
  supply(): { text: string; col: RGB } {
    const al = this.g.altar;
    this.kaliber.forEach((k, i) => this.lege({ cal: k, zahl: KALIBER[k].altar }, al.x + 0.3 + i * 0.4, al.z, true));
    const id = this.gift(this.g.wave);
    if (!id) return { text: this.kaliber.length ? (this.g.turm ? 'THE ARMORY CASE REFILLS YOU' : 'THE ALTAR FILLS YOUR POCKETS') : 'CATCH YOUR BREATH', col: [0.95, 0.85, 0.6] };
    return { text: this.ansage(id), col: WAFFEN[id].col };
  }

  /** Was am Altar schwebt */
  ansage(id: WaffenId): string {
    return (this.besitz.has(id) ? 'A SECOND ' : '') + WAFFEN[id].eine.name + ' AT THE ALTAR';
  }

  /** Ab der zweiten Arena: Er darf sich eine Waffe aussuchen ... */
  bietet(): void {
    this.wahl = STARTWAFFEN;
  }
  /** ... und hat sie gleich in der Hand. Der Altar gibt danach die übrigen her, früher als im Klosterhof */
  waehlt(i: number): void {
    const id = this.wahl?.[i];
    this.wahl = null;
    if (!id) return;
    this.gib(id, false);
    this.gaben = gabenNach(id);
    this.g.sfx.play(klang.gefunden);
  }

  /** Nach so vielen Wellen (GABEN): Liegt eine Waffe bereit? Dann schwebt sie über dem Altar */
  gift(welle: number): WaffenId | null {
    // (im Turm liegen sie herum)
    if (this.g.turm) return null;
    const gabe = this.gaben[this.given];
    if (!gabe || gabe.welle > welle) return null;
    this.given++;
    const { g } = this;
    const al = g.altar;
    const ay = g.arena.baseAt(al.x, al.z);
    const { col } = WAFFEN[gabe.id];
    g.pickups.push({ x: al.x, y: ay + 1.4, z: al.z, kind: 'waffe', waffe: gabe.id, t: 0.7 + this.given * 1.4, ttl: 1e9, orbit: true, homing: false });
    g.flashes.push({ x: al.x, y: ay + 1.1, z: al.z, radius: 9, col, t: 0, life: 0.7, ball: 0.8 });
    g.parts.burst(al.x, ay + 1.1, al.z, 22, col, 3.5, 0.8, 0.05, 2.5);
    g.sfx.coreSpawn();
    return gabe.id;
  }

  /** Zum Testen und im Raum der Brut: Er hat alles, und nichts geht aus */
  alles(): void {
    for (const id of WAFFEN_IDS) {
      if (!this.besitz.has(id)) this.nimm(id);
      if (WAFFEN[id].paar && this.besitz.get(id)!.haende.length < 2) this.nimm(id);
    }
    this.given = this.gaben.length;
    this.endlos = true;
  }

  /** Diese gleich in die Hand, `zwei` = als Paar */
  gib(id: WaffenId, zwei: boolean): void {
    if (!this.besitz.has(id)) this.nimm(id);
    if (zwei && WAFFEN[id].paar && this.besitz.get(id)!.haende.length < 2) this.nimm(stamm(id));
    this.id = id;
    this.next = null;
    this.sunk = 0;
  }
}
