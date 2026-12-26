// Der Marodeur: ein Landsknecht aus dem Dreißigjährigen Krieg, der zu lange nicht nach Hause gefunden hat. Für Kugeln, die immer treffen, und
// eine Haut, durch die keine geht, hat er dem Teufel ein Papier unterschrieben. Das trägt er an die Brust genagelt. Die Hörner sind ihm erst
// danach gewachsen, mitten durch den Helm, der linke Fuß ist schon ein Huf und hat den Stiefel gesprengt.
//
// Auf dem Rücken schleppt er eine Korbflasche mit grünem Spiritus. Darin hocken die zwei Teufel, die ihm die Kugeln lenken: Von hinten sieht man
// ihre Gesichter am Glas. Fällt er, zerbricht sie, und die beiden sind frei (flaschenteufel.ts). Am Bandelier hängen zwölf Holzfläschchen mit
// Pulver, die „zwölf Apostel“ – kommt da Feuer daran, geht alles auf einmal in die Luft, die Teufel mit.
//
// Skelett und Posen: figur.ts. Die Muskete: Der Griff sitzt in gp, der Lauf zeigt nach +z. Was frei wird, heißt hier: slide = so weit ist der Mund
// offen; lr = [wo die Stützgabel ist, seit wie vielen Bildern die Flasche entzwei ist, so hell glimmt die Lunte], lp = wo die Gabel steht (Fuß,
// Raum der Figur) – oder wo die Flasche zerbrach; shells = was er in der Rechten hat (CHARGE, ROD, SIP); stowed = was fehlt (BARE …) und welcher
// von beiden er ist (TWIN: der eine mit Morion und roter Feder, der andere mit Zischägge und Rossschweif). worn = 1: der Helm ist weg, der
// Harnisch durchlöchert, die Flasche hat einen Sprung und leckt.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, bones, eight, Figur, film, kneeAxes, LIMP, loop, pose, RUN, spray, TAU, toss, WALK, type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, cross, dot, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';
import { low } from './tuch';

/** Totes Fleisch */
const DEAD = ramp('#0f120e', '#22281e', '#3b4430', '#5a6546', '#7c865c', '#a2a77a', '#c4c398');
const IRON = ramp('#080a0e', '#12161c', '#20262d', '#323a42', '#4a545b', '#6b757a', '#9ba4a4');
const RUST = ramp('#0f0706', '#22100a', '#3d1c0f', '#5c2c15', '#7d401d', '#a05a2a');
const LEATHER = ramp('#0b0807', '#19110d', '#2b1d15', '#422e20', '#5d432e', '#7b5c40');
const WOOD = ramp('#130a06', '#2a160c', '#472713', '#673b1d', '#89532b', '#ab7340');
const WICKER = ramp('#140e06', '#2c2010', '#4b371b', '#6e5329', '#93733b', '#b89655');
const BRASS: Col[] = ramp('#2c1a08', '#5e3c10', '#946720', '#c89a38', '#f0d478');
const LINEN = ramp('#1b1a1c', '#37353a', '#5d5958', '#8a8378', '#b5ac98', '#d8d0b8');
const PAPER = ramp('#33240f', '#5e4722', '#8f7340', '#bfa268', '#dfc790', '#f3e2b4');
/** Was ihn holt */
const TALON = ramp('#070507', '#150d12', '#2a1720', '#45212a', '#6b3034', '#984842');
const HORN = ramp('#0d0b0a', '#1f1a16', '#362d25', '#544739', '#786751', '#a08c6e');
const FUR = ramp('#0a0706', '#17100c', '#291c14', '#3f2c1f', '#5a412d');
const GORE = ramp('#170305', '#30070a', '#52100f', '#7a1914', '#a22b1c', '#c84a30');
/** Der Spiritus in der Flasche – und was er aus dem macht, der ihn trinkt */
export const GLASS: Col[] = [emi('#06180b'), emi('#0d2c10'), emi('#1a4a14'), emi('#34701a'), emi('#66a02a'), emi('#d2f08c')];
/** Glut an der Lunte */
const COAL: Col[] = [emi('#7a1606'), emi('#e2480c'), emi('#ffa030'), emi('#ffe690')];
const FLASH: Col[] = [emi('#e2480c'), emi('#ffa030'), emi('#ffe690'), emi('#fffbe0')];
/** ... und die beiden darin */
const IMP: Col[] = [emi('#1c0a1c'), emi('#5c2648'), emi('#a85a7c')],
  IMP_EYE = emi('#ffe23c');

interface Coat {
  sleeve: Col[];
  lining: Col[];
  hose: Col[];
  stripe: Col[];
  hair: Col[];
  plume: Col[];
}
export const COATS: Coat[] = [
  {
    sleeve: ramp('#1a1006', '#36220c', '#5b3c14', '#85591f', '#ab7a2e', '#cfa04a'),
    lining: ramp('#1c0506', '#3e0b0d', '#6a1514', '#97231b', '#bf3a26', '#db6242'),
    hose: ramp('#190507', '#36090d', '#5a1214', '#80201c', '#a43428', '#c65a42'),
    stripe: ramp('#1a1006', '#36220c', '#5b3c14', '#85591f', '#ab7a2e', '#cfa04a'),
    hair: ramp('#1c0c05', '#3f1c0a', '#6c3412', '#99521d', '#c27832', '#e0a45a'),
    plume: ramp('#24060a', '#520c10', '#881614', '#bc281a', '#e04a2c', '#f28058'),
  },
  {
    sleeve: ramp('#0a0e18', '#152036', '#243655', '#385277', '#567499', '#7f9cb8'),
    lining: ramp('#1b1a1c', '#37353a', '#5d5958', '#8a8378', '#b5ac98', '#d8d0b8'),
    hose: ramp('#0a0e18', '#152036', '#243655', '#385277', '#567499', '#7f9cb8'),
    stripe: ramp('#14100c', '#2a221a', '#463a2c', '#665642', '#89765c', '#ab977a'),
    hair: ramp('#0e0e10', '#212226', '#3b3c40', '#5c5c5c', '#84817a', '#aca596'),
    plume: ramp('#0c0a0a', '#1b1716', '#302825', '#4b3f38', '#6b5b50', '#8d7a6a'),
  },
];

/** Was fehlt (Pose.stowed) – und wer er ist */
const BARE = 1, // der Helm ist weg
  SMASHED = 2, // die Flasche ist entzwei
  DISARMED = 4, // keine Muskete
  FREED = 8, // das Papier ist weg
  FLAT = 32, // er liegt auf dem, was von der Flasche übrig ist
  TWIN = 16;
/** Was er in der Rechten hat (Pose.shells): ein Pulverfläschchen, dasselbe über der Mündung – die Kugel (die kommt aus dem Mund), den Ladestock */
const CHARGE = 1,
  POUR = 3,
  BALL = 4,
  ROD = 2;
/** Pose.solo: 1 = nur der Helm */
const KICK = 2,
  BLOWN = 3,
  DAMNED = 4;
/** Schweif des Kolbens */
const SWIPE: Col[] = [0x3a2c22, 0x6e5640, 0xb09a78, 0xe8dcc0];
/** Wo die Stützgabel ist (lr[0]) */
const PLANTED = 1,
  HELD = 2,
  LOST = 3;

const K = 1.12;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const ID: M3 = rot(0, 0, 0);
/** Der Kopf mit dem Helm ist etwas zu groß: Auf zwanzig Schritt ist er alles, was man sieht */
const S = K * 1.12;
const h = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];
const BUILD: Build = { k: K, hip: [4.4, -2, 0], shoulder: [9.4, 16.4, -0.2], left: v(0.2, -0.6, 14), right: v(-0.2, -1.9, -0.4), knee: 2.6, hand: 2.1, arm: 1.08 };

// ---------------------------------------------------------------- Eisen, Tuch, Holz

/** Eisen, das seit Jahren im Regen steht. rust = so viel davon ist Rost (0..1) */
const iron =
  (seed: number, rust = 0.4) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.42 + seed * 5 + 20), Math.floor(s.y * 0.36 + seed + 20)),
      m = noise(Math.floor(s.x * 0.9 + 30), Math.floor(s.y * 0.8 + seed * 3 + 30));
    if (n * 0.7 + m * 0.3 > 1 - rust * 0.75) {
      s.ramp = RUST;
      s.l += 0.06;
    } else if (m > 0.9) s.l += 0.16;
  };
/** Geschlitztes Tuch: Streifen, dazwischen quillt das Futter hervor. n = wie viele ringsum */
const slashed =
  (n: number, a: Col[], b: Col[], ph: number, from = 0.12, to = 0.86) =>
  (s: Spot): void => {
    const u = (Math.atan2(s.nx, s.nz) / TAU) * n + ph,
      f = u - Math.floor(u);
    if (s.t < from || s.t > to) {
      s.ramp = a;
      s.l -= 0.12;
      return;
    }
    s.ramp = f < 0.6 ? a : b;
    if (f < 0.1 || (f > 0.5 && f < 0.6)) s.l -= 0.22;
    else if (f > 0.7 && f < 0.9) s.l += 0.14;
    else if (Math.sin(s.t * 17 + Math.floor(u) * 2) > 0.7) s.l -= 0.12;
  };
const grain =
  (seed: number) =>
  (s: Spot): void => {
    if (Math.sin(s.x * 2.1 + s.y * 0.35 + Math.sin(s.y * 0.2 + seed) * 2) > 0.7) s.l -= 0.16;
  };
/** Haut, unter der nichts mehr fließt */
const flesh =
  (seed: number) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.5 + seed + 20), Math.floor(s.y * 0.45 + 20));
    if (n > 0.84) s.l -= 0.18;
    else if (n < 0.1) s.l += 0.1;
  };

/** Eine Kette kurzer Glieder, die an a hängt und dem Zug folgt */
function dangle(q: Pose, a: V3, n: number, l: number, ph: number, lift = 0.7, lean: V3 = [0, 0, 0]): V3[] {
  const o = [a];
  for (let i = 0; i < n; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.9 + ph);
    let d = add(add([0.16 * u, -1, 0.1 * Math.cos(q.wave * TAU - i * 0.9 + ph * 1.3)], mul(q.wind, lift)), lean);
    if (a[1] < 1.4) d = [d[0] + 0.4 * Math.sin(ph * 3), Math.max(-0.05, d[1]), d[2] + 0.4 * Math.cos(ph * 3)];
    a = low(add(a, mul(norm(d), l)), 0.9);
    o.push(a);
  }
  return o;
}

// ---------------------------------------------------------------- Der Harnisch

const CUIRASS: V3 = v(0, 9.8, 0.5),
  BELLY: V3 = v(8.4, 9, 7);
/** Ort auf der Brustplatte zu (x, y) am Oberkörper; out = so weit davor (Bildpunkte). back = auf dem Rücken */
const onPlate = (x: number, y: number, out = 0, back = false): V3 => {
  const u = (x * K - CUIRASS[0]) / BELLY[0],
    w = (y * K - CUIRASS[1]) / BELLY[1];
  const z = BELLY[2] * Math.sqrt(Math.max(0.02, 1 - u * u - w * w)) + out;
  return [x * K, y * K, CUIRASS[2] + (back ? -z : z)];
};
const HOLES = [[-3.6, 12.6], [3.4, 5.6], [-1.2, 7.4]] as const;
const plate =
  (worn: number) =>
  (s: Spot): Col | void => {
    const x = s.x / K,
      y = (s.y + CUIRASS[1]) / K;
    iron(3, 0.5)(s);
    // der Gansbauch: vorn läuft er in einen Grat aus
    if (s.nz > 0.3) {
      if (Math.abs(x) < 0.5) s.l += 0.22;
      else if (x > 0 && x < 1.7) s.l -= 0.12;
      for (let i = 0; i < (worn ? 3 : 1); i++) {
        const d = Math.hypot(x - HOLES[i][0], y - HOLES[i][1]);
        if (d < 1.1) return i ? COAL[0] : 0x060507;
        if (d < 1.9) return void ((s.ramp = IRON), (s.l += y > HOLES[i][1] ? 0.3 : -0.1));
      }
    }
    // Rand mit Nieten
    if (y < 2.9 || y > 17) {
      s.l += 0.12;
      if (Math.floor(Math.atan2(s.nx, s.nz) * 5 + 40) % 2) s.l -= 0.2;
    } else if (y < 3.7) s.l -= 0.2;
  };

/** Ein Holzfläschchen am Bandelier: Leib, Hals, Deckel, zwei Schnüre */
function apostle(p: Puppet, q: Pose, a: V3, i: number, front: V3): void {
  const u = Math.sin(q.wave * TAU * 2 + i * 1.7);
  const d = norm(add([0.22 * u, -1, 0.12 * Math.cos(q.wave * TAU * 2 + i)], mul(q.wind, 0.45)));
  const b = add(a, mul(d, 1.6 * K)),
    c = low(add(a, mul(d, 5.6 * K)), 1);
  p.limb(a, b, 0.5, 0.5, front, LINEN, { group: 91 });
  p.limb(b, c, 1.25 * K, 1.45 * K, front, WOOD, {
    group: 92 + (i & 1),
    tex: (s) => {
      if (s.t < 0.26) return s.t > 0.2 ? WOOD[0] : void (s.ramp = BRASS);
      if (i % 4 === 2) s.ramp = GORE;
      if (Math.abs(s.t - 0.62) < 0.07) s.l -= 0.2;
      if (s.nx < -0.2 && s.nx > -0.6) s.l += 0.16;
    },
  });
}
/** Bandelier: von der linken Schulter zur rechten Hüfte und über den Rücken zurück; daran die zwölf Apostel, unten der Kugelbeutel */
function bandolier(p: Puppet, q: Pose, B: Bones, spent = false): void {
  const { C, waist } = B;
  const fw = turn(C, [0, 0, 1]);
  const strap = (t: number, back: boolean): V3 => at(C, waist, onPlate(6.2 - 13.4 * t, 16.6 - 13.2 * t - 1.6 * Math.sin(t * Math.PI), 0.7, back));
  for (const back of [false, true]) {
    for (let i = 0; i < 5; i++) p.limb(strap(i / 5, back), strap((i + 1) / 5, back), 1.25 * K, 1.25 * K, back ? mul(fw, -1) : fw, LEATHER, { group: 90, tex: (s) => (Math.abs(s.x) > 0.75 ? void (s.l += 0.16) : undefined) });
  }
  if (!spent) for (let i = 0; i < 6; i++) apostle(p, q, strap(0.1 + i * 0.155, false), i, fw);
  // ---- der Beutel mit den Kugeln
  const o = at(C, waist, v(-8.4, 0.6, 1.6));
  p.ball(C, o, [0, -1.4, 0], v(2.4, 2.8, 2.6), LEATHER, { group: 94, tex: (s) => (s.y > 1.2 ? void (s.l += 0.2) : Math.abs(s.x) < 0.5 && s.nz > 0.4 ? BRASS[3] : undefined) });
}

/** Das Papier: mit einem Hufnagel an die Brust geschlagen, unten baumelt das Siegel */
function contract(p: Puppet, q: Pose, B: Bones): void {
  const { C, waist } = B;
  const lanes: V3[][] = [];
  for (let j = 0; j < 3; j++) {
    let a = at(C, waist, onPlate(1.5 + j * 2.4, 12.2 + (j === 1 ? 0.5 : 0), 1.4));
    const lane = [a];
    for (let i = 0; i < 3; i++) {
      const u = Math.sin(q.wave * TAU - i * 1.2 + j * 0.8);
      const d = norm(add(add([0.06 * u, -1, 0], mul(turn(C, [0, 0, 1]), 0.3 + 0.22 * u)), mul(q.wind, 0.5 + 0.2 * i)));
      a = low(add(a, mul(d, 3.1 * K)), 0.8);
      // (durch den Harnisch hindurch weht nichts)
      const r = sub(a, at(C, waist, CUIRASS));
      const f = dot(r, C[2]);
      if (f < BELLY[2] * 0.8) a = add(a, mul(C[2], BELLY[2] * 0.8 - f));
      lane.push(a);
    }
    lanes.push(lane);
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 3; i++) {
      const last = i === 2;
      p.skin(lanes[j][i], lanes[j][i + 1], lanes[j + 1][i], lanes[j + 1][i + 1], [0, 0, 0], 0, PAPER, {
        group: 95,
        clip: (u, w) => !last || u < 0.72 + 0.3 * noise(Math.floor(w * 3) + j * 3, 5),
        tex: (s) => {
          if (s.z < 0) return void (s.l -= 0.2);
          const y = (i + s.x) * 2.7,
            x = (j + s.y) * 5;
          if (y > 1.2 && y - Math.floor(y) < 0.42 && x > 0.8 && x < 9.2 && noise(Math.floor(x), Math.floor(y)) > 0.25) return GORE[y < 2 ? 2 : 1];
          if (y > 7.2) s.l -= 0.2;
        },
      });
    }
  p.ball(C, at(C, waist, onPlate(3.9, 12.6, 1.8)), [0, 0, 0], [1, 1, 0.9], IRON, { group: 96, tex: (s) => void (s.l += 0.2) });
  // ---- das Siegel an zwei Bändern
  const o = lanes[1][3];
  const seal = dangle(q, o, 1, 3 * K, 2, 0.5)[1];
  for (const x of [-0.7, 0.7]) p.limb(add(o, mul(C[0], x)), seal, 0.5, 0.5, C[2], GORE, { group: 97 });
  p.ball(C, seal, [0, 0, 0], v(1.9, 1.9, 0.9), GORE, { group: 98, tex: (s) => (Math.hypot(s.x, s.y) < 1 ? void (s.l -= 0.25) : void (s.l += 0.2)) });
}

// ---------------------------------------------------------------- Die Korbflasche

/** Ein Gesicht am Glas: (x, y) gegen seine Mitte, in Bildpunkten. Die Farbe – oder nichts */
function face(x: number, y: number, i: number, wide: number): Col | void {
  // Ohren und Hörnchen
  const e = Math.abs(x) - 3.7;
  if (e > -0.4 && e < 2 && y > -0.6 && y < 3.2 - e * 0.5) return IMP[1];
  if (Math.abs(Math.abs(x) - 2) < 0.6 && y > 3 && y < 5.4) return IMP[0];
  if (Math.hypot(x / 4.1, y / 3.9) > 1) return;
  for (const s of [1, -1]) {
    const X = x - s * 1.7,
      Y = y - 0.9;
    if (Math.abs(X + (i ? 0.5 : -0.5)) < 0.55 && Math.abs(Y) < 0.75) return IMP[0];
    if (Math.hypot(X, Y) < 1.55) return IMP_EYE;
  }
  if (y < -1.2 && y > -1.9 - 1.2 * wide && Math.abs(x) < 2.6) return Math.floor(x + 20.5) % 2 ? IMP[0] : LINEN[5];
  return IMP[y > 2.2 || y < -2.6 ? 1 : 2];
}
/** Wo Weidenruten über das Glas laufen, wo die beiden sitzen (Winkel, 0 = hinten) und wie hoch */
const RIBS = [0.36, -1.5, 1.98, -2.5],
  SEATS = [[-0.56, 2.4], [1.18, 0.6]] as const;
/**
 * Die Flasche. (M, o) = ihr Boden, y nach oben. rage = so aufgeregt sind die beiden (0..1), crack = sie hat einen Sprung.
 * Man sieht durch das Glas auf das, was darin schwimmt: das ist auf die Wand gemalt und wandert mit der Phase.
 */
function demijohn(p: Puppet, M: M3, o: V3, q: Pose, rage: number, crack: number): void {
  const R = 9 * K,
    H = 9.6 * K;
  p.ball(M, o, v(0, 8.6, 0), [R, H, 8.2 * K], GLASS, {
    group: 100,
    tex: (s) => {
      const a = Math.atan2(s.x, -s.z * 1.1),
        y = s.y / H;
      if (y < -0.3 + 0.04 * Math.sin(a * 9)) {
        // unten Weidengeflecht
        const i = Math.floor(a * 6.4 + 30),
          j = Math.floor(s.y * 0.62 + 30);
        s.ramp = WICKER;
        s.l += (i + j) % 2 ? 0.12 : -0.16;
        if (y > -0.42) s.l += 0.16;
        return;
      }
      // Weidenruten halten sie
      if (RIBS.some((w) => Math.abs(a - w) < 0.055 / Math.max(0.3, Math.cos(y * 1.3)))) {
        s.ramp = WICKER;
        s.l += 0.1;
        return;
      }
      if (crack) {
        const c = Math.abs(a - 0.3 - 0.3 * Math.sin(s.y * 1.3)) * R;
        if (c < 0.6 || (Math.abs(a - 0.3) < 0.5 && Math.abs(s.y - 1.5 - 2.4 * Math.sin(a * 7)) < 0.5)) return GLASS[5];
      }
      const flat = Math.sqrt(Math.max(0.05, 1 - y * y));
      for (let i = 0; i < 2; i++) {
        const u = q.wave * TAU + i * 2.6;
        const ca = SEATS[i][0] + (0.06 + 0.08 * rage) * Math.sin(u),
          cy = SEATS[i][1] + (0.8 + 1.1 * rage) * Math.sin(u * 2 + 1);
        const X = (a - ca) * R * flat,
          Y = s.y - cy;
        const f = face(X / 1.12, Y / 1.12, i, rage);
        if (f !== undefined) return f;
        // die Hände, flach ans Glas gedrückt
        for (const k of [1, -1]) {
          const hx = X - k * 6.6,
            hy = Y + 1.8 - k * i - 1.4 * rage * Math.sin(u * 2 + k);
          if (Math.hypot(hx, hy) < 1.1 || (hy > 0 && hy < 2.6 && Math.abs(hx) < 1.6 && Math.floor(hx * 1.3 + 20) % 2)) return IMP[2];
        }
      }
      // Blasen steigen auf
      const b = noise(Math.floor(a * 7 + 20), Math.floor(s.y * 0.8 - q.wave * 5 + 60));
      if (b > 0.955) return GLASS[5];
      const g = s.l * 0.7 + s.f * 0.35 + 0.16 * rage;
      return GLASS[g > 0.95 ? 4 : g > 0.62 ? 3 : g > 0.34 ? 2 : 1];
    },
  });
  // Hals, Wulst, Korken mit Siegellack
  p.limb(at(M, o, v(0, 16.4, 0)), at(M, o, v(0, 21.4, 0)), 3.3 * K, 2.3 * K, M[2], GLASS, { group: 101, tex: (s) => GLASS[s.t > 0.55 ? (s.l > 0.6 ? 3 : 1) : s.l > 0.66 ? 4 : s.l > 0.3 ? 3 : 2] });
  p.ball(M, o, v(0, 21.4, 0), v(3.1, 1.1, 3.1), GLASS, { group: 102, tex: (s) => GLASS[s.l > 0.6 ? 4 : 2] });
  p.limb(at(M, o, v(0, 21.8, 0)), at(M, o, v(0, 25, 0)), 2 * K, 2.5 * K, M[2], WICKER, { group: 103, tex: (s) => (s.t < 0.4 + 0.2 * Math.sin(Math.atan2(s.nx, s.nz) * 4) ? void (s.ramp = GORE) : noise(Math.floor(s.x * 0.9 + 20), Math.floor(s.y + 20)) > 0.7 ? void (s.l -= 0.2) : undefined) });
  // zwei Henkel
  for (const s of [1, -1]) {
    const a = at(M, o, v(s * 8.2, 9.8, 0)),
      b = at(M, o, v(s * 10.8, 11.8, 0)),
      c = at(M, o, v(s * 7, 14.2, 0));
    p.limb(a, b, 0.9 * K, 0.9 * K, M[2], WICKER, { group: 104 });
    p.limb(b, c, 0.9 * K, 0.9 * K, M[2], WICKER, { group: 104 });
  }
}
/** Was davon übrig ist: der Korb, oben ein Kranz Scherben */
function basket(p: Puppet, M: M3, o: V3): void {
  const prof: [number, number][] = [[0, 7.6], [-3, 7.4], [-5.6, 5.8], [-7, 3], [-7.4, 0.4]].map(([y, r]) => [-y * K, r * K]);
  const U: M3 = times(M, rot(0, 180, 0));
  p.lathe(U, o, v(0, -7.4, 0), prof, WICKER, {
    group: 100,
    tex: (s) => {
      const a = Math.atan2(s.nx, s.nz);
      if (s.t < 0) return void ((s.l -= 0.3), Math.floor(a * 6 + 30) % 2 ? (s.l -= 0.1) : 0);
      s.l += (Math.floor(a * 6.4 + 30) + Math.floor(s.y * 0.62 + 30)) % 2 ? 0.12 : -0.16;
    },
  });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3,
      r = 7.2 * K,
      l = (2 + 4 * noise(i, 31)) * K;
    const b = at(M, o, [Math.sin(a) * r, 7.2 * K, Math.cos(a) * r]);
    p.limb(b, add(b, turn(M, [Math.sin(a) * 0.5, l, Math.cos(a) * 0.5])), 1.5 * K, 0.3, M[2], GLASS, { group: 101, tex: (s) => GLASS[s.f > 0.7 ? 4 : s.t > 0.5 ? 3 : 2] });
  }
}
/** Sie zerbricht bei o: Scherben fliegen, der Spiritus spritzt. t = Bilder danach */
function shatter(p: Puppet, o: V3, u: number): void {
  const t = u * 1.5;
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 2.4 + 3 * noise(i, 41);
    const f = toss(add(o, [Math.cos(a) * 4, 3 * noise(i, 42), Math.sin(a) * 4]), [Math.cos(a) * r, 2.5 + 6 * noise(i, 43), Math.sin(a) * r], 0.8, t);
    const M = f.k < 1 ? rot(i * 50 + t * 60, t * 70 + i * 30, 0) : rot(i * 50, 90, 0);
    const w = (1 + 2 * noise(i, 44)) * K;
    if (i === 0) p.limb(add(f.at, turn(M, [0, 0, -2.6])), add(f.at, turn(M, [0, 0, 2.6])), 2.6, 2.2, M[1], GLASS, { group: 110, tex: (s) => GLASS[s.l > 0.6 ? 4 : 2] });
    else p.box(M, f.at, [0, 0, 0], [w, w * 0.8, 0.45], GLASS, { group: 110 + i, clip: (x, y) => x + y * 1.2 < w * 0.7, tex: (s) => GLASS[f.k < 1 ? (s.l > 0.5 ? 5 : 3) : s.l > 0.6 ? 3 : 1] });
  }
  if (t < 5)
    for (let i = 0; i < 22; i++) {
      const a = i * 2.399,
        r = (3 + 5.5 * noise(i, 45)) * t * 0.62,
        y = o[1] + (3 + 7 * noise(i, 46)) * t - 1.35 * t * t;
      if (y > 0.5) p.ball(ID, [o[0] + Math.cos(a) * r, y, o[2] + Math.sin(a) * r], [0, 0, 0], [1.5, 1.7, 1.5], GLASS, { group: 125, tex: () => GLASS[3 + (i % 3 ? 0 : 1)] });
    }
}

// ---------------------------------------------------------------- Der Kopf

/** Ein Horn aus fünf Gliedern, geringelt. s = Seite, short = abgebrochen */
function horn(p: Puppet, M: M3, o: V3, s: number, short: boolean): void {
  const c: V3[] = [[4.2, 9.6, 0.6], [7.8, 11.6, 0.6], [10.4, 14.6, 0], [11, 18.4, -1], [9.6, 21.8, -1.6]].map(([x, y, z]) => at(M, o, h(s * x, y, z)));
  const n = short ? 2 : 4;
  for (let i = 0; i < n; i++)
    p.limb(c[i], c[i + 1], (2.3 - i * 0.45) * S, (i === 3 ? 0.4 : 1.85 - i * 0.45) * S, M[2], HORN, {
      group: 66 + (s > 0 ? 1 : 0),
      tex: (t) => {
        if (short && i === 1 && t.t > 0.9) return HORN[5];
        const u = (i + t.t) * 2.6;
        s; if (u - Math.floor(u) < 0.34) t.l -= 0.2;
        t.l += i * 0.06;
      },
    });
}

function head(p: Puppet, M: M3, o: V3, q: Pose, F: Coat): void {
  const twin = q.stowed & TWIN;
  const lit = q.off < 0.5;
  const open = q.slide;
  p.ball(M, o, h(0, 5.8, 0.2), h(4.5, 5.4, 5), DEAD, {
    group: 60,
    tex: (s) => {
      const x = s.x / S,
        y = s.y / S;
      if (s.nz > 0.1) {
        // eingefallene Wangen
        if (y < -0.6 && Math.abs(x) > 2 && Math.abs(x) < 3.6) s.l -= 0.24;
        if (twin && Math.abs(x) < 1.1 && y > -1.4 && y < 1.2) return 0x0d0a0a;
      }
      flesh(4)(s);
    },
  });
  // ---- der Unterkiefer
  const J = times(M, rot(0, 30 * open, 0)),
    j = at(M, o, h(0, 3.4, 0.6));
  p.ball(J, j, h(0, -1.5 - open * 0.6, 2), h(3.5, 2.3, 3.4), DEAD, { group: 60, tex: flesh(6) });
  if (open > 0.15) p.ball(M, o, h(0, 1.9 - open, 3.2), h(2.3, 0.5 + 1.7 * open, 2.2), GORE, { group: 61, tex: (s) => (s.y > 0.6 * open * S && Math.floor(s.x * 1.1 + 20) % 2 ? LINEN[4] : GORE[0]) });
  // ---- Augen: tief in den Höhlen, grün
  for (const s of [1, -1]) {
    p.ball(M, o, h(s * 1.95, 6, 4.1), h(1.6, 1.35, 1.2), [0x0b0d08], { group: 62, tex: (t) => (lit && Math.hypot(t.x + s * 0.3, t.y) < 1.15 ? (Math.hypot(t.x + s * 0.3, t.y - 0.2) < 0.62 ? GLASS[5] : GLASS[3]) : 0x0b0d08) });
    p.limb(at(M, o, h(s * 0.7, 7.2, 5)), at(M, o, h(s * 3.8, 8, 3.8)), 0.75 * S, 0.7 * S, M[2], F.hair, { group: 63 });
  }
  if (!twin) p.limb(at(M, o, h(0, 6.6, 4.8)), at(M, o, h(0.2, 3.9, 6.6)), 0.75 * S, 1.15 * S, M[2], DEAD, { group: 60, tex: (s) => void (s.l += 0.1) });
  // ---- der Bart: gezwirbelt, nach oben – und am Kinn eine Spitze
  for (const s of [1, -1]) {
    const c = twin
      ? [h(s * 0.5, 3, 5.4), h(s * 2.6, 2.4, 5.2), h(s * 3.8, -0.4, 4.6), h(s * 3.6, -3.6, 4.8)]
      : [h(s * 0.4, 3.2, 5.8), h(s * 3, 2.8, 5.6), h(s * 5.4, 3.8, 5), h(s * 6.4, 6, 4.6)];
    for (let i = 0; i < 3; i++) p.limb(at(M, o, c[i]), at(M, o, c[i + 1]), (1.15 - i * 0.25) * S, (i === 2 ? 0.35 : 0.95 - i * 0.2) * S, M[2], F.hair, { group: 64, tex: (t) => (Math.sin(t.y * 1.2 + t.x) > 0.6 ? void (t.l -= 0.12) : undefined) });
  }
  p.limb(at(J, j, h(0, -2.4, 4.6)), at(J, j, h(0, twin ? -8.4 : -6.8, 5.6)), (twin ? 2.1 : 1.5) * S, 0.4 * S, M[2], F.hair, { group: 64, tex: (t) => (Math.sin(t.x * 2.2 + 1) > 0.4 ? void (t.l -= 0.14) : undefined) });
  // ---- Hörner und Helm
  const bare = q.stowed & BARE || q.worn;
  for (const s of [1, -1]) horn(p, M, o, s, s < 0 !== !!twin);
  if (bare) {
    // Haarsträhnen, dazwischen Kopfhaut mit einer Narbe
    p.ball(M, o, h(0, 7.4, -0.6), h(4.9, 4.6, 5.3), DEAD, { group: 65, clip: (_x, y, z) => y > -1.4 * S || z < -1 * S, tex: (s) => (Math.sin(s.x * 1.6 + s.z * 0.3) > 0.1 || s.nz < 0 ? void ((s.ramp = F.hair), (s.l += Math.sin(s.x * 2.6) * 0.14)) : Math.abs(s.z - s.x * 0.4 - 1) < 0.5 ? GORE[2] : undefined) });
    for (let i = 0; i < 7; i++) {
      const a = 1.5 + i * 0.55;
      const c = dangle(q, at(M, o, h(Math.sin(a) * 4.6, 6, Math.cos(a) * 4.8)), 3, 3.4 * S, i * 1.3, 0.8, mul(M[1], -0.2));
      for (let k = 0; k < 3; k++) p.limb(c[k], c[k + 1], (1.5 - k * 0.35) * S, (1.2 - k * 0.4) * S, M[2], F.hair, { group: 65, tex: (t) => void (t.l += (i % 2 ? 0.08 : -0.1) + (t.x > 0 ? 0.06 : -0.06)) });
    }
    return;
  }
  if (twin) lobster(p, M, o, q, F);
  else morion(p, M, o, q, F);
}

/** Der Morion: ein Kahn aus Eisen, darauf ein hoher Kamm, hinten steckt die Feder. (Auch allein, wenn er davonfliegt.) */
export function morion(p: Puppet, M: M3, o: V3, q: Pose, F: Coat): void {
  const dome = iron(9, 0.34);
  p.ball(M, o, h(0, 8.4, -0.2), h(5.7, 6.4, 6.3), IRON, {
    group: 70,
    clip: (_x, y) => y > -0.6 * S,
    tex: (s) => {
      dome(s);
      if (s.y < 0.8 * S) s.l += s.y < 0.1 * S ? 0.22 : -0.12;
      if (s.y < 0.8 * S && Math.floor(Math.atan2(s.nx, s.nz) * 4.4 + 40) % 2) return BRASS[s.l > 0.5 ? 3 : 2];
    },
  });
  // der Kamm
  p.ball(M, o, h(0, 11, -0.4), h(0.95, 7.8, 7.9), IRON, { group: 71, clip: (_x, y) => y > 0, tex: (s) => (dome(s), Math.hypot(s.y / 7.8, s.z / 7.9) / S > 0.86 ? void (s.l += 0.3) : Math.floor(s.z * 0.55 + 20) % 2 ? void (s.l -= 0.12) : undefined) });
  // die Krempe: vorn und hinten hochgezogen wie Bug und Heck
  const brim = (s: Spot): void => {
    iron(11, 0.44)(s);
    s.l += s.ny < 0 ? -0.24 : 0.06;
  };
  p.ball(M, o, h(0, 8, 0), h(7, 0.95, 7), IRON, { group: 72, tex: brim });
  for (const e of [1, -1]) p.ball(times(M, rot(0, -27 * e, 0)), at(M, o, h(0, 7.9, 4.2 * e)), h(0, 0, 3 * e), h(4.4, 0.95, 5.4), IRON, { group: 72, tex: brim });
  // aufgerissenes Blech, wo die Hörner hindurch sind
  for (const s of [1, -1]) p.ball(M, o, h(s * 4.9, 10.4, 0.6), h(2, 2.6, 2.7), RUST, { group: 73, tex: (t) => void (t.l += Math.floor(Math.atan2(t.y, t.z) * 3 + 20) % 2 ? 0.2 : -0.15) });
  // ---- die Feder
  let a = at(M, o, h(0, 10.6, -5.4));
  let d = norm(turn(M, [0.08, 0.86, -0.7]));
  for (let i = 0; i < 6; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.7);
    d = norm(add(add(d, [0.1 * u, -0.2 - 0.09 * i, -0.02]), add(mul(q.wind, 0.2 + 0.06 * i), mul(M[2], -0.16))));
    const b = low(add(a, mul(d, 3.5 * S)), 1);
    const r = [1.7, 2.7, 3.1, 3, 2.4, 1.6][i] * S;
    p.limb(a, b, r, (i === 5 ? 0.6 : [2.7, 3.1, 3, 2.4, 1.6][i]) * S, M[0], F.plume, { group: 74, tex: (s) => (Math.abs(s.x) < 0.5 ? void (s.l += 0.24) : Math.sin(s.y * 1.6 + Math.abs(s.x) * 1.3 + i) > 0.4 ? void (s.l -= 0.2) : undefined) });
    a = b;
  }
}

/** Die Zischägge: runde Glocke mit Rippen, im Nacken Schienen wie ein Krebsschwanz, Wangenklappen, vorn ein Nasenbügel – und ein Rossschweif */
export function lobster(p: Puppet, M: M3, o: V3, q: Pose, F: Coat): void {
  p.ball(M, o, h(0, 8.4, -0.2), h(6, 7.2, 6.5), IRON, {
    group: 70,
    clip: (_x, y) => y > -0.4 * S,
    tex: (s) => {
      iron(15, 0.44)(s);
      const a = Math.atan2(s.x, s.z) * 1.6;
      if (s.y > 1.4 * S) s.l += Math.abs(a - Math.round(a)) < 0.16 ? 0.24 : -0.05;
      else s.l += s.y < 0.5 * S ? 0.2 : -0.16;
    },
  });
  // Augenschirm, Bügel
  p.ball(times(M, rot(0, -4, 0)), at(M, o, h(0, 9.4, 4)), h(0, 0, 2), h(5.2, 0.8, 3.8), IRON, { group: 72, tex: (s) => void (s.l += s.ny < 0 ? -0.2 : 0.1) });
  p.limb(at(M, o, h(0, 9.6, 7.6)), at(M, o, h(0, 3.4, 7)), 0.6 * S, 0.85 * S, M[2], IRON, { group: 73, tex: (s) => void (s.l += 0.16) });
  for (const s of [1, -1]) p.ball(times(M, rot(0, 0, -s * 6)), at(M, o, h(s * 4.7, 4.4, 1.2)), [0, 0, 0], h(1.1, 4.2, 2.8), IRON, { group: 74, tex: iron(17 + s, 0.5) });
  // der Krebsschwanz
  for (let i = 0; i < 4; i++) p.ball(times(M, rot(0, 24 + i * 8, 0)), at(M, o, h(0, 6.6 - i * 2.1, -4.4 - i * 0.9)), [0, 0, 0], h(5.4 - i * 0.2, 1.7, 2.6), IRON, { group: 75 + (i & 1), clip: (_x, _y, z) => z < 1.4 * S, tex: (s) => (iron(20 + i, 0.4)(s), void (s.l += s.y < -0.5 * S ? 0.2 : -0.06)) });
  for (const s of [1, -1]) p.ball(M, o, h(s * 5, 10.6, 0.6), h(2, 2.6, 2.7), RUST, { group: 77, tex: (t) => void (t.l += Math.floor(Math.atan2(t.y, t.z) * 3 + 20) % 2 ? 0.2 : -0.15) });
  // Spitze und Rossschweif
  const top = at(M, o, h(0, 15.4, -0.6)),
    tip = at(M, o, h(0, 19.4, -1.4));
  p.limb(top, tip, 1.5 * S, 0.9 * S, M[2], BRASS, { group: 78 });
  for (let j = 0; j < 5; j++) {
    let a = tip,
      d = norm(turn(M, [0.2 * (j - 2), 0.75, -0.5]));
    for (let i = 0; i < 6; i++) {
      const u = Math.sin(q.wave * TAU - i * 0.7 + j * 0.5);
      d = norm(add(add(d, [0.12 * u, -0.34 - 0.05 * i, 0]), add(mul(q.wind, 0.24), mul(M[2], i < 3 ? -0.14 : 0))));
      const b = low(add(a, mul(d, 3.7 * S)), 1);
      p.limb(a, b, (1.3 + (i === 1 || i === 2 ? 0.4 : 0)) * S * (1 - i * 0.1), (1.5 - i * 0.22) * S, M[2], F.plume, { group: 79, tex: (s) => void (s.l += (j % 2 ? 0.1 : -0.1) + (Math.sin(s.x * 2.4 + j) > 0 ? 0.08 : -0.08)) });
      a = b;
    }
  }
}

/** Die Halskrause: Gefältelt war sie einmal weiß */
function ruff(p: Puppet, C: M3, o: V3): void {
  const M = times(C, rot(0, 7, 0));
  p.lathe(M, o, [0, 0, 0], [[-0.6, 8.8], [0.4, 9], [1.4, 8.6], [2, 4.4], [2.2, 2]].map(([y, r]) => [y * K, r * K]), LINEN, {
    group: 50,
    clip: (x, _y, z) => {
      const a = Math.atan2(x, z);
      // ein Stück ist herausgerissen
      return !(a > 1.1 && a < 1.7) || Math.hypot(x, z) < 6.4 * K;
    },
    tex: (s) => {
      const a = Math.atan2(s.x, s.z) * 5.2,
        f = Math.sin(a + Math.sin(a * 0.5));
      if (s.t < 0) return LINEN[f > 0 ? 2 : 1];
      s.l += f > 0.35 ? 0.16 : f < -0.3 ? -0.3 : -0.04;
      if (noise(Math.floor(s.x * 0.4 + 20), Math.floor(s.z * 0.4 + 20)) > 0.8) s.ramp = PAPER;
      if (s.x < -3 && s.z > 1 && noise(Math.floor(s.x + 20), Math.floor(s.z + 20)) > 0.4) s.ramp = GORE;
    },
  });
}

// ---------------------------------------------------------------- Die Muskete

const MUZZLE = 33,
  FORK = 35;
/** Luntenschlossmuskete. (G, g) = Griff; glow = so hell glimmt die Lunte; fire = das Pulver auf der Pfanne brennt. Gibt die Mündung zurück */
function musket(p: Puppet, G: M3, g: V3, glow: number, fire: number, rod: boolean): V3 {
  const o = (x: number, y: number, z: number): V3 => at(G, g, v(x, y, z));
  const up = G[1];
  // Kolben: tief geschwungen, hinten ausgeschweift, mit Bein eingelegt
  p.limb(o(0, 0.4, 0), o(0, -1.4, -8), 1.6 * K, 2 * K, up, WOOD, { group: 80, tex: grain(1) });
  p.box(times(G, rot(0, -10, 0)), o(0, -2.6, -11), [0, 0, 0], v(1.45, 3.8, 3.8), WOOD, {
    group: 80,
    clip: (_x, y, z) => !(z < -2.6 * K && Math.abs(y + 0.6 * K) < 1.5 * K) && y - z * 0.5 < 4 * K,
    tex: (s) => {
      if (s.z < -3 * K) return void ((s.ramp = IRON), (s.l += 0.1));
      if (Math.abs(s.nx) > 0.5) {
        const d = Math.hypot(s.y + 0.4 * K, s.z - 0.4 * K) / K;
        if (d < 0.8 || (d > 1.6 && d < 2.2)) return LINEN[4];
        // Kerben, eine für jeden
        if (s.y > 2 * K && Math.floor(s.z * 0.9 + 20) % 2) s.l -= 0.3;
      }
      grain(2)(s);
    },
  });
  p.limb(o(0, 0.6, 0), o(0, 0.5, 26), 1.55 * K, 1.25 * K, up, WOOD, { group: 81, tex: (s) => (grain(3)(s), Math.abs(s.t - 0.5) < 0.03 || Math.abs(s.t - 0.86) < 0.03 ? BRASS[s.l > 0.5 ? 3 : 1] : undefined) });
  if (rod) p.limb(o(0, -1, 8), o(0, -0.8, 30), 0.6 * K, 0.6 * K, up, WOOD, { group: 82, tex: (s) => void (s.l += 0.2) });
  // der Lauf – vorn ein Drache, dem das Feuer aus dem Rachen schlägt
  p.tube(G, g, v(0, 2.4, 15), 1.35 * K, 15 * K, IRON, { group: 83, tex: (s) => (s.ny > 0.5 ? void (s.l += 0.16) : undefined) });
  p.limb(o(0, 2.4, 27), o(0, 2.5, 30.4), 1.7 * K, 2.7 * K, up, BRASS, { group: 84, tex: (s) => (Math.floor(s.y * 0.8 + 20) % 2 ? void (s.l -= 0.2) : undefined) });
  p.tube(G, g, v(0, 2.5, 31.4), 2.9 * K, 1.7 * K, BRASS, {
    group: 85,
    tex: (s) => {
      const r = Math.hypot(s.x, s.y) / K;
      if (s.nz > 0.7) {
        const a = Math.atan2(s.y, s.x);
        if (r < 1.5) return fire ? FLASH[2] : 0x050304;
        // Zähne ringsum
        return r < 2.3 ? (Math.sin(a * 7) > -0.2 ? LINEN[5] : GORE[1]) : BRASS[3];
      }
      if (Math.sin(s.z * 2 + Math.atan2(s.y, s.x) * 6) > 0.5) s.l -= 0.2;
    },
  });
  for (const x of [1, -1]) {
    p.ball(G, g, v(x * 1.7, 4.7, 30.2), v(0.8, 0.8, 0.9), COAL, { group: 86, tex: () => (glow > 0.3 ? COAL[glow > 0.75 ? 3 : 2] : COAL[0]) });
    p.limb(o(x * 2.2, 4, 29), o(x * 3.8, 6.2, 26.4), 1 * K, 0.3, up, BRASS, { group: 87 });
  }
  // ---- das Schloss: Pfanne, Hahn, darin die Lunte
  p.box(G, g, v(-1.7, 1.2, 3.2), v(0.5, 1.4, 3.6), IRON, { group: 88, tex: iron(30, 0.4) });
  p.box(G, g, v(-2.1, 2.6, 5.4), v(0.9, 0.7, 1.3), BRASS, { group: 89 });
  const down = fire ? 1 : 0;
  const a = o(-2.2, 1.4, 1.4),
    b = o(-2.3, 4.6 - down, 0.8 + down * 1.6),
    c = o(-2.2, 5.2 - 1.9 * down, 3.2 + down * 1.8);
  p.limb(a, b, 0.6 * K, 0.6 * K, G[0], IRON, { group: 88, tex: (s) => void (s.l += 0.2) });
  p.limb(b, c, 0.6 * K, 0.65 * K, G[0], IRON, { group: 88, tex: (s) => void (s.l += 0.2) });
  if (glow > 0.02) p.ball(G, c, [0, 0, 0.6], [1.1, 1.1, 1.1], COAL, { group: 89, tex: (s) => COAL[Math.min(3, Math.floor(glow * 2.2 + s.f))] });
  if (fire) p.ball(G, g, v(-2.2, 4.4, 5.6), v(1.8, 2.6 + fire, 1.8), FLASH, { group: 89, tex: (s) => FLASH[s.f > 0.8 ? 3 : s.f > 0.5 ? 2 : 1] });
  return o(0, 2.5, 33.2);
}
/** Die Stützgabel: ein Stock mit einem eisernen U. a = Fuß, b = wohin sie zeigt */
function fork(p: Puppet, a: V3, b: V3, side: V3): void {
  const d = norm(sub(b, a)),
    t = add(a, mul(d, FORK * K));
  p.limb(a, t, 0.95 * K, 0.95 * K, [0, 0, 1], WOOD, { group: 105, tex: (s) => (s.t < 0.08 || s.t > 0.94 ? void ((s.ramp = IRON), (s.l += 0.1)) : grain(5)(s)) });
  const x = norm(sub(side, mul(d, dot(side, d))));
  for (const s of [1, -1]) {
    const e = add(t, add(mul(x, s * 2.5 * K), mul(d, 1.4 * K)));
    p.limb(t, e, 0.8 * K, 0.8 * K, [0, 0, 1], IRON, { group: 106 });
    p.limb(e, add(e, mul(d, 3.6 * K)), 0.8 * K, 0.6 * K, [0, 0, 1], IRON, { group: 106, tex: (u) => void (u.l += 0.14) });
  }
}

// ---------------------------------------------------------------- Er selbst

/** Pluderhose, rechts ein Stulpenstiefel, links ein Huf */
function legs(p: Puppet, q: Pose, B: Bones, F: Coat, only = 0): void {
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    if (only && s !== only) continue;
    const g = left ? 10 : 20;
    const M = kneeAxes(j, k, a, f);
    const puff = mix(j, k, 0.52);
    p.limb(j, mix(j, k, 0.86), 5 * K, 4.8 * K, f, F.hose, { group: g, tex: slashed(6, F.hose, F.stripe, s * 0.2, 0, 0.8) });
    p.ball(kneeAxes(j, k, k, f, true), puff, [0, 0, 0], v(5.7, 5.4, 5.8), F.hose, {
      group: g,
      tex: (o) => {
        o.t = 0.5;
        slashed(6, F.hose, F.stripe, s * 0.2)(o);
      },
    });
    // Knieband mit Schleife
    p.limb(mix(j, k, 0.86), mix(j, k, 0.98), 3.5 * K, 3.3 * K, f, F.stripe, { group: g + 1 });
    for (const e of [1, -1]) p.limb(at(M, k, v(s * 3, 1.4, 1)), at(M, k, v(s * (3.8 + e * 1.2), 1.4 + e * 2, 1.6)), 0.7 * K, 1.1 * K, f, F.stripe, { group: g + 2 });
    if (!left) {
      // ---- der Stiefel: die Stulpe umgeschlagen und weit
      const cuff = mix(k, a, 0.22);
      p.limb(k, mix(k, a, 0.5), 3 * K, 2.9 * K, f, LEATHER, { group: g + 3 });
      p.limb(cuff, mix(k, a, 0.5), 4.5 * K, 3.7 * K, f, LEATHER, { group: g + 4, tex: (o) => (o.t < 0.14 ? void (o.l += 0.24) : o.t > 0.84 ? void (o.l -= 0.2) : Math.sin(o.x + o.y * 0.6) > 0.8 ? void (o.l -= 0.14) : undefined) });
      p.limb(mix(k, a, 0.42), add(a, turn(T, [0, 0, -0.3])), 3 * K, 2.7 * K, f, LEATHER, { group: g + 3, tex: (o) => (Math.sin(o.y * 1.1 + o.x * 0.7) > 0.72 ? void (o.l -= 0.18) : undefined) });
      p.ball(T, a, v(0, -1.4, 2.3), v(2.6, 2.3, 5), LEATHER, { group: g + 3, clip: (_x, y) => y > -1.9 * K, tex: (o) => (o.z > 3 * K ? void (o.l += 0.12) : undefined) });
      p.box(T, a, v(0, -3.1, 2.2), v(2.5, 0.55, 4.6), LEATHER, { group: g + 5, tex: () => LEATHER[0] });
      p.limb(at(T, a, v(-2.6, 0.2, 0.4)), at(T, a, v(2.6, 0.2, 0.8)), 1 * K, 1 * K, T[1], LEATHER, { group: g + 5, tex: (o) => (Math.abs(o.t - 0.5) < 0.12 ? BRASS[3] : undefined) });
    } else {
      // ---- der Huf: vom Stiefel hängen nur noch Fetzen
      p.limb(k, mix(k, a, 0.55), 3.2 * K, 2.9 * K, f, LEATHER, { group: g + 3, clip: (x, y, z) => y < (5.4 + 2.2 * Math.sin(Math.atan2(x, z) * 3 + 1)) * K, tex: (o) => (Math.sin(o.y * 1.1 + o.x * 0.7) > 0.7 ? void (o.l -= 0.18) : undefined) });
      p.limb(mix(k, a, 0.18), mix(k, a, 0.96), 2.6 * K, 2.2 * K, f, FUR, { group: g + 4, tex: (o) => (Math.sin(o.x * 2.2 + o.y * 0.7) > 0.3 ? void (o.l += 0.14) : void (o.l -= 0.1)) });
      p.ball(T, a, v(0, -0.6, 0), v(3.2, 2.3, 3.2), FUR, { group: g + 4, tex: (o) => (Math.sin(o.x * 2.2 + o.z * 1.7) > 0.2 ? void (o.l += 0.18) : undefined) });
      for (const x of [1, -1])
        p.limb(at(T, a, v(x * 1.5, -0.9, 0.9)), at(T, a, v(x * 1.75, -2.5, 3.4)), 1.75 * K, 1.65 * K, T[2], HORN, { group: g + 5 + (x > 0 ? 1 : 0), clip: (_x, _y, _z) => true, tex: (o) => (o.t > 0.75 ? void (o.l += 0.2) : undefined) });
      for (const x of [1, 0, -1]) {
        const o = at(M, mix(k, a, 0.5), v(x * 2.6, 0, x ? 0.4 : 3)),
          e = low(add(o, add(turn(M, v(x * 2, -3, x ? 0 : 1.6)), mul(q.wind, 0.6))), 0.8);
        p.limb(o, e, 1.3 * K, 0.4, f, LEATHER, { group: g + 7, tex: (u) => void (u.l += 0.12) });
      }
    }
  }
}

/** Arme: gepuffte, geschlitzte Ärmel; links ein Stulpenhandschuh, um den die Lunte gewickelt ist, rechts nur noch Klauen */
function arms(p: Puppet, q: Pose, B: Bones, F: Coat, only = 0): void {
  const { C } = B;
  const fw = turn(C, [0, 0, 1]);
  for (const { s, left, sh, e, hand, M } of B.arms) {
    if (only && s !== only) continue;
    const g = left ? 40 : 30;
    const A = kneeAxes(sh, e, e, fw, true);
    p.limb(sh, e, 3.4 * K, 2.9 * K, fw, F.sleeve, { group: g, tex: slashed(5, F.sleeve, F.lining, 0.3, 0, 0.9) });
    p.ball(A, mix(sh, e, 0.3), [0, 0, 0], v(5, 5.4, 5), F.sleeve, {
      group: g,
      tex: (o) => {
        o.t = 0.5;
        slashed(6, F.sleeve, F.lining, 0.3)(o);
      },
    });
    // die Achsel: ein Kranz aus Tuchzungen
    p.ball(A, mix(sh, e, -0.08), [0, 0, 0], v(4.8, 2.2, 4.8), F.lining, { group: g + 1, tex: (o) => (Math.floor(Math.atan2(o.nx, o.nz) * 3 + 20) % 2 ? void (o.l -= 0.24) : undefined) });
    if (left) {
      const w = mix(e, hand, 0.4);
      p.limb(e, mix(e, hand, 0.6), 2.9 * K, 2.6 * K, fw, F.sleeve, { group: g, tex: slashed(4, F.sleeve, F.lining, 0) });
      p.limb(w, mix(e, hand, 0.86), 3.7 * K, 2.3 * K, fw, LEATHER, { group: g + 2, tex: (o) => (o.t < 0.14 ? void (o.l += 0.22) : Math.abs(((o.t * 5 + o.x * 0.12) % 1) - 0.5) < 0.2 && o.t > 0.3 ? LINEN[o.l > 0.5 ? 4 : 3] : undefined) });
      p.ball(M, hand, v(0, 0, 0), v(2.2, 2.6, 2.1), LEATHER, { group: g + 3 });
      for (const x of [-1.2, 0, 1.2]) p.limb(at(M, hand, v(x, 1.4, 0.6)), low(at(M, hand, v(x, 3, 2.2)), 0.8), 0.85 * K, 0.7 * K, fw, LEATHER, { group: g + 3 });
    } else {
      p.limb(e, mix(e, hand, 0.44), 2.9 * K, 2.9 * K, fw, F.sleeve, { group: g, clip: (x, y, z) => y < (3.8 + 1.3 * Math.sin(Math.atan2(x, z) * 4)) * K, tex: slashed(4, F.sleeve, F.lining, 0) });
      p.limb(mix(e, hand, 0.24), hand, 2 * K, 1.6 * K, fw, DEAD, { group: g + 2, tex: flesh(7) });
      p.ball(M, hand, v(0, 0.2, 0), v(2, 2.4, 1.8), DEAD, { group: g + 3 });
      for (const x of [-1.5, -0.4, 0.7, 1.7]) {
        const a = at(M, hand, v(x, 1.6, 0.4)),
          b = low(at(M, hand, v(x * 1.15, 3.8, 1.6)), 0.8);
        p.limb(a, b, 0.75 * K, 0.7 * K, fw, DEAD, { group: g + 3 });
        p.limb(b, low(at(M, hand, v(x * 1.2, 4.2, 3.6)), 0.7), 0.65 * K, 0.3, fw, HORN, { group: g + 4 });
      }
    }
  }
}

/** Rumpf: Harnisch, Gürtel, Beintaschen, Papier, Bandelier (spent = es ist hochgegangen), Halskrause */
function trunk(p: Puppet, q: Pose, B: Bones, F: Coat, worn: number, spent: boolean): void {
  const { H, hip, C, waist } = B;
  p.ball(H, hip, [0, 0, 0], v(6.6, 4.8, 5.2), F.hose, { group: 1, tex: (o) => ((o.t = 0.5), slashed(8, F.hose, F.stripe, 0)(o)) });
  p.ball(C, waist, CUIRASS, BELLY, IRON, { group: 2, clip: (_x, y) => y > -8 * K, tex: plate(worn) });
  // Gürtel, Beintaschen aus Eisenschienen
  p.ball(C, waist, v(0, 1, 0), v(7, 1.7, 5.8), LEATHER, { group: 3, tex: (o) => (o.nz > 0.85 && Math.abs(o.x) < 1.8 * K ? BRASS[Math.abs(o.x) < 0.8 ? 1 : 3] : undefined) });
  for (const l of B.legs) {
    const M = kneeAxes(l.j, l.k, l.k, l.front, true);
    const o = add(mix(l.j, l.k, 0.3), turn(M, v(l.s * 0.8, 0, 3.4)));
    p.ball(M, o, [0, 0, 0], v(4.8, 7, 3), IRON, {
      group: 4 + (l.left ? 1 : 0),
      clip: (_x, y, z) => z > 0.4 && Math.abs(y) < 5.9 * K,
      tex: (t) => {
        const u = (t.y / K + 20) / 2.6;
        iron(40 + l.s, 0.5)(t);
        t.l += u - Math.floor(u) < 0.26 ? -0.3 : u - Math.floor(u) > 0.76 ? 0.2 : 0;
        if (Math.abs(Math.abs(t.x) - 3.2 * K) < 0.6 && u - Math.floor(u) > 0.4 && u - Math.floor(u) < 0.7) return BRASS[3];
      },
    });
  }
  if (!(q.stowed & FREED)) contract(p, q, B);
  bandolier(p, q, B, spent);
  ruff(p, C, at(C, waist, v(0, 16.2, 0.4)));
}

/** Die Flasche auf dem Rücken: Achsen und Boden; sie hängt nach seiner Linken, damit ihr Hals über die Schulter ragt */
const slung = (B: Bones): [M3, V3] => [times(B.C, rot(0, -5, -13)), at(B.C, B.waist, v(-0.6, 0, -13.6))];
/** ... und ihre Mitte in dieser Haltung: da zerbricht sie */
function flask(q: Pose): V3 {
  const [M, o] = slung(bones(q, BUILD));
  return low(at(M, o, v(0, 8, 0)), 7);
}

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = GORE;
  const F = COATS[q.stowed & TWIN ? 1 : 0];
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck, G, g } = B;
  const fw = C[2];
  if (q.solo === 1) {
    // nur der Helm
    const o = add(hip, turn(H, h(0, -9, 0)));
    if (q.stowed & TWIN) lobster(p, H, o, q, F);
    else morion(p, H, o, q, F);
    return p;
  }
  if (q.solo === BLOWN) {
    pieces(p, q, F);
    return p;
  }
  const worn = q.worn;
  if (q.solo === DAMNED) {
    if (q.shells > 8) q = { ...q, stowed: q.stowed | BARE };
    abyss(p, q, F);
    if (q.shells > 13) return p;
    p.floor = true;
  }
  legs(p, q, B, F);

  trunk(p, q, B, F, worn, false);

  // ================================================================ Rücken: Flasche und Gabel
  const [X, x] = slung(B);
  if (q.stowed & SMASHED) {
    if (q.stowed & FLAT) {
      const o: V3 = [x[0], 1.6, x[2]];
      p.ball(ID, o, [0, 0, 0], v(9.4, 1.6, 8), WICKER, { group: 100, tex: (s) => void (s.l += (Math.floor(s.x * 0.6 + 30) + Math.floor(s.z * 0.6 + 30)) % 2 ? 0.1 : -0.2) });
    } else basket(p, X, x);
    shatter(p, q.lp, q.lr[1]);
  } else {
    demijohn(p, X, x, q, q.lr[1], worn);
    if (worn) for (const d of dangle(q, at(X, x, v(3, 5, -6.4)), 2, 3 * K, 0, 0.3).slice(1)) p.ball(ID, d, [0, 0, 0], [1.1, 1.5, 1.1], GLASS, { group: 107, tex: () => GLASS[4] });
  }
  for (const s of [1, -1]) {
    // Tragriemen über den Schultern
    const c: V3[] = [v(s * 5.4, 8, -7.4), v(s * 5.8, 17, -4), v(s * 5.6, 17.4, 2.4), v(s * 6.8, 11.4, 5.6), v(s * 8.2, 6, 1)];
    for (let i = 0; i < 4; i++) p.limb(at(C, waist, c[i]), at(C, waist, c[i + 1]), 1.1 * K, 1.1 * K, fw, LEATHER, { group: 90 });
  }
  if (q.lr[0] === PLANTED) fork(p, q.lp, at(G, g, v(0, -1, 20)), G[0]);
  else if (q.lr[0] === HELD) fork(p, q.lp, B.arms[0].hand, G[0]);
  else if (q.lr[0] === LOST) {
    // sie rutscht ihm vom Rücken und fällt um
    const f = toss(add(q.lp, [-6, 6, -2]), [-2.4, 2, -1.4], 1.4, q.lr[1] * 1.5);
    const d = turn(rot(f.k * 60, 0, 78 * f.k), [0, 1, 0]);
    fork(p, low(sub(f.at, mul(d, 17)), 1.2), low(add(f.at, mul(d, 17)), 1.2), [0, 0, 1]);
  } else fork(p, at(C, waist, v(3, -9, -8)), at(C, waist, v(-10.5, 24, -9)), C[0]);

  // ================================================================ Kopf
  p.limb(at(C, waist, v(0, 15, 0)), at(N, neck, h(0, 3, 0.4)), 2.7 * K, 2.7 * K, [0, 0, 1], DEAD, { group: 60 });
  head(p, N, neck, q, F);

  // ================================================================ Waffe, Arme, Schwanz
  const lit = q.off < 0.5 ? q.lr[2] : 0;
  if (!(q.stowed & DISARMED)) {
    p.muzzle = musket(p, G, g, lit, q.fire, q.shells !== ROD || q.off > 0.5);
    if (q.fire && q.fire < 4) p.flame = { at: p.muzzle, dir: G[2], size: 17 + (q.fire % 2) * 3, shape: q.fire - 1 };
  }
  arms(p, q, B, F);
  if (q.off < 0.5 && q.shells) {
    // ---- was er beim Laden in der Rechten hat
    const o = B.arms[1].hand;
    if (q.shells === CHARGE) p.limb(add(o, mul(G[2], 3 * K)), add(o, mul(G[2], -3.6 * K)), 1.45 * K, 1.2 * K, fw, WOOD, { group: 111, tex: (s) => (s.t > 0.8 ? void (s.ramp = BRASS) : undefined) });
    if (q.shells === POUR) {
      p.limb(add(o, [2 * K, 3.4 * K, 0]), add(o, [5.4 * K, 0.6 * K, 0]), 1.45 * K, 1.2 * K, fw, WOOD, { group: 111 });
      for (let i = 0; i < 4; i++) p.ball(ID, add(o, [(6 + 0.5 * i) * K, -1.6 * i * K, 0]), [0, 0, 0], [0.9, 1.1, 0.9], IRON, { group: 112, tex: () => IRON[1] });
    }
    if (q.shells === BALL) p.ball(ID, mix(at(N, neck, h(0, 2.4, 7)), p.muzzle, 0.55), [0, 0, 0], [1.5, 1.5, 1.5], IRON, { group: 111, tex: (s) => IRON[s.l > 0.6 ? 6 : 3] });
    if (q.shells === ROD) p.limb(add(o, mul(G[2], 2 * K)), add(o, mul(G[2], -24 * K)), 0.7 * K, 0.7 * K, fw, WOOD, { group: 111, tex: (s) => void (s.l += 0.24) });
  }
  if (q.trail) {
    for (let i = 0; i <= 6; i++) {
      const b = bones(between(q.trail, q, i / 6), BUILD);
      if (q.solo === KICK) p.smear.push([at(b.legs[0].T, b.legs[0].a, v(0, 1, 0)), at(b.legs[0].T, b.legs[0].a, v(0, -3, 5))]);
      else p.smear.push([at(b.G, b.g, v(0, -1, -4)), at(b.G, b.g, v(0, -3, -14.6))]);
    }
    p.smearCols = SWIPE;
  }
  // die Lunte hängt vom Schloss durch bis zur linken Hand, ihr anderes Ende glimmt auch
  if (!(q.stowed & DISARMED) && q.off < 0.5) {
    const a = at(G, g, v(-2.2, 4.8, 1.4)),
      b = B.arms[0].hand;
    const sag = Math.max(3, 15 * K - len(sub(a, b)) * 0.5);
    const c = Array.from({ length: 6 }, (_, i): V3 => {
      const t = i / 5,
        o = mix(a, b, t);
      return [o[0] + q.wind[0] * 3 * Math.sin(t * Math.PI) + 0.8 * Math.sin(q.wave * TAU + i), o[1] - sag * 4 * t * (1 - t), o[2] + q.wind[2] * 3 * Math.sin(t * Math.PI)];
    });
    for (let i = 0; i < 5; i++) p.limb(low(c[i], 1), low(c[i + 1], 1), 0.65 * K, 0.65 * K, fw, LINEN, { group: 108, tex: (s) => (Math.floor(s.y * 0.8 + 20) % 2 ? void (s.l -= 0.16) : undefined) });
  }
  tail(p, q, B);

  // ================================================================ Treffer
  if (q.spray > 0) spray(p, C, at(C, waist, v(q.spray > 0.45 ? 2.6 : -2.6, 10.6, 7.4)), q.spray, 17);
  if (q.hurt > 0) p.wounds.push({ at: at(C, waist, v(-1.4, 10, 7.4)), r: q.hurt }, { at: at(C, waist, v(3, 5, 6.8)), r: q.hurt * 0.6 });
  return p;
}

/**
 * Das Papier ist fällig: Unter ihm geht der Boden auf, zwei Klauen kommen heraus und holen ihn. q.shells = Bilder danach. Zurück bleibt der Helm.
 */
function abyss(p: Puppet, q: Pose, F: Coat): void {
  const t = q.shells;
  const r = (t < 13 ? 21 * Math.min(1, t / 3) : Math.max(0, 21 * (1 - (t - 13) / 5))) * K;
  if (r > 1)
    p.ball(ID, [0, 0.4, 0], [0, 0, 0], [r, 0.8, r * 0.8], COAL, {
      group: 120,
      clip: (x, _y, z) => Math.hypot(x, z * 1.25) < r * (0.82 + 0.18 * Math.sin(Math.atan2(x, z) * 7)),
      tex: (s) => {
        const d = Math.hypot(s.x, s.z * 1.25) / r;
        const w = noise(Math.floor(s.x * 0.5 + 40), Math.floor(s.z * 0.6 + t * 1.7 + 40));
        return d > 0.8 ? 0x0a0608 : d > 0.66 ? COAL[0] : w > 0.7 ? COAL[3] : w > 0.4 ? COAL[2] : COAL[1];
      },
    });
  else p.ball(ID, [0, 0.4, 0], [0, 0, 0], v(15, 0.5, 11), IRON, { group: 120, clip: (x, _y, z) => noise(Math.floor(x * 0.5 + 40), Math.floor(z * 0.6 + 40)) > 0.35, tex: () => 0x0b090b });
  // ---- die Klauen: sie schießen heraus, packen zu und ziehen
  const up = t < 1 ? 0 : t < 3 ? (t - 1) / 2 : Math.max(-0.2, 1 - Math.max(0, t - 4.5) / 6);
  if (up > 0.02)
    for (const s of [1, -1]) {
      // (die eine packt ihn um den Leib, die andere am Schenkel)
      const top = s > 0 ? 31 : 20;
      const a: V3 = [s * 10 * K, -6, (s > 0 ? 9 : -5) * K],
        e: V3 = [s * (s > 0 ? 21 : 19) * K, (4 + (top - 9) * up) * K, (s > 0 ? 7 : 2) * K],
        o: V3 = [s * (s > 0 ? 8 : 9.4) * K, (-4 + top * up) * K, (s > 0 ? 8 : 6) * K];
      p.limb(a, e, 4.2 * K, 2.7 * K, [0, 0, 1], TALON, { group: 121, tex: (u) => void (Math.sin(u.y * 0.9 + u.x) > 0.5 ? (u.l -= 0.2) : 0) });
      p.limb(e, o, 2.8 * K, 2.4 * K, [0, 0, 1], TALON, { group: 121, tex: (u) => void (Math.sin(u.y * 0.9 + u.x) > 0.5 ? (u.l -= 0.2) : 0) });
      p.limb(e, add(e, v(s * 3.6, 4.4, -1)), 1.6 * K, 0.3, [0, 0, 1], HORN, { group: 121 });
      p.ball(ID, o, [0, 0, 0], v(3.4, 3.4, 3), TALON, { group: 122 });
      for (let i = 0; i < 4; i++) {
        const b = add(o, v(-s * (2.4 + 0.6 * i), 3 - i * 2.2, 3.4)),
          c = add(b, v(-s * 4.4, -0.6 - 0.5 * i, 0.6));
        p.limb(o, b, 1.5 * K, 1.3 * K, [0, 0, 1], TALON, { group: 122 });
        p.limb(b, c, 1.2 * K, 0.3, [0, 0, 1], HORN, { group: 123, tex: (u) => void (u.l += 0.16) });
      }
    }
  // ---- der Helm bleibt oben, kippelt und liegt still
  if (t > 8) {
    const f = toss([3 * K, 30 * K, 6 * K], [1.6, 5, 2.2], 5 * K, t - 8);
    const rock = f.k < 1 ? 0 : 20 * Math.sin((t - 8) * 1.4) * Math.exp(-(t - 14) * 0.4);
    const M = f.k < 1 ? rot(30, -60 * f.k, 40 * f.k * 3) : rot(30, -10, 118 + rock);
    const q2 = { ...q, wind: [0, 0, 0] as V3 };
    const o = add(f.at, turn(M, h(0, -11, 0)));
    if (q.stowed & TWIN) lobster(p, M, o, q2, F);
    else morion(p, M, o, q2, F);
  }
}

/** Zwölf Ladungen auf einmal: Er fliegt in Stücken. q.shells = Bilder danach */
function pieces(p: Puppet, q: Pose, F: Coat): void {
  const t = q.shells;
  const w: Pose = pose({ off: 1, lr: [LOST, 0, 0], stowed: (q.stowed & TWIN) | FREED, gm: 2, al: 0, ar: 0, hl: [18, 40, 2], hd: [-18, 40, 2], fl: [4.8, 4, 1], fr: [-4.8, 4, 1], wave: t * 0.13 });
  const B = bones(w, BUILD);
  const { C, waist, N, neck, H, hip } = B;
  // [Stück, Drehpunkt, wohin es fliegt, wie dick es ist, wie es am Ende liegt, wie schnell es sich dreht]
  const bits: [(e: Puppet) => void, V3, V3, number, V3, V3][] = [
    [(e) => trunk(e, w, B, F, 1, true), at(C, waist, v(0, 8, 0)), [-1.4, 5.2, -2.4], 7.4 * K, [30, -88, 0], [20, -60, 14]],
    [(e) => head(e, N, neck, { ...w, stowed: w.stowed | BARE }, F), at(N, neck, h(0, 5, 0)), [3.4, 9.5, 1.6], 5 * K, [40, 20, 80], [30, 40, 50]],
    [(e) => (q.stowed & TWIN ? lobster(e, N, neck, w, F) : morion(e, N, neck, w, F)), at(N, neck, h(0, 10, 0)), [-3.6, 12, 0.6], 5 * K, [-30, 6, 116], [-30, 34, 60]],
    [(e) => arms(e, w, B, F, 1), B.arms[0].e, [6.4, 7, 1.4], 3.4 * K, [20, 0, -88], [40, 30, -60]],
    [(e) => arms(e, w, B, F, -1), B.arms[1].e, [-6.8, 6, 2.6], 3 * K, [-60, 0, 86], [-40, 50, 40]],
    [(e) => legs(e, w, B, F, 1), B.legs[0].k, [3.6, 5, 3.4], 4 * K, [10, 86, 20], [10, 60, 20]],
    [(e) => legs(e, w, B, F, -1), B.legs[1].k, [-3.4, 6.4, 3], 4.4 * K, [-50, -84, 0], [-20, -50, 30]],
    [(e) => (musket(e, ID, [0, 0, 0], 0, 0, false), e.clear((o) => o[2] > 7 * K)), [0, 0, -4 * K], [7.6, 9, -1.4], 1.8 * K, [60, 0, 90], [50, 70, 20]],
    [(e) => (musket(e, ID, [0, 0, 0], 0, 0, false), e.clear((o) => o[2] <= 7 * K)), [0, 0, 20 * K], [-5.4, 11, -2.4], 1.8 * K, [-40, 0, 80], [-60, 40, 30]],
    [(e) => basket(e, ID, [0, 0, 0]), [0, 7 * K, 0], [1.4, 8, -5.4], 7 * K, [0, 0, 96], [10, -50, 30]],
  ];
  void H;
  for (const [make, pivot, vel, r, rest, spin] of bits) {
    const e = new Puppet();
    make(e);
    const from: V3 = pivot[1] < 10 * K ? [vel[0] * 1.5, 38 * K, vel[2]] : pivot;
    const f = toss(from, vel, r, t);
    const M = f.k < 1 ? rot(spin[0] * t, spin[1] * t, spin[2] * t) : rot(...rest);
    p.carry(e, M, pivot, f.at);
    if (t < 1.4 || r < 4 * K) continue;
    p.wounds.push({ at: add(f.at, [0, 2, 3]), r: 2.6 });
  }
  shatter(p, [0, 42 * K, -10], t);
  // ---- die Apostel gehen einer nach dem anderen hoch
  for (let i = 0; i < 12; i++) {
    const u = t - i * 0.55;
    if (u < 0 || u > 2.2) continue;
    const a = i * 2.4,
      o: V3 = [Math.cos(a) * (8 + 3 * i) * K, (44 + 20 * noise(i, 71) - 2 * i) * K, Math.sin(a) * (6 + 2 * i) * K];
    const l = (3 + 7 * Math.sin((u / 2.2) * Math.PI)) * K;
    for (let k = 0; k < 6; k++) {
      const b = (k / 6) * TAU + i;
      p.limb(o, add(o, [Math.cos(b) * l, Math.sin(b) * l, 3]), 2.2 * K * (1 - u / 3), 0.4, [0, 0, 1], FLASH, { group: 130 + i, tex: (s) => FLASH[Math.max(0, Math.min(3, 3 - Math.floor(s.t * 2.4 + u)))] });
    }
  }
  if (t < 3) p.blood = GORE;
  spray(p, ID, [0, 36 * K, 4], Math.min(1.6, 0.3 + t * 0.22), t < 6 ? 26 : 0);
  void hip;
}

/** Der Schwanz ist ihm auch gewachsen */
function tail(p: Puppet, q: Pose, B: Bones): void {
  let a = at(B.H, B.hip, v(0, -0.6, -4.6)),
    d = turn(B.H, norm([0, -0.7, -0.8]));
  for (let i = 0; i < 6; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.8);
    d = norm(add(d, add(turn(B.H, [0.42 * u, i < 2 ? -0.5 : 0.5, i < 3 ? -0.25 : 0.06]), mul(q.wind, 0.12))));
    const b = low(add(a, mul(d, 4 * K)), 1.1);
    p.limb(a, b, (1.5 - i * 0.14) * K, (1.36 - i * 0.14) * K, [0, 0, -1], DEAD, { group: 109, tex: (s) => (Math.floor(s.y * 0.8 + 20) % 2 ? void (s.l -= 0.12) : undefined) });
    a = b;
  }
  const w = norm(cross(d, [0.2, 0.1, 1]));
  p.limb(a, add(a, mul(d, 4.4 * K)), 2 * K, 0.3, [0, 0, 1], HORN, { group: 109 });
  for (const s of [1, -1]) p.limb(add(a, mul(d, 0.6)), add(a, add(mul(w, s * 2.8 * K), mul(d, -1.2 * K))), 1.2 * K, 0.3, [0, 0, 1], HORN, { group: 109 });
}

// ---------------------------------------------------------------- Bewegungen

const stance = (...o: Part[]): Pose => pose({ lr: [0, 0.2, 0.5], el: [1, -0.8, -0.3], er: [-1, -0.7, -0.4] }, ...o);

/** Auf Wache: die Muskete geschultert, den Lauf nach hinten oben */
const SHOULDERED: Part = { gp: [-9, 5.4, 9], gr: [-4, -114, 4], al: 0, hm: 1, el: [1, -0.4, -0.6], er: [-1, -0.7, -0.1] };
const guard = (f: number): Pose => {
  const b = [0, 0.6, 1, 0.45, 0.2, 0.3][f];
  const look = f === 4 ? 46 : 0;
  // 4: er sieht nach den beiden auf seinem Rücken, 5: er bläst die Lunte an
  const o: Part = f === 5 ? { hl: [3.4, 17, 11], el: [1, -0.6, 0.3], nr: [6, 8, 0], lr: [0, 0.2, 1] } : f === 4 ? { hl: [10, -2, -2], lr: [0, 1, 0.4] } : { hl: [9.6, 1.4 + b * 0.5, 4.6] };
  return stance(
    SHOULDERED,
    {
      hip: [1.4, 27.6 + b * 0.25, 0],
      hr: [-10, -1, 5],
      cr: [4 + look * 0.3, 6 - b * 2.6, -7],
      nr: [6 + look, 3 - b * 2, 3],
      fl: [6.4, 4, 3],
      fr: [-5, 4, -1.6],
      tl: [22, 0, 0],
      tr: [-24, 0, 0],
      gp: [-9, 5.4 + b * 0.6, 9],
      gr: [-4, -114 + b * 3, 4],
      wind: [0.1 * b, 0, -0.1 - 0.05 * b],
      wave: f * 0.17,
    },
    o,
  );
};

const stroll = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return stance(SHOULDERED, {
    hip: [1.2 * w, 27.2 - 0.9 * c, 0],
    hr: [-8 * s, 3, 4 * w],
    cr: [11 * s, 7, -6 * w],
    nr: [-4 * s, -4, 3 * w],
    fl: [4.2, L[1], L[0]],
    fr: [-4.2, R[1], R[0]],
    tl: [14, L[2], 0],
    tr: [-14, R[2], 0],
    gp: [-9, 5.4 + 0.6 * c, 9],
    gr: [-4, -114 + 3 * c, 4],
    hl: [11.6, 0 + 1.4 * Math.max(0, -s), 2.4 - 8 * s],
    lr: [0, 0.3, 0.5],
    wind: [0.14 * s, 0, -0.42],
    wave: ph,
  });
};

const charge = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stance({
    hip: [0.8 * w, 26.2 - 1.9 * c, 0],
    hr: [-12 * s, 14, 4 * w],
    cr: [20 * s, 15 - 3 * c, -4 * w],
    nr: [-9 * s, -24 + 2 * c, 0],
    fl: [3.4, L[1], L[0]],
    fr: [-3.4, R[1], R[0]],
    tl: [8, L[2], 0],
    tr: [-8, R[2], 0],
    gp: [-6 + 0.8 * s, 4.4 + 1.1 * c, 8.6],
    gr: [58, -26 + 6 * c, 0],
    el: [1, -0.5, -0.4],
    er: [-1, -0.4, -0.9],
    lr: [0, 0.6, 0.6],
    slide: 0.2,
    wind: [0.12 * s, 0.3, -1.3],
    wave: ph * 2,
  });
};

/** Im Gefecht: geduckt, die Muskete im Anschlag. low = 1: die Mündung gesenkt */
const combat = (low: number, o: Part = {}): Pose =>
  stance(
    {
      hip: [-0.6, 25.4, -1],
      hr: [-24, 5, 0],
      cr: [-9, 13, 2],
      nr: [27, -11, 9],
      fl: [5, 4, 7],
      fr: [-6, 4, -6.6],
      tl: [6, 0, 0],
      tr: [-42, 0, 0],
      kl: [0.35, 0, 1],
      kr: [-0.55, 0, 1],
      gm: 1,
      gp: [-6.4 + low * 0.4, 12.4 - low * 4.4, 9],
      gr: [low * 7, low * 16, 0],
      el: [0.6, -1, 0.1],
      er: [-1, -0.45, -0.3],
      wind: [0, 0, -0.2],
      lr: [0, 0.4, 0.6],
    },
    o,
  );

/**
 * Er wechselt die Stellung: Der Leib geht dorthin, wohin er läuft, Kopf und Mündung bleiben bei dem, den er meint. s = 1: der steht links von
 * ihm, s = -1: rechts.
 */
const flank = (ph: number, s: 1 | -1): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const u = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stance({
    hip: [0.8 * w, 25.2 - 1.6 * c, 0],
    hr: [s * 10 - 8 * u, 9, 4 * w],
    cr: [s * 26 + 10 * u, 10 - 2 * c, -4 * w],
    nr: [s * 46 - 5 * u, -12 + 2 * c, s * 5],
    fl: [3.4, L[1] * 0.9 + 0.4, L[0] * 0.86],
    fr: [-3.4, R[1] * 0.9 + 0.4, R[0] * 0.86],
    tl: [8, L[2], 0],
    tr: [-8, R[2], 0],
    gm: 1,
    gp: s > 0 ? [-5 + u, 6 + c, 8.6] : [-3 + u, 5 + c, 9.6],
    gr: s > 0 ? [64 + 5 * u, 6 + 4 * c, 0] : [-34 + 5 * u, 12 + 4 * c, 0],
    el: s > 0 ? [0.8, -0.8, 0.1] : [1, -0.4, 0.2],
    er: s > 0 ? [-1, -0.4, -0.3] : [-0.9, -0.2, -0.7],
    lr: [0, 0.6, 0.6],
    wind: [0.1 * u, 0.25, -1.05],
    wave: ph * 2,
  });
};

/** Zu nah: Er nimmt die Beine in die Hand, hält den Helm fest und sieht sich um. Hinten hüpft die Flasche */
const flee = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const u = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stance({
    hip: [0.9 * w, 25.6 - 2.3 * c, 0],
    hr: [-10 * u, 12, 5 * w],
    cr: [-14 + 10 * u, 16 - 3 * c, -5 * w],
    nr: [-62 - 5 * u, -8 + 3 * c, -6],
    fl: [3.4, L[1] * 1.1, L[0]],
    fr: [-3.4, R[1] * 1.1, R[0]],
    tl: [8, L[2], 0],
    tr: [-8, R[2], 0],
    al: 0,
    hl: [6, 60 - 2.3 * c, 6],
    el: [1, 0.2, 0.2],
    gp: [-10 - u, 2.4 + c, 3 - 4 * u],
    gr: [10, 24 + 8 * c, 0],
    er: [-1, -0.3, -0.7],
    slide: 0.55,
    lr: [0, 1, 0.5],
    wind: [0.1 * u, 0.3, -1.4],
    wave: ph * 2,
  });
};

// ---- Er pflanzt die Gabel auf, legt die Muskete hinein, bläst die Lunte an – und zielt
const FOOT: V3 = [-6, 2, 40];
const upright: Part = { hip: [-0.4, 27.4, -1.6], hr: [-22, 2, 0], cr: [-6, 6, 2], nr: [22, -2, 8], fl: [5.4, 4, 8], fr: [-6, 4, -7], tl: [4, 0, 0], tr: [-44, 0, 0] };
const AIMED = combat(0, { ...upright, gp: [-6.2, 13, 9], gr: [0, 0, 0], cr: [-6, 9, 2], nr: [25, -4, 12], lp: FOOT, lr: [PLANTED, 0.8, 1], wave: 0 });
const AIM: Pose[] = [
  combat(0.5, { hip: [0, 26.4, -1], hr: [-10, 2, 0], cr: [8, 2, -4], nr: [-2, -6, 0], al: 0, gm: 0, gp: [-9, 3, 9], gr: [14, -58, 0], hl: [-3, 57, -7], el: [0.6, 0.7, 0.3], lr: [0, 0.5, 0.5] }),
  combat(0.5, { ...upright, hip: [0.4, 25.8, 0], cr: [-8, 12, 0], nr: [14, 6, 0], al: 0, gm: 0, gp: [-9, 3, 9], gr: [12, -48, 0], hl: [2, 33, 26], el: [0.8, -0.6, 0.4], lp: [-1, 2, 34], lr: [HELD, 0.5, 0.5], wave: 0.2 }),
  combat(0.1, { ...upright, gp: [-6.6, 10.4, 9.4], gr: [2, -4, 0], cr: [-6, 8, 0], nr: [22, 6, 4], lp: FOOT, lr: [PLANTED, 0.6, 0.5], wave: 0.35 }),
  combat(0.1, { ...upright, gp: [-6.4, 11.4, 9.2], gr: [1, -1, 0], cr: [-6, 13, -2], nr: [2, 13, 16], slide: 0.3, lp: FOOT, lr: [PLANTED, 0.7, 1.1], wave: 0.5 }),
  AIMED,
  pose(AIMED, { hip: [-0.4, 27.1, -1.2], cr: [-6, 10, 2], nr: [25, -5, 13], lr: [PLANTED, 1, 1.2], wave: 0.25 }),
];
const RECOIL: Part = { hip: [-0.8, 27, -3.6], hr: [-28, -3, 2], cr: [-12, -3, 3], nr: [30, 2, 10], gp: [-6.4, 14.6, 5.4], gr: [-3, -15, 0], slide: 0.3, wind: [0, 0.4, 0.6], lr: [PLANTED, 1, 1.2] };
/** Erst brennt die Pfanne, dann schlägt der Drache zu; durch den Rauch sieht er nach, ob es gereicht hat – und lacht */
const FIRED: Pose[] = [
  pose(AIMED, { fire: 4, nr: [26, -2, 14] }),
  pose(AIMED, { ...RECOIL, fire: 1, wave: 0.1 }),
  pose(AIMED, { ...RECOIL, gp: [-6.6, 15.2, 4.6], gr: [-4, -20, 0], fire: 2, wave: 0.2 }),
  pose(AIMED, { ...RECOIL, gr: [-3, -12, 0], fire: 3, wave: 0.3 }),
  pose(AIMED, { ...RECOIL, gp: [-6.4, 13, 7], gr: [-1, -5, 0], cr: [-10, 4, 2], wave: 0.45 }),
  combat(0.3, { ...upright, gp: [-6.4, 9, 9], gr: [4, 6, 0], cr: [2, 2, -2], nr: [0, -12, -8], slide: 0.9, lp: FOOT, lr: [PLANTED, 0.8, 0.4], wave: 0.6 }),
  combat(0.3, { ...upright, hip: [-0.4, 26.8, -1.6], gp: [-6.4, 8, 9], gr: [4, 7, 0], cr: [2, 8, -2], nr: [0, -4, -8], slide: 0.6, lp: FOOT, lr: [PLANTED, 0.8, 0.4], wave: 0.8 }),
];

// ---- Laden: Kolben auf den Boden, Apostel aufbeißen, Pulver hinein, die Kugel ausspucken (die hat er im Mund), feststoßen, Lunte anblasen
const upended = (o: Part): Pose =>
  stance({ hip: [-1, 26.8, -2], hr: [-6, 3, 0], cr: [8, 8, -4], nr: [10, 6, 0], fl: [6, 4, 4], fr: [-5.6, 4, -4], tl: [20, 0, 0], tr: [-30, 0, 0], gm: 2, gp: [11, 15, 12], gr: [-100, -86, 0], ar: 0, hd: [-8, 34, 10], el: [1, -0.6, -0.1], er: [-1, -0.6, 0], lr: [0, 0.3, 0.3] }, o);
const LOAD: Pose[] = [
  upended({ hip: [-1, 25.4, -2], cr: [6, 16, -2], nr: [10, 12, 0], hd: [-10, 30, 11], wave: 0 }),
  upended({ nr: [-12, 24, 0], hd: [-3.4, 37, 11.4], wave: 0.12 }),
  upended({ cr: [4, 4, 0], nr: [-8, -6, -8], hd: [-1.8, 50, 11.5], er: [-1, -0.3, 0.2], shells: CHARGE, slide: 0.6, wave: 0.24 }),
  upended({ cr: [8, 10, -6], nr: [22, 8, 0], hd: [6.4, 53, 12.6], er: [-0.9, 0.2, 0.3], shells: POUR, slide: 0.2, wave: 0.36 }),
  upended({ cr: [10, 14, -8], nr: [32, 8, -6], hd: [-5, 38, 14], shells: BALL, slide: 0.8, wave: 0.48 }),
  upended({ cr: [10, 14, -4], nr: [20, 14, 0], hd: [8.4, 33, 14.4], wave: 0.6 }),
  upended({ hip: [-1, 27.4, -2], cr: [8, -2, -8], nr: [14, -14, 0], hd: [11.6, 63, 11.4], er: [-0.9, 0.3, 0.2], shells: ROD, slide: 0.3, wave: 0.7 }),
  upended({ hip: [-1, 25.6, -2], cr: [8, 14, -2], nr: [16, 10, 0], hd: [11.4, 50.5, 12], er: [-1, 0, 0.2], shells: ROD, wave: 0.8 }),
  upended({ hip: [-1, 27.2, -2], cr: [8, 0, -7], nr: [14, -12, 0], hd: [11.6, 61.5, 11.4], er: [-0.9, 0.3, 0.2], shells: ROD, slide: 0.3, wave: 0.9 }),
  upended({ hip: [-1, 24.6, -2], cr: [8, 18, -1], nr: [16, 12, 0], hd: [11.4, 50, 12], er: [-1, 0, 0.2], shells: ROD, slide: 0.5, wave: 1 }),
  upended({ cr: [8, 12, -4], nr: [18, 12, 0], hd: [9, 36, 14], wave: 1.1 }),
  combat(0.9, { hip: [-0.4, 25.8, -1], hr: [-14, 4, 0], cr: [0, 12, 0], nr: [16, 0, 4], gm: 0, gp: [-6, 5, 9], gr: [46, -24, 0], lr: [0, 0.4, 0.4], wave: 1.2 }),
  combat(0.9, { hip: [-0.4, 26.2, -1], hr: [-14, 2, 0], cr: [0, 10, 0], nr: [8, 18, 0], gm: 0, gp: [-7, 4, 9], gr: [34, -30, 0], al: 0, hl: [-2, 45.5, 17], el: [0.9, -0.5, 0.4], slide: 0.25, lr: [0, 0.5, 1.2], wave: 1.35 }),
  combat(0.8, { wave: 1.5 }),
];

// ---- Aus der Nähe: Er packt die Muskete am Lauf und schwingt sie als Keule
/** hand = wo er sie hält (Raum der Figur, vor dem Maßstab), yaw, pitch = wohin die Mündung zeigt; der Kolben ist am anderen Ende */
const club = (hand: V3, yaw: number, pitch: number, o: Part): Pose => {
  const d = turn(rot(yaw, pitch, 0), [0, 0, 1]);
  const g = sub(hand, mul(d, 20));
  return stance({ gm: 2, gp: g, gr: [yaw, pitch, 0], al: 0, ar: 0, hl: add(g, mul(d, 24)), hd: add(g, mul(d, 16.5)), el: [0.8, -0.5, 0.1], er: [-0.8, -0.5, 0.1], slide: 0.8, lr: [0, 1, 0.3] }, o);
};
const HOIST: Pose[] = [
  club([1, 34, 15], 62, 14, { hip: [0, 25.6, -1], hr: [-14, 6, 0], cr: [-10, 8, 0], nr: [22, -8, 0], slide: 0.3 }),
  club([-6, 46, 9], 50, 58, { hip: [-0.4, 26.2, -2], hr: [-22, 0, 4], cr: [-18, 0, 5], nr: [36, -4, 0], fl: [5, 4, 6], fr: [-5, 4, -5], tr: [-36, 0, 0], wave: 0.2 }),
  club([-4, 59, -1], 24, 62, { hip: [0, 27.4, -3], hr: [-18, -6, 3], cr: [-12, -10, 3], nr: [28, 6, 0], fl: [5, 5.4, 8], fr: [-5, 4, -5], tl: [6, -10, 0], tr: [-36, 0, 0], wind: [0, -0.2, 0.5], wave: 0.4 }),
  club([-3, 61, -4], 16, 48, { hip: [0, 27.8, -4], hr: [-16, -9, 2], cr: [-10, -14, 2], nr: [24, 12, 0], fl: [5, 6.6, 9], fr: [-5, 4, -5], tl: [6, -16, 0], tr: [-36, 0, 0], slide: 1, wave: 0.6 }),
  club([-3, 61.4, -4.6], 15, 45, { hip: [0, 28, -4.2], hr: [-16, -10, 2], cr: [-10, -15, 2], nr: [24, 13, 0], fl: [5, 7, 9], fr: [-5, 4, -5], tl: [6, -18, 0], tr: [-36, 0, 0], slide: 1, wave: 0.85 }),
];
const SMASH1 = club([0, 53, 15], 6, 122, { hip: [0, 26, 1.6], hr: [0, 9, 0], cr: [2, 10, 0], nr: [0, -14, 0], fl: [5, 4, 11], fr: [-5, 4.8, -8], tr: [-26, 18, 0], slide: 1, wind: [0, 0.6, -0.7], wave: 0.1 });
const SMASH2 = club([0, 35, 22], 2, 186, { hip: [0, 23.6, 3.4], hr: [6, 18, 0], cr: [6, 24, 0], nr: [-6, -30, 0], fl: [5, 4, 13], fr: [-5, 6, -9], tr: [-24, 30, 0], slide: 1, wind: [0, 1, -0.5], wave: 0.3 });
const SMASH3 = club([0, 25, 19], 2, 206, { hip: [0, 21.6, 3.8], hr: [8, 24, 0], cr: [6, 34, 0], nr: [-6, -44, 0], fl: [5, 4, 13.4], fr: [-5.4, 6.4, -9], tr: [-24, 34, 0], slide: 0.9, wind: [0, 0.6, 0], wave: 0.5 });
const CLUBBED: Pose[] = [pose(SMASH1, { trail: HOIST[4] }), pose(SMASH2, { trail: SMASH1 }), pose(SMASH3, { trail: SMASH2 }), pose(SMASH3, { hip: [0, 22, 3.6], slide: 0.6, wave: 0.7 }), club([-2, 32, 17], 30, 150, { hip: [0, 24, 1.6], hr: [-6, 12, 0], cr: [-4, 20, 0], nr: [12, -16, 0], fl: [5, 4, 10], fr: [-5.4, 4.6, -8], slide: 0.3, wave: 0.85 }), club([0, 34, 16], 60, 30, { hip: [-0.4, 25, 0], hr: [-14, 7, 0], cr: [-10, 10, 0], nr: [22, -8, 0], slide: 0.2, wave: 1 })];

// ---- ... oder er tritt zu, mit dem Fuß, der keiner mehr ist
const kicking: Part = { gm: 0, gp: [-7, 4, 9], gr: [44, -36, 0], slide: 0.5 };
const KICKS: Pose[] = [
  stance(kicking, { hip: [-1.6, 27, -2.4], hr: [-16, -4, 5], cr: [2, 4, -4], nr: [10, 0, 0], fl: [5, 20, 7], fr: [-4.4, 4, -2], tl: [8, 24, 0], tr: [-34, 0, 0], wave: 0.1 }),
  stance(kicking, { hip: [-2.2, 27.4, -4.4], hr: [-14, -16, 8], cr: [2, 2, -6], nr: [10, 8, 0], fl: [5.4, 31, 11], fr: [-4.4, 4, -3], tl: [6, 6, 0], tr: [-40, 0, 0], slide: 0.7, wave: 0.3 }),
];
const BOOTED = stance(kicking, { hip: [-1.4, 27, 0.6], hr: [-10, -24, 8], cr: [2, 0, -4], nr: [6, 14, 0], fl: [3.4, 37, 29], fr: [-4.4, 4, -3], tl: [0, -78, 0], tr: [-44, 0, 0], slide: 1, wind: [0, 0.2, -0.8], wave: 0.5, solo: KICK });
const KICKED: Pose[] = [pose(BOOTED, { trail: KICKS[1] }), pose(BOOTED, { hip: [-1.4, 26.8, 1.2], fl: [3.4, 35, 30], wave: 0.7, solo: 0 }), stance(kicking, { hip: [-1, 26.6, 0], hr: [-12, 0, 4], fl: [4.6, 16, 14], fr: [-4.6, 4, -4], tl: [4, 4, 0], tr: [-36, 0, 0], cr: [2, 8, -2], nr: [8, -8, 0], wave: 0.85 }), combat(0.9, { wave: 1 })];

/** Er hat ihn: Er reckt die Muskete hoch und lacht sich schief */
const cheer = (ph: number): Pose => {
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * 2 * TAU);
  return stance({
    hip: [0.6 * s, 27 + 0.8 * c, -1],
    hr: [-8, -4, 4 * s],
    cr: [-4, -8 - 3 * c, -5 * s],
    nr: [6, -18 - 6 * c, -4 * s],
    fl: [5.6, 4, 4],
    fr: [-5.6, 4, -3],
    tl: [22, 0, 0],
    tr: [-26, 0, 0],
    gm: 2,
    gp: [-14, 55 + 2 * c, 3],
    gr: [-60 - 6 * s, -40 + 4 * c, 0],
    al: 0,
    hl: [9 + s, 29, 9],
    el: [1, -0.3, 0],
    er: [-1, 0.1, -0.2],
    slide: 0.75 + 0.25 * c,
    lr: [0, 1, 0.5],
    wave: ph * 2,
  });
};

// ---- Treffer: rechte Schulter, linke Schulter, Bauch
const RIGHT = combat(0.8, { hip: [0.6, 25.6, -3.6], hr: [-46, -8, 6], cr: [-28, -10, 9], nr: [36, 12, 14], gp: [-6, 8, 7], gr: [-30, -12, 0], slide: 0.7, lr: [0, 1, 0.4], wind: [0.3, 0.5, 0.9], wave: 0.2 });
const LEFT = combat(0.8, { hip: [-0.8, 25.6, -3.4], hr: [8, -8, -6], cr: [32, -11, -10], nr: [-22, 12, -16], gp: [-4, 7, 9], gr: [46, 14, 0], slide: 0.7, lr: [0, 1, 0.4], wind: [-0.4, 0.5, 0.8], wave: 0.6 });
const GUT = combat(0.8, { hip: [0, 23.6, -4.8], hr: [-14, 14, 0], cr: [-4, 30, 0], nr: [14, 4, 0], gp: [-6, 5, 8], gr: [22, 34, 0], slide: 0.9, lr: [0, 1, 0.4], wind: [0, 0.9, 0.5], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
const GONE: Part = { ...LIMP, slide: 0.6, el: [1, -0.4, -0.4], er: [-1, -0.4, -0.4], lr: [0, 1, 0] };
/** Rücklings: Er kracht auf seine eigene Flasche */
const BACKWARD: Key[] = [
  [0, pose(RIGHT, { spray: 0.4, hurt: 2.6, ar: 0.6, hd: [-12, 48, 4] })],
  [1, stance({ hip: [0, 25.4, -7], hr: [-12, -28, 4], cr: [-6, -20, 4], nr: [0, 24, 8], fl: [4.8, 6, 4], fr: [-4.8, 4, -8], tl: [10, -28, 0], tr: [-22, 8, 0], ...GONE, gp: [-10, 47, 9], gr: [-30, -48, 30], hl: [16, 53, 5], hd: [-18, 47, -2], hurt: 3.4, spray: 0.8, wind: [0.2, 0.8, 1.2], wave: 0.1 })],
  [2.2, stance({ hip: [0, 19, -13], hr: [-10, -52, 3], cr: [0, -12, 0], nr: [0, 26, 10], fl: [5.4, 13, 4], fr: [-5, 6, 0], tl: [14, -58, 0], tr: [-20, -26, 0], ...GONE, gp: [-19, 47, 6], gr: [-80, -20, 100], hl: [17, 48, -12], hd: [-19, 40, -18], hurt: 4, spray: 1.3, wind: [0.1, 1.4, 0.6], wave: 0.4 })],
  [3.4, stance({ hip: [0, 9, -15], hr: [-10, -76, 0], cr: [0, -4, 0], nr: [0, 20, 0], fl: [6.4, 17, 6], fr: [-5.6, 12, 6], tl: [14, -78, 0], tr: [-20, -70, 0], ...GONE, gp: [-28, 24, 2], gr: [-130, 10, 160], hl: [19, 16, -26], hd: [-20, 13, -28], hurt: 4.4, wind: [0, 1.2, -0.4], wave: 0.7 })],
  [4.6, stance({ hip: [0, 7.4, -15], hr: [-10, -82, 0], cr: [0, 8, 0], nr: [0, 20, 0], fl: [7.4, 8, 8], fr: [-7.4, 5.4, 5], tl: [24, -80, 0], tr: [-34, -76, 0], ...GONE, gp: [-33, 5, 2], gr: [-150, 0, 130], hl: [20, 6, -25], hd: [-19, 5, -32], hurt: 4.8, wind: [0.4, 0.1, -0.6], wave: 0.8 })],
  [6.4, stance({ hip: [0, 6, -15], hr: [-10, -88, 0], cr: [0, 2, 0], nr: [30, 6, 0], fl: [9, 3.4, 9], fr: [-8, 4, -1], tl: [40, -82, 0], tr: [-44, -60, 0], kl: [0.7, 0, 0.6], kr: [-0.5, 0, 1], ...GONE, slide: 0.9, gp: [-33, 1.8, 2], gr: [-155, 0, 90], hl: [20, 2.4, -24], hd: [-15, 2.4, -39], hurt: 5.2, wind: [0.3, -0.2, -0.2], wave: 0.9 })],
];
/** Er sinkt auf die Knie und hält sich an der Muskete fest wie an einem Stock. Hinten knallt der Korken – und dann kippt er aufs Gesicht */
const kneel: Part = { fl: [5, 3, -13], fr: [-5.2, 3, -14], tl: [8, 88, 0], tr: [-10, 88, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1] };
const staff: Part = { gm: 2, gp: [1, 15, 17], gr: [-90, -86, 0], hl: [1.4, 37, 16.4], hd: [0.6, 32, 16.4], hm: 0 };
const KNEELING: Key[] = [
  [0, pose(GUT, { spray: 0.4, hurt: 2.8 })],
  [1.4, stance({ hip: [0, 19, -4], hr: [-4, 8, 0], cr: [-4, 26, 2], nr: [8, 10, 0], fl: [5, 4, 0], fr: [-5.2, 4, -9], tr: [-14, 40, 0], ...GONE, ...staff, gp: [0, 17, 18], hurt: 3.4, spray: 1, wind: [0, 0.5, 0.3], wave: 0.2 })],
  [2.6, stance({ hip: [0, 15.4, -4], hr: [0, 6, 0], cr: [0, 22, 0], nr: [0, 8, 4], ...kneel, ...GONE, ...staff, hurt: 4, wave: 0.5 })],
  [4.4, stance({ hip: [0, 15.2, -4], hr: [0, 6, 0], cr: [2, 24, 2], nr: [-2, 26, 6], ...kneel, ...GONE, ...staff, hurt: 4.4, slide: 0.3, wave: 1 })],
  [6.4, stance({ hip: [0, 15, -4], hr: [0, 8, 1], cr: [2, 28, 4], nr: [-2, 34, 10], ...kneel, ...GONE, ...staff, gp: [2, 15, 17.4], gr: [-90, -84, 6], hl: [2, 33, 17], hd: [1, 26, 17], hurt: 4.8, slide: 0.5, wave: 1.4 })],
  [7.6, stance({ hip: [0, 13, -1], hr: [0, 40, 2], cr: [0, 22, 4], nr: [-6, 24, 0], ...kneel, fl: [5, 3, -15], fr: [-5.4, 3, -16], ...GONE, gp: [10, 12, 22], gr: [60, -40, 40], hl: [12, 12, 18], hd: [-12, 12, 20], hurt: 5, wind: [0, 0.7, -0.6], wave: 1.6 })],
  [8.6, stance({ hip: [0, 8.4, 0], hr: [0, 80, 0], cr: [0, 6, 0], nr: [24, -10, 0], fl: [5.4, 3.4, -20], fr: [-5.8, 3.4, -21], tl: [6, 120, 0], tr: [-10, 120, 0], kl: [0.3, 0, 1], kr: [-0.3, 0, 1], ...GONE, gp: [20, 3, 26], gr: [84, -4, 80], hl: [14, 3, 22], hd: [-14, 3, 32], hurt: 5.4, wind: [0.2, 0.5, -0.8], wave: 1.8 })],
  [10, stance({ hip: [0, 6.6, 0], hr: [0, 86, 0], cr: [0, 2, 0], nr: [46, -12, 0], fl: [6.8, 3, -24], fr: [-7.4, 3, -21], tl: [24, 128, 0], tr: [-34, 124, 0], kl: [0.6, 0, 0.8], kr: [-0.9, 0, 0.6], ...GONE, gp: [21, 1.8, 27], gr: [88, 0, 90], hl: [15, 2.4, 16], hd: [-11, 2.4, 41], hurt: 5.6, wind: [0.2, -0.3, 0.3], wave: 1.9 })],
];
/** Es reißt ihn herum, im Drehen geht der Schuss noch los – senkrecht in die Luft */
const SPUN: Key[] = [
  [0, pose(LEFT, { spray: 0.5, hurt: 2.8 })],
  [1.2, stance({ hip: [1, 26.4, -3], hr: [84, 4, -10], cr: [30, -8, -8], nr: [-30, 6, -10], fl: [1.5, 5, -6], fr: [-1, 4, 5], tl: [90, 24, 0], tr: [40, 6, 0], ...GONE, off: 0, lr: [0, 1, 1], gp: [-13, 50, 6], gr: [70, -74, 0], hl: [18, 42, -8], hd: [-13, 51, 6], hurt: 3.6, spray: 1.1, kl: [0, 0, 1], kr: [0, 0, 1], wind: [-1.2, 0.4, 0.4], wave: 0.2 })],
  [2.4, stance({ hip: [0, 23, -5], hr: [170, 14, -12], cr: [22, 10, -6], nr: [-18, 14, -8], fl: [-4, 6, -5], fr: [3, 4, 0], tl: [170, 30, 0], tr: [120, 8, 0], ...GONE, gp: [22, 44, -4], gr: [150, -40, 60], hl: [-18, 38, -2], hd: [15, 42, -8], hurt: 4, kl: [0, 0, 1], kr: [0, 0, 1], wind: [-0.9, 0.6, 0.9], wave: 0.5 })],
  [3.8, stance({ hip: [-2, 14, -6], hr: [206, 48, -8], cr: [12, 16, -4], nr: [-10, 16, 0], fl: [-9, 5, 1], fr: [1, 4, 5], tl: [200, 60, 0], tr: [180, 50, 0], ...GONE, gp: [30, 20, -10], gr: [220, 10, 100], hl: [-17, 19, -22], hd: [15, 20, -18], hurt: 4.4, kl: [0, 0, 1], kr: [0, 0, 1], wind: [-0.3, 1, 0.6], wave: 0.8 })],
  [5, stance({ hip: [-3, 7.4, -7], hr: [214, 82, 0], cr: [0, 4, 0], nr: [30, -10, 0], fl: [-21, 7, 5], fr: [-15, 4, 10], tl: [226, 108, 0], tr: [220, 118, 0], ...GONE, gp: [33, 1.8, -12], gr: [238, 0, 90], hl: [-3, 3, -38], hd: [21, 3, -14], hurt: 5, kl: [0, 0, 1], kr: [0, 0, 1], wind: [-0.2, 0.4, 0.8], wave: 0.9 })],
  [6.8, stance({ hip: [-3, 6.6, -7], hr: [214, 86, 0], cr: [0, 1, 0], nr: [50, -12, 0], fl: [-22, 3, 3], fr: [-14, 3, 13], tl: [250, 122, 0], tr: [200, 126, 0], ...GONE, gp: [33, 1.8, -12], gr: [238, 0, 90], hl: [-6, 2.4, -39], hd: [20, 2.4, -9], hurt: 5.4, kl: [0.9, 0, 0.5], kr: [-0.5, 0, 0.8], wind: [-0.4, -0.3, 0.5], wave: 0.95 })],
];
/** Das Papier ist fällig: Er sieht nach unten, will noch weg – und wird geholt */
const TAKEN: Key[] = [
  [0, pose(GUT, { spray: 0.4, hurt: 2.6 })],
  [1.6, stance({ hip: [0, 26, -1], hr: [-6, 6, 0], cr: [-4, 22, 0], nr: [4, 30, 0], fl: [6, 4, 3], fr: [-6, 4, -3], tl: [20, 0, 0], tr: [-26, 0, 0], ...GONE, gp: [-15, 30, 8], gr: [30, -50, 0], hl: [17, 34, 9], hd: [-15, 34, 9], hurt: 3.2, spray: 1, wave: 0.2 })],
  [3.2, stance({ hip: [0, 27.4, -1], hr: [6, -4, 6], cr: [6, -8, -10], nr: [8, -12, 8], fl: [6, 6, 1], fr: [-6, 3, -1], tl: [14, 10, 0], tr: [-20, 10, 0], ...GONE, slide: 1, gp: [-20, 52, 4], gr: [80, -20, 0], hl: [19, 53, 5], hd: [-19, 52, 4], hurt: 3.6, wave: 0.5 })],
  [5.4, stance({ hip: [0.6, 15, 0], hr: [-8, 2, -6], cr: [-6, -4, 9], nr: [-10, -14, -8], fl: [5, -9, 1], fr: [-5, -10, -1], ...GONE, slide: 1, gp: [-22, 44, 6], gr: [84, -14, 0], hl: [18, 47, 6], hd: [-20, 43, 6], hurt: 4, wind: [0, 0.8, 0], wave: 0.9 })],
  [7.6, stance({ hip: [-0.4, -3, 1], hr: [6, 6, 4], cr: [6, 8, -6], nr: [4, -22, 6], fl: [5, -28, 1], fr: [-5, -28, -1], ...GONE, slide: 1, gp: [-20, 22, 12], gr: [88, 0, 0], hl: [18, 20, 13], hd: [-17, 21, 12], hurt: 4, wind: [0, 1, 0], wave: 1.3 })],
  [9.4, stance({ hip: [0, -20, 1], hr: [-4, 4, -4], cr: [-6, -4, 5], nr: [-4, -26, -6], fl: [5, -46, 1], fr: [-5, -46, -1], ...GONE, slide: 1, gp: [-20, 6, 12], gr: [88, 0, 0], hl: [16, 6, 14], hd: [-15, 15, 14], wind: [0, 1, 0], wave: 1.7 })],
  [12, stance({ hip: [0, -52, 1], hr: [0, 0, 0], cr: [0, 0, 0], nr: [0, -20, 0], fl: [5, -78, 1], fr: [-5, -78, -1], ...GONE, slide: 1, gp: [-18, -16, 12], gr: [88, 0, 0], hl: [12, -20, 10], hd: [-9, -12, 12], wind: [0, 1, 0], wave: 2.2 })],
];

/** Aus Schlüsselhaltungen werden Bilder; ab burst (Bild) ist die Flasche entzwei – und kurz darauf nimmt ihm einer der beiden den Helm ab. flat = er liegt darauf */
function falls(keys: Key[], times: number[], burst: number, flat = false): Pose[] {
  const o = film(keys, [...times, burst]);
  const where = flask(o[o.length - 1]);
  return times.map((t, i) => (t < burst ? o[i] : pose(o[i], { stowed: o[i].stowed | SMASHED | (flat ? FLAT : 0) | (t > burst + 1.4 ? BARE : 0), lp: where, lr: [LOST, t - burst + 0.35, 0] })));
}

/** Der Helm, der davonfliegt: Er überschlägt sich, springt noch einmal auf, dreht sich und liegt still */
const HELMET: Pose[] = [[0, 56, 0, 0], [3, 64, 60, 4], [6, 66, 130, 7], [9, 60, 210, 9], [12, 46, 290, 10], [14, 26, 380, 10], [16, 8, 470, 9], [18, 14, 520, 7], [20, 9, 600, 5], [21, 6, 654, 3], [21, 6, 622, 2], [21, 6, 638, 2]].map(([z, y, a, x], i) => stance({ hip: [x, y, -z], hr: [i * 24, i < 8 ? -20 : -6, a], ...LIMP, solo: 1, wind: [0, i < 6 ? 0.4 : 0, i < 7 ? 0.6 : 0], wave: i * 0.27 }));

/** Jede Bewegung mit beiden Gesichtern */
const twice = (poses: Pose[]): Pose[] => [...poses, ...poses.map((q) => ({ ...q, stowed: q.stowed | TWIN }))];
const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

function moves(): Partial<Record<MoveName, Move>> {
  const still = combat(0.8);
  const all = (poses: Pose[]): Move => ({ dirs: 8, poses: twice(poses) }),
    near = (poses: Pose[]): Move => ({ dirs: 3, poses: twice(poses) }),
    dead = (poses: Pose[]): Move => ({ dirs: 5, poses: twice(poses) });
  return {
    wache: all(upTo(6).map(guard)),
    gehen: all(eight(stroll)),
    rennen: all(eight(charge)),
    // (acht, wenn der Spieler links von ihm steht, acht für rechts)
    seit: all([...eight((ph) => flank(ph, 1)), ...eight((ph) => flank(ph, -1))]),
    flucht: all(eight(flee)),
    bereit: near([still, combat(0.8, { cr: [-9, 11.4, 2], gp: [-5.9, 8.4, 9], wave: 0.25 })]),
    zielen: near(AIM),
    feuer: near(FIRED),
    laden: near(LOAD),
    hoch: near(HOIST),
    hieb: near(CLUBBED),
    quer: near(KICKS),
    schwung: near(KICKED),
    ruf: near(eight(cheer)),
    treffer: all([pose(RIGHT, { spray: 0.5 }), between(RIGHT, still, 0.55), pose(LEFT, { spray: 0.5 }), between(LEFT, still, 0.55), pose(GUT, { spray: 0.5 }), between(GUT, still, 0.5)]),
    todR: dead(falls(BACKWARD, [0, 0.7, 1.4, 2.2, 2.8, 3.4, 4, 4.6, 5.3, 6.4, 7.4, 8.8, 10.4, 12.4], 3.1, true)),
    todK: dead(falls(KNEELING, [0, 0.7, 1.4, 2, 2.6, 3.2, 3.8, 4.4, 5.1, 5.8, 6.4, 7, 7.6, 8.1, 8.6, 9.3, 10], 3)),
    todD: dead(falls(SPUN, [0, 0.6, 1.2, 1.8, 2.4, 3.1, 3.8, 4.4, 5, 5.7, 6.8, 7.9, 9.2, 10.8], 4.2).map((q, i) => (i === 2 || i === 3 ? pose(q, { fire: i - 1 }) : q))),
    todM: dead(falls(TAKEN, [0, 0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.4, 6.2, 7, 7.6, 8.5, 9.4, 10.4, 11.4, 13.4, 14.6, 15.8, 17, 18.4, 20, 22], 3.6).map((q, i) => pose(q, { solo: DAMNED, shells: [0, 0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.4, 6.2, 7, 7.6, 8.5, 9.4, 10.4, 11.4, 13.4, 14.6, 15.8, 17, 18.4, 20, 22][i] }))),
    todX: dead([0.4, 1.1, 1.8, 2.6, 3.4, 4.3, 5.3, 6.4, 7.6, 9, 10.6, 12.4, 14.4, 17].map((t) => pose({ solo: BLOWN, shells: t, off: 1 }))),
    hut: dead(HELMET),
  };
}

export const MARODEUR = new Figur('md', { rennen: 1.5, gehen: 0.56, seit: 1.3, flucht: 1.5 }, moves, dress, undefined, 2);
