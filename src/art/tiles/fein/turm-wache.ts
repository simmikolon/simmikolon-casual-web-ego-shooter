// Corvin Tower, zwei Etagen Stahl: die Sicherheitszentrale im zwanzigsten Stock (Blaugrau, Gitter, Bernstein) und der Aufzugsmaschinenraum im
// sechsunddreißigsten (dunkler Ziegel, Ocker, Fett und Messing).
import { emi, hex, Pix, ramp } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { POLISHED, T, WET } from '../ids';
import { schrift } from '../../deko/buero';
import { fahnen, flaeche, lache, platte, schwall, ton } from './buero-werk';
import { spiegel } from './krypta-boeden';
import { rauschen } from './meissel';
import type { Fein } from './werk';

const EPOXID = ramp('#0d1116', '#161c23', '#212a33', '#2e3944', '#3e4b57', '#53626f');
const PANZER = ramp('#0f141a', '#1a222b', '#28333f', '#394755', '#4f5f6e', '#6c7d8c', '#93a4b2');
const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const GELB = ramp('#2e2206', '#56400b', '#866413', '#b58a1e', '#dcb23a', '#f6da7a');
const HAUT = ramp('#3a3634', '#625a53', '#8a7f73', '#aa9f90', '#c5bcab');
const KOHLE = ramp('#050505', '#0c0c0e', '#17181b', '#26282c', '#3b3e44', '#565a61');
const HOLZ = ramp('#1c0f08', '#33200f', '#4f3319', '#6d4a27');
const ZIEGEL = ramp('#150c0a', '#241512', '#38211b', '#4e2f26', '#674033', '#825644');
const OCKER = ramp('#201505', '#3b280a', '#5d4112', '#82601f', '#a88136', '#caa55a');
const MESSING = ramp('#3d2a0e', '#6b4c19', '#9a7126', '#c8983a', '#ecc664', '#fff0b0');
const SCHWARZ = hex('#050608');

const schraffur = (p: Pix, y0: number, y1: number, k: (x: number, y: number) => number): void => {
  for (let y = y0; y < y1; y++) for (let x = 0; x < 64; x++) if (k(x, y) > 0.18) p.set(x, y, (x + y) % 16 < 8 ? GELB[3] : SCHWARZ);
};
/** schneidet ein Bild von zwei (oder mehr) Schritt Höhe in Kacheln */
const teile = (male: () => Pix): ((n: number) => Pix) => {
  let g: Pix | null = null;
  return (n) => {
    g ??= male();
    const o = new Pix(64, 64);
    o.d.set(g.d.subarray(n * 64 * 64 * 4, (n + 1) * 64 * 64 * 4));
    return o;
  };
};

// ---------------------------------------------------------------- Sicherheit

/** Gegossener Boden, blank; `art` 1: Blut, 2: die Linie, vor der man stehen bleibt */
function epoxid(art: 0 | 1 | 2): Pix {
  const a = rauschen(2201, 3),
    b = rauschen(2202, 28);
  const p = flaeche(EPOXID, (x, y) => 0.5 + (a(x, y) - 0.5) * 0.26 + (b(x, y) - 0.5) * 0.08 - (x === 0 || y === 0 ? 0.2 : 0));
  if (art === 2) schraffur(p, 24, 40, b);
  if (art === 1) schwall(p, 32, 30, 16, 2209);
  return spiegel(p, POLISHED);
}
/** Panzerplatten, genietet; `art` 0: am Fuß, 1: darüber, mit bernsteinfarbener Leuchtleiste, 2: Kugeln schlugen ein, 3: glatt */
function panzer(art: 0 | 1 | 2 | 3): Pix {
  const k = rauschen(2211, 22),
    a = rauschen(2212, 4);
  const p = flaeche(PANZER, () => 0.1);
  platte(p, 0, 0, 63, 63, PANZER, 0.5, k);
  for (let y = 2; y < 61; y++) for (let x = 2; x < 61; x++) if (a(x, y) > 0.64) p.set(x, y, PANZER[2]);
  for (const x of [5, 57]) for (const y of [5, 31, 57]) p.disc(x, y, 2, 2, PANZER[6]), p.set(x + 1, y + 1, PANZER[0]);
  if (art === 0 || art === 2) {
    p.rect(0, 46, 64, 2, PANZER[0]), schraffur(p, 54, 62, k);
    schrift(p, art === 2 ? 'S-20' : 'SEC', 20, 14, 1, () => PANZER[5]);
  } else if (art === 1) p.rect(0, 28, 64, 8, SCHWARZ), p.rect(2, 30, 60, 3, emi('#e0982a')), p.rect(2, 33, 60, 1, emi('#7a4a10'));
  if (art === 2) for (const [x, y] of [[16, 34], [25, 29], [33, 37], [41, 31], [50, 36]]) p.disc(x, y, 3, 3, PANZER[1]), p.disc(x, y, 1.6, 1.6, SCHWARZ), p.set(x - 2, y - 2, PANZER[6]);
  fahnen(p, 2215 + art, 0.24);
  return p;
}
/** Zelle, zwei Schritt hoch: Gitterstäbe, dahinter steht einer im Dunkeln und hält sich fest; `offen`: er ist nicht mehr darin */
const zelle = (offen: boolean): Pix => {
  const k = rauschen(offen ? 2222 : 2221, 20);
  const p = new Pix(64, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) p.set(x, y, ton(KOHLE, 0.28 - Math.abs(x - 32) * 0.004 + (k(x, y & 63) - 0.5) * 0.16 + (y > 112 ? 0.12 : 0), x, y));
  if (!offen) {
    // nur, was das Licht erreicht: Stirn, Augen, Hände
    p.ball(33, 47, 9, 11, ramp('#0c0c0e', '#26231f', '#4a433c', '#6e655a')), p.disc(29, 46, 1.8, 1.8, emi('#ffd27a')), p.disc(37, 46, 1.8, 1.8, emi('#ffd27a')), p.rect(29, 53, 9, 2, SCHWARZ);
    p.capsule(33, 64, 33, 112, 11, 9, KOHLE);
  } else {
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) p.rect(10 + (j % 3) * 15 + i * 2, 30 + Math.floor(j / 3) * 14, 1, 8, HAUT[2]), i === 3 && p.line(8 + (j % 3) * 15, 37 + Math.floor(j / 3) * 14, 19 + (j % 3) * 15, 31 + Math.floor(j / 3) * 14, HAUT[2]);
    p.capsule(14, 116, 42, 118, 5, 4, KOHLE), p.ball(50, 117, 5, 5, HAUT);
  }
  for (const x of [4, 15, 26, 37, 48, 59]) {
    const bieg = offen && (x === 26 || x === 37) ? (y: number): number => (x === 26 ? -1 : 1) * Math.sin((Math.max(0, Math.min(1, (y - 20) / 90))) * 3.14) * 9 : (): number => 0;
    for (let y = 8; y < 122; y++) {
      const X = x + bieg(y);
      p.rect(X - 2, y, 4, 1, STAHL[3]), p.set(X - 2, y, STAHL[6]), p.set(X + 1, y, STAHL[1]);
    }
  }
  for (const y of [0, 62, 118]) platte(p, 0, y, 64, 9, PANZER, 0.6, k);
  if (!offen) for (const x of [14, 48]) for (let i = 0; i < 4; i++) p.capsule(x - 3, 68 + i * 3, x + 3, 69 + i * 3, 1.3, 1.1, HAUT);
  for (const [x, l] of [[17, 22], [49, 30]]) p.rect(x, 80, 2, l, hex('#5e1014'));
  p.rect(24, 3, 16, 4, SCHWARZ), p.rect(26, 4, 12, 2, emi(offen ? '#3ad0e8' : '#ffb02a'));
  return p;
};
const gitterZu = teile(() => zelle(false)),
  gitterAuf = teile(() => zelle(true));
/** Vier Überwachungsschirme je Kachel: leere Gänge, Rauschen – und auf einem steht jemand zu dicht vor der Kamera */
function schirme(n: number): Pix {
  const rng = mulberry32(2231 + n * 13);
  const p = new Pix(64, 64);
  p.rect(0, 0, 64, 64, KOHLE[1]);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const x = i * 32 + 2,
      y = j * 32 + 2,
      art = (i + j * 2 + n * 3) % 6;
    platte(p, x - 1, y - 1, 30, 30, PANZER, 0.34), p.rect(x + 2, y + 2, 24, 20, emi('#0a2a30'));
    for (let v = 0; v < 20; v++) for (let u = 0; u < 24; u++) {
      const z = v % 2 ? 1 : 0.8;
      let h = 0.2;
      if (art === 0) h = rng() * 0.9;
      else if (art < 5) {
        const t = Math.max(Math.abs(u - 12) / 12, Math.abs(v - 9) / 10);
        h = t < 0.3 ? 0.1 : 0.2 + t * 0.4 + (Math.floor(Math.log(t + 0.01) * 6) & 1 ? 0.12 : 0);
        if (art === 2 && Math.hypot((u - 12) / 4, (v - 12) / 8) < 1) h = 0.02;
        if (art === 4 && Math.hypot((u - 15) / 8, (v - 10) / 10) < 1) h = Math.hypot(u - 12, v - 8) < 1.6 || Math.hypot(u - 18, v - 8) < 1.6 ? 1 : 0.05;
      } else h = (u + v) % 7 < 1 ? 0.8 : 0.1;
      p.set(x + 2 + u, y + 2 + v, emi(ramp('#041418', '#0a2e36', '#135460', '#268898', '#5fd0dc', '#c8fbff')[clamp(Math.floor(h * z * 6), 0, 5)]));
    }
    p.rect(x + 3, y + 24, 9, 2, SCHWARZ), p.disc(x + 24, y + 25, 1.4, 1.4, emi(art === 0 ? '#ffb02a' : '#37c8a0'));
  }
  return p;
}
/** Das Pult: schräg, voller Tasten; von vorn Blech mit Lüftung */
const pult = (oben: boolean): Pix => {
  const k = rauschen(2241, 24),
    rng = mulberry32(2242);
  const p = new Pix(64, 64);
  platte(p, 0, 0, 64, 64, PANZER, oben ? 0.42 : 0.34, k);
  if (!oben) {
    for (let y = 16; y < 40; y += 4) p.rect(8, y, 48, 2, SCHWARZ);
    p.rect(0, 4, 64, 2, emi('#e0982a')), schraffur(p, 52, 60, k);
    return p;
  }
  for (const x of [5, 36]) p.rect(x, 5, 23, 17, SCHWARZ), p.rect(x + 2, 7, 19, 13, emi('#0c3a44')), p.rect(x + 4, 9, 11, 1, emi('#8af0ff')), p.rect(x + 4, 12, 7, 1, emi('#8af0ff')), p.rect(x + 4, 15, 13, 1, emi('#ffb02a'));
  for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) p.rect(4 + i * 6, 28 + j * 7, 4, 4, rng() < 0.3 ? emi(rng() < 0.6 ? '#3ad0e8' : '#ffb02a') : PANZER[5]);
  p.disc(14, 58, 11, 4, hex('#3e090d')), p.disc(13, 57, 7, 2.4, hex('#5e1014'));
  return p;
};
/** Waffenschrank, zwei Schritt hoch: Gewehre hinter Glas; `leer`: die Scheibe ist fort, die Gewehre auch */
const schrank = (leer: boolean): Pix => {
  const k = rauschen(2251, 22);
  const p = new Pix(64, 128);
  platte(p, 0, 0, 64, 128, PANZER, 0.4, k), p.rect(5, 8, 54, 104, KOHLE[2]), p.rect(5, 8, 54, 2, KOHLE[0]);
  p.rect(5, 30, 54, 4, PANZER[3]), p.rect(5, 92, 54, 5, PANZER[3]), p.rect(5, 30, 54, 1, PANZER[6]);
  for (let i = 0; i < 4; i++) {
    const x = 13 + i * 13;
    if (leer && i !== 2) continue;
    p.rect(x - 1, 14, 3, 48, KOHLE[5]), p.rect(x - 1, 14, 1, 48, STAHL[5]), p.rect(x - 3, 48, 7, 24, KOHLE[4]), p.rect(x - 3, 48, 1, 24, STAHL[4]), p.rect(x + 3, 58, 4, 12, KOHLE[3]), p.capsule(x, 74, x + 1, 90, 3, 4, HOLZ), p.rect(x - 2, 12, 5, 4, KOHLE[3]);
  }
  if (leer) {
    for (const [a, b, c, d] of [[5, 8, 20, 26], [58, 40, 44, 58], [5, 108, 24, 96]]) p.line(a, b, c, d, hex('#a8d0dc'));
    for (let i = 0; i < 14; i++) p.rect(8 + ((i * 17) % 48), 107 + (i % 4), 3, 1, hex('#8fb8c4'));
    for (const [x, l] of [[30, 40], [38, 24]]) p.rect(x, 50, 2, l, hex('#5e1014'));
  } else for (let y = 9; y < 110; y++) p.set(8 + (y >> 1), y, hex('#4f6a78')), p.set(9 + (y >> 1), y, hex('#3a505c'));
  p.rect(20, 115, 24, 7, SCHWARZ), p.rect(22, 117, 20, 3, emi(leer ? '#3ad0e8' : '#ffb02a'));
  return p;
};
const waffenVoll = teile(() => schrank(false)),
  waffenLeer = teile(() => schrank(true));
/** Decke: Kabelrinnen und schwarzes Blech */
const rinnen = (): Pix => {
  const k = rauschen(2261, 20);
  const p = flaeche(EPOXID, (x, y) => 0.2 + (k(x, y) - 0.5) * 0.14);
  for (const x of [8, 40]) for (let y = 0; y < 64; y++) for (let i = 0; i < 14; i++) p.set(x + i, y, i === 0 || i === 13 ? STAHL[3] : y % 16 < 2 ? STAHL[2] : [KOHLE[3], hex('#14343e'), KOHLE[2], hex('#4a3410')][(i >> 1) % 4]);
  return p;
};

// ---------------------------------------------------------------- Maschinenraum

/** Riffelblech, fettig; `art` 1: Öl steht darauf, 2: gelbe Kante */
function riffel(art: 0 | 1 | 2): Pix {
  const a = rauschen(2301, 4),
    b = rauschen(2302, 24);
  const p = flaeche(STAHL, (x, y) => 0.36 + (a(x, y) - 0.5) * 0.24 + (b(x, y) - 0.5) * 0.1 - (x === 0 || y === 0 ? 0.24 : 0));
  for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) {
    const um = ((x + y) >> 3) & 1;
    for (let i = 0; i < 5; i++) p.set(x + 1 + i, y + (um ? 1 + i : 5 - i), STAHL[a(x, y) > 0.5 ? 4 : 5]), p.set(x + 2 + i, y + (um ? 1 + i : 5 - i), STAHL[1]);
  }
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (b(x + 9, y + 5) + a(x, y) * 0.4 > 1.1) p.set(x, y, ton(OCKER, 0.34, x, y));
  if (art === 2) for (let y = 0; y < 64; y++) for (let x = 20; x < 44; x++) if (b(x, y) > 0.24) p.set(x, y, (x + y) % 32 < 16 ? GELB[3] : SCHWARZ);
  if (art === 1) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (a(x + 30, y + 21) > 0.44) {
    const i = (y * 64 + x) * 4;
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * [0.4, 0.36, 0.34][c]);
    p.d[i + 3] = WET;
  }
  return p;
}
/** Ziegel, im Lauf der Jahre schwarz vom Fett; `art` 1: ohne Sockel, 2: eine Schiene mit Halterungen, 3: Blut */
function ziegel(art: 0 | 1 | 2 | 3): Pix {
  const a = rauschen(2311, 4),
    b = rauschen(2312, 24);
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const reihe = y >> 3,
      X = (x + (reihe & 1) * 8) & 63,
      fuge = y % 8 === 7 || X % 16 === 15,
      stein = ((reihe * 5 + (X >> 4) * 3) % 7) / 7;
    p.set(x, y, fuge ? ton(KOHLE, 0.5 + (b(x, y) - 0.5) * 0.3, x, y) : ton(ZIEGEL, 0.36 + stein * 0.22 + (b(x, y) - 0.5) * 0.18 + (a(x, y) - 0.5) * 0.3 + (y % 8 === 0 ? 0.1 : 0), x, y));
  }
  if (art === 0 || art === 3) {
    for (let y = 36; y < 64; y++) for (let x = 0; x < 64; x++) if (b(x, y) + a(x, y) * 0.3 > 0.3) p.set(x, y, ton(OCKER, 0.5 + (b(x, y) - 0.5) * 0.16 - (y === 36 ? -0.3 : 0) - (y % 8 === 7 ? 0.14 : 0), x, y));
  }
  if (art === 2) {
    for (const x of [14, 44]) p.rect(x, 0, 7, 64, STAHL[3]), p.rect(x, 0, 2, 64, STAHL[6]), p.rect(x + 5, 0, 2, 64, STAHL[1]);
    for (const y of [10, 42]) platte(p, 8, y, 48, 8, STAHL, 0.5, b), p.disc(17, y + 4, 2, 2, STAHL[1]), p.disc(47, y + 4, 2, 2, STAHL[1]);
  }
  fahnen(p, 2315 + art, 0.5);
  if (art === 3) schwall(p, 30, 24, 14, 2319);
  return p;
}
/** Windenmotor, von der Seite: Rippen, Typenschild, die Trommel mit aufgewickeltem Seil; von oben das Lager */
const motor = (oben: boolean): Pix => {
  const k = rauschen(2321, 22);
  const p = flaeche(OCKER, (x, y) => 0.56 - (oben ? 0 : (y / 64) * 0.24) + (k(x, y) - 0.5) * 0.16);
  if (oben) {
    for (let y = 8; y < 56; y++) for (let x = 0; x < 64; x++) p.set(x, y, ton(STAHL, Math.sin(((y - 7) / 49) * Math.PI) * 0.76 + (y % 4 < 2 ? 0.08 : -0.1), x, y));
    for (const x of [0, 56]) platte(p, x, 0, 8, 64, OCKER, 0.62, k);
    lache(p, 30, 40, 8, 2325);
    return p;
  }
  platte(p, 0, 50, 64, 14, KOHLE, 0.6, k);
  p.disc(32, 27, 24, 23, STAHL[1]), p.disc(32, 27, 22, 21, STAHL[3]);
  for (let r = 20; r > 9; r -= 3) p.disc(32, 27, r, r * 0.96, STAHL[r % 2 ? 4 : 2]);
  for (let i = 0; i < 6; i++) p.capsule(32, 27, 32 + Math.cos(i * 1.047) * 19, 27 + Math.sin(i * 1.047) * 18, 1.8, 1.8, OCKER);
  p.ball(32, 27, 6, 6, MESSING), p.rect(2, 4, 14, 8, MESSING[3]), p.rect(4, 6, 10, 1, SCHWARZ), p.rect(4, 9, 7, 1, SCHWARZ);
  p.disc(56, 8, 2.6, 2.6, emi('#ffb02a'));
  return p;
};
/** Relaisschrank, zwei Schritt hoch: hinter dem Glas klappern die Schütze, jedes Stockwerk eine Reihe */
const relais = teile(() => {
  const k = rauschen(2331, 22),
    rng = mulberry32(2332);
  const p = new Pix(64, 128);
  platte(p, 0, 0, 64, 128, OCKER, 0.46, k), p.rect(5, 8, 54, 92, SCHWARZ);
  for (let j = 0; j < 7; j++) {
    p.rect(6, 11 + j * 13, 52, 10, KOHLE[2]);
    for (let i = 0; i < 6; i++) platte(p, 8 + i * 8, 12 + j * 13, 6, 7, MESSING, 0.4 + rng() * 0.3), rng() < 0.3 && p.rect(10 + i * 8, 15 + j * 13, 2, 2, emi(rng() < 0.6 ? '#7ae8ff' : '#ffc040'));
  }
  for (const x of [14, 31, 49]) for (let y = 8; y < 100; y += 1) if ((y >> 2) & 1) p.set(x, y, [hex('#2a6a7a'), MESSING[2], hex('#7a5418')][x % 3]);
  p.rect(10, 105, 44, 9, KOHLE[3]), schrift(p, 'LIFT 4', 15, 106, 1, () => MESSING[4]);
  p.rect(0, 120, 64, 8, KOHLE[2]);
  return p;
});
/** Decke: Träger, dazwischen das Dunkel, und Laufschienen für den Kran */
const traeger = (): Pix => {
  const k = rauschen(2341, 20);
  const p = flaeche(KOHLE, (x, y) => 0.24 + (k(x, y) - 0.5) * 0.16);
  for (let y = 0; y < 64; y++) for (let x = 22; x < 42; x++) p.set(x, y, ton(OCKER, (x < 25 ? 0.62 : x > 38 ? 0.2 : x > 29 && x < 35 ? 0.24 : 0.42) + (k(x, y) - 0.5) * 0.14, x, y));
  for (const y of [10, 42]) for (const x of [27, 37]) p.disc(x, y, 1.6, 1.6, OCKER[5]);
  return p;
};
/** I-Träger, senkrecht */
const pfosten = (): Pix => {
  const k = rauschen(2351, 22);
  const p = flaeche(OCKER, (x, y) => (x < 12 || x > 51 ? 0.58 : x < 15 || x > 48 ? 0.1 : 0.34) + (k(x, y) - 0.5) * 0.18);
  for (const y of [8, 40]) for (const x of [6, 57]) p.disc(x, y, 2.4, 2.4, OCKER[5]), p.set(x + 1, y + 1, OCKER[0]);
  for (let y = 46; y < 58; y++) for (let x = 0; x < 64; x++) if ((x < 12 || x > 51) && k(x, y) > 0.2) p.set(x, y, (x + y) % 12 < 6 ? GELB[4] : SCHWARZ);
  return p;
};

export const turmWacheFein: Fein = {
  [T.TU_SI_BODEN]: () => epoxid(0),
  [T.TU_SI_BLUT]: () => epoxid(1),
  [T.TU_SI_LINIE]: () => epoxid(2),
  [T.TU_SI_WAND0]: () => panzer(0),
  [T.TU_SI_WAND1]: () => panzer(1),
  [T.TU_SI_WAND2]: () => panzer(2),
  [T.TU_SI_PLATTE]: () => panzer(3),
  [T.TU_SI_ZELLE0]: () => gitterZu(1),
  [T.TU_SI_ZELLE1]: () => gitterZu(0),
  [T.TU_SI_ZELLE_AUF0]: () => gitterAuf(1),
  [T.TU_SI_ZELLE_AUF1]: () => gitterAuf(0),
  [T.TU_SI_SCHIRM0]: () => schirme(0),
  [T.TU_SI_SCHIRM1]: () => schirme(1),
  [T.TU_SI_PULT]: () => pult(false),
  [T.TU_SI_PULTP]: () => pult(true),
  [T.TU_SI_WAFFEN0]: () => waffenVoll(1),
  [T.TU_SI_WAFFEN1]: () => waffenVoll(0),
  [T.TU_SI_LEER0]: () => waffenLeer(1),
  [T.TU_SI_LEER1]: () => waffenLeer(0),
  [T.TU_SI_DECKE]: rinnen,
  [T.TU_AM_BODEN]: () => riffel(0),
  [T.TU_AM_OEL]: () => riffel(1),
  [T.TU_AM_KANTE]: () => riffel(2),
  [T.TU_AM_WAND0]: () => ziegel(0),
  [T.TU_AM_WAND1]: () => ziegel(1),
  [T.TU_AM_WAND2]: () => ziegel(2),
  [T.TU_AM_BLUT]: () => ziegel(3),
  [T.TU_AM_MOTOR]: () => motor(false),
  [T.TU_AM_MOTORP]: () => motor(true),
  [T.TU_AM_RELAIS0]: () => relais(1),
  [T.TU_AM_RELAIS1]: () => relais(0),
  [T.TU_AM_DECKE]: traeger,
  [T.TU_AM_PFOSTEN]: pfosten,
};
