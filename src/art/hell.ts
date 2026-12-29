// Die Hölle: ihr Feuer und ihre Kulisse – Seelenlaternen, Banner, Ketten, Amboss. Die Rippen und der Schädel des Titanen, Käfige, Pfähle und
// Gerippe stehen in deko/hoelle.ts. Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';

const OUT = hex('#090406');
const CHAR = ramp('#0b0606', '#1d100e', '#341c17', '#4d281d', '#6e3822', '#96542b');
const IRON = ramp('#0a0a0f', '#191a22', '#2c2e3a', '#474a5a', '#6c7084', '#9ca0b2');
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
  }
  s.hmal = mal();
  s.hkette = kette();
  s.hamboss = amboss();
  s.gluticon = glutIcon();
  return s;
}
