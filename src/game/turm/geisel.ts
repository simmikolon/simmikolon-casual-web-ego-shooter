// Geiseln: In manchen Fluren kniet jemand, der noch lebt. Sobald man ihn sieht, läuft eine Uhr – aber nur, solange noch einer von denen in der Nähe ist,
// die ihn fressen wollen. Hingehen genügt. Lohn: ein Segen, Leben oder ein seltener Kern. Läuft die Uhr ab, ist er tot; mehr passiert nicht.
// Die eigenen Kugeln tun ihm nichts.
import { clamp, rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { befreit, bettelt } from '../../klang/turm';
import { S_DYING, S_SPAWN } from '../common';
import { PERKS } from '../data/perks';
import type { Game } from '../game';
import { seltener } from './lager';
import type { Geisel } from './plan';

const UHR = 26;
/** So nah muss eine Bestie sein, damit sie läuft; so nah der Spieler, und so lange (s), um ihn loszumachen */
const NAH = 8,
  HIN = 1.3,
  LOEST = 0.8;
const TEMPO = 4.2,
  /** so lange (s) sieht man ihn noch rennen */
  RENNT = 7;
const GRUEN: RGB = [0.42, 1, 0.68],
  BERNSTEIN: RGB = [1, 0.72, 0.24];
const GIBT = { segen: 'A BOON FOR YOUR MERCY', leben: 'SHE GIVES YOU HER LIGHT', kern: 'SHE HID SOMETHING FROM THEM' } as const;
const tmpL: [number, number, number] = [1, 1, 1];
const dir = { x: 0, z: 0 };

interface Mensch extends Geisel {
  zustand: 'kniet' | 'frei' | 'tot';
  gesehen: boolean;
  uhr: number;
  k: number;
  t: number;
  jammert: number;
}

export class Geiseln {
  readonly list: Mensch[];
  frei = 0;
  tot = 0;
  private feld: Int16Array | null = null;

  constructor(
    private readonly g: Game,
    def: readonly Geisel[],
  ) {
    this.list = def.map((h) => ({ ...h, zustand: 'kniet', gesehen: false, uhr: UHR, k: 0, t: 0, jammert: 1 }));
  }

  update(dt: number): void {
    const { g } = this;
    for (const h of this.list) {
      h.t += dt;
      if (h.zustand === 'frei') {
        if (h.t < RENNT) this.rennt(h, dt);
        continue;
      }
      if (h.zustand === 'tot' || g.dead) continue;
      const d = Math.hypot(h.x - g.x, h.z - g.z);
      if (!h.gesehen) {
        if (d > 11 || !g.arena.los(g.x, g.z, h.x, h.z, g.arena.shot)) continue;
        h.gesehen = true;
        g.notes.tick('SOMEONE IS STILL ALIVE', GRUEN, 3);
        g.sfx.play(bettelt, 1);
      }
      h.k = clamp(h.k + (d < HIN ? dt / LOEST : -dt), 0, 1);
      if (h.k >= 1) {
        this.loest(h);
        continue;
      }
      if (!this.bedroht(h)) continue;
      h.uhr -= dt;
      h.jammert -= dt;
      if (h.jammert <= 0) {
        h.jammert = h.uhr < 8 ? 1.3 : 3.4;
        g.sfx.play(bettelt, g.volAt(h.x, h.z));
      }
      if (h.uhr <= 0) this.stirbt(h);
    }
  }

  private bedroht(h: Mensch): boolean {
    return this.g.enemies.some((e) => e.state !== S_DYING && e.state !== S_SPAWN && Math.hypot(e.x - h.x, e.z - h.z) < NAH);
  }

  private loest(h: Mensch): void {
    const { g } = this;
    h.zustand = 'frei';
    h.t = 0;
    this.frei++;
    g.score += Math.round(500 * g.greed);
    g.sfx.play(befreit);
    g.parts.burst(h.x, 0.9, h.z, 26, GRUEN, 3, 0.8, 0.04, 1.5);
    g.flashes.push({ x: h.x, y: 1, z: h.z, radius: 6, col: GRUEN, t: 0, life: 0.5, ball: 0 });
    const kern = h.lohn === 'kern' ? seltener(g) : null;
    const lohn = h.lohn === 'kern' && !kern ? 'segen' : h.lohn;
    g.notes.stage('FREED', 2.6, { look: 'glow', col: GRUEN, sub: GIBT[lohn].replace(/SHE/g, h.wer === 'b' ? 'HE' : 'SHE').replace('HER LIGHT', h.wer === 'b' ? 'HIS LIGHT' : 'HER LIGHT'), subCol: GRUEN, slight: true });
    const fliegt = { x: h.x, y: 1, z: h.z, t: 0, ttl: 20, orbit: false, homing: true };
    if (kern) g.pickups.push({ ...fliegt, kind: 'core', core: kern });
    else if (lohn === 'segen' && g.perkLeft) g.owed++;
    else if (g.lives < g.livesMax) g.pickups.push({ ...fliegt, kind: 'life' });
    else {
      g.maxHp += 15;
      g.hp = g.maxHp;
      g.notes.tick('+15 MAX HEALTH', PERKS.heart.col, 2.6);
    }
  }

  private stirbt(h: Mensch): void {
    const { g } = this;
    h.zustand = 'tot';
    this.tot++;
    g.notes.tick('TOO LATE', BERNSTEIN, 2.4);
    g.spurt(h.x, 0.7, h.z, 1.4, [0.5, 0.04, 0.05]);
    g.parts.burst(h.x, 0.8, h.z, 34, [0.5, 0.05, 0.06], 4, 0.9, 0.05, 3);
    for (let i = 0; i < 4; i++) g.addDecal(h.x + rand(-0.6, 0.6), h.z + rand(-0.6, 0.6), rand(0.7, 1.3), [0.34, 0.02, 0.03]);
  }

  /** Frei: dorthin zurück, wo der Aufzug war */
  private rennt(h: Mensch, dt: number): void {
    const { g } = this;
    const A = g.arena;
    if (!this.feld) {
      this.feld = new Int16Array(A.w * A.h);
      const { x, z } = this.ausgang(h);
      A.fillField(this.feld, x, z, true);
    }
    A.fieldDir(this.feld, h.x, h.z, dir, true);
    const x = h.x + dir.x * TEMPO * dt,
      z = h.z + dir.z * TEMPO * dt;
    if (!A.collides(x, h.z, 0.2)) h.x = x;
    if (!A.collides(h.x, z, 0.2)) h.z = z;
  }
  /** (der Aufzug nach unten ist zu: Er rennt bis vor die Tür) */
  private ausgang(h: Mensch): { x: number; z: number } {
    const { g } = this;
    const S = g.stations!;
    return S.now.waves ? h : S.now.start;
  }

  /** Für Radar und Autopilot: wer noch kniet und schon gesehen ist */
  get ziel(): Mensch | null {
    return this.list.find((h) => h.zustand === 'kniet' && h.gesehen) ?? null;
  }
  get zeile(): { text: string; col: RGB; k: number } | null {
    const h = this.ziel;
    if (!h || Math.hypot(h.x - this.g.x, h.z - this.g.z) > 14) return null;
    return { text: h.k > 0 ? 'CUTTING THE TAPE' : 'FREE THE HOSTAGE', col: h.uhr < 8 && this.bedroht(h) ? BERNSTEIN : GRUEN, k: h.k > 0 ? h.k : h.uhr / UHR };
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    for (const h of this.list) {
      const d = Math.hypot(h.x - cam.x, h.z - cam.z);
      if (d > 30 || (h.zustand === 'frei' && h.t > RENNT)) continue;
      const [bild, b] =
        h.zustand === 'tot' ? ['tu_rest_' + h.wer, 1.5]
        : h.zustand === 'frei' ? [`tu_rennt_${h.wer}${Math.floor(time * 7) & 1}`, 0.95]
        : [`tu_geisel_${h.wer}${Math.floor(time * 5 + h.x) % 3 === 0 ? 1 : 0}`, 0.95];
      const rect = r.prop(bild as string, d, b as number);
      if (!rect) continue;
      const w = b as number;
      r.lights.sample(h.x, 0.8, h.z, tmpL, 0.34);
      // (helle Hemden unter hellen Röhren: nicht überstrahlen)
      for (let i = 0; i < 3; i++) tmpL[i] = Math.min(tmpL[i], 0.82);
      // (wer davonrennt, wird am Ende blass, statt zu verschwinden, wo man hinsieht)
      const alpha = h.zustand === 'frei' ? clamp((RENNT - h.t) * 1.5, 0, 1) : 1;
      r.world.billboard(rect, rx, rz, h.x, 0, h.z, w, (w * rect.h) / rect.w, tmpL, [1, 1, 1], alpha);
      r.shadows.floorDisc(h.x, 0.012, h.z, 0.42, 0, 0, 0, 0.45 * alpha);
      if (h.zustand !== 'kniet') continue;
      const k = 0.75 + 0.25 * Math.sin(time * 4),
        c = h.gesehen && h.uhr < 8 ? BERNSTEIN : GRUEN;
      r.add.floorDisc(h.x, 0.03, h.z, 1.15, c[0], c[1], c[2], 0.15 * k);
      if (h.k > 0) r.add.floorDisc(h.x, 0.035, h.z, 1.15 * h.k, GRUEN[0], GRUEN[1], GRUEN[2], 0.3);
      r.add.beam(h.x, 1.4, h.z, h.x, 3.2, h.z, cam.x, cam.y, cam.z, 0.07, c[0], c[1], c[2], 0.24 * k);
      r.lights.add(h.x, 1.3, h.z, 4.4, c[0] * 0.36 * k, c[1] * 0.36 * k, c[2] * 0.36 * k);
    }
  }
}
