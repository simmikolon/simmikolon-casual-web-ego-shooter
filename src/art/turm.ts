// Turmsturm: die Kugeln der Bande, die Schiebetür von Aufzug und Treppenhaus und die Kulisse der Etagen. (Die Männer
// selbst: figur.ts, schlaeger.ts, schuetze.ts, brecher.ts.) Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { bahnhofSprites } from './bahnhof';
import { erdgeschossSprites } from './erdgeschoss';
import { forumSprites } from './forum';
import { grandhotelSprites } from './grandhotel';
import { neonSprites } from './neon';
import { kontorSprites } from './kontor';
import { verwaltungSprites } from './verwaltung';

const OUT = hex('#07080c');
const SKIN = ramp('#5a3626', '#8a5a40', '#b9805c', '#dba882');
const BLACK = ramp('#07080b', '#12141a', '#1e222b', '#2d323e', '#414857');
const STEEL = ramp('#10131a', '#1f242e', '#343b48', '#4e5868', '#717d8d', '#9da8b6');
const BAR = ramp('#2a3038', '#56606c', '#8d99a6', '#c9d2da');
const WOOD = ramp('#2e170d', '#472313', '#63351c', '#82492a');
/** Kapuzenpulli des Schlägers, Panzerung des Brechers */
const MAROON = ramp('#1c080b', '#340e12', '#52171c', '#742428', '#963a38');
const ARMOR = ramp('#0e141d', '#1a2634', '#2a3b50', '#3f566f', '#5b7791', '#84a0b8');
const DENIM = ramp('#0b101c', '#141d30', '#1f2c47', '#2c3d60');
const GREY = ramp('#0e1014', '#1b1e25', '#2b2f39', '#3e4350');
/** Was leuchtet: Augen im Sehschlitz, Visier, Mündungsfeuer */
const EYE = emi('#f0f0e8');
const VISOR = [emi('#8a1410'), emi('#ff3b30'), emi('#ffb0a0')];
const FLASH = [emi('#ff7a18'), emi('#ffc24a'), emi('#fff4c0')];
const HAZ = hex('#e0a020');
const LEAF = ramp('#0b2414', '#14401f', '#1f602c', '#2f8a3c', '#52b356');

/** Eine Kugel im Flug: ein Funke mit hellem Kern. */
function bullet(frame: number): Pix {
  const p = new Pix(8, 8);
  p.disc(4, 4, frame ? 3.2 : 2.7, frame ? 3.2 : 2.7, FLASH[0]);
  p.disc(4, 4, 2, 2, FLASH[1]);
  p.disc(4, 4, 1.1, 1.1, FLASH[2]);
  return p;
}

// ---------------------------------------------------------------- Türen und Kulisse

/**
 * Türflügel von Aufzug und Treppenhaus, eine Zelle breit, eineinviertel hoch: gebürsteter Stahl mit Trittblech. Die
 * Kante bei x = 31 ist die Fuge zur anderen Hälfte (das Spiel spiegelt den zweiten Flügel).
 */
function slideDoor(): Pix {
  const p = new Pix(32, 40);
  const rng = mulberry32(4401);
  for (let y = 0; y < 40; y++) {
    let tone = 3;
    for (let x = 0; x < 32; x++) {
      if (rng() < 0.08) tone = 2 + Math.floor(rng() * 3);
      p.set(x, y, STEEL[tone]);
    }
  }
  // Rahmen: Zarge links, die Fuge rechts
  p.rect(0, 0, 2, 40, STEEL[1]);
  p.rect(2, 0, 1, 40, STEEL[5]);
  p.rect(30, 0, 1, 40, STEEL[5]);
  p.rect(31, 0, 1, 40, OUT);
  p.rect(0, 0, 32, 1, STEEL[5]);
  p.rect(0, 1, 32, 1, STEEL[1]);
  // Sichtfenster aus Drahtglas
  p.rect(18, 6, 9, 12, STEEL[0]);
  p.rect(19, 7, 7, 10, hex('#16303f'));
  for (let y = 8; y < 17; y += 3) p.rect(19, y, 7, 1, hex('#214457'));
  for (let x = 21; x < 26; x += 3) p.rect(x, 7, 1, 10, hex('#214457'));
  // Trittblech
  p.rect(3, 31, 27, 8, STEEL[2]);
  p.rect(3, 31, 27, 1, STEEL[5]);
  for (let y = 33; y < 38; y += 2) for (let x = 4 + ((y >> 1) & 1); x < 29; x += 3) p.set(x, y, STEEL[4]);
  p.rect(0, 39, 32, 1, OUT);
  return p;
}

/** Leuchtfeld auf der Türfuge: weiß – das Spiel färbt es (rot = verriegelt, grün = frei) und lässt es glühen. */
function doorLamp(): Pix {
  const p = new Pix(16, 16);
  const W = emi('#ffffff');
  p.stamp(0, 0, ['................', '................', '................', '................', '....XXXXXXXX....', '...XXXXXXXXXX...', '...XX......XX...', '...XX.XXXX.XX...', '...XX.XXXX.XX...', '...XX......XX...', '...XXXXXXXXXX...', '....XXXXXXXX....', '................', '................', '................', '................'], { X: W });
  return p;
}

/** Zimmerpflanze: ein Büschel langer Blätter, wie es in jedem Büro vor sich hin wächst. */
function plant(): Pix {
  const p = new Pix(24, 28);
  const fan: [number, number, number][] = [
    [-9, 8, 2],
    [-6, 3, 3],
    [-3, 0, 4],
    [0, 1, 3],
    [3, 0, 4],
    [6, 4, 3],
    [9, 9, 2],
    [-10, 15, 1],
    [10, 16, 1],
  ];
  for (const [dx, ty, tone] of fan) {
    const x1 = 12 + dx,
      mx = 12 + dx * 0.5;
    for (let o = -1; o <= 1; o++) {
      p.line(12 + o, 27, mx + o, (27 + ty) / 2, LEAF[Math.max(0, tone - 1)]);
      p.line(mx + o, (27 + ty) / 2, x1, ty, LEAF[tone]);
    }
    p.set(x1, ty, LEAF[4]);
  }
  p.outline(OUT);
  return p;
}

/** Bildschirm auf dem Schreibtisch: er läuft noch – Zeilen, die niemand mehr liest. */
function monitor(frame: number): Pix {
  const p = new Pix(16, 14);
  p.rect(1, 0, 14, 10, STEEL[1]);
  p.rect(2, 1, 12, 8, emi('#0a2440'));
  for (let y = 2; y < 8; y += 2) p.rect(3, y, 4 + ((y * 3 + frame * 5) % 7), 1, emi(y === 4 ? '#9fd8ff' : '#3f8fd0'));
  p.set(12, 7 - frame, emi('#d8fdff'));
  p.rect(7, 10, 2, 2, STEEL[2]);
  p.rect(4, 12, 8, 2, STEEL[3]);
  p.outline(OUT);
  return p;
}

/** Schreibtischlampe: der Schirm leuchtet warm. */
function deskLamp(): Pix {
  const p = new Pix(12, 14);
  p.rect(3, 12, 6, 2, STEEL[3]);
  p.line(6, 12, 4, 6, STEEL[4]);
  p.line(4, 6, 8, 3, STEEL[4]);
  p.tri(5, 5, 12, 5, 8.5, 0, hex('#2c5a3a'));
  p.rect(6, 5, 6, 1, emi('#ffe9b0'));
  p.rect(7, 6, 4, 1, emi('#ffc24a'));
  p.outline(OUT);
  return p;
}

/** Wasserspender: die blaue Flasche auf ihrem Sockel. */
function cooler(): Pix {
  const p = new Pix(12, 28);
  p.ball(6, 6, 4.4, 5.6, ramp('#1a4a78', '#2f78b8', '#63aee6', '#b6e0ff'));
  p.rect(4, 11, 4, 2, hex('#2f78b8'));
  p.rect(1, 13, 10, 14, hex('#c9d0db'));
  p.rect(1, 13, 10, 1, hex('#f0f3f7'));
  p.rect(9, 13, 2, 14, hex('#8a94a6'));
  p.rect(3, 16, 6, 4, hex('#39404e'));
  p.set(4, 18, emi('#4df3ff'));
  p.set(7, 18, emi('#ff3b30'));
  p.rect(1, 27, 10, 1, OUT);
  p.outline(OUT);
  return p;
}

/** Feuerlöscher an der Wand. */
function extinguisher(): Pix {
  const p = new Pix(8, 16);
  p.capsule(4, 6, 4, 13, 2.6, 2.6, ramp('#5a0c0c', '#96181a', '#d42a26', '#ff6a5a'));
  p.rect(3, 1, 2, 3, STEEL[4]);
  p.rect(1, 1, 3, 1, STEEL[1]);
  p.line(5, 2, 7, 6, STEEL[0]);
  p.rect(2, 8, 4, 2, hex('#e6e2d6'));
  p.outline(OUT);
  return p;
}

/** Papier, das auf dem Boden liegt: wer hier durchgekommen ist, hatte es eilig. */
function papers(seed: number): Pix {
  const p = new Pix(16, 16);
  const rng = mulberry32(seed);
  for (let k = 0; k < 4; k++) {
    const x = 1 + Math.floor(rng() * 9),
      y = 1 + Math.floor(rng() * 9);
    const w = 4 + Math.floor(rng() * 2),
      h = 5 + Math.floor(rng() * 2);
    p.rect(x, y, w, h, k & 1 ? hex('#d9d5c8') : hex('#f0ede2'));
    for (let l = 1; l < h - 1; l += 2) p.rect(x + 1, y + l, w - 2, 1, hex('#8a94a6'));
  }
  return p;
}

/** Der Pfeil über dem Aufzug, sobald er frei ist: weiß – das Spiel färbt ihn. */
function upArrow(frame: number): Pix {
  const p = new Pix(16, 16);
  const W = emi('#ffffff');
  const o = frame ? 1 : 0;
  for (let k = 0; k < 6; k++) p.rect(8 - k - 1, 2 + k - o, 2 * k + 2, 1, W);
  p.rect(6, 8 - o, 4, 6, W);
  return p;
}

export function turmSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.kugel0 = bullet(0);
  s.kugel1 = bullet(1);
  s.twdoor = slideDoor();
  s.twdoorlamp = doorLamp();
  s.twplant = plant();
  s.twmonitor0 = monitor(0);
  s.twmonitor1 = monitor(1);
  s.twlampe = deskLamp();
  s.twwasser = cooler();
  s.twloescher = extinguisher();
  s.twpapier0 = papers(4411);
  s.twpapier1 = papers(4412);
  s.twpfeil0 = upArrow(0);
  s.twpfeil1 = upArrow(1);
  Object.assign(s, verwaltungSprites(), forumSprites(), erdgeschossSprites(), kontorSprites(), grandhotelSprites(), bahnhofSprites(), neonSprites());
  return s;
}
