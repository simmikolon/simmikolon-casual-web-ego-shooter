// Feine Kacheln des Beinhauses, der Stein: die Quader der Grüfte und der Kirche – und das Mauerwerk, in dem Schädel, Mönche und Tote sitzen.
// Was darin steckt, zeichnen beinhaus.ts, chor.ts, siederei.ts und orgel.ts davor. Fugen, Wülste und Bänder liegen, wo sie in den groben
// Kacheln lagen (tiles/ossuar.ts), denn dort passen die Nachbarn an.
import { hex, Pix, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { cell, cloud, zig } from '../../deko/werkzeug';
import { BONE, CRYPT, TURF } from '../common';
import { T } from '../ids';
import { CHALK } from '../ossuar';
import { quaderwand, quaderwerk } from './klamm-mauern';
import { imBogen, LAEUFER, moos } from './kloster-mauern';
import { bruch, Meissel, rauschen, type Hieb, type Strich } from './meissel';
import { FEIN, dunkler, type Fein } from './werk';

const PITCH = hex('#070908');
const NACHT = [hex('#050606'), hex('#0b0d0d')];
/** So hell steht der Stein: die Grüfte dunkel, die Kirche hebt sich vom Nachthimmel ab */
export const GRUFT = 1.9,
  KIRCHE = 1.4;

/** Läuferreihen aus kleinen Quadern (32 × 16), b Punkte hoch; Wasser und Moder ziehen Fahnen darüber */
export function reihenwerk(seed: number, R: Col[], b = FEIN, o: Hieb = LAEUFER): Meissel {
  const m = new Meissel([R], FEIN, b).quader(Meissel.verband(32, 16, b), seed, o).fahnen(seed + 40, -0.6, 0, 999, 0.32);
  const fleck = rauschen(seed + 41, 6);
  return m.alle((x, y, i) => {
    if (!m.fuge[i]) m.ton[i] += fleck(x, y) > 0.66 ? 0.5 : fleck(x, y) < 0.34 ? -0.5 : 0;
  });
}

/** Halbe Quader (32 × 32) für die großen Bilder: `cols` × `rows` Kacheln, aus vier Fassungen zusammengesetzt */
export function blockwerk(seed: number, R: Col[], base: number, cols: number, rows: number): Pix {
  const F = [0, 1, 2, 3].map((k) => {
    const m = new Meissel([R]).quader(Meissel.verband(32, 32), seed + k * 50, { rau: 0.7, platten: 5, kante: 2.4, hoch: 3.4, scharten: 1.7, ton: 0.9 }).fahnen(seed + k * 50 + 3, -0.6, 0, 999, 0.3);
    m.riss(10 + k * 13, 6 + k * 7, 1.2 + k * 0.3, 22, seed + k * 50 + 7);
    return m.bild({ base });
  });
  const o = new Pix(cols * FEIN, rows * FEIN);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) o.blit(F[(x * 3 + y * 5 + ((x * y) & 1)) & 3], x * FEIN, y * FEIN);
  return o;
}

/**
 * Gewände eines Spitzbogens (Mitte cx, halbe Breite, Kämpfer bei ys, unten offen bei `unten`): Keilsteine um einen Wulst, dahinter die Kehle.
 * Gibt zurück, wie tief ein Punkt darin liegt (> 0 = im Dunkeln hinter dem Gewände)
 */
export function gewaende(m: Meissel, cx: number, half: number, ys: number, unten: number, seed: number, H: number[] = [3.4, 5.4, 6, 5.2, 3, 0.8]): (x: number, y: number) => number {
  const korn = rauschen(seed, 22);
  const breit = H.length;
  m.alle((x, y, i) => {
    if (y >= unten) return;
    const d = imBogen(x, y, cx, half, ys);
    if (d <= 0 || d > breit) return;
    const a = Math.atan2(y - ys, x - cx) / Math.PI,
      n = y < ys ? Math.floor(a * 9) : Math.floor((y - ys) / 13) + 20;
    const fuge = y < ys ? Math.abs(zig(a * 9)) > 0.9 : (y - ys) % 13 > 11.9;
    m.fuge[i] = 0;
    m.stoff[i] = 0;
    m.h[i] = H[Math.min(breit - 1, Math.floor(d))] - (fuge ? 1.9 : 0) - (korn(x, y) > 0.84 ? 1.1 : 0) - (korn(y, x) > 0.78 && d < 2 ? 1.4 : 0);
    m.ton[i] = 0.5 + (cell(n, x > cx ? 1 : 2, 0, seed) - 0.5) * 1.3;
  });
  return (x, y) => (y >= unten ? 0 : imBogen(x, y, cx, half, ys) - breit);
}

const LEER = -9;
/** Ein leeres Stück Stein, das nur dort ist, wo man es hinsetzt; `auflegen` legt es auf ein fertiges Bild */
export function werkstueck(R: Col[]): Meissel {
  const m = new Meissel([R]);
  m.h.fill(LEER);
  return m;
}
/** Legt ein Werkstück auf: was unter ihm liegt, bekommt seinen Schatten */
export function auflegen(o: Pix, m: Meissel, base = GRUFT, schatten = 4): void {
  const g = m.bild({ base, ref: 3.2 });
  const da = (x: number, y: number): boolean => y >= 0 && m.h[y * FEIN + x] > LEER / 2;
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    if (da(x, y)) {
      const i = (y * FEIN + x) * 4;
      o.d.set(g.d.subarray(i, i + 4), i);
    } else for (let k = 1; k <= schatten; k++) if (da(x, y - k)) {
      dunkler(o, x, y, 0.35 + k * 0.13);
      break;
    }
  }
}

/** Fries: ein Kranz oben, darunter zwischen zwei Wülsten das Band, in dem die Schädel stecken */
export function friesgrund(seed: number, R: Col[], base: number): Pix {
  const m = reihenwerk(seed, R);
  const korn = rauschen(seed + 5, 24),
    flach = bruch(seed + 6, 9),
    fleck = rauschen(seed + 7, 7);
  m.feld(0, 18, 64, 36, (x, y, i) => {
    m.fuge[i] = 0;
    m.h[i] = 0.5 + flach(x, y) * 0.2 - (korn(x, y) > 0.85 ? 0.8 : 0);
    m.ton[i] = 0.2 + (fleck(x, y) - 0.5) * 1.6 - (y > 40 ? 0.4 : 0);
  });
  m.profil(0, [5, 5.8, 6, 5.6, 4.6, 3, 1.4, 0.2], { ton: 0.7, seed: 51 });
  m.profil(14, [4.2, 5.6, 5.8, 4.4, 2.2, 0.6], { ton: 0.6, seed: 52 });
  m.profil(52, [4.2, 5.6, 5.8, 4.6, 2.6, 0.8], { ton: 0.6, seed: 53 });
  // aus dem Band ist es über den unteren Wulst gelaufen
  m.feld(0, 46, 64, 18, (x, y, i) => void (cloud(x / 1.7, y / 15, 0, seed + 8) > 0.6 && (m.ton[i] -= 0.9)));
  m.riss(seed % 2 ? 26 : 40, 1, 1.4, 16, seed + 9, { tief: 1.8 });
  return m.bild({ base, ref: 3.2 });
}

/** Zwei Wandfächer übereinander (oben bei 2 und bei 34), jedes in einem Rahmen; offen[k] = dahinter ist es dunkel, sonst schließt es eine Platte */
export function wandfaecher(seed: number, offen: [boolean, boolean]): Pix {
  const m = new Meissel([CRYPT]).quader(Meissel.verband(64, 32), seed, LAEUFER);
  const korn = rauschen(seed + 5, 24),
    flach = bruch(seed + 6, 6),
    fleck = rauschen(seed + 7, 7),
    kerb = rauschen(seed + 8, 14);
  for (const [k, y0] of [2, 34].entries()) {
    m.feld(2, y0, 60, 28, (x, y, i) => {
      const e = Math.min(x - 2, 62 - x, y - y0, y0 + 28 - y);
      m.fuge[i] = 0;
      m.ton[i] = 0.3 + (fleck(x, y) - 0.5) * 1.2;
      // der Rahmen: außen abgefast, bestoßen, innen eine Kehle
      if (e < 3) {
        m.h[i] = [3.6, 5.2, 4][Math.floor(e)] - (kerb(x, y) > 0.72 ? 1.8 : 0) - (korn(x, y) > 0.86 ? 0.8 : 0);
        return;
      }
      if (offen[k]) return void (m.fest[i] = NACHT[cloud(x / 5, y / 5, 0, seed) > 0.6 ? 1 : 0]);
      // die Platte sitzt in einer Fuge und ist nicht mehr ganz gerade
      m.h[i] = e < 4 ? 0.2 : 2.4 + Math.min(1, e - 4) + flach(x, y) * 0.26 + (x - 32) * 0.012 - (korn(x, y) > 0.86 ? 0.9 : 0);
      m.ton[i] = e < 4 ? -1 : 0.9 + (fleck(x, y) - 0.5) * 1.4;
    });
    if (offen[k]) continue;
    // das Kreuz neben dem Namen, tief gekerbt
    m.feld(6, y0 + 5, 13, 18, (x, y, i) => {
      const u = Math.abs(x - 12),
        v = y - y0;
      const d = Math.max(1.5 + Math.max(0, Math.abs(v - 12) - 5) * 0.2 - u + (v < 6 || v > 21.4 ? -9 : 0), 1.4 + Math.max(0, u - 3) * 0.3 - Math.abs(v - 11) + (u > 5 ? -9 : 0));
      if (d > 0) (m.h[i] -= 1.6 + Math.min(1.4, d) * 1.2), (m.ton[i] = 0.2);
    });
    m.riss(44, y0 + 4, 1.9, 24, seed + 9, { ast: 0.08 });
  }
  return m.bild({ base: GRUFT, ref: 3 });
}

/** Nische eines Mönchs, zwei Kacheln hoch: Reihen aus kleinen Quadern, darin ein hoher Spitzbogen, unten die Schwelle, auf der seine Füße hängen */
export function nische(seed: number): Pix {
  const m = reihenwerk(seed, CRYPT, FEIN * 2);
  const tief = gewaende(m, 32, 24, 30, 118, seed + 11);
  const korn = rauschen(seed + 12, 22),
    kerb = rauschen(seed + 13, 11);
  m.alle((x, y, i) => {
    const d = tief(x, y);
    if (d <= 0) return;
    // links und oben liegt der Schatten des Gewändes; hinten kaum zu sehen die Wand, an der es herabgelaufen ist
    const n = cloud(x / 5, y / 6, 0, 1301),
      lauf = cloud(x / 2, y / 30, 0, seed + 14);
    m.fest[i] = d < 2.4 || n < 0.56 ? PITCH : lauf > 0.62 ? hex('#0c0f0c') : n > 0.68 ? hex('#12130f') : hex('#0a0c0a');
  });
  m.feld(6, 118, 52, 8, (x, y, i) => {
    const e = Math.min(x - 6, 58 - x),
      k = Math.floor(y - 118);
    m.fuge[i] = 0;
    m.fest[i] = -1;
    m.h[i] = Math.min([5, 6, 6, 5.6, 4.8, 3.4, 1.6, 0][k], 2 + e * 2) - (kerb(x, y) > 0.72 ? 1.6 : 0) - (korn(x, y) > 0.86 ? 0.9 : 0);
    m.ton[i] = 0.6 - (cloud(x / 2, 3, 0, seed + 15) > 0.62 ? 0.9 : 0);
  });
  m.riss(8, 70, 1.4, 30, seed + 16);
  m.riss(59, 14, 1.7, 26, seed + 17);
  return m.bild({ base: GRUFT });
}

// ---------------------------------------------------------------- Stürze

/** Buchstaben der Inschrift als Striche in einem Feld von 6 × 10 Punkten */
const SCHRIFT: Record<string, Strich[]> = {
  A: [[0.7, 10, 3, 0], [3, 0, 5.3, 10], [1.6, 6.6, 4.4, 6.6]],
  B: [[1, 0, 1, 10], [1, 0, 4, 0.3], [4, 0.3, 4.8, 2.4], [4.8, 2.4, 4, 4.7], [1, 4.8, 4, 4.8], [4, 4.8, 5.3, 7.2], [5.3, 7.2, 4.2, 9.8], [4.2, 9.8, 1, 10]],
  C: [[5.1, 2, 3.4, 0], [3.4, 0, 1.3, 2], [1.3, 2, 0.9, 5], [0.9, 5, 1.3, 8], [1.3, 8, 3.4, 10], [3.4, 10, 5.1, 8]],
  D: [[1, 0, 1, 10], [1, 0, 3.6, 0.4], [3.6, 0.4, 5.3, 3], [5.3, 3, 5.3, 7], [5.3, 7, 3.6, 9.6], [3.6, 9.6, 1, 10]],
  E: [[1, 0, 1, 10], [1, 0, 5, 0], [1, 5, 4.2, 5], [1, 10, 5.2, 10]],
  G: [[5.1, 2, 3.4, 0], [3.4, 0, 1.3, 2], [1.3, 2, 0.9, 5], [0.9, 5, 1.4, 8.4], [1.4, 8.4, 3.4, 10], [3.4, 10, 5.1, 8.4], [5.1, 8.4, 5.1, 5.8], [5.1, 5.8, 3.4, 5.8]],
  H: [[1, 0, 1, 10], [5, 0, 5, 10], [1, 5, 5, 5]],
  I: [[3, 0, 3, 10], [1.6, 0, 4.4, 0], [1.6, 10, 4.4, 10]],
  L: [[1, 0, 1, 10], [1, 10, 5.2, 10]],
  N: [[1, 10, 1, 0], [1, 0, 5, 10], [5, 10, 5, 0]],
  O: [[3, 0, 1.2, 2], [1.2, 2, 0.8, 5], [0.8, 5, 1.2, 8], [1.2, 8, 3, 10], [3, 10, 4.8, 8], [4.8, 8, 5.2, 5], [5.2, 5, 4.8, 2], [4.8, 2, 3, 0]],
  R: [[1, 0, 1, 10], [1, 0, 4, 0.3], [4, 0.3, 4.9, 2.6], [4.9, 2.6, 4, 5], [4, 5, 1, 5], [2.8, 5, 5.3, 10]],
  S: [[5, 1.7, 3.2, 0], [3.2, 0, 1.2, 1.8], [1.2, 1.8, 1.7, 4], [1.7, 4, 4.5, 5.8], [4.5, 5.8, 4.9, 8], [4.9, 8, 3, 10], [3, 10, 0.9, 8.4]],
  T: [[3, 0, 3, 10], [0.6, 0, 5.4, 0]],
  '!': [[3, 0, 3, 6.4], [3, 9.6, 3, 10]],
};
/** Setzt eine Zeile aus Bein in den Stein; das Bein ist vergilbt, hier und da fehlt ein Splitter – lesen muss man es noch können */
function inschrift(m: Meissel, x0: number, y0: number, text: string, schritt: number, seed: number): void {
  [...text].forEach((ch, k) => {
    const Z = SCHRIFT[ch];
    if (!Z) return;
    const X = x0 + k * schritt;
    m.feld(X - 2, y0 - 2, 11, 15, (x, y, i) => {
      let d = 9;
      for (const [ax, ay, bx, by] of Z) {
        const dx = bx - ax,
          dy = by - ay,
          t = clamp(((x - X - ax) * dx + (y - y0 - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        d = Math.min(d, Math.hypot(x - X - ax - dx * t, y - y0 - ay - dy * t));
      }
      if (d < 0.98) {
        const n = cloud(x / 2.6, y / 2.6, 0, seed);
        m.fest[i] = BONE[n > 0.9 ? 1 : n > 0.76 ? 3 : n < 0.36 ? 4 : 5];
      } else if (d < 2) m.h[i] -= 2;
    });
  });
}

/**
 * Der Stein des Sturzes über einem Fallgitter, `cells` Schritte breit: oben Quader, unten zwischen zwei Leisten das Band. Mit `text` liegen links
 * und rechts des Schädels zwei Felder mit der Inschrift: vom Gewölbe aus sieht man nur die untere Hälfte, darum sitzt sie so tief
 */
export function sturzstein(cells: number, text: boolean, R: Col[], base: number): Pix {
  const W = cells * FEIN,
    C = W / 2,
    seed = text ? 10641 : 10621;
  const m = new Meissel([R], W).quader(Array.from({ length: cells }, (_, k) => ({ x: k * 64, y: 0, w: 64, h: 32 })), seed, { rau: 0.85, platten: 5, scharten: 1.7, ton: 0.8, fuge: 1.8 }).fahnen(seed + 1, -0.6, 0, 32, 0.3);
  const korn = rauschen(seed + 2, 24),
    flach = bruch(seed + 3, 9),
    fleck = rauschen(seed + 4, 7);
  for (let k = 0; k < cells; k++) m.riss(k * 64 + 14 + ((k * 23) % 36), 4, 1.3 + (k & 1) * 0.5, 24, seed + 5 + k);
  m.feld(0, 32, W, 32, (x, y, i) => {
    m.fuge[i] = 0;
    // im Band kreuzen sich Schläge des Zweispitzes, kaum noch zu sehen
    m.h[i] = 0.7 + flach(x, y) * 0.17 - (korn(x, y) > 0.86 ? 0.8 : 0) - ((x + y) % 9 < 1.2 && fleck(x, y) > 0.45 ? 0.8 : 0);
    m.ton[i] = 0.5 + (fleck(x, y) - 0.5) * 1.4;
  });
  m.profil(31, [0.2, 4.2, 5.8, 5.8, 4.6, 2.6, 0.8], { ton: 0.6, seed: 54 });
  m.profil(56, [1, 4, 5.6, 5.6, 4.4, 2.6, 1, 0.2], { ton: 0.6, seed: 55 });
  if (text) {
    for (const x0 of [2, C + 28]) m.feld(x0, 32, C - 30, 32, (x, y, i) => {
      const e = Math.min(x - x0, x0 + C - 30 - x, y - 32, 64 - y);
      // ein Rahmen, darin die Fläche, auf der geschrieben steht
      m.h[i] = e < 1 ? 3 : e < 2 ? 4.6 : e < 3 ? 1.4 : 2.6 + flach(x, y) * 0.2 - (korn(x, y) > 0.88 ? 0.8 : 0);
      m.ton[i] = e < 3 ? 0.4 : -0.5 + (fleck(x, y) - 0.5) * 1.2;
    });
    inschrift(m, 32, 36, 'HALT!', 8, seed + 11);
    inschrift(m, 5, 50, 'HIER BEGINNT', 7.7, seed + 12);
    inschrift(m, C + 40, 36, 'DAS REICH', 8, seed + 13);
    inschrift(m, C + 40, 50, 'DES TODES', 8, seed + 14);
  }
  return m.bild({ base, ref: 3.2 });
}

/** Die Schauseite, davor als flacher Pfeiler eine Rinne zwischen zwei Stäben: in ihr sitzen die Wirbel */
export function lisenengrund(seed: number): Pix {
  const m = quaderwerk(seed, CHALK);
  const korn = rauschen(seed + 21, 24),
    fleck = rauschen(seed + 22, 6),
    kerb = rauschen(seed + 23, 12);
  m.feld(18, 0, 32, 64, (x, y, i) => {
    m.fuge[i] = 0;
    if (x > 46) return void ((m.h[i] = Math.min(m.h[i], 2)), (m.ton[i] -= x > 48 ? 0.5 : 1));
    const stab = Math.min(Math.abs(x - 21.6), Math.abs(x - 42.4)),
      fuge = (y + 5) % 32 < 1.2;
    m.h[i] = stab < 3.6 ? 3.4 + Math.sqrt(1 - (stab / 3.6) ** 2) * 3.4 - (kerb(x, y) > 0.74 ? 2 : 0) : -0.6 + (cloud(x / 3, y / 9, 0, seed + 24) - 0.5);
    if (fuge) m.h[i] -= 1.6;
    if (korn(x, y) > 0.85) m.h[i] -= 0.9;
    m.ton[i] = stab < 3.6 ? 0.4 + (fleck(x, y) - 0.5) * 1.4 : -0.8;
  });
  return m.bild({ base: KIRCHE });
}

/** Blendbogen der Kirche, noch leer: gibt den Stein und was im Bogen liegt (> 0) */
export function blendnische(seed: number, innen: (x: number, y: number) => Col): [Pix, (x: number, y: number) => number] {
  const m = reihenwerk(seed, CHALK);
  const tief = gewaende(m, 32, 22, 28, 62, seed + 11, [3.6, 5.6, 6, 4.6, 1.4]);
  m.alle((x, y, i) => void (tief(x, y) > 0 && (m.fest[i] = innen(Math.floor(x), Math.floor(y)))));
  m.riss(6, 22, 1.5, 26, seed + 12);
  return [m.bild({ base: KIRCHE }), tief];
}

/** Eine Reihe kleiner Quader, schwarz vom Rauch der Kessel */
export function rauchwand(seed: number): Pix {
  const m = reihenwerk(seed, CRYPT);
  m.alle((x, y, i) => void (m.ton[i] -= 0.3 + (cloud(x / 9, y / 16, 0, seed + 31) > 0.5 ? 0.6 : 0)));
  m.fahnen(seed + 32, -0.8, 0, 999, 0.34);
  m.riss(40, 18, 1.2, 28, seed + 33);
  return m.bild({ base: GRUFT });
}

export const beinhausMauern: Fein = {
  [T.BH_STONE]: () => {
    const m = quaderwerk(10601, CRYPT, 2);
    return moos(m, m.bild({ base: GRUFT }), 10609, 0.02, 34, TURF);
  },
  [T.BH_FACE]: () => quaderwand(10711, CHALK, KIRCHE, { risse: 2 }),
};
