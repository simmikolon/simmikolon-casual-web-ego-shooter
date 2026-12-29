// Was nur der Stundenfürst an sich trägt. Den Leib, den alle neun Fürsten teilen, zeichnet fuerst.ts; hier liegt, was an ihm Uhr ist.
//
// Man hat ihn vergoldet, bei lebendigem Leib, damit er ewig hält. Er hat gehalten, das Gold nicht: Es blättert, und darunter ist er blau angelaufen.
// Zwischen seinen Hörnern, die zusammen eine Mondsichel sind, steht die schwarze Sonne. Dem Gesicht auf seinem Bauch hat er ein Zifferblatt gemacht:
// Die Zeiger hat er ihm durch die Nase genagelt, und sie stehen auf fünf vor zwölf. Am Schweif schwingt das Pendel, aus den
// Schultern stehen ihm Räder, und was in der Sanduhr zwischen seinen Beinen rinnt, war einmal jemandes Zeit.
//
// Maße in Einheiten des Schützen, wie in fuerst.ts (K = Maßstab); `wave` läuft je Bewegung einmal von 0 bis 1, alles hier geht darin auf.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, TAU, type Pose } from './figur';
import { add, cross, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';

const K = 2.1;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const si = (ph: number, o = 0): number => Math.sin((ph + o) * TAU);
const low = (p: V3, y: number): V3 => [p[0], Math.max(p[1], y), p[2]];

/** Blattgold: stumpfer als die Krone, denn es ist alt */
export const LEAF = ramp('#1a1006', '#46300e', '#7c5819', '#b0842e', '#d9ae4c', '#f6da8c');
/** Rotguss: die Räder in den Schultern */
const BRASS = ramp('#150e07', '#38240e', '#64431a', '#966b2c', '#c69a48', '#efd287');
const STEEL = ramp('#0a0c14', '#1c2130', '#363e52', '#5d687e', '#96a1b2', '#dfe6ee');
const BLACK = ramp('#020205', '#06070e', '#0e101c', '#1c2032', '#39405a');
const GLASS = ramp('#0a0e20', '#1a2348', '#31417a', '#6076b0', '#b4c6ea', '#f2f8ff');
const BLOOD = ramp('#130204', '#2c0508', '#4c0a0d', '#741314', '#9c241e', '#c4402e');
const BONE = ramp('#1a201f', '#36413c', '#5d695d', '#8a937f', '#b5b99f', '#dad8bf');
const NIGHT: Col = 0x05050c;

/** weich statt gewürfelt: zusammenhängende Flecken (0..1) */
function cloud(x: number, y: number): number {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    w = y - j;
  const a = u * u * (3 - 2 * u),
    b = w * w * (3 - 2 * w);
  const n = noise(i, j) * (1 - a) + noise(i + 1, j) * a,
    m = noise(i, j + 1) * (1 - a) + noise(i + 1, j + 1) * a;
  return n * (1 - b) + m * b;
}

/** Blattgold auf toter Haut: große Fladen mit heller Kante, die einen Schatten werfen. Sagt, ob hier noch etwas davon klebt */
export function gilded(s: Spot, seed: number): boolean {
  const c = cloud(s.x * 0.082 + seed * 3.7 + 60, s.y * 0.082 + seed * 1.9 + 60) + 0.1 * s.ny;
  if (c < 0.42) return false;
  if (c < 0.5) {
    // (es steht vom Fleisch ab)
    s.l -= 0.34;
    return true;
  }
  s.ramp = LEAF;
  if (c < 0.57) s.l += 0.2;
  // gerissen, wo er sich bewegt
  else if (Math.abs(Math.sin(s.x * 0.17 + 1.9 * Math.sin(s.y * 0.13 + seed))) < 0.11) s.l -= 0.36;
  else s.l -= 0.03;
  return true;
}

/** Ein Horn ist eine halbe Mondsichel: hell, mit Kratern, und zwei goldenen Reifen. t = Anteil seiner Länge, a = Winkel ringsum */
export function moonstone(s: Spot, t: number): void {
  if (Math.abs(t - 0.15) < 0.022 || Math.abs(t - 0.46) < 0.02) {
    s.ramp = LEAF;
    s.l += 0.12;
    return;
  }
  const a = Math.atan2(s.nx, s.nz) / 1.05 + 20,
    b = t * 9 + (Math.floor(a) & 1) * 0.5;
  const n = noise(Math.floor(a) + 3, Math.floor(b) + 7);
  if (n > 0.36 && t < 0.86) {
    // ein Krater: der Rand fängt Licht, der Grund liegt im Schatten
    const d = Math.hypot(a - Math.floor(a) - 0.5, b - Math.floor(b) - 0.5) / (0.2 + 0.26 * n);
    if (d < 0.72) s.l -= 0.26;
    else if (d < 1.05) s.l += 0.12;
  }
  s.l += 0.06;
}

/** Die schwarze Sonne zwischen den Hörnern: eine Scheibe Nacht mit einem Kranz aus Licht. F = wie stark er brennt (0..1,6) */
export function blackSun(p: Puppet, q: Pose, M: M3, c: V3, G: Col[], F: number): void {
  const r = 5 + 0.25 * si(q.wave);
  // der Strahlenkranz: lange und kurze Zungen, quer zum Blick und längs, damit er von jeder Seite einer ist
  const x = norm([M[0][0], 0, M[0][2]]),
    z = cross(x, [0, 1, 0]);
  for (let i = 0; i < 24; i++) {
    const flat = i < 16;
    // (die längs stehen nur oben und unten: sonst stächen sie von vorn aus der Scheibe)
    const a = flat ? (i / 16) * TAU + 0.05 * si(q.wave, i * 0.3) : (i & 1 ? -1 : 1) * (1.14 + ((i - 16) >> 1) * 0.29);
    const l = r + 1 + (i & 1 ? 1 : 2.1) * (0.55 + 1.35 * F) * (0.78 + 0.34 * si(q.wave * 2, i * 0.37));
    const d = add(mul(flat ? x : z, Math.cos(a)), [0, Math.sin(a), 0]);
    p.limb(add(c, mul(d, r * 0.8 * K)), add(c, add(mul(d, l * K), mul(q.wind, 1.6 * F))), (i & 1 ? 1.15 : 1.55) * K, 0.2 * K, z, G, { group: 74, tex: (s) => G[s.t < 0.55 ? 1 : 2] });
  }
  p.ball(M, c, [0, 0, 0], v(r + 0.9, r + 0.9, r + 0.9), BLACK, {
    group: 73,
    tex: (s): Col | void => {
      // (am hellsten ist es, wo sie die andere Sonne gerade noch nicht verdeckt)
      if (s.f < 0.34) return G[1];
      if (s.f < 0.56) return G[0];
      if (s.f < 0.64) return G[2];
      return NIGHT;
    },
  });
}

/** Ein Zahnrad, z = seine Achse. r = bis zur Zahnspitze, by = so weit gedreht (Bogenmaß); sunk: unter dieser Höhe (Raum des Rads) steckt es im Fleisch */
export function gear(p: Puppet, M: M3, c: V3, r: number, half: number, teeth: number, by: number, g: number, sunk = -99): void {
  const R = r * K;
  p.tube(M, c, [0, 0, 0], R, half * K, BRASS, {
    group: g,
    clip: (x, y) => {
      const d = Math.hypot(x, y) / R;
      if (d > 0.8) return ((((Math.atan2(y, x) + by) / TAU) * teeth + 40) % 1) < 0.54;
      return d > 0.62 || d < 0.3 || ((((Math.atan2(y, x) + by) / TAU) * 5 + 40) % 1) < 0.34;
    },
    tex: (s): Col | void => {
      const d = Math.hypot(s.x, s.y) / R;
      if (s.y / K < sunk + 1.4 + 0.9 * noise(Math.floor(s.x * 0.5) + 30, 3)) {
        s.ramp = BLOOD;
        s.l += 0.1;
        return;
      }
      if (d < 0.13) return NIGHT;
      // Kranz und Nabe sind abgedreht: eine helle Kante, eine Rille
      if (Math.abs(s.nz) > 0.5) s.l += (d > 0.72 && d < 0.8) || (d > 0.24 && d < 0.3) ? 0.2 : d > 0.62 && d < 0.68 ? -0.26 : -0.02;
      else s.l -= 0.12;
    },
  });
}

/** Rabenfedern statt Hermelin. line = die Kragenlinie, spine = die Mitte des Leibs */
export function feathers(p: Puppet, q: Pose, line: V3[], spine: V3, C: M3, R: Col[], g: number): void {
  // (je zwei liegen auf Lücke: unten hängen sie, darüber stehen sie ab)
  for (let i = 0; i < line.length * 2 - 1; i++) {
    const a = i % 2 ? mix(line[i >> 1], line[(i >> 1) + 1], 0.5) : line[i >> 1];
    const out = norm(sub(a, spine)),
      k = i & 1,
      n = noise(i, 11);
    const d = norm(add(add(mul(out, k ? 0.8 : 1), [0, (k ? -0.85 : 0.3) + 0.3 * (n - 0.5), 0]), add(mul(q.wind, 0.24), [0, 0.1 * si(q.wave, i * 0.11), 0])));
    const l = (k ? 8.6 : 7.6) * (0.85 + 0.3 * n);
    const b = add(a, mul(d, l * 0.66 * K)),
      e = add(b, mul(norm(add(d, [0, -0.3, 0])), l * 0.46 * K));
    // (ein heller Kiel, zu beiden Seiten die dunkle Fahne, und wo sie reißt, sieht man hindurch)
    const quill = (s: Spot): void => void (Math.abs(s.nx) < 0.3 ? (s.l += 0.34) : (s.l -= 0.12 + (Math.sin(s.y * 1.25 + Math.abs(s.x)) > 0.6 ? 0.16 : 0)));
    p.limb(a, b, 1.3 * K, 1.9 * K, C[2], R, { group: g + (i % 3), tex: quill });
    p.limb(b, e, 1.9 * K, 0.15 * K, C[2], R, { group: g + (i % 3), tex: quill });
  }
}

/**
 * Ein goldener Reif mit zwölf Strichen, und zwei Zeiger, durch die Nase genagelt. on(x, y, d) = Ort auf dem Gesicht (Einheiten des Gesichts), d davor;
 * long = so weit zerrt das aufgerissene Maul den unteren Bogen in die Länge (1 = gar nicht).
 */
export function dial(p: Puppet, q: Pose, C: M3, on: (x: number, y: number, d: number) => V3, long: number): void {
  const n = 24;
  const R = (i: number, k = 1, d = 0.9): V3 => on(Math.sin((i / n) * TAU) * 7.9 * k, 3.4 + Math.cos((i / n) * TAU) * 7.9 * k * (Math.cos((i / n) * TAU) < 0 ? long : 1), d);
  for (let i = 0; i < n; i++) p.limb(R(i - 0.5), R(i + 0.5), 1.55 * K, 1.55 * K, C[2], LEAF, {
    group: 150,
    tex: (s): Col | void => {
      // (volle Stunden breit, und zwischen ihnen je ein Niet)
      if (!(i % 2) && Math.abs(s.t - 0.5) < (i % 6 ? 0.2 : 0.32)) return NIGHT;
      s.l += 0.14 - (Math.abs(s.x) > 1.1 * K ? 0.3 : 0);
    },
  });
  // fünf vor zwölf. Zaubert er, laufen sie; sonst zuckt der große, als wollte er weiter und dürfte nicht. In Raserei ist er verbogen
  const mad = q.worn > 0,
    run = !q.off && q.fire >= 2 ? q.wave * TAU : 0;
  const hand = (deg: number, l: number, r: number, bend: number, lift: number, g: number): void => {
    // (das Zifferblatt liest, wer davorsteht: seine rechte Seite ist dort links)
    const a = (deg / 180) * Math.PI;
    const tip = (k: number, w = 0): V3 => on(-Math.sin(a + w) * l * k, 4.3 + Math.cos(a + w) * l * k, lift + 0.9 * k * k);
    const m = tip(0.64);
    p.limb(tip(-0.24), m, r * K, r * 0.9 * K, C[2], BLACK, { group: g, tex: (s) => void (s.l -= 0.1) });
    p.limb(m, tip(1, bend), r * 1.7 * K, 0.2 * K, C[2], BLACK, { group: g, tex: (s) => void (s.l -= 0.1) });
  };
  hand(run ? (-run * 180) / Math.PI / 12 : 0, 4.4, 0.62, 0, 1.6, 153);
  hand(run ? (-run * 180) / Math.PI : 34 - 5 * Math.max(0, si(q.wave * 2)), 6.4, 0.5, mad ? 0.8 : 0, 2.1, 154);
  // der Nagel
  p.ball(C, on(0, 4.3, 2.4), [0, 0, 0], v(1.05, 1.05, 0.9), STEEL, { group: 155, tex: (s) => void (s.l += Math.hypot(s.x, s.y) < 0.5 * K ? 0.24 : -0.1) });
}
/** Was dem Gesicht vom Nagel aus übers Kinn läuft (Einheiten des Gesichts, y über der Mitte des Bauchs) */
export function nailed(s: Spot, x: number, y: number): boolean {
  if (y > 0.9 || y < -5.6 || Math.abs(x - 0.25 * Math.sin(y * 1.7)) > 0.52 - 0.03 * (0.9 - y)) return false;
  s.ramp = BLOOD;
  s.l += 0.02;
  return true;
}

/** Das Pendel am Schweif: eine Mondsichel aus Stahl, die Schneide nach außen. M = [quer, vom Schweif weg, Blattebene], e = sein Ende */
export function pendulum(p: Puppet, M: M3, e: V3, dry: boolean): void {
  const c: V3 = v(0, 1.6, 0);
  p.ball(M, e, c, v(8.2, 7.6, 1.15), STEEL, {
    group: 28,
    clip: (x, y) => {
      const a = x / K,
        b = y / K;
      return (b > -1.6 && Math.hypot(a, b + 5.2) > 6.1) || (Math.abs(a) < 1.5 && b > -4.4);
    },
    tex: (s): Col | void => {
      const a = s.x / K,
        b = s.y / K,
        r = Math.hypot(a / 8.2, b / 7.6);
      if (!dry && r > 0.62 && a + 0.7 * Math.sin(b * 2.1) > 0.4) {
        s.ramp = BLOOD;
        s.l += 0.12;
        return;
      }
      if (r > 0.8) s.l += 0.34;
      else if (r > 0.7) s.l -= 0.24;
      else if (Math.abs(a) < 1.5 && b < 1) {
        s.ramp = LEAF;
        s.l += 0.06;
      } else s.l -= 0.06;
    },
  });
  p.ball(M, e, v(0, -0.6, 0), v(2.2, 2.2, 2.2), LEAF, { group: 29, tex: (s) => void (s.l += Math.abs(s.y) < 0.5 * K ? -0.24 : 0.08) });
}

/** Die Sanduhr zwischen den Beinen: Sie schwingt bei jedem Schritt. from = woran sie hängt */
export function hourglass(p: Puppet, q: Pose, from: V3, side: V3, G: Col[]): void {
  const mad = q.worn > 0,
    sway = q.off ? 0 : si(q.wave);
  const d = norm(add(add([0, -1, 0], mul(side, 0.24 * sway)), mul(q.wind, 0.34)));
  const neck = low(add(from, mul(d, 4.6 * K)), 10.4 * K);
  p.limb(from, neck, 0.75 * K, 0.75 * K, [0, 0, 1], LEAF, { group: 38, tex: (s) => void (Math.floor(s.t * 3) % 2 ? (s.l -= 0.2) : (s.l += 0.12)) });
  const y = mul(d, -1),
    x = norm(cross(y, [0, 0, 1])),
    M: M3 = [x, y, cross(x, y)];
  const c = add(neck, mul(d, 4.7 * K));
  for (const s of [1, -1]) {
    p.ball(M, c, v(0, s * 4.4, 0), v(3.3, 0.95, 3.3), LEAF, { group: 39, tex: (o) => void (o.l += o.ny > 0.3 ? 0.14 : -0.05) });
    if (mad && s > 0) continue;
    p.ball(M, c, v(0, s * 2.05, 0), v(2.35, 2.4, 2.35), GLASS, {
      group: 41,
      tex: (o): Col | void => {
        const h = o.y / K;
        // oben rinnt es weg, unten häuft es sich
        if (!q.off && (s > 0 ? h < 0.5 - 0.5 * (1 - o.f) : h < 0.2 - 0.9 * (1 - o.f))) return G[o.f > 0.72 ? 0 : 1];
        if (o.nx < -0.35 && o.nx > -0.7 && o.ny > -0.4) return GLASS[5];
        s > 0 ? (o.l -= 0.1) : (o.l -= 0.2);
      },
    });
  }
  // drei Säulen aus Knochen halten sie zusammen (vorn steht keine: dort sieht man es rinnen)
  for (const a of [-1.6, Math.PI, 1.6]) {
    const o = v(Math.sin(a) * 3, 0, Math.cos(a) * 2.6);
    p.limb(at(M, c, add(o, v(0, -4, 0))), at(M, c, add(o, v(0, 4, 0))), 0.6 * K, 0.6 * K, [0, 0, 1], BONE, { group: 40, tex: (s) => void (s.l += Math.abs(s.t - 0.5) > 0.4 ? 0.16 : 0) });
  }
  // zerbrochen: Es läuft aus, und niemand hält es auf
  if (mad && !q.off) for (let i = 0; i < 9; i++) {
    const u = (q.wave + i / 9) % 1;
    p.ball(M, low(add(at(M, c, v(1.2 * Math.sin(i * 2.4), 1.6, 1.4)), [1.5 * K * u * Math.sin(i * 1.7), -16 * K * u * u, 2 * K * u]), 0.6 * K), [0, 0, 0], v(0.6, 0.6, 0.6), G, { group: 42, tex: () => G[u < 0.5 ? 0 : 1] });
  }
}

/**
 * Auf den Mantel gestickt: ein Zifferblatt, so breit wie der Rücken, und am Saum die Phasen des Monds. x = Bahnen neben der Mitte (-8..8), u = Reihen vom
 * Kragen abwärts. Sagt, ob hier ein Faden liegt.
 */
export function stitched(s: Spot, x: number, u: number, gold: Col[], moon: Col[]): boolean | Col {
  const a = x / 2.75,
    b = (3.55 - u) / 1.95,
    r = Math.hypot(a, b);
  if (r < 1.12) {
    const w = Math.atan2(a, b);
    const step = (((w / TAU) * 12 + 12.5) % 1) - 0.5,
      hour = Math.round((w / TAU) * 12 + 12) % 12;
    const thread = (): boolean => {
      s.ramp = gold;
      s.l -= 0.06;
      return true;
    };
    if (r > 0.95) return thread();
    if (r > 0.66 && r < 0.88 && Math.abs(step) < (hour % 3 ? 0.13 : 0.25) / r) return thread();
    // die Zeiger, und in der Mitte ein Auge
    const line = (deg: number, l: number, t: number): boolean => {
      const c = Math.cos((deg * Math.PI) / 180),
        d = Math.sin((deg * Math.PI) / 180);
      const along = a * d + b * c;
      return along > -0.14 && along < l && Math.abs(a * c - b * d) < t * (1.2 - along / l);
    };
    if (r < 0.2) return r < 0.11 ? NIGHT : thread();
    if (line(-34, 0.74, 0.1) || line(4, 0.5, 0.13)) return thread();
    return false;
  }
  // zu- und abnehmend: in der Mitte steht er voll
  if (u > 5.4 && u < 6.3) {
    const k = Math.round(x / 1.15),
      c = (x - 1.15 * k) / 0.43,
      d = (u - 5.85) / 0.4;
    if (Math.abs(k) < 4 && Math.hypot(c, d) < 1) {
      // (die Nacht schiebt sich von außen davor)
      if (k && Math.hypot(c - Math.sign(k) * (1.75 - 0.45 * Math.abs(k)), d) < 1) return NIGHT;
      s.ramp = moon;
      s.l += 0.02;
      return true;
    }
  }
  return false;
}

/** Zwei Räder, die ihm aus den Schultern stehen. Sie greifen ins Fleisch, und sie drehen sich */
export function shoulders(p: Puppet, q: Pose, C: M3, sh: V3, s: number): void {
  const by = (q.off ? 0.3 : q.wave) * (TAU / 12) * 2 * s;
  const M = times(C, rot(s * 16, -8, s * -12));
  gear(p, M, add(sh, turn(C, v(s * 3.4, 8.4, -4.4))), 8, 1.1, 12, by, 146, -4);
}
