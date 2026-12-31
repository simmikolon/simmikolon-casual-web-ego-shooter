// Das Plasmagewehr: eine Schale aus heller Keramik, zerkratzt und verrußt, darunter schwarzes Eisen. Zwischen beiden glüht es blau hervor. Durch die
// Haube hat etwas seine Krallen gezogen, auch dort leuchtet es heraus. Vorn liegt der Beschleuniger offen in seinen Spulen, dahinter drei Stacheln,
// von denen die Bolzen springen. Hinten sperrt sich ein Maul auf, und zwischen den Zähnen leuchtet ein kleiner Schirm: Darauf steht, wie viel
// noch drin ist (die Zahl schreibt hud/arsenal.ts).
//
// Es frisst dieselben Zellen wie die Plasmakanone (plasma.ts), nur stecken sie hier unten drin wie ein Magazin.
import { type Col, emi, hex, ramp } from '../../../gfx/pix';
import { noise, type Tex, type V3 } from '../../puppe';
import { niete, schramme, wolke } from '../alter';
import { at, type Bank, type Ort, type Stoff } from '../bank';
import { achteck, KNOCHEN, type P2 } from '../relikt-teile';
import { EISEN, zelle } from './plasma';
import { BRUENIERT, DUNKEL, HARTGUMMI, kasten, ROHSTAHL } from './teile';

/** Hier endet der Kasten, hier der Beschleuniger */
const KASTEN = 15,
  VORN = 37;
export const LANG = 46;
/** Hier steckt die Zelle: Mitte des Schachts, Unterkante des Kastens */
const SCHACHT = 10.4,
  UNTEN = -3.4;

/** Dunkel nach hell – und wenn nichts mehr leuchtet */
const LICHT: Col[] = ['#0b1450', '#1d3ac0', '#4a7dff', '#a9ccff', '#f4f9ff'].map((c) => emi(c));
const AUS: Col[] = ['#05060d', '#0b0e1c', '#141a30', '#243052', '#4a5c86'].map((c) => hex(c));
export const SCHEIN = hex('#5a86ff');
const licht = (ton: number, glut: number): Col => {
  const c = Math.max(0, Math.min(4, Math.round(ton)));
  return glut > 0 ? LICHT[Math.max(0, Math.min(4, c + glut - 2))] : AUS[c];
};
/** Gebrannte Keramik: an den Kanten abgeplatzt, in den Mulden sitzt Ruß */
const verrusst: Tex = (s) => {
  const n = wolke(s.z * 0.5 + 3, (s.x + s.y) * 1.5 + 11) * 0.6 + wolke(s.z * 1.7 + 8, (s.x - s.y) * 2.4) * 0.4;
  if (n < 0.27) s.l -= 0.3;
  else if (n < 0.4) s.l -= 0.14;
  else if (n > 0.8) s.l += 0.06;
};
const KERAMIK: Stoff = { ramp: ramp('#100e15', '#2a2730', '#4e4a53', '#7a757c', '#a7a1a3', '#d3ccc6', '#f4efe6'), blank: 0.4, tief: 0.22, alt: verrusst };

export interface GewehrTeile {
  /** 0 = erloschen, 1 = matt, 2 = bereit, 3 = eben gefeuert */
  glut: number;
  /** welches Bild des Plasmas */
  wirbel: number;
  /** so viele cm hängt die Zelle heraus, null = keine da; `voll`: Sie leuchtet noch */
  zelle: number | null;
  voll: boolean;
}

/** Der Raum einer Zelle, die `raus` cm weit aus dem Schacht hängt */
export const anSchacht = (q: Ort, raus: number): Ort => ({ m: q.m, o: at(q, [0, UNTEN + 0.8 - raus, SCHACHT - raus * 0.14]) });
/** Mitte des Schirms */
export const SCHIRM: V3 = [0, 0.1, -1.4];

export function gewehr(b: Bank, q: Ort, { glut, wirbel, zelle: raus, voll }: GewehrTeile): void {
  // ---- Kern: schwarzes Eisen
  const k = b.teil(q, EISEN, { group: 10 });
  const quer = (x: number, y1: number, y0: number): P2[] => [[-x * 0.6, y1], [x * 0.6, y1], [x, y1 - 1.2], [x, y0 + 1], [x * 0.66, y0], [-x * 0.66, y0], [-x, y0 + 1], [-x, y1 - 1.2]];
  b.strang(k, [{ z: 0, q: quer(2.3, 2.2, UNTEN) }, { z: KASTEN - 2, q: quer(2.3, 1.9, UNTEN) }, { z: KASTEN + 1, q: quer(1.9, 1.5, -2.6) }]);

  // ---- Schale: oben eine Haube, nach vorn flacher, links und rechts eine Wange
  const haube = b.teil(q, KERAMIK, { group: 12 });
  const dach = (w: number, h: number, u: number): P2[] => [[-w * 0.42, h], [w * 0.42, h], [w, h - 1.9], [w, u], [-w, u], [-w, h - 1.9]];
  b.strang(haube, [{ z: 0.8, q: dach(2.7, 3.3, 0.5) }, { z: 3, q: dach(2.95, 3.6, 0.5) }, { z: 12, q: dach(2.85, 3.1, 0.5) }, { z: KASTEN + 1.6, q: dach(2.3, 2.5, 0.6) }]);
  for (const s of [-1, 1]) {
    b.strich(haube, [s * 1.24, 3.6, 3.1], [s * 1.2, 3.1, 12], s < 0 ? 1 : -1);
    b.strich(haube, [s * 2.95, 1.7, 3.1], [s * 2.85, 1.2, 12], s < 0 ? 1 : -1);
  }
  // (Fugen quer über die Haube, und wo die Keramik abgeplatzt ist)
  for (const z of [3, 12.4]) {
    b.strich(haube, [-1.2, z < 5 ? 3.6 : 3.1, z], [-2.9, z < 5 ? 1.7 : 1.2, z], -3);
    b.strich(haube, [-1.2, z < 5 ? 3.6 : 3.1, z], [1.2, z < 5 ? 3.6 : 3.1, z], -2);
  }
  schramme(b, haube, [-0.6, 3.42, 6], [0.5, 3.35, 7.6], [0, -0.1, 0.3]);
  schramme(b, haube, [0.2, 3.2, 9.6], [0.9, 3.15, 11], [0, -0.1, 0.3]);
  // drei Krallen sind quer durch die linke Schräge gefahren
  const riss = (z: number, v: number): V3 => [-1.3 - (1 - v) * 1.45, 3.5 - (z - 3) * 0.055 - (1 - v) * 1.7, z];
  for (const [z, v0, v1] of [[4.6, 0.1, 0.9], [7.2, 0, 1], [9.8, 0.2, 0.85]]) {
    const oben = riss(z + 1.5, v1),
      unten = riss(z, v0);
    const neben = ([x, y, w]: V3, d: number): V3 => [x, y, w + d];
    b.strich(haube, neben(oben, 0.45), neben(unten, 0.35), 0, licht(glut > 2 ? 4 : 3, glut), 1.4);
    b.strich(haube, oben, unten, 0, licht(glut > 2 ? 3 : 2, glut), 1.4);
    b.strich(haube, neben(oben, -0.45), neben(unten, -0.35), -3, undefined, 1.4);
  }
  for (const s of [-1, 1]) {
    const wange = b.teil(q, KERAMIK, { group: 13 });
    b.platte(wange, [[1, -0.7], [13.2, -0.7], [15, -1.6], [12.6, -3.1], [2.6, -3.1], [1, -2]], s < 0 ? -2.95 : 2.2, s < 0 ? -2.2 : 2.95);
    b.strich(wange, [s * 2.95, -0.7, 1.2], [s * 2.95, -0.7, 13.2], 2);
    b.strich(wange, [s * 2.95, -3, 7.4], [s * 2.95, -0.9, 8.2], -2);
    niete(b, b.teil(q, ROHSTAHL, { group: 13 }), [s * 2.95, -1.4, 2.3], [s, 0, 0], 0.3);
    niete(b, b.teil(q, ROHSTAHL, { group: 13 }), [s * 2.95, -1.5, 12.8], [s, 0, 0], 0.3);
  }
  // der Spalt zwischen Haube und Wange: da scheint es heraus
  const spalt = b.teil(q, DUNKEL, { group: 14, kalt: true, tex: (s) => licht(1.6 + (noise(Math.floor(s.z * 0.8 + wirbel * 4.1), 7) - 0.35) * 2.6, glut) });
  b.quader(spalt, -2.42, 2.42, -0.7, 0.5, 1.2, KASTEN - 1);

  // ---- Rückseite: ein Maul aus Eisen, zwischen den Zähnen der Schirm, darüber zwei zornige Wülste
  const rahmen = b.teil(q, BRUENIERT, { group: 15 });
  b.strang(rahmen, [{ z: -1, q: kasten(2.75, -2.5, 2.4, 0.8, 1) }, { z: 0.8, q: kasten(2.95, -3.1, 2.9, 0.8, 0.9) }]);
  const schirm = b.teil(q, DUNKEL, { group: 16, kalt: true, tex: (s) => {
    const rand = Math.max(Math.abs(s.x) / 2.15, Math.abs(s.y - SCHIRM[1]) / 1.75);
    if (rand > 0.9) return licht(1, Math.min(glut, 2));
    // (feine Zeilen, wie bei einer alten Röhre)
    return glut ? (Math.floor(s.y * 7.5 + 40) & 1 ? hex('#0c1746') : hex('#080e2c')) : hex('#06070e');
  } });
  b.quader(schirm, -2.15, 2.15, SCHIRM[1] - 1.75, SCHIRM[1] + 1.75, -1.4, -0.9);
  const zahn = b.teil(q, KNOCHEN, { group: 17 });
  for (const [x, l] of [[-1.85, 1.05], [-1.05, 0.72], [-0.35, 0.6], [0.35, 0.6], [1.05, 0.72], [1.85, 1.05]]) {
    b.rohr(zahn, [x, SCHIRM[1] + 2, -1.35], [x * 0.97, SCHIRM[1] + 1.95 - l, -2], 0.4, 0.05, 6);
    b.rohr(zahn, [x, SCHIRM[1] - 2, -1.35], [x * 0.97, SCHIRM[1] - 1.95 + l * 0.85, -2], 0.4, 0.05, 6);
  }
  const wulst = b.teil(q, EISEN, { group: 18 });
  for (const s of [-1, 1]) {
    b.koerper(wulst, [[s * 0.1, 1.75, -2], [s * 0.1, 2.35, -1.7], [s * 0.1, 2.5, 0.4], [s * 0.1, 1.75, 0.4]], [[s * 2.95, 2.5, -2], [s * 3.1, 3.4, -1.7], [s * 2.9, 3.3, 0.4], [s * 2.8, 2.4, 0.4]]);
    b.strich(wulst, [s * 0.2, 2.36, -1.7], [s * 3.05, 3.38, -1.7], 2);
  }

  // ---- Beschleuniger: ein Rohr aus Licht in vier Spulen, darunter der Vorderschaft, an den Seiten je eine Schiene
  const rohr = b.teil(q, DUNKEL, { group: 20, kalt: true, tex: (s) => {
    // (Ringe aus Licht laufen nach vorn)
    const w = (((s.z * 0.19 - wirbel / 3) % 1) + 1) % 1;
    return licht(0.9 + 1.9 * Math.abs(s.f) + (w < 0.36 ? 1.3 : 0), glut);
  } });
  b.rohr(rohr, [0, 0.25, KASTEN], [0, 0, VORN + 1], 1.95, 1.75, 16);
  const griff = b.teil(q, HARTGUMMI, { group: 22 });
  b.strang(griff, [{ z: KASTEN, q: kasten(1.9, -4.2, -1.3, 0.3, 0.8) }, { z: VORN - 1.5, q: kasten(1.6, -3.7, -1.3, 0.3, 0.7) }]);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.strich(griff, [s * 1.8, -1.9, KASTEN + 2 + i * 2.5], [s * 1.8, -3.3, KASTEN + 2 + i * 2.5], -2);
  const schiene = b.teil(q, KERAMIK, { group: 21 });
  for (const s of [-1, 1]) {
    b.platte(schiene, [[KASTEN, -1.5], [VORN, -1.3], [VORN, -0.4], [KASTEN, -0.1]], s < 0 ? -2.5 : 1.9, s < 0 ? -1.9 : 2.5);
    b.strich(schiene, [s * 2.5, -0.1, KASTEN + 0.4], [s * 2.5, -0.4, VORN - 0.2], 1);
  }
  const spule = b.teil(q, EISEN, { group: 23 });
  for (let i = 0; i < 4; i++) {
    const z = KASTEN + 3.6 + i * 4.9;
    b.strang(spule, [{ z, q: achteck(2.3, 0.1) }, { z: z + 0.3, q: achteck(2.65, 0.1) }, { z: z + 1, q: achteck(2.65, 0.1) }, { z: z + 1.3, q: achteck(2.3, 0.1) }]);
    b.strich(spule, [-1.1, 2.75, z + 0.35], [-2.65, 1.2, z + 0.35], 2);
  }

  // ---- Mündung: ein Kragen, darum drei Stacheln, dazwischen sammelt es sich
  const kragen = b.teil(q, BRUENIERT, { group: 30 });
  b.strang(kragen, [{ z: VORN - 1, q: achteck(2) }, { z: VORN, q: achteck(2.55) }, { z: VORN + 1.6, q: achteck(2.55) }, { z: VORN + 2.4, q: achteck(1.9) }]);
  b.strich(kragen, [-1.07, 2.55, VORN + 0.1], [-1.07, 2.55, VORN + 1.5], 2);
  if (glut > 0) {
    const funke = b.teil(q, DUNKEL, { group: 31, kalt: true, tex: (s) => licht(2 + 2 * Math.abs(s.f) + (noise(Math.floor(s.z * 1.4 + wirbel * 3), wirbel + 5) - 0.5), glut) });
    const r = [0.5, 0.95, 1.5][glut - 1];
    b.rohr(funke, [0, 0, VORN + 2], [0, 0, VORN + 4.4], r * 0.8, r, 12);
    b.rohr(funke, [0, 0, VORN + 4.4], [0, 0, VORN + 6.6], r, 0.1, 12);
  }
  const stachel = b.teil(q, KNOCHEN, { group: 32 });
  for (const w of [90, 205, 335]) {
    const a = (w * Math.PI) / 180;
    const g: [number, number, number][] = [[2.2, VORN + 0.8, 0.9], [3.3, VORN + 3.6, 0.8], [3.4, VORN + 6.4, 0.55], [2.5, LANG, 0.05]];
    const p = ([r, z]: [number, number, number]): V3 => [Math.cos(a) * r, Math.sin(a) * r, z];
    for (let i = 0; i + 1 < g.length; i++) b.rohr(stachel, p(g[i]), p(g[i + 1]), g[i][2], g[i + 1][2], 7);
  }

  // ---- Griff, Bügel, Schacht und Zelle
  const g = b.teil(q, HARTGUMMI, { group: 40 });
  b.platte(g, [[-1.4, -3.2], [3.2, -3.2], [1.9, -11.8], [-3.2, -11.8]], -1.5, 1.5);
  b.platte(g, [[2.4, -7], [7.4, -7], [7.4, -6.4], [2.4, -6.4]], -0.5, 0.5);
  const schacht = b.teil(q, BRUENIERT, { group: 41 });
  b.quader(schacht, -2.1, 2.1, UNTEN - 1.5, UNTEN + 0.6, SCHACHT - 2.4, SCHACHT + 2.4);
  b.strich(schacht, [-2.1, UNTEN - 1.4, SCHACHT - 2.3], [-2.1, UNTEN - 1.4, SCHACHT + 2.3], 2);
  if (raus !== null) zelle(b, anSchacht(q, raus), voll, wirbel);
}
export const MUENDUNG: V3 = [0, 0, LANG - 2];
