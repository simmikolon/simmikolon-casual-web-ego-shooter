// Die Pistole: eine schwere Selbstladepistole im Kaliber .50 – kantiger Schlitten, feststehender Lauf mit Schiene, dicker
// Griff mit Gummischalen, vernickelt. Hier stehen ihre Teile und wie die Hände sie greifen.
//
// Raum der Waffe: x rechts, y oben, z zur Mündung; Ursprung hinten am Schlitten auf Höhe des Laufs, Einheit = 1 cm.
import { emi, hex, ramp } from '../../gfx/pix';
import type { Tex, V3 } from '../puppe';
import { type Bank, hang, type Ort, type Stoff } from './bank';
import type { Fleisch } from './fleisch';
import { hand, zwischen, type Handform } from './hand';

const NICKEL: Stoff = { ramp: ramp('#1a1e2c', '#363f56', '#5b6884', '#8896b0', '#b9c4d4', '#eef3f9'), blank: 0.55, tief: 0.04 };
const STAHL: Stoff = { ramp: ramp('#0c0e16', '#1c2130', '#303850', '#4b5876', '#76869f'), blank: 0.3, tief: 0.1 };
const GUMMI: Stoff = { ramp: ramp('#08080d', '#14151e', '#232532', '#363a4c'), blank: 0, tief: 0.1 };
export const MESSING: Stoff = { ramp: ramp('#4a2508', '#8f5212', '#cc8a22', '#f2c048', '#ffeea6'), blank: 0.4 };
const KUPFER: Stoff = { ramp: ramp('#3a170c', '#7c3a1c', '#b96a38', '#eeaa70'), blank: 0.3 };

const LOCH = hex('#07070c');
const PUNKT = emi('#ff4a2a');
const WEISS = hex('#e8f0ff');

/** Wie die Waffe gerade dasteht */
export interface Stand {
  /** Schlitten: 0 = vorn … 1 = ganz hinten */
  schlitten: number;
  /** Hahn: 0 = entspannt … 1 = gespannt */
  hahn: number;
  abzug: number;
  /** Magazin im Griff: so weit (cm) ragt es heraus – null: keins drin */
  magazin: number | null;
}

/** So weit läuft der Schlitten zurück */
export const HUB = 5;
export const MUENDUNG: V3 = [0, 0.75, 27];
/** Auswurf: dort springt die Hülse heraus */
export const AUSWURF: V3 = [1, 1.4, 6.5];

/** Eine Flanke sieht man immer, von der Waffe rechts die linke, von der links die rechte: sie sind einen Ton heller, als das Licht sie macht */
const seite: Tex = (t) => void (Math.abs(t.nx) > 0.9 && (t.l += 0.13));

export function waffe(b: Bank, q: Ort, s: Stand): void {
  const back = -s.schlitten * HUB;

  // ---- Schlitten: hinten der Block mit dem Verschluss, vorn zwei Wangen unter dem Lauf
  const block: Tex = (t) => {
    const z = t.z - back;
    // Rückseite: Schlagbolzen – sie liegt im Schatten, damit sie sich von der Seite absetzt
    if (t.nz < -0.9) return Math.hypot(t.x, t.y - 0.4) < 0.42 ? LOCH : void (t.l -= 0.16);
    seite(t);
    // Auswurf: oben und rechts offen
    if (z > 5 && z < 9 && t.nx > -0.3 && t.y > 0.3 && t.x > -0.2) return s.schlitten > 0.2 ? LOCH : void ((t.ramp = STAHL.ramp), (t.l = 0.5));
  };
  const sl = b.teil(q, NICKEL, { group: 1, tex: block });
  const RUMPF: [number, number][] = [[-1.6, -1.5], [1.6, -1.5], [1.6, 0.9], [0.9, 1.9], [-0.9, 1.9], [-1.6, 0.9]];
  b.strang(sl, [{ z: back, q: RUMPF }, { z: back + 9.2, q: RUMPF }]);
  b.quader(sl, -1.6, 1.6, -1.5, -0.12, back + 9.2, back + 21.5);
  // Griffrillen, Fuge am Lauf, Unterkante
  for (const x of [-1.6, 1.6]) {
    for (let i = 0; i < 4; i++) b.strich(sl, [x, 0.6, back + 0.9 + i * 1.15], [x, -1.1, back + 0.9 + i * 1.15], -2);
    b.strich(sl, [x, 0.9, back + 9.1], [x, -1.5, back + 9.1], -2);
    b.strich(sl, [x, -1.45, back], [x, -1.45, back + 21.5], -2);
    b.strich(sl, [x, 0.9, back], [x * 0.5625, 1.9, back], 1);
  }

  // ---- Lauf: steht fest, mit Schiene
  const lauf = b.teil(q, NICKEL, { group: 1, tex: (t) => (t.nz > 0.9 && Math.hypot(t.x, t.y - 0.72) < 0.7 ? LOCH : seite(t)) });
  const ROHR: [number, number][] = [[-1.58, -0.12], [1.58, -0.12], [1.58, 0.5], [0.9, 1.7], [-0.9, 1.7], [-1.58, 0.5]];
  b.strang(lauf, [{ z: 9.2, q: ROHR }, { z: 26.6, q: ROHR }]);
  b.quader(lauf, -1.58, 1.58, -2.5, -0.12, 21.5, 26.6);
  for (const x of [-1.58, 1.58]) {
    b.strich(lauf, [x, -0.12, 9.2], [x, -0.12, 21.5], -1);
    b.strich(lauf, [x, 0.5, 21.4], [x, -2.5, 21.4], -2);
  }
  const kammer = b.teil(q, STAHL, { group: 3 });
  b.quader(kammer, -1.2, 1.2, -0.6, 1.5, 5.4, 9.2);
  const schiene = b.teil(q, STAHL, { group: 4 });
  b.quader(schiene, -0.75, 0.75, 1.7, 2.2, 9.8, 25.8);

  // ---- Rahmen
  const rahmen = b.teil(q, { ...NICKEL, tief: 0.16 }, { group: 5 });
  b.platte(rahmen, [[0.1, -1.5], [21.5, -1.5], [21.5, -2.5], [11, -3.5], [0.1, -3.5]], -1.42, 1.42);
  b.platte(rahmen, [[-1.5, -2.35], [0.3, -1.6], [0.3, -3.6], [-0.7, -3.1]], -1.15, 1.15);
  // Abzugsbügel
  b.platte(rahmen, [[6.4, -6.9], [12.2, -7.1], [12.4, -6.3], [6.4, -6.1]], -0.6, 0.6);
  b.platte(rahmen, [[11.7, -6.5], [12.7, -6.9], [12.6, -3.2], [11.8, -3.2]], -0.6, 0.6);
  const abzug = b.teil(q, STAHL, { group: 6 });
  const az = -s.abzug * 0.9;
  b.platte(abzug, [[9.5, -3.3], [10.4, -3.3], [10.3 + az, -4.6], [10.6 + az, -5.7], [9.9 + az, -5.7], [9.3 + az, -4.6]], -0.4, 0.4);

  // ---- Hebel: Schlittenfang, Sicherung
  const hebel = b.teil(q, STAHL, { group: 7 });
  b.platte(hebel, [[7.4, -2.5], [11.2, -2.3], [11.2, -1.7], [7.4, -1.7]], -1.8, -1.42);
  const sich = b.teil(q, STAHL, { group: 8 });
  for (const sd of [-1, 1]) b.platte(sich, [[back + 5.6, 0], [back + 7.6, 0], [back + 7.6, 0.6], [back + 5.6, 0.6]], sd * 1.6, sd * 1.9);

  // ---- Visier
  const kimme = b.teil(q, STAHL, { group: 9 });
  b.quader(kimme, -1.15, 1.15, 1.9, 2.2, back + 0.6, back + 2);
  b.quader(kimme, -1.2, -0.45, 2.2, 2.95, back + 0.6, back + 1.5);
  b.quader(kimme, 0.45, 1.2, 2.2, 2.95, back + 0.6, back + 1.5);
  for (const x of [-0.82, 0.82]) b.strich(kimme, [x, 2.5, back + 0.6], [x, 2.5, back + 0.6], 0, WEISS);
  const korn = b.teil(q, STAHL, { group: 10, tex: (t) => (t.nz < -0.5 && t.y > 2.6 ? PUNKT : undefined) });
  b.platte(korn, [[23.4, 2.1], [25.8, 2.1], [25.5, 3.5], [23.8, 3.5]], -0.42, 0.42);

  // ---- Hahn: ein breiter Sporn, der beim Spannen nach hinten kippt
  const hahn = b.teil(q, STAHL, { group: 11 });
  const a = -s.hahn * 0.85;
  const dreh = ([z, y]: [number, number]): [number, number] => [0.1 + z * Math.cos(a) + y * Math.sin(a), -1.5 - z * Math.sin(a) + y * Math.cos(a)];
  b.platte(hahn, ([[-0.9, 0], [0, 0], [0, 2.1], [-0.65, 2.1]] as [number, number][]).map(dreh), -0.42, 0.42);
  b.platte(hahn, ([[-1.3, 1.9], [0, 1.6], [0, 2.4], [-0.5, 2.8], [-1.2, 2.7]] as [number, number][]).map(dreh), -0.6, 0.6);

  // ---- Griff mit Gummischalen und Medaille
  const griff = b.teil(q, GUMMI, {
    group: 12,
    tex: (t) => {
      if (Math.abs(t.nx) > 0.7 && Math.hypot(t.z - 3, t.y + 5.4) < 0.65) return void ((t.ramp = MESSING.ramp), (t.l = 0.7));
    },
  });
  b.platte(griff, [[0.2, -3.4], [6.2, -3.4], [5.3, -6.4], [3.9, -13], [-1.4, -12.8], [0, -6.4]], -1.3, 1.3);
  for (const x of [-1.3, 1.3]) for (let i = 0; i < 4; i++) b.strich(griff, [x, -7.4 - i * 1.5, 0.6 - i * 0.3], [x, -7.1 - i * 1.5, 4.4 - i * 0.3], 1);

  // ---- Magazin
  if (s.magazin !== null) magazin(b, q, s.magazin, s.schlitten < 0.9);
}

/** Das Magazin, wie es im Griff steckt – `raus` cm herausgezogen; ist es leer, fehlen die Patronen */
export function magazin(b: Bank, q: Ort, raus: number, voll = true): void {
  const o = hang(q, [0, -0.978 * raus, -0.208 * raus]);
  const m = b.teil(o, STAHL, { group: 13 });
  if (raus > 0) {
    b.platte(m, [[1.2, -3.6], [5.4, -3.6], [3.5, -13], [-0.7, -13]], -1.05, 1.05);
    // Schaulöcher: Messing, wenn eine Patrone dahinter steckt
    for (let i = 0; i < 4; i++) {
      const y = -5.2 - i * 1.7,
        z = 3 + (y + 5) * 0.2;
      for (const x of [-1.05, 1.05]) b.strich(m, [x, y, z - 0.3], [x, y, z + 0.3], 0, voll ? MESSING.ramp[3] : LOCH);
    }
  }
  b.platte(m, [[-1.3, -13], [4.1, -13.2], [4.3, -14.1], [-1.3, -13.9]], -1.35, 1.35);
  if (raus > 0 && voll) {
    // die oberste Patrone
    const p = b.teil(o, MESSING, { group: 14 });
    b.rohr(p, [0, -3.4, 1.5], [0, -3.1, 4.2], 0.78, 0.78);
    const k = b.teil(o, KUPFER, { group: 14 });
    b.rohr(k, [0, -3.1, 4.2], [0, -2.95, 6], 0.74, 0.25);
  }
}

// ---------------------------------------------------------------- Die Hand am Griff

/** Am Griff: die Gabel zwischen Daumen und Zeigefinger sitzt hinten hoch oben, der Daumen liegt links am Rahmen entlang */
const AM_GRIFF: Handform = {
  o: [0.3, -5.4, -7.9],
  hin: [0.2, -0.19, 0.96],
  ruecken: [0.98, 0.04, -0.2],
  finger: [
    [4, 22, 34, 0],
    [23, 86, 74, 0],
    [25, 88, 74, 0],
    [28, 90, 74, 0],
  ],
  daumen: [[0.35, 0.72, -0.66], [0.12, 0.97, -0.25], [0, 0.98, -0.16]],
  nagel: [0.8, 0, -0.6],
};
/** ... geöffnet: nur der Zeigefinger hält sie noch, am Abzug */
const OFFEN: Handform = {
  ...AM_GRIFF,
  finger: [
    [16, 40, 40, 0],
    [2, 34, 26, 2],
    [-2, 26, 20, -4],
    [-6, 20, 16, -12],
  ],
  daumen: [[0.75, 0.6, -0.3], [0.62, 0.78, 0], [0.5, 0.86, 0.1]],
};
/** ... und drückt den Magazinhalter */
const DRUECKT: Handform = { ...AM_GRIFF, daumen: [[0.2, 0.72, -0.72], [-0.25, 0.92, -0.3], [-0.3, 0.9, 0.1]] };

const spiegel = ([x, y, z]: V3): V3 => [-x, y, z];

/** `seite`: 1 = die rechte Hand, −1 = die linke (dann ist alles gespiegelt) */
export function griff(f: Fleisch, q: Ort, seite: 1 | -1, o: { abzug: number; daumen: number; locker?: number }): Ort {
  const g = o.locker ? zwischen(AM_GRIFF, OFFEN, o.locker) : zwischen(AM_GRIFF, DRUECKT, o.daumen);
  const h = seite > 0 ? g : { ...g, o: spiegel(g.o), hin: spiegel(g.hin), ruecken: spiegel(g.ruecken) };
  const [a, b, c, d] = h.finger[0];
  return hand(f, q, seite, { ...h, finger: [[a, b + o.abzug * 10, c + o.abzug * 12, d], h.finger[1], h.finger[2], h.finger[3]] });
}

// ---------------------------------------------------------------- Die linke Hand beim Laden (mit einer Waffe)

/** Hält ein Magazin am unteren Ende (Raum des Magazins, wie es im Griff säße): Handfläche links, Daumen hinten, Finger vorn herum */
const AM_MAGAZIN: Handform = {
  o: [-1.8, -15.1, -7.4],
  hin: [0, 0.3, 0.95],
  ruecken: [-1, 0, 0],
  finger: [
    [10, 84, 48, 4],
    [10, 88, 50, 0],
    [12, 90, 50, 0],
    [16, 88, 50, -3],
  ],
  daumen: [[0.35, 0.85, -0.35], [0.5, 0.85, 0], [0.55, 0.8, 0.05]],
  nagel: [0, -0.8, 0.4],
};
/** Der Ballen drückt es hinein, die Finger sind gestreckt */
const DARUNTER: Handform = {
  o: [-1.4, -16.6, -4],
  hin: [0.22, 0.05, 0.97],
  ruecken: [0, -1, 0],
  finger: [
    [16, 20, 12, 5],
    [14, 20, 12, 0],
    [16, 22, 12, -4],
    [20, 24, 14, -9],
  ],
  daumen: [[0.72, 0.68, -0.2], [0.55, 0.82, -0.1], [0.4, 0.9, -0.05]],
  nagel: [0.8, 0, 0.6],
};
/** Von oben über den Schlitten: der Daumen links an den Rillen, die Finger rechts (Raum des Schlittens) */
const AM_SCHLITTEN: Handform = {
  o: [-10.2, 0.2, 1.6],
  hin: [0.9, 0.3, 0.28],
  ruecken: [-0.3, 0.95, 0],
  finger: [
    [22, 78, 22, 3],
    [22, 78, 22, 0],
    [24, 78, 22, -2],
    [28, 78, 24, -5],
  ],
  daumen: [[0.4, 0.75, -0.6], [0, 0.9, -0.5], [-0.1, 0.95, -0.2]],
  nagel: [0.6, 0, -0.8],
};

/** Liefert ihr Handgelenk (Raum der Kamera): daran setzt der Arm an. */
export function linke(f: Fleisch, q: Ort, wo: 'magazin' | 'schlitten', flach: number, schlitten: number): Ort {
  if (wo === 'magazin') return hand(f, q, -1, zwischen(AM_MAGAZIN, DARUNTER, flach));
  return hand(f, hang(q, [0, 0, -schlitten * HUB]), -1, AM_SCHLITTEN);
}
