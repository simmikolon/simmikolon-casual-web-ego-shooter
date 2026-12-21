// Der Schwarm: Blutschwingen – die Fledermäuse der Hölle. Sie kreisen über dem Spieler und stoßen
// auf ihn herab. Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex } from '../gfx/pix';

const OUT = hex('#0a0612');
const MAW = hex('#1c0610');
const TOOTH = hex('#f2ead3');
/** Pelz: Ruß mit einem Stich ins Violette */
const FUR = ramp('#0e0911', '#1c1322', '#2f2037', '#48334f', '#65496b');
/** Flughaut: geronnenes Blut, zum Rand hin heller */
const SKIN = ramp('#1a060d', '#33091a', '#560f22', '#7e172b', '#a92636');
/** Fingerknochen, die die Haut spannen */
const BONE = hex('#a58a8f');
const BONE_D = hex('#644b55');
const EYE0 = emi('#ff4a12');
const EYE1 = emi('#ffd84a');
const EYE2 = emi('#fffbd6');
const THROAT = emi('#ff3b4a');

type P2 = [number, number];

/** Eine Kerbe im Saum der Flughaut: zwischen zwei Fingern hängt sie durch. */
function bite(p: Pix, x: number, y: number, r: number): void {
  for (let j = Math.floor(y - r); j <= Math.ceil(y + r); j++) {
    for (let i = Math.floor(x - r); i <= Math.ceil(x + r); i++) {
      if ((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 <= r * r) p.erase(i, j);
    }
  }
}

/**
 * Ein Flügel: Arm von der Schulter zum Handgelenk, von dort spreizen sich drei Finger – dazwischen
 * spannt sich die Haut bis hinab zur Hüfte. Alle Punkte relativ zur Körpermitte, für den rechten
 * Flügel; `sx` spiegelt. `sag`: wie tief der Saum zwischen den Fingern durchhängt.
 */
function wing(p: Pix, cx: number, cy: number, sx: number, sh: P2, wr: P2, f: [P2, P2, P2], hip: P2, sag = 1.5): void {
  const X = (q: P2): number => cx + sx * q[0];
  const Y = (q: P2): number => cy + q[1];
  const pts: P2[] = [f[0], f[1], f[2], hip];
  // die Haut: außen heller, zum Leib hin dunkel
  p.tri(X(wr), Y(wr), X(f[0]), Y(f[0]), X(f[1]), Y(f[1]), SKIN[sx < 0 ? 4 : 3]);
  p.tri(X(wr), Y(wr), X(f[1]), Y(f[1]), X(f[2]), Y(f[2]), SKIN[sx < 0 ? 3 : 2]);
  p.tri(X(wr), Y(wr), X(f[2]), Y(f[2]), X(hip), Y(hip), SKIN[2]);
  p.tri(X(sh), Y(sh), X(wr), Y(wr), X(hip), Y(hip), SKIN[sx < 0 ? 2 : 1]);
  // der Saum hängt zwischen den Fingern durch
  for (let i = 0; i < 3; i++) {
    const a = pts[i],
      b = pts[i + 1];
    const mx = (a[0] + b[0]) / 2,
      my = (a[1] + b[1]) / 2;
    // nach außen, weg vom Handgelenk
    const ox = mx - wr[0],
      oy = my - wr[1];
    const ol = Math.hypot(ox, oy) || 1;
    const r = Math.min(sag, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.4);
    bite(p, cx + sx * (mx + (ox / ol) * r * 0.5), cy + my + (oy / ol) * r * 0.5, r);
  }
  // Knochen: Arm und Finger
  p.line(X(sh), Y(sh), X(wr), Y(wr), BONE);
  p.line(X(wr), Y(wr), X(f[0]), Y(f[0]), BONE);
  p.line(X(wr), Y(wr), X(f[1]), Y(f[1]), BONE_D);
  p.line(X(wr), Y(wr), X(f[2]), Y(f[2]), BONE_D);
  // die Daumenkralle am Handgelenk
  p.set(X(wr), Y(wr) - 1, TOOTH);
}

/** Leib und Kopf: ein Knäuel Pelz mit Segelohren, Glutaugen und Fängen. open: 0 zu, 1 fauchend, 2 weit aufgerissen. */
function body(p: Pix, cx: number, cy: number, open: number, big = 0): void {
  const f = FUR;
  // Füßchen
  p.set(cx - 2, cy + 5, f[3]);
  p.set(cx + 1, cy + 5, f[3]);
  p.ball(cx, cy + 1.5, 2.6 + big * 0.4, 3.4 + big * 0.3, f, 0.4);
  // Brustfell: ein heller Fleck
  p.set(cx - 1, cy + 1, f[4]);
  p.set(cx, cy + 2, f[3]);
  const hy = cy - 2.5 - big * 0.5;
  // Ohren: spitz, innen blutrot
  for (const sx of [-1, 1]) {
    p.tri(cx + sx * 0.8, hy - 1.5, cx + sx * 3.6, hy - 1, cx + sx * 3.4, hy - 6 - big, f[sx < 0 ? 3 : 2]);
    p.set(cx + sx * 2.6 - 0.5, hy - 3, SKIN[3]);
    p.set(cx + sx * 2.9 - 0.5, hy - 4, SKIN[2]);
  }
  p.ball(cx, hy, 3 + big * 0.5, 2.7 + big * 0.4, f, 0.3);
  // Augen: Glut
  for (const sx of [-1, 1]) {
    const ex = sx < 0 ? cx - 2 : cx + 1;
    p.set(ex, hy - 1, open ? EYE1 : EYE0);
    if (open === 2) {
      p.set(ex, hy - 2, EYE0);
      p.set(ex + (sx < 0 ? -1 : 1), hy - 1, EYE0);
      p.set(ex, hy - 1, EYE2);
    }
  }
  // Nase und Maul
  p.set(cx - 1, hy, f[1]);
  p.set(cx, hy, f[1]);
  if (open === 0) {
    p.set(cx - 2, hy + 1, TOOTH);
    p.set(cx + 1, hy + 1, TOOTH);
  } else {
    const mh = open === 2 ? 3 : 2;
    p.rect(cx - 2, hy + 1, 4, mh, MAW);
    p.set(cx - 2, hy + 1, TOOTH);
    p.set(cx + 1, hy + 1, TOOTH);
    if (open === 2) {
      p.set(cx - 1, hy + 2, THROAT);
      p.set(cx, hy + 2, THROAT);
      p.set(cx - 2, hy + 3, TOOTH);
      p.set(cx + 1, hy + 3, TOOTH);
    }
  }
}

/**
 * Blutschwinge im Flug: drei Stellungen des Flügelschlags (0 oben, 1 gestreckt, 2 unten) –
 * und 3: der Schrei, mit dem sie den Sturzflug ankündigt (Schwingen hoch gereckt, das Maul weit auf).
 */
function bat(pose: number): Pix {
  const p = new Pix(32, 24);
  const cx = 16;
  // der Leib wippt gegen den Schlag: Flügel unten, Leib oben
  const cy = pose === 0 ? 13 : pose === 2 ? 11 : pose === 3 ? 13 : 12;
  const W: [P2, P2, [P2, P2, P2], P2][] = [
    // oben: ein steiles V
    [
      [2, -1],
      [7, -7],
      [
        [14, -11],
        [13, -3],
        [9, 1],
      ],
      [2, 3],
    ],
    // gestreckt: fast waagerecht, die Spitzen leicht nach oben
    [
      [2, -1],
      [8, -4],
      [
        [15, -5],
        [14, 1],
        [9, 4],
      ],
      [2, 3],
    ],
    // unten: die Spitzen hängen, der Schlag ist durch
    [
      [2, -1],
      [7, -1],
      [
        [13, 6],
        [10, 8],
        [6, 7],
      ],
      [2, 3],
    ],
    // der Schrei: hoch und weit gereckt, die Haut straff
    [
      [2, -2],
      [8, -9],
      [
        [15, -12],
        [15, -4],
        [10, 2],
      ],
      [2, 3],
    ],
  ];
  const w = W[pose];
  for (const sx of [-1, 1]) wing(p, cx, cy, sx, w[0], w[1], w[2], w[3], pose === 3 ? 1.4 : 2.2);
  body(p, cx, cy, pose === 3 ? 2 : 0, pose === 3 ? 0.5 : 0);
  p.outline(OUT);
  return p;
}

/**
 * Im Sturzflug, von vorn gesehen: die Schwingen angelegt und nach hinten gerissen, der Kopf voran,
 * das Maul offen – so kommt sie auf einen zu.
 */
function stoop(): Pix {
  const p = new Pix(32, 24);
  const cx = 16,
    cy = 14;
  for (const sx of [-1, 1]) {
    wing(
      p,
      cx,
      cy,
      sx,
      [2, -1],
      [6, -7],
      [
        [8, -13],
        [11, -6],
        [9, 1],
      ],
      [2, 4],
      1.6,
    );
  }
  body(p, cx, cy, 2, 1.6);
  p.outline(OUT);
  return p;
}

export function schwarmSprites(): Record<string, Pix> {
  return {
    bat0: bat(0),
    bat1: bat(1),
    bat2: bat(2),
    batS: bat(3),
    batD: stoop(),
  };
}
