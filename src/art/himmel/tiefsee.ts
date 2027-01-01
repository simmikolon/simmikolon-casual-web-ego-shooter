// Hinter den Scheiben des Aquariums (Corvin Tower, Etage 19) liegt keine Stadt, sondern Wasser, und es reicht weiter hinunter, als der Turm hoch ist.
// Zeile 0 ist hier der unterste Rand, nicht der Horizont. Unten im Bild der Grund rundum: eine versunkene Stadt, in der noch Licht brennt; darüber
// das Tier, gestreckt gezeichnet, den Kopf rechts – wie es schwimmt und wohin, macht der Shader (gfx/himmel/tiefsee.ts).
//
// r = Helligkeit, g = Ferne (Grund) bzw. was von selbst leuchtet (Tier), b = Art, a = gedeckt.
import { mulberry32 } from '../../core/util';
import { type Flaeche, lagen, RUND } from './feld';

/** So hoch ist der Streifen mit dem Grund; darüber liegt das Tier, so lang und so hoch */
export const GRUND = 120,
  LANG = 620,
  DICK = 150;

export function tiefsee(): Flaeche {
  const w = RUND,
    h = GRUND + DICK,
    d = new Uint8Array(w * h * 4);
  const rng = mulberry32(1919);
  const set = (x: number, y: number, r: number, g: number, b: number, a = 255): void => {
    x = ((Math.round(x) % w) + w) % w;
    y = Math.round(y);
    if (y < 0 || y >= h) return;
    d.set([Math.max(0, Math.min(255, r)), g, b, a], (y * w + x) * 4);
  };
  // ---- Der Grund: drei Reihen Türme, die hintersten zuerst
  for (let reihe = 0; reihe < 3; reihe++) {
    const fern = [190, 120, 40][reihe];
    for (let x = 0; x < w; x++) {
      const top = [52, 34, 16][reihe] + lagen(x / w, reihe * 7.3, 24, 4, 40 + reihe) * [26, 26, 30][reihe];
      for (let y = 0; y < top; y++) set(x, y, 40 + (top - y < 2 ? 70 : 0), fern, 1);
    }
    for (let n = 0; n < [46, 30, 15][reihe]; n++) {
      const x0 = rng() * w,
        b = [10, 15, 24][reihe] * (0.7 + rng() * 0.8),
        top = [66, 58, 46][reihe] + rng() * [44, 46, 44][reihe],
        schief = (rng() - 0.5) * 0.24;
      for (let y = 0; y < top; y++) for (let x = 0; x < b; x++) {
        // (oben abgebrochen)
        if (y > top - 5 - lagen((x0 + x) / w, 3, 400, 2, 77) * 12) continue;
        const X = x0 + x + schief * y;
        const fenster = x > 1 && x < b - 2 && x % 4 > 1 && y % 6 > 2;
        const an = fenster && Math.sin(Math.floor(x / 4) * 91.7 + Math.floor(y / 6) * 47.3 + n * 13.1) > 0.93;
        set(X, y, an ? 255 : x < 2 ? 130 : fenster ? 14 : 62 + ((x * 3 + y) % 5) * 5, fern, an ? 2 : 1);
      }
    }
  }
  // ---- Das Tier: Kopf bei x = LANG, es schwimmt nach rechts
  const A = GRUND + DICK * 0.5;
  const halb = (u: number): number => {
    // (u = 0 Schwanz … 1 Maul)
    const leib = Math.sin(Math.min(1, u * 1.12) * Math.PI * 0.62) ** 1.5;
    return 3 + leib * 45 * (u > 0.84 ? Math.sqrt(1 - ((u - 0.84) / 0.165) ** 2) : 1);
  };
  for (let x = 24; x < LANG; x++) {
    const u = x / LANG,
      b = halb(u);
    for (let y = -b; y <= b; y++) {
      const k = y / b;
      const falte = Math.sin(x * 0.09 + k * 3) * 10 + (lagen(u, k * 3 + 4, 60, 3, 91) - 0.5) * 80;
      // der Rücken liegt im Dunkeln, unten fängt er Licht aus der Tiefe; das Maul ist ein Schnitt bis weit hinter das Auge
      const maul = u > 0.8 && Math.abs(y + 8 + (1 - u) * 46) < 2.2 + (u - 0.8) * 14;
      const rand = 1 - Math.abs(k) < 0.07;
      set(x, A + y, maul ? 6 : rand ? 150 : 58 + falte * 1.25 + (lagen(u, k * 2, 14, 2, 93) - 0.5) * 70 + (k > 0.4 ? 26 : 0) - (k < -0.5 ? 20 : 0), 0, 3);
      if (maul && Math.floor(x) % 7 < 3 && y < -8 - (1 - u) * 46 + 1) set(x, A + y, 210, 0, 3);
    }
  }
  // Flossen: eine hinten, zwei am Bauch, ein zerschlissener Kamm
  for (let k = 0; k < 60; k++) for (let q = 0; q < 2; q++) {
    const l = 62 - k * 0.5;
    for (let i = 0; i < 7; i++) set(66 - l * 0.9 + i, A + (q ? 1 : -1) * (4 + l * (0.5 + 0.35 * Math.sin(k * 0.4))) * (k / 60), 58 + (k % 9 < 2 ? 50 : 0), 0, 3);
  }
  for (const [x0, l, s] of [[430, 70, -1], [300, 44, -1]]) for (let k = 0; k < l; k++) for (let i = 0; i < 26 * (1 - k / l) + 3; i++) set(x0 - k * 0.9 + i, A + s * (halb(x0 / LANG) * 0.7 + k * 0.62), 44 + (i % 6 < 2 ? 40 : 0), 0, 3);
  for (let x = 150; x < 520; x++) {
    const z = halb(x / LANG),
      l = (8 + 12 * Math.abs(Math.sin(x * 0.11))) * Math.sin(((x - 150) / 370) * Math.PI);
    for (let y = 0; y < l; y++) if ((x + y) % 5) set(x - y * 0.5, A + z + y, 50, 0, 3);
  }
  // Was leuchtet: Flecken an der Flanke, in zwei Reihen – und das Auge
  for (let x = 90; x < 540; x += 15) {
    const z = halb(x / LANG);
    for (const [q, r] of [[0.12, 2.6], [-0.42, 1.6]]) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j) <= r) set(x + i, A + q * z + j, 255 - Math.hypot(i, j) * 40, 60 + ((x * 7) % 120), 4);
  }
  for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) {
    const r = Math.hypot(i, j);
    if (r > 12.5) continue;
    set(LANG * 0.865 + i, A + 15 + j, r > 11 ? 20 : Math.abs(i) < 2.2 - Math.abs(j) * 0.1 && r < 10 ? 0 : 255 - r * 9, 0, r > 11 ? 3 : 5);
  }
  // Narben, und ein Haken steckt noch
  for (const [x, y, l] of [[470, 22, 40], [360, -12, 54], [488, -2, 26]]) for (let i = 0; i < l; i++) set(x + i, A + y - i * 0.34, 176, 0, 3), set(x + i, A + y - i * 0.34 - 1, 20, 0, 3);
  return { w, h, d };
}
