// Was der Raketenwerfer verschießt. Eine Rakete verlässt das Rohr langsam, dann zündet ihr Motor, und sie wird immer schneller. Woran sie als
// Erstes stößt, daran geht sie hoch: Wer getroffen ist, bekommt die volle Ladung, wer danebensteht, umso weniger, je weiter er weg ist. Was
// überlebt, fliegt davon. Schilde bricht sie; den Spieler trifft sie nicht (so ist es bei allen Explosionen, die von ihm kommen).
//
// Von außen: das Arsenal feuert sie ab (fire) und rückt sie weiter (update), Rules ruft lights und draw. Wie etwas fliegt und trifft: flug.ts.
import { FLUG_RAKETE, raketeImFlug } from '../../art/waffen/arsenal/fund';
import { clamp, rand } from '../../core/util';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { away, WHITE } from '../common';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import { abschuss, type Bahn, beruehrt, rundum } from './flug';

/** Schritt je Sekunde beim Verlassen des Rohrs, so viel kommt je Sekunde dazu, schneller wird sie nicht; so lange (s) brennt sie höchstens */
const START = 9,
  SCHUB = 62,
  MOST = 32,
  LIFE = 2.2;
const DICK = 0.22;
/** So weit reicht die Explosion. Bis KERN trifft sie voll, am Rand bleibt noch RAND davon */
export const WEITE = 3.6;
const KERN = 1.3,
  RAND = 0.3;
/** ... und so viel der Ladung ist das für die, die nur danebenstehen; so stark wirft es sie zurück */
const DRUCK = 0.55,
  WURF = 7;
const FEUER: RGB = [1, 0.62, 0.2];

interface Rakete extends Bahn {
  t: number;
  /** Tempo, zurückgelegter Weg, Höhe beim Abschuss */
  v: number;
  s: number;
  y0: number;
  dmg: number;
  /** seit so viel Weg hat sie keinen Rauch gelassen */
  rauch: number;
  aus: boolean;
}

export class Raketen {
  list: Rakete[] = [];

  constructor(private readonly g: Game) {}

  /** Eine Rakete in Richtung a, aus der Mündung (im Kameraraum) */
  fire(a: number, mz: V3, dmg: number): void {
    const b = abschuss(this.g, a, mz);
    this.list.push({ ...b, t: 0, v: START, s: 0, y0: b.y, dmg, rauch: 0, aus: false });
  }

  /** Einmal je Bild */
  update(dt: number): void {
    if (!this.list.length) return;
    const { g } = this;
    for (const m of this.list) {
      for (let left = dt; left > 0 && !m.aus; ) {
        const h = Math.min(left, 0.2 / m.v);
        left -= h;
        m.t += h;
        m.v = Math.min(MOST, m.v + SCHUB * h);
        m.s += m.v * h;
        m.rauch += m.v * h;
        m.y = m.y0 + (m.ty - m.y0) * Math.min(1, m.s / m.td);
        const nx = m.x + m.dx * m.v * h,
          nz = m.z + m.dz * m.v * h;
        if (m.t >= LIFE || g.bolts.solidAt(nx, nz, m.y)) {
          this.knallt(m, null);
          break;
        }
        m.x = nx;
        m.z = nz;
        const e = g.enemies.find((e) => g.solidFoe(e) && beruehrt(e, m.x, m.y, m.z, DICK));
        if (e) this.knallt(m, e);
        else if (m.rauch > 0.55 && m.s > 1.2) {
          m.rauch = 0;
          g.fumes.schweif(m.x - m.dx * 0.4, m.y, m.z - m.dz * 0.4, m.dx, m.dz);
        }
      }
    }
    this.list = this.list.filter((m) => !m.aus);
  }

  /** Sie geht hoch. `an`: der, den sie getroffen hat */
  private knallt(m: Rakete, an: Enemy | null): void {
    const { g } = this;
    const { x, y, z } = m;
    m.aus = true;
    if (an) this.trifft(an, m.dmg, m.dx, m.dz, x, y, z);
    rundum(g, x, y, z, WEITE, 2.6, (e, dx, dz, d, cy) => {
      if (e === an) return;
      const k = 1 - (1 - RAND) * clamp((d - e.def.radius - KERN) / (WEITE - KERN), 0, 1);
      this.trifft(e, m.dmg * DRUCK * k, dx, dz, e.x, cy, e.z);
    });
    if (g.shots.list.length) g.gun.quell(x, z, WEITE);
    g.rules.arsenal?.granaten.steckAn(x, z, WEITE);

    const dp = Math.hypot(g.x - x, g.z - z);
    // (geht sie ihm vor der Nase hoch, bliebe von einem so großen Feuerball nur ein weißer Schirm)
    const gross = clamp(0.4 + dp * 0.14, 0.5, 1);
    g.fumes.gross(x, y, z, WEITE * gross);
    g.parts.burst(x, y, z, 26, FEUER, 8, 0.7, 0.034, 3.5, 1, true);
    g.parts.burst(x, y, z, 12, [1, 0.94, 0.7], 5, 0.5, 0.03, 3, 1, true);
    g.flashes.push({ x, y: y + 0.2, z, radius: 9, col: [1, 0.66, 0.24], t: 0, life: 0.42, ball: 0.42 * gross, far: 1.7 });
    g.rings.push({ x, z, radius: WEITE * 1.15, col: [0.4, 0.23, 0.08], t: 0, life: 0.36, glow: 0 });
    g.sootMark(x, z, 2.1, [0.2, 0.1, 0.05]);
    g.shake = Math.min(2.2, g.shake + 1.25 / (1 + dp * 0.22));
    g.feel.blast(x, z, 1.1);
    g.screenFlash = Math.max(g.screenFlash, 0.12 / (1 + dp * 0.3));
    g.sfx.play(klang.detoniert, 1 / (1 + dp * 0.05));
  }

  private trifft(e: Enemy, dmg: number, dx: number, dz: number, x: number, y: number, z: number): void {
    const { g } = this;
    if (e.type !== 'lord') {
      const p = WURF * (0.3 + 0.7 * Math.min(1, e.def.knock / 3.2));
      e.kx += dx * p;
      e.kz += dz * p;
    }
    g.marauder.spark(e);
    g.damage(e, dmg, 0, 0, x, y, z, true, true);
  }

  lights(L: LightSet): void {
    for (const { x, y, z, s, t } of this.list) {
      const k = 1.5 * Math.min(1, s / 3) * (0.85 + 0.15 * Math.sin(t * 90));
      L.add(x, y, z, 6.5, FEUER[0] * k, FEUER[1] * k, FEUER[2] * k);
    }
  }

  draw(r: Renderer, rx: number, rz: number): void {
    for (const { x, y, z, dx, dz, s, t } of this.list) {
      const f = Math.floor(t * 26) % FLUG_RAKETE,
        name = 'rakete' + f,
        k = away(Math.hypot(x - this.g.x, z - this.g.z));
      // (sie kommt klein aus dem Rohr und trudelt, bis sie Fahrt hat)
      const w = 0.78 * Math.min(1, 0.35 + t * 5),
        trudel = 0.05 * Math.max(0, 1 - s / 8);
      const px = x + rx * Math.sin(t * 34) * trudel,
        pz = z + rz * Math.sin(t * 34) * trudel,
        py = y + Math.cos(t * 34) * trudel;
      if (r.rects[name] || r.addSprite(name, raketeImFlug(f))) r.world.billboard(r.rects[name], rx, rz, px, py - w / 2, pz, w, w, WHITE, WHITE, 1, 0, 0.25 + 0.5 * k);
      const heiss = 0.8 + rand(0, 0.2);
      r.add.disc(rx, rz, px, py, pz, 0.62, FEUER[0], FEUER[1], FEUER[2], (0.16 + 0.24 * k) * heiss);
      // der Strahl hinter ihr
      for (let i = 1; i < 5; i++) {
        const b = Math.min(s, i * 0.3);
        r.add.disc(rx, rz, px - dx * b, py, pz - dz * b, 0.36 - i * 0.06, 1, 0.7 - i * 0.08, 0.3 - i * 0.05, (0.42 - i * 0.08) * (0.35 + 0.65 * k) * heiss);
      }
    }
  }
}
