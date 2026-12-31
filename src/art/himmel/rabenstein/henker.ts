// Der Henker: so groß wie ein Berg steht er hinter dem Galgenhügel, dem Auge gegenüber. Zu sehen ist er nur, wenn es blitzt – und nicht immer
// steht er dann noch so da wie beim letzten Mal.
import { rausch } from '../feld';
import { HENKER_H, HENKER_W } from './masse';

/** Je Punkt: 0 = nichts, sonst die Nummer des Körperteils; `licht` = seine Augen */
interface Riss {
  teil: Uint8Array;
  licht: Uint8Array;
}
type P2 = readonly [x: number, y: number];
/** Gezeichnet ist er in einem Raster von 176 mal 156 Punkten, hier wird er auf sein Bild verkleinert */
const MASS = 176 / HENKER_W;
/** Mitte des Rasters */
const M = 88;

const neu = (): Riss => ({ teil: new Uint8Array(HENKER_W * HENKER_H), licht: new Uint8Array(HENKER_W * HENKER_H) });

function fuelle(r: Riss, teil: number, drin: (x: number, y: number) => boolean): void {
  for (let y = 0; y < HENKER_H; y++) for (let x = 0; x < HENKER_W; x++) if (drin((x + 0.5) * MASS, (y + 0.5) * MASS)) r.teil[y * HENKER_W + x] = teil;
}
/** Glied: von a nach b, am Anfang `da`, am Ende `db` halb dick */
function glied(r: Riss, teil: number, a: P2, b: P2, da: number, db: number): void {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l2 = dx * dx + dy * dy;
  fuelle(r, teil, (x, y) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2));
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < da + (db - da) * t;
  });
}
/** Vieleck; mit `franse` hängt der untere Rand in Fetzen */
function eck(r: Riss, teil: number, p: readonly P2[], franse = 0): void {
  fuelle(r, teil, (x, y) => {
    const Y = franse ? y - franse * rausch(x * 0.32, 0, 999, 411) : y;
    let drin = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      if (p[i][1] > Y !== p[j][1] > Y && x < ((p[j][0] - p[i][0]) * (Y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) drin = !drin;
    }
    return drin;
  });
}

/** Beine, Schurz, Rumpf, Kapuze – die Arme kommen je nach Haltung dazu */
function leib(r: Riss, neigung: number): void {
  for (const s of [-1, 1]) {
    glied(r, 1, [M + s * 19, 4], [M + s * 13, 52], 8, 11);
    glied(r, 2, [M + s * 24, 2], [M + s * 17, 5], 6, 8);
  }
  eck(r, 3, [[M - 26, 20], [M + 26, 20], [M + 19, 70], [M - 19, 70]], 14);
  eck(r, 4, [[M - 19, 62], [M + 19, 62], [M + 34, 106], [M + 22, 116], [M - 22, 116], [M - 34, 106]]);
  for (const s of [-1, 1]) glied(r, 4, [M + s * 27, 104], [M + s * 31, 102], 12, 11);
  // Gürtel mit dem Bund Stricke daran
  eck(r, 5, [[M - 20, 62], [M + 20, 62], [M + 20, 67], [M - 20, 67]]);
  glied(r, 5, [M + 15, 64], [M + 18, 44], 3.4, 4.6);
  // die Kapuze: ein Sack mit Zipfel, der auf den Schultern aufliegt
  const K = M + neigung;
  eck(r, 6, [[M - 25, 104], [M + 25, 104], [K + 15, 121], [K - 15, 121]], 7);
  fuelle(r, 6, (x, y) => Math.hypot((x - K) / 14.5, (y - 124) / 16) < 1);
  eck(r, 6, [[K - 13, 128], [K + 12, 131], [K + 9 + neigung, 152], [K + 5 + neigung, 150]]);
  for (const s of [-1, 1]) {
    fuelle(r, 7, (x, y) => Math.hypot((x - K - s * 5.6) / 3.5, (y - 124 - s * (x - K) * 0.22) / 1.8) < 1);
  }
  for (let i = 0; i < r.teil.length; i++) if (r.teil[i] === 7) r.licht[i] = 255;
}
/** Das Beil: Stiel von a nach b, am Ende b sitzt das Blatt und schaut zur Seite s */
function beil(r: Riss, a: P2, b: P2, s: number): void {
  glied(r, 8, a, b, 2, 2.2);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / l,
    uy = (b[1] - a[1]) / l;
  // längs des Stiels (v) und quer dazu (u): vorn die lange, bauchige Schneide, hinten der Nacken
  fuelle(r, 9, (x, y) => {
    const v = (x - b[0]) * ux + (y - b[1]) * uy + 9,
      u = ((x - b[0]) * uy - (y - b[1]) * ux) * s;
    if (u < -5 || u > 29) return false;
    const halb = u < 0 ? 4.5 : 6 + 16 * (u / 29) ** 1.7;
    return Math.abs(v + u * 0.12) < halb && u < 29 - (v / 15) ** 2 * 4.5;
  });
}

function stehend(): Riss {
  const r = neu();
  leib(r, 1);
  // beide Hände ruhen auf dem Knauf, das Blatt steht vor seinen Füßen
  beil(r, [M, 74], [M, 7], 1);
  for (const s of [-1, 1]) {
    glied(r, 10, [M + s * 33, 101], [M + s * 40, 76], 10, 8);
    glied(r, 11, [M + s * 40, 76], [M + s * 6, 70], 8, 5.4);
  }
  glied(r, 12, [M - 5, 73], [M + 5, 74], 5.4, 5.4);
  return r;
}
function erhoben(): Riss {
  const r = neu();
  leib(r, -3);
  // er hat ausgeholt
  beil(r, [M - 14, 84], [M + 62, 143], 1);
  glied(r, 10, [M - 33, 101], [M - 39, 79], 10, 8);
  glied(r, 11, [M - 39, 79], [M - 10, 87], 8, 5.4);
  glied(r, 12, [M - 11, 86], [M - 6, 90], 5, 5);
  glied(r, 10, [M + 33, 102], [M + 51, 92], 10, 8);
  glied(r, 11, [M + 51, 92], [M + 31, 117], 8, 5.2);
  glied(r, 12, [M + 29, 117], [M + 34, 121], 5, 5);
  return r;
}

/** Malt beide Haltungen nebeneinander: Ton 0..1 (hell sind die Kanten, um die der Blitz greift), Licht der Augen 0..255 */
export function henker(setze: (haltung: number, x: number, y: number, ton: number, licht: number) => void): void {
  for (const [k, r] of [stehend(), erhoben()].entries()) {
    const teil = (x: number, y: number): number => (x < 0 || x >= HENKER_W || y >= HENKER_H ? 0 : y < 0 ? 1 : r.teil[y * HENKER_W + x]);
    for (let y = 0; y < HENKER_H; y++) {
      for (let x = 0; x < HENKER_W; x++) {
        const da = teil(x, y);
        if (!da) continue;
        const korn = rausch(x * 0.35, y * 0.2, 999, 421);
        let ton = 0.12 + 0.14 * korn;
        const l = teil(x - 1, y),
          o = teil(x, y + 1),
          rr = teil(x + 1, y);
        if (!l || !o || !rr) ton = 0.7 + 0.3 * korn;
        else if (o !== da && o < da) ton = 0.4;
        else if (l !== da || rr !== da) ton = 0.05;
        if (da === 9) ton = Math.max(ton, 0.34 + 0.2 * korn);
        if (da === 7) ton = 0;
        setze(k, x, y, ton, r.licht[y * HENKER_W + x]);
      }
    }
  }
}
