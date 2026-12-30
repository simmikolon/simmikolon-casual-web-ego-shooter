// Das Leben auf der Glut: Blasen wölben sich auf und platzen, Lohen schlagen aus den Rissen, am Fuß der Fälle spritzt es, Schlacke und Gebein
// treiben vorbei – und ab und zu kommt eine Seele hoch, schreit und versinkt wieder. Es ist reine Kulisse: nichts davon trifft oder warnt.
//
// Alles folgt aus Zeit und Ort. Jede Zelle hat ihren eigenen Takt, und je Takt entscheidet ein Hash, was dort geschieht. Darum braucht es
// keinen Zustand und kein update, und der Zufall des Spiels bleibt unberührt: dieselbe Saat spielt mit und ohne Glut dieselbe Partie.
import { BLASE_BILDER, BLASE_PLATZT, GISCHT_BILDER, HAND_BILDER, LOHE_BILDER, RING_BILDER, SEELE_BILDER } from '../../art/deko/glut';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { WHITE } from '../common';
import type { Game } from '../game';

/** so weit sieht man die kleinen Dinge, die großen, und die Tropfen */
const NAH = 15,
  FERN = 34,
  TROPFEN = 20;
/** in diesem Licht steht alles hier: so hell wie die Fläche selbst, und so viel davon blüht auf */
const SCHEIN: RGB = [0.92, 0.77, 0.6],
  BLUETE = 0.14;
/** Tropfen kühlen im Flug ab */
const HITZE: RGB[] = [[1, 0.93, 0.62], [1, 0.72, 0.24], [1, 0.46, 0.1], [0.72, 0.17, 0.05]];
/** so schnell treibt die Fläche (Schritte je Sekunde, wie im Shader: gfx/glut.ts) */
const DRIFT_X = -3 / 64,
  DRIFT_Z = -1.8 / 64;

interface Ort {
  x: number;
  z: number;
  y: number;
  seed: number;
  /** ringsum liegt Glut: Platz für Großes */
  frei: boolean;
}
interface Fuss {
  x: number;
  z: number;
  y: number;
  /** Richtung zum Fall */
  dx: number;
  dz: number;
  seed: number;
}

/** Hash 0..1 aus Saat, Takt und Nummer */
const wurf = (seed: number, n: number, k: number): number => {
  let h = Math.imul(seed, 374761393) ^ Math.imul(n, 668265263) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export class Glutleben {
  private orte: Ort[] = [];
  private fuesse: Fuss[] = [];
  private r!: Renderer;
  private rx = 0;
  private rz = 0;

  constructor(private readonly g: Game) {}

  init(): void {
    const A = this.g.arena;
    const map = A.glutMap();
    if (!map) return;
    for (let i = 0; i < A.w * A.h; i++) {
      const x = (i % A.w) + 0.5,
        z = ((i / A.w) | 0) + 0.5;
      if (!A.inLava(x, z)) continue;
      const y = A.surfaceAt(x, z);
      const fall = map[i * 4 + 1];
      // (neben einem Körper, der in der Glut steht, hat eine Zelle kein Ufer, aber auch keinen Platz)
      let frei = map[i * 4] === 0 && fall === 0;
      for (let k = 0; k < 9 && frei; k++) frei = A.inLava(x + (k % 3) - 1, z + ((k / 3) | 0) - 1);
      this.orte.push({ x, z, y, seed: i + 1, frei });
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dz], k) => {
        if (fall & (1 << k)) this.fuesse.push({ x, z, y, dx, dz, seed: i * 4 + k + 7 });
      });
    }
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    this.r = r;
    this.rx = rx;
    this.rz = rz;
    // Blickrichtung: (rx, rz) zeigt nach rechts
    const vx = rz,
      vz = -rx;
    for (const o of this.orte) {
      const dx = o.x - cam.x,
        dz = o.z - cam.z;
      const d2 = dx * dx + dz * dz;
      // (direkt vor der Linse wäre alles ein Klotz)
      if (d2 > FERN * FERN || d2 < 0.8 || dx * vx + dz * vz < -1) continue;
      this.stelle(o, time, Math.sqrt(d2), dx, dz);
    }
    for (const f of this.fuesse) {
      const dx = f.x - cam.x,
        dz = f.z - cam.z;
      const d = Math.hypot(dx, dz);
      if (d < FERN && dx * vx + dz * vz > -1) this.fuss(f, time, d);
    }
  }

  /** Ein Bild, das auf der Glut steht: (x, y, z) = Mitte seines Fußes, d = Abstand zur Kamera */
  private bild(name: string, x: number, y: number, z: number, d: number, flip = false, k = 1): void {
    const rect = this.r.prop(name, d);
    if (!rect) return;
    const u = rect.ppu ?? 64;
    this.r.world.billboard(rect, this.rx, this.rz, x, y, z, (rect.w / u) * k, (rect.h / u) * k, SCHEIN, WHITE, 1, 0, BLUETE, flip);
  }

  private ring(x: number, y: number, z: number, t: number, w: number, d: number): void {
    if (t < 0 || t >= 1 || d > TROPFEN) return;
    const rect = this.r.prop('gl_ring' + Math.floor(t * RING_BILDER), d);
    if (rect) this.r.decals.floorQuad(rect, x, y + 0.004, z, w, x * 7 + z * 3, SCHEIN, WHITE, 1, BLUETE);
  }

  /** Was gerade an dieser Stelle geschieht; (dx, dz) = von der Kamera dorthin */
  private stelle(o: Ort, time: number, d: number, dx: number, dz: number): void {
    const s = o.seed;
    const takt = 5.5 + 4.5 * wurf(s, 0, 1);
    const at = time / takt + wurf(s, 0, 2) * 9;
    const n = Math.floor(at),
      t = (at - n) * takt;
    const q = wurf(s, n, 3);
    const luft = o.frei ? 0.8 : 0.42;
    const x = o.x + (wurf(s, n, 4) - 0.5) * luft + DRIFT_X * t,
      z = o.z + (wurf(s, n, 5) - 0.5) * luft + DRIFT_Z * t;
    const flip = wurf(s, n, 6) > 0.5;
    if (q < 0.3) {
      // zwei, drei kleine kurz nacheinander
      if (d > NAH) return;
      for (let k = 0; k < 2 + (q < 0.14 ? 1 : 0); k++) {
        const a = wurf(s, n, 10 + k) * 6.28,
          e = k * 0.17;
        this.blase('s', o, n * 8 + k, x + Math.cos(a) * e, z + Math.sin(a) * e, t - 0.2 - k * (0.35 + wurf(s, n, 20 + k)), 1.5, d, dx, dz, flip);
      }
    } else if (q < 0.42) this.blase('m', o, n * 8, x, z, t - 0.1, 2.1, d, dx, dz, flip);
    else if (q < 0.475) {
      if (o.frei) this.blase('l', o, n * 8, x, z, t - 0.1, 3, d, dx, dz, flip);
    } else if (q < 0.55) {
      const k = Math.floor((t - 0.2) * 9);
      // sie leckt zweimal, bevor sie fällt
      const b = k < 5 ? k : k < 9 ? k - 3 : k - 6;
      if (k >= 0 && b < LOHE_BILDER) this.bild((q < 0.51 ? 'gl_lohe_a' : 'gl_lohe_b') + b, x, o.y - 0.02, z, d, flip, 0.8 + 0.5 * wurf(s, n, 7));
    } else if (q < 0.595) this.treibgut(o, n, q < 0.558 ? 0 : q < 0.566 ? 1 : q < 0.588 ? 2 : 3, x, z, t, takt, d, dx, dz, flip);
    else if (q < 0.609 && o.frei) {
      const T = 4.6;
      if (t >= T) return;
      const f = Math.min(SEELE_BILDER - 1, Math.floor((t / T) * SEELE_BILDER));
      this.ring(x, o.y, z, t / 1.1, 1.5, d);
      this.ring(x, o.y, z, (t - T * 0.82) / 1.1, 1.5, d);
      // im Schrei zittert sie
      const zit = f > 3 && f < 8 ? (Math.floor(time * 14) & 1) / 64 : 0;
      this.bild((q < 0.602 ? 'gl_seele_a' : 'gl_seele_b') + f, x + this.rx * zit, o.y - 0.03, z + this.rz * zit, d);
      if (f > 3 && f < 8) this.r.add.disc(this.rx, this.rz, x, o.y + 0.5, z, 0.5, 1, 0.55, 0.16, 0.1);
    } else if (q > 0.984 && o.frei) {
      const T = 3.2;
      if (t >= T) return;
      this.ring(x, o.y, z, t / 0.9, 1, d);
      this.bild('gl_hand' + Math.min(HAND_BILDER - 1, Math.floor((t / T) * HAND_BILDER)), x, o.y - 0.03, z, d, flip);
    }
  }

  /** Eine Blase: r = s, m, l; t = seit ihrem Anfang, T = so lange lebt sie */
  private blase(r: 's' | 'm' | 'l', o: Ort, n: number, x: number, z: number, t: number, T: number, d: number, dx: number, dz: number, flip: boolean): void {
    if (t < 0 || (r !== 'l' && d > (r === 's' ? NAH : FERN * 0.75))) return;
    const breit = r === 's' ? 0.3 : r === 'm' ? 0.52 : 0.92;
    // sie wächst langsam und platzt schnell
    const auf = T * 0.72;
    const f = t < auf ? Math.floor((t / auf) * BLASE_PLATZT) : BLASE_PLATZT + Math.floor(((t - auf) / (T - auf)) * (BLASE_BILDER - BLASE_PLATZT));
    const k = d > 0.1 ? (breit * 0.22) / d : 0;
    if (f < BLASE_BILDER) this.bild('gl_blase_' + r + f, x - dx * k, o.y - 0.01, z - dz * k, d, flip);
    this.ring(x, o.y, z, (t - auf) / (r === 'l' ? 1.5 : 1), breit * 2.3, d);
    if (r !== 's') this.tropfen(o, n, x, z, t - auf, r === 'l' ? 11 : 4, r === 'l' ? 2.7 : 1.7, r === 'l' ? 0.05 : 0.034, d);
    if (r === 'l' && t > auf && t < auf + 0.35) this.r.add.disc(this.rx, this.rz, x, o.y + 0.25, z, 0.9, 1, 0.62, 0.2, 0.3 * (1 - (t - auf) / 0.35));
  }

  /** Tropfen, die beim Platzen wegfliegen: reine Wurfbahn */
  private tropfen(o: Ort | Fuss, n: number, x: number, z: number, t: number, zahl: number, kraft: number, dick: number, d: number, weit = 0.4): void {
    if (t < 0 || t > 1.6 || d > TROPFEN) return;
    const white = this.r.world.rects.white;
    for (let k = 0; k < zahl; k++) {
      const a = wurf(o.seed, n, 30 + k) * 6.28,
        v = kraft * (0.55 + 0.6 * wurf(o.seed, n, 50 + k));
      const y = v * t - 4.2 * t * t;
      if (y < 0) continue;
      const e = weit * v * t * (0.3 + 0.7 * wurf(o.seed, n, 70 + k));
      const c = HITZE[Math.min(3, Math.floor((t * 8.4) / (2 * v) * 4))];
      const s = dick * (0.7 + 0.6 * wurf(o.seed, n, 90 + k));
      this.r.world.billboard(white, this.rx, this.rz, x + Math.cos(a) * e, o.y + y, z + Math.sin(a) * e, s, s, WHITE, c, 1, 0, 0.35);
    }
  }

  /** Es taucht auf, treibt ein Stück und geht unter */
  private treibgut(o: Ort, n: number, was: number, x: number, z: number, t: number, takt: number, d: number, dx: number, dz: number, flip: boolean): void {
    if (d > FERN * 0.8 || (was === 1 && !o.frei)) return;
    const name = 'gl_treib' + was;
    const rect = this.r.prop(name, d);
    if (!rect) return;
    const h = rect.h / (rect.ppu ?? 64);
    // ganz versunken liegt es unter der Fläche; es hebt und senkt sich mit ihr
    const da = Math.min(1, t / 1.4, (takt - t) / 1.4);
    const tief = h * (1 - da * da * (3 - 2 * da)) + (da > 0.99 ? 0.012 + 0.012 * Math.sin(t * 2.2 + n) : 0);
    this.bild(name, x - dx * 0.002, o.y - tief, z - dz * 0.002, d, flip);
    this.ring(x, o.y, z, (t - 0.5) / 1.3, 0.9, d);
    this.ring(x, o.y, z, (t - takt + 1.2) / 1.3, 0.9, d);
  }

  /** Am Fuß eines Falls: Gischt, die nie aufhört, Klumpen, die herausgeschleudert werden, und Dunst */
  private fuss(f: Fuss, time: number, d: number): void {
    const k = Math.floor(time * 9 + wurf(f.seed, 0, 1) * 4) % GISCHT_BILDER;
    const x = f.x + f.dx * 0.4,
      z = f.z + f.dz * 0.4;
    const rect = this.r.prop('gl_gischt' + k, d);
    if (rect) {
      // sie steht vor der Wand und läuft in die der Nachbarzelle über
      const hh = (rect.h / (rect.ppu ?? 64)) * (0.85 + 0.3 * wurf(f.seed, Math.floor(time * 3), 2));
      this.r.world.wallQuad(rect, x - f.dz * 0.56, z + f.dx * 0.56, x + f.dz * 0.56, z - f.dx * 0.56, f.y - 0.02, f.y + hh, 0, 0, rect.w, rect.h, SCHEIN, WHITE, BLUETE);
    }
    const T = 1.1;
    for (let j = 0; j < 2; j++) {
      const at = time / T + j * 0.5 + wurf(f.seed, j, 3);
      const n = Math.floor(at);
      const e = (wurf(f.seed, n, 4 + j) - 0.5) * 0.8;
      this.tropfen(f, n * 2 + j, x + f.dz * e, z + f.dx * e, (at - n) * T, 3, 2.2, 0.045, d, 0.5);
    }
    const w = 0.5 + 0.5 * Math.sin(time * 1.7 + f.seed);
    this.r.add.disc(this.rx, this.rz, x - f.dx * 0.15, f.y + 0.28 + 0.06 * w, z - f.dz * 0.15, 0.62, 1, 0.5, 0.14, 0.07 + 0.03 * w);
  }
}
