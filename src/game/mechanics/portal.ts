// Das Tor: ist die letzte Welle einer Arena geschafft, steigt es aus dem Altar, wo eben noch der Kristall stand – ein
// Spitzbogen aus Gold, fest im Raum wie ein Bauwerk. Steht er, glühen seine Zeichen auf, in ihm reißt der Blick in ein
// Wurmloch voller Sterne auf, und zuletzt schiebt sich vorn wie hinten eine Stufe aus dem Boden: über sie geht man hinauf
// und hindurch, dann hat man die Arena hinter sich. Es drängt nicht – solange er will, darf der Spieler noch bleiben.
//
// Rules (rules/rules.ts) öffnet es, führt es jedes Bild nach und fragt, ob er hindurch ist (through). Die Maße des Bogens
// stehen in art/portal.ts, seine Ansichten in art/deko/tor.ts, das Wurmloch malt der Renderer (Renderer.gate, GATE_FS).
import type { Deck } from '../arena';
import type { Game } from '../game';
import type { Spot } from '../rules/rules';
import type { Rect } from '../../gfx/atlas';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { GATE_BAND, GATE_H, GATE_HALF, GATE_R, GATE_SIDE, GATE_SPRING, GATE_W } from '../../art/portal';
import { clamp, rand } from '../../core/util';
import { DUST, WHITE } from '../common';
import { GOLD } from '../data/enemies';

/** Der Ablauf (s): erst zerspringt der Kristall, und der Titel hat das Bild für sich; dann, vom ersten Beben an: bis der Bogen steht, wann das Wurmloch aufreißt und offen ist, wann die Stufen kommen und liegen */
const HUSH = 1.3,
  RISEN = 1.5,
  TEAR = 1.65,
  TORN = 2.4,
  STEP = 2.2,
  READY = 2.9;
/** Der Altar ist einen halben Schritt hoch und reicht in jede Richtung einen weit; die Stufe davor ist halb so hoch */
const ALTAR = 0.5,
  EDGE = 1,
  STEP_H = 0.25,
  STEP_D = 0.75;
/** So nah an der Schwelle zieht es einen hinein, und so lange (s) dauert das */
const REACH = 0.78,
  PULL = 0.6;
/** Ein Spielpixel; halbe Dicke des Bogens, und so weit stehen Sockel und Kapitelle vor */
const PX = 1 / 32,
  DEEP = GATE_SIDE / 2,
  PROUD = 10;
/** Mitte eines Pfostens (Pixel ab der Mitte des Tors) */
const POST = GATE_HALF + GATE_BAND / 2;
/** In so vielen Stücken ist jede Hälfte des Bogens gerundet */
const ARC = 9;
/** Licht aus dem Wurmloch */
const DEPTH: RGB = [0.34, 0.66, 1];

const ease = (k: number): number => {
  const t = clamp(k, 0, 1);
  return t * t * (3 - 2 * t);
};

/** Innen- und Außenkante einer Hälfte als Linienzug (quer, hoch, Länge bis hierher), einen halben Pixel im Gold */
const edgeLine = (off: number): [number, number, number][] => {
  const rad = GATE_R + off,
    mid = GATE_R - GATE_HALF;
  const out: [number, number, number][] = [
    [GATE_HALF + off, 0, 0],
    [GATE_HALF + off, GATE_SPRING, GATE_SPRING],
  ];
  const top = Math.acos(mid / rad);
  for (let i = 1; i <= ARC; i++) {
    const a = (top * i) / ARC;
    out.push([Math.cos(a) * rad - mid, GATE_SPRING + Math.sin(a) * rad, GATE_SPRING + a * rad]);
  }
  return out;
};
const INNER = edgeLine(0.5),
  OUTER = edgeLine(GATE_BAND - 0.5);

/** So hell darf das Gold höchstens werden */
const gilt = (v: number): number => Math.min(0.74, v);

const tmpL: [number, number, number] = [1, 1, 1];

type P3 = [number, number, number];
/** Eine Ansicht: so breit und hoch ist sie in Pixeln. Gezeichnet ist sie doppelt so fein; von weitem kommt die halb so große Fassung (Renderer.prop) */
interface View {
  w: number;
  h: number;
  /** bespannt ein Viereck mit ihr, der Ausschnitt in Pixeln */
  quad: (a: P3, b: P3, c: P3, d: P3, u0: number, v0: number, u1: number, v1: number, light: RGB) => void;
}
const NOTHING: Rect = { x: 0, y: 0, w: 0, h: 0 };
function view(r: Renderer, name: string, far: number): View {
  const c = r.prop(name, far) ?? NOTHING;
  const k = (c.ppu ?? 32) / 32;
  return { w: c.w / k, h: c.h / k, quad: (p, q, s, t, u0, v0, u1, v1, light) => void (c.w && r.world.quad(c, p, q, s, t, u0 * k, v0 * k, u1 * k, v1 * k, light)) };
}

export class Portal {
  /** So lange ist es schon im Gang (s, NaN: noch ist die Arena nicht bezwungen; unter 0: gleich) */
  t = NaN;
  /** So lange zieht es schon am Spieler (s), und von wo aus */
  private pull = 0;
  private from: Spot = { x: 0, z: 0 };
  /** Er ist hindurch */
  through = false;
  /** Wohin es blickt: quer zur Öffnung (n) und längs von ihr (u); es steht nach dem Spieler ausgerichtet */
  private nx = 0;
  private nz = 1;
  private steps: Deck[] = [];
  private sparkT = 0;

  constructor(private readonly g: Game) {}

  /** 0..1: so weit ist das Wurmloch offen */
  get open(): number {
    return ease((this.t - TEAR) / (TORN - TEAR));
  }

  /** Man kann hinauf und hinein */
  get ready(): boolean {
    return this.t >= READY;
  }

  private get foot(): number {
    const { x, z } = this.g.altar;
    return this.g.arena.baseAt(x, z);
  }

  /** Ort des Spielers vom Tor aus: quer zur Öffnung, längs von ihr */
  private rel(x: number, z: number): { n: number; u: number } {
    const al = this.g.altar;
    const dx = x - al.x,
      dz = z - al.z;
    return { n: dx * this.nx + dz * this.nz, u: dx * this.nz - dz * this.nx };
  }

  private at(n: number, u: number): Spot {
    const al = this.g.altar;
    return { x: al.x + n * this.nx + u * this.nz, z: al.z + n * this.nz - u * this.nx };
  }

  /** Wohin man als Nächstes geht: vor die Stufe auf der eigenen Seite, dann geradewegs hinein */
  get way(): Spot {
    const { n, u } = this.rel(this.g.x, this.g.z);
    const side = n < 0 ? -1 : 1;
    return Math.abs(u) < 0.6 && Math.abs(n) < EDGE + STEP_D + 1 ? this.at(0, 0) : this.at(side * (EDGE + STEP_D + 0.4), 0);
  }

  /** Ist auf dieser Seite Platz für eine Stufe? */
  private free(nx: number, nz: number): boolean {
    const A = this.g.arena;
    const al = this.g.altar;
    for (const u of [-0.7, 0, 0.7]) {
      const x = al.x + nx * (EDGE + STEP_D) + nz * u,
        z = al.z + nz * (EDGE + STEP_D) - nx * u;
      if (A.collides(x, z, 0.2) || A.inLava(x, z) || Math.abs(A.surfaceAt(x, z) - this.foot) > 0.1) return false;
    }
    return true;
  }

  start(): void {
    const g = this.g;
    const { x, z } = g.altar;
    const y = this.foot + 1.4;
    this.t = -HUSH;
    // es wendet sich dem Spieler zu – es sei denn, dort wäre kein Platz für die Stufe
    const across = Math.abs(g.x - x) > Math.abs(g.z - z);
    const turn = (a: boolean): number => (a ? +this.free(1, 0) + +this.free(-1, 0) : +this.free(0, 1) + +this.free(0, -1));
    const a = turn(across) > 0 || turn(!across) === 0 ? across : !across;
    this.nx = a ? 1 : 0;
    this.nz = a ? 0 : 1;
    // der Kristall zerspringt
    g.flashes.push({ x, y, z, radius: 14, col: GOLD, t: 0, life: 0.9, ball: 1.8 });
    g.rings.push({ x, z, radius: 8, col: GOLD, t: 0, life: 0.8, glow: 1.2 });
    g.parts.burst(x, y, z, 70, GOLD, 5, 1.1, 0.07, 3);
    g.parts.burst(x, y, z, 24, WHITE, 3.5, 0.7, 0.05, 2.5);
  }

  /** Die Stufen (und der Altar) werden begehbar: noch liegen sie im Boden */
  private lay(): void {
    const g = this.g;
    const A = g.arena;
    const foot = this.foot;
    const deck = (a: Spot, b: Spot, y: number): Deck => ({ x0: Math.min(a.x, b.x), z0: Math.min(a.z, b.z), x1: Math.max(a.x, b.x), z1: Math.max(a.z, b.z), y });
    for (const s of [1, -1]) if (this.free(this.nx * s, this.nz * s)) this.steps.push(deck(this.at(s * EDGE, -EDGE), this.at(s * (EDGE + STEP_D), EDGE), foot));
    A.decks.push(...this.steps, deck(this.at(-EDGE, -EDGE), this.at(EDGE, EDGE), foot + ALTAR));
    g.sfx.portalStep();
  }

  update(dt: number): void {
    if (Number.isNaN(this.t) || this.through) return;
    const g = this.g;
    const { x, z } = g.altar;
    const foot = this.foot;
    const was = this.t;
    this.t += dt;
    const passed = (at: number): boolean => was < at && this.t >= at;
    if (this.t < 0) return;
    if (passed(0)) g.sfx.portal();
    if (this.t < RISEN) {
      // der Bogen schiebt sich herauf: es bebt, und Staub quillt aus der Fuge
      g.shake = Math.max(g.shake, 0.5);
      for (const s of [-1, 1]) {
        const p = this.at(rand(-0.35, 0.35), s * (POST * PX + rand(-0.25, 0.25)));
        if (Math.random() < 0.7) g.parts.spawn(p.x, foot + ALTAR + 0.03, p.z, rand(-1.2, 1.2), rand(0.4, 1.6), rand(-1.2, 1.2), rand(0.4, 0.8), 0.05, Math.random() < 0.25 ? GOLD : DUST, 4, 1);
      }
    }
    if (passed(RISEN)) {
      g.shake = Math.max(g.shake, 2.2);
      g.rings.push({ x, z, radius: 3.4, col: GOLD, t: 0, life: 0.5, glow: 0.9 });
    }
    if (passed(TEAR)) g.flashes.push({ x, y: foot + ALTAR + 1, z, radius: 10, col: DEPTH, t: 0, life: 0.7, ball: 0 });
    if (passed(STEP)) this.lay();
    for (const d of this.steps) d.y = foot + STEP_H * ease((this.t - STEP) / (READY - STEP));
    if (this.t > STEP && this.t < READY) {
      for (const d of this.steps) if (Math.random() < 0.8) g.parts.spawn(rand(d.x0, d.x1), foot + 0.04, rand(d.z0, d.z1), rand(-0.8, 0.8), rand(0.4, 1.3), rand(-0.8, 0.8), rand(0.3, 0.6), 0.05, DUST, 4, 1);
    }
    if (passed(READY)) g.arena.unblock(x, z, EDGE);
    if (this.ready) this.draws(dt);
    if (this.t > TORN) this.sparks(dt);
  }

  /** Wer oben vor der Schwelle steht, den holt es: er gleitet in die Mitte der Öffnung, und es wird hell */
  private draws(dt: number): void {
    const g = this.g;
    if (this.pull === 0) {
      const { n, u } = this.rel(g.x, g.z);
      if (g.dead || g.y < this.foot + ALTAR - 0.05 || Math.abs(n) > REACH || Math.abs(u) > EDGE + 0.4) return;
      this.from = { x: g.x, z: g.z };
      g.sfx.portalPull();
    }
    this.pull += dt;
    const { n, u } = this.rel(this.from.x, this.from.z);
    const k = clamp(this.pull / PULL, 0, 1);
    // (erst zur Mitte, dann hinein: so stößt man an keinen Pfosten)
    const p = this.at(n * (1 - k * k), u * (1 - ease(k * 1.7)));
    g.x = p.x;
    g.z = p.z;
    g.pvx = g.pvz = 0;
    g.screenFlash = Math.max(g.screenFlash, k ** 3);
    if (this.pull >= PULL) this.through = true;
  }

  /** Sternenstaub treibt von beiden Seiten hinein */
  private sparks(dt: number): void {
    this.sparkT -= dt;
    if (this.sparkT > 0) return;
    this.sparkT = 0.07;
    const life = rand(0.6, 1.1);
    const s = Math.random() < 0.5 ? -1 : 1;
    const from = this.at(s * rand(1.1, 1.9), rand(-1.1, 1.1)),
      to = this.at(0, rand(-0.3, 0.3));
    const y = this.foot + ALTAR;
    const h = rand(0, 2.2);
    this.g.parts.spawn(from.x, y + h, from.z, (to.x - from.x) / life, (rand(0.6, 1.3) - h) / life, (to.z - from.z) / life, life, 0.035, Math.random() < 0.35 ? WHITE : DEPTH, 0, 1);
  }

  /** (es steht dort, wo der Kristall stand, und leuchtet an seiner Stelle) */
  lights(L: LightSet, time: number): void {
    if (!(this.t > 0)) return;
    const y = this.foot + ALTAR;
    // vor dem Bogen ein warmer Schein auf das Gold, aus der Öffnung kaltes Licht auf Altar, Stufe und Boden
    const warm = 0.62 * ease(this.t / 0.6),
      cold = this.open * (0.5 + 0.07 * Math.sin(time * 3.1) + 0.04 * Math.sin(time * 7.7));
    for (const s of [-1, 1]) {
      const p = this.at(s * 1.9, 0);
      L.add(p.x, y + 1.9, p.z, 4.5, GOLD[0] * warm, GOLD[1] * 0.92 * warm, GOLD[2] * warm);
      const q = this.at(s * 0.7, 0);
      if (cold > 0) L.add(q.x, y + 0.9, q.z, 7.5, DEPTH[0] * cold, DEPTH[1] * cold, DEPTH[2] * cold);
    }
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    // (hinter ihm schließt es sich: im Bild steht dann das Ergebnis)
    if (!(this.t > 0) || this.through) return;
    const { x, z } = this.g.altar;
    const y = this.foot + ALTAR;
    const up = ease(this.t / RISEN);
    const far = Math.hypot(cam.x - x, cam.z - z);
    this.drawArch(r, y, up, far);
    this.drawSteps(r, far);
    const open = this.open;
    if (open > 0) r.gate = { x, y, z, nx: this.nx, nz: this.nz, open };
    // die Lichtsäule: von überall her zu sehen
    const top = y + (GATE_H + 12) * PX;
    const beam = ease((this.t - RISEN) / 0.8) * (0.8 + 0.2 * Math.sin(time * 4));
    if (beam > 0) {
      r.add.beam(x, top, z, x, y + 14, z, cam.x, cam.y, cam.z, 0.3, GOLD[0], GOLD[1], GOLD[2], 0.1 * beam);
      r.add.beam(x, top, z, x, y + 14, z, cam.x, cam.y, cam.z, 0.07, GOLD[0], GOLD[1], GOLD[2], 0.4 * beam);
    }
  }

  /**
   * Der Bogen, up = 0..1 aus dem Altar heraus. Alle Maße in Pixeln vom Fuß der Mitte aus: u quer, v hoch, n in die Tiefe.
   * Was noch im Altar steckt, wird unten abgeschnitten – unter ihm liegt in mancher Arena ein spiegelnder Boden.
   */
  private drawArch(r: Renderer, y: number, up: number, far: number): void {
    const L = r.lights;
    const sunk = (1 - up) * (GATE_H + 14);
    const V = (name: string): View => view(r, name, far);
    const P = (u: number, v: number, n: number): P3 => {
      const p = this.at(n * PX, u * PX);
      return [p.x, y + (v - sunk) * PX, p.z];
    };
    /** Licht vor einer Fläche, die nach (n, u) zeigt: Gold glänzt auch im Dunkeln noch, und im Hellen bleibt es Gold */
    const lit = (n: number, u: number, k: number): RGB => {
      const p = this.at(n, u);
      L.sample(p.x, y + 1.1, p.z, tmpL, 0.3);
      return [gilt(tmpL[0]) * k, gilt(tmpL[1]) * k, gilt(tmpL[2]) * k];
    };
    const face = [lit(-0.6, 0, 1), lit(0.6, 0, 1)];
    const flank = [lit(0, -1.3, 0.78), lit(0, 1.3, 0.78)];
    // die Laibung bekommt das Licht aus dem Wurmloch ab
    const glim = this.open * 0.36;
    const reveal: RGB = [face[1][0] * 0.55 + DEPTH[0] * glim, face[1][1] * 0.55 + DEPTH[1] * glim, face[1][2] * 0.55 + DEPTH[2] * glim];
    const lid: RGB = [face[1][0] * 1.1, face[1][1] * 1.1, face[1][2] * 1.1];

    /** Ansicht von vorn (s = 1) oder hinten (s = -1), so weit vorn wie n; die linke Seite ist vom Betrachter aus immer links */
    const front = (name: string, u: number, v: number, n: number, s: number, light: RGB, shown = 1): void => {
      const c = V(name);
      const cut = Math.max(0, sunk - v);
      if (cut >= c.h) return;
      const top = v + c.h * shown;
      const v0 = c.h * (1 - shown);
      if (v0 >= c.h - cut) return;
      c.quad(P(u - (s * c.w) / 2, top, n * s), P(u + (s * c.w) / 2, top, n * s), P(u + (s * c.w) / 2, v + cut, n * s), P(u - (s * c.w) / 2, v + cut, n * s), 0, v0, c.w, c.h - cut, light);
    };
    /** Fläche, die zur Seite zeigt (s = 1: nach +u) */
    const flat = (name: string, u: number, v: number, deep: number, s: number, light: RGB): void => {
      const c = V(name);
      const cut = Math.max(0, sunk - v);
      if (cut >= c.h) return;
      c.quad(P(u, v + c.h, deep * s), P(u, v + c.h, -deep * s), P(u, v + cut, -deep * s), P(u, v + cut, deep * s), 0, 0, c.w, c.h - cut, light);
    };
    /** Quader um einen Pfosten: vier Seiten und der Deckel */
    const block = (name: string, u: number, v: number): void => {
      const c = V(name);
      for (const s of [-1, 1]) {
        front(name, u, v, PROUD, s, face[s < 0 ? 0 : 1]);
        flat(name + '2', u + (s * c.w) / 2, v, PROUD, s, flank[s < 0 ? 0 : 1]);
      }
      if (v + c.h < sunk) return;
      const w = c.w / 2;
      for (const h of [v, v + c.h]) if (h >= sunk) V('tordeckel').quad(P(u - w, h, PROUD), P(u + w, h, PROUD), P(u + w, h, -PROUD), P(u - w, h, -PROUD), 0, 0, 14, 20, h === v ? reveal : lid);
    };

    /** Spitze auf Pfosten und Scheitel: vierkantig, aus zwei gekreuzten Flächen */
    const spire = (u: number, v: number, light: RGB): void => {
      if (v < sunk) return;
      const c = V('torspitze');
      const q = (c.w / 2) * 0.7;
      for (const n of [q, -q]) c.quad(P(u - q, v + c.h, -n), P(u + q, v + c.h, n), P(u + q, v, n), P(u - q, v, -n), 0, 0, c.w, c.h, light);
    };

    for (const s of [-1, 1]) {
      const light = face[s < 0 ? 0 : 1];
      front('tor', 0, 0, DEEP, s, light);
      // die Zeichen glühen eines nach dem anderen auf, von unten nach oben
      const k = clamp((this.t - RISEN + 0.15) / 0.6, 0, 1);
      if (k > 0) front('torrune', 0, 0, DEEP + 0.3, s, WHITE, k);
      front('torstein', 0, 56, DEEP + 3, s, light);
      // ... samt den vier schrägen Seiten des Schlusssteins
      const stone: [number, number][] = [
        [0, 75.5],
        [7.5, 66],
        [0, 56.5],
        [-7.5, 66],
      ];
      for (let i = 0; i < 4; i++) {
        const [u0, v0] = stone[i],
          [u1, v1] = stone[(i + 1) % 4];
        if (Math.min(v0, v1) >= sunk) V('torflanke').quad(P(u0, v0, (DEEP + 3) * s), P(u1, v1, (DEEP + 3) * s), P(u1, v1, DEEP * s), P(u0, v0, DEEP * s), 2, 2, 14, 5, i === 0 || i === 3 ? lid : reveal);
      }
      // was in die Tiefe geht: innen die Laibung, außen die Flanke
      for (const [line, name, light2] of [
        [INNER, 'torlaibung', reveal],
        [OUTER, 'torflanke', flank[s < 0 ? 0 : 1]],
      ] as const) {
        const c = V(name);
        for (let i = 0; i + 1 < line.length; i++) {
          let [u0, v0, l0] = line[i];
          const [u1, v1, l1] = line[i + 1];
          if (v1 <= sunk) continue;
          if (v0 < sunk) {
            const k2 = (sunk - v0) / (v1 - v0);
            u0 += (u1 - u0) * k2;
            v0 = sunk;
            l0 += (l1 - l0) * k2;
          }
          // oben am Bogen fällt mehr Licht auf die Außenseite
          const rise = name === 'torflanke' ? 1 + (0.5 * i) / ARC : 1;
          c.quad(P(s * u1, v1, DEEP), P(s * u1, v1, -DEEP), P(s * u0, v0, -DEEP), P(s * u0, v0, DEEP), 0, c.h - (l1 % c.h || c.h), c.w, c.h - (l0 % c.h), [light2[0] * rise, light2[1] * rise, light2[2] * rise]);
        }
      }
      block('torsockel', s * POST, 0);
      block('torkapitell', s * POST, GATE_SPRING - 2);
      spire(s * (POST + 3.5), GATE_SPRING + 4, light);
    }
    spire(0, GATE_H - 8, face[1]);
  }

  private drawSteps(r: Renderer, far: number): void {
    const foot = this.foot;
    const front = view(r, 'torstufe', far),
      top = view(r, 'torplatte', far);
    for (const d of this.steps) {
      const h = d.y - foot;
      if (h < 0.004) continue;
      const mx = (d.x0 + d.x1) / 2,
        mz = (d.z0 + d.z1) / 2;
      const s = this.rel(mx, mz).n < 0 ? -1 : 1;
      const sample = (n: number, u: number, k: number): RGB => {
        const p = this.at(s * n, u);
        r.lights.sample(p.x, foot + 0.3, p.z, tmpL, 0.16);
        return [gilt(tmpL[0]) * k, gilt(tmpL[1]) * k, gilt(tmpL[2]) * k];
      };
      const C = (n: number, u: number, y: number): P3 => {
        const p = this.at(s * n, s * u);
        return [p.x, y, p.z];
      };
      const out = EDGE + STEP_D;
      const v = h / PX;
      front.quad(C(out, -EDGE, d.y), C(out, EDGE, d.y), C(out, EDGE, foot), C(out, -EDGE, foot), 0, 0, 64, v, sample(out + 0.3, 0, 1));
      for (const u of [-1, 1]) front.quad(C(out, u * EDGE, d.y), C(EDGE, u * EDGE, d.y), C(EDGE, u * EDGE, foot), C(out, u * EDGE, foot), 0, 0, STEP_D / PX, v, sample(EDGE + 0.4, s * u * 1.3, 0.8));
      top.quad(C(EDGE, -EDGE, d.y), C(EDGE, EDGE, d.y), C(out, EDGE, d.y), C(out, -EDGE, d.y), 0, 0, 64, 24, sample(EDGE + STEP_D / 2, 0, 1.05));
    }
  }
}
