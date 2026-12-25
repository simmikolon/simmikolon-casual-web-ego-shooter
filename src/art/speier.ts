// Der Speier der Arenen: ein Wasserspeier, der vom Kreuzgang abgebrochen ist – und sein Stück Gesims gleich mitgenommen hat. Darauf
// hockt er noch immer wie eh und je, die Krallen um die Kante, und die Steinflügel mühen sich, das alles in der Luft zu halten. Im
// Maul steckt das alte Bleirohr. Früher kam Regen heraus, jetzt Galle. Wenn er speit, sieht man sie leuchtend den Hals hinaufsteigen.
//
// Er ist aus Stein: bewegt sind nur Flügel, Hals, Kiefer und Schwanz, der Rest sitzt starr auf dem Sims (carry() kippt beides
// zusammen). Ist die Hälfte seines Lebens weg, bricht der linke Flügel ab (worn = 1; das Bruchstück selbst: solo = 1). Fällt er, geht
// das Leuchten aus, er ist wieder nur Stein, stürzt ab und zerbricht. Was dabei abbricht, fliegt nach der Uhr (toss): stowed sagt, was
// lose ist (WINGS, HEAD, BODY, LEDGE), wave und slide, seit wie vielen Bildern (Flügel, Rumpf und Sims, der Kopf für sich).
//
// Sonst heißen die Felder: lp, lr = der linke und der rechte Flügel (Schlag, nach hinten, Knick am Handgelenk, in Grad),
// gp, gr = das Gesims, slide = so weit ist die Galle gestiegen (0..1), wave = Phase von Schwanz und Tropfen.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, bones, eight, Figur, pose, spray, TAU, type Build, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, cross, dot, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';

const STONE = ramp('#101317', '#20262c', '#363e45', '#505a60', '#6e797b', '#909993', '#b3b8aa');
const SOOT = ramp('#08090c', '#111318', '#1b1f25', '#2a3036', '#3d454a', '#545d60');
const LICHEN = ramp('#14130a', '#2a2712', '#45401b', '#665d28', '#867b3a', '#a39a58');
export const SLIME = ramp('#0a1407', '#15290c', '#264813', '#3f6f19', '#65a024', '#97cf3c');
const LEAD = ramp('#0a1312', '#132824', '#20433b', '#336457', '#508a77', '#7eb39d');
const IRON = ramp('#0d0908', '#1d1411', '#33211a', '#52352a', '#744f3d');
/** was leuchtet: die Galle im Rohr, in den Rissen und in den Augen */
const GALL = emi('#c8ff4a'),
  GALL_LOW = emi('#6fd326'),
  HOLE: Col = 0x06080a;

const K = 0.86;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [3.4, -0.6, 0], shoulder: [5.8, 11, 1.4], left: [0, 0, 0], right: [0, 0, 0], knee: 1, hand: 1, arm: 1.1 };
/** So hoch schwebt er über dem Boden (def.fly): im Leben ist das der Nullpunkt der Bilder, im Tod fällt er von dort herunter */
const HOVER = 14 / K;
/** Was lose ist (Pose.stowed) */
const WINGS = 1,
  HEAD = 2,
  BODY = 4,
  LEDGE = 8;

// ---------------------------------------------------------------- Stein

/** Verwitterter Stein: Poren, Risse, Flechten; wo der Regen nicht hinkommt, sitzt der Ruß */
const stone =
  (seed: number) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.45 + seed * 7 + 40), Math.floor(s.y * 0.45 + s.z * 0.3 + seed * 3 + 40)),
      m = noise(Math.floor(s.x + seed * 11 + 60), Math.floor(s.y + s.z * 0.6 + 60));
    if (n > 0.84) s.ramp = LICHEN;
    else if (n < 0.2) s.l -= 0.13;
    if (m > 0.92) s.l -= 0.2;
    else if (m < 0.06) s.l += 0.12;
    if (Math.abs(Math.sin(s.x * 0.33 + seed + 1.5 * Math.sin(s.y * 0.36 + seed * 2))) < 0.06) s.l -= 0.2;
  };
/** ... und wo ihm die Galle herunterlief, ist er grün */
const slimed =
  (seed: number, where: (s: Spot) => boolean) =>
  (s: Spot): void => {
    stone(seed)(s);
    if (where(s) && noise(Math.floor(s.x * 0.7 + seed + 50), Math.floor(s.y * 0.16 + seed + 50)) > 0.36) {
      s.ramp = SLIME;
      s.l += 0.05;
    }
  };

/** Drehung zurück in Grad (yaw, pitch, roll) */
function angles(m: M3): V3 {
  const g = 180 / Math.PI;
  return [Math.atan2(m[2][0], m[2][2]) * g, Math.asin(Math.max(-1, Math.min(1, -m[2][1]))) * g, Math.atan2(m[0][1], m[1][1]) * g];
}

/** Ein Bruchstück fliegt: von `from` mit `vel` (Bildpunkte je Bild), bis es liegt (r = so dick ist es). k = 0..1, 1 = es liegt */
function toss(from: V3, vel: V3, r: number, t: number): { at: V3; k: number } {
  const g = 2.5;
  const fall = Math.max(0.01, (vel[1] + Math.sqrt(Math.max(0, vel[1] * vel[1] + 2 * g * Math.max(0, from[1] - r)))) / g);
  const u = Math.min(t, fall),
    slip = Math.min(2, Math.max(0, t - fall)) * 0.3;
  return { at: [from[0] + vel[0] * (u + slip), Math.max(r, from[1] + vel[1] * u - (g * u * u) / 2), from[2] + vel[2] * (u + slip)], k: Math.min(1, t / fall) };
}

/** Ein Sprung im Stein, gezackt: so weit ist x von ihm entfernt, wenn er längs y läuft */
const jag = (x: number, y: number, seed: number): number => Math.abs(x - 1.5 * Math.sin(y * 0.8 + seed) - 1.1 * Math.sin(y * 1.9 + seed * 2));
/** ... und solange er lebt, steht die Galle darin: am Brustbein und am Rückgrat klafft er und leuchtet, daran sieht man ihn im Dunkeln (lit 0..1) */
const split =
  (seed: number, lit: number, base: (s: Spot) => Col | void) =>
  (s: Spot): Col | void => {
    const w = jag(s.x, s.y, seed);
    if (lit > 0 && Math.abs(s.nz) > 0.25) {
      if (w < 0.7 + 0.7 * lit) return GALL;
      if (w < 1.7 + 0.8 * lit) return GALL_LOW;
    }
    const c = base(s);
    if (w < 1 && Math.abs(s.nz) > 0.25) return HOLE;
    return c;
  };

// ---------------------------------------------------------------- Seine Teile

/** Ein Flügel: zwei Platten aus Stein, am Handgelenk geknickt, darauf die Finger. W = Achsen, root = die Schulter, a = Schlag, zurück, Knick */
function wing(p: Puppet, s: 1 | -1, W: M3, root: V3, a: V3, lit: number, stump = false): void {
  const L1 = 12.5 * K,
    L2 = 19 * K,
    CH = 17 * K;
  const g = Math.PI / 180;
  const span = (flap: number, back: number): V3 => turn(W, [s * Math.cos(flap * g) * Math.cos(back * g), Math.sin(flap * g), -Math.cos(flap * g) * Math.sin(back * g)]);
  const hang = turn(W, norm([0, -0.94, -0.36]));
  const frame = (u: V3): M3 => {
    const c = norm(sub(hang, mul(u, dot(hang, u))));
    return [u, mul(c, -1), cross(u, mul(c, -1))];
  };
  const group = 60 + s;
  const web = (seed: number, len: number) => (o: Spot): Col | void => {
    stone(seed)(o);
    // durch jede Haut geht ein Sprung
    const w = jag(o.y + CH * 0.1, o.x, seed);
    if (w < 0.75) return lit > 0 ? (lit > 0.8 ? GALL : GALL_LOW) : STONE[0];
    // zu den Fingern hin gewölbt, unten dünn und dunkel
    const u = (o.x / len + 0.5) * 2;
    o.l += 0.1 * Math.cos((u - Math.floor(u)) * TAU) + 0.07;
    if (o.y < -CH * 0.28) o.l -= 0.06;
  };
  const u1 = span(a[0], a[1]),
    M1 = frame(u1);
  if (stump) {
    // abgebrochen: ein Stück Knochen und ein Zacken von der Haut
    p.limb(root, add(root, mul(u1, L1 * 0.5)), 1.9 * K, 1.5 * K, W[2], STONE, { group, tex: (o) => (o.t > 0.86 ? void (o.l += 0.2) : stone(20)(o)) });
    p.box(M1, add(root, mul(u1, L1 * 0.2)), [0, -CH * 0.16, 0], [L1 * 0.2, CH * 0.17, 0.7], STONE, { group, clip: (x, y) => y > -CH * 0.02 - (L1 * 0.2 - x) * 0.9, tex: stone(21) });
    return;
  }
  const w = add(root, mul(u1, L1));
  const u2 = span(a[0] - a[2], a[1] + a[2] * 0.45),
    M2 = frame(u2);
  const tip = add(w, mul(u2, L2));
  // die Häute: unten gebogte Kanten
  const inner = (x: number): number => CH * (0.94 - 0.24 * Math.sin((x / L1 + 0.5) * Math.PI)),
    outer = (x: number): number => {
      const t = x / L2 + 0.5;
      return CH * (1 - t) * (0.66 + 0.42 * Math.abs(Math.cos(t * TAU * 0.98)));
    };
  p.box(M1, root, [L1 / 2, -CH / 2, 0], [L1 / 2, CH / 2, 0.75], STONE, { group, clip: (x, y) => y > CH / 2 - inner(x), tex: web(22, L1) });
  p.box(M2, w, [L2 / 2, -CH / 2, 0], [L2 / 2, CH / 2, 0.75], STONE, { group, clip: (x, y) => y > CH / 2 - outer(x), tex: web(23, L2) });
  // die Knochen
  const bone = (from: V3, to: V3, r0: number, r1: number): void => p.limb(from, to, r0 * K, r1 * K, W[2], STONE, { group: group + 4, tex: (o) => void (o.l += 0.1) });
  bone(root, w, 1.9, 1.5);
  bone(w, tip, 1.5, 0.6);
  bone(w, add(w, turn(M2, [0.5, -CH * 0.98, 0])), 1, 0.5);
  bone(w, add(w, turn(M2, [L2 * 0.5, -CH * 0.5, 0])), 0.9, 0.5);
  // der Daumen: eine Kralle
  bone(w, add(w, add(mul(u1, 1.2 * K), turn(W, v(0, 4, 1.6)))), 1.1, 0.4);
}

/** Der Kopf: halb Hund, halb Teufel, das Maul immer offen – darin das Rohr. base = wo der Hals ansetzt. */
/** (der Kopf ist größer, als er zu diesem Leib gehört: ein Bildhauer weiß, dass man ihn von unten sieht) */
const HK = K * 1.2;
const u = (x: number, y: number, z: number): V3 => [x * HK, y * HK, z * HK];
function head(p: Puppet, N: M3, base: V3, open: number, lit: number, cheeks: number): void {
  const o = (x: number, y: number, z: number): V3 => at(N, base, u(x, y, z));
  p.ball(N, base, u(0, 5.6, 8.4), u(5.6, 4.8, 5.8), STONE, { group: 30, tex: stone(1) });
  // Schnauze und Kiefer
  p.ball(N, base, u(0, 5, 14), u(3.9, 2.5, 4.8), STONE, { group: 31, tex: (s) => (s.nz > 0.55 && s.ny > 0.05 && Math.abs(Math.abs(s.x) - 1.5) < 0.7 ? HOLE : stone(2)(s)) });
  const J = times(N, rot(0, open, 0)),
    j = o(0, 2.8, 8.6);
  p.ball(J, j, u(0, -1, 4.6), u(3.5, 1.5, 5), STONE, { group: 32, tex: slimed(3, (s) => Math.abs(s.x) < 2.4 && s.nz + s.ny * -0.6 > 0.1) });
  // der Rachen
  p.ball(N, base, u(0, 2.8, 11), u(3, 1.7, 3.6), [HOLE], { group: 33, tex: () => (lit > 0.55 ? GALL_LOW : HOLE) });
  for (const s of [1, -1]) {
    // Fänge, oben zwei, unten zwei
    p.limb(o(s * 2.6, 3.6, 16), o(s * 2.7, 1.3, 16.4), 0.9 * HK, 0.35 * HK, N[2], STONE, { group: 34, tex: (t) => void (t.l += 0.3) });
    p.limb(at(J, j, u(s * 2.4, 0, 8.2)), at(J, j, u(s * 2.6, 2.4, 8.6)), 0.8 * HK, 0.35 * HK, N[2], STONE, { group: 34, tex: (t) => void (t.l += 0.3) });
    // Augen: tief unter der Braue
    p.ball(N, base, u(s * 2.9, 7.2, 12), u(1.6, 1.4, 1.5), [HOLE], { group: 35, tex: () => (lit > 0 ? (lit > 0.5 ? GALL : GALL_LOW) : HOLE) });
    p.limb(o(s * 0.8, 7.9, 13.6), o(s * 4.8, 9.6, 11.4), 1.3 * HK, 1.2 * HK, N[2], STONE, { group: 36, tex: (t) => void (t.l += 0.08) });
    // Ohren wie Blätter, Hörner nach hinten
    p.ball(times(N, rot(s * 24, 0, s * -28)), o(s * 6.8, 7, 7), [0, 0, 0], u(3.4, 1.7, 0.9), STONE, { group: 37, tex: (t) => void (Math.abs(t.y) < 0.6 ? (t.l -= 0.2) : 0) });
    const a = o(s * 3, 9.4, 8.4),
      b = o(s * 5.2, 13, 6.4),
      c = o(s * 5.6, 16, 1.8);
    p.limb(a, b, 1.7 * HK, 1.3 * HK, N[2], SOOT, { group: 38, tex: (t) => void (Math.floor(t.t * 4) % 2 ? (t.l += 0.16) : 0) });
    p.limb(b, c, 1.3 * HK, 0.4 * HK, N[2], SOOT, { group: 38, tex: (t) => void (Math.floor(t.t * 4) % 2 ? (t.l += 0.16) : 0) });
    // steht die Galle bis zum Hals, bläht es ihm die Backen
    if (cheeks > 0) p.ball(N, base, u(s * 4, 3.6, 10.4), u(2.6 * cheeks, 2.8 * cheeks, 3 * cheeks), STONE, { group: 39, tex: (t) => (noise(Math.floor(t.x * 0.9 + 30), Math.floor(t.y * 0.9 + 30)) > 0.74 ? GALL_LOW : void 0) });
  }
  // das Bleirohr, grün vor Alter
  p.tube(N, base, u(0, 2.7, 15), 1.9 * HK, 4.4 * HK, LEAD, { group: 40, tex: (s) => (s.nz > 0.7 ? (Math.hypot(s.x, s.y) < 1.15 * HK ? (lit > 0 ? GALL : HOLE) : void (s.l += 0.2)) : void (Math.abs(s.z - 2.6 * HK) < 0.6 ? (s.l += 0.2) : 0)) });
}
/** Mitte des Kopfs und Ende des Rohrs, gemessen vom Halsansatz */
const SKULL = u(0, 5, 10),
  SPOUT = u(0, 2.7, 19.6);

/** Das Stück Gesims: oben eine Platte, darunter die Kehle mit dem Fries, hinten und unten abgerissen. half = nur eine Hälfte (nach dem Aufprall) */
function ledge(p: Puppet, G: M3, g: V3, half: 0 | 1 | -1 = 0): void {
  const cut = (x: number, y: number): boolean => !half || x * half > 0.6 * Math.sin(y * 1.7 + 1);
  const run = (s: Spot): boolean => Math.abs(s.x + 1) < 4.5 * K && (s.nz > 0.5 || s.ny > 0.5);
  p.box(G, g, v(0, 2.6, 0), v(11, 1.7, 8.4), STONE, { group: 70, clip: (x, y) => cut(x, y), tex: slimed(11, run) });
  p.box(G, g, v(0, -0.6, 0.2), v(9.6, 1.7, 7.4), STONE, {
    group: 71,
    clip: (x, y) => cut(x, y),
    tex: (s) => {
      // der Fries: Vierpässe, einer neben dem anderen
      const x = (((s.x + 40) % 5) + 5) % 5;
      if (s.nz > 0.6 && Math.abs(s.y) < 1.2 && (Math.abs(x - 2) < 1.1 || (Math.abs(x - 2) < 2 && Math.abs(s.y) < 0.6))) return SOOT[1];
      slimed(12, run)(s);
    },
  });
  // darunter ist es roh: Bruchsteine und Mörtel
  for (const [x, z, r] of [[-6, 2, 3.2], [-1.6, 3.4, 3], [3.4, 1.6, 3.6], [7, 3, 2.4], [-3, -3.4, 3.4], [4, -4, 3]]) {
    if (half && x * half < 0) continue;
    p.ball(G, g, v(x, -2.4, z), v(r, 1.9, r * 0.9), SOOT, { group: 72, tex: stone(13 + x) });
  }
  // der Eisenanker, mit dem es in der Mauer saß
  if (half <= 0) p.limb(at(G, g, v(-4.4, 0.6, -6)), at(G, g, v(-5.4, 1.4, -11.6)), 0.9 * K, 0.8 * K, G[1], IRON, { group: 73 });
}

/** Rumpf, Beine, Arme und Schwanz: starr wie am ersten Tag */
function trunk(p: Puppet, q: Pose, B: ReturnType<typeof bones>): void {
  const { H, hip, C, waist } = B;
  const vein = q.off ? 0 : 0.45 + 0.55 * q.slide;
  p.ball(H, hip, v(0, 0.4, 0), v(6, 5, 5.8), STONE, { group: 2, tex: stone(4) });
  p.ball(C, waist, v(0, 4.6, 0.4), v(6, 6.4, 5.4), STONE, { group: 2, tex: split(5, vein, stone(5)) });
  p.ball(C, waist, v(0, 10.4, 0.8), v(7.4, 6, 6), STONE, {
    group: 3,
    tex: (s) => {
      // eingemeißelte Rippen, dazwischen Ruß; vorn lief es ihm die Brust hinunter
      s.l += 0.08;
      if (Math.abs(s.x) > 1.2 && s.nz > -0.2 && Math.sin(s.y * 1.5 + Math.abs(s.x) * 0.5) > 0.7) s.l -= 0.26;
      return split(6, vein, slimed(6, (o) => Math.abs(o.x) < 2.4 * K && o.nz > 0.3))(s);
    },
  });
  // Zacken den Rücken hinunter
  for (const y of [1, 5, 9, 13]) p.limb(at(C, waist, v(0, y, -4.4)), at(C, waist, v(0, y + 2, -9)), 1.6 * K, 0.4 * K, C[1], SOOT, { group: 4, tex: (s) => void (s.l += 0.12) });
  for (const l of B.legs) {
    const gr = l.left ? 10 : 14;
    p.limb(l.j, l.k, 4.4 * K, 3.5 * K, l.front, STONE, { group: gr, tex: stone(7 + l.s) });
    p.limb(l.k, l.a, 3.1 * K, 2.2 * K, l.front, STONE, { group: gr + 1, tex: stone(9 + l.s) });
    // die Zehen greifen über die Kante
    for (const x of [-2.2, 0, 2.2]) p.limb(at(l.T, l.a, v(x * 0.5, -1.2, 1)), at(l.T, l.a, v(x, -2.2, 5.6)), 1.4 * K, 0.7 * K, l.T[1], STONE, { group: gr + 2, tex: (s) => (s.t > 0.8 ? SOOT[1] : void 0) });
  }
  for (const a of B.arms) {
    const gr = a.left ? 20 : 24;
    p.limb(a.sh, a.e, 3.2 * K, 2.4 * K, C[2], STONE, { group: gr, tex: stone(15 + a.s) });
    p.limb(a.e, a.hand, 2.5 * K, 1.8 * K, C[2], STONE, { group: gr, tex: stone(17 + a.s) });
    for (const x of [-1.9, 0, 1.9]) p.limb(add(a.hand, turn(H, v(x * 0.5, 0, 0))), add(a.hand, turn(H, v(x, -1.2, 3))), 1.4 * K, 0.6 * K, H[1], STONE, { group: gr + 1, tex: (s) => (s.t > 0.8 ? SOOT[1] : void 0) });
  }
  // der Schwanz pendelt hinter dem Sims, am Ende eine Pfeilspitze
  let a = at(H, hip, v(0, -1, -4.6));
  const sway = Math.sin(q.wave * TAU) * (q.off ? 0 : 1);
  for (let i = 0; i < 6; i++) {
    const u = i / 5;
    const b = add(a, turn(H, v(1.6 * sway * u + 2.4 * u, [-1.4, -0.6, 0.6, 2, 3, 3.2][i], [-3.4, -3.4, -3, -2.2, -1, 0.6][i])));
    p.limb(a, b, (1.9 - 0.2 * i) * K, (1.7 - 0.2 * i) * K, H[1], STONE, { group: 5, tex: stone(19) });
    a = b;
  }
  p.ball(H, a, v(0, 1.4, 0.4), v(2.4, 2.8, 0.9), SOOT, { group: 6, tex: (s) => void (s.l += 0.1) });
}

// ---------------------------------------------------------------- Das Ganze

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = SLIME;
  p.sparks = [GALL, GALL_LOW];
  const B = bones(q, BUILD);
  const { C, waist, neck, N, G, g } = B;
  // die Flügel sitzen am Rücken, kippen aber nur halb so weit wie der Rumpf, der sich vorbeugt
  const lean = times(C, rot(0, -42, 0));
  const root = (s: number): V3 => at(C, waist, v(s * 4, 12.4, -3.4));

  // ---- nur der Flügel, der davonwirbelt
  if (q.solo === 1) {
    wing(p, 1, G, g, q.lp, 0);
    return p;
  }
  const lost = q.stowed;
  const t = q.wave;
  const vein = q.off ? 0 : 0.45 + 0.55 * q.slide;
  // (birst auch das Sims, dann reißt es ihn in der Luft auseinander; sonst ist er nur am Boden zerschellt)
  const blast = lost & LEDGE ? 1 : 0.55;

  // ---- das Gesims
  if (lost & LEDGE)
    for (const s of [1, -1] as const) {
      const o = toss(add(g, [s * 1.5, 0, 0]), [s * 1.5, 1.6, s * 0.7], 4 * K, t);
      ledge(p, times(rot(s * 16 * o.k, 0, s * -9 * o.k), G), o.at, s);
    }
  else ledge(p, G, g);

  // ---- der Rumpf: ganz – oder ein Haufen Steine
  if (lost & BODY) {
    const N1 = 22;
    for (let i = 0; i < N1; i++) {
      const a = i * 2.4,
        up = i / (N1 - 1),
        r = [4.4, 2.6, 3.4, 1.8, 3][i % 5] * K;
      const from = add(mix(B.hip, neck, up), [Math.cos(a) * 5.5, 0, Math.sin(a) * 5]);
      const o = toss(from, [Math.cos(a) * (1.2 + 0.5 * (i % 4)), blast * (1 + 5 * up) + 0.7 * (i % 3), Math.sin(a) * (1.2 + 0.5 * (i % 3)) - 0.6], r * 0.8, t);
      const M = rot(a * 57 + 150 * o.k * noise(i, 6), 210 * o.k * (noise(i, 7) - 0.4), 40 * noise(i, 8));
      if (i % 3) p.box(M, o.at, [0, 0, 0], [r * 1.15, r * 0.8, r], STONE, { tex: stone(i) });
      else p.ball(M, o.at, [0, 0, 0], [r * 1.3, r * 0.9, r], STONE, { tex: stone(i) });
    }
  } else trunk(p, q, B);

  // ---- die Flügel
  for (const s of [1, -1] as const) {
    const gone = s > 0 && q.worn;
    const a = s > 0 ? q.lp : q.lr;
    if (gone || (lost & WINGS && !(lost & BODY))) wing(p, s, lean, root(s), [Math.max(10, a[0] * 0.6), a[1], 0], 0, true);
    else if (!(lost & WINGS)) wing(p, s, lean, root(s), a, vein);
    if (gone || !(lost & WINGS)) continue;
    // abgebrochen: er kippt zur Seite weg und liegt dann flach
    const o = toss(root(s), [s * (lost & BODY ? 4 * blast : 2.4), lost & BODY ? 5 * blast : 1, lost & BODY ? s * 1.2 : 1.4 - s * 0.5], 13 * K, t);
    const e = o.k * o.k;
    // (nicht platt: er steht auf den Fingern wie ein Zelt, so sieht man noch, was er war)
    const A = angles(lean),
      Z: V3 = [s * -24, 16 - 4 * s, 0];
    wing(p, s, rot(A[0] + (Z[0] - A[0]) * e, A[1] + (Z[1] - A[1]) * e, A[2] + (Z[2] - A[2]) * e), o.at, [a[0] * (1 - e) - 14 * e, a[1] * (1 - e) + 8 * e, a[2] * (1 - e) + 12 * e], 0);
  }

  // ---- Hals und Kopf
  const lit = q.off ? 0 : q.fire ? 1 : 0.2 + 0.8 * q.slide;
  const open = 14 + (q.off ? 0 : 16 * q.slide + (q.fire ? 14 : 0));
  const from = at(C, waist, v(0, 13.4, 1.4));
  if (lost & HEAD) {
    // der Hals ist durch: eine rohe Bruchfläche
    if (!(lost & BODY)) p.limb(from, mix(from, at(N, neck, v(0, 4, 4.6)), 0.4), 4.2 * K, 3.8 * K, C[2], STONE, { group: 28, tex: (s) => (s.t > 0.8 ? void (s.l += noise(Math.floor(s.x + 30), Math.floor(s.z + 30)) > 0.5 ? 0.24 : 0.04) : stone(24)(s)) });
    const u = q.slide;
    if (q.hurt > 6 && u < 8 && !(lost & BODY)) {
      // was ihm bis zum Hals stand, schießt heraus, erst hoch, dann nur noch in Stößen
      const top = mix(from, at(N, neck, v(0, 4, 4.6)), 0.4),
        h = [15, 21, 19, 14, 17, 10, 12, 6][Math.floor(u)] * K;
      const jet = add(top, [0.8 * Math.sin(u * 2), h, 0]);
      p.limb(top, jet, 2.5 * K, 1.5 * K, C[2], [GALL], { group: 92, tex: (s) => (noise(Math.floor(s.x + 20), Math.floor(s.t * 6 - u * 3 + 60)) > 0.42 ? GALL : GALL_LOW) });
      // oben zerfällt der Strahl und regnet ringsum herunter
      for (let i = 0; i < 26; i++) {
        const c = noise(i, 3 + u),
          a = i * 2.4 + u;
        const out = (1 + 8 * c) * K;
        p.drops.push({ at: add(jet, [Math.cos(a) * out, (5 * noise(i, 9 + u) - 1.1 * c * c * h) * 1, Math.sin(a) * out]), size: c < 0.45 ? 2 : 1 });
      }
    }
    const o = toss(at(N, neck, SKULL), lost & BODY ? [-2.6, 5.4 * blast, 1.6] : [q.hurt > 6 ? -2.4 : -0.9, q.hurt > 6 ? 8 : 0.4, 2], 4.6 * K, u);
    // er überschlägt sich und bleibt auf der Backe liegen, die Schnauze zur Seite
    const M = times(rot(-58 * o.k, 150 * o.k * (1 - o.k), 78 * o.k), times(N, rot(0, -angles(N)[1] * o.k, 0)));
    head(p, M, sub(o.at, turn(M, SKULL)), 14, 0, 0);
  } else {
    const to = at(N, neck, v(0, 4, 5));
    const up = Math.min(1, Math.max(0, (q.slide - 0.35) / 0.5));
    p.limb(from, to, 4.4 * K, 3.5 * K, C[2], STONE, { group: 28, tex: (s) => (!q.off && q.slide > 0.35 && Math.abs(s.t - up) < 0.3 && noise(Math.floor(s.x * 0.9 + 30), Math.floor(s.y * 0.9 + 30)) > 0.55 ? GALL_LOW : (s.nz > 0.4 ? slimed(24, (o) => Math.abs(o.x) < 1.8) : stone(24))(s)) });
    // ein Kloß wandert den Hals hinauf
    if (!q.off && q.slide > 0.3 && !q.fire) p.ball(N, mix(from, to, up), [0, 0, 0], v(5, 4.6, 5), STONE, { group: 28, tex: (s) => (noise(Math.floor(s.x * 0.9 + 50), Math.floor(s.y * 0.9 + 50)) > 0.56 ? GALL_LOW : void 0) });
    head(p, N, neck, open, lit, q.off ? 0 : Math.max(0, (q.slide - 0.7) / 0.3));
  }

  // ---- was aus dem Rohr kommt
  if (lost & BODY) {
    // ... und was noch in ihm war, wenn er birst
    const u = q.fire;
    if (u) {
      if (u < 3) for (let i = 0; i < 7; i++) p.ball(C, at(C, waist, v(0, 8, 0)), v(Math.cos(i * 0.9) * 5 * u, Math.sin(i * 0.9) * 5 * u, (i % 3) * 3 - 3), v(4.2 - u, 4.2 - u, 4), [GALL], { group: 93, tex: (s) => (s.nz + s.ny > 0.7 ? GALL : GALL_LOW) });
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4,
          w = (4 + 9 * noise(i, 1)) * u * K;
        p.drops.push({ at: add(at(C, waist, v(0, 8, 0)), [Math.cos(a) * w, Math.sin(a * 1.3) * w * 0.8 - u * u, Math.sin(a) * w]), size: i % 3 && u < 3 ? 2 : 1 });
      }
    }
    return p;
  }
  p.muzzle = at(N, neck, SPOUT);
  if (q.fire) {
    const far = q.fire - 1;
    for (const [d, r] of far ? [[9, 1.5], [15, 1]] : [[1, 2.6], [4.6, 3], [9, 2]]) p.ball(N, p.muzzle, v(noise(d, 1) - 0.5, -0.02 * d * d, d), v(r, r, r * 1.3), [GALL], { group: 90, tex: (s) => (s.nz + s.ny > 0.5 ? GALL : GALL_LOW) });
    for (let i = 0; i < 9; i++) p.drops.push({ at: at(N, p.muzzle, v((noise(i, 1) - 0.5) * (8 + 6 * far), (noise(i, 2) - 0.62) * (8 + 6 * far), 3 + noise(i, 3) * 13)), size: noise(i, 4) > 0.5 && !far ? 2 : 1 });
  } else if (!q.off && !(lost & HEAD)) {
    // es tropft immer
    const d = (q.wave * 2) % 1;
    p.ball(rot(0, 0, 0), add(p.muzzle, [0, -1.5 - 15 * d * d, 0]), [0, 0, 0], [0.9, 1.1 + 0.6 * d, 0.9], [GALL], { group: 91 });
  }
  if (q.hurt > 0) {
    const o = at(C, waist, v(-3, 9, 5.4));
    p.wounds.push({ at: o, r: q.hurt * K });
    if (q.spray > 0) spray(p, C, o, q.spray, 13);
  }
  return p;
}

// ---------------------------------------------------------------- Haltungen

/** Wie er sitzt, seit er gemeißelt wurde */
const PERCH: Part = {
  hip: [0, 19.4, -3.4], hr: [0, 20, 0], cr: [0, 22, 0], nr: [0, -38, 0],
  fl: [7.2, 11, 2], fr: [-7.2, 11, 2], tl: [26, 0, 0], tr: [-26, 0, 0], kl: [1, 0.4, 0.55], kr: [-1, 0.4, 0.55],
  gm: 2, gp: [0, 4.6, 0.6], gr: [0, 0, 0], al: 0, ar: 0, hl: [4, 11, 8.4], hd: [-4, 11, 8.4], el: [1, -0.1, -0.5], er: [-1, -0.1, -0.5],
  lp: [34, 12, 14], lr: [34, 12, 14],
};
const sit = (...o: Part[]): Pose => pose(PERCH, ...o);

/** Er und sein Sims, zusammen verschoben und gekippt (yaw, pitch, roll) – alles an ihm ist aus einem Stück. alone = nur er, das Sims bleibt */
function carry(q: Pose, by: V3, tilt: V3, alone = false): Pose {
  const R = rot(...tilt),
    P: V3 = [0, 14, 0];
  const go = (o: V3): V3 => add(add(P, turn(R, sub(o, P))), by),
    spin = (o: V3): V3 => angles(times(R, rot(...o)));
  return { ...q, hip: go(q.hip), hr: spin(q.hr), fl: go(q.fl), fr: go(q.fr), tl: spin(q.tl), tr: spin(q.tr), hl: go(q.hl), hd: go(q.hd), ...(alone ? null : { gp: go(q.gp), gr: spin(q.gr) }) };
}

/** Ein Flügelschlag: oben gestreckt, abwärts mit Kraft, aufwärts geknickt; beim Abschlag hebt es ihn */
function beat(ph: number, big = 1): { wings: Part; lift: number } {
  const c = Math.cos(ph * TAU),
    s = Math.sin(ph * TAU);
  const a: V3 = [26 + 36 * big * c, 12 - 10 * s, 14 - 30 * big * s];
  return { wings: { lp: a, lr: [...a] }, lift: -1.7 * big * Math.cos((ph - 0.08) * TAU) };
}
/** In der Luft: tilt = wohin er sich legt, der Kopf bleibt dabei auf dem Spieler */
function hover(ph: number, tilt: V3, ...o: Part[]): Pose {
  const { wings, lift } = beat(ph);
  const q = sit(wings, { wave: ph, nr: [0, -38 - tilt[1], -tilt[2] * 0.8] }, ...o);
  return carry(q, [0, 2.4 + lift, 0], [tilt[0], tilt[1], tilt[2] + 2 * Math.sin(ph * TAU + 1)]);
}

function moves(): Partial<Record<MoveName, Move>> {
  const seat = (ph: number, side: number): Pose => hover(ph, [side * 8, 2, side * -17]);
  /** Ausholen: der Kopf geht zurück, die Flügel stellen sich auf, die Galle steigt */
  const gorge = (k: number, ph: number): Pose => {
    const { lift } = beat(ph);
    const f: V3 = [30 + 34 * k + 8 * Math.cos(ph * TAU), 12 + 10 * k, 14 - 20 * k + 10 * Math.sin(ph * TAU)];
    return carry(sit({ lp: f, lr: [...f], wave: ph, slide: k, cr: [0, 22 - 20 * k, 0], nr: [0, -38 + 18 * k, 0] }), [0, 2.4 + lift * 0.5, -1.4 * k], [0, -10 * k, 0]);
  };
  const spat = (o: Part, by: V3, pitch: number): Pose => carry(sit(o), by, [0, pitch, 0]);
  const hurt = (o: Part, by: V3, tilt: V3): Pose => carry(sit(o), add(by, [0, 2.4, 0]), tilt);
  // ---- Sterben: alles hier beginnt in der Luft, HOVER über dem Boden
  const DEAD: Part = { off: 1, slide: 0, wave: 0 };
  const stiff: Part = { lp: [52, 14, 6], lr: [44, 10, 10] };
  return {
    // er hängt in der Luft; ab und zu sieht er sich nach beiden Seiten um
    wache: { dirs: 8, poses: [0, 0.25, 0.5, 0.75].map((ph) => hover(ph, [0, 0, 0])).concat([hover(0.1, [0, 0, 0], { nr: [44, -34, 8] }), hover(0.6, [0, 0, 0], { nr: [-44, -34, -8] })]) },
    // zurück: er lehnt sich nach hinten
    gehen: { dirs: 8, poses: eight((ph) => hover(ph, [0, -13, 0])) },
    rennen: { dirs: 8, poses: eight((ph) => hover(ph, [0, 15, 0])) },
    // zur Seite: Bild 0–7 zu seiner Linken, 8–15 zu seiner Rechten
    seit: { dirs: 3, poses: eight((ph) => seat(ph, 1)).concat(eight((ph) => seat(ph, -1))) },
    bereit: { dirs: 3, poses: [hover(0.1, [0, 0, 0]), hover(0.6, [0, 0, 0])] },
    zielen: { dirs: 3, poses: [gorge(0.15, 0.1), gorge(0.38, 0.4), gorge(0.56, 0.7), gorge(0.74, 0), gorge(0.9, 0.3), gorge(1, 0.45)] },
    feuer: {
      dirs: 3,
      poses: [
        spat({ fire: 1, slide: 0.3, cr: [0, 40, 0], nr: [0, -52, 0], lp: [4, -14, 10], lr: [4, -14, 10], wave: 0.2 }, [0, 4, 2], 9),
        spat({ fire: 2, slide: 0.1, cr: [0, 36, 0], nr: [0, -46, 0], lp: [-14, -4, 24], lr: [-14, -4, 24], wave: 0.4 }, [0, 4.4, -1], 2),
        spat({ cr: [0, 26, 0], nr: [0, -40, 0], lp: [10, 6, 40], lr: [10, 6, 40], wave: 0.7 }, [0, 3, -1.6], -5),
      ],
    },
    treffer: {
      dirs: 8,
      poses: [
        hurt({ nr: [34, -30, 14], lp: [62, 20, 4], lr: [8, 24, 40], hurt: 3, spray: 0.6, wave: 0.2 }, [2, 1, -3], [-26, -8, 16]),
        hurt({ nr: [14, -36, 6], lp: [46, 14, 10], lr: [20, 16, 30], hurt: 3, wave: 0.4 }, [1, 0, -1.4], [-12, -4, 8]),
        hurt({ nr: [-34, -30, -14], lp: [8, 24, 40], lr: [62, 20, 4], hurt: 3, spray: 0.6, wave: 0.6 }, [-2, 1, -3], [26, -8, -16]),
        hurt({ nr: [-14, -36, -6], lp: [20, 16, 30], lr: [46, 14, 10], hurt: 3, wave: 0.8 }, [-1, 0, -1.4], [12, -4, -8]),
        hurt({ nr: [0, -8, 0], cr: [0, 34, 0], lp: [66, 30, 0], lr: [66, 30, 0], hurt: 3.4, spray: 0.6, wave: 0.1 }, [0, -2, -4], [0, -16, 0]),
        hurt({ nr: [0, -24, 0], cr: [0, 28, 0], lp: [44, 20, 8], lr: [44, 20, 8], hurt: 3.4, wave: 0.3 }, [0, -1, -2], [0, -8, 0]),
      ],
    },
    // wieder Stein: er erstarrt mitten im Schlag, fällt senkrecht, sitzt – und dann bricht ihm der Kopf ab
    todK: {
      dirs: 5,
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((i) => {
        const y = [HOVER, HOVER + 1, HOVER - 1.5, HOVER * 0.45, 0][Math.min(4, i)];
        const broke = Math.max(0, i - 4);
        const q = sit(DEAD, stiff, { off: i < 1 ? 0 : 1, hurt: 3.4, spray: i < 1 ? 0.6 : i < 2 ? 1.1 : 0, stowed: (i >= 4 ? WINGS : 0) | (i >= 8 ? HEAD : 0), wave: broke, slide: Math.max(0, i - 8), nr: [i === 6 ? 4 : i === 7 ? 9 : 0, [-38, -38, -38, -38, -36, -36, -30, -18][i] ?? -14, i === 7 ? -6 : 0] });
        return carry(q, [0, y, 0], [0, i === 1 || i === 2 ? -4 : 0, i === 3 ? 3 : i === 4 ? -2 : 0]);
      }),
    },
    // rücklings: er kippt vom Sims und zerschellt wie eine umgestoßene Statue; das Sims bleibt heil
    todR: {
      dirs: 5,
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
        const pitch = [-8, -24, -46, -72][i] ?? -96,
          y = [HOVER, HOVER + 1, HOVER - 1, HOVER * 0.4][i] ?? -6;
        const broke = i < 4 ? 0 : i - 3.6;
        const q = sit(DEAD, stiff, { off: i < 1 ? 0 : 1, hurt: 4, spray: i < 1 ? 0.6 : i < 2 ? 1.2 : 0, stowed: i >= 4 ? WINGS | HEAD | BODY : 0, wave: broke, slide: broke });
        const o = carry(q, [0, y, -3 - Math.min(4, i) * 2.6], [0, pitch, 0], true);
        // das Sims fällt für sich
        const f = Math.min(1, i / 3);
        return { ...o, gp: [-22 * f, 4.6 + HOVER * (1 - f * f), 1 + 7 * f], gr: [-34 * f, f < 1 ? -14 * f : 0, f < 1 ? 20 * f : 0] as V3 };
      }),
    },
    // die Galle stand ihm bis zum Hals: es sprengt ihm den Kopf ab, eine Fontäne lang schwebt der Rest noch
    todM: {
      dirs: 5,
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => {
        const y = [HOVER, HOVER, HOVER + 1, HOVER + 0.4, HOVER - 2, HOVER * 0.4, 0][Math.min(6, i)];
        const q = sit(DEAD, { lp: [64, 22, -4], lr: [64, 22, -4] }, { off: i < 1 ? 0 : 1, hurt: 6.4, slide: i < 1 ? 1 : i, stowed: (i >= 1 ? HEAD : 0) | (i >= 6 ? WINGS : 0), wave: Math.max(0, i - 6), cr: [0, 8, 0], nr: [0, -46, 0] });
        return carry(q, [0, y, -1], [0, i < 5 ? -8 : 0, i === 3 ? 5 : i === 4 ? 9 : i === 5 ? 4 : 0]);
      }),
    },
    // eine Explosion: es bleibt kein Stein auf dem anderen
    todX: { dirs: 5, poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => carry(sit(DEAD, stiff, { stowed: WINGS | HEAD | BODY | LEDGE, wave: 0.3 + i, slide: 0.3 + i, hurt: 3, spray: i < 3 ? 0.7 + 0.5 * i : 0, fire: i < 3 ? i + 1 : 0 }), [0, HOVER, 0], [0, -6, 0])) },
    // der Flügel, der abgebrochen ist: er trudelt herunter wie ein Blatt, nur schwerer
    hut: {
      dirs: 5,
      poses: ([[0, 40, 0, 0, 0], [3, 45, 40, 30, 40], [7, 46, 80, 70, 100], [11, 41, 120, 100, 160], [15, 32, 170, 80, 220], [18, 20, 210, 50, 290], [21, 8, 240, 70, 340], [22, 2.4, 250, 82, 360], [23, 1.8, 254, 70, 360], [23.4, 1.6, 254, 70, 360]] as number[][]).map(([z, y, yaw, pitch, roll]) => pose({ ...DEAD, solo: 1, gm: 2, gp: [0, y, -z], gr: [yaw, pitch, roll], lp: [6, 0, 8] })),
    },
  };
}

export const SPEIER = new Figur('sp', { rennen: 1, gehen: 1, seit: 1 }, moves, dress);
