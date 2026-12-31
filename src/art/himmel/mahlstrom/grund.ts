// Wracks und Horizont. Die Wracks reiten auf den Wellen (der Shader setzt sie auf den Kamm). Am Horizont steht hinten die ertrunkene Stadt, vorn
// der Meeresgrund, den der Strudel freigelegt hat: Walgerippe, Anker, Gräber und Galgen.
import { mulberry32 } from '../../../core/util';
import { rausch, RUND } from '../feld';
import { baum, belichte, Ebene, galgen, kreuz, pfahl, zumMond, type Setze, type Zufall } from '../riss';
import { WRACK_H, WRACK_W, WRACKS } from './masse';

/** Ein Schiff, das der Strudel geholt hat: der Rumpf aufgerissen, die Masten geknickt, das Tuch in Fetzen; im Heck brennt noch Licht */
function schiff(e: Ebene, x: number, y: number, s: number, w: number): void {
  e.gedreht(x, y, s, w, 1.75, (u, v) => {
    const kiel = -0.34 + 0.1 * u * u + (u > 0.8 ? (u - 0.8) * 1.1 : 0),
      deck = 0.04 + 0.12 * u * u + (u < -0.62 ? 0.2 : 0);
    if (u > -1 && u < 1.12 && v > kiel && v < deck) {
      // Spanten, wo die Planken fehlen
      if (u > 0.12 && u < 0.62 && v < deck - 0.07 && v > kiel + 0.05) return Math.abs((u * 11) % 1) < 0.34 ? [2, 16] : null;
      if (u < -0.66 && Math.abs(((u + 1) * 9) % 1) < 0.45 && Math.abs(v - 0.13) < 0.05) return [3, 20, 220];
      return [1, Math.abs((v * 13) % 1) < 0.25 ? -8 : 4];
    }
    // Bugspriet, Masten, Rahen, Tuch in Fetzen
    if (u > 1 && u < 1.55 && Math.abs(v - 0.2 - (u - 1) * 0.5) < 0.03) return [4, 14];
    for (const [m, h, k] of [[-0.42, 1.05, 0.1], [0.12, 1.3, -0.06], [0.66, 0.6, 0.3]]) {
      const l = u - m - (v - 0.05) * k;
      if (v > 0 && v < h && Math.abs(l) < 0.032) return [5, 14];
      for (const r of [0.42, 0.82]) {
        if (r > h - 0.1) continue;
        if (Math.abs(v - r - l * 0.12) < 0.024 && Math.abs(l) < 0.38) return [6, 14];
        if (v < r && v > r - 0.3 + 0.16 * Math.sin(u * 23 + m * 9) && Math.abs(l) < 0.33 && Math.sin(u * 31 + r * 7) > -0.55) return [7, -2];
      }
    }
    return null;
  });
}

/** Die Wracks nebeneinander: jedes liegt anders */
export function wracks(setze: (x: number, y: number, ton: number, licht: number) => void): void {
  const e = new Ebene();
  for (const [k, w] of [0.34, -0.2, 0.72].entries()) schiff(e, k * WRACK_W + 46, 34, 40, w);
  belichte((x, y, _e, ton, licht) => x < WRACK_W * WRACKS && y < WRACK_H && setze(x, y, ton, licht), new Ebene(), e);
}

// ---------------------------------------------------------------- Der Horizont

/** Turm der ertrunkenen Stadt: Gesims, Glockenstube, Helm oder Bruch; er neigt sich, und in manchem Fenster brennt Licht */
function turm(e: Ebene, r: Zufall, x: number, w: number, h: number, schief: number, helm: number): void {
  e.neu();
  const m = (y: number): number => x + schief * y;
  for (let y = 0; y < h + Math.max(helm, 4); y++) {
    let b = y < h ? w : helm > 0 ? w * (1 - (y - h) / helm) ** 1.2 + 0.5 : 0;
    if (Math.abs(y - h * 0.62) < 1 || Math.abs(y - h) < 1) b += 2;
    for (let i = 0; i < b; i++) if (helm > 0 || y < h - i * 0.9 + r() * 2) e.punkt(m(y) - b / 2 + i, y);
  }
  if (helm > 0) e.strich(m(h + helm) - 0.5, h + helm - 1, m(h + helm) - 0.5, h + helm + 4);
  const o = Math.floor(h * 0.74);
  if (r() < 0.4) e.fenster(Math.floor(m(o)) - 1, o, 2, 5, 130 + 110 * r());
  else for (const s of w > 9 ? [-3, 1] : [-1]) e.bogen(Math.floor(m(o)) + s, o, 2, 7);
}

function hinten(): Ebene {
  const e = new Ebene(),
    r = mulberry32(3511);
  e.neu();
  e.block(0, RUND, (x) => 21 + 9 * rausch(x / 48, 0, 32, 651) + 3 * rausch(x / 8, 0, 192, 652));
  // in Gruppen, dazwischen freies Meer; unter dem Mond steht die Abtei selbst
  for (let x = 6; x < RUND; x += 11 + Math.floor(r() * 16)) {
    if (Math.abs(zumMond(x)) < 90 || rausch(x / 96, 0, 16, 653) < 0.44) continue;
    turm(e, r, x, 7 + r() * 8, 32 + r() * 26, (r() - 0.5) * 0.14, r() < 0.26 ? 0 : 12 + r() * 16);
  }
  return e;
}

/** Gerippe eines Wals: Rippenbögen, davor der Schädel */
function wal(e: Ebene, x: number, boden: number, s: number): void {
  for (let k = 0; k < 9; k++) {
    e.neu(k % 2 ? 4 : 0);
    const h = 30 * Math.sin(((k + 1.5) / 11) * Math.PI) + 6;
    const X = x + s * k * 8;
    for (let t = 0; t <= 24; t++) {
      const a = (t / 24) * Math.PI * 0.62;
      const px = X + s * 7 * Math.sin(a * 1.6) * 0.9,
        py = boden - 3 + h * Math.sin(a);
      e.block(px, px + (t < 14 ? 2 : 1), py + 1.4, py);
    }
  }
  e.neu(8);
  e.block(x - s * 26 - 12, x - s * 26 + 13, (q) => boden + 13 * Math.sqrt(Math.max(0, 1 - ((q + 0.5 - x + s * 26) / 13) ** 2)));
  e.loch(x - s * 30, boden + 6);
  e.loch(x - s * 30 + 1, boden + 6);
  e.loch(x - s * 30, boden + 7);
  e.loch(x - s * 30 + 1, boden + 7);
}

function anker(e: Ebene, x: number, boden: number, h: number, schief: number): void {
  e.neu();
  const o = boden + h;
  e.strich(x, boden, x + schief, o, 2);
  e.strich(x + schief - 6, o - 4 + schief * 0.3, x + schief + 7, o - 4 - schief * 0.3, 2);
  for (let k = 0; k <= 20; k++) {
    const a = Math.PI * (1.12 + (0.76 * k) / 20);
    e.block(x + Math.cos(a) * 12, x + Math.cos(a) * 12 + 2, boden + 11 + Math.sin(a) * 10 + 2, boden + 11 + Math.sin(a) * 10);
  }
  for (const s of [-1, 1]) e.strich(x + s * 11, boden + 7, x + s * 14, boden + 11, 2);
}

function vorn(): Ebene {
  const e = new Ebene(),
    r = mulberry32(3607);
  const huegel = (x: number): number => {
    const m = Math.min(1, Math.abs(zumMond(x)) / 200);
    return (12 + 13 * rausch(x / 48, 0, 32, 661)) * (0.45 + 0.55 * m) + 2.5 * rausch(x / 6, 0, 256, 662);
  };
  e.neu();
  e.block(0, RUND, huegel);
  const b = (x: number): number => Math.floor(huegel(((x % RUND) + RUND) % RUND));
  wal(e, 420, b(440), 1);
  wal(e, 1010, b(980), -1);
  anker(e, 300, b(300), 36, 5);
  anker(e, 700, b(700), 30, -6);
  anker(e, 1420, b(1420), 34, -4);
  galgen(e, 90, b(90), 42, 1, 2);
  galgen(e, 640, b(640), 38, -1, 1, 1);
  galgen(e, 860, b(860), 43, 1, 2, -1);
  galgen(e, 1330, b(1330), 38, -1, 1);
  pfahl(e, 150, b(150), 24, 1);
  pfahl(e, 604, b(604), 22, -1);
  pfahl(e, 820, b(820), 25, -1);
  baum(e, r, 230, b(230), 50);
  baum(e, r, 540, b(540), 56, true);
  baum(e, r, 760, b(760), 52);
  baum(e, r, 1270, b(1270), 46, true);
  baum(e, r, 1490, b(1490), 50);
  for (let x = 20; x < RUND; x += 30 + Math.floor(r() * 44)) if (Math.abs(zumMond(x)) > 90) kreuz(e, x, b(x), 8 + r() * 8, (r() - 0.5) * 6);
  return e;
}

export function grund(setze: Setze): void {
  belichte(setze, hinten(), vorn());
}
