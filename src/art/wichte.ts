// Das Gewürm der Hölle: Wichte – klein, zahlreich, Kanonenfutter – und Feuerteufel, die mit
// Feuerbällen werfen. Dazu der Feuerball selbst. Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex } from '../gfx/pix';

const OUT = hex('#0a0612');
const MAW = hex('#1c0610');
const TOOTH = hex('#f2ead3');
const CLAW = hex('#d1c4ae');
/** Wicht: Haut wie gebrannter Lehm */
const CLAY = ramp('#1c0d0c', '#3d1c14', '#6b331b', '#9a5424', '#c98036', '#eeb45e');
const EYE0 = emi('#ff8a1e');
const EYE1 = emi('#fff08a');
/** Feuerteufel: verkohlt bis auf die Glut, die durch die Risse scheint */
const CHAR = ramp('#090607', '#17100f', '#2b1b18', '#432a22', '#61402f', '#83583c');
const F0 = emi('#b3160c');
const F1 = emi('#ff4a12');
const F2 = emi('#ff9a1e');
const F3 = emi('#ffd84a');
const F4 = emi('#fffbd6');

// ---------------------------------------------------------------- Wicht

/**
 * Wicht: ein Teufelchen, kaum kniehoch – Segelohren, Stummelhörner, ein Grinsen voller Zähne.
 * Einer allein ist nichts; sie kommen im Rudel. snap = er schnappt zu.
 */
function imp(phase: number, snap: boolean): Pix {
  const p = new Pix(24, 24);
  const c = CLAY,
    cx = 11;
  const bob = snap ? 1 : phase;

  // Schwanz mit Pfeilspitze: peitscht beim Rennen
  const tail = snap
    ? [
        [4, 18],
        [6, 19],
        [8, 19],
        [10, 18],
        [11, 16],
      ]
    : phase
      ? [
          [4, 17],
          [5, 18],
          [7, 18],
          [8, 17],
          [9, 15],
        ]
      : [
          [4, 18],
          [6, 19],
          [8, 18],
          [9, 16],
          [10, 14],
        ];
  for (const [x, y] of tail) p.set(cx + x, y, c[2]);
  {
    const [tx, ty] = tail[tail.length - 1];
    p.set(cx + tx, ty - 1, c[4]);
    p.set(cx + tx - 1, ty - 1, c[3]);
    p.set(cx + tx + 1, ty - 1, c[3]);
    p.set(cx + tx, ty - 2, c[5]);
  }

  // krumme Beine
  for (const sx of [-1, 1]) {
    const lift = !snap && (sx < 0 ? phase : 1 - phase) ? 1 : 0;
    p.capsule(cx + sx * 2, 17, cx + sx * 3.4, 20.5 - lift, 1.5, 1.2, c.slice(0, 4));
    p.rect(cx + sx * 3.4 - 2, 22 - lift, 4, 1, c[1]);
    p.set(cx + sx * 3.4 - 2, 22 - lift, CLAW);
    p.set(cx + sx * 3.4 + 1, 22 - lift, CLAW);
  }

  // dürre Arme mit Krallen
  for (const sx of [-1, 1]) {
    if (snap) {
      p.capsule(cx + sx * 3.5, 14, cx + sx * 7, 9, 1.2, 1, c.slice(1, 5));
      for (let k = -1; k <= 1; k++) p.set(cx + sx * 7 + k * 1.5 - 0.5, 7 - (k === 0 ? 1 : 0), CLAW);
    } else {
      const sw = (phase ? 1 : -1) * sx;
      const hy = 17.5 + sw;
      p.capsule(cx + sx * 3.5, 13.5 + bob, cx + sx * 6.5, hy, 1.2, 1, c.slice(1, 5));
      p.set(cx + sx * 6.5 - 1.5, hy + 1.5, CLAW);
      p.set(cx + sx * 6.5 + 0.5, hy + 1.5, CLAW);
    }
  }

  // Rumpf: ein Kugelbauch
  p.ball(cx, 15 + bob, 3.8, 3.4, c, 0.5);
  p.set(cx - 1, 16 + bob, c[1]);
  p.set(cx, 17 + bob, c[1]);

  // Kopf: zu groß für den Leib
  const hy = 8 + bob;
  for (const sx of [-1, 1]) {
    // Segelohren
    p.tri(cx + sx * 3, hy - 2, cx + sx * 3, hy + 2, cx + sx * 9.5, hy - 4 + (snap ? -1 : 0), c[sx < 0 ? 4 : 2]);
    p.set(cx + sx * 5.5 - 0.5, hy - 1, c[1]);
  }
  p.ball(cx, hy, 5, 4.4, c, 0.3);
  // Stummelhörner
  for (const sx of [-1, 1]) {
    p.set(cx + sx * 2.5 - 0.5, hy - 5, CLAW);
    p.set(cx + sx * 2.5 - 0.5, hy - 4, c[5]);
  }
  // Augen: groß und gierig
  for (const sx of [-1, 1]) {
    const ex = sx < 0 ? cx - 4 : cx + 2;
    p.rect(ex, hy - 2, 2, 2, EYE1);
    p.set(ex + (sx < 0 ? 0 : 1), hy - 1, EYE0);
    // (schräg gestellt: so schaut er boshaft, nicht erschrocken)
    p.set(ex + (sx < 0 ? 1 : 0), hy - 2, c[1]);
  }
  // das Grinsen
  if (snap) {
    p.rect(cx - 3, hy + 1, 6, 3, MAW);
    for (let x = -3; x < 3; x += 2) p.set(cx + x, hy + 1, TOOTH);
    for (let x = -2; x < 3; x += 2) p.set(cx + x, hy + 3, TOOTH);
    p.set(cx - 1, hy + 2, emi('#ff3b4a'));
    p.set(cx, hy + 2, emi('#ff3b4a'));
  } else {
    for (let x = -3; x <= 2; x++) p.set(cx + x, hy + 2, x & 1 ? MAW : TOOTH);
    p.set(cx - 4, hy + 1, MAW);
    p.set(cx + 3, hy + 1, MAW);
  }

  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Feuerteufel

/** Eine Flammenzunge: unten rot, oben gelb. h Pixel hoch, an der Wurzel w breit. */
function tongue(p: Pix, x: number, y: number, w: number, h: number, lean = 0): void {
  for (let i = 0; i < h; i++) {
    const t = i / Math.max(1, h - 1);
    const hw = (w / 2) * (1 - t * 0.85);
    const col = t < 0.3 ? F1 : t < 0.65 ? F2 : t < 0.9 ? F3 : F4;
    const mx = x + lean * t;
    for (let dx = -Math.floor(hw); dx <= Math.floor(hw - 0.01); dx++) p.set(mx + dx, y - i, col);
    p.set(mx - 0.5, y - i, col);
  }
}

/** Ein Feuerball in der Hand (oder im Flug): heller Kern, lodernder Rand. */
function blaze(p: Pix, cx: number, cy: number, r: number, frame: number): void {
  p.disc(cx, cy, r, r, F1);
  p.disc(cx, cy, r - 1, r - 1, F2);
  p.disc(cx, cy - 0.3, r - 2, r - 2, F3);
  if (r > 3.4) p.disc(cx, cy - 0.3, r - 3.2, r - 3.2, F4);
  // Zungen ringsum, die mit jedem Bild springen
  const n = Math.max(5, Math.round(r * 1.7));
  for (let i = 0; i < n; i++) {
    const a = ((i + (frame ? 0.5 : 0)) / n) * 6.283;
    const l = r + ((i + frame) % 2 ? 1.6 : 0.6);
    const x = cx + Math.cos(a) * l,
      y = cy + Math.sin(a) * l - 0.5;
    p.set(x - 0.5, y, (i + frame) % 3 ? F1 : F2);
    if ((i + frame) % 2) p.set(cx + Math.cos(a) * (r + 0.3) - 0.5, cy + Math.sin(a) * (r + 0.3) - 0.5, F2);
  }
  // Glutstücke, die abspringen
  p.set(cx + (frame ? r + 1.5 : -r - 2), cy - r + 1.5, F0);
  p.set(cx + (frame ? -r - 1 : r + 0.5), cy + r - 0.5, F0);
}

/**
 * Feuerteufel: ein hagerer, verkohlter Teufel mit einer Krone aus Flammen. Durch die Risse in
 * seiner Haut scheint die Glut. pose: 0/1 = läuft, 2 = holt aus (der Feuerball über dem Kopf),
 * 3 = hat geworfen.
 */
function pyro(pose: number): Pix {
  // (der Leib entsteht auf einer eigenen Tafel und rückt dann vier Pixel tiefer: darüber bleibt
  // Platz für den Feuerball, den er beim Ausholen über den Kopf stemmt)
  const p = new Pix(32, 36);
  const c = CHAR,
    cx = 15;
  const phase = pose & 1;
  const wind = pose === 2,
    thrown = pose === 3;
  const bob = pose < 2 ? phase : thrown ? 1 : 0;

  // Schwanz: die Spitze brennt
  {
    const pts = phase
      ? [
          [5, 26],
          [7, 27],
          [9, 26],
          [10, 24],
          [11, 22],
        ]
      : [
          [5, 27],
          [7, 28],
          [9, 28],
          [11, 26],
          [12, 24],
        ];
    for (const [x, y] of pts) {
      p.set(cx + x, y, c[3]);
      p.set(cx + x, y + 1, c[1]);
    }
    const [tx, ty] = pts[pts.length - 1];
    tongue(p, cx + tx + 0.5, ty - 1, 3, 4, phase ? 1 : -1);
  }

  // Beine: lang und dürr, die Knie nach hinten
  for (const sx of [-1, 1]) {
    const lift = pose < 2 && (sx < 0 ? phase : 1 - phase) ? 1 : 0;
    const kx = cx + sx * 4.2,
      ky = 27 - lift;
    p.capsule(cx + sx * 2.4, 23, kx, ky, 1.7, 1.3, c.slice(0, 4));
    p.capsule(kx, ky, cx + sx * 3.2, 32 - lift, 1.3, 1.1, c.slice(0, 4));
    p.rect(cx + sx * 3.2 - 2, 33 - lift, 5, 2, c[2]);
    for (let k = 0; k < 3; k++) p.set(cx + sx * 3.2 - 2 + k * 2, 34 - lift, CLAW);
    p.set(kx - 0.5, ky - 1, F1);
  }

  // der Wurfarm (rechts im Bild) – und der andere
  if (wind) {
    // (beide Arme hoch – sie kommen unten dazu, wenn der Leib an seinem Platz steht)
  } else if (thrown) {
    // der Wurfarm weit vor, der andere zurückgerissen
    p.capsule(cx + 4.5, 16, cx + 9.5, 18, 1.5, 1.3, c.slice(1, 5));
    p.capsule(cx + 9.5, 18, cx + 13.5, 21, 1.3, 1.1, c.slice(1, 5));
    for (let k = -1; k <= 1; k++) p.set(cx + 14.5, 21.5 + k * 1.5, CLAW);
    p.set(cx + 13, 19, F2);
    p.set(cx + 15, 23.5, F1);
    p.capsule(cx - 4.5, 15, cx - 9, 11.5, 1.4, 1.1, c.slice(1, 5));
    for (let k = -1; k <= 1; k++) p.set(cx - 10 + k * 1.3, 9.5, CLAW);
  } else {
    // im Lauf: in der einen Hand lodert es schon, die andere krallt
    const sw = phase ? 1 : -1;
    p.capsule(cx + 4.5, 16 + bob, cx + 8.5, 20 + sw, 1.5, 1.2, c.slice(1, 5));
    p.capsule(cx - 4.5, 16 + bob, cx - 8, 21 - sw, 1.5, 1.2, c.slice(1, 5));
    for (let k = -1; k <= 1; k++) p.set(cx - 8.5 + k * 1.4, 23 - sw, CLAW);
  }

  // Rumpf: schmal, eingefallen, von Glutrissen durchzogen
  p.ball(cx, 20 + bob, 4.6, 5.2, c, 0.5);
  p.ball(cx, 15.5 + bob, 5.2, 3.6, c, 0.4);
  const cracks = [
    [-2, 16, F1],
    [-1, 17, F2],
    [-1, 18, F1],
    [0, 19, F2],
    [0, 20, F3],
    [1, 21, F1],
    [2, 18, F0],
    [3, 17, F1],
    [-3, 20, F0],
    [-2, 22, F1],
    [1, 23, F0],
  ] as const;
  for (const [x, y, col] of cracks) p.set(cx + x, y + bob, col);
  if (wind || thrown) {
    // beim Wurf bricht die Glut auf
    p.set(cx, 21 + bob, F4);
    p.set(cx - 1, 19 + bob, F3);
    p.set(cx + 2, 19 + bob, F2);
  }

  // Kopf: lang und schmal, spitze Ohren
  const hy = 10 + bob + (wind ? 1 : 0);
  for (const sx of [-1, 1]) {
    p.tri(cx + sx * 3, hy - 1, cx + sx * 3, hy + 2, cx + sx * 8, hy - 3, c[sx < 0 ? 4 : 2]);
  }
  p.ball(cx, hy, 4.4, 4.6, c, 0.3);
  // Krone aus Flammen (beim Ausholen zieht es sie in den Feuerball)
  if (wind) {
    tongue(p, cx - 2, hy - 4, 2, 2, 1);
    tongue(p, cx + 2.5, hy - 4, 2, 2, -1);
  } else {
    tongue(p, cx - 3, hy - 4, 3, phase ? 4 : 5, -1);
    tongue(p, cx + 0.5, hy - 4, 3, phase ? 7 : 6, phase ? 1 : -1);
    tongue(p, cx + 3.5, hy - 4, 3, phase ? 5 : 4, 1);
  }
  // Augen: Schlitze aus Weißglut
  for (const sx of [-1, 1]) {
    const ex = sx < 0 ? cx - 4 : cx + 1;
    p.rect(ex, hy - 1, 3, 1, F4);
    p.set(ex + (sx < 0 ? 0 : 2), hy - 2, F3);
    p.set(ex + (sx < 0 ? 2 : 0), hy, F2);
  }
  // der Rachen glüht
  if (wind || thrown) {
    p.rect(cx - 2, hy + 2, 5, 2, F1);
    p.rect(cx - 1, hy + 2, 3, 1, F3);
    p.set(cx - 2, hy + 2, TOOTH);
    p.set(cx + 2, hy + 2, TOOTH);
  } else {
    for (let x = -2; x <= 2; x++) p.set(cx + x, hy + 2, x & 1 ? F1 : F2);
    p.set(cx - 3, hy + 1, F0);
    p.set(cx + 3, hy + 1, F0);
  }

  // der Feuerball in der Hand
  if (!wind && !thrown) blaze(p, cx + 9, 20.5 + (phase ? 1 : -1), 2.4, phase);

  const out = new Pix(32, 40);
  out.blit(p, 0, 4);
  if (wind) {
    // beide Arme hoch, weit auseinander: dazwischen wächst der Feuerball
    for (const sx of [-1, 1]) {
      out.capsule(cx + sx * 4.8, 19.5, cx + sx * 9, 14.5, 1.5, 1.3, c.slice(1, 5));
      out.capsule(cx + sx * 9, 14.5, cx + sx * 6.5, 8.5, 1.3, 1.1, c.slice(1, 5));
      for (let k = -1; k <= 1; k++) out.set(cx + sx * 6 + k * 1.3 - 0.5, 6.5 - (k === 0 ? 1 : 0), CLAW);
      out.set(cx + sx * 8.5 - 0.5, 13, F1);
    }
    blaze(out, cx, 5.5, 4, 0);
  }
  out.outline(OUT);
  return out;
}

// ---------------------------------------------------------------- Feuerball

function fireball(frame: number): Pix {
  const p = new Pix(16, 16);
  blaze(p, 8, 8, 4.6, frame);
  return p;
}

export function wichteSprites(): Record<string, Pix> {
  return {
    imp0: imp(0, false),
    imp1: imp(1, false),
    impA: imp(0, true),
    pyro0: pyro(0),
    pyro1: pyro(1),
    pyroA: pyro(2),
    pyroT: pyro(3),
    fire0: fireball(0),
    fire1: fireball(1),
  };
}
