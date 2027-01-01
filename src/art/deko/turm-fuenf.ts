// Corvin Tower: was in der Poststelle, im Callcenter, in der Sicherheitszentrale und im Maschinenraum der Aufzüge steht, hängt und fährt.
// 64 Bildpunkte je Schritt, Licht von links oben.
import { emi, hex, Pix, ramp } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { bild, breite, etage, kiste, neon, schrift } from './buero';
import type { Deko } from './werkzeug';

const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const PANZER = ramp('#0f141a', '#1a222b', '#28333f', '#394755', '#4f5f6e', '#6c7d8c', '#93a4b2');
const KRAFT = ramp('#24180c', '#3e2a15', '#5c4022', '#7d5932', '#9c7346', '#ba905f', '#d6b183');
const BLAU = ramp('#070d1c', '#0c1830', '#132649', '#1c3867', '#2a4f88', '#4470ab');
const GELB = ramp('#2e2206', '#56400b', '#866413', '#b58a1e', '#dcb23a', '#f6da7a');
const OCKER = ramp('#201505', '#3b280a', '#5d4112', '#82601f', '#a88136', '#caa55a');
const MESSING = ramp('#3d2a0e', '#6b4c19', '#9a7126', '#c8983a', '#ecc664', '#fff0b0');
const PAPIER = ramp('#6a665c', '#938e81', '#b8b3a5', '#d5d1c5', '#ebe8df', '#fbfaf5');
const SACK = ramp('#2c2a1e', '#474430', '#656146', '#857f5f', '#a59e7c');
const PLANE = ramp('#06080a', '#0e1114', '#191e22', '#282f35', '#3c464e', '#5a6770');
const FLIEDER = ramp('#1a0f24', '#291836', '#452b6c', '#654497', '#8b66bf', '#b493dc');
const ANZUG = ramp('#07090c', '#10141a', '#1b212a', '#29313d', '#3a4553');
const HEMD = ramp('#4c5554', '#727d7b', '#98a3a0', '#bcc6c2', '#dbe3df');
const ORANGE = ramp('#3a1806', '#66300c', '#984a14', '#c46a24', '#e29046');
const HAUT = ramp('#3a3634', '#625a53', '#8a7f73', '#aa9f90', '#c5bcab');
const HAAR = ramp('#0b0706', '#1c120e', '#312019', '#493126');
const BLUT = ramp('#22060a', '#3e090d', '#5e1014', '#84191d');
const KOHLE = ramp('#050505', '#0c0c0e', '#17181b', '#26282c', '#3b3e44', '#565a61');
const SCHWARZ = hex('#050608');

const rinnt = (p: Pix, ...wo: [number, number, number][]): void => {
  for (const [x, y, l] of wo) p.rect(x, y, 2, l, BLUT[2]), p.rect(x, y + l - 2, 2, 3, BLUT[3]);
};
/** Ein Toter auf einem Drehstuhl, von vorn (72 × 112); den Kopf malt, wer ihn braucht */
const sitzt = (p: Pix, jacke: number[], hose: number[], lehne: number[]): void => {
  p.capsule(36, 32, 36, 66, 19, 17, lehne), p.rect(34, 84, 5, 18, STAHL[3]);
  for (const x of [16, 36, 56]) p.capsule(36, 99, x, 106, 2, 2, STAHL), p.ball(x, 108, 3, 3, KOHLE);
  p.capsule(36, 44, 36, 72, 14, 13, jacke);
  p.capsule(28, 76, 22, 84, 7, 6, hose), p.capsule(44, 76, 50, 84, 7, 6, hose), p.capsule(22, 84, 21, 100, 5, 4, hose), p.capsule(50, 84, 51, 100, 5, 4, hose);
  p.ball(19, 103, 6, 3.4, KOHLE), p.ball(53, 103, 6, 3.4, KOHLE);
};
const kopf = (p: Pix, x: number, y: number, haar = HAAR): void => {
  p.ball(x, y, 9, 10, HAUT), p.ball(x - 1, y - 6, 9.6, 6, haar), p.disc(x - 3.4, y + 1, 2, 2.2, SCHWARZ), p.disc(x + 3.6, y + 1, 2, 2.2, SCHWARZ), p.disc(x, y + 7, 2.8, 2, SCHWARZ);
};

// ---------------------------------------------------------------- Poststelle

const paket = (art: 0 | 1): Pix =>
  bild(art ? 46 : 50, art ? 34 : 42, (p) => {
    const [w, h] = art ? [44, 32] : [48, 40];
    for (let y = 0; y < 9; y++) p.rect(1 + Math.round((9 - y) * 0.5), 1 + y, w - (9 - y), 1, KRAFT[5]);
    kiste(p, 1, 10, w, h - 10, KRAFT, 3);
    p.rect(w / 2 - 3, 1, 7, h, KRAFT[6]), p.rect(w / 2 - 3, 10, 1, h - 10, KRAFT[4]);
    p.rect(5, 15, 13, 9, PAPIER[5]), p.rect(7, 17, 9, 1, SCHWARZ), p.rect(7, 19, 6, 1, SCHWARZ), p.rect(w - 11, 14, 7, 7, art ? BLAU[4] : GELB[4]);
    if (art) p.disc(30, h - 1, 11, 2.4, BLUT[2]), rinnt(p, [27, 20, 10], [33, 24, 7]);
  });
/** Eine Rolle, verschnürt – sie ist ein wenig zu weich */
const rolle = (): Pix =>
  bild(50, 34, (p) => {
    p.capsule(12, 22, 38, 22, 10, 10, SACK), p.disc(39, 22, 7, 9, SACK[1]), p.disc(39, 22, 4, 6, KRAFT[3]);
    for (const x of [14, 24, 33]) p.rect(x, 12, 2, 20, KRAFT[6]);
    p.rect(17, 15, 9, 7, PAPIER[5]), p.rect(18, 17, 6, 1, SCHWARZ);
  });
/** Auch das wird zugestellt: ein Sack mit Reißverschluss und Adresse */
const leichensack = (): Pix =>
  bild(98, 34, (p) => {
    p.capsule(16, 22, 82, 23, 11, 9, PLANE), p.ball(13, 20, 10, 9, PLANE), p.ball(48, 18, 18, 9, PLANE), p.ball(85, 19, 7, 9, PLANE);
    for (let x = 8; x < 90; x++) p.set(x, 13 + Math.sin(x * 0.07) * 2, STAHL[x % 3 ? 4 : 6]);
    p.rect(33, 16, 34, 12, PAPIER[5]), schrift(p, 'FL 40', 35, 19, 1, () => BLAU[2]), rinnt(p, [74, 24, 6]);
  });
/** Postsack, offen, es quillt */
const postsack = (): Pix =>
  bild(66, 82, (p) => {
    const rng = mulberry32(5001);
    for (let y = 20; y < 80; y++) {
      const b = 17 + Math.sin((y - 14) * 0.045) * 13;
      for (let q = -b; q <= b; q++) p.set(33 + q, y, SACK[Math.max(0, Math.min(4, Math.floor(2.6 - (q / b) * 1.5 + Math.sin(q * 0.5 + y * 0.06) * 0.7)))]);
    }
    for (let i = 0; i < 17; i++) {
      const x = 15 + rng() * 26,
        y = 5 + rng() * 15;
      p.rect(x, y, 14, 9, PAPIER[3 + (i % 3)]), p.rect(x, y + 8, 14, 1, PAPIER[0]), p.rect(x + 10, y + 1, 3, 3, BLAU[4]);
    }
    p.ball(33, 23, 20, 4, SACK), schrift(p, 'MAIL', 19, 46, 1, () => BLAU[1]), p.rect(18, 55, 30, 2, BLAU[1]);
    p.disc(44, 74, 9, 5, BLUT[1]);
  });
/** Rollwagen mit Fächern */
const postwagen = (): Pix =>
  bild(94, 88, (p) => {
    for (const x of [10, 82]) p.rect(x, 4, 3, 74, STAHL[4]), p.rect(x, 4, 1, 74, STAHL[6]), p.ball(x + 1, 82, 5, 5, KOHLE);
    for (const y of [22, 46, 70]) kiste(p, 8, y, 80, 6, BLAU, 3);
    const rng = mulberry32(5011);
    for (const y of [22, 46, 70]) for (let x = 14; x < 78; ) {
      const w = 5 + Math.floor(rng() * 12),
        h = 6 + Math.floor(rng() * 11);
      if (rng() < 0.84) kiste(p, x, y - h, w, h, rng() < 0.6 ? KRAFT : PAPIER, 3);
      x += w + 1;
    }
    p.ball(44, 64, 7, 7, HAUT), p.ball(43, 60, 7, 4, HAAR), p.disc(41, 65, 1.6, 1.8, SCHWARZ), p.disc(47, 65, 1.6, 1.8, SCHWARZ), p.rect(40, 69, 8, 1, SCHWARZ);
    rinnt(p, [43, 76, 8]);
  });
/** Der Mann an der Annahme: über und über frankiert */
const bote = (): Pix =>
  bild(72, 84, (p) => {
    p.capsule(30, 62, 12, 76, 7, 6, BLAU), p.capsule(42, 62, 60, 76, 7, 6, BLAU), p.ball(8, 78, 7, 5, KOHLE), p.ball(65, 78, 7, 5, KOHLE);
    p.capsule(36, 38, 36, 60, 14, 13, BLAU), p.tri(30, 27, 43, 27, 36, 48, HEMD[3]);
    p.capsule(24, 38, 13, 58, 5, 4, BLAU), p.capsule(49, 38, 58, 60, 5, 4, BLAU), p.ball(12, 62, 4, 4, HAUT), p.ball(59, 64, 4, 4, HAUT);
    kopf(p, 36, 18), p.rect(25, 7, 22, 5, BLAU[2]), p.rect(25, 12, 24, 2, KOHLE[2]), p.rect(34, 7, 5, 4, GELB[4]);
    for (const [x, y, k] of [[29, 17, 0], [38, 22, 1], [27, 42, 2], [38, 50, 0], [32, 58, 1], [45, 41, 1], [20, 68, 2], [50, 69, 0]]) p.rect(x, y, 6, 7, PAPIER[5]), p.rect(x + 1, y + 1, 4, 5, [GELB[3], BLAU[4], FLIEDER[4]][k]);
    rinnt(p, [34, 29, 12], [41, 31, 20]);
  });
const briefe = (): Pix =>
  bild(112, 80, (p) => {
    const rng = mulberry32(5021);
    for (let i = 0; i < 15; i++) {
      const x = 3 + rng() * 78,
        y = 3 + rng() * 56;
      p.rect(x + 1, y + 1, 25, 15, PAPIER[0]), p.rect(x, y, 25, 15, PAPIER[3 + (i % 3)]), p.rect(x + 19, y + 2, 4, 5, [BLAU[4], GELB[4], FLIEDER[4]][i % 3]);
      if (i % 2) p.line(x, y, x + 12, y + 8, PAPIER[1]), p.line(x + 24, y, x + 12, y + 8, PAPIER[1]);
      else p.rect(x + 5, y + 8, 11, 1, KOHLE[3]), p.rect(x + 5, y + 10, 8, 1, KOHLE[3]);
    }
    p.disc(40, 44, 13, 8, BLUT[1]), p.disc(39, 43, 9, 5, BLUT[2]);
  }, false);
/** Rohrpostbüchse an ihrem Rohr, von der Decke */
const rohrpost = (): Pix =>
  bild(44, 116, (p) => {
    for (let y = 0; y < 76; y++) for (let x = 14; x < 30; x++) p.set(x, y, MESSING[Math.max(0, Math.min(5, Math.floor(Math.sin(((x - 13) / 17) * 3.14) * 4.4 - (x - 14) * 0.08)))]);
    for (const y of [12, 50, 74]) kiste(p, 11, y, 22, 5, STAHL, 4);
    p.capsule(22, 88, 22, 102, 8, 8, KRAFT), p.rect(14, 84, 16, 4, MESSING[4]), p.rect(14, 102, 16, 4, MESSING[3]), p.rect(18, 90, 8, 8, emi('#ffe0a0')), p.disc(22, 94, 2, 3, SCHWARZ);
  });
/** Wo das Band in der Wand verschwindet: Streifen aus Gummi, hinter denen es dunkel ist */
const klappe = (): Pix =>
  bild(128, 92, (p) => {
    kiste(p, 0, 0, 128, 92, STAHL, 3), p.rect(8, 16, 112, 76, SCHWARZ);
    for (let i = 0; i < 9; i++) kiste(p, 8 + i * 12.5, 16, 12, 62 + ((i * 5) % 4) * 3, KOHLE, 3);
    for (let x = 0; x < 128; x++) for (let y = 3; y < 12; y++) p.set(x, y, (x + y) % 16 < 8 ? GELB[3] : SCHWARZ);
    rinnt(p, [44, 52, 26], [50, 60, 20], [86, 40, 18]);
  });

// ---------------------------------------------------------------- Callcenter

/** Immer noch im Gespräch: das Kabel läuft dreimal um den Hals */
const anruf = (): Pix =>
  bild(72, 112, (p) => {
    sitzt(p, HEMD, ANZUG, FLIEDER), p.tri(30, 32, 43, 32, 36, 62, FLIEDER[3]);
    p.capsule(23, 44, 17, 64, 5, 4, HEMD), p.ball(17, 68, 3.6, 4, HAUT), p.capsule(49, 44, 54, 58, 5, 4, HEMD), p.ball(55, 61, 3.6, 4, HAUT);
    kopf(p, 34, 21);
    for (let k = 0; k <= 20; k++) p.rect(33 + Math.cos(3.14 + (k / 20) * 3.14) * 11, 19 + Math.sin(3.14 + (k / 20) * 3.14) * 12, 2, 2, KOHLE[4]);
    p.ball(24, 22, 3, 4.4, KOHLE), p.ball(45, 22, 3, 4.4, KOHLE), p.line(24, 26, 30, 31, KOHLE[5]), p.ball(31, 31, 1.6, 1.6, KOHLE), p.disc(24, 20, 1.2, 1.2, emi('#b58cff'));
    for (const y of [33, 36, 39]) p.rect(28, y, 15, 2, KOHLE[2]), p.rect(28, y, 15, 1, KOHLE[5]);
    p.line(42, 40, 62, 74, KOHLE[4]), p.line(62, 74, 58, 100, KOHLE[4]), rinnt(p, [33, 42, 18], [39, 42, 28]);
  });
/** ... und eine, die aufgelegt hat: Kopf auf der Brust, der Hörer hängt */
const aufgelegt = (): Pix =>
  bild(72, 112, (p) => {
    sitzt(p, FLIEDER, ANZUG, KOHLE);
    p.capsule(23, 44, 13, 72, 5, 4, FLIEDER), p.capsule(49, 44, 59, 72, 5, 4, FLIEDER), p.ball(12, 76, 3.6, 4, HAUT), p.ball(60, 76, 3.6, 4, HAUT);
    p.ball(36, 31, 9, 9, HAUT), p.ball(36, 26, 11, 9, HAAR), p.capsule(26, 28, 25, 46, 4, 2, HAAR), p.capsule(46, 28, 47, 46, 4, 2, HAAR);
    rinnt(p, [32, 40, 26], [38, 40, 34], [42, 42, 16]);
    for (let y = 0; y < 26; y++) p.rect(62 + Math.sin(y * 1.1) * 2, 76 + y, 2, 1, KOHLE[5]);
    p.capsule(60, 100, 66, 107, 3, 3, KOHLE);
  });
/** Tischtelefon; die Lampe blinkt, und blinkt */
const telefon = (an: boolean): Pix =>
  bild(34, 22, (p) => {
    p.tri(2, 20, 32, 20, 8, 7, KOHLE[3]), p.tri(32, 20, 27, 7, 8, 7, KOHLE[3]), p.rect(2, 19, 30, 2, KOHLE[1]);
    p.capsule(8, 6, 26, 6, 3, 3, KOHLE), p.ball(7, 8, 4, 3.4, KOHLE), p.ball(27, 8, 4, 3.4, KOHLE);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) p.rect(11 + i * 4, 12 + j * 2.4, 2, 1, PAPIER[2]);
    p.rect(24, 13, 4, 4, an ? emi('#d2a8ff') : FLIEDER[2]);
  });
/** Der Teamleiter, mit Megafon */
const leiter = (): Pix =>
  bild(84, 86, (p) => {
    p.capsule(34, 64, 14, 78, 7, 6, ANZUG), p.capsule(46, 64, 66, 78, 7, 6, ANZUG), p.ball(10, 80, 7, 5, KOHLE), p.ball(71, 80, 7, 5, KOHLE);
    p.capsule(40, 40, 40, 62, 15, 14, ANZUG), p.tri(33, 28, 48, 28, 40, 54, HEMD[4]), p.rect(39, 32, 3, 20, FLIEDER[4]);
    p.capsule(26, 40, 16, 60, 5, 4, ANZUG), p.ball(15, 64, 4, 4, HAUT), p.capsule(54, 40, 66, 52, 5, 4, ANZUG);
    kopf(p, 40, 19);
    // das Megafon steckt, wo es sonst nur davor war
    p.tri(40, 26, 80, 10, 80, 44, GELB[3]), p.tri(40, 26, 80, 10, 78, 20, GELB[5]), p.disc(80, 27, 3, 16, GELB[1]), p.rect(56, 34, 6, 12, KOHLE[3]);
    rinnt(p, [37, 29, 24], [43, 32, 30], [32, 40, 14]);
  });
/** Die große Tafel: zwei Felder, in die schirm.ts die Zahlen setzt */
const warteschleife = (): Pix =>
  bild(300, 120, (p) => {
    kiste(p, 0, 0, 300, 120, KOHLE, 2), p.rect(4, 4, 292, 112, SCHWARZ);
    schrift(p, 'YOUR CALL IS IMPORTANT TO US', 150 - breite('YOUR CALL IS IMPORTANT TO US', 1) / 2, 9, 1, () => emi('#8a62c8'));
    for (const [t, x] of [['ON THE LINE', 75], ['HUNG UP', 225]] as const) schrift(p, t, x - breite(t, 2) / 2, 24, 2, () => emi('#c9a2ff'));
    for (const x of [18, 168]) p.rect(x, 44, 114, 62, hex('#0e0816')), p.rect(x, 44, 114, 1, hex('#2b1a45'));
    p.rect(149, 24, 2, 84, hex('#2b1a45'));
  });
/** 0 bis 9 nebeneinander, als Leuchtpunkte */
const ziffern = (): Pix => {
  const p = new Pix(240, 44);
  for (let n = 0; n < 10; n++) schrift(p, String(n), n * 24 + 2, 4, 4, (_, y) => emi(y < 18 ? '#fff0c8' : '#ffb43a'));
  return p;
};

// ---------------------------------------------------------------- Sicherheit

/** Selbstschussgeschütz an der Decke: Kugel, zwei Läufe, ein Auge; `aus`: der Rest davon */
const geschuetz = (aus: boolean): Pix =>
  bild(58, 54, (p) => {
    kiste(p, 15, 0, 28, 8, PANZER, 4), p.rect(25, 8, 8, 8, PANZER[2]);
    p.ball(29, 27, 16, 14, PANZER), p.rect(13, 26, 32, 2, PANZER[1]);
    if (aus) {
      p.disc(33, 30, 10, 8, SCHWARZ), p.capsule(18, 34, 8, 50, 2.4, 2, KOHLE), p.line(36, 34, 40, 52, hex('#7a5418')), p.line(33, 36, 30, 53, hex('#2a6a7a'));
      for (const [x, y] of [[30, 29], [36, 32]]) p.disc(x, y, 1.6, 1.6, emi('#ffd28a'));
      return;
    }
    for (const x of [14, 40]) p.rect(x, 30, 5, 20, KOHLE[4]), p.rect(x, 30, 1, 20, STAHL[5]), p.rect(x - 1, 46, 7, 5, KOHLE[3]), p.rect(x + 1, 49, 3, 3, SCHWARZ);
    p.disc(29, 30, 7, 6, SCHWARZ), p.disc(29, 30, 3.4, 3.4, hex('#d8dde0'));
  });
/** Hat gestanden. Was, steht nirgends */
const verhoert = (): Pix =>
  bild(72, 112, (p) => {
    sitzt(p, ORANGE, ORANGE, STAHL);
    for (const y of [50, 62]) p.rect(20, y, 32, 4, KRAFT[2]), p.rect(20, y, 32, 1, KRAFT[4]), p.rect(33, y, 6, 4, STAHL[6]);
    for (const [a, b] of [[23, 16], [49, 56]]) p.capsule(a, 44, b, 66, 5, 4, ORANGE), p.ball(b, 70, 4, 4, HAUT), p.rect(b - 5, 64, 10, 3, STAHL[5]);
    p.ball(36, 22, 9, 10, SACK), p.ball(36, 17, 10, 8, SACK), p.rect(28, 30, 16, 3, KRAFT[2]), p.disc(36, 25, 4, 3, BLUT[1]);
    schrift(p, '20-13', 24, 55, 1, () => SCHWARZ), rinnt(p, [33, 32, 20], [39, 33, 32], [30, 70, 18]);
  });
/** An den Handgelenken aufgehängt, für später */
const gekettet = (): Pix =>
  bild(54, 164, (p) => {
    for (const x of [14, 38]) for (let y = 0; y < 42; y += 5) p.disc(x + (y % 2), y + 2, 2.6, 3, STAHL[4]), p.disc(x + (y % 2), y + 2, 1.2, 1.6, SCHWARZ);
    p.capsule(15, 44, 21, 74, 3.4, 5, ORANGE), p.capsule(39, 44, 33, 74, 3.4, 5, ORANGE), p.ball(15, 42, 3.6, 4, HAUT), p.ball(39, 42, 3.6, 4, HAUT), p.rect(11, 45, 8, 3, STAHL[6]), p.rect(35, 45, 8, 3, STAHL[6]);
    p.capsule(27, 80, 27, 108, 12, 10, ORANGE), p.capsule(22, 110, 20, 148, 6, 4, ORANGE), p.capsule(32, 110, 33, 148, 6, 4, ORANGE), p.ball(19, 153, 4, 6, HAUT), p.ball(34, 153, 4, 6, HAUT);
    p.ball(27, 72, 8, 9, HAUT), p.ball(27, 68, 9, 6, HAAR), rinnt(p, [24, 80, 26], [30, 84, 40], [19, 130, 24]);
  });
/** Der vom Dienst, vor seinen Schirmen; er hat alles gesehen */
const wachmann = (): Pix =>
  bild(72, 112, (p) => {
    sitzt(p, BLAU, ANZUG, KOHLE), p.rect(24, 72, 24, 4, KOHLE[1]), p.rect(33, 72, 6, 4, MESSING[4]), p.rect(41, 46, 5, 6, MESSING[4]);
    p.capsule(23, 44, 16, 66, 5, 4, BLAU), p.capsule(49, 44, 46, 62, 5, 4, BLAU), p.ball(16, 70, 3.6, 4, HAUT), p.ball(43, 64, 3.6, 4, HAUT);
    p.ball(36, 21, 9, 10, HAUT), p.rect(25, 9, 22, 6, BLAU[2]), p.rect(24, 15, 25, 2, KOHLE[2]), p.rect(34, 10, 5, 4, MESSING[4]);
    // zu lange hingesehen
    for (const x of [32, 40]) p.disc(x, 22, 3, 3, emi('#8af0ff')), p.disc(x, 22, 1.2, 1.2, SCHWARZ), rinnt(p, [x - 1, 25, 11]);
    p.disc(36, 29, 2.6, 1.4, SCHWARZ);
  });
const kiste_mun = (): Pix =>
  bild(66, 44, (p) => {
    kiste(p, 2, 10, 62, 32, PANZER, 3), kiste(p, 0, 6, 66, 9, PANZER, 4), p.rect(29, 12, 8, 7, MESSING[3]);
    for (const x of [8, 52]) p.rect(x, 20, 5, 18, PANZER[1]);
    schrift(p, 'AMMO', 22, 25, 1, () => GELB[4]);
  });

// ---------------------------------------------------------------- Maschinenraum

/** Seite eines Gegengewichts: Gusseisenplatten in einem Rahmen, unten klebt, was zu langsam war */
const gewicht = (): Pix => {
  const p = new Pix(128, 108);
  const rng = mulberry32(5101);
  for (let j = 0; j < 6; j++) {
    kiste(p, 6, j * 18, 116, 18, KOHLE, 3 + (j & 1));
    for (let i = 0; i < 30; i++) p.rect(8 + rng() * 110, j * 18 + 2 + rng() * 13, 2, 1, KOHLE[2 + Math.floor(rng() * 3)]);
    schrift(p, '666 KG', 46, j * 18 + 5, 1, () => KOHLE[5]);
  }
  for (const x of [0, 118]) kiste(p, x, 0, 10, 108, OCKER, 3);
  for (let x = 0; x < 128; x++) for (let y = 92; y < 108; y++) p.set(x, y, (x + y) % 24 < 12 ? GELB[3] : SCHWARZ);
  for (let i = 0; i < 26; i++) p.rect(10 + rng() * 104, 88 + rng() * 18, 4 + rng() * 9, 3, BLUT[1 + (i % 3)]);
  for (const [x, y] of [[30, 90], [84, 86]]) rinnt(p, [x, y, 16]);
  return p;
};
/** Wand des Schachts: Beton, Führungsschiene, Halter; ab und zu eine Hand */
const schacht = (): Pix => {
  const p = new Pix(64, 352);
  const rng = mulberry32(5111);
  for (let y = 0; y < 352; y++) for (let x = 0; x < 64; x++) p.set(x, y, [hex('#35322f'), hex('#3f3b37'), hex('#2c2927'), hex('#4a4540')][(y % 44 < 2 ? 2 : Math.floor(rng() * 3.2)) % 4]);
  p.rect(0, 0, 64, 9, OCKER[3]), p.rect(0, 0, 64, 2, OCKER[5]), p.rect(0, 9, 64, 2, SCHWARZ);
  for (let x = 0; x < 64; x++) for (let y = 3; y < 8; y++) if ((x + y) % 16 < 8) p.set(x, y, SCHWARZ);
  p.rect(28, 11, 8, 341, STAHL[3]), p.rect(28, 11, 2, 341, STAHL[6]), p.rect(34, 11, 2, 341, STAHL[1]);
  for (let y = 30; y < 352; y += 64) kiste(p, 18, y, 28, 9, STAHL, 3);
  for (const [x, l] of [[10, 70], [14, 120], [50, 54]]) p.rect(x, 11, 2, l, BLUT[1]);
  return p;
};
/** Die Seilscheibe, über Kopf: Speichen, Rille, und darin steckt noch ein Arm */
const rad = (): Pix =>
  bild(150, 168, (p) => {
    p.rect(66, 0, 18, 26, OCKER[2]), p.rect(66, 0, 4, 26, OCKER[4]), kiste(p, 50, 0, 50, 9, OCKER, 3);
    for (let w = 0; w < 720; w++) {
      const a = (w / 720) * 6.283,
        c = Math.cos(a),
        s = Math.sin(a),
        h = -c * 0.5 - s * 0.7;
      for (let r = 52; r < 66; r += 0.5) p.set(75 + c * r, 92 + s * r, (r > 57 && r < 62 ? KOHLE : OCKER)[Math.max(0, Math.min(5, Math.round((r > 57 && r < 62 ? 2 : 2.6) + h * 1.8)))]);
    }
    for (let i = 0; i < 6; i++) p.capsule(75, 92, 75 + Math.cos(i * 1.047 + 0.3) * 53, 92 + Math.sin(i * 1.047 + 0.3) * 53, 5, 4, OCKER);
    p.ball(75, 92, 14, 14, STAHL), p.ball(75, 92, 7, 7, MESSING);
    for (const x of [11, 15, 136, 140]) p.rect(x, 92, 2, 76, STAHL[4]);
    p.capsule(128, 62, 142, 84, 4, 4, BLAU), p.ball(144, 90, 4, 5, HAUT), rinnt(p, [140, 84, 30], [126, 70, 22], [60, 148, 10]);
  });
/** Der Monteur; die Werkzeugtasche hat er noch um */
const monteur = (): Pix =>
  bild(82, 84, (p) => {
    p.capsule(34, 62, 14, 76, 7, 6, OCKER), p.capsule(46, 62, 66, 74, 7, 6, OCKER), p.ball(10, 78, 7, 5, KOHLE), p.ball(72, 76, 7, 5, KOHLE);
    p.capsule(40, 38, 40, 60, 14, 13, OCKER), p.rect(28, 56, 25, 5, KRAFT[2]), p.rect(46, 56, 10, 13, KRAFT[3]), p.rect(48, 48, 2, 10, STAHL[5]), p.rect(52, 50, 2, 8, STAHL[6]);
    p.capsule(27, 38, 16, 58, 5, 4, OCKER), p.ball(15, 62, 4, 4, HAUT);
    // der andere Arm endet am Ellbogen; ein Seil war schneller
    p.capsule(54, 38, 61, 48, 5, 4, OCKER), p.ball(62, 50, 4.4, 4, BLUT), rinnt(p, [60, 52, 18], [64, 52, 11]);
    kopf(p, 40, 20), p.ball(40, 12, 11, 7, GELB), p.rect(28, 15, 25, 3, GELB[2]), rinnt(p, [36, 28, 16]);
  });
/** Kranhaken, und was daran hängt */
const haken = (): Pix =>
  bild(60, 190, (p) => {
    for (const x of [26, 32]) p.rect(x, 0, 2, 54, STAHL[4]);
    kiste(p, 18, 50, 24, 18, GELB, 3), p.rect(18, 58, 24, 3, SCHWARZ);
    for (let w = -40; w < 200; w += 2) p.ball(30 + Math.cos((w / 180) * 3.14) * 9, 80 + Math.sin((w / 180) * 3.14) * 10, 3, 3, STAHL);
    p.capsule(30, 104, 30, 132, 12, 11, ANZUG), p.capsule(25, 134, 23, 174, 6, 4, ANZUG), p.capsule(36, 134, 38, 174, 6, 4, ANZUG), p.ball(22, 179, 5, 4, KOHLE), p.ball(40, 179, 5, 4, KOHLE);
    p.capsule(19, 102, 11, 138, 4, 3, ANZUG), p.capsule(41, 102, 49, 138, 4, 3, ANZUG), p.ball(11, 142, 3, 4, HAUT), p.ball(49, 142, 3, 4, HAUT);
    p.ball(25, 93, 8, 8, HAUT), p.ball(24, 89, 8.6, 5, HAAR), p.disc(22, 95, 1.6, 1.6, SCHWARZ), rinnt(p, [30, 100, 34], [35, 106, 46], [24, 120, 30]);
  });
/** Warntafel: gelb, und jemand hat darauf gezählt */
const warnt = (): Pix =>
  bild(120, 76, (p) => {
    kiste(p, 0, 0, 120, 76, GELB, 4), p.rect(4, 4, 112, 20, SCHWARZ);
    schrift(p, 'FALLING', 60 - breite('FALLING', 2) / 2, 8, 2, () => GELB[5]);
    schrift(p, 'WEIGHTS', 60 - breite('WEIGHTS', 2) / 2, 30, 2, () => SCHWARZ);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) p.rect(14 + j * 24 + i * 4, 53, 2, 15, KOHLE[1]), i === 3 && p.line(11 + j * 24, 66, 30 + j * 24, 55, KOHLE[1]);
  });

export const turmFuenfDeko: Deko = {
  tu_etage_2: () => etage('02'),
  tu_etage_9: () => etage('09'),
  tu_etage_20: () => etage('20'),
  tu_etage_36: () => etage('36'),
  tu_paket_a: () => paket(0),
  tu_paket_b: () => paket(1),
  tu_paket_c: rolle,
  tu_paket_sack: leichensack,
  tu_postsack: postsack,
  tu_postwagen: postwagen,
  tu_bote: bote,
  tu_briefe: briefe,
  tu_rohrpost: rohrpost,
  tu_klappe: klappe,
  tu_poststelle: () => neon('MAIL ROOM', '#ffc24a', 6),
  tu_zurueck: () => neon('RETURN TO SENDER', '#6ab8ff', 3),
  tu_anruf: anruf,
  tu_aufgelegt: aufgelegt,
  tu_telefon0: () => telefon(true),
  tu_telefon1: () => telefon(false),
  tu_leiter: leiter,
  tu_cares: () => neon('CORVIN CARES', '#c79aff', 6),
  tu_bitte: () => neon('PLEASE HOLD', '#5fd8ff', 4, true),
  tu_warteschleife: warteschleife,
  tu_ziffern: ziffern,
  tu_geschuetz: () => geschuetz(false),
  tu_geschuetz_aus: () => geschuetz(true),
  tu_verhoert: verhoert,
  tu_gekettet: gekettet,
  tu_wachmann: wachmann,
  tu_munkiste: kiste_mun,
  tu_sicherheit: () => neon('SECURITY', '#ffb43a', 6),
  tu_waffenkammer: () => neon('ARMORY', '#5fe0ff', 5),
  tu_umschalten: () => neon('OVERRIDE', '#5fe0ff', 4),
  tu_gewicht: gewicht,
  tu_schacht: schacht,
  tu_rad: rad,
  tu_monteur: monteur,
  tu_haken: haken,
  tu_gewichtswarnung: warnt,
  tu_maschinenraum: () => neon('MACHINE ROOM', '#ffc24a', 5),
};
