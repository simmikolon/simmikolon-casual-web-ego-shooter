// Der Glöckner: ein Mönch, der Schweigen gelobt hat. Damit er es auch hält, hat er sich den Mund zugenäht; und damit er nicht hört, was er
// anrichtet, hat er sich die Ohren mit Kerzenwachs zugegossen. Für ihn redet die Glocke. Seinen Turm hat es längst umgeworfen – was davon
// noch stand, hat er sich auf den Buckel geschnallt: zwei Pfosten, ein Balken, ein Stück Schindeldach, und die Krähe auf dem First ist auch
// noch da. Darunter schwingt die Glocke bei jedem Schritt, und das Seil läuft ihm über die Schulter in die Fäuste.
//
// Ist die Hälfte seines Lebens hin, bricht das Joch: Dach und Balken stürzen hinter ihm zusammen (solo = 1), die Krähe fliegt davon, und die
// Glocke fällt ihm über den Kopf (Pose.worn). Von da an tappt er blind umher, den Klöppel in der Faust – und läutet, indem er sich damit
// selbst auf die Glocke schlägt. Aus ihrem Rand ist ein Stück herausgebrochen: dahinter glimmt ein Auge.
import { emi, ramp, type Col } from '../gfx/pix';
import {
  at, between, bones, eight, Figur, film, LIMP, loop, pose, spray, TAU, toss,
  type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, dot, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';

/** die Glocke: Bronze, von oben herab grün angelaufen – daran erkennt man ihn */
const BRONZE = ramp('#170b05', '#3a2009', '#6b4012', '#9c661c', '#c98f33', '#e8bd62');
const PATINA = ramp('#0c1613', '#1b332c', '#2f5648', '#497964', '#699a82');
/** ungebleichte Wolle, darüber das dunkle Skapulier */
const WOOL = ramp('#15110e', '#2f2822', '#51473a', '#776a54', '#9a8c70', '#b8aa8c');
const SCAP = ramp('#08070a', '#141019', '#241d2b', '#372d3f', '#4c4155', '#63576c');
const MUD = ramp('#0b0806', '#1d150f', '#33261a', '#4b3a28', '#63503a');
const FLESH = ramp('#1c1315', '#40292a', '#694b45', '#927064', '#b3907c', '#c9ab97');
const HAIR = ramp('#090606', '#191110', '#2f201b', '#483229');
const WAX = ramp('#3a2c1c', '#77603d', '#ab9262', '#cdb988');
const ROPE = ramp('#1a1109', '#3c2a17', '#684d28', '#8f6f3e', '#ad8d57');
const WOOD = ramp('#100a07', '#251810', '#402c1d', '#5f442c', '#7f6040', '#9b7c57');
const SHINGLE = ramp('#0c0b0e', '#1c1a1f', '#302d34', '#474349', '#5f5a5e', '#777073');
const MOSS = ramp('#0f150a', '#222f14', '#3a4d1f', '#546d2e', '#6f8a40');
const IRON = ramp('#07080b', '#13161b', '#242830', '#3a4049', '#555c65', '#767e85', '#a0a7a9');
const CROW = ramp('#050508', '#0e0e16', '#1a1b28', '#2b2d3e', '#444760');
const GORE = ramp('#0e0204', '#250508', '#43090c', '#660e10', '#8a1916', '#ac3324');
/** was glüht: das Schriftband, die ganze Glocke im Schlag, sein Auge */
const GLOW = emi('#ffd27a'),
  GLOW_DIM = emi('#c9822a'),
  EMBER = emi('#8a4a14'),
  EMBER_DIM = emi('#4e240c'),
  EYE = emi('#ffdf96'),
  EYE_RIM = emi('#b8701c');
const BELL_SMEAR: Col[] = [0x5a3a14, 0x9c661c, 0xd6a040, 0xf4d88a];
const IRON_SMEAR: Col[] = [0x2c3038, 0x59626c, 0x98a2a6, 0xdfe6e4];

/** Maßstab gegenüber dem Schützen; v() misst seinen Leib und was er trägt */
const K = 1.15;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [5.8, -2, 0], shoulder: [12.4, 15.6, 0.4], left: [0, 0, 0], right: [0, 0, 0], knee: 3.4, hand: 2.6, arm: 1.12 };

/** Was an ihm fehlt (Pose.stowed, Summe): die Krähe, das Dach, die Glocke (sie ist bei lp, um lr gedreht), das ganze Gestell */
const NO_CROW = 1,
  NO_ROOF = 2,
  NO_BELL = 4,
  NO_FRAME = 8;

const low = (o: V3, y: number): V3 => (o[1] < y ? [o[0], y, o[2]] : o);

// ---------------------------------------------------------------- Stoffe

const wool =
  (seed: number, u = 0) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    const f = Math.sin(a * 3 + s.t * 6 + seed) + 0.5 * Math.sin(a * 5 - s.t * 9 + seed * 2);
    s.l += f > 0.95 ? 0.1 : f < -0.75 ? -0.17 : -0.02;
    if (u && s.t > u) {
      s.ramp = MUD;
      s.l -= 0.05;
    }
  };
const planks =
  (seed: number, across = false) =>
  (s: Spot): void => {
    const q = across ? s.y : s.x,
      r = across ? s.x : s.y;
    const g = noise(Math.floor(q * 0.9 + seed * 7 + 60), Math.floor(r * 0.18 + 40));
    s.l += g > 0.7 ? -0.16 : g < 0.18 ? 0.1 : 0;
  };
const beamy =
  (seed: number) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    const g = noise(Math.floor(a * 2.4 + 9 + seed), Math.floor(s.t * 5 + seed));
    s.l += g > 0.68 ? -0.17 : g < 0.2 ? 0.09 : 0;
  };
const roped = (s: Spot): void => {
  // gedreht: schräge Schläge
  const q = (((s.y / K) * 0.55 + Math.atan2(s.nx, s.nz) * 0.32) % 1 + 1) % 1;
  s.l += q < 0.4 ? -0.2 : 0.08;
};
/** Schindeln: Reihe um Reihe versetzt, da und dort Moos, manche fehlt */
const shingles =
  (seed: number, up: 1 | -1) =>
  (s: Spot): Col | void => {
    // x läuft vom First zur Traufe
    const row = (s.x * up) / (K * 3.1) + 9,
      i = Math.floor(row),
      f = row - i;
    const col = s.z / (K * 2.9) + 9 + (i & 1) * 0.5,
      j = Math.floor(col),
      g = col - j;
    const n = noise(i * 7 + seed, j * 5 + 3);
    if (n > 0.93) return SHINGLE[0];
    if (noise(i + 3 + seed, j + 11) > 0.72) s.ramp = MOSS;
    s.l += n > 0.6 ? 0.07 : n < 0.25 ? -0.09 : 0;
    // die untere Kante jeder Schindel wirft einen Schatten
    if (f > 0.76) s.l += 0.1;
    else if (f < 0.2) s.l -= 0.24;
    else if (g < 0.14) s.l -= 0.2;
  };

// ---------------------------------------------------------------- Die Glocke

/** ihr Umriss, vom Rand bis zur Haube */
const PROFILE: [number, number][] = [
  [0, 9.3], [0.9, 9.7], [1.8, 9.2], [3, 8.2], [4.6, 7.3], [6.6, 6.7], [9, 6.3], [11, 5.8], [12.6, 4.8], [13.7, 3], [14.3, 0],
].map(([y, r]) => [y * K, r * K]);
/** So hoch über dem Rand liegt ihre Achse */
const BELL_H = 17.2;

/** Die Glocke: M = wohin sie gerade hängt, o = die Mitte ihres Rands. hot = so sehr glüht sie (0..3), phi = der Klöppel (Grad), torn: ein Stück ist aus dem Rand gebrochen; shard: nur dieses Fünftel */
function bell(p: Puppet, M: M3, o: V3, group: number, opt: { hot?: number; phi?: number | null; torn?: boolean; shard?: number; crown?: boolean } = {}): void {
  const { hot = 0, phi = 0, torn = false, shard = -1, crown = true } = opt;
  const jag = (a: number): number => 1.4 * Math.sin(a * 9) + 0.9 * Math.sin(a * 23 + 1);
  // das Loch über seinem rechten Auge, und der Riss, der davon nach oben läuft
  const hole = (X: number, Y: number, Z: number): boolean => {
    const a = Math.atan2(X, Z) + 0.28;
    return Math.abs(a) < 0.56 && Y / K < 8.8 - Math.abs(a) * 5.4 + 0.6 * jag(a);
  };
  const sector = (X: number, Y: number, Z: number): boolean => {
    const a = (Math.atan2(X, Z) / TAU + 1 + 0.02 * Math.sin(Y * 1.1) + 0.03 * Math.sin(Y * 0.4 + 1)) % 1;
    return Math.floor(a * 5) === shard;
  };
  const clip = shard >= 0 ? sector : torn ? (X: number, Y: number, Z: number): boolean => !hole(X, Y, Z) : undefined;
  p.lathe(M, o, [0, 0, 0], PROFILE, BRONZE, {
    group,
    clip,
    tex: (s) => {
      const y = s.y / K,
        a = Math.atan2(s.x, s.z);
      if (s.t < 0) {
        // innen ist sie schwarz vor Alter; unten am Schlagring blank
        if (hot > 1 && !torn) {
          // ... und wenn sie gleich schlägt, glüht es darin
          const k = y + 0.8 * Math.sin(a * 6 + y);
          return k < 1.5 ? GLOW : k < 4.2 ? GLOW_DIM : k < 7.5 ? EMBER : k < 10 ? EMBER_DIM : BRONZE[0];
        }
        s.l = y < 1.6 ? s.l * 0.7 : s.l * 0.34;
        return;
      }
      // grün angelaufen, in Läufern von der Haube herab
      const run = 12.4 - 5.6 * noise(Math.floor(a * 3.2 + 20), 7) ** 2 - 3 * noise(Math.floor(a * 7 + 40), 3);
      if (y > run && !(y > 9.7 && y < 11.2)) s.ramp = PATINA;
      // das Schriftband
      if (y > 7.4 && y < 10.4) {
        const q = a * 4.4 + 40,
          i = Math.floor(q),
          f = q - i,
          g = (y - 7.4) / 3;
        if (g < 0.12 || g > 0.88) {
          s.ramp = BRONZE;
          s.l += g > 0.5 ? 0.16 : -0.2;
        } else {
          // Buchstaben, die keiner mehr lesen kann
          const c = noise(i, 5),
            bar = f > 0.24 && f < 0.44,
            cross = f > 0.24 && f < 0.8 && (c > 0.5 ? g > 0.62 : g < 0.36),
            foot = c < 0.3 && f > 0.6 && f < 0.8;
          if (bar || cross || foot) {
            if (hot > 1) return GLOW;
            if (hot > 0) return GLOW_DIM;
            s.l -= 0.3;
          } else s.l += 0.04;
        }
      }
      // Wülste
      if ((y > 5.1 && y < 5.7) || (y > 2.6 && y < 3.1)) s.l -= 0.2;
      else if ((y > 5.7 && y < 6.2) || (y > 3.1 && y < 3.6)) s.l += 0.12;
      // der Schlagring ist blank
      if (y < 1.7) s.l += 0.1;
      if (hot > 2) s.l += 0.3;
      if (torn) {
        // Riss
        const c = a + 0.28 - 0.13 * Math.sin(y * 1.5) - 0.05 * Math.sin(y * 4);
        if (y > 7.6 && y < 13 && Math.abs(c) < 0.075) return BRONZE[0];
        if (y > 7.6 && y < 13 && c > 0 && c < 0.17) s.l += 0.16;
      }
      const n = noise(Math.floor(a * 6 + 30), Math.floor(y * 1.1));
      if (n > 0.86) s.l -= 0.1;
    },
  });
  if (crown) {
    // die Krone: drei Henkel
    for (const x of [-1.7, 0, 1.7]) p.ball(M, o, v(x, 15, 0), v(0.75, 1.7, 1.9), BRONZE, { group: group + 1, tex: (s) => void (s.l -= 0.08) });
  }
  if (phi !== null) {
    // der Klöppel: ein eiserner Stiel, unten der Ballen, darunter noch ein Stummel
    const C = times(M, rot(0, phi, 0)),
      t = at(M, o, v(0, 12.6, 0)),
      w = (y: number): V3 => add(t, turn(C, v(0, -y, 0)));
    p.limb(w(0), w(11.6), 0.7 * K, 0.9 * K, M[2], IRON, { group: group + 2 });
    p.ball(C, w(12.8), [0, 0, 0], v(2, 2.1, 2), IRON, { group: group + 2, tex: (s) => void (s.l += 0.06) });
    p.limb(w(14), w(15.6), 0.9 * K, 0.7 * K, M[2], IRON, { group: group + 2 });
  }
}

/** Der Schall: links und rechts der Glocke stehen Bögen in der Luft und weiten sich (k = 0..1) */
function ringing(p: Puppet, M: M3, o: V3, k: number): void {
  const c = at(M, o, v(0, 7, 0)),
    level = rot(0, 0, 0);
  for (let i = 0; i < 3; i++) {
    if (i === 2 && k < 0.3) continue;
    const r = 15 + 4 * k + i * 4.2,
      h = 5 + i * 2.6 + 2 * k;
    p.lathe(level, c, v(0, -h, 0), [[0, r - 3], [h * 0.5, r - 0.8], [h, r], [h * 1.5, r - 0.8], [h * 2, r - 3], [h * 2 + 0.01, 0]].map(([y, q]) => [y * K, q * K]), BRONZE, {
      group: 190 + i,
      rim: 0.42 - i * 0.06,
      clip: (_x, y) => y < h * 2 * K - 0.05,
      tex: () => (i + (k > 0.5 ? 1 : 0) < 2 ? GLOW : GLOW_DIM),
    });
  }
}

// ---------------------------------------------------------------- Das Gestell und das Dach

/** So steht das Gestell auf seinem Rücken: er geht gebückt, es bleibt fast aufrecht (sag = wie weit es nach vorn gerutscht ist, Grad) */
const mount = (B: Bones, sag: number): { F: M3; o: V3 } => ({ F: times(B.C, rot(0, -31 + sag, 0)), o: at(B.C, B.waist, v(0, 7.6, -8.4)) });
const PIVOT = 30,
  POST = 12.6;

function frame(p: Puppet, F: M3, o: V3, broken: boolean): void {
  const w = (x: number, y: number, z: number): V3 => at(F, o, v(x, y, z));
  // das Tragbrett am Rücken, quer darüber zwei Latten
  p.box(F, o, v(0, 3, 0.4), v(9.6, 7.6, 0.9), WOOD, { group: 40, tex: planks(3) });
  for (const y of [-1.4, 7]) p.box(F, o, v(0, y, -1), v(13.4, 1.35, 0.8), WOOD, { group: 41, tex: planks(5 + y, true) });
  for (const x of [-POST, POST]) for (const y of [-1.4, 7]) p.ball(F, w(x, y, -2.2), [0, 0, 0], v(0.8, 0.8, 0.6), IRON, { group: 42 });
  for (const s of [1, -1]) {
    const top = broken ? (s > 0 ? 15.5 : 11) : PIVOT + 1;
    p.limb(w(s * POST, -6, 0), w(s * POST, top, 0), 1.55 * K, 1.45 * K, F[2], WOOD, { group: s > 0 ? 43 : 44, tex: beamy(s + 2) });
    if (broken) {
      // zersplittert: helle Späne
      for (let i = 0; i < 3; i++) p.limb(w(s * POST + (i - 1) * 1, top - 1, 0.5 * (i - 1)), w(s * POST + (i - 1) * 1.6, top + 2.6 + 2.2 * noise(i, s + 3), 0.4 * (i - 1)), 0.75 * K, 0.2 * K, F[2], WOOD, { group: 45, tex: (t) => void (t.l += 0.24) });
    } else {
      // Streben nach vorn und hinten, oben die Schwelle, auf der das Dach liegt
      p.limb(w(s * POST, 19.5, 0), w(s * POST, 28.6, 7.4), 0.85 * K, 0.85 * K, F[0], WOOD, { group: s > 0 ? 46 : 47, tex: beamy(6) });
      p.limb(w(s * POST, 19.5, 0), w(s * POST, 28.6, -7.4), 0.85 * K, 0.85 * K, F[0], WOOD, { group: s > 0 ? 46 : 47, tex: beamy(7) });
      p.box(F, w(s * POST, PIVOT, 0), [0, 0, 0], v(1.3, 1.2, 9), WOOD, { group: 48, tex: planks(8) });
      // Eisen hält die Achse
      p.tube(times(F, rot(90, 0, 0)), w(s * (POST + 1.7), PIVOT - 2.4, 0), [0, 0, 0], 1.6 * K, 0.7 * K, IRON, { group: 49 });
    }
  }
}

/** Das Dach: zwei Flächen Schindeln über dem First, vorn und hinten ein Giebelbrett. o = Mitte zwischen den Traufen */
function roof(p: Puppet, F: M3, o: V3, half = 0): void {
  for (const s of [1, -1] as const) {
    if (half && half !== s) continue;
    const S = times(F, rot(0, 0, -s * 34)),
      c = at(F, o, v(s * 8, 5.2, 0));
    p.box(S, c, [0, 0, 0], v(9.8, 0.9, 9.6), SHINGLE, { group: s > 0 ? 50 : 51, tex: (t) => (Math.abs(t.ny) > 0.5 ? shingles(s > 0 ? 2 : 9, s)(t) : ((t.ramp = WOOD), void (t.l += 0.04))) });
  }
  if (half) return;
  for (const z of [6.4, -6.4]) {
    p.box(F, o, v(0, 4.6, z), v(11.6, 5, 0.5), WOOD, {
      group: 52,
      clip: (x, y) => y / K < 4.2 - Math.abs(x / K) * 0.7 && Math.hypot(x / K, (y / K + 1) * 1.1) > 1.7,
      tex: planks(z > 0 ? 11 : 13),
    });
    p.ball(F, o, v(0, 3.7, z * 0.8), v(2.2, 2.4, 0.3), CROW, { group: 53, tex: () => CROW[0] });
  }
  // der First, an beiden Enden ein Knauf
  p.limb(at(F, o, v(0, 11, -9.4)), at(F, o, v(0, 11, 9.4)), 1.15 * K, 1.15 * K, F[1], WOOD, { group: 54, tex: beamy(4) });
}

/** Die Glocke hängt an ihrer Achse: wo sie bei diesem Ausschlag ist */
function hung(F: M3, o: V3, q: Pose): { M: M3; o: V3; axis: V3 } {
  const axis = at(F, o, v(0, PIVOT - 2.4, 0));
  const M = times(F, rot(0, q.lr[0], q.lr[1]));
  return { M, o: add(axis, turn(M, v(0, -BELL_H, 0))), axis };
}
/** Das Joch, an dem sie hängt; links draußen sitzt der Hebel, an dem das Seil zieht */
function yoke(p: Puppet, M: M3, axis: V3): V3 {
  const w = (x: number, y: number, z: number): V3 => at(M, axis, v(x, y, z));
  p.box(M, axis, v(0, -0.2, 0), v(10.2, 1.7, 1.8), WOOD, { group: 60, tex: planks(17, true) });
  for (const x of [-3.4, 3.4]) p.box(M, axis, v(x, -0.4, 0), v(0.8, 2.3, 2.2), IRON, { group: 61 });
  p.limb(w(-15.6, 0, 0), w(15.8, 0, 0), 0.8 * K, 0.8 * K, M[2], IRON, { group: 62 });
  const tip = w(15.9, 1, 9.4);
  p.limb(w(15.9, -0.3, -2.6), tip, 1.05 * K, 0.8 * K, M[0], WOOD, { group: 63, tex: beamy(9) });
  p.ball(M, tip, [0, 0, 0], v(1.1, 1.1, 1.1), IRON, { group: 64 });
  return tip;
}

/** Ein Seil von a nach b, das um sag durchhängt */
function rope(p: Puppet, a: V3, b: V3, sag: number, group: number, r = 0.72): void {
  const n = Math.max(2, Math.min(9, Math.round(len(sub(b, a)) / (5 * K))));
  const link = (i: number): V3 => {
    const u = i / n,
      o = mix(a, b, u);
    return low([o[0], o[1] - Math.sin(u * Math.PI) * sag * K, o[2]], 1);
  };
  for (let i = 0; i < n; i++) p.limb(link(i), link(i + 1), r * K, r * K, [0, 0, 1], ROPE, { group, tex: roped });
}
/** ... und sein loses Ende: es schwingt nach, unten ein Knoten */
function tail(p: Puppet, q: Pose, a: V3, n: number, l: number, side: V3, ph: number, group: number, r = 0.72): void {
  let o = a;
  for (let i = 0; i < n; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.9 + ph),
      ground = o[1] < 2;
    const e = low(add(o, mul(norm(add(add([0, ground ? -0.1 : -1, 0], mul(q.wind, 0.8)), mul(side, 0.22 * u + (ground ? 0.7 : 0)))), l * K)), 1);
    p.limb(o, e, r * K, r * K, [0, 0, 1], ROPE, { group, tex: roped });
    o = e;
  }
  p.ball(rot(0, 0, 0), o, [0, 0, 0], v(r * 1.9, r * 1.7, r * 1.9), ROPE, { group: group + 1, tex: (s) => void (Math.sin(s.y * 2.4 + s.x) > 0.2 ? (s.l -= 0.2) : 0) });
}

// ---------------------------------------------------------------- Die Krähe

/** t = 0: sie hockt (wave: sie sieht sich um); sonst schlägt sie mit den Flügeln (t zählt die Schläge weiter) */
function crow(p: Puppet, o: V3, yaw: number, t: number, look: number, caw: boolean): void {
  const fly = t > 0;
  const M = rot(yaw, fly ? -8 : -24, 0),
    w = (x: number, y: number, z: number): V3 => at(M, o, v(x, y, z));
  p.ball(M, o, v(0, 2.7, 0), v(1.7, 1.75, 3.1), CROW, { group: 70, tex: (s) => void (Math.sin(s.z * 1.7 + Math.abs(s.x)) > 0.5 ? (s.l += 0.1) : 0) });
  p.box(times(M, rot(0, -6, 0)), w(0, 2.3, -3.9), [0, 0, 0], v(1.1, 0.4, 2.2), CROW, { group: 71 });
  const N = times(M, rot(look, 24, 0)),
    n = w(0, 4.1, 2.3);
  p.ball(N, n, v(0, 0.8, 0.2), v(1.35, 1.35, 1.5), CROW, { group: 70, tex: (s) => (Math.hypot(s.y / K - 0.25, s.z / K - 0.55) < 0.42 ? EYE_RIM : void 0) });
  p.limb(at(N, n, v(0, 0.9, 1.3)), at(N, n, v(0, caw ? 1.5 : 0.5, 3.4)), 0.62 * K, 0.25 * K, M[1], IRON, { group: 72 });
  if (caw) p.limb(at(N, n, v(0, 0.4, 1.3)), at(N, n, v(0, -0.8, 2.9)), 0.5 * K, 0.22 * K, M[1], IRON, { group: 72 });
  if (!fly) {
    for (const s of [1, -1]) {
      p.limb(w(s * 1.55, 3.2, 1.2), w(s * 1.3, 2.3, -3.3), 1 * K, 0.5 * K, M[0], CROW, { group: 73 + s, tex: (q) => void (Math.sin(q.t * 13) > 0.3 ? (q.l += 0.12) : 0) });
      p.limb(w(s * 0.7, 1.4, 0.3), w(s * 0.7, 0.1, 0.9), 0.35 * K, 0.35 * K, M[2], IRON, { group: 72 });
    }
    return;
  }
  const up = [1, 0.2, -0.7, -0.1][Math.floor(t) & 3];
  for (const s of [1, -1]) {
    const a = w(s * 1.2, 3.6, 1.9),
      b = w(s * 1.2, 3.2, -1.7),
      c = w(s * 5.4, 3.6 + 4.4 * up, 2.4),
      d = w(s * 5, 3.2 + 4 * up, -2.2),
      e = w(s * 10.4, 3.4 + 7.4 * up - 1.4 * Math.abs(up), 0.4),
      f = w(s * 9.4, 3 + 6.6 * up, -3.4);
    const plume = (q: Spot): void => void (Math.sin(q.y * 12) > 0.4 ? (q.l += 0.12) : (q.l -= 0.05));
    p.skin(a, c, b, d, [0, 0, 0], 0, CROW, { group: 74 + s, tex: plume });
    p.skin(c, e, d, f, [0, 0, 0], 0, CROW, { group: 74 + s, tex: plume });
  }
}

// ---------------------------------------------------------------- Der Leib

/** Was an ihm herabhängt, geht den Beinen aus dem Weg */
function shove(B: Bones, r: number): (o: V3) => V3 {
  const S: [V3, V3, number][] = [];
  for (const l of B.legs) S.push([l.j, l.k, 3.6 * K + r], [l.k, l.a, 3 * K + r]);
  S.push([B.hip, B.waist, 5.4 * K + r]);
  return (o) => {
    for (const [a, b, R] of S) {
      const d = sub(b, a),
        t = Math.max(0, Math.min(1, dot(sub(o, a), d) / (dot(d, d) || 1)));
      const c = mix(a, b, t),
        e = sub(o, c),
        l = len(e);
      if (l < R && l > 1e-3) o = add(c, mul(e, R / l));
    }
    return o;
  };
}
/** Eine Stoffbahn hängt von a herab: n Stücke der Länge l; out = wohin sie vom Leib weg fällt */
function drape(q: Pose, a: V3, n: number, l: number, ph: number, out: V3, side: V3, off: (o: V3) => V3, spread = 0.2): V3[] {
  const o = [a];
  const u0 = norm(out);
  const against = Math.min(0, dot(q.wind, u0));
  const wind = sub(q.wind, mul(u0, against * 0.85));
  for (let i = 0; i < n; i++) {
    const u = Math.sin(q.wave * TAU - i * 1.0 + ph),
      ground = a[1] < 2;
    const d = norm(add(add(mul(wind, 0.5 + 0.14 * i), [0, ground ? -0.1 : -1, 0]), add(mul(u0, ground ? 1 : spread + 0.07 * u), mul(side, 0.08 * u))));
    a = low(off(add(a, mul(d, l * K))), 0.9);
    o.push(a);
  }
  return o;
}
/** Bahnen zu Stoff verwebt; der Saum (letztes Stück) ist ausgefranst und schwarz von Ruß und Schlamm */
function weave(p: Puppet, lanes: V3[][], ramp: Col[], group: number, seed: number, hem = true): void {
  for (let j = 0; j + 1 < lanes.length; j++) {
    const A = lanes[j],
      C = lanes[j + 1],
      n = Math.min(A.length, C.length) - 1;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      p.skin(A[i], A[i + 1], C[i], C[i + 1], [0, 0, 0], 0, ramp, {
        group,
        clip: hem && last ? (u, w) => u < 0.5 + 0.5 * noise(Math.floor(w * 3) + j * 3, seed) : undefined,
        tex: (t) => {
          const f = Math.sin((j + t.y) * 3.9 + seed) + 0.45 * Math.sin((i + t.x) * 1.3 + j * 1.7);
          t.l += f > 0.8 ? 0.11 : f < -0.55 ? -0.17 : -0.02;
          if (t.z < 0) t.l -= 0.2;
          const d = i + t.x - (n - 1.15) - 0.5 * noise(j * 3 + Math.floor(t.y * 3), seed + 2);
          if (hem && d > 0) {
            t.ramp = MUD;
            t.l -= d > 0.6 ? 0.08 : 0;
          }
        },
      });
    }
  }
}

function legs(p: Puppet, B: Bones): void {
  for (const { left, j, k, a, T, front: f } of B.legs) {
    const gr = left ? 10 : 20;
    p.limb(j, k, 3.5 * K, 2.6 * K, f, WOOL, { group: gr, tex: (s) => void (s.l -= 0.3) });
    // dürre Waden, mit Lappen umwickelt
    p.limb(k, a, 2.5 * K, 1.75 * K, f, FLESH, {
      group: gr + 1,
      tex: (s) => {
        const y = s.t * 5.4 + Math.atan2(s.nx, s.nz) * 0.2;
        if (s.t > (left ? 0.34 : 0.56)) {
          s.ramp = WOOL;
          s.l += ((y % 1) + 1) % 1 < 0.3 ? -0.26 : -0.06;
        } else if (Math.sin(s.t * 17) > 0.7) s.l -= 0.1;
      },
    });
    // bloße Füße
    p.ball(T, a, v(0, -1.2, 1.5), v(2.1, 1.7, 3.7), FLESH, { group: gr + 2, tex: (s) => void (s.nz < -0.1 ? ((s.ramp = WOOL), (s.l -= 0.1)) : 0) });
    for (const x of [-1.3, -0.45, 0.45, 1.3]) p.ball(T, a, v(x, -2, 4.9 - Math.abs(x) * 0.3), v(0.55, 0.65, 0.9), FLESH, { group: gr + 3, tex: (s) => void (s.l += 0.08) });
  }
}

/** Der Kopf: Tonsur, zugewachste Ohren, ein zugenähter Mund. hot: seine Augen glühen auf */
function head(p: Puppet, N: M3, nape: V3, q: Pose, hot: number): void {
  const lit = q.off === 0;
  const o = at(N, nape, v(0, 1.3, 0.8));
  const w = (x: number, y: number, z: number): V3 => at(N, o, v(x, y, z));
  p.limb(w(0, -3.4, -1.4), w(0, 2, 0.8), 2.5 * K, 2.4 * K, N[2], FLESH, { group: 80, tex: (s) => void (s.l -= 0.16 + (Math.sin(Math.atan2(s.nx, s.nz) * 6) > 0.5 ? 0.12 : 0)) });
  p.ball(N, o, v(0, 6.2, 0.9), v(4.5, 4.7, 5.2), FLESH, {
    group: 81,
    tex: (s) => {
      const x = s.x / K,
        y = s.y / K,
        z = s.z / K;
      if (y >= 2) {
        // Altersflecken, eine Schramme vom Klöppel
        if (noise(Math.floor(s.x * 0.8 + 20), Math.floor(s.z * 0.8 + 20)) > 0.84) s.l -= 0.14;
        else s.l += 0.05;
        return;
      }
      if (z > 1.2 && y < 1.2) {
        // tiefe Höhlen, darin glimmt es
        for (const e of [1.75, -1.75]) {
          const d = Math.hypot((x - e) / 1.35, (y + 0.15) / 1.15);
          if (d < 1) {
            const c = Math.hypot(x - e * 0.94, y + 0.2);
            if (lit && c < (hot > 1 ? 0.85 : 0.52)) return EYE;
            if (lit && c < (hot > 1 ? 1.25 : 0.86)) return EYE_RIM;
            return FLESH[0];
          }
          if (d < 1.4) s.l -= 0.16;
        }
      }
    },
  });
  // der Haarkranz: rings um den kahlen Schädel stehen ihm die Zotteln ab
  p.ball(N, o, v(0, 6.4, 0), v(5.3, 4.4, 5.6), HAIR, {
    group: 86,
    clip: (x, y, z) => {
      const a = Math.atan2(x, z),
        Y = y / K;
      return Math.abs(a) > 0.86 && Y < 1.3 + 0.7 * Math.sin(a * 9) && Y > (Math.abs(a) > 1.9 ? -2.7 : -0.4) + 0.6 * Math.sin(a * 13);
    },
    tex: (s) => void (s.l += Math.sin(Math.atan2(s.x, s.z) * 15 + s.y * 0.4) > 0.1 ? 0.16 : -0.06),
  });
  // Brauenwulst, die Nase wie ein Schnabel, eingefallene Wangen
  p.limb(w(-2.9, 7.4, 5), w(2.9, 7.4, 5), 0.95 * K, 0.95 * K, N[2], FLESH, { group: 81, tex: (s) => void (s.l -= 0.02) });
  p.limb(w(0, 6.8, 5.6), w(0, 4.1, 7.5), 0.75 * K, 1.05 * K, N[2], FLESH, { group: 82, tex: (s) => void (s.l += 0.05) });
  for (const s of [1, -1]) p.ball(N, o, v(s * 2.6, 4.2, 4), v(1.5, 1.2, 1.6), FLESH, { group: 81 });
  p.ball(N, o, v(0, 2.4 - 0.1 * q.slide, 3.5), v(3.1, 2.9, 2.9), FLESH, {
    group: 83,
    tex: (s) => {
      const x = s.x / K,
        y = s.y / K;
      if (s.z > 0 && Math.abs(x) < 2.6) {
        // der Mund: ein Strich, darüber sechs grobe Stiche
        if (Math.abs(y - 0.5) < 0.3) return FLESH[0];
        if (Math.abs(y - 0.5) < 1.1 && (((x * 1.05 + 9) % 1) + 1) % 1 < 0.36) return SCAP[0];
      }
      if (y < -0.9) s.l -= 0.12;
    },
  });
  for (const s of [1, -1]) {
    // die Ohren stehen ab; das Wachs ist ihm den Hals hinabgelaufen
    p.ball(times(N, rot(s * 24, 0, 0)), w(s * 4.7, 5.4, 0.4), [0, 0, 0], v(0.8, 2, 1.5), FLESH, { group: 84 });
    p.ball(N, w(s * 5.3, 5.2, 0.6), [0, 0, 0], v(0.8, 1.05, 1), WAX, { group: 85 });
    p.limb(w(s * 5.2, 4.6, 0.7), w(s * 4, 0.9 + (s > 0 ? 0 : 1.2), 1.1), 0.62 * K, 0.36 * K, N[2], WAX, { group: 85 });
  }
}

/** Der Klöppel, seit er ihn in der Faust hat: der Stiel läuft mit +z aus der Hand */
const REACH = 17;
function clapper(p: Puppet, M: M3, o: V3): void {
  const w = (z: number): V3 => at(M, o, v(0, 0, z));
  p.tube(M, w(-4.4), [0, 0, 0], 1.5 * K, 0.6 * K, IRON, { group: 112, clip: (x, y) => Math.hypot(x, y) > 0.7 * K });
  p.limb(w(-3.6), w(REACH - 2), 0.85 * K, 1.05 * K, M[1], IRON, { group: 110, tex: (s) => (s.t < 0.36 ? void ((s.ramp = ROPE), roped(s)) : void 0) });
  p.ball(M, w(REACH), [0, 0, 0], v(2.7, 2.7, 2.9), IRON, { group: 111, tex: (s) => void (s.z > 1 * K ? ((s.ramp = BRONZE), (s.l -= 0.04)) : (s.l += 0.05)) });
  p.limb(w(REACH + 2.4), w(REACH + 4.6), 1.1 * K, 0.85 * K, M[1], IRON, { group: 110 });
}

/** Ohne sein Gestell richtet er sich ein Stück auf */
const lighten = (q: Pose): Pose => ({ ...q, hip: [q.hip[0], q.hip[1] + 1, q.hip[2] + 1.6], cr: [q.cr[0], q.cr[1] * 0.5, q.cr[2]], nr: [q.nr[0] * 0.5, q.nr[1] * 0.42, q.nr[2]] });

/** Hängt den Leib an das Skelett in dieser Haltung. */
function dress(q0: Pose): Puppet {
  const p = new Puppet();
  p.blood = GORE;
  const worn = q0.worn > 0,
    alive = q0.off === 0;
  const q = worn && alive ? { ...lighten(q0), ar: 1, hl: q0.lp } : q0;
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck } = B;
  const fw = turn(C, [0, 0, 1]),
    side = turn(C, [1, 0, 0]);
  p.muzzle = neck;
  const hot = q.fire;
  const gone = (f: number): boolean => (q.stowed & f) !== 0;

  if (q.solo === 1) return shed(new Puppet(), q.shells);
  if (q.solo === 3) return torn(p, q, B, worn);
  legs(p, B);
  // ================================================================ Die Kutte
  p.ball(H, hip, v(0, -0.6, 0), v(6.6, 4.4, 5.2), WOOL, { group: 1, tex: (s) => void (s.l -= 0.1) });
  p.ball(C, waist, v(0, 3.4, 0.2), v(7.2, 6.6, 5.6), WOOL, { group: 2, tex: wool(1) });
  p.ball(C, waist, v(0, 10.6, -0.8), v(10.2, 7.4, 6.8), WOOL, { group: 2, tex: wool(4) });
  const off = shove(B, 0.6 * K);
  const ring = 13;
  const lanes: V3[][] = [];
  for (let i = 0; i <= ring; i++) {
    const a = (i / ring) * TAU,
      d = add(mul(H[0], Math.sin(a)), mul(H[2], Math.cos(a)));
    lanes.push(drape(q, at(H, hip, v(6.7 * Math.sin(a), 1.2, 5.3 * Math.cos(a))), 4, 4.5, a * 2, d, side, off));
  }
  weave(p, lanes, WOOL, 3, 5);
  // das Skapulier: vorn und hinten eine dunkle Bahn, von der Schulter bis übers Knie
  const off2 = shove(B, 1.5 * K);
  const strip = (s: 1 | -1): void => {
    const L = [-3.9, 0, 3.9].map((x, i) => {
      const top = [at(C, waist, v(x * 1.1, 15.8, s * 4.6)), at(C, waist, v(x * 1.05, 10.6, s > 0 ? 6.7 : -8.2)), at(C, waist, v(x, 4.4, s * 6.4)), at(H, hip, v(x, 1.2, s * 6.2))];
      return [...top, ...drape(q, top[3], 3, 5, i * 0.6 + s, mul(H[2], s), side, off2, 0.24).slice(1)];
    });
    weave(p, L, SCAP, 4, s + 6);
  };
  strip(1);
  strip(-1);
  // die Kapuze, zurückgeschlagen: ein Wulst um den Hals, im Nacken ein Sack
  p.ball(C, waist, v(0, 15.7, 0), v(6.8, 2.2, 5), SCAP, { group: 5, tex: wool(7) });
  p.ball(C, waist, v(0, 14.4, -5.4), v(5, 4.2, 2.6), SCAP, { group: 5, tex: wool(9) });
  // der Strick um den Leib, die Enden baumeln
  p.ball(H, hip, v(0, 2.4, 0.1), v(7.6, 3, 6.4), ROPE, { group: 6, clip: (_x, y) => Math.abs(y) < 0.95 * K, tex: (s) => void (Math.sin(Math.atan2(s.x, s.z) * 15 + s.y * 1.6) > 0 ? (s.l -= 0.2) : 0) });
  tail(p, q, at(H, hip, v(-3.4, 1.4, 6.8)), 3, 3, side, 0.4, 7, 0.62);
  tail(p, q, at(H, hip, v(-2, 1.4, 7)), 2, 3, side, 1.2, 7, 0.62);

  // ================================================================ Das Gestell auf dem Buckel
  const { F, o: base } = mount(B, worn ? 12 : 40 * q.slide);
  // Gurte: über die Schultern, unter den Achseln hindurch
  for (const s of [1, -1]) {
    if (gone(NO_FRAME)) break;
    const P: V3[] = [at(F, base, v(s * 7, 9, 0.8)), at(C, waist, v(s * 7.4, 17.4, -1.5)), at(C, waist, v(s * 7.2, 14.6, 5)), at(C, waist, v(s * 7.4, 7.6, 6.2)), at(C, waist, v(s * 8, 2.6, 1.4)), at(F, base, v(s * 7, -1, 0.8))];
    for (let i = 0; i < 5; i++) p.limb(P[i], P[i + 1], 1.15 * K, 1.15 * K, fw, MUD, { group: 8, tex: (t) => void (i === 2 && t.t > 0.4 && t.t < 0.62 ? ((t.ramp = IRON), (t.l += 0.1)) : 0) });
  }
  const hands = B.arms;
  let tip: V3 | null = null;
  if (!gone(NO_FRAME)) {
    frame(p, F, base, worn);
    if (!worn) {
      const g = hung(F, base, q);
      tip = yoke(p, times(F, rot(0, q.lr[0], 0)), g.axis);
      if (!gone(NO_BELL)) {
        bell(p, g.M, g.o, 64, { hot, phi: q.lr[2] });
        if (hot > 2) ringing(p, g.M, g.o, q.wave % 1);
        // (hier glüht es auf, wenn er ausholt: draw/brood.ts)
        p.muzzle = at(g.M, g.o, v(0, 2 * K, 0));
      }
      const ridge = at(F, base, v(0, PIVOT + 1.2, 0));
      if (!gone(NO_ROOF)) roof(p, F, ridge);
      if (!gone(NO_CROW)) crow(p, at(F, ridge, v(0, 12 + (q.shells > 0 ? 1.6 : 0), 4.6)), 62, q.shells, 40 * Math.sin(q.wave * TAU), q.shells > 0);
    }
  }
  // im Tod: die Krähe fliegt davon, das Gestell liegt in Trümmern (shells = so viele Bilder ist das her)
  if (!alive && !worn) {
    const T = q.shells;
    if (gone(NO_CROW) && Math.abs(q.lr[1] + 360) < 8) {
      // (steht die Glocke auf ihm, kommt sie zurück und setzt sich darauf)
      const seat = add(mul(q.lp, K), v(0, 9.4, 0)),
        u = Math.max(0, 9 - T);
      crow(p, add(seat, v(3.4 * u, 6.2 * u - 0.16 * u * u, -1.2 * u)), u > 0 ? -76 : -52, u > 0 ? T : 0, 30 * Math.sin(T * 1.9), u === 0 && T % 3 === 1);
    } else if (gone(NO_CROW) && T > 0 && T < 11) crow(p, v(2 + 4.4 * T, 78 + 3.4 * T, -4 - 2 * T), 62, T, 0, T < 4);
    if (gone(NO_FRAME)) wreck(p, T * 1.9, true, -6);
  }
  if (q.solo === 4) {
    if (worn) shards(p, q.shells);
  } else if (gone(NO_BELL)) {
    const M = rot(...q.lr);
    bell(p, M, at(M, mul(q.lp, K), v(0, -7, 0)), 64, { hot, phi: worn ? null : 18, torn: worn });
  }

  // ================================================================ Kopf – und was darauf sitzt
  // (im Dunkel der Glocke sieht man vor allem, wie es glimmt)
  head(p, N, neck, q, worn ? 2 : hot);
  if (worn && !gone(NO_BELL) && q.solo !== 4) {
    const M = times(N, rot(0, q.lr[0] * 0.3, q.lr[1] - 5));
    const o = add(at(N, neck, v(0, 2.6, 1.8)), mul(M[1], q.slide * 13 * K));
    bell(p, M, o, 64, { hot, phi: null, torn: true });
    p.muzzle = at(M, o, v(0, 7 * K, 0));
    // vom Joch ist ein Stück daran hängen geblieben, und das abgerissene Seil
    const c = at(M, o, v(0, 17, 0));
    p.box(times(M, rot(0, 0, 8)), c, v(1.4, 0, 0), v(7.4, 1.6, 1.7), WOOD, { group: 60, tex: planks(17, true) });
    p.box(times(M, rot(0, 0, 8)), c, v(-1.4, 0, 0), v(0.9, 2.1, 2.1), IRON, { group: 61 });
    for (let i = 0; i < 3; i++) p.limb(at(M, c, v(-5.6, -0.9 + i * 0.7, (i - 1) * 0.7)), at(M, c, v(-8.6 - 1.4 * noise(i, 4), -1.6 + i * 1.1, (i - 1))), 0.75 * K, 0.2 * K, fw, WOOD, { group: 62, tex: (t) => void (t.l += 0.22) });
    tail(p, q, at(M, c, v(5.4, -0.8, -1.6)), 5, 3.8, side, 0.8, 66);
    if (hot > 2) ringing(p, M, o, q.wave % 1);
  }

  // ================================================================ Arme
  for (const { s, left, sh, e, hand, M } of hands) {
    const gr = left ? 90 : 100;
    p.ball(C, sh, v(-s * 0.6, 0.2, 0), v(4, 4, 4), WOOL, { group: gr, tex: wool(11 + s) });
    p.limb(sh, mix(sh, e, 0.96), 3.5 * K, 3.6 * K, fw, WOOL, { group: gr, tex: wool(13 + s) });
    // der Ärmel: weit, unten offen – er hängt ihm vom Unterarm
    const cuff = mix(e, hand, 0.42);
    p.limb(e, cuff, 3.3 * K, 4.1 * K, fw, WOOL, { group: gr, tex: wool(15 + s, 0.78) });
    p.limb(e, add(cuff, v(0, -3.4, 0)), 3 * K, 2.1 * K, fw, WOOL, { group: gr, tex: wool(18 + s, 0.7) });
    p.ball(M, cuff, v(0, 3.7, 0), v(2.7, 1, 2.7), MUD, { group: gr, tex: () => MUD[0] });
    p.limb(cuff, hand, 1.9 * K, 1.55 * K, fw, FLESH, { group: gr + 1, tex: (t) => void (Math.sin(Math.atan2(t.nx, t.nz) * 4 + t.t * 3) > 0.6 ? (t.l -= 0.14) : 0) });
    // die Hände: groß, das Seil hat sie wund gerieben, ein Lappen darum
    p.ball(M, hand, v(0, 0.9, 0), v(2.5, 2.3, 2.3), FLESH, { group: gr + 2, tex: (t) => void (Math.abs(t.y / K + 0.4) < 0.9 ? ((t.ramp = WOOL), (t.l -= 0.05)) : 0) });
    const open = !alive || (worn && left);
    for (const x of [-1.6, -0.5, 0.6, 1.7]) {
      if (open) p.limb(at(M, hand, v(x, 2, 0.4)), at(M, hand, v(x * 1.5, 5.2 - Math.abs(x) * 0.4, 1.4)), 0.72 * K, 0.5 * K, fw, FLESH, { group: gr + 3 });
      else p.ball(M, hand, v(x, 2.1 - Math.abs(x) * 0.2, 1.2), v(0.7, 1.05, 1.35), FLESH, { group: gr + 3 + (x > 0 ? 1 : 0), tex: (t) => void (t.l += 0.06) });
    }
    p.limb(at(M, hand, v(-s * 2, 0, 0.9)), at(M, hand, v(-s * (open ? 3.4 : 0.8), open ? 2.6 : 1.6, 2.4)), 0.8 * K, 0.6 * K, fw, FLESH, { group: gr + 5 });
  }

  // ================================================================ Seil und Klöppel
  if (worn) {
    clapper(p, B.G, B.g);
  } else if (tip && alive) {
    // (die Rechte ist nicht immer daran: dann hängt es aus der Linken)
    const [l, r] = [hands[0].hand, hands[1].hand];
    const held = r[0] > -1.5 * K;
    const [a, b] = !held ? [l, add(l, v(-0.6, -2, 0.4))] : l[1] > r[1] ? [l, r] : [r, l];
    rope(p, tip, a, Math.max(0.4, (24 - len(sub(a, tip)) / K) * 0.24), 114);
    rope(p, a, b, 0, 114);
    tail(p, q, b, 4, 3.6, side, 0.2, 116);
  } else if (tip) tail(p, q, tip, 6, 4, side, 0.6, 116);

  // ================================================================ Schweif, Funken, Wunden
  if (q.trail) {
    if (worn) {
      for (let i = 0; i <= 10; i++) {
        const w = between(q.trail, q0, i / 10),
          o = bones({ ...lighten(w), ar: 1 }, BUILD);
        p.smear.push([at(o.G, o.g, v(0, 0, REACH - 3)), at(o.G, o.g, v(0, 0, REACH + 4))]);
      }
      p.smearCols = IRON_SMEAR;
    } else {
      for (let i = 0; i <= 10; i++) {
        const w = between(q.trail, q, i / 10),
          m = mount(bones(w, BUILD), 0),
          g = hung(m.F, m.o, w);
        p.smear.push([at(g.M, g.o, v(0, 4, 0)), at(g.M, g.o, v(0, -1, 0))]);
      }
      p.smearCols = BELL_SMEAR;
    }
  }
  const hit = at(C, waist, v(-2, 8, 7));
  if (q.hurt > 0) {
    p.wounds.push({ at: hit, r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, v(4, 11, 6)), r: q.hurt * 0.8 }, { at: at(C, waist, v(-2, 8, -7)), r: q.hurt * 0.8 });
  }
  if (q.spray > 0) spray(p, C, hit, q.spray, 20);
  return p;
}

// ---------------------------------------------------------------- Was herabstürzt

/** Das Gestell bricht zusammen. T = Bilder seither; whole: samt Tragbrett und ganzer Pfosten (sonst ist nur das obere Stück ab, der Rest sitzt noch auf seinem Rücken) */
function wreck(p: Puppet, T: number, whole: boolean, back = 0): void {
  const t = Math.max(0, T);
  for (const s of [1, -1] as const) {
    // das Dach bricht im First auseinander
    const f = toss(v(s * 8, 70, -5 + back), [s * (2.6 + 0.5 * s), 2.4 - s * 0.8, -1.5 - 0.7 * s], 2.6 * K, t);
    const S = rot(s * 34 * f.k + (s < 0 ? 18 * f.k : 0), -14 * f.k * s, -s * (34 + (s > 0 ? -190 : 24) * f.k));
    p.box(S, f.at, [0, 0, 0], v(9.8, 0.9, 9.6), SHINGLE, { group: 200 + s, clip: (x, _y, z) => x * s > -8.6 * K + 2 * K * noise(Math.floor(z * 0.5 + 30), s + 4), tex: (q) => (Math.abs(q.ny) > 0.5 && q.ny * (f.k > 0.5 && s > 0 ? -1 : 1) > 0 ? shingles(s > 0 ? 2 : 9, s)(q) : ((q.ramp = WOOD), planks(4, true)(q))) });
    // die Pfosten
    const L = whole ? 17 : 8.6,
      g = toss(v(s * POST, whole ? 48 : 58, -5 + back), [s * 1.7, 1 + s, -2.2 + 1.2 * s], 1.6 * K, t);
    const M = rot(s * 52 * g.k + 14, 84 * g.k * (s > 0 ? 1 : -1), 0);
    const a = low(at(M, g.at, v(0, -L, 0)), 1.5 * K),
      b = low(at(M, g.at, v(0, L, 0)), 1.5 * K);
    p.limb(a, b, 1.55 * K, 1.45 * K, M[2], WOOD, { group: 204 + s, tex: beamy(s + 2) });
    const c = mix(a, b, 0.72);
    p.limb(c, low(at(M, c, v(0, 7, s * 5)), 1), 0.85 * K, 0.85 * K, M[0], WOOD, { group: 206 + s, tex: beamy(6) });
  }
  // das Giebelbrett, die Schwelle, ein paar Schindeln
  const h = toss(v(0, 70, 2 + back), [0.6, 3.4, 1.8], 1.4 * K, t);
  p.box(rot(24 * h.k, 96 * h.k, 30 * h.k), h.at, [0, 0, 0], v(9.6, 4.6, 0.5), WOOD, { group: 208, clip: (x, y) => y / K < 3.8 - Math.abs(x / K) * 0.7 && Math.hypot(x / K, y / K + 1) > 1.5, tex: planks(11) });
  for (let i = 0; i < 7; i++) {
    const a = noise(i, 21) * TAU,
      q = toss(v(8 * Math.sin(a), 72, -5 + back + 7 * Math.cos(a)), [Math.sin(a) * (2 + 2.4 * noise(i, 3)), 3 + 4 * noise(i, 6), Math.cos(a) * 2.6], 0.9 * K, t);
    p.box(rot(i * 50 + 200 * q.k, 300 * q.k * (i & 1 ? 1 : -1) + 8 * i, 0), q.at, [0, 0, 0], v(1.7, 0.45, 1.9), i % 3 ? SHINGLE : MOSS, { group: 210 + i });
  }
  if (whole) {
    const b = toss(v(0, 38, -9 + back), [-1.4, 1.6, -3.4], 1.3 * K, t);
    const M = rot(20 * b.k, -86 * b.k, 0);
    p.box(M, b.at, [0, 0, 0], v(9.6, 7.6, 0.9), WOOD, { group: 220, tex: planks(3) });
    for (const y of [-4.4, 4]) p.box(M, b.at, v(0, y, 1.4), v(13.4, 1.35, 0.8), WOOD, { group: 221, tex: planks(5 + y, true) });
  }
}

/** Das Joch zerbricht (solo = 1): was hinter ihm liegen bleibt – und die Krähe macht sich davon */
function shed(p: Puppet, T: number): Puppet {
  wreck(p, T * 1.3, false);
  if (T < 11) crow(p, v(2 + 4.6 * T, 82 + 3 * T - 0.05 * T * T, -2 - 2.6 * T), 62, T + 1, 0, T < 4);
  return p;
}

/** Es zerreißt ihn. slide = wie weit (0..1) */
function torn(p: Puppet, q: Pose, B: Bones, worn: boolean): Puppet {
  const T = Math.max(0, q.slide * 13);
  const { H, hip } = B;
  legs(p, B);
  p.ball(H, hip, v(0, -0.6, 0), v(6.6, 4.4, 5.2), WOOL, { group: 1, tex: (s) => void (s.ny > 0.35 ? ((s.ramp = GORE), (s.l += 0.08)) : (s.l -= 0.1)) });
  const lanes: V3[][] = [];
  for (let i = 0; i <= 9; i++) {
    const a = (i / 9) * TAU,
      d = add(mul(H[0], Math.sin(a)), mul(H[2], Math.cos(a)));
    lanes.push(drape(q, at(H, hip, v(6.7 * Math.sin(a), 1.2, 5.3 * Math.cos(a))), 3, 4.6, a * 2, d, H[0], shove(B, 0.6 * K)));
  }
  weave(p, lanes, WOOL, 3, 5);
  for (let i = 0; i < 3; i++) p.ball(H, hip, v(0.3 * i, 3.4 + i * 1.8, -1.4), v(1.1, 0.9, 1.1), WAX, { group: 4 });
  // Fetzen von Kutte und Skapulier, Knochen, was in ihm war
  for (let i = 0; i < 16; i++) {
    const a = noise(i, 11) * TAU,
      u = 1.6 + 3.6 * noise(i, 4);
    const f = toss(v(5 * Math.sin(a), 30 + 12 * noise(i, 6), 4 * Math.cos(a)), [Math.sin(a) * u, 4 + 7 * noise(i, 9), Math.cos(a) * u * 0.7 - 0.6], 1.4, T);
    const M = rot(i * 47 + 60 * f.k * (i & 1 ? 1 : -1), i * 31 + 300 * f.k, 0);
    if (i % 4 === 3) p.limb(at(M, f.at, v(0, 0, -3)), at(M, f.at, v(0, 0, 3)), 0.9 * K, 0.7 * K, [0, 1, 0.1], WAX, { group: 20 + i, tex: (s) => void (s.t < 0.3 ? (s.ramp = GORE) : 0) });
    else if (i % 4 === 1) p.ball(M, f.at, [0, 0, 0], v(1.6 + noise(i, 2), 1.2 + noise(i, 3), 1.8 + noise(i, 5)), GORE, { group: 20 + i });
    else p.box(M, f.at, [0, 0, 0], v(2.2 + 2 * noise(i, 2), 0.6, 2 + 2 * noise(i, 5)), i % 3 ? WOOL : SCAP, { group: 20 + i, clip: (x, _y, z) => noise(Math.floor(x * 0.6 + 20), Math.floor(z * 0.6 + 20) + i) > 0.16, tex: wool(i) });
  }
  // die Arme, noch im Ärmel
  for (const s of [1, -1]) {
    const f = toss(v(s * 12, 34, 2), [s * 3.6, 8 + 1.4 * s, s * 1.4 - 0.4], 2.8, T);
    const M = rot(s * 60 + 70 * f.k, 250 * f.k, 0);
    const e = f.at,
      a = low(at(M, e, v(0, 2, -8)), 2.6 * K),
      h = low(at(M, e, v(0, 3, 8)), 2 * K);
    p.limb(a, e, 3.4 * K, 3.4 * K, [0, 1, 0.1], WOOL, { group: 50 + s, tex: (o) => void (o.t < 0.12 ? (o.ramp = GORE) : wool(s)(o)) });
    p.limb(e, mix(e, h, 0.4), 3.3 * K, 3.8 * K, [0, 1, 0.1], WOOL, { group: 50 + s, tex: wool(s + 4, 0.7) });
    p.limb(mix(e, h, 0.4), h, 1.8 * K, 1.5 * K, [0, 1, 0.1], FLESH, { group: 52 + s });
    p.ball(M, h, v(0, 0, 0.9), v(2.4, 2, 2.4), FLESH, { group: 54 + s });
    for (const x of [-1.4, 0, 1.4]) p.limb(at(M, h, v(x, 0, 2.4)), at(M, h, v(x * 1.5, 0.8, 5)), 0.7 * K, 0.5 * K, [0, 1, 0.1], FLESH, { group: 56 + s });
  }
  // die Glocke steigt noch einmal, kommt auf dem Rand auf und bleibt schief liegen – angeschlagen mitsamt dem Kopf
  {
    const f = toss(v(0, worn ? 56 : 58, 0), [1.7, 8.8, 3.4], 7.4 * K, T);
    const M = rot(40 * f.k, 108 * f.k + 360 * (f.k < 1 ? f.k : 0), 20 * f.k);
    if (worn) head(p, M, at(M, f.at, v(0, -10, -1.4)), { ...q, off: 1, slide: 0.4 }, 0);
    bell(p, M, at(M, f.at, v(0, -7, 0)), 64, { phi: worn ? null : 14, torn: worn });
  }
  if (!worn) {
    const f = toss(v(0, 46, 8), [-2.8, 9.6, 2.4], 4 * K, T);
    const M = rot(-40 - 110 * f.k, 430 * f.k, 24 * f.k);
    head(p, M, at(M, f.at, v(0, -7, -1.6)), { ...q, off: 1, slide: 0.4 }, 0);
    wreck(p, T, true, -4);
    if (T < 11) crow(p, v(-2 - 4.4 * T, 84 + 3 * T, -4 - 1.6 * T), -70, T + 1, 0, true);
  } else {
    const f = toss(v(-14, 34, 6), [-3, 11, 1.4], 2.6 * K, T);
    const M = rot(-70, 540 * f.k, 0);
    clapper(p, M, at(M, f.at, v(0, 0, -7)));
    const b = toss(v(0, 38, -9), [1.6, 6, -4], 1.3 * K, T);
    const Q = rot(30 * b.k, -86 * b.k + 360 * (b.k < 1 ? b.k : 0), 0);
    p.box(Q, b.at, [0, 0, 0], v(9.6, 7.6, 0.9), WOOD, { group: 220, tex: planks(3) });
    for (const y of [-4.4, 4]) p.box(Q, b.at, v(0, y, 1.4), v(13.4, 1.35, 0.8), WOOD, { group: 221, tex: planks(5 + y, true) });
  }
  if (T > 0.2 && T < 6) spray(p, H, add(hip, v(0, 9, 0)), 0.5 + T * 0.28, 26);
  p.muzzle = hip;
  return p;
}

/** Die Glocke zerspringt ihm auf dem Kopf (seit T Bildern): fünf Scherben */
function shards(p: Puppet, T: number): void {
  for (let i = 0; i < 5; i++) {
    // (jede fliegt dorthin, wo sie saß)
    const a = ((i + 0.5) / 5) * TAU;
    const f = toss(v(1.5 * Math.sin(a), 53, 8 + 1.5 * Math.cos(a)), [Math.sin(a) * (5 + noise(i, 2)), 2.6 + 3.4 * noise(i, 5), Math.cos(a) * (4 + noise(i, 8)) + 0.8], 4.4 * K, T);
    const M = times(rot((a * 180) / Math.PI, (78 + 14 * noise(i, 3)) * f.k + (f.k < 1 ? 220 * f.k : 0), 0), rot(-(a * 180) / Math.PI, 0, 0));
    bell(p, M, at(M, f.at, v(-5.6 * Math.sin(a), -6, -5.6 * Math.cos(a))), 230 + i * 3, { phi: null, shard: i, crown: i === 0, hot: T < 2 ? 3 : T < 5 ? 1 : 0 });
  }
}

// ---------------------------------------------------------------- Bewegungen

/** Gebückt unter seiner Last, beide Fäuste am Seil: so steht er da – und darauf beruht alles andere. (gp, gr = der Klöppel, lp = die leere Linke, seit er blind ist) */
const stoop = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 22.4, -4],
      hr: [0, 6, 0],
      cr: [0, 30, 0],
      nr: [0, -28, 0],
      fl: [5.6, 4, 2.8],
      fr: [-5.6, 4, -2.6],
      tl: [18, 0, 0],
      tr: [-20, 0, 0],
      kl: [0.5, 0, 1],
      kr: [-0.5, 0, 1],
      al: 0,
      ar: 0,
      gm: 1,
      gp: [-14.6, 8, 8],
      gr: [-24, 58, 0],
      hl: [10.4, 35, 11],
      hd: [6.6, 28, 13],
      lp: [12, 33, 17],
      el: [0.6, -1, -0.2],
      er: [-0.6, -1, -0.2],
      lr: [0, 0, 0],
      wind: [0, 0, -0.1],
    },
    ...o,
  );

/** Hastig, mit kurzen Schritten: die Last treibt ihn vor sich her */
const HASTE = [
  [0, 11.6, 4.8, -14],
  [0.1, 6.6, 4, 0],
  [0.38, -11.4, 5.4, 26],
  [0.5, -14.6, 10, 58],
  [0.66, -5, 13, 40],
  [0.84, 9, 9, -6],
];
/** ... und schlurfend */
const SHUFFLE = [
  [0, 8.6, 4.4, -12],
  [0.1, 5.6, 4, 0],
  [0.52, -7.4, 4.4, 14],
  [0.63, -9.6, 6.6, 34],
  [0.76, -2.4, 7.4, 20],
  [0.9, 6.6, 6, -4],
];
/** Schritt und Wiegen, die allen Gängen gemeinsam sind: die Glocke schwingt mit, der Klöppel hinkt ihr nach */
const gait = (path: number[][], ph: number, swing: number, k = 1): Pose => {
  const L = loop(path, ph),
    R = loop(path, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.08) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  const bob = -1.4 * c * k;
  return stoop({
    hip: [1.7 * w, 22.4 + bob, -3.4],
    hr: [-8 * s * k, 8, 4 * w],
    cr: [9 * s * k, 31 + 2.6 * c * k, -7 * w],
    nr: [-3 * s * k, -30 - 2.4 * c * k, 4 * w],
    fl: [5, L[1], L[0]],
    fr: [-5, R[1], R[0]],
    tl: [12, L[2], 0],
    tr: [-12, R[2], 0],
    hl: [10.4 + 1.2 * w, 35.4 + bob + 1.4 * s, 12],
    hd: [6.4 + 1.2 * w, 28.4 + bob + 1.4 * s, 13.6],
    lr: [swing * Math.sin(ph * TAU + 2.1), 4 * w, swing * 1.1 * Math.sin(ph * TAU + 0.9)],
    lp: [11 + 3 * w, 36 + bob + 2 * s, 19 + 2 * s],
    gp: [-15, 8, 7 + 4 * s * k],
    gr: [-24, 54 - 26 * s * k, 0],
    slide: 0,
    wind: [0.12 * w, 0.06, -0.42 * k],
    wave: ph * 2,
  });
};
/** Heran: er keucht unter der Last, die Glocke rollt ihm über dem Kopf hin und her */
const scuttle = (ph: number): Pose => gait(HASTE, ph, 19);
/** Weg hier: er rennt davon und schaut über die Schulter zurück. near = +1: der Spieler ist links hinter ihm, −1: rechts */
const flee = (ph: number, near: 1 | -1): Pose => {
  const q = gait(HASTE, ph, 34, 1.15);
  const s = Math.sin(ph * TAU + 0.6);
  return pose(q, {
    hr: [q.hr[0], 11, q.hr[2]],
    cr: [q.cr[0] + near * 13, 34, q.cr[2] - near * 3],
    nr: [near * 66, -20, near * 10],
    // eine Faust bleibt am Seil, mit dem anderen Arm rudert er
    hd: [-15.5, 26 + 3 * s, 3 - 12 * s],
    er: [-1, -0.4, -0.6],
    lp: [15, 27 - 3 * s, 3 + 12 * s],
    gp: [-16, 12, 3 - 9 * s],
    gr: [-50, 10 - 40 * s, 0],
    wind: [0.1, 0.16, -0.75],
  });
};
/** Seitwärts, eine Schulter voran, den Kopf zum Spieler: near = +1: der ist links von ihm, −1: rechts. Er horcht – mit Wachs in den Ohren */
const flank = (ph: number, near: 1 | -1): Pose => {
  const q = gait(SHUFFLE, ph, 15, 0.8);
  const w = Math.sin(ph * TAU + 1.2),
    s = Math.sin(ph * TAU + 0.6);
  return pose(q, {
    cr: [q.cr[0] + near * 15, 28, q.cr[2]],
    nr: [near * 54, -22, near * 7 + 5 * s],
    ...(near < 0 ? { hd: [-15 + w, 40 + 1.4 * s, 16], er: [-1, -0.5, 0.1] } : { hl: [12.4, 36 + 1.6 * s, 10] }),
    lp: [near > 0 ? 17 : 9, 36 + 2 * s, near > 0 ? 13 : 20],
    gp: [near > 0 ? -14 : -16.4, 9, 7],
    gr: [near > 0 ? -10 : -70, 40 - 16 * s, 0],
  });
};

/** Wache: er schnauft, verlagert die Last, wischt sich mit dem Ärmel die Stirn; die Krähe sieht sich um */
const guard = (f: number): Pose => {
  const ph = f / 6,
    s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU);
  const o: Part = {
    hip: [1.6 * s, 22 + 0.5 * c, -4],
    cr: [2 * s, 31 - 1.6 * c, -4 * s],
    nr: [9 * s, -27 + 2 * c, 5 * s],
    hl: [10.4 + s, 35 + 0.7 * c, 11],
    hd: [6.6 + s, 28 + 0.7 * c, 13],
    lp: [12 + 4 * s, 34 + 2 * c, 18],
    gr: [-24, 60 + 6 * s, 0],
    lr: [7 * Math.sin(ph * TAU + 1), 2 * s, 9 * Math.sin(ph * TAU)],
    wave: ph,
    wind: [0.1 * s, 0, -0.08],
  };
  if (f === 3) return stoop(o, { hd: [-4, 41, 14], er: [-1, -0.3, 0.3], nr: [-6, -10, -6] });
  if (f === 4) return stoop(o, { hd: [2, 42.4, 14.4], er: [-1, -0.2, 0.3], nr: [6, -10, 4] });
  return stoop(o);
};
/** Er horcht hinaus, ob noch einer der Brut zuhört: die Hand hinter dem zugewachsten Ohr */
const hark = (f: number): Pose => {
  const s = [0, 1, 0, -1][f];
  return stoop({ hip: [-1.4, 22.6, -3], hr: [10, 4, 0], cr: [8, 26, 6], nr: [16 + 3 * s, -22, 13], hd: [-9.4, 42.6 + 0.4 * s, 7], er: [-1, -0.4, -0.2], hl: [10.8, 36, 9], lp: [13, 37 + s, 18], gp: [-15, 9, 7], gr: [-34, 48 + 5 * s, 0], lr: [6 * s, 0, 8 * [1, 0, -1, 0][f]], wave: f / 4 });
};

// ---- Er läutet: zweimal wirft er sich ins Seil, beim zweiten Mal reißt es ihn mit hoch. Da hängt er, die Glocke steht vor dem Giebel, den Rachen zum Spieler, und ihr Schriftband glüht
const HIGH = stoop({ hip: [1, 28.4, -3], hr: [0, 0, 0], cr: [0, 8, 0], nr: [2, -18, 0], fl: [5, 9, -2], fr: [-5, 11, -5], tl: [14, 36, 0], tr: [-16, 44, 0], hl: [12.4, 59, 7], hd: [-18, 45, 4], er: [-1, -0.4, 0], lr: [-68, 0, -84], fire: 2, wind: [0, -0.8, 0.2], wave: 0.35 });
const TOLL: Pose[] = [
  stoop({ hip: [0.6, 25, -2.6], hr: [0, 2, 0], cr: [0, 15, 0], nr: [4, -34, 0], fl: [5.6, 5.4, 2.8], fr: [-5.6, 5.2, -2], tl: [18, 14, 0], tr: [-20, 14, 0], hl: [11.4, 53, 7], hd: [6.4, 36, 13], lr: [-14, 0, -16], wind: [0, -0.2, 0], wave: 0.1 }),
  stoop({ hip: [0, 19, -5], hr: [0, 8, 0], cr: [0, 35, 0], nr: [0, -30, 0], fl: [7, 4, 4], fr: [-7, 4, -3], hl: [8.6, 32, 13], hd: [6.4, 25, 14], lr: [30, 0, 8], wind: [0, 0.6, 0], wave: 0.3 }),
  stoop({ hip: [0.6, 25.4, -2.4], hr: [0, 0, 0], cr: [0, 14, 0], nr: [4, -30, 0], fl: [5.6, 6, 2.4], fr: [-5.6, 6, -2], tl: [18, 20, 0], tr: [-20, 20, 0], hl: [11.8, 55, 7], hd: [6.8, 37, 13], lr: [-36, 0, -22], fire: 1, wind: [0, -0.4, 0.3], wave: 0.5 }),
  stoop({ hip: [0, 18.6, -5], hr: [0, 8, 0], cr: [0, 37, 0], nr: [0, -32, 0], fl: [7.4, 4, 5], fr: [-7.4, 4, -3], hl: [8.4, 32, 13], hd: [6.4, 25, 14], lr: [26, 0, 0], fire: 1, wind: [0, 0.6, 0], wave: 0.7 }),
  stoop({ hip: [0, 14.8, -8], hr: [0, 10, 0], cr: [0, 42, 0], nr: [0, -34, 0], fl: [8.6, 4, 6], fr: [-8.6, 4, -2], kl: [0.9, 0, 1], kr: [-0.9, 0, 1], hl: [7.6, 25, 12], hd: [5.6, 18, 13], lr: [48, 0, 20], fire: 1, wind: [0, 1, 0.2], wave: 0.95 }),
  stoop({ hip: [0.6, 24.6, -3], hr: [0, 2, 0], cr: [0, 15, 0], nr: [2, -28, 0], fl: [6, 5.4, 2], fr: [-6, 5.4, -3], tl: [16, 16, 0], tr: [-18, 18, 0], hl: [11.6, 53, 8], hd: [6, 36, 13], lr: [-34, 0, -30], fire: 2, wind: [0, -0.9, 0], wave: 0.15 }),
  HIGH,
  pose(HIGH, { hip: [1.4, 30, -3], fl: [5, 11, -4], fr: [-5, 13, -1], hd: [-19, 41, 6], lr: [-78, 0, -70], wind: [0, -0.3, 0.1], wave: 0.6 }),
];
// ---- ... und dann hängt er sich mit seinem ganzen Gewicht hinein: sie schlägt durch, dass die Krähe auffliegt
const PEAL: Pose[] = [
  stoop({ hip: [0.4, 23, -4], hr: [0, 4, 0], cr: [0, 24, 0], nr: [0, -30, 0], fl: [6, 6, 2], fr: [-6, 5, -3], hl: [10.6, 45, 10], hd: [7, 33, 13], lr: [-30, 0, 22], fire: 3, shells: 1, wind: [0, 1, 0], wave: 0.1, trail: HIGH }),
  stoop({ hip: [0, 16, -7], hr: [0, 10, 0], cr: [0, 41, 0], nr: [0, -34, 0], fl: [8.4, 4, 5], fr: [-8.4, 4, -3], kl: [0.8, 0, 1], kr: [-0.8, 0, 1], hl: [8, 30, 13], hd: [6, 23, 14], lr: [14, 0, 40], fire: 3, shells: 2, wind: [0, 0.8, 0], wave: 0.35, trail: stoop({ hip: [0.4, 23, -4], cr: [0, 24, 0], lr: [-30, 0, 22] }) }),
  stoop({ hip: [0, 14, -8], hr: [0, 10, 0], cr: [0, 43, 0], nr: [0, -35, 0], fl: [8.6, 4, 6], fr: [-8.6, 4, -2], kl: [0.9, 0, 1], kr: [-0.9, 0, 1], hl: [7.4, 23, 12], hd: [5.4, 16, 13], lr: [40, 0, -10], fire: 3, shells: 3, wind: [0, 0.3, 0], wave: 0.6 }),
  stoop({ hip: [0, 20, -5], hr: [0, 8, 0], cr: [0, 32, 0], nr: [0, -30, 0], fl: [7, 4, 3], fr: [-7, 4, -4], hl: [10.4, 43, 11], hd: [7, 32, 13], lr: [-22, 0, 18], fire: 2, shells: 4, wind: [0, -0.4, 0], wave: 0.8 }),
  stoop({ hip: [0, 22, -4], cr: [0, 26, 0], nr: [6, -26, 6], hl: [11, 47, 10], hd: [7, 34, 13], lr: [-34, 0, -40], fire: 1, shells: 2, wind: [0, 0, 0], wave: 0.2 }),
  stoop({ hip: [0, 21, -4], cr: [0, 32, 0], nr: [-6, -24, -5], lr: [16, 0, 24], fire: 1, wind: [0, 0.2, 0], wave: 0.5 }),
];

// ---- Blind: er holt mit dem Klöppel weit aus ...
const COCK: Pose[] = [
  stoop({ hip: [-0.6, 22, -3], cr: [-10, 24, 4], nr: [6, -20, 0], gp: [-17, 15, 6], gr: [-78, 20, 0], er: [-1, -0.2, -0.2], lp: [11, 45, 14], el: [0.9, -0.4, 0], lr: [0, 4, 0], wind: [0, 0, 0.1], wave: 0.1 }),
  stoop({ hip: [-1.4, 22.6, -3], hr: [-10, 4, 0], cr: [-16, 14, 8], nr: [16, -14, -6], fl: [6, 4, 4], fr: [-7.4, 4, -4], gp: [-19, 21, 2], gr: [-78, -16, 0], er: [-1, 0, -0.2], lp: [10.4, 47, 12], el: [0.9, -0.4, 0], lr: [0, 8, 0], fire: 1, wind: [0.1, 0, 0.2], wave: 0.25 }),
  stoop({ hip: [-2, 23.4, -3], hr: [-14, 0, 0], cr: [-22, 6, 11], nr: [24, -8, -10], fl: [6, 5, 5], fr: [-8, 4, -5], tl: [18, -8, 0], gp: [-19.4, 27, -2], gr: [-78, -44, 0], er: [-1, 0.2, -0.2], lp: [10, 48, 12], el: [0.9, -0.3, 0], lr: [0, 12, 0], fire: 1, wind: [0.2, 0, 0.3], wave: 0.4 }),
  stoop({ hip: [-2.4, 23.8, -3], hr: [-16, -2, 0], cr: [-25, 3, 13], nr: [28, -6, -12], fl: [6, 6, 6], fr: [-8.4, 4, -5], tl: [18, -14, 0], gp: [-19.4, 30, -4], gr: [-78, -58, 0], er: [-1, 0.3, -0.2], lp: [9.6, 48.6, 12], el: [0.9, -0.3, 0], lr: [0, 14, 0], fire: 2, wind: [0.2, -0.1, 0.3], wave: 0.55 }),
  stoop({ hip: [-2.2, 23.6, -3], hr: [-16, -2, 0], cr: [-26, 3, 12], nr: [29, -6, -11], fl: [6, 6, 6], fr: [-8.4, 4, -5], tl: [18, -14, 0], gp: [-19.2, 30.4, -4.4], gr: [-78, -61, 0], er: [-1, 0.3, -0.2], lp: [9.6, 48.4, 12], el: [0.9, -0.3, 0], lr: [0, 13, 0], fire: 2, wind: [0.1, 0, 0.3], wave: 0.7 }),
];
// ---- ... und schlägt sich damit auf den Kopf. Es wirft ihn herum
const GONG: Pose[] = [
  stoop({ hip: [0.6, 21, -2], hr: [6, 6, 0], cr: [14, 24, -8], nr: [-8, -20, 6], fl: [6, 4, 3], fr: [-7, 5, -4], gp: [-14.6, 21, 8], gr: [-78, -122, 0], er: [-1, 0, 0.3], lp: [17, 40, 8], el: [1, -0.2, -0.2], lr: [0, -6, 0], fire: 3, wind: [0.4, 0, 0], wave: 0.1, trail: COCK[4] }),
  stoop({ hip: [2.6, 19, -2], hr: [10, 6, -5], cr: [18, 22, -14], nr: [0, -14, 12], fl: [8, 4, 3], fr: [-6, 6, -4], tr: [-16, 24, 0], gp: [-16, 18, 9], gr: [-70, -96, 0], er: [-1, 0, 0.3], lp: [21, 34, 2], el: [1, 0, -0.4], lr: [0, -20, 0], fire: 3, wind: [0.7, 0.2, 0], wave: 0.35 }),
  stoop({ hip: [3.2, 17.4, -3], hr: [8, 8, -6], cr: [10, 28, -10], nr: [4, -10, 4], fl: [9.4, 4, 4], fr: [-5, 4, -4], gp: [-17, 11, 8], gr: [-70, -30, 0], lp: [20, 29, 8], el: [1, 0, -0.4], lr: [0, 14, 0], fire: 3, wind: [0.2, 0.5, 0], wave: 0.6 }),
  stoop({ hip: [-0.6, 18.4, -4], hr: [-4, 8, 5], cr: [-6, 30, 9], nr: [-8, -12, -10], fl: [7, 5, 4], fr: [-7, 4, -3], gp: [-17, 8, 8], gr: [-56, 30, 0], lp: [9, 41, 13], el: [0.9, -0.4, 0], lr: [0, -13, 0], fire: 2, wind: [-0.5, 0.2, 0], wave: 0.8 }),
  stoop({ hip: [-1.6, 20, -4], cr: [-6, 32, 6], nr: [10, -18, -6], gp: [-16, 8, 8], gr: [-40, 52, 0], lp: [8.6, 43, 12], el: [0.9, -0.4, 0], lr: [0, 9, 0], fire: 1, wind: [-0.2, 0, 0], wave: 0.2 }),
  stoop({ hip: [0.4, 21.4, -4], cr: [2, 31, -2], nr: [-6, -24, 3], gp: [-15, 8, 8], gr: [-28, 58, 0], lp: [11, 38, 16], lr: [0, -5, 0], fire: 1, wind: [0.1, 0, 0], wave: 0.5 }),
];

// ---- Das Joch bricht: die Glocke kommt herunter, sitzt ihm auf den Schultern und geht nicht wieder ab
const GONE: Pose[] = [
  stoop({ hip: [0, 21, -5], cr: [0, 26, 0], nr: [0, -30, 0], hl: [12, 44, 8], lp: [13, 52, 8], el: [1, -0.2, 0], gp: [-14, 24, 6], gr: [-60, -60, 0], er: [-1, 0, 0], slide: 0.9, lr: [0, 10, 0], wind: [0, -0.4, 0.4], wave: 0.1 }),
  stoop({ hip: [0, 15.6, -6], hr: [0, 10, 0], cr: [0, 44, 0], nr: [0, -10, 0], fl: [8, 4, 4], fr: [-8, 4, -4], kl: [1, 0, 1], kr: [-1, 0, 1], lp: [21, 30, 8], el: [1, 0, -0.4], gp: [-18, 9, 6], gr: [-60, 0, 0], slide: 0.05, lr: [0, -8, 0], wind: [0, 1, 0], wave: 0.3 }),
  stoop({ hip: [1.6, 17, -5], hr: [6, 10, -4], cr: [6, 38, -8], nr: [0, -14, 8], fl: [8, 4, 6], fr: [-7, 6, -4], tr: [-14, 24, 0], lp: [9.6, 45, 12], el: [1, -0.2, 0], gp: [-11, 21, 10], gr: [-130, 80, 0], slide: 0, lr: [0, 12, 0], wind: [0.4, 0.4, 0], wave: 0.5 }),
  // (er zerrt daran)
  stoop({ hip: [-1.6, 20.4, -6], hr: [-6, 0, 4], cr: [-6, 20, 8], nr: [0, -14, -8], fl: [7, 6, 0], fr: [-7, 4, -4], lp: [9.4, 50, 9], el: [1, 0, 0], gp: [-10, 26, 7], gr: [-130, 70, 0], er: [-1, 0, 0], slide: 0.24, lr: [0, -10, 0], wind: [-0.4, 0, 0.3], wave: 0.7 }),
  stoop({ hip: [1.4, 20.6, -7], hr: [6, -2, -4], cr: [6, 18, -8], nr: [0, -14, 8], fl: [7, 4, -2], fr: [-7, 6, -6], lp: [9.4, 51, 9], el: [1, 0, 0], gp: [-10, 27, 7], gr: [-130, 66, 0], er: [-1, 0, 0], slide: 0.3, lr: [0, 12, 0], wind: [0.4, 0, 0.3], wave: 0.9 }),
  stoop({ hip: [0, 18, -5], hr: [0, 8, 0], cr: [0, 36, 0], nr: [0, -16, 0], fl: [7.6, 4, 2], fr: [-7.6, 4, -4], lp: [16, 38, 14], el: [1, -0.2, -0.2], gp: [-16, 14, 9], gr: [-60, 40, 0], slide: 0, lr: [0, -6, 0], wind: [0, 0.6, 0], wave: 0.2 }),
  stoop({ hip: [0, 21, -4], cr: [8, 28, 0], nr: [10, -22, 0], lp: [8, 38, 21], gr: [-30, 50, 0], lr: [0, 5, 0], wave: 0.4 }),
  stoop({ hip: [0, 21.6, -4], cr: [-8, 28, 0], nr: [-10, -22, 0], lp: [17, 37, 17], gr: [-28, 54, 0], lr: [0, -4, 0], wave: 0.6 }),
];

// ---- Treffer: Schulter rechts, Schulter links, Bauch – und jedes Mal ruckt die Glocke
const RIGHT = stoop({ hip: [0.6, 21.4, -5.4], hr: [-16, 2, 4], cr: [-18, 18, 8], nr: [16, -14, 10], hl: [11, 38, 9], hd: [-14, 38, 8], er: [-1, 0, 0], lp: [16, 30, 14], gp: [-17, 14, 0], gr: [-80, 10, 0], hurt: 2.8, lr: [-26, 10, -40], shells: 1, wind: [0.4, 0.4, 0.6], wave: 0.2 });
const LEFT = stoop({ hip: [-0.8, 21.4, -5.4], hr: [16, 2, -4], cr: [18, 18, -8], nr: [-16, -14, -10], hl: [17, 40, 4], hd: [8, 32, 12], lp: [18, 40, 2], el: [1, 0, -0.4], gp: [-13, 9, 11], gr: [0, 30, 0], hurt: 2.8, lr: [22, -10, 44], shells: 3, wind: [-0.6, 0.4, 0.5], wave: 0.6 });
const GUTTED = stoop({ hip: [0, 19, -6.4], hr: [0, 14, 0], cr: [0, 42, 0], nr: [0, -12, 0], fl: [6.6, 4, 4], fr: [-6.6, 4, -3], hl: [8, 26, 12], hd: [-2, 22, 13], lp: [4, 24, 13], gp: [-15, 6, 9], gr: [-30, 70, 0], hurt: 3, lr: [-34, 0, 20], shells: 2, wind: [0, 0.8, 0.3], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
const DEAD: Part = { ...LIMP, el: [1, -0.2, -0.4], er: [-1, -0.2, -0.4], gp: [-18, 1.6, 8], gr: [-70, 4, 0] };
const KNEEL: Part = { fl: [5.4, 3.4, -13], fr: [-5.4, 3.4, -12], tl: [10, 84, 0], tr: [-12, 84, 0], kl: [0.4, -0.4, 1], kr: [-0.4, -0.4, 1] };
/** In die Knie: noch zweimal schwingt sie über ihm, dann kippt er vornüber, das Dach begräbt ihn, und die Glocke rollt davon */
const KNEES: Key[] = [
  [0, pose(GUTTED, { ...DEAD, off: 0, hl: [11, 30, 12], hd: [-10, 28, 12], gp: [-17, 18, 10], gr: [-40, 60, 0], hurt: 3.4, spray: 0.6, shells: 0 })],
  [1.8, stoop({ ...DEAD, ...KNEEL, off: 0, hip: [0, 13.6, -5], hr: [0, 8, 2], cr: [0, 34, 3], nr: [0, 4, 4], hl: [13, 17, 9], hd: [-12, 15, 9], gp: [-17, 4, 11], gr: [-50, 30, 0], lr: [34, 4, 10], hurt: 4, spray: 0.9, wind: [0, 0.6, 0.2], wave: 0.3 })],
  [3.4, stoop({ ...DEAD, ...KNEEL, off: 0, hip: [0, 13.2, -5], hr: [-4, 4, 3], cr: [-4, 28, 6], nr: [0, -30, -6], hl: [13, 13, 8], hd: [-13, 12, 6], gp: [-18, 1.6, 10], lr: [-44, 0, -20], hurt: 4.6, wind: [0, 0, 0.1], wave: 0.5 })],
  [5, stoop({ ...DEAD, ...KNEEL, hip: [0.4, 13, -4], hr: [2, 16, -2], cr: [2, 40, -4], nr: [0, 14, -4], hl: [14, 11, 13], hd: [-12, 10, 14], gp: [-18, 1.6, 9], lr: [38, 0, 24], hurt: 5.2, slide: 0.1, wind: [0, 0.3, 0], wave: 0.7 })],
  [6.4, stoop({ ...DEAD, hip: [0.8, 9.6, -5], hr: [4, 52, -3], cr: [0, 24, 0], nr: [4, -4, 0], fl: [6, 4, -19], fr: [-5.6, 4, -18], tl: [10, 100, 0], tr: [-12, 100, 0], hl: [16, 6, 20], hd: [-14, 6, 22], lr: [-30, 0, -40], hurt: 5.8, slide: 0.3, wind: [0, 0.8, -0.2], wave: 0.9 })],
  [7.4, stoop({ ...DEAD, hip: [0.8, 6.6, -7], hr: [6, 78, -3], cr: [0, 12, 0], nr: [20, -26, 0], fl: [6.6, 4, -30], fr: [-6, 4, -28], tl: [16, 116, 0], tr: [-20, 116, 0], hl: [18, 3.4, 19], hd: [-15, 3.4, 25], lr: [-10, 0, -20], hurt: 6.2, slide: 0.62, wind: [0, 0.5, 0], wave: 0.2 })],
];
const LOOSE = (z: number, y: number, x: number, a: V3): Part => ({ stowed: NO_CROW | NO_BELL, lp: [x, y, z], lr: a });
const ROLL: Key[] = [
  [7.4, pose(KNEES[5][1], LOOSE(27, 15, 2, [10, 60, 0]))],
  [8.2, pose(KNEES[5][1], { hip: [0.8, 6, -7], cr: [0, 10, 0], slide: 0.7 }, LOOSE(35, 9, 5, [30, 118, 30]))],
  [9.2, pose(KNEES[5][1], { hip: [0.8, 6, -7], cr: [0, 10, 0], slide: 0.68, hurt: 6.8 }, LOOSE(37, 8, 11, [48, 108, 90]))],
  [10.6, pose(KNEES[5][1], { hip: [0.8, 6, -7], cr: [0, 10, 0], slide: 0.7, hurt: 7 }, LOOSE(38, 8, 16, [62, 108, 160]))],
  [12, pose(KNEES[5][1], { hip: [0.8, 6, -7], cr: [0, 10, 0], slide: 0.7, hurt: 7.4 }, LOOSE(38, 8, 14.6, [56, 108, 140]))],
];
/** Er setzt sich: die Beine geben nach, das Gestell steht hinter ihm wie eine Kirchenbank, und unter seinem eigenen Dach nickt er ein. Die Glocke schwingt aus. Die Krähe bleibt. */
const SEATED: Key[] = [
  [0, pose(RIGHT, { ...DEAD, off: 0, hl: [16, 40, 6], hd: [-15, 36, 6], gp: [-18, 22, 6], gr: [-70, 0, 0], hurt: 3.4, spray: 0.6, shells: 1 })],
  [1.4, stoop({ ...DEAD, off: 0, hip: [0, 18, -9], hr: [-4, -8, 3], cr: [-4, 18, 2], nr: [0, -10, 4], fl: [6, 6, 5], fr: [-6.6, 4, 2], tl: [16, -20, 0], hl: [18, 34, 4], hd: [-17, 30, 4], gp: [-19, 12, 8], gr: [-70, 30, 0], lr: [-54, 6, -20], hurt: 4, spray: 0.9, shells: 2, wind: [0, 0.5, 0.6], wave: 0.3 })],
  [2.8, stoop({ ...DEAD, off: 0, hip: [0, 7.4, -13], hr: [0, -12, 0], cr: [0, 26, 0], nr: [0, 10, 0], fl: [8, 7, 9], fr: [-8, 6, 10], tl: [20, -44, 0], tr: [-22, -40, 0], hl: [17, 13, -2], hd: [-17, 12, -2], gp: [-19, 1.6, 9], lr: [42, 0, 30], hurt: 4.6, spray: 0.4, shells: 3, wind: [0, 1, 0], wave: 0.5 })],
  [4.4, stoop({ ...DEAD, off: 0, hip: [0, 6, -13], hr: [0, -10, 0], cr: [0, 24, 0], nr: [0, -20, 0], fl: [8.4, 4.4, 9], fr: [-8.4, 4.4, 10], tl: [26, -52, 0], tr: [-28, -50, 0], hl: [15, 7, 2], hd: [-15, 6, 2], gp: [-19, 1.6, 9], lr: [-34, 0, -20], hurt: 5, wind: [0, 0, 0.1], wave: 0.7 })],
  [6.2, stoop({ ...DEAD, hip: [0, 6, -13], hr: [0, -8, 0], cr: [0, 28, 2], nr: [0, 12, 4], fl: [8.6, 4.2, 9], fr: [-8.6, 4.2, 10], tl: [32, -54, 0], tr: [-34, -52, 0], hl: [15, 4, 5], hd: [-14, 4, 5], gp: [-19, 1.6, 9], lr: [24, 0, 18], hurt: 5.6, wind: [0, 0.2, 0], wave: 0.9 })],
  [8, stoop({ ...DEAD, hip: [0, 6, -13], hr: [0, -8, 0], cr: [0, 32, 4], nr: [0, 26, 8], fl: [9, 4.2, 9], fr: [-9, 4.2, 10], tl: [38, -56, 0], tr: [-42, -54, 0], hl: [15.4, 3.2, 6], hd: [-14, 3.2, 6], gp: [-19, 1.6, 9], lr: [-13, 0, -8], hurt: 6, wind: [0, 0, 0], wave: 0.1 })],
  [9.6, stoop({ ...DEAD, hip: [0, 6, -13], hr: [0, -8, 0], cr: [0, 33, 5], nr: [0, 30, 10], fl: [9, 4.2, 9], fr: [-9, 4.2, 10], tl: [40, -56, 0], tr: [-44, -54, 0], hl: [15.6, 3.2, 6], hd: [-14, 3.2, 6], gp: [-19, 1.6, 9], lr: [6, 0, 4], hurt: 6.2, wind: [0, 0, 0], wave: 0.3 })],
  [11, stoop({ ...DEAD, hip: [0, 6, -13], hr: [0, -8, 0], cr: [0, 33, 5], nr: [0, 31, 10], fl: [9, 4.2, 9], fr: [-9, 4.2, 10], tl: [40, -56, 0], tr: [-44, -54, 0], hl: [15.6, 3.2, 6], hd: [-14, 3.2, 6], gp: [-19, 1.6, 9], lr: [-1, 0, 0], hurt: 6.4, wind: [0, 0, 0], wave: 0.45 })],
];
/** Die Last reißt ihn herum: ein Treffer in die Schulter, er dreht sich und schlägt der Länge nach hin; Dach und Pfosten splittern neben ihm */
const TWIRL: Key[] = [
  [0, pose(LEFT, { ...DEAD, off: 0, hl: [17, 40, 2], hd: [-12, 38, 10], gp: [-18, 30, 8], gr: [-60, -20, 0], hurt: 3.4, spray: 0.6, shells: 0 })],
  [1.4, stoop({ ...DEAD, off: 0, hip: [1, 21.4, -4], hr: [70, 6, -10], cr: [20, 20, -12], nr: [-20, -10, -6], fl: [4, 4, 5], fr: [-2, 6, -6], tl: [60, 0, 0], tr: [70, 24, 0], hl: [12, 40, -10], hd: [6, 36, 14], gp: [-24, 40, 4], gr: [-120, -60, 0], lr: [30, -40, 30], hurt: 4, spray: 1, wind: [-1.1, 0.3, 0.2], wave: 0.3 })],
  [2.8, stoop({ ...DEAD, off: 0, hip: [2, 18, -4], hr: [150, 14, -16], cr: [14, 24, -14], nr: [-10, 0, -8], fl: [-3, 4, 2], fr: [5, 6, -5], tl: [150, 0, 0], tr: [160, 30, 0], hl: [-12, 32, -12], hd: [16, 30, -4], gp: [-30, 26, -2], gr: [-200, 20, 0], lr: [-30, 40, -20], hurt: 4.6, spray: 0.7, wind: [-1.2, 0.4, 0], wave: 0.6 })],
];
const FELLED: Key[] = [
  TWIRL[2],
  [4, stoop({ ...DEAD, hip: [4, 11, -5], hr: [196, 48, -8], cr: [4, 14, 0], nr: [0, 0, 0], fl: [-1, 4, 5], fr: [8, 6, 2], tl: [190, 70, 0], tr: [200, 80, 0], hl: [-12, 12, -24], hd: [16, 14, -22], gp: [-34, 3, -6], gr: [-240, 10, 0], stowed: NO_CROW | NO_BELL | NO_FRAME, lp: [-12, 34, -22], lr: [40, 150, 40], hurt: 5.2, wind: [-0.4, 1, 0.6], wave: 0.8 })],
  [5.2, stoop({ ...DEAD, hip: [4, 6, -6], hr: [204, 84, 0], cr: [0, 3, 0], nr: [-34, -8, 0], fl: [15, 3.6, 13], fr: [22, 3.6, 7], tl: [204, 120, 0], tr: [210, 116, 0], hl: [-17, 3, -16], hd: [6, 3, -36], gp: [-34, 1.6, -6], gr: [-250, 3, 0], stowed: NO_CROW | NO_BELL | NO_FRAME, lp: [-24, 9, -26], lr: [80, 128, 90], hurt: 5.8, wind: [0, 0.6, 0.6], wave: 0.95 })],
  [6.6, stoop({ ...DEAD, hip: [4, 5.6, -6], hr: [204, 87, 0], cr: [0, 1, 0], nr: [-44, -8, 0], fl: [15, 3.4, 13], fr: [22, 3.4, 7], tl: [204, 122, 0], tr: [214, 118, 0], hl: [-17, 2.6, -14], hd: [7, 2.6, -36], gp: [-34, 1.6, -6], gr: [-250, 3, 0], stowed: NO_CROW | NO_BELL | NO_FRAME, lp: [-31, 8, -22], lr: [104, 108, 190], hurt: 6.4, wind: [0.2, 0, 0.3], wave: 0.2 })],
  [8.4, stoop({ ...DEAD, hip: [4, 5.6, -6], hr: [204, 87, 0], cr: [0, 1, 0], nr: [-46, -8, 0], fl: [15, 3.4, 13], fr: [22, 3.4, 7], tl: [204, 122, 0], tr: [216, 118, 0], hl: [-17, 2.6, -13], hd: [7, 2.6, -36], gp: [-34, 1.6, -6], gr: [-250, 3, 0], stowed: NO_CROW | NO_BELL | NO_FRAME, lp: [-36, 8, -17], lr: [118, 108, 250], hurt: 7, wind: [0, 0, 0.2], wave: 0.4 })],
];
/** Mitten im Läuten: niemand hält sie mehr. Sie schlägt durch, reißt ihn hoch, das Gestell zerbirst – und sie kommt genau auf ihm herunter. Zuletzt setzt sich die Krähe darauf */
const FLAT: Part = { ...DEAD, hip: [0, 5.6, -8], hr: [0, -84, 0], cr: [0, -3, 0], nr: [0, 6, 0], fl: [6, 4, 13], fr: [-6, 4, 14], tl: [26, -76, 0], tr: [-28, -72, 0], stowed: NO_CROW | NO_BELL | NO_FRAME };
const BURIED: Key[] = [
  [0, pose(HIGH, { ...DEAD, off: 0, hl: [12.4, 59, 7], hd: [10.4, 52, 9], gp: [-18, 36, 4], gr: [-70, -40, 0], hurt: 3.4, spray: 0.6, fire: 2, shells: 0 })],
  [1.2, pose(HIGH, { ...DEAD, off: 0, hip: [1, 33, -6], hr: [0, -10, 0], cr: [0, 4, 0], fl: [6, 15, 1], fr: [-5, 13, -4], hl: [13, 66, 4], hd: [-14, 46, 4], gp: [-22, 50, 0], gr: [-90, -90, 0], lr: [-140, 0, -100], hurt: 4, spray: 1, fire: 1, shells: 0, wave: 0.5 })],
  [2.6, stoop(FLAT, { off: 0, hip: [0, 27, -9], hr: [0, -46, 0], cr: [0, 4, 0], nr: [0, 14, 0], fl: [7, 21, 13], fr: [-6, 17, 11], tl: [16, -40, 0], tr: [-16, -30, 0], hl: [19, 38, -8], hd: [-19, 40, -8], gp: [-26, 34, -6], gr: [-110, 0, 0], lp: [0, 86, 4], lr: [0, -210, 0], hurt: 3, spray: 0.8, wind: [0, 0.9, 0.6], wave: 0.8 })],
  [4, stoop(FLAT, { hip: [0, 6.4, -8], fl: [8, 14, 12], fr: [-8, 11, 13], hl: [21, 6, -26], hd: [-21, 6, -24], gp: [-28, 2, -8], lp: [0, 62, -20], lr: [0, -330, 0], hurt: 3, wind: [0, 1, 0], wave: 0.1 })],
  [5, stoop(FLAT, { hip: [0, 5.6, -8], fl: [8, 16, 11], fr: [-8, 18, 10], tl: [26, -90, 0], tr: [-28, -90, 0], hl: [18, 12, -22], hd: [-18, 13, -20], gp: [-28, 1.6, -8], lp: [0, 7.6, -31], lr: [0, -362, 0], hurt: 3, wind: [0, 0.6, 0], wave: 0.3 })],
  [6, stoop(FLAT, { fl: [8, 7, 13], fr: [-8, 6, 14], hl: [20, 4, -24], hd: [-20, 4, -22], gp: [-28, 1.6, -8], lp: [0.6, 7.8, -31], lr: [0, -356, 7], hurt: 3, wave: 0.5 })],
  [7, stoop(FLAT, { hl: [21, 2.8, -25], hd: [-21, 2.8, -22], gp: [-28, 1.6, -8], lp: [-0.4, 7.4, -31], lr: [0, -361, -4], hurt: 3, wave: 0.6 })],
  [8.4, stoop(FLAT, { hl: [21, 2.8, -25], hd: [-21, 2.8, -22], gp: [-28, 1.6, -8], lp: [0, 7, -31], lr: [0, -360, 0], hurt: 3, wave: 0.7 })],
];
/** Blind und im eigenen Schlag erwischt: die Glocke zerspringt ihm auf dem Kopf. Er steht noch da, staunt, dass es still ist – und fällt wie ein Baum */
const SILENCE: Key[] = [
  [0, pose(GONG[0], { ...DEAD, off: 0, hl: [17, 40, 8], hd: [-16, 38, 8], gp: [-18, 40, 10], gr: [-70, -100, 0], hurt: 3, spray: 0.3, fire: 3, trail: null, solo: 4 })],
  [1.4, stoop({ ...DEAD, off: 0, hip: [1, 20.6, -4], cr: [4, 26, -4], nr: [0, -12, 4], hl: [19, 32, 4], hd: [-19, 32, 4], el: [1, 0, -0.4], er: [-1, 0, -0.4], gp: [-22, 26, 10], gr: [-100, 0, 0], hurt: 3.4, solo: 4, wind: [0.2, 0.3, 0], wave: 0.3 })],
  [3.4, stoop({ ...DEAD, off: 0, hip: [-0.6, 23, -5], hr: [0, 0, 1], cr: [-4, 12, 3], nr: [-10, -20, -4], hl: [13, 22, 2], hd: [-13, 21, 3], gp: [-24, 1.6, 9], hurt: 3.8, solo: 4, wave: 0.5 })],
  [5.4, stoop({ ...DEAD, off: 0, hip: [0.4, 23.4, -6], hr: [0, -5, -1], cr: [4, 6, -2], nr: [10, -24, 4], hl: [13, 21, 1], hd: [-13, 21, 1], gp: [-24, 1.6, 9], hurt: 4.2, solo: 4, wind: [0, 0, 0.2], wave: 0.7 })],
  [7, stoop({ ...DEAD, hip: [0, 19, -12], hr: [0, -40, 0], cr: [0, 0, 0], nr: [0, -6, 0], fl: [5.6, 4.6, 2], fr: [-5.6, 4.6, -1], tl: [14, -30, 0], tr: [-14, -30, 0], hl: [14, 24, -10], hd: [-14, 24, -12], gp: [-24, 1.6, 9], hurt: 4.8, solo: 4, wind: [0, 0.6, 0.6], wave: 0.8 })],
  [8, stoop({ ...DEAD, hip: [0, 7.4, -14], hr: [0, -80, 0], cr: [0, 2, 0], nr: [0, 10, 0], fl: [6, 9, 7], fr: [-6, 8, 6], tl: [20, -84, 0], tr: [-22, -82, 0], hl: [19, 9, -26], hd: [-19, 9, -28], gp: [-24, 1.6, 9], hurt: 5.4, solo: 4, wind: [0, 1, 0], wave: 0.95 })],
  [9.4, stoop({ ...DEAD, hip: [0, 7.4, -14], hr: [0, -78, 0], cr: [0, 2, 0], nr: [16, 12, 0], fl: [6.6, 4, 9], fr: [-6.6, 4, 8], tl: [30, -76, 0], tr: [-34, -72, 0], hl: [20, 3, -27], hd: [-20, 3, -29], gp: [-24, 1.6, 9], hurt: 6, solo: 4, wave: 0.2 })],
];
/** Die Zeit läuft für das, was wegfliegt, vom ersten Bild an mit, in dem es fehlt */
const clocked = (l: Pose[], always = false): Pose[] => {
  let t = always ? 0 : -1;
  return l.map((q) => {
    if (!always && t < 0 && !(q.stowed & NO_CROW)) return q;
    if (!always) t++;
    const o = { ...q, shells: t + (always ? 0 : 1) };
    if (always) t++;
    return o;
  });
};
const upTo = (n: number, step: number): number[] => Array.from({ length: n }, (_, i) => i * step);
/** Eine Explosion: die Beine stehen noch, dann knicken sie ein */
const burst = (f: number): Pose => {
  const S = stoop({ off: 1, solo: 3, hip: [0, 22, -2], hr: [0, -4, 0], wind: [0, 1, 0], wave: f * 0.17 }),
    M = pose(S, KNEEL, { hip: [0, 13, 1], hr: [0, 16, 4], wind: [0, 0.4, 0] }),
    E = pose(S, { hip: [2, 6, 7], hr: [8, 84, -6], fl: [6.4, 4, -16], fr: [-5, 4, -17], tl: [12, 118, 0], tr: [-14, 118, 0], wind: [0, 0, 0] });
  const q = f < 4 ? pose(S, { hip: [0, 22 - f * 0.4, -2 - f * 0.4] }) : f < 7 ? between(S, M, (f - 3) / 4) : f < 9 ? between(M, E, (f - 6) / 3) : E;
  return pose(q, { slide: (f + 0.6) / 13, solo: 3 });
};

function moves(): Partial<Record<MoveName, Move>> {
  const still = stoop();
  const kneeling = clocked([...film(KNEES, [0, 0.9, 1.8, 2.6, 3.4, 4.2, 5, 5.7, 6.4]), ...film(ROLL, [7.4, 8.2, 9.2, 10.4, 12])]);
  const twirling = clocked([...film(TWIRL, [0, 0.7, 1.4, 2.1, 2.8]), ...film(FELLED, [4, 5.2, 5.9, 6.6, 7.5, 8.4])]);
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight((ph) => gait(SHUFFLE, ph, 13, 0.8)) },
    rennen: { dirs: 8, poses: eight(scuttle) },
    // (0–7: der Spieler steht links von ihm, 8–15: rechts)
    seit: { dirs: 8, poses: [...eight((ph) => flank(ph, 1)), ...eight((ph) => flank(ph, -1))] },
    flucht: { dirs: 8, poses: [...eight((ph) => flee(ph, 1)), ...eight((ph) => flee(ph, -1))] },
    bereit: { dirs: 8, poses: [0, 1, 2, 3].map(hark) },
    hoch: { dirs: 8, poses: TOLL },
    hieb: { dirs: 8, poses: PEAL },
    quer: { dirs: 8, poses: COCK },
    schwung: { dirs: 8, poses: GONG },
    taumel: { dirs: 8, poses: GONE },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.6 }), between(RIGHT, still, 0.55), pose(LEFT, { spray: 0.6 }), between(LEFT, still, 0.55), pose(GUTTED, { spray: 0.6 }), between(GUTTED, still, 0.5)] },
    todR: { dirs: 8, poses: twirling },
    todK: { dirs: 8, poses: kneeling },
    todS: { dirs: 8, poses: film(SEATED, upTo(12, 1)) },
    todM: { dirs: 8, poses: clocked(film(BURIED, [0, 0.6, 1.2, 1.9, 2.6, 3.3, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.7, 8.4, 8.4, 8.4])) },
    todD: { dirs: 8, poses: clocked(film(SILENCE, [0, 0.7, 1.4, 2.4, 3.4, 4.4, 5.4, 6.2, 7, 7.5, 8, 8.7, 9.4]), true) },
    todX: { dirs: 8, poses: Array.from({ length: 14 }, (_, i) => burst(i)) },
    hut: { dirs: 8, poses: Array.from({ length: 13 }, (_, i) => pose({ solo: 1, off: 1, shells: i })) },
  };
}

export const GLOECKNER = new Figur('gn', { rennen: 1.15, gehen: 0.56, seit: 0.56, flucht: 1.15 }, moves, dress);
