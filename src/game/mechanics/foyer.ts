// Technik und Licht im Erdgeschoss des Turms: was sich dort dreht, fährt und strahlt. Alles steht als Requisite in der
// Karte (PropDef.role) und ist Kulisse – man läuft hindurch.
//
//   dreh      Drehtür: vier Flügel um eine Achse; sie trudelt, und wer hindurchgeht, nimmt sie mit
//   kabine    Aufzug im gläsernen Schacht: fährt hinauf durch die Decke, kommt wieder herunter und nimmt sein Licht mit
//   planeten  die Planetenuhr unter der Hallendecke: eine Sonne, fünf Bahnen, auf jeder ein Planet
//   brunnen   Lichtbrunnen: eine Fontäne, deren Farbe langsam wandert
//   lauf      Lauflicht um Vordach und Schilder
//   sucher    Suchscheinwerfer vor dem Haus
//   glanz     Lichtkegel eines Strahlers
//
// Von außen: Game ruft update, lights und draw; Scene lässt diese Rollen aus (FOYER). Was sich eine Etage höher bewegt –
// Paternoster, Rohrpost, Ventilatoren, das Luftschiff –, läuft hier mit und steht in kontor.ts;
// was im Grandhotel darüber kreist und schwimmt, in grandhotel.ts, was durch den Hochbahnhof fährt, in bahnhof.ts,
// was im Neonviertel leuchtet, in neon.ts.
import type { PropDef } from '../arena-def';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { clamp, lerp } from '../../core/util';
import { mix3, S_DYING, WHITE } from '../common';
import { Station, STATION } from './bahnhof';
import { drawGrand, GRAND } from './grandhotel';
import { drawKontor, KONTOR, kontorLight } from './kontor';
import { City, NEON } from './neon';

export const FOYER = new Set(['dreh', 'kabine', 'planeten', 'brunnen', 'lauf', 'sucher', 'glanz', ...KONTOR, ...GRAND, ...STATION, ...NEON]);

/** Drehtür: so nah nimmt man sie mit; Tempo im Trudeln und wenn jemand hindurchgeht (Bogenmaß je Sekunde) */
const SPIN_NEAR = 1.5,
  SPIN_IDLE = 0.22,
  SPIN_PUSH = 2.1;
/** Kabine: Tempo (Einheiten je Sekunde), Halt unten und oben (s) */
const CAB_SPEED = 1.35,
  CAB_STOP = 3.2,
  CAB_AWAY = 2.2;
const CAB_LIGHT: RGB = [1, 0.76, 0.4];
/** Planetenuhr: je Bahn Halbmesser (Anteil), Umlauf je Sekunde, Neigung, Größe des Planeten, Farbe seines Scheins */
const ORBITS: [number, number, number, number, RGB][] = [
  [0.3, 0.62, 0.1, 0.24, [1, 0.62, 0.3]],
  [0.46, 0.41, -0.14, 0.32, [0.25, 0.9, 0.85]],
  [0.63, 0.29, 0.12, 0.3, [1, 0.3, 0.24]],
  [0.82, 0.19, -0.08, 0.56, [0.95, 0.75, 0.4]],
  [1, 0.13, 0.1, 0.42, [0.72, 0.4, 1]],
];
const SUN: RGB = [1, 0.74, 0.34],
  BRASS: RGB = [0.72, 0.5, 0.2];
/** die Farben, durch die ein Lichtbrunnen wandert */
const TINTS: RGB[] = [
  [0.12, 0.85, 0.9],
  [0.25, 0.4, 1],
  [0.8, 0.25, 1],
  [1, 0.28, 0.5],
  [1, 0.62, 0.2],
  [0.3, 0.95, 0.5],
];
const FAR = 52;

const tmpL: [number, number, number] = [1, 1, 1];

export class Foyer {
  private props: PropDef[] = [];
  /** Stellung jeder Drehtür */
  private spin = new Map<PropDef, { a: number; v: number }>();

  private readonly station: Station;
  /** was im Neonviertel leuchtet (rettung.ts dreht der Krake am Kai den Strom ab) */
  readonly city: City;

  constructor(private readonly g: Game) {
    this.station = new Station(g);
    this.city = new City(g);
  }

  init(): void {
    this.props = this.g.arena.props.filter((p) => p.role !== undefined && FOYER.has(p.role));
    this.station.init(this.props);
    this.city.init(this.props);
    for (const p of this.props) if (p.role === 'dreh') this.spin.set(p, { a: p.phase ?? 0, v: SPIN_IDLE });
  }

  get on(): boolean {
    return this.props.length > 0;
  }

  update(dt: number): void {
    const g = this.g;
    this.station.update(dt);
    this.city.update(dt);
    for (const [p, s] of this.spin) {
      let push = Math.hypot(p.x - g.x, p.z - g.z) < SPIN_NEAR;
      if (push && s.v < SPIN_IDLE * 2) g.sfx.slide(0.5, true);
      if (!push) push = g.enemies.some((e) => e.state !== S_DYING && Math.abs(e.x - p.x) < 1.3 && Math.abs(e.z - p.z) < 1.3);
      // sie läuft schnell an und trudelt lange aus
      s.v += ((push ? SPIN_PUSH : SPIN_IDLE) - s.v) * Math.min(1, dt * (push ? 7 : 0.9));
      s.a = (s.a + s.v * dt) % 6.2832;
    }
  }

  /** Wie hoch eine Kabine gerade steht (0..h) */
  private cab(p: PropDef, time: number): number {
    const h = p.h ?? 6;
    const ride = h / CAB_SPEED;
    const t = (time + (p.phase ?? 0)) % (2 * ride + CAB_STOP + CAB_AWAY);
    const ease = (k: number): number => k * k * (3 - 2 * k);
    if (t < CAB_STOP) return 0;
    if (t < CAB_STOP + ride) return h * ease((t - CAB_STOP) / ride);
    if (t < CAB_STOP + ride + CAB_AWAY) return h;
    return h * (1 - ease((t - CAB_STOP - ride - CAB_AWAY) / ride));
  }

  /** Farbe eines Lichtbrunnens */
  private tint(p: PropDef, time: number): RGB {
    const t = (time * 0.17 + (p.phase ?? 0)) % TINTS.length;
    const i = Math.floor(t);
    return mix3(TINTS[i], TINTS[(i + 1) % TINTS.length], clamp((t - i) * 1.6 - 0.3, 0, 1));
  }

  /** Bahn i der Planetenuhr: der Ort bei diesem Winkel */
  private orbit(p: PropDef, i: number, a: number): [number, number, number] {
    const [r, , tilt] = ORBITS[i];
    const R = r * p.w;
    return [p.x + Math.cos(a) * R, p.y + Math.sin(a + i * 1.7) * R * tilt, p.z + Math.sin(a) * R];
  }

  lights(r: Renderer, cam: Camera, time: number): void {
    const L = r.lights;
    const on = 1 - 0.9 * this.g.dark;
    for (const p of this.props) {
      const d = Math.hypot(p.x - cam.x, p.z - cam.z);
      if (d > 44 && p.role !== 'gegenzug') continue;
      const k = clamp((44 - d) / 8, 0, 1) * on;
      if (p.role === 'kabine') {
        const y = this.cab(p, time);
        // (oben fährt sie durch die Decke: ihr Licht verschwindet mit ihr)
        const up = clamp(((p.h ?? 6) - y) / 1.4, 0, 1) * k * 0.85;
        if (up > 0.02) L.add(p.x, p.y + y + 0.75, p.z + 0.75, 5.4, CAB_LIGHT[0] * up, CAB_LIGHT[1] * up, CAB_LIGHT[2] * up);
      } else if (p.role === 'planeten') {
        const s = (0.95 + 0.06 * Math.sin(time * 1.7)) * k;
        L.add(p.x, p.y, p.z, 9.5, SUN[0] * s, SUN[1] * s, SUN[2] * s);
        for (let i = 0; i < ORBITS.length; i++) {
          if (i === 0) continue;
          const [x, y, z] = this.orbit(p, i, time * ORBITS[i][1] + i * 2.2);
          const c = ORBITS[i][4];
          L.add(x, y, z, 4.8, c[0] * 0.62 * k, c[1] * 0.62 * k, c[2] * 0.62 * k);
        }
      } else if (p.role === 'brunnen') {
        const c = this.tint(p, time);
        const s = 0.85 * k;
        L.add(p.x, p.y + 0.5, p.z, 4.4, c[0] * s, c[1] * s, c[2] * s);
      } else if (KONTOR.has(p.role!)) kontorLight(r, p, time, k);
      else if (STATION.has(p.role!)) this.station.lights(r, p, 1);
      else if (NEON.has(p.role!)) this.city.lights(r, p, k);
    }
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const L = r.lights;
    const on = 1 - 0.9 * this.g.dark;
    for (const p of this.props) {
      const d = Math.hypot(p.x - cam.x, p.z - cam.z);
      if (d > FAR && !p.far) continue;
      if (KONTOR.has(p.role!)) drawKontor(r, cam, p, time, rx, rz, d);
      else if (GRAND.has(p.role!)) drawGrand(this.g.arena, r, p, time, rx, rz, d);
      else if (STATION.has(p.role!)) this.station.draw(r, cam, p, time, rx, rz, d);
      else if (NEON.has(p.role!)) this.city.draw(r, cam, p, rx, rz, d);
      else if (p.role === 'dreh') {
        // vier Flügel, von der Achse nach außen
        const { a } = this.spin.get(p)!;
        const rect = r.rects.e0fluegel;
        L.sample(p.x, p.y + 0.8, p.z, tmpL, 0.3);
        for (let i = 0; i < 4; i++) {
          const c = Math.cos(a + i * 1.5708),
            s = Math.sin(a + i * 1.5708);
          r.world.wallQuad(rect, p.x + c * 0.03, p.z + s * 0.03, p.x + c * p.w, p.z + s * p.w, p.y, p.y + (p.h ?? 1.5), 0, 0, rect.w, rect.h, tmpL);
        }
      } else if (p.role === 'kabine') this.drawCab(r, cam, p, time);
      else if (p.role === 'planeten') this.drawPlanets(r, cam, p, time, rx, rz);
      else if (p.role === 'brunnen') {
        // ein Strahl und ein Kranz aus Bögen, dazu der Schein im Wasser
        const c = this.tint(p, time);
        const h = (p.h ?? 1.2) * (0.78 + 0.22 * Math.sin(time * 0.9 + (p.phase ?? 0) * 2));
        const far = clamp((FAR - d) / 10, 0, 1) * on;
        const arc = (ax: number, az: number, reach: number, high: number, w: number, k: number): void => {
          let px = p.x,
            py = p.y,
            pz = p.z;
          for (let q = 1; q <= 6; q++) {
            const t = q / 6;
            const x = p.x + ax * reach * t,
              y = p.y + 4 * high * t * (1 - t),
              z = p.z + az * reach * t;
            r.add.beam(px, py, pz, x, y, z, cam.x, cam.y, cam.z, w * (0.7 + 0.8 * t), c[0], c[1], c[2], k * (1 - 0.45 * t));
            px = x;
            py = y;
            pz = z;
          }
        };
        for (let q = 0; q < 4; q++) {
          const y0 = p.y + (h * q) / 4;
          r.add.beam(p.x, y0, p.z, p.x, y0 + h / 4 + 0.02, p.z, cam.x, cam.y, cam.z, 0.075 - q * 0.012, lerp(c[0], 1, 0.4), lerp(c[1], 1, 0.4), lerp(c[2], 1, 0.4), 0.5 * far * (1 - q * 0.16));
        }
        for (let i = 0; i < 8; i++) {
          const a = i * 0.7854 + (p.phase ?? 0);
          arc(Math.cos(a), Math.sin(a), p.w, h * 0.55 * (0.92 + 0.08 * Math.sin(time * 5 + i * 2)), 0.028, 0.34 * far);
        }
        r.add.disc(rx, rz, p.x, p.y + h, p.z, 0.16, 1, 1, 1, 0.3 * far);
        r.add.disc(rx, rz, p.x, p.y + 0.1, p.z, 0.5, c[0], c[1], c[2], 0.22 * far);
        r.add.floorDisc(p.x, p.y + 0.015, p.z, p.w * 1.5, c[0], c[1], c[2], 0.34 * far);
        r.add.ring(p.x, p.y + 0.02, p.z, p.w * (0.4 + 0.9 * ((time * 0.6 + (p.phase ?? 0)) % 1)), 0.8, 0.9, 1, 0.2 * far);
      } else if (p.role === 'lauf' && p.to) {
        // Birnen in einer Reihe: jede vierte brennt hell, und das Muster wandert
        const n = p.frames ?? 8;
        const c = p.tint ?? SUN;
        const step = Math.floor(time * (p.rate ?? 7));
        const far = clamp((FAR + 8 - d) / 12, 0, 1) * on;
        for (let i = 0; i < n; i++) {
          const t = n > 1 ? i / (n - 1) : 0;
          const x = lerp(p.x, p.to[0], t),
            y = lerp(p.y, p.to[1], t),
            z = lerp(p.z, p.to[2], t);
          const lit = (((i - step) % 4) + 4) % 4 === 0;
          r.add.disc(rx, rz, x, y, z, 0.05, 1, lerp(c[1], 1, 0.5), lerp(c[2], 1, 0.4), (lit ? 1 : 0.3) * far);
          r.add.disc(rx, rz, x, y, z, lit ? 0.2 : 0.11, c[0], c[1], c[2], (lit ? 0.42 : 0.14) * far);
        }
      } else if (p.role === 'sucher') {
        const c = p.tint ?? WHITE;
        const ph = p.phase ?? 0;
        const a = ph + 0.75 * Math.sin(time * 0.23 + ph * 2.1),
          e = 1.12 + 0.24 * Math.sin(time * 0.17 + ph);
        const len = p.h ?? 34;
        const ux = Math.cos(a) * Math.cos(e),
          uy = Math.sin(e),
          uz = Math.sin(a) * Math.cos(e);
        const n = 14;
        for (let i = 0; i < n; i++) {
          const t0 = i / n,
            t1 = (i + 1) / n;
          r.add.beam(p.x + ux * len * t0, p.y + uy * len * t0, p.z + uz * len * t0, p.x + ux * len * t1, p.y + uy * len * t1, p.z + uz * len * t1, cam.x, cam.y, cam.z, 0.12 + p.w * t0, c[0], c[1], c[2], 0.17 * (1 - t0) * on);
        }
      } else if (p.role === 'glanz' && p.to) {
        const c = p.tint ?? SUN;
        const far = clamp((FAR - d) / 10, 0, 1) * on * (p.glow ?? 1);
        const n = 10;
        for (let i = 0; i < n; i++) {
          const a = i / n,
            b = (i + 1) / n;
          r.add.beam(lerp(p.x, p.to[0], a), lerp(p.y, p.to[1], a), lerp(p.z, p.to[2], a), lerp(p.x, p.to[0], b), lerp(p.y, p.to[1], b), lerp(p.z, p.to[2], b), cam.x, cam.y, cam.z, 0.08 + p.w * (a + b) * 0.5, c[0], c[1], c[2], 0.13 * far * (1 - a) * (1 - 0.4 * a));
        }
      }
    }
  }

  /** Eine Kabine: hinten die getäfelte Rückwand, vorn der Rahmen mit dem Glas, darüber die Seile – und ihr Gegengewicht. */
  private drawCab(r: Renderer, cam: Camera, p: PropDef, time: number): void {
    const y = p.y + this.cab(p, time);
    const h = p.h ?? 6;
    const top = p.y + h + 1.5;
    const front = r.rects.e0kabine,
      back = r.rects.e0kabinnen,
      wt = r.rects.e0gewicht;
    const hh = (p.w * front.h) / front.w;
    const x0 = p.x - p.w / 2,
      x1 = p.x + p.w / 2;
    const deep = 0.85;
    const glow = 0.85 * (1 - 0.9 * this.g.dark);
    for (const s of [-0.28, 0.28]) r.shadows.beam(p.x + s, y + hh, p.z - deep / 2, p.x + s, top, p.z - deep / 2, cam.x, cam.y, cam.z, 0.018, 0, 0, 0, 0.85);
    // (das Gegengewicht läuft an der Rückwand, immer andersherum)
    const wy = p.y + h - (y - p.y);
    r.lights.sample(p.x, wy + 0.4, p.z - 0.4, tmpL, 0.3);
    r.world.wallQuad(wt, p.x - 0.3, p.z - deep - 0.05, p.x + 0.3, p.z - deep - 0.05, wy, wy + 0.8, 0, 0, wt.w, wt.h, tmpL);
    r.world.wallQuad(back, x0, p.z - deep, x1, p.z - deep, y, y + hh, 0, 0, back.w, back.h, WHITE, WHITE, glow);
    for (const x of [x0, x1]) r.world.wallQuad(back, x, p.z - deep, x, p.z, y, y + hh, 0, 0, back.w * 0.4, back.h, [0.8, 0.8, 0.8], WHITE, glow * 0.7);
    r.world.wallQuad(front, x0, p.z, x1, p.z, y, y + hh, 0, 0, front.w, front.h, WHITE, WHITE, glow * 0.4);
  }

  /** Die Planetenuhr: an einer Messingstange die Sonne, um sie herum geneigte Bahnen aus Draht. */
  private drawPlanets(r: Renderer, cam: Camera, p: PropDef, time: number, rx: number, rz: number): void {
    const L = r.lights;
    const on = 1 - 0.9 * this.g.dark;
    const top = p.y + (p.h ?? 2);
    r.shadows.beam(p.x, p.y + 0.4, p.z, p.x, top, p.z, cam.x, cam.y, cam.z, 0.035, 0, 0, 0, 0.8);
    r.add.beam(p.x, p.y + 0.4, p.z, p.x, top, p.z, cam.x, cam.y, cam.z, 0.02, BRASS[0], BRASS[1], BRASS[2], 0.6 * on);
    const n = 30;
    for (let i = 0; i < ORBITS.length; i++) {
      let [ax, ay, az] = this.orbit(p, i, 0);
      for (let q = 1; q <= n; q++) {
        const [bx, by, bz] = this.orbit(p, i, (q / n) * 6.2832);
        r.add.beam(ax, ay, az, bx, by, bz, cam.x, cam.y, cam.z, 0.016, BRASS[0], BRASS[1], BRASS[2], 0.55 * on);
        ax = bx;
        ay = by;
        az = bz;
      }
      const [x, y, z] = this.orbit(p, i, time * ORBITS[i][1] + i * 2.2);
      const size = ORBITS[i][3],
        c = ORBITS[i][4];
      const rect = r.rects['e0planet' + i];
      const w = size * (rect.w / rect.h);
      L.sample(x, y, z, tmpL, 0.4);
      r.world.billboard(rect, rx, rz, x, y - size / 2, z, w, size, tmpL, WHITE, 1, 0, 0.45 * on);
      r.add.disc(rx, rz, x, y, z, size * 1.1, c[0], c[1], c[2], 0.2 * on);
    }
    // die Sonne: ihr Strahlenkranz dreht sich
    const rect = r.rects['e0sonne' + (Math.floor(time * 2.4) & 1)];
    r.world.billboard(rect, rx, rz, p.x, p.y - 0.62, p.z, 1.24, 1.24, WHITE, WHITE, 1, 0, on);
    r.add.disc(rx, rz, p.x, p.y, p.z, 1.5, SUN[0], SUN[1], SUN[2], 0.3 * on);
    r.add.disc(rx, rz, p.x, p.y, p.z, 3.1, SUN[0], SUN[1] * 0.8, SUN[2] * 0.6, 0.1 * on);
  }
}
