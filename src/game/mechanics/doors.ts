// Steintüren (Nebelklamm): sie fahren in den Sturz, sobald sich der Spieler oder die Brut nähert,
// und fallen wieder zu, wenn eine Weile niemand mehr davorsteht. Zu versperren sie Weg, Schuss und
// Blick. Die Türen selbst (Lage, offen/zu, Stand) hält die Arena (A.doors).
//
// Im Turm (ArenaDef.doorSlide) sind es Schiebetüren aus Stahl: ihre Flügel fahren zur Seite in die Wand,
// über ihnen sitzt ein Statuslicht – und eine verriegelte (Door.locked) öffnet sich für niemanden. Bürotüren
// (ArenaDef.doorLook) sind aus Holz und schwingen auf: jeder Flügel dreht sich um sein Band und legt sich in die
// Laibung – die Wand ist eine Zelle dick, da ragt er nirgends in den Raum.
import type { Door } from '../arena';
import type { DoorLook } from '../arena-def';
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
/** Statuslicht einer verriegelten Schiebetür */
const DOOR_LOCKED: RGB = [1, 0.14, 0.1];
/** Türen im Turm, wenn die Etage nichts anderes sagt: Schiebetüren aus Stahl */
const STEEL_LOOK: DoorLook = { sprite: 'twdoor', swing: false, lamp: true };
/** Dicke eines Türblatts, und so weit bleibt es offen von der Laibung weg */
const LEAF = 0.07,
  LEAF_REST = 0.05;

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
    const slide = A.def.doorSlide === true;
    for (const d of A.doors) {
      let near = !d.locked && !g.dead && this.at(d, g.x, g.z, DOOR_NEAR);
      if (!near && !d.locked) {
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
            if (dist < 20) {
              if (this.look(d).swing) g.sfx.latch(gateVol(dist), true);
              else if (slide) g.sfx.slide(gateVol(dist), true);
              else g.sfx.doorOpen(gateVol(dist));
            }
            if (dist < 6 && !slide) g.learn('tuer');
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
          if (dist < 20 && this.look(d).swing) g.sfx.latch(gateVol(dist), false);
          else if (dist < 20 && slide) g.sfx.slide(gateVol(dist), false);
          else if (dist < 20) {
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

  /** So sieht diese Tür aus (nur im Turm von Belang) */
  private look(d: Door): DoorLook {
    return this.g.arena.def.doorLook?.(d.x, d.z) ?? STEEL_LOOK;
  }

  /** Zeichnet die Türen: eine Steinplatte quer im Durchgang, die nach oben in den Sturz fährt; ihre Rune glüht. */
  draw(r: Renderer, cam: Camera, time: number): void {
    const A = this.g.arena;
    const L = r.lights;
    const slide = A.def.doorSlide === true;
    const rect = r.rects.door,
      rune = slide ? r.rects.twdoorlamp : r.rects.doorrune;
    const tintOf = A.def.doorCol;
    const dk = this.g.dark;
    for (const d of A.doors) {
      const dist = Math.hypot(d.x - cam.x, d.z - cam.z);
      if (dist > 48) continue;
      if (slide) {
        const look = this.look(d);
        const side = (d.axis === 0 ? cam.x - d.x : cam.z - d.z) >= 0 ? 1 : -1;
        if (look.whole) this.drawWhole(r, d, r.rects[look.sprite], side);
        else if (look.swing) this.drawSwing(r, d, r.rects[look.sprite], side);
        else this.drawSlide(r, d, r.rects[look.sprite], side);
        if (look.lamp) this.drawLamp(r, d, rune, d.locked ? DOOR_LOCKED : tintOf ? tintOf(d.x, d.z) : DOOR_RUNE, time);
        continue;
      }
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
          r.world.wallQuad(rect, cx + 0.5, a, cx + 0.5, b, base + raise, base + top, 0, raise * 32, 32, top * 32, tmpL);
        } else {
          L.sample(cx + 0.5, base + 0.9, cz + 0.5 + side * 0.45, tmpL, 0.07);
          const a = flip ? cx + 1 : cx,
            b = flip ? cx : cx + 1;
          r.world.wallQuad(rect, a, cz + 0.5, b, cz + 0.5, base + raise, base + top, 0, raise * 32, 32, top * 32, tmpL);
        }
      }
      // die Rune sitzt in der Mitte der Platte, auf beiden Seiten, und fährt mit ihr hoch
      const ry0 = base + raise + 0.78,
        ry1 = Math.min(base + top, ry0 + 0.5);
      if (ry1 - ry0 > 0.03) {
        const cut = 16 - (ry1 - ry0) * 32;
        for (const off of [-0.02, 0.02]) {
          if (d.axis === 0) r.world.wallQuad(rune, d.x + off, d.z - 0.25, d.x + off, d.z + 0.25, ry0, ry1, 0, cut, 16, 16, WHITE, rc, 1);
          else r.world.wallQuad(rune, d.x - 0.25, d.z + off, d.x + 0.25, d.z + off, ry0, ry1, 0, cut, 16, 16, WHITE, rc, 1);
        }
      }
    }
  }

  /**
   * Eine Bürotür: jeder Flügel hängt an der Laibung (bei zweien die äußeren Kanten) und schwingt mit d.pos um
   * einen rechten Winkel auf, bis er an ihr anliegt. Er sitzt bündig auf der Westseite bzw. Nordseite der Wand.
   */
  private drawSwing(r: Renderer, d: Door, rect: Renderer['rects'][string], side: number): void {
    const A = this.g.arena;
    const L = r.lights;
    const base = A.groundAt(d.x, d.z);
    const top = base + d.height;
    const n = d.cells.length;
    // sanft anlaufen und ausschwingen
    const e = d.pos * d.pos * (3 - 2 * d.pos);
    const ang = e * Math.PI * 0.5;
    const cs = Math.cos(ang),
      sn = Math.sin(ang);
    for (let k = 0; k < n; k++) {
      const i = d.cells[k];
      const cx = i % A.w,
        cz = (i / A.w) | 0;
      // die linke Hälfte hängt links, die rechte (ihr Spiegelbild) rechts
      const right = n > 1 && k >= n / 2;
      const s = right ? -1 : 1;
      if (d.axis === 0) L.sample(cx + 0.5 + side * 0.5, base + 0.9, cz + 0.5, tmpL, 0.07);
      else L.sample(cx + 0.5, base + 0.9, cz + 0.5 + side * 0.5, tmpL, 0.07);
      // Band (h) und freie Kante (f), längs (a: durch die Tür) und quer (b) zum Durchgang
      const hb = right ? 1 - LEAF_REST * e : LEAF_REST * e,
        ha = 0.03;
      const len = 1 - 0.02;
      const fa = ha + sn * len,
        fb = hb + s * cs * len;
      // das Blatt hat zwei Seiten und an der freien Kante eine Stirn
      const oa = cs * LEAF,
        ob = -s * sn * LEAF;
      const quad = (a0: number, b0: number, a1: number, b1: number, u0: number, u1: number): void => {
        if (d.axis === 0) r.world.wallQuad(rect, cx + a0, cz + b0, cx + a1, cz + b1, base, top, u0, 0, u1, rect.h, tmpL);
        else r.world.wallQuad(rect, cx + b0, cz + a0, cx + b1, cz + a1, base, top, u0, 0, u1, rect.h, tmpL);
      };
      quad(ha, hb, fa, fb, 0, rect.w);
      quad(ha + oa, hb - ob, fa + oa, fb - ob, 0, rect.w);
      quad(fa, fb, fa + oa, fb - ob, rect.w - 2, rect.w - 1);
    }
  }

  /** Ein Tor aus zwei Hälften, die zusammen ein Bild zeigen: sie fahren auseinander, jede in ihre Seite der Wand. */
  private drawWhole(r: Renderer, d: Door, rect: Renderer['rects'][string], side: number): void {
    const base = this.g.arena.groundAt(d.x, d.z);
    const n = d.cells.length;
    const half = rect.w / 2;
    // schwer: es läuft langsam an und bremst ab
    const go = d.pos * d.pos * (3 - 2 * d.pos) * (1 - DOOR_REST * 0.6) * half;
    const px = rect.w / n;
    // (von welcher Seite man auch davorsteht: Schrift läuft von links nach rechts)
    const m = d.axis === 0 ? -side : side;
    for (const right of [false, true]) {
      // (Zelle für Zelle, damit das Licht über die Fläche wandert)
      for (let k = 0; k < n / 2; k++) {
        const u0 = right ? half + k * px : Math.max(go, k * px),
          u1 = right ? Math.min(rect.w - go, half + (k + 1) * px) : (k + 1) * px;
        if (u1 <= u0) continue;
        const o = right ? go : -go;
        const a = ((u0 + o) / rect.w - 0.5) * 2 * d.half * m,
          b = ((u1 + o) / rect.w - 0.5) * 2 * d.half * m;
        const off = side * 0.3;
        if (d.axis === 0) {
          r.lights.sample(d.x + side * 0.9, base + 1, d.z + (a + b) / 2, tmpL, 0.07);
          r.world.wallQuad(rect, d.x + off, d.z + a, d.x + off, d.z + b, base, base + d.height, u0, 0, u1, rect.h, tmpL);
        } else {
          r.lights.sample(d.x + (a + b) / 2, base + 1, d.z + side * 0.9, tmpL, 0.07);
          r.world.wallQuad(rect, d.x + a, d.z + off, d.x + b, d.z + off, base, base + d.height, u0, 0, u1, rect.h, tmpL);
        }
      }
    }
  }

  /** Eine Schiebetür im Turm: zwei Flügel aus Stahl, die zur Seite in die Wand fahren (ein einzelner Flügel fährt nach links). */
  private drawSlide(r: Renderer, d: Door, rect: Renderer['rects'][string], side: number): void {
    const A = this.g.arena;
    const L = r.lights;
    const top = d.height;
    const base = A.groundAt(d.x, d.z);
    const n = d.cells.length;
    // so viel vom Flügel steht noch im Durchgang
    const show = 1 - d.pos * (1 - DOOR_REST);
    for (let k = 0; k < n; k++) {
      const i = d.cells[k];
      const cx = i % A.w,
        cz = (i / A.w) | 0;
      // die linke Hälfte fährt nach links, die rechte (ihr Spiegelbild) nach rechts
      const right = n > 1 && k >= n / 2;
      const u0 = (1 - show) * 32;
      if (d.axis === 0) {
        L.sample(cx + 0.5 + side * 0.45, base + 0.9, cz + 0.5, tmpL, 0.07);
        const a = right ? cz + 1 : cz,
          b = right ? cz + 1 - show : cz + show;
        r.world.wallQuad(rect, cx + 0.5, a, cx + 0.5, b, base, base + top, u0, 0, 32, top * 32, tmpL);
      } else {
        L.sample(cx + 0.5, base + 0.9, cz + 0.5 + side * 0.45, tmpL, 0.07);
        const a = right ? cx + 1 : cx,
          b = right ? cx + 1 - show : cx + show;
        r.world.wallQuad(rect, a, cz + 0.5, b, cz + 0.5, base, base + top, u0, 0, 32, top * 32, tmpL);
      }
    }
  }

  /** Das Statuslicht: ein schmales Feld mitten über der Tür, auf beiden Seiten des Sturzes; fährt sie, blinkt es. */
  private drawLamp(r: Renderer, d: Door, lamp: Renderer['rects'][string], col: RGB, time: number): void {
    const top = d.height;
    const base = this.g.arena.groundAt(d.x, d.z);
    const k = d.moving !== 0 ? 0.7 + 0.3 * Math.sin(time * 30) : 0.85 + 0.08 * Math.sin(time * 2.1 + d.x);
    const rc: RGB = [col[0] * k, col[1] * k, col[2] * k];
    const y0 = base + top + 0.03,
      y1 = y0 + 0.19;
    for (const off of [-0.52, 0.52]) {
      if (d.axis === 0) r.world.wallQuad(lamp, d.x + off, d.z - 0.14, d.x + off, d.z + 0.14, y0, y1, 2, 4, 14, 12, WHITE, rc, 1);
      else r.world.wallQuad(lamp, d.x - 0.14, d.z + off, d.x + 0.14, d.z + off, y0, y1, 2, 4, 14, 12, WHITE, rc, 1);
    }
  }
}
