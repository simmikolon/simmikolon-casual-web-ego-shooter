// Nebel (Nebelklamm): er steht in den Senken, wo er zu Hause ist; die Nebelflut quillt in Abständen
// (und auf Geheiß des Nebelfürsten) aus seinen Quellen, kriecht durch die ganze Arena, steht eine
// Weile und zieht sich wieder zurück – nur an der Glut bleibt es klar.
//
// Das Nebelfeld je Zelle geht als Textur an den Renderer; dazu die Farbstimmung (Himmel und Ferne
// verschwimmen) und ein Hof um die Lichter. Von außen lesen das HUD (Warnung), app/ambience.ts (Ton) und
// dev/ (Test-Einstieg ?nebel, Auswertung).
import type { Game } from '../game';
import type { Camera, Renderer, RGB, Theme } from '../../gfx/renderer';
import { clamp, damp, rand } from '../../core/util';
import { BLOOD_VEIL, mix3 } from '../common';

/**
 * Nebelflut: die erste nach so vielen Sekunden, mit so viel Vorwarnung; so lange steht sie, so
 * schnell kriecht sie (Zellen je Sekunde), über so viele Zellen verdichtet sich ihr Saum – und so
 * dicht wird sie. Ruft sie der Nebelfürst, bleibt weniger Zeit.
 */
const MIST_FIRST = 40,
  MIST_WARN = 4,
  MIST_WARN_LORD = 2,
  MIST_TIME = 15,
  MIST_COOL = 12,
  MIST_SPEED = 12,
  MIST_BAND = 9,
  MIST_TIDE = 0.9;
export const MIST_COL: RGB = [0.62, 0.95, 0.86];

export class Mist {
  /** Nebel je Zelle, so wie er gerade steht (0..1) – und dasselbe als Textur für den Renderer */
  private now = new Float32Array(0);
  private data = new Uint8Array(0);
  /** der Stand der Flut, mit dem die Textur zuletzt gefüllt wurde (-1 = noch nie) */
  private drawn = -1;
  private sent = false;
  /** Nebelflut: 0 = Ruhe, 1 = sie kündigt sich an, 2 = sie steigt und steht, 3 = sie zieht sich zurück */
  phase = 0;
  private t = 0;
  private warnSecs = MIST_WARN;
  private holdSecs = MIST_TIME;
  /** so viele Schritte weit ist sie aus ihren Quellen gekrochen */
  private front = 0;
  private next = MIST_FIRST;
  cool = 0;
  /** 0..1: wie dicht der Nebel um den Spieler steht (weich nachgeführt) – und welche seiner beiden Farben er dort hat */
  fog = 0;
  private tint = 0;
  /** wie oft die Flut kam (für die Auswertung) */
  tides = 0;

  constructor(private readonly g: Game) {}

  /** Legt das Nebelfeld an: zu Beginn steht er nur dort, wo er zu Hause ist. */
  init(): void {
    const g = this.g;
    const A = g.arena;
    if (!A.hasMist) return;
    const n = A.w * A.h;
    this.now = new Float32Array(n);
    this.data = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      this.data[i * 4 + 1] = Math.round(clamp(A.mistTint[i], 0, 1) * 255);
      this.data[i * 4 + 2] = Math.round(clamp((A.mistTop[i] - 0.4) / 5, 0, 1) * 255);
      this.data[i * 4 + 3] = Math.round(clamp(A.mistLit[i], 0, 1) * 255);
    }
    this.fill();
    this.fog = A.blend(this.now, g.x, g.z);
    this.tint = A.blend(A.mistTint, g.x, g.z);
  }

  /** Schreibt den Nebel so ins Feld, wie er beim jetzigen Stand der Flut steht. */
  private fill(): void {
    const A = this.g.arena;
    const { mist, mistDist, mistDry } = A;
    const now = this.now,
      data = this.data;
    const front = this.front;
    for (let i = 0; i < now.length; i++) {
      let v = mist[i];
      if (front > 0 && mistDist[i] >= 0) {
        // die Flut: ihr Saum ist dünn, dahinter verdichtet sie sich – wo die Glut heizt, verfliegt sie
        const t = clamp((front - mistDist[i]) / MIST_BAND, 0, 1) * MIST_TIDE * (1 - mistDry[i]);
        if (t > v) v = t;
      }
      now[i] = v;
      data[i * 4] = Math.round(v * 255);
    }
    this.drawn = front;
    this.sent = false;
  }

  /** Kündigt sich die Nebelflut an? Dann die Sekunden bis dahin (sonst 0). */
  get dueIn(): number {
    return this.phase === 1 ? Math.max(0.01, this.warnSecs - this.t) : 0;
  }

  /** Steht die Flut (oder steigt sie noch)? */
  get up(): boolean {
    return this.phase === 2;
  }

  /** Die Nebelflut: nach `warn` Sekunden quillt er aus seinen Quellen und steht dann `secs` Sekunden in der ganzen Arena. */
  start(warn: number, secs: number): void {
    const g = this.g;
    if (this.phase !== 0 || !g.arena.hasMist) return;
    this.phase = 1;
    this.t = 0;
    this.warnSecs = warn;
    this.holdSecs = secs;
    this.tides++;
    g.sfx.mistHorn();
    if (!g.arena.def.flut) g.learn('nebel');
  }

  /** Der Nebelfürst ruft die Flut: weniger Vorwarnung, danach eine Pause. */
  lordCall(secs: number): void {
    this.start(MIST_WARN_LORD, secs);
    this.cool = this.g.arena.def.flut?.pause ?? MIST_COOL;
  }

  /** Die Flut zieht sich zurück (die Welle ist geschafft); hat sie sich erst angekündigt, bleibt sie aus. */
  end(): void {
    if (this.phase === 1) {
      this.phase = 0;
      this.next = MIST_FIRST;
    } else if (this.phase === 2) this.phase = 3;
  }

  update(dt: number): void {
    const g = this.g;
    const A = g.arena;
    this.cool = Math.max(0, this.cool - dt);
    const full = A.mistReach + MIST_BAND;
    if (this.phase === 0) {
      if (A.def.mistTide && !g.dead && g.wave >= 1 && !g.director.resting) {
        this.next -= dt;
        if (this.next <= 0) this.start(MIST_WARN, MIST_TIME);
      }
    } else if (this.phase === 1) {
      this.t += dt;
      if (this.t >= this.warnSecs) {
        this.phase = 2;
        this.t = 0;
        g.notes.stage(A.def.flut?.name ?? 'MIST TIDE!', 2, { look: 'glow', col: MIST_COL, slight: true });
        g.sfx.mistRise();
      }
    } else if (this.phase === 2) {
      this.front = Math.min(full, this.front + MIST_SPEED * dt);
      if (this.front >= full) {
        this.t += dt;
        if (this.t >= this.holdSecs) this.phase = 3;
      }
    } else {
      this.front = Math.max(0, this.front - MIST_SPEED * 0.7 * dt);
      if (this.front <= 0) {
        this.phase = 0;
        this.next = rand(44, 62);
      }
    }
    if (this.front !== this.drawn) this.fill();
    this.fog = damp(this.fog, A.blend(this.now, g.x, g.z), 2.6, dt);
    this.tint = damp(this.tint, A.blend(A.mistTint, g.x, g.z), 2, dt);
  }

  /** Nebel um den Betrachter: der Himmel verschwimmt, die Ferne rückt heran; unter dem Blutmond färbt er sich rot. */
  theme(t: Theme): Theme {
    const g = this.g;
    const m = t.mist;
    if (!m || !g.arena.hasMist) return t;
    const dk = g.dark,
      km = g.moon * 0.6;
    const tone = (c: RGB): RGB => {
      const v = km > 0.004 ? mix3(c, BLOOD_VEIL, km) : c;
      return dk > 0.004 ? [v[0] * (1 - 0.6 * dk), v[1] * (1 - 0.6 * dk), v[2] * (1 - 0.6 * dk)] : v;
    };
    const a = tone(m.a),
      b = tone(m.b);
    const f = this.fog;
    if (f < 0.004 && dk < 0.004 && km < 0.004) return t;
    const veil = mix3(a, b, this.tint);
    const s = t.sky;
    const dim = (c: RGB, by: number): RGB => [c[0] * (1 - by * f), c[1] * (1 - by * f), c[2] * (1 - by * f)];
    return {
      ...t,
      fog: mix3(t.fog, [veil[0] * 0.55, veil[1] * 0.55, veil[2] * 0.55], 0.6 * f),
      fogDensity: t.fogDensity * (1 + 0.6 * f),
      sky: {
        ...s,
        top: mix3(s.top, [veil[0] * 0.35, veil[1] * 0.35, veil[2] * 0.35], 0.7 * f),
        horizon: mix3(s.horizon, veil, 0.85 * f),
        auroraA: dim(s.auroraA, 0.85),
        auroraB: dim(s.auroraB, 0.85),
        moon: mix3(s.moon, veil, 0.55 * f),
        moonDark: mix3(s.moonDark, veil, 0.6 * f),
        halo: mix3(s.halo, veil, 0.4 * f),
        ridge: mix3(s.ridge, [veil[0] * 0.7, veil[1] * 0.7, veil[2] * 0.7], 0.8 * f),
      },
      mist: { a, b, k: m.k },
    };
  }

  /** Lichter im Nebel bekommen einen Hof – und die Nebelkarte geht an den Renderer, wenn sie sich geändert hat. */
  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const A = this.g.arena;
    if (!this.sent) {
      r.setMist(this.data, A.w, A.h);
      this.sent = true;
    }
    const dk = this.g.dark;
    for (const l of A.lights) {
      const d = Math.hypot(l.x - cam.x, l.z - cam.z);
      if (d > 26 || d < 0.6) continue;
      const m = A.blend(this.now, l.x, l.z);
      if (m < 0.12) continue;
      // je dichter der Nebel und je näher das Licht, desto größer sein Hof
      const k = Math.min(1, m * 1.4) * clamp(1.15 - d / 26, 0, 1) * (1 - 0.8 * dk) * (0.9 + 0.1 * Math.sin(time * 9 + l.phase));
      const c = l.col;
      r.add.disc(rx, rz, l.x, l.y, l.z, 0.7 + 0.9 * m, c[0], c[1], c[2], 0.085 * k);
    }
  }
}
