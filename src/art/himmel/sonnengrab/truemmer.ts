// Was noch von der Welt übrig ist: Brocken mit Galgen, Rädern, Kreuzen und Ruinen darauf, die vor den Sternen treiben.
import { mulberry32 } from '../../../core/util';
import { HOCH, MOND_X, rausch } from '../feld';
import { baum, belichte, Ebene, galgen, kreuz, pfahl, rad, type Setze, type Zufall } from '../riss';
import { LOCH_Y, OPFER_X, OPFER_Y, UNTEN } from './masse';

/** Ein Brocken: oben eben (Höhe y), unten ein Berg, der auf dem Kopf steht; w = halbe Breite */
function brocken(e: Ebene, x: number, y: number, w: number, saat: number): number {
  const o = y + UNTEN;
  e.neu(-8);
  for (let q = -w; q < w; q++) {
    const k = 1 - Math.abs(q + 0.5) / w;
    const tief = 1.5 + w * 1.25 * k ** 0.9 * (0.5 + 0.9 * rausch(q / 6 + 90, saat, 999, 751)) + 5 * k * rausch(q / 1.7 + 90, saat, 999, 752);
    e.block(x + q, x + q + 1, o + 1.6 * rausch(q / 4 + 90, saat, 999, 753), o - tief);
  }
  return o;
}

/** Turmruine: schief, oben ausgebrochen, in einem Fenster brennt noch etwas */
function ruine(e: Ebene, x: number, o: number, w: number, h: number, saat: number): void {
  e.neu(6);
  e.block(x, x + w, (q) => o + h * (0.62 + 0.38 * rausch(q / 3 + 40, saat, 999, 761)), o - 2);
  for (let k = 0; k < 2; k++) e.bogen(x + Math.floor(w / 2) - 1, o + Math.floor(h * (0.2 + 0.3 * k)), 3, 6);
  e.fenster(x + 2, o + Math.floor(h * 0.4), 2, 3, 210);
}
/** Bogenreihe einer Kirche, von der nur noch eine Wand steht */
function wand(e: Ebene, x: number, o: number, n: number, h: number, saat: number): void {
  e.neu(4);
  e.block(x, x + n * 9 + 2, (q) => o + h * (0.55 + 0.45 * rausch(q / 5 + 20, saat, 999, 771)), o - 2);
  for (let k = 0; k < n; k++) e.bogen(x + 3 + k * 9, o + 3, 5, Math.floor(h * 0.62));
}

type Was = (e: Ebene, r: Zufall, x: number, o: number) => void;
/** [Abstand zum Loch, Höhe, halbe Breite, vorn?, was darauf steht] */
const INSELN: [number, number, number, boolean, Was][] = [
  [-372, 34, 44, true, (e, r, x, o) => (galgen(e, x - 20, o, 34, 1, 2), rad(e, x + 26, o, 26), kreuz(e, x + 38, o, 13, 1), baum(e, r, x - 36, o, 30))],
  [262, 52, 40, true, (e, _r, x, o) => (ruine(e, x - 26, o, 13, 48, 3), wand(e, x - 10, o, 3, 24, 4), pfahl(e, x + 26, o, 24, 1), kreuz(e, x + 34, o, 12, -1))],
  [-470, 82, 24, false, (e, r, x, o) => (baum(e, r, x, o, 34, true), kreuz(e, x + 14, o, 11, 1))],
  [430, 14, 54, true, (e, r, x, o) => (galgen(e, x - 34, o, 40, -1, 1), rad(e, x - 8, o, 32), galgen(e, x + 16, o, 36, 1, 3), baum(e, r, x + 48, o, 26))],
  [168, 122, 13, false, (e, _r, x, o) => kreuz(e, x, o, 12, 2)],
  [-196, 118, 11, false, (e, _r, x, o) => pfahl(e, x, o, 16, 1)],
  [610, 66, 30, false, (e, _r, x, o) => (wand(e, x - 20, o, 4, 30, 9), rad(e, x + 22, o, 18))],
  [-585, 6, 48, true, (e, r, x, o) => (ruine(e, x - 38, o, 15, 56, 12), galgen(e, x - 10, o, 32, 1, 2), kreuz(e, x + 34, o, 16, -2), baum(e, r, x + 46, o, 24, true))],
  [-120, -14, 34, true, (e, _r, x, o) => (wand(e, x - 24, o, 3, 22, 15), pfahl(e, x + 14, o, 20, -1), kreuz(e, x + 24, o, 12, 1))],
  [120, -22, 24, false, (e, r, x, o) => (baum(e, r, x - 8, o, 26), kreuz(e, x + 12, o, 11, 1))],
];

export function truemmer(setze: Setze): void {
  const hinten = new Ebene(),
    vorn = new Ebene();
  const r = mulberry32(741);
  // Splitter, zum Loch hin immer mehr: dorthin treibt alles. Kantige Brocken, jeder anders gedreht
  for (let n = 0; n < 130; n++) {
    const dx = (r() < 0.5 ? -1 : 1) * (60 + r() ** 1.5 * 650),
      y = -46 + r() * 164,
      l = 1.4 + r() ** 3 * 10,
      dreh = r() * 3.14,
      flach = 0.45 + 0.35 * r();
    // (der sterbende Stern und die Scheibe bleiben frei)
    if (Math.hypot(dx - OPFER_X, y - OPFER_Y) < 50 || (Math.abs(dx) < 160 && Math.abs(y - LOCH_Y) < 46)) continue;
    const e = r() < 0.6 ? hinten : vorn;
    e.neu(-4);
    e.gedreht(MOND_X + dx, y + UNTEN, l, dreh, 1.5, (u, v) => {
      const w = Math.atan2(v / flach, u);
      const rand = 0.72 + 0.5 * rausch((w / 6.2832 + 0.5) * 6, n, 6, 755);
      return Math.hypot(u, v / flach) < rand ? [u + v * 1.4 > 0.1 ? 1 : 2, 0] : null;
    });
  }
  for (const [n, [dx, y, w, nah, was]] of INSELN.entries()) {
    const e = nah ? vorn : hinten;
    const x = MOND_X + dx;
    was(e, r, x, brocken(e, x, y, w, 40 + n));
  }
  belichte((x, y, ebene, ton, licht) => y < HOCH && setze(x, y, ebene, ton, licht), hinten, vorn);
}
