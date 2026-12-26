// Kacheln des Ringbahn-Zugs (Turmsturm, Etage 3): außen Nachtblau und Elfenbein mit goldenen Linien, innen fünf Wagen vom
// Gepäck bis zum Salon – und der Sims, auf dem er um den Turm fährt.
//
// Der Sims läuft: seine Kacheln liegen in Vierergruppen hintereinander (RUN in ids.ts), und der Shader verschiebt sie um den
// Weg, den der Zug zurückgelegt hat (uRun in gfx/shaders.ts). Eine Gruppe ist also ein Muster, das sich alle vier Felder wiederholt.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { HONEY, MAPLE, wing } from './bahnhof';
import { CHROME, GLOW, GOLD, IVORY, NERO, OX, STONE, bar, fan, full, furn, marble, pick, speckle, wood } from './erdgeschoss';
import { IRON, PEARL, SILVER, WALN, arc, folds, line0, silk, tiles } from './grandhotel';
import { T, TILE } from './ids';
import { INK, bevel } from './turm';

/** Zugblau, Mahagoni, grüner Plüsch, Leinen der Postsäcke */
export const BLUE = ramp('#070d28', '#0c1741', '#13245c', '#1d357c', '#30509e', '#5676c0');
const MAHO = ramp('#210b08', '#3c1610', '#5a2318', '#7a3524', '#9a4d32', '#bb6d4a');
const PLUSH = ramp('#0f2618', '#173b25', '#225236', '#316c48', '#478a5f');
const LINEN = ramp('#4c4434', '#6f654d', '#94886a', '#b5a988', '#d3c9a8', '#e9e1c6');
/** Straßenlicht tief unten */
const LAMPS = ['#7a4a14', '#e8a040', '#ffe0a0'].map((c) => emi(c));
const RED = ['#5a0c0a', '#e83020', '#ffb09a'].map((c) => emi(c));

/** Naht am unteren Rand der Wagenwände */
const skirting = (p: Pix, R: Col[], y = 27): void => {
  p.rect(0, y, TILE, TILE - y, pick(R, 1));
  p.rect(0, y, TILE, 1, pick(R, 4));
  line0(p);
};

// ---------------------------------------------------------------- Von außen

/** Blech: unten Blau mit goldenen Linien, auf Höhe der Fenster Elfenbein, oben die Dachkante; crest: mit dem Flügelrad */
const car = (kind: 'low' | 'crest' | 'band' | 'roof'): Pix =>
  full((p) => {
    if (kind === 'band') {
      for (let y = 0; y < TILE; y++) p.rect(0, y, TILE, 1, IVORY[y < 3 ? 5 : y < 22 ? 4 : 3]);
      p.rect(0, 26, TILE, 6, BLUE[3]);
      p.rect(0, 25, TILE, 1, GOLD[5]);
      p.rect(0, 28, TILE, 1, GOLD[4]);
      p.rect(0, 0, 1, TILE, IVORY[2]);
      p.rect(1, 0, 1, TILE, IVORY[5]);
      for (let y = 4; y < 24; y += 6) for (const x of [4, 28]) p.set(x, y, IVORY[2]);
      return;
    }
    if (kind === 'roof') {
      for (let y = 0; y < TILE; y++) p.rect(0, y, TILE, 1, SILVER[Math.max(0, Math.min(5, Math.round(0.5 + y / 9)))]);
      for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 1, 26, SILVER[1]);
      p.rect(0, 26, TILE, 3, BLUE[3]);
      p.rect(0, 26, TILE, 1, GOLD[5]);
      p.rect(0, 29, TILE, 3, IVORY[3]);
      return;
    }
    for (let y = 0; y < TILE; y++) p.rect(0, y, TILE, 1, BLUE[y < 5 ? 4 : y < 20 ? 3 : 2]);
    p.rect(0, 0, TILE, 1, BLUE[5]);
    for (const y of [3, 21]) p.rect(0, y, TILE, 1, GOLD[4]);
    p.rect(0, 5, TILE, 1, GOLD[2]);
    for (let x = 0; x < TILE; x += 16) for (let y = 8; y < 20; y += 5) p.set(x + 1, y, BLUE[5]);
    if (kind === 'crest') {
      wing(p, 16, 13, 6);
      p.rect(3, 13, 3, 1, GOLD[4]);
      p.rect(26, 13, 3, 1, GOLD[4]);
    }
    p.rect(0, 24, TILE, 8, IRON[1]);
    p.rect(0, 24, TILE, 1, IRON[4]);
    for (let x = 3; x < TILE; x += 9) p.rect(x, 26, 6, 3, IRON[0]);
    line0(p);
  });

// ---------------------------------------------------------------- Packwagen, Übergang

const van = (upper: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y += 8) {
      wood(p, MAPLE, upper ? 3 : 2, 9801 + y + (upper ? 40 : 0), 0, y, TILE, 7, false);
      p.rect(0, y + 7, TILE, 1, MAPLE[0]);
      p.rect(0, y, TILE, 1, MAPLE[4]);
    }
    for (const x of [0, 28]) {
      p.rect(x, 0, 4, TILE, IRON[3]);
      p.rect(x, 0, 1, TILE, IRON[5]);
      for (let y = 4; y < TILE; y += 9) p.set(x + 2, y, IRON[5]);
    }
    if (!upper) skirting(p, IRON);
  });
const vanFloor = full((p) => {
  for (let y = 0; y < TILE; y += 8) {
    wood(p, WALN, 2, 9804 + y, 0, y, TILE, 7, false);
    p.rect(0, y + 7, TILE, 1, WALN[0]);
  }
  const rng = mulberry32(9808);
  for (let k = 0; k < 12; k++) p.set(rng() * 32, rng() * 32, MAPLE[4]);
});
const mail = furn((p) => {
  const rng = mulberry32(9810);
  for (const [x, w] of [
    [0, 11],
    [10, 12],
    [21, 11],
  ]) {
    p.ball(x + w / 2, 24, w / 2 + 0.5, 7.5, LINEN, 0.4);
    p.rect(x + 1, 22 + rng() * 2, w - 2, 1, OX[4]);
    p.rect(x + w / 2 - 1, 16, 3, 3, LINEN[1]);
  }
});
const mailTop = full((p) => {
  p.rect(0, 0, TILE, TILE, LINEN[0]);
  for (const [x, y, r] of [
    [8, 8, 9],
    [24, 10, 8],
    [10, 24, 8],
    [25, 25, 8],
  ]) {
    p.ball(x, y, r, r, LINEN, 0.4);
    p.disc(x, y, 2, 2, LINEN[1]);
    p.disc(x, y, 1, 1, OX[4]);
  }
});
/** Übergang: Faltenbalg aus Leder zwischen Messingrahmen */
const bellows = full((p) => {
  for (let x = 0; x < TILE; x++) p.rect(x, 0, 1, TILE, NERO[[1, 2, 4, 5, 4, 2, 1, 0][x & 7]]);
  for (let x = 3; x < TILE; x += 8) for (let y = 4; y < TILE; y += 9) p.set(x, y, GOLD[3]);
});
const bellowsFloor = full((p) => {
  speckle(p, SILVER, 2, 9814, 0.1);
  for (let y = 0; y < TILE; y += 4) for (let x = (y >> 2) & 1 ? 0 : 4; x < TILE; x += 8) {
    p.rect(x, y + 1, 4, 1, SILVER[4]);
    p.rect(x + 1, y + 2, 4, 1, SILVER[0]);
  }
  p.rect(15, 0, 2, TILE, NERO[1]);
});

// ---------------------------------------------------------------- Dritte Klasse

const wood3 = (upper: boolean): Pix =>
  full((p) => {
    if (upper) {
      silk(p, IVORY, 4, 9820);
      p.rect(0, 26, TILE, 6, MAPLE[3]);
      p.rect(0, 26, TILE, 1, MAPLE[5]);
      return;
    }
    for (let x = 0; x < TILE; x += 6) {
      wood(p, MAPLE, 3, 9821 + x, x, 0, 5, TILE);
      p.rect(x + 5, 0, 1, TILE, MAPLE[1]);
      p.rect(x, 0, 1, TILE, MAPLE[5]);
    }
    p.rect(0, 13, TILE, 3, MAPLE[2]);
    p.rect(0, 13, TILE, 1, GOLD[4]);
    skirting(p, WALN, 28);
  });
const lino3 = full((p) => {
  speckle(p, OX, 2, 9826, 0.16);
  for (let y = 0; y < TILE; y += 8) for (let x = 0; x < TILE; x += 8) if (((x + y) >> 3) & 1) speckle(p, IVORY, 2, 9827 + x + y, 0.16, x, y, 8, 8);
});
const roof3 = (lamp: boolean): Pix =>
  full((p) => {
    for (let x = 0; x < TILE; x += 8) {
      silk(p, IVORY, 4, 9829 + x, x, 0, 7, TILE);
      p.rect(x + 7, 0, 1, TILE, IVORY[2]);
    }
    if (lamp) {
      p.disc(16, 16, 9, 9, GOLD[3]);
      p.disc(16, 16, 7.6, 7.6, PEARL[2]);
      p.disc(16, 16, 5, 5, PEARL[4]);
    }
  });
/** Bank aus Latten, von der Seite und von oben */
const seat3 = furn((p) => {
  p.rect(0, 16, TILE, 15, MAPLE[1]);
  for (let y = 17; y < 27; y += 3) {
    p.rect(0, y, TILE, 2, MAPLE[3]);
    p.rect(0, y, TILE, 1, MAPLE[5]);
  }
  for (const x of [0, 30]) p.rect(x, 16, 2, 15, IRON[3]);
  p.rect(0, 16, TILE, 1, GOLD[4]);
});
const seat3Top = full((p) => {
  p.rect(0, 0, TILE, TILE, MAPLE[0]);
  for (let x = 0; x < TILE; x += 4) {
    if (x === 12 || x === 16) continue;
    p.rect(x, 0, 3, TILE, MAPLE[3]);
    p.rect(x, 0, 1, TILE, MAPLE[5]);
  }
  p.rect(12, 0, 8, TILE, MAPLE[2]);
  p.rect(12, 0, 1, TILE, MAPLE[5]);
  p.rect(15, 0, 2, TILE, GOLD[4]);
  p.rect(19, 0, 1, TILE, MAPLE[0]);
});

// ---------------------------------------------------------------- Abteile

const cabinet = (upper: boolean): Pix =>
  full((p) => {
    wood(p, MAHO, 3, upper ? 9836 : 9835);
    if (upper) {
      // Gepäcknetz über den Sitzen
      p.rect(0, 14, TILE, 2, GOLD[4]);
      for (let y = 16; y < 25; y++) for (let x = 0; x < TILE; x++) if ((x + y) % 4 === 0 || (x - y + 64) % 4 === 0) p.set(x, y, LINEN[3]);
      p.rect(0, 25, TILE, 1, GOLD[3]);
      return;
    }
    bevel(p, 2, 1, 28, 22, MAHO[5], MAHO[0]);
    p.rect(4, 3, 24, 1, GOLD[4]);
    p.rect(4, 20, 24, 1, GOLD[4]);
    p.rect(4, 3, 1, 18, GOLD[4]);
    p.rect(27, 3, 1, 18, GOLD[3]);
    for (const [x, y] of [
      [4, 3],
      [24, 3],
      [4, 17],
      [24, 17],
    ]) p.rect(x, y, 4, 4, GOLD[3]);
    skirting(p, NERO, 26);
  });
/** Trennwand der Abteile: unten Mahagoni, oben Scheibe mit geätztem Stern */
const partition = full((p) => {
  wood(p, MAHO, 3, 9838);
  p.rect(3, 2, 26, 17, GOLD[4]);
  for (let y = 3; y < 18; y++) for (let x = 4; x < 28; x++) p.set(x, y, emi([0x2c2a22, 0x4a4332, 0x6b5f44][(x + y) % 19 < 4 ? 2 : (x + y) % 19 < 7 ? 1 : 0]));
  for (let k = 0; k < 8; k++) p.line(16, 10, 16 + Math.cos(k * 0.785) * 6, 10 + Math.sin(k * 0.785) * 6, emi('#d8b878'));
  skirting(p, NERO, 26);
});
const carpetC = full((p) => {
  speckle(p, PLUSH, 2, 9840, 0.14);
  for (let y = 0; y < TILE; y += 16) for (let x = 0; x < TILE; x += 16) {
    for (let k = 0; k < 5; k++) {
      p.rect(x + 8 - k, y + 3 + k, k * 2 + 1, 1, k & 1 ? HONEY[3] : PLUSH[1]);
      p.rect(x + 8 - k, y + 13 - k, k * 2 + 1, 1, k & 1 ? HONEY[3] : PLUSH[1]);
    }
    p.set(x + 8, y + 8, OX[4]);
  }
});
const plush = furn((p) => {
  p.rect(0, 16, TILE, 15, PLUSH[1]);
  folds(p, PLUSH, 3, 8, 0, 16, TILE, 10);
  p.rect(0, 16, TILE, 2, IVORY[5]);
  p.rect(0, 18, TILE, 1, IVORY[2]);
  for (let x = 4; x < TILE; x += 8) p.set(x, 21, GOLD[4]);
  p.rect(0, 26, TILE, 1, GOLD[4]);
  p.rect(0, 28, TILE, 3, MAHO[2]);
});
const plushTop = full((p) => {
  silk(p, PLUSH, 3, 9843);
  for (let y = 4; y < TILE; y += 8) for (let x = 4; x < TILE; x += 8) p.set(x, y, GOLD[4]);
  for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 1, TILE, PLUSH[1]);
  bevel(p, 0, 0, TILE, TILE, PLUSH[4], PLUSH[0]);
});

// ---------------------------------------------------------------- Speisewagen, Salon

/** Speisewagen: Rosenholz mit eingelegten Lilien; oben Seide in Honig */
const diner = (upper: boolean): Pix =>
  full((p) => {
    if (upper) {
      silk(p, HONEY, 4, 9846);
      for (let x = 0; x < TILE; x += 16) for (let k = 0; k < 3; k++) arc(p, x + 8, 22, 3 + k * 3, GOLD[k === 1 ? 4 : 3]);
      bar(p, 0, 29, TILE, 3);
      return;
    }
    wood(p, OX, 2, 9847);
    for (const x of [8, 24]) {
      p.rect(x, 6, 1, 17, GOLD[4]);
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.set(x + s * (0.6 + Math.sin(i * 0.34) * 4), 18 - i * 1.4, GOLD[3]);
      fan(p, x + 0.5, 8, 4, 5, GOLD, [IVORY[3], IVORY[3], IVORY[4], IVORY[4], IVORY[5]]);
    }
    p.rect(0, 1, TILE, 1, GOLD[4]);
    p.rect(0, 24, TILE, 1, GOLD[4]);
    skirting(p, NERO, 26);
  });
const dinerFloor = full((p) => {
  speckle(p, BLUE, 2, 9849, 0.12);
  for (let y = 0; y < TILE; y += 8) for (let x = 0; x < TILE; x += 8) {
    const o = ((x + y) >> 3) & 1;
    arc(p, x + 4, y + 4, 3, o ? GOLD[3] : BLUE[4], 0, 6.3);
    p.set(x + 4, y + 4, o ? OX[4] : GOLD[4]);
  }
});
const dinerRoof = (lamp: boolean): Pix =>
  full((p) => {
    silk(p, IVORY, 4, 9851);
    bevel(p, 1, 1, 30, 30, GOLD[4], GOLD[2]);
    for (let k = 0; k < 12; k++) p.line(16, 16, 16 + Math.cos(k * 0.5236) * 13, 16 + Math.sin(k * 0.5236) * 13, GOLD[k & 1 ? 2 : 3]);
    if (lamp) for (let k = 0; k < 4; k++) p.disc(16, 16, 10 - k * 2.4, 10 - k * 2.4, k === 0 ? GOLD[3] : PEARL[1 + k]);
    else p.disc(16, 16, 3, 3, GOLD[5]);
  });
/** Küche im Speisewagen: Kupfer, Herd, Spüle */
const galley = furn((p) => {
  p.rect(0, 16, TILE, 15, CHROME[3]);
  bevel(p, 1, 18, 14, 12, CHROME[6], CHROME[1]);
  bevel(p, 17, 18, 14, 12, CHROME[6], CHROME[1]);
  p.rect(3, 21, 10, 5, INK);
  for (let x = 4; x < 12; x += 2) p.set(x, 25, RED[1]);
  p.rect(22, 20, 4, 1, CHROME[1]);
  p.rect(0, 16, TILE, 2, CHROME[5]);
});
/** Salon: Lack in Nachtblau mit einer silbernen Bahn, die den Turm umkreist; oben Spiegel */
const lounge = (kind: 0 | 1 | 'up'): Pix =>
  full((p) => {
    if (kind === 'up') {
      silk(p, BLUE, 2, 9856);
      const rng = mulberry32(9857);
      for (let k = 0; k < 16; k++) p.set(rng() * 32, rng() * 26, GLOW[2 + Math.floor(rng() * 2)]);
      p.rect(0, 28, TILE, 4, SILVER[3]);
      p.rect(0, 28, TILE, 1, SILVER[5]);
      return;
    }
    silk(p, BLUE, 2, 9858 + kind);
    if (kind === 1) {
      for (let k = 0; k < 4; k++) arc(p, 16, 24, 6 + k * 4.4, SILVER[k & 1 ? 3 : 4], 0, Math.PI);
      p.rect(14, 6, 4, 18, SILVER[3]);
      p.rect(12, 12, 8, 12, SILVER[3]);
      p.rect(14, 6, 1, 18, SILVER[5]);
      p.rect(15, 1, 2, 5, SILVER[5]);
    } else {
      for (const x of [6, 15, 24]) {
        p.rect(x, 2, 2, 22, SILVER[2]);
        p.rect(x, 2, 1, 22, SILVER[4]);
      }
    }
    p.rect(0, 24, TILE, 1, SILVER[5]);
    skirting(p, NERO, 26);
  });
const loungeFloor = (alt: boolean): Pix =>
  full((p) => {
    marble(p, alt ? BLUE : SILVER, alt ? 2 : 3, alt ? 9863 : 9862, alt ? [BLUE[1], BLUE[4], SILVER[3]] : [SILVER[1], SILVER[4], BLUE[4]], 2);
    p.rect(0, 0, TILE, 1, SILVER[1]);
    p.rect(0, 0, 1, TILE, SILVER[1]);
  });
const loungeRoof = (lamp: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(BLUE, 2 + ((x * 2 + y) % 23 < 4 ? 1 : 0)));
    bevel(p, 0, 0, TILE, TILE, SILVER[4], SILVER[1]);
    if (lamp) for (let k = 0; k < 5; k++) p.disc(16, 16, 13 - k * 2.6, 13 - k * 2.6, k === 0 ? SILVER[4] : k === 1 ? BLUE[3] : PEARL[k]);
    else for (const [x, y] of [
      [8, 9],
      [22, 6],
      [15, 18],
      [26, 24],
      [6, 25],
    ]) p.set(x, y, GLOW[3]);
  });
const couch = furn((p) => {
  p.rect(0, 16, TILE, 15, IVORY[2]);
  folds(p, IVORY, 4, 10, 0, 16, TILE, 11);
  p.rect(0, 16, TILE, 1, IVORY[5]);
  p.rect(0, 27, TILE, 1, SILVER[5]);
  p.rect(0, 28, TILE, 3, BLUE[1]);
});
const couchTop = full((p) => {
  silk(p, IVORY, 3, 9868);
  for (let x = 0; x < TILE; x += 11) p.rect(x, 0, 1, TILE, IVORY[1]);
  bevel(p, 0, 0, TILE, TILE, IVORY[5], IVORY[1]);
});
const barS = furn((p) => {
  p.rect(0, 16, TILE, 15, SILVER[2]);
  for (let x = 0; x < TILE; x++) p.rect(x, 19, 1, 9, SILVER[[1, 2, 3, 4, 5, 4, 3, 2][x & 7]]);
  p.rect(0, 16, TILE, 2, BLUE[4]);
  p.rect(0, 18, TILE, 1, PEARL[3]);
  p.rect(0, 28, TILE, 3, BLUE[1]);
});

// ---------------------------------------------------------------- Der Sims rings um den Turm (läuft)

/** Gleis und Abdeckung: k = Feld der Gruppe; row 0 = nah am Zug, 1 = Schiene, 2 = Laufsteg */
const ledge = (row: number, k: number): Pix =>
  full((p) => {
    const rng = mulberry32(9880 + row * 10 + k);
    if (row === 2) {
      speckle(p, STONE, 3, 9880, 0.12);
      p.rect(0, 0, 1, TILE, STONE[1]);
      p.rect(16, 0, 1, TILE, STONE[2]);
      if (k === 0) {
        p.rect(8, 8, 16, 16, IRON[1]);
        for (let y = 9; y < 23; y += 3) p.rect(9, y, 14, 1, IRON[4]);
      }
      if (k === 2) p.rect(4, 13, 24, 5, HONEY[3]);
      return;
    }
    p.rect(0, 0, TILE, TILE, STONE[0]);
    for (let n = 0; n < 150; n++) p.rect(rng() * 32, rng() * 32, 2, 2, STONE[1 + Math.floor(rng() * 2)]);
    for (const x of [2, 18]) {
      wood(p, WALN, 1, 9890 + x + k, x, 0, 9, TILE);
      p.rect(x, 0, 1, TILE, WALN[3]);
    }
    if (row === 1) {
      p.rect(0, 13, TILE, 6, INK);
      p.rect(0, 14, TILE, 3, SILVER[3]);
      p.rect(0, 14, TILE, 1, SILVER[5]);
      if (k === 3) p.rect(12, 11, 7, 10, IRON[3]);
    } else if (k === 1) {
      p.rect(9, 20, 12, 8, IRON[3]);
      bevel(p, 9, 20, 12, 8, IRON[5], IRON[1]);
      p.rect(13, 23, 3, 2, RED[1]);
    }
  });
/** Brüstung: Pfeiler mit Laterne, dazwischen gefächertes Gitter; top: ihre Krone */
const parapet = (k: number, top: boolean): Pix =>
  full((p) => {
    if (top) {
      speckle(p, STONE, 4, 9900, 0.1);
      p.rect(0, 2, TILE, 1, STONE[5]);
      p.rect(0, 28, TILE, 2, STONE[2]);
      if (k === 0) {
        p.rect(6, 6, 20, 20, GOLD[2]);
        p.disc(16, 16, 8, 8, LAMPS[1]);
        p.disc(16, 16, 5, 5, LAMPS[2]);
      } else p.rect(0, 0, 1, TILE, STONE[1]);
      return;
    }
    tiles(p, STONE, 3, 16, 8, 9902, 0, 0, TILE, TILE, true);
    if (k === 0) {
      p.rect(6, 0, 20, TILE, STONE[4]);
      bevel(p, 6, 0, 20, TILE, STONE[5], STONE[1]);
      p.rect(14, 4, 4, 20, GOLD[4]);
      p.rect(14, 4, 1, 20, GOLD[5]);
    } else {
      p.rect(0, 5, TILE, 20, NERO[0]);
      fan(p, 16, 25, 15, 9, GOLD, [NERO[0], NERO[1], NERO[1], NERO[2], NERO[2]]);
      p.rect(0, 4, TILE, 1, GOLD[4]);
      p.rect(0, 25, TILE, 1, GOLD[4]);
    }
  });

export function zugTiles(list: Pix[]): void {
  const put: Record<number, Pix> = {
    [T.E3_CAR]: car('low'),
    [T.E3_CAR_CREST]: car('crest'),
    [T.E3_CAR_BAND]: car('band'),
    [T.E3_CAR_ROOF]: car('roof'),
    [T.E3_VAN]: van(false),
    [T.E3_VAN_UP]: van(true),
    [T.E3_VAN_FLOOR]: vanFloor,
    [T.E3_MAIL]: mail,
    [T.E3_MAIL_TOP]: mailTop,
    [T.E3_BELLOWS]: bellows,
    [T.E3_BELLOWS_FLOOR]: bellowsFloor,
    [T.E3_WOOD3]: wood3(false),
    [T.E3_WOOD3_UP]: wood3(true),
    [T.E3_LINO3]: lino3,
    [T.E3_ROOF3]: roof3(false),
    [T.E3_ROOF3_LAMP]: roof3(true),
    [T.E3_SEAT3]: seat3,
    [T.E3_SEAT3_TOP]: seat3Top,
    [T.E3_COMP]: cabinet(false),
    [T.E3_COMP_UP]: cabinet(true),
    [T.E3_COMP_GLASS]: partition,
    [T.E3_COMP_FLOOR]: carpetC,
    [T.E3_PLUSH]: plush,
    [T.E3_PLUSH_TOP]: plushTop,
    [T.E3_DINER]: diner(false),
    [T.E3_DINER_UP]: diner(true),
    [T.E3_DINER_FLOOR]: dinerFloor,
    [T.E3_DINER_ROOF]: dinerRoof(false),
    [T.E3_DINER_LAMP]: dinerRoof(true),
    [T.E3_GALLEY]: galley,
    [T.E3_LOUNGE]: lounge(0),
    [T.E3_LOUNGE2]: lounge(1),
    [T.E3_LOUNGE_UP]: lounge('up'),
    [T.E3_LOUNGE_FLOOR]: loungeFloor(false),
    [T.E3_LOUNGE_FLOOR2]: loungeFloor(true),
    [T.E3_LOUNGE_ROOF]: loungeRoof(false),
    [T.E3_LOUNGE_LAMP]: loungeRoof(true),
    [T.E3_COUCH]: couch,
    [T.E3_COUCH_TOP]: couchTop,
    [T.E3_BARS]: barS,
  };
  for (let k = 0; k < 4; k++) {
    for (let row = 0; row < 3; row++) put[T.E3_RUN + row * 4 + k] = ledge(row, k);
    put[T.E3_RUN + 12 + k] = parapet(k, false);
    put[T.E3_RUN + 16 + k] = parapet(k, true);
  }
  for (const [i, p] of Object.entries(put)) list[+i] = p;
}
