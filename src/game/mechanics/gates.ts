// Fallgitter: vor jeder Welle und zu jedem Schub fallen einige Gitter, andere gehen hoch – der Weg durch die Arena
// wechselt. Kurz vorher rasseln die, die sich gleich bewegen; der Gebeinfürst lässt sie außer der
// Reihe wechseln. Wer unter einem fallenden Gitter steht, wird hinausgedrückt und verletzt.
//
// Die Gitter selbst (Lage, offen/zu, Plan des nächsten Wechsels) hält die Arena.
// In einer Arena mit Stationen wechselt nichts von selbst: dort zieht und senkt sie mechanics/stationen.ts.
// Von außen lesen das HUD (Ankündigung, Karte) und Game (Licht, Bild).
import type { Gate } from '../arena';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import { DUST, PLAYER_R, SPARK, S_DYING, WHITE } from '../common';

/** So lange vor dem Wechsel rasseln die Gitter, die sich gleich bewegen (s) */
const GATE_WARN = 3;
/** Der Gebeinfürst lässt weniger Zeit */
const GATE_WARN_LORD = 1.8;
/** Ein Gitter fällt in dieser Zeit herab ... */
const GATE_FALL = 0.2;
/** ... und wird in dieser wieder hochgezogen */
const GATE_RISE = 1.1;
/** ab dieser Höhe (0..1) passt man unter einem aufgehenden Gitter hindurch */
const GATE_PASS = 0.6;
/** so viel vom hochgezogenen Gitter ragt noch aus dem Sturz: die Dornen */
const GATE_REST = 0.22;
/** Schaden für den Spieler bzw. für Monster unter einem fallenden Gitter */
const GATE_HURT = 20,
  GATE_CRUSH = 12;
/** Glut in seinen Augenhöhlen, in 64steln eines Schritts: von der Mitte des Gitters nach außen, von seiner Oberkante nach oben */
const EYE = [[5, 10, 16, 25], [4, 11, 18, 23]];
/** Augen des Schädels im Sturz: Weg versperrt / wechselt gleich */
export const GATE_SHUT: RGB = [1, 0.16, 0.12];
export const GATE_DUE: RGB = [1, 0.82, 0.3];
export const GATE_FREE: RGB = [0.2, 1, 0.62];
/** Lautstärke eines Gitters je nach Entfernung */
export const gateVol = (d: number): number => clamp(1.15 - d / 16, 0.12, 1);

const tmpL: [number, number, number] = [1, 1, 1];

export class Gates {
  /** > 0: so viele Sekunden, bis die rasselnden Gitter wechseln */
  shiftIn = 0;
  private tick = 0;

  constructor(private readonly g: Game) {}

  /** So viele Gitter sind in dieser Welle höchstens unten */
  private count(wave: number): number {
    const n = this.g.arena.def.gatesDown ?? [2, 3, 4];
    return wave <= 1 ? n[0] : wave <= 3 ? n[1] : n[2];
  }

  /** Das erste Muster steht von Anfang an – der Durchgang vor dem Spieler bleibt offen. */
  init(): void {
    const g = this.g;
    const A = g.arena;
    const far = (gt: Gate): number => Math.hypot(gt.x - g.x, gt.z - g.z);
    let keep = A.gates[0];
    for (const gt of A.gates) if (far(gt) < far(keep)) keep = gt;
    A.planGates(this.count(1), keep);
    for (const gt of A.gates) {
      A.setGate(gt, gt.next);
      gt.pos = gt.closed ? 0 : 1;
    }
  }

  /** Ist dieses Gitter unten oder auf dem Weg dorthin? */
  down(gt: Gate): boolean {
    return gt.moving !== 0 ? gt.moving < 0 : gt.closed;
  }

  /** Wird sich dieses Gitter beim angekündigten Wechsel bewegen? */
  due(gt: Gate): boolean {
    return this.shiftIn > 0 && gt.next !== this.down(gt);
  }

  /** Kündigt einen Wechsel an: in `delay` Sekunden fallen bis zu `count` andere Gitter. */
  private warn(delay: number, count: number): void {
    this.g.arena.planGates(count);
    this.shiftIn = delay;
    this.tick = 0;
  }

  /** In der Pause: kurz vor der nächsten Welle rasseln die Gitter, die sich gleich bewegen. */
  direct(): void {
    const g = this.g;
    if (g.stations) return;
    const D = g.director;
    if (g.wave >= 1 && this.shiftIn <= 0 && D.resting && D.restT > 0 && D.restT <= GATE_WARN) this.warn(D.restT, this.count(g.wave + 1));
  }

  /** Mitten in der Welle: mit dem nächsten Schub wechseln sie ebenfalls. */
  shift(): void {
    if (this.g.stations) return;
    if (this.shiftIn <= 0) this.warn(GATE_WARN, this.count(this.g.wave));
  }

  /** Der Gebeinfürst gebietet über die Gitter: mit seinen Irrlichtern wechseln sie außer der Reihe. */
  lordShift(): void {
    if (this.g.stations) return;
    this.warn(GATE_WARN_LORD, this.count(this.g.wave));
  }

  update(dt: number): void {
    const g = this.g;
    const A = g.arena;
    const far = (gt: Gate): number => Math.hypot(gt.x - g.x, gt.z - g.z);
    if (this.shiftIn > 0) {
      this.shiftIn -= dt;
      this.tick -= dt;
      // Was sich öffnet, wird schon vor dem Schlag hochgezogen: der neue Weg ist frei, bevor der
      // alte zufällt – eingesperrt ist man nie.
      if (this.shiftIn <= GATE_RISE * GATE_PASS) {
        let near = 1e9;
        for (const gt of A.gates) {
          if (gt.next || !this.down(gt)) continue;
          gt.moving = 1;
          near = Math.min(near, far(gt));
        }
        if (near < 1e9) g.sfx.gateRise(gateVol(near));
      }
      if (this.shiftIn <= 0) {
        for (const gt of A.gates) if (gt.next && !this.down(gt)) gt.moving = -1;
      } else if (this.tick <= 0) {
        // was gleich wechselt, rasselt in seiner Führung
        this.tick = 0.42;
        let near = 1e9;
        for (const gt of A.gates) if (this.due(gt)) near = Math.min(near, far(gt));
        if (near < 1e9) g.sfx.gateWarn(gateVol(near));
      }
    }
    for (const gt of A.gates) {
      if (gt.moving < 0) {
        gt.pos -= dt / GATE_FALL;
        if (gt.pos <= 0) {
          gt.pos = 0;
          gt.moving = 0;
          this.lands(gt);
        }
      } else if (gt.moving > 0) {
        gt.pos += dt / GATE_RISE;
        if (gt.closed && gt.pos >= GATE_PASS) {
          A.setGate(gt, false);
          g.flowT = 0;
        }
        if (gt.pos >= 1) {
          gt.pos = 1;
          gt.moving = 0;
        }
      }
    }
  }

  /** Ein Gitter schlägt auf: der Durchgang ist zu, und wer darunter steht, bekommt es zu spüren. */
  private lands(gt: Gate): void {
    const g = this.g;
    const A = g.arena;
    A.setGate(gt, true);
    g.flowT = 0;
    // drückt zur näheren Seite hinaus; true = stand wirklich unter dem Gitter
    const squash = (o: { x: number; z: number }, r: number): boolean => {
      const along = gt.axis === 0 ? o.x - gt.x : o.z - gt.z,
        across = gt.axis === 0 ? o.z - gt.z : o.x - gt.x;
      if (Math.abs(along) >= 0.5 + r || Math.abs(across) >= gt.half + r) return false;
      const to = (along >= 0 ? 1 : -1) * (0.5 + r + 0.002);
      if (gt.axis === 0) o.x = gt.x + to;
      else o.z = gt.z + to;
      return Math.abs(along) < 0.5;
    };
    const dist = Math.hypot(gt.x - g.x, gt.z - g.z);
    // im Sprung rutscht man gerade noch darunter durch
    if (squash(g, PLAYER_R)) g.hurt(GATE_HURT, gt.x, gt.z);
    for (const e of g.enemies) {
      if (e.state === S_DYING || e.type === 'skull' || e.type === 'wraith' || e.type === 'lord') continue;
      if (squash(e, e.def.radius * 0.8)) g.damage(e, GATE_CRUSH, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.6, e.z, true, true);
    }
    // Staub und Funken entlang der Schwelle
    for (let i = 0; i < 16; i++) {
      const s = rand(-gt.half, gt.half),
        v = rand(-1.6, 1.6),
        w = rand(-0.3, 0.3);
      const spark = i % 4 === 0;
      g.parts.spawn(gt.axis === 0 ? gt.x : gt.x + s, gt.y + 0.06, gt.axis === 0 ? gt.z + s : gt.z, gt.axis === 0 ? v : w, rand(0.4, 1.9), gt.axis === 0 ? w : v, rand(0.3, 0.6), 0.05, spark ? SPARK : DUST, 3, spark ? 1 : 0);
    }
    g.shake = Math.min(2.5, g.shake + 1.1 / (1 + dist * 0.35));
    g.sfx.gateSlam(gateVol(dist));
  }

  /** Rotes Glimmen, wo der Weg versperrt ist; was gleich wechselt, flackert. */
  lights(L: LightSet, time: number, dk: number): void {
    if (this.g.turm) return;
    for (const gt of this.g.arena.gates) {
      const due = this.due(gt);
      if (!due && !this.down(gt)) continue;
      if (this.g.stations && Math.hypot(gt.x - this.g.x, gt.z - this.g.z) > 26) continue;
      const c = due ? GATE_DUE : GATE_SHUT;
      const k = (due ? 0.35 + 0.35 * Math.sin(time * 22) : 0.62) * (1 - 0.4 * dk);
      L.add(gt.x, gt.y + 1.3, gt.z, 4.4, c[0] * k, c[1] * k, c[2] * k);
    }
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    if (this.g.turm) {
      this.g.turm.tore(r, cam, time);
      return;
    }
    const A = this.g.arena;
    const L = r.lights;
    const white = r.rects.white;
    for (const gt of A.gates) {
      const due = this.due(gt);
      const top = gt.height;
      const rect = r.prop('gate', Math.hypot(gt.x - cam.x, gt.z - cam.z))!;
      const ppu = rect.ppu ?? 32;
      // was gleich wechselt, rüttelt in seiner Führung
      const raise = clamp(gt.pos * (top - GATE_REST) + (due ? 0.016 + Math.sin(time * 47 + gt.x * 3) * 0.016 : 0), 0, top - GATE_REST);
      for (const i of gt.cells) {
        const cx = i % A.w,
          cz = (i / A.w) | 0;
        L.sample(cx + 0.5, gt.y + 0.9, cz + 0.5, tmpL, 0.14);
        // quer im Durchgang, in der Mitte der Zelle; der obere Teil steckt im Sturz
        if (gt.axis === 0) r.world.wallQuad(rect, cx + 0.5, cz, cx + 0.5, cz + 1, gt.y + raise, gt.y + top, 0, raise * ppu, ppu, top * ppu, tmpL);
        else r.world.wallQuad(rect, cx, cz + 0.5, cx + 1, cz + 0.5, gt.y + raise, gt.y + top, 0, raise * ppu, ppu, top * ppu, tmpL);
      }
      // die Augenhöhlen des Schädels im Sturz glühen: rot = Weg versperrt, grün = frei
      let eye: RGB = this.down(gt) ? GATE_SHUT : GATE_FREE;
      if (due && Math.sin(time * 22) > 0) eye = GATE_DUE;
      for (const side of [-0.516, 0.516]) {
        for (const e of [-1, 1]) {
          // je Höhle zwei Rechtecke übereinander: zusammen ein rundes Licht, das ihren Rand frei lässt
          for (const [x0, x1, y0, y1] of EYE) {
            const a = (e * x0) / 64,
              b = (e * x1) / 64,
              lo = gt.y + top + y0 / 64,
              hi = gt.y + top + y1 / 64;
            if (gt.axis === 0) r.world.wallQuad(white, gt.x + side, gt.z + a, gt.x + side, gt.z + b, lo, hi, 1, 1, 3, 3, WHITE, eye, 1);
            else r.world.wallQuad(white, gt.x + a, gt.z + side, gt.x + b, gt.z + side, lo, hi, 1, 1, 3, 3, WHITE, eye, 1);
          }
        }
      }
    }
  }
}
