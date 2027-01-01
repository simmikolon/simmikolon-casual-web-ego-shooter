// Der Blick aus dem Corvin Tower, einmal rundum: unten Straßen voller Autos, ringsum Hochhäuser, darüber derselbe Himmel wie über dem
// Klosterhof. Die Stadt ist nicht gemalt, sondern vermessen: ein Raster aus Häuserblocks, in das von der Höhe der Etage aus für jeden
// Himmelspunkt ein Strahl geschickt wird. Darum stimmt die Perspektive – in der Lobby steht man zwischen den Fassaden, auf dem Dach darüber.
//
// Ihr Bild hängt unter dem des Klosterhofs (STADT_AB ... HOEHE Zeilen, die unterste zuerst; Zeile UNTEN ist der Horizont):
//   R = Ton, G = Ferne (Dunst), B = was es ist (Art), A = eine Zahl dazu (siehe gfx/himmel/stadt.ts)
import { type Flaeche, HOCH, RUND } from './feld';
import { kloster } from './kloster';
import { MOND } from './kloster/masse';

export const STADT_AB = 2 * HOCH + MOND;
export const UNTEN = 190,
  HOEHE = 400;
/** So viele Himmelspunkte je Einheit Steigung: wie rundum, damit nichts verzerrt */
export const STEIGUNG = RUND / (2 * Math.PI);

export const Art = { NICHTS: 0, WAND: 1, FENSTER: 2, DACH: 3, STRASSE: 4, HIN: 5, HER: 6, NEON: 7, BLAULICHT: 8 } as const;

/** Häuserblock: Abstand von Straßenmitte zu Straßenmitte, halbe Breite der Fahrbahn und bis zur Fassade (Meter) */
const BLOCK = 38,
  BAHN = 5,
  GEHWEG = 8;
const WEIT = 1500;

const zahl = (a: number, b: number, c = 0): number => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

interface Kasten {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** von – bis (Höhe) */
  y0: number;
  y1: number;
  nr: number;
  was: 'haus' | 'auto' | 'streife';
}
/** Was auf dem Weg eines Strahls steht: Eintritt, Austritt, wo auf der Fassade, welche Seite */
interface Treffer {
  k: Kasten;
  ein: number;
  aus: number;
  u: number;
  quer: boolean;
}

const fertig = new Map<string, Kasten[]>();
/** Was in diesem Block steht */
function block(i: number, j: number): Kasten[] {
  const key = i + ',' + j;
  let out = fertig.get(key);
  if (out) return out;
  fertig.set(key, (out = []));
  const cx = i * BLOCK,
    cz = j * BLOCK,
    nah = Math.max(Math.abs(i), Math.abs(j));
  const r = (n: number): number => zahl(i, j, n);
  const halb = BLOCK / 2 - GEHWEG;
  if (nah > 0) {
    // (gleich gegenüber stehen niedrige Häuser, sonst sähe man vor lauter Fassade nichts; die Türme häufen sich im Norden und Osten)
    const mitte = Math.exp(-((i - 9) ** 2 + (j + 11) ** 2) / 90) + Math.exp(-((i + 12) ** 2 + (j - 5) ** 2) / 60);
    const hoch = nah < 2 ? 12 + r(1) * 26 : nah < 4 ? 16 + r(1) ** 1.6 * 74 : 18 + r(1) ** 2.2 * 110 + mitte * (40 + 110 * r(2));
    const nr = Math.floor(r(3) * 1e6);
    out.push({ x0: cx - halb + r(4) * 2, x1: cx + halb - r(5) * 2, z0: cz - halb + r(6) * 2, z1: cz + halb - r(7) * 2, y0: 0, y1: hoch, nr, was: 'haus' });
    // oben springt es zurück
    if (hoch > 40 && r(8) < 0.55) out.push({ x0: cx - halb * 0.6, x1: cx + halb * 0.55, z0: cz - halb * 0.55, z1: cz + halb * 0.6, y0: hoch, y1: hoch * (1.15 + 0.25 * r(9)), nr: nr + 7, was: 'haus' });
  }
  // geparkte Autos am Rand – und rund um den Turm die Streifenwagen
  if (nah < 4) {
    for (let n = 0; n < 7; n++) {
      if (r(20 + n) < 0.45) continue;
      const am = -halb + 1 + n * 3.1,
        s = r(30 + n) < 0.5 ? -1 : 1;
      const x = cx + s * (BLOCK / 2 - BAHN - 1.1),
        z = cz + am;
      out.push({ x0: x - 0.95, x1: x + 0.95, z0: z, z1: z + 4.3 - 1.6 * r(40 + n), y0: 0, y1: 1.4, nr: n + i * 7 + j * 31, was: 'auto' });
    }
  }
  if (nah === 0) {
    for (let n = 0; n < 14; n++) {
      const a = (n / 14) * Math.PI * 2 + 0.2 * r(50 + n),
        d = 13.5 + 3 * r(70 + n);
      const x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        quer = r(90 + n) < 0.5;
      out.push({ x0: x - (quer ? 2.2 : 1), x1: x + (quer ? 2.2 : 1), z0: z - (quer ? 1 : 2.2), z1: z + (quer ? 1 : 2.2), y0: 0, y1: 1.55, nr: n, was: 'streife' });
    }
  }
  return out;
}

/** Alles, was ein Strahl in Richtung (dx,dz) der Reihe nach durchquert */
function weg(dx: number, dz: number): Treffer[] {
  const out: Treffer[] = [];
  let i = 0,
    j = 0;
  const sx = dx > 0 ? 1 : -1,
    sz = dz > 0 ? 1 : -1;
  const tdx = Math.abs(BLOCK / (dx || 1e-9)),
    tdz = Math.abs(BLOCK / (dz || 1e-9));
  let tx = tdx / 2,
    tz = tdz / 2;
  for (let t = 0; t < WEIT; ) {
    for (const k of block(i, j)) {
      let a = -1e9,
        b = 1e9,
        quer = false;
      const x0 = k.x0 / (dx || 1e-9),
        x1 = k.x1 / (dx || 1e-9),
        z0 = k.z0 / (dz || 1e-9),
        z1 = k.z1 / (dz || 1e-9);
      a = Math.max(Math.min(x0, x1), Math.min(z0, z1));
      quer = Math.min(x0, x1) < Math.min(z0, z1);
      b = Math.min(Math.max(x0, x1), Math.max(z0, z1));
      if (a < 0.5 || a >= b) continue;
      out.push({ k, ein: a, aus: b, quer, u: quer ? a * dx : a * dz });
    }
    if (tx < tz) {
      t = tx;
      tx += tdx;
      i += sx;
    } else {
      t = tz;
      tz += tdz;
      j += sz;
    }
  }
  return out.sort((p, q) => p.ein - q.ein);
}

type Setze = (ton: number, fern: number, art: number, zahl: number) => void;

/** Fassade: Fenster je nach Haus, unten Läden, hier und da Leuchtschrift */
function fassade(t: Treffer, y: number, setze: Setze): void {
  const { k, u, ein } = t;
  if (k.was !== 'haus') {
    if (k.was === 'streife' && y > 1.25) return setze(0.9, ein, Art.BLAULICHT, k.nr * 18);
    // (Scheiben, Lack, ein Streifen)
    return setze(y > 0.85 && y < 1.25 ? 0.1 : k.was === 'streife' && y > 0.55 ? 0.75 : 0.3 + 0.3 * zahl(k.nr, 5), ein, Art.WAND, 60);
  }
  const { nr, y1 } = k;
  const stil = zahl(nr, 1);
  const unten = Math.exp(-y / 9) * 150;
  const kante = t.quer ? 0.3 : 0.5;
  if (y < 4.4 && k.y0 === 0) {
    // Läden: Schaufenster zwischen Pfeilern, darüber ein Schild
    const laden = Math.floor(u / 7),
      q = u / 7 - laden;
    const auf = zahl(nr, laden, 2);
    if (q < 0.07 || y < 0.5) return setze(0.25, ein, Art.WAND, 120);
    if (y > 3.5) return auf < 0.6 ? setze(0.75, ein, Art.NEON, Math.floor(zahl(nr, laden, 3) * 255)) : setze(0.2, ein, Art.WAND, 120);
    return auf < 0.72 ? setze(0.55 + 0.35 * zahl(Math.floor(u * 1.4), nr, 4), ein, Art.FENSTER, Math.floor(auf * 200)) : setze(0.1, ein, Art.WAND, 90);
  }
  // Leuchtreklame hoch an der Ecke, und ein Streifen Licht um die Krone
  if (zahl(nr, 11) < 0.2 && y > 7 && y < 7 + 22 * zahl(nr, 12) + 5) {
    const ab = u - (t.quer ? k.x0 : k.z0);
    if (ab > 1 && ab < 3.4) return zahl(Math.floor(y / 2.4), nr, 13) < 0.84 && y % 2.4 > 0.5 ? setze(0.9, ein, Art.NEON, Math.floor(zahl(nr, 14) * 255)) : setze(0.1, ein, Art.WAND, 60);
  }
  if (zahl(nr, 15) < 0.24 && y > y1 - 1.6) return setze(0.85, ein, Art.NEON, Math.floor(zahl(nr, 16) * 255));
  // (in der Ferne zählen nur noch halb so viele Fenster, doppelt so groß: sonst flimmert es)
  const m = ein > 420 ? 2 : 1;
  const wB = (stil < 0.4 ? 2.4 : 3.4) * m,
    wH = 3.5 * m;
  const a = Math.floor(u / wB),
    b = Math.floor(y / wH);
  const fu = u / wB - a,
    fy = y / wH - b;
  const rahmen = stil < 0.4 ? fu < 0.1 || fy < 0.24 : stil < 0.7 ? fu < 0.28 || fu > 0.8 || fy < 0.3 || fy > 0.84 : fy < 0.45;
  if (rahmen || y > y1 - 1) return setze(kante * (0.55 + 0.5 * zahl(nr, 17)), ein, Art.WAND, unten);
  // Licht brennt geschossweise: mal eine ganze Etage, mal einzelne Räume
  const voll = zahl(nr, b, 18) < 0.16 ? 0.86 : 0.1 + 0.3 * zahl(nr, 19);
  const an = zahl(a + nr, b, 20);
  if (an < voll) setze(0.45 + 0.55 * zahl(a, b, nr), ein, Art.FENSTER, Math.floor(zahl(a, b, nr + 1) * 255));
  else setze(kante * 0.3, ein, Art.WAND, unten * 0.6);
}

/** Boden: Fahrbahnen mit Verkehr, Laternen, verschneite Gehwege */
function boden(x: number, z: number, d: number, setze: Setze): void {
  const ax = (((x / BLOCK + 0.5) % 1) + 1) % 1,
    az = (((z / BLOCK + 0.5) % 1) + 1) % 1;
  // Abstand zur nächsten Straßenmitte, mit Vorzeichen
  const qx = (ax < 0.5 ? ax : ax - 1) * BLOCK,
    qz = (az < 0.5 ? az : az - 1) * BLOCK;
  const laterne = (l: number, q: number): number => Math.exp(-(((((l % 19) + 19) % 19) - 9.5) ** 2 + (Math.abs(q) - 5.5) ** 2) / 16);
  const licht = Math.min(1, Math.max(laterne(z, qx), laterne(x, qz)) * 0.9 + 0.1);
  const inX = Math.abs(qx) < BAHN,
    inZ = Math.abs(qz) < BAHN;
  if (inX && inZ) return setze(licht * 0.8, d, Art.STRASSE, 0);
  if (inX || inZ) {
    const q = inX ? qx : qz,
      l = inX ? z : x;
    if (Math.abs(q) < 0.22 && ((l % 4) + 4) % 4 < 2) return setze(0.9, d, Art.STRASSE, 60);
    if (Math.abs(q) > 1 && Math.abs(q) < 3.4) return setze(licht, d, q > 0 ? Art.HIN : Art.HER, Math.floor((((l % 64) + 64) % 64) * 4));
    return setze(licht, d, Art.STRASSE, 0);
  }
  setze(0.35 + 0.65 * licht, d, Art.STRASSE, 200);
}

let himmel: Flaeche | null = null;
/** Der Blick aus dieser Höhe (Meter über der Straße) */
export function stadt(hoch: number): Flaeche {
  // (der Himmel darüber ist für alle Etagen derselbe)
  himmel ??= kloster(() => {});
  const w = RUND,
    h = STADT_AB + HOEHE;
  const d = new Uint8Array(w * h * 4);
  d.set(himmel.d);
  for (let x = 0; x < w; x++) {
    const a = ((x + 0.5) / w) * Math.PI * 2,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const kette = weg(dx, dz);
    for (let y = 0; y < HOEHE; y++) {
      const t = (y - UNTEN + 0.5) / STEIGUNG;
      const o = ((STADT_AB + y) * w + x) * 4;
      const setze: Setze = (ton, fern, art, zahl) => {
        d[o] = Math.max(0, Math.min(255, ton * 255));
        d[o + 1] = 255 * (1 - Math.exp(-fern / 520));
        d[o + 2] = art;
        d[o + 3] = Math.max(0, Math.min(255, zahl));
      };
      const grund = t < 0 ? -hoch / t : 1e9;
      let da = false;
      for (const k of kette) {
        if (k.ein > grund) break;
        const ein = hoch + t * k.ein;
        if (ein >= k.k.y0 && ein < k.k.y1) {
          fassade(k, ein, setze);
          da = true;
          break;
        }
        if (t < 0 && ein >= k.k.y1 && hoch + t * k.aus < k.k.y1) {
          const f = (k.k.y1 - hoch) / t;
          // Dächer: verschneit, am Rand die Brüstung, darauf Kästen
          const X = dx * f,
            Z = dz * f;
          const rand = Math.min(X - k.k.x0, k.k.x1 - X, Z - k.k.z0, k.k.z1 - Z) < 0.7;
          setze(k.k.was === 'haus' ? (rand ? 0.25 : zahl(Math.floor(X / 3), Math.floor(Z / 3), 31) < 0.12 ? 0.15 : 0.55 + 0.25 * zahl(Math.floor(X), Math.floor(Z), 32)) : 0.4, f, Art.DACH, 0);
          if (k.k.was === 'streife') setze(0.9, f, Math.abs(X - (k.k.x0 + k.k.x1) / 2) < 0.7 && Math.abs(Z - (k.k.z0 + k.k.z1) / 2) < 0.7 ? Art.BLAULICHT : Art.DACH, k.k.nr * 18);
          da = true;
          break;
        }
      }
      if (da) continue;
      if (grund < WEIT) boden(dx * grund, dz * grund, grund, setze);
      else if (t < 0) setze(zahl(x, y, 40) < 0.2 ? 0.6 : 0.1, 3000, Art.STRASSE, 0);
    }
  }
  return { w, h, d };
}
