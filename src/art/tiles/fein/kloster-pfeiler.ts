// Feine Kacheln des Klosterhofs, zweiter Teil: was steht – die Pfeiler der Kreuzgänge und des Hofs, die Bündelpfeiler der Kirche, Schrein,
// Grab und Bänke, dazu die beiden Runensteine in der Mauer. Ringe, Sockel und Nischen liegen, wo sie in den groben Kacheln liegen.
import { emi, hex, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { cell, cloud } from '../../deko/werkzeug';
import { DARK, STONE, WOOD } from '../common';
import { T } from '../ids';
import { ABBEY, EIS, GOLD, imBogen, moos, NACHT, PINK } from './kloster-mauern';
import { bruch, Meissel, rauschen, ZEICHEN } from './meissel';
import { FEIN, schein, type Fein } from './werk';

/** Stein der Bündelpfeiler, etwas heller als die Wand dahinter */
const BUENDEL = ramp('#15121f', '#282339', '#3f3854', '#5a5274', '#7d7499', '#aaa0c4');
const TUCH = ramp('#22061c', '#3d0c30', '#5e1445', '#84205c', '#ad3a78');
const BAND = ['#8a3f14', '#d0701e', '#ff9a2e', '#ffd48a'].map((c) => emi(c));
const GRUEN = ['#0f5a3c', '#1fa068', '#3dffa6', '#d4ffe8'].map((c) => emi(c));

/** Ein Rundstab: Höhe im Abstand u von seiner Mitte, Halbmesser r; daneben tief */
const stab = (u: number, r: number): number => (Math.abs(u) < r ? Math.sqrt(1 - (u / r) ** 2) * r : -1.8);

/** ... und sein Licht: links der Mitte am hellsten, nach rechts fällt er in den Schatten */
const rundung = (u: number, r: number): number => 1.1 - Math.abs(u / r + 0.24) * 2.1 - (u > r * 0.55 ? 0.5 : 0);

/** Verwitterter Schaft aus Stäben: Narben, ausgebrochene Stellen, hellere und dunklere Flecken */
function schaft(m: Meissel, seed: number, h: (x: number) => number, ton: (x: number) => number, lim = 0.8): void {
  const korn = rauschen(seed, 24, 20),
    gross = rauschen(seed + 1, 9, 6),
    fleck = rauschen(seed + 2, 7, 4);
  m.alle((x, y, i) => {
    m.h[i] = h(x) - (gross(x, y) > lim ? 1.7 : 0) - (korn(x, y) > 0.87 ? 1.1 : 0);
    m.ton[i] = ton(x) + (fleck(x, y) > 0.66 ? 0.5 : fleck(x, y) < 0.32 ? -0.5 : 0);
  });
  m.fahnen(seed + 3, -0.6, 0, 999, 0.3);
}

// ---------------------------------------------------------------- Pfeiler der Kreuzgänge

/** Vier Rundstäbe; 0 = mit Zierring und Sockel, 1 = mit dem Kapitell unter dem Gesims */
function pfeiler(oben: boolean): Pix {
  const m = new Meissel([STONE]);
  const rand = (x: number): number => rundung((((x % 16) + 16) % 16) - 8, 6.6) - (x < 4 || x > 60 ? 0.6 : 0);
  schaft(m, oben ? 8710 : 8700, (x) => 2.6 + stab((((x % 16) + 16) % 16) - 8, 6.6) * 0.82, rand);
  if (oben) {
    m.riss(24, 4, 1.5, 22, 8713);
    m.riss(55, 44, 1.7, 18, 8714);
    // Kapitell: Platte, darunter hängende Zungen, darunter ein Ring
    m.profil(32, [4.4, 6.6, 7.4, 7.2, 6.2], { ton: 0.7, seed: 51 });
    m.feld(0, 37, 64, 10, (x, y, i) => {
      const u = ((x + 64) % 8) - 4,
        v = y - 37;
      const d = 3.5 - Math.max(0, v - 4) * 0.62 - Math.abs(u);
      const fehlt = Math.floor(x / 8) === 5 && v > 3.4;
      if (d > 0 && !fehlt) (m.h[i] = 6.6 - v * 0.24 + Math.min(1, d) - (Math.abs(u) < 0.6 ? 0.9 : 0)), (m.ton[i] = 0.4 + (cell(Math.floor(x / 8), 2, 0, 8715) - 0.5));
      else if (v < 8) (m.h[i] = Math.min(m.h[i], 2)), (m.ton[i] -= 0.4);
    });
    return m.bild({ ref: 5.6, base: 2.6 });
  }
  m.riss(10, 34, 1.4, 18, 8703);
  m.riss(39, 2, 1.7, 20, 8704);
  m.profil(23, [3.4, 5.8, 7.2, 7.4, 6.6, 4.6, 1.8], { ton: 0.6, seed: 52 });
  // Sockel: Wulst, Kehle, Platte; eine Ecke ist abgeschlagen
  m.profil(50, [4, 6.6, 7.2, 6.4, 4.4, 5.8, 7.8, 8, 8, 8, 8, 7.6, 5.4, 2], { ton: 0.5, seed: 53, rau: 1.1 });
  m.feld(0, 55, 64, 8, (x, y, i) => {
    if (Math.abs(((x + 64) % 32) - 31) < 0.8) m.h[i] -= 2.6;
    if (Math.hypot(x - 23, y - 55) < 4.4 + (cloud(x / 2, y / 2, 0, 8705) - 0.5) * 3) (m.h[i] -= 3), (m.ton[i] -= 0.5);
  });
  return moos(m, m.bild({ ref: 5.6, base: 2.6 }), 8706, 0.06, 46);
}

/** Die dicken Pfeiler im Hof: 0 = unten, mit Sockel und Moos, 1 = oben, darum läuft ein Reif aus Licht */
function hofpfeiler(oben: boolean): Pix {
  const m = new Meissel([DARK]).quader(Meissel.verband(32, 32), oben ? 8721 : 8720, { rau: 1.1, platten: 6, scharten: 2 }).fahnen(8722, -0.6, 0, 999, 0.32);
  if (oben) {
    m.riss(20, 34, 1.3, 24, 8723);
    m.riss(50, 4, 1.8, 18, 8724);
    // der Reif: zwei eiserne Leisten, dazwischen Schlitz an Schlitz das Licht
    m.profil(24, [3.6, 5.2, 4.6, 1], { ton: -0.2, seed: 54 });
    m.profil(31, [1, 4.4, 5.2, 3.4, 1.4], { ton: -0.4, seed: 55 });
    m.feld(0, 28, 64, 3, (x, y, i) => {
      const u = ((x + 64) % 8) - 4;
      if (Math.abs(u) > 3) return void ((m.h[i] = 4.6), (m.ton[i] = 0.2));
      m.h[i] = 0.4;
      m.fest[i] = BAND[clamp(Math.floor(2.7 - Math.abs(u) * 0.42 - (y < 29 ? 0.7 : 0) + (cloud(x / 3, 0, 0, 8725) - 0.4)), 0, 3)];
    });
    const o = m.bild({ base: 1.55 });
    schein(o, 32, 29.5, 44, [1.2, 1, 0.8], (_x, y) => Math.abs(y - 29.5) < 7);
    return o;
  }
  m.riss(12, 4, 1.5, 26, 8726);
  m.riss(44, 16, 1.2, 26, 8727);
  m.profil(47, [4, 5.8, 6.4, 6, 4.8, 5.4, 5.8, 5.8, 5.8, 5.8, 5.8, 5.8, 5.8, 5.4, 4.2, 1.4], { ton: 0.6, seed: 56, rau: 1.2 });
  m.feld(0, 52, 64, 11, (x, y, i) => {
    if (Math.abs(((x + 64) % 32) - 15) < 0.8) m.h[i] -= 2.6;
    if (Math.hypot(x - 50, y - 52) < 4.8 + (cloud(x / 2, y / 2, 0, 8728) - 0.5) * 3) (m.h[i] -= 2.6), (m.ton[i] -= 0.5);
  });
  return moos(m, m.bild({ base: 1.75 }), 8729, 0.1, 34);
}

// ---------------------------------------------------------------- Bündelpfeiler der Kirche

/** Bündel aus dicken und dünnen Diensten: 0 = Fuß mit drei Ringen, 1 = Schaft mit goldenem Schaftring, 2 = Kapitell mit Blattkranz (untere Hälfte) */
function buendel(teil: number): Pix {
  const m = new Meissel([BUENDEL, GOLD]);
  // je 32 Punkte ein dünner Dienst (Mitte 6) und ein dicker (Mitte 20)
  const h = (x: number): number => {
    const u = ((x % 32) + 32) % 32;
    return 1.6 + Math.max(stab(u - 6.4, 4.6), stab(u - 19.6, 7.4), stab(u - 30.4, 1.8) - 1);
  };
  const ton = (x: number): number => {
    const u = ((x % 32) + 32) % 32;
    return u < 11 ? rundung(u - 6.4, 4.6) - 0.2 : u < 27 ? rundung(u - 19.6, 7.4) + 0.4 : -1;
  };
  schaft(m, 8740 + teil * 10, h, ton, 0.82);
  const gold = (y: number, H: number[], seed: number): void => {
    m.profil(y, H, { stoff: 1, ton: 0.2, seed });
    // gewunden wie ein Seil
    m.feld(0, y + 1, 64, H.length - 2, (x, yy, i) => void (((x + yy * 1.4 + 64) % 4) < 1.2 && (m.h[i] -= 1.7)));
    m.feld(0, y, 64, H.length, (x, _y, i) => void (((x + 64) % 32) > 25 && (m.ton[i] -= 1)));
  };
  if (teil === 1) {
    m.riss(20, 38, 1.5, 20, 8751);
    m.riss(52, 4, 1.7, 20, 8752);
    gold(27, [4, 7.2, 8.4, 8.6, 7.8, 5.6, 2], 57);
    return m.bild({ ref: 6, base: 2.7 });
  }
  if (teil === 0) {
    m.riss(18, 4, 1.6, 26, 8741);
    m.riss(55, 14, 1.4, 20, 8742);
    m.profil(40, [4.6, 7.4, 8.2, 8, 6, 3], { ton: 0.6, seed: 58 });
    m.profil(46, [5.4, 8, 9, 9.2, 8.8, 7.6, 5, 3], { ton: 0.5, seed: 59 });
    m.profil(54, [6.4, 9, 9.8, 9.8, 9.8, 9.8, 9.8, 9.4, 7, 3], { ton: 0.3, seed: 60, rau: 1.1 });
    m.feld(0, 55, 64, 8, (x, y, i) => {
      if (Math.abs(((x + 64) % 32) - 31) < 0.8) m.h[i] -= 2.8;
      if (Math.hypot(x - 40, y - 54) < 4.4 + (cloud(x / 2, y / 2, 0, 8743) - 0.5) * 3) (m.h[i] -= 3), (m.ton[i] -= 0.4);
    });
    return m.bild({ ref: 6.4, base: 2.7 });
  }
  // ---- Kapitell: aus dem unteren Reif wachsen Blätter, ihre Spitzen rollen sich nach vorn
  m.feld(0, 40, 64, 17, (x, y, i) => {
    const n = Math.floor((x + 64) / 16),
      u = ((x + 64) % 16) - 8,
      v = (56.5 - y) / 17;
    const w = 2.8 + 4.6 * Math.sin(Math.min(1, v * 1.1) * 1.75) - (v > 0.8 ? (v - 0.8) * 14 : 0) + Math.sin(v * 17) * 0.5;
    const U = Math.abs(Math.abs(u) - 8),
      hinten = 2 + 4.4 * Math.sin(v * 1.5);
    m.stoff[i] = 0;
    m.ton[i] = 0.2 + (cell(n, 0, 0, 8761) - 0.5) * 0.8 - (u > 3 ? 0.5 : 0) + (v > 0.7 ? 0.6 : 0);
    if (Math.abs(u) < w) {
      // Mittelrippe erhaben, von ihr laufen Adern hinaus; oben die Rolle
      const rolle = v > 0.78 ? 1.8 : 0;
      m.h[i] = 5 + v * 2.4 + rolle - (Math.abs(u) / w) ** 2 * 1.8 + (Math.abs(u) < 0.9 ? 1 : 0) - (Math.abs(((Math.abs(u) * 0.8 + v * 17 + 40) % 6) - 3) < 0.6 && Math.abs(u) > 1.4 && v < 0.74 ? 1 : 0);
    } else if (U < hinten && v < 0.86) (m.h[i] = 3.2 + v * 2 - (U / hinten) ** 2 * 1.4), (m.ton[i] -= 0.5);
    else (m.h[i] = 0.2), (m.ton[i] = -1);
  });
  gold(32, [3.4, 7, 8.4, 8.8, 8.4, 7, 4.4, 1], 61);
  gold(56, [4, 7.2, 8.4, 8.6, 8, 6.6, 4, 1.6], 62);
  return m.bild({ ref: 6, base: 2.6 });
}

// ---------------------------------------------------------------- Schrein und Grab

/** Schrein vor dem Chor (untere Hälfte): goldene Leisten, zwei Tafeln mit eisblau glimmenden Zeichen */
function schrein(): Pix {
  const m = new Meissel([ABBEY, GOLD]).quader(Meissel.verband(64, 32), 8771, { rau: 0.8 });
  const flach = bruch(8772, 8);
  m.feld(0, 36, 64, 24, (x, y, i) => {
    m.fuge[i] = 0;
    m.h[i] = 3.4 + flach(x, y) * 0.2;
    m.ton[i] = (cloud(x / 7, y / 7, 0, 8773) - 0.5) * 1.1 - 0.4;
    for (const x0 of [7, 39]) {
      const d = Math.min(x - x0, x0 + 20 - x, y - 37, 60 - y);
      if (d > 0) (m.h[i] = d < 1.6 ? 4.2 : d < 2.6 ? 1.8 : 0.7 + flach(x, y) * 0.12), (m.ton[i] = d < 1.6 ? -0.7 : -0.5);
    }
  });
  m.riss(32, 38, 1.5, 18, 8774);
  m.profil(32, [4.8, 6, 5.6, 3.2, 0.8], { stoff: 1, ton: 0.4, seed: 63 });
  m.profil(60, [3.6, 5.2, 3.8, 1], { stoff: 1, ton: -0.4, seed: 64 });
  m.zeichen(10.2, 39.2, ZEICHEN[0], 2, EIS, { r: 1.2, hof: 1 });
  m.zeichen(42.2, 39.2, ZEICHEN[1], 2, EIS, { r: 1.2, hof: 1 });
  return m.bild({ ref: 3.4, base: 2.3 });
}

/** Oben auf dem Schrein: ein Altartuch, gewebt, fleckig, an einer Stelle durchgescheuert; am Rand der Stein */
function schreintuch(): Pix {
  const m = new Meissel([ABBEY, TUCH, GOLD]);
  const flach = bruch(8781, 7),
    falte = rauschen(8782, 5, 4),
    fleck = rauschen(8783, 5);
  m.alle((x, y, i) => {
    const rand = Math.abs(y - 32) - 21.4 + (cloud(x / 4, y > 32 ? 1 : 2, 0, 8784) - 0.5) * 1.2;
    if (rand > 0) {
      m.h[i] = 1.6 + flach(x, y) * 0.3 - (Math.min(x, 64 - x) < 0.8 ? 1.4 : 0);
      m.ton[i] = 0.9;
      // Fransen
      if (rand < 3 && x % 3 < 1.4) (m.stoff[i] = 2), (m.h[i] = 2.8), (m.ton[i] = -0.2);
      return;
    }
    const saum = rand > -3;
    m.stoff[i] = saum ? 2 : 1;
    const ziehen = (falte(x, y) - 0.5) * 3;
    m.h[i] = 3.2 + ziehen + ((Math.floor(x) + Math.floor(y)) % 4 === 0 ? 0.2 : 0) + (saum && (x + y) % 4 < 1.4 ? -0.8 : 0);
    m.ton[i] = saum ? 0.2 : ((Math.floor(x) + Math.floor(y)) % 4 < 2 ? 0.25 : -0.55) + (falte(x, y) - 0.5) * 1.6 - Math.max(0, fleck(x, y) - 0.55) * 3.4;
    // ein Loch, vom Wachs gebrannt
    if (Math.hypot(x - 45, (y - 37) * 1.2) < 3.8 + (cloud(x / 2, y / 2, 0, 8785) - 0.5) * 3) (m.stoff[i] = 0), (m.h[i] = 1.2), (m.ton[i] = -0.6);
  });
  return m.bild({ ref: 3, base: 2.4, k: 0.9 });
}

/** Hochgrab (untere Hälfte): drei kleine Nischen, in jeder ein Schädel vor grünem Licht */
function grab(): Pix {
  const m = new Meissel([STONE]).quader(Meissel.verband(32, 32), 8791, { rau: 1, scharten: 2 });
  const korn = rauschen(8792, 24);
  const loch = new Uint8Array(FEIN * FEIN);
  const CX = [11, 32, 53];
  m.feld(0, 37, 64, 23, (x, y, i) => {
    m.fuge[i] = 0;
    m.h[i] = 3.2 - (korn(x, y) > 0.86 ? 1.1 : 0);
    m.ton[i] = (cloud(x / 7, y / 8, 0, 8793) - 0.5) * 1.4;
    if (y > 59) return;
    for (const cx of CX) {
      const d = imBogen(x, y, cx, 8, 47);
      if (d <= 0) continue;
      if (d < 2.4) (m.h[i] = d < 1.4 ? 5.4 : 3), (m.ton[i] = 0.5);
      else (m.h[i] = -2.6), (loch[i] = 1);
    }
  });
  m.riss(21, 38, 1.4, 20, 8794);
  m.riss(43, 40, 1.8, 18, 8795);
  m.profil(32, [4.8, 6, 5.8, 4.6, 2, 0.6], { ton: 0.6, seed: 65 });
  m.profil(59, [4.2, 5.4, 4.6, 2.6, 0.6], { ton: 0.5, seed: 66 });
  const o = moos(m, m.bild({ ref: 3.4, base: 2.4 }), 8796, 0.12, 44);
  const BEIN = ['#2a2430', '#5c5560', '#9c927c', '#d8ceb0'].map(hex);
  for (let y = 36; y < 59; y++) for (let x = 0; x < FEIN; x++) {
    if (!loch[y * FEIN + x]) continue;
    const cx = CX.reduce((a, b) => (Math.abs(b - x - 0.5) < Math.abs(a - x - 0.5) ? b : a)),
      u = x + 0.5 - cx,
      v = y + 0.5 - 52;
    // hinter dem Schädel steht das Licht, unten dichter
    const nebel = 1 - Math.hypot(u * 1.1, (v - 1) * 0.72) / 7.6 + (cloud(x / 2, y / 3, 0, 8797) - 0.5) * 0.7;
    o.set(x, y, nebel > 0.62 ? GRUEN[1] : nebel > 0.3 ? GRUEN[0] : NACHT);
    const kopf = Math.min(1 - Math.hypot(u / 3.9, (v - 0.4) / 3.6), 99),
      kiefer = Math.abs(u) < 2.4 && v > 2.4 && v < 6 ? 0.3 : -1;
    if (kopf > 0 || kiefer > 0) {
      let c: Col = BEIN[clamp(Math.floor(2.7 - u * 0.24 - v * 0.24 - (kopf > 0 && kopf < 0.2 ? 0.8 : 0)), 0, 3)];
      if (Math.hypot(Math.abs(u) - 1.6, v - 0.9) < 1.15) c = GRUEN[2];
      else if (Math.abs(u) < 0.6 && v > 2 && v < 3.4) c = BEIN[0];
      else if (v > 4 && Math.floor(x) % 2 === 0) c = BEIN[0];
      o.set(x, y, c);
    }
  }
  for (const cx of CX) schein(o, cx, 52, 13, [0.84, 1.3, 1.02]);
  return o;
}

// ---------------------------------------------------------------- Bänke

/** Holz: Maserung längs (quer = waagrecht), Äste, Risse; gibt [Höhe, Ton] */
export function maserung(seed: number, quer: boolean): (x: number, y: number) => [number, number] {
  const fein = quer ? rauschen(seed, 5, 32) : rauschen(seed, 32, 5),
    breit = quer ? rauschen(seed + 1, 3, 14) : rauschen(seed + 1, 14, 3);
  return (x, y) => {
    const f = fein(x, y),
      b = breit(x, y);
    return [(f < 0.26 ? -1.1 : f > 0.72 ? 0.35 : 0) + (b - 0.5) * 0.6, (b - 0.5) * 2.2 + (f < 0.3 ? -0.5 : 0)];
  };
}

/** Kirchenbank: Wange von vorn mit zwei Füllungen, darin je ein Kreuz (untere Hälfte) */
function bank(): Pix {
  const m = new Meissel([WOOD]);
  const lang = maserung(8801, false),
    quer = maserung(8803, true);
  m.alle((x, y, i) => {
    const u = ((x + 64) % 32) - 15.5,
      a = Math.abs(u);
    const [h, t] = a > 11 ? lang(x, y) : quer(x, y);
    let H = 4 + h,
      K = t * 0.6 + (a > 11 ? 0.3 : 0);
    if (y > 40 && y < 58 && a < 11) {
      const d = Math.min(11 - a, y - 40, 58 - y);
      // Füllung: schräge Kante, Grund, darauf das Kreuz, an einem ist ein Arm abgebrochen
      const [hl, tl] = lang(x, y);
      H = d < 2.4 ? 1 + (2.4 - d) : 0.8 + hl;
      K = tl * 0.6 - 0.8;
      const kreuz = (a < 1.7 && y > 42 && y < 57) || (Math.abs(y - 48) < 1.5 && a < 6 && !(x > 48 && x < 54));
      if (kreuz) (H = 3.4 + h * 0.6), (K = 0.7);
    }
    if (Math.abs(a - 11) < 0.7) H -= 1.4;
    // Holznägel
    if (Math.hypot(a - 13.2, y - 43) < 1.2 || Math.hypot(a - 13.2, y - 55) < 1.2) (H -= 1), (K -= 0.8);
    m.h[i] = H;
    m.ton[i] = K;
  });
  m.profil(32, [4.8, 6, 5.8, 4.4, 1.4, 0.4], { ton: 0.6, seed: 67 });
  m.profil(60, [4, 4.6, 3, 0.4], { ton: -0.2, seed: 68 });
  m.riss(4, 44, 1.6, 14, 8805, { ast: 0 });
  return m.bild({ ref: 3.8, base: 2.4 });
}

/** Bank von oben: Lehne, Sitz aus Brettern mit Kerben von Fingernägeln, vorn die Kante */
function banksitz(): Pix {
  const m = new Meissel([WOOD]);
  const quer = maserung(8811, true);
  m.alle((x, y, i) => {
    const [h, t] = quer(x, y);
    let H = 3,
      K = t * 0.7;
    if (y < 10) (H = [4.6, 6, 6.2, 6, 5.8, 5.6, 5, 3.4, 1, 0][Math.floor(y)]), (K += 0.7);
    else if (y > 58) (H = [4.4, 4.6, 4.2, 3, 1.4, 0.4][Math.floor(y - 58)]), (K += 0.5);
    else {
      const v = (y - 10) % 16;
      H = v > 14.6 ? 0.4 : v < 1 || v > 13.6 ? 2.4 : 3;
      K += (cell(Math.floor((y - 10) / 16), 1, 0, 8812) - 0.5) * 1.4;
    }
    m.h[i] = H + h;
    m.ton[i] = K;
  });
  // vier Kratzer nebeneinander
  for (const [x, y] of [[20, 34], [23, 32.5], [26, 32.5], [29, 34]]) m.kerbe(x, y, x + 2.4, y + 11, 0.7, -1.9);
  m.riss(38, 20, 0.05, 20, 8813, { ast: 0, krumm: 0.1 });
  return m.bild({ ref: 3.4, base: 2.5 });
}

// ---------------------------------------------------------------- Runensteine

/** Mauer mit einer vertieften Platte, darin leuchtet ein Zeichen */
function runenstein(seed: number, n: number, F: Col[]): Pix {
  const m = new Meissel([STONE, DARK]).quader(Meissel.verband(32, 16), seed, { rau: 1.15, wackel: 2.6, scharten: 1.5 }).fahnen(seed + 1, -0.6, 0, 999, 0.3);
  const flach = bruch(seed + 2, 8),
    korn = rauschen(seed + 3, 22);
  m.feld(17, 13, 30, 38, (x, y, i) => {
    const d = Math.min(x - 17, 47 - x, y - 13, 51 - y);
    if (d <= 0) return;
    m.fuge[i] = 0;
    m.stoff[i] = d < 3 ? 0 : 1;
    const ab = korn(x * 0.5, y * 0.5) > 0.62;
    m.h[i] = d < 3 ? (ab ? 1.4 : [3.2, 3.6, 2.4][Math.floor(d)]) : d < 4 ? 0.2 : 0.9 + flach(x, y) * 0.24 - (korn(x, y) > 0.86 ? 1 : 0);
    m.ton[i] = d < 3 ? (ab ? -0.8 : x < 20 || y < 16 ? -0.9 : 0.1) : -0.3;
  });
  m.riss(20, 30, -0.5, 12, seed + 4, { tief: 1.8 });
  m.riss(50, 22, 1.6, 26, seed + 5);
  m.zeichen(24.6, 22.4, ZEICHEN[n], 2.1, F, { r: 1.35, hof: 1.4 });
  const o = m.bild({ base: 1.95 });
  schein(o, 32, 32, 20, F === EIS ? [0.86, 1.08, 1.18] : [1.18, 0.9, 1.16]);
  return moos(m, o, seed + 6, 0.06, 40);
}

export const klosterPfeiler: Fein = {
  [T.PILLAR]: () => pfeiler(false),
  [T.PILLAR_TOP]: () => pfeiler(true),
  [T.BIGPILLAR]: () => hofpfeiler(false),
  [T.BIGPILLAR2]: () => hofpfeiler(true),
  [T.KH_COL]: () => buendel(0),
  [T.KH_SHAFT]: () => buendel(1),
  [T.KH_CAPITAL]: () => buendel(2),
  [T.KH_SHRINE]: schrein,
  [T.KH_SHRINETOP]: schreintuch,
  [T.KH_GRAVE]: grab,
  [T.KH_PEW]: bank,
  [T.KH_PEWTOP]: banksitz,
  [T.RUNE_C]: () => runenstein(8821, 0, EIS),
  [T.RUNE_M]: () => runenstein(8831, 1, PINK),
};
