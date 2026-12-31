// Was das Plasmagewehr verschießt: kleine Bolzen, schnell hintereinander, die ihr Ziel suchen. Jeder merkt sich beim Abschuss, wer dem Fadenkreuz
// am nächsten steht, verlässt den Lauf ein wenig schräg und biegt auf ihn ein. Fällt der, ehe der Bolzen da ist, sucht er sich den nächsten auf
// seinem Weg. Er durchschlägt nichts und sprengt nichts: Seine Stärke ist, dass er trifft.
//
// Von außen: das Arsenal feuert sie ab (fire) und rückt sie weiter (update), Rules ruft lights und draw. Wie etwas fliegt und trifft: flug.ts.
import { clamp, rand } from '../../core/util';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { away, WHITE } from '../common';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import { abschuss, beruehrt } from './flug';

/** Schritt je Sekunde; so schnell biegt er ein (Bogenmaß je Sekunde); so lange (s) hält er höchstens; so dick ist er */
const SPEED = 30,
  DREH = 6.5,
  LIFE = 1.3,
  DICK = 0.16;
/** Einer, der von Anfang an weiß, zu wem er soll (die zweite Taste), biegt schneller ein; so schräg verlässt er den Lauf höchstens */
const DREH_ZIEL = 15,
  SCHRAEG = 0.85;
/** So weit neben dem Fadenkreuz (Bogenmaß) nimmt er noch jemanden an, und so weit weg; unterwegs sieht er sich weiter um, aber nicht so weit */
const FASST = 0.3,
  FERN = 26;
const SUCHT = 0.65,
  NAH = 12;
/** So schräg verlassen sie den Lauf, der Reihe nach */
const FAECHER = [-0.1, 0.05, 0.11, -0.06] as const;
/** Alle so viele Sekunden merkt er sich, wo er war: Daraus wird der Schweif */
const SPUR = 0.014,
  SPUREN = 7;

interface Bolzen {
  x: number;
  y: number;
  z: number;
  /** Richtung */
  w: number;
  t: number;
  dmg: number;
  ziel: Enemy | null;
  dreh: number;
  /** ohne Ziel: auf diese Höhe zieht er, so weit ist es dorthin */
  ty: number;
  td: number;
  spur: V3[];
  spurT: number;
  col: RGB;
  aus: boolean;
}
const wende = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class BolzenFlug {
  list: Bolzen[] = [];
  private n = 0;

  constructor(private readonly g: Game) {}

  /** Ein Bolzen in Richtung a, aus der Mündung (im Kameraraum). `an`: Er gehört diesem, sonst sucht er sich selbst einen */
  fire(a: number, mz: V3, dmg: number, col: RGB, an?: Enemy): void {
    const { g } = this;
    const { x, y, z, dx, dz, ty, td } = abschuss(g, a, mz);
    const da = an && !an.gone && g.solidFoe(an) ? an : null;
    const w = da ? g.yaw + clamp(wende(Math.atan2(da.z - z, da.x - x) - g.yaw), -SCHRAEG, SCHRAEG) : Math.atan2(dz, dx);
    this.list.push({ x, y, z, w: w + FAECHER[this.n++ % FAECHER.length] * (da ? 2 : 1), t: 0, dmg, ziel: da ?? this.sucht(g.x, g.z, a, FASST, FERN), dreh: da ? DREH_ZIEL : DREH, ty, td, spur: [], spurT: 0, col, aus: false });
  }

  /** Wer dieser Richtung am nächsten steht, sofern keine Mauer dazwischen ist */
  private sucht(x: number, z: number, w: number, weit: number, fern: number): Enemy | null {
    const { g } = this;
    let best: Enemy | null = null,
      bw = Infinity;
    for (const e of g.enemies) {
      // (einen Alb, der sich verbirgt, sieht auch er nicht; wer taumelt, gehört dem Schub; am Fürsten, der sich entzieht, prallt alles ab)
      if (!g.solidFoe(e) || e.veil > 0.5 || e.reel || (e.type === 'lord' && e.proof > 0)) continue;
      const dx = e.x - x,
        dz = e.z - z,
        d = Math.hypot(dx, dz);
      const ab = Math.abs(wende(Math.atan2(dz, dx) - w));
      if (d > fern || ab > weit + e.def.hitR / Math.max(d, 0.5)) continue;
      // (von zweien in derselben Richtung den näheren)
      const wert = ab + d * 0.006;
      if (wert >= bw || !g.arena.los(x, z, e.x, e.z, g.arena.shot)) continue;
      bw = wert;
      best = e;
    }
    return best;
  }

  /** Einmal je Bild */
  update(dt: number): void {
    if (!this.list.length) return;
    const { g } = this;
    for (const m of this.list) {
      if (m.ziel && !g.solidFoe(m.ziel)) m.ziel = this.sucht(m.x, m.z, m.w, SUCHT, NAH);
      for (let left = dt; left > 0 && !m.aus; ) {
        const h = Math.min(left, 0.2 / SPEED);
        left -= h;
        m.t += h;
        this.lenke(m, h);
        if ((m.spurT -= h) <= 0) {
          m.spurT = SPUR;
          m.spur.unshift([m.x, m.y, m.z]);
          if (m.spur.length > SPUREN) m.spur.pop();
        }
        const nx = m.x + Math.cos(m.w) * SPEED * h,
          nz = m.z + Math.sin(m.w) * SPEED * h;
        if (m.t >= LIFE || g.bolts.solidAt(nx, nz, m.y)) {
          this.verpufft(m);
          break;
        }
        m.x = nx;
        m.z = nz;
        const e = g.enemies.find((e) => g.solidFoe(e) && beruehrt(e, m.x, m.y, m.z, DICK));
        if (e) this.trifft(m, e);
      }
      if (!m.aus && Math.random() < dt * 12) g.parts.spawn(m.x, m.y, m.z, rand(-0.5, 0.5), rand(-0.3, 0.6), rand(-0.5, 0.5), rand(0.14, 0.28), 0.022, m.col, 0, 1, true);
    }
    this.list = this.list.filter((m) => !m.aus);
  }

  private lenke(m: Bolzen, h: number): void {
    const e = m.ziel;
    if (!e) {
      m.td -= SPEED * h;
      m.y += (m.ty - m.y) * clamp((SPEED * h) / Math.max(m.td, SPEED * h), 0, 1);
      return;
    }
    const dx = e.x - m.x,
      dz = e.z - m.z,
      d = Math.hypot(dx, dz);
    const ab = wende(Math.atan2(dz, dx) - m.w);
    // (vorbei ist vorbei: Er kreist nicht)
    if (Math.abs(ab) > 1.7) m.ziel = null;
    else m.w += clamp(ab, -m.dreh * h, m.dreh * h);
    const cy = e.y + e.def.fly + e.def.h * 0.55;
    m.y += (cy - m.y) * clamp((SPEED * h) / Math.max(d, SPEED * h), 0, 1);
    m.ty = m.y;
  }

  private trifft(m: Bolzen, e: Enemy): void {
    const { g } = this;
    m.aus = true;
    g.damage(e, m.dmg, Math.cos(m.w) * 0.3, Math.sin(m.w) * 0.3, m.x, m.y, m.z, true);
    g.parts.burst(m.x, m.y, m.z, 5, m.col, 3.6, 0.3, 0.026, 1.4, 1, true);
    g.fumes.spark(m.x, m.y, m.z, m.col, 0.85);
    g.sfx.play(klang.bolzenTrifft, g.volAt(m.x, m.z));
    if (g.shots.list.length) g.gun.quell(m.x, m.z, 0.5);
  }

  private verpufft(m: Bolzen): void {
    const { g } = this;
    m.aus = true;
    g.parts.burst(m.x, m.y, m.z, 4, m.col, 2.6, 0.3, 0.024, 1.2, 1, true);
    if (m.t < LIFE) g.fumes.struck(m.x, m.y, m.z, Math.cos(m.w), Math.sin(m.w), m.col, 0.5);
  }

  lights(L: LightSet): void {
    this.list.forEach(({ x, y, z, col, t }, i) => {
      // (nur jeder zweite: Sonst sind die Lichter schnell aufgebraucht)
      if (i & 1) return;
      const k = 0.95 * Math.min(1, t * 12);
      L.add(x, y, z, 4, col[0] * k, col[1] * k, col[2] * k);
    });
  }

  draw(r: Renderer, rx: number, rz: number, cam: Camera): void {
    for (const m of this.list) {
      const k = away(Math.hypot(m.x - this.g.x, m.z - this.g.z));
      const [cr, cg, cb] = m.col;
      const vorn: V3 = [m.x + Math.cos(m.w) * 0.16, m.y, m.z + Math.sin(m.w) * 0.16];
      // der Schweif: so gebogen wie sein Weg
      const P = [vorn, ...m.spur];
      // (dicht vor dem Auge schmal: Sonst verdeckte er, worauf er fliegt)
      const breit = (p: V3): number => 0.06 * clamp(Math.hypot(p[0] - cam.x, p[2] - cam.z) / 4.5, 0.08, 1.3);
      for (let i = 0; i + 1 < P.length; i++) {
        const a = (1 - i / (P.length - 1)) * (0.35 + 0.65 * k),
          dick = 1 - i / P.length,
          b0 = breit(P[i]) * dick,
          b1 = breit(P[i + 1]) * dick * 0.8;
        r.add.beam(...P[i], ...P[i + 1], cam.x, cam.y, cam.z, b0, cr, cg, cb, a * 0.75, b1);
        if (i < 3) r.add.beam(...P[i], ...P[i + 1], cam.x, cam.y, cam.z, b0 * 0.45, 0.8, 0.9, 1, a, b1 * 0.4);
      }
      r.add.disc(rx, rz, m.x, m.y, m.z, 0.1 + 0.18 * k, cr, cg, cb, 0.08 + 0.3 * k);
      r.add.disc(rx, rz, m.x, m.y, m.z, 0.03 + 0.06 * k, WHITE[0], WHITE[1], WHITE[2], 0.25 + 0.6 * k);
    }
  }
}
