// Feine Kacheln aus Gebein: die Schädel- und Knochenwände, der Knochenpfeiler, der Sturz mit dem Schädel über den Fallgittern (Nebelklamm, Hölle).
import { Pix, ramp, type Col } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { Gebein } from '../../deko/gebein';
import { friesstein } from './gruft';
import { Bildwerk, cloud, rot, type Skin } from '../../deko/werkzeug';
import { GHOST, GHOST_HI } from '../common';
import { T } from '../ids';
import { FEIN, davor, dunkler, grund, ohneSchlund, ort, tafelbild, vorn, type Fein } from './werk';

/** Knochen, dunkel nach hell – dieselben Töne wie BONE, die Tiefe etwas schwärzer */
export const BEIN = ramp('#14110c', '#3b3528', '#625944', '#8d8266', '#b9ad8b', '#e0d7b8');
/** ... und älter: von Moder braun geworden */
export const ALT = ramp('#120e0a', '#2f281d', '#514733', '#766a4f', '#9b8d6c', '#bfb28d');
const at = ort(FEIN);

/** Untergrund zwischen Knochen: fast schwarz, hier und da schimmert ein Splitter */
export function tiefe(seed: number): Pix {
  const p = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) p.set(x, y, cloud(x / 3, y / 3, 0, seed) > 0.78 ? BEIN[1] : BEIN[0]);
  return p;
}

/** Schädelwand: vier Reihen, versetzt gestapelt, jeder sitzt auf den Scheiteln der Reihe darunter. `lit`: aus einigen Augenhöhlen glimmt es. */
function schaedelwand(seed: number, lit: boolean): Pix {
  const p = new Bildwerk();
  for (let r = 0; r < 4; r++) for (let k = -1; k < 5; k++) {
    const h = mulberry32(seed + r * 31 + ((k + 4) % 4) * 7);
    h();
    const old = h() < 0.3;
    const yaw = (h() - 0.5) * 56,
      pitch = -4 + h() * 16,
      roll = (h() - 0.5) * 14;
    const glow = lit && h() < 0.34;
    const G = new Gebein(p, old ? ALT : BEIN, 1, seed + r * 4 + ((k + 4) % 4), { dirt: old ? 1 : 0.4, much: h() < 0.4 ? 1.3 : 0 });
    G.schaedel(rot(yaw, pitch, roll), at(k * 16 + (r & 1 ? 16 : 8), r * 16 + 17.6, -r * 0.6), 1.6, {
      glow: glow ? [GHOST, GHOST_HI] : undefined,
      gaps: [Math.floor(h() * 6), h() < 0.5 ? 2 : 9],
    });
  }
  const o = tiefe(seed);
  o.blit(vorn(p, FEIN, FEIN), 0, 0);
  return o;
}

/** Gestapelte Langknochen: abwechselnd liegende Schäfte und eine Reihe Gelenkköpfe, die einem ihre Rollen entgegenstrecken. */
function knochenwand(seed: number): Pix {
  const p = new Bildwerk();
  for (let r = 0; r < 8; r++) {
    const y = r * 8 + 4;
    if (r & 1) {
      for (let k = -1; k < 9; k++) {
        const h = mulberry32(seed + r * 17 + ((k + 8) % 8) * 5);
        h();
        const R = h() < 0.3 ? ALT : BEIN;
        const x = k * 8 + (r & 2 ? 6 : 2) + (h() - 0.5) * 1.2,
          a = (h() - 0.5) * 0.9,
          big = 0.94 + h() * 0.2;
        const g = 500 + r * 20 + k;
        const seam: Skin = (t, w) => void (t.l += cloud(w[0] / 3, w[1] / 3, 0, seed + r) > 0.64 ? -0.12 : 0);
        // zwei Rollen, dazwischen eine Kerbe, darüber der Rand des Schafts
        p.orb(at(x, y - 1.2, -2), [2.4 * big, 2.2 * big, 2], R, (t) => void (t.l -= 0.2), { group: g });
        for (const s of [-1, 1]) p.orb(at(x + s * 1.45 * big, y + s * a + 0.4, 0), [1.7 * big, 2.9 * big, 2.4], R, seam, { group: g + s * 200 });
      }
    } else {
      for (let k = -1; k < 3; k++) {
        const h = mulberry32(seed + r * 23 + ((k + 2) % 2) * 11);
        h();
        const G = new Gebein(p, h() < 0.35 ? ALT : BEIN, 1, seed + r + ((k + 2) % 2), { dirt: 0.6, much: 0 });
        const x = k * 32 + (r & 2 ? 16 : 0),
          tilt = (h() - 0.5) * 1.6;
        G.shaft(at(x + 3.4, y + tilt, 1), at(x + 28.4, y - tilt, 1), 2, [0, 0, 1]);
      }
    }
  }
  const o = tiefe(seed);
  o.blit(vorn(p, FEIN, FEIN), 0, 0);
  return o;
}

/** Gelenkköpfe im Fries, alle 16 Punkte einer */
function gelenkkoepfe(o: Pix, wo: (x: number) => boolean = () => true): Pix {
  const f = new Bildwerk(),
    q = ort(FEIN);
  for (let k = 0; k < o.w / 16; k++) {
    const x = 8.5 + k * 16;
    if (wo(x)) for (const s of [-1, 1]) f.orb(q(x + s * 2, 48.6, 0), [2.2, 3.2, 2.6], k % 3 ? BEIN : ALT, undefined, { group: 10 + k * 2 + (s > 0 ? 1 : 0) });
  }
  return davor(o, vorn(f, o.w, FEIN), 0, 0, { dx: 2, dy: 2 });
}

/**
 * Sturz über einem Fallgitter, zwei Kacheln breit: oben Quader, unten der Fries mit den Gelenkköpfen und als Schlussstein ein großer Schädel.
 * Seine Augenhöhlen sitzen dort, wo das Spiel sie je nach Zustand des Gitters glühen lässt (mechanics/gates.ts).
 */
function sturz(): Pix {
  const o = new Pix(FEIN * 2, FEIN);
  o.blit(friesstein(10405), 0, 0);
  o.blit(friesstein(10407), FEIN, 0);
  const H = FEIN,
    W = FEIN * 2,
    q = ort(H);
  // Gelenkköpfe im Fries, je einer über der alten Stelle
  gelenkkoepfe(o, (x) => Math.abs(x - 64) > 26);
  // der Schädel: in den Stein eingelassen, die Stirn schiebt sich unter den Quadern hervor
  const p = new Bildwerk();
  const G = new Gebein(p, BEIN, 1, 457, { dirt: 0.8, much: 1.4 });
  G.schaedel(rot(0, -8, 0), q(64, 64.4, 4), 3.5, { gaps: [] });
  davor(o, ohneSchlund(vorn(p, W, H), 54), 0, 0, { dx: 3, dy: 4, k: 0.45 });
  return o;
}

/**
 * Vier Schenkelknochen nebeneinander, dahinter in den Lücken ältere: oben liegen die Knorren bei y = 8, unten bei `bis`, am schlanksten sind sie bei y = 31.
 * Darüber gleicht ein Bündel dem anderen aufs Haar, gleich wie weit es hinunterreicht.
 */
function buendel(bis: number): Pix {
  const H = 96,
    MITTE = 31;
  const o = new Pix(FEIN, H),
    q = ort(H);
  for (const back of [true, false]) {
    const p = new Bildwerk();
    for (let k = 0; k < (back ? 5 : 4); k++) {
      // an den Kanten des Pfeilers steht der Knochen genau auf der Ecke: die Nachbarseite zeigt seine andere Hälfte
      const ecke = back && (k === 0 || k === 4);
      const h = mulberry32(620 + (k % 4) * 13 + (back ? 7 : 0));
      h();
      const G = new Gebein(p, back || h() < 0.3 ? ALT : BEIN, 1, 620 + (back ? 40 : 0) + (k % 4), { dirt: 0.5 + h() * 0.7, much: h() < 0.5 ? 1 : 0 });
      const x = k * 16 + (back ? 0 : 8),
        r = back ? 3.1 : 3.6,
        lean = ecke ? 0 : (h() - 0.5) * 1.8,
        bug = ecke ? 0 : (h() - 0.5) * 2.4,
        l = back ? -0.08 : 0.04;
      const haut: Skin = (t, w, up) => ((t.l += l), G.B(t, w, up));
      const mid = q(x + bug, MITTE);
      for (const [y, X] of [[8, x + lean], [bis, x - lean]]) {
        p.path([mid, q(X + bug * 0.4, (y + MITTE) / 2), q(X, y)], (t) => r * (0.76 + 0.5 * t ** 4), G.R, haut, { group: k, step: 4 });
        for (const s of [-1, 1]) p.orb(q(X + s * r * 0.92, y + s * 0.5 * (k & 1 ? 1 : -1), 1), [r * 1.12, r * 1.3, r * 1.3], G.R, haut, { group: k });
      }
    }
    davor(o, vorn(p, FEIN, H), 0, 0, { dx: 3, dy: 1, k: 0.55 });
  }
  return o;
}

/** Ein Band um den Pfeiler, h Punkte hoch: oben und unten eine Leiste, dazwischen Gelenkköpfe dicht an dicht */
function band(o: Pix, y: number, h: number, seed: number): void {
  for (let x = 0; x < FEIN; x++) {
    const chip = cloud(x / 3, 0, 0, seed) > 0.72 ? 1 : 0;
    const leiste = (j: number, c: Col): void => o.set(x, y + j, c);
    leiste(0, BEIN[5 - chip]);
    leiste(1, BEIN[4 - chip]);
    for (let j = 2; j < h - 2; j++) leiste(j, BEIN[j === 2 ? 0 : 1]);
    leiste(h - 2, BEIN[3 - chip]);
    leiste(h - 1, BEIN[0]);
    for (let k = 0; k < 3; k++) dunkler(o, x, y + h + k, 0.5 + k * 0.15);
  }
  const p = new Bildwerk();
  const m = y + h / 2,
    r = (h - 4) / 2;
  for (let k = 0; k < 8; k++) {
    const c = mulberry32(seed + k * 11);
    c();
    const R = c() < 0.35 ? ALT : BEIN,
      a = (c() - 0.5) * r * 0.4;
    for (const s of [-1, 1]) p.orb(at(k * 8 + 4 + s * 1.7, m + s * a, 0), [1.9, r, 2.2], R, (t, w) => void (t.l += cloud(w[0] / 2, w[1] / 2, 0, seed) > 0.64 ? -0.2 : -0.06), { group: k * 2 + (s > 0 ? 1 : 0) });
  }
  davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 1, dy: 1, k: 0.6 });
}

/** Der Zierring: Sehnen, dreimal um das Bündel gewickelt; über jedem Knochen wölben sie sich vor */
function ring(o: Pix, y: number, seed: number): void {
  for (let x = 0; x < FEIN; x++) {
    const u = ((x + 0.5) % 16) / 8 - 1,
      rund = Math.sqrt(1 - u * u * 0.94);
    for (let j = 0; j < 6; j++) {
      const n = cloud(x / 2.4, (j >> 1) * 4, 0, seed);
      o.set(x, y + j, ALT[Math.max(0, Math.min(5, Math.round((j & 1 ? 1.6 : 4.4) * (0.45 + 0.55 * rund) - (u > 0.4 ? 1 : 0) + (n > 0.62 ? 0.8 : n < 0.34 ? -0.8 : 0))))]);
    }
    for (let k = 0; k < 3; k++) dunkler(o, x, y + 6 + k, 0.5 + k * 0.15);
  }
}

/**
 * Knochenpfeiler: Schenkelknochen stehen aufrecht um den Kern, wo sie aneinanderstoßen, hält sie ein Band. Unten Sockel und Zierring, darüber
 * beliebig oft das obere Stück. Dessen Knochen reichen über den Rand der Kachel in die nächste hinein, darum ist es überall dasselbe Bündel.
 */
function pfeiler(top: boolean): Pix {
  const o = tiefe(61);
  const setz = (bis: number, y0: number): void => void davor(o, buendel(bis), 0, y0, { dx: 3, dy: 1, k: 0.5 });
  if (top) {
    setz(54, 38);
    setz(54, 38 - FEIN);
    band(o, 32, 10, 63);
  } else {
    setz(74, 38 - FEIN);
    ring(o, 24, 64);
    band(o, 52, 12, 65);
  }
  return o;
}

export const gebeinFein: Fein = {
  [T.OSS_SKULLS]: () => schaedelwand(411, false),
  [T.OSS_SKULLS_LIT]: () => schaedelwand(412, true),
  [T.OSS_BONES]: () => knochenwand(413),
  [T.OSS_PILLAR]: () => pfeiler(false),
  [T.OSS_PILLAR_TOP]: () => pfeiler(true),
  ...tafelbild(T.OSS_ARCH_L, 2, 1, sturz),
  [T.KL_ARCH_PLAIN]: () => gelenkkoepfe(friesstein(10406)),
};
