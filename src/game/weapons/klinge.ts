// Die Klinge der Machete: Sie schießt nicht, sie schlägt. Drei Hiebe folgen aufeinander – von rechts, mit dem Handrücken zurück, dann von oben. Die
// ersten beiden fahren durch alles, was vor ihm steht; der dritte trifft nur, was er direkt vor sich hat, reicht dafür weiter und spaltet auch Schilde.
// Wer zu lange wartet (PAUSE), fängt wieder beim ersten an. Wen sie zerlegt, der steht nicht wieder auf, und er lässt mehr Munition fallen
// (Arsenal.falls): Dafür muss man heran.
//
// Von außen: das Arsenal ruft hieb (beim Abdrücken) und update (jedes Bild); hud/arsenal.ts liest, welcher Hieb gerade läuft (n) und wie blutig sie ist.
import { angDiff, clamp, rand } from '../../core/util';
import type { RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { EYE, S_DYING } from '../common';
import type { WaffenDef } from '../data/arsenal';
import type { Enemy } from '../entities';
import type { Game } from '../game';

/** So lange (s) nach dem Abdrücken ist sie mitten im Bild: Dann trifft sie */
export const TRIFFT = 0.085;
/** So lange nach dem Ende eines Hiebs wartet der nächste auf ihn */
const PAUSE = 0.55;
/** Ein Treffer lässt das Bild so lange stocken: jeder Hieb, der dritte */
const STOCKT = [0.035, 0.075] as const;
/** Wen sie trifft, der taumelt so lange; die Schweren nur unter dem dritten */
const TAUMELT = 0.25,
  SCHWER_AB = 14;
/** So weit (Höhe) reicht sie hinauf und hinab */
const HOCH = 1.4;
/** So viel Blut bringt ein Treffer (0..1), so viel tropft in der Sekunde ab */
const BLUT = 0.22,
  TROPFT = 0.045;
const FUNKE: RGB = [1, 0.86, 0.6];

type Klingenwerte = NonNullable<WaffenDef['klinge']>;

export class Klinge {
  /** Welcher Hieb läuft oder eben lief: 0 von rechts, 1 zurück, 2 von oben */
  n = 0;
  /** ... und welcher der nächste ist */
  next = 0;
  /** 0..1 */
  blut = 0;
  /** trifft sie gerade? (Wer jetzt fällt, fiel durch sie) */
  schneidet = false;
  /** für die Auswertung: Treffer, Gefallene */
  readonly log = { hits: 0, kills: 0 };
  /** Zeit, bis sie trifft (s; < 0 = kein Hieb in der Luft), und bis die Folge vergessen ist */
  private bis = -1;
  private rest = 0;
  private werte: Klingenwerte | null = null;
  private dmg = 0;

  constructor(private readonly g: Game) {}

  /** So blutig sieht sie aus: 0 sauber, 1 befleckt, 2 triefend */
  get stufe(): 0 | 1 | 2 {
    return this.blut < 0.12 ? 0 : this.blut < 0.55 ? 1 : 2;
  }

  /** Er holt aus. Liefert, um wie viel länger dieser Hieb dauert als die anderen */
  hieb(werte: Klingenwerte, dmg: number, pace: number): number {
    const { g } = this;
    this.n = this.next;
    this.next = (this.n + 1) % 3;
    const lang = this.n === 2 ? werte.dritter.pace : 1;
    this.rest = pace * lang + PAUSE;
    this.bis = TRIFFT;
    this.werte = werte;
    this.dmg = this.n === 2 ? werte.dritter.dmg : dmg;
    // (der Kopf geht ein wenig mit)
    g.roll = clamp(g.roll + [0.012, -0.012, 0][this.n], -0.12, 0.12);
    g.sfx.play(klang.schwung, this.n);
    return lang;
  }

  /** Jedes Bild. `haelt`: Er hat sie in der Hand */
  update(dt: number, haelt: boolean): void {
    this.blut = Math.max(0, this.blut - dt * TROPFT);
    this.rest -= dt;
    if (!haelt || this.rest <= 0) this.next = 0;
    if (!haelt) this.bis = -1;
    if (this.bis < 0) return;
    this.bis -= dt;
    if (this.bis <= 0) {
      this.bis = -1;
      this.trifft();
    }
  }

  private trifft(): void {
    const { g, n } = this;
    const { weit, bogen, dritter } = this.werte!;
    const spaltet = n === 2;
    const R = spaltet ? dritter.weit : weit,
      B = spaltet ? dritter.bogen : bogen;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    // wohin es sie reißt: vor allem weg, bei den ersten beiden auch zur Seite, mit der Klinge
    const quer = [-0.5, 0.5, 0][n];
    let hits = 0,
      kills = 0;
    g.turm?.glas.schuss(g.x, g.z, g.x + fx * R, g.z + fz * R);
    this.schneidet = true;
    g.rend = true;
    for (const e of [...g.enemies]) {
      const d = this.inReichweite(e, R, B);
      if (d < 0) continue;
      const nx = (e.x - g.x) / (d || 1),
        nz = (e.z - g.z) / (d || 1);
      const y = e.y + e.def.fly + e.def.h * (spaltet ? 0.75 : rand(0.45, 0.65));
      const an = Math.max(0.1, d - e.def.radius * 0.6);
      const stoss = spaltet ? 1.3 : 0.85;
      const blutet = g.gore.bits(e) !== null;
      g.damage(e, this.dmg, (nx - fz * quer) * stoss, (nz + fx * quer) * stoss, g.x + nx * an, y, g.z + nz * an, true, spaltet);
      hits++;
      if (blutet) this.blut = Math.min(1, this.blut + BLUT * (spaltet ? 1.6 : 1));
      if (e.state === S_DYING) kills++;
      else if (e.type !== 'lord' && (spaltet || e.def.hp < SCHWER_AB)) g.brood.stun(e, TAUMELT);
    }
    g.rend = false;
    this.schneidet = false;
    // (auch ein Klageschrei zerplatzt an ihr)
    if (g.shots.list.length) g.gun.quell(g.x + fx * R * 0.6, g.z + fz * R * 0.6, R * 0.7);
    this.log.hits += hits;
    this.log.kills += kills;
    if (hits) {
      g.dash.stop = Math.max(g.dash.stop, STOCKT[spaltet ? 1 : 0]);
      g.feel.ram(spaltet ? 0.7 : 0.28);
      g.shake = Math.min(1.5, g.shake + (spaltet ? 0.55 : 0.22));
      g.sfx.play(klang.schnitt, spaltet, kills > 0);
    } else this.stein(fx, fz);
  }

  /** So weit weg ist er – oder −1, wenn sie ihn nicht erreicht */
  private inReichweite(e: Enemy, R: number, B: number): number {
    const { g } = this;
    if (!g.solidFoe(e)) return -1;
    const dx = e.x - g.x,
      dz = e.z - g.z;
    const d = Math.hypot(dx, dz);
    if (d > R + e.def.hitR) return -1;
    if (e.type === 'bat' ? g.bat.aloft(e, d) : Math.abs(e.y - g.y) > HOCH) return -1;
    // (wer an ihm klebt, den trifft sie auch halb von der Seite)
    if (d > 0.3 && Math.abs(angDiff(Math.atan2(dz, dx), g.yaw)) > B + Math.asin(Math.min(1, e.def.hitR / d)) * 0.7) return -1;
    return g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot) ? d : -1;
  }

  /** Niemand da: Steht er vor einer Mauer, kratzt sie daran, und es sprüht */
  private stein(fx: number, fz: number): void {
    const { g } = this;
    const weit = 1.5;
    const y = g.y + EYE - 0.12;
    const t = g.arena.rayLevel(g.x, g.z, y, fx, fz, weit);
    if (t >= weit) return;
    const x = g.x + fx * (t - 0.05),
      z = g.z + fz * (t - 0.05);
    const quer = [-3, 3, 0][this.n];
    for (let i = 0; i < 9; i++) g.parts.spawn(x, y, z, -fx * rand(0.4, 2) - fz * (quer + rand(-1.5, 1.5)), rand(0.2, 2.6), -fz * rand(0.4, 2) + fx * (quer + rand(-1.5, 1.5)), rand(0.15, 0.4), 0.022, FUNKE, 9, 1, true);
    g.fumes.struck(x, y, z, fx, fz, FUNKE);
    g.shake = Math.min(1.5, g.shake + 0.16);
    g.sfx.play(klang.stein);
  }
}
