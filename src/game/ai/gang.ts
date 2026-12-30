// Was von der Brut eine gezeichnete Figur ist (EnemyDef.drawn). Einmal je Bild rührt sich jede (Blick, Gang,
// Geräusche), und wer gefallen ist, bleibt als Körper eine Weile liegen. Wie das aussieht: draw/bande.ts.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { S_DYING } from '../common';
import { animate, fall, stir, type Body } from '../draw/bande';

export class Gang {
  /** die Gefallenen: sie bleiben eine Weile liegen (und was einem vorher schon abgefallen ist: ein Arm, ein Horn, eine Krone) */
  readonly bodies: Body[] = [];

  constructor(private readonly g: Game) {}

  /** Einmal je Bild, vor der Schleife über alle. */
  tick(dt: number): void {
    const g = this.g;
    for (const e of g.enemies) if (e.def.drawn && e.state !== S_DYING) animate(g, e, dt);
    if (this.bodies.length) stir(g, this.bodies, dt);
  }

  /** Einer ist gefallen: ab jetzt zeigt ihn das Bild als Toten. torn: dem Rippenmaul hat es die Brust zerrissen */
  falls(e: Enemy, torn = false): void {
    this.bodies.push(fall(this.g, e, torn));
  }
}
