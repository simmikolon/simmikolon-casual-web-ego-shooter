// Was die Söldner verschießen und was man fliegen sieht: Raketen, Plasmakugeln, die Bolzen des Plasmagewehrs und Granaten. Bild, Tempo und Schaden
// sind die der Waffen des Spielers (weapons/raketen.ts, plasma.ts, bolzen.ts, granaten.ts); nur treffen sie hier jeden außer dem, der geschossen hat.
//
// Von außen: waffen.ts feuert sie ab, match.ts rückt sie weiter und zeichnet sie, rivale.ts fragt mit drohen(), wovor er sich ducken sollte.
import { FLUG_BILDER, ladung } from '../../art/deko/geschosse';
import { FLUG_GRANATE, FLUG_RAKETE, granateImFlug, raketeImFlug } from '../../art/waffen/arsenal/fund';
import { angDiff, clamp } from '../../core/util';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { away, WHITE } from '../common';
import { GRANATEN, WAFFEN, type WaffenId } from '../data/arsenal';
import type { Game } from '../game';
import type { Koennen } from './data';
import type { Kaempfer } from './kaempfer';
import type { Match } from './match';

/** So schnell fliegt es (Schritt je Sekunde); eine Rakete wird erst noch schneller */
export const TEMPO: Partial<Record<WaffenId, number>> = { raketenwerfer: 27, plasma: 20, plasmagewehr: 30, granatwerfer: 13.5 };
const START = 9,
  SCHUB = 62,
  MOST = 32;
/** Wenn es zerplatzt: so weit reicht es, so viel vom Schaden trifft dicht daneben und am Rand; so dick ist es, so lange (s) fliegt es */
const ART = {
  // (voll: so viel vom Schaden macht ein Volltreffer. Eine Rakete nimmt einem fast alles, aber wer heil ist, überlebt sie gerade noch)
  raketenwerfer: { voll: 0.8, weite: 3.6, nah: 0.55, rand: 0.16, dick: 0.22, lebt: 2.2 },
  plasma: { voll: 1, weite: 1.9, nah: 0.3, rand: 0.2, dick: 0.34, lebt: 1.8 },
  plasmagewehr: { voll: 1, weite: 0, nah: 0, rand: 0, dick: 0.16, lebt: 1.3 },
  granatwerfer: { voll: 1, weite: 2.7, nah: 0.85, rand: 0.3, dick: 0.15, lebt: 9 },
} as const;
type Art = keyof typeof ART;
/** Bolzen biegen auf den ein, dem sie gelten (Bogenmaß je Sekunde) – weniger als die des Spielers: Er soll ihnen noch ausweichen können */
const BIEGT = 2.1;
/** Granaten: Schwere, was vom Tempo beim Aufprall bleibt, und so lange (s) liegt sie als Mine */
const SCHWERE = 13,
  WAND = 0.5,
  HUPF = 0.42,
  GLEIT = 0.72,
  SCHARF = 0.35,
  LIEGT = 7;
/** So hoch ist, wer getroffen wird */
const HOCH = 1.05;
const FEUER: RGB = [1, 0.62, 0.2];

interface Geschoss {
  art: Art;
  wer: Kaempfer;
  /** so gut (0..1) biegt ein Bolzen ein */
  lenkt: number;
  ziel: Kaempfer | null;
  x: number;
  y: number;
  z: number;
  /** Richtung (Einheitsvektor) und Tempo; vy steigt oder fällt es */
  dx: number;
  dz: number;
  v: number;
  vy: number;
  t: number;
  s: number;
  dmg: number;
  rauch: number;
  /** Granate: so lange liegt sie schon (−1: sie fliegt) */
  liegt: number;
  spur: [number, number, number][];
  aus: boolean;
}
export interface Drohung {
  x: number;
  z: number;
  dx: number;
  dz: number;
}

const licht: [number, number, number] = [1, 1, 1];

export class Geschosse {
  list: Geschoss[] = [];

  constructor(
    private readonly g: Game,
    private readonly m: Match,
  ) {}

  feuert(wer: Kaempfer & { ziel: Kaempfer | null; k: Koennen }, id: WaffenId, x: number, y: number, z: number, a: number, dmg: number): void {
    const art = id as Art,
      { ziel } = wer;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const d = ziel ? Math.max(1, Math.hypot(ziel.x - x, ziel.z - z)) : 8,
      v = TEMPO[id]!;
    // (auf die Höhe dessen, dem es gilt; eine Granate im Bogen, so dass sie bei ihm ankommt)
    const steig = ziel ? ziel.y + 0.6 - y : 0,
      T = d / v;
    const vy = art === 'granatwerfer' ? clamp(steig / T + (SCHWERE * T) / 2, 1, 6.8) : steig / T;
    this.list.push({ art, wer, lenkt: wer.k.lenkt, ziel, x, y, z, dx, dz, v: art === 'raketenwerfer' ? START : v, vy, t: 0, s: 0, dmg, rauch: 0, liegt: -1, spur: [], aus: false });
  }

  /** Was gerade unterwegs ist und ihn meinen könnte: auch die Raketen und Kugeln des Spielers */
  *drohen(wer: Kaempfer): Generator<Drohung> {
    for (const m of this.list) if (m.wer !== wer && m.liegt < 0 && m.art !== 'plasmagewehr') yield m;
    const a = this.g.rules.arsenal;
    if (!a) return;
    yield* a.raketen.list;
    for (const k of a.plasma.list) yield { x: k.x, z: k.z, dx: k.vx / 20, dz: k.vz / 20 };
  }

  update(dt: number): void {
    if (!this.list.length) return;
    for (const m of [...this.list]) {
      if (m.liegt >= 0) this.wartet(m, dt);
      else
        for (let left = dt; left > 0 && !m.aus && m.liegt < 0; ) {
          const h = Math.min(left, 0.2 / Math.max(m.v, 4));
          left -= h;
          this.fliegt(m, h);
        }
    }
    this.list = this.list.filter((m) => !m.aus);
  }

  private fliegt(m: Geschoss, h: number): void {
    const { g } = this;
    const A = g.arena;
    m.t += h;
    if (m.art === 'raketenwerfer') m.v = Math.min(MOST, m.v + SCHUB * h);
    else if (m.art === 'plasmagewehr' && m.ziel?.lebt) {
      const ab = angDiff(Math.atan2(m.ziel.z - m.z, m.ziel.x - m.x), Math.atan2(m.dz, m.dx));
      if (Math.abs(ab) < 1.2) {
        const a = Math.atan2(m.dz, m.dx) + clamp(ab, -BIEGT * m.lenkt * h, BIEGT * m.lenkt * h);
        m.dx = Math.cos(a);
        m.dz = Math.sin(a);
      }
    }
    const s = m.v * h;
    m.s += s;
    m.rauch += s;
    const nx = m.x + m.dx * s,
      nz = m.z + m.dz * s;
    if (m.art === 'granatwerfer') {
      this.huepft(m, nx, nz, h);
      if (m.aus || m.liegt >= 0) return;
    } else {
      if (m.t >= ART[m.art].lebt || g.bolts.solidAt(nx, nz, m.y)) {
        this.platzt(m, null);
        return;
      }
      m.x = nx;
      m.z = nz;
      // (auf der Höhe seines Ziels angekommen, fliegt es gerade weiter; in den Boden fährt es nie)
      m.y = Math.max(A.hoverAt(nx, nz) + 0.25, m.y + m.vy * h * (m.art === 'raketenwerfer' ? m.v / TEMPO.raketenwerfer! : 1));
      if (m.ziel && (m.vy > 0) === (m.y > m.ziel.y + 0.6)) m.vy = 0;
      if (m.art === 'raketenwerfer' && m.rauch > 0.55 && m.s > 1.2) {
        m.rauch = 0;
        g.fumes.schweif(m.x - m.dx * 0.4, m.y, m.z - m.dz * 0.4, m.dx, m.dz);
      } else if (m.art === 'plasmagewehr' && m.rauch > 0.42) {
        m.rauch = 0;
        m.spur.unshift([m.x, m.y, m.z]);
        if (m.spur.length > 6) m.spur.pop();
      }
    }
    for (const o of this.m.alle) {
      if (o === m.wer || !o.lebt) continue;
      const r = 0.36 + ART[m.art].dick;
      if ((o.x - m.x) ** 2 + (o.z - m.z) ** 2 > r * r || m.y < o.y - 0.25 || m.y > o.y + HOCH + 0.25) continue;
      this.platzt(m, o);
      return;
    }
  }

  /** Eine Granate fliegt im Bogen, prallt ab und rollt aus */
  private huepft(m: Geschoss, nx: number, nz: number, h: number): void {
    const { g } = this;
    const A = g.arena;
    m.vy -= SCHWERE * h;
    const klirrt = (hart: number): void => {
      if (hart > 1.5) g.sfx.play(klang.prallt, g.volAt(m.x, m.z) * 0.7, 1);
    };
    const frei = (x: number, z: number): boolean => A.airFree(x, z, 0.08, m.y - 0.04, m.y + 0.13);
    const hx = frei(nx, m.z),
      hz = frei(hx ? nx : m.x, nz);
    if (hx) m.x = nx;
    if (hz) m.z = nz;
    if (!hx || !hz) {
      klirrt(m.v);
      if (!hx) m.dx = -m.dx;
      if (!hz) m.dz = -m.dz;
      m.v *= WAND;
    }
    m.y += m.vy * h;
    if (A.inAbyss(m.x, m.z) && m.y < A.hoverAt(m.x, m.z) - 5) {
      m.aus = true;
      return;
    }
    const boden = A.surfaceAt(m.x, m.z) + 0.09;
    if (m.y > boden || m.vy > 0) return;
    m.y = boden;
    if (A.inLava(m.x, m.z)) {
      this.platzt(m, null);
      return;
    }
    const hart = -m.vy;
    klirrt(hart);
    m.v *= GLEIT;
    m.vy = hart > 0.9 ? hart * HUPF : 0;
    if (m.vy === 0 && m.v < 1.6) m.liegt = 0;
  }

  /** ... und liegt sie, wartet sie eine Weile auf einen, der ihr zu nahe kommt */
  private wartet(m: Geschoss, dt: number): void {
    const vor = m.liegt;
    m.liegt += dt;
    if (m.liegt < SCHARF) return;
    if (vor < SCHARF) this.g.sfx.play(klang.scharf, this.g.volAt(m.x, m.z));
    const { nah } = GRANATEN.splitter;
    const o = this.m.alle.find((o) => o !== m.wer && o.lebt && Math.hypot(o.x - m.x, o.z - m.z) < nah + 0.3 && Math.abs(o.y - m.y) < 0.9);
    if (o || m.liegt > LIEGT) this.platzt(m, o ?? null);
  }

  private platzt(m: Geschoss, an: Kaempfer | null): void {
    const { g } = this;
    const { x, y, z, art, dx, dz } = m;
    m.aus = true;
    const name = WAFFEN[art].eine.name,
      { weite, nah, rand: am } = ART[art];
    if (an) this.m.trifft(m.wer, an, m.dmg * ART[art].voll, name, x, y, z, dx * 1.5, dz * 1.5, weite > 0);
    if (weite > 0)
      for (const o of this.m.alle) {
        if (o === an || o === m.wer || !o.lebt) continue;
        const ex = o.x - x,
          ez = o.z - z,
          d = Math.hypot(ex, ez);
        if (d > weite + 0.3 || Math.abs(o.y + 0.55 - y) > 2.2 || !g.arena.los(x, z, o.x, o.z, g.arena.shot)) continue;
        const k = nah + (am - nah) * clamp((d - 0.9) / (weite - 0.9), 0, 1),
          n = d || 1;
        this.m.trifft(m.wer, o, m.dmg * k, name, o.x - (ex / n) * 0.3, o.y + 0.6, o.z - (ez / n) * 0.3, (ex / n) * 2.5, (ez / n) * 2.5, true);
      }
    if (weite > 0) g.rules.arsenal?.granaten.steckAn(x, z, weite);

    // ---- was man sieht und hört
    const { col } = WAFFEN[art];
    const dp = Math.hypot(g.x - x, g.z - z),
      gross = clamp(0.4 + dp * 0.14, 0.5, 1),
      vol = g.volAt(x, z);
    if (art === 'plasmagewehr') {
      g.parts.burst(x, y, z, 5, col, 3.6, 0.3, 0.026, 1.4, 1, true);
      g.fumes.spark(x, y, z, col, 0.85);
      g.sfx.play(klang.bolzenTrifft, vol);
      return;
    }
    if (art === 'plasma') {
      g.parts.burst(x, y, z, 22, col, 6, 0.5, 0.032, 2, 1, true);
      g.fumes.spark(x, y, z, col, 2.2, 0.26);
      g.flashes.push({ x, y, z, radius: 6, col, t: 0, life: 0.28, ball: 0.3 * gross });
      g.rings.push({ x, z, radius: weite, col: [col[0] * 0.4, col[1] * 0.4, col[2] * 0.4], t: 0, life: 0.28, glow: 0 });
      g.sfx.play(klang.zerplatzt, vol);
    } else if (art === 'raketenwerfer') {
      g.fumes.gross(x, y, z, weite * gross);
      g.parts.burst(x, y, z, 26, FEUER, 8, 0.7, 0.034, 3.5, 1, true);
      g.flashes.push({ x, y: y + 0.2, z, radius: 9, col: [1, 0.66, 0.24], t: 0, life: 0.42, ball: 0.42 * gross, far: 1.7 });
      g.rings.push({ x, z, radius: weite * 1.15, col: [0.4, 0.23, 0.08], t: 0, life: 0.36, glow: 0 });
      g.sootMark(x, z, 2.1, [0.2, 0.1, 0.05]);
      g.sfx.play(klang.detoniert, 1 / (1 + dp * 0.08));
    } else {
      g.fumes.blast(x, y + 0.2, z, weite * 0.8 * gross, false);
      g.parts.burst(x, y, z, 20, col, 9.5, 0.45, 0.028, 3, 1, true);
      g.flashes.push({ x, y: y + 0.2, z, radius: 7, col: [1, 0.84, 0.42], t: 0, life: 0.26, ball: 0.26 * gross, far: 1.6 });
      g.rings.push({ x, z, radius: weite, col: [0.36, 0.31, 0.12], t: 0, life: 0.28, glow: 0 });
      g.sootMark(x, z, 1.5, [0.18, 0.12, 0.06]);
      g.sfx.play(klang.platzt, 1 / (1 + dp * 0.08));
    }
    g.shake = Math.min(2, g.shake + (art === 'raketenwerfer' ? 1 : 0.5) / (1 + dp * 0.3));
    g.feel.blast(x, z, art === 'raketenwerfer' ? 0.9 : 0.5);
  }

  // ---------------------------------------------------------------- Bild

  lights(L: LightSet): void {
    for (const m of this.list) {
      const c = m.art === 'raketenwerfer' ? FEUER : WAFFEN[m.art].col;
      if (m.art === 'granatwerfer') {
        if (this.blinkt(m) > 0.05) L.add(m.x, m.y + 0.2, m.z, 2.6, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5);
      } else {
        const k = m.art === 'raketenwerfer' ? 1.4 * Math.min(1, m.s / 3) : m.art === 'plasma' ? 0.9 : 0.35;
        L.add(m.x, m.y, m.z, m.art === 'plasmagewehr' ? 2.4 : 5.5, c[0] * k, c[1] * k, c[2] * k);
      }
    }
  }

  private blinkt(m: Geschoss): number {
    if (m.liegt < SCHARF) return 0;
    const p = (m.liegt * 1.6) % 1;
    return p < 0.25 ? 1 - p / 0.25 : 0;
  }

  draw(r: Renderer, rx: number, rz: number, cam: Camera): void {
    for (const m of this.list) {
      const { x, y, z, dx, dz, t, s } = m;
      const k = away(Math.hypot(x - this.g.x, z - this.g.z)),
        { col } = WAFFEN[m.art];
      if (m.art === 'raketenwerfer') {
        const f = Math.floor(t * 26) % FLUG_RAKETE,
          name = 'rakete' + f,
          w = 0.78 * Math.min(1, 0.35 + t * 5);
        if (r.rects[name] || r.addSprite(name, raketeImFlug(f))) r.world.billboard(r.rects[name], rx, rz, x, y - w / 2, z, w, w, WHITE, WHITE, 1, 0, 0.25 + 0.5 * k);
        r.add.disc(rx, rz, x, y, z, 0.62, FEUER[0], FEUER[1], FEUER[2], 0.16 + 0.24 * k);
        for (let i = 1; i < 5; i++) {
          const b = Math.min(s, i * 0.3);
          r.add.disc(rx, rz, x - dx * b, y, z - dz * b, 0.36 - i * 0.06, 1, 0.7 - i * 0.08, 0.3 - i * 0.05, (0.42 - i * 0.08) * (0.35 + 0.65 * k));
        }
      } else if (m.art === 'plasma') {
        const f = Math.floor(t * 18) % FLUG_BILDER,
          name = 'plasma' + f,
          w = 0.62 * Math.min(1, 0.25 + t * 5);
        if (r.rects[name] || r.addSprite(name, ladung(f))) r.world.billboard(r.rects[name], rx, rz, x, y - w / 2, z, w, w, WHITE, WHITE, 1, 0, 0.12 + 0.6 * k);
        r.add.disc(rx, rz, x, y, z, w * 1.3, col[0], col[1], col[2], 0.07 + 0.26 * k);
        for (let i = 1; i < 4; i++) {
          const b = Math.min(s, i * 0.26);
          r.add.disc(rx, rz, x - dx * b, y, z - dz * b, w * (0.95 - i * 0.2), col[0], col[1], col[2], (0.15 - i * 0.04) * (0.3 + 0.7 * k));
        }
      } else if (m.art === 'plasmagewehr') {
        const P: [number, number, number][] = [[x + dx * 0.16, y, z + dz * 0.16], ...m.spur];
        for (let i = 0; i + 1 < P.length; i++) {
          const breit = 0.06 * clamp(Math.hypot(P[i][0] - cam.x, P[i][2] - cam.z) / 4.5, 0.08, 1.3) * (1 - i / P.length);
          r.add.beam(...P[i], ...P[i + 1], cam.x, cam.y, cam.z, breit, col[0], col[1], col[2], (1 - i / P.length) * 0.75, breit * 0.8);
          if (i < 2) r.add.beam(...P[i], ...P[i + 1], cam.x, cam.y, cam.z, breit * 0.45, 0.8, 0.9, 1, 1 - i * 0.4, breit * 0.3);
        }
        r.add.disc(rx, rz, x, y, z, 0.1 + 0.18 * k, col[0], col[1], col[2], 0.08 + 0.3 * k);
      } else {
        const f = m.liegt >= 0 ? 0 : Math.floor(t * 14) % FLUG_GRANATE,
          name = 'granate_splitter' + f;
        if (!r.rects[name] && !r.addSprite(name, granateImFlug(f, 'splitter'))) continue;
        const q = r.rects[name],
          px = 0.0155 * Math.min(1, 0.22 + t * 3),
          b = this.blinkt(m);
        r.lights.sample(x, y + 0.1, z, licht, 0.4);
        r.world.billboard(q, rx, rz, x, y - (q.h * px) / 2, z, q.w * px, q.h * px, licht, WHITE, 1, 0, 0.1 + 0.45 * b);
        if (b > 0) r.add.disc(rx, rz, x, y + 0.06, z, 0.42, col[0], col[1], col[2], 0.42 * b * (0.4 + 0.6 * k));
      }
    }
  }
}
