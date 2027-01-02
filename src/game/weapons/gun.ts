// Der Schuss, der sofort trifft: was auf seiner Bahn steht – Monster, Klageschreie, die Mauer –, und was ein Kern am Einschlag tut
// (cores.ts). Abgefeuert wird er vom Relikt (relic.ts, lead.ts); Bolzen und Sägeblätter fliegen selbst (bolts.ts, blades.ts).
//
// Von außen: die Waffe ruft ray, Game settle (Abklingen) und inSights (Auto-Feuer); Explosionen und platzende Blählinge
// ersticken Klageschreie (quell).
//
// In Game bleibt, was mehr als die Kugel braucht: rayHit (auch Entladung und Geschosse zielen damit), der
// Rausch selbst (heat, level) und der geladene Kern.
import type { Enemy, Shot, V3 } from '../entities';
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import { BURN_TIME, EYE, S_DYING, SPARK } from '../common';
import type { CoreKind } from '../data/arms';
import { KEEN } from '../data/enemies';
import { WAIL, WAIL_R } from '../ai/banshee';
import { ARC_JUMPS, BLAST_DMG, BLAST_PUSH, BLAST_R } from './cores';

/** Reichweite des Auto-Feuers – weiter weg muss man selbst abdrücken */
export const AUTO_RANGE = 16;
/** Ein Schuss mit Wucht (kick > 1) lässt so lange taumeln */
const KICK_DAZE = 0.25;

/** Was ein Kern am Einschlag tut: so oft und mit so viel Schaden springt der Blitz über, Umkreis, Schaden und Stoß der Explosion */
export interface Impact {
  jumps: number;
  zap: number;
  /** erfährt, wen der Blitz traf, der Reihe nach */
  path?: (hit: readonly Enemy[]) => void;
  blast: readonly [r: number, dmg: number, push: number];
}
export const IMPACT: Impact = { jumps: ARC_JUMPS, zap: 1, blast: [BLAST_R, BLAST_DMG, BLAST_PUSH] };

export class Gun {
  /** 1 = eben gefeuert, klingt ab: so lange hört man den Schuss */
  muzzle = 0;
  /** Auto-Feuer hat in diesem Frame ein Monster im Fadenkreuz */
  autoLock = false;
  /** Diesen lässt ray aus: ihn hat schon der Schuss getroffen, zu dem das Geschoss gehört (Orgelpfeifen des Relikts) */
  spare: Enemy | null = null;
  /** der Klageschrei, den wailRay zuletzt auf dem Strahl gefunden hat */
  private wailHit: Shot | null = null;

  constructor(private readonly g: Game) {}

  /**
   * Ein Projektil: Trefferprüfung, Schaden, Leuchtspur.
   * muzzle = Mündung der feuernden Waffe im Kameraraum; pierce = durchschlägt ein Monster, through = alle; kick = Wucht (über 1 wirft er zurück und zerfetzt).
   */
  ray(a: number, col: RGB, core: CoreKind | null, muzzle: V3, pierce: boolean, dmg: number, range = 40, kick = 1, effect = IMPACT, through = false): Enemy | null {
    const g = this.g;
    const A = g.arena;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    let hy = g.y + 0.42 + Math.random() * 0.3;
    // ohne Ziel fliegt der Schuss waagerecht – bis zur Mauer oder zur nächsten Kante
    const wallT = A.rayLevel(g.x, g.z, hy, dx, dz, 40);
    let endT = Math.min(wallT, range);
    // Monster auf anderer Höhe trifft er bis zur Mauer dahinter (siehe rayHit)
    const farT = A.hasHeights ? Math.min(A.ray(g.x, g.z, dx, dz, 40, A.shot), range) : endT;
    // Blutschwingen fliegen über Mäuerchen hinweg: sie trifft er noch dahinter, bis zur nächsten Mauer
    const skyT = g.bat.flock > 0 ? Math.min(A.ray(g.x, g.z, dx, dz, 40, A.wall), range) : farT;
    // bleibt das Projektil in einem Monster stecken, gibt es keine Funken an der Wand
    let stopped = false;
    let hit: Enemy | null = null;
    // Spreng wirkt am Einschlag: er bleibt im ersten Monster stecken
    const impact = core === 'blast';
    if (impact) pierce = false;

    if (core === 'burn') {
      // durchschlägt alles bis zur Wand und setzt in Brand
      for (const e of g.enemies) {
        const t = g.rayHit(e, dx, dz, e.type === 'bat' ? skyT : farT);
        if (t < 0) continue;
        const ey = e.y + e.def.fly + e.def.h * (0.4 + Math.random() * 0.25);
        e.burn = BURN_TIME;
        g.damage(e, dmg, dx, dz, g.x + dx * t, ey, g.z + dz * t, true);
      }
      // ... auch jeden Klageschrei
      if (g.shots.list.length) while (this.wailRay(dx, dz, farT) >= 0) this.popWail(this.wailHit!);
    } else {
      // das vorderste Monster – und wenn er durchschlägt, noch das dahinter
      let first: Enemy | null = null,
        second: Enemy | null = null;
      let t1 = Infinity,
        t2 = Infinity;
      for (const e of g.enemies) {
        const t = g.rayHit(e, dx, dz, Math.min(e.type === 'bat' ? skyT : farT, pierce ? t2 : t1));
        if (t < 0 || e === this.spare) continue;
        if (t < t1) {
          second = first;
          t2 = t1;
          first = e;
          t1 = t;
        } else if (pierce) {
          second = e;
          t2 = t;
        }
      }
      // ein Klageschrei in der Schusslinie zerplatzt – und fängt die Kugel ab, wenn sie nicht durchschlägt
      const wail = g.shots.list.length && this.wailRay(dx, dz, first ? t1 : farT) >= 0 ? this.wailHit : null;
      if (wail) {
        const wt = (wail.x - g.x) * dx + (wail.z - g.z) * dz;
        this.popWail(wail);
        if (!pierce) {
          first = null;
          endT = wt;
          hy = wail.y;
          stopped = true;
        }
      }
      // Wucht zerfetzt: was sie fällt, steht nicht wieder auf
      g.rend = kick > 1;
      hit = first;
      if (first) {
        hy = first.y + first.def.fly + first.def.h * (0.4 + Math.random() * 0.25);
        g.damage(first, dmg, dx * kick, dz * kick, g.x + dx * t1, hy, g.z + dz * t1, true);
        // ... sie wirft zurück und lässt taumeln
        if (kick > 1 && first.type !== 'lord' && first.state !== S_DYING) g.brood.stun(first, KICK_DAZE);
        if (core === 'arc') {
          const path = g.cores.chain(first, hy, effect.jumps, effect.zap);
          effect.path?.(path);
        }
        if (!pierce) {
          endT = t1;
          stopped = true;
        } else if (second) {
          const sy = second.y + second.def.fly + second.def.h * (0.4 + Math.random() * 0.25);
          g.damage(second, dmg, dx, dz, g.x + dx * t2, sy, g.z + dz * t2, true);
          if (through) this.beyond(first, second, dx, dz, farT, dmg);
          else {
            endT = t2;
            stopped = true;
          }
        }
      }
      g.rend = false;
    }

    const hx = g.x + dx * endT,
      hz = g.z + dz * endT;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    g.turm?.schuss(g.x, g.z, hx, hz);
    // Steht etwas direkt vor der Mündung, rückt der Startpunkt auf demselben Sehstrahl näher heran
    const k = Math.min(1, (endT * 0.8) / muzzle[2]);
    g.tracers.push({
      ax: g.x + (fx * muzzle[2] - fz * muzzle[0]) * k,
      ay: g.eyeY + EYE + muzzle[1] * k,
      az: g.z + (fz * muzzle[2] + fx * muzzle[0]) * k,
      bx: hx,
      by: hy,
      bz: hz,
      t: 0,
      life: clamp(endT / 70, 0.05, 0.14) * (core === 'burn' || impact ? 1.6 : 1),
      col,
      w: core === 'burn' || impact ? 0.032 : pierce ? 0.02 : 0.016,
      bolt: core === 'arc',
    });
    if (impact) {
      // ein Stück vor der Mauer, damit die Wirkung nicht in ihr steckt
      const back = stopped ? 0 : Math.min(endT, 0.2);
      g.explode(hx - dx * back, hy, hz - dz * back, ...effect.blast);
      return hit;
    }

    // Funken an der Wand
    if (!stopped && endT >= wallT - 0.001) {
      const sc = core ? col : SPARK;
      for (let i = 0; i < (range < 40 ? 3 : 5); i++) {
        g.parts.spawn(
          hx - dx * 0.06,
          hy,
          hz - dz * 0.06,
          -dx * rand(0.5, 3) + rand(-1.5, 1.5),
          rand(0, 3),
          -dz * rand(0.5, 3) + rand(-1.5, 1.5),
          rand(0.15, 0.4),
          0.024,
          sc,
          9,
          1,
          true,
        );
      }
      g.fumes.struck(hx, hy, hz, dx, dz, sc);
    }
    return hit;
  }

  /**
   * Schrot (weapons/arsenal.ts): `n` Kugeln auf einmal, in der Mitte dichter als am Rand (`spread` Bogenmaß). Jede trifft den vordersten, der noch
   * stünde – reichen vier für den ersten, gehen die übrigen in den dahinter. Bis `near` Schritt haben sie volle Kraft, dahinter verlieren sie je Schritt
   * `fades[0]` davon, bis noch `fades[1]` übrig ist; einem Fürsten tun sie nur `lord` davon. Jeder Gegner nimmt alles auf einmal: So reißt es ihn aus der
   * Nähe auseinander und wirft ihn, statt neunmal zu kitzeln.
   */
  volley(a: number, spread: number, n: number, near: number, muzzle: V3, dmg: number, col: RGB, fades: readonly [number, number] = [0.085, 0.3], lord = 1): void {
    const g = this.g;
    const A = g.arena;
    const hits = new Map<Enemy, { n: number; t: number; dmg: number; dx: number; dz: number; left: number }>();
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 - 1;
      const w = a + spread * Math.sign(u) * Math.abs(u) ** 1.3 + rand(-0.012, 0.012);
      const dx = Math.cos(w),
        dz = Math.sin(w);
      let hy = g.y + 0.3 + Math.random() * 0.5;
      const wallT = A.rayLevel(g.x, g.z, hy, dx, dz, 40);
      const farT = A.hasHeights ? A.ray(g.x, g.z, dx, dz, 40, A.shot) : wallT;
      const skyT = g.bat.flock > 0 ? A.ray(g.x, g.z, dx, dz, 40, A.wall) : farT;
      let first: Enemy | null = null,
        endT = wallT,
        best = Infinity;
      for (const e of g.enemies) {
        if ((hits.get(e)?.left ?? 1) <= 0) continue;
        const t = g.rayHit(e, dx, dz, Math.min(e.type === 'bat' ? skyT : farT, best));
        if (t < 0 || t >= best) continue;
        first = e;
        best = t;
      }
      // (ein Klageschrei fängt die Kugel ab, die ihn zerplatzen lässt)
      const wail = g.shots.list.length && this.wailRay(dx, dz, first ? best : farT) >= 0 ? this.wailHit : null;
      if (wail) {
        this.popWail(wail);
        first = null;
        endT = (wail.x - g.x) * dx + (wail.z - g.z) * dz;
        hy = wail.y;
      }
      if (first) {
        const d = dmg * clamp(1 - Math.max(0, best - near) * fades[0], fades[1], 1) * (first.type === 'lord' ? lord : 1);
        const h = hits.get(first) ?? { n: 0, t: best, dmg: 0, dx: 0, dz: 0, left: first.hp + first.ward };
        h.n++;
        h.dmg += d;
        h.left -= d;
        h.dx += dx;
        h.dz += dz;
        h.t = Math.min(h.t, best);
        hits.set(first, h);
        endT = best;
        hy = first.y + first.def.fly + first.def.h * (0.25 + Math.random() * 0.55);
      }
      const hx = g.x + dx * endT,
        hz = g.z + dz * endT;
      // (jedes Korn zählt für sich, wie beim Gegner)
      g.turm?.schuss(g.x, g.z, hx, hz);
      const k = Math.min(1, (endT * 0.8) / muzzle[2]);
      g.tracers.push({ ax: g.x + (fx * muzzle[2] - fz * muzzle[0]) * k, ay: g.eyeY + EYE + muzzle[1] * k, az: g.z + (fz * muzzle[2] + fx * muzzle[0]) * k, bx: hx, by: hy, bz: hz, t: 0, life: clamp(endT / 80, 0.045, 0.1), col, w: 0.012 });
      if (first || wail || endT < wallT - 0.001) continue;
      for (let j = 0; j < 2; j++) g.parts.spawn(hx - dx * 0.06, hy, hz - dz * 0.06, -dx * rand(0.5, 3) + rand(-1.5, 1.5), rand(0, 3), -dz * rand(0.5, 3) + rand(-1.5, 1.5), rand(0.15, 0.4), 0.024, SPARK, 9, 1, true);
      if (i % 3 === 0) g.fumes.struck(hx, hy, hz, dx, dz, SPARK);
    }
    for (const [e, h] of hits) {
      const dx = h.dx / h.n,
        dz = h.dz / h.n;
      const close = h.t < 3.2 && h.n >= 5;
      const push = 0.5 + Math.min(h.n, 24) * 0.26;
      g.rend = close;
      g.damage(e, h.dmg, dx * push, dz * push, g.x + dx * h.t, e.y + e.def.fly + e.def.h * (0.4 + Math.random() * 0.25), g.z + dz * h.t, true, close);
      if (h.n >= 4 && e.type !== 'lord' && e.state !== S_DYING) g.brood.stun(e, KICK_DAZE);
    }
    g.rend = false;
  }

  /** Überladen: Die Kugel fliegt auch durch alle hinter den ersten beiden */
  private beyond(first: Enemy, second: Enemy, dx: number, dz: number, far: number, dmg: number): void {
    const g = this.g;
    for (const e of g.enemies) {
      if (e === first || e === second) continue;
      const t = g.rayHit(e, dx, dz, far);
      if (t >= 0) g.damage(e, dmg, dx, dz, g.x + dx * t, e.y + e.def.fly + e.def.h * 0.5, g.z + dz * t, true);
    }
  }

  /**
   * Liegt das Fadenkreuz auf einem Monster in Reichweite, ohne Wand dazwischen? Dieselbe Prüfung wie ein
   * echter Schuss (ohne Streuung); reicht der Kern nicht so weit (Flammen), zählt seine kürzere Reichweite.
   */
  inSights(): boolean {
    const g = this.g;
    if (g.dead) return false;
    const A = g.arena;
    const dx = Math.cos(g.yaw),
      dz = Math.sin(g.yaw);
    const reach = (g.rules.arsenal ? g.rules.arsenal.reach : g.rules.relic.reach) ?? AUTO_RANGE;
    const maxT = Math.min(A.ray(g.x, g.z, dx, dz, AUTO_RANGE, A.shot), reach);
    // (Blutschwingen fliegen über Mäuerchen hinweg: sie erfasst es noch dahinter)
    const skyT = g.bat.flock > 0 ? Math.min(A.ray(g.x, g.z, dx, dz, AUTO_RANGE, A.wall), reach) : maxT;
    let front = Infinity,
      spare = Infinity;
    for (const e of g.enemies) {
      // einen Alb, der sich verbirgt, erfasst es erst aus der Nähe – sonst wäre das Fadenkreuz ein Spürhund
      if (e.veil > 0.5 && Math.hypot(e.x - g.x, e.z - g.z) > 3) continue;
      const t = g.rayHit(e, dx, dz, e.type === 'bat' ? skyT : maxT);
      if (t < 0) continue;
      // (am Fürsten, der sich gerade entzieht, prallt alles ab: Dafür ist die Munition zu schade)
      if (e.type === 'lord' && e.proof > 0) continue;
      // wer taumelt, gehört dem Schub: ihn lässt es aus, und was hinter ihm steht, wartet so lange
      if (!e.reel) front = Math.min(front, t);
      else spare = Math.min(spare, t);
    }
    if (front < spare) return true;
    if (spare < Infinity) return false;
    return g.shots.list.length > 0 && this.wailRay(dx, dz, maxT) >= 0;
  }

  /**
   * Abstand entlang des Strahls zum vordersten Klageschrei, den er trifft, sonst -1 (der Schrei
   * steht danach in wailHit). Wie bei den Monstern zählt nur die Richtung, nicht die Höhe.
   */
  private wailRay(dx: number, dz: number, maxT: number): number {
    const g = this.g;
    let best = -1;
    this.wailHit = null;
    for (const s of g.shots.list) {
      if (s.kind !== WAIL || s.life <= 0) continue;
      const ex = s.x - g.x,
        ez = s.z - g.z;
      const t = ex * dx + ez * dz;
      if (t < 0.05 || t > maxT || (best >= 0 && t > best)) continue;
      if (ex * ex + ez * ez - t * t >= WAIL_R * WAIL_R) continue;
      best = t;
      this.wailHit = s;
    }
    return best;
  }

  /** Ein Klageschrei zerplatzt unter dem Feuer des Spielers. */
  private popWail(s: Shot): void {
    const g = this.g;
    if (s.life <= 0) return;
    // (Funken und Lichtblitz kommen von shots.update, wenn er erlischt)
    s.life = 0;
    g.shots.wailsShot++;
    g.hitMarker = 1;
    g.parts.burst(s.x, s.y, s.z, 12, KEEN, 3.2, 0.45, 0.05, 1);
    g.sfx.wailPop(g.volAt(s.x, s.z));
  }

  /** Explosionen bringen Klageschreie im Umkreis zum Schweigen. */
  quell(x: number, z: number, R: number): void {
    const g = this.g;
    for (const s of g.shots.list) if (s.kind === WAIL && Math.hypot(s.x - x, s.z - z) < R) this.popWail(s);
  }

  /** Was am Ende jedes Bildes abklingt: Mündungsfeuer und sein Licht. */
  settle(dt: number): void {
    const g = this.g;
    this.muzzle = Math.max(0, this.muzzle - dt * 16);
    g.flare.settle(dt);
  }
}
