// Das Wetter der Totenuhr: Es ist die letzte Nacht im Herbst, und mit jeder Stunde schlägt sie um. Erst steht der Mond in schwarzen
// Wolkenfetzen, dann kriecht Nebel in den Hof, es regnet, ein Gewitter steht über dem Turm (der Tod darauf leuchtet im Blitz auf),
// ein Sturm reißt das Laub von den Galgenbäumen – und zur zwölften Stunde ist es klar und still. Nichts davon tut jemandem
// weh; es verändert, wie weit man sieht und was man hört.
//
// Watch (watch.ts) ruft update, theme und draw; den Regen selbst zeichnet rain.ts, den Klang setzt app/ambience.ts.
import type { Game } from '../game';
import type { Camera, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, damp, mulberry32, rand } from '../../core/util';
import { mix3, WHITE } from '../common';

/** Eine Stunde: Regen, Wolken, Böe, Nebel (0..1), Blitze (so oft) und wie viel Laub fliegt */
interface Hour {
  rain: number;
  cloud: number;
  gust: number;
  fog: number;
  bolts: number;
  leaves: number;
}
const hour = (rain: number, cloud: number, gust: number, fog: number, bolts: number, leaves: number): Hour => ({ rain, cloud, gust, fog, bolts, leaves });
/** Vor der ersten Welle, dann die Stunden eins bis zwölf */
const HOURS: Hour[] = [
  hour(0, 0.34, 0.12, 0.15, 0, 0.45),
  hour(0, 0.36, 0.15, 0.15, 0, 0.45),
  hour(0, 0.46, 0.3, 0.3, 0, 0.7),
  hour(0, 0.5, 0, 1, 0, 0.3),
  hour(0, 0.56, 0, 0.9, 0, 0.3),
  hour(0.4, 0.74, 0.2, 0.5, 0, 0.4),
  hour(0.85, 0.86, 0.4, 0.3, 0.25, 0.3),
  hour(1, 1, 0.8, 0.2, 1, 0.4),
  hour(1, 1, 1, 0.2, 1.3, 0.4),
  hour(0, 0.62, 1.15, 0, 0.2, 2),
  hour(0, 0.56, 0.7, 0.75, 0, 1.4),
  hour(0, 0.42, 0.2, 0.3, 0, 0.6),
  hour(0, 0.24, 0.05, 0, 0, 0.35),
];

/** Laub: ein Kasten um die Kamera */
const N = 120,
  REACH = 12,
  HIGH = 7.5;
const LEAVES = ((): Float32Array => {
  const rng = mulberry32(6211);
  return Float32Array.from({ length: N * 5 }, () => rng());
})();
/** Nebelbänke um die Kamera */
const BANKS = 16,
  BANK_R = 11;
/** Unter dem Blutmond */
const BLOOD_CLOUD: RGB = [0.13, 0.008, 0.016],
  BLOOD_FLASH: RGB = [1, 0.4, 0.34];
const FOG: RGB = [0.05, 0.075, 0.165];

const tmpL: [number, number, number] = [1, 1, 1];

export class Autumn {
  /** das Wetter jetzt: es gleitet zu dem der Stunde */
  readonly now: Hour = { ...HOURS[0] };
  /** 0..1: Wetterleuchten */
  flash = 0;
  private flashDir = 0;
  private flicker: { t: number; v: number }[] = [];
  private boltT = 8;
  private thunder: { t: number; vol: number }[] = [];
  private fresh = true;

  constructor(private readonly g: Game) {}

  update(dt: number): void {
    const { g } = this;
    const want = HOURS[clamp(g.wave, 0, HOURS.length - 1)];
    for (const k of Object.keys(want) as (keyof Hour)[]) this.now[k] = this.fresh ? want[k] : damp(this.now[k], want[k], 0.35, dt);
    this.fresh = false;
    // ---- Wind: Böen, die an- und abschwellen
    const t = g.time;
    g.gust = clamp(0.16 + 0.1 * Math.sin(t * 0.33) + this.now.gust * (0.62 + 0.26 * Math.sin(t * 0.71) + 0.2 * Math.sin(t * 1.63 + 1.3)), 0.04, 1.3);
    g.windA = 2.5 + 0.5 * Math.sin(t * 0.05) + 0.2 * Math.sin(t * 0.17 + 2);
    const ws = 0.25 + 5 * g.gust;
    g.driftX += Math.cos(g.windA) * ws * dt;
    g.driftZ += Math.sin(g.windA) * ws * dt;
    // ---- Regen
    g.rain.force = this.now.rain;
    if (this.now.rain > 0.02) g.rain.update(dt);
    // ---- Wetterleuchten: zwei, drei Zuckungen, dann rollt der Donner
    this.flash = Math.max(0, this.flash - dt * (this.flash > 0.5 ? 6 : 2.4));
    this.boltT -= dt * this.now.bolts;
    if (this.boltT <= 0) {
      this.boltT = rand(5, 13);
      this.flashDir = rand(0, 6.283);
      const v = rand(0.55, 1);
      this.flicker = [0, rand(0.08, 0.16), rand(0.22, 0.4)].map((at, i) => ({ t: at, v: v * (i === 1 ? 0.6 : 1) }));
      this.thunder.push({ t: rand(0.35, 2.2), vol: 0.3 + 0.5 * v });
    }
    for (const f of this.flicker) if ((f.t -= dt) <= 0) this.flash = Math.max(this.flash, f.v);
    this.flicker = this.flicker.filter((f) => f.t > 0);
    for (const o of this.thunder) if ((o.t -= dt) <= 0) g.sfx.thunder(o.vol);
    this.thunder = this.thunder.filter((o) => o.t > 0);
  }

  theme(t: Theme): Theme {
    const { g } = this;
    const { cloud, fog, rain } = this.now;
    const f = this.flash;
    const base = g.arena.def.theme.sky;
    const km = g.moon * 0.9;
    const thick = fog * (1 - 0.5 * g.moon);
    const lift = (c: RGB, k: number): RGB => [c[0] + 0.62 * f * k, c[1] + 0.72 * f * k, c[2] + 1 * f * k];
    return {
      ...t,
      fog: mix3(t.fog, FOG, 0.45 * thick),
      fogDensity: t.fogDensity * (1 + 1.15 * thick + 0.25 * rain),
      ambient: lift(t.ambient, 0.12),
      moonCol: lift(t.moonCol, 0.9),
      // (die Schleier dieses Himmels sind Wolken: uSky[2] ist ihre Farbe, uSky[3] die der Blitze)
      sky: { ...t.sky, auroraA: mix3(base.auroraA, BLOOD_CLOUD, km), auroraB: mix3(base.auroraB, BLOOD_FLASH, km) },
      storm: { cover: cloud, flash: f, dir: this.flashDir, inland: true },
    };
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const { g } = this;
    const A = g.arena;
    if (this.now.rain > 0.02) g.rain.draw(r, cam, time);
    // ---- Laub: es taumelt herab, in der Böe jagt es quer
    const box = REACH * 2;
    const n = Math.min(N, Math.round(N * 0.5 * this.now.leaves));
    const top = cam.y + 5;
    for (let i = 0; i < n; i++) {
      const [a, b, c, d, e] = [LEAVES[i * 5], LEAVES[i * 5 + 1], LEAVES[i * 5 + 2], LEAVES[i * 5 + 3], LEAVES[i * 5 + 4]];
      const fall = 0.55 + 0.5 * d;
      const k = (c + (time * fall) / HIGH) % 1;
      const y = top - k * HIGH + 0.22 * Math.sin(time * 2.1 + i);
      let x = a * box + g.driftX * (0.8 + 0.4 * e) + 0.6 * Math.sin(time * 1.3 + i * 1.7) - cam.x,
        z = b * box + g.driftZ * (0.8 + 0.4 * e) + 0.6 * Math.cos(time * 1.1 + i * 2.3) - cam.z;
      x = cam.x + (((x % box) + box) % box) - REACH;
      z = cam.z + (((z % box) + box) % box) - REACH;
      if (!A.openSky(x, z) || y < A.groundAt(x, z) + 0.05) continue;
      const rect = r.rects['tu_laub' + (Math.floor(time * (3 + 3 * d) + i) & 3)];
      r.lights.sample(x, y, z, tmpL, 0.4);
      const s = (0.7 + 0.5 * e) / 32;
      r.world.billboard(rect, rx, rz, x, y, z, rect.w * s, rect.h * s, [tmpL[0] * 0.9 + 0.05, tmpL[1] * 0.9 + 0.05, tmpL[2] * 0.8 + 0.04], WHITE, 1, 0, 0, (i & 1) === 1);
    }
    // ---- Nebelbänke: sie ziehen dicht über dem Boden
    const m = this.now.fog;
    if (m > 0.2) {
      const span = BANK_R * 2;
      for (let i = 0; i < BANKS; i++) {
        let x = LEAVES[i * 7] * span + g.driftX * 0.35 + time * 0.16 - cam.x,
          z = LEAVES[i * 7 + 3] * span + g.driftZ * 0.35 - cam.z;
        x = (((x % span) + span) % span) - BANK_R;
        z = (((z % span) + span) % span) - BANK_R;
        const d = Math.hypot(x, z);
        const near = clamp((d - 1.6) / 2, 0, 1) * clamp((BANK_R - d) / 3, 0, 1);
        if (near <= 0 || !A.openSky(cam.x + x, cam.z + z)) continue;
        const y = A.groundAt(cam.x + x, cam.z + z) + 0.3 + 0.12 * Math.sin(time * 0.4 + i);
        r.add.disc(rx, rz, cam.x + x, y, cam.z + z, 1.7 + 0.5 * LEAVES[i * 7 + 1], 0.32, 0.42, 0.7, 0.055 * (m - 0.2) * near * (1 - 0.6 * g.dark));
      }
    }
  }
}
