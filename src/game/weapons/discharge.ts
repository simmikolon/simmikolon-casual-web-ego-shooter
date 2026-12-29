// Entladung: zündet den Rausch als Schockwelle – mit geladenem Kern in dessen Farbe und Wesen.
//
// Die Schockwelle selbst (shock) brauchen auch Vergeltung, Phönix und Lebenslicht; sie bleiben in Game,
// weil sie am Treffer und am Tod des Spielers hängen. Was ein Kern hinzutut, gehört den Kernen: Geister,
// Sägeblätter, Schlünde, Zünder und Kettenblitz ruft nova nur herbei.
//
// Von außen: das HUD und der Bot fragen, ob sie bereit ist (ready), das HUD zeigt den Hinweis (tipT) und
// die Zahl der Entladungen; Game zählt Punkte mit killMul, solange die Welle läuft, und stellt den Hinweis,
// sobald der Rausch zum ersten Mal reicht (addHeat).
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { BURN_TIME, FLAME, FROST, ICE, S_CHASE, S_DYING, S_LEAP, S_WINDUP, WHITE } from '../common';
import { type CoreKind, CORES, stageAt, stageOf } from '../data/arms';
import { BILE } from '../data/enemies';

/** Ab diesem Rausch-Level lässt sich die Entladung zünden */
export const DISCHARGE_LEVEL = 3;
const DISCHARGE_DMG = [0, 0, 0, 4, 6, 9, 14];
/** Pause zwischen zwei Entladungen – im dichten Gedränge wäre der Rausch sonst sofort wieder da */
const DISCHARGE_COOL = 4;
const dischargeRadius = (level: number): number => 3 + 0.9 * (level - 2);
/** Frosthauch (Segen): so lange erstarrt, was die Entladung trifft */
const CHILL_TIME = 3;
/** Frostnova: so lange erstarrt, was die Entladung mit geladenem Frost-Kern erfasst */
const NOVA_CHILL = 2.5;

export class Discharge {
  /** Pause bis zur nächsten */
  cool = 0;
  /** So viele hat der Spieler in diesem Lauf gezündet ... */
  count = 0;
  /** ... und wie viele davon ein geladener Kern gefärbt hat */
  novas = 0;
  /** > 0, solange der Hinweis auf die Entladung eingeblendet wird */
  tipT = 0;
  /** Der Hinweis kommt nur einmal je Lauf */
  tipShown = false;
  /** Solange die Welle läuft: Level-Einblendungen bleiben stumm ... */
  quiet = false;
  /** ... und Punkte zählen mit dem Level, das sie gekostet hat (0 = keine Welle) */
  killMul = 0;

  constructor(private readonly g: Game) {}

  /** Heiß genug und wieder bereit? Danach fragen auch das HUD und der Bot. (Eine Stufe, die sich nur noch hält, zählt nicht: rules.clings) */
  get ready(): boolean {
    const g = this.g;
    return !g.dead && g.level >= DISCHARGE_LEVEL && this.cool <= 0 && g.fading <= 0;
  }

  /**
   * Entladung: zündet den Rausch als Schockwelle. Je höher das Level, desto
   * größer und stärker – danach beginnt der Rausch von vorn. Kills durch die
   * Welle heizen sofort wieder auf.
   */
  fire(): void {
    const g = this.g;
    if (g.dead) return;
    if (!this.ready) {
      g.sfx.denied();
      return;
    }
    const lv = g.level;
    // mit geladenem Kern nimmt die Entladung dessen Farbe und Wesen an
    const core = g.core;
    const col = core ? CORES[core].col : stageAt(g.rules.stages, lv).col;

    g.overdrive = 0;
    // Nachhall: der halbe Rausch bleibt stehen
    g.heat = g.perks.echo ? g.heat * 0.5 : 0;
    // (hält sich eine Stufe noch, fällt sie auch jetzt nur nach und nach)
    if (!g.rules.clings) g.level = stageOf(g.rules.stages, g.heat).level;
    g.sinceKill = 0;
    this.cool = DISCHARGE_COOL;
    this.count++;
    this.tipT = 0;
    // kurz unverwundbar: die Welle ist auch der Notausgang
    g.iframes = Math.max(g.iframes, 0.5);

    // Punkte zählen noch mit dem alten Level; Level-Einblendungen bleiben stumm
    this.quiet = true;
    this.killMul = lv;
    // Frosthauch: was die Welle erfasst, erstarrt – mit dem Frost-Kern erst recht
    const R = dischargeRadius(lv);
    this.shock(R, DISCHARGE_DMG[lv], 8 + lv * 1.6, col, 70, Math.max(g.perks.chill ? CHILL_TIME : 0, core === 'frost' ? NOVA_CHILL : 0));
    if (core) {
      this.nova(core, lv, R);
      this.novas++;
    }
    this.quiet = false;
    this.killMul = 0;

    g.shake = Math.min(2.5, g.shake + 1.2 + lv * 0.2);
    g.screenFlash = Math.max(g.screenFlash, 0.08 + lv * 0.015);
    g.feel.blast(g.x, g.z, 0.45 + lv * 0.08);
    g.gun.kicks[0] = g.gun.kicks[1] = 2.4;
    g.gun.muzzle = 0;
    // (die Entladung selbst sieht man – nur, was ein Kern aus ihr macht, hat einen Namen)
    if (core) g.notes.tick(CORES[core].nova, col);
    g.sfx.discharge(lv);
  }

  /**
   * Kern-Entladung: mit geladenem Kern nimmt die Entladung dessen Wesen an. Das kommt zur
   * Schockwelle hinzu – die bleibt, was sie ist: der Notausgang.
   */
  private nova(core: CoreKind, lv: number, R: number): void {
    const g = this.g;
    const A = g.arena;
    const col = CORES[core].col;
    const a0 = Math.random() * 6.283;
    /** freie Stelle in Richtung a, höchstens d entfernt und vom Spieler aus zu sehen */
    const spot = (a: number, d: number): [number, number] => {
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const t = Math.max(0.3, Math.min(d, A.ray(g.x, g.z, dx, dz, d, A.shot) - 0.4));
      return [g.x + dx * t, g.z + dz * t];
    };
    const reach = (e: Enemy, d: number): boolean => g.solidFoe(e) && Math.hypot(e.x - g.x, e.z - g.z) < d && A.los(g.x, g.z, e.x, e.z, A.shot);
    switch (core) {
      case 'split': {
        // Splitterkranz: Splitter nach allen Seiten, weit über die Welle hinaus
        const n = 14 + lv * 2;
        for (let i = 0; i < n; i++) this.lance(a0 + (i / n) * 6.283, R + 5, 2 + g.perks.heavy, col);
        break;
      }
      case 'arc': {
        // Gewitter: Blitze schlagen in die Nächsten ein, die die Welle überlebt haben, und springen weiter
        const hit = g.enemies.filter((e) => reach(e, R + 6)).sort((p, q) => Math.hypot(p.x - g.x, p.z - g.z) - Math.hypot(q.x - g.x, q.z - g.z));
        for (const e of hit.slice(0, 1 + lv)) {
          if (e.state === S_DYING) continue;
          const ey = e.y + e.def.fly + e.def.h * 0.55;
          g.arcs.push({ pts: [g.x, g.y + 0.9, g.z, e.x, ey, e.z], t: 0, life: 0.2 });
          g.damage(e, 2, 0, 0, e.x, ey, e.z, true);
          g.cores.chain(e, ey);
        }
        g.sfx.zap();
        break;
      }
      case 'burn': {
        // Feuersturm: alles ringsum fängt Feuer, weit über die Welle hinaus
        for (const e of g.enemies) if (reach(e, R + 3.5)) e.burn = Math.max(e.burn, BURN_TIME * 1.3);
        for (let i = 0; i < 46; i++) {
          const a = Math.random() * 6.283,
            d = rand(0.8, R + 3.5);
          const [x, z] = spot(a, d);
          g.parts.spawn(x, A.groundAt(x, z) + 0.05, z, rand(-0.4, 0.4), rand(1.2, 3.2), rand(-0.4, 0.4), rand(0.45, 0.9), 0.08, FLAME[i % 3], -1.4, 1);
        }
        break;
      }
      case 'frost': {
        // Frostnova: auch wer jenseits der Welle steht, erstarrt – und zersplittert, wenn er so fällt
        for (const e of g.enemies) if (reach(e, R + 3.5)) e.chill = Math.max(e.chill, NOVA_CHILL);
        g.rings.push({ x: g.x, z: g.z, radius: R + 3.5, col: ICE, t: -0.05, life: 0.5, glow: 0.6 });
        g.sfx.frost();
        break;
      }
      case 'blast': {
        // Sperrfeuer: ein Kranz aus Sprengladungen knapp jenseits der Welle, reihum gezündet
        const n = 5 + lv;
        for (let i = 0; i < n; i++) {
          const [x, z] = spot(a0 + (i / n) * 6.283, R + 1.2);
          g.cores.fuses.push({ x, y: A.groundAt(x, z) + 0.5, z, delay: 0.08 + i * 0.04 });
        }
        break;
      }
      case 'ghost':
        // Geistersturm: eine Schar Geister fährt aus – zu denen, die die Welle ohnehin freisetzt
        for (let i = 0; i < 3 + lv; i++) g.wisps.haunt(g.x, g.y + 0.7, g.z, 4.5);
        break;
      case 'saw': {
        // Sägenkranz: Blätter nach allen Seiten
        const n = 6 + lv;
        for (let i = 0; i < n; i++) g.blades.throw(a0 + (i / n) * 6.283);
        break;
      }
      case 'plasma':
        // Plasmasturm: Bolzen nach allen Seiten, zwei Kränze ineinander
        for (let i = 0; i < 16 + 2 * lv; i++) g.missiles.bolt(a0 + (i / (16 + 2 * lv)) * 6.283, [0, -0.15, 0], 2.4, col);
        break;
      case 'lead':
        // Kugelhagel: Leuchtspuren nach allen Seiten, jede durch alles hindurch
        for (let i = 0; i < 18 + 3 * lv; i++) this.lance(a0 + (i / (18 + 3 * lv)) * 6.283, R + 9, 2, col, 2);
        break;
      case 'pull':
        // Mahlstrom: drei große Schlünde ringsum reißen fort, was nachrückt
        for (let i = 0; i < 3; i++) {
          const [x, z] = spot(a0 + i * 2.094, R + 0.8);
          g.vortices.open(x, z, 1.3);
        }
        break;
    }
  }

  /** Ein Strahl vom Spieler aus, der alles auf seiner Bahn trifft (für Splitterkranz und Kugelhagel). */
  private lance(a: number, range: number, dmg: number, col: RGB, band?: 2): void {
    const g = this.g;
    const A = g.arena;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const y = g.y + 0.5;
    const wallT = A.rayLevel(g.x, g.z, y, dx, dz, range);
    const farT = A.hasHeights ? A.ray(g.x, g.z, dx, dz, range, A.shot) : wallT;
    for (const e of g.enemies) {
      const t = g.rayHit(e, dx, dz, farT);
      if (t >= 0) g.damage(e, dmg, dx, dz, g.x + dx * t, e.y + e.def.fly + e.def.h * 0.5, g.z + dz * t, true);
    }
    g.tracers.push({ ax: g.x + dx * 0.3, ay: y, az: g.z + dz * 0.3, bx: g.x + dx * wallT, by: y, bz: g.z + dz * wallT, t: 0, life: band ? 0.34 : 0.16, col, w: 0.024, band });
  }

  /**
   * Schockwelle um den Spieler: Schaden und Rückstoß für alles in Sicht, Geschosse verpuffen.
   * Kern der Entladung – und von Vergeltung, Phönix und Lebenslicht. sparks = Zahl der Funken,
   * chill = so lange erstarrt, was getroffen wird (Frosthauch).
   */
  shock(R: number, dmg: number, push: number, col: RGB, sparks: number, chill = 0): void {
    const g = this.g;
    const A = g.arena;
    for (const e of g.enemies) {
      if (e.state === S_DYING) continue;
      const dx = e.x - g.x,
        dz = e.z - g.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d > R + e.def.radius || !A.los(g.x, g.z, e.x, e.z, A.shot)) continue;
      // wer überlebt, wird weggeschleudert und aus dem Angriff gerissen – nur der Fürst steht wie ein Fels
      if (e.type !== 'lord') {
        const p = push * (0.3 + 0.7 * Math.min(1, e.def.knock / 3.2));
        e.kx += (dx / d) * p;
        e.kz += (dz / d) * p;
        if (e.state === S_WINDUP || e.state === S_LEAP) {
          // auch den Häscher holt die Welle aus dem Satz
          e.state = S_CHASE;
          e.t = 0;
          e.leapT = 0;
          e.cool = e.type === 'leaper' ? 1.2 : 0.5;
        }
      }
      // erst erstarrt es, dann trifft die Welle: so zersplittert mit dem Frost-Kern auch, was sie erschlägt
      if (chill > 0) e.chill = Math.max(e.chill, chill);
      g.damage(e, dmg, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, true, true);
      // alle Getroffenen blitzen gleichzeitig – gedämpft, sonst wird das Bild weiß
      e.flash = Math.min(e.flash, 0.5);
      if (chill > 0 && e.state !== S_DYING) {
        g.parts.burst(e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 6, FROST, 1.6, 0.5, 0.045, 0.5);
      }
    }
    for (const s of g.shots.list) if (Math.hypot(s.x - g.x, s.z - g.z) < R) s.life = 0;
    for (const s of g.toad.globs) {
      if (s.done || Math.hypot(s.x - g.x, s.z - g.z) >= R) continue;
      s.done = true;
      g.parts.burst(s.x, s.y, s.z, 10, BILE, 3, 0.4, 0.05, 1);
    }
    // ... und die Versuchstanks ringsum bersten
    if (g.lab.tanks.length) g.lab.burstTanks(g.x, g.z, R);

    // Wucht
    g.rings.push({ x: g.x, z: g.z, radius: R, col, t: 0, life: 0.45, glow: 1.25 });
    g.rings.push({ x: g.x, z: g.z, radius: R * 0.7, col: WHITE, t: -0.07, life: 0.38, glow: 0 });
    for (let i = 0; i < sparks; i++) {
      const a = (i / sparks) * 6.283 + rand(-0.05, 0.05);
      const sp = R * rand(2.2, 3.1);
      const k = rand(0.6, 1.2);
      g.parts.spawn(
        g.x + Math.cos(a) * 0.5,
        g.y + rand(0.08, 0.5),
        g.z + Math.sin(a) * 0.5,
        Math.cos(a) * sp,
        rand(0, 1.6),
        Math.sin(a) * sp,
        rand(0.22, 0.4),
        0.055,
        i & 3 ? [col[0] * k, col[1] * k, col[2] * k] : WHITE,
        3,
        1,
      );
    }
  }
}
