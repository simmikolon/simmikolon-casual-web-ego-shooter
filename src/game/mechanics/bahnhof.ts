// Was sich im Hochbahnhof des Turms (Etage 3) bewegt. Wie im Erdgeschoss (foyer.ts) steht es als Requisite in der Karte
// (PropDef.role) und ist Kulisse:
//
//   gegenzug     fährt alle halbe Minute auf Gleis 2 durch die Halle, von Tunnel zu Tunnel, mit Licht und Lärm
//   klapptafel   die Klappen der Abfahrtstafel: sie rattern durch die Buchstaben, bis der neue Text steht
//   modellbahn   ein kleiner Zug pendelt durch die Landschaft auf dem Tisch der Direktion
//   quecksilber  der Kolben eines Gleichrichters: darin tanzt der Lichtbogen
//   signal       Formsignal am Bahnsteig: Halt, bis im Stellwerk jemand den Hebel umlegt (zug.ts)
//
// Foyer legt diese Klasse an und ruft sie auf.
import type { PropDef } from '../arena-def';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { clamp } from '../../core/util';
import * as klang from '../../klang/zug';
import { WHITE } from '../common';
import { towerOf } from '../rules';

export const STATION = new Set(['gegenzug', 'klapptafel', 'modellbahn', 'quecksilber', 'signal']);

/** Gegenzug: Tempo, Abstand zweier Durchfahrten (s), Länge und Höhe eines Wagens, Zahl der Wagen hinter dem Triebkopf */
const EXPRESS = { speed: 17, every: 31, first: 9, len: 6, high: 3.29, cars: 4 };
/** Klapptafel: Zeichen je Zeile, so lange steht ein Text (s), so lange rattert die letzte Klappe */
const FLAPS = 18,
  HOLD = 8,
  RATTLE = 1.5;
const LINES = [
  ['RINGBAHN   GLEIS 1', 'ZENIT EXPR GLEIS 2', 'NACHTZUG   GLEIS 1', 'ENDSTATION  1 HALT'],
  ['RINGBAHN   BEREIT ', 'ZENIT EXPR +5 MIN ', 'NACHTZUG   +40 MIN', 'MIT SPEISEWAGEN   '],
  ['ALLE ZUEGE  HALTEN', 'SIGNAL        HALT', 'STELLWERK  BESETZT', 'WIR BITTEN UM RUHE'],
];
const FLIP = 'ABCDEFGHIKLMNOPRSTUZ0123456789';
/** der Weg der Modellbahn um die Bucht im Tisch, ab der Mitte der Requisite */
const TRACK: [number, number][] = [
  [-3, 2.7],
  [-3, -1.8],
  [-2.5, -2.4],
  [2.5, -2.4],
  [3, -1.8],
  [3, 2.7],
];
/** (Lack und Fenster des Gegenzugs, gegen das Licht der Halle gedämpft) */
const PAINT: RGB = [0.62, 0.6, 0.6];
const HEAD: RGB = [1, 0.86, 0.6],
  MERC: RGB = [0.4, 0.55, 1],
  LETTER: RGB = [1, 0.93, 0.76];
const tmpL: [number, number, number] = [1, 1, 1];

export class Station {
  private props: PropDef[] = [];
  /** eigene Zeit, nach der der Gegenzug fährt: sie steht, wenn das Spiel pausiert */
  private clock = 0;

  constructor(private readonly g: Game) {}

  init(props: PropDef[]): void {
    this.props = props;
  }

  /** So weit ist die Spitze des Gegenzugs seit dem Tunnel gefahren */
  private get head(): number {
    return ((((this.clock - EXPRESS.first) % EXPRESS.every) + EXPRESS.every) % EXPRESS.every) * EXPRESS.speed;
  }

  update(dt: number): void {
    const was = Math.floor((this.clock - EXPRESS.first + 0.7) / EXPRESS.every);
    this.clock += dt;
    if (Math.floor((this.clock - EXPRESS.first + 0.7) / EXPRESS.every) <= was) return;
    const g = this.g;
    const p = this.props.find((q) => q.role === 'gegenzug');
    // (wer im fahrenden Zug sitzt, hört ihn nicht mehr)
    if (!p || towerOf(g)?.way.train.riding) return;
    const near = clamp(1.25 - Math.abs(g.z - p.z) / 26, 0, 1) * clamp(1.3 - Math.max(0, Math.abs(g.x - p.x) - p.w / 2) / 30, 0, 1);
    if (near > 0.05) g.sfx.play(klang.express, near);
  }

  lights(r: Renderer, p: PropDef, k: number): void {
    if (p.role !== 'gegenzug') return;
    const x0 = p.x - p.w / 2;
    const s = this.head;
    // Scheinwerfer voraus, dahinter das Licht aus den Abteilen
    for (const [o, w, y] of [
      [2.5, 0.9, 1.4],
      [-6, 0.5, 2.4],
      [-16, 0.5, 2.4],
      [-26, 0.5, 2.4],
    ]) if (s + o > 0 && s + o < p.w) r.lights.add(x0 + s + o, y, p.z + 1.6, 7.5, HEAD[0] * w * k, HEAD[1] * w * k, HEAD[2] * w * k);
  }

  draw(r: Renderer, _cam: Camera, p: PropDef, time: number, rx: number, rz: number, dist: number): void {
    const t = time + (p.phase ?? 0);
    if (p.role === 'gegenzug') this.express(r, p);
    else if (p.role === 'klapptafel') {
      if (dist < 40) this.flaps(r, p, time);
    } else if (p.role === 'modellbahn') {
      if (dist < 24) this.model(r, p, t, rx, rz);
    } else if (p.role === 'quecksilber') {
      const rect = r.rects[p.sprite + (Math.floor(t * 11) % 3 === 0 ? 1 : 0)];
      const k = 0.5 + 0.16 * Math.sin(t * 23) * Math.sin(t * 7.3);
      r.world.billboard(rect, rx, rz, p.x, p.y, p.z, p.w, (p.w * rect.h) / rect.w, WHITE, [k, k, k], 1, 0, 0.8);
      if (dist < 34) r.add.disc(rx, rz, p.x, p.y + 0.5, p.z, 0.85, MERC[0], MERC[1], MERC[2], 0.2 * k);
    } else {
      const go = towerOf(this.g)?.way.train.clear ?? false;
      const rect = r.rects[p.sprite + (go ? 1 : 0)];
      r.lights.sample(p.x, p.y + 1.5, p.z, tmpL, 0.4);
      r.world.billboard(rect, rx, rz, p.x, p.y, p.z, p.w, (p.w * rect.h) / rect.w, tmpL, WHITE, 1, 0, 0.1);
      r.add.disc(rx, rz, p.x - rx * p.w * 0.21, p.y + p.w * 1.71, p.z - rz * p.w * 0.21, 0.5, go ? 0.3 : 1, go ? 1 : 0.2, go ? 0.5 : 0.14, 0.34 + 0.1 * Math.sin(time * 5));
    }
  }

  /** Der Zug: zwei Seitenwände, an den Tunneln abgeschnitten, und am Ende die Rückwand */
  private express(r: Renderer, p: PropDef): void {
    const s = this.head;
    const { len, high, cars } = EXPRESS;
    if (s > p.w + len * (cars + 1)) return;
    const x0 = p.x - p.w / 2;
    for (let i = 0; i <= cars; i++) {
      const a = s - len * (i + 1);
      const from = Math.max(0, a),
        to = Math.min(p.w, a + len);
      if (to - from < 0.02) continue;
      const rect = r.rects[i === 0 ? 'e3kopf' : 'e3waggon'];
      const u0 = ((from - a) / len) * rect.w,
        u1 = ((to - a) / len) * rect.w;
      for (const dz of [-0.95, 0.95]) {
        r.lights.sample(x0 + (from + to) / 2, p.y + 1.8, p.z + dz * 1.4, tmpL, 0.4);
        r.world.wallQuad(rect, x0 + from, p.z + dz, x0 + to, p.z + dz, p.y, p.y + high, u0, 0, u1, rect.h, tmpL, PAINT, 0.1);
      }
    }
    const tail = s - len * (cars + 1);
    if (tail <= 0) return;
    const rect = r.rects.e3waggon;
    r.world.wallQuad(rect, x0 + tail, p.z - 0.95, x0 + tail, p.z + 0.95, p.y, p.y + high, 2, 0, 52, rect.h, tmpL, PAINT, 0.1);
  }

  /** Vier Zeilen Klappen; beim Wechsel läuft es von links nach rechts durch */
  private flaps(r: Renderer, p: PropDef, time: number): void {
    const lap = Math.floor(time / HOLD),
      into = time - lap * HOLD;
    const page = LINES[lap % LINES.length];
    // (die Tafel hängt nach Norden: links liegt im Osten; Maße wie im Bild e3tafel)
    const u = p.w / 192;
    const top = p.y + 72 * u;
    for (let row = 0; row < 4; row++) {
      for (let k = 0; k < FLAPS; k++) {
        const stop = (RATTLE * (k + row * 3)) / (FLAPS + 9);
        const ch = into < stop && into > stop - 0.7 ? FLIP[Math.floor(time * 17 + k * 7 + row * 5) % FLIP.length] : into < stop ? LINES[(lap + LINES.length - 1) % LINES.length][row][k] : page[row][k];
        const rect = ch && ch !== ' ' ? r.rects['f_' + ch] : undefined;
        if (!rect) continue;
        const x = p.x + p.w / 2 - (6 + k * 10 + 2) * u,
          y = top - (18 + row * 13 + 2) * u;
        r.world.wallQuad(rect, x, p.z, x - rect.w * u, p.z, y - rect.h * u, y, 0, 0, rect.w, rect.h, WHITE, LETTER, 0.55);
      }
    }
  }

  private model(r: Renderer, p: PropDef, t: number, rx: number, rz: number): void {
    const seg = TRACK.slice(1).map(([x, z], i) => Math.hypot(x - TRACK[i][0], z - TRACK[i][1]));
    const len = seg.reduce((a, b) => a + b, 0);
    const at = (s: number): [number, number] => {
      let q = clamp(s, 0, len);
      for (let i = 0; i < seg.length; i++) {
        if (q <= seg[i]) {
          const k = q / seg[i];
          return [p.x + TRACK[i][0] + (TRACK[i + 1][0] - TRACK[i][0]) * k, p.z + TRACK[i][1] + (TRACK[i + 1][1] - TRACK[i][1]) * k];
        }
        q -= seg[i];
      }
      return [p.x + TRACK[TRACK.length - 1][0], p.z + TRACK[TRACK.length - 1][1]];
    };
    // Schwellen, dann der Zug: er pendelt, an den Enden wartet er
    r.lights.sample(p.x, p.y + 0.6, p.z, tmpL, 0.5);
    for (let i = 0; i < 34; i++) {
      const [x, z] = at((i + 0.5) * (len / 34));
      r.add.floorDisc(x, p.y + 0.012, z, 0.045, 0.9, 0.7, 0.4, 0.5);
    }
    const lap = (t * 0.9) % (2 * len + 6);
    const s = lap < len ? lap : lap < len + 3 ? len : lap < 2 * len + 3 ? 2 * len + 3 - lap : 0;
    for (let i = 0; i < 4; i++) {
      const [x, z] = at(clamp(s, 0.8, len - 0.8) - 0.75 + i * 0.5);
      const rect = r.rects['e3modell' + (i === 3 ? 0 : 1)];
      r.world.billboard(rect, rx, rz, x, p.y + 0.01, z, 0.46, 0.26, tmpL, WHITE, 1, 0, 0.35);
    }
  }
}
