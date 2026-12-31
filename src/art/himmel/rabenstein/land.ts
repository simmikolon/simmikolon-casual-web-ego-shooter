// Das Land um den Richtplatz: hinten ein Moor im Regen mit einer Burg, zerschossenen Mühlen und der Stadt, die hier richten lässt, vorn die Hügel
// mit den Hochgerichten. Dreibeinige Galgen, an denen ein ganzes Dorf Platz hat, Räder auf hohen Pfählen, kahle Bäume.
import { mulberry32 } from '../../../core/util';
import { rausch, RUND } from '../feld';
import { baum, belichte, Ebene, galgen, kreuz, leiche, pfahl, rabe, rad, zumMond, type Setze, type Zufall } from '../riss';

/** Runder Wehrturm mit Zinnen; `ab` = um so viel ist er abgebrochen */
function turm(e: Ebene, r: Zufall, x: number, w: number, h: number, ab = 0): void {
  e.neu();
  e.block(x, x + w, (q) => h - ab * (0.4 + 0.6 * rausch(q * 0.5, 0, 999, 431)));
  if (!ab) {
    e.block(x - 2, x + w + 2, h, h - 6);
    for (let q = x - 2; q < x + w + 2; q += 4) e.block(q, q + 2, h + 3, h);
  }
  e.bogen(x + Math.floor(w / 2) - 1, Math.floor(h * 0.72), 2, 6);
  if (r() < 0.6) e.fenster(x + Math.floor(w / 2) - 1, Math.floor(h * 0.52), 2, 4, 190);
}

/** Die Burg auf ihrem Fels: Bergfried, zwei Türme, dazwischen Mauer; vom Bergfried hängen die Käfige */
function burg(e: Ebene, r: Zufall, m: number): void {
  e.neu();
  e.block(m - 74, m + 74, (q) => 50 - 0.0052 * (q - m) ** 2 + 5 * rausch(q / 7, 0, 999, 441) + 3 * rausch(q / 2.4, 1, 999, 442));
  e.neu();
  e.block(m - 40, m + 42, (q) => 64 + ((Math.floor(q / 3) & 1) === 0 ? 3 : 0));
  turm(e, r, m - 48, 13, 78);
  turm(e, r, m + 34, 14, 72, 9);
  turm(e, r, m - 12, 21, 100);
  e.neu();
  e.block(m - 4, m + 6, (q) => 103 + 17 * (1 - Math.abs(q + 0.5 - m - 1) / 5));
  for (const s of [-1, 1]) {
    e.neu();
    e.strich(m - 1 + s * 12, 95, m - 1 + s * 24, 95);
    e.strich(m - 1 + s * 23, 95, m - 1 + s * 23, 88);
    e.block(m - 3 + s * 23, m + 2 + s * 23, 88, 79);
    for (const q of [-2, 0]) e.loch(m + q + s * 23 + 0.5, 84);
  }
}

/** Windmühle ohne Müller: zerrissene Flügel im Winkel w, an einem hängt einer */
function muehle(e: Ebene, x: number, h: number, w: number): void {
  e.neu();
  e.block(x - 9, x + 9, (q) => (Math.abs(q + 0.5 - x) < 9 - h * 0.0 ? h : 0), 0);
  e.block(x - 7, x + 7, (q) => h + 9 * (1 - Math.abs(q + 0.5 - x) / 8));
  e.neu();
  for (let k = 0; k < 4; k++) {
    const a = w + (k * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a),
      l = k === 2 ? 17 : 31;
    e.strich(x, h, x + c * l, h + s * l, 2, 1);
    // Sprossen, dazwischen Reste vom Tuch
    for (let t = 9; t < l; t += 4) e.strich(x + c * t, h + s * t, x + c * t - s * 6, h + s * t + c * 6);
    e.strich(x + c * 9 - s * 6, h + s * 9 + c * 6, x + c * l - s * 6, h + s * l + c * 6);
    if (k === 1) for (let t = 10; t < 21; t++) e.strich(x + c * t, h + s * t, x + c * t - s * 5, h + s * t + c * 5);
  }
  leiche(e, x + Math.cos(w) * 25, h + Math.sin(w) * 25, 5, 1);
}

/** Hochgericht: drei gemauerte Pfeiler, darauf Balken, und Platz für viele */
function hochgericht(e: Ebene, x: number, boden: number, h: number, w: number): void {
  e.neu();
  const o = boden + h;
  for (const q of [0, 0.52, 1]) e.block(x + q * w - 2, x + q * w + 3, o + (q === 0.52 ? 5 : 0), boden - 6);
  e.neu();
  e.block(x - 4, x + w + 5, o + 1, o - 2);
  e.strich(x, o, x + w * 0.52, o + 5, 2);
  e.strich(x + w * 0.52, o + 5, x + w, o, 2);
  const n = Math.floor(w / 13);
  for (let k = 0; k < n; k++) if (k !== 2) leiche(e, x + 8 + k * 12.6, o - 2, 5 + ((k * 5) % 7), k % 2 ? 1 : -1);
  rabe(e, x + w * 0.24, o + 1);
  rabe(e, x + w + 1, o + 1);
}

function hinten(): Ebene {
  const e = new Ebene(),
    r = mulberry32(1587);
  e.neu();
  e.block(0, RUND, (x) => 25 + 12 * rausch(x / 64, 0, 24, 451) + 3 * rausch(x / 8, 0, 192, 452));
  // die Stadt: ein paar Mauertürme und Dächer, beiderseits des Auges, geduckt
  for (const [m, n] of [
    [1010, 9],
    [1310, 9],
    [120, 6],
  ]) {
    e.neu();
    e.block(m - n * 8, m + n * 8, 40);
    for (let k = 0; k < n; k++) {
      const x = m - n * 8 + k * 16 + Math.floor(r() * 5),
        w = 8 + Math.floor(r() * 5),
        h = 42 + r() * 10;
      e.neu();
      e.block(x, x + w, (q) => h + w * 0.8 * (1 - Math.abs(q + 0.5 - x - w / 2) / (w / 2)));
      if (r() < 0.45) e.fenster(x + 3, Math.floor(h - 3), 2, 2, 120 + r() * 110);
    }
    turm(e, r, m - n * 8 - 4, 9, 60);
    turm(e, r, m + n * 4, 8, 66, r() < 0.5 ? 6 : 0);
  }
  burg(e, r, 768);
  muehle(e, 96, 66, 0.5);
  muehle(e, 604, 62, 0.95);
  muehle(e, 1420, 64, 0.2);
  return e;
}

function vorn(): Ebene {
  const e = new Ebene(),
    r = mulberry32(1693);
  const huegel = (x: number): number => {
    const m = Math.min(1, Math.abs(zumMond(x)) / 240);
    const berg = (q: number, breit: number, hoch: number): number => {
      let d = Math.abs(x - q);
      d = Math.min(d, RUND - d);
      return hoch * Math.exp(-((d / breit) ** 2));
    };
    return (18 + 10 * rausch(x / 64, 0, 24, 461)) * (0.5 + 0.5 * m) + 2 * rausch(x / 5, 0, 307, 462) + berg(300, 46, 15) + berg(476, 50, 17) + berg(24, 54, 20) + berg(664, 42, 16) + berg(900, 40, 17) + berg(1380, 44, 16);
  };
  e.neu();
  e.block(0, RUND, huegel);
  const b = (x: number): number => Math.floor(huegel(x));
  hochgericht(e, 440, b(470), 38, 66);
  hochgericht(e, 2, b(20), 40, 52);
  hochgericht(e, 868, b(894), 36, 52);
  galgen(e, 288, b(288), 40, 1, 1);
  galgen(e, 1366, b(1366), 38, 1, 2);
  galgen(e, 662, b(662), 38, -1, 1, 1);
  for (const [x, h] of [
    [320, 30],
    [262, 24],
    [524, 28],
    [540, 21],
    [72, 27],
    [90, 21],
    [640, 27],
    [700, 22],
    [846, 25],
    [940, 30],
    [956, 23],
    [1352, 25],
    [1414, 30],
    [1430, 22],
  ]) {
    rad(e, x, b(x), h);
  }
  for (const [x, h, s] of [
    [244, 22, 1],
    [560, 24, -1],
    [1500, 22, 1],
    [724, 24, 1],
    [828, 20, -1],
    [1340, 21, -1],
  ]) {
    pfahl(e, x, b(x), h, s);
  }
  for (const [x, h, t] of [
    [200, 54, 1],
    [590, 50, 0],
    [130, 46, 0],
    [780, 44, 1],
    [1002, 46, 0],
    [1292, 44, 1],
    [1470, 52, 0],
  ]) {
    baum(e, r, x, b(x), h, t === 1);
  }
  for (let x = 14; x < RUND; x += 30 + Math.floor(r() * 46)) if (Math.abs(zumMond(x)) > 150) kreuz(e, x, b(x), 7 + r() * 7, (r() - 0.5) * 5);
  return e;
}

export function land(setze: Setze): void {
  belichte(setze, hinten(), vorn());
}
