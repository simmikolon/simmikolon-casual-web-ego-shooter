// Der Arm, mit dem der Spieler rammt (hud/schubarm.ts): der linke, angewinkelt, der Ellbogen voran. Am Unterarm die Stulpe aus Eisen, die man
// auch sonst an ihm sieht (faust.ts), am Ellbogen eine Kachel mit einem Dorn, wie an einer Rüstung.
//
// Was er kann, sieht man ihm an: Der Rammbock gibt ihm Hörner und einen längeren Dorn, mit jeder Stufe mehr; der Glutsprung lässt ihn brennen.
//
// Raum der Kamera (cm): x rechts, y oben, z nach vorn.
import { hex, Pix } from '../../gfx/pix';
import { add, cross, dot, mix, mul, noise, norm, sub, type V3 } from '../puppe';
import { at, Bank, type Bild, mitKorn, type Ort } from './bank';
import { EISEN, faust, type Griff, LEDER, MESSING, stulpe } from './faust';
import { Fleisch } from './fleisch';
import { KNOCHEN, LICHT } from './relikt-teile';

/** Wie er gerade aussieht: Stufe des Rammbocks (0..2), und ob er brennt */
export interface Arm {
  ram: number;
  glut: boolean;
}
export const armName = (a: Arm): string => `schubarm${a.ram}${a.glut ? 'g' : ''}`;
/** Brennt er, züngelt es in so vielen Bildern */
export const armBilder = (a: Arm): number => (a.glut ? 3 : 1);

/** Ellbogen (vorn, links der Mitte), Handgelenk (vor der Brust, zum Spieler hin), Schulter (hinter dem Bildrand) */
const E: V3 = [-6, -9.4, 50],
  H: V3 = [11.5, -13.5, 34],
  S: V3 = [-27, -34, 24];

/** Die Faust: fest geballt, der Handrücken nach oben und vorn */
const FAUST: Griff = {
  k: [0, 0, 0],
  hin: [0, 1, 0],
  ruecken: [0, 0, 1],
  finger: [[74, 96, 58, 2], [78, 98, 58, 0], [80, 98, 58, -2], [82, 96, 58, -4]],
  daumen: [[0.62, 0.62, -0.5], [-0.1, 0.62, -0.78], [-0.72, 0.42, -0.55]],
  nagel: [0.3, 0.6, -0.74],
};

/** Ein Ort, dessen z in Richtung v zeigt und dessen y möglichst nach oben */
function um(o: V3, v: V3): Ort {
  const z = norm(v);
  const x = norm(cross([0, 1, 0], z));
  return { m: [x, cross(z, x), z], o };
}

function bild(a: Arm, n: number): Bild {
  const b = new Bank(-1);
  const f = new Fleisch();
  const c = a.glut ? LICHT.burn : LICHT.leer;
  if (a.glut) b.schein = { at: add(E, [0, 5, -2]), r: 13, farbe: c[2] };
  const welt: Ort = { m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], o: [0, 0, 0] };
  // ---- Unterarm und Faust: die Achse läuft vom Ellbogen zur Hand
  const arm = norm(sub(H, E));
  const hoch: V3 = norm(sub([-0.25, 0.86, 0.42], mul(arm, dot([-0.25, 0.86, 0.42], arm))));
  const q: Ort = { m: [cross(arm, hoch), arm, hoch], o: add(H, mul(arm, 8.6)) };
  stulpe(b, f, faust(f, q, -1, FAUST), E, 80, 23);
  b.fleisch(f, 120);

  // ---- Oberarm: Ärmel und eine Schiene darüber
  const eisen = b.teil(welt, EISEN, { group: 20 }),
    messing = b.teil(welt, MESSING, { group: 22 }),
    leder = b.teil(welt, LEDER, { group: 24 });
  const auf = (t: number): V3 => mix(E, S, t);
  b.rohr(leder, auf(0.04), auf(1), 4.4, 6.2, 14);
  b.rohr(eisen, auf(0.12), auf(0.3), 5.3, 5.7, 14);
  b.rohr(messing, auf(0.29), auf(0.32), 5.95, 6, 14);
  b.rohr(eisen, auf(0.36), auf(0.62), 5.8, 6.4, 14);

  // ---- Kachel: eine Kugel aus Eisen um das Gelenk, mit einem Reif aus Messing und einem Auge aus Licht darin. Ihr Dorn weist nach vorn
  const k = um(add(E, [0, 0.6, 0]), [0.16, 0.62, 0.77]);
  const [ei, me, kn] = [b.teil(k, EISEN, { group: 40 }), b.teil(k, MESSING, { group: 42 }), b.teil(k, KNOCHEN, { group: 44 })];
  const R = 6.6,
    rund = (z: number): number => Math.sqrt(Math.max(0.2, R * R - z * z));
  for (let z = -6; z < 6; z += 1.5) b.rohr(ei, [0, 0, z], [0, 0, z + 1.5], rund(z), rund(z + 1.5), 18);
  b.rohr(me, [0, 0, -0.9], [0, 0, 0.7], R * 1.1, R * 1.1, 18);
  for (let i = 0; i < 6; i++) {
    // (Nieten auf dem Reif)
    const w = ((i - 2.5) * 30 * Math.PI) / 180;
    b.rohr(ei, [Math.sin(w) * R * 1.08, Math.cos(w) * R * 1.08, -0.1], [Math.sin(w) * R * 1.2, Math.cos(w) * R * 1.2, -0.1], 0.62, 0.5, 8);
  }
  // das Auge: eine kleine Rosette wie hinten an der Waffe, dem Spieler zugewandt
  const auge = um(at(k, [0, R * 0.62, -R * 0.7]), sub([0, 0, 0], norm(at(k, [0, R * 0.62, -R * 0.7]))));
  const rose = b.teil(auge, MESSING, { group: 50, tex: (s) => {
      if (s.nz < 0.8) return;
      const r = Math.hypot(s.x, s.y) / 2.3;
      if (r > 0.92) return;
      const w = ((Math.atan2(s.x, s.y) / 6.2832 + 1) * 6) % 1;
      if (r < 0.3) return c[3];
      return r < 0.42 || r > 0.84 || w < 0.2 || w > 0.8 ? hex('#0e0c17') : c[(n + Math.floor(r * 4)) & 1 ? 1 : 2];
    } });
  b.rohr(rose, [0, 0, 0], [0, 0, 0.5], 2.5, 2.5, 16);
  // die Dornen: einer nach vorn; mit dem Rammbock länger, daneben zwei weitere
  const dorn = (x: number, y: number, z: number, lang: number, r: number): void => {
    const v = norm([x, y, z]);
    b.rohr(me, mul(v, R * 0.9), mul(v, R * 1.14), r * 1.5, r * 1.35, 10);
    b.rohr(kn, mul(v, R * 1.1), mul(v, R * 1.1 + lang), r, 0.1, 10);
  };
  dorn(0, 0.3, 1, [8.5, 10, 11.5][a.ram], 1.9);
  if (a.ram) for (const s of [-1, 1]) dorn(s * 0.62, 0.5, 0.6, a.ram > 1 ? 5.5 : 4, 1.1);
  // ---- Rammbock: zwei Widderhörner, die sich nach vorn krümmen
  if (a.ram) for (const s of [-1, 1]) {
    const gr = a.ram > 1 ? 7 : 5.4,
      dick = a.ram > 1 ? 2.3 : 1.8;
    const p = (t: number): V3 => {
      const w = -0.5 + t * (a.ram > 1 ? 3.6 : 3.1);
      return [s * (5.8 + gr * 0.62 + Math.sin(w - 1.1) * gr * 0.62), 1.6 + Math.sin(w) * gr * 0.9, -1 + t * 7];
    };
    for (let i = 0; i < 9; i++) b.rohr(kn, p(i / 9), p((i + 1.12) / 9), dick * (1 - (i / 9) ** 1.5) + 0.12, dick * (1 - ((i + 1) / 9) ** 1.5) + 0.1, 9);
  }
  // ---- Glutsprung: Feuer leckt über Kachel und Unterarm nach hinten
  if (a.glut) {
    const aussen = b.teil(welt, EISEN, { group: 60, tex: (s) => c[Math.abs(s.nx) > 0.62 ? 1 : 2] }),
      innen = b.teil(welt, EISEN, { group: 60, tex: (s) => c[Math.abs(s.nx) > 0.7 ? 2 : 3] });
    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      const fuss = add(mix(add(E, [-5, 5.4, -1]), add(mix(E, H, 0.86), [0, 3.4, -1]), t), [(noise(i, 4) - 0.5) * 2, (noise(i, 9) - 0.5) * 1.6, 0]);
      const h = (2.4 + 5 * noise(i * 3 + n * 7, 5) ** 1.4) * (1 - t * 0.35),
        x = (noise(i, n + 11) - 0.4) * 2.4;
      const r = 1.5 - t * 0.4;
      const [mitte, spitze]: [V3, V3] = [add(fuss, [x * 0.2, h * 0.36, -0.6]), add(fuss, [x, h, -2])];
      for (const [k, g, vorn] of [[aussen, 1, 0], [innen, 0.55, -0.9]]) {
        const p = (v: V3): V3 => add(fuss, add(mul(sub(v, fuss), 0.35 + 0.65 * g), [0, 0, vorn]));
        b.rohr(k, p(fuss), p(mitte), r * 0.8 * g, r * 1.05 * g, 8);
        b.rohr(k, p(mitte), p(spitze), r * 1.05 * g, 0.08, 8);
      }
    }
  }
  return b.zeichne();
}

export const zeichneArm = (a: Arm): Bild[] => mitKorn(1, () => Array.from({ length: armBilder(a) }, (_, n) => bild(a, n)));

/** Das Schutzsiegel vor dem Arm: ein Schild aus Licht, zwei Ringe und ein Stern darin. Nur Linien, damit man hindurchsieht */
export function siegel(farbe: number, hell: number): Bild {
  const R = 74,
    p = new Pix(R * 2 + 1, R * 2 + 1);
  for (let y = 0; y <= R * 2; y++) for (let x = 0; x <= R * 2; x++) {
    const u = x - R,
      v = y - R,
      r = Math.hypot(u, v) / R,
      w = Math.atan2(u, -v);
    // (acht Zacken: zwei Quadrate, gegeneinander gedreht)
    const eck = (d: number): number => {
      const a = ((((w + d) % 1.5708) + 1.5708) % 1.5708) - 0.7854;
      return (r * Math.cos(a)) / 0.5;
    };
    const linie = (z: number, breit: number): boolean => Math.abs(z) * R < breit;
    if (r <= 1 && r > 0.945) p.set(x, y, hell);
    else if (linie(r - 0.8, 0.6)) p.set(x, y, farbe);
    else if (r < 0.8 && (linie((eck(0) - 1) * 0.5, 0.75) || linie((eck(0.7854) - 1) * 0.5, 0.75))) p.set(x, y, farbe);
    else if (linie(r - 0.24, 0.7)) p.set(x, y, hell);
    // Runen zwischen den Ringen
    else if (r > 0.84 && r < 0.92 && Math.floor((w / 6.2832 + 1) * 48) % 3 === 0) p.set(x, y, farbe);
    // ein Hauch dazwischen, zum Rand hin dichter
    else if (r > 0.5 && r < 0.94 && !(x & 1) && !((y + (x >> 1)) & 3)) p.set(x, y, farbe);
  }
  return { pix: p, x: -R, y: -R };
}
