// Das Baubüro des Turms: eine Etage entsteht nicht aus einer gezeichneten Karte, sondern aus Räumen, die man aus dem vollen Block
// schneidet. Jeder Raum gehört zu einem Stil (stile.ts): der sagt, wie hoch er ist, was auf dem Boden liegt und wie seine Wände aussehen –
// dieselbe Mauer zeigt also nach jeder Seite, was zu dem Raum gehört, von dem aus man sie sieht.
//
//   raum, flure      schneiden Platz heraus (flure: ein Irrgarten aus Zimmern)
//   stell, block     Möbel, die im Weg stehen; stell lässt sie weg, wo sie einen Weg versperrten
//   fenster, kante   die Außenwand: Glas (oder gar nichts), dahinter die Stadt
//   glaswand, glasraum, panzerglas   Scheiben im Haus (glas.ts)
//   tuer, tor        Glastür (fährt auf) und Rolltor (das bewegen die Stationen)
//   aufzug           Kabine mit Tür
//   leuchte, raster  Felder in der Decke: Bild und Licht zusammen; was ruhig brennt, wird beim Laden ausgerechnet
//   band, schacht, geschuetz, gewicht, anzeige   was sich auf der Etage bewegt (band.ts, schacht.ts, geschuetz.ts, gewicht.ts, schirm.ts)
//   auftrag, lagerraum, geisel, kamera, pult   Aufgaben und Abzweige (auftrag.ts, lager.ts, geisel.ts, kamera.ts, pult.ts)
//   jaeger           einer, der den Spieler durch die ganze Etage verfolgt (jaeger.ts)
//   grossbecken      darin wartet der Fürst der Etage (auftritt.ts)
//   gitter, klappe, propeller, lueftung   der Weg durch die Lüftung (lueftung.ts, propeller.ts)
//   hinterhalt, falscherAufzug, sprinkler   was plötzlich kommt, und was alles nass macht (hinterhalt.ts, sprinkler.ts)
//   deko, bild, flach, haengt   Requisiten
//
// Gewürfelt wird nur mit eigener Saat: eine Etage sieht immer gleich aus.
import { T } from '../../art/tiles/ids';
import { mulberry32 } from '../../core/util';
import type { RGB, Theme } from '../../gfx/renderer';
import type { ArenaDef, FixedLight, LightDef, MirrorDef, PropDef, StationDef, StringDef } from '../arena-def';
import type { CellType, Seg, Tex } from '../arena';
import type { Anzeige, Auftrag, Foerderband, Fund, Geisel, Gewicht, Haengt, Hinterhalt, Grossbecken, Jagd, Klappe, Luftweg, Propellerort, Lager, Lauer, Lichtart, Schranke, Selbstschuss, Sprengstoff, Sprinkleranlage, Sprinklerkopf, Tafel, Trupp, TurmDef, Ueberwacht, Ventil } from './plan';

/** So sieht ein Raum aus */
export interface Stil {
  h: number;
  boden: Tex;
  decke: Tex;
  /** Kachel der Wand im k-ten Schritt über dem Boden; (x,z) ist die Mauerzelle, (dx,dz) die Blickrichtung */
  wand: (k: number, x: number, z: number, dx: number, dz: number) => number;
  dark?: boolean;
  mist?: number;
  mistTint?: number;
  /** unter freiem Himmel */
  offen?: boolean;
  /** ein Becken: knietief Wasser */
  wasser?: boolean;
}

/** Ein Möbel, das im Weg steht */
export interface Moebel {
  h: number;
  seite: Tex;
  oben?: Tex;
  /** hohe Schränke: je Schritt eine andere Kachel */
  hoch?: (k: number, x: number, z: number) => number;
}

/** Eine Leuchte in der Decke */
export interface Leuchtart {
  tile: number;
  col: RGB;
  r: number;
}

export type Seite = 'N' | 'S' | 'W' | 'O';
/** Richtung, in der ein Bild an der Wand verläuft, wenn man es von dort aus ansieht, wohin die Wand zeigt (Seite = an welcher Wand des Raums es hängt) */
const LAUF: Record<Seite, [number, number]> = { N: [1, 0], S: [-1, 0], W: [0, -1], O: [0, 1] };
const YAW: Record<Seite, number> = { N: -Math.PI / 2, S: Math.PI / 2, W: Math.PI, O: 0 };

const MAUER = 0,
  FREI = 1,
  BLOCK = 2,
  TUER = 3,
  TOR = 4,
  SCHEIBE = 5,
  FENSTER = 6,
  LEER = 7,
  PANZER = 8,
  KANTE = 9,
  SCHACHT = 10;
/** So weit unter dem Boden geht die Fassade weiter, wenn man am Fenster hinabschaut */
const TIEF = -14;
/** Höhe der Durchgänge */
const TUER_H = 2.25,
  TOR_H = 2.5;
/** So viel heller als notiert brennt alles, was fest eingebaut ist: Büros sind hell */
const HELL = 1.75;

export interface Kabine {
  tor: [number, number];
  start: { x: number; z: number; yaw: number };
  altar: { x: number; z: number };
}

/** Was eine Etage selbst angibt; alles übrige sammelt sich, während sie gebaut wird */
type Angaben = Pick<TurmDef, 'label' | 'vor' | 'plaene' | 'fuersten' | 'vorzeichen' | 'rundtuer' | 'wachdienst' | 'gas' | 'raum' | 'fahrt' | 'steckt' | 'gepaeck' | 'dach'>;

/** Ein Zimmer des Irrgartens, samt Würfel für seine Einrichtung */
export interface Zimmer {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  i: number;
  rng: () => number;
}

export class Bau {
  private readonly art: Uint8Array;
  private readonly stil: Int16Array;
  private readonly moebel: Int16Array;
  private readonly stile: Stil[] = [];
  private readonly arten: Moebel[] = [];
  /** Kacheln, die statt der des Stils an einer Mauerzelle bzw. in der Decke sitzen */
  private readonly wandStatt = new Map<number, (k: number, dx: number, dz: number) => number | undefined>();
  private readonly decken = new Map<number, number>();
  private readonly boeden = new Map<number, number>();
  /** Scheiben und Fenster, die von Norden nach Süden verlaufen */
  private readonly laengs = new Set<number>();
  private ausblick = false;
  /** Die Außenhaut, von innen durch die Fenster und gespiegelt im Boden zu sehen (k: Schritt über dem Boden) */
  fassade = (k: number, x: number, z: number): number => T.BU_FASSADE + ((x + z) & 1) + 2 * (k & 1);
  readonly lights: LightDef[] = [];
  readonly fixed: FixedLight[] = [];
  readonly props: PropDef[] = [];
  readonly strings: StringDef[] = [];
  readonly mirrors: MirrorDef[] = [];
  readonly tafeln: Tafel[] = [];
  private readonly daecher: NonNullable<TurmDef['glasdach']> = [];
  readonly lauer: Lauer[] = [];
  readonly funde: Fund[] = [];
  readonly sprengt: Sprengstoff[] = [];
  /** Was herunterkommt, wenn man darauf schießt, und die Automaten (zimmer.ts stellt sie auf) */
  readonly schwebt: Haengt[] = [];
  readonly automaten: { x: number; z: number }[] = [];
  readonly ventile: Ventil[] = [];
  readonly schranken: Schranke[] = [];
  readonly alarm: { x: number; z: number }[] = [];
  readonly baender: Foerderband[] = [];
  readonly geschuetze: Selbstschuss[] = [];
  readonly gewichte: Gewicht[] = [];
  readonly anzeigen: Anzeige[] = [];
  readonly pulte: { x: number; z: number }[] = [];
  readonly auftraege: Auftrag[] = [];
  readonly lager: Lager[] = [];
  readonly geiseln: Geisel[] = [];
  readonly kameras: Ueberwacht[] = [];
  readonly hinterhalte: Hinterhalt[] = [];
  readonly sprinkleranlagen: Sprinkleranlage[] = [];
  private jagd?: Jagd;
  private becken?: Grossbecken;
  private luftweg?: Luftweg;
  private readonly ventilator = new Set<number>();
  private readonly schaechte: [number, number, number, number][] = [];

  constructor(
    readonly w: number,
    readonly h: number,
    /** so hoch stehen die Mauern (sichtbar nur, wo kein Dach darüber liegt) */
    private readonly wandH = 8,
  ) {
    this.art = new Uint8Array(w * h);
    this.stil = new Int16Array(w * h).fill(-1);
    this.moebel = new Int16Array(w * h);
  }

  private nr(s: Stil): number {
    const i = this.stile.indexOf(s);
    return i >= 0 ? i : this.stile.push(s) - 1;
  }
  private i(x: number, z: number): number {
    return Math.floor(z) * this.w + Math.floor(x);
  }
  private je(x0: number, z0: number, x1: number, z1: number, f: (x: number, z: number, i: number) => void): void {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) f(x, z, z * this.w + x);
  }
  private stilAn(x: number, z: number): Stil | undefined {
    return x < 0 || z < 0 || x >= this.w || z >= this.h ? undefined : this.stile[this.stil[z * this.w + x]];
  }
  frei(x: number, z: number): boolean {
    return x >= 0 && z >= 0 && x < this.w && z < this.h && this.art[this.i(x, z)] === FREI;
  }

  // ---------------------------------------------------------------- Räume

  /** Schneidet einen Raum heraus (beide Ecken eingeschlossen) – oder streicht einen vorhandenen neu */
  raum(s: Stil, x0: number, z0: number, x1: number, z1: number): void {
    if (x0 < 1 || z0 < 1 || x1 >= this.w - 1 || z1 >= this.h - 1) throw new Error(`Etage: Raum ${x0},${z0}-${x1},${z1} ragt über den Rand`);
    const n = this.nr(s);
    this.je(x0, z0, x1, z1, (_, __, i) => {
      this.stil[i] = n;
      if (this.art[i] !== MAUER && this.art[i] !== SCHEIBE) return;
      this.art[i] = FREI;
      this.laengs.delete(i);
    });
  }
  /** ... auch dort, wo schon etwas steht */
  raumAuf(s: Stil, x0: number, z0: number, x1: number, z1: number): void {
    this.mauer(x0, z0, x1, z1);
    this.raum(s, x0, z0, x1, z1);
  }
  /** Stellt Mauer hin */
  mauer(x0: number, z0: number, x1: number, z1: number): void {
    this.je(x0, z0, x1, z1, (_, __, i) => ((this.art[i] = MAUER), (this.stil[i] = -1)));
  }
  tuer(x0: number, z0: number, x1: number, z1: number): void {
    this.durchgang(TUER, x0, z0, x1, z1);
  }
  tor(x0: number, z0: number, x1: number, z1: number): [number, number] {
    this.durchgang(TOR, x0, z0, x1, z1);
    return [x0, z0];
  }
  private durchgang(art: number, x0: number, z0: number, x1: number, z1: number): void {
    this.je(x0, z0, x1, z1, (x, z, i) => {
      this.art[i] = art;
      this.laengs.delete(i);
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => this.stil[this.i(x + a, z + b)]).find((s) => s >= 0);
      this.stil[i] = n ?? 0;
    });
  }

  /** Möbel, ohne Rückfrage */
  block(m: Moebel, x0: number, z0: number, x1 = x0, z1 = z0): void {
    let n = this.arten.indexOf(m);
    if (n < 0) n = this.arten.push(m) - 1;
    this.je(x0, z0, x1, z1, (_, __, i) => ((this.art[i] = BLOCK), (this.moebel[i] = n)));
  }
  /** Was draußen liegt, aber zu sehen ist (auf dem Dach): aus vollem Block wird dieser */
  aussen(s: Stil, m: Moebel, x0: number, z0: number, x1: number, z1: number): void {
    const n = this.nr(s);
    this.block(m, x0, z0, x1, z1);
    this.je(x0, z0, x1, z1, (_, __, i) => (this.stil[i] = n));
  }
  /** Möbel, wo es keinen Weg versperrt: false = hier passt es nicht */
  stell(m: Moebel, x0: number, z0: number, x1 = x0, z1 = z0): boolean {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if (!this.frei(x, z)) return false;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = this.art[this.i(x + a, z + b)];
        if (k === TUER || k === TOR) return false;
      }
    }
    const teile = (ohne: boolean): number => {
      const X0 = x0 - 1,
        Z0 = z0 - 1,
        W = x1 - x0 + 3,
        H = z1 - z0 + 3;
      const offen = (x: number, z: number): boolean => {
        const k = this.art[this.i(x, z)];
        return k !== MAUER && k !== BLOCK && k !== SCHEIBE && k !== FENSTER && k !== PANZER && k !== KANTE && k !== SCHACHT && !(ohne && x >= x0 && x <= x1 && z >= z0 && z <= z1);
      };
      const seen = new Uint8Array(W * H);
      let n = 0;
      for (let s = 0; s < W * H; s++) {
        if (seen[s] || !offen(X0 + (s % W), Z0 + Math.floor(s / W))) continue;
        n++;
        const todo = [s];
        seen[s] = 1;
        while (todo.length) {
          const i = todo.pop()!,
            x = i % W,
            z = Math.floor(i / W);
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const u = x + a,
              v = z + b;
            if (u < 0 || v < 0 || u >= W || v >= H || seen[v * W + u] || !offen(X0 + u, Z0 + v)) continue;
            seen[v * W + u] = 1;
            todo.push(v * W + u);
          }
        }
      }
      return n;
    };
    if (teile(true) > teile(false)) return false;
    this.block(m, x0, z0, x1, z1);
    return true;
  }

  /** Aufzug: Kabine 4 × 3, die Tür zeigt nach `seite`; (x,z) ist ihre nordwestliche Ecke */
  aufzug(s: Stil, x: number, z: number, seite: 'N' | 'S' | 'W' | 'O'): Kabine {
    const quer = seite === 'W' || seite === 'O';
    const x1 = x + (quer ? 2 : 3),
      z1 = z + (quer ? 3 : 2);
    this.raum(s, x, z, x1, z1);
    const tor: [number, number] = seite === 'N' ? [x + 1, z - 1] : seite === 'S' ? [x + 1, z1 + 1] : seite === 'W' ? [x - 1, z + 1] : [x1 + 1, z + 1];
    this.tor(tor[0], tor[1], tor[0] + (quer ? 0 : 1), tor[1] + (quer ? 1 : 0));
    const cx = (x + x1 + 1) / 2,
      cz = (z + z1 + 1) / 2;
    this.fixed.push({ x: cx, y: 2.1, z: cz, radius: 4.2, col: [0.5, 0.42, 0.28] });
    this.je(x, z, x1, z1, (a, b) => (a + b) % 2 === 0 && this.decken.set(this.i(a, b), T.BU_SPOT));
    this.mirrors.push({ y: 0, x0: x, z0: z, x1: x1 + 1, z1: z1 + 1, k: 0.7 });
    // (der Spieler steht hinten in der Kabine und sieht zur Tür)
    const b = { N: [0, 0.6], S: [0, -0.6], W: [0.6, 0], O: [-0.6, 0] }[seite];
    return { tor, start: { x: cx + b[0], z: cz + b[1], yaw: YAW[seite] }, altar: { x: cx, z: cz } };
  }

  /**
   * Irrgarten aus Zimmern: cols × rows Stück, jedes rw × rd groß, dazwischen eine Mauer. Ein Spannbaum verbindet alle, `mehr` (0..1) der übrigen
   * Wände bekommen auch einen Durchgang, `auf` (0..1) fehlen ganz; `tueren` (0..1) der Durchgänge haben eine Glastür, `glas` (0..1) der Wände sind Scheiben.
   */
  flure(o: { x: number; z: number; cols: number; rows: number; rw: number; rd: number; stil: (i: number, rng: () => number) => Stil; seed: number; mehr?: number; auf?: number; tueren?: number; glas?: number }): Zimmer[] {
    const { x, z, cols, rows, rw, rd } = o;
    const rng = mulberry32(o.seed);
    const out: Zimmer[] = [];
    for (let n = 0; n < cols * rows; n++) {
      const x0 = x + (n % cols) * (rw + 1),
        z0 = z + Math.floor(n / cols) * (rd + 1);
      this.raum(o.stil(n, rng), x0, z0, x0 + rw - 1, z0 + rd - 1);
      out.push({ x0, z0, x1: x0 + rw - 1, z1: z0 + rd - 1, i: n, rng: mulberry32(o.seed * 131 + n * 17) });
    }
    const kanten: [number, number][] = [];
    for (let n = 0; n < cols * rows; n++) {
      if (n % cols < cols - 1) kanten.push([n, n + 1]);
      if (n + cols < cols * rows) kanten.push([n, n + cols]);
    }
    for (let k = kanten.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [kanten[k], kanten[j]] = [kanten[j], kanten[k]];
    }
    const p = out.map((_, n) => n);
    const wurzel = (n: number): number => (p[n] === n ? n : (p[n] = wurzel(p[n])));
    const klar = mulberry32(o.seed + 5);
    for (const [a, b] of kanten) {
      const neu = wurzel(a) !== wurzel(b);
      const A0 = out[a];
      if (klar() < (o.glas ?? 0)) {
        // (die Durchgänge schneidet sie unten wieder hinein)
        const s = this.stile[this.stil[this.i(A0.x0, A0.z0)]];
        if (b === a + 1) this.glaswand(s, A0.x1 + 1, A0.z0, A0.x1 + 1, A0.z1);
        else this.glaswand(s, A0.x0, A0.z1 + 1, A0.x1, A0.z1 + 1);
      }
      if (!neu && rng() > (o.mehr ?? 0.25)) continue;
      p[wurzel(a)] = wurzel(b);
      const A = out[a];
      const neben = b === a + 1;
      const lang = neben ? rd : rw;
      if (rng() < (o.auf ?? 0.2)) {
        // die ganze Wand fehlt
        if (neben) this.raum(this.stile[this.stil[this.i(A.x0, A.z0)]], A.x1 + 1, A.z0, A.x1 + 1, A.z1);
        else this.raum(this.stile[this.stil[this.i(A.x0, A.z0)]], A.x0, A.z1 + 1, A.x1, A.z1 + 1);
        continue;
      }
      const at = Math.floor(rng() * (lang - 1));
      const [X0, Z0, X1, Z1] = neben ? [A.x1 + 1, A.z0 + at, A.x1 + 1, A.z0 + at + 1] : [A.x0 + at, A.z1 + 1, A.x0 + at + 1, A.z1 + 1];
      if (rng() < (o.tueren ?? 0)) this.tuer(X0, Z0, X1, Z1);
      else this.raum(this.stile[this.stil[this.i(A.x0, A.z0)]], X0, Z0, X1, Z1);
    }
    return out;
  }

  // ---------------------------------------------------------------- Aufgaben und Abzweige

  /** Die `welle`-te Welle der Etage (ab 0) hat eine Aufgabe (auftrag.ts); `orte`: die Zone, oder wo die Anlagen stehen */
  auftrag(welle: number, art: Auftrag['art'], ...orte: [number, number][]): void {
    for (const [x, z] of orte) if (!this.frei(x, z)) throw new Error(`Etage: Auftrag ${art} bei ${x},${z} steht im Weg`);
    this.auftraege.push({ welle, art, orte: orte.map(([x, z]) => ({ x, z })) });
  }
  /**
   * Ein verschlossenes Lager neben dem Kampfplatz der `welle`-ten Welle (lager.ts), aus dem vollen Block geschnitten: der Raum (beide Ecken
   * eingeschlossen) und seine Tür, zwei Zellen. `hoch`: So hoch ist der Platz davor – reicht es, hängt dort das Schild.
   */
  lagerraum(welle: number, s: Stil, raum: [number, number, number, number], tor: [number, number, number, number], was: Pick<Lager, 'kern' | 'segen' | 'waffe'>, hoch = 2.75): void {
    const [x0, z0, x1, z1] = raum,
      [a0, b0, a1, b1] = tor;
    this.je(x0 - 1, z0 - 1, x1 + 1, z1 + 1, (x, z, i) => {
      if (this.art[i] !== MAUER) throw new Error(`Etage: Lager ${raum.join()} trifft bei ${x},${z} auf etwas`);
    });
    this.raum(s, x0, z0, x1, z1);
    this.tor(a0, b0, a1, b1);
    // wohin die Tür zeigt: die Seite des Lagers, an der sie sitzt – und vom Kampfplatz aus die gegenüber
    const seite: Seite = a1 < x0 ? 'W' : a0 > x1 ? 'O' : b1 < z0 ? 'N' : 'S',
      [dx, dz] = { N: [0, -1], S: [0, 1], W: [-1, 0], O: [1, 0] }[seite],
      dort = ({ N: 'S', S: 'N', W: 'O', O: 'W' } as const)[seite];
    this.je(a0, b0, a1, b1, (x, z) => {
      if (!this.frei(x + dx, z + dz) || !this.frei(x + 2 * dx, z + 2 * dz)) throw new Error(`Etage: vor dem Lager ${raum.join()} ist kein Platz`);
    });
    this.lager.push({ welle, tor: [a0, b0], raum, ...was });
    const mx = (a0 + a1 + 1) / 2 + dx,
      mz = (b0 + b1 + 1) / 2 + dz;
    if (hoch >= 3.4) this.bild('tu_lager', dort, mx, mz, 2.72, 2.5);
    else this.bild('tu_nur_karte', dort, mx + (dz ? 1.75 : 0), mz + (dx ? 1.75 : 0), 1.5, 1.1);
    this.schein(mx + dx * 0.4, 2.2, mz + dz * 0.4, 4, [0.85, 0.56, 0.16]);
    // an der Rückwand die Fächer, davor, was man ihnen gebracht hat
    const quer = seite === 'N' || seite === 'S',
      lang = quer ? x1 - x0 + 1 : z1 - z0 + 1,
      n = Math.max(1, Math.floor(lang / 2));
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * lang;
      this.bild('tu_fachwand', dort, quer ? x0 + u : seite === 'W' ? x1 : x0, quer ? (seite === 'N' ? z1 : z0) : z0 + u, 0, 1.85);
    }
    const cx = (x0 + x1 + 1) / 2,
      cz = (z0 + z1 + 1) / 2;
    this.schein(cx, 1.9, cz, 5, [0.16, 0.6, 0.72]);
    this.schein(cx - dx * 1.2, 1.2, cz - dz * 1.2, 3.4, [0.7, 0.48, 0.18]);
    this.spiegel(x0, z0, x1, z1, 0.55);
  }
  /** Jemand kniet hier und lebt noch (geisel.ts); um ihn stehen `n` von dieser Art */
  geisel(x: number, z: number, lohn: Geisel['lohn'], wer: Geisel['wer'], type: Lauer['type'], n: number): void {
    this.geiseln.push({ x, z, lohn, wer });
    this.lauer.push({ type, n, x: this.frei(x + 1, z) ? x + 1 : this.frei(x - 1, z) ? x - 1 : x, z });
  }
  /** Kamera unter der Decke (kamera.ts): Sie schwenkt um die Richtung `yaw` */
  kamera(x: number, z: number, yaw: number, weit = 3.6): void {
    this.kameras.push({ x, z, yaw, weit, y: this.stilAn(Math.floor(x), Math.floor(z))?.h ?? 2.75 });
  }
  /** Hier, vor einem Pult, schaltet man die Sicherheit um (pult.ts) */
  pult(x: number, z: number): void {
    this.pulte.push({ x, z });
  }

  /** Hier wartet einer, der den Spieler durch die ganze Etage jagt (jaeger.ts) – abseits des Wegs, damit er von hinten kommt */
  jaeger(j: Jagd): void {
    this.jagd = j;
  }

  /** Ein großes Becken zwischen vier Säulen, in dem der Fürst der Etage wartet (auftritt.ts) */
  grossbecken(s: Stil, pfosten: Moebel, x0: number, z0: number, x1: number, z1: number, titel: string): void {
    this.je(x0, z0, x1, z1, (x, z, i) => {
      if (this.art[i] !== FREI) throw new Error(`Etage: Das große Becken passt nicht, bei ${x},${z} ist kein Platz`);
      this.art[i] = SCHEIBE;
    });
    for (const x of [x0, x1]) for (const z of [z0, z1]) (this.art[this.i(x, z)] = FREI), this.block(pfosten, x, z);
    this.becken = { x0, z0, x1, z1, h: s.h, titel };
  }

  private readonly klappen: Klappe[] = [];
  private readonly propellerorte: Propellerort[] = [];
  /** Ein Gitter in der Decke der Lüftung: Dort brechen sie durch (lueftung.ts) */
  gitter(x: number, z: number): void {
    const s = this.stilAn(x, z);
    if (!this.frei(x, z) || !s) throw new Error(`Etage: Unter dem Gitter ${x},${z} ist kein Platz`);
    this.decke(T.TU_LU_GITTER, x, z);
    this.hinterhalte.push({ art: 'decke', x: x + 0.5, z: z + 0.5, y: s.h, wer: [], blech: true });
  }
  /** Eine Klappe in der Wand `seite`, in der offenen Zelle (x,z) davor */
  klappe(seite: Seite, x: number, z: number): void {
    const [a, b] = { N: [0, 1], S: [0, -1], W: [1, 0], O: [-1, 0] }[seite];
    if (!this.frei(x, z) || this.art[this.i(x - a, z - b)] !== MAUER) throw new Error(`Etage: Die Klappe ${seite} bei ${x},${z} hat keine Wand`);
    this.klappen.push({ x: x + 0.5 - a * 0.5, z: z + 0.5 - b * 0.5, a, b });
  }
  /** Ein Ventilator quer im Schacht, über diesen Zellen (beide Ecken eingeschlossen, eine Reihe) */
  propeller(x0: number, z0: number, x1: number, z1: number): void {
    this.je(x0, z0, x1, z1, (x, z) => {
      if (!this.frei(x, z)) throw new Error(`Etage: Der Ventilator bei ${x},${z} steht in der Wand`);
    });
    this.propellerorte.push(this.quer(x0, z0, x1, z1));
  }
  private quer(x0: number, z0: number, x1: number, z1: number): Propellerort {
    return { x: (x0 + x1 + 1) / 2, z: (z0 + z1 + 1) / 2, w0: Math.max(x1 - x0, z1 - z0) + 1, h: this.stilAn(x0, z0)!.h, laengs: x0 === x1 };
  }
  /** Durch diese Etage muss man nur hindurch (lueftung.ts): hier der große Ventilator, davor die Stelle `vorn`, und wer kommt */
  lueftung(s: Stil, ausgang: [number, number, number, number], vorn: [number, number], trupps: readonly Trupp[], vorrat: number): void {
    const [x0, z0, x1, z1] = ausgang;
    this.glaswand(s, x0, z0, x1, z1);
    this.je(x0, z0, x1, z1, (_, __, i) => this.ventilator.add(i));
    this.luftweg = { ausgang: this.quer(x0, z0, x1, z1), vorn: { x: vorn[0], z: vorn[1] }, propeller: this.propellerorte, klappen: this.klappen, trupps, vorrat };
  }

  /** Hier fallen sie aus der Decke oder brechen durch die Scheibe bei (x,z) (hinterhalt.ts) – im Flur, oder mitten in der `welle`-ten Welle */
  hinterhalt(art: 'decke' | 'glas', x: number, z: number, wer: Trupp, welle?: number): void {
    const i = this.i(x, z),
      s = this.stilAn(Math.floor(x), Math.floor(z));
    if (art === 'decke' ? !this.frei(x, z) || s?.offen : this.art[i] !== SCHEIBE) throw new Error(`Etage: Hinterhalt ${art} bei ${x},${z} passt dort nicht`);
    if (art === 'glas') {
      // (sie müssen von beiden Seiten kommen können)
      const [a, b] = this.laengs.has(i) ? [1, 0] : [0, 1];
      if (![1, -1].every((s) => [1, 2].every((n) => this.frei(x + a * s * n, z + b * s * n)))) throw new Error(`Etage: hinter der Scheibe ${x},${z} ist kein Platz`);
    }
    this.hinterhalte.push({ art, x: Math.floor(x) + 0.5, z: Math.floor(z) + 0.5, y: s!.h, wer, welle });
  }
  /**
   * Ein Aufzug, mit dem niemand rechnet (hinterhalt.ts), aus dem vollen Block geschnitten: (x,z) ist die erste der beiden Zellen seiner Tür in der Wand
   * `seite` des Raums, dahinter liegt die Kabine, 2 × 2.
   */
  falscherAufzug(s: Stil, seite: Seite, x: number, z: number, wer: Trupp, welle?: number): void {
    const [dx, dz] = { N: [0, -1], S: [0, 1], W: [-1, 0], O: [1, 0] }[seite],
      a1 = x + (dz ? 1 : 0),
      b1 = z + (dx ? 1 : 0);
    const x0 = dx < 0 ? x - 2 : x + Math.max(0, dx),
      z0 = dz < 0 ? z - 2 : z + Math.max(0, dz),
      raum: [number, number, number, number] = [x0, z0, x0 + 1, z0 + 1];
    this.je(x0 - 1, z0 - 1, x0 + 2, z0 + 2, (u, v, i) => {
      if (this.art[i] !== MAUER) throw new Error(`Etage: der falsche Aufzug ${x},${z} trifft bei ${u},${v} auf etwas`);
    });
    this.je(x, z, a1, b1, (u, v) => {
      if (!this.frei(u - dx, v - dz) || !this.frei(u - 2 * dx, v - 2 * dz)) throw new Error(`Etage: vor dem falschen Aufzug ${x},${z} ist kein Platz`);
    });
    this.raum(s, ...raum);
    this.tor(x, z, a1, b1);
    this.schein(x0 + 1, 2, z0 + 1, 3.6, [0.5, 0.42, 0.28]);
    this.hinterhalte.push({ art: 'aufzug', x: x0 + 1, z: z0 + 1, y: s.h, wer, welle, tor: [x, z], raum });
  }
  /**
   * Sprinkler über diesen Zellen (sprinkler.ts). Ihre Köpfe sitzen an den Wänden ringsum, wo nichts hängt und nichts davorsteht: also erst aufrufen,
   * wenn der Raum eingerichtet ist.
   */
  sprinkler(x0: number, z0: number, x1: number, z1: number): void {
    const y = this.stilAn((x0 + x1) >> 1, (z0 + z1) >> 1)?.h ?? 2.75;
    const koepfe: Sprinklerkopf[] = [];
    for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const lang = b ? x1 - x0 + 1 : z1 - z0 + 1,
        zahl = Math.max(1, Math.round(lang / 11));
      for (let k = 0; k < zahl; k++) {
        const soll = ((k + 0.5) / zahl) * lang - 0.5;
        const wo = Array.from({ length: lang }, (_, u) => u)
          .sort((p, q) => Math.abs(p - soll) - Math.abs(q - soll))
          .map((u) => ({ x: b ? x0 + u : a > 0 ? x0 : x1, z: a ? z0 + u : b > 0 ? z0 : z1 }))
          .find(({ x, z }) => {
            const X = x + 0.5 - a * 0.5,
              Z = z + 0.5 - b * 0.5;
            const frei = (l: readonly { x: number; z: number; w?: number }[]): boolean => l.every((p) => Math.hypot(p.x - X, p.z - Z) > 0.7 + (p.w ?? 1) / 2);
            return this.frei(x, z) && this.art[this.i(x - a, z - b)] === MAUER && frei(this.props.filter((p) => p.face)) && frei(this.ventile) && frei(this.anzeigen) && koepfe.every((p) => Math.hypot(p.x - X, p.z - Z) > 4);
          });
        if (wo) koepfe.push({ x: wo.x + 0.5 - a * 0.5, z: wo.z + 0.5 - b * 0.5, a, b });
      }
    }
    if (koepfe.length < 2) throw new Error(`Etage: für die Sprinkler ${x0},${z0} ist an den Wänden kein Platz`);
    if (!this.sprengt.some((s) => s.art === 'kasten' && s.x > x0 && s.x < x1 + 1 && s.z > z0 && s.z < z1 + 1)) throw new Error(`Etage: unter den Sprinklern ${x0},${z0} steht kein Schaltkasten`);
    this.sprinkleranlagen.push({ x0, z0, x1, z1, y, koepfe });
  }

  // ---------------------------------------------------------------- Oberflächen

  /** Andere Kacheln an diesen Mauerzellen (k: Schritt über dem Boden) */
  tafel(x0: number, z0: number, x1: number, z1: number, f: (k: number, x: number, z: number, dx: number, dz: number) => number | undefined): void {
    this.je(x0, z0, x1, z1, (x, z, i) => this.wandStatt.set(i, (k, dx, dz) => f(k, x, z, dx, dz)));
  }
  /** Fenster: diese Mauerzellen sind Glas, vom Boden bis zur Decke, und dahinter liegt die Stadt (ArenaDef.himmel muss sie nennen) */
  fenster(x0: number, z0: number, x1: number, z1: number, art = FENSTER): void {
    if (art !== PANZER) this.ausblick = true;
    this.je(x0, z0, x1, z1, (x, z, i) => {
      if (this.art[i] !== MAUER) return;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (this.frei(x + a, z + b) || this.art[this.i(x + a, z + b)] === BLOCK ? this.stil[this.i(x + a, z + b)] : -1)).find((s) => s >= 0);
      if (n === undefined) return;
      this.art[i] = art;
      this.stil[i] = n;
      if (x0 === x1) this.laengs.add(i);
    });
  }
  /** Hier fehlt die Außenwand: Der Boden hört auf, darunter liegt die Straße. (Eine unsichtbare Brüstung hält einen zurück) */
  kante(x0: number, z0: number, x1: number, z1: number): void {
    this.fenster(x0, z0, x1, z1, KANTE);
  }
  /** Panzerglas zwischen zwei Kampfplätzen: Man sieht, was einen dort erwartet, aber hindurch kommt nichts */
  panzerglas(x0: number, z0: number, x1: number, z1: number): void {
    this.fenster(x0, z0, x1, z1, PANZER);
  }
  /** Trennwand aus Glas, eine Zelle breit: Sie hält auf, bis sie zerspringt. Enden gehören an eine Mauer oder einen Pfosten */
  glaswand(s: Stil, x0: number, z0: number, x1: number, z1: number): void {
    const n = this.nr(s);
    this.je(x0, z0, x1, z1, (_, __, i) => {
      if (this.art[i] !== MAUER && this.art[i] !== FREI) return;
      this.art[i] = SCHEIBE;
      this.stil[i] = n;
      if (x0 === x1) this.laengs.add(i);
    });
  }
  /**
   * Ein Raum aus Glas mitten in einem anderen: ringsum Scheiben, an den Ecken Pfosten, dazu Türen (je zwei Zellen, auf der Linie der Wand).
   * Die Ecken nennen die Linie der Scheiben, nicht das Innere.
   */
  glasraum(s: Stil, pfosten: Moebel, x0: number, z0: number, x1: number, z1: number, tueren: [number, number][]): void {
    this.glaswand(s, x0 + 1, z0, x1 - 1, z0);
    this.glaswand(s, x0 + 1, z1, x1 - 1, z1);
    this.glaswand(s, x0, z0 + 1, x0, z1 - 1);
    this.glaswand(s, x1, z0 + 1, x1, z1 - 1);
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) if (this.frei(x, z)) this.block(pfosten, x, z);
    this.raum(s, x0 + 1, z0 + 1, x1 - 1, z1 - 1);
    for (const [x, z] of tueren) {
      const quer = x === x0 || x === x1;
      this.tuer(x, z, quer ? x : x + 1, quer ? z + 1 : z);
    }
  }
  /** Glasdach über einem Raum im Freien */
  glasdach(x0: number, z0: number, x1: number, z1: number, y: number): void {
    this.daecher.push({ x0, z0, x1: x1 + 1, z1: z1 + 1, y });
  }
  /** Der Himmel selbst, bis hinunter zur Straße: nichts als Luft */
  leer(x0: number, z0: number, x1: number, z1: number): void {
    this.ausblick = true;
    this.je(x0, z0, x1, z1, (_, __, i) => (this.art[i] = LEER));
  }
  boden(tile: number, x0: number, z0: number, x1 = x0, z1 = z0): void {
    this.je(x0, z0, x1, z1, (_, __, i) => this.boeden.set(i, tile));
  }
  decke(tile: number, x0: number, z0: number, x1 = x0, z1 = z0): void {
    this.je(x0, z0, x1, z1, (_, __, i) => this.decken.set(i, tile));
  }

  // ---------------------------------------------------------------- Licht

  /** Ein Leuchtfeld in der Decke; mit `mode` flackert es, und sein Licht mit ihm */
  leuchte(l: Leuchtart, x: number, z: number, mode?: Lichtart, k = 1): void {
    const s = this.stilAn(x, z);
    if (!s || s.offen) return;
    const i = this.i(x, z),
      X = x + 0.5,
      Z = z + 0.5;
    const col: RGB = [l.col[0] * k, l.col[1] * k, l.col[2] * k];
    if (!mode) {
      this.decken.set(i, l.tile);
      this.fixed.push({ x: X, y: s.h - 0.45, z: Z, radius: l.r, col });
      return;
    }
    const phase = ((x * 13 + z * 29) % 17) / 17;
    this.decken.set(i, T.BU_LICHT_AUS);
    this.tafeln.push({ x, y: s.h - 0.012, z, col: l.col, mode, phase });
    this.lights.push({ x: X, y: s.h - 0.5, z: Z, radius: l.r, col: [col[0] * 1.5, col[1] * 1.5, col[2] * 1.5], sprite: '', sx: X, sy: 0, sz: Z, phase, mode });
  }
  /** Leuchten in regelmäßigem Abstand; `defekt` und `aus`: so viele davon flackern bzw. sind tot (0..1) */
  raster(l: Leuchtart, x0: number, z0: number, x1: number, z1: number, o: { dx?: number; dz?: number; defekt?: number; aus?: number; seed?: number; k?: number } = {}): void {
    const rng = mulberry32((o.seed ?? 1) * 977 + x0 * 31 + z0);
    const dx = o.dx ?? 3,
      dz = o.dz ?? 3;
    const ax = x0 + Math.floor(((x1 - x0) % dx) / 2),
      az = z0 + Math.floor(((z1 - z0) % dz) / 2);
    for (let z = az; z <= z1; z += dz) for (let x = ax; x <= x1; x += dx) {
      const r = rng();
      const k = this.art[this.i(x, z)];
      if (k === MAUER || k === TUER || k === TOR) continue;
      if (r < (o.aus ?? 0)) this.decken.set(this.i(x, z), T.BU_LICHT_AUS);
      else this.leuchte(l, x, z, r < (o.aus ?? 0) + (o.defekt ?? 0) ? 'defekt' : undefined, o.k);
    }
  }
  /** Ein Licht ohne Leuchte: was Schirme, Automaten und Schilder abgeben */
  schein(x: number, y: number, z: number, radius: number, col: RGB): void {
    this.fixed.push({ x, y, z, radius, col });
  }
  /** ... eines, das lebt */
  glimmt(x: number, y: number, z: number, radius: number, col: RGB, mode: Lichtart, phase = 0): void {
    this.lights.push({ x, y, z, radius, col, sprite: '', sx: x, sy: 0, sz: z, phase, mode });
  }
  /** `sky`: auch der Himmel (im Freien und an großen Fenstern); `y`: Wasser liegt tiefer */
  spiegel(x0: number, z0: number, x1: number, z1: number, k = 0.8, o: { sky?: boolean; y?: number } = {}): void {
    this.mirrors.push({ y: 0, x0, z0, x1: x1 + 1, z1: z1 + 1, k, ...o });
  }

  // ---------------------------------------------------------------- Requisiten

  deko(sprite: string, x: number, z: number, w: number, o: Partial<PropDef> = {}): void {
    this.props.push({ sprite, x, y: 0, z, w, ...o });
  }
  /** Kronleuchter oder Glocke an der Decke: Sie halten nicht ewig (faellt.ts) */
  schwer(art: Haengt['art'], x: number, z: number, w: number): void {
    this.schwebt.push({ art, x, z, w, y: this.stilAn(Math.floor(x), Math.floor(z))?.h ?? 4 });
  }
  /** Hängt an einer Wand: `seite` ist die Wand des Raums, (x,z) der Ort in der offenen Zelle davor */
  bild(sprite: string, seite: Seite, x: number, z: number, y: number, w: number, o: Partial<PropDef> = {}): void {
    const X = seite === 'W' ? Math.floor(x) + 0.03 : seite === 'O' ? Math.floor(x) + 0.97 : x,
      Z = seite === 'N' ? Math.floor(z) + 0.03 : seite === 'S' ? Math.floor(z) + 0.97 : z;
    this.props.push({ sprite, x: X, y, z: Z, w, face: LAUF[seite], ...o });
  }
  /** Dampfventil an der Wand `seite` des Raums, in der offenen Zelle (x,z) davor (dampf.ts) */
  ventil(seite: Seite, x: number, z: number): void {
    const [a, b] = { N: [0, 1], S: [0, -1], W: [1, 0], O: [-1, 0] }[seite];
    this.ventile.push({ x: seite === 'W' ? Math.floor(x) : seite === 'O' ? Math.floor(x) + 1 : x, z: seite === 'N' ? Math.floor(z) : seite === 'S' ? Math.floor(z) + 1 : z, a, b });
  }
  /** Förderband: Diese Zellen tragen nach `seite`, was darauf steht (band.ts) */
  band(tile: number, seite: Seite, x0: number, z0: number, x1: number, z1: number, v = 1.9): void {
    const [a, b] = { N: [0, -1], S: [0, 1], W: [-1, 0], O: [1, 0] }[seite];
    this.boden(tile, x0, z0, x1, z1);
    this.baender.push({ x0, z0, x1, z1, a, b, v });
  }
  /** Offener Aufzugsschacht: Hier ist kein Boden. Wer hineinfällt, ist weg – der Spieler kommt wieder (mechanics/leere.ts) */
  schacht(x0: number, z0: number, x1: number, z1: number): void {
    this.je(x0, z0, x1, z1, (_, __, i) => (this.art[i] = SCHACHT));
    this.schaechte.push([x0, z0, x1, z1]);
  }
  /** Selbstschussgeschütz an der Decke (geschuetz.ts) */
  geschuetz(x: number, z: number): void {
    this.geschuetze.push({ x, z, y: this.stilAn(Math.floor(x), Math.floor(z))?.h ?? 2.75 });
  }
  /** Gegengewicht über (x,z) (gewicht.ts) */
  gewicht(x: number, z: number, w: number, takt: number, phase: number): void {
    this.gewichte.push({ x, z, w, takt, phase, y: this.stilAn(Math.floor(x), Math.floor(z))?.h ?? 4 });
  }
  /** Anzeige an der Wand `seite`, in der offenen Zelle (x,z) davor; `y` ist ihre Unterkante (schirm.ts) */
  anzeige(art: Anzeige['art'], seite: Seite, x: number, z: number, y: number, w: number): void {
    this.anzeigen.push({ art, y, w, lauf: LAUF[seite], x: seite === 'W' ? Math.floor(x) + 0.05 : seite === 'O' ? Math.floor(x) + 0.95 : x, z: seite === 'N' ? Math.floor(z) + 0.05 : seite === 'S' ? Math.floor(z) + 0.95 : z });
  }
  flach(sprite: string, x: number, z: number, w: number, rot = 0): void {
    this.props.push({ sprite, x, y: 0.015, z, w, flat: true, rot });
  }
  haengt(sprite: string, x: number, z: number, w: number, o: Partial<PropDef> = {}): void {
    this.props.push({ sprite, x, y: this.stilAn(Math.floor(x), Math.floor(z))?.h ?? 2.5, z, w, hang: true, ...o });
  }

  // ---------------------------------------------------------------- Fertig

  /** Kommt man von hier (durch Türen und Tore) überall hin? */
  private pruefe(name: string, x: number, z: number, ziele: { x: number; z: number }[]): void {
    const seen = new Uint8Array(this.w * this.h);
    const todo = [this.i(x, z)];
    seen[todo[0]] = 1;
    while (todo.length) {
      const i = todo.pop()!;
      for (const d of [1, -1, this.w, -this.w]) {
        const k = this.art[i + d];
        // (der große Ventilator der Lüftung gibt den Weg irgendwann frei)
        if (seen[i + d] || k === MAUER || k === BLOCK || (k === SCHEIBE && !this.ventilator.has(i + d)) || k === FENSTER || k === PANZER || k === KANTE || k === SCHACHT) continue;
        seen[i + d] = 1;
        todo.push(i + d);
      }
    }
    for (const s of ziele) if (!seen[this.i(s.x, s.z)]) throw new Error(`Etage ${name}: ${s.x},${s.z} ist nicht zu erreichen`);
  }

  /** Zwischen zwei Orten muss ein Tor liegen: Stoßen ihre Räume ohne Mauer aneinander, käme man am Gefecht vorbei, und die Brut wüsste nicht, wohin sie gehört */
  private getrennt(name: string, orte: StationDef[]): void {
    orte.forEach((ort, n) => {
      const von = this.i(ort.start.x, ort.start.z);
      const seen = new Uint8Array(this.w * this.h);
      const todo = [von];
      seen[von] = 1;
      while (todo.length) {
        const i = todo.pop()!;
        for (const d of [1, -1, this.w, -this.w]) {
          const k = this.art[i + d];
          // (eine Scheibe hält nicht auf: Sie zerspringt)
          if (seen[i + d] || k === TOR || k === MAUER || k === BLOCK || k === FENSTER || k === PANZER || k === KANTE || k === SCHACHT) continue;
          seen[i + d] = 1;
          todo.push(i + d);
        }
      }
      const offen = orte.find((o, m) => m !== n && seen[this.i(o.start.x, o.start.z)]);
      if (offen) throw new Error(`Etage ${name}: zwischen ${ort.name} und ${offen.name} fehlt eine Wand`);
    });
  }

  def(o: { id: string; name: string; where: string; theme: Theme; stations: StationDef[]; turm: Angaben } & Partial<Omit<ArenaDef, 'turm'>>): ArenaDef {
    const { stations } = o;
    this.pruefe(o.name, stations[0].start.x, stations[0].start.z, [...stations.map((s) => s.start), ...this.funde, ...this.lauer, ...this.geiseln, ...this.hinterhalte.filter((h) => h.art !== 'glas'), ...this.pulte, ...this.auftraege.flatMap((a) => a.orte), ...this.alarm, ...(this.jagd ? [this.jagd] : [])]);
    this.getrennt(o.name, stations);
    const hell = this.fixed.map((l) => ({ ...l, radius: l.radius * 1.12, col: l.col.map((c) => c * HELL) as unknown as RGB }));
    this.gasflaschen(o.turm.gas ?? 0, stations);
    if (this.ausblick) this.aushoehlen();
    const cells: Record<string, CellType> = {};
    const zeichen = new Map<string, string>();
    const map: string[] = [];
    for (let z = 0; z < this.h; z++) {
      let row = '';
      for (let x = 0; x < this.w; x++) {
        const i = z * this.w + x,
          a = this.art[i];
        const key = a === MAUER || a === LEER ? 'm' + a : a + (this.laengs.has(i) ? 'l' : '') + '.' + this.stil[i] + (a === BLOCK ? '.' + this.moebel[i] : '');
        let c = zeichen.get(key);
        if (!c) {
          zeichen.set(key, (c = String.fromCharCode(0xe000 + zeichen.size)));
          cells[c] = this.zelle(a, this.stile[this.stil[i]], this.arten[this.moebel[i]], this.laengs.has(i));
        }
        row += c;
      }
      map.push(row);
    }
    return {
      unlockWave: 0,
      map,
      cells,
      start: stations[0].start,
      // (um diesen Koffer kreist der Blick im Titel)
      altar: (stations.find((s) => s.waves) ?? stations[0]).altar,
      fein: true,
      stacked: true,
      lightBudget: 36,
      lightReach: 24,
      lintelTex: T.BU_STURZ,
      capTex: T.BU_STURZ,
      rimTex: T.BU_BRUESTUNG,
      spawnPath: 30,
      lights: () => this.lights,
      fixed: () => hell,
      props: () => this.props,
      strings: () => this.strings,
      mirrors: this.mirrors,
      ...o,
      // (jeder Ort blickt auf dieselbe Stadt)
      stations: stations.map((s) => ({ ...s, himmel: o.himmel ?? null })),
      turm: { ...o.turm, lauer: this.lauer, funde: this.funde, tafeln: this.tafeln, sprengt: this.sprengt, haengt: this.schwebt, automaten: this.automaten, ventile: this.ventile, schranken: this.schranken, alarm: this.alarm, baender: this.baender, geschuetze: this.geschuetze, gewichte: this.gewichte, anzeigen: this.anzeigen, schaechte: this.schaechte, glasdach: this.daecher, pulte: this.pulte, auftraege: this.auftraege, lager: this.lager, geiseln: this.geiseln, kameras: this.kameras, hinterhalte: this.hinterhalte, sprinkler: this.sprinkleranlagen, jaeger: this.jagd, auftritt: this.becken, lueftung: this.luftweg },
    };
  }

  /** Stellt so viele Gasflaschen an Wände und Möbel der Kampfplätze: nie dorthin, wo man ankommt oder etwas liegt, und nie zwei beisammen */
  private gasflaschen(zahl: number, stations: StationDef[]): void {
    const weit = (x: number, z: number, l: { x: number; z: number }[], d: number): boolean => l.every((p) => Math.hypot(p.x - x, p.z - z) > d);
    const kampf = stations.filter((s) => s.waves);
    const rng = mulberry32(this.w * 101 + this.h * 7 + zahl);
    const orte = kampf.map((): { x: number; z: number; wurf: number }[] => []);
    this.je(1, 1, this.w - 2, this.h - 2, (x, z) => {
      if (!this.frei(x, z)) return;
      const wurf = rng();
      const an = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([a, b]) => [MAUER, BLOCK].includes(this.art[this.i(x + a, z + b)]));
      if (!an.length || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => [TUER, TOR].includes(this.art[this.i(x + a, z + b)]))) return;
      const p = { x: x + 0.5 + an[0][0] * 0.2, z: z + 0.5 + an[0][1] * 0.2, wurf };
      if (!weit(p.x, p.z, stations.map((s) => s.start), 3.4) || !weit(p.x, p.z, this.funde, 1.6) || !weit(p.x, p.z, this.auftraege.flatMap((a) => a.orte), 2.2) || !weit(p.x, p.z, this.hinterhalte, 2.2) || !weit(p.x, p.z, this.props.filter((q) => !q.hang && !q.flat && !q.face), 0.9)) return;
      const nah = kampf.map((s) => Math.hypot(s.altar.x - p.x, s.altar.z - p.z));
      const n = nah.indexOf(Math.min(...nah));
      if (nah[n] > 3.4 && nah[n] < 13) orte[n].push(p);
    });
    for (const o of orte) o.sort((a, b) => a.wurf - b.wurf);
    // (reihum bekommt jeder Platz eine)
    for (let k = 0, leer = 0; k < zahl && leer < kampf.length; ) {
      const o = orte[(k + leer) % kampf.length];
      const i = o.findIndex((p) => weit(p.x, p.z, this.sprengt.filter((s) => s.art === 'gas' || s.art === 'fass'), 5));
      if (i < 0) {
        leer++;
        continue;
      }
      this.sprengt.push({ art: 'gas', x: o[i].x, z: o[i].z });
      o.splice(i, 1);
      leer = 0;
      k++;
    }
  }

  /** Hat die Etage Fenster, bleibt von der Mauer ringsum nur die Außenwand stehen: alles dahinter ist Luft */
  private aushoehlen(): void {
    const { w, h } = this;
    const dick = (x: number, z: number): boolean => {
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const X = x + a,
          Z = z + b;
        if (X < 0 || Z < 0 || X >= w || Z >= h) continue;
        const k = this.art[Z * w + X];
        if (k !== MAUER && k !== LEER && k !== FENSTER && k !== KANTE) return false;
      }
      return true;
    };
    const todo: number[] = [];
    const nimm = (x: number, z: number): void => {
      if (x < 0 || z < 0 || x >= w || z >= h || this.art[z * w + x] !== MAUER || !dick(x, z)) return;
      this.art[z * w + x] = LEER;
      todo.push(z * w + x);
    };
    for (let x = 0; x < w; x++) nimm(x, 0), nimm(x, h - 1);
    for (let z = 0; z < h; z++) nimm(0, z), nimm(w - 1, z);
    while (todo.length) {
      const i = todo.pop()!,
        x = i % w,
        z = Math.floor(i / w);
      nimm(x + 1, z), nimm(x - 1, z), nimm(x, z + 1), nimm(x, z - 1);
    }
  }

  private zelle(art: number, s: Stil, m: Moebel, laengs = false): CellType {
    const von = (x: number, z: number, dx: number, dz: number, k: number): number => {
      // (über einem Möbel an der Wand gilt der Raum, in dem es steht)
      const davor = (z - dz) * this.w + x - dx;
      if (this.art[davor] === LEER || k < 0) return this.fassade(k, dx !== 0 ? 0 : x, dx !== 0 ? z : 0);
      const statt = this.wandStatt.get(z * this.w + x)?.(k, dx, dz);
      return statt ?? (this.stilAn(x - dx, z - dz) ?? this.stile[0]).wand(k, x, z, dx, dz);
    };
    const schritte = (y0: number, y1: number): Seg[] => {
      const out: Seg[] = [];
      for (let k = Math.floor(y0); k < y1; k++) out.push({ y0: Math.max(y0, k), y1: Math.min(y1, k + 1), tex: (x, z, dx, dz) => von(x, z, dx, dz, k) });
      return out;
    };
    if (art === MAUER) return { solid: true, height: this.wandH, ceil: 0, segs: schritte(this.ausblick ? TIEF : 0, this.wandH) };
    if (art === LEER) return { solid: true, height: TIEF, ceil: 0, glas: 'leer' };
    const decke = (x: number, z: number): number => this.decken.get(z * this.w + x) ?? (typeof s.decke === 'function' ? s.decke(x, z, 0, 0) : s.decke);
    const boden = (x: number, z: number): number => this.boeden.get(z * this.w + x) ?? (typeof s.boden === 'function' ? s.boden(x, z, 0, 0) : s.boden);
    if (art === FENSTER || art === PANZER || art === KANTE) return {
      solid: true,
      height: 0.04,
      ceil: 0,
      glas: art === PANZER ? 'fest' : art === KANTE ? 'leer' : 'aussen',
      glasH: s.offen ? this.wandH : undefined,
      laengs,
      segs: schritte(TIEF, 0.04),
      topTex: art === KANTE ? T.TU_SCHAL : T.BU_STURZ_D,
      ...(s.offen ? {} : { roofTex: decke, roofY: s.h, lintel: schritte(s.h, this.wandH), shade: 0 }),
    };
    // (den Schacht darunter zeichnet schacht.ts)
    if (art === SCHACHT) return { solid: false, height: 0, ceil: s.h, abyss: true, ceilTex: decke, lintel: schritte(s.h, this.wandH) };
    const ceil = art === TUER ? TUER_H : art === TOR ? TOR_H : s.offen ? 0 : s.h;
    const nebel = { mist: s.mist, mistTint: s.mistTint, dark: s.dark };
    if (art === BLOCK) {
      return {
        solid: true,
        height: m.h,
        ceil: 0,
        segs: m.hoch ? Array.from({ length: Math.ceil(m.h) }, (_, k) => ({ y0: k, y1: Math.min(m.h, k + 1), tex: (x: number, z: number) => m.hoch!(k, x, z) })) : [{ y0: 0, y1: m.h, tex: m.seite }],
        topTex: m.h < s.h ? (m.oben ?? T.BU_KOJEO) : undefined,
        ...(s.offen ? {} : { roofTex: decke, roofY: s.h, lintel: schritte(s.h, this.wandH), shade: s.dark ? -1 : 0 }),
      };
    }
    return {
      solid: false,
      height: 0,
      ceil,
      floorTex: art === TOR ? T.BU_SCHWELLE : boden,
      ceilTex: art === TUER || art === TOR ? T.BU_DECKE_D : decke,
      lintel: ceil ? schritte(ceil, this.wandH) : undefined,
      gate: art === TOR || undefined,
      door: art === TUER || undefined,
      water: s.wasser,
      glas: art === SCHEIBE ? 'innen' : undefined,
      glasH: art === SCHEIBE && s.offen ? 2.75 : undefined,
      laengs: laengs || undefined,
      ...nebel,
    };
  }
}
