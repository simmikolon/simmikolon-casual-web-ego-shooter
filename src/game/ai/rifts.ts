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
 * Brutpforten: der Nachschub tritt nicht irgendwo ringsum aus dem Licht, sondern an zwei bis vier
 * Stellen, die RIFT_MIN bis RIFT_MAX Schritte Weg vom Spieler entfernt liegen – reihum an jeder. So kommt
 * nie eine ganze Welle aus einem Punkt, und es bleibt doch ein Rücken, in den man ausweichen kann. Läuft der
 * Spieler davon, rücken die Pforten erst nach RIFT_FOLLOW Sekunden nach; kommt er einer zu nahe, weicht sie sofort.
 */
const RIFT_MIN = 9,
  RIFT_MAX = 22,
  RIFT_NEAR = 6.5,
  /** so viel Platz (m zu jeder Seite) braucht auch der Breiteste, der zu Fuß antritt: wer in die Mauer ragt, kommt nie wieder los */
  BREIT = 0.48,
  RIFT_FOLLOW = 4,
  /** zwei Pforten in der ersten Welle, ab diesen Wellen eine dritte und eine vierte */
  RIFT_THREE = 2,
  RIFT_FOUR = 12,
  /** so weit liegen zwei Pforten mindestens auseinander (Schritte) */
  RIFT_APART = 8;
/**
 * Der Fächer: vom Spieler aus gesehen liegen je zwei Pforten mindestens `gap` und höchstens `fan` (Grad)
 * auseinander. Bis Welle `from` ist er schmal, dann weitet er sich je Welle um die Schritte, bis die Brut von
 * allen Seiten kommt (fan 180, Welle 26: es gibt keine Grenze mehr). Schneller darf das nicht gehen: gleich ringsum
 * verteilt stirbt der schwache Bot fast doppelt so oft, und mit 12 Grad je Welle und der vierten Pforte ab Welle 8
 * schaffte der starke ab Welle 10 nur noch halb so viele Wellen.
 */
const FAN = { from: 4, fan: 70, fanStep: 5, gap: 28, gapStep: 1, gapMax: 50 };
/** Vor dem Spieler statt hinter ihm: Gewicht der Blickrichtung in Welle 0 – es schwindet bis Welle AHEAD_WAVES */
const AHEAD = 1.5,
  AHEAD_WAVES = 30;
/** Möglichst fern, damit Zeit bleibt zu zielen: Gewicht bis Welle FAR_WAVES, danach schwindet es in fünf Wellen */
const FAR = 1.5,
  FAR_WAVES = 6;
const DEG = Math.PI / 180;
export const RIFT: RGB = [0.72, 0.3, 1];

export class Rifts {
  /** die Pforten, die gerade offen stehen */
  list: Rift[] = [];
  /** > 0: Pause, bis sie wieder nach dem Spieler sehen */
  private lookT = 0;
  /** zählt die Auftritte, damit die Pforten reihum an der Reihe sind (Rift.used) */
  private turn = 0;
  /** Arbeitsspeicher für die Platzsuche */
  private cells: number[] = [];

  constructor(private readonly g: Game) {}

  /** So viele Pforten stehen in dieser Welle offen */
  private get count(): number {
    const g = this.g;
    return g.wave >= RIFT_FOUR ? 4 : g.wave >= RIFT_THREE ? 3 : 2;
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
   * außer Sicht, nicht dort, wohin er gerade läuft, und so, dass sie mit den anderen einen Fächer bildet (FAN).
   */
  private place(r: Rift): void {
    const g = this.g;
    const A = g.arena;
    const px = g.x,
      pz = g.z;
    // zu Beginn der ersten Welle nah genug, damit gleich etwas passiert
    const early = g.time < 6 + g.director.lead;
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
    // erst ein schmaler Fächer vor ihm, später von allen Seiten
    const late = Math.max(0, g.wave - FAN.from);
    const fan = Math.min(180, FAN.fan + FAN.fanStep * late) * DEG;
    const gap = Math.min(FAN.gapMax, FAN.gap + FAN.gapStep * late) * DEG;
    const far = FAR * Math.min(1, Math.max(0, 1 - (g.wave - FAR_WAVES) / 5));
    // (in weiten Arenen immer eher vor ihm als hinter ihm: sonst sucht man, statt zu kämpfen)
    const look = WIDE.look * g.director.wide + AHEAD * Math.max(0, 1 - g.wave / AHEAD_WAVES);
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
      score += look * Math.cos(angDiff(a, g.yaw));
      for (const o of this.list) {
        if (o === r) continue;
        const between = Math.abs(angDiff(a, Math.atan2(o.z - pz, o.x - px)));
        score -= 8 * Math.max(0, gap - between) + 4 * Math.max(0, between - fan) + (Math.hypot(o.x - x, o.z - z) < RIFT_APART ? 4 : 0);
      }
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
    while (this.list.length < this.count) {
      const r: Rift = { x: 0, z: 0, age: 0, life: 0, far: 0, glow: 0, used: 0, loose: false };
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
   * Eine Stelle, an der Nachschub antritt: bei einer der Pforten, reihum. Liegt gerade keine Pforte recht, gibt es mit `force` sofort eine neue –
   * sonst null: der Nachschub wartet.
   */
  entry(force: boolean): { x: number; z: number } | null {
    const g = this.g;
    const A = g.arena;
    if (!this.list.length) this.update(0);
    // reihum: aus der, die am längsten geruht hat
    let r: Rift | undefined;
    for (const o of this.list) if (this.ready(o) && (!r || o.used < r.used)) r = o;
    if (!r) {
      if (!force) return null;
      r = this.list[Math.floor(Math.random() * this.list.length)];
      this.place(r);
    }
    r.glow = 1;
    r.used = ++this.turn;
    const base = this.stepsAt(r.x, r.z, r.loose);
    // ein paar Schritte um die Pforte gestreut – aber nicht hinter die nächste Mauer und nicht in die Glut
    for (let tries = 0; tries < 10; tries++) {
      const x = r.x + rand(-2.4, 2.4),
        z = r.z + rand(-2.4, 2.4);
      if (A.collides(x, z, BREIT) || A.inPit(x, z) || Math.hypot(x - g.x, z - g.z) < RIFT_NEAR - 1) continue;
      const steps = this.stepsAt(x, z, r.loose);
      if (steps < 0 || Math.abs(steps - base) > 4 || !A.los(x, z, r.x, r.z, A.solid)) continue;
      return { x, z };
    }
    return { x: r.x, z: r.z };
  }
}
