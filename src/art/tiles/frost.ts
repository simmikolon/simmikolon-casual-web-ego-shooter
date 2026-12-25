// Kacheln der Frostwarte: Schnee, Gletschereis, Fels, Container und Station.
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { BEACON, FONT, IRON, VOLT_LO, WINDOW, WOOD, bricks, cobble, floor, pillar, runeFloor, runeWall, sarcSide, sarcTop, tileNoise, vault } from './common';
import { T, TILE } from './ids';

// Frostwarte: Schnee im Polarlicht, blaues Gletschereis, dunkler Fels, das Signalrot der Station
const SNOW = ramp('#36476a', '#566d93', '#7c95b8', '#a3bad6', '#c8dbee', '#ecf5ff');
const GLACIER = ramp('#081a30', '#0f2d4c', '#18476f', '#286896', '#4a93bf', '#8ecbe6');
const ICE = ramp('#0a2444', '#103b6a', '#1a5a92', '#3382b8', '#66afd9', '#b4e0f6');
const ROCK = ramp('#0b0d13', '#171b25', '#262c3a', '#394253', '#515c6f', '#707c91');
const HULL = ramp('#1c0909', '#3a100e', '#611a14', '#8c281c', '#b53d28', '#d8623d');
const HULL_RAMP = HULL;
// Frachtcontainer: verblichenes Blau und Postgelb
const CARGO_B = ramp('#07131c', '#0d2738', '#164460', '#22678a', '#3a8fb0', '#62b5cf');
const CARGO_Y = ramp('#1c1405', '#3a2a0a', '#61470f', '#8c6a16', '#b58f22', '#d8b545');
const FUR = ramp('#1a1410', '#3a2c20', '#5c4832', '#80684a');
const FROZEN = ramp('#0b1420', '#16263a', '#243c56', '#375875', '#507896', '#7099b5');
const RIME = emi('#5fe6ff');
const RIME_HI = emi('#e2fdff');
const RIME_LO = emi('#1f8fc9');

// ---------------------------------------------------------------- Frostwarte

/** Raureif: helle Kristalle – oben auf Simsen und Kanten oder über die ganze Kachel verstreut. */
function rime(p: Pix, seed: number, amount: number, top = true): Pix {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = top ? Math.floor(rng() * rng() * 14) : Math.floor(rng() * TILE);
    p.set(x, y, SNOW[3 + Math.floor(rng() * 3)]);
    if (rng() < 0.35) p.set(x + 1, y, SNOW[3]);
  }
  return p;
}

/** Schneewechte auf einer Mauerkrone: hängt über, darunter Eiszapfen. Seitlich kachelbar. */
function cornice(p: Pix, seed: number, depth = 6, ice = 0.28, long = 6): Pix {
  const rng = mulberry32(seed);
  for (let x = 0; x < TILE; x++) {
    const t = (x / TILE) * 6.283;
    const edge = depth + Math.round(Math.sin(t * 2 + seed) * 1.5 + Math.sin(t * 5 + 1) * 0.9);
    for (let y = 0; y < edge; y++) {
      const i = y === 0 ? 5 : y >= edge - 1 ? 2 : y >= edge - 2 ? 3 : rng() < 0.18 ? 5 : 4;
      p.set(x, y, SNOW[i]);
    }
    p.set(x, edge, GLACIER[0]);
    if (rng() < ice) {
      const len = 2 + Math.floor(rng() * long);
      for (let y = edge; y < edge + len; y++) p.set(x, y, y === edge + len - 1 ? SNOW[5] : GLACIER[5]);
    }
  }
  return p;
}

/**
 * Gletschereis: gewellte Jahresschichten, helle Sprünge, eingeschlossene Luft. In beide Richtungen
 * kachelbar. Mit `vein` zieht sich eine leuchtende Ader hindurch – gefrorenes Polarlicht.
 */
function glacier(seed: number, cracks: number, vein = false, R: Col[] = GLACIER): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    warp = tileNoise(seed + 3, 2, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const band = (((v * 4 + (warp(u, v) - 0.5) * 1.4) % 1) + 1) % 1;
      let k = a(u, v) * 0.5 + b(u, v) * 0.3 + 0.12;
      if (band < 0.1) k -= 0.2;
      else if (band > 0.82) k += 0.12;
      let i = Math.floor(k * 6);
      if (rng() < 0.05) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, R[clamp(i, 0, 5)]);
    }
  }
  for (let c = 0; c < cracks; c++) {
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    const len = 8 + Math.floor(rng() * 18);
    const dir = rng() < 0.5 ? -1 : 1;
    for (let s = 0; s < len; s++) {
      p.set((x + TILE * 4) % TILE, y % TILE, R[5]);
      p.set((x + 1 + TILE * 4) % TILE, y % TILE, R[1]);
      y++;
      const r = rng();
      if (r < 0.5) x += dir;
      else if (r < 0.62) x -= dir;
    }
  }
  for (let i = 0; i < 9; i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), SNOW[4]);
  if (vein) {
    let x = 9 + Math.floor(rng() * 14);
    for (let y = 1; y < TILE - 1; y++) {
      const k = 1 - Math.abs(y / TILE - 0.5) * 1.7;
      p.set(x - 2, y, R[4]);
      p.set(x + 2, y, R[4]);
      p.set(x - 1, y, k > 0.35 ? RIME_LO : R[5]);
      p.set(x + 1, y, k > 0.35 ? RIME_LO : R[5]);
      p.set(x, y, k > 0.55 ? RIME_HI : RIME);
      // Seitenäste
      if (k > 0.3 && rng() < 0.16) {
        const side = rng() < 0.5 ? -1 : 1;
        const n = 2 + Math.floor(rng() * 4);
        for (let j = 1; j <= n; j++) p.set(x + side * (1 + j), y - (j >> 1), j === n ? RIME_LO : RIME);
      }
      const r = rng();
      if (r < 0.28) x--;
      else if (r < 0.56) x++;
      x = clamp(x, 5, 26);
    }
  }
  return p;
}

/** Fels: geklüftetes, fast schwarzes Gestein; auf den Absätzen über den Klüften bleibt Schnee liegen. */
function crag(seed: number, snowAmt: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    w = tileNoise(seed + 3, 4, 2);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = a(u, v) * 0.6 + b(u, v) * 0.4;
      const f = (((u * 2 + v * 3 + (w(u, v) - 0.5) * 1.3) % 1) + 1) % 1;
      let i = 1 + Math.floor(k * 4.6);
      if (f < 0.07) i = 0;
      else if (f < 0.15) i++;
      if (rng() < 0.06) i--;
      p.set(x, y, ROCK[clamp(i, 0, 5)]);
      if (f > 0.88 && rng() < snowAmt) p.set(x, y, SNOW[f > 0.95 ? 2 : 3 + Math.floor(rng() * 2)]);
    }
  }
  return p;
}

/**
 * Schnee: weiche Wehen, Windrippen, hier und da ein Funkeln. `stones` Brocken ragen heraus,
 * `tracks` Fußspuren ziehen hindurch; `packed` = festgetretener, dunklerer Schnee.
 */
function snowField(seed: number, stones: number, tracks: number, packed = false): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 2, 2),
    b = tileNoise(seed + 2, 4, 4),
    c = tileNoise(seed + 3, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const rip = Math.sin((u * 2 + v * 5 + b(u, v) * 0.9) * 6.283);
      const k = a(u, v) * 0.5 + b(u, v) * 0.3 + rip * 0.09 + (c(u, v) - 0.5) * 0.16;
      const i = packed ? 1 + Math.floor(k * 3.6) : 2 + Math.floor(k * 4.3);
      p.set(x, y, SNOW[clamp(i, 0, 5)]);
    }
  }
  for (let i = 0; i < (packed ? 4 : 11); i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), SNOW[5]);
  for (let k = 0; k < stones; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 5)),
      y = 1 + Math.floor(rng() * (TILE - 4));
    const w = 2 + Math.floor(rng() * 2);
    p.rect(x, y, w, 2, ROCK[2 + Math.floor(rng() * 2)]);
    p.set(x, y, ROCK[5]);
    p.rect(x, y + 2, w + 1, 1, SNOW[1]);
    p.rect(x, y - 1, w, 1, SNOW[5]);
  }
  for (let k = 0; k < tracks; k++) {
    // eine Reihe Tritte quer über die Kachel
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    const dx = rng() < 0.5 ? 6 : -6,
      dy = 3 + Math.floor(rng() * 3);
    for (let s = 0; s < 5; s++) {
      const ox = (x + (s & 1 ? 2 : -2) + TILE * 4) % TILE,
        oy = (y + TILE * 4) % TILE;
      p.rect(ox, oy, 2, 3, SNOW[1]);
      p.set(ox, oy, SNOW[0]);
      p.rect(ox, (oy + 3) % TILE, 2, 1, SNOW[5]);
      x += dx;
      y += dy;
    }
  }
  return p;
}

/**
 * Blankes Eis: tiefes Blau, darin ein Netz feiner Sprünge, Schleifspuren und verwehter Schnee.
 * In beide Richtungen kachelbar.
 */
function iceSheet(seed: number, cracks: boolean, drift: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 2, 2),
    b = tileNoise(seed + 2, 4, 4),
    g = tileNoise(seed + 3, 16, 16),
    d = tileNoise(seed + 4, 4, 4);
  const pts: number[][] = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) pts.push([(i + 0.5 + (rng() - 0.5) * 0.8) * (TILE / 3), (j + 0.5 + (rng() - 0.5) * 0.8) * (TILE / 3)]);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = a(u, v) * 0.55 + b(u, v) * 0.35 + (g(u, v) - 0.5) * 0.14;
      let i = 1 + Math.floor(k * 3.2);
      if (cracks) {
        let d1 = 1e9,
          d2 = 1e9;
        for (const q of pts) {
          let dx = Math.abs(x + 0.5 - q[0]),
            dy = Math.abs(y + 0.5 - q[1]);
          if (dx > TILE / 2) dx = TILE - dx;
          if (dy > TILE / 2) dy = TILE - dy;
          const dd = Math.hypot(dx, dy);
          if (dd < d1) {
            d2 = d1;
            d1 = dd;
          } else if (dd < d2) d2 = dd;
        }
        if (d2 - d1 < 0.75) i = 5;
        else if (d2 - d1 < 1.7) i++;
      }
      p.set(x, y, ICE[clamp(i, 0, 5)]);
      // verwehter Schnee
      const s = d(u, v) + (g(v, u) - 0.5) * 0.25;
      if (s > 1.02 - drift * 0.085) p.set(x, y, SNOW[s > 1.1 - drift * 0.085 ? 4 : 3]);
    }
  }
  // Schleifspuren: flache, gerade Kratzer
  for (let k = 0; k < 5; k++) {
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    const len = 6 + Math.floor(rng() * 10);
    const slope = (rng() - 0.5) * 0.7;
    for (let s = 0; s < len; s++) p.set((x + s) % TILE, (Math.round(y + s * slope) + TILE) % TILE, ICE[4]);
    x = y;
  }
  for (let i = 0; i < 5; i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), SNOW[5]);
  return p;
}

/** Decke der Eishöhle: dunkles Eis, aus dem Zapfen herabhängen (man sieht ihre hellen Spitzen). */
function iceCeiling(): Pix {
  const p = glacier(811, 1, false, [GLACIER[0], GLACIER[0], GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4]]);
  const rng = mulberry32(812);
  for (let k = 0; k < 9; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 3)),
      y = 1 + Math.floor(rng() * (TILE - 3));
    p.rect(x, y, 2, 2, GLACIER[4]);
    p.set(x, y, SNOW[5]);
    p.set(x + 1, y + 1, GLACIER[1]);
  }
  return p;
}

/**
 * Wand eines Stationscontainers: signalrotes Wellblech mit weißem Streifen, unten eingeschneit.
 * kind 0 = blank, 1 = Bullauge mit warmem Licht, 2 = Schott mit Handrad, 3 = Kennung in
 * Schablonenschrift, 4 = erloschenes, zugefrorenes Bullauge, 5 = Lüftungsgitter.
 * `HULL` = Farbe des Blechs (die Frachtcontainer im Depot sind blau und gelb).
 */
function container(seed: number, kind: number, HULL: Col[] = HULL_RAMP, mark = 'FW-07'): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = [4, 3, 2, 3][x & 3];
      if (y < 2 || y > 29) i = y === 0 || y === 30 ? 5 : 1;
      else if (y >= 8 && y <= 10) i = -1;
      else if (rng() < 0.05) i--;
      p.set(x, y, i < 0 ? SNOW[[4, 3, 2, 3][x & 3]] : HULL[clamp(i, 0, 5)]);
    }
  }
  // Roststreifen von den Nieten herab
  for (let k = 0; k < 5; k++) {
    const x = Math.floor(rng() * TILE),
      y0 = 2 + Math.floor(rng() * 8);
    const len = 3 + Math.floor(rng() * 9);
    for (let y = y0; y < y0 + len; y++) p.set(x, y, HULL[y === y0 ? 0 : 1]);
  }
  if (kind === 1) {
    // Bullauge
    const cx = 15.5,
      cy = 18;
    for (let y = 9; y < 28; y++) {
      for (let x = 6; x < 26; x++) {
        const dd = Math.hypot(x + 0.5 - cx - 0.5, y + 0.5 - cy);
        if (dd > 7.2) continue;
        if (dd > 5.6) p.set(x, y, IRON[dd > 6.5 ? 1 : y < cy ? 4 : 3]);
        else p.set(x, y, WINDOW[dd < 2.2 ? 3 : dd < 3.8 ? 2 : y > cy + 1 ? 0 : 1]);
      }
    }
    p.rect(15, 13, 2, 11, IRON[1]);
    p.rect(10, 17, 12, 2, IRON[1]);
    for (const [x, y] of [
      [9, 12],
      [22, 12],
      [9, 24],
      [22, 24],
    ]) {
      p.set(x, y, IRON[4]);
    }
  } else if (kind === 4) {
    // dasselbe Bullauge, aber dahinter ist es dunkel: Eisblumen auf dem Glas
    const cx = 15.5,
      cy = 18;
    for (let y = 9; y < 28; y++) {
      for (let x = 6; x < 26; x++) {
        const dd = Math.hypot(x - cx, y + 0.5 - cy);
        if (dd > 7.2) continue;
        if (dd > 5.6) p.set(x, y, IRON[dd > 6.5 ? 1 : y < cy ? 4 : 3]);
        else p.set(x, y, rng() < 0.3 + (y - 12) * 0.035 ? SNOW[1 + Math.floor(rng() * 3)] : GLACIER[rng() < 0.5 ? 0 : 1]);
      }
    }
    p.rect(15, 13, 2, 11, IRON[1]);
    p.rect(10, 17, 12, 2, IRON[1]);
  } else if (kind === 3) {
    // Kennung, mit der Schablone aufgespritzt
    const w = mark.length * 6 - 1;
    stencil(p, mark, Math.floor((TILE - w) / 2), 15, SNOW[4], seed + 7);
  } else if (kind === 5) {
    // Lüftungsgitter: Lamellen, darüber ein Rußstreifen
    p.rect(8, 13, 16, 12, IRON[0]);
    for (let y = 14; y < 24; y += 2) {
      p.rect(9, y, 14, 1, IRON[3]);
      p.rect(9, y + 1, 14, 1, IRON[1]);
    }
    for (let x = 10; x < 22; x++) for (let y = 11 - Math.floor(rng() * 5); y < 13; y++) p.set(x, y, HULL[y < 9 ? 1 : 0]);
    for (const [x, y] of [
      [8, 13],
      [23, 13],
      [8, 24],
      [23, 24],
    ]) {
      p.set(x, y, IRON[4]);
    }
  } else if (kind === 2) {
    // Schott: eingelassene Stahltür mit Handrad und Warnstreifen
    p.rect(5, 3, 22, 29, IRON[0]);
    p.rect(6, 4, 20, 28, IRON[2]);
    p.rect(7, 5, 18, 26, IRON[3]);
    for (let x = 7; x < 25; x++) for (let y = 5; y < 8; y++) p.set(x, y, (x + y) % 6 < 3 ? VOLT_LO : IRON[0]);
    for (let a = 0; a < 20; a++) {
      const x = Math.round(15.5 + Math.cos((a / 20) * 6.283) * 4.5),
        y = Math.round(18.5 + Math.sin((a / 20) * 6.283) * 4.5);
      p.set(x, y, IRON[a < 10 ? 4 : 1]);
    }
    p.rect(15, 14, 2, 10, IRON[4]);
    p.rect(11, 18, 10, 2, IRON[4]);
    p.rect(15, 18, 2, 2, HULL[4]);
    for (const y of [9, 28]) {
      p.set(8, y, IRON[4]);
      p.set(23, y, IRON[4]);
    }
  }
  // unten eingeschneit
  for (let x = 0; x < TILE; x++) {
    const h = 3 + Math.round(Math.sin((x / TILE) * 6.283 * 2 + seed) * 1.6 + Math.sin((x / TILE) * 6.283 * 3) * 0.8);
    for (let y = TILE - h; y < TILE; y++) p.set(x, y, SNOW[y === TILE - h ? 5 : rng() < 0.2 ? 3 : 4]);
  }
  return p;
}

/** Stahlboden der Station: Riffelblech-Platten, in den Rillen sitzt der Reif. */
function deck(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(831);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15,
        ly = y & 15;
      let i = 2;
      if (lx === 15 || ly === 15) i = 0;
      else if (lx === 0 || ly === 0) i = 4;
      else if ((lx + ly) % 4 === 0 && ((lx - ly + 32) % 8 < 3 || (lx - ly + 32) % 8 > 5)) i = 3;
      else if (rng() < 0.05) i = 1;
      p.set(x, y, IRON[i]);
    }
  }
  for (let k = 0; k < 4; k++) {
    p.set(2 + (k & 1) * 16, 2 + (k >> 1) * 16, SNOW[2]);
    p.set(13 + (k & 1) * 16, 13 + (k >> 1) * 16, SNOW[2]);
  }
  return rime(p, 832, 16, false);
}

/** Versorgungskiste: Bretter im Stahlrahmen, eine weiße Schablonenmarke; oben liegt Schnee. */
function crate(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 842 : 841);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15;
      let i = 3 + ((y >> 3) & 1);
      if ((y & 7) === 7) i = 0;
      else if ((y & 7) === 0) i++;
      else if (rng() < 0.14) i--;
      if (lx < 2 || lx > 13) i = lx === 0 || lx === 15 ? 0 : 2;
      p.set(x, y, WOOD[clamp(i, 0, 5)]);
    }
  }
  if (top) {
    const n = tileNoise(843, 4, 4);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if (n(x / TILE, y / TILE) > 0.36) p.set(x, y, SNOW[n(x / TILE, y / TILE) > 0.46 ? (rng() < 0.2 ? 5 : 4) : 3]);
    return p;
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, IRON[4]);
    p.set(x, 1, IRON[2]);
    p.set(x, 30, IRON[3]);
    p.set(x, 31, IRON[0]);
  }
  // Schablone: ein Pfeil nach oben und zwei Balken
  for (const ox of [3, 19]) {
    p.stamp(ox, 11, ['..XX..', '.XXXX.', 'XXXXXX', '..XX..', '..XX..', '......', 'XXXXXX'], { X: SNOW[4] });
  }
  return rime(p, 844, 22);
}

/** Funkmast: Fachwerk aus Stahlrohr vor dem Dunkel, rot-weiß gebändert; oben das rote Warnlicht. */
function mast(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, 0x05070c);
  const tube = (x: number, y: number, c: number): void => {
    p.set((x + TILE) % TILE, y, c);
  };
  for (let y = 0; y < TILE; y++) {
    const red = (y >> 3) & 1;
    const hi = red ? HULL[5] : SNOW[5],
      mid = red ? HULL[3] : SNOW[3],
      lo = red ? HULL[1] : SNOW[1];
    // Eckrohre
    for (const x of [0, 15, 16, 31]) tube(x, y, x === 0 || x === 16 ? hi : lo);
    tube(1, y, mid);
    tube(17, y, mid);
    // Kreuzstreben
    const t = y & 15;
    for (const o of [0, 16]) {
      tube(o + 2 + Math.round((t / 15) * 11), y, mid);
      tube(o + 13 - Math.round((t / 15) * 11), y, lo);
    }
    if (t === 0 || t === 15) for (let x = 0; x < TILE; x++) tube(x, y, t === 0 ? hi : lo);
  }
  if (top) {
    // Warnlicht in seinem Käfig
    p.rect(0, 0, TILE, 3, IRON[1]);
    for (let x = 0; x < TILE; x++) p.set(x, 0, IRON[4]);
    for (const o of [3, 19]) {
      p.rect(o, 5, 10, 8, IRON[0]);
      p.rect(o + 1, 6, 8, 6, BEACON);
      p.rect(o + 3, 7, 4, 3, emi('#ffb3a8'));
      p.rect(o + 5, 5, 1, 8, IRON[1]);
    }
  }
  return p;
}

/** Tor im Eis: Pfosten mit Führungsnut, darin ein Band leuchtender Frostrunen. */
function iceJamb(): Pix {
  const p = pillar(false, GLACIER);
  p.rect(12, 0, 8, TILE, GLACIER[0]);
  p.rect(13, 0, 6, TILE, GLACIER[1]);
  const glyphs = [
    ['.X.X.', '..X..', 'XXXXX', '..X..', '.X.X.'],
    ['..X..', '.XXX.', 'X.X.X', '..X..', '..X..'],
    ['X...X', '.X.X.', '..X..', '.X.X.', 'X...X'],
    ['..X..', '.X.X.', 'X.X.X', '.X.X.', '..X..'],
  ];
  glyphs.forEach((g, k) => p.stamp(14, 2 + k * 8, g, { X: k & 1 ? RIME_LO : RIME }));
  return rime(p, 851, 18);
}

/** Sturz über dem Tor: Eis mit einer großen Frostrune – dem Siegel. Seitlich kachelbar. */
function iceArch(): Pix {
  const p = cornice(glacier(853, 1), 854, 5);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 30, GLACIER[5]);
    p.set(x, 31, GLACIER[0]);
  }
  // Schneestern: sechs Strahlen mit Widerhaken
  const cx = 15.5,
    cy = 18.5;
  for (let a = 0; a < 6; a++) {
    const dx = Math.cos((a / 6) * 6.283 + 0.5236),
      dy = Math.sin((a / 6) * 6.283 + 0.5236);
    for (let r = 1; r <= 8; r++) {
      p.set(Math.round(cx + dx * r), Math.round(cy + dy * r), r < 4 ? RIME_HI : RIME);
      if (r === 5 || r === 7) {
        for (const s of [-1, 1]) {
          const bx = Math.cos((a / 6) * 6.283 + 0.5236 + s * 1.05),
            by = Math.sin((a / 6) * 6.283 + 0.5236 + s * 1.05);
          p.set(Math.round(cx + dx * r + bx * 1.5), Math.round(cy + dy * r + by * 1.5), RIME_LO);
        }
      }
    }
  }
  p.rect(15, 18, 2, 2, RIME_HI);
  return p;
}

/** Schwelle und Laibung des Tors: blankes Eis mit der Nut, in der der Pfropf saß. */
function iceSill(): Pix {
  const p = iceSheet(857, false, 2);
  for (let i = 0; i < TILE; i++) {
    for (const [k, c] of [
      [13, GLACIER[5]],
      [14, GLACIER[0]],
      [15, GLACIER[1]],
      [16, GLACIER[1]],
      [17, GLACIER[0]],
      [18, GLACIER[4]],
    ]) {
      p.set(i, k, c);
      p.set(k, i, c);
    }
  }
  return p;
}

/** Stirn von Stufen und Terrassen: oben die verschneite Trittkante (vier Zeilen), darunter Firn in Schichten. */
function iceLedge(): Pix {
  const p = glacier(861, 2, false, [GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4], GLACIER[5], SNOW[3]]);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, SNOW[5]);
    p.set(x, 1, SNOW[x % 7 === 3 ? 3 : 4]);
    p.set(x, 2, SNOW[x % 5 === 1 ? 2 : 3]);
    p.set(x, 3, GLACIER[0]);
  }
  return p;
}

/** Tritt einer ins Eis gehauenen Treppe: festgetretener Schnee im Stufenraster. */
function iceStep(): Pix {
  const p = snowField(863, 0, 0, true);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 7,
        ly = y & 7;
      if (lx === 7 || ly === 7) p.set(x, y, SNOW[0]);
      else if (lx === 0 || ly === 0) p.set(x, y, SNOW[4]);
    }
  }
  return p;
}

/** Aus Schneeblöcken gesetzte Mauer, wie ein Iglu. */
function snowBlocks(seed: number, bw: number, bh: number): Pix {
  const p = bricks(seed, [SNOW[0], SNOW[1], SNOW[2], SNOW[3], SNOW[4], SNOW[5]], bw, bh, 0.07, 0);
  const rng = mulberry32(seed + 5);
  for (let i = 0; i < 12; i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), SNOW[5]);
  return p;
}

/** Dach eines Containers, von innen: Wellblech und Spanten. */
function stationRoof(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = [2, 1, 0, 1][y & 3];
      if ((x & 15) < 2) i = (x & 15) === 0 ? 4 : 2;
      p.set(x, y, (x & 15) < 2 ? IRON[i] : HULL[i]);
    }
  }
  return p;
}
/** Schablonenschrift, halb abgeblättert. */
function stencil(p: Pix, text: string, x: number, y: number, c: Col, seed: number): void {
  const rng = mulberry32(seed);
  let cx = x;
  for (const ch of text) {
    const g = FONT['f_' + ch];
    if (g) {
      for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.has(i, j) && rng() > 0.12) p.set(cx + i, y + j, c);
    }
    cx += 6;
  }
}

/**
 * Brut im Eis: hinter der Wand steckt etwas, das der Gletscher vor langer Zeit verschluckt hat.
 * kind 0 = ein Ghul, die Klaue gegen das Eis gepresst; 1 = ein Schwarm Irrlichter.
 */
function frozenBrood(seed: number, kind: number): Pix {
  const p = glacier(seed, 1);
  const rng = mulberry32(seed + 9);
  const m = new Pix(TILE, TILE);
  const X = 0xffffff;
  const eyes: [number, number][] = [];
  if (kind === 0) {
    // Schädel und Kiefer, der Brustkorb – und darunter das Loch, in dem nur das Rückgrat steht
    m.ball(16, 7, 4.6, 4.2, [X]);
    m.rect(13, 11, 6, 3, X);
    m.ball(16, 18, 6.6, 4.6, [X]);
    m.rect(15, 22, 2, 6, X);
    m.capsule(12, 29, 20, 29, 2.2, 2.2, [X]);
    m.capsule(13, 30, 12, 32, 2.2, 2, [X]);
    m.capsule(19, 30, 20, 32, 2.2, 2, [X]);
    m.capsule(10, 16, 5, 11, 1.9, 1.5, [X]);
    m.capsule(22, 17, 26, 24, 1.9, 1.5, [X]);
    // die Klaue: gespreizte Finger am Eis
    for (const a of [-0.9, -0.3, 0.3]) m.line(5, 11, Math.round(5 + Math.sin(a) * 6), Math.round(11 - Math.cos(a) * 6), X);
    eyes.push([14, 7], [18, 7]);
  } else {
    for (const [cx, cy, r] of [
      [10, 10, 4.2],
      [22, 16, 5],
      [12, 24, 3.6],
    ]) {
      m.ball(cx, cy, r, r, [X]);
      m.rect(Math.round(cx - r * 0.5), Math.round(cy + r * 0.6), Math.round(r), 2, X);
      eyes.push([Math.round(cx - r * 0.4), Math.round(cy - r * 0.1)], [Math.round(cx + r * 0.4), Math.round(cy - r * 0.1)]);
    }
  }
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      if (!m.has(x, y)) continue;
      // das Eis davor ist nicht klar: Schlieren bleiben stehen
      if (rng() < 0.16) continue;
      const edge = !m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1) || !m.has(x, y + 1);
      p.set(x, y, edge ? GLACIER[1] : rng() < 0.25 ? GLACIER[1] : GLACIER[0]);
    }
  }
  for (const [x, y] of eyes) p.set(x, y, kind === 0 ? emi('#b89a30') : emi('#3aa0c8'));
  return p;
}

/** Gefrorener Wasserfall: Eisvorhänge, Strähne neben Strähne. Nach oben und unten kachelbar. */
function iceFall(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 881 : 880);
  const n = tileNoise(882, 8, 2);
  for (let x = 0; x < TILE; x++) {
    const u = (x / TILE) * 6.283;
    const col = Math.sin(u * 3) * 0.9 + Math.sin(u * 7 + 1) * 0.6 + Math.sin(u * 13 + 2) * 0.3;
    for (let y = 0; y < TILE; y++) {
      // Wülste: das Wasser ist in Schüben erstarrt
      const bulge = Math.sin((y / TILE) * 6.283 * 2 + Math.sin(u * 2) * 2.2);
      let k = 0.5 + col * 0.2 + bulge * 0.14 + (n(x / TILE, y / TILE) - 0.5) * 0.4;
      if (rng() < 0.04) k += 0.25;
      p.set(x, y, k > 0.95 ? SNOW[5] : ICE[clamp(Math.floor(k * 6), 1, 5)]);
    }
  }
  return top ? cornice(p, 883, 5, 0.1) : p;
}

/** Altes Eis mit Moränenbändern: Staub und Geröll aus Jahrtausenden. */
function strata(seed: number): Pix {
  const p = glacier(seed, 1, false, [GLACIER[0], GLACIER[0], GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4]]);
  const rng = mulberry32(seed + 1);
  for (const y0 of [9, 22]) {
    for (let x = 0; x < TILE; x++) {
      const y = y0 + Math.round(Math.sin((x / TILE) * 6.283 * 2 + y0) * 1.5);
      p.set(x, y, ROCK[rng() < 0.5 ? 2 : 1]);
      if (rng() < 0.5) p.set(x, y + 1, ROCK[2]);
      if (rng() < 0.12) {
        p.rect(x, y - 1, 2, 2, ROCK[3]);
        p.set(x, y - 1, ROCK[5]);
      }
    }
  }
  return p;
}

/** Fässer, Seite an Seite: eines mit Treibstoff, eines mit Warnraute. */
function barrel(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 891 : 890);
  if (top) {
    const s = snowField(892, 0, 0, true);
    p.blit(s, 0, 0);
    for (const [cx, cy, R] of [
      [8, 8, HULL],
      [24, 8, CARGO_B],
      [8, 24, CARGO_B],
      [24, 24, HULL],
    ] as [number, number, Col[]][]) {
      for (let y = cy - 8; y < cy + 8; y++) {
        for (let x = cx - 8; x < cx + 8; x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (d > 7.4) continue;
          p.set(x, y, d > 6.3 ? R[1] : d > 5.3 ? R[4] : rng() < 0.3 ? SNOW[4] : R[3]);
        }
      }
      p.rect(cx + 2, cy - 4, 2, 2, IRON[4]);
      p.set(cx - 3, cy + 2, IRON[1]);
    }
    return p;
  }
  p.rect(0, 0, TILE, TILE, 0x05070c);
  ([HULL, CARGO_B] as Col[][]).forEach((R, k) => {
    const x0 = k * 16;
    for (let y = 0; y < TILE; y++) {
      for (let x = 1; x < 15; x++) {
        const t = (x - 1) / 13;
        let i = t < 0.12 ? 2 : t < 0.3 ? 4 : t < 0.5 ? 5 : t < 0.72 ? 3 : t < 0.9 ? 2 : 1;
        if (y % 11 === 8) i = Math.min(5, i + 1);
        else if (y % 11 === 9) i = Math.max(0, i - 2);
        else if (rng() < 0.05) i--;
        p.set(x0 + x, y, R[clamp(i, 0, 5)]);
      }
    }
    // Deckelrand (auf Höhe 0,75 endet das Fass)
    p.rect(x0 + 1, 8, 14, 1, R[5]);
    p.rect(x0 + 1, 9, 14, 1, R[0]);
    if (k === 0) {
      // Warnraute
      for (let j = -3; j <= 3; j++) for (let i = -(3 - Math.abs(j)); i <= 3 - Math.abs(j); i++) p.set(x0 + 7 + i, 21 + j, Math.abs(i) + Math.abs(j) === 3 ? IRON[0] : VOLT_LO);
      p.rect(x0 + 7, 19, 1, 3, IRON[0]);
      p.set(x0 + 7, 23, IRON[0]);
    } else stencil(p, 'H', x0 + 5, 17, SNOW[4], 3);
  });
  for (let x = 0; x < TILE; x++) {
    const h = 2 + Math.round(Math.sin((x / TILE) * 6.283 * 2 + 1) * 1.2);
    for (let y = TILE - h; y < TILE; y++) p.set(x, y, SNOW[y === TILE - h ? 5 : 4]);
  }
  return p;
}

/** Stirn einer Schneewehe: oben der weiche Rand, darunter – bei hohen Kanten – das Eis der Terrasse. */
function snowBank(): Pix {
  const p = iceLedge();
  const rng = mulberry32(895);
  for (let x = 0; x < TILE; x++) {
    const d = 8 + Math.round(Math.sin((x / TILE) * 6.283 * 2) * 1.2 + Math.sin((x / TILE) * 6.283 * 5 + 1) * 0.8);
    for (let y = 0; y < d; y++) {
      const i = y === 0 ? 5 : y < 2 ? 4 : y >= d - 1 ? 1 : y >= d - 3 ? 2 : rng() < 0.2 ? 4 : 3;
      p.set(x, y, SNOW[i]);
    }
  }
  return p;
}

/** Sastrugi: vom Wind zu scharfen Rippen geschliffener Schnee. */
function sastrugi(seed: number): Pix {
  const p = snowField(seed, 0, 0);
  const w = tileNoise(seed + 1, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = x / TILE,
        v = y / TILE;
      const f = (((u * 3 + v * 1 + (w(u, v) - 0.5) * 0.9) % 1) + 1) % 1;
      if (f < 0.1) p.set(x, y, SNOW[5]);
      else if (f < 0.2) p.set(x, y, SNOW[4]);
      else if (f > 0.9) p.set(x, y, SNOW[1]);
      else if (f > 0.8) p.set(x, y, SNOW[2]);
    }
  }
  return p;
}

/** Spuren im Schnee: die Dreizehen der Pinguine, kreuz und quer. */
function pawTracks(seed: number): Pix {
  const p = snowField(seed, 0, 0);
  const rng = mulberry32(seed + 3);
  for (let k = 0; k < 3; k++) {
    let x = rng() * TILE,
      y = rng() * TILE;
    const a = rng() * 6.283;
    for (let s = 0; s < 7; s++) {
      const ox = Math.round(x + (s & 1 ? 1.5 : -1.5) * Math.sin(a)),
        oy = Math.round(y - (s & 1 ? 1.5 : -1.5) * Math.cos(a));
      const put = (i: number, j: number, c: Col): void => p.set((((ox + i) % TILE) + TILE) % TILE, (((oy + j) % TILE) + TILE) % TILE, c);
      put(0, 0, SNOW[0]);
      put(1, 0, SNOW[1]);
      put(0, 1, SNOW[1]);
      put(-1, -1, SNOW[1]);
      x += Math.cos(a) * 4.4;
      y += Math.sin(a) * 4.4;
    }
  }
  return p;
}

/** Schlittenspur auf dem Trampelpfad: zwei Rillen, dazwischen Tritte. `ew` = verläuft von West nach Ost. */
function sledTrack(ew: boolean): Pix {
  const p = snowField(897, 0, 1, true);
  for (let t = 0; t < TILE; t++) {
    for (const o of [9, 22]) {
      const w = Math.round(Math.sin((t / TILE) * 6.283) * 0.6);
      const put = (a: number, c: Col): void => (ew ? p.set(t, a, c) : p.set(a, t, c));
      put(o + w - 1, SNOW[4]);
      put(o + w, SNOW[0]);
      put(o + w + 1, SNOW[1]);
      put(o + w + 2, SNOW[4]);
    }
  }
  return p;
}

/** Eis mit eingefrorenen Blasen: Perlenschnüre, die auf dem Weg nach oben erstarrt sind. */
function bubbleIce(seed: number): Pix {
  const p = iceSheet(seed, false, 1);
  const rng = mulberry32(seed + 5);
  for (let k = 0; k < 7; k++) {
    const cx = 3 + Math.floor(rng() * 26),
      cy = 3 + Math.floor(rng() * 26);
    const r = 1 + Math.floor(rng() * 3);
    for (let a = 0; a < 16; a++) {
      const x = Math.round(cx + Math.cos((a / 16) * 6.283) * r),
        y = Math.round(cy + Math.sin((a / 16) * 6.283) * r);
      p.set(x, y, a < 8 ? ICE[5] : ICE[4]);
    }
    if (r > 1) p.set(cx - 1, cy - 1, SNOW[5]);
  }
  return p;
}

/** Tiefes, klares Eis: darunter ist es schwarz – und ein Fisch ist mit eingefroren. */
function deepIce(seed: number): Pix {
  const p = iceSheet(seed, true, 0);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5);
      if (d < 11 + Math.sin(Math.atan2(y - 15.5, x - 15.5) * 5) * 1.5) {
        const i = y * TILE * 4 + x * 4;
        // dunkler, aber die Sprünge bleiben
        if (p.d[i] < 0x60) p.set(x, y, d < 7 ? hex('#061630') : ICE[0]);
      }
    }
  }
  // Fischgerippe
  p.rect(11, 15, 10, 1, SNOW[3]);
  for (let x = 12; x < 20; x += 2) {
    p.set(x, 14, SNOW[2]);
    p.set(x, 16, SNOW[2]);
  }
  p.rect(20, 14, 3, 3, SNOW[3]);
  p.set(21, 15, hex('#061630'));
  p.set(10, 14, SNOW[2]);
  p.set(10, 16, SNOW[2]);
  return p;
}

/** Stahlboden mit Markierung: gelbe Winkel für eine Stellfläche – oder eine Bodenluke. */
function deckMark(hatch: boolean): Pix {
  const p = deck();
  if (hatch) {
    p.rect(5, 5, 22, 22, IRON[0]);
    p.rect(6, 6, 20, 20, IRON[2]);
    for (let y = 8; y < 24; y += 3) p.rect(8, y, 16, 1, IRON[0]);
    p.rect(6, 6, 20, 1, IRON[4]);
    p.rect(14, 24, 4, 1, VOLT_LO);
    for (const [x, y] of [
      [6, 6],
      [25, 6],
      [6, 25],
      [25, 25],
    ]) {
      p.set(x, y, IRON[4]);
    }
    return p;
  }
  const Y = hex('#c9a227'),
    YD = hex('#7c6414');
  for (let i = 2; i < 11; i++) {
    for (const [x, y] of [
      [i, 2],
      [2, i],
      [TILE - 1 - i, 2],
      [TILE - 3, i],
      [i, TILE - 3],
      [2, TILE - 1 - i],
      [TILE - 1 - i, TILE - 3],
      [TILE - 3, TILE - 1 - i],
    ]) {
      p.set(x, y, (i * 7 + x) % 5 === 0 ? YD : Y);
    }
  }
  return p;
}

/**
 * Der Letzte der Besatzung: im Eisblock erstarrt, die Laterne noch in der Hand – und sie brennt.
 */
function frozenMan(): Pix {
  const p = glacier(901, 2, false, [GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4], GLACIER[5], SNOW[4]]);
  const rng = mulberry32(902);
  const m = new Pix(TILE, TILE);
  // Parka mit Kapuze, ein Arm hält die Laterne vor sich
  m.ball(15, 8, 4.6, 4.8, [1]);
  m.capsule(15, 15, 15, 24, 5.6, 5, [1]);
  m.capsule(12, 25, 12, 31, 2.4, 2.2, [1]);
  m.capsule(18, 25, 18, 31, 2.4, 2.2, [1]);
  m.capsule(10, 15, 8, 22, 2, 1.8, [1]);
  m.capsule(20, 15, 24, 19, 2, 1.8, [1]);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      if (!m.has(x, y)) continue;
      if (rng() < 0.1) continue;
      const edge = !m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1);
      p.set(x, y, edge ? HULL[1] : y < 13 ? HULL[2] : rng() < 0.2 ? HULL[1] : HULL[2]);
    }
  }
  // Pelzrand der Kapuze, darin das Gesicht im Schatten; die Schneebrille spiegelt
  for (let a = 0; a < 16; a++) p.set(Math.round(15 + Math.cos((a / 16) * 6.283) * 3.4), Math.round(8.5 + Math.sin((a / 16) * 6.283) * 3.4), FUR[2 + (a & 1)]);
  p.rect(13, 7, 5, 4, 0x05070c);
  p.rect(13, 8, 5, 1, GLACIER[4]);
  // die Laterne
  p.rect(24, 19, 3, 1, IRON[4]);
  p.rect(24, 20, 3, 4, WINDOW[2]);
  p.rect(25, 21, 1, 2, WINDOW[3]);
  p.rect(24, 24, 3, 1, IRON[3]);
  // Sprünge im Eis davor
  for (let k = 0; k < 3; k++) {
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * 8);
    for (let s2 = 0; s2 < 20; s2++) {
      p.set(((x % TILE) + TILE) % TILE, y, SNOW[4]);
      y++;
      x += rng() < 0.4 ? 1 : rng() < 0.5 ? -1 : 0;
      if (y >= TILE) break;
    }
  }
  return cornice(p, 903, 3, 0.2, 4);
}

/**
 * Die Warte: ein stählerner Leuchtturm, weiß mit roten Bauchbinden. kind 0 = weißes Blech,
 * 1 = rote Binde, 2 = Bullauge, 3 = Fuß mit Tür, 4 = Laternenraum, 5 = Galerie und Dachkante.
 */
function tower(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(910 + kind);
  const base = kind === 1 ? HULL : [SNOW[0], SNOW[0], SNOW[1], SNOW[2], SNOW[3], SNOW[4]];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15;
      let i = 4;
      if (lx === 0) i = 5;
      else if (lx === 15) i = 2;
      else if ((y & 15) === 15) i = 2;
      else if ((y & 15) === 0) i = 5;
      else if (rng() < 0.06) i = 3;
      p.set(x, y, base[i]);
    }
  }
  // Nieten und Rostfahnen
  for (let y = 3; y < TILE; y += 16) for (let x = 3; x < TILE; x += 5) p.set(x, y, base[2]);
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rng() * TILE),
      y0 = Math.floor(rng() * 20);
    for (let y = y0; y < y0 + 4 + rng() * 8; y++) p.set(x, y, kind === 1 ? HULL[1] : hex('#6b5a4c'));
  }
  if (kind === 2) {
    for (let y = 8; y < 24; y++) {
      for (let x = 8; x < 24; x++) {
        const d = Math.hypot(x - 15.5, y - 15.5);
        if (d > 6.6) continue;
        p.set(x, y, d > 5 ? IRON[d > 5.9 ? 1 : 4] : WINDOW[d < 2 ? 3 : d < 3.6 ? 2 : 1]);
      }
    }
    p.rect(15, 11, 1, 10, IRON[1]);
    p.rect(11, 15, 10, 1, IRON[1]);
  } else if (kind === 3) {
    p.rect(8, 6, 16, 26, IRON[0]);
    p.rect(9, 7, 14, 25, IRON[2]);
    p.rect(10, 8, 12, 10, IRON[3]);
    p.rect(10, 20, 12, 10, IRON[3]);
    p.rect(12, 10, 8, 5, WINDOW[0]);
    p.rect(13, 11, 6, 3, WINDOW[1]);
    p.rect(20, 19, 2, 3, IRON[4]);
    for (let x = 8; x < 24; x++) p.set(x, 5, (x & 3) < 2 ? VOLT_LO : IRON[0]);
    for (let x = 0; x < TILE; x++) {
      const h = 3 + Math.round(Math.sin((x / TILE) * 6.283 * 2) * 1.4);
      for (let y = TILE - h; y < TILE; y++) p.set(x, y, SNOW[y === TILE - h ? 5 : 4]);
    }
  } else if (kind === 4) {
    // Laternenraum: Glas rundum, dahinter das Feuer
    p.rect(0, 0, TILE, TILE, IRON[1]);
    for (let x = 0; x < TILE; x++) {
      for (let y = 3; y < 28; y++) {
        if ((x & 7) === 0) continue;
        const t = Math.abs(y - 15) / 13;
        p.set(x, y, t < 0.25 ? emi('#fffbe0') : t < 0.55 ? emi('#ffe9a8') : t < 0.8 ? emi('#ffc45a') : emi('#f09a2e'));
      }
    }
    p.rect(0, 0, TILE, 2, IRON[3]);
    p.rect(0, 28, TILE, 1, IRON[4]);
    p.rect(0, 29, TILE, 3, IRON[2]);
  } else if (kind === 5) {
    // Galerie: Geländer vor dunklem Dach, oben die Schneehaube
    p.rect(0, 0, TILE, TILE, IRON[1]);
    for (let y = 0; y < 14; y++) for (let x = 0; x < TILE; x++) p.set(x, y, HULL[[3, 2, 1, 2][x & 3]]);
    p.rect(0, 14, TILE, 2, IRON[4]);
    for (let x = 0; x < TILE; x += 4) p.rect(x, 16, 1, 14, IRON[3]);
    p.rect(0, 22, TILE, 1, IRON[3]);
    p.rect(0, 30, TILE, 2, IRON[4]);
    cornice(p, 915, 4, 0.3, 5);
  }
  return kind === 0 || kind === 1 || kind === 2 ? rime(p, 916 + kind, 18) : p;
}

/**
 * Die Pistenraupe, bis über die Ketten eingeschneit. kind 0 = Seite mit Laufwerk,
 * 1 = Bug bzw. Heck, 2 = Kabine.
 */
function snowcat(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(920 + kind);
  const O = ramp('#2a1204', '#552608', '#8c4410', '#c2661a', '#e88a2a', '#f5b25a');
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = 3;
      if (y === 0) i = 5;
      else if (y === 31 || (x & 15) === 15) i = 1;
      else if ((x & 15) === 0) i = 4;
      else if (rng() < 0.06) i = 2;
      p.set(x, y, O[i]);
    }
  }
  if (kind === 0) {
    // Laufwerk: Kette, Laufrollen
    p.rect(0, 15, TILE, 17, IRON[0]);
    for (let x = 0; x < TILE; x++) {
      p.set(x, 15, x % 4 < 2 ? IRON[3] : IRON[1]);
      p.set(x, 16, IRON[1]);
    }
    for (const cx of [5, 16, 27]) {
      for (let y = 18; y < 29; y++) {
        for (let x = cx - 5; x <= cx + 5; x++) {
          const d = Math.hypot(x - cx, y - 23);
          if (d < 4.6) p.set(x, y, d < 1.5 ? IRON[4] : d > 3.6 ? IRON[3] : IRON[2]);
        }
      }
    }
    p.rect(2, 4, 28, 2, SNOW[4]);
    stencil(p, 'FW 3', 4, 7, SNOW[4], 5);
  } else if (kind === 1) {
    // Bug: Kühlergrill, zwei tote Scheinwerfer, der Räumschild
    p.rect(9, 5, 14, 8, IRON[0]);
    for (let y = 6; y < 12; y += 2) p.rect(10, y, 12, 1, IRON[3]);
    for (const cx of [4, 27]) {
      p.rect(cx - 2, 6, 5, 5, IRON[1]);
      p.rect(cx - 1, 7, 3, 3, GLACIER[4]);
      p.set(cx - 1, 7, SNOW[5]);
    }
    p.rect(0, 17, TILE, 15, IRON[2]);
    p.rect(0, 17, TILE, 1, IRON[4]);
    for (let x = 0; x < TILE; x++) for (let y = 19; y < 22; y++) p.set(x, y, (x + y) % 8 < 4 ? VOLT_LO : IRON[0]);
  } else {
    // Kabine: Scheiben voller Eisblumen, darüber die Dachkante
    p.rect(2, 6, 12, 18, IRON[0]);
    p.rect(18, 6, 12, 18, IRON[0]);
    for (const x0 of [3, 19]) {
      for (let y = 7; y < 23; y++) for (let x = x0; x < x0 + 10; x++) p.set(x, y, rng() < 0.2 + (y - 7) * 0.035 ? SNOW[2 + Math.floor(rng() * 3)] : GLACIER[rng() < 0.6 ? 0 : 1]);
    }
    cornice(p, 925, 4, 0.2, 4);
    return p;
  }
  for (let x = 0; x < TILE; x++) {
    const h = 5 + Math.round(Math.sin((x / TILE) * 6.283 * 2 + kind) * 2 + Math.sin((x / TILE) * 6.283 * 3) * 1);
    for (let y = TILE - h; y < TILE; y++) p.set(x, y, SNOW[y === TILE - h ? 5 : rng() < 0.2 ? 3 : 4]);
  }
  return p;
}

/** Relief in der Gruftwand: eine verhüllte Gestalt, die Hände über der Brust – halb im Eis. */
function cryptRelief(): Pix {
  const p = bricks(931, FROZEN, 16, 8, 0.08, 1);
  p.rect(7, 2, 18, 30, FROZEN[0]);
  p.rect(8, 3, 16, 29, FROZEN[1]);
  const body = [FROZEN[2], FROZEN[3], FROZEN[4], FROZEN[5]];
  p.capsule(16, 16, 16, 31, 5.5, 6.5, body, 0.5);
  p.ball(16, 9, 4.4, 4.8, body, 0.5);
  // Kapuze: das Gesicht ist ein Loch, darin zwei kalte Funken
  p.ball(16, 10, 2.6, 3, [FROZEN[0]]);
  p.set(15, 10, RIME_LO);
  p.set(17, 10, RIME_LO);
  p.line(11, 19, 16, 22, FROZEN[5]);
  p.line(21, 19, 16, 22, FROZEN[5]);
  p.line(11, 20, 16, 23, FROZEN[1]);
  p.line(21, 20, 16, 23, FROZEN[1]);
  for (let y = 24; y < 32; y += 3) p.line(12, y, 20, y + 1, FROZEN[2]);
  return rime(p, 932, 60);
}

/** Deckel eines Sarkophags, von innen aufgebrochen: ein gezacktes Loch, Reif an den Rändern. */
function sarcOpen(): Pix {
  const p = sarcTop(FROZEN, RIME, 871);
  const rng = mulberry32(935);
  for (let y = 4; y < 28; y++) {
    for (let x = 4; x < 28; x++) {
      const a = Math.atan2(y - 15.5, x - 15.5);
      const d = Math.hypot((x - 15.5) * 0.8, y - 15.5);
      const r = 8 + Math.sin(a * 5) * 2.2 + Math.sin(a * 9 + 1) * 1.1;
      if (d < r - 1.2) p.set(x, y, d < r - 4 ? 0x020409 : 0x070c16);
      else if (d < r) p.set(x, y, rng() < 0.5 ? SNOW[4] : FROZEN[5]);
    }
  }
  return rime(p, 936, 30, false);
}

// ---- Frostwarte
export function frostTiles(list: Pix[]): void {
  list[T.ICE_WALL] = glacier(801, 2);
  list[T.ICE_WALL2] = glacier(802, 4);
  list[T.ICE_VEIN] = glacier(803, 1, true);
  list[T.ICE_TOP] = cornice(glacier(804, 2), 805);
  list[T.ROCK] = crag(806, 0.5);
  list[T.ROCK2] = crag(807, 0.85);
  list[T.ROCK_TOP] = cornice(crag(808, 0.7), 809, 7);
  list[T.SNOW] = snowField(813, 0, 0);
  list[T.SNOW2] = snowField(814, 1, 0);
  list[T.SNOW3] = snowField(815, 3, 0);
  list[T.SNOW_PATH] = snowField(816, 0, 2, true);
  list[T.ICE] = iceSheet(817, true, 1);
  list[T.ICE2] = iceSheet(818, false, 2);
  list[T.ICE3] = iceSheet(819, true, 3);
  list[T.ICE_RUNE] = runeFloor(snowField(820, 0, 0, true), GLACIER);
  list[T.FROST_FLOOR] = rime(cobble(821, ROCK, 4, 0), 822, 30, false);
  list[T.FROST_FLOOR2] = rime(cobble(823, ROCK, 5, 0), 824, 70, false);
  list[T.ICE_CEIL] = iceCeiling();
  list[T.ICE_PILLAR] = rime(pillar(false, GLACIER), 825, 20);
  list[T.ICE_PILLAR_TOP] = rime(pillar(true, GLACIER), 826, 12);
  list[T.STATION] = container(827, 0);
  list[T.STATION_WIN] = container(828, 1);
  list[T.STATION_DOOR] = container(829, 2);
  list[T.STATION_TOP] = cornice(container(830, 0), 833, 5);
  list[T.DECK] = deck();
  list[T.CRATE] = crate(false);
  list[T.CRATE_TOP] = crate(true);
  list[T.MAST] = mast(false);
  list[T.MAST_TOP] = mast(true);
  list[T.CRYPT_ICE] = rime(bricks(845, FROZEN, 16, 8, 0.1, 3), 846, 46);
  list[T.CRYPT_RUNE] = rime(runeWall(847, 0, RIME, FROZEN, [FROZEN[0], FROZEN[0], FROZEN[1], FROZEN[2], FROZEN[3], FROZEN[4]]), 848, 30);
  list[T.CRYPT_FLOOR] = floor(849, 10, FROZEN, [SNOW[3], SNOW[4]]);
  list[T.CRYPT_FLOOR2] = rime(floor(850, 16, FROZEN, [SNOW[2], SNOW[4]]), 852, 40, false);
  list[T.CRYPT_VAULT] = vault([FROZEN[0], FROZEN[0], FROZEN[1], FROZEN[2], FROZEN[3], FROZEN[4]], GLACIER, 855);
  list[T.ICE_JAMB] = iceJamb();
  list[T.ICE_ARCH] = iceArch();
  list[T.ICE_SILL] = iceSill();
  list[T.ICE_LEDGE] = iceLedge();
  list[T.ICE_STEP] = iceStep();
  list[T.SNOW_LOW] = snowBlocks(865, 16, 8);
  list[T.SNOW_CAP] = snowBlocks(866, 16, 16);
  list[T.ICE_BLOCK] = cornice(glacier(867, 3, false, [GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4], GLACIER[5], SNOW[4]]), 868, 3);
  list[T.FROZEN_SARC] = rime(sarcSide(FROZEN, RIME, 869), 870, 26);
  list[T.FROZEN_SARCTOP] = rime(sarcTop(FROZEN, RIME, 871), 872, 34, false);
  list[T.STATION_ROOF] = stationRoof();
  // ... und was sie lebendig macht: Brut im Eis, Eisfälle, Frachtcontainer, Fässer, die Warte
  list[T.ICE_BROOD] = frozenBrood(873, 0);
  list[T.ICE_BROOD2] = frozenBrood(874, 1);
  list[T.ICE_FALL] = iceFall(false);
  list[T.ICE_FALL_TOP] = iceFall(true);
  list[T.ICE_STRATA] = strata(875);
  list[T.ICE_TOP2] = cornice(glacier(876, 3), 877, 8, 0.5, 14);
  list[T.STATION_NUM] = container(878, 3);
  list[T.STATION_DARK] = container(879, 4);
  list[T.STATION_VENT] = container(884, 5);
  list[T.BOX_B] = container(885, 3, CARGO_B, 'C-112');
  list[T.BOX_B_DOOR] = container(886, 2, CARGO_B);
  list[T.BOX_B_TOP] = cornice(container(887, 0, CARGO_B), 888, 5);
  list[T.BOX_Y] = container(889, 3, CARGO_Y, 'P-48');
  list[T.BOX_Y_DOOR] = container(893, 2, CARGO_Y);
  list[T.BOX_Y_TOP] = cornice(container(894, 0, CARGO_Y), 896, 5);
  list[T.BARREL] = barrel(false);
  list[T.BARREL_TOP] = barrel(true);
  list[T.SNOW_BANK] = snowBank();
  list[T.SNOW4] = sastrugi(898);
  list[T.SNOW5] = pawTracks(899);
  list[T.TRACK_NS] = sledTrack(false);
  list[T.TRACK_EW] = sledTrack(true);
  list[T.ICE4] = bubbleIce(905);
  list[T.ICE5] = deepIce(906);
  list[T.DECK2] = deckMark(false);
  list[T.DECK3] = deckMark(true);
  list[T.FROZEN_MAN] = frozenMan();
  list[T.TOWER] = tower(0);
  list[T.TOWER_RED] = tower(1);
  list[T.TOWER_WIN] = tower(2);
  list[T.TOWER_DOOR] = tower(3);
  list[T.TOWER_LAMP] = tower(4);
  list[T.TOWER_CAP] = tower(5);
  list[T.CAT_TRACK] = snowcat(0);
  list[T.CAT_FRONT] = snowcat(1);
  list[T.CAT_CAB] = snowcat(2);
  list[T.CRYPT_RELIEF] = cryptRelief();
  list[T.SARC_OPEN] = sarcOpen();
  list[T.BOX_B0] = container(897, 0, CARGO_B);
  list[T.BOX_Y0] = container(898, 0, CARGO_Y);
}
