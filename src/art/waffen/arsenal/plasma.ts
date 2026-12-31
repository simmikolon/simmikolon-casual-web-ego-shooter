// Die Plasmakanone: ein schwarzer Eisenkasten mit Kühlrippen, davor eine Kammer aus Glas, in der das Plasma tobt, von eisernen Rippen
// umklammert wie von einem Brustkorb. Vorn halten vier Klauen die Ladung; beim Schuss reißen sie auf. Hinten glotzt das Schauglas heraus:
// ein Auge mit schmaler Pupille.
//
// Was leuchtet, hängt an `glut`: 0 = erloschen (eben abgefeuert, oder ohne Zelle) … 3 = gleißend. `wirbel` = welches Bild des Plasmas.
import { type Col, emi, hex, ramp } from '../../../gfx/pix';
import { noise, rot, times, type Tex, type V3 } from '../../puppe';
import { niete, schramme } from '../alter';
import { at, type Bank, type Ort, type Stoff } from '../bank';
import { achteck, leitung, type P2, rippe } from '../relikt-teile';
import { BRUENIERT, DUNKEL, HARTGUMMI, kasten, ROHSTAHL } from './teile';

/** Hier beginnt die Kammer, hier der Kragen, hier sind die Klauen zu Ende */
const KAMMER = 15,
  KRAGEN = 29,
  R = 2.35;
export const LANG = 46;
/** Die Zelle steckt quer in der linken Flanke: hier (z, y), so lang ist sie, so weit reicht sie nach rechts */
const SCHACHT = [5.6, -1.3] as const,
  TIEF = 1.4;
export const ZELLE = 8.6;
/** So viele Bilder hat das Plasma, ehe es von vorn beginnt */
export const WIRBEL = 3;

/** Plasma, dunkel nach hell – und das Glas, wenn nichts darin ist */
const LICHT: Col[] = ['#06324e', '#0c6c96', '#1fb6de', '#84eeff', '#f0feff'].map((c) => emi(c));
const AUS: Col[] = ['#060a10', '#0c161f', '#15262f', '#294652', '#5d8590'].map((c) => hex(c));
/** Die Farbe, die es auf das Eisen wirft */
export const SCHEIN = hex('#3cc8f0');
const licht = (ton: number, glut: number): Col => {
  const c = Math.max(0, Math.min(4, Math.round(ton)));
  return glut > 0 ? LICHT[Math.max(0, Math.min(4, c + glut - 2))] : AUS[c];
};
/** Gehärtetes schwarzes Eisen: dunkler als Brünierung, mit kaltem Stich */
export const EISEN: Stoff = { ramp: ramp('#040509', '#0b0d15', '#151923', '#232936', '#39414f', '#5b6676', '#8c98a8'), blank: 0.55, tief: 0.24, alt: BRUENIERT.alt };
/** Zerrissene Bänder, die durch das Glas jagen; in jedem Bild woanders */
const plasma = (glut: number, wirbel: number, cy = 0): Tex => (s) => {
  const w = Math.atan2(s.x, s.y - cy);
  const z = s.z * 0.55 + wirbel * 4.37;
  const n = noise(Math.floor(z + w * 0.9), Math.floor(w * 1.9 + 20 + wirbel * 3)) * 0.6 + noise(Math.floor(s.z * 1.3 - w * 1.5 + wirbel * 5), Math.floor(w * 3.2 + 40)) * 0.4;
  // (in der Mitte des Glases steht der helle Kern, zu den Rändern hin wird es tief)
  return licht(1.1 + 2.4 * Math.abs(s.f) + (n - 0.45) * 3, glut);
};

export interface PlasmaTeile {
  /** 0 = die Klauen umfassen die Ladung, 1 = aufgerissen */
  auf: number;
  glut: number;
  wirbel: number;
  /** so viele cm ragt die Zelle weiter heraus, null = keine da; `voll`: Sie leuchtet noch */
  zelle: number | null;
  voll: boolean;
}

/** Der Raum einer Zelle, die `raus` cm weit aus ihrem Schacht steht: y zeigt hinein, zum Kasten hin */
export const anZelle = (q: Ort, raus: number): Ort => ({ m: times(q.m, rot(0, 0, -90)), o: at(q, [TIEF - raus, SCHACHT[1], SCHACHT[0]]) });

/** Eine Zelle: ein Glas voll Plasma in einem Käfig aus Eisen; ihr Kopf liegt im Ursprung, sie reicht nach unten */
export function zelle(b: Bank, q: Ort, voll: boolean, wirbel = 0, gruppe = 60): void {
  const glas = b.teil(q, DUNKEL, { group: gruppe, kalt: true, tex: (s) => {
    const n = noise(Math.floor(s.y * 0.9 + wirbel), Math.floor(s.nx * 2 + 9));
    return licht(0.7 + 2 * Math.abs(s.f) + (n - 0.5) * 1.9, voll ? 2 : 0);
  } });
  b.rohr(glas, [0, 1 - ZELLE, 0], [0, -1.2, 0], 1.4, 1.4, 14);
  const fassung = b.teil(q, ROHSTAHL, { group: gruppe + 1 });
  b.rohr(fassung, [0, -1.4, 0], [0, 0, 0], 1.7, 1.4, 14);
  b.rohr(fassung, [0, -ZELLE, 0], [0, 1 - ZELLE, 0], 1.45, 1.75, 14);
  const stab = b.teil(q, EISEN, { group: gruppe + 2 });
  for (const w of [-160, -100, -40, 20, 80, 140]) {
    const a = (w * Math.PI) / 180;
    b.rohr(stab, [Math.cos(a) * 1.55, 1.2 - ZELLE, Math.sin(a) * 1.55], [Math.cos(a) * 1.55, -1.2, Math.sin(a) * 1.55], 0.24, 0.24, 5);
  }
}

export function kanone(b: Bank, q: Ort, { auf, glut, wirbel, zelle: raus, voll }: PlasmaTeile): void {
  // ---- Kasten: breit und schwer, oben Kühlrippen, in deren Fugen es glimmt
  const k = b.teil(q, EISEN, { group: 10 });
  const quer = (x: number, y1 = 2.5, y0 = -4.4): P2[] => [[-x * 0.62, y1], [x * 0.62, y1], [x, y1 - 1.5], [x, y0 + 1.1], [x * 0.66, y0], [-x * 0.66, y0], [-x, y0 + 1.1], [-x, y1 - 1.5]];
  b.strang(k, [{ z: 0, q: quer(2.75) }, { z: KAMMER - 1, q: quer(2.75) }, { z: KAMMER, q: quer(2.45, 2.2) }]);
  for (const x of [-1, 1]) {
    b.strich(k, [x * 2.75, 1, 0.2], [x * 2.75, 1, KAMMER - 1.1], x < 0 ? 2 : 1);
    b.strich(k, [x * 2.75, -3.3, 0.2], [x * 2.75, -3.3, KAMMER - 1.1], -2);
    b.strich(k, [x * 1.7, 2.5, 0.2], [x * 1.7, 2.5, KAMMER - 1.1], 1);
  }
  const fuge = b.teil(q, DUNKEL, { group: 11, tex: () => licht(glut > 2 ? 3 : 1.4, glut) });
  b.quader(fuge, -1.2, 1.2, 2.45, 2.62, 2.2, KAMMER - 2);
  const kuehl = b.teil(q, EISEN, { group: 12 });
  for (let i = 0; i < 6; i++) {
    const z = 1.6 + i * 2.05;
    b.koerper(kuehl, [[-1.7, 2.4, z], [1.7, 2.4, z], [1.35, 3.7, z], [-1.35, 3.7, z]], [[-1.7, 2.4, z + 1.05], [1.7, 2.4, z + 1.05], [1.35, 3.7, z + 0.9], [-1.35, 3.7, z + 0.9]]);
    b.strich(kuehl, [-1.35, 3.7, z], [1.35, 3.7, z], 2);
  }
  // linke Seite: eine aufgenietete Platte mit drei Schlitzen, dahinter leuchtet es
  const x = -2.75;
  const wange = b.teil(q, BRUENIERT, { group: 13 });
  b.platte(wange, [[1.4, -2.9], [12.6, -2.9], [13.4, -1.6], [12.4, 0.5], [2.2, 0.5], [1.4, -0.4]], x - 0.35, x + 0.1);
  b.strich(wange, [x - 0.35, 0.5, 2.2], [x - 0.35, 0.5, 12.4], 2);
  for (let i = 0; i < 2; i++) for (const d of [0, 0.42]) b.strich(wange, [x - 0.35, -0.2, 9 + i * 1.5 + d], [x - 0.35, -2.2, 9.8 + i * 1.5 + d], 0, licht(d ? 1.6 : 3, glut));
  for (const [z, y] of [[2.1, -0.5], [2.1, -2.3], [12.6, -0.6]]) niete(b, b.teil(q, ROHSTAHL, { group: 13 }), [x - 0.35, y, z], [-1, 0, 0], 0.36);
  // ... und der Schacht für die Zelle: ein Kranz aus Stahl um ein schwarzes Loch
  const kranz = b.teil(q, ROHSTAHL, { group: 17 });
  const [sz, sy] = SCHACHT;
  b.rohr(kranz, [x - 1.05, sy, sz], [x, sy, sz], 2.15, 2.35, 16);
  b.rohr(b.teil(q, DUNKEL, { group: 18 }), [x - 1.1, sy, sz], [x - 0.9, sy, sz], 1.65, 1.65, 14);
  // auf der Schräge: Fugen, und was er gezählt hat
  for (const z of [3.4, 11.2]) b.strich(k, [-1.7, 2.5, z], [-2.75, 1, z], -3);
  for (let i = 0; i < 4; i++) b.strich(k, [-1.95, 2.15, 5.6 + i * 0.95], [-2.5, 1.35, 5.6 + i * 0.95], -3);
  schramme(b, k, [-1.9, 2.2, 12], [-2.6, 1.2, 13], [0, -0.2, 0]);

  // ---- Rückwand: ein schwerer Achtkant, darin das Schauglas
  const wand = b.teil(q, BRUENIERT, { group: 14 });
  b.strang(wand, [{ z: -1.1, q: achteck(2.7, -0.7) }, { z: -0.2, q: achteck(3.1, -0.7) }, { z: 0.3, q: achteck(3.1, -0.7) }]);
  const reif = b.teil(q, ROHSTAHL, { group: 15 });
  b.rohr(reif, [0, -0.6, -1.7], [0, -0.6, -1], 1.75, 1.95, 16);
  const auge = b.teil(q, DUNKEL, { group: 16, kalt: true, tex: (s) => {
    const dx = s.x,
      dy = s.y + 0.6,
      d = Math.hypot(dx, dy);
    // (die Pupille: ein senkrechter Spalt)
    if (Math.abs(dx) < 0.27 * (1 - Math.abs(dy) / 1.25)) return hex('#02060a');
    return licht(d < 0.55 ? 4 : d < 0.9 ? 3 : d < 1.15 ? 2 : 1, glut);
  } });
  b.strang(auge, [{ z: -1.82, q: achteck(1.35, -0.6) }, { z: -1.6, q: achteck(1.35, -0.6) }]);
  for (const w of [45, 135, 225, 315]) {
    const a = (w * Math.PI) / 180;
    niete(b, b.teil(q, ROHSTAHL, { group: 14 }), [Math.cos(a) * 2.35, -0.7 + Math.sin(a) * 2.35, -1.05], [0, 0, -1], 0.34);
  }

  // ---- Träger unter der Kammer: dort liegt die linke Hand
  const traeger = b.teil(q, HARTGUMMI, { group: 20 });
  b.strang(traeger, [{ z: KAMMER - 1, q: kasten(1.9, -4.6, -2.2, 0.3, 0.7) }, { z: KRAGEN + 1, q: kasten(1.75, -4.4, -2.2, 0.3, 0.7) }]);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.strich(traeger, [s * 1.85, -2.7, KAMMER + 1.4 + i * 2], [s * 1.85, -3.9, KAMMER + 1.4 + i * 2], -2);

  // ---- Kammer: das Glas, darum die Rippen, oben der Grat
  const glas = b.teil(q, DUNKEL, { group: 21, kalt: true, tex: plasma(glut, wirbel) });
  b.rohr(glas, [0, 0, KAMMER - 0.2], [0, 0, KRAGEN + 0.2], R, R, 18);
  const rippen = b.teil(q, EISEN, { group: 22 });
  for (const s of [-1, 1] as const) for (let i = 0; i < 4; i++) rippe(b, rippen, KAMMER + 2.1 + i * 3.35, 1.25, [0, 0], [R + 0.1, R + 0.1], -48, 90, 0.85, s, 0.9);
  const grat = b.teil(q, EISEN, { group: 23 });
  b.strang(grat, [KAMMER - 0.6, KRAGEN + 0.6].map((z) => ({ z, q: [[-0.55, R - 0.1], [0.55, R - 0.1], [0.3, R + 1.25], [-0.3, R + 1.25]] as P2[] })));
  b.strich(grat, [-0.3, R + 1.25, KAMMER - 0.5], [-0.3, R + 1.25, KRAGEN + 0.5], 2);
  // ein Schlauch vom Kasten zum Kragen, links außen
  const schlauch = b.teil(q, HARTGUMMI, { group: 24 });
  leitung(b, schlauch, [[-2.5, -2.6, 12.6], [-3.5, -3, 14.8], [-3.7, -3.2, 20], [-3.6, -2.9, 25], [-2.9, -2, KRAGEN + 0.4]], 0.62);
  const schelle = b.teil(q, ROHSTAHL, { group: 25 });
  for (const [a, c] of [[[-3.55, -3.02, 15.4], [-3.6, -3.06, 16.4]], [[-3.62, -2.94, 24.2], [-3.52, -2.8, 25.4]]] as [V3, V3][]) b.rohr(schelle, a, c, 0.85, 0.85, 10);

  // ---- Kragen und Klauen
  const kragen = b.teil(q, BRUENIERT, { group: 30 });
  b.strang(kragen, [{ z: KRAGEN, q: achteck(2.7) }, { z: KRAGEN + 0.8, q: achteck(3) }, { z: KRAGEN + 2.4, q: achteck(3) }, { z: KRAGEN + 3.2, q: achteck(2.5) }]);
  for (const y of [1, -1]) b.strich(kragen, [-3, y * 1.26, KRAGEN + 0.9], [-3, y * 1.26, KRAGEN + 2.3], y > 0 ? 2 : -1);
  b.strich(kragen, [-1.26, 3, KRAGEN + 0.9], [-1.26, 3, KRAGEN + 2.3], 2);
  // die Ladung vor der Mündung
  if (glut > 0) {
    const r = [1.3, 2.3, 2.7, 2.3, 1.2].map((v) => v * (glut > 2 ? 1.25 : glut < 2 ? 0.6 : 1));
    const kugel = b.teil(q, DUNKEL, { group: 31, kalt: true, tex: (s) => licht(1.4 + 2.6 * Math.abs(s.f) + (noise(Math.floor(s.z * 1.4 + wirbel * 3), Math.floor(s.nx * 3 + 9 + wirbel)) - 0.5) * 1.6, glut) });
    for (let i = 0; i < 4; i++) b.rohr(kugel, [0, 0, KRAGEN + 5.4 + i * 1.6], [0, 0, KRAGEN + 7 + i * 1.6], r[i], r[i + 1], 14);
  }
  const klaue = b.teil(q, EISEN, { group: 32 });
  for (const w of [88, 178, 268, 358]) {
    const a = (w * Math.PI) / 180;
    // (Abstand von der Achse, Stelle, Dicke: aus dem Kragen heraus, weit ausholend, die Spitze wieder nach innen)
    const g: [number, number, number][] = [[2.7, KRAGEN + 2.6, 1.0], [4.5 + auf * 0.9, KRAGEN + 6.4, 0.95], [4.9 + auf * 1.9, KRAGEN + 10.4, 0.75], [3.6 + auf * 2.7, KRAGEN + 14, 0.45], [1.9 + auf * 3.5, LANG, 0.06]];
    const quad = ([r, z, d]: [number, number, number]): V3[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
      const rr = r + v * d * 0.75,
        t = u * d * 0.62;
      return [Math.cos(a) * rr - Math.sin(a) * t, Math.sin(a) * rr + Math.cos(a) * t, z];
    });
    for (let i = 0; i + 1 < g.length; i++) b.koerper(klaue, quad(g[i]), quad(g[i + 1]));
    for (let i = 0; i + 1 < g.length; i++) {
      const p = ([r, z, d]: [number, number, number]): V3 => [Math.cos(a) * (r + d * 0.75), Math.sin(a) * (r + d * 0.75), z];
      b.strich(klaue, p(g[i]), p(g[i + 1]), 2);
    }
  }

  // ---- Bügel, Griff und der Schacht für die Zelle
  const g = b.teil(q, HARTGUMMI, { group: 40 });
  b.platte(g, [[-2.2, -4], [2.6, -4], [1.2, -12.5], [-4, -12.5]], -1.55, 1.55);
  b.platte(g, [[1.6, -7.8], [6.4, -7.8], [6.4, -7.2], [1.6, -7.2]], -0.5, 0.5);
  if (raus !== null) zelle(b, anZelle(q, raus), voll, wirbel);
}
export const MUENDUNG: V3 = [0, 0, LANG - 3];
