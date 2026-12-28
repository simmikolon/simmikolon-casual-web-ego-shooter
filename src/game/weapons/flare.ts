// Mündungslicht der Arenen: was ein Schuss von der Umgebung zeigt. Es steht ein Stück vor dem Lauf und reicht weit –
// die Höfe sind offen und ihr Stein dunkel, da verpufft ein Licht, das in den hellen Fluren des Turms blendet (dort trägt
// es Gun.lights, siehe rules.feel).
//
// Von außen: MG, Uzis und Sonderwaffen melden jeden Schuss (fire), Game ruft settle und lights. Wie lange das
// Mündungsfeuer im Bild steht und wie weit man es hört, hängt weiter an gun.muzzle.
import type { WeaponKind } from '../data/arms';
import type { Game } from '../game';
import type { LightSet, RGB } from '../../gfx/renderer';
import { clamp } from '../../core/util';
import { EYE } from '../common';

/** Eine Art Schuss: wie hell, wie weit (Schritt), wie lange (s) – und in welcher Farbe (ohne: die des Laufs, also Rausch oder Kern) */
interface Kind {
  k: number;
  r: number;
  life: number;
  col?: RGB;
}
const FIRE: RGB = [1, 0.76, 0.42];
export const FLARES: Record<'mg' | 'heavy' | 'relikt' | 'adler' | 'keiler' | 'wespe' | Exclude<WeaponKind, 'chainsaw'>, Kind> = {
  mg: { k: 2.5, r: 11, life: 0.1 },
  // die schweren Kerne: langsamer, dafür satter
  heavy: { k: 2.9, r: 12, life: 0.16 },
  // das Relikt: in der Farbe, die in seiner Kammer leuchtet
  relikt: { k: 2.8, r: 12, life: 0.15 },
  // die Waffen des Turms (dort trägt Gun.lights das Licht)
  adler: { k: 2.8, r: 12, life: 0.15 },
  keiler: { k: 3.4, r: 13, life: 0.2 },
  wespe: { k: 2.3, r: 11, life: 0.1 },
  shotgun: { k: 3.4, r: 13, life: 0.2, col: FIRE },
  launcher: { k: 2.7, r: 11.5, life: 0.16, col: FIRE },
  plasma: { k: 1.9, r: 11, life: 0.28, col: [0.24, 1, 0.82] },
  rocket: { k: 3.4, r: 13, life: 0.3, col: FIRE },
};
/** So weit vor dem Auge steht es: es soll die Gegner zeigen, nicht den Boden vor den eigenen Füßen */
const AHEAD = 1.4;
/** Im Rausch fällt Schuss auf Schuss: dann hält es um so viel länger (s) und ist um so viel matter – es glüht durch, statt zu flackern */
const HOT_LIFE = 0.2,
  HOT_DIM = 0.25;

export class Flare {
  /** 1 = eben gefeuert, klingt ab */
  private on = 0;
  private kind: Kind = FLARES.mg;
  private col?: RGB;
  private lat = 0;
  private life = 0.1;
  private dim = 1;

  constructor(private readonly g: Game) {}

  /** Ein Schuss dieser Art; lat = seitlicher Versatz der Mündung, col: seine eigene Farbe */
  fire(kind: keyof typeof FLARES, lat: number, col?: RGB): void {
    const hot = kind === 'mg' || kind === 'wespe' ? this.g.heat : 0;
    this.kind = FLARES[kind];
    this.col = col ?? this.kind.col;
    this.on = 1;
    this.lat = lat;
    this.life = this.kind.life + HOT_LIFE * hot;
    this.dim = 1 - HOT_DIM * hot;
  }

  settle(dt: number): void {
    this.on = Math.max(0, this.on - dt / this.life);
  }

  lights(L: LightSet): void {
    if (this.on <= 0) return;
    const g = this.g;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    // dicht vor einer Mauer rückt es heran (dahinter bliebe sie dunkel) und wird matter: der Stein wirft es ja zurück
    const wall = g.arena.ray(g.x, g.z, fx, fz, 4, g.arena.wall);
    const at = Math.min(AHEAD, wall * 0.5);
    const c = this.col ?? g.gun.color;
    const k = this.on * this.kind.k * this.dim * (g.arena.def.flare ?? 1) * clamp(0.4 + wall * 0.2, 0.4, 1);
    L.add(g.x + fx * at - fz * this.lat, g.eyeY + EYE, g.z + fz * at + fx * this.lat, this.kind.r, c[0] * k, c[1] * k, c[2] * k);
  }
}
