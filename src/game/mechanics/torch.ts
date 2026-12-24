// Taschenlampe (Nebelklamm, Mutator Finsternis): wo es finster ist, geht sie von selbst an – und
// brennt, solange man dort bleibt (sie wird nie leer). Zurück im Licht, glimmt sie einen
// Augenblick nach. Ihr Kegel ist ein Spotlicht an der Kamera. Das HUD zeigt sie an (glow).
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { angDiff, damp } from '../../core/util';

/** So lange brennt sie nach, wenn man aus dem Finstern tritt */
const TORCH_HOLD = 1.2;
/** ... so weit reicht ihr Kegel, und so weit öffnet er sich (halber Winkel außen und innen) */
const TORCH_RANGE = 16,
  TORCH_OUTER = 0.52,
  TORCH_INNER = 0.25;
const TORCH_COL: RGB = [1.24, 1.15, 0.94];

export class Torch {
  /** brennt sie – und wie hell (0..1, weich nachgeführt) */
  on = false;
  glow = 0;
  private hold = 0;
  /** ihr Kegel folgt dem Blick mit einem Hauch Verzug; > 0: sie flackert noch vom Einschalten */
  yaw = 0;
  private flick = 0;
  /** wie oft sie angegangen ist (für die Auswertung) */
  uses = 0;

  constructor(private readonly g: Game) {}

  update(dt: number): void {
    const g = this.g;
    const A = g.arena;
    // in der Finsternis (Mutator) und bei Stromausfall (Turm) brennt sie überall
    const want = !g.dead && (A.darkAt(g.x, g.z) || g.mutator === 'dark' || g.tower.dark);
    if (want) this.hold = TORCH_HOLD;
    else this.hold = Math.max(0, this.hold - dt);
    const on = !g.dead && this.hold > 0;
    if (on !== this.on) {
      this.on = on;
      g.sfx.torch(on);
      if (on) {
        this.flick = 0.22;
        this.uses++;
        g.learn('lampe');
      }
    }
    this.flick = Math.max(0, this.flick - dt);
    this.glow = damp(this.glow, on ? 1 : 0, on ? 16 : 7, dt);
    // der Kegel hängt dem Blick einen Hauch nach
    this.yaw += angDiff(g.yaw, this.yaw) * Math.min(1, dt * 22);
  }

  /** Stellt die Taschenlampe in die Lichter dieses Frames (wenn sie brennt). */
  light(r: Renderer, cam: Camera, time: number): void {
    const g = this.g;
    let k = this.glow;
    if (k < 0.02) return;
    // beim Einschalten zuckt sie kurz, danach brennt sie fast ruhig
    if (this.flick > 0 && Math.sin(time * 95) > 0.2) k *= 0.35;
    k *= 0.97 + 0.03 * Math.sin(time * 13.7);
    const a = this.yaw + Math.sin(g.bobT) * 0.012 * g.bobAmp;
    const fx = Math.cos(a),
      fz = Math.sin(a);
    // sie sitzt rechts unter dem Auge und zielt eine Spur nach unten
    const dy = -0.07 + Math.cos(g.bobT * 2) * 0.006 * g.bobAmp;
    const l = Math.hypot(1, dy);
    r.lights.spot(cam.x - fz * 0.14, cam.y - 0.1, cam.z + fx * 0.14, fx / l, dy / l, fz / l, TORCH_RANGE, TORCH_OUTER, TORCH_INNER, TORCH_COL[0] * k, TORCH_COL[1] * k, TORCH_COL[2] * k);
  }
}
