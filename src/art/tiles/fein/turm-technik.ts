// Corvin Tower, die Technik: der Heizungskeller im fünfzehnten Stock (Graugrün, Rost, Glut hinter Ofentüren) und der alte Großrechner (Schwarz,
// Elfenbein, grüner und bernsteinfarbener Phosphor).
import { emi, hex, Pix, ramp } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { POLISHED, T, WET } from '../ids';
import { fahnen, flaeche, lache, platte, schwall, ton } from './buero-werk';
import { spiegel } from './krypta-boeden';
import { rauschen } from './meissel';
import type { Fein } from './werk';

const BETON = ramp('#141614', '#23262a', '#363a3c', '#4c5150', '#656a66', '#838880');
const ESTRICH = ramp('#101214', '#1b1e22', '#292d32', '#3a3f45', '#4e545b', '#666d74');
const GRUEN = ramp('#0c1612', '#16261f', '#22392f', '#314f42', '#446a59', '#618a76');
const ROST = ramp('#170a06', '#2e150b', '#4c2412', '#70391b', '#94532a', '#b9763f');
const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const KUPFER = ramp('#220f08', '#432012', '#6d361e', '#96502e', '#bf7445', '#e4a473');
const GELB = ramp('#2e2206', '#56400b', '#866413', '#b58a1e', '#dcb23a', '#f6da7a');
const KNOCHEN = ramp('#2a2822', '#48453a', '#6c6858', '#928d79', '#b6b19b', '#d8d4c0');
const NACHT = ramp('#040607', '#090d0f', '#10171a', '#1a2428', '#273438', '#3b4b50');
const SCHWARZ = hex('#050608');

// ---------------------------------------------------------------- Technikraum

/** Gitterrost über dem Schacht; tief unten glimmt es */
const rost = (): Pix => {
  const k = rauschen(1001, 6);
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const steg = x % 8 < 2 || y % 16 < 2;
    p.set(x, y, steg ? STAHL[x % 8 === 0 || y % 16 === 0 ? 4 : 2] : k(x, y) > 0.62 ? hex('#5a2c0c') : k(x, y) > 0.5 ? hex('#241208') : SCHWARZ);
  }
  return p;
};
/** Estrich, in Felder geschnitten, vom grünen Anstrich nur noch Reste; `art` 1: es steht Wasser, 2: gelbe Kante */
function anstrich(art: 0 | 1 | 2): Pix {
  const a = rauschen(1011, 4),
    b = rauschen(1012, 22);
  const p = flaeche(ESTRICH, (x, y) => 0.44 + (b(x, y) - 0.5) * 0.14 + (a(x, y) - 0.5) * 0.2 - (x === 0 || y === 0 ? 0.22 : 0));
  // (was vom Anstrich noch haftet)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (b(x + 7, y + 3) + a(x, y) * 0.5 > 1.16) p.set(x, y, ton(GRUEN, 0.42, x, y));
  if (art === 2) for (let y = 0; y < 64; y++) for (let x = 24; x < 40; x++) if (b(x, y) > 0.24) p.set(x, y, (x + y) % 32 < 16 ? GELB[3] : SCHWARZ);
  if (art === 1) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (a(x + 40, y + 11) > 0.43) {
    const i = (y * 64 + x) * 4;
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * (c === 2 ? 0.62 : 0.44));
    p.d[i + 3] = WET;
  }
  return p;
}
const rohr = (p: Pix, y: number, h: number, R: readonly number[], flansch: number): void => {
  for (let j = 0; j < h; j++) for (let x = 0; x < 64; x++) {
    const t = Math.sin(((j + 0.7) / h) * Math.PI) * 0.8 - (j / h) * 0.3 + 0.1;
    const f = x % 32 >= flansch && x % 32 < flansch + 5;
    p.set(x, y + j + (f ? 0 : 0), R[clamp(Math.floor((t + (f ? 0.16 : 0)) * R.length), 0, R.length - 1)]);
  }
  for (let x = flansch; x < 64; x += 32) p.rect(x, y - 1, 5, h + 2, 0), p.rect(x, y - 1, 5, h + 2, R[2]), p.rect(x, y - 1, 5, 1, R[R.length - 1]), p.rect(x, y + (h >> 1), 5, 2, R[4]);
  p.rect(0, y + h, 64, 1, SCHWARZ);
};
/** Wand: unten grüner Sockel, darüber Beton; `art` 1: Rohre quer, 2: Rohre und ein Handrad, 3: Blut */
function kellerwand(art: 0 | 1 | 2 | 3): Pix {
  const a = rauschen(1021, 4),
    b = rauschen(1022, 22);
  const p = flaeche(BETON, (x, y) => 0.48 + (a(x, y) - 0.5) * 0.3 + (b(x, y) - 0.5) * 0.14 - (y % 32 === 0 ? 0.14 : 0));
  if (art === 0 || art === 3) {
    for (let y = 18; y < 64; y++) for (let x = 0; x < 64; x++) p.set(x, y, ton(GRUEN, 0.48 + (b(x, y) - 0.5) * 0.14 + (y === 18 ? 0.3 : 0), x, y));
    p.rect(0, 15, 64, 2, GELB[3]);
  } else {
    rohr(p, 6, 12, KUPFER, 12), rohr(p, 24, 9, STAHL, 20), rohr(p, 40, 15, GRUEN, 6);
    if (art === 2) {
      for (let k = 0; k < 90; k++) p.rect(32 + Math.cos((k / 90) * 6.283) * 11, 28 + Math.sin((k / 90) * 6.283) * 11, 3, 3, GELB[k < 60 && k > 30 ? 2 : 4]);
      for (let k = 0; k < 4; k++) p.capsule(33, 29, 33 + Math.cos(k * 1.57 + 0.5) * 10, 29 + Math.sin(k * 1.57 + 0.5) * 10, 1.4, 1.4, GELB);
      p.ball(33, 29, 3, 3, STAHL);
    }
  }
  fahnen(p, 1025 + art, 0.34);
  if (art === 3) schwall(p, 30, 22, 13, 1029);
  return p;
}
/** Heizkessel, drei Schritt hoch: unten die Ofentür mit Glut, in der Mitte die Uhren, oben der Dom */
const kesselteile = ((): ((n: number) => Pix) => {
  let g: Pix | null = null;
  const male = (): Pix => {
    const p = new Pix(64, 192);
    const k = rauschen(1031, 20),
      a = rauschen(1032, 4);
    for (let y = 0; y < 192; y++) for (let x = 0; x < 64; x++) {
      const r = (x - 31.5) / 32;
      const fuge = y % 48 < 2;
      p.set(x, y, ton(ROST, 0.62 - r * 0.36 - r * r * 0.34 + (k(x, y & 63) - 0.5) * 0.2 + (a(x, y & 63) - 0.5) * 0.3 - (fuge ? 0.3 : 0), x, y));
    }
    for (let y = 5; y < 192; y += 48) for (let x = 5; x < 64; x += 9) p.disc(x, y, 1.6, 1.6, ROST[5]), p.set(x + 1, y + 1, ROST[0]);
    // oben: das Abgasrohr und ein Band aus Messing
    rohrquer(p);
    // die Uhren
    for (const [x, y, w] of [[19, 82, 0.6], [45, 82, -2.4]]) {
      p.disc(x, y, 9, 9, KUPFER[1]), p.disc(x, y, 8, 8, KNOCHEN[5]), p.disc(x, y, 7, 7, emi('#d8cfa0'));
      for (let i = 0; i < 9; i++) p.set(x + Math.cos(i * 0.6 + 2.6) * 6, y + Math.sin(i * 0.6 + 2.6) * 6, SCHWARZ);
      p.line(x, y, x + Math.cos(w) * 6, y + Math.sin(w) * 6, hex('#8a1a10'));
    }
    p.rect(10, 102, 44, 14, STAHL[1]);
    for (let i = 0; i < 5; i++) p.disc(16 + i * 8, 109, 2.4, 2.4, emi(i === 1 || i === 4 ? '#ffb02a' : '#37c878'));
    // die Ofentür: Gusseisen, hinter den Schlitzen Glut; darin liegt etwas, das kein Koks ist
    platte(p, 6, 132, 52, 50, STAHL, 0.3, k), platte(p, 11, 137, 42, 40, STAHL, 0.44, k);
    for (let j = 0; j < 4; j++) for (let x = 15; x < 49; x++) for (let y = 0; y < 5; y++) {
      const t = k(x * 2, j * 9 + y) + (y === 4 ? -0.2 : 0);
      p.set(x, 142 + j * 8 + y, emi(t > 0.62 ? '#ffe08a' : t > 0.42 ? '#ff9a2a' : '#c8501a'));
    }
    p.ball(32, 160, 6, 6, [SCHWARZ]), p.rect(29, 158, 2, 3, emi('#ffb040')), p.rect(34, 158, 2, 3, emi('#ffb040'));
    platte(p, 50, 150, 6, 16, GELB, 0.5);
    p.rect(0, 186, 64, 6, STAHL[1]);
    return p;
  };
  return (n) => {
    g ??= male();
    const o = new Pix(64, 64);
    o.d.set(g.d.subarray(n * 64 * 64 * 4, (n + 1) * 64 * 64 * 4));
    return o;
  };
})();
function rohrquer(p: Pix): void {
  for (let y = 14; y < 40; y++) for (let x = 0; x < 64; x++) p.set(x, y, ton(KUPFER, Math.sin(((y - 14) / 26) * Math.PI) * 0.72 + 0.12 - ((y - 14) / 26) * 0.2 - (x % 21 < 2 ? 0.2 : 0), x, y));
}
/** Pumpe: Motor auf einem Sockel */
const pumpe = (oben: boolean): Pix => {
  const k = rauschen(1041, 22);
  if (oben) {
    const p = flaeche(GRUEN, (x, y) => 0.5 + (x % 6 < 2 ? -0.26 : 0.1) + (k(x, y) - 0.5) * 0.14);
    platte(p, 20, 20, 24, 24, KUPFER, 0.6, k), p.ball(32, 32, 7, 7, STAHL);
    return p;
  }
  const p = flaeche(GRUEN, (x, y) => 0.56 - (y / 64) * 0.24 + (x % 6 < 2 && y > 8 && y < 44 ? -0.28 : 0.06) + (k(x, y) - 0.5) * 0.14);
  platte(p, 0, 46, 64, 18, BETON, 0.5, k);
  for (let x = 0; x < 64; x++) for (let y = 50; y < 56; y++) p.set(x, y, (x + y) % 16 < 8 ? GELB[3] : SCHWARZ);
  p.disc(46, 26, 11, 11, STAHL[1]), p.disc(46, 26, 9, 9, STAHL[4]), p.disc(46, 26, 4, 4, KUPFER[4]), p.disc(10, 12, 2.6, 2.6, emi('#37c878'));
  return p;
};
/** Transformator: Kühlrippen, Isolatoren, Warnschild */
const trafo = (oben: boolean): Pix => {
  const k = rauschen(1051, 22);
  const p = flaeche(STAHL, (x, y) => (x % 8 < 5 ? 0.62 - (x % 8) * 0.07 : 0.08) + (k(x, y) - 0.5) * 0.12);
  if (oben) {
    for (const x of [14, 32, 50]) for (let j = 0; j < 5; j++) p.ball(x, 52 - j * 9, 7 - (j & 1) * 2, 4, KUPFER);
    p.rect(0, 58, 64, 6, STAHL[2]), p.rect(0, 58, 64, 1, STAHL[5]);
    return p;
  }
  p.tri(18, 46, 46, 46, 32, 20, GELB[4]), p.tri(21, 44, 43, 44, 32, 24, SCHWARZ), p.tri(24, 43, 40, 43, 32, 28, GELB[4]);
  p.rect(32, 30, 3, 6, SCHWARZ), p.rect(30, 35, 3, 6, SCHWARZ);
  return p;
};
/** Schaltkasten, zwei Schritt hoch: Hebel, Zeiger, Lampen – hinter dem Blech knistert es */
const kastenteile = ((): ((n: number) => Pix) => {
  let g: Pix | null = null;
  return (n) => {
    g ??= schaltkasten();
    const o = new Pix(64, 64);
    o.d.set(g.d.subarray(n * 64 * 64 * 4, (n + 1) * 64 * 64 * 4));
    return o;
  };
})();
export function schaltkasten(): Pix {
  const p = new Pix(64, 128);
  const k = rauschen(1061, 22);
  platte(p, 0, 0, 64, 128, STAHL, 0.4, k), platte(p, 4, 4, 56, 54, STAHL, 0.56, k), platte(p, 4, 62, 56, 60, STAHL, 0.5, k);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) p.disc(13 + i * 13, 13 + j * 10, 3, 3, emi(['#4fe0ff', '#37c878', '#ffb02a', '#4fe0ff', '#4fe0ff', '#4fe0ff', '#37c878', '#ffb02a'][j * 4 + i]));
  for (let i = 0; i < 4; i++) p.rect(9 + i * 13, 32, 8, 20, SCHWARZ), p.rect(11 + i * 13, i & 1 ? 42 : 34, 4, 8, KNOCHEN[4]);
  // ein Fenster, dahinter springt der Funke
  p.rect(12, 70, 40, 30, SCHWARZ);
  let y = 84;
  for (let x = 13; x < 51; x++) {
    y = clamp(y + ((x * 7) % 5) - 2, 73, 96);
    p.rect(x, y, 1, 3, emi('#d8fbff')), p.set(x, y - 1, emi('#3aa8e8')), p.set(x, y + 3, emi('#3aa8e8'));
  }
  p.rect(12, 70, 40, 1, STAHL[6]);
  for (let x = 6; x < 58; x++) for (let v = 108; v < 116; v++) p.set(x, v, (x + v) % 16 < 8 ? GELB[3] : SCHWARZ);
  return p;
}
const kanaele = (): Pix => {
  const k = rauschen(1071, 20);
  const p = flaeche(BETON, (x, y) => 0.14 + (k(x, y) - 0.5) * 0.12);
  for (let y = 0; y < 64; y++) for (let x = 6; x < 34; x++) p.set(x, y, ton(STAHL, (x === 6 ? 0.9 : x === 33 ? 0.1 : 0.5) + (k(x, y) - 0.5) * 0.14 - (y % 32 < 2 ? 0.3 : 0), x, y));
  for (let y = 0; y < 64; y++) for (let x = 42; x < 52; x++) p.set(x, y, ton(KUPFER, Math.sin(((x - 41) / 11) * Math.PI) * 0.8, x, y));
  return p;
};

// ---------------------------------------------------------------- Großrechner

/** Doppelboden: schwarze Platten, in den Fugen läuft grünes Licht; `offen`: eine fehlt, darunter die Kabel */
function doppelboden(offen: boolean): Pix {
  const k = rauschen(1101, 26);
  const p = flaeche(NACHT, (x, y) => 0.44 + (k(x, y) - 0.5) * 0.16);
  for (let i = 0; i < 64; i++) for (const o of [0, 32]) {
    p.set(i, o, SCHWARZ), p.set(o, i, SCHWARZ), p.set(i, o + 1, NACHT[5]), p.set(o + 1, i, NACHT[5]);
  }
  for (let i = 0; i < 64; i++) if (i % 8 < 5) p.set(i, 0, emi('#1d8a54')), p.set(0, i, emi('#1d8a54'));
  for (let y = 6; y < 64; y += 5) for (let x = 6; x < 64; x += 5) if (x % 32 > 4 && y % 32 > 4) p.set(x, y, SCHWARZ);
  if (!offen) return spiegel(p, POLISHED);
  p.rect(4, 4, 56, 56, SCHWARZ);
  for (let i = 0; i < 9; i++) for (let t = 0; t < 56; t++) {
    const v = 8 + i * 6 + Math.sin(t * 0.13 + i * 2) * 5;
    if (v > 4 && v < 58) p.rect(4 + t, v, 1, 2, [KNOCHEN[3], hex('#1c5a6a'), hex('#8a5a18'), hex('#1d6a44')][i % 4]);
  }
  for (const [x, y] of [[20, 20], [44, 38], [30, 50]]) p.disc(x, y, 1.6, 1.6, emi('#4affa0'));
  return p;
}
/** Wand: gelochte Paneele, Elfenbein über Schwarz; Krone: eine Reihe Lämpchen */
function paneel(art: 0 | 1 | 2 | 3): Pix {
  const k = rauschen(1111, 24);
  const p = flaeche(KNOCHEN, () => 0.1);
  for (const x of [0, 32]) platte(p, x, 0, 31, 63, art === 0 || art === 3 ? NACHT : KNOCHEN, art === 0 || art === 3 ? 0.56 : 0.5, k);
  for (let y = 6; y < 58; y += 4) for (let x = 5; x < 64; x += 4) if (x % 32 > 3 && x % 32 < 28) p.set(x, y, art === 0 || art === 3 ? SCHWARZ : KNOCHEN[0]);
  if (art === 0 || art === 3) p.rect(0, 2, 64, 3, KNOCHEN[3]), p.rect(0, 58, 64, 6, SCHWARZ), p.rect(0, 57, 64, 1, emi('#1f9a5c'));
  if (art === 2) {
    p.rect(0, 20, 64, 24, SCHWARZ);
    const rng = mulberry32(1113);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) if (rng() < 0.72) p.rect(3 + i * 6, 23 + j * 7, 4, 4, emi(rng() < 0.7 ? '#2ec878' : rng() < 0.6 ? '#ffb02a' : '#e8fff0'));
  }
  fahnen(p, 1115 + art, 0.24);
  if (art === 3) schwall(p, 34, 20, 12, 1119);
  return p;
}
/** Bandlaufwerk, zwei Schritt hoch: zwei Spulen hinter Glas; was aufgewickelt ist, ist kein Magnetband mehr */
const bandteile = ((): ((n: number) => Pix) => {
  let g: Pix | null = null;
  const male = (): Pix => {
    const p = new Pix(64, 128);
    const k = rauschen(1121, 24);
    platte(p, 0, 0, 64, 128, KNOCHEN, 0.56, k);
    p.rect(5, 5, 54, 74, SCHWARZ), platte(p, 7, 7, 50, 70, NACHT, 0.5, k);
    for (const [x, y, r] of [[22, 25, 13], [42, 56, 14]]) {
      p.disc(x, y, r, r, STAHL[5]), p.disc(x, y, r - 1.4, r - 1.4, ROST[1]);
      for (let w = 0; w < 200; w++) p.set(x + Math.cos(w) * (6 + (w % 7)), y + Math.sin(w) * (6 + (w % 7)), ROST[2 + (w % 2)]);
      p.disc(x, y, 5, 5, STAHL[6]);
      for (let i = 0; i < 3; i++) p.disc(x + Math.cos(i * 2.1) * 3, y + Math.sin(i * 2.1) * 3, 1.2, 1.2, SCHWARZ);
    }
    p.line(34, 20, 50, 42, ROST[3]), p.line(30, 36, 30, 60, ROST[3]);
    for (let y = 8; y < 76; y++) p.set(10 + (y >> 3), y, NACHT[5]);
    p.rect(8, 86, 48, 12, SCHWARZ);
    for (let i = 0; i < 7; i++) p.rect(11 + i * 6, 89, 4, 6, emi(i % 3 === 0 ? '#ffb02a' : '#2ec878'));
    platte(p, 8, 103, 48, 17, KNOCHEN, 0.42, k), p.rect(26, 110, 12, 3, STAHL[2]);
    lache(p, 50, 118, 6, 1123);
    return p;
  };
  return (n) => {
    g ??= male();
    const o = new Pix(64, 64);
    o.d.set(g.d.subarray(n * 64 * 64 * 4, (n + 1) * 64 * 64 * 4));
    return o;
  };
})();
/** Konsole: schräge Platte voller Tasten, ein kleiner Schirm, der fragt */
const konsole = (oben: boolean): Pix => {
  const k = rauschen(1131, 24),
    rng = mulberry32(1132);
  const p = new Pix(64, 64);
  platte(p, 0, 0, 64, 64, KNOCHEN, oben ? 0.5 : 0.4, k);
  if (!oben) {
    platte(p, 4, 8, 26, 44, NACHT, 0.5, k), platte(p, 34, 8, 26, 44, NACHT, 0.5, k);
    for (let y = 14; y < 48; y += 4) p.rect(8, y, 18, 1, SCHWARZ), p.rect(38, y, 18, 1, SCHWARZ);
    p.rect(0, 57, 64, 1, emi('#1f9a5c'));
    return p;
  }
  p.rect(5, 5, 24, 18, SCHWARZ), p.rect(7, 7, 20, 14, emi('#0c4a2c'));
  for (const [y, w] of [[9, 14], [12, 9], [15, 16]]) p.rect(9, y, w, 1, emi('#7affb0'));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) p.rect(34 + i * 6, 6 + j * 6, 4, 4, emi(rng() < 0.5 ? '#2ec878' : rng() < 0.5 ? '#ffb02a' : '#245a48'));
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) platte(p, 5 + i * 6, 32 + j * 7, 5, 5, KNOCHEN, 0.82);
  lache(p, 46, 44, 12, 1134);
  return p;
};
/** Der Kern: eine Säule aus Glas und Drähten, darin Ringe aus Speicher, und in der Mitte etwas, das früher gedacht hat (k = 0..2, von unten) */
function kern(k: number): Pix {
  const n = rauschen(1141 + k, 6),
    rng = mulberry32(1145 + k);
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const r = Math.abs(x - 31.5) / 32;
    p.set(x, y, r > 0.93 ? STAHL[x < 32 ? 5 : 2] : n(x, y) > 0.62 ? hex('#0c3a28') : hex('#061a14'));
  }
  for (let y = 4; y < 64; y += 10) for (let x = 3; x < 61; x++) p.set(x, y, STAHL[3]), p.set(x, y + 1, STAHL[1]);
  for (let i = 0; i < 90; i++) {
    const x = 5 + Math.floor(rng() * 27) * 2,
      y = 7 + Math.floor(rng() * 6) * 10 + Math.floor(rng() * 3) * 2;
    p.rect(x, y, 1, 1, emi(rng() < 0.7 ? '#36e890' : '#ffc040'));
  }
  if (k === 1) {
    // ein Gehirn, so groß wie eine Kiste, in seiner Klammer
    p.ball(32, 30, 17, 14, KNOCHEN);
    for (let a = 0; a < 7; a++) for (let t = 0; t < 30; t++) {
      const x = 18 + t,
        y = 20 + a * 3.4 + Math.sin(t * 0.6 + a * 1.7) * 2.4;
      if (Math.hypot((x - 32) / 16, (y - 30) / 13) < 1) p.set(x, y, KNOCHEN[1]);
    }
    for (const x of [17, 26, 38, 47]) p.rect(x, 0, 1, 20 + Math.abs(x - 32) * 0.4, KUPFER[4]), p.disc(x, 20 + Math.abs(x - 32) * 0.4, 2, 2, emi('#8affc0'));
  }
  return p;
}
const kassetten = (): Pix => {
  const k = rauschen(1151, 20);
  const p = flaeche(NACHT, (x, y) => (x % 16 < 2 || y % 16 < 2 ? 0.66 : 0.24 + (k(x, y) - 0.5) * 0.1));
  for (const [x, y] of [[8, 8], [40, 40]]) p.disc(x, y, 2.4, 2.4, emi('#5ae8a0'));
  return p;
};

export const turmTechnikFein: Fein = {
  [T.TU_TE_BODEN]: () => anstrich(0),
  [T.TU_TE_NASS]: () => anstrich(1),
  [T.TU_TE_KANTE]: () => anstrich(2),
  [T.TU_TE_ROST]: rost,
  [T.TU_TE_WAND0]: () => kellerwand(0),
  [T.TU_TE_WAND1]: () => kellerwand(1),
  [T.TU_TE_WAND2]: () => kellerwand(2),
  [T.TU_TE_BLUT]: () => kellerwand(3),
  [T.TU_TE_KESSEL0]: () => kesselteile(2),
  [T.TU_TE_KESSEL1]: () => kesselteile(1),
  [T.TU_TE_KESSEL2]: () => kesselteile(0),
  [T.TU_TE_PUMPE]: () => pumpe(false),
  [T.TU_TE_PUMPEP]: () => pumpe(true),
  [T.TU_TE_TRAFO0]: () => trafo(false),
  [T.TU_TE_TRAFO1]: () => trafo(true),
  [T.TU_TE_KASTEN0]: () => kastenteile(1),
  [T.TU_TE_KASTEN1]: () => kastenteile(0),
  [T.TU_TE_DECKE]: kanaele,
  [T.TU_MF_BODEN]: () => doppelboden(false),
  [T.TU_MF_KABEL]: () => doppelboden(true),
  [T.TU_MF_WAND0]: () => paneel(0),
  [T.TU_MF_WAND1]: () => paneel(1),
  [T.TU_MF_WAND2]: () => paneel(2),
  [T.TU_MF_BLUT]: () => paneel(3),
  [T.TU_MF_BAND0]: () => bandteile(1),
  [T.TU_MF_BAND1]: () => bandteile(0),
  [T.TU_MF_KONSOLE]: () => konsole(false),
  [T.TU_MF_KONSOLEP]: () => konsole(true),
  [T.TU_MF_KERN0]: () => kern(0),
  [T.TU_MF_KERN1]: () => kern(1),
  [T.TU_MF_KERN2]: () => kern(2),
  [T.TU_MF_DECKE]: kassetten,
};
