// Der Blähling: war einmal der Kellermeister des Klosters. Den Wein hatte er schon ausgetrunken, da fand er unter dem Keller die
// Glut. Seitdem ist er aufgegangen wie ein Ballon: Kutte und Gürtelstrick halten ihn kaum noch zusammen, und über dem Bauch ist die
// Haut so dünn, dass er leuchtet wie ein Lampion. Darin schwappt es, und darin schwimmt, wen er zuletzt verschluckt hat. Die Backen
// sind prall, denn er hält die Luft an. Wehe, er tut es nicht mehr.
//
// In seiner Seite steckt ein Spund, wie in einem Fass. Ist die Hälfte seines Lebens weg, fliegt der heraus (solo = 1), und aus dem
// Loch faucht es (worn = 1). Holt er aus, bläht er sich auf (slide: 0..1), die Glut kocht hoch, der Strick reißt. Sterben kann er nur
// auf eine Art: er platzt. Was dann übrig ist, sagt stowed: BURST = der Bauch ist weg, und alles, was obenauf saß, fliegt nach der Uhr
// davon (toss, wave = Bilder seit dem Knall); LEGS = die Beine auch; EMPTY = nur die Sandalen stehen noch, und die leere Kutte segelt
// herunter (gp, gr; lp[0] = wie flach sie schon liegt).
//
// Sonst heißen die Felder: wave = Phase des Schwappens, wind = wohin es schwappt (zu seiner Linken, gestaucht, nach vorn).
import { emi, ramp, type Col } from '../gfx/pix';
import { at, bones, eight, Figur, pose, spray, TAU, toss, type Build, type Leg, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, cross, mix, mul, noise, norm, Puppet, rot, times, turn, type M3, type Spot, type V3 } from './puppe';

const SKIN = ramp('#110a12', '#271826', '#403038', '#5c4a4c', '#79665e', '#968473', '#b0a08a');
const SORE = ramp('#16080d', '#341019', '#561b22', '#7a2c2a', '#9a4536');
const HABIT = ramp('#0b0807', '#1a1210', '#2b1f19', '#3f2e24', '#564031', '#6e5541');
const HEMP = ramp('#1c130a', '#3f2d17', '#6b4f29', '#957343', '#bd9b62');
const OAK = ramp('#170d07', '#331d0f', '#573419', '#7f5028', '#a8733f', '#c99a60');
const IRON = ramp('#0a0b0d', '#1c2024', '#343a40', '#525a60', '#7a8388');
const LEATHER = ramp('#120a07', '#271610', '#412619', '#5d3a25', '#7a5133');
const HAIR = ramp('#0c0807', '#1c1210', '#30201a', '#483228');
const BONE = ramp('#1b130d', '#3b2e20', '#665439', '#94805a', '#bda97c', '#ded0a6');
/** Ruß dort, wo er aufgerissen ist – und die Brandflecken unter ihm */
const CHAR = ramp('#070505', '#120b09', '#1f1310', '#301d17', '#472b20');
export const SCORCH = ramp('#050303', '#0b0706', '#150d0a', '#20130e', '#2e1b13', '#b8481a');
/** Haut, hinter der es glüht: von dünn und weißglühend bis dick und dunkel. (Der Schatten ganz vorn leuchtet nicht, sonst wird er im Spiel rosa.) */
const GLOW: Col[] = [0x1e0a0b, emi('#5a1a10'), emi('#8a2e14'), emi('#c4541a'), emi('#ee8b26'), emi('#ffc452'), emi('#fff0b4')];
const EYE: Col = 0xcfc3a0,
  DARK: Col = 0x0a0606;

const K = 1.15;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [8.5, -1, 0], shoulder: [17, 19, 0], left: [0, 0, 0], right: [0, 0, 0], knee: 4, hand: 4, arm: 0.86 };
/** Der Bauch: Halbmesser und wo seine Mitte über der Hüfte sitzt */
const R: V3 = [22, 20.5, 21],
  MID: V3 = [0, 11.4, 3];
/** Der Spund: wo er sitzt (Anteile von R) und wohin er zeigt */
const BUNG: V3 = [0.8, 0.52, 0.3],
  OUT = norm([0.8, 0.6, 0.28]);
/** Der Strick: so tief unter der Mitte schneidet er ein */
const ROPE = -9.5;
/** Was fort ist (Pose.stowed) */
const BURST = 1,
  LEGS = 2,
  EMPTY = 4;

// ---------------------------------------------------------------- Haut, Wolle, Glut

/** Teigige Haut mit geplatzten Äderchen */
const skin =
  (seed: number) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.45 + seed * 5 + 40), Math.floor(s.y * 0.45 + s.z * 0.2 + seed + 40));
    if (n > 0.82) s.l += 0.1;
    else if (n < 0.16) s.l -= 0.13;
    if (Math.abs(Math.sin(s.y * 0.5 + 1.4 * Math.sin(s.x * 0.5 + seed) + seed)) < 0.07) s.l -= 0.16;
  };
/** Grobe Wolle in Falten, am Saum verkohlt */
const wool =
  (seed: number) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    const f = Math.sin(a * 6 + seed + 0.5 * Math.sin(s.y * 0.25));
    s.l += f > 0.7 ? 0.09 : f < -0.6 ? -0.14 : 0;
    if (noise(Math.floor(s.x * 0.6 + seed * 3 + 50), Math.floor(s.y * 0.6 + 50)) > 0.8) s.l -= 0.09;
  };

/** Der Schatten dessen, den er verschluckt hat, von der Glut an die Haut geworfen: Schädel, Wirbel, Rippen – und eine Hand, die herauswill */
function shade(a: number, y: number, q: Pose): boolean {
  const bob = 1.1 * Math.sin(q.wave * TAU);
  // der Schädel mitten im Bauch, ein wenig zur Seite geneigt: ihn muss man auch von weitem erkennen
  const u0 = (a - 0.1) * R[0] - 1.4 * q.wind[0],
    w0 = y - 3.6 - bob;
  const u = u0 * 0.975 + w0 * 0.22,
    w = w0 * 0.975 - u0 * 0.22;
  if (Math.hypot(u / 7.9, w / 6.9) < 1 || (Math.abs(u) < 5 && w < -3 && w > -10.4)) {
    if (Math.hypot((Math.abs(u) - 3.4) / 2.3, (w + 0.9) / 2.1) < 1) return false;
    if (Math.abs(u) < 0.9 + (w < -4 ? 0.5 : 0) && w < -3 && w > -5) return false;
    return !(w < -6.4 && w > -8.4 && Math.abs(u) < 4.4 && Math.floor(u + 20) % 2 === 0);
  }
  // Wirbel und Rippen hängen darunter
  if (w < -11 && w > -20) {
    if (Math.abs(u) < 1.2 && Math.floor(w + 40) % 3) return true;
    for (const r of [-12.4, -15.4, -18.4]) if (Math.abs(u) < 8 + (r + 15) * 0.5 && Math.abs(w - r + 0.05 * u * u) < 0.8) return true;
  }
  // die Hand am Rand: je heißer es wird, desto höher reißt er sie
  const p = (a + 0.74) * R[0] - q.wind[0],
    h = y + 3.4 - bob * 0.6 - 3 * Math.min(1, q.slide);
  if (Math.hypot(p, h) < 2.9 || (Math.abs(p + h * 0.2) < 1.6 && h < 0 && h > -9)) return true;
  for (const [t, l] of [[-0.78, 6.4], [-0.3, 8.2], [0.12, 8.6], [0.52, 7.8], [1.25, 5.4]]) {
    const along = p * Math.sin(t) + h * Math.cos(t),
      off = p * Math.cos(t) - h * Math.sin(t);
    if (along > 0 && along < l && Math.abs(off) < 0.95) return true;
  }
  return false;
}

/** Die Bauchhaut: unten schwappt die Glut, darüber glimmt es dunkler, und ganz oben ist die Haut wieder dick */
const lantern =
  (q: Pose, f: number) =>
  (s: Spot): Col | void => {
    const a = Math.atan2(s.x, s.z),
      x = s.x / f,
      y = s.y / f,
      z = s.z / f;
    const heat = Math.max(0, q.slide);
    const level = -2.6 + 9 * heat - 4 * q.worn + (0.45 * q.wind[0] * x + 0.45 * q.wind[2] * z) + 0.9 * Math.sin(a * 5 + q.wave * TAU);
    const n = noise(Math.floor(a * 7 + 40), Math.floor(y * 0.34 - q.wave * 4 + 60));
    let b: number;
    if (y < level) b = level - y < 1.4 ? 0.86 : 0.6 + (n > 0.62 ? 0.14 : n < 0.25 ? -0.1 : 0);
    else b = 0.62 - 0.017 * (y - level);
    b += 0.2 * heat + (s.l - 0.6) * 0.4;
    // wo der Strick einschneidet, wirft sie Falten
    if (Math.abs(y - ROPE) < 3.4 && heat < 0.95) b -= 0.13 * (1 - Math.abs(y - ROPE) / 3.4);
    // Adern
    for (const [i, a0] of [-1.15, -0.2, 0.95, 1.6, -1.9].entries()) if (y > level && Math.abs((a - a0) * 20 - 2.4 * Math.sin(y * 0.32 + i * 2) - Math.sin(y * 0.95 + i)) < 0.75) b -= 0.17;
    if (shade(a, y, q)) b = Math.min(b * 0.3, 0.15);
    const thick = (y - 12.5 + 1.2 * Math.sin(a * 5)) / 4;
    if (thick > 0 && heat < 1) {
      s.l -= 0.04;
      if (thick > 1 - heat) return skin(1)(s);
      b = Math.min(b, 0.32);
    }
    return GLOW[Math.max(0, Math.min(heat > 0.6 ? 6 : 5, Math.floor(b * 6.4)))];
  };

// ---------------------------------------------------------------- Seine Teile

/** Verbrühte Stellen und Blasen auf der Leichenhaut */
const scald =
  (seed: number) =>
  (s: Spot): void => {
    skin(seed)(s);
    const n = noise(Math.floor(s.x * 0.36 + seed * 7 + 60), Math.floor(s.y * 0.36 + s.z * 0.3 + seed + 60));
    if (n > 0.79) {
      s.ramp = SORE;
      s.l += 0.06;
    }
  };

/** Der Kopf: die Backen prall, die Augen treten ihm aus den Höhlen, die Zähne beißt er zusammen – dahinter glüht es schon. Ringsum der Kranz der Tonsur */
function head(p: Puppet, N: M3, o: V3, blow: number, off: boolean, hot: number): void {
  p.ball(N, o, v(0, 0.4, 0), v(6.2, 6, 6.2), SKIN, { group: 30, tex: scald(2) });
  p.ball(N, o, v(0, -3.6, 0.6), v(7.4, 3.8, 6.6), SKIN, { group: 30, tex: skin(3) });
  // der Haarkranz: vorn offen, versengt und strähnig
  p.ball(N, o, v(0, 0.6, -0.5), v(6.9, 6, 6.7), HAIR, { group: 31, clip: (x, y, z) => y > (-3 + 1.4 * Math.sin(Math.atan2(x, z) * 8)) * K && y < 2.6 * K && z < 1 * K, tex: (s) => void (Math.floor(Math.atan2(s.x, s.z) * 9 + 40) % 2 ? (s.l += 0.1) : (s.l -= 0.06)) });
  for (const s of [1, -1]) {
    p.ball(N, o, v(s * 6.3, 0, 0.2), v(1.1, 2, 1.5), SKIN, { group: 32 });
    p.ball(N, o, v(s * (4 + 0.8 * blow), -2.9, 3 + 0.4 * blow), v(2.9 + 1.2 * blow, 2.8 + blow, 2.8 + blow), SKIN, { group: 33, tex: (t) => (hot > 0.45 && noise(Math.floor(t.x * 0.8 + 30), Math.floor(t.y * 0.8 + 30)) > 0.72 ? GLOW[3] : scald(4)(t)) });
    // die Höhle, darin das Auge: gelb, rot gerändert, die Pupille ein Punkt
    p.ball(N, o, v(s * 2.7, 1.5, 4.6), v(2.3, 1.9, 1.5), SORE, { group: 34, tex: (t) => void (t.l -= 0.34) });
    p.ball(N, o, v(s * 2.6, 1.4, 5 + 0.5 * blow), v(1.6, 1.4, 1.6), [EYE], { group: 34, tex: (t) => (off ? (t.nz > 0.5 ? SORE[1] : SKIN[3]) : hot > 0.55 ? GLOW[6] : Math.hypot(t.nx, t.ny) < 0.42 && t.nz > 0 ? GLOW[4] : t.l < 0.5 ? SORE[4] : EYE) });
    p.limb(at(N, o, v(s * 0.9, 2.7, 6)), at(N, o, v(s * 5, 3.9, 4)), 1.15 * K, 0.8 * K, N[2], SKIN, { group: 35, tex: (t) => void (t.l -= 0.04) });
  }
  // die Nase ist ihm abgefallen, geblieben sind die Löcher
  p.ball(N, o, v(0, -0.4, 6), v(1.3, 1.3, 0.9), SKIN, { group: 36, tex: (s) => (s.ny < 0.35 && s.nz > 0.1 ? (hot > 0.3 ? GLOW[3] : DARK) : void 0) });
  // das Gebiss, von einer Backe zur anderen
  p.ball(N, o, v(0, off ? -4 : -3.5, 4.6 + 0.5 * blow), off ? v(2.9, 2.5, 2.6) : v(3.7, 1.6, 2.9), BONE, {
    group: 37,
    tex: (s) => {
      const x = Math.floor(s.x + 40);
      if (off) return s.y > 1.2 * K && x % 2 ? BONE[3] : s.nz > 0.2 ? (hot > 0.3 ? GLOW[4] : DARK) : SORE[1];
      // (zwischen den Reihen und in jeder zweiten Lücke scheint es durch)
      if (Math.abs(s.y) < 0.55 || (x % 3 === 0 && Math.abs(s.y) < 1.6)) return hot > 0.12 ? GLOW[Math.min(6, 3 + Math.floor(hot * 3))] : DARK;
      if (Math.abs(s.y) > 1.4) return SORE[Math.max(0, Math.min(4, Math.floor(s.l * 5)))];
      s.l += 0.1;
    },
  });
}

/** Ein Fuß in seiner Sandale */
function sandal(p: Puppet, T: M3, a: V3, group: number): void {
  p.box(T, a, v(0, -3, 2), v(3, 0.6, 5.8), LEATHER, { group });
  p.ball(T, a, v(0, -1.3, 2), v(2.8, 1.8, 5), SKIN, {
    group: group + 1,
    tex: (s) => {
      const z = s.z / K;
      if (Math.abs(z - 0.4) < 0.8 || Math.abs(z + 2.4) < 0.6) return LEATHER[Math.max(1, Math.min(4, Math.floor(s.l * 5)))];
      if (z > 3.4 && Math.floor(s.x + 20) % 2 === 0) s.l -= 0.2;
    },
  });
}

/** Ein kurzes, dickes Bein; stump = nur der Knöchel ist übrig, oben noch heiß */
function leg(p: Puppet, l: Leg, stump = false): void {
  const g = l.left ? 10 : 14;
  if (stump) p.limb(mix(l.a, l.k, 0.34), l.a, 2.9 * K, 2.6 * K, l.front, SKIN, { group: g, tex: (s) => (s.ny > 0.75 && s.t < 0.15 ? GLOW[3] : s.t < 0.32 ? void (s.ramp = CHAR) : skin(5)(s)) });
  else {
    p.limb(l.j, l.k, 5.2 * K, 4.4 * K, l.front, HABIT, { group: g, tex: wool(4 + l.s) });
    p.limb(l.k, l.a, 4 * K, 2.8 * K, l.front, SKIN, { group: g + 1, tex: (s) => (s.t < 0.2 + 0.06 * Math.sin(Math.atan2(s.nx, s.nz) * 5) ? void ((s.ramp = HABIT), (s.l -= 0.05)) : scald(6 + l.s)(s)) });
  }
  sandal(p, l.T, l.a, g + 2);
}

/** Der Spund: ein Eichenkeil mit einem Eisenring, die Stirn von Hammerschlägen platt. o = wo er im Fleisch steckt, d = wohin er zeigt */
function bung(p: Puppet, o: V3, d: V3, k = 1): void {
  const x = norm(Math.abs(d[1]) > 0.98 ? [1, 0, 0] : cross([0, 1, 0], d));
  const M: M3 = [x, cross(d, x), d];
  p.tube(M, o, [0, 0, 2 * k], 3.2 * k, 4.6 * k, OAK, { group: 80, tex: (s) => (s.nz > 0.7 ? void (Math.floor(s.x + 20) % 3 ? (s.l += 0.1) : (s.l -= 0.12)) : void (Math.floor(Math.atan2(s.x, s.y) * 4 + 20) % 2 ? (s.l -= 0.14) : 0)) });
  p.tube(M, o, [0, 0, 5.4 * k], 4 * k, 1.2 * k, IRON, { group: 81, tex: (s) => (s.nz > 0.7 && Math.hypot(s.x, s.y) < 3 * k ? void ((s.ramp = OAK), (s.l += Math.floor(s.x + 20) % 3 ? 0.06 : -0.14)) : void (s.l += 0.1)) });
}

/** Die Kutte über Rücken und Schultern: vorn ist sie ihm längst aufgeplatzt */
const torn = (f: number) => (x: number, y: number, z: number): boolean => {
  const a = Math.atan2(x, z),
    h = y / f;
  const open = 0.5 + 0.7 * Math.max(0, Math.min(1, (13 - h) / 15)) + 0.09 * Math.sin(h * 1.25) + 0.05 * Math.sin(h * 2.9 + 1);
  if (Math.abs(a) < open || h < -14.5 + 1.9 * Math.sin(a * 7) + 1.2 * Math.sin(a * 13 + 1)) return false;
  // den Rücken hinunter ist sie gerissen und mit groben Stichen wieder zugezogen
  if ((Math.PI - Math.abs(a)) * 20 < 1.7 + 0.8 * Math.sin(h * 1.7) + 0.5 * Math.sin(h * 3.1) && h < 9 && h > -13) return false;
  // Löcher, durch die es glüht
  for (const [a0, y0, r] of [[2.3, 4, 3.4], [-2.2, -5, 3.2], [1.72, -6, 3.4], [-1.7, -2, 3.6], [-2.5, 8, 2]]) if (Math.hypot((a - a0) * 19, h - y0) < r + 0.7 * Math.sin((a - a0) * 40 + h * 2)) return false;
  return true;
};

/** Der pralle Bauch samt Kutte, Strick und Spund */
function body(p: Puppet, q: Pose, C: M3, c: V3, f: number): void {
  const sq = q.wind[1];
  const h: V3 = [R[0] * f * (1 + 0.5 * sq), R[1] * f * (1 - sq), R[2] * f * (1 + 0.5 * sq)];
  p.ball(C, c, [0, 0, 0], h, SKIN, { group: 1, tex: lantern(q, f) });
  p.ball(C, c, [0, 0, 0], [h[0] + 1.3, h[1] + 1.1, h[2] + 1.3], HABIT, { group: 2, clip: torn(f), tex: wool(1) });
  // Kragen und Kapuze, hinten heruntergeschlagen
  p.ball(C, c, [0, h[1] * 0.86, -1.5], [12.5, 5.2, 11], HABIT, { group: 3, tex: wool(2) });
  p.ball(times(C, rot(0, -24, 0)), add(c, turn(C, [0, h[1] * 0.92, -10])), [0, 0, 0], [8.6, 7.4, 5.4], HABIT, { group: 4, tex: wool(3) });
  // die Stiche im Rücken
  for (let i = 0; i < 4; i++) {
    const y = (6.5 - 4.6 * i) * f,
      z = -h[2] * Math.sqrt(1 - (y / h[1]) ** 2) - 1.4;
    p.limb(at(C, c, [-4.2, y + 1.2, z + 0.5]), at(C, c, [4.2, y - 1.2, z + 0.5]), 0.8, 0.8, C[2], HEMP, { group: 5 });
  }
  // der Strick
  if (q.slide < 0.9) {
    const y0 = ROPE * f;
    p.ball(C, c, [0, 0, 0], [h[0] + 2.3, h[1] + 2, h[2] + 2.3], HEMP, { group: 5, clip: (x, y, z) => Math.abs(y - y0 - 0.5 * Math.sin(Math.atan2(x, z) * 3)) < 1.35, tex: (s) => void (Math.floor(Math.atan2(s.x, s.z) * 11 + s.y * 0.7 + 60) % 2 ? (s.l += 0.14) : (s.l -= 0.12)) });
    const r = Math.sqrt(Math.max(0, 1 - (y0 / h[1]) ** 2));
    const k = at(C, c, [-6, y0, h[2] * r + 1.6]);
    p.ball(C, k, [0, 0, 0], [2.3, 2, 1.8], HEMP, { group: 6 });
    for (const [x, l] of [[-1.6, 9], [1.8, 7]]) p.limb(k, add(k, turn(C, [x - 3 * q.wind[0], -l, 1.6 + 2 * q.wind[2]])), 1, 1.2, C[2], HEMP, { group: 6, tex: (s) => void (Math.floor(s.t * 5) % 2 ? (s.l -= 0.14) : (s.l += 0.06)) });
  } else for (const s of [1, -1]) {
    // gerissen: die Enden schnalzen davon
    const o = at(C, c, [s * h[0] * 0.8, ROPE * f, h[2] * 0.5]);
    p.limb(o, add(o, turn(C, [s * 9, 5, 5])), 1.2, 1.1, C[2], HEMP, { group: 6 });
    p.limb(add(o, turn(C, [s * 9, 5, 5])), add(o, turn(C, [s * 13, 12, 3])), 1.1, 1, C[2], HEMP, { group: 6 });
  }
  // der Spund – oder das Loch, aus dem es faucht
  const o = at(C, c, [h[0] * BUNG[0], h[1] * BUNG[1], h[2] * BUNG[2]]),
    d = turn(C, OUT);
  if (!q.worn) bung(p, o, d);
  else {
    p.ball(C, o, [0, 0, 0], [3.4, 3.4, 3.4], [GLOW[5]], { group: 80, tex: (s) => (s.l > 0.5 ? GLOW[6] : GLOW[4]) });
    p.flame = { at: add(o, mul(d, 3)), dir: d, size: 4.4 + 2.6 * Math.min(1, q.slide), shape: 1 + (Math.floor(q.wave * 8 + 0.01) % 3) };
  }
}

/** Glut, die erkaltet: Schollen aus Kruste, dazwischen leuchten die Fugen. t = Bilder, heat = 0..1 */
function ember(x: number, z: number, t: number, heat: number, l: number): Col {
  const u = x + 1.6 * Math.sin(z * 0.5 + 1),
    w = z + 1.6 * Math.sin(x * 0.45);
  const i = Math.floor(u / 10 + 40.3),
    k = w / 9 + (i % 2) * 0.5 + 40.2;
  // (an der Kante einer Scholle leuchtet es)
  if (Math.min((u / 10 + 40.3 - i) * 10, (k - Math.floor(k)) * 9) < 1.5) return GLOW[heat > 0.6 ? 5 : heat > 0.35 ? 4 : heat > 0.2 ? 3 : 2];
  const n = noise(i, Math.floor(k) + (heat > 0.5 ? Math.floor(t) : 0));
  return n < 1.25 - 1.3 * heat ? CHAR[Math.max(1, Math.min(3, Math.floor(l * 3 + n)))] : GLOW[Math.min(5, 2 + Math.floor(heat * 3))];
}

/** Was vom Bauch stehen bleibt: eine Schale mit zerfetztem Rand, darin der Rest der Glut. t = Bilder seit dem Knall */
function bowl(p: Puppet, H: M3, c: V3, t: number): void {
  const heat = Math.max(0.1, 0.95 - 0.075 * t);
  const rim = (a: number): number => -3.4 + 2 * Math.sin(a * 4 + 1) + 1.3 * Math.sin(a * 9);
  p.ball(H, c, [0, 0, 0], [R[0] - 1, R[1], R[2] - 1], SKIN, {
    group: 1,
    clip: (x, y, z) => y < rim(Math.atan2(x, z)),
    tex: (s) => {
      const a = Math.atan2(s.x, s.z);
      if (s.y > rim(a) - 1.5) return heat > 0.35 ? GLOW[4] : CHAR[2];
      if (Math.abs(a) > 1.2) {
        s.ramp = HABIT;
        return wool(1)(s);
      }
      if (s.y > rim(a) - 4) {
        s.ramp = CHAR;
        return;
      }
      const k = Math.floor((heat * 0.7 + (s.l - 0.6) * 0.4 + 0.12 * noise(Math.floor(a * 6 + 30), Math.floor(s.y * 0.4 + 30))) * 6);
      if (k > 1) return GLOW[Math.min(4, k)];
      // erkaltet: verbrannte Haut, in zwei, drei Rissen glimmt es noch
      for (const a0 of [-0.75, 0.05, 0.8]) if (Math.abs((a - a0) * 19 - 1.8 * Math.sin(s.y * 0.6 + a0 * 4)) < 0.6 && s.y < rim(a) - 5) return GLOW[2];
      s.ramp = SORE;
      s.l -= 0.12;
      return skin(1)(s);
    },
  });
  // die Glut darin: erst kocht sie, dann zieht sich eine Kruste darüber, und nur in den Rissen glimmt es noch
  p.ball(H, c, [0, -6.4, 0], [19, 2.2, 18], [GLOW[3]], { group: 7, tex: (s) => ember(s.x, s.z, t, heat, s.l) });
  // Fetzen am Rand
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + 0.2,
      l = 5 + 5 * noise(i, 2);
    const o = at(H, c, [Math.sin(a) * 19.5, rim(a) - 1, Math.cos(a) * 18.5]);
    p.limb(o, add(o, turn(H, [Math.sin(a) * l * 0.6, l * 0.62, Math.cos(a) * l * 0.6])), 2.4, 0.7, H[2], Math.cos(a) > 0.3 ? SKIN : HABIT, { group: 8, tex: (s) => void (s.t > 0.6 ? (s.ramp = CHAR) : 0) });
  }
}

/** Alles, was beim Knall davonfliegt: sein Kopf, die Ärmel, Fetzen, der Spund – und der, den er verschluckt hatte. force = wie heftig */
function debris(p: Puppet, C: M3, c: V3, t: number, force: number, legs: boolean, sleeves: boolean, worn: boolean): void {
  const F = force * 1.3;
  const go = (x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number): { at: V3; k: number } => toss(add(c, turn(C, [x, y, z])), [vx * F, vy * (0.5 + 0.4 * F), vz * F], r, t);
  // der Kopf: hoch hinauf, dann rollt er auf die Backe
  const a = go(0, 20, 0, 1.7, 9.5, 1, 6.4 * K);
  head(p, times(C, rot(50 * a.k, 380 * a.k - 20 * a.k, 74 * a.k)), a.at, 0.2, true, t < 5 ? 1 : 0);
  // der Verschluckte ist wieder frei: Schädel und Knochen
  const b = go(6, 6, 6, -2.2, 7.4, 1.7, 4.6 * K);
  const S = rot(-40 * b.k - 20, 300 * b.k, 60 * b.k);
  p.ball(S, b.at, v(0, 0.6, -0.4), v(4.4, 4.2, 4.8), BONE, { group: 50, tex: (s) => (s.nz > 0.35 && Math.hypot(Math.abs(s.x) - 1.9 * K, s.y - 0.2) < 1.5 * K ? DARK : void 0) });
  p.box(S, b.at, v(0, -3.4, 1.6), v(2.4, 1.7, 2.2), BONE, { group: 50, tex: (s) => (s.nz > 0.5 && Math.abs(s.y) < 0.8 && Math.floor(s.x + 20) % 2 ? DARK : void 0) });
  for (let i = 0; i < 7; i++) {
    const w = i * 2.4 + 0.7;
    const o = go(4 * Math.cos(w), 4 * noise(i, 3), 4 * Math.sin(w), Math.cos(w) * (1.8 + 1.6 * noise(i, 4)), 5 + 4 * noise(i, 5), Math.sin(w) * (1.8 + 1.4 * noise(i, 6)), 1.4);
    const M = rot(200 * o.k * noise(i, 7) + i * 50, 0, 90 - 260 * (1 - o.k) * noise(i, 8));
    const l = 4.5 + 2.5 * noise(i, 9);
    p.limb(at(M, o.at, [0, -l, 0]), at(M, o.at, [i & 1 ? 2 : 0, l, 0]), 1.5, 1.2, [0, 0, 1], BONE, { group: 51 + i });
  }
  // die Ärmel, die Hände noch dran
  if (sleeves) for (const s of [1, -1]) {
    const o = go(s * 17, 10, 0, s * 2.7, 5.4 + s, -0.6 + s * 0.7, 3.4);
    const M = rot(s * 60 * o.k, 0, s * -80 + 240 * s * (1 - o.k));
    const e = at(M, o.at, [0, 5, 0]);
    p.limb(at(M, o.at, [0, -7, 0]), e, 3.4, 4.4, [0, 0, 1], HABIT, { group: 60 + s, tex: (q) => (q.t < 0.12 ? (t < 7 ? GLOW[4] : CHAR[1]) : wool(7)(q)) });
    p.limb(e, at(M, o.at, [0, 11, 1]), 2.4, 2.1, [0, 0, 1], SKIN, { group: 60 + s });
    for (const x of [-1.6, 0, 1.6]) p.limb(at(M, o.at, [x * 0.6, 11.5, 1]), at(M, o.at, [x * 1.5, 15, 1.6]), 1.1, 0.8, [0, 0, 1], SKIN, { group: 62 + s });
  }
  // Fetzen von Haut und Kutte
  for (let i = 0; i < 12; i++) {
    const w = i * 2.4;
    const o = go(14 * Math.cos(w), 10 * noise(i, 11) - 2, 14 * Math.sin(w), Math.cos(w) * (2.4 + 2.2 * noise(i, 12)), 3 + 5 * noise(i, 13), Math.sin(w) * (2.2 + 2 * noise(i, 14)), 1);
    const M = rot(i * 70, (1 - o.k) * 300 * noise(i, 15) + 10 * noise(i, 16), (1 - o.k) * 200);
    p.ball(M, o.at, [0, 0, 0], [3 + 2.4 * noise(i, 17), 1, 2.4 + 2 * noise(i, 18)], i % 3 ? HABIT : SKIN, { group: 65 + i, tex: (s) => (t < 6 && Math.hypot(s.x, s.z) > 2.6 ? GLOW[4] : void (noise(Math.floor(s.x + 20), Math.floor(s.z + i * 9)) > 0.6 ? (s.ramp = CHAR) : 0)) });
  }
  if (!worn) {
    const o = go(18, 10, 6, 3.6, 6, 1.4, 3);
    const M = rot(240 * o.k, 0, 90 + 300 * (1 - o.k));
    bung(p, o.at, M[1], 0.9);
  }
  if (legs) for (const s of [1, -1]) {
    const o = go(s * 8, -14, 0, s * 1.9, 6.4 - s * 1.2, s * 1.4 - 0.6, 3.6);
    const M = rot(s * 70 * o.k, 0, s * (84 * o.k + 300 * (1 - o.k) * o.k));
    const l: Leg = { s: s as 1 | -1, left: s > 0, j: at(M, o.at, [0, 9, 0]), k: at(M, o.at, [0, 1, 2]), a: at(M, o.at, [0, -9, 0]), T: M, front: M[2] };
    leg(p, l);
  }
  // und die Glut selbst
  if (t < 7) for (let i = 0; i < 40; i++) {
    const w = i * 2.4,
      r = (3 + 6 * noise(i, 21)) * Math.sqrt(t + 0.4) * 1.5 * F;
    p.drops.push({ at: add(c, [Math.cos(w) * r, (noise(i, 22) - 0.25) * r * 1.5 + 2 * t - 0.55 * t * t, Math.sin(w) * r]), size: noise(i, 23) > 0.2 + t * 0.12 ? 2 : 1 });
  }
}

// ---------------------------------------------------------------- Das Ganze

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = CHAR;
  p.sparks = [GLOW[5], GLOW[4]];
  const B = bones(q, BUILD);
  const { H, hip, C, N, G, g } = B;
  // ---- nur der Spund: er wirbelt davon und zieht Funken hinter sich her
  if (q.solo === 1) {
    bung(p, add(g, mul(G[1], -3)), G[1]);
    for (let i = 0; i < 5 * q.wave; i++) p.drops.push({ at: add(g, [noise(i, 1) * 5 - 2, 3 + i * 2.2, 5 + i * 3]), size: i < 2 ? 2 : 1 });
    return p;
  }
  // (er schwillt um seinen Schwerpunkt, aber die Beine drückt es ihm nicht in den Boden)
  const f = 1 + 0.17 * q.slide;
  const c = at(C, add(hip, turn(H, [0, 3 * K, 0])), [MID[0], MID[1] - 3 * K + R[1] * (f - 1) * 0.8, MID[2]]);
  p.muzzle = c;

  if (q.stowed) {
    const t = q.wave;
    // (die Stücke fliegen dort los, wo er stand: gemessen von der Haltung im Augenblick des Knalls)
    const from: V3 = v(0, 30, 2);
    debris(p, rot(0, 0, 0), from, t, q.lp[1], !!(q.stowed & LEGS), !(q.stowed & EMPTY), !!q.worn);
    if (q.stowed & EMPTY) {
      for (const l of B.legs) leg(p, l, true);
      empty(p, G, g, q.lp[0], t);
    } else if (!(q.stowed & LEGS)) {
      for (const l of B.legs) leg(p, l);
      bowl(p, H, at(H, hip, MID), t);
      // umgekippt läuft er aus (gp: wohin, gr[0] = wie weit)
      const w = q.gr[0];
      if (w > 0) p.ball(rot(0, 0, 0), q.gp, [0, 0, 0], [w, 1.1, w * 0.8], [GLOW[3]], { group: 9, clip: (x, _y, z) => Math.hypot(x, z * 1.25) < w * (0.8 + 0.2 * Math.sin(Math.atan2(x, z) * 5)), tex: (s) => ember(s.x + 9, s.z, t, Math.max(0.32, 1 - 0.15 * (t - 11)), s.l) });
    }
    return p;
  }

  for (const l of B.legs) leg(p, l);
  body(p, q, C, c, f);
  const hot = q.slide;
  head(p, N, at(C, c, [0, R[1] * f * (1 - q.wind[1]) + 3.4, 1.6]), Math.min(1, 0.25 + q.slide), false, hot);
  // die Arme reichen ihm längst nicht mehr um den Bauch
  for (const a of B.arms) {
    const gr = a.left ? 20 : 24;
    const by = turn(C, [a.s * R[0] * (f - 1) * 0.9, R[1] * (f - 1) * 0.6, 0]);
    const sh = add(a.sh, by),
      e = add(a.e, by),
      h = add(a.hand, by);
    p.limb(sh, e, 5 * K, 4.2 * K, C[2], HABIT, { group: gr, tex: wool(8 + a.s) });
    p.limb(e, mix(e, h, 0.4), 4.2 * K, 4.9 * K, C[2], HABIT, { group: gr, tex: (s) => (s.t > 0.96 ? void (s.l -= 0.2) : wool(9 + a.s)(s)) });
    p.limb(mix(e, h, 0.3), h, 2.7 * K, 2.2 * K, C[2], SKIN, { group: gr + 1, tex: skin(10 + a.s) });
    // dicke Finger, weit gespreizt
    for (const x of [-1, 0, 1]) {
      const M = a.M;
      p.limb(at(M, h, v(x * 1.2, 0.6, 0.4)), at(M, h, v(x * 2.6, 4.2 - Math.abs(x) * 0.7, 1)), 1.35 * K, 0.95 * K, C[2], SKIN, { group: gr + 2 });
    }
    p.limb(h, at(a.M, h, v(0, 1.6, 3)), 1.3 * K, 0.9 * K, C[2], SKIN, { group: gr + 2 });
  }
  if (q.hurt > 0 && q.spray > 0) spray(p, C, at(C, c, [-4, 4, R[2]]), q.spray, 15);
  return p;
}

/** Die leere Kutte: erst bläht sie sich wie ein Schirm, zuletzt ist sie ein Haufen Wolle, in dem es noch glimmt. flat = 0..1 */
function empty(p: Puppet, G: M3, g: V3, flat: number, t: number): void {
  const w = 17 + 3 * flat,
    h = 13 - 9 * flat;
  p.ball(G, g, [0, 0, 0], [w, h, w * 0.86], HABIT, { group: 40, clip: (x, y, z) => y > -h * 0.55 + 1.6 * Math.sin(Math.atan2(x, z) * 6), tex: (s) => {
    // das Loch, wo der Bauch war
    const d = Math.hypot(s.x - 1, (s.z - 7) * 1.1) + 1.4 * Math.sin(Math.atan2(s.x, s.z - 7) * 5);
    if (s.ny > 0 && d < 6) return d > 4.6 && t < 13 ? GLOW[3] : CHAR[d > 4.6 ? 2 : 0];
    wool(1)(s);
  } });
  p.ball(G, g, [0, h * 0.75, -7], [8, 3 + 3 * (1 - flat), 6], HABIT, { group: 41, tex: wool(3) });
  for (const s of [1, -1]) {
    const o = at(G, g, [s * w * 0.8, h * 0.2, 0]);
    p.limb(o, at(G, g, [s * (w + 8), flat > 0.7 ? 0 : 7 * Math.sin(t * 1.3 + s) - 1, 3 * s]), 4, 4.6 - 1.4 * flat, G[2], HABIT, { group: 42 + s, tex: (q) => (q.t > 0.94 ? void (q.l -= 0.25) : wool(5)(q)) });
  }
}

// ---------------------------------------------------------------- Haltungen

/** Breitbeinig, zurückgelehnt gegen das Gewicht, die Arme weit weg vom Bauch */
const STAND: Part = {
  hip: [0, 19, 0], hr: [0, -5, 0], cr: [0, 0, 0], nr: [0, 7, 0],
  fl: [9, 4, 1.5], fr: [-9, 4, 0], tl: [24, 0, 0], tr: [-24, 0, 0], kl: [0.7, 0.2, 0.7], kr: [-0.7, 0.2, 0.7],
  gm: 2, al: 0, ar: 0, hm: 1, hl: [26, 9, 7], hd: [-26, 9, 7], el: [0.5, -1, -0.2], er: [-0.5, -1, -0.2],
  wind: [0, 0, 0], lp: [0, 1, 0],
};
const st = (...o: Part[]): Pose => pose(STAND, ...o);

/** Er watschelt: erst kippt er über das eine Bein, dann über das andere, und die Glut schwappt hinterher. A = halbe Schrittlänge */
function waddle(ph: number, A: number, k: number, ...o: Part[]): Pose {
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU),
    twice = Math.cos(2 * ph * TAU);
  const foot = (u: number): { z: number; y: number; toe: number } => {
    u -= Math.floor(u);
    if (u < 0.5) return { z: A * (1 - 4 * u), y: 4, toe: 0 };
    const w = (u - 0.5) * 2;
    return { z: -A * Math.cos(w * Math.PI), y: 4 + 5.4 * k * Math.sin(w * Math.PI), toe: w < 0.5 ? 26 * k * (1 - w * 2) : -18 * k * (w - 0.5) * 2 };
  };
  const l = foot(ph),
    r = foot(ph + 0.5);
  return st({
    hip: [2.8 * k * s, 19 - 1.2 * k * twice, 0], hr: [9 * k * c, -4 + 3 * k, -11 * k * s], cr: [-6 * k * c, 0, 5 * k * s], nr: [-3 * k * c, 7 - 2 * k, 7 * k * s],
    fl: [8.4, l.y, l.z], fr: [-8.4, r.y, r.z], tl: [18, l.toe, 0], tr: [-18, r.toe, 0],
    hl: [25, 9 + 6 * k * Math.sin(ph * TAU - 0.6), 7 + 3 * k * c], hd: [-25, 9 - 6 * k * Math.sin(ph * TAU - 0.6), 7 - 3 * k * c],
    wave: ph, wind: [0.7 * k * Math.sin(ph * TAU - 1.1), 0.05 * k * twice, 0.3 * k * Math.sin(2 * ph * TAU)],
  }, ...o);
}

function moves(): Partial<Record<MoveName, Move>> {
  const idle = (ph: number, ...o: Part[]): Pose => st({ wave: ph, slide: 0.05 + 0.07 * Math.sin(ph * TAU), wind: [0.22 * Math.sin(ph * TAU), 0.02 * Math.cos(ph * TAU), 0], hl: [26, 8 + Math.sin(ph * TAU), 7], hd: [-26, 8 + Math.sin(ph * TAU + 1), 7] }, ...o);
  /** Gleich ist es so weit: auf Zehenspitzen, die Arme gehen hoch, er hält sich den Mund zu und kann es doch nicht halten */
  const swell = (k: number, i: number): Pose => {
    const s = i & 1 ? 1 : -1;
    return st({
      hip: [1.4 * s * (1 - k * 0.5), 19 + 2.6 * k, 0], hr: [0, -5 - 5 * k, -5 * s * (1 - 0.6 * k)], nr: [0, 4 - 24 * k, 4 * s],
      fl: [9.4, 4 + (s < 0 ? 3.2 : 0.6 + 1.6 * k), 1], fr: [-9.4, 4 + (s > 0 ? 3.2 : 0.6 + 1.6 * k), 1], tl: [24, 24 * k, 0], tr: [-24, 24 * k, 0],
      hl: [26 + 2 * k, 9 + 13 * k, 7 - 5 * k], hd: [-26 - 2 * k, 9 + 13 * k, 7 - 5 * k], el: [0.6, -1 + 0.6 * k, -0.3], er: [-0.6, -1 + 0.6 * k, -0.3],
      slide: k, wave: i * 0.29, wind: [0.3 * s * (1 - k), i & 1 ? 0.04 : -0.03, 0],
    });
  };
  const hurt = (o: Part): Pose => st({ hurt: 3, wave: 0.3, slide: 0.12 }, o);
  // ---- Platzen
  const POP: Part = { slide: 1.7, nr: [0, -26, 0], hip: [0, 22.4, 0], fl: [9.4, 5.4, 1], fr: [-9.4, 5.4, 1], tl: [24, 24, 0], tr: [-24, 24, 0], hl: [30, 22, 2], hd: [-30, 22, 2], wave: 0.4, wind: [0, -0.02, 0] };
  /** Bilder seit dem Knall */
  const since = (i: number): number => Math.max(0, i - 0.6);
  return {
    // er wiegt sich; ab und zu schaut er sich um, so weit der Kragen es zulässt
    wache: { dirs: 8, poses: [0, 0.25, 0.5, 0.75].map((ph) => idle(ph)).concat([idle(0.1, { nr: [42, 4, 0] }), idle(0.6, { nr: [-42, 4, 0] })]) },
    gehen: { dirs: 8, poses: eight((ph) => waddle(ph, 6, 0.65)) },
    rennen: { dirs: 8, poses: eight((ph) => waddle(ph, 11.1, 1)) },
    bereit: { dirs: 3, poses: [idle(0.1), idle(0.6)] },
    zielen: { dirs: 3, poses: [swell(0.16, 0), swell(0.34, 1), swell(0.5, 2), swell(0.68, 3), swell(0.86, 4), swell(1.02, 5), swell(1.14, 6)] },
    treffer: {
      dirs: 8,
      poses: [
        hurt({ hr: [-20, -8, 12], nr: [22, -8, 10], hip: [2, 19, -1.5], hl: [24, 18, 9], hd: [-27, 2, 6], wind: [-0.9, 0.09, -0.3], spray: 0.6 }),
        hurt({ hr: [-10, -6, 6], nr: [10, 0, 4], hip: [1, 19, -0.8], hl: [26, 12, 8], hd: [-26, 6, 7], wind: [0.7, -0.05, 0.2], wave: 0.55 }),
        hurt({ hr: [20, -8, -12], nr: [-22, -8, -10], hip: [-2, 19, -1.5], hl: [27, 2, 6], hd: [-24, 18, 9], wind: [0.9, 0.09, -0.3], spray: 0.6 }),
        hurt({ hr: [10, -6, -6], nr: [-10, 0, -4], hip: [-1, 19, -0.8], hl: [26, 6, 7], hd: [-26, 12, 8], wind: [-0.7, -0.05, 0.2], wave: 0.55 }),
        hurt({ hr: [0, -18, 0], nr: [0, 20, 0], hip: [0, 18.4, -2.6], hl: [25, 15, 12], hd: [-25, 15, 12], wind: [0, 0.12, -1], spray: 0.6 }),
        hurt({ hr: [0, -10, 0], nr: [0, 12, 0], hip: [0, 18.8, -1.2], hl: [26, 11, 9], hd: [-26, 11, 9], wind: [0, -0.06, 0.8], wave: 0.55 }),
      ],
    },
    // die Beine haben es nicht mitbekommen: sie stehen noch einen Augenblick da, dann geben erst die Knie nach
    todK: {
      dirs: 5,
      poses: [st(POP)].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((i) => {
        const sway = i < 9 ? 5 * Math.sin(i * 0.8) * Math.min(1, i / 4) : 0;
        const F: Part = { stowed: BURST, wave: since(i), off: 1, gr: [0, 0, 0] };
        if (i < 9) return st(F, { hip: [0, 19 - (i < 3 ? 2.4 : 0), 0], hr: [0, -3, sway] });
        // (die Knie gehen nach außen, der Topf setzt auf, kippt zu seiner Rechten und schwappt über)
        const [y, x, roll, spill] = [[15.5, -1, -7, 0], [10.6, -1, -4, 0], [6.4, 0, 6, 0], [6.8, 1, 24, 10], [8, 2, 38, 16], [7.6, 2, 33, 19], [7.7, 2, 35, 20]][i - 9];
        return st(F, {
          hip: [x, y, -1], hr: [0, 6, roll], kl: [1, 0.5, 0.3], kr: [-1, 0.5, 0.3], tl: [44, 0, 0], tr: [-44, 0, 0],
          fl: [9 + 0.5 * (i - 8), 4, 3 + 0.6 * (i - 8)], fr: [-9 - 0.9 * (i - 8), 4, 2 + 0.8 * (i - 8)], gm: 2, gp: [-27, 0.4, 7], gr: [spill, 0, 0],
        });
      })),
    },
    // es setzt ihn auf den Hosenboden: da sitzt er dann wie ein geplatzter Topf
    todR: {
      dirs: 5,
      poses: [st(POP)].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => {
        const [y, z, pitch] = [[20, -1, -10], [22, -4, -18], [20, -7, -24], [15, -10, -26], [10.4, -12, -20], [11.4, -12.6, -12], [10.4, -13, -15], [10.4, -13, -13], [10.4, -13, -13], [10.4, -13, -13], [10.4, -13, -13], [10.4, -13, -13]][i - 1];
        const k = Math.min(1, i / 5);
        const kick = i === 6 ? 2.5 : i === 8 ? 1.6 : 0;
        return st({ stowed: BURST, wave: since(i), off: 1, gr: [0, 0, 0] }, { hip: [0, y, z], hr: [0, pitch, 0], fl: [9 + 2 * k, 4 + (i < 5 ? 3 * i : 1.4 + kick), 1.5 + (6 + 0.4 * z) * k], fr: [-9 - 2 * k, 4 + (i < 5 ? 2.4 * i : 1.2), (7 + 0.4 * z) * k], tl: [26, -52 * k, 0], tr: [-30, -46 * k, 0], kl: [0.5, 1, 0.5], kr: [-0.5, 1, 0.5] });
      })),
    },
    // er hat es bis zum Ende angehalten: nur die Sandalen stehen noch da, und die Kutte kommt nach
    todM: {
      dirs: 5,
      poses: [st(POP)].concat(([[34, 0, 0, 0, 0], [50, 1, -8, 4, 0], [60, 3, -14, 8, 0], [64, 4, -6, 12, 0], [61, 1, 10, 6, 0.05], [54, -4, 18, 2, 0.1], [46, -7, 10, 8, 0.1], [38, -4, -10, 10, 0.1], [30, 3, -18, 4, 0.15], [22, 5, -8, 6, 0.25], [13, 2, 4, 2, 0.5], [6, 1, 2, 0, 0.8], [3.6, 1, 0, 0, 1], [3.4, 1, 0, 0, 1]] as number[][]).map(([y, x, roll, pitch, flat], i) =>
        st({ stowed: BURST | EMPTY, wave: since(i + 1), off: 1, gp: [x, y, -9 * flat], gr: [i * 14, pitch, roll], lp: [flat, 1.1, 0], hip: [0, 19, 0], hr: [0, 0, 0] }))),
    },
    // eine Explosion kam ihm zuvor: es bleibt nichts beieinander
    todX: { dirs: 5, poses: [st(POP)].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => st({ stowed: BURST | LEGS, wave: since(i), off: 1, lp: [0, 1.45, 0] }))) },
    // der Spund: schräg hinaus, zweimal aufgesprungen, dann rollt er aus
    hut: {
      dirs: 5,
      poses: ([[0, 38, 0, 40, 1], [5, 45, 40, 130, 1], [10, 47, 80, 230, 1], [15, 43, 120, 330, 0.8], [20, 33, 150, 430, 0.6], [24, 18, 180, 520, 0.4], [28, 3, 200, 620, 0.2], [31, 10, 215, 700, 0], [34, 8, 228, 780, 0], [36, 3, 240, 810, 0], [37.4, 3, 262, 810, 0], [38, 3, 270, 810, 0]] as number[][]).map(([z, y, yaw, roll, tail]) =>
        pose({ off: 1, solo: 1, gm: 2, gp: [0, y, -z * 0.8], gr: [yaw, 0, roll], wave: tail })),
    },
  };
}

export const BLAEHLING = new Figur('bl', { rennen: 0.8, gehen: 0.43 }, moves, dress);
