// Die zweite Taste, wo man sie hält oder wo auf einen Druck mehrere Schüsse folgen. Vier Waffen brauchen das:
//
//   Pistole        halten zielt: Der Blick rückt heran, und je länger, desto schwerer wird der Schuss. Loslassen feuert ihn
//   Plasmagewehr   halten merkt sich jeden, über den das Fadenkreuz fährt. Loslassen schickt jedem davon eine Salve
//   Uzi            einmal drücken: Sie schwenkt quer durchs Bild und hält alle Leichten auf, die sie dabei trifft
//   Raketenwerfer  einmal drücken: Drei Raketen fächern auseinander, die mittlere fliegt geradeaus
//
// Solange es läuft, wartet die linke Taste. Alles andere, was die zweite Taste tut, steht im Arsenal selbst (zweitens, update).
//
// Von außen: das Arsenal ruft update; gefeuert wird über Arsenal.schuss, also mit der Munition, die gerade darin steckt. Rules ruft draw (die Klammern),
// hud/arsenal.ts liest ziel, haelt und schwenk, app/picture.ts zoom.
import type { Camera, Renderer } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { S_DYING } from '../common';
import { SCHWER, WAHN, type Zweit } from '../data/arsenal';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Arsenal, Schuss } from './arsenal';

/** Zielen: So lange (s) dauert es, bis es sitzt; dann ist der Schuss so viel schwerer (hat er zwei Pistolen, feuern beide). So viel Tempo kostet es ihn, so
 * weit rückt der Blick heran, und wer kürzer zielt (0..1), gibt einen gewöhnlichen Schuss ab */
const SITZT = 0.6,
  SCHWER_EINE = 3.1,
  SCHWER_ZWEI = 1.8,
  ZIELT_LAST = 0.4,
  HERAN = 0.36,
  KURZ = 0.25;
/** Merken: so weit neben dem Fadenkreuz (Bogenmaß, neben seiner Breite), so weit weg, höchstens so viele, dazwischen so lange (s); so viel Tempo kostet es */
const NEBEN = 0.045,
  FERN = 26,
  VIELE = 8,
  JE_MARKE = 0.07,
  MERKT_LAST = 0.25;
/** ... und so viele Bolzen bekommt jeder */
export const SALVE = 3;
/** Der Schwenk: so weit nach jeder Seite (Bogenmaß), so viele Kugeln je Hand; wen es trifft, der bleibt so lange (s) stehen */
const SCHWENK = 0.62,
  KUGELN = 14,
  STEHT = 0.45;
/** Der Fächer: so weit (Bogenmaß) fliegen die Raketen auseinander */
const FAECHER = 0.21;
/** Alle so viele Sekunden folgt ein Schuss, und so lange (s) dauert es danach, bis sie wieder schießt */
const FOLGT = { markiert: 0.03, schwenkt: 0.026, faecher: 0.085 },
  DANACH = { zielt: 0.38, markiert: 0.2, schwenkt: 0.3, faecher: 1.75 };

export interface Marke {
  wer: Enemy;
  /** so lange (s) ist er schon gemerkt */
  t: number;
}

export class Zweitschuss {
  /** der Finger liegt darauf, und sie zielt oder merkt sich */
  haelt = false;
  /** Pistole, 0..1: so gut sitzt es */
  ziel = 0;
  /** Plasmagewehr: wen er sich gemerkt hat */
  marken: Marke[] = [];
  /** Uzi: so weit neben dem Fadenkreuz (Bogenmaß) ist die in der rechten Hand gerade */
  schwenk = 0;
  /** so weit ist der Blick herangerückt (0..1): Er folgt dem Ziel und gleitet danach zurück */
  private heran = 0;
  private wartet = 0;
  /** kam dieses Bild schon ein update? */
  private wach = false;
  /** was noch aussteht */
  private folge: Schuss[] = [];
  private bis = 0;

  constructor(
    private readonly g: Game,
    private readonly a: Arsenal,
  ) {}

  /** So viel seines Tempos kostet es ihn */
  get last(): number {
    return !this.haelt ? 0 : this.a.zweit?.art === 'markiert' ? MERKT_LAST : ZIELT_LAST;
  }
  /** So viel vom Blickfeld bleibt (1 = alles) */
  get zoom(): number {
    const k = this.heran;
    return 1 - HERAN * k * k * (3 - 2 * k);
  }

  /** Einmal je Bild. `kann`: Sie ist oben, lädt nicht, und es ist etwas darin; `will`: eben erst gedrückt, `halt`: gehalten. Liefert, ob die linke Taste
   * warten muss */
  update(dt: number, art: Zweit | undefined, kann: boolean, will: boolean, halt: boolean): boolean {
    const wartet = kann && this.tut(dt, art, will, halt);
    if (!wartet) this.lass();
    this.wach = true;
    return wartet;
  }

  /** Jedes Bild, auch wenn er nicht handeln kann: Dann lässt er los */
  settle(dt: number): void {
    if (!this.wach) this.lass();
    this.wach = false;
    const hin = this.ziel;
    this.heran = this.heran < hin ? Math.min(hin, this.heran + dt * 4) : Math.max(hin, this.heran - dt * 5);
  }

  private tut(dt: number, art: Zweit | undefined, will: boolean, halt: boolean): boolean {
    const { a } = this;
    if (this.folge.length) {
      this.feuert(dt, art);
      return true;
    }
    if (art === 'schwenkt' || art === 'faecher') {
      if (!will) return false;
      if (a.cool <= 0) this.reiht(art);
      return true;
    }
    if (art !== 'zielt' && art !== 'markiert') return false;
    if (halt || (will && !this.haelt)) {
      if (!this.haelt) {
        this.haelt = true;
        a.kann();
        this.g.sfx.play(klang.gespannt);
      }
      if (a.cool <= 0) art === 'zielt' ? this.zielt(dt) : this.merkt(dt);
      return true;
    }
    if (!this.haelt) return false;
    // (losgelassen: Ist der letzte Schuss noch nicht verklungen, wartet dieser so lange)
    if (a.cool <= 0) art === 'zielt' ? this.schiesst() : this.salve();
    return true;
  }

  /** Vorbei – oder er hat es sich anders überlegt: andere Waffe, nachladen, leer */
  private lass(): void {
    this.haelt = false;
    this.ziel = this.schwenk = 0;
    if (this.marken.length) this.marken = [];
    if (this.folge.length) this.folge = [];
  }

  /** Overdrive macht auch das schneller, schwere Munition langsamer */
  private get pace(): number {
    return (this.g.perks.heavy ? SCHWER.pace : 1) * (this.g.overdrive > 0 ? WAHN : 1);
  }

  // ---------------------------------------------------------------- Mehrere hintereinander

  private feuert(dt: number, art: Zweit | undefined): void {
    const { a, folge } = this;
    // (hat er zwei Uzis, schwenken beide zugleich)
    const takt = (FOLGT[art as keyof typeof FOLGT] ?? 0) / (art === 'schwenkt' ? a.haende.length : 1);
    for (this.bis -= dt; this.bis <= 0 && folge.length && a.ammo > 0; this.bis += takt * this.pace) {
      const s = folge.shift()!;
      if (s.hand?.side === 1) this.schwenk = s.ab ?? 0;
      a.schuss(s);
    }
    if (folge.length && a.ammo > 0) return;
    a.cool = DANACH[art as keyof typeof DANACH] * this.pace;
    this.lass();
  }

  private reiht(art: 'schwenkt' | 'faecher'): void {
    const { a } = this;
    if (art === 'faecher') {
      // (sind keine drei mehr da, fächern die übrigen; eine allein fliegt geradeaus)
      const n = this.g.overdrive > 0 ? 3 : Math.min(3, a.ammo);
      this.folge = Array.from({ length: n }, (_, i) => ({ ab: (i - (n - 1) / 2) * FAECHER, wucht: 0.8 }));
    } else {
      // (die rechte zieht nach links, die linke ihr entgegen: In der Mitte kreuzen sie sich)
      // (sind weniger da, stehen sie weiter auseinander, aber der Schwenk bleibt so breit)
      for (let i = 0; i < KUGELN; i++) for (const hand of a.haende) {
        const n = this.g.overdrive > 0 ? KUGELN : Math.min(KUGELN, hand.ammo);
        if (i < n) this.folge.push({ hand, ab: hand.side * SCHWENK * (1 - (2 * (i + 0.5)) / n), wucht: 1.3, steht: STEHT });
      }
    }
    this.bis = 0;
    a.tat();
  }

  // ---------------------------------------------------------------- Pistole

  private zielt(dt: number): void {
    const vorher = this.ziel;
    this.ziel = Math.min(1, this.ziel + dt / (SITZT * this.pace));
    if (vorher < 1 && this.ziel >= 1) this.g.sfx.play(klang.sitzt);
  }

  private schiesst(): void {
    const { a, ziel } = this;
    const haende = a.haende.filter((h) => h.ammo > 0);
    if (ziel < KURZ) a.schuss();
    else {
      for (const hand of haende) a.schuss({ hand, mal: 1 + ((haende.length > 1 ? SCHWER_ZWEI : SCHWER_EINE) - 1) * ziel, wucht: 1 + 0.9 * ziel, gezielt: true });
      this.g.sfx.play(klang.schwer, ziel);
    }
    a.tat();
    a.cool = (ziel < KURZ ? a.werte().pace : DANACH.zielt) * this.pace;
    this.lass();
  }

  // ---------------------------------------------------------------- Plasmagewehr

  private merkt(dt: number): void {
    const { g, a } = this;
    this.marken = this.marken.filter((m) => !m.wer.gone && g.solidFoe(m.wer));
    for (const m of this.marken) m.t += dt;
    this.wartet -= dt;
    // (mehr, als sie noch beschießen kann, merkt sie sich nicht)
    if (this.wartet > 0 || this.marken.length >= VIELE || (g.overdrive <= 0 && this.marken.length * SALVE >= a.ammo)) return;
    let best: Enemy | null = null,
      bw = Infinity;
    for (const e of g.enemies) {
      if (!g.solidFoe(e) || e.veil > 0.5 || (e.type === 'lord' && e.proof > 0) || this.marken.some((m) => m.wer === e)) continue;
      const dx = e.x - g.x,
        dz = e.z - g.z,
        d = Math.hypot(dx, dz);
      const w = Math.atan2(dz, dx) - g.yaw,
        ab = Math.abs(Math.atan2(Math.sin(w), Math.cos(w)));
      if (d > FERN || ab > NEBEN + e.def.hitR / Math.max(d, 0.6) || ab >= bw || !g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot)) continue;
      best = e;
      bw = ab;
    }
    if (!best) return;
    this.marken.push({ wer: best, t: 0 });
    this.wartet = JE_MARKE;
    g.sfx.play(klang.gemerkt, this.marken.length);
  }

  private salve(): void {
    const alle = this.marken.map((m) => m.wer);
    this.lass();
    if (!alle.length) return;
    // (reihum, damit bei jedem gleich etwas ankommt)
    this.folge = Array.from({ length: alle.length * SALVE }, (_, i) => ({ ziel: alle[i % alle.length] }));
    this.bis = 0;
    this.a.tat();
  }

  /** Um jeden Gemerkten vier Ecken, die sich um ihn schließen */
  draw(r: Renderer, rx: number, rz: number, cam: Camera): void {
    const [cr, cg, cb] = this.a.color;
    for (const { wer: e, t } of this.marken) {
      if (e.state === S_DYING) continue;
      const k = Math.min(1, t / 0.12);
      const breit = Math.max(0.3, e.def.radius * 1.15) * (1.9 - 0.9 * k),
        hoch = e.def.h * 0.5 * (1.35 - 0.3 * k);
      const cy = e.y + e.def.fly + e.def.h * 0.5;
      const d = Math.hypot(e.x - cam.x, e.z - cam.z) || 1;
      // (ein Stück vor ihm, sonst steckten sie in seinem Bild; weit weg dicker, damit man sie noch sieht)
      const vx = e.x + ((cam.x - e.x) / d) * 0.35,
        vz = e.z + ((cam.z - e.z) / d) * 0.35;
      const w = Math.max(0.008, 0.0028 * d),
        lang = Math.min(breit, hoch) * 0.5;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const x = vx + rx * breit * sx,
          z = vz + rz * breit * sx,
          y = cy + hoch * sy;
        const hell = 1 - k;
        for (const [mal, R, G, B, c] of [[2.6, cr, cg, cb, 0.35], [1, 0.62 + 0.38 * hell, 0.8 + 0.2 * hell, 1, 1]] as const) {
          r.add.beam(x, y, z, x - rx * lang * sx, y, z - rz * lang * sx, cam.x, cam.y, cam.z, w * mal, R, G, B, c);
          r.add.beam(x, y, z, x, y - lang * sy, z, cam.x, cam.y, cam.z, w * mal, R, G, B, c);
        }
      }
    }
  }
}
