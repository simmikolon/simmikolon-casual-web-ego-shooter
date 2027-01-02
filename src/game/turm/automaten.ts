// Die Spielautomaten im Casino. Ein Schuss ist der Einsatz: Die Walzen laufen, eine nach der anderen bleibt stehen, und dreimal dasselbe ist es
// immer. Was es ist, weiß nur das Haus – Munition, Leben, ein Siegel; oder die Schale geht auf, und etwas klettert heraus; oder es tickt.
// Jeder Automat zahlt einmal, danach ist er dunkel.
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { klirr, muenzen, walzen } from '../../klang/turm';
import { PLAYER_R } from '../common';
import type { Kaliber } from '../data/arsenal';
import type { Game } from '../game';
import { trupp } from './probe';

type Gewinn = 'schachtel' | 'herz' | 'gold' | 'tod' | 'bombe';
/** Was ein Dutzend Automaten ausspuckt: Das Haus gewinnt, aber knapp */
const TOPF: readonly Gewinn[] = ['schachtel', 'tod', 'schachtel', 'bombe', 'herz', 'tod', 'schachtel', 'gold', 'bombe', 'schachtel', 'tod', 'herz'];
const FARBE: Record<Gewinn, RGB> = { schachtel: [1, 0.76, 0.36], herz: [0.3, 1, 0.56], gold: [1, 0.82, 0.3], tod: [0.72, 0.36, 1], bombe: [0.4, 0.9, 1] };
/** So lange (s) laufen die Walzen; so lange tickt es nach drei Bomben; so lange steht der Gewinn im Fenster */
const LAUF = 1.3,
  TICKT = 1.1,
  STEHT = 3;
/** Die Bombe: so weit, so viel der Brut und dem Spieler */
const KNALL = { R: 2.8, brut: 9, selbst: 16 };
const tmpL: [number, number, number] = [1, 1, 1];

interface Automat {
  x: number;
  z: number;
  was: Gewinn;
  /** Zeit seit dem Einsatz (-1: er wartet) */
  t: number;
  fertig: boolean;
}

export class Automaten {
  readonly list: Automat[];
  /** so viele haben schon gezahlt, der letzte womit (für den Funk) */
  gespielt = 0;
  pech = 0;

  constructor(
    private readonly g: Game,
    def: readonly { x: number; z: number }[],
  ) {
    // (gemischt, in jeder Partie anders)
    const topf = def.map((_, i) => TOPF[i % TOPF.length]);
    for (let i = topf.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [topf[i], topf[j]] = [topf[j], topf[i]];
    }
    this.list = def.map((a, i) => ({ ...a, was: topf[i], t: -1, fertig: false }));
  }

  schuss(_ax: number, _az: number, bx: number, bz: number): void {
    for (const a of this.list) if (a.t < 0 && Math.abs(bx - a.x) < 0.62 && Math.abs(bz - a.z) < 0.62) this.einsatz(a);
  }
  druckwelle(x: number, z: number, R: number): void {
    for (const a of this.list) if (a.t < 0 && Math.hypot(a.x - x, a.z - z) < R) this.einsatz(a);
  }
  private einsatz(a: Automat): void {
    a.t = 0;
    this.g.sfx.play(walzen, this.g.volAt(a.x, a.z));
  }

  /** Davor: die freie Seite, die dem Spieler am nächsten ist */
  private davor(a: Automat): { x: number; z: number; a: number; b: number } | undefined {
    const { g } = this;
    return ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      .map(([p, q]) => ({ x: a.x + p, z: a.z + q, a: p, b: q }))
      .filter((p) => !g.arena.collides(p.x, p.z, 0.3))
      .sort((p, q) => Math.hypot(p.x - g.x, p.z - g.z) - Math.hypot(q.x - g.x, q.z - g.z))[0];
  }

  private zahlt(a: Automat): void {
    const { g } = this;
    a.fertig = true;
    this.gespielt++;
    if (a.was === 'tod' || a.was === 'bombe') this.pech++;
    const c = FARBE[a.was];
    const p = this.davor(a);
    if (!p) return;
    if (a.was === 'bombe') {
      g.explode(a.x + p.a * 0.6, 0.8, a.z + p.b * 0.6, KNALL.R, KNALL.brut, 7);
      g.sfx.play(klirr, g.volAt(a.x, a.z));
      g.flashes.push({ x: p.x, y: 1, z: p.z, radius: 7, col: c, t: 0, life: 0.4, ball: 0 });
      const d = Math.hypot(g.x - p.x, g.z - p.z) - PLAYER_R;
      if (d < KNALL.R && g.arena.los(p.x, p.z, g.x, g.z, g.arena.shot)) g.hurt(KNALL.selbst * Math.min(1, 1.2 - d / KNALL.R), a.x, a.z, 'automat');
      return;
    }
    g.flashes.push({ x: p.x, y: 1, z: p.z, radius: 5, col: c, t: 0, life: 0.4, ball: 0 });
    if (a.was === 'tod') {
      g.parts.burst(p.x, 0.6, p.z, 30, c, 3, 0.8, 0.05, 2);
      g.director.spawnPack('imp', trupp(g.diff, 3), { x: p.x, z: p.z });
      return;
    }
    // Münzen sprudeln, und dazwischen liegt, was man brauchen kann
    g.sfx.play(muenzen, g.volAt(a.x, a.z));
    for (let i = 0; i < (a.was === 'gold' ? 90 : 34); i++) g.parts.spawn(a.x + p.a * 0.55 + rand(-0.25, 0.25) * Math.abs(p.b), 0.45, a.z + p.b * 0.55 + rand(-0.25, 0.25) * Math.abs(p.a), p.a * rand(0.6, 3) + rand(-0.8, 0.8), rand(1, 3.6), p.b * rand(0.6, 3) + rand(-0.8, 0.8), rand(0.7, 1.6), rand(0.025, 0.045), i % 4 ? [1, 0.78, 0.26] : [1, 0.96, 0.7], 8, 0.9);
    const leg = (kind: 'heart' | 'ward' | 'mun', k: number, mehr: { cal?: Kaliber; zahl?: number } = {}): void => {
      const x = p.x + p.b * k * 0.4,
        z = p.z + p.a * k * 0.4;
      g.pickups.push({ x, z, y: g.arena.groundAt(x, z) + 0.3, kind, t: 0, ttl: 1e9, orbit: false, homing: false, ...mehr });
    };
    if (a.was === 'herz') leg('heart', 0);
    else if (a.was === 'gold') leg('ward', 0), (g.score += 777);
    else leg('mun', -1, { cal: 'schrot', zahl: 10 }), leg('mun', 1, { cal: 'neun', zahl: 60 });
  }

  update(dt: number): void {
    const { g } = this;
    for (const a of this.list) {
      if (a.t < 0) continue;
      const vor = a.t;
      a.t += dt;
      const ende = LAUF + (a.was === 'bombe' ? TICKT : 0.2);
      if (!a.fertig && a.t >= ende) this.zahlt(a);
      if (!a.fertig && a.t > LAUF && Math.floor(vor * 8) !== Math.floor(a.t * 8)) {
        const p = this.davor(a);
        if (p) for (let i = 0; i < 4; i++) g.parts.spawn(a.x + p.a * 0.56, 1.3, a.z + p.b * 0.56, p.a + rand(-1, 1), rand(0, 2), p.b + rand(-1, 1), 0.4, 0.03, FARBE[a.was], 5, 1);
      }
      // (danach zuckt es hin und wieder aus der gesprungenen Scheibe)
      if (a.t > LAUF + STEHT + 2 && Math.random() < dt * 0.12 && Math.hypot(a.x - g.x, a.z - g.z) < 9) {
        const p = this.davor(a);
        if (p) for (let i = 0; i < 6; i++) g.parts.spawn(a.x + p.a * 0.55, 1.3, a.z + p.b * 0.55, p.a + rand(-1, 1), rand(0, 1.5), p.b + rand(-1, 1), 0.5, 0.025, [1, 0.8, 0.4], 7, 1);
      }
    }
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    for (const a of this.list) {
      const d = Math.hypot(a.x - cam.x, a.z - cam.z);
      const c = FARBE[a.was];
      if (d > 30) continue;
      const laeuft = a.t >= 0 && !a.fertig,
        steht = a.t > LAUF && a.t < LAUF + STEHT;
      if (a.t < 0) {
        const k = 0.8 + 0.2 * Math.sin(time * 3 + a.x * 2 + a.z);
        if (d < 14) r.lights.add(a.x, 1.2, a.z, 2.8, 0.26 * k, 0.09 * k, 0.34 * k);
        continue;
      }
      if (laeuft || steht) {
        const k = laeuft ? 0.3 + 0.14 * Math.sin(time * 40) : 0.5;
        r.lights.add(a.x, 2.3, a.z, 4.6, c[0] * k, c[1] * k, c[2] * k);
      }
      const aus = a.t > LAUF + STEHT || (a.fertig && a.was === 'bombe') ? r.prop('tu_automat_aus', d, 1) : null;
      for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if ((cam.x - a.x) * p + (cam.z - a.z) * q < 0.5) continue;
        r.lights.sample(a.x + p * 0.8, 1.2, a.z + q * 0.8, tmpL, 0.25);
        // (das Fenster leuchtet selbst: im Licht des Saals bliebe davon nur Weiß)
        for (let c = 0; c < 3; c++) tmpL[c] = Math.min(0.55, tmpL[c]);
        // (x0..x1 quer über die Seite, von links nach rechts gesehen)
        const flach = (sprite: string, u0: number, u1: number, y0: number, y1: number, o: number): void => {
          const rect = r.prop(sprite, d, u1 - u0);
          if (rect) r.world.wallQuad(rect, a.x + p * o - q * (u0 - 0.5) * -1, a.z + q * o + p * (u0 - 0.5) * -1, a.x + p * o - q * (u1 - 0.5) * -1, a.z + q * o + p * (u1 - 0.5) * -1, y0, y1, 0, 0, rect.w, rect.h, tmpL);
        };
        if (aus) flach('tu_automat_aus', 0, 1, 0, 2, 0.506);
        else if (a.t < LAUF) {
          flach('tu_walze' + (Math.floor(a.t * 18) & 3), 0.125, 0.875, 2 - 62 / 64, 1.5, 0.506);
        } else flach('tu_walze_' + a.was, 0.125, 0.875, 2 - 62 / 64, 1.5, 0.506);
      }
    }
  }
}
