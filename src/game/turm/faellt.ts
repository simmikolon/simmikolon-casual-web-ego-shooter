// Was über den Köpfen hängt und nicht mehr lange: Kronleuchter und die Glocke der Kapelle. Schüsse, die an ihnen enden oder unter ihnen hindurchgehen,
// lassen sie klirren und schwingen; nach ein paar davon (oder einer Explosion) reißt die Kette. Dann bleibt ein Augenblick, in dem ihr Schatten auf
// dem Boden wächst, und was darunter steht, steht dort nicht mehr. Ihr Licht geht mit ihnen aus; liegen bleibt, was unten ankam.
//
// Wo etwas hängt, sagt die Etage (TurmDef.haengt); Schüsse und Explosionen meldet der Turm.
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { klirr, schlaegt, zupft } from '../../klang/turm';
import { PLAYER_R, WHITE } from '../common';
import type { Game } from '../game';
import type { Haengt } from './plan';

interface Art {
  sprite: string;
  liegt: string;
  /** so viel breiter liegt es, als es hing */
  breit: number;
  /** Treffer, die es hält; wie nah (Schritte) ein Schuss vorbeigehen muss */
  haelt: number;
  nah: number;
  /** so weit schlägt es ein, je Schritt Breite, so viel nimmt es der Brut – und dem Spieler */
  weite: number;
  brut: number;
  selbst: number;
  licht: RGB;
  splitter: RGB;
}
const ARTEN: Record<Haengt['art'], Art> = {
  luester: { sprite: 'tu_luester', liegt: 'tu_luester_liegt', breit: 1.05, haelt: 6, nah: 0.7, weite: 0.62, brut: 16, selbst: 22, licht: [1, 0.68, 0.34], splitter: [1, 0.9, 0.66] },
  glocke: { sprite: 'tu_glocke', liegt: 'tu_glocke_liegt', breit: 1.2, haelt: 9, nah: 0.95, weite: 1.1, brut: 34, selbst: 34, licht: [0, 0, 0], splitter: [0.8, 0.62, 0.3] },
};
/** So lange (s) knirscht die Kette, ehe sie reißt – und so schnell fällt es dann */
const REISST = 0.55,
  FALL = 15;
const WARN: RGB = [1, 0.72, 0.26];
const tmpL: [number, number, number] = [1, 1, 1];

interface Ding extends Haengt {
  haelt: number;
  /** Ausschlag und Zeit seit dem letzten Stoß */
  schwung: number;
  t: number;
  /** Zeit bis zum Riss (-1: hängt fest) */
  reisst: number;
  /** so tief ist es schon gefallen, so schnell */
  tief: number;
  v: number;
  unten: boolean;
}

export class Faellt {
  readonly list: Ding[];
  /** so viele liegen schon (für den Funk und die Auswertung) */
  gefallen = 0;
  private leise = 0;

  constructor(
    private readonly g: Game,
    def: readonly Haengt[],
  ) {
    this.list = def.map((h) => ({ ...h, haelt: ARTEN[h.art].haelt, schwung: 0.1, t: h.x, reisst: -1, tief: 0, v: 0, unten: false }));
  }

  schuss(ax: number, az: number, bx: number, bz: number): void {
    const dx = bx - ax,
      dz = bz - az,
      l2 = dx * dx + dz * dz || 1;
    for (const h of this.list) {
      if (h.reisst >= 0) continue;
      // (wer genau darunter steht, trifft es nicht)
      const t = Math.max(0, Math.min(1, ((h.x - ax) * dx + (h.z - az) * dz) / l2));
      if (Math.hypot(h.x - ax, h.z - az) > 1.6 && Math.hypot(ax + dx * t - h.x, az + dz * t - h.z) < ARTEN[h.art].nah) this.stoss(h, 1);
    }
  }
  druckwelle(x: number, z: number, R: number): void {
    for (const h of this.list) if (h.reisst < 0 && Math.hypot(h.x - x, h.z - z) < R + 0.5) this.stoss(h, 4);
  }

  private stoss(h: Ding, n: number): void {
    const { g } = this;
    h.haelt -= n;
    h.schwung = Math.min(1, h.schwung + 0.28 * n);
    const glocke = h.art === 'glocke';
    for (let i = 0; i < 4; i++) g.parts.spawn(h.x + rand(-0.4, 0.4) * h.w, h.y - h.w * 0.6, h.z + rand(-0.4, 0.4) * h.w, rand(-0.4, 0.4), 0, rand(-0.4, 0.4), 1, 0.026, ARTEN[h.art].splitter, 7, 0.9);
    if (this.leise <= 0) {
      this.leise = glocke ? 0.4 : 0.12;
      if (glocke) g.sfx.play(schlaegt, g.volAt(h.x, h.z) * 0.6);
      else g.sfx.play(zupft, g.volAt(h.x, h.z));
    }
    if (h.haelt <= 0) h.reisst = REISST;
  }

  private schlaegtAuf(h: Ding): void {
    const { g } = this;
    const a = ARTEN[h.art],
      R = h.w * a.weite,
      y = g.arena.groundAt(h.x, h.z);
    h.unten = true;
    this.gefallen++;
    for (const e of [...g.enemies]) {
      const dx = e.x - h.x,
        dz = e.z - h.z,
        d = Math.hypot(dx, dz);
      if (!g.solidFoe(e) || d > R + e.def.radius) continue;
      if (e.type !== 'lord') (e.kx += (dx / (d || 1)) * 5), (e.kz += (dz / (d || 1)) * 5);
      g.damage(e, a.brut * g.turm!.jaeger.mal(e, 'eisen'), 0, 0, e.x, e.y + e.def.h * 0.7, e.z, true, true);
    }
    const d = Math.hypot(g.x - h.x, g.z - h.z) - PLAYER_R;
    if (d < R) g.hurt(a.selbst * (d < R * 0.5 ? 1 : 0.5), h.x, h.z, h.art);
    g.shake = Math.max(g.shake, h.art === 'glocke' ? 0.9 : 0.5);
    const v = g.volAt(h.x, h.z);
    for (let i = 0; i < 60; i++) {
      const w = rand(0, 6.283),
        s = rand(1, 6);
      g.parts.spawn(h.x + Math.cos(w) * rand(0, R * 0.7), y + rand(0.1, 0.5), h.z + Math.sin(w) * rand(0, R * 0.7), Math.cos(w) * s, rand(0.6, 3.6), Math.sin(w) * s, rand(0.5, 1.2), rand(0.02, 0.05), a.splitter, 9, i % 3 ? 0.4 : 1);
    }
    for (let i = 0; i < 18; i++) g.parts.spawn(h.x + rand(-R, R), y + 0.1, h.z + rand(-R, R), rand(-1, 1), rand(0.3, 1.2), rand(-1, 1), rand(0.8, 1.6), 0.06, [0.32, 0.3, 0.3], -0.1, 0.1);
    g.sootMark(h.x, h.z, R * 1.3, [0.1, 0.09, 0.08]);
    g.sfx.play(klirr, v);
    if (h.art === 'glocke') g.sfx.play(schlaegt, v * 1.5);
  }

  update(dt: number): void {
    this.leise -= dt;
    for (const h of this.list) {
      h.t += dt;
      h.schwung = Math.max(0.1, h.schwung - dt * 0.3);
      if (h.unten || h.reisst < 0) continue;
      if (h.reisst > 0) {
        h.reisst = Math.max(0, h.reisst - dt);
        h.schwung = 1;
        this.g.parts.spawn(h.x + rand(-0.1, 0.1), h.y - 0.1, h.z + rand(-0.1, 0.1), rand(-1, 1), rand(-1, 0), rand(-1, 1), 0.5, 0.03, WARN, 6, 1);
        continue;
      }
      h.v += FALL * dt;
      h.tief += h.v * dt;
      if (h.tief >= h.y - h.w * 0.55) this.schlaegtAuf(h);
    }
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    for (const h of this.list) {
      const d = Math.hypot(h.x - cam.x, h.z - cam.z);
      if (d > 36) continue;
      const a = ARTEN[h.art];
      const y0 = this.g.arena.groundAt(h.x, h.z);
      if (h.unten) {
        const rect = r.prop(a.liegt, d, h.w * a.breit);
        if (!rect) continue;
        r.lights.sample(h.x, y0 + 0.4, h.z, tmpL, 0.3);
        r.shadows.floorDisc(h.x, y0 + 0.012, h.z, h.w * 0.5, 0, 0, 0, 0.55);
        r.world.billboard(rect, rx, rz, h.x, y0, h.z, h.w * a.breit, (h.w * a.breit * rect.h) / rect.w, tmpL);
        continue;
      }
      if (h.reisst >= 0) {
        // der Schatten wächst, sein Rand glüht: weg hier
        const R = h.w * a.weite,
          k = 0.6 + 0.4 * Math.sin(time * 24);
        r.shadows.floorDisc(h.x, y0 + 0.014, h.z, R, 0, 0, 0, 0.7);
        r.add.floorDisc(h.x, y0 + 0.02, h.z, R, WARN[0], WARN[1], WARN[2], 0.3 * k);
      }
      const rect = r.prop(a.sprite, d, h.w);
      if (!rect) continue;
      const aus = Math.sin(h.t * 2.1) * h.schwung * 0.16,
        hoch = (h.w * rect.h) / rect.w,
        y = h.y - h.tief - hoch;
      r.lights.sample(h.x, y + hoch * 0.5, h.z, tmpL, 0.34);
      // (ein Leuchter steht in seinem eigenen Licht)
      if (a.licht[0]) for (let c = 0; c < 3; c++) tmpL[c] = Math.max(tmpL[c] * 0.4, [0.95, 0.84, 0.64][c]);
      r.world.billboard(rect, rx, rz, h.x + rx * aus, y, h.z + rz * aus, h.w, hoch, tmpL);
      if (a.licht[0]) {
        const k = (0.92 + 0.08 * Math.sin(time * 9 + h.x)) * (1 - 0.95 * this.g.dark);
        r.lights.add(h.x + rx * aus, y + hoch * 0.2, h.z + rz * aus, 4 + h.w * 2.2, a.licht[0] * k, a.licht[1] * k, a.licht[2] * k);
      }
    }
  }
}
