// Die Hölle: ihr Fürst, ihr Feuer und ihre Kulisse – Seelenlaternen, die Rippen des Titanen,
// Käfige, Pfähle, Banner. Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, lerp, mulberry32 } from '../core/util';

const OUT = hex('#090406');
const BONE = ramp('#2d2226', '#5b4a48', '#9a8676', '#d1bfa0', '#f2e6c8');
const CHAR = ramp('#0b0606', '#1d100e', '#341c17', '#4d281d', '#6e3822', '#96542b');
const IRON = ramp('#0a0a0f', '#191a22', '#2c2e3a', '#474a5a', '#6c7084', '#9ca0b2');
/** Haut des Fürsten: von innen glühendes Rot */
const HIDE = ramp('#16050a', '#330a10', '#5c1114', '#8f1d17', '#c43a1d', '#ee6a2a');
const HORN = ramp('#120c0e', '#2a1c1c', '#4a3430', '#75584a', '#a8896c');
const WING = ramp('#0a0407', '#1a080c', '#2e0d12', '#48141a', '#641c20');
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

// ---------------------------------------------------------------- Der Höllenfürst

/**
 * Der Höllenfürst: gehörnt, geflügelt, aus dem Feuer aufsteigend – in jeder Klaue eine Flamme.
 * cast = er beschwört: Schwingen und Arme hochgerissen, Flammen groß, Augen, Rachen und die Risse
 * in seiner Brust lodern weiß.
 */
function fuerst(phase: number, cast: boolean): Pix {
  const S = 80;
  const p = new Pix(S, S);
  const cx = 40;
  const bob = cast ? 0 : phase;
  const hot = cast ? F4 : F3;

  // ---- Schwingen (hinter allem)
  for (const sx of [-1, 1]) {
    const sh: [number, number] = [cx + sx * 10, 31 + bob];
    const tip: [number, number] = [cx + sx * 38, (cast ? 3 : 9) + bob + (phase && !cast ? 2 : 0)];
    const mid: [number, number] = [cx + sx * 35, (cast ? 36 : 43) + bob];
    const low: [number, number] = [cx + sx * 23, (cast ? 48 : 53) + bob];
    const inn: [number, number] = [cx + sx * 12, 47 + bob];
    p.tri(sh[0], sh[1], tip[0], tip[1], mid[0], mid[1], WING[2]);
    p.tri(sh[0], sh[1], mid[0], mid[1], low[0], low[1], WING[1]);
    p.tri(sh[0], sh[1], low[0], low[1], inn[0], inn[1], WING[2]);
    // Bögen der Flughaut
    cut(p, (tip[0] + mid[0]) / 2 + sx * 5.5, (tip[1] + mid[1]) / 2 + 3, 8.5);
    cut(p, (mid[0] + low[0]) / 2 + sx * 2.5, (mid[1] + low[1]) / 2 + 5.5, 7);
    cut(p, (low[0] + inn[0]) / 2, (low[1] + inn[1]) / 2 + 5, 5.5);
    // Fingerknochen
    for (const [tx, ty] of [tip, mid, low]) {
      p.line(sh[0], sh[1], tx, ty, WING[4]);
      p.line(sh[0], sh[1] + 1, tx, ty + 1, WING[0]);
    }
    // die Haut ist durchscheinend, wo dahinter das Feuer steht
    for (let k = 0; k < 9; k++) {
      const t = 0.35 + k * 0.07,
        u = (k * 37) % 10 / 14;
      const x = lerp(sh[0], lerp(tip[0], low[0], u), t),
        y = lerp(sh[1], lerp(tip[1], low[1], u), t) + 2;
      if (p.has(Math.floor(x), Math.floor(y))) p.set(x, y, WING[3]);
    }
    // Kralle am Flügelbug
    p.tri(tip[0] - sx * 1.5, tip[1] + 2, tip[0] + sx * 1.5, tip[1] + 1, tip[0] + sx * 0.5, tip[1] - 3.5, HORN[3]);
  }

  // ---- Unterleib: er hat keine Beine, er steigt aus einer Flamme
  for (let y = 46; y < 79; y++) {
    const t = (y - 46) / 32;
    const hw = lerp(10.5, 1.5, Math.pow(t, 0.8)) + Math.sin(y * 0.5 + phase * 2.4) * 1.4 * t;
    const off = Math.sin(y * 0.32 + phase * 1.9) * 2.2 * t;
    for (let x = Math.ceil(cx + off - hw - 0.5); x <= Math.floor(cx + off + hw - 0.5); x++) {
      const nx = (x + 0.5 - cx - off) / hw;
      let c: Col;
      if (t < 0.3) c = HIDE[nx < -0.5 ? 3 : nx < 0.3 ? 2 : 1];
      else if (t < 0.48) c = Math.abs(nx) > 0.6 ? HIDE[1] : (x + y) & 1 ? F0 : HIDE[2];
      else c = Math.abs(nx) > 0.72 ? F0 : Math.abs(nx) > 0.4 ? F1 : t > 0.7 ? F3 : F2;
      p.set(x, y + bob, c);
    }
  }
  // Funken um den Feuerschweif
  for (let k = 0; k < 8; k++) {
    const x = cx - 15 + k * 4 + ((k + phase) & 1) * 2,
      y = 60 + ((k * 5 + phase * 3) % 16);
    p.set(x, y + bob, k & 1 ? F2 : F1);
  }

  // ---- Lendentuch mit Gürtel und Schädelschnalle
  const hem = [0, 3, 1, 4, 2, 5, 1, 3];
  for (let y = 45; y < 60; y++) {
    const t = (y - 45) / 15;
    const hw = lerp(11, 7.5, t);
    for (let x = Math.ceil(cx - hw - 0.5); x <= Math.floor(cx + hw - 0.5); x++) {
      if (y > 53 + hem[(x + phase * 3) & 7]) continue;
      const nx = (x + 0.5 - cx) / hw;
      let i = nx < -0.5 ? 3 : nx < 0.3 ? 2 : 1;
      if ((x + (y >> 2)) % 5 === 0) i--;
      p.set(x, y + bob, CLOTH[clamp(i, 0, 4)]);
    }
  }
  p.rect(cx - 11, 44 + bob, 22, 3, IRON[2]);
  p.rect(cx - 11, 44 + bob, 22, 1, IRON[4]);
  p.ball(cx, 46 + bob, 3.6, 3.4, BONE, 0.3);
  p.set(cx - 2, 45 + bob, DARK);
  p.set(cx + 1, 45 + bob, DARK);
  p.rect(cx - 1, 48 + bob, 2, 1, DARK);

  // ---- Rumpf: breite Brust, von glühenden Rissen durchzogen
  p.ball(cx, 37 + bob, 12.5, 10.5, HIDE, 0.45);
  p.ball(cx - 5.5, 32.5 + bob, 6.2, 4.6, HIDE.slice(1), 0.4);
  p.ball(cx + 5.5, 32.5 + bob, 6.2, 4.6, HIDE.slice(0, 5), 0.4);
  for (let y = 38; y < 44; y += 2) {
    p.line(cx - 5, y + bob, cx - 1, y + 1 + bob, HIDE[1]);
    p.line(cx + 4, y + bob, cx, y + 1 + bob, HIDE[0]);
  }
  const crack = cast ? F4 : F2,
    crackLo = cast ? F3 : F1;
  p.line(cx - 0.5, 29 + bob, cx - 0.5, 42 + bob, crack);
  p.line(cx - 0.5, 33 + bob, cx - 6, 36 + bob, crackLo);
  p.line(cx - 0.5, 33 + bob, cx + 5, 36 + bob, crackLo);
  p.line(cx - 6, 36 + bob, cx - 8, 40 + bob, crackLo);
  p.line(cx + 5, 36 + bob, cx + 7, 40 + bob, crackLo);
  p.line(cx - 0.5, 38 + bob, cx - 4, 41 + bob, crackLo);
  p.line(cx - 0.5, 38 + bob, cx + 3, 41 + bob, crackLo);
  p.set(cx - 0.5, 33 + bob, F4);

  // ---- Arme, Klauen und die Flammen darüber
  for (const sx of [-1, 1]) {
    const ex = cx + sx * (cast ? 22 : 20),
      ey = (cast ? 27 : 38) + bob;
    const hx = cx + sx * (cast ? 26.5 : 25),
      hy = (cast ? 17 : 47 + (phase ? -1 : 1) * sx) + bob;
    p.capsule(cx + sx * 13.5, 29 + bob, ex, ey, 5, 4.2, HIDE, 0.4);
    p.capsule(ex, ey, hx, hy, 4, 3.2, HIDE.slice(0, 5), 0.4);
    // Armschiene
    const mx = (ex + hx) / 2,
      my = (ey + hy) / 2;
    p.rect(mx - 3.5, my - 1.5, 7, 3, IRON[3]);
    p.rect(mx - 3.5, my - 1.5, 7, 1, IRON[5]);
    p.set(mx - 0.5, my - 0.5, crackLo);
    // Klaue
    p.ball(hx, hy, 3.4, 3.2, HIDE.slice(1), 0.3);
    for (let k = -1; k <= 1; k++) {
      const dir = cast ? -1 : 1;
      p.line(hx + k * 2.2 - 0.5, hy + dir * 2, hx + k * 2.6 - 0.5 + sx * 0.6, hy + dir * 5.5, HORN[3]);
      p.set(hx + k * 2.6 - 0.5 + sx * 0.6, hy + dir * 6, HORN[4]);
    }
    const fr = cast ? 11 : 6.5;
    flame(p, hx, hy - (cast ? 2 : 3), fr, fr * 1.7, (phase ? 1 : -1) * sx);
    if (cast) {
      p.set(hx - 7, hy - 9 + (phase ? 3 : -2), F2);
      p.set(hx + 7, hy - 12 + (phase ? -3 : 2), F2);
    }
  }

  // ---- Schultern mit Dornen
  for (const sx of [-1, 1]) {
    p.ball(cx + sx * 14, 28 + bob, 6.2, 5, HIDE, 0.45);
    p.tri(cx + sx * 12, 24.5 + bob, cx + sx * 17.5, 25.5 + bob, cx + sx * 19.5, 16 + bob, HORN[2]);
    p.line(cx + sx * 13, 24 + bob, cx + sx * 19, 16.5 + bob, HORN[4]);
    p.tri(cx + sx * 9, 23.5 + bob, cx + sx * 12.5, 24 + bob, cx + sx * 12, 18.5 + bob, HORN[1]);
  }

  // ---- Hörner: weit ausladend, nach oben gebogen
  for (const sx of [-1, 1]) {
    p.capsule(cx + sx * 6, 13.5 + bob, cx + sx * 14.5, 11.5 + bob, 3.3, 2.7, HORN, 0.3);
    p.capsule(cx + sx * 14.5, 11.5 + bob, cx + sx * 19, 5 + bob, 2.7, 1.6, HORN, 0.3);
    p.capsule(cx + sx * 19, 5 + bob, cx + sx * 17.5, 0.5 + bob, 1.6, 0.6, HORN.slice(1), 0.3);
    for (let k = 0; k < 4; k++) p.line(cx + sx * (8 + k * 2.6), 10.5 + bob - k * 0.3, cx + sx * (8.5 + k * 2.6), 15.5 + bob - k * 0.8, HORN[0]);
  }

  // ---- Kopf
  p.ball(cx, 19 + bob, 8.2, 8.6, HIDE, 0.45);
  // Brauenwulst, Wangenknochen
  p.line(cx - 7, 16 + bob, cx - 1.5, 18 + bob, HIDE[0]);
  p.line(cx + 6, 16 + bob, cx + 0.5, 18 + bob, HIDE[0]);
  p.line(cx - 7, 15 + bob, cx - 2, 16.6 + bob, HIDE[5]);
  p.set(cx - 6.5, 22 + bob, HIDE[4]);
  p.set(cx + 5.5, 22 + bob, HIDE[2]);
  // Augen: schräge Schlitze
  for (const sx of [-1, 1]) {
    const ex = cx + (sx < 0 ? -6 : 2);
    p.rect(ex, 18 + bob, 4, 2, DARK);
    p.rect(ex + (sx < 0 ? 1 : 0), 18 + bob, 3, 1, hot);
    p.set(ex + (sx < 0 ? 2 : 1), 19 + bob, cast ? F4 : F2);
    p.set(ex + (sx < 0 ? 3 : 0), 18 + bob, F4);
    if (cast) {
      p.set(ex + (sx < 0 ? -1 : 4), 17 + bob, F3);
      p.set(ex + (sx < 0 ? -2 : 5), 16 + bob, F2);
    }
  }
  // Nase, Rachen mit Fangzähnen
  p.set(cx - 1, 21 + bob, HIDE[0]);
  p.set(cx, 21 + bob, HIDE[0]);
  const jaw = cast ? 3 : 1;
  p.rect(cx - 4, 23 + bob, 8, 1 + jaw, cast ? F2 : DARK);
  if (cast) p.rect(cx - 2, 24 + bob, 4, 2, F4);
  for (let x = -4; x < 4; x += 2) {
    p.set(cx + x, 23 + bob, BONE[4]);
    p.set(cx + x + 1, 23 + jaw + bob, BONE[3]);
  }
  p.set(cx - 4, 24 + bob, BONE[4]);
  p.set(cx + 3, 24 + bob, BONE[4]);
  // Kinnbart aus Dornen
  p.tri(cx - 2.5, 26 + jaw + bob, cx + 2.5, 26 + jaw + bob, cx, 30.5 + jaw + bob, HORN[1]);
  p.set(cx - 0.5, 27 + jaw + bob, HORN[3]);

  // ---- Krone aus Feuer zwischen den Hörnern
  for (let k = -2; k <= 2; k++) {
    const x = cx + k * 3,
      h = (k === 0 ? 9 : Math.abs(k) === 1 ? 6.5 : 4.5) + ((k + phase) & 1 ? 1.5 : 0) + (cast ? 3 : 0);
    flame(p, x, 12.5 + bob, 3.6, h, (k + phase) & 1 ? 1 : -1, [F1, F2, F3]);
  }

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
  s.hell0 = fuerst(0, false);
  s.hell1 = fuerst(1, false);
  s.hellA = fuerst(0, true);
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
