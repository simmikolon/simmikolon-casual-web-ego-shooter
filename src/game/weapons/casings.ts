// Leere Hülsen und Magazine: sie springen aus der Waffe, klimpern über den Boden und bleiben eine Weile liegen.
//
// Eine Hülse fliegt zuerst vor der Kamera (flight): so nah am Auge, dass man sie sich überschlagen sieht – gezeichnet von
// der Anzeige der Waffen (hud/hand.ts). Ist sie aus dem Bild gefallen, geht es in der Welt weiter (lying).
//
// Von außen: die Waffe ruft eject und drop, die Regeln update und draw. Alles hier ist nur Schau; gewürfelt wird aus
// einem eigenen Zähler, damit es am Zufall des Spiels nichts ändert.
import { hex, Pix } from '../../gfx/pix';
import type { Renderer } from '../../gfx/renderer';
import { HUELSE_BILDER } from '../../art/waffen/feuer';
import { hop } from '../../klang/flinte';
import { tink } from '../../klang/mp';
import { clink, mag } from '../../klang/pistole';
import { EYE, WHITE } from '../common';
import type { Game } from '../game';

/** So viele Zentimeter der Waffe sind eine Einheit der Welt */
export const CM = 160;
const MOST = 120;
/** So lange (s) bleibt eine liegen, so lange verblasst sie */
const LIE = 30,
  FADE = 2;
/** Schwere vor der Kamera (cm/s²): etwas sachter als in echt, damit man den Bogen sieht */
const FALL = 760;

/** Messing der Pistole, rote Pappe der Flinte, die kleinen der Maschinenpistole */
export type Case = 'case' | 'shell' | 'small';
/** Magazine: das kurze der Pistole, das lange der Maschinenpistole */
export type Mag = 'mag' | 'long';

interface Flying {
  kind: Case;
  /** Ort und Tempo im Raum der Kamera (cm), Phase des Überschlags */
  p: [number, number, number];
  v: [number, number, number];
  phase: number;
  spin: number;
  t: number;
  seed: number;
}
interface Lying {
  kind: Case | Mag;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  spin: number;
  hops: number;
  still: boolean;
  t: number;
  seed: number;
}

/** Messing am Boden: waagerecht, schräg, stehend, schräg andersherum */
const CASE_ART = ['.oooo.\n#hhhm-\n.mmmm.', '..oo.\n.ohm-\nohhm.\n#mm..\n.#...', '.o-.\nohm.\nohm.\nohm.\n#mm.', '.oo..\n-hho.\n.mhho\n..mm#\n...#.'];
const MAG_ART = ['.ddddddd.\ndeeeeeeed\ndffffffdd\n.ddddddd.', '..dd..\n.deed.\n.deed.\n.defd.\ndeefd.\ndefdd.\n.dddd.'];
const LONG_ART = ['..ddddddddd..\n.deeeeeeeeed.\ndeffffffffdd.\n.dddddddddddd\n..........dd.', '...dd..\n..deed.\n..deed.\n..deed.\n..defd.\n.deefd.\n.deefd.\n.defd..\ndeefd..\ndefdd..\n.dddd..'];
/** 9 mm */
const SMALL_ART = ['.ooo.\n#hhm-\n.mmm.', '..o.\n.oh-\nohm.\n#m..', '.o-\nohm\nohm\n#m.', '.o..\n-ho.\n.mho\n..m#'];
/** ... und die Schrothülse: rot, mit Messingboden */
const SHELL_ART = ['.rrrrrhh.\nsRRRRRmoo\n.sssss##.', '...rr.\n..rRRr\n.rRRs.\nhrRs..\nommr..\n.#m...', '.rr.\nrRRs\nrRRs\nrRRs\nhooo\nhmm#\n.##.', '.rr...\nrRRr..\n.sRRr.\n..sRrh\n..smmo\n...m#.'];
const INKS: Record<string, number> = { r: hex('#ff8a5c'), R: hex('#d8341f'), s: hex('#7c1512'), h: hex('#ffe487'), o: hex('#d69a2c'), m: hex('#9a5f16'), '#': hex('#5e360a'), '-': hex('#1a0c04'), d: hex('#10131c'), e: hex('#4a5670'), f: hex('#262e40') };

const ART: Record<Case | Mag, string[]> = { case: CASE_ART, shell: SHELL_ART, small: SMALL_ART, mag: MAG_ART, long: LONG_ART };
const isMag = (k: Case | Mag): k is Mag => k === 'mag' || k === 'long';
/** Wie es klingt, wenn eine aufschlägt; wie hoch sie springt, wie breit ein Punkt der Zeichnung ist und wie groß ihr Schatten (Einheiten der Welt) */
const FEEL: Record<Case, { hop: typeof clink; bounce: number; px: number; shade: number }> = {
  case: { hop: clink, bounce: 0.42, px: 1 / 80, shade: 0.045 },
  shell: { hop, bounce: 0.32, px: 1 / 70, shade: 0.06 },
  small: { hop: tink, bounce: 0.42, px: 1 / 86, shade: 0.034 },
};

function paint(art: string): Pix {
  const rows = art.split('\n');
  const p = new Pix(Math.max(...rows.map((r) => r.length)), rows.length);
  rows.forEach((r, y) => [...r].forEach((c, x) => c in INKS && p.set(x, y, INKS[c])));
  return p;
}

const tmpL: [number, number, number] = [1, 1, 1];

export class Casings {
  readonly flight: Flying[] = [];
  readonly lying: Lying[] = [];
  private n = 0;

  constructor(private readonly g: Game) {}

  private dice(k: number): number {
    const s = Math.sin(this.n * 12.9898 + k * 78.233) * 43758.5453;
    return s - Math.floor(s);
  }

  /** Eine Hülse springt aus dem Auswurf (Ort im Raum der Kamera, cm): nach oben rechts, sich überschlagend; `right`: so weit nach rechts */
  eject(from: readonly [number, number, number], kind: Case = 'case', right = 1): void {
    this.n++;
    this.flight.push({
      kind,
      p: [...from],
      v: [(34 + 34 * this.dice(1)) * right, 126 + 44 * this.dice(2), -14 + 26 * this.dice(3)],
      phase: this.dice(4) * 0.2,
      spin: 2.6 + 2.2 * this.dice(5),
      t: 0,
      seed: this.n,
    });
  }

  /** Aus der Hand in die Welt: ein Ort vor der Kamera (cm), das Tempo in Einheiten je Sekunde nach rechts, oben, vorn */
  drop(kind: Lying['kind'], p: readonly [number, number, number], right: number, up: number, ahead: number, phase = 0): void {
    const g = this.g;
    this.n++;
    const c = Math.cos(g.yaw),
      s = Math.sin(g.yaw);
    const r = p[0] / CM,
      f = p[2] / CM;
    let x = g.x + c * f - s * r,
      z = g.z + s * f + c * r;
    if (g.arena.isSolid(x, z)) {
      x = g.x;
      z = g.z;
    }
    this.lying.push({ kind, x, y: g.eyeY + EYE + p[1] / CM, z, vx: c * ahead - s * right + g.pvx * 0.5, vy: up, vz: s * ahead + c * right + g.pvz * 0.5, phase, spin: 3 + 3 * this.dice(6), hops: 0, still: false, t: 0, seed: this.n });
    if (this.lying.length > MOST) this.lying.shift();
  }

  update(dt: number): void {
    const g = this.g;
    for (let i = this.flight.length - 1; i >= 0; i--) {
      const c = this.flight[i];
      c.t += dt;
      c.v[1] -= FALL * dt;
      for (let k = 0; k < 3; k++) c.p[k] += c.v[k] * dt;
      c.phase += c.spin * dt;
      // (unter dem Bildrand: tiefer als das halbe Bild)
      if (c.p[1] / c.p[2] > -0.46) continue;
      this.flight.splice(i, 1);
      // (jede nimmt einen etwas anderen Weg, sonst lägen sie nach einer Garbe alle auf einem Haufen)
      this.n++;
      this.drop(c.kind, c.p, c.v[0] / CM + 0.1 + 1.1 * this.dice(7), c.v[1] / CM, 1.1 * this.dice(8) - 0.2, c.phase);
    }
    const A = g.arena;
    for (let i = this.lying.length - 1; i >= 0; i--) {
      const c = this.lying[i];
      c.t += dt;
      if (c.t > LIE + FADE) {
        this.lying.splice(i, 1);
        continue;
      }
      if (c.still) continue;
      c.vy -= 7.5 * dt;
      c.phase += c.spin * dt;
      const nx = c.x + c.vx * dt,
        nz = c.z + c.vz * dt;
      if (A.isSolid(nx, c.z)) c.vx *= -0.4;
      else c.x = nx;
      if (A.isSolid(c.x, nz)) c.vz *= -0.4;
      else c.z = nz;
      c.y += c.vy * dt;
      const floor = A.groundAt(c.x, c.z);
      if (c.y > floor || c.vy > 0) continue;
      c.y = floor;
      const hit = -c.vy;
      if (!isMag(c.kind)) {
        if (hit > 0.35) g.sfx.play(FEEL[c.kind].hop, g.volAt(c.x, c.z) * Math.min(1, hit / 2), 0.9 + (c.seed % 5) * 0.05 + c.hops * 0.09);
      } else if (c.hops === 0) g.sfx.play(mag, 3);
      c.hops++;
      c.vy = hit * (isMag(c.kind) ? 0.16 : FEEL[c.kind].bounce);
      c.vx *= 0.55;
      c.vz *= 0.55;
      c.spin *= 0.6;
      if (c.hops > 4 || c.vy < 0.3) c.still = true;
    }
  }

  draw(r: Renderer, rx: number, rz: number): void {
    for (const c of this.lying) {
      const mag = isMag(c.kind);
      const art = ART[c.kind];
      // liegen bleibt sie flach
      const n = c.still ? 0 : Math.floor(c.phase * (mag ? 2 : 4)) % art.length;
      const name = 'boden_' + c.kind + n;
      if (!r.rects[name] && !r.addSprite(name, paint(art[n]))) continue;
      const q = r.rects[name];
      r.lights.sample(c.x, c.y + 0.1, c.z, tmpL, 0.25);
      const { px, shade } = isMag(c.kind) ? { px: 1 / 58, shade: 0.09 } : FEEL[c.kind];
      const alpha = c.t < LIE ? 1 : 1 - (c.t - LIE) / FADE;
      if (c.still) r.shadows.floorDisc(c.x, c.y + 0.008, c.z, shade, 0, 0, 0, 0.45 * alpha);
      r.world.billboard(q, rx, rz, c.x, c.y + 0.004, c.z, q.w * px, q.h * px, tmpL, WHITE, alpha, 0, mag ? 0 : 0.12, (c.seed & 1) === 1);
    }
  }
}

/** Welches ihrer Bilder eine Hülse im Flug gerade zeigt */
export const casePhase = (phase: number): number => ((Math.floor(phase * HUELSE_BILDER) % HUELSE_BILDER) + HUELSE_BILDER) % HUELSE_BILDER;
