// Dum-Dum-Geschosse der Pistole: Blei mit eingesägter Spitze. Es pilzt im Fleisch auf, statt durchzugehen – darum bleibt, wen es trifft, wie
// angewurzelt stehen, und die Wunde schließt sich nicht mehr: Er blutet weiter, bis so viel Leben ausgelaufen ist, wie sie tief war. Mehrere Treffer
// reißen sie tiefer, bis MOST. Schwere hält es nicht auf, und ein Fürst blutet nicht.
//
// Von außen: das Arsenal schießt (schuss) und rückt die Zeit weiter (update). Wie viel noch ausläuft, steht am Gegner selbst (Enemy.wunde).
import { rand } from '../../core/util';
import type { RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { S_DOWN, S_DYING, S_SPAWN } from '../common';
import type { V3 } from '../entities';
import type { Game } from '../game';
import { POWDER } from './lead';

/** So tief wird eine Wunde höchstens; je Sekunde läuft so viel aus, und so viel mehr, je tiefer sie ist */
const MOST = 6,
  FLUSS = 1,
  TIEFER = 0.55;
/** Wer leichter ist als das, bleibt so lange (s) stehen; und so viel weiter wirft es ihn als eine gewöhnliche Kugel */
const SCHWER = 12,
  STEHT = 0.24,
  WUCHT = 0.9;
/** Alle paar Augenblicke (s) spritzt es */
const TAKT = 0.17;

export class Wunden {
  /** So viele sind schon verblutet (für die Auswertung) */
  verblutet = 0;
  private takt = 0;

  constructor(private readonly g: Game) {}

  /** Ein Schuss in Richtung a. `mehr` = so tief ist die Wunde, die er reißt, `kick` = so hart trifft er (Gun.ray) */
  schuss(a: number, mz: V3, dmg: number, mehr: number, col: RGB, kick = 1): void {
    const { g } = this;
    const e = g.gun.ray(a, POWDER, null, mz, false, dmg, 40, kick);
    if (!e) return;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const { bx, by, bz } = g.tracers[g.tracers.length - 1];
    // (es zerlegt sich in ihm: Kupfer spritzt)
    g.parts.burst(bx, by, bz, 6, col, 3, 0.25, 0.02, 1.5, 1, true);
    g.sfx.play(klang.klatscht, g.volAt(e.x, e.z));
    // (was ein Schild auffängt, reißt keine Wunde – auch der Schuss nicht, der ihn bricht)
    if (e.type === 'lord' || e.state === S_DYING || e.state === S_DOWN || e.proof > 0 || e.wardFlash === 1) return;
    e.wunde = Math.min(MOST, (e.wunde ?? 0) + mehr);
    e.kx += dx * WUCHT * e.def.knock;
    e.kz += dz * WUCHT * e.def.knock;
    if (e.def.hp < SCHWER && !e.reel && e.state !== S_SPAWN) g.brood.stun(e, STEHT);
  }

  /** Einmal je Bild */
  update(dt: number): void {
    const { g } = this;
    this.takt -= dt;
    const spritzt = this.takt <= 0;
    if (spritzt) this.takt = TAKT;
    for (const e of [...g.enemies]) {
      if (!e.wunde) continue;
      if (e.state === S_DYING || e.sog) {
        e.wunde = 0;
        continue;
      }
      // (wer taumelt, gehört dem Schub: So lange hält es inne)
      if (e.reel || e.proof > 0 || e.posed) continue;
      const v = Math.min(e.wunde, (FLUSS + TIEFER * e.wunde) * dt);
      e.wunde = e.wunde - v < 0.01 ? 0 : e.wunde - v;
      e.hp -= v;
      if (spritzt) {
        const w = rand(0, 6.283),
          y = e.y + e.def.fly + e.def.h * rand(0.4, 0.62);
        g.gore.hit(e, 0.1, Math.cos(w), Math.sin(w), e.x, y, e.z);
        g.parts.spawn(e.x + rand(-0.12, 0.12), y, e.z + rand(-0.12, 0.12), rand(-0.6, 0.6), rand(0, 1.2), rand(-0.6, 0.6), rand(0.4, 0.7), 0.03, g.gore.bits(e) ?? e.def.gore, 8, 0);
      }
      if (e.hp > 0) continue;
      e.wunde = 0;
      this.verblutet++;
      // (der Wiedergänger steht auch davon wieder auf)
      if (e.lives > 0 && g.brood.slowOf(e) >= 1) g.foot.collapse(e, true);
      else g.kill(e, true);
    }
  }
}
