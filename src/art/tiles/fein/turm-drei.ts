// Corvin Tower, vier weitere Etagen: das Hotel (Moosgrün, Pflaume, Senfgelb), das Aquarium (Tiefblau, nasser Schiefer), das Casino (Violett, Gold,
// Neon) und die Kapelle (schwarzer Marmor, Bein, farbiges Glas).
import { emi, hex, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { POLISHED, T, WET } from '../ids';
import { fahnen, flaeche, lache, platte, riss, schwall, ton } from './buero-werk';
import { spiegel } from './krypta-boeden';
import { rauschen } from './meissel';
import type { Fein } from './werk';

const MOOS = ramp('#0c1710', '#14261a', '#1d3826', '#2a4d34', '#3b6545', '#55815a');
const PFLAUME = ramp('#150a14', '#271222', '#3d1c34', '#572a49', '#743d61', '#96587c');
const SENF = ramp('#33220a', '#573c11', '#80591a', '#a87a28', '#cda044', '#ecc97a');
const MESSING = ramp('#3d2a0e', '#6b4c19', '#9a7126', '#c8983a', '#ecc664', '#fff0b0');
const NUSS = ramp('#120907', '#22110c', '#371c12', '#50291a', '#6b3a24', '#885034');
const LEINEN = ramp('#4c4a46', '#736f67', '#9b958a', '#beb7a9', '#dbd4c6', '#f2ecdf');
const TIEF = ramp('#030a14', '#071626', '#0c253c', '#133856', '#1d5074', '#2f7097');
const SCHIEFER = ramp('#070c12', '#0e161f', '#18232e', '#243340', '#334756', '#48606f');
const SAND = ramp('#1c1c1a', '#34322b', '#504b3d', '#6f6752', '#8f8569', '#b0a586');
const LILA = ramp('#0e0618', '#1c0c30', '#30144e', '#481f72', '#66309a', '#8f4fc4');
const FILZ = ramp('#04160f', '#08261a', '#0d3a27', '#145036', '#1f6a48', '#348b62');
const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const ONYX = ramp('#060609', '#0e0e15', '#191924', '#282836', '#3a3a4d', '#55556c');
const BEIN = ramp('#2c2721', '#4a4237', '#6d6251', '#92846d', '#b5a78b', '#d6caae');
const SCHWARZ = hex('#050608');

// ---------------------------------------------------------------- Hotel

/** Teppich: ineinandergreifende Waben, Pflaume auf Senf, dazwischen Moosgrün – endlos, und nach drei Fluren sieht man sie auch mit geschlossenen Augen */
function teppich(blut: boolean): Pix {
  const k = rauschen(401, 30),
    a = rauschen(402, 5);
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    // zwei Waben je Kachel, versetzt
    const u = (x + (y >= 32 ? 16 : 0)) % 32,
      v = y % 32;
    const d = Math.max(Math.abs(u - 15.5) * 0.9 + Math.abs(v - 15.5) * 0.52, Math.abs(v - 15.5));
    const R = d > 13.6 ? SENF : d > 10.5 ? PFLAUME : d > 7.6 ? SENF : d > 3 ? MOOS : PFLAUME;
    p.set(x, y, ton(R, 0.44 + (k(x, y) - 0.5) * 0.3 + (a(x, y) - 0.5) * 0.2 + ((x + y) & 1 ? 0.05 : 0), x, y));
  }
  if (blut) lache(p, 30, 34, 27, 403);
  return p;
}
/** Tapete: Ranken und Federn im Spiegel, Ton in Ton mit ein wenig Gold; `fuss`: Täfelung aus Nussbaum */
function tapete(fuss: boolean, schaden = 0): Pix {
  const k = rauschen(411, 24),
    n = rauschen(412, 4, 26);
  const p = flaeche(MOOS, (x, y) => 0.34 + (k(x, y) - 0.5) * 0.12 + (x % 32 === 0 ? -0.1 : 0));
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const u = Math.abs((x % 32) - 15.5),
      v = (y + (x >= 32 ? 32 : 0)) % 64;
    const blatt = Math.abs(u - (4 + 7 * Math.sin((v / 64) * Math.PI * 2) ** 2)),
      kelch = Math.hypot(u, (v % 32) - 20);
    if (kelch < 5 && kelch > 2.6) p.set(x, y, ton(MESSING, 0.38, x, y));
    else if (blatt < 1.4) p.set(x, y, ton(MOOS, 0.66, x, y));
    else if (u < 1 && v % 32 < 12) p.set(x, y, ton(MESSING, 0.28, x, y));
  }
  if (schaden === 2) for (let y = 4; y < 64; y++) for (let x = 18; x < 46 - (y >> 2); x++) p.set(x, y, x > 43 - (y >> 2) ? LEINEN[3] : ton(SAND, 0.3 + (k(x + 9, y) - 0.5) * 0.5, x, y));
  if (fuss) {
    for (const x of [0, 32]) platte(p, x, 30, 32, 30, NUSS, 0.55, (u, v) => n(u, v)), platte(p, x + 6, 36, 20, 18, NUSS, 0.42, (u, v) => n(u, v));
    p.rect(0, 27, 64, 3, NUSS[5]), p.rect(0, 30, 64, 1, NUSS[0]), p.rect(0, 26, 64, 1, MESSING[3]);
    p.rect(0, 59, 64, 5, NUSS[1]), p.rect(0, 59, 64, 1, NUSS[4]);
  }
  fahnen(p, 415 + schaden, 0.2);
  if (schaden === 1) schwall(p, 32, 20, 13, 417);
  return p;
}
/** Oben an der Wand: Fries aus Messing, darüber die Kehle zur Decke */
const fries = (): Pix => {
  const p = tapete(false);
  p.rect(0, 0, 64, 18, NUSS[3]);
  for (let x = 0; x < 64; x++) for (let y = 0; y < 18; y++) p.set(x, y, ton(NUSS, 0.5 + Math.sin((y / 18) * 6.28) * 0.24, x, y));
  for (let x = 0; x < 64; x += 8) p.disc(x + 4, 9, 2.5, 2.5, MESSING[3]), p.set(x + 3, 8, MESSING[5]);
  p.rect(0, 18, 64, 2, MESSING[3]), p.rect(0, 20, 64, 1, MESSING[0]);
  return p;
};
/** Zimmertür: unten (Klinke, Türschild) und oben (Nummer). `offen`: einen Spalt, und darin ist jemand */
function zimmertuer(oben: boolean, offen = false): Pix {
  const n = rauschen(421, 4, 30);
  const p = tapete(!oben);
  const o = oben ? 14 : 0;
  p.rect(6, o, 52, 64 - o, NUSS[5]);
  p.rect(6, o, 1, 64, NUSS[1]), p.rect(57, o, 1, 64, NUSS[0]);
  platte(p, 10, o + (oben ? 4 : 0), 44, 64 - o, NUSS, 0.5, (u, v) => n(u, v));
  if (oben) {
    platte(p, 16, 42, 32, 22, NUSS, 0.36, (u, v) => n(u, v));
    platte(p, 24, 24, 16, 11, MESSING, 0.6);
    for (const [x, h] of [[27, 7], [31, 7], [35, 7]]) p.rect(x, 26, 2, h, NUSS[0]);
  } else {
    platte(p, 16, 0, 32, 10, NUSS, 0.36, (u, v) => n(u, v)), platte(p, 16, 30, 32, 26, NUSS, 0.36, (u, v) => n(u, v));
    p.disc(47, 20, 3, 3, MESSING[3]), p.disc(46, 19, 1, 1, MESSING[5]), p.rect(46, 24, 2, 4, NUSS[0]);
    // bitte nicht stören
    p.rect(44, 23, 7, 13, LEINEN[4]), p.rect(45, 27, 5, 1, PFLAUME[3]), p.rect(45, 30, 5, 1, PFLAUME[3]), p.rect(45, 33, 3, 1, PFLAUME[3]);
  }
  if (offen) {
    for (let y = o + (oben ? 4 : 0); y < 64; y++) for (let x = 10; x < 23; x++) p.set(x, y, x === 22 ? NUSS[5] : SCHWARZ);
    if (oben) for (const x of [13, 18]) p.rect(x, 46, 2, 2, emi('#ffe9a0')), p.set(x, 48, emi('#a07a2a'));
    else for (let i = 0; i < 4; i++) p.rect(20 + (i & 1), 2 + i * 3, 5, 2, LEINEN[2]);
  }
  return p;
}
const stuck = (): Pix => {
  const k = rauschen(431, 18);
  const p = flaeche(LEINEN, (x, y) => 0.34 + (k(x, y) - 0.5) * 0.14);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const r = Math.hypot(x - 32, y - 32);
    const a = Math.atan2(y - 32, x - 32);
    if (x < 3 || y < 3) p.set(x, y, LEINEN[x < 1 || y < 1 ? 0 : 3]);
    else if (Math.abs(r - 22 - Math.sin(a * 8) * 2.4) < 1.4) p.set(x, y, LEINEN[a > -2.4 && a < 0.7 ? 1 : 3]);
  }
  fahnen(p, 433, 0.2);
  return p;
};
/** Ballsaal: Parkett im Fischgrät, gewachst */
function parkett(blut: boolean): Pix {
  const n = rauschen(441, 6, 30),
    rng = mulberry32(442);
  const ton1 = Array.from({ length: 64 }, () => (rng() - 0.5) * 0.26);
  const p = flaeche(NUSS, (x, y) => {
    const links = x % 32 < 16;
    const q = links ? y + (x % 16) : y + 16 - (x % 16);
    const s = ((q % 16) + 16) % 16;
    return s === 0 ? 0.06 : 0.66 + ton1[(Math.floor((q & 63) / 16) + (Math.floor(x / 16) << 2)) & 63] + (n(q * 2, x) - 0.5) * 0.3 + (s === 1 ? 0.12 : 0);
  });
  if (blut) lache(p, 34, 30, 28, 444);
  return spiegel(p, POLISHED);
}
/** Wand des Ballsaals: hohe Spiegel zwischen Lisenen aus Messing – was darin steht, steht nicht im Saal */
function saalwand(art: 0 | 1 | 2): Pix {
  const k = rauschen(451, 6);
  const p = flaeche(PFLAUME, (x, y) => 0.34 + (k(x, y) - 0.5) * 0.1);
  for (const x of [0, 58]) platte(p, x, 0, 6, 64, MESSING, 0.5);
  if (art === 2) {
    for (let x = 0; x < 64; x++) for (let y = 0; y < 16; y++) p.set(x, y, ton(MESSING, 0.5 + Math.sin((y / 16) * 6.28) * 0.26 + (x % 8 < 2 ? -0.16 : 0), x, y));
    return p;
  }
  const von = art === 0 ? 0 : 0,
    bis = art === 0 ? 46 : 64;
  for (let y = von; y < bis; y++) for (let x = 9; x < 55; x++) p.set(x, y, ton(TIEF, 0.3 + ((x + y) % 46 < 9 ? 0.24 : 0) + (k(x, y) - 0.5) * 0.2, x, y));
  for (const x of [8, 55]) p.rect(x, von, 1, bis - von, MESSING[4]);
  if (art === 0) {
    platte(p, 6, 47, 52, 17, NUSS, 0.5);
    p.rect(8, 46, 48, 1, MESSING[4]);
    // ein Tänzer, der nur im Spiegel tanzt
    p.capsule(30, 4, 30, 30, 8, 9, ONYX), p.capsule(26, 30, 24, 46, 4, 3, ONYX), p.capsule(35, 30, 38, 46, 4, 3, ONYX);
  } else {
    p.ball(30, 50, 6, 7, ONYX), p.capsule(30, 58, 30, 64, 8, 8, ONYX);
    p.rect(27, 49, 2, 1, emi('#8fd8ff')), p.rect(32, 49, 2, 1, emi('#8fd8ff'));
    riss(p, 42, 20, 34, 455, LEINEN[4]);
  }
  return p;
}
/** Bett: Seite, Decke, Kopfende mit Kissen */
function bett(art: 'seite' | 'decke' | 'kissen'): Pix {
  const k = rauschen(461, 14),
    a = rauschen(462, 4);
  if (art === 'seite') {
    const p = flaeche(PFLAUME, (x, y) => 0.5 + Math.sin(x * 0.5 + a(x, y) * 5) * 0.14 - y / 200);
    p.rect(0, 0, 64, 5, LEINEN[4]), p.rect(0, 5, 64, 1, LEINEN[1]);
    p.rect(0, 46, 64, 18, NUSS[2]), p.rect(0, 46, 64, 1, NUSS[4]);
    return p;
  }
  const p = flaeche(art === 'kissen' ? LEINEN : PFLAUME, (x, y) => 0.58 + Math.sin((x + y) * 0.2 + a(x, y) * 8) * 0.12 + (k(x, y) - 0.5) * 0.12 - ((x + y) % 16 === 0 || (x - y + 64) % 16 === 0 ? (art === 'kissen' ? 0 : 0.14) : 0));
  if (art === 'kissen') {
    platte(p, 8, 8, 48, 34, LEINEN, 0.78, (x, y) => a(x, y));
    lache(p, 34, 26, 15, 464);
  } else lache(p, 20, 10, 20, 466);
  return p;
}
/** Runder Tisch unter einem Tuch bis zum Boden */
const tischtuch = (oben: boolean): Pix => {
  const a = rauschen(471, 4);
  if (!oben) return flaeche(LEINEN, (x, y) => 0.56 + Math.sin(x * 0.62 + a(x, y) * 4) * 0.2 - y * 0.004 + (y > 60 ? -0.3 : 0));
  const p = flaeche(LEINEN, (x, y) => 0.66 + (a(x, y) - 0.5) * 0.18);
  p.disc(20, 40, 11, 11, LEINEN[5]), p.disc(20, 40, 8, 8, LEINEN[3]), p.disc(21, 41, 5, 4, hex('#3e090d'));
  p.disc(44, 20, 11, 11, LEINEN[5]), p.disc(44, 20, 8, 8, LEINEN[3]);
  for (const [x, y] of [[36, 42], [56, 8]]) p.disc(x, y, 4, 4, MESSING[2]), p.disc(x, y, 2.4, 2.4, emi('#ffe0a0'));
  lache(p, 50, 50, 13, 473);
  return p;
};

// ---------------------------------------------------------------- Aquarium

/** Große Schieferplatten, `art` 1: es steht Wasser darauf */
function schiefer(art: 0 | 1): Pix {
  const a = rauschen(501, 4),
    b = rauschen(502, 20);
  const p = flaeche(SCHIEFER, (x, y) => (x === 63 || y === 63 ? 0.05 : x === 0 || y === 0 ? 0.66 : 0.44 + (a(x, y) - 0.5) * 0.3 + (b(x, y * 0.4) - 0.5) * 0.22));
  if (art === 0) return spiegel(p, POLISHED);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (a(x + 11, y + 40) > 0.42) {
    const i = (y * 64 + x) * 4;
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * (c === 2 ? 0.85 : 0.55));
    p.d[i + 3] = WET;
  }
  return p;
}
/** Wand: tiefblaue Schuppen; Fuß mit Rohr, oben ein Streifen Licht wie unter Wasser */
function schuppen(art: 0 | 1 | 2 | 3): Pix {
  const k = rauschen(511, 24),
    a = rauschen(512, 5);
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    let t = 0.2;
    // jede Schuppe liegt über der darunter
    for (let j = 3; j >= 0; j--) {
      const r = j + Math.floor(y / 16) - 1,
        cx = (r & 1 ? 8 : 0) + Math.round((x - (r & 1 ? 8 : 0)) / 16) * 16,
        cy = r * 16;
      const d = Math.hypot(x - cx, y - cy);
      if (d <= 15.6) {
        t = 0.34 + ((((cx * 7 + r * 13) % 5) + 5) % 5) * 0.035 + (d > 14 ? 0.3 : d / 90) - (y - cy < 4 ? 0.16 : 0);
        break;
      }
    }
    p.set(x, y, ton(TIEF, t + (k(x, y) - 0.5) * 0.1 + (a(x, y) - 0.5) * 0.12, x, y));
  }
  if (art === 0 || art === 3) {
    platte(p, 0, 48, 64, 16, SCHIEFER, 0.5, k);
    for (let y = 40; y < 47; y++) for (let x = 0; x < 64; x++) p.set(x, y, ton(STAHL, [0.5, 0.8, 0.72, 0.56, 0.42, 0.26, 0.1][y - 40] - (x % 32 < 3 ? 0.16 : 0), x, y));
  }
  if (art === 2) for (let x = 0; x < 64; x++) {
    const h = 8 + Math.sin(x * 0.2) * 3 + Math.sin(x * 0.39 + 1) * 2;
    for (let y = 0; y < 18; y++) p.set(x, y, Math.abs(y - h) < 1.4 ? emi('#b8fbff') : Math.abs(y - h) < 3 ? emi('#2fb4cf') : TIEF[1]);
  }
  fahnen(p, 515 + art, 0.24);
  if (art === 3) schwall(p, 30, 18, 12, 519);
  return p;
}
/** Decke: dunkles Blech, darüber laufen die Lichtnetze des Wassers */
const netzdecke = (): Pix => {
  const a = rauschen(521, 5),
    b = rauschen(522, 7);
  return flaeche(TIEF, (x, y) => 0.14 + (Math.abs(a(x, y) - b(y, x)) < 0.035 ? 0.34 : 0) + (x === 0 || y === 0 ? 0.08 : 0));
};
/** Schaubecken, raumhoch: Sockel, zwei Felder Wasser, Deckel – Fische, Tang, und einer, der nicht hineingehört */
const becken = (): Pix => {
  const p = new Pix(64, 192);
  const n = rauschen(531, 5),
    rng = mulberry32(532);
  for (let y = 0; y < 192; y++) for (let x = 0; x < 64; x++) {
    if (y < 20 || y > 166) {
      p.set(x, y, ton(SCHIEFER, 0.5 + (y % 11 === 0 ? -0.24 : y % 11 === 1 ? 0.2 : 0) + (n(x, y & 63) - 0.5) * 0.2, x, y));
      continue;
    }
    if (x < 3 || x > 60) {
      p.set(x, y, STAHL[x === 0 || x === 61 ? 5 : 2]);
      continue;
    }
    const strahl = Math.sin(x * 0.28 + y * 0.05) * 0.1;
    const t = 0.78 - (y - 20) / 230 + strahl + (n(x, y & 63) - 0.5) * 0.24;
    p.set(x, y, emi(['#04192e', '#07304e', '#0c4c74', '#15719a', '#2c9cc0', '#74d8ea'][clamp(Math.floor(t * 6), 0, 5)]));
  }
  // Tang
  for (const [x0, h, c] of [[10, 74, 0], [17, 46, 1], [50, 90, 0], [56, 40, 1], [34, 28, 1]] as const) for (let y = 0; y < h; y++) {
    const x = x0 + Math.sin(y * 0.14 + x0) * 3;
    p.rect(x, 166 - y, 2, 1, hex(c ? '#0e3a2a' : '#082a26'));
    if (y % 7 < 3) p.rect(x + (y % 14 < 7 ? 2 : -3), 166 - y, 3, 1, hex(c ? '#145238' : '#0c3a30'));
  }
  for (let y = 160; y < 167; y++) for (let x = 3; x < 61; x++) if (y > 162 + Math.sin(x * 0.3) * 2) p.set(x, y, SAND[2 + ((x * 3 + y) % 3)]);
  // der Taucher: er hält sich noch am Glas
  p.capsule(36, 82, 38, 118, 8, 7, ONYX), p.ball(35, 70, 7, 8, ONYX);
  p.rect(30, 67, 11, 5, emi('#9ff0ff')), p.rect(31, 68, 4, 2, emi('#ffffff'));
  p.capsule(30, 86, 18, 66, 3, 2, ONYX), p.capsule(44, 86, 52, 62, 3, 2, ONYX);
  for (const [x, y] of [[17, 62], [53, 58]]) for (let i = -2; i < 3; i++) p.rect(x + i * 1.6, y - 4 + Math.abs(i), 1, 5, LEINEN[3]);
  p.capsule(35, 118, 31, 146, 4, 2, ONYX), p.capsule(41, 118, 46, 144, 4, 2, ONYX);
  // ein Schwarm
  for (let i = 0; i < 9; i++) {
    const x = 8 + rng() * 44,
      y = 28 + rng() * 34;
    const c = emi(i % 3 ? '#ffd46a' : '#ff8ae0');
    p.rect(x, y, 5, 2, c), p.rect(x + 5, y - 1, 1, 4, c), p.set(x, y, SCHWARZ);
  }
  for (let i = 0; i < 22; i++) p.disc(8 + rng() * 48, 26 + rng() * 120, 1, 1, emi('#c8faff'));
  for (let y = 21; y < 166; y++) p.set(6, y, emi('#d8ffff')), y % 4 && p.set(7, y, emi('#5cc0d8'));
  return p;
};
const beckenteile = ((): ((n: number) => Pix) => {
  let g: Pix | null = null;
  return (n) => {
    g ??= becken();
    const o = new Pix(64, 64);
    o.d.set(g.d.subarray(n * 64 * 64 * 4, (n + 1) * 64 * 64 * 4));
    return o;
  };
})();
/** Riff: künstlicher Fels mit Korallen, Anemonen glimmen */
function riff(oben: boolean): Pix {
  const a = rauschen(541, 4),
    b = rauschen(542, 11),
    rng = mulberry32(543);
  const p = flaeche(SAND, (x, y) => 0.2 + (a(x, y) - 0.5) * 0.7 + (b(x, y) - 0.5) * 0.4);
  for (let i = 0; i < (oben ? 16 : 11); i++) {
    const x = rng() * 64,
      y = rng() * 64,
      c = [['#ff9ae8', '#a0387e'], ['#7ff0ff', '#1c7f98'], ['#ffd070', '#9a6420']][i % 3];
    for (let k = 0; k < 9; k++) {
      const w = (k / 9) * 6.28,
        l = 3 + rng() * 3;
      for (let r = 1; r < l; r++) p.set((Math.round(x + Math.cos(w) * r) + 64) % 64, (Math.round(y + Math.sin(w) * r) + 64) % 64, r > l - 1.6 ? emi(c[0]) : hex(c[1]));
    }
  }
  return p;
}

// ---------------------------------------------------------------- Casino

/** Teppich, der wach halten soll: Kreise, Karos und Pfauenaugen auf Violett */
function spielteppich(blut: boolean): Pix {
  const k = rauschen(601, 30);
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const d1 = Math.hypot(((x + 32) % 64) - 32, ((y + 32) % 64) - 32),
      d2 = Math.hypot(x - 32, y - 32);
    const karo = Math.abs(((x + 32) % 64) - 32) + Math.abs(y - 32);
    let R = LILA,
      t = 0.42;
    if (d1 < 5) (R = MESSING), (t = 0.66);
    else if (d1 < 9) (R = FILZ), (t = 0.72);
    else if (d1 < 12) (R = MESSING), (t = 0.42);
    else if (d1 < 20 && Math.floor((Math.atan2(((y + 32) % 64) - 32, ((x + 32) % 64) - 32) / 6.283 + 1) * 12) % 2) (R = PFLAUME), (t = 0.74);
    else if (d2 < 7) (R = SCHIEFER), (t = 0.1);
    else if (d2 < 10) (R = MESSING), (t = 0.5);
    else if (d2 < 15) (R = LILA), (t = 0.8);
    else if (karo < 9) (R = MESSING), (t = 0.34);
    p.set(x, y, ton(R, t + (k(x, y) - 0.5) * 0.26, x, y));
  }
  if (blut) lache(p, 32, 30, 28, 603);
  return p;
}
/** Schwarzer Lack mit goldenen Rauten; `art` 1: nur Lack, 2: oben läuft ein Band aus Glühbirnen */
function lack(art: 0 | 1 | 2): Pix {
  const k = rauschen(611, 26);
  const p = flaeche(ONYX, (x, y) => 0.4 + (k(x, y) - 0.5) * 0.14 + ((x + y * 2) % 120 < 12 ? 0.18 : 0));
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const d = Math.abs((x % 32) - 16) * 2 + Math.abs((y % 64) - 32);
    if (Math.abs(d - 31) < 1.2) p.set(x, y, ton(MESSING, art ? 0.34 : 0.5, x, y));
  }
  if (art === 0) platte(p, 0, 50, 64, 14, MESSING, 0.4, k), p.rect(0, 47, 64, 1, MESSING[4]);
  if (art === 2) {
    platte(p, 0, 6, 64, 20, LILA, 0.4);
    for (let x = 0; x < 4; x++) for (const y of [11, 21]) p.disc(x * 16 + (y === 11 ? 4 : 12), y, 2.6, 2.6, emi('#ffb84a')), p.disc(x * 16 + (y === 11 ? 4 : 12), y, 1.2, 1.2, emi('#fff6d8'));
    for (let x = 0; x < 64; x++) p.set(x, 4, emi('#ff5ad8')), p.set(x, 28, emi('#ff5ad8'));
  }
  fahnen(p, 615, 0.14);
  return p;
}
/** Decke aus Rauchspiegeln mit winzigen Lichtern: Sternenhimmel für Leute, die keinen Ausgang suchen sollen */
const sternendecke = (): Pix => {
  const k = rauschen(621, 12),
    rng = mulberry32(622);
  const p = flaeche(LILA, (x, y) => (x < 1 || y < 1 ? 0.4 : 0.1 + (k(x, y) - 0.5) * 0.16));
  for (let i = 0; i < 9; i++) p.set(4 + rng() * 56, 4 + rng() * 56, emi(['#fff0c0', '#ff9ae8', '#9ae8ff'][i % 3]));
  return p;
};
/** Spielautomat, zwei Schritt hoch: unten Münzschale und Knöpfe, oben die Walzen */
export const automat = (): Pix => {
  const p = new Pix(64, 128);
  const k = rauschen(631, 20);
  platte(p, 0, 0, 64, 128, PFLAUME, 0.5, k);
  // die Krone mit Birnen
  platte(p, 3, 3, 58, 22, MESSING, 0.5);
  for (let x = 6; x < 60; x += 6) p.disc(x, 6, 1.5, 1.5, emi('#fff0b0')), p.disc(x, 21, 1.5, 1.5, emi('#ff8ae0'));
  for (const [i, c] of ['#ff5ad8', '#ffe070', '#5ae8ff'].entries()) p.rect(14 + i * 13, 9, 10, 9, emi(c)), p.rect(17 + i * 13, 11, 4, 5, SCHWARZ);
  // das Fenster: dreimal der Schädel
  platte(p, 5, 29, 54, 36, STAHL, 0.6);
  for (const x of [8, 24, 40]) {
    for (let y = 32; y < 62; y++) p.rect(x, y, 15, 1, hex(y < 35 || y > 58 ? '#0c0812' : y < 39 || y > 54 ? '#161020' : '#21182f'));
    p.rect(x + 15, 32, 1, 30, SCHWARZ);
    // (dreimal der Schädel)
    const G = emi('#a04cf0');
    p.disc(x + 7, 45, 5.6, 5.2, G), p.rect(x + 4, 49, 7, 6, G), p.rect(x + 4, 44, 2, 3, SCHWARZ), p.rect(x + 9, 44, 2, 3, SCHWARZ);
    for (const q of [5, 7, 9]) p.rect(x + q, 52, 1, 3, SCHWARZ);
  }
  for (const x of [5, 57]) p.rect(x, 45, 2, 4, emi('#ffd24a'));
  // Knöpfe, Schlitz, Schale
  platte(p, 4, 70, 56, 12, STAHL, 0.34);
  for (const [i, c] of ['#5ae8ff', '#ffe070', '#ff5ad8', '#7aff9a'].entries()) p.disc(12 + i * 13, 76, 4, 3, emi(c));
  p.rect(6, 90, 52, 22, PFLAUME[1]), platte(p, 12, 96, 40, 12, MESSING, 0.42), p.rect(15, 99, 34, 6, SCHWARZ);
  for (const [x, y] of [[20, 103], [26, 104], [34, 103], [41, 104]]) p.disc(x, y, 2, 1.4, MESSING[4]);
  for (const x of [1, 62]) p.rect(x, 26, 1, 96, emi('#a850ff'));
  return p;
};
const automatteile = ((): ((n: number) => Pix) => {
  let g: Pix | null = null;
  return (n) => {
    g ??= automat();
    const o = new Pix(64, 64);
    o.d.set(g.d.subarray(n * 64 * 64 * 4, (n + 1) * 64 * 64 * 4));
    return o;
  };
})();
/** Spieltisch: Holz und Leder an der Seite; oben Filz – mit Karten (1) oder dem Tableau des Roulettes (2) */
function spieltisch(art: 0 | 1 | 2): Pix {
  const k = rauschen(641, 28),
    rng = mulberry32(642 + art);
  if (art === 0) {
    const p = flaeche(NUSS, (x, y) => 0.5 + (k(x, y) - 0.5) * 0.16 - (y > 30 ? 0.3 : 0));
    platte(p, 0, 0, 64, 12, NUSS, 0.7, k), p.rect(0, 12, 64, 2, MESSING[3]);
    for (const x of [4, 48]) platte(p, x, 30, 12, 34, MESSING, 0.36);
    return p;
  }
  const p = flaeche(FILZ, (x, y) => 0.5 + (k(x, y) - 0.5) * 0.24);
  if (art === 1) {
    for (let i = 0; i < 7; i++) {
      const x = 6 + rng() * 44,
        y = 6 + rng() * 42;
      p.rect(x, y, 10, 14, LEINEN[5]), p.rect(x, y + 13, 10, 1, LEINEN[1]);
      const c = i & 1 ? ONYX[1] : PFLAUME[3];
      p.disc(x + 5, y + 7, 2.4, 2.8, c), p.rect(x + 1, y + 1, 2, 3, c);
    }
    for (let i = 0; i < 9; i++) p.disc(8 + rng() * 48, 8 + rng() * 48, 3, 3, [MESSING[3], LILA[5], FILZ[5]][i % 3]);
    lache(p, 46, 16, 12, 644);
  } else {
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) p.rect(3 + i * 15, 2 + j * 12, 14, 11, (i + j) & 1 ? ONYX[1] : PFLAUME[3]), p.rect(8 + i * 15, 5 + j * 12, 4, 5, LEINEN[4]), p.rect(9 + i * 15, 6 + j * 12, 2, 3, (i + j) & 1 ? ONYX[1] : PFLAUME[3]);
    for (let x = 0; x < 64; x++) p.set(x, 1, LEINEN[3]), p.set(x, 61, LEINEN[3]);
    for (const [x, y, n] of [[18, 20, 4], [48, 44, 3], [34, 8, 2]]) for (let i = 0; i < n; i++) p.disc(x, y - i * 2, 4, 3, MESSING[i & 1 ? 2 : 4]);
  }
  return p;
}
/** Schließfächer: eines steht offen */
function faecher(offen: boolean): Pix {
  const k = rauschen(651, 26);
  const p = flaeche(STAHL, () => 0.1);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * 16,
      y = j * 16;
    platte(p, x, y, 15, 15, STAHL, 0.5 + ((i * 5 + j * 3) % 4) * 0.04, k);
    p.disc(x + 4, y + 8, 1.6, 1.6, MESSING[3]), p.disc(x + 10, y + 8, 1.6, 1.6, MESSING[3]), p.rect(x + 5, y + 3, 5, 2, MESSING[4]);
    if (offen && ((i === 1 && j === 1) || (i === 2 && j === 3) || (i === 0 && j === 2))) {
      p.rect(x + 1, y + 1, 13, 13, SCHWARZ);
      if (i === 1) for (let c = 0; c < 4; c++) p.rect(x + 3 + c, y + 10 - c * 2, 7, 2, MESSING[3 + (c & 1)]);
      else p.ball(x + 7, y + 10, 4, 4, BEIN), p.rect(x + 5, y + 9, 1, 2, SCHWARZ), p.rect(x + 8, y + 9, 1, 2, SCHWARZ);
    }
  }
  return p;
}
/** Goldbarren, gestapelt wie Ziegel */
const barren = (oben: boolean): Pix => {
  const k = rauschen(661, 20);
  const p = new Pix(64, 64);
  p.rect(0, 0, 64, 64, MESSING[0]);
  for (let j = 0; j < (oben ? 4 : 5); j++) for (let i = -1; i < 3; i++) {
    const h = oben ? 15 : 12,
      x = i * 27 + (j & 1) * 13,
      y = j * (h + 1);
    platte(p, x, y, 26, h, MESSING, 0.62 + ((i * 3 + j) % 3) * 0.06, k);
    if (oben) p.rect(x + 7, y + 5, 12, 4, MESSING[2]);
    else p.rect(x + 2, y + 1, 7, 1, emi('#fff4c0'));
  }
  return p;
};

// ---------------------------------------------------------------- Kapelle

/** Schwarzer Marmor mit Adern aus Bein; `art` 1: mit eingelegtem Rabenfuß, 2: Grabplatte, in der noch ein Name steht */
function onyx(art: 0 | 1 | 2): Pix {
  const a = rauschen(701, 3),
    b = rauschen(702, 7);
  const p = flaeche(ONYX, (x, y) => (x === 63 || y === 63 ? 0.02 : 0.36 + (a(x, y) - 0.5) * 0.34));
  for (let y = 0; y < 63; y++) for (let x = 0; x < 63; x++) if (Math.abs(a(x, y) + b(x, y) * 0.35 - 0.68) < 0.011) p.set(x, y, BEIN[2]);
  if (art === 1) {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (Math.abs(Math.hypot(x - 32, y - 32) - 24) < 1.3) p.set(x, y, MESSING[2]);
    for (const w of [-1.57, -2.3, -0.84, 1.57]) for (let r = 0; r < 19; r++) p.rect(32 + Math.cos(w) * r, 36 + Math.sin(w) * r, 2, 2, MESSING[r > 15 ? 4 : 3]);
  }
  if (art === 2) {
    platte(p, 6, 4, 52, 56, BEIN, 0.3, (x, y) => b(x, y));
    for (let j = 0; j < 4; j++) for (let x = 14; x < 50 - (j === 3 ? 14 : 0); x++) if ((x * 7 + j * 5) % 9 < 6) p.rect(x, 30 + j * 7, 1, 3, BEIN[0]);
    p.ball(32, 17, 7, 7, BEIN.slice(1)), p.rect(28, 16, 3, 3, SCHWARZ), p.rect(34, 16, 3, 3, SCHWARZ);
    riss(p, 12, 8, 50, 707, SCHWARZ);
    return p;
  }
  return spiegel(p, POLISHED);
}
/** Mauer der Kapelle: Quader aus Onyx, Fuß mit Blendbögen, oben ein Gesims aus Knochen */
function quader(art: 0 | 1 | 2): Pix {
  const k = rauschen(711, 20),
    a = rauschen(712, 5);
  const p = new Pix(64, 64);
  p.rect(0, 0, 64, 64, ONYX[0]);
  for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) platte(p, i * 32 + (j & 1) * 16, j * 16, 31, 15, ONYX, 0.56 + ((i * 3 + j) % 3) * 0.07, (x, y) => k(x, y) * 0.6 + a(x, y) * 0.4);
  if (art === 0) for (const x0 of [0, 32]) {
    for (let y = 12; y < 64; y++) for (let x = 3; x < 29; x++) {
      const oben = y < 30 ? 13 - Math.sqrt(Math.max(0, 169 - (30 - y) ** 2 * 0.6)) * 1.0 : 0;
      if (x - 3 < oben || 28 - x < oben) continue;
      const rand = x - 3 - oben < 2 || 28 - x - oben < 2;
      p.set(x0 + x, y, rand ? BEIN[x < 16 ? 3 : 1] : ONYX[1]);
    }
  }
  if (art === 2) {
    for (let x = 0; x < 64; x++) for (let y = 0; y < 8; y++) p.set(x, y, ton(BEIN, 0.5 + Math.sin(y * 0.8) * 0.2, x, y));
    for (let x = 0; x < 64; x += 16) {
      p.ball(x + 8, 18, 6, 6.5, BEIN), p.rect(x + 5, 23, 7, 4, BEIN[2]);
      p.rect(x + 5, 17, 2, 3, SCHWARZ), p.rect(x + 9, 17, 2, 3, SCHWARZ), p.rect(x + 7, 21, 1, 2, SCHWARZ);
      p.capsule(x - 2, 12, x + 2, 24, 1.5, 1.5, BEIN);
    }
  }
  fahnen(p, 715 + art, 0.2);
  return p;
}
/** Bündelpfeiler: vier Dienste, dazwischen Schatten */
const pfeiler = (fuss: boolean): Pix => {
  const k = rauschen(721, 18);
  const p = flaeche(ONYX, (x, y) => 0.3 + Math.sin(((x % 16) / 16) * Math.PI) * 0.62 - (x % 16 > 11 ? 0.2 : 0) + (k(x, y) - 0.5) * 0.16);
  if (fuss) {
    for (let y = 44; y < 64; y++) for (let x = 0; x < 64; x++) p.set(x, y, ton(BEIN, [0.8, 0.6, 0.5, 0.4, 0.24, 0.1][Math.floor((y - 44) / 3.4)] + (k(x, y) - 0.5) * 0.2, x, y));
  }
  return p;
};
/** Ein Glasfenster, 2 × 3 Schritt: der Hausherr mit Rabenkopf über seinem Turm, das Volk kniet. Blei, blaues, violettes und bernsteinfarbenes Glas */
const glasbild = ((): ((i: number) => Pix) => {
  let g: Pix | null = null;
  const male = (): Pix => {
    const p = new Pix(128, 192);
    const rng = mulberry32(731);
    // Scherben: der nächste von 300 Keimen; was in der Figur liegt, bekommt deren Farbe
    const keim = Array.from({ length: 300 }, () => [rng() * 128, rng() * 192, rng()]);
    const BLAU = ['#16327e', '#1f4fb4', '#2a78d8', '#163a8e'],
      VIO = ['#4c1f8e', '#6a2cb4', '#341466'],
      GOLD = ['#d08a1e', '#f0b43a', '#a8641a'],
      TUR = ['#128a8e', '#1ab4a8', '#0c6672'];
    const farbe = (x: number, y: number, z: number): string => {
      const w = (l: string[]): string => l[Math.floor(z * l.length)];
      const r = Math.hypot(x - 64, y - 52);
      if (r < 15 || (y > 46 && y < 58 && x > 64 && x < 92 - (y - 46) * 1.4)) return z > 0.5 ? '#2a2342' : '#3a3058';
      if (r < 27) return w(GOLD);
      if (Math.abs(x - 64) < 10 + (y - 66) * 0.28 && y > 64 && y < 142) return w(VIO);
      // die Flügel
      const f = Math.abs(x - 64);
      if (y > 50 && y < 118 && f > 14 && f < 54 && y < 50 + f * 1.5 && y > 92 - f * 1.1) return z > 0.5 ? '#2c3a66' : '#1c2850';
      if (y > 142) return Math.abs(((x + 8) % 24) - 12) < 7 && y > 156 ? w(['#3c2a5e', '#54408a']) : w(TUR);
      return w(BLAU);
    };
    for (let y = 0; y < 192; y++) for (let x = 0; x < 128; x++) {
      // (Spitzbogen)
      const f = Math.abs(x - 63.5),
        rand = y < 62 ? 56 - (1 - Math.sqrt(Math.max(0, 1 - ((62 - y) / 60) ** 2))) * 56 : 56;
      if (f > rand || y > 184) {
        p.set(x, y, ton(ONYX, 0.5 + (f < rand + 4 && y < 185 ? 0.3 : 0) + (((x * 5 + y * 3) % 7) / 7 - 0.5) * 0.1, x, y));
        continue;
      }
      let a = 1e9,
        b = 1e9,
        n = 0;
      keim.forEach(([kx, ky], i) => {
        const d = Math.hypot(kx - x, ky - y);
        if (d < a) (b = a), (a = d), (n = i);
        else if (d < b) b = d;
      });
      if (b - a < 1.1 || f > rand - 2 || Math.abs(x - 63.5) < 0.6 || y === 96 || y === 142) {
        p.set(x, y, SCHWARZ);
        continue;
      }
      p.set(x, y, emi(farbe(keim[n][0], keim[n][1], keim[n][2])));
    }
    p.disc(59, 49, 2, 2, emi('#fff0a0')), p.disc(69, 49, 2, 2, emi('#fff0a0'));
    return p;
  };
  return (i) => {
    g ??= male();
    const o = new Pix(64, 64);
    const ox = (i % 2) * 64,
      oy = Math.floor(i / 2) * 64;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) for (let c = 0; c < 4; c++) o.d[(y * 64 + x) * 4 + c] = g.d[((y + oy) * 128 + x + ox) * 4 + c];
    return o;
  };
})();
const kirchenbank = (oben: boolean): Pix => {
  const n = rauschen(741, 4, 30);
  const p = flaeche(NUSS, (x, y) => (oben ? 0.5 : 0.4) + (n(oben ? y : x, oben ? x : y) - 0.5) * 0.36 + (y % 21 === 0 ? -0.3 : y % 21 === 1 ? 0.2 : 0));
  if (!oben) for (const x of [0, 58]) platte(p, x, 0, 6, 64, NUSS, 0.66);
  if (oben) lache(p, 40, 30, 13, 743);
  return p;
};
/** Beichtstuhl: unten die Tür, oben das Gitter – dahinter hört jemand zu */
function beichtstuhl(oben: boolean): Pix {
  const n = rauschen(751, 4, 28);
  const p = flaeche(NUSS, (x, y) => 0.46 + (n(x, y) - 0.5) * 0.3);
  for (const x of [0, 56]) platte(p, x, 0, 8, 64, NUSS, 0.68, n);
  if (!oben) {
    platte(p, 12, 4, 40, 54, NUSS, 0.38, n), platte(p, 20, 12, 24, 38, NUSS, 0.54, n);
    return p;
  }
  platte(p, 8, 0, 48, 6, NUSS, 0.7), p.rect(12, 16, 40, 40, SCHWARZ);
  for (const x of [26, 37]) p.rect(x, 34, 3, 2, emi('#ffc84a'));
  for (let y = 16; y < 56; y++) for (let x = 12; x < 52; x++) if ((x + y) % 8 < 2 || (x - y + 64) % 8 < 2) p.set(x, y, MESSING[(x + y) % 8 === 0 ? 3 : 1]);
  for (const [x, y, w, h] of [[11, 15, 42, 1], [11, 56, 42, 1], [11, 15, 1, 42], [52, 15, 1, 42]]) p.rect(x, y, w, h, MESSING[3]);
  return p;
}
/** Gewölbe: Rippen laufen über Kreuz */
const gewoelbe = (): Pix => {
  const k = rauschen(761, 16);
  return flaeche(ONYX, (x, y) => {
    const d = Math.min(Math.abs(x - y), Math.abs(63 - x - y));
    return d < 3 ? 0.72 - d * 0.08 : d < 5 ? 0.08 : 0.26 + (k(x, y) - 0.5) * 0.16;
  });
};
/** Orgel: Pfeifen aus Bein, unten die Münder */
const pfeifen = (fuss: boolean): Pix => {
  const k = rauschen(771, 24);
  const p = flaeche(BEIN, (x, y) => 0.14 + Math.sin(((x % 10.667) / 10.667) * Math.PI) * 0.62 - (x % 10.667 > 7.4 ? 0.2 : 0) + (k(x, y) - 0.5) * 0.14);
  if (fuss) {
    for (let i = 0; i < 6; i++) p.rect(i * 10.667 + 3, 8 + (i & 1) * 6, 5, 7, SCHWARZ), p.rect(i * 10.667 + 2, 15 + (i & 1) * 6, 7, 1, BEIN[5]);
    platte(p, 0, 36, 64, 28, NUSS, 0.44, k), p.rect(0, 35, 64, 1, MESSING[3]);
  }
  return p;
};

export const turmDreiFein: Fein = {
  [T.TU_HT_TEPPICH]: () => teppich(false),
  [T.TU_HT_TEPPICH_BLUT]: () => teppich(true),
  [T.TU_HT_WAND0]: () => tapete(true),
  [T.TU_HT_WAND1]: () => tapete(false),
  [T.TU_HT_WAND_BLUT]: () => tapete(true, 1),
  [T.TU_HT_WAND_RISS]: () => tapete(false, 2),
  [T.TU_HT_FRIES]: fries,
  [T.TU_HT_TUER0]: () => zimmertuer(false),
  [T.TU_HT_TUER1]: () => zimmertuer(true),
  [T.TU_HT_SPALT0]: () => zimmertuer(false, true),
  [T.TU_HT_SPALT1]: () => zimmertuer(true, true),
  [T.TU_HT_DECKE]: stuck,
  [T.TU_HT_PARKETT]: () => parkett(false),
  [T.TU_HT_PARKETT_BLUT]: () => parkett(true),
  [T.TU_HT_SPIEGEL0]: () => saalwand(0),
  [T.TU_HT_SPIEGEL1]: () => saalwand(1),
  [T.TU_HT_SPIEGEL2]: () => saalwand(2),
  [T.TU_HT_BETT]: () => bett('seite'),
  [T.TU_HT_BETTP]: () => bett('decke'),
  [T.TU_HT_KISSEN]: () => bett('kissen'),
  [T.TU_HT_TUCH]: () => tischtuch(false),
  [T.TU_HT_TUCHP]: () => tischtuch(true),
  [T.TU_AQ_BODEN]: () => schiefer(0),
  [T.TU_AQ_NASS]: () => schiefer(1),
  [T.TU_AQ_WAND0]: () => schuppen(0),
  [T.TU_AQ_WAND1]: () => schuppen(1),
  [T.TU_AQ_WELLE]: () => schuppen(2),
  [T.TU_AQ_BLUT]: () => schuppen(3),
  [T.TU_AQ_DECKE]: netzdecke,
  [T.TU_AQ_BECKEN0]: () => beckenteile(2),
  [T.TU_AQ_BECKEN1]: () => beckenteile(1),
  [T.TU_AQ_BECKEN2]: () => beckenteile(0),
  [T.TU_AQ_RIFF]: () => riff(false),
  [T.TU_AQ_RIFFP]: () => riff(true),
  [T.TU_CA_TEPPICH]: () => spielteppich(false),
  [T.TU_CA_TEPPICH_BLUT]: () => spielteppich(true),
  [T.TU_CA_WAND0]: () => lack(0),
  [T.TU_CA_WAND1]: () => lack(1),
  [T.TU_CA_WAND2]: () => lack(2),
  [T.TU_CA_DECKE]: sternendecke,
  [T.TU_CA_AUTOMAT0]: () => automatteile(1),
  [T.TU_CA_AUTOMAT1]: () => automatteile(0),
  [T.TU_CA_TISCH]: () => spieltisch(0),
  [T.TU_CA_KARTEN]: () => spieltisch(1),
  [T.TU_CA_TABLEAU]: () => spieltisch(2),
  [T.TU_CA_FACH]: () => faecher(false),
  [T.TU_CA_FACH_AUF]: () => faecher(true),
  [T.TU_CA_BARREN]: () => barren(false),
  [T.TU_CA_BARRENP]: () => barren(true),
  [T.TU_KA_BODEN]: () => onyx(0),
  [T.TU_KA_RABE]: () => onyx(1),
  [T.TU_KA_GRAB]: () => onyx(2),
  [T.TU_KA_WAND0]: () => quader(0),
  [T.TU_KA_WAND1]: () => quader(1),
  [T.TU_KA_WAND2]: () => quader(2),
  [T.TU_KA_PFEILER0]: () => pfeiler(true),
  [T.TU_KA_PFEILER1]: () => pfeiler(false),
  [T.TU_KA_GLAS0]: () => glasbild(0),
  [T.TU_KA_GLAS1]: () => glasbild(1),
  [T.TU_KA_GLAS2]: () => glasbild(2),
  [T.TU_KA_GLAS3]: () => glasbild(3),
  [T.TU_KA_GLAS4]: () => glasbild(4),
  [T.TU_KA_GLAS5]: () => glasbild(5),
  [T.TU_KA_BANK]: () => kirchenbank(false),
  [T.TU_KA_BANKP]: () => kirchenbank(true),
  [T.TU_KA_BEICHT0]: () => beichtstuhl(false),
  [T.TU_KA_BEICHT1]: () => beichtstuhl(true),
  [T.TU_KA_DECKE]: gewoelbe,
  [T.TU_KA_ORGEL0]: () => pfeifen(true),
  [T.TU_KA_ORGEL1]: () => pfeifen(false),
};
