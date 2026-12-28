// Was der Rausch aus den Waffen macht. Er gehört dem Spieler, nicht der Waffe: Wer wechselt, bleibt heiß. Vier Stufen
// (data/arms.ts, STAGES), und jede fügt etwas hinzu:
//
//   kalt        wie gezeichnet – nur geladen wird in der Gruft schneller als im Turm, denn hier steht man nie in Deckung
//   heiß        feuert und lädt schneller
//   doppelt     Pistole und Maschinenpistole: eine zweite in die linke Hand; die Flinte schießt doppelt. Die Entladung ist bereit.
//   überladen   jede Kugel fliegt durch alles, was in ihrer Bahn steht
//
// Wie der Rausch steigt und fällt, führt Game (addHeat, simmer); die Waffen fragen in jedem Bild, was gerade gilt (Terms).
import { HOT_LEVEL, TWIN_LEVEL } from '../data/arms';
import type { Game } from '../game';
import type { Terms, Trigger } from './arsenal';
import type { Weapon } from './belt';

/** Je Stufe: so viel schneller folgt Schuss auf Schuss, so viel schneller wird geladen (gegenüber dem Turm) */
const PACE = { cold: 1, hot: 1.2, over: 1.4 };
const LOADS = { cold: 1.45, hot: 1.8, over: 2.2 };

export class Rage implements Terms {
  /**
   * Gegner der Gruft halten weniger aus als die Bande im Turm, dafür kommen sie zu Dutzenden: Ein Schuss der Pistole fällt einen
   * Ghul (3 Leben), die Flinte wirkt ganz nah etwa wie sechs davon.
   */
  readonly damage = { fuenfzig: 0.6, kaliber12: 0.75, neun: 0.5 };
  /** Gehalten so schnell wie geklickt: sonst wäre langsamer, wer mit Auto-Feuer oder auf dem Handy spielt */
  readonly trigger: Trigger = { click: 0.25, hold: 0.25, click2: 0.14, hold2: 0.14 };
  readonly pins = false;
  readonly endless = 'fuenfzig';

  constructor(private readonly g: Game) {}

  private by(steps: typeof PACE): number {
    const { level } = this.g;
    return level >= HOT_LEVEL ? steps.over : level > 1 ? steps.hot : steps.cold;
  }

  get pace(): number {
    return this.by(PACE);
  }

  get loads(): number {
    return this.by(LOADS);
  }

  get twin(): boolean {
    return this.g.level >= TWIN_LEVEL;
  }

  get through(): boolean {
    return this.g.level >= HOT_LEVEL;
  }

  /** Eine zweite findet man hier nicht, die leiht der Rausch */
  wants(w: Weapon): boolean {
    return !w.owned;
  }
}
