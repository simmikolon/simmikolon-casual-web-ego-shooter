// Die Doppelflinte: zwei abgesägte Läufe nebeneinander, zum Laden klappt sie auf. Sie ist die einzige, die genau in der Mitte sitzt: Man blickt über den
// Kasten hinweg an beiden Läufen entlang. Auf seiner Rückseite grinst eine Fratze aus Silber, und ihre Hörner sind die Hähne – gespannt stehen
// sie auf, nach dem Schuss liegen sie vorn auf den Zündstiften.
//
// Läufe, Vorderschaft und was in den Kammern steckt, hängen an einem Scharnier (klapp): Bricht er sie auf, geht das alles zusammen nach vorn unten.
import { hex, ramp } from '../../../gfx/pix';
import { rot, times, type V3 } from '../../puppe';
import { niete } from '../alter';
import { at, type Bank, type Ort, type Stoff } from '../bank';
import { MESSING } from '../faust';
import { achteck, type P2 } from '../relikt-teile';
import { flintenpatrone, type Patrone, SCHROT } from './munition';
import { BRUENIERT, DUNKEL, kasten, NICKEL, NUSS, ROHSTAHL } from './teile';

export const LANG = 40;
/** Hier hören die Läufe hinten auf; so weit außen liegt ihre Achse, so dick sind sie */
const KAMMER = 8.6;
const X = 1.42,
  DICK = 1.36;
/** Das Scharnier */
const ANGEL: V3 = [0, -2.9, KAMMER + 2.4];

/** Die Läufe: dunkel gebläut und glatt, sonst wirken sie krumm */
const LAUF: Stoff = { ramp: ramp('#05060c', '#0b0e17', '#151a27', '#242b3d', '#39435a', '#5c6880', '#a3b0c4'), blank: 0.5, tief: 0.34 };

export interface DoppelTeile {
  /** so weit (Grad) ist sie aufgeklappt */
  offen: number;
  /** stehen die Hähne gespannt? */
  gespannt: boolean;
  /** was in den Kammern steckt: so weit (cm) schauen die Patronen hinten heraus, null = leer */
  drin: number | null;
  /** ... und was für welche (sonst gewöhnliches Schrot) */
  patrone?: Patrone;
}

/** Der Raum der Läufe: Ursprung hinten zwischen den Kammern, z zur Mündung */
export function klapp(q: Ort, offen: number): Ort {
  const angel: Ort = { m: times(q.m, rot(0, offen, 0)), o: at(q, ANGEL) };
  return { m: angel.m, o: at(angel, [-ANGEL[0], -ANGEL[1], KAMMER - ANGEL[2]]) };
}

/** Zwei Patronen nebeneinander, die Füße bei `z` (Raum der Läufe) */
export function paar(b: Bank, l: Ort, [x, y, z]: V3, sorte?: Patrone, gruppe = 70): void {
  for (const u of [-1, 1]) {
    const m = x + u * X * 0.86;
    if (sorte) flintenpatrone(b, l, [m, y, z], [0, 0, 1], sorte, gruppe + u, 0.98);
    else {
      b.rohr(b.teil(l, SCHROT, { group: gruppe + u }), [m, y, z + 1.3], [m, y, z + 6.4], 0.98, 0.98, 14);
      b.rohr(b.teil(l, MESSING, { group: gruppe + u }), [m, y, z], [m, y, z + 1.4], 1.12, 1.06, 14);
    }
    // (das Zündhütchen)
    b.rohr(b.teil(l, ROHSTAHL, { group: gruppe + u }), [m, y, z - 0.06], [m, y, z + 0.1], 0.36, 0.36, 8);
  }
}

/** Der Raum, in dem eine Faust die beiden hält: von links, die Finger darüber, der Daumen darunter. Zuletzt drückt sie nur noch die Füße hinein */
export const anPaar = (l: Ort, drin: number): Ort => ({ m: times(times(l.m, rot(0, -90, 0)), rot(60, 0, 0)), o: at(l, [0, 0, Math.min(2 - drin, -2)]) });

/** Hinten am Kasten: Brauen, Augen, Nase, Zähne */
function fratze(b: Bank, q: Ort): void {
  const g = b.teil(q, NICKEL, { group: 11 });
  // Stirn und Wangen treten hervor
  for (const u of [-1, 1]) {
    b.koerper(g, [[u * 0.25, 0.7, -0.9], [u * 2.5, 1.7, -0.7], [u * 2.6, 0.95, -0.7], [u * 0.3, -0.1, -0.9]], [[u * 0.25, 0.7, 0], [u * 2.5, 1.7, 0], [u * 2.6, 0.95, 0], [u * 0.3, -0.1, 0]]);
    b.koerper(g, [[u * 1.1, -1.4, -0.6], [u * 2.5, -0.9, -0.5], [u * 2.4, -2.3, -0.5], [u * 1.6, -2.7, -0.6]], [[u * 1.1, -1.4, 0], [u * 2.5, -0.9, 0], [u * 2.4, -2.3, 0], [u * 1.6, -2.7, 0]]);
    const auge = b.teil(q, DUNKEL, { group: 12, kalt: true, tex: (s) => (Math.hypot(Math.abs(s.x) - 1.25, s.y + 0.36) < 0.27 ? hex('#cfe86a') : undefined) });
    b.koerper(auge, [[u * 0.5, -0.35, -0.12], [u * 2.2, 0.7, -0.12], [u * 2.2, -0.5, -0.12], [u * 1.1, -1, -0.12]], [[u * 0.5, -0.35, 0], [u * 2.2, 0.7, 0], [u * 2.2, -0.5, 0], [u * 1.1, -1, 0]]);
  }
  b.koerper(g, [[-0.34, 0.4, -0.9], [0.34, 0.4, -0.9], [0.72, -1.5, -1.3], [-0.72, -1.5, -1.3]], [[-0.34, 0.4, 0], [0.34, 0.4, 0], [0.72, -1.5, 0], [-0.72, -1.5, 0]]);
  // das Maul: offen, zwei Reihen Zähne
  b.platte(b.teil(q, DUNKEL, { group: 12 }), [[-0.1, -4], [0, -4], [0, -2.1], [-0.1, -2.1]], -1.9, 1.9);
  const zahn = b.teil(q, ROHSTAHL, { group: 13 });
  for (let i = -2; i <= 2; i++) {
    b.koerper(zahn, [[i * 0.72 - 0.32, -2, -0.4], [i * 0.72 + 0.32, -2, -0.4], [i * 0.72 + 0.08, -2.9, -0.4], [i * 0.72 - 0.08, -2.9, -0.4]], [[i * 0.72 - 0.32, -2, -0.1], [i * 0.72 + 0.32, -2, -0.1], [i * 0.72 + 0.08, -2.9, -0.1], [i * 0.72 - 0.08, -2.9, -0.1]]);
  }
}

export function doppelflinte(b: Bank, q: Ort, { offen, gespannt, drin, patrone }: DoppelTeile): void {
  // ---- Kasten: Silber, dunkel angelaufen, hinten die Fratze
  const k = b.teil(q, NICKEL, { group: 10 });
  const quer = (x: number, o: number, u: number): P2[] => [[-x + 0.8, o], [x - 0.8, o], [x, o - 0.9], [x, u + 1], [x - 0.8, u], [-x + 0.8, u], [-x, u + 1], [-x, o - 0.9]];
  b.strang(k, [{ z: 0, q: quer(2.75, 1.9, -4.2) }, { z: 1.4, q: quer(3, 1.6, -4.2) }, { z: 2.2, q: quer(3, 1.3, -4.2) }]);
  // (der Boden, auf dem die Läufe liegen, und davor das Scharnier)
  b.strang(k, [{ z: 2.2, q: quer(3, -1.5, -4.2) }, { z: KAMMER, q: quer(2.9, -1.5, -4.1) }, { z: ANGEL[2] + 1, q: quer(2.6, -2, -3.9) }]);
  // der Stoßboden: Hier sitzen die Zündstifte
  const stoss = b.teil(q, BRUENIERT, { group: 14 });
  b.strang(stoss, [{ z: 2.2, q: quer(2.95, 1.45, -1.6) }, { z: KAMMER - 0.1, q: quer(2.95, 1.45, -1.6) }]);
  for (const u of [-1, 1]) {
    b.strich(k, [u * 2.2, 1.9, 0.1], [u * 2.2, 1.6, 1.4], 2);
    // (eine Zierlinie, die nach vorn zu den Läufen führt)
    b.strich(stoss, [u * 1.5, 1.45, 2.6], [u * 1.5, 1.45, KAMMER - 0.4], 2);
    niete(b, b.teil(q, ROHSTAHL, { group: 14 }), [u * 2.95, -0.3, 5], [u, 0, 0], 0.6);
  }
  fratze(b, q);

  // ---- Die Hähne: seine Hörner
  for (const u of [-1, 1]) {
    const horn = b.teil(q, ROHSTAHL, { group: 15 });
    const g: [number, number, number, number][] = gespannt
      ? [[2.35, 1.1, 1.2, 0.72], [3.15, 2.3, 0.7, 0.62], [3.35, 3.6, -0.3, 0.46], [2.7, 4.7, -1.2, 0.1]]
      : [[2.35, 1.1, 1.2, 0.72], [3, 2.1, 2, 0.62], [2.8, 2.8, 3.3, 0.5], [1.9, 2.3, 4.6, 0.34]];
    for (let i = 0; i + 1 < g.length; i++) b.rohr(horn, [u * g[i][0], g[i][1], g[i][2]], [u * g[i + 1][0], g[i + 1][1], g[i + 1][2]], g[i][3], g[i + 1][3], 8);
    niete(b, b.teil(q, ROHSTAHL, { group: 15 }), [u * 2.6, 1, 0.5], [u * 0.4, 0.2, -1], 0.5);
  }

  // ---- Die Läufe, eine Schiene dazwischen
  const l = klapp(q, offen);
  const z1 = LANG - KAMMER;
  for (const u of [-1, 1]) {
    const lauf = b.teil(l, LAUF, { group: u < 0 ? 1040 : 2040 });
    b.rohr(lauf, [u * X, 0, 0], [u * X, 0, 4], DICK + 0.26, DICK + 0.18, 18);
    b.rohr(lauf, [u * X, 0, 4], [u * X, 0, z1], DICK + 0.1, DICK - 0.1, 18);
    b.strich(lauf, [u * X - DICK * 0.3, DICK, 4.4], [u * X - DICK * 0.3, DICK - 0.14, z1 - 0.4], 1);
    // abgesägt: vorn schaut das blanke Eisen heraus
    b.rohr(b.teil(l, ROHSTAHL, { group: u < 0 ? 1041 : 2041 }), [u * X, 0, z1], [u * X, 0, z1 + 0.5], DICK - 0.1, DICK - 0.06, 18);
    b.rohr(b.teil(l, DUNKEL, { group: u < 0 ? 1042 : 2042 }), [u * X, 0, -0.03], [u * X, 0, 0.1], DICK - 0.28, DICK - 0.28, 16);
  }
  const schiene = b.teil(l, BRUENIERT, { group: 3040 });
  b.strang(schiene, [{ z: 0.1, q: kasten(0.42, 0.4, DICK + 0.34, 0.1, 0.1) }, { z: z1, q: kasten(0.42, 0.4, DICK + 0.1, 0.1, 0.1) }]);
  const band = b.teil(l, NICKEL, { group: 3041 });
  b.strang(band, [{ z: z1 - 4, q: kasten(X + DICK + 0.3, -DICK - 0.25, DICK + 0.3, 1.2, 1.2) }, { z: z1 - 2.6, q: kasten(X + DICK + 0.3, -DICK - 0.25, DICK + 0.3, 1.2, 1.2) }]);
  // Korn: eine Perle, die leuchtet
  b.rohr(b.teil(l, ROHSTAHL, { group: 3042, tex: (s) => (s.nz < -0.2 || s.ny > 0.3 ? hex('#d6ee72') : undefined) }), [0, DICK + 0.66, z1 - 3.7], [0, DICK + 0.66, z1 - 2.9], 0.36, 0.36, 8);
  if (drin !== null) paar(b, l, [0, 0, -0.2 - drin], patrone);

  // ---- Vorderschaft: Holz, vorn eine Kappe aus Silber
  const v = b.teil(l, NUSS, { group: 3050 });
  const holz = (x: number, u: number): P2[] => [[-x, 0.1], [x, 0.1], [x, -1.6], [x * 0.62, u], [-x * 0.62, u], [-x, -1.6]];
  b.strang(v, [{ z: 4.6, q: holz(2.95, -3) }, { z: 6, q: holz(3.15, -3.4) }, { z: 15, q: holz(3.05, -3.2) }, { z: 16.4, q: holz(2.8, -2.4) }]);
  for (const x of [-1, 1]) for (let i = 0; i < 5; i++) b.strich(v, [x * 3.14, 0, 6.6 + i * 1.8], [x * 3.14, -1.6, 7.6 + i * 1.8], -3);
  b.strang(b.teil(l, NICKEL, { group: 3051 }), [{ z: 16.3, q: holz(2.95, -2.6) }, { z: 17.2, q: holz(2.8, -2.2) }]);

  // ---- Griff: abgesägt wie der Lauf, mit Leder umwickelt; Abzugsbügel
  const g = b.teil(q, NUSS, { group: 60 });
  b.platte(g, [[-1.2, -3.6], [3, -4], [0.8, -12.4], [-4.2, -11.6]], -1.6, 1.6);
  b.platte(b.teil(q, BRUENIERT, { group: 61 }), [[2, -7.2], [7.6, -7.2], [8, -6.6], [2, -6.6]], -0.5, 0.5);
  b.platte(b.teil(q, BRUENIERT, { group: 61 }), [[7.4, -6.9], [8, -6.6], [8.8, -4], [8.1, -4]], -0.5, 0.5);
  b.strang(b.teil(q, NICKEL, { group: 62 }), [{ z: -0.3, q: achteck(0.4, 1.95) }, { z: 2.6, q: achteck(0.5, 1.75) }]);
}
export const MUENDUNG: V3 = [0, 0, LANG + 1.5];
