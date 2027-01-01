// Steintüren (Nebelklamm): sie fahren in den Sturz, sobald sich der Spieler oder die Brut nähert,
// und fallen wieder zu, wenn eine Weile niemand mehr davorsteht. Zu versperren sie Weg, Schuss und
// Blick. Die Türen selbst (Lage, offen/zu, Stand) hält die Arena (A.doors).
import type { Door } from '../arena';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { DUST, S_DYING, WHITE } from '../common';
import { gateVol } from './gates';

/** So nah muss man ihnen kommen (längs und quer zum Durchgang) – die Brut etwas näher */
const DOOR_NEAR = 3.1,
  DOOR_NEAR_FOE = 2.3,
  DOOR_SIDE = 0.8;
/**
 * ... so schnell fahren sie auf und fallen wieder zu, ab dieser Höhe (0..1) passt man hindurch, so
 * lange warten sie auf Nachzügler, und so viel von ihnen ragt offen noch aus dem Sturz
 */
const DOOR_RISE = 0.34,
  DOOR_FALL = 0.5,
  DOOR_PASS = 0.5,
  DOOR_HOLD = 0.9,
  DOOR_REST = 0.1;
const DOOR_RUNE: RGB = [1, 0.66, 0.24];

const tmpL: [number, number, number] = [1, 1, 1];

export class Doors {
  /** wie oft sich eine Tür geöffnet hat (für die Auswertung) */
  opens = 0;

  constructor(private readonly g: Game) {}

  /** Steht jemand an (x,z) vor dieser Tür – höchstens `reach` davor oder dahinter, und nicht hinter der Mauer daneben? */
  at(d: Door, x: number, z: number, reach: number): boolean {
    const along = d.axis === 0 ? x - d.x : z - d.z,
      across = d.axis === 0 ? z - d.z : x - d.x;
    if (Math.abs(along) >= reach || Math.abs(across) >= d.half + DOOR_SIDE) return false;
    if (Math.abs(along) < 0.75) return true;
    // freie Bahn bis vor die Schwelle? Sonst steht er nur im Gang nebenan
    const s = (along > 0 ? 1 : -1) * 0.7;
    const tx = d.axis === 0 ? d.x + s : d.x,
      tz = d.axis === 0 ? d.z : d.z + s;
    return this.g.arena.los(x, z, tx, tz, this.g.arena.shot);
  }

  update(dt: number): void {
    const g = this.g;
    const A = g.arena;
    for (const d of A.doors) {
      let near = !g.dead && this.at(d, g.x, g.z, DOOR_NEAR);
      if (!near) {
        for (const e of g.enemies) {
          // Schemen gehen durch die Mauer, der Fürst passt nicht hindurch
          if (e.state === S_DYING || e.type === 'wraith' || e.type === 'lord') continue;
          if (Math.abs(e.x - d.x) > 4 || Math.abs(e.z - d.z) > 4) continue;
          if (this.at(d, e.x, e.z, DOOR_NEAR_FOE)) {
            near = true;
            break;
          }
        }
      }
      if (near) {
        d.hold = DOOR_HOLD;
        if (d.pos < 1 && d.moving <= 0) {
          if (d.moving === 0 && d.pos <= 0) {
            this.opens++;
            const dist = Math.hypot(d.x - g.x, d.z - g.z);
            if (dist < 20) g.sfx.doorOpen(gateVol(dist));
            if (dist < 6 && !g.turm) g.learn('tuer');
          }
          d.moving = 1;
        }
      } else if (d.pos > 0 && d.moving === 0) {
        d.hold -= dt;
        if (d.hold <= 0) d.moving = -1;
      }
      if (d.moving > 0) {
        d.pos = Math.min(1, d.pos + dt / DOOR_RISE);
        if (d.shut && d.pos >= DOOR_PASS) {
          A.setDoor(d, false);
          g.flowT = 0;
        }
        if (d.pos >= 1) d.moving = 0;
      } else if (d.moving < 0) {
        d.pos = Math.max(0, d.pos - dt / DOOR_FALL);
        if (!d.shut && d.pos < DOOR_PASS) A.setDoor(d, true);
        if (d.pos <= 0) {
          d.moving = 0;
          const dist = Math.hypot(d.x - g.x, d.z - g.z);
          if (dist < 20) {
            g.sfx.doorShut(gateVol(dist));
            // Staub rieselt von der Schwelle
            for (let i = 0; i < 6; i++) {
              const o = rand(-d.half, d.half);
              g.parts.spawn(d.axis === 0 ? d.x : d.x + o, A.groundAt(d.x, d.z) + 0.05, d.axis === 0 ? d.z + o : d.z, rand(-0.5, 0.5), rand(0.2, 0.9), rand(-0.5, 0.5), rand(0.3, 0.5), 0.04, DUST, 3, 0);
            }
          }
        }
      }
    }
  }

  /** Zeichnet die Türen: eine Steinplatte quer im Durchgang, die nach oben in den Sturz fährt; ihre Rune glüht. */
  draw(r: Renderer, cam: Camera, time: number): void {
    if (this.g.turm) {
      this.g.turm.tueren(r, cam);
      return;
    }
    const A = this.g.arena;
    const L = r.lights;
    const tintOf = A.def.doorCol;
    const dk = this.g.dark;
    for (const d of A.doors) {
      const dist = Math.hypot(d.x - cam.x, d.z - cam.z);
      if (dist > 48) continue;
      const rect = r.prop('kl_tuer', dist, 1),
        rune = r.prop('kl_tuerrune', dist, 0.5);
      if (!rect || !rune) continue;
      // Bildpunkte je Schritt: von fern das halb so große Bild
      const P = rect.w,
        Q = rune.w;
      const top = d.height;
      const base = A.groundAt(d.x, d.z);
      const raise = d.pos * (top - DOOR_REST);
      // von der Seite beleuchtet, auf der der Betrachter steht
      const side = (d.axis === 0 ? cam.x - d.x : cam.z - d.z) >= 0 ? 1 : -1;
      const col = tintOf ? tintOf(d.x, d.z) : DOOR_RUNE;
      // die Rune pulsiert träge; fährt die Tür, flammt sie auf
      const pulse = (0.62 + 0.2 * Math.sin(time * 2.1 + d.x * 1.7 + d.z)) * (1 - 0.3 * dk) + (d.moving !== 0 ? 0.5 : 0);
      const rc: RGB = [col[0] * pulse, col[1] * pulse, col[2] * pulse];
      const n = d.cells.length;
      for (let k = 0; k < n; k++) {
        const i = d.cells[k];
        const cx = i % A.w,
          cz = (i / A.w) | 0;
        // zweiflüglig: die rechte Hälfte ist das Spiegelbild der linken
        const flip = n > 1 && k >= n / 2;
        if (d.axis === 0) {
          L.sample(cx + 0.5 + side * 0.45, base + 0.9, cz + 0.5, tmpL, 0.07);
          const a = flip ? cz + 1 : cz,
            b = flip ? cz : cz + 1;
          r.world.wallQuad(rect, cx + 0.5, a, cx + 0.5, b, base + raise, base + top, 0, raise * P, P, top * P, tmpL);
        } else {
          L.sample(cx + 0.5, base + 0.9, cz + 0.5 + side * 0.45, tmpL, 0.07);
          const a = flip ? cx + 1 : cx,
            b = flip ? cx : cx + 1;
          r.world.wallQuad(rect, a, cz + 0.5, b, cz + 0.5, base + raise, base + top, 0, raise * P, P, top * P, tmpL);
        }
      }
      // die Rune sitzt in der Mitte der Platte, auf beiden Seiten, und fährt mit ihr hoch
      const ry0 = base + raise + 0.78,
        ry1 = Math.min(base + top, ry0 + 0.5);
      if (ry1 - ry0 > 0.03) {
        const cut = Q - (ry1 - ry0) * 2 * Q;
        for (const off of [-0.02, 0.02]) {
          if (d.axis === 0) r.world.wallQuad(rune, d.x + off, d.z - 0.25, d.x + off, d.z + 0.25, ry0, ry1, 0, cut, Q, Q, WHITE, rc, 1);
          else r.world.wallQuad(rune, d.x - 0.25, d.z + off, d.x + 0.25, d.z + off, ry0, ry1, 0, cut, Q, Q, WHITE, rc, 1);
        }
      }
    }
  }
}
