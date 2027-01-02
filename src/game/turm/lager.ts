// Keycards und verschlossene Lager. In der Welle davor trägt einer von denen, die kommen, die Karte: Er leuchtet und steht auf dem Radar, und fällt er,
// fliegt sie einem zu. Die Tür liegt am selben Kampfplatz und geht auf, sobald man mit der Karte davorsteht. Wer keine Lust hat, geht einfach weiter.
//
// Darin liegt, was es sonst nirgends gibt: seltene Kerne fürs klassische Arsenal (weapons/arsenal.ts), ein Segen oder eine Waffe.
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { kartenton } from '../../klang/turm';
import { S_CHASE, S_DYING } from '../common';
import type { Gate } from '../arena';
import { CORE_KINDS, type CoreKind } from '../data/arms';
import { KALIBER } from '../data/arsenal';
import type { EType } from '../data/enemies';
import type { Enemy, Pickup } from '../entities';
import type { Game } from '../game';
import type { Lager } from './plan';

/** So lange (s) nach Beginn der Welle nimmt einer die Karte an sich */
const AB = 3.5;
/** So nah muss man vor die Tür */
const OEFFNET = 2.5;
/** So lange (s) fliegt sie */
const FLUG = 0.55;
const GELB: RGB = [1, 0.76, 0.26];
/** Wer sie trägt: keiner, der fliegt, kriecht oder gleich platzt */
const TRAEGT = new Set<EType>(['grunt', 'spitter', 'leaper', 'marauder', 'revenant', 'brute', 'ringer', 'pyro', 'rattler', 'toad', 'flayer']);
const tmpL: [number, number, number] = [1, 1, 1];

interface Raum extends Lager {
  gt: Gate;
  karte: 'aus' | 'traegt' | 'fliegt' | 'hat' | 'auf';
}

export class Lagerraeume {
  readonly list: Raum[];
  traeger: Enemy | null = null;
  /** so viele Lager sind offen */
  offen = 0;
  private fliegend: { x: number; y: number; z: number; t: number; da: () => void }[] = [];

  constructor(
    private readonly g: Game,
    def: readonly Lager[],
  ) {
    const A = g.arena;
    this.list = def.map((l) => ({ ...l, karte: 'aus', gt: A.gates.find((t) => t.cells.includes(l.tor[1] * A.w + l.tor[0]))! }));
  }

  /** Die Türen sind von Anfang an zu */
  init(): void {
    for (const { gt } of this.list) {
      this.g.arena.setGate(gt, true);
      gt.next = true;
      gt.moving = 0;
      gt.pos = 0;
    }
  }

  tuer(gt: Gate): Raum | undefined {
    return this.list.find((l) => l.gt === gt);
  }

  /** Eine Karte löst sich von einem Toten und fliegt zum Spieler */
  fliegt(x: number, y: number, z: number, da: () => void): void {
    this.fliegend.push({ x, y, z, t: 0, da });
  }

  /** Um welches Lager geht es gerade? */
  private get jetzt(): Raum | undefined {
    const { n } = this.g.turm!;
    return this.list.find((l) => l.welle === n && l.karte !== 'auf');
  }

  update(dt: number): void {
    const { g } = this;
    for (const k of this.fliegend) {
      k.t += dt;
      if (Math.random() < dt * 60) g.parts.spawn(k.x, k.y, k.z, rand(-0.4, 0.4), rand(0, 0.8), rand(-0.4, 0.4), 0.4, 0.03, GELB, 1, 1);
      if (k.t < FLUG) continue;
      g.sfx.play(kartenton);
      k.da();
    }
    this.fliegend = this.fliegend.filter((k) => k.t < FLUG);
    const l = this.jetzt;
    if (!l || g.dead) return;
    const { phase, waveT } = g.director;
    if (l.karte === 'aus') {
      const bote = g.turm!.auftraege.bote;
      // (wem das Haus gehört, der braucht keine Karte)
      if (g.turm!.pulte.unser && phase === 'fight' && waveT > AB) {
        l.karte = 'hat';
        g.sfx.play(kartenton);
        g.notes.tick('OVERRIDE - THE STORAGE IS YOURS', GELB, 3);
      } else if (bote !== undefined && phase === 'fight') {
        // (der Kurier hat beide Karten)
        if (bote) this.gibt(l, bote, 'HE CARRIES THE STORAGE CARD TOO');
      } else if (phase === 'fight' && waveT > AB) this.vergibt(l);
      // (es kam keiner, der sie hätte tragen können)
      else if (phase === 'rest' && g.stations!.wave > 0) this.fort(l, g.altar.x, 1, g.altar.z);
    } else if (l.karte === 'traegt') {
      const e = this.traeger!;
      if (e.state === S_DYING || e.gone || !g.enemies.includes(e)) this.fort(l, e.x, e.y + 0.9, e.z);
      // (nach der Welle trägt sie niemand mehr)
      else if (phase === 'rest') this.fort(l, e.x, e.y + 0.9, e.z);
    } else if (l.karte === 'hat' && Math.hypot(g.x - l.gt.x, g.z - l.gt.z) < OEFFNET) this.auf(l);
  }

  private vergibt(l: Raum): void {
    const { g } = this;
    const e = g.enemies.find((o) => o.state === S_CHASE && !o.jagt && TRAEGT.has(o.type));
    if (e) this.gibt(l, e, 'ONE OF THEM HAS A KEYCARD');
  }
  private gibt(l: Raum, e: Enemy, sagt: string): void {
    const { g } = this;
    this.traeger = e;
    l.karte = 'traegt';
    g.notes.tick(sagt, GELB, 3);
    g.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 5, col: GELB, t: 0, life: 0.4, ball: 0.2 });
  }
  private fort(l: Raum, x: number, y: number, z: number): void {
    const { g } = this;
    this.traeger = null;
    l.karte = 'fliegt';
    this.fliegt(x, y, z, () => {
      l.karte = 'hat';
      g.notes.tick('KEYCARD - THE STORAGE IS YOURS', GELB, 3);
    });
  }

  private auf(l: Raum): void {
    const { g } = this;
    const { gt } = l;
    l.karte = 'auf';
    this.offen++;
    gt.next = false;
    gt.moving = 1;
    g.sfx.play(kartenton);
    g.sfx.gateRise(1);
    g.stations!.dazu(l.raum, gt);
    g.flashes.push({ x: gt.x, y: 1.2, z: gt.z, radius: 6, col: GELB, t: 0, life: 0.5, ball: 0 });
    const [x0, z0, x1, z1] = l.raum;
    const mx = (x0 + x1 + 1) / 2,
      mz = (z0 + z1 + 1) / 2;
    const leg = (was: Partial<Pickup> & Pick<Pickup, 'kind'>, dx: number, dz: number): void => {
      const p = g.arena.landNear(mx + dx, mz + dz);
      g.pickups.push({ ...p, y: g.arena.groundAt(p.x, p.z) + 0.3, t: 0, ttl: 1e9, orbit: false, homing: false, ...was });
    };
    const kern = l.kern ? seltener(g) : null;
    // (hat er schon alle, liegt dort ein Segen)
    if (kern) leg({ kind: 'core', core: kern }, 0, 0);
    else leg({ kind: 'boon' }, 0, 0);
    if (l.segen && kern) leg({ kind: 'boon' }, 0.9, 0);
    if (l.waffe) leg({ kind: 'waffe', waffe: l.waffe }, -0.9, 0.5);
    const cal = g.rules.arsenal?.kaliber ?? [];
    cal.slice(0, 3).forEach((k, i) => leg({ kind: 'mun', cal: k, zahl: KALIBER[k].box * (KALIBER[k].selten ? 1 : 2) }, (i - 1) * 0.8, -0.9));
    leg({ kind: 'heart' }, 0.9, 0.9);
  }

  /** Wohin es geht: zum Träger, oder mit der Karte zur Tür */
  get ziel(): { x: number; z: number; nah: number } | null {
    const l = this.jetzt;
    if (!l) return null;
    if (l.karte === 'traegt' && this.traeger) return { x: this.traeger.x, z: this.traeger.z, nah: 0 };
    if (l.karte === 'hat') return { x: l.gt.x, z: l.gt.z, nah: 1 };
    return null;
  }
  get zeile(): { text: string; col: RGB } | null {
    return this.jetzt?.karte === 'hat' ? { text: 'KEYCARD: OPEN THE STORAGE', col: GELB } : null;
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const { g } = this;
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    const karte = (x: number, y: number, z: number, w: number): void => {
      const rect = r.prop('tu_karte', Math.hypot(x - cam.x, z - cam.z), w);
      if (rect) r.world.billboard(rect, rx, rz, x, y, z, w * Math.max(0.25, Math.abs(Math.cos(time * 3))), (w * rect.h) / rect.w, tmpL, [1, 1, 1], 1, 0, 0.9);
      r.add.disc(rx, rz, x, y + 0.13, z, 0.46, GELB[0], GELB[1], GELB[2], 0.3);
      r.lights.add(x, y, z, 3.4, GELB[0] * 0.8, GELB[1] * 0.8, GELB[2] * 0.8);
    };
    const e = this.traeger;
    // (den Kurier zeichnet sein Auftrag)
    if (e && e.state !== S_DYING && !e.bote) {
      const y = e.y + e.def.fly + e.def.h + 0.16;
      karte(e.x, y + 0.05 * Math.sin(time * 4), e.z, 0.42);
      r.add.beam(e.x, y + 0.3, e.z, e.x, y + 2.6, e.z, cam.x, cam.y, cam.z, 0.09, GELB[0], GELB[1], GELB[2], 0.26 + 0.08 * Math.sin(time * 7));
    }
    for (const k of this.fliegend) {
      const u = (k.t / FLUG) ** 1.6;
      karte(k.x + (g.x - k.x) * u, k.y + (g.y + 0.55 - k.y) * u + 0.5 * Math.sin(u * Math.PI), k.z + (g.z - k.z) * u, 0.4);
    }
    for (const l of this.list) {
      if (l.karte !== 'hat') continue;
      // hier ist sie, die Tür
      const k = 0.7 + 0.3 * Math.sin(time * 5);
      r.add.floorDisc(l.gt.x, 0.03, l.gt.z, 1.7, GELB[0], GELB[1], GELB[2], 0.16 * k);
      r.lights.add(l.gt.x, 1.4, l.gt.z, 5, GELB[0] * 0.9 * k, GELB[1] * 0.9 * k, GELB[2] * 0.9 * k);
    }
  }
}

/** Ein Kern, den er noch nicht hat (null: er hat alle) */
export function seltener(g: Game): CoreKind | null {
  const { arsenal } = g.rules;
  if (!arsenal) return null;
  const liegt = new Set(g.pickups.filter((p) => p.kind === 'core').map((p) => p.core));
  const rest = CORE_KINDS.filter((k) => !arsenal.kerne.has(k) && !liegt.has(k));
  return rest.length ? rest[Math.floor(Math.random() * rest.length)] : null;
}
