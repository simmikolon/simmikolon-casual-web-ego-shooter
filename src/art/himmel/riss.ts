// Schattenrisse am Horizont: eine Ebene aus Punkten, in die Bauwerke und Gerichtete gesetzt werden, und das bisschen Licht auf ihren Kanten.
// Was allen Karten gehört, steht hier; ihre eigenen Bauten haben sie im eigenen Ordner.
import { clamp } from '../../core/util';
import { HOCH, MOND_X, RUND } from './feld';

/** Eine Ebene: je Punkt die Nummer des Bauwerks (0 = Himmel), wie hell ein Fenster darin leuchtet und um wie viel (Hundertstel) der Stein heller ist als sonst */
export class Ebene {
  readonly bau = new Uint16Array(RUND * HOCH);
  readonly licht = new Uint8Array(RUND * HOCH);
  readonly heller = new Int8Array(RUND * HOCH);
  private nr = 0;
  private hell = 0;

  /** Das nächste Bauwerk (oder Bauteil: wo zwei sich berühren, zeichnet sich eine Kante ab), `hell` Hundertstel heller */
  neu(hell = 0): this {
    this.nr++;
    this.hell = hell;
    return this;
  }
  private i(x: number, y: number): number {
    return y * RUND + (((x % RUND) + RUND) % RUND);
  }
  punkt(x: number, y: number): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (y < 0 || y >= HOCH) return;
    const i = this.i(x, y);
    this.bau[i] = this.nr;
    this.heller[i] = this.hell;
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
  /** Malt, was `was(u, v)` sagt, um (cx, cy) gedreht und mit dem Maßstab r: die Nummer des Bauteils (0 = nichts), sein Licht, seine Helligkeit */
  gedreht(cx: number, cy: number, r: number, winkel: number, weit: number, was: (u: number, v: number) => readonly [teil: number, hell: number, licht?: number] | null): void {
    const c = Math.cos(winkel),
      s = Math.sin(winkel),
      n = Math.ceil(r * weit),
      ab = this.nr;
    for (let y = -n; y <= n; y++) {
      for (let x = -n; x <= n; x++) {
        const w = was(((x + 0.5) * c + (y + 0.5) * s) / r, ((y + 0.5) * c - (x + 0.5) * s) / r);
        const X = Math.floor(cx) + x,
          Y = Math.floor(cy) + y;
        if (!w || Y < 0 || Y >= HOCH) continue;
        const i = this.i(X, Y);
        this.bau[i] = ab + w[0];
        this.heller[i] = w[1];
        this.licht[i] = w[2] ?? 0;
      }
    }
    this.nr = ab + 20;
  }
  fenster(x: number, y: number, w: number, h: number, hell: number): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.da(x + i, y + j)) this.licht[this.i(Math.floor(x + i), Math.floor(y + j))] = hell;
  }
}

export type Zufall = () => number;

/** Ein Erhängter: Strick, Kopf zur Seite, schlaffer Leib */
export function leiche(e: Ebene, x: number, oben: number, strick: number, kipp: number): void {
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

export function rabe(e: Ebene, x: number, y: number): void {
  e.block(x, x + 3, y + 2, y);
  e.punkt(x + 2, y + 2);
  e.punkt(x - 1, y);
}

export function galgen(e: Ebene, x: number, boden: number, h: number, s: number, tote: number, dreh = 0): void {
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
export function rad(e: Ebene, x: number, boden: number, h: number): void {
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
export function pfahl(e: Ebene, x: number, boden: number, h: number, s: number): void {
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
export function baum(e: Ebene, r: Zufall, x: number, boden: number, h: number, toter = false): void {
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

export function kreuz(e: Ebene, x: number, boden: number, h: number, schief: number): void {
  e.neu();
  e.strich(x, boden - 3, x + schief, boden + h, 2);
  e.strich(x + schief * 0.7 - 3, boden + h * 0.7 - schief * 0.4, x + schief * 0.7 + 4, boden + h * 0.7 + schief * 0.4, 2);
}

/** Abstand zum Mond, rundum gemessen */
export const zumMond = (x: number): number => {
  const d = (((x - MOND_X) % RUND) + RUND) % RUND;
  return d > RUND / 2 ? d - RUND : d;
};

/** Punkt des Horizonts: Ebene 1 = hinten | 2 = vorn, Ton 0..1, Licht darin (Fenster, Feuer) 0..255 */
export type Setze = (x: number, y: number, ebene: 1 | 2, ton: number, licht: number) => void;

/** Belichtet beide Ebenen: hell sind die Kanten, die zum Mond schauen */
export function belichte(setze: Setze, hinten: Ebene, vorn: Ebene): void {
  for (const [nr, e] of [[1, hinten], [2, vorn]] as [1 | 2, Ebene][]) {
    for (let y = 0; y < HOCH; y++) {
      for (let x = 0; x < RUND; x++) {
        const da = e.bau[y * RUND + x];
        if (!da) continue;
        const s = zumMond(x) > 0 ? -1 : 1,
          z = y * RUND;
        const neben = e.bau[z + ((x + s + RUND) % RUND)],
          oben = y + 1 < HOCH ? e.bau[z + RUND + x] : 0,
          hinter = e.bau[z + ((x - s + RUND) % RUND)];
        // (grob gekörnt: gestreut statt gerauscht, das ist schneller)
        const korn = ((Math.imul((x >> 1) * 73856093 + (y >> 2) * 19349663, 2654435761) >>> 16) & 255) / 255;
        let ton = 0.16 + 0.12 * korn;
        if (!neben) ton = 0.62 + 0.3 * korn;
        else if (!oben) ton = 0.5 + 0.3 * korn;
        else if (neben !== da) ton = 0.36;
        else if (oben !== da) ton = 0.32;
        else if (hinter !== da) ton = 0.04;
        setze(x, y, nr, clamp(ton + e.heller[y * RUND + x] / 100, 0, 1), e.licht[y * RUND + x]);
      }
    }
  }
}
