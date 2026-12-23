// Arena 8: das Tech-Labor.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LaserDef, LightDef, PropDef, TankDef } from '../arena-def';
import { type CellType, type Seg, type Tex, h2 } from '../arena';
import { CYAN, VIOLET } from './common';
import { BEACON } from './frostwarte';

// ---------------------------------------------------------------- Das Tech-Labor

const LAB_W = 96;
const LAB_D = 76;
/** Deckenhöhen: Hallen, Korridore (gerade hoch genug für den Fürsten), Nebenlabore und Nischen */
const LAB_H = 4;
const LAB_CORR_H = 2.5;
const LAB_SIDE_H = 3;

/** Deckenlicht: Korridore, Brutkammer, Rechenzentrum, Generatorhalle, Schleuse und Labore */
const LAB_WHITE: RGB = [0.62, 0.86, 1.0];
const LAB_GREEN: RGB = [0.42, 1.0, 0.6];
const LAB_BLUE: RGB = [0.3, 0.74, 1.0];
const LAB_AMBER: RGB = [1.0, 0.7, 0.28];
const LAB_PALE: RGB = [0.9, 0.94, 1.0];

interface LabLamp {
  x: number;
  z: number;
  ceil: number;
  col: RGB;
  radius: number;
  broken: boolean;
}

interface LabPlan {
  map: string[];
  tanks: TankDef[];
  lasers: LaserDef[];
  lamps: LabLamp[];
  /** Zellen, in deren Decke eine Leuchte sitzt */
  lampCells: Set<number>;
  /** Sektorschilder: Wandzelle -> Textur */
  marks: Map<number, number>;
}

/**
 * Der Grundriss des Labors entsteht aus Rechtecken statt aus getippten Zeilen: eine Kernhalle mit
 * Lichthof, vier große Hallen an den Enden langer Hauptkorridore, ein Ring aus Nebenkorridoren
 * außen herum, dazwischen vier Nebenlabore. Alles ist an beiden Achsen gespiegelt.
 *
 *   # Wand          h Halle (hoch)         c Korridor            l Nebenlabor, Nische
 *   . Lichthof      : Runenring            B Altar               = Schwelle einer Laserschranke
 *   g Gitterrost    z Warnstreifen         P Stütze              O Reaktorsäule
 *   S Serverschrank (im Osten: Generator)  t Labortisch          T Sockel eines Versuchstanks
 *   W Brutbehälter in der Wand             D Schott
 */
function planLab(): LabPlan {
  const W = LAB_W,
    D = LAB_D;
  const g: string[][] = [];
  for (let z = 0; z < D; z++) g.push(new Array<string>(W).fill('#'));
  const box = (x0: number, z0: number, x1: number, z1: number, ch: string): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) g[z][x] = ch;
  };
  /** ... samt Spiegelbild in der Osthälfte */
  const sym = (x0: number, z0: number, x1: number, z1: number, ch: string): void => {
    box(x0, z0, x1, z1, ch);
    box(W - 1 - x1, z0, W - 1 - x0, z1, ch);
  };
  /** ... in allen vier Vierteln */
  const quad = (x0: number, z0: number, x1: number, z1: number, ch: string): void => {
    sym(x0, z0, x1, z1, ch);
    sym(x0, D - 1 - z1, x1, D - 1 - z0, ch);
  };

  const tanks: TankDef[] = [];
  const tank = (x: number, z: number, kind: number): void => {
    g[z][x] = 'T';
    tanks.push({ x: x + 0.5, z: z + 0.5, kind });
  };
  const lamps: LabLamp[] = [];
  const lampCells = new Set<number>();
  /** Leuchte in der Decke über den Zellen (x0..x1, z0..z1) */
  const lamp = (x0: number, z0: number, x1: number, z1: number, ceil: number, col: RGB, radius: number, broken = false): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) lampCells.add(z * W + x);
    lamps.push({ x: (x0 + x1 + 1) / 2, z: (z0 + z1 + 1) / 2, ceil, col, radius, broken });
  };
  const marks = new Map<number, number>();
  const mark = (x: number, z: number, tex: number): void => {
    marks.set(z * W + x, tex);
  };

  // ---- Kernhalle, darin der Lichthof mit dem Altar
  box(38, 30, 57, 45, 'h');
  box(43, 33, 52, 42, '.');
  box(45, 35, 50, 40, ':');
  box(46, 36, 49, 39, '.');
  box(47, 37, 48, 38, 'B');
  quad(40, 32, 41, 33, 'O');
  // ---- die vier großen Hallen: Brutkammer (Nord), Schleuse (Süd), Rechenzentrum (West), Generatorhalle (Ost)
  box(30, 3, 65, 13, 'h');
  box(30, 62, 65, 72, 'h');
  sym(3, 24, 15, 51, 'h');
  // ---- Hauptkorridore: vier Zellen breit, von der Kernhalle in jede Himmelsrichtung
  box(46, 14, 49, 29, 'c');
  box(46, 46, 49, 61, 'c');
  sym(16, 36, 37, 39, 'c');
  // ---- Ringkorridore: drei Zellen breit, außen herum von Halle zu Halle
  quad(8, 7, 29, 9, 'c');
  quad(8, 10, 10, 23, 'c');
  // ... mit einer Lagernische an jeder Ecke
  quad(4, 4, 7, 9, 'l');
  // ---- Nebenlabore: eine Tür zum Hauptkorridor, ein Durchgang zur Kernhalle
  quad(38, 17, 44, 24, 'l');
  quad(45, 20, 45, 21, 'l');
  quad(38, 25, 39, 29, 'l');
  quad(40, 20, 42, 21, 't');

  // ---- Brutkammer: Brutbehälter in der Nordwand, davor ein Gitterrost; Stützen, Seziertische
  for (const x of [33, 38, 43]) sym(x, 2, x + 1, 2, 'W');
  box(31, 3, 64, 3, 'g');
  for (const x of [36, 43]) for (const z of [6, 10]) quad(x, z, x, z, 'P');
  sym(38, 8, 41, 8, 't');
  // ---- Schleuse: das Schott in der Südwand, Warnstreifen davor
  box(46, 73, 49, 73, 'D');
  box(45, 71, 50, 72, 'z');
  // ---- Rechenzentrum und Generatorhalle: Schrankreihen mit Gängen dazwischen
  for (const x of [5, 12]) for (const z of [27, 44]) sym(x, z, x + 1, z + 4, 'S');
  sym(5, 35, 6, 40, 'S');

  // ---- Versuchstanks: 0 = Kryo, 1 = Tesla, 2 = Plasma, 3 = Sog
  tank(44, 31, 0);
  tank(51, 31, 1);
  tank(44, 44, 2);
  tank(51, 44, 3);
  tank(33, 8, 3);
  tank(62, 8, 0);
  tank(33, 67, 2);
  tank(62, 67, 1);
  tank(9, 33, 0);
  tank(9, 42, 1);
  tank(86, 33, 1);
  tank(86, 42, 2);
  tank(38, 17, 3);
  tank(57, 17, 2);
  tank(38, 58, 1);
  tank(57, 58, 0);
  tank(5, 5, 2);
  tank(90, 5, 3);
  tank(5, 70, 0);
  tank(90, 70, 2);

  // ---- Laserschranken: Schwellen quer durch die Korridore
  for (const z of [17, 26]) {
    box(46, z, 49, z, '=');
    box(46, D - 1 - z, 49, D - 1 - z, '=');
  }
  for (const x of [20, 27, 34]) sym(x, 36, x, 39, '=');
  for (const x of [15, 23]) quad(x, 7, x, 9, '=');
  for (const z of [14, 19]) quad(8, z, 10, z, '=');
  const lasers: LaserDef[] = [];
  const seen = new Set<number>();
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      if (g[z][x] !== '=' || seen.has(z * W + x)) continue;
      const across = g[z][x + 1] === '=';
      let n = 0;
      while (g[z + (across ? 0 : n)]?.[x + (across ? n : 0)] === '=') {
        seen.add((z + (across ? 0 : n)) * W + x + (across ? n : 0));
        n++;
      }
      const phase = (lasers.length * 0.37) % 1;
      lasers.push(across ? { ax: x, az: z + 0.5, bx: x + n, bz: z + 0.5, phase } : { ax: x + 0.5, az: z, bx: x + 0.5, bz: z + n, phase });
    }
  }

  // ---- Deckenleuchten
  for (const z of [15, 22, 28]) {
    lamp(47, z, 48, z, LAB_CORR_H, LAB_WHITE, 5.8);
    lamp(47, D - 1 - z, 48, D - 1 - z, LAB_CORR_H, LAB_WHITE, 5.8);
  }
  for (const x of [17, 24, 31, 36]) {
    lamp(x, 37, x, 38, LAB_CORR_H, LAB_WHITE, 5.8);
    lamp(W - 1 - x, 37, W - 1 - x, 38, LAB_CORR_H, LAB_WHITE, 5.8);
  }
  // Ringkorridore: je Viertel eine Leuchte mit Wackelkontakt
  for (const fx of [0, 1]) {
    for (const fz of [0, 1]) {
      const X = (x: number): number => (fx ? W - 1 - x : x),
        Z = (z: number): number => (fz ? D - 1 - z : z);
      const one = (x: number, z: number, broken = false): void => lamp(X(x), Z(z), X(x), Z(z), LAB_CORR_H, LAB_WHITE, 5.6, broken);
      for (const x of [13, 19, 26]) one(x, 8, x === 19 && fx !== fz);
      one(9, 8);
      for (const z of [13, 18, 22]) one(9, z, z === 18 && fx === fz);
      // Lagernische: gelbes Warnlicht
      lamp(X(6), Z(7), X(6), Z(7), LAB_SIDE_H, LAB_AMBER, 5.2);
      // Nebenlabor
      lamp(X(41), Z(20), X(41), Z(21), LAB_SIDE_H, LAB_PALE, 7.5);
    }
  }
  for (const x of [32, 39, 47, 55, 62]) {
    lamp(x, 7, x + 1, 8, LAB_H, LAB_GREEN, 9.5);
    lamp(x, 67, x + 1, 68, LAB_H, LAB_PALE, 9.5);
  }
  for (const z of [26, 32, 37, 42, 48]) {
    lamp(9, z, 10, z + 1, LAB_H, LAB_BLUE, 8.8);
    lamp(85, z, 86, z + 1, LAB_H, LAB_AMBER, 8.8);
  }
  lamp(47, 31, 48, 31, LAB_H, LAB_WHITE, 7);
  lamp(47, 44, 48, 44, LAB_H, LAB_WHITE, 7);
  lamp(40, 37, 40, 38, LAB_H, LAB_WHITE, 7);
  lamp(55, 37, 55, 38, LAB_H, LAB_WHITE, 7);

  // ---- Sektorschilder neben den Mündungen: sie nennen, wohin der Weg führt
  for (const x of [45, 50]) {
    mark(x, 29, T.LAB_MARK_N);
    mark(x, 46, T.LAB_MARK_S);
  }
  for (const z of [35, 40]) {
    mark(37, z, T.LAB_MARK_W);
    mark(58, z, T.LAB_MARK_E);
  }
  for (const z of [6, 10, 65, 69]) {
    mark(29, z, T.LAB_MARK_W);
    mark(66, z, T.LAB_MARK_E);
  }
  for (const x of [7, 11, 84, 88]) {
    mark(x, 23, T.LAB_MARK_N);
    mark(x, 52, T.LAB_MARK_S);
  }

  return { map: g.map((r) => r.join('')), tanks, lasers, lamps, lampCells, marks };
}

const LAB = planLab();
const labAt = (x: number, z: number): string => LAB.map[z]?.[x] ?? '#';
const LAB_OPEN = 'hcl.:=gz';
const labOpen = (x: number, z: number): boolean => LAB_OPEN.includes(labAt(x, z));

/** Sockel der Wände: Stahlplatten mit Lichtband, hier und da Lüftung oder eine Konsole; an den Schranken die Sender */
const labBase = (x: number, z: number, dx: number, dz: number): number => {
  const f = labAt(x - dx, z - dz);
  if (f === '=') return T.LAB_EMITTER;
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (f === 'c') return r < 0.16 ? T.LAB_WALL2 : T.LAB_WALL;
  return r < 0.11 ? T.LAB_MONITOR : r < 0.3 ? T.LAB_WALL2 : T.LAB_WALL;
};
/** ... darüber helle Verkleidung: Sektorschilder an den Mündungen, Sichtfenster, in den Hallen ein Lichtband */
const labMid = (x: number, z: number, dx: number, dz: number): number => {
  const f = labAt(x - dx, z - dz);
  if (f === '=') return T.LAB_EMITTER;
  const m = LAB.marks.get(z * LAB_W + x);
  if (m !== undefined) return m;
  const r = h2(x * 7 + 3, z * 3 + 5);
  if (f === 'c') return r < 0.09 ? T.LAB_WINDOW : T.LAB_MID;
  return r < 0.12 ? T.LAB_WINDOW : r < 0.46 ? T.LAB_STRIP : T.LAB_MID;
};
const labHigh = (x: number, z: number): number => (h2(x * 5 + 9, z * 11 + 1) < 0.3 ? T.LAB_PIPES : T.LAB_TOP);
const labHallFloor = (x: number, z: number): number => {
  const r = h2(x + 2, z + 19);
  return r < 0.62 ? T.LAB_FLOOR : r < 0.92 ? T.LAB_FLOOR2 : T.LAB_FLOOR3;
};
/** Korridorboden: an den Rändern läuft eine Leitlinie mit */
const labCorrFloor = (x: number, z: number): number => {
  const wx = !labOpen(x - 1, z) || !labOpen(x + 1, z),
    wz = !labOpen(x, z - 1) || !labOpen(x, z + 1);
  return wx && !wz ? T.LAB_LANE_NS : wz && !wx ? T.LAB_LANE_EW : T.LAB_CORR;
};
const labCeil = (x: number, z: number): number => (LAB.lampCells.has(z * LAB_W + x) ? T.LAB_CEIL_LAMP : h2(x + 31, z + 7) < 0.06 ? T.LAB_CEIL_VENT : T.LAB_CEIL);

/** Wand in voller Höhe; `low` und `mid` ersetzen die unteren beiden Felder */
const labWall = (low: Tex = labBase, mid: Tex = labMid): CellType => ({
  solid: true,
  height: LAB_H,
  ceil: 0,
  segs: [
    { y0: 0, y1: 1, tex: low },
    { y0: 1, y1: 2, tex: mid },
    { y0: 2, y1: 3, tex: T.LAB_TOP },
    { y0: 3, y1: LAB_H, tex: labHigh },
  ],
});
/** Sturz über einer Korridormündung, von der höheren Halle aus gesehen */
const OVER_CORR: Seg[] = [
  { y0: LAB_CORR_H, y1: 3, tex: T.LAB_LINTEL },
  { y0: 3, y1: LAB_H, tex: T.LAB_TOP },
];
const labCorr = (floorTex: Tex): CellType => ({ solid: false, height: 0, ceil: LAB_CORR_H, floorTex, ceilTex: labCeil, shade: 0.14, lintel: OVER_CORR });
const labHall = (floorTex: Tex): CellType => ({ solid: false, height: 0, ceil: LAB_H, floorTex, ceilTex: labCeil, shade: 0.55 });

const LAB_CELLS: Record<string, CellType> = {
  '#': labWall(),
  // Brutbehälter in der Wand, das Schott der Schleuse
  W: labWall(T.LAB_TANK, T.LAB_TANK2),
  D: labWall(T.LAB_DOOR, T.LAB_DOOR2),
  P: {
    solid: true,
    height: LAB_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.LAB_PILLAR },
      { y0: 1, y1: LAB_H, tex: T.LAB_PILLAR_TOP },
    ],
  },
  O: {
    solid: true,
    height: LAB_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.LAB_CORE },
      { y0: 1, y1: LAB_H, tex: T.LAB_CORE2 },
    ],
  },
  // Schränke: im Westen Server, im Osten Generatoren – zwei Schritt hoch, sie nehmen Sicht und Schüsse
  S: {
    solid: true,
    height: 2,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: (x) => (x < LAB_W / 2 ? T.LAB_SERVER : T.LAB_GEN) },
      { y0: 1, y1: 2, tex: (x) => (x < LAB_W / 2 ? T.LAB_SERVER2 : T.LAB_GEN2) },
    ],
    roofTex: labCeil,
  },
  // Labortisch und Tanksockel: ein halber Schritt hoch – man schießt darüber hinweg
  t: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.LAB_BENCH }], topTex: T.LAB_BENCH_TOP, roofTex: labCeil, shade: 0.45 },
  T: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.LAB_SOCKET }], topTex: T.LAB_SOCKET_TOP, roofTex: labCeil, shade: 0.45 },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.LAB_SOCKET }], topTex: T.LAB_SOCKET_TOP },
  h: labHall(labHallFloor),
  g: labHall(T.LAB_GRATE),
  z: labHall(T.LAB_HAZARD),
  c: labCorr(labCorrFloor),
  '=': labCorr(T.LAB_HAZARD),
  l: {
    solid: false,
    height: 0,
    ceil: LAB_SIDE_H,
    floorTex: (x, z) => (h2(x + 23, z + 3) < 0.7 ? T.LAB_FLOOR2 : T.LAB_FLOOR),
    ceilTex: labCeil,
    shade: 0.38,
    lintel: [{ y0: LAB_SIDE_H, y1: LAB_H, tex: T.LAB_LINTEL }],
  },
  // Lichthof: der einzige Ort unter freiem Himmel
  '.': { solid: false, height: 0, ceil: 0, floorTex: (x, z) => ((x + z) & 1 ? T.LAB_FLOOR3 : T.LAB_FLOOR), shade: 1 },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.LAB_RUNE, shade: 1 },
};

export const LABOR: ArenaDef = {
  id: 'labor',
  name: 'DAS TECH-LABOR',
  where: 'IM TECH-LABOR',
  unlockWave: UNLOCK_WAVE,
  cells: LAB_CELLS,
  map: LAB.map,
  tanks: LAB.tanks,
  lasers: LAB.lasers,
  lintelTex: T.LAB_LINTEL,
  rimTex: T.LAB_SOCKET,
  capTex: T.LAB_SOCKET_TOP,
  stacked: true,
  readable: true,
  lightReach: 20,
  // in der Schleuse, vor dem Schott: der Blick geht durch den Südkorridor zur Kernhalle
  start: { x: 48, z: 68.5, yaw: -Math.PI / 2 },
  altar: { x: 48, z: 38 },
  tip: 'TANKS ZERSPRINGEN UNTER BESCHUSS - DER SPRUNG TRÄGT DURCH LASER',
  tipCol: [0.45, 0.95, 1],
  // der Nachschub kommt aus der Nähe: sonst liefe er auf dem langen Weg durch die Gänge reihenweise in die Schranken
  spawnPath: 30,
  // weniger Schädel (die holen die Schranken ohnehin aus der Luft), dafür mehr von allem, was in langen Gängen gefährlich ist
  mix: { skull: 0.8, spitter: 1.3, leaper: 1.25, ringer: 1.2, brute: 1.2, wraith: 1.15 },
  musicKey: 4,
  boss: 'DER MASCHINENFÜRST',
  bossKind: 'tech',
  theme: {
    fog: [0.022, 0.05, 0.072],
    fogDensity: 0.022,
    ambient: [0.2, 0.245, 0.315],
    // das „Mondlicht“ ist hier das Arbeitslicht der Hallen: es fällt fast senkrecht von der Decke
    moonDir: [0.24, 0.9, 0.36],
    moonCol: [0.3, 0.37, 0.45],
    glow: [0, 0, 0],
    // über dem Lichthof: Nachthimmel einer Stadt, die nie dunkel wird – Polarlicht in Türkis und Magenta
    sky: {
      top: [0.008, 0.012, 0.04],
      horizon: [0.07, 0.2, 0.3],
      auroraA: [0.1, 0.9, 1.0],
      auroraB: [1.0, 0.22, 0.8],
      moon: [0.7, 0.86, 0.95],
      moonDark: [0.4, 0.56, 0.74],
      halo: [0.16, 0.36, 0.56],
      ridge: [0.012, 0.02, 0.04],
    },
  },
  lights: () => {
    const L: LightDef[] = [];
    const W = LAB_W;
    // Kristall über dem Altar im Lichthof
    L.push({ x: 48, y: 1.5, z: 38, radius: 10, col: VIOLET, sprite: 'crystal', sx: 48, sy: 0.72, sz: 38, phase: 0 });
    for (const l of LAB.lamps) {
      L.push({ x: l.x, y: l.ceil - 0.35, z: l.z, radius: l.radius, col: l.col, sprite: '', sx: l.x, sy: 0, sz: l.z, phase: l.x * 1.3 + l.z * 0.7, mode: l.broken ? 'broken' : 'steady' });
    }
    const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number, mode: 'steady' | 'blink' = 'steady'): void => {
      L.push({ x, y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x * 0.7 + z, mode });
    };
    // Reaktorsäulen der Kernhalle: ihr Kern glüht
    for (const x of [41, W - 41]) for (const z of [33, LAB_D - 33]) shine(x, 2.1, z, 6, CYAN, 1.1);
    // Brutbehälter in der Nordwand: die Nährlösung schimmert grün in die Halle
    for (const x of [34, 39, 44]) for (const lx of [x, W - x]) shine(lx, 1.2, 3.7, 4.6, LAB_GREEN, 0.85);
    // Warnlicht über dem Schott
    shine(48, 2.3, 72.4, 6, BEACON, 0.9, 'blink');
    return L;
  },
  props: () => {
    const P: PropDef[] = [];
    const W = LAB_W,
      D = LAB_D;
    const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      P.push({ sprite, x, y, z, w, ...o });
    };
    /**
     * An einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante (bei `hang` die
     * Oberkante), `from` die Himmelsrichtung, aus der man draufschaut.
     */
    const on = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
      // ein Haar vor der Wand, damit nichts flimmert
      const e = 0.03;
      if (from === 's') P.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
      else if (from === 'n') P.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
      else if (from === 'w') P.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
      else P.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
    };
    const steam = (x: number, y: number, z: number): void => {
      P.push({ sprite: '', x, y, z, w: 0, emit: 'steam' });
    };

    // ---- Warnschilder vor jeder Laserschranke: eines je Richtung, aus der man kommt
    for (const l of LAB.lasers) {
      if (l.az === l.bz) {
        // die Schranke liegt quer in einem Korridor, der von Nord nach Süd läuft
        on('labwarn', l.ax, 1.2, l.az - 1, 0.5, 'e');
        on('labwarn', l.bx, 1.2, l.az + 1, 0.5, 'w');
      } else {
        on('labwarn', l.ax - 1, 1.2, l.az, 0.5, 's');
        on('labwarn', l.ax + 1, 1.2, l.bz, 0.5, 'n');
      }
    }

    // ---- Brutkammer: Warnzeichen zwischen den Behältern, auf den Seziertischen liegt, woran gearbeitet wird
    for (const x of [36.5, 41.5, W - 36.5, W - 41.5]) on('labbio', x, 1.25, 3, 0.47, 's');
    one('labkadaver', 39.1, 0.5, 8.5, 0.94);
    one('labarm', 41.1, 0.5, 8.4, 0.875);
    one('labkolben', 54.9, 0.5, 8.5, 0.56, { frames: 2, rate: 2.2 });
    one('labkadaver', 56.8, 0.5, 8.5, 0.94);
    one('labholo', 47.5, 0, 4.6, 0.5, { frames: 3, rate: 5, glow: 1 });
    one('labholo', 48.5, 0, 4.6, 0.5, { frames: 3, rate: 5, glow: 1, phase: 1.4 });
    steam(31.5, 0, 3.5);
    steam(64.5, 0, 3.5);

    // ---- Nebenlabore: auf jedem Tisch steht etwas anderes
    const island: [string, number, number, Partial<PropDef>][][] = [
      [
        ['labkolben', 40.6, 0.56, { frames: 2, rate: 2 }],
        ['labarm', 42.2, 0.875, {}],
      ],
      [
        ['labkadaver', 41.2, 0.94, {}],
        ['labkolben', 42.5, 0.56, { frames: 2, rate: 2.6, phase: 0.6 }],
      ],
      [
        ['labholo', 40.7, 0.5, { frames: 3, rate: 5, glow: 1 }],
        ['labkadaver', 41.9, 0.94, {}],
      ],
      [
        ['labarm', 40.8, 0.875, {}],
        ['labholo', 42.3, 0.5, { frames: 3, rate: 5, glow: 1, phase: 2 }],
      ],
    ];
    island.forEach((items, k) => {
      const east = k & 1,
        south = k >> 1;
      for (const [sprite, x, w, o] of items) one(sprite, east ? W - x : x, 0.5, south ? D - 21 : 21, w, o);
    });

    // ---- Rechenzentrum: Hologramme über der mittleren Schrankreihe; Generatorhalle: Teslaspulen auf den Blöcken
    for (const z of [36.5, 39.5]) one('labholo', 6, 2, z, 0.5, { frames: 3, rate: 5, glow: 1, phase: z });
    for (const x of [83, 90]) for (const z of [29.5, 46.5]) one('labspule', x, 2, z, 0.8, { frames: 3, rate: 11, glow: 1, phase: x + z });
    one('labspule', 90, 2, 38, 0.8, { frames: 3, rate: 11, glow: 1, phase: 0.5 });
    for (const z of [26, 50]) {
      on('labvolt', 93, 1.25, z, 0.5, 'w');
      on('labvolt', 80, 1.25, z, 0.5, 'e');
    }

    // ---- Schleuse: Fässer neben dem Schott und an den Wänden
    for (const [x, z] of [
      [44.4, 72.3],
      [43.6, 72.5],
      [51.7, 72.4],
      [31, 71.6],
      [31.7, 72.3],
      [64.6, 63.2],
    ]) {
      one('labfass', x, 0, z, 0.44);
    }
    on('labwarn', 45.5, 1.25, 73, 0.5, 'n');
    on('labwarn', 50.5, 1.25, 73, 0.5, 'n');

    // ---- Lagernischen: Fässer; Ringkorridore: loses Kabel von der Decke, Dampf aus den Schächten
    for (const fx of [0, 1]) {
      for (const fz of [0, 1]) {
        const X = (x: number): number => (fx ? W - x : x),
          Z = (z: number): number => (fz ? D - z : z);
        one('labfass', X(4.5), 0, Z(8.5), 0.44);
        one('labfass', X(5.2), 0, Z(9.4), 0.44);
        one('labfass', X(7.4), 0, Z(4.5), 0.44);
        one('labkabel', X(20.5), LAB_CORR_H, Z(7.4), 0.42, { hang: true, frames: 2, rate: 7, phase: fx * 2 + fz });
        one('labkabel', X(8.5), LAB_CORR_H, Z(16.5), 0.42, { hang: true, frames: 2, rate: 6, phase: fx + fz * 3 });
        steam(X(10.5), 0, Z(21.5));
        steam(X(27.5), 0, Z(9.5));
      }
    }
    // ... und in den Hauptkorridoren
    one('labkabel', 46.4, LAB_CORR_H, 23.5, 0.42, { hang: true, frames: 2, rate: 6 });
    one('labkabel', 49.6, LAB_CORR_H, D - 23.5, 0.42, { hang: true, frames: 2, rate: 7, phase: 1 });
    one('labkabel', 30.5, LAB_CORR_H, 36.4, 0.42, { hang: true, frames: 2, rate: 6, phase: 2 });
    one('labkabel', W - 30.5, LAB_CORR_H, 39.6, 0.42, { hang: true, frames: 2, rate: 7, phase: 3 });
    return P;
  },
};
