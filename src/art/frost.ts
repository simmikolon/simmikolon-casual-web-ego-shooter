// Kulisse der Frostwarte: was die Station zurückließ, was im Eis wächst – und was dort lebt.
// Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { buildFont, GLYPH_W } from './font';

const OUT = hex('#060a14');
const SNOW = ramp('#566d93', '#7c95b8', '#a3bad6', '#c8dbee', '#ecf5ff');
const ICE = ramp('#0f2d4c', '#18476f', '#286896', '#4a93bf', '#8ecbe6', '#d6f2ff');
const WOOD = ramp('#1d1410', '#3a271c', '#5c3f2a', '#80603f', '#a8875c');
const RED = ramp('#3a100e', '#611a14', '#8c281c', '#b53d28', '#d8623d', '#f09060');
const STEEL = ramp('#0d0f1a', '#1f2738', '#3a4a63', '#6a82a0', '#a9c4d6', '#e6f6ff');
const BONE = ramp('#2d2f3f', '#565a70', '#8a8fa3', '#bcc2cf', '#e6ebf2');
const TENT = ramp('#4a1c08', '#7c300c', '#b24a12', '#de6f1e', '#f59a3c');
const NAVY = ramp('#0a1326', '#132446', '#1d3a6a', '#2c5694');
const COAL = hex('#0b0d14');
const CARROT = hex('#f08a24');
const WARM = emi('#ffd9a0');
const WARM_LO = emi('#d9801c');
const SIGNAL = emi('#ff9a2e');

const FONT = buildFont();

/** Schreibt Text in 5x7-Schrift; gibt die Breite zurück. */
function write(p: Pix, text: string, x: number, y: number, c: Col): number {
  let cx = x;
  for (const ch of text) {
    const g = FONT['f_' + ch];
    if (g) {
      for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.has(i, j)) p.set(cx + i, y + j, c);
    }
    cx += GLYPH_W + 1;
  }
  return cx - x - 1;
}

/** Schnee, der auf allem liegen bleibt, was nach oben zeigt. */
function dust(p: Pix, seed: number, amount = 0.7, from = 0, to = p.h): void {
  const rng = mulberry32(seed);
  for (let x = 0; x < p.w; x++) {
    for (let y = from; y < to; y++) {
      if (!p.has(x, y)) continue;
      if (!p.has(x, y - 1) && rng() < amount) {
        p.set(x, y, SNOW[4]);
        if (rng() < 0.4 && p.has(x, y + 1)) p.set(x, y + 1, SNOW[3]);
      }
      break;
    }
  }
}

/** Schneewehe am Fuß: ein flacher Hügel über die ganze Breite. */
function drift(p: Pix, h: number, seed: number): void {
  for (let x = 0; x < p.w; x++) {
    const t = x / (p.w - 1);
    const top = p.h - Math.round(h * Math.sin(t * Math.PI) ** 0.6 + Math.sin(x * 0.9 + seed) * 0.6);
    for (let y = Math.max(0, top); y < p.h; y++) p.set(x, y, y === top ? SNOW[4] : y === p.h - 1 ? SNOW[1] : SNOW[3]);
  }
}

// ---------------------------------------------------------------- Wegmarken

/** Trassenwimpel: Bambusstange mit rotem Fähnchen – so markiert man im Eis den Weg. */
function wimpel(frame: number): Pix {
  const p = new Pix(10, 30);
  for (let y = 2; y < 30; y++) p.set(1, y, y % 7 === 3 ? WOOD[2] : WOOD[4]);
  p.set(1, 1, SIGNAL);
  for (let i = 0; i < 7; i++) {
    const hgt = Math.max(1, 5 - Math.floor(i * 0.7));
    const off = Math.round(Math.sin(i * 0.95 + frame * 2.1) * (0.4 + i * 0.22));
    for (let j = 0; j < hgt; j++) p.set(2 + i, 3 + off + j, j === 0 ? RED[5] : i > 4 ? RED[3] : RED[4]);
  }
  for (let x = 0; x < 4; x++) p.set(x, 29, SNOW[x === 1 ? 4 : 3]);
  return p;
}

/** Die Fahne der Station: zerschlissen, aber sie weht noch. */
function fahne(frame: number): Pix {
  const p = new Pix(26, 76);
  for (let y = 3; y < 76; y++) {
    p.set(2, y, STEEL[4]);
    p.set(3, y, STEEL[2]);
  }
  p.rect(1, 1, 4, 2, STEEL[5]);
  p.set(2, 0, SIGNAL);
  p.set(3, 0, SIGNAL);
  const rng = mulberry32(71);
  for (let i = 0; i < 20; i++) {
    const off = Math.round(Math.sin(i * 0.5 + frame * 2.1) * 1.7 * (i / 19) + (i / 19) * 1.5);
    const slope = Math.cos(i * 0.5 + frame * 2.1);
    for (let j = 0; j < 13; j++) {
      // der Rand ist ausgefranst
      if (i > 15 && rng() < (i - 15) * 0.12 + (j === 0 || j === 12 ? 0.3 : 0)) continue;
      const k = slope > 0.4 ? 3 : slope < -0.4 ? 1 : 2;
      let c: Col = NAVY[k];
      if (j >= 10) c = RED[k + 1];
      else if (j === 9) c = SNOW[k + 1];
      p.set(4 + i, 4 + off + j, c);
    }
    // das Wappen: ein Schneestern
    const sy = 4 + off + 4;
    if (i >= 6 && i <= 12) {
      if (i === 9) for (let j = -3; j <= 3; j++) p.set(4 + i, sy + j, SNOW[4]);
      else p.set(4 + i, sy, SNOW[4]);
      if (Math.abs(i - 9) <= 2 && i !== 9) {
        p.set(4 + i, sy - (i - 9), SNOW[3]);
        p.set(4 + i, sy + (i - 9), SNOW[3]);
      }
    }
  }
  for (let x = 0; x < 7; x++) p.set(x, 75, SNOW[x === 3 ? 4 : 3]);
  return p;
}

/**
 * Wegweiser am Altar. Er steht fest im Raum, also gibt es ihn zweimal: `north` = so, wie man ihn
 * von Norden sieht – die Schilder zeigen dann spiegelverkehrt, damit sie in der Welt stimmen.
 */
function wegweiser(north: boolean): Pix {
  const W = 96,
    H = 62;
  const p = new Pix(W, H);
  // der Pfahl steht nicht ganz mittig – von hinten gesehen also auf der anderen Seite der Mitte
  const cx = north ? W - 49 : 46;
  p.rect(cx, 4, 3, H - 4, WOOD[2]);
  for (let y = 4; y < H; y++) p.set(cx, y, WOOD[3]);
  // [Aufschrift, zeigt nach Osten (1), Westen (-1), Norden (2), Süden (-2)]
  const boards: [string, number][] = [
    ['SEE', 1],
    ['SPALTE', -1],
    ['FUNK', 2],
    ['DEPOT', -2],
  ];
  boards.forEach(([text, dir], k) => {
    const y = 7 + k * 12;
    // von Süden gesehen liegt Osten rechts; von Norden gesehen ist alles gespiegelt
    const right = Math.abs(dir) === 1 ? (dir > 0) !== north : (k % 2 === 0) !== north;
    const w = text.length * 6 + 11;
    const x0 = right ? cx - 4 : cx + 7 - w;
    p.rect(x0, y, w, 10, WOOD[3]);
    p.rect(x0, y, w, 1, WOOD[4]);
    p.rect(x0, y + 9, w, 1, WOOD[1]);
    // die Spitze des Schilds
    for (let i = 0; i < 5; i++) {
      const xx = right ? x0 + w + i : x0 - 1 - i;
      for (let j = i; j < 10 - i; j++) p.set(xx, y + j, j === i ? WOOD[4] : WOOD[3]);
    }
    const tx = right ? x0 + 2 : x0 + 9;
    write(p, text, tx, y + 1, SNOW[4]);
    // der Pfeil: seitwärts – oder hinauf (geradeaus) bzw. hinab (hinter dir)
    const ax = right ? x0 + w - 6 : x0 + 2;
    if (Math.abs(dir) === 1) {
      for (let i = 0; i < 4; i++) for (let j = -i; j <= i; j++) p.set(right ? ax + 4 - i : ax + i, y + 4 + j, SIGNAL);
    } else {
      const up = dir > 0 !== north;
      for (let i = 0; i < 4; i++) for (let j = -i; j <= i; j++) p.set(ax + 2 + j, up ? y + 2 + i : y + 7 - i, SIGNAL);
    }
    // Schnee auf der Oberkante
    for (let i = 0; i < w; i++) if ((i * 7 + k * 3) % 5 !== 0) p.set(x0 + i, y - 1, SNOW[4]);
  });
  p.rect(cx - 1, 2, 5, 2, SNOW[4]);
  p.rect(cx, 1, 3, 1, SNOW[4]);
  for (let x = cx - 4; x < cx + 7; x++) p.set(x, H - 1, SNOW[3]);
  for (let x = cx - 2; x < cx + 5; x++) p.set(x, H - 2, SNOW[4]);
  return p;
}

// ---------------------------------------------------------------- Lagerleben

/** Den hat die Besatzung gebaut, als es noch etwas zu lachen gab. */
function schneemann(): Pix {
  const p = new Pix(26, 36);
  p.ball(13, 27, 8.5, 8, SNOW, 0.6);
  p.ball(13, 16, 6, 5.5, SNOW, 0.6);
  p.ball(13, 8, 4.4, 4.2, SNOW, 0.6);
  // Arme aus Zweigen
  p.line(7, 15, 2, 10, WOOD[2]);
  p.line(3, 11, 1, 12, WOOD[2]);
  p.line(3, 11, 3, 8, WOOD[2]);
  p.line(19, 15, 24, 12, WOOD[2]);
  p.line(23, 12, 25, 10, WOOD[2]);
  p.line(23, 12, 25, 14, WOOD[2]);
  // Schal und Mütze der Station
  p.rect(9, 11, 9, 2, RED[3]);
  p.rect(9, 11, 9, 1, RED[4]);
  p.rect(15, 13, 2, 5, RED[3]);
  p.set(15, 18, RED[2]);
  p.rect(9, 3, 9, 3, RED[3]);
  p.rect(10, 1, 7, 2, RED[4]);
  p.rect(9, 5, 9, 1, SNOW[4]);
  p.rect(12, 0, 3, 1, SNOW[4]);
  // Gesicht und Knöpfe aus Kohle
  p.set(11, 8, COAL);
  p.set(15, 8, COAL);
  p.rect(13, 9, 4, 1, CARROT);
  p.set(13, 10, CARROT);
  for (const x of [10, 12, 14, 16]) p.set(x, x === 10 || x === 16 ? 11 : 12, COAL);
  p.set(13, 15, COAL);
  p.set(13, 18, COAL);
  p.set(13, 23, COAL);
  p.outline(OUT);
  return p;
}

/** Nansenschlitten, beladen und verzurrt – niemand hat ihn mehr abgeholt. */
function schlitten(): Pix {
  const p = new Pix(38, 20);
  // Kufen, vorn hochgebogen
  for (let x = 3; x < 34; x++) p.set(x, 18, WOOD[3]);
  p.line(33, 18, 37, 13, WOOD[3]);
  p.line(3, 18, 1, 16, WOOD[3]);
  for (const x of [7, 16, 25, 31]) p.rect(x, 14, 1, 4, WOOD[2]);
  p.rect(4, 13, 30, 1, WOOD[4]);
  // Ladung: zwei Kisten und ein Fass unter der Plane
  p.rect(6, 6, 9, 7, WOOD[2]);
  p.rect(6, 6, 9, 1, WOOD[4]);
  p.rect(10, 6, 1, 7, WOOD[1]);
  p.rect(16, 4, 10, 9, RED[2]);
  p.rect(16, 4, 10, 1, RED[4]);
  p.rect(16, 8, 10, 1, RED[1]);
  p.rect(27, 7, 5, 6, STEEL[2]);
  p.rect(27, 7, 5, 1, STEEL[4]);
  p.rect(27, 10, 5, 1, STEEL[1]);
  // Gurte
  p.line(8, 5, 8, 13, STEEL[1]);
  p.line(21, 3, 21, 13, STEEL[1]);
  dust(p, 5, 0.85);
  p.outline(OUT);
  for (let x = 0; x < 38; x++) if (x % 3 !== 1) p.set(x, 19, SNOW[3]);
  return p;
}

/** Ski und Stöcke, in den Schnee gesteckt. */
function ski(): Pix {
  const p = new Pix(14, 40);
  for (let y = 2; y < 39; y++) {
    p.set(3 + (y < 6 ? 1 : 0), y, y % 9 === 4 ? SNOW[4] : RED[3]);
    p.set(4 + (y < 6 ? 1 : 0), y, RED[2]);
    p.set(8 - (y < 5 ? 1 : 0), y, y % 11 === 6 ? SNOW[4] : NAVY[3]);
    p.set(9 - (y < 5 ? 1 : 0), y, NAVY[2]);
  }
  p.line(0, 10, 2, 39, STEEL[3]);
  p.line(13, 12, 11, 39, STEEL[3]);
  p.rect(0, 9, 2, 2, COAL);
  p.rect(12, 11, 2, 2, COAL);
  drift(p, 3, 2);
  return p;
}

/** Pyramidenzelt: innen brennt noch Licht. */
function zelt(): Pix {
  const p = new Pix(50, 38);
  const ax = 24,
    ay = 2;
  for (let y = ay; y < 36; y++) {
    const t = (y - ay) / (35 - ay);
    const hw = 1 + t * 22;
    for (let x = Math.round(ax - hw); x <= Math.round(ax + hw); x++) {
      const side = (x - ax) / hw;
      // die Windseite ist eingeschneit, die Leeseite liegt im Schatten
      let i = side < -0.45 ? 3 : side < 0.15 ? 4 : side < 0.6 ? 2 : 1;
      if ((x + y * 2) % 11 === 0) i = Math.max(0, i - 1);
      p.set(x, y, TENT[i]);
    }
  }
  // Nähte
  p.line(ax, ay, ax - 7, 35, TENT[1]);
  p.line(ax, ay, ax + 9, 35, TENT[0]);
  // Eingang: ein Spalt, hinter dem es warm schimmert
  for (let y = 18; y < 36; y++) {
    const hw = ((y - 18) / 18) * 4.2;
    for (let x = Math.round(ax + 1 - hw); x <= Math.round(ax + 1 + hw); x++) p.set(x, y, Math.abs(x - ax - 1) < hw * 0.5 ? (y > 24 ? WARM : WARM_LO) : COAL);
  }
  // Schnee auf der Windseite, Abspannleinen
  const rng = mulberry32(9);
  for (let y = ay + 4; y < 36; y++) {
    const t = (y - ay) / (35 - ay);
    const x0 = Math.round(ax - (1 + t * 22));
    const n = Math.round(t * 5 + rng() * 2);
    for (let i = 0; i < n; i++) p.set(x0 + i, y, i === n - 1 ? SNOW[2] : SNOW[4]);
  }
  p.line(ax - 20, 30, 0, 37, STEEL[2]);
  p.line(ax + 20, 30, 49, 37, STEEL[2]);
  p.rect(ax - 1, 0, 2, 3, STEEL[4]);
  p.outline(OUT);
  for (let x = 0; x < 50; x++) p.set(x, 37, x % 4 === 2 ? SNOW[2] : SNOW[4]);
  for (let x = 3; x < 47; x++) if (x % 5 !== 0) p.set(x, 36, SNOW[4]);
  return p;
}

/** Ein Grab im Eis: Kreuz aus zwei Skiern, daran Mütze und Schneebrille. */
function grab(): Pix {
  const p = new Pix(18, 28);
  p.rect(8, 2, 2, 25, WOOD[3]);
  p.rect(9, 2, 1, 25, WOOD[2]);
  p.rect(2, 9, 14, 2, WOOD[3]);
  p.rect(2, 10, 14, 1, WOOD[2]);
  // Mütze über dem Kreuz, die Brille hängt daran
  p.rect(6, 0, 6, 3, RED[3]);
  p.rect(6, 0, 6, 1, RED[4]);
  p.rect(5, 3, 8, 1, SNOW[4]);
  p.rect(5, 12, 3, 2, COAL);
  p.rect(10, 12, 3, 2, COAL);
  p.set(6, 12, emi('#5fe6ff'));
  p.set(11, 12, emi('#5fe6ff'));
  p.set(8, 12, STEEL[2]);
  p.set(9, 12, STEEL[2]);
  dust(p, 12, 0.5, 8);
  p.outline(OUT);
  drift(p, 3, 5);
  return p;
}

/** Hocker, Angel und Eimer am Eisloch. */
function angel(): Pix {
  const p = new Pix(26, 26);
  // Klapphocker
  p.rect(3, 15, 9, 2, RED[3]);
  p.rect(3, 15, 9, 1, RED[4]);
  p.line(4, 17, 10, 25, STEEL[2]);
  p.line(10, 17, 4, 25, STEEL[2]);
  // die Rute steckt im Schnee, die Schnur hängt ins Loch
  p.line(9, 24, 21, 3, WOOD[3]);
  p.line(21, 3, 24, 2, WOOD[3]);
  for (let y = 3; y < 25; y++) if (y % 3 !== 0) p.set(24, y, SNOW[3]);
  p.set(24, 12, SIGNAL);
  p.set(24, 13, RED[4]);
  // Eimer
  p.rect(14, 19, 6, 6, STEEL[3]);
  p.rect(14, 19, 6, 1, STEEL[5]);
  p.rect(18, 20, 2, 5, STEEL[2]);
  p.set(13, 18, STEEL[2]);
  p.set(20, 18, STEEL[2]);
  p.rect(14, 17, 6, 1, STEEL[2]);
  dust(p, 4, 0.6, 14);
  p.outline(OUT);
  return p;
}

/** Das Eisloch selbst: schwarzes Wasser, ringsum aufgehäufter Schnee. Liegt flach auf dem Eis. */
function loch(): Pix {
  const p = new Pix(22, 22);
  const rng = mulberry32(31);
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 22; x++) {
      const d = Math.hypot(x - 10.5, y - 10.5) + (rng() - 0.5) * 1.4;
      if (d < 5.2) p.set(x, y, d < 2.5 && (x + y) % 5 === 0 ? ICE[1] : hex('#020611'));
      else if (d < 6.4) p.set(x, y, ICE[5]);
      else if (d < 9.2) p.set(x, y, rng() < 0.75 ? SNOW[4] : SNOW[3]);
      else if (d < 10.4 && rng() < 0.45) p.set(x, y, SNOW[3]);
    }
  }
  p.set(9, 9, ICE[4]);
  p.set(10, 8, ICE[4]);
  return p;
}

/** Baustrahler auf dem Stativ: die Grabung hat sie stehen lassen – und sie brennen noch. */
function strahler(): Pix {
  const p = new Pix(18, 40);
  p.line(9, 12, 2, 39, STEEL[2]);
  p.line(9, 12, 16, 39, STEEL[2]);
  p.line(9, 12, 9, 37, STEEL[3]);
  p.rect(8, 8, 3, 6, STEEL[3]);
  // der Lampenkopf
  p.rect(3, 1, 13, 8, STEEL[2]);
  p.rect(3, 1, 13, 1, STEEL[4]);
  p.rect(4, 2, 11, 6, emi('#fff1c4'));
  p.rect(4, 2, 11, 1, WARM);
  p.rect(4, 7, 11, 1, WARM_LO);
  p.rect(9, 2, 1, 6, WARM);
  // das Kabel
  p.line(10, 14, 14, 26, COAL);
  p.line(14, 26, 12, 39, COAL);
  p.outline(OUT);
  return p;
}

/** Parabolspiegel der Funkstation: vereist, aber er lauscht noch. */
function schuessel(): Pix {
  const p = new Pix(28, 30);
  p.rect(13, 16, 3, 14, STEEL[2]);
  p.rect(13, 16, 1, 14, STEEL[3]);
  p.rect(10, 28, 9, 2, STEEL[1]);
  // die Schale, schräg nach oben gerichtet
  p.ball(13, 11, 11, 9, [STEEL[2], STEEL[3], STEEL[4], STEEL[4], STEEL[5]], 0.5);
  p.disc(15, 10, 7.5, 6, STEEL[3]);
  p.disc(16, 9.5, 5, 4, STEEL[2]);
  // Speisearm mit Empfänger
  p.line(8, 17, 23, 3, STEEL[1]);
  p.line(20, 14, 23, 3, STEEL[1]);
  p.rect(22, 1, 4, 4, STEEL[1]);
  p.set(24, 2, emi('#ff3b30'));
  dust(p, 21, 0.75);
  p.outline(OUT);
  return p;
}

/** Schalenkreuz der Wetterstation: dreht sich im Wind. */
function windrad(frame: number): Pix {
  const p = new Pix(18, 24);
  p.rect(8, 6, 2, 18, STEEL[2]);
  p.rect(8, 6, 1, 18, STEEL[3]);
  p.rect(6, 22, 6, 2, STEEL[1]);
  // Windfahne darunter
  p.rect(4, 12, 10, 1, STEEL[3]);
  p.rect(2, 10, 3, 5, RED[3]);
  for (let k = 0; k < 3; k++) {
    const a = (frame / 4) * ((Math.PI * 2) / 3) + (k * Math.PI * 2) / 3;
    const x = 8.5 + Math.cos(a) * 7,
      depth = Math.sin(a);
    p.line(8, 4, Math.round(x), 4, STEEL[depth > 0 ? 4 : 2]);
    p.rect(Math.round(x) - 1, 3, 3, 3, depth > 0 ? STEEL[5] : STEEL[3]);
    p.set(Math.round(x), 4, depth > 0 ? STEEL[3] : STEEL[1]);
  }
  p.rect(8, 3, 2, 3, STEEL[4]);
  p.outline(OUT);
  return p;
}

/** Rettungsring an der Bordwand. */
function boje(): Pix {
  const p = new Pix(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 7.4 || d < 3.6) continue;
      const q = Math.abs(x - 7.5) < 2.2 || Math.abs(y - 7.5) < 2.2;
      p.set(x, y, q ? (d > 6.3 ? SNOW[3] : SNOW[4]) : d > 6.3 ? RED[2] : RED[4]);
    }
  }
  p.outline(OUT);
  return p;
}

/** Aluleiter, an die Eiswand gelehnt und festgefroren. */
function leiter(): Pix {
  const p = new Pix(16, 80);
  for (let y = 0; y < 80; y++) {
    p.set(2, y, STEEL[4]);
    p.set(3, y, STEEL[2]);
    p.set(12, y, STEEL[4]);
    p.set(13, y, STEEL[2]);
  }
  for (let y = 5; y < 80; y += 9) {
    p.rect(3, y, 10, 2, STEEL[3]);
    p.rect(3, y, 10, 1, y % 2 ? SNOW[4] : STEEL[5]);
  }
  // Eis hängt an den Sprossen
  const rng = mulberry32(17);
  for (let y = 7; y < 80; y += 9) {
    for (let x = 4; x < 12; x++) if (rng() < 0.3) for (let j = 0; j < 1 + Math.floor(rng() * 4); j++) p.set(x, y + j, ICE[5]);
  }
  return p;
}

/** Kletterseil, das noch im Haken hängt. */
function seil(): Pix {
  const p = new Pix(8, 72);
  p.rect(2, 0, 4, 3, STEEL[3]);
  p.rect(3, 1, 2, 1, COAL);
  for (let y = 3; y < 66; y++) {
    const x = 3 + Math.round(Math.sin(y * 0.16) * 1.1);
    p.set(x, y, y % 4 < 2 ? RED[4] : SNOW[4]);
    p.set(x + 1, y, y % 4 < 2 ? RED[2] : SNOW[2]);
  }
  // Knoten und ausgefranstes Ende
  p.rect(2, 40, 4, 3, RED[3]);
  p.rect(2, 64, 4, 3, RED[3]);
  for (const x of [1, 3, 5]) p.line(x + 1, 67, x, 71, RED[4]);
  return p;
}

// ---------------------------------------------------------------- Eis

/** Eiszapfen, die von einer Decke oder Kante hängen. */
function zapfen(seed: number, w: number, h: number): Pix {
  const p = new Pix(w, h);
  const rng = mulberry32(seed);
  p.rect(0, 0, w, 2, SNOW[4]);
  for (let x = 0; x < w; x++) if (rng() < 0.5) p.set(x, 2, SNOW[3]);
  let x = 1;
  while (x < w - 2) {
    const hw = 1 + Math.floor(rng() * 2.4);
    const len = Math.round((0.35 + rng() * 0.65) * (h - 3));
    for (let y = 0; y < len; y++) {
      const t = y / len;
      const half = Math.max(0, Math.round(hw * (1 - t) - 0.3));
      for (let i = -half; i <= half; i++) p.set(x + hw + i, 2 + y, i < 0 ? ICE[5] : i === 0 ? ICE[4] : ICE[3]);
    }
    p.set(x + hw, 2 + len, SNOW[4]);
    x += hw * 2 + 1 + Math.floor(rng() * 2);
  }
  p.outline(hex('#0a1c33'));
  return p;
}

/** Eisstacheln, die aus dem Boden wachsen – kalt und stumm, anders als die leuchtenden Kristalle. */
function stalag(seed: number): Pix {
  const p = new Pix(22, 30);
  const rng = mulberry32(seed);
  const n = 3 + Math.floor(rng() * 2);
  for (let k = 0; k < n; k++) {
    const fx = 4 + (k / (n - 1)) * 14 + (rng() - 0.5) * 2;
    const tx = fx + (rng() - 0.5) * 5;
    const ty = 2 + Math.floor(rng() * 14);
    const hw = 1.6 + rng() * 1.6;
    for (let y = ty; y < 30; y++) {
      const t = (y - ty) / (29 - ty);
      const mx = tx + (fx - tx) * t;
      const half = 0.4 + hw * Math.min(1, t * 1.5);
      for (let x = Math.ceil(mx - half); x <= Math.floor(mx + half); x++) {
        const nx = (x - mx) / half;
        p.set(x, y, nx < -0.35 ? ICE[5] : nx < 0.3 ? ICE[4] : ICE[2]);
      }
    }
    p.set(Math.round(tx), ty, SNOW[4]);
  }
  p.outline(hex('#0a1c33'));
  for (let x = 2; x < 20; x++) if (x % 4 !== 1) p.set(x, 29, SNOW[4]);
  return p;
}

/** Rippenbogen eines Wals: ragt aus dem Schnee am Ufer, höher als ein Mann. */
function rippen(): Pix {
  const p = new Pix(64, 66);
  for (const side of [-1, 1]) {
    let px = 0,
      py = 0;
    for (let s = 0; s <= 26; s++) {
      const t = s / 26;
      const a = t * 1.48;
      const x = 32 + side * (27 * Math.cos(a) - 2 * t),
        y = 64 - 60 * Math.sin(a);
      if (s > 0) p.capsule(px, py, x, y, 3.3 - 1.9 * t, 3.3 - 1.9 * t, BONE, 0.5);
      px = x;
      py = y;
    }
  }
  // Risse und Flechten im alten Bein
  const rng = mulberry32(44);
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(rng() * 64),
      y = Math.floor(rng() * 60);
    if (p.has(x, y) && p.has(x + 1, y)) p.set(x, y, BONE[1]);
  }
  dust(p, 45, 0.55);
  p.outline(OUT);
  for (const cx of [4.5, 59.5]) {
    for (let x = -5; x <= 5; x++) {
      const top = 65 - Math.round(3.5 * Math.cos((x / 5) * 1.5));
      for (let y = top; y < 66; y++) p.set(Math.round(cx + x), y, y === top ? SNOW[4] : SNOW[3]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Schilder

/** Blechschild mit Aufschrift. */
function plate(text: string, fg: Col, bg: Col, border: Col, pad = 3): Pix {
  const w = text.length * 6 - 1 + pad * 2 + 2,
    h = 7 + pad * 2;
  const p = new Pix(w, h);
  p.rect(0, 0, w, h, border);
  p.rect(1, 1, w - 2, h - 2, bg);
  write(p, text, pad + 1, pad, fg);
  // Nieten, Rost und Reif
  for (const [x, y] of [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
  ]) {
    p.set(x, y, STEEL[4]);
  }
  const rng = mulberry32(text.length * 13 + w);
  for (let x = 1; x < w - 1; x++) if (rng() < 0.5) p.set(x, 0, SNOW[4]);
  for (let i = 0; i < w / 5; i++) p.set(1 + Math.floor(rng() * (w - 2)), 1 + Math.floor(rng() * (h - 2)), bg);
  return p;
}

/** Schriftzug ohne Schild: mit der Schablone aufgespritzt, halb abgeblättert. */
function stencil(text: string, c: Col, seed: number, wear = 0.14): Pix {
  const p = new Pix(text.length * 6 - 1, 7);
  write(p, text, 0, 0, c);
  const rng = mulberry32(seed);
  for (let y = 0; y < 7; y++) for (let x = 0; x < p.w; x++) if (rng() < wear) p.erase(x, y);
  return p;
}

/** Warnschild: schwarzes Zeichen auf Gelb. kind 0 = Ausrufezeichen, 1 = Schädel. */
function warn(kind: number): Pix {
  const p = new Pix(17, 16);
  const Y = hex('#e8b830'),
    YD = hex('#a8741c');
  for (let y = 0; y < 15; y++) {
    const hw = (y / 14) * 8;
    for (let x = Math.round(8 - hw); x <= Math.round(8 + hw); x++) p.set(x, y, y === 14 || Math.abs(x - 8) > hw - 1.2 ? COAL : (x + y) % 9 === 0 ? YD : Y);
  }
  if (kind === 0) {
    p.rect(8, 5, 1, 5, COAL);
    p.set(8, 11, COAL);
    p.set(8, 12, COAL);
  } else {
    p.rect(6, 6, 5, 4, COAL);
    p.rect(7, 10, 3, 2, COAL);
    p.set(7, 7, Y);
    p.set(9, 7, Y);
    p.set(8, 11, Y);
  }
  p.rect(2, 15, 13, 1, SNOW[4]);
  return p;
}

// ---------------------------------------------------------------- das Auge im Eis

/**
 * Was die Station in der Gruft freigelegt hat: ein Auge, groß wie ein Tor, eingefroren in der Wand.
 * stage 0 = geschlossen, 1 = einen Spalt offen, 2 = es sieht dich an. `blood` = unter dem Blutmond.
 */
function auge(stage: number, blood: boolean): Pix {
  const W = 96,
    H = 64;
  const p = new Pix(W, H);
  const rng = mulberry32(601);
  const deep = ramp('#02060f', '#061226', '#0a1f3c', '#103058', '#184676');
  const lid = ramp('#070b16', '#0f1626', '#1a2438', '#27344c', '#384863');
  const lo = blood ? emi('#8a1420') : emi('#1f8fc9'),
    mid = blood ? emi('#ff3b4a') : emi('#5fe6ff'),
    hi = blood ? emi('#ffc0a8') : emi('#e2fdff');
  const cx = 47.5,
    cy = 31.5;
  // wie weit die Lider offen stehen
  const open = stage === 0 ? 0 : stage === 1 ? 5.5 : 14.5;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (x - cx) / 46,
        ny = (y - cy) / 30;
      const d = nx * nx + ny * ny + (rng() - 0.5) * 0.07;
      // das Fenster im Eis: zum Rand hin franst es aus
      if (d > 1) continue;
      if (d > 0.86 && (x + y) % 2 === 0) continue;
      // die Mandelform des Auges
      const almond = 1 - (nx * 1.12) ** 2;
      const gap = almond > 0 ? open * almond ** 0.7 : -1;
      const dy = y - cy;
      if (gap > 0 && Math.abs(dy) < gap) {
        // Augapfel: Iris mit senkrechtem Spalt
        const r = Math.hypot((x - cx) * 0.86, dy);
        if (Math.abs(x - cx) < 1.6 + (1 - Math.abs(dy) / 15) * (stage === 2 ? 1.4 : 0.6) && Math.abs(dy) < 13) p.set(x, y, hex('#01030a'));
        else if (r < 14.5) {
          const ray = Math.sin(Math.atan2(dy, x - cx) * 14) > 0.2;
          p.set(x, y, r < 5 ? hi : r > 12.5 ? lo : ray ? mid : r < 9 ? mid : lo);
        } else p.set(x, y, r < 17 ? deep[0] : (x * 3 + y) % 7 === 0 ? deep[3] : deep[2]);
        continue;
      }
      // Lider: schuppige Haut, zur Lidkante hin dunkler
      const edge = gap > 0 ? Math.abs(dy) - gap : Math.abs(dy);
      const sx = Math.floor((x + (Math.floor(y / 5) & 1) * 4) / 8),
        sy = Math.floor(y / 5);
      const lx = (x + (sy & 1) * 4) % 8,
        ly = y % 5;
      let i = 2 + ((sx * 3 + sy * 5) % 3 === 0 ? 1 : 0);
      if (ly === 4 || (ly === 3 && (lx === 0 || lx === 7))) i = 1;
      if (ly === 0 && lx > 1 && lx < 6) i++;
      if (edge < 1.4 && almond > 0) i = 0;
      else if (edge < 3 && almond > 0) i--;
      if (d > 0.62) i = Math.min(i, 2);
      p.set(x, y, lid[clamp(i, 0, 4)]);
    }
  }
  // die Lidkante glimmt – auch geschlossen ahnt man, was dahinter liegt
  for (let x = 8; x < W - 8; x++) {
    const nx = (x - cx) / 46;
    const almond = 1 - (nx * 1.12) ** 2;
    if (almond <= 0) continue;
    const gap = open * almond ** 0.7;
    if (stage === 0) {
      if (x % 3 !== 0) p.set(x, Math.round(cy + almond * 2.5), x % 5 === 0 ? mid : lo);
    } else {
      p.set(x, Math.round(cy - gap), lo);
      p.set(x, Math.round(cy + gap), lo);
    }
  }
  // Risse im Eis davor, Reif an den Rändern
  const crack = mulberry32(602);
  for (let k = 0; k < 7; k++) {
    let x = 10 + crack() * 76,
      y = crack() < 0.5 ? 4 + crack() * 12 : 46 + crack() * 12;
    let a = crack() * 6.283;
    for (let s = 0; s < 16 + crack() * 16; s++) {
      if (p.has(Math.round(x), Math.round(y))) p.set(Math.round(x), Math.round(y), s % 4 === 0 ? ICE[5] : ICE[3]);
      a += (crack() - 0.5) * 0.9;
      x += Math.cos(a);
      y += Math.sin(a) * 0.7;
    }
  }
  return p;
}

// ---------------------------------------------------------------- Pinguine

/**
 * Adeliepinguin, von der Seite. pose: 0 = steht, 1/2 = watschelt, 3 = ruft (Kopf hoch, Flügel ab),
 * 4 = rutscht auf dem Bauch.
 */
function pinguin(pose: number): Pix {
  const black = ramp('#05070d', '#0f1422', '#1c2438', '#2e3a55');
  const belly = [SNOW[2], SNOW[3], SNOW[4], SNOW[4]];
  const beak = hex('#f08a24'),
    foot = hex('#e0702a');
  if (pose === 4) {
    const p = new Pix(24, 12);
    p.capsule(6, 6, 17, 6.5, 4.4, 3.6, black);
    p.capsule(7, 8, 16, 8.5, 2.6, 2, belly);
    p.ball(19, 5, 3, 2.8, black);
    p.set(20, 4, SNOW[4]);
    p.set(20, 5, COAL);
    p.rect(22, 5, 2, 1, beak);
    p.line(10, 4, 4, 2, black[1]);
    p.rect(1, 6, 3, 1, foot);
    p.rect(1, 8, 3, 1, foot);
    p.outline(OUT);
    return p;
  }
  const p = new Pix(16, 21);
  const lean = pose === 1 ? -0.7 : pose === 2 ? 0.7 : 0;
  const up = pose === 3 ? 1 : 0;
  p.capsule(8 + lean, 8 - up, 8 - lean * 0.4, 15, 3.6, 4.6, black);
  p.capsule(9 + lean * 0.6, 9 - up, 9, 15.5, 2.3, 3.4, belly);
  p.ball(8.5 + lean, 4 - up, 3.2, 3.1, black);
  // weißer Ring ums Auge, Schnabel
  p.set(10 + Math.round(lean), 3 - up, SNOW[4]);
  p.set(10 + Math.round(lean), 4 - up, COAL);
  if (pose === 3) {
    p.rect(12, 1, 1, 1, beak);
    p.rect(11, 2, 2, 1, beak);
    p.set(13, 0, beak);
  } else p.rect(12 + Math.round(lean), 4, 2, 1, beak);
  // Flügel: angelegt – oder abgespreizt, wenn er ruft
  if (pose === 3) {
    p.line(5, 9, 1, 6, black[2]);
    p.line(5, 10, 1, 7, black[1]);
    p.line(12, 9, 15, 6, black[2]);
  } else {
    p.line(5 + Math.round(lean), 9, 4, 14, black[2]);
    p.line(6 + Math.round(lean), 9, 5, 14, black[1]);
  }
  // Füße: im Watschelgang abwechselnd vorn
  const fa = pose === 1 ? 1 : 0,
    fb = pose === 2 ? 1 : 0;
  p.rect(5 + fa * 2, 19 - fa, 4, 1, foot);
  p.rect(9 + fb * 2, 19 - fb, 4, 1, foot);
  p.outline(OUT);
  return p;
}

/** Abdruck einer Stiefelsohle im Schnee. */
function tritt(): Pix {
  // quadratisch, weil Flecken am Boden Quadrate sind: der Abdruck steht in der Mitte, die Spitze oben
  const p = new Pix(9, 9);
  const c = hex('#ffffff');
  p.rect(3, 0, 3, 5, c);
  p.rect(2, 1, 5, 3, c);
  p.rect(3, 6, 3, 3, c);
  p.set(3, 2, hex('#b0b0b0'));
  p.set(5, 2, hex('#b0b0b0'));
  return p;
}

export function frostSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  for (let f = 0; f < 3; f++) {
    s['wimpel' + f] = wimpel(f);
    s['fahne' + f] = fahne(f);
  }
  s.weiser_s = wegweiser(false);
  s.weiser_n = wegweiser(true);
  s.schneemann = schneemann();
  s.schlitten = schlitten();
  s.ski = ski();
  s.zelt = zelt();
  s.grab = grab();
  s.angel = angel();
  s.loch = loch();
  s.strahler = strahler();
  s.schuessel = schuessel();
  for (let f = 0; f < 4; f++) s['windrad' + f] = windrad(f);
  s.boje = boje();
  s.leiter = leiter();
  s.seil = seil();
  s.zapfen0 = zapfen(211, 30, 16);
  s.zapfen1 = zapfen(212, 30, 26);
  s.zapfen2 = zapfen(213, 22, 36);
  s.stalag0 = stalag(221);
  s.stalag1 = stalag(222);
  s.rippen = rippen();
  s.schild_fw = plate('FROSTWARTE', hex('#ecf5ff'), hex('#132446'), hex('#b53d28'));
  s.schild_funk = plate('FUNK', hex('#ecf5ff'), hex('#132446'), hex('#6a82a0'), 2);
  s.schild_depot = plate('DEPOT', hex('#0b0d14'), hex('#e8b830'), hex('#0b0d14'), 2);
  s.schild_grabung = plate('GRABUNG', hex('#0b0d14'), hex('#e8b830'), hex('#b53d28'), 2);
  s.schild_ship = stencil('SÜDLICHT', hex('#ecf5ff'), 81);
  s.schild_nr = stencil('FW-07', hex('#ecf5ff'), 82, 0.2);
  s.warn0 = warn(0);
  s.warn1 = warn(1);
  for (let k = 0; k < 3; k++) {
    s['auge' + k] = auge(k, false);
    s[`auge${k}r`] = auge(k, true);
  }
  for (let k = 0; k < 5; k++) s['ping' + k] = pinguin(k);
  s.tritt = tritt();
  return s;
}
