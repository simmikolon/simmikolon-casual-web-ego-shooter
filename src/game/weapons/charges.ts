// Welcher Munitionskern in welche Waffe gehört – und welcher gerade in den Waffen steckt, die er nicht in der Hand hat.
//
// Ein Kern ändert, was beim Treffer geschieht, nicht, was aus dem Lauf kommt. Darum hat jeder genau eine Waffe, zu der er passt
// (HOME). Säge und Sog haben noch keine: Sie warten auf Kettensäge und Plasmawerfer (docs/waffensystem.md) und kommen bis dahin
// nur mit dem alten Arsenal vor.
//
// Der Kern der Waffe in der Hand steht wie immer in Game (core, coreT, coreRefill): Dort läuft seine Zeit, dort laden Kills ihn
// nach. Wechselt die Waffe, tauscht change ihn gegen den der anderen. Was im Gürtel steckt, ruht.
import type { Sorte } from '../../art/waffen/munition';
import { type CoreKind, CORES } from '../data/arms';
import type { Game } from '../game';
import type { Weapon } from './belt';

export const HOME: Partial<Record<CoreKind, Sorte>> = {
  blast: 'fuenfzig',
  ghost: 'fuenfzig',
  burn: 'kaliber12',
  frost: 'kaliber12',
  arc: 'neun',
  split: 'neun',
};
/** Was er dort tut, in einer Zeile */
const TIP: Partial<Record<CoreKind, string>> = {
  blast: 'ADLER: JEDE KUGEL EXPLODIERT UND BRICHT SCHILDE',
  ghost: 'ADLER: WER FÄLLT, KEHRT ALS GEIST ZURÜCK UND JAGT',
  burn: 'KEILER: JEDER SCHUSS EIN FEUERSTOSS',
  frost: 'KEILER: VEREIST, WAS VOR DIR STEHT - NOCH EIN SCHUSS, UND ES ZERSPLITTERT',
  arc: 'WESPE: TREFFER SPRINGEN DURCH DIE GANZE GRUPPE',
  split: 'WESPE: JEDE KUGEL TEILT SICH IN DREI',
};
/** Wie man die Waffe nennt: „für …“ und „im …“ */
const CALLED: Record<Sorte, [forIt: string, inIt: string]> = {
  fuenfzig: ['DEN ADLER', 'IM ADLER'],
  kaliber12: ['DEN KEILER', 'IM KEILER'],
  neun: ['DIE WESPE', 'IN DER WESPE'],
};

interface Charge {
  kind: CoreKind;
  /** so lange (s) hält er noch */
  t: number;
  /** Laden Kills ihn nach? */
  refill: boolean;
}

/** Wie ein Kern heißt: am Altar, wenn er geladen ist, und was er tut */
export function wordsOf(kind: CoreKind): { name: string; loaded: string; tip: string } | null {
  const home = HOME[kind];
  if (!home) return null;
  const { name } = CORES[kind];
  const [forIt, inIt] = CALLED[home];
  return { name: `${name} FÜR ${forIt}`, loaded: `${name}-KERN ${inIt}`, tip: TIP[kind]! };
}

export class Charges {
  private held: Partial<Record<Sorte, Charge>> = {};

  constructor(private readonly g: Game) {}

  /** Der Kern einer Waffe im Gürtel, und wie viel von ihm übrig ist (0..1) */
  of(w: Weapon): { kind: CoreKind; left: number } | null {
    const c = this.held[w.sort];
    return c ? { kind: c.kind, left: Math.min(1, c.t / this.g.coreMax) } : null;
  }

  /** Ein frischer Kern für eine Waffe, die gerade nicht in der Hand liegt */
  store(sort: Sorte, kind: CoreKind): void {
    this.held[sort] = { kind, t: this.g.coreMax, refill: true };
  }

  /** Am Altar wartet ein neuer: Ab jetzt lädt kein alter mehr nach */
  fade(): void {
    for (const c of Object.values(this.held)) c.refill = false;
  }

  /** Eine andere Waffe liegt in der Hand: Der Kern der einen ruht, der der anderen gilt */
  change(from: Weapon, to: Weapon): void {
    const g = this.g;
    if (g.core) this.held[from.sort] = { kind: g.core, t: g.coreT, refill: g.coreRefill };
    const c = this.held[to.sort];
    delete this.held[to.sort];
    g.core = c?.kind ?? null;
    g.coreT = c?.t ?? 0;
    g.coreRefill = c?.refill ?? false;
  }

  inherit(prev: Charges): void {
    this.held = { ...prev.held };
  }
}
