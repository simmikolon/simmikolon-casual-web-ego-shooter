// Corvin Tower: was in Bad, Labor, Rohbau und Dachgarten steht, hängt und treibt. 64 Bildpunkte je Schritt, das Licht kommt von links oben.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { bild, etage, kiste, neon, schrift } from './buero';
import type { Deko } from './werkzeug';

const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const WEISS = ramp('#4d545b', '#747d85', '#9ba4ab', '#c0c7cc', '#dfe3e5', '#f6f7f7');
const TUCH = ramp('#3f5557', '#68827f', '#93aba6', '#bccfc9', '#dfeae4');
const ZEDER = ramp('#21110a', '#3b2012', '#5b341c', '#7e4c2a', '#a0683b', '#bf8a56');
const HAUT = ramp('#3a3634', '#625a53', '#8a7f73', '#aa9f90', '#c5bcab');
const HAAR = ramp('#0b0706', '#1c120e', '#312019', '#493126');
const BLUT = ramp('#22060a', '#3e090d', '#5e1014', '#84191d');
const GELB = ramp('#3a2a06', '#6e4f0c', '#a87c14', '#dcae24', '#ffe066');
const ORANGE = ramp('#3a1606', '#74300c', '#b25014', '#ea7a22', '#ffb060');
const GIFT = ramp('#06200f', '#0b3d1a', '#15692a', '#27a03a', '#6ce04e', '#d0ff9a');
const BLATT = ramp('#06140c', '#0c2415', '#163a1e', '#25562a', '#3c7a38', '#68a552');
const STEIN = ramp('#1a1e20', '#2e3435', '#485050', '#66706d', '#88918b', '#aab1a8');
const PILZ = ramp('#0a2c3a', '#11556a', '#1d8ba0', '#4fd0dc', '#c0fbff');
const SCHWARZ = hex('#050608');

/** Ein Blatt von (x,y) in Richtung (dx,dy), Länge l */
function blatt(p: Pix, x: number, y: number, a: number, l: number, b: number, faellt: number, R: Col[] = BLATT): void {
  let vx = Math.cos(a),
    vy = Math.sin(a);
  for (let k = 0; k < l; k++) {
    x += vx;
    y += vy;
    vy += faellt;
    const w = Math.sin(((k + 1) / (l + 1)) * Math.PI) * b;
    for (let s = -w; s <= w; s += 0.7) p.set(x - vy * s, y + vx * s, R[Math.abs(s) < 0.6 ? 4 : s < 0 ? 3 : 2 - (k & 1)]);
  }
}

// ---------------------------------------------------------------- Bad

/** Liege mit blutigem Handtuch */
const liege = (): Pix =>
  bild(132, 62, (p) => {
    for (const x of [16, 60, 112]) p.rect(x, 38, 5, 22, ZEDER[2]), p.rect(x, 38, 1, 22, ZEDER[4]);
    for (let x = 6; x < 90; x++) for (let y = 0; y < 7; y++) p.set(x, 34 + y, x % 9 === 8 ? ZEDER[0] : ZEDER[y < 2 ? 5 : y < 5 ? 3 : 1]);
    for (let i = 0; i < 40; i++) for (let y = 0; y < 7; y++) p.set(88 + i, 34 - Math.floor(i * 0.72) + y, i % 9 === 8 ? ZEDER[0] : ZEDER[y < 2 ? 5 : y < 5 ? 3 : 1]);
    for (let x = 14; x < 78; x++) for (let y = 0; y < 9 + (x > 30 && x < 52 ? 11 : 0); y++) p.set(x, 29 + y, TUCH[y < 2 ? 4 : (x + y * 3) % 13 < 3 ? 2 : 3]);
    for (let i = 0; i < 150; i++) {
      const x = 32 + ((i * 17) % 26),
        y = 29 + ((i * 11) % 19);
      if (p.has(x, y)) p.rect(x, y, 2, 2, BLUT[1 + (i % 3)]);
    }
  });
/** Brause in der Decke; es tropft nicht Wasser heraus */
const dusche = (): Pix =>
  bild(50, 90, (p) => {
    p.rect(23, 0, 4, 22, STAHL[5]);
    p.rect(26, 0, 1, 22, STAHL[2]);
    for (let y = 0; y < 10; y++) for (let x = -6 - y * 1.6; x <= 6 + y * 1.6; x++) p.set(25 + x, 22 + y, STAHL[x < -6 ? 6 : x < 6 ? 4 : 2]);
    for (let i = 0; i < 9; i++) {
      const x = 7 + i * 4.5,
        l = 14 + ((i * 23) % 40);
      for (let y = 0; y < l; y++) if ((y + i * 3) % 11 < 8) p.set(x, 34 + y, BLUT[y > l - 4 ? 3 : 2]);
    }
  }, false);
/** Er treibt mit dem Gesicht nach unten, um ihn herum wird das Wasser dunkel (liegt flach auf dem Wasser) */
const treibt = (): Pix => {
  const p = new Pix(128, 128);
  const rng = mulberry32(401);
  for (let i = 0; i < 2600; i++) {
    const a = rng() * 6.283,
      r = Math.sqrt(rng()) * (44 + 16 * Math.sin(a * 3 + 1));
    const x = 64 + Math.cos(a) * r,
      y = 60 + Math.sin(a) * r;
    p.rect(x, y, 2, 2, BLUT[r < 30 ? 2 : 1]);
  }
  const A = ramp('#0b2a30', '#124049', '#1c5a64', '#2b7882');
  p.capsule(64, 46, 64, 78, 12, 9, HAUT);
  p.capsule(53, 46, 26, 34, 5, 3, HAUT);
  p.capsule(75, 46, 104, 38, 5, 3, HAUT);
  p.capsule(60, 84, 50, 116, 6, 3, HAUT);
  p.capsule(68, 84, 80, 114, 6, 3, HAUT);
  p.ball(64, 82, 13, 9, A);
  p.ball(64, 28, 9, 10, HAAR);
  for (let i = 0; i < 14; i++) p.line(64, 24, 52 + i * 2, 8 + ((i * 7) % 9), HAAR[1 + (i & 1)]);
  for (const [x, y] of [[58, 50], [68, 58], [62, 66]]) p.line(x - 5, y - 3, x + 6, y + 4, BLUT[3]), p.line(x - 5, y - 2, x + 6, y + 5, BLUT[0]);
  return p;
};

// ---------------------------------------------------------------- Labor

const mikroskop = (): Pix =>
  bild(34, 44, (p) => {
    kiste(p, 4, 37, 26, 6, STAHL, 2);
    p.capsule(25, 36, 24, 14, 3, 3, WEISS);
    p.capsule(23, 12, 13, 8, 3, 3, WEISS);
    p.capsule(12, 4, 15, 24, 3, 3.5, WEISS);
    p.rect(13, 26, 5, 4, STAHL[1]);
    p.rect(7, 31, 18, 3, STAHL[3]);
    p.rect(12, 31, 7, 1, emi('#a8ff8a'));
  });
/** Kolben und Röhrchen, in denen es leuchtet */
const kolben = (): Pix =>
  bild(52, 40, (p) => {
    for (let y = 0; y < 22; y++) {
      const w = y < 8 ? 3 : 3 + (y - 8) * 0.75;
      for (let x = -w; x <= w; x++) p.set(13 + x, 17 + y, y < 12 ? (Math.abs(x) > w - 1 ? WEISS[4] : WEISS[1]) : emi(Math.abs(x) > w - 2 ? '#1f9c38' : y < 14 ? '#d8ffa8' : '#58e04e'));
    }
    p.rect(8, 15, 10, 2, WEISS[5]);
    kiste(p, 27, 32, 24, 7, STAHL, 3);
    ['#5ad0ff', '#ffd24a', '#6dff6a', '#ff7ae0'].forEach((c, i) => {
      p.rect(29 + i * 5, 14, 4, 20, WEISS[2]);
      p.rect(30 + i * 5, 20 + ((i * 5) % 7), 2, 12, emi(c));
      p.rect(29 + i * 5, 13, 4, 1, WEISS[5]);
    });
  });
const fass = (): Pix =>
  bild(52, 74, (p) => {
    for (let y = 4; y < 72; y++) for (let x = 2; x < 50; x++) {
      const k = Math.sin(((x - 1) / 50) * Math.PI);
      p.set(x, y, GELB[Math.max(0, Math.min(4, Math.floor(k * 3.3 + (x < 18 ? 0.7 : -0.5) + (y % 23 < 2 ? 0.9 : y % 23 === 2 ? -1 : 0))))]);
    }
    p.disc(26, 4, 24, 4, GELB[1]);
    p.disc(26, 39, 13, 13, SCHWARZ);
    p.disc(26, 39, 11, 11, GELB[3]);
    for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
      const r = Math.hypot(x, y),
        a = ((Math.atan2(y, x) / (Math.PI / 3)) % 2 + 2.5) % 2;
      if (r < 2 || (r > 3.5 && r < 10 && a < 1)) p.set(26 + x, 39 + y, SCHWARZ);
    }
    for (let i = 0; i < 9; i++) {
      const x = 6 + i * 2.3,
        l = 10 + ((i * 29) % 34);
      for (let y = 0; y < l; y++) p.rect(x, 3 + y, 2, 1, emi(y > l - 4 ? '#c8ff8a' : '#4fd84a'));
    }
  });
/** Zwei Gasflaschen auf einem Karren; am Ventil brennt ein Lämpchen */
const gasflasche = (): Pix =>
  bild(62, 88, (p) => {
    // der Karren: Blech, Griff, Räder
    p.rect(5, 78, 52, 5, STAHL[2]), p.rect(5, 78, 52, 1, STAHL[5]);
    for (const x of [10, 52]) p.disc(x, 83, 4, 4, STAHL[0]), p.disc(x, 83, 2, 2, STAHL[4]);
    for (const x of [3, 57]) p.rect(x, 24, 2, 56, STAHL[x < 30 ? 5 : 2]);
    const flasche = (x0: number, R: Col[]): void => {
      for (let y = 15; y < 78; y++) {
        // (oben rundet sie sich zum Hals)
        const b = y < 24 ? 12 * Math.sqrt(1 - ((24 - y) / 10) ** 2) : 12;
        for (let x = -b; x <= b; x++) {
          const k = Math.cos((x / 12.5 + 0.28) * 1.5);
          p.set(x0 + x, y, R[Math.max(0, Math.min(R.length - 1, Math.floor(k * (R.length - 0.6) + (y % 31 === 0 ? -1 : 0))))]);
        }
      }
      p.rect(x0 - 3, 9, 7, 6, STAHL[3]), p.rect(x0 - 3, 9, 2, 6, STAHL[6]);
      p.rect(x0 - 6, 6, 13, 3, STAHL[4]), p.rect(x0 - 6, 6, 13, 1, STAHL[6]);
      p.rect(x0 - 1, 3, 3, 3, emi('#6fe6ff'));
    };
    flasche(18, ramp('#0c1c30', '#15345a', '#1f5386', '#2f7cb8', '#58aede', '#a8e0f6'));
    flasche(44, ORANGE);
    // die Kette davor, und die Raute mit der Flamme
    for (let x = 5; x < 58; x++) p.set(x, 56 + Math.round(Math.sin(x * 0.55)), STAHL[x % 3 ? 5 : 1]), x % 3 && p.set(x, 57 + Math.round(Math.sin(x * 0.55)), STAHL[3]);
    for (const x0 of [18, 44]) {
      for (let y = -8; y <= 8; y++) for (let x = -8 + Math.abs(y); x <= 8 - Math.abs(y); x++) p.set(x0 + x, 39 + y, Math.abs(x) + Math.abs(y) > 6 ? SCHWARZ : emi('#ffe27a'));
      p.disc(x0, 40, 2, 3, SCHWARZ), p.rect(x0, 34, 1, 4, SCHWARZ);
    }
  });
/** Tank, das Glas hat Sprünge: nur die Risse, sie liegen über der Kachel */
const tankRiss = (): Pix => {
  const p = new Pix(64, 192);
  const rng = mulberry32(881);
  const hell = emi('#e8fff0'),
    matt = emi('#9cf0b8');
  for (const [cx, cy, n] of [[38, 74, 9], [22, 118, 7]]) for (let i = 0; i < n; i++) {
    let a = (i / n) * Math.PI * 2 + rng() * 0.5,
      x = cx,
      y = cy;
    for (let k = 0; k < 14 + rng() * 26; k++) {
      if (k % 6 === 5) a += (rng() - 0.5) * 1.3;
      x += Math.cos(a), y += Math.sin(a);
      if (x < 4 || x > 59 || y < 28 || y > 158) break;
      p.set(x, y, k < 12 ? hell : matt);
    }
    for (let q = 0; q < 1; q += 0.12) p.set(cx + Math.cos(a + q) * 9, cy + Math.sin(a + q) * 9, matt);
  }
  return p;
};
/** Tank, geplatzt: dunkle Röhre, abgerissene Schläuche, unten steht noch ein Rest, ringsum Zacken aus Glas */
const tankLeer = (): Pix => {
  const p = new Pix(64, 192);
  const rng = mulberry32(882);
  for (let y = 0; y < 192; y++) for (let x = 0; x < 64; x++) {
    const r = Math.abs(x - 31.5) / 32;
    if (y < 26 || y > 160) p.set(x, y, STAHL[Math.max(0, Math.min(6, Math.floor(2.3 - r * 2 + (y % 13 === 0 ? -1 : y % 13 === 1 ? 1 : 0))))]);
    else if (r > 0.94) p.set(x, y, STAHL[3]);
    else if (y > 142) p.set(x, y, y < 145 ? emi('#8cf07c') : emi(y < 150 ? '#2a9a3c' : '#14602a'));
    else p.set(x, y, hex(r > 0.7 ? '#0c1a12' : (x + y * 3) % 23 < 2 ? '#0e1f15' : '#07100b'));
  }
  for (const [x, l] of [[20, 58], [31, 34], [43, 76]]) for (let y = 0; y < l; y++) {
    const X = x + Math.sin(y * 0.09 + x) * 4;
    p.rect(X, 26 + y, 3, 1, STAHL[1]), p.set(X, 26 + y, STAHL[4]);
    if (y > l - 5) p.set(X + 1, 26 + y, emi('#b8ffb0'));
  }
  // die Zacken: was vom Glas noch im Rahmen steckt
  for (const oben of [true, false]) for (let x = 4; x < 60; ) {
    const b = 5 + Math.floor(rng() * 9),
      l = 8 + rng() * (oben ? 26 : 34);
    for (let k = 0; k < b && x + k < 60; k++) {
      const h = l * (1 - Math.abs(k / b - 0.4) * 1.5);
      for (let y = 0; y < h; y++) p.set(x + k, oben ? 26 + y : 160 - y, k === 0 || y > h - 2 ? emi('#c9ffd8') : (k + y) % 5 === 0 ? emi('#5cc88a') : hex('#1c4a33'));
    }
    x += b;
  }
  for (let i = 0; i < 7; i++) {
    const x = 8 + rng() * 48,
      l = 12 + rng() * 40;
    for (let y = 0; y < l; y++) p.set(x, 161 + y * 0.7, emi(y % 5 ? '#3fbf4c' : '#a8ff90'));
  }
  return p;
};
/** Operationsleuchte: vier Spiegel an einem Arm */
const oplampe = (): Pix =>
  bild(96, 72, (p) => {
    p.rect(46, 0, 4, 34, STAHL[4]);
    p.rect(49, 0, 1, 34, STAHL[1]);
    p.ball(48, 46, 46, 15, STAHL);
    for (const [x, y, r] of [[22, 53, 9], [48, 57, 10], [74, 53, 9]]) p.disc(x, y, r, r * 0.55, WEISS[5]), p.disc(x, y, r - 2, r * 0.4, emi('#f4ffff')), p.disc(x, y, r - 5, r * 0.2, emi('#ffffff'));
  });
/** Bahre: was darauf lag, ist festgeschnallt geblieben – der Rest nicht */
const bahre = (): Pix =>
  bild(138, 84, (p) => {
    for (const x of [22, 112]) p.line(x, 50, x + 6, 76, STAHL[5]), p.line(x + 1, 50, x + 7, 76, STAHL[2]), p.disc(x + 7, 79, 3.5, 3.5, STAHL[1]);
    p.line(22, 64, 118, 64, STAHL[3]);
    kiste(p, 4, 42, 130, 7, STAHL, 4);
    kiste(p, 6, 36, 126, 7, TUCH, 3);
    p.capsule(30, 31, 74, 30, 8, 9, HAUT);
    p.ball(19, 31, 8, 7, HAUT);
    p.ball(14, 30, 5, 7, HAAR);
    p.capsule(80, 33, 112, 34, 5, 3, HAUT);
    for (let i = 0; i < 60; i++) p.rect(44 + ((i * 13) % 32), 23 + ((i * 7) % 18), 2, 2, BLUT[i % 4]);
    for (const [x, h] of [[48, 11], [53, 14], [58, 13], [63, 10]]) p.line(x, 26, x + 3, 26 - h, WEISS[4]), p.line(x + 1, 26, x + 4, 26 - h, WEISS[2]);
    for (const x of [36, 90]) p.rect(x, 24, 5, 19, ZEDER[1]), p.rect(x, 30, 5, 3, STAHL[6]);
    for (let i = 0; i < 7; i++) p.rect(48 + i * 4, 48, 2, 6 + ((i * 11) % 18), BLUT[2]);
  });
/** Biogefahr: leuchtet */
const biogefahr = (): Pix => {
  const p = new Pix(84, 84);
  p.tri(42, 3, 2, 78, 82, 78, hex('#1c1604'));
  p.tri(42, 9, 7, 75, 77, 75, emi('#ffcf2a'));
  const s = hex('#171204');
  for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) {
    const X = 42 + x,
      Y = 54 + y;
    let an = Math.hypot(x, y) > 7.5 && Math.hypot(x, y) < 10.5;
    for (const a of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) {
      const cx = Math.cos(a) * 9.5,
        cy = Math.sin(a) * 9.5,
        d = Math.hypot(x - cx, y - cy);
      const spitz = (x * Math.cos(a) + y * Math.sin(a)) / (Math.hypot(x, y) || 1);
      if (d > 6 && d < 9.4 && spitz < 0.97) an = true;
    }
    if (Math.hypot(x, y) < 2.6) an = false;
    if (an && p.has(X, Y)) p.set(X, Y, s);
  }
  return p;
};

// ---------------------------------------------------------------- Rohbau

/** Baustrahler auf dem Dreibein */
const strahler = (): Pix =>
  bild(60, 112, (p) => {
    for (const x of [6, 30, 54]) p.line(30, 54, x, 110, GELB[3]), p.line(31, 54, x + 1, 110, GELB[1]);
    p.rect(28, 38, 4, 24, STAHL[3]);
    p.rect(6, 34, 48, 4, GELB[2]);
    for (const x of [3, 32]) {
      kiste(p, x, 8, 25, 25, GELB, 2);
      p.rect(x + 3, 11, 19, 19, emi('#ffe9b0'));
      p.rect(x + 5, 15, 15, 11, emi('#ffffff'));
      for (let y = 13; y < 30; y += 4) p.rect(x + 3, y, 19, 1, emi('#e89a3a'));
    }
  });
const mischer = (): Pix =>
  bild(104, 104, (p) => {
    for (const [a, b] of [[24, 100], [80, 100]]) p.line(52, 62, a, b, ORANGE[3]), p.line(53, 62, a + 1, b, ORANGE[1]), p.line(54, 62, a + 2, b, ORANGE[1]);
    p.disc(84, 92, 10, 10, STAHL[0]);
    p.disc(84, 92, 5, 5, STAHL[4]);
    p.capsule(66, 60, 36, 34, 29, 17, ORANGE);
    for (let i = -4; i < 5; i++) p.line(52 + i * 5, 24 + i * 4 + 18, 40 + i * 5, 44 + i * 4 + 18, ORANGE[1]);
    p.disc(28, 27, 15, 12, ORANGE[1]);
    p.disc(28, 27, 12, 9, SCHWARZ);
    // aus der Trommel hängt ein Arm
    p.capsule(27, 30, 16, 54, 4, 3, HAUT);
    for (const d of [-3, 0, 3]) p.line(16 + d, 56, 15 + d * 1.3, 63, HAUT[3]);
    for (let y = 30; y < 58; y++) if (y % 5) p.set(22 - (y - 30) * 0.25, y, BLUT[2]);
    kiste(p, 78, 44, 18, 22, STAHL, 2);
  });
const kegel = (): Pix =>
  bild(36, 50, (p) => {
    p.rect(1, 44, 34, 5, ORANGE[1]);
    for (let y = 2; y < 45; y++) {
      const w = 2 + y * 0.26;
      for (let x = -w; x <= w; x++) p.set(18 + x, y, (y > 14 && y < 22) || (y > 30 && y < 37) ? WEISS[x < 0 ? 5 : 3] : ORANGE[x < -w * 0.3 ? 4 : x < w * 0.5 ? 3 : 2]);
    }
  });
/** Absperrung vor dem Abgrund: zwei Latten, oben blinkt eine Leuchte */
const schranke = (): Pix => {
  const p = new Pix(128, 76);
  for (const x of [10, 112]) kiste(p, x, 8, 6, 67, STAHL, 3);
  for (const y of [18, 42]) for (let x = 0; x < 128; x++) for (let j = 0; j < 12; j++) p.set(x, y + j, (x + j) % 28 < 14 ? ORANGE[j < 2 ? 4 : j < 9 ? 3 : 1] : WEISS[j < 2 ? 5 : j < 9 ? 4 : 1]);
  for (const x of [13, 115]) p.disc(x, 6, 6, 6, emi('#ffb63a')), p.disc(x - 1, 5, 3, 3, emi('#fff2c0'));
  return p;
};
/** Rüstung: Rohre, zwei Lagen Bohlen, davor hängt ein Netz in Fetzen */
const geruest = (): Pix =>
  bild(192, 230, (p) => {
    for (const x of [8, 96, 182]) p.rect(x, 0, 4, 230, STAHL[5]), p.rect(x + 3, 0, 2, 230, STAHL[2]);
    for (const y of [70, 150]) {
      p.rect(2, y, 188, 7, ZEDER[3]);
      p.rect(2, y, 188, 1, ZEDER[5]);
      p.rect(2, y + 6, 188, 2, ZEDER[1]);
      p.rect(8, y - 32, 178, 3, STAHL[4]);
    }
    for (const [a, b, c, d] of [[10, 150, 96, 77], [184, 228, 98, 158], [98, 70, 182, 2]]) for (const k of [0, 1, 2]) p.line(a, b + k, c, d + k, STAHL[k ? 2 : 5]);
    for (let y = 6; y < 190; y++) for (let x = 100; x < 180 - (y > 110 ? (y - 110) * 0.7 + 8 * Math.sin(y * 0.4) : 0); x++) if ((x + y) % 5 === 0 || (x - y + 400) % 5 === 0) p.set(x, y, GIFT[2 + ((x >> 4) & 1)]);
  }, false);
/** Nackte Glühbirne am Kabel */
const birne = (): Pix =>
  bild(18, 64, (p) => {
    p.rect(8, 0, 2, 44, STAHL[1]);
    p.rect(6, 44, 6, 6, STAHL[3]);
    p.ball(9, 55, 6, 7, [emi('#ffb648'), emi('#ffd888'), emi('#ffffff')]);
  });
/** Kranhaken, und was daran hängt */
const haken = (): Pix =>
  bild(64, 190, (p) => {
    for (const x of [27, 35]) for (let y = 0; y < 50; y++) p.set(x, y, STAHL[y % 4 < 2 ? 5 : 2]), p.set(x + 1, y, STAHL[1]);
    kiste(p, 20, 46, 24, 20, GELB, 2);
    for (let a = -0.6; a < 3.9; a += 0.04) for (let r = 9; r < 14; r++) p.set(32 + Math.cos(a) * r, 78 + Math.sin(a) * r, STAHL[r < 11 ? 5 : 2]);
    const W = ramp('#4a2206', '#8a420c', '#c9661a', '#f09038');
    p.capsule(32, 98, 32, 132, 12, 10, W);
    p.capsule(22, 98, 14, 134, 5, 3, W);
    p.capsule(42, 98, 50, 134, 5, 3, W);
    p.capsule(28, 138, 25, 178, 6, 4, ramp('#0b1220', '#15223a', '#21365a'));
    p.capsule(37, 138, 40, 176, 6, 4, ramp('#0b1220', '#15223a', '#21365a'));
    for (const y of [112, 122]) p.rect(21, y, 23, 3, GELB[4]);
    p.ball(35, 88, 8, 8, HAUT);
    p.ball(34, 82, 10, 6, GELB);
    for (let i = 0; i < 9; i++) p.rect(24 + i * 2, 96, 2, 8 + ((i * 17) % 30), BLUT[2]);
  });

// ---------------------------------------------------------------- Dachgarten

const farn = (): Pix =>
  bild(110, 72, (p) => {
    const rng = mulberry32(431);
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI * (0.1 + (i / 11) * 0.8) + (rng() - 0.5) * 0.1;
      let x = 55,
        y = 70,
        vx = Math.cos(a) * 1.05,
        vy = Math.sin(a) * 1.25;
      const l = 42 + rng() * 14;
      for (let k = 0; k < l; k++) {
        x += vx;
        y += vy;
        vy += 0.017;
        p.set(x, y, BLATT[1]);
        if (k > 6 && k % 2 === 0) {
          const w = Math.sin((k / l) * Math.PI) * 5;
          for (let s = 1; s < w; s++) p.set(x - vy * s, y + vx * s + s * 0.3, BLATT[s < w * 0.5 ? 3 : 4 + (i & 1)]), p.set(x + vy * s, y - vx * s + s * 0.3, BLATT[s < w * 0.5 ? 2 : 3]);
        }
      }
    }
  });
/** Alter Baum, zu groß für dieses Haus; an seinen Ästen hängt Moos – und mehr */
const baum = (): Pix =>
  bild(300, 330, (p) => {
    const rng = mulberry32(437);
    const R = ramp('#0c0906', '#1a130d', '#2b2016', '#3f3021', '#574430');
    for (const [x, y] of [[104, 326], [196, 328], [132, 328], [172, 328]]) p.capsule(150, 276, x, y, 12, 4, R);
    p.capsule(150, 300, 144, 190, 20, 15, R);
    const AE = [[144, 200, 62, 126], [144, 196, 230, 118], [146, 190, 112, 74], [146, 190, 190, 62], [100, 154, 30, 150], [200, 146, 272, 150]];
    for (const [a, b, c, d] of AE) p.capsule(a, b, c, d, 10, 4, R);
    for (let y = 190; y < 326; y++) for (const s of [-9, -2, 6]) if (rng() < 0.7) p.set(147 + s + Math.sin(y * 0.1 + s) * 3, y, R[0]);
    for (let i = 0; i < 640; i++) {
      const a = rng() * 6.283,
        r = Math.sqrt(rng()),
        x = 150 + Math.cos(a) * r * 138,
        y = 88 + Math.sin(a) * r * 78;
      const k = Math.sin(x * 0.06) + Math.sin(y * 0.09 + x * 0.03);
      if (k < -1.0) continue;
      const o = y > 120 ? 0 : y > 70 ? 1 : 2;
      p.ball(x, y, 5 + rng() * 5, 3 + rng() * 3, BLATT.slice(o, o + 4));
    }
    for (let i = 0; i < 26; i++) {
      const x = 22 + rng() * 256;
      let y = 130 + rng() * 26;
      for (let k = 0, l = 16 + rng() * 46; k < l; k++) p.set(x + Math.sin(k * 0.2 + i) * 1.5, y++, BLATT[1 + ((k + i) % 3)]);
    }
    // ein Strick, leer
    p.rect(62, 128, 2, 62, hex('#8f7a52'));
    for (let a = 0; a < 6.3; a += 0.06) for (const r of [8, 9]) p.set(63 + Math.cos(a) * r * 0.8, 200 + Math.sin(a) * r * 1.2, hex('#a68f62'));
  });
/** Ranken, die aus der Decke hängen */
const ranken = (): Pix => {
  const p = new Pix(96, 150);
  const rng = mulberry32(443);
  for (let i = 0; i < 11; i++) {
    let x = 6 + i * 8.5;
    const l = 46 + rng() * 98;
    for (let y = 0; y < l; y++) {
      x += Math.sin(y * 0.09 + i * 2) * 0.28;
      p.set(x, y, BLATT[1]);
      if (y % 6 === (i % 6)) blatt(p, x, y, rng() < 0.5 ? 0.5 : 2.6, 5 + rng() * 3, 2, 0.1);
    }
  }
  return p;
};
/** Efeu auf einer Wand */
const efeu = (): Pix => {
  const p = new Pix(128, 128);
  const rng = mulberry32(449);
  for (let i = 0; i < 12; i++) {
    let x = 50 + rng() * 30,
      y = 127,
      a = -Math.PI / 2 + (rng() - 0.5) * 1.7;
    for (let k = 0, l = 50 + rng() * 66; k < l; k++) {
      a += (rng() - 0.5) * 0.3;
      x += Math.cos(a);
      y += Math.sin(a);
      p.set(x, y, BLATT[0]);
      if (k % 4 === 0) blatt(p, x, y, rng() * 6.28, 5, 2.4, 0);
    }
  }
  return p;
};
/** Pilze, die von selbst leuchten: blaugrün */
const pilze = (): Pix =>
  bild(70, 46, (p) => {
    for (const [x, h, r] of [[16, 18, 9], [34, 32, 13], [54, 22, 10], [44, 10, 6], [7, 9, 5]]) {
      p.capsule(x, 45, x + 1, 46 - h, 2, 2, PILZ.slice(1));
      for (let y = 0; y < r * 0.8; y++) for (let u = -r; u <= r; u++) if ((u / r) ** 2 + ((y - r * 0.75) / (r * 0.75)) ** 2 < 1) p.set(x + u, 46 - h - r * 0.5 + y, emi(['#c8fdff', '#6fe6ee', '#2fb4c4', '#1c8498'][Math.min(3, Math.floor((y / r) * 2.6 + (u / r + 1) * 0.9))]));
      p.rect(x - r + 2, 46 - h + r * 0.28, r * 2 - 3, 1, emi('#e8ffff'));
    }
  });
/** Die Statue des Gründers; der Garten wächst an ihr hoch, die Augen sind frisch ausgekratzt */
const statue = (): Pix =>
  bild(110, 236, (p) => {
    kiste(p, 18, 186, 74, 48, STEIN, 3);
    kiste(p, 12, 180, 86, 9, STEIN, 4);
    p.capsule(48, 182, 46, 128, 9, 11, STEIN);
    p.capsule(64, 182, 66, 128, 9, 11, STEIN);
    p.capsule(56, 126, 55, 78, 21, 23, STEIN);
    p.capsule(36, 80, 22, 118, 8, 6, STEIN);
    p.capsule(22, 118, 40, 132, 6, 5, STEIN);
    p.capsule(76, 78, 98, 40, 8, 6, STEIN);
    p.capsule(98, 40, 96, 14, 6, 4, STEIN);
    p.ball(55, 42, 14, 17, STEIN);
    p.ball(55, 30, 15, 9, STEIN.slice(0, 5));
    p.tri(48, 62, 62, 62, 55, 96, STEIN[1]);
    for (const x of [47, 58]) p.rect(x, 39, 6, 5, SCHWARZ), p.rect(x + 2, 44, 2, 16, BLUT[3]);
    p.rect(49, 51, 13, 2, STEIN[0]);
    schrift(p, 'CORVIN', 33, 202, 1, () => STEIN[0]);
    const rng = mulberry32(457);
    for (let i = 0; i < 120; i++) {
      const y = 230 - rng() * rng() * 180,
        x = 20 + rng() * 70;
      if (p.has(x, y)) blatt(p, x, y, rng() * 6.28, 6, 2.6, 0.05);
    }
  });
const gartenlicht = (): Pix =>
  bild(30, 76, (p) => {
    p.rect(13, 30, 4, 45, STAHL[2]);
    p.rect(13, 30, 1, 45, STAHL[5]);
    kiste(p, 5, 4, 20, 3, STAHL, 3);
    p.rect(7, 7, 16, 22, emi('#ffd98a'));
    p.rect(11, 10, 8, 16, emi('#fffbe6'));
    for (const x of [7, 14, 22]) p.rect(x, 7, 1, 22, STAHL[1]);
    kiste(p, 5, 29, 20, 3, STAHL, 2);
  });

export const turmNeuDeko: Deko = {
  tu_etage_8: () => etage('08'),
  tu_etage_17: () => etage('17'),
  tu_etage_25: () => etage('25'),
  tu_etage_34: () => etage('34'),
  tu_spa: () => neon('SPA', '#ff6ad8', 6),
  tu_relax: () => neon('RELAX', '#4fe8ff', 4),
  tu_liege: liege,
  tu_dusche: dusche,
  tu_treibt: treibt,
  tu_mikroskop: mikroskop,
  tu_kolben: kolben,
  tu_fass: fass,
  tu_gas: gasflasche,
  tu_tank_riss: tankRiss,
  tu_tank_leer: tankLeer,
  tu_oplampe: oplampe,
  tu_bahre: bahre,
  tu_bio: biogefahr,
  tu_strahler: strahler,
  tu_mischer: mischer,
  tu_kegel: kegel,
  tu_schranke: schranke,
  tu_geruest: geruest,
  tu_birne: birne,
  tu_haken: haken,
  tu_farn: farn,
  tu_baumalt: baum,
  tu_ranken: ranken,
  tu_efeu: efeu,
  tu_pilze: pilze,
  tu_statue: statue,
  tu_gartenlicht: gartenlicht,
};
