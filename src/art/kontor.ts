// Turmsturm, Etage 1: die Kulisse des Kontors – Türen aus Nussbaum, das Portal der Direktion und die runde Tresortür,
// Leuchten aus Milchglas, das große Relief mit der Uhr, Paternoster, Rohrpostbüchsen, Ventilatoren, das Luftschiff vor der
// Terrasse und alles, was auf, an und unter den Tischen eines Büros von 1935 steht.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { BURL, CHROME, GOLD, IVORY, NAVY, NERO, OUT, OX, STONE, WARM, draw, fan, frame, neon, pick, sign } from './erdgeschoss';
import { write } from './tiles/turm';

const TRAV = ramp('#6b5d47', '#8d7d62', '#ae9d7e', '#c8b895', '#dbcdac', '#ece1c6');
const WALN = ramp('#1e110a', '#351f13', '#4f311d', '#6b4529', '#885c38', '#a87a4e');
const ZEBRA = ramp('#2a1a10', '#4a2f1c', '#7a5230', '#a3744a', '#c69a68', '#dfbb88');
const SEA = ramp('#1f4a44', '#33695f', '#4f8b7e', '#74ab9b', '#9ecabb', '#cbe6da');
const CORAL = ramp('#5a1e18', '#8a3428', '#b8513e', '#d97560', '#ee9f88', '#f8c9b6');
const PAPER = ramp('#8d8670', '#b5ae96', '#d6cfb8', '#ebe6d3', '#f8f5e8');
const BLUEP = ramp('#10264f', '#183a74', '#245096', '#8fb4e4', '#dcebff');
const FELT = ramp('#0d2a20', '#14402f', '#1c5640', '#286d52', '#3a8767');
const SILVER = ramp('#2a3240', '#4a5668', '#74829a', '#a2b0c4', '#ced8e6', '#f4f8fc');
/** Milchglas, brennend */
const OPAL = ['#b08c54', '#d9b87c', '#f0dcae', '#fdf6e0'].map((c) => emi(c));
const FIRE = ['#7a1606', '#d2400c', '#ff8a1e', '#ffd05a', '#fff3b8'].map((c) => emi(c));
const TEALG = ['#0a5a64', '#22d8d8', '#c0fff8'].map((c) => emi(c));

const zebra = (p: Pix, x0: number, y0: number, w: number, h: number, base = 3): void => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.set(x0 + x, y0 + y, pick(ZEBRA, base + (Math.sin(x * 1.7 + Math.sin(y * 0.12) * 1.4) > 0.5 ? -1.4 : 0)));
};
const arc = (p: Pix, cx: number, cy: number, r: number, c: Col, from = 0, to = Math.PI, ky = 1): void => {
  const n = Math.ceil(r * Math.abs(to - from) * 1.6) + 2;
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    p.set(cx + Math.cos(a) * r, cy - Math.sin(a) * r * ky, c);
  }
};

// ---------------------------------------------------------------- Türen, Fenster

/** Nussbaum, in der Mitte ein rundes Fenster mit Strahlen (Band links) */
const walnutDoor = (): Pix =>
  draw(32, 48, (p) => {
    for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) p.set(x, y, pick(WALN, 3 + (Math.sin(Math.abs(x - 15.5) * 0.8 + Math.sin(y * 0.2) * 1.2) > 0.5 ? 1 : 0)));
    frame(p, 0, 0, 32, 48, WALN[5], WALN[0]);
    frame(p, 3, 3, 26, 41, WALN[1], WALN[5]);
    p.disc(16, 16, 10.4, 10.4, GOLD[3]);
    p.disc(16, 16, 9, 9, GOLD[1]);
    for (let y = 7; y < 25; y++) for (let x = 7; x < 25; x++) {
      const dx = x - 15.5,
        dy = y - 15.5;
      if (Math.hypot(dx, dy) < 8) p.set(x, y, emi(['#b8a070', '#d8c498', '#efe2bc'][(Math.floor((Math.atan2(dy, dx) + 3.2) * 2.2) + (Math.hypot(dx, dy) < 3 ? 1 : 0)) % 3]));
    }
    arc(p, 16, 16, 8, GOLD[4], 0, 6.3);
    p.rect(3, 30, 26, 2, GOLD[4]);
    p.rect(3, 32, 26, 1, WALN[0]);
    p.rect(3, 34, 26, 1, GOLD[3]);
    p.rect(26, 19, 2, 9, GOLD[5]);
    p.rect(28, 19, 1, 9, GOLD[1]);
    p.rect(0, 43, 32, 4, GOLD[2]);
    p.rect(0, 43, 32, 1, GOLD[4]);
    p.rect(0, 47, 32, 1, OUT);
  }, false);
/** Portal der Direktion: Lack in Petrol, darauf ein halber Sonnenaufgang (32 × 64, Band links) */
const portal = (): Pix =>
  draw(32, 64, (p) => {
    p.rect(0, 0, 32, 64, SEA[0]);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const dx = 31.5 - x,
        dy = 34 - y;
      const d = Math.hypot(dx, dy);
      if (dy > 0 && d < 30) p.set(x, y, Math.floor((Math.atan2(dy, dx) / Math.PI) * 18) & 1 ? pick(GOLD, 3.6 - d / 22) : SEA[1]);
      if (d < 7 && dy > 0) p.set(x, y, CORAL[3]);
    }
    for (const r of [7, 18, 30]) arc(p, 31.5, 34, r, GOLD[5], Math.PI / 2, Math.PI);
    p.rect(0, 34, 32, 2, GOLD[4]);
    p.rect(0, 36, 32, 1, GOLD[1]);
    for (let k = 0; k < 4; k++) {
      p.rect(28 - k * 6, 39, 2, 18 - k * 3, GOLD[4]);
      p.rect(30 - k * 6, 39, 1, 18 - k * 3, GOLD[1]);
    }
    p.rect(27, 24, 3, 18, GOLD[5]);
    p.rect(29, 24, 1, 18, GOLD[2]);
    p.rect(0, 59, 32, 5, GOLD[2]);
    p.rect(0, 59, 32, 1, GOLD[4]);
    frame(p, 0, 0, 32, 64, GOLD[4], GOLD[1]);
  }, false);
/** Tresortür (zwei Zellen breit und hoch): ein Rad, Riegel, Nieten */
const vault = (): Pix =>
  draw(64, 64, (p) => {
    p.rect(0, 0, 64, 64, SILVER[1]);
    for (let y = 0; y < 64; y += 2) for (let x = (y >> 1) & 1; x < 64; x += 5) p.set(x, y, SILVER[2]);
    frame(p, 0, 0, 64, 64, SILVER[4], SILVER[0]);
    p.disc(32, 32, 30, 30, SILVER[0]);
    p.disc(32, 32, 28.6, 28.6, SILVER[4]);
    p.disc(32.6, 32.6, 27, 27, SILVER[2]);
    p.disc(32, 32, 24, 24, SILVER[1]);
    p.disc(32, 32, 23, 23, SILVER[3]);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 6.283;
      p.disc(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26, 1.5, 1.5, SILVER[5]);
    }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283 + 0.39;
      p.capsule(32 + Math.cos(a) * 13, 32 + Math.sin(a) * 13, 32 + Math.cos(a) * 21, 32 + Math.sin(a) * 21, 2, 2, SILVER);
    }
    p.disc(32, 32, 12, 12, GOLD[1]);
    p.disc(32, 32, 11, 11, GOLD[3]);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.283 - 1.57;
      p.capsule(32, 32, 32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14, 1.6, 1.4, GOLD);
      p.disc(32 + Math.cos(a) * 14.5, 32 + Math.sin(a) * 14.5, 2.4, 2.4, OX[3]);
    }
    p.disc(32, 32, 4, 4, GOLD[5]);
    p.disc(32, 32, 2, 2, OX[3]);
  }, false);
/** Fensterscheibe: Bronze, unten ein geätzter Fächer */
const glass = (): Pix =>
  draw(32, 48, (p) => {
    frame(p, 0, 0, 32, 48, GOLD[4], GOLD[2]);
    p.rect(0, 13, 32, 1, GOLD[3]);
    p.rect(15, 0, 1, 13, GOLD[3]);
    const G = hex('#d8e8e0');
    for (const r of [9, 13]) for (let i = 0; i < 26; i += 2) p.set(16 + Math.cos((i / 25) * Math.PI) * r, 47 - Math.sin((i / 25) * Math.PI) * r, G);
    for (let k = 0; k < 12; k++) if (k % 3 !== 2) {
      p.set(4 + k, 32 - k, G);
      p.set(7 + k, 32 - k, G);
    }
  }, false);

// ---------------------------------------------------------------- Leuchten

/** Pendel aus drei Schalen Milchglas an Messingringen */
const pendant = (): Pix =>
  draw(40, 40, (p) => {
    p.rect(19, 0, 2, 16, GOLD[3]);
    for (const [y, w, h] of [
      [14, 12, 5],
      [20, 24, 6],
      [27, 38, 6],
    ]) {
      for (let x = 0; x < w; x++) p.rect(20 - w / 2 + x, y, 1, h, OPAL[Math.min(3, Math.floor((1 - Math.abs(x - w / 2) / (w / 2)) * 5))]);
      p.rect(20 - w / 2, y + h - 1, w, 1, GOLD[4]);
      p.rect(20 - w / 2, y, w, 1, GOLD[5]);
    }
    p.disc(20, 34, 8, 3, OPAL[3]);
    p.disc(20, 37, 2, 2, GOLD[4]);
  });
/** Kronleuchter: ein Zylinder aus Glasstäben, darunter Ringe */
const crown = (): Pix =>
  draw(72, 64, (p) => {
    for (const x of [16, 35, 54]) p.rect(x, 0, 2, 20, GOLD[3]);
    for (const [y, w, h] of [
      [18, 68, 14],
      [32, 50, 12],
      [44, 30, 10],
      [54, 12, 7],
    ]) {
      for (let x = 0; x < w; x++) {
        const X = 36 - w / 2 + x;
        const e = 1 - Math.abs(x - w / 2) / (w / 2);
        p.rect(X, y, 1, h, x % 4 === 3 ? GOLD[2] : OPAL[Math.min(3, Math.floor(0.8 + e * 3.4))]);
      }
      p.rect(36 - w / 2, y, w, 2, GOLD[4]);
      p.rect(36 - w / 2, y, w, 1, GOLD[5]);
      p.rect(36 - w / 2, y + h - 1, w, 1, GOLD[2]);
    }
  });
/** Schale mit einem Bogen: Stehleuchte aus Messing */
const uplight = (): Pix =>
  draw(22, 56, (p) => {
    p.rect(10, 12, 2, 38, GOLD[4]);
    p.rect(12, 12, 1, 38, GOLD[1]);
    for (const y of [18, 30, 42]) p.rect(8, y, 6, 2, GOLD[5]);
    p.disc(11, 51, 8, 3, GOLD[2]);
    p.disc(11, 50, 7, 2, GOLD[4]);
    for (let y = 0; y < 9; y++) p.rect(11 - 10 + y, 3 + y, 20 - y * 2, 1, OPAL[y < 3 ? 3 : y < 6 ? 2 : 1]);
    p.rect(1, 2, 20, 1, OPAL[3]);
    p.rect(8, 11, 6, 2, GOLD[4]);
  });
/** Gelenklampe am Zeichentisch */
const jointed = (): Pix =>
  draw(26, 30, (p) => {
    p.disc(6, 27, 5, 2, NERO[2]);
    p.line(6, 26, 10, 14, CHROME[4]);
    p.line(7, 26, 11, 14, CHROME[2]);
    p.line(10, 14, 19, 6, CHROME[4]);
    p.line(11, 15, 20, 7, CHROME[2]);
    p.disc(10, 14, 1.6, 1.6, GOLD[4]);
    p.tri(16, 3, 13, 12, 25, 11, SEA[2]);
    p.tri(17, 4, 15, 11, 19, 11, SEA[4]);
    p.rect(14, 12, 11, 2, OPAL[3]);
  });

// ---------------------------------------------------------------- Relief, Uhren, Karten, Bilder

/** Über dem Portal: ein Riese hält die Weltuhr, hinter ihm Strahlen, zu beiden Seiten Flügel und die Stadt (8 × 3 Zellen) */
const relief = (): Pix =>
  draw(256, 96, (p) => {
    const cx = 127.5,
      cy = 40;
    // Strahlen, nach außen gestuft wie eine Orgel
    for (let x = 0; x < 256; x++) {
      const u = Math.abs(x - cx);
      const top = u < 40 ? 0 : 6 + Math.floor((u - 40) / 11) * 7;
      for (let y = top; y < 96; y++) {
        const a = Math.atan2(y - cy, u);
        const ray = Math.floor((a + 2) * 13) & 1;
        p.set(x, y, y === top ? GOLD[5] : ray ? pick(GOLD, 3 - u / 90) : pick(TRAV, 2.4 - u / 90));
      }
    }
    // die Stadt am Fuß
    const rng = mulberry32(7101);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 11; k++) {
        const w = 8 + Math.floor(rng() * 5),
          h = 40 - k * 2.4 + Math.floor(rng() * 9);
        const x = Math.floor(cx + s * (34 + k * 8.6) - w / 2);
        p.rect(x, 96 - h, w, h, SEA[k & 1 ? 1 : 0]);
        p.rect(x, 96 - h, 1, h, SEA[3]);
        p.rect(x, 96 - h, w, 1, GOLD[5]);
        p.rect(x + (w >> 1) - 1, 92 - h, 2, 4, GOLD[4]);
        for (let y = 100 - h; y < 92; y += 5) for (let q = 2; q < w - 1; q += 3) p.rect(x + q, y, 1, 2, rng() < 0.4 ? WARM[2] : SEA[2]);
      }
      // Flügel
      for (let k = 0; k < 9; k++) {
        const y = 38 + k * 3.4,
          l = 66 - k * 5.6;
        for (let q = 0; q < l; q++) {
          const X = cx + s * (20 + q),
            Y = y - Math.sin((q / 66) * 2.1) * (17 - k * 1.2);
          p.rect(X, Y, 1, 4, q % 9 === 0 ? GOLD[1] : pick(IVORY, 3.4 - k * 0.12 - (q / l) * 0.6));
          p.set(X, Y, GOLD[5]);
          p.set(X, Y + 3, GOLD[1]);
        }
      }
    }
    // die Gestalt: Schultern, Arme, Kopf nach unten geneigt
    p.capsule(cx - 13, 66, cx - 20, 40, 7, 5, GOLD);
    p.capsule(cx + 13, 66, cx + 20, 40, 7, 5, GOLD);
    p.capsule(cx - 20, 40, cx - 12, 24, 5, 4, GOLD);
    p.capsule(cx + 20, 40, cx + 12, 24, 5, 4, GOLD);
    p.capsule(cx, 62, cx, 96, 15, 11, GOLD);
    for (const y of [70, 76, 82, 88]) arc(p, cx, y + 6, 11, GOLD[1], 0.5, 2.6, 0.5);
    p.disc(cx, 53, 7, 8.4, GOLD[4]);
    p.disc(cx + 1, 54, 5.6, 7, GOLD[3]);
    p.rect(cx - 4, 52, 3, 1, GOLD[0]);
    p.rect(cx + 2, 52, 3, 1, GOLD[0]);
    p.rect(cx - 2, 58, 5, 1, GOLD[0]);
    // die Kugel mit dem Zifferblatt
    p.disc(cx, 24, 25, 24, GOLD[1]);
    p.disc(cx, 24, 23.6, 22.6, GOLD[5]);
    p.disc(cx, 24, 22, 21, SEA[0]);
    for (const k of [0.34, 0.72]) arc(p, cx, 24, 21, SEA[2], 0, 6.3, k);
    for (const k of [0.34, 0.72]) for (let a = 0; a < 120; a++) p.set(cx + Math.cos((a / 120) * 6.283) * 21 * k, 24 + Math.sin((a / 120) * 6.283) * 20, SEA[2]);
    p.disc(cx, 24, 16, 15.4, OPAL[2]);
    p.disc(cx, 24, 14.6, 14, OPAL[3]);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * 6.283;
      p.rect(cx + Math.cos(a) * 12 - 1, 24 + Math.sin(a) * 11.6 - 1, 2, 2, k % 3 ? WALN[2] : OX[2]);
    }
    p.line(cx, 24, cx - 6, 17, OUT);
    p.line(cx + 1, 24, cx - 5, 17, OUT);
    p.line(cx, 24, cx + 8, 20, OUT);
    p.disc(cx, 24, 2, 2, OX[3]);
    p.rect(0, 93, 256, 3, GOLD[3]);
    p.rect(0, 93, 256, 1, GOLD[5]);
  });
/** Weltkarte aus Einlegeholz, an den Niederlassungen brennt Licht */
const worldMap = (): Pix =>
  draw(160, 72, (p) => {
    zebra(p, 0, 0, 160, 72, 2);
    for (let y = 6; y < 66; y++) for (let x = 6; x < 154; x++) p.set(x, y, pick(NAVY, 1.4 + ((x + y) % 12 === 0 ? 1 : 0)));
    // Kontinente, grob in Blöcken
    const L: [number, number, number, number][] = [
      [14, 14, 34, 8], [20, 20, 28, 9], [26, 28, 14, 6], [31, 33, 8, 4], [38, 36, 14, 8], [40, 43, 12, 9], [42, 51, 6, 9],
      [50, 10, 12, 7], [70, 16, 16, 8], [72, 23, 12, 4], [70, 28, 24, 8], [74, 35, 20, 9], [78, 43, 12, 10], [80, 52, 6, 5],
      [84, 12, 56, 11], [88, 22, 46, 7], [96, 28, 12, 9], [112, 27, 20, 6], [118, 33, 8, 5], [122, 40, 14, 3], [128, 46, 18, 9], [140, 24, 4, 7],
    ];
    const rng = mulberry32(7111);
    for (const [x, y, w, h] of L) for (let j = 0; j < h; j++) {
      const a = Math.floor(rng() * 3),
        b = Math.floor(rng() * 3);
      p.rect(x + a, y + j, w - a - b, 1, pick(BURL, 3 + (j === 0 ? 1 : 0)));
    }
    for (const [x, y] of [
      [34, 23], [78, 19], [82, 22], [100, 20], [141, 27], [44, 46], [84, 50], [134, 50], [104, 33], [122, 30],
    ]) {
      p.disc(x + 0.5, y + 0.5, 2, 2, WARM[1]);
      p.set(x, y, WARM[3]);
    }
    for (const [x0, y0, x1, y1] of [
      [34, 23, 78, 19], [78, 19, 100, 20], [100, 20, 141, 27], [78, 19, 84, 50], [34, 23, 44, 46],
    ]) for (let t = 0; t <= 1; t += 0.03) p.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * 3.14) * 5, GOLD[4]);
    frame(p, 4, 4, 152, 64, GOLD[1], GOLD[4]);
    frame(p, 0, 0, 160, 72, GOLD[5], GOLD[1]);
    p.rect(58, 60, 44, 10, GOLD[2]);
    write(p, 'ZENIT', 66, 62, GOLD[5]);
  }, false);
/** Uhr einer fernen Stadt, darunter ihr Name */
const cityClock = (name: string, h: number, m: number): Pix =>
  draw(38, 40, (p) => {
    p.disc(19, 15, 14, 14, GOLD[3]);
    p.disc(19, 15, 12.6, 12.6, OPAL[2]);
    p.disc(19, 15, 11, 11, OPAL[3]);
    for (let k = 0; k < 12; k++) p.set(19 + Math.cos(k * 0.5236) * 9.6, 15 + Math.sin(k * 0.5236) * 9.6, OUT);
    p.line(19, 15, 19 + Math.sin(h * 0.5236) * 6, 15 - Math.cos(h * 0.5236) * 6, OUT);
    p.line(19, 15, 19 + Math.sin(m * 0.1047) * 9, 15 - Math.cos(m * 0.1047) * 9, OX[2]);
    p.rect(0, 30, 38, 10, NERO[1]);
    frame(p, 0, 30, 38, 10, GOLD[4], GOLD[1]);
    write(p, name, Math.floor((39 - name.length * 6) / 2), 32, WARM[2]);
  }, false);
/** Uhr an einer Säule: stromlinienförmig */
const wallClock = (): Pix =>
  draw(40, 24, (p) => {
    p.rect(2, 8, 36, 8, GOLD[2]);
    for (const y of [8, 11, 14]) p.rect(0, y, 40, 1, GOLD[4]);
    p.disc(20, 12, 11, 11, GOLD[4]);
    p.disc(20, 12, 9.4, 9.4, OPAL[3]);
    for (let k = 0; k < 12; k++) p.set(20 + Math.cos(k * 0.5236) * 8, 12 + Math.sin(k * 0.5236) * 8, OUT);
    p.line(20, 12, 16, 8, OUT);
    p.line(20, 12, 25, 9, OUT);
  });
const portrait = (k: number): Pix =>
  draw(34, 44, (p) => {
    p.rect(0, 0, 34, 44, GOLD[2]);
    frame(p, 0, 0, 34, 44, GOLD[5], GOLD[0]);
    frame(p, 3, 3, 28, 38, GOLD[0], GOLD[4]);
    p.rect(4, 4, 26, 36, [FELT[1], WALN[1], NAVY[1]][k]);
    for (let y = 4; y < 40; y++) for (let x = 4; x < 30; x++) if ((x * 3 + y * 5) % 17 === 0) p.set(x, y, [FELT[2], WALN[2], NAVY[2]][k]);
    const S = ramp('#5a3a28', '#96694a', '#c8956e', '#e8bf98');
    p.capsule(17, 34, 17, 40, 11, 11, k === 1 ? SEA : NERO);
    p.tri(13, 26, 21, 26, 17, 36, PAPER[4]);
    p.rect(16, 28, 2, 9, [OX[3], CORAL[2], GOLD[3]][k]);
    p.ball(17, 17, 6, 8, S);
    if (k === 1) {
      p.disc(17, 11, 7, 4, OX[2]);
      p.disc(11, 16, 2, 6, OX[2]);
      p.disc(23, 16, 2, 6, OX[2]);
    } else {
      p.disc(17, 10, 6, 3, k ? NERO[2] : STONE[3]);
      p.rect(13, 21, 8, 2, k ? NERO[2] : STONE[3]);
    }
    p.set(15, 17, OUT);
    p.set(19, 17, OUT);
    for (let y = 4; y < 40; y++) for (let x = 4; x < 30; x++) if (x < 4 || x > 29 || y > 39) p.set(x, y, GOLD[1]);
  }, false);
/** Pläne an der Wand, auf blauem Grund: Turm, Brücke, Luftschiff */
const blueprint = (k: number): Pix =>
  draw(48, 36, (p) => {
    p.rect(0, 0, 48, 36, BLUEP[1]);
    frame(p, 0, 0, 48, 36, BLUEP[2], BLUEP[0]);
    for (let x = 4; x < 48; x += 8) for (let y = 1; y < 35; y++) if (y % 3 === 0) p.set(x, y, BLUEP[2]);
    const L = BLUEP[4];
    if (k === 0) for (let q = 0; q < 6; q++) {
      const w = 26 - q * 4;
      frame(p, 24 - w / 2, 27 - q * 4, w, 5, L, L);
    } else if (k === 1) {
      p.rect(3, 25, 42, 1, L);
      for (const x of [13, 34]) p.rect(x, 8, 1, 23, L);
      for (let t = -1; t <= 1; t += 0.05) p.set(23.5 + t * 10, 22 - t * t * 13, L);
      for (let x = 15; x < 34; x += 3) p.line(x, 24, x, 22 - ((x - 23.5) / 10.5) ** 2 * 13, BLUEP[3]);
    } else {
      for (let a = 0; a < 90; a++) p.set(24 + Math.cos((a / 90) * 6.283) * 18, 15 + Math.sin((a / 90) * 6.283) * 6, L);
      p.rect(18, 21, 12, 3, L);
      for (const x of [14, 20, 28, 34]) p.line(x, 10, x, 20, BLUEP[3]);
    }
    p.rect(33, 30, 12, 4, BLUEP[0]);
    p.rect(34, 31, 8, 1, L);
    for (const x of [2, 45]) p.set(x, 1, CORAL[3]);
  }, false);
/** Fahne des Hauses: Petrol, ein goldener Zenit */
const banner = (): Pix =>
  draw(32, 96, (p) => {
    for (let y = 2; y < 96; y++) for (let x = 2; x < 30; x++) {
      if (y > 84 + Math.abs(x - 15.5) * -0.7 + 10) continue;
      p.set(x, y, pick(SEA, 0.6 + Math.sin(x * 0.5) * 0.7));
    }
    p.rect(0, 0, 32, 3, GOLD[4]);
    for (const x of [4, 27]) p.rect(x, 3, 1, 78, GOLD[3]);
    fan(p, 16, 42, 11, 9, GOLD[4], CORAL[2], GOLD[5]);
    p.rect(5, 42, 22, 2, GOLD[4]);
    for (let k = 0; k < 4; k++) p.rect(16 - (4 - k) * 2, 47 + k * 4, (4 - k) * 4, 2, GOLD[4]);
    for (let k = 0; k < 3; k++) for (let q = -k * 3 - 1; q <= k * 3 + 1; q++) p.rect(16 + q, 12 + k * 5 + Math.abs(q), 1, 2, GOLD[5 - k]);
  }, false);
/** Teppich im Direktorzimmer: eine Sonne über Wellen (liegt flach) */
const rug = (): Pix =>
  draw(96, 96, (p) => {
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      const dx = x - 47.5,
        dy = y - 47.5;
      const d = Math.hypot(dx, dy);
      if (d > 47) continue;
      const a = Math.atan2(dy, dx);
      const seg = Math.floor((a / Math.PI) * 12 + 24) & 1;
      p.set(x, y, d > 44 ? GOLD[2] : d > 38 ? SEA[0] : d > 36.6 ? GOLD[3] : d > 14 ? (seg ? CORAL[d > 26 ? 2 : 1] : IVORY[d > 26 ? 2 : 3]) : d > 12.6 ? GOLD[3] : seg ? SEA[1] : SEA[2]);
      if (d < 5) p.set(x, y, GOLD[4]);
    }
  }, false);

// ---------------------------------------------------------------- Paternoster, Rohrpost, Ventilator, Luftschiff

/** Kabine des Paternosters: Wurzelholz, Griffstange, Lampe; k = 1: jemand hat seine Aktentasche vergessen */
const cabin = (k: number): Pix =>
  draw(32, 52, (p) => {
    for (let y = 0; y < 52; y++) for (let x = 0; x < 32; x++) p.set(x, y, pick(BURL, 2.8 + Math.sin(Math.abs(x - 15.5) * 0.7 + y * 0.2) * 1.2));
    p.rect(0, 0, 32, 5, GOLD[2]);
    p.rect(4, 1, 24, 3, OPAL[3]);
    p.rect(0, 5, 32, 1, OUT);
    frame(p, 3, 9, 26, 25, GOLD[4], GOLD[1]);
    p.rect(5, 11, 22, 21, SILVER[1]);
    for (let q = 0; q < 16; q++) {
      p.set(7 + q, 29 - q, SILVER[3]);
      p.set(9 + q, 29 - q, SILVER[2]);
    }
    p.rect(2, 37, 28, 2, GOLD[4]);
    p.rect(0, 46, 32, 6, OX[1]);
    p.rect(0, 46, 32, 1, OUT);
    p.rect(0, 50, 32, 2, GOLD[3]);
    p.rect(0, 0, 2, 52, GOLD[3]);
    p.rect(30, 0, 2, 52, GOLD[1]);
    if (k === 1) {
      p.rect(17, 38, 11, 8, WALN[2]);
      p.rect(17, 38, 11, 1, WALN[4]);
      p.rect(21, 36, 3, 2, WALN[1]);
      p.rect(22, 40, 2, 2, GOLD[5]);
    } else if (k === 2) {
      // ein Hut am Haken, ein Schirm in der Ecke
      p.rect(5, 28, 9, 2, STONE[2]);
      p.rect(6, 25, 7, 3, STONE[1]);
      p.line(27, 30, 25, 45, NERO[3]);
    }
  }, false);
/** Rohrpostbüchse: Messing, Filzringe in Koralle */
const capsule = (): Pix =>
  draw(18, 10, (p) => {
    p.capsule(4, 5, 13, 5, 3.6, 3.6, GOLD);
    p.rect(3, 1, 2, 8, CORAL[2]);
    p.rect(12, 1, 2, 8, CORAL[2]);
    p.rect(3, 2, 2, 2, CORAL[4]);
    p.rect(12, 2, 2, 2, CORAL[4]);
  });
/** Flügelrad des Deckenventilators, von unten (flach) */
const blades = (): Pix =>
  draw(64, 64, (p) => {
    for (let k = 0; k < 4; k++) {
      const a = k * 1.5708 + 0.2;
      for (let r = 7; r < 31; r += 0.4) for (let s = -4; s <= 4; s += 0.5) {
        const w = s * (0.6 + r / 60);
        p.set(32 + Math.cos(a) * r - Math.sin(a) * w, 32 + Math.sin(a) * r + Math.cos(a) * w, s < -2 ? WALN[5] : s > 2 ? WALN[1] : WALN[3]);
      }
    }
    p.disc(32, 32, 7, 7, GOLD[2]);
    p.disc(32, 32, 5.4, 5.4, GOLD[4]);
    p.disc(31, 31, 2.4, 2.4, GOLD[5]);
  }, false);
const fanRod = (): Pix =>
  draw(12, 24, (p) => {
    p.rect(5, 0, 2, 17, GOLD[4]);
    p.rect(2, 0, 8, 2, GOLD[2]);
    p.disc(6, 18, 5, 4, GOLD[3]);
    p.disc(5, 17, 3, 2, GOLD[5]);
  });
/** Luftschiff von der Seite, der Bug rechts; Suchscheinwerfer beleuchten es von unten */
const airship = (): Pix =>
  draw(200, 64, (p) => {
    const cx = 100,
      cy = 27;
    for (let y = 0; y < 56; y++) for (let x = 0; x < 200; x++) {
      const u = (x - cx) / 94,
        w = 22 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), u > 0 ? 2.6 : 2)), 0.6);
      const v = (y - cy) / Math.max(1, w);
      if (Math.abs(v) > 1 || w < 1) continue;
      // Rippen und Bahnen, von unten angestrahlt
      const rib = (x - 6) % 16 === 0;
      const lane = Math.abs(((v + 1) * 5) % 1) < 0.12;
      p.set(x, y, pick(SILVER, (v > 0 ? 2.2 + v * 2.2 : 2.2 + v * 1.4) - (rib ? 1 : 0) - (lane ? 0.6 : 0)));
    }
    // Leitwerk
    for (const s of [-1, 1]) for (let k = 0; k < 22; k++) p.rect(4 + k, s < 0 ? 24 - Math.min(20, k * 1.1 + 2) : 31, 1, Math.min(20, k * 1.1 + 2), pick(SILVER, 2 + (k % 6 === 0 ? -1 : 0) + (s > 0 ? 1 : 0)));
    p.rect(4, 6, 10, 9, CORAL[2]);
    p.rect(4, 6, 10, 1, CORAL[4]);
    // Gondel mit erleuchteten Fenstern
    p.rect(112, 48, 40, 8, SILVER[2]);
    p.rect(112, 48, 40, 1, SILVER[4]);
    p.rect(114, 55, 36, 2, SILVER[1]);
    for (let x = 115; x < 150; x += 4) p.rect(x, 50, 3, 3, WARM[2]);
    for (const x of [52, 82]) {
      p.capsule(x, 52, x + 10, 52, 3, 2.4, SILVER);
      p.rect(x - 3, 47, 1, 10, SILVER[3]);
    }
    const q = new Pix(40, 10);
    write(q, 'ZENIT', 0, 0, 0xffffff);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 32; x++) if (q.has(x, y)) p.rect(66 + x * 2, 18 + y * 2, 2, 2, WARM[1]);
    p.set(196, 27, emi('#ff4030'));
  });

/** Die Stadt in der Ferne, hinter den Dächern gegenüber */
const skyline = (): Pix =>
  draw(256, 72, (p) => {
    const rng = mulberry32(7151);
    for (const [R, n, base] of [
      [ramp('#0e1430', '#161e40', '#1e2850'), 26, 44],
      [ramp('#0a0e22', '#10162e', '#1a2242'), 22, 26],
    ] as [Col[], number, number][]) {
      for (let k = 0; k < n; k++) {
        const w = 9 + Math.floor(rng() * 12),
          h = base * (0.55 + rng() * 0.8);
        const x = Math.floor((k / n) * 262 - 6 + rng() * 5);
        p.rect(x, 72 - h, w, h, R[1]);
        p.rect(x, 72 - h, 1, h, R[2]);
        if (rng() < 0.5) p.rect(x + 2, 68 - h, w - 4, 4, R[1]);
        if (rng() < 0.3) p.rect(x + (w >> 1), 60 - h, 1, 8, R[2]);
        for (let y = 74 - h; y < 71; y += 4) for (let q = 2; q < w - 1; q += 3) if (rng() < 0.26) p.set(x + q, y, rng() < 0.8 ? WARM[1] : TEALG[1]);
      }
    }
  }, false);

// ---------------------------------------------------------------- Auf und neben den Tischen

/** Drehstuhl der Stenotypistin, Polster in Koralle bzw. Petrol */
const chair = (R: Col[]): Pix =>
  draw(24, 34, (p) => {
    p.capsule(6, 9, 18, 9, 4, 4, R);
    p.rect(11, 12, 2, 7, CHROME[3]);
    p.capsule(5, 20, 19, 20, 3, 3, R);
    p.rect(4, 22, 16, 1, R[0]);
    p.rect(11, 23, 2, 6, CHROME[4]);
    p.line(12, 28, 4, 32, CHROME[3]);
    p.line(12, 28, 20, 32, CHROME[3]);
    p.line(12, 28, 12, 32, CHROME[4]);
    for (const x of [4, 12, 20]) p.disc(x, 32, 1.2, 1.2, NERO[1]);
  });
/** Konferenzstuhl: hohe Lehne, Leder, Zebrano */
const highChair = (): Pix =>
  draw(26, 44, (p) => {
    zebra(p, 4, 1, 18, 26, 3);
    p.rect(6, 4, 14, 20, SEA[1]);
    for (const x of [9, 13, 17]) p.rect(x, 4, 1, 20, SEA[0]);
    p.rect(6, 4, 14, 1, SEA[3]);
    p.capsule(5, 28, 21, 28, 3, 3, SEA);
    for (const x of [4, 20]) {
      p.rect(x, 18, 2, 24, ZEBRA[2]);
      p.rect(x, 18, 1, 24, ZEBRA[4]);
    }
  });
const ladder = (): Pix =>
  draw(22, 84, (p) => {
    for (const x of [2, 17]) {
      p.rect(x, 0, 3, 82, WALN[4]);
      p.rect(x, 0, 1, 82, WALN[5]);
    }
    for (let y = 6; y < 80; y += 8) {
      p.rect(5, y, 12, 2, WALN[3]);
      p.rect(5, y, 12, 1, WALN[5]);
    }
    for (const x of [3, 18]) {
      p.disc(x, 81, 2.2, 2.2, GOLD[4]);
      p.disc(x, 2, 2.2, 2.2, GOLD[4]);
    }
  });
/** Häuser des Stadtmodells: Gips, gestuft */
const plasterTower = (k: number): Pix =>
  draw([22, 16, 26][k], [58, 38, 30][k], (p) => {
    const w = p.w - 2,
      h = p.h - 1;
    const steps = [5, 3, 3][k];
    for (let q = 0; q < steps; q++) {
      const W = w - q * (k === 0 ? 4 : 3) * (k === 2 ? 1.8 : 1),
        y = (h / steps) * q;
      const H = h - y;
      p.rect(1 + (w - W) / 2, h - H * (1 - 0) + 0 - (h - y - H), W, 0, PAPER[3]);
      const y0 = h - (h / steps) * (q + 1);
      p.rect(1 + (w - W) / 2, y0, W, h / steps + 1, PAPER[3]);
      p.rect(1 + (w - W) / 2, y0, W * 0.4, h / steps + 1, PAPER[4]);
      p.rect(1 + (w - W) / 2 + W - 2, y0, 2, h / steps + 1, PAPER[1]);
      p.rect(1 + (w - W) / 2, y0, W, 1, PAPER[4]);
      for (let x = 2; x < W - 1; x += 3) p.rect(1 + (w - W) / 2 + x, y0 + 2, 1, h / steps - 2, PAPER[1]);
    }
    if (k === 0) p.rect(p.w / 2 - 1, 0, 2, 6, GOLD[4]);
  });
const rolls = (): Pix =>
  draw(22, 30, (p) => {
    p.rect(4, 14, 14, 15, WALN[2]);
    p.rect(4, 14, 14, 1, WALN[5]);
    p.rect(4, 20, 14, 1, GOLD[3]);
    for (const [x, y, c] of [
      [6, 3, 0], [10, 0, 1], [14, 4, 0], [8, 6, 1],
    ]) {
      const R = c ? BLUEP : PAPER;
      p.rect(x, y, 3, 14 - y, R[3]);
      p.rect(x, y, 1, 14 - y, R[4]);
      p.set(x + 1, y, R[0]);
    }
  });
const sack = (): Pix =>
  draw(26, 32, (p) => {
    const S = ramp('#3d3322', '#5f5136', '#85744f', '#a8966a', '#c6b588');
    p.ball(13, 20, 11, 11, S);
    p.rect(8, 3, 10, 9, S[2]);
    p.rect(8, 3, 3, 9, S[3]);
    p.rect(7, 9, 12, 2, CORAL[2]);
    p.rect(6, 17, 14, 7, S[1]);
    write(p, 'ZP', 8, 17, PAPER[3]);
  });
const mailCart = (): Pix =>
  draw(44, 36, (p) => {
    p.rect(3, 12, 38, 3, WALN[4]);
    p.rect(3, 25, 38, 3, WALN[4]);
    for (const x of [3, 39]) p.rect(x, 4, 2, 27, GOLD[3]);
    for (const x of [6, 38]) {
      p.disc(x, 32, 3, 3, NERO[1]);
      p.disc(x, 32, 1.4, 1.4, CHROME[4]);
    }
    const rng = mulberry32(7201);
    for (const y of [12, 25]) for (let x = 6; x < 37; x += 4) {
      const h = 4 + Math.floor(rng() * 5);
      const R = [PAPER, PAPER, SEA, CORAL][Math.floor(rng() * 4)];
      p.rect(x, y - h, 3, h, pick(R, 3));
      p.rect(x, y - h, 1, h, pick(R, 4));
    }
  });
const barCart = (): Pix =>
  draw(40, 40, (p) => {
    for (const x of [3, 35]) p.rect(x, 6, 2, 28, GOLD[4]);
    for (const y of [15, 30]) {
      p.rect(3, y, 34, 2, SILVER[4]);
      p.rect(3, y + 2, 34, 1, GOLD[2]);
    }
    for (const x of [6, 34]) {
      p.disc(x, 36, 3, 3, NERO[1]);
      p.disc(x, 36, 1.4, 1.4, GOLD[4]);
    }
    for (const [x, h, R] of [
      [8, 10, FELT], [13, 8, GOLD], [18, 11, CORAL], [25, 6, SILVER], [30, 7, SILVER],
    ] as [number, number, Col[]][]) {
      p.rect(x, 15 - h + 3, 4, h - 3, pick(R, 3));
      p.rect(x, 15 - h + 3, 1, h - 3, pick(R, 4));
      p.rect(x + 1, 15 - h, 2, 3, pick(R, 2));
    }
    p.disc(13, 26, 5, 4, SILVER[3]);
    p.disc(27, 27, 4, 3, CORAL[3]);
  });
/** Musiktruhe: gerundet, die Skala leuchtet */
const radio = (): Pix =>
  draw(34, 40, (p) => {
    p.disc(17, 14, 15, 13, WALN[3]);
    p.rect(2, 14, 30, 25, WALN[3]);
    for (let x = 2; x < 32; x++) if (x % 5 === 0) p.rect(x, 14, 1, 25, WALN[2]);
    for (let k = 0; k < 5; k++) p.rect(8 + k * 4, 5 + Math.abs(k - 2) * 2, 2, 14 - Math.abs(k - 2) * 2, k & 1 ? GOLD[2] : GOLD[3]);
    p.rect(6, 22, 22, 7, OPAL[2]);
    p.rect(7, 24, 20, 1, WALN[1]);
    p.rect(18, 22, 1, 7, CORAL[2]);
    for (const x of [9, 17, 25]) p.disc(x, 33.5, 2.4, 2.4, IVORY[3]);
    frame(p, 2, 14, 30, 25, WALN[5], WALN[0]);
  });
const fire = (k: number): Pix =>
  draw(32, 24, (p) => {
    const rng = mulberry32(7301 + k * 13);
    for (let x = 2; x < 30; x++) {
      const e = 1 - Math.abs(x - 15.5) / 15;
      const h = 5 + e * 11 * (0.6 + rng() * 0.6) + Math.sin(x * 0.9 + k * 1.9) * 2.6;
      for (let y = 0; y < h; y++) p.set(x, 21 - y, pick(FIRE, 4 - (y / h) * 4.2 + (rng() < 0.2 ? -1 : 0)));
    }
    p.capsule(5, 21, 27, 22, 1.8, 1.8, WALN);
    p.capsule(8, 22, 24, 19.5, 1.6, 1.6, WALN);
    for (let i = 0; i < 4; i++) p.set(4 + rng() * 24, rng() * 9, FIRE[3]);
  }, false);
/** Adler auf einer Kugel, die Schwingen erhoben */
const eagle = (): Pix =>
  draw(48, 48, (p) => {
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) {
      const x = 24 + s * (5 + k * 2.2);
      p.capsule(x, 27 - k * 0.6, x + s * 2.4, 6 + k * 1.1, 1.5, 0.9, GOLD);
    }
    p.capsule(24, 16, 24, 30, 5, 6, GOLD);
    p.disc(24, 12, 4, 4.4, GOLD[4]);
    p.tri(26, 11, 32, 13, 26, 15, GOLD[2]);
    p.set(25, 11, OUT);
    p.disc(24, 38, 8, 7, SEA[1]);
    p.disc(22, 36, 5, 4, SEA[3]);
    p.rect(17, 33, 14, 1, GOLD[4]);
    p.rect(12, 44, 24, 3, NERO[2]);
    p.rect(12, 44, 24, 1, GOLD[4]);
  });
/** Tänzerin aus Bronze und Elfenbein, wie sie auf jedem Kamin stand */
const dancer = (): Pix =>
  draw(28, 44, (p) => {
    p.rect(6, 38, 16, 5, NERO[2]);
    p.rect(8, 36, 12, 2, NERO[3]);
    p.capsule(13, 36, 15, 24, 1.4, 2, IVORY);
    p.capsule(15, 25, 22, 32, 1.8, 1, IVORY);
    p.tri(14, 17, 8, 29, 21, 27, GOLD[3]);
    p.tri(14, 17, 10, 28, 15, 27, GOLD[4]);
    p.capsule(14, 13, 14, 19, 2.4, 2.4, GOLD);
    p.disc(14, 8, 2.6, 3, IVORY[3]);
    p.disc(14, 6, 3, 2, GOLD[1]);
    p.capsule(12, 13, 3, 5, 1.1, 0.8, IVORY);
    p.capsule(16, 13, 25, 7, 1.1, 0.8, IVORY);
    p.disc(3, 4, 2, 2, GOLD[5]);
  });
const bust = (): Pix =>
  draw(26, 36, (p) => {
    p.capsule(13, 26, 13, 30, 9, 8, IVORY);
    p.rect(10, 17, 6, 6, IVORY[1]);
    p.ball(13, 11, 6, 8, IVORY);
    p.disc(13, 5, 6, 3, IVORY[1]);
    p.set(11, 11, IVORY[0]);
    p.set(16, 11, IVORY[0]);
    p.rect(11, 15, 5, 1, IVORY[0]);
    p.rect(4, 32, 18, 3, GOLD[2]);
    p.rect(4, 32, 18, 1, GOLD[4]);
  });
const goldStack = (): Pix =>
  draw(36, 22, (p) => {
    const bar = (x: number, y: number): void => {
      p.rect(x, y, 11, 5, GOLD[3]);
      p.rect(x + 1, y, 9, 1, GOLD[5]);
      p.rect(x, y + 4, 11, 1, GOLD[1]);
      p.rect(x + 4, y + 2, 3, 1, GOLD[1]);
    };
    for (const x of [1, 12, 23]) bar(x, 16);
    for (const x of [7, 18]) bar(x, 11);
    bar(12, 6);
  });
/** Gitter am Kassenschalter: Messing, ein Schild, unten die Durchreiche */
const grille = (k: number): Pix =>
  draw(32, 30, (p) => {
    for (let x = 0; x < 32; x += 4) p.rect(x, 5, 1, 17, GOLD[3]);
    arc(p, 16, 22, 11, GOLD[4]);
    arc(p, 16, 22, 6, GOLD[4]);
    p.rect(0, 4, 32, 2, GOLD[4]);
    p.rect(0, 21, 32, 2, GOLD[4]);
    p.rect(0, 0, 2, 30, GOLD[5]);
    p.rect(30, 0, 2, 30, GOLD[2]);
    p.rect(5, 0, 22, 9, NERO[1]);
    frame(p, 5, 0, 22, 9, GOLD[4], GOLD[1]);
    write(p, String(k + 1), 13, 1, WARM[2]);
  }, false);
const pneu = (): Pix =>
  draw(20, 40, (p) => {
    // Endstück eines Rohrs: ein Trichter, daneben die Glocke
    for (let i = 0; i < 6; i++) p.rect(7 + i, 0, 1, 26, pick(GOLD, [1, 3, 5, 4, 2, 1][i]));
    p.rect(5, 8, 10, 2, GOLD[4]);
    for (let y = 0; y < 8; y++) p.rect(7 - y * 0.6, 26 + y, 6 + y * 1.2, 1, pick(GOLD, 4 - y * 0.3));
    p.disc(10, 35, 4, 2.4, OUT);
    p.disc(16, 18, 2.6, 2.6, GOLD[5]);
  });
const basket = (): Pix =>
  draw(18, 18, (p) => {
    for (let y = 6; y < 17; y++) for (let x = 3 + (y > 12 ? 1 : 0); x < 15 - (y > 12 ? 1 : 0); x++) p.set(x, y, (x + y) % 3 === 0 ? CHROME[4] : NERO[1]);
    p.rect(2, 5, 14, 1, CHROME[5]);
    p.disc(7, 4, 2.6, 2.4, PAPER[4]);
    p.disc(12, 3.6, 2.4, 2, PAPER[2]);
  });
const stack = (seed: number): Pix =>
  draw(20, 18, (p) => {
    const rng = mulberry32(seed);
    for (let y = 15; y > 2; y -= 2) {
      const x = 2 + Math.floor(rng() * 3);
      const R = [PAPER, PAPER, SEA, CORAL, WALN][Math.floor(rng() * 5)];
      p.rect(x, y, 14, 2, pick(R, 3));
      p.rect(x, y + 1, 14, 1, pick(R, 1));
    }
  });
const coatRack = (): Pix =>
  draw(26, 58, (p) => {
    p.rect(12, 4, 2, 50, GOLD[3]);
    p.disc(13, 54, 8, 3, GOLD[2]);
    p.disc(13, 3, 2.6, 2.6, GOLD[5]);
    for (const s of [-1, 1]) p.line(13, 8, 13 + s * 7, 5, GOLD[4]);
    p.capsule(7, 13, 6, 34, 4, 4.6, STONE);
    p.capsule(19, 13, 20, 30, 3.4, 4, OX);
    p.rect(15, 2, 10, 2, WALN[1]);
    p.rect(17, -1, 6, 3, WALN[2]);
  });
/** Sockel mit Wasserspender aus Glas */
const water = (): Pix =>
  draw(20, 44, (p) => {
    p.disc(10, 9, 7, 8, emi('#5fb8c4'));
    p.disc(9, 7, 4, 5, emi('#a8e6e8'));
    p.rect(5, 15, 10, 3, CHROME[4]);
    p.rect(3, 18, 14, 25, IVORY[3]);
    p.rect(3, 18, 3, 25, IVORY[4]);
    p.rect(14, 18, 3, 25, IVORY[1]);
    p.rect(8, 22, 4, 2, CHROME[5]);
    p.rect(3, 40, 14, 3, GOLD[2]);
  });
const mirror = (): Pix =>
  draw(40, 32, (p) => {
    p.disc(20, 16, 18, 15, GOLD[4]);
    p.disc(20, 16, 16.6, 13.6, SILVER[1]);
    for (let k = 0; k < 20; k++) {
      p.set(10 + k, 25 - k * 0.8, SILVER[4]);
      p.set(13 + k, 26 - k * 0.8, SILVER[3]);
      p.set(14 + k, 26 - k * 0.8, SILVER[3]);
    }
  });
/** Fernschreiber: Papier quillt heraus */
const ticker = (): Pix =>
  draw(26, 28, (p) => {
    p.disc(13, 8, 8, 7.6, emi('#3c5a58'));
    p.disc(11, 6, 4, 4, emi('#7fb0a8'));
    p.disc(13, 9, 4, 4, GOLD[4]);
    p.rect(5, 15, 16, 5, GOLD[3]);
    p.rect(3, 20, 20, 4, WALN[2]);
    for (let k = 0; k < 9; k++) p.rect(17 + Math.sin(k * 1.4) * 3, 18 + k, 4, 1, PAPER[k & 1 ? 3 : 4]);
  });
const telescope = (): Pix =>
  draw(36, 46, (p) => {
    p.line(18, 22, 8, 44, GOLD[2]);
    p.line(18, 22, 28, 44, GOLD[2]);
    p.line(18, 22, 18, 45, GOLD[3]);
    p.capsule(6, 25, 26, 10, 3, 4, GOLD);
    p.capsule(24, 11, 31, 6, 4.4, 5, NERO);
    p.disc(18, 21, 2.4, 2.4, GOLD[5]);
  });

export function kontorSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {
    e1tuer: walnutDoor(),
    e1portal: portal(),
    e1tresor: vault(),
    e1glas: glass(),
    e1pendel: pendant(),
    e1krone: crown(),
    e1steh: uplight(),
    e1gelenk: jointed(),
    e1relief: relief(),
    e1karte: worldMap(),
    e1uhr0: cityClock('BERLIN', 1, 12),
    e1uhr1: cityClock('PARIS', 0, 12),
    e1uhr2: cityClock('LONDON', 12, 12),
    e1uhr3: cityClock('TOKIO', 9, 12),
    e1wanduhr: wallClock(),
    e1fahne: banner(),
    e1teppich: rug(),
    e1kapsel: capsule(),
    e1fluegel: blades(),
    e1achse: fanRod(),
    e1schiff: airship(),
    e1stadt: skyline(),
    e1stuhl0: chair(CORAL.slice(0, 5)),
    e1stuhl1: chair(SEA.slice(0, 5)),
    e1lehne: highChair(),
    e1leiter: ladder(),
    e1rollen: rolls(),
    e1sack: sack(),
    e1karren: mailCart(),
    e1barwagen: barCart(),
    e1radio: radio(),
    e1adler: eagle(),
    e1taenzerin: dancer(),
    e1bueste: bust(),
    e1gold: goldStack(),
    e1trichter: pneu(),
    e1korb: basket(),
    e1akten0: stack(7401),
    e1akten1: stack(7402),
    e1mantel: coatRack(),
    e1wasser: water(),
    e1spiegel: mirror(),
    e1ticker: ticker(),
    e1fernrohr: telescope(),
    e1nstil: neon('RUHE!', TEALG, 2),
    e1nbelicht: neon('BELICHTUNG', ['#7a100c', '#ff3a28', '#ffc0a8'].map((c) => emi(c)), 1),
  };
  for (let k = 0; k < 3; k++) {
    s['e1kabine' + k] = cabin(k);
    s['e1bild' + k] = portrait(k);
    s['e1plan' + k] = blueprint(k);
    s['e1modell' + k] = plasterTower(k);
  }
  for (let k = 0; k < 4; k++) {
    s['e1feuer' + k] = fire(k);
    s['e1gitter' + k] = grille(k);
  }
  for (const [id, text, arrow] of [
    ['saal', 'SCHREIBSAAL', ''],
    ['aufzug', 'ZUM AUFZUG', ''],
    ['registratur', 'REGISTRATUR', ''],
    ['raucher', 'RAUCHERZIMMER', ''],
    ['wasch', 'WASCHRAUM', ''],
    ['post', 'ROHRPOST', ''],
    ['boten', 'BOTENZIMMER', ''],
    ['buch', 'BUCHHALTUNG', ''],
    ['zeichen', 'ZEICHENSAAL', ''],
    ['pausen', 'LICHTPAUSEN', ''],
    ['dunkel', 'DUNKELKAMMER', ''],
    ['fern', 'FERNAMT', ''],
    ['kasse', 'KASSE', ''],
    ['tresor', 'TRESOR', ''],
    ['direktion', 'DIREKTION', ''],
    ['sitzung', 'SITZUNGSSAAL', ''],
    ['bibliothek', 'BIBLIOTHEK', ''],
    ['terrasse', 'TERRASSE', ''],
    ['kasseost', 'KASSE', '>'],
  ]) s['e1s' + id] = sign(text, arrow);
  return s;
}
