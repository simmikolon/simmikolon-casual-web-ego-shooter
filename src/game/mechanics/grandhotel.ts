// Was sich im Grandhotel des Turms (Etage 2) bewegt. Wie im Erdgeschoss (foyer.ts) steht es als Requisite in der Karte
// (PropDef.role) und ist Kulisse:
//
//   spiegelkugel  dreht sich über der Grube des Casinos und wirft Lichtflecke über Boden, Stufen und Tische
//   kreuz         das Drehkreuz im Kessel eines Roulettetischs; außen läuft die Kugel gegen den Schwung
//   treibt        schwimmt auf dem Becken – sinkt sein Spiegel, sinkt es mit und liegt am Ende auf dem Grund
//
// Foyer ruft die Funktionen hier auf; es hält auch die Liste der Requisiten.
import type { Arena } from '../arena';
import type { PropDef } from '../arena-def';
import type { Renderer, RGB } from '../../gfx/renderer';
import { clamp } from '../../core/util';
import { WHITE } from '../common';

export const GRAND = new Set(['spiegelkugel', 'kreuz', 'treibt']);

/** Lichtflecke der Spiegelkugel: Zahl, Tempo (Bogenmaß je Sekunde), Farben */
const SPOTS = 54,
  TURN = 0.32;
const TINT: RGB[] = [
  [1, 0.94, 0.8],
  [1, 0.6, 0.78],
  [0.6, 0.92, 1],
  [1, 0.84, 0.5],
];
const tmpL: [number, number, number] = [1, 1, 1];

export function drawGrand(A: Arena, r: Renderer, p: PropDef, time: number, rx: number, rz: number, dist: number): void {
  const t = time + (p.phase ?? 0);
  if (p.role === 'spiegelkugel') {
    const rect = r.rects.e2kugel;
    const h = (p.w * rect.h) / rect.w;
    r.world.billboard(rect, rx, rz, p.x, p.y - h, p.z, p.w, h, WHITE, WHITE, 1, 0, 0.45);
    r.add.disc(rx, rz, p.x, p.y - h * 0.6, p.z, p.w * 0.9, 1, 0.95, 0.85, 0.16 + 0.05 * Math.sin(time * 9));
    const y0 = p.y - h * 0.6;
    for (let i = 0; i < SPOTS; i++) {
      // (Reihen von Spiegeln: jede strahlt in ihrem Winkel nach unten, alle drehen sich gemeinsam)
      const row = i % 6;
      const a = (i / SPOTS) * 6.2832 * 6 + row * 0.7 + time * TURN;
      const far = 1.2 + row * 1.75 + ((i * 7) % 5) * 0.16;
      const x = p.x + Math.cos(a) * far,
        z = p.z + Math.sin(a) * far;
      if (A.isSolid(x, z)) continue;
      const c = TINT[i & 3];
      const k = 0.42 * clamp(1.15 - far / 13, 0, 1) * (0.7 + 0.3 * Math.sin(time * 3 + i));
      if (y0 > A.groundAt(x, z)) r.add.floorDisc(x, A.groundAt(x, z) + 0.02, z, 0.2 + far * 0.026, c[0], c[1], c[2], k);
    }
  } else if (p.role === 'kreuz') {
    if (dist > 26) return;
    r.lights.sample(p.x, p.y + 0.4, p.z, tmpL, 0.5);
    r.decals.floorQuad(r.rects.e2kreuz, p.x, p.y, p.z, p.w, t * (p.rate ?? 1.1), tmpL, WHITE, 1, 0);
    // die Kugel kreist erst schnell am Rand, fällt dann nach innen und dreht sich mit
    const lap = (t * 0.12) % 1;
    const a = -t * 5 * (1 - lap * 0.8),
      q = p.w * (lap < 0.7 ? 0.47 : 0.47 - (lap - 0.7) * 0.4);
    r.add.disc(rx, rz, p.x + Math.cos(a) * q, p.y + 0.025, p.z + Math.sin(a) * q, 0.028, 1, 1, 0.94, 0.95);
  } else {
    const ground = A.groundAt(p.x, p.z);
    const wet = A.poolY - ground > 0.12;
    const rect = r.rects[p.sprite];
    const x = p.x + (wet ? 0.3 * Math.sin(t * 0.21) : 0),
      z = p.z + (wet ? 0.3 * Math.cos(t * 0.17) : 0);
    const y = wet ? A.poolY - 0.05 + 0.03 * Math.sin(t * 1.3) : ground;
    r.lights.sample(x, y + 0.3, z, tmpL, 0.6);
    r.world.billboard(rect, rx, rz, x, y, z, p.w, (p.w * rect.h) / rect.w, tmpL, WHITE, 1);
    if (wet) r.add.ring(x, y + 0.055, z, p.w * (0.4 + 0.5 * ((t * 0.4) % 1)), 0.7, 1, 1, 0.16 * (1 - ((t * 0.4) % 1)));
  }
}
