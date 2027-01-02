// Der Auftritt: Ein Fürst, den man schon sieht, ehe er kommt. Er treibt in einem großen Becken am Ende des Saals und schaut heraus. Während der Welle
// klopft er, und mit jedem Mal hat das Glas mehr Risse. Kündigt die Regie ihn an (Director.bossIn), spritzt es aus den Rissen; dann platzt das Becken, das
// Wasser reißt alles mit, und er steht da, wo er eben noch schwamm. Bis dahin hält das Glas jeden Schuss aus.
//
// Zwischen den vier Ecksäulen ist danach freier Boden. Wo das Becken steht, sagt die Etage (TurmDef.auftritt).
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { klirr, knackt, rauscht, wummert } from '../../klang/turm';
import { KINDS } from '../../art/fuerst';
import { S_CHASE, S_SPAWN, WHITE } from '../common';
import { animate, figureOf, look, put } from '../draw/bande';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Grossbecken } from './plan';

/** So weit (Anteil) ist die Welle, wenn er klopft */
const KLOPFT = [0.2, 0.5, 0.78];
/** So hoch steht das Wasser; darüber sitzt die Haube */
const HOCH = 3.7;
/** So lange (s) steht er auf, wenn das Wasser weg ist */
const STEHT_AUF = 0.75;
/** Der Schwall: so weit, so viel Schaden nimmt er der Brut, und so heftig stößt er sie – und den Spieler */
const SCHWALL = { R: 9, brut: 6, stoss: 15, selbst: 9 };
const WASSER: RGB = [0.3, 0.78, 1],
  GISCHT: RGB = [0.85, 0.97, 1],
  SCHERBE: RGB = [0.62, 0.9, 1],
  TUERKIS: RGB = [0.3, 0.95, 1],
  RAHMEN: RGB = [0.1, 0.13, 0.17],
  GRUND: RGB = [0.1, 0.2, 0.24];
const tmpL: [number, number, number] = [1, 1, 1];

export class Auftritt {
  /** Das Becken ist geplatzt */
  offen = false;
  /** So oft hat er schon geklopft */
  risse = 0;
  /** Zeit seit dem letzten Mal: So lange zittert das Glas */
  private bebt = 9;
  private t = 0;
  private puppe: Enemy | null = null;
  /** der echte, sobald er draußen ist */
  private fuerst: Enemy | null = null;
  private readonly x: number = 0;
  private readonly z: number = 0;
  private readonly zellen: number[] = [];

  constructor(
    private readonly g: Game,
    private readonly def: Grossbecken | undefined,
  ) {
    if (!def) return;
    const A = g.arena;
    this.x = (def.x0 + def.x1 + 1) / 2;
    this.z = (def.z0 + def.z1 + 1) / 2;
    for (let z = def.z0; z <= def.z1; z++) for (let x = def.x0; x <= def.x1; x++) {
      const i = z * A.w + x;
      if (A.cell(x, z).glas !== 'innen') continue;
      this.zellen.push(i);
      // (anders als eine Scheibe im Haus hält es auch Kugeln auf)
      A.shot[i] = 1;
    }
  }

  get an(): boolean {
    return this.def !== undefined;
  }
  /** Gehört diese Zelle zum Becken? (Dann ist sie keine Scheibe, glas.ts) */
  static in(def: Grossbecken | undefined, x: number, z: number): boolean {
    return def !== undefined && x >= def.x0 && x <= def.x1 && z >= def.z0 && z <= def.z1;
  }
  /** Was steht da, wenn er sich ankündigt? */
  get titel(): { text: string; col: RGB } | null {
    return this.def ? { text: this.def.titel, col: TUERKIS } : null;
  }

  update(dt: number): void {
    const { g, def } = this;
    if (!def) return;
    this.t += dt;
    this.bebt += dt;
    if (this.offen) {
      // (das Aufstehen zeigt er nur dieses eine Mal)
      if (this.fuerst && this.fuerst.state !== S_SPAWN) this.fuerst = null;
      return;
    }
    if (!g.stations!.hier(this.x, this.z)) return;
    const e = (this.puppe ??= this.schwimmt());
    e.anim += dt;
    animate(g, e, dt);
    // (er schaut immer dorthin, wo man steht)
    figureOf(e).yaw = Math.atan2(g.z - e.z, g.x - e.x);
    if (g.dead) return;
    const D = g.director;
    if (D.bossIn > 0) {
      // jetzt gibt es nach
      if (this.risse < 3) this.risse = 3;
      if (this.bebt > 0.42) this.klopft(0.7);
      for (let i = 0; i < 3; i++) this.spritzt();
    } else if (D.phase === 'fight' && g.turm!.fuerst && this.risse < KLOPFT.length && D.progress >= KLOPFT[this.risse]) {
      this.risse++;
      this.klopft(1);
      g.sfx.play(knackt, Math.max(0.5, g.volAt(this.x, this.z)), 0.8);
      g.notes.tick(this.risse < 3 ? 'SOMETHING KNOCKS ON THE GLASS' : 'THE BIG TANK WILL NOT HOLD', TUERKIS, 2.4);
    }
    if (this.risse && Math.random() < dt * 5 * this.risse) this.spritzt();
  }

  /** Der im Becken ist nur ein Bild: Er zählt nicht, und niemand kann ihn treffen */
  private schwimmt(): Enemy {
    const { g } = this;
    const e = g.brood.spawn('lord', this.x, this.z);
    g.enemies.splice(g.enemies.indexOf(e), 1);
    g.brood.spawnLog.lord!--;
    e.state = S_CHASE;
    const f = figureOf(e);
    f.cue = f.flash = 0;
    f.turns = Math.max(0, KINDS.indexOf(g.stations!.now.bossKind ?? 'gruft'));
    return e;
  }

  private klopft(k: number): void {
    const { g } = this;
    this.bebt = 0;
    const v = Math.max(0.35, g.volAt(this.x, this.z));
    g.sfx.play(wummert, 0.8 * k * v);
    g.shake = Math.max(g.shake, 0.55 * k * v);
    for (let i = 0; i < 8; i++) this.spritzt();
  }

  /** Aus einem der Risse schießt Wasser, zur Seite des Spielers hin */
  private spritzt(): void {
    const { g, def } = this;
    const d = def!;
    const [a, b] = this.vorn(g.x, g.z);
    const u = rand(-0.8, 0.8),
      x = a ? (a > 0 ? d.x1 + 1 : d.x0) : this.x + u,
      z = b ? (b > 0 ? d.z1 + 1 : d.z0) : this.z + u,
      v = rand(1, 3.4);
    g.parts.spawn(x + a * 0.05, rand(0.9, 2.5), z + b * 0.05, a * v + rand(-0.5, 0.5), rand(-0.2, 1), b * v + rand(-0.5, 0.5), rand(0.4, 0.8), rand(0.02, 0.045), Math.random() < 0.7 ? WASSER : GISCHT, 9, 0.5);
  }

  /** Die Seite, die einem zugewandt ist */
  private vorn(x: number, z: number): [number, number] {
    const dx = x - this.x,
      dz = z - this.z;
    return Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1];
  }

  /** Der Fürst erscheint (ai/lord.ts): Hat er ein Becken, kommt er hier heraus */
  platzt(): { x: number; z: number } | null {
    const { g, def } = this;
    if (!def || this.offen) return null;
    this.offen = true;
    const A = g.arena;
    for (const i of this.zellen) {
      A.bricht(i);
      A.shot[i] = 0;
    }
    g.flowT = 0;
    const { x, z } = this;
    const rx = (def.x1 + 1 - def.x0) / 2,
      rz = (def.z1 + 1 - def.z0) / 2;
    for (let i = 0; i < 260; i++) {
      // (ringsum aus den vier Scheiben)
      const s = i & 3,
        u = rand(-0.9, 0.9),
        a = s === 0 ? 1 : s === 1 ? -1 : u,
        b = s === 2 ? 1 : s === 3 ? -1 : u,
        v = rand(1, 8),
        nass = i % 3 !== 0;
      g.parts.spawn(x + a * rx, rand(0.2, HOCH * 0.9), z + b * rz, a * v + rand(-0.8, 0.8), rand(-0.3, 2.2), b * v + rand(-0.8, 0.8), rand(0.6, 1.4), nass ? rand(0.03, 0.08) : rand(0.02, 0.055), nass ? (i % 5 ? WASSER : GISCHT) : SCHERBE, 9, nass ? 0.4 : 0.8);
    }
    for (let i = 0; i < 9; i++) {
      const w = (i / 9) * 6.283,
        d = i % 2 ? 2.2 : 4;
      g.sootMark(x + Math.cos(w) * d, z + Math.sin(w) * d, rand(2, 3), [0.03, 0.07, 0.1]);
    }
    g.sootMark(x, z, 3.4, [0.03, 0.07, 0.1]);
    for (const e of [...g.enemies]) {
      const dx = e.x - x,
        dz = e.z - z,
        d = Math.hypot(dx, dz) || 1;
      if (!g.solidFoe(e) || d > SCHWALL.R) continue;
      const k = SCHWALL.stoss * (1.1 - d / SCHWALL.R) * (0.3 + 0.7 * Math.min(1, e.def.knock / 3.2));
      e.kx += (dx / d) * k;
      e.kz += (dz / d) * k;
      g.damage(e, SCHWALL.brut, 0, 0, e.x, e.y + 0.5, e.z, false, true);
    }
    // (der Spieler wird weggespült, aber nicht verletzt)
    const d = Math.hypot(g.x - x, g.z - z) || 1;
    if (d < SCHWALL.R) {
      const k = SCHWALL.selbst * (1.15 - d / SCHWALL.R);
      g.pvx += ((g.x - x) / d) * k;
      g.pvz += ((g.z - z) / d) * k;
    }
    g.rings.push({ x, z, radius: SCHWALL.R, col: WASSER, t: 0, life: 0.7, glow: 0.8 });
    g.sfx.play(klirr, 1.2);
    g.sfx.play(rauscht, 1.3);
    return { x, z };
  }
  /** ... und hier ist er: Das Wasser hat ihn abgesetzt, er steht auf */
  steht(e: Enemy): void {
    if (!this.def) return;
    e.spawnT = STEHT_AUF;
    const f = figureOf(e);
    f.cue = 0;
    f.turns = this.g.lord.kind;
    f.yaw = Math.atan2(this.g.z - e.z, this.g.x - e.x);
    this.fuerst = e;
    this.puppe = null;
  }

  // ---------------------------------------------------------------- Bild

  draw(r: Renderer, cam: Camera, time: number): void {
    const { g, def, x, z } = this;
    if (!def) return;
    const d = Math.hypot(x - cam.x, z - cam.z);
    if (d > 36) return;
    const { white } = r.rects;
    const x0 = def.x0 + 0.06,
      z0 = def.z0 + 0.06,
      x1 = def.x1 + 0.94,
      z1 = def.z1 + 0.94;
    const seiten: [number, number, number, number, number, number][] = [
      [x0, z0, x0, z1, -1, 0],
      [x1, z1, x1, z0, 1, 0],
      [x1, z0, x0, z0, 0, -1],
      [x0, z1, x1, z1, 0, 1],
    ];
    const licht = (a: number, b: number, y: number): void => r.lights.sample(x + a * (def.x1 - def.x0 + 2.4) * 0.5, y, z + b * (def.z1 - def.z0 + 2.4) * 0.5, tmpL, 0.22);
    // die Haube unter der Decke bleibt hängen; darunter läuft ein Rohr aus Licht
    for (const [ax, az, bx, bz, a, b] of seiten) {
      licht(a, b, 2.6);
      r.world.wallQuad(white, ax, az, bx, bz, HOCH, def.h, 1, 1, 3, 3, tmpL, RAHMEN);
      r.world.wallQuad(white, ax + a * 0.02, az + b * 0.02, bx + a * 0.02, bz + b * 0.02, HOCH + 0.06, HOCH + 0.14, 1, 1, 3, 3, WHITE, this.offen ? [0.05, 0.14, 0.17] : [0.3, 0.9, 1], this.offen ? 0 : 0.8);
      // der Sockel: eine Handbreit Stahl (ist das Becken hin, nur noch eine Kante)
      r.world.wallQuad(white, ax, az, bx, bz, 0, this.offen ? 0.05 : 0.32, 1, 1, 3, 3, tmpL, RAHMEN);
    }
    r.world.quad(white, [x0, HOCH, z0], [x1, HOCH, z0], [x1, HOCH, z1], [x0, HOCH, z1], 1, 1, 3, 3, tmpL, RAHMEN);
    if (this.offen) return;

    // ---- Wasser, und wer darin treibt
    const bebt = Math.max(0, 1 - this.bebt / 0.35),
      an = 0.85 + 0.15 * Math.sin(time * 1.7);
    r.lights.add(x, 1.8, z, 8, 0.04 * an, 0.26 * an, 0.36 * an);
    r.world.quad(white, [x0, 0.3, z0], [x1, 0.3, z0], [x1, 0.3, z1], [x0, 0.3, z1], 1, 1, 3, 3, [0.5, 0.9, 1], GRUND);
    const e = this.puppe;
    if (e) {
      const rx = -Math.sin(cam.yaw),
        rz = Math.cos(cam.yaw);
      const q = look(r, cam, e, time, rx, rz);
      // (er stößt nach vorn, wenn er klopft; sonst wiegt er sich)
      const [a, b] = this.vorn(cam.x, cam.z),
        vor = 0.35 + 0.45 * Math.sin(Math.min(1, this.bebt / 0.35) * Math.PI);
      if (q) put(r, cam, q, rx, rz, x + a * vor + 0.1 * Math.sin(this.t * 0.9), 0.62 + 0.16 * Math.sin(this.t * 1.1), z + b * vor, [0.3 + 0.3 * bebt, 0.72 + 0.3 * bebt, 0.9 + 0.3 * bebt], WHITE, 1, 0, 0.08);
      // Luftblasen steigen auf
      for (let i = 0; i < 16; i++) {
        const k = (this.t * (0.16 + 0.03 * (i % 4)) + i * 0.37) % 1,
          w = i * 2.4;
        r.add.disc(rx, rz, x + Math.cos(w) * 1.1 + 0.06 * Math.sin(this.t * 5 + i), 0.4 + k * (HOCH - 0.6), z + Math.sin(w) * 1.1, 0.03 + 0.02 * (i % 3), 0.5, 0.95, 1, 0.5 * (1 - k * 0.5));
      }
    }
    for (const [ax, az, bx, bz, a, b] of seiten) {
      const davor = (cam.x - x) * a + (cam.z - z) * b > 0;
      // das Wasser: hinten dicht, vorn nur ein Hauch
      r.add.scheibe(ax, az, bx, bz, 0.32, HOCH, 0, 0, 0.02, 0.24, 0.36, davor ? 0.12 : 0.2);
      if (!davor) continue;
      for (const [u, w, k] of [[0.08, 0.1, 0.16], [0.24, 0.04, 0.12], [0.8, 0.07, 0.1]] as const) r.add.scheibe(ax + (bx - ax) * u, az + (bz - az) * u, ax + (bx - ax) * (u + w), az + (bz - az) * (u + w), 0.4, HOCH - 0.1, 0, 0, 0.5, 0.9, 1, k);
      if (!this.risse) continue;
      // die Risse: je öfter er geklopft hat, desto größer
      const rect = r.rects['tu_riss' + Math.min(2, this.risse - 1)];
      if (!rect) continue;
      const mx = (ax + bx) / 2,
        mz = (az + bz) / 2,
        gr = 0.5 + 0.2 * this.risse,
        ux = (bx - ax) / (Math.hypot(bx - ax, bz - az) || 1),
        uz = (bz - az) / (Math.hypot(bx - ax, bz - az) || 1);
      for (const [o, y, s] of [[0, 1.9, 1], [-0.95, 1.2, 0.6], [0.9, 2.5, 0.7]].slice(0, this.risse) as [number, number, number][]) {
        const h = gr * s,
          cx = mx + ux * o + a * 0.03,
          cz = mz + uz * o + b * 0.03;
        r.world.wallQuad(rect, cx - ux * h, cz - uz * h, cx + ux * h, cz + uz * h, y - h, y + h, 0, 0, rect.w, rect.h, [0.6, 0.85, 0.95], WHITE, 0.05);
      }
    }
    if (g.director.bossIn > 0) r.lights.add(x, 2, z, 11, 0.1, 0.34 + 0.16 * Math.sin(time * 30), 0.44);
  }
}
