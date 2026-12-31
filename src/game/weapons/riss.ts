// Der Riss, den eine Gravitationsgranate in den Raum reißt. Zweieinhalb Sekunden steht er offen, und alles in der Nähe stürzt hinein: Die Brut
// hebt es von den Füßen, ihre Geschosse biegen ab, Leichen, Blut und Funken rutschen über den Boden, und liegen Splittergranaten herum, gehen sie
// darin hoch. Wer in seine Mitte gerät, wird zermahlen und verschwindet spurlos. Ein Koloss stemmt sich dagegen, der Fürst rührt sich nicht. Dann
// fällt er in sich zusammen, und was noch da ist, schleudert er davon. Auch am Spieler zieht er, aber er tut ihm nichts.
//
// Von außen: Granaten ruft oeffne (WIRKUNG in granaten.ts), das Arsenal update, Rules lights und draw. Gezeichnet wird er im Renderer (RISS_FS, und
// SOG_FS biegt das Bild um ihn herum); wie einer hineingezogen wird, zeigt draw/brood.ts (Enemy.sog).
import { clamp, damp, rand } from '../../core/util';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { PLAYER_R, S_DYING, S_SPAWN } from '../common';
import { GRANATEN } from '../data/arsenal';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { rundum } from './flug';

/** Sein Ablauf (s): so lange reißt er auf, so lange steht er insgesamt, so lange fällt er zusammen */
const REISST = 0.3,
  STEHT = 2.6,
  FAELLT = 0.26;
/** Mehr als so viele zugleich gibt es nicht: Beim nächsten fällt der älteste zusammen */
const MOST = 3;
/** Sog (Schritt je Sekunde): am Rand, dazu bis zur Mitte hin; so viel davon zieht im Kreis */
const SOG = { rand: 1.7, mitte: 6.6, kreis: 0.42 };
/** Wer so nah an seiner Mitte ist (dazu seine halbe Breite), wird zermahlen: alle TAKT Sekunden so viel, wie die Waffe an Schaden hat */
const KERN = 0.85,
  TAKT = 0.15;
/** ... den Fürsten kostet das nur einen Teil */
const FUERST = 0.45;
/** So lange (s) dauert es, bis einer ganz darin verschwunden ist */
export const SCHLUCKT = 0.32;
/** Fällt er zusammen: so viel Mal der Schaden, so weit, so fest der Stoß */
const ZULETZT = { mal: 5, weit: 2.4, stoss: 7 };
/** Der Spieler: ab hier spürt er den Sog, und so schnell zieht es ihn höchstens (Schritt je Sekunde; er läuft gut fünf) */
const SPIELER = { weit: 3.8, sog: 1.7 };
/** Violett, fast weiß, blau */
const FUNKEN: readonly RGB[] = [[0.62, 0.4, 1], [0.86, 0.76, 1], [0.34, 0.3, 0.9]];
const LUFT = { lo: 0, hi: 0 };

export interface Riss {
  x: number;
  y: number;
  z: number;
  t: number;
  dmg: number;
  /** so herum dreht es sich um ihn; sein Muster */
  dreh: 1 | -1;
  seed: number;
  takt: number;
  /** so viele hat er verschluckt; und eben einen (klingt ab) */
  satt: number;
  biss: number;
  /** 0..1: Der Spieler sieht ihn – hinter einer Mauer verzerrt er nichts */
  frei: number;
  zu: boolean;
}

const weich = (k: number): number => {
  const c = clamp(k, 0, 1);
  return c * c * (3 - 2 * c);
};
/** So fest zieht er gerade (0..1) */
const kraft = (r: Riss): number => (r.zu ? 0 : weich(r.t / REISST));
/** So leicht lässt sich einer ziehen */
const gewicht = (e: Enemy): number => clamp(1.2 - e.def.hp / 45, 0.45, 1);

export class Risse {
  list: Riss[] = [];
  /** für die Auswertung */
  geschluckt = 0;
  private n = 0;
  /** jemand hängt noch im Sog, auch wenn kein Riss mehr offen ist */
  private rest = false;

  constructor(private readonly g: Game) {}

  /** Hier reißt der Raum auf */
  oeffne(x: number, y: number, z: number, dmg: number): void {
    const { g } = this;
    const A = g.arena;
    // (auf einem Altar oder einem Grab käme keiner an ihn heran: Er reißt daneben auf)
    const { x: x0, z: z0 } = { x, z };
    for (let d = 0.2; d < 2.6 && A.isSolid(x, z); d += 0.2) for (let k = 0; k < 16; k++) {
      const nx = x0 + Math.cos((k * Math.PI) / 8) * d,
        nz = z0 + Math.sin((k * Math.PI) / 8) * d;
      if (A.isSolid(nx, nz) || !A.los(x0, z0, nx, nz, A.wall)) continue;
      x = nx;
      z = nz;
      break;
    }
    // (und nicht halb in einer Mauer: von dort rückt er ab)
    for (let i = 0; i < 4; i++) for (let k = 0; k < 8; k++) {
      const c = Math.cos((k * Math.PI) / 4),
        s = Math.sin((k * Math.PI) / 4);
      if (!A.isSolid(x + c * 0.7, z + s * 0.7) || A.isSolid(x - c * 0.15, z - s * 0.15)) continue;
      x -= c * 0.12;
      z -= s * 0.12;
    }
    A.airBox(x, z, 0.1, LUFT);
    const boden = A.inAbyss(x, z) ? A.hoverAt(x, z) : A.surfaceAt(x, z);
    y = clamp(y, boden + 1.25, Math.max(boden + 1.25, LUFT.hi - 1.2));
    const offen = this.list.filter((r) => !r.zu);
    if (offen.length >= MOST) offen[0].t = Math.max(offen[0].t, STEHT);
    this.n++;
    this.list.push({ x, y, z, t: 0, dmg, dreh: this.n & 1 ? 1 : -1, seed: (this.n * 7.31) % 50, takt: REISST * 0.6, satt: 0, biss: 1, frei: 0, zu: false });
    const dp = Math.hypot(g.x - x, g.z - z);
    g.flashes.push({ x, y, z, radius: 8, col: [0.62, 0.46, 1], t: 0, life: 0.3, ball: 0, far: 1.6 });
    g.parts.burst(x, y, z, 26, FUNKEN[1], 7, 0.5, 0.026, 1.5, 1, true);
    g.shake = Math.min(1.8, g.shake + 0.6 / (1 + dp * 0.2));
    g.sfx.play(klang.reisst, 1 / (1 + dp * 0.05));
  }

  /** Einmal je Bild */
  update(dt: number): void {
    if (!this.list.length && !this.rest) return;
    this.schlucke(dt);
    for (const r of this.list) {
      r.t += dt;
      r.biss = Math.max(0, r.biss - dt * 3.5);
      r.frei = damp(r.frei, this.g.arena.los(this.g.x, this.g.z, r.x, r.z, this.g.arena.shot) ? 1 : 0, 14, dt);
      if (r.zu) continue;
      if (r.t < STEHT) this.zieht(r, dt);
      else this.schliesst(r);
    }
    this.list = this.list.filter((r) => !r.zu || r.t < FAELLT);
  }

  // ---------------------------------------------------------------- Der Sog

  private zieht(r: Riss, dt: number): void {
    const { g } = this;
    const A = g.arena;
    const { weite } = GRANATEN.riss;
    const k = kraft(r);
    r.takt -= dt;
    const mahlt = r.takt <= 0;
    if (mahlt) r.takt += TAKT;
    for (const e of [...g.enemies]) {
      if (!g.solidFoe(e) || e.posed || (e.sog && e.sog.weg >= 0)) continue;
      const dx = r.x - e.x,
        dz = r.z - e.z,
        d = Math.hypot(dx, dz);
      const cy = e.y + e.def.fly + e.def.h * 0.5;
      if (d > weite || Math.abs(cy - r.y) > 2.8 || !A.los(r.x, r.z, e.x, e.z, A.shot)) continue;
      if (e.type !== 'lord' && e.state !== S_SPAWN) {
        const v = Math.min((SOG.rand + SOG.mitte * (1 - d / weite) ** 1.3) * k * gewicht(e), d * 14);
        const nx = dx / (d || 1),
          nz = dz / (d || 1);
        g.brood.stun(e, 0.2);
        e.vx = e.vz = 0;
        // (der Rückstoß trägt ihn: Er klingt von selbst ab, sobald der Sog nachlässt)
        e.kx = (nx - nz * SOG.kreis * r.dreh) * v;
        e.kz = (nz + nx * SOG.kreis * r.dreh) * v;
        // (über der Leere hält er sie: Sie stürzen erst, wenn er zusammenfällt)
        if (A.inAbyss(e.x, e.z)) {
          e.y = Math.max(e.y, A.hoverAt(e.x, e.z));
          e.vy = 0;
        }
        const nah = k * clamp(1.15 - d / 2.8, 0, 1);
        e.sog ??= { k: 0, x: r.x, y: r.y, z: r.z, weg: -1 };
        Object.assign(e.sog, { k: Math.max(e.sog.k, damp(e.sog.k, nah, 10, dt)), x: r.x, y: r.y, z: r.z });
        this.rest = true;
      }
      if (mahlt && d < KERN + e.def.radius * 0.5) this.mahle(r, e, cy);
    }
    this.zerre(r, k, dt);
  }

  /** Wer in der Mitte ist, wird zermahlen – und wen das umbringt, den verschluckt er */
  private mahle(r: Riss, e: Enemy, cy: number): void {
    const { g } = this;
    const dmg = r.dmg * (e.type === 'lord' ? FUERST : 1);
    if (e.type !== 'lord' && e.hp <= dmg && e.proof <= 0) {
      e.ward = 0;
      e.sog ??= { k: 1, x: r.x, y: r.y, z: r.z, weg: 0 };
      e.sog.weg = 0;
      r.satt++;
      r.biss = 1;
      this.rest = true;
      g.sfx.play(klang.schluckt, g.volAt(r.x, r.z), r.satt);
      return;
    }
    g.damage(e, dmg, 0, 0, e.x, cy, e.z, true, true);
  }

  /** Wer darin verschwindet, zappelt noch einen Augenblick; dann ist er fort, und nichts bleibt liegen */
  private schlucke(dt: number): void {
    const { g } = this;
    this.rest = false;
    for (const e of [...g.enemies]) {
      const s = e.sog;
      if (!s) continue;
      if (e.state === S_DYING) {
        // (ein anderer Schuss war schneller)
        e.sog = undefined;
        continue;
      }
      if (s.weg < 0) {
        s.k = Math.max(0, s.k - dt * 3);
        if (s.k > 0) this.rest = true;
        else e.sog = undefined;
        continue;
      }
      this.rest = true;
      s.weg += dt;
      s.k = 1;
      e.kx = e.kz = e.vx = e.vz = 0;
      e.daze = Math.max(e.daze, 0.2);
      if (s.weg < SCHLUCKT) continue;
      this.geschluckt++;
      e.verschluckt = true;
      g.parts.burst(s.x, s.y, s.z, 7, FUNKEN[1], 3.2, 0.35, 0.024, 0.5, 1, true);
      g.kill(e, true);
    }
  }

  /** ... und alles andere: Geschosse, Granaten, Tote, Beute, Funken – und der Spieler */
  private zerre(r: Riss, k: number, dt: number): void {
    const { g } = this;
    const A = g.arena;
    const { weite } = GRANATEN.riss;
    for (const s of g.shots.list) {
      const dx = r.x - s.x,
        dy = r.y - s.y,
        dz = r.z - s.z,
        d = Math.hypot(dx, dy, dz);
      if (d > weite) continue;
      if (d < 0.6) {
        // (ein Klageschrei erstickt hörbar)
        g.gun.quell(s.x, s.z, 0.05);
        s.kind = 0;
        s.dmg = 0;
        s.life = -1;
        r.biss = Math.max(r.biss, 0.5);
        g.parts.burst(r.x, r.y, r.z, 5, FUNKEN[1], 3, 0.3, 0.022, 0.5, 1, true);
        continue;
      }
      const a = (60 * k * (1 - d / weite) * dt) / d;
      s.vx += dx * a;
      s.vy += dy * a || 0.001;
      s.vz += dz * a;
    }
    g.shots.list = g.shots.list.filter((s) => s.life > 0);
    g.rules.arsenal!.granaten.zieh(r.x, r.y, r.z, weite, k, dt);
    for (let i = g.gang.bodies.length - 1; i >= 0; i--) {
      const b = g.gang.bodies[i];
      const dx = r.x - b.x,
        dz = r.z - b.z,
        d = Math.hypot(dx, dz);
      if (d > weite || !A.los(r.x, r.z, b.x, b.z, A.shot)) continue;
      if (d < 0.45 && b.y > r.y - 0.55) {
        g.gang.bodies.splice(i, 1);
        r.biss = Math.max(r.biss, 0.6);
        continue;
      }
      const v = Math.min((0.6 + 5 * (1 - d / weite)) * k, d * 9) / (d || 1);
      b.vx = dx * v;
      b.vz = dz * v;
      // (über den Boden heran, das letzte Stück hebt es ihn hoch; im Fallen sinkt er sonst 3,5 je Sekunde: draw/bande.ts, stir)
      if (d < 1.1) b.y = Math.min(r.y, b.y + (3.5 + 4 * k) * dt);
    }
    // (die Beute sammelt sich nur um ihn herum: Verschlingen soll er sie nicht)
    for (const p of g.pickups) {
      const dx = r.x - p.x,
        dz = r.z - p.z,
        d = Math.hypot(dx, dz);
      if (p.orbit || p.homing || d > weite || d < 0.8 || !A.los(r.x, r.z, p.x, p.z, A.shot)) continue;
      const v = Math.min(2.6 * k * dt, d - 0.8) / d;
      if (A.inPit(p.x + dx * v, p.z + dz * v)) continue;
      p.x += dx * v;
      p.z += dz * v;
    }
    g.parts.zieh(r.x, r.y, r.z, weite, 34 * k, dt, r.dreh);
    for (let n = 150 * k * dt + Math.random(); n >= 1; n--) {
      const a = rand(0, 6.283),
        d = rand(1.2, weite * 0.8),
        v = rand(2, 4);
      const c = Math.cos(a),
        s = Math.sin(a);
      g.parts.spawn(r.x + c * d, r.y + rand(-1, 1.3), r.z + s * d, (-c + s * r.dreh * 0.8) * v, rand(-0.5, 0.5), (-s - c * r.dreh * 0.8) * v, rand(0.4, 0.8), rand(0.016, 0.03), FUNKEN[Math.floor(Math.random() * 3)], 0, 1, true);
    }
    const dx = r.x - g.x,
      dz = r.z - g.z,
      d = Math.hypot(dx, dz);
    g.shake = Math.max(g.shake, (0.42 * k) / (1 + d * 0.28));
    if (g.dead || g.dash.t > 0 || d > SPIELER.weit || d < 0.5 || !A.los(g.x, g.z, r.x, r.z, A.shot)) return;
    const v = (SPIELER.sog * k * (1 - d / SPIELER.weit) ** 0.7 * dt) / d;
    // (in die Glut und in die Leere zieht er ihn nie)
    if (!A.inPit(g.x + (dx / d) * 0.4, g.z + (dz / d) * 0.4)) A.moveStep(g, dx * v, dz * v, PLAYER_R);
  }

  // ---------------------------------------------------------------- Er fällt in sich zusammen

  private schliesst(r: Riss): void {
    const { g } = this;
    const { x, y, z } = r;
    r.zu = true;
    r.t = 0;
    r.biss = 1;
    rundum(g, x, y, z, ZULETZT.weit, 2.4, (e, dx, dz, _d, cy) => {
      if (e.sog && e.sog.weg >= 0) return;
      if (e.type !== 'lord') {
        e.kx = dx * ZULETZT.stoss * gewicht(e);
        e.kz = dz * ZULETZT.stoss * gewicht(e);
      }
      g.damage(e, r.dmg * ZULETZT.mal * (e.type === 'lord' ? FUERST : 1), 0, 0, e.x, cy, e.z, true, true);
    });
    g.rules.arsenal!.granaten.steckAn(x, z, ZULETZT.weit);
    const dp = Math.hypot(g.x - x, g.z - z);
    g.flashes.push({ x, y, z, radius: 9, col: [0.4, 0.3, 0.66], t: 0, life: 0.34, ball: clamp(0.1 + dp * 0.05, 0.12, 0.4), far: 1.8 });
    g.rings.push({ x, z, radius: ZULETZT.weit * 1.5, col: [0.3, 0.2, 0.5], t: 0, life: 0.34, glow: 0 });
    g.parts.burst(x, y, z, 34, FUNKEN[1], 9, 0.5, 0.026, 1.5, 1, true);
    g.parts.burst(x, y, z, 22, FUNKEN[0], 6, 0.7, 0.03, 2, 1, true);
    g.shake = Math.min(2, g.shake + 0.9 / (1 + dp * 0.22));
    g.feel.blast(x, z, 0.6);
    g.sfx.play(klang.schlaegtZu, 1 / (1 + dp * 0.05));
  }

  // ---------------------------------------------------------------- Zu sehen

  /** So weit ist er offen: in der Höhe, in der Breite. Erst ein Strich, dann klafft er; am Ende wird er wieder ein Strich */
  private offen(r: Riss): [number, number] {
    if (r.zu) {
      const p = r.t / FAELLT;
      return [1 + 0.35 * weich(p * 2) - 1.35 * weich(p * 2 - 1), 1 - weich(p * 1.7)];
    }
    // (kurz vor Schluss zieht er sich schon zusammen)
    const ende = weich((r.t - STEHT + 0.3) / 0.3);
    return [weich(r.t / (REISST * 0.55)), weich((r.t - REISST * 0.3) / (REISST * 0.9)) * (1 - 0.35 * ende)];
  }

  lights(L: LightSet): void {
    for (const r of this.list) {
      const [, b] = this.offen(r);
      const k = (0.75 + 0.6 * r.biss + 0.12 * Math.sin(r.t * 31)) * Math.max(b, 0.25);
      L.add(r.x, r.y + 0.1, r.z, 6.5, 0.62 * k, 0.42 * k, 1.15 * k);
    }
  }

  draw(r: Renderer, rx: number, rz: number): void {
    const { g } = this;
    for (const q of this.list) {
      const [hoch, breit] = this.offen(q);
      const gross = 1 + Math.min(0.18, q.satt * 0.03);
      r.risse.push({ x: q.x, y: q.y, z: q.z, hoch, breit, gross, seed: q.seed, biss: q.biss, dreh: q.dreh, sog: 0.85 * q.frei * breit });
      // ein Hof um ihn, und unter ihm verschluckt er das Licht
      const nah = clamp((Math.hypot(q.x - g.x, q.z - g.z) - 0.6) / 2.4, 0.25, 1);
      // (hinter ihm: Seine Schwärze soll schwarz bleiben)
      r.add.disc(rx, rz, q.x + rz * 0.2, q.y, q.z - rx * 0.2, 1.7 * gross, 0.42, 0.26, 0.9, (0.2 + 0.22 * q.biss) * breit * nah);
      const boden = g.arena.surfaceAt(q.x, q.z);
      if (q.y - boden < 3) r.shadows.floorDisc(q.x, boden + 0.012, q.z, 1.25 * gross * breit, 0, 0, 0, 0.62);
    }
  }
}
