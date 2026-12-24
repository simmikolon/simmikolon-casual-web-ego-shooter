// Turmsturm: die Bande, die den Turm besetzt hält (Schläger, Schütze, Brecher), ihre Kugeln, die Schiebetür von
// Aufzug und Treppenhaus und die Kulisse der Etagen. Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { erdgeschossSprites } from './erdgeschoss';
import { forumSprites } from './forum';
import { verwaltungSprites } from './verwaltung';

const OUT = hex('#07080c');
const SKIN = ramp('#5a3626', '#8a5a40', '#b9805c', '#dba882');
const BLACK = ramp('#07080b', '#12141a', '#1e222b', '#2d323e', '#414857');
const STEEL = ramp('#10131a', '#1f242e', '#343b48', '#4e5868', '#717d8d', '#9da8b6');
const BAR = ramp('#2a3038', '#56606c', '#8d99a6', '#c9d2da');
const WOOD = ramp('#2e170d', '#472313', '#63351c', '#82492a');
/** Kapuzenpulli des Schlägers, Jacke des Schützen, Panzerung des Brechers */
const MAROON = ramp('#1c080b', '#340e12', '#52171c', '#742428', '#963a38');
const OLIVE = ramp('#14180c', '#252c14', '#39431f', '#50602c', '#6c8040');
const ARMOR = ramp('#0e141d', '#1a2634', '#2a3b50', '#3f566f', '#5b7791', '#84a0b8');
const DENIM = ramp('#0b101c', '#141d30', '#1f2c47', '#2c3d60');
const KHAKI = ramp('#17140e', '#2b261a', '#433b28', '#5d5338');
const GREY = ramp('#0e1014', '#1b1e25', '#2b2f39', '#3e4350');
/** Was leuchtet: Augen im Sehschlitz, Nachtsichtbrille, Visier, Mündungsfeuer */
const EYE = emi('#f0f0e8');
const NVG = [emi('#1f8a3c'), emi('#5dff8a'), emi('#d6ffe0')];
const VISOR = [emi('#8a1410'), emi('#ff3b30'), emi('#ffb0a0')];
const FLASH = [emi('#ff7a18'), emi('#ffc24a'), emi('#fff4c0')];
const HAZ = hex('#e0a020');
const LEAF = ramp('#0b2414', '#14401f', '#1f602c', '#2f8a3c', '#52b356');

type Arm = 'bar' | 'smg' | 'shotgun';
type Head = 'mask' | 'cap' | 'helm';

interface Kit {
  /** Kantenlänge der Tafel und Maßstab gegenüber dem Entwurf auf 32 Pixeln */
  size: number;
  k: number;
  /** so viel breiter als ein gewöhnlicher Mann */
  bulk: number;
  coat: Col[];
  vest: Col[] | null;
  pants: Col[];
  head: Head;
  arm: Arm;
}

/** Mündungsfeuer: ein Stern aus Weißglut, der mit jedem Schuss anders steht. */
function muzzle(p: Pix, x: number, y: number, r: number): void {
  p.disc(x, y, r, r, FLASH[0]);
  p.disc(x, y, r * 0.66, r * 0.66, FLASH[1]);
  p.disc(x, y, r * 0.36, r * 0.36, FLASH[2]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.4;
    const l = r * (i & 1 ? 1.9 : 1.45);
    p.line(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l, i & 1 ? FLASH[1] : FLASH[0]);
  }
}

/**
 * Ein Mann von vorn. pose: 0/1 = er geht, 2 = er holt aus bzw. legt an, 3 = er feuert (nur Schütze und Brecher).
 * Der Entwurf steht auf einem Raster von 32 Pixeln (Mitte bei x = 16, Sohlen bei y = 31) und wird für den
 * Brecher größer und breiter aufgezogen.
 */
function man(kit: Kit, pose: number): Pix {
  const p = new Pix(kit.size, kit.size);
  const { k, bulk } = kit;
  const c = kit.size / 2;
  const X = (x: number): number => c + (x - 16) * k * (bulk > 1 ? 1.06 : 1),
    Y = (y: number): number => kit.size - 1 - (31 - y) * k;
  const cap = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, R: Col[]): void => p.capsule(X(x0), Y(y0), X(x1), Y(y1), r0 * k * bulk, r1 * k * bulk, R);
  const ph = pose & 1;
  const walk = pose < 2;
  const bob = walk ? ph : 0;
  const { coat, pants } = kit;

  // ---- Beine: im Gehen ist eines angehoben, beim Anlegen stehen beide breit
  for (const s of [-1, 1]) {
    const lift = walk && (s < 0 ? ph : 1 - ph) ? 1 : 0;
    const wide = walk ? 0 : 0.8;
    const hx = 16 + s * 2.3,
      kx = 16 + s * (2.6 + wide * 0.6 + lift * 0.8),
      fx = 16 + s * (2.8 + wide),
      fy = 29.2 - lift * 2;
    cap(hx, 21 + bob, kx, 25.5 - lift * 0.5, 2.1, 1.8, pants);
    cap(kx, 25.5 - lift * 0.5, fx, fy, 1.8, 1.5, pants);
    // Stiefel
    cap(fx - s * 0.2, fy + 1, fx + s * 0.9, fy + 1, 1.5, 1.4, BLACK.slice(0, 4));
  }

  // ---- Arm hinter dem Rumpf (beim Brecher: der Schaft der Flinte auf der Schulter)
  const sh = 13.6 + bob;
  const glove = BLACK.slice(1, 5);
  const sleeve = coat.slice(0, 4);
  const sw = ph ? 1 : -1;

  // ---- Rumpf
  cap(16, 13.2 + bob, 16, 19.6 + bob, 4.9, 4.1, coat);
  for (const s of [-1, 1]) p.ball(X(16 + s * 4.7), Y(13.1 + bob), 2.1 * k * bulk, 2.1 * k * bulk, coat);
  if (kit.vest) {
    // Weste über der Jacke: dunkler, mit Taschen
    cap(16, 14 + bob, 16, 18.6 + bob, 3.6, 3.3, kit.vest);
    for (const x of [13.2, 16.4]) p.rect(X(x), Y(17 + bob), Math.round(2.4 * k), Math.round(2 * k), kit.vest[1]);
    if (kit.arm === 'shotgun') {
      // die Panzerung des Brechers: eine Brustplatte mit Warnstreifen
      p.rect(X(12.4), Y(13.6 + bob), Math.round(7.4 * k), Math.round(1.2 * k), HAZ);
      for (let i = 0; i < 4; i++) p.rect(X(12.8 + i * 2), Y(13.6 + bob), Math.round(0.9 * k), Math.round(1.2 * k), OUT);
    }
  } else {
    // der Kapuzenpulli: Reißverschluss und Bauchtasche
    p.rect(X(15.6), Y(13 + bob), 1, Math.round(6 * k), coat[0]);
    p.rect(X(13), Y(18 + bob), Math.round(6 * k), 1, coat[1]);
  }
  // Gürtel
  p.rect(X(12.2), Y(20.2 + bob), Math.round(7.8 * k * bulk), Math.max(1, Math.round(k)), BLACK[0]);
  p.set(X(15.6), Y(20.2 + bob), BAR[2]);

  // ---- Arme und Waffe
  if (kit.arm === 'bar') {
    if (pose >= 2) {
      // ausgeholt: beide Fäuste über dem Kopf, das Brecheisen quer darüber
      for (const s of [-1, 1]) {
        cap(16 + s * 4.9, sh, 16 + s * 7, 9.5, 1.7, 1.5, sleeve);
        cap(16 + s * 7, 9.5, 16 + s * 4.6, 4.6, 1.5, 1.3, sleeve);
        p.ball(X(16 + s * 4.6), Y(4.2), 1.5 * k, 1.5 * k, glove);
      }
      p.line(X(8), Y(5), X(26), Y(1.6), BAR[2]);
      p.line(X(8), Y(6), X(26), Y(2.6), BAR[1]);
      p.line(X(26), Y(1.6), X(27.4), Y(4), BAR[3]);
      p.set(X(27.4), Y(5), BAR[2]);
      p.set(X(7), Y(4.6), BAR[3]);
    } else {
      // im Gehen: das Brecheisen in der Faust, der andere Arm schwingt mit
      cap(20.9, sh, 22.5, 17 + bob, 1.7, 1.5, sleeve);
      cap(22.5, 17 + bob, 22.9, 20.4 + bob - sw * 0.5, 1.5, 1.3, sleeve);
      const hy = 20.9 + bob - sw * 0.5;
      p.line(X(22), Y(hy - 4), X(25.8), Y(hy + 7), BAR[2]);
      p.line(X(23), Y(hy - 4), X(26.8), Y(hy + 7), BAR[1]);
      p.line(X(25.8), Y(hy + 7), X(24.4), Y(hy + 8.6), BAR[3]);
      p.ball(X(23), Y(hy), 1.5 * k, 1.5 * k, glove);
      cap(11.1, sh, 9.6, 17 + bob, 1.7, 1.5, sleeve);
      cap(9.6, 17 + bob, 9.4, 20.4 + bob + sw * 0.5, 1.5, 1.3, sleeve);
      p.ball(X(9.3), Y(21 + bob + sw * 0.5), 1.4 * k, 1.4 * k, glove);
    }
  } else if (pose >= 2) {
    // angelegt: die Mündung zeigt auf den Betrachter, die Arme laufen vor der Brust zusammen
    const gy = (kit.arm === 'shotgun' ? 15.4 : 14.6) + bob;
    for (const s of [-1, 1]) {
      cap(16 + s * 4.9, sh, 16 + s * 4.4, 16.6, 1.8, 1.6, sleeve);
      cap(16 + s * 4.4, 16.6, 16 + s * 1.6, gy + 0.8, 1.6, 1.4, sleeve);
      p.ball(X(16 + s * 1.9), Y(gy + 1), 1.5 * k, 1.5 * k, glove);
    }
    const r = kit.arm === 'shotgun' ? 2.5 : 1.9;
    p.disc(X(16), Y(gy), r * k, r * k, STEEL[2]);
    p.disc(X(16), Y(gy), (r - 0.7) * k, (r - 0.7) * k, STEEL[4]);
    p.disc(X(16), Y(gy), (r - 1.2) * k, (r - 1.2) * k, OUT);
    // Kimme und Korn darüber
    p.rect(X(15.6), Y(gy - r - 1), 1, Math.max(1, Math.round(k)), STEEL[5]);
    if (pose === 3) muzzle(p, X(16), Y(gy), (kit.arm === 'shotgun' ? 3.6 : 2.6) * k);
  } else if (kit.arm === 'smg') {
    // im Gehen: die Maschinenpistole schräg vor der Brust, Mündung nach unten
    cap(20.9, sh, 22.3, 17.2 + bob, 1.7, 1.5, sleeve);
    cap(22.3, 17.2 + bob, 19.4, 17.4 + bob, 1.5, 1.3, sleeve);
    cap(11.1, sh, 9.9, 17.4 + bob, 1.7, 1.5, sleeve);
    cap(9.9, 17.4 + bob, 12.6, 19.2 + bob, 1.5, 1.3, sleeve);
    const g0x = 10.4,
      g0y = 20.6 + bob,
      g1x = 21,
      g1y = 15.8 + bob;
    for (let o = 0; o < 2; o++) p.line(X(g0x), Y(g0y + o), X(g1x), Y(g1y + o), o ? STEEL[1] : STEEL[3]);
    p.line(X(g0x), Y(g0y + 2), X(g1x - 3), Y(g1y + 3.4), STEEL[1]);
    // Magazin
    p.line(X(15), Y(18.6 + bob), X(15.8), Y(22 + bob), STEEL[2]);
    p.line(X(16), Y(18.6 + bob), X(16.8), Y(22 + bob), STEEL[0]);
    p.ball(X(19.2), Y(17.6 + bob), 1.4 * k, 1.4 * k, glove);
    p.ball(X(12.8), Y(19.6 + bob), 1.4 * k, 1.4 * k, glove);
  } else {
    // im Gehen: die Flinte quer vor dem Bauch, Mündung nach unten links
    cap(20.9, sh, 22.6, 17.6 + bob, 1.8, 1.6, sleeve);
    cap(22.6, 17.6 + bob, 20, 18.8 + bob, 1.6, 1.4, sleeve);
    cap(11.1, sh, 9.6, 17.6 + bob, 1.8, 1.6, sleeve);
    cap(9.6, 17.6 + bob, 12.4, 20.4 + bob, 1.6, 1.4, sleeve);
    const g0x = 7.4,
      g0y = 22.6 + bob,
      g1x = 22.4,
      g1y = 17.2 + bob;
    for (let o = -1; o < 2; o++) p.line(X(g0x), Y(g0y + o * 0.8), X(g1x), Y(g1y + o * 0.8), o < 0 ? STEEL[4] : o ? STEEL[1] : STEEL[3]);
    // Vorderschaft und Kolben aus Holz
    for (let o = 0; o < 2; o++) p.line(X(11.4), Y(21.9 + bob + o), X(15), Y(20.6 + bob + o), WOOD[o ? 1 : 3]);
    for (let o = 0; o < 3; o++) p.line(X(20.6), Y(17.6 + bob + o), X(23.6), Y(16.4 + bob + o), WOOD[o === 2 ? 1 : 2]);
    p.ball(X(19.8), Y(19 + bob), 1.5 * k, 1.5 * k, glove);
    p.ball(X(12.6), Y(20.8 + bob), 1.5 * k, 1.5 * k, glove);
  }

  // ---- Kopf
  const hy = 7.6 + bob + (pose >= 2 && kit.arm !== 'bar' ? 0.8 : 0);
  p.rect(X(15), Y(10.4 + bob), Math.round(2.2 * k), Math.round(2 * k), kit.head === 'cap' ? SKIN[1] : BLACK[1]);
  if (kit.head === 'mask') {
    // Kapuze, darunter die Sturmhaube: nur der Sehschlitz ist frei
    p.ball(X(16), Y(hy + 0.2), 4.5 * k, 4.7 * k, coat);
    p.ball(X(16), Y(hy + 0.5), 3.4 * k, 3.7 * k, BLACK);
    p.rect(X(13.4), Y(hy - 0.4), Math.round(5.4 * k), Math.max(1, Math.round(1.6 * k)), SKIN[2]);
    p.set(X(14.2), Y(hy), EYE);
    p.set(X(17.4), Y(hy), EYE);
    if (pose >= 2) {
      // er brüllt beim Ausholen
      p.rect(X(15), Y(hy + 2.2), Math.round(2.4 * k), 1, SKIN[0]);
    }
  } else if (kit.head === 'cap') {
    // Wollmütze, Nachtsichtbrille, Tuch vor dem Mund
    p.ball(X(16), Y(hy + 0.6), 3.3 * k, 3.6 * k, SKIN);
    p.ball(X(16), Y(hy - 1.6), 3.7 * k, 2.7 * k, GREY);
    p.rect(X(12.6), Y(hy - 0.2), Math.round(6.9 * k), 1, GREY[0]);
    p.rect(X(13), Y(hy + 0.2), Math.round(6.2 * k), Math.max(1, Math.round(1.8 * k)), BLACK[1]);
    for (const x of [13.6, 16.8]) {
      p.rect(X(x), Y(hy + 0.4), Math.round(2 * k), Math.max(1, Math.round(1.4 * k)), NVG[1]);
      p.set(X(x + 0.6), Y(hy + 0.6), NVG[2]);
    }
    p.rect(X(13.4), Y(hy + 2.4), Math.round(5.4 * k), Math.round(1.8 * k), MAROON[2]);
    p.rect(X(13.4), Y(hy + 2.4), Math.round(5.4 * k), 1, MAROON[3]);
  } else {
    // Helm mit Visier: dahinter glimmt es rot
    p.ball(X(16), Y(hy), 4.3 * k, 4.4 * k, ARMOR);
    p.rect(X(12.2), Y(hy - 0.6), Math.round(7.8 * k), Math.round(2.8 * k), BLACK[0]);
    p.rect(X(12.8), Y(hy + 0.2), Math.round(6.6 * k), Math.max(1, Math.round(0.9 * k)), VISOR[1]);
    p.set(X(13.6), Y(hy + 0.2), VISOR[2]);
    p.set(X(18), Y(hy + 0.2), VISOR[2]);
    // Kinnschutz und Kamm
    p.rect(X(13.4), Y(hy + 2.6), Math.round(5.4 * k), Math.round(1.6 * k), ARMOR[2]);
    p.rect(X(15.4), Y(hy - 4.6), Math.round(1.4 * k), Math.round(2.4 * k), ARMOR[4]);
  }

  p.outline(OUT);
  return p;
}

const THUG: Kit = { size: 32, k: 1, bulk: 1, coat: MAROON, vest: null, pants: DENIM, head: 'mask', arm: 'bar' };
const GUNNER: Kit = { size: 32, k: 1, bulk: 1, coat: OLIVE, vest: BLACK, pants: KHAKI, head: 'cap', arm: 'smg' };
const HEAVY: Kit = { size: 40, k: 1.25, bulk: 1.16, coat: ARMOR, vest: BLACK, pants: GREY, head: 'helm', arm: 'shotgun' };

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
  // die Bande: zwei Bilder im Gang, „A“ = ausgeholt bzw. angelegt, „F“ = im Feuer
  s.thug0 = man(THUG, 0);
  s.thug1 = man(THUG, 1);
  s.thugA = man(THUG, 2);
  s.gunner0 = man(GUNNER, 0);
  s.gunner1 = man(GUNNER, 1);
  s.gunnerA = man(GUNNER, 2);
  s.gunnerF = man(GUNNER, 3);
  s.heavy0 = man(HEAVY, 0);
  s.heavy1 = man(HEAVY, 1);
  s.heavyA = man(HEAVY, 2);
  s.heavyF = man(HEAVY, 3);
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
  Object.assign(s, verwaltungSprites(), forumSprites(), erdgeschossSprites());
  return s;
}
