// Seltene Kerne fürs klassische Arsenal: das Gegenstück zu den Kernen des Relikts. Es gibt sie nur im Turm, hinter verschlossenen Türen und von denen, die
// man befreit hat. Jeden einmal, und er bleibt bis aufs Dach. Sie machen keine Waffe stärker, sondern belohnen das Töten.
import { zuendet } from '../../klang/turm';
import { BURN_TIME, S_DYING } from '../common';
import { CORES, type CoreKind } from '../data/arms';
import type { Enemy } from '../entities';
import type { Game } from '../game';

/** Bei jedem wievielten Kill sie zünden */
const ALLE = { arc: 6, blast: 8, burn: 7 } as const;
/** So viel schneller lädt man, so viel mehr Munition fällt, so viel tiefer schneidet die Machete */
export const LAEDT = 1.33,
  BEUTE = 1.34,
  SCHNITT = 1.5;
const BLITZE = 3,
  BLITZ_WEIT = 7,
  KNALL = 2.5,
  BRAND = 2.7;

/** Was im Bild steht, wenn man einen findet */
export const SELTEN: Record<CoreKind, string> = {
  arc: 'EVERY 6TH KILL STRIKES THE NEXT THREE',
  blast: 'EVERY 8TH KILL EXPLODES',
  burn: 'EVERY 7TH KILL SETS THE OTHERS ON FIRE',
  plasma: 'YOU RELOAD A THIRD FASTER',
  lead: 'THE DEAD DROP A THIRD MORE AMMO',
  saw: 'YOUR MACHETE CUTS HALF AGAIN AS DEEP',
};

export class Kerne {
  readonly list: CoreKind[] = [];
  /** so oft hat einer gezündet (für die Auswertung) */
  gezuendet = 0;
  private kills = 0;
  /** (was ein Kern tötet, zählt nicht: sonst zündete er sich selbst) */
  private zuendet = false;
  private gleich: { art: keyof typeof ALLE; x: number; y: number; z: number; t: number }[] = [];

  constructor(private readonly g: Game) {}

  has(k: CoreKind): boolean {
    return this.list.includes(k);
  }

  nimm(k: CoreKind, still = false): void {
    if (this.has(k)) return;
    this.list.push(k);
    if (still) return;
    const { g } = this;
    const { name, col } = CORES[k];
    g.notes.stage(name + ' CORE', 3.4, { look: 'glow', col, over: 'A RARE FIND', sub: SELTEN[k], subCol: col });
    g.screenFlash = Math.max(g.screenFlash, 0.14);
    g.parts.burst(g.x, g.y + 0.5, g.z, 26, col, 3.5, 0.8, 0.05, 2);
    g.flashes.push({ x: g.x, y: g.y + 0.7, z: g.z, radius: 7, col, t: 0, life: 0.45, ball: 0 });
    g.sfx.corePickup();
  }

  /** Der Spieler hat einen erlegt */
  kill(e: Enemy): void {
    if (!this.list.length || this.zuendet || e.type === 'lord') return;
    this.kills++;
    for (const art of ['arc', 'blast', 'burn'] as const) if (this.has(art) && this.kills % ALLE[art] === 0) this.gleich.push({ art, x: e.x, y: e.y + e.def.fly + e.def.h * 0.5, z: e.z, t: 0.07 });
  }

  update(dt: number): void {
    if (!this.gleich.length) return;
    const faellig = this.gleich.filter((z) => (z.t -= dt) <= 0);
    if (!faellig.length) return;
    this.gleich = this.gleich.filter((z) => z.t > 0);
    this.zuendet = true;
    for (const z of faellig) this.los(z);
    this.zuendet = false;
  }

  private los({ art, x, y, z }: { art: keyof typeof ALLE; x: number; y: number; z: number }): void {
    const { g } = this;
    this.gezuendet++;
    const { col } = CORES[art];
    g.sfx.play(zuendet, g.volAt(x, z));
    if (art === 'blast') {
      g.explode(x, Math.max(0.5, y), z, KNALL, 4 + 0.35 * g.wave, 6);
      return;
    }
    const weit = (e: Enemy): number => Math.hypot(e.x - x, e.z - z);
    const nah = g.enemies.filter((e) => e.state !== S_DYING && g.solidFoe(e) && weit(e) < (art === 'arc' ? BLITZ_WEIT : BRAND));
    if (art === 'burn') {
      for (const e of nah) e.burn = Math.max(e.burn, BURN_TIME);
      g.rings.push({ x, z, radius: BRAND, col, t: 0, life: 0.4, glow: 1 });
      g.parts.burst(x, 0.6, z, 30, col, 4, 0.7, 0.045, 1);
      return;
    }
    nah.sort((a, b) => weit(a) - weit(b));
    for (const e of nah.slice(0, BLITZE)) {
      const h = e.y + e.def.fly + e.def.h * 0.55;
      g.arcs.push({ pts: [x, y, z, e.x, h, e.z], t: 0, life: 0.26 });
      g.damage(e, 3 + 0.3 * g.wave, 0, 0, e.x, h, e.z, true);
    }
  }
}
