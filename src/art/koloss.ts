// Der Koloss: der dickste Brocken der Arenen, ein Riese, den man ordentlich begraben hatte. Man hat ihm Münzen auf die Augen
// gelegt, das Kinn hochgebunden und den aufgequollenen Leib mit Fassreifen zusammengehalten; auf dem Buckel wächst ihm noch
// das Gras. Genützt hat es nichts: er ist wieder da, und seinen Grabstein hat er gleich mitgebracht. Den trägt er auf der
// Schulter und schlägt damit zu. Auf zehn Schritt erkennt man ihn daran: ein winziger Kopf, daneben der Stein mit dem Kreuz.
//
// Ist die Hälfte seines Lebens weg (Pose.worn), ist ein Reifen gesprungen, und der Bauch klafft; die Kinnbinde ist gerissen,
// der Kiefer hängt (Pose.slide = wie weit), eine Münze fehlt, und vom Stein ist eine Ecke ab. Der Reifen fliegt für sich
// davon (solo = 1). Reißt ihn eine Explosion um, bricht der Stein entzwei (stowed = 1, die obere Hälfte steht dann bei lp, lr).
// Fällt er sonst, bleibt der Stein stehen, wo er ihn in die Erde rammt (shells = 1).
//
// Skelett und Posen: figur.ts; hier stehen Leib, Stein und Bewegungen. Der Stein ist seine Waffe: der Griff ist der Zapfen
// unten daran, nach +z kommt das Kreuz, zuletzt der runde Kopf.
import { emi, ramp, type Col } from '../gfx/pix';
import {
  at, between, bones, eight, Figur, film, kneeAxes, LIMP, loop, pose, spray, TAU,
  type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, mix, mul, noise, norm, Puppet, rot, turn, type M3, type Spot, type V3 } from './puppe';

const WAX = ramp('#0d0f0b', '#1f2118', '#363826', '#525235', '#706d47', '#8f895f', '#aca57c');
const LIVID = ramp('#120b14', '#251726', '#3c2738', '#573c4b', '#745661', '#94747a');
const SACK = ramp('#0f0b08', '#1f1710', '#34271b', '#4d3b28', '#685238', '#846b4b');
const PATCH = ramp('#0d100c', '#1b2019', '#2c3328', '#424a3a', '#5a634e', '#737d63');
const IRON = ramp('#08090c', '#14171c', '#252a31', '#3a4149', '#565e66', '#7a828a', '#a6adb0');
const RUST = ramp('#0d0706', '#24110b', '#432012', '#66341c', '#8b4f2a', '#ab7143');
const STONE = ramp('#0f1114', '#1e2226', '#32383c', '#4b5355', '#687170', '#87908b', '#a7aea4');
const MOSS = ramp('#0b120a', '#16240f', '#263a17', '#3a5320', '#54702c');
const SOIL = ramp('#0b0706', '#1a110c', '#2c1e14', '#412e1e', '#5a432c');
const GRASS = ramp('#09120a', '#132410', '#203a17', '#335321', '#4d6e2e', '#6b8a42');
const LINEN = ramp('#242019', '#4a4436', '#777058', '#a39b7e', '#c5bd9f', '#ddd6bb');
const GOLD = ramp('#2e1c08', '#5f3e10', '#99691c', '#cf9c34', '#f0cc66');
const GUT = ramp('#160610', '#320d22', '#592036', '#833145', '#ab5a5c');
const GORE = ramp('#0f0305', '#230709', '#3c0c0d', '#5a1411', '#7a2219', '#99382a');
const BONE = ramp('#17110d', '#32261a', '#56462f', '#80704e', '#a6966e', '#c9bb92');
/** das Glimmen auf den Münzen */
const GLINT = emi('#ffd870');
const SMEAR: Col[] = [0x3a4042, 0x667070, 0x98a29c, 0xdde2d6];

/** Maßstab gegenüber dem Schützen: alle Orte einer Haltung wachsen mit – und mit v() auch die Maße des Leibs */
const K = 1.5;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [9, -2, 0], shoulder: [18.4, 21.6, 1], left: [0, 0, 0], right: [0, 0, 0], knee: 5.4, hand: 4.6, arm: 1.16 };
/** Ein Flicken auf dem Hosenbein: wo er sitzt (quer, längs), halb so breit und hoch, sein Stoff */
interface Rag {
  x: number;
  t: number;
  w: number;
  h: number;
  ramp: Col[];
}
/** Der Stein: halbe Breite, halbe Dicke, wo die Platte beginnt und wo der runde Kopf seine Mitte hat */
const SW = 7.4,
  SD = 2.5,
  S0 = 4,
  S1 = 17;

// ---------------------------------------------------------------- Stoff, Haut, Stein, Eisen

/** Sackleinen: grob gewebt, speckig – und mit großen Stichen geflickt, wo die Knie durch waren */
const sack =
  (seed: number, rags: Rag[] = []) =>
  (s: Spot): Col | void => {
    const X = Math.floor(s.x),
      Y = Math.floor(s.y);
    if ((Math.floor(s.x * 0.7 + 40) + Math.floor(s.y * 0.7 + 40)) % 2) s.l -= 0.07;
    // Schmutzränder und Falten
    if (noise(Math.floor(s.x * 0.2 + seed * 5 + 30), Math.floor(s.y * 0.2 + seed + 30)) > 0.72) s.l -= 0.12;
    if (s.t > 0 && Math.abs(Math.sin(s.t * 9 + Math.atan2(s.nx, s.nz) + seed)) < 0.16) s.l -= 0.16;
    for (const g of rags) {
      const dx = Math.abs(s.x / K - g.x) - g.w,
        dy = Math.abs(s.t - g.t) - g.h;
      if (s.nz < 0.12 || dx > 0.35 || dy > 0.03) continue;
      // rundherum die Stiche: helles Garn, eins ums andere
      if (dx > -0.35 || dy > -0.03) return (dx > -0.35 ? Y : X) % 3 === 0 ? LINEN[3] : void (s.l -= 0.22);
      s.ramp = g.ramp;
      s.l += (X + Y) & 3 ? 0.02 : -0.1;
      return;
    }
  };

const PATCH_L: Rag[] = [{ x: 0.3, t: 0.66, w: 3.3, h: 0.24, ramp: PATCH }];
const PATCH_R: Rag[] = [
  { x: -1.6, t: 0.38, w: 2.4, h: 0.17, ramp: RUST },
  { x: 0.6, t: 0.82, w: 3.1, h: 0.18, ramp: PATCH },
];

/** Leichenwachs: fahl und teigig, wo es sich staut, violette Flecken */
const wax =
  (seed: number) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.22 + seed * 3 + 20), Math.floor(s.y * 0.22 + seed + 20)),
      m = noise(Math.floor(s.x * 0.5 + seed + 40), Math.floor(s.y * 0.45 + seed * 2 + 40));
    if (n > 0.76) s.ramp = LIVID;
    if (m > 0.88) s.l += 0.1;
    else if (m < 0.14) s.l -= 0.13;
    // Speckfalten quer über die Glieder
    if (s.t > 0 && s.t < 1 && Math.abs(Math.sin(s.y * 0.3 + Math.atan2(s.nx, s.nz) * 0.5 + seed)) < 0.12) s.l -= 0.16;
  };

/** Der Bauch: offen, wenn der Reifen gesprungen ist */
const belly =
  (open: number) =>
  (s: Spot): Col | void => {
    const x = s.x / K,
      y = s.y / K;
    if (open && s.nz > 0) {
      const half = 3.8 * Math.max(0, 1 - (y / 6.4) ** 2) + 0.7 * Math.sin(y * 2.4);
      const d = Math.abs(x + 0.5 * Math.sin(y * 0.9)) - half;
      if (d < 0) return GORE[d < -1.3 ? 0 : 1];
      if (d < 1) {
        s.ramp = GORE;
        s.l += 0.12;
        return;
      }
    }
    wax(2)(s);
  };

/** Eisen: rostfleckig, alle paar Zoll ein Niet */
const rust = (s: Spot): Col | void => {
  const a = Math.atan2(s.x, s.z);
  const n = noise(Math.floor(a * 7 + 40), Math.floor(s.y * 0.7 + 40));
  if (n > 0.6) s.ramp = RUST;
  else if (n < 0.2) s.l -= 0.14;
  s.l += 0.06;
  if ((((a * 2.4) % 1) + 1) % 1 < 0.16) s.l += 0.26;
};

/** Der Stein (Ort in seinen Maßen): vorn und hinten ein Kreuz und zwei Zeilen, die keiner mehr lesen kann; Moos am Rand, Erde am Fuß */
const carved = (x: number, z: number, s: Spot, face: boolean): Col | void => {
  const n = noise(Math.floor(x * 0.7 + 60), Math.floor(z * 0.7 + 60));
  if (n > 0.84) s.l += 0.09;
  else if (n < 0.14) s.l -= 0.1;
  const rim = Math.max(Math.abs(x) - (SW - 2.2), z - S1 > 0 ? Math.hypot(x, z - S1) - (SW - 2.2) : -1);
  if (z < S0 + 3 + 1.6 * noise(Math.floor(x * 0.6 + 9), 4)) {
    s.ramp = SOIL;
    return;
  }
  if ((n > 0.62 && rim > 0.4) || n > 0.96) {
    s.ramp = MOSS;
    return;
  }
  if (!face) return;
  const cross = (Math.abs(x) < 1.3 && z > 12.2 && z < 22.4) || (Math.abs(z - 18.4) < 1.3 && Math.abs(x) < 4.3);
  if (cross) {
    // eingemeißelt: im Grund dunkel, an der Unterkante fängt sich das Licht
    s.l -= 0.42;
    return;
  }
  if ((Math.abs(x + 0.8) < 1.3 && z > 11.4 && z < 21.6) || (Math.abs(z - 17.6) < 1.3 && Math.abs(x) < 4.4)) s.l += 0.13;
  for (const q of [10.6, 8.9]) if (Math.abs(z - q) < 0.42 && Math.abs(x) < 4.8 && noise(Math.floor(x * 1.1 + 30), q) > 0.28) s.l -= 0.3;
};

/** Bis hierher reicht er, wenn die Ecke ab ist – und so läuft der Bruch quer durch die Mitte */
const chip = (x: number): number => 20.6 - x * 0.8 + 1.2 * Math.sin(x * 2.3);
const split = (x: number): number => 13 + 0.5 * x + 1.2 * Math.sin(x * 1.9);

/** Der Grabstein. part: 0 = ganz, 1 = nur die untere Hälfte, 2 = nur die obere */
function grave(p: Puppet, G: M3, g: V3, worn: number, part = 0, planted = false): void {
  if (planted) {
    // er steckt im Boden: vom Zapfen sieht man nichts, ringsum ist die Erde aufgeworfen
    for (const x of [-6, -2, 2.4, 6.2]) p.ball(G, g, v(x, x < 0 ? -1.4 : -0.6, S0 + 0.2), v(3.2, 3.6, 1.3), SOIL, { group: 82, tex: (s) => void (noise(Math.floor(s.x), Math.floor(s.y)) > 0.7 ? (s.l += 0.14) : 0) });
  } else if (part !== 2) p.box(G, g, v(0, 0, 2.6), v(2.4, 1.7, 3.6), SOIL, { group: 80 });
  const mid = (S0 + S1) / 2;
  if (!worn && !part) {
    p.box(G, g, v(0, 0, mid), v(SW, SD, (S1 - S0) / 2), STONE, { group: 80, tex: (s) => carved(s.x / K, s.z / K + mid, s, Math.abs(s.ny) > 0.7) });
    // der runde Kopf: eine flache Röhre, deren Achse durch die Platte geht
    const R: M3 = [G[0], mul(G[2], -1), G[1]];
    p.tube(R, g, v(0, -S1, 0), SW * K, SD * K, STONE, { group: 80, clip: (_x, y) => y < 0.3, tex: (s) => carved(s.x / K, S1 - s.y / K, s, Math.abs(s.nz) > 0.7) });
    return;
  }
  // gebrochen: aus schmalen Säulen, jede endet woanders. So ist der Bruch zackig, und man sieht von keiner Seite hindurch
  const n = 9,
    w = SW / n;
  for (let i = 0; i < n; i++) {
    const x = -SW + (2 * i + 1) * w;
    const top = S1 + Math.sqrt(Math.max(0, SW * SW - x * x));
    const a = part === 2 ? split(x) : S0,
      b = part === 1 ? split(x) : worn ? Math.min(top, chip(x)) : top;
    if (b - a < 0.4) continue;
    const c = (a + b) / 2;
    p.box(G, g, v(x, 0, c), v(w + 0.05, SD, (b - a) / 2), STONE, {
      group: 80,
      tex: (s) => {
        // (die Bruchkante ist frisch: hell und ohne Moos)
        if (Math.abs(s.nz) > 0.7 && b < top - 0.2) return void (s.l += 0.1);
        return carved(s.x / K + x, s.z / K + c, s, Math.abs(s.ny) > 0.7);
      },
    });
  }
}

/** Hängt den Leib an das Skelett in dieser Haltung. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = GORE;
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck, G, g } = B;
  const fw = turn(C, [0, 0, 1]),
    side = turn(C, [1, 0, 0]);
  const worn = q.worn;
  const low = (o: V3, y: number): V3 => (o[1] < y ? [o[0], y, o[2]] : o);

  // ================================================================ nur der Reifen, der davonfliegt
  if (q.solo === 1) {
    const n = 15;
    const ring = (i: number): V3 => {
      const a = 0.35 + (i / n) * (TAU - 0.7);
      return low(add(g, turn(G, v(Math.sin(a) * 9.4, 0, Math.cos(a) * 8.4 + (i === 0 || i === n ? 1.6 : 0)))), 1.2);
    };
    for (let i = 0; i < n; i++) p.limb(ring(i), ring(i + 1), 1.15 * K, 1.15 * K, turn(G, [0, 1, 0]), IRON, { group: 1, tex: (s) => void (i % 3 === 0 && s.t < 0.5 ? (s.l += 0.25) : noise(i, Math.floor(s.t * 3)) > 0.7 ? (s.l -= 0.14) : 0) });
    return p;
  }

  // ================================================================ Beine: Säulen, bis zum Knie in Sackleinen
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    const gr = left ? 10 : 20;
    p.limb(j, k, 5.8 * K, 4.6 * K, f, SACK, { group: gr, tex: sack(s, left ? PATCH_L : PATCH_R) });
    p.limb(k, mix(k, a, 0.2), 4.7 * K, 4.9 * K, f, SACK, { group: gr, clip: (x, y) => y < 3.2 * K + 1.8 * Math.sin(x * 1.3), tex: (o) => void (o.l -= 0.05) });
    p.limb(mix(k, a, 0.1), a, 4.1 * K, 3.5 * K, f, WAX, { group: gr + 1, tex: wax(3 + s) });
    p.ball(T, a, v(0, -0.9, 1), v(3.7, 2.6, 4.6), WAX, { group: gr + 1, tex: (o) => void (o.l -= 0.08) });
    for (const x of [-2.6, -0.9, 0.9, 2.6]) {
      const c = low(at(T, a, v(x * 1.1, -2.3, 5.2 - Math.abs(x) * 0.35)), 1.9);
      p.ball(T, c, [0, 0, 0], v(1.15, 1.1, 1.6), WAX, { group: gr + 2, tex: (o) => (o.nz > 0.3 && o.ny > 0.35 ? LIVID[1] : void 0) });
    }
  }

  // ================================================================ Rumpf: Becken, Bauch, Brust, Buckel
  p.ball(H, hip, v(0, -0.4, 0), v(8.4, 5, 6.8), SACK, { group: 1, tex: sack(0) });
  // der Bauch: oben und unten ein Wulst, dazwischen schnürt ihn der Reifen ein – ohne ihn hängt er als ein einziger Sack
  if (worn) p.ball(C, waist, v(0, 4, 2.6), v(11.2, 8.2, 9.6), WAX, { group: 2, tex: belly(1) });
  else {
    p.ball(C, waist, v(0, 1.4, 2), v(11.2, 4.8, 9.4), WAX, { group: 2, tex: belly(0) });
    p.ball(C, waist, v(0, 7.6, 2.2), v(11.2, 4.4, 9.4), WAX, { group: 2, tex: wax(4) });
  }
  p.ball(C, waist, v(0, 12, 0), v(11.4, 6.6, 7.8), WAX, { group: 2, tex: wax(5) });
  for (const s of [1, -1]) p.ball(C, waist, v(s * 4.9, 11, 4.8), v(5, 3.4, 4), WAX, { group: 3 + s, tex: (o) => (Math.hypot(o.x / K - s * 0.6, o.y / K + 1) < 0.9 && o.nz > 0.3 ? LIVID[2] : wax(7 + s)(o)) });
  p.ball(C, waist, v(0, 14.6, -3.6), v(10.8, 6, 6.8), WAX, { group: 2, tex: wax(6) });

  // ---- die Reifen: einer unter dem Bauch, einer mitten darum (der springt)
  const hoop = (y: number, r: V3, c: V3): void => p.ball(C, waist, c, r, IRON, { group: 40 + Math.round(y), tex: rust, clip: (_x, Y) => Math.abs(Y + c[1] - y * K) < 1.1 * K });
  hoop(-1.8, v(11, 7, 9.2), v(0, 1.4, 1.8));
  if (!worn) {
    hoop(4.6, v(11.2, 8, 9.6), v(0, 4.6, 2.1));
    // das Schloss vorn
    p.box(C, waist, v(0, 4.6, 11.8), v(1.7, 2, 0.8), IRON, { group: 47, tex: (o) => (Math.abs(o.x) < 0.8 && Math.abs(o.y) < 1.5 ? IRON[0] : void (o.l += 0.16)) });
  } else {
    // was der Reifen hielt, quillt heraus
    for (const [x, y, z, r] of [[-1, 7.4, 10.6, 2.1], [1.5, 5.2, 11.6, 2.4], [-1.4, 3.2, 11.8, 2.3], [0.9, 0.8, 11.4, 2]]) p.ball(C, waist, v(x, y, z), v(r, r * 0.86, r), GUT, { group: 48, tex: (o) => void (o.l += Math.abs(Math.sin(o.x * 0.9 + o.y * 0.5)) < 0.3 ? -0.14 : 0.06) });
    // zwei Schlingen hängen über den unteren Reifen, jede an beiden Enden fest: die große zur Seite, die kleine davor
    for (const [x0, x1, y, z, drop, n] of [[-7.6, 1.2, 3.6, 9.6, 4.6, 6], [-1.6, 4.6, 2.4, 11, 2.6, 5]]) {
      const loop = (i: number): V3 => {
        const u = i / n,
          sag = Math.sin(u * Math.PI);
        const o = at(C, waist, v(x0 + (x1 - x0) * u, y + (u - 0.5) * 0.8, z + 0.9 * sag));
        return low(add(o, mul(add([0, -1, 0], add(mul(q.wind, 0.22), mul(side, 0.2 * Math.sin(q.wave * TAU + x0)))), drop * K * sag)), 1.8);
      };
      for (let i = 0; i < n; i++) p.limb(loop(i), loop(i + 1), 1.3 * K, 1.3 * K, fw, GUT, { group: 48, tex: (t) => void (t.t > 0.7 ? (t.l -= 0.13) : (t.l += 0.05)) });
    }
  }

  // ---- auf dem Buckel: Erde und Gras
  const TURF = v(0, 15.4, -4);
  p.ball(C, waist, TURF, v(10.2, 6.2, 6.8), SOIL, {
    group: 50,
    clip: (x, y, z) => y > (1.6 + 0.9 * Math.sin(x * 0.45 + 1) + 0.8 * Math.sin(z * 0.6)) * K,
    tex: (s) => {
      const n = noise(Math.floor(s.x * 0.5 + 30), Math.floor(s.z * 0.5 + 30));
      if (n > 0.4) s.ramp = GRASS;
      s.l += n > 0.8 ? 0.1 : n < 0.2 ? -0.14 : 0;
    },
  });
  for (let i = 0; i < 17; i++) {
    const x = (noise(i, 1) - 0.5) * 16,
      z = (noise(i, 2) - 0.5) * 9;
    const y = 6.2 * Math.sqrt(Math.max(0, 1 - (x / 10.2) ** 2 - (z / 6.8) ** 2));
    const a = at(C, waist, add(TURF, v(x, y - 0.4, z)));
    const u = Math.sin(q.wave * TAU + i);
    const d = norm(add(add(turn(C, [x * 0.05, 1, z * 0.05 - 0.1]), mul(q.wind, 0.45)), mul(side, 0.16 * u)));
    const m = low(add(a, mul(d, (1.9 + 1.5 * noise(i, 3)) * K)), 1),
      b = low(add(m, mul(norm(add(add(d, [0, -0.55, 0]), add(mul(q.wind, 0.5), mul(side, (noise(i, 4) - 0.5) * 1.4)))), 1.8 * K)), 0.7);
    p.limb(a, m, 0.62 * K, 0.5 * K, fw, GRASS, { group: 51, tex: (t) => void (t.l += (i % 3) * 0.08) });
    p.limb(m, b, 0.5 * K, 0.3, fw, GRASS, { group: 51, tex: (t) => void (t.l += 0.1 + (i % 3) * 0.08) });
  }

  // ================================================================ Kopf: klein, ohne Hals, tief zwischen den Schultern
  p.limb(at(C, waist, v(0, 13, 3)), at(N, neck, v(0, 2.4, 6)), 5 * K, 3.9 * K, [0, 0, 1], WAX, { group: 60, tex: wax(8) });
  head(p, q, N, neck);

  // ================================================================ Arme: links eine Schelle mit einem Rest Kette, rechts der Stein
  for (const { s, left, sh, e, hand, M } of B.arms) {
    const gr = left ? 70 : 90;
    p.ball(C, sh, [0, 0, 0], v(5.2, 5, 5.2), WAX, { group: gr, tex: wax(9 + s) });
    p.limb(sh, e, 4.8 * K, 3.7 * K, fw, WAX, { group: gr, tex: wax(11 + s) });
    p.limb(e, hand, 4 * K, 3.1 * K, fw, WAX, { group: gr, tex: wax(13 + s) });
    // die Faust: ein Klumpen, davor die Knöchel, seitlich der Daumen
    p.ball(M, hand, v(0, 1, 0), v(3.8, 3.5, 3.6), WAX, { group: gr + 1, tex: (o) => void (o.l -= 0.04) });
    for (const x of [-2.5, -0.85, 0.85, 2.5]) p.ball(M, hand, v(x, 2.9 - Math.abs(x) * 0.2, 1.7), v(1.05, 1.5, 1.9), WAX, { group: gr + 2 + (x > 0 ? 1 : 0), tex: (o) => (o.ny > 0.62 && o.nz > 0.1 ? LIVID[2] : void 0) });
    p.limb(at(M, hand, v(-s * 3, 0, 1.4)), at(M, hand, v(-s * 1.2, 2.2, 3.7)), 1.2 * K, 1 * K, fw, WAX, { group: gr + 4 });
    const cuff = mix(e, hand, 0.72);
    p.limb(cuff, mix(e, hand, 0.92), 3.9 * K, 3.8 * K, fw, IRON, { group: gr + 5, tex: rust });
    if (!left) continue;
    let a = add(cuff, turn(M, v(0, 0.6, -3.4)));
    for (let i = 0; i < 6; i++) {
      const u = Math.sin(q.wave * TAU - i * 0.7);
      const d = norm(add([0, -1, 0], add(mul(q.wind, 0.5), mul(side, 0.22 * u))));
      const b = low(add(a, mul(d, 2.3 * K)), 1.4);
      p.limb(a, b, (i & 1 ? 0.6 : 1.05) * K, (i & 1 ? 0.6 : 1.05) * K, fw, IRON, { group: 100 + i, tex: (o) => void (i & 1 ? 0 : (o.l += o.nx < 0 ? 0.16 : 0)) });
      a = b;
    }
  }

  // ================================================================ Der Stein
  grave(p, G, g, worn, q.stowed ? 1 : 0, q.shells > 0);
  if (q.stowed) grave(p, rot(...q.lr), mul(q.lp, K), worn, 2);
  if (q.trail) {
    for (let i = 0; i <= 10; i++) {
      const o = bones(between(q.trail, q, i / 10), BUILD);
      p.smear.push([at(o.G, o.g, v(0, 0, 9)), at(o.G, o.g, v(0, 0, 24))]);
    }
    p.smearCols = SMEAR;
  }

  // ================================================================ Was ihn trifft
  p.muzzle = at(G, g, v(0, 0, 22));
  const hit = at(C, waist, v(-3, 10, 7.4));
  if (q.hurt > 0) {
    p.wounds.push({ at: hit, r: q.hurt * 1.2 });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, v(5, 12.6, 6)), r: q.hurt * 0.9 }, { at: at(C, waist, v(-3, 10, -8)), r: q.hurt * 0.9 });
  }
  if (worn) p.wounds.push({ at: at(C, waist, v(6.4, 12.4, 6)), r: 4.4 }, { at: at(C, waist, v(-7, 5, 5)), r: 3.8 });
  if (q.spray > 0) spray(p, C, hit, q.spray, 24);
  return p;
}

/** Der Kopf: kahl, auf den Augen die Münzen, darum die Kinnbinde, oben verknotet. Gerissen hängt sie herab, und der Kiefer mit ihr. */
function head(p: Puppet, q: Pose, N: M3, neck: V3): void {
  const O: V3 = [0, 3.8, 7.2];
  const h = (x: number, y: number, z: number): V3 => v(x + O[0], y + O[1], z + O[2]);
  const loose = q.worn > 0;
  const gape = loose ? Math.max(0.35, q.slide) : 0;
  p.ball(N, neck, h(0, 1, -0.6), v(4.1, 4, 4.3), WAX, { group: 60, tex: wax(10) });
  // Wangen und Kiefer
  const jaw = h(0, -2.3 - gape * 2.2, 0.8 - gape * 0.7);
  if (gape) p.ball(N, neck, h(0, -1.8 - gape, 1), v(2.7, 1.3 + gape * 1.7, 2.6), GORE, { group: 61, tex: () => GORE[0] });
  p.ball(N, neck, jaw, v(3.7, 2.3, 3.5), WAX, {
    group: 60,
    tex: (s) => {
      if (gape && s.ny > 0.35) return Math.floor(s.x / K + 20) % 2 ? BONE[5] : GORE[1];
      // zusammengepresst: ein Strich, darüber und darunter die Zähne
      if (!gape && s.nz > 0.3 && Math.abs(s.y / K - 0.9) < 0.8 && Math.abs(s.x / K) < 2.4) return Math.floor(s.x / K + 20) % 2 ? BONE[4] : GORE[0];
      wax(12)(s);
    },
  });
  // Nase: zwei Löcher; darüber eine Stirn wie ein Sims
  p.ball(N, neck, h(0, 0.1, 3.6), v(1, 1.1, 0.9), WAX, { group: 62, tex: (s) => (s.ny < -0.2 ? GORE[0] : void (s.l -= 0.06)) });
  p.ball(N, neck, h(0, 2.7, 1.9), v(3.7, 1.2, 2.2), WAX, { group: 62, tex: (s) => void (s.l += 0.04) });
  for (const s of [1, -1]) {
    p.ball(N, neck, h(s * 1.9, 1, 2.5), v(1.6, 1.5, 1.2), GORE, { group: 63, tex: () => GORE[0] });
    // (angeschlagen: die linke Münze ist weg, dahinter ist nichts)
    if (loose && s > 0) continue;
    p.tube(N, neck, h(s * 1.95, 1, 3.5), 1.5 * K, 0.4 * K, GOLD, { group: 64, tex: (o) => (Math.hypot(o.x, o.y) / K < 0.7 && !q.off ? GLINT : void (o.l += o.nz > 0.5 ? 0.16 : -0.1)) });
  }
  // ---- die Binde
  const tail = (a: V3, n: number, dir: V3, ph: number): void => {
    for (let i = 0; i < n; i++) {
      const u = Math.sin(q.wave * TAU - i + ph);
      const d = norm(add(add(turn(N, dir), [0, -0.2 - i * 0.7, 0]), add(mul(q.wind, 0.7), mul(turn(N, [1, 0, 0]), 0.3 * u))));
      const b = add(a, mul(d, 2.3 * K));
      if (b[1] < 1) b[1] = 1;
      p.limb(a, b, (0.95 - i * 0.15) * K, (0.8 - i * 0.15) * K, turn(N, [0, 0, 1]), LINEN, { group: 66, tex: (t) => void (t.l += u > 0.2 ? 0.1 : -0.06) });
      a = b;
    }
  };
  if (!loose) {
    p.ball(N, neck, h(0, 0.2, 0.2), v(5.2, 5.6, 5.1), LINEN, { group: 65, clip: (_x, _y, z) => Math.abs(z / K - 2.2) < 1.15, tex: (s) => void (Math.floor(s.z * 1.2 + 20) % 2 ? (s.l -= 0.08) : 0) });
    p.ball(N, neck, h(4.8, 2.6, 2.2), v(1.1, 1.3, 1.3), LINEN, { group: 66 });
    tail(at(N, neck, h(5.2, 2.8, 2)), 3, [1, 0.5, -0.4], 0);
    tail(at(N, neck, h(5.2, 2.2, 2.4)), 2, [1, -0.5, 0.2], 2);
  } else tail(at(N, neck, h(-4, 2.6, 0.4)), 4, [-0.35, -0.8, 0], 1);
}

// ---------------------------------------------------------------- Bewegungen

/** Breitbeinig, der Stein liegt auf der rechten Schulter, die Linke hängt: so steht er da – und darauf beruht alles andere */
const loom = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 21.6, -2],
      hr: [0, 5, 0],
      cr: [0, 13, 0],
      nr: [0, -15, 0],
      fl: [8.6, 4, 3],
      fr: [-8.6, 4, -2.4],
      tl: [26, 0, 0],
      tr: [-28, 0, 0],
      kl: [0.7, 0, 1],
      kr: [-0.7, 0, 1],
      al: 0,
      ar: 1,
      gm: 1,
      gp: [-15, 11.4, 10],
      gr: [34, -112, -34],
      hl: [19.4, 15, 8],
      hd: [-19, 16, 8],
      el: [1, -0.5, -0.6],
      er: [-0.9, -1, 0],
      wind: [0, 0, -0.15],
    },
    ...o,
  );

/** Wache: 0–3 er atmet schwer, 4 er rückt sich eine Münze zurecht, 5 er lauscht, den Kopf zum Stein geneigt */
const guard = (f: number): Pose => {
  const b = [0, 0.55, 1, 0.5, 0.2, 0.4][f];
  const o: Part = { hip: [0, 21.6 + b * 0.5, -2], cr: [0, 13 - b * 3, 0], nr: [0, -15 + b, 0], hl: [19.4, 15 + b * 1.1, 8], wave: b * 0.25, slide: 0.3 + 0.2 * b, wind: [0.1 * b, 0, -0.1] };
  if (f === 4) return loom(o, { hl: [4.6, 40, 16.6], el: [1, -0.7, 0.2], nr: [6, -8, -8] });
  if (f === 5) return loom(o, { nr: [-24, -8, 20], cr: [-6, 10, 5] });
  return loom(o);
};

/** Fußbahn: ein weiter, schwerer Tritt mit der ganzen Sohle */
const TREAD = [
  [0, 14, 5, -18],
  [0.1, 10.5, 4, 0],
  [0.36, -1.6, 4, 0],
  [0.52, -9, 4.6, 14],
  [0.62, -12.6, 8, 36],
  [0.76, -4, 11.5, 22],
  [0.9, 9, 9.6, -8],
];
/** Er stampft heran: bei jedem Schritt wiegt der ganze Leib hinüber, und der Stein wippt nach */
const trudge = (ph: number, k = 1): Pose => {
  const L = loop(TREAD, ph),
    R = loop(TREAD, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.08) * 2 * TAU),
    d = Math.cos((ph - 0.16) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  const lift = (y: number): number => 4 + (y - 4) * (0.6 + 0.4 * k);
  return loom({
    hip: [2.6 * w, 21.8 - 1.2 * c, -1],
    hr: [-9 * s * k, 7, 6 * w],
    cr: [13 * s * k, 13 + 2 * c, -10 * w],
    nr: [-6 * s * k, -16 - 2 * c, 5 * w],
    fl: [7, lift(L[1]), L[0] * k],
    fr: [-7, lift(R[1]), R[0] * k],
    tl: [16, L[2] * k, 0],
    tr: [-16, R[2] * k, 0],
    kl: [0.4, 0, 1],
    kr: [-0.4, 0, 1],
    gp: [-15, 11.4 - 0.7 * d, 10],
    gr: [34, -112 - 5 * d, -34],
    hl: [18.6, 16.4 + 3 * Math.max(0, -s), 6 - 12 * s * k],
    el: [1, -0.3, -0.8],
    slide: 0.5 + 0.2 * c,
    wind: [0.12 * w, 0.1, -0.5 * k],
    wave: ph * 2,
  });
};

// ---- Von oben: er reißt den Stein hoch und schmettert ihn vor sich in den Boden
const LIFT = loom({ hip: [-0.4, 22.6, -3], hr: [-14, 0, 0], cr: [-14, 2, 5], nr: [18, -8, 0], gm: 2, gp: [-17, 48, 5], gr: [20, -118, -20], er: [-1, 0, 0.2], hl: [17, 24, 14], slide: 0.8, wind: [0, -0.2, 0.2], wave: 0.1 });
const RAISED = loom({ hip: [-0.6, 24, -4.4], hr: [-16, -8, 0], cr: [-16, -10, 6], nr: [24, 2, 0], fl: [8.4, 6, 8], tl: [18, -14, 0], gm: 2, gp: [-12, 55, -3], gr: [14, -140, -14], er: [-1, 0.1, 0.1], hl: [18, 33, 18], el: [1, -0.6, 0], slide: 1, wind: [0, 0.2, 0.4], wave: 0.2 });
const CHOP = loom({ hip: [0, 22, 1.4], hr: [-2, 12, 0], cr: [2, 16, 0], nr: [2, -26, 0], fl: [8.4, 4, 11], fr: [-8.4, 4.6, -6], tr: [-20, 14, 0], gm: 2, gp: [-9, 42, 24], gr: [18, -52, 10], er: [-1, 0, 0.2], hl: [21, 24, 2], slide: 0.9, wind: [0, 0.8, -0.8], wave: 0.5 });
const SLAMMED = loom({ hip: [0.8, 17.6, 4], hr: [8, 26, 0], cr: [12, 32, -3], nr: [-14, -42, 0], fl: [9, 4, 14], fr: [-8.4, 5.6, -9], tr: [-18, 30, 0], gm: 2, gp: [-3, 11, 25], gr: [52, 14, -34], er: [-1, 0, 0], hl: [20, 14, -4], el: [1, 0.2, -0.8], slide: 0.7, wind: [0, 1, -1], wave: 0.8 });

// ---- Quer: er dreht sich weit weg und fegt den Stein flach über den Boden
const COILED = loom({ hip: [-1, 20.6, -3], hr: [-30, 8, 0], cr: [-38, 12, 4], nr: [60, -18, 0], fl: [8.6, 4, 8], fr: [-8.4, 4, -3], gm: 2, gp: [-22, 22, -10], gr: [-116, -16, 70], er: [-1, -0.2, -0.6], hl: [10, 24, 19], el: [1, -0.7, 0.2], slide: 0.8, wind: [0.4, 0.1, 0.3], wave: 0.2 });
const MID = loom({ hip: [0, 19, 1], hr: [0, 14, 0], cr: [0, 24, 0], nr: [-2, -30, 0], fl: [8.6, 4, 10], fr: [-8.4, 4, -5], gm: 2, gp: [-9, 15, 24], gr: [-20, 6, 80], er: [-1, 0, 0], hl: [19, 21, 8], slide: 0.9, wind: [-0.9, 0.3, -0.4], wave: 0.5 });
const SWEPT = loom({ hip: [1.6, 19.4, 2], hr: [28, 14, 0], cr: [34, 22, -5], nr: [-52, -28, 0], fl: [8.6, 4, 8], fr: [-7.4, 5.4, 2], tr: [6, 24, 0], gm: 2, gp: [12, 17, 21], gr: [72, 2, 76], er: [-0.6, 0.3, 0.6], hl: [22, 19, -9], el: [1, 0, -0.8], slide: 0.7, wind: [-1.2, 0.3, 0], wave: 0.8 });

// ---- Treffer: Schulter rechts, Schulter links, Bauch. Viel macht ihm das nicht
const RIGHT = loom({ hip: [0.6, 21.8, -4], hr: [-16, 0, 4], cr: [-18, 2, 7], nr: [18, -4, 12], hl: [20, 21, 13], gp: [-16, 13, 7], gr: [20, -122, -20], hurt: 3, slide: 0.9, wind: [0.2, 0.5, 0.7], wave: 0.2 });
const LEFT = loom({ hip: [-0.8, 21.8, -4], hr: [15, 0, -4], cr: [19, 3, -7], nr: [-16, -4, -12], hl: [22, 19, -6], hurt: 3, slide: 0.9, wind: [-0.4, 0.5, 0.6], wave: 0.6 });
const GUTTED = loom({ hip: [0, 19.8, -4.4], hr: [0, 12, 0], cr: [0, 24, 0], nr: [0, -6, 0], hl: [8, 20, 15], el: [1, -0.4, 0], hurt: 3.2, slide: 0.7, wind: [0, 0.9, 0.4], wave: 0.4 });

// ---------------------------------------------------------------- Sterben (der Bauch ist dick: liegend braucht das Becken Höhe)
const DEAD: Part = { ...LIMP, el: [1, 0, -0.4], er: [-1, 0, -0.4] };
/** Rücklings: der Stein entgleitet ihm und fliegt über seinen Kopf davon. Er schlägt hin – und der Stein steht, wo er hingehört. */
const BACK: Key[] = [
  [0, pose(RIGHT, { ...DEAD, off: 0, hd: [-15, 38, 6], gp: [-16, 38, 6], gr: [20, -122, -20], spray: 0.6, hurt: 3.6 })],
  [1.6, pose({ hip: [0, 22, -9], hr: [-6, -16, 4], cr: [-4, -16, 4], nr: [0, 12, 6], fl: [8.6, 7, 0], fr: [-8, 4, -12], tl: [20, -10, 0], tr: [-26, 10, 0], ...DEAD, off: 0, hl: [23, 42, 4], hd: [-22, 46, -6], gp: [-15, 52, -13], gr: [14, -150, -10], hurt: 4.4, spray: 1.1, slide: 1, wind: [0, 0.6, 1], wave: 0.2 })],
  [3.2, pose({ hip: [0, 17, -16], hr: [-4, -48, 3], cr: [0, -12, 0], nr: [0, 14, 4], fl: [8.6, 7, -3], fr: [-8.4, 6, -8], tl: [20, -34, 0], tr: [-26, -20, 0], ...DEAD, hl: [24, 38, -16], hd: [-23, 40, -24], gp: [-8, 48, -38], gr: [8, -230, -4], hurt: 5, spray: 1.2, slide: 1, wind: [0, 1.2, 0.6], wave: 0.5 })],
  [4.6, pose({ hip: [0, 9.6, -18], hr: [-2, -84, 0], cr: [0, 2, 0], nr: [0, 14, 0], fl: [9, 18, 0], fr: [-8.6, 14, 2], tl: [22, -80, 0], tr: [-26, -72, 0], ...DEAD, hl: [24, 14, -30], hd: [-23, 14, -34], gp: [9, 22, -50], gr: [-4, -370, 0], hurt: 6, slide: 0.8, wind: [0, 1.2, 0], wave: 0.8 })],
  [5.6, pose({ hip: [0, 11, -18], hr: [-2, -78, 0], cr: [0, 4, 0], nr: [0, 20, 0], fl: [9.6, 7, 4], fr: [-9, 6, 2], tl: [26, -70, 0], tr: [-30, -66, 0], ...DEAD, hl: [25, 8, -24], hd: [-25, 8, -34], gp: [15, -1, -50], gr: [-12, -444, 0], shells: 1, hurt: 6.4, slide: 1, wind: [0, 0.4, 0.2], wave: 0.9 })],
  [6.4, pose({ hip: [0, 9.2, -18], hr: [-2, -83, 0], cr: [0, 0, 0], nr: [8, 12, 0], fl: [10, 4, 4], fr: [-9.4, 4, 0], tl: [34, -76, 0], tr: [-36, -66, 0], ...DEAD, hl: [25, 4, -22], hd: [-23, 4, -40], gp: [15, -3, -50], gr: [-12, -458, 0], shells: 1, hurt: 7, slide: 0.8, wind: [0.2, 0, 0], wave: 0.95 })],
  [7.6, pose({ hip: [0, 9.2, -18], hr: [-2, -83, 0], cr: [0, 0, 0], nr: [22, 8, 0], fl: [11, 4, 3], fr: [-9.4, 4, -3], tl: [44, -78, 0], tr: [-42, -56, 0], kl: [0.8, 0, 0.6], kr: [-0.6, 0, 1], ...DEAD, hl: [25, 3.4, -20], hd: [-21, 3.4, -42], gp: [15, -3, -50], gr: [-12, -453, 0], shells: 1, hurt: 7.4, slide: 0.9, wind: [0.5, -0.2, 0], wave: 1 })],
];
/** Der Stein neben ihm, in die Erde gerammt */
const POST: Part = { gp: [-20, -3, 15], gr: [-8, -87, 0], shells: 1 };
/** In die Knie: er rammt den Stein neben sich in den Boden und hält sich daran fest, sieht noch einmal auf – dann rutscht die Hand ab */
const KNEES: Key[] = [
  [0, pose(GUTTED, { ...DEAD, off: 0, hd: [-15, 34, 13], gp: [-16, 34, 13], gr: [20, -112, -20], spray: 0.6, hurt: 3.6 })],
  [1.8, pose({ hip: [0, 16.4, -4], hr: [-4, 14, 3], cr: [-4, 24, 4], nr: [4, -4, 4], fl: [8.4, 4, 5], fr: [-8, 3.4, -13], tl: [20, 0, 0], tr: [-14, 80, 0], ...DEAD, off: 0, hl: [8, 18, 13], hd: [-19, 26, 14], ...POST, gp: [-20, 6, 15], shells: 0, hurt: 4.4, spray: 1, slide: 0.8, wind: [0, 0.6, 0.2], wave: 0.3 })],
  [2.6, pose({ hip: [0, 14.4, -4], hr: [-4, 12, 3], cr: [-4, 22, 5], nr: [4, 6, 4], fl: [8.4, 3.4, -13], fr: [-8.4, 3.4, -13], tl: [10, 86, 0], tr: [-14, 86, 0], kl: [0.5, -0.5, 1], kr: [-0.5, -0.5, 1], ...DEAD, off: 0, hl: [9, 15, 13], hd: [-18.6, 25, 14], ...POST, hurt: 5, spray: 0.4, slide: 0.6, wind: [0, 0.2, 0], wave: 0.4 })],
  [5.4, pose({ hip: [0, 15, -4], hr: [-6, 2, 3], cr: [-8, 6, 6], nr: [6, -24, -4], fl: [8.4, 3.4, -13], fr: [-8.4, 3.4, -13], tl: [10, 86, 0], tr: [-14, 86, 0], kl: [0.5, -0.5, 1], kr: [-0.5, -0.5, 1], ...DEAD, off: 0, hl: [18, 12, 9], hd: [-18.6, 25.4, 14], ...POST, hurt: 5.6, slide: 1, wind: [0, 0.1, 0.2], wave: 0.6 })],
  [6.8, pose({ hip: [0.6, 14.4, -2], hr: [2, 26, -4], cr: [4, 18, -2], nr: [0, 8, -6], fl: [8.4, 3.4, -14], fr: [-8.4, 3.4, -14], tl: [10, 92, 0], tr: [-14, 92, 0], kl: [0.5, -0.5, 1], kr: [-0.5, -0.5, 1], ...DEAD, hl: [19, 10, 14], hd: [-17, 17, 18], ...POST, gr: [-8, -86, 3], hurt: 6, slide: 0.8, wind: [0, 0.6, -0.2], wave: 0.7 })],
  [8, pose({ hip: [1.4, 11, 0], hr: [6, 76, -4], cr: [0, 6, 0], nr: [6, -20, 0], fl: [8.4, 4.4, -20], fr: [-7.4, 4.4, -20], tl: [12, 118, 0], tr: [-14, 118, 0], ...DEAD, hl: [25, 5, 24], hd: [-13, 5, 31], ...POST, gr: [-8, -84, 4], hurt: 6.6, slide: 0.5, wind: [0.1, 0.6, -0.5], wave: 0.8 })],
  [9.4, pose({ hip: [1.4, 9.6, 0], hr: [6, 80, -4], cr: [0, 2, 0], nr: [34, -24, 0], fl: [9.4, 4, -22], fr: [-9.4, 4, -20], tl: [24, 124, 0], tr: [-36, 122, 0], kl: [0.5, 0, 0.8], kr: [-0.9, 0, 0.6], ...DEAD, hl: [25, 4, 18], hd: [-12, 4, 36], ...POST, gr: [-8, -84, 5], hurt: 7.2, slide: 0.6, wind: [0.4, -0.2, 0.2], wave: 0.95 })],
];
/** Im Ausholen erwischt: der Arm gibt nach, und der Stein kommt herunter – auf den eigenen Schädel. Einen Augenblick steht er noch. */
const CROWNED: Key[] = [
  [0, pose(RAISED, { ...DEAD, off: 0, hd: [-12, 55, -3], gr: [194, -40, 166], hurt: 3.6, spray: 0.7 })],
  [0.9, pose(RAISED, { hip: [0, 23.4, -3], cr: [-4, 0, 0], nr: [4, -10, 0], ...DEAD, off: 0, hd: [-14, 57, 2], gp: [-13, 55, 4], gr: [144, -34, 174], hl: [20, 40, 14], hurt: 4, spray: 0.9 })],
  [1.7, pose({ hip: [0, 17.6, -1], hr: [0, 14, 0], cr: [0, 26, 0], nr: [0, 26, 0], fl: [9, 4, 7], fr: [-9, 4, -5], tl: [26, 0, 0], tr: [-30, 0, 0], ...DEAD, off: 0, hl: [24, 27, 6], hd: [-24, 29, 4], gp: [-12, 42.5, 9], gr: [90, 4, 186], hurt: 4.4, spray: 1.3, slide: 0.2, wind: [0, 1, 0], wave: 0.3 })],
  [2.6, pose({ hip: [0.6, 19.4, -2], hr: [0, 8, -3], cr: [0, 18, -4], nr: [0, 20, 0], fl: [9, 4, 7], fr: [-9, 4, -5], tl: [26, 0, 0], tr: [-30, 0, 0], ...DEAD, hl: [20, 18, 6], hd: [-20, 17, 4], gp: [-12, 44, 7], gr: [90, 2, 175], hurt: 5, slide: 0.2, wind: [0, 0, 0], wave: 0.5 })],
  [4.4, pose({ hip: [-0.8, 19, -2], hr: [0, 8, 4], cr: [0, 19, 5], nr: [0, 22, 0], fl: [9, 4, 7], fr: [-9, 4, -5], tl: [26, 0, 0], tr: [-30, 0, 0], ...DEAD, hl: [19.4, 17, 7], hd: [-20, 16, 5], gp: [-13, 42.6, 7], gr: [90, 4, 187], hurt: 5.4, slide: 0.2, wind: [0, 0, 0], wave: 0.7 })],
  [5.4, pose({ hip: [0, 14.6, -2], hr: [0, 22, 0], cr: [0, 20, 2], nr: [0, 20, 0], fl: [8.4, 3.4, -13], fr: [-8.4, 3.4, -13], tl: [10, 86, 0], tr: [-14, 86, 0], kl: [0.5, -0.5, 1], kr: [-0.5, -0.5, 1], ...DEAD, hl: [20, 11, 10], hd: [-20, 10, 9], gp: [-12, 34, 14], gr: [90, 2, 182], hurt: 5.8, slide: 0.3, wind: [0, 0.4, 0], wave: 0.8 })],
  [6.6, pose({ hip: [0, 11, 0], hr: [0, 76, 0], cr: [0, 6, 0], nr: [0, -10, 0], fl: [8.4, 4.4, -20], fr: [-8.4, 4.4, -20], tl: [12, 118, 0], tr: [-14, 118, 0], ...DEAD, hl: [25, 5, 20], hd: [-25, 5, 24], gp: [-9, 24.4, 24], gr: [76, 5, 180], hurt: 6.4, slide: 0.4, wind: [0, 0.7, -0.5], wave: 0.9 })],
  [7.8, pose({ hip: [0, 9.6, 0], hr: [0, 80, 0], cr: [0, 2, 0], nr: [0, -14, 0], fl: [9.4, 4, -22], fr: [-9.8, 4, -20], tl: [24, 124, 0], tr: [-36, 122, 0], kl: [0.5, 0, 0.8], kr: [-0.9, 0, 0.6], ...DEAD, hl: [26, 4, 14], hd: [-25, 4, 28], gp: [-9, 22, 23], gr: [66, 3, 180], hurt: 7, slide: 0.5, wind: [0.4, -0.2, 0.2], wave: 1 })],
];
/** Eine Explosion: sie hebt ihn aus dem Stand, die Reifen springen, der Stein bricht entzwei und regnet neben ihm herab */
const WRECK: Part = { ...DEAD, worn: 1, stowed: 1 };
const BLASTED: Key[] = [
  [0, pose({ hip: [0, 24, -4], hr: [-10, -16, 5], cr: [-6, -14, 0], nr: [0, 16, 0], fl: [8.6, 8, 7], fr: [-8.4, 5, 0], tl: [18, -18, 0], tr: [-22, 0, 0], ...WRECK, hl: [21, 42, 10], hd: [-21, 44, 8], gp: [-18, 38, 8], gr: [20, -100, -30], lp: [-18, 42, 6], lr: [14, -110, -40], hurt: 4, spray: 0.8, slide: 1, wind: [0, 0.4, 1], wave: 0.1 })],
  [1.4, pose({ hip: [0, 28, -11], hr: [-12, -50, 8], cr: [0, -18, 4], nr: [0, 22, 0], fl: [9, 21, 9], fr: [-7.6, 14, 7], tl: [18, -56, 0], tr: [-20, -36, 0], ...WRECK, hl: [23, 47, -3], hd: [-22, 51, -5], gp: [-26, 44, 4], gr: [40, -160, -70], lp: [-22, 48, -12], lr: [30, -190, -20], hurt: 5, spray: 1.4, slide: 1, wind: [0.2, -0.2, 1.3], wave: 0.4 })],
  [2.8, pose({ hip: [0, 23, -19], hr: [-14, -88, 6], cr: [0, -10, 0], nr: [0, 14, 0], fl: [9, 32, -3], fr: [-8, 27, 1], tl: [18, -104, 0], tr: [-20, -86, 0], ...WRECK, hl: [24, 34, -28], hd: [-23, 37, -31], gp: [-31, 26, 0], gr: [70, -250, -120], lp: [-27, 42, -31], lr: [50, -280, 0], hurt: 5.6, slide: 0.9, wind: [0.2, 0.6, 0.9], wave: 0.7 })],
  [4, pose({ hip: [0, 10.4, -25], hr: [-15, -86, 0], cr: [0, 4, 0], nr: [0, 16, 0], fl: [10, 24, -10], fr: [-9, 21, -6], tl: [20, -100, 0], tr: [-24, -92, 0], ...WRECK, hl: [27, 11, -38], hd: [-25, 11, -42], gp: [-36, 6, -5], gr: [96, -336, -164], lp: [-32, 17, -45], lr: [66, -338, 0], hurt: 6.2, slide: 0.8, wind: [0, 1, 0.3], wave: 0.1 })],
  [5, pose({ hip: [0, 11.4, -27], hr: [-16, -78, 0], cr: [0, 5, 0], nr: [0, 20, 0], fl: [10.6, 12, -4], fr: [-9.6, 9, -4], tl: [28, -84, 0], tr: [-30, -78, 0], ...WRECK, hl: [27, 8, -31], hd: [-25, 7, -45], gp: [-38, 3.4, -7], gr: [104, -357, -178], lp: [-36, 3.6, -51], lr: [76, -357, 0], hurt: 6.6, slide: 1, wind: [0, 0.6, 0], wave: 0.3 })],
  [6.4, pose({ hip: [0, 9.2, -28], hr: [-17, -83, 0], cr: [0, 0, 0], nr: [-26, 8, 0], fl: [12.6, 4, -5], fr: [-8.4, 4, -10], tl: [46, -78, 0], tr: [-34, -44, 0], kl: [0.8, 0, 0.5], kr: [-0.4, 0, 1], ...WRECK, hl: [26, 3.4, -29], hd: [-18, 3.4, -51], gp: [-38, 2.6, -7], gr: [106, -360, -180], lp: [-36, 2.6, -51], lr: [80, -360, 0], hurt: 7.2, slide: 0.9, wind: [0.6, -0.2, 0.2], wave: 0.5 })],
];

/** Der Reifen, der gesprungen ist: er schnellt davon, überschlägt sich, rollt noch ein Stück und kreiselt aus */
const HOOP: Pose[] = [
  [0, 28, 0, 0],
  [4, 38, 60, 10],
  [8, 43, 130, 24],
  [12, 40, 205, 40],
  [16, 29, 280, 58],
  [20, 13, 350, 76],
  [22, 12, 395, 100],
  [25, 9, 440, 128],
  [27, 5, 452, 150],
  [28, 2.4, 446, 165],
  [28.6, 1.6, 450, 172],
].map(([z, y, a, yaw]) => pose({ ...DEAD, solo: 1, gm: 2, gp: [0, y, -z], gr: [yaw, a - 90, 0] }));

function moves(): Partial<Record<MoveName, Move>> {
  const ready = (f: number): Pose => loom({ hip: [0.4 - 0.8 * f, 20.6 + 0.7 * f, -2], cr: [0, 15 - 3 * f, 0], nr: [0, -18, 0], hl: [19, 26 + 2 * f, 14], el: [1, -0.6, -0.2], gp: [-15, 12 + 0.6 * f, 11], gr: [34, -106 - 5 * f, -34], slide: 0.5 + 0.3 * f, wave: f * 0.3 });
  const still = ready(0);
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight((ph) => trudge(ph, 0.76)) },
    rennen: { dirs: 8, poses: eight(trudge) },
    bereit: { dirs: 3, poses: [still, ready(1)] },
    hoch: { dirs: 3, poses: [LIFT, RAISED, pose(RAISED, { cr: [-18, -13, 7], gp: [-12.4, 54.6, -5], gr: [14, -146, -14], hl: [18.4, 34, 17], wave: 0.35 })] },
    hieb: { dirs: 3, poses: [pose(CHOP, { trail: RAISED }), pose(SLAMMED, { trail: CHOP }), pose(SLAMMED, { hip: [0.8, 17.2, 4.2], wave: 0.95, slide: 0.4 }), loom({ hip: [0, 19.4, 1], hr: [2, 14, 0], cr: [2, 22, 0], nr: [0, -28, 0], fl: [8.8, 4, 9], fr: [-8.6, 4, -6], gm: 2, gp: [-13, 21, 20], gr: [40, -34, -34], er: [-1, -0.2, 0], hl: [19.6, 17, 3], wave: 0.2 }), pose(still, { gp: [-15, 10, 11.6], gr: [36, -86, -36] })] },
    quer: { dirs: 3, poses: [loom({ hip: [-0.4, 21, -2.4], hr: [-16, 6, 0], cr: [-18, 13, 2], nr: [28, -18, 0], gm: 2, gp: [-21, 32, 5], gr: [-30, -70, 30], hl: [16, 24, 16], slide: 0.7 }), COILED, pose(COILED, { hr: [-33, 8, 0], cr: [-42, 12, 5], nr: [66, -18, 0], gp: [-22, 22, -12], gr: [-124, -18, 70], wave: 0.35 })] },
    schwung: { dirs: 3, poses: [pose(MID, { trail: COILED }), pose(SWEPT, { trail: MID }), pose(SWEPT, { cr: [38, 22, -6], gr: [82, 4, 76], gp: [13, 17.4, 19], wave: 0.95 }), loom({ hip: [0.8, 20, 0], hr: [12, 10, 0], cr: [12, 20, -2], nr: [-20, -24, 0], gm: 2, gp: [-9, 24, 21], gr: [40, -40, 20], hl: [20, 18, 0], wave: 0.2 }), pose(still, { gp: [-15, 10, 11.6], gr: [36, -86, -36] })] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.6 }), between(RIGHT, still, 0.55), pose(LEFT, { spray: 0.6 }), between(LEFT, still, 0.55), pose(GUTTED, { spray: 0.6 }), between(GUTTED, still, 0.5)] },
    todR: { dirs: 5, poses: film(BACK, [0, 0.8, 1.6, 2.4, 3.2, 3.9, 4.6, 5.1, 5.6, 6.4, 7, 7.6]) },
    todK: { dirs: 5, poses: film(KNEES, [0, 0.9, 1.8, 2.6, 3.6, 4.5, 5.4, 6.1, 6.8, 7.4, 8, 8.7, 9.4]) },
    todM: { dirs: 5, poses: film(CROWNED, [0, 0.5, 0.9, 1.3, 1.7, 2.2, 2.6, 3.5, 4.4, 4.9, 5.4, 6, 6.6, 7.2, 7.8]) },
    todX: { dirs: 5, poses: film(BLASTED, [0, 0.7, 1.4, 2.1, 2.8, 3.4, 4, 4.5, 5, 5.7, 6.4]) },
    hut: { dirs: 5, poses: HOOP },
  };
}

export const KOLOSS = new Figur('ko', { rennen: 1.09, gehen: 0.83 }, moves, dress);
