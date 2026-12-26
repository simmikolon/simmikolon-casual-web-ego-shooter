// Turmsturm, Einsatz „Neonviertel“: was in der Regennacht herumsteht, hängt und leuchtet – Türen, Leuchtreklamen, Laternen und
// Lampions, Räder, Müll und Gasflaschen, Schüsseln und Flaschen, das Boot. Farben und Leuchtröhren kommen aus tiles/neon.ts:
// die Dinge selbst sind dunkel und ruhig, bunt ist nur, was leuchtet.
import { Pix, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { CHROME, draw, frame, LEAF, neon, OUT, pick, wide } from './erdgeschoss';
import { AMB, BLU, COCH, CONC, CREDW, CTEAL, CYA, GRN, ICE, IRON, LACK, MAG, PLANK, RED, TARP, VIO, YEL } from './tiles/neon';
import { write } from './tiles/turm';

type Lamp = Col[];
const WHITE = 0xffffff;

// ---------------------------------------------------------------- Türen

/** Schiebetür eines Ladens: Glas in Aluminium (32 × 64) */
const shopDoor = (): Pix =>
  draw(32, 64, (p) => {
    p.rect(0, 0, 32, 64, IRON[3]);
    frame(p, 0, 0, 32, 64, IRON[5], IRON[1]);
    for (let y = 4; y < 58; y++) for (let x = 3; x < 29; x++) p.set(x, y, (x + y) % 27 < 4 ? ICE[0] : (x + y) % 27 < 5 ? IRON[4] : (x - y + 90) % 41 < 2 ? IRON[3] : LACK[3]);
    p.rect(3, 30, 26, 3, GRN[1]);
    p.rect(3, 34, 26, 1, RED[1]);
    p.rect(26, 26, 2, 14, IRON[6]);
    write(p, 'AUF', 7, 12, GRN[2]);
    p.rect(0, 59, 32, 5, IRON[2]);
  }, false);

/** Scheibe: nur Rahmen und zwei Schlieren, der Rest ist durchsichtig */
const pane = (): Pix =>
  draw(32, 32, (p) => {
    for (const [x, y, w, h] of [
      [0, 0, 1, 32],
      [31, 0, 1, 32],
      [0, 0, 32, 1],
      [0, 31, 32, 1],
    ]) p.rect(x, y, w, h, IRON[4]);
    for (const [x0, y0, l] of [
      [4, 26, 12],
      [7, 27, 9],
      [20, 13, 8],
    ]) for (let k = 0; k < l; k++) if (k % 3 !== 2) p.set(x0 + k, y0 - k, IRON[5]);
  }, false);

/** Stahltür zum Hof: Beulen, Aufkleber, ein Kürzel aus der Dose (32 × 64) */
const steelDoor = (): Pix =>
  draw(32, 64, (p) => {
    p.rect(0, 0, 32, 64, IRON[2]);
    frame(p, 0, 0, 32, 64, IRON[4], IRON[0]);
    frame(p, 4, 5, 24, 22, IRON[1], IRON[3]);
    frame(p, 4, 33, 24, 24, IRON[1], IRON[3]);
    p.rect(2, 29, 28, 2, IRON[4]);
    p.rect(24, 27, 5, 6, IRON[5]);
    p.rect(25, 28, 3, 1, IRON[6]);
    for (const [x, y] of [
      [2, 8],
      [2, 50],
    ]) p.rect(x - 2, y, 3, 6, IRON[4]);
    // eine Krake, schnell gesprüht
    p.disc(15, 42, 5, 4, MAG[0]);
    for (let k = 0; k < 5; k++) p.line(11 + k * 2, 45, 8 + k * 3.4, 53 - (k % 2) * 2, MAG[0]);
    p.rect(13, 41, 2, 2, IRON[1]);
    p.rect(17, 41, 2, 2, IRON[1]);
    p.rect(7, 10, 9, 6, COCH[3]);
    p.rect(8, 12, 7, 1, LACK[1]);
    p.rect(18, 14, 6, 6, CREDW[3]);
    p.rect(0, 58, 32, 6, IRON[1]);
    for (let x = 0; x < 32; x += 8) for (let k = 0; k < 4; k++) p.rect(x + k, 59 + k, 3, 1, COCH[2]);
  }, false);

/** Bauzaun quer über die Brücke (6 × 2,125 Zellen): Bretter, Sperrband, und jemand hat die Krake draufgemalt */
const hoarding = (): Pix =>
  draw(192, 68, (p) => {
    const R = mulberry32(7120);
    for (let x = 0; x < 192; x += 8) {
      const c = 2 + Math.floor(R() * 3);
      p.rect(x, 0, 8, 68, pick(PLANK, c));
      p.rect(x, 0, 1, 68, PLANK[0]);
      p.rect(x + 1, 0, 1, 68, pick(PLANK, c + 1));
      for (let k = 0; k < 3; k++) p.rect(x + 2 + Math.floor(R() * 4), Math.floor(R() * 64), 1, 4, pick(PLANK, c - 1));
    }
    for (const y of [8, 54]) {
      p.rect(0, y, 192, 5, IRON[3]);
      p.rect(0, y, 192, 1, IRON[5]);
      for (let x = 4; x < 192; x += 16) p.rect(x, y + 2, 2, 2, IRON[6]);
    }
    for (let x = -8; x < 192; x += 12) for (let k = 0; k < 6; k++) p.rect(x + k, 45 + k, 6, 1, k < 6 ? RED[1] : WHITE);
    // die Krake in Leuchtfarbe
    p.disc(96, 25, 15, 13, MAG[0]);
    p.disc(96, 24, 13, 11, MAG[1]);
    for (let k = 0; k < 8; k++) {
      const s = k - 3.5;
      let x = 96 + s * 3,
        y = 34;
      for (let i = 0; i < 20; i++) {
        const nx = x + s * 0.55 + Math.sin(i * 0.5 + k) * 0.8,
          ny = y + (i < 10 ? 0.9 : -0.35);
        p.line(x, y, nx, ny, MAG[1]);
        p.line(x + 1, y, nx + 1, ny, MAG[0]);
        x = nx;
        y = ny;
      }
    }
    p.rect(88, 21, 5, 5, LACK[0]);
    p.rect(99, 21, 5, 5, LACK[0]);
    write(p, 'KEIN', 22, 26, ICE[2]);
    write(p, 'DURCHGANG', 134, 26, ICE[2]);
    p.rect(95, 0, 2, 68, LACK[0]);
  }, false);

/** Das Tor des Clubs (6 × 2,75 Zellen): schwarzer Lack, zwei Augen, Röhren */
const krakenGate = (): Pix =>
  draw(192, 88, (p) => {
    for (let y = 0; y < 88; y++) for (let x = 0; x < 192; x++) p.set(x, y, pick(LACK, 1.4 + ((x + y * 0.7) % 53 < 7 ? 1.6 : 0) + (x % 48 < 1 ? 2 : 0)));
    frame(p, 0, 0, 192, 88, LACK[5], LACK[0]);
    const tube = (x0: number, y0: number, x1: number, y1: number, N: Lamp): void => {
      p.line(x0, y0 - 1, x1, y1 - 1, N[0]);
      p.line(x0, y0 + 1, x1, y1 + 1, N[0]);
      p.line(x0, y0, x1, y1, N[1]);
    };
    // Arme, die sich nach außen rollen
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        let x = 96 + s * (8 + k * 6),
          y = 44 + k * 2,
          a = 1.35 - k * 0.22;
        for (let i = 0; i < 46; i++) {
          const nx = x + s * Math.cos(a) * 2,
            ny = y + Math.sin(a) * 2;
          tube(x, y, nx, ny, k % 2 ? CYA : MAG);
          x = nx;
          y = ny;
          a -= 0.03 + (i > 22 ? 0.12 + k * 0.02 : 0);
          if (y > 84) a = Math.min(a, -0.2);
        }
      }
    }
    // Kopf und Augen
    for (let a = 0; a < 64; a++) {
      const t0 = (a / 64) * Math.PI * 2,
        t1 = ((a + 1) / 64) * Math.PI * 2;
      if (Math.sin(t0) > 0.72) continue;
      tube(96 + Math.cos(t0) * 27, 29 + Math.sin(t0) * 23, 96 + Math.cos(t1) * 27, 29 + Math.sin(t1) * 23, MAG);
    }
    for (const s of [-1, 1]) {
      p.disc(96 + s * 12, 32, 6, 5, YEL[1]);
      p.disc(96 + s * 12, 32, 4, 4, YEL[2]);
      p.rect(96 + s * 12 - 1, 27, 2, 10, LACK[0]);
    }
    p.rect(95, 0, 2, 88, LACK[0]);
    for (const x of [86, 103]) {
      p.rect(x, 50, 3, 16, IRON[5]);
      p.rect(x, 50, 1, 16, IRON[6]);
    }
  }, false);

/** Gatter zum Anleger (2 × 2,125 Zellen) */
const quayGate = (): Pix =>
  draw(64, 68, (p) => {
    for (let x = 0; x < 64; x++) for (let y = 0; y < 68; y++) if ((x + y) % 6 === 0 || (x - y + 96) % 6 === 0) p.set(x, y, IRON[3]);
    for (const x of [0, 28, 32, 60]) {
      p.rect(x, 0, 4, 68, IRON[3]);
      p.rect(x, 0, 1, 68, IRON[4]);
    }
    for (const y of [0, 32, 64]) {
      p.rect(0, y, 64, 4, IRON[3]);
      p.rect(0, y, 64, 1, IRON[4]);
    }
    p.rect(8, 14, 48, 13, COCH[3]);
    frame(p, 8, 14, 48, 13, COCH[4], COCH[1]);
    write(p, 'BOOT', 21, 17, LACK[0]);
    p.rect(26, 38, 12, 12, IRON[2]);
    p.disc(32, 43, 2, 2, RED[1]);
  }, false);

// ---------------------------------------------------------------- Leuchtreklame

/** Ausleger an der Hauswand: Schrift untereinander, ein Rahmen aus Röhren; k: Bild (0/1) */
const banner = (text: string, N: Lamp, F: Lamp, k = 0): Pix => {
  const H = text.length * 17 + 9;
  return draw(24, H, (p) => {
    p.rect(1, 1, 22, H - 2, LACK[1]);
    const F0 = k ? F[0] : F[1];
    p.rect(2, 2, 20, 1, F0);
    p.rect(2, H - 3, 20, 1, F0);
    p.rect(2, 2, 1, H - 4, F0);
    p.rect(21, 2, 1, H - 4, F0);
    [...text].forEach((c, i) => {
      const q = new Pix(6, 8);
      write(q, c, 0, 0, WHITE);
      const x0 = 7,
        y0 = 6 + i * 17;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) if (q.has(x, y)) p.rect(x0 + x * 2, y0 + y * 2, 2, 2, N[1]);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) if (q.has(x, y)) p.set(x0 + x * 2, y0 + y * 2, N[2]);
    });
  });
};
/** Leuchtkasten mit Schrift: hell hinterlegt, dunkle Buchstaben */
const box = (text: string, B: Lamp, ink: Col = LACK[0], scale = 2): Pix => {
  const q = new Pix(wide(text) + 2, 9);
  write(q, text, 1, 1, WHITE);
  return draw(q.w * scale + 12, q.h * scale + 8, (p) => {
    p.rect(0, 0, p.w, p.h, IRON[1]);
    p.rect(2, 2, p.w - 4, p.h - 4, B[1]);
    p.rect(2, 2, p.w - 4, 2, B[2]);
    p.rect(2, p.h - 5, p.w - 4, 2, B[0]);
    for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (q.has(x, y)) p.rect(6 + x * scale, 4 + y * scale, scale, scale, ink);
  });
};
/** Umriss aus einer Röhre: Folge von Punkten */
const tube = (p: Pix, pts: number[][], N: Lamp, shut = false): void => {
  const run = (c: Col, dx: number, dy: number): void => {
    for (let i = 0; i < pts.length - (shut ? 0 : 1); i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length];
      p.line(a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy, c);
    }
  };
  run(N[0], 1, 1);
  run(N[0], -1, 0);
  run(N[1], 0, 1);
  run(N[2], 0, 0);
};
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 20): number[][] => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + ((a1 - a0) * i) / n) * rx, cy + Math.sin(a0 + ((a1 - a0) * i) / n) * ry]);

/** Schüssel mit Dampf und Stäbchen */
const bowlSign = (k: number): Pix =>
  draw(64, 60, (p) => {
    tube(p, [[8, 30], [56, 30]], AMB);
    tube(p, arc(32, 30, 22, 20, 0, Math.PI), AMB);
    tube(p, [[24, 52], [40, 52]], AMB);
    tube(p, [[34, 28], [58, 8]], RED);
    tube(p, [[40, 28], [62, 13]], RED);
    for (let i = 0; i < 3; i++) tube(p, Array.from({ length: 9 }, (_, j) => [14 + i * 9 + Math.sin(j * 0.9 + (k ? Math.PI : 0) + i) * 2.4, 25 - j * 2.6]), i === 1 ? ICE : CYA);
    for (let i = 0; i < 4; i++) tube(p, arc(16 + i * 8, 36, 4, 5, 0.2, Math.PI - 0.2, 6), YEL);
  }, false);
/** Joystick und Knopf */
const joySign = (k: number): Pix =>
  draw(48, 52, (p) => {
    const dx = k ? 6 : -6;
    tube(p, [[10, 46], [38, 46], [34, 36], [14, 36]], CYA, true);
    tube(p, [[24, 36], [24 + dx, 14]], VIO);
    tube(p, arc(24 + dx, 10, 6, 6, 0, Math.PI * 2, 14), MAG);
    p.disc(39, 41, 2, 1, k ? YEL[2] : YEL[0]);
  }, false);
/** Pille für die Apotheke, Kreuz, das sich dreht (zwei Bilder) */
const cross = (k: number): Pix =>
  draw(34, 34, (p) => {
    const A = k ? GRN[1] : GRN[0],
      B = k ? GRN[0] : GRN[1];
    p.rect(11, 1, 12, 32, A);
    p.rect(1, 11, 32, 12, A);
    p.rect(13, 3, 8, 28, B);
    p.rect(3, 13, 28, 8, B);
    p.rect(15, 5, 4, 24, k ? GRN[2] : GRN[0]);
    p.rect(5, 15, 24, 4, k ? GRN[2] : GRN[0]);
  });
/** Pfeil, der nach unten auf den Eingang weist; drei Bilder laufen */
const arrowSign = (k: number): Pix =>
  draw(30, 60, (p) => {
    for (let i = 0; i < 3; i++) {
      const y = 4 + i * 17;
      const on = i === k;
      tube(p, [[4, y], [15, y + 11], [26, y]], on ? YEL : [YEL[0], YEL[0], YEL[0]]);
    }
  }, false);
/** Fisch für den Marktstand */
const fishSign = (): Pix =>
  draw(58, 34, (p) => {
    tube(p, arc(24, 17, 19, 10, 0.35, Math.PI * 2 - 0.35, 24), CYA);
    tube(p, [[42, 13], [54, 5], [51, 17], [54, 29], [42, 21]], CYA);
    tube(p, arc(20, 17, 5, 7, -1.2, 1.2, 8), BLU);
    p.disc(12, 15, 2, 2, ICE[2]);
  }, false);
/** Herz, geteilt: der Blitz */
const heartSign = (k: number): Pix =>
  draw(40, 38, (p) => {
    const N = k ? MAG : [MAG[0], MAG[0], MAG[1]];
    tube(p, [...arc(11, 12, 8, 8, Math.PI, Math.PI * 1.95, 8), ...arc(28, 12, 8, 8, Math.PI * 1.05, Math.PI * 2, 8), [20, 34]], N, true);
  }, false);
/** Uhr der Straße, digital */
const clock = (k: number): Pix =>
  draw(44, 17, (p) => {
    p.rect(0, 0, 44, 17, LACK[0]);
    frame(p, 0, 0, 44, 17, IRON[4], IRON[1]);
    write(p, k ? '03 07' : '03:07', 7, 5, AMB[1]);
  });
/** Die große Reklame auf dem Dach: Schrift in Röhren vor einem Gerüst */
const roofSign = (text: string, sub: string, N: Lamp, M: Lamp, scale = 4): Pix => {
  const t = neon(text, N, scale);
  const s = neon(sub, M, 2);
  return draw(Math.max(t.w, s.w) + 12, t.h + s.h + 22, (p) => {
    for (let x = 4; x < p.w; x += 26) {
      p.rect(x, 6, 2, p.h, IRON[2]);
      p.line(x, p.h - 1, x + 24, p.h - 20, IRON[1]);
    }
    for (const y of [10, t.h + 4, p.h - 14]) p.rect(2, y, p.w - 4, 2, IRON[2]);
    p.blit(t, Math.floor((p.w - t.w) / 2), 2);
    p.blit(s, Math.floor((p.w - s.w) / 2), t.h + 6);
  }, false);
};

// ---------------------------------------------------------------- Laternen und Lampions

/** Peitschenleuchte der Straße (Mast mit Ausleger) */
const lamp = (N: Lamp): Pix =>
  draw(40, 136, (p) => {
    p.rect(6, 10, 4, 126, IRON[3]);
    p.rect(6, 10, 1, 126, IRON[5]);
    p.rect(4, 116, 8, 20, IRON[3]);
    p.rect(4, 116, 1, 20, IRON[5]);
    p.rect(5, 124, 6, 4, CREDW[2]);
    p.line(7, 11, 18, 4, IRON[4]);
    p.line(7, 13, 18, 6, IRON[3]);
    p.rect(17, 3, 21, 4, IRON[4]);
    p.rect(17, 3, 21, 1, IRON[6]);
    p.rect(20, 7, 16, 3, N[2]);
    p.rect(20, 10, 16, 1, N[1]);
    // ein Aufkleber, eine Wahlwerbung, die keiner abgerissen hat
    p.rect(2, 60, 12, 15, CONC[4]);
    p.rect(4, 63, 8, 5, TARP[3]);
    p.rect(4, 70, 8, 1, LACK[0]);
  });
/** Lampion: rund oder lang */
const lampion = (w: number, h: number, N: Lamp, R: Col[], mark = ''): Pix =>
  draw(w, h + 10, (p) => {
    for (let y = 0; y < h; y++) {
      const v = (y + 0.5) / h;
      const half = Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 2 * 0.82)) * (w / 2 - 0.5);
      for (let x = Math.ceil(w / 2 - half); x < w / 2 + half; x++) {
        const d = Math.abs(x + 0.5 - w / 2) / half;
        p.set(x, y + 4, y % 4 === 3 ? (d > 0.75 ? R[1] : N[0]) : d < 0.4 ? N[2] : d < 0.8 ? N[1] : N[0]);
      }
    }
    const c = Math.floor(w / 2);
    p.rect(c - 3, 2, 6, 3, LACK[2]);
    p.rect(c - 3, h + 3, 6, 2, LACK[2]);
    p.rect(c - 1, h + 5, 2, 5, COCH[3]);
    p.rect(c, 0, 1, 2, LACK[4]);
    if (mark) write(p, mark, c - 2, Math.floor(h / 2) + 1, LACK[0]);
  });
/** Glühbirne im Blechschirm */
const shade = (): Pix =>
  draw(18, 16, (p) => {
    p.rect(8, 0, 2, 5, LACK[4]);
    p.tri(9, 2, 0, 11, 18, 11, IRON[3]);
    p.rect(1, 10, 16, 2, IRON[5]);
    p.disc(9, 13, 3, 3, AMB[2]);
  });
/** Röhre an der Decke */
const strip = (N: Lamp): Pix =>
  draw(40, 5, (p) => {
    p.rect(0, 0, 40, 2, IRON[3]);
    p.rect(1, 2, 38, 2, N[2]);
    p.rect(1, 4, 38, 1, N[1]);
  }, false);

// ---------------------------------------------------------------- auf der Straße

/** Gasflasche: das Einzige hier, was rot lackiert ist – und das ist kein Zufall */
const gas = (k: number): Pix =>
  draw(20, 38, (p) => {
    for (let x = 2; x < 18; x++) {
      const u = (x - 2) / 15;
      const c = k ? RED[u > 0.2 && u < 0.6 ? 2 : 1] : pick(['#4a0c0c', '#7a1614', '#b4261c', '#e04a30', '#8e1a16'].map((s) => parseInt(s.slice(1), 16)), u < 0.12 ? 1 : u < 0.3 ? 3 : u < 0.62 ? 2 : u < 0.85 ? 1 : 0);
      const top = u < 0.1 || u > 0.9 ? 12 : u < 0.2 || u > 0.8 ? 10 : 9;
      p.rect(x, top, 1, 28 - (top - 9), c);
    }
    p.rect(3, 34, 14, 3, IRON[2]);
    p.rect(7, 4, 6, 5, IRON[4]);
    p.rect(5, 2, 10, 2, IRON[5]);
    p.rect(9, 0, 2, 3, IRON[6]);
    // die Flamme auf dem Schild
    p.rect(5, 17, 10, 10, YEL[1]);
    p.tri(10, 18, 6, 26, 14, 26, LACK[0]);
    p.rect(9, 23, 2, 3, YEL[1]);
  });
/** Funken am Trafokasten: die Haube steht offen */
const volt = (): Pix =>
  draw(22, 22, (p) => {
    p.tri(11, 0, 0, 20, 22, 20, YEL[1]);
    p.tri(11, 4, 3, 19, 19, 19, LACK[0]);
    p.tri(12, 6, 7, 14, 12, 14, YEL[2]);
    p.tri(10, 18, 10, 12, 15, 12, YEL[2]);
  }, false);
const bike = (): Pix =>
  draw(58, 34, (p) => {
    for (const x of [11, 46]) {
      for (let a = 0; a < 40; a++) p.set(x + Math.cos((a / 40) * 6.283) * 9.5, 23 + Math.sin((a / 40) * 6.283) * 9.5, IRON[4]);
      for (let a = 0; a < 6; a++) p.line(x, 23, x + Math.cos(a * 1.05) * 8, 23 + Math.sin(a * 1.05) * 8, IRON[2]);
      p.rect(x - 1, 22, 2, 2, IRON[6]);
    }
    for (const [a, b, c, d] of [
      [11, 23, 22, 10],
      [22, 10, 40, 9],
      [22, 10, 28, 24],
      [28, 24, 40, 9],
      [28, 24, 11, 23],
      [46, 23, 39, 5],
    ]) {
      p.line(a, b, c, d, CTEAL[4]);
      p.line(a, b + 1, c, d + 1, CTEAL[3]);
    }
    p.rect(18, 7, 9, 2, LACK[4]);
    p.line(39, 5, 45, 3, IRON[5]);
    p.disc(46, 7, 2, 2, ICE[2]);
    p.rect(1, 19, 2, 3, RED[1]);
    p.rect(28, 24, 1, 5, IRON[5]);
  });
const scooter = (): Pix =>
  draw(56, 38, (p) => {
    for (const x of [11, 44]) {
      p.disc(x, 30, 7, 7, LACK[1]);
      p.disc(x, 30, 4, 4, IRON[4]);
      p.disc(x, 30, 2, 2, IRON[2]);
    }
    p.rect(12, 24, 28, 5, CREDW[2]);
    p.ball(14, 20, 11, 8, CREDW, 0.4);
    p.rect(5, 10, 22, 4, LACK[3]);
    p.rect(5, 10, 22, 1, LACK[5]);
    p.capsule(38, 26, 44, 9, 4, 3, CREDW, 0.3);
    p.line(43, 8, 49, 4, IRON[5]);
    p.disc(47, 12, 3, 3, YEL[2]);
    p.rect(1, 17, 3, 4, RED[1]);
    // die Kiste des Lieferdienstes
    p.rect(2, 0, 18, 11, CTEAL[2]);
    p.rect(2, 0, 18, 1, CTEAL[4]);
    p.disc(11, 6, 3, 3, AMB[1]);
  });
/** Müllsäcke */
const bags = (): Pix =>
  draw(38, 24, (p) => {
    p.ball(12, 15, 11, 9, LACK, 0.5);
    p.ball(27, 16, 10, 8, LACK, 0.5);
    p.ball(20, 10, 8, 8, LACK.slice(1), 0.5);
    p.rect(19, 1, 3, 3, COCH[2]);
    p.rect(28, 7, 2, 3, COCH[2]);
    p.line(14, 9, 18, 14, LACK[5]);
    p.line(30, 12, 33, 17, LACK[5]);
  });
const cartons = (): Pix =>
  draw(36, 34, (p) => {
    p.rect(1, 14, 24, 20, PLANK[4]);
    p.rect(1, 14, 24, 2, PLANK[5]);
    p.rect(11, 14, 3, 20, COCH[2]);
    p.rect(8, 2, 18, 12, PLANK[3]);
    p.rect(8, 2, 18, 1, PLANK[5]);
    p.rect(12, 6, 8, 4, TARP[3]);
    p.rect(26, 22, 10, 12, PLANK[3]);
    p.rect(26, 22, 10, 1, PLANK[5]);
  });
const cone = (): Pix =>
  draw(16, 24, (p) => {
    p.tri(8, 0, 2, 21, 14, 21, 0xd8501c);
    p.rect(5, 9, 6, 3, 0xe8e4da);
    p.rect(4, 15, 9, 3, 0xe8e4da);
    p.rect(0, 21, 16, 3, 0x7a2a10);
  });
/** Schild zum Aufstellen vor dem Laden, von innen beleuchtet */
const stander = (lines: string[], B: Lamp): Pix =>
  draw(34, 46, (p) => {
    p.rect(1, 1, 32, 40, IRON[2]);
    p.rect(3, 3, 28, 36, B[1]);
    p.rect(3, 3, 28, 3, B[2]);
    p.rect(3, 34, 28, 5, B[0]);
    lines.forEach((t, i) => write(p, t, Math.floor(17 - wide(t) / 2), 9 + i * 11, LACK[0]));
    p.rect(3, 41, 3, 5, IRON[3]);
    p.rect(28, 41, 3, 5, IRON[3]);
  });
/** Baum in der Baumscheibe: Kirsche, noch im Licht der Reklame */
const cherry = (): Pix =>
  draw(74, 100, (p) => {
    const R = mulberry32(811);
    p.capsule(37, 99, 35, 56, 3.4, 2.6, PLANK, 0.3);
    p.capsule(35, 60, 20, 38, 2.2, 1.2, PLANK, 0.2);
    p.capsule(36, 58, 55, 34, 2.2, 1.2, PLANK, 0.2);
    p.capsule(35, 56, 38, 28, 1.8, 1, PLANK, 0.2);
    const P = [0x4a1830, 0x7a2848, 0xa84468, 0xd4708e, 0xf0a8bc];
    for (let k = 0; k < 90; k++) {
      const a = R() * 6.283,
        r = Math.sqrt(R());
      const x = 37 + Math.cos(a) * r * 32,
        y = 32 + Math.sin(a) * r * 25;
      p.ball(x, y, 4 + R() * 4, 3 + R() * 3, P.slice(y > 42 ? 0 : y > 26 ? 1 : 1, y > 42 ? 3 : y > 26 ? 4 : 5), 0.6);
    }
    for (let k = 0; k < 60; k++) p.set(6 + R() * 62, 8 + R() * 50, P[4]);
  });
/** Kübelpflanze vor dem Laden */
const shrub = (): Pix =>
  draw(30, 40, (p) => {
    const R = mulberry32(77);
    for (let k = 0; k < 26; k++) {
      const a = -Math.PI * (0.08 + R() * 0.84);
      const l = 12 + R() * 13;
      p.line(15, 28, 15 + Math.cos(a) * l * 0.6, 28 + Math.sin(a) * l, pick(LEAF, 1 + R() * 3));
      p.line(16, 28, 16 + Math.cos(a) * l * 0.6, 28 + Math.sin(a) * l, pick(LEAF, 2 + R() * 3));
    }
    p.rect(7, 27, 16, 12, CONC[3]);
    p.rect(6, 26, 18, 3, CONC[4]);
  });
/** Regenschirm, aufgespannt über einem Stand oder Tisch */
const parasol = (A: Col[], B: Col): Pix =>
  draw(72, 84, (p) => {
    p.rect(35, 14, 2, 68, IRON[4]);
    for (let x = 0; x < 72; x++) {
      const u = Math.abs(x - 35.5) / 36;
      const y0 = 4 + u * u * 16;
      const seg = Math.floor(((x - 35.5) / 72 + 0.5) * 8);
      p.rect(x, y0, 1, 20 - y0 + (x % 9 < 5 ? 4 : 2), seg % 2 ? A[3] : B);
      p.set(x, y0, A[4]);
    }
    p.rect(35, 0, 2, 5, COCH[4]);
    p.rect(28, 80, 16, 4, IRON[3]);
  });

// ---------------------------------------------------------------- Markt, Küche, Bar

const pot = (): Pix =>
  draw(30, 26, (p) => {
    p.rect(2, 6, 26, 19, IRON[4]);
    p.rect(2, 6, 3, 19, IRON[6]);
    p.rect(20, 6, 8, 19, IRON[3]);
    p.rect(0, 4, 30, 3, IRON[5]);
    p.rect(3, 5, 24, 1, COCH[2]);
    p.line(22, 5, 27, 0, IRON[6]);
    p.rect(0, 10, 2, 5, IRON[5]);
    p.rect(28, 10, 2, 5, IRON[5]);
    p.rect(2, 24, 26, 2, BLU[1]);
  });
const steamer = (): Pix =>
  draw(26, 28, (p) => {
    for (let k = 0; k < 3; k++) {
      p.rect(2, 6 + k * 7, 22, 6, COCH[3]);
      p.rect(2, 6 + k * 7, 22, 1, COCH[4]);
      p.rect(2, 11 + k * 7, 22, 1, COCH[1]);
      for (let x = 4; x < 24; x += 4) p.rect(x, 8 + k * 7, 1, 3, COCH[2]);
    }
    p.ball(13, 6, 11, 5, COCH, 0.4);
    p.rect(12, 0, 2, 2, COCH[1]);
  });
const bowl = (): Pix =>
  draw(18, 13, (p) => {
    p.disc(9, 5, 8, 2, AMB[0]);
    p.rect(3, 4, 5, 1, 0xe8d8a0);
    p.rect(10, 4, 4, 1, LEAF[4]);
    p.disc(12, 5, 1, 1, 0xf4ead0);
    for (let y = 5; y < 12; y++) p.rect(1 + (y - 5) * 0.8, y, 16 - (y - 5) * 1.6, 1, y === 7 ? CREDW[4] : LACK[4]);
    p.line(12, 4, 17, 0, CREDW[3]);
    p.line(10, 4, 15, 0, CREDW[3]);
  });
const bottles = (): Pix =>
  draw(26, 22, (p) => {
    const one = (x: number, h: number, c: Col, l: Col): void => {
      p.rect(x, 22 - h, 5, h, c);
      p.rect(x + 1, 22 - h - 5, 2, 6, c);
      p.rect(x, 22 - h + 3, 5, 4, l);
    };
    one(1, 13, CTEAL[3], 0xe8e0c8);
    one(7, 15, 0x5a2c10, YEL[1]);
    one(14, 12, 0x2c5a34, CREDW[4]);
    one(20, 14, 0x6a7888, MAG[1]);
  });
const cocktail = (N: Lamp): Pix =>
  draw(14, 18, (p) => {
    p.tri(0, 2, 14, 2, 7, 11, N[1]);
    p.rect(1, 2, 12, 1, N[2]);
    p.rect(6, 10, 2, 6, ICE[1]);
    p.rect(3, 16, 8, 1, ICE[1]);
    p.disc(11, 2, 2, 2, YEL[1]);
  }, false);
const stool = (C: Col[]): Pix =>
  draw(20, 28, (p) => {
    p.rect(1, 1, 18, 5, C[3]);
    p.rect(1, 1, 18, 1, C[4]);
    p.rect(1, 5, 18, 2, C[1]);
    p.rect(8, 7, 4, 17, IRON[4]);
    p.rect(8, 7, 1, 17, IRON[6]);
    p.rect(3, 24, 14, 3, IRON[3]);
    p.rect(3, 16, 14, 1, IRON[4]);
  });
/** Einkaufskorb voller Wäsche */
const basket = (): Pix =>
  draw(26, 20, (p) => {
    p.ball(13, 7, 11, 6, [0x3a4456, 0x5a6880, 0x8898b0, 0xc0ccdc], 0.4);
    p.rect(4, 5, 7, 4, CREDW[4]);
    p.rect(15, 3, 6, 4, CTEAL[4]);
    p.rect(1, 9, 24, 10, 0x2a5a78);
    p.rect(1, 9, 24, 2, 0x4a86a4);
    for (let x = 3; x < 25; x += 4) p.rect(x, 12, 2, 5, 0x173648);
  });
/** Winkekatze: wer vorbeigeht, dem winkt sie; k: Pfote oben oder unten */
const cat = (k: number): Pix =>
  draw(22, 28, (p) => {
    const W = [0x8a7c68, 0xc4b698, 0xeee4cc, 0xfffaec];
    p.ball(11, 19, 8, 9, W, 0.3);
    p.ball(11, 9, 7, 6, W, 0.3);
    p.tri(4, 6, 5, 0, 9, 4, W[2]);
    p.tri(18, 6, 17, 0, 13, 4, W[2]);
    p.rect(7, 8, 2, 1, LACK[0]);
    p.rect(13, 8, 2, 1, LACK[0]);
    p.rect(10, 10, 2, 1, CREDW[4]);
    p.rect(5, 14, 12, 2, CREDW[3]);
    p.disc(11, 16, 1, 1, YEL[1]);
    p.rect(8, 19, 7, 5, YEL[1]);
    p.rect(17, k ? 2 : 9, 4, 9, W[3]);
  });

// ---------------------------------------------------------------- Club

const mic = (): Pix =>
  draw(12, 50, (p) => {
    p.rect(5, 8, 2, 40, IRON[5]);
    p.rect(1, 47, 10, 3, IRON[3]);
    p.disc(6, 5, 3, 4, IRON[6]);
    p.rect(4, 9, 4, 3, LACK[4]);
  });
/** Ein Bildpunkt der LED-Wand (gefärbt wird er beim Zeichnen) */
const led = (): Pix =>
  draw(8, 8, (p) => {
    p.rect(1, 1, 6, 6, 0x1ffffff);
  }, false);
/** Traverse unter der Saaldecke */
const truss = (): Pix =>
  draw(64, 14, (p) => {
    p.rect(0, 0, 64, 2, IRON[4]);
    p.rect(0, 12, 64, 2, IRON[4]);
    p.rect(0, 0, 64, 1, IRON[6]);
    for (let x = 0; x < 64; x += 16) {
      p.line(x, 11, x + 8, 2, IRON[3]);
      p.line(x + 8, 2, x + 16, 11, IRON[3]);
    }
  }, false);
const spot = (): Pix =>
  draw(16, 20, (p) => {
    p.rect(3, 0, 10, 2, IRON[4]);
    p.rect(2, 2, 2, 9, IRON[4]);
    p.rect(12, 2, 2, 9, IRON[4]);
    p.ball(8, 11, 5, 7, IRON.slice(1, 5), 0.2);
    p.rect(4, 16, 8, 2, ICE[2]);
  });
/** Der Stuhl, auf dem sie sitzt */
const chair = (): Pix =>
  draw(26, 40, (p) => {
    p.rect(3, 0, 3, 38, PLANK[4]);
    p.rect(20, 0, 3, 38, PLANK[4]);
    p.rect(3, 0, 1, 38, PLANK[5]);
    for (const y of [3, 9, 15]) p.rect(4, y, 18, 3, PLANK[3]);
    p.rect(1, 21, 24, 4, PLANK[5]);
    p.rect(1, 25, 24, 2, PLANK[2]);
  });

// ---------------------------------------------------------------- Kai und Boot

/** Bordwand, 5 Einheiten lang (160 × 36): dunkelblau, ein weißer Streifen, die Laterne am Bug */
const hull = (): Pix =>
  draw(160, 36, (p) => {
    const B = [0x0a1626, 0x10243c, 0x183454, 0x24486e];
    for (let y = 0; y < 36; y++) {
      const x0 = y < 14 ? 0 : (y - 14) * 0.5,
        x1 = 160 - Math.max(0, y - 4) * 0.9;
      p.rect(x0, y, x1 - x0, 1, pick(B, 3 - y / 11));
    }
    p.rect(0, 2, 157, 2, 0x7a8896);
    p.rect(0, 5, 155, 1, RED[1]);
    p.rect(0, 0, 159, 2, PLANK[3]);
    for (const x of [24, 60, 96]) {
      p.disc(x, 9, 4, 6, LACK[3]);
      p.disc(x - 1, 8, 2, 3, LACK[5]);
      p.rect(x, 0, 1, 4, COCH[4]);
    }
    for (let x = 0; x < 140; x += 3) p.set(4 + x, 33 - (x % 2), 0x4a6a80);
  }, false);
const stern = (): Pix =>
  draw(72, 36, (p) => {
    p.rect(2, 0, 68, 34, 0x183454);
    p.rect(0, 0, 72, 2, PLANK[3]);
    p.rect(2, 2, 68, 2, 0x7a8896);
    p.rect(26, 6, 20, 28, LACK[3]);
    p.rect(26, 6, 20, 2, LACK[5]);
    p.rect(32, 10, 8, 2, RED[1]);
    p.disc(7, 9, 2, 2, RED[2]);
    p.disc(65, 9, 2, 2, GRN[2]);
  }, false);
const deck = (): Pix =>
  draw(64, 32, (p) => {
    for (let y = 0; y < 32; y++) p.rect(0, y, 64, 1, pick(PLANK, y % 8 === 0 ? 1 : 4 + (y % 8 === 1 ? 1 : 0)));
    for (let k = 0; k < 5; k++) p.rect(8 + k * 13, ((k * 11) % 4) * 8, 1, 8, PLANK[1]);
  }, false);
/** Steuerstand mit Scheibe */
const helm = (): Pix =>
  draw(52, 46, (p) => {
    p.rect(2, 22, 48, 24, 0x183454);
    p.rect(2, 22, 48, 2, PLANK[5]);
    p.tri(4, 22, 10, 2, 10, 22, ICE[0]);
    p.rect(10, 2, 34, 20, ICE[0]);
    p.tri(48, 22, 43, 2, 43, 22, ICE[0]);
    p.line(12, 18, 24, 4, ICE[1]);
    p.rect(9, 1, 35, 2, CHROME[4]);
    for (let a = 0; a < 30; a++) p.set(26 + Math.cos(a * 0.21) * 8, 32 + Math.sin(a * 0.21) * 8, COCH[4]);
    p.rect(8, 28, 6, 4, GRN[1]);
    p.rect(38, 28, 6, 4, AMB[1]);
  });
const ringbuoy = (): Pix =>
  draw(24, 24, (p) => {
    for (let y = 0; y < 24; y++) {
      for (let x = 0; x < 24; x++) {
        const d = Math.hypot(x - 11.5, y - 11.5);
        if (d > 6 && d < 11.5) p.set(x, y, Math.floor((Math.atan2(y - 11.5, x - 11.5) / Math.PI) * 4 + 4) % 2 ? 0xd8dce0 : 0xc83420);
      }
    }
  });
/** Boje mit Blitzlicht */
const buoy = (k: number): Pix =>
  draw(18, 34, (p) => {
    p.disc(9, 28, 8, 5, 0x7a1c14);
    p.tri(9, 6, 3, 26, 15, 26, 0xb43020);
    p.rect(6, 16, 6, 3, 0xd8d4c8);
    p.disc(9, 4, 3, 3, k ? RED[2] : RED[0]);
  });
/** Hafenkran in der Ferne: nur ein Umriss mit Lichtern */
const crane = (): Pix =>
  draw(120, 130, (p) => {
    const C = 0x0c0f1a;
    for (const x of [38, 66]) p.line(x, 129, x + 6, 40, C);
    for (const x of [39, 67]) p.line(x, 129, x + 6, 40, C);
    for (let y = 44; y < 126; y += 16) p.line(43, y, 68, y + 14, C);
    p.rect(34, 34, 44, 8, C);
    p.line(56, 34, 62, 4, C);
    p.line(2, 30, 118, 36, C);
    p.line(2, 31, 118, 37, C);
    p.line(62, 4, 6, 30, C);
    p.line(62, 4, 114, 35, C);
    p.rect(20, 32, 1, 46, C);
    p.rect(13, 78, 15, 8, C);
    p.disc(62, 3, 1, 1, RED[2]);
    p.disc(3, 29, 1, 1, RED[2]);
    p.disc(117, 35, 1, 1, RED[2]);
    p.rect(44, 36, 5, 3, AMB[1]);
  }, false);
/** Frachter auf Reede */
const ship = (): Pix =>
  draw(200, 54, (p) => {
    const C = 0x0d1120;
    p.rect(8, 34, 184, 20, C);
    p.tri(192, 34, 200, 34, 192, 53, C);
    p.rect(16, 8, 30, 27, C);
    p.rect(24, 2, 6, 8, C);
    for (let k = 0; k < 8; k++) p.rect(54 + k * 16, 34 - (6 + ((k * 7) % 3) * 6), 15, 18, [0x141026, 0x101a26, 0x1c1018][k % 3]);
    for (let y = 12; y < 30; y += 6) for (let x = 19; x < 44; x += 5) p.rect(x, y, 2, 2, (x * y) % 3 ? AMB[1] : ICE[1]);
    p.disc(27, 1, 1, 1, RED[2]);
    for (let x = 12; x < 190; x += 22) p.set(x, 36, AMB[2]);
  }, false);

/** Pfütze: dunkel, mit einem Rand, in dem sich eine Farbe fängt */
const pool = (N: Lamp): Pix =>
  draw(64, 40, (p) => {
    const R = mulberry32(5);
    for (let y = 0; y < 40; y++) {
      for (let x = 0; x < 64; x++) {
        const a = Math.atan2(y - 20, (x - 32) * 0.62);
        const r = Math.hypot((x - 32) / 31, (y - 20) / 19) * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 7));
        if (r < 0.95) p.set(x, y, r > 0.88 ? 0x1c2230 : (x * 3 + y * 7) % 31 < 2 && R() < 0.5 ? N[0] : 0x090c13);
      }
    }
  }, false);

export function neonSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {
    n_laden: shopDoor(),
    n_glas: pane(),
    n_led: led(),
    n_stahl: steelDoor(),
    n_zaun: hoarding(),
    n_krake: krakenGate(),
    n_gatter: quayGate(),

    n_kkonbini: box('KONBINI 24H', GRN),
    n_kwasch: neon('WASCHSALON', CYA, 2, 7),
    n_kpfand: neon('PFANDHAUS', AMB, 2),
    n_kbar: neon('BLAUER AAL', BLU, 2),
    n_kapo: box('APOTHEKE', GRN, 0xffffff, 1),
    n_kmarkt: neon('NACHTMARKT', RED, 3),
    n_kspiel: neon('SPIELHALLE', VIO, 3, 2),
    n_knudel: neon('NUDELN', AMB, 3),
    n_kclub: neon('KRAKE', MAG, 5),
    n_kkai: box('KAI 7', ICE, BLU[0], 2),
    n_kpark: box('PARKDECK P', BLU, 0xffffff, 2),
    n_ktattoo: neon('TATTOO', RED, 2),
    n_kbuehne: neon('NUR PERSONAL', RED, 1),
    n_kwc: neon('WC', GRN, 2),
    n_kgarderobe: neon('GARDEROBE', VIO, 1),
    n_ktanz: neon('TANZ BIS ZUM MORGEN', CYA, 1),
    n_kaus: box('AUSGANG', GRN, LACK[0], 1),
    n_kbarklein: neon('BAR', AMB, 3),
    n_kvip: neon('VIP', MAG, 2),
    n_khigh: neon('HIGHSCORE', YEL, 2),
    n_ksb: neon('SELBSTBEDIENUNG', ICE, 1),
    n_dcola: roofSign('ZING', 'EISKALTE LIMONADE', RED, ICE, 6),
    n_dhotel: roofSign('MOTEL MOND', 'ZIMMER FREI', VIO, YEL, 4),
    n_dneo: roofSign('NEO', 'BANK', CYA, MAG, 7),
    n_fisch: fishSign(),
    n_uhr0: clock(0),
    n_uhr1: clock(1),

    n_laterne: lamp(ICE),
    n_laterne2: lamp(AMB),
    n_lampr: lampion(26, 24, RED, TARP),
    n_lampo: lampion(20, 30, AMB, COCH),
    n_lampm: lampion(22, 20, MAG, TARP),
    n_lampc: lampion(20, 18, CYA, CTEAL),
    n_birne: shade(),
    n_roehre: strip(ICE),
    n_roehrev: strip(VIO),

    n_gas0: gas(0),
    n_gas1: gas(1),
    n_volt: volt(),
    n_rad: bike(),
    n_roller: scooter(),
    n_sack: bags(),
    n_karton: cartons(),
    n_kegel: cone(),
    n_auf1: stander(['UDON', 'NUR', '3.50'], AMB),
    n_auf2: stander(['BIER', 'KALT'], CYA),
    n_auf3: stander(['TANZ', 'BIS', '6 UHR'], MAG),
    n_kirsche: cherry(),
    n_strauch: shrub(),
    n_schirmr: parasol(TARP, 0xc4b49a),
    n_schirmt: parasol(CTEAL, 0x9ab0a8),

    n_topf: pot(),
    n_dampfkorb: steamer(),
    n_schuessel: bowl(),
    n_flaschen: bottles(),
    n_glasm: cocktail(MAG),
    n_glasc: cocktail(CYA),
    n_hockerr: stool(CREDW),
    n_hockert: stool(CTEAL),
    n_korb: basket(),
    n_katze0: cat(0),
    n_katze1: cat(1),

    n_mikro: mic(),
    n_traverse: truss(),
    n_spot: spot(),
    n_stuhl: chair(),

    n_bord: hull(),
    n_heck: stern(),
    n_deck: deck(),
    n_steuer: helm(),
    n_ring: ringbuoy(),
    n_boje0: buoy(0),
    n_boje1: buoy(1),
    n_kran: crane(),
    n_schiff: ship(),
    n_pfuetze: pool(MAG),
    n_pfuetzec: pool(CYA),
  };
  // was in zwei Bildern flackert oder läuft
  for (const k of [0, 1]) {
    s['n_vhotel' + k] = banner('HOTEL', MAG, CYA, k);
    s['n_vbar' + k] = banner('BAR', CYA, VIO, k);
    s['n_vnudel' + k] = banner('NUDELN', AMB, RED, k);
    s['n_vtattoo' + k] = banner('TATTOO', RED, AMB, k);
    s['n_vkaraoke' + k] = banner('KARAOKE', VIO, MAG, k);
    s['n_vsauna' + k] = banner('SAUNA', GRN, CYA, k);
    s['n_vspiel' + k] = banner('SPIEL', YEL, MAG, k);
    s['n_vpfand' + k] = banner('PFAND', AMB, GRN, k);
    s['n_kschale' + k] = bowlSign(k);
    s['n_kjoy' + k] = joySign(k);
    s['n_kreuz' + k] = cross(k);
    s['n_herz' + k] = heartSign(k);
  }
  for (const k of [0, 1, 2]) s['n_pfeil' + k] = arrowSign(k);
  return s;
}
