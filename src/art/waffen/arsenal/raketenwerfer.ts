// Der Raketenwerfer: ein weites Rohr, dahinter eine Trommel mit fünf Kammern. Von hinten sieht man jeder an, ob noch eine Rakete darin steckt.
// Umklammert wird die Trommel von der Knochenhand eines Dämons; durch ihren Rücken ist ein Nagel getrieben, und um ihn dreht sie sich. Vorn
// stehen Hauer aus dem Trichter.
//
// Die oberste Kammer liegt hinter dem Rohr. Nach jedem Schuss rückt die Trommel um eine Kammer weiter (dreh 0..1), die Hand bleibt stehen. Geladen
// wird von hinten in die Kammer links oben (LADEPLATZ), eine Rakete nach der anderen.
import { type Col, emi, hex, ramp } from '../../../gfx/pix';
import { rot, times, type Tex, type V3 } from '../../puppe';
import { niete, schramme } from '../alter';
import { at, type Bank, type Ort, type Stoff } from '../bank';
import { MESSING } from '../faust';
import { KNOCHEN, type P2 } from '../relikt-teile';
import { EISEN } from './plasma';
import { BRUENIERT, DUNKEL, HARTGUMMI, kasten, NUSS, OLIV, ROHSTAHL } from './teile';

export const KAMMERN = 5;
export const LANG = 50;
/** Die Trommel: hinten, vorn; so weit unter dem Rohr liegt ihre Achse – und so weit außen darin die Kammern; so dick sind sie */
const HINTEN = 6,
  VORN = 19;
const ACHSE = 3.5,
  WAND = 1.95,
  WEITE = 1.62;
const ROHR = 2.5;
/** Hier steckt er die Raketen hinein: so viele Kammern neben der obersten (nach links) */
const LADEPLATZ = 1;
export const RAKETE = 14.4;

const LAUF: Stoff = { ramp: ramp('#05060c', '#0b0e17', '#161a26', '#262c3b', '#3c4456', '#5d677c', '#9ba7b8'), blank: 0.5, tief: 0.3 };
/** Was glimmt: tief nach hell */
const GLUT: Col[] = [emi('#6e2c04'), emi('#c45e0a'), emi('#f6a02c'), emi('#ffe6a0')];

export interface WerferTeile {
  /** Kammern, in denen eine Rakete steckt: 0 = die oberste, dann weiter in der Richtung, aus der die nächste nachrückt */
  voll: readonly number[];
  /** so weit (0..1) ist die Trommel schon zur nächsten Kammer gerückt */
  dreh: number;
  /** 0 = die Wunde um den Nagel glimmt, 1 = sie gleißt (eben geschossen) */
  glut: number;
}

/** Mitte einer Kammer (Raum der Waffe). Die Trommel dreht sich von hinten gesehen gegen die Uhr: Von rechts rückt die nächste nach oben */
const kammer = (n: number): P2 => {
  const w = Math.PI / 2 - (n / KAMMERN) * Math.PI * 2;
  return [Math.cos(w) * ACHSE, Math.sin(w) * ACHSE - ACHSE];
};

/** Haifischmaul auf dem Sprengkopf: schwarz, darin zwei Reihen weißer Zähne */
const maul: Tex = (s) => {
  const w = ((Math.atan2(s.x, s.y) / 6.2832) * 14 + 40) % 1;
  const zacke = 1 - Math.abs(w - 0.5) * 2;
  const v = (s.z - 8.5) / 2;
  if (v < 0 || v > 1) return;
  if (v < zacke * 0.46 || 1 - v < zacke * 0.46) return hex(s.l > 0.55 ? '#efe6cc' : '#a89c84');
  return hex('#0a0608');
};
/** Eine Rakete, ihr Boden im Ursprung, die Spitze nach vorn */
export function rakete(b: Bank, q: Ort, gruppe = 70, flossen = 0.5): void {
  const boden = b.teil(q, ROHSTAHL, { group: gruppe });
  b.rohr(boden, [0, 0, 0], [0, 0, 0.9], 1.5, 1.56, 16);
  b.rohr(b.teil(q, MESSING, { group: gruppe + 1 }), [0, 0, -0.35], [0, 0, 0.1], 1.02, 1.1, 14);
  b.rohr(b.teil(q, DUNKEL, { group: gruppe + 1 }), [0, 0, -0.42], [0, 0, -0.2], 0.66, 0.66, 12);
  const rumpf = b.teil(q, OLIV, { group: gruppe + 2, tex: (s) => (s.z > 6.9 && s.z < 7.7 ? hex(s.l > 0.6 ? '#f0a63a' : s.l > 0.35 ? '#c0701a' : '#6e3a10') : undefined) });
  b.rohr(rumpf, [0, 0, 0.8], [0, 0, 8.4], 1.5, 1.5, 16);
  const fl = b.teil(q, EISEN, { group: gruppe + 3 });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a);
    const p = (r: number, t: number, z: number): V3 => [c * r - s * t, s * r + c * t, z];
    b.koerper(fl, [p(1.2, -0.14, 0.7), p(1.2, 0.14, 0.7), p(1.5 + flossen, 0.14, 0.4), p(1.5 + flossen, -0.14, 0.4)], [p(1.2, -0.14, 4.6), p(1.2, 0.14, 4.6), p(1.5 + flossen * 0.4, 0.14, 3.4), p(1.5 + flossen * 0.4, -0.14, 3.4)]);
  }
  const kopf = b.teil(q, EISEN, { group: gruppe + 4, tex: maul });
  for (const [z0, r0, z1, r1] of [[8.4, 1.56, 10.6, 1.56], [10.6, 1.56, 12, 1.3], [12, 1.3, 13.2, 0.85]]) b.rohr(kopf, [0, 0, z0], [0, 0, z1], r0, r1, 16);
  b.rohr(b.teil(q, MESSING, { group: gruppe + 5 }), [0, 0, 13.2], [0, 0, RAKETE], 0.7, 0.24, 10);
}

/** Der Raum einer Rakete, die noch `raus` cm hinter ihrem Platz in der Kammer steht, in die er lädt */
export const anKammer = (q: Ort, raus: number): Ort => {
  const [x, y] = kammer(-LADEPLATZ);
  return { m: q.m, o: at(q, [x, y, HINTEN + 0.2 - raus]) };
};
/** ... und der einer linken Faust um ihren Rumpf: von links, die Finger darüber. Zuletzt schiebt sie nur noch am Boden */
export const anRakete = (r: Ort, raus: number): Ort => ({ m: times(times(r.m, rot(0, -90, 0)), rot(60, 0, 0)), o: at(r, [0, 0, Math.min(-0.2, raus - 2.2)]) });

/** Die Knochenhand auf der Trommel: Handrücken, vier Finger, die vorn darüber greifen, und der Nagel */
function klaue(b: Bank, q: Ort, glut: number): void {
  const z = HINTEN - 1.3;
  const kn = b.teil(q, KNOCHEN, { group: 30 });
  const p = (w: number, r: number, zz: number): V3 => [Math.cos(w) * r, Math.sin(w) * r - ACHSE, zz];
  for (const n of [0.5, 1.5, 3.5, 4.5]) {
    const w = Math.PI / 2 - (n / KAMMERN) * Math.PI * 2;
    const f = b.teil(q, KNOCHEN, { group: 31 + n });
    // Mittelhand, Knöchel, zwei Glieder über die Trommel hinweg, eine Kralle
    b.rohr(f, p(w, 1.1, z), p(w, 4.9, z - 0.1), 0.62, 0.5, 8);
    b.rohr(f, p(w, 4.6, z - 0.2), p(w, 5.9, z + 0.3), 0.78, 0.74, 8);
    b.rohr(f, p(w, 5.9, z + 0.2), p(w, 6.2, z + 5), 0.7, 0.46, 8);
    b.rohr(f, p(w, 6.2, z + 4.8), p(w, 6.15, z + 5.8), 0.64, 0.6, 8);
    b.rohr(f, p(w, 6.15, z + 5.8), p(w, 5.9, z + 9), 0.5, 0.38, 8);
    b.rohr(b.teil(q, EISEN, { group: 31 + n }), p(w, 5.9, z + 8.8), p(w, 5.2, z + 12), 0.5, 0.05, 8);
  }
  b.rohr(kn, [0, -ACHSE, z - 0.35], [0, -ACHSE, z + 0.8], 1.5, 1.9, 12);
  // die Wunde: Risse, in denen es glimmt
  const wunde = b.teil(q, DUNKEL, { group: 36, kalt: true, tex: (s) => {
    const w = Math.atan2(s.x, s.y + ACHSE),
      r = Math.hypot(s.x, s.y + ACHSE);
    const t = 1.5 - (r - 0.7) * 1.6 + Math.sin(w * 7) * 0.7 + glut * 1.6;
    return t > 0 ? GLUT[Math.min(3, Math.floor(t))] : undefined;
  } });
  b.rohr(wunde, [0, -ACHSE, z - 0.42], [0, -ACHSE, z], 1.22, 1.22, 12);
  const nagel = b.teil(q, ROHSTAHL, { group: 37 });
  b.rohr(nagel, [0, -ACHSE, z - 1.5], [0, -ACHSE, z - 0.2], 0.42, 0.42, 6);
  b.rohr(nagel, [0, -ACHSE, z - 2], [0, -ACHSE, z - 1.4], 0.82, 0.92, 6);
}

export function werfer(b: Bank, q: Ort, { voll, dreh, glut }: WerferTeile): void {
  // ---- Das Rohr, vorn ein Trichter
  const rohr = b.teil(q, LAUF, { group: 1010 });
  b.rohr(rohr, [0, 0, VORN + 0.4], [0, 0, LANG - 5], ROHR, ROHR, 20);
  b.rohr(rohr, [0, 0, LANG - 5], [0, 0, LANG - 0.8], ROHR, ROHR + 1.1, 20);
  b.strich(rohr, [-0.9, 2.34, VORN + 2.6], [-0.9, 2.34, LANG - 5.4], 1);
  const rand = b.teil(q, ROHSTAHL, { group: 1011 });
  b.rohr(rand, [0, 0, LANG - 0.8], [0, 0, LANG], ROHR + 1.35, ROHR + 1.3, 20);
  const ring = b.teil(q, BRUENIERT, { group: 1012 });
  for (const z of [VORN + 0.3, VORN + 22.5]) b.rohr(ring, [0, 0, z], [0, 0, z + 2], ROHR + 0.45, ROHR + 0.45, 20);
  // Hauer: links und rechts aus dem Rand, nach vorn oben
  const zahn = b.teil(q, KNOCHEN, { group: 1013 });
  for (const u of [-1, 1]) for (const [w, L] of [[20, 1], [66, 0.7], [-32, 0.7]]) {
    const a = (w * Math.PI) / 180,
      r = ROHR + 1.1;
    const p = (rr: number, z: number): V3 => [u * Math.cos(a) * rr, Math.sin(a) * rr + (z - LANG) * 0.1, z];
    b.rohr(zahn, p(r - 0.2, LANG - 2.4), p(r + 1.7 * L, LANG - 0.4), 0.8 * L, 0.7 * L, 8);
    b.rohr(zahn, p(r + 1.7 * L, LANG - 0.4), p(r + 2.5 * L, LANG + 3 * L), 0.7 * L, 0.46 * L, 8);
    b.rohr(zahn, p(r + 2.5 * L, LANG + 3 * L), p(r + 1.9 * L, LANG + 8 * L), 0.46 * L, 0.04, 8);
  }
  // Vorderschaft: Holz, darunter die linke Hand
  const holz = (x: number, u: number): P2[] => [[-x, -0.6], [x, -0.6], [x, -3], [x * 0.62, u], [-x * 0.62, u], [-x, -3]];
  const v = b.teil(q, NUSS, { group: 1014 });
  b.strang(v, [{ z: VORN + 5, q: holz(2.6, -3.9) }, { z: VORN + 6.4, q: holz(2.85, -4.4) }, { z: VORN + 18, q: holz(2.8, -4.2) }, { z: VORN + 20, q: holz(2.55, -3.4) }]);
  for (const x of [-1, 1]) for (let i = 0; i < 5; i++) b.strich(v, [x * 2.84, -1, VORN + 7 + i * 2], [x * 2.84, -2.9, VORN + 8 + i * 2], -3);

  // ---- Der Rahmen: ein Bügel über der Trommel, hinten der Verschluss vor der obersten Kammer
  const buegel = b.teil(q, EISEN, { group: 20 });
  b.strang(buegel, [{ z: 1.6, q: kasten(1.25, 2.3, 3.5, 0.5, 0.1) }, { z: VORN + 2.6, q: kasten(1.25, 2.3, 3.5, 0.5, 0.1) }]);
  b.strich(buegel, [-0.75, 3.5, 1.8], [-0.75, 3.5, VORN + 2.4], 2);
  const block = (x: number, y1: number, y0: number): P2[] => [[-x + 0.9, y1], [x - 0.9, y1], [x, y1 - 0.9], [x, y0 + 0.9], [x - 0.9, y0], [-x + 0.9, y0], [-x, y0 + 0.9], [-x, y1 - 0.9]];
  const verschluss = b.teil(q, BRUENIERT, { group: 21 });
  b.strang(verschluss, [{ z: 0.6, q: block(1.9, 2.6, -1.5) }, { z: 1.5, q: block(2.2, 3, -1.8) }, { z: HINTEN - 0.4, q: block(2.2, 3, -1.8) }]);
  for (const x of [-1, 1]) niete(b, b.teil(q, ROHSTAHL, { group: 21 }), [x * 1.2, 1.7, 0.6], [0, 0, -1], 0.36);
  schramme(b, verschluss, [-1.4, 0.4, 0.6], [-0.2, -0.7, 0.6], [0, -0.2, 0]);
  // ... darin der Schlagbolzen
  b.rohr(b.teil(q, ROHSTAHL, { group: 22 }), [0, 0.5, -0.2], [0, 0.5, 0.7], 0.62, 0.72, 10);
  // unter der Trommel hindurch: Hier hängt der Griff
  const steg = b.teil(q, EISEN, { group: 23 });
  b.platte(steg, [[0.4, -10.6], [VORN + 1.4, -10.6], [VORN + 3, -8.4], [VORN + 1.2, -9.4], [0.4, -9.4]], -0.8, 0.8);
  b.platte(steg, [[VORN + 0.8, -10], [VORN + 3, -9], [VORN + 5.4, -3.2], [VORN + 3.2, -3.2]], -0.8, 0.8);

  // ---- Die Trommel: fünf Rohre um einen Kern
  const t: Ort = { m: times(q.m, rot(0, 0, 0)), o: q.o };
  b.rohr(b.teil(t, DUNKEL, { group: 40 }), [0, -ACHSE, HINTEN + 0.5], [0, -ACHSE, VORN - 0.5], 2.6, 2.6, 15);
  for (let i = 0; i < KAMMERN; i++) {
    const [x, y] = kammer(i - dreh);
    const k = b.teil(t, BRUENIERT, { group: 2000 + i * 200 });
    b.rohr(k, [x, y, HINTEN + 0.8], [x, y, VORN], WAND - 0.12, WAND - 0.12, 16);
    b.rohr(b.teil(t, ROHSTAHL, { group: 2001 + i * 200 }), [x, y, HINTEN], [x, y, HINTEN + 1], WAND, WAND, 16);
    b.rohr(b.teil(t, DUNKEL, { group: 2002 + i * 200 }), [x, y, HINTEN - 0.04], [x, y, HINTEN + 0.2], WEITE, WEITE, 16);
    if (voll.includes(i)) rakete(b, { m: t.m, o: at(t, [x, y, HINTEN - 0.1]) }, 2010 + i * 200, 0);
  }
  klaue(b, q, glut);

  // ---- Visier: ein kleiner Rahmen auf dem Rohr
  const vis = b.teil(q, ROHSTAHL, { group: 1020 });
  for (const x of [-1, 1]) b.quader(vis, x * 1.1 - 0.16, x * 1.1 + 0.16, 2.8, 5, VORN + 3, VORN + 3.4);
  b.quader(vis, -1.26, 1.26, 4.8, 5.1, VORN + 3, VORN + 3.4);

  // ---- Griff und Abzugsbügel
  const g = b.teil(q, HARTGUMMI, { group: 60 });
  b.platte(g, [[-2.2, -5.8], [1.6, -5.8], [2.4, -7], [1.2, -14], [-4, -14]], -1.55, 1.55);
  b.platte(g, [[1.6, -9.6], [5.4, -9.6], [5.4, -9], [1.6, -9]], -0.5, 0.5);
}
export const MUENDUNG: V3 = [0, 0, LANG + 1];
