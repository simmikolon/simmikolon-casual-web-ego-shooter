// Die Geschosse der Brut: Speichel, die Flüche der Fürsten, der Klageschrei, der Feuerball, die Schlacke. Flug,
// Mauern und Gelände, was ihnen in die Bahn läuft, und wo sie den Spieler treffen. Abgefeuert werden
// sie dort, wo die Monster zu Hause sind (g.shots.list.push); Game.draw() ruft lights und draw an ihrer Stelle.
//
// (Die Galle der Unken fliegt eigene Bögen: ai/toad.ts. Dass der Klageschrei sich abschießen lässt,
// steht bei den Waffen: wailRay, popWail und quell in weapons/gun.ts.)
import type { Enemy, Shot } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { angDiff, clamp, rand } from '../../core/util';
import { FLAME, FROST_SLOW, RIME, S_DOWN, S_DYING, S_FADE, S_SPAWN, WHITE } from '../common';
import { ASH, BLAZE, CURSE, ENEMIES, INFERNO, KEEN, PLASM, SPIRIT, SULFUR } from '../data/enemies';
import { TANK_Y1 } from '../mechanics/lab';
import { slag } from '../../klang/rippenmaul';
import { VOLT } from '../mechanics/storm';
import { SHINE } from '../../art/fuerst';
import { drawBall, drawCurse, drawWail } from '../draw/bande';
import { gloat } from '../draw/marodeur';
import { PITCH_SEAR } from '../mechanics/hell';
import { WAIL, WAIL_TURN } from './banshee';
import { BULLET } from './gang';
import { FREIKUGEL } from './marauder';
import { SLAG } from './maw';
import { SALVO } from './rattler';
import { BALL_R, FIREBALL } from './pyro';

/** Leuchtspur der Kugeln (die Bande im Turm, das Gerippe) */
const TRACER: RGB = [1, 0.8, 0.38];
/** Farben der Geschosse je Art (Shot.kind) */
const SHOT_COLS: RGB[] = [ENEMIES.spitter.gore, CURSE, ASH, VOLT, RIME, INFERNO, PLASM, KEEN, BLAZE, TRACER, SULFUR, SPIRIT, TRACER];
const SHOT_SPRITES = ['spit', 'curse', 'glut', 'volt', 'rime', 'pech', 'techb', 'wail', 'fire', 'kugel', 'slag', 'freikugel', 'salve'];

export class Shots {
  /** was gerade fliegt */
  list: Shot[] = [];
  /** Auswertung: abgeschossene Klageschreie */
  wailsShot = 0;

  constructor(private readonly g: Game) {}

  /** Streift das Geschoss diesen hier gerade? */
  private inWay(o: Enemy, s: Shot): boolean {
    if (o.state === S_DYING || o.state === S_SPAWN || o.state === S_DOWN || o.state === S_FADE) return false;
    const oy = o.y + o.def.fly;
    if (s.y < oy - 0.1 || s.y > oy + o.def.h + 0.1) return false;
    const reach = o.def.radius + 0.2;
    const ex = o.x - s.x,
      ez = o.z - s.z;
    return ex * ex + ez * ez < reach * reach;
  }

  update(real: number): void {
    const g = this.g;
    const A = g.arena;
    // unter Raureif hängen auch Speichel und Flüche fast still in der Luft
    const dt = g.frost > 0 ? real * FROST_SLOW : real;
    for (const s of this.list) {
      s.life -= dt;
      if (s.kind === WAIL && !g.dead && s.life > 0) {
        // der Klageschrei folgt dem Spieler – aber er wendet träge: wer Haken schlägt, lässt ihn ins Leere laufen
        const sp = Math.hypot(s.vx, s.vz);
        const cur = Math.atan2(s.vz, s.vx);
        const a = cur + clamp(angDiff(Math.atan2(g.z - s.z, g.x - s.x), cur), -WAIL_TURN * dt, WAIL_TURN * dt);
        s.vx = Math.cos(a) * sp;
        s.vz = Math.sin(a) * sp;
        // (nie genau 0: sonst gälte er als ungezielt und folgte dem Gelände)
        s.vy = clamp((g.y + 0.7 - s.y) * 3, -2.5, 2.5) || 0.001;
      }
      if (s.kind === FREIKUGEL && !g.dead) g.marauder.bend(s, dt);
      if (s.side) s.side *= Math.exp(-dt * 13);
      if (s.rise) s.rise *= Math.exp(-dt * 9);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      const cx = Math.floor(s.x),
        cz = Math.floor(s.z);
      let wall = cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1;
      if (A.hasHeights && !wall) {
        const g = A.groundAt(s.x, s.z);
        // was nicht gezielt ist, folgt dem Gelände hinab – eine Kante hinauf hält es auf
        if (s.vy === 0 && s.y > g + 0.66) s.y = Math.max(g + 0.66, s.y - 2.6 * dt);
        if (s.y < g + 0.1) wall = true;
      }
      // ein heiler Versuchstank fängt Geschosse ab: Deckung, solange das Glas hält
      if (!wall && g.lab.tanks.length && s.y < TANK_Y1) {
        const tk = g.lab.tankAt(s.x, s.z, 0.08);
        if (tk) {
          wall = true;
          tk.flash = Math.max(tk.flash, 0.6);
        }
      }
      const ball = s.kind === FIREBALL;
      // der Feuerball ist geworfen, nicht geschossen: hinter seinem Ziel schlägt er auf dem Boden auf
      // (und die Schlacke klatscht hin, wo sie niemanden trifft)
      if ((ball || s.kind === SLAG || s.kind === FREIKUGEL) && !wall && s.y < A.groundAt(s.x, s.z) + 0.14) wall = true;
      const dp = Math.hypot(s.x - g.x, s.z - g.z);
      const col = s.face === undefined ? SHOT_COLS[s.kind] : SHINE[s.face];
      if (s.kind === FREIKUGEL && !wall && s.life > 0) {
        // die Freikugel trifft, wer ihr im Weg steht – nur nicht die eigenen Leute
        for (const o of g.enemies) {
          if (o === s.owner || o.type === 'marauder' || o.type === 'familiar' || o.type === 'lord' || !this.inWay(o, s)) continue;
          g.marauder.pierce(o, s);
          s.life = 0;
          break;
        }
      }
      if (ball && !wall && s.life > 0) {
        // ... und er verbrennt auch die Brut, die ihm in die Bahn läuft – nur über die Wichte fliegt
        // er hinweg, und die eigene Sippe wirft sich nichts an den Kopf
        for (const o of g.enemies) {
          if (o === s.owner || o.type === 'imp' || o.type === 'pyro' || o.type === 'lord') continue;
          if (!this.inWay(o, s)) continue;
          g.pyro.scorch(o, s);
          s.life = 0;
          break;
        }
      }
      if (!g.dead && dp < (ball ? BALL_R : 0.42) && s.life > 0 && s.y > g.y - 0.2 && s.y < g.y + 1.3) {
        const hp = g.hp;
        g.hurt(s.dmg, s.x - s.vx, s.z - s.vz, SHOT_SPRITES[s.kind]);
        // (und der Marodeur reckt die Muskete, wenn er trifft)
        if (s.kind === FREIKUGEL && g.hp < hp) gloat(s.owner!);
        // Reifkugeln des Frostfürsten: wen sie verwunden, dem werden die Beine taub
        if (s.kind === 4 && g.hp < hp && !g.dead) g.snow.frostbite();
        // Pechschädel des Höllenfürsten: wen sie verwunden, an dem bleibt die Glut kleben
        if (s.kind === 5 && g.hp < hp && !g.dead) g.hell.addSear(PITCH_SEAR);
        s.life = 0;
      }
      if (wall || s.life <= 0) {
        // (ein Klageschrei, der gegen eine Mauer läuft, verhallt hörbar: man soll wissen, dass er fort ist)
        if (wall && s.kind === WAIL && s.life > 0) g.sfx.wailPop(g.volAt(s.x, s.z) * 0.7);
        s.life = 0;
        if (ball) {
          // der Feuerball zerplatzt in einer Stichflamme
          for (let i = 0; i < 12; i++) {
            g.parts.spawn(s.x - s.vx * dt, s.y, s.z - s.vz * dt, rand(-1.6, 1.6), rand(0.2, 2.4), rand(-1.6, 1.6), rand(0.25, 0.5), 0.07, FLAME[i % 3], -1.5, 1);
          }
          g.flashes.push({ x: s.x, y: s.y, z: s.z, radius: 4, col, t: 0, life: 0.22, ball: 0.4 });
          g.sfx.fireHit(g.volAt(s.x, s.z));
          continue;
        }
        if (s.kind === SLAG) {
          // Schlacke zerspritzt: ein paar Batzen hüpfen noch, einer bleibt als Brandfleck
          // (trifft sie den Spieler, zerspritzt sie eine Armlänge vor ihm – sonst wäre er kurz blind)
          const back = wall || dp > 0.42 ? dt : 0.09;
          g.parts.burst(s.x - s.vx * back, s.y, s.z - s.vz * back, 9, col, 2.6, 0.5, 0.055, 1.8);
          g.flashes.push({ x: s.x - s.vx * back, y: s.y, z: s.z - s.vz * back, radius: 2.4, col, t: 0, life: 0.16, ball: 0 });
          if (Math.random() < 0.4) g.addDecal(s.x, s.z, 0.4, [0.16, 0.1, 0.03]);
          g.sfx.play(slag(g.volAt(s.x, s.z)));
          continue;
        }
        if (s.kind === FREIKUGEL) {
          // sie zerspringt in grünen Funken
          g.parts.burst(s.x - s.vx * dt, s.y, s.z - s.vz * dt, 9, col, 2.6, 0.4, 0.04, 2);
          if (wall && dp > 0.6) g.sfx.ricochet(g.volAt(s.x, s.z));
          continue;
        }
        if (s.kind === BULLET || s.kind === SALVO) {
          // Kugeln schlagen ein: ein paar Funken, mehr nicht
          g.parts.burst(s.x - s.vx * dt, s.y, s.z - s.vz * dt, 3, col, 2.2, 0.25, 0.035, 2);
          if (wall && Math.random() < 0.5) g.sfx.ricochet(g.volAt(s.x, s.z));
          continue;
        }
        g.parts.burst(s.x - s.vx * dt, s.y, s.z - s.vz * dt, s.kind ? 6 : 10, col, 2.5, 0.4, 0.05, 1);
        g.flashes.push({ x: s.x, y: s.y, z: s.z, radius: 2.5, col, t: 0, life: 0.15, ball: 0 });
      } else if (ball) {
        // er zieht eine Fahne aus Flammen hinter sich her
        if (Math.random() < dt * 34) g.parts.spawn(s.x + rand(-0.1, 0.1), s.y + rand(-0.1, 0.1), s.z + rand(-0.1, 0.1), rand(-0.3, 0.3), rand(0.3, 1.1), rand(-0.3, 0.3), rand(0.2, 0.4), 0.06, FLAME[Math.floor(Math.random() * 3)], -1.2, 1);
      } else if (s.kind !== BULLET && s.kind !== SALVO && Math.random() < dt * (s.kind ? 10 : 24)) {
        g.parts.spawn(s.x, s.y, s.z, rand(-0.4, 0.4), rand(-0.2, 0.5), rand(-0.4, 0.4), 0.3, 0.04, col, 0, 1);
      }
    }
    this.list = this.list.filter((s) => s.life > 0);
  }

  /** Viele Flüche auf einmal: nur jeder dritte wirft Licht, sonst sind die Lichter schnell aufgebraucht. */
  lights(L: LightSet): void {
    let curses = 0,
      bullets = 0,
      slags = 0;
    for (const s of this.list) {
      if (s.kind === BULLET || s.kind === SALVO) {
        // (Kugeln kommen im Dutzend: nur jede dritte wirft einen Schein)
        if (bullets++ % 3 === 0) L.add(s.x, s.y, s.z, 2.2, 0.7, 0.5, 0.18);
      } else if (s.kind === FREIKUGEL) L.add(s.x, s.y, s.z, 2.8, 0.5, 0.9, 0.2);
      else if (s.kind === SLAG) {
        // (fünf auf einmal: jeder zweite Brocken leuchtet)
        if (slags++ % 2 === 0) L.add(s.x, s.y, s.z, 3, 1, 0.68, 0.14);
      } else if (s.kind === 0) L.add(s.x, s.y, s.z, 3.2, 0.5, 1.1, 0.2);
      else if (s.kind === WAIL) L.add(s.x, s.y, s.z, 3.4, 0.4, 0.55, 1);
      else if (s.kind === FIREBALL) L.add(s.x, s.y, s.z, 3.8, 1.1, 0.5, 0.1);
      else if (curses++ % 3 === 0) {
        if (s.face !== undefined) {
          const c = SHINE[s.face];
          L.add(s.x, s.y, s.z, 3.2, c[0] * 0.9, c[1] * 0.9, c[2] * 0.9);
        } else if (s.kind === 2) L.add(s.x, s.y, s.z, 3.2, 0.9, 0.42, 0.1);
        else if (s.kind === 3) L.add(s.x, s.y, s.z, 3.2, 0.9, 0.78, 0.2);
        else if (s.kind === 4) L.add(s.x, s.y, s.z, 3.2, 0.3, 0.8, 0.95);
        else if (s.kind === 5) L.add(s.x, s.y, s.z, 3.2, 1.0, 0.36, 0.06);
        else if (s.kind === 6) L.add(s.x, s.y, s.z, 3.2, 0.3, 1.0, 0.5);
        else L.add(s.x, s.y, s.z, 3.2, 0.8, 0.22, 0.75);
      }
    }
  }

  /** Jedes nach seiner Art; Klageschrei und Feuerball mit einem Schein. */
  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    for (const s of this.list) {
      if (s.kind === BULLET || s.kind === SALVO) {
        // Kugeln: ein heller Kern mit kurzer Leuchtspur, die sich nach hinten verjüngt. Vor dem Gesicht wird der Kern
        // nicht mehr größer – sonst verdeckte er den, der schießt
        const v = Math.hypot(s.vx, s.vz) || 1,
          side = s.side ?? 0,
          y = s.y + (s.rise ?? 0);
        const x = s.x - (s.vz / v) * side,
          z = s.z + (s.vx / v) * side;
        const size = Math.min(0.15, 0.05 * Math.hypot(cam.x - x, cam.z - z));
        // (eben erst aus dem Lauf: die Spur ist noch kurz)
        const k = Math.max(0.06, 0.55 - 3.5 * side) / v;
        r.add.beam(x - s.vx * k, y - s.vy * k, z - s.vz * k, x, y, z, cam.x, cam.y, cam.z, 0.004, TRACER[0], TRACER[1], TRACER[2], 0.75, size * 0.22);
        r.world.billboard(r.rects['kugel' + (Math.floor(time * 20) & 1)], rx, rz, x, y - size / 2, z, size, size, WHITE);
        continue;
      }
      if (s.kind === FREIKUGEL) {
        // die Freikugel: ein glühendes Stück Blei mit einer langen grünen Fahne, die ein wenig schlingert
        const v = Math.hypot(s.vx, s.vz) || 1;
        const size = Math.min(0.17, 0.06 * Math.hypot(cam.x - s.x, cam.z - s.z));
        let px = s.x,
          py = s.y,
          pz = s.z;
        for (let i = 1; i <= 4; i++) {
          const k = (i * 0.26) / v,
            w = 0.03 * i * Math.sin(s.life * 60 - i * 1.7);
          const qx = s.x - s.vx * k - (s.vz / v) * w,
            qy = s.y - s.vy * k + 0.02 * i * Math.cos(s.life * 47 - i * 1.3),
            qz = s.z - s.vz * k + (s.vx / v) * w;
          r.add.beam(qx, qy, qz, px, py, pz, cam.x, cam.y, cam.z, size * (0.34 - 0.07 * i), SPIRIT[0], SPIRIT[1], SPIRIT[2], 0.75 - 0.15 * i);
          px = qx;
          py = qy;
          pz = qz;
        }
        r.world.billboard(r.rects['kugel' + (Math.floor(time * 20) & 1)], rx, rz, s.x, s.y - size / 2, s.z, size, size, WHITE, SPIRIT);
        r.add.disc(rx, rz, s.x, s.y, s.z, size * 1.6, SPIRIT[0], SPIRIT[1], SPIRIT[2], 0.34);
        continue;
      }
      if (s.kind === FIREBALL) {
        // der Feuerball ist gezeichnet wie der, der ihn wirft; er lodert, und sein Schein flackert
        drawBall(r, cam, s, time, rx, rz);
        r.add.disc(rx, rz, s.x, s.y, s.z, 0.5, BLAZE[0], BLAZE[1], BLAZE[2], 0.09 + 0.04 * Math.sin(time * 37 + s.life * 9));
        continue;
      }
      if (s.kind === WAIL) {
        // der Klageschrei hat das Gesicht der Frau, die ihn schrie, und zieht ihr Haar hinter sich her
        drawWail(r, cam, s, time, rx, rz);
        r.add.disc(rx, rz, s.x, s.y, s.z, 0.46, KEEN[0], KEEN[1], KEEN[2], 0.09 + 0.02 * Math.sin(time * 31 + s.life * 7));
        continue;
      }
      if (s.face !== undefined) {
        // was ein Fürst schreit, hat ein Gesicht, und die Glut weht ihm hinterher
        const c = SHINE[s.face];
        drawCurse(r, cam, s, time, rx, rz);
        r.add.disc(rx, rz, s.x, s.y + (s.rise ?? 0), s.z, 0.5, c[0], c[1], c[2], 0.07 + 0.02 * Math.sin(time * 33 + s.life * 9));
        continue;
      }
      // (Pechschädel und Plasmabolzen sind eine Spur größer)
      const sz = s.kind >= 5 ? 0.4375 : 0.375;
      r.world.billboard(r.rects[SHOT_SPRITES[s.kind] + (Math.floor(time * 14) & 1)], rx, rz, s.x, s.y - (s.kind >= 5 ? 0.22 : 0.19), s.z, sz, sz, WHITE);
    }
  }
}
