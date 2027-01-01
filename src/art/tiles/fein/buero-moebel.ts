// Corvin Tower, Möbel: was als niedriger Block im Raum steht – Schreibtische, Trennwände, Empfang, Pflanzkübel, Sofas, Kartons. Je eine
// Kachel für die Seiten (sichtbar ist nur ihr unterer Teil, so hoch der Block ist) und eine für die Oberseite.
import { Pix, emi, hex, ramp, type Col } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { POLISHED, T } from '../ids';
import { flaeche, lache, platte, ton } from './buero-werk';
import { spiegel } from './krypta-boeden';
import { rauschen } from './meissel';
import type { Fein } from './werk';

const BUCHE = ramp('#3a2718', '#5b4029', '#7c5a3b', '#9b7651', '#b8946b', '#d1b088');
const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const STOFF = ramp('#1a2530', '#263543', '#344757', '#435a6b', '#557081');
const LEDER = ramp('#0b0708', '#170f10', '#261a1a', '#3a2826', '#553b36', '#7c5950');
const PAPPE = ramp('#2e1e10', '#4a321b', '#68482a', '#866039', '#a47a4b', '#bf9561');
const MARMOR = ramp('#0a0b10', '#12141c', '#1b1e29', '#272b39', '#3c4253', '#777a86');
const GOLD = ramp('#3d2a0e', '#6b4c19', '#9a7126', '#c8983a', '#ecc664');
const NUSS = ramp('#170b07', '#28130b', '#3d1f11', '#552d18', '#6f3f22', '#8c5531');
const KIES = ramp('#2b2f33', '#43494e', '#5c636a', '#79818a', '#98a1aa');

/** Seite eines Blocks: gezeichnet von unten (Zeile 63) her, h Punkte hoch zählt; darüber läuft die letzte Zeile weiter */
const seite = (R: Col[], f: (x: number, u: number) => number): Pix => flaeche(R, (x, y) => f(x, 63 - y));

function tisch(): Pix {
  // Block 0,5 hoch: 32 Punkte. Links ein Rollcontainer, rechts freier Fußraum
  const p = seite(STAHL, (_, u) => 0.02 + u * 0.002);
  platte(p, 4, 36, 24, 26, STAHL, 0.5);
  for (const y of [37, 45, 53]) {
    platte(p, 5, y, 22, 8, STAHL, 0.56);
    p.rect(12, y + 3, 8, 1, STAHL[1]);
  }
  p.rect(58, 36, 3, 28, STAHL[4]);
  p.rect(60, 36, 1, 28, STAHL[1]);
  for (let x = 0; x < 64; x++) for (let i = 0; i < 4; i++) p.set(x, 32 + i, BUCHE[[5, 4, 3, 1][i]]);
  p.rect(0, 0, 64, 32, BUCHE[3]);
  return p;
}

function tischplatte(art: number): Pix {
  const n = rauschen(311, 3, 24),
    rng = mulberry32(312 + art);
  const p = flaeche(BUCHE, (x, y) => 0.58 + (n(x, y) - 0.5) * 0.3);
  // Tastatur, Unterlage, Papier, Becher
  p.rect(12, 30, 36, 22, 0x20262e);
  platte(p, 14, 34, 28, 10, STAHL, 0.3);
  for (let y = 36; y < 42; y += 2) for (let x = 16; x < 40; x += 2) p.set(x, y, STAHL[5]);
  for (let i = 0; i < 3 + art * 2; i++) {
    const x = 2 + Math.floor(rng() * 46),
      y = 2 + Math.floor(rng() * 46);
    p.rect(x + 1, y + 1, 12, 15, BUCHE[1]);
    p.rect(x, y, 12, 15, i & 1 ? 0xd9d6c9 : 0xc3c6c6);
    for (let k = 3; k < 13; k += 2) p.rect(x + 2, y + k, 5 + ((k * 3 + i) % 4), 1, 0x77777a);
  }
  p.disc(54, 14, 4, 4, 0x8d9aa4);
  p.disc(54, 14, 2.6, 2.6, 0x1c0f08);
  if (art === 1) lache(p, 26, 30, 20, 315);
  return p;
}

function koje(): Pix {
  // 1,1 hoch: Stoff in einem Aluminiumrahmen; die Kachel wiederholt sich darüber
  const rng = mulberry32(321);
  const p = flaeche(STOFF, () => 0.5 + (rng() - 0.5) * 0.4);
  for (let y = 0; y < 64; y++) p.set(0, y, STAHL[5]), p.set(1, y, STAHL[3]), p.set(63, y, STAHL[1]);
  for (let x = 0; x < 64; x++) for (let i = 0; i < 6; i++) p.set(x, 58 + i, STAHL[[5, 3, 2, 2, 1, 0][i]]);
  p.rect(14, 16, 10, 12, 0xd6d2c2);
  p.rect(30, 12, 8, 8, 0xd9cf6a);
  p.rect(42, 20, 9, 11, 0xb9c6cf);
  for (const [x, y] of [[16, 19], [16, 22], [16, 25], [44, 23], [44, 26]]) p.rect(x, y, 6, 1, 0x666660);
  return p;
}

function tresen(): Pix {
  const a = rauschen(331, 4),
    b = rauschen(332, 9);
  const p = flaeche(MARMOR, (x, y) => {
    const v = Math.abs(a(x + b(x, y) * 14, y) - 0.5);
    return 0.4 + (b(x, y) - 0.5) * 0.14 + (v < 0.02 ? 0.5 : v < 0.05 ? 0.2 : 0) - (x === 63 ? 0.3 : 0);
  });
  for (let x = 0; x < 64; x++) {
    for (let i = 0; i < 5; i++) p.set(x, 59 + i, i === 0 ? GOLD[3] : i < 4 ? emi(i === 2 ? '#fff1cc' : '#ffbf5e') : 0x0a0806);
    p.set(x, 8, GOLD[4]);
    p.set(x, 9, GOLD[2]);
  }
  return spiegel(p, POLISHED);
}

const oben = (R: Col[], seed: number, rand: Col): Pix => {
  const b = rauschen(seed, 9);
  const p = flaeche(R, (x, y) => 0.5 + (b(x, y) - 0.5) * 0.4);
  for (let i = 0; i < 64; i++) p.set(i, 0, rand), p.set(0, i, rand);
  return p;
};

function erde(): Pix {
  const rng = mulberry32(341);
  const p = flaeche(ramp('#0c0806', '#17100b', '#231911', '#33251a', '#463526'), () => 0.3 + rng() * 0.5);
  for (let i = 0; i < 64; i++) for (const k of [0, 1, 2, 61, 62, 63]) p.set(i, k, KIES[k === 0 || k === 61 ? 4 : 2]), p.set(k, i, KIES[k === 0 || k === 61 ? 4 : 2]);
  return p;
}

function sofa(): Pix {
  const p = seite(LEDER, (x, u) => 0.34 + Math.sin(((x % 32) / 32) * Math.PI) * 0.22 + (u > 14 && u < 17 ? -0.3 : 0) + (x % 32 === 0 ? -0.3 : 0));
  for (let x = 0; x < 64; x++) for (let y = 60; y < 64; y++) p.set(x, y, 0x050304);
  return p;
}
const sofaOben = (): Pix => {
  const p = flaeche(LEDER, (x, y) => 0.46 + Math.sin(((x % 32) / 32) * Math.PI) * 0.2 + Math.sin(((y % 32) / 32) * Math.PI) * 0.12);
  for (const x of [0, 32]) for (const y of [0, 32]) p.disc(x + 16, y + 16, 2, 2, LEDER[1]);
  for (let i = 0; i < 64; i++) for (const k of [0, 32]) p.set(i, k, LEDER[0]), p.set(k, i, LEDER[0]);
  p.line(38, 40, 54, 52, LEDER[0]);
  p.line(39, 40, 55, 52, 0xb7a98e);
  return p;
};

function karton(deckel: boolean): Pix {
  const p = new Pix(64, 64);
  const k = rauschen(351, 20, 4);
  platte(p, 0, 0, 64, 64, PAPPE, 0.5, k);
  for (let i = 0; i < 64; i++) for (let j = 29; j < 36; j++) p.set(i, deckel ? j : (j - 29) + 0, 0xb99f6c);
  if (!deckel) {
    for (let x = 0; x < 64; x++) p.set(x, 32, PAPPE[0]), p.set(x, 33, PAPPE[5]);
    p.rect(8, 42, 20, 12, 0xd6d0bd);
    p.rect(10, 45, 14, 1, 0x555048);
    p.rect(10, 48, 10, 1, 0x555048);
  }
  return p;
}

/** Waffenkoffer des Sicherheitsdiensts: er steht in jedem Kampfraum in der Mitte, wo sonst der Altar stünde */
function koffer(deckel: boolean): Pix {
  const p = new Pix(64, 64);
  const k = rauschen(361, 26);
  platte(p, 0, 0, 64, 64, STAHL, 0.26, k);
  if (deckel) {
    platte(p, 5, 5, 54, 54, ramp('#050607', '#0b0d10', '#14181d', '#1f252c'), 0.5, k);
    for (let i = 10; i < 54; i++) for (const q of [10, 53]) p.set(i, q, emi('#3fd8ff')), p.set(q, i, emi('#3fd8ff'));
    p.disc(32, 32, 9, 9, emi('#1c86a8'));
    p.disc(32, 32, 6, 6, emi('#a8f2ff'));
  } else {
    for (const x of [14, 46]) platte(p, x, 42, 6, 9, STAHL, 0.7);
    for (let x = 0; x < 64; x++) p.set(x, 46, 0x07090b), p.set(x, 56, emi('#2fb4dc')), p.set(x, 57, emi('#bff6ff'));
    for (let x = 0; x < 64; x++) for (let y = 34; y < 39; y++) p.set(x, y, (x + y) % 12 < 6 ? 0xb58a1e : 0x14130f);
  }
  return p;
}

function konferenz(platteOben: boolean): Pix {
  const n = rauschen(371, 3, 26);
  const p = flaeche(NUSS, (x, y) => (platteOben ? 0.5 : 0.3) + (n(x, y) - 0.5) * 0.45);
  if (!platteOben) {
    for (let x = 0; x < 64; x++) for (let i = 0; i < 5; i++) p.set(x, 32 + i, i < 4 ? NUSS[5 - i] : 0x060302);
    for (let x = 0; x < 64; x++) for (let y = 37; y < 64; y++) if (x < 22 || x > 41) p.set(x, y, ton(ramp('#050302', '#0c0604'), 0.4, x, y));
  }
  return platteOben ? spiegel(p, POLISHED) : p;
}

function klima(oberseite: boolean): Pix {
  const p = new Pix(64, 64);
  const k = rauschen(381, 24);
  platte(p, 0, 0, 64, 64, KIES, 0.45, k);
  if (oberseite) {
    p.disc(32, 32, 25, 25, KIES[0]);
    p.disc(32, 32, 23, 23, 0x07090b);
    for (let a = 0; a < 6; a++) for (let r = 4; r < 22; r++) for (let w = -2; w < 3; w++) p.set(32 + Math.cos(a * 1.047 + w * 0.05) * r, 32 + Math.sin(a * 1.047 + w * 0.05) * r, KIES[w < 0 ? 1 : 2]);
    p.disc(32, 32, 4, 4, KIES[3]);
    for (let i = 10; i < 55; i += 6) p.line(i, 9, i, 54, KIES[1]);
  } else for (let y = 10; y < 56; y += 4) for (let x = 6; x < 58; x++) p.set(x, y, 0x090b0e), p.set(x, y + 1, KIES[1]), p.set(x, y + 2, KIES[4]);
  return p;
}

const dach = (): Pix => {
  const p = flaeche(ramp('#07080e', '#0c0e17', '#131624'), () => 0.5);
  for (let i = 0; i < 64; i += 16) p.line(0, i, 63, i, hex('#05060a'));
  return p;
};

export const bueroMoebel: Fein = {
  [T.BU_TISCH]: tisch,
  [T.BU_TISCHP]: () => tischplatte(0),
  [T.BU_TISCHP2]: () => tischplatte(2),
  [T.BU_TISCH_BLUT]: () => tischplatte(1),
  [T.BU_KOJE]: koje,
  [T.BU_KOJEO]: () => oben(STAHL, 322, STAHL[5]),
  [T.BU_TRESEN]: tresen,
  [T.BU_TRESENP]: () => spiegel(oben(MARMOR, 333, GOLD[3]), POLISHED),
  [T.BU_KUEBEL]: () => seite(KIES, (x, u) => 0.45 + (u > 27 && u < 32 ? 0.3 : 0) + (u === 26 ? -0.4 : 0) + (x < 2 ? 0.2 : x > 61 ? -0.3 : 0)),
  [T.BU_ERDE]: erde,
  [T.BU_SOFA]: sofa,
  [T.BU_SOFAP]: sofaOben,
  [T.BU_KARTON]: () => karton(false),
  [T.BU_KARTONP]: () => karton(true),
  [T.BU_KOFFER]: () => koffer(false),
  [T.BU_KOFFERP]: () => koffer(true),
  [T.BU_KONF]: () => konferenz(false),
  [T.BU_KONFP]: () => konferenz(true),
  [T.BU_KLIMA]: () => klima(false),
  [T.BU_KLIMAP]: () => klima(true),
  [T.BU_DACHP]: dach,
};
