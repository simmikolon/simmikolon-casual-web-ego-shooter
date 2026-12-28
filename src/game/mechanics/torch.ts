// Taschenlampe: wo es finster ist (finstere Zellen, Vorzeichen Finsternis, Stromausfall im Turm), geht sie von selbst
// an – und brennt, solange es finster bleibt (sie wird nie leer). Zurück im Licht, glimmt sie einen Augenblick nach.
//
// Es sind drei Köpfe an einem Geschirr (HEADS): der Strahler auf der rechten Schulter wirft weit und schmal, mit
// gleißendem Kern in der Bildmitte (Tunnelblick); der Fluter auf der linken leuchtet breit und kühl, das Bodenlicht an
// der Brust warm vor die Füße. Sie gehen nacheinander an und aus.
// Jeder hängt an seiner eigenen Feder: Drehen, Anlaufen, Ausweichen, Schritte, Landungen und Erschütterungen stoßen
// ihn an, und weil jeder anders schwer ist, laufen die Lichtflecke auseinander und finden wieder zusammen.
//
// Alles nur fürs Auge: Es würfelt nicht, und wohin geschossen wird, bestimmt der Blick. Die Einstellung „Wackeln“
// (feel.amount) gilt auch hier. Von außen: Game ruft update und light; das HUD zeigt die Köpfe an (lamps, glow).
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { angDiff, clamp, damp } from '../../core/util';

/** So lange brennt sie nach, wenn man aus dem Finstern tritt */
const TORCH_HOLD = 1.2;
/** So weit müssen die Lichter erloschen sein, bis sie angeht: erst wird es finster, dann klickt es */
const TORCH_DUSK = 0.55;

interface Head {
  /** Platz am Geschirr: nach rechts und nach oben vom Auge aus (Schritt) */
  side: number;
  up: number;
  /** Ruhelage: so weit zeigt er zur Seite und nach oben (Bogenmaß) */
  yaw: number;
  pitch: number;
  /** Reichweite, halber Öffnungswinkel außen und innen, Farbe */
  range: number;
  outer: number;
  inner: number;
  col: RGB;
  /** Feder: Tempo (rad/s) – je kleiner, desto träger; give: so viel gibt er nach */
  spring: number;
  give: number;
  /** ... und in welchem Takt er im Gehen pendelt */
  phase: number;
  /** So viel später als der erste geht er an (s) */
  delay: number;
}
const HEADS: readonly Head[] = [
  { side: 0.2, up: -0.1, yaw: 0, pitch: -0.02, range: 28, outer: 0.33, inner: 0.1, col: [5.2, 4.75, 3.8], spring: 17, give: 0.6, phase: 0, delay: 0 },
  { side: -0.22, up: -0.08, yaw: -0.4, pitch: -0.02, range: 17, outer: 0.44, inner: 0.24, col: [0.7, 0.92, 1.25], spring: 12, give: 0.9, phase: 1.1, delay: 0.16 },
  { side: 0.05, up: -0.26, yaw: 0.36, pitch: -0.17, range: 13, outer: 0.44, inner: 0.22, col: [1.4, 0.94, 0.43], spring: 9, give: 1.15, phase: 2.3, delay: 0.34 },
];
/** Dämpfung der Federn: unter 1 schwingt ein Kopf nach, bevor er steht */
const RING = 0.4;
/** Weiter schlägt kein Kopf aus (Bogenmaß, zur Seite und in der Höhe): was man anvisiert, soll im Licht bleiben */
const YAW_MAX = 0.3,
  PITCH_MAX = 0.2;
/** Stöße (rad/s): je Tempo, das man zur Seite bzw. nach vorn gewinnt, je Schritt, je Fallgeschwindigkeit, je Erschütterung */
const PUSH_SIDE = 0.2,
  PUSH_AHEAD = 0.12,
  PUSH_STEP = 0.8,
  PUSH_LAND = 0.32,
  PUSH_JOLT = 1.6;
/** Gleichmäßiges Pendeln im Gehen, zur Seite und in der Höhe (Bogenmaß) */
const WALK_YAW = 0.045,
  WALK_PITCH = 0.022;
/** Ab so einer Erschütterung flackert einer der beiden schwächeren Köpfe: Wackelkontakt */
const LOOSE = 0.6;
const TAU = Math.PI * 2;

/** Ein Kopf im Betrieb */
export class Lamp {
  /** 0..1: so hell brennt er */
  glow = 0;
  on = false;
  /** > 0: er flackert noch (Einschalten, Wackelkontakt) */
  flick = 0;
  /** Ausschlag gegen die Ruhelage und sein Tempo */
  yaw = 0;
  pitch = 0;
  vYaw = 0;
  vPitch = 0;

  constructor(readonly head: Head) {}

  /** Die Feder zieht ihn zurück */
  settle(dt: number): void {
    const w = this.head.spring;
    for (let left = Math.min(dt, 0.1); left > 0; left -= 0.008) {
      const h = Math.min(left, 0.008);
      this.vYaw -= (w * w * this.yaw + 2 * RING * w * this.vYaw) * h;
      this.vPitch -= (w * w * this.pitch + 2 * RING * w * this.vPitch) * h;
      this.yaw = clamp(this.yaw + this.vYaw * h, -YAW_MAX, YAW_MAX);
      this.pitch = clamp(this.pitch + this.vPitch * h, -PITCH_MAX, PITCH_MAX);
    }
  }
}

export class Torch {
  /** brennt sie – und wie hell (0..1: der hellste Kopf) */
  on = false;
  glow = 0;
  readonly lamps: readonly Lamp[] = HEADS.map((h) => new Lamp(h));
  private hold = 0;
  /** Sekunden seit dem letzten Umschalten */
  private since = 9;
  /** wie oft sie angegangen ist (für die Auswertung) */
  uses = 0;
  /** Blick, Tempo, Schritt und Erschütterung beim letzten Mal: was sich daran ändert, stößt die Köpfe an */
  yaw = 0;
  private vx = 0;
  private vz = 0;
  private vy = 0;
  private foot = 0;
  private shake = 0;
  private jolts = 0;

  constructor(private readonly g: Game) {}

  update(dt: number): void {
    const g = this.g;
    const want = !g.dead && (g.arena.darkAt(g.x, g.z) || (g.rules.gloomy && g.dark > TORCH_DUSK));
    if (want) this.hold = TORCH_HOLD;
    else this.hold = Math.max(0, this.hold - dt);
    const on = !g.dead && this.hold > 0;
    this.since += dt;
    if (on !== this.on) {
      this.on = on;
      this.since = 0;
      if (on) {
        this.uses++;
        g.learn('lampe');
      }
    }
    this.glow = 0;
    this.lamps.forEach((l, i) => {
      if (l.on !== on && this.since >= l.head.delay) {
        l.on = on;
        if (on) l.flick = 0.22;
        g.sfx.torch(on, i);
      }
      l.flick = Math.max(0, l.flick - dt);
      l.glow = damp(l.glow, l.on ? 1 : 0, l.on ? 16 : 7, dt);
      this.glow = Math.max(this.glow, l.glow);
    });
    this.swing(dt);
  }

  /** Was der Körper tut, bekommen die Köpfe mit Verzug zu spüren. */
  private swing(dt: number): void {
    const g = this.g;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    const turn = clamp(angDiff(g.yaw, this.yaw), -0.6, 0.6);
    const dx = clamp(g.pvx - this.vx, -12, 12),
      dz = clamp(g.pvz - this.vz, -12, 12);
    // Anlaufen kippt sie nach oben, Bremsen nach unten, seitwärts bleiben sie zurück
    let yaw = -(dz * fx - dx * fz) * PUSH_SIDE,
      pitch = (dx * fx + dz * fz) * PUSH_AHEAD;
    // jeder Schritt staucht sie, abwechselnd links und rechts (am tiefsten Punkt des Ganges, siehe Game.camera)
    const foot = Math.floor((g.bobT - 1.5 * Math.PI) / TAU);
    if (foot !== this.foot && g.bobAmp > 0.3) {
      pitch -= PUSH_STEP * g.bobAmp;
      yaw += PUSH_STEP * 0.6 * g.bobAmp * (foot & 1 ? 1 : -1);
    }
    if (g.vy === 0 && this.vy < -2.5) pitch += this.vy * PUSH_LAND;
    const jolt = Math.min(1.5, g.shake - this.shake);
    if (jolt > 0.1) this.jolts++;
    if (jolt > LOOSE) {
      const l = this.lamps[1 + (this.jolts & 1)];
      if (l.on) l.flick = Math.max(l.flick, 0.3);
    }
    this.yaw = g.yaw;
    this.vx = g.pvx;
    this.vz = g.pvz;
    this.vy = g.vy;
    this.foot = foot;
    this.shake = g.shake;
    this.lamps.forEach((l, i) => {
      const k = l.head.give;
      l.yaw = clamp(l.yaw - turn * k, -YAW_MAX, YAW_MAX);
      l.vYaw += yaw * k;
      l.vPitch += pitch * k;
      if (jolt > 0.1) {
        // eine Erschütterung wirft jeden woandershin
        const a = this.jolts * 2.4 + i * 2.1;
        l.vYaw += Math.cos(a) * jolt * PUSH_JOLT * k;
        l.vPitch += Math.sin(a) * jolt * PUSH_JOLT * k;
      }
      l.settle(dt);
    });
  }

  /** Stellt die Köpfe in die Lichter dieses Frames (soweit sie brennen). */
  light(r: Renderer, cam: Camera, time: number): void {
    if (this.glow < 0.02) return;
    const g = this.g;
    const amt = g.feel.amount,
      walk = g.bobAmp * amt;
    const sx = -Math.sin(g.yaw),
      sz = Math.cos(g.yaw);
    for (const l of this.lamps) {
      const h = l.head;
      let k = l.glow;
      if (k < 0.02) continue;
      // beim Einschalten zuckt sie kurz, danach brennt sie fast ruhig
      if (l.flick > 0 && Math.sin(time * 95 + h.phase) > 0.2) k *= 0.35;
      k *= 0.97 + 0.03 * Math.sin(time * 13.7 + h.phase * 3);
      // im Gehen pendelt sie, im Stehen hebt sie der Atem
      const a = g.yaw + h.yaw + l.yaw * amt + Math.sin(g.bobT * 0.5 + h.phase) * WALK_YAW * h.give * walk;
      const p = h.pitch + l.pitch * amt + Math.cos(g.bobT + h.phase) * WALK_PITCH * h.give * walk + Math.sin(time * 1.7 + h.phase) * 0.005 * amt;
      const c = Math.cos(p);
      r.lights.spot(cam.x + sx * h.side, cam.y + h.up, cam.z + sz * h.side, Math.cos(a) * c, Math.sin(p), Math.sin(a) * c, h.range, h.outer, h.inner, h.col[0] * k, h.col[1] * k, h.col[2] * k);
    }
  }
}
