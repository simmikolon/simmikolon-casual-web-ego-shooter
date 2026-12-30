// Mündungslicht: was ein Schuss von der Umgebung zeigt, in der Farbe, die in der Kammer des Relikts leuchtet. Es steht ein Stück
// vor dem Lauf und reicht weit – die Höfe sind offen und ihr Stein dunkel, da verpufft ein kleines Licht.
//
// Von außen: das Relikt meldet jeden Schuss (fire), Game ruft settle und lights. Wie weit man ihn hört, hängt an gun.muzzle.
import type { Game } from '../game';
import type { LightSet, RGB } from '../../gfx/renderer';
import { clamp } from '../../core/util';
import { EYE, WHITE } from '../common';

/** So hell ist es, so weit reicht es (Schritt), so lange steht es (s) */
const POWER = 2.8,
  REACH = 12,
  LIFE = 0.15;
/** So weit vor dem Auge steht es: es soll die Gegner zeigen, nicht den Boden vor den eigenen Füßen */
const AHEAD = 1.4;

export class Flare {
  /** 1 = eben gefeuert, klingt ab */
  private on = 0;
  private col: RGB = WHITE;
  private lat = 0;

  constructor(private readonly g: Game) {}

  /** Ein Schuss; lat = seitlicher Versatz der Mündung */
  fire(lat: number, col: RGB): void {
    this.on = 1;
    this.lat = lat;
    this.col = col;
  }

  settle(dt: number): void {
    this.on = Math.max(0, this.on - dt / LIFE);
  }

  /** So stark überstrahlt es (0..1), was in dieser Entfernung vor dem Auge steht */
  glare(d: number): number {
    return this.on * clamp(1.2 - d / 9, 0, 1);
  }

  lights(L: LightSet): void {
    if (this.on <= 0) return;
    const g = this.g;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    // dicht vor einer Mauer rückt es heran (dahinter bliebe sie dunkel) und wird matter: der Stein wirft es ja zurück
    const wall = g.arena.ray(g.x, g.z, fx, fz, 4, g.arena.wall);
    const at = Math.min(AHEAD, wall * 0.5);
    const c = this.col;
    const k = this.on * POWER * (g.arena.def.flare ?? 1) * clamp(0.4 + wall * 0.2, 0.4, 1);
    L.add(g.x + fx * at - fz * this.lat, g.eyeY + EYE, g.z + fz * at + fx * this.lat, REACH, c[0] * k, c[1] * k, c[2] * k);
  }
}
