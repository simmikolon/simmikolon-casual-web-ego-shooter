// Das Schwimmbecken im Turm und sein Ventil (ArenaDef.pool, LockDef.valve): nach der Welle, die das Schloss nennt, dreht man
// im Maschinenraum am Handrad, bis das Becken leer ist. Solange man davorsteht, sinkt der Spiegel – wer weggeht, findet es
// vor, wie er es verlassen hat. Der Lärm lockt Störenfriede an. Das letzte Viertel läuft von selbst ab, mit einem Strudel
// über dem Abfluss; dann gibt update() das Schloss zurück, und der Turm (tower.ts) öffnet, was am Grund liegt.
//
// Wie das Wasser aussieht, steht im Shader (POOL in gfx/shaders.ts); wer hineindarf, in der Arena (setPool).
import type { ValveDef } from '../arena-def';
import type { Game } from '../game';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import { lerp, rand } from '../../core/util';
import { INTRO_TIME, WHITE } from '../common';
import type { EType } from '../data/enemies';
import type { Lock } from './tower';

/** so nah muss man am Handrad stehen; in diesem Abstand rücken Störenfriede an (s) */
const NEAR = 1.35,
  RAID = 1.6;
/** ab diesem Anteil läuft das Wasser allein ab – und so lange (s) dauert der Rest */
export const FREE = 0.72;
const REST = 3.2;
/** so oft dreht sich das Handrad, bis das Ventil offen ist */
const TURNS = 5;
export const AQUA: RGB = [0.3, 0.95, 1];
const DONE: RGB = [0.3, 1, 0.5],
  ALARM: RGB = [1, 0.16, 0.1],
  SPRAY: RGB = [0.75, 0.97, 1];
const tmpL: [number, number, number] = [1, 1, 1];

export class Basin {
  /** Das Ventil wartet auf jemanden: zu welchem Schloss es gehört, und wie weit das Becken leer ist (0..1) */
  work: { lock: Lock; def: ValveDef; k: number; busy: boolean; raid: EType[]; raidT: number } | null = null;
  /** Stellung des Handrads (Bogenmaß) */
  private turn = 0;
  private gurgleT = 0;

  constructor(
    private readonly g: Game,
    private readonly entry: () => { x: number; z: number } | null,
  ) {}

  start(lock: Lock): void {
    const g = this.g;
    const def = lock.def.valve!;
    this.work = { lock, def, k: 0, busy: false, raid: [...def.raid], raidT: 0.8 };
    g.bannerSub = 'UNTER DEM WASSER LIEGT EINE TÜR - LASS DAS BECKEN AB';
    g.bannerSubCol = AQUA;
    g.introQueue.push({ title: 'DAS VENTIL', tip: 'BEIM MASCHINENRAUM: BLEIB AM HANDRAD, BIS DAS BECKEN LEER IST', col: AQUA, time: INTRO_TIME * 1.2 });
  }

  /** Für Sichtprüfungen: das Becken ist leer. */
  empty(): void {
    const p = this.g.arena.def.pool;
    if (p) this.g.arena.setPool(p.floor);
  }

  /** Jedes Bild. Gibt das Schloss zurück, sobald das Becken leer ist. */
  update(dt: number): Lock | null {
    const u = this.work;
    if (!u) return null;
    const g = this.g;
    const A = g.arena;
    const p = A.def.pool!;
    const loose = u.k >= FREE;
    const near = !loose && Math.hypot(u.def.x - g.x, u.def.z - g.z) < NEAR;
    if (near !== u.busy) {
      u.busy = near;
      if (near) g.sfx.slide(0.8, true);
    }
    if (near || loose) {
      const step = Math.floor(u.k * 10);
      u.k += loose ? ((1 - FREE) * dt) / REST : dt / u.def.time;
      if (near) this.turn += (dt / u.def.time) * TURNS * 6.2832;
      if (Math.floor(u.k * 10) > step && u.k < 1) near ? g.sfx.breaker(step >> 1) : g.sfx.splash(0.6);
      this.gurgleT -= dt;
      if (this.gurgleT <= 0) {
        this.gurgleT = loose ? 0.5 : 1.1;
        g.sfx.drown();
      }
      // Dampf und Tropfen aus der Stopfbuchse, und Gischt, wo das Wasser abläuft
      const w = u.def.wheel;
      if (near && Math.random() < dt * 18) g.parts.spawn(w.x + rand(-0.4, 0.4), w.y + rand(-0.3, 0.4), w.z + rand(-0.4, 0.4), rand(-0.8, 0.8), rand(0.2, 1.4), rand(-0.8, 0.8), rand(0.25, 0.5), 0.03, SPRAY, 7, 1);
      if (Math.random() < dt * 30) g.parts.spawn(u.def.drain.x + rand(-0.7, 0.7), A.poolY, u.def.drain.z + rand(-0.7, 0.7), rand(-0.6, 0.6), rand(0.6, 2), rand(-0.6, 0.6), rand(0.3, 0.6), 0.035, SPRAY, 7, 1);
      if (loose) g.shake = Math.max(g.shake, 0.16);
      A.setPool(lerp(p.y, p.floor, Math.min(1, u.k)));
      if (loose && u.k - ((1 - FREE) * dt) / REST < FREE + 1e-6) {
        g.popup = 'DAS VENTIL IST OFFEN';
        g.popupCol = AQUA;
        g.popupT = 2;
        g.sfx.floodRise();
      }
    }
    // der Lärm lockt sie an: sie kommen auch, wenn man wieder weggeht
    if (u.k > 0 && u.raid.length) {
      u.raidT -= dt;
      if (u.raidT <= 0) {
        if (u.raid.length === u.def.raid.length) {
          g.popup = 'SIE HABEN DICH GEHÖRT!';
          g.popupCol = ALARM;
          g.popupT = 1.8;
        }
        const at = this.entry();
        if (at) g.brood.spawn(u.raid.shift()!, at.x, at.z);
        u.raidT = RAID;
      }
    }
    if (u.k < 1) return null;
    this.work = null;
    this.empty();
    return u.lock;
  }

  lights(L: LightSet, time: number): void {
    const u = this.work;
    if (!u) return;
    const w = u.busy ? 0.5 : 0.42 + 0.2 * Math.sin(time * 5);
    const y = this.g.arena.groundAt(u.def.x, u.def.z);
    L.add(u.def.x, y + 1, u.def.z, 5, AQUA[0] * w, AQUA[1] * w, AQUA[2] * w);
  }

  /** Das Handrad – es steht immer da –, davor der Kreis, der sich füllt; über dem Abfluss der Strudel. */
  draw(r: Renderer, time: number, rx: number, rz: number): void {
    const g = this.g;
    const def = this.g.arena.def.tower?.locks?.find((l) => l.valve)?.valve;
    if (!def) return;
    const w = def.wheel;
    if (Math.hypot(w.x - g.x, w.z - g.z) < 30) {
      // (das Rad dreht sich in Rasten zu einem Sechzehntel; seine Speichen wiederholen sich nach einem Fünftel)
      const rect = r.rects['e2rad' + (Math.floor((this.turn / 6.2832) * 20) & 3)];
      const h = w.w / 2;
      r.lights.sample(w.x, w.y, w.z, tmpL, 0.4);
      r.world.wallQuad(rect, w.x - w.face[0] * h, w.z - w.face[1] * h, w.x + w.face[0] * h, w.z + w.face[1] * h, w.y - h, w.y + h, 0, 0, rect.w, rect.h, tmpL, WHITE, 0.1);
    }
    const u = this.work;
    if (!u) return;
    const A = g.arena;
    const y0 = A.groundAt(def.x, def.z);
    if (u.k < FREE) {
      r.add.floorDisc(def.x, y0 + 0.03, def.z, NEAR, AQUA[0], AQUA[1], AQUA[2], u.busy ? 0.2 : 0.12 + 0.06 * Math.sin(time * 5));
      r.add.ring(def.x, y0 + 0.035, def.z, NEAR * (0.7 + 0.3 * ((time * 0.7) % 1)), AQUA[0], AQUA[1], AQUA[2], 0.5 * (1 - ((time * 0.7) % 1)));
      if (u.k > 0) r.add.floorDisc(def.x, y0 + 0.04, def.z, NEAR * Math.sqrt(u.k / FREE), DONE[0], DONE[1], DONE[2], 0.3);
      r.world.billboard(r.rects['twziel' + (Math.floor(time * 3) & 1)], rx, rz, def.x, y0 + 1.16 + 0.05 * Math.sin(time * 3.2), def.z, 0.36, 0.36, WHITE, AQUA, 1, 0, 1);
    }
    if (u.busy || u.k >= FREE) {
      const s = 0.9 + 0.5 * u.k;
      for (let i = 0; i < 3; i++) {
        const t = (time * 1.4 + i / 3) % 1;
        r.add.ring(def.drain.x, A.poolY + 0.02, def.drain.z, s * 1.8 * (1 - t) + 0.12, SPRAY[0], SPRAY[1], SPRAY[2], 0.42 * t);
      }
    }
  }
}
