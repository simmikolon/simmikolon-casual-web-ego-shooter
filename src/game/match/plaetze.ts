// Wo im Deathmatch etwas liegt: Waffen, Herzen, Munition und in der Mitte der Rausch. Die Plätze hängen nur an der Arena – wer sie kennt, weiß, wohin er
// laufen muss. Wird einer geleert, glimmt dort der Ring, bis wieder etwas daliegt.
import { clamp } from '../../core/util';
import type { Renderer, RGB } from '../../gfx/renderer';
import { fundLiegt } from '../../klang/match';
import { KALIBER, WAFFEN } from '../data/arsenal';
import type { Pickup } from '../entities';
import type { Game } from '../game';
import { type Gabe, KEHRT_WIEDER, RAUSCH_ERST, SCHWER, WAFFEN_LIEGEN } from './data';

export interface Platz {
  x: number;
  z: number;
  gabe: Gabe;
  /** was gerade daliegt (null: es kommt in `t` Sekunden wieder) */
  da: Pickup | null;
  t: number;
  /** so lange (s) dauert das jedes Mal */
  pause: number;
}

const HERZ: RGB = [1, 0.42, 0.62],
  RAUSCH: RGB = [1, 0.9, 0.3];
/** Auf je so viele freie Zellen kommt ein Platz; mindestens und höchstens so viele */
const JE = 42,
  WENIG = 10,
  VIEL = 18;
/** In dieser Reihenfolge werden sie belegt, der am weitesten abgelegene zuerst */
const FOLGE = ['waffe', 'waffe', 'heart', 'waffe', 'mun', 'waffe', 'heart', 'waffe', 'waffe', 'mun', 'waffe', 'heart', 'waffe', 'mun', 'waffe', 'heart', 'mun', 'heart'] as const;

const farbe = (g: Gabe): RGB => (g.kind === 'waffe' ? WAFFEN[g.waffe].col : g.kind === 'heart' ? HERZ : g.kind === 'over' ? RAUSCH : [0.75, 0.72, 0.6]);

export class Plaetze {
  readonly alle: Platz[] = [];
  /** Zellen, auf denen man stehen und von denen man überallhin kommt */
  readonly zellen: { x: number; z: number }[] = [];

  constructor(private readonly g: Game) {
    const A = g.arena;
    const { start, altar } = A.def;
    const feld = new Int16Array(A.w * A.h);
    A.fillField(feld, start.x, start.z, true);
    for (let z = 1; z < A.h - 1; z++)
      for (let x = 1; x < A.w - 1; x++) {
        const px = x + 0.5,
          pz = z + 0.5;
        // (unter offenen Gittern liegt nichts: dort könnte eins fallen)
        if (feld[z * A.w + x] < 0 || A.collides(px, pz, 0.42) || A.inPit(px, pz) || A.gates.some((t) => Math.hypot(t.x - px, t.z - pz) < 1.5)) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => A.inPit(px + a, pz + b))) continue;
        this.zellen.push({ x: px, z: pz });
      }
    const n = clamp(Math.round(this.zellen.length / JE), WENIG, VIEL);
    // der Rausch liegt beim Altar, wo sich alle Wege kreuzen; alles andere so weit auseinander wie möglich
    const mitte = this.zellen.reduce((a, b) => (Math.abs(Math.hypot(b.x - altar.x, b.z - altar.z) - 2.2) < Math.abs(Math.hypot(a.x - altar.x, a.z - altar.z) - 2.2) ? b : a));
    this.alle.push({ ...mitte, gabe: { kind: 'over' }, da: null, t: RAUSCH_ERST, pause: KEHRT_WIEDER.over });
    const fern = this.zellen.map((c) => Math.hypot(c.x - mitte.x, c.z - mitte.z));
    let w = 0;
    for (let i = 0; i < n; i++) {
      let b = 0;
      for (let k = 1; k < fern.length; k++) if (fern[k] > fern[b]) b = k;
      const c = this.zellen[b];
      const was = FOLGE[i];
      const gabe: Gabe = was !== 'waffe' ? { kind: was } : w < WAFFEN_LIEGEN.length ? { kind: 'waffe', waffe: WAFFEN_LIEGEN[w++] } : { kind: 'heart' };
      this.alle.push({ ...c, gabe, da: null, t: 0, pause: KEHRT_WIEDER[gabe.kind === 'waffe' && SCHWER.includes(gabe.waffe) ? 'schwer' : gabe.kind] });
      this.zellen.forEach((o, k) => (fern[k] = Math.min(fern[k], Math.hypot(o.x - c.x, o.z - c.z))));
    }
  }

  private lege(p: Platz): void {
    const { g } = this;
    const { gabe } = p;
    // (Munition: für eine der Waffen, die hier liegen)
    const was = gabe.kind === 'mun' ? this.kaliber() : null;
    p.da = {
      x: p.x,
      y: g.arena.groundAt(p.x, p.z) + 0.28,
      z: p.z,
      kind: gabe.kind,
      waffe: gabe.kind === 'waffe' ? gabe.waffe : undefined,
      cal: was ?? undefined,
      zahl: was ? KALIBER[was].box * 2 : undefined,
      t: 0,
      ttl: Infinity,
      orbit: false,
      homing: false,
    };
    g.pickups.push(p.da);
  }
  private kaliber(): keyof typeof KALIBER {
    const da = this.alle.flatMap((p) => (p.gabe.kind === 'waffe' ? [WAFFEN[p.gabe.waffe].kaliber!] : []));
    return da[Math.floor(Math.random() * da.length)];
  }

  update(dt: number): void {
    const { g } = this;
    for (const p of this.alle) {
      if (p.da) {
        // (zieht ihn der Spieler an und läuft dann weg, rutscht es zurück an seinen Platz)
        if (p.da.ttl > 0) {
          const k = 1 - Math.exp(-2 * dt);
          p.da.x += (p.x - p.da.x) * k;
          p.da.z += (p.z - p.da.z) * k;
          continue;
        }
        p.da = null;
        p.t = p.pause;
      }
      if ((p.t -= dt) > 0) continue;
      this.lege(p);
      const c = farbe(p.gabe);
      if (g.time < 1) continue;
      g.parts.burst(p.x, g.arena.groundAt(p.x, p.z) + 0.3, p.z, 10, c, 1.6, 0.6, 0.035, 2);
      g.rings.push({ x: p.x, z: p.z, radius: 1.1, col: c, t: 0, life: 0.5, glow: 0.3 });
      g.sfx.play(fundLiegt(g.volAt(p.x, p.z) * 0.6, p.gabe.kind === 'over'));
    }
  }

  draw(r: Renderer, time: number): void {
    const A = this.g.arena;
    for (const p of this.alle) {
      if (Math.hypot(p.x - this.g.x, p.z - this.g.z) > 30) continue;
      const c = farbe(p.gabe),
        y = A.groundAt(p.x, p.z) + 0.02;
      r.shadows.floorDisc(p.x, y - 0.005, p.z, 0.5, 0, 0, 0, 0.55);
      const a = p.da ? 0.5 + 0.08 * Math.sin(time * 3 + p.x) : 0.16;
      r.add.ring(p.x, y, p.z, 0.46, c[0], c[1], c[2], a);
      // leer: der Ring schließt sich von außen nach innen, bis wieder etwas daliegt
      if (!p.da) r.add.ring(p.x, y, p.z, 0.46 * clamp(1 - p.t / p.pause, 0.05, 1), c[0], c[1], c[2], 0.3);
    }
  }
}
