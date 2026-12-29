// Was alle Waffen in der Hand gemeinsam haben: aus Haltungen werden Bewegungen, aus Bewegungen Bilder im Atlas.
//
// Eine Waffe beschreibt mit einem Satz von Werten, wie sie gerade dasteht (Ort, Drehung, Schlitten, linke Hand …): ihre
// Haltung. Ein Ablauf sagt für jeden Wert, wann er wo ist – je Wert eine eigene Spur, denn der Schlitten schnappt, während
// der Arm noch schwingt – und zu welchen Zeiten es ein Bild gibt. Wie bei gezeichneten Figuren sind das nicht viele:
// schnelle Augenblicke dicht, ruhige weit auseinander. Das Wippen beim Gehen und den Rückstoß legt die Anzeige als
// Verschiebung darüber (hud/hand.ts).
//
// Gezeichnet wird jedes Bild erst, wenn man es braucht – oder auf Vorrat, eines nach dem anderen (vorrat).
import type { Pix } from '../../gfx/pix';
import type { V3 } from '../puppe';
import { type Bild, type Korn, korn } from './bank';

/** So geht es zum nächsten Wert: weich, gleichmäßig, beschleunigt (fällt), gebremst (schnellt), oder erst dort sprunghaft */
export type Weg = 'weich' | 'gleich' | 'an' | 'ab' | 'halt';
/** Zeit (s), Wert – und wie es von hier aus weitergeht */
export type Marke<T> = [number, T, Weg?];
export type Werte = Record<string, number | V3>;
export interface Ablauf<H> {
  /** Beginn jedes Bildes (s) */
  bilder: number[];
  ende: number;
  spuren: { [K in keyof H]?: Marke<H[K]>[] };
}

const WEGE: Record<Weg, (t: number) => number> = {
  weich: (t) => t * t * (3 - 2 * t),
  gleich: (t) => t,
  an: (t) => t * t,
  ab: (t) => 1 - (1 - t) * (1 - t),
  halt: () => 0,
};

function lies<T extends number | V3>(s: Marke<T>[], t: number): T {
  if (t <= s[0][0]) return s[0][1];
  for (let i = 0; i + 1 < s.length; i++) {
    const [t0, a, weg] = s[i],
      [t1, b] = s[i + 1];
    if (t >= t1) continue;
    const k = WEGE[weg ?? 'weich']((t - t0) / (t1 - t0));
    if (typeof a === 'number') return (a + ((b as number) - a) * k) as T;
    const B = b as V3;
    return a.map((v, j) => v + (B[j] - v) * k) as T;
  }
  return s[s.length - 1][1];
}

/** Die Haltung zur Zeit t; was keine Spur hat, bleibt wie in Ruhe */
export function haltung<H extends object>(ruhe: H, a: Ablauf<H>, t: number): H {
  const h = { ...ruhe };
  for (const k in a.spuren) h[k] = lies(a.spuren[k] as Marke<never>[], t);
  return h;
}

/** Gleichmäßige Bildzeiten von a bis b */
export const takt = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);

/** Wer Bilder in den Atlas nimmt (der Renderer) */
export interface Wirt {
  rects: Record<string, unknown>;
  addSprite(name: string, pix: Pix): boolean;
}

export class Handwaffe<H extends object, Name extends string> {
  /** Fertige Bilder je Haltung: läuft der Atlas voll und wird geleert, müssen sie nicht neu gezeichnet werden */
  private fertig = new Map<string, Bild>();
  /** Gleiche Haltung, gleiches Bild – auch wenn sie in zwei Abläufen vorkommt */
  private zeichen = new Map<string, string>();
  /** Was in diesem Korn noch zu zeichnen ist */
  private rest: Record<Korn, [Name, number][]>;

  constructor(
    readonly name: string,
    readonly ruhe: H,
    readonly ablauf: Record<Name, Ablauf<H>>,
    private readonly zeichne: (h: H) => Bild,
  ) {
    const alle = (Object.keys(ablauf) as Name[]).flatMap((n) => ablauf[n].bilder.map((_, i): [Name, number] => [n, i]));
    this.rest = { 1: alle, 2: [...alle] };
  }

  /** Welches Bild der Ablauf zur Zeit t zeigt */
  nummer(n: Name, t: number): number {
    const b = this.ablauf[n].bilder;
    let i = b.length - 1;
    while (i > 0 && b[i] > t) i--;
    return i;
  }

  bild(n: Name, i: number): Bild {
    const key = korn + this.key(n, i);
    let b = this.fertig.get(key);
    if (!b) this.fertig.set(key, (b = this.zeichne(this.stand(n, i))));
    return b;
  }

  private stand(n: Name, i: number): H {
    return haltung(this.ruhe, this.ablauf[n], this.ablauf[n].bilder[i]);
  }

  private key(n: Name, i: number): string {
    const name = `${n}${i}`;
    let key = this.zeichen.get(name);
    if (!key) this.zeichen.set(name, (key = JSON.stringify(this.stand(n, i), (_, v: unknown) => (typeof v === 'number' ? Math.round(v * 50) : v))));
    return key;
  }

  /** Dasselbe als Bild im Atlas: sein Name dort und die linke obere Ecke ab der Bildmitte */
  sprite(w: Wirt, n: Name, i: number): { name: string; x: number; y: number } | null {
    const b = this.bild(n, i);
    const name = this.name + korn + this.key(n, i);
    if (!w.rects[name] && !w.addSprite(name, b.pix)) return null;
    return { name, x: b.x, y: b.y };
  }

  /** Zeichnet alle Bilder und reicht jedes einmal weiter (für den Gehilfen, siehe vorrat.ts) */
  alle(gib: (key: string, b: Bild) => void): void {
    const da = new Set<string>();
    for (const [n, i] of this.rest[korn]) {
      const key = korn + this.key(n, i);
      if (da.has(key)) continue;
      da.add(key);
      gib(key, this.zeichne(this.stand(n, i)));
    }
  }

  /** ... und nimmt eines entgegen, das er gezeichnet hat */
  nimm(key: string, b: Bild): void {
    if (!this.fertig.has(key)) this.fertig.set(key, b);
  }

  /** Zeichnet ein Bild, das noch fehlt. false: es fehlt keines mehr. */
  vorrat(): boolean {
    const rest = this.rest[korn];
    const next = rest.shift();
    if (next) this.bild(...next);
    return rest.length > 0;
  }
}
