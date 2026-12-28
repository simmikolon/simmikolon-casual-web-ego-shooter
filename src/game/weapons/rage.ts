// Was der Rausch aus den Waffen macht. Er gehört dem Spieler, nicht der Waffe: Wer wechselt, bleibt heiß. Vier Stufen
// (data/arms.ts, STAGES), und jede fügt etwas hinzu:
//
//   kalt        wie gezeichnet – nur geladen wird in der Gruft schneller als im Turm, denn hier steht man nie in Deckung
//   heiß        feuert und lädt schneller
//   doppelt     Pistole und Maschinenpistole: eine zweite in die linke Hand; die Flinte schießt doppelt. Die Entladung ist bereit.
//   überladen   trifft am härtesten, und jede Kugel fliegt durch alles, was in ihrer Bahn steht
//
// Wie der Rausch steigt und fällt, führt Game (addHeat, simmer); die Waffen fragen in jedem Bild, was gerade gilt (Terms).
import type { Sorte } from '../../art/waffen/munition';
import { HOT_LEVEL, TWIN_LEVEL } from '../data/arms';
import type { Game } from '../game';
import type { Terms, Trigger } from './arsenal';
import type { Weapon } from './belt';

/** kalt, heiß, doppelt, überladen */
type Steps = readonly [cold: number, hot: number, twin: number, over: number];
/**
 * So viel vom Schaden, den sie im Turm macht. Maß ist das alte Arsenal: Die MG machte kalt 3,6 Schaden in der Sekunde, die Uzis 9
 * bis 11, mit glühenden Läufen um die 15 – für diese Kurve sind die Wellen gemacht. Ein Ghul (3 Leben) braucht darum immer zwei
 * Schüsse der Pistole, auch überladen. Mit einem fällt er nur, wenn ein Kern nachhilft: Fiele er von selbst um, merkte man von
 * dem Kern nichts.
 */
const POWER: Record<Sorte, Steps> = {
  fuenfzig: [0.3, 0.3, 0.4, 0.5],
  // (doppelt und überladen feuert sie zweimal)
  kaliber12: [0.45, 0.45, 0.45, 0.55],
  neun: [0.26, 0.26, 0.26, 0.32],
};
/** So viel schneller folgt Schuss auf Schuss – ab „doppelt“ gar nicht mehr: Zwei Pistolen sollen nicht klingen wie eine MG, sie treffen härter */
const PACE: Steps = [1, 1.15, 1.15, 1.15];
/** ... und so viel schneller wird geladen (gegenüber dem Turm) */
const LOADS: Steps = [1.45, 1.8, 1.8, 2.2];

export class Rage implements Terms {
  /** Gehalten so schnell wie geklickt: sonst wäre langsamer, wer mit Auto-Feuer oder auf dem Handy spielt */
  readonly trigger: Trigger = { click: 0.32, hold: 0.32, click2: 0.27, hold2: 0.27 };
  readonly pins = false;
  readonly endless = 'fuenfzig';

  constructor(private readonly g: Game) {}

  private by(steps: Steps): number {
    const { level } = this.g;
    return steps[level >= HOT_LEVEL ? 3 : level >= TWIN_LEVEL ? 2 : level > 1 ? 1 : 0];
  }

  power(s: Sorte): number {
    return this.by(POWER[s]);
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

  get pierces(): boolean {
    return this.through;
  }

  get through(): boolean {
    return this.g.level >= HOT_LEVEL;
  }

  /** Eine zweite findet man hier nicht, die leiht der Rausch */
  wants(w: Weapon): boolean {
    return !w.owned;
  }
}
