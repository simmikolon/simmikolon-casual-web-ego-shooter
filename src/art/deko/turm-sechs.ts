// Corvin Tower: was zu den Aufgaben gehört – Keycards und ihre Türen, die drei Anlagen zum Abschalten, der Kurier, die Geiseln, die Kameras.
// 64 Bildpunkte je Schritt, Licht von links oben.
import { emi, hex, Pix, ramp } from '../../gfx/pix';
import { bild, breite, kiste, neon, schrift } from './buero';
import type { Deko } from './werkzeug';

const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const PANZER = ramp('#0f141a', '#1a222b', '#28333f', '#394755', '#4f5f6e', '#6c7d8c', '#93a4b2');
const KOHLE = ramp('#050505', '#0c0c0e', '#17181b', '#26282c', '#3b3e44', '#565a61');
const GELB = ramp('#2e2206', '#56400b', '#866413', '#b58a1e', '#dcb23a', '#f6da7a');
const GOLD = ramp('#4a3208', '#7d5812', '#b18420', '#e0b43c', '#ffdf7a', '#fff6cf');
const ANZUG = ramp('#07090c', '#10141a', '#1b212a', '#29313d', '#3a4553');
const GRAU = ramp('#15171d', '#252932', '#383e4a', '#505866', '#6d7686');
const ROCK = ramp('#120a1c', '#22132f', '#38214b', '#533369', '#71498a');
const HEMD = ramp('#4c5554', '#727d7b', '#98a3a0', '#bcc6c2', '#dbe3df');
const HAUT = ramp('#4a3a30', '#7d6250', '#a98872', '#cbaa92', '#e6ccb6');
const BRAUN = ramp('#2a1a12', '#4a2f20', '#6d4831', '#8c6246', '#ab7f60');
const HAAR = ramp('#0b0706', '#1c120e', '#312019', '#493126');
const BLOND = ramp('#4a3814', '#7a5e26', '#a98a42', '#cfb36a');
const BLUT = ramp('#22060a', '#3e090d', '#5e1014', '#84191d');
const LEDER = ramp('#150c06', '#2a190d', '#432a17', '#614022', '#825a34');
const SCHWARZ = hex('#050608');
const CYAN = emi('#7ef0ff'),
  AMBER = emi('#ffc24a'),
  GRUEN = emi('#8affc0');

const rinnt = (p: Pix, ...wo: [number, number, number][]): void => {
  for (const [x, y, l] of wo) p.rect(x, y, 2, l, BLUT[2]), p.rect(x, y + l - 2, 2, 3, BLUT[3]);
};
const streifen = (p: Pix, x0: number, y0: number, w: number, h: number): void => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, (x + y) % 16 < 8 ? GELB[4] : SCHWARZ);
};

// ---------------------------------------------------------------- Keycards

/** Die goldene Karte: Streifen, Schädel, Chip */
const karte = (): Pix =>
  bild(44, 30, (p) => {
    kiste(p, 1, 1, 42, 28, GOLD, 3), p.rect(3, 6, 38, 5, KOHLE[1]);
    p.ball(12, 18, 6, 5.4, GOLD), p.rect(9, 22, 7, 3, GOLD[4]);
    for (const x of [9.6, 14.2]) p.disc(x, 18, 1.5, 1.6, SCHWARZ);
    for (const x of [10, 12, 14]) p.rect(x, 23, 1, 2, SCHWARZ);
    p.rect(24, 14, 14, 2, GOLD[1]), p.rect(24, 18, 10, 2, GOLD[1]), p.rect(31, 22, 8, 5, emi('#fff0b0'));
  });
/** Ein Bündel Scheine: kaltes Grün, ein Schädel im Oval, eine Banderole */
const SCHEIN = ramp('#0c2a1c', '#1b4a31', '#327350', '#5ba57a', '#a4dcb4');
const geld = (): Pix =>
  bild(36, 20, (p) => {
    kiste(p, 2, 4, 33, 15, SCHEIN, 1), kiste(p, 0, 1, 33, 15, SCHEIN, 3);
    p.rect(2, 3, 29, 1, SCHEIN[1]), p.rect(2, 13, 29, 1, SCHEIN[1]);
    p.ball(11, 8, 4.6, 4.4, SCHEIN);
    for (const x of [9.4, 12.6]) p.disc(x, 8, 1, 1.1, SCHEIN[0]);
    p.rect(20, 1, 6, 15, HEMD[3]), p.rect(20, 1, 1, 15, HEMD[1]);
  });
/** Die Tür zum Lager: Panzerstahl, quer verriegelt, ein Auge von einem Leser */
const lagertor = (): Pix => {
  const p = new Pix(128, 160);
  kiste(p, 0, 0, 128, 160, PANZER, 3);
  for (const x of [0, 64]) kiste(p, x + 3, 4, 58, 152, PANZER, 2), kiste(p, x + 9, 14, 46, 46, PANZER, 3), kiste(p, x + 9, 102, 46, 46, PANZER, 3);
  for (const y of [70, 88]) kiste(p, 0, y, 128, 11, STAHL, 4);
  for (const x of [8, 34, 90, 116]) for (const y of [75, 93]) p.ball(x, y, 3, 3, STAHL);
  kiste(p, 50, 64, 28, 40, KOHLE, 3), p.disc(64, 80, 9, 9, SCHWARZ), p.disc(64, 80, 6, 6, GOLD[2]), p.disc(64, 80, 3.4, 3.4, AMBER), p.rect(55, 95, 18, 3, AMBER);
  streifen(p, 0, 148, 128, 12);
  rinnt(p, [22, 99, 30], [26, 99, 18], [101, 81, 40]);
  return p;
};
/** Stahlschrank im Lager: Schubfächer mit Nummern, eines steht offen und leuchtet */
const fachwand = (): Pix =>
  bild(120, 148, (p) => {
    kiste(p, 0, 0, 120, 148, PANZER, 2);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) {
      const x = 5 + i * 22.2,
        y = 5 + j * 23.4,
        auf = (i * 7 + j * 3) % 11 === 4;
      kiste(p, x, y, 20, 21, PANZER, auf ? 1 : 4);
      if (auf) p.rect(x + 2, y + 2, 16, 16, SCHWARZ), p.rect(x + 4, y + 12, 12, 5, emi('#3f8fa0'));
      else p.rect(x + 7, y + 13, 6, 2, STAHL[6]), schrift(p, String(10 + i + j * 5), x + 5, y + 4, 1, () => KOHLE[1]);
    }
    rinnt(p, [66, 60, 26], [70, 64, 40]);
  });

// ---------------------------------------------------------------- Abschalten

/** Eine Anlage, die man abschalten muss: geschlossen hinter Lamellen, offen mit glühendem Kern, danach ein Wrack */
const anlage = (art: 'zu' | 'auf' | 'hin'): Pix =>
  bild(86, 128, (p) => {
    kiste(p, 6, 14, 74, 112, PANZER, 3), kiste(p, 0, 4, 86, 14, STAHL, 3), kiste(p, 2, 116, 82, 11, KOHLE, 3);
    for (const x of [9, 73]) p.rect(x, 22, 4, 90, KOHLE[1]), p.rect(x, 22, 1, 90, STAHL[5]);
    for (const x of [18, 62]) p.capsule(x, 2, x, 6, 3, 4, STAHL);
    kiste(p, 18, 26, 50, 62, KOHLE, 2);
    if (art === 'zu') {
      for (let j = 0; j < 8; j++) kiste(p, 20, 28 + j * 7.4, 46, 7, STAHL, 3);
      p.rect(34, 96, 18, 6, AMBER), p.rect(22, 106, 42, 2, KOHLE[1]);
      return;
    }
    p.rect(20, 28, 46, 58, SCHWARZ);
    if (art === 'auf') {
      for (const [x, y] of [[20, 28], [60, 28], [20, 80], [60, 80]]) p.rect(x, y, 6, 6, STAHL[5]);
      for (let w = 0; w < 360; w += 3) {
        const a = (w / 180) * Math.PI;
        for (let r = 15; r < 19; r += 0.5) p.set(43 + Math.cos(a) * r, 57 + Math.sin(a) * r, STAHL[w % 30 < 15 ? 6 : 3]);
      }
      p.disc(43, 57, 13, 13, emi('#1b7f92')), p.disc(43, 57, 9.5, 9.5, emi('#49d8ee')), p.disc(43, 57, 5, 5, emi('#e6fdff'));
      for (const y of [33, 81]) p.rect(30, y, 26, 2, CYAN);
      p.rect(28, 96, 30, 6, CYAN);
      return;
    }
    p.disc(43, 57, 17, 20, SCHWARZ);
    for (const [x, y, u, v] of [[24, 34, 38, 50], [62, 32, 50, 48], [26, 82, 40, 66], [60, 84, 48, 68], [43, 28, 42, 44]]) p.line(x, y, u, v, STAHL[3]), p.line(x + 1, y, u + 1, v, KOHLE[4]);
    for (const [x, y] of [[36, 60], [46, 52], [52, 66], [30, 44]]) p.disc(x, y, 1.6, 1.6, emi('#ffb45a'));
    for (let j = 0; j < 22; j++) p.rect(20 + ((j * 17) % 46), 12 + ((j * 29) % 20), 5, 2, KOHLE[1]);
    p.rect(34, 96, 18, 6, KOHLE[0]);
  });
/** Das Gerät in der Zone: ein Koffer mit Antenne, der sendet */
const sender = (an: boolean): Pix =>
  bild(60, 84, (p) => {
    kiste(p, 4, 52, 52, 30, KOHLE, 3), kiste(p, 4, 46, 52, 8, STAHL, 3), p.rect(9, 57, 26, 18, SCHWARZ), p.rect(11, 59, 22, 14, emi('#0c5563'));
    for (let j = 0; j < 4; j++) p.rect(12, 60 + j * 3.4, 6 + ((j * 7) % 13), 1, CYAN);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) p.rect(40 + i * 7, 58 + j * 6, 5, 4, j === 1 && i ? AMBER : STAHL[4]);
    p.rect(29, 10, 2, 38, STAHL[5]), p.line(30, 12, 14, 2, STAHL[4]), p.line(30, 12, 46, 2, STAHL[4]), p.line(30, 22, 18, 15, STAHL[4]), p.line(30, 22, 42, 15, STAHL[4]);
    p.disc(30, 9, 3, 3, an ? emi('#dffcff') : hex('#1d6b78'));
  });

// ---------------------------------------------------------------- Der Kurier

/** Er rennt, den Aktenkoffer ans Handgelenk gekettet; ein Gesicht braucht er dafür nicht */
const kurier = (phase: 0 | 1): Pix =>
  bild(78, 112, (p) => {
    const s = phase ? 1 : -1;
    p.capsule(37, 64, 37 + s * 15, 82, 7, 5, ANZUG), p.capsule(37 + s * 15, 82, 37 + s * (phase ? 20 : 8), 102, 5, 4, ANZUG), p.ball(37 + s * (phase ? 24 : 9), 105, 6, 3.6, KOHLE);
    p.capsule(39, 64, 39 - s * 11, 84, 7, 5, GRAU), p.capsule(39 - s * 11, 84, 39 - s * 22, 94, 5, 4, GRAU), p.ball(39 - s * 25, 97, 5, 4, KOHLE);
    p.capsule(39, 34, 37, 62, 13, 11, GRAU), p.tri(33, 27, 46, 27, 38, 52, HEMD[4]), p.rect(38, 30, 3, 20, GELB[4]);
    // (die Krawatte fliegt ihm über die Schulter)
    p.capsule(28, 34, 15, 44 + s * 5, 5, 4, GRAU), p.ball(13, 46 + s * 5, 4, 4, HAUT);
    p.capsule(50, 34, 60, 50, 5, 4, GRAU), p.ball(61, 53, 4, 4, HAUT), p.rect(57, 49, 8, 3, STAHL[6]);
    kiste(p, 50, 60, 27, 21, LEDER, 3), p.rect(60, 57, 8, 3, LEDER[1]), p.rect(52, 69, 23, 2, LEDER[1]), p.rect(61, 68, 5, 4, GOLD[4]), p.line(61, 54, 63, 60, STAHL[5]);
    p.ball(40, 16, 9, 10, HAUT), p.ball(41, 9, 10, 6, HAAR);
    // zugenäht, außer dort, wo er pfeift
    p.rect(33, 15, 15, 3, KOHLE[1]);
    for (let x = 33; x < 48; x += 3) p.rect(x, 13, 1, 7, KOHLE[3]);
    p.disc(39, 23, 3, 2.4, SCHWARZ), rinnt(p, [35, 18, 9], [45, 18, 14]);
  });

// ---------------------------------------------------------------- Geiseln

interface Figur {
  haut: number[];
  haar: number[];
  oben: number[];
  unten: number[];
  lang: boolean;
}
const LEUTE: Record<'a' | 'b', Figur> = {
  a: { haut: HAUT, haar: BLOND, oben: HEMD, unten: ROCK, lang: true },
  b: { haut: BRAUN, haar: HAAR, oben: HEMD, unten: ANZUG, lang: false },
};
const gesicht = (p: Pix, f: Figur, x: number, y: number, klebt: boolean): void => {
  if (f.lang) p.capsule(x - 9, y - 2, x - 10, y + 15, 4, 3, f.haar), p.capsule(x + 9, y - 2, x + 10, y + 15, 4, 3, f.haar);
  p.ball(x, y, 9, 10, f.haut), p.ball(x, y - 6, 10, 6, f.haar);
  for (const d of [-3.6, 3.6]) p.disc(x + d, y + 0.5, 2.4, 2.4, HEMD[4]), p.disc(x + d, y + 0.8, 1.1, 1.2, SCHWARZ);
  if (klebt) p.rect(x - 6, y + 4, 12, 5, STAHL[6]), p.rect(x - 6, y + 4, 12, 1, hex('#dfe6ea'));
  else p.disc(x, y + 6, 2.6, 2, SCHWARZ);
};
/** Kniet, die Hände auf dem Rücken, den Mund verklebt; sie zittert */
const geisel = (f: Figur, zittert: 0 | 1): Pix =>
  bild(72, 90, (p) => {
    const d = zittert;
    p.capsule(28, 64, 16, 80, 9, 7, f.unten), p.capsule(44, 64, 56, 80, 9, 7, f.unten), p.ball(20, 84, 9, 4, KOHLE), p.ball(52, 84, 9, 4, KOHLE);
    p.capsule(36 + d, 38, 36, 62, 13, 12, f.oben);
    for (const s of [-1, 1]) p.capsule(36 + s * 12 + d, 37, 36 + s * 17, 54, 5, 4, f.oben), p.capsule(36 + s * 17, 54, 36 + s * 11, 64, 4, 3, f.oben);
    for (const y of [43, 51]) p.rect(21 + d, y, 31, 3, STAHL[5]), p.rect(21 + d, y, 31, 1, STAHL[6]);
    gesicht(p, f, 36 + d, 18 + d, true), rinnt(p, [29 + d, 9, 14], [44, 56, 10]);
  });
/** Frei: Sie rennt */
const rennt = (f: Figur, phase: 0 | 1): Pix =>
  bild(72, 112, (p) => {
    const s = phase ? 1 : -1;
    p.capsule(35, 66, 35 + s * 12, 84, 7, 5, f.unten), p.capsule(35 + s * 12, 84, 35 + s * 13, 102, 5, 4, f.unten), p.ball(35 + s * 15, 105, 6, 3.6, KOHLE);
    p.capsule(37, 66, 37 - s * 9, 86, 7, 5, f.unten), p.capsule(37 - s * 9, 86, 37 - s * 19, 95, 5, 4, f.unten), p.ball(37 - s * 22, 97, 5, 4, KOHLE);
    p.capsule(36, 37, 36, 64, 12, 11, f.oben);
    p.capsule(25, 37, 14, 50 - s * 6, 5, 4, f.oben), p.ball(12, 51 - s * 7, 4, 4, f.haut), p.capsule(47, 37, 58, 50 + s * 6, 5, 4, f.oben), p.ball(60, 51 + s * 7, 4, 4, f.haut);
    gesicht(p, f, 36, 18, false), rinnt(p, [29, 9, 12]);
  });
/** ... oder nicht: was übrig ist, wenn die Uhr abläuft */
const rest = (f: Figur): Pix =>
  bild(104, 46, (p) => {
    p.disc(50, 38, 44, 6, BLUT[1]), p.disc(46, 37, 32, 4, BLUT[2]);
    p.capsule(24, 30, 52, 28, 9, 11, f.oben), p.capsule(60, 30, 82, 26, 7, 6, f.unten), p.capsule(60, 34, 86, 36, 7, 5, f.unten), p.ball(92, 35, 6, 5, KOHLE);
    p.ball(12, 34, 8, 8, f.haut), p.ball(10, 31, 8, 6, f.haar);
    p.disc(44, 26, 11, 8, BLUT[1]);
    for (let i = 0; i < 4; i++) p.capsule(36 + i * 5, 20, 38 + i * 5, 30, 1.6, 1.2, HEMD);
    rinnt(p, [22, 30, 9], [50, 30, 9], [57, 28, 10]);
  });

// ---------------------------------------------------------------- Kameras

const kamera = (hin: boolean): Pix =>
  bild(54, 46, (p) => {
    kiste(p, 21, 0, 12, 7, STAHL, 4), p.capsule(27, 6, 27, 15, 3, 3, STAHL);
    if (hin) {
      p.capsule(19, 20, 33, 34, 8, 8, PANZER), p.disc(35, 35, 6, 6, SCHWARZ), p.line(22, 14, 10, 30, hex('#7a5418')), p.line(30, 14, 42, 26, hex('#2a6a7a'));
      for (const [x, y] of [[35, 35], [31, 27]]) p.disc(x, y, 1.5, 1.5, emi('#ffd28a'));
      return;
    }
    kiste(p, 9, 14, 36, 22, PANZER, 4), p.rect(9, 14, 36, 3, STAHL[6]), p.rect(6, 12, 42, 3, PANZER[3]);
    p.disc(27, 27, 9, 9, KOHLE[1]), p.disc(27, 27, 6.4, 6.4, hex('#1d3238')), p.disc(25, 25, 2, 2, hex('#cfe9ee')), p.rect(39, 18, 3, 3, AMBER);
  });

const tafel = (text: string, farbe: number, grund = KOHLE): Pix =>
  bild(breite(text, 2) + 20, 34, (p) => {
    const w = breite(text, 2) + 20;
    kiste(p, 0, 0, w, 34, grund, 3), p.rect(3, 3, w - 6, 28, SCHWARZ), schrift(p, text, 10, 10, 2, () => farbe);
  });

export const turmSechsDeko: Deko = {
  tu_karte: karte,
  tu_geld: geld,
  tu_lagertor: lagertor,
  tu_fachwand: fachwand,
  tu_anlage_zu: () => anlage('zu'),
  tu_anlage_auf: () => anlage('auf'),
  tu_anlage_hin: () => anlage('hin'),
  tu_uplink0: () => sender(false),
  tu_uplink1: () => sender(true),
  tu_kurier0: () => kurier(0),
  tu_kurier1: () => kurier(1),
  tu_geisel_a0: () => geisel(LEUTE.a, 0),
  tu_geisel_a1: () => geisel(LEUTE.a, 1),
  tu_geisel_b0: () => geisel(LEUTE.b, 0),
  tu_geisel_b1: () => geisel(LEUTE.b, 1),
  tu_rennt_a0: () => rennt(LEUTE.a, 0),
  tu_rennt_a1: () => rennt(LEUTE.a, 1),
  tu_rennt_b0: () => rennt(LEUTE.b, 0),
  tu_rennt_b1: () => rennt(LEUTE.b, 1),
  tu_rest_a: () => rest(LEUTE.a),
  tu_rest_b: () => rest(LEUTE.b),
  tu_kamera: () => kamera(false),
  tu_kamera_aus: () => kamera(true),
  tu_lager: () => neon('SECURE STORAGE', '#ffc24a', 3),
  tu_nur_karte: () => tafel('KEYCARD ONLY', AMBER),
  tu_wachraum: () => tafel('SECURITY OFFICE', GRUEN),
};
