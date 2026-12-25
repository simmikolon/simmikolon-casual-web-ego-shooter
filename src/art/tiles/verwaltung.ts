// Kacheln der Verwaltung (Turmsturm, Etage 5): ein amerikanisches Büro der Achtziger. Mandelfarbene Tapete über
// Eiche, Teppich in Altrosa, Terrazzo und Travertin, Glasbausteine, Lamellen vor den Fenstern, Mineralfaserdecken
// mit vergilbten Leuchten – dazu Stellwände, Hängeregister, Bandlaufwerke und die Beete im Lichthof.
//
// Wände stehen hier drei Kacheln hoch (Decken von 1,25 bis 3): das untere Feld trägt Sockel und Leisten, das
// mittlere (…_UP) ist von 1 bis 2 zu sehen, das obere von 2 bis 3. Weil jede Decke in anderer Höhe anschneidet,
// bleiben die oberen Felder ruhig – die Kanten setzt der Sturz (W8_TRIM).
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { tileNoise } from './common';
import { T, TILE } from './ids';
import { AMBER, BRASSP, EXIT, INK, LEAF, LIT, RED, STAR, STEEL, bevel, grain, mullions, skyAt, write } from './turm';

// ---------------------------------------------------------------- Farben

/** Tapete in Mandel, honigfarbene Eiche, Travertin */
const ALM = ramp('#453b2e', '#645743', '#84745b', '#9f8f74', '#b3a487', '#cbbc9f');
const OAK = ramp('#2e190b', '#4f2d14', '#744620', '#98622f', '#b87e44', '#d59d61');
const TRAV = ramp('#483e33', '#675b4e', '#84776a', '#9b8e7e', '#aea290', '#c4b8a6');
/** Altrosa, Petrol, Burgund, Flaschengrün: die Farben von Teppichen und Polstern */
const MAUVE = ramp('#2d1a23', '#432836', '#5b3849', '#734a5d', '#8c5f73', '#a87b8d');
const TEAL = ramp('#0b2123', '#123336', '#1c494c', '#2a6163', '#3e7d7d', '#5f9c99');
const BURG = ramp('#1c080c', '#300f16', '#491923', '#642733', '#7f3b47');
const FERN = ramp('#07170f', '#0d2417', '#153421', '#1f472e', '#2c5b3c');
/** Tweed im Großraum, Linoleum im Archiv, gestrichener Stein */
const TWEED = ramp('#23262a', '#32363a', '#43474a', '#56595a', '#6b6d6b');
const LINO = ramp('#2f2c22', '#423e30', '#565140', '#6b6550', '#817a63');
const BRICKC = ramp('#5b5749', '#7b7665', '#989380', '#b0ab96', '#c6c1ab');
const PAINT = ramp('#1c352c', '#28493c', '#365f4e', '#477763');
/** Beige Geräte und Blechmöbel; weiße Platten des Rechenzentrums; Decke */
const PUTTY = ramp('#413c31', '#615a4a', '#857c67', '#a59b83', '#bdb39a', '#d5ccb4');
const WHITEP = ramp('#40464c', '#586067', '#727980', '#888f95', '#9ca3a7', '#b8bec0');
const CEILP = ramp('#6b6455', '#867e6c', '#a09783', '#b3aa95', '#c5bca7');
const PAPER = 0xe9e4d4;
const TERRA = ramp('#4a4036', '#675a4c', '#827363', '#9a8a78', '#b3a491');
const TUBE = [emi('#c9b98a'), emi('#e8dcb0'), emi('#fff8dc')];
const GREEN = [emi('#0f3a1c'), emi('#2fae54'), emi('#8dffa8')];

/** Holz: liegende oder stehende Maserung in Eiche */
function oakGrain(p: Pix, seed: number, x0: number, y0: number, w: number, h: number, upright: boolean, base = 3): void {
  const rng = mulberry32(seed);
  for (let a = 0; a < (upright ? w : h); a++) {
    let tone = base;
    for (let b = 0; b < (upright ? h : w); b++) {
      if (rng() < 0.13) tone = base - 1 + Math.floor(rng() * 3);
      p.set(x0 + (upright ? a : b), y0 + (upright ? b : a), OAK[Math.max(0, Math.min(5, tone))]);
    }
  }
}

// ---------------------------------------------------------------- Wände

/** Vinyltapete in Mandel mit feinem Streifen. kind 0 = unten (Eichensockel und Stuhlleiste), 1 = mit Steckdose und Thermostat, 2 = Mitte, 3 = oben. */
function almond(seed: number, kind: number): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, ALM, 4, seed, 0.05);
  for (let x = 1; x < TILE; x += 4) for (let y = 0; y < TILE; y++) if ((y + x) % 5 !== 0) p.set(x, y, ALM[3]);
  if (kind >= 2) return p;
  // Stuhlleiste, Sockelleiste
  p.rect(0, 17, TILE, 3, OAK[3]);
  p.rect(0, 17, TILE, 1, OAK[5]);
  p.rect(0, 20, TILE, 1, ALM[1]);
  oakGrain(p, seed + 1, 0, 27, TILE, 4, false);
  p.rect(0, 26, TILE, 1, OAK[5]);
  p.rect(0, 31, TILE, 1, INK);
  if (kind === 1) {
    // Thermostat und Steckdose
    p.rect(22, 5, 6, 5, PUTTY[5]);
    p.rect(22, 9, 6, 1, PUTTY[2]);
    p.rect(23, 6, 4, 2, OAK[1]);
    p.set(24, 7, BRASSP[4]);
    p.rect(5, 22, 5, 4, PUTTY[5]);
    for (const x of [6, 8]) p.set(x, 23, INK);
    p.set(7, 25, INK);
  }
  return p;
}

/** Flur: Eiche bis zur Hüfte, darüber Tapete und ein burgunderrotes Band. */
function hallWall(): Pix {
  const p = almond(5011, 2);
  p.rect(0, 10, TILE, 2, BURG[3]);
  p.rect(0, 10, TILE, 1, BURG[4]);
  oakGrain(p, 5012, 0, 15, TILE, 17, true);
  p.rect(0, 14, TILE, 2, OAK[5]);
  p.rect(0, 16, TILE, 1, OAK[1]);
  for (const x of [0, 16]) {
    p.rect(x, 17, 1, 10, OAK[1]);
    p.rect(x + 1, 17, 1, 10, OAK[5]);
  }
  p.rect(0, 27, TILE, 4, BURG[1]);
  p.rect(0, 27, TILE, 1, BURG[3]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Pinnwand aus Kork: Memos, ein Urlaubsplan, Reißzwecken. */
function corkBoard(): Pix {
  const p = almond(5021, 0);
  const rng = mulberry32(5022);
  const CORK = ramp('#6b4524', '#8a5d33', '#a47545');
  p.rect(2, 1, 28, 15, OAK[2]);
  bevel(p, 2, 1, 28, 15, OAK[5], OAK[1]);
  for (let y = 3; y < 14; y++) for (let x = 4; x < 28; x++) p.set(x, y, CORK[rng() < 0.3 ? 0 : rng() < 0.4 ? 2 : 1]);
  const notes: [number, number, number, number, Col][] = [
    [5, 3, 6, 7, PAPER],
    [12, 4, 7, 5, 0xe8d86a],
    [20, 3, 7, 9, PAPER],
    [8, 10, 5, 4, 0xe7a5b8],
    [14, 10, 5, 3, 0x9fd0c9],
  ];
  for (const [x, y, w, h, c] of notes) {
    p.rect(x, y, w, h, c);
    for (let l = y + 2; l < y + h - 1; l += 2) p.rect(x + 1, l, w - 2 - Math.floor(rng() * 2), 1, STEEL[4]);
    p.set(x + (w >> 1), y, RED & 0xffffff);
  }
  return p;
}

/** Gerahmtes Schaubild: der Umsatz steigt – so stand es zumindest im letzten Quartalsbericht. */
function salesChart(): Pix {
  const p = almond(5031, 0);
  p.rect(3, 1, 26, 15, OAK[3]);
  bevel(p, 3, 1, 26, 15, OAK[5], OAK[1]);
  p.rect(5, 3, 22, 11, PAPER);
  const BAR = ramp('#3e7d7d', '#8c5f73', '#c08a3a');
  for (let k = 0; k < 6; k++) {
    const h = 2 + Math.round(k * 1.1) + (k === 3 ? -1 : 0);
    p.rect(7 + k * 3, 13 - h, 2, h, BAR[k % 3]);
  }
  p.rect(6, 13, 20, 1, STEEL[2]);
  p.line(7, 9, 24, 4, RED & 0xffffff);
  p.set(24, 5, RED & 0xffffff);
  p.set(22, 4, RED & 0xffffff);
  return p;
}

/** Travertin des Lichthofs: liegende Platten mit Poren. upper: ohne Sockel, mit einer Messingfuge. */
function travertine(seed: number, upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const n = tileNoise(seed, 2, 8),
    f = tileNoise(seed + 1, 8, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const m = n(u, v) * 0.65 + f(u, v) * 0.35;
      p.set(x, y, TRAV[m < 0.34 ? 2 : m < 0.5 ? 3 : m < 0.74 ? 4 : 5]);
    }
  }
  // Poren: kurze dunkle Striche in der Schichtung
  for (let k = 0; k < 16; k++) {
    const x = Math.floor(rng() * 28),
      y = Math.floor(rng() * TILE);
    p.rect(x, y, 1 + Math.floor(rng() * 4), 1, TRAV[1]);
  }
  for (const y of [0, 16]) p.rect(0, y, TILE, 1, TRAV[1]);
  p.rect(0, 0, 1, 16, TRAV[1]);
  p.rect(16, 16, 1, 16, TRAV[1]);
  if (!upper) {
    p.rect(0, 27, TILE, 4, OAK[0]);
    p.rect(0, 26, TILE, 1, BRASSP[3]);
    p.rect(0, 31, TILE, 1, INK);
  }
  return p;
}

/** Eichenpaneel mit Schattenfuge und schmalen Messingprofilen. */
function oakPanel(seed: number, upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  oakGrain(p, seed, 0, 0, TILE, TILE, true, 2);
  for (const x of [0, 16]) {
    p.rect(x, 0, 1, TILE, OAK[0]);
    p.rect(x + 1, 0, 1, TILE, OAK[4]);
    p.rect(x + 15, 0, 1, TILE, OAK[1]);
  }
  if (!upper) {
    p.rect(0, 14, TILE, 1, BRASSP[4]);
    p.rect(0, 15, TILE, 1, BRASSP[1]);
    p.rect(0, 27, TILE, 4, OAK[0]);
    p.rect(0, 27, TILE, 1, OAK[2]);
    p.rect(0, 31, TILE, 1, INK);
  }
  return p;
}

/** Firmenschriftzug hinter dem Empfang: Messing auf Eiche, von hinten beleuchtet. side: linke, rechte Hälfte. */
function logo(side: number): Pix {
  const p = oakPanel(5041 + side, false);
  const text = 'ORBANEX';
  const x0 = 11 - side * TILE;
  // der Schein der verdeckten Röhre, davor die Lettern mit ihrem Schatten
  p.rect(side ? 0 : 6, 3, 26, 11, OAK[3]);
  p.rect(side ? 0 : 6, 12, 26, 1, emi('#ffcf7a'));
  write(p, text, x0 + 1, 5, OAK[0]);
  write(p, text, x0, 4, emi('#ffe2a0'));
  return p;
}

/** Glasbausteine: dahinter steht Licht – in jedem Stein bricht es sich anders. */
function glassBlocks(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(5051);
  const G = ['#1d4a50', '#2c666b', '#44888b', '#6bb0ae', '#a5dcd4'].map((c) => emi(c));
  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      const x = bx * 8,
        y = by * 8;
      const k = Math.floor(rng() * 2);
      p.rect(x, y, 8, 8, TRAV[1]);
      p.rect(x + 1, y + 1, 6, 6, G[1 + k]);
      p.rect(x + 1, y + 1, 6, 1, G[3]);
      p.rect(x + 1, y + 1, 1, 6, G[3]);
      p.rect(x + 1, y + 6, 6, 1, G[0]);
      p.rect(x + 6, y + 1, 1, 6, G[0]);
      p.rect(x + 3, y + 3, 2, 2, G[2 + k]);
      p.set(x + 2, y + 2, G[4]);
    }
  }
  return p;
}

/** Pausenraum: cremefarbene Kacheln, ein Streifen in Braun und Orange, wie ihn die Siebziger hinterlassen haben. */
function kitchenWall(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(5061);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      p.rect(tx * 8, ty * 8, 8, 8, ALM[rng() < 0.2 ? 4 : 5]);
      p.rect(tx * 8, ty * 8, 8, 1, ALM[2]);
      p.rect(tx * 8, ty * 8, 1, 8, ALM[2]);
    }
  }
  if (upper) return p;
  p.rect(0, 9, TILE, 2, 0xa8501c);
  p.rect(0, 12, TILE, 2, 0x5a3218);
  p.rect(0, 28, TILE, 3, OAK[1]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Rechenzentrum: weiße Blechpaneele mit blauem Streifen. */
function dataWall(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WHITEP, 3, upper ? 5072 : 5071, 0.03);
  for (const x of [0, 16]) {
    p.rect(x, 0, 1, TILE, WHITEP[1]);
    p.rect(x + 1, 0, 1, TILE, WHITEP[5]);
  }
  if (upper) return p;
  p.rect(0, 7, TILE, 3, 0x2c5a8c);
  p.rect(0, 10, TILE, 1, 0x7fa8cc);
  p.rect(0, 27, TILE, 4, WHITEP[0]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Archiv: gestrichener Betonstein, unten flaschengrün, oben creme. */
function paintedBlock(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(upper ? 5082 : 5081);
  for (let y = 0; y < TILE; y++) {
    const R = !upper && y >= 14 ? PAINT : BRICKC;
    for (let x = 0; x < TILE; x++) {
      const base = R === PAINT ? 2 : 3;
      p.set(x, y, R[rng() < 0.12 ? base - 1 : rng() < 0.06 ? Math.min(R.length - 1, base + 1) : base]);
    }
    if ((y & 7) === 7) p.rect(0, y, TILE, 1, R[R === PAINT ? 0 : 1]);
  }
  for (let r = 0; r < 4; r++) for (let x = r & 1 ? 8 : 0; x < TILE; x += 16) p.rect(x, r * 8, 1, 7, (!upper && r >= 2 ? PAINT[0] : BRICKC[1]) as Col);
  if (!upper) p.rect(0, 13, TILE, 1, INK);
  if (!upper) p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Laibung und Unterseite von Türen und Innenfenstern: Eiche. */
function jamb(): Pix {
  const p = new Pix(TILE, TILE);
  oakGrain(p, 5091, 0, 0, TILE, TILE, true);
  for (const x of [0, 30]) {
    p.rect(x, 0, 1, TILE, OAK[5]);
    p.rect(x + 1, 0, 1, TILE, OAK[1]);
  }
  p.rect(14, 0, 1, TILE, OAK[1]);
  p.rect(15, 0, 1, TILE, OAK[5]);
  return p;
}

/** Fensterfront hinter senkrechten Lamellen: halb zugezogen, dazwischen die Stadt. kind = wie weit. */
function blindWindow(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(5101 + kind);
  for (let y = 0; y < 22; y++) for (let x = 0; x < TILE; x++) p.set(x, y, skyAt(13 + y, x));
  let x = 2;
  while (x < 30) {
    const w = Math.min(3 + Math.floor(rng() * 5), 30 - x),
      h = 4 + Math.floor(rng() * 14);
    p.rect(x, 22 - h, w, h, emi('#05070f'));
    for (let wy = 23 - h; wy < 21; wy += 2) for (let wx = x + 1; wx < x + w - 1; wx += 2) if (rng() < 0.32) p.set(wx, wy, LIT[Math.floor(rng() * rng() * 4)]);
    x += w;
  }
  // die Lamellen: Stoff in Mandel, jede ein wenig verdreht
  const to = kind ? 30 : 17;
  for (let bx = 2; bx < to; bx += kind ? 6 : 3) {
    p.rect(bx, 0, 2, 21, ALM[4]);
    p.rect(bx + 1, 0, 1, 21, ALM[2]);
    p.set(bx, 21, ALM[1]);
  }
  mullions(p, 0, 22);
  p.rect(0, 22, TILE, 2, OAK[4]);
  p.rect(0, 22, TILE, 1, OAK[5]);
  p.rect(0, 24, TILE, 8, ALM[3]);
  p.rect(0, 24, TILE, 1, ALM[1]);
  for (let hx = 3; hx < 29; hx += 2) p.rect(hx, 26, 1, 4, ALM[1]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Oberes Feld der Fensterfront: unter der Bürodecke ein Kasten für die Lamellen – in hohen Räumen Glas bis ganz oben. */
function windowUp(tall: boolean): Pix {
  const p = tall ? new Pix(TILE, TILE) : almond(5111, 2);
  const rng = mulberry32(5112);
  for (let y = tall ? 0 : 21; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, skyAt(tall ? Math.max(0, y - 22) : y - 19, x));
  if (tall) {
    for (let k = 0; k < 9; k++) p.set(3 + Math.floor(rng() * 26), Math.floor(rng() * 28), STAR);
    p.rect(0, 0, TILE, 1, STEEL[4]);
    p.rect(0, 1, TILE, 1, STEEL[1]);
    mullions(p, 0, TILE);
    return p;
  }
  p.rect(0, 16, TILE, 5, OAK[3]);
  p.rect(0, 16, TILE, 1, OAK[5]);
  p.rect(0, 20, TILE, 1, OAK[1]);
  mullions(p, 21, TILE);
  return p;
}

/** Überwachung: vier kleine Röhren in einer grauen Konsole – auf dreien geschieht nichts, auf einer rauscht es. */
function cctv(): Pix {
  const p = dataWall(false);
  const rng = mulberry32(5121);
  p.rect(1, 0, 30, 23, PUTTY[1]);
  bevel(p, 1, 0, 30, 23, PUTTY[4], PUTTY[0]);
  const G = ['#0c1a16', '#1c3a30', '#3f6e5e', '#7fb09c'].map((c) => emi(c));
  for (let k = 0; k < 4; k++) {
    const x = 3 + (k & 1) * 14,
      y = 2 + (k >> 1) * 10;
    p.rect(x, y, 12, 8, G[1]);
    if (k === 2) for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) p.set(x + i, y + j, G[Math.floor(rng() * 4)]);
    else {
      // ein Flur in der Flucht
      p.rect(x + 4, y + 2, 4, 3, G[0]);
      p.line(x, y, x + 4, y + 2, G[2]);
      p.line(x + 11, y, x + 7, y + 2, G[2]);
      p.line(x, y + 7, x + 4, y + 5, G[2]);
      p.line(x + 11, y + 7, x + 7, y + 5, G[2]);
    }
    p.rect(x, y, 5, 1, G[3]);
  }
  p.rect(4, 24, 24, 1, PUTTY[3]);
  for (let x = 5; x < 27; x += 3) p.set(x, 21, x % 2 ? RED : EXIT[2]);
  return p;
}

// ---------------------------------------------------------------- Böden

/** Teppich in Altrosa; mit Muster: kleine Rauten in Petrol, wie man sie 1987 für zeitlos hielt. */
function mauveCarpet(pattern: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(pattern ? 5202 : 5201);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, MAUVE[rng() < 0.24 ? 1 : rng() < 0.2 ? 3 : 2]);
  if (pattern) {
    for (const [cx, cy] of [
      [8, 8],
      [24, 24],
    ]) {
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) + Math.abs(j) <= 3) p.set(cx + i, cy + j, Math.abs(i) + Math.abs(j) === 3 ? MAUVE[4] : TEAL[3]);
    }
  }
  return p;
}

/** Velours der Direktion: dunkelgrün, hoher Flor. */
function plush(): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(5211, 4, 4),
    rng = mulberry32(5212);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, FERN[Math.max(1, Math.min(4, Math.floor(1.6 + n(x / TILE, y / TILE) * 1.8 + (rng() - 0.5) * 1.1)))]);
  return p;
}

/** Tweed im Großraum: grau meliert, Noppen in Altrosa und Petrol. */
function tweed(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(5221);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const r = rng();
      p.set(x, y, r < 0.05 ? MAUVE[3] : r < 0.1 ? TEAL[3] : TWEED[r < 0.35 ? 1 : r > 0.8 ? 3 : 2]);
    }
  }
  return p;
}

/** Läufer im Flur: Burgund mit einem Netz aus Achtecken in Gold. */
function runner(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(5231);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, BURG[rng() < 0.25 ? 1 : 2]);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const x = tx * 16,
        y = ty * 16;
      for (let k = 4; k < 12; k++) {
        p.set(x + k, y, BRASSP[1]);
        p.set(x, y + k, BRASSP[1]);
      }
      for (let k = 0; k < 4; k++) {
        p.set(x + 4 - k, y + k, BRASSP[1]);
        p.set(x + 12 + k, y + k, BRASSP[1]);
        p.set(x + k, y + 12 + k, BRASSP[1]);
        p.set(x + 15 - k, y + 12 + k, BRASSP[1]);
      }
      p.rect(x + 7, y + 7, 2, 2, BRASSP[2]);
      p.set(x + 6, y + 7, BURG[4]);
      p.set(x + 9, y + 8, BURG[4]);
    }
  }
  return p;
}

/** Terrazzo: Splitter in Travertin, Altrosa und Petrol; Messingfugen – auf jeder zweiten Platte ein Stern. */
function terrazzo(star: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(star ? 5242 : 5241);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const r = rng();
      p.set(x, y, r < 0.1 ? TERRA[1] : r < 0.16 ? TERRA[4] : r < 0.19 ? MAUVE[4] : r < 0.22 ? TEAL[4] : TERRA[r < 0.55 ? 2 : 3]);
    }
  }
  p.rect(0, 0, TILE, 1, BRASSP[2]);
  p.rect(0, 0, 1, TILE, BRASSP[2]);
  if (star) {
    for (let j = -11; j <= 11; j++) {
      for (let i = -11; i <= 11; i++) {
        const a = Math.abs(i),
          b = Math.abs(j);
        const d = Math.min(a + b * 3, b + a * 3);
        if (d <= 11) p.set(16 + i, 16 + j, d > 9 ? BRASSP[3] : i * j > 0 ? TEAL[2] : TEAL[1]);
      }
    }
  }
  return p;
}

/** Schachbrett aus Linoleum im Pausenraum: Creme und Rostrot. */
function checker(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(5251);
  const RUST = ramp('#4a1f12', '#6a2e1b', '#7f3b24');
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const k = ((x >> 4) + (y >> 4)) & 1;
      p.set(x, y, k ? RUST[rng() < 0.12 ? 0 : rng() < 0.1 ? 2 : 1] : ALM[rng() < 0.12 ? 2 : 3]);
      if ((x & 15) === 0 || (y & 15) === 0) p.set(x, y, k ? RUST[0] : ALM[1]);
    }
  }
  return p;
}

/** Doppelboden im Rechenzentrum: helle Platten, manche gelocht für die Kühlluft. */
function raisedFloor(vent: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WHITEP, 2, vent ? 5262 : 5261, 0.1);
  bevel(p, 0, 0, TILE, TILE, WHITEP[4], WHITEP[0]);
  for (const [x, y] of [
    [2, 2],
    [28, 2],
    [2, 28],
    [28, 28],
  ]) p.rect(x, y, 2, 2, WHITEP[0]);
  if (vent) for (let y = 6; y < 27; y += 3) for (let x = 6; x < 27; x += 3) p.set(x, y, INK);
  return p;
}

/** Linoleum im Archiv: olivbraun, abgelaufen. */
function lino(): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(5271, 2, 4),
    rng = mulberry32(5272);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LINO[Math.max(1, Math.min(4, Math.floor(1.7 + n(x / TILE, y / TILE) * 1.6 + (rng() - 0.5) * 0.9)))]);
  p.rect(0, 0, TILE, 1, LINO[0]);
  p.rect(0, 0, 1, TILE, LINO[0]);
  return p;
}

// ---------------------------------------------------------------- Decken

/** Mineralfaserdecke, vergilbt. kind 0 = Platten, 1 = Leuchte mit Prismenscheibe, 2 = Wasserfleck, 3 = Luftauslass. */
function fibreCeil(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, CEILP, 3, 5301 + kind, 0.06);
  const rng = mulberry32(5311 + kind);
  for (let k = 0; k < 70; k++) p.rect(Math.floor(rng() * 31), Math.floor(rng() * 31), 1 + (rng() < 0.3 ? 1 : 0), 1, CEILP[1]);
  if (kind === 2) {
    // hier tropft im Sommer die Klimaanlage
    for (let y = 2; y < 30; y++) {
      for (let x = 2; x < 30; x++) {
        const d = Math.hypot(x - 18, (y - 14) * 1.2) + Math.sin(x * 0.9) * 1.2 + Math.cos(y * 1.1);
        if (d < 10) p.set(x, y, d > 8.3 ? 0x7a5a30 : (x + y) & 1 ? 0xa2885c : CEILP[2]);
      }
    }
  }
  // Schienen im Raster von zwei mal zwei Fuß
  for (const k of [0, 16]) {
    p.rect(0, k, TILE, 1, CEILP[4]);
    p.rect(0, k + 1, TILE, 1, CEILP[0]);
    p.rect(k, 0, 1, TILE, CEILP[4]);
    p.rect(k + 1, 0, 1, TILE, CEILP[0]);
  }
  if (kind === 1) {
    p.rect(2, 8, 28, 16, CEILP[4]);
    p.rect(3, 9, 26, 14, TUBE[0]);
    for (const y of [11, 18]) {
      p.rect(3, y - 1, 26, 5, TUBE[1]);
      p.rect(3, y, 26, 3, TUBE[2]);
    }
    for (let x = 5; x < 29; x += 3) for (let y = 9; y < 23; y += 3) p.set(x, y, TUBE[0]);
    p.rect(3, 15, 26, 1, CEILP[1]);
  } else if (kind === 3) {
    p.rect(3, 3, 12, 12, CEILP[0]);
    for (let y = 4; y < 14; y += 2) p.rect(4, y, 10, 1, CEILP[4]);
  }
  return p;
}

/** Lamellendecke der Arkaden: braun eloxiertes Aluminium; mit Strahler. */
function slatCeil(spot: boolean): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, [OAK[0], OAK[2], OAK[3], OAK[1]][x & 3]);
  p.rect(0, 0, TILE, 1, OAK[0]);
  if (spot) {
    p.disc(16, 16, 7, 7, BRASSP[2]);
    p.disc(16, 16, 5.6, 5.6, emi('#ffd9a0'));
    p.disc(16, 16, 3, 3, emi('#fff6e0'));
  }
  return p;
}

/** Lichtdecke: ein Raster aus Waben vor hellem Milchglas. */
function lumiCeil(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, TUBE[(x & 7) === 7 || (y & 7) === 7 ? 1 : 2]);
  for (let k = 0; k < TILE; k += 8) {
    p.rect(0, k, TILE, 1, OAK[4]);
    p.rect(k, 0, 1, TILE, OAK[4]);
  }
  bevel(p, 0, 0, TILE, TILE, OAK[5], OAK[1]);
  return p;
}

/** Glasdach über dem Lichthof: Nachthimmel zwischen Stahlsprossen, an ihnen Röhren für die Bäume. */
function skylight(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(5341);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, skyAt(6 + (((x + y) >> 3) & 3), x));
  for (let k = 0; k < 8; k++) p.set(3 + Math.floor(rng() * 26), 3 + Math.floor(rng() * 26), STAR);
  for (const k of [0, 16]) {
    p.rect(0, k, TILE, 2, k ? STEEL[3] : STEEL[4]);
    p.rect(k, 0, 2, TILE, k ? STEEL[3] : STEEL[4]);
  }
  p.rect(2, 0, 28, 1, TUBE[2]);
  p.rect(2, 1, 28, 1, TUBE[1]);
  return p;
}

// ---------------------------------------------------------------- Möbel (Blöcke)

/** Stellwand: Stoff in Altrosa über Petrol, Kappe aus Eiche. notes: mit angepinnten Zetteln und Kalender. */
function cubicle(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(5401 + kind);
  if (kind === 2) {
    oakGrain(p, 5404, 0, 0, TILE, TILE, false, 3);
    bevel(p, 0, 0, TILE, TILE, OAK[5], OAK[1]);
    return p;
  }
  for (let y = 0; y < TILE; y++) {
    const R = y < 20 ? MAUVE : TEAL;
    for (let x = 0; x < TILE; x++) p.set(x, y, R[((x ^ y) & 1) === 0 ? 4 : rng() < 0.3 ? 2 : 3]);
  }
  p.rect(0, 0, TILE, 2, OAK[4]);
  p.rect(0, 0, TILE, 1, OAK[5]);
  p.rect(0, 2, TILE, 1, INK);
  p.rect(0, 19, TILE, 1, PUTTY[4]);
  p.rect(0, 20, TILE, 1, PUTTY[1]);
  p.rect(0, 28, TILE, 3, PUTTY[2]);
  p.rect(0, 28, TILE, 1, PUTTY[4]);
  p.rect(0, 31, TILE, 1, INK);
  for (const x of [0, 31]) p.rect(x, 2, 1, 27, PUTTY[x ? 1 : 4]);
  if (kind === 1) {
    // Kalender, Memos, das Foto vom letzten Betriebsausflug
    p.rect(4, 5, 9, 10, PAPER);
    p.rect(4, 5, 9, 3, 0x8c2f3a);
    for (let y = 9; y < 14; y += 2) for (let x = 5; x < 12; x += 2) p.set(x, y, STEEL[3]);
    p.rect(16, 4, 5, 5, 0xe8d86a);
    p.rect(17, 6, 3, 1, STEEL[3]);
    p.rect(23, 6, 6, 5, PAPER);
    p.rect(24, 7, 4, 3, TEAL[4]);
    p.rect(17, 11, 5, 5, PAPER);
    for (const y of [12, 14]) p.rect(18, y, 3, 1, STEEL[4]);
  }
  return p;
}

/** Schreibtisch von der Seite: Eichenfurnier, Schubladen mit Messingzug (zu sehen ist die untere Hälfte). */
function oakDesk(): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, 16, INK);
  oakGrain(p, 5411, 0, 16, TILE, 14, false, 3);
  p.rect(0, 16, TILE, 2, OAK[5]);
  p.rect(0, 18, TILE, 1, OAK[0]);
  for (const x of [1, 19]) {
    bevel(p, x, 19, 12, 5, OAK[5], OAK[1]);
    bevel(p, x, 24, 12, 6, OAK[5], OAK[1]);
    p.rect(x + 4, 21, 4, 1, BRASSP[4]);
    p.rect(x + 4, 26, 4, 1, BRASSP[4]);
  }
  p.rect(13, 19, 6, 12, OAK[0]);
  p.rect(0, 30, TILE, 2, INK);
  return p;
}

/** ... und von oben. kind 0 = Schreibunterlage, Telefon, Becher; 1 = Endlospapier, Rolodex, Ablage. */
function oakDeskTop(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  oakGrain(p, 5421 + kind, 0, 0, TILE, TILE, false, 4);
  bevel(p, 0, 0, TILE, TILE, OAK[5], OAK[1]);
  if (kind === 0) {
    p.rect(4, 14, 18, 14, BURG[1]);
    p.rect(6, 15, 14, 12, PAPER);
    for (let y = 17; y < 26; y += 2) p.rect(7, y, 11, 1, STEEL[4]);
    p.rect(23, 5, 7, 9, PUTTY[3]);
    p.rect(24, 6, 2, 7, PUTTY[1]);
    for (let y = 7; y < 13; y += 2) p.rect(27, y, 2, 1, PUTTY[0]);
    p.disc(7, 7, 2.6, 2.6, MAUVE[5]);
    p.disc(7, 7, 1.6, 1.6, OAK[0]);
  } else {
    p.rect(3, 4, 13, 20, PAPER);
    for (let y = 5; y < 24; y += 2) p.rect(4, y, 11, 1, 0xa9d2b4);
    for (let y = 4; y < 24; y += 2) for (const x of [3, 15]) p.set(x, y, STEEL[2]);
    p.rect(19, 4, 10, 8, PUTTY[2]);
    p.rect(20, 5, 8, 6, PAPER);
    p.ball(23, 20, 4.2, 4.2, ramp('#22262e', '#3a4048', '#8a94a6', '#e9e4d4'));
    p.rect(18, 26, 9, 2, BRASSP[2]);
  }
  return p;
}

/** Hängeregister aus beigem Blech (einen Schritt hoch). */
function putty(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, PUTTY, 3, top ? 5432 : 5431, 0.05);
  if (top) {
    bevel(p, 0, 0, TILE, TILE, PUTTY[5], PUTTY[1]);
    p.rect(5, 5, 11, 14, 0x7a5a30);
    p.rect(6, 6, 9, 12, 0xb58c4e);
    p.rect(18, 9, 9, 12, PAPER);
    p.rect(19, 11, 6, 1, STEEL[4]);
    p.rect(19, 13, 7, 1, STEEL[4]);
    return p;
  }
  for (const x of [0, 16]) {
    for (let k = 0; k < 3; k++) {
      const y = 1 + k * 10;
      bevel(p, x, y, 16, 10, PUTTY[5], PUTTY[1]);
      p.rect(x + 4, y + 6, 8, 2, STEEL[4]);
      p.rect(x + 4, y + 8, 8, 1, PUTTY[0]);
      p.rect(x + 5, y + 2, 6, 2, PAPER);
      p.rect(x + 6, y + 3, 4, 1, STEEL[3]);
    }
  }
  p.rect(0, 0, TILE, 1, PUTTY[5]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Archivregal: Stahl, darin Pappkartons mit Jahreszahlen, die niemand mehr nachschlägt. */
function storage(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 5442 : 5441);
  const BOX = ramp('#4e3820', '#6d5030', '#8a6a42', '#a48357');
  if (top) {
    p.rect(0, 0, TILE, TILE, STEEL[1]);
    for (const [x, y, w, h] of [
      [2, 3, 13, 11],
      [17, 4, 12, 12],
      [3, 17, 14, 12],
      [19, 18, 10, 11],
    ]) {
      p.rect(x, y, w, h, BOX[2]);
      bevel(p, x, y, w, h, BOX[3], BOX[0]);
      p.rect(x, y + (h >> 1), w, 1, BOX[1]);
    }
    return p;
  }
  p.rect(0, 0, TILE, TILE, INK);
  for (let s = 0; s < 3; s++) {
    const y1 = 10 + s * 10;
    let x = 2;
    while (x < 28) {
      const w = Math.min(7 + Math.floor(rng() * 4), 30 - x),
        h = 6 + Math.floor(rng() * 2);
      p.rect(x, y1 - h, w, h, BOX[1 + Math.floor(rng() * 2)]);
      p.rect(x, y1 - h, w, 2, BOX[3]);
      p.rect(x + 2, y1 - h + 3, Math.max(2, w - 4), 2, PAPER);
      p.rect(x + w - 1, y1 - h, 1, h, BOX[0]);
      x += w + (rng() < 0.3 ? 2 : 0);
    }
    p.rect(0, y1, TILE, 1, STEEL[4]);
    p.rect(0, y1 + 1, TILE, 1, STEEL[1]);
  }
  for (const x of [0, 30]) {
    p.rect(x, 0, 2, TILE, STEEL[3]);
    for (let y = 1; y < TILE; y += 3) p.set(x + 1, y, INK);
  }
  return p;
}

/** Bandlaufwerk: zwei Spulen hinter Glas, darunter blinkende Tasten. frame verdreht die Speichen. */
function tapeDrive(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WHITEP, 3, 5451 + kind, 0.03);
  bevel(p, 0, 0, TILE, TILE, WHITEP[5], WHITEP[0]);
  p.rect(0, 0, TILE, 3, 0x2c5a8c);
  p.rect(3, 4, 26, 16, STEEL[0]);
  bevel(p, 3, 4, 26, 16, STEEL[2], STEEL[4]);
  for (const [cx, a0] of [
    [10, 0.3 + kind],
    [22, 1.1 + kind * 0.6],
  ]) {
    p.disc(cx, 11, 5.6, 5.6, WHITEP[2]);
    p.disc(cx, 11, 4.4, 4.4, OAK[0]);
    for (let k = 0; k < 3; k++) {
      const a = a0 + (k * 6.283) / 3;
      p.line(cx, 11, cx + Math.cos(a) * 4.5, 11 + Math.sin(a) * 4.5, WHITEP[3]);
    }
    p.disc(cx, 11, 1.5, 1.5, WHITEP[5]);
  }
  p.rect(13, 17, 6, 2, WHITEP[4]);
  for (let x = 5; x < 27; x += 3) p.rect(x, 22, 2, 2, (x + kind) % 4 === 0 ? RED : (x + kind) % 3 === 0 ? AMBER[2] : GREEN[2]);
  p.rect(4, 26, 24, 4, WHITEP[1]);
  for (let y = 26; y < 30; y += 2) p.rect(4, y, 24, 1, WHITEP[0]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Großrechner: ein Feld aus Lämpchen über Kippschaltern. */
function mainframe(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(5461);
  grain(p, WHITEP, 3, 5462, 0.03);
  bevel(p, 0, 0, TILE, TILE, WHITEP[5], WHITEP[0]);
  p.rect(0, 0, TILE, 3, 0x2c5a8c);
  p.rect(3, 5, 26, 13, STEEL[0]);
  for (let y = 6; y < 17; y += 2) for (let x = 5; x < 28; x += 2) p.set(x, y, rng() < 0.45 ? (rng() < 0.75 ? AMBER[2] : RED) : STEEL[2]);
  for (let x = 4; x < 28; x += 3) {
    p.rect(x, 20, 2, 4, 0xb8482c);
    p.rect(x, 20 + (rng() < 0.5 ? 0 : 2), 2, 2, WHITEP[5]);
  }
  p.rect(4, 26, 24, 4, WHITEP[1]);
  for (let y = 26; y < 30; y += 2) p.rect(4, y, 24, 1, WHITEP[0]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Blechdeckel der Schränke im Rechenzentrum. */
function rackTop(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WHITEP, 3, 5463, 0.04);
  bevel(p, 0, 0, TILE, TILE, WHITEP[5], WHITEP[1]);
  for (let y = 8; y < 25; y += 3) p.rect(7, y, 18, 1, WHITEP[0]);
  return p;
}

/** Beet im Lichthof: Travertin mit Eichenkante; oben Rindenmulch unter Efeu. */
function flowerBed(top: boolean): Pix {
  const p = travertine(top ? 5472 : 5471, true);
  const rng = mulberry32(5473);
  if (top) {
    const SOIL = ramp('#170e08', '#26180d', '#382414');
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, SOIL[Math.floor(rng() * 3)]);
    for (let k = 0; k < 85; k++) {
      const x = Math.floor(rng() * TILE),
        y = Math.floor(rng() * TILE),
        c = LEAF[1 + Math.floor(rng() * 4)];
      p.set(x, y, c);
      p.set((x + 1) % TILE, y, c);
      p.set(x, (y + 1) % TILE, LEAF[1]);
    }
    return p;
  }
  p.rect(0, 0, TILE, 16, INK);
  p.rect(0, 16, TILE, 3, OAK[4]);
  p.rect(0, 16, TILE, 1, OAK[5]);
  p.rect(0, 19, TILE, 1, TRAV[0]);
  // Efeu hängt über die Kante
  for (let k = 0; k < 9; k++) {
    const x = Math.floor(rng() * TILE),
      l = 2 + Math.floor(rng() * 6);
    for (let y = 0; y < l; y++) p.set((x + ((y >> 1) & 1)) % TILE, 16 + y, LEAF[1 + ((x + y) % 3)]);
  }
  p.rect(0, 30, TILE, 2, INK);
  return p;
}

/** Tresen am Empfang: gerundete Eichenleisten, ein Messingband, oben Laminat in Altrosa. */
function reception(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  if (top) {
    grain(p, MAUVE, 4, 5482, 0.08);
    bevel(p, 0, 0, TILE, TILE, OAK[5], OAK[2]);
    bevel(p, 1, 1, 30, 30, OAK[3], OAK[4]);
    return p;
  }
  p.rect(0, 0, TILE, 16, INK);
  p.rect(0, 16, TILE, 2, MAUVE[5]);
  p.rect(0, 18, TILE, 1, BRASSP[4]);
  for (let x = 0; x < TILE; x++) p.rect(x, 19, 1, 11, OAK[[1, 3, 4, 3][x & 3]]);
  p.rect(0, 30, TILE, 2, OAK[0]);
  return p;
}

/** Sitzgruppe: runde Polster in Petrol, dunkle Sockelblende. */
function seat(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 5492 : 5491);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, TEAL[rng() < 0.2 ? 2 : rng() < 0.2 ? 4 : 3]);
  if (top) {
    for (const x of [0, 16]) bevel(p, x, 0, 16, TILE, TEAL[5], TEAL[1]);
    p.rect(0, 0, TILE, 6, TEAL[4]);
    p.rect(0, 6, TILE, 1, TEAL[0]);
    return p;
  }
  p.rect(0, 0, TILE, 16, INK);
  p.rect(0, 16, TILE, 2, TEAL[5]);
  p.rect(0, 22, TILE, 1, TEAL[1]);
  for (const x of [0, 16]) p.rect(x, 16, 1, 12, TEAL[1]);
  p.rect(0, 28, TILE, 4, OAK[0]);
  p.rect(0, 28, TILE, 1, OAK[2]);
  return p;
}

/** Küchenzeile im Pausenraum: Unterschränke in Eiche, oben Edelstahl mit Spüle. */
function kitchenette(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  if (top) {
    grain(p, STEEL, 4, 5502, 0.08);
    bevel(p, 0, 0, TILE, TILE, STEEL[5], STEEL[2]);
    p.rect(6, 7, 20, 16, STEEL[2]);
    bevel(p, 6, 7, 20, 16, STEEL[1], STEEL[5]);
    p.rect(15, 14, 2, 2, INK);
    p.rect(15, 3, 2, 7, STEEL[5]);
    return p;
  }
  p.rect(0, 0, TILE, 16, INK);
  p.rect(0, 16, TILE, 2, STEEL[5]);
  p.rect(0, 18, TILE, 1, STEEL[1]);
  oakGrain(p, 5501, 0, 19, TILE, 11, true, 3);
  for (const x of [0, 16]) {
    bevel(p, x + 1, 19, 14, 11, OAK[5], OAK[1]);
    p.rect(x + (x ? 3 : 11), 23, 1, 3, BRASSP[4]);
  }
  p.rect(0, 30, TILE, 2, INK);
  return p;
}

/** Stütze im Lichthof: Travertin, gerundet, ein Messingring am Fuß. */
function column(upper: boolean): Pix {
  const p = travertine(upper ? 5512 : 5511, true);
  for (let y = 0; y < TILE; y++) {
    for (const x of [0, 1, 30, 31]) p.set(x, y, TRAV[0]);
    for (const x of [2, 3, 27, 28, 29]) p.set(x, y, TRAV[1]);
  }
  if (!upper) {
    p.rect(0, 24, TILE, 2, BRASSP[4]);
    p.rect(0, 26, TILE, 1, BRASSP[1]);
    p.rect(0, 27, TILE, 5, OAK[0]);
    p.rect(0, 31, TILE, 1, INK);
  }
  return p;
}

const plain = (R: Col[], base: number, seed: number, amount: number): Pix => {
  const p = new Pix(TILE, TILE);
  grain(p, R, base, seed, amount);
  return p;
};

export function verwaltungTiles(list: Pix[]): void {
  list[T.W8_WALL] = almond(5001, 0);
  list[T.W8_WALL2] = almond(5003, 1);
  list[T.W8_WALL_UP] = almond(5005, 2);
  list[T.W8_WALL_TOP] = almond(5006, 3);
  list[T.W8_HALL] = hallWall();
  list[T.W8_BOARD] = corkBoard();
  list[T.W8_CHART] = salesChart();
  list[T.W8_TRAV] = travertine(5035, false);
  list[T.W8_TRAV_UP] = travertine(5037, true);
  list[T.W8_LOGO_L] = logo(0);
  list[T.W8_LOGO_R] = logo(1);
  list[T.W8_OAK] = oakPanel(5045, false);
  list[T.W8_OAK_UP] = oakPanel(5046, true);
  list[T.W8_GLASS] = glassBlocks();
  list[T.W8_KITCHEN] = kitchenWall(false);
  list[T.W8_KITCHEN_UP] = kitchenWall(true);
  list[T.W8_EDV] = dataWall(false);
  list[T.W8_EDV_UP] = dataWall(true);
  list[T.W8_BRICK] = paintedBlock(false);
  list[T.W8_BRICK_UP] = paintedBlock(true);
  list[T.W8_JAMB] = jamb();
  list[T.W8_SOFFIT] = plain(ALM, 4, 5092, 0.05);
  const trim = new Pix(TILE, TILE);
  oakGrain(trim, 5093, 0, 0, TILE, TILE, false, 3);
  list[T.W8_TRIM] = trim;
  list[T.W8_WIN_A] = blindWindow(0);
  list[T.W8_WIN_B] = blindWindow(1);
  list[T.W8_WIN_UP] = windowUp(false);
  list[T.W8_WIN_TALL] = windowUp(true);
  list[T.W8_CCTV] = cctv();
  list[T.W8_MAUVE] = mauveCarpet(false);
  list[T.W8_MAUVE2] = mauveCarpet(true);
  list[T.W8_PLUSH] = plush();
  list[T.W8_TWEED] = tweed();
  list[T.W8_RUNNER] = runner();
  list[T.W8_TERRAZZO] = terrazzo(false);
  list[T.W8_TERRAZZO2] = terrazzo(true);
  list[T.W8_CHECK] = checker();
  list[T.W8_RAISED] = raisedFloor(false);
  list[T.W8_RAISED2] = raisedFloor(true);
  list[T.W8_LINO] = lino();
  list[T.W8_CEIL] = fibreCeil(0);
  list[T.W8_CEIL_LAMP] = fibreCeil(1);
  list[T.W8_CEIL_STAIN] = fibreCeil(2);
  list[T.W8_CEIL_VENT] = fibreCeil(3);
  list[T.W8_SLAT] = slatCeil(false);
  list[T.W8_SLAT_SPOT] = slatCeil(true);
  list[T.W8_LUMI] = lumiCeil();
  list[T.W8_SKYLIGHT] = skylight();
  list[T.W8_PART] = cubicle(0);
  list[T.W8_PART2] = cubicle(1);
  list[T.W8_PART_TOP] = cubicle(2);
  list[T.W8_DESK] = oakDesk();
  list[T.W8_DESK_TOP] = oakDeskTop(0);
  list[T.W8_DESK_TOP2] = oakDeskTop(1);
  list[T.W8_FILE] = putty(false);
  list[T.W8_FILE_TOP] = putty(true);
  list[T.W8_STORE] = storage(false);
  list[T.W8_STORE_TOP] = storage(true);
  list[T.W8_TAPE] = tapeDrive(0);
  list[T.W8_TAPE2] = tapeDrive(1);
  list[T.W8_TAPE_TOP] = rackTop();
  list[T.W8_FRAME] = mainframe();
  list[T.W8_BED] = flowerBed(false);
  list[T.W8_BED_TOP] = flowerBed(true);
  list[T.W8_COUNTER] = reception(false);
  list[T.W8_COUNTER_TOP] = reception(true);
  list[T.W8_SEAT] = seat(false);
  list[T.W8_SEAT_TOP] = seat(true);
  list[T.W8_SINK] = kitchenette(false);
  list[T.W8_SINK_TOP] = kitchenette(true);
  list[T.W8_PILLAR] = column(false);
  list[T.W8_PILLAR_UP] = column(true);
  list[T.W8_SILL] = plain(OAK, 4, 5515, 0.12);
}
