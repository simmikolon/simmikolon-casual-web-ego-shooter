// Corvin Tower: was zu Hinterhalten und Sprinklern gehört – das Loch in der Decke, der Schutt darunter, die Risse im Glas, die Köpfe der Sprinkleranlage.
// 64 Bildpunkte je Schritt, Licht von links oben.
import { mulberry32 } from '../../core/util';
import { emi, hex, Pix, ramp } from '../../gfx/pix';
import { bild, kiste } from './buero';
import type { Deko } from './werkzeug';

const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const PLATTE = ramp('#2c2c2a', '#454541', '#63625c', '#86847c', '#a8a69c', '#c6c4ba');
const MESSING = ramp('#2e2206', '#56400b', '#866413', '#b58a1e', '#dcb23a', '#f6da7a');
const SCHWARZ = hex('#030405'),
  TIEF = hex('#0b0d10'),
  GLAS = hex('#e4f6ff'),
  GLAS_B = hex('#8fb6c8');

/** Von unten in das Loch gesehen: zackig, schwarz, darin Streben und Kabel */
const loch = (): Pix => {
  const p = new Pix(120, 120),
    rng = mulberry32(77);
  const zacken = Array.from({ length: 22 }, () => 40 + rng() * 17);
  const rand = (a: number): number => {
    const u = ((a / 6.2832 + 1) % 1) * zacken.length,
      i = Math.floor(u),
      k = u - i;
    return zacken[i % zacken.length] * (1 - k) + zacken[(i + 1) % zacken.length] * k;
  };
  for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) {
    const dx = x - 59.5,
      dy = y - 59.5,
      d = Math.hypot(dx, dy),
      R = rand(Math.atan2(dy, dx));
    if (d > R) continue;
    // (am Rand sieht man, wie dick die Platte war)
    p.set(x, y, d > R - 5 ? PLATTE[dy < 0 ? 1 : 4] : d > R - 8 ? PLATTE[0] : d > R - 15 ? TIEF : SCHWARZ);
  }
  for (const y of [44, 78]) for (let x = 0; x < 120; x++) if (p.has(x, y) && Math.hypot(x - 60, y - 60) < 44) p.rect(x, y, 1, 4, STAHL[2]), p.set(x, y, STAHL[4]);
  for (const [x, y, u, v] of [[40, 50, 66, 74], [70, 36, 58, 66]]) p.line(x, y, u, v, MESSING[2]), p.line(x + 1, y, u + 1, v, MESSING[1]);
  p.disc(66, 74, 2, 2, emi('#7ef0ff'));
  return p;
};
/** Darunter: Brocken der Deckenplatten, von oben gesehen */
const schutt = (): Pix => {
  const p = new Pix(128, 128),
    rng = mulberry32(31);
  for (let i = 0; i < 70; i++) {
    const a = rng() * 6.283,
      d = 58 * Math.sqrt(rng()),
      s = 2 + rng() * (i % 6 ? 5 : 12),
      x = 64 + Math.cos(a) * d * 0.9,
      y = 64 + Math.sin(a) * d * 0.9,
      w = rng() * 6.283;
    const e = [0, 2.1 + rng() * 0.5, 4.2 + rng() * 0.5].map((q) => [x + Math.cos(w + q) * s, y + Math.sin(w + q) * s]);
    p.tri(e[0][0] + 1, e[0][1] + 2, e[1][0] + 1, e[1][1] + 2, e[2][0] + 1, e[2][1] + 2, PLATTE[0]);
    p.tri(e[0][0], e[0][1], e[1][0], e[1][1], e[2][0], e[2][1], PLATTE[2 + (i % 3)]);
  }
  return p;
};
/** Risse in der Scheibe, in drei Stufen: Von der Mitte aus laufen sie nach außen */
const riss = (stufe: number): Pix => {
  const p = new Pix(64, 64),
    rng = mulberry32(5);
  const strahlen = 11,
    lang = [15, 30, 46][stufe];
  const knicke: [number, number][][] = [];
  for (let i = 0; i < strahlen; i++) {
    let a = (i / strahlen) * 6.283 + rng() * 0.4,
      x = 32,
      y = 32;
    const weg: [number, number][] = [[x, y]];
    for (let d = 0; d < 46; d += 7) {
      const u = x + Math.cos(a) * 7,
        v = y + Math.sin(a) * 7;
      a += (rng() - 0.5) * 0.8;
      if (d < lang) p.line(x + 1, y + 1, u + 1, v + 1, GLAS_B), p.line(x, y, u, v, GLAS), weg.push([u, v]);
      x = u;
      y = v;
    }
    knicke.push(weg);
  }
  // (und quer dazu, wie ein Netz)
  for (let i = 0; i < strahlen; i++) for (let k = 1; k <= stufe * 2; k++) {
    const a = knicke[i][k],
      b = knicke[(i + 1) % strahlen][k];
    if (a && b && (i + k) % 3) p.line(a[0], a[1], b[0], b[1], GLAS_B);
  }
  return p;
};
/** Ein Sprinkler an der Wand: das Rohr von der Decke, unten der Kopf mit seinem gläsernen Fässchen */
const sprinkler = (an: boolean): Pix =>
  bild(40, 96, (p) => {
    kiste(p, 15, 0, 9, 62, STAHL, 4);
    for (const y of [8, 40]) kiste(p, 9, y, 21, 7, STAHL, 5), p.rect(11, y + 3, 2, 2, STAHL[1]), p.rect(26, y + 3, 2, 2, STAHL[1]);
    kiste(p, 9, 58, 21, 9, MESSING, 4), kiste(p, 12, 67, 3, 15, MESSING, 3), kiste(p, 24, 67, 3, 15, MESSING, 3);
    p.rect(17, 67, 5, 15, an ? STAHL[1] : emi('#4fe6ff'));
    if (!an) p.rect(18, 68, 1, 12, emi('#dcfbff'));
    kiste(p, 5, 82, 29, 5, MESSING, 4);
    for (let x = 6; x < 34; x += 5) p.rect(x, 87, 3, 4, MESSING[3]);
  });

export const turmSiebenDeko: Deko = {
  tu_loch: loch,
  tu_schutt: schutt,
  tu_riss0: () => riss(0),
  tu_riss1: () => riss(1),
  tu_riss2: () => riss(2),
  tu_sprinkler: () => sprinkler(false),
  tu_sprinkler_an: () => sprinkler(true),
};
