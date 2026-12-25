// Der Feuerteufel: So nannte man ihn schon zu Lebzeiten, denn er hat halbe Dörfer angezündet. Dafür kam er auf den Scheiterhaufen – und das
// war das Schönste, was ihm je passiert ist. Er brennt noch immer. Den Pfahl trägt er auf dem Rücken, wo man ihn angekettet hat, vom
// Büßerhemd sind ein paar Fetzen übrig, und die Lippen sind weg: Seitdem grinst er. Will er werfen, greift er über die Schulter an die
// lodernde Spitze des Pfahls und holt sich eine Handvoll.
//
// Ist die Hälfte seines Lebens weg, bricht der Pfahl ab (worn = 1; das brennende Ende selbst: solo = 1). Fällt er, geht er aus: Er wird grau
// und zerfällt zu Asche – oder der Pfahl rammt sich in den Boden, und er hängt wieder da, wo man ihn hingestellt hat.
//
// Skelett und Posen: figur.ts. Waffe trägt er keine; was frei wird, heißt hier: slide = so groß ist der Feuerball (0..1, bis 0,3 nur ein
// Flämmchen auf der Hand), gp = wo er schwebt, wenn er nicht auf der rechten Hand sitzt (gr[0] = 1), gr[1] = seit wie vielen Bildern es ihn
// zerlegt, gr[2] = so weit zieht die Flamme
// beim Drehsprung einen Reif um ihn. lp = [Feuer am Pfahl, Hörner aus Feuer, Glut im Leib], lr = [so weit ist das Maul offen, so grau ist er schon, so brennt er
// lichterloh] (alles 0..1). stowed = was entzwei ist (ASHES, BLOWN). solo = 2: der Feuerball allein, wie er fliegt.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, bones, eight, Figur, film, kneeAxes, LIMP, loop, pose, RUN, TAU, toss, WALK, type Build, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, cross, mix, mul, noise, norm, Puppet, rot, sub, turn, type M3, type Spot, type V3 } from './puppe';

/** Holzkohle – und was sie ist, wenn die Glut heraus ist */
const CHAR = ramp('#07070a', '#111015', '#1c1a1f', '#2a2729', '#3b3634', '#534b45', '#736759');
const ASH = ramp('#141413', '#282726', '#403e3b', '#5a5752', '#757168', '#918c80');
const SHIRT = ramp('#150f0d', '#2e221b', '#503f31', '#786350', '#9c8569', '#b8a183');
const WOOD = ramp('#0f0a08', '#22170f', '#3a281a', '#563e27', '#735637', '#90704a');
const IRON = ramp('#0b0a0d', '#1a191e', '#2d2c33', '#45444d', '#63616b', '#8f8c95');
/** Glut und Feuer, von außen nach innen */
const FIRE: Col[] = [emi('#7a1606'), emi('#c83208'), emi('#ff6d12'), emi('#ffb12c'), emi('#ffeb9a')];
/** ... und der Feuerball: dunkler, denn er ist groß und kommt nah heran */
const BRIM: Col[] = [emi('#5e0f04'), emi('#a82606'), emi('#e2500c'), emi('#fb8c1c'), emi('#ffd366')],
  COAL: Col = emi('#4a0d05');
const TOOTH: Col[] = [0x2c2119, 0xd2c096, 0x9a8662];
/** Zahn an Zahn, dazwischen ein Spalt. x = quer über das Gesicht */
const teeth = (x: number, c: number): Col => TOOTH[(((x * 0.55 + 20.32) % 1) + 1) % 1 < 0.36 ? 0 : c];
const SMEAR: Col[] = [emi('#7a1606'), emi('#c83208'), emi('#ff6d12'), emi('#ffb12c')];

/** Zu Asche zerfallen; in Stücke gesprengt */
const ASHES = 1,
  BLOWN = 2;

const K = 1.14;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
/** ... und der Kopf ist etwas zu groß für den dürren Leib */
const S = K * 1.42;
const h = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];
const BUILD: Build = { k: K, hip: [3.4, -1.2, 0], shoulder: [7.4, 16, 0], left: [0, 0, 0], right: [0, 0, 0], knee: 2.2, hand: 1.9, arm: 1.2 };
const ID: M3 = rot(0, 0, 0);

// ---------------------------------------------------------------- Kohle, Leinen, Holz

/** Verkohlte Haut: aufgesprungen in Schollen wie ein Scheit, das lange im Feuer lag. heat = so viele Fugen glühen (0..1) */
const char =
  (seed: number, heat = 0) =>
  (s: Spot): Col | void => {
    const a = Math.atan2(s.nx, s.nz) * 1.5 + seed;
    const u = s.y * 0.2 + Math.sin(a * 2 + seed) * 0.3 + seed,
      w = a + Math.floor(u) * 0.5;
    const fu = u - Math.floor(u),
      fw = w - Math.floor(w);
    if (fu < 0.24 || fw < 0.2) {
      if (heat > 0 && noise(Math.floor(u) + seed, Math.floor(w) * 3) < heat) return FIRE[s.f > 0.6 ? 2 : 1];
      s.l -= 0.22;
    } else if (fu < 0.46) s.l += 0.1;
  };

/** Der Riss, durch den man die Glut sieht: vom Hals bis in den Bauch, mit Ästen (Raum des Oberkörpers, [x, y, x, y, Breite]) */
const RIFT = [
  [1, 17, -1.8, 13.8, 0.7],
  [-1.8, 13.8, 1.5, 10.8, 1.1],
  [1.5, 10.8, -0.9, 7.2, 1],
  [-0.9, 7.2, 0.9, 3.4, 0.7],
  [-1.8, 13.8, -4.8, 14.8, 0.6],
  [1.5, 10.8, 4.4, 11.6, 0.6],
  [-0.9, 7.2, -3.2, 5.8, 0.5],
] as const;
const rift = (x: number, y: number): number => {
  let best = 9;
  for (const [ax, ay, bx, by, w] of RIFT) {
    const dx = bx - ax,
      dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t) / w);
  }
  return best;
};
/** Rumpf: Rippen unter der Kohle, davor der Riss. c = Mitte des Teils, hot = so hell glüht er */
const trunk =
  (c: V3, hot: number) =>
  (s: Spot): Col | void => {
    const x = s.x / K + c[0],
      y = s.y / K + c[1];
    if (s.nz > 0 && hot > 0.05) {
      const d = rift(x, y) / (0.55 + 0.6 * hot);
      if (d < 0.5) return FIRE[hot > 0.6 ? 3 : 2];
      if (d < 1.05) return FIRE[hot > 0.4 ? 2 : 1];
      if (d < 1.5) return FIRE[hot > 0.4 ? 1 : 0];
      if (d < 2) s.l -= 0.25;
    } else if (s.nz > 0 && rift(x, y) < 1.3) return CHAR[0];
    // die Rippen
    const u = (((y + Math.abs(x) * 0.4 + 20) / 2.9) % 1 + 1) % 1;
    if (u < 0.36) s.l -= 0.2;
    else if (u < 0.6) s.l += 0.1;
  };

/** Leinen, angesengt: zum Rand hin braun, dann schwarz */
const linen =
  (seed: number, burnt = 0) =>
  (s: Spot): Col | void => {
    const n = noise(Math.floor(s.x * 0.45 + seed * 3 + 20), Math.floor(s.y * 0.4 + seed + 20));
    if (Math.sin(s.y * 0.9 + s.x * 0.6 + seed) > 0.72) s.l -= 0.16;
    if (n > 0.82 - burnt) s.ramp = CHAR;
  };

/** Der Pfahl: Maserung, zur Spitze hin verkohlt. top = ab hier ist er schwarz, ab hier glüht er (0..1 entlang) */
const post =
  (black: number, red: number, hot: number) =>
  (s: Spot): Col | void => {
    const a = Math.atan2(s.nx, s.nz);
    const g = Math.sin(a * 5 + Math.sin(s.y * 0.13) * 1.6);
    const edge = 0.05 * Math.sin(a * 3 + 1);
    if (s.t > red + edge && hot > 0.1) {
      const f = (((s.y * 0.3 + a * 0.8) % 1) + 1) % 1;
      if (f < 0.42) return FIRE[hot > 0.5 && s.t > red + edge + 0.06 ? 3 : 2];
    }
    if (s.t > black + edge) {
      s.ramp = CHAR;
      const f = (((s.y * 0.24 + Math.floor(a * 1.4) * 0.37) % 1) + 1) % 1;
      if (f < 0.25) s.l -= 0.2;
      return;
    }
    if (g > 0.6) s.l -= 0.18;
    else if (g < -0.7) s.l += 0.08;
  };

/** Kettenglieder: hell, dunkel, hell */
const chain = (s: Spot): Col | void => {
  const a = Math.atan2(s.x, s.z);
  const u = (((a * 4.6) % 1) + 1) % 1;
  if (u < 0.34) s.l -= 0.34;
  else s.l += 0.16;
};

// ---------------------------------------------------------------- Feuer

/** Farbe einer Flamme: innen und unten hell, zum Rand und zur Spitze hin rot */
const flicker =
  (k: number, hot: number) =>
  (s: Spot): Col => {
    const f = s.f * 1.15 + hot * 0.2 - (k + s.t * 0.5) * 0.72;
    return FIRE[f > 1 ? 4 : f > 0.66 ? 3 : f > 0.24 ? 2 : f > -0.12 ? 1 : 0];
  };

/** Flammen: n Zungen aus einer Wurzel, die dorthin wehen, wohin d zeigt. size = 0..1,6; ph = Phase (0..1 geht rund) */
function fire(p: Puppet, base: V3, d: V3, size: number, ph: number, group: number, n = 4, wide = 1): void {
  if (size <= 0.05) return;
  const u = norm(d);
  const side = norm(cross(u, [0.25, 0.1, 1])),
    deep = cross(u, side);
  const r = 2.7 * Math.sqrt(size) * K;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.5,
      big = i === 0 ? 1 : 0.5 + 0.3 * noise(i, 2);
    const s = Math.sin((ph + i * 0.31) * TAU),
      c = Math.cos((ph + i * 0.31) * TAU);
    const out = i ? 0.75 * r * wide : 0;
    const L = (11.5 * big + 2 * s) * size * K;
    const o = add(base, add(mul(side, Math.cos(a) * out), mul(deep, Math.sin(a) * out)));
    const m = add(o, add(mul(u, L * 0.45), mul(side, (Math.cos(a) * 0.8 * (i ? 1 : 0) + 0.9 * c) * size * K))),
      e = add(o, add(mul(u, L), mul(side, (0.4 * Math.cos(a) * (i ? 1 : 0) - 1.8 * s) * size * K)));
    p.limb(o, m, r * (0.5 + 0.45 * big), r * 0.72 * big, [0, 0, 1], FIRE, { group, tex: flicker(i ? 0.12 : 0, size) });
    p.limb(m, e, r * 0.72 * big, 0.35, [0, 0, 1], FIRE, { group, tex: flicker(i ? 0.62 : 0.5, size) });
  }
  // Funken, die darüber davonfliegen
  if (size > 0.45)
    for (let i = 0; i < 3; i++) {
      const t = (ph + i / 3) % 1;
      p.drops.push({ at: add(base, add(mul(u, (8 + 13 * t) * size * K), mul(side, (4 * noise(i, 4) - 2 + 2.4 * Math.sin((t + i * 0.4) * TAU)) * K))), size: t < 0.5 ? 2 : 1 });
    }
}

/** Der Feuerball: ein Brocken Glut, um den es lodert. d = wohin die Zungen wehen, tail = wie lang */
function bolt(p: Puppet, c: V3, size: number, ph: number, d: V3, tail: number, group: number): void {
  const r = (1.4 + 5.4 * size) * K;
  const w = ph * TAU;
  p.ball(ID, c, [0, 0, 0], [r, r, r], BRIM, {
    group,
    tex: (s) => {
      // Schollen aus Kohle treiben darauf, dazwischen gleißt es (sonst wäre er im Spiel nur ein gelber Fleck)
      const n = Math.sin(s.x * 0.62 + w) + Math.sin(s.y * 0.7 - w + 1.6 * Math.sin(s.x * 0.45 + 1)) + 0.8 * Math.sin(s.z * 0.7 + s.x * 0.3 + w);
      if (n < -1.15) return COAL;
      const f = s.f * 0.9 + n * 0.2;
      return BRIM[f > 1.12 ? 4 : f > 0.84 ? 3 : f > 0.46 ? 2 : f > 0.16 ? 1 : 0];
    },
  });
  const u = norm(d);
  const n = 15;
  const lick = (k: number) => (s: Spot): Col => {
    const f = s.f * 0.8 - (k + s.t * 0.5) * 0.8;
    return BRIM[f > 0.52 ? 3 : f > 0.14 ? 2 : f > -0.24 ? 1 : 0];
  };
  for (let i = 0; i < n; i++) {
    // gleichmäßig über die Kugel verteilt, jede in ihrem eigenen Takt
    const y = 1 - (2 * (i + 0.5)) / n,
      a = i * 2.4 + 1.3;
    const q = Math.sqrt(1 - y * y);
    const dir: V3 = [Math.cos(a) * q, y, Math.sin(a) * q];
    const s = Math.sin((ph + i * 0.37) * TAU),
      // (oben lodert eine Zunge in der Mitte am höchsten: zwei gleich hohe außen wären Katzenohren)
      l = (0.3 + 0.2 * noise(i, 5) + 0.16 * s + (i ? 0 : 0.5)) * r;
    const o = add(c, mul(dir, r * 0.78)),
      m = add(o, add(mul(dir, l * 0.6), mul(u, l * (0.35 + 1.5 * tail)))),
      e = add(m, add(mul(dir, l * 0.1), mul(u, l * (0.6 + 3 * tail))));
    p.limb(o, m, r * 0.34, r * 0.22, [0, 0, 1], BRIM, { group, tex: lick(0.2) });
    p.limb(m, e, r * 0.22, 0.35, [0, 0, 1], BRIM, { group, tex: lick(0.62) });
  }
}

// ---------------------------------------------------------------- Seine Teile

/** Wo der Pfahl am Rücken sitzt (Raum des Oberkörpers): unten links heraus, oben über der rechten Schulter */
const FOOT: V3 = [7, -14, -6.2],
  TOP: V3 = [-10.4, 32, -5.6],
  /** so weit reicht er noch, wenn er abgebrochen ist (0..1) */
  STUB = 0.7;

/** Pfahl von unten (a) nach oben (b). stub = abgebrochen; heat = so glüht die Spitze */
function stake(p: Puppet, a: V3, b: V3, stub: boolean, heat: number, dead: number): void {
  // (was im Boden steckt, sieht man nicht)
  if (a[1] < 0) a = mix(a, b, Math.min(0.9, -a[1] / Math.max(1, b[1] - a[1])));
  const tip = stub ? mix(a, b, STUB) : b;
  const f: V3 = [0, 0, 1];
  const R = dead > 0.6 ? ASH : WOOD;
  if (a[1] > 1) p.limb(a, mix(a, tip, 0.09), 0.5, 2.1 * K, f, WOOD, { group: 80, tex: (s) => void (s.l -= 0.1) });
  p.limb(a[1] > 1 ? mix(a, tip, 0.08) : a, tip, 2.1 * K, 1.9 * K, f, R, { group: 80, tex: stub ? post(0.62, 0.86, heat) : post(0.6, 0.8, heat) });
  if (stub) {
    // die Bruchstelle: drei Splitter, dazwischen glimmt es
    const u = norm(sub(b, a)),
      x = norm(cross(u, f));
    p.ball(ID, tip, [0, 0, 0], v(1.5, 1.2, 1.5), FIRE, { group: 81, tex: () => (heat > 0.1 ? FIRE[heat > 0.5 ? 3 : 1] : CHAR[1]) });
    for (const [k, l] of [[-1.2, 3.4], [0.2, 5.2], [1.3, 2.4]]) p.limb(add(tip, mul(x, k * K)), add(tip, add(mul(x, k * 1.1 * K), mul(u, l * K))), 0.9 * K, 0.35, f, WOOD, { group: 82, tex: (s) => void (s.t > 0.4 ? (s.ramp = CHAR) : 0) });
  }
}

/** Der Kopf: verkohlt bis auf die Zähne. gape = so weit ist das Maul offen, eyes = so hell brennen die Augen */
function head(p: Puppet, N: M3, neck: V3, gape: number, eyes: number, R: Col[], horns: number, d: V3, ph: number): void {
  p.ball(N, neck, h(0, 6.4, -0.3), h(3.6, 3.5, 3.9), R, { group: 41, tex: char(2) });
  p.ball(N, neck, h(0, 4.9, 1.7), h(3.4, 3.9, 2.9), R, {
    group: 41,
    tex: (s) => {
      if (s.nz < -0.1) return;
      const x = Math.abs(s.x) / S,
        y = s.y / S;
      // die Augen: schräg nach außen hinauf – er freut sich
      const ex = x - 1.6,
        ey = y - 1.35 - ex * 0.5;
      if (Math.abs(ex) < 1.3 && ey < 0.7 && ey > -1.1) return eyes > 0.1 && Math.abs(ex) < 0.86 && ey > -0.66 && ey < 0.42 ? FIRE[eyes > 0.5 ? (ey > -0.3 ? 4 : 3) : 1] : CHAR[0];
      if (ey > 0 && ey < 1.6 && Math.abs(ex) < 1.5) s.l += 0.22;
      // wo die Nase war
      if (x < 0.6 && y < 0.4 && y > -0.6) return CHAR[0];
      // die obere Zahnreihe, von einem Ohr zum anderen: an den Enden zieht sie sich hoch
      const g = y + 1.5 - x * x * 0.2;
      if (g < 0.55 && g > -1.1) return g > 0.1 ? CHAR[0] : teeth(s.x / S, 1);
      if (g <= -1.1) return CHAR[0];
      if (x > 1.9 && y < 0) s.l -= 0.12;
    },
  });
  // der Rachen: ganz hinten glüht es
  if (gape > 0.08)
    p.ball(N, neck, h(0, 2.4 - gape * 1.4, 1.1), h(2.8, 0.8 + gape * 2.1, 2.3), CHAR, {
      group: 43,
      tex: (s) => {
        const d = Math.hypot(s.x / S / 1.9, (s.y / S + 0.4) / (0.5 + gape * 1.5));
        return eyes > 0.1 && d < 1 ? FIRE[d < 0.45 ? 3 : d < 0.75 ? 2 : 1] : CHAR[0];
      },
    });
  const a = 0.05 + gape * 0.75,
    c = Math.cos(a),
    s = Math.sin(a);
  const J: M3 = [N[0], turn(N, [0, c, s]), turn(N, [0, -s, c])];
  const hinge = at(N, neck, h(0, 2.9, 0));
  p.ball(J, hinge, h(0, -1.75, 2), h(3.1, 1.8, 2.8), R, {
    group: 44,
    tex: (o) => {
      const x = o.x / S,
        y = o.y / S;
      const g = y - x * x * 0.14;
      if (o.nz > 0 && g > 0.95) return CHAR[0];
      if (o.nz > 0 && g > 0.1) return teeth(x + 0.9, 2);
      o.l -= 0.04;
    },
  });
  // was von den Ohren blieb
  for (const k of [1, -1]) p.limb(at(N, neck, h(k * 3.3, 5.6, -0.4)), at(N, neck, h(k * 5.6, 7.2, -1.4)), 1.2 * S, 0.4, [0, 0, 1], R, { group: 45 });
  // die Hörner: zwei Flammen
  if (horns > 0.05)
    for (const k of [1, -1]) {
      const o = at(N, neck, h(k * 2.4, 8.7, -0.2));
      const w = Math.sin((ph + (k > 0 ? 0.3 : 0)) * TAU);
      const up = norm(add(mul(d, 0.4), turn(N, [k * 1.1, 0.7, 0])));
      const m = add(o, mul(up, 2.6 * S * horns)),
        e = add(m, mul(norm(add(mul(d, 0.8), turn(N, [-k * 0.3 + 0.15 * w, 1, 0]))), (3 + 0.7 * w) * S * horns));
      p.limb(o, m, 1.25 * S * (0.6 + 0.4 * horns), 0.95 * S * horns, [0, 0, 1], FIRE, { group: 46, tex: flicker(0.1, horns) });
      p.limb(m, e, 0.95 * S * horns, 0.35, [0, 0, 1], FIRE, { group: 46, tex: flicker(0.55, horns) });
    }
}

/** Zieht ihn an. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = [CHAR[0], CHAR[1], CHAR[2], CHAR[3], CHAR[4], CHAR[5]];
  p.sparks = [FIRE[2], FIRE[3]];
  if (q.solo === 2) {
    bolt(p, [0, 0, 0], q.slide, q.wave, q.wind, 0.95, 95);
    return p;
  }
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck, legs, arms } = B;
  const [torch, horns, hot] = q.lp,
    [gape, grey, blaze] = q.lr;
  const R = grey > 0.5 ? ASH : CHAR;
  const fw = turn(C, [0, 0, 1]),
    side = turn(C, [1, 0, 0]);
  const low = (o: V3, y: number): V3 => (o[1] < y ? [o[0], y, o[2]] : o);
  /** dorthin wehen seine Flammen */
  const draft: V3 = [q.wind[0], 1.15 + 0.3 * q.wind[1], q.wind[2]];

  if (q.solo === 1) {
    // ================================================================ nur das brennende Ende des Pfahls
    const u = turn(H, [0, 1, 0]);
    const a = add(hip, mul(u, -7 * K)),
      b = add(hip, mul(u, 7 * K));
    p.limb(low(a, 2), low(b, 2), 1.9 * K, 1.9 * K, [0, 0, 1], WOOD, { group: 80, tex: post(-1, 0.45, torch) });
    for (const k of [-1, 1]) p.limb(low(a, 2), low(add(a, add(mul(u, -3.4 * K), mul(turn(H, [1, 0, 0]), k * K))), 1), 1 * K, 0.35, [0, 0, 1], WOOD, { group: 82 });
    fire(p, low(b, 2), draft, torch, q.wave, 90);
    p.muzzle = b;
    return p;
  }
  if (q.stowed) {
    wreck(p, q, q.gr[1]);
    return p;
  }

  /** ein Fetzen Leinen: hängt, und der Zug hebt ihn an; das Ende ist schwarz und glimmt */
  const rag = (a: V3, n: number, l: number, r: number, ph: number, out: V3, group: number): void => {
    for (let i = 0; i < n; i++) {
      const w = Math.sin(q.wave * TAU - i * 1.1 + ph);
      const d = norm(add(add(mul(q.wind, 0.8), [0, -0.9, 0]), add(mul(out, 0.5 - i * 0.1), mul(side, 0.22 * w))));
      const b = low(add(a, mul(d, l * K)), 1);
      const last = i === n - 1;
      p.limb(a, b, (r - i * (r / (n + 1))) * K, (r - (i + 1) * (r / (n + 1))) * K, fw, SHIRT, {
        group,
        tex: (t) => {
          if (last && t.t > 0.86 && hot > 0.3) return FIRE[r > 2.45 ? 2 : 1];
          if (last && t.t > 0.34) t.ramp = CHAR;
          else t.l += w > 0.3 ? 0.1 : Math.floor(t.x * 0.8 + 20) % 2 ? -0.14 : 0;
        },
      });
      a = b;
    }
  };

  // ================================================================ Beine: dünn wie Äste, in den Gelenken glimmt es
  for (const { s, left, j, k, a, T, front: f } of legs) {
    const gr = left ? 10 : 20;
    p.limb(j, k, 3 * K, 1.9 * K, f, R, { group: gr, tex: char(7 + s) });
    p.ball(kneeAxes(j, k, a, f), k, v(0, 0, 0.5), v(2, 2.2, 1.9), R, { group: gr, tex: char(2 + s) });
    p.limb(k, a, 2 * K, 1.35 * K, f, R, { group: gr, tex: char(9 + s) });
    // (an der linken Fessel hängt noch das Eisen)
    if (left) p.limb(mix(k, a, 0.76), mix(k, a, 0.94), 2.2 * K, 2.2 * K, f, IRON, { group: gr + 3 });
    p.ball(T, a, v(0, -1.6, 1), v(1.9, 1.7, 3.4), R, { group: gr, tex: char(3) });
    for (const x of [-1.5, 0, 1.5]) p.limb(at(T, a, v(x, -1.9, 2.6)), low(at(T, a, v(x * 1.5, -2.9, 6.6 - Math.abs(x) * 0.5)), 0.7), 0.95 * K, 0.5, turn(T, [0, 1, 0]), R, { group: gr + 2 });
  }

  // ================================================================ Becken und was vom Büßerhemd darum hängt
  p.ball(H, hip, v(0, -0.6, 0), v(4.8, 3, 3.6), R, { group: 1, tex: char(1) });
  p.ball(H, hip, v(0, 0.4, 0), v(5.4, 2.5, 4.3), SHIRT, { group: 3, tex: linen(1) });
  {
    const back = turn(H, [0, 0, -1]),
      ahead = turn(H, [0, 0, 1]),
      out = turn(H, [1, 0, 0]);
    rag(at(H, hip, v(-2.2, -0.6, 3.4)), 3, 3.6, 2.5, 0, mul(ahead, 0.3), 4);
    rag(at(H, hip, v(1.8, -0.6, 3.5)), 4, 3.9, 2.6, 1, mul(ahead, 0.3), 4);
    rag(at(H, hip, v(4.6, -0.4, 0.4)), 3, 3.8, 2.3, 2, mul(out, 0.4), 5);
    rag(at(H, hip, v(-4.6, -0.4, 0)), 2, 3.8, 2.2, 3, mul(out, -0.4), 5);
    for (const x of [-2.6, 0.4, 3]) rag(at(H, hip, v(x, -0.4, -3.4)), 4, 3.6, 2.4, x, mul(back, 0.4), 6);
  }

  // ================================================================ Rumpf: ausgezehrt, vorn klafft der Riss
  const belly: V3 = [0, 5.4, 0.1],
    chest: V3 = [0, 12.2, 0.2];
  p.ball(C, waist, v(...belly), v(4, 5.4, 3.1), R, { group: 30, tex: trunk(belly, hot) });
  p.ball(C, waist, v(...chest), v(6.2, 5.6, 4.3), R, { group: 30, tex: trunk(chest, hot) });
  p.ball(C, waist, v(0, 16, -0.6), v(7.4, 2.5, 3.2), R, { group: 30, tex: char(4) });
  // das Hemd: nur über der linken Schulter hält es noch
  const jag = (y: number): number => 1.1 * Math.sin(y * 1.1) + 0.7 * Math.sin(y * 2.7 + 1);
  p.ball(C, waist, v(0.4, 13, 0), v(7, 6.2, 5), SHIRT, {
    group: 33,
    clip: (x, y, z) => x / K > 2.6 + jag(y / K) - (z < 0 ? 3.4 : 0) && y > -3.4 * K,
    tex: (s) => {
      const e = s.x / K - (2.6 + jag(s.y / K) - (s.z < 0 ? 3.4 : 0));
      if (e < 0.7 && hot > 0.3) return FIRE[1];
      if (e < 1.8) s.ramp = CHAR;
      else linen(3)(s);
    },
  });
  p.ball(C, waist, v(7.2, 16.4, 0), v(3.3, 2.9, 3.6), SHIRT, { group: 33, tex: linen(4) });
  rag(at(C, waist, v(5.8, 10.4, 2.4)), 2, 3.4, 2.1, 2, mul(side, 0.3), 34);

  // ================================================================ der Pfahl, und die Kette, die ihn hält
  const foot = at(C, waist, v(...FOOT)),
    top = at(C, waist, v(...TOP));
  stake(p, foot, top, !!q.worn, torch, grey);
  for (const [y, tilt] of [[13.4, -0.34], [7, 0.26]])
    p.ball(C, waist, v(0, 11.8, -1.3), v(7, 7.6, 7), IRON, { group: 36, tex: chain, clip: (x, yy, z) => Math.abs(yy / K + 11.8 - y - (x / K) * tilt * (z > 0 ? 1 : -1)) < 1.05 });
  // ein Ende hängt lose
  {
    let a = at(C, waist, v(-5.6, 9, 3));
    for (let i = 0; i < 4; i++) {
      const b = low(add(a, mul(norm(add([0.12 * Math.sin(q.wave * TAU - i), -1, 0], mul(q.wind, 0.25))), 2.3 * K)), 1);
      p.limb(a, b, 0.95 * K, 0.95 * K, fw, IRON, { group: 37, tex: (t) => void (t.l += i & 1 ? 0.2 : -0.12) });
      a = b;
    }
  }
  const flameAt = q.worn ? add(mix(foot, top, STUB), mul(norm(sub(top, foot)), 1.5 * K)) : top;
  fire(p, flameAt, draft, torch * (q.worn ? 0.62 : 1), q.wave, 90, q.worn ? 3 : 5);

  // ================================================================ Kopf
  p.limb(at(C, waist, v(0, 15.4, 0)), at(N, neck, v(0, 3, 0.4)), 2.2 * K, 1.9 * K, [0, 0, 1], R, { group: 40, tex: char(6) });
  head(p, N, neck, gape, q.off ? 0 : 0.3 + 0.7 * hot, R, horns, draft, q.wave);

  // ================================================================ Arme: lang, und die Finger glühen bis zum zweiten Glied
  const palm: V3[] = [];
  for (const { s, left, sh, e, hand, M } of arms) {
    const gr = left ? 60 : 70;
    if (!left) p.ball(C, sh, [0, 0, 0], v(2.8, 2.8, 2.9), R, { group: gr, tex: char(1) });
    p.limb(sh, e, 2.3 * K, 1.7 * K, fw, R, { group: gr, tex: char(3 + s) });
    p.ball(C, e, [0, 0, 0], v(1.8, 1.8, 1.8), R, { group: gr, tex: char(2 + s) });
    p.limb(e, hand, 1.9 * K, 1.4 * K, fw, R, { group: gr, tex: char(5 + s) });
    if (left) p.limb(sh, mix(sh, e, 0.62), 2.8 * K, 2.7 * K, fw, SHIRT, { group: gr + 3, tex: (t) => void (t.t > 0.7 + 0.12 * Math.sin(Math.atan2(t.nx, t.nz) * 4) ? (t.ramp = CHAR) : linen(5)(t)) });
    p.ball(M, hand, v(0, 0.4, 0), v(2.1, 2, 1.4), R, { group: gr });
    for (const [x, l] of [[-1.9, 0.86], [-0.6, 1], [0.8, 0.98], [2.4 * s, 0.66]]) {
      const thumb = l < 0.8;
      const a = at(M, hand, v(x * 0.8, thumb ? 0 : 1.3, 0.2)),
        b = low(at(M, hand, v(x * 1.5, (thumb ? 1.8 : 3.8) * l, thumb ? 1.8 : 0.4)), 1),
        c = low(at(M, hand, v(x * 1.7, (thumb ? 4 : 6.8) * l, thumb ? 3 : 2.4)), 0.6);
      p.limb(a, b, 0.85 * K, 0.8 * K, fw, R, { group: gr + 1 });
      p.limb(b, c, 0.85 * K, 0.4, fw, R, { group: gr + 2, tex: (o) => (hot > 0.25 && o.t > (left ? 0.5 : 0.1) ? FIRE[o.t > 0.6 ? 3 : 2] : undefined) });
    }
    palm.push(at(M, hand, v(0, 2.4, 1)));
  }

  // ================================================================ was er in der Hand hat
  if (q.slide > 0.03) {
    const big = q.slide > 0.3;
    const r = big ? (1.4 + 5.6 * q.slide) * K : 0;
    const c = mix(add(palm[1], [0, r + 1.2 * K, 0]), mul(q.gp, K), Math.max(0, Math.min(1, q.gr[0])));
    if (big) bolt(p, c, q.slide, q.wave, draft, 0.12, 95);
    else fire(p, c, draft, q.slide * 2.2, q.wave * 2, 95, 3);
    p.muzzle = c;
  } else p.muzzle = q.trail ? palm[1] : flameAt;

  // ================================================================ er brennt lichterloh
  if (blaze > 0.05) {
    const on: [V3, number, number][] = [
      [at(C, waist, v(0, 14, 1)), 1.35, 0],
      [at(C, waist, v(-5.4, 12, 2)), 1, 0.3],
      [at(C, waist, v(5.4, 11, 2)), 1.05, 0.6],
      [at(H, hip, v(0, 1, 3.4)), 0.95, 0.45],
      [at(N, neck, h(0, 6, 0)), 1.25, 0.8],
      [arms[0].e, 0.8, 0.2],
      [arms[1].e, 0.8, 0.7],
      [legs[0].k, 0.7, 0.1],
      [legs[1].k, 0.7, 0.5],
    ];
    on.forEach(([o, z, w], i) => fire(p, o, draft, z * blaze, q.wave + w, 100 + i, 3, 1.3));
  }

  if (q.trail) {
    // der Schweif des Wurfs: die Bahn des Feuerballs
    const way = Array.from({ length: 11 }, (_, i) => {
      const o = bones(between(q.trail!, q, i / 10), BUILD).arms[1];
      return at(o.M, o.hand, v(0, 5, 1.6));
    });
    // (von oben nach vorn ist die Spur ein breites Band, seitlich herum ein hohes)
    const go = add(way[10], mul(way[0], -1));
    const wide = Math.abs(go[1]) < 0.6 * Math.hypot(...go) ? v(0, 3.6, 0) : mul(norm(cross(go, fw)), 4 * K);
    for (const c of way) p.smear.push([add(c, wide), add(c, mul(wide, -1))]);
    p.smearCols = SMEAR;
  }

  if (q.gr[2] > 0) {
    // der Reif, den die Flamme beim Drehsprung zieht: von der Hand rückwärts um ihn herum
    const c = palm[1];
    const r = Math.hypot(c[0] - hip[0], c[2] - hip[2]),
      a = Math.atan2(c[2] - hip[2], c[0] - hip[0]);
    for (let i = 0; i <= 18; i++) {
      const k = 1 - i / 18,
        w = a + k * q.gr[2] * 5.2;
      const o: V3 = [hip[0] + Math.cos(w) * r, c[1] - 9 * k * K, hip[2] + Math.sin(w) * r];
      const h2 = 2.8 * K * (1 - 0.75 * k);
      p.smear.push([add(o, [0, h2, 0]), add(o, [0, -h2, 0])]);
    }
    p.smearCols = SMEAR;
  }

  // ================================================================ was ihn trifft: Kohle springt ab, Funken stieben
  if (q.spray > 0) {
    const from = at(C, waist, v(-2, 12, 5));
    for (let i = 0; i < 20; i++) {
      const a = i * 2.399,
        r = 2 + 11 * q.spray * (0.35 + noise(i, 3));
      p.drops.push({ at: add(from, turn(C, [Math.cos(a) * r, Math.sin(a) * r * 0.8 - 4 * q.spray * q.spray, 2 + 6 * noise(i, 7) * q.spray])), size: noise(i, 9) > 0.35 + q.spray * 0.4 ? 2 : 1 });
    }
  }
  return p;
}

/** Was von ihm übrig ist. t = Bilder, seit es ihn zerlegt; gesprengt fliegt alles davon und glüht an den Bruchstellen, sonst sackt es zusammen */
function wreck(p: Puppet, q: Pose, t: number): void {
  const blown = !!(q.stowed & BLOWN);
  const { C, waist, N, neck, H, hip, legs, arms } = bones(q, BUILD);
  const F = blown ? 1 : 0.16;
  const R = blown ? CHAR : ASH;
  const cool = blown ? Math.max(0, 1 - t / 16) : 0;
  const ember = (s: Spot): Col | void => (cool > 0 ? FIRE[Math.min(4, Math.floor(cool * 3 + (s.f > 0.7 ? 1 : 0)))] : CHAR[0]);
  const go = (o: V3, i: number, r: number, lift = 1): { at: V3; k: number } => {
    const a = i * 2.4 + 0.7;
    return toss(o, [(Math.cos(a) * (2.4 + 1.8 * noise(i, 3)) + o[0] * 0.12) * F, (4.4 + 3.4 * noise(i, 5)) * lift * (blown ? 1 : 0.1), (Math.sin(a) * (2 + 1.6 * noise(i, 6)) - 0.6) * F], r, t);
  };
  // ein Glied: es wirbelt und bleibt flach liegen, die Enden glühen
  const stick = (a: V3, b: V3, r0: number, r1: number, i: number): void => {
    const c = mix(a, b, 0.5),
      l = Math.hypot(...sub(b, a)) / 2;
    const f = go(c, i, Math.max(r0, r1) * 0.9);
    const d0 = norm(sub(b, a)),
      flat = norm([Math.cos(i * 1.9), 0.12, Math.sin(i * 1.9)]);
    const w = (blown ? 190 : 40) * (1 - f.k) * (i & 1 ? 1 : -1);
    const d = turn(rot(0, w, w * 0.6), norm(mix(d0, flat, f.k)));
    p.limb(add(f.at, mul(d, -l)), add(f.at, mul(d, l)), r0, r1, [0, 0, 1], R, { group: 50 + i, tex: (s) => (s.t < 0.12 || s.t > 0.9 ? ember(s) : char(i)(s)) });
  };
  if (!blown) {
    // der Haufen Asche wächst, während er hineinrieselt
    const k = Math.min(1, t / 6);
    const o: V3 = [hip[0], 0, hip[2] + 2 * K];
    p.ball(ID, o, [0, 0, 0], v(7 + 7.5 * k, 1 + 6 * k, 6 + 4.6 * k), ASH, {
      group: 5,
      clip: (_x, y) => y > 0,
      tex: (s) => {
        const n = noise(Math.floor(s.x * 0.36 + 40), Math.floor(s.z * 0.4 + s.y * 0.5 + 40));
        s.l += (n > 0.78 ? 0.14 : n < 0.24 ? -0.2 : 0) - 0.06;
        if (n > 0.94 && t < 12) return FIRE[1];
      },
    });
    // Kohlebrocken darin
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      const f = toss([hip[0] + Math.cos(a) * (4 + 6 * noise(i, 8)) * K, (12 + 20 * noise(i, 1)) * K, hip[2] + (2 + Math.sin(a) * 6) * K], [Math.cos(a) * 1.3, 0.4, Math.sin(a) * 1.1], (1 + 3.4 * (1 - i / 11)) * K, t);
      const z = 0.8 + 0.6 * noise(i, 12);
      p.ball(rot(i * 50, i * 33 + 90 * (1 - f.k), 0), f.at, [0, 0, 0], v((1.9 + noise(i, 2)) * z, 1.5 * z, 1.9 * z), i % 3 ? ASH : CHAR, { group: 6 + i, tex: char(i, t < 9 ? 0.3 : 0) });
    }
    // Leib und Becken sacken ineinander und werden dabei immer weniger
    const m = Math.max(0, 1 - t / 7),
      sink = 1 - (1 - m) ** 1.6;
    if (m > 0.08) {
      const flat = add(o, [0, 5 * K, -1 * K]);
      const c = mix(flat, at(C, waist, v(0, 11, 0)), sink),
        b = mix(flat, at(C, waist, v(0, 4, 0)), sink);
      const w = 0.55 + 0.45 * m;
      p.ball(C, c, [0, 0, 0], v(6.6 * w, 1.6 + 4.6 * m, 4.4 * w), ASH, { group: 30, tex: trunk([0, 11, 0], 0) });
      p.ball(C, b, [0, 0, 0], v(4.8 * w, 1.6 + 4 * m, 3.8 * w), ASH, { group: 30, tex: char(4) });
      for (const x of [-1, 1]) p.ball(C, mix(flat, at(C, waist, v(x * 7, 15.4, 0)), sink), [0, 0, 0], v(3 * w, 2.8 * w, 2.9 * w), ASH, { group: 30, tex: char(6) });
    }
    // vom Hemd bleibt ein Lappen obenauf
    const u = Math.min(1, t / 6);
    p.ball(rot(20, 6, -8), mix(at(H, hip, [0, 0, 0]), add(o, v(1.5, 4.6, 1.6)), u), [0, 0, 0], v(5.4 + 1.6 * u, 3.4 - 1.6 * u, 4.3 + 0.6 * u), SHIRT, { group: 32, tex: linen(1, 0.25), clip: (x, _y, z) => Math.abs(x) + Math.abs(z) < (9.2 + 1.4 * Math.sin(x * 0.9)) * K });
    // es rieselt
    p.sparks = [ASH[4], ASH[3]];
    if (t < 7) for (let i = 0; i < 14; i++) p.drops.push({ at: [hip[0] + (noise(i, 1) - 0.5) * 20 * K, Math.max(1, (26 * noise(i, 2) * (1 - t / 9) - ((t * 2.2 + i) % 5)) * K + 5), hip[2] + (noise(i, 3) - 0.2) * 12 * K], size: i % 3 ? 1 : 2 });
  }
  if (blown) {
    // Rumpf und Becken
    const f = go(at(C, waist, v(0, 11, 0)), 20, 4.4 * K, 1.1);
    const M = rot(150 * (1 - f.k) + 30, 76 * f.k + 240 * (1 - f.k), 20);
    p.ball(M, f.at, [0, 0, 0], v(6.6, 6.4, 4.6), R, { group: 30, tex: (o) => (o.ny < -0.72 || o.ny > 0.82 ? ember(o) : trunk([0, 11, 0], cool)(o)) });
    p.ball(M, f.at, v(0, 1, 0), v(7.3, 1.2, 5.4), IRON, { group: 31, tex: chain });
    const g = go(at(H, hip, [0, 0, 0]), 21, 3.4 * K);
    p.ball(rot(200 * (1 - g.k), 60 * g.k, 0), g.at, [0, 0, 0], v(5.4, 3.8, 4.2), SHIRT, { group: 32, tex: (o) => (Math.abs(o.ny) > 0.8 ? ember(o) : linen(1, 0.2)(o)) });
  }
  legs.forEach((l, i) => {
    stick(l.j, l.k, 2.8 * K, 2 * K, 1 + i * 2);
    if (blown) stick(l.k, l.a, 2 * K, 1.5 * K, 2 + i * 2);
  });
  arms.forEach((m, i) => {
    stick(m.sh, m.e, 2.2 * K, 1.7 * K, 5 + i * 2);
    if (blown) stick(m.e, m.hand, 1.8 * K, 1.3 * K, 6 + i * 2);
  });
  // der Kopf: er bleibt obenauf liegen – und grinst
  {
    const f = blown ? go(at(N, neck, h(0, 5, 0)), 12, 3.4 * S, 1.3) : toss(at(N, neck, h(0, 5, 0)), [0.5, 0, 0.6], 7.4 * K, t);
    const M = blown ? rot(30 * f.k - 200 * (1 - f.k), -300 * (1 - f.k) - 8, 24 * f.k) : rot(12, -16 * f.k, 17 * f.k);
    head(p, M, add(f.at, turn(M, h(0, -5, 0))), 0.25, 0, R, 0, [0, 1, 0], 0);
  }
  // der Pfahl: gesprengt in zwei Stücken, sonst kippt er langsam um
  if (blown) {
    const a = at(C, waist, v(...FOOT)),
      b = at(C, waist, v(...TOP));
    const m = mix(a, b, 0.5);
    ([[a, m], [m, mix(a, b, q.worn ? STUB : 1)]] as [V3, V3][]).forEach(([x, y], i) => {
      const c = mix(x, y, 0.5),
        l = Math.hypot(...sub(y, x)) / 2,
        f = go(c, 15 + i * 4, 2 * K, 1.2);
      const w = 260 * (1 - f.k) * (i ? 1 : -1);
      const d = turn(rot(0, w * 0.3, w), norm(mix(norm(sub(y, x)), norm([i ? 0.7 : -0.9, 0.1, i ? 0.7 : 0.35]), f.k)));
      p.limb(add(f.at, mul(d, -l)), add(f.at, mul(d, l)), 2.1 * K, 1.9 * K, [0, 0, 1], WOOD, { group: 80 + i, tex: i ? post(0.2, 0.6, cool) : post(0.9, 2, 0) });
      if (i) fire(p, add(f.at, mul(d, l)), [0, 1, 0], q.lp[0] * (q.worn ? 0.5 : 0.9), q.wave, 90);
    });
  } else {
    // (erst steht er noch, dann neigt er sich immer schneller)
    const a = at(C, waist, v(...FOOT)),
      u0 = norm(sub(at(C, waist, v(...TOP)), a));
    const w = Math.min(1, Math.max(0, (t - 0.8) / 5.4)) ** 2.2;
    const from = Math.atan2(u0[1], u0[0]),
      to = Math.PI - 0.03;
    const g = from + (to - from) * w;
    const u = norm([Math.cos(g), Math.sin(g), u0[2] * (1 - w) + 0.12 * w]);
    const o: V3 = [a[0], Math.max(a[1], 1.8 * K), a[2]];
    const L = Math.hypot(...sub(v(...TOP), v(...FOOT)));
    stake(p, o, add(o, mul(u, L)), !!q.worn, q.lp[0], 0);
    fire(p, add(o, mul(u, L * (q.worn ? STUB : 1))), [0, 1, 0], q.lp[0] * (q.worn ? 0.6 : 1), q.wave, 90);
  }
}

// ---------------------------------------------------------------- Bewegungen

/** Geduckt, die Schultern hochgezogen, auf der rechten Hand tanzt ein Flämmchen: so steht er da – und darauf beruht alles andere */
const stance = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 25.6, -1],
      hr: [0, 5, 0],
      cr: [0, 10, 0],
      nr: [0, -20, 0],
      fl: [4.8, 4, 3],
      fr: [-4.8, 4, -2.6],
      tl: [18, 0, 0],
      tr: [-26, 0, 0],
      kl: [0.5, 0, 1],
      kr: [-0.5, 0, 1],
      al: 0,
      ar: 0,
      gm: 2,
      gp: [0, 64, 2],
      gr: [0, 0, 0],
      hl: [14, 24, 8],
      hd: [-13, 38, 13],
      el: [0.7, -0.8, -0.5],
      er: [-0.8, -0.9, -0.3],
      lp: [1, 1, 1],
      lr: [0, 0, 0],
      slide: 0.22,
      wind: [0, 0, -0.12],
    },
    ...o,
  );

/** Wache: 0–3 er wiegt sich und sieht dem Flämmchen zu; 4 er bläst hinein, 5 er kichert in sich hinein */
const guard = (f: number): Pose => {
  const b = [0, 0.55, 1, 0.5, 0.3, 0.4][f],
    s = [-1, -0.2, 0.7, 0.1, 0, 0][f];
  const o: Part = { hip: [0.9 * s, 25.4 + 0.5 * b, -1], hr: [0, 4, 2.4 * s], cr: [-4, 13 - 2.4 * b, -4 * s], nr: [-16, -6 - 2 * b, 8 * s], hl: [13.6, 22 + b, 7 - s], hd: [-12, 38 + 1.2 * b, 13], slide: 0.21 + 0.05 * b, wave: [0, 0.25, 0.5, 0.75, 0.15, 0.6][f] };
  if (f === 4) return stance(o, { cr: [-8, 22, 0], nr: [-14, 6, 6], hd: [-6, 42, 16], hl: [4, 38, 15], lr: [0.35, 0, 0], slide: 0.29, wind: [-0.2, 0, 0.9] });
  if (f === 5) return stance(o, { cr: [6, -2, 0], nr: [10, -30, 14], hl: [6, 34, 9], hd: [-15, 40, 9], lr: [0.7, 0, 0], el: [1, -0.4, 0] });
  return stance(o);
};

/** Er rennt wie einer, dem das Pflaster zu heiß ist: hohe Knie, vorgebeugt, die Hand mit der Flamme weit nach hinten gestreckt, damit sie weht */
const caper = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stance({
    hip: [0.8 * w, 26 - 2.4 * c, -1],
    hr: [-10 * s, 11, 5 * w],
    cr: [-12 + 12 * s, 14 - 3 * c, -8 * w],
    nr: [12 - 5 * s, -28 + 3 * c, 10 * w],
    fl: [3.4, L[1] * 1.06, L[0]],
    fr: [-3.4, R[1] * 1.06, R[0]],
    tl: [8, L[2], 0],
    tr: [-8, R[2], 0],
    hl: [12, 40 - 8 * s, 15 - 9 * s],
    hd: [-21, 32 + 4 * s, -9 + 4 * s],
    el: [1, -0.7, -0.2],
    er: [-0.6, 0.4, -0.8],
    lr: [0.3 + 0.18 * c, 0, 0],
    slide: 0.29,
    wind: [0.1 * s, 0.25, -1.5],
    wave: ph * 2,
  });
};

/** Ohne Eile: auf den Ballen, wie einer, der etwas vorhat. Die Flamme hütet er in beiden Händen, neben der Schulter (vor der Brust ginge sie im Riss unter) */
const prowl = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return stance({
    hip: [1.3 * w, 23.6 - 0.9 * c, -1.6],
    hr: [-8 * s, 10, 5 * w],
    cr: [8 * s, 22 - c, -7 * w],
    nr: [6 - 2 * s, -26, 9 + 6 * w],
    fl: [4, L[1], L[0]],
    fr: [-4, R[1], R[0]],
    tl: [10, L[2], 0],
    tr: [-12, R[2], 0],
    hl: [15.6 + w, 36 + c, 13],
    hd: [6.6 + w, 35 + c, 16],
    el: [1, -0.5, -0.1],
    er: [-1, -0.5, -0.1],
    gr: [1, 0, 0],
    gp: [11 + w, 41 + c, 16.4],
    lr: [0.25 + 0.1 * s, 0, 0],
    slide: 0.25,
    wind: [0.1 * s, 0, -0.25],
    wave: ph,
  });
};

/** Hopserlauf (Phase, nach vorn, Höhe des Knöchels, Neigung): aufsetzen, abspringen – und das andere Knie bis an die Brust */
const SKIP = [
  [0, 10.5, 5, -12],
  [0.09, 7, 4, 0],
  [0.27, -4, 4, 2],
  [0.4, -11, 6.6, 34],
  [0.54, -13, 13, 66],
  [0.69, -1, 21, 44],
  [0.81, 9, 23, 12],
  [0.92, 13, 13.5, -10],
];
/**
 * Er tanzt am Spieler vorbei: Der Leib geht dorthin, wohin er hüpft, das Gesicht bleibt bei dem, den er meint. s = 1: der steht links von
 * ihm. Dann trägt er die Flamme vor sich her wie eine Laterne und winkt ihm mit der Linken. s = -1: der steht rechts. Dann hält er sie ihm hin.
 */
const dance = (ph: number, s: 1 | -1): Pose => {
  const L = loop(SKIP, ph),
    R = loop(SKIP, ph + 0.5);
  const c = Math.cos((ph - 0.46) * 2 * TAU),
    w = Math.sin(ph * TAU),
    u = Math.cos(ph * TAU);
  return stance({
    hip: [1.1 * w, 27.4 + 3 * c, -0.6],
    // (steht der Spieler links, dreht er nur den Kopf: sonst käme die Fackel über die Hörner)
    hr: [(s > 0 ? 3 : -10) + 7 * w, 5, 5 * w],
    cr: [(s > 0 ? 8 : -26) + 9 * w, (s > 0 ? -6 : 1) + 4 * c, -8 * w],
    nr: [(s > 0 ? 66 : -47) - 10 * w, (s > 0 ? -4 : -10) - 3 * c, 7 * s + 9 * w],
    fl: [3.6, L[1], L[0]],
    fr: [-3.6, R[1], R[0]],
    tl: [10, L[2], 0],
    tr: [-10, R[2], 0],
    ...(s > 0
      ? { hl: [22, 40 + 5 * u, 5 - 3 * w], hd: [-7, 45 + 4 * u, 22 + 2 * w], el: [0.5, -0.9, 0.2], er: [-0.9, -0.6, 0] }
      : { hl: [13, 53 + 3 * c, 14 - 3 * w], hd: [-22, 41 + 5 * u, 7 + 3 * w], el: [1, -0.4, 0], er: [-0.5, -0.9, 0.2] }),
    lr: [0.35 + 0.25 * c, 0, 0],
    slide: 0.28,
    wind: [-0.12 * w, 0.15, -0.95],
    wave: ph * 2,
  } as Part);
};

/** Zu nah: Er nimmt Reißaus und lacht über die Schulter zurück. s = 1: über die linke */
const flee = (ph: number, s: 1 | -1): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const w = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    u = Math.cos(ph * TAU);
  return stance({
    hip: [0.8 * u, 25.6 - 2.4 * c, -1],
    hr: [s * 8 - 9 * w, 13, 5 * u],
    cr: [s * 38 + 9 * w, 4 - 3 * c, s * -6 - 6 * u],
    // (weiter als ein Mensch den Kopf drehen kann: ihn stört das nicht)
    nr: [s * 82 - 4 * w, -8 + 3 * c, s * 8 + 6 * u],
    fl: [3.4, L[1] * 1.12, L[0]],
    fr: [-3.4, R[1] * 1.12, R[0]],
    tl: [8, L[2], 0],
    tr: [-8, R[2], 0],
    // (ein Arm fuchtelt hoch in der Luft, der andere bleibt unten, damit man das Gesicht sieht)
    ...(s > 0
      ? { hl: [21, 37 + 5 * w, 2 - 6 * w], hd: [-17, 56 - 4 * w, 1 + 5 * w], el: [0.7, -0.5, -0.6], er: [-1, -0.2, -0.3] }
      : { hl: [17, 56 + 4 * w, 3 - 5 * w], hd: [-23, 36 - 4 * w, -5 + 5 * w], el: [1, -0.2, -0.3], er: [-0.6, 0.2, -0.8] }),
    lr: [0.65 + 0.25 * c, 0, 0],
    slide: 0.27,
    wind: [0.1 * w, 0.2, -1.4],
    wave: ph * 2,
  } as Part);
};

/** Rückwärts, das Gesicht zum Spieler: Er hüpft von einem Bein aufs andere und fuchtelt ihm mit der Flamme vor der Nase herum */
const fend = (ph: number): Pose => {
  const foot = (u: number): { y: number; z: number; up: number } => {
    u -= Math.floor(u);
    const on = u < 0.5;
    const up = on ? 0 : Math.sin((u - 0.5) * 2 * Math.PI);
    return { y: 4 + 10.5 * up, z: 9 * (on ? 1 - 4 * u : -1 + 4 * (u - 0.5)), up };
  };
  const L = foot(ph),
    R = foot(ph + 0.5);
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * 2 * TAU);
  return stance({
    hip: [1.6 * s, 24.6 + 1.5 * c, -2],
    hr: [6 * s, -4, 5 * s],
    cr: [12 * s, -2 - 2 * c, -8 * s],
    nr: [-14 * s, -4, 10 * s],
    fl: [5.4, L.y, 1.6 + L.z],
    fr: [-5.4, R.y, 1 + R.z],
    tl: [18, 26 * L.up, 0],
    tr: [-22, 26 * R.up, 0],
    kl: [0.7, 0, 1],
    kr: [-0.7, 0, 1],
    hl: [19, 47 + 3 * c, -4],
    hd: [-5 + 13 * s, 42 + 3 * c, 20 - 3 * Math.abs(s)],
    el: [0.9, -0.5, -0.4],
    er: [-0.9, -0.7, 0],
    lr: [0.45 + 0.2 * c, 0, 0],
    slide: 0.29,
    wind: [-0.9 * Math.cos(ph * TAU), 0.1, 0.35],
    wave: ph * 2,
  });
};

/** Nichts zu tun? Er wirft das Flämmchen von einer Hand in die andere */
const juggle = (ph: number): Pose => {
  const k = ph * 2 - Math.floor(ph * 2),
    over = ph < 0.5;
  // erst liegt es einen Augenblick in der Hand, dann fliegt es in hohem Bogen über den Kopf (vor dem Gesicht sähe man nur Feuer)
  const t = Math.max(0, (k - 0.16) / 0.84);
  const x = 14.5 * (over ? -1 : 1) * (1 - 2 * t);
  const s = Math.sin(ph * TAU + 0.7);
  const lift = Math.sin(Math.min(1, k / 0.5) * Math.PI) * 6;
  return stance({
    hip: [-1.6 * s, 25 + 0.8 * Math.cos(ph * 2 * TAU), -1.4],
    hr: [0, 5, -5 * s],
    cr: [-6 * s, 9, 5 * s],
    nr: [0.8 * x, -14 - 16 * Math.sin(t * Math.PI), -6 * s],
    hl: [15, 32 + (over ? 0 : lift), 13],
    hd: [-15, 32 + (over ? lift : 0), 13],
    el: [0.8, -0.8, -0.3],
    er: [-0.8, -0.8, -0.3],
    gr: [1, 0, 0],
    gp: [x, 36 + (t > 0 ? 4 * (1 - t) + 35 * Math.sin(t * Math.PI) : lift), 15.5],
    lr: [0.2 + 0.25 * Math.sin(t * Math.PI), 0, 0],
    slide: 0.27,
    wind: [over ? -0.35 : 0.35, 0, 0],
    wave: ph * 2,
  });
};

/**
 * Der Drehsprung: Er geht in die Hocke, springt und wirbelt einmal ganz herum (das Drehen selbst besorgt draw/bande.ts), das Feuer zieht einen
 * Reif um ihn. gr[2] = so weit geht der Reif schon herum (0..1). Dreht er sich links herum, weht alles nach rechts.
 */
const WHIRL: Pose[] = [
  stance({ hip: [0, 19.4, -2], hr: [-14, 8, 0], cr: [-28, 18, 0], nr: [24, -16, 0], fl: [6, 4, 5], fr: [-6, 4, -4], hl: [-2, 30, 14], hd: [-19, 24, -6], el: [0.6, -0.6, 0.6], er: [-0.8, 0.2, -0.6], slide: 0.24, lr: [0.2, 0, 0], wave: 0 }),
  stance({ hip: [0, 32, 0], hr: [6, -4, 4], cr: [14, -6, -4], nr: [10, -8, 6], fl: [3.4, 9, 1], fr: [-3.6, 19, 5], tl: [8, 48, 0], tr: [-8, 30, 0], hl: [22, 47, -4], hd: [-22, 44, 5], el: [0.4, -0.8, -0.2], er: [-0.4, -0.8, 0.2], gr: [0, 0, 0.35], slide: 0.3, lr: [0.7, 0, 0], wind: [-0.9, 0.3, -0.1], wave: 0.2 }),
  stance({ hip: [0, 37, 0], hr: [4, -6, -5], cr: [16, -8, 6], nr: [14, -10, -8], fl: [2.8, 15, -6], fr: [-3.4, 26, 7], tl: [6, 64, 0], tr: [-8, 26, 0], hl: [21, 55, -5], hd: [-23, 50, 6], el: [0.4, -0.8, -0.2], er: [-0.4, -0.8, 0.2], gr: [0, 0, 0.75], slide: 0.3, lr: [1, 0, 0], wind: [-1, 0.45, -0.1], wave: 0.45 }),
  stance({ hip: [0, 37, 0], hr: [4, -4, 5], cr: [16, -6, -6], nr: [14, -10, 8], fl: [3, 24, 7], fr: [-3, 15, -6], tl: [8, 28, 0], tr: [-6, 64, 0], hl: [22, 51, -4], hd: [-23, 54, 5], el: [0.4, -0.8, -0.2], er: [-0.4, -0.8, 0.2], gr: [0, 0, 0.9], slide: 0.3, lr: [1, 0, 0], wind: [-1, 0.45, -0.1], wave: 0.7 }),
  stance({ hip: [0, 31, 0], hr: [4, 2, 0], cr: [10, 2, 0], nr: [8, -14, 0], fl: [4.6, 10, 5], fr: [-4.6, 9, -3], tl: [10, 20, 0], tr: [-12, 34, 0], hl: [22, 44, -2], hd: [-22, 46, 4], el: [0.4, -0.8, -0.2], er: [-0.4, -0.8, 0.2], gr: [0, 0, 0.5], slide: 0.3, lr: [0.7, 0, 0], wind: [-0.7, 0.8, 0], wave: 0.95 }),
  stance({ hip: [0, 19.8, -2], hr: [0, 12, 0], cr: [4, 12, 0], nr: [2, -24, 0], fl: [6.6, 4, 7], fr: [-6.6, 4, -4], hl: [21, 38, 5], hd: [-21, 38, 6], el: [0.6, -0.8, -0.2], er: [-0.6, -0.8, -0.2], slide: 0.28, lr: [0.8, 0, 0], wind: [-0.2, -0.3, 0], wave: 1.2 }),
];

// ---- Er greift über die Schulter ins Feuer, reißt sich eine Handvoll ab, stemmt sie über den Kopf – und wirft
const REACH = stance({ hip: [0.6, 25.4, -1.4], hr: [6, 2, 2], cr: [14, 2, 5], nr: [-34, -14, 10], hl: [15, 30, 12], hd: [-9.5, 58, -5], er: [-1, 0.5, 0.3], lp: [1.35, 1, 1], lr: [0.2, 0, 0], slide: 0, wave: 0.2 });
const PLUCK = stance({ hip: [0.2, 26.4, -1.6], hr: [0, -2, 0], cr: [2, -4, 2], nr: [-14, -8, 4], hl: [13, 44, 9], hd: [-11, 59, 4], er: [-1, 0.2, 0.3], lp: [0.75, 0.9, 1], lr: [0.4, 0, 0], slide: 0.42, gr: [0.2, 0, 0], gp: [-3, 68, 3], wave: 0.4 });
const HEAVE = stance({ hip: [0, 27, -2.2], hr: [0, -6, 0], cr: [0, -11, 0], nr: [0, 4, 0], fl: [5, 4, 5], hl: [9.5, 57, 4], hd: [-9.5, 57, 4], el: [1, -0.1, 0.3], er: [-1, -0.1, 0.3], lp: [0.5, 0.7, 1], lr: [0.75, 0, 0], slide: 0.74, gr: [1, 0, 0], gp: [0, 66.5, 4], wave: 0.6 });
const LOOM = stance({ hip: [0, 27.4, -2.8], hr: [0, -8, 0], cr: [0, -14, 0], nr: [0, 8, 0], fl: [5.2, 4.6, 7], tl: [12, -8, 0], hl: [10.5, 58, 3], hd: [-10.5, 58, 3], el: [1, 0, 0.3], er: [-1, 0, 0.3], lp: [0.4, 0.6, 1], lr: [0.95, 0, 0], slide: 0.98, gr: [1, 0, 0], gp: [0, 68, 3], wave: 0 });
const HURL = stance({ hip: [0, 24.6, 2.4], hr: [14, 15, 0], cr: [22, 17, 4], nr: [-24, -26, 0], fl: [5, 4, 11], fr: [-5, 5.6, -8], tr: [-16, 30, 0], hl: [16, 27, -8], hd: [-4, 42, 27], er: [-0.8, 0.2, 0], lp: [0.5, 0.7, 1], lr: [0.9, 0, 0], slide: 0, wind: [0, 0.3, -0.9], wave: 0.3 });
const SPENT = stance({ hip: [0.4, 22.6, 3.6], hr: [20, 22, 3], cr: [28, 24, 6], nr: [-38, -40, 0], fl: [5.4, 4, 12.4], fr: [-5.4, 6, -9], tr: [-16, 34, 0], hl: [17, 30, -10], hd: [7, 21, 25], er: [-0.6, 0.6, 0.3], lp: [0.6, 0.8, 1], lr: [0.5, 0, 0], slide: 0, wind: [0, 0.7, -0.6], wave: 0.6 });
const GLOAT = stance({ hip: [0, 26, -1.8], hr: [0, 0, 0], cr: [4, -8, 3], nr: [0, -22, -12], hl: [15, 29, 9], hd: [-14, 34, 12], lp: [0.8, 0.9, 1], lr: [0.85, 0, 0], slide: 0.1, wave: 0.85 });

// ---- Jedes zweite Mal: Er zieht die Handvoll in weitem Bogen herunter, dreht sich ein wie ein Kugelstoßer – der Ball wächst hinter seiner Hüfte,
// und mit der Linken zeigt er schon auf den, der ihn bekommt –, schleudert ihn seitlich heraus und verbeugt sich
const SNATCH = stance({ hip: [1, 24.8, -1.6], hr: [-8, 4, -3], cr: [-10, 4, -8], nr: [12, -14, 8], hl: [15, 34, 13], hd: [-11, 57, -4], er: [-1, 0.5, 0.3], lp: [1.35, 1, 1], lr: [0.3, 0, 0], slide: 0, wave: 0.2 });
const SWEEP = stance({ hip: [1.4, 24, -2], hr: [-22, 6, -4], cr: [-24, 8, -10], nr: [40, -14, 8], fl: [7, 4, 7], fr: [-7, 4, -6], tr: [-44, 0, 0], hl: [11, 42, 19], hd: [-24, 46, 0], er: [-0.6, 0.3, -0.6], lp: [0.75, 0.9, 1], lr: [0.5, 0, 0], slide: 0.46, wind: [0.3, 0.9, 0.3], wave: 0.4 });
const COIL = stance({ hip: [2, 20.6, -3], hr: [-34, 10, -4], cr: [-32, 14, -9], nr: [58, -22, 10], fl: [8.6, 4, 10], fr: [-9, 4, -6], tl: [10, 0, 0], tr: [-56, 0, 0], kl: [0.7, 0, 1], kr: [-0.9, 0, 0.6], hl: [7, 39, 24], hd: [-22, 23, -2], el: [0.8, -0.7, 0], er: [-0.7, 0.3, -0.8], gr: [1, 0, 0], gp: [-26, 25, 1], lp: [0.5, 0.7, 1], lr: [0.8, 0, 0], slide: 0.86, wave: 0.6 });
const COILED = pose(COIL, { hip: [2.4, 19.8, -3.4], cr: [-36, 14, -10], nr: [62, -22, 11], gp: [-26.6, 24.6, 0], slide: 1, lr: [1, 0, 0], wave: 0.1 });
const SLING = stance({ hip: [-0.4, 23.4, 2.6], hr: [22, 10, 3], cr: [30, 12, 8], nr: [-46, -18, -6], fl: [7, 4, 10], fr: [-7, 6, -8], tr: [-30, 36, 0], hl: [19, 33, -10], hd: [4, 37, 26], er: [-0.8, 0.1, 0.2], lp: [0.5, 0.7, 1], lr: [0.9, 0, 0], slide: 0, wind: [0.5, 0.3, -0.5], wave: 0.3 });
const SWUNG = stance({ hip: [1.6, 25, 3], hr: [44, 8, 6], cr: [34, 12, 10], nr: [-66, -14, -10], fl: [4, 4, 5], fr: [-6, 15, -9], tl: [30, 0, 0], tr: [-10, 62, 0], hl: [16, 26, -14], hd: [20, 48, 6], er: [-0.6, 0.2, 0.6], lp: [0.7, 0.9, 1], lr: [0.7, 0, 0], slide: 0, wind: [-0.4, 0.2, -0.3], wave: 0.6 });
const BOW = stance({ hip: [0, 22.6, -5.4], hr: [0, 18, 0], cr: [0, 42, 0], nr: [0, -40, 8], fl: [4, 4, 7], fr: [-6, 4.4, -7], hl: [22, 42, -5], hd: [5, 25, 16], el: [0.6, 0.4, -0.6], er: [-0.9, -0.2, 0.4], lp: [0.85, 0.9, 1], lr: [0.8, 0, 0], slide: 0, wave: 0.9 });

// ---- Treffer: rechte Schulter, linke Schulter, Bauch
const RIGHT = stance({ hip: [0.6, 25.4, -4], hr: [-24, -6, 6], cr: [-30, -8, 9], nr: [22, 8, 16], hl: [15, 36, 12], hd: [-17, 31, -8], lr: [0.6, 0, 0], slide: 0, wind: [0.4, 0.4, 0.8], wave: 0.2 });
const LEFT = stance({ hip: [-0.8, 25.4, -3.8], hr: [22, -6, -6], cr: [32, -9, -9], nr: [-24, 6, -16], hl: [17, 30, -8], hd: [-14, 38, 12], lr: [0.6, 0, 0], slide: 0, wind: [-0.4, 0.4, 0.8], wave: 0.6 });
const GUTS = stance({ hip: [0, 23.6, -5], hr: [0, 10, 0], cr: [0, 26, 0], nr: [0, -10, 0], hl: [14, 27, 15], hd: [-14, 27, 15], lr: [0.5, 0, 0], slide: 0, wind: [0, 0.8, 0.5], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
const DEAD: Part = { ...LIMP, slide: 0, el: [1, -0.2, -0.4], er: [-1, -0.2, -0.4] };
/** Rücklings: der Pfahl rammt sich in den Boden, und er hängt wieder daran, wo man ihn hingestellt hat. Dann geht das Feuer aus. */
const HUNG: Key[] = [
  [0, pose(RIGHT, { spray: 0.6 })],
  [1.3, stance({ hip: [0, 26, -5], hr: [-8, -26, 4], cr: [-4, -16, 4], nr: [0, 22, 8], fl: [5, 14, 12], fr: [-4.6, 7, 8], tl: [8, -46, 0], tr: [-10, -24, 0], ...DEAD, off: 0, hl: [18, 48, 8], hd: [-19, 50, 2], spray: 1.1, lp: [1.2, 0.8, 0.9], lr: [0.9, 0, 0], wind: [0, 0.6, 1.2], wave: 0.3 })],
  [2.8, stance({ hip: [0, 17, -7], hr: [-6, -10, 6], cr: [0, -8, 3], nr: [0, 4, 6], fl: [6, 5, 14], fr: [-6, 5, 13], tl: [16, -34, 0], tr: [-20, -30, 0], ...DEAD, off: 0, hl: [18, 26, 6], hd: [-19, 28, 4], lp: [1.4, 0.6, 0.7], lr: [0.8, 0, 0], wind: [0, 0.8, 0.3], wave: 0.6 })],
  [3.6, stance({ hip: [0.6, 18.4, -7], hr: [-6, -6, 9], cr: [0, 2, 4], nr: [4, 22, 10], fl: [6.4, 4, 12], fr: [-6, 4, 12], tl: [20, -14, 0], tr: [-26, -14, 0], ...DEAD, hl: [16, 17, 9], hd: [-15, 17, 9], lp: [1.1, 0.3, 0.5], lr: [0.3, 0, 0], wave: 0.8 })],
  [6, stance({ hip: [1, 17.4, -7], hr: [-6, -4, 12], cr: [0, 8, 5], nr: [6, 36, 14], fl: [7, 4, 12], fr: [-6.4, 4, 11], tl: [26, -8, 0], tr: [-34, -8, 0], ...DEAD, hl: [14, 13, 8], hd: [-13, 13, 9], lp: [1, 0, 0.3], lr: [0.45, 0, 0], wave: 1.5 })],
];
/** Er geht aus: auf den Knien sieht er seiner Hand zu, in der das letzte Flämmchen stirbt, wird grau – und zerfällt */
const kneel: Part = { fl: [4.8, 3, -13], fr: [-5, 3, -14], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1] };
const last = (o: Part): Pose => stance({ hip: [0, 15, -3], hr: [0, 4, 0], cr: [0, 16, 2], nr: [-10, 14, 6], ...kneel, hl: [13, 12, 6], hd: [-8, 29, 15], ...o });
const SNUFFED: Key[] = [
  [0, pose(GUTS, { spray: 0.6 })],
  [1.6, last({ hip: [0, 15.6, -3], cr: [0, 20, -4], hl: [6, 20, 9], hd: [-13, 26, 12], spray: 0.8, lp: [0.8, 0.6, 0.8], lr: [0.6, 0, 0], slide: 0, wind: [0, 0.3, 0.2], wave: 0.3 })],
  [3.4, last({ lp: [0.5, 0.3, 0.6], lr: [0.2, 0, 0], slide: 0.24, wave: 0.7 })],
  [5, last({ nr: [-10, 18, 6], lp: [0.3, 0.12, 0.5], slide: 0.12, wave: 1.1 })],
  [6.2, last({ nr: [-10, 20, 6], lp: [0.2, 0, 0.28], lr: [0.1, 0, 0], slide: 0, wave: 1.4 })],
  [7, last({ nr: [-10, 21, 6], lp: [0.16, 0, 0.06], lr: [0.15, 0.4, 0], off: 1, slide: 0, wave: 1.6 })],
  [8, last({ nr: [-10, 22, 6], lp: [0.12, 0, 0], lr: [0.2, 1, 0], off: 1, slide: 0, wave: 1.8 })],
  [9.4, last({ nr: [-10, 24, 7], lp: [0.12, 0, 0], lr: [0.25, 1, 0], off: 1, slide: 0, wave: 2 })],
];
/** ... und was dann kommt: t Bilder nach dem Zerfall */
const dust = (t: number): Pose => pose(SNUFFED[SNUFFED.length - 1][1], { stowed: ASHES, off: 1, gr: [0, t, 0], lp: [Math.max(0, 0.3 - t * 0.03), 0, 0], wave: t * 0.21 });
/** Im Lauf erwischt: er schlägt lang hin, der Pfahl nagelt ihn an den Boden, und auf seinem Rücken brennt es weiter */
const DIVE: Key[] = [
  [0, stance({ hip: [0, 24.4, 1], hr: [-10, 26, 6], cr: [-8, 18, 6], nr: [6, 0, 8], fl: [3, 5, 8], fr: [-3, 13, -14], tl: [4, 14, 0], tr: [-6, 70, 0], ...DEAD, off: 0, hl: [15, 40, 10], hd: [-15, 38, 12], spray: 0.6, lr: [0.8, 0, 0], wind: [0, 0.5, -1.3], wave: 0.1 })],
  [1.2, stance({ hip: [0, 19, 5], hr: [-6, 62, 6], cr: [-4, 16, 0], nr: [0, -34, 0], fl: [3.6, 8, -11], fr: [-4, 17, -16], tl: [6, 66, 0], tr: [-8, 96, 0], ...DEAD, off: 0, hl: [13, 22, 36], hd: [-13, 24, 34], spray: 1.1, lr: [1, 0, 0], wind: [0, 0.8, -1.2], wave: 0.4 })],
  [2.4, stance({ hip: [0, 11, 9], hr: [-4, 94, 4], cr: [0, -4, 0], nr: [0, -30, 0], fl: [4, 23, -12], fr: [-4.4, 28, -8], tl: [6, 130, 0], tr: [-8, 146, 0], ...DEAD, off: 0, hl: [16, 3, 36], hd: [-16, 3, 34], spray: 0.8, lp: [1.3, 0.6, 0.8], lr: [0.4, 0, 0], wind: [0, 1, -0.7], wave: 0.7 })],
  [3.6, stance({ hip: [0, 6.4, 10], hr: [0, 88, 0], cr: [0, -4, 0], nr: [10, -34, 0], fl: [5, 14, -11], fr: [-5.4, 8, -14], tl: [10, 140, 0], tr: [-12, 130, 0], ...DEAD, off: 0, hl: [16, 2, 30], hd: [-16, 3, 32], lp: [1.1, 0.4, 0.6], lr: [0.6, 0, 0], wind: [0.1, 0.4, -0.4], wave: 0.9 })],
  [5.4, stance({ hip: [0, 5.6, 10], hr: [0, 87, 0], cr: [0, -6, 0], nr: [16, -40, 0], fl: [6, 3, -15], fr: [-7, 3, -13], tl: [18, 126, 0], tr: [-30, 124, 0], ...DEAD, off: 0, hl: [18, 2, 24], hd: [-12, 14, 46], lp: [1, 0.2, 0.5], lr: [0.7, 0, 0], wave: 1.3 })],
  [7.4, stance({ hip: [0, 5.2, 10], hr: [0, 89, 0], cr: [0, 1, 0], nr: [44, -10, 0], fl: [6.4, 3, -15], fr: [-10, 3, -11], tl: [24, 126, 0], tr: [-50, 122, 0], kl: [0.5, 0, 0.8], kr: [-1, 0, 0.5], ...DEAD, hl: [18, 2, 16], hd: [-12, 2, 48], lp: [1, 0, 0.35], lr: [0.3, 0, 0], wave: 1.8 })],
];
/** Mit dem Feuerball über dem Kopf erwischt: er fällt ihm ins Gesicht. Noch nie hat er so schön gebrannt – und dann ist nichts mehr da, was brennt */
const SELF: Key[] = [
  [0, pose(LOOM, { hip: [0, 25, -4], cr: [0, 8, 6], hl: [15, 50, 4], hd: [-15, 50, 2], gp: [0, 62, 4], spray: 0.4 })],
  [1, stance({ hip: [0, 23, -3], hr: [0, 6, -4], cr: [0, 18, 5], nr: [0, 14, 0], hl: [16, 46, 8], hd: [-16, 45, 6], slide: 0, spray: 1.2, lp: [1.4, 1.2, 1], lr: [1, 0, 0.8], wave: 0.2 })],
  [2.4, stance({ hip: [2, 25, -1], hr: [22, 2, 6], cr: [20, -10, -8], nr: [0, -24, 10], fl: [5, 9, 5], hl: [19, 53, 4], hd: [-19, 47, 6], slide: 0, lp: [1.5, 1.3, 1], lr: [1, 0, 1.15], wave: 0.5 })],
  [4, stance({ hip: [-1, 25, 0], hr: [-24, 4, -6], cr: [-22, -8, 9], nr: [0, -26, -12], fr: [-5, 10, 3], hl: [19, 46, 6], hd: [-19, 54, 4], slide: 0, lp: [1.5, 1.3, 1], lr: [0.9, 0, 1.25], wave: 0.8 })],
  [5.6, stance({ hip: [0, 24.6, -1], hr: [6, -4, 2], cr: [0, -16, 0], nr: [0, -20, 0], hl: [21, 50, 2], hd: [-21, 50, 2], slide: 0, lp: [1.4, 1.2, 1], lr: [1, 0, 1.2], wave: 1.1 })],
  [7.4, last({ cr: [0, 4, 0], nr: [0, -8, 0], hl: [16, 24, 8], hd: [-16, 22, 8], slide: 0, lp: [1, 0.7, 1], lr: [0.8, 0, 0.95], wave: 1.5 })],
  [9, last({ off: 1, lp: [0.6, 0, 0.4], lr: [0.4, 1, 0.5], hd: [-13, 12, 6], slide: 0, wave: 1.9 })],
];
/** Was an ihm noch brennt, wenn er schon liegt: acht Bilder in Schleife (FALLS … burn in draw/bande.ts), dann fünf, in denen es ausgeht */
const smoulder = (q: Pose): Pose[] => [
  ...Array.from({ length: 8 }, (_, i) => pose(q, { wave: q.wave + (i + 1) / 8 })),
  ...[0.72, 0.5, 0.32, 0.16, 0].map((k, i) => pose(q, { wave: q.wave + 1 + (i + 1) / 8, lp: [q.lp[0] * k, 0, q.lp[2] * k * 0.6] })),
];
/** Von einer Explosion erfasst. t = Bilder danach */
const burst = (t: number): Pose => stance({ hip: [0, 27, 0], hl: [17, 40, 4], hd: [-17, 42, 4], stowed: BLOWN, off: 1, slide: 0, gr: [0, t, 0], lp: [Math.max(0, t < 12 ? 1 : 1 - (t - 12) / 8), 0, 0], wave: t * 0.23 });

/** Das brennende Ende des Pfahls, das davonfliegt: es überschlägt sich, rollt aus und brennt noch eine Weile */
const BRAND: Pose[] = [
  [0, 52, 0, 0],
  [4, 60, 80, 4],
  [8, 62, 170, 8],
  [12, 56, 260, 10],
  [15, 43, 350, 10],
  [18, 24, 430, 8],
  [20, 6, 500, 6],
  [22, 8, 460, 4],
  [24, 2, 452, 2],
].map(([z, y, a, x], i) => stance({ hip: [x, y, -z], hr: [a > 440 ? 40 : 0, 0, a], ...DEAD, solo: 1, lp: [0.9, 0, 0], wind: [0, 0, i < 7 ? 0.7 : 0], wave: i * 0.27 }));

function moves(): Partial<Record<MoveName, Move>> {
  const still = stance({ hip: [0.8, 25, -1.4], hr: [0, 5, 3], cr: [0, 10, -3], nr: [0, -18, 8], hl: [16, 31, 11], hd: [-14, 39, 13], lr: [0.2, 0, 0] });
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(prowl) },
    rennen: { dirs: 8, poses: eight(caper) },
    // (acht, wenn der Spieler links von ihm steht, acht für rechts)
    seit: { dirs: 8, poses: [...eight((ph) => dance(ph, 1)), ...eight((ph) => dance(ph, -1))] },
    flucht: { dirs: 8, poses: [...eight((ph) => flee(ph, 1)), ...eight((ph) => flee(ph, -1))] },
    vor: { dirs: 3, poses: eight(fend) },
    wirbel: { dirs: 8, poses: WHIRL },
    bereit: { dirs: 3, poses: Array.from({ length: 12 }, (_, i) => juggle(i / 12)) },
    zielen: { dirs: 3, poses: [REACH, PLUCK, HEAVE, LOOM, pose(LOOM, { hip: [0, 27.6, -3], hl: [10.8, 58.6, 3], hd: [-10.8, 58.6, 3], gp: [0, 68.8, 3], slide: 1.04, wave: 0.5 })] },
    feuer: { dirs: 3, poses: [pose(HURL, { trail: LOOM }), SPENT, between(SPENT, GLOAT, 0.55), GLOAT] },
    quer: { dirs: 3, poses: [SNATCH, SWEEP, COIL, COILED, pose(COILED, { hip: [2.2, 20.2, -3.2], gp: [-26, 25.2, 0.4], slide: 1.04, wave: 0.6 })] },
    schwung: { dirs: 3, poses: [pose(SLING, { trail: COILED }), SWUNG, between(SWUNG, BOW, 0.6), BOW] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.7 }), between(RIGHT, still, 0.55), pose(LEFT, { spray: 0.7 }), between(LEFT, still, 0.55), pose(GUTS, { spray: 0.7 }), between(GUTS, still, 0.5)] },
    todR: { dirs: 5, poses: [...film(HUNG, [0, 0.7, 1.3, 2, 2.8, 3.6, 4.6, 6]), ...smoulder(HUNG[HUNG.length - 1][1])] },
    todK: { dirs: 5, poses: [...film(SNUFFED, [0, 0.8, 1.6, 2.5, 3.4, 4.2, 5, 5.6, 6.2, 7, 8, 9.4]), ...[0.6, 1.4, 2.2, 3, 3.9, 4.8, 5.7, 6.6, 8, 10, 13].map(dust)] },
    todS: { dirs: 5, poses: [...film(DIVE, [0, 0.7, 1.3, 1.9, 2.4, 3, 3.6, 4.5, 5.4, 6.4, 7.4]), ...smoulder(DIVE[DIVE.length - 1][1])] },
    todM: { dirs: 5, poses: [...film(SELF, [0, 0.6, 1.2, 1.8, 2.4, 3.2, 4, 4.8, 5.6, 6.5, 7.4, 8.2, 9]), ...[0.6, 1.5, 2.4, 3.4, 4.4, 5.6, 7, 9, 13].map(dust)] },
    todX: { dirs: 5, poses: [0.4, 1.2, 2, 2.8, 3.6, 4.5, 5.5, 6.6, 8, 9.5, 11, 12.5, 14, 15.5, 17, 18.5, 20.5].map(burst) },
    hut: { dirs: 5, poses: [...BRAND, ...smoulder(BRAND[BRAND.length - 1])] },
    ball: { dirs: 8, poses: [0, 1, 2, 3].map((i) => pose({ solo: 2, slide: 1.1, wave: i / 4, wind: [0, 0.12, -1] })) },
  };
}

export const FEUERTEUFEL = new Figur('ft', { rennen: 1.72, gehen: 0.56, seit: 1, flucht: 1.72, vor: 0.64 }, moves, dress);
