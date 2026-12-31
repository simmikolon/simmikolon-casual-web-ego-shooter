// Der Granatwerfer: ein Revolver für 40-mm-Granaten, wie es ihn wirklich gibt. Kurzer dicker Lauf, eine Trommel mit sechs Kammern, ein Rahmen aus
// lackiertem Stahl. Was die Hölle dazugetan hat, sind Kleinigkeiten: ein Totenkopf auf dem Schloss,
// eingeritzte Zeichen, Zähne im Rand der Mündung, ein Dorn als Korn.
//
// Nach jedem Schuss dreht sich die Trommel um eine Kammer (dreh 0..1); durch die Schlitze in ihrer Wand sieht man, was als Nächstes kommt. Zum Laden
// schwenkt sie nach links aus (aus 0..1), und die Granaten kommen einzeln von hinten hinein.
//
// Was er verschießt, steht in SORTEN: Jede Sorte erkennt man an der Farbe ihrer Spitze, wie bei echter Munition.
import { hex, ramp } from '../../../gfx/pix';
import type { Sorte } from '../../../game/data/arsenal';
import { rot, type Tex, times, type V3 } from '../../puppe';
import { niete, schramme, wolke } from '../alter';
import { at, type Bank, type Ort, type Stoff } from '../bank';
import { LEDER } from '../faust';
import { KNOCHEN, type P2 } from '../relikt-teile';
import { BRUENIERT, DUNKEL, HARTGUMMI, kasten, OLIV, ROHSTAHL } from './teile';

export const KAMMERN = 6;
export const LANG = 39;
/** Die Trommel: hinten, vorn; so weit unter dem Lauf liegt ihre Achse und so weit außen darin die Kammern; so dick sind sie, so dick ist sie selbst */
const HINTEN = 3,
  VORN = 14.6;
const ACHSE = 4.3,
  WAND = 2.3,
  WEITE = 1.86,
  DICK = 6.45;
const ROHR = 2.55;
/** Hier steckt er sie hinein: so viele Kammern neben der obersten (nach links) */
const LADEPLATZ = 1;
export const PATRONE = 9.4;

/** Lack in dunklem Oliv, stumpf und speckig, an ein paar Stellen bis auf den Stahl abgestoßen */
const STAHL = ramp('#0b0c13', '#20232f', '#3d4252', '#666e82', '#98a2b6', '#d6dde8');
const LACK: Stoff = { ramp: ramp('#070806', '#10120c', '#1b1e14', '#2a2e1e', '#3e432c', '#585e40', '#80865f'), blank: 0.4, tief: 0.16, alt: (s) => {
  const u = s.x * 0.8 + s.z * 0.5 + 13,
    v = s.y * 0.8 + s.z * 0.3 + 7;
  const n = wolke(u, v) * 0.55 + wolke(u * 2.6, v * 2.6 + 6) * 0.45;
  if (n > 0.77) s.ramp = STAHL;
  else if (n < 0.33) s.l -= 0.1;
} };
/** Neue Munition ist blank */
const HUELSE: Stoff = { ramp: ramp('#1f1006', '#4b2c0e', '#81551c', '#b98a35', '#e3bd62', '#fff0b4'), blank: 0.45, tief: 0.1 };

// ---------------------------------------------------------------- Die Granate

/** Die Farbe der Spitze (dunkel nach hell) */
const SORTEN: Record<Sorte, Stoff> = {
  splitter: { ramp: ramp('#241604', '#553a0a', '#926a14', '#cc9f26', '#efcf54', '#fff0a6'), blank: 0.4, tief: 0.08 },
  riss: { ramp: ramp('#150a2c', '#33186a', '#5a30ac', '#8656e4', '#b691ff', '#ece0ff'), blank: 0.55, tief: 0.06 },
};
/** ... und was davon durch den Schlitz der Trommel zu sehen ist: im Licht, sonst, im Schatten */
const SCHLITZ: Record<Sorte, readonly [string, string, string]> = { splitter: ['#f6dc68', '#d2a62a', '#8a6414'], riss: ['#d9c2ff', '#9466f0', '#4c2a94'] };
/** Aufgestempelt: ein kleiner Totenkopf */
const TOTENKOPF = ['.#####.', '#######', '#..#..#', '#..#..#', '###.###', '.#####.', '.#.#.#.'];
const stempel = (z0: number, r: number, mass: number, w0: number): Tex => (s) => {
  const w = Math.atan2(s.x, s.y) - w0;
  const x = Math.floor((w * r) / mass + 3.5),
    y = Math.floor((z0 - s.z) / mass);
  if (TOTENKOPF[y]?.[x] === '#') return hex('#0b0c08');
};

/** Was fliegt: der Rumpf mit dem Führungsring, darauf die farbige Spitze. Ihr Boden im Ursprung, die Spitze nach vorn */
export function geschoss(b: Bank, q: Ort, sorte: Sorte = 'splitter', gruppe = 200): void {
  b.rohr(b.teil(q, HUELSE, { group: gruppe }), [0, 0, 0], [0, 0, 0.7], 1.62, 1.66, 16);
  b.rohr(b.teil(q, OLIV, { group: gruppe + 1 }), [0, 0, 0.7], [0, 0, 1.7], 1.52, 1.52, 16);
  const n = b.teil(q, SORTEN[sorte], { group: gruppe + 2 });
  if (sorte === 'riss') {
    // vorn kein Splitterkopf, sondern ein Käfig aus Stahl, darin eine Kugel, in der es leuchtet
    b.rohr(n, [0, 0, 1.7], [0, 0, 2.9], 1.18, 1.36, 16);
    b.rohr(n, [0, 0, 2.9], [0, 0, 4], 1.36, 1.02, 16);
    b.rohr(n, [0, 0, 4], [0, 0, 4.5], 1.02, 0.5, 16);
    const k = b.teil(q, ROHSTAHL, { group: gruppe + 3 });
    b.rohr(k, [0, 0, 1.7], [0, 0, 2], 1.62, 1.62, 16);
    for (let i = 0; i < 5; i++) {
      const w = (i / 5) * 6.2832 + 0.4;
      const p = (r: number, z: number): V3 => [Math.cos(w) * r, Math.sin(w) * r, z];
      b.rohr(k, p(1.5, 1.8), p(1.42, 3.2), 0.24, 0.22, 6);
      b.rohr(k, p(1.42, 3.2), p(0.62, 4.6), 0.22, 0.18, 6);
    }
    b.rohr(k, [0, 0, 4.4], [0, 0, 4.8], 0.8, 0.62, 12);
    return;
  }
  for (const [z0, r0, z1, r1] of [[1.7, 1.6, 2.6, 1.56], [2.6, 1.56, 3.6, 1.32], [3.6, 1.32, 4.3, 0.94], [4.3, 0.94, 4.7, 0.4]]) b.rohr(n, [0, 0, z0], [0, 0, z1], r0, r1, 16);
}
/** Die ganze Patrone: Hülse mit Rand und Zündhütchen, darin das Geschoss */
export function patrone(b: Bank, q: Ort, sorte: Sorte = 'splitter', gruppe = 200): void {
  b.rohr(b.teil(q, HUELSE, { group: gruppe, tex: (s) => { const r = Math.hypot(s.x, s.y); if (r > 1.25 && r < 1.5) s.l -= 0.4; } }), [0, 0, 0], [0, 0, 0.45], 1.84, 1.84, 18);
  b.rohr(b.teil(q, ROHSTAHL, { group: gruppe + 1 }), [0, 0, -0.1], [0, 0, 0.1], 0.6, 0.6, 10);
  b.rohr(b.teil(q, OLIV, { group: gruppe + 2, tex: stempel(4.2, 1.7, 0.27, -0.7) }), [0, 0, 0.45], [0, 0, 4.7], 1.7, 1.7, 18);
  geschoss(b, { m: q.m, o: at(q, [0, 0, 4.7]) }, sorte, gruppe + 3);
}

// ---------------------------------------------------------------- Die Trommel

export interface GranatwerferTeile {
  /** Kammern, in denen eine Patrone steckt: 0 = die oberste, dann nach links herum: Von dort rückt die nächste nach */
  voll: readonly number[];
  /** so weit (0..1) ist die Trommel schon zur nächsten Kammer gerückt */
  dreh: number;
  /** so weit (0..1) ist sie ausgeschwenkt */
  aus: number;
  /** was darin steckt */
  sorte?: Sorte;
}
const kammer = (n: number): P2 => {
  const w = Math.PI / 2 + (n / KAMMERN) * Math.PI * 2;
  return [Math.cos(w) * ACHSE, Math.sin(w) * ACHSE];
};
/** Der Raum der Trommel, ihre Achse im Ursprung: Sie schwenkt an einem Arm unter dem Lauf nach links */
const trommelRaum = (q: Ort, aus: number): Ort => {
  const w = aus * 1.75;
  return { m: times(q.m, rot(aus * 13, aus * -4, 0)), o: at(q, [-Math.sin(w) * 9.2, -ACHSE - 4.6 + Math.cos(w) * 4.6, aus * -1.5]) };
};
/** Der Raum einer Patrone, die noch `raus` cm hinter ihrem Platz in der ausgeschwenkten Trommel steht */
export const anKammer = (q: Ort, raus: number): Ort => {
  const [x, y] = kammer(LADEPLATZ);
  const t = trommelRaum(q, 1);
  return { m: t.m, o: at(t, [x, y, HINTEN - 0.3 - raus]) };
};

/** Zeichen, in die Trommel geritzt (Striche: quer, längs) */
const ZEICHEN: readonly (readonly [number, number, number, number])[][] = [
  [[0, 0, 0, 3], [-0.6, 2, 0.6, 2]],
  [[-0.6, 0, 0, 3], [0.6, 0, 0, 3], [-0.4, 1, 0.4, 1]],
  [[0, 0, 0, 3], [0, 3, 0.7, 2], [0, 1.6, -0.7, 0.6]],
];

function trommel(b: Bank, q: Ort, { voll, dreh, aus, sorte = 'splitter' }: GranatwerferTeile): void {
  const [hell, farbe, dunkel] = SCHLITZ[sorte];
  const t = trommelRaum(q, aus);
  b.rohr(b.teil(t, DUNKEL, { group: 40 }), [0, 0, HINTEN + 0.4], [0, 0, VORN - 0.4], 5.1, 5.1, 18);
  for (let i = 0; i < KAMMERN; i++) {
    const [x, y] = kammer(i - dreh),
      w = Math.atan2(y, x),
      drin = voll.includes(i),
      g = 2000 + i * 200;
    // der Schlitz in ihrer Wand: Dahinter sieht man die Spitze
    const wand = b.teil(t, BRUENIERT, { group: g, tex: (s) => {
      let d = Math.atan2(s.y - y, s.x - x) - w;
      d -= Math.round(d / 6.2832) * 6.2832;
      if (Math.abs(d) > 0.3 || s.z < 6.4 || s.z > 11.6) return;
      if (Math.abs(d) > 0.21 || s.z < 6.7 || s.z > 11.3) return hex('#05060a');
      if (!drin) return hex('#08080d');
      if (s.z < 8) return hex('#3d4726');
      return hex(d > 0.06 ? hell : d > -0.1 ? farbe : dunkel);
    } });
    b.rohr(wand, [x, y, HINTEN + 0.9], [x, y, VORN - 0.7], WAND, WAND, 18);
    // eingeritzte Zeichen vor dem Schlitz
    const auf = (quer: number, z: number): V3 => [x + Math.cos(w + quer / WAND) * WAND, y + Math.sin(w + quer / WAND) * WAND, z];
    for (const [a, z0, e, z1] of ZEICHEN[i % ZEICHEN.length]) b.strich(wand, auf(a * 0.8, 4.2 + z0 * 0.55), auf(e * 0.8, 4.2 + z1 * 0.55), 3);
    // Rand und Loch von hinten
    b.rohr(b.teil(t, ROHSTAHL, { group: g + 2 }), [x, y, HINTEN - 0.12], [x, y, HINTEN + 0.5], WEITE + 0.18, WEITE + 0.18, 18);
    b.rohr(b.teil(t, DUNKEL, { group: g + 3 }), [x, y, HINTEN - 0.16], [x, y, HINTEN + 0.2], WEITE, WEITE, 18);
    if (drin && aus > 0) patrone(b, { m: t.m, o: at(t, [x, y, HINTEN - 0.3]) }, sorte, g + 10);
  }
  const ring = b.teil(t, BRUENIERT, { group: 41 });
  b.rohr(ring, [0, 0, HINTEN], [0, 0, HINTEN + 1.1], DICK, DICK, 30);
  b.rohr(ring, [0, 0, VORN - 1], [0, 0, VORN], DICK, DICK - 0.25, 30);
  // die Achse: vorn schaut sie heraus, hinten sitzt der Stern des Auswerfers
  b.rohr(b.teil(t, ROHSTAHL, { group: 42 }), [0, 0, HINTEN - 0.5], [0, 0, HINTEN + 0.2], 1.5, 1.7, 6);
  b.rohr(b.teil(t, ROHSTAHL, { group: 43 }), [0, 0, VORN - 0.2], [0, 0, VORN + 1.4], 0.7, 0.6, 10);
}

// ---------------------------------------------------------------- Der Werfer

/** Der Totenkopf auf dem Schloss, aus Bein geschnitzt (4 hell … 1 dunkel, # = Loch) */
const KOPF = ['....333332....', '..3344433322..', '.344444333221.', '.344443333221.', '3344433332221.', '34###3332###2.', '33####32####1.', '3#####32####1.', '.3###3##2##21.', '.23333##22211.', '..222322221...', '..3#3#3#2#2...', '..3#3#2#2#1...', '...22222111...'];
const BEIN = ['#0a0709', '#4e3d33', '#85705a', '#bda98a', '#e6d9b8'];
const totenkopf = (cx: number, y0: number, mass: number): Tex => (s) => {
  const z = KOPF[Math.floor((y0 - s.y) / mass)]?.[Math.floor((s.x - cx) / mass + 7)];
  if (z && z !== '.') return hex(BEIN[z === '#' ? 0 : +z]);
};

/** Der Umriss des Rahmens von hinten: um die Trommel herum, oben um die Kammer hinter dem Lauf */
const PLATTE: readonly P2[] = [[-1.5, 3.5], [1.5, 3.5], [4.4, 0.7], [5.7, -3.2], [4.8, -7.4], [2.3, -9.7], [-2.3, -9.7], [-4.8, -7.4], [-5.7, -3.2], [-4.4, 0.7]];
const kleiner = (f: number): P2[] => PLATTE.map(([x, y]) => [x * f, (y + 3.1) * f - 3.1]);

export function granatwerfer(b: Bank, q: Ort, teile: GranatwerferTeile): void {
  // ---- Der Lauf
  const lauf = b.teil(q, BRUENIERT, { group: 1010 });
  b.rohr(lauf, [0, 0, 16], [0, 0, LANG - 2.8], ROHR, ROHR, 22);
  const bund = b.teil(q, BRUENIERT, { group: 1011 });
  b.rohr(bund, [0, 0, 16], [0, 0, 19.4], ROHR + 0.55, ROHR + 0.55, 22);
  // ... mit Zähnen im Rand: Damit bricht man Türen auf
  const rand = b.teil(q, ROHSTAHL, { group: 1012 });
  b.rohr(rand, [0, 0, LANG - 3.2], [0, 0, LANG - 0.8], ROHR + 0.6, ROHR + 0.6, 22);
  for (let i = 0; i < 10; i++) {
    const w = (i / 10) * 6.2832 + 0.2;
    const p = (r: number, z: number, d = 0): V3 => [Math.cos(w + d) * r, Math.sin(w + d) * r, z];
    b.koerper(rand, [p(ROHR, LANG - 0.9, -0.2), p(ROHR + 0.6, LANG - 0.9, -0.2), p(ROHR + 0.6, LANG - 0.9, 0.2), p(ROHR, LANG - 0.9, 0.2)], [p(ROHR + 0.15, LANG + 1.5, -0.05), p(ROHR + 0.5, LANG + 1.5, -0.05), p(ROHR + 0.5, LANG + 1.5, 0.05), p(ROHR + 0.15, LANG + 1.5, 0.05)]);
  }
  // das Korn: ein Dorn aus Bein
  const korn = b.teil(q, KNOCHEN, { group: 1013 });
  b.rohr(korn, [0, ROHR + 0.3, LANG - 2], [0, ROHR + 2.7, LANG - 2.6], 0.5, 0.06, 8);

  // ---- Der Rahmen: hinten die Platte vor den Kammern, vorn die, in der der Lauf sitzt, darüber die Brücke mit der Schiene
  const hinten = b.teil(q, LACK, { group: 1020 });
  b.strang(hinten, [{ z: 0.2, q: kleiner(0.88) }, { z: 0.8, q: kleiner(0.95) }, { z: 2.4, q: kleiner(0.95) }]);
  const vorn = b.teil(q, LACK, { group: 1021 });
  b.strang(vorn, [{ z: 15, q: kleiner(0.98) }, { z: 16.4, q: kleiner(0.98) }, { z: 17.4, q: kleiner(0.8) }]);
  const bruecke = b.teil(q, LACK, { group: 1022 });
  b.strang(bruecke, [{ z: 0.9, q: kasten(1.5, 2.5, 3.7, 0.4, 0.1) }, { z: 18.6, q: kasten(1.5, 2.5, 3.7, 0.4, 0.1) }]);
  const schiene = b.teil(q, BRUENIERT, { group: 1023 });
  b.quader(schiene, -1, 1, 3.7, 4.1, 2, 18.2);
  for (let z = 2.2; z < 18; z += 1.6) b.quader(schiene, -1.05, 1.05, 4.05, 4.65, z, z + 0.9);
  // hinter der obersten Kammer das Schloss, darauf der Totenkopf
  const block = (x: number, y1: number, y0: number): P2[] => [[-x + 0.7, y1], [x - 0.7, y1], [x, y1 - 0.7], [x, y0 + 0.7], [x - 0.7, y0], [-x + 0.7, y0], [-x, y0 + 0.7], [-x, y1 - 0.7]];
  const schloss = b.teil(q, BRUENIERT, { group: 1029, tex: totenkopf(0.1, 1.75, 0.25) });
  b.strang(schloss, [{ z: -1.9, q: block(2, 2, -1.9) }, { z: -1.2, q: block(2.35, 2.4, -2.2) }, { z: 0.4, q: block(2.35, 2.4, -2.2) }]);
  // Schrauben, Schrammen
  const schraube = b.teil(q, ROHSTAHL, { group: 1024 });
  for (const [x, y] of [[-3.4, 0.2], [3.4, 0.2], [-3.7, -6.9], [3.7, -6.9]]) niete(b, schraube, [x, y, 0.3], [0, 0, -1], 0.42);
  schramme(b, hinten, [-4.3, -5, 0.2], [-3.5, -5.9, 0.2], [0, -0.2, 0]);
  // die Achse der Trommel, um sie eine Zeile, die niemand mehr liest
  b.rohr(b.teil(q, BRUENIERT, { group: 1034 }), [0, -ACHSE, -0.1], [0, -ACHSE, 0.3], 3.5, 3.6, 26);
  const schrift = b.teil(q, BRUENIERT, { group: 1034 });
  for (let i = 0; i < 18; i++) {
    const w = (i / 18) * 6.2832,
      k = (i * 7) % 5;
    const p = (r: number, d: number): V3 => [Math.cos(w + d) * r, Math.sin(w + d) * r - ACHSE, -0.1];
    b.strich(schrift, p(2.65, k > 2 ? 0.06 : 0), p(3.3, 0), 2);
    if (k > 0) b.strich(schrift, p(k > 2 ? 3.25 : 2.95, -0.09), p(k > 2 ? 3.05 : 2.95, 0.09), 2);
  }
  b.rohr(b.teil(q, ROHSTAHL, { group: 1025 }), [0, -ACHSE, -0.45], [0, -ACHSE, 0], 2.35, 2.45, 22);
  b.rohr(b.teil(q, DUNKEL, { group: 1026 }), [0, -ACHSE, -0.5], [0, -ACHSE, -0.2], 1.5, 1.5, 18);
  b.rohr(b.teil(q, ROHSTAHL, { group: 1027 }), [0, -ACHSE, -1.1], [0, -ACHSE, -0.2], 1.15, 1.3, 6);
  // Hebel, der sie aufsperrt
  b.platte(b.teil(q, BRUENIERT, { group: 1028 }), [[-0.6, 0.2], [2.2, 0.2], [2.2, 1.2], [-0.6, 1.2]], -5.2, -4.2);

  trommel(b, q, teile);
  // der Arm, an dem sie ausschwenkt
  if (teile.aus > 0) {
    const t = trommelRaum(q, teile.aus);
    const a = b.teil(q, ROHSTAHL, { group: 1036 });
    // (Ende des Arms im Raum der Waffe: Die Achse der Trommel, vorn)
    const e = at(t, [0, 0, VORN + 0.9]),
      d: V3 = [e[0] - q.o[0], e[1] - q.o[1], e[2] - q.o[2]];
    const l: V3 = [0, 1, 2].map((i) => q.m[i][0] * d[0] + q.m[i][1] * d[1] + q.m[i][2] * d[2]) as V3;
    b.rohr(a, [-1, -ACHSE - 4.4, 15.6], l, 0.75, 0.75, 10);
    b.rohr(a, [-1, -ACHSE - 4.4, 14.8], [-1, -ACHSE - 4.4, 17], 1, 1, 12);
  }

  // ---- Unter dem Lauf der Vorderschaft für die linke Hand: geriffelter Kunststoff, eine Wicklung aus Leder
  const holz = (x: number, u: number): P2[] => [[-x, -0.4], [x, -0.4], [x, -3], [x * 0.6, u], [-x * 0.6, u], [-x, -3]];
  const vs = b.teil(q, HARTGUMMI, { group: 1031 });
  b.strang(vs, [{ z: 19.6, q: holz(2.7, -3.9) }, { z: 20.8, q: holz(2.95, -4.5) }, { z: 33, q: holz(2.9, -4.3) }, { z: 34.2, q: holz(2.65, -3.5) }]);
  for (const x of [-1, 1]) for (let i = 0; i < 6; i++) b.strich(vs, [x * 2.94, -0.8, 22 + i * 1.7], [x * 2.94, -2.9, 22 + i * 1.7], 2);
  const wick = b.teil(q, LEDER, { group: 1032 });
  b.strang(wick, [{ z: 31.2, q: holz(3.08, -4.6) }, { z: 32.6, q: holz(3.08, -4.6) }]);

  // ---- Das Visier: ein kurzer Kasten auf der Schiene
  const vis = b.teil(q, BRUENIERT, { group: 1040 });
  b.strang(vis, [{ z: 7, q: kasten(1.25, 4.6, 7, 0.5, 0.1) }, { z: 11.6, q: kasten(1.25, 4.6, 7.2, 0.5, 0.1) }]);
  b.quader(b.teil(q, DUNKEL, { group: 1041 }), -0.75, 0.75, 5.2, 6.6, 6.95, 7.1);
  b.quader(b.teil(q, HARTGUMMI, { group: 1042 }), -1.7, -1.2, 5.2, 6.2, 8.4, 9.8);

  // ---- Abzugsgehäuse, Griff und Abzugsbügel
  const ge = b.teil(q, LACK, { group: 1033 });
  b.strang(ge, [{ z: -5, q: kasten(1.5, -10.4, -7.8, 0.4, 0.3) }, { z: 0.6, q: kasten(1.7, -11, -7, 0.4, 0.3) }]);
  const g = b.teil(q, HARTGUMMI, { group: 60 });
  b.platte(g, [[-4.6, -10.2], [-0.6, -10.2], [-0.2, -11.4], [-1.4, -18.4], [-6.2, -18.4]], -1.55, 1.55);
  const bg = b.teil(q, ROHSTAHL, { group: 61 });
  b.platte(bg, [[-0.8, -14], [2.8, -14], [2.8, -13.4], [-0.8, -13.4]], -0.5, 0.5);
  b.platte(bg, [[2.2, -13.8], [2.8, -13.8], [2.8, -10.6], [2.2, -10.6]], -0.5, 0.5);
}
export const MUENDUNG: V3 = [0, 0, LANG + 1];
