// Die tote Stadt am Horizont, in zwei Ebenen: hinten im Dunst Türme, Giebel und die Ruine einer Kathedrale, vorn fast schwarz die Hügel mit
// Galgen, Rädern und kahlen Bäumen. Durch Fenster und Maßwerk sieht man hindurch bis zum Himmel. Von den Hofmauern verdeckt sind je nach
// Standort die untersten 25 bis 55 Punkte, darum steht das Wichtige hoch.
import { mulberry32 } from '../../core/util';
import { HOCH, MOND_X, rausch, RUND } from './feld';

/** Eine Ebene: je Punkt die Nummer des Bauwerks (0 = Himmel) und wie hell ein Fenster darin leuchtet */
class Ebene {
  readonly bau = new Uint16Array(RUND * HOCH);
  readonly licht = new Uint8Array(RUND * HOCH);
  private nr = 0;

  neu(): this {
    this.nr++;
    return this;
  }
  private i(x: number, y: number): number {
    return y * RUND + (((x % RUND) + RUND) % RUND);
  }
  punkt(x: number, y: number): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (y >= 0 && y < HOCH) this.bau[this.i(x, y)] = this.nr;
  }
  loch(x: number, y: number): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (y >= 0 && y < HOCH) this.bau[this.i(x, y)] = 0;
  }
  /** Ist hier etwas? */
  da(x: number, y: number): number {
    return y < 0 ? 1 : y >= HOCH ? 0 : this.bau[this.i(x, y)];
  }
  /** Punkte von x0 bis ausschließlich x1, von unten bis `oben(x)` */
  block(x0: number, x1: number, oben: number | ((x: number) => number), unten = 0): void {
    for (let x = Math.floor(x0); x < x1; x++) {
      const h = typeof oben === 'number' ? oben : oben(x);
      for (let y = Math.max(0, Math.floor(unten)); y < h; y++) this.punkt(x, y);
    }
  }
  strich(x0: number, y0: number, x1: number, y1: number, dick = 1, ende = dick): void {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        d = dick + (ende - dick) * t;
      const x = x0 + (x1 - x0) * t,
        y = y0 + (y1 - y0) * t;
      for (let j = 0; j < Math.max(1, d); j++) for (let i = 0; i < Math.max(1, d); i++) this.punkt(x - d / 2 + i + 0.5, y - d / 2 + j + 0.5);
    }
  }
  /** Spitzbogen, durch den der Himmel scheint; breite 1 bis 5 */
  bogen(x: number, y: number, breite: number, hoch: number): void {
    for (let j = 0; j < hoch; j++) {
      const eng = j > hoch * 0.6 ? ((j - hoch * 0.6) / (hoch * 0.4)) * (breite / 2) : 0;
      for (let i = 0; i < breite; i++) if (Math.abs(i + 0.5 - breite / 2) <= breite / 2 - eng + 0.01) this.loch(x + i, y + j);
    }
  }
  fenster(x: number, y: number, w: number, h: number, hell: number): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.da(x + i, y + j)) this.licht[this.i(Math.floor(x + i), Math.floor(y + j))] = hell;
  }
}

type Zufall = () => number;

/** Turm mit Glockenstube, Gesimsen und Ecktürmchen; `helm` = Höhe der Spitze, 0 = abgebrochen */
function turm(e: Ebene, r: Zufall, x: number, w: number, h: number, helm: number): void {
  e.neu();
  const x1 = x + w;
  if (helm > 0) e.block(x, x1, h);
  else {
    // schräg abgerissen, mit Zacken
    const links = r() < 0.5;
    e.block(x, x1, (q) => h - (links ? q - x : x1 - q) * (5 / w) * 2.2 - r() * 4);
  }
  for (const g of [0.62, 0.8, 1]) if (helm > 0 || g < 0.8) e.block(x - 1, x1 + 1, h * g, h * g - 1.5);
  const b = Math.max(1, Math.floor(w / 6));
  const lh = Math.floor(h * 0.13);
  const y = Math.floor(h * 0.83);
  if (w > 9) {
    e.bogen(x + Math.floor(w * 0.22), helm > 0 ? y : Math.floor(h * 0.64), b, lh);
    e.bogen(x1 - Math.floor(w * 0.22) - b, helm > 0 ? y : Math.floor(h * 0.64), b, lh);
  } else e.bogen(x + Math.floor((w - b) / 2), helm > 0 ? y : Math.floor(h * 0.62), b, lh);
  if (helm > 0) {
    const m = x + w / 2;
    e.block(x, x1, (q) => h + helm * (1 - Math.abs(q + 0.5 - m) / (w / 2)) ** 1.25, h - 1);
    e.strich(m - 0.5, h + helm - 2, m - 0.5, h + helm + 4);
    e.strich(m - 1.5, h + helm + 2, m + 0.6, h + helm + 2);
    if (w > 8) for (const q of [x, x1 - 1]) e.strich(q, h, q, h + 5 + r() * 2);
  }
}

/** Haus mit steilem Giebel; manchen fehlt das halbe Dach, und die Sparren stehen heraus */
function haus(e: Ebene, r: Zufall, x: number, w: number, h: number): void {
  e.neu();
  const giebel = w * (0.75 + r() * 0.5),
    m = x + w / 2;
  const kaputt = r() < 0.4;
  e.block(x, x + w, h);
  if (kaputt) {
    const seite = r() < 0.5 ? -1 : 1;
    e.block(x, x + w, (q) => ((q + 0.5 - m) * seite > 0 ? h - r() * 3 : h + giebel * (1 - Math.abs(q + 0.5 - m) / (w / 2)) - r() * 1.4));
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      e.strich(m + (seite * w * f) / 2, h - 1, m + (seite * w * f) / 2 - seite * 1.2, h + giebel * (1 - f) + 1);
    }
  } else {
    e.block(x - 1, x + w + 1, (q) => h + giebel * (1 - Math.abs(q + 0.5 - m) / (w / 2 + 1)), h - 1);
    if (r() < 0.6) e.block(Math.floor(m + w * 0.2), Math.floor(m + w * 0.2) + 2, h + giebel * 0.62 + 5);
  }
  if (r() < 0.3) e.fenster(Math.floor(m - 1), Math.floor(h - 3 + r() * 5), 1 + Math.floor(r() * 2), 2, 90 + r() * 120);
}

/** Mauer einer Kirche, der das Dach fehlt: durch die Fenster sieht man hindurch */
function ruine(e: Ebene, r: Zufall, x: number, joche: number, h: number): void {
  e.neu();
  const w = joche * 8 + 3;
  e.block(x, x + w, (q) => h - 9 * rausch(q * 0.13, 0, 999, 5) - r() * 2);
  for (let k = 0; k < joche; k++) {
    e.bogen(x + 3 + k * 8, Math.floor(h * 0.42), 5, Math.floor(h * 0.42));
    // ein Rest vom Maßwerk
    if (r() < 0.65) e.strich(x + 5.5 + k * 8, h * 0.42, x + 5.5 + k * 8, h * (0.6 + r() * 0.2));
    e.strich(x + 1 + k * 8, 0, x + 1 + k * 8, h + 1 + r() * 4, 2, 1);
  }
}

/** Die Kathedrale: zwei Türme (einer steht noch), dazwischen die leere Rose, an den Seiten Strebebögen */
function kathedrale(e: Ebene, r: Zufall, m: number): void {
  e.neu();
  // Schiff und Giebel
  e.block(m - 17, m + 17, (q) => 74 + 20 * (1 - Math.abs(q + 0.5 - m) / 17));
  for (let y = -12; y <= 12; y++) {
    for (let x = -12; x <= 12; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5);
      if (d > 11.2) continue;
      // zwölf Speichen, ein innerer Ring; unten rechts ist das Maßwerk herausgebrochen
      const w = Math.atan2(y + 0.5, x + 0.5) / (Math.PI / 6);
      const speiche = Math.abs(w - Math.round(w)) * d < 0.95,
        ring = Math.abs(d - 5) < 0.75;
      if ((speiche || ring || d < 1.6) && !(x > 1 && y < 1 && x - y < 14 && d > 3)) continue;
      e.loch(m + x, 70 + y);
    }
  }
  for (let k = -1; k <= 1; k++) e.bogen(m - 2 + k * 9, 38, 4, 17);
  turm(e, r, m - 34, 17, 92, 30);
  turm(e, r, m + 17, 17, 86, 0);
  // Strebepfeiler und -bögen
  for (const s of [-1, 1]) {
    for (const [ab, hp, ho] of [[44, 58, 72], [58, 44, 56]] as const) {
      const x = m + s * ab;
      e.neu();
      e.block(x - 2, x + 2, hp);
      e.strich(x - 0.5, hp, x - 0.5, hp + 7);
      const innen = m + s * (ab === 44 ? 34 : 46);
      for (let t = 0; t <= 1; t += 0.05) e.strich(x + (innen - x) * t, hp - 4 + (ho - hp + 4) * Math.sin((t * Math.PI) / 2), x + (innen - x) * t, hp - 2 + (ho - hp + 4) * Math.sin((t * Math.PI) / 2));
    }
  }
}

/** Ein Erhängter: Strick, Kopf zur Seite, schlaffer Leib */
function leiche(e: Ebene, x: number, oben: number, strick: number, kipp: number): void {
  x = Math.floor(x);
  const k = Math.floor(oben - strick);
  e.block(x, x + 1, oben, k);
  const zeilen = [
    [kipp, 3], [kipp, 3], [kipp, 3], [0, 1], // der Kopf ist zur Seite geknickt
    [-1, 4], [-2, 6], [-2, 6], [-2, 6], [-2, 6], [-2, 6], [-3, 2, 0, 3, 4, 1], [-3, 1, 0, 3, 4, 1], [-1, 4],
    [-1, 1, 2, 1], [-1, 1, 2, 1], [-1, 1, 2, 1], [-1, 1, 2, 1], [-1, 1, 2, 2], [-2, 2],
  ];
  zeilen.forEach((z, n) => {
    for (let q = 0; q < z.length; q += 2) e.block(x - 1 + z[q], x - 1 + z[q] + z[q + 1], k - n, k - n - 1);
  });
}

function rabe(e: Ebene, x: number, y: number): void {
  e.block(x, x + 3, y + 2, y);
  e.punkt(x + 2, y + 2);
  e.punkt(x - 1, y);
}

function galgen(e: Ebene, x: number, boden: number, h: number, s: number, tote: number, dreh = 0): void {
  e.neu();
  const o = boden + h;
  e.strich(x + dreh, boden - 4, x, o + 2, 2);
  const lang = tote > 1 ? 30 : 16;
  e.strich(x - s * 3, o, x + s * lang, o + dreh, 2);
  e.strich(x, o - 7, x + s * 7, o);
  if (tote > 1) e.strich(x + s * (lang - 1), boden - 4, x + s * (lang - 1), o, 2);
  for (let k = 0; k < tote; k++) {
    const q = x + s * (tote > 1 ? 9 + k * 12 : 12);
    leiche(e, q, o - 1, 6 + ((k * 3) % 4), k % 2 ? 1 : -1);
  }
  if (tote > 0) rabe(e, x - s * 2, o + 1);
}

/** Rad auf dem Pfahl, schräg von unten gesehen, mit dem, was darauf geflochten wurde */
function rad(e: Ebene, x: number, boden: number, h: number): void {
  e.neu();
  const o = boden + h;
  e.strich(x, boden - 4, x, o, 2, 1);
  for (let w = 0; w < 48; w++) {
    const a = (w / 48) * Math.PI * 2;
    e.punkt(x + 0.5 + 8.6 * Math.cos(a), o + 5.6 * Math.sin(a) + 1.6 * Math.cos(a));
  }
  for (const a of [0.45, 1.5, 2.6]) e.strich(x - 8 * Math.cos(a), o - 5 * Math.sin(a) - 1.6 * Math.cos(a), x + 8 * Math.cos(a), o + 5 * Math.sin(a) + 1.6 * Math.cos(a));
  // der Rumpf hängt über der Nabe, Kopf im Nacken, die Glieder sind durch die Speichen gesteckt
  e.strich(x - 2, o + 1, x + 3, o + 2, 3);
  e.block(x + 5, x + 8, o + 3, o);
  e.strich(x - 3, o + 1, x - 5, o - 5);
  e.strich(x - 5, o - 5, x - 4, o - 11);
  e.strich(x - 1, o, x - 1, o - 9);
  e.strich(x + 4, o, x + 5, o - 8);
}

/** Auf einen Pfahl gespießt */
function pfahl(e: Ebene, x: number, boden: number, h: number, s: number): void {
  e.neu();
  const o = boden + h;
  e.strich(x, boden - 4, x, o + 5);
  e.strich(x - 1, o - 6, x + 1, o, 2.6);
  e.block(x + s, x + s + 2, o + 3, o);
  e.strich(x + 2 * s, o - 1, x + 3 * s, o - 8);
  e.strich(x - 2 * s, o - 2, x - 3 * s, o - 8);
  e.strich(x - 1, o - 6, x - 2, o - 13);
  e.strich(x + 1, o - 6, x + 2, o - 12);
}

/** Kahler Baum: krumm, die Äste greifen nach oben und zur Seite */
function baum(e: Ebene, r: Zufall, x: number, boden: number, h: number, toter = false): void {
  e.neu();
  const ast = (x0: number, y0: number, w: number, l: number, d: number): void => {
    let [ax, ay] = [x0, y0];
    const n = 3;
    for (let k = 0; k < n; k++) {
      w += (r() - 0.5) * 0.7;
      const bx = ax + (Math.cos(w) * l) / n,
        by = ay + (Math.sin(w) * l) / n;
      e.strich(ax, ay, bx, by, Math.max(1, d * (1 - k * 0.18)), Math.max(1, d * (1 - (k + 1) * 0.18)));
      [ax, ay] = [bx, by];
      if (d > 0.7 && k > 0) ast(ax, ay, w + (r() < 0.5 ? -1 : 1) * (0.55 + r() * 0.6), l * (0.42 + r() * 0.24), d * 0.5);
    }
    if (d > 0.7) for (const s of [-1, 1]) ast(ax, ay, w + s * (0.35 + r() * 0.45), l * (0.5 + r() * 0.2), d * 0.55);
  };
  ast(x, boden - 4, Math.PI / 2 + (r() - 0.5) * 0.4, h * 0.56, Math.max(2, h * 0.085));
  if (toter) {
    e.strich(x + 1, boden + h * 0.5, x + 11, boden + h * 0.58, 2, 1);
    leiche(e, x + 9, boden + h * 0.56, 4, 1);
  }
}

function kreuz(e: Ebene, x: number, boden: number, h: number, schief: number): void {
  e.neu();
  e.strich(x, boden - 3, x + schief, boden + h, 2);
  e.strich(x + schief * 0.7 - 3, boden + h * 0.7 - schief * 0.4, x + schief * 0.7 + 4, boden + h * 0.7 + schief * 0.4, 2);
}

/** Abstand zum Mond, rundum gemessen */
const zumMond = (x: number): number => {
  const d = (((x - MOND_X) % RUND) + RUND) % RUND;
  return d > RUND / 2 ? d - RUND : d;
};

function hinten(): Ebene {
  const e = new Ebene(),
    r = mulberry32(4711);
  e.neu();
  e.block(0, RUND, (x) => 22 + 12 * rausch(x / 48, 0, 32, 1) + 3 * rausch(x / 6, 0, 256, 2));
  // Häuser dicht an dicht, dazwischen Türme – unter dem Mond bleibt es niedrig, dort steht die Kirche des Hofs
  for (let x = 0; x < RUND; ) {
    const frei = Math.min(1, 0.55 + Math.abs(zumMond(x)) / 420);
    const w = 9 + Math.floor(r() * 9);
    const h = (30 + 20 * rausch(x / 64, 3, 24, 7) + r() * 9) * frei;
    haus(e, r, x, w, h);
    if (r() < 0.2) turm(e, r, x + Math.floor(w / 2), 7 + Math.floor(r() * 5), (54 + r() * 24) * frei, r() < 0.68 ? 14 + r() * 14 : 0);
    x += w - 1 + Math.floor(r() * 3);
  }
  // Osten: die Kathedrale. Süden: zwei ungleiche Türme und eine Kirche ohne Dach. Westen: ein hoher Glockenturm, der sich neigt, und noch eine Ruine
  kathedrale(e, r, 18);
  turm(e, r, 318, 14, 84, 26);
  turm(e, r, 342, 12, 72, 0);
  ruine(e, r, 430, 6, 66);
  turm(e, r, 482, 10, 78, 22);
  turm(e, r, 756, 15, 90, 28);
  ruine(e, r, 690, 5, 62);
  turm(e, r, 848, 11, 76, 0);
  turm(e, r, 596, 12, 80, 24);
  turm(e, r, 930, 10, 74, 20);
  turm(e, r, 1330, 13, 78, 24);
  ruine(e, r, 1410, 5, 60);
  turm(e, r, 210, 12, 76, 22);
  return e;
}

function vorn(): Ebene {
  const e = new Ebene(),
    r = mulberry32(666);
  const huegel = (x: number): number => {
    const m = Math.min(1, Math.abs(zumMond(x)) / 260);
    const berg = (q: number, breit: number, hoch: number): number => {
      let d = Math.abs(x - q);
      d = Math.min(d, RUND - d);
      return hoch * Math.exp(-((d / breit) ** 2));
    };
    // vier Kuppen, auf denen gerichtet wurde
    return (17 + 11 * rausch(x / 64, 0, 24, 3)) * (0.5 + 0.5 * m) + 2 * rausch(x / 5, 0, 307, 4) + berg(392, 58, 22) + berg(905, 50, 20) + berg(140, 44, 20) + berg(1450, 40, 17) + berg(660, 40, 14);
  };
  e.neu();
  e.block(0, RUND, huegel);
  const b = (x: number): number => Math.floor(huegel(x));
  galgen(e, 368, b(368), 41, 1, 2);
  galgen(e, 414, b(414), 34, 1, 1, -2);
  rad(e, 346, b(346), 24);
  kreuz(e, 440, b(440), 14, 3);
  pfahl(e, 330, b(330), 22, -1);
  galgen(e, 892, b(892), 39, -1, 1, 1);
  rad(e, 916, b(916), 28);
  rad(e, 934, b(934), 21);
  pfahl(e, 948, b(948), 24, 1);
  pfahl(e, 868, b(868), 20, -1);
  galgen(e, 126, b(126), 40, 1, 2);
  kreuz(e, 170, b(170), 16, -3);
  rad(e, 108, b(108), 23);
  galgen(e, 1444, b(1444), 38, -1, 1);
  pfahl(e, 1466, b(1466), 25, 1);
  pfahl(e, 1478, b(1478), 20, -1);
  baum(e, r, 652, b(652), 58, true);
  baum(e, r, 700, b(700), 44);
  baum(e, r, 290, b(290), 52);
  baum(e, r, 480, b(480), 56, true);
  baum(e, r, 545, b(545), 40);
  baum(e, r, 800, b(800), 50);
  baum(e, r, 1010, b(1010), 42);
  baum(e, r, 60, b(60), 46);
  baum(e, r, 220, b(220), 54);
  baum(e, r, 1300, b(1300), 40);
  baum(e, r, 1385, b(1385), 52, true);
  baum(e, r, 1510, b(1510), 48);
  for (let x = 20; x < RUND; x += 26 + Math.floor(r() * 40)) if (Math.abs(zumMond(x)) > 150) kreuz(e, x, b(x), 7 + r() * 7, (r() - 0.5) * 5);
  return e;
}

/**
 * Malt die Stadt: `setze(x, y, Ebene 1 = hinten | 2 = vorn, Ton 0..1, Fenster 0..255)`. Hell sind die Kanten, die zum Mond schauen.
 */
export function stadt(setze: (x: number, y: number, ebene: 1 | 2, ton: number, fenster: number) => void): void {
  for (const [nr, e] of [[1, hinten()], [2, vorn()]] as [1 | 2, Ebene][]) {
    for (let y = 0; y < HOCH; y++) {
      for (let x = 0; x < RUND; x++) {
        const da = e.bau[y * RUND + x];
        if (!da) continue;
        const s = zumMond(x) > 0 ? -1 : 1;
        const neben = e.da(x + s, y),
          oben = e.da(x, y + 1),
          hinter = e.da(x - s, y);
        // (grob gekörnt: gestreut statt gerauscht, das ist schneller)
        const korn = ((Math.imul((x >> 1) * 73856093 + (y >> 2) * 19349663, 2654435761) >>> 16) & 255) / 255;
        let ton = 0.16 + 0.12 * korn;
        if (!neben) ton = 0.62 + 0.3 * korn;
        else if (!oben) ton = 0.5 + 0.3 * korn;
        else if (neben !== da) ton = 0.36;
        else if (oben !== da) ton = 0.32;
        else if (hinter !== da) ton = 0.04;
        setze(x, y, nr, ton, e.licht[y * RUND + x]);
      }
    }
  }
}
