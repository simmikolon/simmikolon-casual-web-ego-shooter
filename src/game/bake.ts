// Festes Licht: Leuchten, die immer gleich brennen, werden beim Laden der Karte einmal ausgerechnet statt in jedem Bild.
// Der Shader verkraftet 64 Lichter zugleich; eine Halle wie das Erdgeschoss des Turms hat zweihundert, in allen Farben –
// und wer oben auf der Treppe steht, sieht sie alle.
//
// Das Ergebnis ist ein Gitter aus halben Schritten über die ganze Karte. Jeder Punkt merkt sich für sechs Blickrichtungen
// (die sechs Flächen eines Würfels), wie viel Licht auf eine Fläche fiele, die dorthin zeigt; im Shader wird dazwischen
// überblendet. Weil hier Zeit ist, darf jedes Licht nachsehen, was ihm im Weg steht: Säulen und Möbel werfen Schatten.
//
// Von außen: bakeLights() (Arena ruft es, wenn die Karte `fixed` nennt), bakeAt() für Sprites.
import type { FixedLight } from './arena-def';
import type { Arena } from './arena';

/** Punkte je Zelle, in jeder Richtung */
const RES = 2;
/** so hell darf ein Punkt werden (im Byte steckt die Wurzel) */
export const BAKE_MAX = 3;
/** Schrittweite, mit der ein Strahl nach Hindernissen tastet (in Punkten des Gitters) */
const STEP = 0.6;

export interface Bake {
  /** Punkte nach Osten, in die Höhe (einer Blickrichtung) und nach Süden */
  w: number;
  layers: number;
  d: number;
  /** so hoch reicht das Gitter (Zellen) */
  top: number;
  /** vier Bytes je Punkt; in der Höhe liegen die sechs Blickrichtungen übereinander: +x, -x, +y, -y, +z, -z */
  data: Uint8Array;
  /** dasselbe ohne Richtung, für Sprites: drei Zahlen je Punkt */
  soft: Float32Array;
}

/** die Ergebnisse je Karte: sie ändern sich nicht, eine neue Partie lädt sie nur noch einmal */
const done = new Map<string, Bake>();

export function bakeLights(a: Arena, list: FixedLight[]): Bake {
  const key = a.def.id;
  const old = done.get(key);
  if (old) return old;
  const w = a.w * RES,
    d = a.h * RES;
  const sun = a.def.sun;
  const top = sun ? sun.top : Math.min(9, Math.max(...a.roofs(), 2));
  const layers = Math.ceil(top * RES);
  const n = w * d * layers;
  const sum = new Float32Array(n * 18);
  const soft = new Float32Array(n * 3);
  const at = (x: number, y: number, z: number): number => (z * layers + y) * w + x;
  const solid = new Uint8Array(n);
  for (let z = 0; z < d; z++) for (let y = 0; y < layers; y++) for (let x = 0; x < w; x++) solid[at(x, y, z)] = a.blocked((x + 0.5) / RES, (y + 0.5) / RES, (z + 0.5) / RES) ? 1 : 0;

  /** Freie Bahn vom Licht zum Punkt? (dicht am Licht zählt nichts: es sitzt oft selbst in einer Wand oder Decke) */
  const free = (l: FixedLight, dx: number, dy: number, dz: number, len: number): boolean => {
    const m = Math.floor((len - 0.45) * RES / STEP);
    const q = STEP / len;
    const lx = l.x * RES,
      ly = l.y * RES,
      lz = l.z * RES;
    for (let i = 2; i < m; i++) {
      const t = i * q;
      const y = Math.floor(ly - dy * t);
      if (y >= 0 && y < layers && solid[at(Math.floor(lx - dx * t), y, Math.floor(lz - dz * t))]) return false;
    }
    return true;
  };

  for (const l of list) {
    const r = l.radius,
      r2 = r * r;
    const x0 = Math.max(0, Math.floor((l.x - r) * RES)),
      x1 = Math.min(w - 1, Math.ceil((l.x + r) * RES)),
      y0 = Math.max(0, Math.floor((l.y - r) * RES)),
      y1 = Math.min(layers - 1, Math.ceil((l.y + r) * RES)),
      z0 = Math.max(0, Math.floor((l.z - r) * RES)),
      z1 = Math.min(d - 1, Math.ceil((l.z + r) * RES));
    const cone = l.cone === undefined ? 0 : Math.cos(l.cone);
    for (let z = z0; z <= z1; z++) {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const i = at(x, y, z);
          if (solid[i]) continue;
          const dx = l.x - (x + 0.5) / RES,
            dy = l.y - (y + 0.5) / RES,
            dz = l.z - (z + 0.5) / RES;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= r2) continue;
          const len = Math.sqrt(d2) + 1e-4;
          let k = 1 - d2 / r2;
          k *= k;
          if (l.dir) {
            // Strahler: außerhalb seines Kegels bleibt es dunkel, am Rand läuft er weich aus
            const c = -(dx * l.dir[0] + dy * l.dir[1] + dz * l.dir[2]) / len;
            const t = Math.min(1, Math.max(0, (c - cone) / Math.max(0.02, (1 - cone) * 0.6)));
            k *= t * t * (3 - 2 * t);
          }
          if (k < 0.004 || !free(l, dx, dy, dz, len)) continue;
          const nx = dx / len,
            ny = dy / len,
            nz = dz / len;
          // (wie im Shader: ein Fünftel kommt auch an, wo die Fläche dem Licht den Rücken kehrt)
          const face = [nx, -nx, ny, -ny, nz, -nz];
          for (let f = 0; f < 6; f++) {
            const v = k * (0.2 + 0.8 * Math.max(0, face[f]));
            sum[i * 18 + f * 3] += l.col[0] * v;
            sum[i * 18 + f * 3 + 1] += l.col[1] * v;
            sum[i * 18 + f * 3 + 2] += l.col[2] * v;
          }
          for (let c = 0; c < 3; c++) soft[i * 3 + c] += l.col[c] * k * 0.8;
        }
      }
    }
  }

  // die Sonne: aus unendlicher Ferne, von jedem Punkt aus in dieselbe Richtung – wer das Gitter verlässt, steht im Licht
  if (sun) {
    const [ux, uy, uz] = sun.dir;
    // jeder Punkt tastet mit drei Strahlen, die ein wenig auseinandergehen: so haben die Schatten einen weichen Rand
    const fan: [number, number, number][] = [
      [ux, uy, uz],
      [ux + 0.045, uy + 0.02, uz],
      [ux - 0.045, uy - 0.02, uz],
    ];
    const full = [ux, -ux, uy, -uy, uz, -uz].flatMap((f) => sun.col.map((c) => c * (0.1 + 0.9 * Math.max(0, f))));
    // Alle Punkte einer Säule sehen denselben Weg über die Karte, nur verschieden hoch: jede Säule ist darum eine Zahl, in der
    // ein Bit je Schicht sagt, ob dort etwas im Weg ist – und ein Schritt prüft die ganze Säule auf einmal (höchstens 32 Schichten)
    const wall = new Uint32Array(w * d);
    for (let z = 0; z < d; z++) for (let y = 0; y < layers; y++) for (let x = 0; x < w; x++) if (solid[at(x, y, z)]) wall[z * w + x] |= 1 << y;
    for (let z = 0; z < d; z++) {
      for (let x = 0; x < w; x++) {
        const dark = fan.map(([rx, ry, rz]) => {
          let hit = 0;
          for (let s = 1.6; ; s += 0.8) {
            const X = Math.floor(x + 0.5 + rx * s),
              Y = Math.floor(0.5 + ry * s),
              Z = Math.floor(z + 0.5 + rz * s);
            if (X < 0 || Z < 0 || X >= w || Z >= d || Y >= layers) return hit;
            hit |= wall[Z * w + X] >>> Y;
          }
        });
        for (let y = 0; y < layers; y++) {
          const i = at(x, y, z);
          if (solid[i]) continue;
          let k = 0;
          for (const hit of dark) if (!((hit >>> y) & 1)) k += 1 / fan.length;
          if (k === 0) continue;
          for (let c = 0; c < 18; c++) sum[i * 18 + c] += full[c] * k;
          for (let c = 0; c < 3; c++) soft[i * 3 + c] += sun.col[c] * k * 0.55;
        }
      }
    }
  }

  // Punkte in Wänden und Möbeln übernehmen, was daneben ankommt – sonst hätte jeder Boden an der Wand einen dunklen Saum
  const near = [1, -1, w, -w, w * layers, -w * layers];
  for (let i = 0; i < n; i++) {
    if (!solid[i]) continue;
    let m = 0;
    for (const o of near) {
      const j = i + o;
      if (j < 0 || j >= n || solid[j]) continue;
      m++;
      for (let c = 0; c < 18; c++) sum[i * 18 + c] += sum[j * 18 + c];
      for (let c = 0; c < 3; c++) soft[i * 3 + c] += soft[j * 3 + c];
    }
    if (m > 1) {
      for (let c = 0; c < 18; c++) sum[i * 18 + c] /= m;
      for (let c = 0; c < 3; c++) soft[i * 3 + c] /= m;
    }
  }

  const data = new Uint8Array(w * layers * 6 * d * 4);
  for (let z = 0; z < d; z++) {
    for (let y = 0; y < layers; y++) {
      for (let x = 0; x < w; x++) {
        const i = at(x, y, z);
        for (let f = 0; f < 6; f++) {
          const o = ((z * layers * 6 + f * layers + y) * w + x) * 4;
          for (let c = 0; c < 3; c++) data[o + c] = Math.round(255 * Math.sqrt(Math.min(1, sum[i * 18 + f * 3 + c] / BAKE_MAX)));
          data[o + 3] = 255;
        }
      }
    }
  }
  const out: Bake = { w, layers, d, top: layers / RES, data, soft };
  done.set(key, out);
  return out;
}

/** Das feste Licht an einem Punkt, ohne Richtung (Sprites): wird zu `out` addiert. */
export function bakeAt(b: Bake, x: number, y: number, z: number, out: [number, number, number], k: number): void {
  const fx = Math.min(b.w - 1.001, Math.max(0, x * RES - 0.5)),
    fz = Math.min(b.d - 1.001, Math.max(0, z * RES - 0.5));
  const yi = Math.min(b.layers - 1, Math.max(0, Math.floor(y * RES)));
  const x0 = Math.floor(fx),
    z0 = Math.floor(fz);
  const tx = fx - x0,
    tz = fz - z0;
  const i = ((z0 * b.layers + yi) * b.w + x0) * 3,
    j = i + b.w * b.layers * 3;
  for (let c = 0; c < 3; c++) {
    const p = b.soft[i + c] * (1 - tx) + b.soft[i + 3 + c] * tx,
      q = b.soft[j + c] * (1 - tx) + b.soft[j + 3 + c] * tx;
    out[c] += (p + (q - p) * tz) * k;
  }
}
