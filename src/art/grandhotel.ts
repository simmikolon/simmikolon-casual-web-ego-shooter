// Turmsturm, Etage 2: die Kulisse des Grandhotels „Zenit“ – Türen vom Zimmer bis zum runden Schott, Kristall und Laternen, der
// Brunnen mit der Nixe, was in Zimmern, Küche und Keller herumsteht, das Badehaus mit seinem Sprungturm und den Mosaiken und
// alles, was auf der Bühne und an den Tischen des Casinos glänzt.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { BURL, CHROME, GOLD, IVORY, LEAF, NAVY, NERO, OUT, OX, REDN, TEALN, WARM, draw, fan, frame, neon, pick, sign } from './erdgeschoss';

const ROSE = ramp('#5a3836', '#875a55', '#b3807a', '#d6a69d', '#ecc9bf', '#f9e6de');
const AQUA = ramp('#0c3b41', '#165c64', '#29868c', '#54b0b0', '#92d3cd', '#cdeee8');
const PORC = ramp('#6f8588', '#97abad', '#b9cacb', '#d5e0df', '#e8f0ee', '#f8fcfa');
const WALN = ramp('#1e110a', '#351f13', '#4f311d', '#6b4529', '#885c38', '#a87a4e');
const PETROL = ramp('#08262b', '#0d383f', '#134c54', '#1b636c', '#2a7f88', '#4aa0a6');
const LAPIS = ramp('#0a1138', '#121d58', '#1c2f7c', '#2b48a4', '#4a6cc6', '#86a4e4');
const IRON = ramp('#151a1c', '#232b2e', '#354043', '#4b585b', '#667578', '#8b999b');
const SKIN = ramp('#5e3424', '#94583c', '#c98a62', '#e8b48c', '#f8d6b4');
const FELT = ramp('#0b2c1e', '#0f4029', '#145636', '#1d6e47', '#2f8a5c');
const COPPER = ramp('#4a1c12', '#74301f', '#9a4730', '#bb6446', '#e09a74');
const PEARL = ['#a98a5e', '#dcc08e', '#f3e2bc', '#fdf8e8'].map((c) => emi(c));
const LAGOON = ['#0e5a66', '#22a8ae', '#7ae0dc', '#e4fffb'].map((c) => emi(c));
const BULB = ['#8a5210', '#ffb43c', '#ffe9a8'].map((c) => emi(c));

const arc = (p: Pix, cx: number, cy: number, r: number, c: Col, from = 0, to = Math.PI, ky = 1): void => {
  const n = Math.ceil(r * Math.abs(to - from) * 1.6) + 2;
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    p.set(cx + Math.cos(a) * r, cy - Math.sin(a) * r * ky, c);
  }
};
/** Fläche mit zwei Tönen und feinem Schimmer */
const lacquer = (p: Pix, R: Col[], base: number, x0: number, y0: number, w: number, h: number): void => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, pick(R, base + ((x + y) % 26 < 3 ? 1 : 0)));
};
const folds = (p: Pix, R: Col[], base: number, w: number, x0: number, y0: number, W: number, H: number): void => {
  for (let x = 0; x < W; x++) p.rect(x0 + x, y0, 1, H, pick(R, base + Math.sin((((x % w) + 0.5) / w) * Math.PI) * 2.4 - 1));
};
/** Trittblech aus Messing */
const kick = (p: Pix, h = 5): void => {
  p.rect(0, p.h - h, p.w, h - 1, GOLD[2]);
  p.rect(0, p.h - h, p.w, 1, GOLD[4]);
  p.rect(0, p.h - 1, p.w, 1, OUT);
};

// ---------------------------------------------------------------- Türen (Band links), Fenster, Handrad

/** Zimmertür: Elfenbein, darin ein goldener Fächer über einem türkisen Feld */
const roomDoor = (): Pix =>
  draw(32, 48, (p) => {
    lacquer(p, IVORY, 3, 0, 0, 32, 48);
    frame(p, 0, 0, 32, 48, IVORY[4], IVORY[1]);
    frame(p, 3, 3, 26, 38, GOLD[4], GOLD[2]);
    p.rect(5, 23, 22, 16, AQUA[2]);
    lacquer(p, AQUA, 2, 5, 23, 22, 16);
    frame(p, 5, 23, 22, 16, AQUA[0], AQUA[4]);
    fan(p, 16, 21, 11, 9, GOLD[4], ROSE[3], GOLD[5]);
    for (const x of [10, 16, 22]) p.rect(x - 1, 26, 1, 10, GOLD[4]);
    p.disc(26.5, 25, 1.8, 1.8, GOLD[5]);
    p.disc(26.5, 25.6, 1, 1, GOLD[2]);
    kick(p);
  }, false);
/** Suite: Lack in Nachtblau, ein goldener Kranich im Flug */
const suiteDoor = (): Pix =>
  draw(32, 56, (p) => {
    lacquer(p, NAVY, 1, 0, 0, 32, 56);
    for (let k = 0; k < 7; k++) arc(p, 32, 50, 8 + k * 5, k & 1 ? GOLD[2] : NAVY[3], Math.PI / 2, Math.PI);
    for (let k = 0; k < 8; k++) {
      p.line(21, 22, 6 + k * 1.2, 6 + k * 2.4, GOLD[k & 1 ? 3 : 4]);
      p.line(21, 24, 27 + (k >> 2), 6 + k * 1.6, GOLD[k & 1 ? 4 : 3]);
    }
    p.capsule(17, 27, 25, 21, 2.4, 2, IVORY);
    p.line(25, 21, 30, 15, IVORY[4]);
    p.line(26, 21, 31, 15, IVORY[3]);
    p.set(31, 14, OX[4]);
    p.line(16, 28, 8, 34, IVORY[3]);
    p.rect(28, 24, 2, 12, GOLD[5]);
    p.rect(30, 24, 1, 12, GOLD[1]);
    frame(p, 0, 0, 32, 56, GOLD[4], GOLD[1]);
    frame(p, 2, 2, 28, 52, GOLD[1], GOLD[3]);
    kick(p, 4);
  }, false);
/** Gitter des Juweliers: vergoldete Bögen, man sieht hindurch */
const grate = (): Pix =>
  draw(32, 48, (p) => {
    for (let x = 1; x < 32; x += 5) {
      p.rect(x, 0, 2, 48, GOLD[3]);
      p.rect(x, 0, 1, 48, GOLD[5]);
    }
    for (const y of [10, 26, 42]) for (const x of [8, 24]) for (const r of [7, 4.6]) arc(p, x, y, r, GOLD[4], 0, 6.3);
    for (const y of [0, 17, 33, 45]) {
      p.rect(0, y, 32, 3, GOLD[3]);
      p.rect(0, y, 32, 1, GOLD[5]);
      p.rect(0, y + 2, 32, 1, GOLD[1]);
    }
    p.rect(26, 18, 6, 14, GOLD[2]);
    frame(p, 26, 18, 6, 14, GOLD[5], GOLD[0]);
    p.rect(28, 23, 2, 4, OUT);
  }, false);
/** Das Tor zum Badehaus (zwei Zellen breit und hoch): eine Sonne aus Glas geht über Wellen auf */
const bathGate = (): Pix =>
  draw(64, 64, (p) => {
    lacquer(p, AQUA, 1, 0, 0, 64, 64);
    for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) {
      const dx = x - 31.5,
        dy = 39 - y;
      const d = Math.hypot(dx, dy);
      if (d < 13) p.set(x, y, pick(PEARL, 3.4 - d / 7));
      else if (Math.floor((Math.atan2(dy, dx) / Math.PI) * 18) & 1) p.set(x, y, d < 42 ? pick(GOLD, 4.4 - d / 18) : AQUA[2]);
    }
    for (const r of [13, 27, 41]) arc(p, 31.5, 39, r, GOLD[5]);
    for (let k = 0; k < 4; k++) for (let x = 0; x < 64; x++) {
      const y = 41 + k * 5 + Math.sin((x / 16) * 6.283 + k * 1.6) * 1.8;
      p.rect(x, y, 1, 6, [LAGOON[2], AQUA[3], AQUA[2], LAPIS[2]][k]);
      p.set(x, y, k === 0 ? LAGOON[3] : GOLD[4]);
    }
    p.rect(31, 0, 2, 64, GOLD[1]);
    p.rect(30, 0, 1, 64, GOLD[5]);
    p.rect(33, 0, 1, 64, GOLD[5]);
    for (const x of [26, 36]) {
      p.rect(x, 27, 2, 20, GOLD[5]);
      p.rect(x + 1, 27, 1, 20, GOLD[2]);
    }
    p.rect(0, 58, 64, 6, GOLD[2]);
    p.rect(0, 58, 64, 1, GOLD[5]);
    frame(p, 0, 0, 64, 64, GOLD[5], GOLD[1]);
  }, false);
/** Milchglas mit Wellen in Messing */
const milkDoor = (): Pix =>
  draw(32, 48, (p) => {
    lacquer(p, PORC, 3, 0, 0, 32, 48);
    p.rect(4, 4, 24, 28, LAGOON[2]);
    for (let y = 4; y < 32; y++) for (let x = 4; x < 28; x++) if ((x * 3 + y * 5) % 11 < 4) p.set(x, y, LAGOON[3]);
    for (let k = 0; k < 3; k++) for (let x = 4; x < 28; x++) p.rect(x, 19 + k * 4 + Math.sin(x * 0.52 + k) * 1.4, 1, 1, GOLD[3]);
    p.disc(16, 12, 4, 4, GOLD[3]);
    p.disc(16, 12, 3, 3, PEARL[3]);
    frame(p, 3, 3, 26, 30, GOLD[4], GOLD[1]);
    p.rect(26, 34, 3, 3, GOLD[5]);
    p.rect(3, 35, 22, 1, AQUA[2]);
    p.rect(3, 38, 26, 1, AQUA[2]);
    frame(p, 0, 0, 32, 48, PORC[5], PORC[1]);
    kick(p);
  }, false);
const steelDoor = (): Pix =>
  draw(32, 48, (p) => {
    lacquer(p, IRON, 2, 0, 0, 32, 48);
    frame(p, 0, 0, 32, 48, IRON[5], IRON[0]);
    frame(p, 4, 4, 24, 40, IRON[0], IRON[4]);
    for (let y = 2; y < 48; y += 6) for (const x of [2, 29]) p.set(x, y, IRON[5]);
    p.disc(16, 14, 6, 6, GOLD[2]);
    p.disc(16, 14, 5, 5, LAGOON[1]);
    p.disc(15, 13, 2.4, 2.4, LAGOON[3]);
    for (let k = 0; k < 24; k++) p.set(5 + k, 28 + (k % 4), (k >> 1) & 1 ? GOLD[4] : OUT);
    for (let y = 26; y < 31; y++) for (let x = 5; x < 27; x++) p.set(x, y, (x + y) % 8 < 4 ? GOLD[4] : NERO[0]);
    p.rect(24, 34, 4, 7, GOLD[4]);
  }, false);
/** Das Schott am Grund des Beckens (zwei Zellen breit und hoch): Bronze, ein Kranz aus Riegeln, in der Mitte ein Stern */
const hatch = (): Pix =>
  draw(64, 64, (p) => {
    p.rect(0, 0, 64, 64, IRON[1]);
    for (let y = 0; y < 64; y += 2) for (let x = (y >> 1) & 1; x < 64; x += 5) p.set(x, y, IRON[2]);
    frame(p, 0, 0, 64, 64, IRON[4], IRON[0]);
    p.disc(32, 32, 31, 31, GOLD[0]);
    p.disc(32, 32, 30, 30, GOLD[4]);
    p.disc(32.6, 32.6, 28.4, 28.4, GOLD[2]);
    for (let k = 0; k < 16; k++) p.disc(32 + Math.cos(k * 0.3927) * 27, 32 + Math.sin(k * 0.3927) * 27, 1.7, 1.7, GOLD[5]);
    p.disc(32, 32, 24, 24, PETROL[0]);
    p.disc(32, 32, 23, 23, PETROL[2]);
    for (let y = 8; y < 56; y++) for (let x = 8; x < 56; x++) {
      const dx = x - 31.5,
        dy = y - 31.5;
      const d = Math.hypot(dx, dy),
        a = Math.atan2(dy, dx);
      const s = 22 * (0.45 + 0.55 * Math.pow(Math.abs(Math.cos(a * 4)), 3));
      if (d < s) p.set(x, y, Math.sin(a * 8) > 0 ? pick(GOLD, 4.4 - d / 16) : pick(GOLD, 3 - d / 16));
    }
    p.disc(32, 32, 9, 9, GOLD[0]);
    p.disc(32, 32, 8, 8, GOLD[3]);
    for (let k = 0; k < 4; k++) p.capsule(32, 32, 32 + Math.cos(k * 1.571 + 0.78) * 12, 32 + Math.sin(k * 1.571 + 0.78) * 12, 1.8, 1.6, GOLD);
    p.disc(32, 32, 3, 3, OX[3]);
  }, false);
const curtain = (): Pix =>
  draw(32, 48, (p) => {
    folds(p, OX, 2, 8, 0, 0, 32, 48);
    p.rect(0, 0, 32, 3, GOLD[3]);
    p.rect(0, 0, 32, 1, GOLD[5]);
    p.rect(0, 41, 32, 2, GOLD[4]);
    for (let x = 0; x < 32; x += 2) p.rect(x, 43, 1, 5, GOLD[x % 4 ? 3 : 4]);
  }, false);
/** Scheibe zum Becken: Bronze mit Nieten */
const window = (): Pix =>
  draw(32, 40, (p) => {
    frame(p, 0, 0, 32, 40, GOLD[2], GOLD[0]);
    frame(p, 1, 1, 30, 38, GOLD[1], GOLD[2]);
    for (const [x, y] of [
      [3, 3],
      [28, 3],
      [3, 36],
      [28, 36],
    ]) p.disc(x, y, 1.2, 1.2, GOLD[3]);
    const G = hex('#bfeee8');
    for (let k = 0; k < 10; k++) if (k % 3 !== 2) p.set(6 + k, 18 - k, G);
  }, false);
/** Handrad mit fünf Speichen; k sind die Rasten zwischen zweien */
const wheel = (k: number): Pix =>
  draw(48, 48, (p) => {
    p.disc(24, 24, 22, 22, OX[1]);
    p.disc(24, 24, 21, 21, OX[4]);
    p.disc(24.4, 24.4, 19.6, 19.6, OX[2]);
    p.disc(24, 24, 17, 17, OX[0]);
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (Math.hypot(x - 23.5, y - 23.5) < 16.2) p.erase(x, y);
    for (let i = 0; i < 5; i++) {
      const a = ((i + k / 4) / 5) * 6.2832 - 1.57;
      p.capsule(24, 24, 24 + Math.cos(a) * 18, 24 + Math.sin(a) * 18, 2, 2.4, OX);
    }
    p.disc(24, 24, 6, 6, GOLD[1]);
    p.disc(24, 24, 5, 5, GOLD[4]);
    p.disc(24, 24, 2, 2, NERO[0]);
  });

// ---------------------------------------------------------------- Leuchten

/** Kronleuchter: Ringe aus Kristall, nach unten enger, daran Tropfen */
const crystal = (): Pix =>
  draw(80, 72, (p) => {
    p.rect(39, 0, 2, 12, GOLD[3]);
    for (const [y, w, n] of [
      [12, 32, 5],
      [22, 74, 12],
      [38, 52, 8],
      [52, 28, 5],
    ]) {
      p.rect(40 - w / 2, y, w, 3, GOLD[3]);
      p.rect(40 - w / 2, y, w, 1, GOLD[5]);
      for (let x = 0; x < w; x += 3) {
        const e = 1 - Math.abs(x - w / 2) / (w / 2);
        const l = n + e * 5 + (x % 6 ? 2 : 0);
        for (let j = 0; j < l; j++) p.rect(40 - w / 2 + x, y + 3 + j, 2, 1, pick(PEARL, 1 + e * 1.6 + (j % 3 === 0 ? 1 : 0)));
      }
    }
    p.disc(40, 66, 4, 4, PEARL[3]);
    for (const x of [6, 22, 40, 58, 74]) p.disc(x, 21, 2, 2, PEARL[3]);
  });
/** Palmwedel aus Messing als Stehleuchte */
const palmLamp = (): Pix =>
  draw(30, 60, (p) => {
    for (let y = 16; y < 55; y++) p.rect(14, y, 3, 1, GOLD[y % 4 === 0 ? 1 : 3]);
    p.rect(14, 16, 1, 39, GOLD[5]);
    p.disc(15.5, 56, 8, 3, GOLD[2]);
    p.disc(15.5, 55, 7, 2, GOLD[4]);
    for (let k = 0; k < 7; k++) {
      const a = Math.PI * (0.02 + k * 0.16);
      for (let i = 0; i < 14; i++) p.rect(15 + Math.cos(a) * i, 15 - Math.sin(a) * i * 0.9 + (i * i) / 34, 2, 1, i > 11 ? PEARL[3] : GOLD[k & 1 ? 3 : 4]);
    }
    p.disc(15.5, 13, 4, 4, PEARL[3]);
    p.disc(15.5, 13, 5, 2, PEARL[2]);
  });
const bedLamp = (): Pix =>
  draw(20, 24, (p) => {
    p.rect(9, 11, 2, 9, GOLD[4]);
    p.disc(10, 21, 5, 2, GOLD[3]);
    for (let y = 0; y < 10; y++) p.rect(10 - 4 - y * 0.5, 1 + y, 8 + y, 1, y < 2 ? PEARL[3] : y < 7 ? PEARL[2] : PEARL[1]);
    p.rect(1, 10, 18, 1, ROSE[3]);
  });
/** Ampel im Hammam: durchbrochenes Messing, dahinter farbiges Glas */
const mosque = (k: number): Pix =>
  draw(24, 44, (p) => {
    p.rect(11, 0, 2, 14, GOLD[2]);
    const L = [LAGOON, BULB, ['#7a2048', '#ff5a90', '#ffc8dc'].map((c) => emi(c))][k];
    for (let y = 0; y < 22; y++) {
      const r = 2 + Math.sin(Math.pow(y / 21, 0.8) * Math.PI) * 8.6;
      for (let x = -r; x <= r; x++) p.set(12 + x, 13 + y, (Math.floor(x + 40) % 4 === 0) !== (y % 4 === 0) ? GOLD[4] : pick(L, 2.4 - Math.abs(x) / 6));
    }
    p.rect(7, 13, 10, 2, GOLD[5]);
    p.rect(9, 35, 6, 2, GOLD[4]);
    p.rect(11, 37, 2, 5, GOLD[3]);
  });
/** Schirm aus grünem Email über dem Spieltisch */
const billiard = (): Pix =>
  draw(52, 26, (p) => {
    p.rect(12, 0, 1, 9, GOLD[3]);
    p.rect(39, 0, 1, 9, GOLD[3]);
    for (let y = 0; y < 10; y++) p.rect(10 - y, 8 + y, 32 + y * 2, 1, FELT[y < 2 ? 4 : 3]);
    p.rect(1, 18, 50, 2, GOLD[4]);
    p.rect(4, 20, 44, 3, PEARL[3]);
  });
const cageLamp = (): Pix =>
  draw(20, 26, (p) => {
    p.rect(9, 0, 2, 7, IRON[4]);
    p.rect(4, 6, 12, 4, GOLD[3]);
    p.disc(10, 16, 6.4, 7.6, PEARL[2]);
    p.disc(10, 16, 4, 5.4, PEARL[3]);
    for (const x of [4, 9, 15]) p.rect(x, 9, 1, 14, IRON[2]);
    p.rect(3, 15, 14, 1, IRON[2]);
  });
const candelabra = (): Pix =>
  draw(22, 30, (p) => {
    p.rect(10, 10, 2, 16, PORC[4]);
    p.disc(11, 27, 6, 2, PORC[3]);
    arc(p, 11, 12, 8, PORC[4], Math.PI, Math.PI * 2);
    for (const [x, y] of [
      [3, 6],
      [11, 3],
      [19, 6],
    ]) {
      p.rect(x - 1, y + 1, 2, 6, IVORY[4]);
      p.rect(x - 1, y - 2, 2, 3, BULB[1]);
      p.set(x, y - 2, BULB[2]);
    }
  });

// ---------------------------------------------------------------- Palmenhof, Halle

/** Brunnenfigur: eine Nixe hält eine Muschel über den Kopf, zu ihren Füßen Fische */
const mermaid = (): Pix =>
  draw(56, 80, (p) => {
    // Muschel
    fan(p, 28, 15, 15, 9, PEARL[2], PEARL[3], GOLD[5]);
    p.rect(12, 15, 33, 2, GOLD[4]);
    // Arme, Leib
    p.capsule(20, 16, 24, 30, 1.8, 2.2, GOLD);
    p.capsule(37, 16, 33, 30, 1.8, 2.2, GOLD);
    p.disc(28.5, 24, 4.4, 5, GOLD[4]);
    p.disc(27.4, 23, 3, 4, GOLD[5]);
    for (let k = 0; k < 14; k++) p.rect(32 + Math.sin(k * 0.5) * 1.6, 21 + k, 3, 1, GOLD[k & 1 ? 1 : 2]);
    p.capsule(28.5, 32, 28.5, 42, 5, 4, GOLD);
    // Schwanz: ein S mit Schuppen
    for (let k = 0; k < 30; k++) {
      const t = k / 29;
      const x = 28 + Math.sin(t * 4.2) * 10 * t,
        w = 7 - t * 4.4;
      p.disc(x, 44 + k * 0.86, w, 2, AQUA[2]);
      for (let i = -w; i < w; i += 3) p.set(x + i + (k & 1 ? 1 : 0), 44 + k * 0.86, k % 3 ? AQUA[4] : GOLD[4]);
    }
    p.tri(18, 70, 10, 78, 24, 77, AQUA[3]);
    p.tri(18, 70, 30, 79, 20, 78, AQUA[2]);
    // Sockel
    p.rect(12, 74, 32, 6, ROSE[3]);
    p.rect(12, 74, 32, 1, GOLD[5]);
    for (const [x, s] of [
      [6, 1],
      [49, -1],
    ]) {
      p.capsule(x, 74, x + s * 5, 66, 2.6, 1.4, GOLD);
      p.tri(x - s, 76, x - s * 5, 72, x - s * 4, 79, GOLD[3]);
      p.set(x + s * 4, 67, OUT);
    }
  });
/** Offener Flügeldeckel mit Notenpult; steht auf dem Korpus */
const pianoLid = (): Pix =>
  draw(64, 44, (p) => {
    for (let y = 0; y < 30; y++) {
      const l = 8 + y * 0.5 + (y < 12 ? (12 - y) * 1.1 : 0);
      p.rect(l, y, 58 - l, 1, NERO[(y + 60) % 30 < 2 ? 4 : 1]);
    }
    for (let k = 0; k < 26; k++) p.set(16 + k, 28 - k, NERO[4]);
    p.rect(10, 29, 50, 2, GOLD[3]);
    p.line(50, 30, 44, 42, GOLD[4]);
    p.rect(4, 36, 56, 7, NERO[1]);
    p.rect(4, 36, 56, 1, NERO[4]);
    for (let x = 8; x < 56; x += 2) p.rect(x, 39, 1, 3, IVORY[4]);
    p.rect(22, 30, 18, 7, IVORY[4]);
    for (const y of [32, 34]) p.rect(24, y, 14, 1, NERO[2]);
  });
const tubChair = (R: Col[]): Pix =>
  draw(30, 32, (p) => {
    p.disc(15, 13, 13.4, 12, R[1]);
    p.disc(15, 12.4, 12.4, 11, R[3]);
    for (let k = -5; k <= 5; k++) p.line(15, 20, 15 + Math.sin(k * 0.28) * 13, 12 - Math.cos(k * 0.28) * 11, R[2]);
    p.disc(15, 20, 10, 5, R[4]);
    p.disc(15, 21, 9, 4, R[3]);
    p.rect(4, 24, 22, 2, GOLD[4]);
    for (const x of [6, 22]) p.rect(x, 26, 2, 5, GOLD[2]);
  });
const stool = (): Pix =>
  draw(18, 32, (p) => {
    p.disc(9, 4, 8, 3.4, OX[4]);
    p.disc(9, 5.6, 8, 3, OX[2]);
    p.rect(1, 6, 16, 1, GOLD[4]);
    p.rect(8, 8, 3, 19, CHROME[4]);
    p.rect(8, 8, 1, 19, CHROME[5]);
    p.disc(9, 20, 5, 1.4, CHROME[3]);
    p.disc(9, 29, 7, 2, CHROME[2]);
    p.disc(9, 28, 6, 1.4, CHROME[4]);
  });
/** Gepäckwagen: ein Käfig aus Messing, Koffer, ein Mantel */
const trolley = (): Pix =>
  draw(52, 64, (p) => {
    for (const x of [4, 46]) {
      p.rect(x, 14, 2, 42, GOLD[3]);
      p.rect(x, 14, 1, 42, GOLD[5]);
    }
    arc(p, 26, 14, 21, GOLD[4], 0, Math.PI, 0.6);
    arc(p, 26, 15, 21, GOLD[2], 0, Math.PI, 0.6);
    p.disc(26, 2, 2, 2, GOLD[5]);
    folds(p, NAVY, 2, 4, 8, 13, 13, 20);
    for (const [x, y, w, h, R] of [
      [8, 44, 34, 11, WALN],
      [13, 34, 28, 10, OX],
      [27, 24, 15, 10, AQUA],
    ] as [number, number, number, number, Col[]][]) {
      p.rect(x, y, w, h, R[2]);
      frame(p, x, y, w, h, R[4], R[0]);
      for (const o of [5, w - 7]) p.rect(x + o, y, 2, h, GOLD[3]);
      p.rect(x + w / 2 - 3, y - 1, 6, 1, GOLD[4]);
    }
    p.rect(2, 55, 48, 4, OX[3]);
    p.rect(2, 55, 48, 1, GOLD[5]);
    for (const x of [8, 43]) {
      p.disc(x, 61, 2.6, 2.6, NERO[1]);
      p.disc(x, 61, 1, 1, GOLD[4]);
    }
  });
/** Zimmerservice: weiß gedeckt, eine silberne Haube, Sekt */
const service = (): Pix =>
  draw(40, 44, (p) => {
    folds(p, IVORY, 3, 5, 3, 18, 34, 18);
    p.rect(2, 16, 36, 3, IVORY[4]);
    for (const x of [6, 32]) p.disc(x + 1, 40, 2.4, 2.4, NERO[2]);
    p.rect(6, 36, 28, 2, GOLD[3]);
    p.disc(14, 14, 8, 6, PORC[3]);
    p.rect(5, 14, 19, 2, PORC[1]);
    p.disc(12, 11, 3, 2, 0xffffff);
    p.disc(14, 7, 1.4, 1.4, GOLD[4]);
    p.rect(27, 8, 8, 8, PORC[2]);
    p.rect(27, 8, 8, 1, 0xffffff);
    p.rect(30, 1, 3, 8, LEAF[2]);
    p.rect(30, 0, 3, 3, GOLD[4]);
  });
const cooler = (): Pix =>
  draw(22, 48, (p) => {
    p.rect(10, 24, 2, 20, PORC[3]);
    p.disc(11, 45, 7, 2, PORC[2]);
    p.rect(9, 2, 4, 14, LEAF[2]);
    p.rect(9, 2, 1, 14, LEAF[5]);
    p.rect(9, 0, 4, 5, GOLD[4]);
    for (let y = 0; y < 12; y++) p.rect(2 + y * 0.25, 12 + y, 18 - y * 0.5, 1, y === 0 ? 0xffffff : PORC[3]);
    p.rect(4, 13, 3, 10, 0xffffff);
    for (const x of [1, 19]) p.rect(x, 14, 2, 3, GOLD[4]);
  });
const shoes = (): Pix =>
  draw(20, 10, (p) => {
    for (const x of [1, 11]) {
      p.capsule(x + 2, 5, x + 6, 6, 2.4, 1.6, NERO);
      p.rect(x, 8, 8, 1, WALN[3]);
      p.set(x + 3, 4, NERO[4]);
    }
  });
/** Bilder: ein Dampfer von vorn, eine Dame mit Windhund, der Strand */
const painting = (k: number): Pix =>
  draw(44, 36, (p) => {
    p.rect(0, 0, 44, 36, GOLD[2]);
    if (k === 0) {
      for (let y = 4; y < 32; y++) p.rect(4, y, 36, 1, y < 24 ? pick(ROSE, 5 - y / 8) : AQUA[(y >> 1) & 1 ? 1 : 2]);
      p.tri(22, 6, 10, 26, 34, 26, NERO[1]);
      p.tri(22, 6, 10, 26, 22, 27, NERO[3]);
      p.rect(15, 26, 14, 2, OX[3]);
      for (const y of [8, 11]) p.rect(17, y, 10, 2, IVORY[4]);
      for (const x of [16, 21, 26]) p.rect(x, 3, 3, 5, OX[4]);
      for (let x = 5; x < 39; x += 4) p.rect(x, 28 + (x & 1), 3, 1, PORC[5]);
    } else if (k === 1) {
      p.rect(4, 4, 36, 28, PETROL[1]);
      p.disc(32, 11, 5, 5, PEARL[2]);
      p.capsule(17, 13, 14, 31, 3, 5, OX);
      p.disc(18, 8, 2.6, 3, SKIN[3]);
      p.rect(15, 5, 6, 3, NERO[1]);
      p.line(19, 14, 27, 19, SKIN[3]);
      p.capsule(26, 24, 34, 23, 2.4, 1.6, PORC);
      p.line(34, 22, 37, 17, PORC[4]);
      p.rect(36, 16, 3, 1, PORC[4]);
      for (const x of [25, 28, 33]) p.line(x, 25, x - 1, 31, PORC[3]);
    } else {
      for (let y = 4; y < 32; y++) p.rect(4, y, 36, 1, y < 13 ? AQUA[5] : y < 20 ? AQUA[y & 1 ? 2 : 3] : ROSE[y & 1 ? 4 : 5]);
      for (const [x, R] of [
        [12, OX],
        [29, AQUA],
      ] as [number, Col[]][]) {
        for (let i = -8; i <= 8; i++) p.rect(x + i, 15 + Math.abs(i) * 0.4, 1, 5, (i + 8) & 2 ? R[3] : IVORY[4]);
        p.rect(x, 20, 1, 9, WALN[4]);
      }
      p.disc(34, 8, 3, 3, GOLD[5]);
    }
    frame(p, 0, 0, 44, 36, GOLD[5], GOLD[0]);
    frame(p, 3, 3, 38, 30, GOLD[0], GOLD[4]);
  }, false);
/** Spiegel in einem Strahlenkranz */
const sunMirror = (): Pix =>
  draw(48, 48, (p) => {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * 6.2832,
        r = k & 1 ? 17 : 23;
      p.capsule(24, 24, 24 + Math.cos(a) * r, 24 + Math.sin(a) * r, 2, 0.8, k & 1 ? GOLD : GOLD.slice(1));
    }
    p.disc(24, 24, 13, 13, GOLD[1]);
    p.disc(24, 24, 12, 12, GOLD[4]);
    for (let y = 13; y < 36; y++) for (let x = 13; x < 36; x++) if (Math.hypot(x - 23.5, y - 23.5) < 10.4) p.set(x, y, pick(PORC, 2 + ((x + y) % 22 < 5 ? 2.6 : 0) - y / 40));
  });

// ---------------------------------------------------------------- Küche, Keller, Tafel

const pots = (): Pix =>
  draw(64, 30, (p) => {
    p.rect(0, 0, 64, 2, IRON[4]);
    for (const [x, r] of [
      [8, 6],
      [22, 8],
      [38, 5],
      [52, 9],
    ]) {
      p.rect(x, 2, 1, 5, IRON[3]);
      p.rect(x - r, 7, r * 2, r * 1.4, COPPER[2]);
      p.rect(x - r, 7, r * 2, 2, COPPER[4]);
      p.rect(x - r + 1, 9, 2, r * 1.4 - 3, COPPER[3]);
      p.disc(x, 7 + r * 1.4, r, 2, COPPER[1]);
    }
  });
const stockpot = (): Pix =>
  draw(24, 20, (p) => {
    p.rect(3, 6, 18, 12, CHROME[3]);
    p.rect(4, 6, 3, 12, CHROME[5]);
    p.rect(17, 6, 4, 12, CHROME[2]);
    p.disc(12, 6, 9, 2.6, CHROME[5]);
    p.disc(12, 6, 7.4, 1.8, COPPER[3]);
    for (const x of [0, 21]) p.rect(x, 9, 3, 2, NERO[3]);
  });
const cloche = (): Pix =>
  draw(22, 14, (p) => {
    p.disc(11, 9, 8, 7, PORC[3]);
    p.disc(8, 6, 2.6, 2.4, 0xffffff);
    p.rect(0, 9, 22, 5, OUT);
    p.rect(1, 10, 20, 2, PORC[4]);
    p.disc(11, 1.4, 1.4, 1.4, GOLD[4]);
  });
const lobster = (): Pix =>
  draw(30, 16, (p) => {
    p.disc(15, 11, 14, 4, PORC[4]);
    p.disc(15, 10.6, 12, 3, PORC[2]);
    p.capsule(9, 9, 20, 8, 3, 3.4, OX);
    for (const s of [-1, 1]) p.disc(24, 8 + s * 3, 3, 1.8, OX[4]);
    p.line(20, 6, 28, 1, OX[4]);
    for (const x of [5, 12]) p.disc(x, 12, 1.6, 1.6, GOLD[4]);
  });
const bottles = (seed: number): Pix =>
  draw(26, 24, (p) => {
    const rng = mulberry32(seed);
    for (let k = 0; k < 4; k++) {
      const x = 2 + k * 6,
        h = 11 + Math.floor(rng() * 6);
      const R = [LEAF, OX, AQUA, GOLD, WALN][Math.floor(rng() * 5)];
      p.rect(x, 23 - h, 5, h, R[2]);
      p.rect(x, 23 - h, 1, h, R[4]);
      p.rect(x + 1, 18 - h, 3, 6, R[2]);
      p.rect(x + 1, 17 - h, 3, 2, GOLD[4]);
      p.rect(x, 19 - (h >> 1), 5, 4, IVORY[4]);
    }
  });

// ---------------------------------------------------------------- Badehaus

const lifebuoy = (): Pix =>
  draw(32, 32, (p) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = x - 15.5,
        dy = y - 15.5;
      const d = Math.hypot(dx, dy);
      if (d < 14.6 && d > 7.4) p.set(x, y, Math.floor(((Math.atan2(dy, dx) + 3.6) / 6.2832) * 8) & 1 ? OX[d > 12 ? 2 : 4] : PORC[d > 12 ? 2 : 5]);
    }
    arc(p, 16, 16, 15, GOLD[3], 0, 6.3);
  });
const poolLadder = (): Pix =>
  draw(24, 44, (p) => {
    for (const x of [3, 18]) {
      p.rect(x, 8, 3, 36, CHROME[4]);
      p.rect(x, 8, 1, 36, CHROME[5]);
      arc(p, x + 1, 8, 5, CHROME[4], 0, Math.PI);
    }
    for (const y of [16, 24, 32, 40]) p.rect(3, y, 18, 2, CHROME[y % 16 ? 3 : 5]);
  });
/** Sprungturm von der Seite: zwei Bretter ragen nach links übers Wasser */
const tower = (): Pix =>
  draw(112, 112, (p) => {
    for (const x of [66, 94]) {
      p.rect(x, 12, 5, 100, PORC[3]);
      p.rect(x, 12, 1, 100, PORC[5]);
      p.rect(x + 4, 12, 1, 100, PORC[1]);
    }
    for (let y = 18; y < 110; y += 6) p.rect(71, y, 23, 2, CHROME[y % 12 ? 3 : 4]);
    // gebogene Strebe
    for (let k = 0; k < 60; k++) p.rect(66 - Math.sin((k / 59) * 1.57) * 22, 104 - k, 4, 1, AQUA[k % 3 ? 2 : 3]);
    for (const [y, l] of [
      [14, 62],
      [62, 58],
    ]) {
      p.rect(98 - l - 30, y, l + 34, 4, AQUA[3]);
      p.rect(98 - l - 30, y, l + 34, 1, AQUA[5]);
      p.rect(98 - l - 30, y + 4, l + 34, 1, GOLD[3]);
      for (let x = 98 - l - 26; x < 98; x += 7) p.rect(x, y, 3, 1, PORC[5]);
      // Geländer
      p.rect(60, y - 12, 40, 2, GOLD[4]);
      for (const x of [60, 74, 88, 98]) p.rect(x, y - 12, 1, 12, GOLD[3]);
    }
  });
const parasol = (): Pix =>
  draw(56, 60, (p) => {
    p.rect(27, 14, 2, 44, WALN[4]);
    p.disc(28, 58, 8, 2, PORC[3]);
    for (let x = -26; x <= 26; x++) {
      const y = 2 + (x * x) / 52;
      p.rect(28 + x, y, 1, 18 - (x * x) / 60 - (Math.abs(x) % 9 === 4 ? 0 : 2), Math.floor((x + 31) / 9) & 1 ? pick(AQUA, 3 + (x < 0 ? 1 : 0)) : pick(PORC, 5 - (x > 8 ? 1 : 0)));
    }
    p.disc(28, 2, 2, 2, GOLD[4]);
  });
const towels = (): Pix =>
  draw(24, 18, (p) => {
    for (let k = 0; k < 4; k++) {
      const R = [AQUA, PORC, ROSE, PORC][k];
      p.rect(1 + (k & 1), 14 - k * 4, 21, 4, R[3]);
      p.rect(1 + (k & 1), 14 - k * 4, 21, 1, R[5]);
      p.rect(1 + (k & 1), 17 - k * 4, 21, 1, R[1]);
    }
  });
const robe = (): Pix =>
  draw(26, 48, (p) => {
    p.disc(13, 3, 2, 2, GOLD[4]);
    folds(p, PORC, 4, 5, 3, 8, 20, 36);
    p.tri(8, 6, 18, 6, 13, 22, PORC[2]);
    p.rect(3, 22, 20, 3, AQUA[3]);
    p.rect(8, 25, 2, 10, AQUA[2]);
    p.rect(16, 13, 5, 4, GOLD[4]);
    p.rect(0, 9, 4, 22, PORC[3]);
    p.rect(22, 9, 4, 22, PORC[3]);
  });
const scale = (): Pix =>
  draw(26, 60, (p) => {
    p.disc(13, 11, 11, 11, GOLD[3]);
    p.disc(13, 11, 9.6, 9.6, PEARL[3]);
    for (let k = 0; k < 10; k++) p.set(13 + Math.cos(k * 0.6) * 8, 11 + Math.sin(k * 0.6) * 8, OUT);
    p.line(13, 11, 17, 5, OX[3]);
    p.rect(10, 22, 6, 28, PORC[4]);
    p.rect(10, 22, 1, 28, PORC[5]);
    p.rect(3, 50, 20, 6, AQUA[2]);
    p.rect(3, 50, 20, 1, GOLD[5]);
    p.rect(1, 56, 24, 3, IRON[2]);
  });
const deckClock = (): Pix =>
  draw(44, 44, (p) => {
    p.disc(22, 22, 21, 21, GOLD[3]);
    p.disc(22, 22, 19.4, 19.4, LAPIS[1]);
    p.disc(22, 22, 15, 15, PEARL[3]);
    for (let k = 0; k < 12; k++) p.rect(22 + Math.cos(k * 0.5236) * 17 - 1, 22 + Math.sin(k * 0.5236) * 17 - 1, 2, 2, GOLD[5]);
    p.line(22, 22, 15, 13, OUT);
    p.line(23, 22, 16, 13, OUT);
    p.line(22, 22, 33, 18, OUT);
    p.disc(22, 22, 2, 2, OX[3]);
  });
/** Mosaik über dem Schott: Taucher, Delfine und eine Sonne auf dem Meeresgrund (zwölf Zellen breit) */
const mosaic = (): Pix => {
  const q = draw(192, 56, (p) => {
    for (let y = 0; y < 56; y++) for (let x = 0; x < 192; x++) p.set(x, y, pick(LAPIS, 1.2 + (1 - y / 56) * 1.8 + ((x * 7 + y * 13) % 11 < 3 ? 0.6 : 0)));
    // Sonne in der Mitte
    for (let y = 0; y < 56; y++) for (let x = 0; x < 192; x++) {
      const dx = x - 95.5,
        dy = 55 - y;
      const d = Math.hypot(dx, dy);
      if (d < 16) p.set(x, y, pick(GOLD, 5 - d / 7));
      else if (d < 74 && Math.floor((Math.atan2(dy, dx) / Math.PI) * 26) & 1) p.set(x, y, d < 40 ? pick(GOLD, 3.6 - (d - 16) / 14) : AQUA[1]);
    }
    for (const r of [16, 40]) arc(p, 95.5, 55, r, GOLD[5]);
    const swimmer = (x: number, y: number, s: number, c: Col[]): void => {
      p.capsule(x, y, x - s * 13, y + 4, 3.4, 2.6, c);
      p.capsule(x + s * 1, y - 1, x + s * 15, y - 9, 1.6, 1.2, SKIN);
      p.capsule(x + s * 2, y + 1, x + s * 16, y - 6, 1.4, 1, SKIN);
      p.disc(x + s * 5, y - 2, 3, 3, SKIN[3]);
      p.rect(x + s * 5 - 3, y - 6, 6, 3, OX[4]);
      p.capsule(x - s * 13, y + 4, x - s * 29, y + 3, 2, 1.2, SKIN);
      p.capsule(x - s * 13, y + 5, x - s * 28, y + 9, 2, 1.2, SKIN);
    };
    swimmer(52, 24, 1, OX);
    swimmer(140, 24, -1, AQUA);
    swimmer(30, 45, 1, AQUA);
    swimmer(162, 45, -1, OX);
    const fish = (x: number, y: number, s: number, R: Col[]): void => {
      p.disc(x, y, 4, 2.4, R[4]);
      p.tri(x - s * 3, y, x - s * 8, y - 3, x - s * 8, y + 3, R[3]);
      p.set(x + s * 2, y - 1, OUT);
    };
    for (const [x, y, s] of [
      [12, 12, 1],
      [24, 18, 1],
      [180, 12, -1],
      [168, 18, -1],
      [76, 10, 1],
      [116, 10, -1],
      [96, 6, 1],
    ]) fish(x, y, s, x % 3 ? GOLD : ROSE);
    for (let x = 0; x < 192; x++) p.rect(x, 53 + Math.sin(x * 0.4) * 1.2, 1, 4, AQUA[2]);
    // Fugen
    for (let y = 0; y < 56; y += 2) for (let x = 0; x < 192; x += 2) if (((x >> 1) * 5 + (y >> 1) * 3) % 9 === 0) p.set(x + 1, y + 1, LAPIS[0]);
    frame(p, 0, 0, 192, 56, GOLD[5], GOLD[2]);
    frame(p, 1, 1, 190, 54, GOLD[2], GOLD[4]);
  }, false);
  return q;
};
/** Was auf dem Wasser treibt: Schwan, Ball, Entchen */
const swan = (): Pix =>
  draw(44, 38, (p) => {
    p.disc(21, 28, 19, 9, PORC[4]);
    p.disc(24, 24, 13, 7, PORC[5]);
    for (let k = 0; k < 4; k++) arc(p, 25 + k * 2, 26 - k, 10 - k * 2, PORC[2], 0.2, 2);
    for (let k = 0; k < 20; k++) p.disc(6 + Math.sin(k * 0.17 + 0.3) * 6 - (k > 13 ? k - 13 : 0) * -0.3, 24 - k, 2.4, 1.4, PORC[k > 16 ? 5 : 4]);
    p.rect(1, 5, 5, 2, COPPER[3]);
    p.set(8, 4, OUT);
  });
const ball = (): Pix =>
  draw(18, 18, (p) => {
    for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
      const dx = x - 8.5,
        dy = y - 8.5;
      if (Math.hypot(dx, dy) < 8) p.set(x, y, [OX[4], PORC[5], AQUA[3], PORC[5], GOLD[4], PORC[5]][Math.floor(((Math.atan2(dy + 5, dx + 3) + 3.2) / 6.3) * 6 + Math.hypot(dx, dy) * 0.12) % 6]);
    }
    p.disc(5, 5, 1.6, 1.6, 0xffffff);
  });
const gauge = (): Pix =>
  draw(30, 40, (p) => {
    p.rect(13, 26, 4, 14, COPPER[2]);
    p.rect(13, 26, 1, 14, COPPER[4]);
    p.disc(15, 14, 14, 14, GOLD[2]);
    p.disc(15, 14, 12.6, 12.6, GOLD[4]);
    p.disc(15, 14, 11, 11, PEARL[3]);
    arc(p, 15, 14, 9, OUT, -0.6, 3.7);
    arc(p, 15, 14, 9, OX[3], -0.6, 0.4);
    p.line(15, 14, 21, 9, OX[3]);
    p.disc(15, 14, 2, 2, NERO[1]);
  });
/** Schwungrad der Pumpe: acht Speichen, k die Rasten zwischen zweien */
const flywheel = (k: number): Pix =>
  draw(96, 96, (p) => {
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      const d = Math.hypot(x - 47.5, y - 47.5);
      if (d < 46.5 && d > 38) p.set(x, y, d > 45 ? PETROL[5] : d > 40 ? PETROL[(x + y) % 40 < 8 ? 4 : 3] : GOLD[3]);
    }
    for (let i = 0; i < 8; i++) {
      const a = ((i + k / 4) / 8) * 6.2832;
      p.capsule(48 + Math.cos(a) * 8, 48 + Math.sin(a) * 8, 48 + Math.cos(a) * 40, 48 + Math.sin(a) * 40, 3, 2.2, PETROL);
      p.disc(48 + Math.cos(a) * 42.5, 48 + Math.sin(a) * 42.5, 1.4, 1.4, GOLD[4]);
    }
    p.disc(48, 48, 12, 12, IRON[1]);
    p.disc(48, 48, 10, 10, GOLD[3]);
    p.disc(48, 48, 5, 5, IRON[2]);
    const a = (k / 4 / 8) * 6.2832;
    p.disc(48 + Math.cos(a) * 7.6, 48 + Math.sin(a) * 7.6, 1.6, 1.6, GOLD[5]);
  });

// ---------------------------------------------------------------- Casino, Bühne, Garderobe

/** Über dem goldenen Aufzug: ein Fächer aus Glühbirnen, darin eine Tänzerin */
const showFan = (): Pix =>
  draw(144, 76, (p) => {
    for (let y = 0; y < 76; y++) for (let x = 0; x < 144; x++) {
      const dx = x - 71.5,
        dy = 75 - y;
      const d = Math.hypot(dx, dy * 1.02);
      if (d > 71) continue;
      const a = (Math.atan2(dy, dx) / Math.PI) * 15;
      const edge = Math.abs((a % 1) - 0.5) > 0.44;
      const lobe = 71 - Math.pow(Math.abs((a % 1) - 0.5) * 2, 3) * 7;
      if (d > lobe) continue;
      p.set(x, y, edge || d > lobe - 2 ? GOLD[4] : d < 22 ? OX[1] : Math.floor(a) & 1 ? pick(OX, 4 - d / 30) : pick(GOLD, 3.6 - d / 40));
    }
    for (let k = 0; k < 15; k++) {
      const a = ((k + 0.5) / 15) * Math.PI;
      for (const [r, s] of [
        [64, 2.4],
        [50, 1.8],
        [38, 1.4],
      ]) {
        p.disc(71.5 + Math.cos(a) * r, 75 - Math.sin(a) * r, s, s, BULB[1]);
        p.disc(71.5 + Math.cos(a) * r, 75 - Math.sin(a) * r, s - 1, s - 1, BULB[2]);
      }
    }
    arc(p, 71.5, 75, 22, GOLD[5]);
  });
const drape = (): Pix =>
  draw(48, 96, (p) => {
    for (let y = 0; y < 96; y++) {
      const w = y < 58 ? 46 - Math.pow(y / 58, 2) * 30 : 16 + Math.pow((y - 58) / 38, 0.6) * 12;
      for (let x = 0; x < w; x++) p.set(x, y, pick(OX, 2 + Math.sin(((x / w) * 6 + 0.2) * 3.1416) * 1.8));
    }
    p.rect(0, 55, 20, 6, GOLD[3]);
    p.rect(0, 55, 20, 1, GOLD[5]);
    for (let x = 2; x < 18; x += 2) p.rect(x, 61, 1, 8, GOLD[4]);
    p.rect(0, 92, 30, 3, GOLD[3]);
  });
const drums = (): Pix =>
  draw(60, 48, (p) => {
    p.disc(30, 32, 15, 15, GOLD[3]);
    p.disc(30, 32, 13.6, 13.6, IVORY[4]);
    p.disc(30, 32, 11, 11, IVORY[3]);
    fan(p, 30, 38, 9, 7, OX[3], IVORY[4], GOLD[4]);
    for (const [x, y] of [
      [13, 22],
      [46, 22],
    ]) {
      p.rect(x - 7, y, 14, 9, OX[3]);
      p.rect(x - 7, y, 14, 2, IVORY[4]);
      p.rect(x - 7, y + 8, 14, 1, GOLD[4]);
      p.line(x, y + 9, x - 5, 47, CHROME[4]);
      p.line(x, y + 9, x + 5, 47, CHROME[4]);
    }
    for (const [x, y] of [
      [6, 9],
      [53, 7],
    ]) {
      p.disc(x, y, 7, 2, GOLD[4]);
      p.disc(x, y - 0.6, 6, 1, GOLD[5]);
      p.line(x, y, x + (x < 30 ? 2 : -2), 46, CHROME[3]);
    }
    p.disc(30, 14, 7, 3, OX[3]);
    p.rect(23, 14, 14, 5, OX[2]);
  });
const mic = (): Pix =>
  draw(16, 56, (p) => {
    p.rect(3, 1, 10, 14, CHROME[4]);
    for (const x of [4, 7, 10]) p.rect(x, 2, 2, 12, CHROME[1]);
    p.rect(3, 7, 10, 2, CHROME[5]);
    frame(p, 3, 1, 10, 14, CHROME[5], CHROME[2]);
    p.rect(7, 15, 2, 36, CHROME[4]);
    p.rect(6, 30, 4, 3, GOLD[4]);
    p.disc(8, 53, 7, 2.4, NERO[2]);
    p.disc(8, 52, 6, 1.6, CHROME[3]);
  });
const bass = (): Pix =>
  draw(30, 70, (p) => {
    p.disc(15, 53, 13, 14, BURL[1]);
    p.disc(15, 36, 10, 10, BURL[1]);
    p.disc(15, 53, 11.6, 12.6, BURL[3]);
    p.disc(15, 36, 8.6, 8.6, BURL[3]);
    p.disc(13, 34, 4, 5, BURL[4]);
    p.disc(12, 50, 5, 6, BURL[4]);
    p.rect(13, 6, 4, 42, NERO[1]);
    p.disc(15, 4, 3, 3, BURL[2]);
    for (const x of [14, 16]) p.rect(x, 8, 1, 52, PORC[4]);
    for (const x of [8, 21]) p.rect(x, 44, 1, 8, OUT);
    p.rect(10, 53, 10, 2, IVORY[3]);
  });
const stand = (): Pix =>
  draw(30, 34, (p) => {
    p.tri(0, 4, 30, 4, 26, 33, NERO[1]);
    p.tri(0, 4, 4, 33, 26, 33, NERO[1]);
    frame(p, 1, 3, 28, 3, GOLD[5], GOLD[2]);
    fan(p, 15, 25, 10, 7, GOLD[4], OX[3], GOLD[5]);
    p.rect(5, 26, 20, 1, GOLD[4]);
    p.rect(8, 0, 14, 4, IVORY[4]);
  });
const chips = (): Pix =>
  draw(22, 14, (p) => {
    for (const [x, n, R] of [
      [1, 5, OX],
      [8, 3, AQUA],
      [15, 4, GOLD],
    ] as [number, number, Col[]][]) for (let k = 0; k < n; k++) {
      p.rect(x, 12 - k * 2, 6, 2, R[k & 1 ? 2 : 3]);
      p.rect(x + 2, 12 - k * 2, 2, 1, IVORY[4]);
    }
  });
/** Drehkreuz im Kessel des Roulettes, von oben */
const spinner = (): Pix =>
  draw(32, 32, (p) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = x - 15.5,
        dy = y - 15.5;
      const d = Math.hypot(dx, dy);
      if (d > 15) continue;
      const a = Math.floor(((Math.atan2(dy, dx) + 3.1416) / 6.2832) * 24);
      p.set(x, y, d > 14 ? GOLD[4] : d > 9.4 ? (a === 0 ? FELT[4] : a & 1 ? OX[4] : NERO[1]) : d > 8.4 ? GOLD[3] : pick(BURL, 4 - d / 4));
    }
    for (let k = 0; k < 4; k++) p.capsule(16, 16, 16 + Math.cos(k * 1.571) * 6, 16 + Math.sin(k * 1.571) * 6, 1.2, 1.2, GOLD);
    p.disc(16, 16, 2.4, 2.4, GOLD[5]);
  }, false);
const mirrorBall = (): Pix =>
  draw(40, 48, (p) => {
    p.rect(19, 0, 2, 9, CHROME[3]);
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      const dx = (x - 19.5) / 19,
        dy = (y - 19.5) / 19;
      const d = dx * dx + dy * dy;
      if (d > 1) continue;
      const u = Math.floor((dx / Math.sqrt(1 - dy * dy + 0.001)) * 5 + 9),
        v = Math.floor(y / 4);
      const h = (u * 37 + v * 61 + u * v * 7) % 11;
      const seam = y % 4 === 3;
      p.set(x, 8 + y, seam ? CHROME[1] : h === 0 ? emi('#ffffff') : h === 4 ? emi('#ffc8e0') : h === 7 ? emi('#a8f0ff') : pick(CHROME, 4.6 - d * 2.6 - (dy > 0 ? dy : 0) + (h & 1)));
    }
  });
/** Kostüm auf einer Büste: Pailletten und Federn */
const showGirl = (): Pix =>
  draw(44, 72, (p) => {
    for (let k = 0; k < 11; k++) {
      const a = Math.PI * (0.08 + k * 0.084);
      for (let i = 6; i < 24; i++) p.disc(22 + Math.cos(a) * i, 24 - Math.sin(a) * i, 1 + i / 16, 1.2, pick(ROSE, 2 + (i % 3) + (k & 1)));
    }
    p.disc(22, 22, 4, 5, IVORY[3]);
    p.rect(17, 16, 10, 3, GOLD[4]);
    p.capsule(22, 32, 22, 44, 6, 4.4, OX);
    for (let y = 28; y < 50; y += 2) for (let x = 16 + ((y >> 1) & 1); x < 29; x += 3) if (p.has(x, y)) p.set(x, y, GOLD[5]);
    for (let k = -5; k <= 5; k++) p.line(22 + k * 0.6, 48, 22 + k * 2.6, 62, k & 1 ? ROSE[3] : ROSE[5]);
    p.rect(21, 58, 2, 10, GOLD[3]);
    p.disc(22, 69, 8, 2, GOLD[2]);
  });
const wig = (): Pix =>
  draw(18, 24, (p) => {
    p.disc(9, 9, 5, 6, IVORY[3]);
    p.disc(9, 6, 7, 5.4, GOLD[4]);
    for (const x of [2, 14]) p.rect(x, 6, 3, 8, GOLD[3]);
    for (let k = 0; k < 4; k++) arc(p, 9, 7, 2 + k * 1.4, GOLD[2], 0.4, 2.6);
    p.rect(8, 14, 2, 6, IVORY[2]);
    p.rect(3, 20, 12, 3, WALN[3]);
  });
const dryer = (): Pix =>
  draw(28, 60, (p) => {
    p.disc(12, 11, 11, 10, CHROME[3]);
    p.disc(10, 8, 6, 5, CHROME[5]);
    p.rect(1, 13, 22, 5, CHROME[2]);
    p.rect(3, 17, 18, 2, OUT);
    p.rect(22, 9, 3, 46, CHROME[4]);
    p.rect(22, 9, 1, 46, CHROME[5]);
    p.disc(22, 56, 6, 2.4, CHROME[2]);
    p.disc(22, 14, 2, 2, OX[4]);
  });

export function grandhotelSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {
    e2tuer: roomDoor(),
    e2suite: suiteDoor(),
    e2gitter: grate(),
    e2tor: bathGate(),
    e2bad: milkDoor(),
    e2stahl: steelDoor(),
    e2schott: hatch(),
    e2vorhang: curtain(),
    e2glas: window(),
    e2krone: crystal(),
    e2steh: palmLamp(),
    e2nacht: bedLamp(),
    e2schirm: billiard(),
    e2korb: cageLamp(),
    e2kerzen: candelabra(),
    e2nixe: mermaid(),
    e2deckel: pianoLid(),
    e2sessel0: tubChair(ROSE),
    e2sessel1: tubChair(PETROL),
    e2hocker: stool(),
    e2wagen: trolley(),
    e2service: service(),
    e2sekt: cooler(),
    e2schuhe: shoes(),
    e2strahlen: sunMirror(),
    e2pfannen: pots(),
    e2topf: stockpot(),
    e2haube: cloche(),
    e2hummer: lobster(),
    e2ring: lifebuoy(),
    e2leiter: poolLadder(),
    e2turm: tower(),
    e2sonne: parasol(),
    e2tuecher: towels(),
    e2mantel: robe(),
    e2waage: scale(),
    e2uhr: deckClock(),
    e2mosaik: mosaic(),
    e2schwan: swan(),
    e2ball: ball(),
    e2druck: gauge(),
    e2faecher: showFan(),
    e2drape: drape(),
    e2trommel: drums(),
    e2mikro: mic(),
    e2bass: bass(),
    e2pult: stand(),
    e2chips: chips(),
    e2kreuz: spinner(),
    e2kugel: mirrorBall(),
    e2kostuem: showGirl(),
    e2peruecke: wig(),
    e2foen: dryer(),
    e2nhotel: neon('GRAND HOTEL', WARM.slice(1), 3),
    e2ncasino: neon('CASINO', REDN, 4),
    e2nbad: neon('BADEHAUS', TEALN, 2),
    e2nshow: neon('HEUTE: DIE ZENIT-GIRLS', WARM.slice(1), 1),
  };
  for (let k = 0; k < 4; k++) {
    s['e2rad' + k] = wheel(k);
    s['e2schwung' + k] = flywheel(k);
  }
  for (let k = 0; k < 3; k++) {
    s['e2ampel' + k] = mosque(k);
    s['e2bild' + k] = painting(k);
    s['e2flaschen' + k] = bottles(7601 + k);
  }
  for (const [id, text, arrow] of [
    ['201', '201', ''],
    ['203', '203', ''],
    ['205', '205', ''],
    ['206', '206', ''],
    ['207', '207', ''],
    ['suite', 'SUITE', ''],
    ['zimmer', 'ZIMMER 201-207', ''],
    ['rezeption', 'REZEPTION', ''],
    ['palmen', 'PALMENHOF', ''],
    ['speise', 'SPEISESAAL', ''],
    ['kueche', 'KÜCHE', ''],
    ['gepaeck', 'GEPÄCK', ''],
    ['waesche', 'WÄSCHE', ''],
    ['friseur', 'FRISEUR', ''],
    ['juwelier', 'JUWELIER', ''],
    ['bad', 'BADEHAUS', ''],
    ['keller', 'WEINKELLER', ''],
    ['kabinen', 'UMKLEIDEN', ''],
    ['halle', 'SCHWIMMHALLE', ''],
    ['hammam', 'HAMMAM', ''],
    ['sonne', 'HÖHENSONNE', ''],
    ['maschine', 'MASCHINENRAUM', ''],
    ['ventil', 'VENTIL', ''],
    ['casino', 'CASINO', ''],
    ['bar', 'FLÜSTERBAR', ''],
    ['buehne', 'BÜHNE', ''],
  ]) s['e2s' + id] = sign(text, arrow);
  return s;
}
