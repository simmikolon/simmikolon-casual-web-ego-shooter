// Alle Sprites des Spiels: Monster, Pickups, Effekte, HUD-Symbole.
// Jede Figur wird aus schattierten Grundformen plus handgesetzten Pixeln gebaut.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, lerp, mulberry32 } from '../core/util';
import { TORCH_COLORS } from './deko/feuer';
import { hellSprites } from './hell';
import { klammSprites } from './klamm';
import { grauenSprites } from './grauen';

const OUT = hex('#0a0612');
const DARKMOUTH = hex('#1a0514');
const WHITE = hex('#ffffff');

const R = {
  bone: ramp('#2d2438', '#5b4d63', '#9a8c8f', '#d1c4ae', '#f2ead3'),
  metal: ramp('#0d0f1a', '#1f2738', '#3a4a63', '#6a82a0', '#a9c4d6', '#e6f6ff'),
  eye: ramp('#5d7d86', '#a9cfc6', '#e8fff2', '#ffffff'),
  imp: ramp('#17142a', '#2e2850', '#4d4480', '#7468ad', '#a59bd6'),
  sack: ramp('#2e1c0e', '#553318', '#80502a', '#aa733f'),
};

const E = {
  yellow: emi('#ffe94d'),
  magenta: emi('#ff3df0'),
  lime: emi('#a8ff3d'),
  orange: emi('#ff9a2e'),
  white: emi('#ffffff'),
  gold: emi('#ffd23f'),
};

// ---------------------------------------------------------------- Monster

/**
 * Langfinger: ein kleiner Dieb mit Maske und prallem Sack. Greift nicht an – er rennt.
 */
function thief(phase: number): Pix {
  const p = new Pix(24, 24);
  const m = R.imp,
    sk = R.sack,
    cx = 10;
  const bob = phase;

  // der Sack über der Schulter, obenauf blinkt Gold
  p.ball(17, 10 - bob, 5.6, 6, sk, 0.5);
  p.rect(13, 5 - bob, 6, 1, sk[0]);
  p.set(15, 4 - bob, E.gold);
  p.set(17, 3 - bob, E.gold);
  p.set(18, 4 - bob, E.yellow);
  p.set(16, 3 - bob, phase ? E.white : E.gold);
  p.set(14, 3 - bob, E.gold);
  p.set(19, 3 - bob, phase ? E.gold : E.white);
  // Flicken
  p.rect(18, 11 - bob, 3, 3, sk[1]);
  p.set(19, 12 - bob, sk[3]);

  // Beine: rennen
  for (const sx of [-1, 1]) {
    const fwd = (sx < 0 ? phase : 1 - phase) ? 1 : 0;
    p.capsule(cx + sx * 2.5, 17, cx + sx * (3 + fwd), 21 - fwd, 1.7, 1.4, m.slice(0, 3));
    p.rect(cx + sx * (3 + fwd) - 2, 22 - fwd, 4, 1, m[1]);
  }

  // Rumpf, Arm am Sack
  p.ball(cx, 15 + bob * 0.5, 4.6, 4.2, m.slice(0, 4), 0.5);
  p.capsule(cx + 3, 13, 14, 9 - bob, 1.6, 1.4, m.slice(1, 4));
  p.capsule(cx - 4, 14, cx - 6.5, 17 + (phase ? -2 : 0), 1.5, 1.3, m.slice(1, 4));

  // Kopf mit Segelohren und langer Nase
  const hy = 8 + bob;
  for (const sx of [-1, 1]) p.tri(cx + sx * 3, hy - 1, cx + sx * 3, hy + 2, cx + sx * 8.5, hy - 3, m[2]);
  p.set(cx - 8, hy - 3, m[4]);
  p.ball(cx, hy, 4.6, 4.2, m, 0.3);
  // Maske
  p.rect(cx - 4, hy - 1, 8, 2, hex('#0c0a16'));
  p.set(cx - 3, hy - 1, E.yellow);
  p.set(cx + 1, hy - 1, E.yellow);
  p.set(cx - 2, hy, E.gold);
  p.set(cx + 2, hy, E.gold);
  // Nase und Grinsen
  p.rect(cx - 1, hy + 1, 2, 2, m[4]);
  p.set(cx - 1, hy + 3, m[3]);
  for (let x = -2; x <= 2; x++) p.set(cx + x, hy + 3 + (Math.abs(x) === 2 ? -1 : 0), x === 0 ? R.bone[4] : DARKMOUTH);

  p.outline(OUT);
  return p;
}

/** Symbole der Segen (9x9, werden in der Farbe des Segens eingefärbt). */
const PERK_ICONS: Record<string, string[]> = {
  // Blutstropfen
  vamp: ['....X....', '....X....', '...XXX...', '...XXX...', '..XXXXX..', '.XXXXXXX.', '.XX.XXXX.', '.XXXXXXX.', '..XXXXX..'],
  // Herz
  heart: ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'],
  // Sanduhr
  calm: ['XXXXXXXXX', '.X.....X.', '..X.X.X..', '...XXX...', '....X....', '...X.X...', '..X.X.X..', '.X.XXX.X.', 'XXXXXXXXX'],
  // Kern in der Fassung
  core: ['..XXXXX..', '.X.....X.', 'X..XXX..X', 'X.XXXXX.X', 'X.XXXXX.X', 'X.XXXXX.X', 'X..XXX..X', '.X.....X.', '..XXXXX..'],
  // Doppelpfeil
  swift: ['X...X....', 'XX..XX...', '.XX..XX..', '..XX..XX.', '...XX..XX', '..XX..XX.', '.XX..XX..', 'XX..XX...', 'X...X....'],
  // Wellen, die nachklingen
  echo: ['...XXX...', '.XX...XX.', '.X.....X.', 'X..XXX..X', 'X..X.X..X', 'X..XXX..X', '.X.....X.', '.XX...XX.', '...XXX...'],
  // Dornenstern
  thorn: ['....X....', 'X...X...X', '.X.XXX.X.', '..XXXXX..', 'XXXXXXXXX', '..XXXXX..', '.X.XXX.X.', 'X...X...X', '....X....'],
  // Patrone
  heavy: ['....X....', '...XXX...', '..XXXXX..', '..XXXXX..', '..XXXXX..', '..XXXXX..', '..XXXXX..', '.........', '..XXXXX..'],
  // Schild
  ward: ['XXXXXXXXX', 'XXXXXXXXX', 'XX.....XX', 'XX..X..XX', 'XX..X..XX', '.XX...XX.', '.XX...XX.', '..XXXXX..', '...XXX...'],
  // Juwel
  greed: ['....X....', '...XXX...', '..XX.XX..', '.XX.X.XX.', 'XX.XXX.XX', '.XX.X.XX.', '..XX.XX..', '...XXX...', '....X....'],
  // Feuervogel
  phoenix: ['X...X...X', 'XX..X..XX', 'XXX.X.XXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '..XXXXX..', '.XX.X.XX.', '....X....'],
  // Hufeisenmagnet
  magnet: ['.XXX.XXX.', '.XXX.XXX.', '.........', '.XXX.XXX.', '.XXX.XXX.', '.XXX.XXX.', '.XXXXXXX.', '..XXXXX..', '...XXX...'],
  // Flamme
  ember: ['....X....', '....XX...', '...XXX...', '..XXXX.X.', '..XXXXXX.', '.XXX.XXX.', '.XX...XX.', '.XX...XX.', '..XXXXX..'],
  // Mauerwerk
  skin: ['XXXX.XXXX', 'XXXX.XXXX', '.........', 'XX.XXX.XX', 'XX.XXX.XX', '.........', 'XXXX.XXXX', 'XXXX.XXXX', '.........'],
  // Truhe
  rob: ['.XXXXXXX.', 'XXXXXXXXX', 'XXXXXXXXX', '.........', 'XXXX.XXXX', 'XXX...XXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX'],
  // Eisstern
  chill: ['..X.X.X..', '...XXX...', 'X...X...X', '.X..X..X.', 'XXXXXXXXX', '.X..X..X.', 'X...X...X', '...XXX...', '..X.X.X..'],
  // zwei Winkel übereinander, davor ein Punkt: gleich noch einer
  double: ['....X....', '...XXX...', '..XX.XX..', '.XX...XX.', 'XX..X..XX', '...XXX...', '..XX.XX..', '.XX...XX.', 'XX.....XX'],
  // Widderkopf von vorn
  ram: ['.XX...XX.', 'X..X.X..X', 'X.XXXXX.X', 'X.X.X.X.X', '.XXXXXXX.', '...XXX...', '...XXX...', '...X.X...', '....X....'],
  // Aufschlag: Strahlen über dem Boden
  boom: ['....X....', '.X..X..X.', '..X.X.X..', '...XXX...', 'XX.XXX.XX', '..XXXXX..', '.........', 'XXXXXXXXX', '.X.X.X.X.'],
  // Steine, die einer nach dem anderen kippen
  domino: ['X..X.....', 'X..XX....', 'X...X..XX', 'X...XXXX.', 'X...XX...', 'X....X...', 'X....X...', 'X....XX..', 'XXXXXXXXX'],
  // eine Feder, die sich spannt
  flow: ['..XXXXX..', '.X.....X.', 'X..XXX..X', 'X.X...X.X', 'X.X.X.X.X', 'X..X..X.X', 'X.....X.X', '.XXXXX..X', '.......X.'],
  // Henkersbeil
  axe: ['.X...XX..', 'XX.XXXX..', 'XXXXXXXX.', 'XXXXXXXX.', 'XX.XXXX..', '.X...XX..', '.....XX..', '.....XX..', '.....XX..'],
  // ein Herz, und ringsum springt es über
  feast: ['X..X.X..X', '.........', '..XX.XX..', 'X.XXXXX.X', '..XXXXX..', 'X..XXX..X', '....X....', '.........', 'X..X.X..X'],
  // zwei Läufe, die sich treffen
  twin: ['...X.X...', '..XX.XX..', '..XX.XX..', '.XX...XX.', '.XX...XX.', 'XXX...XXX', 'XX.....XX', 'XXX...XXX', '.X.....X.'],
};

/** Male der Gezeichneten (9x9, schweben über dem Kopf und werden in der Farbe des Mals eingefärbt). */
const MARK_ICONS: Record<string, string[]> = {
  shield: PERK_ICONS.ward,
  // Doppelwinkel nach oben
  haste: ['....X....', '...XXX...', '..XX.XX..', '.XX...XX.', '....X....', '...XXX...', '..XX.XX..', '.XX...XX.', '.........'],
  // Schädel
  brood: ['..XXXXX..', '.XXXXXXX.', 'XX..X..XX', 'XX..X..XX', 'XXXXXXXXX', '.XXX.XXX.', '..XXXXX..', '..X.X.X..', '.........'],
  // Stern mit hohler Mitte
  hex: ['....X....', '...XXX...', '.X.XXX.X.', 'XXXX.XXXX', 'XXX...XXX', 'XXXX.XXXX', '.X.XXX.X.', '...XXX...', '....X....'],
};

/** Schild der Gezeichneten: kräftiger Rand, innen dünn schraffiert, oben links ein Glanzlicht. */
function bubble(): Pix {
  const p = new Pix(32, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const dx = (x + 0.5 - 16) / 15.5,
        dy = (y + 0.5 - 16) / 15.5;
      const d = Math.hypot(dx, dy);
      if (d > 1) continue;
      const rim = d > 0.87;
      const shine = Math.hypot(dx + 0.42, dy + 0.46) < 0.2;
      const hatch = d > 0.5 && (x + y) % 5 === 0;
      if (rim || shine || hatch) p.set(x, y, WHITE);
    }
  }
  return p;
}

function icon(rows: string[]): Pix {
  const p = new Pix(rows[0].length, rows.length);
  p.stamp(0, 0, rows, { X: WHITE });
  return p;
}

/** Klammer für drei Ampullen: Kappen unten, dazwischen zwei Bänder */
function clip(): Pix {
  const p = new Pix(11, 13);
  const [hell, mitte, dunkel] = ['#ffd98a', '#c98a34', '#6b4218'].map(hex);
  for (const y of [5, 10]) {
    p.rect(1, y, 9, 1, hell);
    p.rect(1, y + 1, 9, 1, mitte);
    p.rect(9, y, 1, 2, dunkel);
  }
  for (const x of [1, 4, 7]) p.rect(x, 12, 2, 1, dunkel);
  p.outline(OUT);
  return p;
}

/** Banner des Rottenführers: Wimpel mit Schwalbenschwanz an einer Stange, in zwei Lagen im Wind */
const BANNER: string[][] = [
  ['X........', 'XXXXXXXXX', 'XXXXXXXX.', 'XXXXXXX..', 'XXXXXXXX.', 'XXXXXXXXX', 'X........', 'X........', 'X........', 'X........', 'X........'],
  ['X........', 'XXXXXXX..', 'XXXXXXXXX', 'XXXXXXXX.', 'XXXXXXX..', 'XXXXXXXXX', 'X.....XX.', 'X........', 'X........', 'X........', 'X........'],
];

// ---------------------------------------------------------------- Objekte

/** Eine Kugel im Flug: ein Funke mit hellem Kern. */
function bullet(frame: number): Pix {
  const p = new Pix(8, 8);
  p.disc(4, 4, frame ? 3.2 : 2.7, frame ? 3.2 : 2.7, emi('#ff7a18'));
  p.disc(4, 4, 2, 2, emi('#ffc24a'));
  p.disc(4, 4, 1.1, 1.1, emi('#fff4c0'));
  return p;
}

function orb(frame: number, a: Col, b: Col): Pix {
  const p = new Pix(12, 12);
  const r = frame ? 4.6 : 3.9;
  p.disc(6, 6, r + 1, r + 1, a);
  p.disc(6, 6, r - 0.6, r - 0.6, b);
  p.disc(6, 6, r - 2.4, r - 2.4, E.white);
  if (frame) {
    p.set(1, 1, a);
    p.set(10, 9, a);
  } else {
    p.set(10, 2, a);
    p.set(1, 9, a);
  }
  return p;
}

function heart(): Pix {
  const p = new Pix(15, 13);
  const rows = [
    '..XXX...XXX..',
    '.XXXXX.XXXXX.',
    'XXXXXXXXXXXXX',
    'XXXXXXXXXXXXX',
    'XXXXXXXXXXXXX',
    '.XXXXXXXXXXX.',
    '..XXXXXXXXX..',
    '...XXXXXXX...',
    '....XXXXX....',
    '.....XXX.....',
    '......X......',
  ];
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < 13; x++) {
      if (rows[y][x] !== 'X') continue;
      const c = x + y > 15 ? emi('#c2143f') : x + y < 5 ? emi('#ff9db0') : emi('#ff3b5c');
      p.set(x + 1, y + 1, c);
    }
  }
  p.set(3, 3, E.white);
  p.set(4, 3, E.white);
  p.set(3, 4, E.white);
  p.outline(OUT);
  return p;
}

/** Overdrive-Pickup: Doppelpfeil nach oben. */
function over(): Pix {
  const p = new Pix(13, 15);
  const rows = [
    '.....X.....',
    '....XXX....',
    '...XXXXX...',
    '..XXX.XXX..',
    '.XXX...XXX.',
    '.XX..X..XX.',
    '....XXX....',
    '...XXXXX...',
    '..XXX.XXX..',
    '.XXX...XXX.',
    '.XX.....XX.',
  ];
  p.stamp(1, 2, rows, { X: E.yellow });
  p.set(6, 2, E.white);
  p.set(6, 3, E.white);
  p.set(6, 7, E.white);
  p.set(6, 8, E.white);
  p.outline(E.magenta);
  return p;
}

/** Schutzsiegel-Pickup: ein Schild aus blauem Glas mit hellem Kreuz. */
function ward(): Pix {
  const p = new Pix(13, 15);
  const rows = [
    'XXXXXXXXXXX',
    'XOOOOOOOOOX',
    'XOOOOWOOOOX',
    'XOOOOWOOOOX',
    'XOOWWWWWOOX',
    'XOOOOWOOOOX',
    'XOOOOWOOOOX',
    '.XOOOWOOOX.',
    '.XOOOOOOOX.',
    '..XOOOOOX..',
    '...XOOOX...',
    '....XOX....',
    '.....X.....',
  ];
  p.stamp(1, 1, rows, { X: emi('#6fb4ff'), O: emi('#12306b'), W: E.white });
  // Glanzlicht oben links
  p.set(2, 2, emi('#b9dcff'));
  p.set(3, 2, emi('#b9dcff'));
  p.set(2, 3, emi('#b9dcff'));
  p.outline(OUT);
  return p;
}

/** Raureif-Pickup: ein Eisstern mit sechs Armen, der funkelt (zwei Bilder). */
function frost(frame: number): Pix {
  const p = new Pix(15, 15);
  const ice = emi('#8fdcff'),
    pale = emi('#dff8ff');
  const c = 7;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 2;
    const dx = Math.cos(a),
      dy = Math.sin(a);
    p.line(c, c, c + dx * 6, c + dy * 6, ice);
    // Widerhaken an jedem Arm
    for (const side of [-1, 1]) {
      const b = a + side * 0.95;
      p.line(c + dx * 3.6, c + dy * 3.6, c + dx * 3.6 + Math.cos(b) * 2, c + dy * 3.6 + Math.sin(b) * 2, ice);
    }
  }
  p.disc(7.5, 7.5, 1.6, 1.6, pale);
  p.set(c, c, E.white);
  p.outline(OUT);
  // Funkeln an wechselnden Spitzen
  for (let k = frame; k < 6; k += 2) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 2;
    p.set(Math.round(c + Math.cos(a) * 6), Math.round(c + Math.sin(a) * 6), E.white);
  }
  return p;
}

/** Segen, der über dem Altar wartet: ein vierzackiger Stern, der atmet (zwei Bilder). */
function boon(frame: number): Pix {
  const p = new Pix(15, 15);
  const rim = emi('#c77dff'),
    mid = emi('#f0c8ff');
  const c = 7;
  const R = frame ? 6 : 5;
  for (let y = 0; y < 15; y++) {
    for (let x = 0; x < 15; x++) {
      // Astroide: schlank zu den Spitzen hin
      const v = Math.sqrt(Math.abs(x - c) / R) + Math.sqrt(Math.abs(y - c) / R);
      if (v <= 1.001) p.set(x, y, v < 0.5 ? E.white : v < 0.85 ? mid : rim);
    }
  }
  p.outline(OUT);
  // kurze schräge Strahlen
  const d = frame ? 4 : 3;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    p.set(c + sx * d, c + sy * d, mid);
  }
  return p;
}

/** Farben der Munitionskerne: [Rand, Symbol, dunkles Inneres] */
const CORE_COLORS: Record<string, [string, string, string]> = {
  split: ['#ff3df0', '#ffb8fb', '#2a0630'],
  arc: ['#2fd6ff', '#c8faff', '#06202e'],
  burn: ['#ff7a1e', '#ffd166', '#2e1006'],
  blast: ['#ffe14d', '#ffc83a', '#302406'],
  saw: ['#ff3a44', '#ffc2c6', '#30060a'],
  plasma: ['#ff5be6', '#ffd2f8', '#300628'],
  lead: ['#9be83a', '#efffc4', '#142a06'],
};

/** Liegt (dx, dy) auf einem Sägeblatt mit Radius r und n schrägen Zähnen der Höhe `tooth`? */
const onSaw = (dx: number, dy: number, r: number, n: number, rot: number, tooth: number): boolean => {
  const a = ((Math.atan2(dy, dx) + rot) / 6.283) * n;
  return Math.hypot(dx, dy) <= r + tooth * (a - Math.floor(a));
};

/** Symbol aus einer Formel: `at` sagt je Bildpunkt (relativ zur Mitte), was dort steht. */
function drawn(size: number, at: (dx: number, dy: number) => string): string[] {
  const rows: string[] = [];
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < size; x++) row += at(x + 0.5 - size / 2, y + 0.5 - size / 2);
    rows.push(row);
  }
  return rows;
}

const CORE_SYMBOLS: Record<string, string[]> = {
  split: ['X...X...X', 'X...X...X', '.X..X..X.', '.X..X..X.', '..X.X.X..', '..X.X.X..', '...XXX...', '....X....', '....X....'],
  // Blitz
  arc: ['.....XX..', '....XX...', '...XX....', '..XXXXX..', '....XX...', '...XX....', '..XX.....', '.XX......', '.X.......'],
  // Flamme
  burn: ['....X....', '....XX...', '...XXX...', '..XXXX.X.', '..XXXXXX.', '.XXXOXXX.', '.XXOOOXX.', '.XXOOOXX.', '..XXXXX..'],
  // Bombe mit brennender Lunte
  blast: ['......O..', '.....OOO.', '.....XO..', '..XXXX...', '.XXXXXX..', '.XX.XXX..', '.XXXXXX..', '.XXXXXX..', '..XXXX...'],
  // Sägeblatt mit schrägen Zähnen
  saw: drawn(9, (dx, dy) => (Math.hypot(dx, dy) < 0.9 ? '.' : onSaw(dx, dy, 2.5, 6, 0.3, 2) ? 'X' : '.')),
  // zwei Bolzen hintereinander
  plasma: ['......XX.', '.....XOOX', '.X...XOOX', '..X...XX.', '...X.....', '.XX...X..', 'XOOX...X.', 'XOOX.....', '.XX......'],
  // drei Patronen nebeneinander
  lead: ['.X..X..X.', '.X..X..X.', 'XX.XX.XX.', 'XX.XX.XX.', 'OO.OO.OO.', 'XX.XX.XX.', 'XX.XX.XX.', 'XX.XX.XX.', '.........'],
};

/** Munitionskern: Glaskugel mit leuchtendem Symbol. */
function core(kind: string, frame: number): Pix {
  const [rim, sym, dark] = CORE_COLORS[kind];
  const p = new Pix(17, 17);
  p.disc(8.5, 8.5, 6.6, 6.6, emi(rim));
  p.disc(8.5, 8.5, 5.3, 5.3, hex(dark));
  p.stamp(4, 4, CORE_SYMBOLS[kind], { X: emi(sym), O: E.white });
  // Glanzlicht auf dem Glas
  p.set(4, 3, E.white);
  p.set(3, 4, E.white);
  p.set(4, 4, emi(sym));
  p.outline(OUT);
  // Funkeln
  const sp: [number, number][] = frame ? [[1, 2], [15, 13], [13, 1]] : [[15, 3], [1, 13], [3, 15]];
  for (const [x, y] of sp) p.set(x, y, emi(sym));
  return p;
}

/** Sägeblatt im Flug (Säge-Kern): Stahl mit glühenden Zähnen; frame dreht es um einen halben Zahn weiter. */
function sawBlade(frame: number): Pix {
  const S = 15;
  const p = new Pix(S, S);
  const steel = ramp('#2b303d', '#474f61', '#6d788d', '#a3aec2');
  const rot = frame * (Math.PI / 8);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - S / 2,
        dy = y + 0.5 - S / 2;
      if (!onSaw(dx, dy, 4.4, 8, rot, 2.4)) continue;
      const d = Math.hypot(dx, dy);
      let c: Col;
      if (d < 1.3) c = hex('#1c0a0e');
      else if (d > 4.1) c = emi(d > 5.6 ? '#ff9aa0' : '#ff2a36');
      // Schliff: zwei helle Sektoren, die mit dem Blatt umlaufen
      else c = steel[clamp(Math.floor(1.6 + 1.5 * Math.sin(Math.atan2(dy, dx) * 2 + rot * 2 + 0.6) - (d > 3 ? 0 : 0.8)), 0, 3)];
      p.set(x, y, c);
    }
  }
  p.outline(OUT);
  return p;
}

/** Plasmabolzen: ein gleißender Tropfen. */
function plasmaBolt(frame: number): Pix {
  const [rim, mid, heart] = ['#a01c8c', '#ff5be6', '#ffeafc'];
  const p = new Pix(11, 11);
  p.disc(5.5, 5.5, frame ? 4.6 : 4.1, frame ? 4.1 : 4.6, emi(rim));
  p.disc(5.5, 5.5, 3.2, 3.2, emi(mid));
  p.disc(5.5, 5.5, 1.9, 1.9, emi(heart));
  if (frame) {
    p.set(1, 1, emi(mid));
    p.set(9, 9, emi(mid));
  } else {
    p.set(9, 1, emi(mid));
    p.set(1, 9, emi(mid));
  }
  return p;
}

function torch(frame: number, outer: Col, mid: Col): Pix {
  const p = new Pix(12, 18);
  const sway = [0, 1, -1][frame];
  // Flamme
  p.disc(6, 7.5, 3.6, 4.2, outer);
  p.tri(3.5, 6, 8.5, 6, 6 + sway * 1.6, 0.5, outer);
  p.disc(6, 8.5, 2.3, 2.9, mid);
  p.disc(6, 9.3, 1.2, 1.7, E.white);
  p.set(6 + sway * 2, 1, mid);
  if (frame === 1) p.set(2, 3, outer);
  if (frame === 2) p.set(9, 2, outer);
  // Halterung
  const m = R.metal;
  p.stamp(
    0,
    11,
    ['..ABBBBBBC..', '..BCCCCCCD..', '...BCCCCD...', '....BCCD....', '.....BD.....', '.....BD.....', '.....BD.....'],
    { A: m[5], B: m[4], C: m[2], D: m[1] },
  );
  return p;
}

/**
 * Fallgitter, eine Zelle breit und zwei hoch: Eisenstäbe mit Querbändern, unten Dornen.
 * Kachelt seitlich nahtlos; wird es hochgezogen, verschwindet der obere Teil im Sturz.
 */
function gate(): Pix {
  const p = new Pix(32, 64);
  const m = ramp('#0a0b10', '#191c25', '#2c313e', '#474f60', '#6c788b', '#9ca9ba');
  const rust = hex('#5a3524');
  const rng = mulberry32(77);
  for (let k = 0; k < 4; k++) {
    const x = 3 + k * 8;
    for (let y = 0; y < 60; y++) {
      p.set(x, y, m[4]);
      p.set(x + 1, y, m[3]);
      p.set(x + 2, y, m[1]);
      if (rng() < 0.07) p.set(x + 1, y, rust);
      if (rng() < 0.05) p.set(x, y, m[5]);
    }
    // Dorn
    p.set(x, 60, m[3]);
    p.set(x + 1, 60, m[3]);
    p.set(x + 2, 60, m[1]);
    p.set(x + 1, 61, m[4]);
    p.set(x + 2, 61, m[1]);
    p.set(x + 1, 62, m[5]);
    p.set(x + 1, 63, m[5]);
  }
  for (const y of [5, 21, 37, 53]) {
    for (let x = 0; x < 32; x++) {
      p.set(x, y, m[5]);
      p.set(x, y + 1, m[3]);
      p.set(x, y + 2, m[2]);
      p.set(x, y + 3, m[0]);
      if (rng() < 0.1) p.set(x, y + 1, rust);
    }
    // Nieten an den Kreuzungen
    for (let k = 0; k < 4; k++) {
      p.set(4 + k * 8, y + 1, m[5]);
      p.set(4 + k * 8, y + 2, m[1]);
    }
  }
  return p;
}

function lamp(frame: number): Pix {
  const p = new Pix(10, 14);
  const m = R.metal;
  p.rect(4, 0, 2, 4, m[2]); // Kette
  p.set(4, 1, m[0]);
  p.set(5, 3, m[0]);
  p.rect(2, 4, 6, 1, m[4]);
  p.rect(1, 5, 8, 6, m[1]);
  p.rect(2, 5, 6, 6, emi('#7dd62a'));
  p.rect(3, 6, 4, 4, E.lime);
  p.rect(4, 7 + (frame ? 0 : 1), 2, 2, emi('#f4ffd0'));
  p.rect(4, 5, 1, 6, m[1]);
  p.rect(2, 11, 6, 1, m[4]);
  p.rect(4, 12, 2, 1, m[2]);
  return p;
}

function crystal(frame: number): Pix {
  const p = new Pix(16, 36);
  const cx = 8;
  for (let y = 1; y < 35; y++) {
    const hw = y < 11 ? lerp(0.6, 6.2, (y - 1) / 10) : lerp(6.2, 0.6, (y - 11) / 23);
    for (let x = Math.ceil(cx - hw - 0.5); x <= Math.floor(cx + hw - 0.5); x++) {
      const nx = (x + 0.5 - cx) / Math.max(hw, 0.6);
      let c: Col;
      if (nx < -0.35) c = emi('#f0d9ff');
      else if (nx < 0.25) c = emi('#c98bff');
      else c = emi('#7a3fe0');
      if (y < 11 && nx >= -0.35 && nx < 0.25) c = emi('#dcb4ff');
      p.set(x, y, c);
    }
  }
  // Facettenkante + Funkeln
  for (let y = 11; y < 30; y += 1) if ((y + frame) % 3 === 0) p.set(cx + 1, y, emi('#a060f0'));
  if (frame) {
    p.set(5, 8, E.white);
    p.set(4, 8, E.white);
    p.set(5, 7, E.white);
    p.set(5, 9, E.white);
  } else {
    p.set(6, 16, E.white);
    p.set(9, 5, E.white);
  }
  p.outline(emi('#4a1fa8'));
  return p;
}

function splat(seed: number): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(16, 16);
  for (let i = 0; i < 5; i++) {
    const a = rng() * 6.283,
      d = rng() * 3.2;
    const r = 1.4 + rng() * 2.4;
    p.disc(8 + Math.cos(a) * d, 8 + Math.sin(a) * d, r, r, WHITE);
  }
  for (let i = 0; i < 7; i++) {
    const a = rng() * 6.283,
      d = 4.5 + rng() * 3;
    p.set(8 + Math.cos(a) * d, 8 + Math.sin(a) * d, WHITE);
  }
  return p;
}

// ---------------------------------------------------------------- Waffe

// ---------------------------------------------------------------- HUD

function hudHeart(): Pix {
  const p = new Pix(9, 8);
  p.stamp(0, 0, ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], { X: WHITE });
  return p;
}

function crosshair(): Pix {
  const p = new Pix(9, 9);
  p.rect(4, 0, 1, 3, WHITE);
  p.rect(4, 6, 1, 3, WHITE);
  p.rect(0, 4, 3, 1, WHITE);
  p.rect(6, 4, 3, 1, WHITE);
  p.set(4, 4, WHITE);
  return p;
}

function hitmark(): Pix {
  const p = new Pix(11, 11);
  for (let i = 0; i < 4; i++) {
    p.set(i, i, WHITE);
    p.set(10 - i, i, WHITE);
    p.set(i, 10 - i, WHITE);
    p.set(10 - i, 10 - i, WHITE);
  }
  return p;
}

function radar(): Pix {
  const S = 45;
  const p = new Pix(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2);
      if (d > 22) continue;
      if (d > 20.8) p.set(x, y, WHITE);
      else if ((x + y) & 1) p.set(x, y, hex('#000000'));
    }
  }
  return p;
}

function dither(): Pix {
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if ((x + y) & 1) p.set(x, y, hex('#000000'));
  return p;
}

function arrow(): Pix {
  // Trefferrichtungs-Pfeil (zeigt nach oben)
  const p = new Pix(15, 7);
  p.stamp(0, 0, ['......XXX......', '....XXXXXXX....', '..XXXXX.XXXXX..', 'XXXXX.....XXXXX', 'XXX.........XXX'], {
    X: WHITE,
  });
  return p;
}

/** Symbol der Entladung: Schockwellen-Ringe. */
function waveIcon(): Pix {
  const p = new Pix(11, 11);
  p.stamp(
    0,
    0,
    [
      '...XXXXX...',
      '..X.....X..',
      '.X..XXX..X.',
      'X..X...X..X',
      'X.X..X..X.X',
      'X.X.XXX.X.X',
      'X.X..X..X.X',
      'X..X...X..X',
      '.X..XXX..X.',
      '..X.....X..',
      '...XXXXX...',
    ],
    { X: WHITE },
  );
  return p;
}

/** Vorhängeschloss: markiert gesperrte Arenen (wird eingefärbt). */
function lockIcon(): Pix {
  const p = new Pix(9, 11);
  p.stamp(0, 0, ['..XXXXX..', '.XX...XX.', '.X.....X.', '.X.....X.', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXX.XXXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX'], {
    X: WHITE,
  });
  return p;
}

/** Um 90° im Uhrzeigersinn gedrehte Kopie (für die seitlichen Trefferpfeile). */
function rot90(src: Pix): Pix {
  const p = new Pix(src.h, src.w);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const si = (y * src.w + x) * 4;
      const di = (x * p.w + (src.h - 1 - y)) * 4;
      for (let k = 0; k < 4; k++) p.d[di + k] = src.d[si + k];
    }
  }
  return p;
}

export function buildSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.thief0 = thief(0);
  s.thief1 = thief(1);
  // die Kette des Schinders
  Object.assign(s, grauenSprites());

  s.kugel0 = bullet(0);
  s.kugel1 = bullet(1);
  s.spit0 = orb(0, emi('#3fbf2a'), E.lime);
  s.spit1 = orb(1, emi('#3fbf2a'), E.lime);
  // Flüche des Fürsten
  s.glut0 = orb(0, emi('#c8320f'), E.orange);
  s.glut1 = orb(1, emi('#c8320f'), E.orange);
  for (const k of Object.keys(MARK_ICONS)) s['mark_' + k] = icon(MARK_ICONS[k]);
  s.banner0 = icon(BANNER[0]);
  s.banner1 = icon(BANNER[1]);
  s.bubble = bubble();
  s.curse0 = orb(0, emi('#b01fc4'), E.magenta);
  s.curse1 = orb(1, emi('#b01fc4'), E.magenta);
  s.heart = heart();
  s.over = over();
  // Ampullen für das Relikt: drei in einer Klammer aus Messing; das Glas ist ein eigenes Bild und bekommt die Farbe des Kerns
  s.vials = clip();
  s.vials_glass = icon(['.X..X..X.', '.X..X..X.', 'XX.XX.XX.', 'XX.XX.XX.', '.........', '.........', 'XX.XX.XX.', 'XX.XX.XX.', 'XX.XX.XX.', '.........', '.........']);
  s.ward = ward();
  for (let f = 0; f < 2; f++) {
    s['frost' + f] = frost(f);
    s['boon' + f] = boon(f);
  }
  for (const k of Object.keys(CORE_COLORS)) {
    s[`core_${k}0`] = core(k, 0);
    s[`core_${k}1`] = core(k, 1);
  }
  for (const k of Object.keys(TORCH_COLORS)) {
    const [a, b] = TORCH_COLORS[k];
    for (let f = 0; f < 3; f++) s[`torch_${k}${f}`] = torch(f, emi(a), emi(b));
  }
  s.gate = gate();
  // Die Hölle: ihr Fürst, Höllenfeuer und Glutbrocken, Seelenlaternen, die Rippen des Titanen
  Object.assign(s, hellSprites());
  // Die Nebelklamm: Steintüren, Leuchtpilze, Tropfsteine, Grabmale
  Object.assign(s, klammSprites());
  s.lamp0 = lamp(0);
  s.lamp1 = lamp(1);
  s.crystal0 = crystal(0);
  s.crystal1 = crystal(1);
  s.splat0 = splat(5);
  s.splat1 = splat(9);
  s.splat2 = splat(14);

  // was die Kerne verschießen: Plasmabolzen und Sägeblätter
  for (let f = 0; f < 2; f++) {
    s['bolt' + f] = plasmaBolt(f);
    s['saw' + f] = sawBlade(f);
  }

  const white = new Pix(4, 4);
  white.rect(0, 0, 4, 4, WHITE);
  s.white = white;
  s.hudheart = hudHeart();
  s.crosshair = crosshair();
  s.hitmark = hitmark();
  s.radar = radar();
  s.dither = dither();
  s.arrow = arrow();
  s.arrowR = rot90(s.arrow);
  s.waveicon = waveIcon();
  s.lock = lockIcon();
  for (const k of Object.keys(PERK_ICONS)) s['perk_' + k] = icon(PERK_ICONS[k]);
  // ... und die der Kerne ohne ihre Kugel, für die Karten am Altar
  for (const k of ['arc', 'blast', 'plasma', 'saw', 'burn', 'lead']) s['corn_' + k] = icon(CORE_SYMBOLS[k].map((row) => row.replace(/O/g, 'X')));
  s.corn_vial = icon(['.X..X..X.', '.X..X..X.', 'XX.XX.XX.', 'XX.XX.XX.', 'XXXXXXXXX', 'XX.XX.XX.', 'XX.XX.XX.', 'XXXXXXXXX', '.X..X..X.']);
  // Symbol des Sprungs
  s.dashicon = icon(['X..X...', 'XX.XX..', '.XX.XX.', '..XX.XX', '.XX.XX.', 'XX.XX..', 'X..X...']);
  // Taschenlampe: Kopf links, Griff rechts
  s.lampicon = icon(['.......', 'XX.....', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XX.....', '.......']);
  // Lebenslicht im HUD: Flamme und Kerze getrennt, damit eine erloschene dunkel bleibt
  s.candle_flame = icon(['...X...', '..XXX..', '..XXX..', '...X...', '.......', '.......', '.......', '.......', '.......', '.......', '.......', '.......']);
  s.candle_body = icon(['.......', '.......', '.......', '.......', '...X...', '.XXXXX.', '.XXXXX.', '.XXXXX.', '.XXXXX.', '.XXXXX.', '.XXXXX.', 'XXXXXXX']);
  // Raureif und Seelenschale
  s.frosticon = icon(['...X...', '.X.X.X.', '..XXX..', 'XXXXXXX', '..XXX..', '.X.X.X.', '...X...']);
  s.soulicon = icon(['...X...', '...X...', '..XXX..', 'XXXXXXX', '..XXX..', '...X...', '...X...']);
  return s;
}
