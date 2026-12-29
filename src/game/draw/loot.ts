// Die Beute (Game.pickups): Herzen, Kräfte, Lebenslichter, Kerne, Sonderwaffen, der Segen – und was davon über
// dem Altar kreist (orbit), bis der Spieler es holt.
//
// Von außen: Game.draw() ruft jede Funktion an ihrer Stelle; altarLoot sagt zuvor, was am Altar wartet – danach
// färbt sich auch der Kristall (lamps.ts). Was fällt und was der Spieler aufhebt, entscheidet Game.
import type { Pickup } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import { CANDLE, FROST, HEART_HEAL, SOUL, WHITE } from '../common';
import { CORES, WEAPONS } from '../data/arms';

/** Was über dem Altar wartet: ein Kern (altar), ein Segen (boon) */
export function altarLoot(g: Game): { altar: Pickup | null; boon: Pickup | null } {
  let altar: Pickup | null = null,
    boon: Pickup | null = null;
  for (const p of g.pickups) {
    if (!p.orbit) continue;
    if (p.kind === 'core') altar = p;
    else boon = p;
  }
  return { altar, boon };
}

/** Eines der kleinen Herzen aus dem Gnadenstoß (mercy.ts)? */
function small(p: Pickup): boolean {
  return p.heal !== undefined && p.heal < HEART_HEAL;
}

/** Jede Beute leuchtet in ihrer Farbe – der Kern am Altar nicht: für ihn leuchtet der Kristall. */
export function lootLights(g: Game, L: LightSet): void {
  for (const p of g.pickups) {
    if (p.kind === 'heart') {
      // (die kleinen aus dem Gnadenstoß kommen zu mehreren und dicht vor den Augen: zusammen so hell wie ein gewöhnliches)
      const k = small(p) ? 0.25 : 1;
      L.add(p.x, p.y + 0.22, p.z, 2.2, 0.9 * k, 0.15 * k, 0.3 * k);
    } else if (p.kind === 'over') L.add(p.x, p.y + 0.22, p.z, 3, 1.0, 0.8, 0.2);
    else if (p.kind === 'ward') L.add(p.x, p.y + 0.22, p.z, 3, 0.35, 0.6, 1.1);
    else if (p.kind === 'frost') L.add(p.x, p.y + 0.22, p.z, 3.2, 0.5, 0.85, 1.1);
    else if (p.kind === 'life') L.add(p.x, p.y + 0.3, p.z, 3.4, 1.1, 0.7, 0.25);
    else if (p.kind === 'boon') L.add(p.x, p.y + 0.25, p.z, 3.8, SOUL[0] * 1.2, SOUL[1] * 1.2, SOUL[2] * 1.2);
    else if (p.kind === 'vial') {
      const c = CORES[p.core].col;
      L.add(p.x, p.y + 0.22, p.z, 2.4, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6);
    } else if (p.kind === 'arm') {
      const c = WEAPONS[p.arm ?? 'shotgun'].col;
      L.add(p.x, p.y + 0.3, p.z, 4.2, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3);
    } else if (!p.orbit) {
      const c = CORES[p.core].col;
      L.add(p.x, p.y + 0.25, p.z, 3.6, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3);
    }
  }
}

/** Jedes nach seiner Art; Segen und Sonderwaffe stehen in ihrer Lichtsäule. */
export function drawLoot(g: Game, r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
  const A = g.arena;
  for (const p of g.pickups) {
    if (p.ttl < 3.5 && Math.floor(p.t * 8) & 1) continue; // blinkt vor dem Verschwinden
    const spin = Math.max(0.2, Math.abs(Math.cos(p.t * 3.2)));
    // in der Flut treibt die Beute oben
    const y = (p.orbit ? p.y : Math.max(p.y, g.flood.level + 0.06)) + (p.orbit ? 0 : Math.sin(p.t * 4) * 0.07);
    if (p.kind === 'heart') {
      // (die kleinen aus dem Gnadenstoß sind auch kleiner)
      const k = small(p) ? 0.72 : 1;
      r.world.billboard(r.rects.heart, rx, rz, p.x, y, p.z, (15 / 32) * spin * k, (13 / 32) * k, WHITE);
    }
    else if (p.kind === 'over') r.world.billboard(r.rects.over, rx, rz, p.x, y, p.z, (13 / 32) * 1.2 * spin, (15 / 32) * 1.2, WHITE);
    else if (p.kind === 'ward') r.world.billboard(r.rects.ward, rx, rz, p.x, y, p.z, (13 / 32) * 1.15 * spin, (15 / 32) * 1.15, WHITE);
    else if (p.kind === 'frost') {
      // der Eisstern dreht sich nicht, er funkelt
      const sz = (15 / 32) * (1.1 + 0.08 * Math.sin(p.t * 6));
      r.world.billboard(r.rects['frost' + (Math.floor(p.t * 5) & 1)], rx, rz, p.x, y, p.z, sz, sz, WHITE);
      r.add.disc(rx, rz, p.x, y + sz * 0.5, p.z, 0.45, FROST[0], FROST[1], FROST[2], 0.22 + 0.08 * Math.sin(p.t * 6));
    } else if (p.kind === 'life') {
      // die Kerze steht still, nur ihre Flamme flackert
      const w = (9 / 32) * 1.3;
      const pic = r.prop('candle' + (Math.floor(p.t * 9) & 1), Math.hypot(p.x - cam.x, p.z - cam.z), w);
      if (pic) r.world.billboard(pic, rx, rz, p.x, y, p.z, w, (15 / 32) * 1.3, WHITE);
      r.add.disc(rx, rz, p.x, y + 0.5, p.z, 0.42, CANDLE[0], CANDLE[1], CANDLE[2], 0.24 + 0.1 * Math.sin(p.t * 11));
    } else if (p.kind === 'boon') {
      // der Segen: ein Stern, der pulsiert – von überall her an seiner Lichtsäule zu erkennen
      const sz = (15 / 32) * (1.25 + 0.14 * Math.sin(p.t * 5));
      r.world.billboard(r.rects['boon' + (Math.floor(p.t * 6) & 1)], rx, rz, p.x, y, p.z, sz, sz, WHITE);
      r.add.disc(rx, rz, p.x, y + sz * 0.5, p.z, 0.55, SOUL[0], SOUL[1], SOUL[2], 0.32 + 0.12 * Math.sin(p.t * 5));
      if (p.orbit) {
        const k = 0.75 + 0.25 * Math.sin(time * 5 + 1);
        r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.14, SOUL[0], SOUL[1], SOUL[2], 0.1 * k);
        r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.04, SOUL[0], SOUL[1], SOUL[2], 0.34 * k);
      }
    } else if (p.kind === 'vial') {
      // Ampullen für das Relikt, in der Farbe seines Kerns
      const big = (p.mags ?? 1) > 2 ? 1.35 : 1.05;
      const w = (11 / 32) * big,
        h = (13 / 32) * big;
      const c = CORES[p.core].col;
      r.world.billboard(r.rects.vials, rx, rz, p.x, y, p.z, w * spin, h, WHITE);
      r.world.billboard(r.rects.vials_glass, rx, rz, p.x, y + h / 13, p.z, w * (9 / 11) * spin, h * (11 / 13), WHITE, c, 1, 0, 0.8);
      r.add.disc(rx, rz, p.x, y + h * 0.5, p.z, 0.36 * big, c[0], c[1], c[2], 0.2 + 0.06 * Math.sin(p.t * 5));
    } else if (p.kind === 'arm') {
      // Sonderwaffe: schwebt in ihrer Lichtsäule, von überall im Hof zu sehen
      const c = WEAPONS[p.arm ?? 'shotgun'].col;
      const rect = r.rects['wi_' + (p.arm ?? 'shotgun')];
      const w = rect.w / 42,
        h = rect.h / 42;
      const k = 0.75 + 0.25 * Math.sin(time * 5 + 2);
      r.world.billboard(rect, rx, rz, p.x, y - h * 0.5 + 0.12, p.z, w, h, WHITE);
      r.add.disc(rx, rz, p.x, y + 0.12, p.z, 0.75, c[0], c[1], c[2], 0.16 + 0.06 * k);
      r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.16, c[0], c[1], c[2], 0.1 * k);
      r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.045, c[0], c[1], c[2], 0.34 * k);
      r.add.ring(p.x, Math.max(A.groundAt(p.x, p.z), g.flood.level) + 0.03, p.z, 0.5 + 0.12 * Math.sin(p.t * 3), c[0], c[1], c[2], 0.5);
    } else {
      // Kerne drehen sich nicht, sie pulsieren – so bleibt das Symbol lesbar
      const c = CORES[p.core].col;
      const sz = (17 / 32) * (1.12 + 0.1 * Math.sin(p.t * 7));
      r.world.billboard(r.rects['core_' + p.core + (Math.floor(p.t * 6) & 1)], rx, rz, p.x, y, p.z, sz, sz, WHITE);
      r.add.disc(rx, rz, p.x, y + sz * 0.5, p.z, 0.5, c[0], c[1], c[2], 0.3 + 0.1 * Math.sin(p.t * 7));
    }
    if (!p.orbit) r.shadows.floorDisc(p.x, A.surfaceAt(p.x, p.z) + 0.01, p.z, 0.2, 0, 0, 0, 0.4);
  }
}

/** Lichtsäule über dem Altar, an dem ein Kern wartet: von überall im Hof zu sehen */
export function drawAltarBeam(g: Game, r: Renderer, cam: Camera, time: number, altar: Pickup): void {
  const A = g.arena;
  const c = CORES[altar.core].col;
  const al = g.altar;
  const k = 0.75 + 0.25 * Math.sin(time * 6);
  const ay = A.baseAt(al.x, al.z);
  r.add.beam(al.x, ay + 0.5, al.z, al.x, ay + 9, al.z, cam.x, cam.y, cam.z, 0.2, c[0], c[1], c[2], 0.1 * k);
  r.add.beam(al.x, ay + 0.5, al.z, al.x, ay + 9, al.z, cam.x, cam.y, cam.z, 0.05, c[0], c[1], c[2], 0.38 * k);
}
