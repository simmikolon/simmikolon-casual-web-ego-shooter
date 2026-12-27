// Der Helm: wie er sitzt und nachfedert – und was auf seinem Visier klebt und herunterläuft.
// Das Glas ist ein Bild in der Auflösung des Spiels (vier Bytes je Pixel: Farbe und Dicke dessen, was
// darauf klebt). Hier wird hineingemalt, der Shader macht daraus Kleckse mit Kante und Glanz.
import type { Camera, RGB, VisorParams } from '../gfx/renderer';
import { HELM_SHELL, LENS_EDGE, type VisorArt } from '../art/visor';
import { angDiff, clamp, damp, rand } from '../core/util';
import type { Game } from './game';

/** So weit (Schritt) spritzt es vom Getroffenen bis aufs Visier */
const SPLASH_RANGE = 3.4;
/** Das eigene Blut ist dunkler als alles, was aus der Brut kommt */
const OWN: RGB = [0.86, 0.06, 0.1];
/** Alle so viele Sekunden wird alles auf dem Glas um eine Stufe dünner (255 Stufen: ein dicker Klecks hält gut 11 Sekunden) */
const DRY_STEP = 0.045;
/** Dicke der Spur, die ein Rinnsal hinter sich lässt */
const TRAIL = 118;
const MAX_DRIPS = 48;
/** So lange (s) dauert das Aufsetzen, das Absetzen und das Hochfahren der Anzeigen */
const SEAT_TIME = 0.55,
  LIFT_TIME = 0.32,
  BOOT_TIME = 0.5;
/** Feder und Dämpfung, an denen der Helm hängt: gut zwei Schwingungen je Sekunde, nach einer ist Ruhe */
const SPRING = 170,
  DRAG = 13;
/** Dreht sich der Blick, hinkt der Helm nach (Pixel je rad/s, höchstens SWAY_MAX) und neigt sich (Bogenmaß je rad/s, höchstens TILT_MAX) */
const SWAY_TURN = 1.5,
  SWAY_MAX = 11,
  TILT_TURN = 0.0034,
  TILT_MAX = 0.026;
/** Bewegungsunschärfe: Belichtungszeit (s), angenommene Entfernung der Welt (Schritt) und die längste Spur (Pixel) */
const SHUTTER = 0.007,
  BLUR_DEPTH = 5,
  BLUR_MAX = 9;

/** Ein Rinnsal: läuft stockend nach unten und zieht eine dünne Spur */
interface Drip {
  x: number;
  y: number;
  /** Bruchteil des nächsten Pixels */
  f: number;
  v: number;
  vt: number;
  /** wie viele Pixel es noch reicht */
  m: number;
  col: RGB;
  /** > 0: es hängt noch */
  hold: number;
  next: number;
  wide: boolean;
}

export class Helm {
  /** Tangens des halben senkrechten Blickwinkels (aus der Einstellung „Sichtfeld“) */
  tanY = Math.tan(Math.PI / 6);
  /** Stärke der Bewegungsunschärfe (Einstellung): 0 = aus, 1 = wie gedacht */
  blurAmt = 1;
  /** Stärke, mit der er bei Treffern scheppert (Einstellung „Wackeln“) */
  joltAmt = 1;
  /** Unschärfe zum Rand hin, die nicht von der Bewegung kommt: Rammstöße und nahe Explosionen (feel.ts) */
  rushBlur = 0;
  /** 0 = abgesetzt, 1 = sitzt */
  seat = 0;
  /** 0..1: die Anzeigen fahren hoch */
  power = 0;
  /** 0..1: Sprünge im Glas – sie wachsen, je weniger Leben bleibt */
  crack = 0;
  /** > 0: ein Treffer stört die Anzeigen */
  glitch = 0;
  // Der Helm hängt an Gurten, nicht am Schädel: Versatz gegen die Welt (Pixel) und Neigung (Bogenmaß),
  // jeweils mit ihrer Geschwindigkeit – er hinkt jeder Bewegung des Kopfes nach und federt aus.
  private sx = 0;
  private sy = 0;
  private tilt = 0;
  private vx = 0;
  private vy = 0;
  private vt = 0;
  // Bewegung des Kopfes, geglättet (die Maus liefert Stöße): Drehung (rad/s), dann vorwärts,
  // seitwärts und aufwärts (Schritt/s) – und wo er im letzten Bild war
  private turn = 0;
  private fwd = 0;
  private lat = 0;
  private rise = 0;
  private seen = false;
  private lx = 0;
  private ly = 0;
  private lz = 0;
  private lyaw = 0;
  private w = 0;
  private h = 0;
  /** das Glas (siehe oben) – und ob sich seit dem letzten Hochladen etwas getan hat */
  glass = new Uint8Array(0);
  dirty = false;
  private mask = new Uint8Array(0);
  private drips: Drip[] = [];
  private wet = false;
  private dryT = 0;

  get width(): number {
    return this.w;
  }

  /** Neues Glas für ein neues Bildformat; was darauf klebte, ist weg. */
  fit(art: VisorArt): void {
    this.w = art.w;
    this.h = art.h;
    this.glass = new Uint8Array(art.w * art.h * 4);
    this.mask = new Uint8Array(art.w * art.h);
    for (let i = 0; i < this.mask.length; i++) this.mask[i] = art.lens[i * 4] > LENS_EDGE ? 1 : 0;
    this.drips.length = 0;
    this.wet = false;
    this.dirty = true;
  }

  /** Frischer Helm für eine neue Partie: sauberes, heiles Glas – und er wird neu aufgesetzt. */
  reset(): void {
    this.glass.fill(0);
    this.drips.length = 0;
    this.wet = false;
    this.dirty = true;
    this.crack = 0;
    this.glitch = 0;
    this.seat = 0;
    this.power = 0;
    this.sx = this.sy = this.tilt = 0;
    this.vx = this.vy = this.vt = 0;
    this.turn = this.fwd = this.lat = this.rise = 0;
    this.seen = false;
  }

  /**
   * worn: der Helm soll sitzen. live: es wird gespielt (sonst steht alles still, nur aufsetzen und
   * absetzen lässt er sich). Liefert 1, wenn er in diesem Augenblick einrastet, -1, wenn er abgenommen
   * wird, sonst 0 – für den Ton dazu.
   */
  update(dt: number, g: Game, cam: Camera, worn: boolean, live: boolean): number {
    const was = this.seat;
    this.seat = worn ? Math.min(1, this.seat + dt / SEAT_TIME) : Math.max(0, this.seat - dt / LIFT_TIME);
    this.power = worn && this.seat >= 1 ? Math.min(1, this.power + dt / BOOT_TIME) : 0;
    const event = worn && was < 1 && this.seat >= 1 ? 1 : !worn && was >= 1 ? -1 : 0;
    if (!live) {
      // in Pause und Menüs steht alles still: der Helm kommt zur Ruhe, nichts verwischt
      this.sx = damp(this.sx, 0, 12, dt);
      this.sy = damp(this.sy, 0, 12, dt);
      this.tilt = damp(this.tilt, 0, 12, dt);
      this.vx = this.vy = this.vt = 0;
      this.turn = this.fwd = this.lat = this.rise = 0;
      this.seen = false;
      g.spatter.length = 0;
      return event;
    }
    this.track(dt, cam);
    // der Helm sitzt nicht bombenfest: er hinkt jeder Drehung nach und schwingt aus, neigt sich in
    // sie hinein, wippt im Schritt, sackt beim Steigen und scheppert bei Treffern
    const jolt = g.dead ? 0 : g.shake * 2.2 * this.joltAmt;
    const bob = Math.abs(Math.sin(g.bobT * 0.5)) * 1.7 * g.bobAmp;
    const tx = clamp(-this.turn * SWAY_TURN - this.lat * 0.45, -SWAY_MAX, SWAY_MAX) + (Math.random() - 0.5) * jolt;
    const ty = clamp(this.rise * 1.1, -5, 5) + bob + (Math.random() - 0.5) * jolt;
    const tt = clamp(this.turn * TILT_TURN + this.lat * 0.0012, -TILT_MAX, TILT_MAX);
    // (in kleinen Schritten gerechnet, damit die Feder auch bei wenigen Bildern je Sekunde ruhig bleibt)
    for (let left = Math.min(dt, 0.1); left > 0; left -= 0.008) {
      const h = Math.min(left, 0.008);
      this.vx += (SPRING * (tx - this.sx) - DRAG * this.vx) * h;
      this.vy += (SPRING * (ty - this.sy) - DRAG * this.vy) * h;
      this.vt += (SPRING * (tt - this.tilt) - DRAG * this.vt) * h;
      this.sx += this.vx * h;
      this.sy += this.vy * h;
      this.tilt += this.vt * h;
    }
    this.glitch = Math.max(0, this.glitch - dt * 3.2);
    // Sprünge: ab der Hälfte des Lebens reißt das Glas, kurz vor dem Ende ist es übersät; Heilung flickt es langsam
    const want = g.dead ? 1 : clamp(1.15 - (2 * g.hp) / g.maxHp, 0, 1);
    this.crack = damp(this.crack, want, want > this.crack ? 7 : 0.8, dt);
    if (this.seat >= 1) this.take(g, cam);
    g.spatter.length = 0;
    this.run(dt);
    return event;
  }

  /** Misst, wie schnell sich der Kopf seit dem letzten Bild gedreht und bewegt hat. */
  private track(dt: number, cam: Camera): void {
    let turn = 0,
      fwd = 0,
      lat = 0,
      rise = 0;
    const dx = cam.x - this.lx,
      dz = cam.z - this.lz;
    // ein Satz über mehrere Schritte ist kein Laufen (neue Partie, zweites Leben)
    if (this.seen && dt > 0 && Math.hypot(dx, dz) < 3) {
      const fx = Math.cos(cam.yaw),
        fz = Math.sin(cam.yaw);
      turn = clamp(angDiff(cam.yaw, this.lyaw) / dt, -16, 16);
      fwd = (dx * fx + dz * fz) / dt;
      lat = (-dx * fz + dz * fx) / dt;
      rise = (cam.y - this.ly) / dt;
    }
    this.seen = true;
    this.lx = cam.x;
    this.ly = cam.y;
    this.lz = cam.z;
    this.lyaw = cam.yaw;
    this.turn = damp(this.turn, turn, 22, dt);
    this.fwd = damp(this.fwd, fwd, 18, dt);
    this.lat = damp(this.lat, lat, 18, dt);
    this.rise = damp(this.rise, rise, 18, dt);
  }

  /** Was der Shader vom Helm wissen muss. menu: statt der Anzeigen steht ein Menü im Bild – das bleibt gerade und vorn. */
  params(menu: boolean, light: RGB, flash: number): VisorParams {
    const s = this.seat;
    // aufgesetzt wird mit Schwung (er federt kurz nach), abgenommen zügig
    const back = 1 + 1.6 * (s - 1) ** 3 + 0.6 * (s - 1) ** 2;
    const lift = Math.round((1 - back) * (this.h + HELM_SHELL));
    const sx = Math.round(this.sx),
      sy = Math.round(this.sy);
    const mb = this.blur(this.h);
    return {
      strength: s * s * (3 - 2 * s),
      lift,
      swayX: sx,
      swayY: sy,
      // die Anzeigen stehen im Glas, nicht auf dem Rahmen: sie machen nur die halbe Bewegung mit
      hudX: menu ? 0 : Math.round(this.sx * 0.5),
      hudY: menu ? 0 : Math.round(this.sy * 0.5),
      tilt: this.tilt,
      blurX: mb.x,
      blurY: mb.y,
      zoom: mb.zoom,
      bend: menu ? 0 : 1,
      crack: this.crack,
      power: menu ? 1 : this.power,
      glitch: menu ? 0 : this.glitch,
      menu,
      light,
      flash,
    };
  }

  /**
   * Bewegungsunschärfe für ein Bild der Höhe h (Pixel) – mit Helm wie ohne: so weit zieht in der Zeit
   * einer Belichtung vorbei, was im Bild steht. Beim Drehen alles gleich weit, beim Laufen nimmt man eine
   * mittlere Entfernung an. Außerhalb des Spiels (Pause, Menüs) steht alles still.
   */
  blur(h: number): { x: number; y: number; zoom: number } {
    const k = this.blurAmt;
    const focal = h / 2 / this.tanY;
    const pan = (this.turn * focal + (this.lat * focal) / BLUR_DEPTH) * SHUTTER;
    return {
      x: clamp(pan, -BLUR_MAX, BLUR_MAX) * k,
      y: clamp(((this.rise * focal) / BLUR_DEPTH) * SHUTTER, -3, 3) * k,
      zoom: (clamp((Math.abs(this.fwd) / BLUR_DEPTH) * SHUTTER * 2, 0, 0.055) + this.rushBlur) * k,
    };
  }

  /** Holt ab, was im Spiel gespritzt hat, und bringt es dorthin aufs Glas, wo man es gesehen hat. */
  private take(g: Game, cam: Camera): void {
    const fx = Math.cos(cam.yaw),
      fz = Math.sin(cam.yaw);
    const tanX = (this.tanY * this.w) / this.h;
    for (const s of g.spatter) {
      const dx = s.x - cam.x,
        dz = s.z - cam.z;
      const dist = Math.hypot(dx, dz);
      if (s.own) {
        // der eigene Treffer: von vorn klatscht es dorthin, woher der Schlag kam – sonst an den Rand jener Seite
        const rel = angDiff(Math.atan2(dz, dx), cam.yaw);
        const side = Math.abs(rel) < 0.9 ? clamp(rel / 0.9, -1, 1) * 0.36 : (rel > 0 ? 1 : -1) * rand(0.3, 0.43);
        const x = this.w * (0.5 + side) + rand(-10, 10),
          y = this.h * rand(0.24, 0.66);
        this.splat(x, y, clamp(2.2 + s.amt * 3.2, 2.2, 8.5), OWN);
        this.glitch = Math.min(1, this.glitch + 0.45 + s.amt * 0.3);
        continue;
      }
      const fwd = dx * fx + dz * fz,
        lat = -dx * fz + dz * fx;
      if (dist > SPLASH_RANGE || fwd < 0.12) continue;
      const nx = lat / (fwd * tanX),
        ny = (cam.y - s.y) / (fwd * this.tanY);
      if (Math.abs(nx) > 1.2) continue;
      const near = 1 - dist / SPLASH_RANGE;
      const x = this.w * (0.5 + clamp(nx, -1, 1) * 0.42),
        y = this.h * (0.5 + clamp(ny, -1, 1) * 0.36);
      if (s.fine) {
        // die Kettensäge: ein feiner Sprühnebel, kaum ein Tropfen läuft
        this.spray(x, y, 2 + Math.round(4 * near * s.amt), 26, s.col);
        continue;
      }
      const size = clamp((1.6 + 6.5 * near) * Math.sqrt(s.amt), 1.4, 10);
      this.splat(x + rand(-8, 8), y + rand(-10, 10), size, s.col);
      // was groß war und nah, hinterlässt mehr als einen Fleck
      if (size > 6) for (let i = 0; i < 2; i++) this.splat(x + rand(-46, 46), y + rand(-34, 34), size * rand(0.3, 0.55), s.col);
    }
  }

  // ---------------------------------------------------------------- Malen

  private dab(x: number, y: number, a: number, col: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (!this.mask[i]) return;
    const d = this.glass,
      j = i * 4;
    const old = d[j + 3];
    // die Farbe mischt sich nach Dicke: ein frischer Klecks überdeckt eine dünne Spur
    const k = old === 0 ? 1 : a / (a + old);
    d[j] += (col[0] * 255 - d[j]) * k;
    d[j + 1] += (col[1] * 255 - d[j + 1]) * k;
    d[j + 2] += (col[2] * 255 - d[j + 2]) * k;
    d[j + 3] = Math.min(255, Math.max(old, a) + (old > 0 ? a * 0.2 : 0));
    this.dirty = this.wet = true;
  }

  private thick(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.glass[(y * this.w + x) * 4 + 3];
  }

  /** Ein Klecks mit unruhigem Rand: zur Kante hin dünner. */
  private blob(cx: number, cy: number, r: number, col: RGB, a = 255): void {
    const p1 = Math.random() * 6.283,
      p2 = Math.random() * 6.283;
    const R = Math.ceil(r * 1.4) + 1;
    for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
      for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
        const dx = x + 0.5 - cx,
          dy = y + 0.5 - cy;
        const ang = Math.atan2(dy, dx);
        const rr = r * (1 + 0.22 * Math.sin(ang * 3 + p1) + 0.16 * Math.sin(ang * 5 + p2));
        const d = Math.hypot(dx, dy);
        if (d <= rr) this.dab(x, y, d > rr - 1.1 && r > 1.6 ? a * 0.62 : a, col);
      }
    }
  }

  /** Ein Spritzer: der Klecks, Tropfen ringsum und, wenn er satt genug ist, Rinnsale nach unten. */
  splat(cx: number, cy: number, size: number, col: RGB): void {
    this.blob(cx, cy, size, col);
    const n = 2 + Math.round(size * rand(1.1, 2.1));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const far = size * (1.35 + Math.random() * Math.random() * 3.4);
      const px = cx + Math.cos(a) * far,
        py = cy + Math.sin(a) * far * 0.85;
      this.blob(px, py, Math.max(0.6, size * rand(0.1, 0.3)), col, 190 + Math.random() * 65);
      // weit geflogene Tropfen ziehen einen kurzen Strich hinter sich her
      if (far > size * 2.2) for (let s = 1; s <= 1 + Math.floor(Math.random() * 3); s++) this.dab(Math.round(px - Math.cos(a) * s), Math.round(py - Math.sin(a) * s), 150, col);
    }
    const runs = size > 2.6 ? Math.round((size / 3.4) * rand(0.5, 1.3)) : Math.random() < 0.3 ? 1 : 0;
    for (let i = 0; i < runs && this.drips.length < MAX_DRIPS; i++) {
      this.drips.push({
        x: Math.round(cx + rand(-0.7, 0.7) * size),
        y: Math.round(cy + rand(0.1, 0.8) * size),
        f: 0,
        v: 0,
        vt: rand(8, 30),
        m: size * rand(5, 12),
        col,
        hold: rand(0.1, 1.3),
        next: rand(0.3, 0.9),
        wide: size > 5 && Math.random() < 0.5,
      });
    }
  }

  /** Feiner Sprühnebel: n Tröpfchen im Umkreis von r Pixeln. */
  spray(cx: number, cy: number, n: number, r: number, col: RGB): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        d = r * Math.sqrt(Math.random());
      const x = cx + Math.cos(a) * d,
        y = cy + Math.sin(a) * d * 0.8;
      this.blob(x, y, rand(0.6, 1.7), col, 170 + Math.random() * 85);
      if (Math.random() < 0.06 && this.drips.length < MAX_DRIPS) {
        this.drips.push({ x: Math.round(x), y: Math.round(y), f: 0, v: 0, vt: rand(8, 22), m: rand(8, 26), col, hold: rand(0.2, 1.4), next: rand(0.3, 0.9), wide: false });
      }
    }
  }

  // ---------------------------------------------------------------- Laufen und Trocknen

  private run(dt: number): void {
    const W = this.w;
    for (const d of this.drips) {
      if (d.hold > 0) {
        d.hold -= dt;
        continue;
      }
      // Rinnsale stocken und laufen wieder los; je mehr sie tragen, desto schneller
      d.next -= dt;
      if (d.next <= 0) {
        d.next = rand(0.25, 0.9);
        d.vt = rand(7, 30) * (0.6 + d.m / 70);
        if (Math.random() < 0.22) {
          d.hold = rand(0.15, 0.6);
          d.v *= 0.25;
        }
      }
      d.v = damp(d.v, d.vt, 3, dt);
      d.f += d.v * dt;
      while (d.f >= 1 && d.m > 0) {
        d.f -= 1;
        // hinter dem Tropfen bleibt nur eine dünne Spur
        const ti = ((d.y - 2) * W + d.x) * 4 + 3;
        if (d.y >= 2 && this.glass[ti] > TRAIL) this.glass[ti] = TRAIL + Math.random() * 30;
        d.y++;
        if (Math.random() < 0.07) d.x += Math.random() < 0.5 ? -1 : 1;
        if (d.x < 0 || d.x >= W || d.y >= this.h || !this.mask[d.y * W + d.x]) {
          // unten am Rahmen staut es sich
          this.blob(d.x + 0.5, d.y - 0.5, 1.7, d.col);
          d.m = 0;
          break;
        }
        // was schon dort klebt, nimmt er mit
        if (this.thick(d.x, d.y) > 90) d.m += 1.4;
        this.dab(d.x, d.y, 255, d.col);
        this.dab(d.x, d.y - 1, 255, d.col);
        if (d.wide) this.dab(d.x + 1, d.y, 225, d.col);
        d.m -= 1;
      }
    }
    for (let i = this.drips.length - 1; i >= 0; i--) if (this.drips[i].m <= 0) this.drips.splice(i, 1);
    if (!this.wet) return;
    this.dryT += dt;
    let steps = Math.min(4, Math.floor(this.dryT / DRY_STEP));
    if (steps === 0) return;
    this.dryT -= steps * DRY_STEP;
    const g = this.glass;
    let any = false;
    for (; steps > 0; steps--) {
      any = false;
      for (let i = 3; i < g.length; i += 4) {
        if (g[i] === 0) continue;
        g[i]--;
        any = true;
      }
    }
    this.wet = any || this.drips.length > 0;
    this.dirty = true;
  }
}
