// Hinterhalte: Sie kommen von dort, wo man nicht hinsieht. Jeder kündigt sich an, kurz, aber deutlich, und keiner erscheint direkt beim Spieler:
//
//   decke     Staub rieselt, auf dem Boden wächst ein Schatten mit bernsteinfarbenem Rand. Dann bricht die Decke, und sie fallen heraus. Steht man genau
//             darunter, hält sie noch ein wenig; fallen sie dann doch, landen sie auf der anderen Seite
//   glas      hinter einer Scheibe stehen welche, und sie bekommt Risse. Dann kommen sie hindurch. Wer die Scheibe vorher zerschießt, hat seine Ruhe
//   aufzug    ein Gong, das Licht über einer Aufzugtür blinkt, sie fährt auf – und die Kabine ist voll. In ihr liegt, was sie dabeihatten
//
// Im Flur löst man ihn aus, sobald man nahe genug ist und hinsieht; am Kampfplatz kommt er mitten in der Welle, zu der er gehört. Jeder kommt einmal.
// Wo, wer und wann sagt die Etage (TurmDef.hinterhalte).
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { broeckelt, droehnt, gong, knackt, scheppert, wummert } from '../../klang/turm';
import { DUST, PLAYER_R, WHITE } from '../common';
import type { Gate } from '../arena';
import { KALIBER } from '../data/arsenal';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { Lueftung } from './lueftung';
import type { Hinterhalt } from './plan';
import { trupp } from './probe';

/** So nah (Schritte) muss man im Flur kommen, damit es losgeht – und so weit weg darf man in der Welle sein */
const NAH = { decke: 6.5, glas: 7.5, aufzug: 10 },
  WEIT = 12,
  /** ... näher als so löst man im Kampf keinen aus */
  ZU_NAH = 3.4;
/** So lange (s) läuft die Welle schon, ehe einer kommt */
const WELLE_AB = 7;
/** So lange (s) kündigt er sich an */
const WARNT = { decke: 1.3, glas: 1.05, aufzug: 1.1 };
/** Steht jemand darunter, hält die Decke höchstens noch so lange (s); so weit weg (Schritte) ist man nicht mehr darunter */
const HAELT = 1.5,
  FREI = 2.3;
/** So schnell fallen sie; alle so viel (s) löst sich der Nächste */
const FALL = 17,
  FOLGT = 0.1;
/** So heftig springen sie durch die Scheibe */
const SPRUNG = 6;
/** So lange (s) stehen sie in der Kabine, bis die Tür weit genug offen ist */
const TUER = 0.7;
const BERNSTEIN: RGB = [1, 0.72, 0.26],
  STAUB: RGB = [0.62, 0.6, 0.55];
const SAGT = { decke: 'DUST - THEY ARE ABOVE YOU', glas: 'THE GLASS IS CRACKING', aufzug: 'NOBODY CALLED THAT ELEVATOR' };
const tmpL: [number, number, number] = [1, 1, 1];

interface Ding extends Hinterhalt {
  /** Zeit seit der Warnung (-1: er wartet noch) */
  t: number;
  /** Er war schon – oder wird nichts mehr */
  weg: boolean;
  /** So lange (s) steht einer darunter */
  haelt: number;
  /** die Decke ist offen */
  loch: boolean;
  /** hier muss man stehen: vor der Aufzugtür, sonst am Ort selbst */
  vx: number;
  vz: number;
  gt: Gate | null;
  /** wer hinter der Scheibe steht, und auf welcher Seite (1: bei größeren Zahlen) */
  leute: Enemy[];
  seite: number;
}

export class Hinterhalte {
  readonly list: Ding[];
  /** so viele sind schon losgegangen (Funk, Auswertung) */
  gekommen = 0;
  /** wer gerade fällt: seit wann, von wo bis wohin */
  private readonly fallen: { e: Enemy; t: number; von: number; bis: number }[] = [];

  constructor(
    private readonly g: Game,
    def: readonly Hinterhalt[],
  ) {
    const A = g.arena;
    this.list = def.map((h) => {
      const gt = h.tor ? A.gates.find((t) => t.cells.includes(h.tor![1] * A.w + h.tor![0]))! : null;
      // (vor der Tür: von der Mitte der Kabine aus durch sie hindurch)
      const l = gt ? Math.hypot(gt.x - h.x, gt.z - h.z) : 1;
      return { ...h, t: -1, weg: false, haelt: 0, loch: false, gt, vx: gt ? gt.x + ((gt.x - h.x) / l) * 1.2 : h.x, vz: gt ? gt.z + ((gt.z - h.z) / l) * 1.2 : h.z, leute: [], seite: 1 };
    });
  }

  /** Die Aufzüge sind von Anfang an zu */
  init(): void {
    for (const { gt } of this.list) {
      if (!gt) continue;
      this.g.arena.setGate(gt, true);
      gt.next = true;
      gt.moving = 0;
      gt.pos = 0;
    }
  }

  tuer(gt: Gate): boolean {
    return this.list.some((h) => h.gt === gt);
  }

  update(dt: number): void {
    this.faellt(dt);
    const { g } = this;
    if (g.dead) return;
    for (const h of this.list) {
      if (h.weg) continue;
      if (h.t < 0) {
        if (this.dran(h)) this.warnt(h);
        continue;
      }
      h.t += dt;
      if (h.art === 'decke') this.decke(h, dt);
      else if (h.art === 'glas') this.glas(h);
      else this.aufzug(h);
    }
  }

  /** In der Lüftung (lueftung.ts): Aus diesem Gitter kommt jetzt dieser Trupp (false: Dort ist schon einer unterwegs) */
  schickt(h: Ding, wer: Hinterhalt['wer']): boolean {
    if (h.t >= 0 && !h.weg) return false;
    h.wer = wer;
    h.weg = false;
    h.haelt = 0;
    this.warnt(h);
    return true;
  }

  private dran(h: Ding): boolean {
    if (h.blech) return false;
    const { g } = this;
    const d = Math.hypot(h.vx - g.x, h.vz - g.z);
    if (h.welle === undefined ? d > NAH[h.art] : g.turm!.n !== h.welle || g.director.phase !== 'fight' || g.director.waveT < WELLE_AB || d > WEIT || d < ZU_NAH) return false;
    if (h.art === 'glas' && !g.turm!.glas.zelle(h.x, h.z)) {
      // (die Scheibe ist schon hin: Da erschrickt niemand mehr)
      h.weg = true;
      return false;
    }
    return g.arena.los(g.x, g.z, h.vx, h.vz, g.arena.shot);
  }

  private warnt(h: Ding): void {
    const { g } = this;
    h.t = 0;
    const laut = Math.max(0.5, g.volAt(h.vx, h.vz));
    if (!h.blech) g.notes.tick(SAGT[h.art], BERNSTEIN, 1.8);
    if (h.blech) g.sfx.play(droehnt, laut, WARNT.decke);
    else if (h.art === 'decke') g.sfx.play(broeckelt, laut, WARNT.decke);
    else if (h.art === 'aufzug') g.sfx.play(gong);
    else {
      g.sfx.play(knackt, laut, WARNT.glas);
      // (sie stehen schon dahinter: Man sieht sie durch die Scheibe)
      const quer = this.quer(h);
      h.seite = (quer ? g.x - h.x : g.z - h.z) > 0 ? -1 : 1;
      const s = 1.7 * h.seite;
      h.leute = this.ruft(h, { x: h.x + (quer ? s : 0), z: h.z + (quer ? 0 : s) });
      for (const e of h.leute) e.spawnT = WARNT.glas;
    }
  }

  /** Ruft den Trupp an diesen Ort */
  private ruft(h: Ding, p: { x: number; z: number }): Enemy[] {
    const { g } = this;
    const vorher = g.enemies.length;
    for (const [type, n] of h.wer) g.director.spawnPack(type, trupp(g.diff, n), p);
    this.gekommen++;
    return g.enemies.slice(vorher);
  }

  // ---------------------------------------------------------------- Die Decke

  private decke(h: Ding, dt: number): void {
    const { g } = this;
    const k = Math.min(1, h.t / WARNT.decke);
    if (Math.random() < dt * (20 + 50 * k)) g.parts.spawn(h.x + rand(-0.8, 0.8), h.y - 0.05, h.z + rand(-0.8, 0.8), rand(-0.15, 0.15), 0, rand(-0.15, 0.15), 1.1, rand(0.02, 0.05), STAUB, 5, 0.25);
    if (h.t < WARNT.decke) return;
    const darunter = Math.hypot(g.x - h.x, g.z - h.z) < FREI;
    if (darunter && (h.haelt += dt) < HAELT) return;
    if (h.blech && !h.loch) g.sfx.play(scheppert, g.volAt(h.x, h.z));
    h.weg = h.loch = true;
    const leute = this.ruft(h, this.landet(h, darunter));
    leute.forEach((e, i) => {
      const bis = e.y,
        von = h.y - e.def.h * 0.35,
        t = -i * FOLGT;
      e.sturz = true;
      e.y = von;
      e.spawnT = Math.sqrt((2 * (von - bis)) / FALL) - t + 0.3;
      this.fallen.push({ e, t, von, bis });
    });
    for (let i = 0; i < 60; i++) g.parts.spawn(h.x + rand(-0.8, 0.8), h.y - 0.1, h.z + rand(-0.8, 0.8), rand(-1.6, 1.6), rand(-2, 0.4), rand(-1.6, 1.6), rand(0.7, 1.4), rand(0.03, 0.09), i % 3 ? STAUB : DUST, 9, 0.25);
    g.shake = Math.max(g.shake, 0.55);
    g.sfx.play(wummert, g.volAt(h.x, h.z) * (h.blech ? 0.35 : 0.7));
  }

  /** Wohin sie fallen: unter das Loch – oder, steht dort jemand, auf die Seite, die am weitesten von ihm weg ist */
  private landet(h: Ding, darunter: boolean): { x: number; z: number } {
    const { g } = this;
    if (!darunter) return h;
    const A = g.arena;
    let best = { x: h.x, z: h.z },
      weit = 0;
    for (let i = 0; i < 12; i++) for (const r of [1.6, 2.6]) {
      const x = h.x + Math.cos((i / 12) * 6.283) * r,
        z = h.z + Math.sin((i / 12) * 6.283) * r,
        d = Math.hypot(x - g.x, z - g.z);
      if (d > weit && !A.collides(x, z, 0.45) && A.los(h.x, h.z, x, z, A.solid)) (weit = d), (best = { x, z });
    }
    return best;
  }

  private faellt(dt: number): void {
    const { g } = this;
    for (let i = this.fallen.length - 1; i >= 0; i--) {
      const f = this.fallen[i],
        { e } = f;
      f.t += dt;
      e.vy = 0;
      e.y = Math.max(f.bis, f.von - 0.5 * FALL * Math.max(0, f.t) ** 2);
      if (e.y > f.bis) continue;
      this.fallen.splice(i, 1);
      e.sturz = false;
      for (let n = 0; n < 12; n++) g.parts.spawn(e.x, f.bis + 0.05, e.z, rand(-2.4, 2.4), rand(0.3, 1.3), rand(-2.4, 2.4), rand(0.3, 0.6), 0.05, DUST, 4, 0.3);
      const d = Math.hypot(g.x - e.x, g.z - e.z) - PLAYER_R;
      if (d < 7) g.shake = Math.max(g.shake, 0.4 - 0.04 * d);
    }
  }

  // ---------------------------------------------------------------- Die Scheibe

  /** Verläuft sie von Norden nach Süden? */
  private quer(h: Ding): boolean {
    return this.g.turm!.glas.zelle(h.x, h.z)?.laengs ?? false;
  }

  private glas(h: Ding): void {
    const { g } = this;
    const { glas } = g.turm!;
    const s = glas.zelle(h.x, h.z);
    // (zerschießt man sie vorher, kommen sie eben gleich)
    if (s && h.t < WARNT.glas) return;
    h.weg = true;
    const laengs = s?.laengs ?? Math.abs((h.leute[0]?.x ?? h.x) - h.x) > 1,
      dx = laengs ? -h.seite : 0,
      dz = laengs ? 0 : -h.seite;
    for (const u of [0, 1, -1]) {
      const n = glas.zelle(h.x + dz * u, h.z + dx * u);
      if (n && n.laengs === laengs) glas.bricht(n, dx * 1.5, dz * 1.5);
    }
    for (const e of h.leute) {
      e.spawnT = Math.min(e.spawnT, e.t);
      e.kx += dx * SPRUNG;
      e.kz += dz * SPRUNG;
    }
    g.shake = Math.max(g.shake, 0.4);
  }

  // ---------------------------------------------------------------- Der Aufzug

  private aufzug(h: Ding): void {
    if (h.t < WARNT.aufzug) return;
    const { g } = this;
    const gt = h.gt!;
    h.weg = true;
    gt.next = false;
    gt.moving = 1;
    g.sfx.gateRise(Math.max(0.5, g.volAt(gt.x, gt.z)));
    g.stations!.dazu(h.raum!, gt);
    for (const e of this.ruft(h, h)) {
      e.sturz = true;
      e.spawnT = TUER;
    }
    g.flashes.push({ x: h.x, y: 1.6, z: h.z, radius: 4, col: BERNSTEIN, t: 0, life: 0.5, ball: 0 });
    // (was sie dabeihatten, bleibt in der Kabine liegen)
    const cal = (g.rules.arsenal?.kaliber ?? []).filter((k) => !KALIBER[k].selten);
    if (!cal.length) return;
    const k = cal[Math.floor(Math.random() * cal.length)];
    g.pickups.push({ x: h.x, z: h.z, y: g.arena.groundAt(h.x, h.z) + 0.3, kind: 'mun', cal: k, zahl: KALIBER[k].box * 2, t: 0, ttl: 1e9, orbit: false, homing: false });
  }

  // ---------------------------------------------------------------- Bild

  draw(r: Renderer, cam: Camera, time: number): void {
    for (const h of this.list) {
      const d = Math.hypot(h.x - cam.x, h.z - cam.z);
      if (d > 30) continue;
      if (h.loch) h.blech ? Lueftung.gitter(r, h.x, h.y - 0.014, h.z, this.g.arena.surfaceAt(h.x, h.z)) : this.loch(r, h);
      if (h.weg || h.t < 0) continue;
      const k = Math.min(1, h.t / WARNT[h.art]),
        puls = 0.65 + 0.35 * Math.sin(time * 20);
      if (h.art === 'decke') {
        const y = this.g.arena.surfaceAt(h.x, h.z),
          R = 0.5 + 1.1 * k;
        r.shadows.floorDisc(h.x, y + 0.014, h.z, R, 0, 0, 0, 0.35 + 0.4 * k);
        r.add.ring(h.x, y + 0.02, h.z, R, BERNSTEIN[0], BERNSTEIN[1], BERNSTEIN[2], 0.75 * puls);
        r.lights.add(h.x, h.y - 0.5, h.z, 3.6, 0.5 * puls * k, 0.34 * puls * k, 0.1 * puls * k);
      } else if (h.art === 'glas') {
        const { glas } = this.g.turm!,
          s = glas.zelle(h.x, h.z);
        if (!s) continue;
        for (const u of [0, 1, -1]) {
          const n = glas.zelle(h.x + (s.laengs ? 0 : u), h.z + (s.laengs ? u : 0));
          if (!n || n.laengs !== s.laengs || (u && k < 0.45)) continue;
          const rect = r.rects['tu_riss' + Math.min(2, Math.floor((u ? k - 0.3 : k) * 3))];
          if (!rect) continue;
          const o = (n.laengs ? cam.x > n.x : cam.z > n.z) ? 0.02 : -0.02;
          for (const y of [0, 1]) {
            if (n.laengs) r.world.wallQuad(rect, n.x + o, n.z - 0.5, n.x + o, n.z + 0.5, y, y + 1, 0, 0, rect.w, rect.h, WHITE);
            else r.world.wallQuad(rect, n.x - 0.5, n.z + o, n.x + 0.5, n.z + o, y, y + 1, 0, 0, rect.w, rect.h, WHITE);
          }
        }
      } else if (puls > 0.65) {
        const gt = h.gt!;
        r.lights.add(h.vx, 2.3, h.vz, 6, BERNSTEIN[0] * 0.6, BERNSTEIN[1] * 0.6, BERNSTEIN[2] * 0.6);
        r.add.disc(-Math.sin(cam.yaw), Math.cos(cam.yaw), (gt.x * 2 + h.vx) / 3, gt.y + gt.height + 0.1, (gt.z * 2 + h.vz) / 3, 0.5, BERNSTEIN[0], BERNSTEIN[1], BERNSTEIN[2], 0.7);
      }
    }
  }

  /** Was von der Decke übrig ist: oben ein Loch, aus dem es hängt, unten der Schutt */
  private loch(r: Renderer, h: Ding): void {
    const { tu_loch: oben, tu_schutt: unten } = r.rects;
    if (!oben || !unten) return;
    const R = 0.95,
      y = h.y - 0.014,
      b = this.g.arena.surfaceAt(h.x, h.z);
    r.lights.sample(h.x, h.y - 0.4, h.z, tmpL, 0.25);
    r.world.quad(oben, [h.x - R, y, h.z - R], [h.x + R, y, h.z - R], [h.x + R, y, h.z + R], [h.x - R, y, h.z + R], 0, 0, oben.w, oben.h, tmpL);
    r.lights.sample(h.x, b + 0.3, h.z, tmpL, 0.2);
    r.decals.floorQuad(unten, h.x, b + 0.013, h.z, 2, h.x, tmpL, WHITE, 1, 0);
  }
}
