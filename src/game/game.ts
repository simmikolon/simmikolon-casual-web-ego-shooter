// Die Spielwelt: Spieler, MG, Monster, Geschosse, Pickups und der Spawn-Regisseur.
import { Arena, type ArenaDef } from './arena';
import { Particles } from './particles';
import type { Audio } from '../audio';
import type { Camera, Renderer, RGB } from '../gfx/renderer';
import { clamp, damp, lerp, rand } from '../core/util';

export const EYE = 0.6;
const PLAYER_R = 0.28;
const SPEED = 5.4;
const MAX_HP = 100;

// ---------------------------------------------------------------- Monster

export type EType = 'grunt' | 'skull' | 'spitter' | 'bloater' | 'brute';

interface EnemyDef {
  hp: number;
  speed: number;
  radius: number;
  /** Trefferradius für die MG (etwas großzügig, es gibt kein Hoch/Runter) */
  hitR: number;
  w: number;
  h: number;
  /** Höhe der Sprite-Unterkante über dem Boden */
  fly: number;
  frames: [string, string];
  attack: string;
  animRate: number;
  gore: RGB;
  score: number;
  heat: number;
  cost: number;
  knock: number;
  damage: number;
  reach: number;
  windup: number;
  recover: number;
}

export const ENEMIES: Record<EType, EnemyDef> = {
  grunt: {
    hp: 3,
    speed: 2.7,
    radius: 0.32,
    hitR: 0.4,
    w: 1,
    h: 1,
    fly: 0,
    frames: ['grunt0', 'grunt1'],
    attack: 'gruntA',
    animRate: 6,
    gore: [1.0, 0.22, 0.5],
    score: 10,
    heat: 0.05,
    cost: 1,
    knock: 3.2,
    damage: 10,
    reach: 0.95,
    windup: 0.24,
    recover: 0.4,
  },
  skull: {
    hp: 1,
    speed: 4.5,
    radius: 0.2,
    hitR: 0.3,
    w: 0.5,
    h: 0.5,
    fly: 0.42,
    frames: ['skull0', 'skull1'],
    attack: 'skull1',
    animRate: 10,
    gore: [0.3, 0.9, 1.0],
    score: 5,
    heat: 0.018,
    cost: 0.45,
    knock: 5,
    damage: 7,
    reach: 0.55,
    windup: 0,
    recover: 0,
  },
  spitter: {
    hp: 4,
    speed: 2.0,
    radius: 0.34,
    hitR: 0.42,
    w: 1,
    h: 1,
    fly: 0.22,
    frames: ['spitter0', 'spitter1'],
    attack: 'spitterA',
    animRate: 4,
    gore: [0.55, 1.0, 0.25],
    score: 25,
    heat: 0.07,
    cost: 2.2,
    knock: 2.6,
    damage: 12,
    reach: 12,
    windup: 0.5,
    recover: 0.3,
  },
  bloater: {
    hp: 5,
    speed: 1.75,
    radius: 0.42,
    hitR: 0.5,
    w: 1.15,
    h: 1.15,
    fly: 0,
    frames: ['bloater0', 'bloater1'],
    attack: 'bloaterA',
    animRate: 4,
    gore: [1.0, 0.85, 0.25],
    score: 20,
    heat: 0.07,
    cost: 2.2,
    knock: 1.6,
    damage: 30,
    reach: 1.6,
    windup: 0.7,
    recover: 0,
  },
  brute: {
    hp: 30,
    speed: 1.55,
    radius: 0.55,
    hitR: 0.62,
    w: 1.6,
    h: 1.6,
    fly: 0,
    frames: ['brute0', 'brute1'],
    attack: 'bruteA',
    animRate: 3.2,
    gore: [1.0, 0.5, 0.1],
    score: 100,
    heat: 0.25,
    cost: 7,
    knock: 0.5,
    damage: 28,
    reach: 1.5,
    windup: 0.5,
    recover: 0.65,
  },
};

const S_SPAWN = 0,
  S_CHASE = 1,
  S_WINDUP = 2,
  S_RECOVER = 3,
  S_DYING = 4;
const SPAWN_TIME = 0.55;
const DIE_TIME = 0.28;

export interface Enemy {
  type: EType;
  def: EnemyDef;
  x: number;
  z: number;
  vx: number;
  vz: number;
  kx: number;
  kz: number;
  hp: number;
  state: number;
  t: number;
  anim: number;
  flash: number;
  cool: number;
  seed: number;
  gone: boolean;
}

interface Shot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
}
interface Pickup {
  x: number;
  z: number;
  kind: 'heart' | 'bolt';
  t: number;
}
interface Decal {
  x: number;
  z: number;
  size: number;
  rot: number;
  spr: number;
  col: RGB;
  t: number;
}
interface Tracer {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  t: number;
  life: number;
  col: RGB;
}
interface Blast {
  x: number;
  z: number;
  delay: number;
  byPlayer: boolean;
}
interface FlashLight {
  x: number;
  y: number;
  z: number;
  radius: number;
  col: RGB;
  t: number;
  life: number;
  ball: number;
}

export interface Controls {
  /** -1..1 seitwärts (rechts positiv) */
  mx: number;
  /** -1..1 vorwärts */
  mz: number;
  /** Drehung in Radiant für diesen Frame */
  turn: number;
  fire: boolean;
}

const LEVEL_AT = [0, 0.12, 0.28, 0.46, 0.66, 0.86];
export const LEVEL_NAMES = ['', '', 'WARMGELAUFEN', 'HEISS!', 'RASEND!', 'INFERNO!', 'BLUTRAUSCH!!'];
/** Farbe von Mündungsfeuer und Leuchtspur je Rausch-Level */
export const LEVEL_COLORS: RGB[] = [
  [1, 0.85, 0.45],
  [1, 0.85, 0.45],
  [1, 0.72, 0.3],
  [1, 0.5, 0.22],
  [1, 0.35, 0.5],
  [1, 0.3, 0.9],
  [0.75, 0.5, 1],
];

const levelOf = (heat: number): number => {
  let l = 1;
  for (let i = 1; i < LEVEL_AT.length; i++) if (heat >= LEVEL_AT[i]) l = i + 1;
  return l;
};

const WHITE: RGB = [1, 1, 1];
const SPARK: RGB = [1, 0.85, 0.4];
const tmpDir = { x: 0, z: 0 };
const tmpL: [number, number, number] = [1, 1, 1];

export class Game {
  arena: Arena;
  parts = new Particles();

  // Spieler
  x = 0;
  z = 0;
  yaw = 0;
  pvx = 0;
  pvz = 0;
  hp = MAX_HP;
  dead = false;
  deadT = 0;
  iframes = 0;

  // Waffe / Rausch
  heat = 0;
  level = 1;
  sinceKill = 99;
  overdrive = 0;
  fireCool = 0;
  muzzle = 0;
  flashIdx = 0;
  kick = 0;
  gunFrame = 0;

  // Gefühl
  bobT = 0;
  bobAmp = 0;
  sway = 0;
  roll = 0;
  shake = 0;
  hurtFlash = 0;
  hitMarker = 0;
  killMarker = 0;
  screenFlash = 0;
  dmgDirs: { a: number; t: number }[] = [];

  // Stand
  time = 0;
  score = 0;
  kills = 0;
  wave = 0;
  bestLevel = 1;
  banner = '';
  bannerT = 0;
  popup = '';
  popupT = 0;
  popupCol: RGB = WHITE;

  enemies: Enemy[] = [];
  shots: Shot[] = [];
  pickups: Pickup[] = [];
  decals: Decal[] = [];
  tracers: Tracer[] = [];
  blasts: Blast[] = [];
  flashes: FlashLight[] = [];

  // Regisseur
  private budget = 0;
  private spawnT = 0.6;
  private nextWave = 0;
  private flowT = 0;
  private speedMul = 1;

  constructor(
    def: ArenaDef,
    private sfx: Audio,
  ) {
    this.arena = new Arena(def);
    this.x = def.start.x;
    this.z = def.start.z;
    this.yaw = def.start.yaw;
    this.arena.computeFlow(this.x, this.z);
  }

  get fireRate(): number {
    return 3.6 + 11.4 * this.heat;
  }

  get alive(): number {
    let n = 0;
    for (const e of this.enemies) if (e.state !== S_DYING) n++;
    return n;
  }

  // ================================================================ Update

  update(dt: number, c: Controls): void {
    const A = this.arena;

    if (!this.dead) {
      this.time += dt;
      this.updatePlayer(dt, c);
      this.updateWeapon(dt, c.fire);
      this.direct(dt);
    } else {
      this.deadT += dt;
      this.pvx = damp(this.pvx, 0, 6, dt);
      this.pvz = damp(this.pvz, 0, 6, dt);
      this.bobAmp = damp(this.bobAmp, 0, 6, dt);
    }

    this.flowT -= dt;
    if (this.flowT <= 0) {
      this.flowT = 0.15;
      A.computeFlow(this.x, this.z);
    }

    this.updateEnemies(dt);
    this.updateShots(dt);
    this.updatePickups(dt);
    this.updateBlasts(dt);
    this.parts.update(dt);

    for (const t of this.tracers) t.t += dt;
    this.tracers = this.tracers.filter((t) => t.t < t.life);
    for (const f of this.flashes) f.t += dt;
    this.flashes = this.flashes.filter((f) => f.t < f.life);
    for (const d of this.decals) d.t += dt;
    if (this.decals.length > 0 && this.decals[0].t > 30) this.decals.shift();
    for (const d of this.dmgDirs) d.t -= dt;
    this.dmgDirs = this.dmgDirs.filter((d) => d.t > 0);

    // Abklingende Effekte
    this.muzzle = Math.max(0, this.muzzle - dt * 16);
    this.kick = damp(this.kick, 0, 18, dt);
    this.shake = Math.max(0, this.shake - dt * 5 * (0.6 + this.shake));
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    this.hitMarker = Math.max(0, this.hitMarker - dt * 7);
    this.killMarker = Math.max(0, this.killMarker - dt * 4);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 5);
    this.bannerT = Math.max(0, this.bannerT - dt);
    this.popupT = Math.max(0, this.popupT - dt);
    this.iframes = Math.max(0, this.iframes - dt);
  }

  private updatePlayer(dt: number, c: Controls): void {
    this.yaw += c.turn;
    const fx = Math.cos(this.yaw),
      fz = Math.sin(this.yaw);
    let mx = c.mx,
      mz = c.mz;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) {
      mx /= ml;
      mz /= ml;
    }
    const wx = (fx * mz - fz * mx) * SPEED,
      wz = (fz * mz + fx * mx) * SPEED;
    // schnelles Ansprechen, minimales Nachgleiten
    this.pvx = damp(this.pvx, wx, ml > 0.01 ? 13 : 10, dt);
    this.pvz = damp(this.pvz, wz, ml > 0.01 ? 13 : 10, dt);
    this.arena.move(this, this.pvx * dt, this.pvz * dt, PLAYER_R);

    const sp = Math.hypot(this.pvx, this.pvz);
    this.bobT += dt * sp * 1.75;
    this.bobAmp = damp(this.bobAmp, Math.min(1, sp / SPEED), 8, dt);
    this.roll = damp(this.roll, -mx * 0.022, 8, dt);
    this.sway = damp(this.sway, clamp(c.turn / Math.max(dt, 0.001), -6, 6) * -1.6 - mx * 3, 9, dt);
  }

  private updateWeapon(dt: number, fire: boolean): void {
    // Der Rausch will gefüttert werden: er klingt ständig ab, ohne Kills schneller.
    this.sinceKill += dt;
    this.overdrive = Math.max(0, this.overdrive - dt);
    if (this.overdrive > 0) {
      this.heat = 1;
    } else {
      const floor = Math.min(0.3, Math.max(0, this.wave - 1) * 0.03);
      const rate = this.sinceKill < 0.9 ? 0.015 + 0.055 * this.heat : 0.035 + 0.12 * this.heat;
      this.heat = Math.max(floor, this.heat - dt * rate);
    }
    this.level = Math.min(this.level, levelOf(this.heat));

    this.fireCool -= dt;
    if (fire) {
      const interval = 1 / this.fireRate;
      if (this.fireCool < -interval) this.fireCool = 0;
      let n = 0;
      while (this.fireCool <= 0 && n++ < 3) {
        this.fireCool += interval;
        this.shoot();
      }
    } else if (this.fireCool < 0) this.fireCool = 0;
  }

  private shoot(): void {
    const A = this.arena;
    const a = this.yaw + (Math.random() - 0.5) * (0.018 + this.heat * 0.035);
    const dx = Math.cos(a),
      dz = Math.sin(a);
    let bestT = A.ray(this.x, this.z, dx, dz, 40, A.shot);
    let best: Enemy | null = null;
    for (const e of this.enemies) {
      if (e.state === S_DYING || (e.state === S_SPAWN && e.t < 0.2)) continue;
      const ex = e.x - this.x,
        ez = e.z - this.z;
      const t = ex * dx + ez * dz;
      if (t < 0.05 || t > bestT) continue;
      const hr = e.def.hitR;
      if (ex * ex + ez * ez - t * t < hr * hr) {
        best = e;
        bestT = t;
      }
    }
    const hx = this.x + dx * bestT,
      hz = this.z + dz * bestT;
    const hy = best ? best.def.fly + best.def.h * (0.4 + Math.random() * 0.25) : 0.42 + Math.random() * 0.3;
    const col = LEVEL_COLORS[this.level];
    const fx = Math.cos(this.yaw),
      fz = Math.sin(this.yaw);
    this.tracers.push({
      ax: this.x + fx * 0.45,
      ay: EYE - 0.19,
      az: this.z + fz * 0.45,
      bx: hx,
      by: hy,
      bz: hz,
      t: 0,
      life: clamp(bestT / 70, 0.05, 0.14),
      col,
    });

    if (best) {
      this.damage(best, 1, dx, dz, hx, hy, hz, true);
    } else {
      // Funken an der Wand
      for (let i = 0; i < 5; i++) {
        this.parts.spawn(
          hx - dx * 0.06,
          hy,
          hz - dz * 0.06,
          -dx * rand(0.5, 3) + rand(-1.5, 1.5),
          rand(0, 3),
          -dz * rand(0.5, 3) + rand(-1.5, 1.5),
          rand(0.15, 0.4),
          0.04,
          SPARK,
          9,
          1,
        );
      }
    }

    // Hülse fliegt nach rechts weg
    const rx = -fz,
      rz = fx;
    this.parts.spawn(
      this.x + fx * 0.75 + rx * 0.2,
      EYE - 0.2,
      this.z + fz * 0.75 + rz * 0.2,
      rx * rand(1.6, 2.8) + fx * 0.6 + this.pvx,
      rand(1.4, 2.4),
      rz * rand(1.6, 2.8) + fz * 0.6 + this.pvz,
      0.7,
      0.03,
      [1, 0.8, 0.3],
      11,
      0.35,
    );

    this.muzzle = 1;
    this.flashIdx = (this.flashIdx + 1 + Math.floor(Math.random() * 2)) % 3;
    this.gunFrame ^= 1;
    this.kick = 1;
    this.shake = Math.min(1.6, this.shake + 0.16 + this.heat * 0.14);
    this.sfx.shot(this.heat);
  }

  private damage(e: Enemy, dmg: number, dx: number, dz: number, hx: number, hy: number, hz: number, byPlayer: boolean): void {
    if (e.state === S_DYING) return;
    e.hp -= dmg;
    e.flash = 1;
    e.kx += dx * e.def.knock;
    e.kz += dz * e.def.knock;
    this.parts.burst(hx, hy, hz, 4, e.def.gore, 2.4, 0.5, 0.055, 1.2);
    if (byPlayer) {
      this.hitMarker = 1;
      this.sfx.hit();
    }
    if (e.hp <= 0) this.kill(e, byPlayer);
  }

  private kill(e: Enemy, byPlayer: boolean): void {
    if (e.state === S_DYING) return;
    const d = e.def;
    e.state = S_DYING;
    e.t = 0;
    e.flash = 1;
    const cy = d.fly + d.h * 0.5;
    const big = e.type === 'brute';
    this.parts.burst(e.x, cy, e.z, big ? 70 : e.type === 'skull' ? 10 : 22, d.gore, big ? 5.5 : 4, 0.9, big ? 0.09 : 0.065, 2.6);
    this.parts.burst(e.x, cy, e.z, big ? 14 : 5, WHITE, 3, 0.35, 0.05, 2);
    const splats = big ? 5 : e.type === 'skull' ? 1 : 2;
    for (let i = 0; i < splats; i++) {
      this.addDecal(e.x + rand(-0.5, 0.5) * d.w, e.z + rand(-0.5, 0.5) * d.w, rand(0.45, 0.95) * (big ? 1.5 : 1), d.gore);
    }
    this.flashes.push({ x: e.x, y: cy, z: e.z, radius: big ? 7 : 3.6, col: d.gore, t: 0, life: big ? 0.45 : 0.22, ball: 0 });
    this.sfx.kill(big);

    if (e.type === 'bloater') this.blasts.push({ x: e.x, z: e.z, delay: 0.1, byPlayer });

    if (byPlayer) {
      this.kills++;
      this.score += d.score * this.level;
      this.killMarker = 1;
      this.addHeat(d.heat);
      // Beute: Herzen häufiger, wenn es eng wird
      const need = this.hp < 40 ? 0.17 : this.hp < 70 ? 0.08 : 0.035;
      if (big) {
        this.pickups.push({ x: e.x, z: e.z, kind: 'bolt', t: 0 });
        this.pickups.push({ x: e.x + 0.5, z: e.z + 0.3, kind: 'heart', t: 0 });
      } else if (e.type !== 'skull' && Math.random() < need) {
        this.pickups.push({ x: e.x, z: e.z, kind: 'heart', t: 0 });
      } else if (e.type !== 'skull' && Math.random() < 0.012) {
        this.pickups.push({ x: e.x, z: e.z, kind: 'bolt', t: 0 });
      }
    }
  }

  private addHeat(v: number): void {
    this.heat = Math.min(1, this.heat + v);
    this.sinceKill = 0;
    const lv = levelOf(this.heat);
    if (lv > this.level) {
      this.level = lv;
      this.bestLevel = Math.max(this.bestLevel, lv);
      this.popup = LEVEL_NAMES[lv];
      this.popupCol = LEVEL_COLORS[lv];
      this.popupT = 1.5;
      this.screenFlash = Math.max(this.screenFlash, 0.1);
      this.sfx.levelUp(lv);
    }
  }

  private addDecal(x: number, z: number, size: number, col: RGB): void {
    if (this.arena.isSolid(x, z)) return;
    if (this.decals.length >= 150) this.decals.shift();
    this.decals.push({ x, z, size, rot: Math.random() * 6.283, spr: Math.floor(Math.random() * 3), col, t: 0 });
  }

  hurt(dmg: number, fromX: number, fromZ: number): void {
    if (this.dead || this.iframes > 0) return;
    this.hp -= dmg;
    this.iframes = 0.35;
    this.hurtFlash = Math.min(1, 0.55 + dmg / 40);
    this.shake = Math.min(2.5, this.shake + 0.8 + dmg / 20);
    this.dmgDirs.push({ a: Math.atan2(fromZ - this.z, fromX - this.x), t: 1 });
    this.sfx.hurt();
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.deadT = 0;
      this.sfx.death();
    }
  }

  // ---------------------------------------------------------------- Monster

  spawn(type: EType, x: number, z: number): void {
    const def = ENEMIES[type];
    this.enemies.push({
      type,
      def,
      x,
      z,
      vx: 0,
      vz: 0,
      kx: 0,
      kz: 0,
      hp: def.hp,
      state: S_SPAWN,
      t: 0,
      anim: Math.random() * 3,
      flash: 0,
      cool: type === 'spitter' ? rand(0.6, 1.6) : 0,
      seed: Math.random() * 6.283,
      gone: false,
    });
    this.parts.burst(x, def.fly + def.h * 0.5, z, 8, def.gore, 1.6, 0.5, 0.05, 2.2);
    this.sfx.spawn();
  }

  private updateEnemies(dt: number): void {
    const A = this.arena;
    const px = this.x,
      pz = this.z;
    const acc = 1 - Math.exp(-8 * dt);
    const kdec = Math.exp(-7 * dt);

    for (const e of this.enemies) {
      const d = e.def;
      e.flash = Math.max(0, e.flash - dt * 9);
      e.t += dt;
      if (e.state === S_SPAWN) {
        if (e.t >= SPAWN_TIME) {
          e.state = S_CHASE;
          e.t = 0;
        }
        continue;
      }
      if (e.state === S_DYING) {
        if (e.t >= DIE_TIME) e.gone = true;
        continue;
      }
      e.cool -= dt;

      const dx = px - e.x,
        dz = pz - e.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const ux = dx / dist,
        uz = dz / dist;
      const see = A.los(e.x, e.z, px, pz, A.solid);
      let nx = ux,
        nz = uz;
      if (!see) {
        A.flowDir(e.x, e.z, tmpDir);
        nx = tmpDir.x;
        nz = tmpDir.z;
      }
      const spd = d.speed * this.speedMul;
      let wx = 0,
        wz = 0;

      switch (e.type) {
        case 'grunt':
        case 'brute':
          if (e.state === S_CHASE) {
            wx = nx * spd;
            wz = nz * spd;
            if (dist < d.reach && e.cool <= 0 && !this.dead) {
              e.state = S_WINDUP;
              e.t = 0;
            }
          } else if (e.state === S_WINDUP) {
            wx = nx * spd * 0.3;
            wz = nz * spd * 0.3;
            if (e.t >= d.windup) {
              if (dist < d.reach + 0.4) this.hurt(d.damage, e.x, e.z);
              if (e.type === 'brute') {
                // Faustschlag in den Boden
                this.shake = Math.min(2.5, this.shake + 0.9 / (1 + dist * 0.3));
                this.parts.burst(e.x + ux * 0.8, 0.1, e.z + uz * 0.8, 14, [0.6, 0.55, 0.7], 3, 0.5, 0.06, 2.5, 0.2);
              }
              e.state = S_RECOVER;
              e.t = 0;
            }
          } else if (e.t >= d.recover) {
            e.state = S_CHASE;
            e.cool = 0.15;
          }
          break;

        case 'skull': {
          // Schlangenlinien, kurz vor dem Ziel dann geradeaus
          const weave = dist > 2 ? Math.sin(e.anim * 4 + e.seed) * 0.75 : 0;
          const cs = Math.cos(weave),
            sn = Math.sin(weave);
          wx = (nx * cs - nz * sn) * spd;
          wz = (nx * sn + nz * cs) * spd;
          if (dist < d.reach && !this.dead) {
            this.hurt(d.damage, e.x, e.z);
            this.kill(e, false);
          }
          break;
        }

        case 'spitter':
          if (e.state === S_CHASE) {
            const side = Math.sin(e.anim * 0.45 + e.seed) > 0 ? 1 : -1;
            if (!see || dist > 9) {
              wx = nx * spd;
              wz = nz * spd;
            } else if (dist < 4.5) {
              wx = (-ux * 0.8 - uz * side * 0.5) * spd;
              wz = (-uz * 0.8 + ux * side * 0.5) * spd;
            } else {
              wx = -uz * side * spd * 0.6;
              wz = ux * side * spd * 0.6;
            }
            if (see && dist < d.reach && e.cool <= 0 && !this.dead && A.los(e.x, e.z, px, pz, A.shot)) {
              e.state = S_WINDUP;
              e.t = 0;
            }
          } else if (e.state === S_WINDUP) {
            if (e.t >= d.windup) {
              // leicht vorhalten
              const lead = Math.min(0.35, dist / 7 / 3);
              const tx = px + this.pvx * lead - e.x,
                tz = pz + this.pvz * lead - e.z;
              const tl = Math.hypot(tx, tz) || 1;
              const sv = 6.2;
              this.shots.push({ x: e.x + (tx / tl) * 0.3, y: 0.62, z: e.z + (tz / tl) * 0.3, vx: (tx / tl) * sv, vz: (tz / tl) * sv, life: 4 });
              this.sfx.spit();
              e.state = S_RECOVER;
              e.t = 0;
              e.cool = Math.max(1.4, 2.6 - this.wave * 0.07) + rand(0, 0.6);
            }
          } else if (e.t >= d.recover) {
            e.state = S_CHASE;
          }
          break;

        case 'bloater':
          wx = nx * spd;
          wz = nz * spd;
          if (e.state === S_CHASE) {
            if (dist < d.reach && !this.dead) {
              e.state = S_WINDUP;
              e.t = 0;
            }
          } else if (e.state === S_WINDUP) {
            wx *= 0.5;
            wz *= 0.5;
            e.flash = 0.35 + 0.35 * Math.sin(e.t * 40);
            if (e.t >= d.windup) this.kill(e, false);
          }
          break;
      }

      e.anim += dt * (0.4 + (0.6 * Math.hypot(wx, wz)) / Math.max(spd, 0.01));
      e.vx += (wx - e.vx) * acc;
      e.vz += (wz - e.vz) * acc;
      e.kx *= kdec;
      e.kz *= kdec;
      A.move(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt, d.radius * 0.8);
    }

    // Gedränge auflösen
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.state === S_DYING) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.state === S_DYING) continue;
        const dx = b.x - a.x,
          dz = b.z - a.z;
        const min = (a.def.radius + b.def.radius) * 0.92;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2);
        let nx: number, nz: number;
        if (d < 1e-4) {
          const ang = Math.random() * 6.283;
          nx = Math.cos(ang);
          nz = Math.sin(ang);
        } else {
          nx = dx / d;
          nz = dz / d;
        }
        // schwere Monster weichen weniger
        const wa = b.def.radius / (a.def.radius + b.def.radius);
        const push = (min - d) * 0.6;
        A.move(a, -nx * push * wa, -nz * push * wa, a.def.radius * 0.8);
        A.move(b, nx * push * (1 - wa), nz * push * (1 - wa), b.def.radius * 0.8);
      }
      // nicht im Spieler stehen
      const dx = a.x - px,
        dz = a.z - pz;
      const min = a.def.radius + PLAYER_R;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-6 && a.state !== S_SPAWN) {
        const d = Math.sqrt(d2);
        A.move(a, (dx / d) * (min - d), (dz / d) * (min - d), a.def.radius * 0.8);
      }
    }

    if (list.some((e) => e.gone)) this.enemies = list.filter((e) => !e.gone);
  }

  private updateShots(dt: number): void {
    const A = this.arena;
    for (const s of this.shots) {
      s.life -= dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      const cx = Math.floor(s.x),
        cz = Math.floor(s.z);
      const wall = cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1;
      const dp = Math.hypot(s.x - this.x, s.z - this.z);
      if (!this.dead && dp < 0.42) {
        this.hurt(ENEMIES.spitter.damage, s.x - s.vx, s.z - s.vz);
        s.life = 0;
      }
      if (wall || s.life <= 0) {
        s.life = 0;
        this.parts.burst(s.x - s.vx * dt, s.y, s.z - s.vz * dt, 10, ENEMIES.spitter.gore, 2.5, 0.4, 0.05, 1);
        this.flashes.push({ x: s.x, y: s.y, z: s.z, radius: 2.5, col: ENEMIES.spitter.gore, t: 0, life: 0.15, ball: 0 });
      } else if (Math.random() < dt * 24) {
        this.parts.spawn(s.x, s.y, s.z, rand(-0.4, 0.4), rand(-0.2, 0.5), rand(-0.4, 0.4), 0.3, 0.04, ENEMIES.spitter.gore, 0, 1);
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  private updatePickups(dt: number): void {
    for (const p of this.pickups) {
      p.t += dt;
      if (this.dead) continue;
      const dx = this.x - p.x,
        dz = this.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.4 && d > 0.01) {
        // Magnet
        const pull = Math.min(d, (9 - d * 2) * dt);
        p.x += (dx / d) * pull;
        p.z += (dz / d) * pull;
      }
      if (d < 0.6) {
        p.t = 999;
        if (p.kind === 'heart') {
          this.hp = Math.min(MAX_HP, this.hp + 20);
          this.parts.burst(p.x, 0.5, p.z, 10, [1, 0.3, 0.45], 2, 0.5, 0.05, 2);
          this.sfx.pickup(false);
        } else {
          this.overdrive = 8;
          this.heat = 1;
          this.sinceKill = 0;
          if (this.level < 6) {
            this.level = 6;
            this.bestLevel = 6;
          }
          this.popup = 'OVERDRIVE!';
          this.popupCol = [1, 0.9, 0.3];
          this.popupT = 1.8;
          this.screenFlash = 0.25;
          this.parts.burst(p.x, 0.5, p.z, 16, [1, 0.9, 0.3], 3, 0.6, 0.05, 2);
          this.sfx.pickup(true);
        }
      }
    }
    this.pickups = this.pickups.filter((p) => p.t < 16);
  }

  private updateBlasts(dt: number): void {
    for (const b of this.blasts) {
      b.delay -= dt;
      if (b.delay > 0) continue;
      const R = 2.8;
      for (const e of this.enemies) {
        if (e.state === S_DYING) continue;
        const dx = e.x - b.x,
          dz = e.z - b.z;
        const d = Math.hypot(dx, dz);
        if (d > R + e.def.radius) continue;
        const n = d || 1;
        e.kx += (dx / n) * 5;
        e.kz += (dz / n) * 5;
        this.damage(e, d < R * 0.55 ? 8 : 4, 0, 0, e.x, e.def.fly + e.def.h * 0.5, e.z, b.byPlayer);
      }
      const dp = Math.hypot(this.x - b.x, this.z - b.z);
      if (dp < R) this.hurt(8 + 24 * (1 - dp / R), b.x, b.z);
      this.parts.burst(b.x, 0.6, b.z, 46, [1, 0.6, 0.15], 7, 0.8, 0.08, 3);
      this.parts.burst(b.x, 0.6, b.z, 20, [1, 0.95, 0.6], 4, 0.5, 0.06, 3);
      this.flashes.push({ x: b.x, y: 0.8, z: b.z, radius: 10, col: [1, 0.6, 0.2], t: 0, life: 0.4, ball: 1.7 });
      this.addDecal(b.x, b.z, 2.2, [0.25, 0.1, 0.05]);
      this.shake = Math.min(2.5, this.shake + 1.6 / (1 + dp * 0.25));
      this.screenFlash = Math.max(this.screenFlash, 0.18 / (1 + dp * 0.3));
      this.sfx.explode();
    }
    this.blasts = this.blasts.filter((b) => b.delay > 0);
  }

  // ---------------------------------------------------------------- Regisseur

  /** Füttert die Arena laufend mit Nachschub; der Druck wächst mit der Zeit. */
  private direct(dt: number): void {
    const t = this.time;
    if (t >= this.nextWave) {
      this.wave++;
      this.nextWave = t + 24;
      this.budget += 1 + this.wave * 1.2;
      this.speedMul = 1 + Math.min(0.3, (this.wave - 1) * 0.02);
      this.banner = 'WELLE ' + this.wave;
      this.bannerT = 2.6;
      if (this.wave > 1) this.sfx.wave();
      if (this.wave >= 6 && this.wave % 3 === 0) this.spawnPack('brute');
    }
    this.budget = Math.min(40, this.budget + (0.45 + 0.014 * t) * dt);
    this.spawnT -= dt;
    const alive = this.alive;
    const cap = Math.min(60, 7 + t * 0.22);
    if (alive === 0 && t > 0.5) this.spawnT = Math.min(this.spawnT, 0);
    if (this.spawnT > 0 || alive >= cap) return;

    const type = this.pickType();
    const cost = ENEMIES[type].cost * (type === 'skull' ? 4 : 1);
    if (this.budget >= cost || alive < 3) {
      this.spawnPack(type);
      this.budget = Math.max(-3, this.budget - cost);
      this.spawnT = rand(0.12, 0.65);
    } else {
      this.spawnT = 0.15;
    }
  }

  private pickType(): EType {
    const w = this.wave;
    let spitters = 0,
      brutes = 0;
    for (const e of this.enemies) {
      if (e.type === 'spitter') spitters++;
      else if (e.type === 'brute') brutes++;
    }
    const opts: [EType, number][] = [['grunt', 5]];
    if (w >= 2) opts.push(['skull', 2]);
    if (w >= 3 && spitters < 2 + w / 3) opts.push(['spitter', 1.5 + w * 0.1]);
    if (w >= 4) opts.push(['bloater', 1.4]);
    if (w >= 6 && brutes < 1 + w / 6) opts.push(['brute', 0.3 + w * 0.03]);
    let sum = 0;
    for (const o of opts) sum += o[1];
    let r = Math.random() * sum;
    for (const o of opts) {
      r -= o[1];
      if (r <= 0) return o[0];
    }
    return 'grunt';
  }

  private spawnPack(type: EType): void {
    // die ersten Sekunden nah genug, damit sofort etwas passiert
    const near = this.time < 6;
    const p = this.arena.randomOpen(this.x, this.z, near ? 6 : 7.5, near ? 10 : 1e9);
    const n = type === 'skull' ? 4 : 1;
    for (let i = 0; i < n; i++) {
      let x = p.x,
        z = p.z;
      if (i > 0) {
        x += rand(-0.3, 0.3);
        z += rand(-0.3, 0.3);
      }
      this.spawn(type, x, z);
    }
  }

  // ================================================================ Zeichnen

  camera(): Camera {
    const bob = Math.sin(this.bobT) * 0.024 * this.bobAmp;
    let y = EYE + bob,
      roll = this.roll;
    if (this.dead) {
      const k = Math.min(1, this.deadT * 1.6);
      const e = 1 - (1 - k) * (1 - k);
      y = lerp(y, 0.16, e);
      roll = lerp(roll, 0.42, e);
    }
    return { x: this.x, y, z: this.z, yaw: this.yaw, roll };
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const A = this.arena;
    const L = r.lights;
    const th = A.def.theme;
    L.ambient[0] = th.ambient[0] + th.moonCol[0] * 0.5;
    L.ambient[1] = th.ambient[1] + th.moonCol[1] * 0.5;
    L.ambient[2] = th.ambient[2] + th.moonCol[2] * 0.5;
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    const heat = this.heat;

    // ---- Lichter (wichtigste zuerst, falls das Limit greift)
    if (this.muzzle > 0) {
      const c = LEVEL_COLORS[this.level];
      const k = this.muzzle * 1.7;
      L.add(this.x + Math.cos(this.yaw) * 0.7, EYE, this.z + Math.sin(this.yaw) * 0.7, 7 + heat * 2.5, c[0] * k, c[1] * k, c[2] * k);
    }
    // schwache Laterne am Spieler, damit die Nähe lesbar bleibt
    L.add(cam.x, cam.y + 0.3, cam.z, 5, 0.22, 0.2, 0.3);
    for (const f of this.flashes) {
      const k = (1 - f.t / f.life) * 2.2;
      L.add(f.x, f.y, f.z, f.radius, f.col[0] * k, f.col[1] * k, f.col[2] * k);
    }
    for (const l of A.lights) {
      let k: number;
      let c = l.col;
      if (l.sprite === 'crystal') {
        // der Kristall pulsiert und glüht mit dem Rausch auf
        k = 1.15 + 0.2 * Math.sin(time * 1.7) + heat * 0.9;
        c = [lerp(l.col[0], 1.0, heat), lerp(l.col[1], 0.25, heat), lerp(l.col[2], 0.7, heat)];
      } else {
        k = 0.88 + 0.12 * Math.sin(time * 11 + l.phase) * Math.sin(time * 7.3 + l.phase * 2.1);
      }
      L.add(l.x, l.y, l.z, l.radius, c[0] * k, c[1] * k, c[2] * k);
    }
    for (const s of this.shots) L.add(s.x, s.y, s.z, 3.2, 0.5, 1.1, 0.2);
    for (const p of this.pickups) {
      if (p.kind === 'heart') L.add(p.x, 0.5, p.z, 2.2, 0.9, 0.15, 0.3);
      else L.add(p.x, 0.5, p.z, 3, 1.0, 0.8, 0.2);
    }

    // ---- Dekoration: Fackeln, Laternen, Kristall
    for (const l of A.lights) {
      if (l.sprite === 'crystal') {
        const rect = r.rects['crystal' + (Math.floor(time * 3) & 1)];
        r.world.billboard(rect, rx, rz, l.sx, l.sy + Math.sin(time * 1.4) * 0.07, l.sz, 0.5, 1.125, WHITE);
      } else if (l.sprite === 'lamp') {
        const rect = r.rects['lamp' + (Math.floor(time * 4 + l.phase) & 1)];
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 10 / 32, 14 / 32, WHITE);
      } else if (l.sprite) {
        const rect = r.rects[l.sprite + (Math.floor(time * 9 + l.phase) % 3)];
        L.sample(l.sx, l.sy, l.sz, tmpL, 0.3);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 12 / 32, 18 / 32, tmpL);
      }
    }

    // ---- Blutflecken
    for (const d of this.decals) {
      L.sample(d.x, 0.1, d.z, tmpL);
      const fade = d.t > 26 ? 1 - (d.t - 26) / 4 : Math.min(1, d.t * 8);
      r.decals.floorQuad(r.rects['splat' + d.spr], d.x, 0.012, d.z, d.size, d.rot, tmpL, d.col, fade, 0.3);
    }

    // ---- Monster
    for (const e of this.enemies) {
      const d = e.def;
      let name = e.state === S_WINDUP ? d.attack : d.frames[Math.floor(e.anim * d.animRate) & 1];
      if (e.type === 'spitter' && e.state === S_RECOVER) name = d.attack;
      let alpha = 1,
        glow = 0,
        flash = e.flash;
      if (e.state === S_SPAWN) {
        alpha = e.t / SPAWN_TIME;
        glow = 1 - alpha;
        // Lichtsäule beim Erscheinen
        r.add.disc(rx, rz, e.x, d.fly + d.h * 0.5, e.z, d.w * (1.1 - alpha * 0.6), d.gore[0], d.gore[1], d.gore[2], (1 - alpha) * 0.7);
      } else if (e.state === S_DYING) {
        // zerfällt in Pixel; nah an der Kamera gedämpft, sonst blendet es
        alpha = 1 - e.t / DIE_TIME;
        flash = 0.75 * alpha;
      }
      const camDist = Math.hypot(e.x - cam.x, e.z - cam.z);
      flash *= camDist < 2.5 ? 0.35 + 0.26 * camDist : 1;
      const y = d.fly + (d.fly > 0 ? Math.sin(e.anim * 3 + e.seed) * 0.06 : 0);
      L.sample(e.x, y + d.h * 0.5, e.z, tmpL, 0.2);
      r.world.billboard(r.rects[name], rx, rz, e.x, y, e.z, d.w, d.h, tmpL, WHITE, alpha, flash, glow);
      r.shadows.floorDisc(e.x, 0.01, e.z, d.radius * (d.fly > 0 ? 1.0 : 1.35), 0, 0, 0, (d.fly > 0 ? 0.4 : 0.6) * alpha);
    }

    // ---- Geschosse, Pickups
    for (const s of this.shots) {
      r.world.billboard(r.rects['spit' + (Math.floor(time * 14) & 1)], rx, rz, s.x, s.y - 0.19, s.z, 0.375, 0.375, WHITE);
    }
    for (const p of this.pickups) {
      if (p.t > 12.5 && Math.floor(p.t * 8) & 1) continue; // blinkt vor dem Verschwinden
      const spin = Math.max(0.2, Math.abs(Math.cos(p.t * 3.2)));
      const y = 0.28 + Math.sin(p.t * 4) * 0.07;
      if (p.kind === 'heart') r.world.billboard(r.rects.heart, rx, rz, p.x, y, p.z, (15 / 32) * spin, 13 / 32, WHITE);
      else r.world.billboard(r.rects.bolt, rx, rz, p.x, y, p.z, (13 / 32) * 1.2 * spin, (15 / 32) * 1.2, WHITE);
      r.shadows.floorDisc(p.x, 0.01, p.z, 0.2, 0, 0, 0, 0.4);
    }

    this.parts.draw(r.world, rx, rz, cam.x, cam.z);

    // ---- Leuchtspuren: ein kurzes Stück Licht, das den Strahl entlangrast
    for (const t of this.tracers) {
      const f = t.t / t.life;
      const h = Math.min(1, f * 1.5 + 0.25),
        tl = Math.max(0, h - 0.45);
      const ax = lerp(t.ax, t.bx, tl),
        ay = lerp(t.ay, t.by, tl),
        az = lerp(t.az, t.bz, tl);
      const bx = lerp(t.ax, t.bx, h),
        by = lerp(t.ay, t.by, h),
        bz = lerp(t.az, t.bz, h);
      const a = 1 - f * 0.6;
      r.add.beam(ax, ay, az, bx, by, bz, cam.x, cam.y, cam.z, 0.016, t.col[0], t.col[1], t.col[2], a);
    }
    // ---- Explosionen und Todesblitze als Feuerball
    for (const f of this.flashes) {
      const k = f.t / f.life;
      if (f.ball > 0) {
        r.add.disc(rx, rz, f.x, f.y, f.z, f.ball * (0.5 + k * 0.9), f.col[0], f.col[1], f.col[2], (1 - k) * 1.2);
        r.add.disc(rx, rz, f.x, f.y, f.z, f.ball * (0.25 + k * 0.5), 1, 0.95, 0.7, (1 - k) * 1.2);
      } else {
        r.add.disc(rx, rz, f.x, f.y, f.z, 0.3 + k * 0.5, f.col[0], f.col[1], f.col[2], (1 - k) * 0.8);
      }
    }
  }
}
