// Durch die Lüftung: ein Labyrinth ohne Kampfplatz und ohne Welle. Hier kommt immer wieder jemand nach, meist von hinten, und geschafft ist es, wenn man
// hindurch ist.
//
//   Luftzug     Staub und Papier fliegen immer auf dem kürzesten Weg zum großen Ventilator. Wer ihnen folgt, muss nicht suchen
//   Nachschub   alle paar Sekunden ein Trupp: aus einem Gitter in der Decke (hinterhalt.ts) oder aus einer Klappe in der Wand. Vorher dröhnt das Blech.
//               Wer stehen bleibt, bekommt öfter Besuch. Der Vorrat ist endlich, sonst könnte man hier ewig Punkte sammeln
//   Ausgang     der große Ventilator (propeller.ts): Steht er, kommt niemand mehr, und dahinter wartet der Aufzug
//
// Wo was sitzt und wer kommt, sagt die Etage (TurmDef.lueftung).
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { droehnt, scheppert } from '../../klang/turm';
import { S_DYING, WHITE } from '../common';
import type { Game } from '../game';
import type { Klappe, Luftweg } from './plan';
import type { Propeller } from './propeller';
import { trupp } from './probe';

/** In diesem Takt (s) kommt ein Trupp – und so oft, wenn man nicht vom Fleck kommt (so lange (s) nicht) */
const TAKT = [3.8, 5.6] as const,
  DRAENGT = [2.4, 3.6] as const,
  TROEDELT = 14;
/** So lange (s) ist am Anfang Ruhe */
const ANFANG = 2.5;
/** Stehen so viele schon in der Nähe (Schritte Fußweg) oder insgesamt, wartet der nächste */
const VOLL = 9,
  NAH = 14,
  ALLE = 16;
/** So weit (Schritte Fußweg) weg brechen sie durch; dieselbe Stelle frühestens nach so langer Zeit (s) wieder */
const AB = 4,
  BIS = 11,
  WIEDER = 16;
/** So lange (s) poltert es hinter einer Klappe, ehe sie auffliegt; so heftig springen sie heraus */
const WARNT = 1.1,
  SPRUNG = 5;
/** Ab hier (Schritte bis zum Ausgang) geht es um den großen Ventilator */
const VOR_ORT = 9;
const LUFT: RGB = [0.62, 0.76, 0.82],
  PAPIER: RGB = [0.86, 0.84, 0.76],
  CYAN: RGB = [0.5, 0.92, 1],
  BERNSTEIN: RGB = [1, 0.72, 0.26],
  STAUB: RGB = [0.5, 0.5, 0.48];
const tmpL: [number, number, number] = [1, 1, 1];

interface Luke extends Klappe {
  /** Zeit seit dem ersten Poltern (-1: still) */
  t: number;
  offen: boolean;
  wer: Luftweg['trupps'][number];
}
interface Stelle {
  x: number;
  z: number;
  /** zuletzt kamen sie hier (Uhr der Lüftung) */
  war: number;
  ruft: (wer: Luftweg['trupps'][number]) => boolean;
}

export class Lueftung {
  private readonly luken: Luke[];
  private stellen: Stelle[] = [];
  /** je Zelle: so viele Schritte sind es noch bis zum Ausgang */
  private readonly feld: Int16Array;
  private lang = 1;
  private uhr = 0;
  private naechster = ANFANG;
  /** so viele Trupps sind noch da, so viele sind gekommen */
  vorrat: number;
  gekommen = 0;
  /** so nah war man dem Ausgang schon, und so lange (s) kommt man nicht weiter */
  private best = 1e9;
  private steht = 0;
  private rest = 0;
  private geoeffnet = false;
  private halb = false;
  private readonly zellen: number[] = [];

  constructor(
    private readonly g: Game,
    private readonly def: Luftweg | undefined,
    private readonly propeller: Propeller,
  ) {
    const A = g.arena;
    this.luken = (def?.klappen ?? []).map((k) => ({ ...k, t: -1, offen: false, wer: [] }));
    this.vorrat = def?.vorrat ?? 0;
    this.feld = new Int16Array(def ? A.w * A.h : 0);
    if (!def) return;
    // (der große Ventilator ist dicht, auch für Kugeln)
    const { ausgang: a } = def;
    for (let u = 0; u < a.w0; u++) {
      const x = Math.floor(a.laengs ? a.x : a.x - a.w0 / 2 + u),
        z = Math.floor(a.laengs ? a.z - a.w0 / 2 + u : a.z);
      const i = z * A.w + x;
      this.zellen.push(i);
      A.shot[i] = 1;
    }
  }
  /** Gehört diese Zelle zum großen Ventilator? (Dann ist sie keine Scheibe, glas.ts) */
  static in(def: Luftweg | undefined, x: number, z: number): boolean {
    if (!def) return false;
    const { ausgang: a } = def,
      X = x + 0.5,
      Z = z + 0.5;
    return a.laengs ? X === a.x && Math.abs(Z - a.z) < a.w0 / 2 : Z === a.z && Math.abs(X - a.x) < a.w0 / 2;
  }

  /** Sobald alles steht */
  init(): void {
    const { g, def } = this;
    if (!def) return;
    g.arena.fillField(this.feld, def.vorn.x, def.vorn.z, false, g.arena.hard);
    this.lang = Math.max(1, this.weit(g.stations!.list[1].start));
    const { hinterhalte } = g.turm!;
    this.stellen = [
      ...hinterhalte.list.filter((h) => h.blech).map((h) => ({ x: h.x, z: h.z, war: -99, ruft: (wer: Luke['wer']) => hinterhalte.schickt(h, wer) })),
      ...this.luken.map((l) => ({ x: l.x + l.a * 0.6, z: l.z + l.b * 0.6, war: -99, ruft: (wer: Luke['wer']) => this.poltert(l, wer) })),
    ];
  }

  get an(): boolean {
    return this.def !== undefined;
  }
  /** Ist man gerade darin, und strömt es noch nach? */
  get treibt(): boolean {
    const { def, g } = this;
    return def !== undefined && !this.frei && g.stations!.hier(def.vorn.x, def.vorn.z);
  }
  /** Der große Ventilator steht */
  get frei(): boolean {
    return this.propeller.gross?.fest ?? true;
  }
  private weit(p: { x: number; z: number }): number {
    return this.feld[Math.floor(p.z) * this.g.arena.w + Math.floor(p.x)] ?? -1;
  }
  /** Der Weg hindurch, 0..1 */
  get fort(): number {
    const w = this.weit(this.g);
    return w < 0 ? 0 : Math.max(0, Math.min(1, 1 - w / this.lang));
  }
  private get vorOrt(): boolean {
    const w = this.weit(this.g);
    return w >= 0 && w < VOR_ORT;
  }
  /** Die Zeile oben im Bild */
  get zeile(): { text: string; col: RGB; k: number } | null {
    if (!this.treibt) return null;
    return this.vorOrt ? { text: 'SHOOT THE BIG FAN', col: BERNSTEIN, k: 1 - this.propeller.zustand } : { text: 'FOLLOW THE DRAFT', col: CYAN, k: this.fort };
  }
  /** ... und wo er ist (Radar) */
  get ziel(): { x: number; z: number; col: RGB } | null {
    return this.treibt ? { x: this.def!.ausgang.x, z: this.def!.ausgang.z, col: CYAN } : null;
  }

  // (für den Autopiloten)
  /** Dorthin muss er ... */
  get drang(): { x: number; z: number } | null {
    return this.treibt && this.weit(this.g) > 4 ? this.def!.vorn : null;
  }
  /** ... und darauf schießt er: auf den Ventilator, der ihm im Weg steht */
  get scheibe(): { x: number; z: number } | null {
    const { g } = this;
    const weit = (p: { x: number; z: number }): number => Math.hypot(p.x - g.x, p.z - g.z);
    const im = this.propeller.list.find((p) => !p.gross && p.steht === 0 && weit(p) < 5);
    // (auf die nächste Stelle seiner Scheibe, von dieser Seite aus: Von schräg verdeckt er sich sonst selbst)
    if (im) {
      const quer = (v: number, m: number): number => Math.max(m - 0.6, Math.min(m + 0.6, v)),
        davor = (v: number, m: number): number => m + Math.sign(v - m) * 0.55;
      return im.laengs ? { x: davor(g.x, im.x), z: quer(g.z, im.z) } : { x: quer(g.x, im.x), z: davor(g.z, im.z) };
    }
    if (!this.treibt) return null;
    const { ausgang: a, vorn: v } = this.def!;
    return this.vorOrt ? { x: a.x + Math.sign(v.x - a.x) * 0.7, z: a.z + Math.sign(v.z - a.z) * 0.7 } : null;
  }

  // ---------------------------------------------------------------- Ablauf

  update(dt: number): void {
    const { g, def } = this;
    if (!def) return;
    if (this.frei && !this.geoeffnet) this.oeffnet();
    for (const l of this.luken) this.luke(l, dt);
    if (!g.stations!.hier(def.vorn.x, def.vorn.z) || g.dead) return;
    this.weht(dt);
    if (this.frei) return;
    this.uhr += dt;
    const w = this.weit(g);
    if (w >= 0 && w < this.best - 2) (this.best = w), (this.steht = 0);
    else this.steht += dt;
    if (!this.halb && this.fort > 0.45) (this.halb = true), g.turm!.funk.halb();
    this.naechster -= dt;
    if (this.naechster > 0 || this.vorrat <= 0) return;
    this.naechster = 0.4;
    const da = g.enemies.filter((e) => e.state !== S_DYING);
    const { flow, w: W } = g.arena;
    const nah = da.filter((e) => {
      const s = flow[Math.floor(e.z) * W + Math.floor(e.x)];
      return s >= 0 && s < NAH;
    }).length;
    if (da.length >= ALLE || nah >= VOLL || !this.schickt()) return;
    this.naechster = rand(...(this.steht > TROEDELT ? DRAENGT : TAKT));
  }

  /** Ein Trupp bricht durch: zweimal von hinten, einmal von vorn – und je weiter man ist, desto schlimmer ist er */
  private schickt(): boolean {
    const { g, def } = this;
    const { flow, w } = g.arena;
    const ich = this.weit(g);
    const gut = this.stellen.filter((s) => {
      const fuss = flow[Math.floor(s.z) * w + Math.floor(s.x)];
      return fuss >= AB && fuss <= BIS && this.uhr - s.war > WIEDER;
    });
    if (!gut.length) return false;
    const hinten = this.gekommen % 3 !== 2;
    const recht = gut.filter((s) => this.weit(s) > ich === hinten);
    const wahl = recht.length ? recht : gut;
    const s = wahl[Math.floor(Math.random() * wahl.length)];
    const { trupps } = def!;
    const n = Math.round(this.fort * (trupps.length - 1) + rand(-1.6, 1.6));
    if (!s.ruft(trupps[Math.max(0, Math.min(trupps.length - 1, n))])) return false;
    s.war = this.uhr;
    this.vorrat--;
    if (!this.gekommen++) g.notes.tick('SOMETHING CRAWLS IN THE DUCTS', BERNSTEIN, 2.6);
    if (!this.vorrat) g.notes.tick('THE DUCTS FALL SILENT', CYAN, 2.6);
    return true;
  }

  /** Der große Ventilator steht: Der Weg zwischen seinen Flügeln ist frei */
  private oeffnet(): void {
    const { g } = this;
    this.geoeffnet = true;
    for (const i of this.zellen) {
      g.arena.bricht(i);
      g.arena.shot[i] = 0;
    }
    g.flowT = 0;
    g.notes.tick('THE AIR STANDS STILL - GO THROUGH', CYAN, 3);
  }

  /** Was in der Luft liegt, zieht zum Ausgang */
  private weht(dt: number): void {
    const { g } = this;
    const A = g.arena;
    const v = this.frei ? 1.2 : 1;
    const dir = { x: 0, z: 0 };
    for (this.rest += dt * (this.frei ? 12 : 46); this.rest > 1; this.rest--) {
      const a = rand(0, 6.283),
        d = rand(0.8, 7),
        x = g.x + Math.cos(a) * d,
        z = g.z + Math.sin(a) * d;
      if (A.collides(x, z, 0.1) || this.weit({ x, z }) < 1 || !A.los(g.x, g.z, x, z, A.shot)) continue;
      A.fieldDir(this.feld, x, z, dir, false, A.hard);
      const s = rand(3.6, 6) * v,
        papier = Math.random() < 0.09;
      g.parts.spawn(x, rand(0.15, 2.1), z, dir.x * s, rand(-0.15, 0.2), dir.z * s, rand(0.35, 0.75), papier ? rand(0.07, 0.12) : rand(0.014, 0.03), papier ? PAPIER : LUFT, papier ? 0.6 : 0, papier ? 0.35 : 0.5, !papier);
    }
  }

  // ---------------------------------------------------------------- Die Klappen in der Wand

  private poltert(l: Luke, wer: Luke['wer']): boolean {
    if (l.t >= 0) return false;
    l.t = 0;
    l.wer = wer;
    this.g.sfx.play(droehnt, Math.max(0.45, this.g.volAt(l.x, l.z)), WARNT);
    return true;
  }
  private luke(l: Luke, dt: number): void {
    if (l.t < 0) return;
    const { g } = this;
    l.t += dt;
    if (l.t < WARNT) {
      if (Math.random() < dt * 16) g.parts.spawn(l.x + l.a * 0.05 + l.b * rand(-0.4, 0.4), rand(0.3, 1.2), l.z + l.b * 0.05 + l.a * rand(-0.4, 0.4), l.a * rand(0.2, 1), rand(-0.2, 0.4), l.b * rand(0.2, 1), 0.7, 0.035, STAUB, 5, 0.25);
      return;
    }
    l.t = -1;
    const vorher = g.enemies.length,
      p = { x: l.x + l.a * 0.6, z: l.z + l.b * 0.6 };
    for (const [type, n] of l.wer) g.director.spawnPack(type, trupp(g.diff, n), p);
    for (const [i, e] of g.enemies.slice(vorher).entries()) {
      e.sturz = true;
      e.spawnT = 0.15 + i * 0.12;
      e.kx += l.a * SPRUNG;
      e.kz += l.b * SPRUNG;
    }
    for (let i = 0; i < 26; i++) g.parts.spawn(l.x + l.a * 0.1, rand(0.3, 1.2), l.z + l.b * 0.1, l.a * rand(1, 5) + l.b * rand(-1.4, 1.4), rand(0, 2), l.b * rand(1, 5) + l.a * rand(-1.4, 1.4), rand(0.4, 0.9), rand(0.03, 0.07), i % 3 ? STAUB : [0.5, 0.54, 0.58], 9, 0.25);
    if (!l.offen) g.sfx.play(scheppert, Math.max(0.4, g.volAt(l.x, l.z)));
    l.offen = true;
    g.shake = Math.max(g.shake, 0.3 * g.volAt(l.x, l.z));
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    for (const l of this.luken) {
      const d = Math.hypot(l.x - cam.x, l.z - cam.z);
      if (d > 26 || (cam.x - l.x) * l.a + (cam.z - l.z) * l.b < 0) continue;
      const rect = r.prop(l.offen ? 'tu_klappe_auf' : 'tu_klappe', d, 1);
      if (!rect) continue;
      const warnt = l.t >= 0,
        zittert = warnt ? 0.05 * Math.abs(Math.sin(time * 34)) : 0;
      r.lights.sample(l.x + l.a * 0.5, 0.9, l.z + l.b * 0.5, tmpL, 0.3);
      for (let i = 0; i < 3; i++) tmpL[i] = Math.min(0.9, tmpL[i]);
      const X = l.x + l.a * (0.02 + zittert),
        Z = l.z + l.b * (0.02 + zittert);
      r.world.wallQuad(rect, X + l.b * 0.5, Z - l.a * 0.5, X - l.b * 0.5, Z + l.a * 0.5, 0.25, 1.25, 0, 0, rect.w, rect.h, tmpL);
      if (warnt) {
        const k = 0.6 + 0.4 * Math.sin(time * 22);
        r.lights.add(l.x + l.a * 0.5, 0.8, l.z + l.b * 0.5, 3.2, BERNSTEIN[0] * 0.5 * k, BERNSTEIN[1] * 0.5 * k, BERNSTEIN[2] * 0.5 * k);
        // (durch die Lamellen sieht man, dass jemand dahinter ist)
        for (const u of [-0.09, 0.09]) r.add.disc(-Math.sin(cam.yaw), Math.cos(cam.yaw), X + l.b * u + l.a * 0.03, 0.82 + 0.03 * Math.sin(time * 9), Z - l.a * u + l.b * 0.03, 0.045, BERNSTEIN[0], BERNSTEIN[1], BERNSTEIN[2], k);
      }
    }
  }
  /** Ein Deckengitter, das offen ist: oben das Loch, unten das Gitter */
  static gitter(r: Renderer, x: number, y: number, z: number, b: number): void {
    const { tu_luftloch: oben, tu_gitter_liegt: unten } = r.rects;
    if (!oben || !unten) return;
    r.lights.sample(x, y - 0.4, z, tmpL, 0.25);
    r.world.quad(oben, [x - 0.5, y, z - 0.5], [x + 0.5, y, z - 0.5], [x + 0.5, y, z + 0.5], [x - 0.5, y, z + 0.5], 0, 0, oben.w, oben.h, tmpL);
    r.lights.sample(x, b + 0.3, z, tmpL, 0.2);
    r.decals.floorQuad(unten, x + 0.3, b + 0.013, z - 0.2, 0.9, x * 1.7, tmpL, WHITE, 1, 0);
  }
}
