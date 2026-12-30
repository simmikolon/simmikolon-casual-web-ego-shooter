// Die Beute in voller Feinheit: Herz, Rausch, Schutzsiegel, Eisstern, Segen, die sechs Kerne und die Ampullen fürs Relikt (gezeichnet in
// game/draw/loot.ts). Es sind Zeichen: man muss sie im Lauf auf einen Blick erkennen, darum bleiben Umriss und Farbe schlicht und satt. Fein
// ist, was darin steckt – Schliff, Adern, Glas, das spiegelt. Die Anzeige und die Krone der Waffe haben ihre eigenen, kleinen (art/sprites.ts).
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { hitze, type Zunge } from './feuer';
import { cloud, TAU, type Deko } from './werkzeug';

const OUT = hex('#0a0612');
const WEISS = emi('#ffffff');

/**
 * Ein Metall, ein Glas: seine Töne vom Schatten zum Licht. Von selbst leuchten nur die hellsten (ab `glut`), sonst ginge aus der Nähe die
 * ganze Zeichnung im Schein unter; dass Beute von weitem im Ganzen leuchtet, macht draw/loot.ts.
 */
export type Stoff = { R: Col[]; glut: number };
export const stoff = (glut: number, ...c: string[]): Stoff => ({ R: ramp(...c), glut });
/** Ton l (0 = der dunkelste) */
export const ton = (s: Stoff, l: number): Col => {
  const i = clamp(Math.round(l), 0, s.R.length - 1);
  return i >= s.glut ? emi(s.R[i]) : s.R[i];
};

export type Form = (x: number, y: number) => boolean;

/** Wie weit es von jedem Punkt bis zum Rand der Form ist (0 = draußen) */
function tiefe(w: number, h: number, drin: Form): Float32Array {
  const D = new Float32Array(w * h);
  const aus: [number, number][] = [];
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) if (x < 0 || y < 0 || x >= w || y >= h || !drin(x + 0.5, y + 0.5)) aus.push([x, y]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (drin(x + 0.5, y + 0.5)) D[y * w + x] = Math.min(...aus.map(([u, v]) => Math.hypot(u - x, v - y)));
  return D;
}

/** Wie hell eine Fläche steht, die so ansteigt (gx nach rechts, gy nach unten): das Licht kommt von links oben. -1..1 */
const licht = (gx: number, gy: number): number => (gx * 0.55 + gy * 0.72 + 0.42) / Math.hypot(gx, gy, 1);

/** Bläht eine Form auf, bis sie rund ist (rund = so viele Punkte vom Rand bis zum Scheitel), und lässt sich zu jedem Punkt Licht und Tiefe sagen */
export function prall(p: Pix, drin: Form, rund: number, malt: (x: number, y: number, l: number, d: number) => Col | void): void {
  const { w, h } = p;
  const D = tiefe(w, h, drin);
  const H = D.map((d) => (d ? rund * Math.sqrt(1 - (1 - Math.min(1, (d - 0.4) / rund)) ** 2) : 0));
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : H[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = D[y * w + x];
    if (!d) continue;
    const c = malt(x, y, licht((at(x + 1, y) - at(x - 1, y)) / 2, (at(x, y + 1) - at(x, y - 1)) / 2), d);
    if (c !== undefined) p.set(x, y, c);
  }
}

/** Abstand eines Punkts zu der Strecke von a nach b, und wo auf ihr (0..1) */
export const strecke = (x: number, y: number, ax: number, ay: number, bx: number, by: number): [number, number] => {
  const dx = bx - ax,
    dy = by - ay;
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t];
};

/** Liegt der Punkt in diesem Vieleck? */
const vieleck = (P: [number, number][]): Form => (x, y) => {
  let in_ = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[i],
      [bx, by] = P[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) in_ = !in_;
  }
  return in_;
};

/** Ein Funkeln: Kreuz mit Armen von r Punkten */
function funkel(p: Pix, x: number, y: number, r: number, hell: Col, matt: Col): void {
  for (let k = 1; k <= r; k++) for (const [u, v] of [[k, 0], [-k, 0], [0, k], [0, -k]]) p.set(x + u, y + v, k === r ? matt : hell);
  p.set(x, y, WEISS);
}

// ---------------------------------------------------------------- Herz

const FLEISCH = stoff(7, '#4a0618', '#7c0c28', '#a81438', '#d8264a', '#ff3b5c', '#ff6a82', '#ff9db0', '#ffd6dd');

/** Ein pralles Herz, nass; Adern liegen darauf */
function herz(): Pix {
  const p = new Pix(30, 26);
  const drin: Form = (x, y) => {
    const u = Math.abs(x - 15);
    if (Math.hypot(u - 6.6, y - 8.4) < 7.3) return true;
    return y >= 7 && u < 13.9 * (1 - (Math.max(0, y - 8.4) / 16.4) ** 1.5);
  };
  // die Adern: Linienzüge von der Kerbe über beide Kammern
  const ADERN: [number, number][][] = [
    [[15.5, 5.5], [15.5, 8.5], [18.5, 11.5], [18.5, 14.5], [16.5, 17.5], [16.5, 20.5]],
    [[18.5, 12.5], [22.5, 12.5], [24.5, 14.5]],
    [[15.5, 8.5], [12.5, 11.5], [8.5, 12.5], [6.5, 14.5]],
    [[11.5, 12.5], [11.5, 16.5]],
  ];
  prall(p, drin, 10, (x, y, l, d) => {
    let k = 2.5 + l * 3.4;
    // unten rechts fängt der Rand noch einmal Schein
    if (d < 2.4 && x + y > 31) k += 1;
    for (const A of ADERN) for (let i = 0; i + 1 < A.length; i++) {
      if (strecke(x + 0.5, y + 0.5, ...A[i], ...A[i + 1])[0] < 0.5) k = Math.max(0.6, k * 0.62);
    }
    return ton(FLEISCH, k - 0.3);
  });
  p.outline(OUT);
  // Glanz: nass, ein großer Fleck und ein Tropfen
  for (const [x, y, w] of [[6, 4, 3], [5, 5, 4], [4, 6, 3], [4, 7, 2], [4, 10, 1], [19, 4, 2]]) p.rect(x, y, w, 1, WEISS);
  return p;
}

// ---------------------------------------------------------------- Rausch

const GELB = stoff(6, '#8a3c04', '#c87408', '#ffab1c', '#ffd62e', '#ffe94d', '#fff5a0', '#ffffff');

/** Zwei Pfeilspitzen übereinander, aufwärts: glühend geschliffen, ringsum magentafarbener Schein */
function rausch(): Pix {
  const p = new Pix(26, 30);
  const DICK = 6.6;
  for (const y0 of [14, 4]) {
    const spitze = new Pix(26, 30);
    for (let y = 0; y < 30; y++) for (let x = 0; x < 26; x++) {
      const dx = x + 0.5 - 13,
        u = Math.abs(dx),
        q = y + 0.5 - y0 - u;
      // die Enden sind schräg angeschliffen
      if (q < 0 || q >= DICK || u > 10 || y + 0.5 - y0 > 13.4 - (u > 8.6 ? (u - 8.6) * 0.8 : 0)) continue;
      // Grat in der Mitte der Klinge: darüber liegt sie im Licht, darunter im Schatten; die linke Hälfte ist heller
      const oben = q < 4;
      let k = q < 2 ? (dx < 0 ? 5 : 4) : oben ? 3 : dx < 0 ? 1.6 : 0.8;
      // zur Spitze hin weiß glühend
      if (u < 4.5) k += oben ? 2 : 1;
      spitze.set(x, y, ton(GELB, k));
    }
    spitze.outline(hex('#ff3df0'));
    p.blit(spitze, 0, 0);
  }
  p.outline(hex('#7c1a86'));
  return p;
}

// ---------------------------------------------------------------- Schutzsiegel

const STAHL = stoff(5, '#173a78', '#2b62b4', '#4a90e6', '#6fb4ff', '#b9dcff', '#ffffff');
const BLAU = stoff(9, '#081634', '#0d2350', '#12306b', '#1a448e', '#2560b8');

/** Ein Schild aus blauem Glas in stählernem Rahmen, darin ein weißes Kreuz, das durch das Glas scheint */
function schild(): Pix {
  const p = new Pix(26, 30);
  const drin: Form = (x, y) => {
    const u = Math.abs(x - 13);
    if (y < 2 + Math.max(0, 1.2 - u * 0.4) || u > 11) return false;
    return y < 14 || u < 11 * (1 - ((y - 14) / 14.6) ** 1.75);
  };
  const D = tiefe(26, 30, drin);
  const kreuz = (x: number, y: number): number => {
    const u = Math.abs(x - 13),
      v = y - 10.8;
    // zu den Enden hin werden die Arme breiter
    const hoch = v > -6 && v < 8.4 ? 1 + 0.1 * Math.abs(v) - u : -9,
      quer = u < 5.4 ? 1 + 0.1 * u - Math.abs(v) : -9;
    return Math.max(hoch, quer);
  };
  prall(p, drin, 3.2, (x, y, l, d) => {
    if (d < 3.4) {
      // Rahmen: gewölbt, innen eine dunkle Kehle
      if (d > 2.7) return ton(BLAU, 0);
      return ton(STAHL, 1.9 + l * 2.6);
    }
    const q = kreuz(x + 0.5, y + 0.5);
    if (q > 0) return q > 0.55 ? WEISS : emi('#cfe6ff');
    // das Glas: oben dunkel, unten steht Licht darin; zwei schräge Spiegelungen; um das Kreuz ein Schein
    let k = 1 + y / 16 + (cloud(x / 5, y / 6, 0, 811) - 0.5) * 1.1;
    const s = x + y * 0.8;
    if ((s > 11 && s < 15) || (s > 26 && s < 28)) k += 1;
    if (q > -1.7) k += 1.6;
    if (D[y * 26 + x] < 4.4) k -= 0.8;
    return ton(BLAU, k);
  });
  p.outline(OUT);
  // der Glanz auf seiner Ecke
  for (const [x, y] of [[3, 3], [4, 3], [3, 4], [5, 3], [3, 5]]) p.set(x, y, WEISS);
  return p;
}

// ---------------------------------------------------------------- Eisstern

const EIS = stoff(5, '#123f70', '#2270b2', '#419ede', '#74c8f8', '#b4e8ff', '#ffffff');

/** Ein Stern aus sechs Eisnadeln mit Widerhaken, jede mit einem Grat; an wechselnden Spitzen blitzt er */
function eisstern(f: number): Pix {
  const p = new Pix(30, 30);
  const C = 15;
  const nadel = (ax: number, ay: number, a: number, L: number, w: number): void => {
    const dx = Math.cos(a),
      dy = Math.sin(a);
    for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) {
      const X = x + 0.5 - ax,
        Y = y + 0.5 - ay;
      const t = X * dx + Y * dy,
        s = X * dy - Y * dx;
      const half = w * (t < L * 0.72 ? 1 : (1 - t / L) / 0.28) + 0.28;
      if (t < -0.3 || t > L || Math.abs(s) > half) continue;
      // die Seite, die nach links oben schaut, ist hell
      const n = Math.sign(s) * (dy * -0.6 + dx * 0.76);
      p.set(x, y, ton(EIS, Math.abs(s) < 0.45 ? 3 : 1.5 + n * 1.6 + (t > L * 0.8 ? 1.2 : 0)));
    }
  };
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + Math.PI / 2;
    for (const [r, L] of [[7.4, 4.6], [4.4, 2.6]]) for (const s of [-1, 1]) nadel(C + Math.cos(a) * r, C + Math.sin(a) * r, a + s * 0.95, L, 0.5);
  }
  for (let k = 0; k < 6; k++) nadel(C, C, (k / 6) * TAU + Math.PI / 2, 13.2, 1.05);
  // in der Mitte ein geschliffener Stein: sechs Flächen
  for (let y = 10; y < 20; y++) for (let x = 10; x < 20; x++) {
    const X = x + 0.5 - C,
      Y = y + 0.5 - C;
    const a = Math.atan2(Y, X),
      i = Math.floor((a / TAU) * 6 + 6),
      m = ((i + 0.5) / 6) * TAU;
    const r = X * Math.cos(m) + Y * Math.sin(m);
    if (r > 3.5) continue;
    p.set(x, y, r < 1.2 ? WEISS : ton(EIS, 2.2 - Math.cos(m) * 1.1 - Math.sin(m) * 1.6));
  }
  p.outline(OUT);
  for (let k = f; k < 6; k += 2) {
    const a = (k / 6) * TAU + Math.PI / 2;
    funkel(p, Math.floor(C + Math.cos(a) * 11.2), Math.floor(C + Math.sin(a) * 11.2), 2, emi(EIS.R[4]), emi(EIS.R[3]));
  }
  return p;
}

// ---------------------------------------------------------------- Segen

const SEGEN = stoff(6, '#38126c', '#5c24a0', '#8038c8', '#a454ea', '#c77dff', '#f0c8ff', '#ffffff');

/** Ein vierzackiger Stern, geschliffen: jede Zacke hat eine helle und eine dunkle Seite. Er atmet, und zwischen den Zacken stehen Strahlen */
function segen(f: number): Pix {
  const p = new Pix(30, 30);
  const C = 15,
    R = f ? 13.6 : 11.6;
  const astro = (x: number, y: number, r: number): number => (Math.abs(x) / r) ** 0.6 + (Math.abs(y) / r) ** 0.6;
  for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) {
    const X = x + 0.5 - C,
      Y = y + 0.5 - C;
    const v = astro(X, Y, R),
      // der kleine Stern dahinter, um 45 Grad gedreht
      w = astro((X + Y) * 0.707, (X - Y) * 0.707, f ? 8.4 : 7.2);
    // (die Spitzen sind zwei Punkte breit, sonst fielen sie weg)
    if (v <= 1.03 || (Math.min(Math.abs(X), Math.abs(Y)) < 1 && Math.max(Math.abs(X), Math.abs(Y)) < R - 1)) {
      const quer = Math.abs(X) > Math.abs(Y);
      // die Seite der Zacke, die ins Licht schaut
      const hell = quer ? Y < 0 : X < 0;
      p.set(x, y, v < 0.42 ? WEISS : ton(SEGEN, (hell ? 3.4 : 1.2) + (0.86 - Math.min(1, v)) * 4));
    } else if (w <= 1.02) p.set(x, y, ton(SEGEN, 1.8 - w * 1.4 + (X + Y < 0 ? 0.7 : 0)));
  }
  p.outline(OUT);
  // kurze schräge Strahlen, die mit ihm ausschlagen
  const d = f ? 9 : 7;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const X = C + (sx > 0 ? d - 1 : -d),
      Y = C + (sy > 0 ? d - 1 : -d);
    p.set(X, Y, emi(SEGEN.R[5]));
    p.set(X - sx, Y - sy, emi(SEGEN.R[3]));
    p.set(X + sx, Y + sy, emi(SEGEN.R[2]));
  }
  return p;
}

// ---------------------------------------------------------------- Kerne

/** Was in einem Kern steckt: seine Farbe, die des Zeichens, das dunkle Glas dahinter – und wie das Zeichen aussieht, auf 18 × 18 Punkten */
interface Kern {
  rand: string;
  zeichen: string;
  dunkel: string;
  malt: (p: Pix, f: number, T: Stoff) => void;
}

const misch = (a: string, b: string, k: number): string => {
  const [A, B] = [hex(a), hex(b)];
  const m = (s: number): number => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k);
  return '#' + ((m(16) << 16) | (m(8) << 8) | m(0)).toString(16).padStart(6, '0');
};

/** Drei Patronen, die mittlere steht vorn: spitzes Geschoss, Rille, Hülse, Rand */
function patronen(p: Pix, _f: number, T: Stoff): void {
  for (const [c, y0, y1] of [[2.5, 2, 16], [14.5, 2, 16], [8.5, 0, 18]]) for (let y = y0; y < y1; y++) {
    const t = y - y0,
      fuss = y1 - 1 - y;
    for (let u = -2; u <= 2; u++) {
      if (Math.abs(u) > (t < 1 ? 0 : t < 4 ? 1 : 2)) continue;
      // links blank, rechts im Schatten; das Geschoss ist heller als die Hülse
      let k = [2.8, 5, 3, 1.8, 0.8][u + 2] + (t < 7 ? 0.8 : -0.2);
      if (t === 7) k = 0.8;
      else if (t === 8) k += 1.8;
      else if (fuss === 2) k = 0.8;
      p.set(Math.floor(c) + u, y, ton(T, k));
    }
  }
}

const KERNE: Record<string, Kern> = {
  // Blitz: weiß in der Mitte; jedes zweite Bild schlägt er zur Seite aus
  arc: { rand: '#2fd6ff', zeichen: '#c8faff', dunkel: '#06202e', malt(p, f, T) {
    prall(p, vieleck([[10.4, 0], [15, 0], [10.8, 6.4], [14.8, 6.4], [3.2, 18], [7, 9.8], [3.4, 9.8]]), 3, (_x, _y, l, d) => (d > 1.6 ? WEISS : ton(T, 3 + l * 1.6)));
    const zweig = f ? [[14, 9], [15, 10], [15, 11], [16, 12]] : [[4, 5], [3, 4], [2, 4], [1, 3]];
    for (const [x, y] of zweig) p.set(x, y, ton(T, 4));
  } },
  // Bombe mit brennender Lunte
  blast: { rand: '#ffe14d', zeichen: '#ffc83a', dunkel: '#302406', malt(p, f, T) {
    // der Leib, oben rechts der Stutzen mit einem Ring
    prall(p, (x, y) => Math.hypot(x - 6.8, y - 11.2) < 5.9 || strecke(x, y, 9.6, 8.2, 11.6, 6)[0] < 1.9, 5.4, (x, y, l, d) => {
      const steg = strecke(x + 0.5, y + 0.5, 10.2, 5, 13, 7.6)[0] < 0.75;
      return ton(T, steg ? 5 : 1.9 + l * 2.8 + (d < 1.6 && x + y > 20 ? 0.7 : 0));
    });
    for (const [x, y] of [[3, 8], [4, 7], [3, 9], [5, 7]]) p.set(x, y, WEISS);
    for (const [x, y] of [[12, 5], [13, 4], [13, 3]]) p.set(x, y, ton(T, 4));
    funkel(p, 14, 2, f ? 3 : 2, WEISS, ton(T, 5));
    for (const [x, y] of f ? [[12, 0], [16, 4]] : [[16, 0], [16, 4], [12, 0]]) p.set(x, y, ton(T, 5));
  } },
  // zwei Bolzen hintereinander, jeder zieht einen Schweif
  plasma: { rand: '#ff5be6', zeichen: '#ffd2f8', dunkel: '#300628', malt(p, f, T) {
    for (const [cx, cy, s] of [[13.4, 4.4, 0], [5.4, 12.4, 1]]) for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
      const X = x + 0.5 - cx,
        Y = y + 0.5 - cy;
      const r = Math.hypot(X, Y);
      const t = (-X + Y) * 0.707,
        q = Math.abs(X + Y) * 0.707;
      // der Schweif zerfasert nach links unten
      const zug = t > 0 && t < 9 ? 3.4 * (1 - t / 9) - q + (cloud(x / 1.6 + f * 3, y / 1.6, s, 821) - 0.5) * 2.6 : -1;
      if (r < 3.8) p.set(x, y, r < 1.7 ? WEISS : ton(T, r < 2.7 ? 4 : X + Y < 0 ? 3 : 1.8));
      else if (zug > 0) p.set(x, y, ton(T, 1.4 + zug * 1.4));
    }
  } },
  // Sägeblatt mit schrägen Zähnen, es dreht sich
  saw: { rand: '#ff3a44', zeichen: '#ffc2c6', dunkel: '#30060a', malt(p, f, T) {
    const N = 8;
    for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
      const X = x + 0.5 - 9,
        Y = y + 0.5 - 9;
      const a = (Math.atan2(Y, X) / TAU) * N + 16 + f / 2,
        z = a - Math.floor(a);
      const r = Math.hypot(X, Y);
      if (r > 5.6 + 3.2 * z || r < 1.5) continue;
      // Schliff in Ringen, die Zähne vorn blank
      let k = 2.8 - (X + Y) * 0.2;
      if (r > 5.4) k = 2 + z * 2.6;
      else if (r > 4.4) k -= 1.5;
      else if (r < 2.6) k += 1.3;
      p.set(x, y, ton(T, k));
    }
  } },
  // Flamme mit weißem Kern
  burn: { rand: '#ff7a1e', zeichen: '#ffd166', dunkel: '#2e1006', malt(p, f, T) {
    const Z: Zunge[] = [{ x: 9, w: 11.5, h: 18, sway: 0.1, seed: 3 }, { x: 13, w: 5.4, h: 10, sway: 0.5, seed: 5 }, { x: 4.6, w: 5, h: 8.4, sway: -0.5, seed: 8 }];
    for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
      const q = Math.max(...Z.map((z) => hitze(z, x + 0.5 - z.x, 17.5 - y, f)));
      if (q > 0.09) p.set(x, y, q > 0.97 ? WEISS : ton(T, 0.3 + q * 4.8));
    }
  } },
  lead: { rand: '#9be83a', zeichen: '#efffc4', dunkel: '#142a06', malt: patronen },
};

/** Ein Kern: eine Glaskugel in ihrer Farbe, in ihr steht das leuchtende Zeichen; ringsum funkelt es */
function kern(art: string, f: number): Pix {
  const { rand, zeichen, dunkel, malt } = KERNE[art];
  const p = new Pix(34, 34);
  const C = 17;
  const reif = stoff(4, misch(rand, dunkel, 0.72), misch(rand, dunkel, 0.36), rand, misch(rand, zeichen, 0.6), '#ffffff'),
    glas = stoff(9, misch(dunkel, '#000000', 0.45), dunkel, misch(dunkel, rand, 0.1), misch(dunkel, rand, 0.2));
  for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) {
    const X = x + 0.5 - C,
      Y = y + 0.5 - C;
    const r = Math.hypot(X, Y),
      hin = (-X * 0.6 - Y * 0.8) / (r || 1);
    if (r > 13.4) continue;
    if (r > 10.6) {
      // der Reif: außen fällt er ab, links oben steht er im Licht
      const s = (r - 12) / 1.4;
      p.set(x, y, ton(reif, 2 + hin * (s > 0 ? 1.5 : -1) + (Math.abs(s) < 0.4 ? 0.5 : 0) - (s > 0.6 ? 0.5 : 0)));
    } else {
      // Schwaden im Glas, um das Zeichen ein Schein; am Rand ist es tief dunkel
      const n = cloud(x / 5 + f * 0.4, y / 5 - f * 0.4, 0, 830 + art.length);
      p.set(x, y, ton(glas, r > 9.7 ? 0 : 1.5 - r * 0.1 + (n - 0.5) * 2.2));
    }
  }
  const z = new Pix(18, 18);
  malt(z, f, stoff(5, misch(rand, dunkel, 0.6), misch(rand, dunkel, 0.25), rand, misch(rand, zeichen, 0.5), zeichen, misch(zeichen, '#ffffff', 0.5), '#ffffff'));
  // ringsum einen Punkt dunkel, damit es sich vom Glas abhebt
  z.outline(glas.R[0]);
  p.blit(z, 8, 8);
  // das Glas darüber: links oben spiegelt es, unten rechts kommt Licht heraus
  for (let a = 3.5; a < 4.75; a += 0.03) {
    p.set(C + Math.cos(a) * 9.3, C + Math.sin(a) * 9.3, emi(misch(rand, '#ffffff', a < 3.7 || a > 4.5 ? 0.35 : 0.8)));
    if (a > 3.75 && a < 4.35) p.set(C + Math.cos(a) * 12, C + Math.sin(a) * 12, WEISS);
  }
  for (let a = 0.45; a < 1.2; a += 0.03) p.set(C + Math.cos(a) * 9.6, C + Math.sin(a) * 9.6, hex(misch(dunkel, rand, 0.55)));
  p.outline(OUT);
  const hell = emi(zeichen),
    matt = emi(rand);
  for (const [x, y, r] of f ? [[2, 5, 1], [30, 27, 2], [27, 2, 1]] : [[30, 6, 2], [3, 27, 1], [6, 31, 1]]) funkel(p, x, y, r, hell, matt);
  return p;
}

// ---------------------------------------------------------------- Ampullen

const MESSING = stoff(9, '#3c200c', '#6b4218', '#9c6426', '#c98a34', '#ffd98a', '#fff3cc');
const GRAU = ramp('#4c4c4c', '#7e7e7e', '#a6a6a6', '#c8c8c8', '#e4e4e4', '#ffffff');
/** Mitte jeder der drei Ampullen im Bild des Glases, und wie breit sie in jeder Höhe ist (von oben) */
const AMPULLEN = [3, 9, 15];
const breit = (y: number): number => (y < 1 ? 0.6 : y < 4 ? 1.1 : y < 6 ? 1.6 : 2.6);
/** Zeilen, in denen die beiden Bänder sitzen */
const band = (y: number): boolean => (y >= 8 && y < 12) || (y >= 18 && y < 22);

/** Das Glas mit dem, was darin schwimmt: weiß, denn es bekommt erst im Spiel die Farbe des Kerns */
function ampullenGlas(): Pix {
  const p = new Pix(18, 22);
  AMPULLEN.forEach((c, k) => {
    for (let y = 0; y < 22; y++) if (!band(y)) for (let x = 0; x < 18; x++) {
      const u = x + 0.5 - c;
      if (Math.abs(u) > breit(y)) continue;
      // oben leeres Glas, darunter die Flüssigkeit; ihr Spiegel steht in jeder ein wenig anders
      const voll = y >= 5 + (k === 1 ? 1 : 0);
      let l = voll ? 2.2 - u * 0.8 : 1.3 - u * 0.6;
      if (x === Math.floor(c) - 1 && y > 5) l = 4.6;
      if (y === 5 + (k === 1 ? 1 : 0)) l = 5;
      if (blase(x, y, k)) l = 5;
      p.set(x, y, GRAU[clamp(Math.round(l), 0, 5)]);
    }
  });
  return p;
}
/** Bläschen, die darin aufsteigen */
const blase = (x: number, y: number, k: number): boolean => [[4, 15], [3, 7], [10, 13], [9, 16], [16, 14], [15, 17]].some(([a, b], i) => i >> 1 === k && a === x && b === y);

/** Die Klammer für drei Ampullen: zwei Bänder aus Messing, die sich um jede wölben, unten ihre Kappen – dazu, was vom Glas dunkel und was darauf Glanz ist */
function ampullen(): Pix {
  const p = new Pix(22, 26);
  // (das Glas liegt zwei Punkte weiter innen; hier entsteht nur sein Umriss)
  const g = new Pix(22, 26);
  for (const c of AMPULLEN) for (let y = 0; y < 22; y++) for (let x = 0; x < 22; x++) if (Math.abs(x - 2 + 0.5 - c) <= breit(y)) g.set(x, y + 2, OUT);
  p.blit(g, 0, 0);
  p.outline(OUT);
  for (const y0 of [10, 20]) for (let y = 0; y < 4; y++) for (let x = 1; x < 21; x++) {
    const m = (x + 0.5 - 2 + 60) % 6 - 3;
    let k = 2.4 - m * 0.75 + (y === 0 ? 1.2 : y === 3 ? -1.4 : 0);
    if (Math.abs(Math.abs(m) - 3) < 0.6) k -= 1.4;
    if (x < 2 || x > 19) k -= 1;
    p.set(x, y0 + y, ton(MESSING, k));
  }
  for (const c of AMPULLEN) for (let x = 0; x < 22; x++) {
    const u = x - 2 + 0.5 - c;
    if (Math.abs(u) <= 2) p.set(x, 24, ton(MESSING, 1.6 - u * 0.5));
  }
  p.outline(OUT);
  return p;
}

export const beuteDeko: Deko = {
  b_herz: herz,
  b_rausch: rausch,
  b_schild: schild,
  b_eis0: () => eisstern(0),
  b_eis1: () => eisstern(1),
  b_segen0: () => segen(0),
  b_segen1: () => segen(1),
  ...Object.fromEntries(Object.keys(KERNE).flatMap((k) => [0, 1].map((f) => [`b_kern_${k}${f}`, () => kern(k, f)]))),
  b_ampullen: ampullen,
  b_ampullen_glas: ampullenGlas,
};
