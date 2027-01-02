// WebGL2-Renderer: zeichnet die Szene in einen niedrig aufgelösten Puffer
// (Pixel-Look) und schickt sie dann durch Bloom und CRT-Shader auf den Schirm.
import * as S from './shaders';
import { MAX_LIGHTS, MAX_SPOTS, VISOR_K } from './shaders';
import { Annex, type Atlas, type Rect } from './atlas';
import { Glut } from './glut';
import { lagen, mittel } from './lagen';
import { Himmel, himmelFS } from './himmel';
import type { Himmelsbild, Himmelsname } from '../art/himmel';
import { Stains } from './stains';
import type { Pix } from './pix';
import { HELM_SHELL, VISOR_BEND, type VisorArt } from '../art/visor';
import { GLYPH_W } from '../art/font';
import { fernTile } from '../art/tiles/fein';
import { T, TILE } from '../art/tiles/ids';
import { clamp, mul, ortho2d, perspective, viewYaw } from '../core/util';

export { MAX_LIGHTS };

export type RGB = readonly [number, number, number];
const WHITE: RGB = [1, 1, 1];
const BLACK: RGB = [0, 0, 0];

// ---------------------------------------------------------------- Lichter

/** Punktlichter eines Frames. Wird vom Shader (Level) und auf der CPU (Sprites) genutzt. */
export class LightSet {
  pos = new Float32Array(MAX_LIGHTS * 4);
  col = new Float32Array(MAX_LIGHTS * 3);
  n = 0;
  ambient: [number, number, number] = [0.1, 0.1, 0.1];
  /** Glutschein der Arena (siehe Arena.glowAt) – beleuchtet auch die Sprites; null = keiner */
  glowAt: ((x: number, z: number) => number) | null = null;
  glowCol: RGB = [0, 0, 0];
  /** ... und ihr zweiter Schein (Wasser neben der Glut, siehe Arena.glow2At) */
  glow2At: ((x: number, z: number) => number) | null = null;
  glow2Col: RGB = [0, 0, 0];
  /**
   * Himmelslicht der Arena je Ort (siehe Arena.shadeAt): unter Dächern bleibt vom Grundlicht nur
   * ein Teil, unter freiem Himmel kommt `sky` (der Mond) dazu. null = überall dasselbe Grundlicht.
   */
  skyAt: ((x: number, z: number) => number) | null = null;
  sky: [number, number, number] = [0, 0, 0];
  /** Festes Licht der Karte (siehe game/bake.ts): legt zu `out` dazu, was an diesem Ort ankommt – null = keines */
  bakeAt: ((x: number, y: number, z: number, out: [number, number, number]) => void) | null = null;
  private readonly fixed: [number, number, number] = [0, 0, 0];
  /**
   * Taschenlampe: Lichtkegel vom Betrachter aus, je Kopf einer (spots = so viele brennen). Je Kegel vier Werte:
   * spotPos = Ort und Reichweite, spotDir = Richtung und Kosinus des äußeren Kegels, spotCol = Farbe und Kosinus
   * des inneren.
   */
  spots = 0;
  spotPos = new Float32Array(MAX_SPOTS * 4);
  spotDir = new Float32Array(MAX_SPOTS * 4);
  spotCol = new Float32Array(MAX_SPOTS * 4);

  clear(): void {
    this.n = 0;
    this.spots = 0;
  }

  /** Ein Kegel der Taschenlampe: Ort, Richtung (normiert), Reichweite, halber Öffnungswinkel außen und innen, Farbe. */
  spot(x: number, y: number, z: number, dx: number, dy: number, dz: number, range: number, outer: number, inner: number, r: number, g: number, b: number): void {
    if (this.spots >= MAX_SPOTS) return;
    const i = this.spots++ * 4;
    this.spotPos.set([x, y, z, range], i);
    this.spotDir.set([dx, dy, dz, Math.cos(outer)], i);
    this.spotCol.set([r, g, b, Math.cos(inner)], i);
  }

  add(x: number, y: number, z: number, radius: number, r: number, g: number, b: number): void {
    if (this.n >= MAX_LIGHTS) return;
    const i = this.n++;
    this.pos[i * 4] = x;
    this.pos[i * 4 + 1] = y;
    this.pos[i * 4 + 2] = z;
    this.pos[i * 4 + 3] = radius;
    this.col[i * 3] = r;
    this.col[i * 3 + 1] = g;
    this.col[i * 3 + 2] = b;
  }

  /**
   * Lichtfarbe an einem Punkt – stufig quantisiert, passend zum Level-Shader. Ohne `torch` zählt die Taschenlampe
   * nicht mit: für Figuren, auf die sie im Shader Pixel für Pixel fällt (SpriteBatch.lamp).
   */
  sample(x: number, y: number, z: number, out: [number, number, number], min = 0.16, torch = true): void {
    let r = this.ambient[0],
      g = this.ambient[1],
      b = this.ambient[2];
    if (this.skyAt) {
      const s = this.skyAt(x, z);
      const k = 0.5 + 0.5 * s,
        m = Math.max(0, s);
      r = r * k + this.sky[0] * m;
      g = g * k + this.sky[1] * m;
      b = b * k + this.sky[2] * m;
    }
    if (this.bakeAt) {
      const f = this.fixed;
      f[0] = f[1] = f[2] = 0;
      this.bakeAt(x, y, z, f);
      r += f[0];
      g += f[1];
      b += f[2];
    }
    const p = this.pos,
      c = this.col;
    for (let i = 0; i < this.n; i++) {
      const dx = p[i * 4] - x,
        dy = p[i * 4 + 1] - y,
        dz = p[i * 4 + 2] - z;
      const rad = p[i * 4 + 3];
      let a = 1 - (dx * dx + dy * dy + dz * dz) / (rad * rad);
      if (a <= 0) continue;
      a *= a * 0.8;
      r += c[i * 3] * a;
      g += c[i * 3 + 1] * a;
      b += c[i * 3 + 2] * a;
    }
    if (this.glowAt) {
      // von unten angestrahlt: mit der Höhe lässt der Schein nach
      const k = this.glowAt(x, z) * Math.max(0.35, 1 - Math.max(0, y) * 0.35);
      r += this.glowCol[0] * k;
      g += this.glowCol[1] * k;
      b += this.glowCol[2] * k;
    }
    if (this.glow2At) {
      const k = this.glow2At(x, z) * Math.max(0.35, 1 - Math.max(0, y) * 0.35);
      r += this.glow2Col[0] * k;
      g += this.glow2Col[1] * k;
      b += this.glow2Col[2] * k;
    }
    for (let i = 0; torch && i < this.spots * 4; i += 4) {
      // Taschenlampe – wie im Shader (spotAt), nur ohne Einfallswinkel
      const sp = this.spotPos;
      const dx = x - sp[i],
        dy = y - sp[i + 1],
        dz = z - sp[i + 2];
      const d2 = dx * dx + dy * dy + dz * dz;
      const att = 1 - d2 / (sp[i + 3] * sp[i + 3]);
      // was der Träger selbst in der Hand hält, steht nicht im Kegel
      if (att > 0 && d2 > 0.2) {
        const sd = this.spotDir,
          sc = this.spotCol;
        const ca = (dx * sd[i] + dy * sd[i + 1] + dz * sd[i + 2]) / Math.sqrt(d2);
        const step = (e0: number, e1: number): number => {
          const t = Math.min(1, Math.max(0, (ca - e0) / (e1 - e0)));
          return t * t * (3 - 2 * t);
        };
        const k = att * att * (step(sd[i + 3], sc[i + 3]) * (0.72 + 0.5 * step(sc[i + 3], 1)) + step(sd[i + 3] - 0.22, sd[i + 3]) * 0.1) * 0.85 * Math.min(1, 0.22 + d2 * 0.055);
        r += sc[i] * k;
        g += sc[i + 1] * k;
        b += sc[i + 2] * k;
      }
    }
    const q = (v: number): number => {
      const s = Math.round(Math.sqrt(Math.max(v, min)) * 8) / 8;
      return s * s;
    };
    out[0] = q(r);
    out[1] = q(g);
    out[2] = q(b);
  }
}

/**
 * Farbe des hellen Saums um die Monster: das Gegenteil der Arena. Wo alles glüht, ist er kühl, in blauer Nacht warm wie
 * Kerzenlicht – so hebt er sich überall ab.
 */
function rimColor(t: Theme): RGB {
  const warm = clamp((t.ambient[0] - t.ambient[2]) * 6 + (t.glow[0] - t.glow[2]) * 0.6 + 0.5, 0, 1);
  return [1 - 0.42 * warm, 0.86, 0.62 + 0.38 * warm];
}

// ---------------------------------------------------------------- Batches

const SPR_STRIDE = 15;

/** Eine Ecke im Raum */
export type Point = readonly [number, number, number];

/** Sammelt texturierte Vierecke (Billboards, Bodendecals, HUD, Text). */
export class SpriteBatch {
  data: Float32Array;
  n = 0;
  rects: Record<string, Rect> = {};
  /** Versatz für alles, was in Bildschirmpixeln gezeichnet wird (die Anzeigen im Helm-Visier rücken vom Rand ab) */
  ox = 0;
  oy = 0;
  /** So viel Licht der Taschenlampe fällt auf das, was jetzt gezeichnet wird (0..1, in Achteln): je Pixel, siehe SPRITE_FS */
  lamp = 0;
  /** Saum um den Umriss (0..1 hell, 0..-1 dunkel) für alles, was ab jetzt dazukommt – die Monster setzen ihn, siehe draw/kontrast.ts */
  rim = 0;

  constructor(readonly cap: number) {
    this.data = new Float32Array(cap * 4 * SPR_STRIDE);
  }

  clear(): void {
    this.n = 0;
  }

  private v(
    i: number,
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    l: RGB,
    t: RGB,
    alpha: number,
    flash: number,
    glow: number,
  ): void {
    const d = this.data;
    d[i] = x;
    d[i + 1] = y;
    d[i + 2] = z;
    d[i + 3] = u;
    d[i + 4] = v;
    d[i + 5] = l[0];
    d[i + 6] = l[1];
    d[i + 7] = l[2];
    d[i + 8] = t[0];
    d[i + 9] = t[1];
    d[i + 10] = t[2];
    d[i + 11] = this.lamp > 0 ? Math.min(1, Math.max(0, alpha)) + 2 * Math.round(this.lamp * 8) : alpha;
    d[i + 12] = flash;
    d[i + 13] = glow;
    d[i + 14] = this.rim;
  }

  /** Aufrechtes Billboard; (x,y,z) ist die untere Mitte, (rx,rz) der Rechts-Vektor der Kamera. */
  billboard(
    r: Rect,
    rx: number,
    rz: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    light: RGB,
    tint: RGB = WHITE,
    alpha = 1,
    flash = 0,
    glow = 0,
    flip = false,
  ): void {
    if (this.n >= this.cap) return;
    const i = this.n++ * 4 * SPR_STRIDE;
    const hx = rx * w * 0.5,
      hz = rz * w * 0.5;
    const e = 0.02;
    let u0 = r.x + e,
      u1 = r.x + r.w - e;
    if (flip) {
      const t = u0;
      u0 = u1;
      u1 = t;
    }
    const v0 = r.y + e,
      v1 = r.y + r.h - e;
    this.v(i, x - hx, y + h, z - hz, u0, v0, light, tint, alpha, flash, glow);
    this.v(i + SPR_STRIDE, x + hx, y + h, z + hz, u1, v0, light, tint, alpha, flash, glow);
    this.v(i + SPR_STRIDE * 2, x + hx, y, z + hz, u1, v1, light, tint, alpha, flash, glow);
    this.v(i + SPR_STRIDE * 3, x - hx, y, z - hz, u0, v1, light, tint, alpha, flash, glow);
  }

  /**
   * Kippt alles, was seit dem Bild Nummer `from` (vorher: n) dazukam, um den Punkt (x,y,z) in der Bildebene – rechtsherum,
   * a im Bogenmaß; (rx,rz) der Rechts-Vektor der Kamera.
   */
  tip(from: number, a: number, rx: number, rz: number, x: number, y: number, z: number): void {
    const c = Math.cos(a),
      s = Math.sin(a);
    const d = this.data;
    for (let i = from * 4 * SPR_STRIDE; i < this.n * 4 * SPR_STRIDE; i += SPR_STRIDE) {
      const u = (d[i] - x) * rx + (d[i + 2] - z) * rz,
        v = d[i + 1] - y;
      const w = u * c + v * s - u;
      d[i] += rx * w;
      d[i + 2] += rz * w;
      d[i + 1] = y + v * c - u * s;
    }
  }

  /**
   * Zieht alles, was seit dem Bild Nummer `from` dazukam, in ein Loch: In der Bildebene um (x,y,z) um `a` gedreht (rechtsherum), `k`-mal so groß, in
   * Richtung (du,dv) des Bildes `lang`-mal so lang (und quer dazu schmaler), dann um (wx,wy,wz) verschoben.
   */
  saug(from: number, a: number, k: number, lang: number, du: number, dv: number, rx: number, rz: number, x: number, y: number, z: number, wx: number, wy: number, wz: number): void {
    const c = Math.cos(a) * k,
      s = Math.sin(a) * k,
      schmal = 1 / Math.sqrt(lang);
    const d = this.data;
    for (let i = from * 4 * SPR_STRIDE; i < this.n * 4 * SPR_STRIDE; i += SPR_STRIDE) {
      const u = (d[i] - x) * rx + (d[i + 2] - z) * rz,
        v = d[i + 1] - y;
      const u1 = u * c + v * s,
        v1 = v * c - u * s;
      const l = u1 * du + v1 * dv,
        q = v1 * du - u1 * dv;
      const u2 = (l * du) * lang - q * dv * schmal,
        v2 = (l * dv) * lang + q * du * schmal;
      d[i] += rx * (u2 - u) + wx;
      d[i + 2] += rz * (u2 - u) + wz;
      d[i + 1] = y + v2 + wy;
    }
  }

  /**
   * Senkrechtes Viereck von (ax,az) nach (bx,bz) zwischen den Höhen y0 und y1 – für alles, was
   * fest im Raum steht statt sich zur Kamera zu drehen (Fallgitter). (u0,v0)-(u1,v1) wählt den
   * Ausschnitt des Sprites in Pixeln; v0 liegt oben.
   */
  wallQuad(
    r: Rect,
    ax: number,
    az: number,
    bx: number,
    bz: number,
    y0: number,
    y1: number,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    light: RGB,
    tint: RGB = WHITE,
    glow = 0,
  ): void {
    if (this.n >= this.cap) return;
    const i = this.n++ * 4 * SPR_STRIDE;
    const e = 0.02;
    const ua = r.x + u0 + e,
      ub = r.x + u1 - e,
      va = r.y + v0 + e,
      vb = r.y + v1 - e;
    this.v(i, ax, y1, az, ua, va, light, tint, 1, 0, glow);
    this.v(i + SPR_STRIDE, bx, y1, bz, ub, va, light, tint, 1, 0, glow);
    this.v(i + SPR_STRIDE * 2, bx, y0, bz, ub, vb, light, tint, 1, 0, glow);
    this.v(i + SPR_STRIDE * 3, ax, y0, az, ua, vb, light, tint, 1, 0, glow);
  }

  /**
   * Viereck aus vier freien Ecken – für Körper, die fest im Raum stehen (das Tor am Altar): der Ausschnitt (u0,v0)-(u1,v1) des
   * Sprites, a = seine linke obere Ecke, dann im Uhrzeigersinn.
   */
  quad(r: Rect, a: Point, b: Point, c: Point, d: Point, u0: number, v0: number, u1: number, v1: number, light: RGB, tint: RGB = WHITE, glow = 0): void {
    if (this.n >= this.cap) return;
    const i = this.n++ * 4 * SPR_STRIDE;
    const e = 0.02;
    const ua = r.x + u0 + e,
      ub = r.x + u1 - e,
      va = r.y + v0 + e,
      vb = r.y + v1 - e;
    this.v(i, a[0], a[1], a[2], ua, va, light, tint, 1, 0, glow);
    this.v(i + SPR_STRIDE, b[0], b[1], b[2], ub, va, light, tint, 1, 0, glow);
    this.v(i + SPR_STRIDE * 2, c[0], c[1], c[2], ub, vb, light, tint, 1, 0, glow);
    this.v(i + SPR_STRIDE * 3, d[0], d[1], d[2], ua, vb, light, tint, 1, 0, glow);
  }

  /** Flaches, gedrehtes Viereck auf dem Boden (Blutflecken). */
  floorQuad(r: Rect, x: number, y: number, z: number, size: number, rot: number, light: RGB, tint: RGB, alpha: number, glow: number): void {
    if (this.n >= this.cap) return;
    const i = this.n++ * 4 * SPR_STRIDE;
    const c = Math.cos(rot) * size * 0.5,
      s = Math.sin(rot) * size * 0.5;
    const e = 0.02;
    const u0 = r.x + e,
      u1 = r.x + r.w - e,
      v0 = r.y + e,
      v1 = r.y + r.h - e;
    this.v(i, x - c + s, y, z - s - c, u0, v0, light, tint, alpha, 0, glow);
    this.v(i + SPR_STRIDE, x + c + s, y, z + s - c, u1, v0, light, tint, alpha, 0, glow);
    this.v(i + SPR_STRIDE * 2, x + c - s, y, z + s + c, u1, v1, light, tint, alpha, 0, glow);
    this.v(i + SPR_STRIDE * 3, x - c - s, y, z - s + c, u0, v1, light, tint, alpha, 0, glow);
  }

  /** Bildschirm-Sprite in Pixelkoordinaten. */
  rect2d(r: Rect, x: number, y: number, w: number, h: number, tint: RGB = WHITE, glow = 0, alpha = 1, light: RGB = WHITE): void {
    if (this.n >= this.cap) return;
    const i = this.n++ * 4 * SPR_STRIDE;
    const e = 0.02;
    const u0 = r.x + e,
      u1 = r.x + r.w - e,
      v0 = r.y + e,
      v1 = r.y + r.h - e;
    x += this.ox;
    y += this.oy;
    this.v(i, x, y, 0, u0, v0, light, tint, alpha, 0, glow);
    this.v(i + SPR_STRIDE, x + w, y, 0, u1, v0, light, tint, alpha, 0, glow);
    this.v(i + SPR_STRIDE * 2, x + w, y + h, 0, u1, v1, light, tint, alpha, 0, glow);
    this.v(i + SPR_STRIDE * 3, x, y + h, 0, u0, v1, light, tint, alpha, 0, glow);
  }

  sprite2d(name: string, x: number, y: number, scale = 1, tint: RGB = WHITE, glow = 0, alpha = 1, light: RGB = WHITE): void {
    const r = this.rects[name];
    this.rect2d(r, Math.round(x), Math.round(y), r.w * scale, r.h * scale, tint, glow, alpha, light);
  }

  fill(x: number, y: number, w: number, h: number, tint: RGB, glow = 0): void {
    const r = this.rects.white;
    // nur die Mitte des weißen Flecks abtasten
    this.rect2d({ x: r.x + 1, y: r.y + 1, w: 2, h: 2 }, x, y, w, h, tint, glow);
  }

  textWidth(str: string, scale = 1): number {
    return str.length * (GLYPH_W + 1) * scale - scale;
  }

  /** align: 0 = links, 0.5 = zentriert, 1 = rechtsbündig */
  text(str: string, x: number, y: number, scale: number, tint: RGB, align = 0, glow = 0, shadow = true): void {
    x = Math.round(x - this.textWidth(str, scale) * align);
    y = Math.round(y);
    const adv = (GLYPH_W + 1) * scale;
    if (shadow) {
      let sx = x + scale;
      for (const ch of str) {
        const r = this.rects['f_' + ch];
        if (r) this.rect2d(r, sx, y + scale, r.w * scale, r.h * scale, SHADOW, 0);
        sx += adv;
      }
    }
    for (const ch of str) {
      const r = this.rects['f_' + ch];
      if (r) this.rect2d(r, x, y, r.w * scale, r.h * scale, tint, glow);
      x += adv;
    }
  }
}
const SHADOW: RGB = [0.03, 0.01, 0.06];

const FX_STRIDE = 10;

/** Farbige Vierecke/Scheiben ohne Textur: Schatten, Leuchtspuren, Feuerbälle. */
export class FxBatch {
  data: Float32Array;
  n = 0;

  constructor(readonly cap: number) {
    this.data = new Float32Array(cap * 4 * FX_STRIDE);
  }

  clear(): void {
    this.n = 0;
  }

  private v(i: number, x: number, y: number, z: number, u: number, v: number, r: number, g: number, b: number, a: number, soft: number): void {
    const d = this.data;
    d[i] = x;
    d[i + 1] = y;
    d[i + 2] = z;
    d[i + 3] = u;
    d[i + 4] = v;
    d[i + 5] = r;
    d[i + 6] = g;
    d[i + 7] = b;
    d[i + 8] = a;
    d[i + 9] = soft;
  }

  /** Scheibe flach auf dem Boden. */
  floorDisc(x: number, y: number, z: number, rad: number, r: number, g: number, b: number, a: number, soft = 1): void {
    // (über der Leere fällt kein Schatten: dort liegt der „Boden“ weit unter allem, siehe ABYSS_DEPTH in game/arena.ts)
    if (this.n >= this.cap || y < -20) return;
    const i = this.n++ * 4 * FX_STRIDE;
    this.v(i, x - rad, y, z - rad, -1, -1, r, g, b, a, soft);
    this.v(i + FX_STRIDE, x + rad, y, z - rad, 1, -1, r, g, b, a, soft);
    this.v(i + FX_STRIDE * 2, x + rad, y, z + rad, 1, 1, r, g, b, a, soft);
    this.v(i + FX_STRIDE * 3, x - rad, y, z + rad, -1, 1, r, g, b, a, soft);
  }

  /** Stehendes Viereck von (ax,az) nach (bx,bz), oben um `kipp` versetzt: der Glanz auf einer Scheibe */
  scheibe(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, kippX: number, kippZ: number, r: number, g: number, b: number, a: number): void {
    if (this.n >= this.cap) return;
    const i = this.n++ * 4 * FX_STRIDE;
    this.v(i, ax, y0, az, 0, 0, r, g, b, a, 0);
    this.v(i + FX_STRIDE, bx, y0, bz, 0, 0, r, g, b, a, 0);
    this.v(i + FX_STRIDE * 2, bx + kippX, y1, bz + kippZ, 0, 0, r, g, b, a, 0);
    this.v(i + FX_STRIDE * 3, ax + kippX, y1, az + kippZ, 0, 0, r, g, b, a, 0);
  }

  /** Ring flach auf dem Boden (Schockwelle). */
  ring(x: number, y: number, z: number, rad: number, r: number, g: number, b: number, a: number): void {
    this.floorDisc(x, y, z, rad, r, g, b, a, 2);
  }

  /** Zur Kamera gedrehte Scheibe (Feuerball, Lichthof). */
  disc(rx: number, rz: number, x: number, y: number, z: number, rad: number, r: number, g: number, b: number, a: number, soft = 1): void {
    if (this.n >= this.cap) return;
    const i = this.n++ * 4 * FX_STRIDE;
    const hx = rx * rad,
      hz = rz * rad;
    this.v(i, x - hx, y + rad, z - hz, -1, -1, r, g, b, a, soft);
    this.v(i + FX_STRIDE, x + hx, y + rad, z + hz, 1, -1, r, g, b, a, soft);
    this.v(i + FX_STRIDE * 2, x + hx, y - rad, z + hz, 1, 1, r, g, b, a, soft);
    this.v(i + FX_STRIDE * 3, x - hx, y - rad, z - hz, -1, 1, r, g, b, a, soft);
  }

  /** Band zwischen zwei Punkten, zur Kamera (cx,cy,cz) ausgerichtet – Leuchtspur. */
  beam(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    width: number,
    r: number,
    g: number,
    b: number,
    a: number,
    /** Breite am Ende (sonst überall gleich) */
    widthB = width,
  ): void {
    if (this.n >= this.cap) return;
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az;
    const mx = (ax + bx) * 0.5 - cx,
      my = (ay + by) * 0.5 - cy,
      mz = (az + bz) * 0.5 - cz;
    // Seitenvektor = Strahlrichtung x Blickrichtung
    let sx = dy * mz - dz * my,
      sy = dz * mx - dx * mz,
      sz = dx * my - dy * mx;
    const sl = Math.hypot(sx, sy, sz) || 1;
    const k = widthB / sl;
    const tx = sx * k,
      ty = sy * k,
      tz = sz * k;
    sx = (sx / sl) * width;
    sy = (sy / sl) * width;
    sz = (sz / sl) * width;
    const i = this.n++ * 4 * FX_STRIDE;
    this.v(i, ax - sx, ay - sy, az - sz, 0, 0, r, g, b, a, 0);
    this.v(i + FX_STRIDE, ax + sx, ay + sy, az + sz, 0, 0, r, g, b, a, 0);
    this.v(i + FX_STRIDE * 2, bx + tx, by + ty, bz + tz, 0, 0, r, g, b, a, 0);
    this.v(i + FX_STRIDE * 3, bx - tx, by - ty, bz - tz, 0, 0, r, g, b, a, 0);
  }
}

// ---------------------------------------------------------------- GL-Helfer

/** Der Browser gibt kein WebGL2 her – im Unterschied zu allem, was danach noch schiefgehen kann. */
export class NoWebGL2 extends Error {}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    throw new Error('Shader error: ' + log + '\n' + src.split('\n').slice(0, 12).join('\n'));
  }
  return sh;
}

class Program {
  prog: WebGLProgram;
  private locs = new Map<string, WebGLUniformLocation | null>();

  constructor(
    private gl: WebGL2RenderingContext,
    vs: string,
    fs: string,
  ) {
    const p = gl.createProgram()!;
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link error: ' + gl.getProgramInfoLog(p));
    this.prog = p;
  }

  use(): this {
    this.gl.useProgram(this.prog);
    return this;
  }

  u(name: string): WebGLUniformLocation | null {
    let l = this.locs.get(name);
    if (l === undefined) {
      l = this.gl.getUniformLocation(this.prog, name);
      this.locs.set(name, l);
    }
    return l;
  }
}

interface Target {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
}

export interface Camera {
  x: number;
  y: number;
  z: number;
  yaw: number;
  roll: number;
  /** so weit hebt sich der Blick (Spielpixel: um so viel rutscht die Welt im Bild nach unten) – das Lot bleibt senkrecht */
  pitch?: number;
}

/** Farben des Himmelspanoramas */
export interface Sky {
  /** Zenit */
  top: RGB;
  horizon: RGB;
  /** Polarlicht bzw. Feuerschein: unten ... */
  auroraA: RGB;
  /** ... und oben (im Rausch wandert alles dorthin) */
  auroraB: RGB;
  moon: RGB;
  /** Krater und Schattenseite des Mondes */
  moonDark: RGB;
  halo: RGB;
  /** Silhouette der Türme am Horizont */
  ridge: RGB;
  /** So weit steht der Blutmond am Himmel (0..1): im gemalten Himmel reißt der Mond auf */
  blood?: number;
  /** Es blitzt: wie hell der gemalte Himmel davon ist (0..1), und der wievielte Blitz es ist – daraus folgt, wo er steht (Rabenstein) */
  blitz?: readonly [number, number];
  /**
   * > 0: Höllenhimmel – Vulkane am Horizont, eine schwarze Sonne mit brennendem Kranz, Funken, die
   * aufsteigen, und hinter den Mauern ein Meer aus Feuer.
   */
  hell?: number;
}

export interface Theme {
  fog: RGB;
  fogDensity: number;
  ambient: RGB;
  moonDir: RGB;
  moonCol: RGB;
  /** Farbe des Glutscheins (Arenen ohne Glut: schwarz) */
  glow: RGB;
  /** Farbe des zweiten Scheins: das Wasser einer Arena, die auch Glut hat (siehe Arena.glow2) */
  glow2?: RGB;
  /** So schnell fließt das Wasser nach Süden (Standard 1; unter null: nach Norden) */
  stream?: number;
  sky: Sky;
  /** Aschewolken über der Hölle: so dicht ist die Decke (0..1); hinter den Mauern liegt dann das Feuermeer */
  clouds?: number;
  /**
   * Nebelschwaden (siehe Renderer.setMist): `a` und `b` sind ihre beiden Farben – welche wo gilt,
   * steht in der Nebelkarte –, `k` ihre Dichte (0 = kein Nebel).
   */
  mist?: { a: RGB; b: RGB; k: number };
}

/** Helm-Visier: wie der Helm gerade sitzt und was sein Glas mitmacht (siehe `Helm.params` und VISOR_FS) */
export interface VisorParams {
  /** 0..1: wie sehr das Glas die Welt wölbt (wächst beim Aufsetzen) */
  strength: number;
  /** so viele Pixel ist der Helm noch angehoben (0 = er sitzt) */
  lift: number;
  /** Versatz des Helms gegen die Welt in Pixeln – und der der Anzeigen */
  swayX: number;
  swayY: number;
  hudX: number;
  hudY: number;
  /** Neigung des Helms gegen die Welt (Bogenmaß, im Uhrzeigersinn) */
  tilt: number;
  /** so weit verwischt die Welt in der Bewegung, in Pixeln: beim Drehen und Seitwärtslaufen, beim Steigen und Fallen */
  blurX: number;
  blurY: number;
  /** ... und beim Vorwärtslaufen: Anteil des Abstands zur Bildmitte */
  zoom: number;
  /** 0..1: wie sehr die Anzeigen der Wölbung folgen */
  bend: number;
  /** 0..1: Sprünge im Glas */
  crack: number;
  /** 0..1: die Anzeigen sind an (fährt hoch) */
  power: number;
  /** 0..1: ein Treffer stört die Anzeigen */
  glitch: number;
  /** statt der Anzeigen steht ein Menü im Bild: es bleibt gerade und vor dem Rahmen */
  menu: boolean;
  /** Licht am Ort des Trägers: es fällt auf Rahmen und Glas */
  light: RGB;
  /** Gegenlicht (Mündungsfeuer, Blitze): lässt Kratzer aufscheinen */
  flash: number;
}

/** Die Öffnung des Tors am Altar: Mitte ihres Fußes, wohin sie zeigt, und wie weit das Wurmloch darin aufgerissen ist (0..1) */
export interface GateView {
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  open: number;
}

/** Ein Riss (weapons/riss.ts): so hoch und so breit ist er offen (0..1), so groß; `biss` leuchtet auf, wenn er etwas verschluckt, `sog`: So sehr biegt er das Bild (0..1) */
export interface RissView {
  x: number;
  y: number;
  z: number;
  hoch: number;
  breit: number;
  gross: number;
  seed: number;
  biss: number;
  dreh: number;
  sog: number;
}

/** So weit (Schritt) biegt sich das Bild um ihn herum */
const SOG_WEIT = 3;

export interface PostParams {
  hurt: number;
  /** woher der Treffer kam: im Bild nach rechts, nach oben – und wie einseitig der rote Rand davon ist (fehlt: rundum gleich) */
  hurtSide?: readonly [number, number, number];
  /** kritisches Leben: wie knapp (0 = gar nicht), und der Herzschlag dazu (0..1) */
  low?: number;
  pulse?: number;
  rage: number;
  dead: number;
  flash: number;
  /** Shader, die sich abschalten lassen: Wölbung der Bildröhre, Bildzeilen samt Lochmaske, Leuchten (Bloom), Farbsäume, Körnung, Vignette */
  curve: boolean;
  lines: boolean;
  bloom: boolean;
  fringe: boolean;
  grain: boolean;
  vignette: boolean;
  /**
   * Bewegungsunschärfe ohne Helm (mit Helm verwischt der Visier-Shader die Welt selbst): so weit verwischt
   * sie in Pixeln (x, y) und zum Rand hin wachsend (zoom, Anteil des Abstands zur Mitte)
   */
  blur?: { x: number; y: number; zoom: number } | null;
  /** polierter Boden: auf dieser Höhe spiegelt sich die Welt – so stark (0 = gar nicht), auf Wunsch samt dem Himmel */
  mirror?: { y: number; k: number; sky: boolean } | null;
  /** ... und nass ist er in diesem Rechteck, so sehr (0..1): Dort spiegelt jede Kachel (nur zusammen mit `mirror`) */
  nass?: { x0: number; z0: number; x1: number; z1: number; k: number } | null;
  /** festes Licht der Karte: so hell (0 = aus) */
  bake?: number;
  /** Helm-Visier: gesetzt, solange der Helm im Bild ist (und `setVisor` das Bildformat kennt) */
  visor?: VisorParams | null;
}

const INTERNAL_H = 240;
/** größter Wert im festen Licht (wie BAKE_MAX in game/bake.ts) */
const BAKE_MAX = 3;
/** So viele Zeilen hat im Atlas der Streifen für die Hände – und bei so wenig freien wird er geleert (was ein Bild an Neuem bringt, passt noch hinein) */
const STRIP = 1280,
  STRIP_SPARE = 520;
/** Grundeinstellung des senkrechten Blickwinkels */
export const FOV_DEFAULT = 60;

export class Renderer {
  gl: WebGL2RenderingContext;
  W = 426;
  H = INTERNAL_H;
  /** senkrechter Blickwinkel (Bogenmaß) – eine Einstellung */
  fovY = (FOV_DEFAULT * Math.PI) / 180;
  /**
   * Auflösung der Welt als Vielfaches der Spielpixel (W x H bleibt das Raster für HUD, Waffen und Visier):
   * gewünscht – und tatsächlich, höchstens so fein, wie der Bildschirm Pixel hat
   */
  private scale = 1;
  private ks = 1;
  /**
   * Tiefen-Vordurchgang: erst nur die Tiefe des Levels, dann die Farbe – so rechnet der teure Level-Shader
   * jeden Bildpunkt einmal statt für jede übereinanderliegende Fläche, und der Himmel nur, wo er zu sehen ist
   */
  depthPrepass = true;
  /**
   * Die Karte schwebt (Arena.hasAbyss): zwischen den Inseln sieht man in die Tiefe und unter den Boden. Dann genügt es nicht, dass das Spiegelbild
   * tiefer liegt als der Boden – der Schablonenpuffer hält fest, wo blanker Boden ist, und nur dort wird gespiegelt.
   */
  floating = false;
  /** Licht-Culling: der Level-Shader bekommt nur die Lichter, deren Kugel das Sichtfeld berührt */
  cullLights = true;
  /** Zahlen des letzten Bildes – für die Bildzeit-Anzeige */
  readonly stats = { lights: 0, lightsAll: 0, tris: 0 };

  lights = new LightSet();
  decals = new SpriteBatch(256);
  world = new SpriteBatch(8192);
  /** Waffen und Hände: wie das HUD in Bildschirmpixeln, aber Teil der Welt – sie liegen hinter dem Glas des Visiers */
  hands = new SpriteBatch(64);
  hud = new SpriteBatch(4096);
  shadows = new FxBatch(384);
  add = new FxBatch(4096);
  /** Steht ein Tor offen? Wer es zeichnet, setzt es jedes Bild neu */
  gate: GateView | null = null;
  /** ... und die offenen Risse, ebenso */
  readonly risse: RissView[] = [];
  rects: Record<string, Rect> = {};
  /** Was an der Arena klebt (Blut und Schlimmeres) */
  readonly stains: Stains;
  private readonly glut: Glut;
  /** Im gläsernen Aufzug: so viel höher als man selbst steht der Himmel, der hinter den Scheiben hängt (turm/fahrt.ts; sonst 1) */
  sinkt = 1;
  private readonly himmel: Himmel;
  /** Gegnerkontrast (Einstellung): Monster bekommen Saum und Mindestlicht – 0 aus, 1 normal, 2 stark, siehe game/draw/kontrast.ts */
  contrast = 1;

  private pSky: Program;
  /** die gemalten Himmel: übersetzt wird ein Shader erst, wenn eine Karte ihn braucht */
  private readonly pHimmel: Partial<Record<Himmelsname, Program>> = {};
  private readonly himmelsProg = new Map<string, Program>();
  private pLevel: Program;
  private pLevelZ: Program;
  private pLevelZG: Program;
  /** ... und die Löcher im blanken Boden, dazu ein Durchgang, der dort die Tiefe zurücksetzt (nur für schwebende Karten) */
  private pHoles: Program | null = null;
  private pFar: Program | null = null;
  private pSprite: Program;
  private pFx: Program;
  private pGate: Program;
  private pRiss: Program;
  private pSog: Program;
  private pExtract: Program;
  private pDown: Program;
  private pUp: Program;
  private pCrt: Program;
  private pVisor: Program;
  private pMotion: Program;
  private pMelt: Program;

  private scene!: Target;
  /** zweiter Puffer in Bildgröße: in ihn verwischt die Bewegungsunschärfe die Welt, dann kommen Waffen und HUD darauf */
  private scene2!: Target;
  /** welcher der beiden das letzte fertige Bild hält, und wie tot es aussah */
  private last: Target | null = null;
  private lastDead = 0;
  /** das Bild, das gerade über dem neuen zerläuft (melt): seit wann (time; -1: erst ab dem nächsten) und wie tot es aussah */
  private melting: { from: Target; at: number; dead: number } | null = null;
  private depth!: WebGLRenderbuffer;
  private bloom: Target[] = [];

  private atlasTex!: WebGLTexture;
  private atlasSize = 512;
  private atlasH = 512;
  /** der Platz für Bilder, die erst im Spiel dazukommen; ab welcher Zeile, welche schon da sind – und ob es zu viele wurden */
  private annex: Annex | null = null;
  private atlasFoot = 0;
  /** ... und hier endet die Kulisse der geladenen Karte */
  private sceneryFoot = 0;
  private guests: string[] = [];
  /** die Kulisse der geladenen Karte (setScenery) */
  private scenery: string[] = [];
  private crowded = false;
  /** ein eigener Streifen darunter für das, was der Spieler in Händen hält: große Bilder, viele nacheinander, jedes nur kurz */
  private strip: { annex: Annex; y: number; guests: string[] } | null = null;
  /** ... dorthin kommt es hierüber */
  readonly held = ((r: Renderer) => ({
    get rects() {
      return r.rects;
    },
    addSprite: (name: string, pix: Pix): boolean => r.addHeld(name, pix),
  }))(this);
  private tilesTex: WebGLTexture | null = null;
  /** alle Kacheln – und welche Lage der Textur jede von ihnen in der geladenen Karte hat (fehlt sie: -9) */
  private tileData: Uint8Array = new Uint8Array(0);
  private fineTile: (id: number, grob?: Uint8Array) => Pix | undefined = () => undefined;
  private tileLayer = new Map<number, number>();
  private occTex!: WebGLTexture;
  /** festes Licht der Karte – oder ein leerer Punkt (der Shader braucht immer eine Textur) */
  private bakeTex: WebGLTexture | null = null;
  private bakeSize: { top: number; layers: number } | null = null;
  private mapW = 1;
  private mapH = 1;
  /** Nebelkarte der Arena (vier Bytes je Zelle) – bzw. ein leerer Fleck, solange keine geladen ist */
  private mistTex: WebGLTexture;
  private mistW = 0;
  private mistH = 0;
  // Helm-Visier: die breiter gerenderte Welt, Schichten für Waffen und Anzeigen, Rahmen, Glas und was daran klebt
  private wide: Target | null = null;
  /** ... und einer ebenso groß, wenn sich darin um einen Riss das Bild biegt */
  private wide2: Target | null = null;
  private wideDepth: WebGLRenderbuffer | null = null;
  private handsT: Target | null = null;
  private hudT: Target | null = null;
  private frameTex: WebGLTexture | null = null;
  private lensTex: WebGLTexture | null = null;
  private glassTex: WebGLTexture | null = null;
  /** Bildbreite, für die das Visier gebaut ist (0 = noch keins) */
  private visorW = 0;
  /** Auflösung, für die der breite Puffer des Visiers angelegt ist */
  private visorKs = 0;
  private padX = 0;
  private padY = 0;

  private levelVao: WebGLVertexArrayObject | null = null;
  private levelBuf: WebGLBuffer | null = null;
  private levelVerts = 0;

  private sprVao: WebGLVertexArrayObject;
  private sprBuf: WebGLBuffer;
  private fxVao: WebGLVertexArrayObject;
  private fxBuf: WebGLBuffer;
  private emptyVao: WebGLVertexArrayObject;

  private mProj = new Float32Array(16);
  private mView = new Float32Array(16);
  private mVP = new Float32Array(16);
  private readonly loch = new Float32Array(S.SOG_MAX * 4);
  private readonly lochArt = new Float32Array(S.SOG_MAX * 2);
  private mHud = new Float32Array(16);
  private skyCols = new Float32Array(8 * 3);
  /** die sechs Ebenen des Sichtfelds (nx, ny, nz, d – Normale zeigt hinein) */
  private planes = new Float32Array(24);
  private cullPos = new Float32Array(MAX_LIGHTS * 4);
  private cullCol = new Float32Array(MAX_LIGHTS * 3);

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new NoWebGL2('WebGL2 is not available');
    this.gl = gl;

    this.pSky = new Program(gl, S.FULLSCREEN_VS, S.SKY_FS);
    this.pLevel = new Program(gl, S.LEVEL_VS, S.LEVEL_FS);
    this.pLevelZ = new Program(gl, S.LEVEL_VS, S.LEVEL_DEPTH_FS);
    this.pLevelZG = new Program(gl, S.LEVEL_VS, S.LEVEL_DEPTH_GLOSS_FS);
    this.pSprite = new Program(gl, S.SPRITE_VS, S.SPRITE_FS);
    this.pFx = new Program(gl, S.FX_VS, S.FX_FS);
    this.pGate = new Program(gl, S.GATE_VS, S.GATE_FS);
    this.pRiss = new Program(gl, S.RISS_VS, S.RISS_FS);
    this.pSog = new Program(gl, S.FULLSCREEN_VS, S.SOG_FS);
    this.pExtract = new Program(gl, S.FULLSCREEN_VS, S.EXTRACT_FS);
    this.pDown = new Program(gl, S.FULLSCREEN_VS, S.DOWN_FS);
    this.pUp = new Program(gl, S.FULLSCREEN_VS, S.UP_FS);
    this.pCrt = new Program(gl, S.FULLSCREEN_VS, S.CRT_FS);
    this.pVisor = new Program(gl, S.FULLSCREEN_VS, S.VISOR_FS);
    this.pMotion = new Program(gl, S.FULLSCREEN_VS, S.MOTION_FS);
    this.pMelt = new Program(gl, S.FULLSCREEN_VS, S.MELT_FS);

    this.stains = new Stains(gl);
    // (0 bis 6 sind im Level-Shader vergeben)
    this.glut = new Glut(gl, 7);
    this.himmel = new Himmel(gl);
    this.emptyVao = gl.createVertexArray()!;
    this.mistTex = gl.createTexture()!;
    this.setMist(null, 1, 1);
    this.setBake(null);

    // gemeinsamer Index-Puffer für alle Vierecke
    const maxQuads = 8192;
    const idx = new Uint16Array(maxQuads * 6);
    for (let q = 0; q < maxQuads; q++) {
      idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
    }

    const mkQuadVao = (stride: number, layout: number[]): [WebGLVertexArrayObject, WebGLBuffer] => {
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      const buf = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, maxQuads * 4 * stride * 4, gl.DYNAMIC_DRAW);
      let off = 0;
      layout.forEach((size, loc) => {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, off * 4);
        off += size;
      });
      const ib = gl.createBuffer()!;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return [vao, buf];
    };
    [this.sprVao, this.sprBuf] = mkQuadVao(SPR_STRIDE, [3, 2, 3, 3, 4]);
    [this.fxVao, this.fxBuf] = mkQuadVao(FX_STRIDE, [3, 2, 4, 1]);

    this.resize();
  }

  // ---- Ressourcen

  /**
   * Nimmt im laufenden Spiel ein Bild in den Atlas auf. Ist kein Platz mehr, geht dieses Bild leer aus (false), und vor
   * dem nächsten fliegen alle hinaus, die so dazukamen: was noch zu sehen ist, wird einfach neu gezeichnet.
   */
  addSprite(name: string, pix: Pix): boolean {
    this.annex ??= this.enlarge();
    const at = this.annex.place(pix.w, pix.h);
    if (!at) {
      this.crowded = true;
      return false;
    }
    this.paste(name, pix, at);
    this.guests.push(name);
    return true;
  }

  /** Malt ein Bild, das schon im Atlas ist, an seinem Platz neu (gleiche Größe). false: es ist nicht (mehr) da. */
  repaint(name: string, pix: Pix): boolean {
    const at = this.rects[name];
    if (!at || at.w !== pix.w || at.h !== pix.h) return false;
    this.paste(name, pix, at);
    return true;
  }

  private paste(name: string, pix: Pix, at: { x: number; y: number }): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, at.x, at.y, pix.w, pix.h, gl.RGBA, gl.UNSIGNED_BYTE, pix.d);
    this.rects[name] = { x: at.x, y: at.y, w: pix.w, h: pix.h };
  }

  /** Wie addSprite, aber in den Streifen für die Hände. Geleert wird er schon, wenn es dort eng wird (begin): so fehlt nie ein Bild. */
  private addHeld(name: string, pix: Pix): boolean {
    if (!this.strip) {
      this.annex ??= this.enlarge();
      const y = this.atlasH;
      // (gibt die Karte das nicht her, müssen sie sich den Platz mit den anderen teilen)
      if (!this.grow(y + STRIP)) return this.addSprite(name, pix);
      this.strip = { annex: new Annex(this.atlasSize, this.atlasH, y), y, guests: [] };
    }
    const at = this.strip.annex.place(pix.w, pix.h);
    if (!at) return false;
    this.paste(name, pix, at);
    this.strip.guests.push(name);
    return true;
  }

  /** Das erste Bild, das dazukommt: der Atlas wird doppelt so hoch (wenn die Karte das kann). */
  private enlarge(): Annex {
    this.grow(this.atlasSize * 2);
    return new Annex(this.atlasSize, this.atlasH, this.sceneryFoot);
  }

  /** Der Atlas wird so hoch und behält, was darin ist. false: das kann die Karte nicht. */
  private grow(h: number): boolean {
    const gl = this.gl;
    const w = this.atlasSize;
    if (h > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return false;
    const old = this.atlasTex;
    const bound = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, old, 0);
    gl.activeTexture(gl.TEXTURE0);
    this.atlasTex = this.atlasTexture(w, h, null);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, this.atlasH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bound);
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(old);
    this.atlasH = h;
    return true;
  }

  private atlasTexture(w: number, h: number, data: Uint8Array | null): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  /**
   * Lädt die Kulisse einer Karte: Bäume, Standbilder, Gebein. Sie ist so fein gezeichnet wie die Gegner; für alle Karten zusammen
   * reichte der Atlas nicht, also liegt hinter den festen Bildern immer nur die der geladenen. Jedes Bild gibt es zweimal, in voller
   * Größe für die Nähe und halb so groß für die Ferne (`name~`), wo es sonst flimmern würde. Was im Spiel gezeichnet wurde, fliegt hinaus.
   */
  setScenery(pics: Record<string, Pix>): void {
    this.annex ??= this.enlarge();
    for (const name of [...this.scenery, ...this.guests]) delete this.rects[name];
    this.guests.length = 0;
    this.scenery = Object.keys(pics).sort((a, b) => pics[b].h - pics[a].h);
    const bottom = this.strip?.y ?? this.atlasH;
    let foot = this.atlasFoot;
    const shelves: { x: number; y: number; h: number }[] = [];
    for (const name of this.scenery) {
      const p = pics[name];
      let s = shelves.find((q) => q.h >= p.h && q.x + p.w + 1 <= this.atlasSize);
      if (!s) {
        if (foot + p.h + 1 > bottom) {
          console.error(`Kulisse: für ${name} ist im Atlas kein Platz mehr`);
          continue;
        }
        shelves.push((s = { x: 1, y: foot, h: p.h }));
        foot += p.h + 1;
      }
      this.paste(name, p, s);
      this.rects[name].ppu = name.endsWith('~') ? 32 : 64;
      s.x += p.w + 1;
    }
    this.sceneryFoot = foot;
    // eine große Kulisse (das Beinhaus: gut tausend Zeilen) soll den Gegnern nicht den Platz nehmen: dann wächst der Atlas noch einmal
    if (!this.strip && this.atlasH - foot < this.atlasSize * 0.9) this.grow(this.atlasH + this.atlasSize / 2);
    this.annex = new Annex(this.atlasSize, this.strip?.y ?? this.atlasH, foot);
  }

  /** Ein Bild der Kulisse, w Schritte breit und d entfernt: das volle, solange ein Bildpunkt davon noch auf dem Schirm Platz hat – sonst das halb so große. */
  prop(name: string, d: number, w?: number): Rect | undefined {
    const full = this.rects[name];
    if (!full?.ppu) return full;
    const fine = w ? full.w / w : full.ppu;
    return (this.ks * 208) / Math.max(0.1, d) < fine * 0.8 ? (this.rects[name + '~'] ?? full) : full;
  }

  setAtlas(atlas: Atlas): void {
    this.atlasTex = this.atlasTexture(atlas.size, atlas.size, atlas.data);
    this.atlasSize = this.atlasH = atlas.size;
    this.atlasFoot = this.sceneryFoot = atlas.foot;
    this.rects = atlas.rects;
    for (const b of [this.decals, this.world, this.hands, this.hud]) b.rects = atlas.rects;
  }

  /** Alle Kacheln des Spiels, dazu, wer die doppelt so feinen zeichnet (art/tiles/fein). In die Textur kommen erst mit jeder Karte die, die sie benutzt (setLevel). */
  setTiles(data: Uint8Array, fine: (id: number, grob?: Uint8Array) => Pix | undefined): void {
    this.tileData = data;
    this.fineTile = fine;
  }

  /**
   * Lädt die Kacheln, die in dieser Geometrie vorkommen, dicht an dicht in die Textur – und gibt die Geometrie mit
   * den neuen Nummern zurück. WebGL2 sichert nur 256 Lagen zu; das Spiel zusammen braucht
   * längst mehr, und auf manchem Gerät wird es schon für eine große Karte eng (lagen.ts). Kommt eine feine Kachel vor, sind alle Lagen doppelt so groß: bei den groben wird jeder Bildpunkt
   * zu vieren, sie sehen also aus wie zuvor. Die zweite Stufe hat die alte Größe und gilt in der Ferne, sonst flimmerten
   * die feinen dort.
   */
  private packTiles(mesh: Float32Array, ganz: boolean): Float32Array {
    const gl = this.gl;
    const out = mesh.slice();
    const size = TILE * TILE * 4;
    const max = gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS) as number;
    const lay = (this.tileLayer = lagen(
      out.filter((_, i) => i % 11 === 5),
      max,
      (id) => mittel(this.tileData, id, size),
    ));
    for (let i = 5; i < out.length; i += 11) out[i] = lay.get(out[i])!;
    const n = Math.max(1, Math.min(max, lay.size));
    const data = new Uint8Array(n * size);
    const fine = new Map<number, Pix>();
    let voll = 0;
    for (const [id, k] of lay) {
      if (k < voll) continue; // geliehen
      voll++;
      const p = this.fineTile(id, ganz ? this.tileData : undefined);
      if (p) fine.set(k, p);
      data.set((p && fernTile(id, p)) ?? this.tileData.subarray(id * size, (id + 1) * size), k * size);
    }
    if (this.tilesTex) gl.deleteTexture(this.tilesTex);
    this.tilesTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tilesTex);
    const put = (level: number, w: number, px: Uint8Array): void => gl.texImage3D(gl.TEXTURE_2D_ARRAY, level, gl.RGBA8, w, w, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (fine.size) {
      const big = new Uint8Array(n * size * 4);
      const from = new Uint32Array(data.buffer),
        to = new Uint32Array(big.buffer);
      const W = TILE * 2;
      for (let k = 0; k < n; k++) {
        const p = fine.get(k);
        if (p) big.set(p.d, k * size * 4);
        else for (let i = 0; i < W * W; i++) to[k * W * W + i] = from[k * TILE * TILE + ((i / W) >> 1) * TILE + ((i % W) >> 1)];
      }
      put(0, W, big);
      put(1, TILE, data);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LEVEL, 1);
    } else put(0, TILE, data);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, fine.size ? gl.NEAREST_MIPMAP_NEAREST : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    return out;
  }

  /** Lage dieser Kachel in der Textur der geladenen Karte (-9: sie kommt dort nicht vor) */
  private layerOf(tile: number): number {
    return this.tileLayer.get(tile) ?? -9;
  }

  /**
   * Lädt die statische Geometrie einer Arena (11 Floats pro Vertex) und ihre Lichtkarte
   * (vier Bytes je Zelle: Verdeckung, Glutschein, zweiter Schein, ungenutzt). fein = jede Kachel in ihrer feinen Fassung (ArenaDef.fein).
   */
  setLevel(mesh: Float32Array, lightMap: Uint8Array, mapW: number, mapH: number, fein = false): void {
    const gl = this.gl;
    mesh = this.packTiles(mesh, fein);
    if (this.levelVao) gl.deleteVertexArray(this.levelVao);
    if (this.levelBuf) gl.deleteBuffer(this.levelBuf);
    this.levelVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.levelVao);
    this.levelBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.levelBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    const stride = 11 * 4;
    [3, 2, 1, 3, 1, 1].reduce((off, size, loc) => {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off * 4);
      return off + size;
    }, 0);
    gl.bindVertexArray(null);
    this.levelVerts = mesh.length / 11;
    this.stains.attach(this.levelVao, this.levelVerts);

    if (this.occTex) gl.deleteTexture(this.occTex);
    this.occTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.occTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, mapW, mapH, 0, gl.RGBA, gl.UNSIGNED_BYTE, lightMap);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.mapW = mapW;
    this.mapH = mapH;
    // der Nebel der vorigen Arena gilt hier nicht mehr
    this.setMist(null, 1, 1);
  }

  /** Lädt, was die Glut der Karte braucht (Arena.glutMap) – null: es gibt keine. */
  setGlut(map: Uint8Array | null, w: number, h: number): void {
    this.glut.load(map, w, h);
  }

  /** Lädt den gemalten Himmel der Karte (art/himmel) – null: ihrer wird gerechnet (SKY_FS). */
  setHimmel(b: Himmelsbild | null): void {
    if (b && !this.pHimmel[b.name]) {
      const fs = himmelFS(b.name);
      if (!this.himmelsProg.has(fs)) this.himmelsProg.set(fs, new Program(this.gl, S.FULLSCREEN_VS, fs));
      this.pHimmel[b.name] = this.himmelsProg.get(fs);
    }
    this.himmel.load(b);
  }

  /** Lädt das feste Licht der Karte (siehe game/bake.ts) – null: sie hat keines. */
  setBake(b: { w: number; layers: number; d: number; top: number; data: Uint8Array } | null): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE3);
    if (this.bakeTex) gl.deleteTexture(this.bakeTex);
    this.bakeTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_3D, this.bakeTex);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, b ? b.w : 1, b ? b.layers * 6 : 1, b ? b.d : 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, b ? b.data : new Uint8Array(4));
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, f, gl.LINEAR);
    for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, s, gl.CLAMP_TO_EDGE);
    this.bakeSize = b ? { top: b.top, layers: b.layers } : null;
    gl.activeTexture(gl.TEXTURE0);
  }

  /**
   * Lädt die Nebelkarte: je Zelle vier Bytes – Dichte, Mischung der beiden Nebelfarben, Höhe der
   * Schwaden, ihr Eigenlicht. Das Spiel ruft das auf, sooft sich der Nebel bewegt hat. null = kein Nebel.
   */
  setMist(data: Uint8Array | null, w: number, h: number): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.mistTex);
    if (!data) {
      w = h = 1;
      data = new Uint8Array(4);
    }
    if (w === this.mistW && h === this.mistH) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
    else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.mistW = w;
      this.mistH = h;
    }
    gl.activeTexture(gl.TEXTURE0);
  }

  /**
   * Lädt das Helm-Visier für die laufende Bildgröße: Rahmen und Glas (siehe `buildVisor`) – und legt
   * die Puffer an, die es braucht. Die Welt wird dafür rundum breiter gerendert, als das Bild ist:
   * das gewölbte Glas schaut am Rand weiter hinaus, in der Mitte bleibt jedes Pixel, wo es war.
   */
  setVisor(art: VisorArt): void {
    const gl = this.gl;
    const drop = (t: Target | null): void => {
      if (!t) return;
      gl.deleteFramebuffer(t.fbo);
      gl.deleteTexture(t.tex);
    };
    drop(this.handsT);
    drop(this.hudT);
    for (const t of [this.frameTex, this.lensTex, this.glassTex]) if (t) gl.deleteTexture(t);
    const W = art.w,
      H = art.h;
    // Wölbung plus Farbsaum plus die Brechung am Rahmen – und etwas Luft
    this.padX = Math.ceil((W / 2) * (VISOR_K + 0.03)) + 6;
    this.padY = Math.ceil((H / 2) * (VISOR_K + 0.03)) + 6;
    this.mkWide(W, H);
    this.handsT = this.mkTarget(W, H, false);
    this.hudT = this.mkTarget(W, H, false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const image = (data: Uint8Array | null): WebGLTexture => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    this.frameTex = image(art.frame);
    this.lensTex = image(art.lens);
    this.glassTex = image(new Uint8Array(W * H * 4));
    this.visorW = W;
  }

  /** Der breite Puffer, in den die Welt fürs Visier gerendert wird – in der eingestellten Auflösung. */
  private mkWide(W: number, H: number): void {
    const gl = this.gl;
    if (this.wide) {
      gl.deleteFramebuffer(this.wide.fbo);
      gl.deleteTexture(this.wide.tex);
    }
    if (this.wideDepth) gl.deleteRenderbuffer(this.wideDepth);
    if (this.wide2) {
      gl.deleteFramebuffer(this.wide2.fbo);
      gl.deleteTexture(this.wide2.tex);
      this.wide2 = null;
    }
    const k = this.ks;
    this.wide = this.mkTarget((W + 2 * this.padX) * k, (H + 2 * this.padY) * k, false);
    this.wideDepth = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.wideDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, this.wide.w, this.wide.h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, this.wideDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.visorKs = k;
  }

  /**
   * Auflösung der Welt als Vielfaches von 240 Zeilen (die Einstellung Detail: 1 = LOW, 2 = HIGH). Wirkt höchstens
   * so weit, wie der Bildschirm Pixel hat; HUD, Waffen, Schrift und Visier bleiben im Raster der Spielpixel.
   */
  setScale(k: number): void {
    k = Math.max(1, Math.round(k));
    if (k === this.scale) return;
    this.scale = k;
    this.resize();
  }

  /** tatsächlich verwendete Auflösung (Vielfaches von 240 Zeilen) */
  get resScale(): number {
    return this.ks;
  }

  /** feinste Auflösung, die dieser Bildschirm (in seiner jetzigen Größe) darstellen kann */
  get resMax(): number {
    return Math.max(1, Math.floor(this.canvas.height / INTERNAL_H));
  }

  /** Lädt hoch, was auf dem Glas des Visiers klebt (vier Bytes je Pixel: Farbe und Dicke), sooft es sich ändert. */
  setGlass(data: Uint8Array): void {
    if (!this.glassTex || data.length !== this.visorW * this.H * 4) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.glassTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.visorW, this.H, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }

  /** Taschenlampe und Nebel für ein Programm setzen (Level und Sprites teilen sich den Baustein). */
  private mistUniforms(p: Program, theme: Theme, time: number): void {
    const gl = this.gl;
    const L = this.lights;
    gl.uniform1i(p.u('uNumSpots'), L.spots);
    if (L.spots > 0) {
      gl.uniform4fv(p.u('uSpotPos[0]'), L.spotPos);
      gl.uniform4fv(p.u('uSpotDir[0]'), L.spotDir);
      gl.uniform4fv(p.u('uSpotCol[0]'), L.spotCol);
    }
    gl.uniform1i(p.u('uMist'), 2);
    const m = theme.mist;
    const on = m !== undefined && m.k > 0 && this.mistW > 1;
    gl.uniform2f(p.u('uMistMap'), this.mistW, this.mistH);
    gl.uniform4f(p.u('uMistA'), m ? m.a[0] : 0, m ? m.a[1] : 0, m ? m.a[2] : 0, on ? m.k : 0);
    gl.uniform4f(p.u('uMistB'), m ? m.b[0] : 0, m ? m.b[1] : 0, m ? m.b[2] : 0, time % 4096);
  }

  private mkTarget(w: number, h: number, linear: boolean): Target {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = linear ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fbo, tex, w, h };
  }

  /** Passt Canvas und interne Puffer an die Fenstergröße an. */
  resize(): void {
    const gl = this.gl;
    const ww = Math.max(1, window.innerWidth),
      wh = Math.max(1, window.innerHeight);
    // Seitenverhältnis begrenzen; außerhalb davon gibt es schwarze Balken
    const aspect = clamp(ww / wh, 4 / 3, 2.4);
    let cw = ww,
      ch = Math.round(ww / aspect);
    if (ch > wh) {
      ch = wh;
      cw = Math.round(wh * aspect);
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(2, Math.round(cw * dpr)),
      ph = Math.max(2, Math.round(ch * dpr));
    const W = Math.round((INTERNAL_H * aspect) / 2) * 2;
    // feiner als der Bildschirm lohnt nicht
    const ks = clamp(this.scale, 1, Math.max(1, Math.floor(ph / INTERNAL_H)));
    this.canvas.style.width = cw + 'px';
    this.canvas.style.height = ch + 'px';
    if (this.canvas.width === pw && this.canvas.height === ph && this.W === W && this.ks === ks && this.scene) return;
    this.canvas.width = pw;
    this.canvas.height = ph;
    this.W = W;
    this.H = INTERNAL_H;
    this.ks = ks;
    // das Visier ist für eine Bildbreite gebaut – gleich breit, aber andere Auflösung: nur den Puffer der Welt neu
    if (this.wide && this.visorW === W && this.visorKs !== ks) this.mkWide(W, INTERNAL_H);

    this.last = null;
    this.solid();
    if (this.scene) {
      gl.deleteFramebuffer(this.scene.fbo);
      gl.deleteTexture(this.scene.tex);
      gl.deleteRenderbuffer(this.depth);
      gl.deleteFramebuffer(this.scene2.fbo);
      gl.deleteTexture(this.scene2.tex);
      for (const b of this.bloom) {
        gl.deleteFramebuffer(b.fbo);
        gl.deleteTexture(b.tex);
      }
    }
    const SW = this.W * ks,
      SH = this.H * ks;
    this.scene = this.mkTarget(SW, SH, true);
    this.depth = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, SW, SH);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    this.scene2 = this.mkTarget(SW, SH, true);
    this.bloom = [];
    let bw = SW,
      bh = SH;
    // je feiner die Auflösung, desto mehr Stufen – so strahlt das Leuchten gleich weit
    const levels = 4 + Math.round(Math.log2(ks));
    for (let i = 0; i < levels; i++) {
      bw = Math.max(2, Math.ceil(bw / 2));
      bh = Math.max(2, Math.ceil(bh / 2));
      this.bloom.push(this.mkTarget(bw, bh, true));
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // ---- Zeichnen

  private drawSprites(batch: SpriteBatch): void {
    if (batch.n === 0) return;
    const gl = this.gl;
    gl.bindVertexArray(this.sprVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sprBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.data, 0, batch.n * 4 * SPR_STRIDE);
    gl.drawElements(gl.TRIANGLES, batch.n * 6, gl.UNSIGNED_SHORT, 0);
  }

  private drawFx(batch: FxBatch): void {
    if (batch.n === 0) return;
    const gl = this.gl;
    gl.bindVertexArray(this.fxVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.data, 0, batch.n * 4 * FX_STRIDE);
    gl.drawElements(gl.TRIANGLES, batch.n * 6, gl.UNSIGNED_SHORT, 0);
  }

  /** Der Blick durch das Tor (flip: sein Spiegelbild im Boden, auf der Höhe von mir) */
  /** Nur dort zeichnen, wo im blanken Boden ein Loch ist (siehe `floating`) */
  private onlyHoles(on: boolean): void {
    const { gl } = this;
    if (!on) return void gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.EQUAL, 1, 1);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
  }

  /**
   * Rückt das Spiegelbild einer schwebenden Karte um einen Hauch nach hinten, in der Tiefe wie in der Farbe. So fällt es nirgends mit dem Fels
   * unter den Mauern zusammen, die am Abgrund stehen, und beim Einfärben genügt der Vergleich der Tiefe: mit der Schablone würde
   * mancher Treiber erst alles beleuchten und dann verwerfen.
   */
  private apart(on: boolean): void {
    const { gl } = this;
    if (!on) return void gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(0, 32);
  }

  /** Wo der Boden nass ist (GLOSS in shaders.ts) */
  private pfuetzen(p: Program, n: PostParams['nass']): void {
    const { gl } = this;
    gl.uniform4f(p.u('uNass'), n?.x0 ?? 0, n?.z0 ?? 0, n?.x1 ?? 0, n?.z1 ?? 0);
    gl.uniform1f(p.u('uNassK'), n?.k ?? 0);
  }

  /**
   * Vordurchgang einer schwebenden Karte mit Spiegel (Farbe ist aus): erst die ganze Welt, dann schreibt der blanke Boden seine Löcher in die
   * Schablone; in ihnen wird die Tiefe zurückgesetzt – sonst stünde dort der Fels unter der Insel – und dann nur in ihnen das Spiegelbild gelegt.
   */
  private punch(cam: Camera, mir: { y: number; k: number }, nass: PostParams['nass']): void {
    const { gl } = this;
    this.pHoles ??= new Program(gl, S.LEVEL_VS, S.LEVEL_HOLES_FS);
    this.pFar ??= new Program(gl, S.FULLSCREEN_VS, S.LEVEL_DEPTH_FS);
    const all = this.pLevelZ.use();
    gl.uniformMatrix4fv(all.u('uViewProj'), false, this.mVP);
    gl.drawArrays(gl.TRIANGLES, 0, this.levelVerts);
    const bind = (p: Program, flip: number): void => {
      gl.uniformMatrix4fv(p.u('uViewProj'), false, this.mVP);
      gl.uniform3f(p.u('uCamPos'), cam.x, cam.y, cam.z);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.occTex);
      gl.uniform1i(p.u('uOcc'), 1);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tilesTex);
      gl.uniform1i(p.u('uTiles'), 0);
      gl.uniform2f(p.u('uGloss'), mir.y, mir.k);
      this.pfuetzen(p, nass);
      gl.uniform2f(p.u('uFlip'), flip ? mir.y : 0, flip);
    };
    bind(this.pHoles.use(), 0);
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.ALWAYS, 1, 1);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, this.levelVerts);
    gl.depthMask(true);
    this.onlyHoles(true);
    this.pFar.use();
    gl.depthFunc(gl.ALWAYS);
    gl.depthRange(1, 1);
    this.fullscreen();
    gl.depthRange(0, 1);
    gl.depthFunc(gl.LEQUAL);
    gl.bindVertexArray(this.levelVao);
    bind(this.pLevelZG.use(), 2);
    this.apart(true);
    gl.drawArrays(gl.TRIANGLES, 0, this.levelVerts);
    this.apart(false);
    gl.disable(gl.STENCIL_TEST);
  }

  private drawGate(cam: Camera, theme: Theme, time: number, mirror: number | null): void {
    const g = this.gate;
    if (!g) return;
    const gl = this.gl;
    const p = this.pGate.use();
    gl.uniformMatrix4fv(p.u('uViewProj'), false, this.mVP);
    gl.uniform2f(p.u('uFlip'), mirror ?? 0, mirror === null ? 0 : 1);
    gl.uniform3f(p.u('uFoot'), g.x, g.y, g.z);
    gl.uniform2f(p.u('uSide'), g.nz, -g.nx);
    gl.uniform1f(p.u('uOpen'), g.open);
    gl.uniform1f(p.u('uTime'), time % 4096);
    gl.uniform3f(p.u('uCamPos'), cam.x, mirror === null ? cam.y : 2 * mirror - cam.y, cam.z);
    gl.uniform3fv(p.u('uFogColor'), theme.fog);
    gl.uniform1f(p.u('uFogDensity'), theme.fogDensity);
    this.mistUniforms(p, theme, time);
    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  /** Die Risse im Raum (flip wie beim Tor) */
  private drawRisse(cam: Camera, theme: Theme, time: number, mirror: number | null): void {
    if (!this.risse.length) return;
    const gl = this.gl;
    const p = this.pRiss.use();
    gl.uniformMatrix4fv(p.u('uViewProj'), false, this.mVP);
    gl.uniform2f(p.u('uFlip'), mirror ?? 0, mirror === null ? 0 : 1);
    gl.uniform2f(p.u('uSide'), -Math.sin(cam.yaw), Math.cos(cam.yaw));
    gl.uniform1f(p.u('uTime'), time % 1024);
    gl.uniform3f(p.u('uCamPos'), cam.x, mirror === null ? cam.y : 2 * mirror - cam.y, cam.z);
    gl.uniform3fv(p.u('uFogColor'), theme.fog);
    gl.uniform1f(p.u('uFogDensity'), theme.fogDensity);
    this.mistUniforms(p, theme, time);
    gl.bindVertexArray(this.emptyVao);
    for (const r of this.risse) {
      gl.uniform3f(p.u('uMitte'), r.x, r.y, r.z);
      gl.uniform4f(p.u('uForm'), r.hoch, r.breit, r.gross, r.biss);
      gl.uniform2f(p.u('uArt'), r.seed, r.dreh);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }

  /** Um sie herum biegt sich das Bild: Aus `von` wird `nach()`. Sieht man keinen, bleibt es, wie es ist */
  private biege(von: Target, nach: () => Target, time: number): Target {
    const m = this.mVP;
    let n = 0;
    for (const r of this.risse) {
      const w = m[3] * r.x + m[7] * r.y + m[11] * r.z + m[15];
      if (n >= S.SOG_MAX || w < 0.3 || r.sog < 0.01) continue;
      const x = ((m[0] * r.x + m[4] * r.y + m[8] * r.z + m[12]) / w + 1) * 0.5 * von.w,
        y = ((m[1] * r.x + m[5] * r.y + m[9] * r.z + m[13]) / w + 1) * 0.5 * von.h;
      const weit = Math.min((SOG_WEIT * r.gross * this.mProj[5] * 0.5 * von.h) / w, von.h * 1.1);
      if (x < -weit || y < -weit || x > von.w + weit || y > von.h + weit) continue;
      this.loch.set([x, y, weit, r.sog], n * 4);
      this.lochArt.set([r.dreh, r.biss], n * 2);
      n++;
    }
    if (!n) return von;
    const { gl } = this;
    const ziel = nach();
    const p = this.pSog.use();
    gl.bindFramebuffer(gl.FRAMEBUFFER, ziel.fbo);
    gl.viewport(0, 0, ziel.w, ziel.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, von.tex);
    gl.uniform1i(p.u('uTex'), 0);
    gl.uniform1i(p.u('uN'), n);
    gl.uniform4fv(p.u('uLoch[0]'), this.loch);
    gl.uniform2fv(p.u('uArt[0]'), this.lochArt);
    gl.uniform1f(p.u('uTime'), time % 1024);
    this.fullscreen();
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    return ziel;
  }

  /** Das Bild, das eben noch zu sehen war, zerläuft über allem, was ab jetzt kommt */
  melt(): void {
    const { gl, last } = this;
    if (!last) return;
    this.solid();
    const from = this.mkTarget(last.w, last.h, true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, last.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, from.fbo);
    gl.blitFramebuffer(0, 0, last.w, last.h, 0, 0, last.w, last.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // (mkTarget hat die Textur gebunden, an deren Stelle der Atlas steht)
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    this.melting = { from, at: -1, dead: this.lastDead };
  }

  /** ... und ist fort */
  private solid(): void {
    if (!this.melting) return;
    this.gl.deleteFramebuffer(this.melting.from.fbo);
    this.gl.deleteTexture(this.melting.from.tex);
    this.melting = null;
  }

  private fullscreen(): void {
    this.gl.bindVertexArray(this.emptyVao);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  /** Leert alle Sammelpuffer – am Anfang jedes Frames aufrufen. */
  begin(): void {
    if (this.crowded) {
      for (const name of this.guests) delete this.rects[name];
      this.guests.length = 0;
      this.annex = new Annex(this.atlasSize, this.strip?.y ?? this.atlasH, this.sceneryFoot);
      this.crowded = false;
    }
    const { strip } = this;
    if (strip && strip.annex.left < STRIP_SPARE) {
      for (const name of strip.guests) delete this.rects[name];
      strip.guests.length = 0;
      strip.annex = new Annex(this.atlasSize, this.atlasH, strip.y);
    }
    this.lights.clear();
    this.decals.clear();
    this.world.clear();
    this.hands.clear();
    this.hud.clear();
    this.shadows.clear();
    this.add.clear();
    this.gate = null;
    this.risse.length = 0;
  }

  /**
   * Sucht die Lichter heraus, deren Kugel das Sichtfeld (aus der Matrix vp) berührt, und legt sie der Reihe
   * nach in cullPos/cullCol. Ein Licht ganz außerhalb erhellt keinen sichtbaren Punkt – es fällt weg.
   */
  private cull(vp: Float32Array): number {
    const m = vp,
      pl = this.planes;
    // Ebenen nach Gribb/Hartmann aus den Zeilen der Matrix (spaltenweise abgelegt: Zeile i = m[i], m[4+i], m[8+i], m[12+i])
    for (let k = 0; k < 6; k++) {
      const row = k >> 1,
        sg = k & 1 ? -1 : 1;
      let a = m[3] + sg * m[row],
        b = m[7] + sg * m[4 + row],
        c = m[11] + sg * m[8 + row],
        d = m[15] + sg * m[12 + row];
      const len = Math.hypot(a, b, c) || 1;
      a /= len;
      b /= len;
      c /= len;
      d /= len;
      pl[k * 4] = a;
      pl[k * 4 + 1] = b;
      pl[k * 4 + 2] = c;
      pl[k * 4 + 3] = d;
    }
    const L = this.lights;
    let n = 0;
    for (let i = 0; i < L.n; i++) {
      const x = L.pos[i * 4],
        y = L.pos[i * 4 + 1],
        z = L.pos[i * 4 + 2],
        // etwas Spielraum: der Shader beleuchtet Texelmitten, die knapp neben der Fläche liegen
        r = L.pos[i * 4 + 3] + 0.1;
      let inside = true;
      for (let k = 0; k < 24; k += 4) {
        if (pl[k] * x + pl[k + 1] * y + pl[k + 2] * z + pl[k + 3] < -r) {
          inside = false;
          break;
        }
      }
      if (!inside) continue;
      this.cullPos.set(L.pos.subarray(i * 4, i * 4 + 4), n * 4);
      this.cullCol.set(L.col.subarray(i * 3, i * 3 + 3), n * 3);
      n++;
    }
    return n;
  }

  render(cam: Camera, theme: Theme, time: number, post: PostParams): void {
    const gl = this.gl;
    const { W, H, ks } = this;
    const SW = W * ks,
      SH = H * ks;
    // Helm-Visier: die Welt geht in einen Puffer, der rundum breiter ist als das Bild – mit entsprechend
    // weiterem Blickwinkel, damit in der Mitte alles so groß bleibt wie ohne Helm
    const vis = post.visor && this.wide && this.visorW === W && this.visorKs === ks ? post.visor : null;
    const view = vis ? this.wide! : this.scene;
    const VW = view.w,
      VH = view.h;
    const tanY = (Math.tan(this.fovY / 2) * VH) / SH;
    // in den weitläufigsten Arenen reicht der Blick von einem Ende zum anderen
    perspective(this.mProj, 2 * Math.atan(tanY), VW / VH, 0.05, Math.max(80, Math.hypot(this.mapW, this.mapH) + 4));
    // (gehoben wird der Blick wie in alten Spielen: das ganze Bild rutscht, statt zu kippen)
    if (cam.pitch) this.mProj[9] = (2 * cam.pitch * ks) / VH;
    viewYaw(this.mView, cam.x, cam.y, cam.z, cam.yaw, cam.roll);
    mul(this.mVP, this.mProj, this.mView);
    ortho2d(this.mHud, W, H);

    gl.bindFramebuffer(gl.FRAMEBUFFER, view.fbo);
    gl.viewport(0, 0, VW, VH);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.clearColor(theme.fog[0], theme.fog[1], theme.fog[2], 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | (this.floating ? gl.STENCIL_BUFFER_BIT : 0));
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.mistTex);
    gl.activeTexture(gl.TEXTURE0);

    // 1) Himmel – mit Vordurchgang erst nach dem Level, dann nur dort, wo kein Level davor steht
    const mir = post.mirror && post.mirror.k > 0.01 && this.levelVao ? post.mirror : null;
    const pre = (this.depthPrepass || this.floating) && this.levelVao !== null;
    /** Schablone: steht darin eine Eins, ist hier blanker Boden */
    const holes = this.floating && mir !== null;
    const flip = this.floating ? 2 : 1;
    const drawSky = (mirrored = !!mir?.sky): void => {
      const gemalt = this.himmel.name && this.pHimmel[this.himmel.name];
      const sky = (gemalt || this.pSky).use();
      // der gerechnete Himmel bleibt im Raster der Spielpixel, der gemalte ist feiner
      gl.uniform2f(sky.u('uRes'), VW / ks, VH / ks);
      gl.uniform1f(sky.u('uScale'), ks);
      gl.uniform1f(sky.u('uYaw'), cam.yaw);
      gl.uniform1f(sky.u('uLift'), Math.round(cam.pitch ?? 0));
      gl.uniform1f(sky.u('uTanX'), (tanY * VW) / VH);
      gl.uniform1f(sky.u('uTime'), time);
      gl.uniform1f(sky.u('uRage'), post.rage);
      const sc = theme.sky;
      [sc.top, sc.horizon, sc.auroraA, sc.auroraB, sc.moon, sc.moonDark, sc.halo, sc.ridge].forEach((c, i) => this.skyCols.set(c, i * 3));
      gl.uniform3fv(sky.u('uSky[0]'), this.skyCols);
      if (gemalt) {
        gl.uniform1f(sky.u('uBlut'), sc.blood ?? 0);
        gl.uniform2f(sky.u('uBlitz'), sc.blitz?.[0] ?? 0, sc.blitz?.[1] ?? 0);
        gl.uniform1f(sky.u('uSinkt'), this.sinkt);
        this.himmel.bind(sky);
      } else {
        // das Feuermeer liegt ein gutes Stück unter den Mauern
        gl.uniform2f(sky.u('uClouds'), theme.clouds ?? 0, theme.clouds ? cam.y + 7 : 0);
        gl.uniform2f(sky.u('uCamXZ'), cam.x, cam.z);
        gl.uniform1f(sky.u('uHell'), sc.hell ?? 0);
      }
      gl.uniform1f(sky.u('uMirror'), mirrored ? 1 : 0);
      this.fullscreen();
    };
    if (!pre) {
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      drawSky();
    }

    // 2) Level
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    const nl = this.cullLights ? this.cull(this.mVP) : this.lights.n;
    this.stats.lights = nl;
    this.stats.lightsAll = this.lights.n;
    this.stats.tris = this.levelVerts / 3;
    if (this.levelVao) {
      gl.bindVertexArray(this.levelVao);
      if (pre) {
        // ... a) nur Tiefe (gleicher Vertex-Shader, darum dieselben Tiefen)
        gl.colorMask(false, false, false, false);
        if (mir && holes) this.punch(cam, mir, post.nass);
        else if (mir) {
          // spiegelt der Boden, ist er durchbrochen; in den Löchern liegt die Tiefe des Spiegelbilds
          const lz = this.pLevelZG.use();
          gl.uniformMatrix4fv(lz.u('uViewProj'), false, this.mVP);
          gl.uniform3f(lz.u('uCamPos'), cam.x, cam.y, cam.z);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, this.occTex);
          gl.uniform1i(lz.u('uOcc'), 1);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tilesTex);
          gl.uniform1i(lz.u('uTiles'), 0);
          gl.uniform2f(lz.u('uGloss'), mir.y, mir.k);
          this.pfuetzen(lz, post.nass);
          gl.uniform2f(lz.u('uFlip'), 0, 0);
          gl.drawArrays(gl.TRIANGLES, 0, this.levelVerts);
          gl.uniform2f(lz.u('uFlip'), mir.y, 1);
          gl.drawArrays(gl.TRIANGLES, 0, this.levelVerts);
        } else {
          const lz = this.pLevelZ.use();
          gl.uniformMatrix4fv(lz.u('uViewProj'), false, this.mVP);
          gl.drawArrays(gl.TRIANGLES, 0, this.levelVerts);
        }
        gl.colorMask(true, true, true, true);
        // ... b) der Himmel kommt ganz nach hinten und füllt nur, was noch leer ist
        gl.depthMask(false);
        gl.depthRange(1, 1);
        if (holes) {
          // im blanken Boden steht er kopf, zwischen den Inseln geht er nach unten weiter
          gl.enable(gl.STENCIL_TEST);
          gl.stencilFunc(gl.EQUAL, 1, 1);
          drawSky();
          gl.stencilFunc(gl.EQUAL, 0, 1);
          drawSky(false);
          gl.disable(gl.STENCIL_TEST);
        } else drawSky();
        gl.depthRange(0, 1);
        gl.bindVertexArray(this.levelVao);
      }
      const lv = this.pLevel.use();
      gl.uniformMatrix4fv(lv.u('uViewProj'), false, this.mVP);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tilesTex);
      gl.uniform1i(lv.u('uTiles'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.occTex);
      gl.uniform1i(lv.u('uOcc'), 1);
      gl.uniform2f(lv.u('uMapSize'), this.mapW, this.mapH);
      const culled = this.cullLights;
      gl.uniform4fv(lv.u('uLightPos[0]'), culled ? this.cullPos : this.lights.pos, 0, Math.max(1, nl) * 4);
      gl.uniform3fv(lv.u('uLightCol[0]'), culled ? this.cullCol : this.lights.col, 0, Math.max(1, nl) * 3);
      gl.uniform1i(lv.u('uNumLights'), nl);
      gl.uniform3fv(lv.u('uAmbient'), theme.ambient);
      gl.uniform3fv(lv.u('uMoonDir'), theme.moonDir);
      gl.uniform3fv(lv.u('uMoonCol'), theme.moonCol);
      gl.uniform3fv(lv.u('uFogColor'), theme.fog);
      gl.uniform3f(lv.u('uCamPos'), cam.x, cam.y, cam.z);
      gl.uniform1f(lv.u('uFogDensity'), theme.fogDensity);
      gl.uniform1f(lv.u('uTime'), time);
      gl.uniform3fv(lv.u('uGlowCol'), theme.glow);
      gl.uniform3fv(lv.u('uGlowCol2'), theme.glow2 ?? BLACK);
      gl.uniform3f(lv.u('uFlow'), this.layerOf(T.LAVA), this.layerOf(T.LAVAFALL), this.layerOf(T.LAVARIM));
      gl.uniform2f(lv.u('uWater'), this.layerOf(T.WATER), this.layerOf(T.WATERFALL));
      gl.uniform1f(lv.u('uStream'), theme.stream ?? 1);
      const bk = this.bakeSize;
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_3D, this.bakeTex);
      gl.uniform1i(lv.u('uBake'), 3);
      gl.uniform4f(lv.u('uBakeK'), bk ? (post.bake ?? 1) : 0, bk ? bk.top : 1, bk ? 0.5 / bk.layers : 0, BAKE_MAX);
      gl.uniform2f(lv.u('uFlip'), 0, 0);
      // (die Löcher im spiegelnden Boden stehen nach dem Vordurchgang schon in der Tiefe)
      gl.uniform2f(lv.u('uGloss'), mir ? mir.y : 0, mir && !pre ? mir.k : 0);
      this.pfuetzen(lv, post.nass);
      this.mistUniforms(lv, theme, time);
      this.stains.bind(lv);
      this.glut.bind(lv);
      // ... c) die Farbe: nur, was im Vordurchgang vorn lag (Tiefe ist schon geschrieben; in den Löchern des Spiegels
      // liegt sie tiefer als der Boden, darum muss sie genau stimmen)
      if (pre && mir) gl.depthFunc(gl.EQUAL);
      gl.drawArrays(gl.TRIANGLES, 0, this.levelVerts);
      if (mir) {
        // ... d) dieselbe Welt noch einmal, auf den Kopf gestellt: sie liegt unter dem Boden und zeigt sich nur, wo
        // dessen Raster sie durchlässt
        gl.uniform2f(lv.u('uFlip'), mir.y, flip);
        gl.uniform2f(lv.u('uGloss'), 0, 0);
        gl.uniform3f(lv.u('uCamPos'), cam.x, 2 * mir.y - cam.y, cam.z);
        if (holes) this.apart(true);
        gl.drawArrays(gl.TRIANGLES, 0, this.levelVerts);
        if (holes) this.apart(false);
        gl.depthFunc(gl.LEQUAL);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.depthMask(true);
    }

    // 3) Bodendecals + Schatten (kein Tiefenschreiben)
    const sp = this.pSprite.use();
    gl.uniformMatrix4fv(sp.u('uViewProj'), false, this.mVP);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.uniform1i(sp.u('uAtlas'), 0);
    gl.uniform2f(sp.u('uAtlasInv'), 1 / this.atlasSize, 1 / this.atlasH);
    gl.uniform3fv(sp.u('uFogColor'), theme.fog);
    gl.uniform3f(sp.u('uCamPos'), cam.x, cam.y, cam.z);
    gl.uniform1f(sp.u('uFogDensity'), theme.fogDensity);
    gl.uniform3fv(sp.u('uRim'), rimColor(theme));
    this.mistUniforms(sp, theme, time);
    gl.uniform1i(sp.u('uOcc'), 1);
    if (mir) {
      // das Spiegelbild von allem, was in der Welt steht und leuchtet
      if (holes) this.onlyHoles(true);
      gl.uniform2f(sp.u('uFlip'), mir.y, 1);
      gl.uniform3f(sp.u('uCamPos'), cam.x, 2 * mir.y - cam.y, cam.z);
      this.drawSprites(this.world);
      this.drawGate(cam, theme, time, mir.y);
      this.drawRisse(cam, theme, time, mir.y);
      const mfx = this.pFx.use();
      gl.uniformMatrix4fv(mfx.u('uViewProj'), false, this.mVP);
      gl.uniform2f(mfx.u('uFlip'), mir.y, 1);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      this.drawFx(this.add);
      gl.disable(gl.BLEND);
      gl.uniform2f(mfx.u('uFlip'), 0, 0);
      if (holes) this.onlyHoles(false);
      this.pSprite.use();
      gl.uniform3f(sp.u('uCamPos'), cam.x, cam.y, cam.z);
    }
    gl.uniform2f(sp.u('uFlip'), 0, 0);
    gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-1, -2);
    this.drawSprites(this.decals);

    const fx = this.pFx.use();
    gl.uniformMatrix4fv(fx.u('uViewProj'), false, this.mVP);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    this.drawFx(this.shadows);
    gl.disable(gl.BLEND);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // 4) Sprites der Welt
    gl.depthMask(true);
    this.pSprite.use();
    this.drawSprites(this.world);
    this.drawGate(cam, theme, time, null);
    this.drawRisse(cam, theme, time, null);

    // 5) additive Effekte
    gl.depthMask(false);
    this.pFx.use();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.drawFx(this.add);
    gl.disable(gl.BLEND);

    // 6) Waffen und HUD (gleicher Puffer -> bekommt Bloom und CRT mit ab)
    gl.disable(gl.DEPTH_TEST);
    // ... vorher biegt sich um einen Riss die Welt, dann kommt, ohne Helm, die Bewegungsunschärfe: Beides geht von einem Puffer in
    // den anderen, Waffen und HUD kommen erst danach darauf und bleiben scharf
    let out = vis ? this.scene : this.biege(this.scene, () => this.scene2, time);
    const weit = vis && this.biege(this.wide!, () => (this.wide2 ??= this.mkTarget(VW, VH, false)), time);
    const mb = post.blur;
    if (!vis && mb && (Math.abs(mb.x) + Math.abs(mb.y) > 0.3 || mb.zoom > 0.002)) {
      const mp = this.pMotion.use();
      const von = out;
      out = von === this.scene ? this.scene2 : this.scene;
      gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
      gl.viewport(0, 0, SW, SH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, von.tex);
      gl.uniform1i(mp.u('uTex'), 0);
      gl.uniform2f(mp.u('uRes'), SW, SH);
      // (die Strecke ist in Spielpixeln angegeben)
      gl.uniform3f(mp.u('uMove'), mb.x * ks, mb.y * ks, mb.zoom);
      this.fullscreen();
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    }
    this.pSprite.use();
    gl.uniformMatrix4fv(sp.u('uViewProj'), false, this.mHud);
    gl.uniform1f(sp.u('uFogDensity'), 0);
    // das HUD steht vor allem Nebel
    gl.uniform4f(sp.u('uMistA'), 0, 0, 0, 0);
    // Waffen und HUD rasten auf die Spielpixel ein, auch wenn die Welt feiner ist
    gl.uniform1f(sp.u('uSnap'), 1);
    if (!vis) {
      this.drawSprites(this.hands);
      this.drawSprites(this.hud);
    } else {
      // Helm-Visier: Waffen und Anzeigen bekommen je eine eigene Schicht, dann setzt ein Durchgang
      // alles so zusammen, wie man es durch den Helm sieht – und erst das Ergebnis geht in Bloom und CRT
      gl.uniform1f(sp.u('uLayer'), 1);
      gl.clearColor(0, 0, 0, 0);
      for (const [t, batch] of [
        [this.handsT!, this.hands],
        [this.hudT!, this.hud],
      ] as const) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
        gl.viewport(0, 0, W, H);
        gl.clear(gl.COLOR_BUFFER_BIT);
        this.drawSprites(batch);
      }
      gl.uniform1f(sp.u('uLayer'), 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fbo);
      gl.viewport(0, 0, SW, SH);
      const vp = this.pVisor.use();
      [weit!.tex, this.handsT!.tex, this.hudT!.tex, this.frameTex, this.lensTex, this.glassTex].forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
      gl.activeTexture(gl.TEXTURE0);
      ['uScene', 'uHands', 'uHud', 'uFrame', 'uLens', 'uGlass'].forEach((n, i) => gl.uniform1i(vp.u(n), i));
      gl.uniform2f(vp.u('uRes'), W, H);
      gl.uniform2f(vp.u('uPad'), this.padX, this.padY);
      gl.uniform4f(vp.u('uSway'), vis.swayX, vis.swayY, vis.hudX, vis.hudY);
      gl.uniform4f(vp.u('uHelm'), VISOR_K * vis.strength, vis.lift, VISOR_BEND * vis.bend * (W / 426), vis.crack);
      gl.uniform4f(vp.u('uFx'), vis.power, vis.glitch, time % 1000, vis.flash);
      gl.uniform4f(vp.u('uMove'), vis.blurX, vis.blurY, vis.zoom, vis.tilt);
      gl.uniform3fv(vp.u('uLight'), vis.light);
      gl.uniform2f(vp.u('uShell'), HELM_SHELL, vis.menu ? 1 : 0);
      gl.uniform1f(vp.u('uScale'), ks);
      this.fullscreen();
    }
    this.pSprite.use();
    gl.uniform1f(sp.u('uSnap'), 0);

    // ... und darüber, was vom vorigen Bild noch nicht zerlaufen ist
    const m = this.melting;
    if (m) {
      if (m.at < 0) m.at = time;
      if (time - m.at > S.MELT_TIME) this.solid();
      else {
        const p = this.pMelt.use();
        gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
        gl.viewport(0, 0, SW, SH);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, m.from.tex);
        gl.uniform1i(p.u('uTex'), 0);
        gl.uniform2f(p.u('uRes'), W, H);
        gl.uniform1f(p.u('uT'), time - m.at);
        gl.uniform1f(p.u('uDead'), m.dead);
        this.fullscreen();
      }
    }
    this.last = out;
    this.lastDead = post.dead;

    // 7) Bloom (abschaltbar)
    const b = this.bloom;
    if (post.bloom) this.drawBloom(out);

    // 8) CRT auf den Bildschirm
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const crt = this.pCrt.use();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, out.tex);
    gl.uniform1i(crt.u('uScene'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b[0].tex);
    gl.uniform1i(crt.u('uBloom'), 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(crt.u('uSrcRes'), SW, SH);
    gl.uniform2f(crt.u('uLogRes'), W, H);
    gl.uniform2f(crt.u('uOutRes'), this.canvas.width, this.canvas.height);
    gl.uniform1f(crt.u('uTime'), time % 1000);
    gl.uniform1f(crt.u('uHurt'), post.hurt);
    gl.uniform3fv(crt.u('uHurtSide'), post.hurtSide ?? BLACK);
    gl.uniform2f(crt.u('uLow'), post.low ?? 0, post.pulse ?? 0);
    gl.uniform1f(crt.u('uRage'), post.rage);
    gl.uniform1f(crt.u('uDead'), post.dead);
    gl.uniform2f(crt.u('uCrt'), post.curve ? 1 : 0, post.lines ? 1 : 0);
    gl.uniform1f(crt.u('uBloomAmt'), post.bloom ? 0.62 : 0);
    gl.uniform3f(crt.u('uFx'), post.fringe ? 1 : 0, post.grain ? 1 : 0, post.vignette ? 1 : 0);
    gl.uniform1f(crt.u('uFlash'), post.flash);
    this.fullscreen();
  }

  /** Leuchten: helle Stellen aus src herausziehen, mehrfach verkleinern und wieder aufaddieren (Ergebnis in bloom[0]). */
  private drawBloom(src: Target): void {
    const gl = this.gl;
    const b = this.bloom;
    const ex = this.pExtract.use();
    gl.bindFramebuffer(gl.FRAMEBUFFER, b[0].fbo);
    gl.viewport(0, 0, b[0].w, b[0].h);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(ex.u('uTex'), 0);
    gl.uniform1f(ex.u('uThreshold'), 0.62);
    this.fullscreen();

    const down = this.pDown.use();
    gl.uniform1i(down.u('uTex'), 0);
    for (let i = 1; i < b.length; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, b[i].fbo);
      gl.viewport(0, 0, b[i].w, b[i].h);
      gl.bindTexture(gl.TEXTURE_2D, b[i - 1].tex);
      gl.uniform2f(down.u('uHalf'), 0.5 / b[i - 1].w, 0.5 / b[i - 1].h);
      this.fullscreen();
    }
    const up = this.pUp.use();
    gl.uniform1i(up.u('uTex'), 0);
    gl.uniform1f(up.u('uGain'), 0.8);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = b.length - 1; i > 0; i--) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, b[i - 1].fbo);
      gl.viewport(0, 0, b[i - 1].w, b[i - 1].h);
      gl.bindTexture(gl.TEXTURE_2D, b[i].tex);
      gl.uniform2f(up.u('uHalf'), 0.5 / b[i].w, 0.5 / b[i].h);
      this.fullscreen();
    }
    gl.disable(gl.BLEND);
  }
}
