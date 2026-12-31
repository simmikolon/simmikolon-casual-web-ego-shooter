// Die Kulisse: was in der Arena lebt und sich regt, ohne mitzukämpfen. Requisiten (Wimpel,
// Schilder, Dampf und Dunst, Lichtschächte) und Lichterketten; dazu Raben, Glutechsen, die Schädel
// und der Organist, die ihre eigenen Dateien haben.
//
// Wind und Böe (Game.windA, gust) teilt sie mit dem Funkenflug. Game ruft sie nur, wo die Arena
// eine Kulisse hat (A.hasScene) – bis auf init.
import { Gaffer } from './gaffer';
import { Newts } from './newts';
import { Orgel } from './orgel';
import { Yard } from './yard';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { clamp, lerp } from '../../core/util';
import { mix3, WHITE } from '../common';

const tmpL: [number, number, number] = [1, 1, 1];

/** Requisiten, die weiter weg sind, zeichnet die Arena nicht (außer denen, die man von weitem sehen soll) */
const PROP_FAR = 46;
/** Lichterketten und Dampf blenden mit dem Abstand aus */
const STRING_FAR = 34;
/** Dampf, der aus Ritzen steigt, und kalter Dunst über dem Boden */
const STEAM: RGB = [0.62, 0.68, 0.8],
  MIST: RGB = [0.4, 0.72, 0.85];
/** So viele Lagen hat ein Schacht aus Mondlicht */
const MOND_LAGEN = 9;
/** Wasser, das von Traufen und Brunnenrändern tropft */
const DRIP: RGB = [0.45, 0.72, 1];
/** so färbt sich ein Lichtschacht unter dem Blutmond */
const SHAFT_BLOOD: RGB = [1, 0.22, 0.16];

export class Scene {
  /** Raben und Ringe im Wasser (Klosterhof) */
  private readonly yard: Yard;
  private readonly newts: Newts;
  /** Was im Beinhaus nicht stillhält */
  private readonly gaffer: Gaffer;
  private readonly orgel: Orgel;

  constructor(private readonly g: Game) {
    this.yard = new Yard(g);
    this.newts = new Newts(g);
    this.gaffer = new Gaffer(g);
    this.orgel = new Orgel(g);
  }

  /** Stellt auf, was in der Arena lebt. */
  init(): void {
    this.yard.init();
    this.newts.init();
    this.gaffer.init();
    this.orgel.init();
  }

  update(dt: number): void {
    this.yard.update(dt);
    this.newts.update(dt);
    this.gaffer.update(dt);
    this.orgel.update(dt);
  }

  /**
   * Die Kulisse: Requisiten (Wimpel, Schilder, Ketten ...) und Lichterketten.
   */
  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const g = this.g;
    const A = g.arena;
    const L = r.lights;
    const dk = g.dark;
    const gust = A.hasEmbers ? g.gust : 0.3;
    const wx = Math.cos(g.windA),
      wz = Math.sin(g.windA);
    for (const p of A.props) {
      const dx = p.x - cam.x,
        dz = p.z - cam.z;
      const d2 = dx * dx + dz * dz;
      if (!p.far && d2 > PROP_FAR * PROP_FAR) continue;
      const near = d2 < STRING_FAR * STRING_FAR ? clamp((STRING_FAR - Math.sqrt(d2)) / 6, 0, 1) : 0;
      if (p.role === 'shaft') {
        // Lichtschacht: eine Säule aus Schein (in der Hölle steigt sie über dem Altar in die schwarze Sonne), zur Mitte hin heller
        const base = p.tint ?? WHITE;
        const c = g.moon > 0.004 ? mix3(base, SHAFT_BLOOD, g.moon) : base;
        const k = (0.8 + 0.2 * Math.sin(time * 0.7)) * (1 - 0.5 * dk) * (p.glow ?? 1);
        const hh = p.h ?? 4;
        // (steht nach dem Sieg das Tor auf dem Altar, beginnt sie erst über ihm)
        const y0 = g.rules.won && Math.hypot(p.x - g.altar.x, p.z - g.altar.z) < 1 ? p.y + 3.4 : p.y;
        r.add.beam(p.x, y0, p.z, p.x, p.y + hh, p.z, cam.x, cam.y, cam.z, p.w, c[0], c[1], c[2], 0.05 * k);
        r.add.beam(p.x, y0, p.z, p.x, p.y + hh, p.z, cam.x, cam.y, cam.z, p.w * 0.56, c[0], c[1], c[2], 0.045 * k);
        r.add.beam(p.x, y0, p.z, p.x, p.y + hh, p.z, cam.x, cam.y, cam.z, p.w * 0.24, c[0], c[1], c[2], 0.06 * k);
        r.add.floorDisc(p.x, p.y + 0.02, p.z, p.w * 1.15, c[0], c[1], c[2], 0.1 * k);
        continue;
      }
      if (p.role === 'mond') {
        // Mondlicht: viele dünne Lagen übereinander, darum hat es keinen Rand; oben schmaler, vom Mond im Norden her geneigt
        const c = p.tint ?? WHITE;
        const k = (0.85 + 0.15 * Math.sin(time * 0.5 + p.x)) * (1 - 0.8 * dk) * (1 - 0.5 * g.moon) * clamp((Math.sqrt(d2) - 0.6) / 2.5, 0.1, 1);
        const hh = p.h ?? 8;
        for (let i = 1; i <= MOND_LAGEN; i++) {
          const w = p.w * (i / MOND_LAGEN) ** 0.8;
          r.add.beam(p.x, p.y, p.z, p.x, p.y + hh, p.z - hh * 0.16, cam.x, cam.y, cam.z, w, c[0], c[1], c[2], 0.017 * k, w * 0.62);
        }
        r.add.floorDisc(p.x, p.y + 0.02, p.z, p.w * 1.25, c[0], c[1], c[2], 0.12 * k);
        for (let i = 0; near > 0 && i < 7; i++) {
          const t = (time * 0.045 + i * 0.143 + p.x * 0.31) % 1,
            a = i * 2.4 + time * 0.21;
          r.add.disc(rx, rz, p.x + Math.cos(a) * p.w * 0.6, p.y + 0.2 + t * 2.8, p.z + Math.sin(a * 1.3) * p.w * 0.6, 0.022, c[0], c[1], c[2], 0.75 * Math.sin(t * Math.PI) * near * k);
        }
        continue;
      }
      if (p.emit === 'fume') {
        // Schwefeldampf: dunkle Schwaden über einem Schlund, in dem es glimmt
        if (near > 0) {
          const fy = A.surfaceAt(p.x, p.z);
          for (let i = 0; i < 5; i++) {
            const t = (time * 0.3 + i / 5 + p.x * 0.37) % 1;
            const fade = Math.min(1, t * 5) * (1 - t) * near;
            const dr = t * t * 2.4 * (0.4 + gust);
            r.shadows.disc(rx, rz, p.x + wx * dr + Math.sin(time * 1.1 + i * 2.1 + p.z) * 0.1, fy + 0.25 + t * 2.4, p.z + wz * dr, 0.22 + 0.6 * t, 0, 0, 0, 0.36 * fade);
          }
          r.add.floorDisc(p.x, fy + 0.03, p.z, 0.6, 1, 0.34, 0.06, 0.2 * near * (0.8 + 0.2 * Math.sin(time * 3.1 + p.x)));
        }
        continue;
      }
      if (p.emit === 'drip') {
        // ein Tropfen löst sich, fällt und zieht unten einen Ring (`rate` = Tropfen je Sekunde)
        if (near > 0) {
          const fy = A.surfaceAt(p.x, p.z);
          const t = time * (p.rate ?? 0.6) + (p.phase ?? 0);
          const age = (t - Math.floor(t)) / (p.rate ?? 0.6);
          const fall = Math.sqrt((2 * (p.y - fy)) / 7);
          const y = p.y - 3.5 * age * age;
          if (age < fall) r.add.beam(p.x, y + 0.03 + age * 0.12, p.z, p.x, y, p.z, cam.x, cam.y, cam.z, 0.016, DRIP[0], DRIP[1], DRIP[2], 0.9 * near);
          else if (age - fall < 0.7) {
            const k = (age - fall) / 0.7;
            r.add.ring(p.x, fy + 0.02, p.z, 0.05 + 0.34 * k, DRIP[0], DRIP[1], DRIP[2], 0.55 * (1 - k) * near);
          }
        }
        continue;
      }
      if (p.emit && near > 0) {
        // Dampf und Dunst: weiche Schwaden, die aufsteigen und verwehen
        const steam = p.emit === 'steam';
        const c = steam ? STEAM : MIST;
        const n = steam ? 6 : 4;
        for (let i = 0; i < n; i++) {
          const t = (time * (steam ? 0.42 : 0.2) + i / n + p.x * 0.37) % 1;
          const fade = Math.min(1, t * 5) * (1 - t) * near * (1 - 0.6 * dk);
          const wob = Math.sin(time * 1.3 + i * 2.1 + p.z);
          if (steam) {
            const dr = t * t * 1.8 * (0.4 + gust);
            r.add.disc(rx, rz, p.x + wx * dr + wob * 0.08, p.y + t * 1.7, p.z + wz * dr, 0.12 + 0.42 * t, c[0], c[1], c[2], 0.2 * fade);
          } else r.add.disc(rx, rz, p.x + Math.cos(i * 2.4 + p.x) * 0.5 + wob * 0.15, p.y + 0.1 + t * 0.7, p.z + Math.sin(i * 2.4 + p.x) * 0.5, 0.35 + 0.35 * t, c[0], c[1], c[2], 0.09 * fade);
        }
      }
      if (!p.sprite) continue;
      let name = p.sprite;
      const glow = p.glow ?? 0;
      if (p.frames) {
        const rate = (p.rate ?? 4) * (p.wind ? 0.45 + 1.5 * gust : 1);
        name += Math.floor(time * rate + (p.phase ?? 0)) % p.frames;
      }
      const d = Math.sqrt(d2);
      const rect = r.prop(name, d, p.w);
      if (!rect) continue;
      const tint = p.tint ?? WHITE;
      const hh = p.h ?? (p.w * rect.h) / rect.w;
      const y0 = p.hang ? p.y - hh : p.y;
      if (p.flat) {
        L.sample(p.x, p.y + 0.2, p.z, tmpL, 0.3);
        r.decals.floorQuad(rect, p.x, p.y, p.z, p.w, p.rot ?? 0, tmpL, tint, 1, glow);
      } else if (p.face) {
        const [fx, fz] = p.face;
        // die Vorderseite zeigt nach (-fz, fx); wer dahinter steht, sieht sie gespiegelt
        const behind = dx * fz - dz * fx < 0;
        const s = 0.5 * p.w;
        const e = behind ? -0.4 : 0.4;
        L.sample(p.x - fz * e, y0 + hh * 0.5, p.z + fx * e, tmpL, 0.3);
        r.world.wallQuad(rect, p.x - fx * s, p.z - fz * s, p.x + fx * s, p.z + fz * s, y0, y0 + hh, 0, 0, rect.w, rect.h, tmpL, tint, glow);
      } else {
        L.sample(p.x, y0 + hh * 0.5, p.z, tmpL, 0.3);
        r.world.billboard(rect, rx, rz, p.x, y0, p.z, p.w, hh, tmpL, tint, 1, 0, glow);
      }
    }

    // ---- Lichterketten: sie hängen durch und schaukeln im Wind; jede Birne hat ihren Hof
    for (const s of A.strings) {
      const d = Math.hypot((s.ax + s.bx) * 0.5 - cam.x, (s.az + s.bz) * 0.5 - cam.z);
      if (d > STRING_FAR + 8) continue;
      const fade = clamp((STRING_FAR + 8 - d) / 6, 0, 1) * (1 - 0.85 * dk);
      const sway = 0.05 + 0.12 * gust;
      let px = s.ax,
        py = s.ay,
        pz = s.az;
      for (let i = 0; i <= s.bulbs; i++) {
        // die Birnen sitzen zwischen den Enden; das Kabel läuft von Birne zu Birne
        const t = i < s.bulbs ? (i + 0.5) / s.bulbs : 1;
        const hang = 4 * t * (1 - t);
        const sw = Math.sin(time * 1.1 + s.ax + t * 2.5) * sway * hang;
        const x = lerp(s.ax, s.bx, t) + wz * sw,
          y = lerp(s.ay, s.by, t) - s.sag * hang,
          z = lerp(s.az, s.bz, t) - wx * sw;
        r.shadows.beam(px, py, pz, x, y, z, cam.x, cam.y, cam.z, 0.012, 0, 0, 0, 0.5);
        px = x;
        py = y;
        pz = z;
        if (i === s.bulbs) break;
        const c = s.cols[i % s.cols.length];
        const k = (0.75 + 0.25 * Math.sin(time * 2.7 + i * 1.9 + s.bx)) * fade;
        r.add.disc(rx, rz, x, y - 0.06, z, 0.085, c[0], c[1], c[2], k);
        r.add.disc(rx, rz, x, y - 0.06, z, 0.36, c[0], c[1], c[2], 0.22 * k);
      }
    }

    this.yard.draw(r, cam, time, rx, rz);
    this.newts.draw(r, cam, time, rx, rz);
    this.gaffer.draw(r, cam, rx, rz);
    this.orgel.draw(r, cam, time, rx, rz);
  }
}
