// Der Strahl des Lasers. Er fliegt nicht, er steht: vom Maul bis zur nächsten Mauer, und wer darin ist, verbrennt, auch der dahinter. Je länger er
// brennt, desto heißer wird er (heiss, 0..1) und desto tiefer schneidet er; lässt man los, kühlt er schnell wieder ab. Wer ihn hält, statt zu
// tippen, bekommt also mehr für seinen Kristall.
//
// Die zweite Taste gibt die ganze Hitze auf einmal her (stoesst): eine breite Bahn statt eines dünnen Strahls, quer durch alle, die darin stehen.
// Danach ist er kalt und muss sich kurz sammeln.
//
// Von außen: das Arsenal ruft update (jedes Bild), brennt (im Takt seiner Schüsse) und stoesst, Rules lights und draw; hud/arsenal.ts sagt, wo im Bild gerade
// das Maul ist (maul), damit der Strahl auch beim Gehen genau daraus kommt.
import { clamp, rand } from '../../core/util';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { EYE, S_DYING } from '../common';
import type { WaffenDef } from '../data/arsenal';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import { IMPACT } from './gun';

const WEIT = 40;
/** Alle so viele Sekunden ein neues Stück Summen */
const SUMMT = 0.1;
/** So steil kippt er höchstens, um einen Kleinen oder einen in der Luft zu fassen */
const STEIL = 0.45;
/** Der Stoß: ab so viel Hitze (0..1) geht es, so viel richtet er bei voller an, so weit (Schritt) reicht er nach jeder Seite, so hart wirft er zur Seite */
const REIF = 0.3,
  LADUNG = 14,
  BREIT = 0.75,
  WURF = 5.5;
/** ... so lange (s) sieht man ihn, und so lange muss sich der Laser danach sammeln */
const LEUCHTET = 0.34,
  SAMMELT = 0.5;

export class Laser {
  /** 0..1 */
  heiss = 0;
  /** steht der Strahl gerade? */
  an = false;
  /** wo das Maul ist (Kameraraum), wenn das Bild es genauer weiß als die Zahlen der Waffe */
  maul: V3 | null = null;
  /** So lange (s) sammelt er sich noch nach einem Stoß, und so lange sieht man den noch */
  private pause = 0;
  private stossT = 0;
  private stossK = 0;
  private vorn: V3 = [0.11, -0.08, 0.5];
  private col: RGB = [1, 1, 1];
  private neigt = 0;
  private summt = 0;
  private brand = 0;
  private t = 0;

  constructor(private readonly g: Game) {}

  /** Heiß genug für einen Stoß? */
  get reif(): boolean {
    return this.heiss >= REIF;
  }
  /** Nach einem Stoß: Er kann gerade nicht */
  get kalt(): boolean {
    return this.pause > 0;
  }
  /** Ein Stoß steht noch in der Luft (1 = eben erst, 0 = vorbei) */
  get stoss(): number {
    return this.stossT / LEUCHTET;
  }

  /** `an`: der Finger liegt am Abzug, und es ist etwas im Kristall */
  update(dt: number, strahl: WaffenDef['strahl'], an: boolean): void {
    const { g } = this;
    this.t += dt;
    this.pause = Math.max(0, this.pause - dt);
    this.stossT = Math.max(0, this.stossT - dt);
    if (!strahl) {
      an = false;
      this.pause = this.stossT = 0;
    }
    if (an !== this.an) {
      this.an = an;
      g.sfx.play(an ? klang.zuendet : klang.erlischt, this.heiss);
      this.summt = 0;
      if (an) this.neigt = this.neigung();
    }
    this.heiss = clamp(this.heiss + (an ? dt / strahl!.an : -dt / (strahl?.aus ?? 0.8)), 0, 1);
    if (!an) return;
    // (er springt nicht von einem zum nächsten, er schwenkt)
    this.neigt += (this.neigung() - this.neigt) * Math.min(1, dt * 16);
    if ((this.summt -= dt) <= 0) {
      this.summt = SUMMT;
      g.sfx.play(klang.strahl, this.heiss);
    }
    // wo er auftrifft, glüht der Stein nach, und es spritzt
    const { x, y, z, boden } = this.ende();
    if (Math.random() < dt * 40) g.parts.spawn(x, y, z, rand(-2, 2), rand(0.4, 3), rand(-2, 2), rand(0.2, 0.5), 0.026, Math.random() < 0.4 ? [1, 0.95, 0.6] : this.col, 7, 1, true);
    if ((this.brand -= dt) <= 0) {
      this.brand = 0.09;
      g.fumes.spark(x, y, z, this.col, 0.55 + 0.5 * this.heiss, 0.14);
      if (boden) g.sootMark(x, z, 0.4, [0.05, 0.12, 0.05]);
    }
  }

  /** Einmal im Takt: Alles auf seiner Bahn bekommt seinen Teil */
  brennt(mz: V3, dmg: number, col: RGB): void {
    const { g } = this;
    this.vorn = mz;
    this.col = col;
    const dx = Math.cos(g.yaw),
      dz = Math.sin(g.yaw);
    const bis = g.arena.ray(g.x, g.z, dx, dz, WEIT, g.arena.shot);
    g.turm?.glas.schuss(g.x, g.z, g.x + dx * bis, g.z + dz * bis);
    g.gun.ray(g.yaw, col, null, mz, true, dmg, WEIT, 0.12, IMPACT, true);
    // (die Leuchtspur einer Kugel braucht er nicht: Er zeichnet sich selbst)
    g.tracers.pop();
    let n = 0;
    for (const e of g.enemies) {
      const t = this.trifft(e, dx, dz);
      if (t < 0 || ++n > 6) continue;
      // (sonst stünde er da wie aus Kreide)
      e.flash = Math.min(e.flash, 0.5);
      const y = this.hoehe(t);
      g.fumes.spark(g.x + dx * t, y, g.z + dz * t, col, 0.5 + 0.45 * this.heiss, 0.12);
      if (Math.random() < 0.7) g.parts.burst(g.x + dx * t, y, g.z + dz * t, 2, col, 3, 0.35, 0.026, 2, 1, true);
    }
  }

  /** Alle Hitze auf einmal: Wer in der Bahn steht, bekommt sie ab und fliegt zur Seite. `mal`: schwere Munition */
  stoesst(mz: V3, mal: number, col: RGB): void {
    const { g, heiss } = this;
    this.vorn = mz;
    this.col = col;
    this.neigt = this.neigung();
    this.stossT = LEUCHTET;
    this.stossK = heiss;
    this.pause = SAMMELT;
    this.heiss = 0;
    const A = g.arena;
    const dx = Math.cos(g.yaw),
      dz = Math.sin(g.yaw);
    const wand = A.ray(g.x, g.z, dx, dz, WEIT, A.shot);
    g.turm?.glas.schuss(g.x, g.z, g.x + dx * wand, g.z + dz * wand);
    for (const e of [...g.enemies]) {
      if (!g.solidFoe(e)) continue;
      const ex = e.x - g.x,
        ez = e.z - g.z;
      const t = ex * dx + ez * dz,
        quer = ez * dx - ex * dz;
      if (t < 0 || t > wand + e.def.hitR || Math.abs(quer) > BREIT + e.def.hitR || !A.los(g.x, g.z, e.x, e.z, A.shot)) continue;
      const seite = quer < 0 ? -1 : 1;
      if (e.type !== 'lord') {
        const p = WURF * heiss * (0.3 + 0.7 * Math.min(1, e.def.knock / 3.2));
        e.kx += (dx * 0.6 - dz * seite) * p;
        e.kz += (dz * 0.6 + dx * seite) * p;
      }
      const y = e.y + e.def.fly + e.def.h * 0.5;
      g.marauder.spark(e);
      g.damage(e, LADUNG * heiss * mal, dx, dz, e.x, y, e.z, true, true);
      g.parts.burst(e.x, y, e.z, 9, col, 5, 0.45, 0.03, 2, 1, true);
      g.fumes.spark(e.x, y, e.z, col, 1.3, 0.2);
    }
    if (g.shots.list.length) for (let d = 1; d < wand; d += 1.5) g.gun.quell(g.x + dx * d, g.z + dz * d, BREIT + 0.4);
    const { x, y, z, boden } = this.ende();
    g.parts.burst(x, y, z, 26, col, 7, 0.6, 0.032, 3, 1, true);
    g.flashes.push({ x: x - dx * 0.3, y, z: z - dz * 0.3, radius: 9, col: [col[0] * 0.8, col[1], col[2] * 0.8], t: 0, life: 0.3, ball: 0.3 * heiss, far: 1.4 });
    if (boden) g.sootMark(x, z, 1.4, [0.05, 0.12, 0.05]);
    g.feel.blast(x, z, 0.5 * heiss);
    g.sfx.play(klang.stoss, heiss);
  }

  private trifft(e: Enemy, dx: number, dz: number): number {
    return e.state === S_DYING ? -1 : this.g.rayHit(e, dx, dz, this.g.arena.ray(this.g.x, this.g.z, dx, dz, WEIT, this.g.arena.shot));
  }

  private get auge(): number {
    return this.g.eyeY + EYE + this.vorn[1];
  }
  private hoehe(t: number): number {
    return this.auge + this.neigt * t;
  }
  /** Er liegt waagerecht – es sei denn, der Vorderste ist dafür zu klein oder fliegt darüber */
  private neigung(): number {
    const { g } = this;
    const dx = Math.cos(g.yaw),
      dz = Math.sin(g.yaw);
    let best: Enemy | null = null,
      bt = Infinity;
    for (const e of g.enemies) {
      const t = this.trifft(e, dx, dz);
      if (t < 0 || t >= bt) continue;
      best = e;
      bt = t;
    }
    if (!best) return 0;
    const fuss = best.y + best.def.fly;
    const y = clamp(this.auge, fuss + best.def.h * 0.25, fuss + best.def.h * 0.8);
    return clamp((y - this.auge) / Math.max(bt, 0.8), -STEIL, STEIL);
  }

  /** Wo er zu Ende ist: an der Mauer oder, wenn er kippt, am Boden */
  private ende(): { x: number; y: number; z: number; boden: boolean } {
    const { g } = this;
    const A = g.arena;
    const dx = Math.cos(g.yaw),
      dz = Math.sin(g.yaw);
    let t = A.rayLevel(g.x, g.z, this.auge, dx, dz, WEIT);
    const tief = this.neigt < -0.001 ? (this.auge - g.y - 0.03) / -this.neigt : Infinity;
    // (über der Leere ist da keiner)
    const boden = tief < t && !A.inAbyss(g.x + dx * tief, g.z + dz * tief);
    if (boden) t = tief;
    // (ein Stück vor der Mauer, damit es nicht in ihr glüht)
    else t = Math.max(0.3, t - 0.05);
    return { x: g.x + dx * t, y: this.hoehe(t), z: g.z + dz * t, boden };
  }

  /** Er beginnt am Maul */
  private anfang(): V3 {
    const { g } = this;
    const [r, h, v] = this.maul ?? this.vorn;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    return [g.x + fx * v - fz * r, g.eyeY + EYE + h, g.z + fz * v + fx * r];
  }

  lights(L: LightSet): void {
    if (!this.an && this.stossT <= 0) return;
    const { x, y, z } = this.ende();
    const [ax, , az] = this.anfang();
    const k = this.stossT > 0 ? 2.4 * this.stoss * this.stossK : (0.7 + 0.7 * this.heiss) * (0.9 + 0.1 * Math.sin(this.t * 70));
    const [r, g, b] = this.col;
    L.add(x, y, z, 5 + 2 * this.heiss, r * k, g * k, b * k);
    // (auch unterwegs wirft er Licht)
    const d = Math.hypot(x - ax, z - az);
    for (let i = 1; i <= 2 && d > 5 * i; i++) L.add(ax + ((x - ax) * i) / 3, y, az + ((z - az) * i) / 3, 4, r * k * 0.5, g * k * 0.5, b * k * 0.5);
  }

  draw(r: Renderer, rx: number, rz: number, cam: Camera): void {
    if (this.stossT > 0) {
      this.bahn(r, rx, rz, cam);
      return;
    }
    if (!this.an) return;
    const A = this.anfang(),
      E = this.ende();
    const { heiss, t } = this;
    const [cr, cg, cb] = this.col;
    const zuckt = 1 + 0.14 * Math.sin(t * 95) + 0.08 * Math.sin(t * 61);
    const dick = (0.018 + 0.03 * heiss) * zuckt;
    // (kalt ist auch sein Kern noch grün, heiß wird er weiß)
    const weiss = 0.55 * heiss;
    const at = (k: number): V3 => [A[0] + (E.x - A[0]) * k, A[1] + (E.y - A[1]) * k, A[2] + (E.z - A[2]) * k];
    const lang = Math.hypot(E.x - A[0], E.z - A[2]) || 1;
    // (nah am Auge ändert sich seine Breite schnell: in kurzen Stücken, weiter hinten in langen)
    const S = [0, 0.4, 1.1, 2.4, 5, 10, 20, 40].map((d) => Math.min(1, d / lang));
    const breit = ([x, y, z]: V3): number => clamp(Math.hypot(x - cam.x, y - cam.y, z - cam.z) / 4, 0.16, 2.6);
    for (let i = 0; i + 1 < S.length && S[i] < 1; i++) {
      const p = at(S[i]),
        q = at(S[i + 1]);
      const bp = breit(p) * dick,
        bq = breit(q) * dick;
      r.add.beam(...p, ...q, cam.x, cam.y, cam.z, bp * 4.6, cr, cg, cb, 0.13 + 0.07 * heiss, bq * 4.6);
      r.add.beam(...p, ...q, cam.x, cam.y, cam.z, bp * 2, cr * 0.7, cg, cb * 0.7, 0.5, bq * 2);
      r.add.beam(...p, ...q, cam.x, cam.y, cam.z, bp * 0.75, 0.42 + weiss, 1, 0.42 + weiss, 0.9, bq * 0.75);
    }
    // Wellen aus Licht jagen hindurch
    for (let i = 0; i < 3; i++) {
      const k = (t * 34 + (i * lang) / 3) % lang;
      const p = at(k / lang),
        q = at(Math.min(1, (k + 0.9) / lang));
      r.add.beam(...p, ...q, cam.x, cam.y, cam.z, breit(p) * dick * 2.6, cr, cg, cb, 0.4, breit(q) * dick * 1.2);
    }
    const w = (0.2 + 0.26 * heiss) * zuckt;
    r.add.disc(rx, rz, E.x, E.y, E.z, w * 2.4, cr, cg, cb, 0.34);
    r.add.disc(rx, rz, E.x, E.y, E.z, w, 0.85, 1, 0.8, 0.8);
  }

  /** Der Stoß: Am Maul ist er so dünn wie der Strahl, dann reißt er auf und fällt in sich zusammen; Ringe aus Licht jagen ihm nach */
  private bahn(r: Renderer, rx: number, rz: number, cam: Camera): void {
    const A = this.anfang(),
      E = this.ende();
    const { stoss, stossK, t } = this;
    const [cr, cg, cb] = this.col;
    const lang = Math.hypot(E.x - A[0], E.z - A[2]) || 1;
    const at = (d: number): V3 => {
      const k = Math.min(1, d / lang);
      return [A[0] + (E.x - A[0]) * k, A[1] + (E.y - A[1]) * k, A[2] + (E.z - A[2]) * k];
    };
    const auf = stoss * stoss * (0.55 + 0.45 * stossK) * (1 + 0.1 * Math.sin(t * 110));
    // (weiter hinten ist er so breit wie die Bahn, die er schneidet; nah am Auge verdeckte er sonst alles)
    const breit = (d: number): number => Math.min(BREIT, 0.012 + 0.062 * d) * (0.12 + auf);
    const S = [0, 0.5, 1.2, 2.4, 4, 7, 11, 17, 26, 40];
    for (let i = 0; i + 1 < S.length && S[i] < lang; i++) {
      const p = at(S[i]),
        q = at(S[i + 1]);
      const b0 = breit(S[i]),
        b1 = breit(Math.min(lang, S[i + 1]));
      r.add.beam(...p, ...q, cam.x, cam.y, cam.z, b0 * 1.7, cr * 0.7, cg * 0.9, cb * 0.7, 0.24 * Math.min(1, stoss * 2), b1 * 1.7);
      r.add.beam(...p, ...q, cam.x, cam.y, cam.z, b0, cr * 0.6, cg * 0.9, cb * 0.6, 0.6, b1);
      r.add.beam(...p, ...q, cam.x, cam.y, cam.z, b0 * 0.36, 0.66, 1, 0.6, 0.9, b1 * 0.36);
    }
    const weit = (1 - stoss) * 30;
    for (let i = 0; i < 4; i++) {
      const d = weit + 1.5 + i * 2.2;
      if (d > lang) continue;
      const p = at(d);
      r.add.disc(rx, rz, ...p, breit(d) * 2 + 0.08, cr, cg, cb, 0.3 * stoss);
    }
    const w = 0.35 + 1.1 * auf;
    r.add.disc(rx, rz, E.x, E.y, E.z, w * 1.6, cr, cg, cb, 0.4 * Math.min(1, stoss * 2));
    r.add.disc(rx, rz, E.x, E.y, E.z, w * 0.7, 0.85, 1, 0.8, 0.9 * Math.min(1, stoss * 2));
  }
}
