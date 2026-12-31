// Leere Hülsen: sie springen aus der Waffe, klimpern über den Boden und bleiben eine Weile liegen.
//
// Eine Hülse fliegt zuerst vor der Kamera (flight): so nah am Auge, dass man sie sich überschlagen sieht – gezeichnet von
// der Anzeige der Waffe (hud/hand.ts). Ist sie aus dem Bild gefallen, geht es in der Welt weiter (lying).
//
// Von außen: der Kern Blei (lead.ts) und das Arsenal (arsenal.ts) rufen eject und update, die Regeln draw. Alles hier ist nur Schau; gewürfelt wird aus
// einem eigenen Zähler, damit es am Zufall des Spiels nichts ändert.
import { hex, Pix } from '../../gfx/pix';
import type { Renderer } from '../../gfx/renderer';
import { HUELSE_BILDER } from '../../art/waffen/feuer';
import { tink } from '../../klang/relikt';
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

/** Messing, eine Schrotpatrone (gewöhnlich, mit Sprengsatz, Super Schrot), die leere Hülse einer Granate, ein leeres Magazin, eine erloschene Plasmazelle, die leere Kiste eines Gurts oder ein ausgebrannter Kristall */
export type Huelse = 'messing' | 'schrot' | 'spreng' | 'super' | 'magazin' | 'zelle' | 'kiste' | 'kristall' | 'granate';

interface Flying {
  /** Ort und Tempo im Raum der Kamera (cm), Phase des Überschlags */
  p: [number, number, number];
  v: [number, number, number];
  phase: number;
  spin: number;
  t: number;
  seed: number;
  art: Huelse;
}
interface Lying {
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
  art: Huelse;
}

/** Messing am Boden: waagerecht, schräg, stehend, schräg andersherum */
const ART = ['.ooo.\n#hhm-\n.mmm.', '..o.\n.oh-\nohm.\n#m..', '.o-\nohm\nohm\n#m.', '.o..\n-ho.\n.mho\n..m#'];
/** ... und was größer ist: eine Schrotpatrone (grün, der Fuß aus Messing), ein Magazin */
const SCHROT = ['.ogggG.\nohhggG-\nommGGG-', '..gG.\n.ggG-\nohgG.\nomG..', 'gGG\nggG\nggG\nhoo\nmmm', '.gG..\n-ggG.\n.ggho\n..Gom'];
const GRANATE = ['-bbbbbomo\nTbbbbbomh\nTBBBBBmoo\n-BBBBBm#m\n.KKKKKK#.', '..-T...\n.-TTbb.\nTTTbbbb.\n.TbbbbBom\n..bbbBom#\n...BBom#.\n....om#..', '.TTTT.\nbTTTTB\nbbbbBB\nbbbbBB\nbbbbBB\nooommm\nhooom#', '....T-..\n..bbTT-.\n.bbbbTTT\nmobbbbT.\n#mobbB..\n.#moB...\n..#m....'];
const MAGAZIN = ['.sssssssss.\nskkkkkkkkks\nskkkkkkkkkK\n.KKKKKKKKK.', '......ss.\n....sskK.\n..sskkK..\nsskkKK...\nskKK.....', '.ssk.\n.skK.\n.skK.\n.skK.\n.skK.\n.skK.\nsskKK', '.ss......\n.Kkss....\n..Kkkss..\n...KKkkss\n.....KKks'];
const ZELLE = ['.ssttttttss.\nsskTttttTkss\nskkTTTTTTkkK\n.KKkkkkkkKK.', '......sss.\n....ttsskK\n..tttTTkK.\nsstTTkKK..\nskkkKK....\n.KKK......', '.ssss.\nsskkkK\n.tttT.\n.ttTT.\n.ttTT.\n.ttTT.\nsskkkK\n.KKKK.', '.sss......\nsskktt....\n.KkTttttt.\n..KKkTTtss\n....KKkkkK\n......KKK.'];
const KISTE = ['..sssssss..\n.ssSSSSSss.\nbbbbbbbbbbK\nbBBBBBBBBBK\nbBwwBBBBBBK\nbBBBBBBBBBK\nBBBBBBBBBKK\n.KKKKKKKKK.', '......bbb...\n...bbbbBBK..\nsbbbBBBBBK..\nsbBBwBBBBBK.\nsSBBBwBBBBK.\n.sBBBBBBBBBK\n.SBBBBBBKKKK\n..BKKKKK....', '.bbbbbbbs.\nbBBBBBBBSs\nbBBwBBBBSs\nbBBwBBBBSs\nbBBBBBBBSs\nbBBBBBBBSs\nBBBBBBBKSs\n.KKKKKKKK.', '...bbb......\n..KBBbbbb...\n..KBBBBBbbbs\n.KBBBBBwBBbs\n.KBBBBwBBBSs\nKBBBBBBBBBs.\nKKKKBBBBBBS.\n....KKKKKB..'];
const KRISTALL = ['.sggggggg..\nssgggggGGGg\nskGGGGGGGG.\n.KGGGGGGK..', '.......gg\n.....gggG\n...ggggG.\n..sggGGG.\nsssgGGK..\nskksK....\n.KK......', '..g..\n.ggG.\ngggGG\ngggGG\ngggGG\ngggGG\nsssss\nskkkK\n.KKK.', 'gg.......\nGggg.....\n.Ggggg...\n.GGGggs..\n..KGGgsss\n....Kskks\n......KK.'];
const INKS: Record<string, number> = {
  h: hex('#ffe487'), o: hex('#d69a2c'), m: hex('#9a5f16'), '#': hex('#5e360a'), '-': hex('#1a0c04'),
  g: hex('#3f8a5c'), G: hex('#1c4a31'), s: hex('#6d768a'), t: hex('#2f5664'), T: hex('#15262f'), k: hex('#2b303e'), K: hex('#12141c'),
  p: hex('#a63ba6'), P: hex('#5a1a5c'),
  b: hex('#7d8254'), B: hex('#4a4e30'), S: hex('#3b404c'), w: hex('#cfc6a4'),
};
const BODEN: Record<Huelse, string[]> = { messing: ART, schrot: SCHROT, spreng: SCHROT.map((a) => a.replace(/g/g, 'k').replace(/G/g, 'K')), super: SCHROT.map((a) => a.replace(/g/g, 'p').replace(/G/g, 'P')), magazin: MAGAZIN, zelle: ZELLE, kiste: KISTE, kristall: KRISTALL, granate: GRANATE };

/** So hoch springt sie, so breit ist ein Punkt der Zeichnung, so groß ihr Schatten (Einheiten der Welt) */
const HOP = 0.42,
  PX = 1 / 86,
  SHADE = 0.034;
/** So tief unter dem Rand ist sie in der Leere verschwunden */
const DEEP = 5;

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
  eject(from: readonly [number, number, number], right: number, art: Huelse = 'messing'): void {
    this.n++;
    this.flight.push({
      p: [...from],
      v: [(34 + 34 * this.dice(1)) * right, 126 + 44 * this.dice(2), -14 + 26 * this.dice(3)],
      phase: this.dice(4) * 0.2,
      spin: 2.6 + 2.2 * this.dice(5),
      t: 0,
      seed: this.n,
      art,
    });
  }

  /** Ein leeres Magazin (oder eine leere Zelle) fällt aus der Waffe zu Boden */
  toss(from: readonly [number, number, number], art: Huelse = 'magazin'): void {
    this.drop(from, 0.1 * (this.dice(9) - 0.5), -0.4, 0.25, this.dice(4), art);
  }

  /** Aus der Hand in die Welt: ein Ort vor der Kamera (cm), das Tempo in Einheiten je Sekunde nach rechts, oben, vorn */
  private drop(p: readonly [number, number, number], right: number, up: number, ahead: number, phase: number, art: Huelse): void {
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
    this.lying.push({ x, y: g.eyeY + EYE + p[1] / CM, z, vx: c * ahead - s * right + g.pvx * 0.5, vy: up, vz: s * ahead + c * right + g.pvz * 0.5, phase, spin: 3 + 3 * this.dice(6), hops: 0, still: false, t: 0, seed: this.n, art });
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
      this.drop(c.p, c.v[0] / CM + 0.1 + 1.1 * this.dice(7), c.v[1] / CM, 1.1 * this.dice(8) - 0.2, c.phase, c.art);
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
      if (A.inAbyss(c.x, c.z) && c.y < A.hoverAt(c.x, c.z) - DEEP) {
        this.lying.splice(i, 1);
        continue;
      }
      const floor = A.groundAt(c.x, c.z);
      if (c.y > floor || c.vy > 0) continue;
      c.y = floor;
      const hit = -c.vy;
      if (hit > 0.35) g.sfx.play(tink, g.volAt(c.x, c.z) * Math.min(1, hit / 2), 0.9 + (c.seed % 5) * 0.05 + c.hops * 0.09);
      c.hops++;
      c.vy = hit * HOP;
      c.vx *= 0.55;
      c.vz *= 0.55;
      c.spin *= 0.6;
      if (c.hops > 4 || c.vy < 0.3) c.still = true;
    }
  }

  draw(r: Renderer, rx: number, rz: number): void {
    for (const c of this.lying) {
      // liegen bleibt sie flach
      const n = c.still ? 0 : Math.floor(c.phase * 4) % ART.length;
      const name = 'boden' + (c.art === 'messing' ? '' : '_' + c.art) + n;
      if (!r.rects[name] && !r.addSprite(name, paint(BODEN[c.art][n]))) continue;
      const q = r.rects[name];
      r.lights.sample(c.x, c.y + 0.1, c.z, tmpL, 0.25);
      const alpha = c.t < LIE ? 1 : 1 - (c.t - LIE) / FADE;
      if (c.still) r.shadows.floorDisc(c.x, c.y + 0.008, c.z, SHADE, 0, 0, 0, 0.45 * alpha);
      r.world.billboard(q, rx, rz, c.x, c.y + 0.004, c.z, q.w * PX, q.h * PX, tmpL, WHITE, alpha, 0, 0.12, (c.seed & 1) === 1);
    }
  }
}

/** Welches ihrer Bilder eine Hülse im Flug gerade zeigt */
export const casePhase = (phase: number): number => ((Math.floor(phase * HUELSE_BILDER) % HUELSE_BILDER) + HUELSE_BILDER) % HUELSE_BILDER;
