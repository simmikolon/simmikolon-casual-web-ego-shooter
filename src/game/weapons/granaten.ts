// Was der Granatwerfer verschießt. Eine Granate fliegt im Bogen, prallt von Mauern und vom Boden ab und rollt aus. Wen sie unterwegs berührt, den
// sprengt sie. Findet sie keinen, bleibt sie liegen und wird zur Mine: Sie blinkt, und wer ihr zu nahe kommt, zündet sie. Jede Explosion in der
// Nähe zündet sie mit – liegen mehrere beisammen, reißt eine die nächste mit.
//
// Fliegen, abprallen, liegen und warten ist bei allen Sorten gleich. Was eine tut, wenn sie hochgeht, steht in WIRKUNG, wie weit und in welcher
// Farbe, in GRANATEN (data/arsenal.ts), wie sie aussieht, in SORTEN (art/waffen/arsenal/granatwerfer.ts).
//
// Es gibt zwei: Die Splittergranate zerspringt, die Gravitationsgranate reißt einen Riss in den Raum (riss.ts).
//
// Von außen: das Arsenal feuert sie ab (fire) und rückt sie weiter (update), Rules ruft lights und draw; steckAn ruft, wer in ihrer Nähe etwas
// sprengt, zieh der Riss, zuendeAlle die zweite Taste.
import { FLUG_GRANATE, granateImFlug } from '../../art/waffen/arsenal/fund';
import { clamp } from '../../core/util';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { away, WHITE } from '../common';
import { GRANATEN, type Sorte } from '../data/arsenal';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import { abschuss, beruehrt, rundum } from './flug';

/** Schritt je Sekunde nach vorn, Schwere, und so steil (Schritt je Sekunde nach oben) fliegt sie, wenn sie kein Ziel hat, mindestens und höchstens */
const TEMPO = 13.5,
  SCHWERE = 13;
const BOGEN = { frei: 3.4, min: 1, max: 6.8 };
const DICK = 0.13;
/** Beim Aufprall bleibt ihr so viel Tempo: an der Mauer, am Boden nach oben, am Boden nach vorn. Beim Rollen verliert sie so viel je Sekunde */
const WAND = 0.5,
  HUPF = 0.42,
  GLEIT = 0.72,
  ROLLT = 4.2;
/** Als Mine: scharf nach so vielen Sekunden, so lange liegt sie, und so viele liegen höchstens (wie nah ihr einer kommen darf: GRANATEN) */
const SCHARF = 0.35,
  LIEGT = 25,
  MOST = 6;
/** Der Fernzünder: So viel (s) liegt zwischen zweien, und so lange warten Splittergranaten auf einen Riss, der mit ihnen aufgeht */
const REIHUM = 0.045,
  WARTET = 0.6;
/** So hoch über ihr darf er noch sein: Was darüber wegfliegt, stört sie nicht */
const HOCH = 0.9;
/** So tief unter dem Rand ist sie in der Leere verschwunden */
const TIEF = 5;

export interface Granate {
  sorte: Sorte;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  /** so lange liegt sie schon (−1: noch unterwegs), so oft ist sie aufgekommen, so weit hat sie sich überschlagen (Umdrehungen) */
  liegt: number;
  hops: number;
  dreh: number;
  /** eine andere hat sie angesteckt: Sie geht in so vielen Sekunden hoch (−1: nein) */
  zuend: number;
  dmg: number;
  rauch: number;
  aus: boolean;
}

/** Was geschieht, wenn eine hochgeht. `an`: der, den sie dabei berührt hat */
const WIRKUNG: Record<Sorte, (g: Game, m: Granate, an: Enemy | null) => void> = {
  // sie zerspringt: Wen sie berührt, der bekommt die volle Ladung, die Umstehenden umso weniger, je weiter sie weg sind
  splitter(g, m, an) {
    const { x, z } = m,
      y = m.y + 0.1;
    const { weite, col } = GRANATEN.splitter;
    const trifft = (e: Enemy, dmg: number, dx: number, dz: number, hx: number, hy: number, hz: number): void => {
      if (e.type !== 'lord') {
        const p = 5.5 * (0.3 + 0.7 * Math.min(1, e.def.knock / 3.2));
        e.kx += dx * p;
        e.kz += dz * p;
      }
      g.marauder.spark(e);
      g.damage(e, dmg, 0, 0, hx, hy, hz, true, true);
    };
    if (an) {
      const n = Math.hypot(m.vx, m.vz) || 1;
      trifft(an, m.dmg, m.vx / n, m.vz / n, x, y, z);
    }
    rundum(g, x, y, z, weite, 2.2, (e, dx, dz, d, cy) => {
      if (e !== an) trifft(e, m.dmg * (0.85 - 0.5 * clamp((d - e.def.radius - 0.7) / (weite - 0.7), 0, 1)), dx, dz, e.x, cy, e.z);
    });
    if (g.shots.list.length) g.gun.quell(x, z, weite);

    const dp = Math.hypot(g.x - x, g.z - z);
    const gross = clamp(0.4 + dp * 0.14, 0.5, 1);
    g.fumes.blast(x, y + 0.15, z, weite * 0.8 * gross, false);
    g.parts.burst(x, y, z, 20, col, 9.5, 0.45, 0.028, 3, 1, true);
    g.parts.burst(x, y, z, 14, [0.3, 0.28, 0.25], 5, 0.8, 0.035, 4, 0.2);
    g.flashes.push({ x, y: y + 0.2, z, radius: 7, col: [1, 0.84, 0.42], t: 0, life: 0.26, ball: 0.26 * gross, far: 1.6 });
    g.rings.push({ x, z, radius: weite, col: [0.36, 0.31, 0.12], t: 0, life: 0.28, glow: 0 });
    g.sootMark(x, z, 1.5, [0.18, 0.12, 0.06]);
    g.shake = Math.min(1.9, g.shake + 0.7 / (1 + dp * 0.26));
    g.feel.blast(x, z, 0.7);
    g.sfx.play(klang.platzt, 1 / (1 + dp * 0.06));
    g.rules.arsenal!.granaten.steckAn(x, z, weite);
  },
  // sie reißt den Raum auf
  riss: (g, m) => g.rules.arsenal!.risse.oeffne(m.x, m.y, m.z, m.dmg),
};

const LUFT = { lo: 0, hi: 0 };
const licht: [number, number, number] = [1, 1, 1];

export class Granaten {
  list: Granate[] = [];

  constructor(private readonly g: Game) {}

  /** Eine in Richtung a, aus der Mündung (im Kameraraum). Steht einer im Fadenkreuz, fliegt sie so steil, dass sie bei ihm ankommt */
  fire(a: number, mz: V3, sorte: Sorte, dmg: number): void {
    const { x, y, z, dx, dz, ty, td } = abschuss(this.g, a, mz);
    const T = td / TEMPO;
    const vy = this.g.bolts.aimAt(Math.cos(a), Math.sin(a)) ? clamp((ty - y) / T + (SCHWERE * T) / 2, BOGEN.min, BOGEN.max) : BOGEN.frei;
    this.list.push({ sorte, x, y, z, vx: dx * TEMPO, vy, vz: dz * TEMPO, t: 0, liegt: -1, hops: 0, dreh: 0, zuend: -1, dmg, rauch: 0, aus: false });
  }

  /** Dort ist etwas hochgegangen, das R weit reicht: Was davon in der Nähe liegt, geht gleich mit hoch, das nächste zuerst */
  steckAn(x: number, z: number, R: number): void {
    for (const m of this.list) {
      const d = Math.hypot(m.x - x, m.z - z);
      if (!m.aus && m.zuend < 0 && d < R && this.g.arena.los(x, z, m.x, m.z, this.g.arena.shot)) m.zuend = 0.06 + d * 0.05;
    }
  }

  /** Der Fernzünder: Alles, was draußen ist, geht hoch, das Nächste zuerst. Reißt dabei auch ein Riss auf, warten die Splittergranaten, bis er sie zu sich
   * gezogen hat. Liefert, wie viele es sind */
  zuendeAlle(): number {
    const { g } = this;
    const alle = this.list.filter((m) => !m.aus && m.zuend < 0).sort((p, q) => Math.hypot(p.x - g.x, p.z - g.z) - Math.hypot(q.x - g.x, q.z - g.z));
    const riss = alle.some((m) => m.sorte === 'riss');
    alle.forEach((m, i) => (m.zuend = i * REIHUM + (riss && m.sorte !== 'riss' ? WARTET : 0)));
    return alle.length;
  }

  /** Einmal je Bild */
  update(dt: number): void {
    if (!this.list.length) return;
    const { g } = this;
    const minen = this.list.filter((m) => m.liegt >= 0);
    if (minen.length > MOST && minen[0].zuend < 0) minen[0].zuend = 0;
    for (const m of [...this.list]) {
      m.t += dt;
      if (m.zuend >= 0 && (m.zuend -= dt) < 0) {
        this.knallt(m, null);
        continue;
      }
      if (m.liegt >= 0) this.wartet(m, dt);
      else this.fliegt(m, dt);
    }
    this.list = this.list.filter((m) => !m.aus);
  }

  private wartet(m: Granate, dt: number): void {
    const vor = m.liegt;
    m.liegt += dt;
    if (m.liegt < SCHARF) return;
    if (vor < SCHARF) this.g.sfx.play(klang.scharf, this.g.volAt(m.x, m.z));
    const { nah } = GRANATEN[m.sorte];
    const { arena } = this.g;
    // (weiter als einen Schritt fühlt sie nicht durch Mauern)
    const e = this.g.enemies.find((e) => this.g.solidFoe(e) && Math.hypot(e.x - m.x, e.z - m.z) < nah + e.def.radius && e.y + e.def.fly - m.y < HOCH && (nah <= 1 || arena.los(m.x, m.z, e.x, e.z, arena.shot)));
    if (e || m.liegt > LIEGT) this.knallt(m, e ?? null);
  }

  private fliegt(m: Granate, dt: number): void {
    const { g } = this;
    const A = g.arena;
    for (let left = dt; left > 0 && !m.aus && m.liegt < 0; ) {
      const v = Math.hypot(m.vx, m.vy, m.vz);
      const h = Math.min(left, 0.12 / Math.max(1, v));
      left -= h;
      m.vy -= SCHWERE * h;
      m.dreh += h * (m.hops ? Math.hypot(m.vx, m.vz) * 0.45 : 1.9);
      m.rauch += v * h;
      const frei = (x: number, z: number): boolean => A.airFree(x, z, DICK * 0.6, m.y - 0.04, m.y + DICK);
      const nx = m.x + m.vx * h,
        nz = m.z + m.vz * h;
      if (frei(nx, m.z)) m.x = nx;
      else {
        this.prallt(m, Math.abs(m.vx));
        m.vx *= -WAND;
        m.vz *= 0.85;
      }
      if (frei(m.x, nz)) m.z = nz;
      else {
        this.prallt(m, Math.abs(m.vz));
        m.vz *= -WAND;
        m.vx *= 0.85;
      }
      m.y += m.vy * h;
      A.airBox(m.x, m.z, 0.01, LUFT);
      if (m.y + DICK > LUFT.hi && m.vy > 0) {
        m.y = LUFT.hi - DICK;
        m.vy *= -0.3;
      }
      const e = g.enemies.find((e) => g.solidFoe(e) && beruehrt(e, m.x, m.y, m.z, DICK + GRANATEN[m.sorte].streift));
      if (e) {
        this.knallt(m, e);
        return;
      }
      // (in der Leere verschwindet sie spurlos)
      if (A.inAbyss(m.x, m.z) && m.y < A.hoverAt(m.x, m.z) - TIEF) {
        m.aus = true;
        return;
      }
      // (über einer Treppe zählt ihre Schräge, auf einem Block dessen Oberseite)
      const boden = (A.isSolid(m.x, m.z) ? LUFT.lo : A.surfaceAt(m.x, m.z)) + DICK * 0.7;
      if (m.y > boden || m.vy > 0) continue;
      m.y = boden;
      if (A.inLava(m.x, m.z)) {
        this.knallt(m, null);
        return;
      }
      if (A.inWater(m.x, m.z)) {
        g.parts.burst(m.x, m.y, m.z, 10, [0.55, 0.68, 0.72], 2.4, 0.5, 0.03, 4);
        m.liegt = 0;
        return;
      }
      const hart = -m.vy;
      if (hart > 0.9) {
        this.prallt(m, hart);
        m.vy = hart * HUPF;
        m.vx *= GLEIT;
        m.vz *= GLEIT;
      } else {
        // sie rollt aus
        m.vy = 0;
        const s = Math.hypot(m.vx, m.vz),
          k = Math.max(0, s - ROLLT * h) / (s || 1);
        m.vx *= k;
        m.vz *= k;
        if (s * k < 0.2) m.liegt = 0;
      }
    }
    if (m.rauch > 0.9 && !m.hops && !m.aus) {
      m.rauch = 0;
      g.parts.spawn(m.x, m.y, m.z, 0, 0.25, 0, 0.5, 0.05, [0.34, 0.33, 0.3], -0.2, 0.2);
    }
  }

  /** Sie schlägt irgendwo an */
  private prallt(m: Granate, hart: number): void {
    m.hops++;
    if (hart < 1.2) return;
    const { g } = this;
    g.sfx.play(klang.prallt, g.volAt(m.x, m.z) * Math.min(1, hart / 7), m.hops);
    g.parts.burst(m.x, m.y, m.z, 3, [0.9, 0.8, 0.5], 1.6, 0.2, 0.018, 4, 1, true);
  }

  private knallt(m: Granate, an: Enemy | null): void {
    m.aus = true;
    WIRKUNG[m.sorte](this.g, m, an);
  }

  /** Ein Riss bei (x,y,z) zieht: Splittergranaten stürzen hinein und gehen darin hoch, ob sie fliegen oder liegen. Seinesgleichen lässt er in Ruhe */
  zieh(x: number, y: number, z: number, R: number, k: number, dt: number): void {
    const A = this.g.arena;
    for (const m of this.list) {
      const dx = x - m.x,
        dy = y - m.y,
        dz = z - m.z,
        d = Math.hypot(dx, dz);
      if (m.aus || m.sorte === 'riss' || d > R || !A.los(x, z, m.x, m.z, A.shot)) continue;
      if (d < 0.5 && m.zuend < 0) m.zuend = 0;
      if (m.liegt < 0) {
        const a = (46 * k * (1.1 - d / R) * dt) / (Math.hypot(dx, dy, dz) || 1);
        m.vx += dx * a;
        m.vy += dy * a;
        m.vz += dz * a;
      } else if (d > 0.01) {
        const v = Math.min((1 + 5 * (1 - d / R)) * k * dt, d) / d;
        m.x += dx * v;
        m.z += dz * v;
        m.dreh += v * d * 0.45;
        // (zerrt er sie über den Rand, liegt sie nicht mehr)
        if (A.inAbyss(m.x, m.z)) m.liegt = -1;
        else m.y = Math.max(m.y, A.surfaceAt(m.x, m.z) + DICK * 0.7);
      }
    }
  }

  /** Blinkt sie gerade? (0..1) */
  private blinkt(m: Granate): number {
    if (m.zuend >= 0) return 1;
    if (m.liegt < SCHARF) return 0;
    const p = (m.liegt * 1.3) % 1;
    return p < 0.22 ? 1 - p / 0.22 : 0;
  }

  lights(L: LightSet): void {
    for (const m of this.list) {
      const k = 0.55 * this.blinkt(m),
        c = GRANATEN[m.sorte].col;
      if (k > 0.05) L.add(m.x, m.y + 0.2, m.z, 2.6, c[0] * k, c[1] * k, c[2] * k);
    }
  }

  draw(r: Renderer, rx: number, rz: number): void {
    const { g } = this;
    for (const m of this.list) {
      const { x, y, z, sorte } = m;
      const f = m.liegt >= 0 ? 0 : ((Math.floor(m.dreh * FLUG_GRANATE) % FLUG_GRANATE) + FLUG_GRANATE) % FLUG_GRANATE;
      const name = `granate_${sorte}${f}`;
      if (!r.rects[name] && !r.addSprite(name, granateImFlug(f, sorte))) continue;
      const q = r.rects[name],
        // (sie kommt klein aus dem Lauf: So dicht vor dem Auge verdeckte sie sonst, worauf er zielt)
        px = 0.0155 * Math.min(1, 0.22 + m.t * 3);
      // (die Gravitationsgranate glimmt immer ein wenig: In ihr zerrt es schon)
      const c: RGB = GRANATEN[sorte].col,
        k = Math.max(this.blinkt(m), sorte === 'riss' ? 0.3 + 0.1 * Math.sin(m.t * 23) : 0);
      r.lights.sample(x, y + 0.1, z, licht, 0.4);
      r.world.billboard(q, rx, rz, x, y - (q.h * px) / 2, z, q.w * px, q.h * px, licht, WHITE, 1, 0, 0.1 + 0.45 * k);
      const boden = g.arena.surfaceAt(x, z);
      if (y - boden < 2.5) r.shadows.floorDisc(x, boden + 0.01, z, 0.17, 0, 0, 0, 0.5);
      if (k > 0) r.add.disc(rx, rz, x, y + 0.06, z, 0.42, c[0], c[1], c[2], 0.42 * k * (0.4 + 0.6 * away(Math.hypot(x - g.x, z - g.z))));
    }
  }
}
