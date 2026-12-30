// Macht aus einer groben Kachel (32 × 32) dieselbe mit doppelt so vielen Bildpunkten: gleiche Steine, gleiche Fugen, gleiche Farben, aber
// Schrägen ohne Treppen, gebrochene Kanten, Risse als Haarlinien, Abplatzer statt Klötzchen und ein feines Korn.
//
// So kommen die vielen Mauern, Böden, Pfeiler und Decken zu ihrer feinen Fassung, ohne dass jede ein zweites Mal gezeichnet wird. Was ein Gesicht hat,
// fließt oder glüht, ist von Hand gezeichnet (die anderen Dateien hier). Benutzt wird es nur in Karten, die ganz umgestellt sind (ArenaDef.fein):
// feine neben groben Mauern sähen falsch aus.
import { Pix } from '../../../gfx/pix';
import { tileNoise } from '../common';
import { TILE } from '../ids';

const N = TILE,
  F = TILE * 2;

/** Woraus eine Kachel ist: davon hängt ab, wie sehr ihre Kanten gebrochen sind und wie rau sie ist */
export interface Stoff {
  /** so weit sind Kanten verschoben (in feinen Punkten, etwa) */
  kante: number;
  /** Korn: 0 = glatt, 1 = Stein */
  korn: number;
  /** große Flecken, heller und dunkler als der Rest */
  fleck: number;
  /** dunkle Zickzacklinien sind Risse und werden zu Haarlinien (sonst: Zeichnung, sie bleibt so breit) */
  risse: boolean;
  /** Maserung: so viel länger als breit ist das Korn; > 0 waagrecht, < 0 senkrecht */
  zug?: number;
  /** Ecken bleiben eckig: Mosaik, Gitter */
  eckig?: boolean;
  /** Buchstaben: keine Linie wird dünner */
  schrift?: boolean;
}

export const STEIN: Stoff = { kante: 1, korn: 1, fleck: 1, risse: true };
export const FELS: Stoff = { kante: 1.5, korn: 1.1, fleck: 1.1, risse: false };
export const ERDE: Stoff = { kante: 1.6, korn: 1.5, fleck: 0.7, risse: false };
/** Behauener Stein: Gesimse, Pfeiler, Fenster, Schrift. Die Linien bleiben gerade, nur hier und da ist eine angestoßen */
export const ZIER: Stoff = { kante: 0.58, korn: 0.8, fleck: 0.6, risse: false };
/** ... mit Rissen darin */
export const ZIER_ALT: Stoff = { ...ZIER, risse: true };
/** Eisen, Gold, Glas, Schliff, Tuch */
export const GLATT: Stoff = { kante: 0, korn: 0.3, fleck: 0.25, risse: false };
/** Eisen, das über Kreuz liegt */
export const GITTER: Stoff = { ...GLATT, eckig: true };
/** Stein, in den Buchstaben gehauen sind */
export const SCHRIFT: Stoff = { ...ZIER, kante: 0, eckig: true, schrift: true };
/** Steinchen in Mörtel, jedes ein wenig anders */
export const MOSAIK: Stoff = { kante: 0.7, korn: 0.9, fleck: 0.4, risse: false, eckig: true };
export const HOLZ: Stoff = { kante: 0.3, korn: 1, fleck: 0.5, risse: false, zug: 5 };
export const HOLZ_HOCH: Stoff = { ...HOLZ, zug: -5 };

/** Ein Feld aus weichem Rauschen, das in beide Richtungen kachelt: nx × ny Buckel */
const feld = (seed: number, nx: number, ny = nx): Float32Array => {
  const n = tileNoise(seed, nx, ny);
  const o = new Float32Array(F * F);
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) o[y * F + x] = n((x + 0.5) / F, (y + 0.5) / F);
  return o;
};
interface Felder {
  wx: Float32Array;
  wy: Float32Array;
  bruch: Float32Array;
  matt: Float32Array;
  fleck: Float32Array;
  wo: Float32Array;
  korn: Float32Array;
  quer: Float32Array;
  hoch: Float32Array;
}
let felder: Felder | null = null;
// Alle Kacheln teilen sich diese Felder. Verschoben wird jede Kante am selben Ort gleich, darum passen Fugen auch zwischen verschiedenen Kacheln.
const alle = (): Felder =>
  (felder ??= { wx: feld(7001, 13), wy: feld(7002, 13), bruch: feld(7003, 24), matt: feld(7009, 10), fleck: feld(7004, 6), wo: feld(7005, 3), korn: feld(7006, 30), quer: feld(7007, 7, 32), hoch: feld(7008, 32, 7) });

const m = N - 1,
  M = F - 1;

/** Die feine Fassung einer groben Kachel (RGBA, 32 × 32). seed = ihre Nummer: so liegen Flecken und Korn überall woanders */
export function verfeinern(src: Uint8Array, stoff: Stoff, seed: number): Pix {
  const { wx, wy, bruch, matt, fleck, wo, korn, quer, hoch } = alle();
  // ---- Farben der Kachel, dazu zu jeder die nächsthellere und nächstdunklere
  const px = new Uint32Array(src.buffer, src.byteOffset, N * N);
  const nr = new Map<number, number>();
  const col: number[] = [];
  const C = new Int16Array(N * N);
  for (let i = 0; i < N * N; i++) {
    let k = nr.get(px[i]);
    if (k === undefined) nr.set(px[i], (k = col.push(px[i]) - 1));
    C[i] = k;
  }
  const grob = col.length;
  const R = (c: number): number => col[c] & 255,
    G = (c: number): number => (col[c] >> 8) & 255,
    B = (c: number): number => (col[c] >> 16) & 255,
    A = (c: number): number => col[c] >>> 24;
  const L: number[] = col.map((_, c) => R(c) * 0.3 + G(c) * 0.59 + B(c) * 0.11);
  /** leuchtet (oder ist ein Loch): dort bleibt alles, wie es ist */
  const licht = col.map((_, c) => A(c) < 200);
  const nachbar = (c: number, s: number): number => {
    if (licht[c]) return c;
    let best = -1,
      cost = 34;
    for (let d = 0; d < grob; d++) {
      const l = (L[d] - L[c]) * s;
      if (licht[d] || A(d) !== A(c) || l < 3 || l > 46) continue;
      const a = L[c] + 12,
        b = L[d] + 12;
      const q = l * 0.6 + 50 * (Math.abs(R(c) / a - R(d) / b) + Math.abs(G(c) / a - G(d) / b) + Math.abs(B(c) / a - B(d) / b));
      if (q < cost) {
        cost = q;
        best = d;
      }
    }
    if (best >= 0) return best;
    const f = s > 0 ? 1.2 : 0.8,
      e = s > 0 ? 3 : 0;
    const v = (q: number): number => Math.min(255, Math.round(q * f + e));
    const k = ((A(c) << 24) | (v(B(c)) << 16) | (v(G(c)) << 8) | v(R(c))) >>> 0;
    L.push(v(R(c)) * 0.3 + v(G(c)) * 0.59 + v(B(c)) * 0.11);
    licht.push(false);
    return col.push(k) - 1;
  };
  const up: number[] = [],
    down: number[] = [];
  for (let c = 0; c < grob; c++) {
    up[c] = nachbar(c, 1);
    down[c] = nachbar(c, -1);
  }
  const heller = (c: number): number => up[c] ?? c,
    dunkler = (c: number): number => down[c] ?? c;
  const at = (x: number, y: number): number => C[(y & m) * N + (x & m)];

  // ---- einzelne Punkte und Risse herausnehmen: sie werden am Schluss fein wieder gesetzt
  const K = C.slice();
  const punkte: [number, number, number, number][] = [];
  const riss = new Uint8Array(N * N);
  const tiefste = Math.min(...L.filter((_, c) => !licht[c]));
  const lauf = (x: number, y: number, dx: number, dy: number, c: number): number => {
    let n = 1;
    for (const s of [1, -1]) for (let k = 1; k < 8 && L[at(x + dx * k * s, y + dy * k * s)] <= L[c] + 2; k++) n++;
    return n;
  };
  // Schachbrett aus zwei Farben: ein Zwischenton. Er bleibt einer, nur mit kleineren Feldern. Es zählt nur als Fläche; wo sich in einem Zeichen
  // oder einer Ader zufällig ein paar Punkte abwechseln, sind sie Zeichnung.
  const partner = new Int16Array(N * N).fill(-1);
  const kern = new Map<number, number>();
  const paar = (c: number, d: number): number => Math.min(c, d) * 4096 + Math.max(c, d);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = at(x, y);
    let sides = 0;
    // je Seite: wechseln sich dort drei mal zwei Felder ab?
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const d = at(x + i, y + j);
      if (d === c || at(x + j, y + i) !== d || at(x - j, y - i) !== d || at(x + i + j, y + j + i) !== c || at(x + i - j, y + j - i) !== c) continue;
      partner[y * N + x] = d;
      sides++;
    }
    if (sides === 4) kern.set(paar(c, partner[y * N + x]), (kern.get(paar(c, partner[y * N + x])) ?? 0) + 1);
  }
  /** die andere Farbe des Schachbretts, zu dem dieser Punkt gehört, sonst -1 */
  const muster = (x: number, y: number): number => {
    const d = partner[y * N + x];
    return d >= 0 && (kern.get(paar(at(x, y), d)) ?? 0) >= 4 ? d : -1;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = at(x, y);
    if (licht[c]) continue;
    const q = [at(x, y - 1), at(x + 1, y), at(x, y + 1), at(x - 1, y)];
    if (muster(x, y) >= 0) continue;
    // (eine schräge Linie aus einzelnen Punkten ist Zeichnung, außer auf rauem Stein)
    const schraeg = stoff.kante < 0.8 && (at(x + 1, y + 1) === c || at(x - 1, y - 1) === c || at(x + 1, y - 1) === c || at(x - 1, y + 1) === c);
    if (!q.includes(c) && !schraeg) {
      const b = q.find((v) => q.filter((w) => w === v).length >= 3);
      if (b !== undefined && !licht[b] && Math.abs(L[b] - L[c]) < 50) {
        K[y * N + x] = b;
        punkte.push([x, y, c, b]);
        continue;
      }
    }
    if (stoff.risse) {
      const hell = q.filter((v) => L[v] > L[c] + 5).length;
      if (hell >= 2 && L[c] <= tiefste + 5 && lauf(x, y, 1, 0, c) < 5 && lauf(x, y, 0, 1, c) < 6 && lauf(x, y, 1, 1, c) < 6 && lauf(x, y, 1, -1, c) < 6) {
        const b = q.filter((v) => L[v] > L[c] + 5).sort((v, w) => q.filter((u) => u === w).length - q.filter((u) => u === v).length)[0];
        if (!licht[b]) {
          riss[y * N + x] = 1;
          K[y * N + x] = b;
        }
      }
    }
  }
  const at2 = (x: number, y: number): number => K[(y & m) * N + (x & m)];

  // ---- verdoppeln; wo zwei gleiche Nachbarn über Eck liegen, wird die Ecke rund (Scale2x)
  const E = new Int16Array(F * F);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = at2(x, y),
      a = at2(x, y - 1),
      b = at2(x + 1, y),
      c = at2(x - 1, y),
      d = at2(x, y + 1);
    let e0 = p,
      e1 = p,
      e2 = p,
      e3 = p;
    const z = muster(x, y);
    if (z >= 0) {
      const i = y * 2 * F + x * 2,
        q = (x + y) & 1 ? p : z,
        r = (x + y) & 1 ? z : p;
      E[i] = E[i + F + 1] = q;
      E[i + 1] = E[i + F] = r;
      continue;
    }
    if (!stoff.eckig) {
      if (c === a && c !== d && a !== b) e0 = a;
      if (a === b && a !== c && b !== d) e1 = b;
      if (d === c && d !== b && c !== a) e2 = c;
      if (b === d && b !== a && d !== c) e3 = d;
    }
    // Kanten im Licht sind nur einen Punkt breit, der zweite gehört schon halb zur Fläche dahinter; im Schatten ebenso
    if (!licht[p] && !stoff.schrift) {
      const n = matt[((y * 2 + 9) & M) * F + ((x * 2 + 5) & M)];
      if (!licht[d] && !licht[a] && L[a] < L[d] - 4 && L[p] > L[d] + 4 && n > 0.3) {
        e2 = d;
        e3 = d;
      }
      if (!licht[b] && !licht[c] && L[c] < L[b] - 4 && L[p] > L[b] + 4 && n < 0.7) {
        e1 = b;
        e3 = b;
      }
      if (!licht[a] && !licht[d] && L[d] < L[p] - 4 && L[p] < L[a] - 4 && n > 0.5) {
        e0 = a;
        e1 = a;
      }
      if (!licht[b] && !licht[c] && L[b] < L[p] - 4 && L[p] < L[c] - 4 && n < 0.5) {
        e0 = c;
        e2 = c;
      }
    }
    const i = y * 2 * F + x * 2;
    E[i] = e0;
    E[i + 1] = e1;
    E[i + F] = e2;
    E[i + F + 1] = e3;
  }

  // ---- Kanten brechen, Flecken, Korn
  const out = new Pix(F, F);
  const O = new Int16Array(F * F);
  const ox = (seed * 23) & M,
    oy = (seed * 41) & M;
  const zug = stoff.zug ? (stoff.zug > 0 ? quer : hoch) : korn;
  const amp = stoff.kante * 2.1;
  const clamp = (v: number): number => (v < 0 ? 0 : v > M ? M : v);
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const i = y * F + x;
    let c = E[i];
    if (amp && !licht[c]) {
      const X = x + Math.round((wx[i] - 0.5) * amp),
        Y = y + Math.round((wy[i] - 0.5) * amp);
      // nicht über den Rand: daneben liegt oft eine andere Kachel
      const d = E[clamp(Y) * F + clamp(X)];
      if (!licht[d]) c = d;
    }
    if (licht[c]) {
      O[i] = c;
      continue;
    }
    const j = ((y + oy) & M) * F + ((x + ox) & M);
    const g = zug[j],
      f = fleck[j] + (bruch[j] - 0.5) * 0.22;
    const tief = L[down[c] ?? c] < 9 && L[c] < 26;
    let s = 0;
    // am Rand eines Steins liegt schon Licht oder Schatten: dort kein Fleck und kein Korn
    const rand = E[((y + 1) & M) * F + x] !== c || E[((y - 1) & M) * F + x] !== c || E[y * F + ((x + 1) & M)] !== c || E[y * F + ((x - 1) & M)] !== c;
    if (!rand) {
      // (ein Fleck, der viel heller ist als sein Stein, sähe aus wie ein Lichtkegel)
      if (stoff.fleck && wo[j] > 0.42) s = f > 0.76 - stoff.fleck * 0.06 && L[up[c]] - L[c] < 24 && (up[c] < grob || L[c] < 60) ? 1 : f < 0.22 + stoff.fleck * 0.06 ? -1 : 0;
      if (g > 0.95 - stoff.korn * 0.1) s = -1;
      else if (g < 0.04 + stoff.korn * 0.07) s = s < 0 ? 0 : 1;
    }
    // Fugen und Höhlen bleiben ruhig
    if (tief) s = !rand && g < 0.08 ? 1 : 0;
    O[i] = s > 0 ? heller(c) : s < 0 ? dunkler(c) : c;
  }

  // ---- Abplatzer: ein dunkler Punkt ist ein Loch mit heller Lippe, ein heller ein Splitter
  const setz = (x: number, y: number, c: number): void => void (O[(y & M) * F + (x & M)] = c);
  const frei = (x: number, y: number): boolean => !licht[O[(y & M) * F + (x & M)]];
  for (const [x, y, c, b] of punkte) {
    const h = bruch[((y * 7 + 3) & M) * F + ((x * 5 + 1) & M)];
    const X = x * 2 + (h > 0.5 ? 1 : 0),
      Y = y * 2 + ((h * 7) % 1 > 0.5 ? 1 : 0);
    setz(X, Y, c);
    if ((h * 13) % 1 > 0.45) setz(X + ((h * 29) % 1 > 0.5 ? 1 : -1), Y, c);
    if ((h * 17) % 1 > 0.6) setz(X, Y + 1, c);
    else if (L[c] < L[b] && frei(X + 1, Y + 1)) setz(X + 1, Y + 1, heller(b));
  }
  // ---- Risse: von Punkt zu Punkt eine Haarlinie, rechts unten fängt ihr Rand das Licht
  if (stoff.risse) {
    const linie: [number, number, number][] = [];
    const ort = (x: number, y: number): [number, number] => {
      const h = bruch[((y * 11) & M) * F + ((x * 3) & M)];
      return [x * 2 + (h > 0.5 ? 1 : 0), y * 2 + ((h * 9) % 1 > 0.5 ? 1 : 0)];
    };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!riss[y * N + x]) continue;
      const c = at(x, y),
        [X, Y] = ort(x, y);
      linie.push([X, Y, c]);
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        const u = x + dx,
          v = y + dy;
        // Anschluss an den nächsten Riss oder an eine Fuge
        const weiter = riss[(v & m) * N + (u & m)] || L[at(u, v)] <= L[c] + 2;
        if (!weiter || (dx && dy && (riss[(y & m) * N + (u & m)] || riss[(v & m) * N + (x & m)]))) continue;
        const [q, r] = ort(u, v),
          n = Math.max(Math.abs(q - X), Math.abs(r - Y));
        for (let k = 1; k < n; k++) linie.push([Math.round(X + ((q - X) * k) / n), Math.round(Y + ((r - Y) * k) / n), c]);
      }
    }
    for (const [x, y] of linie) if (frei(x + 1, y + 1)) setz(x + 1, y + 1, heller(E[((y + 1) & M) * F + ((x + 1) & M)]));
    for (const [x, y, c] of linie) setz(x, y, c);
  }
  const to = new Uint32Array(out.d.buffer);
  for (let i = 0; i < F * F; i++) to[i] = col[O[i]];
  return out;
}
