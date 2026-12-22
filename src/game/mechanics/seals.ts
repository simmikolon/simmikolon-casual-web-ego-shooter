// Eissiegel (Frostwarte): die Durchgänge zu den hinteren Bereichen sind mit Eis verschlossen. Das
// Siegel, das an der Reihe ist, lädt sich mit Abschüssen; ist es voll, reißt das Eis und birst
// schließlich – die Splitter treffen die Brut davor, der Weg ist frei, das nächste Siegel lädt.
//
// Die Siegel sind Gitter der Arena (A.gates mit seal > 0, A.sealed); die Fallgitter laufen dann
// nicht. Von außen lesen das HUD (Stand, Karte) und dev/sim.ts (Auswertung: log).
import type { Gate } from '../arena';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import { INTRO_TIME, RIME, S_DYING, WHITE } from '../common';

/** So lange reißt ein geladenes Siegel, bevor es birst */
const SEAL_BREAK = 3.2;
/** Seine Splitter treffen die Brut in diesem Umkreis */
const SEAL_BLAST = 2.8,
  SEAL_DMG = 8;
/** Ein Siegel hört man auch aus der Ferne brechen – die Arena ist groß */
const sealVol = (d: number): number => clamp(1.15 - d / 30, 0.3, 1);

const tmpL: [number, number, number] = [1, 1, 1];

export class Seals {
  /** Siegel, das gerade geladen wird (ab 1; 0 = keines mehr) – und sein Stand */
  now = 0;
  kills = 0;
  need = 0;
  /** > 0: so viele Sekunden, bis das geladene Siegel birst */
  breakIn = 0;
  private tick = 0;
  /** wann welches Siegel brach (für die Auswertung) */
  log: number[] = [];

  constructor(private readonly g: Game) {}

  /** Alle Siegel sind zu; das erste lädt sich mit den ersten Abschüssen. */
  init(): void {
    const A = this.g.arena;
    for (const gt of A.gates) {
      A.setGate(gt, gt.seal > 0);
      gt.pos = gt.closed ? 0 : 1;
      gt.moving = 0;
    }
    this.now = 0;
    this.kills = 0;
    this.next();
  }

  /** Das nächste Siegel ist an der Reihe – oder keines mehr. */
  private next(): void {
    const seals = this.g.arena.def.seals ?? [];
    this.now = this.now < seals.length ? this.now + 1 : 0;
    // wo weniger Brut kommt, braucht es auch weniger Abschüsse
    this.need = this.now > 0 ? Math.max(1, Math.round(seals[this.now - 1].kills * this.g.diff.flow)) : 0;
  }

  /** Name des Bereichs hinter dem Siegel, das gerade lädt bzw. birst ('' = keines mehr) */
  get name(): string {
    return this.now > 0 ? this.g.arena.def.seals![this.now - 1].name : '';
  }

  /** Gehört dieses Tor zum Siegel, das gerade lädt bzw. birst? */
  due(gt: Gate): boolean {
    return gt.closed && gt.seal > 0 && gt.seal === this.now;
  }

  /** Ein Abschuss lädt das Siegel; ist es voll, beginnt das Eis zu reißen. */
  charge(): void {
    this.kills++;
    if (this.breakIn <= 0 && this.kills >= this.need) this.wake();
  }

  private wake(): void {
    const g = this.g;
    this.breakIn = SEAL_BREAK;
    this.tick = 0.3;
    let near = 1e9;
    for (const gt of g.arena.gates) if (gt.seal === this.now) near = Math.min(near, Math.hypot(gt.x - g.x, gt.z - g.z));
    g.sfx.sealWake(sealVol(near));
  }

  /** Bricht alle Siegel auf einmal (für Sichtprüfungen). */
  openAll(): void {
    const g = this.g;
    const A = g.arena;
    if (!A.sealed) return;
    for (const gt of A.gates) {
      A.setGate(gt, false);
      gt.pos = 1;
    }
    this.now = 0;
    this.breakIn = 0;
    A.computeFlow(g.x, g.z);
  }

  update(dt: number): void {
    if (this.breakIn <= 0) return;
    const g = this.g;
    const A = g.arena;
    this.breakIn -= dt;
    this.tick -= dt;
    const k = clamp(1 - this.breakIn / SEAL_BREAK, 0, 1);
    let near = 1e9;
    for (const gt of A.gates) {
      if (gt.seal !== this.now) continue;
      gt.pos = k;
      near = Math.min(near, Math.hypot(gt.x - g.x, gt.z - g.z));
      // Splitter rieseln aus den Rissen
      if (Math.random() < dt * (8 + 34 * k)) {
        const s = rand(-gt.half, gt.half),
          side = Math.random() < 0.5 ? -1 : 1;
        const x = gt.axis === 0 ? gt.x + side * 0.42 : gt.x + s,
          z = gt.axis === 0 ? gt.z + s : gt.z + side * 0.42;
        const out = side * rand(0.4, 1.8);
        g.parts.spawn(x, rand(0.3, gt.height), z, gt.axis === 0 ? out : 0, rand(-0.4, 0.9), gt.axis === 0 ? 0 : out, rand(0.4, 0.8), 0.05, Math.random() < 0.3 ? WHITE : RIME, 6, 1);
      }
    }
    if (this.breakIn <= 0) {
      this.burst();
      return;
    }
    if (this.tick <= 0) {
      // das Eis knackt, immer schneller
      this.tick = 0.55 - 0.38 * k;
      g.sfx.sealCrack(sealVol(near), k);
      g.shake = Math.min(2.5, g.shake + (0.1 + 0.3 * k) / (1 + near * 0.2));
    }
  }

  /** Das Siegel birst: der Weg ist frei, und die Splitter treffen, was davor steht. */
  private burst(): void {
    const g = this.g;
    const A = g.arena;
    const n = this.now;
    const def = A.def.seals![n - 1];
    // erst die Buchführung – was die Splitter erschlagen, zählt schon für das nächste Siegel
    this.kills = Math.max(0, this.kills - this.need);
    this.breakIn = 0;
    this.next();
    this.log.push(g.time);
    let near = 1e9;
    for (const gt of A.gates) {
      if (gt.seal !== n) continue;
      A.setGate(gt, false);
      gt.pos = 1;
      const dist = Math.hypot(gt.x - g.x, gt.z - g.z);
      near = Math.min(near, dist);
      // der Pfropf zerspringt: Brocken und Splitter fliegen nach beiden Seiten
      for (let i = 0; i < 70; i++) {
        const s = rand(-gt.half, gt.half),
          v = rand(-7, 7),
          w = rand(-1.2, 1.2),
          o = rand(-0.3, 0.3);
        g.parts.spawn(gt.axis === 0 ? gt.x + o : gt.x + s, rand(0.1, gt.height), gt.axis === 0 ? gt.z + s : gt.z + o, gt.axis === 0 ? v : w, rand(0.5, 5), gt.axis === 0 ? w : v, rand(0.5, 1.2), i % 5 === 0 ? 0.11 : 0.055, i % 3 === 0 ? WHITE : RIME, 9, 1);
      }
      g.flashes.push({ x: gt.x, y: gt.height * 0.5, z: gt.z, radius: 11, col: RIME, t: 0, life: 0.5, ball: 1.4 });
      g.rings.push({ x: gt.x, z: gt.z, radius: 5, col: RIME, t: 0, life: 0.5, glow: 1.2 });
      for (const e of g.enemies) {
        if (e.state === S_DYING || e.type === 'lord') continue;
        const dx = e.x - gt.x,
          dz = e.z - gt.z;
        const d = Math.hypot(dx, dz);
        if (d > SEAL_BLAST + e.def.radius) continue;
        const l = d || 1;
        e.kx += (dx / l) * 5;
        e.kz += (dz / l) * 5;
        g.damage(e, SEAL_DMG, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, true, true);
      }
      g.shake = Math.min(2.5, g.shake + 1.6 / (1 + dist * 0.12));
    }
    g.flowT = 0;
    g.screenFlash = Math.max(g.screenFlash, 0.2 / (1 + near * 0.08));
    g.sfx.sealBreak(sealVol(near));
    g.introQueue.push({ title: def.name + ' IST OFFEN', tip: def.hint, col: RIME, time: INTRO_TIME });
    if (this.now > 0 && this.breakIn <= 0 && this.kills >= this.need) this.wake();
  }

  /** Das Eis glimmt von innen – das Siegel, das gerade lädt, umso heller, je voller es ist; reißt es, flackert es. */
  lights(L: LightSet, cam: Camera, time: number, dk: number, reach: number): void {
    const charge = this.need > 0 ? clamp(this.kills / this.need, 0, 1) : 0;
    for (const gt of this.g.arena.gates) {
      if (!gt.closed) continue;
      const d = Math.hypot(gt.x - cam.x, gt.z - cam.z);
      if (d > reach + 6) continue;
      const due = gt.seal === this.now;
      let k = due ? 0.32 + 0.4 * charge + 0.08 * Math.sin(time * 3 + gt.x) : 0.24;
      if (due && this.breakIn > 0) k = 0.8 + 0.35 * Math.sin(time * (16 + 30 * gt.pos));
      k *= (1 - 0.4 * dk) * clamp((reach + 6 - d) / 6, 0, 1);
      L.add(gt.x, 1.3, gt.z, due ? 6.5 : 4.6, RIME[0] * k, RIME[1] * k, RIME[2] * k);
    }
  }

  /**
   * Ein Pfropf aus Eis füllt den Durchgang – von beiden Seiten eine Fläche, knapp hinter der
   * Laibung. Je weiter es reißt, desto heller glüht es aus den Sprüngen.
   */
  draw(r: Renderer, time: number): void {
    const A = this.g.arena;
    const L = r.lights;
    for (const gt of A.gates) {
      if (!gt.closed) continue;
      const due = gt.seal === this.now;
      const breaking = due && this.breakIn > 0;
      const rect = r.rects['icegate' + (breaking ? (gt.pos < 0.34 ? 0 : gt.pos < 0.67 ? 1 : 2) : 0)];
      const top = gt.height;
      const jit = breaking ? Math.sin(time * 61 + gt.x * 3) * 0.012 * (0.4 + gt.pos) : 0;
      const glow = breaking ? 0.25 + 0.5 * gt.pos * (0.6 + 0.4 * Math.sin(time * 23)) : due ? 0.12 + 0.1 * Math.sin(time * 2.4 + gt.z) : 0.05;
      for (const i of gt.cells) {
        const cx = i % A.w,
          cz = (i / A.w) | 0;
        for (const side of [0.12, 0.88]) {
          if (gt.axis === 0) {
            L.sample(cx + (side < 0.5 ? -0.2 : 1.2), 1, cz + 0.5, tmpL, 0.3);
            r.world.wallQuad(rect, cx + side + jit, cz, cx + side + jit, cz + 1, 0, top, 0, 0, 32, top * 32, tmpL, WHITE, glow);
          } else {
            L.sample(cx + 0.5, 1, cz + (side < 0.5 ? -0.2 : 1.2), tmpL, 0.3);
            r.world.wallQuad(rect, cx, cz + side + jit, cx + 1, cz + side + jit, 0, top, 0, 0, 32, top * 32, tmpL, WHITE, glow);
          }
        }
      }
    }
  }
}
