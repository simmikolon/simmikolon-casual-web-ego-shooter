// Das Gesicht eines Spiels: wie es heißt und was in Titel, Menüs, Anzeige und Radar nur dort steht. Es gibt zwei:
// arena.ts und tower.ts. Der Rest – Leben, Punkte, Fadenkreuz, Menüs, Einblendungen – ist beiden gemeinsam (hud.ts)
// und fragt hier nach, wo sie sich unterscheiden. Das Gegenstück im Spielablauf sind die Regeln (game/rules/).
import type { Game } from '../game/game';
import type { Renderer, RGB } from '../gfx/renderer';
import type { Ui } from '../hud';

/** Ein Bild der Anzeige: W, H, cx sind schon um den Rahmen des Helms verkleinert */
export interface Frame {
  r: Renderer;
  g: Game;
  ui: Ui;
  W: number;
  H: number;
  cx: number;
}

/** So weit rückt etwas: nach rechts von der Bildmitte aus gerechnet (statt vom linken Rand), und nach unten */
export type Shift = { fromMid: number; y: number };

/** Beschriftung, Wert – und dessen Farbe */
export type Pair = readonly [string, string, RGB?];

export interface Face {
  // ---- Titel und Menüs
  /** Zeile „Modus“ im Hauptmenü: Name, Farbe und der Satz dazu */
  name: string;
  col: RGB;
  about: string;
  /** Titelbild: Schriftzug mit seinen zwei Farben, darunter die Unterzeile */
  title: string;
  titleCol: [RGB, RGB];
  motto: string;
  /** Titelbild: steht die Fußzeile auf einer eigenen Tafel? (wo der Hintergrund sie sonst schluckt) */
  plate: boolean;
  /** Kniffe, die im Titel reihum unter der Steuerung stehen */
  tips(ui: Ui): [string, RGB][];
  /** Was man auswählt, um zu beginnen – und wie die Zeile dazu nach dem Ende heißt */
  level: string;
  from: string;
  /** Karte im Titel: ihr Reiter, und was unter dem Namen steht, wenn schon gespielt wurde (sonst null) */
  tab(ui: Ui): string;
  record(ui: Ui): Pair[] | null;
  /** Der Name der Auswahl nach dem Ende */
  picked(ui: Ui): string;

  // ---- Segen
  /** Karte in der Pause: ihr Reiter, und woher man sie bekommt, solange man keine hat */
  perks: string;
  perksFrom: string;
  /** Die Wahl: Schriftzug (Oberkante, Größe, Farbe seiner Kante) und die Zeile, die sagt, woher sie kommt */
  choice(g: Game): { title: string; y: number; scale: number; edge: RGB; why: [string, RGB][] };

  // ---- Ergebnis
  /** Wie weit man gekommen ist */
  reached(g: Game): Pair;
  /** Lässt sich das Spiel gewinnen: die Zeile auf der Karte und die Farben */
  won: ((g: Game) => { line: string; col: RGB; edge: RGB }) | null;

  /** Jedes Bild im Titel: was sich schon vorab zeichnen lässt */
  prepare?(): void;

  // ---- im Spiel
  /** Was die zweite Taste bewirkt */
  alt: string;
  /** Gibt es Rausch, Kerne, Entladung und Sonderwaffen? (Steuerung und Ergebnis nennen sie nur dann) */
  rausch: boolean;
  /** Was der Spieler in Händen hält, und die Anzeigen dazu (unten rechts) */
  weapon(f: Frame): void;
  arsenal(f: Frame): void;
  /** Steht dort, wo sonst das Leben steht, eine Waffe im Bild: so weit rücken Leben und Sprung (sonst null) */
  vitals?(f: Frame): { life: Shift; dash: Shift } | null;
  /** Oben links unter den Punkten: worauf man hinarbeitet. Liefert, wo darunter die Reihe der Segen beginnt. */
  gauge(f: Frame): number;
  /** Oben in der Mitte: wo man gerade ist ... */
  where(g: Game): string;
  /** ... und darunter, was ansteht. Liefert die Zeile, in der Weiteres Platz hat (Fallgitter, Eissiegel). */
  status(f: Frame): number;
  /** Auf dem Radar, unter Gegnern und Beute: wo es herkommt, wo es hingeht (cx, cy: seine Mitte) */
  radar(f: Frame, cx: number, cy: number): void;
}
