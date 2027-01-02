// Das Geld im Turm. Wer fällt, bezahlt: Scheine lösen sich von ihm und fliegen einem zu, niemand muss sie einsammeln. Dazu gibt es Geld für jede
// geschaffte Etage, für jede volle Seelenschale (rules/souls.ts) und viel davon für jede gerettete Geisel (geisel.ts). Ausgegeben wird es im Aufzug (laden.ts). Mit den Punkten hat es nichts zu tun.
//
// Gezählt wird es sofort; was noch fliegt, fehlt nur in der Anzeige. So geht nichts verloren, wenn die Etage endet.
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { kassiert, raschelt } from '../../klang/turm';
import type { Enemy } from '../entities';
import type { Game } from '../game';

/** So viel bringt einer je Punkt Gefährlichkeit (EnemyDef.cost), wenn die Etage so voll ist wie gedacht */
const JE = 2;
/** Was einzeln kommt, gleich auf welcher Stufe, hat seinen festen Preis */
const FUERST = 300,
  JAEGER = 200,
  KURIER = 40;
/** Für eine geschaffte Etage, für eine volle Seelenschale und für eine Geisel (die einen Segen wert ist – oder etwas anderes schenkt und dazu weniger Geld): auf der untersten, und so viel mehr je Etage
 * darüber. Oben kostet auch ein Segen mehr */
const LOHN = { etage: [150, 10], schale: [100, 10], geisel: [400, 50], dazu: [200, 25] } as const;
/** Gier (Segen): so viel mehr bringt im Turm jeder Tote, je Stufe */
const GIER = 0.25;
/** Ein Schein steht für so viel, und mehr als so viele fliegen nicht auf einmal */
const SCHEIN = 12,
  HOECHSTENS = 8;
/** So lange (s) fliegt einer, und so lange steht daneben, was eben dazukam */
const FLUG = 0.6,
  ZEIGT = 1.3;
/** So breit (Schritt) ist er */
const BREIT = 0.2;
export const GELD: RGB = [0.5, 1, 0.64];
const tmpL: [number, number, number] = [1, 1, 1];

interface Schein {
  x: number;
  y: number;
  z: number;
  t: number;
  n: number;
}

export class Kasse {
  /** Was er hat */
  geld = 0;
  /** ... und was er auf dieser Etage verdient hat (für die Auswertung) */
  verdient = 0;
  /** Was eben ankam, und so lange (s) steht es noch da */
  neu = { n: 0, t: 0 };
  private rest = 0;
  private stumm = 0;
  private fliegt: Schein[] = [];

  constructor(private readonly g: Game) {}

  /** So viel steht im Bild: was noch fliegt, ist noch nicht da */
  get zeigt(): number {
    return this.geld - this.fliegt.reduce((n, s) => n + s.n, 0);
  }

  /** Der Spieler hat einen erlegt. Wo weniger kommen (probe.ts), ist jeder entsprechend mehr wert: Eine Etage bringt auf jeder Stufe gleich viel */
  kill(e: Enemy): void {
    const { g } = this;
    const fest = e.type === 'lord' ? FUERST : e.jagt ? JAEGER : e.bote ? KURIER : 0;
    this.rest += (fest || (JE * e.def.cost) / g.diff.flow) * (1 + GIER * g.perks.greed);
    const n = Math.floor(this.rest);
    this.rest -= n;
    this.gibt(n, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z);
  }

  /** Was es hier für eine Tat gibt */
  lohn(wofuer: keyof typeof LOHN): number {
    const [unten, mehr] = LOHN[wofuer];
    return unten + mehr * (this.g.turm!.def.etage ?? 0);
  }

  /** Die Seelenschale am Waffenschrank ist voll: Sie zahlt aus */
  schale(x: number, y: number, z: number): void {
    const { g } = this;
    const n = this.lohn('schale');
    this.gibt(n, x, y, z);
    g.notes.tick('KILL BONUS - $' + n, GELD, 2.6);
    g.flashes.push({ x, y, z, radius: 6, col: GELD, t: 0, life: 0.5, ball: 0 });
    g.sfx.play(kassiert);
  }

  /** So viel kommt dazu, und von dort kommt es geflogen */
  gibt(n: number, x: number, y: number, z: number): void {
    if (n <= 0) return;
    this.geld += n;
    this.verdient += n;
    const zahl = Math.min(HOECHSTENS, n, Math.ceil(n / SCHEIN));
    for (let i = 0; i < zahl; i++) {
      // (der letzte trägt, was beim Teilen übrig bleibt)
      const teil = i < zahl - 1 ? Math.floor(n / zahl) : n - Math.floor(n / zahl) * (zahl - 1);
      this.fliegt.push({ x: x + rand(-0.35, 0.35), y: y + rand(-0.2, 0.3), z: z + rand(-0.35, 0.35), t: -i * 0.06, n: teil });
    }
  }

  /** Reicht es, ist es weg */
  zahlt(n: number): boolean {
    if (n > this.geld) return false;
    this.geld -= n;
    return true;
  }

  update(dt: number): void {
    this.neu.t = Math.max(0, this.neu.t - dt);
    this.stumm -= dt;
    for (const s of this.fliegt) {
      s.t += dt;
      if (s.t < FLUG) continue;
      this.neu = { n: s.n + (this.neu.t > 0 ? this.neu.n : 0), t: ZEIGT };
      if (this.stumm > 0) continue;
      this.stumm = 0.09;
      this.g.sfx.play(raschelt);
    }
    this.fliegt = this.fliegt.filter((s) => s.t < FLUG);
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const { g } = this;
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    for (const s of this.fliegt) {
      const u = Math.max(0, s.t / FLUG) ** 1.7;
      const x = s.x + (g.x - s.x) * u,
        y = s.y + (g.y + 0.42 - s.y) * u + 0.45 * Math.sin(u * Math.PI),
        z = s.z + (g.z - s.z) * u;
      const d = Math.hypot(x - cam.x, z - cam.z);
      // (vor den Augen werden sie klein: Sie sollen nichts verdecken)
      const b = BREIT * Math.min(1, d / 2.2);
      const rect = r.prop('tu_geld', d, b);
      if (!rect || d < 0.45) continue;
      // (sie flattern)
      const w = b * (0.45 + 0.55 * Math.abs(Math.cos(time * 9 + s.x * 7)));
      r.lights.sample(x, y, z, tmpL, 0.5);
      r.world.billboard(rect, rx, rz, x, y, z, w, (b * rect.h) / rect.w, tmpL, [1, 1, 1], 1, 0, 0.06);
      r.add.disc(rx, rz, x, y + 0.05, z, b * 0.8, GELD[0], GELD[1], GELD[2], 0.1);
    }
  }
}
