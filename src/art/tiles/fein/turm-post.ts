// Corvin Tower, zwei Etagen Papier und Stimmen: die Poststelle im zweiten Stock (Packpapier, Postblau, gelbe Linien) und das Callcenter im neunten
// (Aubergine, helles Grau, ein Streifen Flieder).
import { emi, hex, Pix, ramp } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { POLISHED, T } from '../ids';
import { schrift } from '../../deko/buero';
import { fahnen, flaeche, lache, platte, schwall, ton } from './buero-werk';
import { spiegel } from './krypta-boeden';
import { rauschen } from './meissel';
import type { Fein } from './werk';

const LINO = ramp('#11151a', '#1a2129', '#26303a', '#34404b', '#45525e', '#5a6873');
const BLAU = ramp('#070d1c', '#0c1830', '#132649', '#1c3867', '#2a4f88', '#4470ab');
const KRAFT = ramp('#24180c', '#3e2a15', '#5c4022', '#7d5932', '#9c7346', '#ba905f', '#d6b183');
const GELB = ramp('#2e2206', '#56400b', '#866413', '#b58a1e', '#dcb23a', '#f6da7a');
const PAPIER = ramp('#4c493f', '#736f61', '#989382', '#b8b3a0', '#d4cfbd', '#ebe7d8');
const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const GUMMI = ramp('#08080a', '#101114', '#191b1f', '#24262b', '#32353b');
const AUBERGINE = ramp('#0e0813', '#1a0f24', '#291836', '#3a234b', '#4e3163', '#67457f');
const NEBEL = ramp('#242129', '#3a3742', '#55525f', '#75727f', '#96939f', '#b7b4bd');
const FLIEDER = ramp('#2b1a45', '#452b6c', '#654497', '#8b66bf', '#b493dc', '#d9c4f2');
const SCHWARZ = hex('#050608');

// ---------------------------------------------------------------- Poststelle

/** Linoleum, blank gewischt und zerkratzt; `art` 1: Blut, 2: gelb schraffierter Streifen */
function lino(art: 0 | 1 | 2): Pix {
  const a = rauschen(2001, 4),
    b = rauschen(2002, 24),
    rng = mulberry32(2003);
  const p = flaeche(LINO, (x, y) => 0.5 + (a(x, y) - 0.5) * 0.22 + (b(x, y) - 0.5) * 0.14 - (x === 0 || y === 0 ? 0.16 : 0));
  for (let i = 0; i < 9; i++) {
    const x = rng() * 64,
      y = rng() * 64,
      w = rng() * 6.3,
      l = 5 + rng() * 14;
    p.line(x, y, x + Math.cos(w) * l, y + Math.sin(w) * l, LINO[rng() < 0.5 ? 1 : 4]);
  }
  if (art === 2) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (b(x, y) > 0.2 && (x + y) % 32 < 15 && (y < 20 || y > 43 || x < 20 || x > 43)) p.set(x, y, ton(GELB, 0.56 + (a(x, y) - 0.5) * 0.3, x, y));
  if (art === 1) schwall(p, 30, 34, 15, 2009);
  return spiegel(p, POLISHED);
}
/** Gummi zwischen zwei Blechkanten: Darüber wandern die Leisten (turm/band.ts) */
const gummi = (): Pix => {
  const k = rauschen(2011, 26);
  return flaeche(GUMMI, (x, y) => 0.46 + (k(x, y) - 0.5) * 0.24);
};
/** Wand: unten Postblau, darüber Packpapier-Gelb; `art` 1: oben, mit einer Ziffer je Gang, 2: Blut */
function postwand(art: 0 | 1 | 2): Pix {
  const a = rauschen(2021, 4),
    b = rauschen(2022, 22);
  const oben = art === 1;
  const p = flaeche(oben ? KRAFT : BLAU, (x, y) => (oben ? 0.5 : 0.56) + (a(x, y) - 0.5) * 0.18 + (b(x, y) - 0.5) * 0.1 - (oben ? 0 : y / 64) * 0.16);
  if (!oben) {
    p.rect(0, 0, 64, 4, GELB[3]), p.rect(0, 0, 64, 1, GELB[5]), p.rect(0, 4, 64, 1, BLAU[0]);
    for (const x of [0, 32]) p.rect(x, 5, 1, 52, BLAU[1]), p.rect(x + 1, 5, 1, 52, BLAU[5]);
    platte(p, 0, 54, 64, 10, STAHL, 0.3, b);
  } else for (let y = 0; y < 64; y += 21) p.rect(0, y, 64, 1, KRAFT[2]);
  fahnen(p, 2025 + art, 0.3);
  if (art === 2) schwall(p, 34, 22, 14, 2029);
  return p;
}
/** Sortierfächer: vier mal vier, in fast jedem steckt etwas; `art` 1: eines schaut heraus */
function faecher(art: 0 | 1): Pix {
  const k = rauschen(2031 + art, 22),
    rng = mulberry32(2033 + art * 7);
  const p = flaeche(KRAFT, (x, y) => 0.42 + (k(x, y) - 0.5) * 0.12);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * 16 + 1,
      y = j * 16 + 1;
    p.rect(x, y, 14, 12, SCHWARZ), p.rect(x, y, 14, 1, KRAFT[0]), p.rect(x - 1, y + 12, 16, 3, KRAFT[4]), p.rect(x - 1, y + 12, 16, 1, KRAFT[6]), p.rect(x + 3, y + 13, 7, 1, PAPIER[4]);
    const r = rng();
    if (art === 1 && i === 2 && j === 1) {
      // Finger, von innen
      p.rect(x + 1, y + 4, 12, 8, hex('#1a0c0c'));
      for (let f = 0; f < 4; f++) p.capsule(x + 2 + f * 3, y + 5, x + 2 + f * 3, y + 13, 1.4, 1.2, ramp('#5a4f46', '#8a7f73', '#b5aa9a'));
      p.rect(x + 3, y + 15, 2, 9, hex('#5e1014'));
    } else if (r < 0.8) for (let s = 0; s < 2 + Math.floor(rng() * 5); s++) {
      const R = rng() < 0.7 ? PAPIER : rng() < 0.5 ? KRAFT : BLAU;
      p.rect(x + 1 + Math.floor(rng() * 2), y + 10 - s * 2, 11, 2, R[3 + (s & 1)]), p.rect(x + 1, y + 11 - s * 2, 11, 1, R[1]);
    }
  }
  return p;
}
/** Decke: Lochblech, darunter die Rohre der Rohrpost aus Messing und Glas; darin steckt eine Büchse */
const rohrpost = (): Pix => {
  const k = rauschen(2041, 22);
  const p = flaeche(STAHL, (x, y) => 0.2 + (k(x, y) - 0.5) * 0.12 - (y % 32 === 0 ? 0.14 : 0));
  for (let x = 0; x < 64; x++) for (let y = 10; y < 24; y++) p.set(x, y, ton(GELB, Math.sin(((y - 9) / 15) * Math.PI) * 0.7, x, y));
  for (let x = 0; x < 64; x++) for (let y = 38; y < 52; y++) p.set(x, y, ton(BLAU, Math.sin(((y - 37) / 15) * Math.PI) * 0.8, x, y));
  for (const x of [6, 38]) p.rect(x, 8, 4, 18, STAHL[4]), p.rect(x, 36, 4, 18, STAHL[4]);
  p.rect(16, 41, 15, 8, KRAFT[4]), p.rect(16, 41, 15, 2, KRAFT[6]);
  return p;
};
/** Frankiermaschine, zwei Schritt hoch: oben das Zählwerk und der Trichter, unten Walzen, in die man besser nichts steckt */
const maschinenteile = ((): ((n: number) => Pix) => {
  let g: Pix | null = null;
  const male = (): Pix => {
    const p = new Pix(64, 128);
    const k = rauschen(2051, 24);
    platte(p, 0, 0, 64, 128, BLAU, 0.56, k), platte(p, 4, 5, 56, 44, STAHL, 0.5, k);
    p.rect(9, 10, 46, 14, SCHWARZ), schrift(p, '66613', 14, 13, 1, () => emi('#ffc04a'));
    for (let i = 0; i < 4; i++) p.disc(14 + i * 12, 35, 4, 4, SCHWARZ), p.disc(14 + i * 12, 35, 3, 3, emi(['#ffb02a', '#3ad0e8', '#3ad0e8', '#ffb02a'][i]));
    schrift(p, 'POSTAGE', 11, 54, 1, () => GELB[4]);
    // die Walzen
    p.rect(6, 66, 52, 38, SCHWARZ);
    for (const y of [74, 88, 99]) for (let x = 8; x < 56; x++) for (let j = -5; j < 5; j++) p.set(x, y + j, ton(STAHL, 0.55 - j * 0.09 + ((x + (y & 3) * 3) % 8 < 2 ? 0.24 : 0), x, y + j));
    for (const [x, l] of [[20, 24], [27, 34], [41, 18]]) p.rect(x, 78, 3, l, hex('#5e1014')), p.rect(x, 78 + l, 3, 2, hex('#84191d'));
    p.capsule(34, 62, 36, 76, 4, 3, ramp('#5a4f46', '#8a7f73', '#b5aa9a')), p.rect(29, 58, 12, 7, BLAU[2]);
    for (let x = 0; x < 64; x++) for (let y = 110; y < 118; y++) p.set(x, y, (x + y) % 16 < 8 ? GELB[3] : SCHWARZ);
    return p;
  };
  return (n) => {
    g ??= male();
    const o = new Pix(64, 64);
    o.d.set(g.d.subarray(n * 64 * 64 * 4, (n + 1) * 64 * 64 * 4));
    return o;
  };
})();
/** Pakete, gestapelt: Packpapier, Klebeband, Aufkleber; aus einem läuft es */
const pakete = (oben: boolean): Pix => {
  const k = rauschen(2061, 20),
    rng = mulberry32(2062);
  const p = new Pix(64, 64);
  const kasten = oben ? [[0, 0, 38, 30], [38, 0, 26, 38], [0, 30, 26, 34], [26, 38, 38, 26]] : [[0, 0, 30, 28], [30, 0, 34, 22], [0, 28, 42, 36], [30, 22, 34, 6], [42, 28, 22, 36]];
  for (const [x, y, w, h] of kasten) {
    platte(p, x, y, w, h, KRAFT, 0.42 + rng() * 0.2, k);
    p.rect(x + Math.floor(w / 2) - 2, y + 1, 4, h - 2, KRAFT[6]), p.rect(x + Math.floor(w / 2) - 2, y + 1, 1, h - 2, KRAFT[3]);
    if (w > 24 && h > 20) p.rect(x + 3, y + 5, 10, 7, PAPIER[5]), p.rect(x + 4, y + 7, 7, 1, SCHWARZ), p.rect(x + 4, y + 9, 5, 1, SCHWARZ), p.rect(x + w - 9, y + 5, 6, 6, BLAU[4]);
  }
  if (!oben) for (const [x, l] of [[12, 16], [17, 26], [25, 10]]) p.rect(x, 36, 2, l, hex('#5e1014'));
  else lache(p, 20, 44, 9, 2065);
  return p;
};

// ---------------------------------------------------------------- Callcenter

/** Teppichfliesen, aubergine, jede zweite quer gelegt; `art` 1: Blut */
function fliesen(art: 0 | 1): Pix {
  const a = rauschen(2101, 5),
    b = rauschen(2102, 30);
  const p = flaeche(AUBERGINE, (x, y) => {
    const quer = ((x >> 5) + (y >> 5)) & 1,
      s = quer ? x : y;
    return 0.46 + (s % 4 < 2 ? 0.07 : -0.05) + (a(x, y) - 0.5) * 0.18 + (b(x, y) - 0.5) * 0.16 - (x % 32 === 0 || y % 32 === 0 ? 0.14 : 0);
  });
  for (let i = 0; i < 64; i++) if (((i * 7) % 13) < 4) p.set((i * 37) % 64, (i * 23) % 64, FLIEDER[2]);
  if (art) schwall(p, 32, 32, 16, 2109);
  return p;
}
/** Wand: helles Grau mit der Welle des Hauses; `art` 1: oben, 2: Blut, 3: ein Plakat zur Aufmunterung */
function welle(art: 0 | 1 | 2 | 3): Pix {
  const a = rauschen(2111, 4),
    b = rauschen(2112, 24);
  const p = flaeche(NEBEL, (x, y) => 0.6 + (a(x, y) - 0.5) * 0.16 + (b(x, y) - 0.5) * 0.08 - (x === 0 ? 0.14 : 0));
  if (art === 0 || art === 2) {
    for (let x = 0; x < 64; x++) {
      const y = Math.round(20 + Math.sin((x / 64) * 6.283) * 5);
      for (let j = 0; j < 9; j++) p.set(x, y + j, ton(FLIEDER, 0.62 - j * 0.05, x, y + j));
      for (let j = 12; j < 15; j++) p.set(x, y + j, FLIEDER[1]);
    }
    p.rect(0, 57, 64, 7, AUBERGINE[1]), p.rect(0, 57, 64, 1, AUBERGINE[4]);
  }
  if (art === 3) {
    platte(p, 6, 2, 52, 58, AUBERGINE, 0.6, b), p.rect(9, 5, 46, 52, FLIEDER[4]);
    // ein Lächeln, das nicht zum Rest passt
    p.ball(32, 24, 15, 16, ramp('#6d6251', '#92846d', '#b5a78b', '#d6caae'));
    p.disc(26, 20, 3, 3.4, SCHWARZ), p.disc(38, 20, 3, 3.4, SCHWARZ), p.rect(21, 28, 22, 6, SCHWARZ);
    for (let i = 0; i < 7; i++) p.rect(22 + i * 3, 29, 2, 4, PAPIER[5]);
    p.capsule(16, 18, 18, 30, 2, 2, [SCHWARZ]), p.line(17, 31, 27, 36, SCHWARZ), p.ball(28, 36, 2, 2, [SCHWARZ]);
    schrift(p, 'SMILE!', 15, 44, 1, () => AUBERGINE[1]), p.rect(12, 53, 40, 1, AUBERGINE[3]);
  }
  fahnen(p, 2115 + art, 0.3);
  if (art === 2) schwall(p, 36, 24, 13, 2119);
  return p;
}
/** Stellwand der Kojen: Stoff in Alurahmen, daran Zettel; von oben die Schiene */
const koje = (oben: boolean): Pix => {
  const k = rauschen(2121, 28),
    rng = mulberry32(2122);
  if (oben) return flaeche(NEBEL, (x, y) => 0.66 + (k(x, y) - 0.5) * 0.08 - (x % 32 < 2 ? 0.3 : 0));
  const p = flaeche(FLIEDER, (x, y) => 0.26 + ((x + y) % 4 < 2 ? 0.05 : 0) + (k(x, y) - 0.5) * 0.14);
  p.rect(0, 0, 64, 5, NEBEL[4]), p.rect(0, 0, 64, 1, NEBEL[5]), p.rect(0, 58, 64, 6, NEBEL[2]), p.rect(0, 0, 3, 64, NEBEL[3]), p.rect(3, 5, 1, 53, FLIEDER[0]);
  for (let i = 0; i < 6; i++) {
    const x = 8 + Math.floor(rng() * 44),
      y = 10 + Math.floor(rng() * 32);
    p.rect(x, y, 9, 8, [GELB[5], PAPIER[5], FLIEDER[5], GELB[4]][i % 4]), p.rect(x + 1, y + 2, 6, 1, NEBEL[1]), p.rect(x + 1, y + 4, 4, 1, NEBEL[1]);
  }
  return p;
};
/** Akustikplatten, in jeder ein Muster aus Löchern; eine fehlt halb */
const akustik = (): Pix => {
  const k = rauschen(2131, 24);
  const p = flaeche(NEBEL, (x, y) => 0.46 + (k(x, y) - 0.5) * 0.1 - (x % 32 < 2 || y % 32 < 2 ? 0.34 : 0));
  for (let y = 5; y < 64; y += 4) for (let x = 5; x < 64; x += 4) if (x % 32 > 3 && y % 32 > 3) p.set(x, y, NEBEL[0]);
  return p;
};

export const turmPostFein: Fein = {
  [T.TU_PO_BODEN]: () => lino(0),
  [T.TU_PO_BLUT]: () => lino(1),
  [T.TU_PO_KANTE]: () => lino(2),
  [T.TU_PO_BAND]: gummi,
  [T.TU_PO_WAND0]: () => postwand(0),
  [T.TU_PO_WAND1]: () => postwand(1),
  [T.TU_PO_WAND_BLUT]: () => postwand(2),
  [T.TU_PO_FACH]: () => faecher(0),
  [T.TU_PO_FACH2]: () => faecher(1),
  [T.TU_PO_DECKE]: rohrpost,
  [T.TU_PO_MASCHINE0]: () => maschinenteile(1),
  [T.TU_PO_MASCHINE1]: () => maschinenteile(0),
  [T.TU_PO_KISTE]: () => pakete(false),
  [T.TU_PO_KISTEP]: () => pakete(true),
  [T.TU_CC_TEPPICH]: () => fliesen(0),
  [T.TU_CC_TEPPICH_BLUT]: () => fliesen(1),
  [T.TU_CC_WAND0]: () => welle(0),
  [T.TU_CC_WAND1]: () => welle(1),
  [T.TU_CC_WAND_BLUT]: () => welle(2),
  [T.TU_CC_PLAKAT]: () => welle(3),
  [T.TU_CC_KOJE]: () => koje(false),
  [T.TU_CC_KOJEP]: () => koje(true),
  [T.TU_CC_DECKE]: akustik,
};
