// Feine Kacheln der Gruft, aus der das Beinhaus und die Finstergänge der Nebelklamm gebaut sind: grünfauler Stein, ein Gewölbe auf Rippen aus
// Wirbeln, die Führungen und Schwellen der Fallgitter, Särge aus Stein. Schädel- und Knochenwände: gebein.ts.
import { Pix, ramp } from '../../../gfx/pix';
import { cell, cloud } from '../../deko/werkzeug';
import { BONE, CRYPT, IRON } from '../common';
import { T } from '../ids';
import { GEIST, quaderwand } from './klamm-mauern';
import { FLIESE } from './klamm-boeden';
import { belag } from './kloster-boeden';
import { gewoelbe } from './krypta-boeden';
import { sarg, sargdeckel } from './krypta-pfeiler';
import { bruch, Meissel, rauschen } from './meissel';
import type { Fein } from './werk';

const ROST = ramp('#0e0706', '#1d0e0a', '#331a12', '#4d291b', '#693c28');

/** Der Stein des Sturzes über einem Fallgitter, eine Kachel breit: oben ein Quader, darunter zwischen zwei Leisten aus Bein das Band für den
 *  Fries. Was darin liegt, setzt gebein.ts davor */
export function friesstein(seed: number): Pix {
  const m = new Meissel([CRYPT, BONE]).quader([{ x: 0, y: 0, w: 64, h: 32 }], seed, { rau: 0.85, platten: 5, scharten: 1.6 }).fahnen(10401, -0.6, 0, 32, 0.3);
  const korn = rauschen(10402, 24),
    flach = bruch(10403, 9),
    fleck = rauschen(10404, 7);
  m.riss(16 + (seed % 3) * 14, 4, 1.4, 24, seed + 1);
  m.feld(0, 32, 64, 32, (x, y, i) => {
    m.fuge[i] = 0;
    m.h[i] = 0.7 + flach(x, y) * 0.16 - (korn(x, y) > 0.86 ? 0.8 : 0) - ((x + y) % 9 < 1.2 && fleck(x, y) > 0.45 ? 0.8 : 0);
    m.ton[i] = -0.4 + (fleck(x, y) - 0.5) * 1.4;
  });
  // die Leisten: lange Knochen, Ende an Ende
  for (const y0 of [33, 57]) m.feld(0, y0, 64, 6, (x, y, i) => {
    const u = Math.min(x % 32, 32 - (x % 32)),
      dick = u < 4 ? 2.9 - Math.abs(u - 2) * 0.3 : 2.1,
      d = Math.abs(y - y0 - 2.8) / dick;
    if (d > 1) return void (m.h[i] = 0.2);
    m.stoff[i] = 1;
    m.h[i] = u < 0.7 ? 0.6 : 3 + Math.sqrt(1 - d * d) * dick - (korn(x, y) > 0.84 ? 1 : 0);
    m.ton[i] = (fleck(x + 9, y) - 0.5) * 1.8 - (cloud(x / 3, y / 2, 0, seed) > 0.72 ? 1 : 0);
  });
  return m.bild({ base: 2.1, ref: 3.2 });
}

/** Laibung eines Fallgitters: in der Mitte die Führung, vom Eisen blank geschliffen; alle halbe Elle hält ein Band die Kante */
function laibung(): Pix {
  const m = new Meissel([CRYPT, IRON, ROST]).quader(Meissel.verband(64, 32), 10411, { rau: 0.85, platten: 5, scharten: 1.4 }).fahnen(10412, -0.6, 0, 999, 0.3);
  const korn = rauschen(10413, 24),
    rost = rauschen(10414, 10);
  m.alle((x, y, i) => {
    const u = Math.abs(x - 32),
      zack = (korn(x, y) - 0.5) * 1.1;
    if (u > 7.4) return;
    m.fuge[i] = 0;
    if (u > 5 + zack) (m.h[i] = 4.8 - (korn(x, y) > 0.8 ? 1.4 : 0)), (m.ton[i] = 0.6);
    else {
      // die Rinne; auf dem Grund laufen Riefen, wo die Dornen schleifen
      m.h[i] = u > 3.4 ? 1 : -1.6 + (Math.abs(u - 1.6) < 0.7 ? 0.9 : 0);
      m.ton[i] = u > 3.4 ? -0.4 : cloud(x / 1.2, y / 10, 0, 10415) > 0.56 ? 0.6 : -0.4;
    }
  });
  for (const cy of [7, 23, 39, 55]) for (const s of [-1, 1]) m.feld(32 + (s < 0 ? -14 : 5), cy - 3, 9, 6, (x, y, i) => {
    const e = Math.min(x - (s < 0 ? 18 : 37), (s < 0 ? 27 : 46) - x, y - cy + 3, cy + 3 - y),
      b = Math.hypot(x - 32 - s * 10.6, y - cy);
    m.fuge[i] = 0;
    m.stoff[i] = rost(x, y) * 0.6 + korn(y, x) * 0.4 > 0.52 ? 2 : 1;
    m.h[i] = 5.2 + Math.min(1, e) * 0.8 + (b < 1.5 ? 1.8 : 0);
    m.ton[i] = b < 1.5 ? 0.8 : 0.2;
  });
  // unter jedem Band läuft der Rost
  m.alle((x, y, i) => {
    const v = (((y - 10) % 16) + 16) % 16,
      u = Math.abs(Math.abs(x - 32) - 10);
    if (u < 4 && v < 11 && m.stoff[i] === 0 && cloud(x / 1.2, Math.floor((y - 10) / 16), 0, 10416) > 0.5 + v * 0.03) (m.stoff[i] = 2), (m.ton[i] = -0.6);
  });
  m.riss(12, 36, 1.2, 22, 10417);
  m.riss(52, 6, 1.9, 20, 10418);
  return m.bild({ base: 2.05 });
}

/** Schwelle: Bodenplatten, darin die eiserne Schiene mit den Löchern für die Dornen; quer = sie läuft von links nach rechts */
function schwelle(quer: boolean): Pix {
  const p = belag(2, FLIESE, 10421, { base: 2.05, risse: 2 });
  const m = new Meissel([IRON, ROST]);
  const korn = rauschen(10422, 24),
    rost = rauschen(10423, 9);
  m.alle((x, y, i) => {
    const [l, q] = quer ? [x, y - 32] : [y, x - 32],
      v = Math.abs(q);
    const L = l % 16,
      loch = Math.hypot(L - 8, q) < 2.9;
    const niete = Math.hypot(L < 8 ? L : L - 16, v - 4.6);
    m.stoff[i] = rost(x, y) * 0.65 + korn(x, y) * 0.35 > 0.55 ? 1 : 0;
    // zwei Schienen, dazwischen die Nut
    m.h[i] = v > 7 ? 0 : v > 2.4 ? 4.4 - Math.abs(v - 4.8) * 0.5 + (niete < 1.6 ? 1.5 : 0) : 1.2;
    m.ton[i] = v > 2.4 ? 0.4 : -0.6;
    if (loch) (m.h[i] = -3), (m.ton[i] = -1);
    // die Dornen haben ihr Loch ausgeschlagen
    else if (Math.hypot(L - 8, q) < 4.2) (m.h[i] = 2.4), (m.ton[i] = 0.4);
    if (korn(x, y) > 0.86) m.h[i] -= 0.8;
  });
  const e = m.bild({ base: 2.4, ref: 3.2 });
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const v = Math.abs((quer ? y : x) + 0.5 - 32) + (cell(quer ? x >> 2 : 0, quer ? 0 : y >> 2, 0, 10424) > 0.8 ? 1 : 0),
      i = (y * 64 + x) * 4;
    if (v < 7) p.d.set(e.d.subarray(i, i + 4), i);
    // neben der Schiene steht Schmutz
    else if (v < 9.4) for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * (v < 8.2 ? 0.4 : 0.7));
  }
  return p;
}

export const gruft: Fein = {
  [T.OSS_STONE]: () => quaderwand(10431, CRYPT, 1.9, { risse: 2 }),
  [T.OSS_VAULT]: () => gewoelbe(CRYPT, BONE, 10441, true),
  [T.OSS_JAMB]: laibung,
  [T.OSS_SILL_H]: () => schwelle(true),
  [T.OSS_SILL_V]: () => schwelle(false),
  [T.OSS_BOX]: () => sarg(10451, CRYPT, CRYPT, GEIST),
  [T.OSS_BOXTOP]: () => sargdeckel(10461, CRYPT, GEIST),
  [T.KL_TOMB]: () => sarg(10471, CRYPT, CRYPT, GEIST),
  [T.KL_TOMB_TOP]: () => sargdeckel(10481, CRYPT, GEIST),
};
