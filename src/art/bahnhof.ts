// Turmsturm, Etage 3: die Kulisse des Hochbahnhofs „Zenit“ – Türen von der Sperre bis zum Salonwagen, Fahrkartenschalter,
// Uhren und Laternen, Plakate und Fahrpläne, die alte Lok der Werkstatt, die Kolben des Umformerwerks, der Zug auf Gleis 2 –
// und die Nacht, die draußen vorbeizieht: Fassade, Masten, zwei Reihen Stadt.
import { Pix, ramp, emi, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { BURL, CHROME, GOLD, GREENN, IVORY, NAVY, NERO, OUT, OX, REDN, STONE, WARM, draw, frame, neon, pick, sign, wide } from './erdgeschoss';
import { write } from './tiles/turm';

const HONEY = ramp('#5e370a', '#8f5a16', '#bd8026', '#dfa642', '#f3ca6c', '#fdeaae');
const BOTTLE = ramp('#06201a', '#0b3127', '#114838', '#1a614b', '#2c8064', '#54a886');
const STEEL = ramp('#0a1a20', '#112a33', '#1b3f4a', '#295866', '#3c7483', '#5f98a5');
const BLUE = ramp('#070d28', '#0c1741', '#13245c', '#1d357c', '#30509e', '#5676c0');
const MAHO = ramp('#210b08', '#3c1610', '#5a2318', '#7a3524', '#9a4d32', '#bb6d4a');
const MAPLE = ramp('#5e3a1a', '#865a2e', '#ae7e46', '#cfa062', '#e6c186', '#f6dcac');
const SIGNAL = ramp('#3a0a08', '#6a1410', '#a0221a', '#cc3a2a', '#e8654c');
const IRON = ramp('#151a1c', '#232b2e', '#354043', '#4b585b', '#667578', '#8b999b');
const PEARL = ['#a98a5e', '#dcc08e', '#f3e2bc', '#fdf8e8'].map((c) => emi(c));
const JADEG = ['#1d5a50', '#35877a', '#63b3a2', '#a0dcca', '#dcf8ec'].map((c) => emi(c));
const MERC = ['#1a2a7a', '#3f62e8', '#8fb4ff', '#eaf4ff'].map((c) => emi(c));
const BULB = ['#8a5210', '#ffb43c', '#ffe9a8'].map((c) => emi(c));
/** Fenster in der Nacht: warm, kühl; Scheibe, durch die man kaum etwas sieht */
const LIT = ['#6b4818', '#c98a34', '#f4c468', '#ffe9b0'].map((c) => emi(c));
const PANE = ['#101a30', '#182644', '#27395e', '#8a9cc0'].map((c) => emi(c));

const arc = (p: Pix, cx: number, cy: number, r: number, c: Col, from = 0, to = Math.PI): void => {
  const n = Math.ceil(r * Math.abs(to - from) * 1.6) + 2;
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    p.set(cx + Math.cos(a) * r, cy - Math.sin(a) * r, c);
  }
};
const lacquer = (p: Pix, R: Col[], base: number, x0: number, y0: number, w: number, h: number): void => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, pick(R, base + ((x + y) % 26 < 3 ? 1 : 0)));
};
const grain = (p: Pix, R: Col[], base: number, seed: number, x0: number, y0: number, w: number, h: number): void => {
  const rng = mulberry32(seed);
  for (let x = x0; x < x0 + w; x++) {
    let c = base + (rng() < 0.3 ? 1 : 0) - (rng() < 0.3 ? 1 : 0);
    for (let y = y0; y < y0 + h; y++) {
      if (rng() < 0.08) c = base + (rng() < 0.4 ? 1 : 0) - (rng() < 0.3 ? 1 : 0);
      p.set(x, y, pick(R, c));
    }
  }
};
const milk = (p: Pix, x0: number, y0: number, w: number, h: number): void => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, JADEG[(x * 3 + y * 5) % 11 < 4 ? 2 : (x + y) % 23 < 4 ? 3 : 1]);
};
const kick = (p: Pix, h = 5): void => {
  p.rect(0, p.h - h, p.w, h - 1, GOLD[2]);
  p.rect(0, p.h - h, p.w, 1, GOLD[4]);
  p.rect(0, p.h - 1, p.w, 1, OUT);
};
/** Flügelrad */
const wing = (p: Pix, cx: number, cy: number, s: number): void => {
  for (const m of [-1, 1]) for (let k = 0; k < 4; k++) p.rect(m < 0 ? cx - s * (1.9 - k * 0.32) : cx + s * 0.5, cy - s * 0.5 + k * s * 0.3, s * (1.4 - k * 0.32), Math.max(1, s * 0.18), GOLD[k & 1 ? 3 : 4]);
  p.disc(cx, cy, s * 0.62, s * 0.62, GOLD[2]);
  p.disc(cx, cy, s * 0.46, s * 0.46, GOLD[5]);
  p.disc(cx, cy, s * 0.2, s * 0.2, GOLD[1]);
};
/** Zifferblatt um (cx, cy); m und h in Zwölfteln */
const dial = (p: Pix, cx: number, cy: number, r: number, h: number, m: number, s = -1): void => {
  p.disc(cx, cy, r, r, GOLD[2]);
  p.disc(cx, cy, r - 1.4, r - 1.4, PEARL[2]);
  for (let k = 0; k < 12; k++) p.set(cx + Math.sin(k * 0.5236) * (r - 3), cy - Math.cos(k * 0.5236) * (r - 3), OUT);
  const hand = (t: number, l: number, c: Col): void => p.line(cx, cy, cx + Math.sin(t * 0.5236) * l, cy - Math.cos(t * 0.5236) * l, c);
  hand(h, r * 0.48, OUT);
  hand(m, r * 0.72, OUT);
  if (s >= 0) hand(s, r * 0.76, SIGNAL[3]);
  p.set(cx, cy, GOLD[3]);
};

// ---------------------------------------------------------------- Türen (Band links), Fenster

/** Gitter der Sperre: Messingstäbe, in der Mitte das Flügelrad */
const barrier = (): Pix =>
  draw(32, 56, (p) => {
    for (let x = 1; x < 32; x += 4) {
      p.rect(x, 0, 2, 56, GOLD[3]);
      p.rect(x, 0, 1, 56, GOLD[5]);
    }
    for (const y of [0, 14, 36, 50]) {
      p.rect(0, y, 32, 4, BOTTLE[2]);
      p.rect(0, y, 32, 1, GOLD[4]);
      p.rect(0, y + 3, 32, 1, GOLD[2]);
    }
    p.rect(4, 18, 24, 18, BOTTLE[1]);
    frame(p, 4, 18, 24, 18, GOLD[5], GOLD[1]);
    wing(p, 16, 27, 5.4);
  }, false);
/** Wagentür: Nachtblau, Fenster mit runden Ecken, Griffstange */
const carDoor = (): Pix =>
  draw(32, 52, (p) => {
    lacquer(p, BLUE, 3, 0, 0, 32, 52);
    p.rect(0, 0, 32, 4, IVORY[4]);
    frame(p, 0, 0, 32, 52, BLUE[5], BLUE[0]);
    p.rect(5, 7, 21, 21, GOLD[3]);
    for (let y = 8; y < 27; y++) for (let x = 6; x < 25; x++) p.set(x, y, LIT[(x + y) % 21 < 4 ? 2 : 1]);
    for (const [x, y] of [[5, 7], [25, 7], [5, 27], [25, 27]]) p.set(x, y, BLUE[3]);
    for (const y of [31, 45]) p.rect(1, y, 30, 1, GOLD[4]);
    wing(p, 16, 38, 5);
    p.rect(28, 12, 2, 20, GOLD[5]);
    p.rect(29, 12, 1, 20, GOLD[2]);
    kick(p, 4);
  }, false);
const vestibule = (): Pix =>
  draw(32, 48, (p) => {
    grain(p, MAHO, 3, 9901, 0, 0, 32, 48);
    frame(p, 0, 0, 32, 48, MAHO[5], MAHO[0]);
    p.rect(5, 4, 22, 26, GOLD[3]);
    milk(p, 6, 5, 20, 24);
    for (let k = 0; k < 7; k++) p.line(16, 28, 16 + Math.cos((k / 6) * Math.PI) * 9, 28 - Math.sin((k / 6) * Math.PI) * 20, JADEG[4]);
    frame(p, 5, 34, 22, 7, GOLD[4], GOLD[2]);
    p.rect(27, 24, 3, 8, GOLD[5]);
    kick(p);
  }, false);
const steelGlass = (): Pix =>
  draw(32, 48, (p) => {
    lacquer(p, BOTTLE, 3, 0, 0, 32, 48);
    frame(p, 0, 0, 32, 48, BOTTLE[5], BOTTLE[0]);
    for (let k = 0; k < 2; k++) {
      p.rect(5 + k * 12, 5, 10, 29, BOTTLE[1]);
      milk(p, 6 + k * 12, 6, 8, 27);
    }
    p.rect(5, 19, 22, 2, BOTTLE[4]);
    p.disc(16, 20, 5, 5, GOLD[2]);
    p.disc(16, 20, 4, 4, HONEY[4]);
    p.disc(16, 20, 2, 2, BOTTLE[1]);
    p.rect(28, 20, 2, 12, GOLD[5]);
    kick(p, 7);
  }, false);
const shedDoor = (): Pix =>
  draw(32, 48, (p) => {
    for (let x = 0; x < 32; x += 8) {
      grain(p, HONEY, 2, 9903 + x, x, 0, 7, 48);
      p.rect(x + 7, 0, 1, 48, HONEY[0]);
    }
    for (const y of [2, 22, 42]) {
      p.rect(0, y, 32, 4, IRON[2]);
      p.rect(0, y, 32, 1, IRON[4]);
      for (let x = 2; x < 32; x += 7) p.set(x, y + 2, IRON[5]);
    }
    for (let k = 0; k < 16; k++) p.rect(2 + k * 1.7, 39 - k, 3, 2, IRON[2]);
    p.rect(27, 26, 3, 8, IRON[4]);
  }, false);
const officeDoor = (): Pix =>
  draw(32, 48, (p) => {
    grain(p, BURL, 3, 9906, 0, 0, 32, 48);
    frame(p, 0, 0, 32, 48, BURL[4], BURL[0]);
    p.rect(4, 4, 24, 22, GOLD[2]);
    milk(p, 5, 5, 22, 20);
    p.rect(9, 13, 14, 1, BOTTLE[1]);
    p.rect(11, 16, 10, 1, BOTTLE[1]);
    frame(p, 5, 30, 22, 11, BURL[1], BURL[4]);
    p.disc(27, 28, 1.6, 1.6, GOLD[5]);
    kick(p);
  }, false);
/** Fensterrahmen: ringsum Messing, das Glas bis auf ein paar Reflexe leer */
const pane = (): Pix =>
  draw(32, 36, (p) => {
    frame(p, 0, 0, 32, 36, GOLD[4], GOLD[2]);
    frame(p, 1, 1, 30, 34, GOLD[2], GOLD[4]);
    for (let k = 0; k < 9; k++) {
      p.set(5 + k, 13 - k, PANE[3]);
      if (k < 6) p.set(8 + k, 14 - k, PANE[2]);
      if (k < 5) p.set(22 + k, 29 - k, PANE[2]);
    }
  }, false);
const ticketWindow = (): Pix =>
  draw(32, 40, (p) => {
    p.rect(0, 0, 32, 5, BOTTLE[2]);
    for (let x = 3; x < 30; x += 4) {
      p.rect(x, 5, 1, 35, GOLD[4]);
      p.rect(x + 1, 5, 1, 35, GOLD[2]);
    }
    p.rect(0, 5, 32, 1, GOLD[5]);
    p.rect(0, 20, 32, 2, GOLD[3]);
    for (let y = 24; y < 40; y++) for (let x = 8; x < 24; x++) if (Math.hypot(x - 15.5, Math.min(0, y - 32)) < 8) p.d[(y * 32 + x) * 4 + 3] = 0;
    arc(p, 15.5, 32, 8, GOLD[5]);
    for (const x of [7, 24]) p.rect(x, 32, 1, 8, GOLD[5]);
    frame(p, 0, 0, 32, 40, GOLD[4], GOLD[1]);
  }, false);

// ---------------------------------------------------------------- Uhren, Lampen

const fourClock = (s: number): Pix =>
  draw(56, 72, (p) => {
    p.disc(28, 5, 3, 3, GOLD[4]);
    p.rect(26, 7, 4, 6, GOLD[3]);
    for (let k = 0; k < 4; k++) p.rect(20 - k * 4, 12 + k * 2, 16 + k * 8, 2, GOLD[k & 1 ? 2 : 4]);
    p.rect(6, 20, 44, 36, BOTTLE[2]);
    frame(p, 6, 20, 44, 36, GOLD[4], GOLD[1]);
    dial(p, 28, 38, 16.5, 11.85, 10.4, s);
    for (let k = 0; k < 4; k++) p.rect(8 + k * 4, 56 + k * 2, 40 - k * 8, 2, GOLD[k & 1 ? 4 : 2]);
    p.rect(24, 64, 8, 8, GOLD[2]);
    p.rect(24, 64, 2, 8, GOLD[5]);
  });
const wallClock = (s: number): Pix => draw(36, 36, (p) => {
  p.disc(18, 18, 17, 17, BOTTLE[1]);
  dial(p, 18, 18, 15.5, 11.85, 10.4, s);
});
const globeLamp = (): Pix =>
  draw(24, 56, (p) => {
    p.rect(11, 0, 2, 30, GOLD[3]);
    p.rect(11, 0, 1, 30, GOLD[5]);
    for (let k = 0; k < 3; k++) p.rect(9 - k * 2, 28 + k * 2, 6 + k * 4, 2, GOLD[k & 1 ? 4 : 2]);
    p.disc(12, 43, 10, 10, PEARL[1]);
    p.disc(12, 42.4, 8.6, 8.6, PEARL[2]);
    p.disc(12, 42, 5, 5, PEARL[3]);
    p.rect(2, 42, 20, 2, GOLD[3]);
    p.rect(10, 53, 4, 3, GOLD[4]);
  });
/** Leuchter der Schalterhalle: drei Ringe mit Kugeln */
const chandelier = (): Pix =>
  draw(96, 80, (p) => {
    p.rect(47, 0, 2, 60, GOLD[3]);
    for (const [y, w, n] of [[24, 20, 4], [42, 34, 6], [60, 46, 8]]) {
      p.line(48, y - 14, 48 - w, y, GOLD[2]);
      p.line(48, y - 14, 48 + w, y, GOLD[2]);
      p.rect(48 - w, y, w * 2, 3, GOLD[3]);
      p.rect(48 - w, y, w * 2, 1, GOLD[5]);
      for (let k = 0; k < n; k++) {
        const x = 48 - w + 3 + (k * (w * 2 - 6)) / (n - 1);
        p.disc(x, y + 7, 4, 4, PEARL[2]);
        p.disc(x, y + 6.6, 2.4, 2.4, PEARL[3]);
      }
    }
    p.disc(48, 74, 5, 5, PEARL[3]);
  });
/** Laterne auf dem Bahnsteig: zwei Kugeln an einem Mast aus Eisen */
const lantern = (): Pix =>
  draw(48, 96, (p) => {
    p.rect(22, 18, 4, 70, STEEL[2]);
    p.rect(22, 18, 1, 70, STEEL[5]);
    p.rect(18, 84, 12, 12, STEEL[2]);
    p.rect(18, 84, 12, 1, STEEL[5]);
    p.rect(16, 92, 16, 4, STEEL[1]);
    for (const m of [-1, 1]) {
      for (let k = 0; k < 14; k++) p.rect(23 + m * (1 + k), 28 - Math.sin((k / 13) * 1.57) * 8, 2, 2, STEEL[4]);
      p.disc(24 + m * 15, 14, 8, 8, PEARL[1]);
      p.disc(24 + m * 15, 13.5, 6.6, 6.6, PEARL[2]);
      p.disc(24 + m * 15, 13, 3.6, 3.6, PEARL[3]);
      p.rect(20 + m * 15, 21, 8, 2, GOLD[3]);
    }
    p.disc(24, 16, 3, 3, GOLD[4]);
  });
const banker = (): Pix =>
  draw(20, 20, (p) => {
    p.rect(2, 3, 16, 6, JADEG[1]);
    p.rect(3, 3, 14, 2, JADEG[2]);
    p.rect(3, 9, 14, 1, PEARL[3]);
    p.rect(9, 10, 2, 7, GOLD[3]);
    p.rect(5, 17, 10, 2, GOLD[2]);
    p.rect(5, 17, 10, 1, GOLD[5]);
  });
const tableLamp = (): Pix =>
  draw(18, 26, (p) => {
    for (let y = 0; y < 11; y++) p.rect(6 - y * 0.42, 2 + y, 6 + y * 0.84, 1, PEARL[y < 3 ? 1 : y < 9 ? 2 : 1]);
    for (let x = 3; x < 16; x += 2) p.set(x, 13, BULB[1]);
    p.rect(8, 13, 2, 8, GOLD[4]);
    p.rect(4, 21, 10, 3, GOLD[2]);
    p.rect(4, 21, 10, 1, GOLD[5]);
  });

// ---------------------------------------------------------------- Pläne, Plakate, Tafel

/** Wandbild: der Turm bei Nacht, um den sich die Ringbahn hinaufwindet */
const mural = (): Pix =>
  draw(128, 80, (p) => {
    for (let y = 0; y < 80; y++) p.rect(0, y, 128, 1, pick(NAVY, 3 - y / 30));
    const rng = mulberry32(9911);
    for (let k = 0; k < 60; k++) p.set(rng() * 128, rng() * 50, LIT[2]);
    for (let k = 0; k < 22; k++) {
      const h = 8 + rng() * 22;
      p.rect(k * 6, 80 - h, 6, h, NERO[1 + (k & 1)]);
      for (let y = 82 - h; y < 78; y += 4) if (rng() < 0.5) p.rect(k * 6 + 2, y, 2, 2, LIT[1]);
    }
    for (const [w, y] of [[26, 34], [20, 18], [13, 8], [6, 2]]) {
      p.rect(64 - w / 2, y, w, 80 - y, IVORY[3]);
      p.rect(64 - w / 2, y, 2, 80 - y, IVORY[4]);
      p.rect(64 + w / 2 - 3, y, 3, 80 - y, IVORY[1]);
    }
    for (let y = 12; y < 78; y += 4) for (let x = 54; x < 75; x += 4) if (rng() < 0.7) p.rect(x, y, 2, 2, LIT[rng() < 0.5 ? 1 : 2]);
    for (let k = 0; k < 4; k++) for (let a = 0; a < 80; a++) {
      const t = (a / 80) * Math.PI;
      const x = 64 - Math.cos(t) * (46 - k * 8),
        y = 66 - k * 13 + Math.sin(t) * 7 - (a / 80) * 6;
      p.rect(x, y, 1, 2, k === 1 ? SIGNAL[4] : GOLD[4]);
      if (k === 1 && a > 26 && a < 50) p.rect(x, y - 3, 1, 4, a % 4 ? BLUE[4] : BULB[2]);
    }
    frame(p, 0, 0, 128, 80, GOLD[5], GOLD[1]);
    frame(p, 1, 1, 126, 78, GOLD[2], GOLD[4]);
  }, false);
const timetable = (): Pix =>
  draw(44, 56, (p) => {
    p.rect(0, 0, 44, 56, HONEY[4]);
    p.rect(3, 3, 38, 8, BOTTLE[2]);
    write(p, 'PLAN', 11, 4, IVORY[4]);
    const rng = mulberry32(9913);
    for (let y = 14; y < 53; y += 3) for (const x of [4, 14, 24, 34]) p.rect(x, y, 4 + rng() * 3, 1, rng() < 0.2 ? SIGNAL[2] : BOTTLE[1]);
    for (const x of [12, 22, 32]) p.rect(x, 13, 1, 40, HONEY[2]);
    frame(p, 0, 0, 44, 56, GOLD[5], GOLD[1]);
  }, false);
const poster = (k: number): Pix =>
  draw(40, 56, (p) => {
    const sky = [ramp('#12243f', '#1f4a6e', '#4a8a9a', '#e8b46a'), ramp('#4a1430', '#94303a', '#dc6a3a', '#f8cc70'), ramp('#0c3a34', '#1d6a58', '#5cae88', '#eae0a8'), ramp('#20123e', '#46287a', '#9a5aa8', '#f0b8a0')][k];
    for (let y = 0; y < 56; y++) p.rect(0, y, 40, 1, pick(sky, y / 15));
    if (k === 0) {
      // Schnellzug von vorn
      p.tri(4, 48, 20, 12, 36, 48, IVORY[2]);
      p.disc(20, 28, 11, 12, BLUE[2]);
      p.disc(20, 28, 9, 10, BLUE[3]);
      p.rect(12, 22, 16, 5, BULB[2]);
      p.disc(20, 33, 3, 3, BULB[2]);
      p.rect(9, 38, 22, 4, SIGNAL[3]);
    } else if (k === 1) {
      p.disc(20, 26, 12, 12, HONEY[5]);
      for (let i = 0; i < 6; i++) p.rect(0, 28 + i * 3, 40, 1, sky[0]);
      p.rect(16, 6, 8, 42, NERO[1]);
      p.rect(18, 2, 4, 6, NERO[1]);
      for (let y = 10; y < 44; y += 4) p.rect(18, y, 4, 2, BULB[1]);
    } else if (k === 2) {
      p.rect(8, 22, 24, 20, BURL[2]);
      frame(p, 8, 22, 24, 20, BURL[4], BURL[0]);
      p.rect(15, 17, 10, 5, GOLD[3]);
      p.rect(17, 19, 6, 3, sky[2]);
      p.rect(12, 26, 6, 5, SIGNAL[3]);
      p.rect(21, 32, 7, 5, HONEY[4]);
    } else {
      p.tri(12, 14, 28, 14, 20, 30, IVORY[4]);
      p.tri(14, 17, 26, 17, 20, 28, SIGNAL[3]);
      p.rect(19, 30, 2, 10, IVORY[4]);
      p.rect(14, 40, 12, 2, IVORY[4]);
      p.disc(27, 12, 3, 3, BOTTLE[4]);
    }
    p.rect(0, 45, 40, 11, NERO[0]);
    const t = ['EXPRESS', 'ZENIT', 'KOFFER', 'BAR 7'][k];
    write(p, t, 20 - wide(t) / 2, 47, IVORY[4]);
    frame(p, 0, 0, 40, 56, IVORY[4], IVORY[1]);
  }, false);
/** Rahmen der Abfahrtstafel; die Klappen darin dreht mechanics/bahnhof.ts */
const board = (): Pix =>
  draw(192, 72, (p) => {
    p.rect(0, 0, 192, 72, NERO[1]);
    p.rect(0, 0, 192, 15, BOTTLE[2]);
    write(p, 'ABFAHRT', 8, 4, IVORY[4]);
    write(p, 'RINGBAHN', 138, 4, HONEY[4]);
    wing(p, 96, 7, 5);
    for (let r = 0; r < 4; r++) for (let x = 6; x < 184; x += 10) {
      p.rect(x, 18 + r * 13, 9, 11, NERO[0]);
      p.rect(x, 23 + r * 13, 9, 1, NERO[3]);
    }
    frame(p, 0, 0, 192, 72, GOLD[5], GOLD[1]);
    frame(p, 2, 2, 188, 68, GOLD[2], GOLD[4]);
    p.rect(3, 15, 186, 1, GOLD[4]);
  }, false);

// ---------------------------------------------------------------- Was herumsteht

const machine = (): Pix =>
  draw(28, 56, (p) => {
    lacquer(p, BOTTLE, 3, 0, 4, 28, 50);
    p.rect(4, 0, 20, 5, GOLD[3]);
    p.rect(4, 0, 20, 1, GOLD[5]);
    frame(p, 0, 4, 28, 50, BOTTLE[5], BOTTLE[0]);
    p.rect(4, 9, 20, 9, PEARL[2]);
    write(p, 'TAX', 5, 10, SIGNAL[2]);
    for (let y = 21; y < 36; y += 5) for (let x = 4; x < 24; x += 7) {
      p.rect(x, y, 6, 4, HONEY[4]);
      p.set(x + 4, y + 1, SIGNAL[3]);
    }
    p.rect(7, 39, 14, 6, NERO[0]);
    p.rect(7, 45, 14, 2, GOLD[4]);
    p.rect(0, 51, 28, 5, GOLD[2]);
  });
const cart = (): Pix =>
  draw(64, 40, (p) => {
    p.rect(4, 26, 52, 4, MAPLE[2]);
    p.rect(4, 26, 52, 1, MAPLE[4]);
    p.rect(56, 6, 3, 24, IRON[3]);
    p.rect(52, 6, 10, 2, IRON[5]);
    for (const x of [14, 46]) {
      p.disc(x, 34, 5.5, 5.5, IRON[2]);
      p.disc(x, 34, 3, 3, GOLD[3]);
    }
    p.rect(8, 12, 20, 14, BURL[3]);
    frame(p, 8, 12, 20, 14, BURL[4], BURL[0]);
    p.rect(16, 10, 5, 2, GOLD[3]);
    p.rect(30, 16, 17, 10, OX[3]);
    frame(p, 30, 16, 17, 10, OX[4], OX[0]);
    p.rect(32, 7, 13, 9, BOTTLE[3]);
    frame(p, 32, 7, 13, 9, BOTTLE[5], BOTTLE[0]);
  });
const samovar = (): Pix =>
  draw(24, 34, (p) => {
    p.rect(9, 1, 6, 5, GOLD[3]);
    p.ball(12, 15, 9, 9, CHROME, 0.4);
    p.rect(5, 14, 14, 1, GOLD[4]);
    p.rect(9, 23, 6, 5, CHROME[2]);
    p.rect(5, 28, 14, 4, GOLD[2]);
    p.rect(5, 28, 14, 1, GOLD[5]);
    p.rect(20, 18, 3, 2, GOLD[4]);
  });
const morse = (): Pix =>
  draw(26, 16, (p) => {
    p.rect(1, 10, 24, 5, BURL[2]);
    p.rect(1, 10, 24, 1, BURL[4]);
    p.disc(7, 6, 4, 4, GOLD[3]);
    p.disc(7, 6, 1.6, 1.6, GOLD[1]);
    p.rect(12, 6, 11, 2, GOLD[5]);
    p.rect(20, 4, 3, 2, NERO[1]);
    p.rect(9, 8, 12, 1, IVORY[4]);
  });
const rack = (): Pix =>
  draw(30, 48, (p) => {
    p.rect(1, 0, 28, 48, BURL[1]);
    frame(p, 1, 0, 28, 48, BURL[4], BURL[0]);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) {
      const R = [HONEY, OX, BOTTLE, BLUE, IVORY][(x * 2 + y * 3) % 5];
      p.rect(3 + x * 9, 2 + y * 11, 7, 9, pick(R, 3));
      p.rect(4 + x * 9, 4 + y * 11, 5, 2, pick(R, 4));
      p.rect(3 + x * 9, 10 + y * 11, 7, 1, GOLD[3]);
    }
  });
const semaphore = (go: boolean): Pix =>
  draw(48, 96, (p) => {
    p.rect(20, 4, 4, 92, IVORY[3]);
    p.rect(20, 4, 1, 92, IVORY[4]);
    for (let y = 40; y < 90; y += 16) p.rect(20, y, 4, 8, SIGNAL[3]);
    const a = go ? -0.8 : 0;
    for (let k = 0; k < 24; k++) {
      const x = 23 + Math.cos(a) * k,
        y = 14 + Math.sin(a) * k;
      p.rect(x, y - 3, 2, 7, k > 18 && k < 21 ? IVORY[4] : SIGNAL[3]);
    }
    p.disc(14, 14, 5, 5, NERO[0]);
    p.disc(14, 14, 3.6, 3.6, go ? GREENN[1] : REDN[1]);
    p.disc(14, 14, 1.6, 1.6, go ? GREENN[2] : REDN[2]);
    p.rect(12, 92, 20, 4, IRON[2]);
  });
/** Der Stellhebel, zwei Rasten */
const lever = (on: boolean): Pix =>
  draw(40, 56, (p) => {
    p.rect(8, 44, 24, 12, IRON[2]);
    frame(p, 8, 44, 24, 12, GOLD[4], GOLD[1]);
    const a = on ? 0.62 : -0.62;
    p.capsule(20, 46, 20 + Math.sin(a) * 34, 46 - Math.cos(a) * 34, 2, 1.6, CHROME);
    p.disc(20 + Math.sin(a) * 36, 46 - Math.cos(a) * 36, 4, 4, SIGNAL[3]);
    p.disc(19 + Math.sin(a) * 36, 45 - Math.cos(a) * 36, 1.6, 1.6, SIGNAL[4]);
    p.disc(20, 46, 4, 4, GOLD[3]);
    p.rect(12, 50, 16, 3, on ? GREENN[1] : REDN[1]);
  });
const flask = (k: number): Pix =>
  draw(40, 48, (p) => {
    for (const m of [-1, 1]) {
      p.capsule(20 + m * 8, 22, 20 + m * 14, 8, 3, 2, [MERC[0], MERC[0], MERC[1], MERC[1]]);
      p.rect(19 + m * 14, 2, 3, 6, GOLD[4]);
    }
    p.capsule(20, 16, 20, 4, 3, 2, [MERC[0], MERC[1], MERC[1], MERC[2]]);
    p.disc(20, 27, 13, 13, MERC[0]);
    p.disc(20, 27, 11, 11, MERC[1]);
    p.disc(20 + (k ? 1 : -1), 28, 7, 8, MERC[2]);
    p.disc(20 + (k ? 2 : -2), 32, 3, 5, MERC[3]);
    p.rect(17, 39, 6, 6, GOLD[3]);
    p.rect(12, 44, 16, 3, NERO[3]);
  }, false);

// ---------------------------------------------------------------- Werkstatt

/** Rauchkammertür der alten Lok (drei Zellen breit, zwei hoch) */
const smokebox = (): Pix =>
  draw(96, 72, (p) => {
    p.rect(0, 52, 96, 10, SIGNAL[2]);
    p.rect(0, 52, 96, 1, SIGNAL[4]);
    for (const x of [14, 82]) {
      p.disc(x, 58, 9, 9, IRON[1]);
      p.disc(x, 58, 7.4, 7.4, IRON[4]);
      p.disc(x, 58, 3, 3, IRON[2]);
    }
    p.disc(48, 30, 30, 29, NERO[2]);
    p.disc(48, 30, 28, 27, GOLD[3]);
    p.disc(48, 30, 26.6, 25.6, NERO[1]);
    p.disc(48, 30, 22, 21, NERO[2]);
    for (let k = 0; k < 12; k++) p.disc(48 + Math.cos(k * 0.5236) * 24.4, 30 + Math.sin(k * 0.5236) * 23.4, 1, 1, GOLD[4]);
    p.rect(47, 14, 3, 32, IRON[4]);
    p.disc(48, 30, 4, 4, GOLD[3]);
    p.disc(48, 30, 2, 2, GOLD[5]);
    p.rect(30, 38, 36, 9, SIGNAL[1]);
    frame(p, 30, 38, 36, 9, GOLD[5], GOLD[2]);
    write(p, '1908', 37, 39, IVORY[4]);
    p.disc(48, 6, 6, 6, GOLD[3]);
    p.disc(48, 6, 4.4, 4.4, PEARL[3]);
    for (let k = 0; k < 10; k++) p.rect(18 + k * 6, 62 + (k & 1), 5, 9, SIGNAL[1]);
  }, false);
const chimney = (): Pix =>
  draw(28, 36, (p) => {
    p.rect(4, 0, 20, 5, GOLD[3]);
    p.rect(4, 0, 20, 1, GOLD[5]);
    for (let x = 0; x < 16; x++) p.rect(6 + x, 5, 1, 24, NERO[[1, 2, 3, 4, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 0, 0][x]]);
    p.rect(3, 29, 22, 7, NERO[2]);
    p.rect(3, 29, 22, 1, NERO[4]);
  });
const dome = (): Pix =>
  draw(28, 26, (p) => {
    p.ball(14, 12, 11, 11, GOLD, 0.4);
    p.rect(3, 14, 22, 9, GOLD[2]);
    p.rect(3, 14, 22, 1, GOLD[4]);
    p.rect(1, 22, 26, 3, GOLD[3]);
  });
const cab = (): Pix =>
  draw(96, 104, (p) => {
    p.rect(0, 10, 96, 94, BOTTLE[2]);
    p.rect(0, 0, 96, 10, NERO[2]);
    p.rect(0, 8, 96, 2, GOLD[4]);
    frame(p, 0, 10, 96, 94, BOTTLE[4], BOTTLE[0]);
    p.rect(8, 18, 80, 60, NERO[0]);
    p.disc(48, 50, 24, 24, NERO[2]);
    p.disc(48, 50, 22, 22, NERO[1]);
    p.rect(36, 56, 24, 14, BULB[0]);
    p.rect(39, 59, 18, 8, BULB[1]);
    p.rect(42, 61, 12, 4, BULB[2]);
    for (const [x, y] of [[26, 34], [48, 30], [70, 34]]) {
      p.disc(x, y, 6, 6, GOLD[4]);
      p.disc(x, y, 4.4, 4.4, IVORY[4]);
      p.line(x, y, x + 3, y - 2, SIGNAL[3]);
    }
    for (const x of [20, 74]) p.capsule(x, 74, x + 2, 46, 1, 1, CHROME);
    p.rect(0, 80, 96, 3, GOLD[4]);
    write(p, 'BR 3', 37, 88, GOLD[5]);
  }, false);
const hook = (): Pix =>
  draw(24, 96, (p) => {
    for (let y = 0; y < 66; y += 6) {
      p.disc(12, y + 3, 2.4, 3.4, IRON[4]);
      p.disc(12, y + 3, 1, 2, IRON[0]);
    }
    p.rect(4, 62, 16, 14, HONEY[3]);
    for (let y = 62; y < 76; y++) for (let x = 4; x < 20; x++) if ((x + y) % 8 < 4) p.set(x, y, NERO[1]);
    arc(p, 12, 84, 6, IRON[5], -2.4, 1.6);
    arc(p, 12, 84, 5, IRON[4], -2.4, 1.6);
    p.rect(11, 76, 3, 4, IRON[4]);
  });
const tools = (): Pix =>
  draw(96, 40, (p) => {
    p.rect(0, 0, 96, 40, MAPLE[1]);
    frame(p, 0, 0, 96, 40, MAPLE[3], MAPLE[0]);
    for (let k = 0; k < 6; k++) {
      const x = 8 + k * 9,
        h = 12 + k * 3;
      p.rect(x, 5, 3, h, CHROME[3]);
      p.rect(x, 5, 1, h, CHROME[5]);
      p.disc(x + 1, 5, 3, 3, CHROME[3]);
      p.disc(x + 1, 5, 1.2, 1.2, MAPLE[1]);
    }
    p.capsule(66, 32, 78, 10, 1.4, 1.4, [MAPLE[2], MAPLE[3], MAPLE[4]]);
    p.rect(72, 6, 14, 6, IRON[3]);
    arc(p, 87, 26, 6, SIGNAL[3], 0, 6.3);
    arc(p, 87, 26, 5, SIGNAL[4], 0, 6.3);
  }, false);

// ---------------------------------------------------------------- Im Zug

const curtain = (R: Col[]): Pix =>
  draw(12, 40, (p) => {
    for (let x = 0; x < 12; x++) for (let y = 0; y < 40; y++) if (x < 10 - Math.sin((y / 40) * Math.PI) * 4 + (y > 26 ? (y - 26) * 0.2 : 0)) p.set(x, y, pick(R, 3 + Math.sin(x * 1.3) * 1.4));
    p.rect(0, 24, 8, 2, GOLD[4]);
    p.rect(0, 0, 12, 2, GOLD[3]);
  }, false);
const setting = (): Pix =>
  draw(30, 18, (p) => {
    p.disc(11, 14, 8, 2.6, IVORY[4]);
    p.disc(11, 14, 5, 1.4, HONEY[4]);
    p.rect(22, 5, 5, 6, CHROME[4]);
    p.rect(23, 6, 3, 4, OX[4]);
    p.rect(24, 11, 1, 4, CHROME[4]);
    p.rect(22, 15, 5, 1, CHROME[3]);
    p.tri(3, 14, 7, 4, 11, 14, IVORY[4]);
  });
const trainModel = (k: number): Pix =>
  draw(16, 9, (p) => {
    p.rect(1, 2, 14, 4, k ? BLUE[3] : SIGNAL[3]);
    p.rect(1, 2, 14, 1, IVORY[4]);
    for (let x = 3; x < 14; x += 3) p.rect(x, 3, 2, 2, BULB[2]);
    if (!k) p.rect(12, 0, 2, 2, NERO[2]);
    for (const x of [3, 7, 11]) p.rect(x, 6, 2, 2, IRON[4]);
  });

// ---------------------------------------------------------------- Gleis 2: der Gegenzug

/** Triebkopf (Nase nach rechts) */
const expressHead = (): Pix =>
  draw(168, 92, (p) => {
    for (let y = 6; y < 80; y++) {
      const t = (y - 6) / 74;
      const nose = 164 - Math.pow(1 - Math.min(1, t * 1.25), 2.2) * 62 - (t > 0.86 ? (t - 0.86) * 60 : 0);
      for (let x = 0; x < nose; x++) {
        const c = t < 0.1 ? CHROME[3] : t < 0.42 ? OX[Math.min(4, 3 + (x > nose - 6 ? 1 : 0))] : t < 0.5 ? IVORY[4] : t < 0.82 ? OX[3] : OX[1];
        p.set(x, y, c);
      }
      if (nose > 2) p.set(nose - 1, y, OX[4]);
    }
    for (let k = 0; k < 4; k++) p.rect(0, 40 + k * 3, 150 - k * 6, 1, GOLD[4]);
    for (let y = 16; y < 32; y++) p.rect(104 + (y - 16) * 0.2, y, 18 + (y - 16) * 0.7, 1, y < 18 ? GOLD[4] : LIT[2]);
    for (let k = 0; k < 4; k++) {
      p.rect(10 + k * 22, 17, 16, 14, GOLD[3]);
      p.rect(11 + k * 22, 18, 14, 12, LIT[2]);
      p.rect(11 + k * 22, 18, 14, 3, LIT[3]);
    }
    p.disc(156, 56, 5, 5, GOLD[4]);
    p.disc(156, 56, 3.6, 3.6, PEARL[3]);
    for (const x of [20, 40, 100, 120]) {
      p.disc(x, 82, 8, 8, IRON[1]);
      p.disc(x, 82, 5.6, 5.6, IRON[4]);
      p.disc(x, 82, 2, 2, IRON[1]);
    }
    p.rect(0, 78, 140, 3, NERO[1]);
  }, false);
const expressCar = (): Pix =>
  draw(168, 92, (p) => {
    p.rect(1, 6, 166, 8, CHROME[3]);
    p.rect(1, 6, 166, 1, CHROME[5]);
    p.rect(1, 14, 166, 60, OX[3]);
    p.rect(1, 14, 166, 1, OX[4]);
    p.rect(1, 37, 166, 6, IVORY[4]);
    for (let k = 0; k < 3; k++) p.rect(1, 45 + k * 3, 166, 1, GOLD[4]);
    for (let k = 0; k < 7; k++) {
      p.rect(8 + k * 22, 17, 18, 17, GOLD[3]);
      p.rect(9 + k * 22, 18, 16, 15, LIT[k === 4 ? 1 : 2]);
      p.rect(9 + k * 22, 18, 16, 3, LIT[3]);
      if (k % 3 !== 1) {
        p.disc(15 + k * 22, 28, 3, 3, NERO[1]);
        p.rect(11 + k * 22, 30, 9, 3, NERO[1]);
      }
    }
    p.rect(0, 74, 168, 5, NERO[1]);
    for (const x of [22, 42, 126, 146]) {
      p.disc(x, 82, 8, 8, IRON[1]);
      p.disc(x, 82, 5.6, 5.6, IRON[4]);
      p.disc(x, 82, 2, 2, IRON[1]);
    }
    p.rect(0, 6, 1, 72, NERO[0]);
    p.rect(167, 6, 1, 72, NERO[0]);
  }, false);

// ---------------------------------------------------------------- Draußen: was am Zug vorbeizieht

/** Die Fassade des Turms, 4 × 6 Einheiten: Pfeiler, dazwischen zwei Fenster je Geschoss */
const facade = (seed: number): Pix =>
  draw(96, 144, (p) => {
    p.rect(0, 0, 96, 144, STONE[1]);
    const rng = mulberry32(seed);
    for (let y = 0; y < 144; y += 8) p.rect(0, y, 96, 1, STONE[0]);
    for (const x of [0, 48]) {
      p.rect(x, 0, 12, 144, STONE[2]);
      p.rect(x, 0, 2, 144, STONE[3]);
      p.rect(x + 10, 0, 2, 144, STONE[0]);
      p.rect(x + 5, 0, 2, 144, GOLD[1]);
    }
    for (let f = 0; f < 3; f++) for (const x of [15, 63]) {
      const y = 8 + f * 48;
      const lit = rng() < 0.66;
      p.rect(x, y, 30, 32, GOLD[1]);
      for (let k = 0; k < 2; k++) {
        p.rect(x + 1 + k * 15, y + 1, 13, 30, lit ? LIT[2] : PANE[1]);
        if (lit) {
          p.rect(x + 1 + k * 15, y + 1, 13, 7, LIT[3]);
          if (rng() < 0.5) p.rect(x + 3 + k * 15, y + 18, 9, 13, LIT[1]);
        } else for (let q = 0; q < 8; q++) p.set(x + 3 + k * 15 + q, y + 14 - q, PANE[2]);
      }
      p.rect(x, y + 36, 30, 8, STONE[2]);
      for (let k = 0; k < 6; k++) p.rect(x + 1 + k * 5, y + 38, 3, 4, GOLD[k & 1 ? 1 : 2]);
    }
  }, false);
const shutter = (): Pix =>
  draw(32, 32, (p) => {
    for (let y = 0; y < 32; y += 4) {
      p.rect(0, y, 32, 1, GOLD[4]);
      p.rect(0, y + 1, 32, 2, GOLD[2]);
      p.rect(0, y + 3, 32, 1, GOLD[0]);
    }
  }, false);
/** Häuserreihe, die sich nahtlos wiederholt; far: niedriger, dunstiger, nur Lichtpunkte */
const city = (far: boolean): Pix => {
  const W = 512,
    H = far ? 96 : 176;
  const rng = mulberry32(far ? 9931 : 9930);
  const S = far ? ['#141d38', '#1a2443'].map((c) => emi(c)) : ['#0b1020', '#10172b', '#161e36'].map((c) => emi(c));
  return draw(W, H, (p) => {
    let x = 0;
    while (x < W) {
      const w = Math.min(W - x, (far ? 10 : 24) + Math.floor(rng() * (far ? 18 : 34)));
      const h = Math.floor((far ? 24 : 40) + rng() * rng() * (far ? 68 : 130));
      const c = S[Math.floor(rng() * S.length)];
      const steps = 1 + Math.floor(rng() * 3);
      for (let k = 0; k < steps; k++) p.rect(x + k * 3, H - h - k * 6, w - k * 6, h + k * 6, c);
      if (!far && rng() < 0.4) p.rect(x + w / 2, H - h - 24, 1, 26, c);
      const g = far ? 3 : 5;
      for (let y = H - h + 3; y < H - 2; y += g) {
        const row = rng() < 0.1;
        for (let q = x + 2; q < x + w - 3; q += far ? 3 : 4) if (rng() < (row ? 0.9 : 0.24)) p.rect(q, y, far ? 1 : 2, far ? 1 : 3, LIT[rng() < 0.3 ? 2 : rng() < 0.5 ? 1 : 0]);
      }
      if (!far && rng() < 0.22 && w > 28) {
        // Leuchtreklame auf dem Dach
        const N = [REDN, GREENN, WARM][Math.floor(rng() * 3)];
        const word = ['BAR', 'HOTEL', 'KINO', 'RADIO'][Math.floor(rng() * 4)];
        if (wide(word) < w) write(p, word, x + (w - wide(word)) / 2, H - h + 4, N[1]);
      }
      x += w;
    }
  }, false);
};
const mast = (): Pix =>
  draw(40, 176, (p) => {
    for (const x of [16, 22]) {
      p.rect(x, 10, 2, 166, STEEL[2]);
      p.rect(x, 10, 1, 166, STEEL[4]);
    }
    for (let y = 12; y < 176; y += 8) {
      p.line(17, y, 22, y + 7, STEEL[3]);
      p.line(22, y, 17, y + 7, STEEL[2]);
    }
    p.rect(0, 22, 24, 2, STEEL[3]);
    p.line(2, 22, 18, 8, STEEL[3]);
    p.rect(1, 24, 3, 6, IVORY[3]);
    p.rect(26, 60, 10, 2, STEEL[4]);
    p.disc(34, 66, 5, 5, PEARL[2]);
    p.disc(34, 66, 3, 3, PEARL[3]);
  }, false);
/** Wandbild der Endstation: Sonnenaufgang über Wolken */
const sunrise = (): Pix =>
  draw(128, 96, (p) => {
    for (let y = 0; y < 96; y++) for (let x = 0; x < 128; x++) {
      const dx = x - 63.5,
        dy = 78 - y;
      const d = Math.hypot(dx, dy);
      const ray = Math.floor((Math.atan2(dy, dx) / Math.PI) * 22) & 1;
      p.set(x, y, d < 22 ? PEARL[d < 14 ? 3 : 2] : dy < 0 ? NAVY[1] : ray ? pick(GOLD, 4.6 - d / 34) : pick(NAVY, 2.6 - d / 60));
    }
    for (let k = 0; k < 9; k++) {
      p.disc(8 + k * 14, 84 + (k & 1) * 4, 12, 7, IVORY[k & 1 ? 3 : 4]);
      p.disc(4 + k * 15, 92, 13, 8, IVORY[2]);
    }
    p.rect(60, 22, 8, 58, NAVY[0]);
    p.rect(62, 10, 4, 14, NAVY[0]);
    p.rect(56, 40, 16, 40, NAVY[0]);
    for (let y = 26; y < 76; y += 5) p.rect(62, y, 4, 2, BULB[2]);
    frame(p, 0, 0, 128, 96, GOLD[5], GOLD[1]);
  }, false);

export function bahnhofSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {
    e3sperre: barrier(),
    e3wagen: carDoor(),
    e3abteil: vestibule(),
    e3tuer: steelGlass(),
    e3schuppen: shedDoor(),
    e3buero: officeDoor(),
    e3glas: pane(),
    e3schalter: ticketWindow(),
    e3kugel: globeLamp(),
    e3krone: chandelier(),
    e3laterne: lantern(),
    e3lampe: banker(),
    e3tischlampe: tableLamp(),
    e3bild: mural(),
    e3plan: timetable(),
    e3tafel: board(),
    e3automat: machine(),
    e3karre: cart(),
    e3samowar: samovar(),
    e3morse: morse(),
    e3prospekte: rack(),
    e3signal0: semaphore(false),
    e3signal1: semaphore(true),
    e3hebel0: lever(false),
    e3hebel1: lever(true),
    e3kolben0: flask(0),
    e3kolben1: flask(1),
    e3front: smokebox(),
    e3schlot: chimney(),
    e3dom: dome(),
    e3fuehrer: cab(),
    e3haken: hook(),
    e3werkzeug: tools(),
    e3gardine0: curtain(OX),
    e3gardine1: curtain(BOTTLE),
    e3gardine2: curtain(HONEY),
    e3gedeck: setting(),
    e3modell0: trainModel(0),
    e3modell1: trainModel(1),
    e3kopf: expressHead(),
    e3waggon: expressCar(),
    e3fassade0: facade(9921),
    e3fassade1: facade(9922),
    e3rollo: shutter(),
    e3stadt: city(false),
    e3ferne: city(true),
    e3mast: mast(),
    e3sonne: sunrise(),
    e3nbahn: neon('HOCHBAHNHOF', WARM.slice(1), 3),
    e3nbuffet: neon('BUFFET', REDN, 2),
    e3nauskunft: neon('AUSKUNFT', GREENN, 1),
    e3nende: neon('ENDSTATION', WARM.slice(1), 2),
  };
  for (let k = 0; k < 8; k++) {
    s['e3uhr' + k] = fourClock(k * 1.5);
    s['e3wanduhr' + k] = wallClock(k * 1.5);
  }
  for (let k = 0; k < 4; k++) s['e3reklame' + k] = poster(k);
  for (const [id, text, arrow] of [
    ['sperre', 'ZU DEN GLEISEN'],
    ['halle', 'SCHALTERHALLE'],
    ['buffet', 'BUFFET'],
    ['reise', 'REISEBÜRO'],
    ['telegraf', 'TELEGRAFENAMT'],
    ['direktion', 'BETRIEBSDIREKTION'],
    ['warte1', 'WARTESAAL 1. KLASSE'],
    ['warte3', 'WARTESAAL 3. KLASSE'],
    ['wc', 'WASCHRAUM'],
    ['gepaeck', 'GEPÄCK'],
    ['fund', 'FUNDBÜRO'],
    ['faecher', 'SCHLIESSFÄCHER'],
    ['werk', 'WERKSTATT'],
    ['umformer', 'UMFORMERWERK'],
    ['stellwerk', 'STELLWERK'],
    ['gleis1', 'GLEIS 1'],
    ['gleis2', 'GLEIS 2'],
    ['zugw', 'GLEIS 1', '<'],
    ['zugo', 'GLEIS 1', '>'],
    ['kasse', 'FAHRKARTEN'],
    ['aufzug', 'AUFZUG'],
    ['ring', 'RINGBAHN'],
  ]) s['e3s' + id] = sign(text, arrow);
  return s;
}

