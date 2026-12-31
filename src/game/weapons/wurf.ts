// Die Machete, geworfen (die zweite Taste). Sie überschlägt sich, fährt durch alles, was davon fällt, und bleibt im Ersten stecken, der stehen bleibt,
// oder in der Mauer. Dann reißt sie sich los und kommt zurück in seine Hand; wer im Weg steht, bekommt noch einen Schnitt. Bis dahin ist die Hand leer.
// Wen sie so fällt, der steht nicht wieder auf, lässt aber nicht mehr Munition da als sonst: Dafür muss man heran (klinge.ts).
//
// Von außen: das Arsenal ruft wirf und update, Rules draw und lights; hud/arsenal.ts liest phase, t und gefangen.
import { FLUG_MACHETE, macheteImFlug } from '../../art/waffen/arsenal/fund';
import { clamp, rand } from '../../core/util';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { away, EYE, S_DYING, WHITE } from '../common';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { abschuss, beruehrt } from './flug';

/** So lange (s) holt er aus */
export const AUSHOLEN = 0.09;
/** Schritt je Sekunde hin und zurück, so weit fliegt sie höchstens, so lange (s) steckt sie, so dick ist sie */
const HIN = 17,
  ZURUECK = 25,
  WEIT = 10,
  STECKT = 0.2,
  DICK = 0.26;
/** Schaden auf dem Hinweg und auf dem Rückweg */
const SCHLAG = 5,
  SCHNITT = 1.5;
/** Hat er sie gefangen, kann er so lange (s) nur zuschlagen, nicht gleich wieder werfen */
const FASST = 0.3;
/** Länger als das (s) braucht sie nie zurück */
const SPAETESTENS = 1.2;
/** Wen sie trifft, der taumelt so lange (s); und so viel Blut bringt sie mit */
const TAUMELT = 0.35,
  BLUT = 0.28;
/** Umdrehungen je Sekunde */
const WIRBELT = 3.4;
const KNOCHEN: RGB = [0.93, 0.87, 0.7];
const FUNKE: RGB = [1, 0.86, 0.6];
/** Welt je Bildpunkt */
const PX = 0.0105;

const licht: [number, number, number] = [1, 1, 1];

export class Wurf {
  /** Sie ist in seiner Hand, er holt aus, sie fliegt, sie steckt, sie kommt zurück */
  phase: 'da' | 'holt' | 'hin' | 'steckt' | 'zurueck' = 'da';
  /** Zeit in dieser Phase (s), und seit er sie gefangen hat */
  t = 0;
  gefangen = 9;
  x = 0;
  y = 0;
  z = 0;
  /** für die Auswertung */
  readonly log = { hits: 0, kills: 0 };
  private vx = 0;
  private vz = 0;
  private y0 = 0;
  private ty = 0;
  private td = 1;
  private s = 0;
  private dreh = 0;
  private pfeift = 0;
  /** in wem sie steckt (null: in der Mauer), und wo */
  private an: Enemy | null = null;
  private readonly ab = { x: 0, y: 0, z: 0 };
  /** Wen sie auf diesem Weg schon hatte */
  private readonly schon = new Set<Enemy>();

  constructor(private readonly g: Game) {}

  /** Sie ist nicht in seiner Hand (oder verlässt sie gerade) */
  get weg(): boolean {
    return this.phase !== 'da';
  }

  /** Er hat sie fest in der Hand */
  get bereit(): boolean {
    return this.phase === 'da' && this.gefangen >= FASST;
  }

  wirf(): void {
    this.geht('holt');
  }

  private geht(phase: Wurf['phase']): void {
    this.phase = phase;
    this.t = 0;
    this.schon.clear();
  }

  /** Einmal je Bild, auch wenn er längst eine andere Waffe hält */
  update(dt: number): void {
    this.gefangen += dt;
    if (this.phase === 'da') return;
    this.t += dt;
    if (this.phase === 'holt') {
      if (this.t >= AUSHOLEN) this.los();
      return;
    }
    if (this.phase === 'steckt') {
      if (this.an && !this.an.gone) {
        this.x = this.an.x + this.ab.x;
        this.y = this.an.y + this.ab.y;
        this.z = this.an.z + this.ab.z;
      }
      if (this.t < STECKT) return;
      this.geht('zurueck');
      this.g.sfx.play(klang.loest, this.g.volAt(this.x, this.z));
      return;
    }
    this.dreh += dt * WIRBELT * (this.phase === 'hin' ? 1 : -1.25);
    if ((this.pfeift -= dt) <= 0) {
      this.pfeift = 0.13;
      this.g.sfx.play(klang.wirbelt, this.g.volAt(this.x, this.z));
    }
    if (this.phase === 'hin') this.fliegt(dt);
    else this.kehrt(dt);
  }

  private los(): void {
    const { g } = this;
    this.geht('hin');
    const { x, y, z, dx, dz, ty, td } = abschuss(g, g.yaw, [0.04, -0.06, 0.55]);
    this.x = x;
    this.y = this.y0 = y;
    this.z = z;
    this.vx = dx * HIN;
    this.vz = dz * HIN;
    this.ty = ty;
    this.td = td;
    this.s = this.dreh = this.pfeift = 0;
    g.roll = clamp(g.roll - 0.012, -0.12, 0.12);
    g.sfx.play(klang.schwung, 2);
  }

  private fliegt(dt: number): void {
    const { g } = this;
    for (let left = dt; left > 0; ) {
      const h = Math.min(left, 0.2 / HIN);
      left -= h;
      this.s += HIN * h;
      this.y = this.y0 + (this.ty - this.y0) * Math.min(1, this.s / this.td);
      const nx = this.x + this.vx * h,
        nz = this.z + this.vz * h;
      if (g.bolts.solidAt(nx, nz, this.y)) {
        this.stein();
        return;
      }
      this.x = nx;
      this.z = nz;
      for (const e of [...g.enemies]) {
        if (this.schon.has(e) || !g.solidFoe(e) || !beruehrt(e, this.x, this.y, this.z, DICK)) continue;
        if (this.trifft(e, SCHLAG, this.vx / HIN, this.vz / HIN)) continue;
        // er steht noch: Hier bleibt sie stecken
        this.steckt(e);
        return;
      }
      if (this.s < WEIT) continue;
      this.geht('zurueck');
      return;
    }
    if (g.shots.list.length) g.gun.quell(this.x, this.z, 0.6);
  }

  private kehrt(dt: number): void {
    const { g } = this;
    // (in die rechte Hand, ein Stück vor ihm)
    const c = Math.cos(g.yaw),
      s = Math.sin(g.yaw);
    const dx = g.x + c * 0.35 - s * 0.2 - this.x,
      dz = g.z + s * 0.35 + c * 0.2 - this.z,
      dy = g.eyeY + EYE - 0.22 - this.y;
    const d = Math.hypot(dx, dz);
    const v = ZURUECK * Math.min(1, 0.35 + this.t * 3) * dt;
    if (d <= v + 0.15 || this.t > SPAETESTENS || g.dead) {
      this.geht('da');
      this.gefangen = 0;
      // (hält er inzwischen etwas anderes, steckt sie einfach wieder am Gürtel)
      if (g.rules.arsenal?.def.klinge) g.shake = Math.min(1.5, g.shake + 0.12);
      g.sfx.play(klang.faengt);
      return;
    }
    this.x += (dx / d) * v;
    this.z += (dz / d) * v;
    this.y += dy * Math.min(1, v / d);
    for (const e of [...g.enemies]) if (!this.schon.has(e) && g.solidFoe(e) && beruehrt(e, this.x, this.y, this.z, DICK)) this.trifft(e, SCHNITT, dx / d, dz / d);
  }

  /** Sie fährt in ihn. true: Er fällt davon */
  private trifft(e: Enemy, dmg: number, dx: number, dz: number): boolean {
    const { g } = this;
    this.schon.add(e);
    const hin = this.phase === 'hin';
    const blutet = g.gore.bits(e) !== null;
    g.rend = true;
    g.damage(e, dmg, dx * (hin ? 1.1 : 0.4), dz * (hin ? 1.1 : 0.4), this.x, this.y, this.z, true, hin);
    g.rend = false;
    const tot = e.state === S_DYING;
    const { klinge } = g.rules.arsenal!;
    if (blutet) klinge.blut = Math.min(1, klinge.blut + BLUT);
    this.log.hits++;
    if (tot) this.log.kills++;
    else if (e.type !== 'lord') g.brood.stun(e, TAUMELT);
    if (hin) g.dash.stop = Math.max(g.dash.stop, 0.03);
    g.shake = Math.min(1.5, g.shake + 0.2);
    g.sfx.play(klang.schnitt, hin, tot);
    return tot;
  }

  private steckt(e: Enemy | null): void {
    this.geht('steckt');
    this.an = e;
    if (e) Object.assign(this.ab, { x: this.x - e.x, y: this.y - e.y, z: this.z - e.z });
  }

  private stein(): void {
    const { g, x, y, z } = this;
    const fx = this.vx / HIN,
      fz = this.vz / HIN;
    g.parts.burst(x, y, z, 12, FUNKE, 3.2, 0.35, 0.022, 3, 1, true);
    g.fumes.struck(x, y, z, fx, fz, FUNKE);
    g.sfx.play(klang.stein);
    this.steckt(null);
  }

  lights(L: LightSet): void {
    if (this.phase === 'hin' || this.phase === 'zurueck') L.add(this.x, this.y, this.z, 2.2, KNOCHEN[0] * 0.35, KNOCHEN[1] * 0.35, KNOCHEN[2] * 0.35);
  }

  draw(r: Renderer, rx: number, rz: number): void {
    const { g, x, y, z, phase } = this;
    const name = (f: number): string => 'wurf' + f;
    // (solange er sie nur hält, entsteht je Bild eines der Bilder des Flugs: So stockt beim ersten Wurf nichts)
    if (g.rules.arsenal!.def.klinge) for (let f = 0; f < FLUG_MACHETE; f++) if (!r.rects[name(f)]) {
      r.addSprite(name(f), macheteImFlug(f));
      break;
    }
    if (phase === 'da' || phase === 'holt') return;
    const k = away(Math.hypot(x - g.x, z - g.z));
    // (aus der Hand kommt sie klein: So dicht vor dem Auge verdeckte sie alles)
    const px = PX * (phase === 'hin' ? Math.min(1, 0.4 + this.t * 5) : 1);
    r.lights.sample(x, y, z, licht, 0.55);
    const zeige = (dreh: number, bx: number, bz: number, alpha: number): void => {
      const f = ((Math.floor(dreh * FLUG_MACHETE) % FLUG_MACHETE) + FLUG_MACHETE) % FLUG_MACHETE;
      if (!r.rects[name(f)] && !r.addSprite(name(f), macheteImFlug(f))) return;
      const q = r.rects[name(f)];
      r.world.billboard(q, rx, rz, bx, y - (q.h * px) / 2, bz, q.w * px, q.h * px, licht, WHITE, alpha, 0, 0.22);
    };
    zeige(this.dreh, x, z, 1);
    if (phase !== 'steckt') {
      // ihre Spur: ein Reif aus Knochenlicht, nicht rot
      r.add.disc(rx, rz, x, y, z, 0.42, KNOCHEN[0], KNOCHEN[1], KNOCHEN[2], 0.05 + 0.12 * k);
      if (Math.random() < 0.4) g.parts.spawn(x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), z + rand(-0.2, 0.2), 0, rand(-0.2, 0.2), 0, 0.18, 0.02, KNOCHEN, 0, 0.6, true);
    }
    const boden = g.arena.surfaceAt(x, z);
    if (y - boden < 2.5) r.shadows.floorDisc(x, boden + 0.01, z, 0.24, 0, 0, 0, 0.4);
  }
}
