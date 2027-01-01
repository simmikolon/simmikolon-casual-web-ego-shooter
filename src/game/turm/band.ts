// Förderbänder der Poststelle. Was darauf steht, fährt mit: der Spieler, die Brut, und zwischen ihnen die Pakete, die seit Wochen keiner mehr
// abnimmt. Wer mit dem Band läuft, ist schneller, wer dagegen anläuft, kommt kaum vom Fleck – das gilt für alle, die Beine haben.
//
// Wo sie laufen, sagt die Etage (TurmDef.baender); der Gummi selbst ist eine Bodenkachel, hier liegen die Leisten, die darüberwandern.
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { PLAYER_R, S_DYING, S_SPAWN } from '../common';
import type { Game } from '../game';
import type { Foerderband } from './plan';

/** So viel schneller trägt es die Brut */
const BRUT = 1.15;
/** Abstand der Leisten, der gelben Winkel und der Pakete (Schritte) */
const LEISTE = 0.5,
  WINKEL = 2.5,
  PAKET = 3.6;
const DUNKEL: RGB = [0.1, 0.1, 0.12],
  HELL: RGB = [0.34, 0.35, 0.38],
  GELB: RGB = [0.95, 0.66, 0.14];
const PAKETE = ['tu_paket_a', 'tu_paket_b', 'tu_paket_a', 'tu_paket_c', 'tu_paket_b', 'tu_paket_sack'];
const tmpL: [number, number, number] = [1, 1, 1];

export class Baender {
  private t = 0;
  constructor(
    private readonly g: Game,
    private readonly list: readonly Foerderband[],
  ) {}

  private unter(x: number, z: number): Foerderband | undefined {
    return this.list.find((b) => x >= b.x0 && x < b.x1 + 1 && z >= b.z0 && z < b.z1 + 1);
  }

  update(dt: number): void {
    if (!this.list.length) return;
    this.t += dt;
    const { g } = this;
    const A = g.arena;
    if (!g.dead && !g.wurf.flight && g.dash.t <= 0) {
      const b = this.unter(g.x, g.z);
      if (b) A.moveStep(g, b.a * b.v * dt, b.b * b.v * dt, PLAYER_R);
    }
    for (const e of g.enemies) {
      if (e.state === S_DYING || e.state === S_SPAWN || e.type === 'lord' || e.type === 'wraith' || e.def.fly > 0 || e.wurf || e.posed) continue;
      const b = this.unter(e.x, e.z);
      if (b) A.moveStep(e, b.a * b.v * BRUT * dt, b.b * b.v * BRUT * dt, e.def.radius * 0.8);
    }
  }

  draw(r: Renderer, cam: Camera): void {
    const { white } = r.rects;
    for (const [nr, b] of this.list.entries()) {
      const laengs = b.a !== 0;
      const von = laengs ? b.x0 : b.z0,
        bis = (laengs ? b.x1 : b.z1) + 1,
        q0 = (laengs ? b.z0 : b.x0) + 0.04,
        q1 = (laengs ? b.z1 : b.x1) + 0.96,
        vor = b.a + b.b,
        lauf = this.t * b.v;
      const ort = (s: number, q: number, y: number): [number, number, number] => (laengs ? [s, y, q] : [q, y, s]);
      const fern = (s: number): number => Math.hypot((laengs ? s : (q0 + q1) / 2) - cam.x, (laengs ? (q0 + q1) / 2 : s) - cam.z);
      for (let k = 0, s = (vor > 0 ? lauf : -lauf) % LEISTE; s < bis - von; k++, s += LEISTE) {
        const p = von + s;
        if (p < von || fern(p) > 24) continue;
        r.lights.sample(laengs ? p : (q0 + q1) / 2, 0.3, laengs ? (q0 + q1) / 2 : p, tmpL, 0.24);
        const o = Math.min(bis, p + 0.05),
          v = Math.max(von, p - 0.05);
        r.world.quad(white, ort(v, q0, 0.022), ort(p, q0, 0.022), ort(p, q1, 0.022), ort(v, q1, 0.022), 1, 1, 3, 3, tmpL, DUNKEL);
        r.world.quad(white, ort(p, q0, 0.022), ort(o, q0, 0.022), ort(o, q1, 0.022), ort(p, q1, 0.022), 1, 1, 3, 3, tmpL, HELL);
      }
      // die Winkel zeigen, wohin es geht
      const m = (q0 + q1) / 2,
        w = Math.min(0.55, (q1 - q0) / 3);
      for (let s = (((vor > 0 ? lauf : -lauf) % WINKEL) + WINKEL) % WINKEL; s < bis - von; s += WINKEL) {
        const p = von + s;
        if (fern(p) > 22 || p - 0.5 < von || p + 0.5 > bis) continue;
        for (const q of [-1, 1]) r.world.quad(white, ort(p + vor * 0.28, m, 0.027), ort(p + vor * 0.1, m, 0.027), ort(p - vor * 0.22, m + q * w, 0.027), ort(p - vor * 0.04, m + q * w, 0.027), 1, 1, 3, 3, tmpL, GELB, 0.35);
      }
      // und was darauf liegt
      const l = bis - von,
        n = Math.max(1, Math.floor(l / PAKET));
      for (let i = 0; i < n; i++) {
        const u = (((lauf + (i + 0.37 * nr) * (l / n)) % l) + l) % l,
          s = vor > 0 ? von + u : bis - u,
          q = m + ((((i * 7 + nr * 3) % 5) - 2) / 5) * (q1 - q0 - 1),
          d = fern(s);
        if (d > 26) continue;
        const name = PAKETE[(i * 5 + nr) % PAKETE.length],
          breit = name === 'tu_paket_sack' ? 1.5 : 0.72;
        const rect = r.prop(name, d, breit);
        if (!rect) continue;
        const [x, , z] = ort(s, q, 0);
        r.lights.sample(x, 0.4, z, tmpL, 0.26);
        r.shadows.floorDisc(x, 0.03, z, breit * 0.45, 0, 0, 0, 0.5);
        r.world.billboard(rect, -Math.sin(cam.yaw), Math.cos(cam.yaw), x, 0.02, z, breit, (breit * rect.h) / rect.w, tmpL);
      }
    }
  }
}
