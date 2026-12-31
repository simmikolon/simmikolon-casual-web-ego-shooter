// Der Wicht: ein Galgenmännchen. Unter dem Galgen wächst die Alraune, dort, wo etwas in die Erde getropft ist – und wer sie herauszieht,
// den beißt sie. Er ist kaum mehr als eine Rübe mit einem Maul: Rumpf und Kopf sind eins, oben wehen die Blätter, unten gabelt sich die
// Wurzel in zwei krumme Beine. Die Arme sind so lang, dass er sich auf ihnen voranschwingt wie auf Krücken. Innen ist er rot und hat Ringe
// wie eine Rübe: das sieht man, wenn er entzwei ist.
//
// Er kommt zu fünft und hält nichts aus. Darum gibt es ihn in zwei Wuchsformen (Pose.worn): die eine mit zwei Augen und grünem Schopf, die
// andere mit nur einem, dafür mit welkem Laub und Beeren. Manchmal rammt er sich im Sterben wieder in den Boden (todK). Dann sieht nur noch
// das Grün heraus, und das lässt langsam die Blätter hängen.
//
// Die Felder heißen hier: hip, hr = der Leib; fl, fr, hl, hd = Füße und Hände (fm, hm = 1: am Leib); slide = so weit ist das Maul offen
// (0..1); wind, wave = was an den Blättern zieht; lp = [wie welk sie sind (0..1), Glut der Augen (0..1), 0]; stowed = was entzwei ist
// (SPLIT, SLICED, SUNK); gp, lr = wo er da war; [wie heftig, vor wie vielen Bildern, 0].
import { emi, ramp, type Col } from '../gfx/pix';
import { blot, je, shades } from './fein';
import { at, eight, Figur, loop, pose, TAU, toss, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, cross, joint, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type Tex, type V3 } from './puppe';

/** Haut wie gebrannter Lehm, ganz unten steckt noch die Erde daran */
const ROOT = ramp('#0f0c08', '#20190e', '#352915', '#4d3b1e', '#665029', '#80683a', '#9c8556');
/** ... die der Einäugigen ist dunkler und rötlicher */
const RUSSET = ramp('#0e0806', '#21130c', '#382113', '#51321c', '#6a4527', '#835935', '#9d734a');
const SOIL = ramp('#090706', '#16100b', '#251b11', '#352718', '#483722', '#5e4a30');
const LEAF = ramp('#050d06', '#0b1c0b', '#143210', '#214c15', '#35691d', '#528a2b', '#7cae44');
const SERE = ramp('#0c0a05', '#1d180a', '#332b10', '#4d4218', '#695b23', '#857432');
/** Fruchtfleisch: rot, mit hellen Ringen */
const BEET = ramp('#1c0208', '#3e0612', '#6a0c1e', '#98162a', '#c22c3a', '#e2605c');
const RING: Col = 0xe0a098,
  CORE: Col = 0xf0ccb4;
const THORN = ramp('#2c1d10', '#6a4e2c', '#ae8f5a', '#e0cb98', '#f8efcf');
const BERRY = ramp('#2a0a04', '#5c1c08', '#94340c', '#c65a16', '#e88c34');
const EYE0 = emi('#ff7a14'),
  EYE1 = emi('#ffe878'),
  HOLE: Col = 0x120606;
/** Für die feine Fassung: der Schein um die Glut und ihr Kern, das Licht auf nassem Fleisch, feinere Stufen */
const EMBER = emi('#7a2c08'),
  HEART = emi('#fff0a0'),
  GLOSS: Col = 0xf0a79c;
const SHADES = shades(ROOT, RUSSET, SOIL, LEAF, SERE, BEET, THORN, BERRY);

/** Was entzwei ist (Pose.stowed) */
const SPLIT = 1,
  SLICED = 2,
  SUNK = 4;
/** Mitte des Leibs, wenn er steht */
const STAND = 23;

// ---------------------------------------------------------------- Haut, Laub, Fleisch

/** Risse in der Haut: [Winkel, Höhe, halbe Länge] */
const CRACKS = [[0.95, 5, 6], [-1.35, 2, 7], [2.5, 6, 6], [-2.7, -3, 5]] as const;
/** Rübenhaut: Ringe quer herum, ein paar Knubbel, nach unten hin Erde. o = Höhe des Teils im Leib */
const skin =
  (seed: number, o = 0) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz),
      y = s.y + o;
    const u = ((((y + 0.9 * Math.sin(a * 3 + seed) + 40) / 4.6) % 1) + 1) % 1;
    if (u < 0.34 && noise(Math.floor(a * 2 + 9), Math.floor((y + 40) / 4.6) + seed) > 0.3) s.l -= 0.17;
    else if (noise(Math.floor(a * 3.2 + 20), Math.floor(y / 3 + 30) + seed * 7) > 0.84) s.l += 0.13;
    if (y < -9 + 2.4 * Math.sin(a * 4 + seed)) {
      s.ramp = SOIL;
      s.l += 0.06;
      return;
    }
    // hier ist sie aufgeplatzt, und man sieht das rohe Rot
    for (const [a0, y0, h] of CRACKS) {
      const d = Math.abs(a - a0 - 0.16 * Math.sin(y * 0.9 + a0 * 5)) * 9,
        k = 1 - Math.abs(y - y0) / h;
      if (k > 0 && d < 0.5 + 1.1 * k) {
        s.ramp = BEET;
        s.l = 0.3 + 0.25 * k;
      }
    }
  };
/** Wurzelglied: Knoten, zum Ende hin erdig */
const twig =
  (seed: number, soil = 0.75) =>
  (s: Spot): void => {
    const u = (s.t * 3.4 + seed * 0.37) % 1;
    if (u < 0.24) s.l -= 0.16;
    else if (u < 0.44) s.l += 0.1;
    if (s.t > soil) s.ramp = SOIL;
  };
/** Die Schnittfläche: Ring um Ring, in der Mitte hell. r = Abstand vom Mark (0..1) */
const rings = (r: number): Col => (r > 0.93 ? BEET[1] : r < 0.13 ? CORE : (r * 4.2) % 1 < 0.34 ? RING : (r * 4.2) % 1 < 0.72 ? BEET[4] : BEET[3]);

// ---------------------------------------------------------------- Dasselbe noch einmal, fein gezeichnet (Figur.fine)
//
// So sieht man ihn, wenn er einem ins Gesicht springt. Es ist derselbe Wicht: Runzeln, Knoten, Risse, Ringe und Mittelrippen sitzen, wo sie
// immer saßen, und er ist auch nicht dunkler als auf Entfernung. Nur ist jetzt Platz, sie auszuzeichnen.

const frac = (x: number): number => x - Math.floor(x);
/** Erde: verschmiert, und darauf sitzen Krümel, jeder oben hell und mit seinem Schatten darunter. u, v = Ort auf der Fläche, in Einheiten */
const earth = (s: Spot, u: number, v: number): void => {
  s.ramp = SOIL;
  const n = blot(u * 0.4 + 30, v * 0.4 + 30);
  s.l = Math.min(0.92, s.l + 0.02) + (n > 0.62 ? 0.09 : n < 0.36 ? -0.12 : 0);
  const p = u / 2.7 + 90,
    q = v / 2.3 + 90,
    i = Math.floor(p),
    j = Math.floor(q);
  if (noise(i, j) < 0.45) return;
  const x = (p - i - 0.36 - 0.28 * noise(j, i + 7)) * 2.7,
    y = (q - j - 0.4 - 0.24 * noise(i + 9, j)) * 2.3,
    r = Math.hypot(x, y) / (0.6 + 0.5 * noise(i + 3, j + 5));
  if (r < 1) s.l += y > x * 0.4 ? 0.2 : 0.02;
  else if (r < 1.7 && y < 0) s.l -= 0.22;
};
/** Rübenhaut: Runzeln mit dunklem Grund und hellem Wulst darunter, Knubbel, längs feine Fasern; unten klebt die Erde in Krümeln daran */
const hide =
  (seed: number, o = 0) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz),
      y = s.y + o;
    const rim = y + 9 - 2.4 * Math.sin(a * 4 + seed) - 0.7 * Math.sin(a * 15 + seed) - 0.5 * Math.sin(a * 31);
    if (rim < 0) {
      s.l += 0.06;
      earth(s, a * 8, y);
      return;
    }
    s.l = Math.min(0.95, s.l + 0.05);
    if (rim < 0.7) s.l -= 0.14;
    // hier ist sie aufgeplatzt: die Haut rollt sich an den Rändern auf, darin spannen sich Fasern über das rohe Rot
    for (const [a0, y0, h] of CRACKS) {
      const e = (a - a0 - 0.16 * Math.sin(y * 0.9 + a0 * 5) - 0.025 * Math.sin(y * 3.3 + a0 * 9)) * 9,
        d = Math.abs(e),
        k = 1 - Math.abs(y - y0) / h;
      if (k <= 0) continue;
      const w = 0.45 + 1.1 * k;
      if (d < w) {
        s.ramp = BEET;
        s.l = 0.3 + 0.25 * k + (d < 0.42 * w ? -0.22 : e < 0 ? -0.06 : 0.1);
        if (Math.sin(y * 4.4 + e * 0.8 + a0) > 0.72) s.l += 0.14;
        return;
      }
      if (d < w + 0.6) s.l += e > 0 ? 0.16 : -0.24;
    }
    // die Runzeln laufen aus, wo die grobe Zeichnung aufhört
    const w = (y + 0.9 * Math.sin(a * 3 + seed) + 0.22 * Math.sin(a * 11 + seed * 2) + 40) / 4.6,
      j = Math.floor(w),
      u = w - j;
    const g = Math.max(0, Math.min(1, (blot(a * 2 + 8.5, j + seed) - 0.24) * 5));
    if (g > 0) {
      if (u < 0.14) s.l -= 0.5 * g;
      else if (u < 0.32) s.l -= 0.17 * g;
      else if (u > 0.85) s.l += 0.13 * g;
    }
    // dazwischen kürzere, haarfein
    const v = (y + 0.5 * Math.sin(a * 5 + seed * 2) + 40) / 1.5;
    if (u > 0.32 && u < 0.86 && frac(v) < 0.36 && noise(Math.floor(a * 3.1 + 40), Math.floor(v) + seed * 3) > 0.6) s.l -= 0.22;
    // die Knubbel: oben Licht, unten Schatten, in der Mitte die Narbe eines Würzelchens
    const p = a * 3.2 + 20,
      q = y / 3 + 30;
    if (noise(Math.floor(p), Math.floor(q) + seed * 7) > 0.84) {
      const x = (frac(p) - 0.5) * 2.3,
        z = (frac(q) - 0.5) * 2.5,
        r = Math.hypot(x, z);
      if (r < 0.3) s.l -= 0.28;
      else if (r < 1) s.l += z - x * 0.5 > -0.2 ? 0.17 : 0;
      else if (r < 1.35 && z < 0.2) s.l -= 0.32;
      return;
    }
    if (Math.sin(a * 27 + 0.9 * Math.sin(y * 0.6 + seed)) > 0.78 && noise(Math.floor(a * 4 + 50), Math.floor(y * 0.45 + 40) + seed) > 0.45) s.l -= 0.09;
  };
/** Wurzelglied: an den Knoten schnürt es sich ein, dazwischen laufen Fasern; zum Ende hin erdig */
const root =
  (seed: number, soil = 0.75) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    if (s.t > soil + 0.035 * Math.sin(a * 3 + seed) + 0.02 * Math.sin(a * 8)) {
      earth(s, a * 2.4 + seed * 5, s.y);
      return;
    }
    const u = frac(s.t * 3.4 + seed * 0.37 + 0.035 * Math.sin(a * 2 + seed));
    s.l = Math.min(0.95, s.l + 0.045);
    if (u < 0.1) s.l -= 0.48;
    else if (u < 0.24) s.l -= 0.14;
    else if (u < 0.42) s.l += 0.12;
    else if (u > 0.93) s.l += 0.07;
    const f = Math.sin(a * 5 + seed * 2 + 1.1 * Math.sin(s.y * 0.5 + seed));
    if (u > 0.2 && f > 0.82) s.l -= 0.26;
    else if (u > 0.42 && f < -0.9) s.l += 0.07;
  };
/** Die Schnittfläche: dieselben Ringe, von der Mitte laufen Strahlen hinaus, und sie ist feucht. u, w = Ort auf ihr, r = Abstand vom Mark */
const cut = (u: number, w: number, r: number): Col => {
  const a = Math.atan2(u, w);
  r += 0.012 * Math.sin(a * 5 + 1) + 0.008 * Math.sin(a * 11);
  if (r > 0.93) return BEET[r > 0.965 ? 0 : 1];
  const ray = Math.sin(a * 23 + 1.4 * Math.sin(r * 9));
  if (r < 0.13) return ray > 0.55 && r > 0.05 ? RING : CORE;
  const k = frac(r * 4.2);
  if (k < 0.34) return ray > 0.72 ? BEET[5] : k > 0.12 && k < 0.24 && ray < -0.3 ? CORE : RING;
  if (k < 0.42) return BEET[5];
  if (k < 0.72) return ray > 0.8 ? BEET[5] : BEET[4];
  return ray > 0.5 ? BEET[2] : BEET[3];
};
/** Die Rinde einer Scheibe: ringsum ein Stück Runzel, hier und da eine Kerbe quer */
const rind = (s: Spot, i: number): void => {
  const a = Math.atan2(s.x, s.y),
    f = s.z - 0.5 * Math.sin(a * 4 + i) - 0.2 * Math.sin(a * 11);
  s.l = Math.min(0.92, s.l * 0.95);
  if (Math.abs(f) < 0.3) s.l -= 0.3;
  else if (f > 0.3 && f < 0.8) s.l += 0.1;
  if (noise(Math.floor(a * 7 + 40), i + 3) > 0.72 && frac(a * 7) < 0.22) s.l -= 0.24;
};
/** Das Blatt: eine helle Mittelrippe, davon gehen die Adern schräg nach vorn ab, dazwischen wölbt es sich. i = das wievielte, wide = so breit */
const veined =
  (i: number, wide: number) =>
  (s: Spot): void => {
    const q = Math.abs(s.x);
    s.l = Math.min(0.95, s.l + 0.1);
    if (q < 0.32) {
      s.l += 0.24;
      return;
    }
    if (q < 0.8) {
      s.l -= s.x > 0 ? 0.2 : 0.06;
      return;
    }
    const k = frac((s.y - q * 0.95 + i * 0.7) / 2.1);
    if (k < 0.24) s.l += 0.13;
    else if (k > 0.76) s.l -= 0.2;
    // (der Rand ist gewellt, wie auf Entfernung auch)
    if (Math.sin(s.y * 1.5 + q * 1.4 + i) > 0.55 && q > wide * 0.45) s.l -= 0.13;
  };
/** Ein Dorn: am Grund ist er dunkel, eine Seite liegt im Schatten, daneben läuft ein heller Grat zur Spitze */
const spike = (s: Spot): void => {
  s.l = Math.min(0.92, s.l + 0.1);
  if (s.t < 0.05) s.l -= 0.34;
  else if (s.t < 0.17) s.l -= 0.18;
  else if (s.nx > 0.5) s.l -= 0.26;
  else if (s.nx > -0.55 && s.nx < 0.1 && s.nz > 0) s.l += 0.1;
};
/** Die Kralle: ein erdiger Finger, dann der Dorn mit einem Grat */
const talon = (s: Spot): void => {
  if (s.t < 0.43 + 0.05 * Math.sin(s.nx * 4)) {
    s.l += 0.12;
    earth(s, s.nx * 2 + s.nz, s.y);
  } else if (s.t < 0.5) s.l -= 0.34;
  else s.l += s.nx > 0.4 ? -0.24 : Math.abs(s.nx + 0.1) < 0.28 ? 0.04 : -0.08;
};
/** Der Rachen: zum Schlund hin schwarz, am Gaumen laufen Falten hinein. d = Abstand vom Schlund (0..1) */
const throat = (s: Spot, d: number): Col => {
  const a = Math.atan2(s.x, s.y),
    f = Math.sin(a * 13 + 0.6 * Math.sin(d * 9));
  d += 0.03 * f;
  if (d < 0.5) return BEET[0];
  if (d < 0.78) return BEET[f > 0.7 && d > 0.6 ? 2 : 1];
  return BEET[f > 0.6 ? 3 : f < -0.75 ? 1 : 2];
};
/** Die Zunge: eine Furche in der Mitte, Warzen, ein Streifen Glanz */
const tongue = (s: Spot): Col | void => {
  s.l = Math.min(0.94, s.l + 0.13);
  const q = Math.abs(s.x);
  if (q < 0.3 && s.t > 0.1) s.l -= 0.24;
  else if (noise(Math.floor(s.x * 2 + 30), Math.floor(s.y * 2 + 30)) > 0.8) s.l -= 0.13;
  if (s.nx < -0.34 && s.nx > -0.6 && s.nz > 0.3 && s.t > 0.35 && s.t < 0.85) return GLOSS;
};
/** Der Knoten, wo der Einäugigen ein Auge fehlt: Ring um Ring zugewachsen */
const knot = (s: Spot): void => {
  const r = Math.hypot(s.x, s.y * 1.05) + 0.14 * Math.sin(Math.atan2(s.x, s.y) * 3 + 1);
  s.l = Math.min(0.9, s.l * 0.95);
  if (r < 0.5 && Math.abs(s.y) < 0.35) s.l -= 0.4;
  else if (Math.abs(r - 1.25) < 0.27 || Math.abs(r - 2.1) < 0.26) s.l -= 0.3;
  else if (r > 1.5 && r < 1.85) s.l -= 0.08;
  else if (r > 2.35) s.l += 0.06;
};
/** Würzelchen: eine Faser hell, eine dunkel */
const hair = (s: Spot): void => {
  s.l += 0.12 + (s.nx > 0.35 ? -0.2 : s.nx < -0.1 && s.nx > -0.6 ? 0.1 : 0);
  if (frac(s.t * 3.3) < 0.2) s.l -= 0.14;
};
/** Eine Beere: oben links ein Glanzpunkt, unten der dunkle Rest der Blüte */
const berry = (s: Spot): Col | void => {
  s.l = Math.min(0.88, s.l * 0.95);
  if (s.nx < -0.18 && s.nx > -0.55 && s.ny > 0.38 && s.ny < 0.78) return THORN[4];
  if (Math.hypot(s.nx - 0.1, s.ny + 0.62) < 0.24 && s.nz > 0) return BERRY[0];
};

// ---------------------------------------------------------------- Laub

/** Ein Blatt: Stiel, Spreite, Spitze. d = wohin es wächst; es biegt sich, je welker, desto tiefer */
function leaf(p: Puppet, from: V3, d: V3, size: number, q: Pose, i: number, col: Col[], group: number): void {
  const w = q.lp[0];
  const beat = Math.sin(q.wave * TAU + i * 1.9);
  const wind: V3 = [q.wind[0] + 0.12 * beat, q.wind[1], q.wind[2] + 0.1 * Math.cos(q.wave * TAU + i * 1.3)];
  let a = from,
    u = norm(add(d, mul(wind, 0.25)));
  const len = [4.6, 6.2, 5.6],
    wide = [0, 3.5, 2.5];
  for (let k = 0; k < 3; k++) {
    u = norm(add(add(u, mul(wind, 0.42 * k)), [0, -(0.1 + 0.95 * w) * k * 0.62, 0]));
    const b = add(a, mul(u, len[k] * size));
    // (was im Boden steckte, legt sich obenauf)
    if (b[1] < 1.2) b[1] = 1.2;
    if (k === 0) p.limb(a, b, 1.3, 1.1, [0, 0, 1], col, { group, tex: je(null, (s) => void (s.l += s.nx > 0.3 ? -0.2 : Math.abs(s.nx + 0.2) < 0.25 ? 0.12 : 0)) });
    else {
      let x = cross(u, add(d, [0, 0.001, 0.02]));
      if (Math.hypot(...x) < 0.05) x = cross(u, [0.3, 0, 1]);
      x = norm(x);
      const M: M3 = [x, u, cross(x, u)];
      const W = wide[k] * size,
        L = len[k] * size * 0.66;
      p.ball(M, mix(a, b, 0.5), [0, 0, 0], [W, L, 0.9], col, {
        group,
        // die Mittelrippe hell, der Rand gewellt
        tex: je((s) => {
          if (Math.abs(s.x) < 0.7) s.l += 0.22;
          else if (Math.sin(s.y * 1.5 + Math.abs(s.x) * 1.4 + i) > 0.55) s.l -= 0.16;
        }, veined(i, W)),
        // (fein sieht man die Wellen auch am Umriss)
        clip: (x, y, _, z) => z <= 1 || Math.abs(x) < W * Math.sqrt(Math.max(0, 1 - (y / L) ** 2)) - 0.5 * Math.max(0, Math.sin(y * 3 + i)),
      });
    }
    a = b;
  }
}

/** Der Schopf: hinten hängt er ihm wie eine Mähne über den Buckel, vorn in die Stirn; side = nur die Blätter auf dieser Seite (0 = alle) */
const LEAVES = [[0, 0.28, 0.95], [0.75, 0.75, 0.8], [-0.95, 0.85, 0.72], [1.75, 0.95, 1.05], [-1.85, 0.9, 1.12], [2.65, 0.95, 1.3], [-2.75, 0.8, 1.22], [3.3, 0.45, 1.12]] as const;
function crown(p: Puppet, M: M3, o: V3, q: Pose, side = 0): void {
  const B = q.worn;
  LEAVES.forEach(([a, lean, big], i) => {
    if (B && (i === 1 || i === 7)) return;
    const out = lean * (B ? 1.25 : 1);
    const d: V3 = [Math.sin(a) * out, 0.62 + 0.2 * noise(i, 3 + B), Math.cos(a) * out - 0.18];
    if (side && d[0] * side < 0) return;
    const w = Math.min(1, q.lp[0] + 0.2 + (B ? 0.3 : 0) + 0.12 * noise(i, 5));
    leaf(p, at(M, o, [Math.sin(a) * 2.4, 0, Math.cos(a) * 2.4]), turn(M, norm(d)), big * (B ? 0.8 : 0.86), { ...q, lp: [w, 0, 0] }, i, B && i % 3 !== 1 ? SERE : LEAF, 40 + i);
  });
  // die andere trägt Beeren
  if (B) for (let i = 0; i < 3; i++) {
    const s = i - 1;
    if (side && s * side < 0) continue;
    const t = at(M, o, [s * 3.4 + 0.7 * Math.sin(q.wave * TAU + i), 4.6 - Math.abs(s) * 1.6, 3.2]);
    p.limb(at(M, o, [s, 0, 1]), t, 0.7, 0.6, M[2], SERE, { group: 50 });
    p.ball(M, t, [0, 0.8, 0], [1.8, 1.8, 1.8], BERRY, { group: 51 + i, tex: je(null, berry) });
  }
}

// ---------------------------------------------------------------- Der Leib

/** Liegt dieser Ort des Leibs über dem Boden? (eingepflanzt steht der Rest nicht mehr da) */
const above = (M: M3, o: V3, c: V3) => (x: number, y: number, z: number): boolean => o[1] + turn(M, [x + c[0], y + c[1], z + c[2]])[1] > 0.2;

/** So hoch sitzt die Oberlippe */
const LIP = -1.6;
/** Rumpf und Gesicht. side: 0 = ganz, 1/-1 = nur seine linke bzw. rechte Hälfte */
function trunk(p: Puppet, M: M3, o: V3, q: Pose, side = 0): void {
  const B = q.worn,
    col = B ? RUSSET : ROOT,
    open = q.slide;
  const sunk = q.stowed & SUNK;
  const half = (x: number): boolean => !side || x * side > 0;
  // das Maul: so hoch klafft es an dieser Stelle
  const gap = 1 + 3.6 * open,
    mid = LIP - gap;
  const mouth = (x: number, y: number, z: number): boolean => z > 0 && Math.abs(y - mid) < gap * Math.sqrt(Math.max(0, 1 - (x / 9.6) ** 2));
  const lump = (c: V3, h: V3, seed: number): void => {
    const over = above(M, o, c);
    p.ball(M, o, c, h, col, { group: 1, tex: je(skin(seed, c[1]), hide(seed, c[1])), clip: (x, y, z) => half(x + c[0]) && !mouth(x + c[0], y + c[1], z + c[2]) && (!sunk || over(x, y, z)) });
  };
  lump([0, 2.8, 1], [10, 9.8, 9.2], 1);
  lump([0.8, -8, -0.8], [7.4, 8.6, 7], 2);
  // der Buckel, und Schultern, von denen keine der anderen gleicht: da setzen die Arme an
  lump([-1.6, 3.6, -5.6], [7.6, 8, 6], 6);
  if (half(1)) lump([8.6, 0.4, -1.4], [4.8, 5.2, 4.8], 4);
  if (half(-1)) lump([-8, -1.6, -1], [3.8, 4, 4], 3);
  // der Wulst um den Schopf
  lump([0.4, 11, -1.4], [4.6, 2.6, 4.8], 5);

  if (side) {
    // aufgespalten: Ringe wie bei einer Rübe, darunter läuft die Faser in die Beine
    p.ball(M, o, [0, -1.6, -0.2], [0.8, 14, 9.6], BEET, { group: 9, tex: je((s) => rings(Math.hypot(s.y / 14, s.z / 9.6)), (s) => cut(s.y / 14, s.z / 9.6, Math.hypot(s.y / 14, s.z / 9.6))) });
    if (open > 0.1) return;
  }
  if (!sunk) maw(p, M, o, q, side);
  eyes(p, M, o, q, side);
}

/** Das Maul: der Rachen, oben Dornen, unten der Kiefer mit noch mehr Dornen, und daran ein Bart aus Würzelchen */
function maw(p: Puppet, M: M3, o: V3, q: Pose, side: number): void {
  const B = q.worn,
    col = B ? RUSSET : ROOT,
    open = q.slide,
    gap = 1 + 3.6 * open,
    mid = LIP - gap;
  const half = (x: number): boolean => !side || x * side > 0;
  p.ball(M, o, [0, mid, 1.6], [9, gap + 0.6, 7.2], BEET, {
    group: 8,
    clip: half,
    tex: (s) => {
      const d = Math.hypot(s.x / 9, s.y / (gap + 0.6));
      return s.k > 1 ? throat(s, d) : d < 0.5 ? BEET[0] : d < 0.78 ? BEET[1] : BEET[2];
    },
  });
  if (open > 0.45 && !side) p.limb(at(M, o, [0, mid - gap * 0.5, 4]), at(M, o, [1.2, mid - gap * 0.85, 10.5]), 2.6, 1.7, M[1], BEET, { group: 10, tex: je((s) => void (s.l += 0.12), tongue) });
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.36,
      x = 8.9 * Math.sin(a);
    if (!half(x || side)) continue;
    const r: V3 = [x, LIP + 0.9, 1.4 + 8.4 * Math.cos(a)];
    p.limb(at(M, o, r), at(M, o, [x * 1.02, r[1] - 3.4 - 2.6 * noise(i, 4 + B), r[2] + 0.5]), 1.3, 0.35, M[2], THORN, { group: 11, tex: je(null, spike) });
  }
  const J = times(M, rot(0, 34 * open, 0)),
    h: V3 = at(M, o, [0, LIP - 1.2 - 1.6 * open, -1.6]);
  let was: V3 | null = null;
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) * 0.6;
    const r: V3 = [9.9 * Math.sin(a), -2.3, 1.8 + 9.9 * Math.cos(a)];
    if (was && half(r[0] + was[0])) p.limb(at(J, h, was), at(J, h, r), 2.3, 2.3, J[1], col, { group: 1, tex: je(twig(i, 2), root(i, 2)) });
    was = r;
  }
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) * 0.4,
      x = 9.6 * Math.sin(a);
    if (!half(x)) continue;
    const tusk = i === 1 || i === 4 ? 2 : 0;
    const r: V3 = [x, -1.2, 1.8 + 9.7 * Math.cos(a)];
    p.limb(at(J, h, r), at(J, h, [x * 1.04, 2 + tusk + 1.8 * noise(i, 6 + B), r[2] + 0.3]), 1.35, 0.35, J[2], THORN, { group: 12, tex: je(null, spike) });
  }
  // der Bart
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.42,
      x = 8.2 * Math.sin(a);
    if (!half(x || side)) continue;
    let b = at(J, h, [x, -4, 1.6 + 8.4 * Math.cos(a)]);
    for (let k = 0; k < 2; k++) {
      const n = add(b, mul(norm(add(mul(q.wind, 0.35 * (k + 1)), [0.35 * Math.sin(q.wave * TAU + i * 2 + k), -1, 0.1])), 3 + 1.6 * noise(i, 8 + k)));
      if (n[1] < 1) n[1] = 1;
      p.limb(b, n, k ? 0.9 : 1.2, k ? 0.4 : 0.9, M[2], SOIL, { group: 15, tex: je((z) => void (z.l += 0.16), hair) });
      b = n;
    }
  }
}

/** Die Nase, die Augen, die Brauen */
function eyes(p: Puppet, M: M3, o: V3, q: Pose, side: number): void {
  const B = q.worn,
    col = B ? RUSSET : ROOT;
  const half = (x: number): boolean => !side || x * side > 0;
  // die Nase: ein Würzelchen
  if ((!side || side > 0) && !(q.stowed & SUNK)) {
    const a = at(M, o, [0.2, 2.6, 9.4]),
      b = at(M, o, [0.6, 1.9, 13.6]),
      c = at(M, o, B ? [-0.8, 3.4, 15.4] : [1.4, -0.6, 16.6]);
    p.limb(a, b, 2.1, 1.5, M[1], col, { group: 6, tex: je(twig(2, 2), root(2, 2)) });
    p.limb(b, c, 1.5, 0.6, M[1], col, { group: 6, tex: je(twig(3, 2), root(3, 2)) });
  }
  // Astlöcher als Augen, darin glimmt es; darüber die Brauen
  const hot = q.off ? 0 : q.lp[1];
  for (const s of [1, -1]) {
    if (!half(s)) continue;
    const blind = B && s < 0;
    const r = B && s > 0 ? 3.3 : s > 0 ? 3 : 2.4;
    const c: V3 = [s * 4.3, 5.2, 8.1];
    if (blind) {
      // hier ist nur ein Knoten
      p.ball(M, o, c, [2.9, 2.7, 2.6], col, { group: 13, tex: je((z) => void (Math.floor(Math.hypot(z.x, z.y) * 0.9) % 2 ? (z.l -= 0.24) : 0), knot) });
      continue;
    }
    p.ball(M, o, c, [r, r, 2.6], [HOLE], {
      group: 13,
      tex: (z) => {
        const d = Math.hypot(z.x + s * 0.5, z.y + 0.3) / r;
        if (z.k > 1) {
          // die Wand der Höhle hat Ringe, kaum heller als das Loch; die Glut flackert und hat einen Kern
          const e = Math.hypot(z.x, z.y) / r;
          if (e > 0.88) return frac(z.z * 0.8 + 0.1 * Math.sin(Math.atan2(z.x, z.y) * 5)) < 0.36 ? col[1] : HOLE;
          const g = d * (1 + 0.07 * Math.sin(Math.atan2(z.x, z.y) * 5 + s));
          if (hot <= 0.05) return HOLE;
          return g < 0.08 + 0.14 * hot ? HEART : g < 0.3 + 0.3 * hot ? EYE1 : g < 0.55 + 0.25 * hot ? EYE0 : g < 0.68 + 0.26 * hot ? EMBER : HOLE;
        }
        return hot > 0.05 && d < 0.3 + 0.3 * hot ? EYE1 : hot > 0.05 && d < 0.55 + 0.25 * hot ? EYE0 : HOLE;
      },
    });
    p.limb(at(M, o, [s * 1.3, 5.9, 10.6]), at(M, o, [s * 8.2, 9.4 + s * 0.8, 7.2]), 1.6, 1.8, M[2], col, { group: 14, tex: je(twig(4 + s, 2), root(4 + s, 2)) });
  }
}

/** Drei Wurzelfinger (oder Zehen) am Ende eines Glieds */
function claws(p: Puppet, a: V3, d: V3, wide: V3, len: number, group: number): void {
  for (let i = -1; i <= 1; i++) p.limb(a, add(a, add(mul(d, len * (i ? 0.9 : 1.1)), mul(wide, i * len * 0.55))), 1.2, 0.4, [0, 1, 0], THORN, { group, tex: je((s) => void (s.t < 0.45 ? ((s.ramp = SOIL), (s.l += 0.12)) : (s.l -= 0.08)), talon) });
}

function limbs(p: Puppet, M: M3, o: V3, q: Pose, side = 0): void {
  const col = q.worn ? RUSSET : ROOT;
  for (const s of [1, -1] as const) {
    if (side && s !== side) continue;
    if (q.stowed & SUNK) {
      // eingegraben: nur eine Hand ragt noch heraus und greift ins Leere
      if (s < 0) continue;
      const e: V3 = [15, 0.5, 6],
        h = q.hl;
      p.limb(e, h, 2.1, 1.5, [0, 0, 1], col, { group: 22, tex: je(twig(13, 0.72), root(13, 0.72)) });
      claws(p, h, norm(add(norm(sub(h, e)), [0, 0, 0.35])), [1, 0, 0], 7, 24);
      continue;
    }
    {
      // Beine
      const j = at(M, o, [s * 4.6, -12, -0.4]);
      const f = s > 0 ? q.fl : q.fr;
      const T = q.fm ? times(M, rot(...(s > 0 ? q.tl : q.tr))) : rot(...(s > 0 ? q.tl : q.tr));
      let a = q.fm ? at(M, o, f) : f;
      // (liegt er, bleiben Fuß und Knie über dem Boden)
      if (a[1] < 1.6) a = [a[0], 1.6, a[2]];
      const k = joint(j, a, 7.6, 7.6, turn(M, norm(s > 0 ? q.kl : q.kr)));
      if (k[1] < 2.6) k[1] = 2.6;
      const far = Math.hypot(...sub(a, k));
      if (far > 8.4) a = add(k, mul(sub(a, k), 8.4 / far));
      p.limb(j, k, 3.4, 2.5, M[2], col, { group: 20, tex: je(twig(6 + s, 2), root(6 + s, 2)) });
      p.limb(k, a, 2.5, 1.6, M[2], col, { group: 20, tex: je(twig(8 + s, 0.55), root(8 + s, 0.55)) });
      claws(p, a, norm(add(T[2], mul(T[1], -0.25))), T[0], 4.8, 21);
    }
    // Arme: lang, knotig, mit einem Nebenwürzelchen am Ellbogen
    const sh = at(M, o, [s * 10.4, -1, -0.6]);
    let h = s > 0 ? q.hl : q.hd;
    if (q.hm) h = at(M, o, h);
    if (h[1] < 1.6) h = [h[0], 1.6, h[2]];
    const e = joint(sh, h, 11, 11.5, turn(M, norm(s > 0 ? q.el : q.er)));
    if (e[1] < 1.6) e[1] = 1.6;
    const far = Math.hypot(...sub(h, e));
    if (far > 12) h = add(e, mul(sub(h, e), 12 / far));
    p.limb(sh, e, 2.7, 1.8, M[2], col, { group: 22, tex: je(twig(10 + s, 2), root(10 + s, 2)) });
    p.limb(e, h, 2, 1.5, M[2], col, { group: 22, tex: je(twig(12 + s, 0.72), root(12 + s, 0.72)) });
    const d = norm(sub(h, e));
    p.limb(e, add(e, add(mul(d, -4.6), [0, -1.6, 0])), 1.3, 0.4, M[2], SOIL, { group: 23, tex: je(null, hair) });
    let w = cross(d, M[2]);
    if (Math.hypot(...w) < 0.2) w = M[0];
    claws(p, h, norm(add(d, mul(M[2], 0.25))), norm(w), 7.6, 24);
  }
}

// ---------------------------------------------------------------- Was von ihm übrig bleibt

/** Zwei Hälften: sie klappen auseinander wie ein Scheit und bleiben auf dem Rücken liegen, die Schnittfläche nach oben */
function halves(p: Puppet, q: Pose, t: number): void {
  for (const s of [1, -1]) {
    const f = toss(add(q.gp, [s * 2, 0, 0]), [s * (2.2 + (s > 0 ? 0.5 : 0)), 3.2, s * 0.7], 8.4, t);
    const rock = f.k < 1 ? 0 : 9 * Math.sin((t - 8) * 1.1) * Math.exp(-Math.max(0, t - 8) * 0.35);
    const M = rot(s * 26 * f.k, -10 * f.k, -s * (70 * f.k + rock));
    const o = f.at;
    const g: Pose = { ...q, off: 1, slide: 0, hm: 1, fm: 1, fl: [6 - 3 * f.k, -24, 5], fr: [-6 + 3 * f.k, -24, 5], hl: [19, 9 - 14 * f.k, 6], hd: [-19, 9 - 14 * f.k, 6], lp: [0.25 + 0.5 * f.k, 0, 0], wind: [0, 0.5 * (1 - f.k), 0] };
    trunk(p, M, o, g, s);
    limbs(p, M, o, g, s);
    crown(p, M, at(M, o, [s, 12.6, -0.8]), g, s);
  }
}

/** In Scheiben: Rübenscheiben, Arme, Beine, und die Blätter segeln hinterher */
function slices(p: Puppet, q: Pose, t: number, F: number): void {
  const col = q.worn ? RUSSET : ROOT;
  const go = (from: V3, vel: V3, r: number): { at: V3; k: number } => toss(add(q.gp, from), [vel[0] * F, vel[1] * (0.4 + 0.6 * F), vel[2] * F], r, t);
  for (let i = 0; i < 7; i++) {
    const w = i * 2.4 + 0.6,
      y = 11 - i * 3.6,
      R = [6.5, 9.6, 11, 10.4, 9, 7.4, 5][i];
    const o = go([0, y, 0], [Math.cos(w) * (2 + 1.6 * noise(i, 3)), 3 + 3.6 * noise(i, 5) + 0.12 * y, Math.sin(w) * (1.8 + 1.4 * noise(i, 6))], 2.2);
    // (sie liegen flach, aber nie ganz: sonst wären sie aus Augenhöhe nur ein Strich)
    const M = rot(i * 70 + 160 * o.k, 62 * o.k + 300 * (1 - o.k) * (i & 1 ? 1 : -1) * noise(i, 7), 30 * noise(i, 8) - 15);
    p.tube(M, o.at, [0, 0, 0], R * 0.86, 1.5, col, { group: 60 + i, tex: je((s) => (Math.abs(s.nz) > 0.7 ? rings(Math.hypot(s.x, s.y) / (R * 0.86)) : undefined), (s) => (Math.abs(s.nz) > 0.7 ? cut(s.x, s.y, Math.hypot(s.x, s.y) / (R * 0.86)) : rind(s, i))) });
  }
  for (let i = 0; i < 4; i++) {
    const s = i & 1 ? -1 : 1,
      arm = i < 2;
    const o = go([s * 9, arm ? 0 : -14, 0], [s * (3.2 + noise(i, 9)), 3.4 + 2.6 * noise(i, 10), (noise(i, 11) - 0.4) * 4], 1.8);
    const M = rot(s * 60 + 200 * o.k, 0, s * (400 * (1 - o.k) + 82));
    const a = at(M, o.at, [0, 6, 0]),
      b = at(M, o.at, [1.6, -6, 1]);
    if (a[1] < 1.6) a[1] = 1.6;
    if (b[1] < 1.6) b[1] = 1.6;
    p.limb(a, b, arm ? 2.2 : 3.2, 1.7, M[2], col, { group: 70 + i, tex: je((z) => (z.t < 0.08 ? BEET[4] : twig(i, 0.7)(z)), (z) => (z.t < 0.08 ? cut(z.x, z.z, Math.hypot(z.x, z.z) / (arm ? 2.35 : 3.4)) : root(i, 0.7)(z))) });
    claws(p, b, norm(sub(b, a)), M[0], 5, 74 + i);
  }
  for (let i = 0; i < 6; i++) {
    // die Blätter sind leicht: sie trudeln herunter
    const w = i * 1.05,
      fall = Math.min(1, t / (9 + 3 * noise(i, 12)));
    const r = (3 + 3.2 * F * Math.sqrt(t)) * (0.7 + 0.6 * noise(i, 13));
    const y = Math.max(1.6, (q.gp[1] + 14 + 9 * Math.sin(Math.min(1, t / 3) * 1.57)) * (1 - fall * fall));
    const M = rot(w * 57 + 40 * Math.sin(t * 0.9 + i) * (1 - fall), 78 * fall + 60 * (1 - fall) * Math.sin(t * 0.8 + i * 2), 40 * Math.sin(t * 1.1 + i) * (1 - fall));
    p.ball(M, [q.gp[0] + Math.cos(w) * r, y, q.gp[2] + Math.sin(w) * r], [0, 0, 0], [3.4, 6.4, 1], q.worn && i % 3 !== 1 ? SERE : LEAF, { group: 80 + i, tex: je((s) => void (Math.abs(s.x) < 0.7 ? (s.l += 0.22) : 0), veined(i, 3.4)) });
  }
}

/** Ein Ring aufgeworfener Erde um einen, der sich eingegraben hat */
function mound(p: Puppet, k: number): void {
  for (let i = 0; i < 11; i++) {
    const a = i * 0.571 + 0.2,
      r = 10.6 + 1.6 * noise(i, 2);
    const h = (1.5 + 1.7 * noise(i, 5)) * k;
    p.ball(rot(i * 40, 0, 0), [Math.sin(a) * r, h * 0.5, Math.cos(a) * r], [0, 0, 0], [3 + noise(i, 7), h, 2.7], SOIL, { group: 90 + (i % 2), tex: je((s) => void (noise(Math.floor(s.x + 20), Math.floor(s.z + 20)) > 0.6 ? (s.l += 0.16) : 0), (s) => earth(s, s.x + i * 7, s.z + s.y)) });
  }
}

// ---------------------------------------------------------------- Das Ganze

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BEET;
  p.shades = SHADES;
  const M = rot(...q.hr),
    o = q.hip;
  p.muzzle = at(M, o, [0, 5.8, 11]);
  const t = q.lr[1];
  if (q.stowed & SPLIT) halves(p, q, t);
  else if (q.stowed & SLICED) slices(p, q, t, q.lr[0]);
  else {
    trunk(p, M, o, q);
    limbs(p, M, o, q);
    crown(p, M, at(M, o, [0, 12.6, -0.8]), q);
    if (q.stowed & SUNK) mound(p, Math.min(1, t / 3));
  }
  if (q.hurt) p.wounds.push({ at: at(M, o, [3, 1, 10]), r: q.hurt });
  if (q.spray > 0) for (let i = 0; i < 16; i++) {
    const w = i * 2.4,
      r = (3 + 11 * q.spray) * (0.35 + noise(i, 31));
    p.drops.push({ at: add(q.stowed ? q.gp : o, [Math.cos(w) * r, 3 + Math.sin(w) * r * 0.9 - 4 * q.spray * q.spray, 6 + r * 0.4]), size: noise(i, 32) > 0.35 + 0.3 * q.spray ? 2 : 1 });
  }
  return p;
}

// ---------------------------------------------------------------- Haltungen

const REST: Part = {
  hip: [0, STAND, 0], hr: [0, 4, 0], fl: [6.4, 1.8, 1.6], fr: [-6.4, 1.8, -0.6], tl: [18, 0, 0], tr: [-18, 0, 0], kl: [0.7, 0, 1], kr: [-0.7, 0, 1],
  hl: [17, 9, 6], hd: [-17, 9, 6], el: [1, 0.1, -0.5], er: [-1, 0.1, -0.5], lp: [0.1, 0.55, 0], lr: [1, 0, 0], gp: [0, STAND, 0], wind: [0, 0, 0], slide: 0.06,
};
const im = (...o: Part[]): Pose => pose(REST, ...o);

/** Watschelnd: Phase, nach vorn, Höhe des Knöchels, Neigung */
const TODDLE = [
  [0, 7.5, 1.9, -12],
  [0.14, 4.6, 1.8, 0],
  [0.4, -3, 1.8, 0],
  [0.55, -7.4, 3, 24],
  [0.72, -2, 7, 20],
  [0.88, 5.4, 5.4, -10],
];

function moves(): Partial<Record<MoveName, Move>> {
  const s = (ph: number, k = 1): number => Math.sin(ph * k * TAU);
  const idle = (ph: number, ...o: Part[]): Pose => im({ hip: [0.6 * s(ph), STAND + 0.7 * s(ph), 0], hr: [3 * s(ph), 5, 4 * s(ph + 0.25)], hl: [17, 9 + s(ph), 6], hd: [-17, 9 - s(ph), 6], wave: ph, slide: 0.08 + 0.06 * s(ph + 0.3) }, ...o);
  const walk = (ph: number): Pose => {
    const [az, ay, at0] = loop(TODDLE, ph),
      [bz, by, bt] = loop(TODDLE, ph + 0.5);
    return im({
      hip: [1.4 * s(ph + 0.12), STAND + 0.8 + 0.9 * Math.abs(s(ph + 0.1)), 0], hr: [9 * s(ph), 10, 11 * s(ph + 0.12)], fl: [5.8, ay, az], fr: [-5.8, by, bz], tl: [10, at0, 0], tr: [-10, bt, 0],
      hl: [17, 14 + 3 * s(ph), 5 - 8 * s(ph + 0.25)], hd: [-17, 14 - 3 * s(ph), 5 + 8 * s(ph + 0.25)], wave: ph, wind: [0.2 * s(ph), 0, -0.45], slide: 0.12 + 0.08 * s(ph, 2),
    });
  };
  /** Er schwingt sich auf den Armen voran: Hände auf, Beine durch, landen, abstoßen, und wieder nach vorn greifen */
  const run = (ph: number): Pose => {
    const [hz, hy, y, z, pitch, fz, fy, ft, mouth] = loop(
      [
        // Phase, Hand vor, Hand hoch, Leib hoch, Leib vor, Neigung, Fuß vor, Fuß hoch, Zehen, Maul
        [0, 16, 1.8, 22.5, 0, 26, -11, 7, 60, 0.3],
        [0.13, 9, 1.6, 25, 1, 12, -7, 11, 46, 0.12],
        [0.27, 1, 1.6, 27, 1.5, -6, 4, 11.5, 0, 0.08],
        [0.42, -8, 2.4, 25.5, 0.5, -16, 13, 6, -26, 0.1],
        [0.55, -14, 9, 21.5, 0, 2, 9, 1.8, 0, 0.14],
        [0.7, -4, 24, 23.5, 1, 18, -2, 1.8, 14, 0.4],
        [0.85, 12, 20, 27, 1, 27, -10, 3.4, 52, 0.62],
      ],
      ph,
    );
    return im({
      hip: [0, y - 2, z], hr: [5 * s(ph), pitch, 5 * s(ph + 0.2)], fl: [5.6, fy, fz + 1.4], fr: [-5.6, fy + 0.6, fz - 1.6], tl: [8, ft, 0], tr: [-8, ft, 0],
      hl: [14.5, hy, hz + 1.6], hd: [-14.5, hy + 0.5, hz - 1.6], el: [1, 0.2, -0.7], er: [-1, 0.2, -0.7], wave: ph, wind: [0, 0.35 * s(ph + 0.35), -1.15], slide: mouth, lp: [0, 0.75, 0],
    });
  };
  const reel = (o: Part): Pose => im({ slide: 0.55, lp: [0.45, 0.25, 0], el: [1, -0.2, 0], er: [-1, -0.2, 0] }, o);
  const dead: Part = { off: 1, lp: [0.5, 0, 0], hm: 1, fm: 1 };

  return {
    // ab und zu horcht er zur Seite; einmal kratzt er sich mit dem Fuß am Hinterkopf
    wache: { dirs: 8, poses: [0, 0.25, 0.5, 0.75].map((ph) => idle(ph)).concat([idle(0.1, { hr: [38, 0, 12], slide: 0.3 }), idle(0.6, { hr: [-34, 8, -14], hd: [-9, 38, 4], er: [-1, 0.2, 0.3], slide: 0 })]) },
    gehen: { dirs: 8, poses: eight(walk) },
    rennen: { dirs: 8, poses: eight(run) },
    // (er ist kniehoch: steht er vor einem, reckt er sich und sieht zu einem hoch)
    bereit: {
      dirs: 3,
      poses: [0, 0.5].map((ph) => im({ hip: [0, STAND + 3.4 + 0.9 * s(ph + 0.1), 1], hr: [0, -27, 3 * s(ph + 0.2)], fl: [8, 1.8, 2], fr: [-8, 1.8, -1], hl: [18, 33 + 3 * s(ph + 0.1), 11], hd: [-18, 31 - 3 * s(ph + 0.1), 11], el: [1, -0.7, -0.2], er: [-1, -0.7, -0.2], wave: ph, wind: [0, -0.3, -0.8], slide: 0.35 + 0.15 * s(ph + 0.15), lp: [0, 0.8, 0] })),
    },
    // er duckt sich, die Arme weit hinten – und springt einem mit dem Maul voran ins Gesicht
    hoch: {
      dirs: 3,
      poses: [
        im({ hip: [0, 19, -3], hr: [0, -14, 0], fl: [8, 1.8, 2], fr: [-8, 1.8, 1], hl: [18, 16, -8], hd: [-18, 16, -8], slide: 0.3, wave: 0.2, wind: [0, 0, -0.7], lp: [0, 0.9, 0] }),
        im({ hip: [0, 18.5, -4], hr: [0, -27, 0], fl: [8.4, 1.8, 1], fr: [-8.4, 1.8, 0], hl: [21, 24, -10], hd: [-21, 24, -10], slide: 0.75, wave: 0.4, wind: [0, 0, -0.9], lp: [0, 1, 0] }),
      ],
    },
    hieb: {
      dirs: 3,
      poses: [
        im({ hip: [0, 38, 8], hr: [0, -14, 0], fl: [6.5, 17, -4], fr: [-6.5, 15, -7], tl: [6, 60, 0], tr: [-6, 60, 0], hl: [15, 46, 24], hd: [-15, 46, 24], el: [1, -0.5, 0], er: [-1, -0.5, 0], slide: 1, wave: 0.1, wind: [0, -0.7, -0.7], lp: [0, 1, 0] }),
        im({ hip: [0, 36, 11], hr: [0, 2, 0], fl: [6.5, 15, -5], fr: [-6.5, 14, -7], tl: [6, 50, 0], tr: [-6, 50, 0], hl: [10, 33, 26], hd: [-10, 33, 26], el: [1, -0.4, 0], er: [-1, -0.4, 0], slide: 0, wave: 0.35, wind: [0, 0.2, -0.3], lp: [0, 1, 0] }),
        im({ hip: [2, 27, 5], hr: [24, -14, -16], fl: [7, 4, 2], fr: [-6, 6, -2], hl: [13, 24, 18], hd: [-12, 28, 16], slide: 0.05, wave: 0.6, wind: [-0.8, 0, -0.5], lp: [0, 0.9, 0] }),
        im({ hip: [-1, 22, 2], hr: [-16, -20, 10], fl: [8, 1.8, 2], fr: [-8, 1.8, 0], hl: [17, 14, 11], hd: [-16, 16, 10], slide: 0.12, wave: 0.8, wind: [0.5, 0, -0.6], lp: [0, 0.7, 0] }),
        im({ hip: [0, 24, 0], hr: [0, -24, 0], fl: [7, 1.8, 2], fr: [-7, 1.8, -1], hl: [18, 12, 8], hd: [-18, 12, 8], slide: 0.2, wave: 0.95, wind: [0, -0.2, -0.7], lp: [0, 0.6, 0] }),
      ],
    },
    treffer: {
      dirs: 8,
      poses: [
        reel({ hip: [2, 23.5, -3], hr: [-34, -8, 16], fl: [8, 1.8, 3], fr: [-4, 5, -4], hl: [21, 32, 6], hd: [-14, 34, -4], wind: [0.8, 0, -0.5], wave: 0.1, spray: 0.7, hurt: 2.6 }),
        reel({ hip: [1, 22.5, -1.5], hr: [-18, 2, 9], hl: [19, 20, 6], hd: [-16, 22, 0], wind: [0.4, 0, 0], wave: 0.3, hurt: 2.6 }),
        reel({ hip: [-2, 23.5, -3], hr: [34, -8, -16], fl: [4, 5, -4], fr: [-8, 1.8, 3], hl: [14, 34, -4], hd: [-21, 32, 6], wind: [-0.8, 0, -0.5], wave: 0.5, spray: 0.7, hurt: 2.6 }),
        reel({ hip: [-1, 22.5, -1.5], hr: [18, 2, -9], hl: [16, 22, 0], hd: [-19, 20, 6], wind: [-0.4, 0, 0], wave: 0.7, hurt: 2.6 }),
        reel({ hip: [0, 21.5, -4], hr: [0, 28, 0], fl: [6, 1.8, 3], fr: [-6, 1.8, 2], hl: [12, 18, 12], hd: [-12, 18, 12], wind: [0, 0, 0.8], wave: 0.9, spray: 0.7, hurt: 3 }),
        reel({ hip: [0, 21.5, -2], hr: [0, 16, 5], hl: [13, 13, 10], hd: [-13, 13, 10], wind: [0, 0, 0.3], wave: 0.2, hurt: 3 }),
      ],
    },
    // die Kugel spaltet ihn der Länge nach
    todR: {
      dirs: 5,
      poses: Array.from({ length: 13 }, (_, i) =>
        i < 1
          ? im({ hip: [0, STAND + 3, -2], hr: [0, -16, 0], fl: [8, 5, 3], fr: [-8, 5, 1], hl: [21, 38, 2], hd: [-21, 38, 2], slide: 0.8, spray: 0.8, hurt: 4, wind: [0, 0.4, 0.6], off: 1 })
          : im({ off: 1, stowed: SPLIT, gp: [0, STAND + 4, -2], lr: [1, i - 0.4, 0], spray: i < 4 ? 0.7 + 0.3 * i : 0 })),
    },
    // er springt senkrecht hoch und rammt sich in die Erde, aus der man ihn gezogen hat. Dann welkt das Laub
    todK: {
      dirs: 5,
      poses: Array.from({ length: 20 }, (_, i) => {
        if (i < 4) return im({
          hip: [0, [28, 36, 39, 30][i], 0], hr: [[0, 40, 150, 300][i], [-12, -4, 0, 0][i], 0], fl: [[7, 4, 2.4, 2][i], [6, 17, 17, 9][i], 0], fr: [[-7, -4, -2.4, -2][i], [6, 16, 16, 8][i], 0], tl: [0, 70, 0], tr: [0, 70, 0],
          hl: [[20, 13, 9, 9][i], [34, 54, 60, 50][i], 4], hd: [[-20, -13, -9, -9][i], [34, 54, 60, 50][i], 4], el: [1, 0.4, 0], er: [-1, 0.4, 0], slide: [0.9, 0.7, 0.4, 0.2][i], spray: i < 2 ? 0.7 + 0.5 * i : 0, hurt: 3, lp: [0, 0.5, 0], wind: [0, [0.4, -0.7, 0, 1][i], 0], wave: i * 0.3,
        });
        // er bohrt sich ein wie ein Korkenzieher; dann zuckt nur noch die Hand
        const t = i - 4;
        const w = Math.max(0, Math.min(1, (t - 5) / 8));
        return im({
          hip: [0, [6, -4, -7.5, -6][t] ?? -6.6, 0], hr: [[430, 560, 680, 726][t] ?? 720, t < 3 ? 0 : -8, t < 3 ? [5, -6, 4][t] : 0], off: t > 5 ? 1 : 0, stowed: SUNK, lr: [1, t + 1, 0], slide: 0,
          hl: [[16, 14], [15, 16], [18, 15], [13, 16], [17, 14], [19, 11], [21, 6], [22, 2.6]].map(([x, y]): V3 => [x, y, 9])[Math.min(t, 7)],
          lp: [0.52 * w, Math.max(0, 0.6 - 0.1 * t), 0], wind: [t < 4 ? [0.5, -0.6, 0.3, -0.1][t] : 0, t < 1 ? 0.8 : 0, 0], wave: 0.2 * Math.min(t, 6),
        });
      }),
    },
    // im Schwung erwischt: er kugelt dahin wie eine Rübe, die vom Wagen fällt
    todS: {
      dirs: 5,
      poses: Array.from({ length: 14 }, (_, i) => {
        const y = [27, 31, 26, 15, 13, 19, 22, 19, 14, 10.5, 12, 10.6, 10, 10][i];
        const pitch = [30, 76, 128, 184, 238, 288, 330, 356, 368, 372, 370, 370, 370, 370][i];
        const k = Math.min(1, i / 8),
          flop = [0, 0.1, 0.35, 0.7, 1.08, 1.02, 0.96, 1, 1][i - 5] ?? 0;
        return im(dead, {
          hip: [-7 * flop, y, 2 + 1.4 * Math.min(i, 9)], hr: [6 * k, pitch, 14 * k * (1 - flop) + 88 * flop], slide: i < 2 ? 0.7 : 0.35, spray: i < 2 ? 0.7 + 0.6 * i : 0, hurt: 4, wave: i * 0.21, wind: [0, 0, 0],
          fl: [9 - 3 * flop, -19 - 3 * flop, 6 - 3 * flop], fr: [-9 + 4 * flop, -21 - 3 * flop, -3 + 7 * flop], tl: [0, 30, 0], tr: [0, 30, 0],
          hl: [19 - 6 * flop, 8 - 3 * flop, 8 + 9 * flop], hd: [-19 + 11 * flop, 10 + 10 * flop, -5 + 17 * flop], el: [1, 0.3, -0.2], er: [-1, 0.3, 0.2], lp: [0.2 + 0.5 * k, 0, 0],
        });
      }),
    },
    // es reißt ihn in Scheiben
    todX: { dirs: 5, poses: Array.from({ length: 15 }, (_, i) => im({ off: 1, stowed: SLICED, gp: [0, STAND, 0], lr: [1.15, i + 0.3, 0], spray: i < 4 ? 0.5 + 0.3 * i : 0 })) },
  };
}

export const WICHT = new Figur('wi', { rennen: 1.2, gehen: 0.45 }, moves, dress, undefined, 1, true);
