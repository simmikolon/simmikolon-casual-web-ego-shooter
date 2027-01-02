// Glas. Innen stehen Scheiben zwischen den Räumen: Man sieht hindurch, aber niemand geht hindurch – bis sie zerspringen. Das tun sie, wenn
// eine Kugel, ein Geschoss oder eine Explosion sie trifft, wenn der Spieler im Schub dagegenfliegt, die Machete schwingt oder sich die Brut
// lange genug dagegen wirft. Außen hängen die Fenster: Die halten, und dahinter liegt die Stadt (art/himmel/hochhaus.ts).
//
// In der Arena ist eine heile Scheibe eine feste Zelle, die weder Schuss noch Blick aufhält (Arena.glas = 1).
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { klirr } from '../../klang/turm';
import { S_DYING, S_SPAWN } from '../common';
import type { Game } from '../game';
import { Auftritt } from './auftritt';
import { Lueftung } from './lueftung';

/** So lange (s) muss sich einer dagegen werfen */
const HAELT = 0.45;
const SCHERBE: RGB = [0.62, 0.9, 1];
const RAHMEN: RGB = [0.34, 0.38, 0.43],
  SPARREN: RGB = [0.3, 0.34, 0.37],
  MOND: RGB = [0.62, 0.72, 0.9];
const tmpL: [number, number, number] = [1, 1, 1];

export interface Scheibe {
  i: number;
  x: number;
  z: number;
  /** sie verläuft von Norden nach Süden (sonst von Westen nach Osten) */
  laengs: boolean;
  h: number;
  heil: boolean;
  /** in die Stadt geht nur der Blick durch das Fenster */
  innen: boolean;
  druck: number;
}

export class Glas {
  private readonly innen: Scheibe[] = [];
  private readonly alle: Scheibe[] = [];
  private readonly an = new Map<number, Scheibe>();
  /** so viele sind schon zersprungen (für die Auswertung) */
  bruch = 0;
  private leise = 0;

  constructor(private readonly g: Game) {
    const A = g.arena;
    for (let z = 0; z < A.h; z++) for (let x = 0; x < A.w; x++) {
      const c = A.cell(x, z);
      // (das große Becken des Fürsten hat sein eigenes Glas)
      if (!c.glas || c.glas === 'leer' || Auftritt.in(A.def.turm?.auftritt, x, z) || Lueftung.in(A.def.turm?.lueftung, x, z)) continue;
      const innen = c.glas !== 'aussen';
      const s: Scheibe = { i: z * A.w + x, x: x + 0.5, z: z + 0.5, laengs: c.laengs === true, h: c.glasH ?? (typeof c.roofY === 'number' ? c.roofY : c.ceil), heil: true, innen, druck: 0 };
      this.alle.push(s);
      if (c.glas !== 'innen') continue;
      this.innen.push(s);
      this.an.set(s.i, s);
    }
  }

  /** Die heile Scheibe in dieser Zelle */
  zelle(x: number, z: number): Scheibe | undefined {
    const s = this.an.get(Math.floor(z) * this.g.arena.w + Math.floor(x));
    return s?.heil ? s : undefined;
  }

  /** Sie zerspringt; (dx,dz): dorthin fliegen die Scherben */
  bricht(s: Scheibe, dx: number, dz: number): void {
    if (!s.heil) return;
    const { g } = this;
    s.heil = false;
    this.bruch++;
    g.arena.bricht(s.i);
    const y = g.arena.groundAt(s.x, s.z);
    for (let k = 0; k < 34; k++) {
      const u = rand(-0.5, 0.5),
        x = s.x + (s.laengs ? 0 : u),
        z = s.z + (s.laengs ? u : 0);
      const v = rand(0.4, 3);
      g.parts.spawn(x, y + rand(0.1, s.h * 0.9), z, dx * v + rand(-0.7, 0.7), rand(-0.5, 1.8), dz * v + rand(-0.7, 0.7), rand(0.5, 1.1), rand(0.018, 0.05), SCHERBE, 9, k % 3 ? 0.35 : 0.9);
    }
    if (this.leise > 0) return;
    this.leise = 0.05;
    g.sfx.play(klirr, g.volAt(s.x, s.z));
  }

  /** Eine Kugel fliegt von (ax,az) nach (bx,bz) */
  schuss(ax: number, az: number, bx: number, bz: number): void {
    if (!this.innen.length) return;
    const d = Math.hypot(bx - ax, bz - az) || 1,
      dx = (bx - ax) / d,
      dz = (bz - az) / d;
    for (let t = 0; t < d; t += 0.24) {
      const s = this.zelle(ax + dx * t, az + dz * t);
      if (s) this.bricht(s, dx, dz);
    }
  }

  /** Eine Explosion */
  druckwelle(x: number, z: number, R: number): void {
    for (const s of this.innen) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (s.heil && d < R) this.bricht(s, (s.x - x) / (d || 1), (s.z - z) / (d || 1));
    }
  }

  update(dt: number): void {
    const { g } = this;
    this.leise = Math.max(0, this.leise - dt);
    if (!this.innen.length) return;
    // was durch die Luft fliegt
    const A = g.rules.arsenal;
    for (const l of [g.shots.list, A?.plasma.list, A?.raketen.list, A?.granaten.list, A?.bolzen.list] as ({ x: number; z: number; vx?: number; vz?: number }[] | undefined)[]) {
      if (l) for (const m of l) {
        const s = this.zelle(m.x, m.z);
        if (!s) continue;
        const v = Math.hypot(m.vx ?? 0, m.vz ?? 0) || 1;
        this.bricht(s, (m.vx ?? 0) / v, (m.vz ?? 0) / v);
      }
    }
    if (A && A.wurf.weg) {
      const s = this.zelle(A.wurf.x, A.wurf.z);
      if (s) this.bricht(s, 0, 0);
    }
    // wer sich dagegen wirft
    for (const s of this.innen) {
      if (!s.heil) continue;
      let druck = false;
      for (const e of g.enemies) {
        if (e.state === S_DYING || e.state === S_SPAWN || e.type === 'wraith') continue;
        const quer = Math.abs(s.laengs ? e.x - s.x : e.z - s.z),
          neben = Math.abs(s.laengs ? e.z - s.z : e.x - s.x);
        if (neben > 0.62 || quer > 0.66 + e.def.radius) continue;
        druck = true;
        // (die Schweren gehen einfach hindurch)
        s.druck += dt * (e.def.hp > 12 ? 4 : 1);
        if (s.druck > HAELT) {
          const l = Math.hypot(g.x - s.x, g.z - s.z) || 1;
          this.bricht(s, (g.x - s.x) / l, (g.z - s.z) / l);
          break;
        }
      }
      if (!druck) s.druck = Math.max(0, s.druck - dt);
    }
  }

  /** Der Spieler im Schub: Was er gleich erreicht, hält ihn nicht auf */
  schub(dx: number, dz: number): void {
    const { g } = this;
    for (const d of [0.3, 0.6, 0.9]) for (const q of [-0.25, 0.25]) {
      const s = this.zelle(g.x + dx * d - dz * q, g.z + dz * d + dx * q);
      if (!s) continue;
      this.bricht(s, dx, dz);
      g.feel.ram(0.35);
    }
  }

  // ---------------------------------------------------------------- Bild

  /** Glasdach: weiße Sparren alle zwei Schritt, darüber der Himmel; ein Hauch Glanz auf jedem Feld */
  private dach(r: Renderer, cam: Camera): void {
    for (const { x0, z0, x1, z1, y } of this.g.turm?.def.glasdach ?? []) {
      const mx = (x0 + x1) / 2,
        mz = (z0 + z1) / 2;
      if (Math.hypot(mx - cam.x, mz - cam.z) > 46) continue;
      const balken = (ax: number, az: number, bx: number, bz: number, h: number, b: number): void => {
        const qx = ax === bx ? b : 0,
          qz = ax === bx ? 0 : b;
        for (const s of [-1, 1]) r.world.wallQuad(r.rects.white, ax + qx * s, az + qz * s, bx + qx * s, bz + qz * s, y - h, y, 1, 1, 3, 3, MOND, SPARREN);
        r.world.quad(r.rects.white, [ax - qx, y - h, az - qz], [bx - qx, y - h, bz - qz], [bx + qx, y - h, bz + qz], [ax + qx, y - h, az + qz], 1, 1, 3, 3, MOND, SPARREN, 0);
      };
      for (let x = x0; x <= x1; x += 2) balken(x, z0, x, z1, 0.1, 0.03);
      for (let z = z0; z <= z1; z += 4) balken(x0, z, x1, z, 0.2, 0.06);
    }
  }

  draw(r: Renderer, cam: Camera): void {
    const { world, add, rects } = r;
    this.dach(r, cam);
    const fuss = rects.tu_scheibe,
      mitte = rects.tu_scheibe_o,
      rest = rects.tu_scheibe_rest,
      fenster = rects.tu_fenster;
    if (!fuss || !mitte || !rest || !fenster) return;
    for (const s of this.alle) {
      const dx = s.x - cam.x,
        dz = s.z - cam.z;
      const d = Math.hypot(dx, dz);
      if (d > 32 || (d > 3 && dx * Math.cos(cam.yaw) + dz * Math.sin(cam.yaw) < 0)) continue;
      const y = this.g.arena.groundAt(s.x, s.z);
      const ax = s.laengs ? s.x : s.x - 0.5,
        az = s.laengs ? s.z - 0.5 : s.z,
        bx = s.laengs ? s.x : s.x + 0.5,
        bz = s.laengs ? s.z + 0.5 : s.z;
      if (!s.heil && rects.tu_scherben) {
        r.lights.sample(s.x, y + 0.3, s.z, tmpL, 0.2);
        r.decals.floorQuad(rects.tu_scherben, s.x, y + 0.012, s.z, 1.7, s.i * 1.7, tmpL, [1, 1, 1], 1, 0);
      }
      const seite = s.laengs ? (cam.x > s.x ? 0.6 : -0.6) : cam.z > s.z ? 0.6 : -0.6;
      r.lights.sample(s.x + (s.laengs ? seite : 0), y + 1.1, s.z + (s.laengs ? 0 : seite), tmpL, 0.2);
      if (s.innen) {
        world.wallQuad(s.heil ? fuss : rest, ax, az, bx, bz, y, y + 1, 0, 0, 64, 64, tmpL);
        if (s.heil) for (let h = 1; h < s.h - 0.01; h++) {
          const k = Math.min(1, s.h - h);
          world.wallQuad(mitte, ax, az, bx, bz, y + h, y + h + k, 0, 64 - 64 * k, 64, 64, tmpL);
        }
        world.wallQuad(r.rects.white, ax, az, bx, bz, y + s.h - 0.07, y + s.h, 1, 1, 3, 3, tmpL, RAHMEN);
      } else {
        // Fenster: Pfosten, unten die Brüstung, in Kopfhöhe ein Kämpfer
        for (let h = 0; h < s.h - 0.01; h++) {
          const k = Math.min(1, s.h - h);
          world.wallQuad(fenster, ax, az, bx, bz, y + h, y + h + k, 0, h === 0 ? 64 : 64 - 64 * k, 64, h === 0 ? 128 : 64, tmpL);
        }
      }
      if (!s.heil) continue;
      // der Glanz: ein Hauch über allem, darin schräge Streifen, die mit dem Blick wandern
      const nah = Math.min(1, 9 / (d + 3));
      const L = 0.3 + 0.7 * Math.min(1, (tmpL[0] + tmpL[1] + tmpL[2]) / 2.4);
      add.scheibe(ax, az, bx, bz, y, y + s.h, 0, 0, 0.2, 0.42, 0.55, (s.innen ? 0.07 : 0.045) * L);
      const lauf = (s.laengs ? cam.z * 0.6 + s.z * 0.4 : cam.x * 0.6 + s.x * 0.4) * 0.9;
      for (const [o, b, k] of [[0, 0.2, 0.1], [0.3, 0.07, 0.07]] as const) {
        const u = (((lauf + o) % 1.6) + 1.6) % 1.6;
        if (u + b > 1) continue;
        const X = (q: number): number => ax + (bx - ax) * q,
          Z = (q: number): number => az + (bz - az) * q;
        add.scheibe(X(u), Z(u), X(u + b), Z(u + b), y + 0.1, y + s.h - 0.08, 0, 0, 0.55, 0.8, 0.95, k * L * nah);
      }
    }
  }
}

