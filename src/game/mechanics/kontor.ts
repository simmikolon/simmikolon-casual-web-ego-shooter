// Was sich im Kontor des Turms (Etage 1) bewegt. Wie im Erdgeschoss (foyer.ts) steht es als Requisite in der Karte
// (PropDef.role) und ist Kulisse:
//
//   paternoster  offene Kabinen, die ohne Halt durch einen Schacht ziehen: hinauf (`rate` > 0) oder hinab
//   rohrpost     ein Rohr aus Glas und Messing; ab und zu jagt eine Büchse hindurch
//   ventilator   Deckenventilator
//   luftschiff   zieht vor der Terrasse seine Bahn, unter sich zwei Lichtkegel
//
// Foyer ruft die Funktionen hier auf; es hält auch die Liste der Requisiten.
import type { PropDef } from '../arena-def';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { clamp, lerp } from '../../core/util';
import { WHITE } from '../common';

export const KONTOR = new Set(['paternoster', 'rohrpost', 'ventilator', 'luftschiff']);

/** Paternoster: Abstand der Kabinen, ihre Höhe */
const CAB_GAP = 2.05,
  CAB_HIGH = 1.62;
/** Büchsen: Tempo (Einheiten je Sekunde), Pause zwischen zweien (s) */
const POST_SPEED = 13,
  POST_WAIT = 4.5;
const GLASS: RGB = [0.62, 0.95, 0.88],
  SHINE: RGB = [1, 0.78, 0.4];
const tmpL: [number, number, number] = [1, 1, 1];

/** Lichter, die mitwandern */
export function kontorLight(r: Renderer, p: PropDef, time: number, k: number): void {
  if (p.role !== 'luftschiff') return;
  const [x, y] = ship(p, time);
  r.lights.add(x, y - 1, p.z - 2, 9, 0.5 * k, 0.56 * k, 0.7 * k);
}

/** Ort des Luftschiffs: es fährt nach Osten hinaus und kommt im Westen wieder */
function ship(p: PropDef, time: number): [number, number] {
  const span = p.h ?? 90;
  const t = (time * (p.rate ?? 0.8) + (p.phase ?? 0)) % span;
  return [p.x + t - span / 2, p.y + 0.35 * Math.sin(time * 0.31)];
}

export function drawKontor(r: Renderer, cam: Camera, p: PropDef, time: number, rx: number, rz: number, dist: number): void {
  if (p.role === 'paternoster') paternoster(r, p, time);
  else if (p.role === 'rohrpost') tube(r, cam, p, time, rx, rz, dist);
  else if (p.role === 'ventilator') {
    r.lights.sample(p.x, p.y - 0.3, p.z, tmpL, 0.4);
    const rod = r.rects.e1achse;
    r.world.billboard(rod, rx, rz, p.x, p.y - 0.66, p.z, 0.33, 0.66, tmpL, WHITE, 1, 0, 0);
    r.decals.floorQuad(r.rects.e1fluegel, p.x, p.y - 0.56, p.z, p.w, time * (p.rate ?? 3.2) + (p.phase ?? 0), tmpL, WHITE, 1, 0);
  } else airship(r, cam, p, time);
}

/** Die Kabinen, unten und oben an den Kanten des Durchgangs abgeschnitten */
function paternoster(r: Renderer, p: PropDef, time: number): void {
  const h = p.h ?? 2;
  const [ux, uz] = p.face ?? [0, 1];
  const hx = (ux * p.w) / 2,
    hz = (uz * p.w) / 2;
  const off = (((time * (p.rate ?? 0.42) + (p.phase ?? 0)) % CAB_GAP) + CAB_GAP) % CAB_GAP;
  const lap = Math.floor((time * (p.rate ?? 0.42) + (p.phase ?? 0)) / CAB_GAP);
  r.lights.sample(p.x + uz * 0.6, p.y + 1, p.z - ux * 0.6, tmpL, 0.5);
  for (let i = -1; i * CAB_GAP + off < h; i++) {
    const y = i * CAB_GAP + off;
    const y0 = Math.max(0, y),
      y1 = Math.min(h, y + CAB_HIGH);
    if (y1 - y0 < 0.02) continue;
    const rect = r.rects['e1kabine' + ((((i - lap) % 3) + 3) % 3)];
    // (v läuft von oben nach unten)
    const v0 = (1 - (y1 - y) / CAB_HIGH) * rect.h,
      v1 = (1 - (y0 - y) / CAB_HIGH) * rect.h;
    r.world.wallQuad(rect, p.x - hx, p.z - hz, p.x + hx, p.z + hz, p.y + y0, p.y + y1, 0, v0, rect.w, v1, tmpL, WHITE, 0.18);
  }
}

/** Ein Rohrstück von (x, y, z) nach `to` – und die Büchse, wenn gerade eine unterwegs ist */
function tube(r: Renderer, cam: Camera, p: PropDef, time: number, rx: number, rz: number, dist: number): void {
  if (!p.to) return;
  const [bx, by, bz] = p.to;
  const far = clamp((44 - dist) / 8, 0, 1);
  if (far <= 0) return;
  r.shadows.beam(p.x, p.y, p.z, bx, by, bz, cam.x, cam.y, cam.z, p.w, 0.24, 0.17, 0.07, 0.62 * far);
  r.add.beam(p.x, p.y + p.w * 0.4, p.z, bx, by + p.w * 0.4, bz, cam.x, cam.y, cam.z, p.w * 0.36, SHINE[0], SHINE[1], SHINE[2], 0.3 * far);
  r.add.beam(p.x, p.y, p.z, bx, by, bz, cam.x, cam.y, cam.z, p.w * 0.8, GLASS[0], GLASS[1], GLASS[2], 0.07 * far);
  // Die Büchse: `phase` ist, wie weit vor dem Anfang der ganzen Leitung dieses Stück beginnt, `h` deren Länge
  const len = Math.hypot(bx - p.x, by - p.y, bz - p.z);
  const total = p.h ?? len;
  const lap = total + POST_SPEED * POST_WAIT;
  const s = ((time * POST_SPEED + (p.rate ?? 0) * 17) % lap) - (p.phase ?? 0);
  if (s < 0 || s > len) return;
  const t = s / len;
  const x = lerp(p.x, bx, t),
    y = lerp(p.y, by, t),
    z = lerp(p.z, bz, t);
  const rect = r.rects.e1kapsel;
  r.world.billboard(rect, rx, rz, x, y - 0.11, z, 0.4, 0.22, WHITE, WHITE, far, 0, 0.5);
  const u = Math.max(0, t - 1.4 / len);
  r.add.beam(lerp(p.x, bx, u), lerp(p.y, by, u), lerp(p.z, bz, u), x, y, z, cam.x, cam.y, cam.z, p.w * 0.9, 1, 0.62, 0.4, 0.3 * far);
}

function airship(r: Renderer, cam: Camera, p: PropDef, time: number): void {
  const [x, y] = ship(p, time);
  const rect = r.rects.e1schiff;
  const w = p.w,
    hh = (w * rect.h) / rect.w;
  // (die Schauseite nach Norden: dort steht man)
  r.world.wallQuad(rect, x - w / 2, p.z, x + w / 2, p.z, y, y + hh, 0, 0, rect.w, rect.h, [0.85, 0.88, 1], WHITE, 0.25);
  for (const [o, a] of [
    [0.12, 0.5],
    [-0.2, -0.35],
  ]) {
    const sx = x + w * o,
      sway = a * Math.sin(time * 0.4 + o * 9);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t0 = i / n,
        t1 = (i + 1) / n,
        l = 9;
      r.add.beam(sx + sway * l * t0, y - l * t0 * 0.8, p.z - 0.4 * l * t0, sx + sway * l * t1, y - l * t1 * 0.8, p.z - 0.4 * l * t1, cam.x, cam.y, cam.z, 0.1 + 0.9 * t0, 0.8, 0.88, 1, 0.13 * (1 - t0));
    }
  }
}
