// MG und Uzis: der Abzug, der Schuss und was er trifft – Monster, Klageschreie, Versuchstanks, die Mauer.
// Mit dem Rausch kommt die zweite Waffe, dann glühen die Läufe und durchschlagen; der geladene Kern bestimmt,
// was am Einschlag geschieht (cores.ts, vortex.ts) oder ob statt der Kugel ein Sägeblatt fliegt (blades.ts).
//
// Von außen: Game ruft update (Abzug), settle (Abklingen) und inSights (Auto-Feuer); die Flinte (arms.ts)
// feuert ihre Schrote durch ray; Explosionen und platzende Blählinge ersticken Klageschreie (quell). Das HUD
// zeichnet die Waffen nach twin, kicks, muzzle, side, flashIdx und hot, Game.draw() ruft lights für das Licht vor
// der Mündung.
//
// In Game bleibt, was mehr als die Kugel braucht: rayHit (auch Entladung und Geschosse zielen damit), der
// Rausch selbst (heat, level) und der geladene Kern.
import type { Enemy, Shot, V3 } from '../entities';
import type { Game } from '../game';
import type { LightSet, RGB } from '../../gfx/renderer';
import { ARSENAL } from '../../art/arsenal';
import { uziMuzzle } from '../../art/uzi';
import { clamp, damp, rand } from '../../core/util';
import { BURN_TIME, EYE, S_DYING, SPARK } from '../common';
import { type CoreKind, CORES, HOT_LEVEL, stageAt, TWIN_LEVEL, WEAPON_KINDS, type WeaponKind, WEAPONS } from '../data/arms';
import { KEEN } from '../data/enemies';
import { WAIL, WAIL_R } from '../ai/banshee';
import { TANK_Y0 } from '../mechanics/lab';
import { ARC_JUMPS, BLAST_DMG, BLAST_PUSH, BLAST_R, FROST_BITE } from './cores';

/** zusätzliche Schüsse pro Sekunde durch die zweite Waffe */
const TWIN_BONUS = 2;
/** Mündungen im Kameraraum – aus denselben Modellen, die im Sichtfeld zu sehen sind */
const MG_MUZZLE: V3 = [0, -0.095, 0.45];
const UZI_MUZZLE: [V3, V3] = [uziMuzzle(-1), uziMuzzle(1)];
export const ARM_MUZZLE = Object.fromEntries(WEAPON_KINDS.map((k) => [k, ARSENAL[k].muzzle])) as Record<WeaponKind, V3>;
/** Splitter-Kern: so viele Splitter in diesem Fächer, so weit */
const SPLIT_PELLETS = 5;
const SPLIT_FAN = 0.36;
const SPLIT_RANGE = 7.5;
/** Reichweite des Auto-Feuers – weiter weg muss man selbst abdrücken */
export const AUTO_RANGE = 16;
/** Schrot (kick > 1) lässt so lange taumeln */
const SG_DAZE = 0.25;

/** Was ein Kern am Einschlag tut: so lange (s) erstarrt, so oft und mit so viel Schaden springt der Blitz über, Umkreis, Schaden und Stoß der Explosion, Größe des Schlunds */
export interface Impact {
  chill: number;
  jumps: number;
  zap: number;
  /** erfährt, wen der Blitz traf, der Reihe nach */
  path?: (hit: readonly Enemy[]) => void;
  blast: readonly [r: number, dmg: number, push: number];
  pull: number;
}
export const IMPACT: Impact = { chill: FROST_BITE, jumps: ARC_JUMPS, zap: 1, blast: [BLAST_R, BLAST_DMG, BLAST_PUSH], pull: 1 };

export class Gun {
  /** Pause bis zum nächsten Schuss */
  cool = 0;
  /** 1 = eben gefeuert, klingt ab: Mündungsfeuer ... */
  muzzle = 0;
  /** ... sein seitlicher Versatz (für sein Licht) und welches seiner Bilder */
  muzzleLat = 0;
  flashIdx = 0;
  /** Rückstoß je Waffe (0 = MG bzw. linke Uzi, 1 = rechte Uzi) */
  kicks: [number, number] = [0, 0];
  /** die Waffe, die zuletzt gefeuert hat */
  side = 0;
  /** 0..1: Wechsel von der MG (0) zu den beiden Uzis (1) */
  twin = 0;
  /** Auto-Feuer hat in diesem Frame ein Monster im Fadenkreuz */
  autoLock = false;
  /** Diesen lässt ray aus: ihn hat schon der Schuss getroffen, zu dem das Geschoss gehört (Orgelpfeifen des Relikts) */
  spare: Enemy | null = null;
  /** der Klageschrei, den wailRay zuletzt auf dem Strahl gefunden hat */
  private wailHit: Shot | null = null;

  constructor(private readonly g: Game) {}

  /** Schüsse je Sekunde: der Rausch treibt sie an, schwere Kerne und Kugeln bremsen */
  get rate(): number {
    const g = this.g;
    const twin = g.level >= TWIN_LEVEL ? TWIN_BONUS : 0;
    return (3.6 + 11.4 * g.heat + twin) * (g.core ? CORES[g.core].rate : 1) * (g.perks.heavy ? 0.8 : 1);
  }

  /** Ab x5 glühen die Läufe: Schüsse durchschlagen ein Monster */
  get hot(): boolean {
    const g = this.g;
    return g.level >= HOT_LEVEL;
  }

  /** Farbe von Mündungsfeuer und Leuchtspur: der Kern übersteuert den Rausch */
  get color(): RGB {
    const g = this.g;
    return g.core ? CORES[g.core].col : stageAt(g.rules.stages, g.level).col;
  }

  /** Der Abzug, einmal je Bild. Er ruht, solange eine Sonderwaffe in der Hand liegt oder sich noch senkt. */
  update(dt: number, fire: boolean): void {
    const g = this.g;
    this.cool -= dt;
    if (fire && !g.arms.armed && g.arms.up < 0.3) {
      const interval = 1 / this.rate;
      if (this.cool < -interval) this.cool = 0;
      let n = 0;
      while (this.cool <= 0 && n++ < 3) {
        this.cool += interval;
        this.shoot();
      }
    } else if (this.cool < 0) this.cool = 0;
  }

  private shoot(): void {
    const g = this.g;
    const core = g.core;
    const col = this.color;
    const hot = this.hot;
    // mit den Uzis feuern linke und rechte Hand abwechselnd
    const two = g.level >= TWIN_LEVEL;
    this.side = two ? this.side ^ 1 : 0;
    const muzzle = two ? UZI_MUZZLE[this.side] : MG_MUZZLE;
    const spread = (Math.random() - 0.5) * (0.018 + g.heat * 0.035);
    if (core === 'split') {
      // Fächer: das mittlere Projektil geht genau dorthin, wohin man zielt
      for (let i = 0; i < SPLIT_PELLETS; i++) {
        const a = g.yaw + (i / (SPLIT_PELLETS - 1) - 0.5) * SPLIT_FAN + (Math.random() - 0.5) * 0.05;
        this.ray(a, col, core, muzzle, hot);
      }
    } else if (core === 'saw') {
      // Säge: kein Schuss, ein Blatt – es fliegt, durchschlägt und prallt ab
      g.blades.throw(g.yaw + spread * 0.5, muzzle[0]);
    } else {
      this.ray(g.yaw + spread, col, core, muzzle, hot);
    }

    // Hülse: die MG wirft nach rechts aus, die Uzis jeweils nach außen
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    const rx = -fz,
      rz = fx;
    const out = two && !this.side ? -1 : 1;
    const lat = two ? muzzle[0] * 0.9 : 0.2;
    g.parts.spawn(
      g.x + fx * (two ? 0.55 : 0.75) + rx * lat,
      g.eyeY + EYE - (two ? 0.15 : 0.2),
      g.z + fz * (two ? 0.55 : 0.75) + rz * lat,
      rx * out * rand(1.6, 2.8) + fx * 0.6 + g.pvx,
      rand(1.4, 2.4),
      rz * out * rand(1.6, 2.8) + fz * 0.6 + g.pvz,
      0.7,
      0.03,
      [1, 0.8, 0.3],
      11,
      0.35,
    );

    // Splitter, Spreng, Säge und Sog feuern schwere Ladungen: mehr Rückstoß
    const heavy = core !== null && CORES[core].rate < 1;
    this.muzzle = 1;
    this.muzzleLat = muzzle[0];
    this.flashIdx = (this.flashIdx + 1 + Math.floor(Math.random() * 2)) % 3;
    this.kicks[this.side] = heavy ? 1.5 : 1;
    g.shake = Math.min(1.6, g.shake + (heavy ? 0.3 : 0.16) + g.heat * 0.14);
    g.feel.fire(heavy ? 1.5 : 0.8 - 0.35 * g.heat, two ? (this.side ? 1 : -1) : 0);
    g.flare.fire(heavy ? 'heavy' : 'mg', muzzle[0]);
    g.sfx.shot(g.heat, core, two, two ? (this.side ? 1 : -1) : 0);
  }

  /**
   * Ein Projektil: Trefferprüfung, Schaden, Leuchtspur.
   * muzzle = Mündung der feuernden Waffe im Kameraraum; pierce = durchschlägt ein Monster, through = alle.
   */
  ray(a: number, col: RGB, core: CoreKind | null, muzzle: V3, pierce: boolean, dmg = 1 + this.g.perks.heavy, range = 40, kick = 1, effect = IMPACT, through = false): Enemy | null {
    const g = this.g;
    const A = g.arena;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    let hy = g.y + 0.42 + Math.random() * 0.3;
    // ohne Ziel fliegt der Schuss waagerecht – bis zur Mauer oder zur nächsten Kante
    const wallT = A.rayLevel(g.x, g.z, hy, dx, dz, 40);
    const reach = core === 'split' ? SPLIT_RANGE : range;
    let endT = Math.min(wallT, reach);
    // Monster auf anderer Höhe trifft er bis zur Mauer dahinter (siehe rayHit)
    const farT = A.hasHeights ? Math.min(A.ray(g.x, g.z, dx, dz, 40, A.shot), reach) : endT;
    // Blutschwingen fliegen über Mäuerchen hinweg: sie trifft er noch dahinter, bis zur nächsten Mauer
    const skyT = g.bat.flock > 0 ? Math.min(A.ray(g.x, g.z, dx, dz, 40, A.wall), reach) : farT;
    // bleibt das Projektil in einem Monster stecken, gibt es keine Funken an der Wand
    let stopped = false;
    let hit: Enemy | null = null;
    // Spreng und Sog wirken am Einschlag: sie bleiben im ersten Monster stecken, auch wenn die Läufe glühen
    const impact = core === 'blast' || core === 'pull';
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
      // ... auch durch jeden Versuchstank auf seinem Weg
      for (const tk of g.lab.tanks) if (g.lab.tankOnRay(tk, dx, dz, endT) >= 0) g.lab.hitTank(tk, dmg);
      // ... und jeden Klageschrei
      if (g.shots.list.length) while (this.wailRay(dx, dz, farT) >= 0) this.popWail(this.wailHit!);
    } else {
      // ein Versuchstank in der Schusslinie fängt ab, was hinter ihm steht
      const tank = g.lab.tanks.length ? g.lab.tankRay(dx, dz, endT) : null;
      const lim = tank ? Math.min(farT, g.lab.tankT) : farT;
      const skyLim = tank ? Math.min(skyT, g.lab.tankT) : skyT;
      // das vorderste Monster – und bei glühenden Läufen noch das dahinter
      let first: Enemy | null = null,
        second: Enemy | null = null;
      let t1 = Infinity,
        t2 = Infinity;
      for (const e of g.enemies) {
        const t = g.rayHit(e, dx, dz, Math.min(e.type === 'bat' ? skyLim : lim, pierce ? t2 : t1));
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
      // ein Klageschrei in der Schusslinie zerplatzt – und fängt die Kugel ab, solange die Läufe nicht glühen
      const wail = g.shots.list.length && this.wailRay(dx, dz, first ? t1 : lim) >= 0 ? this.wailHit : null;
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
      // Schrot zerfetzt: was es fällt, steht nicht wieder auf
      g.rend = kick > 1;
      hit = first;
      if (first) {
        hy = first.y + first.def.fly + first.def.h * (0.4 + Math.random() * 0.25);
        // Frost: erst erstarrt es, dann der Treffer – fällt es dabei, zersplittert es schon
        if (core === 'frost') first.chill = Math.max(first.chill, effect.chill);
        g.damage(first, dmg, dx * kick, dz * kick, g.x + dx * t1, hy, g.z + dz * t1, true);
        // Schrot wirft zurück und lässt taumeln
        if (kick > 1 && first.type !== 'lord' && first.state !== S_DYING) g.brood.stun(first, SG_DAZE);
        if (core === 'arc') {
          const path = g.cores.chain(first, hy, effect.jumps, effect.zap);
          effect.path?.(path);
        }
        if (!pierce) {
          endT = t1;
          stopped = true;
        } else if (second) {
          const sy = second.y + second.def.fly + second.def.h * (0.4 + Math.random() * 0.25);
          if (core === 'frost') second.chill = Math.max(second.chill, effect.chill);
          g.damage(second, dmg, dx, dz, g.x + dx * t2, sy, g.z + dz * t2, true);
          if (through) this.beyond(first, second, dx, dz, lim, dmg);
          else {
            endT = t2;
            stopped = true;
          }
        }
      }
      g.rend = false;
      if (tank && !stopped) {
        // der Schuss schlägt ins Glas
        endT = g.lab.tankT;
        stopped = true;
        hy = TANK_Y0 + rand(0.35, 1.1);
        g.lab.hitTank(tank, dmg);
      }
    }

    const hx = g.x + dx * endT,
      hz = g.z + dz * endT;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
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
      w: core === 'burn' || impact ? 0.032 : core === 'split' || pierce ? 0.02 : 0.016,
    });
    if (impact) {
      // ein Stück vor der Mauer, damit die Wirkung nicht in ihr steckt
      const back = stopped ? 0 : Math.min(endT, 0.2);
      if (core === 'blast') g.explode(hx - dx * back, hy, hz - dz * back, ...effect.blast);
      else g.vortices.open(hx - dx * back, hz - dz * back, effect.pull);
      return hit;
    }

    // Funken an der Wand (Splitter verpuffen vorher in der Luft)
    if (!stopped && endT >= wallT - 0.001) {
      const sc = core ? col : SPARK;
      for (let i = 0; i < (core === 'split' || range < 40 ? 3 : 5); i++) {
        g.parts.spawn(
          hx - dx * 0.06,
          hy,
          hz - dz * 0.06,
          -dx * rand(0.5, 3) + rand(-1.5, 1.5),
          rand(0, 3),
          -dz * rand(0.5, 3) + rand(-1.5, 1.5),
          rand(0.15, 0.4),
          0.04,
          sc,
          9,
          1,
        );
      }
    }
    return hit;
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
   * echter Schuss (ohne Streuung); mit dem Splitter-Kern zählt dessen kürzere Reichweite.
   */
  inSights(range = AUTO_RANGE): boolean {
    const g = this.g;
    if (g.dead) return false;
    const A = g.arena;
    const dx = Math.cos(g.yaw),
      dz = Math.sin(g.yaw);
    const arm = g.arms.armed;
    const reach = g.rules.reach ?? (arm ? WEAPONS[arm].reach : g.core === 'split' ? SPLIT_RANGE : range);
    const maxT = Math.min(A.ray(g.x, g.z, dx, dz, range, A.shot), reach);
    // (Blutschwingen fliegen über Mäuerchen hinweg: sie erfasst es noch dahinter)
    const skyT = g.bat.flock > 0 ? Math.min(A.ray(g.x, g.z, dx, dz, range, A.wall), reach) : maxT;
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

  /** Was am Ende jedes Bildes abklingt: Mündungsfeuer, Rückstoß, der Wechsel zu den Uzis. */
  settle(dt: number): void {
    const g = this.g;
    this.muzzle = Math.max(0, this.muzzle - dt * 16);
    g.flare.settle(dt);
    this.kicks[0] = damp(this.kicks[0], 0, 18, dt);
    this.kicks[1] = damp(this.kicks[1], 0, 18, dt);
    this.twin = damp(this.twin, !g.dead && g.level >= TWIN_LEVEL ? 1 : 0, 8, dt);
  }

  /** Mündungsfeuer: das Licht vor dem Lauf (in den Arenen übernimmt das flare.ts). */
  lights(L: LightSet): void {
    const g = this.g;
    if (g.rules.feel) return g.flare.lights(L);
    if (this.muzzle <= 0) return;
    const c = this.color;
    const k = this.muzzle * 1.7;
    // das Licht sitzt an der Waffe, die gerade gefeuert hat
    const lx = g.x + Math.cos(g.yaw) * 0.7 - Math.sin(g.yaw) * this.muzzleLat,
      lz = g.z + Math.sin(g.yaw) * 0.7 + Math.cos(g.yaw) * this.muzzleLat;
    L.add(lx, g.eyeY + EYE, lz, 7 + g.heat * 2.5, c[0] * k, c[1] * k, c[2] * k);
  }
}
