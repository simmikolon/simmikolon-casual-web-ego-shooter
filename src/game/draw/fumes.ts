// Was Schüsse in der Luft hinterlassen: Feuer, Rauch, der Feuerball einer Sprengladung, Funkensterne und Steinsplitter – gezeichnete Bilder
// (art/deko/schuss.ts), die einen Augenblick lang treiben, wachsen und vergehen.
//
// Von außen: Wer schießt oder einschlägt, meldet es (fire, blast, struck, spark), Picture ruft je Bild update, Game.draw() zeichnet.
//
// Alles nur fürs Auge, wie bei feel und gore: Es rechnet in der Zeit des Bildes und würfelt mit eigenem Zufall, also läuft die Partie auf die
// Kommastelle gleich, ob jemand zusieht oder nicht.
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { FEUER, KNALL, RAUCH, TREFF } from '../../art/deko/schuss';
import { clamp, mulberry32 } from '../../core/util';
import { WHITE } from '../common';
import type { Game } from '../game';

interface Puff {
  /** Name der Bilder und wie viele es sind (1 = es bleibt eins) */
  art: string;
  n: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** so schnell bremst es die Luft (1/s), so stark zieht es nach unten (m/s², < 0 steigt es) */
  drag: number;
  fall: number;
  t: number;
  life: number;
  /** Kantenlänge am Anfang und am Ende (Schritt) */
  w0: number;
  w1: number;
  flip: boolean;
  /** so schnell dreht es sich (rad/s) */
  spin: number;
  tint: RGB;
  /** ab hier (Anteil seines Lebens) löst es sich auf */
  fade: number;
  /** 0 = es braucht Licht, 1 = es leuchtet aus sich */
  glow: number;
  /** Licht, das darauf fällt; < 0 = noch nicht gemessen. null = immer voll hell (Feuer) */
  light: [number, number, number] | null;
}
/** Mehr auf einmal gibt es nie (der älteste vergeht zuerst) */
const MOST = 150;
/** Rauch vom Feuer ist braunschwarz, von einer Mauer staubt es grau */
const SOOTY: RGB = [0.42, 0.36, 0.36],
  DUSTY: RGB = [0.4, 0.38, 0.42];

export class Fumes {
  private readonly list: Puff[] = [];
  private readonly rng = mulberry32(4711);

  constructor(private readonly g: Game) {}

  private rand(a: number, b: number): number {
    return a + this.rng() * (b - a);
  }

  private add(art: string, n: number, x: number, y: number, z: number, life: number, w0: number, w1: number, o: Partial<Puff> = {}): void {
    if (this.list.length >= MOST) this.list.shift();
    this.list.push({ art, n, x, y, z, vx: 0, vy: 0, vz: 0, drag: 0, fall: 0, t: 0, life, w0, w1, flip: this.rng() < 0.5, spin: 0, tint: WHITE, fade: 0.7, glow: 0, light: null, ...o });
  }

  /** Ein Stück Feuer, das aus einer Düse oder aus dem Boden schießt: Es bremst, wälzt sich auf und steigt. fan = so weit streut es auf und ab (m/s) */
  fire(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, fan = 0): void {
    const a = this.rng() < 0.5 ? 'feuer_a' : 'feuer_b';
    this.add(a, FEUER, x, y, z, life * this.rand(0.8, 1.2), size * 0.3, size * this.rand(0.8, 1.25), { vx, vy: vy + this.rand(-fan, fan), vz, drag: 2.2, fall: -2, fade: 0.5 });
  }

  /** Eine Sprengladung geht hoch; R = so weit reicht sie. calm = mitten im Dauerfeuer: dann ohne Rauch, sonst sähe man nichts mehr */
  blast(x: number, y: number, z: number, R: number, calm: boolean): void {
    const w = R * 1.25;
    this.add('knall', KNALL, x, y, z, calm ? 0.42 : 0.62, w * 0.75, w * 1.1, { vy: 0.35, drag: 1 });
    if (!calm) for (let i = 0; i < 3; i++) this.smoke(x + this.rand(-0.4, 0.4), y + this.rand(0, 0.4), z + this.rand(-0.4, 0.4), this.rand(0.8, 1.3), this.rand(0.7, 1.1), SOOTY, 0.18);
    for (let i = calm ? 3 : 8; i > 0; i--) this.chip(x, y, z, this.rand(2, 5.5), this.rand(0, 6.283), this.rand(1.5, 5), 1.5);
  }

  /** Eine Rakete geht hoch, R = so weit reicht sie: ein Feuerball, um ihn herum platzen kleinere nach, Flammen schlagen flach nach außen, darüber
   * steht lange der Rauch */
  gross(x: number, y: number, z: number, R: number): void {
    this.add('knall', KNALL, x, y + 0.15, z, 0.78, R * 0.9, R * 1.3, { vy: 0.5, drag: 1 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283 + this.rand(-0.4, 0.4),
        d = R * this.rand(0.3, 0.6),
        w = R * this.rand(0.4, 0.62);
      this.add('knall', KNALL, x + Math.cos(a) * d, y + this.rand(-0.3, 0.9), z + Math.sin(a) * d, this.rand(0.45, 0.65), w * 0.7, w, { t: -this.rand(0.03, 0.2), vy: 0.6, drag: 1 });
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + this.rand(0, 0.5),
        v = R * this.rand(1.6, 2.6);
      this.fire(x + Math.cos(a) * 0.5, y - 0.1, z + Math.sin(a) * 0.5, Math.cos(a) * v, 0.4, Math.sin(a) * v, 0.42, 0.75, 0.5);
    }
    for (let i = 0; i < 6; i++) this.smoke(x + this.rand(-0.3, 0.3) * R, y + this.rand(0, 1), z + this.rand(-0.3, 0.3) * R, this.rand(1.3, 2.2), R * this.rand(0.32, 0.5), SOOTY, this.rand(0.18, 0.45));
    for (let i = 14; i > 0; i--) this.chip(x, y, z, this.rand(3, 8), this.rand(0, 6.283), this.rand(2.5, 6.5), 1.8);
  }

  /** Was eine Rakete im Flug (Richtung dx, dz) hinter sich lässt: eine Flamme, die gleich verlischt, und Rauch, der stehen bleibt */
  schweif(x: number, y: number, z: number, dx: number, dz: number): void {
    this.fire(x, y, z, -dx * 1.5, 0, -dz * 1.5, 0.2, 0.34);
    this.smoke(x - dx * 0.2, y, z - dz * 0.2, this.rand(0.7, 1.1), this.rand(0.34, 0.5), DUSTY, 0.05);
  }

  /** Ein Tritt des Widders: Das Feuer schlägt nur flach aus dem Boden, sonst sähe man ihn nicht */
  tread(x: number, z: number): void {
    const y = this.g.arena.groundAt(x, z);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283 + this.rand(0, 1);
      this.fire(x + Math.cos(a) * 0.35, y + 0.14, z + Math.sin(a) * 0.35, Math.cos(a) * 3, 0.1, Math.sin(a) * 3, 0.36, 0.42);
    }
    for (let i = 0; i < 5; i++) this.chip(x, y + 0.1, z, this.rand(1.5, 4), this.rand(0, 6.283), this.rand(1.5, 4), 1.2);
  }

  /** Rauch, der langsam steigt; er kommt erst nach `wait` Sekunden */
  private smoke(x: number, y: number, z: number, life: number, w: number, tint: RGB, wait = 0): void {
    const a = this.rng() < 0.5 ? 'rauch_a' : 'rauch_b';
    this.add(a, RAUCH, x, y, z, life, w * 0.55, w, { t: -wait, vx: this.rand(-0.2, 0.2), vy: this.rand(0.4, 0.8), vz: this.rand(-0.2, 0.2), drag: 0.8, tint, light: [-1, 0, 0] });
  }

  private chip(x: number, y: number, z: number, v: number, a: number, up: number, size: number): void {
    const w = this.rand(0.06, 0.12) * size;
    this.add('splitter' + Math.floor(this.rng() * 4), 1, x, y, z, this.rand(0.45, 0.9), w, w, { vx: Math.cos(a) * v, vy: up, vz: Math.sin(a) * v, fall: 10, spin: this.rand(-14, 14), light: [-1, 0, 0] });
  }

  /** Ein Schuss schlägt in die Mauer (er kam aus Richtung dx, dz): ein Funkenstern in seiner Farbe, Staub und Splitter */
  struck(x: number, y: number, z: number, dx: number, dz: number, col: RGB, power = 1): void {
    this.spark(x - dx * 0.08, y, z - dz * 0.08, col, 0.5 * power);
    const back = Math.atan2(-dz, -dx);
    for (let i = Math.round(2 + 2 * power); i > 0; i--) this.chip(x - dx * 0.1, y, z - dz * 0.1, this.rand(0.7, 2.6), back + this.rand(-0.9, 0.9), this.rand(0.4, 2.8), 0.85);
    // (der Staub ist gleich zerrissen: eine runde Wolke sähe aus wie ein Schneeball)
    const life = this.rand(0.7, 1);
    this.smoke(x - dx * 0.16, y, z - dz * 0.16, life, 0.4 * power, DUSTY, -0.4 * life);
  }

  /** Nur der Funkenstern: wo ein Blitz, ein Bolzen oder ein Blatt trifft. w = so groß */
  spark(x: number, y: number, z: number, col: RGB, w: number, life = 0.2): void {
    this.add('treff', TREFF, x, y, z, life, w * 0.8, w * 1.15, { tint: [col[0] * 0.7 + 0.3, col[1] * 0.7 + 0.3, col[2] * 0.7 + 0.3], glow: 0.35 });
  }

  /** Jedes Bild, in der Zeit des Bildes */
  update(dt: number): void {
    const { list, g } = this;
    if (!list.length) return;
    let k = 0;
    for (const p of list) {
      p.t += dt;
      if (p.t >= p.life) continue;
      list[k++] = p;
      if (p.t < 0) continue;
      const b = Math.exp(-p.drag * dt);
      p.vx *= b;
      p.vz *= b;
      p.vy = p.vy * b - p.fall * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.fall <= 0) {
        // (Feuer leckt am Boden entlang, statt darin zu versinken)
        if (p.vy < 0) p.y = Math.max(p.y, g.arena.groundAt(p.x, p.z) + p.w1 * 0.3);
        continue;
      }
      // Splitter hüpfen und bleiben liegen
      const floor = g.arena.groundAt(p.x, p.z) + p.w0 * 0.35;
      if (p.y >= floor) continue;
      p.y = floor;
      p.vy = p.vy < -1.2 ? p.vy * -0.35 : 0;
      p.vx *= 0.5;
      p.vz *= 0.5;
      p.spin *= 0.4;
    }
    list.length = k;
  }

  draw(r: Renderer, rx: number, rz: number, cam: Camera): void {
    const W = r.world;
    for (const p of this.list) {
      if (p.t < 0) continue;
      const d = Math.hypot(p.x - cam.x, p.z - cam.z);
      if (d < 0.3) continue;
      if (p.light && p.light[0] < 0) r.lights.sample(p.x, p.y, p.z, p.light, 0.3);
      const u = p.t / p.life;
      // (es wächst erst schnell, dann langsam; dicht vor den Augen bleibt es klein, sonst nähme es die Sicht)
      const w = (p.w0 + (p.w1 - p.w0) * (1 - (1 - u) ** 2)) * (p.n > 1 ? clamp((d - 0.1) / 3.4, 0.12, 1) : 1);
      const name = p.n > 1 ? p.art + Math.min(p.n - 1, Math.floor(u * p.n)) : p.art;
      const from = W.n;
      W.billboard(r.prop(name, d, w)!, rx, rz, p.x, p.y - w / 2, p.z, w, w, p.light ?? WHITE, p.tint, u > p.fade ? 1 - ((u - p.fade) / (1 - p.fade)) * 0.85 : 1, 0, p.glow, p.flip);
      if (p.spin) W.tip(from, p.spin * p.t, rx, rz, p.x, p.y, p.z);
    }
  }
}
