// Das Tech-Labor: sein Fürst, seine Versuchstanks und seine Kulisse – Spulen, Hologramme,
// Warnschilder, Kabel. Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';

const OUT = hex('#05070b');
const STEEL = ramp('#080b10', '#131a24', '#222d3b', '#364556', '#526579', '#7c92a6', '#b4c6d4');
const DARK = ramp('#05070b', '#0c1118', '#161e29', '#232f3d', '#34455a', '#4a5f77');
const BRASS = ramp('#2a1c08', '#553a10', '#8a621c', '#c2932e', '#ecc85a');
const COPPER = ramp('#1c0e09', '#38190e', '#5c2c14', '#874520', '#b36a30', '#da984e');
const GLASS = [hex('#22384a'), hex('#5c8296'), hex('#d4eef6')];
const HAZ = ramp('#5c440c', '#96721a', '#c99a1e', '#ecc23e');

// Plasma des Maschinenfürsten: giftgrün – nichts sonst im Labor hat diese Farbe
const G0 = emi('#0b5a2c');
const G1 = emi('#1fb85a');
const G2 = emi('#5dff8f');
const G3 = emi('#e2ffe9');
// Lichtbänder, Triebwerk, Hologramme
const C0 = emi('#12677a');
const C1 = emi('#1fb4d2');
const C2 = emi('#4df3ff');
const C3 = emi('#d8fdff');
const RED = emi('#ff3b30');
const RED_LO = emi('#a8140e');
const VOLT = emi('#ffe04a');
const VOLT_HI = emi('#fffbd0');

// ---------------------------------------------------------------- Versuchstanks

const TW = 24,
  TH = 46;

/** Fuß eines Tanks: ein Ring mit Leuchtband in der Farbe dessen, was darin gärt. */
function tankFoot(p: Pix, led: Col | null): void {
  p.rect(2, 38, 20, 2, STEEL[3]);
  p.rect(2, 38, 20, 1, STEEL[5]);
  p.rect(0, 40, 24, 6, STEEL[2]);
  p.rect(0, 40, 24, 1, STEEL[4]);
  p.rect(0, 45, 24, 1, STEEL[0]);
  p.rect(23, 40, 1, 6, STEEL[0]);
  p.rect(0, 41, 1, 4, STEEL[4]);
  for (let x = 2; x < 22; x++) if (x % 4 !== 1) p.set(x, 43, led ?? STEEL[0]);
}

/** Deckel und Glas – kommt über den Inhalt. */
function tankShell(p: Pix, led: Col): void {
  p.rect(4, 0, 16, 2, STEEL[2]);
  p.rect(4, 0, 16, 1, STEEL[4]);
  p.rect(2, 2, 20, 4, STEEL[3]);
  p.rect(2, 2, 20, 1, STEEL[5]);
  p.rect(2, 5, 20, 1, STEEL[0]);
  p.rect(2, 3, 1, 2, STEEL[5]);
  p.rect(21, 2, 1, 4, STEEL[1]);
  p.set(11, 3, led);
  p.set(12, 3, led);
  tankFoot(p, led);
  for (let y = 6; y < 38; y++) {
    p.set(3, y, GLASS[1]);
    p.set(20, y, GLASS[0]);
  }
  // Glanz auf dem Glas
  for (let y = 8; y < 31; y++) if (y !== 19 && y !== 20) p.set(5, y, GLASS[2]);
  for (let y = 9; y < 15; y++) p.set(6, y, GLASS[2]);
  p.set(18, 33, GLASS[1]);
  p.set(18, 34, GLASS[1]);
}

/** Füllt das Innere (x 4..19, y 6..37): unten `lo`, zur Mitte hin `hi`. */
function tankFill(p: Pix, lo: Col, hi: Col): void {
  for (let y = 6; y < 38; y++) {
    for (let x = 4; x < 20; x++) p.set(x, y, Math.abs(x - 11.5) < 4 && y > 9 && y < 34 ? hi : lo);
  }
}

/** Gezackter Funke von a nach b. */
function zap(p: Pix, ax: number, ay: number, bx: number, by: number, seed: number, c: Col, hi: Col = c): void {
  const rng = mulberry32(seed);
  const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 3));
  let px = ax,
    py = ay;
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    const j = k === n ? 0 : 1.6;
    const x = ax + (bx - ax) * t + (rng() - 0.5) * 2 * j,
      y = ay + (by - ay) * t + (rng() - 0.5) * 2 * j;
    p.line(px, py, x, y, k === 1 ? hi : c);
    px = x;
    py = y;
  }
}

/** Kryotank: ein Eiskristall in tiefblauem Kältemittel. Platzt er, gefriert alles ringsum. */
function kryo(f: number): Pix {
  const p = new Pix(TW, TH);
  const lo = hex('#0a2038'),
    hi = hex('#103457');
  tankFill(p, lo, hi);
  const I0 = emi('#2a8fd0'),
    I1 = emi('#5fe6ff'),
    I2 = emi('#e8fcff');
  const cy = 22 - f;
  p.tri(12, cy - 9, 7.5, cy, 16.5, cy, I1);
  p.tri(7.5, cy, 16.5, cy, 12, cy + 9, I0);
  p.tri(12, cy - 6, 10, cy, 12, cy + 5, I2);
  p.tri(12, cy - 6, 14, cy, 12, cy + 5, I1);
  p.line(12, cy - 8, 12, cy + 8, I2);
  // Nebenkristalle und treibender Reif
  p.tri(6, 34, 5, 30 - f, 8, 34, I0);
  p.tri(16, 35, 18, 29 + f, 19, 35, I0);
  const rng = mulberry32(31 + f * 7);
  for (let k = 0; k < 9; k++) p.set(5 + Math.floor(rng() * 14), 8 + Math.floor(rng() * 28), k % 3 ? I1 : I2);
  tankShell(p, I1);
  return p;
}

/** Teslatank: eine Spule, von deren Kugel Funken ans Glas springen. Platzt er, springen sie auf die Brut über. */
function tesla(f: number): Pix {
  const p = new Pix(TW, TH);
  tankFill(p, hex('#090b12'), hex('#11131f'));
  for (let y = 23; y < 38; y++) {
    p.rect(9, y, 6, 1, COPPER[y & 1 ? 2 : 4]);
    p.set(9, y, COPPER[y & 1 ? 3 : 5]);
    p.set(14, y, COPPER[1]);
  }
  p.rect(11, 15, 2, 8, STEEL[4]);
  p.set(11, 15, STEEL[6]);
  p.ball(12, 12.5, 3.6, 3.6, [STEEL[2], STEEL[4], STEEL[5], STEEL[6]]);
  const ends: [number, number][] = f
    ? [
        [5, 9],
        [19, 20],
        [6, 27],
      ]
    : [
        [19, 8],
        [5, 18],
        [18, 29],
      ];
  ends.forEach(([x, y], k) => zap(p, 12, 12, x, y, 40 + k * 5 + f * 13, VOLT, VOLT_HI));
  p.set(12, 12, VOLT_HI);
  tankShell(p, VOLT);
  return p;
}

/** Plasmatank: ein eingeschlossener Feuerball. Platzt er, gibt es eine Explosion. */
function plasma(f: number): Pix {
  const p = new Pix(TW, TH);
  tankFill(p, hex('#14080c'), hex('#220c10'));
  const P0 = emi('#a3201a'),
    P1 = emi('#ff6a1f'),
    P2 = emi('#ffc44d'),
    P3 = emi('#fff6cf');
  const cy = 21.5;
  const r = 6.3 + f * 0.8;
  p.disc(12, cy, r, r + 1, P0);
  p.disc(12, cy + 0.3, r - 1.4, r - 0.6, P1);
  p.disc(12, cy + 0.6, r - 3, r - 2.4, P2);
  p.disc(12, cy + 0.8, r - 4.6, r - 4.2, P3);
  // Protuberanzen
  if (f) {
    p.tri(8, 15, 6, 10, 11, 14, P1);
    p.tri(15, 28, 18, 33, 13, 29, P1);
    p.set(17, 12, P2);
    p.set(6, 30, P1);
  } else {
    p.tri(14, 14, 17, 9, 16, 15, P1);
    p.tri(8, 28, 5, 32, 10, 29, P1);
    p.set(6, 13, P2);
    p.set(18, 31, P1);
  }
  // Halteklammern oben und unten
  for (const y of [7, 35]) {
    p.rect(8, y, 8, 2, STEEL[2]);
    p.rect(8, y, 8, 1, STEEL[4]);
  }
  tankShell(p, P1);
  return p;
}

/** Sogtank: eine Singularität in der Flasche. Platzt er, reißt ein Strudel alles an sich. */
function sog(f: number): Pix {
  const p = new Pix(TW, TH);
  tankFill(p, hex('#07040e'), hex('#0e0719'));
  const V0 = emi('#4a1f8f'),
    V1 = emi('#8f4dff'),
    V2 = emi('#d2b0ff'),
    V3 = emi('#f7eeff');
  const cy = 22;
  // Akkretionsscheibe: hinterer Bogen, Loch, vorderer Bogen
  for (let a = 0; a < 40; a++) {
    const t = (a / 40) * Math.PI * 2;
    const x = 12 + Math.cos(t) * 7,
      y = cy + Math.sin(t) * 2.6 - Math.cos(t) * 1.2;
    if (Math.sin(t) < 0) p.set(x, y, (a + f * 3) % 5 === 0 ? V2 : V0);
  }
  p.disc(12, cy, 4.6, 4.6, V1);
  p.disc(12, cy, 3.7, 3.7, hex('#020104'));
  for (let a = 0; a < 40; a++) {
    const t = (a / 40) * Math.PI * 2;
    const x = 12 + Math.cos(t) * 7,
      y = cy + Math.sin(t) * 2.6 - Math.cos(t) * 1.2;
    if (Math.sin(t) >= 0) {
      p.set(x, y, (a + f * 3) % 5 === 0 ? V3 : V1);
      p.set(x, y + 1, V0);
    }
  }
  // was hineinstürzt
  const rng = mulberry32(77 + f * 5);
  for (let k = 0; k < 8; k++) {
    const t = rng() * Math.PI * 2,
      d = 6 + rng() * 6;
    const x = 12 + Math.cos(t) * Math.min(d, 7.4),
      y = cy + Math.sin(t) * d * 1.25;
    if (y > 7 && y < 37) p.set(x, y, k % 2 ? V2 : V1);
  }
  tankShell(p, V1);
  return p;
}

/** Was von einem Tank bleibt, bis er nachgefüllt ist: der Fuß und ein Kranz aus Scherben. */
function scherben(): Pix {
  const p = new Pix(TW, TH);
  p.tri(3, 38, 3, 26, 7, 38, GLASS[1]);
  p.tri(20, 38, 20, 29, 16, 38, GLASS[0]);
  p.tri(8, 38, 10, 33, 12, 38, GLASS[1]);
  p.tri(13, 38, 15, 35, 17, 38, GLASS[0]);
  p.set(3, 27, GLASS[2]);
  p.set(4, 31, GLASS[2]);
  p.set(10, 34, GLASS[2]);
  p.line(12, 38, 14, 30, STEEL[3]);
  p.set(14, 30, STEEL[5]);
  tankFoot(p, null);
  p.set(6, 43, RED);
  p.set(7, 43, RED);
  return p;
}

// ---------------------------------------------------------------- Der Maschinenfürst

/**
 * Der Maschinenfürst: die Maschine, die das Labor gebaut hat, um die Brut zu bändigen – und die
 * nun selbst zu ihr gehört. Ein schwebender Panzerleib mit einem einzigen Auge, eine Krone aus
 * Antennen, zwei Greifarme. `cast`: die Arme gehen hoch, das Auge brennt weiß.
 */
function maschine(phase: number, cast: boolean): Pix {
  const S = 80;
  const p = new Pix(S, S);
  const cx = 40;
  const bob = cast ? 0 : phase;
  const cy = 32 + bob;

  // ---- Triebwerksstrahl und Kabel (hinter allem)
  const jet = cast ? 17 : 11 + phase * 4;
  for (let k = 0; k < jet; k++) {
    const y = cy + 28 + k;
    const w = Math.max(1, Math.round((1 - k / jet) * 5));
    p.rect(cx - w, y, w * 2, 1, k < 2 ? C3 : k < jet * 0.5 ? C2 : k < jet * 0.8 ? C1 : C0);
  }
  for (const [dx, len, sway] of [
    [-9, 13, 1],
    [-5, 9, -1],
    [6, 11, 1],
    [10, 15, -1],
  ]) {
    const s = cast ? 0 : (phase ? sway : -sway) * 1.5;
    p.line(cx + dx, cy + 22, cx + dx + s, cy + 22 + len, DARK[3]);
    p.set(cx + dx + s, cy + 23 + len, cast ? G2 : C1);
  }

  // ---- Schürze: verjüngt sich nach unten zur Düse
  for (let y = 0; y < 16; y++) {
    const half = Math.round(14 - y * 0.6);
    for (let x = -half; x <= half; x++) {
      const t = (x + half) / (half * 2);
      let i = t < 0.12 ? 4 : t < 0.35 ? 3 : t < 0.7 ? 2 : 1;
      if (y % 4 === 3) i = Math.max(0, i - 2);
      p.set(cx + x, cy + 13 + y, DARK[i]);
    }
  }
  p.rect(cx - 5, cy + 28, 10, 2, BRASS[2]);
  p.rect(cx - 5, cy + 28, 10, 1, BRASS[4]);
  // Lüftungsschlitze, aus denen es glimmt
  for (const y of [18, 22]) {
    p.rect(cx - 4, cy + y, 8, 1, cast ? G2 : C1);
  }

  // ---- Schulterpanzer mit Spulen, Streben zum Leib
  for (const sx of [-1, 1]) {
    const px = cx + sx * 24,
      py = cy - 3;
    p.rect(Math.min(cx + sx * 14, px), py - 2, 11, 5, DARK[2]);
    p.rect(Math.min(cx + sx * 14, px), py - 2, 11, 1, DARK[4]);
    p.ball(px, py, 8, 9, STEEL);
    for (const dy of [-4, 0, 4]) {
      for (let x = -7; x <= 7; x++) {
        if (Math.hypot(x / 8, dy / 9) > 0.92) continue;
        p.set(px + x, py + dy, cast ? (x < 0 ? G2 : G1) : BRASS[x < -3 ? 4 : x < 3 ? 3 : 1]);
      }
    }
    p.set(px, py - 7, RED);
  }

  // ---- Arme: hängen mit offenen Greifern herab – oder gehen zum Wirken hoch
  for (const sx of [-1, 1]) {
    const sh: [number, number] = [cx + sx * 25, cy + 4];
    const el: [number, number] = cast ? [cx + sx * 34, cy - 2] : [cx + sx * 31, cy + 15 - phase];
    const ha: [number, number] = cast ? [cx + sx * 33, cy - 18] : [cx + sx * 26, cy + 27 - phase];
    p.capsule(sh[0], sh[1], el[0], el[1], 2.6, 2.2, STEEL);
    p.capsule(el[0], el[1], ha[0], ha[1], 2.2, 1.7, STEEL);
    p.disc(el[0], el[1], 2.6, 2.6, BRASS[2]);
    p.set(el[0] - 1, el[1] - 1, BRASS[4]);
    // Greifer: zwei Zangen
    const d = cast ? -1 : 1;
    p.tri(ha[0] - 3, ha[1], ha[0] - 1, ha[1], ha[0] - 3.5, ha[1] + d * 6, STEEL[5]);
    p.tri(ha[0] + 1, ha[1], ha[0] + 3, ha[1], ha[0] + 3.5, ha[1] + d * 6, STEEL[3]);
    if (cast) {
      p.disc(ha[0], ha[1] - 5, 2.2, 2.2, G1);
      p.disc(ha[0], ha[1] - 5, 1.1, 1.1, G3);
    }
  }

  // ---- Krone: fünf Antennen
  for (let k = -2; k <= 2; k++) {
    const bx = cx + k * 5.5,
      by = cy - 13 + Math.abs(k) * 1.6;
    const tx = cx + k * 9,
      ty = cy - 27 + Math.abs(k) * 4 - (cast ? 2 : 0);
    p.tri(bx - 2, by, bx + 2, by, tx, ty, BRASS[k < 0 ? 3 : 2]);
    p.line(bx - 1, by, tx, ty, BRASS[4]);
    p.set(tx, ty, cast ? G3 : G2);
    p.set(tx, ty + 1, cast ? G2 : G1);
  }

  // ---- Leib: eine gepanzerte Kugel
  p.ball(cx, cy, 17, 16, STEEL);
  // Fugen der Panzerplatten
  for (let x = -16; x <= 16; x++) {
    const y = Math.round(9 - (x * x) / 60);
    if (Math.hypot(x / 17, y / 16) < 0.97) p.set(cx + x, cy + y, STEEL[1]);
    const y2 = Math.round(-10 + (x * x) / 70);
    if (Math.hypot(x / 17, y2 / 16) < 0.97) p.set(cx + x, cy + y2, STEEL[x < 0 ? 5 : 2]);
  }
  for (const [x, y] of [
    [-12, 3],
    [12, 3],
    [-9, -9],
    [9, -9],
    [0, 13],
  ]) {
    p.set(cx + x, cy + y, STEEL[6]);
    p.set(cx + x, cy + y + 1, STEEL[0]);
  }
  // Stirnreif der Krone
  for (let x = -12; x <= 12; x++) {
    const y = Math.round(-12.5 + (x * x) / 34);
    p.set(cx + x, cy + y, BRASS[x < -4 ? 4 : x < 5 ? 3 : 1]);
    p.set(cx + x, cy + y + 1, BRASS[x < -4 ? 3 : x < 5 ? 2 : 0]);
  }

  // ---- das Auge
  p.disc(cx, cy, 8.6, 8.6, DARK[0]);
  p.disc(cx, cy, 7.4, 7.4, BRASS[2]);
  for (let a = 0; a < 8; a++) {
    const t = (a / 8) * Math.PI * 2 + 0.4;
    p.set(cx + Math.cos(t) * 6.9, cy + Math.sin(t) * 6.9, a < 3 || a > 6 ? BRASS[0] : BRASS[4]);
  }
  p.disc(cx, cy, 6, 6, DARK[0]);
  if (cast) {
    p.disc(cx, cy, 5.2, 5.2, G1);
    p.disc(cx, cy, 4, 4, G2);
    p.disc(cx, cy, 2.6, 2.6, G3);
    for (let a = 0; a < 8; a++) {
      const t = (a / 8) * Math.PI * 2;
      p.line(cx + Math.cos(t) * 9.5, cy + Math.sin(t) * 9.5, cx + Math.cos(t) * (a & 1 ? 12 : 14), cy + Math.sin(t) * (a & 1 ? 12 : 14), a & 1 ? G1 : G2);
    }
  } else {
    p.disc(cx, cy, 4.8, 4.8, G0);
    p.disc(cx, cy, 3.4, 3.4, G1);
    p.disc(cx + (phase ? 0.6 : -0.6), cy, 2, 2, G2);
    p.set(cx + (phase ? 0 : -1), cy - 1, G3);
    // Blendenlamellen
    p.line(cx - 5, cy - 4, cx - 3, cy - 2, DARK[0]);
    p.line(cx + 5, cy + 4, cx + 3, cy + 2, DARK[0]);
  }
  p.set(cx - 3, cy - 4, GLASS[2]);
  p.set(cx - 4, cy - 3, GLASS[2]);

  p.outline(OUT);
  return p;
}

/** Plasmabolzen des Maschinenfürsten: ein grüner Kern, um den zwei Funken kreisen. */
function bolzen(f: number): Pix {
  const p = new Pix(14, 14);
  const r = f ? 5.2 : 4.6;
  p.disc(7, 7, r + 1, r + 1, G0);
  p.disc(7, 7, r, r, G1);
  p.disc(7, 7, r - 1.6, r - 1.6, G2);
  p.disc(7, 7, r - 3.2, r - 3.2, G3);
  if (f) {
    p.set(1, 4, G2);
    p.set(12, 9, G2);
    p.set(7, 0, G1);
    p.set(6, 13, G1);
  } else {
    p.set(3, 1, G2);
    p.set(10, 12, G2);
    p.set(0, 8, G1);
    p.set(13, 5, G1);
  }
  return p;
}

// ---------------------------------------------------------------- Kulisse

/** Warndreieck: 0 = Achtung, 1 = Hochspannung. */
function warnschild(kind: number): Pix {
  const p = new Pix(17, 15);
  p.tri(8.5, 0, 0, 15, 17, 15, DARK[0]);
  p.tri(8.5, 2.6, 2.2, 13.8, 14.8, 13.8, HAZ[3]);
  if (kind === 0) {
    p.rect(8, 5, 1, 5, DARK[0]);
    p.set(8, 12, DARK[0]);
  } else {
    p.line(9, 5, 7, 8, DARK[0]);
    p.line(7, 8, 9, 9, DARK[0]);
    p.line(9, 9, 7, 12, DARK[0]);
  }
  return p;
}

/** Biogefahr: drei Sicheln um einen Kern, giftgrün auf Schwarz. */
function bioschild(): Pix {
  const p = new Pix(15, 15);
  p.disc(7.5, 7.5, 7.5, 7.5, DARK[0]);
  p.disc(7.5, 7.5, 6.3, 6.3, hex('#0c1a12'));
  for (let k = 0; k < 3; k++) {
    const t = -Math.PI / 2 + (k * Math.PI * 2) / 3;
    const x = 7.5 + Math.cos(t) * 3.1,
      y = 7.5 + Math.sin(t) * 3.1;
    p.disc(x, y, 2.5, 2.5, G1);
    p.disc(x + Math.cos(t) * 0.9, y + Math.sin(t) * 0.9, 1.5, 1.5, hex('#0c1a12'));
  }
  p.disc(7.5, 7.5, 1.3, 1.3, G2);
  return p;
}

/** Kabelstrang, der von der Decke hängt; am längsten Kabel knistert ein offenes Ende. */
function kabel(f: number): Pix {
  const p = new Pix(16, 44);
  p.rect(3, 0, 10, 3, DARK[2]);
  p.rect(3, 0, 10, 1, DARK[4]);
  const runs: [number, number, number, Col][] = [
    [5, 26, -2, DARK[3]],
    [8, 40, 1, DARK[2]],
    [10, 18, 2, DARK[4]],
    [7, 31, -1, COPPER[2]],
  ];
  for (const [x, len, drift, c] of runs) {
    for (let y = 3; y < len; y++) p.set(x + Math.round(Math.sin((y / len) * Math.PI) * drift), y, c);
  }
  p.rect(8, 40, 2, 2, BRASS[3]);
  if (f) {
    p.set(8, 42, VOLT_HI);
    p.set(10, 43, VOLT);
    p.set(7, 43, VOLT);
  } else p.set(9, 42, VOLT);
  return p;
}

/** Teslaspule der Generatorhalle: ein Sockel, die Wicklung, oben der Ring – und was von ihm überspringt. */
function spule(f: number): Pix {
  const p = new Pix(26, 54);
  // Sockel
  p.rect(4, 46, 18, 8, DARK[2]);
  p.rect(4, 46, 18, 1, DARK[4]);
  p.rect(4, 53, 18, 1, DARK[0]);
  for (let x = 5; x < 21; x++) if ((x + 1) % 4 < 2) p.set(x, 50, HAZ[2]);
  // Wicklung
  for (let y = 16; y < 46; y++) {
    for (let x = 9; x < 17; x++) {
      const t = (x - 9) / 7;
      p.set(x, y, COPPER[Math.max(0, (y & 1 ? 4 : 2) - (t > 0.7 ? 2 : t > 0.4 ? 1 : 0) + (t < 0.15 ? 1 : 0))]);
    }
  }
  // Ring
  p.ball(13, 12, 9, 4.5, [STEEL[2], STEEL[3], STEEL[5], STEEL[6]]);
  p.rect(9, 12, 8, 1, STEEL[1]);
  const arcs: [number, number][][] = [
    [
      [2, 3],
      [23, 20],
    ],
    [
      [24, 2],
      [3, 22],
    ],
    [
      [13, 0],
      [1, 14],
      [25, 13],
    ],
  ];
  arcs[f].forEach(([x, y], k) => zap(p, x < 13 ? 5 : x > 13 ? 21 : 13, y < 12 ? 9 : 14, x, y, 90 + f * 11 + k * 3, VOLT, VOLT_HI));
  return p;
}

/** Hologramm über einem Projektor: eine Doppelhelix, die sich dreht. */
function holo(f: number): Pix {
  const p = new Pix(16, 40);
  // Projektor
  p.rect(3, 36, 10, 4, DARK[2]);
  p.rect(3, 36, 10, 1, DARK[4]);
  p.rect(6, 35, 4, 1, C2);
  for (let y = 3; y < 33; y++) {
    const t = y * 0.42 + (f * Math.PI * 2) / 3;
    const a = 8 + Math.sin(t) * 5,
      b = 8 - Math.sin(t) * 5;
    const front = Math.cos(t) > 0;
    if (y % 3 === 0) for (let x = Math.min(a, b) + 1; x < Math.max(a, b); x++) if ((x + y) & 1) p.set(x, y, C0);
    p.set(a, y, front ? C3 : C1);
    p.set(b, y, front ? C1 : C3);
  }
  // der Lichtkegel darunter, gerastert
  for (let y = 33; y < 35; y++) for (let x = 5; x < 11; x++) if ((x + y) & 1) p.set(x, y, C0);
  return p;
}

/** Roboterarm auf einem Labortisch: hält ein Röhrchen, in dem etwas leuchtet. */
function arm(): Pix {
  const p = new Pix(28, 30);
  p.rect(2, 26, 12, 4, DARK[2]);
  p.rect(2, 26, 12, 1, DARK[4]);
  p.capsule(8, 25, 11, 12, 2.6, 2.2, STEEL);
  p.capsule(11, 12, 21, 8, 2.2, 1.8, STEEL);
  p.disc(8, 25, 2.4, 2.4, BRASS[2]);
  p.disc(11, 12, 2.4, 2.4, BRASS[3]);
  p.set(10, 11, BRASS[4]);
  p.capsule(21, 8, 23, 14, 1.4, 1.2, STEEL);
  p.line(21, 14, 21, 18, STEEL[5]);
  p.line(25, 14, 25, 18, STEEL[3]);
  // das Röhrchen
  p.rect(22, 15, 3, 8, GLASS[1]);
  p.rect(22, 18, 3, 5, G1);
  p.rect(23, 19, 1, 3, G3);
  p.outline(OUT);
  return p;
}

/** Kolbenständer: drei Gefäße, in denen es blubbert. */
function kolben(f: number): Pix {
  const p = new Pix(18, 14);
  p.rect(0, 12, 18, 2, DARK[2]);
  p.rect(0, 12, 18, 1, DARK[4]);
  const cols: [Col, Col][] = [
    [G1, G3],
    [C1, C3],
    [emi('#b455ff'), emi('#ecd6ff')],
  ];
  cols.forEach(([c, hi], k) => {
    const x = 1 + k * 6;
    p.rect(x + 1, 2, 2, 4, GLASS[1]);
    p.rect(x, 6, 4, 6, GLASS[1]);
    p.rect(x, 8, 4, 4, c);
    p.set(x + 1 + ((k + f) & 1), 7 - ((k + f) % 3 === 0 ? 3 : 0), hi);
    p.set(x + ((k + f) & 1 ? 2 : 1), 9 + (f + k) % 2, hi);
    p.set(x + 1, 2, GLASS[2]);
  });
  return p;
}

/** Fass mit Warnband. */
function fass(): Pix {
  const p = new Pix(14, 20);
  for (let y = 1; y < 20; y++) {
    for (let x = 1; x < 13; x++) {
      const t = (x - 1) / 11;
      p.set(x, y, STEEL[t < 0.15 ? 5 : t < 0.4 ? 4 : t < 0.75 ? 3 : 2]);
    }
  }
  p.rect(2, 0, 10, 1, STEEL[5]);
  for (const y of [1, 7, 13, 19]) p.rect(1, y, 12, 1, STEEL[1]);
  for (let y = 9; y < 12; y++) for (let x = 1; x < 13; x++) p.set(x, y, (x + y) % 4 < 2 ? HAZ[2] : DARK[0]);
  p.disc(7, 4.5, 1.6, 1.6, G1);
  p.outline(OUT);
  return p;
}

/** Was auf dem Seziertisch liegt: ein Stück Brut unter Gurten, am Tropf. */
function kadaver(): Pix {
  const p = new Pix(30, 13);
  const SKIN = ramp('#1c0f24', '#3a1a3c', '#63284f', '#8f3e5f', '#b9647a');
  p.ball(12, 8.5, 10, 4.2, SKIN);
  p.ball(23.5, 8, 4.2, 3.6, SKIN);
  p.set(24, 7, G2);
  p.set(26, 7, G2);
  p.rect(22, 10, 5, 1, hex('#12060f'));
  // Rippen und der Schnitt
  for (const x of [8, 11, 14]) p.line(x, 6, x + 1, 10, SKIN[0]);
  p.line(6, 8, 17, 8, emi('#c2185b'));
  // Gurte
  for (const x of [4, 18]) {
    p.rect(x, 4, 2, 9, DARK[3]);
    p.set(x, 4, DARK[5]);
  }
  // Tropf
  p.line(2, 0, 2, 7, GLASS[1]);
  p.rect(1, 0, 3, 3, G1);
  p.set(2, 1, G3);
  return p;
}

export function laborSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.tech0 = maschine(0, false);
  s.tech1 = maschine(1, false);
  s.techA = maschine(0, true);
  for (let f = 0; f < 2; f++) {
    s['techb' + f] = bolzen(f);
    s['labkryo' + f] = kryo(f);
    s['labtesla' + f] = tesla(f);
    s['labplasma' + f] = plasma(f);
    s['labsog' + f] = sog(f);
    s['labkabel' + f] = kabel(f);
    s['labkolben' + f] = kolben(f);
  }
  for (let f = 0; f < 3; f++) {
    s['labspule' + f] = spule(f);
    s['labholo' + f] = holo(f);
  }
  s.labscherben = scherben();
  s.labwarn = warnschild(0);
  s.labvolt = warnschild(1);
  s.labbio = bioschild();
  s.labarm = arm();
  s.labfass = fass();
  s.labkadaver = kadaver();
  return s;
}
