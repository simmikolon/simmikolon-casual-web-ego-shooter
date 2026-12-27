// Was das Spiel dem Spieler sagt. Jede Meldung hat ihren Platz, und an jedem Platz spricht nur eine:
//
//   title   Bühne, oben in der Mitte: das Große, eins nach dem anderen – eine Welle, der Blutmond, GESCHAFFT, ein Massaker
//   cry     am Fadenkreuz: was einem gerade selbst geschieht (AM HAKEN!, DU BRENNST!)
//   tick    Ticker unter dem Radar: alles, was nebenbei gelingt, herunterfällt oder bereitliegt
//   hint    Karte links: Erklärungen. Sie wartet, bis die Bühne ruhig ist
//   level   an der Leiste des Rauschs: eine neue Stufe
//   bonus   am Punktestand: Extrapunkte
//
// Hier steht nur, was wann dran ist; gezeichnet wird in hud/notes.ts. Die Zeiten laufen in der Zeit der Partie, und nichts
// davon wirkt auf sie zurück.
import type { RGB } from '../gfx/renderer';
import { damp } from '../core/util';
import { WHITE } from './common';

/** So lange braucht ein Titel, um zu verschwinden (s) – gehört zu seiner Zeit */
export const TITLE_OUT = 0.5;
/** Wartet schon der nächste, bleibt ein Titel nur so lange stehen */
const TITLE_SHORT = 1.7;
/** Erst wenn der Titel auf der Bühne so alt ist, beginnt eine Karte: vorher liest man ihn */
const TITLE_READ = 1.3;
/** Eine Zeile im Ticker: so lange steht sie, so lange fährt sie hinaus, so viele sind es höchstens */
const TICK_TIME = 2.1;
export const TICK_OUT = 0.22;
export const TICK_MAX = 4;
/** So lange fährt eine Karte hinaus */
export const CARD_OUT = 0.2;
/** Neue Stufe, Extrapunkte: so lange blitzt es */
export const LEVEL_TIME = 1.4;
export const BONUS_TIME = 1.5;

/** neon: der Schriftzug des Spiels · blood: es tropft und zerläuft · glow: in der eigenen Farbe */
export type Look = 'neon' | 'blood' | 'glow';

export interface Title {
  text: string;
  look: Look;
  col: RGB;
  /** die Zeile darüber und darunter ('' = keine) */
  over: string;
  sub: string;
  subCol: RGB;
  /** Etwas Beiläufiges: es räumt die Bühne, sobald etwas Wichtiges kommt – und tritt gar nicht erst auf, solange dort eines steht */
  slight: boolean;
  /** so lange steht er schon, und dann ist Schluss (s) */
  t: number;
  end: number;
}

export interface Tick {
  text: string;
  col: RGB;
  /** so oft kam dieselbe Meldung, solange sie noch stand */
  n: number;
  t: number;
  end: number;
  /** wann sie zuletzt dazukam */
  hit: number;
}

export interface Hint {
  title: string;
  tip: string;
  col: RGB;
  time: number;
}

export class Notes {
  /** Auf der Bühne – und was dahinter wartet */
  title: Title | null = null;
  private wings: Title[] = [];
  /** Am Fadenkreuz */
  cry = { text: '', col: WHITE, t: 0, time: 0 };
  readonly ticks: Tick[] = [];
  /** Die Karte und was nach ihr kommt */
  card: (Hint & { t: number }) | null = null;
  private readonly cards: Hint[] = [];
  /** > 0: der Rausch ist eben gestiegen */
  levelT = 0;
  bonus = { points: 0, t: 0 };
  /** Der Punktestand, wie er dasteht: er läuft dem wirklichen hinterher */
  score = 0;
  /** Was zuletzt gerufen wurde, am Fadenkreuz oder im Ticker (für die Szenarien) */
  last = '';

  /**
   * Etwas Großes. Liefert false, wenn es beiläufig war und die Bühne besetzt ist.
   * instead: es tritt an die Stelle dessen, was im selben Augenblick angesagt wurde (das Vorzeichen vor die Nummer seiner Welle);
   * urgent: es duldet keinen Aufschub – wer gerade dort steht, muss gehen (dem Tod entronnen).
   */
  stage(text: string, time: number, opts: Partial<Pick<Title, 'look' | 'col' | 'over' | 'sub' | 'subCol' | 'slight'>> & { instead?: boolean; urgent?: boolean } = {}): boolean {
    const { instead, urgent, ...rest } = opts;
    const next: Title = { text, look: 'neon', col: WHITE, over: '', sub: '', subCol: WHITE, slight: false, t: 0, end: time, ...rest };
    const now = this.title;
    if (next.slight && ((now && !now.slight) || this.wings.length)) return false;
    if (instead && this.wings.length) this.wings.pop();
    if (!now || now.slight || urgent || (instead && now.t === 0)) this.title = next;
    else this.wings.push(next);
    return true;
  }

  /** Ändert die Zeile unter dem Titel, der zuletzt angesagt wurde */
  sub(text: string, col: RGB): void {
    const last = this.wings[this.wings.length - 1] ?? this.title;
    if (!last) return;
    last.sub = text;
    last.subCol = col;
  }

  /** Es geschieht einem selbst: am Fadenkreuz. weak: nur, wenn dort nicht schon etwas steht */
  shout(text: string, col: RGB, time: number, weak = false): void {
    if (weak && this.cry.t < this.cry.time) return;
    this.cry = { text, col, t: 0, time };
    this.last = text;
  }

  /** Nebenbei: eine Zeile im Ticker. Kommt dieselbe noch einmal, zählt sie mit, statt sich zu wiederholen. */
  tick(text: string, col: RGB, time = TICK_TIME): void {
    this.last = text;
    const same = this.ticks.find((k) => k.text === text && k.t < k.end - TICK_OUT);
    if (same) {
      same.n++;
      same.hit = same.t;
      same.end = same.t + time;
      return;
    }
    this.ticks.push({ text, col, n: 1, t: 0, end: time, hit: 0 });
    // wird es zu voll, geht die älteste
    const here = this.ticks.filter((k) => k.t < k.end - TICK_OUT);
    if (here.length > TICK_MAX) here[0].end = here[0].t + TICK_OUT;
  }

  /** Eine Erklärung: Titel in seiner Farbe, darunter, was es damit auf sich hat */
  hint(...hints: readonly Hint[]): void {
    this.cards.push(...hints);
  }

  level(): void {
    this.levelT = LEVEL_TIME;
  }

  award(points: number): void {
    // (folgt gleich der nächste Bonus, zählen sie zusammen)
    this.bonus = { points: points + (this.bonus.t > BONUS_TIME * 0.6 ? this.bonus.points : 0), t: BONUS_TIME };
  }

  /** Alles verstummt */
  hush(): void {
    this.title = this.card = null;
    this.wings.length = this.ticks.length = this.cards.length = 0;
    this.cry.t = this.cry.time;
    this.levelT = this.bonus.t = 0;
  }

  /** In die nächste Partie kommt mit, was eben noch im Ticker stand (im Turm: die Verstärkung, die man gerade gewählt hat) */
  inherit(prev: Notes, score: number): void {
    this.ticks.push(...prev.ticks);
    this.last = prev.last;
    this.score = score;
  }

  update(dt: number, score: number): void {
    // ---- Bühne
    const now = this.title;
    if (now) {
      now.t += dt;
      // (wer wartet, wartet nicht lange)
      if (this.wings.length) now.end = Math.min(now.end, Math.max(TITLE_SHORT, now.t + TITLE_OUT));
      if (now.t >= now.end) this.title = this.wings.shift() ?? null;
    }
    this.cry.t = Math.min(this.cry.time, this.cry.t + dt);
    // ---- Ticker
    for (const k of this.ticks) k.t += dt;
    for (let i = this.ticks.length - 1; i >= 0; i--) if (this.ticks[i].t >= this.ticks[i].end) this.ticks.splice(i, 1);
    // ---- Karte
    if (this.card && (this.card.t += dt) >= this.card.time) this.card = null;
    else if (!this.card && this.cards.length && !this.wings.length && (!this.title || this.title.t > TITLE_READ)) this.card = { ...this.cards.shift()!, t: 0 };
    this.levelT = Math.max(0, this.levelT - dt);
    this.bonus.t = Math.max(0, this.bonus.t - dt);
    this.score = Math.abs(score - this.score) < 1.5 ? score : damp(this.score, score, 11, dt);
  }
}
