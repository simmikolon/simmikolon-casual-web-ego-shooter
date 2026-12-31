// Der Laser: der Schädel eines Drachen, auf einen gepanzerten Kasten genietet. Zwischen seinen Kiefern liegt ein Kristall so lang wie die Schnauze,
// und in ihm entsteht der Strahl. Je länger er brennt, desto weiter reißt der Schädel das Maul auf, und desto heller scheint es zwischen den
// Zähnen hervor. In der linken Flanke steckt quer der Kristall, der ihn speist; hinten sitzt der Streifen, auf dem man die Hitze abliest (seine
// Lampen setzt hud/arsenal.ts).
import { type Col, emi, hex, ramp } from '../../../gfx/pix';
import { noise, rot, sub, times, turn, type Tex, type V3 } from '../../puppe';
import { altesEisen, niete } from '../alter';
import { at, type Bank, type Ort, type Stoff } from '../bank';
import { achteck, KNOCHEN, leitung, type P2 } from '../relikt-teile';
import { BRUENIERT, DUNKEL, HARTGUMMI, kasten, ROHSTAHL } from './teile';

export const LANG = 47;
/** Hier hängt der Oberkiefer, so weit (Grad) klappt er höchstens auf */
const GELENK: V3 = [0, 1.4, 12],
  KLAFFT = 5.5;
/** Der Kristall steckt quer in der linken Flanke: hier (z, y), so weit reicht er nach rechts, so hoch ist der Kasten */
const SCHACHT = [4.6, -0.9] as const,
  TIEF = 1.2,
  OBEN = 2.6;
/** ... und so lang ist er */
export const KRISTALL = 7.4;

/** Dunkel nach hell – und wenn er erloschen ist */
const LICHT: Col[] = ['#04380f', '#0f8a2c', '#35e04c', '#a6ff9a', '#f4fff0'].map((c) => emi(c));
const AUS: Col[] = ['#060a07', '#0c1610', '#16291c', '#28452f', '#4f7a58'].map((c) => hex(c));
export const SCHEIN = hex('#4cf060');
const licht = (ton: number, glut: number): Col => {
  const c = Math.max(0, Math.min(4, Math.round(ton)));
  return glut > 0 ? LICHT[Math.max(0, Math.min(4, c + glut - 2))] : AUS[c];
};
/** Panzerstahl, mattgrün gestrichen, wie man ihn vor hundert Jahren an Geschütze schraubte */
const PANZER: Stoff = { ramp: ramp('#05090a', '#0e1717', '#1a2928', '#2b403d', '#456059', '#6f8d80', '#a9c2ae'), blank: 0.42, tief: 0.24, alt: altesEisen };
/** Geschliffen: Jede Fläche hat ihren eigenen Ton, durch die Mitte läuft ein heller Faden */
const schliff = (glut: number, wirbel: number): Tex => (s) => licht(1 + 1.9 * Math.abs(s.f) + (noise(Math.floor(s.z * 0.42 - wirbel * 1.7), Math.floor(s.nx * 2 + 9)) - 0.45) * 2.2, glut);

export interface LaserTeile {
  /** 0..1: so weit steht das Maul offen */
  auf: number;
  /** 0 = erloschen, 1 = glimmt, 2 = brennt, 3 = gleißt */
  glut: number;
  wirbel: number;
  /** so viele cm ragt der Kristall weiter heraus, null = keiner da; `voll`: Er leuchtet noch */
  kristall: number | null;
  voll: boolean;
}

/** Der Raum eines Kristalls, der `raus` cm weit aus seinem Schacht steht: y zeigt hinein, zum Kasten hin */
export const anSchacht = (q: Ort, raus: number): Ort => ({ m: times(q.m, rot(0, 0, -90)), o: at(q, [TIEF - raus, SCHACHT[1], SCHACHT[0]]) });
/** Mitte des Streifens für die Hitze */
export const SCHIRM: V3 = [0, -0.2, -1.4];

/** Ein Kristall, sechskantig, das freie Ende gefasst; seine Spitze liegt im Ursprung, er reicht nach unten */
export function kristall(b: Bank, q: Ort, voll: boolean, gruppe = 60): void {
  const stein = b.teil(q, DUNKEL, { group: gruppe, kalt: true, tex: (s) => licht(1.2 + 2.1 * Math.abs(s.f) + (noise(Math.floor(s.y * 0.8), Math.floor(s.nx * 2 + 4)) - 0.5) * 1.8, voll ? 2 : 0) });
  b.rohr(stein, [0, 1.6 - KRISTALL, 0], [0, -1.8, 0], 1.5, 1.5, 6);
  b.rohr(stein, [0, -1.8, 0], [0, 0, 0], 1.5, 0.1, 6);
  const fassung = b.teil(q, ROHSTAHL, { group: gruppe + 1 });
  b.rohr(fassung, [0, 1.2 - KRISTALL, 0], [0, 2.1 - KRISTALL, 0], 1.75, 1.75, 12);
  b.rohr(fassung, [0, -KRISTALL, 0], [0, 1.2 - KRISTALL, 0], 1.0, 1.35, 12);
  // (vier Krallen halten den Stein)
  for (const w of [20, 110, 200, 290]) {
    const a = (w * Math.PI) / 180;
    b.rohr(fassung, [Math.cos(a) * 1.65, 1.9 - KRISTALL, Math.sin(a) * 1.65], [Math.cos(a) * 1.5, 4.2 - KRISTALL, Math.sin(a) * 1.5], 0.32, 0.1, 5);
  }
}

/** Der Schädel mit dem Oberkiefer: Breite, Unter- und Oberkante an jeder Stelle */
const SCHAEDEL: [z: number, w: number, u: number, o: number][] = [
  [6.5, 1.9, 1.6, 3.7], [9.5, 2.75, 1.4, 4.7], [13.5, 2.95, 1.35, 4.8], [17, 2.3, 1.3, 3.7], [24, 1.75, 1.3, 2.95], [34, 1.4, 1.25, 2.5], [41, 1.35, 1.2, 2.5], [44.5, 1.65, 1.1, 2.9], [46.5, 1.2, 1.2, 2.3],
];
const breit = (z: number): number => {
  const i = Math.max(1, SCHAEDEL.findIndex(([a]) => a >= z));
  const [z0, w0] = SCHAEDEL[i - 1],
    [z1, w1] = SCHAEDEL[i];
  return w0 + ((w1 - w0) * (z - z0)) / (z1 - z0);
};

export function strahler(b: Bank, q: Ort, { auf, glut, wirbel, kristall: raus, voll }: LaserTeile): void {
  // ---- Kasten: genieteter Panzerstahl, an der linken Flanke Kiemen, durch die es glimmt
  const k = b.teil(q, PANZER, { group: 10 });
  const quer = (x: number, o: number, u: number): P2[] => [[-x * 0.6, o], [x * 0.6, o], [x, o - 1.3], [x, u + 1.1], [x * 0.66, u], [-x * 0.66, u], [-x, u + 1.1], [-x, o - 1.3]];
  b.strang(k, [{ z: 0, q: quer(2.9, OBEN, -3.8) }, { z: 13, q: quer(2.8, 2.2, -3.6) }, { z: 17, q: quer(1.9, 1, -2.9) }]);
  for (const s of [-1, 1]) {
    b.strich(k, [s * 1.74, OBEN, 0.2], [s * 1.7, 2.2, 13], s < 0 ? 2 : 1);
    b.strich(k, [s * 2.9, 1.3, 0.2], [s * 2.8, 0.9, 13], s < 0 ? 1 : -1);
    for (const [z, y] of [[1.2, 0.8], [1.2, -2.6], [12.4, 0.3], [12.4, -2.4]]) niete(b, b.teil(q, ROHSTAHL, { group: 10 }), [s * 2.88, y, z], [s, 0, 0], 0.32);
  }
  const kieme = b.teil(q, DUNKEL, { group: 11, kalt: true, tex: (s) => licht(0.8 + glut * 0.5 + (s.y > -0.6 ? 0.8 : 0), glut) });
  for (let i = 0; i < 3; i++) {
    const z = 7.9 + i * 1.7;
    b.platte(kieme, [[z, 0.7], [z + 0.75, 0.7], [z + 1.55, -2.1], [z + 0.8, -2.1]], -2.95, -2.8);
    b.strich(k, [-2.87, 0.7, z - 0.2], [-2.87, -2.1, z + 0.6], 2);
  }
  // ... und der Schacht für den Kristall: ein Kranz aus Stahl um ein schwarzes Loch
  const [sz, sy] = SCHACHT;
  b.rohr(b.teil(q, ROHSTAHL, { group: 17 }), [-3.6, sy, sz], [-2.8, sy, sz], 2.1, 2.35, 14);
  b.rohr(b.teil(q, DUNKEL, { group: 18 }), [-3.66, sy, sz], [-3.5, sy, sz], 1.65, 1.65, 12);

  // ---- Rückseite: ein schwerer Achtkant mit dem Streifen für die Hitze, darunter ein Hebel
  const wand = b.teil(q, BRUENIERT, { group: 14 });
  b.strang(wand, [{ z: -1.1, q: achteck(2.75, -0.5) }, { z: -0.2, q: achteck(3.15, -0.5) }, { z: 0.4, q: achteck(3.15, -0.5) }]);
  b.quader(b.teil(q, ROHSTAHL, { group: 15 }), -2.35, 2.35, SCHIRM[1] - 0.95, SCHIRM[1] + 0.95, -1.35, -1);
  b.quader(b.teil(q, DUNKEL, { group: 16, kalt: true, tex: () => hex('#050805') }), -2.1, 2.1, SCHIRM[1] - 0.7, SCHIRM[1] + 0.7, -1.45, -1.2);
  for (const [x, y] of [[-1.7, 1.4], [1.7, 1.4], [-1.7, -2.4], [1.7, -2.4]]) niete(b, b.teil(q, ROHSTAHL, { group: 14 }), [x, y, -1.05], [0, 0, -1], 0.34);
  const warnung = hex('#c8a23a');
  for (let i = 0; i < 4; i++) for (const d of [0, 0.16]) b.strich(wand, [-1.2 + i * 0.65 + d, -2.2, -1.1], [-0.8 + i * 0.65 + d, -1.6, -1.1], 0, warnung);

  // ---- der lange Kristall zwischen den Kiefern
  const stab = b.teil(q, DUNKEL, { group: 21, kalt: true, tex: schliff(glut, wirbel) });
  b.rohr(stab, [0, 0, 13], [0, 0, 41], 1.25, 1.05, 6);
  b.rohr(stab, [0, 0, 41], [0, 0, 44], 1.05, 0.15, 6);

  // ---- Unterkiefer: liegt fest, darunter der Griff für die linke Hand
  const unten = b.teil(q, KNOCHEN, { group: 24 });
  b.strang(unten, ([[13, 2.3, -2.7, -1.2], [20, 1.9, -2.5, -1.3], [32, 1.45, -2.2, -1.3], [42, 1.3, -2.1, -1.2], [45, 0.9, -1.9, -1.1]] as const).map(([z, w, u, o]) => ({ z, q: kasten(w, u, o, 0.25, 0.5) })));
  const zahn = (teil: number, z: number, y: number, l: number, s: number, dick = 0.5): void => b.rohr(teil, [s * (breit(z) - 0.25), y, z], [s * (breit(z) - 0.05), y + l, z + 0.35], dick, 0.05, 6);
  const zu = b.teil(q, KNOCHEN, { group: 25 });
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) zahn(zu, 18.6 + i * 3.3, -1.4, i % 3 === 1 ? 1.75 : 1.2, s);
  const griff = b.teil(q, HARTGUMMI, { group: 26 });
  b.strang(griff, [{ z: 15, q: kasten(1.7, -4.7, -2.5, 0.3, 0.8) }, { z: 33, q: kasten(1.45, -4.1, -2.2, 0.3, 0.7) }]);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.strich(griff, [s * 1.65, -2.9, 17 + i * 2.6], [s * 1.6, -3.9, 17 + i * 2.6], -2);

  // ---- Schädel und Oberkiefer: Er klappt um sein Gelenk auf
  const m = times(q.m, rot(0, -auf * KLAFFT, 0));
  const o: Ort = { m, o: sub(at(q, GELENK), turn(m, GELENK)) };
  // die Augenhöhlen liegen auf den Schrägen, darin brennt dasselbe Licht: So blickt er den an, der ihn hält
  const kopf = b.teil(o, KNOCHEN, { group: 30, tex: (p) => {
    const d = Math.hypot((p.z - 13.2) / 2.9, (Math.abs(p.x) - 2.05) / 0.98);
    if (d > 1.12 || p.y < 2.9) return;
    if (d > 0.92) {
      p.l -= 0.45;
      return;
    }
    if (d > 0.72) return hex('#070a07');
    return licht(d < 0.36 ? 4 : 2.5, glut);
  } });
  b.strang(kopf, SCHAEDEL.map(([z, w, u, h]) => ({ z, q: [[-w * 0.4, h], [w * 0.4, h], [w, h - (h - u) * 0.5], [w * 0.94, u], [-w * 0.94, u], [-w, h - (h - u) * 0.5]] as P2[] })));
  // ein Grat über die Schnauze, und Risse
  for (const x of [-0.5, 0.5]) b.strich(kopf, [x, 3.7, 17], [x * 0.9, 2.5, 40], x < 0 ? 1 : -2);
  b.strich(kopf, [-1.2, 4.7, 9], [-2, 3.9, 11.4], -3);
  b.strich(kopf, [-2, 3.9, 11.4], [-1.5, 4.2, 12.6], -3);
  // Nüstern
  for (const s of [-1, 1]) b.strich(kopf, [s * 1.1, 2.75, 43.6], [s * 1.5, 2.3, 44.8], -3);
  // ein Kamm aus Dornen zwischen den Hörnern hindurch
  const kamm = b.teil(o, HORN, { group: 32 });
  for (const [z, y, h] of [[18, 3.5, 1], [14.6, 4.4, 1.5], [11, 4.7, 1.9]]) b.rohr(kamm, [0, y - 0.3, z], [0, y + h, z - 1.6], 0.62, 0.06, 6);
  const oben = b.teil(o, KNOCHEN, { group: 33 });
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) zahn(oben, 20.2 + i * 3.3, 1.5, i === 7 || i % 3 === 0 ? -2.1 : -1.4, s, 0.55);
  // ein Horn, nach hinten geschwungen; das linke ist abgebrochen (so sieht man das Auge)
  const horn = b.teil(o, HORN, { group: 34 });
  const g0: [number, number, number, number][] = [[1.3, 2.9, 9.4, 1], [2.6, 4.9, 7, 0.95], [3.5, 6, 4, 0.72], [3.7, 6.9, 0.6, 0.42], [3.3, 8, -1.8, 0.06]];
  for (let i = 0; i + 1 < g0.length; i++) b.rohr(horn, [g0[i][0], g0[i][1], g0[i][2]], [g0[i + 1][0], g0[i + 1][1], g0[i + 1][2]], g0[i][3], g0[i + 1][3], 9);
  b.rohr(horn, [-1.5, 3, 9.2], [-2.1, 4.3, 8.4], 1, 0.85, 9);
  // (splittrig: zwei Späne stehen noch)
  for (const [x, y, z, h] of [[-1.75, 4.2, 8.8, 1.5], [-2.45, 4, 8.5, 0.9], [-1.9, 4.2, 8, 0.6]]) b.rohr(horn, [x, y - 0.3, z], [x - 0.25, y + h, z - 0.5], 0.42, 0.05, 5);
  // ein Schlauch vom Kasten in den Unterkiefer, links außen
  const schlauch = b.teil(q, HARTGUMMI, { group: 35 });
  leitung(b, schlauch, [[-2.7, -2.6, 10.6], [-3.5, -2.7, 13], [-3.3, -2.2, 17], [-2.2, -1.9, 20]], 0.5);

  // ---- Griff und Bügel
  const g = b.teil(q, HARTGUMMI, { group: 40 });
  b.platte(g, [[-2, -3.5], [2.6, -3.5], [1.3, -12], [-3.8, -12]], -1.5, 1.5);
  b.platte(g, [[1.8, -7.3], [6.8, -7.3], [6.8, -6.7], [1.8, -6.7]], -0.5, 0.5);
  if (raus !== null) kristall(b, anSchacht(q, raus), voll);
}
/** Horn: dunkel an der Wurzel, zur Spitze hin heller */
const HORN: Stoff = { ramp: ramp('#0c0908', '#211a17', '#3d322b', '#625245', '#8f7d69', '#c2b198'), blank: 0.4, tief: 0.12 };
export const MUENDUNG: V3 = [0, 0, LANG - 2];
