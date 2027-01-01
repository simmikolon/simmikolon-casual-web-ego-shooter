// Corvin Tower: was in Hotel, Aquarium, Casino und Kapelle steht, hängt und schwimmt. 64 Bildpunkte je Schritt, das Licht kommt von links oben.
import { emi, hex, Pix, ramp } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { automat } from '../tiles/fein/turm-drei';
import { bild, etage, kiste, neon, schrift } from './buero';
import type { Deko } from './werkzeug';

const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const MESSING = ramp('#3d2a0e', '#6b4c19', '#9a7126', '#c8983a', '#ecc664', '#fff0b0');
const NUSS = ramp('#120907', '#22110c', '#371c12', '#50291a', '#6b3a24', '#885034');
const LACK = ramp('#040406', '#0a0a10', '#14141c', '#21212c', '#353544', '#55556a');
const LEINEN = ramp('#4c4a46', '#736f67', '#9b958a', '#beb7a9', '#dbd4c6', '#f2ecdf');
const KLEID = ramp('#1c0a22', '#35133d', '#542060', '#763488', '#9c56ae');
const HAUT = ramp('#3a3634', '#625a53', '#8a7f73', '#aa9f90', '#c5bcab');
const HAAR = ramp('#0b0706', '#1c120e', '#312019', '#493126');
const BLUT = ramp('#22060a', '#3e090d', '#5e1014', '#84191d');
const LEDER = ramp('#180d08', '#2f1a0f', '#4c2b18', '#6c4024', '#8f5a34', '#b27a4c');
const BEIN = ramp('#2c2721', '#4a4237', '#6d6251', '#92846d', '#b5a78b', '#d6caae');
const STEIN = ramp('#0c0d12', '#171922', '#262a36', '#3a3f4e', '#545b6c', '#7a8294');
const BRONZE = ramp('#14100a', '#2b2112', '#47381c', '#67532a', '#8c743c', '#b89c58');
const SCHWARZ = hex('#050608');

const kerze = (p: Pix, x: number, y: number, h: number): void => {
  p.rect(x - 2, y - h, 4, h, LEINEN[4]), p.rect(x - 2, y - h, 1, h, LEINEN[5]), p.rect(x + 1, y - h, 1, h, LEINEN[2]);
  p.disc(x, y - h - 4, 1.8, 3.6, emi('#ffb84a')), p.disc(x, y - h - 3, 1, 2, emi('#fff6d0'));
};

// ---------------------------------------------------------------- Hotel

/** Kronleuchter: drei Ringe aus Messing voller Kristall; er hängt tief */
const luester = (): Pix =>
  bild(190, 168, (p) => {
    for (let y = 0; y < 46; y += 6) p.disc(95, y + 2, 2, 3, MESSING[y % 12 ? 2 : 4]), p.set(95, y + 2, SCHWARZ);
    p.ball(95, 50, 9, 8, MESSING);
    for (const [r, y, l] of [[86, 92, 17], [60, 116, 15], [32, 138, 13]]) {
      for (const s of [-1, 1]) for (let k = 0; k <= 20; k++) p.rect(95 + s * r * Math.sin((k / 20) * 1.57), 54 + (y - 54) * (1 - Math.cos((k / 20) * 1.57)), 2, 2, MESSING[s < 0 ? 4 : 2]);
      for (let x = -r; x <= r; x++) {
        const e = Math.sqrt(1 - (x / r) ** 2) * 7;
        p.rect(95 + x, y + e, 1, 3, MESSING[x < -r * 0.3 ? 4 : x < r * 0.4 ? 3 : 1]);
        p.rect(95 + x, y - e, 1, 2, MESSING[1]);
        if (x % 5 === 0) for (let k = 0; k < l; k++) p.set(95 + x, y + e + 3 + k, emi(k > l - 3 ? '#ffffff' : k & 1 ? '#ffdf9c' : '#8a5a26'));
      }
      for (let x = -r; x <= r; x += Math.round(r / 3)) kerze(p, 95 + x, y - Math.sqrt(1 - (x / r) ** 2) * 2, 7);
    }
  });
/** ... und was unten davon ankommt */
const luesterKaputt = (): Pix =>
  bild(200, 60, (p) => {
    const rng = mulberry32(811);
    for (const [cx, cy, r, d] of [[88, 40, 76, 0.16], [112, 34, 50, -0.3], [92, 30, 30, 0.4]]) for (let k = 0; k < 220; k++) {
      const w = (k / 220) * 6.283,
        x = Math.cos(w) * r,
        y = Math.sin(w) * r * 0.16 + x * d * 0.25;
      p.rect(cx + x, cy + y, 3, 2, MESSING[Math.sin(w) < 0 ? 1 : x < 0 ? 4 : 3]);
    }
    for (let i = 0; i < 90; i++) {
      const x = 8 + rng() * 184;
      p.rect(x, 52 - rng() * 18 * (1 - Math.abs(x - 100) / 120), 1 + rng() * 2, 1 + rng() * 3, rng() < 0.4 ? emi('#fff0c0') : LEINEN[3 + Math.floor(rng() * 3)]);
    }
  });
/** Gepäckwagen: Messingbogen, drei Koffer, aus einem hängt ein Arm */
const gepaeck = (): Pix =>
  bild(96, 116, (p) => {
    for (const x of [8, 86]) p.rect(x, 22, 3, 82, MESSING[x < 20 ? 4 : 2]);
    for (let k = 0; k <= 40; k++) p.rect(9 + k * 1.95, 22 - Math.sin((k / 40) * 3.14) * 16, 3, 3, MESSING[k < 16 ? 5 : 3]);
    kiste(p, 4, 100, 88, 6, MESSING, 3);
    for (const x of [14, 80]) p.disc(x, 110, 5, 5, SCHWARZ), p.disc(x, 110, 2, 2, STAHL[4]);
    for (const [x, y, w, h, t] of [[14, 72, 62, 28, 3], [22, 50, 52, 22, 2], [30, 32, 30, 18, 4]]) {
      kiste(p, x, y, w, h, LEDER, t);
      for (const u of [x + 8, x + w - 11]) p.rect(u, y, 3, h, LEDER[1]);
      p.rect(x + w / 2 - 3, y + 2, 6, 3, MESSING[4]);
    }
    p.capsule(60, 74, 72, 92, 4, 3, HAUT), p.ball(73, 96, 3, 4, HAUT);
    for (const [x, l] of [[58, 18], [63, 26], [72, 10]]) p.rect(x, 78, 2, l, BLUT[2]);
  });
/** Der Flügel spielt noch: auf der Bank sitzt niemand mehr ganz */
const fluegel = (): Pix =>
  bild(176, 130, (p) => {
    // der Deckel steht offen
    p.tri(20, 62, 150, 4, 166, 62, LACK[2]), p.tri(20, 62, 150, 4, 24, 58, LACK[4]);
    for (let i = 0; i < 20; i++) p.line(36 + i * 6, 62, 84 + i * 4, 34 + (20 - i) * 0.6, MESSING[1 + (i & 1)]);
    p.line(132, 62, 140, 12, MESSING[3]);
    kiste(p, 12, 60, 156, 22, LACK, 2);
    for (let x = 14; x < 166; x++) p.set(x, 61, LACK[5]), (x * 7) % 46 < 9 && p.rect(x, 64, 1, 12, LACK[3]);
    schrift(p, 'CORVIN', 74, 68, 1, () => MESSING[4]);
    // die Tasten
    p.rect(24, 82, 90, 7, LEINEN[5]);
    for (let x = 24; x < 114; x += 5) p.rect(x, 82, 1, 7, LEINEN[1]), x % 35 > 9 && p.rect(x + 3, 82, 3, 4, SCHWARZ);
    for (const x of [22, 96, 156]) p.rect(x, 88, 7, 34, LACK[3]), p.rect(x, 88, 2, 34, LACK[5]), p.disc(x + 3, 124, 4, 3, MESSING[3]);
    for (const [x, l] of [[46, 22], [52, 34], [70, 14], [88, 20]]) p.rect(x, 86, 2, l, BLUT[2]);
    // zwei Hände, noch am Werk
    for (const x of [40, 74]) p.ball(x, 81, 6, 3, HAUT), p.rect(x - 2, 72, 5, 8, LACK[1]), p.rect(x - 2, 70, 5, 2, LEINEN[5]);
  });
/** Ein Paar im Walzer, an Drähten von der Decke: Frack und Ballkleid, die Köpfe hängen */
const tanzpaar = (): Pix =>
  bild(128, 190, (p) => {
    for (const [x0, x1] of [[20, 30], [56, 50], [76, 76], [112, 100]]) p.line(x0, 0, x1, 74, STAHL[5]);
    // er
    p.capsule(44, 128, 42, 180, 7, 5, LACK), p.capsule(54, 128, 58, 178, 7, 5, LACK);
    p.capsule(48, 76, 48, 126, 13, 11, LACK), p.tri(42, 68, 56, 68, 50, 96, LEINEN[4]), p.rect(47, 70, 6, 3, LACK[0]);
    p.capsule(38, 78, 26, 94, 5, 4, LACK), p.capsule(26, 94, 28, 76, 4, 3, LACK), p.ball(28, 72, 4, 4, HAUT);
    p.ball(44, 60, 8, 9, HAUT), p.ball(42, 55, 9, 6, HAAR);
    // sie
    for (let y = 104; y < 182; y++) {
      const b = 11 + (y - 104) * 0.36;
      for (let x = -b; x <= b; x++) p.set(84 + x + Math.sin(y * 0.05) * 3, y, KLEID[Math.max(0, Math.min(4, Math.floor(2.4 + Math.sin(x * 0.42 + y * 0.03) * 1.5 - x / b)))]);
    }
    p.capsule(82, 78, 84, 108, 9, 9, KLEID), p.capsule(76, 76, 58, 86, 4, 3, HAUT), p.capsule(90, 78, 100, 92, 4, 3, HAUT), p.capsule(100, 92, 96, 74, 3, 3, HAUT);
    p.ball(88, 62, 7, 8.5, HAUT), p.ball(91, 57, 9, 8, HAAR), p.capsule(97, 60, 101, 84, 4, 2, HAAR);
    for (const [x, y, l] of [[46, 82, 30], [52, 90, 22], [84, 86, 40], [80, 92, 26]]) p.rect(x, y, 2, l, BLUT[2]);
    for (let i = 0; i < 8; i++) p.set(79 + i, 73 + Math.round(Math.sin(i * 0.45) * 2), emi('#d8f4ff'));
  });
/** Badewanne auf Löwenfüßen; der Vorhang ist ab, das Wasser dunkel */
const wanne = (): Pix =>
  bild(138, 78, (p) => {
    for (let y = 24; y < 62; y++) {
      const b = 62 - Math.max(0, y - 40) ** 2 * 0.055;
      for (let x = -b; x <= b; x++) p.set(69 + x, y, LEINEN[Math.max(0, Math.min(5, Math.floor(4.6 - (y - 24) / 13 - (x / b) * 0.8)))]);
    }
    p.rect(4, 21, 130, 4, LEINEN[5]), p.rect(4, 25, 130, 1, LEINEN[1]);
    for (const x of [22, 112]) p.ball(x, 68, 5, 7, MESSING);
    p.rect(118, 2, 3, 20, MESSING[4]), p.rect(108, 2, 12, 3, MESSING[4]);
    // der Arm über dem Rand, das Haar
    p.capsule(34, 20, 30, 48, 5, 3, HAUT), p.ball(30, 53, 4, 5, HAUT);
    p.ball(52, 15, 9, 8, HAAR);
    for (let i = 0; i < 9; i++) p.rect(45 + i * 2, 18, 1, 12 + ((i * 7) % 15), HAAR[1 + (i & 1)]);
    for (const [x, l] of [[31, 20], [70, 26], [76, 14], [94, 30]]) p.rect(x, 24, 2, l, BLUT[2]);
  });
const nachtlicht = (): Pix =>
  bild(40, 66, (p) => {
    kiste(p, 4, 38, 32, 26, NUSS, 3), p.rect(8, 46, 24, 1, NUSS[1]), p.disc(20, 52, 2, 2, MESSING[4]);
    p.rect(18, 24, 4, 14, MESSING[3]), p.ball(20, 33, 5, 4, MESSING);
    for (let y = 0; y < 20; y++) for (let x = -7 - y * 0.45; x <= 7 + y * 0.45; x++) p.set(20 + x, 5 + y, emi(y < 2 || y > 17 ? '#c87a2a' : Math.abs(x) < 5 ? '#fff0c0' : '#ffc870'));
  });

// ---------------------------------------------------------------- Aquarium

/** Qualle: der Schirm pumpt, die Fäden ziehen nach (vier Bilder) */
function qualle(n: number): Pix {
  const k = Math.sin((n / 4) * 6.283);
  return bild(84, 150, (p) => {
    const b = 32 + k * 5,
      h = 30 - k * 5;
    for (let i = 0; i < 9; i++) {
      const x0 = 42 - b * 0.8 + (i / 8) * b * 1.6,
        l = 56 + ((i * 23) % 40);
      for (let y = 0; y < l; y++) {
        const x = x0 + Math.sin(y * 0.09 + i + (n / 4) * 6.283) * (2 + y * 0.07);
        if ((y + i) % 9 < 7) p.set(x, 40 + y, emi(y > l - 6 ? '#fff0ff' : i % 2 ? '#7a4ae0' : '#4ab8f0'));
      }
    }
    for (let y = -h; y <= 8; y++) for (let x = -b; x <= b; x++) {
      const r = (x / b) ** 2 + (y / h) ** 2;
      if (r > 1 || (y > 2 && Math.sin(x * 0.5) > 0.4)) continue;
      p.set(42 + x, 38 + y, emi(r > 0.86 ? '#d8f4ff' : r > 0.6 ? '#8a7cff' : Math.abs(x) % 11 < 2 ? '#c89cff' : r < 0.2 ? '#f0c8ff' : '#5a4ad0'));
    }
  }, false);
}
/** Skelett eines Wals, an Seilen quer durch den Saal: ein Schädel wie ein Boot, Rippen wie Torbögen */
const wal = (): Pix =>
  bild(460, 190, (p) => {
    for (const [x0, x1, y] of [[70, 96, 92], [210, 210, 74], [350, 342, 84]]) p.line(x0, 0, x1, y, STAHL[4]), p.line(x0 + 1, 0, x1 + 1, y, STAHL[1]);
    // Wirbel
    for (let i = 0; i < 40; i++) {
      const x = 130 + i * 8,
        y = 84 - Math.sin(i * 0.085) * 14 + Math.max(0, i - 24) ** 2 * 0.1,
        r = 7.4 - i * 0.14;
      p.ball(x, y, r * 0.62, r, BEIN), p.rect(x - 1, y - r - 5 + i * 0.1, 3, 5, BEIN[3]);
    }
    for (let i = 0; i < 12; i++) {
      const x = 142 + i * 14,
        l = 62 - Math.abs(i - 4) * 4.6;
      for (let k = 0; k <= 30; k++) {
        const w = (k / 30) * 2.5;
        p.ball(x + 8 + Math.sin(w) * 14 - i * 0.3, 88 + (1 - Math.cos(w)) * l * 0.55, 2.4, 2.4, BEIN.slice(i & 1 ? 0 : 1));
      }
    }
    // der Schädel
    for (let x = 0; x < 120; x++) {
      const h = 6 + Math.sin(((x + 10) / 135) * 3.14) * 24;
      for (let y = -h; y < h * 0.3; y++) p.set(18 + x, 92 + y, BEIN[Math.max(0, Math.min(5, Math.floor(4.5 - ((y + h) / h) * 2.6)))]);
    }
    for (let x = 0; x < 128; x++) p.ball(12 + x, 128 - Math.sin((x / 128) * 2.2) * 16, 2.2, 4 + (x / 128) * 4, BEIN.slice(0, 5));
    for (let x = 0; x < 92; x += 4) p.tri(20 + x, 98, 23 + x, 98, 21 + x, 110 + (x % 8), BEIN[4]);
    p.ball(112, 86, 9, 8, [SCHWARZ]), p.set(112, 86, emi('#7ff0ff')), p.set(113, 86, emi('#7ff0ff'));
    // Schwanzflosse
    p.tri(436, 104, 458, 70, 444, 112, BEIN[3]), p.tri(436, 104, 456, 142, 444, 100, BEIN[2]);
  });
/** Taucheranzug aus Messing und Leder. Er ist leer. Meistens */
const taucher = (): Pix =>
  bild(74, 142, (p) => {
    p.capsule(28, 92, 26, 126, 9, 8, LEDER), p.capsule(46, 92, 48, 126, 9, 8, LEDER);
    p.ball(25, 134, 11, 6, STAHL), p.ball(50, 134, 11, 6, STAHL);
    p.capsule(37, 52, 37, 90, 18, 16, LEDER);
    p.capsule(20, 54, 10, 88, 7, 6, LEDER), p.capsule(54, 54, 64, 86, 7, 6, LEDER);
    p.ball(9, 94, 6, 6, MESSING), p.ball(65, 92, 6, 6, MESSING);
    for (let x = -19; x <= 19; x++) p.rect(37 + x, 40 + Math.sqrt(361 - x * x) * 0.3, 1, 7, MESSING[x < -6 ? 4 : x < 8 ? 3 : 1]);
    p.ball(37, 24, 19, 20, MESSING);
    p.disc(37, 24, 11, 11, MESSING[1]), p.disc(37, 24, 9, 9, hex('#06141c'));
    for (let i = -8; i <= 8; i += 4) p.rect(37 + i, 15, 1, 18, MESSING[3]);
    p.rect(32, 23, 3, 2, emi('#8ff4ff')), p.rect(40, 23, 3, 2, emi('#8ff4ff'));
    for (const [x, y] of [[37, 5], [20, 24], [54, 24]]) p.disc(x, y, 3, 3, MESSING[5]);
    p.rect(26, 74, 22, 5, LEDER[1]), p.rect(34, 73, 7, 7, MESSING[4]);
    for (let y = 92; y < 138; y++) y % 3 && p.rect(20 + Math.sin(y) * 2, y, 2, 1, hex('#2f6b52'));
  });
/** Risse im Glas eines Schaubeckens – und was übrig ist, wenn es geplatzt ist: Zacken, ein Rest Wasser, Kies, Tang */
const beckenRiss = (): Pix => {
  const p = new Pix(64, 192);
  const rng = mulberry32(841);
  for (const [cx, cy, n] of [[40, 76, 10], [20, 120, 8]]) for (let i = 0; i < n; i++) {
    let a = (i / n) * 6.283 + rng() * 0.5,
      x = cx,
      y = cy;
    for (let k = 0; k < 16 + rng() * 26; k++) {
      if (k % 6 === 5) a += (rng() - 0.5) * 1.3;
      x += Math.cos(a), y += Math.sin(a);
      if (x < 4 || x > 59 || y < 22 || y > 164) break;
      p.set(x, y, k < 14 ? emi('#f4ffff') : emi('#a8e4f4'));
    }
  }
  return p;
};
const beckenLeer = (): Pix => {
  const p = new Pix(64, 192);
  const rng = mulberry32(842);
  for (let y = 20; y < 167; y++) for (let x = 3; x < 61; x++) p.set(x, y, hex(y > 158 ? ['#34322b', '#504b3d', '#6f6752'][(x * 3 + y) % 3] : y > 148 ? '#0c4c74' : (x * 3 + y * 5) % 29 < 2 ? '#0c1c28' : '#050d14'));
  for (let x = 3; x < 61; x++) p.set(x, 148, emi('#74d8ea'));
  for (const [x0, h] of [[12, 30], [30, 20], [48, 36]]) for (let y = 0; y < h; y++) p.rect(x0 + (y * y) * 0.012, 158 - h * 0.5 + y * 0.5, 3, 1, hex('#0c3a30'));
  // Zacken ringsum
  for (let i = 0; i < 26; i++) {
    const oben = i < 9,
      links = i < 17;
    const l = 6 + rng() * 20;
    for (let k = 0; k < l; k++) {
      const b = (1 - k / l) * 5;
      const m = oben ? 6 + i * 6.4 : 26 + ((i - 9) % 8) * 15;
      for (let q = -b; q < b; q++) {
        const x = oben ? m + q : links ? 3 + k * 0.6 : 60 - k * 0.6,
          y = oben ? 20 + k : m + q;
        if (x > 2 && x < 61 && y > 19 && y < 148) p.set(x, y, Math.abs(q) > b - 1 ? emi('#a8e4f4') : hex('#153c50'));
      }
    }
  }
  p.ball(40, 152, 5, 5, BEIN), p.rect(37, 151, 2, 3, SCHWARZ), p.rect(42, 151, 2, 3, SCHWARZ);
  return p;
};
const tiefe = (): Pix => neon('THE DEEP', '#4fe0ff', 5);

// ---------------------------------------------------------------- Casino

/** Rouletteschüssel, flach gesehen; die Kugel ist ein Zahn */
const roulette = (): Pix =>
  bild(120, 54, (p) => {
    for (let y = -24; y <= 24; y++) for (let x = -58; x <= 58; x++) {
      const r = Math.hypot(x / 58, y / 22);
      if (r > 1) continue;
      const w = Math.floor(((Math.atan2(y / 22, x / 58) / 6.283 + 1) % 1) * 26);
      p.set(60 + x, 26 + y, r > 0.86 ? NUSS[y < 0 ? 5 : 3] : r > 0.8 ? MESSING[4] : r > 0.5 ? (w === 0 ? hex('#1f8a4c') : w & 1 ? LACK[1] : KLEID[2]) : r > 0.45 ? MESSING[3] : NUSS[x < 0 ? 4 : 2]);
      if (r > 0.56 && r < 0.62 && y > 0) p.set(60 + x, 26 + y, LEINEN[4]);
    }
    p.rect(58, 6, 4, 20, MESSING[4]), p.ball(60, 5, 5, 5, MESSING), p.rect(46, 17, 28, 2, MESSING[5]);
    p.ball(84, 32, 3, 2.4, LEINEN);
    for (const [x, y] of [[36, 20], [72, 40], [90, 22]]) p.disc(x, y, 6, 2, BLUT[2]);
  });
const muenzen = (): Pix =>
  bild(94, 40, (p) => {
    const rng = mulberry32(861);
    for (let i = 0; i < 190; i++) {
      const x = (rng() + rng() + rng()) / 3,
        h = Math.max(0, 1 - Math.abs(x - 0.5) * 2.6);
      const X = 4 + x * 86,
        Y = 36 - rng() * h * 30;
      p.disc(X, Y, 4, 2, MESSING[1]), p.disc(X, Y - 1, 4, 2, MESSING[3 + Math.floor(rng() * 2.4)]);
      if (rng() < 0.12) p.set(X - 1, Y - 2, emi('#fff6c8'));
    }
    p.ball(48, 24, 7, 7, BEIN), p.rect(44, 23, 3, 3, SCHWARZ), p.rect(50, 23, 3, 3, SCHWARZ), p.rect(46, 29, 6, 1, SCHWARZ);
  });
/** Tresortür: drei Schritt Durchmesser, Bolzen ringsum, in der Mitte das Rad */
const tresortuer = (): Pix => {
  const p = new Pix(200, 200);
  for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) {
    const dx = x - 99.5,
      dy = y - 99.5,
      r = Math.hypot(dx, dy);
    if (r > 99) continue;
    const licht = (-dx - dy) / (r || 1) / 1.42;
    const w = Math.atan2(dy, dx);
    let t = 3 + licht * 0.8;
    if (r > 92) t = 1 + licht;
    else if (r > 84) t = 4.4 + licht * 1.6;
    else if (r > 80) t = 1;
    else if (r > 52) t = 3.2 + licht * 0.7 + (Math.abs(Math.sin(w * 12)) < 0.07 ? -1.6 : 0);
    else if (r > 48) t = 5.4 * (0.6 + 0.4 * licht);
    else t = 2.4 + licht + ((x * 3 + y * 5) % 17 < 3 ? 0.5 : 0);
    p.set(x, y, STAHL[Math.max(0, Math.min(6, Math.round(t)))]);
  }
  for (let i = 0; i < 16; i++) p.ball(99.5 + Math.cos((i / 16) * 6.283) * 88, 99.5 + Math.sin((i / 16) * 6.283) * 88, 4.4, 4.4, STAHL);
  for (let i = 0; i < 5; i++) {
    const w = (i / 5) * 6.283 - 1.57;
    p.capsule(99.5, 99.5, 99.5 + Math.cos(w) * 44, 99.5 + Math.sin(w) * 44, 4, 3, MESSING), p.ball(99.5 + Math.cos(w) * 46, 99.5 + Math.sin(w) * 46, 5, 5, MESSING);
  }
  for (let k = 0; k < 160; k++) p.rect(99 + Math.cos((k / 160) * 6.283) * 31, 99 + Math.sin((k / 160) * 6.283) * 31, 3, 3, MESSING[Math.sin((k / 160) * 6.283 + 0.8) < 0 ? 5 : 2]);
  p.ball(99.5, 99.5, 12, 12, MESSING), p.rect(97, 95, 2, 3, emi('#ffd24a')), p.rect(102, 95, 2, 3, emi('#ffd24a'));
  return p;
};

/** Was das Fenster eines Automaten zeigt: Streifen, solange er läuft, dann dreimal dasselbe */
function walzen(was: number | 'gold' | 'herz' | 'schachtel' | 'tod' | 'bombe'): Pix {
  const p = new Pix(48, 30);
  for (const [i, x] of [0, 16, 32].entries()) {
    for (let y = 0; y < 30; y++) p.rect(x, y, 15, 1, hex(y < 3 || y > 26 ? '#0c0812' : y < 7 || y > 22 ? '#161020' : '#21182f'));
    p.rect(x + 15, 0, 1, 30, SCHWARZ);
    const mx = x + 7;
    if (typeof was === 'number') {
      for (let y = 0; y < 30; y++) {
        const k = Math.floor((y + was * 5 + i * 11) / 3) % 6;
        if (k % 2 === 0) p.rect(x + 2 + (k & 2), y, 11 - (k & 2), 1, emi(['#c8389e', '#c87a1a', '#2a9cb4'][k / 2]));
      }
    } else if (was === 'gold') {
      const G = emi('#ffae1a');
      p.rect(mx - 5, 6, 11, 4, G), p.rect(mx + 2, 9, 4, 6, G), p.rect(mx - 1, 14, 5, 11, G), p.rect(mx - 5, 6, 11, 1, emi('#fff0a8'));
    } else if (was === 'herz') {
      const G = emi('#2fd070');
      for (const q of [-3, 3]) p.disc(mx + q, 12, 3.4, 3.4, G);
      p.tri(mx - 6, 14, mx + 7, 14, mx, 23, G), p.rect(mx - 4, 10, 2, 2, emi('#d8ffe4'));
    } else if (was === 'schachtel') {
      for (const k of [-4, 0, 4]) p.rect(mx + k - 1, 12, 3, 10, emi('#d8902a')), p.rect(mx + k - 1, 7, 3, 5, emi('#a85a2a')), p.rect(mx + k - 1, 21, 3, 1, hex('#5a3a10'));
    } else if (was === 'tod') {
      const G = emi('#a04cf0');
      p.disc(mx, 13, 5.6, 5.2, G), p.rect(mx - 3, 17, 7, 6, G);
      p.rect(mx - 3, 12, 2, 3, SCHWARZ), p.rect(mx + 2, 12, 2, 3, SCHWARZ);
      for (const q of [-2, 0, 2]) p.rect(mx + q, 20, 1, 3, SCHWARZ);
    } else {
      p.disc(mx, 17, 5.6, 5.6, emi('#2a86a8')), p.disc(mx + 0.6, 17.6, 4.4, 4.4, hex('#0e2430')), p.rect(mx + 2, 8, 2, 4, LACK[5]), p.disc(mx + 5, 7, 1.8, 1.8, emi('#bff6ff'));
    }
  }
  return p;
}
/** Ein Automat, der ausgezahlt hat: dunkel, die Scheibe gesprungen */
const aus = (): Pix => {
  const p = automat();
  for (let i = 0; i < p.d.length; i += 4) {
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * 0.34);
    p.d[i + 3] = 255;
  }
  const rng = mulberry32(871);
  for (let n = 0; n < 11; n++) {
    let x = 30,
      y = 46,
      a = (n / 11) * 6.283;
    for (let k = 0; k < 24; k++) {
      p.set((x += Math.cos(a)), (y += Math.sin(a)), LEINEN[3]);
      if (k % 6 === 5) a += (rng() - 0.5) * 1.2;
    }
  }
  return p;
};

// ---------------------------------------------------------------- Kapelle

/** Die Rose über dem Altar: vier Schritt Glas, in der Mitte ein Rabenauge */
const rosette = (): Pix => {
  const p = new Pix(256, 256);
  const F = [['#16327e', '#2a78d8', '#1f4fb4'], ['#4c1f8e', '#8a3cd4', '#6a2cb4'], ['#d08a1e', '#f8c04a', '#a8641a'], ['#128a8e', '#2ad4c8', '#0c6672']];
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const dx = x - 127.5,
      dy = y - 127.5,
      r = Math.hypot(dx, dy);
    if (r > 127) continue;
    const w = (Math.atan2(dy, dx) / 6.2831853 + 1) % 1;
    const rahmen = (d: number): void => p.set(x, y, STEIN[Math.max(0, Math.min(5, Math.round(3 + d)))]);
    if (r > 117) {
      rahmen((-dx - dy) / r + (r > 124 || r < 119 ? -1.4 : 0.4));
      continue;
    }
    // Ringe aus Scheiben: 24 außen, 12 in der Mitte, 6 innen
    const ring = r > 78 ? 0 : r > 42 ? 1 : 2,
      n = [24, 12, 6][ring];
    const seg = (w * n) % 1,
      nr = Math.floor(w * n);
    const breit = (Math.min(seg, 1 - seg) / n) * 6.283 * r;
    const grenze = Math.min(Math.abs(r - 78), Math.abs(r - 42));
    if (r < 19) {
      // das Auge
      p.set(x, y, r < 8 ? SCHWARZ : r < 10 ? emi('#fff6c0') : r < 17 ? emi(Math.floor(w * 20) & 1 ? '#f0a020' : '#ffc84a') : STEIN[1]);
      continue;
    }
    if (grenze < 2.4 || breit < 1.7) {
      rahmen((-dx - dy) / r);
      continue;
    }
    // (in jedem Segment ein Spitzbogen)
    const mitte = [98, 60, 31][ring],
      bogen = Math.hypot((r - mitte) / [17, 15, 11][ring], ((seg - 0.5) / n) * 6.283 * r / [9, 11, 11][ring]);
    if (Math.abs(bogen - 1) < 0.09) {
      p.set(x, y, SCHWARZ);
      continue;
    }
    const R = F[bogen < 1 ? (nr + ring) % 2 ? 0 : 1 + (ring & 1) : ring === 1 ? 3 : nr % 2 ? 1 : 0];
    const scherbe = Math.floor(Math.abs(Math.sin(Math.floor(r / 9) * 12.9 + nr * 78.2 + Math.floor(seg * 3) * 37.7) * 43758.5) % 3);
    p.set(x, y, emi(R[scherbe]));
  }
  return p;
};
/** Die Glocke, mannshoch: Bronze, am Rand ein Spruch, den man besser nicht liest */
const glocke = (): Pix =>
  bild(140, 170, (p) => {
    for (const x of [62, 76]) for (let y = 0; y < 30; y += 7) p.disc(x, y + 3, 3, 4, STAHL[y % 14 ? 2 : 4]), p.disc(x, y + 3, 1, 2, SCHWARZ);
    kiste(p, 50, 26, 40, 12, NUSS, 3);
    for (let y = 38; y < 156; y++) {
      const u = (y - 38) / 118;
      const b = y < 50 ? 20 + Math.sqrt(1 - ((50 - y) / 12) ** 2) * 14 : 34 + u * 10 + u ** 5 * 22;
      for (let x = -b; x <= b; x++) {
        const k = x / b;
        const streif = (y > 62 && y < 66) || (y > 128 && y < 131) || (y > 140 && y < 143) ? 1 : 0;
        p.set(70 + x, y, BRONZE[Math.max(0, Math.min(5, Math.floor(3.3 - k * 2 - Math.abs(k + 0.35) * 1.2 + streif)))]);
      }
    }
    for (let x = 28; x < 112; x += 5) if ((x * 7) % 11 < 8) p.rect(x, 132, 3, 5, BRONZE[(x * 3) % 4 === 0 ? 0 : 1]);
    // ein Rabe im Relief
    p.ball(66, 92, 11, 14, BRONZE.slice(2)), p.ball(72, 78, 7, 7, BRONZE.slice(2)), p.tri(78, 75, 90, 80, 78, 82, BRONZE[4]), p.rect(73, 77, 2, 2, emi('#ffd24a'));
    for (const s of [0, 1, 2]) p.line(58 + s * 5, 104, 52 + s * 6, 120, BRONZE[1]);
    p.ball(70, 160, 9, 8, STAHL);
    for (const [x, l] of [[48, 16], [55, 26], [92, 20]]) p.rect(x, 144, 2, l, BLUT[2]);
  });
const glockeLiegt = (): Pix =>
  bild(168, 104, (p) => {
    for (let x = 0; x < 140; x++) {
      const u = x / 140,
        b = x < 12 ? 16 + Math.sqrt(1 - ((12 - x) / 12) ** 2) * 14 : 30 + u * 8 + u ** 5 * 12;
      for (let y = -b; y <= b; y++) p.set(12 + x, 52 + y * 0.96 + (1 - u) * 14, BRONZE[Math.max(0, Math.min(5, Math.floor(3.2 - (y / b) * 2.2 + ((x > 100 && x < 104) || (x > 116 && x < 119) ? 1 : 0))))]);
    }
    for (let y = -49; y <= 49; y++) for (let x = -9; x <= 9; x++) if ((x / 9) ** 2 + (y / 49) ** 2 < 1) p.set(152 + x, 52 + y * 0.96, (x / 9) ** 2 + (y / 49) ** 2 > 0.8 ? BRONZE[4] : SCHWARZ);
    p.ball(158, 84, 8, 8, STAHL);
    p.line(40, 40, 66, 66, SCHWARZ), p.line(66, 66, 60, 92, SCHWARZ), p.line(66, 66, 88, 74, SCHWARZ), p.line(41, 40, 67, 66, BRONZE[1]);
  });
/** Kerzenständer: sieben Arme, das Wachs läuft seit Tagen */
const staender = (): Pix =>
  bild(76, 122, (p) => {
    p.rect(36, 40, 4, 74, BRONZE[4]), p.rect(39, 40, 1, 74, BRONZE[1]);
    p.ball(38, 64, 5, 5, BRONZE), p.ball(38, 92, 5, 5, BRONZE);
    for (let x = -18; x <= 18; x++) p.rect(38 + x, 113 + Math.abs(x) * 0.24, 1, 4, BRONZE[x < 0 ? 4 : 2]);
    for (const r of [10, 20, 30]) {
      for (let k = 0; k <= 24; k++) for (const s of [-1, 1]) p.rect(38 + s * r * Math.sin((k / 24) * 1.57), 38 + r * 0.9 * Math.cos((k / 24) * 1.57), 3, 3, BRONZE[s < 0 ? 4 : 2]);
      for (const s of [-1, 1]) kerze(p, 39 + s * r, 38, 12 + ((r * 7 + s * 3) % 9)), p.rect(35 + s * r, 38, 8, 2, BRONZE[5]);
    }
    kerze(p, 38, 38, 20);
    for (const [x, l] of [[9, 12], [19, 20], [48, 16], [58, 24], [68, 9]]) p.rect(x, 40, 2, l, LEINEN[4]), p.rect(x, 40 + l, 2, 2, LEINEN[5]);
  });
/** Einer, der betet, seit ihn niemand mehr erhört: kniend, Kapuze, die Hände zusammengenäht */
const beter = (): Pix =>
  bild(62, 84, (p) => {
    const K = ramp('#0a0810', '#15111f', '#221c32', '#322a48', '#463c62');
    for (let y = 30; y < 82; y++) {
      const b = 12 + (y - 30) * 0.3 + (y > 70 ? (y - 70) * 0.5 : 0);
      for (let x = -b; x <= b; x++) p.set(30 + x + (y > 60 ? (y - 60) * 0.15 : 0), y, K[Math.max(0, Math.min(4, Math.floor(2.3 + Math.sin(x * 0.5 + y * 0.05) * 1.1 - (x / b) * 1.1)))]);
    }
    p.ball(29, 20, 13, 15, K), p.ball(25, 23, 7, 9, [SCHWARZ]);
    p.rect(21, 22, 2, 1, emi('#9adfff')), p.rect(26, 22, 2, 1, emi('#9adfff'));
    p.capsule(30, 42, 13, 44, 5, 4, K), p.capsule(12, 44, 11, 30, 3, 3, HAUT);
    for (let y = 31; y < 43; y += 3) p.rect(8, y, 7, 1, BLUT[3]);
    for (const [x, l] of [[10, 16], [13, 26]]) p.rect(x, 44, 1, l, BLUT[2]);
  });
/** Der Hausherr als Heiliger: Rabenkopf, Mitra, Schwingen; in der Hand hält er den Turm */
const bischof = (): Pix =>
  bild(210, 300, (p) => {
    kiste(p, 50, 262, 110, 36, STEIN, 3), kiste(p, 42, 254, 126, 10, STEIN, 4);
    schrift(p, 'HE OWNS YOU', 72, 276, 1, () => emi('#ffc060'));
    // Schwingen: Federn in drei Reihen
    for (const s of [-1, 1]) for (let j = 2; j >= 0; j--) for (let i = 0; i < 9; i++) {
      const w = -1.25 + i * 0.24,
        l = 60 + j * 26 - Math.abs(i - 3) * 4;
      const x0 = 105 + s * 18,
        y0 = 96;
      for (let k = 12; k < l; k++) p.ball(x0 + s * Math.cos(w) * k, y0 + Math.sin(w) * k + (k * k) / 210, 3.4 - (k / l) * 1.6, 3.2, STEIN.slice(j === 2 ? 0 : j === 1 ? 1 : 2, j + 4));
    }
    // das Gewand
    for (let y = 92; y < 256; y++) {
      const b = 20 + (y - 92) * 0.17;
      for (let x = -b; x <= b; x++) p.set(105 + x, y, STEIN[Math.max(0, Math.min(5, Math.floor(3 + Math.sin(x * 0.42) * 1.3 - (x / b) * 1.1)))]);
    }
    for (let y = 98; y < 250; y++) for (const x of [-6, 5]) p.set(105 + x, y, MESSING[3]), p.set(105 + x + 1, y, MESSING[1]);
    for (let y = 120; y < 244; y += 26) p.ball(105, y, 5, 6, MESSING);
    // Arme: die Linke segnet, die Rechte hält den Turm
    p.capsule(88, 106, 66, 138, 9, 7, STEIN), p.capsule(66, 138, 62, 108, 7, 5, STEIN);
    for (let i = 0; i < 3; i++) p.capsule(59 + i * 3, 104, 57 + i * 4, 90, 1.6, 1.2, STEIN);
    p.capsule(122, 106, 146, 140, 9, 7, STEIN);
    kiste(p, 138, 84, 20, 56, STEIN, 2);
    for (let y = 88; y < 136; y += 5) for (let x = 141; x < 156; x += 4) if ((x * 3 + y) % 7 < 4) p.rect(x, y, 2, 3, emi('#ffc860'));
    p.rect(146, 72, 3, 12, STEIN[4]);
    // Rabenkopf und Mitra
    p.ball(105, 72, 17, 19, STEIN), p.tri(92, 70, 92, 84, 56, 84, STEIN[4]), p.tri(92, 76, 92, 84, 60, 84, STEIN[1]);
    p.disc(97, 68, 4, 4, SCHWARZ), p.disc(97, 68, 2.4, 2.4, emi('#ffd24a'));
    p.tri(86, 58, 124, 58, 105, 4, STEIN[3]), p.tri(88, 58, 105, 58, 105, 8, STEIN[5]);
    p.rect(86, 54, 38, 6, MESSING[3]), p.rect(103, 14, 4, 42, MESSING[3]);
    for (const [x, y, l] of [[97, 72, 60], [70, 84, 24], [101, 84, 40]]) for (let k = 0; k < l; k++) p.set(x + (k % 9 === 0 ? 1 : 0), y + k, hex('#08070a'));
  });

export const turmDreiDeko: Deko = {
  tu_etage_11: () => etage('11'),
  tu_etage_19: () => etage('19'),
  tu_etage_23: () => etage('23'),
  tu_etage_28: () => etage('28'),
  tu_hotel: () => neon('HOTEL', '#58ffb0', 6),
  tu_keinzimmer: () => neon('NO VACANCY', '#ffb84a', 3, true),
  tu_luester: luester,
  tu_luester_liegt: luesterKaputt,
  tu_gepaeck: gepaeck,
  tu_fluegel: fluegel,
  tu_tanzpaar: tanzpaar,
  tu_wanne: wanne,
  tu_nachtlicht: nachtlicht,
  tu_qualle0: () => qualle(0),
  tu_qualle1: () => qualle(1),
  tu_qualle2: () => qualle(2),
  tu_qualle3: () => qualle(3),
  tu_wal: wal,
  tu_taucher: taucher,
  tu_tiefe: tiefe,
  tu_becken_riss: beckenRiss,
  tu_becken_leer: beckenLeer,
  tu_casino: () => neon('CASINO', '#ffb02a', 7),
  tu_jackpot: () => neon('JACKPOT', '#ff5ad8', 5, true),
  tu_kredit: () => neon('EVERYBODY PAYS', '#5ae8ff', 3),
  tu_roulette: roulette,
  tu_muenzen: muenzen,
  tu_tresortuer: tresortuer,
  tu_walze0: () => walzen(0),
  tu_walze1: () => walzen(1),
  tu_walze2: () => walzen(2),
  tu_walze3: () => walzen(3),
  tu_walze_gold: () => walzen('gold'),
  tu_walze_herz: () => walzen('herz'),
  tu_walze_schachtel: () => walzen('schachtel'),
  tu_walze_tod: () => walzen('tod'),
  tu_walze_bombe: () => walzen('bombe'),
  tu_automat_aus: aus,
  tu_rosette: rosette,
  tu_glocke: glocke,
  tu_glocke_liegt: glockeLiegt,
  tu_staender: staender,
  tu_beter: beter,
  tu_bischof: bischof,
};
