// Die Leere zwischen den schwebenden Inseln (CellType.abyss): wer über den Rand tritt, stürzt. Den Spieler speit sie wieder aus, wo er zuletzt
// festen Boden unter sich hatte – das kostet Leben. Die Brut behält sie: wer sie hinabstößt, spart sich die Schüsse, und es zählt für ihn.
//
// Von außen: ai/brood.ts meldet, wer fällt (sinks), app/picture.ts liest `deep` (das Bild versinkt im Dunkel), dev/ die Auswertung.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import { PLAYER_R } from '../common';
import { sturz, wiederkehr } from '../../klang/sonnengrab';

/** Kaltes Violett: was die Leere wieder hergibt */
export const LEERE_COL: RGB = [0.72, 0.5, 1];
/** So tief fällt der Spieler, bis sie ihn ausspeit; was das kostet; und so lange trifft ihn danach nichts */
const DEEP = 7,
  HARM = 16,
  SPARE = 1.5;
/** Riss ihn der Sog hinab, hält er ihn erst wieder, wenn er vorbei ist (und so lange klingt er aus) */
const CALM = 0.7;
/** So tief unter dem Rand ist es um die Brut geschehen */
const GONE = 3.5;
/** Fester Boden ist, wo rundum so weit keine Leere gähnt */
const FIRM = 0.75;

export class Leere {
  /** 0..1: so tief ist der Spieler schon gefallen */
  deep = 0;
  /** Für die Auswertung: Stürze des Spielers – und wie viele von der Brut sie verschlungen hat */
  falls = 0;
  lost = 0;
  /** so lange lässt der Sog ihn nach einem Sturz noch in Ruhe (sonst zerrte er ihn vom Rand gleich wieder hinab) */
  hold = 0;
  /** hier stand er zuletzt fest, und so hoch war der Boden, von dem er fiel */
  private safe = { x: 0, z: 0 };
  private edge = 0;

  constructor(private readonly g: Game) {}

  get on(): boolean {
    return this.g.arena.hasAbyss;
  }

  init(): void {
    const { g } = this;
    this.safe = { x: g.x, z: g.z };
    this.edge = g.y;
    this.deep = this.hold = 0;
  }

  /** Wohin die Brut läuft: zu ihm – oder dorthin, wo er landet, solange er über der Leere hängt */
  get foot(): { x: number; z: number } {
    const { g } = this;
    if (g.wurf.flight) return { x: g.wurf.flight.x1, z: g.wurf.flight.z1 };
    return g.arena.inAbyss(g.x, g.z) ? this.safe : g;
  }

  private firm(x: number, z: number): boolean {
    const A = this.g.arena;
    for (const [dx, dz] of [[0, 0], [FIRM, 0], [-FIRM, 0], [0, FIRM], [0, -FIRM]]) if (A.inPit(x + dx, z + dz)) return false;
    return !A.collides(x, z, PLAYER_R);
  }

  update(dt: number): void {
    const { g } = this;
    const A = g.arena;
    this.hold = Math.max(0, this.hold - dt);
    const over = A.groundBox(g.x, g.z, PLAYER_R) < -9;
    if (!over || g.wurf.flight || g.dead) {
      this.edge = g.y;
      this.deep = Math.max(0, this.deep - dt * 2.5);
      if (!over && g.vy === 0 && !g.wurf.flight && this.firm(g.x, g.z)) this.safe = { x: g.x, z: g.z };
      return;
    }
    this.deep = clamp((this.edge - g.y - 0.6) / (DEEP - 0.6), 0, 1);
    if (g.y < this.edge - DEEP) this.spit();
  }

  /** Sie speit ihn wieder aus. */
  private spit(): void {
    const { g } = this;
    const { x, z } = this.safe;
    this.falls++;
    this.hold = g.sog.left > 0 ? g.sog.left + CALM : 0;
    g.x = x;
    g.z = z;
    g.y = g.eyeY = g.arena.groundBox(x, z, PLAYER_R);
    g.vy = g.pvx = g.pvz = 0;
    this.edge = g.y;
    g.rings.push({ x, z, radius: 3.4, col: LEERE_COL, t: 0, life: 0.5, glow: 1 });
    g.flashes.push({ x, y: g.y + 1, z, radius: 8, col: LEERE_COL, t: 0, life: 0.4, ball: 0 });
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.283,
        d = rand(0.3, 1.3);
      g.parts.spawn(x + Math.cos(a) * d, g.y + 0.05, z + Math.sin(a) * d, Math.cos(a) * 0.6, rand(1, 4.5), Math.sin(a) * 0.6, rand(0.3, 0.8), 0.045, LEERE_COL, 3, 1);
    }
    g.sfx.play(wiederkehr());
    g.iframes = 0;
    // (der Pfeil am Bildrand zeigt nach vorn: dort ging es hinab)
    g.hurt(HARM, x + Math.cos(g.yaw), z + Math.sin(g.yaw), 'leere');
    g.iframes = Math.max(g.iframes, SPARE);
    g.learn('leere');
  }

  /** Fällt dieser eben in die Leere? Ist er tief genug, holt sie ihn: true = es gibt ihn nicht mehr. */
  sinks(e: Enemy): boolean {
    const { g } = this;
    if (e.vy >= 0 || !g.arena.inAbyss(e.x, e.z) || e.y > g.arena.hoverAt(e.x, e.z) - GONE) return false;
    // (den Jäger im Turm beim ersten Mal nicht)
    if (e.jagt && g.turm!.jaeger.entkommt(e)) return true;
    this.lost++;
    g.sfx.play(sturz(g.volAt(e.x, e.z), e.def.h));
    g.kill(e, true);
    e.gone = true;
    return true;
  }
}
