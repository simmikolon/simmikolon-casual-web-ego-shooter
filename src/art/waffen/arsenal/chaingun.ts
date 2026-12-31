// Die Chaingun: sechs Läufe in einem Bündel, das ein Motor dreht. Von links läuft der Gurt hinein, darunter hängt seine Kiste; oben liegt der
// Deckel, auf ihm ein Rückgrat aus Knochen. Auf der Rückwand steckt ein Schädel mit Hörnern: Dreht sie sich, glühen seine Augen.
//
// Gerade wirken Läufe nur, wenn nichts ihre Kanten unterbricht: glatte Rohre, runde Scheiben, die in jedem Bild gleich aussehen (wie beim
// Bündel des Relikts, relikt-koepfe.ts). Von einem Lauf oben bis zum nächsten sind es vier Bilder, in derselben Zeit rückt der Gurt um eine Patrone.
import { type Col, emi, hex, ramp } from '../../../gfx/pix';
import { noise, rot, times, type Tex, type V3 } from '../../puppe';
import { niete, schramme } from '../alter';
import { at, type Bank, type Ort, type Stoff } from '../bank';
import { MESSING } from '../faust';
import { achteck, KNOCHEN, type P2 } from '../relikt-teile';
import { EISEN } from './plasma';
import { BRUENIERT, DUNKEL, HARTGUMMI, kasten, OLIV, ROHSTAHL } from './teile';

const LAEUFE = 6;
/** So viele Bilder sind es von einem Lauf bis zum nächsten */
export const BILDER = 4;
/** Kasten, Motor, Mündung; so weit außen liegen die Läufe, so dick sind sie */
const KASTEN = 14,
  MOTOR = 17;
export const LANG = 56;
const KREIS = 2.6,
  DICK = 1.12;
/** Hier (z) läuft der Gurt hinein, so weit liegt eine Patrone von der nächsten */
const GURT = 7.6,
  ABSTAND = 1.3;
/** Griff für die linke Hand: er steht links heraus. Kiste: die Mitte ihres Bügels, wenn sie hängt */
const GRIFF: V3 = [0, -3.4, 15.4];
const KISTE: V3 = [-7.4, -5.6, GURT];

/** Die Läufe: blank gezogener Stahl ohne Flecken, sonst wirken sie krumm */
const LAUF: Stoff = { ramp: ramp('#06070c', '#10121a', '#1f232e', '#343a49', '#505a6c', '#7b869b', '#b4becd'), blank: 0.5, tief: 0.3 };
/** Heißer Stahl: erst dunkel, zur Mündung hin gelb */
const GLUT: Col[] = [hex('#52301a'), emi('#8c3c06'), emi('#cc640c'), emi('#f2a840')];
const heissTex = (heiss: number): Tex => (s) => {
  if (!heiss) return;
  // (oben, wo das Licht steht, bleibt er heller)
  const t = (s.z - LANG + 27) / 6.2 + (noise(Math.floor(s.z * 0.9), Math.floor(s.nx * 2 + 5)) - 0.5) * 0.7 + s.l * 0.7 - 0.8;
  if (t > 0) return GLUT[Math.min(3, Math.floor(t))];
};

export interface ChaingunTeile {
  /** das wievielte Bild der Drehung (0 … BILDER − 1) */
  dreh: number;
  /** 1 = die Läufe glühen */
  heiss: number;
  /** glühen die Augen? */
  wach: boolean;
  /** hängt ein Gurt darin? */
  gurt: boolean;
  /** so weit (cm) ist die Kiste von ihrem Platz weg, null = keine da */
  kiste: V3 | null;
  /** 0 = der Deckel ist zu, 1 = offen */
  deckel: number;
}

/** Eine Patrone des Gurts, die Spitze nach vorn; ihre Mitte liegt in `p` */
function patrone(b: Bank, q: Ort, [x, y, z]: V3, gruppe: number): void {
  b.rohr(b.teil(q, MESSING, { group: gruppe }), [x, y, z - 2.6], [x, y, z + 1.2], 0.58, 0.58, 8);
  const spitze = b.teil(q, ROHSTAHL, { group: gruppe });
  b.rohr(spitze, [x, y, z + 1.2], [x, y, z + 2.7], 0.44, 0.12, 8);
}
/** Der Gurt hängt in einem Bogen vom Kasten über die Kante in die Kiste */
const bogen = (t: number): P2 => {
  const [a, c, d, e]: P2[] = [[-2.4, 0.7], [-5.6, 3], [-7.9, 0.6], [-7.5, -6]];
  const u = 1 - t;
  const f = (i: 0 | 1): number => u * u * u * a[i] + 3 * u * u * t * c[i] + 3 * u * t * t * d[i] + t * t * t * e[i];
  return [f(0), f(1)];
};

/** Der Raum, in dem eine Faust um eine Stange liegt, die quer nach links steht (wie bei der Zelle der Plasmakanone) */
const quer = (q: Ort, o: V3): Ort => ({ m: times(q.m, rot(0, 0, -90)), o: at(q, o) });
export const anGriff = (q: Ort): Ort => quer(q, GRIFF);
export const anKiste = (q: Ort, [x, y, z]: V3): Ort => quer(q, [KISTE[0] + x, KISTE[1] + y, KISTE[2] + z]);
export const aufDeckel = (q: Ort): Ort => quer(q, [0, 3.1, 9]);

/** Die Kiste: Blech mit Sicken, oben ein Bügel; `gurt`: aus ihr schaut das Ende des Gurts */
export function kiste(b: Bank, q: Ort, [x, y, z]: V3, gurt: boolean, gruppe = 70): void {
  const [mx, my, mz] = [KISTE[0] + x, KISTE[1] + y, KISTE[2] + z];
  const k = b.teil(q, OLIV, { group: gruppe });
  b.quader(k, mx - 3, mx + 3, my - 9.2, my - 1.4, mz - 4, mz + 4);
  b.quader(k, mx - 3.25, mx + 3.25, my - 2.2, my - 1.2, mz - 4.25, mz + 4.25);
  for (const u of [-1, 1]) b.strich(k, [mx + u * 1.5, my - 3, mz - 4], [mx + u * 1.5, my - 8.6, mz - 4], -2);
  for (const v of [-1, 1]) b.strich(k, [mx - 3, my - 3, mz + v * 2], [mx - 3, my - 8.6, mz + v * 2], -2);
  // (weiße Schablone: ein Strich je Hundert)
  for (const v of [0, 0.7]) b.strich(k, [mx - 0.9, my - 4.8 - v, mz - 4], [mx + 0.9, my - 4.8 - v, mz - 4], 0, hex('#cfc6a4'));
  const buegel = b.teil(q, ROHSTAHL, { group: gruppe + 1 });
  if (!gurt) {
    b.rohr(buegel, [mx - 2.6, my, mz], [mx + 2.6, my, mz], 0.4, 0.4, 8);
    for (const u of [-1, 1]) b.rohr(buegel, [mx + u * 2.6, my - 1.4, mz], [mx + u * 2.6, my + 0.1, mz], 0.4, 0.4, 8);
    return;
  }
  // das lose Ende: drei Patronen liegen schon über der Kante
  for (let i = 0; i < 3; i++) patrone(b, q, [mx + 3.4 + i * 0.35, my - 1 - i * 1.25, mz], gruppe + 3 + i);
}

/** Der Schädel auf der Rückwand; seine Stirn liegt bei (0, y) */
function schaedel(b: Bank, q: Ort, y: number, z: number, wach: boolean): void {
  const kn = b.teil(q, KNOCHEN, { group: 16 });
  // Kiefer und Zähne, darüber die Stirn
  b.strang(kn, [{ z: z - 0.8, q: kasten(1.05, y - 3, y - 1, 0.1, 0.35) }, { z, q: kasten(1.25, y - 3.1, y - 1, 0.1, 0.35) }]);
  b.strang(kn, [{ z: z - 1.5, q: achteck(1.45, y) }, { z: z - 0.9, q: achteck(2, y) }, { z, q: achteck(2.1, y) }]);
  for (const x of [-0.7, -0.24, 0.24, 0.7]) b.strich(kn, [x, y - 2.1, z - 0.8], [x, y - 2.95, z - 0.8], -4);
  b.strich(kn, [-1, y - 2, z - 0.8], [1, y - 2, z - 0.8], -3);
  // ein Sprung in der Stirn
  b.strich(kn, [0.5, y + 1.4, z - 1.5], [0.15, y + 0.9, z - 1.5], -4);
  b.strich(kn, [0.15, y + 0.9, z - 1.5], [0.4, y + 0.5, z - 1.5], -3);
  const loch = b.teil(q, DUNKEL, { group: 17, kalt: true, tex: (s) => {
    if (!wach) return;
    const d = Math.hypot(Math.abs(s.x) - 0.72, s.y - y + 0.3);
    return d < 0.24 ? GLUT[3] : d < 0.42 ? GLUT[2] : undefined;
  } });
  for (const u of [-1, 1]) {
    // (die Höhlen fallen nach außen ab: Das macht ihn zornig)
    b.koerper(loch, [[u * 0.22, y - 0.35, z - 1.55], [u * 1.2, y + 0.3, z - 1.55], [u * 1.3, y - 0.5, z - 1.55], [u * 0.6, y - 0.95, z - 1.55]], [[u * 0.22, y - 0.35, z - 1.4], [u * 1.2, y + 0.3, z - 1.4], [u * 1.3, y - 0.5, z - 1.4], [u * 0.6, y - 0.95, z - 1.4]]);
    // Hörner: aus der Schläfe nach außen, die Spitzen nach oben
    const horn = b.teil(q, KNOCHEN, { group: 18, tex: (s) => {
      if ((Math.floor((Math.abs(s.x) + s.y) * 2.4) & 1) === 0) s.l -= 0.16;
    } });
    const g: [number, number, number][] = [[1.7, y + 0.9, 0.72], [2.9, y + 1.3, 0.6], [3.6, y + 2.2, 0.42], [3.7, y + 3.4, 0.06]];
    for (let i = 0; i + 1 < g.length; i++) b.rohr(horn, [u * g[i][0], g[i][1], z - 0.6], [u * g[i + 1][0], g[i + 1][1], z - 0.6], g[i][2], g[i + 1][2], 8);
  }
  const nase = b.teil(q, DUNKEL, { group: 17 });
  b.koerper(nase, [[-0.25, y - 1.45, z - 1.52], [0.25, y - 1.45, z - 1.52], [0, y - 0.85, z - 1.52]], [[-0.25, y - 1.45, z - 1.3], [0.25, y - 1.45, z - 1.3], [0, y - 0.85, z - 1.3]]);
}

export function chaingun(b: Bank, q: Ort, { dreh, heiss, wach, gurt, kiste: weg, deckel }: ChaingunTeile): void {
  // ---- Kasten: ein Block aus geschwärztem Eisen
  const k = b.teil(q, EISEN, { group: 10 });
  const block = (x: number, y1 = 2.5, y0 = -4.2): P2[] => [[-x + 0.7, y1], [x - 0.7, y1], [x, y1 - 0.8], [x, y0 + 1.1], [x * 0.7, y0], [-x * 0.7, y0], [-x, y0 + 1.1], [-x, y1 - 0.8]];
  b.strang(k, [{ z: 0, q: block(2.7) }, { z: KASTEN, q: block(2.7) }]);
  for (const x of [-1, 1]) {
    b.strich(k, [x * 2, 2.5, 0.2], [x * 2, 2.5, KASTEN], x < 0 ? 2 : 1);
    b.strich(k, [x * 2.7, 1.7, 0.2], [x * 2.7, 1.7, KASTEN], x < 0 ? 1 : -1);
    b.strich(k, [x * 2.7, -3.1, 0.2], [x * 2.7, -3.1, KASTEN], -2);
  }
  // links: ein Blech mit Nieten, darin der Einzug für den Gurt
  const blech = b.teil(q, BRUENIERT, { group: 11 });
  b.platte(blech, [[1.2, -2.7], [14.6, -2.7], [14.6, 1.2], [1.2, 1.2]], -3, -2.6);
  b.strich(blech, [-3, 1.2, 1.3], [-3, 1.2, 14.5], 2);
  for (const z of [1.9, 13.9]) for (const y of [0.6, -2.1]) niete(b, b.teil(q, ROHSTAHL, { group: 11 }), [-3, y, z], [-1, 0, 0], 0.36);
  schramme(b, blech, [-3, -1.4, 2.6], [-3, -2.4, 4.4], [0, -0.2, 0]);
  const schlund = b.teil(q, ROHSTAHL, { group: 12 });
  b.platte(schlund, [[GURT - 3.6, -0.5], [GURT + 3.4, -0.5], [GURT + 3.4, 2.1], [GURT - 3.6, 2.1]], -3.7, -2.9);
  b.quader(b.teil(q, DUNKEL, { group: 13 }), -3.85, -3.6, 0.1, 1.6, GURT - 3, GURT + 2.9);

  // ---- Deckel, vorn angeschlagen; auf ihm das Rückgrat
  const auf: Ort = { m: times(q.m, rot(0, -58 * deckel, 0)), o: at(q, [0, 2.4, 13.6]) };
  const d = b.teil(auf, BRUENIERT, { group: 14 });
  b.strang(d, [{ z: -10.8, q: kasten(1.75, 0, 1.1, 0.4, 0.05) }, { z: 0, q: kasten(1.75, 0, 1.1, 0.4, 0.05) }]);
  b.strich(d, [-1.35, 1.1, -10.7], [-1.35, 1.1, -0.1], 2);
  const wirbel = b.teil(auf, KNOCHEN, { group: 15 });
  for (let i = 0; i < 5; i++) {
    const z = -9.9 + i * 2.05;
    b.koerper(wirbel, [[-0.85, 1, z], [0.85, 1, z], [0.45, 1.75, z], [-0.45, 1.75, z]], [[-0.85, 1, z + 1.3], [0.85, 1, z + 1.3], [0.45, 1.75, z + 1.2], [-0.45, 1.75, z + 1.2]]);
    // (der Dornfortsatz, nach hinten geneigt)
    b.koerper(wirbel, [[-0.24, 1.6, z + 0.2], [0.24, 1.6, z + 0.2], [0.24, 1.6, z + 1.2], [-0.24, 1.6, z + 1.2]], [[-0.12, 2.9, z - 0.55], [0.12, 2.9, z - 0.55], [0.12, 2.9, z - 0.1], [-0.12, 2.9, z - 0.1]]);
  }
  if (deckel > 0.1) b.quader(b.teil(q, DUNKEL, { group: 14 }), -1.6, 1.6, 2.4, 2.56, 3.2, 13);

  // ---- Rückwand und Schädel
  const wand = b.teil(q, BRUENIERT, { group: 19 });
  b.strang(wand, [{ z: -0.9, q: kasten(2.9, -4.2, 2.8, 0.9, 0.9) }, { z: 0.2, q: kasten(3.2, -4.5, 3.1, 0.9, 0.9) }]);
  for (const [x, y] of [[-2.3, -3.5], [2.3, -3.5]]) niete(b, b.teil(q, ROHSTAHL, { group: 19 }), [x, y, -0.9], [0, 0, -1], 0.36);
  schaedel(b, q, 0.35, -0.9, wach);

  // ---- Motor: ein dicker Ring mit Bolzen, davor die Welle
  const motor = b.teil(q, BRUENIERT, { group: 20 });
  b.rohr(motor, [0, 0, KASTEN - 0.4], [0, 0, KASTEN + 0.8], 3.2, 4.1, 20);
  b.rohr(motor, [0, 0, KASTEN + 0.8], [0, 0, MOTOR], 4.1, 4.1, 20);
  for (let i = 0; i < 9; i++) {
    const a = -2.6 + i * 0.5;
    b.strich(motor, [Math.sin(a) * 4.1, Math.cos(a) * 4.1, KASTEN + 1.2], [Math.sin(a) * 4.1, Math.cos(a) * 4.1, MOTOR - 0.5], -3);
  }
  b.rohr(b.teil(q, ROHSTAHL, { group: 21 }), [0, 0, MOTOR], [0, 0, MOTOR + 0.9], 3.9, 3.7, 20);

  // ---- Die Läufe
  const welle = b.teil(q, DUNKEL, { group: 22 });
  b.rohr(welle, [0, 0, MOTOR], [0, 0, LANG - 1.6], 1.4, 1.4, 10);
  for (let i = 0; i < LAEUFE; i++) {
    const w = ((i + dreh / BILDER) / LAEUFE) * 6.2832;
    const x = Math.sin(w) * KREIS,
      y = Math.cos(w) * KREIS;
    const lauf = b.teil(q, LAUF, { group: 1000 * (i + 1) + 40, tex: heissTex(heiss) });
    b.rohr(lauf, [x, y, MOTOR + 0.6], [x, y, LANG], DICK, DICK, 12);
    b.strich(lauf, [x - DICK * 0.42, y + DICK * 0.9, MOTOR + 1.4], [x - DICK * 0.42, y + DICK * 0.9, LANG - 0.6], 1);
    b.strang(b.teil(q, DUNKEL, { group: 1000 * (i + 1) + 41 }), [{ z: LANG - 0.2, q: achteck(0.65, y, 0.42, x) }, { z: LANG + 0.03, q: achteck(0.65, y, 0.42, x) }]);
  }
  // vorn hält sie eine Scheibe zusammen, mit einem Kranz aus Zähnen (eine zweite in der Mitte zerschnitte die Läufe)
  const kranz = b.teil(q, EISEN, { group: 51 });
  b.rohr(kranz, [0, 0, LANG - 6], [0, 0, LANG - 3.6], KREIS + DICK + 0.25, KREIS + DICK + 0.65, 20);
  const zahn = b.teil(q, KNOCHEN, { group: 52 });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 6.2832,
      r = KREIS + DICK + 0.45;
    const p = (v: number, rr: number, z: number): V3 => [Math.sin(a + v) * rr, Math.cos(a + v) * rr, z];
    b.koerper(zahn, [p(-0.17, r + 0.35, LANG - 3.8), p(0.17, r + 0.35, LANG - 3.8), p(0.17, r - 0.3, LANG - 3.8), p(-0.17, r - 0.3, LANG - 3.8)], [0, 0, 0, 0].map(() => p(0, r + 0.55, LANG + 0.6)));
  }

  // ---- Griffe
  const g = b.teil(q, HARTGUMMI, { group: 60 });
  b.platte(g, [[-2.2, -4], [2.6, -4], [1.2, -12.5], [-4, -12.5]], -1.55, 1.55);
  b.platte(g, [[1.6, -7.8], [6.4, -7.8], [6.4, -7.2], [1.6, -7.2]], -0.5, 0.5);
  const [, gy, gz] = GRIFF;
  b.rohr(b.teil(q, ROHSTAHL, { group: 61 }), [-2.4, gy, gz], [-5, gy, gz], 1, 0.8, 10);
  b.rohr(b.teil(q, HARTGUMMI, { group: 62 }), [-4.8, gy, gz], [-12.2, gy, gz], 1.05, 1.05, 10);
  b.rohr(b.teil(q, ROHSTAHL, { group: 63 }), [-12.2, gy, gz], [-12.9, gy, gz], 1.3, 1.2, 10);

  // ---- Kiste und Gurt
  if (weg) kiste(b, q, weg, !gurt);
  if (!gurt) return;
  // (Punkte in gleichen Abständen auf dem Bogen)
  let t = 0,
    s = -(dreh / BILDER) * ABSTAND;
  let p = bogen(0);
  for (let i = 0; t < 1; t += 0.004) {
    const n = bogen(t);
    s += Math.hypot(n[0] - p[0], n[1] - p[1]);
    p = n;
    if (s < i * ABSTAND) continue;
    patrone(b, q, [p[0], p[1], GURT], 80 + i++);
  }
}
export const MUENDUNG: V3 = [0, 0, LANG + 1];
