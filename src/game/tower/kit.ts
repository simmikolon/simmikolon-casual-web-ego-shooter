// Baukasten der Turm-Etagen (Modus Turmsturm): ein Grundriss aus Rechtecken, die Zellen eines Bürohochhauses
// (Wände, Fenster zur Stadt, Teppich, Parkett, Marmor, Aufzugskabine, Treppenhaus, Schiebetüren) und seine
// Möbel. Die Etagen selbst (etage4.ts ff.) zeichnen damit nur noch ihren Plan.
//
// Jede Zelle hat ihre eigene Deckenhöhe: der Boden gibt sie vor, roof() ändert sie – abgehängte Flure, Kassetten,
// Unterzüge, Lichthöfe. Wo eine hohe Decke an eine niedrige stößt, zeichnet die Arena den Sturz dazwischen.
//
//   Wände      # Bürowand     W Fenster     G Glaswand     K Kern      O Holztäfelung   S Bücherwand
//              M Marmor       P Stütze
//   Böden      . Büro         : Halle (hoch)               c Gang      t Fliesen (Küche)
//              m Marmor (hoch)              n Marmor       p Parkett   h Parkett (hoch)
//              l Aufzugskabine              s Treppenhaus  D Tür
//   Möbel      d Schreibtisch q Stellwand   k Schrank      g Pflanzkübel                T Tisch
//              o Sofa         x Kopierer    r Tresen       v Automat   B Kiste des Depots
//
// Die Verwaltung (Etage 6) ist ein Büro der Achtziger. Dort bestimmt der Boden vor einer Bürowand auch deren
// Verkleidung – so sieht dieselbe Wand im Flur anders aus als im Zimmer dahinter:
//
//   Böden      a Teppich in Altrosa (Büro)      A Velours in Dunkelgrün, Eiche (Direktion)   b Tweed (Großraum)
//              e Terrazzo, Travertin            f Schachbrett (Pausenraum)                   i Flur mit Läufer
//              w Doppelboden (Rechenzentrum)    z Linoleum, gestrichener Stein (Archiv)
//   Wände      L Glasbausteine   Q Stütze aus Travertin   U Innenfenster (Brüstung, darüber Glas: hier geht der Schuss durch)
//   Möbel      j Stellwand    Y Schreibtisch    y Hängeregister   X Archivregal   E Bandlaufwerk   N Großrechner
//              u Baumbeet     R Tresen (Eiche)  F Sitzgruppe      J Küchenzeile
//
// Das Forum (Etage 7) ist das Geschoss für Besucher. Seine Böden sind Ziffern, seine Möbel griechische Buchstaben:
//
//   Böden      0 weiße Kacheln (Waschräume)     1 Granit (Lobby)          2 Schachbrett in Mint (Cafeteria)
//              3 Klinker (Küche)                4 Zottelteppich (Aufenthaltsraum)          5 Teppich (Tagungsräume)
//              6 Läufer (Saal)                  7 Bühnenbretter           8 Kühlraum      9 Technik       ~ Wasser
//   Möbel      α Toilettenkabine (zu)   β Waschtisch    ξ Spind       Ω Empfang aus Granit   υ Bank      σ Granitscheibe (3 hoch)
//              τ Vitrine       γ Ausgabe        ζ Tisch (Cafeteria)   δ Herd        ε Kühlschrank        π Arbeitstisch
//              ρ Notstromaggregat               ω Bar         η Billard       θ Spielautomat     ι Aquarium    κ Sofa
//              λ Konferenztisch                 μ Klappsitze  ν Mischpult     φ Kiste auf Rollen ψ Lautsprecher
//              Π Durchreiche (Brüstung, darüber offen)
//
// Das Erdgeschoss (Etage 0) hat einen eigenen Baukasten, der auf diesem hier steht: halle.ts. Seine Zeichen sind kyrillisch.
// Darauf wiederum steht der des Kontors (Etage 1): kontor.ts. Seine Zeichen sind lateinische Buchstaben mit Akzent.
//
// Böden können höher liegen (raise(), in Vierteln): eine Stufe von einem Viertel geht man hinauf – so steigen die Reihen
// im Saal an. Deckenhöhen zählen immer ab dem Boden der Etage.
//
// Niedrige Möbel (ein halber Schritt) versperren den Weg, aber weder Blick noch Schuss; Stellwände, Schränke,
// Kopierer und Automaten (ein ganzer Schritt) sind Deckung – für den Spieler wie für die Bande.
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { DoorLook, LightDef, PropDef } from '../arena-def';
import { type CellType, type Seg, type Tex, h2 } from '../arena';
import { TALL_CEIL } from './zeichen';

/** Deckenhöhen: Büros und Gänge, Hallen – und die Türen */
export const TW_LOW = 1.5;
export const TW_HIGH = 2;
export const TW_DOOR = 1.25;
/** ... in der Verwaltung: abgehängte Flure, der Lichthof, die Bürotüren aus Holz */
export const TW_DROP = 1.25;
export const TW_ATRIUM = 3;
/** ... im Forum: der Saal, und die Lobby über zwei Geschosse */
export const TW_HALL = 3.25;
export const TW_LOBBY = 4;
const WOOD_DOOR = 1.125;
/** die Granitscheibe in der Lobby: über diese Seite (Blickrichtung) läuft das Wasser – sie zeigt nach Norden, zum Aufzug */
const FALL_DZ = 1;

/** Deckenlicht: Büro (kühl), Chefetage (warm), Treppenhaus, Kabine, Notausgang, Warnlicht */
export const TW_COOL: RGB = [0.74, 0.86, 1.0];
export const TW_WARM: RGB = [1.0, 0.8, 0.52];
export const TW_PALE: RGB = [0.82, 0.86, 0.8];
export const TW_EXIT: RGB = [0.3, 1.0, 0.55];
export const TW_ALERT: RGB = [1.0, 0.22, 0.14];
export const TW_AMBER: RGB = [1.0, 0.66, 0.24];
/** ... Leuchtstoffröhren hinter vergilbten Prismenscheiben, Tageslichtdecke über den Bäumen */
export const TW_TUBE: RGB = [1.0, 0.93, 0.74];
export const TW_DAY: RGB = [0.92, 1.0, 0.9];

export interface TwLamp {
  x: number;
  z: number;
  ceil: number;
  col: RGB;
  radius: number;
  broken: boolean;
}

/** Was unter einem Möbel liegt bzw. vor einer Wand: die Zeichen der Böden */
const OPEN = '.:ctmnphlsDaAbefiwz0123456789~' + Object.keys(TALL_CEIL).join('');
/** Böden der Verwaltung (Achtziger) – und die des Forums */
const RETRO = 'aAbefiwz';
const FORUM = '0123456789~';
/** ... hinter ihnen hängen Lamellen vor den Fenstern */
const BLINDS = RETRO + '45';
const WOODEN = 'ph';
/** Deckenhöhe über den Böden, die nicht unter der niedrigen Bürodecke liegen */
const CEIL_OF: Record<string, number> = { ':': TW_HIGH, m: TW_HIGH, h: TW_HIGH, s: TW_HIGH, D: TW_DOOR, b: TW_HIGH, i: TW_DROP, w: TW_DROP, z: TW_DROP, '1': TW_HIGH, '2': TW_HIGH, '6': TW_HALL, '7': TW_HALL, '~': TW_LOBBY, ...TALL_CEIL };
/** Verkleidung der Wände je nach Boden davor: unteres, mittleres, oberes Feld */
const FINISH: Record<string, [number, number, number]> = {
  a: [T.W8_WALL, T.W8_WALL_UP, T.W8_WALL_TOP],
  A: [T.W8_OAK, T.W8_OAK_UP, T.W8_OAK_UP],
  b: [T.W8_WALL, T.W8_WALL_UP, T.W8_WALL_TOP],
  e: [T.W8_TRAV, T.W8_TRAV_UP, T.W8_TRAV_UP],
  f: [T.W8_KITCHEN, T.W8_KITCHEN_UP, T.W8_WALL_TOP],
  i: [T.W8_HALL, T.W8_WALL_UP, T.W8_WALL_TOP],
  w: [T.W8_EDV, T.W8_EDV_UP, T.W8_EDV_UP],
  z: [T.W8_BRICK, T.W8_BRICK_UP, T.W8_BRICK_UP],
  U: [T.W8_JAMB, T.W8_JAMB, T.W8_JAMB],
  '0': [T.F4_WC, T.F4_WC_UP, T.F4_WC_UP],
  '1': [T.F4_STONE, T.F4_STONE_UP, T.F4_STONE_UP],
  '2': [T.F4_CAFE_WALL, T.F4_CAFE_UP, T.F4_CAFE_UP],
  '3': [T.F4_KWALL, T.F4_KWALL_UP, T.F4_KWALL_UP],
  '4': [T.F4_WALNUT, T.F4_WALNUT_UP, T.F4_WALNUT_UP],
  '5': [T.F4_FABRIC, T.F4_FABRIC_UP, T.F4_FABRIC_UP],
  '6': [T.F4_SLATS, T.F4_SLATS_UP, T.F4_SLATS_UP],
  '7': [T.F4_DRAPE, T.F4_DRAPE_UP, T.F4_DRAPE_UP],
  '8': [T.F4_COLD, T.F4_COLD_UP, T.F4_COLD_UP],
  '9': [T.F4_TECH, T.F4_TECH_UP, T.F4_TECH_UP],
  '~': [T.F4_STONE, T.F4_STONE_UP, T.F4_STONE_UP],
  Π: [T.F4_JAMB, T.F4_JAMB, T.F4_JAMB],
};
/** ... und hier und da eine andere Kachel im unteren Feld (Anteil der Wände) */
const FINISH_ALT: Record<number, [number, number]> = { [T.W8_WALL]: [T.W8_WALL2, 0.24], [T.F4_CAFE_WALL]: [T.F4_CAFE_WALL2, 0.4], [T.F4_FABRIC]: [T.F4_FABRIC2, 0.2] };
/** Leiste und Putz des Sturzes, vom Boden darunter aus gewählt */
const SOFFITS: Record<string, [number, number]> = {
  '0': [T.F4_TRIM, T.F4_SOFFIT],
  '1': [T.F4_TRIM, T.F4_STONE_UP],
  '2': [T.F4_TRIM, T.F4_SOFFIT],
  '3': [T.F4_TRIM, T.F4_SOFFIT],
  '4': [T.F4_TRIM, T.F4_WALNUT_UP],
  '6': [T.F4_TRIM, T.F4_SLATS_UP],
  '7': [T.F4_TRIM, T.F4_DRAPE_UP],
  '8': [T.F4_TRIM, T.F4_SOFFIT],
  '9': [T.F4_TRIM, T.F4_SOFFIT],
  '~': [T.F4_TRIM, T.F4_STONE_UP],
};

/** Türen, die nicht aus Stahl sind: Büro (Eiche), Glas im Eichenrahmen, Sicherheitstür mit Kartenleser */
export type DoorKind = 'holz' | 'glas' | 'sperr' | 'weiss' | 'dienst' | 'schwing' | 'alu' | 'pforte' | 'saal' | 'messing' | 'fluegel' | 'sonnentor' | 'gold' | 'nuss' | 'flur' | 'portal' | 'tresor' | 'zimmer' | 'suite' | 'juwelier' | 'badetor' | 'bad' | 'schleuse' | 'schott' | 'vorhang' | 'sperre' | 'wagen' | 'abteil' | 'halle' | 'schuppen' | 'eiche' | 'laden' | 'hinter' | 'markttor' | 'krake' | 'kaitor';
/** Türen des Forums: weiß lackiert (als `dienst` mit Statuslicht), Schwingtür der Küche, Glas in Aluminium (als `pforte` mit Statuslicht), gepolstert */
const LOOKS: Record<DoorKind, DoorLook> = {
  weiss: { sprite: 'tw4weiss', swing: true, lamp: false },
  dienst: { sprite: 'tw4weiss', swing: true, lamp: true },
  schwing: { sprite: 'tw4schwing', swing: true, lamp: true },
  alu: { sprite: 'tw4alu', swing: true, lamp: false },
  pforte: { sprite: 'tw4alu', swing: true, lamp: true },
  saal: { sprite: 'tw4saal', swing: true, lamp: true },
  holz: { sprite: 'twholz', swing: true, lamp: false },
  glas: { sprite: 'twglas', swing: true, lamp: false },
  sperr: { sprite: 'twsperr', swing: false, lamp: true },
  // (im Erdgeschoss: Glas in Messing – als `fluegel` mit Statuslicht –, und das Tor zu den Aufzügen)
  messing: { sprite: 'e0tuer', swing: true, lamp: false },
  fluegel: { sprite: 'e0tuer', swing: true, lamp: true },
  sonnentor: { sprite: 'e0tor', swing: false, lamp: false, whole: true },
  gold: { sprite: 'e0lift', swing: false, lamp: true },
  // (im Kontor: Nussbaum mit rundem Fenster – als `flur` mit Statuslicht –, das Portal der Direktion, die runde Tür des Tresors)
  nuss: { sprite: 'e1tuer', swing: true, lamp: false },
  flur: { sprite: 'e1tuer', swing: true, lamp: true },
  portal: { sprite: 'e1portal', swing: true, lamp: true },
  tresor: { sprite: 'e1tresor', swing: false, lamp: true, whole: true },
  // (im Grandhotel: Zimmertür, das Doppelblatt der Suite, Gitter des Juweliers, das Tor des Badehauses, Milchglas mit Wellen,
  // Stahl im Maschinengang, das runde Schott am Grund des Beckens, ein Vorhang aus Samt)
  zimmer: { sprite: 'e2tuer', swing: true, lamp: false },
  suite: { sprite: 'e2suite', swing: true, lamp: false },
  juwelier: { sprite: 'e2gitter', swing: false, lamp: true },
  badetor: { sprite: 'e2tor', swing: false, lamp: true, whole: true },
  bad: { sprite: 'e2bad', swing: true, lamp: true },
  schleuse: { sprite: 'e2stahl', swing: false, lamp: false },
  schott: { sprite: 'e2schott', swing: false, lamp: true, whole: true },
  vorhang: { sprite: 'e2vorhang', swing: false, lamp: false },
  // (im Hochbahnhof: Gitter der Sperre, Tür eines Wagens, Pendeltür zwischen den Wagen, Glas in grünem Stahl, das Tor der
  // Werkstatt, Eiche mit Milchglas in den Büros)
  sperre: { sprite: 'e3sperre', swing: false, lamp: true },
  wagen: { sprite: 'e3wagen', swing: false, lamp: true },
  abteil: { sprite: 'e3abteil', swing: true, lamp: false },
  halle: { sprite: 'e3tuer', swing: true, lamp: false },
  schuppen: { sprite: 'e3schuppen', swing: false, lamp: false },
  eiche: { sprite: 'e3buero', swing: true, lamp: false },
  // (im Neonviertel: Schiebetür eines Ladens, Stahltür in den Hof, der Bauzaun vor dem Markt, das Tor des Clubs, das Gatter am Kai)
  laden: { sprite: 'n_laden', swing: false, lamp: false },
  hinter: { sprite: 'n_stahl', swing: true, lamp: true },
  markttor: { sprite: 'n_zaun', swing: false, lamp: true, whole: true },
  krake: { sprite: 'n_krake', swing: false, lamp: false, whole: true },
  kaitor: { sprite: 'n_gatter', swing: false, lamp: true, whole: true },
};
const STEEL_LOOK: DoorLook = { sprite: 'twdoor', swing: false, lamp: true };
/** Laibung und Schwelle der Türen, die nicht aus Eiche sind */
const METAL: DoorKind[] = ['weiss', 'dienst', 'schwing', 'alu', 'pforte'];

export class FloorPlan {
  readonly w: number;
  readonly d: number;
  /** was in der Zelle steht (Wand, Boden, Möbel) – und der Boden darunter */
  private readonly top: string[][] = [];
  private readonly base: string[][] = [];
  readonly lamps: TwLamp[] = [];
  /** Zellen, in deren Decke eine Leuchte sitzt */
  readonly lampCells = new Set<number>();
  /** Wandzelle -> Textur ihres unteren Felds (Schild, Bildschirm, Bild) */
  readonly marks = new Map<string, number>();
  /** Türzelle -> Textur ihres Sturzes (Aufzugsanzeige, Notausgang) – und wie die Tür aussieht, wenn nicht aus Stahl */
  readonly lintels = new Map<number, number>();
  private readonly looks = new Map<number, DoorKind>();
  /** Zelle -> eigene Deckenhöhe, eigene Deckentextur (siehe roof) */
  private readonly roofs = new Map<number, number>();
  protected readonly roofTex = new Map<number, number>();
  /** Zelle -> so hoch liegt ihr Boden, in Vierteln (siehe raise) */
  protected readonly steps = new Map<number, number>();
  /** Zeichen für Zellen, deren Decke anders hängt als die ihres Bodens – oder deren Boden höher liegt */
  private readonly variants = new Map<string, { ch: string; ceil: number; base: number; key: string }>();
  /** offene Toilettenkabinen: ihre Rückwand ist die der Reihe */
  private readonly stalls = new Set<number>();
  /** Requisiten, die der Plan nebenbei setzt (Pflanzen auf den Kübeln, Bildschirme auf den Tischen) */
  readonly props: PropDef[] = [];

  /** so hoch stehen die Wände: bis unter die höchste Decke der Etage */
  readonly tall: number;

  /** Ringsum Fenster zur Stadt, alle vier Zellen ein Pfeiler; innen zunächst alles Wand. */
  constructor(w: number, d: number, tall = TW_HIGH) {
    this.w = w;
    this.d = d;
    this.tall = tall;
    for (let z = 0; z < d; z++) {
      this.top.push(new Array<string>(w).fill('#'));
      this.base.push(new Array<string>(w).fill('#'));
    }
    for (let x = 0; x < w; x++) for (const z of [0, d - 1]) this.top[z][x] = this.base[z][x] = x % 4 === 0 ? '#' : 'W';
    for (let z = 0; z < d; z++) for (const x of [0, w - 1]) this.top[z][x] = this.base[z][x] = z % 4 === 0 ? '#' : 'W';
  }

  at(x: number, z: number): string {
    return this.top[z]?.[x] ?? '#';
  }

  /** Der Boden, der hier liegt – auch unter einem Möbel; bei Wänden die Wand selbst */
  floor(x: number, z: number): string {
    return this.base[z]?.[x] ?? '#';
  }

  /** Raum oder Wand: das Rechteck (x0..x1, z0..z1) samt Rand */
  box(x0: number, z0: number, x1: number, z1: number, ch: string): void {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.top[z][x] = this.base[z][x] = ch;
  }

  /** Hängt die Decke über dem Rechteck auf diese Höhe (und gibt ihr, wenn genannt, eine eigene Textur) */
  roof(x0: number, z0: number, x1: number, z1: number, y: number, tex?: number): void {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        this.roofs.set(z * this.w + x, y);
        if (tex !== undefined) this.roofTex.set(z * this.w + x, tex);
      }
    }
  }

  /** Hebt den Boden des Rechtecks auf so viele Viertel (die Decke bleibt, wo sie hängt) */
  raise(x0: number, z0: number, x1: number, z1: number, q: number): void {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.steps.set(z * this.w + x, q);
  }

  /** Höhenkarte der Etage – undefined, wenn sie eben ist */
  get heights(): string[] | undefined {
    if (!this.steps.size) return undefined;
    return this.top.map((row, z) => row.map((_, x) => String(this.steps.get(z * this.w + x) ?? 0)).join(''));
  }

  /** So hoch hängt hier die Decke */
  ceilAt(x: number, z: number): number {
    return this.roofs.get(z * this.w + x) ?? CEIL_OF[this.floor(x, z)] ?? TW_LOW;
  }

  /** Möbel nach Zeichnung ab (x0, z0): eine Zeile je Reihe; '.' und ' ' bleiben frei, Q setzt eine Stütze */
  stamp(x0: number, z0: number, rows: string[]): void {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i],
          x = x0 + i,
          z = z0 + j;
        if (ch === '.' || ch === ' ') continue;
        if (ch === 'Q') this.box(x, z, x, z, 'Q');
        else this.put(x, z, x, z, ch);
      }
    });
  }

  /** Möbel: stehen auf dem Boden, der schon da ist */
  put(x0: number, z0: number, x1: number, z1: number, ch: string): void {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (!OPEN.includes(this.base[z][x])) throw new Error(`Turm: Möbel ${ch} bei ${x},${z} steht in der Wand`);
        this.top[z][x] = ch;
      }
    }
  }

  /** Pflanzkübel – mit der Pflanze darauf */
  plant(x: number, z: number): void {
    this.put(x, z, x, z, 'g');
    this.props.push({ sprite: 'twplant', x: x + 0.5, y: 0.5, z: z + 0.5, w: 0.75 });
  }

  /** Schreibtisch (x0..x1, z0..z1) – auf jedem zweiten Feld ein Bildschirm oder eine Lampe */
  desk(x0: number, z0: number, x1: number, z1: number): void {
    this.put(x0, z0, x1, z1, 'd');
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const r = h2(x * 5 + 3, z * 7 + 1);
        if (r < 0.42) this.props.push({ sprite: 'twmonitor', x: x + 0.5, y: 0.5, z: z + 0.5, w: 0.5, frames: 2, rate: 0.7 + r, phase: r * 9, glow: 0.9 });
        else if (r < 0.56) this.props.push({ sprite: 'twlampe', x: x + 0.5, y: 0.5, z: z + 0.5, w: 0.375, glow: 0.7 });
      }
    }
  }

  /** Beet mit Bodendeckern: darin stehen Bäume (Sprite, Ort, Breite) */
  bed(x0: number, z0: number, x1: number, z1: number, trees: [string, number, number, number][]): void {
    this.put(x0, z0, x1, z1, 'u');
    for (const [sprite, x, z, w] of trees) this.props.push({ sprite, x, y: 0.46, z, w });
  }

  /** Reihe von Toilettenkabinen ab (x, z) nach Süden: α = zu, O = offen (mit Becken) */
  stallRow(x: number, z: number, row: string): void {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === 'α') this.put(x, z + i, x, z + i, 'α');
      else if (row[i] === 'O') this.stalls.add((z + i) * this.w + x);
    }
  }

  /** Durchreiche: Brüstung, darüber offen */
  hatch(x0: number, z0: number, x1: number, z1: number): void {
    this.box(x0, z0, x1, z1, 'Π');
    this.roof(x0, z0, x1, z1, TW_DROP);
  }

  /** Innenfenster in einer Wand: eine Brüstung, darüber Glas bis zum Sturz – man sieht hindurch, und Kugeln gehen durch */
  pane(x0: number, z0: number, x1: number, z1: number, sprite = 'twscheibe'): void {
    this.box(x0, z0, x1, z1, 'U');
    this.roof(x0, z0, x1, z1, TW_DROP);
    const along = x1 > x0 || (OPEN.includes(this.base[z0 - 1]?.[x0] ?? '#') && x1 === x0 && z1 === z0);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.props.push({ sprite, x: x + 0.5, y: 0.5, z: z + 0.5, w: 1, h: 0.75, face: along ? [1, 0] : [0, 1] });
  }

  /** Leuchte in der Decke über der Zelle (x, z) */
  lamp(x: number, z: number, col: RGB, radius: number, broken = false): void {
    this.lampCells.add(z * this.w + x);
    this.lamps.push({ x: x + 0.5, z: z + 0.5, ceil: this.ceilAt(x, z), col, radius, broken });
  }

  /** Leuchten im Raster über einem Rechteck: alle `step` Zellen, ab (x0, z0) */
  grid(x0: number, z0: number, x1: number, z1: number, step: number, col: RGB, radius: number, broken: (x: number, z: number) => boolean = () => false): void {
    for (let z = z0; z <= z1; z += step) {
      for (let x = x0; x <= x1; x += step) if (OPEN.includes(this.base[z][x])) this.lamp(x, z, col, radius, broken(x, z));
    }
  }

  /** Andere Kachel im unteren Feld einer Wand – von allen Seiten, oder nur aus dieser Himmelsrichtung gesehen */
  mark(x: number, z: number, tex: number, from: 'n' | 's' | 'w' | 'e' | '' = ''): void {
    this.marks.set(z * this.w + x + from, tex);
  }

  /** Schiebetür über die Zellen (x0..x1, z0..z1); `sign` steht außen über ihr */
  door(x0: number, z0: number, x1: number, z1: number, sign: number = T.TW_LINTEL): void {
    this.box(x0, z0, x1, z1, 'D');
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.lintels.set(z * this.w + x, sign);
  }

  /** Tür der Verwaltung: aus Holz oder Glas (sie schwingt auf) oder eine Sicherheitstür */
  leaf(x0: number, z0: number, x1: number, z1: number, kind: DoorKind, top = WOOD_DOOR): void {
    this.box(x0, z0, x1, z1, 'D');
    if (LOOKS[kind].swing || top !== WOOD_DOOR) this.roof(x0, z0, x1, z1, top);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.looks.set(z * this.w + x, kind);
  }

  /** Das Aussehen der Tür, deren Mitte bei (x, z) liegt */
  doorLook(x: number, z: number): DoorLook {
    const kind = this.looks.get(Math.floor(z) * this.w + Math.floor(x));
    return kind ? LOOKS[kind] : STEEL_LOOK;
  }

  /** Das Statuslicht über einer Tür: grün am Aufzug, bernstein am Treppenhaus, sonst kühles Weiß */
  doorCol(x: number, z: number): RGB {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    let col = TW_COOL;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const f = this.floor(cx + dx, cz + dz);
      if (f === 'l') return TW_EXIT;
      if (f === 's') col = TW_AMBER;
    }
    return col;
  }

  get map(): string[] {
    return this.top.map((row, z) => row.map((ch, x) => this.key(ch, x, z)).join(''));
  }

  /** Kartenzeichen einer Zelle: das ihres Bodens – oder ein eigenes, wenn die Decke darüber anders hängt */
  private key(ch: string, x: number, z: number): string {
    if (!OPEN.includes(ch)) return ch;
    const ceil = this.ceilAt(x, z),
      base = (this.steps.get(z * this.w + x) ?? 0) * 0.25;
    if (ceil === (CEIL_OF[ch] ?? TW_LOW) && base === 0) return ch;
    const id = ch + ceil + '/' + base;
    let v = this.variants.get(id);
    if (!v) this.variants.set(id, (v = { ch, ceil, base, key: String.fromCharCode(0xe000 + this.variants.size) }));
    return v.key;
  }

  /** Mitten in einer freien Zelle? (für Posten und Eingänge: ein Tippfehler soll auffallen) */
  free(x: number, z: number): boolean {
    return OPEN.includes(this.at(Math.floor(x), Math.floor(z)));
  }

  /** Zellen, die ein Baukasten für eine einzelne Etage mitbringt (siehe halle.ts) – und wie bei ihnen Decke und Sturz sitzen */
  protected extra(_out: Record<string, CellType>): void {}
  protected refit(_ch: string, _ceil: number, _base: number): Partial<CellType> | null {
    return null;
  }

  // ---- Zellen

  /** Die Zellen des Turms, an diesen Plan gebunden (Wände und Decken sehen nach, was neben ihnen liegt). */
  cells(): Record<string, CellType> {
    const W = this.w;
    const floorAt = (x: number, z: number): string => this.floor(x, z);
    /** eine Bürotür aus Holz oder Glas? */
    const wooden = (x: number, z: number): boolean => {
      const kind = this.looks.get(z * W + x);
      return kind !== undefined && LOOKS[kind].swing;
    };
    /** ... oder eine mit Rahmen aus Aluminium? */
    const metal = (x: number, z: number): boolean => {
      const kind = this.looks.get(z * W + x);
      return kind !== undefined && METAL.includes(kind);
    };
    /** Verkleidung (Verwaltung) der Wand, die man von der Zelle (x, z) aus sieht – null: die Wand sieht aus wie immer */
    const finish = (x: number, z: number): [number, number, number] | null => {
      const f = floorAt(x, z);
      return FINISH[f] ?? (f === 'D' && this.looks.has(z * W + x) ? (metal(x, z) ? FINISH.Π : wooden(x, z) ? FINISH.U : [T.TW_CORE, T.TW_CORE_UP, T.TW_CORE_UP]) : null);
    };
    const ceilTex = (x: number, z: number): number => {
      const f = floorAt(x, z);
      const lamp = this.lampCells.has(z * W + x);
      if (f === 'l') return T.TW_CABIN_CEIL;
      if (f === 's') return T.TW_CONCRETE_CEIL;
      if (f === 'D') return metal(x, z) ? T.F4_JAMB : wooden(x, z) ? T.W8_JAMB : T.TW_LINTEL;
      if (f === 'U') return T.W8_JAMB;
      if (f === 'Π') return T.F4_JAMB;
      const own = this.roofTex.get(z * W + x);
      if (own !== undefined) return own;
      if (f === 'e') return lamp ? T.W8_SLAT_SPOT : T.W8_SLAT;
      if (f === '4') return lamp ? T.TW_CEIL_SPOT : T.TW_CEIL_WOOD;
      if (f === '1' || f === '~') return lamp ? T.F4_COFFER_LAMP : T.F4_COFFER;
      if (f === '6' || f === '7') return lamp ? T.F4_HALL_SPOT : T.F4_HALL_CEIL;
      if (FORUM.includes(f)) return lamp ? T.F4_CEIL_LAMP : h2(x + 31, z + 7) < 0.07 ? T.F4_CEIL_VENT : T.F4_CEIL;
      if (f === 'A') return lamp ? T.TW_CEIL_SPOT : T.TW_CEIL_WOOD;
      if (RETRO.includes(f)) return lamp ? T.W8_CEIL_LAMP : h2(x + 13, z + 41) < 0.05 ? T.W8_CEIL_STAIN : h2(x + 31, z + 7) < 0.05 ? T.W8_CEIL_VENT : T.W8_CEIL;
      if (WOODEN.includes(f)) return lamp ? T.TW_CEIL_SPOT : T.TW_CEIL_WOOD;
      return lamp ? T.TW_CEIL_LAMP : h2(x + 31, z + 7) < 0.05 ? T.TW_CEIL_VENT : T.TW_CEIL;
    };
    /** unteres und oberes Feld einer Wand: innen in Kabine und Treppenhaus sieht sie anders aus als außen */
    // (mit `own` behält eine Wand ihr Gesicht, gleich welcher Boden davor liegt)
    const wall = (low: Tex, up: Tex, own = false): CellType => ({
      solid: true,
      height: this.tall,
      ceil: 0,
      segs: [
        {
          y0: 0,
          y1: 1,
          tex: (x, z, dx, dz) => {
            const f = floorAt(x - dx, z - dz);
            if (f === 'l') return T.TW_CABIN;
            if (f === 's') return T.TW_CONCRETE;
            const mark = f === 'D' ? undefined : (this.marks.get(z * W + x + (dz > 0 ? 'n' : dz < 0 ? 's' : dx > 0 ? 'w' : 'e')) ?? this.marks.get(z * W + x + ''));
            if (mark !== undefined) return mark;
            const F = own ? null : finish(x - dx, z - dz);
            if (F) {
              const alt = FINISH_ALT[F[0]];
              return alt && h2(x * 3 + 1, z * 5 + 2) < alt[1] ? alt[0] : F[0];
            }
            return typeof low === 'number' ? low : low(x, z, dx, dz);
          },
        },
        {
          y0: 1,
          y1: TW_HIGH,
          tex: (x, z, dx, dz) => {
            const f = floorAt(x - dx, z - dz);
            if (f === 'l') return T.TW_CABIN_UP;
            if (f === 's') return T.TW_CONCRETE_UP;
            const F = own ? null : finish(x - dx, z - dz);
            if (F) return F[1];
            return typeof up === 'number' ? up : up(x, z, dx, dz);
          },
        },
        // (nur unter hohen Decken: das dritte Feld)
        ...(this.tall > TW_HIGH
          ? [
              {
                y0: TW_HIGH,
                y1: this.tall,
                tex: (x: number, z: number, dx: number, dz: number): number => {
                  const F = own ? null : finish(x - dx, z - dz);
                  return F ? F[2] : typeof up === 'number' ? up : up(x, z, dx, dz);
                },
              },
            ]
          : []),
      ],
    });
    /** Fenster zur Stadt: in der Verwaltung mit Lamellen, in hohen Räumen Glas bis unter die Decke */
    const window = (x: number, z: number): number => [T.TW_WIN_A, T.TW_WIN_B, T.TW_WIN_C][Math.floor(h2(x * 7 + 3, z * 3 + 5) * 3)];
    const outer = wall(
      (x, z, dx, dz) => (BLINDS.includes(floorAt(x - dx, z - dz)) ? [T.W8_WIN_A, T.W8_WIN_B, window(x, z)][Math.floor(h2(x * 5 + 1, z * 9 + 4) * 3)] : window(x, z)),
      (x, z, dx, dz) => (!(BLINDS + '12').includes(floorAt(x - dx, z - dz)) ? T.TW_WIN_UP : this.ceilAt(x - dx, z - dz) > TW_LOW ? T.W8_WIN_TALL : T.W8_WIN_UP),
      true,
    );
    /** Sturz in der Verwaltung: eine Leiste an der Kante, darüber glatter Putz bis unter die höchste Decke */
    const soffit = (y: number, ch = ''): Seg[] => [
      { y0: y, y1: y + 0.09375, tex: SOFFITS[ch]?.[0] ?? T.W8_TRIM },
      { y0: y + 0.09375, y1: this.tall, tex: SOFFITS[ch]?.[1] ?? T.W8_SOFFIT },
    ];
    /** ... und über Türen und Innenfenstern: die Verkleidung der Wand daneben */
    const over = (y: number): Seg[] => [
      { y0: y, y1: TW_HIGH, tex: (x, z, dx, dz) => (finish(x - dx, z - dz) ?? FINISH.a)[1] },
      { y0: TW_HIGH, y1: this.tall, tex: (x, z, dx, dz) => (finish(x - dx, z - dz) ?? FINISH.a)[2] },
    ];
    const open = (ceil: number, floorTex: Tex, shade = 0): CellType => ({ solid: false, height: 0, ceil, floorTex, ceilTex, shade });
    const retro = (ch: string, floorTex: Tex): CellType => ({ ...open(CEIL_OF[ch] ?? TW_LOW, floorTex), lintel: soffit(CEIL_OF[ch] ?? TW_LOW, ch) });
    /** Möbel unter der Decke: die Seiten, die Oberseite – und darüber die Decke des Raums */
    const block = (height: number, side: Tex, topTex: Tex): CellType => ({
      solid: true,
      height,
      ceil: 0,
      segs: [{ y0: 0, y1: height, tex: side }],
      topTex,
      roofTex: ceilTex,
      // (so hoch wie der Raum, in dem sie stehen – auch mitten in der langen Tafel, wo kein Nachbar frei ist)
      roofY: (x, z) => this.ceilAt(x, z),
      lintel: this.tall > TW_HIGH ? [{ y0: 0, y1: this.tall, tex: T.W8_SOFFIT }] : undefined,
      shade: 0,
    });
    const carpet = (x: number, z: number): number => (h2(x + 2, z + 19) < 0.24 ? T.TW_CARPET2 : T.TW_CARPET);
    const lintel: Seg[] = [
      {
        y0: TW_DOOR,
        y1: TW_DOOR + 1,
        tex: (x, z, dx, dz) => {
          const f = floorAt(x - dx, z - dz);
          return f === 'l' ? T.TW_CABIN_UP : f === 's' ? T.TW_CONCRETE_UP : (this.lintels.get(z * W + x) ?? T.TW_LINTEL);
        },
      },
    ];
    const out: Record<string, CellType> = {
      '#': wall((x, z) => (h2(x * 3 + 1, z * 5 + 2) < 0.3 ? T.TW_WALL2 : T.TW_WALL), T.TW_WALL_UP),
      W: outer,
      G: wall(T.TW_GLASS, T.TW_GLASS_UP),
      K: wall(T.TW_CORE, T.TW_CORE_UP),
      O: wall(T.TW_WOOD, T.TW_WOOD_UP),
      S: wall(T.TW_SHELF, T.TW_SHELF_UP),
      M: wall(T.TW_MARBLE, T.TW_MARBLE_UP),
      P: wall(T.TW_PILLAR, T.TW_PILLAR_UP),
      '.': open(TW_LOW, carpet),
      ':': open(TW_HIGH, carpet),
      c: open(TW_LOW, T.TW_CARPET_LANE),
      t: open(TW_LOW, T.TW_TILE_FLOOR),
      m: open(TW_HIGH, T.TW_MARBLE_FLOOR),
      n: open(TW_LOW, T.TW_MARBLE_FLOOR),
      p: open(TW_LOW, T.TW_PARQUET),
      h: open(TW_HIGH, T.TW_PARQUET),
      l: open(TW_LOW, T.TW_CABIN_FLOOR),
      s: open(TW_HIGH, T.TW_STAIR_FLOOR),
      D: { solid: false, height: 0, ceil: TW_DOOR, door: true, floorTex: (x, z) => (metal(x, z) ? T.F4_TRIM : wooden(x, z) ? T.W8_TRIM : T.TW_CABIN_FLOOR), ceilTex, lintel },
      d: block(0.5, T.TW_DESK, (x, z) => (h2(x * 11 + 5, z * 13 + 3) < 0.5 ? T.TW_DESK_TOP : T.TW_DESK_TOP2)),
      q: block(1, T.TW_PARTITION, T.TW_PARTITION_TOP),
      k: block(1, T.TW_CABINET, T.TW_CABINET_TOP),
      g: block(0.5, T.TW_PLANTER, T.TW_PLANTER_TOP),
      T: block(0.5, T.TW_TABLE, T.TW_TABLE_TOP),
      o: block(0.5, T.TW_SOFA, T.TW_SOFA_TOP),
      x: block(1, T.TW_COPIER, T.TW_COPIER_TOP),
      r: block(0.5, T.TW_COUNTER, T.TW_COUNTER_TOP),
      v: block(1, T.TW_VENDING, T.TW_CABINET_TOP),
      B: block(0.5, T.TW_CRATE, T.TW_CRATE_TOP),
      // ---- die Verwaltung
      L: wall(T.W8_GLASS, T.W8_GLASS, true),
      Q: wall(T.W8_PILLAR, T.W8_PILLAR_UP, true),
      a: retro('a', (x, z) => (h2(x + 5, z + 3) < 0.3 ? T.W8_MAUVE2 : T.W8_MAUVE)),
      A: retro('A', T.W8_PLUSH),
      b: retro('b', T.W8_TWEED),
      e: retro('e', (x, z) => ((x + z) % 4 === 0 && x % 2 === 0 ? T.W8_TERRAZZO2 : T.W8_TERRAZZO)),
      f: retro('f', T.W8_CHECK),
      i: retro('i', T.W8_RUNNER),
      w: retro('w', (x, z) => (h2(x + 9, z + 2) < 0.22 ? T.W8_RAISED2 : T.W8_RAISED)),
      z: retro('z', T.W8_LINO),
      U: { ...block(0.5, (x, z, dx, dz) => (finish(x - dx, z - dz) ?? FINISH.a)[0], T.W8_SILL), lintel: over(TW_DROP) },
      j: block(1, (x, z) => (h2(x * 5 + 2, z * 3 + 8) < 0.4 ? T.W8_PART2 : T.W8_PART), T.W8_PART_TOP),
      Y: block(0.5, T.W8_DESK, (x, z) => (h2(x * 11 + 5, z * 13 + 3) < 0.5 ? T.W8_DESK_TOP : T.W8_DESK_TOP2)),
      y: block(1, T.W8_FILE, T.W8_FILE_TOP),
      X: block(1, T.W8_STORE, T.W8_STORE_TOP),
      E: block(1, (x, z) => (h2(x * 3 + 7, z * 5 + 1) < 0.5 ? T.W8_TAPE : T.W8_TAPE2), T.W8_TAPE_TOP),
      N: block(1, T.W8_FRAME, T.W8_TAPE_TOP),
      u: block(0.5, T.W8_BED, T.W8_BED_TOP),
      R: block(0.5, T.W8_COUNTER, T.W8_COUNTER_TOP),
      F: block(0.5, T.W8_SEAT, T.W8_SEAT_TOP),
      J: block(0.5, T.W8_SINK, T.W8_SINK_TOP),
      // ---- das Forum
      '0': retro('0', (x, z) => (x % 4 === 2 && z % 5 === 1 ? T.F4_DRAIN : T.F4_WC_FLOOR)),
      '1': retro('1', (x, z) => ((x + z) % 2 === 0 ? T.F4_LOBBY : T.F4_LOBBY2)),
      '2': retro('2', (x, z) => ((x + z) % 2 === 0 ? T.F4_CAFE : T.F4_CAFE2)),
      '3': retro('3', T.F4_QUARRY),
      '4': retro('4', T.F4_SHAG),
      '5': retro('5', T.F4_MEET),
      '6': { ...retro('6', T.F4_AISLE), riserTex: T.F4_STEP },
      '7': { ...retro('7', T.F4_STAGE), riserTex: T.F4_STEP },
      '8': retro('8', T.F4_COLD_FLOOR),
      '9': retro('9', T.TW_STAIR_FLOOR),
      '~': { ...retro('~', T.WATER), water: true },
      Π: { ...block(0.5, (x, z, dx, dz) => (finish(x - dx, z - dz) ?? FINISH['3'])[0], T.F4_PREP_TOP), lintel: over(TW_DROP) },
      // (Kabinen: die Türen zeigen nach Osten und Westen, zur Seite hin steht die Trennwand; in einer offenen sieht man die Rückwand)
      α: block(
        1,
        (x, z, dx, dz) => (dz !== 0 ? T.F4_STALL_SIDE : this.stalls.has((z - dz) * W + x - dx) ? T.F4_STALL_BACK : h2(x * 7 + 1, z * 3 + 2) < 0.4 ? T.F4_STALL_BUSY : T.F4_STALL),
        T.F4_STALL_TOP,
      ),
      β: block(0.5, T.F4_BASIN, T.F4_BASIN_TOP),
      ξ: block(1, T.F4_LOCKER, T.F4_LOCKER_TOP),
      Ω: block(0.5, T.F4_DESK, T.F4_DESK_TOP),
      υ: block(0.5, T.F4_BENCH, T.F4_BENCH_TOP),
      σ: { ...block(3, (_x, _z, _dx, dz) => (dz === FALL_DZ ? T.WATERFALL : T.F4_SLATE), T.F4_SLATE_UP), footTex: T.F4_POOL },
      τ: block(0.5, T.F4_VITRINE, T.F4_VITRINE_TOP),
      γ: block(0.5, T.F4_LINE, (x) => (x % 3 === 0 ? T.F4_LINE_TOP2 : T.F4_LINE_TOP)),
      ζ: block(0.5, T.F4_CTABLE, T.F4_CTABLE_TOP),
      δ: block(0.5, T.F4_STOVE, T.F4_STOVE_TOP),
      ε: block(1, T.F4_FRIDGE, T.F4_LOCKER_TOP),
      π: block(0.5, T.F4_PREP, T.F4_PREP_TOP),
      ρ: block(1, T.F4_GEN, T.F4_GEN_TOP),
      ω: block(0.5, T.F4_BAR, T.F4_BAR_TOP),
      // (zwei Zellen nebeneinander, von Westen nach Osten)
      η: block(0.5, T.F4_BILLARD, (x, z) => (this.at(x - 1, z) === 'η' ? T.F4_BILLARD_R : T.F4_BILLARD_L)),
      θ: block(1, (x, z, dx) => (dx !== 0 ? T.F4_ARCADE_SIDE : (x + z) % 2 === 0 ? T.F4_ARCADE : T.F4_ARCADE2), T.F4_CASE_TOP),
      ι: block(1, (x, z) => ((x + z) % 2 === 0 ? T.F4_AQUA : T.F4_AQUA2), T.F4_AQUA_TOP),
      κ: block(0.5, T.F4_SOFA, T.F4_SOFA_TOP),
      λ: block(0.5, T.F4_CONF, T.F4_CONF_TOP),
      // (von der Bühne aus sieht man die Sitzflächen, von hinten die Lehnen)
      μ: block(0.5, (_x, _z, _dx, dz) => (dz > 0 ? T.F4_SEAT : T.F4_SEAT_BACK), T.F4_SEAT_TOP),
      ν: block(0.5, T.F4_CASE, T.F4_MIX_TOP),
      φ: block(0.5, T.F4_CASE, T.F4_CASE_TOP),
      ψ: block(1, T.F4_SPEAKER, T.F4_CASE_TOP),
    };
    this.extra(out);
    // Zellen, deren Decke anders hängt als die ihres Bodens
    void this.map;
    for (const { ch, ceil, base, key } of this.variants.values()) {
      // (die Arena zählt Decke und Sturz ab dem Boden der Zelle)
      const own = this.refit(ch, ceil, base);
      if (own) {
        out[key] = { ...out[ch], ...own };
        continue;
      }
      const y = ceil - base;
      out[key] = { ...out[ch], ceil: y, lintel: ch === 'D' ? over(ceil) : (RETRO + FORUM).includes(ch) ? soffit(y, ch) : out[ch].lintel };
    }
    return out;
  }

  // ---- Licht

  /** Die Deckenleuchten des Plans als Lichter der Arena. */
  lights(): LightDef[] {
    return this.lamps.map((l) => ({ x: l.x, y: l.ceil - 0.3, z: l.z, radius: l.radius, col: l.col, sprite: '', sx: l.x, sy: 0, sz: l.z, phase: l.x * 1.3 + l.z * 0.7, mode: l.broken ? ('broken' as const) : ('steady' as const) }));
  }
}

/** Ein Licht ohne Bild: Schein eines Schilds, eines Automaten, eines Fensters */
export function shine(L: LightDef[], x: number, y: number, z: number, radius: number, col: RGB, k = 1, mode: 'steady' | 'blink' = 'steady'): void {
  L.push({ x, y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x * 0.7 + z, mode });
}

/**
 * Requisit an einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante, `from` die
 * Himmelsrichtung, aus der man draufschaut.
 */
export function onWall(P: PropDef[], sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void {
  // ein Haar vor der Wand, damit nichts flimmert
  const e = 0.03;
  if (from === 's') P.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
  else if (from === 'n') P.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
  else if (from === 'w') P.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
  else P.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
}
