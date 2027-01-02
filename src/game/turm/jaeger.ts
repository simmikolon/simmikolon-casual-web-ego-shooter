// Der Jäger: Auf wenigen Etagen ist von Anfang an einer hinter dem Spieler her. Er ist langsamer, aber er hört nicht auf: Er geht durch Türen und Glas, und
// fällt ein Rolltor zwischen ihnen, kommt er davor an, hämmert dagegen, stemmt es hoch und schlüpft hindurch (für den Spieler bleibt es zu). Man hört seine
// Schritte, ehe man ihn sieht, und er steht immer auf dem Radar. Keine Welle wartet auf seinen Tod (ai/director.ts zählt ihn nicht mit).
//
// Man kann ihn niederschießen – oder ihn benutzen lassen, was da ist: Geschütze, Gegengewichte, Strom und herabfallendes Eisen treffen ihn viel härter als andere
// (UMWELT).
//
//   Schinder   wirft den Haken wie jeder andere (ai/flayer.ts)
//   Koloss     stürmt: Er duckt sich, der Boden vor ihm leuchtet, dann rennt er geradeaus und kann nicht mehr anhalten. Läuft er gegen eine Wand, ist er
//              benommen; läuft er in einen Schacht, kostet ihn das die Hälfte, und er muss wieder heraufklettern – beim zweiten Mal bleibt er
//              unten. Wer von der Brut im Weg steht, hat Pech
//
// Wer ihn erlegt, bekommt etwas Gutes. Wer nicht, lässt ihn unten stehen. Wer und wo sagt die Etage (TurmDef.jaeger).
import { clamp, rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { bruellt, stapft, wummert } from '../../klang/turm';
import { tmpDir } from '../ai/common';
import { DIRS, type Gate } from '../arena';
import { DUST, PLAYER_R, SPARK, S_CHASE, S_DYING, S_RECOVER, S_SPAWN, S_WINDUP } from '../common';
import { KALIBER } from '../data/arsenal';
import type { Enemy, Pickup } from '../entities';
import type { Game } from '../game';
import { gateVol } from '../mechanics/gates';
import { seltener } from './lager';
import type { Jagd } from './plan';

/** So lange (s) ist man auf der Etage, ehe er sich aufmacht */
const AB = 4;
/** So schnell geht er, wenn er nah ist – und wenn er weit zurückliegt (der Spieler läuft 5,4) */
const NAH = 2.1,
  FERN = 3.5,
  /** ... von hier (Schritte) bis dort wird er schneller */
  ZIEHT_AN = [8, 16] as const;
/** So viel mehr nimmt ihm, was die Etage zu bieten hat */
const UMWELT = { geschuetz: 1.5, gewicht: 5, strom: 5, eisen: 4 };
/** Der erste Sturz in den Schacht: so viel (Anteil) kostet er ihn, und so lange (s) braucht er, bis er wieder oben ist */
const STURZ = 0.5,
  KLETTERT = 7;
/** Am Rolltor: so oft schlägt er dagegen, in diesem Takt (s); dann stemmt er es hoch, geht hindurch, und es fällt */
const SCHLAEGE = 3,
  TAKT = 0.85,
  STEMMT = 0.45,
  GEHT = 0.75,
  FAELLT = 0.16;
/** So weit hoch bekommt er es */
const HOCH = 0.74;
/** Der Ansturm: von hier bis dort (Schritte); so lange (s) duckt er sich, und so kurz vorher steht die Richtung fest; so schnell rennt er */
const STURM = [3.4, 9.5] as const,
  DUCKT = 0.85,
  FEST = 0.26,
  RENNT = 9.5,
  /** ... so weit über den Spieler hinaus, so hart trifft er ihn und die eigenen Leute, so lange (s) ist er nach der Wand benommen */
  DARUEBER = 3,
  TRIFFT = 18,
  EIGENE = 14,
  PRALLT = 2.2;
/** Dafür, dass er nicht locker lässt, schlägt er nicht ganz so hart zu wie seinesgleichen */
const SANFT = 0.55;
/** So oft (s) tritt er auf, und so weit (Schritte) hört man es */
const SCHRITT = 0.62,
  HOERT = 24;
/** Kommt er so lange (s) nicht vom Fleck, hilft man ihm */
const KLEMMT = 2.5;
const VIOLETT: RGB = [0.72, 0.42, 1],
  BERNSTEIN: RGB = [1, 0.68, 0.2],
  GRUEN: RGB = [0.36, 1, 0.7];

interface Sturm {
  t: number;
  rennt: boolean;
  dx: number;
  dz: number;
  /** so weit will er noch */
  weg: number;
  /** wo er im letzten Bild stand, und wie lang das war */
  x: number;
  z: number;
  dt: number;
  hat: Set<Enemy>;
}

export class Jaeger {
  e: Enemy | null = null;
  tot = false;
  /** für die Auswertung: so oft kam er durch ein Tor, stürmte er, lief er gegen eine Wand */
  durch = 0;
  stuerme = 0;
  prall = 0;
  private t = 0;
  private sturm: Sturm | null = null;
  private wieder = 3;
  /** Am Tor: seit wann (-1: nicht) */
  private torT = -1;
  private tor: Gate | null = null;
  private schlag = 0;
  /** der Weg zum Tor: je Zelle so viele Schritte noch */
  private feld: Int16Array | null = null;
  private feldTor: Gate | null = null;
  private schritt = 0;
  private klemmt = { x: 0, z: 0, t: 0 };
  /** So lange (s) klettert er noch; und: einmal ist er schon gefallen */
  private klettertT = 0;
  private gefallen = false;

  constructor(
    private readonly g: Game,
    private readonly def: Jagd | undefined,
  ) {}

  get lebt(): boolean {
    return !!this.e && !this.tot;
  }
  /** So viel stärker trifft es diesen hier, wenn die Etage zuschlägt */
  mal(e: Enemy, was: keyof typeof UMWELT): number {
    return e.jagt ? UMWELT[was] : 1;
  }
  /** Er rennt gerade auf den Spieler zu, und der steht im Weg (für den Autopiloten) */
  get gefahr(): boolean {
    const { e, sturm: s, g } = this;
    if (!e || !s?.rennt) return false;
    const dx = g.x - e.x,
      dz = g.z - e.z;
    return Math.hypot(dx, dz) < 3.6 && dx * s.dx + dz * s.dz > 0 && Math.abs(dx * s.dz - dz * s.dx) < 1;
  }

  update(dt: number): void {
    const { g, def } = this;
    if (!def || this.tot || g.dead) return;
    const S = g.stations!;
    if (!this.e) {
      if (S.at) this.t += dt;
      if (this.t > AB) this.kommt(def);
      return;
    }
    const e = this.e;
    if (e.state === S_DYING || e.gone || !g.enemies.includes(e)) return this.erlegt(e, def);
    e.track = 0;
    const d = Math.hypot(e.x - g.x, e.z - g.z);
    // (sein Tempo steht fest: Welle und Zorn machen ihn nicht schneller)
    e.def.speed = (NAH + (FERN - NAH) * clamp((d - ZIEHT_AN[0]) / (ZIEHT_AN[1] - ZIEHT_AN[0]), 0, 1)) / g.director.speedMul;
    this.wieder -= dt;
    this.klettertT -= dt;
    // (benommen oder umgeworfen: aus ist es mit dem Ansturm)
    if (e.daze > 0) this.sturm = null;
    if (this.torT >= 0) this.amTor(e, dt);
    // seine Schritte
    if (e.state === S_CHASE && e.daze <= 0 && this.torT < 0 && Math.hypot(e.vx + e.kx, e.vz + e.kz) > 0.5) {
      this.schritt -= dt * (this.sturm?.rennt ? 2.6 : 1);
      if (this.schritt <= 0) {
        this.schritt = SCHRITT;
        if (d < HOERT) g.sfx.play(stapft, 1.1 * (1 - d / HOERT) ** 1.4);
        if (d < 7) g.shake = Math.max(g.shake, 0.3 * (1 - d / 7));
      }
    }
  }

  private kommt(def: Jagd): void {
    const { g } = this;
    const S = g.stations!;
    // (wer weiter oben einsteigt – nur zum Testen –, den verfolgt er von einem Ort dahinter)
    const p = S.at > 1 ? S.list[S.at - 1].start : def;
    const e = g.brood.spawn(def.type, p.x, p.z);
    e.def = { ...e.def, hp: def.hp, score: 1500, damage: Math.round(e.def.damage * SANFT) };
    e.hp = e.maxHp = def.hp;
    e.jagt = e.sturz = true;
    e.mark = null;
    this.e = e;
    g.sfx.play(bruellt, 0.75);
    g.notes.stage(def.name, 3.6, { look: 'glow', col: VIOLETT, over: 'YOU ARE BEING HUNTED', sub: def.tip, subCol: VIOLETT, instead: true });
  }

  private erlegt(e: Enemy, def: Jagd): void {
    const { g } = this;
    this.tot = true;
    this.sturm = null;
    if (this.tor && this.torT >= 0) this.tor.pos = 0;
    this.torT = -1;
    g.score += Math.round(1500 * g.greed);
    // (liegt er, wo niemand hinkommt, landet es beim Spieler)
    const ort = g.stations!.hier(e.x, e.z) && !g.arena.inPit(e.x, e.z) ? e : g;
    const leg = (was: Partial<Pickup> & Pick<Pickup, 'kind'>, dx: number, dz: number): void => {
      const p = g.arena.landNear(ort.x + dx, ort.z + dz);
      g.pickups.push({ ...p, y: g.arena.groundAt(p.x, p.z) + 0.3, t: 0, ttl: 1e9, orbit: false, homing: false, ...was });
    };
    const kern = def.lohn === 'kern' ? seltener(g) : null;
    if (kern) leg({ kind: 'core', core: kern }, 0, 0);
    else if (g.perkLeft) leg({ kind: 'boon' }, 0, 0);
    else {
      g.maxHp += 15;
      g.hp = g.maxHp;
      g.notes.tick('+15 MAX HEALTH', GRUEN, 2.6);
    }
    leg({ kind: 'heart' }, 0.9, 0.5), leg({ kind: 'heart' }, -0.9, 0.5);
    (g.rules.arsenal?.kaliber ?? []).slice(0, 3).forEach((k, i) => leg({ kind: 'mun', cal: k, zahl: KALIBER[k].box * (KALIBER[k].selten ? 1 : 2) }, (i - 1) * 0.8, -0.9));
    g.flashes.push({ x: ort.x, y: 1.2, z: ort.z, radius: 8, col: VIOLETT, t: 0, life: 0.6, ball: 0 });
    g.notes.stage(def.name + ' IS DEAD', 3, { look: 'glow', col: GRUEN, sub: 'TAKE WHAT HE CARRIED', subCol: GRUEN, instead: true });
  }

  // ---------------------------------------------------------------- Wohin er geht

  /** Kann er geradewegs hin? Glas hält ihn nicht auf; `blind`: ein Schacht auch nicht, den sieht er nicht */
  bahn(e: Enemy, blind = false): boolean {
    const { g } = this;
    const A = g.arena;
    const d = Math.hypot(g.x - e.x, g.z - e.z) || 1,
      dx = (g.x - e.x) / d,
      dz = (g.z - e.z) / d;
    for (let t = 0.3; t < d; t += 0.3) for (const q of [-0.36, 0.36]) {
      const x = e.x + dx * t - dz * q,
        z = e.z + dz * t + dx * q,
        i = Math.floor(z) * A.w + Math.floor(x);
      if ((A.solid[i] && !A.glas[i]) || (!blind && A.inPit(x, z))) return false;
    }
    return true;
  }

  /** Die Brut fragt (ai/brood.ts): Lenkt er ihn gerade selbst? Dann steht in tmpDir, wohin – sonst benimmt er sich wie seinesgleichen */
  lenkt(e: Enemy, dt: number, dist: number, ux: number, uz: number): boolean {
    const { g } = this;
    tmpDir.x = tmpDir.z = 0;
    if (this.torT >= 0 || this.klettertT > 0) return true;
    if (this.sturm) return this.stuermt(e, this.sturm, dt, ux, uz);
    // (wer fällt, der fällt – auch wer noch mit einer Ferse auf der Kante steht)
    if (g.arena.inPit(e.x, e.z)) {
      for (const [dx, dz] of DIRS) if (g.arena.inPit(e.x + dx * 0.7, e.z + dz * 0.7)) (e.kx += dx * dt * 12), (e.kz += dz * dt * 12);
      return true;
    }
    const gt = g.stations!.zurueck;
    if (gt && gt.closed && !g.stations!.hier(e.x, e.z)) {
      this.folgt(e, gt, dt);
      return true;
    }
    this.feldTor = null;
    if (e.type !== 'brute' || this.wieder > 0 || e.state !== S_CHASE || g.dead || dist < STURM[0] || dist > STURM[1] || Math.abs(e.y - g.y) > 0.6 || !this.bahn(e, true)) return false;
    this.sturm = { t: 0, rennt: false, dx: ux, dz: uz, weg: 0, x: e.x, z: e.z, dt, hat: new Set() };
    this.stuerme++;
    e.state = S_WINDUP;
    e.t = 0;
    g.sfx.play(bruellt, g.volAt(e.x, e.z));
    return true;
  }

  /** Die Leere will ihn behalten (mechanics/leere.ts). Beim ersten Mal nicht: Er klettert heraus und kommt von hinten wieder */
  entkommt(e: Enemy): boolean {
    const { g } = this;
    const S = g.stations!;
    const rest = e.hp - e.maxHp * STURZ;
    if (this.gefallen || rest <= 0 || !S.at) return false;
    this.gefallen = true;
    this.sturm = null;
    this.klettertT = KLETTERT;
    e.hp = rest;
    const { x, z } = S.list[S.at - 1].start;
    Object.assign(e, { x, z, y: g.arena.groundAt(x, z), vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, state: S_CHASE, t: 0, daze: 0, toss: 0 });
    g.sfx.play(bruellt, 0.5);
    g.notes.tick('HE FELL - BUT YOU HEAR HIM CLIMB', VIOLETT, 3.4);
    return true;
  }

  /** Auf der anderen Seite des Rolltors: den Weg entlang bis davor. Tore dazwischen halten ihn nicht auf, das sieht ja keiner */
  private folgt(e: Enemy, gt: Gate, dt: number): void {
    const { g } = this;
    const A = g.arena;
    if (this.feldTor !== gt) this.misst(gt);
    const f = this.feld!;
    e.state = S_CHASE;
    const cx = Math.floor(e.x),
      cz = Math.floor(e.z),
      i = cz * A.w + cx;
    const [vx, vz] = this.seite(gt, -1, 1);
    if (Math.hypot(e.x - vx, e.z - vz) < 0.9 || f[i] === 0) {
      this.tor = gt;
      this.torT = 0;
      this.schlag = 0;
      return;
    }
    let best = i;
    for (const [dx, dz] of DIRS) {
      const j = i + dz * A.w + dx;
      if (f[j] >= 0 && (f[best] < 0 || f[j] < f[best])) best = j;
    }
    // (klemmt er irgendwo, oder ist ein Tor im Weg: weiter, als wäre nichts)
    const k = this.klemmt;
    if (Math.hypot(e.x - k.x, e.z - k.z) > 0.5) Object.assign(k, { x: e.x, z: e.z, t: 0 });
    else k.t += dt;
    const sperrt = (j: number): boolean => A.gates.some((t) => t.closed && t.cells.includes(j));
    if (k.t > KLEMMT || sperrt(best)) {
      k.t = 0;
      for (let n = 0; n < 3 && sperrt(best); n++) for (const [dx, dz] of DIRS) {
        const j = best + dz * A.w + dx;
        if (f[j] >= 0 && f[j] < f[best]) {
          best = j;
          break;
        }
      }
      if (sperrt(best)) return;
      e.x = (best % A.w) + 0.5;
      e.z = Math.floor(best / A.w) + 0.5;
      return;
    }
    const tx = (best % A.w) + 0.5 - e.x,
      tz = Math.floor(best / A.w) + 0.5 - e.z,
      l = Math.hypot(tx, tz) || 1,
      v = e.def.speed * g.director.speedMul;
    tmpDir.x = (tx / l) * v;
    tmpDir.z = (tz / l) * v;
  }

  /** Ein Punkt vor (-1) oder hinter (1) dem Tor, von draußen gesehen */
  private seite(gt: Gate, s: number, weit: number): [number, number] {
    const a = gt.axis === 0 ? 1 : 0,
      b = 1 - a;
    const innen = this.g.stations!.hier(gt.x + a, gt.z + b) ? 1 : -1;
    return [gt.x + a * innen * s * weit, gt.z + b * innen * s * weit];
  }

  /** Wie weit ist es von überall bis vor das Tor? */
  private misst(gt: Gate): void {
    const A = this.g.arena;
    this.feldTor = gt;
    const f = (this.feld = new Int16Array(A.w * A.h).fill(-1));
    const offen = new Set([...A.gates.filter((t) => t !== gt).flatMap((t) => t.cells), ...A.doors.flatMap((t) => t.cells)]);
    const [x, z] = this.seite(gt, -1, 1);
    const q = [Math.floor(z) * A.w + Math.floor(x)];
    f[q[0]] = 0;
    for (let n = 0; n < q.length; n++) for (const [dx, dz] of DIRS) {
      const j = q[n] + dz * A.w + dx;
      if (j < 0 || j >= f.length || f[j] >= 0 || (A.hard[j] && !A.glas[j] && !offen.has(j)) || A.inPit((j % A.w) + 0.5, Math.floor(j / A.w) + 0.5) || gt.cells.includes(j)) continue;
      f[j] = f[q[n]] + 1;
      q.push(j);
    }
  }

  /** Am Rolltor: Schläge, dann stemmt er es hoch. Gesperrt bleibt es die ganze Zeit, es sieht nur nicht so aus */
  private amTor(e: Enemy, dt: number): void {
    const { g } = this;
    const gt = this.tor!;
    // (der Spieler ist schon weiter: dann lässt er es und geht ihm nach)
    if (gt !== g.stations!.zurueck || !gt.closed) {
      if (gt.closed) gt.pos = 0;
      this.torT = -1;
      return;
    }
    this.torT += dt;
    const t = this.torT,
      [ax, az] = this.seite(gt, -1, 1),
      [bx, bz] = this.seite(gt, 1, 1.35),
      v = gateVol(Math.hypot(gt.x - g.x, gt.z - g.z));
    const hallo = SCHLAEGE * TAKT;
    if (t < hallo) {
      const u = (t % TAKT) / TAKT;
      gt.pos = 0.09 * Math.max(0, 1 - u * 3) * Math.abs(Math.cos(u * 30));
      if (t >= this.schlag * TAKT) {
        this.schlag++;
        g.sfx.play(wummert, 0.35 + 0.75 * v);
        g.shake = Math.max(g.shake, 0.7 * v);
        this.staub(gt, 14);
      }
      return;
    }
    const s = t - hallo;
    if (s < STEMMT) {
      if (s - dt <= 0) g.sfx.gateRise(v);
      gt.pos = HOCH * (s / STEMMT) ** 0.7;
    } else if (s < STEMMT + GEHT) {
      const u = (s - STEMMT) / GEHT;
      e.x = ax + (bx - ax) * u;
      e.z = az + (bz - az) * u;
      e.anim += dt;
    } else {
      gt.pos = HOCH * Math.max(0, 1 - (s - STEMMT - GEHT) / FAELLT);
      if (gt.pos > 0) return;
      this.torT = -1;
      this.durch++;
      this.wieder = Math.max(this.wieder, 1.6);
      e.state = S_CHASE;
      g.sfx.gateSlam(v);
      g.sfx.play(bruellt, 0.9 * v);
      g.shake = Math.max(g.shake, v);
      this.staub(gt, 20);
      g.flowT = 0;
    }
  }
  private staub(gt: Gate, n: number): void {
    const { g } = this;
    for (let i = 0; i < n; i++) {
      const u = rand(-gt.half, gt.half),
        [x, z] = gt.axis === 0 ? [gt.x, gt.z + u] : [gt.x + u, gt.z];
      g.parts.spawn(x, gt.y + rand(0, gt.height), z, rand(-1.6, 1.6), rand(-0.2, 1.4), rand(-1.6, 1.6), rand(0.3, 0.7), i % 3 ? 0.05 : 0.03, i % 3 ? DUST : SPARK, 4, i % 3 ? 0 : 1);
    }
  }

  // ---------------------------------------------------------------- Der Ansturm des Kolosses

  private stuermt(e: Enemy, s: Sturm, dt: number, ux: number, uz: number): boolean {
    const { g } = this;
    s.t += dt;
    if (!s.rennt) {
      e.state = S_WINDUP;
      e.t = Math.min(e.t, e.def.windup * 0.9);
      if (s.t < DUCKT - FEST) (s.dx = ux), (s.dz = uz);
      if (s.t < DUCKT) return true;
      s.rennt = true;
      s.t = 0;
      s.weg = Math.min(STURM[1] + DARUEBER, Math.hypot(g.x - e.x, g.z - e.z) + DARUEBER);
      s.x = e.x;
      s.z = e.z;
      e.state = S_CHASE;
    } else {
      const kam = (e.x - s.x) * s.dx + (e.z - s.z) * s.dz;
      s.weg -= kam;
      if (g.arena.inPit(e.x, e.z)) {
        // nichts mehr unter den Füßen
        e.kx *= 0.3;
        e.kz *= 0.3;
        if (this.gefallen) g.notes.tick('HE DID NOT LOOK DOWN', GRUEN, 2.6);
        return this.endet(3);
      }
      if (s.t > 0.1 && kam < RENNT * s.dt * 0.3) {
        // die Wand
        this.prall++;
        e.kx = e.kz = 0;
        g.brood.stun(e, PRALLT);
        g.sfx.play(wummert, g.volAt(e.x, e.z));
        g.shake = Math.max(g.shake, 0.9 * Math.max(0, 1 - Math.hypot(g.x - e.x, g.z - e.z) / 14));
        g.parts.burst(e.x + s.dx * 0.6, e.y + 0.9, e.z + s.dz * 0.6, 26, DUST, 3.6, 0.7, 0.06, 3, 0.1);
        g.notes.tick('HE HIT THE WALL - NOW', BERNSTEIN, 1.8);
        return this.endet(PRALLT + 2.6);
      }
      if (s.weg <= 0) {
        e.state = S_RECOVER;
        e.t = 0;
        return this.endet(rand(3.6, 5.6));
      }
    }
    s.x = e.x;
    s.z = e.z;
    s.dt = dt;
    // (der Stoß klingt noch in diesem Bild ab, siehe ai/brood.ts)
    const k = RENNT / Math.exp(-7 * dt);
    e.kx = s.dx * k;
    e.kz = s.dz * k;
    e.anim += dt * 1.6;
    for (const n of [0.5, 0.9]) for (const q of [-0.4, 0, 0.4]) {
      const glas = g.turm!.glas.zelle(e.x + s.dx * n - s.dz * q, e.z + s.dz * n + s.dx * q);
      if (glas) g.turm!.glas.bricht(glas, s.dx, s.dz);
    }
    if (Math.random() < dt * 40) g.parts.spawn(e.x + rand(-0.4, 0.4), 0.06, e.z + rand(-0.4, 0.4), -s.dx * 1.5 + rand(-0.6, 0.6), rand(0.3, 1.2), -s.dz * 1.5 + rand(-0.6, 0.6), 0.5, 0.06, DUST, 2, 0);
    if (!g.dead && Math.hypot(g.x - e.x, g.z - e.z) < e.def.radius + PLAYER_R + 0.3) {
      // (am Spieler ist Schluss: getroffen, aber benommen macht ihn nur die Wand)
      g.hurt(TRIFFT, e.x, e.z, e.type);
      e.kx = e.kz = 0;
      e.state = S_RECOVER;
      e.t = 0;
      return this.endet(rand(3.6, 5.6));
    }
    for (const o of [...g.enemies]) {
      if (o === e || s.hat.has(o) || !g.solidFoe(o) || o.def.fly > 0.8 || Math.hypot(o.x - e.x, o.z - e.z) > e.def.radius + o.def.radius + 0.2) continue;
      s.hat.add(o);
      o.kx += s.dx * 5 - s.dz * rand(-3, 3);
      o.kz += s.dz * 5 + s.dx * rand(-3, 3);
      g.damage(o, EIGENE, 0, 0, o.x, o.y + o.def.h * 0.5, o.z, true, true);
    }
    return true;
  }
  private endet(pause: number): true {
    this.sturm = null;
    this.wieder = pause;
    return true;
  }

  // ---------------------------------------------------------------- Bild

  /** Auf dem Radar steht er immer */
  get ort(): { x: number; z: number; col: RGB } | null {
    return this.lebt ? { x: this.e!.x, z: this.e!.z, col: VIOLETT } : null;
  }
  /** ... und ist er da, steht oben, wie viel noch in ihm steckt */
  get zeile(): { text: string; col: RGB; k?: number } | null {
    const { e, g } = this;
    if (!e || !this.lebt) return null;
    if (this.torT >= 0) return { text: 'HE IS AT THE SHUTTER', col: VIOLETT };
    if (e.state === S_SPAWN || Math.hypot(e.x - g.x, e.z - g.z) > 11 || !g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot)) return null;
    return { text: this.def!.name, col: VIOLETT, k: clamp(e.hp / e.maxHp, 0, 1) };
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const { e, sturm: s } = this;
    if (!e || !this.lebt) return;
    const d = Math.hypot(e.x - cam.x, e.z - cam.z);
    if (d > 32) return;
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    const k = 0.8 + 0.2 * Math.sin(time * 3.1);
    const c = s ? BERNSTEIN : VIOLETT;
    // ein Schein um ihn, der auch im Dunkeln verrät, wer da kommt (dicht vor dem Auge gedämpft)
    const nah = clamp((d - 0.8) / 2.5, 0.2, 1);
    r.add.disc(rx, rz, e.x + Math.cos(cam.yaw) * 0.4, e.y + e.def.h * 0.6, e.z + Math.sin(cam.yaw) * 0.4, e.def.w * 0.85, c[0], c[1], c[2], 0.3 * k * nah);
    r.add.floorDisc(e.x, e.y + 0.03, e.z, 1.15, c[0], c[1], c[2], 0.3 * k);
    r.lights.add(e.x, e.y + 1.1, e.z, 4.6, c[0] * 0.75 * k * nah, c[1] * 0.75 * k * nah, c[2] * 0.75 * k * nah);
    if (!s || s.rennt) return;
    // dorthin stürmt er gleich
    const u = s.t / DUCKT;
    for (let i = 1; i < 12; i++) {
      const x = e.x + s.dx * i * 0.9,
        z = e.z + s.dz * i * 0.9;
      if (this.g.arena.isSolid(x, z)) break;
      const an = i / 12 < u * 1.5,
        // (dicht vor dem Auge gedämpft)
        p = (0.7 + 0.3 * Math.sin(time * 26 - i)) * clamp((Math.hypot(x - cam.x, z - cam.z) - 0.6) / 4, 0.12, 1);
      r.add.floorDisc(x, e.y + 0.035, z, 0.62, BERNSTEIN[0], BERNSTEIN[1], BERNSTEIN[2], (an ? 1 : 0.15) * p);
      if (an && i % 3 === 1) r.lights.add(x, e.y + 0.3, z, 2.4, 0.9 * p, 0.6 * p, 0.16 * p);
    }
  }
}
