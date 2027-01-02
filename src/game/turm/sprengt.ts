// Was man besser nicht trifft – oder gerade doch: Gasflaschen und Giftfässer gehen hoch, wenn eine Kugel, ein Geschoss oder eine Explosion sie
// erwischt, und reißen mit, was danebensteht: die Brut, den Spieler, das nächste Fass. Zwischen Treffer und Knall bleibt ein Augenblick, in dem
// es zischt. Ein Fass hinterlässt eine Lache, die beide Seiten verätzt. Die Tanks im Labor bekommen erst Sprünge, dann platzen sie, und was
// darin schwamm, steht auf eigenen Füßen: in manchen lebt es noch, in wenigen liegt etwas Brauchbares. Aus den Schaubecken des Aquariums kommt
// dazu das Wasser, und das reißt alles mit, was davorsteht. Ein Schaltkasten, der drei Treffer abbekommt, entlädt sich in alles, was in der Nähe ist –
// oder, steht er im Nassen, in den ganzen Boden (sprinkler.ts).
//
// Wo sie stehen, sagt die Etage (TurmDef.sprengt); Turm meldet Schüsse und Explosionen (schuss, druckwelle).
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { klirr, knistert, rauscht, zischt } from '../../klang/turm';
import { PLAYER_R, WHITE } from '../common';
import type { Game } from '../game';
import type { Sprengstoff } from './plan';

/** So weit reicht die Ladung, so viel nimmt sie der Brut – und dem Spieler (am Rand, mittendrin) */
const WEITE = 2.9,
  SCHADEN = 9,
  EIGEN = [4, 20];
/** So lange (s) zischt es nach einem Treffer; eine Explosion daneben zündet schneller */
const ZUENDET = 0.34,
  REISST_MIT = [0.07, 0.24];
/** So viele Treffer hält das Glas eines Tanks (eine Schrotladung sind mehrere) */
const TANK_HAELT = 5;
/** Die Lache: so groß, so lange (s), in diesem Takt so viel Schaden an Brut und Spieler */
const LACHE = { R: 1.35, t: 7, takt: 0.5, brut: 1, selbst: 4 };
/** Der Schwall aus einem Schaubecken: so weit, so viel Schaden, und so heftig stößt er */
const SCHWALL = { R: 4.6, brut: 5, stoss: 11 };
/** Die Entladung aus einem Schaltkasten: so weit, so viele trifft sie höchstens; so viel Schaden an Brut und Spieler (der steht zum Glück isoliert) */
const STROM = { R: 6.5, zahl: 7, brut: 13, selbst: 9, nah: 2.1 };
const KASTEN_HAELT = 3;
const DICK = 0.36;
/** Ein Möbel: steht fest an seinem Platz, und eine Kugel muss an ihm enden */
const glaesern = (s: Sprengstoff): boolean => s.art === 'tank' || s.art === 'becken' || s.art === 'kasten';

const GIFT: RGB = [0.5, 1, 0.3],
  GIFT_DUNKEL: RGB = [0.1, 0.3, 0.07],
  FLAMME: RGB = [0.45, 0.82, 1],
  SCHERBE: RGB = [0.7, 1, 0.85],
  WASSER: RGB = [0.3, 0.78, 1],
  FUNKE: RGB = [0.55, 0.9, 1];
const tmpL: [number, number, number] = [1, 1, 1];

interface Ding extends Sprengstoff {
  nr: number;
  y: number;
  haelt: number;
  /** Zeit bis zum Knall (-1: noch hat es keiner getroffen) */
  zuend: number;
  weg: boolean;
}

export class Sprengt {
  readonly list: Ding[];
  private readonly lachen: { x: number; z: number; t: number; takt: number }[] = [];
  /** so viele sind schon hochgegangen bzw. geplatzt (für die Auswertung) */
  knalle = 0;
  geplatzt = 0;
  entladen = 0;

  constructor(
    private readonly g: Game,
    def: readonly Sprengstoff[],
  ) {
    this.list = def.map((s, nr) => ({ ...s, nr, y: glaesern(s) ? 0 : g.arena.groundAt(s.x, s.z), haelt: s.art === 'kasten' ? KASTEN_HAELT : glaesern(s) ? TANK_HAELT : 1, zuend: -1, weg: false }));
  }

  /** Eine Kugel fliegt von (ax,az) nach (bx,bz): Was sie streift, geht hoch – ein Tank nur, wenn sie an ihm endet */
  schuss(ax: number, az: number, bx: number, bz: number): void {
    const dx = bx - ax,
      dz = bz - az,
      l2 = dx * dx + dz * dz || 1;
    for (const s of this.list) {
      if (s.weg) continue;
      if (glaesern(s)) {
        if (Math.abs(bx - s.x) < 0.62 && Math.abs(bz - s.z) < 0.62) this.riss(s, 1);
        continue;
      }
      const t = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.z - az) * dz) / l2));
      if (Math.hypot(ax + dx * t - s.x, az + dz * t - s.z) < DICK) this.zuende(s, ZUENDET);
    }
  }

  druckwelle(x: number, z: number, R: number): void {
    const A = this.g.arena;
    for (const s of this.list) {
      if (s.weg || Math.hypot(s.x - x, s.z - z) > R) continue;
      if (glaesern(s)) this.riss(s, TANK_HAELT);
      else if (A.los(x, z, s.x, s.z, A.shot)) this.zuende(s, rand(REISST_MIT[0], REISST_MIT[1]));
    }
  }

  private zuende(s: Ding, in_: number): void {
    if (s.zuend >= 0) {
      s.zuend = Math.min(s.zuend, in_);
      return;
    }
    s.zuend = in_;
    this.g.sfx.play(zischt, this.g.volAt(s.x, s.z));
  }

  private riss(s: Ding, n: number): void {
    const { g } = this;
    s.haelt -= n;
    if (s.haelt <= 0) this.platzt(s);
    else for (let i = 0; i < 5; i++) g.parts.spawn(s.x + rand(-0.55, 0.55), rand(0.9, 1.9), s.z + rand(-0.55, 0.55), rand(-1, 1), rand(-0.4, 1), rand(-1, 1), 0.5, 0.024, s.art === 'kasten' ? FUNKE : i & 1 ? SCHERBE : s.art === 'becken' ? WASSER : GIFT, 8, 0.8);
  }

  /** Ein Tank platzt: das Glas, die Brühe – und was darin war, kommt auf der Seite heraus, auf der Platz ist */
  private platzt(s: Ding): void {
    const { g } = this;
    s.weg = true;
    if (s.art === 'kasten') return this.entlaedt(s);
    this.geplatzt++;
    const frei = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      .map(([a, b]) => ({ x: s.x + a, z: s.z + b, a, b }))
      .filter((p) => !g.arena.collides(p.x, p.z, 0.3))
      .sort((p, q) => Math.hypot(p.x - g.x, p.z - g.z) - Math.hypot(q.x - g.x, q.z - g.z))[0];
    const [a, b] = frei ? [frei.a, frei.b] : [0, 0];
    const nass = s.art === 'becken',
      saft = nass ? WASSER : GIFT;
    for (let i = 0; i < 70; i++) {
      const v = rand(0.6, 4);
      g.parts.spawn(s.x + a * 0.55 + rand(-0.45, 0.45) * (a ? 0.2 : 1), rand(0.4, 2.3), s.z + b * 0.55 + rand(-0.45, 0.45) * (b ? 0.2 : 1), a * v + rand(-0.8, 0.8), rand(-0.3, 1.9), b * v + rand(-0.8, 0.8), rand(0.5, 1.1), rand(0.02, 0.055), i % 3 ? saft : SCHERBE, 9, i % 3 ? 0.7 : 0.5);
    }
    g.flashes.push({ x: s.x + a * 0.7, y: 1.2, z: s.z + b * 0.7, radius: 5, col: saft, t: 0, life: 0.35, ball: 0 });
    g.sfx.play(klirr, g.volAt(s.x, s.z));
    if (!frei) return;
    g.sootMark(frei.x, frei.z, nass ? 2.4 : 1.5, nass ? [0.03, 0.07, 0.1] : GIFT_DUNKEL);
    if (nass) this.schwall(s, a, b);
    // (was drin ist, steht fest: jeder dritte lebt, jeder achte hat im Schlick etwas liegen)
    const was = (s.nr * 7 + 3) % 24;
    if (was % 3 === 0) g.director.spawnPack(nass ? 'leaper' : was % 2 ? 'imp' : 'spitter', nass || was % 2 ? 2 : 1, { x: frei.x, z: frei.z });
    else if (was % 8 === 1) g.pickups.push({ x: frei.x, z: frei.z, y: g.arena.groundAt(frei.x, frei.z) + 0.3, kind: 'heart', t: 0, ttl: 1e9, orbit: false, homing: false });
  }

  /** Der Schaltkasten: Der Strom springt auf die nächsten über, die er sehen kann */
  private entlaedt(s: Ding): void {
    const { g } = this;
    this.entladen++;
    if (g.turm!.sprinkler.nimmt(s.x, s.z)) {
      g.parts.burst(s.x, 1.2, s.z, 40, FUNKE, 5, 0.8, 0.03, 5, 1, true);
      g.flashes.push({ x: s.x, y: 1.3, z: s.z, radius: 6, col: FUNKE, t: 0, life: 0.35, ball: 0 });
      return;
    }
    const sicht = (x: number, z: number): boolean => {
      const d = Math.hypot(x - s.x, z - s.z) || 1;
      return g.arena.los(s.x + ((x - s.x) / d) * 0.95, s.z + ((z - s.z) / d) * 0.95, x, z, g.arena.shot);
    };
    const ziele = g.enemies.filter((e) => g.solidFoe(e) && Math.hypot(e.x - s.x, e.z - s.z) < STROM.R && sicht(e.x, e.z)).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z));
    for (const e of ziele.slice(0, STROM.zahl)) {
      g.arcs.push({ pts: [s.x, 1.3, s.z, e.x, e.y + e.def.h * 0.55, e.z], t: 0, life: 0.34, col: FUNKE });
      g.damage(e, STROM.brut * g.turm!.jaeger.mal(e, 'strom'), 0, 0, e.x, e.y + e.def.h * 0.55, e.z, true);
    }
    // (wo niemand steht, schlägt er in den Boden)
    for (let i = ziele.length; i < 4; i++) {
      const w = rand(0, 6.283);
      g.arcs.push({ pts: [s.x, 1.3, s.z, s.x + Math.cos(w) * 1.7, 0.05, s.z + Math.sin(w) * 1.7], t: 0, life: 0.3, col: FUNKE });
    }
    g.parts.burst(s.x, 1.2, s.z, 60, FUNKE, 6, 0.9, 0.03, 7, 1, true);
    g.flashes.push({ x: s.x, y: 1.3, z: s.z, radius: 9, col: FUNKE, t: 0, life: 0.45, ball: 0 });
    g.sfx.play(knistert, g.volAt(s.x, s.z) * 1.3);
    if (Math.hypot(g.x - s.x, g.z - s.z) < STROM.nah) g.hurt(STROM.selbst, s.x, s.z, 'kasten');
  }

  /** Das Wasser schießt nach (a,b) heraus: Was davorsteht, fliegt */
  private schwall(s: Ding, a: number, b: number): void {
    const { g } = this;
    g.sfx.play(rauscht, g.volAt(s.x, s.z));
    for (const e of [...g.enemies]) {
      const dx = e.x - s.x,
        dz = e.z - s.z,
        d = Math.hypot(dx, dz) || 1;
      if (!g.solidFoe(e) || d > SCHWALL.R || (dx * a + dz * b) / d < 0.2 || !g.arena.los(s.x + a, s.z + b, e.x, e.z, g.arena.shot)) continue;
      const k = SCHWALL.stoss * (1.25 - d / SCHWALL.R) * (0.3 + 0.7 * Math.min(1, e.def.knock / 3.2));
      if (e.type !== 'lord') (e.kx += (a * 0.7 + (dx / d) * 0.5) * k), (e.kz += (b * 0.7 + (dz / d) * 0.5) * k);
      g.damage(e, SCHWALL.brut, 0, 0, e.x, e.y + 0.5, e.z, true);
    }
    for (let i = 0; i < 90; i++) {
      const v = rand(1, 9),
        q = rand(-2.2, 2.2);
      g.parts.spawn(s.x + a * 0.6, rand(0.1, 1.9), s.z + b * 0.6, a * v - b * q, rand(-0.2, 1.4), b * v + a * q, rand(0.5, 1), rand(0.03, 0.07), i % 4 ? WASSER : [0.85, 0.97, 1], 8, 0.35);
    }
  }

  private knallt(s: Ding): void {
    const { g } = this;
    s.weg = true;
    this.knalle++;
    const y = s.y + 0.55;
    g.explode(s.x, y, s.z, WEITE, SCHADEN, 7);
    const gas = s.art === 'gas';
    g.parts.burst(s.x, y, s.z, 22, gas ? FLAMME : GIFT, 7, 0.55, 0.04, 2.5, 1, true);
    g.parts.burst(s.x, y, s.z, 10, [0.3, 0.32, 0.36], 5, 0.9, 0.05, 7, 0.1);
    g.flashes.push({ x: s.x, y: y + 0.3, z: s.z, radius: 7, col: gas ? FLAMME : GIFT, t: 0, life: 0.4, ball: 0 });
    g.sootMark(s.x, s.z, 1.7, gas ? [0.1, 0.1, 0.11] : GIFT_DUNKEL);
    if (!gas) this.lachen.push({ x: s.x, z: s.z, t: LACHE.t, takt: 0.3 });
    const d = Math.hypot(g.x - s.x, g.z - s.z) - PLAYER_R;
    if (d < WEITE && g.arena.los(s.x, s.z, g.x, g.z, g.arena.shot)) g.hurt(EIGEN[0] + (EIGEN[1] - EIGEN[0]) * Math.min(1, 1.2 - d / WEITE), s.x, s.z, s.art);
  }

  update(dt: number): void {
    const { g } = this;
    if (!this.list.length) return;
    // was durch die Luft fliegt, zündet sie auch
    const A = g.rules.arsenal;
    for (const l of [g.shots.list, A?.plasma.list, A?.raketen.list, A?.granaten.list, A?.bolzen.list] as ({ x: number; z: number; y?: number }[] | undefined)[]) {
      if (l) for (const m of l) for (const s of this.list) {
        if (s.weg || glaesern(s) || s.zuend >= 0 || Math.abs(m.x - s.x) > 0.5 || Math.abs(m.z - s.z) > 0.5 || (m.y ?? 0) > s.y + 1.3) continue;
        this.zuende(s, ZUENDET);
      }
    }
    for (const s of this.list) {
      if (s.weg || s.zuend < 0) continue;
      s.zuend -= dt;
      for (let i = 0; i < 2; i++) g.parts.spawn(s.x + rand(-0.12, 0.12), s.y + 0.95, s.z + rand(-0.12, 0.12), rand(-0.8, 0.8), rand(1.4, 3.4), rand(-0.8, 0.8), rand(0.15, 0.35), 0.035, s.art === 'gas' ? FLAMME : GIFT, 0, 1);
      if (s.zuend <= 0) this.knallt(s);
    }
    for (const p of this.lachen) {
      p.t -= dt;
      p.takt -= dt;
      if (p.takt > 0) continue;
      p.takt = LACHE.takt;
      g.parts.spawn(p.x + rand(-1, 1), s0(g, p.x, p.z) + 0.05, p.z + rand(-1, 1), 0, rand(0.3, 0.8), 0, 0.7, 0.03, GIFT, -0.3, 0.9);
      for (const e of [...g.enemies]) {
        if (!g.solidFoe(e) || e.def.fly > 0.4 || Math.hypot(e.x - p.x, e.z - p.z) > LACHE.R + e.def.radius) continue;
        g.damage(e, LACHE.brut, 0, 0, e.x, e.y + 0.2, e.z, true);
      }
      if (Math.hypot(g.x - p.x, g.z - p.z) < LACHE.R) g.hurt(LACHE.selbst, p.x, p.z, 'lache');
    }
    for (let i = this.lachen.length - 1; i >= 0; i--) if (this.lachen[i].t <= 0) this.lachen.splice(i, 1);
  }

  // ---------------------------------------------------------------- Bild

  draw(r: Renderer, cam: Camera, time: number): void {
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    for (const p of this.lachen) {
      const k = Math.min(1, p.t / 1.5, (LACHE.t - p.t) * 4) * (0.85 + 0.15 * Math.sin(time * 5 + p.x));
      r.add.floorDisc(p.x, s0(this.g, p.x, p.z) + 0.02, p.z, LACHE.R, GIFT[0], GIFT[1], GIFT[2], 0.42 * k);
      r.lights.add(p.x, 0.4, p.z, 3.4, 0.2 * k, 0.7 * k, 0.12 * k);
    }
    for (const s of this.list) {
      const dx = s.x - cam.x,
        dz = s.z - cam.z,
        d = Math.hypot(dx, dz);
      if (d > 34 || (d > 3 && dx * Math.cos(cam.yaw) + dz * Math.sin(cam.yaw) < 0)) continue;
      if (glaesern(s)) {
        if (s.weg || (s.art !== 'kasten' && s.haelt < TANK_HAELT)) this.tank(r, cam, s, d);
        continue;
      }
      if (s.weg) continue;
      const w = s.art === 'gas' ? 0.74 : 0.72;
      const rect = r.prop('tu_' + s.art, d, w);
      if (!rect) continue;
      // (zündet sie, wird sie weiß)
      const heiss = s.zuend >= 0 ? 0.5 + 0.5 * Math.sin(time * 60) : 0;
      r.lights.sample(s.x, s.y + 0.5, s.z, tmpL, 0.3);
      r.shadows.floorDisc(s.x, s.y + 0.012, s.z, 0.42, 0, 0, 0, 0.5);
      r.world.billboard(rect, rx, rz, s.x + (heiss ? rand(-0.015, 0.015) : 0), s.y, s.z, w, (w * rect.h) / rect.w, tmpL, WHITE, 1, heiss * 0.5, heiss * 0.5);
    }
  }

  /** Über den vier Seiten des Möbels liegt, was aus ihm geworden ist */
  private tank(r: Renderer, cam: Camera, s: Ding, d: number): void {
    const kasten = s.art === 'kasten';
    if (kasten && !s.weg) return;
    const rect = r.prop(kasten ? 'tu_kasten_aus' : (s.art === 'tank' ? 'tu_tank_' : 'tu_becken_') + (s.weg ? 'leer' : 'riss'), d, 1);
    if (!rect) return;
    const O = 0.506;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if ((cam.x - s.x) * a + (cam.z - s.z) * b < O) continue;
      r.lights.sample(s.x + a * 0.8, 1.2, s.z + b * 0.8, tmpL, 0.25);
      r.world.wallQuad(rect, s.x + a * O + b * 0.5, s.z + b * O - a * 0.5, s.x + a * O - b * 0.5, s.z + b * O + a * 0.5, 0, kasten ? 2 : 3, 0, 0, rect.w, rect.h, tmpL);
    }
  }
}

const s0 = (g: Game, x: number, z: number): number => g.arena.surfaceAt(x, z);
