// Corvin Tower, Wände: Putz, Tapete, Holz, Marmor, Glas, Serverschränke, Regale – und das Fensterband mit der Stadt bei Nacht.
// Fuß (…0) ist die Kachel am Boden, mit Sockelleiste; …1 läuft darüber weiter.
import { Pix, emi, hex, ramp, type Col } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { POLISHED, T } from '../ids';
import { fahnen, flaeche, platte, riss, schwall, ton } from './buero-werk';
import { spiegel } from './krypta-boeden';
import { rauschen } from './meissel';
import { tafelbild, type Fein } from './werk';

const PUTZ = ramp('#3b4046', '#5a6068', '#7c838a', '#9da3a8', '#b8bdc0', '#d0d3d4');
const TEAL = ramp('#08201f', '#0d3130', '#144645', '#1c5d5b', '#2a7874', '#429690');
const TAPETE = ramp('#4a3c12', '#6e5b1e', '#92792c', '#b0943c', '#c6ab50', '#d8c069');
const NUSS = ramp('#170b07', '#28130b', '#3d1f11', '#552d18', '#6f3f22', '#8c5531');
const CREME = ramp('#4c443c', '#776b5d', '#9c8e7b', '#bcae97', '#d3c8b1', '#e8dfcc');
const GOLD = ramp('#3d2a0e', '#6b4c19', '#9a7126', '#c8983a', '#ecc664', '#fff0b0');
const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const SCHWARZ = ramp('#050608', '#0b0d11', '#13161b', '#1c2026', '#282d35', '#3a414b');
const PAPPE = ramp('#2e1e10', '#4a321b', '#68482a', '#866039', '#a47a4b', '#bf9561');
const LEISTE = ramp('#101216', '#1a1d22', '#262a31', '#363b44');
const GRAU = ramp('#33373a', '#4b5053', '#63686b', '#7b8083', '#93989a');

const sockel = (p: Pix, R: Col[] = LEISTE, h = 9): Pix => {
  for (let y = 64 - h; y < 64; y++) for (let x = 0; x < 64; x++) p.set(x, y, R[y === 64 - h ? R.length - 1 : y > 61 ? 0 : Math.min(R.length - 1, 1 + (y < 64 - h + 3 ? 1 : 0))]);
  return p;
};

// ---------------------------------------------------------------- Putz und Tapete

function putz(R: Col[], seed: number, fuss: boolean, schmutz = 0.14): Pix {
  const a = rauschen(seed, 5),
    b = rauschen(seed + 1, 26);
  const p = flaeche(R, (x, y) => 0.66 + (a(x, y) - 0.5) * 0.16 + (b(x, y) - 0.5) * 0.1 - (x === 63 ? 0.12 : 0));
  fahnen(p, seed + 5, schmutz);
  return fuss ? sockel(p) : p;
}

/** Die gelbe Tapete der dreizehnten Etage: Streifen, dazwischen kleine Winkel, überall Schlieren */
function tapete(fuss: boolean, schaden: number): Pix {
  const a = rauschen(131, 4),
    b = rauschen(132, 22);
  const p = flaeche(TAPETE, (x, y) => {
    let t = 0.62 + (a(x, y) - 0.5) * 0.2 + (b(x, y) - 0.5) * 0.1;
    const s = x % 16;
    if (s === 0 || s === 1) t -= 0.14;
    const u = Math.abs(s - 9),
      v = (y + (Math.floor(x / 16) & 1) * 8) % 16;
    if (u < 5 && (v === u + 3 || v === u + 4)) t -= 0.12;
    return t;
  });
  fahnen(p, 133 + schaden * 7, 0.2 + schaden * 0.16);
  if (schaden > 1) {
    // eine Bahn hat sich gelöst: darunter grauer Putz, der Rand rollt sich ein
    for (let y = 0; y < 46; y++) {
      const w = 15 - Math.floor(y / 5) + ((y * 7) % 3);
      for (let x = 0; x < w; x++) p.set(18 + x, y, ton(GRAU, 0.34 + (b(x, y) - 0.5) * 0.4, x, y));
      p.set(18 + w, y, TAPETE[5]);
      p.set(19 + w, y, TAPETE[1]);
    }
  }
  return fuss ? sockel(p, ramp('#2a210c', '#4a3a14', '#6c561f', '#8b7130')) : p;
}

// ---------------------------------------------------------------- Holz und Marmor

function holz(art: 0 | 1 | 2): Pix {
  const n = rauschen(141, 26, 3),
    m = rauschen(142, 5, 1);
  const maser = (x: number, y: number): number => 0.42 + (n(x + m(x, y) * 10, y) - 0.5) * 0.5;
  const p = flaeche(NUSS, maser);
  if (art !== 1) {
    // Füllung: ein Rahmen, innen zurückgesetzt
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const d = Math.min(x, 63 - x, art === 0 ? y + 64 : y);
      if (d === 0) p.set(x, y, NUSS[0]);
      if (d === 7) p.set(x, y, NUSS[x < 32 ? 0 : 5]);
      if (d === 8) p.set(x, y, NUSS[x < 32 ? 1 : 4]);
    }
  } else for (let y = 0; y < 64; y++) for (const x of [0, 7, 8, 55, 56]) p.set(x, y, NUSS[x === 0 ? 0 : x === 7 ? 0 : x === 8 ? 1 : x === 55 ? 4 : 5]);
  if (art === 2) for (let x = 0; x < 64; x++) for (let y = 0; y < 4; y++) p.set(x, y, GOLD[[4, 3, 2, 1][y]]);
  return art === 0 ? sockel(p, ramp('#0c0504', '#1a0c07', '#2a140b', '#4a2814'), 11) : p;
}

function steinwand(art: 0 | 1 | 2): Pix {
  const a = rauschen(151, 4),
    b = rauschen(152, 9),
    c = rauschen(153, 3);
  const p = flaeche(CREME, (x, y) => {
    if (x === 63) return 0.05;
    if (x === 0) return 0.9;
    const v = Math.abs(a(x + b(x, y) * 14, y * 0.999 + c(x, y) * 20) - 0.5);
    return 0.66 + (b(x, y) - 0.5) * 0.16 - (v < 0.02 ? 0.34 : v < 0.05 ? 0.14 : 0);
  });
  if (art === 0) {
    for (let y = 46; y < 64; y++) for (let x = 0; x < 64; x++) p.set(x, y, y === 46 ? GOLD[4] : y === 47 ? GOLD[2] : ton(SCHWARZ, 0.5 + (b(x, y) - 0.5) * 0.5, x, y));
  }
  if (art === 2) {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      if (y >= 20 && y < 28) p.set(x, y, GOLD[[5, 4, 3, 3, 3, 2, 2, 1][y - 20]]);
      else if (y >= 28 && y < 31) p.set(x, y, CREME[1]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Rechenzentrum

function metall(art: 0 | 1 | 2): Pix {
  const p = new Pix(64, 64);
  const k = rauschen(161, 30, 5);
  platte(p, 0, 0, 64, 64, STAHL, 0.3, k);
  platte(p, 6, 6, 52, 52, STAHL, 0.36, k);
  for (const [x, y] of [[3, 3], [59, 3], [3, 59], [59, 59]]) p.rect(x, y, 2, 2, STAHL[5]);
  if (art === 1) for (let y = 14; y < 50; y += 6) {
    p.rect(14, y, 36, 3, 0x050709);
    p.rect(14, y + 3, 36, 1, STAHL[5]);
  }
  if (art === 2) {
    // Lichtleiste quer
    p.rect(0, 28, 64, 8, STAHL[1]);
    p.rect(0, 30, 64, 4, emi('#39b6ff'));
    p.rect(0, 31, 64, 2, emi('#d6f4ff'));
  }
  return p;
}

const LEDS = [emi('#35ff8c'), emi('#35ff8c'), emi('#4cc9ff'), emi('#4cc9ff'), emi('#ffb52e')];

/** Serverschrank: Einschübe hinter einem Rahmen, jeder mit seinen Lämpchen; rack 3 steht offen, die Kabel hängen heraus */
function rack(art: number): Pix {
  const rng = mulberry32(170 + art);
  const p = flaeche(SCHWARZ, () => 0.3);
  for (let y = 0; y < 64; y++) for (const x of [0, 1, 2, 61, 62, 63]) p.set(x, y, STAHL[x === 0 || x === 61 ? 4 : x === 2 || x === 63 ? 0 : 2]);
  for (let n = 0; n < 8; n++) {
    const y = n * 8;
    platte(p, 4, y, 56, 7, SCHWARZ, 0.55);
    if (art === 2 && (n === 3 || n === 4)) {
      p.rect(4, y, 56, 8, 0x020304);
      continue;
    }
    const k = Math.floor(rng() * 3);
    if (k === 0) for (let x = 20; x < 56; x += 3) p.rect(x, y + 2, 2, 3, 0x020304);
    else if (k === 1) for (let x = 8; x < 40; x += 8) platte(p, x, y + 1, 7, 5, STAHL, 0.24);
    else for (let x = 10; x < 56; x += 5) p.rect(x, y + 2, 3, 2, rng() < 0.45 ? LEDS[Math.floor(rng() * 5)] : 0x050709);
    for (let i = 0; i < 4; i++) p.rect(7 + i * 3, y + 3, 2, 1, rng() < 0.7 ? LEDS[Math.floor(rng() * 5)] : SCHWARZ[1]);
  }
  if (art === 3) {
    const C = [0x1f6fb0, 0xb07a1f, 0x2c9a5a, 0x8c8f96];
    for (let i = 0; i < 13; i++) {
      let x = 8 + rng() * 48;
      const c = C[i & 3];
      for (let y = Math.floor(rng() * 20); y < 64; y++) {
        x += Math.sin(y / 6 + i * 2) * 0.7;
        p.set(x, y, c);
        p.set(x + 1, y, hex('#0a0c10'));
      }
    }
  }
  return p;
}

// ---------------------------------------------------------------- Glas

/** Glaswand eines Besprechungsraums: dunkles Glas im Stahlrahmen, in Augenhöhe ein Band aus Mattglas */
function glas(fuss: boolean): Pix {
  const p = flaeche(ramp('#0b161b', '#10222a', '#17313b', '#21434f', '#33606d', '#5b8d99'), (x, y) => {
    const s = (x + y) % 64;
    return 0.34 + (s > 20 && s < 30 ? 0.26 : s > 33 && s < 36 ? 0.2 : 0) - y / 400;
  });
  for (let y = 0; y < 64; y++) for (const x of [0, 1, 2, 62, 63]) p.set(x, y, STAHL[x === 0 ? 5 : x === 63 ? 1 : 3]);
  if (fuss) {
    for (let x = 3; x < 62; x++) for (let y = 6; y < 30; y++) if ((y % 6) < 4) p.set(x, y, ton(ramp('#4d6a72', '#6f8f97', '#96b4ba'), 0.5 + ((x + y) % 64 > 20 && (x + y) % 64 < 30 ? 0.3 : 0), x, y));
    sockel(p, STAHL.slice(1, 5), 7);
  }
  return spiegel(p, POLISHED);
}

/** Fensterband: vier Kacheln breit, drei hoch. Draußen die Stadt: Türme voller Lichter vor dem Dunst, Leuchtschrift, Regenfäden am Glas */
function stadt(): Pix {
  const W = 256,
    H = 192;
  const rng = mulberry32(181);
  const HIMMEL = ramp('#04050e', '#080a1a', '#0e1129', '#171a3b', '#26234f', '#3c2c5e', '#57365f');
  const p = flaeche(HIMMEL, (_, y) => 0.06 + (y / H) * 0.95, W, H);
  for (let i = 0; i < 60; i++) p.set(rng() * W, rng() * 60, emi(rng() < 0.3 ? '#cfd8ff' : '#6a74b0'));
  const reihe = (R: Col[], hoch: number, breit: number, dicht: number, farben: string[]): void => {
    for (let x = -4; x < W; ) {
      const w = Math.floor(breit * (0.7 + rng() * 0.7)),
        h = Math.floor(hoch * (0.55 + rng() * 0.6)),
        y0 = H - h;
      const f = emi(farben[Math.floor(rng() * farben.length)]);
      for (let y = y0; y < H; y++) for (let i = 0; i < w; i++) p.set(x + i, y, R[i === 0 ? 2 : i > w - 3 ? 0 : 1]);
      for (let y = y0 + 4; y < H - 2; y += 4) for (let i = 2; i < w - 3; i += 3) if (rng() < dicht) p.rect(x + i, y, 2, 2, rng() < 0.12 ? emi('#9fe2ff') : f);
      if (rng() < 0.5) {
        p.line(x + w / 2, y0 - 12, x + w / 2, y0, R[2]);
        p.rect(x + w / 2, y0 - 13, 1, 2, emi('#ff5a7a'));
      }
      x += w + Math.floor(rng() * 4);
    }
  };
  reihe(ramp('#120f2b', '#19163a', '#221d4a'), 128, 20, 0.2, ['#6f5f9a', '#8a6a94', '#5f6aa8']);
  reihe(ramp('#0a0a1c', '#101027', '#1b1a3a'), 92, 26, 0.34, ['#d8a85a', '#e8c987', '#7cb8e0']);
  reihe(ramp('#040409', '#07070f', '#111122'), 50, 34, 0.4, ['#ffd27a', '#ffe9b8', '#ffb45a']);
  // Leuchtreklamen
  for (const [x, y, w, h, c] of [[38, 112, 4, 30, '#ff4fd0'], [122, 96, 20, 5, '#3fe8ff'], [196, 120, 4, 26, '#9a6bff'], [224, 134, 16, 4, '#ffb03a']] as const) p.rect(x, y, w, h, emi(c));
  // Regen am Glas
  for (let i = 0; i < 90; i++) {
    const x = rng() * W,
      y = rng() * H;
    for (let k = 0, l = 2 + rng() * 9; k < l; k++) {
      const X = Math.floor(x - k * 0.2),
        Y = Math.floor(y + k);
      const j = (Y * W + X) * 4;
      if (X >= 0 && Y < H) for (let c = 0; c < 3; c++) p.d[j + c] = Math.min(255, p.d[j + c] + 26);
    }
  }
  // Rahmen: eine Scheibe je zwei Schritte, Kämpfer auf Brusthöhe
  for (let y = 0; y < H; y++) for (const x of [0, 128]) for (let i = 0; i < 6; i++) p.set((x + i - 3 + W) % W, y, STAHL[[4, 3, 2, 2, 1, 0][i]]);
  for (let x = 0; x < W; x++) {
    for (let i = 0; i < 5; i++) p.set(x, i, STAHL[[1, 1, 2, 3, 0][i]]);
    for (let i = 0; i < 4; i++) p.set(x, 128 + i, STAHL[[4, 3, 2, 0][i]]);
    for (let i = 0; i < 12; i++) p.set(x, H - 12 + i, STAHL[i === 0 ? 5 : i < 3 ? 3 : i > 10 ? 0 : 2]);
  }
  return p;
}

// ---------------------------------------------------------------- Regale

function regal(art: number): Pix {
  const rng = mulberry32(191 + art);
  const p = flaeche(SCHWARZ, () => 0.2);
  for (const y0 of [0, 32]) {
    for (let x = 2; x < 61; ) {
      const w = 8 + Math.floor(rng() * 9);
      if (x + w > 62) break;
      const h = 18 + Math.floor(rng() * 9);
      if (rng() < 0.2 + art * 0.12) {
        x += w;
        continue;
      }
      if (rng() < 0.45) platte(p, x, y0 + 30 - h, w, h, PAPPE, 0.45 + rng() * 0.2);
      else for (let i = 0; i < w; i += 4) {
        const R = [ramp('#151b24', '#232d3a', '#374658'), ramp('#2c1014', '#471a20', '#652931'), ramp('#1a241a', '#2a3a2a', '#40573f'), ramp('#3a3a38', '#5b5b57', '#83837d')][Math.floor(rng() * 4)];
        platte(p, x + i, y0 + 4 + Math.floor(rng() * 3), 4, 26, R, 0.5);
        p.rect(x + i + 1, y0 + 12, 2, 6, 0xb9b4a2);
      }
      p.rect(x + 2, y0 + 20, Math.min(6, w - 3), 4, 0xc9c2ab);
      x += w;
    }
    for (let x = 0; x < 64; x++) for (let i = 0; i < 3; i++) p.set(x, y0 + 29 + i, STAHL[[4, 2, 0][i]]);
  }
  for (let y = 0; y < 64; y++) p.set(0, y, STAHL[4]), p.set(1, y, STAHL[2]), p.set(62, y, STAHL[3]), p.set(63, y, STAHL[1]);
  return p;
}

function buecher(seed: number): Pix {
  const rng = mulberry32(seed);
  const p = flaeche(NUSS, () => 0.05);
  const F = [ramp('#2b0d0f', '#4a171a', '#6d272a'), ramp('#0d1f2b', '#173447', '#245069'), ramp('#152515', '#233c22', '#365a34'), ramp('#2c2110', '#4a381b', '#70562b'), ramp('#161319', '#26212b', '#3b3442')];
  for (const y0 of [0, 32]) {
    for (let x = 4; x < 59; ) {
      const w = 3 + Math.floor(rng() * 4),
        h = 20 + Math.floor(rng() * 8);
      if (x + w > 60) break;
      platte(p, x, y0 + 28 - h, w, h, F[Math.floor(rng() * 5)], 0.5);
      if (rng() < 0.6) p.rect(x + 1, y0 + 32 - h, w - 2, 1, GOLD[3]);
      x += w;
    }
    for (let x = 0; x < 64; x++) for (let i = 0; i < 4; i++) p.set(x, y0 + 28 + i, NUSS[[5, 4, 2, 0][i]]);
  }
  for (let y = 0; y < 64; y++) for (let i = 0; i < 4; i++) p.set(i, y, NUSS[[5, 4, 3, 0][i]]), p.set(60 + i, y, NUSS[[5, 4, 2, 0][i]]);
  return p;
}

// ---------------------------------------------------------------- Besondere Wände

function lamellen(): Pix {
  const p = flaeche(PUTZ, (_, y) => (y % 5 === 0 ? 0.9 : y % 5 === 4 ? 0.04 : 0.55));
  for (let y = 0; y < 64; y += 5) for (let x = 0; x < 64; x++) if ((y / 5) % 4 === 1) p.set(x, y + 4, emi('#2a3b78'));
  for (let y = 0; y < 64; y++) p.set(14, y, PUTZ[1]), p.set(50, y, PUTZ[1]);
  return p;
}

function kork(): Pix {
  const rng = mulberry32(201);
  const p = putz(PUTZ, 121, false);
  platte(p, 3, 8, 58, 44, STAHL, 0.5);
  for (let y = 11; y < 49; y++) for (let x = 6; x < 58; x++) p.set(x, y, ton(PAPPE, 0.55 + (rng() - 0.5) * 0.5, x, y));
  for (const [x, y, w, h, c] of [[10, 14, 12, 14, 0xd6d2c2], [26, 13, 9, 9, 0xd9cf6a], [39, 16, 14, 11, 0xc4ccd2], [12, 32, 9, 8, 0x8fc1a0], [27, 28, 13, 17, 0xddd8c8], [45, 32, 8, 12, 0xd08a62]] as const) {
    p.rect(x + 1, y + 1, w, h, PAPPE[0]);
    p.rect(x, y, w, h, c);
    for (let i = 3; i < h - 2; i += 3) p.rect(x + 2, y + i, w - 4 - ((i * 5) % 4), 1, 0x5a5852);
    p.set(x + (w >> 1), y, 0x9fdcff);
  }
  schwall(p, 47, 40, 8, 204);
  return p;
}

function sturz(R: Col[], licht: Col | null): Pix {
  const p = flaeche(R, (x, y) => (x === 63 ? 0.3 : 0.6) - (y / 64) * 0.06);
  for (let x = 0; x < 64; x++) {
    for (let i = 0; i < 6; i++) p.set(x, 58 + i, licht !== null && i > 1 && i < 5 ? licht : LEISTE[i === 0 ? 3 : 1]);
  }
  return p;
}

function kabinenwand(fuss: boolean): Pix {
  const n = rauschen(211, 30, 2);
  const p = flaeche(STAHL, (x, y) => 0.56 + (n(x, y) - 0.5) * 0.22 + (x < 2 ? 0.2 : x > 61 ? -0.3 : 0));
  if (fuss) {
    for (let x = 0; x < 64; x++) for (let i = 0; i < 6; i++) p.set(x, 4 + i, GOLD[[4, 5, 3, 2, 1, 0][i]]);
    sockel(p, STAHL.slice(0, 4), 8);
  } else for (let x = 0; x < 64; x++) for (let i = 0; i < 4; i++) p.set(x, 30 + i, emi(['#c88a3a', '#ffe2a6', '#ffe2a6', '#c88a3a'][i]));
  return p;
}

/** Bildwand in der Überwachung: vier Schirme je Kachelpaar – Rauschen, leere Flure, ein Umriss, der zurückschaut */
function bildwand(): Pix {
  const rng = mulberry32(221);
  const p = flaeche(SCHWARZ, () => 0.3, 128, 128);
  const B = ramp('#03110f', '#06302b', '#0d5a4f', '#2aa38b', '#a8ffe8').map((c) => emi(c));
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x0 = i * 32 + 2,
      y0 = j * 32 + 3,
      art = (i * 3 + j * 5) % 6;
    for (let y = 0; y < 26; y++) for (let x = 0; x < 28; x++) {
      let k = 1;
      if (art === 0) k = Math.floor(rng() * 4);
      else if (art === 5) k = 0;
      else {
        // ein Flur in Flucht
        const d = Math.max(Math.abs(x - 14) / 14, Math.abs(y - 12) / 13);
        k = d < 0.25 ? 0 : d < 0.55 ? 1 : 2;
        if (y < 12 && Math.abs(x - 14) < (12 - y) * 0.5 && y % 4 < 2) k = 4;
        if (art === 3 && Math.hypot(x - 14, (y - 10) * 1.1) < 2.6) k = 4;
        if (art === 3 && Math.abs(x - 14) < 3 && y > 12 && y < 20) k = 3;
      }
      if (y % 3 === 2) k = Math.max(0, k - 1);
      p.set(x0 + x, y0 + y, B[k]);
    }
  }
  return p;
}

function aquarium(): Pix {
  const rng = mulberry32(231);
  const W = 128;
  const R = ['#04202e', '#07374a', '#0b5670', '#15809a', '#3cb6c6', '#a8f4ee'].map((c) => emi(c));
  const p = new Pix(W, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < W; x++) {
    const s = Math.sin(x / 9 + y / 14) + Math.sin(x / 5 - y / 23);
    p.set(x, y, ton(R, 0.62 - y / 110 + (s > 1.2 ? 0.2 : 0), x, y));
  }
  for (let i = 0; i < 13; i++) {
    let x = 4 + rng() * 120;
    for (let y = 58; y > 58 - 12 - rng() * 26; y--) p.rect((x += Math.sin(y / 4 + i) * 0.5), y, 2, 1, rng() < 0.3 ? 0x1f6a44 : 0x0e3b2a);
  }
  // Fische, die auf dem Rücken treiben
  for (const [x, y, c] of [[24, 9, '#ffb04a'], [70, 7, '#ffd9a0'], [102, 11, '#ff8a5a'], [50, 30, '#d8f0ff']] as const) {
    p.disc(x, y, 5, 3, emi(c));
    p.tri(x + 4, y, x + 9, y - 3, x + 9, y + 3, emi(c));
    p.set(x - 3, y, 0x081018);
  }
  for (let x = 0; x < W; x++) for (let i = 0; i < 4; i++) p.set(x, i, STAHL[[5, 3, 2, 0][i]]), p.set(x, 60 + i, STAHL[[4, 3, 2, 0][i]]);
  for (let y = 0; y < 64; y++) for (let i = 0; i < 3; i++) p.set(i, y, STAHL[[4, 2, 1][i]]), p.set(W - 3 + i, y, STAHL[[3, 2, 0][i]]);
  for (let y = 54; y < 60; y++) for (let x = 3; x < W - 3; x++) p.set(x, y, [0x3a3526, 0x5b5338, 0x2a2a20][(x * 7 + y * 3) % 3]);
  return p;
}

/** Fassaden der Nachbartürme, vom Dach aus gesehen: dunkles Glas, hier und da brennt noch Licht */
function fassade(): Pix {
  const rng = mulberry32(241);
  const p = flaeche(ramp('#05060d', '#0a0c17', '#111423', '#1a1e33'), (x) => 0.5 + (x % 16 < 2 ? 0.3 : 0), 128, 128);
  const F = ['#ffd27a', '#ffe9b8', '#9fd6ff', '#ffb45a'].map((c) => emi(c));
  for (let y = 2; y < 128; y += 8) for (let x = 3; x < 128; x += 8) {
    const an = rng() < 0.3;
    p.rect(x, y, 5, 4, an ? F[Math.floor(rng() * 4)] : 0x0b1020);
  }
  return p;
}

const bruestung = (): Pix => {
  const a = rauschen(251, 5),
    b = rauschen(252, 24);
  const p = flaeche(GRAU, (x, y) => 0.4 + (a(x, y) - 0.5) * 0.4 + (b(x, y) - 0.5) * 0.25 + (y < 4 ? 0.25 : 0));
  fahnen(p, 253, 0.3);
  riss(p, 20, 20, 30, 5, GRAU[0]);
  return p;
};
const betonwand = (): Pix => {
  const a = rauschen(255, 4),
    b = rauschen(256, 20);
  const p = flaeche(GRAU, (x, y) => (x === 0 || y === 0 ? 0.06 : 0.42 + (a(x, y) - 0.5) * 0.4 + (b(x, y) - 0.5) * 0.2));
  for (const [x, y] of [[12, 12], [52, 12], [12, 52], [52, 52]]) p.disc(x, y, 2.5, 2.5, GRAU[0]);
  fahnen(p, 257, 0.24);
  return p;
};

const blutwand = (p: Pix, seed: number): Pix => (schwall(p, 32, 22, 15, seed), p);

export const bueroWaende: Fein = {
  [T.BU_PUTZ0]: () => putz(PUTZ, 121, true),
  [T.BU_PUTZ1]: () => putz(PUTZ, 121, false),
  [T.BU_PUTZ_BLUT]: () => blutwand(putz(PUTZ, 121, true), 301),
  [T.BU_TEAL0]: () => putz(TEAL, 125, true),
  [T.BU_TEAL1]: () => putz(TEAL, 125, false),
  [T.BU_TAPETE0]: () => tapete(true, 0),
  [T.BU_TAPETE1]: () => tapete(false, 1),
  [T.BU_TAPETE2]: () => tapete(true, 2),
  [T.BU_HOLZ0]: () => holz(0),
  [T.BU_HOLZ1]: () => holz(1),
  [T.BU_HOLZ2]: () => holz(2),
  [T.BU_STEIN0]: () => steinwand(0),
  [T.BU_STEIN1]: () => steinwand(1),
  [T.BU_STEIN2]: () => steinwand(2),
  [T.BU_METALL0]: () => metall(0),
  [T.BU_METALL1]: () => metall(1),
  [T.BU_METALL2]: () => metall(2),
  [T.BU_BETONW]: betonwand,
  [T.BU_GLAS0]: () => glas(true),
  [T.BU_GLAS1]: () => glas(false),
  [T.BU_RACK0]: () => rack(0),
  [T.BU_RACK1]: () => rack(1),
  [T.BU_RACK2]: () => rack(2),
  [T.BU_RACK3]: () => rack(3),
  [T.BU_AUFZUGW]: () => kabinenwand(true),
  [T.BU_REGAL0]: () => regal(0),
  [T.BU_REGAL1]: () => regal(1),
  [T.BU_REGAL2]: () => regal(2),
  [T.BU_BUCH0]: () => buecher(195),
  [T.BU_BUCH1]: () => buecher(196),
  [T.BU_LAMELLE]: lamellen,
  [T.BU_KORK]: kork,
  [T.BU_STURZ]: () => sturz(PUTZ, null),
  [T.BU_STURZ_D]: () => sturz(SCHWARZ, emi('#ffc46a')),
  [T.BU_KABINE_W0]: () => kabinenwand(true),
  [T.BU_KABINE_W1]: () => kabinenwand(false),
  ...tafelbild(T.BU_FENSTER, 4, 3, stadt),
  ...tafelbild(T.BU_VIDEO, 2, 2, bildwand),
  ...tafelbild(T.BU_AQUA, 2, 1, aquarium),
  ...tafelbild(T.BU_FASSADE, 2, 2, fassade),
  [T.BU_BRUESTUNG]: bruestung,
};
