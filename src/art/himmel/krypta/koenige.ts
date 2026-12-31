// Der Horizont der Glutkrypta: Sie liegt in einem Krater. Auf seinem Rand aus Basaltsäulen thronen die Aschekönige, haushoch, aus Stein – einer ohne
// Kopf, einer halb eingestürzt, von einem liegt nur noch das Haupt da. Dazwischen brennen Scheiterhaufen, und wer nicht brennt, steckt auf einem Pfahl.
// Hinten im Rauch die Totenstadt: Stufengräber, Grüfte mit Kuppeln, Säulenreihen, Obelisken.
// (Die Mauern der Arena verdecken im Osten und Westen die untersten 40 Punkte, im Süden 30, näher an der Mauer mehr.)
import { mulberry32 } from '../../../core/util';
import { rausch, RUND, stufe } from '../feld';
import { belichte, Ebene, leiche, pfahl, rabe, type Setze, type Zufall, zumMond } from '../riss';
import { FEUER } from './masse';

/** So viel Licht im Bild heißt: glimmt erst im Blutmond (darunter: brennt immer) */
const AUGE = 200;

const oval = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => Math.hypot((x - cx) / rx, (y - cy) / ry);

/** Das Haupt eines Königs: Totenschädel mit Zackenkrone, Kinn bei v = −1. `bart` = so weit reicht er hinab */
function haupt(u: number, v: number, bart: number): readonly [number, number, number?] | null {
  const a = Math.abs(u);
  // Krone: ein Reif, darauf fünf Zacken, die mittlere am längsten
  if (v > 0.55) {
    if (v < 0.92) return a < 0.86 ? [2, Math.abs(v - 0.73) < 0.08 && Math.abs(((u / 0.36 + 9.5) % 1) - 0.5) < 0.25 ? -16 : 22] : null;
    const k = Math.round(u / 0.38),
      lang = 1.95 - Math.abs(k) * 0.24;
    return Math.abs(k) <= 2 && Math.abs(u - k * 0.38 - k * (v - 0.9) * 0.08) < 0.17 * (1 - (v - 0.9) / (lang - 0.9)) + 0.03 && v < lang ? [2, 10] : null;
  }
  const wange = v > -0.15 ? 0.76 : 0.76 - (-0.15 - v) * 0.5;
  if (v > -1 && a < wange) {
    // Augenhöhlen, Nasenloch, Zähne
    const hoehle = oval(a, v - (a - 0.34) * 0.35, 0.34, 0.06, 0.23, 0.25);
    if (hoehle < 1) return [4, -30, hoehle < 0.62 ? AUGE : 0];
    if (v < -0.16 && v > -0.42 && a < 0.05 + (-0.16 - v) * 0.4) return [4, -30];
    if (v < -0.56 && v > -0.74 && a < 0.42) return [Math.floor((u + 3) / 0.14) % 2 ? 5 : 6, Math.floor((u + 3) / 0.14) % 2 ? 36 : -26];
    // Brauenwulst und Jochbein fangen das Licht
    return [3, v > 0.3 ? 14 : v < -0.12 && v > -0.34 && a > 0.36 ? 44 : 30];
  }
  // der Bart: drei Strähnen aus Stein
  if (bart && v <= -0.74 && v > -bart) {
    const breit = 0.62 * (1 - (-0.74 - v) / (bart - 0.6));
    if (a < breit) return [Math.floor((u + 3) / 0.24) % 2 ? 7 : 8, Math.floor((u + 3) / 0.24) % 2 ? 4 : -6];
  }
  return null;
}

/** Ein thronender König, von vorn; `s` = Maßstab (1 = 88 Punkte hoch) */
function koenig(e: Ebene, m: number, boden: number, s: number, mitHaupt: boolean): void {
  const X = (v: number): number => m + v * s,
    Y = (v: number): number => boden + v * s;
  const strich = (x0: number, y0: number, x1: number, y1: number, d: number, d1 = d): void => e.strich(X(x0), Y(y0), X(x1), Y(y1), d * s, d1 * s);
  // Lehne: hoch, mit Zinnen und zwei Schlitzen, durch die der Brand scheint
  e.neu(-6);
  e.block(X(-19), X(19), (x) => Y(62 + 9 * (1 - Math.abs(x + 0.5 - m) / (19 * s))));
  for (const q of [-19, 16]) {
    e.block(X(q), X(q + 3), Y(72));
    strich(q + 1.5, 70, q + 1.5, 80, 2, 1);
  }
  for (const q of [-15, 12.5]) e.bogen(Math.floor(X(q)), Math.floor(Y(38)), Math.max(2, Math.round(2.6 * s)), Math.floor(21 * s));
  // Rumpf: ein Brustkorb unter dem Mantel
  e.neu(4);
  e.block(X(-13), X(13), (x) => Y(56 - 5 * (Math.abs(x + 0.5 - m) / (13 * s)) ** 2), Y(26));
  for (let k = 0; k < 4; k++) {
    e.neu(-20);
    for (const q of [-1, 1]) strich(q * 2.5, 48 - k * 5, q * 9, 45.5 - k * 5, 1.6);
  }
  // Mantel über den Knien, die Schienbeine darunter
  for (const q of [-1, 1]) {
    e.neu(16);
    e.block(X(q < 0 ? -14 : 2), X(q < 0 ? -2 : 14), (x) => Y(33 - 5 * (Math.abs(x + 0.5 - X(q * 8)) / (6 * s)) ** 2));
    e.neu(-4);
    e.block(X(q < 0 ? -13 : 3), X(q < 0 ? -3 : 13), Y(24));
    e.neu(-18);
    for (const f of [5.5, 9]) strich(q * f, 0, q * f, 22, 1.2);
  }
  // Armlehnen mit Schädeln darauf
  for (const q of [-1, 1]) {
    e.neu(2);
    e.block(X(q < 0 ? -25 : 15), X(q < 0 ? -15 : 25), Y(27));
    e.neu(-14);
    e.block(X(q < 0 ? -23 : 17), X(q < 0 ? -17 : 23), Y(20), Y(4));
  }
  // Arme: von der Schulter zum Ellbogen, die Klauen über der Lehne
  for (const q of [-1, 1]) {
    e.neu(8);
    strich(q * 15, 50, q * 20, 37, 7, 5.5);
    strich(q * 20, 37, q * 19.5, 28, 5, 5);
    e.neu(20);
    for (const f of [-2.4, 0, 2.4]) strich(q * 20 + f, 29, q * 20 + f, 23.5, 1.6, 1);
    // Schulterstücke mit Dornen
    e.neu(20);
    for (let y = -6; y <= 6; y++) for (let x = -7; x <= 7; x++) if (oval(x, y, 0, 0, 7, 5.6) < 1 && y > -4) e.block(X(q * 14.5 + x), X(q * 14.5 + x) + 1, Y(52 + y) + 1, Y(52 + y));
    for (const [a, h] of [[-3, 6], [1, 9], [5, 6]]) strich(q * (14.5 + a), 56, q * (14.5 + a * 1.4), 56 + h, 2, 1);
  }
  // das Schwert steht zwischen den Knien
  e.neu(26);
  strich(0, 0, 0, 36, 3);
  strich(-6, 36, 6.5, 36, 2.4);
  strich(0, 36, 0, 43, 2);
  if (mitHaupt) e.gedreht(X(0), Y(64), 11 * s, 0, 2.2, (u, v) => haupt(u, v, 2.1));
  else {
    // der Hals ist abgeschlagen
    e.neu(12);
    e.block(X(-4), X(4), (x) => Y(58 + 3 * rausch(x * 0.7, 0, 999, 31)));
  }
}

/** Ein Wächter in Kapuze und langem Gewand, die Lanze neben sich */
function waechter(e: Ebene, m: number, boden: number, h: number, s: number): void {
  e.neu(2);
  e.block(m - h * 0.2, m + h * 0.2, (x) => boden + h * (0.8 - 0.75 * Math.max(0, Math.abs(x + 0.5 - m) / (h * 0.2) - 0.45)));
  e.neu(-14);
  for (const q of [-0.09, 0.02, 0.1]) e.strich(m + q * h, boden, m + q * h * 0.7, boden + h * 0.55, 1.4);
  e.neu(12);
  for (let y = 0; y < h * 0.3; y++) {
    const b = h * 0.115 * Math.sqrt(Math.max(0, 1 - (y / (h * 0.3)) ** 2)) + 0.5;
    e.block(m - b, m + b, boden + h * 0.72 + y + 1, boden + h * 0.72 + y);
  }
  // in der Kapuze ist nichts, oder doch
  e.neu(-30);
  e.block(m - h * 0.055, m + h * 0.055, boden + h * 0.88, boden + h * 0.74);
  for (const q of [-1, 1]) e.fenster(Math.floor(m + q * h * 0.03 - 0.5), Math.floor(boden + h * 0.82), 1, 1, AUGE);
  e.neu(10);
  e.strich(m + s * h * 0.26, boden, m + s * h * 0.26, boden + h * 1.12, 1.6);
  e.strich(m + s * h * 0.26, boden + h * 1.08, m + s * h * 0.26, boden + h * 1.24, 3.4, 1);
}

/** Scheiterhaufen: geschichtete Stämme, am Pfahl darüber ein Gefesselter (die Flammen malt der Shader) */
function scheiter(e: Ebene, r: Zufall, m: number, boden: number, breit: number): void {
  for (let k = 0; k < 4; k++) {
    e.neu(k % 2 ? 6 : -6);
    const b = breit * (1.25 - k * 0.2);
    e.block(m - b, m + b, boden + (k + 1) * 3, boden + k * 3 - (k ? 0 : 8));
    if (k % 2) for (let x = m - b + 1; x < m + b; x += 4) e.neu(r() < 0.5 ? 16 : -10).block(x, x + 2, boden + (k + 1) * 3, boden + k * 3);
  }
  e.neu();
  e.strich(m, boden, m, boden + 33, 2);
  e.neu(4);
  // Kopf auf der Brust, die Arme nach hinten gebunden, die Beine schleifen
  e.block(m - 2, m + 2, boden + 31, boden + 27);
  e.block(m - 3, m + 3, boden + 27, boden + 18);
  e.strich(m - 3, boden + 26, m - 5, boden + 19);
  e.strich(m + 3, boden + 26, m + 5, boden + 19);
  e.block(m - 2, m, boden + 18, boden + 10);
  e.block(m + 1, m + 3, boden + 18, boden + 11);
}

/** Käfig am Galgen, darin hockt, was davon übrig ist */
function kaefig(e: Ebene, x: number, boden: number, h: number, s: number): void {
  e.neu();
  const o = boden + h;
  e.strich(x, boden - 6, x, o + 2, 2);
  e.strich(x - s * 3, o, x + s * 15, o, 2);
  e.strich(x, o - 7, x + s * 7, o);
  const m = x + s * 11;
  e.strich(m, o - 5, m, o);
  for (const q of [-4, -1, 2, 4]) e.strich(m + q, o - 20, m + q * 0.5, o - 5);
  for (const y of [-20, -13, -6]) e.strich(m - (y === -6 ? 2 : 4), o + y, m + (y === -6 ? 2 : 4), o + y);
  e.block(m - 2, m + 2, o - 14, o - 20);
  e.block(m - 1, m + 2, o - 10, o - 14);
}

// ---- hinten: die Totenstadt

function stufengrab(e: Ebene, m: number, breit: number, h: number, stufen: number): void {
  for (let k = 0; k < stufen; k++) {
    e.neu(k % 2 ? 4 : 0);
    const b = breit * (1 - k / (stufen + 0.6)) * 0.5;
    e.block(m - b, m + b, (h * (k + 1)) / stufen, k ? (h * k) / stufen : 0);
  }
  // die Treppe in der Mitte, oben das Haus für den Toten
  e.neu(-14);
  e.block(m - 3, m + 3, h * 0.98);
  e.neu(6);
  e.block(m - 6, m + 6, h + 10, h);
  e.bogen(m - 1, h, 3, 7);
}

function kuppelgrab(e: Ebene, r: Zufall, m: number, b: number, h: number, kaputt: boolean): void {
  e.neu();
  e.block(m - b, m + b, h);
  for (let x = m - b + 2; x < m + b - 3; x += 5) e.bogen(x, h * 0.5, 2, h * 0.38);
  e.neu(4);
  e.block(m - b - 1, m + b + 1, h + 2, h);
  e.neu();
  e.block(m - b * 0.8, m + b * 0.8, (x) => {
    const q = (x + 0.5 - m) / (b * 0.8);
    return h + 2 + b * 0.8 * Math.sqrt(Math.max(0, 1 - q * q)) - (kaputt && q > 0.05 ? 7 + r() * 5 + q * 6 : 0);
  });
  if (!kaputt) e.strich(m, h + b * 0.7, m, h + b * 0.8 + 9, 2, 1);
}

function obelisk(e: Ebene, m: number, h: number, w: number, schief = 0): void {
  e.neu(4);
  e.strich(m, 0, m + schief, h, w, w * 0.62);
  e.strich(m + schief, h, m + schief * 1.05, h + w * 1.3, w * 0.62, 1);
}

/** Säulenreihe, der hier und da eine Säule fehlt; das Gebälk liegt nur noch stellenweise auf */
function saeulen(e: Ebene, r: Zufall, x: number, n: number, h: number): void {
  let vorher = false;
  for (let k = 0; k < n; k++) {
    const ganz = r() < 0.68,
      q = x + k * 8;
    e.neu(4);
    e.block(q, q + 3, ganz ? h : h * (0.45 + r() * 0.35));
    if (ganz) e.block(q - 1, q + 4, h, h - 2);
    if (ganz && vorher) e.neu().block(q - 9, q + 4, h + 4 - r() * 2, h);
    vorher = ganz;
  }
}

function hinten(): Ebene {
  const e = new Ebene(),
    r = mulberry32(1307);
  e.neu();
  e.block(0, RUND, (x) => 30 + 13 * rausch(x / 64, 0, 24, 1) + 4 * rausch(x / 9.6, 0, 160, 2));
  for (let x = 0; x < RUND; x += 34 + Math.floor(r() * 30)) {
    const a = r(),
      h = 40 + r() * 16;
    if (a < 0.3) kuppelgrab(e, r, x, 9 + Math.floor(r() * 6), h, r() < 0.4);
    else if (a < 0.55) obelisk(e, x, h + 14, 4 + r() * 2, (r() - 0.5) * 6);
    else if (a < 0.8) saeulen(e, r, x, 3 + Math.floor(r() * 4), h + 6);
    else stufengrab(e, x, 44 + r() * 16, h + 2, 4);
  }
  stufengrab(e, 806, 118, 84, 7);
  kuppelgrab(e, r, 112, 20, 58, false);
  saeulen(e, r, 1424, 8, 62);
  obelisk(e, 1396, 82, 7);
  obelisk(e, 5, 88, 7, -3);
  kuppelgrab(e, r, 620, 17, 56, true);
  obelisk(e, 598, 78, 6, 2);
  obelisk(e, 722, 72, 6, 5);
  stufengrab(e, 1290, 70, 62, 5);
  stufengrab(e, 1010, 64, 58, 5);
  saeulen(e, r, 890, 7, 58);
  // hier und da brennt noch ein Totenlicht
  for (let x = 12; x < RUND; x += 40 + Math.floor(r() * 60)) e.fenster(x, 38 + Math.floor(r() * 12), 1, 2, 70 + r() * 50);
  return e;
}

function vorn(): Ebene {
  const e = new Ebene(),
    r = mulberry32(99);
  // im Süden liegt der Rand tiefer (dort sieht man weiter hinab), unter dem Mond auch: davor steht die Maske
  const rand = (x: number): number => {
    const sued = Math.min(1, Math.abs(((x - 384 + RUND * 1.5) % RUND) - RUND / 2) / 230),
      nord = Math.min(1, Math.abs(zumMond(x)) / 200);
    return 20 + 17 * sued * (0.6 + 0.4 * nord) + 12 * rausch(x / 48, 0, 32, 3) * nord;
  };
  // Basaltsäulen, eine neben der anderen, jede anders hoch
  for (let x = 0; x < RUND; ) {
    const w = Math.min(RUND - x, 3 + Math.floor(r() * 3));
    const zacke = r() < 0.12 ? 5 + r() * 8 : 0;
    const h = rand(x) + (r() - 0.5) * 7 + zacke;
    e.neu((r() - 0.5) * 16);
    const kipp = r() < 0.5 ? 1 : -1;
    e.block(x, x + w, (q) => h + (kipp * (q - x)) / 1.6);
    x += w;
  }
  const b = (x: number): number => Math.floor(rand(x));
  // Süden: drei Throne, dem Altar zugewandt
  koenig(e, 384, 24, 1.06, true);
  koenig(e, 304, b(304) - 3, 0.8, false);
  koenig(e, 468, b(468) - 4, 0.84, true);
  // ... der dritte ist schräg heruntergebrochen
  for (let x = 440; x < 500; x++) {
    const bruch = b(468) + 74 - Math.max(0, x - 455) * 1.15 + 6 * rausch(x * 0.4, 0, 999, 41) + (x % 3);
    for (let y = Math.floor(bruch); y < 150; y++) e.loch(x, y);
  }
  for (const [x, h] of [[500, 9], [508, 6], [516, 4]]) e.neu(6).block(x, x + 7, (q) => b(x) + h - Math.abs(q - x - 3));
  // Westen: das gestürzte Haupt, zur Seite gerollt, die Krone im Geröll
  e.neu();
  e.gedreht(722, 67, 28, 0.62, 2.1, (u, v) => haupt(u, v, 0));
  for (let x = 684; x < 768; x += 5) e.neu((r() - 0.5) * 20).block(x, x + 6, b(x) + 1 + r() * 7 + 3 * stufe(40, 0, Math.abs(x - 726)));
  rabe(e, 736, 91);
  // Osten: hier wird verbrannt. (Der Stoß im Süden brennt für sich: die Aschegrube)
  for (const [x, y, w, rauch] of FEUER) if (w < 20 && x !== 806) scheiter(e, r, x, y - 9, w * (0.9 + 0.1 * rauch));
  // Wächter zu beiden Seiten der Maske und im Osten
  waechter(e, 1010, b(1010) - 4, 58, -1);
  waechter(e, 1316, b(1316) - 4, 58, 1);
  waechter(e, 150, b(150) - 4, 62, 1);
  waechter(e, 884, b(884) - 4, 54, -1);
  for (const [x, h, s] of [[64, 27, 1], [120, 22, -1], [1470, 26, -1], [1446, 20, 1], [1528, 24, 1], [536, 23, 1], [586, 26, -1], [640, 22, 1], [850, 25, -1], [926, 28, 1], [946, 21, -1], [1364, 25, 1], [1384, 19, -1], [262, 20, 1], [1262, 18, 1], [1050, 20, -1]] as const) pfahl(e, x, b(x), h, s);
  kaefig(e, 1410, b(1410), 42, 1);
  kaefig(e, 968, b(968), 40, -1);
  kaefig(e, 184, b(184), 40, -1);
  e.neu();
  e.strich(552 + 60, b(612) - 4, 612, b(612) + 38, 2);
  e.strich(598, b(612) + 37, 616, b(612) + 37, 2);
  leiche(e, 602, b(612) + 36, 6, 1);
  return e;
}

/** Malt den Horizont. Licht unter 128 brennt immer, darüber glimmt es erst im Blutmond */
export function koenige(setze: Setze): void {
  belichte(setze, hinten(), vorn());
}
