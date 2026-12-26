// Was sich im Neonviertel regt. Es steht als Requisite in der Karte (PropDef.role), ist Kulisse und läuft im Takt der Musik:
//
//   krake       der Tintenfisch aus Neonröhren: über dem Tor des Clubs (rund 24 Einheiten breit) und, kleiner, am Kai. Er wiegt
//               seine Arme, blinzelt und schaut dem Spieler nach; sind die am Kai besiegt, geht er aus (lit)
//   blaulicht   Balken auf dem Streifenwagen
//   tanzboden   Felder, die im Takt leuchten; alle acht Schläge ein anderes Muster
//   ledwand     hinter dem DJ: Ausschlag der Musik, das Gesicht der Krake, Laufschrift
//   laser       drei Strahlen aus einem Kasten, die durch den Saal schwenken
//   kopf        beweglicher Scheinwerfer unter der Decke
//
// Foyer ruft die Methoden hier auf und hält die Liste der Requisiten (wie bei bahnhof.ts).
import type { PropDef } from '../arena-def';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { club } from '../../klang/neon';
import { clamp, lerp } from '../../core/util';
import { mix3, WHITE } from '../common';

export const NEON = new Set(['krake', 'blaulicht', 'tanzboden', 'ledwand', 'laser', 'kopf']);

const ROSE: RGB = [1, 0.14, 0.5],
  VIOLET: RGB = [0.46, 0.2, 1],
  CYAN: RGB = [0.06, 0.82, 0.95],
  GOLD: RGB = [1, 0.72, 0.14],
  BLUE: RGB = [0.1, 0.3, 1],
  RED: RGB = [1, 0.1, 0.06];
/** die Farben, durch die der Club wandert */
const HUES: RGB[] = [ROSE, CYAN, VIOLET, GOLD, BLUE];

/** Arme je Seite: Ansatz (u), Winkel am Ansatz, Biegung, Einrollen an der Spitze, Länge, so weit löst er sich von der Wand */
const ARMS: [number, number, number, number, number, number][] = [
  [1.5, 0.5, -1.35, 2.9, 12.4, 0.5],
  [1.15, 0.02, -1, 3.2, 11, 0.9],
  [0.8, -0.6, -0.25, 3, 8.6, 1.5],
  [0.42, -1.05, 0.55, -2.1, 6.4, 0.7],
];
const JOINTS = 15;
/** Das Gesicht auf der LED-Wand */
const FACE = [
  '....#######....',
  '..###########..',
  '.#############.',
  '.###..###..###.',
  '.###..###..###.',
  '.#############.',
  '..###########..',
  '.##.##.#.##.##.',
  '##..#..#..#..##',
  '...##.###.##...',
];
/** Raum des Clubs: hier ist die Anlage laut */
const HALL = { x0: 12, z0: 26, x1: 52, z1: 48 };

export class City {
  /** so hell brennt die Krake am Kai (1 = ganz); sie geht aus, wenn dort alles getan ist (rettung.ts) */
  lit = 1;
  private on = false;
  private time = 0;

  constructor(private readonly g: Game) {}

  init(props: PropDef[]): void {
    this.on = props.some((p) => p.role === 'tanzboden');
    this.lit = 1;
    this.g.sfx.layer = null;
  }

  /** Zählzeit der Musik; ohne Ton läuft sie nach der Uhr */
  private get beat(): number {
    return this.g.sfx.beat ?? this.time * 2.1;
  }

  update(dt: number): void {
    this.time += dt;
    if (!this.on) return;
    // die Anlage: im Saal voll, davor dumpf, auf der Straße nichts
    const g = this.g;
    const d = Math.hypot(Math.max(HALL.x0 - g.x, 0, g.x - HALL.x1), Math.max(HALL.z0 - g.z, 0, g.z - HALL.z1));
    const near = d <= 0 ? 1 : clamp(0.34 - d / 46, 0, 0.34);
    g.sfx.layer = near > 0.01 && !g.dead ? (k, step, dur) => club(k, step, dur, near, g.arena.def.musicKey ?? 0) : null;
  }

  lights(r: Renderer, p: PropDef, k: number): void {
    const L = r.lights;
    const b = this.beat;
    const hit = Math.pow(1 - (b - Math.floor(b)), 2);
    const add = (x: number, y: number, z: number, rad: number, c: RGB, s: number): void => L.add(x, y, z, rad, c[0] * s, c[1] * s, c[2] * s);
    if (p.role === 'krake') {
      const lit = p.h! < 0 ? this.lit : 1;
      const s = (0.5 + 0.5 * hit) * lit * k;
      if (s < 0.02) return;
      const out = p.h! * 2.6;
      add(p.x - 5 * p.w, p.y - 1.4 * p.w, p.z + out, 9.5, VIOLET, s * 0.8);
      add(p.x + 5 * p.w, p.y - 1.4 * p.w, p.z + out, 9.5, ROSE, s * 0.8);
    } else if (p.role === 'blaulicht') {
      const [a, c] = this.siren();
      add(p.x, p.y + 0.5, p.z - 0.8, 12, BLUE, 1.7 * a * k);
      add(p.x, p.y + 0.5, p.z + 0.8, 12, RED, 1.5 * c * k);
    } else if (p.role === 'tanzboden') {
      for (let i = 0; i < 4; i++) {
        const c = HUES[(Math.floor(b / 2) + i * 2) % HUES.length];
        add(p.x + (i & 1 ? 5.5 : -5.5), p.y + 1.1, p.z + (i & 2 ? 3.2 : -3.2), 7.5, c, (0.35 + 0.75 * hit) * k);
      }
    } else if (p.role === 'ledwand') {
      add(p.x, p.y + 1.6, p.z + 2.4, 8, HUES[Math.floor(b / 8) % HUES.length], (0.6 + 0.5 * hit) * k);
    } else if (p.role === 'kopf') {
      const [x, y, z] = this.aim(p, b);
      add(x, y + 0.9, z, 4.8, this.gel(p, b), 1.15 * k);
    }
  }

  /** Blaulicht: zwei Blitze links, zwei rechts */
  private siren(): [number, number] {
    const t = (this.time * 1.5) % 1;
    const f = (o: number): number => {
      const u = (t - o + 1) % 1;
      return u < 0.34 ? Math.max(0, 1 - ((u % 0.17) / 0.17) * 1.5) : 0;
    };
    return [f(0), f(0.5)];
  }
  /** Farbe und Ziel eines beweglichen Scheinwerfers */
  private gel(p: PropDef, b: number): RGB {
    return HUES[(Math.floor(b / 4) + (p.phase ?? 0) * 2) % HUES.length];
  }
  private aim(p: PropDef, b: number): [number, number, number] {
    const ph = (p.phase ?? 0) * 1.7;
    const x = p.x + Math.sin(b * 0.33 + ph) * 4.4,
      z = p.z + Math.cos(b * 0.27 + ph * 1.6) * 3.6;
    return [x, this.g.arena.groundAt(x, z), z];
  }

  draw(r: Renderer, cam: Camera, p: PropDef, rx: number, rz: number, d: number): void {
    if (p.role === 'krake') return this.kraken(r, cam, p, rx, rz);
    if (p.role === 'blaulicht') return this.police(r, cam, p, rx, rz);
    // der Rest steht im Saal: von draußen sieht man ihn nicht
    if (cam.z > 64 || cam.z < 16 || d > 44) return;
    const b = this.beat;
    const hit = Math.pow(1 - (b - Math.floor(b)), 1.5);
    if (p.role === 'tanzboden') this.floor(r, p, b, hit);
    else if (p.role === 'ledwand') this.wall(r, p, b, hit);
    else if (p.role === 'laser') this.laser(r, cam, p, rx, rz, b);
    else {
      const [x, y, z] = this.aim(p, b);
      const c = this.gel(p, b);
      const n = 8;
      for (let i = 0; i < n; i++) {
        const u = i / n,
          v = (i + 1) / n;
        r.add.beam(lerp(p.x, x, u), lerp(p.y, y, u), lerp(p.z, z, u), lerp(p.x, x, v), lerp(p.y, y, v), lerp(p.z, z, v), cam.x, cam.y, cam.z, 0.07 + u, c[0], c[1], c[2], 0.16 * (1 - 0.55 * u), 0.07 + v);
      }
      r.add.floorDisc(x, y + 0.03, z, 1.35, c[0], c[1], c[2], 0.5);
      r.add.disc(rx, rz, p.x, p.y, p.z, 0.34, lerp(c[0], 1, 0.5), lerp(c[1], 1, 0.5), lerp(c[2], 1, 0.5), 0.8);
    }
  }

  // ---------------------------------------------------------------- Der Tintenfisch

  private kraken(r: Renderer, cam: Camera, p: PropDef, rx: number, rz: number): void {
    const S = p.w,
      side = p.h!;
    const t = this.time,
      b = this.beat;
    const lit = side < 0 ? this.lit : 1;
    if (lit < 0.02) return;
    // von hinten sieht man nichts als die Wand
    if ((cam.z - p.z) * side < 0) return;
    const hit = Math.pow(1 - (b - Math.floor(b)), 2);
    const breathe = 1 + 0.035 * Math.sin(t * 1.5) + 0.03 * hit;
    const at = (u: number, v: number, off: number): [number, number, number] => [p.x + u * S, p.y + v * S + 0.12 * Math.sin(t * 0.8), p.z + (0.1 + off * S) * side];
    /** Röhre: heller Kern, breiter Schein */
    const tube = (a: [number, number, number], e: [number, number, number], c: RGB, k: number, w = 1): void => {
      const m = mix3(c, WHITE, 0.32);
      r.add.beam(a[0], a[1], a[2], e[0], e[1], e[2], cam.x, cam.y, cam.z, 0.27 * w * S, c[0], c[1], c[2], 0.2 * k);
      r.add.beam(a[0], a[1], a[2], e[0], e[1], e[2], cam.x, cam.y, cam.z, 0.08 * w * S, m[0], m[1], m[2], 0.72 * k);
    };
    // Ausfall: beim Ausgehen verlöschen die Röhren der Reihe nach, sonst zuckt nur hin und wieder eine
    const power = (i: number): number => {
      if (lit < 1) return lit * 9 > i + 0.5 ? (Math.sin(t * 61 + i * 7) > -0.2 ? 0.9 : 0.15) : 0;
      return Math.sin(t * 0.53 + i * 2.7) > 0.965 && Math.sin(t * 47) > 0 ? 0.25 : 1;
    };

    // Mantel
    const n = 22;
    let prev: [number, number, number] | null = null;
    for (let i = 0; i <= n; i++) {
      const a = -0.3 * Math.PI + (i / n) * 1.6 * Math.PI;
      const up = Math.max(0, Math.sin(a));
      const e = at(Math.cos(a) * 2.35 * breathe * (1 - 0.1 * up), Math.sin(a) * (1.75 + 0.75 * up) * breathe, 0.05);
      if (prev) tube(prev, e, ROSE, 0.95 * power(8), 1.25);
      prev = e;
    }
    // Zeichnung auf der Stirn
    for (const [q, c] of [
      [0.62, VIOLET],
      [0.36, CYAN],
    ] as [number, RGB][]) {
      let o: [number, number, number] | null = null;
      for (let i = 0; i <= 8; i++) {
        const a = (0.2 + (i / 8) * 0.6) * Math.PI;
        const e = at(Math.cos(a) * 2.2 * q, 0.75 + Math.sin(a) * 1.5 * q, 0.03);
        if (o) tube(o, e, c, 0.6 * power(7), 0.8);
        o = e;
      }
    }
    // Augen: sie folgen dem Spieler, alle paar Sekunden fallen sie zu
    const wink = clamp(Math.abs(((t + (side < 0 ? 1.3 : 0)) % 5.2) - 0.16) / 0.12, 0.08, 1);
    const du = clamp((cam.x - p.x) / 26, -1, 1) * side * 0.2 * side;
    for (const s of [-1, 1]) {
      let o: [number, number, number] | null = null;
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * 6.2832;
        const e = at(s * 0.98 + Math.cos(a) * 0.52, -0.1 + Math.sin(a) * 0.44 * wink, 0.1);
        if (o) tube(o, e, GOLD, 0.7 * power(6), 0.8);
        o = e;
      }
      const c = at(s * 0.98 + du, -0.1, 0.12);
      r.add.disc(rx, rz, c[0], c[1], c[2], 0.17 * S * wink, 1, 1, 0.85, lit, 0.4);
      r.add.disc(rx, rz, c[0], c[1], c[2], 0.7 * S, 1, 0.6, 0.1, 0.07 * lit);
    }
    // Arme
    for (const s of [-1, 1]) {
      ARMS.forEach(([u0, a0, bend, curl, len, off], i) => {
        const k = power(i * 2 + (s > 0 ? 1 : 0));
        if (k <= 0) return;
        let u = u0 * s,
          v = -1.32 + (i === 0 ? 0.14 : 0),
          o = at(u, v, 0.05);
        const seg = len / JOINTS;
        const ph = i * 1.9 + (s > 0 ? 0 : 1.1);
        for (let j = 1; j <= JOINTS; j++) {
          const q = j / JOINTS;
          const a = a0 + bend * Math.min(1, q * 1.7) + curl * q * q * q + (0.12 + 0.5 * q) * Math.sin(t * 1.05 + ph - q * 3.6);
          u += Math.cos(a) * seg * s;
          v += Math.sin(a) * seg;
          const e = at(u, v, 0.05 + off * Math.sin(q * Math.PI) * (0.75 + 0.25 * Math.sin(t * 0.9 + ph)));
          const c = q < 0.5 ? mix3(ROSE, VIOLET, q * 2) : mix3(VIOLET, CYAN, q * 2 - 1);
          tube(o, e, c, 0.95 * k, 1.35 - 0.85 * q);
          // Saugnäpfe: ein Licht läuft im Takt nach außen
          if (j % 2 === 0 && j < JOINTS) {
            const run = (((j / 2 - Math.floor(b * 2)) % 4) + 4) % 4 === 0;
            r.add.disc(rx, rz, e[0], e[1] - 0.24 * S * (1.2 - q), e[2] + 0.02 * side, (run ? 0.17 : 0.09) * S, 1, run ? 0.9 : 0.5, run ? 0.7 : 0.8, (run ? 0.95 : 0.5) * k);
          }
          o = e;
        }
      });
    }
    // sein Schein vor der Wand
    const m = at(0, 0, 0.4);
    r.add.disc(rx, rz, m[0], m[1], m[2], 5.4 * S, ROSE[0], ROSE[1], ROSE[2], (0.1 + 0.05 * hit) * lit);
  }

  // ---------------------------------------------------------------- Streifenwagen

  private police(r: Renderer, cam: Camera, p: PropDef, rx: number, rz: number): void {
    const [a, c] = this.siren();
    const w = r.rects.white;
    const bar = (z0: number, z1: number, tint: RGB, glow: number): void => {
      for (const x of [p.x - 0.11, p.x + 0.11]) r.world.wallQuad(w, x, z0, x, z1, p.y - 0.05, p.y + 0.14, 0, 0, w.w, w.h, WHITE, tint, glow);
    };
    const h = p.w / 2;
    bar(p.z - h, p.z - 0.1, [0.15 + 0.5 * a, 0.3 + 0.6 * a, 1], 0.35 + 0.65 * a);
    bar(p.z + 0.1, p.z + h, [1, 0.12 + 0.6 * c, 0.1 + 0.6 * c], 0.35 + 0.65 * c);
    bar(p.z - 0.1, p.z + 0.1, [0.7, 0.75, 0.8], 0.2);
    for (const [z, k, col] of [
      [p.z - h * 0.6, a, BLUE],
      [p.z + h * 0.6, c, RED],
    ] as [number, number, RGB][]) {
      if (k <= 0) continue;
      r.add.disc(rx, rz, p.x, p.y + 0.08, z, 0.5, 1, 1, 1, 0.5 * k);
      r.add.disc(rx, rz, p.x, p.y + 0.08, z, 2.4, col[0], col[1], col[2], 0.4 * k);
      // zwei Strahlen, die umlaufen
      const an = this.time * 5 + (col === RED ? 1.6 : 0);
      for (const o of [0, Math.PI]) {
        const cx = Math.cos(an + o),
          cz = Math.sin(an + o);
        for (let i = 0; i < 4; i++) r.add.beam(p.x + cx * i * 1.6, p.y + 0.1, z + cz * i * 1.6, p.x + cx * (i + 1) * 1.6, p.y + 0.1, z + cz * (i + 1) * 1.6, cam.x, cam.y, cam.z, 0.12 + i * 0.22, col[0], col[1], col[2], 0.24 * k * (1 - i / 4));
      }
    }
  }

  // ---------------------------------------------------------------- Der Saal

  private floor(r: Renderer, p: PropDef, b: number, hit: number): void {
    const W = p.w,
      H = p.h!;
    const beat = Math.floor(b),
      mode = Math.floor(b / 8) % 4,
      hue = Math.floor(b / 4);
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        let c = HUES[0],
          k = 0;
        if (mode === 0) {
          // Schachbrett, Schlag um Schlag getauscht
          const q = ((i >> 1) + (j >> 1) + beat) & 1;
          c = HUES[(hue + ((i >> 1) + (j >> 1)) % 3) % HUES.length];
          k = q ? 0.35 + 0.65 * hit : 0;
        } else if (mode === 1) {
          // Ringe aus der Mitte
          const d = Math.hypot(i - W / 2 + 0.5, (j - H / 2 + 0.5) * 1.3);
          const q = (((b * 3 - d) % 6) + 6) % 6;
          c = HUES[(hue + Math.floor((b * 3 - d) / 6) + 50) % HUES.length];
          k = q < 2 ? 1 - q / 2 : 0;
        } else if (mode === 2) {
          // einzelne Felder, gewürfelt
          const q = Math.abs(Math.sin((i * 12.9 + j * 78.2 + Math.floor(b * 2) * 3.7) * 43.7));
          c = HUES[Math.floor(q * 97) % HUES.length];
          k = q % 0.1 < 0.034 ? 1 - (b * 2 - Math.floor(b * 2)) * 0.7 : 0;
        } else {
          // Wellen quer
          const q = Math.sin(i * 0.55 + Math.sin(j * 0.5 + b * 0.4) * 1.6 - b * 1.57);
          c = q > 0 ? HUES[hue % HUES.length] : HUES[(hue + 1) % HUES.length];
          k = Math.max(0, Math.abs(q) - 0.45) * 1.7;
        }
        if (k < 0.06) continue;
        const x = p.x - W / 2 + i + 0.5,
          z = p.z - H / 2 + j + 0.5;
        r.add.floorDisc(x, p.y, z, 0.66, c[0], c[1], c[2], 0.6 * k);
      }
    }
  }

  private wall(r: Renderer, p: PropDef, b: number, hit: number): void {
    const C = 30,
      R = 10;
    const cw = p.w / C,
      ch = p.h! / R;
    const x0 = p.x - p.w / 2;
    const white = r.rects.white,
      dot = r.rects.n_led;
    r.world.wallQuad(white, x0 - 0.2, p.z, x0 + p.w + 0.2, p.z, p.y - 0.2, p.y + p.h! + 0.2, 0, 0, white.w, white.h, WHITE, [0.03, 0.03, 0.05], 0);
    const mode = Math.floor(b / 8) % 4;
    const hue = Math.floor(b / 8);
    const put = (i: number, j: number, c: RGB, k: number): void => {
      const x = x0 + i * cw,
        y = p.y + (R - 1 - j) * ch;
      r.world.wallQuad(dot, x, p.z + 0.02, x + cw, p.z + 0.02, y, y + ch, 0, 0, dot.w, dot.h, WHITE, [c[0] * k, c[1] * k, c[2] * k], 1);
    };
    const A = HUES[hue % HUES.length],
      B = HUES[(hue + 1) % HUES.length];
    if (mode === 1) {
      // das Gesicht, zweimal – die Augen gehen im Takt auf und zu
      const open = Math.floor(b * 0.5) & 1;
      const sh = Math.round(Math.sin(b * 0.8) * 2);
      for (let j = 0; j < R; j++) {
        for (let i = 0; i < 15; i++) {
          const q = FACE[j][i] === '#' || (!open && (j === 3 || j === 4) && ((i > 3 && i < 6) || (i > 8 && i < 11)) && j === 3);
          if (q) put(i + 7 + sh, j, j > 6 ? B : A, 0.6 + 0.4 * hit);
        }
      }
    } else if (mode === 2) {
      // Laufschrift
      const text = 'KRAKE  TANZ  ';
      const size = p.h! * 0.62;
      const step = size * 0.86;
      const o = (b * 0.9) % (text.length * step);
      for (let k = 0; k < text.length * 2; k++) {
        const g = r.rects['f_' + text[k % text.length]];
        const x = x0 + k * step - o;
        if (!g || x < x0 || x + step > x0 + p.w) continue;
        r.world.wallQuad(g, x, p.z + 0.03, x + size * (g.w / g.h), p.z + 0.03, p.y + p.h! * 0.2, p.y + p.h! * 0.2 + size, 0, 0, g.w, g.h, WHITE, k % 2 ? A : B, 1);
      }
      for (let i = 0; i < C; i++) for (const j of [0, R - 1]) put(i, j, A, (i + j + Math.floor(b * 4)) % 4 === 0 ? 1 : 0.18);
    } else if (mode === 3) {
      for (let j = 0; j < R; j++) {
        for (let i = 0; i < C; i++) {
          const q = Math.sin(i * 0.42 + b * 1.1) + Math.sin(j * 0.7 - b * 0.8) + Math.sin((i + j) * 0.3 + b * 0.5);
          if (Math.abs(q) > 0.5) put(i, j, q > 0 ? A : B, clamp((Math.abs(q) - 0.5) * 0.8, 0.1, 1));
        }
      }
    } else {
      // Ausschlag
      for (let i = 0; i < C; i++) {
        const s = Math.abs(Math.sin(i * 1.31 + Math.floor(b * 2) * 2.17)) * 0.75 + 0.2;
        const n = Math.max(1, Math.round(s * R * (0.45 + 0.55 * hit)));
        for (let j = 0; j < n; j++) put(i, R - 1 - j, mix3(A, B, j / R), j === n - 1 ? 1 : 0.62);
      }
    }
  }

  private laser(r: Renderer, cam: Camera, p: PropDef, rx: number, rz: number, b: number): void {
    const idx = Math.round((p.phase ?? 0) / 3);
    if ((Math.floor(b / 4) + idx) % 4 > 1) return;
    const c = HUES[(Math.floor(b / 16) + idx) % 3];
    const A = this.g.arena;
    for (let i = 0; i < 3; i++) {
      const yaw = Math.sin(b * 0.31 + (p.phase ?? 0) + i * 0.32) * 0.85 + (i - 1) * 0.12;
      const pitch = -0.27 + 0.2 * Math.sin(b * 0.23 + idx + i * 0.4);
      const dx = Math.sin(yaw) * Math.cos(pitch),
        dy = Math.sin(pitch),
        dz = Math.cos(yaw) * Math.cos(pitch);
      // bis zu Boden oder Wand
      let t = 1;
      while (t < 34) {
        const x = p.x + dx * t,
          y = p.y + dy * t,
          z = p.z + dz * t;
        if (y < A.groundAt(x, z) || x < 12.1 || x > 51.9 || z > 47.9) break;
        t += 0.4;
      }
      const ex = p.x + dx * t,
        ey = p.y + dy * t,
        ez = p.z + dz * t;
      r.add.beam(p.x, p.y, p.z, ex, ey, ez, cam.x, cam.y, cam.z, 0.13, c[0], c[1], c[2], 0.3);
      r.add.beam(p.x, p.y, p.z, ex, ey, ez, cam.x, cam.y, cam.z, 0.03, lerp(c[0], 1, 0.6), lerp(c[1], 1, 0.6), lerp(c[2], 1, 0.6), 0.75);
      r.add.disc(rx, rz, ex, ey + 0.03, ez, 0.26, c[0], c[1], c[2], 0.8);
    }
    r.add.disc(rx, rz, p.x, p.y, p.z, 0.3, c[0], c[1], c[2], 0.8);
  }
}
