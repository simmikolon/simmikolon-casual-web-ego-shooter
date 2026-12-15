// Die beiden Uzis (ab Rausch x3). Anders als die übrigen Sprites werden sie
// nicht flach gezeichnet, sondern als kleines Klötzchenmodell mit derselben
// Perspektive wie die Spielwelt gerendert. Dadurch zeigen die Läufe wirklich
// auf das Fadenkreuz, obwohl die Waffen weit außen in den Bildecken sitzen.
import { Pix, hex, ramp, emi, type Col } from '../gfx/pix';

type V3 = [number, number, number];

/** Brennweite in Bildpunkten: 60° Sichtfeld auf 240 Zeilen – wie der Renderer */
const FOCAL = 120 / Math.tan(Math.PI / 6);

// Haltung einer Uzi im Kameraraum (x rechts, y oben, z nach vorn), in Metern.
// Ursprung des Modells ist die hintere untere Mitte des Gehäuses.
const POSE = {
  /** seitlicher Abstand von der Blickachse */
  x: 0.2,
  y: -0.172,
  z: 0.3,
  /** Lauf leicht nach innen und oben gedreht, damit beide auf das Fadenkreuz zielen */
  toe: 0.085,
  lift: 0.05,
  /** nach innen gekippt: zeigt mehr vom Deckel */
  cant: 0.16,
};
/** Laufmündung im Modell */
const MUZZLE: V3 = [0, 0.034, 0.335];

const OUT = hex('#0a0612');
// dunkler als die MG: die Uzis sitzen groß in den Ecken und sollen dort nicht blenden
const GUN = ramp('#090a12', '#121724', '#1c2434', '#2a3549', '#3b4a63', '#51647f');
const DARK = ramp('#06070d', '#0d101a', '#151b29', '#20293b', '#2e3a50');
const STEEL = ramp('#161c2a', '#27334a', '#3f5270', '#62799a', '#8fa9c4');
const GLOVE = ramp('#120a1a', '#24142f', '#3a2148', '#56306a', '#74468c');
const SLEEVE = ramp('#0c0a16', '#191428', '#281d3d', '#3a2a55');
const CUFF = ramp('#2a1238', '#4d1e5e', '#7a2f8a', '#a84db4');
const HOLE: Col[] = [hex('#04040a')];

/** Masken, die das HUD eingefärbt über die Waffe legt */
const LAYER_HOT = 1; // Lauf: glüht ab x5
const LAYER_CORE = 2; // Kernlampe auf dem Deckel

interface Part {
  ball: boolean;
  /** Mitte und Achsen im Kameraraum, halbe Ausdehnung entlang der Achsen */
  c: V3;
  ax: [V3, V3, V3];
  h: V3;
  ramp: Col[];
  layer: number;
}

const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// Licht von oben links, leicht von hinten – wie bei den gezeichneten Sprites
const LIGHT = norm([-0.3, 0.85, -0.55]);

/** Achsen der Waffe im Kameraraum. side: 1 = rechte Hand, -1 = linke. */
function gunAxes(side: number): [V3, V3, V3] {
  const f = norm([-side * Math.sin(POSE.toe), Math.sin(POSE.lift), Math.cos(POSE.toe)]);
  const r0 = norm(cross([0, 1, 0], f));
  const u0 = cross(f, r0);
  const c = Math.cos(-side * POSE.cant),
    s = Math.sin(-side * POSE.cant);
  const r: V3 = [r0[0] * c + u0[0] * s, r0[1] * c + u0[1] * s, r0[2] * c + u0[2] * s];
  const u: V3 = [u0[0] * c - r0[0] * s, u0[1] * c - r0[1] * s, u0[2] * c - r0[2] * s];
  return [r, u, f];
}

const toCam = (side: number, ax: [V3, V3, V3], p: V3): V3 => [
  side * POSE.x + ax[0][0] * p[0] + ax[1][0] * p[1] + ax[2][0] * p[2],
  POSE.y + ax[0][1] * p[0] + ax[1][1] * p[1] + ax[2][1] * p[2],
  POSE.z + ax[0][2] * p[0] + ax[1][2] * p[1] + ax[2][2] * p[2],
];

/** Mündung einer Uzi im Kameraraum (für Leuchtspur und Mündungsfeuer). side: 1 = rechts, -1 = links. */
export function uziMuzzle(side: number): V3 {
  return toCam(side, gunAxes(side), MUZZLE);
}

/** Das Modell: Gehäuse, Lauf, Griff mit Magazin, Hand und Unterarm. */
function buildParts(side: number): Part[] {
  const ax = gunAxes(side);
  const parts: Part[] = [];
  // "innen" ist die Seite, die zur Bildmitte zeigt – nur sie sieht man
  const inner = -side;
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, rmp: Col[], layer = 0): void => {
    parts.push({
      ball: false,
      c: toCam(side, ax, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]),
      ax,
      h: [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2],
      ramp: rmp,
      layer,
    });
  };
  const ball = (x: number, y: number, z: number, hx: number, hy: number, hz: number, rmp: Col[]): void => {
    parts.push({ ball: true, c: toCam(side, ax, [x, y, z]), ax, h: [hx, hy, hz], ramp: rmp, layer: 0 });
  };

  // Gehäuse und Deckel
  box(-0.022, 0.022, 0, 0.05, 0, 0.225, GUN);
  box(-0.019, 0.019, 0.05, 0.057, 0.004, 0.221, GUN.slice(1));
  for (let k = 0; k < 4; k++) box(-0.015, 0.015, 0.057, 0.0585, 0.1 + k * 0.016, 0.106 + k * 0.016, DARK);
  // Abschlusskappe hinten mit Riemenöse
  box(-0.02, 0.02, 0.004, 0.046, -0.012, 0, DARK);
  box(-0.008, 0.008, 0.02, 0.026, -0.015, -0.012, HOLE);
  // Kimme
  box(-0.014, -0.005, 0.057, 0.076, 0.012, 0.024, STEEL);
  box(0.005, 0.014, 0.057, 0.076, 0.012, 0.024, STEEL);
  // Kernlampe: dunkles Glas, mit geladenem Kern leuchtet sie (Maske)
  box(-0.009, 0.009, 0.057, 0.067, 0.04, 0.078, HOLE, LAYER_CORE);
  box(-0.011, 0.011, 0.057, 0.061, 0.036, 0.04, STEEL);
  box(-0.011, 0.011, 0.057, 0.061, 0.078, 0.082, STEEL);
  // Spanngriff
  box(-0.008, 0.008, 0.057, 0.073, 0.135, 0.153, STEEL);
  // Korn mit Schutzbacken und Leuchtpunkt
  box(-0.014, -0.007, 0.057, 0.078, 0.196, 0.208, STEEL);
  box(0.007, 0.014, 0.057, 0.078, 0.196, 0.208, STEEL);
  box(-0.0025, 0.0025, 0.057, 0.07, 0.199, 0.205, DARK);
  box(-0.0035, 0.0035, 0.07, 0.076, 0.198, 0.206, [emi('#a8ff3d')]);
  // Auswurffenster und Nieten auf der sichtbaren Flanke
  box(inner * 0.0215, inner * 0.0228, 0.02, 0.04, 0.105, 0.16, HOLE);
  box(inner * 0.0215, inner * 0.0228, 0.008, 0.014, 0.02, 0.2, DARK);
  // Laufmutter und Lauf (sitzt hoch im Gehäuse, damit man ihn von hinten oben sieht)
  box(-0.018, 0.018, 0.014, 0.052, 0.225, 0.244, STEEL.slice(0, 4));
  box(-0.012, 0.012, 0.022, 0.046, 0.244, MUZZLE[2], STEEL.slice(0, 4), LAYER_HOT);
  box(-0.014, 0.014, 0.02, 0.048, MUZZLE[2] - 0.012, MUZZLE[2], STEEL.slice(1), LAYER_HOT);
  // Griff, Abzugsbügel, Magazin
  box(-0.017, 0.017, -0.1, 0, 0.078, 0.118, DARK);
  box(-0.006, 0.006, -0.046, -0.039, 0.118, 0.165, DARK);
  box(-0.006, 0.006, -0.046, 0, 0.159, 0.165, DARK);
  box(-0.011, 0.011, -0.2, -0.1, 0.084, 0.112, STEEL.slice(0, 4));
  box(-0.014, 0.014, -0.207, -0.2, 0.08, 0.116, STEEL);

  // Hand: Handrücken um den Griff, Daumen flach innen am Gehäuse
  ball(0, -0.052, 0.088, 0.034, 0.047, 0.036, GLOVE);
  ball(side * 0.012, -0.03, 0.066, 0.03, 0.03, 0.028, GLOVE);
  ball(inner * 0.026, -0.014, 0.096, 0.009, 0.011, 0.032, GLOVE.slice(1));
  // Stulpe und Unterarm: nach unten außen aus dem Bild
  const wrist: V3 = [side * 0.012, -0.085, 0.06];
  const elbow: V3 = [side * 0.11, -0.3, -0.17];
  for (let k = 0; k <= 6; k++) {
    const t = k / 6;
    const rad = 0.034 + 0.016 * t;
    ball(wrist[0] + (elbow[0] - wrist[0]) * t, wrist[1] + (elbow[1] - wrist[1]) * t, wrist[2] + (elbow[2] - wrist[2]) * t, rad, rad, rad, k === 0 ? CUFF : SLEEVE);
  }
  return parts;
}

/** Strahl vom Auge durch den Bildpunkt (px, py relativ zur Bildmitte): nächster Treffer oder -1. */
function trace(parts: Part[], d: V3, n: V3): { part: number; t: number } {
  let best = -1,
    bt = 1e9;
  for (let k = 0; k < parts.length; k++) {
    const p = parts[k];
    // Strahl in das Koordinatensystem des Teils legen (Auge sitzt im Ursprung)
    const o: V3 = [-dot(p.ax[0], p.c), -dot(p.ax[1], p.c), -dot(p.ax[2], p.c)];
    const l: V3 = [dot(p.ax[0], d), dot(p.ax[1], d), dot(p.ax[2], d)];
    if (p.ball) {
      const ox = o[0] / p.h[0],
        oy = o[1] / p.h[1],
        oz = o[2] / p.h[2];
      const lx = l[0] / p.h[0],
        ly = l[1] / p.h[1],
        lz = l[2] / p.h[2];
      const a = lx * lx + ly * ly + lz * lz;
      const b = ox * lx + oy * ly + oz * lz;
      const c = ox * ox + oy * oy + oz * oz - 1;
      const disc = b * b - a * c;
      if (disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / a;
      if (t <= 0 || t >= bt) continue;
      bt = t;
      best = k;
      // Normale der Ellipsoid-Oberfläche
      const g: V3 = [(ox + lx * t) / p.h[0], (oy + ly * t) / p.h[1], (oz + lz * t) / p.h[2]];
      const m = norm([
        p.ax[0][0] * g[0] + p.ax[1][0] * g[1] + p.ax[2][0] * g[2],
        p.ax[0][1] * g[0] + p.ax[1][1] * g[1] + p.ax[2][1] * g[2],
        p.ax[0][2] * g[0] + p.ax[1][2] * g[1] + p.ax[2][2] * g[2],
      ]);
      n[0] = m[0];
      n[1] = m[1];
      n[2] = m[2];
    } else {
      let tn = -1e9,
        tf = 1e9,
        axis = 0,
        sign = 1,
        miss = false;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(l[i]) < 1e-9) {
          if (Math.abs(o[i]) > p.h[i]) miss = true;
          continue;
        }
        let t1 = (-p.h[i] - o[i]) / l[i],
          t2 = (p.h[i] - o[i]) / l[i];
        let sg = -1;
        if (t1 > t2) {
          const s = t1;
          t1 = t2;
          t2 = s;
          sg = 1;
        }
        if (t1 > tn) {
          tn = t1;
          axis = i;
          sign = sg;
        }
        if (t2 < tf) tf = t2;
      }
      if (miss || tn > tf || tn <= 0 || tn >= bt) continue;
      bt = tn;
      best = k;
      n[0] = p.ax[axis][0] * sign;
      n[1] = p.ax[axis][1] * sign;
      n[2] = p.ax[axis][2] * sign;
    }
  }
  return { part: best, t: bt };
}

export interface UziSprite {
  /** das Bild der Waffe */
  pix: Pix;
  /** Masken in derselben Größe: glühender Lauf, Kernlampe */
  hot: Pix;
  core: Pix;
  /** linke obere Ecke relativ zur Bildmitte (Bildpunkte) */
  ax: number;
  ay: number;
  /** Mündung relativ zur Bildmitte */
  mx: number;
  my: number;
}

/** Rendert die Uzi einer Hand. side: 1 = rechts, -1 = links. */
export function renderUzi(side: number): UziSprite {
  const parts = buildParts(side);
  // großzügiges Fenster, danach auf den belegten Bereich zugeschnitten.
  // Nach unten reicht es etwas über den Bildrand hinaus, weil die Waffe beim Rückstoß wippt.
  const X0 = side > 0 ? 20 : -220,
    Y0 = 0,
    FW = 200,
    FH = 142;
  const col = new Int32Array(FW * FH).fill(-1);
  const pid = new Int16Array(FW * FH).fill(-1);
  const dep = new Float32Array(FW * FH).fill(1e9);
  const lvl = new Int8Array(FW * FH);
  const n: V3 = [0, 0, 0];
  let x0 = FW,
    y0 = FH,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      const d: V3 = [(X0 + x + 0.5) / FOCAL, -(Y0 + y + 0.5) / FOCAL, 1];
      const hit = trace(parts, d, n);
      if (hit.part < 0) continue;
      const p = parts[hit.part];
      const s = dot(n, LIGHT);
      const i = y * FW + x;
      lvl[i] = Math.max(0, Math.min(p.ramp.length - 1, Math.floor(((s + 0.35) / 1.4) * p.ramp.length)));
      col[i] = p.ramp[lvl[i]];
      pid[i] = hit.part;
      dep[i] = hit.t;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  // Kanten: wo ein Teil deutlich vor einem anderen liegt, bekommt das hintere eine Schattenlinie
  const edge = new Uint8Array(FW * FH);
  for (let y = 1; y < FH - 1; y++) {
    for (let x = 1; x < FW - 1; x++) {
      const i = y * FW + x;
      if (pid[i] < 0) continue;
      for (const j of [i - 1, i + 1, i - FW, i + FW]) {
        if (pid[j] >= 0 && pid[j] !== pid[i] && dep[j] < dep[i] - 0.012) edge[i] = 1;
      }
    }
  }
  // 1 Bildpunkt Rand für die Kontur
  const w = x1 - x0 + 3,
    h = y1 - y0 + 3;
  const pix = new Pix(w, h),
    hot = new Pix(w, h),
    core = new Pix(w, h);
  const white = emi('#ffffff');
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * FW + x;
      if (pid[i] < 0) continue;
      const p = parts[pid[i]];
      const c = edge[i] && !(p.ramp[0] & 0x1000000) ? p.ramp[Math.max(0, lvl[i] - 2)] : col[i];
      pix.set(x - x0 + 1, y - y0 + 1, c);
      if (p.layer === LAYER_HOT) hot.set(x - x0 + 1, y - y0 + 1, white);
      else if (p.layer === LAYER_CORE) core.set(x - x0 + 1, y - y0 + 1, white);
    }
  }
  pix.outline(OUT);
  const m = uziMuzzle(side);
  return {
    pix,
    hot,
    core,
    ax: X0 + x0 - 1,
    ay: Y0 + y0 - 1,
    mx: (m[0] / m[2]) * FOCAL,
    my: (-m[1] / m[2]) * FOCAL,
  };
}

/** Beide Uzis, einmal beim Start gerendert: [0] = linke Hand, [1] = rechte Hand. */
export const UZIS: [UziSprite, UziSprite] = [renderUzi(-1), renderUzi(1)];
