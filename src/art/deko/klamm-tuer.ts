// Die Steintüren der Nebelklamm in voller Feinheit: ein Flügel und die Rune, die auf der Fuge sitzt.
import { emi, Pix, ramp } from '../../gfx/pix';
import { bruch, Meissel, rauschen } from '../tiles/fein/meissel';
import { cell, cloud, type Deko } from './werkzeug';

const STEIN = ramp('#15131c', '#262433', '#3b384d', '#555169', '#74708a', '#9a96ae');
const EISEN = ramp('#0b0a0f', '#17161e', '#272631', '#3c3b49', '#59586e', '#7c7b92');
const ROST = ramp('#0e0706', '#1d0e0a', '#331a12', '#4d291b', '#693c28', '#84553c');
const MOOS = ramp('#0c2017', '#143421', '#205030', '#357341', '#5f9f58');

/**
 * Türflügel, eine Zelle breit und zwei hoch: drei stehende Platten, von zwei Eisenbändern gehalten. Rechts (x = 63) ist die Fuge zur anderen
 * Hälfte – dort sitzt die halbe Mulde, in der die Rune glüht (das Spiel spiegelt den zweiten Flügel und legt die Rune darüber)
 */
function fluegel(): Pix {
  const W = 64,
    H = 128;
  const m = new Meissel([STEIN, EISEN, ROST], W, H);
  const korn = rauschen(4712, 24),
    fleck = rauschen(4713, 6),
    rost = rauschen(4714, 9),
    zack = rauschen(4715, 16),
    flach = bruch(4716, 7);
  const eisen = (i: number, x: number, y: number, h: number, ton = 0): void => {
    m.h[i] = h - (korn(x, y) > 0.86 ? 0.8 : 0);
    m.stoff[i] = rost(x, y) * 0.68 + korn(x, y) * 0.32 > 0.6 ? 2 : 1;
    m.ton[i] = ton;
  };
  const R = [0, 21.6, 43, 64.6];
  m.alle((x, y, i) => {
    const k = x < R[1] ? 0 : x < R[2] ? 1 : 2,
      e = Math.min(x - R[k], R[k + 1] - x) + (zack(x, y) - 0.5) * 1.6;
    // die Platte: gefast, in der Mitte noch roh; an den Kanten bestoßen
    const scharte = zack(y, x) > 0.8 && e < 4 ? 1.8 : 0;
    m.h[i] = e < 0.8 ? 0 : (e < 3.4 ? 1.6 + (e - 0.8) * 0.75 : 3.6 + flach(x, y) * 0.34) - scharte - (korn(x, y) > 0.86 ? 1 : 0);
    m.ton[i] = (cell(k, 0, 0, 4717) - 0.5) * 0.9 + (fleck(x, y) > 0.64 ? 0.4 : fleck(x, y) < 0.36 ? -0.5 : 0) - Math.max(0, (y - 100) / 28) * 0.9;
    // Rahmen oben und unten
    if (y < 6) (m.h[i] = [4.4, 5.6, 5.4, 4, 2, 0.8][Math.floor(y)]), (m.ton[i] = 0.4);
    if (y > 122) (m.h[i] = [0.6, 2.4, 3.4, 3.2, 2.4, 1][Math.floor(y - 122)]), (m.ton[i] = -0.6);
  });
  m.riss(12, 32, 1.4, 34, 4718, { ast: 0.12 });
  m.riss(33, 76, 1.7, 26, 4719);
  m.riss(56, 100, 2, 20, 4720);
  // jemand wollte hinaus: Kratzer von Fingernägeln, immer wieder an derselben Stelle
  for (let k = 0; k < 9; k++) {
    const x = 8 + (k % 4) * 3 + (k > 3 ? 12 : 0) + cell(k, 0, 0, 4721) * 2,
      y = 60 + cell(k, 1, 0, 4721) * 12;
    m.kerbe(x, y, x - 2 + cell(k, 2, 0, 4721) * 3, y + 12 + cell(k, 3, 0, 4721) * 9, 0.9, -1.7);
  }
  // die halbe Mulde an der Fuge: ein Kranz mit Kerben, dahinter ist sie tief
  m.feld(36, 34, 28, 58, (x, y, i) => {
    const X = x - 64,
      Y = y - 62.5,
      d = Math.hypot(X, Y) + (korn(x, y) - 0.5) * 0.5;
    if (d > 26.4) return;
    const a = (Math.atan2(Y, X) / Math.PI) * 14,
      kerbe = Math.abs(a - Math.round(a)) < 0.12;
    if (d > 20) (m.h[i] = 3 + Math.sin(((d - 20) / 6.4) * Math.PI) * 3 - (kerbe && d < 25 ? 2.2 : 0)), (m.ton[i] = 0.3);
    else if (d > 18.4) (m.h[i] = 0.4), (m.ton[i] = -0.8);
    else (m.h[i] = 0.9 + flach(x, y) * 0.12 + (Math.abs(d - 14.6) < 0.7 ? 1 : 0)), (m.ton[i] = -1);
  });
  // Eisenbänder: zur Fuge hin laufen sie in eine Spitze mit zwei Haken aus
  for (const y0 of [18, 100]) {
    m.feld(0, y0 + 9, 60, 14, (x, y, i) => void (m.stoff[i] === 0 && y < 120 && cloud(x / 1.3, y / 30, 0, 4722) > 0.55 + (y - y0 - 9) * 0.018 && ((m.stoff[i] = 2), (m.ton[i] = -1))));
    m.feld(0, y0 - 5, 64, 20, (x, y, i) => {
      const v = Math.abs(y - y0 - 4.5),
        spitz = x < 50 ? 4.6 : 4.6 * (1 - (x - 50) / 13),
        haken = Math.abs(Math.hypot(x - 50, v - 5) - 3) < 1 && v > 3.4 && x > 48.4;
      if (v > spitz && !haken) return;
      const niete = Math.min(...[6, 16.6, 27.2, 37.8, 47].map((nx) => Math.hypot(x - nx, y - y0 - 4.5)));
      eisen(i, x, y, haken ? 5.2 : 6 - Math.max(0, v - 3) * 1.1 + (niete < 2.6 ? Math.sqrt(6.8 - niete * niete) * 0.9 : niete < 3.4 ? -1 : 0), niete < 2.6 ? 0.5 : 0.1);
    });
  }
  const o = m.bild({ base: 2.45, ref: 3 });
  // die Fuge
  for (let y = 0; y < H; y++) o.set(63, y, STEIN[0]);
  // Moos am Fuß und in den Fugen
  m.alle((x, y, i) => {
    const v = cloud(x / 5, y / 5, 0, 4723) * 0.6 + korn(x, y) * 0.4 + (m.h[i] < 1 ? 0.12 : 0) + Math.max(0, (y - 96) / 32) * 0.34;
    if (m.stoff[i] === 0 && y > 40 && v > 0.8) o.set(x, y, MOOS[Math.min(4, Math.floor((v - 0.8) * 14 + (korn(x, y + 1) > 0.6 ? 1 : 0)))]);
  });
  return o;
}

/** Die Rune der Tür: weiß – das Spiel färbt sie und lässt sie glühen. Spiegelgleich, sie liegt auf der Fuge. Zu den Rändern hin wird sie matter */
function rune(): Pix {
  const p = new Pix(32, 32);
  const W = ['#4a4a4a', '#9a9a9a', '#ffffff'].map((c) => emi(c));
  // ein Auge in einer Raute, darunter Dorn und Querbalken
  const Z: [number, number, number, number, number][] = [
    [0, 1.6, 12.6, 13, 1.7],
    [12.6, 13, 1.6, 23.6, 1.7],
    [0, 21.6, 0, 31, 1.6],
    [0, 29.4, 6, 28.8, 1.4],
    [6, 28.8, 11.6, 26.2, 1.2],
    [0, 4.6, 0, 7.4, 1.2],
  ];
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const X = Math.abs(x + 0.5 - 16),
      Y = y + 0.5;
    let k = 0;
    for (const [ax, ay, bx, by, r] of Z) {
      const dx = bx - ax,
        dy = by - ay,
        t = Math.max(0, Math.min(1, ((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy)));
      k = Math.max(k, 1 - Math.hypot(X - ax - dx * t, Y - ay - dy * t) / r);
    }
    // die Pupille ist ein Schlitz
    const auge = 1 - Math.hypot(X / 4.4, (Y - 13) / 5.6);
    if (X > 0.9 || Math.abs(Y - 13) > 4) k = Math.max(k, auge * 1.5);
    if (k > 0.02) p.set(x, y, W[k > 0.42 ? 2 : k > 0.2 ? 1 : 0]);
  }
  return p;
}

export const klammTuer: Deko = { kl_tuer: fluegel, kl_tuerrune: rune };
