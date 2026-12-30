// Türme und Gerät des Klosters in voller Feinheit: Schieferhelm, Fialen und Giebelkreuz, die Glocke hinter ihrer Schallöffnung, der Brunnen,
// das Lesepult, die Banner des Ordens, das versiegelte Tor – und die Laterne, die auch in der Nebelklamm hängt.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { GLASS, GOLD, IRON, LEAF, OUT, STONE, WOOD } from '../kloster';
import { inArch } from '../tiles/common';
import { bruch, Meissel, rauschen, type Strich } from '../tiles/fein/meissel';
import { fassung, scherbe } from './kloster-glas';
import { abstand, ausschneiden } from './masswerk';
import { Bildwerk, cell, cloud, ID, plate, stone, TAU, zig, type Deko } from './werkzeug';

const SLATE = ramp('#0a0b14', '#141725', '#1f2438', '#2d344e', '#404a69', '#5b6688');
const CLOTH = ramp('#22061c', '#3d0c30', '#6a174d', '#97266a', '#c54088');
const FADEN = ramp('#4a3f52', '#7e7282', '#b8abae', '#e2d8cc');
const SEITE = ramp('#2e2620', '#5c4d3a', '#8c7a58', '#b8a67c', '#d8c79c', '#f0e6c4');
const BRONZE = ramp('#0d0910', '#1e1415', '#35241a', '#533822', '#7a5630', '#a57c42', '#d2ac66');
const PATINA = ramp('#0a1416', '#13272a', '#1f403f', '#33605a', '#54897c');

// ---------------------------------------------------------------- Turmhelm

/** Turmhelm: achteckig, Schiefer für Schiefer gedeckt, wo der Sturm nichts herausgerissen hat; zwei erleuchtete Gauben, obenauf Kugel und Kreuz */
function turmhelm(): Pix {
  const W = 244,
    H = 344,
    C = W / 2,
    TOP = 52;
  const halb = (y: number): number => {
    const t = (y - TOP) / (H - TOP);
    return y < TOP ? 0 : (2 + t * 47 + Math.max(0, t - 0.86) ** 2 * 540) * 2;
  };
  const m = new Meissel([SLATE, STONE, GOLD], W, H);
  const drin = new Uint8Array(W * H);
  m.alle((x, y, i) => {
    const w = halb(y),
      s = (x - C) / w;
    if (Math.abs(s) >= 1) return;
    drin[i] = 1;
    // drei Dachflächen; auf jeder laufen die Reihen zu den Graten hin ein wenig bergab
    const f = s < -0.42 ? 0 : s < 0.42 ? 1 : 2,
      mitte = f === 1 ? 0 : f === 0 ? -0.71 : 0.71,
      hang = f === 1 ? Math.abs(s) * 3 : Math.abs(s - mitte) * 5;
    const Y = y - hang,
      r = Math.floor(Y / 8.4),
      v = Y / 8.4 - r,
      u = (x + (r & 1 ? 5.5 : 0) + cell(r, 1, 0, 571) * 4) / 11,
      n = Math.floor(u),
      q = u - n - 0.5;
    const tn = cell(n, r, f, 572);
    let h = 1.4 + v * 2.4,
      t = [0.1, 0.8, -1.1][f] + (cell(n, r, f, 573) - 0.5) * 1.5;
    // unten rund geschlagen, dazwischen ein Spalt
    if (v > 1 - Math.max(0, Math.abs(q) - 0.18) * 1.1 || Math.abs(q) > 0.465) h = 0.6;
    // herausgerissen: darunter die Latte und Nacht
    if (tn > 0.968) {
      h = v > 0.3 && v < 0.62 ? 1.4 : -0.8;
      t -= 1.4;
    } else if (tn > 0.93) h += (q + 0.5) * 1.8 - 0.6;
    if (cloud(x / 7, y / 30, 0, 574) > 0.66) t -= 0.6;
    // Grate aus Blei
    const g = Math.min(Math.abs(Math.abs(s) - 0.42) * w, w - Math.abs(x - C) - 0.4);
    if (g < 3) {
      h = 3.4 + Math.sqrt(9 - g * g) * 0.8 - (y % 22 < 1.2 ? 1.4 : 0);
      t = s > 0.6 ? -0.8 : 0.9;
    }
    m.h[i] = h;
    m.ton[i] = t;
  });
  m.profil(H - 11, [2.4, 4.4, 5.6, 5.8, 5.2, 3, 2, 3.4, 3.6, 2.6, 0.8], { stoff: 1, seed: 575 });
  // ---- Gauben: ein kleiner Giebel, darunter ein Spitzbogenfenster, hinter dem Licht steht
  const glas = new Map<number, Col>();
  for (const [gy, r] of [[236, 18], [148, 12]]) {
    m.feld(C - r * 1.6, gy - r * 2.3, r * 3.2, r * 4, (x, y, i) => {
      const X = Math.abs(x - C),
        d = y - (gy - r * 2.1),
        dach = d * ((r * 1.42) / (r * 1.75)) - X;
      const im = (weg: number): boolean => inArch(x, y, C, r * 0.62 - weg, gy + r * 0.05) && y < gy + r * 1.2;
      if (dach > 0 && y < gy - r * 0.35) {
        drin[i] = 1;
        m.stoff[i] = 0;
        m.h[i] = dach < 3.4 ? 5 + Math.sin((dach / 3.4) * Math.PI) * 1.6 : 2;
        m.ton[i] = dach < 3.4 ? 1.4 : -1;
      }
      if (y > gy - r * 0.5 && X < r && y < gy + r * 1.42) {
        drin[i] = 1;
        m.stoff[i] = 1;
        m.ton[i] = (cloud(x / 4, y / 5, 0, 576) - 0.5) * 1.4 - (x > C + r * 0.7 ? 0.8 : 0);
        m.h[i] = X > r - 2 ? 4.4 : y > gy + r * 1.24 ? 5.6 : Math.floor((y + 4) / 7) !== Math.floor((y + 3) / 7) ? 2 : 3.2;
      }
      if (im(-2.2) && dach > 2) {
        m.stoff[i] = 1;
        m.ton[i] = 0.6;
        m.h[i] = 4.8;
      }
      if (im(0)) {
        m.h[i] = 0.5;
        const g = r > 15 ? 9 : 7.4,
          u = (x - C + y) / g,
          v = (x - C - y + 405) / g;
        const an = Math.min(u - Math.floor(u), 1 - u + Math.floor(u), v - Math.floor(v), 1 - v + Math.floor(v)) * g * 0.71 + 0.35;
        glas.set(i, scherbe(x, y, GLASS.v, 1.9 + ((y - gy + r) / r) * 0.8, X < 0.6 ? 0 : an, Math.floor(u) * 13 + Math.floor(v) * 7 + r, true));
      }
    });
  }
  // ---- Kugel und Kreuz: vergoldet, vom Regen streifig
  m.feld(C - 20, 2, 40, 62, (x, y, i) => {
    const X = Math.abs(x - C),
      r = Math.hypot(x - C, y - 52);
    // die Enden der Balken laufen breit aus
    const auf = X < 3 + Math.max(0, 12 - y) * 0.28 && y > 3 && y < 46 ? 3 + Math.max(0, 12 - y) * 0.28 - X : -1,
      quer = Math.abs(y - 19) < 3 + Math.max(0, X - 9) * 0.28 && X < 15 ? 3 + Math.max(0, X - 9) * 0.28 - Math.abs(y - 19) : -1;
    const k = Math.max(auf, quer);
    let kugel = 0;
    if (r < 8.6) {
      m.h[i] = 3 + (Math.abs(y - 53) < 0.8 ? -1 : 0);
      kugel = 1.6 - Math.hypot(x - C + 3, y - 49) * 0.34;
    }
    else if (k > 0) m.h[i] = 2 + Math.min(k, 2) * 1.4;
    else return;
    drin[i] = 1;
    m.stoff[i] = 2;
    m.ton[i] = (cloud(x / 2, y / 9, 0, 577) > 0.64 ? -0.9 : 0.4) + kugel;
  });
  const p = m.bild({ ref: 3, base: 2.3 });
  for (const [i, c] of glas) p.set(i % W, Math.floor(i / W), c);
  ausschneiden(p, (i) => !drin[i]);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Fiale und Giebelkreuz

/** Fiale: das Spitztürmchen auf Giebelstufen und Pfeilern; in der Nische unten brennt ein Licht */
function fiale(): Pix {
  const W = 40,
    H = 116,
    C = 20;
  const halb = (y: number): number => (y < 14 || y > 76 ? 0 : 1.6 + ((y - 14) / 62) * 12.2);
  const m = new Meissel([STONE], W, H);
  const drin = new Uint8Array(W * H);
  const korn = rauschen(581, 26);
  m.alle((x, y, i) => {
    const X = x - C,
      a = Math.abs(X);
    let h = -9,
      t = 0;
    const w = halb(y);
    if (a < w) {
      // zwei Flächen, die in einem Grat zusammenstoßen
      h = 5.6 - a * 0.3 - (a < 1 ? 0 : 0.6);
      t = X > 1 ? -1.1 : 0.5;
    }
    // Krabben: rechts und links im Wechsel aufgerollte Blätter
    const k = ((y + 1) % 13) - 6.5,
      q = a - w;
    if (y > 20 && y < 74 && q > -1 && Math.hypot(q - 1.6, k) < 3) {
      h = 3 + Math.sqrt(9 - Math.min(9, (q - 1.6) ** 2 + k * k)) - (Math.hypot(q - 1.8, k + 0.6) < 0.9 ? 2.2 : 0);
      t = X > 0 ? -0.8 : 0.5;
    }
    // Kreuzblume
    const b = Math.min(Math.hypot(a - 3, y - 11.4) - 1.2, Math.hypot(a, y - 7) - 1, Math.abs(a) + Math.abs(y - 4) * 0.5 - 0.8);
    if (b < 2.2) h = 3.4 + (2.2 - b) * 1.1;
    // Gesims, Leib, Fuß
    if (y >= 75 && y < 83 && a < 16 - Math.abs(y - 78) * 0.5) h = [3.4, 5, 5.8, 5.2, 3.4, 2, 3, 1][Math.floor(y - 75)];
    else if (y >= 83 && y < 109 && a < 12) {
      h = a > 10 ? 5 : 3.4;
      t = X > 9.6 ? -1 : 0;
      if (inArch(x, y, C, 6, 92) && y < 107) h = 4.8;
    } else if (y >= 108 && a < 16) h = [3.4, 5, 5.6, 5, 3.8, 3.4, 3, 1][Math.floor(y - 108)];
    if (h < -8) return;
    drin[i] = 1;
    m.h[i] = h - (korn(x, y) > 0.86 ? 1 : 0);
    m.ton[i] = t + (cloud(x / 4, y / 8, 0, 582) - 0.5) * 1.3;
    if (y < 107 && inArch(x, y, C, 4.2, 92)) {
      m.h[i] = 0;
      const g = Math.hypot(X * 1.4, (y - 101) * 0.7);
      m.fest[i] = g < 3 ? GLASS.m[3] : g < 6 ? GLASS.m[2] : g < 8.4 ? GLASS.m[1] : a > 3.2 ? OUT : GLASS.m[0];
    }
  });
  m.riss(15, 40, 1.3, 14, 583, { tief: 2 });
  const p = ausschneiden(m.bild({ ref: 3.6, base: 3.2 }), (i) => !drin[i]);
  p.outline(OUT);
  return p;
}

/** Das Kreuz auf dem Giebel, mit einem Ring aus kaltem Licht */
function giebelkreuz(): Pix {
  const W = 72,
    H = 104,
    CY = 34;
  const balken = (x: number, y: number): boolean => {
    const X = Math.abs(x - 36),
      Y = Math.abs(y - CY);
    // Tatzen: die Arme werden zu den Enden hin breit und sind dort eingekerbt
    if (y > 1.6 && y < 91 && X < 5.2 + Math.max(0, 14 - y) * 0.22 + Math.max(0, y - 78) * 0.3 && !(y < 5 && X < (5 - y) * 0.8)) return true;
    return X < 34 && Y < 5.2 + Math.max(0, X - 22) * 0.22 && !(X > 31 && Y < (X - 31) * 0.8);
  };
  const sockel = (x: number, y: number): boolean => (y > 89.6 && y < 97 && Math.abs(x - 36) < 16) || (y >= 97 && Math.abs(x - 36) < 22);
  const ring = (x: number, y: number): number => Math.hypot(x - 36, y - CY);
  const drin = (x: number, y: number): boolean => balken(x, y) || sockel(x, y) || (ring(x, y) > 18.6 && ring(x, y) < 26.4);
  const { frei, d } = abstand(W, H, (x, y) => !drin(x, y), 7);
  const m = new Meissel([STONE], W, H);
  const korn = rauschen(591, 24);
  m.alle((x, y, i) => {
    if (frei[i]) return;
    const r = ring(x, y),
      kreuz = balken(x, y);
    m.ton[i] = (cloud(x / 5, y / 9, 0, 592) - 0.5) * 1.6;
    if (sockel(x, y)) m.h[i] = y < 97 ? [3, 4.8, 5.4, 5, 4, 3.4, 2][Math.floor(y - 90)] ?? 2 : [4.6, 5.8, 5.6, 4.6, 3.6, 3, 1][Math.floor(y - 97)];
    else if (kreuz) m.h[i] = 5 + (d[i] < 1.4 ? 0 : d[i] < 2.8 ? 1.6 : -0.6);
    else {
      m.h[i] = 1.6;
      m.ton[i] -= 1.2;
      const g = Math.abs(r - 22.4);
      if (g < 2.5) m.fest[i] = GLASS.c[g < 0.9 ? (cloud(x / 3, y / 3, 0, 593) > 0.6 ? 3 : 2) : g < 1.7 ? 2 : 1];
    }
    if (korn(x, y) > 0.86) m.h[i] -= 1;
    // im Schnittpunkt ein Stein, der leuchtet
    const s = Math.max(Math.abs(x - 36), Math.abs(y - CY)) * 0.6 + (Math.abs(x - 36) + Math.abs(y - CY)) * 0.4;
    if (s < 6.4) m.h[i] = 6.4;
    if (s < 4.6) m.fest[i] = GLASS.c[x + y < 70 ? 3 : s > 3.4 ? 1 : 2];
  });
  m.riss(38, 56, 1.8, 18, 594, { tief: 2.6 });
  const p = ausschneiden(m.bild({ ref: 4.4, base: 3.6 }), (i) => !!frei[i]);
  // vom Ring läuft es kalt am Schaft herunter
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Glocke

/** Schallöffnung des Glockenturms: im violetten Dunst dahinter hängt die Glocke, grün angelaufen und gesprungen */
function glocke(): Pix {
  const W = 132,
    H = 152,
    C = 66;
  const im = (x: number, y: number, half: number): boolean => inArch(x / 2, y / 2, 33, half, 50);
  const { frei, d } = abstand(W, H, (x, y) => im(x, y, 26.4) && y < H - 7, 13);
  const m = new Meissel([STONE], W, H);
  fassung(m, d, frei, 601, (_x, y, q) => {
    if (y > H - 7) return [3.4, 5.4, 6, 5.6, 4, 2.4, 0.8][Math.floor(y - H + 7)] ?? 1;
    // Gewände in drei Stufen
    return q < 2 ? 1 + q * 0.6 : q < 5 ? 2.4 + Math.sin(((q - 2) / 3) * Math.PI) * 2 : q < 6.2 ? 1.6 : q < 10 ? 3.2 + Math.sin(((q - 6.2) / 3.8) * Math.PI) * 2.2 : 3.4;
  });
  const p = m.bild({ ref: 3, base: 3.4 });
  const B: Meissel = new Meissel([BRONZE, PATINA, WOOD, IRON], W, H);
  const da = new Uint8Array(W * H);
  const T0 = 62,
    T1 = 124;
  const halb = (t: number): number => (t < 0 || t > 1 ? 0 : 17 * Math.sqrt(Math.min(1, t * 6 + 0.12)) + t * 11 + Math.max(0, t - 0.74) * 46);
  const flach = bruch(602, 8);
  B.alle((x, y, i) => {
    const X = x - C;
    // ---- das Joch: ein Balken, mit Eisen beschlagen; daran die Krone
    if (Math.abs(y - 57) < 6 && Math.abs(X) < 49) {
      const band = Math.abs(Math.abs(X) - 14) < 3.4;
      const f = cloud(x / 16, y / 1.6, 0, 603);
      B.h[i] = band ? 6 : 3 + Math.min(1, 6 - Math.abs(y - 57)) + (f > 0.62 ? -1 : 0);
      B.stoff[i] = band ? 3 : 2;
      B.ton[i] = (f - 0.5) * 2 - (y > 60 ? 0.8 : 0) + (band ? 0.4 : 0);
      da[i] = 1;
      return;
    }
    const t = (y - T0) / (T1 - T0),
      w = halb(t);
    if (Math.abs(X) < w) {
      const s = X / w;
      da[i] = 1;
      // rund: ein Lichtstreif links, rechts der Widerschein aus dem Dunst
      const licht = Math.exp(-(((s + 0.42) / 0.2) ** 2)) * 2.4 + Math.exp(-(((s - 0.92) / 0.09) ** 2)) * 1.2 - s * 0.7 - Math.max(0, Math.abs(s) - 0.7) * 3;
      let h = 3 + flach(x, y) * 0.1;
      const yy = (y - 3 * Math.sqrt(1 - s * s) + 3 - T0) / (T1 - T0);
      // Reifen, und zwischen zweien eine Inschrift, die niemand mehr liest
      for (const [a, b] of [[0.2, 1.4], [0.42, 1.2], [0.7, 1.4], [0.78, 1.2], [0.95, 1.8]]) if (Math.abs(yy - a) * 62 < b) h = 5;
      if (yy > 0.25 && yy < 0.38) {
        const k = (Math.asin(clamp(s, -1, 1)) * 10 + 40) % 2.2,
          z = cell(Math.floor((Math.asin(clamp(s, -1, 1)) * 10 + 40) / 2.2), 1, 0, 604);
        if (k < 0.55 || (k < 1.5 && Math.abs(yy - 0.26 - z * 0.1) < 0.014)) h = 4.6;
      }
      if (Math.abs(X - 9 - (y - 124) * 0.22 - (cloud(y / 4, 0, 0, 605) - 0.5) * 5) < 0.8 && y > 98) h = -1;
      B.h[i] = h;
      const gruen = cloud(x / 6, y / 11, 0, 606) + cloud(x / 1.8, y / 5, 0, 607) * 0.3 + (yy > 0.7 ? 0.05 : 0);
      B.stoff[i] = gruen > 0.86 ? 1 : 0;
      B.ton[i] = licht + (gruen > 0.86 ? -0.4 : 0);
    }
    // ---- der Klöppel
    if ((Math.abs(X) < 1.6 && y > 122 && y < 128) || Math.hypot(X, y - 130) < 4.4) {
      da[i] = 1;
      B.h[i] = 3 + Math.sqrt(Math.max(0, 19 - X * X - (y - 130) ** 2)) * 0.5;
      B.stoff[i] = 3;
      B.ton[i] = 0.8;
    }
    if (Math.abs(X) < 9 && y > 60 && y < 67 && Math.abs(Math.abs(X) - 5.4) < 2) {
      da[i] = 1;
      B.h[i] = 5;
      B.ton[i] = 1.4;
    }
  });
  const b = B.bild({ ref: 3, base: 2.4 });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x,
      X = x + 0.5,
      Y = y + 0.5;
    if (!im(X, Y, 32.6) && Y < H - 7) p.erase(x, y);
    else if (da[i] && frei[i]) p.set(x, y, (b.d[i * 4] << 16) | (b.d[i * 4 + 1] << 8) | b.d[i * 4 + 2]);
    else if (frei[i]) {
      // Dunst: in Schwaden, um die Glocke am hellsten
      const k = 2.1 - Math.hypot((X - C) / 2, (Y - 104) * 0.4) * 0.05 + (cloud(X / 15, Y / 7, 0, 608) - 0.5) * 1.5;
      p.set(x, y, k > 1.62 ? GLASS.v[1] : k > 0.8 ? GLASS.v[0] : k > 0.45 ? hex('#1d1038') : hex('#120a22'));
    }
  }
  return p;
}

// ---------------------------------------------------------------- Brunnen

/** Der Brunnen: drei Schalen übereinander, bemoost und gesprungen; aus der obersten quillt leuchtendes Wasser und fällt von Rand zu Rand */
function brunnen(f: number): Pix {
  const W = 144,
    H = 156,
    C = 72;
  const p = new Bildwerk();
  const stoff = stone(611, { moss: LEAF, high: 70, cracks: 1.1 });
  type Riss = [number, number][];
  const dreh = (o: Riss, group: number, rillen: number, von = -99, bis = 999): void =>
    p.lathe(ID, [0, 0, 0], [0, 0, 0], o, STONE, { group, tex: (t) => {
      const a = (Math.atan2(t.x, t.z) / TAU) * rillen;
      t.l = 0.24 + t.l * 0.78;
      if (rillen && t.y > von && t.y < bis) t.l += zig(a * 2) > 0.45 ? -0.26 : zig(a * 2) < -0.6 ? 0.12 : 0;
      return stoff(t, [t.x, t.y, t.z], t.ny) as Col | undefined;
    } });
  // Fuß und Säule
  dreh([[0, 24], [5, 24], [6, 20], [9, 18], [11, 13], [16, 11], [28, 10.4], [36, 13], [40, 20]], 1, 14, 11, 34);
  // untere Schale: gerippt wie eine Muschel, mit dickem Rand
  dreh([[37, 12], [39, 26], [43, 42], [48, 52], [53, 57.6], [57, 59], [58, 60.4], [61, 60.4], [62, 58]], 2, 26, 38, 56);
  dreh([[56, 9], [60, 12], [64, 8], [72, 7], [80, 9], [84, 14]], 3, 10, 64, 80);
  dreh([[82, 8], [84, 17], [88, 27], [92, 32], [96, 33.4], [97, 34.6], [100, 34.6], [101, 33]], 4, 18, 84, 95);
  // Hals und Knospe: Blätter, die sich um den Stein schließen
  dreh([[98, 5], [102, 7], [106, 5], [111, 6]], 5, 0);
  p.lathe(ID, [0, 0, 0], [0, 0, 0], [[110, 6], [114, 9.6], [119, 10.6], [125, 9], [131, 5.4], [137, 2.6], [142, 1.2]], STONE, { group: 6, tex: (t) => {
    const a = (Math.atan2(t.x, t.z) / TAU) * 6 + 6.5,
      k = Math.abs((a % 1) - 0.5) * 2;
    t.l = 0.16 + t.l * 0.84;
    t.l += k > 0.8 ? -0.34 : k < 0.12 ? 0.16 : 0;
    return stoff(t, [t.x, t.y, t.z], t.ny) as Col | undefined;
  } });
  const o = plate(p, W, H, { ay: H - 2, tilt: 5 });
  o.outline(OUT);
  // ---- Wasser. Alles läuft in drei Bildern um 18 Punkte weiter
  const G = GLASS.c;
  /** ein Strahl, der von y0 nach y1 fällt: Tropfen hängen daran, unten zerstäubt er */
  const fall = (x: number, y0: number, y1: number, b: number, seed: number): void => {
    for (let y = y0; y < y1; y++) {
      const t = (y - y0) / (y1 - y0),
        v = (((y - f * 6 + seed * 5) % 18) + 18) % 18;
      const w = b * (1 - t * 0.3) + (v < 5 ? 0.8 : 0);
      if (v > 13 && t > 0.25) continue;
      for (let k = -Math.ceil(w); k <= w; k++) {
        if (Math.abs(k) > w) continue;
        const c = v < 3 ? 3 : v < 9 ? 2 : 1;
        o.set(x + k + Math.round(Math.sin(y * 0.21 + seed) * 0.6), y, G[Math.abs(k) > w - 0.6 && w > 1 ? Math.max(0, c - 1) : c]);
      }
    }
    for (let k = 0; k < 5; k++) {
      const a = cell(k, f, seed, 612),
        r = 2 + cell(k, f, seed, 613) * 4;
      o.set(x + Math.round((a - 0.5) * 2 * r), y1 - Math.round(r * (1 - Math.abs(a - 0.5) * 1.6)), G[k & 1 ? 2 : 3]);
    }
  };
  /** Wasser steht bis zum Rand: eine Linie, in der es zieht */
  const spiegel = (y: number, half: number): void => {
    for (let x = -half; x <= half; x++) {
      const e = Math.round(Math.sqrt(Math.max(0, 1 - (x / half) ** 2)) * half * 0.075);
      for (let k = 0; k <= e; k++) o.set(C + x, y + k, G[cloud((x + f * 5) / 5, k * 1.7 + f, 0, 614) > 0.6 ? 3 : k === e ? 1 : 2]);
    }
  };
  spiegel(93, 56);
  spiegel(54, 31);
  for (const s of [-1, 1]) {
    // Bogen aus der Knospe
    for (let k = 0; k < 44; k++) {
      const t = k / 43,
        x = C + s * (1 + t * 25),
        y = 14 - Math.sin(t * 2.2) * 11 + t * t * 44;
      const v = (((k - f * 4) % 12) + 12) % 12;
      o.rect(Math.round(x), Math.round(y), 2, 2, G[v < 3 ? 3 : v < 9 ? 2 : 1]);
      if (v > 2 && v < 8) o.set(Math.round(x), Math.round(y) + 2, G[1]);
    }
    fall(C + s * 34, 57, 92, 1.4, 1 + s);
    fall(C + s * 25, 61, 93, 0.7, 4 + s);
    fall(C + s * 12, 62, 93, 0.5, 7 + s);
    fall(C + s * 59, 97, 154, 1.6, 2 + s);
    fall(C + s * 49, 104, 154, 0.9, 5 + s);
    fall(C + s * 37, 113, 154, 0.6, 8 + s);
  }
  return o;
}

// ---------------------------------------------------------------- Lesepult

/** Lesepult: wurmstichige Eiche, darauf ein Buch, dessen Zeilen leuchten */
function pult(): Pix {
  const W = 76,
    H = 96,
    C = 38;
  const m = new Meissel([WOOD, SEITE, IRON], W, H);
  const drin = new Uint8Array(W * H);
  /** Oberkante der Seite, k = 0 am Falz .. 1 am Schnitt */
  const oben = (k: number): number => 20 - Math.sin(k * Math.PI) * 5 + k * 2.6 - (k < 0.1 ? 0 : 0.6);
  m.alle((x, y, i) => {
    const X = x - C,
      a = Math.abs(X);
    const maser = cloud(x / 1.6, y / 13, 0, 621),
      quer = cloud(x / 14, y / 1.5, 0, 622);
    const setze = (h: number, t: number, s = 0): void => {
      drin[i] = 1;
      m.h[i] = h;
      m.ton[i] = t;
      m.stoff[i] = s;
    };
    // Säule: gedrechselt, mit zwei Knäufen
    const r = y < 46 || y > 90 ? 0 : 5.4 + 3.4 * Math.exp(-(((y - 66) / 3) ** 2)) + 2 * Math.exp(-(((y - 58) / 1.6) ** 2)) + 2 * Math.exp(-(((y - 74) / 1.6) ** 2)) + Math.max(0, y - 80) * 0.5;
    if (a < r) setze(3 + Math.sqrt(1 - (a / r) ** 2) * 2 + (maser > 0.66 ? -1 : 0), 0.9 - (X / r) * 1.4 - Math.max(0, a / r - 0.7) * 2 + (maser - 0.5) * 1.2);
    // Fuß: ein Brett mit Kehle auf zwei Klauen
    if (y > 86 && y < 94 && a < 20 - Math.max(0, 89 - y) * 1.4) setze(y < 88 ? 5 : 3.4 + (quer > 0.64 ? -1 : 0), y < 88 ? 0.6 : -0.2);
    if (y >= 93 && a > 13 && a < 21) setze(4, 0);
    // Konsole: zwei geschweifte Bretter tragen die Platte
    const kons = y > 44 && y < 65 ? 33 - ((y - 44) / 21) ** 0.7 * 28 : 0;
    if (a < kons) setze(a > kons - 2.4 ? 5 : 3 + (maser > 0.64 ? -1 : 0), (maser - 0.5) * 1.4 - 0.7 + (Math.hypot(a - 13, y - 50) < 3.6 ? -1.8 : 0));
    // Platte mit Eisenecken
    if (y > 36 && y < 46 && a < 34) {
      const eck = a > 28;
      setze(eck ? 5.4 : [4, 5.6, 5.2, 3, 3.2, 3.2, 3.2, 4.4, 2.6][Math.floor(y - 37)] - (quer > 0.66 ? 0.9 : 0), eck ? 0.2 : (quer - 0.5) * 1.4 + 0.3, eck ? 2 : 0);
      if (eck && Math.hypot(a - 31, y - 41) < 1.4) m.h[i] = 7;
    }
    // ---- das Buch
    if (a < 28.6) {
      const k = a / 28,
        y0 = oben(k),
        j = y - y0;
      if (j > 0 && y < 37.4) {
        // unten der Buchblock: Blatt auf Blatt, darunter der Deckel
        const block = y > y0 + 13.4;
        const hell = 4 - Math.exp(-((k / 0.1) ** 2)) * 2.6 - Math.max(0, k - 0.75) * 2.4 + (X < 0 ? 0.3 : -0.2);
        if (y > 35.6) setze(2, -1.4);
        else if (block) setze(3 + (Math.floor(j) & 1), 0.6 + (Math.floor(j) & 1 ? 0.6 : -1), 1);
        else setze(3, hell - 2.4 + (cloud(x / 5, y / 4, 0, 623) > 0.68 ? -0.9 : 0) - (j < 1 ? 1 : 0), 1);
        // Zeilen, in Wörter gebrochen; am Anfang eine Initiale
        const jj = Math.floor(y) - Math.round(y0) - 3,
          z = jj >> 1;
        const seite = X < 0 ? 1 : 0,
          u = Math.floor(X < 0 ? 28 - a : a);
        if (jj >= 0 && jj < 10 && u > 3 && u < 25) {
          const ini = u < 9 && z < 2;
          if (!ini && !(jj & 1) && cell(Math.floor((u + z * 2) / 4), z, seite, 625) > 0.16 && (u + z * 2) % 4 !== 3 && !(z === 4 && u > 15)) m.fest[i] = GLASS.v[cell(u, z, seite, 626) > 0.7 ? 1 : 2];
          if (ini && u < 8 && jj < 4 && (u === 4 || jj === 0 || (jj === 2 && u < 7) || (u === 7 && jj < 3))) m.fest[i] = GLASS.v[2];
        }
      }
    }
  });
  const p = ausschneiden(m.bild({ ref: 3.4, base: 2.6 }), (i) => !drin[i]);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Banner

/** Banner des Ordens: das Auge über der Gruft, mit Goldfaden gestickt; unten in Fetzen. Vier Bilder im Wind */
function banner(f: number): Pix {
  const W = 68,
    H = 152,
    C = 34,
    ph = f * 1.571;
  const p = new Pix(W, H);
  const weht = (y: number): number => Math.sin(((y - 8) / (H - 8)) * 5 - ph) * 4.4 * ((y - 8) / (H - 8));
  const falte = (x: number, y: number): number => Math.sin(x * 0.275 + (y / H) * 3 - ph) * 0.62 + 0.38 * Math.sin(x * 0.63 - (y / H) * 2 + ph * 2 + 1);
  /** Schwalbenschwanz, zerrissen */
  const saum = (x: number): number => H - 27 + Math.abs(x - C) * 1.05 - 9 * cloud(x / 1.7, 2, 0, 631) - 6 * cloud(x / 5, 5, 0, 632) + 4;
  const LOCH: [number, number, number][] = [[18, 112, 3.4], [48, 104, 4.2], [52, 34, 2], [15, 66, 1.8]];
  for (let y = 7; y < H; y++) for (let x = 8; x < W - 8; x++) {
    const e = saum(x + 0.5);
    if (y > e) continue;
    let loch = 9;
    for (const [a, b, r] of LOCH) loch = Math.min(loch, Math.hypot(x + 0.5 - a, (y + 0.5 - b) * 0.7) - r + 2.4 * (cloud(x / 2, y / 2, 0, 633) - 0.5));
    if (loch < 0) continue;
    const v = falte(x, y);
    let q = 2 + v * 1.45 - (y < 15 ? 1 : 0) - (e - y < 7 ? 0.8 : 0);
    if (y & 1 && cloud(x / 1.3, y / 3, 0, 634) > 0.55) q -= 0.5;
    const fleck = cloud(x / 9, y / 12, 0, 635) + Math.max(0, y - 80) / 200;
    if (fleck > 0.78) q -= 0.9;
    let c: Col = CLOTH[clamp(Math.round(q), 0, 4)];
    // Fäden, die am Rand der Löcher und am Saum lose hängen
    if (loch < 1 || e - y < 1.6) c = CLOTH[(x & 1) + (v > 0 ? 1 : 0)];
    // ---- Borte: Goldfaden zwischen zwei Schnüren, zu Rauten geschlungen
    const r = Math.min(x - 8, W - 9 - x);
    if (r < 5) {
      const k = Math.abs(((y % 8) + 8) % 8 - 3.5);
      const faden = r === 0 || r === 4 ? 2 : Math.abs(k - Math.abs(r - 2) * 1.5) < 1 ? 3 : -1;
      if (faden >= 0 && cloud(x / 2, y / 3, 0, 636) > 0.2) c = GOLD[clamp(Math.round(faden + v * 0.9 - (fleck > 0.78 ? 1 : 0)), 0, 4)];
    }
    p.set(x + weht(y), y, c);
  }
  const stich = (x: number, y: number, c: Col): void => {
    const X = Math.round(x + weht(y));
    if (p.has(X, y)) p.set(X, y, c);
  };
  // ---- das Auge: Lider aus Goldfaden, das Weiße in kurzen Stichen, die Iris glimmt
  for (let y = 34; y < 72; y++) for (let x = 11; x < 57; x++) {
    const X = x + 0.5 - C,
      Y = y + 0.5 - 52;
    const l = 12.4 * (1 - (X / 19.4) ** 2) - Math.abs(Y),
      r = Math.hypot(X, Y);
    if (l > 0 && Math.abs(X) < 19.4) {
      const w = Math.atan2(Y, X);
      if (r < 3.4 - Math.abs(X) * 0.3) stich(x, y, OUT);
      else if (r < 7.4) stich(x, y, GLASS.a[r > 6.2 ? 0 : clamp(Math.floor(1.9 + (r < 4.8 ? 0.7 : 0) + (cloud((w + 4) * 5, r / 3, 0, 637) - 0.5) * 2), 0, 3)]);
      else if (l < 2) stich(x, y, GOLD[clamp(Math.round(2.4 + falte(x, y)), 0, 4)]);
      else {
        const ader = Math.abs(cloud(w * 2.6 + 9, r / 4, 0, 638) - 0.5) < 0.03 + (r - 7) * 0.006;
        stich(x, y, ader ? CLOTH[3] : FADEN[clamp(Math.round(2.2 + falte(x, y) * 0.8 - (l < 3.4 || Y < -5 ? 1 : 0) - ((x + y) % 3 === 0 ? 0.6 : 0)), 0, 3)]);
      }
    } else if (l > -5.4 && Math.abs(X) < 17 && Y < 0 && (Math.round(l * 1.4 + 20) & 3) === 0) stich(x, y, GOLD[2 + (falte(x, y) > 0 ? 1 : 0)]);
    // Wimpern: Strahlen aus einzelnen Stichen, unten wie Tränen
    else if (Y > 0 && l < -1.6 && l > -7 + Math.abs(X) * 0.24 && Math.abs(X) < 15 && Math.abs(((X + 45) % 5) - 2.5) < 0.6) stich(x, y, GOLD[l < -4 ? 1 : 3]);
  }
  // ---- das Kreuz darunter: Goldfaden, die Enden breit
  for (let y = 72; y < 104; y++) for (let x = 20; x < 48; x++) {
    const X = Math.abs(x + 0.5 - C);
    const auf = 2.2 + Math.max(0, Math.abs(y + 0.5 - 88) - 11) * 0.5 - X,
      quer = X < 11 ? 2.2 + Math.max(0, X - 7) * 0.5 - Math.abs(y + 0.5 - 84) : -1;
    const k = Math.max(y > 73 && y < 102 ? auf : -1, quer);
    if (k <= 0 || cloud(x / 2.4, y / 2.4, 0, 639) < 0.12) continue;
    stich(x, y, GOLD[clamp(Math.round(3.3 + (k < 1 ? 0.4 : -0.3) + falte(x, y) * 0.8 - (((x + y) & 3) === 0 ? 0.8 : 0)), 0, 4)]);
  }
  // ---- Stange mit Ringen und Knäufen
  for (let y = 1; y < 7; y++) for (let x = 3; x < W - 3; x++) p.set(x, y, GOLD[clamp([3, 4, 3, 2, 1, 0][y - 1] - (cloud(x / 3, y, 0, 640) > 0.6 ? 1 : 0), 0, 4)]);
  for (let x = 11; x < W - 8; x += 9) for (let y = 0; y < 9; y++) for (let k = 0; k < 3; k++) if (k !== 1 || y < 1 || y > 7) p.set(x + k, y, IRON[k ? 2 : 5]);
  for (const cx of [4, W - 5]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) < 4.3) p.set(cx + x, 4 + y, GOLD[clamp(Math.round(2.4 - (x + y) * 0.42), 0, 4)]);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Tor

/** Das Tor nach draußen: Eichenbohlen, Eisenbänder – und ein Siegel, das niemand mehr öffnet */
function tor(): Pix {
  const W = 384,
    H = 152,
    C = 192,
    CY = 76;
  const m = new Meissel([WOOD, IRON, STONE], W, H);
  const gross = rauschen(652, 5, 3);
  m.alle((x, y, i) => {
    const n = Math.floor(x / 24),
      u = x - n * 24;
    // Bohle: gewölbt, mit Maserung, die sich um Äste legt
    let ax = 0;
    for (let k = 0; k < 2; k++) {
      const kx = 5 + cell(n, k, 0, 653) * 14,
        ky = 14 + cell(n, k, 1, 653) * 126,
        q = Math.hypot(u - kx, (y - ky) * 0.42);
      if (cell(n, k, 2, 653) > 0.45) ax += Math.exp(-((q / 5) ** 2)) * (q < 2 ? 5 : 3);
    }
    const g = cloud(u / 1.9 + n * 7 + ax, y / 34 + n * 3 + ax * 0.4, 0, 654) + 0.3 * (cloud(u / 0.9 + n * 5, y / 12, 0, 655) - 0.5);
    const kante = Math.min(u, 24 - u);
    m.h[i] = (kante < 1.1 ? -1 : 3 + Math.min(1.2, (kante - 1.1) * 0.7)) - (g > 0.64 ? 1.1 : 0);
    m.ton[i] = (cell(n, 9, 0, 653) - 0.5) * 1.5 + (g - 0.5) * 2 - ax * 0.24 - Math.max(0, y - 118) * 0.018 - (gross(x, y) > 0.66 ? 0.5 : 0);
    if (Math.abs(x - C) < 1.4) m.h[i] = -3;
  });
  // unten hat jemand von innen gekratzt: Kerben in Vierergruppen
  for (const [x, y, s] of [[60, 88, 1], [118, 128, -1], [262, 92, 1], [330, 126, -1]]) for (let k = 0; k < 4; k++) m.kerbe(x + k * 5, y + (k % 3) * 2, x + k * 5 - 5 * s, y + 13 + ((k * 7) % 5), 1.3, -2);
  // ---- Eisenbänder: geschmiedet, in Lilien auslaufend zur Mitte hin, auf jeder Bohle ein Nagel
  for (const Y of [38, 114]) m.feld(10, Y - 8, W - 20, 16, (x, y, i) => {
    const e = 6.4 - Math.abs(y - Y) + (cloud(x / 7, y / 3, 0, 656) - 0.5) * 0.7;
    if (e < 0) return;
    const nx = (x + 12) % 24,
      r = Math.hypot(nx - 12, y - Y);
    m.stoff[i] = 1;
    m.h[i] = r < 3.6 ? 5 + Math.sqrt(13 - r * r) * 0.9 : e < 1.4 ? 4.4 : 5.2 + (Math.abs(e - 3) < 0.7 ? -1 : 0);
    // Rost frisst sich von den Nägeln her
    const rost = cloud(x / 5, y / 4, 0, 657) + Math.max(0, 6 - r) * 0.05;
    m.ton[i] = rost > 0.7 ? -0.8 : (cloud(x / 3, y / 3, 0, 658) - 0.5) * 1.4;
    if (rost > 0.76) m.stoff[i] = 0;
  });
  // ---- das Siegel
  const V = GLASS.v;
  m.feld(C - 53, CY - 53, 106, 106, (x, y, i) => {
    const r = Math.hypot(x - C, y - CY);
    if (r > 50.4) {
      if (r < 52.4) m.ton[i] -= 1.4;
      return;
    }
    m.stoff[i] = 1;
    const w = (Math.atan2(y - CY, x - C) / TAU) * 16 + 16;
    m.ton[i] = (cloud(x / 4, y / 4, 0, 659) - 0.5) * 1.5;
    if (r > 44) {
      const n = Math.hypot(((w % 1) - 0.5) * r * 0.393, r - 47.2);
      m.h[i] = n < 2.6 ? 6 + Math.sqrt(7 - n * n) : 5 + Math.sin(((r - 44) / 6.4) * Math.PI) * 1.4;
    } else if (r > 36.4) {
      m.h[i] = 1;
      const q = Math.abs(r - 40.2);
      // der Ring lebt: das Licht läuft in Wellen
      m.fest[i] = q > 3 ? IRON[0] : V[clamp(Math.floor(3.3 - q * 0.9 + (cloud(w * 2, r / 3, 0, 660) - 0.5) * 1.8), 0, 3)];
    } else {
      m.h[i] = r > 34 ? 5 : 3 + bruchHieb(x, y) * 0.4;
      if (r > 27.4 && r < 32 && Math.abs(((w * 2) % 1) - 0.5) < 0.24 && cell(Math.floor(w * 2) % 32, 1, 0, 661) > 0.2 && Math.abs(r - 28.4 - cell(Math.floor(w * 2) % 32, 2, 0, 661) * 2.6) > 0.7) m.h[i] -= 2;
    }
  });
  const RUNE: Strich[] = [[0, -26, 0, 27], [0, -26, -17, -8], [0, -26, 17, -8], [-20, 14.6, 20, 14.6]];
  m.feld(C - 30, CY - 32, 60, 66, (x, y, i) => {
    let d = 99;
    for (const [ax, ay, bx, by] of RUNE) {
      const dx = bx - ax,
        dy = by - ay,
        t = clamp(((x - C - ax) * dx + (y - CY - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      d = Math.min(d, Math.hypot(x - C - ax - dx * t, y - CY - ay - dy * t) + Math.max(0, t - 0.8) * 5);
    }
    d += (cloud(x / 2.4, y / 2.4, 0, 662) - 0.5) * 1.2;
    if (d < 4) m.fest[i] = V[d < 2 ? 3 : d < 3 ? 2 : 1];
    else if (d < 5.4) m.h[i] = 0;
  });
  // ---- steinerner Rahmen
  m.alle((x, y, i) => {
    const e = Math.min(x, W - x, y);
    if (e > 10) return;
    m.stoff[i] = 2;
    m.fest[i] = -1;
    const laengs = e === y ? x : y,
      stein = Math.floor(laengs / 38);
    m.h[i] = (e > 9 ? -1 : e < 3 ? 5.4 : e < 4.4 ? 3 : 4 + Math.sin(((e - 4.4) / 4.6) * Math.PI) * 1.6) - (Math.abs(laengs - Math.round(laengs / 38) * 38) < 0.8 ? 2.4 : 0) - (rahmenKorn(x, y) > 0.84 ? 1.2 : 0) + bruchHieb(x, y) * 0.2 - (cloud(x / 4, y / 4, 0, 663) > 0.72 && e < 4 ? 1.4 : 0);
    m.ton[i] = (cell(stein, e === y ? 1 : 2, 0, 665) - 0.5) * 1.2 + 0.8;
  });
  return m.bild({ ref: 3.4, base: 2.3 });
}
const bruchHieb = bruch(664, 10),
  rahmenKorn = rauschen(666, 26);

// ---------------------------------------------------------------- Laterne

/** Laterne an kurzer Kette: ein rostiger Käfig, darin steht grünes Licht */
function laterne(f: number): Pix {
  const W = 20,
    H = 28,
    M = ramp('#0a0b12', '#171b28', '#2a3346', '#46546c', '#6f8298', '#a9c4d6');
  const G = ['#2c6b12', '#5cb01e', '#a8ff3d', '#f4ffd0'].map((c) => emi(c));
  const p = new Pix(W, H);
  // Kette: ein Glied von vorn, eines von der Seite
  for (let y = 0; y < 7; y++) for (let x = 8; x < 12; x++) {
    const k = y % 6;
    if (k < 4 ? (x === 8 || x === 11 || k === 0 || k === 3) && !((x === 8 || x === 11) && (k === 0 || k === 3)) : x === 9 || x === 10) p.set(x, y, M[x < 10 ? 4 : 2]);
  }
  // Glas, von der Flamme her hell
  for (let y = 10; y < 22; y++) for (let x = 3; x < 17; x++) {
    const X = x + 0.5 - 10,
      Y = y + 0.5 - 16.5;
    const zunge = Math.abs(X - (f ? 0.6 : -0.5) * (18 - y) * 0.16) * 1.9 + Math.abs(Y - (f ? 0.6 : 0)) * 0.62;
    p.set(x, y, G[zunge < 2.5 ? 3 : zunge < 5.4 ? 2 : zunge < 9.4 ? 1 : 0]);
  }
  // Käfig: vier Stäbe, zwei Reifen, Dach und Boden
  for (const x of [2, 3, 7, 12, 16, 17]) for (let y = 9; y < 22; y++) p.set(x, y, x === 3 || x === 16 ? M[1] : M[x < 10 ? 3 : 1]);
  for (let x = 2; x < 18; x++) {
    p.set(x, 15, M[x < 8 ? 3 : 1]);
    p.set(x, 9, M[1]);
    p.set(x, 21, M[x < 6 ? 4 : 2]);
    p.set(x, 22, M[1]);
  }
  for (let y = 5; y < 9; y++) for (let x = 0; x < W; x++) if (Math.abs(x + 0.5 - 10) < 2.4 + (y - 5) * 2.1) p.set(x, y, M[clamp(4 - Math.floor((x - 5 + (y - 5)) / 4), 1, 5)]);
  for (const [y, w] of [[23, 5], [24, 3], [25, 2], [26, 1]]) for (let x = 10 - w; x < 10 + w; x++) p.set(x, y, M[x < 9 ? 3 : 1]);
  p.set(1, 9, M[4]);
  p.set(18, 9, M[2]);
  return p;
}

export const klosterBau: Deko = {
  kh_helm: turmhelm,
  kh_fiale: fiale,
  kh_kreuz: giebelkreuz,
  kh_glocke: glocke,
  kh_pult: pult,
  kh_tor: tor,
  kh_brunnen0: () => brunnen(0),
  kh_brunnen1: () => brunnen(1),
  kh_brunnen2: () => brunnen(2),
  kh_banner0: () => banner(0),
  kh_banner1: () => banner(1),
  kh_banner2: () => banner(2),
  kh_banner3: () => banner(3),
  lamp0: () => laterne(0),
  lamp1: () => laterne(1),
};
