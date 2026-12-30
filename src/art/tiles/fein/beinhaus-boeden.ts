// Feine Kacheln des Beinhauses, worauf man geht: Gruftplatten mit Knochensplittern, die Pfützen im Altarhof, Graberde, Grabplatten, der Schiefer
// des Chors mit seinen Einlagen aus Bein, das Totenwasser und die Freitreppe. Was in der Erde und im Wasser liegt, legt boden.ts darauf.
import { emi, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { cell, cloud, zig } from '../../deko/werkzeug';
import { TURF } from '../common';
import { POLISHED, T, WET } from '../ids';
import { CHALK, OLD } from '../ossuar';
import { FLIESE, moosboden, splitter } from './klamm-boeden';
import { belag, einmal, pfuetze } from './kloster-boeden';
import { spiegel, stirn, stufe } from './krypta-boeden';
import { platte } from './krypta-pfeiler';
import { Meissel, rauschen } from './meissel';
import { FEIN, type Fein } from './werk';

const JET = ramp('#05080a', '#090e11', '#10181c', '#1a262b', '#2a3b41', '#48606a');
const SOIL = ramp('#0a0908', '#141110', '#201b17', '#2e2720', '#40372c', '#574b3c');
const TIEFE = ramp('#020405', '#04090b', '#071013', '#0b181c', '#122529', '#1d383c');
const LILA = ['#4a2290', '#7d43d0', '#b56bff', '#e6c8ff'].map((c) => emi(c));

// ---------------------------------------------------------------- Platten und Pfützen

/** Gruftplatten: abgetreten, gesprungen, und immer liegen Splitter darin */
const platten = einmal((k: number) => splitter(belag(1 + k, FLIESE, 10801 + k * 40, { base: 2.55, risse: 2, tief: 1.6 }), 10961 + k, [4, 6, 9, 5][k]));

// ---------------------------------------------------------------- Graberde

/** Die Erde des Gartens, von totem Moos überwachsen; viel = wie weit */
export const gartenerde = (seed: number, viel: number): Pix => moosboden(seed, viel, 5 + Math.round(viel * 14), null, { boden: SOIL, moos: TURF, erde: true, base: 2.05 });

// ---------------------------------------------------------------- Grabplatten

/**
 * Eine Grabplatte im Boden, von Schritten blank gelaufen: eine Rille läuft mit dem Rand, eine Ecke ist abgebrochen. `tief` sagt, wie tief der
 * Stein bei (x, y) ausgehauen ist (0..1); stellenweise ist kaum noch etwas davon da
 */
export function grabplatte(seed: number, tief: (x: number, y: number) => number = () => 0): Pix {
  const m = new Meissel([CHALK]).quader([{ x: 0, y: 0, w: 64, h: 64 }], seed, { rau: 0.5, platten: 5, kante: 2.4, ton: 0, scharten: 3.4, fuge: 1.8, hoch: 3.2 });
  const blank = rauschen(seed + 5, 4),
    korn = rauschen(seed + 6, 26),
    kerb = rauschen(seed + 7, 12);
  m.riss(seed % 2 ? 58 : 5, seed % 2 ? 20 : 26, seed % 2 ? 1.9 : 1.2, 34, seed + 8, { tief: 1.7, ast: 0.08 });
  m.alle((x, y, i) => {
    const d = Math.min(x, y, 64 - x, 64 - y);
    // die Rille am Rand, an manchen Stellen ausgetreten
    if (Math.abs(d - 7) < 1.1 && kerb(x, y) < 0.7) (m.h[i] -= 1.9), (m.ton[i] -= 0.3);
    if (d > 9 && blank(x, y) > 0.58) m.ton[i] += 0.5;
    if (blank(y, x) < 0.36) m.ton[i] -= 0.5;
    if (korn(x, y) > 0.88) m.h[i] -= 0.9;
    const t = d > 8 ? tief(x, y) : 0;
    if (t <= 0) return;
    const k = t * (cloud(x / 9, y / 9, 0, seed + 9) > 0.68 ? 0.45 : 1);
    m.h[i] -= k * (y > 42 ? 1.9 : 3.2) + (korn(y, x) - 0.5) * 0.8;
    // im Grund steht Schmutz
    m.ton[i] -= k * 0.7;
  });
  return m.bild({ base: 2.2 });
}

// ---------------------------------------------------------------- Der Chor

/** Eine Platte aus schwarzem Schiefer: blättrig gebrochen, dann poliert; `mitte` = Ton ihrer Fläche */
function schiefer(seed: number, rampen: Col[][] = [JET]): Meissel {
  const m = new Meissel(rampen);
  const zug = rauschen(seed, 3),
    blatt = rauschen(seed + 1, 5, 9),
    ader = rauschen(seed + 2, 4),
    wolke = rauschen(seed + 3, 4),
    korn = rauschen(seed + 4, 28);
  m.alle((x, y, i) => {
    const X = x + (zug(x, y) - 0.5) * 20,
      Y = y + (zug(y, x) - 0.5) * 20;
    const e = Math.min(x, y, FEIN - x, FEIN - y);
    // die Blätter des Schiefers: jede Lage liegt eine Spur tiefer als die vorige
    const l = blatt(X, Y) * 4.4,
      k = Math.floor(l);
    m.h[i] = e < 0.9 ? 0.6 : e < 1.9 ? 2.5 : 3 + (k & 1) * 0.25;
    let t = (wolke(X, Y) - 0.5) * 1.6 + (k - 2) * 0.28;
    // wo eine Lage endet, fängt die Kante Licht
    if (l - k < 0.07 && korn(x, y) > 0.34) t += 1;
    // helle Adern aus Quarz, die abreißen
    const n = Math.abs(ader(Y, X) - 0.5);
    if (n < 0.012 + (korn(x, y) - 0.5) * 0.014) t += 1.9;
    else if (n < 0.045) t += 0.4;
    m.ton[i] = t;
  });
  m.riss(seed % 2 ? 7 : 55, 9, seed % 2 ? 0.9 : 2.2, 30, seed + 5, { tief: 1.4 });
  return m;
}
const chorbild = (m: Meissel): Pix => spiegel(m.bild({ base: 1.6, k: 0.9, schatten: 0.4 }), POLISHED);
export const chorplatte = (seed: number): Pix => chorbild(schiefer(seed));

/** Läufer im Chor, in den Schiefer eingelegt: außen ein Rückgrat zwischen zwei Leisten aus Bein, innen Rauten aus Rippen; seite: -1 = linke Hälfte, 1 = rechte */
function laeufer(seite: number): Pix {
  const m = schiefer(10981 + seite, [JET, OLD]);
  const korn = rauschen(10985, 26),
    alt = rauschen(10986, 6);
  /** Bein: Höhe, Ton */
  const bein = (i: number, x: number, y: number, h: number, t: number): void => {
    m.stoff[i] = 1;
    m.fuge[i] = 0;
    m.h[i] = h - (korn(x, y) > 0.86 ? 0.8 : 0);
    m.ton[i] = 1.4 + t + (alt(x, y) - 0.5) * 1.6;
  };
  const rand = (i: number): void => void ((m.h[i] = Math.min(m.h[i], 0.6)), (m.ton[i] = -1));
  m.alle((x, y, i) => {
    const e = seite < 0 ? x : FEIN - x;
    // zwei Leisten aus Schienbeinen, alle halbe Elle stoßen zwei aneinander
    for (const [a, v] of [[7, 0], [23.4, 11]]) {
      const d = Math.abs(e - a),
        s = Math.abs(((y + v) % 32) - 16);
      if (d < 1.7 + (s < 3.4 ? 0.5 : 0) && s > 0.6) return bein(i, x, y, 3.6 + (1.7 - d) * 0.5, s < 3.4 ? 0.4 : 0);
      if (d < 3) return rand(i);
    }
    if (e > 8 && e < 23) {
      // Wirbel an Wirbel: der Körper in der Mitte eingezogen, oben und unten seine Lippen, seitlich die Fortsätze; dazwischen ist es schwarz
      const u = Math.abs(e - 15.2),
        k = Math.floor(y / 16),
        v = Math.abs(y - k * 16 - 8);
      const koerper = v < 6 && u < 3 + (v / 6) ** 2 * 1.7,
        ast = u < 6.8 && Math.abs(y - k * 16 - 7.4 + u * 0.22) < 1.9 - (u > 5 ? 0.4 : 0);
      if (koerper || ast) return bein(i, x, y, koerper ? 3 + (v > 4.4 ? 1.4 : 0) + (u < 0.9 ? 0.9 : 0) : 2.8, (cell(k, 2, seite + 1, 10987) - 0.5) * 1.4 - (koerper ? 0 : 0.5));
      if (u < 7.4) rand(i);
      return;
    }
    if (e < 26) return;
    // Rauten, von beiden Hälften zusammen gebildet: ihr Rand aus Rippen, in der Mitte eine Scheibe Bein
    const d = FEIN - e + Math.abs(y - 32),
      l = (FEIN - e - Math.abs(y - 32)) * 0.5;
    const stoss = Math.abs(zig((l + 32) / 8)) > 0.93;
    if (Math.abs(d - 30) < 2.3 && !stoss) return bein(i, x, y, 3.2 + (2.3 - Math.abs(d - 30)) * 0.3, -1);
    if (Math.abs(d - 30) < 3.6) return rand(i);
    const r = Math.hypot(FEIN - e, y - 32);
    if (r < 7) {
      const riss = Math.abs(y - 32 - (FEIN - e) * 0.8) < 0.7 && r > 4 && y > 32 && seite > 0;
      // durchgesägt: außen dicht, innen schwammig, in der Mitte leer
      if (r < 1.9 || riss) return rand(i);
      return bein(i, x, y, r > 4.4 ? 4.2 : 2.6 + korn(x, y) * 1.6, r > 4.4 ? 0.7 : korn(y, x) > 0.5 ? -0.4 : -1.6);
    }
    if (r < 8.4) rand(i);
  });
  return spiegel(m.bild({ base: 1.5, k: 1, schatten: 0.4 }), POLISHED);
}

/** Der alte Kreis im Altarhof: in den Schiefer gehauene Rinnen, auf deren Grund es violett steht */
function runenplatte(): Pix {
  const m = schiefer(10991);
  const korn = rauschen(10995, 16);
  m.alle((x, y, i) => {
    const X = Math.abs(x - 32),
      Y = Math.abs(y - 32),
      d = X + Y + (korn(x, y) - 0.5) * 0.9;
    const ring = Math.abs(d - 24.6),
      innen = Math.min(X, Y) > 3 ? Math.abs(d - 12.6) : 9;
    // Rinne, daneben ein stehengebliebener Grat
    if (ring < 3.2 || innen < 2.4 || d < 8.2) (m.h[i] = -0.4), (m.ton[i] = -0.6);
    else if (ring < 4.4) (m.h[i] = 3.8), (m.ton[i] = 0.4);
    const g = (korn(y, x) - 0.5) * 1.4;
    if (ring < 1.7) m.fest[i] = LILA[clamp(Math.floor(2.8 - ring * 0.9 + g), 0, 2)];
    else if (innen < 1.1) m.fest[i] = LILA[clamp(Math.floor(1.4 - innen * 0.5 + g), 0, 1)];
    else if (d < 6.2) m.fest[i] = LILA[clamp(Math.floor(3.8 - d * 0.44), 1, 3)];
  });
  return chorbild(m);
}

// ---------------------------------------------------------------- Totenwasser

/** Handbreit Wasser über schwarzem Grund: Schlick in Schwaden, darauf ein fettiger Film, der in Fäden zieht */
export const totenwasser = einmal((_k: 0) => {
  const o = new Pix(FEIN, FEIN);
  const zug = rauschen(11001, 3),
    dreh = rauschen(11002, 5),
    schlick = rauschen(11003, 4),
    fein = rauschen(11004, 13),
    film = rauschen(11005, 6),
    korn = rauschen(11006, 30);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const X = x + (zug(x, y) - 0.5) * 17 + (dreh(y, x) - 0.5) * 12,
      Y = y + (zug(y, x) - 0.5) * 17 + (dreh(x, y) - 0.5) * 12;
    let t = 1.75 + (schlick(X, Y) - 0.5) * 2.4 + (fein(X, Y) - 0.5) * 1.1;
    // der Film: schmale Fäden, dicht beieinander, die abreißen
    const f = film(X, Y) * 5,
      a = Math.abs(f - Math.round(f));
    if (a < 0.045 && fein(y, x) > 0.42) t += 1.7;
    else if (a < 0.1) t += 0.5;
    if (korn(x, y) > 0.93) t += 1;
    o.set(x, y, TIEFE[clamp(Math.floor(t), 0, 5)]);
  }
  return spiegel(o, WET);
});

// ---------------------------------------------------------------- Treppe und Deckplatten

/** Deckplatte aus Kalkstein: Mauerkronen, Podeste, Schwellen */
const deckplatte = (): Pix => platte(11021, CHALK, { base: 2.5, risse: [[12, 60, -1.1, 36], [50, 4, 1.9, 22]] });

const reihe = (von: number, n: number, f: (k: number) => Pix, ab = 0): Fein => Object.fromEntries(Array.from({ length: n }, (_, k) => [von + k + ab, () => f(k + ab)]));

export const beinhausBoeden: Fein = {
  ...reihe(T.BH_FLAG0, 4, platten),
  ...reihe(T.BH_WET0, 15, (bits) => pfuetze(platten((bits * 7 + (bits >> 2)) % 4), bits, { saum: [1441, 1442], R: FLIESE, stein: [1, 1.04, 1.06], tief: [0.8, 1, 1.12] }), 1),
  [T.BH_CHOIR]: () => chorplatte(1561),
  [T.BH_RUN_L]: () => laeufer(-1),
  [T.BH_RUN_R]: () => laeufer(1),
  [T.BH_RUNE]: runenplatte,
  [T.BH_WATER]: () => totenwasser(0),
  [T.BH_STEP]: () => stufe(CHALK, 2.45),
  [T.BH_RISER]: () => stirn(CHALK, 2.3, false),
  [T.BH_CAP]: deckplatte,
};
