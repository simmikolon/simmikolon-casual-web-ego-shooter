// Schnee und Eis (Frostwarte): auf blankem Eis rutscht man, unter den Sohlen stiebt der Reif. Es
// schneit; von selbst ziehen Schneeböen durch, der Frostfürst ruft den Whiteout – dann sieht man
// kaum etwas, und unter freiem Himmel schiebt der Sturm den Spieler. Der Fürst bricht Eiszapfen los,
// und wen seine Reifkugeln oder ein Zapfen verwunden, dem werden die Beine taub (Frostbiss).
//
// Wie träge Spieler und Brut auf dem Eis sind (ICE_*), rechnet Game beim Laufen; die Böe und der
// Wind (Game.gust, windA, driftX/Z) teilen sich Schnee, Funkenflug und Kulisse. Von außen lesen
// dev/switches.ts (Test-Einstieg ?whiteout) und Game (Laufen, Kulisse) den Zustand.
//
// FLAKES wird beim Laden des Moduls gewürfelt – nach RAIN, vor CINDERS (README,
// „Umbauen“): game.ts importiert dieses Modul direkt nach mechanics/storm.ts.
import type { Enemy, Icicle } from '../entities';
import type { Game } from '../game';
import type { Camera, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, damp, rand } from '../../core/util';
import { BLOOD_VEIL, mix3, PLAYER_R, RIME, S_DYING, WHITE } from '../common';

/** Blankes Eis: so träge spricht die Bewegung des Spielers an – mit bzw. ohne Eingabe (sonst 13 bzw. 10) */
export const ICE_GRIP = 2.5,
  ICE_GLIDE = 0.7;
/** ... dafür wird er darauf etwas schneller */
export const ICE_SPEED = 1.14;
/** ... und so träge die Brut: Antritt und Abklingen des Rückstoßes (sonst 8 bzw. 7) */
export const ICE_ACC = 2.3,
  ICE_KDEC = 1.9;
/** Schneefall: Flocken in einem Kasten um die Kamera (x, z, Phase, Eigenart je Flocke) */
const SNOW_N = 820,
  SNOW_R = 9,
  SNOW_H = 7.5;
const FLAKES = new Float32Array(SNOW_N * 4);
for (let i = 0; i < FLAKES.length; i++) FLAKES[i] = Math.random();
const SNOW_COL: RGB = [0.8, 0.9, 1];
/** ... unter dem Blutmond fällt er rosig */
const BLOOD_SNOW: RGB = [1, 0.5, 0.55];
/** Schneefegen: so viele Schlieren treibt der Wind dicht über den Boden */
const SWEEP_N = 90;
/** Schneeböen ziehen von selbst durch: die erste nach so vielen Sekunden, jede so lang und so stark */
const SQUALL_FIRST = 40,
  SQUALL_TIME = 7,
  SQUALL_K = 0.5;
/** Whiteout des Frostfürsten: Dauer und Pause danach */
export const WHITE_TIME = 8,
  WHITE_COOL = 12;
/** So schnell treibt der Sturm den Spieler unter freiem Himmel vor sich her */
const WHITE_PUSH = 1.3;
/** Dorthin verschwimmen Nebel und Himmel im Schneetreiben */
const WHITE_VEIL: RGB = [0.36, 0.44, 0.56];
/** Frostbiss: von einer Reifkugel getroffen, läuft man so lange so viel langsamer */
const NUMB_TIME = 1.5;
export const NUMB_SLOW = 0.62;
/** Eiszapfen: so lange stürzt er, nachdem er abgebrochen ist – und so lange stecken die Trümmer */
const ICICLE_FALL = 0.26,
  ICICLE_REST = 0.5;

export class Snow {
  /** Schneetreiben: Restdauer und Stärke der laufenden Böe (1 = Whiteout), Pause bis zum nächsten Whiteout, Zeit bis zur nächsten Böe */
  private left = 0;
  force = 0;
  cool = 0;
  private squallIn = SQUALL_FIRST;
  /** 0..1: wie dicht es gerade treibt (weich nachgeführt) */
  white = 0;
  /** > 0: Frostbiss – die Beine sind taub */
  numb = 0;
  /** Eiszapfen des Frostfürsten: angekündigte, stürzende und zerschellte */
  icicles: Icicle[] = [];

  constructor(private readonly g: Game) {}

  /** Rutschpartie: unter den Sohlen stiebt der Reif – erst recht, wenn man gegen etwas schlittert. */
  skid(dt: number, hit: boolean): void {
    const g = this.g;
    const v = Math.hypot(g.pvx, g.pvz);
    if (v < 2.2 || Math.random() > dt * (hit ? 40 : 3 + v * 2.2)) return;
    const a = Math.random() * 6.283;
    g.parts.spawn(g.x + Math.cos(a) * 0.2, g.y + 0.04, g.z + Math.sin(a) * 0.2, -g.pvx * 0.12 + rand(-0.5, 0.5), rand(0.3, 1), -g.pvz * 0.12 + rand(-0.5, 0.5), rand(0.25, 0.5), 0.04, Math.random() < 0.5 ? WHITE : RIME, 3, 0.4);
  }

  /** Frostbiss: die Beine werden taub. */
  frostbite(): void {
    const g = this.g;
    if (this.numb <= 0) {
      g.notes.shout('FROSTBISS!', RIME, 1.2);
      g.sfx.chillTouch();
    }
    this.numb = NUMB_TIME;
  }

  /** Der Frostfürst ruft den Whiteout: so lange sieht man kaum die Hand vor Augen, und der Sturm schiebt. */
  start(time: number): void {
    const g = this.g;
    this.left = time;
    this.force = 1;
    this.cool = time + WHITE_COOL;
    g.notes.stage('WHITEOUT!', 2, { look: 'glow', col: RIME, slight: true });
    g.sfx.whiteout();
  }

  /** Der Fürst ist gefallen: sein Whiteout legt sich; Zapfen, die noch hängen, bleiben oben. */
  end(): void {
    this.icicles = this.icicles.filter((o) => o.t >= o.at - ICICLE_FALL);
    if (this.force >= 1) this.left = Math.min(this.left, 0.01);
  }

  /** Schneetreiben: Böen und Whiteout, der Wind dreht und trägt die Flocken; im Whiteout schiebt er den Spieler. */
  update(dt: number): void {
    const g = this.g;
    const A = g.arena;
    this.cool = Math.max(0, this.cool - dt);
    if (this.left > 0) {
      this.left -= dt;
      if (this.left <= 0) this.force = 0;
    } else if (!g.dead) {
      // Schneeböen ziehen von selbst durch – dichter, aber harmlos
      if (!g.director.resting) this.squallIn -= dt;
      if (this.squallIn <= 0) {
        this.squallIn = rand(34, 62);
        this.left = SQUALL_TIME;
        this.force = SQUALL_K;
      }
    }
    this.white = damp(this.white, this.force, this.force > 0 ? 1.5 : 0.8, dt);
    const tt = g.time;
    g.gust = clamp(0.3 + 0.16 * Math.sin(tt * 0.31) + 0.1 * Math.sin(tt * 0.77 + 1.3) + 0.85 * this.white, 0.08, 1.3);
    // der Wind dreht langsam und trägt die Flocken mit
    g.windA = 0.6 + 0.5 * Math.sin(tt * 0.07) + 0.25 * Math.sin(tt * 0.19 + 2);
    const ws = 0.5 + 5.5 * g.gust;
    g.driftX += Math.cos(g.windA) * ws * dt;
    g.driftZ += Math.sin(g.windA) * ws * dt;
    // im Whiteout treibt der Sturm den Spieler vor sich her – unter einem Dach ist Ruhe
    if (!g.dead && this.white > 0.6 && g.dash.t <= 0 && A.openSky(g.x, g.z)) {
      const p = ((WHITE_PUSH * (this.white - 0.6)) / 0.4) * dt;
      A.moveStep(g, Math.cos(g.windA) * p, Math.sin(g.windA) * p, PLAYER_R);
    }
  }

  /** Eiszapfen: um den Spieler herum – oder, als Nachsalve, in einer Reihe auf ihn zu. */
  lordVolley(e: Enemy, second: boolean): void {
    const g = this.g;
    const A = g.arena;
    const dmg = e.def.damage + 3;
    const drop = (x: number, z: number, r: number, at: number): void => {
      if (A.isSolid(x, z) || !A.reachable(x, z)) return;
      this.icicles.push({ x, z, y: A.groundAt(x, z), r, t: 0, at, dmg });
    };
    if (second) {
      const dx = g.x - e.x,
        dz = g.z - e.z;
      const l = Math.hypot(dx, dz) || 1;
      const n = Math.min(10, Math.ceil(l / 1.5) + 2);
      for (let i = 1; i <= n; i++) drop(e.x + (dx / l) * i * 1.5, e.z + (dz / l) * i * 1.5, 0.95, 0.6 + i * 0.1);
    } else {
      const n = Math.min(9, 5 + g.lord.count);
      for (let i = 0; i < n; i++) {
        // der erste dorthin, wo der Spieler gleich steht – auf dem Eis rutscht er dem Zapfen entgegen
        if (i === 0) drop(g.x + g.pvx * 0.5, g.z + g.pvz * 0.5, 1.1, 0.9);
        else {
          const a = e.aim + (i / (n - 1)) * 6.283,
            d = rand(1.7, 3.8);
          drop(g.x + Math.cos(a) * d, g.z + Math.sin(a) * d, 1.1, 0.9 + i * 0.12);
        }
      }
    }
    g.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: RIME, t: 0, life: 0.25, ball: 0 });
    g.sfx.sealCrack(0.9, 0.2);
  }

  /** Eiszapfen: über dem Mal rieselt es, dann schlagen sie ein. */
  updateIcicles(dt: number): void {
    if (!this.icicles.length) return;
    const g = this.g;
    for (const o of this.icicles) {
      const before = o.t;
      o.t += dt;
      if (before >= o.at) continue;
      if (o.t < o.at) {
        // über dem Mal rieselt es schon
        if (Math.random() < dt * (5 + 16 * (o.t / o.at))) {
          const a = Math.random() * 6.283,
            d = Math.sqrt(Math.random()) * o.r;
          g.parts.spawn(o.x + Math.cos(a) * d, o.y + rand(1.6, 3), o.z + Math.sin(a) * d, 0, rand(-2.5, -1), 0, rand(0.3, 0.5), 0.035, WHITE, 3, 0.6);
        }
        continue;
      }
      // Einschlag: trifft, wer jetzt darunter steht – auch die eigene Brut, und die erstarrt
      const dp = Math.hypot(g.x - o.x, g.z - o.z);
      if (!g.dead && dp < o.r + PLAYER_R * 0.5 && Math.abs(g.y - o.y) < 1.2) {
        const hp = g.hp;
        g.hurt(o.dmg, o.x, o.z);
        if (g.hp < hp && !g.dead) this.frostbite();
      }
      for (const e of g.enemies) {
        if (e.state === S_DYING || e.type === 'lord') continue;
        if (Math.hypot(e.x - o.x, e.z - o.z) > o.r + e.def.radius) continue;
        e.chill = Math.max(e.chill, 2.5);
        g.damage(e, 5, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, false, true);
      }
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * 6.283,
          v = rand(1, 5);
        g.parts.spawn(o.x, o.y + 0.15, o.z, Math.cos(a) * v, rand(1, 5), Math.sin(a) * v, rand(0.35, 0.8), i % 4 === 0 ? 0.09 : 0.05, i % 3 === 0 ? WHITE : RIME, 9, 1);
      }
      g.flashes.push({ x: o.x, y: o.y + 0.5, z: o.z, radius: 5, col: RIME, t: 0, life: 0.25, ball: 0 });
      g.shake = Math.min(2.5, g.shake + 0.8 / (1 + dp * 0.4));
      g.sfx.icebreak(clamp(1.2 - dp / 14, 0.25, 1));
    }
    this.icicles = this.icicles.filter((o) => o.t < o.at + ICICLE_REST);
  }

  /** Schneetreiben: Nebel und Himmel verschwimmen im Weiß (unter dem Blutmond im Rot). */
  theme(t: Theme): Theme {
    const g = this.g;
    const w = this.white;
    if (!g.arena.hasSnow || w < 0.004) return t;
    const veil = g.moon > 0.004 ? mix3(WHITE_VEIL, BLOOD_VEIL, g.moon * 0.85) : WHITE_VEIL;
    const s = t.sky;
    const dim = (c: RGB, by: number): RGB => [c[0] * (1 - by * w), c[1] * (1 - by * w), c[2] * (1 - by * w)];
    return {
      fog: mix3(t.fog, veil, 0.7 * w),
      fogDensity: t.fogDensity * (1 + 2.6 * w),
      ambient: mix3(t.ambient, veil, 0.22 * w),
      moonDir: t.moonDir,
      moonCol: dim(t.moonCol, 0.45),
      glow: t.glow,
      glow2: t.glow2,
      sky: {
        top: mix3(s.top, veil, 0.5 * w),
        horizon: mix3(s.horizon, veil, 0.62 * w),
        auroraA: dim(s.auroraA, 0.8),
        auroraB: dim(s.auroraB, 0.8),
        moon: mix3(s.moon, veil, 0.5 * w),
        moonDark: mix3(s.moonDark, veil, 0.5 * w),
        halo: mix3(s.halo, veil, 0.45 * w),
        ridge: mix3(s.ridge, veil, 0.6 * w),
        peaks: s.peaks,
        hell: s.hell,
        dusk: s.dusk,
      },
      storm: t.storm,
      mist: t.mist,
    };
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const g = this.g;
    const A = g.arena;
    const w = A.w,
      h = A.h;
    const col = g.moon > 0.004 ? mix3(SNOW_COL, BLOOD_SNOW, g.moon) : SNOW_COL;
    const wh = this.white;
    const ws = 0.5 + 5.5 * g.gust;
    const wx = Math.cos(g.windA) * ws,
      wz = Math.sin(g.windA) * ws;
    const n = Math.round(SNOW_N * (0.68 + 0.32 * Math.min(1, wh * 1.5)));
    const top = cam.y + 4.3;
    const box = SNOW_R * 2;
    const line = A.def.snowline;
    for (let i = 0; i < n; i++) {
      const s = FLAKES[i * 4 + 3];
      const fall = 1.2 + 1.5 * s;
      const k = (FLAKES[i * 4 + 2] + (time * fall) / SNOW_H) % 1;
      const y = top - k * SNOW_H;
      // jede Flocke lässt sich etwas anders treiben und taumelt dabei
      const par = 0.7 + 0.6 * s;
      let x = FLAKES[i * 4] * box + g.driftX * par + Math.sin(time * (0.8 + s) + i * 1.7) * 0.22 - cam.x,
        z = FLAKES[i * 4 + 1] * box + g.driftZ * par + Math.cos(time * (0.7 + s) + i * 2.3) * 0.22 - cam.z;
      x = cam.x + (((x % box) + box) % box) - SNOW_R;
      z = cam.z + (((z % box) + box) % box) - SNOW_R;
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
      const ci = cz * w + cx;
      if (A.sky[ci] ? y < A.floor[ci] : !(A.lid[ci] > 0 && y > A.lid[ci])) continue;
      // über der Hölle schmelzen sie, ehe sie unten ankommen
      const melt = line === undefined ? 1 : clamp((y - line) / 1.3, 0, 1);
      if (melt === 0) continue;
      // dicht vor dem Auge wären sie Kleckse: dort blasser
      const d = Math.hypot(x - cam.x, z - cam.z, y - cam.y);
      const a = (0.34 + 0.4 * s) * clamp(d / 1.6, 0.2, 1) * melt;
      const size = 0.019 + 0.022 * s;
      if (ws > 2.6) {
        // im Wind ziehen sie Striche
        const len = 0.0042 * (ws - 2.6) * par;
        r.add.beam(x, y, z, x - wx * len, y + fall * len, z - wz * len, cam.x, cam.y, cam.z, size * 0.8, col[0], col[1], col[2], a * clamp((d - 0.6) / 1.6, 0, 1));
      } else r.add.disc(rx, rz, x, y, z, size, col[0], col[1], col[2], a);
    }

    // Schneefegen: dicht über dem Boden treibt der Wind den Schnee in Schlieren vor sich her
    const sweep = clamp(g.gust * 1.5, 0.25, 1.4);
    const ux = Math.cos(g.windA),
      uz = Math.sin(g.windA);
    for (let i = 0; i < SWEEP_N; i++) {
      const s = FLAKES[i * 4 + 2];
      const par = 2.4 + 1.8 * s;
      let x = FLAKES[i * 4 + 1] * box + g.driftX * par - cam.x,
        z = FLAKES[i * 4 + 3] * box + g.driftZ * par - cam.z;
      x = cam.x + (((x % box) + box) % box) - SNOW_R;
      z = cam.z + (((z % box) + box) % box) - SNOW_R;
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
      const ci = cz * w + cx;
      if (!A.sky[ci] || A.solid[ci] || (line !== undefined && A.floor[ci] < line)) continue;
      const d = Math.hypot(x - cam.x, z - cam.z);
      // zum Rand des Kastens hin blenden sie aus, damit keine auftaucht oder verschwindet
      const a = (0.05 + 0.1 * s) * sweep * clamp((SNOW_R - d) / 2.5, 0, 1) * clamp(d / 1.2, 0, 1);
      if (a <= 0.004) continue;
      const y = A.floor[ci] + 0.03 + 0.09 * s + 0.02 * Math.sin(time * 3 + i);
      const len = (0.35 + 0.5 * s) * (0.6 + 0.5 * sweep);
      r.add.beam(x, y, z, x - ux * len, y, z - uz * len, cam.x, cam.y + 2, cam.z, 0.014 + 0.012 * s, col[0], col[1], col[2], a);
    }

    for (const o of this.icicles) {
      const fy = o.y + 0.03;
      if (o.t < o.at) {
        // das Mal: ein Ring zieht sich zusammen, darin wächst der Schatten des Zapfens
        const k = o.t / o.at;
        const pulse = 0.65 + 0.35 * Math.sin(time * 26);
        r.add.ring(o.x, fy, o.z, o.r * (1.9 - 0.9 * k), RIME[0], RIME[1], RIME[2], 0.3 + 0.45 * k);
        r.add.floorDisc(o.x, fy - 0.005, o.z, o.r, 0.25, 0.7, 1, (0.06 + 0.3 * k) * pulse);
        r.shadows.floorDisc(o.x, fy - 0.01, o.z, o.r * (0.3 + 0.6 * k), 0, 0, 0, 0.25 + 0.3 * k);
        const left = o.at - o.t;
        if (left < ICICLE_FALL) {
          // er stürzt: ein heller Keil, die Spitze voran
          const yy = o.y + (left / ICICLE_FALL) * 7;
          r.add.beam(o.x, yy, o.z, o.x, yy + 1.5, o.z, cam.x, cam.y, cam.z, 0.2, 0.75, 0.95, 1, 0.9);
          r.add.beam(o.x, yy + 0.2, o.z, o.x, yy + 1.5, o.z, cam.x, cam.y, cam.z, 0.09, 1, 1, 1, 0.9);
        }
      } else {
        // Trümmer: der Stumpf steckt noch einen Augenblick im Boden
        const k = (o.t - o.at) / ICICLE_REST;
        const a = 1 - k;
        r.add.beam(o.x, fy, o.z, o.x, o.y + 1.1 * (1 - 0.5 * k), o.z, cam.x, cam.y, cam.z, 0.24 * (1 - 0.3 * k), 0.6, 0.9, 1, a * 0.8);
        r.add.ring(o.x, fy, o.z, o.r * (1 + 0.8 * k), RIME[0], RIME[1], RIME[2], a * 0.5);
      }
    }
  }
}
