// Die Ventilatoren der Lüftung. Kleine stehen quer im Schacht: Wer hineinläuft, wird getroffen und zurückgeworfen, und die Brut wird zerhackt. Ein Schuss,
// und der Motor setzt aus; nach ein paar Sekunden läuft er wieder an, und man hört es vorher. Der große am Ende zieht die ganze Luft durch den Turm
// (lueftung.ts): Er hält mehr aus, aber steht er einmal, dann für immer, und der Weg zwischen seinen Flügeln ist frei.
//
// Wo sie stehen, sagt die Etage (TurmDef.lueftung).
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { hackt, laeuftAn, wummert } from '../../klang/turm';
import { PLAYER_R, SPARK } from '../common';
import type { Game } from '../game';
import type { Propellerort } from './plan';

/** So lange (s) steht ein kleiner nach einem Treffer; so lange dauert es, bis einer ausgelaufen und wieder auf Touren ist */
const STEHT = 9,
  AUS = 0.55,
  AN = 1.5;
/** So viele Treffer hält der große aus; eine Explosion zählt für so viele */
const HAELT = 22,
  SPRENGT = 9;
/** Erst ab dieser Drehzahl (0..1) verletzt er; in diesem Takt (s) so viel Schaden an der Brut, und so viel am Spieler */
const SCHARF = 0.5,
  TAKT = 0.14,
  BRUT = 7,
  SELBST = 5,
  WIRFT = 9;
/** Der große zieht an, was vor ihm steht: so weit (Schritte) und so stark */
const SOG = { weit: 5.5, zug: 1.3 };
const BLECH: RGB = [0.13, 0.145, 0.165],
  KANTE: RGB = [0.34, 0.37, 0.41],
  FLUEGEL: RGB = [0.36, 0.38, 0.42],
  FLUEGEL_D: RGB = [0.17, 0.18, 0.2],
  LAEUFT: RGB = [1, 0.66, 0.2],
  FREI: RGB = [0.3, 1, 0.72];
const tmpL: [number, number, number] = [1, 1, 1];

interface Rad extends Propellerort {
  gross: boolean;
  /** Drehzahl (0..1) und Winkel */
  v: number;
  w: number;
  /** so lange (s) steht er noch (0: er läuft, unter 0: für immer) */
  steht: number;
  hp: number;
  takt: number;
  /** der Winkel, in dem der große stehen bleibt, ist erreicht */
  fest: boolean;
}

export class Propeller {
  readonly list: Rad[];
  /** der große am Ausgang (null: diese Etage hat keinen) */
  readonly gross: Rad | null;
  /** so viele von der Brut hat es erwischt, so viele hat man angehalten (Funk, Auswertung) */
  getroffen = 0;
  gestoppt = 0;

  constructor(
    private readonly g: Game,
    orte: readonly Propellerort[],
    ausgang: Propellerort | undefined,
  ) {
    const rad = (o: Propellerort, gross: boolean): Rad => ({ ...o, gross, v: 1, w: o.x * 1.7, steht: 0, hp: gross ? HAELT : 1, takt: 0, fest: false });
    this.list = orte.map((o) => rad(o, false));
    this.gross = ausgang ? rad(ausgang, true) : null;
    if (this.gross) this.list.push(this.gross);
  }

  /** Abstand von seiner Ebene (mit Vorzeichen) und von seiner Achse */
  private lage(r: Rad, x: number, z: number): [number, number] {
    return r.laengs ? [x - r.x, z - r.z] : [z - r.z, x - r.x];
  }
  /** Wie viel (0..1) hält der große noch aus? */
  get zustand(): number {
    return this.gross ? Math.max(0, this.gross.hp / HAELT) : 0;
  }

  private trifft(r: Rad, wieviel: number): void {
    if (r.steht !== 0) return;
    const { g } = this;
    r.hp -= wieviel;
    const a = rand(0, 6.283),
      q = Math.cos(a) * r.w0 * 0.3;
    for (let i = 0; i < 7; i++) g.parts.spawn(r.x + (r.laengs ? 0 : q), r.h / 2 + Math.sin(a) * 0.5, r.z + (r.laengs ? q : 0), rand(-2.4, 2.4), rand(-0.6, 2.4), rand(-2.4, 2.4), rand(0.2, 0.5), 0.03, SPARK, 8, 1);
    if (r.hp > 0) return;
    this.gestoppt++;
    r.steht = r.gross ? -1 : STEHT;
    r.hp = 1;
    g.sfx.play(wummert, (r.gross ? 1 : 0.4) * Math.max(0.3, g.volAt(r.x, r.z)));
    if (r.gross) g.shake = Math.max(g.shake, 0.7);
  }
  schuss(ax: number, az: number, bx: number, bz: number): void {
    for (const r of this.list) {
      const [p, u] = this.lage(r, ax, az),
        [q, v] = this.lage(r, bx, bz);
      // (vor dem großen endet jede Kugel: Er ist dicht, solange er läuft)
      if (r.gross ? Math.abs(q) < 0.9 && Math.abs(v) < r.w0 / 2 + 0.2 : p * q < 0 && Math.abs(u + ((v - u) * p) / (p - q)) < r.w0 / 2) this.trifft(r, 1);
    }
  }
  druckwelle(x: number, z: number, R: number): void {
    for (const r of this.list) if (Math.hypot(x - r.x, z - r.z) < R + (r.gross ? 1 : 0)) this.trifft(r, SPRENGT);
  }

  update(dt: number): void {
    const { g } = this;
    // (auch was langsam genug fliegt, um ihm nachzusehen, hält die kleinen an)
    const A = this.list.length ? g.rules.arsenal : null;
    for (const l of [A?.plasma.list, A?.raketen.list, A?.granaten.list, A?.bolzen.list] as ({ x: number; z: number }[] | undefined)[]) {
      for (const m of l ?? []) {
        for (const r of this.list) {
          if (r.gross) continue;
          const [q, v] = this.lage(r, m.x, m.z);
          if (Math.abs(q) < 0.5 && Math.abs(v) < r.w0 / 2) this.trifft(r, 1);
        }
      }
    }
    for (const r of this.list) {
      if (r.steht > 0 && (r.steht = Math.max(0, r.steht - dt)) === 0) g.sfx.play(laeuftAn, g.volAt(r.x, r.z));
      r.v = Math.max(0, Math.min(1, r.v + (r.steht === 0 ? dt / AN : -dt / (r.gross ? AUS * 3 : AUS))));
      if (r.gross && r.steht < 0 && !r.fest) {
        // (der große läuft aus, bis seine Flügel schräg stehen: Dazwischen geht man hindurch)
        r.v = Math.max(0.12, r.v);
        const schief = (((r.w - Math.PI / 4) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
        if (r.v <= 0.12 && schief < 0.06) (r.fest = true), (r.v = 0);
      }
      r.w += r.v * (r.gross ? 7 : 13) * dt;
      if (r.v < SCHARF) continue;
      const halb = r.gross ? 0.95 : 0.34;
      r.takt -= dt;
      if (r.takt <= 0) {
        r.takt = TAKT;
        for (const e of [...g.enemies]) {
          if (!g.solidFoe(e) || e.y > r.h) continue;
          const [q, v] = this.lage(r, e.x, e.z);
          if (Math.abs(q) > halb + e.def.radius * 0.5 || Math.abs(v) > r.w0 / 2) continue;
          const hp = e.hp;
          g.damage(e, BRUT, 0, 0, e.x, e.y + e.def.h * 0.6, e.z, true, true);
          if (hp > 0 && e.hp <= 0) this.getroffen++;
          g.sfx.play(hackt, g.volAt(r.x, r.z));
        }
      }
      if (g.dead) continue;
      const [q, v] = this.lage(r, g.x, g.z);
      if (Math.abs(v) > r.w0 / 2 + PLAYER_R) continue;
      const s = Math.sign(q) || 1;
      if (r.gross && Math.abs(q) < SOG.weit) g.arena.moveStep(g, r.laengs ? -s * SOG.zug * dt : 0, r.laengs ? 0 : -s * SOG.zug * dt, PLAYER_R);
      // (ein Sprung bringt einen hindurch)
      if (Math.abs(q) > halb + PLAYER_R * 0.5 || g.iframes > 0) continue;
      g.hurt(SELBST, r.x, r.z, 'propeller');
      g.sfx.play(hackt, 1);
      if (r.laengs) g.pvx = s * WIRFT;
      else g.pvz = s * WIRFT;
    }
  }

  draw(r: Renderer, cam: Camera): void {
    const { white } = r.rects;
    for (const p of this.list) {
      const d = Math.hypot(p.x - cam.x, p.z - cam.z);
      if (d > 34) continue;
      const my = p.h / 2,
        R = Math.min(p.w0, p.h) / 2 - 0.06,
        // (die Seite, von der man ihn sieht)
        [q] = this.lage(p, cam.x, cam.z),
        s = q >= 0 ? 1 : -1;
      const ort = (u: number, y: number, tief: number): [number, number, number] => (p.laengs ? [p.x + tief * s, y, p.z + u] : [p.x + u, y, p.z + tief * s]);
      r.lights.sample(p.x + (p.laengs ? 0.7 * s : 0), my, p.z + (p.laengs ? 0 : 0.7 * s), tmpL, 0.3);
      // (gleich neben einer Leuchte wäre er sonst weiß, und der große stünde im Dunkeln)
      for (let i = 0; i < 3; i++) tmpL[i] = Math.max(p.gross ? 0.75 : 0.2, Math.min(0.95, tmpL[i]));
      // das Gehäuse: Blech zwischen dem Kreis und der Wand des Schachts
      const N = p.gross ? 28 : 20;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 6.2832,
          b = ((i + 1) / N) * 6.2832;
        const rand_ = (w: number): [number, number] => {
          const c = Math.cos(w),
            e = Math.sin(w),
            k = Math.min(p.w0 / 2 / Math.max(1e-3, Math.abs(c)), my / Math.max(1e-3, Math.abs(e)));
          return [c * k, my + e * k];
        };
        const [ax, ay] = rand_(a),
          [bx, by] = rand_(b);
        const A = ort(Math.cos(a) * R, my + Math.sin(a) * R, 0.12),
          B = ort(Math.cos(b) * R, my + Math.sin(b) * R, 0.12);
        r.world.quad(white, A, B, ort(bx, by, 0.12), ort(ax, ay, 0.12), 1, 1, 3, 3, tmpL, BLECH);
        r.world.quad(white, A, B, ort(Math.cos(b) * (R + 0.07), my + Math.sin(b) * (R + 0.07), 0.14), ort(Math.cos(a) * (R + 0.07), my + Math.sin(a) * (R + 0.07), 0.14), 1, 1, 3, 3, tmpL, KANTE);
      }
      // die Flügel: je eine helle und eine dunkle Hälfte; läuft er schnell, sieht man sie mehrfach
      const Z = p.gross ? 4 : 5,
        spuren = p.v > 0.7 ? 2 : 1;
      for (let n = 0; n < spuren; n++) for (let i = 0; i < Z; i++) {
        const w = p.w - n * 0.24 + (i / Z) * 6.2832,
          k = n ? 0.5 : 1;
        const pt = (l: number, q2: number, t: number): [number, number, number] => ort(Math.cos(w) * l - Math.sin(w) * q2, my + Math.sin(w) * l + Math.cos(w) * q2, t);
        const b0 = R * 0.09,
          b1 = R * (p.gross ? 0.2 : 0.27);
        r.world.quad(white, pt(R * 0.12, 0, 0.02), pt(R * 0.96, 0, 0.02), pt(R * 0.9, b1, 0.07), pt(R * 0.16, b0, 0.04), 1, 1, 3, 3, tmpL, [FLUEGEL[0] * k, FLUEGEL[1] * k, FLUEGEL[2] * k]);
        r.world.quad(white, pt(R * 0.12, 0, 0.02), pt(R * 0.96, 0, 0.02), pt(R * 0.93, -b1 * 0.6, -0.04), pt(R * 0.16, -b0, 0), 1, 1, 3, 3, tmpL, [FLUEGEL_D[0] * k, FLUEGEL_D[1] * k, FLUEGEL_D[2] * k]);
      }
      // die Nabe: ihr Licht sagt, ob er läuft (beim Anlaufen blinkt es)
      const nabe = R * 0.16;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832,
          b = ((i + 1) / 8) * 6.2832;
        r.world.quad(white, ort(0, my, 0.16), ort(Math.cos(a) * nabe, my + Math.sin(a) * nabe, 0.16), ort(Math.cos(b) * nabe, my + Math.sin(b) * nabe, 0.16), ort(0, my, 0.16), 1, 1, 3, 3, tmpL, KANTE);
      }
      const c = p.steht === 0 ? LAEUFT : FREI,
        k = p.steht === 0 && p.v < 1 ? (Math.floor(p.w * 2) & 1 ? 1 : 0.2) : p.steht > 0 && p.steht < 2 ? 0.5 + 0.5 * Math.sin(p.steht * 22) : 0.9;
      const [nx, ny, nz] = ort(0, my, 0.2);
      r.add.disc(-Math.sin(cam.yaw), Math.cos(cam.yaw), nx, ny, nz, nabe * 0.9, c[0], c[1], c[2], k);
      const weit = p.gross ? 0.5 : 0.28;
      r.lights.add(p.x + (p.laengs ? 0.9 * s : 0), my, p.z + (p.laengs ? 0 : 0.9 * s), p.gross ? 6.5 : 3.6, c[0] * weit * k, c[1] * weit * k, c[2] * weit * k);
      // hinter dem großen brennt Licht, und seine Flügel zerhacken es
      if (p.gross) {
        const puls = p.v > 0.05 ? 0.35 + 0.65 * Math.abs(Math.sin(p.w * 2)) : 1;
        r.lights.add(p.x + (p.laengs ? 2.4 * s : 0), my, p.z + (p.laengs ? 0 : 2.4 * s), 9, 0.3 * puls, 0.62 * puls, 0.78 * puls);
      }
    }
  }
}
