// Die Knochenorgel des Beinhauses: wer sie spielt, zieht die Fallgitter. Sobald sich ein Wechsel ankündigt, hebt der Organist
// den Kopf und greift in die Manuale, bis die Gitter gefallen sind; aus den Pfeifen bläst grüner Dunst. Dazu die Rose in
// der Schauseite: jedes ihrer zwölf Blätter gehört zu einem Gitter – grün = der Weg ist frei, rot = versperrt, gelb
// flackernd = es wechselt gleich.
//
// Die Arena nennt beides in `organ`. An den Gittern selbst ändert sich hier nichts (siehe gates.ts), nur zu sehen und zu
// hören ist es. Scene ruft init(), update() und draw().
import type { Game } from '../game';
import type { Gate } from '../arena';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import { PETALS, ROSE, rosePetal, type Petal } from '../../art/rose';
import { WHITE } from '../common';
import { GATE_DUE, GATE_FREE, GATE_SHUT } from './gates';

const tmpL: [number, number, number] = [1, 1, 1];
const tmpC: [number, number, number] = [1, 1, 1];
/** Schritte, über die man die Orgel noch hört */
const HEARD = 34;
/** Anschläge je Sekunde, und so lange steht ein Akkord */
const TEMPO = 1.35;
const BREATH: RGB[] = [
  [0.24, 1, 0.65],
  [0.55, 1, 0.8],
];

export class Orgel {
  /** Gitter zu den Blättern der Rose, oben (Norden) beginnend im Uhrzeigersinn */
  private petals: Gate[] = [];
  /** Lage der Blätter im Bild */
  private at: Petal[] = [];
  /** > 0: es wird noch gespielt (s) */
  private play = 0;
  private beat = 0;
  private chord = 0;

  constructor(private readonly g: Game) {}

  init(): void {
    const A = this.g.arena;
    this.petals = [];
    this.play = 0;
    if (!A.def.organ) return;
    if (A.gates.length !== PETALS) throw new Error(`Arena ${A.def.id}: die Rose hat ${PETALS} Blätter, die Karte ${A.gates.length} Gitter`);
    const { altar } = A.def;
    // der Reihe nach um den Altar; das erste ist das, das am genauesten im Norden liegt
    const turn = (gt: Gate): number => {
      const a = Math.atan2(gt.x - altar.x, altar.z - gt.z);
      return a < -0.05 ? a + Math.PI * 2 : a;
    };
    this.petals = A.gates.slice().sort((p, q) => turn(p) - turn(q));
    if (!this.at.length) for (let k = 0; k < PETALS; k++) this.at.push(rosePetal(k));
  }

  update(dt: number): void {
    const g = this.g;
    const o = g.arena.def.organ;
    if (!o) return;
    if (g.gates.shiftIn > 0) this.play = 1.1;
    else this.play -= dt;
    if (this.play <= 0) {
      this.beat = 0;
      return;
    }
    this.beat -= dt;
    if (this.beat > 0) return;
    this.beat = 1 / TEMPO;
    this.chord++;
    const d = Math.hypot(o.x - g.x, o.z - g.z);
    g.sfx.boneOrgan(clamp(1.1 - d / HEARD, 0.16, 1), this.chord, 1.5);
    if (d < 26) for (const [x, y, z] of o.pipes) for (let i = 0; i < 2; i++) g.parts.spawn(x + rand(-0.1, 0.1), y, z, rand(-0.2, 0.2), rand(0.2, 0.7), rand(0.3, 1), rand(0.6, 1.3), rand(0.03, 0.06), BREATH[i], -0.4, 1);
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const g = this.g;
    const o = g.arena.def.organ;
    if (!o) return;
    const L = r.lights;
    // ---- der Organist
    if ((o.x - cam.x) ** 2 + (o.z - cam.z) ** 2 < 900) {
      const rect = r.prop('bh_organist' + (this.play > 0 ? 1 + (Math.floor(time * TEMPO * 4) & 3) : 0), Math.hypot(o.x - cam.x, o.z - cam.z))!;
      const u = rect.ppu ?? 32;
      L.sample(o.x, o.y + 0.8, o.z, tmpL, 0.4);
      r.world.billboard(rect, rx, rz, o.x, o.y, o.z, rect.w / u, rect.h / u, tmpL, WHITE);
    }
    // ---- die Rose: Glas in zwölf Blättern
    const { x, y, z, w } = o.rose;
    const s = w / ROSE,
      far = Math.hypot(x - cam.x, z - cam.z);
    this.petals.forEach((gt, k) => {
      const rect = r.prop('bh_blatt' + k, far)!;
      const p = this.at[k];
      const due = g.gates.due(gt);
      let c: RGB = g.gates.down(gt) ? GATE_SHUT : GATE_FREE;
      if (due && Math.sin(time * 22) > 0) c = GATE_DUE;
      // das Glas lebt vom Licht dahinter: es atmet, jedes Blatt für sich
      const m = 0.78 + 0.14 * Math.sin(time * 0.9 + k * 2.1);
      tmpC[0] = c[0] * m;
      tmpC[1] = c[1] * m;
      tmpC[2] = c[2] * m;
      const x0 = x - w / 2 + p.x * s,
        y1 = y + w / 2 - p.y * s;
      r.world.wallQuad(rect, x0, z, x0 + p.pix.w * s, z, y1 - p.pix.h * s, y1, 0, 0, rect.w, rect.h, WHITE, tmpC, 0.45);
    });
  }
}
