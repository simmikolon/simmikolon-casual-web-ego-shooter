// Die Hölle: ihr Feuer und ihre Kulisse – Seelenlaternen, die Rippen des Titanen,
// Käfige, Pfähle, Banner. Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { lerp, mulberry32 } from '../core/util';

const OUT = hex('#090406');
const BONE = ramp('#2d2226', '#5b4a48', '#9a8676', '#d1bfa0', '#f2e6c8');
const CHAR = ramp('#0b0606', '#1d100e', '#341c17', '#4d281d', '#6e3822', '#96542b');
const IRON = ramp('#0a0a0f', '#191a22', '#2c2e3a', '#474a5a', '#6c7084', '#9ca0b2');
const HORN = ramp('#120c0e', '#2a1c1c', '#4a3430', '#75584a', '#a8896c');
const CLOTH = ramp('#14040a', '#2e0812', '#52101c', '#7c1a24', '#a82c2c');
const ROCK = ramp('#0e0607', '#1d0c0d', '#301514', '#48201b', '#653226');
const DARK = hex('#0c0306');

// Feuer, von der Glut am Rand bis zum weißen Kern
const F0 = emi('#8a1206');
const F1 = emi('#d8320a');
const F2 = emi('#ff7a18');
const F3 = emi('#ffc23a');
const F4 = emi('#fff3b0');
const FIRE = [F1, F2, F3, F4];
// Seelenlicht: kalt und klar – das einzige Blau der Hölle
const S0 = emi('#1f7fb0');
const S1 = emi('#5fd6ff');
const S2 = emi('#d6f8ff');

/** Flamme: ein Tropfen aus Schichten, dessen Spitze zur Seite züngelt (`sway`). Der Fuß steht auf `base`. */
function flame(p: Pix, cx: number, base: number, w: number, h: number, sway: number, cols: Col[] = FIRE): void {
  for (let k = 0; k < cols.length; k++) {
    const s = 1 - k * 0.25;
    const rw = (w / 2) * s,
      rh = h * s;
    const by = base - k * 0.7;
    p.disc(cx, by - rw * 0.95, rw, rw * 0.95, cols[k]);
    p.tri(cx - rw * 0.9, by - rw * 1.05, cx + rw * 0.9, by - rw * 1.05, cx + sway * (1 - k * 0.22) * w * 0.16, by - rh, cols[k]);
  }
}

/** Schneidet einen Kreis aus – für die Bögen einer Flughaut. */
function cut(p: Pix, cx: number, cy: number, r: number): void {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) p.erase(x, y);
    }
  }
}

const SWAY = [0, 1, -1];

// ---------------------------------------------------------------- Feuer und Licht

/** Höllenfeuer in einer Schale: eine große Flamme, zwei Nebenzungen, Funken. */
function schalenfeuer(frame: number): Pix {
  const p = new Pix(22, 30);
  const sway = SWAY[frame];
  flame(p, 5 + (frame === 1 ? 1 : 0), 30, 8, 13 + (frame === 2 ? 3 : 0), -sway, [F1, F2, F3]);
  flame(p, 17 - (frame === 2 ? 1 : 0), 30, 8, 12 + (frame === 1 ? 4 : 0), sway, [F1, F2, F3]);
  flame(p, 11, 30, 16, 25 + (frame === 0 ? 1 : 0), sway);
  const sparks = [
    [4, 9],
    [17, 5],
    [9, 2],
    [14, 12],
    [2, 15],
    [19, 13],
  ];
  for (let k = 0; k < sparks.length; k++) if ((k + frame) % 3 !== 0) p.set(sparks[k][0] + sway, sparks[k][1] + ((k * 3 + frame * 2) % 4), k & 1 ? F3 : F2);
  return p;
}

/** Brandherd: eine Reihe Flammen, wie sie aus dem Boden schlagen. */
function brand(frame: number): Pix {
  const p = new Pix(30, 24);
  const sway = SWAY[frame];
  const hs = [
    [12, 15, 10],
    [14, 11, 13],
    [10, 14, 15],
  ][frame];
  flame(p, 6, 24, 9, hs[0], sway, [F1, F2, F3]);
  flame(p, 24, 24, 9, hs[2], -sway, [F1, F2, F3]);
  flame(p, 15, 24, 12, hs[1] + 7, sway);
  p.set(3 + frame, 6, F2);
  p.set(26 - frame, 4, F3);
  p.set(19, 1 + frame, F2);
  return p;
}

/** Höllenfeuer des Fürsten: ein brennender Schädel als Geschoss. */
function feuerball(frame: number): Pix {
  const p = new Pix(14, 14);
  const r = frame ? 5.4 : 4.8;
  p.disc(7, 7, r + 1, r + 1, F1);
  p.disc(7, 7, r - 0.4, r - 0.4, F2);
  p.disc(7, 7.3, r - 2, r - 2, F3);
  // Augenhöhlen und Rachen
  p.rect(4, 5, 2, 2, DARK);
  p.rect(8, 5, 2, 2, DARK);
  p.set(6, 8, DARK);
  p.set(7, 8, DARK);
  p.rect(5, 10, 4, 1, DARK);
  p.set(4, 5, F4);
  p.set(9, 5, F4);
  if (frame) {
    p.set(1, 1, F2);
    p.set(12, 10, F1);
    p.set(7, 0, F3);
  } else {
    p.set(12, 2, F2);
    p.set(1, 10, F1);
    p.set(6, 0, F2);
  }
  return p;
}

/** Glutbrocken: ein Fels, der brennend vom Himmel fällt – der Schweif steht nach oben. */
function brocken(frame: number): Pix {
  const p = new Pix(22, 40);
  const sway = frame ? 1 : -1;
  // Schweif
  flame(p, 11, 34, 15, 33 + frame * 2, sway, [F0, F1, F2, F3]);
  for (let k = 0; k < 5; k++) p.set(4 + ((k * 5 + frame * 3) % 14), 3 + k * 4 + frame, k & 1 ? F2 : F3);
  // der Brocken selbst: schwarz, von Rissen durchglüht
  p.ball(11, 31, 8, 7.5, ROCK, 0.4);
  p.line(6, 30, 10, 33, F2);
  p.line(10, 33, 13, 31, F3);
  p.line(13, 31, 16, 34, F2);
  p.line(9, 27, 11, 29, F1);
  p.set(14, 28, F3);
  p.set(7, 34, F1);
  // unten glüht er weiß, wo ihn die Luft aufreißt
  for (let x = 6; x <= 16; x++) if (p.has(x, 37)) p.set(x, 37, x % 3 === frame ? F4 : F3);
  return p;
}

/** Einschlagsmal: ein Ring, der sich zuzieht (wird eingefärbt) – darin das Zeichen der Hölle. */
function mal(): Pix {
  const p = new Pix(48, 48);
  const W = hex('#ffffff');
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = x + 0.5 - 24,
        dy = y + 0.5 - 24;
      const d = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      // gezackter Außenring, dünner Innenring
      if (d < 23.5 && d > 21 - (Math.floor(((a + Math.PI) / (Math.PI * 2)) * 16) & 1) * 1.6) p.set(x, y, W);
      else if (d < 15.5 && d > 14.2) p.set(x, y, W);
    }
  }
  // Dreizack nach unten
  for (let y = 10; y < 38; y++) p.set(24, y, W);
  for (let k = 0; k < 7; k++) {
    p.set(24 - 6 + k * 0.4, 31 - k * 2.2, W);
    p.set(24 + 6 - k * 0.4, 31 - k * 2.2, W);
  }
  p.line(18, 31, 24, 37, W);
  p.line(30, 31, 24, 37, W);
  p.line(20, 14, 28, 14, W);
  return p;
}

/** Seelenlaterne: ein eiserner Käfig an der Kette, darin ein gefangenes Licht. */
function seele(frame: number): Pix {
  const p = new Pix(12, 18);
  const pal = { A: IRON[3], B: IRON[4], C: IRON[2], D: IRON[1], s: S0, S: S1, W: S2 };
  const wisp = [
    ['.sSSs.', '.SWWS.', '.SWWS.', '.SWWS.', '.sSSs.', '..ss..'],
    ['..SS..', '.sWWs.', '.SWWS.', '.SWWS.', '.sSSs.', '.s..s.'],
    ['.sSs..', '.SWWS.', '.SWWSs', '.sWWS.', '..SSs.', '..s...'],
  ][frame];
  p.stamp(0, 0, ['.....AC.....', '.....CA.....', '.....AC.....', '....BBBB....', '...BCCCCB...', '..BCDDDDCB..'], pal);
  p.stamp(3, 6, wisp, pal);
  for (let y = 6; y < 12; y++) {
    p.set(2, y, IRON[4]);
    p.set(9, y, IRON[2]);
  }
  p.stamp(0, 12, ['..BCDDDDCB..', '...BCCCCB...', '....BCCB....', '.....BC.....', '.....BC.....'], pal);
  return p;
}

// ---------------------------------------------------------------- Kulisse

/**
 * Rippe des Titanen: ein Knochenbogen, drei Zellen breit und viereinhalb hoch. Er wächst links aus
 * dem Boden und neigt sich nach rechts – gespiegelt aufgestellt wölben sich zwei über den Weg.
 */
function rippe(): Pix {
  const W = 96,
    H = 144;
  const p = new Pix(W, H);
  const rng = mulberry32(977);
  const at = (t: number): [number, number, number] => {
    const a = (t * Math.PI) / 2;
    // unten fast senkrecht, oben weit übergeneigt
    return [12 + 78 * Math.pow(1 - Math.cos(a), 1.25), H - 2 - 128 * Math.sin(a), lerp(8.5, 2.2, Math.pow(t, 0.8))];
  };
  for (let pass = 0; pass < 3; pass++) {
    for (let k = 0; k <= 520; k++) {
      const t = k / 520;
      const [x, y, r] = at(t);
      if (pass === 0) p.disc(x, y, r, r, BONE[1]);
      else if (pass === 1) p.disc(x - r * 0.22, y - r * 0.18, r * 0.74, r * 0.74, BONE[2]);
      else p.disc(x - r * 0.42, y - r * 0.34, r * 0.4, r * 0.4, BONE[3]);
    }
  }
  // Glanzlicht auf dem Rücken des Bogens, Risse, Brandflecken
  for (let k = 20; k <= 500; k += 3) {
    const [x, y, r] = at(k / 520);
    if (rng() < 0.7) p.set(x - r * 0.62, y - r * 0.5, BONE[4]);
    if (rng() < 0.16) {
      const len = 2 + Math.floor(rng() * r);
      for (let j = 0; j < len; j++) p.set(x - r * 0.5 + j, y + j * 0.6, BONE[0]);
    }
    if (rng() < 0.1) p.disc(x + r * 0.3, y + r * 0.3, 1.4, 1.2, CHAR[2]);
  }
  // am Fuß ist er verkohlt und glimmt noch
  for (let y = H - 30; y < H; y++) {
    for (let x = 0; x < 40; x++) {
      if (!p.has(x, y)) continue;
      const d = (y - (H - 30)) / 30;
      if (rng() < d * 0.85) p.set(x, y, CHAR[rng() < 0.5 ? 1 : 2]);
      if (d > 0.5 && rng() < 0.05) p.set(x, y, rng() < 0.5 ? F1 : F2);
    }
  }
  p.outline(OUT);
  return p;
}

/** Schädel des Titanen: gehörnt, halb in der Asche versunken, in den Höhlen glimmt es noch. */
function schaedel(): Pix {
  const p = new Pix(80, 60);
  const rng = mulberry32(981);
  // Hörner
  for (const sx of [-1, 1]) {
    p.capsule(40 + sx * 17, 22, 40 + sx * 30, 14, 5.5, 4.2, HORN, 0.3);
    p.capsule(40 + sx * 30, 14, 40 + sx * 36, 2, 4.2, 1.2, HORN, 0.3);
    for (let k = 0; k < 4; k++) p.line(40 + sx * (20 + k * 4), 17 - k * 2.4, 40 + sx * (21 + k * 4), 25 - k * 3, HORN[0]);
  }
  // Hirnschale und Kiefer (der Unterkiefer steckt im Boden)
  p.ball(40, 30, 22, 21, BONE, 0.35);
  p.ball(40, 48, 15, 12, BONE.slice(0, 4), 0.35);
  // Augenhöhlen
  for (const sx of [-1, 1]) {
    p.disc(40 + sx * 9.5, 30, 6.4, 6, DARK);
    p.disc(40 + sx * 9.5, 31.5, 3, 2.4, F0);
    p.disc(40 + sx * 9.5, 32, 1.6, 1.2, F1);
    p.set(40 + sx * 9.5 - 0.5, 32, F2);
    // Brauenwulst
    p.line(40 + sx * 3, 24, 40 + sx * 15, 21, BONE[4]);
    p.line(40 + sx * 3, 25, 40 + sx * 16, 22, BONE[1]);
  }
  // Nasenloch, Zähne
  p.tri(37, 41, 43, 41, 40, 34, DARK);
  for (let k = -5; k <= 5; k++) {
    const x = 40 + k * 2.6;
    p.rect(x - 1, 46, 2, 5 - (Math.abs(k) > 3 ? 2 : 0) + (k & 1), k & 1 ? BONE[3] : BONE[4]);
    p.set(x - 1.5, 46, BONE[0]);
  }
  p.rect(26, 45, 28, 1, BONE[0]);
  // Risse
  for (let k = 0; k < 7; k++) {
    let x = 24 + rng() * 32,
      y = 12 + rng() * 10;
    for (let j = 0; j < 7 + rng() * 8; j++) {
      p.set(x, y, BONE[0]);
      x += rng() < 0.5 ? 1 : rng() < 0.5 ? -1 : 0;
      y += 1;
    }
  }
  // Asche am Fuß
  for (let x = 0; x < 80; x++) {
    const top = 60 - Math.round(5 * Math.sin((x / 79) * Math.PI) ** 0.5 + Math.sin(x * 0.7) * 1.2 + 2);
    for (let y = top; y < 60; y++) p.set(x, y, y === top ? ROCK[4] : rng() < 0.2 ? ROCK[1] : ROCK[2]);
  }
  p.outline(OUT);
  return p;
}

/** Pfahl mit aufgespießtem Schädel (kind 1: zwei übereinander). */
function pfahl(kind: number): Pix {
  const p = new Pix(14, 46);
  for (let y = 6; y < 46; y++) {
    p.set(6, y, CHAR[y % 7 === 3 ? 1 : 3]);
    p.set(7, y, CHAR[y % 5 === 1 ? 0 : 2]);
  }
  p.set(6, 5, CHAR[4]);
  p.set(6, 4, CHAR[3]);
  const skull = (y: number, tilt: number): void => {
    p.ball(7 + tilt, y, 4.6, 4.3, BONE, 0.3);
    p.rect(4 + tilt, y + 3, 5, 2, BONE[2]);
    p.rect(4 + tilt, y - 1, 2, 2, DARK);
    p.rect(8 + tilt, y - 1, 2, 2, DARK);
    p.set(6 + tilt, y + 2, DARK);
    for (let x = 4; x < 9; x += 2) p.set(x + tilt, y + 4, BONE[4]);
  };
  skull(11, 0);
  if (kind === 1) skull(24, 1);
  // Bänder
  p.rect(5, kind === 1 ? 33 : 20, 4, 1, CLOTH[3]);
  p.set(9, kind === 1 ? 34 : 21, CLOTH[2]);
  p.set(10, kind === 1 ? 35 : 22, CLOTH[2]);
  p.outline(OUT);
  return p;
}

/** Käfig an der Kette, darin ein Gerippe. */
function kaefig(): Pix {
  const p = new Pix(22, 44);
  for (let y = 0; y < 9; y++) {
    p.set(10 + (y & 1), y, IRON[y & 1 ? 4 : 3]);
    p.set(11 - (y & 1), y, IRON[1]);
  }
  // Haube
  p.tri(4, 14, 18, 14, 11, 8, IRON[2]);
  p.rect(3, 14, 16, 2, IRON[3]);
  p.rect(3, 14, 16, 1, IRON[4]);
  // der Gefangene: Schädel, Rippen, ein Arm hängt durch die Stäbe
  p.ball(11, 21, 3.6, 3.5, BONE, 0.3);
  p.rect(9, 20, 2, 2, DARK);
  p.rect(12, 20, 2, 2, DARK);
  p.rect(9, 24, 5, 1, BONE[2]);
  for (let k = 0; k < 4; k++) {
    p.rect(8, 27 + k * 2, 7, 1, BONE[k & 1 ? 2 : 3]);
    p.set(11, 27 + k * 2 + 1, BONE[1]);
  }
  p.line(15, 27, 19, 33, BONE[2]);
  p.line(19, 33, 20, 38, BONE[3]);
  // Stäbe und Boden
  for (const x of [3, 7, 11, 15, 18]) for (let y = 16; y < 37; y++) p.set(x, y, x === 3 || x === 7 ? IRON[4] : x === 11 ? IRON[3] : IRON[2]);
  p.rect(3, 26, 16, 1, IRON[2]);
  p.rect(3, 37, 16, 2, IRON[3]);
  p.rect(3, 37, 16, 1, IRON[4]);
  p.tri(7, 39, 15, 39, 11, 43, IRON[1]);
  p.outline(OUT);
  return p;
}

/** Banner der Hölle: zerfetztes Tuch an einer Querstange, darauf der Dreizack – weht im heißen Wind. */
function fahne(frame: number): Pix {
  const p = new Pix(20, 44);
  p.rect(0, 1, 20, 2, IRON[3]);
  p.rect(0, 1, 20, 1, IRON[4]);
  p.set(0, 0, IRON[4]);
  p.set(19, 0, IRON[4]);
  const hem = [38, 33, 40, 35, 41, 36, 39, 31, 37, 42, 34, 40, 36, 41, 33, 38];
  for (let x = 2; x < 18; x++) {
    const wave = Math.round(Math.sin(x * 0.7 + frame * 2.1) * 1.3);
    for (let y = 3; y < hem[x - 2] + wave; y++) {
      const fold = Math.sin(x * 0.9 + y * 0.12 + frame * 2.1);
      let i = fold > 0.5 ? 4 : fold > 0 ? 3 : fold > -0.6 ? 2 : 1;
      if (y < 5) i = 1;
      p.set(x, y, CLOTH[i]);
    }
  }
  // Dreizack, glimmend
  const gx = 10,
    gy = 10 + Math.round(Math.sin(frame * 2.1 + 3) * 0.6);
  for (let y = 0; y < 14; y++) p.set(gx - 0.5, gy + y, F2);
  for (const sx of [-1, 1]) {
    p.line(gx - 0.5 + sx * 4, gy, gx - 0.5 + sx * 4, gy + 5, F2);
    p.line(gx - 0.5 + sx * 4, gy + 5, gx - 0.5, gy + 8, F1);
    p.set(gx - 0.5 + sx * 4, gy - 1, F3);
  }
  p.set(gx - 0.5, gy - 1, F3);
  p.rect(gx - 3, gy + 11, 5, 1, F1);
  // Löcher
  cut(p, 5, 24 + frame, 1.3);
  cut(p, 14, 29 - frame, 1.6);
  p.outline(OUT);
  return p;
}

/** Kette mit Haken, die von der Decke hängt. */
function kette(): Pix {
  const p = new Pix(8, 58);
  for (let y = 0; y < 46; y += 4) {
    p.rect(3, y, 2, 3, IRON[4]);
    p.set(3, y + 1, IRON[1]);
    p.set(4, y + 3, IRON[2]);
    p.set(3, y + 3, IRON[3]);
  }
  p.stamp(1, 46, ['..AB..', '..AB..', '.ABB..', '.AB...', '.AB..A', '.AB..B', '.ABBAB', '..ABB.', '...B..'], { A: IRON[5], B: IRON[3] });
  p.outline(OUT);
  return p;
}

/** Amboss der Seelenschmiede, darauf eine Klinge, die noch glüht. */
function amboss(): Pix {
  const p = new Pix(32, 24);
  p.stamp(
    2,
    8,
    [
      'AAAAAAAAAAAAAAAAAAAAAAAAAA..',
      'BCCCCCCCCCCCCCCCCCCCCCCCCCAA',
      '.BDDDDDDDDDDDDDDDDDDDDDDDCCB',
      '..BBDDDDDDDDDDDDDDDDDDBBBB..',
      '......BCDDDDDDDDDCB.........',
      '.......BCDDDDDDDCB..........',
      '.......BCDDDDDDDCB..........',
      '......BCCDDDDDDDCCB.........',
      '....BBCCDDDDDDDDDCCBB.......',
      '...BCCCCCCCCCCCCCCCCCB......',
      '...BDDDDDDDDDDDDDDDDDB......',
    ],
    { A: IRON[5], B: IRON[2], C: IRON[4], D: IRON[3] },
  );
  // Sockel aus verkohltem Holz
  p.rect(6, 19, 18, 5, CHAR[2]);
  p.rect(6, 19, 18, 1, CHAR[4]);
  for (let x = 8; x < 24; x += 4) p.rect(x, 20, 1, 4, CHAR[0]);
  // die Klinge
  p.line(4, 6, 24, 6, F3);
  p.line(4, 7, 22, 7, F2);
  p.line(24, 6, 27, 5, F4);
  p.rect(1, 5, 3, 3, IRON[1]);
  p.set(0, 6, IRON[3]);
  p.set(12, 4, F2);
  p.set(19, 3, F1);
  p.outline(OUT);
  return p;
}

/** Gerippe in Ketten: hängt mit erhobenen Armen an der Kerkerwand. */
function gerippe(): Pix {
  const p = new Pix(24, 40);
  // Schellen und Ketten
  for (const sx of [-1, 1]) {
    for (let y = 0; y < 5; y++) p.set(12 + sx * 9 - 0.5, y, IRON[y & 1 ? 4 : 2]);
    p.rect(12 + sx * 9 - 1.5, 5, 3, 2, IRON[4]);
    // Arm
    p.line(12 + sx * 9 - 0.5, 7, 12 + sx * 6 - 0.5, 14, BONE[3]);
    p.line(12 + sx * 6 - 0.5, 14, 12 + sx * 4 - 0.5, 18, BONE[2]);
  }
  // Schädel hängt zur Seite
  p.ball(11, 13, 3.8, 3.7, BONE, 0.3);
  p.rect(9, 12, 2, 2, DARK);
  p.rect(12, 12, 2, 2, DARK);
  p.rect(9, 16, 5, 1, BONE[2]);
  // Wirbelsäule, Rippen, Becken
  for (let y = 18; y < 30; y++) p.set(11.5, y, BONE[y & 1 ? 3 : 2]);
  for (let k = 0; k < 4; k++) {
    p.rect(8, 19 + k * 2, 8, 1, BONE[k & 1 ? 2 : 3]);
    p.set(7, 20 + k * 2, BONE[1]);
    p.set(16, 20 + k * 2, BONE[1]);
  }
  p.rect(8, 29, 8, 2, BONE[2]);
  p.rect(9, 29, 6, 1, BONE[4]);
  // Beine
  p.line(9, 31, 8, 38, BONE[3]);
  p.line(14, 31, 15, 37, BONE[2]);
  p.set(7, 39, BONE[3]);
  p.set(16, 38, BONE[2]);
  p.outline(OUT);
  return p;
}

/** Knochenhand, die aus dem Boden greift. */
function hand(frame: number): Pix {
  const p = new Pix(16, 22);
  // Unterarm: Elle und Speiche
  p.line(6, 21, 7, 11, BONE[2]);
  p.line(9, 21, 9, 11, BONE[3]);
  p.rect(6, 10, 5, 2, BONE[3]);
  // Finger – im zweiten Bild krümmen sie sich
  const tips = frame
    ? [
        [3, 6],
        [6, 3],
        [9, 3],
        [12, 6],
      ]
    : [
        [2, 4],
        [5, 1],
        [9, 0],
        [13, 3],
      ];
  for (let k = 0; k < 4; k++) {
    const bx = 6 + k * 1.4,
      [tx, ty] = tips[k];
    const mx = (bx + tx) / 2 + (k < 2 ? -1 : 1) * (frame ? 1.5 : 0.5),
      my = (10 + ty) / 2 - 1;
    p.line(bx, 10, mx, my, BONE[3]);
    p.line(mx, my, tx, ty, BONE[4]);
    p.set(tx, ty, BONE[2]);
  }
  // Daumen
  p.line(10, 11, 13, 9 + frame, BONE[3]);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Anzeige

/** Flammen am unteren Bildrand: so sieht es aus, wenn man selbst brennt. Kachelt seitlich. */
function saum(frame: number): Pix {
  const p = new Pix(48, 30);
  const rng = mulberry32(991 + frame * 7);
  for (let k = 0; k < 7; k++) {
    const x = 3 + k * 7 + Math.floor(rng() * 3),
      h = 12 + Math.floor(rng() * 16);
    flame(p, x, 30, 9 + Math.floor(rng() * 4), h, rng() < 0.5 ? 1 : -1, k & 1 ? [F1, F2, F3] : [F0, F1, F2, F3]);
  }
  for (let x = 0; x < 48; x++) for (let y = 27; y < 30; y++) p.set(x, y, y === 27 ? F2 : F3);
  return p;
}

/** Zeichen der Glut im HUD (wird eingefärbt) */
function glutIcon(): Pix {
  const p = new Pix(7, 9);
  p.stamp(0, 0, ['...X...', '...XX..', '..XXX..', '.XXXX.X', '.XXXXXX', 'XXX.XXX', 'XX...XX', 'XX...XX', '.XXXXX.'], { X: hex('#ffffff') });
  return p;
}

export function hellSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  for (let f = 0; f < 3; f++) {
    s['hfire' + f] = schalenfeuer(f);
    s['hbrand' + f] = brand(f);
    s['hseele' + f] = seele(f);
    s['hfahne' + f] = fahne(f);
    s['hsaum' + f] = saum(f);
  }
  for (let f = 0; f < 2; f++) {
    s['pech' + f] = feuerball(f);
    s['hbrocken' + f] = brocken(f);
    s['hhand' + f] = hand(f);
    s['hpfahl' + f] = pfahl(f);
  }
  s.hmal = mal();
  s.hrippe = rippe();
  s.hschaedel = schaedel();
  s.hkaefig = kaefig();
  s.hkette = kette();
  s.hamboss = amboss();
  s.hgerippe = gerippe();
  s.gluticon = glutIcon();
  return s;
}
