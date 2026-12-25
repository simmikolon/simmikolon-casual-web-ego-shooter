// Das Fußvolk: alles, was geradewegs kommt und zuschlägt (Ghul, Koloss, Wiedergänger, Gallerte, Wicht),
// dazu Irrlicht, Speier und Blähbauch. Zwei von ihnen geben nicht gleich auf: der Wiedergänger fällt
// zu Gebein zusammen und steht wieder auf (S_DOWN), der Gallert zerplatzt in kleinere.
//
// HOP_AIR, DOWN_TIME und DOWN_STIR liest draw/brood.ts, DOWN_GRACE rayHit(), IMP_PACK die Regie.
import type { Enemy, Hatch } from '../entities';
import type { Game } from '../game';
import { rand } from '../../core/util';
import { DUST, S_CHASE, S_DOWN, S_RECOVER, S_SPAWN, S_WINDUP } from '../common';
import { BILE, ENEMIES, type EType, GRAVE } from '../data/enemies';
import { rattle } from '../../klang/ghul';
import { tmpDir } from './common';
import { TOXIC_POOL } from './toad';

/** Gallerte: dieser Teil eines Hüpfers ist der Satz, der Rest das Zusammensacken */
export const HOP_AIR = 0.6;
/** Ein Gallert zerplatzt in zwei der nächstkleineren Art */
const SPLIT: Partial<Record<EType, EType>> = { slime: 'slimeM', slimeM: 'slimeS' };
/**
 * Wiedergänger: so lange liegt sein Gebein, bevor er wieder aufsteht (davon zuletzt so lange zuckend),
 * so viel hält der Haufen aus, im ersten Augenblick ist er nicht zu treffen – und so lange braucht
 * er zum Aufstehen.
 */
export const DOWN_TIME = 2.9,
  DOWN_STIR = 0.9,
  DOWN_GRACE = 0.3;
const DOWN_HP = 2,
  RISE_TIME = 0.55;
/** Wichte kommen im Rudel: so viele auf einmal – und so weit schlagen sie im Lauf Haken (rad) */
export const IMP_PACK = 5;
const IMP_WEAVE = 0.6;

export class Foot {
  /** was im nächsten Augenblick aus zerplatzten Gallerten schlüpft */
  private hatch: Hatch[] = [];
  /** So viel schlüpft gleich noch aus dem, was eben zerplatzt ist (je Eintrag zwei) */
  get hatching(): EType[] {
    return this.hatch.map((h) => h.type);
  }
  /** Auswertung: aufgestandene Wiedergänger */
  risen = 0;
  /** Wann zuletzt ein Ghul verröchelt ist: fallen viele auf einmal, hört man nur ein paar davon */
  private lastRattle = -1;

  constructor(private readonly g: Game) {}

  /**
   * Ghul, Koloss, Wiedergänger, Gallerte und Wicht: heran, ausholen, zuschlagen. Schreibt die
   * Wunschbewegung nach tmpDir (wie alle hier).
   */
  step(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, level: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    let wx = 0,
      wz = 0;
    if (e.state === S_CHASE) {
      // Gallerte schnellen vor und sacken zusammen
      const pace = d.hop ? ((e.anim * d.hop) % 1 < HOP_AIR ? 1.45 : 0.2) : 1;
      wx = nx * spd * pace;
      wz = nz * spd * pace;
      if (e.type === 'imp' && see && dist > 1.6) {
        // Wichte huschen im Zickzack heran, jeder in seinem Takt – erst kurz vor dem Ziel geradeaus
        const weave = Math.sin(e.anim * 2.6 + e.seed) * IMP_WEAVE;
        const cs = Math.cos(weave),
          sn = Math.sin(weave);
        wx = (nx * cs - nz * sn) * spd;
        wz = (nx * sn + nz * cs) * spd;
      }
      if (dist < d.reach && level && e.cool <= 0 && !g.dead) {
        e.state = S_WINDUP;
        e.t = 0;
      }
    } else if (e.state === S_WINDUP) {
      wx = nx * spd * 0.3;
      wz = nz * spd * 0.3;
      if (e.t >= d.windup * (fast ? 0.7 : 1)) {
        if (dist < d.reach + 0.4 && level) g.hurt(d.damage, e.x, e.z, e.type);
        if (e.type === 'brute') {
          // Faustschlag in den Boden
          g.shake = Math.min(2.5, g.shake + 0.9 / (1 + dist * 0.3));
          g.parts.burst(e.x + ux * 0.8, e.y + 0.1, e.z + uz * 0.8, 14, [0.6, 0.55, 0.7], 3, 0.5, 0.06, 2.5, 0.2);
        }
        e.state = S_RECOVER;
        e.t = 0;
      }
    } else if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.cool = 0.15;
    }
    tmpDir.x = wx;
    tmpDir.z = wz;
  }

  /** Irrlicht: schlängelt sich heran und zerplatzt am Spieler. */
  skull(e: Enemy, dist: number, nx: number, nz: number, spd: number, level: boolean): void {
    const g = this.g;
    const d = e.def;
    // Schlangenlinien, kurz vor dem Ziel dann geradeaus
    const weave = dist > 2 ? Math.sin(e.anim * 4 + e.seed) * 0.75 : 0;
    const cs = Math.cos(weave),
      sn = Math.sin(weave);
    const wx = (nx * cs - nz * sn) * spd,
      wz = (nx * sn + nz * cs) * spd;
    if (dist < d.reach && level && !g.dead) {
      g.hurt(d.damage, e.x, e.z, e.type);
      g.kill(e, false);
    }
    tmpDir.x = wx;
    tmpDir.z = wz;
  }

  /** Speier: hält Abstand und spuckt – mit etwas Vorhalt, auch hinauf und hinab. */
  spitter(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    let wx = 0,
      wz = 0;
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
      if (see && dist < d.reach && e.cool <= 0 && !g.dead && g.arena.sight(e.x, e.y + 0.62, e.z, g.x, g.y + 0.5, g.z)) {
        e.state = S_WINDUP;
        e.t = 0;
      }
    } else if (e.state === S_WINDUP) {
      if (e.t >= d.windup) {
        // leicht vorhalten
        const lead = Math.min(0.35, dist / 7 / 3);
        const tx = g.x + g.pvx * lead - e.x,
          tz = g.z + g.pvz * lead - e.z;
        const tl = Math.hypot(tx, tz) || 1;
        const sv = 6.2 * g.diff.speed;
        // zielt auch in der Höhe: hinauf auf die Terrasse, hinab auf den Markt
        const vy = ((g.y + 0.5 - (e.y + 0.62)) * sv) / Math.max(tl, 1);
        g.shots.list.push({ x: e.x + (tx / tl) * 0.3, y: e.y + 0.62, z: e.z + (tz / tl) * 0.3, vx: (tx / tl) * sv, vy, vz: (tz / tl) * sv, life: 4, kind: 0, dmg: d.damage });
        g.sfx.spit();
        e.state = S_RECOVER;
        e.t = 0;
        e.cool = (Math.max(1.4, 2.6 - g.wave * 0.07) + rand(0, 0.6)) * (fast ? 0.6 : 1);
      }
    } else if (e.t >= d.recover) {
      e.state = S_CHASE;
    }
    tmpDir.x = wx;
    tmpDir.z = wz;
  }

  /** Blähbauch: watschelt heran, bläht sich auf und platzt. */
  bloater(e: Enemy, dist: number, nx: number, nz: number, spd: number, level: boolean): void {
    const g = this.g;
    const d = e.def;
    let wx = nx * spd,
      wz = nz * spd;
    if (e.state === S_CHASE) {
      if (dist < d.reach && level && !g.dead) {
        e.state = S_WINDUP;
        e.t = 0;
      }
    } else if (e.state === S_WINDUP) {
      wx *= 0.5;
      wz *= 0.5;
      e.flash = 0.35 + 0.35 * Math.sin(e.t * 40);
      if (e.t >= d.windup) g.kill(e, false);
    }
    tmpDir.x = wx;
    tmpDir.z = wz;
  }

  /**
   * Der Wiedergänger fällt unter Kugeln: er sackt zu einem Haufen Gebein zusammen. Wer den nicht
   * zerschlägt, hat ihn gleich wieder vor sich. Noch kein Kill – nur der Rausch bekommt seinen
   * Teil, damit die Kette nicht reißt.
   */
  collapse(e: Enemy, byPlayer: boolean): void {
    const g = this.g;
    const d = e.def;
    e.lives--;
    e.state = S_DOWN;
    e.t = 0;
    // (unter Morsch genügt auch beim Gebein ein Treffer)
    e.hp = g.mutator === 'brittle' ? 1 : DOWN_HP;
    e.flash = 1;
    e.vx = e.vz = 0;
    e.kx *= 0.3;
    e.kz *= 0.3;
    e.ward = 0;
    e.daze = 0;
    e.frenzy = 0;
    g.parts.burst(e.x, e.y + d.h * 0.45, e.z, 14, d.gore, 3.2, 0.7, 0.06, 2.6, 0.3);
    g.parts.burst(e.x, e.y + 0.1, e.z, 6, DUST, 2, 0.5, 0.05, 2, 0.2);
    g.sfx.bones(g.volAt(e.x, e.z));
    if (byPlayer) g.addHeat(d.heat * 0.5);
  }

  /** Das Gebein des Wiedergängers: liegt still, beginnt zu zucken – und fügt sich wieder zusammen. */
  lie(e: Enemy, dt: number): void {
    const g = this.g;
    if (e.t > DOWN_TIME - DOWN_STIR && Math.random() < dt * 16) {
      g.parts.spawn(e.x + rand(-0.3, 0.3), e.y + rand(0.05, 0.35), e.z + rand(-0.3, 0.3), 0, rand(0.6, 1.7), 0, rand(0.3, 0.6), 0.045, GRAVE, -0.4, 1);
    }
    if (e.t >= DOWN_TIME) this.arise(e);
  }

  /** Das Gebein fügt sich wieder zusammen: der Wiedergänger steht auf – ein Mal. */
  private arise(e: Enemy): void {
    const g = this.g;
    e.state = S_SPAWN;
    e.t = 0;
    e.spawnT = RISE_TIME;
    e.hp = g.mutator === 'brittle' ? 1 : e.def.hp;
    e.cool = 0.4;
    e.track = Math.min(e.track, 0);
    this.risen++;
    g.parts.burst(e.x, e.y + 0.3, e.z, 12, GRAVE, 2.4, 0.6, 0.05, 2.5);
    g.flashes.push({ x: e.x, y: e.y + 0.5, z: e.z, radius: 3.5, col: GRAVE, t: 0, life: 0.3, ball: 0 });
    g.sfx.arise(g.volAt(e.x, e.z));
  }

  /** Beim Tod (kill): ein Ghul röchelt; ein Gallert zerplatzt in zwei kleinere, ein giftiger hinterlässt seine Pfütze. */
  falls(e: Enemy): void {
    const g = this.g;
    if (e.type === 'grunt' && Math.abs(g.time - this.lastRattle) > 0.07) {
      this.lastRattle = g.time;
      g.sfx.play(rattle(g.volAt(e.x, e.z)));
    }
    // Gallerte zerplatzen in kleinere – die schlüpfen erst im nächsten Augenblick, damit dieselbe
    // Explosion oder Druckwelle sie nicht gleich mit erwischt
    const child = SPLIT[e.type];
    if (child) {
      this.hatch.push({ type: child, x: e.x, z: e.z, burn: e.burn, chill: e.chill, frenzy: e.frenzy, toxic: e.toxic, seed: Math.random() * 6.283 });
      g.sfx.squelch(child === 'slimeS');
    }
    // ein giftiger Gallert hinterlässt, was er aufgesogen hat
    const pool = e.toxic ? TOXIC_POOL[e.type] : undefined;
    if (pool && g.toad.pool(e.x, e.z, e.y, pool[0], pool[1])) g.parts.burst(e.x, e.y + 0.15, e.z, 14, BILE, 3, 0.5, 0.05, 3, 0.4);
  }

  /** Gallerte zerfallen: wo eben eines zerplatzt ist, schlüpfen zwei der nächstkleineren Art. */
  hatchOut(): void {
    if (!this.hatch.length) return;
    const g = this.g;
    const A = g.arena;
    for (const h of this.hatch) {
      const r = ENEMIES[h.type].radius * 0.8;
      for (let i = 0; i < 2; i++) {
        const a = h.seed + i * Math.PI;
        let x = h.x + Math.cos(a) * 0.3,
          z = h.z + Math.sin(a) * 0.3;
        // nicht in die Mauer und nicht vom festen Boden in die Glut
        if (A.collides(x, z, r) || (A.inLava(x, z) && !A.inLava(h.x, h.z))) {
          x = h.x;
          z = h.z;
        }
        const e = g.brood.spawn(h.type, x, z);
        e.spawnT = 0.22;
        e.kx = Math.cos(a) * 4.2;
        e.kz = Math.sin(a) * 4.2;
        // was die Mutter plagte, plagt auch die Kinder
        e.burn = h.burn;
        e.chill = h.chill;
        e.frenzy = h.frenzy;
        e.toxic = h.toxic;
      }
    }
    this.hatch.length = 0;
  }
}
