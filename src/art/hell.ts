// Die Hölle: was der Funkensturm wirft und was brennt – Glutbrocken und ihr Mal, Brandherde, die Pechschädel des Fürsten, Flammen am Bildrand.
// Alles, was in der Karte steht (Schalenfeuer, Laternen, Banner, Ketten, Gebein), ist Kulisse: deko/hoelle.ts.
import { Pix, ramp, emi, hex } from '../gfx/pix';
import { funken, LOHE, lohe } from './deko/feuer';
import { Gebein } from './deko/gebein';
import { Bildwerk, cloud, plate, rot, type Skin } from './deko/werkzeug';

const ROCK = ramp('#0b0506', '#180b0c', '#2a1313', '#421e1a', '#5e3026', '#7c4632');
const SWAY = [0, 0.7, -0.7];

/** Was fliegt, brennt rundum: unterhalb der Zeile cy bleibt vom Feuer nur, was in diesem Kreis liegt */
function kappe(p: Pix, cx: number, cy: number, r: number): void {
  for (let y = Math.floor(cy); y < p.h; y++) for (let x = 0; x < p.w; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > r + (cloud(x / 2, y / 2, 0, 71) - 0.5) * 2) p.erase(x, y);
}

// ---------------------------------------------------------------- Feuer

/** Brandherd: eine Reihe Zungen, wie sie aus dem Boden schlagen */
function brand(f: number): Pix {
  const p = new Pix(60, 48);
  lohe(p, 47, [
    { x: 12, w: 18, h: [25, 31, 20][f], seed: 4, sway: SWAY[f] },
    { x: 48, w: 18, h: [21, 27, 31][f], seed: 7, sway: -SWAY[f] },
    { x: 30, w: 25, h: [44, 37, 41][f], seed: 2, sway: SWAY[f] },
    { x: 21, w: 12, h: [17, 22, 25][f], seed: 11 },
    { x: 40, w: 12, h: [24, 17, 19][f], seed: 13 },
  ], f);
  funken(p, 8, 17, f, 4, 56, 0, 30);
  return p;
}

/** Höllenfeuer des Fürsten: ein brennender Schädel als Geschoss, die Augen schwarz, das Maul aufgerissen */
function feuerball(f: number): Pix {
  const p = new Pix(28, 28);
  lohe(p, 26, [{ x: 14, w: 27, h: 28, seed: 21 + f, sway: f ? 0.5 : -0.5 }, { x: 6, w: 11, h: 18, seed: 23 + f }, { x: 22, w: 11, h: 17, seed: 25 + f }], f * 1.4);
  kappe(p, 14, 14.6, 12.4);
  const b = new Bildwerk();
  const heiss = [emi('#c8300a'), emi('#ff6a14'), emi('#ff9a28'), emi('#ffc84a'), emi('#ffe890'), emi('#fffbe0')];
  const G = new Gebein(b, heiss, 1, 5, { much: 0, dirt: 0 });
  G.schaedel(rot(f ? 7 : -7, 6, f ? -5 : 5), [0, 6.4, 0], 1.3, { jaw: f ? 0.95 : 0.7, gaps: [2] });
  p.blit(plate(b, 28, 28, { ay: 27, tilt: 0 }), 0, 0);
  return p;
}

/** Glutbrocken: ein Fels, der brennend vom Himmel fällt – der Schweif steht nach oben */
function brocken(f: number): Pix {
  const p = new Pix(44, 80);
  lohe(p, 74, [{ x: 22, w: 37, h: 73, seed: 31 + f, sway: f ? 0.22 : -0.22 }, { x: 11, w: 15, h: 45, seed: 33 + f }, { x: 33, w: 15, h: 39, seed: 36 + f }], f * 1.5);
  kappe(p, 22, 60, 17.6);
  funken(p, 12, 23, f, 4, 40, 0, 52);
  const b = new Bildwerk();
  const S: Skin = (t, w) => {
    const n = cloud(w[0] / 5, w[1] / 5, w[2] / 5, 41);
    t.l += n > 0.62 ? 0.12 : n < 0.36 ? -0.14 : 0;
    // Risse, durch die man hineinsieht; unten reißt ihn die Luft auf
    const c = Math.abs(cloud(w[0] / 5.4 + 9, w[1] / 5.4, w[2] / 5.4, 42) - 0.5),
      hot = Math.max(0, 9 - w[1]) / 9;
    if (c < 0.032 + hot * 0.07) return LOHE[Math.min(4, Math.round(1.2 + (0.05 - c) * 34 + hot * 2.4))];
    if (c < 0.075) t.l -= 0.2;
  };
  b.orb([0, 15, 0], [14, 13, 12], ROCK, S, { group: 1 });
  b.orb([-7, 20, 4], [7.4, 7, 7], ROCK, S, { group: 1 });
  b.orb([8, 12, 5], [7, 8, 7], ROCK, S, { group: 1 });
  b.orb([3, 23, 1], [8, 6, 7], ROCK, S, { group: 1 });
  p.blit(plate(b, 44, 80, { ay: 78, tilt: 0 }), 0, 0);
  return p;
}

/** Einschlagsmal: ein Ring, der sich zuzieht (wird eingefärbt) – darin Dornen, Runen und das Zeichen der Hölle */
function mal(): Pix {
  const N = 96,
    p = new Pix(N, N),
    W = hex('#ffffff');
  const seg = (x: number, y: number, a: number, b: number, c: number, d: number): number => {
    const k = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
    return Math.hypot(x - a - (c - a) * k, y - b - (d - b) * k);
  };
  // Dreizack, die Spitze nach unten: Schaft, Querholz, drei Zinken mit Widerhaken
  const zug: [number, number, number, number][] = [[48, 21, 48, 74], [40, 28, 56, 28], [36, 50, 36, 62], [60, 50, 60, 62], [36, 50, 40, 45], [60, 50, 56, 45], [40, 45, 56, 45]];
  for (const x of [36, 48, 60]) {
    const y = x === 48 ? 75 : 64;
    zug.push([x - 3.4, y - 5, x, y], [x + 3.4, y - 5, x, y]);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + 0.5,
      Y = y + 0.5;
    const dx = X - 48,
      dy = Y - 48,
      d = Math.hypot(dx, dy),
      a = (Math.atan2(dy, dx) / (Math.PI * 2) + 1) % 1;
    // außen ein Dornenkranz: 24 Zacken, jeder schräg geschliffen
    const u = (a * 24) % 1;
    if (d < 47 - 5.4 * u && d > 42.4) p.set(x, y, W);
    else if (d < 41 && d > 39.8 && (a * 72) % 1 < 0.7) p.set(x, y, W);
    // innen zwei dünne Ringe, dazwischen zwölf Runen aus je drei Strichen
    else if ((d < 32 && d > 30.7) || (d < 38 && d > 37.1)) p.set(x, y, W);
    else if (d > 32 && d < 37.2) {
      const k = Math.floor(a * 12),
        t = ((a * 12) % 1) * 17.6 - 8.8,
        r = d - 34.6;
      const s = (k * 5) % 4;
      if (Math.abs(t) < 0.62 || (Math.abs(t) < 3 && Math.abs(r - (s - 1.5) * 0.5 - t * (s & 1 ? 0.5 : -0.5)) < 0.62) || (s > 1 && Math.abs(Math.abs(t) - 3) < 0.6 && Math.abs(r) < 1.6)) p.set(x, y, W);
    } else if (d < 30.7 && zug.some(([q, b, c, e]) => seg(X, Y, q, b, c, e) < 1.05)) p.set(x, y, W);
  }
  return p;
}

// ---------------------------------------------------------------- Anzeige

/** Flammen am unteren Bildrand: so sieht es aus, wenn man selbst brennt. Kachelt seitlich. */
function saum(f: number): Pix {
  const p = new Pix(96, 60);
  const Z = Array.from({ length: 9 }, (_, k) => {
    const n = (s: number): number => cloud(k * 3.7, f * 5.3, 0, s);
    return { x: 5 + k * 10.7 + n(61) * 5, w: 17 + n(62) * 12, h: 22 + n(63) * 36, sway: n(64) * 1.6 - 0.8, seed: 40 + k * 3 + f };
  });
  lohe(p, 59, Z, f, LOHE, true);
  // der Fuß ist geschlossen: dort steht man selbst im Feuer
  for (let x = 0; x < 96; x++) {
    const a = (x / 96) * Math.PI * 2,
      n = cloud(20 + Math.cos(a) * 3, 20 + Math.sin(a) * 3, f, 65);
    for (let y = Math.round(55 - n * 4); y < 60; y++) p.set(x, y, LOHE[3]);
  }
  return p;
}

/** Zeichen der Glut im HUD (wird eingefärbt) */
function glutIcon(): Pix {
  const p = new Pix(7, 9);
  p.stamp(0, 0, ['...X...', '...XX..', '..XXX..', '.XXXX.X', '.XXXXXX', 'XXX.XXX', 'XX...XX', 'XX...XX', '.XXXXX.'], { X: hex('#ffffff') });
  return p;
}

export function hellSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  for (let f = 0; f < 3; f++) {
    s['hbrand' + f] = brand(f);
    s['hsaum' + f] = saum(f);
  }
  for (let f = 0; f < 2; f++) {
    s['pech' + f] = feuerball(f);
    s['hbrocken' + f] = brocken(f);
  }
  s.hmal = mal();
  s.gluticon = glutIcon();
  return s;
}
