// Sonderwaffen: welche als Nächstes bereitliegt, aufnehmen, wegstecken, abfeuern. Flinte und Kettensäge
// wirken hier; Granaten, Plasma und Raketen fliegen in missiles.ts weiter.
//
// Von außen: die Regie legt sie aus (spawn, none), Game nimmt sie auf (take) und ruft swap, update und settle.
// MG und Uzis (gun.ts), der geladene Kern, der Bot und das Fadenkreuz richten sich nach armed; das HUD zeichnet
// die Waffe nach up, kick, spin, t, sawRev und sawBite. Was welche kann, steht in data/arms.ts (WEAPONS).
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { angDiff, damp, rand } from '../../core/util';
import { EYE, INTRO_TIME, S_DYING, SPARK } from '../common';
import { WEAPON_KINDS, type WeaponKind, WEAPONS } from '../data/arms';
import { LORE } from '../data/lessons';
import { TANK_R } from '../mechanics/lab';
import { ARM_MUZZLE } from './gun';
import { M_NADE, M_PLASMA, M_ROCKET } from './missiles';

/** so lange liegt eine Sonderwaffe bereit (s) – wann die nächste kommt: ai/director.ts */
const ARM_TTL = 45;
/** so oft erklärt ein Hinweis eine neue Sonderwaffe */
const ARM_HINTS = 2;
/** auch die Sonderwaffen feuern im Rausch schneller – um so viel bei vollem Rausch */
const ARM_HEAT = 0.35;
// Flinte: ein Kegel aus Schroten, kurze Reichweite, jedes durchschlägt ein Monster und wirft zurück
const SG_PELLETS = 10,
  SG_SPREAD = 0.27,
  SG_RANGE = 11,
  SG_DMG = 1.8,
  SG_KICK = 1.7;
// Kettensäge: schneidet alles im Bogen vor dem Spieler, solange Sprit da ist
const CS_RANGE = 1.9,
  CS_ARC = 0.95,
  CS_TICK = 0.09,
  CS_DMG = 2,
  CS_FUEL = 5.5,
  CS_MAX = 4,
  CS_HEAL = 4,
  CS_DAZE = 0.3;

export class Arms {
  /** welche man hat, was noch in ihr steckt und ob sie gerade in der Hand liegt */
  kind: WeaponKind | null = null;
  ammo = 0;
  out = false;
  /** 0..1: wie weit sie gehoben ist (0 = MG bzw. Uzis sind dran) */
  up = 0;
  /** Sekunden seit dem letzten Schuss (Durchladen, Trommel, Nachladen) */
  t = 9;
  kick = 0;
  /** läuft mit dem, was sich an der Waffe dreht: Kette, Plasmaspulen */
  spin = 0;
  private cool = 0;
  private pumped = true;
  /** Kettensäge: Drehzahl 0..1 und wie frisch der letzte Schnitt ist */
  sawRev = 0;
  sawBite = 0;
  private sawTick = 0;
  /** was noch im Beutel ist, was zuletzt daraus kam und welche schon erklärt sind */
  private bag: WeaponKind[] = [];
  private last: WeaponKind | null = null;
  private told = new Set<WeaponKind>();
  /** Zum Testen: nur diese Sonderwaffe kommt vor – bzw. gar keine */
  only: WeaponKind | null = null;
  none = false;
  /** aufgesammelte Sonderwaffen je Art (für die Auswertung) */
  log: Partial<Record<WeaponKind, number>> = {};

  constructor(private readonly g: Game) {}

  /** Die Sonderwaffe, mit der gerade gefeuert wird – null, solange MG bzw. Uzis dran sind */
  get armed(): WeaponKind | null {
    return this.kind && this.out && this.ammo > 0 ? this.kind : null;
  }

  /** Schüsse je Sekunde der Sonderwaffe in der Hand: der Rausch treibt auch sie an */
  get rate(): number {
    const g = this.g;
    return this.kind ? WEAPONS[this.kind].rate * (1 + ARM_HEAT * g.heat) * (g.perks.heavy ? 0.8 : 1) : 1;
  }

  /** Schwere Kugeln wirken auch in den Sonderwaffen */
  get dmg(): number {
    const g = this.g;
    return 1 + 0.25 * g.perks.heavy;
  }

  /** Welche Sonderwaffe als Nächstes bereitliegt: reihum, nie zweimal dieselbe – die erste ist immer die Flinte. */
  private next(): WeaponKind {
    const g = this.g;
    if (this.only) return this.only;
    if (!this.last) return (this.last = 'shotgun');
    if (this.bag.length === 0) {
      const bag = WEAPON_KINDS.filter((k) => WEAPONS[k].from <= g.wave && k !== this.last);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      this.bag = bag;
    }
    this.last = this.bag.pop() ?? 'shotgun';
    return this.last;
  }

  /** Turmsturm: die Sonderwaffe fährt mit in die nächste Etage (Game.inherit). */
  inherit(prev: Arms): void {
    this.kind = prev.kind;
    this.ammo = prev.ammo;
    this.out = prev.out;
    this.up = prev.up;
    this.bag = [...prev.bag];
    this.last = prev.last;
    this.told = new Set(prev.told);
    this.log = { ...prev.log };
  }

  /**
   * Legt eine Sonderwaffe in die Arena: ein Stück weg vom Spieler, aber zu Fuß erreichbar (mit `spot` genau
   * dorthin – und dann für länger). Eine liegengebliebene verschwindet.
   */
  spawn(kind: WeaponKind = this.next(), spot?: { x: number; z: number }): void {
    const g = this.g;
    if (g.dead) return;
    const w = WEAPONS[kind];
    const at = spot ?? g.arena.randomOpen(g.x, g.z, 5, 13, 26);
    g.pickups = g.pickups.filter((p) => p.kind !== 'arm');
    const y = g.arena.groundAt(at.x, at.z);
    g.pickups.push({ x: at.x, y: y + 0.45, z: at.z, kind: 'arm', core: 'split', arm: kind, t: 0, ttl: spot ? 2 * ARM_TTL : ARM_TTL, orbit: false, homing: false });
    g.notes.tick(w.name + ' LIEGT BEREIT', w.col, 3.2);
    g.flashes.push({ x: at.x, y: y + 1, z: at.z, radius: 8, col: w.col, t: 0, life: 0.6, ball: 0.7 });
    g.parts.burst(at.x, y + 0.8, at.z, 22, w.col, 3.5, 0.8, 0.05, 2.5);
    g.sfx.armSpawn();
  }

  /** Nimmt eine Sonderwaffe auf: dieselbe füllt nur auf, eine andere ersetzt die alte. */
  take(kind: WeaponKind, x = this.g.x, z = this.g.z): void {
    const g = this.g;
    const w = WEAPONS[kind];
    if (this.kind === kind) this.ammo = Math.min(w.ammo * 1.5, this.ammo + w.ammo);
    else {
      this.kind = kind;
      this.ammo = w.ammo;
      this.up = 0;
    }
    this.out = true;
    this.t = 9;
    this.cool = 0.3;
    this.pumped = true;
    this.log[kind] = (this.log[kind] ?? 0) + 1;
    let told = false;
    if (!this.told.has(kind)) {
      // die ersten paar Male steht dabei, was diese Waffe kann
      this.told.add(kind);
      const bit = WEAPON_KINDS.indexOf(kind) * 2;
      if (((LORE.arms >> bit) & 3) < ARM_HINTS) {
        LORE.arms += 1 << bit;
        told = true;
        g.notes.hint({ title: w.name, tip: w.desc, col: w.col, time: INTRO_TIME });
      }
    }
    // (steht es schon auf der Karte, muss es nicht auch noch in den Ticker)
    if (!told) g.notes.tick(w.name, w.col);
    g.screenFlash = Math.max(g.screenFlash, 0.14);
    g.parts.burst(x, g.y + 0.5, z, 18, w.col, 3, 0.6, 0.05, 2);
    g.flashes.push({ x, y: g.y + 0.6, z, radius: 6, col: w.col, t: 0, life: 0.35, ball: 0 });
    g.sfx.armPickup();
  }

  /** Wechsel zwischen der Sonderwaffe und MG bzw. Uzis, solange noch etwas in ihr steckt. */
  swap(): void {
    const g = this.g;
    if (this.kind && this.ammo > 0) {
      this.out = !this.out;
      this.cool = Math.max(this.cool, 0.25);
      g.sfx.swap();
    }
  }

  /** Die Sonderwaffe in der Hand: Abzug, Munition und alles, was sich an ihr bewegt. */
  update(dt: number, fire: boolean): void {
    const g = this.g;
    this.t += dt;
    this.cool = Math.max(0, this.cool - dt);
    // leer und gesenkt: weg damit
    if (this.kind && this.ammo <= 0 && this.up < 0.05) {
      this.kind = null;
      this.out = false;
    }
    if (this.kind === 'shotgun' && !this.pumped && this.t > 0.24) {
      // durchladen: die leere Hülse fliegt nach rechts heraus
      this.pumped = true;
      g.sfx.pump();
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      g.parts.spawn(g.x + fx * 0.6 - fz * 0.22, g.eyeY + EYE - 0.16, g.z + fz * 0.6 + fx * 0.22, -fz * rand(1.5, 2.4) + g.pvx, rand(1.6, 2.6), fx * rand(1.5, 2.4) + g.pvz, 0.8, 0.045, [0.9, 0.2, 0.18], 11, 0.3);
    }
    const arm = this.armed;
    const ready = arm !== null && this.up > 0.8;
    if (arm !== 'chainsaw') this.sawRev = 0;
    else {
      const rev = ready && fire;
      this.sawRev = damp(this.sawRev, rev ? 1 : 0.3, rev ? 10 : 5, dt);
      this.spin += dt * (1.5 + this.sawRev * 20);
      if (rev) {
        this.ammo = Math.max(0, this.ammo - CS_FUEL * dt);
        this.t = 0;
        this.sawTick -= dt;
        if (this.sawTick <= 0) {
          this.sawTick = CS_TICK;
          this.sawCut();
        }
        g.shake = Math.max(g.shake, 0.1 + this.sawBite * 0.3);
        if (this.ammo <= 0) this.spent();
      }
      return;
    }
    if (arm === 'plasma') this.spin += dt * (fire && ready ? 14 : 2.5);
    if (!arm || !ready || !fire || this.cool > 0) return;
    this.cool = 1 / this.rate;
    this.ammo--;
    this.t = 0;
    this.kick = 1;
    if (arm === 'shotgun') this.shotgun();
    else if (arm === 'launcher') g.missiles.fire(M_NADE);
    else if (arm === 'plasma') g.missiles.fire(M_PLASMA);
    else g.missiles.fire(M_ROCKET);
    if (this.ammo <= 0) this.spent();
  }

  private spent(): void {
    const g = this.g;
    g.notes.tick(WEAPONS[this.kind!].name + ' LEER', [0.75, 0.75, 0.8]);
    g.sfx.armEmpty();
  }

  /** Flinte: zehn Schrote in einem Kegel, zur Mitte hin dichter. */
  private shotgun(): void {
    const g = this.g;
    const mz = ARM_MUZZLE.shotgun;
    const dmg = SG_DMG * this.dmg;
    for (let i = 0; i < SG_PELLETS; i++) {
      const a = g.yaw + (Math.random() + Math.random() - 1) * SG_SPREAD * 0.5;
      g.gun.ray(a, WEAPONS.shotgun.col, null, mz, true, dmg, SG_RANGE, SG_KICK);
    }
    this.pumped = false;
    g.gun.muzzle = 1;
    g.gun.muzzleLat = mz[0];
    g.gun.flashIdx = (g.gun.flashIdx + 1 + Math.floor(Math.random() * 2)) % 3;
    g.shake = Math.min(1.8, g.shake + 0.55);
    g.feel.fire(4.5);
    g.flare.fire('shotgun', mz[0]);
    g.sfx.shotgun();
  }

  /** Kettensäge: schneidet die nächsten Monster im Bogen vor dem Spieler. Was sie trifft, kommt nicht zum Zug. */
  private sawCut(): void {
    const g = this.g;
    const A = g.arena;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    const near: [number, Enemy][] = [];
    for (const e of g.enemies) {
      if (!g.solidFoe(e)) continue;
      const dx = e.x - g.x,
        dz = e.z - g.z;
      const d = Math.hypot(dx, dz);
      if (d > CS_RANGE + e.def.radius) continue;
      // was einem auf den Füßen steht, erwischt die Kette immer
      if (d > 0.7 && Math.abs(angDiff(Math.atan2(dz, dx), g.yaw)) > CS_ARC) continue;
      if (Math.abs(e.y + e.def.fly + e.def.h * 0.5 - (g.y + 0.5)) > 1.2 + e.def.h * 0.5) continue;
      if (!A.los(g.x, g.z, e.x, e.z, A.shot)) continue;
      near.push([d, e]);
    }
    const dmg = CS_DMG * this.dmg;
    // die Kette frisst sich auch ins Glas der Versuchstanks
    for (const t of g.lab.tanks) {
      if (t.down > 0) continue;
      const dx = t.x - g.x,
        dz = t.z - g.z;
      const d = Math.hypot(dx, dz);
      if (d > CS_RANGE + TANK_R || Math.abs(angDiff(Math.atan2(dz, dx), g.yaw)) > CS_ARC) continue;
      g.lab.hitTank(t, dmg);
      this.sawBite = 1;
    }
    if (near.length === 0) return;
    near.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < Math.min(CS_MAX, near.length); i++) {
      const [d, e] = near[i];
      const n = d || 1;
      const hx = e.x - ((e.x - g.x) / n) * e.def.hitR * 0.7,
        hz = e.z - ((e.z - g.z) / n) * e.def.hitR * 0.7;
      const hy = e.y + e.def.fly + e.def.h * (0.35 + Math.random() * 0.3);
      // (was die Säge fällt, steht nicht wieder auf)
      g.rend = true;
      g.damage(e, dmg, fx * 0.3, fz * 0.3, hx, hy, hz, true);
      g.rend = false;
      const red = g.gore.bits(e);
      g.parts.burst(hx, hy, hz, 3, red ?? e.def.gore, 4.5, 0.5, red ? 0.03 : 0.06, 2.2, red ? 0 : 1);
      g.gore.spray(e, hx, hy, hz);
      g.spurt(hx, hy, hz, 1, e.def.gore, false, true);
      if (Math.random() < 0.5) g.parts.burst(hx, hy, hz, 2, SPARK, 4, 0.2, 0.035, 1.5);
      if (e.state === S_DYING) {
        // was die Säge fällt, gibt ein wenig Leben zurück
        if (g.hp < g.maxHp) {
          g.hp = Math.min(g.maxHp, g.hp + CS_HEAL);
          g.healFlash = 1;
        }
      } else if (e.type !== 'lord') g.brood.stun(e, CS_DAZE);
    }
    this.sawBite = 1;
  }

  /** Was am Ende jedes Bildes abklingt: heben und senken, Rückstoß, der letzte Schnitt. */
  settle(dt: number): void {
    const g = this.g;
    // die leere Waffe bleibt noch einen Augenblick oben, damit man den letzten Schuss sieht
    this.up = damp(this.up, !g.dead && this.kind && this.out && (this.ammo > 0 || this.t < 0.45) ? 1 : 0, 11, dt);
    this.kick = damp(this.kick, 0, 13, dt);
    this.sawBite = Math.max(0, this.sawBite - dt * 6);
  }
}
