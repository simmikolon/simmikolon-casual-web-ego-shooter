// Brutpforten: die wenigen Stellen, an denen der Nachschub antritt (entry). Sie wandern mit dem Spieler
// (update, place) und rechnen dabei in Schritten Weg, nicht in Luftlinie.
//
// (Der Schwarm Blutschwingen braucht keine: er kommt von oben, bat.swoopIn.)
import type { Rift } from '../entities';
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import { angDiff, rand } from '../../core/util';
import { SPEED } from '../common';
import { WIDE } from '../data/waves';

/**
 * Brutpforten: der Nachschub tritt nicht mehr irgendwo ringsum aus dem Licht, sondern an wenigen
 * Stellen, die RIFT_MIN bis RIFT_MAX Schritte Weg vom Spieler entfernt liegen. So hat der Kampf
 * eine Front – und einen Rücken, in den man ausweichen kann. Läuft der Spieler davon, rücken die
 * Pforten erst nach RIFT_FOLLOW Sekunden nach; kommt er einer zu nahe, weicht sie sofort.
 */
const RIFT_MIN = 9,
  RIFT_MAX = 22,
  RIFT_NEAR = 6.5,
  RIFT_FOLLOW = 4,
  /** ab diesen Wellen gibt es eine zweite und eine dritte Pforte */
  RIFT_TWO = 3,
  RIFT_THREE = 9,
  /**
   * Wohin eine Pforte rückt: bis Welle RIFT_FRONT_WAVES halten sich die Pforten beieinander (die Brut
   * kommt als Front von einer Seite) und möglichst weit weg (es bleibt Zeit zu zielen). Danach dreht
   * sich das je Welle um RIFT_TURN, bis sie sich mit RIFT_SPREAD um den Spieler verteilen: aus der
   * Front wird eine Zange. Gewicht je Bogenmaß Winkelabstand (bis RIFT_ANGLE) bzw. für die volle Ferne.
   */
  RIFT_FRONT = 0.7,
  RIFT_FRONT_WAVES = 6,
  RIFT_TURN = 0.14,
  RIFT_SPREAD = 0.7,
  RIFT_ANGLE = 1.6,
  RIFT_FAR = 1.5;
export const RIFT: RGB = [0.72, 0.3, 1];

export class Rifts {
  /** die Pforten, die gerade offen stehen */
  list: Rift[] = [];
  /** > 0: Pause, bis sie wieder nach dem Spieler sehen */
  private lookT = 0;
  /** Arbeitsspeicher für die Platzsuche */
  private cells: number[] = [];

  constructor(private readonly g: Game) {}

  /** So viele Pforten stehen in dieser Welle offen */
  private get count(): number {
    const g = this.g;
    return g.wave >= RIFT_THREE ? 3 : g.wave >= RIFT_TWO ? 2 : 1;
  }

  /**
   * Schritte Weg von einer Zelle zum Spieler, wie die Pforten sie zählen: zu Fuß – und nur mit
   * `loose` (der Spieler ist zu Fuß nicht zu erreichen) ersatzweise durch die Luft oder durchs Gitter.
   */
  private steps(i: number, loose: boolean): number {
    const g = this.g;
    const A = g.arena;
    const s = A.flowWalk[i];
    if (s >= 0 || !loose) return s;
    return A.flow[i] >= 0 ? A.flow[i] : A.flowSlip[i];
  }

  private stepsAt(x: number, z: number, loose: boolean): number {
    const g = this.g;
    const A = g.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h) return -1;
    return this.steps(cz * A.w + cx, loose);
  }

  /**
   * Sucht einer Pforte einen neuen Platz: im rechten Abstand (Schritte Weg) zum Spieler, am liebsten
   * außer Sicht, nicht dort, wohin er gerade läuft, und abseits der anderen Pforten.
   */
  private place(r: Rift): void {
    const g = this.g;
    const A = g.arena;
    const px = g.x,
      pz = g.z;
    // die ersten Sekunden nah genug, damit sofort etwas passiert
    const early = g.time < 6;
    const min = early ? 5 : RIFT_MIN,
      max = early ? 11 : RIFT_MAX;
    // Erst alle Zellen im rechten Abstand sammeln (würfeln allein trifft in weiten Arenen oder hinter
    // herabgelassenen Gittern zu selten), dann unter einer Handvoll davon die beste nehmen.
    // Zweiter Anlauf, wenn zu Fuß gar kein Weg zum Spieler führt (er steht hinter Gittern oder wohin
    // die Brut nicht klettern kann): dann zählt der Weg durch die Luft – der Nachschub versiegt nie,
    // bloß weil der Spieler unerreichbar steht.
    const cells = this.cells;
    let n = 0;
    for (let pass = 0; pass < 2 && n === 0; pass++) {
      r.loose = pass === 1;
      for (const i of A.openCells) {
        const steps = this.steps(i, r.loose);
        if (steps < min || steps > max) continue;
        if (Math.hypot((i % A.w) + 0.5 - px, ((i / A.w) | 0) + 0.5 - pz) < (early ? 5.5 : 7.5)) continue;
        cells[n++] = i;
      }
    }
    // erst Front, später Zange: unter null zieht es die Pforten zueinander, darüber auseinander
    const spread = Math.min(RIFT_SPREAD, -RIFT_FRONT + RIFT_TURN * Math.max(0, g.wave - RIFT_FRONT_WAVES));
    const far = (RIFT_FAR * Math.max(0, -spread)) / RIFT_FRONT;
    const look = WIDE.look * g.director.wide;
    let best = -1e9,
      found = false;
    for (let tries = 0; tries < Math.min(n, 48); tries++) {
      const i = cells[n <= 48 ? tries : Math.floor(Math.random() * n)];
      const x = (i % A.w) + 0.5,
        z = ((i / A.w) | 0) + 0.5;
      const dx = x - px,
        dz = z - pz;
      const d = Math.hypot(dx, dz);
      let score = Math.random() * 1.5;
      if (!A.los(x, z, px, pz, A.shot)) score += 1.5;
      score -= (2.5 * Math.max(0, g.pvx * dx + g.pvz * dz)) / (d * SPEED);
      if (far > 0) score += far * Math.min(1, (this.steps(i, r.loose) - min) / 8);
      const a = Math.atan2(dz, dx);
      // in weiten Arenen eher vor ihm als hinter ihm: sonst sucht man, statt zu kämpfen
      score += look * Math.cos(angDiff(a, g.yaw));
      for (const o of this.list) if (o !== r) score += spread * Math.min(RIFT_ANGLE, Math.abs(angDiff(a, Math.atan2(o.z - pz, o.x - px)))) - (Math.hypot(o.x - x, o.z - z) < 5 ? 2 : 0);
      if (score > best) {
        best = score;
        r.x = x;
        r.z = z;
        found = true;
      }
    }
    if (!found) {
      const p = A.randomOpen(px, pz, 7.5, 1e9, A.def.spawnPath ?? 0);
      r.x = p.x;
      r.z = p.z;
    }
    r.age = 0;
    r.far = 0;
    // (eine Pforte auf Verdacht bleibt nur kurz: sobald wieder ein Weg zu Fuß führt, zählt der)
    r.life = r.loose ? 5 : rand(20, 34);
  }

  /** Liegt die Pforte so, dass aus ihr gerade Nachschub treten kann? */
  private ready(r: Rift): boolean {
    const g = this.g;
    const steps = this.stepsAt(r.x, r.z, r.loose);
    return steps >= 0 && steps <= RIFT_MAX + 6 && Math.hypot(r.x - g.x, r.z - g.z) >= RIFT_NEAR;
  }

  /**
   * Die Pforten wandern: kommt der Spieler einer zu nahe, weicht sie sofort; läuft er ihr davon,
   * rückt sie erst nach einer Weile nach – das ist die Verschnaufpause, die sich erlaufen lässt.
   */
  update(dt: number): void {
    const g = this.g;
    // (im Turm gibt es keine Pforten: die Verstärkung kommt durchs Treppenhaus)
    if (g.tower.on) return;
    while (this.list.length < this.count) {
      const r: Rift = { x: 0, z: 0, age: 0, life: 0, far: 0, glow: 0, loose: false };
      this.place(r);
      this.list.push(r);
    }
    for (const r of this.list) {
      r.age += dt;
      r.glow = Math.max(0, r.glow - dt);
      // ein Dunst steigt auf, wo die Brut hervorkommt – dichter, solange gerade etwas heraustritt
      if (Math.random() < dt * (5 + 16 * r.glow) && Math.hypot(r.x - g.x, r.z - g.z) < 30) {
        const x = r.x + rand(-1.1, 1.1),
          z = r.z + rand(-1.1, 1.1);
        g.parts.spawn(x, g.arena.groundAt(x, z) + 0.05, z, rand(-0.15, 0.15), rand(0.5, 1.4), rand(-0.15, 0.15), rand(0.7, 1.3), 0.045, RIFT, -0.4, 1);
      }
    }
    this.lookT -= dt;
    if (this.lookT > 0) return;
    this.lookT = 0.25;
    for (const r of this.list) {
      const steps = this.stepsAt(r.x, r.z, r.loose);
      const near = Math.hypot(r.x - g.x, r.z - g.z) < RIFT_NEAR;
      r.far = steps < 0 || steps > RIFT_MAX + 6 ? r.far + 0.25 : 0;
      if (near || r.far >= RIFT_FOLLOW || r.age > r.life) this.place(r);
    }
  }

  /**
   * Eine Stelle, an der Nachschub antritt: bei einer der Pforten (im abgeriegelten Labor: mitten im
   * Sektor des Spielers). Liegt gerade keine Pforte recht, gibt es mit `force` sofort eine neue –
   * sonst null: der Nachschub wartet.
   */
  entry(force: boolean): { x: number; z: number } | null {
    const g = this.g;
    if (g.tower.on) return g.tower.entry(force);
    const sec = g.lab.sectorSpawn();
    if (sec) return sec;
    const A = g.arena;
    if (!this.list.length) this.update(0);
    const ready = this.list.filter((r) => this.ready(r));
    // (in weiten Arenen kommt mehr aus der, die er gerade vor sich hat)
    const ahead = (o: Rift): number => 1 + 0.8 * g.director.wide * Math.cos(angDiff(Math.atan2(o.z - g.z, o.x - g.x), g.yaw));
    let roll = Math.random() * ready.reduce((sum, o) => sum + ahead(o), 0);
    let r = ready.find((o) => (roll -= ahead(o)) <= 0) ?? ready[ready.length - 1];
    if (!r) {
      if (!force) return null;
      r = this.list[Math.floor(Math.random() * this.list.length)];
      this.place(r);
    }
    r.glow = 1;
    const base = this.stepsAt(r.x, r.z, r.loose);
    // ein paar Schritte um die Pforte gestreut – aber nicht hinter die nächste Mauer und nicht in die Glut
    for (let tries = 0; tries < 10; tries++) {
      const x = r.x + rand(-2.4, 2.4),
        z = r.z + rand(-2.4, 2.4);
      if (A.collides(x, z, 0.4) || A.inLava(x, z) || Math.hypot(x - g.x, z - g.z) < RIFT_NEAR - 1) continue;
      const steps = this.stepsAt(x, z, r.loose);
      if (steps < 0 || Math.abs(steps - base) > 4 || !A.los(x, z, r.x, r.z, A.solid)) continue;
      return { x, z };
    }
    return { x: r.x, z: r.z };
  }
}
