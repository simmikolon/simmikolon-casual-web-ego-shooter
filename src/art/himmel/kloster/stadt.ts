// Die tote Stadt am Horizont, in zwei Ebenen: hinten im Dunst Türme, Giebel und die Ruine einer Kathedrale, vorn fast schwarz die Hügel mit
// Galgen, Rädern und kahlen Bäumen. Durch Fenster und Maßwerk sieht man hindurch bis zum Himmel. Von den Hofmauern verdeckt sind je nach
// Standort die untersten 25 bis 55 Punkte, darum steht das Wichtige hoch.
import { mulberry32 } from '../../../core/util';
import { rausch, RUND } from '../feld';
import { baum, belichte, Ebene, galgen, kreuz, pfahl, rad, zumMond, type Setze, type Zufall } from '../riss';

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

/** Malt die Stadt. Hell sind die Kanten, die zum Mond schauen. */
export function stadt(setze: Setze): void {
  belichte(setze, hinten(), vorn());
}
