// Das Räderwerk der Totenuhr – was der Spieler von der Zeit sieht. Am Turm geht die Uhr: ihr Stundenzeiger steht auf der Welle, ihr
// Minutenzeiger zeigt, wie viel von ihr gefallen ist, und das Auge in ihrer Mitte sieht den Spieler an, wo immer er steht. Darüber
// beugt sich der Tod, hinter dem der Mond steht. Mit jeder Welle schlägt die Glocke, und er wirft einen vom Turm: unter
// dem Zifferblatt füllen sich die Stricke, zwölf sind es. Im Uhrwerk greifen die Räder ineinander, in der Sternwarte kreisen
// Köpfe um ein Auge, und die Zeichen über den Türen glühen, wenn der Kristall in ihrem Raum liegt.
//
// Alles rückt mit demselben Schlag, einem je Sekunde. Nichts davon beeinflusst den Kampf. Watch (watch.ts) ruft update() und draw().
import type { GearDef } from '../arena-def';
import type { Game } from '../game';
import type { Rect } from '../../gfx/atlas';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { DIAL, HANDS } from '../../art/totenuhr';
import { clamp, damp, lerp, rand } from '../../core/util';
import * as klang from '../../klang/totenuhr';
import { BLOOD, WHITE } from '../common';

type P3 = [number, number, number];
const tmpL: [number, number, number] = [1, 1, 1];
/** Ein Bildpunkt der Kulisse in Schritten */
const PX = 1 / 32;
const TAU = Math.PI * 2;

/** Halbmesser der Räder (Pixel) und ihre Zähne */
const RADIUS = [80, 52, 30],
  TEETH = [36, 24, 16];
/** So lange (s) braucht ein Schlag, bis alles wieder steht – vorher federt es über */
const BEAT = 0.26;
/** Die Glocke zählt die Stunde: Abstand der Schläge (s) */
const TOLL = 0.95;
/** Wer vom Turm geworfen wird: von hier oben (über dem Haken), so schnell fällt er, so weit schwingt er aus und so träge kommt er zur Ruhe */
const EDGE = 4.6,
  FALL = 11,
  SWING = 0.62,
  CALM = 7;
/** Das Auge: so weit steht es offen, so weit (Pixel) folgt die Iris dem Spieler */
const OPEN = 0.7,
  LOOK = 21;
/** Größe des Tods */
const DEATH = 1.4;
const FAR = 46;
const CANDLE: RGB = [1, 0.72, 0.34];

/** Schlag um Schlag: es ruckt, schwingt über und steht */
const jerk = (t: number): number => {
  const k = clamp(t / BEAT, 0, 1);
  return k >= 1 ? 1 : 1 - (1 - k) ** 2 * Math.cos(k * 7.2);
};

interface Hanged {
  /** seit er fiel (s; unter 0: hier hängt noch keiner) */
  t: number;
  swing: number;
  snapped: boolean;
}

export class Works {
  /** Schläge seit Beginn, und wie lange der letzte her ist */
  private beat = 0;
  private since = 0;
  /** Zeiger (Umdrehungen): wo sie stehen und wo sie vor dem letzten Schlag standen */
  private hour = 0;
  private hourWas = 0;
  private minute = 0;
  private minuteWas = 0;
  /** Lider: 0 = zu, 1 = weit offen; und wann es wieder blinzelt */
  private lids = OPEN;
  private blink = 3;
  private lookX = 0;
  private lookY = 0.4;
  /** der Tod neigt sich dem Spieler zu */
  private lean = 0;
  private hanged: Hanged[] = [];
  private wave = 0;
  private tolls = 0;
  private tollT = 0;
  private creakT = 5;
  private moanT = 9;

  constructor(private readonly g: Game) {}

  update(dt: number): void {
    const { g } = this;
    const def = g.arena.def.watch!;
    if (!this.hanged.length) this.hanged = def.ropes.map(() => ({ t: -1, swing: 0, snapped: false }));
    if (g.wave !== this.wave) this.strike(g.wave);

    // ---- der Schlag
    this.since += dt;
    if (this.since >= 1) {
      this.since -= 1;
      this.beat++;
      this.hourWas = this.hour;
      this.minuteWas = this.minute;
      // eine Welle ist eine Stunde: sie ist um, wenn alles gefallen ist – in der Pause läuft das letzte Viertel ab
      const D = g.director;
      const done = g.rules.won ? 1 : D.resting ? (g.wave > 0 ? 0.75 + 0.25 * clamp(1 - D.restT / 25, 0, 1) : 0) : 0.75 * D.progress;
      const hours = Math.max(0, g.wave - 1) + done;
      this.minute = Math.floor(hours) + Math.round((hours % 1) * 60) / 60;
      this.hour = hours / 12;
      const near = clamp(1.15 - Math.hypot(g.x - def.dial.x, g.z - def.dial.z + (g.z < def.dial.z ? 8 : -6)) / 22, 0, 1);
      if (near > 0.05) g.sfx.play(klang.tick(0.34 * near, (this.beat & 1) === 1));
    }
    // ---- die Glocke zählt
    if (this.tolls > 0 && (this.tollT -= dt) <= 0) {
      this.tollT = TOLL;
      this.tolls--;
      const d = Math.hypot(g.x - def.dial.x, g.z - def.dial.z);
      g.sfx.play(klang.strike(clamp(0.62 - d / 90, 0.2, 0.6)));
    }

    // ---- das Auge
    const ec = g.watch.eclipse;
    this.blink -= dt;
    if (this.blink < -0.16) this.blink = rand(2.5, 8);
    // (in der Finsternis fällt es zu; wütet ein Fürst, reißt es auf)
    const want = this.blink < 0 ? 0 : ec.total ? 0 : ec.phase === 1 ? OPEN * (1 - 0.8 * ec.cover) : OPEN + (0.98 - OPEN) * Math.max(g.moon, g.hurtFlash);
    this.lids = damp(this.lids, want, this.blink < 0 || want > this.lids ? 16 : 7, dt);
    const dx = g.x - def.dial.x,
      dz = Math.max(1, g.z - def.dial.z),
      dy = def.dial.y - g.y - 0.6;
    const l = Math.hypot(dx, dz, dy);
    this.lookX = damp(this.lookX, dx / l, 6, dt);
    this.lookY = damp(this.lookY, dy / l, 6, dt);
    this.lean = damp(this.lean, clamp(dx * 0.09, -0.9, 0.9), 0.8, dt);

    // ---- die Gehängten
    const near = Math.abs(g.x - def.dial.x) < 14 && g.z > def.dial.z - 1 && g.z < def.dial.z + 24;
    this.hanged.forEach((h, i) => {
      if (h.t < 0) return;
      h.t += dt;
      const tight = this.tight(i);
      if (!h.snapped && h.t >= tight) {
        h.snapped = true;
        h.swing = SWING;
        const o = def.ropes[i];
        const vol = g.volAt(o.x, o.z);
        g.sfx.play(klang.drop(0.9 * vol));
        g.parts.burst(o.x, o.y - o.len - 0.1, o.z, 26, BLOOD, 2.6, 0.9, 0.05, 1, 0);
        if (near) g.shake = Math.max(g.shake, 0.2);
      } else if (h.snapped) h.swing *= Math.exp(-dt / CALM);
    });
    this.creakT -= dt;
    if (this.creakT <= 0) {
      this.creakT = rand(4, 9);
      if (near && this.hanged.some((h) => h.t > 3)) g.sfx.play(klang.creak(0.5 * g.volAt(def.dial.x, def.dial.z + 1)));
    }
    // irgendwo im Gemäuer lebt noch einer
    this.moanT -= dt;
    if (this.moanT <= 0) {
      this.moanT = rand(14, 30);
      if (!g.dead && g.director.idle) g.sfx.play(klang.moan(rand(0.35, 0.7), Math.random() < 0.4));
    }
  }

  /** Eine neue Stunde: die Glocke schlägt sie an, und der Tod wirft einen vom Turm. */
  private strike(wave: number): void {
    const n = this.hanged.length;
    this.hanged.forEach((h, i) => {
      // (was vor dieser Welle fiel – ?welle=8 –, hängt schon still)
      if (i < wave - 1 && h.t < 0) Object.assign(h, { t: 60 + i, snapped: true, swing: 0.03 });
    });
    const next = this.hanged[(wave - 1) % n];
    if (wave > 0 && next.t < 0) next.t = 0;
    this.wave = wave;
    this.tolls = Math.min(12, wave);
    this.tollT = 0.6;
  }

  /** So lange (s) fällt er, bis sein Strick sich spannt */
  private tight(i: number): number {
    return Math.sqrt((2 * (EDGE + this.g.arena.def.watch!.ropes[i].len)) / FALL);
  }

  // ---------------------------------------------------------------- Bild

  /**
   * Ein Bild, um einen seiner Punkte gedreht: O = wo dieser Punkt (px,py) im Raum liegt, U = wohin rechts im Bild zeigt, V = wohin
   * oben; ang im Uhrzeigersinn.
   */
  static spin(r: Renderer, rect: Rect, O: P3, U: P3, V: P3, px: number, py: number, ang: number, s: number, light: RGB, tint: RGB = WHITE, glow = 0, sy = s): void {
    const c = Math.cos(ang),
      k = Math.sin(ang);
    const at = (u: number, v: number): P3 => {
      const a = (u - px) * s,
        b = (py - v) * sy;
      const x = a * c + b * k,
        y = b * c - a * k;
      return [O[0] + U[0] * x + V[0] * y, O[1] + U[1] * x + V[1] * y, O[2] + U[2] * x + V[2] * y];
    };
    r.world.quad(rect, at(0, 0), at(rect.w, 0), at(rect.w, rect.h), at(0, rect.h), 0, 0, rect.w, rect.h, light, tint, glow);
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const def = this.g.arena.def.watch!;
    const { dial } = def;
    const south = cam.z > dial.z - 0.5 && cam.z < dial.z + 40 && Math.abs(cam.x - dial.x) < 34;
    if (south) {
      this.drawDeath(r, cam, time, rx, rz);
      this.drawDial(r, time);
      this.drawHanged(r, time);
    }
    this.drawGears(r, cam);
    this.drawSigns(r, cam, time);
    this.drawOrrery(r, cam, time, rx, rz);
  }

  private drawDeath(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const { g } = this;
    const { death, dial } = g.arena.def.watch!;
    const ec = g.watch.eclipse;
    const rect = r.rects.tu_tod;
    const s = PX * DEATH;
    // er atmet; in der Finsternis richtet er sich auf
    const x = death.x + this.lean + 0.1 * Math.sin(time * 0.37),
      y = death.y + 0.07 * Math.sin(time * 0.8) + 0.8 * ec.cover;
    r.lights.sample(x, death.ledge + 1.5, dial.z + 2, tmpL, 0.5);
    const flash = g.watch.autumn.flash;
    const k = 0.72 + 0.5 * flash;
    const lit: RGB = [tmpL[0] * k + 0.1 + flash * 0.3, tmpL[1] * k + 0.1 + flash * 0.34, tmpL[2] * k + 0.14 + flash * 0.44];
    r.world.billboard(rect, rx, rz, x, y, death.z, rect.w * s, rect.h * s, lit);
    // die Augen glühen, je näher der Schatten, desto heller
    const heat = 0.55 + 0.25 * Math.sin(time * 1.7) + 0.8 * Math.max(ec.cover, g.moon);
    for (const d of [-9.5, 9.5]) {
      const ex = x + d * s * rx + (cam.x - x) * 0.012,
        ez = death.z + d * s * rz + (cam.z - death.z) * 0.012,
        ey = y + (rect.h - 67) * s;
      r.add.disc(rx, rz, ex, ey, ez, 0.42 * DEATH, CANDLE[0], CANDLE[1], CANDLE[2], 0.4 * heat);
      r.add.disc(rx, rz, ex, ey, ez, 1.05 * DEATH, CANDLE[0], CANDLE[1] * 0.8, CANDLE[2] * 0.6, 0.16 * heat);
    }
    // seine Hände greifen über die Brüstung nach der Uhr; mit jedem Schlag rückt eine nach
    for (const k of [0, 1]) {
      const h = r.rects['tu_todhand' + k];
      const X = dial.x + (k ? 1 : -1) * 3.35 + this.lean * 0.25;
      const top = death.ledge + 0.42 - ((this.beat + k) & 1 ? 0.07 * jerk(this.since) : 0.07 * (1 - jerk(this.since)));
      const w = h.w * PX * 0.5;
      r.world.wallQuad(h, X - w, dial.z + 0.16, X + w, dial.z + 0.16, top - h.h * PX, top, 0, 0, h.w, h.h, lit);
    }
  }

  private drawDial(r: Renderer, time: number): void {
    const { g } = this;
    const { x, y, z, r: R } = g.arena.def.watch!.dial;
    /** ein Bildpunkt des Zifferblatts */
    const px = R / DIAL.r;
    r.lights.sample(x, y - 1, z + 2.5, tmpL, 0.5);
    // von innen brennt ein wenig Licht darin – in der Finsternis nicht
    const own = 0.42 * (1 - 0.85 * g.dark);
    const lit: RGB = [tmpL[0] * 0.7 + own, tmpL[1] * 0.7 + own * 0.9, tmpL[2] * 0.7 + own * 0.75];
    const q = (rect: Rect, x0: number, x1: number, y0: number, y1: number, u0: number, v0: number, u1: number, v1: number, d: number, glow = 0): void =>
      r.world.wallQuad(rect, x + x0 * px, z + d, x + x1 * px, z + d, y + y0 * px, y + y1 * px, u0, v0, u1, v1, lit, WHITE, glow);
    const [top, low] = [r.rects.tu_blatt0, r.rects.tu_blatt1];
    q(top, -DIAL.r, DIAL.r, 0, DIAL.r, 0, 0, top.w, top.h, 0.05, 0.1);
    q(low, -DIAL.r, DIAL.r, -DIAL.r, 0, 0, 0, low.w, low.h, 0.05, 0.1);
    // ---- das Auge: Iris, darüber die Lider, in schmalen Streifen dem Rund angepasst
    const iris = r.rects.tu_iris;
    const E = DIAL.eye;
    if (this.lids > 0.03) {
      const jit = g.moon > 0.4 ? Math.sin(time * 31) * 1.2 : 0;
      const ix = this.lookX * LOOK + jit,
        iy = -this.lookY * LOOK * 0.8;
      q(iris, ix - 32, ix + 32, iy - 32, iy + 32, 0, 0, 64, 64, 0.07, 0.8);
    }
    const lid = r.rects.tu_lid;
    const N = 11,
      step = (E * 2) / N;
    // (unten hebt sich das Lid nur wenig)
    const up = clamp(this.lids, 0, 1),
      down = 0.42 + 0.5 * up;
    const shut = 1 - clamp(this.lids / 0.4, 0, 1);
    for (let i = 0; i < N; i++) {
      const a = -E + i * step,
        m = a + step / 2;
      const h = Math.sqrt(Math.max(0, E * E - m * m));
      // Rand des oberen und des unteren Lids: sie treffen sich, wenn es zufällt
      const edge = lerp(-0.12, 0.92, up) * h,
        base = -lerp(lerp(0.12, 0.42, up), down, 1 - shut) * h;
      const u0 = i * step,
        u1 = u0 + step;
      if (h - edge > 0.5) q(lid, a, a + step, edge, h + 1, u0, Math.max(0, lid.h - (h + 1 - edge)), u1, lid.h, 0.1);
      if (h + base > 0.5) {
        const t = Math.min(edge, base);
        // (auf den Kopf gestellt: der Saum liegt oben)
        r.world.wallQuad(lid, x + (a + step) * px, z + 0.09, x + a * px, z + 0.09, y + t * px, y - (h + 1) * px, E * 2 - u1, Math.max(0, lid.h - (h + 1 + t)), E * 2 - u0, lid.h, lit);
      }
    }
    // ---- was schon geschlagen hat, glüht
    for (let k = 1; k <= Math.min(12, g.cleared); k++) {
      const a = (k / 12) * TAU;
      r.add.disc(1, 0, x + Math.sin(a) * DIAL.mid * px, y + Math.cos(a) * DIAL.mid * px, z + 0.14, 0.62, CANDLE[0], CANDLE[1], CANDLE[2], (0.34 + 0.08 * Math.sin(time * 2 + k)) * (1 - 0.6 * g.dark));
    }
    // ---- die Zeiger
    const j = jerk(this.since);
    for (const [name, h, a, d] of [
      ['tu_zeiger0', HANDS.hour, lerp(this.hourWas, this.hour, j), 0.13],
      ['tu_zeiger1', HANDS.minute, lerp(this.minuteWas, this.minute, j), 0.16],
    ] as const)
      Works.spin(r, r.rects[name], [x, y, z + d], [1, 0, 0], [0, 1, 0], h.px, h.py, a * TAU, px * 0.86, lit, WHITE, 0.12);
    // sein Schein auf der Mauer
    r.add.disc(1, 0, x, y, z + 0.2, R * 1.5, 1, 0.66, 0.26, 0.05 * (1 - g.dark) * (0.7 + 0.3 * up));
  }

  private drawHanged(r: Renderer, time: number): void {
    const { g } = this;
    const { ropes, dial } = g.arena.def.watch!;
    const wind = 0.02 + 0.06 * g.gust;
    const rope = r.rects.tu_seil,
      loop = r.rects.tu_schlinge,
      bar = r.rects.tu_stange;
    // die Stangen, von denen sie hängen
    for (const s of [0, 1]) {
      const half = ropes.filter((o) => (s ? o.x > dial.x : o.x < dial.x)).map((o) => o.x);
      const a = Math.min(...half) - 0.4,
        b = Math.max(...half) + 0.4;
      const { y, z } = ropes[0];
      r.lights.sample((a + b) / 2, y, z + 0.6, tmpL, 0.4);
      r.world.wallQuad(bar, a, z + 0.02, b, z + 0.02, y - 0.02, y + 0.14, 0, 0, bar.w, bar.h, tmpL);
    }
    ropes.forEach((o, i) => {
      const h = this.hanged[i];
      if (!h) return;
      const sway = Math.sin(time * 1.15 + i * 1.9) * wind;
      r.lights.sample(o.x, o.y - o.len - 1, o.z + 0.4, tmpL, 0.4);
      if (h.t < 0) {
        // eine leere Schlinge
        const a = sway * 1.4;
        Works.spin(r, rope, [o.x, o.y, o.z], [1, 0, 0], [0, -1, 0], 2.5, rope.h, a, PX, tmpL, WHITE, 0, o.len / rope.h);
        Works.spin(r, loop, [o.x + Math.sin(a) * o.len, o.y - Math.cos(a) * o.len, o.z], [1, 0, 0], [0, 1, 0], 10, 1, -a, PX, tmpL);
        return;
      }
      const body = r.rects['tu_gehaengt' + (i % 3)];
      if (!h.snapped) {
        // er fällt: überschlägt sich halb, der Strick schlägt hinter ihm her
        const y = o.y + EDGE - 0.5 * FALL * h.t * h.t;
        r.lights.sample(o.x, y - 1, o.z + 0.8, tmpL, 0.5);
        Works.spin(r, body, [o.x, y, o.z + 0.1], [1, 0, 0], [0, 1, 0], body.w / 2, 0, Math.sin(h.t * 6 + i) * 0.5, PX, tmpL);
        return;
      }
      const a = sway + h.swing * Math.sin((h.t - this.tight(i)) * 3.1 + 1.2) * (i & 1 ? -1 : 1);
      const nx = o.x + Math.sin(a) * o.len,
        ny = o.y - Math.cos(a) * o.len;
      Works.spin(r, rope, [o.x, o.y, o.z], [1, 0, 0], [0, -1, 0], 2.5, rope.h, a, PX, tmpL, WHITE, 0, o.len / rope.h);
      // der Leib hinkt dem Strick nach
      const b = a * 1.35 + h.swing * 0.4 * Math.cos(h.t * 3.1);
      Works.spin(r, body, [nx, ny + 0.12, o.z + 0.02], [1, 0, 0], [0, 1, 0], body.w / 2, 0, -b, PX * 1.12, tmpL);
    });
  }

  /** Die Räder: vier Viertel um eine Achse */
  private drawGears(r: Renderer, cam: Camera): void {
    const { gears } = this.g.arena.def.watch!;
    const j = this.beat - 1 + jerk(this.since);
    for (const o of gears) {
      if ((o.x - cam.x) ** 2 + (o.z - cam.z) ** 2 > 900) continue;
      const rect = r.rects['tu_rad' + o.kind];
      const [U, V, n] = Works.PLANES[o.plane];
      const side = n[0] * (cam.x - o.x) + n[1] * (cam.y - o.y) + n[2] * (cam.z - o.z) < 0 ? -1 : 1;
      r.lights.sample(o.x + n[0] * side * 0.6, o.y + n[1] * side * 0.6, o.z + n[2] * side * 0.6, tmpL, 0.4);
      // (Messing glänzt genug: mehr Licht, als die Farben hergeben, bleichte es nur aus)
      for (let i = 0; i < 3; i++) tmpL[i] = Math.min(0.82, tmpL[i] * 0.72);
      const a = (j * o.step * TAU) / TEETH[o.kind] + (o.phase ?? 0);
      for (let k = 0; k < 4; k++) Works.spin(r, rect, [o.x, o.y, o.z], U, V, RADIUS[o.kind], RADIUS[o.kind], a + (k * TAU) / 4, PX, tmpL);
      if (o.rack) {
        const b = r.rects.tu_radleib;
        const d = 0.05 * side;
        Works.spin(r, b, [o.x + n[0] * d, o.y + n[1] * d, o.z + n[2] * d], U, V, b.w / 2, b.h / 2, a, PX * 1.35, tmpL);
      }
    }
  }
  private static readonly PLANES: Record<GearDef['plane'], [P3, P3, P3]> = {
    z: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    x: [[0, 0, 1], [0, 1, 0], [1, 0, 0]],
    y: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
  };

  /** Die Zeichen über den Türen: es glüht, was zu dem Raum führt, in dem der Kristall liegt */
  private drawSigns(r: Renderer, cam: Camera, time: number): void {
    const { g } = this;
    const { signs } = g.arena.def.watch!;
    const ec = g.watch.eclipse;
    const S = 1.15;
    for (const o of signs) {
      if ((o.x - cam.x) ** 2 + (o.z - cam.z) ** 2 > FAR * FAR) continue;
      const rect = r.rects['tu_zeichen' + o.to];
      // (zieht der Schatten auf, flackern sie alle: Noch weiß man nicht, welches brennen wird)
      const coming = ec.phase === 1;
      const on = o.to === ec.at || coming;
      const k = !on ? 0.34 : coming ? 0.55 + 0.45 * Math.sin(time * 7 + o.to * 2.1) : ec.phase === 0 ? 0.85 + 0.12 * Math.sin(time * 2.2) : 1 + 0.4 * Math.sin(time * 9);
      const [fx, fz] = o.face;
      const nx = -fz * 0.03,
        nz = fx * 0.03;
      r.lights.sample(o.x + nx * 20, o.y + 0.5, o.z + nz * 20, tmpL, 0.4);
      const h = S / 2;
      r.world.wallQuad(rect, o.x - fx * h + nx, o.z - fz * h + nz, o.x + fx * h + nx, o.z + fz * h + nz, o.y, o.y + S, 0, 0, rect.w, rect.h, tmpL, [k, k, k], on ? 0.5 : 0);
      if (on) r.add.disc(fx, fz, o.x + nx * 3, o.y + S / 2, o.z + nz * 3, 0.95, CANDLE[0], CANDLE[1], CANDLE[2], 0.26 * k);
    }
  }

  /** Über dem Altar der Sternwarte: das Auge, und Köpfe an Stangen, die es umkreisen */
  private drawOrrery(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const { g } = this;
    const { x, y, z, r: R } = g.arena.def.watch!.orrery;
    if ((x - cam.x) ** 2 + (z - cam.z) ** 2 > 900) return;
    const j = this.beat - 1 + jerk(this.since);
    const rod = r.rects.tu_stange;
    const eye = r.rects.tu_auge;
    const bob = 0.05 * Math.sin(time * 0.9);
    r.lights.sample(x, y, z, tmpL, 0.5);
    for (let i = 0; i < 3; i++) tmpL[i] = Math.min(0.9, tmpL[i] * 0.75);
    r.world.billboard(eye, rx, rz, x, y - 1.95 + bob, z, eye.w * PX * 0.92, eye.h * PX * 0.92, tmpL);
    r.add.disc(rx, rz, x, y + 0.35 + bob, z, 1.4, 1, 0.66, 0.24, 0.05 + 0.03 * Math.sin(time * 2.1));
    for (let i = 0; i < 6; i++) {
      // je weiter außen, desto träger, und jede zweite Bahn läuft zurück
      const rad = R * (0.46 + 0.108 * i);
      const a = (j * TAU) / (22 + i * 9) * (i & 1 ? -1 : 1) + i * 2.4;
      const ux = Math.cos(a),
        uz = Math.sin(a);
      const h = y + 0.5 - i * 0.14 + 0.05 * Math.sin(time * 1.1 + i);
      const px = x + ux * rad,
        pz = z + uz * rad;
      // die Stange liegt waagerecht: hochkant gezeichnet, dazu einmal flach, damit man sie auch von unten sieht
      const from = 0.62,
        th = 0.055;
      const m = 0.8;
      r.lights.sample((x + px) / 2, h, (z + pz) / 2, tmpL, 0.5);
      const lit: RGB = [tmpL[0] * m, tmpL[1] * m, tmpL[2] * m];
      r.world.wallQuad(rod, x + ux * from, z + uz * from, px, pz, h - th, h + th, 0, 0, Math.min(rod.w, rad * 32), rod.h, lit);
      r.world.quad(rod, [x + ux * from - uz * th, h, z + uz * from + ux * th], [px - uz * th, h, pz + ux * th], [px + uz * th, h, pz - ux * th], [x + ux * from + uz * th, h, z + uz * from - ux * th], 0, 0, Math.min(rod.w, rad * 32), rod.h, lit);
      const head = r.rects['tu_trabant' + (i % 5)];
      r.lights.sample(px, h, pz, tmpL, 0.5);
      r.world.billboard(head, rx, rz, px, h - (head.h - 18) * PX, pz, head.w * PX, head.h * PX, tmpL);
    }
  }
}
