// Was durch die Luft fliegt, in voller Feinheit: Speichel, Fluch und Schlacke der Monster, ihre Kugeln, die Bolzen und Sägeblätter der Kerne
// und die Kette, an der der Schinder seinen Haken wirft. Man muss ihnen ausweichen, also bleiben sie auf einen Blick, was sie waren: dieselbe
// Farbe, dieselbe runde Gestalt. Fein ist, was sich darin regt. Selbst leuchtet nur der Kern, sonst ginge aus der Nähe alles im Schein unter;
// von weitem glühen sie im Ganzen (`away` in game/common.ts).
import { emi, hex, Pix, ramp } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { prall, stoff, strecke, ton } from './beute';
import { Bildwerk, cell, cloud, iron, plate, rot, TAU, turn, type Deko, type Skin, type V3 } from './werkzeug';

/** Bilder je Umlauf */
export const FLUG_BILDER = 4;

const reihe = (name: string, make: (f: number) => Pix, n = FLUG_BILDER): Deko => Object.fromEntries(Array.from({ length: n }, (_, f) => [name + f, () => make(f)]));

// ---------------------------------------------------------------- Speichel

const SCHLEIM = stoff(5, '#081c06', '#12380c', '#215f14', '#37901e', '#63c42a', '#a8f04a', '#e4ffb0');

/** Ein Klumpen Schleim: er wabert, zieht Fäden und verliert Tropfen; in ihm treiben Blasen */
function speichel(f: number): Pix {
  const p = new Pix(24, 24);
  const ph = (f / FLUG_BILDER) * TAU;
  // Tropfen: Winkel, Abstand, Halbmesser – sie hängen an Fäden und schwingen mit
  const T = [[2.5, 10.4, 1.6], [0.9, 10.2, 1.3], [4.5, 10.4, 1.4], [5.8, 9.8, 1]].map(([a, d, r], i) => {
    const D = d + Math.sin(ph + i * 1.9) * 0.9,
      A = a + Math.cos(ph + i) * 0.12;
    return [12 + Math.cos(A) * D, 12 + Math.sin(A) * D, r] as const;
  });
  prall(p, (x, y) => {
    const a = Math.atan2(y - 12, x - 12),
      d = Math.hypot(x - 12, y - 12);
    if (d < 8.5 + 0.45 * Math.sin(a * 3 + ph) + 0.5 * Math.sin(a * 5 - ph * 2)) return true;
    return T.some(([tx, ty, r]) => {
      if (Math.hypot(x - tx, y - ty) < r) return true;
      const [n, t] = strecke(x, y, 12, 12, tx, ty);
      return n < 0.5 + 1.2 * (1 - t) ** 2 + r * 0.3 * t;
    });
  }, 8.2, (x, y, l, d) => {
    const dx = x + 0.5 - 12,
      dy = y + 0.5 - 12;
    if (d < 1.05) return ton(SCHLEIM, l > 0.25 ? 2 : 1);
    // zäh und durchscheinend: das Licht tritt unten rechts wieder aus, innen steht der helle Kern
    let q = 1.9 + l * 1.7 + clamp((dx + dy) / 15, 0, 0.8);
    q += 2.5 * clamp(1 - Math.hypot(dx - Math.cos(ph) * 0.8, dy + 0.4) / 6.4, 0, 1);
    q += (cloud(x / 2.6 + Math.cos(ph) * 0.5, y / 2.1 + Math.sin(ph) * 0.5, 0, 701) - 0.5) * 1.3;
    // Blasen: dunkler Bauch, oben links ein Glanz
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + 0.5 + ph * 0.25 * (k & 1 ? 1 : -1),
        bx = Math.cos(a) * (4 + k),
        by = Math.sin(a) * (3.6 + k * 0.8),
        r = 1.5 - k * 0.16,
        e = Math.hypot(dx - bx, dy - by);
      if (e < r) q = dx - bx + dy - by < -r * 0.7 ? 5 : q - 1.5;
    }
    // der nasse Glanz
    if (Math.hypot(dx + 3.8, (dy + 4.6) * 1.4) < 1.6) q = 6;
    return ton(SCHLEIM, q);
  });
  // was sich ganz gelöst hat
  for (let k = 0; k < 2; k++) {
    const t = (f / FLUG_BILDER + k * 0.5) % 1,
      a = 1.6 + k * 2.6;
    p.set(12 + Math.cos(a) * (9.8 + t * 2), 12 + Math.sin(a) * (9.8 + t * 2), ton(SCHLEIM, t < 0.5 ? 4 : 3));
  }
  return p;
}

// ---------------------------------------------------------------- Fluch

const FLUCH = stoff(5, '#1a0320', '#3c0748', '#6c1074', '#a01c9e', '#d034c8', '#ff6cf0', '#ffc8fa');

/** Der gewöhnliche Fluch: um einen gleißenden Kern jagen vier Schweife, außen reißen sie ab */
function fluch(f: number): Pix {
  const p = new Pix(24, 24);
  // (vier gleiche Schweife: nach vier Bildern steht jeder, wo der nächste begann)
  const dreh = (f / FLUG_BILDER) * (TAU / 4);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x + 0.5 - 12,
      dy = y + 0.5 - 12,
      d = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx) - dreh;
    // vom Kern aus nach hinten gebogen
    const s = Math.cos(4 * (a + d * 0.19)),
      z = Math.cos(8 * (a + d * 0.31) + 1);
    let q = 6.2 - d * 0.56 + s * clamp(d / 7, 0, 1) * 2.1 + z * 0.5 * clamp(d / 8, 0, 1);
    if (d < 3) q = Math.max(q, 6 - d * 0.6);
    if (d > 11.8 || q < 0.15) continue;
    // zwischen den Schweifen ist es schwarz: das macht sie scharf
    p.set(x, y, ton(FLUCH, q < 1 ? 0 : q));
  }
  return p;
}

// ---------------------------------------------------------------- Schlacke

const KRUSTE = ramp('#070403', '#150a07', '#28130c', '#3f2013', '#5c331f');
const GLUT = ['#7a1c04', '#c83e08', '#fa6c10', '#ff962a', '#ffd86a'].map((c, i) => (i > 2 ? emi(c) : hex(c)));

/** Ein Klumpen Schlacke: außen Schollen, die schon hart sind, in den Fugen steht die Glut; er überschlägt sich */
function schlacke(f: number): Pix {
  const p = new Bildwerk();
  const M = rot(0, 24, 0),
    D = rot(0, 0, -(f / FLUG_BILDER) * 360);
  /** zurück in den Raum des Klumpens: dort liegen seine Schollen fest */
  const heim = (w: V3): V3 => {
    const v = [w[0], w[1] - 13, w[2]] as V3;
    return [D[0][0] * v[0] + D[0][1] * v[1], D[1][0] * v[0] + D[1][1] * v[1], v[2]];
  };
  const S: Skin = (t, w) => {
    const h0 = heim(w);
    // (verzogen gemessen, sonst wären die Fugen so gerade wie Nähte an einem Ball)
    const [x, y, z] = h0.map((v, i) => v + (cloud(h0[0] / 3 + i * 9, h0[1] / 3, h0[2] / 3, 704) - 0.5) * 5.4);
    // Schollen: die nächste von zwölf Mitten; wo zwei gleich nah sind, ist die Fuge
    let a = 99,
      b = 99,
      an = 0;
    for (let k = 0; k < 13; k++) {
      const h = 1 - (2 * (k + 0.5)) / 13,
        q = Math.sqrt(1 - h * h),
        n = k * 2.4 + 0.4;
      const d = Math.hypot(x - Math.cos(n) * q * 9.4, y - h * 9.4, z - Math.sin(n) * q * 9.4) * (0.86 + 0.3 * cell(k, 1, 0, 702));
      if (d < a) [b, a, an] = [a, d, k];
      else if (d < b) b = d;
    }
    const fuge = b - a;
    const breit = 0.6 + 1.2 * cloud(h0[0] / 4.4 + 7, h0[1] / 4.4, h0[2] / 4.4, 705);
    if (fuge < 1.7 * breit) return GLUT[fuge < 0.36 * breit ? 3 : fuge < 0.95 * breit ? 2 : fuge < 1.4 * breit ? 1 : 0];
    // eine Scholle fehlt: da sieht man bis ins Innere
    if (an === 4) return GLUT[a < 1.8 ? 4 : a < 3.1 ? 3 : 2];
    t.l += fuge < 2.5 * breit ? 0.24 : (cloud(x / 1.5, y / 1.5, z / 1.5, 703) - 0.5) * 0.7;
  };
  p.orb([0, 13, 0], [9.4, 8.6, 9], KRUSTE, S, { group: 1 });
  p.orb(turn(M, turn(D, [5.4, 4.6, 2])).map((v, i) => v + (i === 1 ? 13 : 0)) as V3, [4.6, 4.4, 4.2], KRUSTE, S, { group: 1 });
  p.orb(turn(D, [-6.4, -1.6, 2]).map((v, i) => v + (i === 1 ? 13 : 0)) as V3, [4.2, 4.2, 4.4], KRUSTE, S, { group: 1 });
  const o = plate(p, 28, 28, { ax: 14, ay: 27 });
  // Tropfen reißen ab: vorn der helle Kopf, dahinter ein Faden, der schon dunkel wird
  for (let k = 0; k < 4; k++) {
    const t = (f / FLUG_BILDER + k * 0.25) % 1,
      a = 0.7 + k * 1.57 + t * 0.4,
      d = 10.6 + t * 3.6;
    for (let i = 0; i < 3; i++) {
      const x = 14 + Math.cos(a - i * 0.07) * (d - i),
        y = 14 + Math.sin(a - i * 0.07) * (d - i);
      if (!o.has(Math.floor(x), Math.floor(y))) o.set(x, y, GLUT[i ? 2 - i : t < 0.6 ? 3 : 2]);
    }
  }
  return o;
}

// ---------------------------------------------------------------- Kugel

/** Eine Kugel im Flug: glühendes Blei, vom Lauf noch gezackt; darum brennt die Luft (für die Freikugel wird sie eingefärbt) */
function kugel(f: number): Pix {
  const p = new Pix(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const dx = x + 0.5 - 8,
      dy = y + 0.5 - 8,
      d = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx);
    const zunge = 5.2 + 3 * (cloud(Math.cos(a) * 2.6 + 5 + f * 7, Math.sin(a) * 2.6 + 5, 0, 708) - 0.3);
    if (d > zunge) continue;
    if (d < 3.9) {
      // das Blei: Glanz oben links, unten rechts schon dunkler
      const l = (-dx - dy) / 5.4;
      p.set(x, y, d < 1.7 ? emi('#fff0b0') : l > 0.2 ? emi('#ffc850') : l > -0.4 ? hex('#ee8c24') : hex('#b04c12'));
    } else p.set(x, y, d > zunge - 0.9 ? hex('#8a2c08') : d > zunge - 1.8 ? hex('#e05a10') : emi('#ff8a20'));
  }
  return p;
}

// ---------------------------------------------------------------- Plasmabolzen

const PLASMA = stoff(5, '#200420', '#4c0a42', '#7e166c', '#b02a98', '#d846bc', '#ff86ea', '#ffd8fa');

/** Plasmabolzen: ein gleißender Tropfen, über den Entladungen kriechen */
function bolzen(f: number): Pix {
  const p = new Pix(22, 22);
  const ph = (f / FLUG_BILDER) * TAU;
  for (let y = 0; y < 22; y++) for (let x = 0; x < 22; x++) {
    const dx = x + 0.5 - 11,
      dy = y + 0.5 - 11,
      a = Math.atan2(dy, dx),
      d = Math.hypot(dx * (1 + 0.05 * Math.cos(ph)), dy * (1 - 0.05 * Math.cos(ph)));
    if (d > 8.6 + 0.5 * Math.sin(a * 6 + ph)) continue;
    let q = 6.3 - d * 0.68 + (cloud(dx / 2.3 + 9 + Math.cos(ph), dy / 2.3 + 9 + Math.sin(ph), 0, 705) - 0.5) * 1.8;
    if (d > 7.6) q = Math.min(q, 1);
    // Glas: am Rand unten rechts ein zweites Licht
    else if (d > 6.2 && dx + dy > 5) q += 1.4;
    p.set(x, y, ton(PLASMA, q));
  }
  // Entladungen: jede läuft im Zickzack nach außen, von Bild zu Bild woanders
  for (let k = 0; k < 5; k++) {
    let a = k * (TAU / 5) + cell(f, k, 0, 706) * 0.9,
      x = 11 + Math.cos(a) * 4,
      y = 11 + Math.sin(a) * 4;
    for (let i = 0; i < 7 + (k & 1) * 2; i++) {
      a += (cell(f * 7 + i, k, 1, 706) - 0.5) * 1.5;
      x += Math.cos(a);
      y += Math.sin(a);
      p.set(x, y, ton(PLASMA, i < 4 ? 6 : i < 7 ? 5 : 4));
    }
  }
  return p;
}

/** Die Farben der Plasmakanone (art/waffen/arsenal/plasma.ts) */
const LADUNG = stoff(5, '#021018', '#053048', '#0a6590', '#16a4d4', '#4cd8fa', '#a4f4ff', '#f4ffff');

/** Ihre Kugel: eine Haut, über die es wogt, darin ein Kern, von dem Blitze zum Rand schlagen. (Sie kommt erst in den Atlas, wenn eine fliegt) */
export function ladung(f: number): Pix {
  const N = 32,
    M = N / 2,
    p = new Pix(N, N);
  const ph = (f / FLUG_BILDER) * TAU;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x + 0.5 - M,
      dy = y + 0.5 - M,
      a = Math.atan2(dy, dx),
      d = Math.hypot(dx, dy);
    const rand = 12.4 + 0.7 * Math.sin(a * 5 + ph) + 0.6 * Math.sin(a * 3 - ph);
    if (d > rand) continue;
    const w = cloud(dx / 3.4 + 9 + Math.cos(ph) * 1.2, dy / 3.4 + 9 + Math.sin(ph) * 1.2, 0, 711) - 0.5;
    // innen gleißt es, davor liegt eine dunkle Schale, der Rand leuchtet wieder
    let q = d < 5 ? 6.4 - d * 0.35 : 3.4 - (d - 5) * 0.3 + w * 3.4;
    if (rand - d < 1.2) q = 1;
    else if (rand - d < 2.8) q = 3.4 + w * 2;
    if (rand - d > 1.4 && d > 8 && dx + dy < -11) q = 5;
    p.set(x, y, ton(LADUNG, clamp(q, 0, 6)));
  }
  for (let k = 0; k < 6; k++) {
    let a = k * (TAU / 6) + cell(f, k, 0, 712) * 1.1,
      x = M + Math.cos(a) * 4,
      y = M + Math.sin(a) * 4;
    for (let i = 0; i < 9 + (k & 1) * 3; i++) {
      a += (cell(f * 7 + i, k, 1, 712) - 0.5) * 1.4;
      x += Math.cos(a);
      y += Math.sin(a);
      p.set(x, y, ton(LADUNG, i < 6 ? 6 : i < 9 ? 5 : 4));
    }
  }
  return p;
}

// ---------------------------------------------------------------- Sägeblatt

const STAHL = ramp('#0d0f15', '#1b1f29', '#2e3441', '#485162', '#6c788b', '#a3afbf');

/** Sägeblatt im Flug: gewalzter Stahl mit vier Schlitzen, acht schräge Zähne; die Schneiden sind heiß gelaufen, an ihnen klebt, was sie trafen */
function saege(f: number): Pix {
  const N = 34,
    p = new Pix(N, N);
  // je Bild einen halben Zahn weiter; nach vieren steht auch das Loch wieder am selben Ort
  const dreh = f * (Math.PI / 8);
  /** wo auf dem Zahn: 0 = Grund hinter dem letzten, 1 = Spitze */
  const zahn = (a: number): number => ((((a + dreh) / TAU) * 8) % 1 + 1) % 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x + 0.5 - N / 2,
      dy = y + 0.5 - N / 2,
      d = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx),
      u = zahn(a);
    const R = 10 + 6 * u ** 1.5;
    if (d > R) continue;
    const w = a + dreh;
    // Loch in der Mitte, vier Schlitze ringsum
    if (d < 2) continue;
    if (d > 5.6 && d < 8 && Math.cos(4 * w + (d - 6.8) * 0.5) > 0.74) {
      p.set(x, y, hex('#07070a'));
      continue;
    }
    const rand = R - d,
      hell = Math.cos(2 * (a + 2.35));
    if (d > 9.6 && u > 0.12) {
      // der Zahn: vorn die geschliffene Kante, nur ihre Spitze glüht; dahinter dunkel angelaufener Stahl
      if (rand < 1.1) p.set(x, y, u > 0.8 ? emi('#ff8468') : hell > -0.2 ? hex('#ffd9c8') : hex('#c8948a'));
      else if (rand < 2.2) p.set(x, y, hex(hell > 0 ? '#b4bccb' : '#7d8799'));
      else p.set(x, y, cell(Math.floor((w / TAU) * 32 + 64) % 32, 1, 0, 709) > 0.55 ? hex('#7a1a1e') : STAHL[hell > 0 ? 3 : 2]);
      continue;
    }
    // Schliff in Ringen; zwei helle Sektoren stehen still, denn das Licht dreht sich nicht mit
    let q = 2.4 + 1.8 * hell + (Math.floor(d * 1.4) & 1 ? 0.35 : -0.35);
    if (d < 3.6) q = d < 2.8 ? 1 : 4 - (dx + dy) * 0.45;
    else if (d < 4.5) q -= 1.4;
    else if (d > 9) q -= 0.8;
    // Kratzer und Spritzer drehen sich mit
    const kr = cloud(Math.cos(w) * d * 0.55 + 20, Math.sin(w) * d * 0.55 + 20, 0, 710);
    if (kr > 0.7 && d > 4.6) p.set(x, y, hex(q > 2.4 ? '#8c1c20' : '#4a0c12'));
    else p.set(x, y, STAHL[clamp(Math.round(q), 0, 5)]);
  }
  p.outline(hex('#0a0612'));
  return p;
}

// ---------------------------------------------------------------- Kette

const EISEN = ramp('#0b0d14', '#1a2030', '#2f3a4d', '#4d5d73', '#7a8c9e', '#b3c2cc');
const ROST = ramp('#120908', '#2a1410', '#4a2216', '#70361e', '#985030');

/** Ein Glied der Kette: 0 = von vorn, man sieht hindurch; 1 = auf der Kante. Es ist etwas länger als sein Platz: so greift eins ins andere */
function glied(kante: number): Pix {
  const p = new Bildwerk();
  const fe = iron(707, ROST, 0.24);
  if (kante) {
    p.path([[-6.4, 7, 0], [-2, 7.3, 1], [2, 7.3, 1], [6.4, 7, 0]], (t) => 1.7 + 0.35 * Math.abs(t - 0.5), EISEN, fe, { group: 1, step: 3 });
  } else {
    const L: V3[] = Array.from({ length: 17 }, (_, i): V3 => {
      const a = (i / 16) * TAU,
        c = Math.cos(a);
      // ein Langglied: zwei gerade Schenkel, zwei runde Enden
      return [Math.sign(c) * Math.min(1, Math.abs(c) * 1.25) * 6, 7 + Math.sin(a) * 3.5, 0];
    });
    p.path(L, [1.45, 1.45], EISEN, fe, { group: 1, step: 2 });
    // die Schweißnaht
    p.orb([1.2, 3.5, 0.4], [1.6, 1.9, 1.7], EISEN, (t) => void (t.l += 0.14), { group: 1 });
  }
  return plate(p, 18, 14, { ay: 13 });
}

export const geschossDeko: Deko = {
  ...reihe('spit', speichel),
  ...reihe('curse', fluch),
  ...reihe('slag', schlacke),
  ...reihe('kugel', kugel, 2),
  ...reihe('bolt', bolzen),
  ...reihe('saw', saege),
  ...reihe('link', glied, 2),
};
