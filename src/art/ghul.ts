// Der Ghul: das gewöhnliche Fußvolk der Arenen, ein Leichenfresser, der nie satt wird – ihm fehlt der Bauch. Zwischen
// Brustkorb und Becken steht nur noch das Rückgrat, man sieht hindurch, und ein Rest Gedärm baumelt darin. Daran erkennt
// man ihn auf zehn Schritt. Haut hat er keine mehr: rohes Fleisch, darin Rippen, Knie und ein Schädel aus blankem Knochen
// mit einem Kiefer, der viel zu weit aufgeht (Pose.slide = wie weit). Vom Leichentuch hängen ihm Fetzen um Schultern und
// Becken, die im Lauf hinter ihm herwehen.
//
// Er hält nicht viel aus, aber er merkt es nicht: ist die Hälfte seines Lebens weg, fehlt ihm der linke Arm (Pose.worn),
// der Arm fliegt für sich davon (solo = 1). Ohne Kopf (stowed = 1) läuft er noch drei Schritte weiter. Eine Explosion
// reißt ihn dort auseinander, wo ohnehin kaum etwas war: dann stehen Pose.trail und solo = 2 für die untere Hälfte.
//
// Skelett und Posen: figur.ts; hier stehen Leib und Bewegungen. Er trägt keine Waffe: seine Hände sind immer frei.
import { emi, ramp, type Col } from '../gfx/pix';
import {
  at, between, bones, eight, Figur, film, kneeAxes, LIMP, loop, pose, RUN, SPIN, spray, TAU, WALK,
  type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, blend, cross, dot, mix, mul, noise, norm, Puppet, turn, type M3, type Spot, type Tex, type V3 } from './puppe';

const MEAT = ramp('#12050a', '#2a0912', '#480e18', '#6c161d', '#902722', '#ad4430', '#c56b49');
const BONE = ramp('#17110d', '#32261a', '#56462f', '#80704e', '#a6966e', '#c9bb92');
const LINEN = ramp('#0f0d0b', '#201b16', '#372f26', '#514737', '#6d614a', '#8a7c5e', '#a89a77');
const GUT = ramp('#160610', '#320d22', '#592036', '#833145', '#ab5a5c');
const GORE = ramp('#100205', '#250308', '#40060b', '#620a0d', '#8a1212', '#b3241a');
/** Für die feine Fassung zwischen je zwei Stufen noch eine: sonst läuft auf der hellen Seite alles in einer Farbe zusammen */
const stufen = (r: Col[]): Col[] => r.flatMap((c, i) => (i ? [blend(r[i - 1], c, 0.5), c] : [c]));
const SHADES = new Map([MEAT, BONE, LINEN, GUT, GORE].map((r) => [r, stufen(r)]));
const EYE = emi('#ffb52e');
/** ... und fein gezeichnet: der Schein in der Höhle, die Glut, ihr Kern */
const EMBER: Col[] = [emi('#7a300a'), EYE, emi('#ffe08c')];
/** Tiefer als jedes Fleisch: Augenhöhlen, Nase. Und das eine Licht auf nassem Gedärm */
const HOLLOW: Col = 0x080307,
  GLOSS: Col = 0xc07c78;
const SMEAR: Col[] = [0x4a2422, 0x84493c, 0xb8846a, 0xe2ccb0];

/** Maßstab gegenüber dem Schützen: alle Orte einer Haltung wachsen mit – und mit v() auch die Maße des Leibs */
const K = 1.1;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
/** ... und der Kopf ist etwas zu groß für den dürren Leib */
const S = K * 1.24;
const h = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];
const BUILD: Build = { k: K, hip: [3.7, -1.2, 0], shoulder: [8, 16.4, 0.4], left: [0, 0, 0], right: [0, 0, 0], knee: 2.2, hand: 1.9, arm: 1.22 };

// ---------------------------------------------------------------- Fleisch und Knochen

/** Muskel ohne Haut: Fasern das Glied entlang, an den Gelenken blanke Sehnen */
const muscle =
  (seed: number) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    const f = Math.sin(a * 4.2 + seed + Math.sin(s.t * 3.1) * 1.1);
    s.l += 0.07;
    if (f > 0.78) s.l -= 0.2;
    else if (f < -0.86) s.l += 0.1;
    if ((s.t > 0.84 || s.t < 0.1) && f > -0.2) {
      s.ramp = BONE;
      s.l -= 0.16;
    }
  };

/** Der Brustkorb: Rippe an Rippe um das Brustbein, dazwischen ist es dunkel; hinten zwei Muskelstränge */
const cage = (s: Spot): Col | void => {
  const x = s.x / K,
    y = s.y / K;
  if (s.nz < -0.25) {
    if (Math.abs(Math.sin(Math.abs(x) * 0.9 - y * 0.34)) < 0.25) s.l -= 0.2;
    return;
  }
  // das Brustbein
  if (Math.abs(x) < 1 && y < 1.6 && s.nz > 0) {
    s.ramp = BONE;
    s.l += 0.2;
    return;
  }
  // die Rippen fallen nach außen ab
  const u = (((y + Math.abs(x) * 0.42 + 20) / 2.7) % 1 + 1) % 1;
  if (y < 1.6 + Math.abs(x) * 0.25) {
    if (u < 0.5) {
      s.ramp = BONE;
      s.l += u < 0.17 ? 0.04 : 0.28;
      return;
    }
    return MEAT[u > 0.85 ? 0 : 1];
  }
  if (Math.abs(Math.sin(x * 0.8 + y * 0.5)) < 0.22) s.l -= 0.16;
};

/** Der Schädel: zwei tiefe Höhlen mit einem Glimmen darin, ein Loch als Nase, unten die obere Zahnreihe */
const skull =
  (dead: number) =>
  (s: Spot): Col | void => {
    if (s.nz < 0) return;
    const x = Math.abs(s.x) / S,
      y = s.y / S;
    // (die Brauen ziehen sich zur Nase hin herab)
    const ex = x - 1.6,
      ey = y - 0.7 - ex * 0.35;
    if ((ex / 1.35) ** 2 + (ey / 1.4) ** 2 < 1) return !dead && Math.abs(ex) < 0.6 && ey < 0.3 && ey > -0.55 ? EYE : MEAT[0];
    if (x < 0.6 && y < -0.9 && y > -1.9) return MEAT[0];
    // die obere Zahnreihe
    if (y < -2.1) return Math.floor((s.x / S + 20) * 0.95) % 2 ? BONE[5] : MEAT[1];
    // Wangen: da hängt noch Fleisch
    if (x > 2.2 && y < -0.5) {
      s.ramp = MEAT;
      return;
    }
    if (ey > 0 && ey < 1.9 && Math.abs(ex) < 1.3) s.l += 0.1;
  };

const weave =
  (seed: number) =>
  (s: Spot): Col | void => {
    const n = noise(Math.floor(s.x * 0.5 + seed * 3 + 20), Math.floor(s.y * 0.4 + seed + 20));
    if (n > 0.8) s.l -= 0.16;
    else if (n < 0.12) s.ramp = GORE;
    if (Math.sin(s.y * 1.1 + s.x * 0.7 + seed) > 0.8) s.l -= 0.12;
  };
/** Binden: schräg gewickelt */
const wound = (s: Spot): Col | void => {
  s.l += 0.1;
  if (Math.floor(s.y * 0.6 + s.x * 0.35 + 40) % 2 === 0) s.l -= 0.2;
};

// ---------------------------------------------------------------- Dasselbe noch einmal, fein gezeichnet
//
// So sieht man ihn, wenn er zuschlägt (Figur.fine: zwei Bildpunkte je Einheit). Es ist derselbe Ghul: Leib, Umriss, Farben und jede Haltung
// kommen von dort, wo sie immer standen. Neu ist, was auf den Flächen liegt – Fasern, Sehnen, Nähte, Risse, Gewebe. Auf Entfernung wäre das
// nur Gries, darum bleibt dort die einfache Zeichnung (je).

/** Erst die Zeichnung für die Entfernung, dann die für die Nähe */
const je =
  (grob: Tex | null, nah: Tex): Tex =>
  (s) =>
    s.k > 1 ? nah(s) : grob?.(s);
const wrap = (i: number, n: number): number => ((i % n) + n) % n;
/** Flecken mit weichem Rand, 0..1 */
function blot(x: number, y: number): number {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    w = y - j;
  const a = u * u * (3 - 2 * u),
    b = w * w * (3 - 2 * w);
  return (noise(i, j) * (1 - a) + noise(i + 1, j) * a) * (1 - b) + (noise(i, j + 1) * (1 - a) + noise(i + 1, j + 1) * a) * b;
}

/** Blanker Knochen: vergilbt, wo er alt ist, ein paar Haarrisse, Poren */
const bony =
  (seed: number) =>
  (s: Spot): void => {
    const old = blot(s.x * 0.45 + seed * 3.1 + 20, s.y * 0.4 + s.z * 0.2 + seed + 20);
    if (old > 0.66) s.l -= 0.12;
    // (ein Riss läuft im Zickzack: einen Punkt breit, daneben fängt seine Kante Licht)
    const c = s.x * 0.9 + 0.9 * Math.sin(s.y * 1.3 + seed * 2) + 0.4 * Math.sin(s.y * 3.7 + seed) - Math.sin(seed * 5) * 1.2;
    const on = noise(Math.floor(s.y * 0.5 + seed + 40), seed + 3) > 0.42;
    if (on && Math.abs(c) < 0.24) s.l -= 0.3;
    else if (on && c > 0.24 && c < 0.7) s.l += 0.09;
    else if (noise(Math.floor(s.x * 2 + 60) + seed * 5, Math.floor(s.y * 2 + s.z + 60)) > 0.93) s.l -= 0.16;
  };

/**
 * Muskel ohne Haut: n Bündel liegen nebeneinander das Glied entlang, dazwischen dunkle Furchen, in jedem seine Fasern; zu den Gelenken hin
 * laufen sie spitz in blanke Sehnen aus. twist = so weit schrauben sie sich dabei um das Glied
 */
const fibres =
  (seed: number, n = 6, twist = 0.7) =>
  (s: Spot): void => {
    const r = Math.hypot(s.x, s.z);
    const w = (Math.atan2(s.nx, s.nz) / TAU + 0.5) * n + seed * 0.37 + 40 + twist * Math.sin(s.t * 3.1);
    const i = wrap(Math.floor(w), n),
      u = w - Math.floor(w);
    // so breit ist ein Bündel, und so weit ist es bis zur nächsten Furche
    const wide = (TAU * r) / n,
      edge = Math.min(u, 1 - u) * wide;
    s.l += 0.05 + (noise(i, seed + 9) - 0.5) * 0.1;
    const end = Math.max(0, 1 - Math.min(s.t, 1 - s.t) / (0.17 + 0.07 * noise(i, seed)));
    if (end > 0 && Math.abs(u - 0.5) < 0.46 * end) {
      // die Sehne
      s.ramp = BONE;
      s.l += Math.abs(u - 0.5) < 0.16 * end ? -0.06 : -0.22;
      return;
    }
    if (edge < 0.3) {
      s.l -= 0.44;
      return;
    }
    // das Bündel ist rund: zum Licht hin hell, zur Furche hin dunkel
    s.l = Math.min(0.95, s.l * 0.93);
    s.l += 0.16 * Math.sin(Math.PI * u) - 0.07 + (u > 0.55 ? -0.07 : 0.04);
    const strand = u * wide * 1.15 + 0.22 * Math.sin(s.y * 0.9 + i * 2.1);
    const part = noise(Math.floor(strand) + i * 7, Math.floor(s.y * 0.3 + i * 1.7 + seed + 30));
    const f = strand - Math.floor(strand);
    if (part > 0.45 && f < 0.42) s.l -= 0.22;
    else if (part < 0.2 && f > 0.5) s.l += 0.12;
  };

/** Dasselbe auf einer Kugel (Schulter, Hinterkopf, Becken): Streifen Fleisch über dem Knochen, der Rand dazwischen ausgefranst */
const shreds =
  (seed: number) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    const f = Math.sin(a * 4 + seed + 0.5 * Math.sin(s.y * 0.8 + seed)) + 0.18 * Math.sin(s.y * 3.1 + a * 5);
    if (f > -0.2) {
      s.ramp = BONE;
      s.l -= 0.14;
      if (f < 0.06) s.l -= 0.14;
      else if (f > 0.8) s.l -= 0.1;
      bony(seed)(s);
      return;
    }
    s.l = Math.min(0.86, s.l * 0.9);
    if (f > -0.34) s.l += 0.12;
    else {
      const g = Math.sin(a * 17 + 0.8 * Math.sin(s.y * 0.9 + seed) + seed);
      if (g > 0.5) s.l -= g > 0.85 ? 0.26 : 0.13;
      else if (g < -0.7 && noise(Math.floor(a * 3 + 9), Math.floor(s.y * 0.6 + 30)) > 0.4) s.l += 0.12;
    }
  };

/** Ein Gelenk: der Knochen sitzt in einem Kranz aus Fleisch und Sehnen */
const cap =
  (seed: number) =>
  (s: Spot): void => {
    const r = Math.hypot(s.nx, s.ny * 0.9);
    const rim = 0.93 + 0.05 * Math.sin(Math.atan2(s.nx, s.ny) * 7 + seed);
    if (r > rim || s.nz < 0) {
      s.ramp = MEAT;
      s.l += Math.sin(Math.atan2(s.nx, s.ny) * 11) > 0.3 ? -0.12 : 0.04;
    } else if (r > rim - 0.13) s.l -= 0.16;
    else {
      if (r < 0.4) s.l += 0.05;
      bony(seed)(s);
    }
  };
/** Der Ellbogen ebenso, nur sitzt der Kranz dort, wo Ober- und Unterarm ansetzen (M = Achsen der Kugel, y = wohin der Unterarm läuft) */
const elbow =
  (seed: number, M: M3, y: V3) =>
  (s: Spot): void => {
    const r = Math.abs(dot(turn(M, [s.nx, s.ny, s.nz]), y));
    if (r > 0.9) {
      s.ramp = MEAT;
      s.l -= 0.05;
    } else if (r > 0.78) s.l -= 0.16;
    else bony(seed)(s);
  };
/** So weit springt der gerissene Saum des Tuchs vor und zurück */
const hem = (k: number, a: number): number => (k > 1 ? 0.45 * Math.sin(a) : 0);
/** Handrücken und Rist: blanke Sehnen laufen auf die Finger zu. a, b = quer und längs, w = so weit liegen sie auseinander */
const cords = (s: Spot, a: number, b: number, w: number): void => {
  const f = a / (w * (1 + b * 0.12)),
    d = Math.abs(f - Math.round(f));
  if (d < 0.2 && Math.abs(f) < 1.6) {
    s.ramp = BONE;
    s.l -= 0.12;
  } else if (d > 0.4) s.l -= 0.14;
};
/** Fingerglied: am Knöchel steht der Knochen heraus */
const knuckle = (s: Spot): void => {
  s.l -= 0.08;
  if (s.t > 0.78) {
    s.ramp = BONE;
    s.l -= 0.06;
  } else if (s.t > 0.62 || s.t < 0.12) s.l -= 0.14;
  else if (s.nx > 0.2 && s.nx < 0.6) s.l -= 0.1;
};
/** Die Klaue: ein Grat, zur Spitze hin angetrocknetes Blut, das nach oben ausfranst */
const claw = (bloody: boolean) => (s: Spot): void => {
  if (bloody && s.t > 0.7 + 0.12 * Math.sin(s.nx * 5 + s.nz * 3)) {
    s.ramp = GORE;
    s.l += s.nz > 0.5 && Math.abs(s.nx) < 0.4 ? 0.18 : 0.02;
  } else if (s.t < 0.14) s.l -= 0.2;
  else if (Math.abs(s.nx) < 0.35 && s.nz > 0) s.l += 0.1;
  else if (s.t > 0.45 && s.nx > 0.35) s.l -= 0.12;
};
/** Eine Rippe, die frei endet: vorn ist sie abgebrochen, im Bruch das dunkle Mark */
const stub = (s: Spot): void => {
  if (s.t > 0.86) s.l -= 0.34;
  else if (s.t < 0.2) s.l -= 0.12;
  else bony(7)(s);
};
/** Ein Wirbel: oben und unten ein Wulst, dazwischen eingezogen */
const vertebra = (s: Spot): void => {
  const y = Math.abs(s.ny);
  if (y < 0.34) s.l -= 0.13;
  else if (s.ny > 0.5) s.l += 0.08;
  else if (s.ny < -0.7) s.l -= 0.12;
  if (noise(Math.floor(s.x * 1.6 + 30), Math.floor(s.z * 1.6 + 30)) > 0.84) s.l -= 0.16;
};
/** Die Beckenschaufel: außen ein heller Kamm, innen flach und fleckig */
const blade = (s: Spot): void => {
  s.l = Math.min(0.95, s.l * 0.95);
  if (s.ny > 0.62) s.l += noise(Math.floor(s.x * 1.4 + 30), Math.floor(s.z * 1.1 + 30)) > 0.7 ? -0.14 : 0.06;
  else if (s.ny > 0.42) s.l -= 0.16;
  else bony(4)(s);
};

/** Rohes, zerrissenes Fleisch: Stümpfe, Rachen */
const raw = (s: Spot): void => {
  s.ramp = GORE;
  s.l -= 0.02;
  const n = blot(s.x * 1.1 + 30, s.y * 0.8 + s.z * 0.6 + 30);
  s.l += n > 0.62 ? 0.16 : n < 0.36 ? -0.16 : 0;
};

/** Der Brustkorb: Rippe an Rippe um das Brustbein, dazwischen ist es dunkel; hinten die Muskeln längs des Rückgrats */
const ribs = (s: Spot): Col | void => {
  const x = s.x / K,
    y = s.y / K,
    q = Math.abs(x);
  if (s.nz < -0.25) {
    // zwei Stränge neben dem Rückgrat, außen zieht der breite Rückenmuskel schräg zur Achsel hinauf
    const inner = q < 2.6;
    const g = inner ? q * 0.9 - 0.12 * Math.sin(y * 0.8) : q * 0.9 - y * 0.34;
    const f = Math.abs(Math.sin(g * (inner ? 1.35 : 1)));
    if (q < 0.45 || Math.abs(q - 2.6) < 0.25) s.l -= 0.24;
    else if (f < 0.25) s.l -= 0.2;
    else if (f > 0.9) s.l += 0.08;
    if (Math.sin((q * 1.6 + (inner ? 0.2 : 0.75) * y) * 4.2) > 0.72) s.l -= 0.11;
    return;
  }
  s.l = Math.min(0.72, s.l * 0.88);
  // das Brustbein: drei Stücke, dazwischen eine Naht
  if (q < 1 && y < 1.6 && s.nz > 0) {
    s.ramp = BONE;
    s.l += 0.2;
    const seam = (((y + 20.4) / 2.7) % 1 + 1) % 1;
    if (seam < 0.16) s.l -= 0.36;
    else if (seam < 0.32) s.l += 0.06;
    else if (q > 0.62) s.l -= 0.16;
    else if (Math.abs(seam - 0.62) < 0.1 && q < 0.35) s.l -= 0.14;
    return;
  }
  // die Rippen fallen nach außen ab
  const u = (((y + q * 0.42 + 20) / 2.7) % 1 + 1) % 1;
  if (y < 1.6 + q * 0.25) {
    if (u < 0.5) {
      s.ramp = BONE;
      // rund: unten liegt sie im eigenen Schatten, oben auf der Kante sitzt das Licht. Am Brustbein ist sie Knorpel, dort setzt sie ab
      const rib = Math.floor((y + q * 0.42 + 20) / 2.7);
      s.l += u < 0.13 ? -0.06 : u < 0.27 ? 0.12 : u < 0.43 ? 0.32 : 0.2;
      const joint = 2.3 + 0.5 * noise(rib, 4);
      if (Math.abs(q - joint) < 0.2) s.l -= 0.3;
      else if (q < joint) s.l -= 0.08;
      else if (noise(Math.floor(x * 1.8 + 30), rib) > 0.86) s.l -= 0.18;
      return;
    }
    // zwischen den Rippen: dunkel, und ein paar Fasern spannen sich schräg von einer zur nächsten
    if (u > 0.84) return MEAT[0];
    const thread = Math.sin((x * 1.5 * Math.sign(x || 1) + y * 1.1) * 2.6);
    return thread > 0.62 && noise(Math.floor(x * 1.1 + 30), Math.floor(y * 0.37 + 30)) > 0.35 ? MEAT[3] : MEAT[u < 0.58 ? 1 : 0];
  }
  // darüber der Brustmuskel: er fächert von der Schulter zum Brustbein auf
  const fan = Math.atan2(y - 3.4, 8.4 - q);
  const f = Math.sin(fan * 15);
  if (f < -0.72) s.l -= 0.2;
  else if (f > 0.55) s.l += 0.07;
  if (Math.sin(fan * 52) > 0.6) s.l -= 0.09;
};

/** Nacken und Schultergürtel: die Fasern laufen quer, vom Hals zur Schulter hinab */
const yoke = (s: Spot): void => {
  const x = s.x / K,
    y = s.y / K,
    q = Math.abs(x);
  // vorn das Schlüsselbein
  const bone = y - 0.4 + q * 0.1 - 0.35 * Math.sin(q * 0.8);
  if (s.nz > 0.2 && q > 1.3 && q < 6.6 && Math.abs(bone) < 0.62) {
    s.ramp = BONE;
    s.l += bone > 0.2 ? 0.16 : bone < -0.3 ? -0.16 : 0.02;
    return;
  }
  const f = Math.sin((y + q * 0.45) * 3.1 + 0.6 * Math.sin(q * 0.7));
  s.l += f < -0.75 ? -0.2 : 0.06 + 0.07 * f;
  if (Math.sin((y + q * 0.45) * 9.4 + q * 0.5) > 0.7) s.l -= 0.1;
};

/** Der Schädel: zwei tiefe Höhlen mit einem Glimmen darin, ein Loch als Nase, unten die obere Zahnreihe */
const face =
  (dead: number) =>
  (s: Spot): Col | void => {
    if (s.nz < 0) return dome(s, 5, 3.2);
    const x = Math.abs(s.x) / S,
      y = s.y / S;
    // (die Brauen ziehen sich zur Nase hin herab)
    const ex = x - 1.6,
      ey = y - 0.7 - ex * 0.35;
    const eye = (ex / 1.35) ** 2 + (ey / 1.4) ** 2;
    if (eye < 1) {
      // die Höhle ist am Grund feucht, und die Glut darin hat einen Kern
      if (!dead) {
        const g = (ex / 0.78) ** 2 + ((ey + 0.12) / 0.56) ** 2;
        if (g < 0.26) return EMBER[2];
        if (g < 1) return EMBER[1];
        if (g < 1.9 && ey < 0.55) return EMBER[0];
      }
      return ey < -0.7 && eye > 0.62 ? MEAT[2] : eye > 0.8 && ey > 0 ? MEAT[1] : HOLLOW;
    }
    // die Nase: eine Birne, unten ein Rest der Scheidewand
    const wide = 0.2 + 0.42 * Math.min(1, (-0.75 - y) / 0.75);
    if (y < -0.75 && y > -1.95 && x < wide) return x < 0.16 && y < -1.45 ? BONE[2] : HOLLOW;
    // das Zahnfleisch (die Zähne darin sind eigene Körper, siehe head)
    if (y < -2.1 && x < 2.5) return MEAT[y > -2.35 ? 3 : y > -2.7 ? 2 : 0];
    // Wangen: da hängt noch Fleisch, in Fetzen vom Jochbein herab
    if (x > 2.2 + 0.22 * Math.sin(y * 7) && y < -0.5) {
      s.ramp = MEAT;
      const f = Math.sin(x * 9 + y * 1.4);
      s.l += y > -0.78 ? 0.14 : f > 0.4 ? -0.16 : 0.05;
      return;
    }
    // über der Höhle der Wulst, unter ihr das Jochbein
    if (ey > 0) s.l += eye < 1.5 ? 0.17 : ey < 1.9 && Math.abs(ex) < 1.3 ? 0.06 : 0;
    else if (eye < 1.45) s.l += 0.1;
    else if (y < -0.8 && x > 0.8 && x < 2) s.l -= 0.12;
    // zwischen den Brauen zwei Falten im Knochen
    if (x < 0.3 && y > 0.1 && y < 1.3) s.l -= 0.16;
    return dome(s, 5, 3.2);
  };
/** Ein Zahn: am Zahnfleisch gelb, eine Seite im Schatten */
const tooth = (s: Spot): Col => (s.t < 0.16 ? BONE[2] : Math.abs(s.nx) > 0.72 ? BONE[2] : s.nx > 0.3 ? BONE[3] : s.t < 0.4 ? BONE[4] : BONE[5]);
/** Der Unterkiefer: oben das Zahnfleisch und der Mundboden, außen am Kinn läuft es herab */
const jaw = (s: Spot): Col | void => {
  const x = s.x / S,
    y = s.y / S,
    z = s.z / S;
  const top = s.ny > 0.1 && s.y > 0.3,
    inner = (x / 3) ** 2 + (z / 3.4) ** 2;
  if (top && inner < 0.5) return MEAT[inner < 0.3 ? 1 : 2];
  // (um die Wurzeln sitzt das Zahnfleisch, davor liegt der Knochen frei)
  if (top && inner < 0.8) return MEAT[Math.sin(Math.atan2(x / 3, z / 3.4) * 15.7) > 0.3 ? 2 : 3];
  s.l -= 0.03;
  const drip = Math.abs(x - 0.9 - 0.15 * Math.sin(y * 5)) < 0.2 || Math.abs(x + 1.5) < 0.17;
  if (z > 0.8 && drip && y > -1.25) s.ramp = GORE;
  else if (Math.abs(x) < 0.16 && z > 0) s.l -= 0.2;
  else bony(12)(s);
};
/** Die Zunge: eine Furche in der Mitte, daneben glänzt sie; i = das wievielte Stück */
const lick = (s: Spot, i: number): Col | void => {
  s.l += 0.2;
  const x = Math.abs(s.x);
  if (x < 0.32 && i < 2) s.l -= 0.26;
  else if (noise(Math.floor(s.x * 2 + 30), Math.floor(s.y * 2) + i * 9) > 0.8) s.l -= 0.12;
  if (s.nx < -0.3 && s.nx > -0.62 && s.nz > 0.4 && s.t > 0.25 && s.t < 0.75) return GLOSS;
};
/**
 * Das Schädeldach: gezackte Nähte, ein Sprung über der linken Braue, Flecken. Es besteht aus zwei Kugeln; oy, oz = ihre Mitte über dem
 * Nacken – so läuft ein Riss von der einen auf die andere weiter. w = der Winkel vom Scheitel (0) nach vorn zur Braue (1,2)
 */
const dome = (s: Spot, oy: number, oz: number): void => {
  const x = s.x / S,
    y = s.y / S + oy,
    z = s.z / S + oz,
    w = Math.atan2(z - 1.8, y - 5.4);
  // (ganz oben ist die Farbe zu Ende: ohne das sähe man auf der hellen Seite keinen Riss)
  s.l = Math.min(0.96, s.l * 0.95);
  // die Schläfe ist eingefallen, darüber läuft ein Grat nach hinten
  const side = Math.abs(x) - 3 + 0.1 * (y - 6.4) ** 2;
  if (side > 0 && y > 4.8) s.l -= 0.12;
  else if (side > -0.4 && y > 5.6) s.l += 0.06;
  // die Nähte: quer über den Scheitel, und von dort nach hinten
  const seam = w - 0.1 - 0.05 * Math.sin(x * 7) - 0.04 * Math.sin(x * 17);
  if (Math.abs(seam) < 0.045) s.l -= 0.26;
  else if (seam > 0 && seam < 0.13) s.l += 0.05;
  if (seam < 0 && Math.abs(x + 0.2 * Math.sin(w * 11)) < 0.17) s.l -= 0.22;
  // der Sprung: von der Braue hinauf, oben gabelt er sich
  const c = x - 1.5 - 0.35 * Math.sin(w * 5.3) - 0.2 * Math.sin(w * 13),
    d = x - 1.35 + (0.95 - w) * 2.3 - 0.16 * Math.sin(w * 15);
  if ((w > 0.2 && w < 1.3 && Math.abs(c) < 0.2) || (w > 0.42 && w < 0.95 && Math.abs(d) < 0.18)) s.l -= 0.42;
  else if (w > 0.2 && w < 1.3 && c < 0 && c > -0.5) s.l += 0.07;
  const n = blot(x * 0.8 + 11, w * 2.6 + 17);
  if (n > 0.68) s.l -= 0.1;
  else if (n < 0.2) s.l += 0.05;
};

/** Das Leichentuch: Falten, grobes Gewebe, alte Flecken mit dunklem Rand, ein paar Löcher */
const shroud =
  (seed: number) =>
  (s: Spot): Col | void => {
    const n = blot(s.x * 0.4 + seed * 3 + 20, s.y * 0.36 + s.z * 0.1 + seed + 20);
    const f = Math.sin(s.y * 1.1 + s.x * 0.7 + seed);
    s.l = Math.min(0.9, s.l * 0.94);
    if (n < 0.2) {
      s.ramp = GORE;
      s.l -= n > 0.15 ? 0.14 : 0.02;
    } else if (n < 0.27) s.l -= 0.14;
    // die Falte: ein dunkler Grund, daneben der Grat
    if (f > 0.84) s.l -= 0.28;
    else if (f > 0.55) s.l += 0.08;
    const g = Math.sin(s.x * 1.7 - s.y * 0.35 + s.z * 1.2 + seed * 1.9 + 0.7 * Math.sin(s.y * 0.6 + seed));
    if (g > 0.8) s.l -= 0.26;
    else if (g > 0.5) s.l += 0.07;
    // das Gewebe: hier und da ein Faden, der heraussteht oder fehlt
    const a = Math.floor(s.x * 2 + 80),
      b = Math.floor(s.y * 2 + 80);
    const warp = noise(a, Math.floor(b / 5) + seed * 9),
      weft = noise(Math.floor(a / 5) + 50, b + seed * 5);
    if (warp > 0.83 || weft > 0.88) s.l -= 0.1;
    else if (warp < 0.09 || weft < 0.07) s.l += 0.09;
    // (die Löcher)
    const h = blot(s.x * 0.7 + seed * 7 + 40, s.y * 0.7 + 60);
    if (h > 0.88) return LINEN[0];
    if (h > 0.83) s.l += 0.12;
  };
/** Binden: schräg gewickelt, eine über der anderen, speckig und verfärbt */
const bandage = (s: Spot): Col | void => {
  const a = Math.atan2(s.nx, s.nz) / TAU;
  const w = s.y * 0.46 + a + 40 + 0.12 * Math.sin(a * 12),
    i = Math.floor(w),
    u = w - i;
  s.l = Math.min(0.88, s.l * 0.94) + (u < 0.2 ? -0.36 : u < 0.36 ? -0.1 : u > 0.78 ? 0.12 : i & 1 ? -0.04 : 0.04);
  const n = blot(a * 5 + 30, s.y * 0.35 + 31);
  if (n > 0.6 && u > 0.2) s.l -= n > 0.72 ? 0.2 : 0.12;
  else if (u > 0.2 && noise(Math.floor(a * 40 + 50), i) > 0.84) s.l -= 0.12;
};
/** Ein Fetzen: Falten von oben nach unten, zum Ende hin schmutzig */
const tatter =
  (u: number, end: boolean, seed: number) =>
  (s: Spot): void => {
    s.l = Math.min(0.9, s.l * 0.92) + (u > 0.3 ? 0.06 : -0.02);
    const a = Math.atan2(s.nx, s.nz);
    const f = Math.sin(a * 5 + seed * 1.7 + 0.6 * Math.sin(s.y * 0.7 + seed));
    if (f > 0.62) s.l -= f > 0.88 ? 0.3 : 0.16;
    else if (f < -0.55) s.l += 0.1;
    if (noise(Math.floor(s.x * 2 + 40) + seed, Math.floor(s.y * 0.6 + 40)) > 0.84) s.l -= 0.1;
    const n = blot(s.x * 0.5 + seed * 5 + 20, s.y * 0.45 + 20);
    if (n < 0.26) s.l -= n < 0.2 ? 0.18 : 0.1;
    if (end) s.l -= 0.16 * s.t;
  };

/** Gedärm: Wulst an Wulst, dazwischen eingeschnürt, nass */
const bowel = (s: Spot): Col | void => {
  const w = s.y * 0.62 + 20 + 0.12 * Math.sin(Math.atan2(s.nx, s.nz) * 2),
    u = w - Math.floor(w);
  s.l += u < 0.2 ? -0.3 : 0.16 * Math.sin(Math.PI * (u - 0.2) * 1.25) - 0.03;
  if (Math.floor(w) % 3 === 0 && u > 0.45 && u < 0.8 && s.nx > 0.3 && s.nx < 0.66 && s.nz > 0.3) return GLOSS;
};

/** Hängt den Leib an das Skelett in dieser Haltung. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = GORE;
  p.shades = SHADES;
  const B = bones(q, BUILD);
  const { C, waist, N, neck, G, g } = B;
  // (zerrissen: Becken und Beine liegen woanders)
  const torn = q.solo === 2;
  const { H, hip, legs } = torn ? bones(q.trail!, BUILD) : B;
  const wind = torn ? q.trail!.wind : q.wind;
  const fw = turn(C, [0, 0, 1]),
    side = turn(C, [1, 0, 0]);
  const low = (o: V3, y: number): V3 => (o[1] < y ? [o[0], y, o[2]] : o);

  /** ein Fetzen: hängt, und der Zug hebt ihn an; am Ende läuft er aus */
  const rag = (a: V3, n: number, l: number, r: number, ph: number, out: V3, group: number, w: V3 = q.wind): void => {
    for (let i = 0; i < n; i++) {
      const u = Math.sin(q.wave * TAU - i * 1.1 + ph);
      const d = norm(add(add(mul(w, 0.8), [0, -0.8, 0]), add(mul(out, 0.5 - i * 0.1), mul(side, 0.24 * u))));
      const b = low(add(a, mul(d, l * K)), 1);
      p.limb(a, b, (r - i * (r / (n + 0.6))) * K, (r - (i + 1) * (r / (n + 0.6))) * K, fw, LINEN, { group, tex: je((t) => void (t.l += u > 0.3 ? 0.12 : Math.floor(t.x * 0.9 + 20) % 2 ? -0.13 : 0), tatter(u, i === n - 1, ph + i)) });
      if (i > 0) {
        // (am Saum lösen sich Fäden)
        const e = low(add(b, add(mul(d, (i === n - 1 ? 1.3 : 0.7) * K), mul(side, (0.4 * u + (i & 1 ? 0.6 : -0.6)) * K))), 0.6);
        p.limb(mix(a, b, 0.85), e, 0.4 * K, 0.24, fw, LINEN, { group, fine: true, tex: (t) => void (t.l -= 0.1) });
      }
      a = b;
    }
  };

  const limb = (s: 1 | -1): void => {
    // ---- ein Arm: links steckt der Unterarm in Binden
    const { left, sh, e, hand, M } = B.arms[s > 0 ? 0 : 1];
    const gr = left ? 60 : 70;
    const gone = left && q.worn > 0 && q.solo !== 1;
    p.ball(C, sh, [0, 0, 0], v(3.1, 3.1, 3.2), MEAT, { group: gr, tex: je(muscle(1 + s), shreds(1 + s)) });
    if (gone) {
      // abgerissen: ein Stumpf, aus dem der Knochen steht
      const c = mix(sh, e, 0.46);
      p.limb(sh, c, 2.6 * K, 2.3 * K, fw, MEAT, { group: gr, tex: je((t) => void (t.t > 0.6 ? (t.ramp = GORE) : muscle(3)(t)), (t) => (t.t > 0.6 ? raw : fibres(3))(t)) });
      p.limb(c, mix(sh, e, 0.78), 1.1 * K, 0.7 * K, fw, BONE, { group: gr + 1, tex: je(null, (t) => void (t.t > 0.86 ? (t.ramp = GORE) : bony(2)(t))) });
      for (const k of [-1, 0, 1]) p.limb(c, low(add(c, [k * 1.5, -4.5 - 1.6 * Math.abs(k) - Math.sin(q.wave * TAU + k), 0.6 * k]), 1), 0.9 * K, 0.5, fw, GORE, { group: gr + 1, tex: je(null, (t) => void (Math.sin(t.y * 2.4 + k) > 0.5 ? (t.l += 0.18) : 0)) });
      return;
    }
    p.limb(sh, e, 2.6 * K, 1.9 * K, fw, MEAT, { group: gr, tex: je(muscle(3 + s), fibres(3 + s)) });
    p.ball(C, e, [0, 0, 0], v(1.7, 1.7, 1.7), BONE, { group: gr, tex: je(null, elbow(3 + s, C, M[1])) });
    p.limb(e, hand, 2.3 * K, 1.4 * K, fw, MEAT, { group: gr, tex: je(muscle(5 + s), fibres(5 + s, 6, 1.1)) });
    if (left) {
      p.limb(mix(e, hand, 0.22), mix(e, hand, 0.86), 2.45 * K, 1.9 * K, fw, LINEN, { group: gr + 3, tex: je(wound, bandage) });
      rag(mix(e, hand, 0.8), 2, 2.8, 1.1, 4, [0, 0, 0], gr + 3);
    }
    // die Hand: breit, vier Finger, die nur noch Knochen sind und spitz zulaufen
    p.ball(M, hand, v(0, 0.3, 0), v(2.2, 2.1, 1.4), MEAT, { group: gr, tex: je((o) => void (o.l -= 0.12), (o) => ((o.l -= 0.12), cords(o, o.x / K, o.y / K, 1.3))) });
    for (const [x, l] of [[-1.9, 0.86], [-0.6, 1], [0.8, 0.98], [2.4 * s, 0.66]]) {
      const thumb = l < 0.8;
      const a = at(M, hand, v(x * 0.8, thumb ? 0 : 1.4, 0.2)),
        b = low(at(M, hand, v(x * 1.5, (thumb ? 1.8 : 4.2) * l, thumb ? 1.8 : 0.2)), 1),
        c = low(at(M, hand, v(x * 1.7, (thumb ? 4.6 : 8) * l, thumb ? 3 : 2.4)), 0.6);
      p.limb(a, b, 0.85 * K, 0.8 * K, fw, MEAT, { group: gr + 1, tex: je((o) => void (o.l -= 0.08), knuckle) });
      p.ball(M, b, [0, 0, 0], v(0.98, 0.9, 0.98), BONE, { group: gr + 1, fine: true });
      p.limb(b, c, 0.85 * K, 0.35, fw, BONE, { group: gr + 2, tex: je((o) => void (o.t > 0.75 ? (o.ramp = GORE) : 0), claw(true)) });
    }
  };

  // ================================================================ nur der Arm, der davonfliegt
  if (q.solo === 1) {
    limb(1);
    p.wounds.push({ at: B.arms[0].sh, r: 4 });
    return p;
  }

  // ================================================================ Beine: dürr, die Knie blanker Knochen
  for (const { s, left, j, k, a, T, front: f } of legs) {
    const gr = left ? 10 : 20;
    p.limb(j, k, 3.3 * K, 2.1 * K, f, MEAT, { group: gr, tex: je(muscle(7 + s), fibres(7 + s)) });
    p.ball(kneeAxes(j, k, a, f), k, v(0, 0.1, 0.8), v(1.9, 2.1, 1.8), BONE, { group: gr + 1, tex: je(null, cap(6 + s)) });
    // (Wade und Fessel sind zwei Stücke, aber ein Muskel: fein gezeichnet läuft er durch)
    const calf = (from: number) => (o: Spot): void => ((o.t = from + o.t * 0.5), fibres(9 + s)(o));
    p.limb(k, mix(k, a, 0.5), 2 * K, 2.2 * K, f, MEAT, { group: gr, tex: je(muscle(9 + s), calf(0)) });
    p.limb(mix(k, a, 0.5), a, 2.1 * K, 1.3 * K, f, MEAT, { group: gr, tex: je(muscle(9 + s), calf(0.5)) });
    if (!left) p.limb(mix(k, a, 0.42), mix(k, a, 0.94), 2.3 * K, 1.8 * K, f, LINEN, { group: gr + 3, tex: je(wound, bandage) });
    p.ball(T, a, v(0, -1.6, 1), v(1.9, 1.7, 3.2), MEAT, { group: gr, tex: je((o) => void (o.l -= 0.1), (o) => ((o.l -= 0.1), o.ny > -0.2 && o.z > -0.6 ? cords(o, o.x / K, o.z / K, 1.1) : Math.sin(o.y * 3 + o.z * 1.7) > 0.6 ? void (o.l -= 0.14) : undefined)) });
    p.ball(T, a, v(1.35 * s, 0.1, 0), v(0.8, 0.95, 0.95), BONE, { group: gr, fine: true });
    for (const x of [-1.5, 0, 1.5]) {
      const b = low(at(T, a, v(x * 1.3, -2.4, 5 - Math.abs(x) * 0.5)), 1);
      p.limb(at(T, a, v(x, -1.8, 2.4)), b, 1 * K, 0.85 * K, turn(T, [0, 1, 0]), MEAT, { group: gr + 2, tex: je(null, (o) => ((o.l += 0.08), knuckle(o))) });
      p.limb(b, low(at(T, a, v(x * 1.5, -3, 7.2 - Math.abs(x) * 0.5)), 0.6), 0.75 * K, 0.35, turn(T, [0, 1, 0]), BONE, { group: gr + 2, tex: je(null, claw(false)) });
    }
  }

  // ================================================================ Becken: zwei Schaufeln aus Knochen, darum der Rest des Leichentuchs
  p.ball(H, hip, v(0, -0.4, 0), v(5.1, 3, 3.9), MEAT, { group: 1, tex: je(muscle(2), shreds(2)) });
  for (const s of [1, -1]) p.ball(H, hip, v(s * 3.9, 1.3, 0.8), v(2, 1.8, 2.7), BONE, { group: 2, tex: je(null, blade) });
  p.ball(H, hip, v(0, -0.9, 0), v(5.7, 1.9, 4.5), LINEN, { group: 3, tex: je(weave(1), shroud(1)) });
  {
    const back = turn(H, [0, 0, -1]),
      ahead = turn(H, [0, 0, 1]);
    rag(at(H, hip, v(-1.6, -0.8, 3.6)), 3, 4, 2.6, 0, mul(ahead, 0.3), 4, wind);
    rag(at(H, hip, v(1.8, -0.8, 3.5)), 2, 3.8, 2.2, 1, mul(ahead, 0.3), 4, wind);
    for (const x of [-2.6, 0.4, 3]) rag(at(H, hip, v(x, -0.4, -3.4)), 4, 3.7, 2.5, x, mul(back, 0.5), 5, wind);
  }

  // ================================================================ dazwischen: nichts. Nur das Rückgrat – und was davon herabhängt
  const spine = (a: V3, b: V3, n: number): void => {
    for (let i = 0; i < n; i++) {
      const c = mix(a, b, (i + 0.5) / n);
      p.ball(C, c, [0, 0, 0], v(1.65, 1.15, 1.6), BONE, { group: 6 + (i & 1), tex: je(null, vertebra) });
      p.limb(c, add(c, turn(C, v(0, -0.4, -2.2))), 0.8 * K, 0.5, side, BONE, { group: 6 + (i & 1), tex: je(null, (o) => void (o.t > 0.7 ? (o.l -= 0.14) : 0)) });
    }
    // (zwei Sehnen halten die Wirbel beisammen)
    for (const k of [-1, 1]) p.limb(add(a, turn(C, v(0.9 * k, 0, 0.6))), add(b, turn(C, v(0.9 * k, 0, 0.6))), 0.42 * K, 0.42 * K, fw, MEAT, { group: 5, fine: true, tex: (o) => void (o.l -= 0.18) });
  };
  const root = at(C, waist, v(0, 7.4, -1.8));
  if (torn) {
    // (abgerissen: es schleift hinter ihm her, und im Becken steckt der andere Stumpf)
    spine(at(H, hip, v(0, 2.2, -1.4)), at(H, hip, v(0, 5.4, -1.8)), 2);
    let a = root;
    for (let i = 0; i < 5; i++) {
      const b = low(add(a, mul(norm(add(turn(C, [0, -1, 0]), add([0, -0.25 * i, 0], mul(side, 0.3 * Math.sin(i + q.wave * TAU))))), 2.4 * K)), 1.6);
      p.ball(C, mix(a, b, 0.5), [0, 0, 0], v(1.7 - i * 0.12, 1.2, 1.6), BONE, { group: 6 + (i & 1), tex: je(null, vertebra) });
      a = b;
    }
  } else spine(at(H, hip, v(0, 2.2, -1.4)), root, 4);
  // Gedärm: hängt aus dem Brustkorb durch das Loch
  const strand = (from: V3, n: number, r: number, ph: number, w: V3, end: number): void => {
    let a = from;
    for (let i = 0; i < n; i++) {
      const u = Math.sin(q.wave * TAU - i * 0.8 + ph);
      const b = low(add(a, mul(norm(add([0, -1, 0], add(mul(w, 0.35), mul(side, 0.34 * u + (i === n - 1 ? 0.5 : 0))))), 2.5 * K)), 1.4);
      p.limb(a, b, r * K, (i === n - 1 ? end : r) * K, fw, GUT, { group: 8, tex: je((t) => void (Math.floor(t.y * 0.9 + 20) % 2 ? (t.l -= 0.14) : (t.l += 0.08)), bowel) });
      a = b;
    }
  };
  strand(at(C, waist, v(-0.8, 8.4, 2.4)), torn ? 7 : 5, 1.15, 0, q.wind, 0.9);
  if (torn) strand(at(C, waist, v(2.6, 7.4, 0.8)), 5, 0.95, 2, q.wind, 0.6);
  if (torn) strand(at(H, hip, v(1.2, 2.4, 1)), 4, 1.2, 1, wind, 0.7);

  // ================================================================ Brustkorb
  p.ball(C, waist, v(0, 12.8, 0), v(6, 4.4, 4.6), MEAT, { group: 30, tex: () => MEAT[0] });
  p.ball(C, waist, v(0, 12.4, 0.2), v(7.2, 6, 5.5), MEAT, { group: 30, tex: je(cage, ribs), clip: (x, y, z) => y > (z > 0 ? -3.7 + 1.9 * Math.max(0, 1 - Math.abs(x) / 3.4) : -4.4) * K });
  // die untersten Rippen stehen frei über dem Loch
  for (const s of [1, -1]) {
    p.limb(at(C, waist, v(s * 5.9, 10.2, -0.6)), at(C, waist, v(s * 5.3, 7.6, 2.6)), 0.95 * K, 0.5 * K, fw, BONE, { group: 31, tex: je(null, stub) });
    p.limb(at(C, waist, v(s * 4.6, 10, 3.4)), at(C, waist, v(s * 3.2, 8, 4.8)), 0.9 * K, 0.45 * K, fw, BONE, { group: 31, tex: je(null, stub) });
  }
  p.ball(C, waist, v(0, 16, -1.4), v(7.6, 3, 3.8), MEAT, { group: 30, tex: je(muscle(4), yoke) });

  // ---- das Leichentuch: über der rechten Schulter, quer über den Rücken, unten in Fetzen
  p.ball(C, waist, v(-0.4, 15.4, -1.8), v(8, 3.6, 4.6), LINEN, { group: 33, tex: je(weave(3), shroud(3)), clip: (x, y, z, k) => z < (x < 0 ? 1.8 : -0.6) * K + hem(k, y * 2.3 + x) && y > -2.6 * K + (x > 0 ? x * 0.5 : 0) + hem(k, x * 2.1) });
  p.ball(C, waist, v(-7.4, 17.2, 0), v(3.4, 2.8, 4), LINEN, { group: 33, tex: je(weave(4), shroud(4)), clip: (x, y, z, k) => y > -1.6 * K + hem(k, x * 2.4 + z * 1.9) });
  {
    const back = turn(C, [0, 0, -1]);
    for (const [x, n, r] of [[-6.4, 5, 2.5], [-3, 2, 2.6], [0.6, 2, 2.5], [4.2, 2, 2.1]]) rag(at(C, waist, v(x, 14.4, -5)), n, 3.4, r, x, mul(back, 0.6), 34);
    rag(at(C, waist, v(-8.4, 16.4, 2.2)), 3, 3.2, 1.9, 2, mul(side, -0.4), 34);
  }

  // ================================================================ Kopf
  p.limb(at(C, waist, v(0, 15.6, 0)), at(N, neck, v(0, 3.4, 0.6)), 2.4 * K, 2 * K, [0, 0, 1], MEAT, { group: 40, tex: je(muscle(6), fibres(6)) });
  if (q.stowed) {
    // ohne Kopf: ein Rest Hals, aus dem es sprudelt
    p.ball(N, neck, v(0, 3.4, 0.6), v(2.4, 1.1, 2.3), GORE, { group: 41, tex: je(null, raw) });
    p.ball(N, neck, v(0, 4, 0.2), v(1, 1.2, 1), BONE, { group: 42, tex: je(null, (o) => void (o.ny > 0.75 ? (o.ramp = GORE) : 0)) });
    head(p, q, G, g);
  } else head(p, q, N, neck);

  // ================================================================ Arme
  limb(1);
  limb(-1);
  if (q.trail && !torn) {
    // der Schweif der rechten Klaue, so breit wie die Hand; quer zur Bahn, damit man von vorn ein Band sieht
    const claws = Array.from({ length: 11 }, (_, i) => {
      const o = bones(between(q.trail!, q, i / 10), BUILD).arms[1];
      return at(o.M, o.hand, v(0, 5, 1.6));
    });
    const wide = mul(norm(cross(add(claws[10], mul(claws[0], -1)), fw)), 4.6 * K);
    for (const c of claws) p.smear.push([add(c, wide), add(c, mul(wide, -1))]);
    p.smearCols = SMEAR;
  }

  // ================================================================ Was ihn trifft
  p.muzzle = at(N, neck, v(0, 4, 7));
  const hit = q.stowed ? at(N, neck, v(0, 4.4, 0)) : at(C, waist, v(-3, 13, 5));
  if (q.hurt > 0) {
    p.wounds.push({ at: hit, r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, v(3, 11, 4.6)), r: q.hurt * 0.7 }, { at: at(C, waist, v(-1, 13, -5)), r: q.hurt * 0.7 });
  }
  if (q.worn) p.wounds.push({ at: at(C, waist, v(6.4, 14, 2.6)), r: 4 }, { at: at(C, waist, v(-2, 10, 4.6)), r: 2.6 });
  if (q.spray > 0) spray(p, q.stowed ? turnUp(C) : C, hit, q.spray, q.stowed ? 24 : 17);
  return p;
}

/** Aus dem Hals sprudelt es nach oben statt nach vorn */
const turnUp = (C: M3): M3 => [C[0], mul(C[2], 1), [0, 1, 0]];

/** Der Kopf: Schädel, ein Rest Fleisch hinten, darunter hängt der Kiefer (slide = wie weit er aufgeht) und die Zunge heraus. */
function head(p: Puppet, q: Pose, N: M3, neck: V3): void {
  const gape = Math.max(0.1, q.slide);
  p.ball(N, neck, h(0, 5.4, 0.4), h(3.8, 3.5, 4.1), MEAT, { group: 40, tex: je(muscle(8), shreds(8)) });
  p.ball(N, neck, h(0, 6.2, 1.6), h(3.8, 3, 4.1), BONE, { group: 41, tex: je(null, (o) => dome(o, 6.2, 1.6)), clip: (x, y, z, k) => z > -2 * S + hem(k, x * 1.9 + y * 1.3) && y > -1.6 * S + hem(k, z * 2.2) });
  p.ball(N, neck, h(0, 5, 3.2), h(3.5, 4, 3.3), BONE, { group: 41, tex: je(skull(q.off), face(q.off)), clip: (_x, y) => y > -3.3 * S });
  // die Zähne im Oberkiefer: jeder für sich, ungleich lang, einer fehlt
  for (let i = 0; i < 7; i++) {
    if (i === 4) continue;
    const a = ((i - 3) * 23 * TAU) / 360,
      l = 1.05 + 0.5 * noise(i, 6) + (i === 1 || i === 5 ? 0.35 : 0);
    p.limb(at(N, neck, h(2.85 * Math.sin(a), 2.75, 3.2 + 2.75 * Math.cos(a))), at(N, neck, h(2.75 * Math.sin(a), 2.75 - l, 3.2 + 2.7 * Math.cos(a))), 0.4 * S, 0.24 * S, turn(N, [Math.sin(a), 0, Math.cos(a)]), BONE, { group: 50 + i, fine: true, tex: tooth });
  }
  // Rachen
  p.ball(N, neck, h(0, 2.6 - gape * 1.5, 2), h(2.5, 1.4 + gape * 2.2, 2.6), MEAT, { group: 43, tex: () => MEAT[0] });
  // der Kiefer dreht sich um einen Punkt unter dem Ohr
  const a = 0.12 + gape * 0.95,
    c = Math.cos(a),
    s = Math.sin(a);
  const J: M3 = [N[0], turn(N, [0, c, s]), turn(N, [0, -s, c])];
  const hinge = at(N, neck, h(0, 2.4, 0.4));
  p.ball(J, hinge, h(0, -0.7, 3), h(3, 1.4, 3.4), BONE, {
    group: 44,
    tex: je((o) => (o.ny > 0.1 && o.y > 0.3 ? ((o.x / S / 3) ** 2 + (o.z / S / 3.4) ** 2 < 0.6 ? MEAT[1] : Math.floor((o.x / S + 20) * 0.95) % 2 ? BONE[5] : MEAT[1]) : void (o.l -= 0.05)), jaw),
  });
  for (const x of [-1.9, 1.9]) p.limb(at(J, hinge, h(x, 0, 5)), at(J, hinge, h(x * 0.95, 2, 5.4)), 0.7 * S, 0.4, [0, 0, 1], BONE, { group: 45, tex: je(() => BONE[5], tooth) });
  for (const x of [-3, 3]) p.limb(at(N, neck, h(x, 4, 0.8)), at(J, hinge, h(x * 0.9, -0.4, 1.4)), 0.95 * S, 0.8 * S, [0, 0, 1], MEAT, { group: 44, tex: je(null, fibres(11 + x, 6, 0.3)) });
  for (let i = 0; i < 7; i++) {
    if (i === 2) continue;
    const a = ((i - 3) * 23 * TAU) / 360,
      l = 0.95 + 0.55 * noise(i, 8);
    p.limb(at(J, hinge, h(2.5 * Math.sin(a), 0.1, 3 + 2.8 * Math.cos(a))), at(J, hinge, h(2.55 * Math.sin(a), 0.1 + l, 3 + 2.85 * Math.cos(a))), 0.41 * S, 0.24 * S, turn(J, [Math.sin(a), 0, Math.cos(a)]), BONE, { group: 60 + i, fine: true, tex: tooth });
  }
  // die Zunge
  if (gape > 0.3) {
    let o = at(J, hinge, h(0, 0.8, 3));
    for (let i = 0; i < 3; i++) {
      const u = Math.sin(q.wave * TAU * 2 - i * 0.9);
      const dir = norm(add(turn(J, [0.45 * u, 0.1 - i * 0.55, 1]), add([0, -0.35 * i, 0], mul(q.wind, 0.3))));
      const b = add(o, mul(dir, 2.1 * S));
      if (b[1] < 1) b[1] = 1;
      p.limb(o, b, (1.15 - i * 0.2) * S, (0.95 - i * 0.25) * S, turn(N, [0, 1, 0]), GUT, { group: 46, tex: je((t) => void (t.l += 0.2), (t) => lick(t, i)) });
      o = b;
    }
  }
}

// ---------------------------------------------------------------- Bewegungen

/** Vornüber, die Arme hängen, der Kopf vorgereckt: so steht er da – und darauf beruht alles andere */
const stoop = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 25.4, -1.4],
      hr: [0, 5, 0],
      cr: [0, 13, 0],
      nr: [0, -20, 0],
      fl: [4.8, 4, 3.4],
      fr: [-4.8, 4, -3],
      tl: [16, 0, 0],
      tr: [-20, 0, 0],
      kl: [0.4, 0, 1],
      kr: [-0.4, 0, 1],
      al: 0,
      ar: 0,
      gm: 2,
      gp: [0, 20, 0],
      hl: [13, 22, 9],
      hd: [-13, 22, 9],
      el: [0.6, -0.9, -0.5],
      er: [-0.6, -0.9, -0.5],
      slide: 0.25,
      wind: [0, 0, -0.15],
    },
    ...o,
  );

/** Wache: 0–3 er schwankt auf der Stelle, 4 er wittert, 5 er greift sich in das Loch, wo der Bauch war */
const guard = (f: number): Pose => {
  const b = [0, 0.55, 1, 0.5, 0.2, 0.4][f];
  const s = [-1, -0.2, 0.6, 0, 0, 0][f];
  const o: Part = { hip: [0.8 * s, 25.2 + b * 0.3, -1.4], hr: [0, 4, 2 * s], cr: [3 * s, 15 - b * 3, -4 * s], nr: [-4 * s, -10 - b * 3, 9 * s], hl: [12.4, 19.6 + b * 0.6, 5 + s], hd: [-12.4, 19.6 + b * 0.6, 5 - s], slide: 0.2 + b * 0.12, wave: b * 0.25, wind: [0.12 * s, 0, -0.08] };
  if (f === 4) return stoop(o, { nr: [40, -34, 12], cr: [10, 6, -2], slide: 0.55 });
  if (f === 5) return stoop(o, { nr: [0, 26, 0], cr: [0, 16, 0], hl: [3, 33, 3], hd: [-3.4, 34.6, 4], el: [1, -0.1, 0], er: [-1, -0.1, 0], slide: 0.1 });
  return stoop(o);
};

/** Im Lauf greift er abwechselnd nach vorn, als hätte er einen schon; der Kiefer schnappt mit */
const chase = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stoop({
    hip: [0.7 * w, 25.2 - 1.9 * c, -1],
    hr: [-12 * s, 7, 4 * w],
    cr: [22 * s, 6 - 3 * c, -7 * w],
    nr: [-10 * s, -17 + 3 * c, 7 * w],
    fl: [3, L[1], L[0]],
    fr: [-3, R[1], R[0]],
    tl: [6, L[2], 0],
    tr: [-6, R[2], 0],
    hl: [12 + 2 * Math.max(0, s), 33 - 8 * s, 10 - 13 * s],
    hd: [-12 - 2 * Math.max(0, -s), 33 + 8 * s, 10 + 13 * s],
    el: [0.5, -1, -0.3],
    er: [-0.5, -1, -0.3],
    slide: 0.52 + 0.3 * c,
    wind: [0.1 * s, 0.35, -1.5],
    wave: ph * 2,
  });
};

/** Ohne Eile schlurft er: das rechte Bein zieht er nach, der Kopf pendelt */
const shuffle = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return stoop({
    hip: [1.8 * w, 25.2 - 0.9 * c, -1],
    hr: [-9 * s, 5, 7 * w],
    cr: [11 * s, 13 - c, -12 * w],
    nr: [-5 * s, -10, 14 * w],
    fl: [3.8, L[1], L[0]],
    fr: [-3.8, Math.min(R[1], 5.4), R[0]],
    tl: [12, L[2], 0],
    tr: [-24, R[2] * 0.6, 0],
    hl: [12.4, 20 + 1.2 * Math.max(0, -s), 6 - 7 * s],
    hd: [-12.4, 19 + 1.2 * Math.max(0, s), 6 + 6 * s],
    slide: 0.3 + 0.1 * c,
    wind: [0.12 * s, 0, -0.35],
    wave: ph,
  });
};

// ---- Er reißt beide Klauen hoch und schlägt zu
const RAISED = stoop({ hip: [-0.4, 27.2, -2.4], hr: [-6, -4, 0], cr: [-8, -10, 3], nr: [10, 2, 0], fl: [4.6, 5, 7], tl: [6, -12, 0], hl: [14, 59, 2], hd: [-15.4, 62, -1], el: [1, 0.3, -0.2], er: [-1, 0.3, -0.2], slide: 0.9, wind: [0, 0.2, 0.4], wave: 0.2 });
const CHOP = stoop({ hip: [0, 25.6, 1], hr: [-2, 10, 0], cr: [2, 10, 0], nr: [0, -22, 0], fl: [4.8, 4, 9.6], fr: [-4.6, 4.6, -7], tr: [-16, 16, 0], hl: [12, 50, 17], hd: [-13, 51, 19], el: [0.8, -0.3, 0.4], er: [-0.8, -0.3, 0.4], slide: 0.95, wind: [0, 0.7, -0.8], wave: 0.5 });
const RAKED = stoop({ hip: [0.6, 22, 4], hr: [6, 22, 0], cr: [8, 26, -3], nr: [-10, -44, 0], fl: [5.4, 4, 13], fr: [-5.4, 5.8, -9], tr: [-14, 34, 0], hl: [9, 13, 21], hd: [-3, 11, 26], el: [0.9, 0.3, -0.5], er: [-0.9, 0.3, -0.4], slide: 0.7, wind: [0, 1, -1], wave: 0.8 });

// ---- Er breitet die Arme aus, wirft sich vor und beißt zu
const SPREAD = stoop({ hip: [0, 22.6, -4], hr: [0, 6, 0], cr: [0, 4, 0], nr: [0, -20, 0], fl: [6, 4, 4], fr: [-6, 4, -5], hl: [24, 38, 3], hd: [-24, 38, 3], el: [0.6, -0.6, -0.8], er: [-0.6, -0.6, -0.8], slide: 1.05, wind: [0, 0.1, 0.3], wave: 0.2 });
const LUNGE = stoop({ hip: [0, 24, 4], hr: [0, 24, 0], cr: [0, 16, 0], nr: [0, -44, 0], fl: [5.4, 4, 13], fr: [-5.4, 6, -10], tr: [-14, 34, 0], hl: [19, 38, 27], hd: [-19, 38, 27], el: [0.7, -0.8, 0], er: [-0.7, -0.8, 0], slide: 1.2, wind: [0, 0.6, -1.3], wave: 0.5 });
const SNAP = stoop({ hip: [0, 23, 7], hr: [0, 27, 0], cr: [0, 20, 0], nr: [14, -42, 15], fl: [5.4, 4, 13], fr: [-5.4, 6, -10], tr: [-14, 34, 0], hl: [11, 29, 31], hd: [-11, 28, 31], el: [0.8, -0.7, 0], er: [-0.8, -0.7, 0], slide: 0, wind: [0, 0.5, -0.4], wave: 0.8 });

// ---- Treffer: rechte Schulter, linke Schulter, Brust
const RIGHT = stoop({ hip: [0.6, 25.8, -4], hr: [-26, -6, 6], cr: [-30, -8, 9], nr: [20, 10, 18], hl: [14, 34, 12], hd: [-16, 30, -9], hurt: 2.8, slide: 0.8, wind: [0.2, 0.5, 0.9], wave: 0.2 });
const LEFT = stoop({ hip: [-0.8, 25.8, -3.8], hr: [22, -6, -6], cr: [32, -9, -9], nr: [-22, 8, -18], hl: [16, 30, -9], hd: [-14, 34, 12], hurt: 2.8, slide: 0.8, wind: [-0.4, 0.5, 0.8], wave: 0.6 });
const CHEST = stoop({ hip: [0, 24, -5], hr: [0, 10, 0], cr: [0, 24, 0], nr: [0, -8, 0], hl: [15, 27, 14], hd: [-15, 27, 14], hurt: 3, slide: 0.7, wind: [0, 0.9, 0.5], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
const DEAD: Part = { ...LIMP, el: [1, 0, -0.4], er: [-1, 0, -0.4] };
/** Rücklings: es reißt ihm die Beine weg, er schlägt hin, die Knie sinken zur Seite, der Kiefer steht offen */
const BACK: Key[] = [
  [0, pose(RIGHT, { spray: 0.6, hurt: 3.4 })],
  [1.2, pose({ hip: [0, 25, -5], hr: [-8, -40, 6], cr: [-4, -24, 4], nr: [0, 24, 8], fl: [5, 19, 13], fr: [-4.6, 10, 8], tl: [8, -56, 0], tr: [-10, -30, 0], ...DEAD, off: 0, hl: [18, 45, 4], hd: [-18, 48, -4], hurt: 4, spray: 1.1, slide: 1, wind: [0, 1, 1.1], wave: 0.3 })],
  [2.4, pose({ hip: [0, 17, -11], hr: [-8, -84, 4], cr: [0, -14, 0], nr: [0, 14, 4], fl: [5.4, 32, 4], fr: [-5, 26, 8], tl: [10, -104, 0], tr: [-12, -92, 0], ...DEAD, hl: [20, 33, -16], hd: [-20, 36, -20], hurt: 4.4, spray: 1.4, slide: 1.1, wind: [0, 1.5, 0.3], wave: 0.6 })],
  [3.4, pose({ hip: [0, 6.4, -14], hr: [-8, -88, 0], cr: [0, 2, 0], nr: [0, 18, 0], fl: [6.4, 23, 2], fr: [-6.4, 18, 5], tl: [14, -92, 0], tr: [-16, -86, 0], ...DEAD, hl: [21, 8, -26], hd: [-21, 8, -28], hurt: 4.8, slide: 0.6, wind: [0, 1.2, 0], wave: 0.9 })],
  [4.4, pose({ hip: [0, 7.2, -14], hr: [-8, -84, 0], cr: [0, 6, 0], nr: [0, 24, 0], fl: [8, 7, 9], fr: [-7, 5, 8], tl: [24, -78, 0], tr: [-28, -74, 0], ...DEAD, hl: [22, 6, -20], hd: [-22, 6, -30], hurt: 5, slide: 0.9, wind: [0.3, 0.4, -0.3], wave: 1 })],
  [6, pose({ hip: [0, 5.2, -14], hr: [-8, -88, 0], cr: [0, 0, 0], nr: [-38, 4, 0], fl: [10, 3, 8], fr: [-8.4, 7, -2], tl: [48, -80, 0], tr: [-26, -30, 0], kl: [0.8, 0, 0.5], kr: [-0.4, 0, 1], ...DEAD, hl: [22, 2.4, -14], hd: [-15, 2.4, -40], hurt: 5.4, slide: 0.95, wind: [0.8, -0.2, -0.4], wave: 1 })],
];
/** In die Knie: er greift in das Loch, als ließe sich noch etwas halten, sieht noch einmal auf – und sinkt vornüber */
const KNEES: Key[] = [
  [0, pose(CHEST, { spray: 0.6, hurt: 3.4 })],
  [1.6, pose({ hip: [0, 15.4, -3], hr: [0, 6, -3], cr: [0, 24, 5], nr: [0, 16, 8], fl: [4.8, 3, -13], fr: [-5, 3, -14], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, off: 0, hl: [3, 23, 3], hd: [-4, 24, 4], hurt: 4, spray: 0.8, slide: 0.4, wind: [0, 0.4, 0], wave: 0.3 })],
  [4, pose({ hip: [0, 15.8, -3], hr: [0, -4, 2], cr: [0, -2, -5], nr: [0, -20, -12], fl: [4.8, 3, -13], fr: [-5, 3, -14], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, off: 0, hl: [12, 38, 18], hd: [-4, 23, 4], hurt: 4.4, slide: 0.95, wind: [0, 0.1, 0.3], wave: 0.6 })],
  [5.4, pose({ hip: [0, 14.8, -1], hr: [0, 28, 5], cr: [0, 16, 5], nr: [0, 14, 6], fl: [4.8, 3, -14], fr: [-5, 3, -15], tl: [8, 94, 0], tr: [-10, 94, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, hl: [13, 18, 20], hd: [-12, 14, 12], hurt: 4.6, slide: 0.6, wind: [0, 0.7, -0.3], wave: 0.7 })],
  [6.6, pose({ hip: [0, 8.4, 0], hr: [8, 78, 6], cr: [0, 8, 0], nr: [20, -24, 0], fl: [5.4, 5, -20], fr: [-6, 4, -20], tl: [8, 118, 0], tr: [-10, 118, 0], ...DEAD, hl: [17, 4, 34], hd: [-17, 4, 20], hurt: 5, slide: 0.4, wind: [0.2, 0.8, -0.6], wave: 0.8 })],
  [8, pose({ hip: [0, 5.6, 0], hr: [10, 88, 4], cr: [0, 2, 0], nr: [46, -18, 0], fl: [6.4, 3, -23], fr: [-11, 3, -17], tl: [22, 126, 0], tr: [-48, 122, 0], kl: [0.5, 0, 0.8], kr: [-1, 0, 0.5], ...DEAD, hl: [15, 2, 45], hd: [-19, 2, 13], hurt: 5.4, slide: 0.7, wind: [-0.7, -0.3, 0.3], wave: 0.9 })],
];
/** Im Lauf erwischt: er stürzt lang hin, schlittert – und streckt noch einmal die Klaue nach einem aus */
const DIVE: Key[] = [
  [0, pose({ hip: [0, 24.4, 1], hr: [-10, 26, 6], cr: [-8, 18, 6], nr: [6, 0, 8], fl: [3, 5, 8], fr: [-3, 13, -14], tl: [4, 14, 0], tr: [-6, 70, 0], ...DEAD, off: 0, hl: [14, 40, 10], hd: [-14, 38, 12], hurt: 3, spray: 0.6, slide: 0.9, wind: [0, 0.6, -1.4], wave: 0.1 })],
  [1.2, pose({ hip: [0, 19, 5], hr: [-6, 62, 6], cr: [-4, 16, 0], nr: [0, -34, 0], fl: [3.6, 8, -11], fr: [-4, 17, -16], tl: [6, 66, 0], tr: [-8, 96, 0], ...DEAD, off: 0, hl: [12, 22, 36], hd: [-12, 24, 34], hurt: 3.8, spray: 1.1, slide: 1, wind: [0, 1, -1.2], wave: 0.4 })],
  [2.3, pose({ hip: [0, 12.6, 9], hr: [-4, 98, 4], cr: [0, -6, 0], nr: [0, -36, 0], fl: [4, 25, -12], fr: [-4.4, 30, -8], tl: [6, 130, 0], tr: [-8, 146, 0], ...DEAD, off: 0, hl: [14, 3, 36], hd: [-14, 3, 36], hurt: 4.4, spray: 0.8, slide: 0.5, wind: [0, 1.4, -0.8], wave: 0.7 })],
  [3.6, pose({ hip: [0, 6.4, 10], hr: [0, 90, 0], cr: [0, -4, 0], nr: [10, -30, 0], fl: [5, 14, -11], fr: [-5.4, 8, -14], tl: [10, 140, 0], tr: [-12, 130, 0], ...DEAD, off: 0, hl: [15, 2, 30], hd: [-14, 3, 36], hurt: 4.8, slide: 0.8, wind: [0.1, 0.8, -0.7], wave: 0.9 })],
  [5.2, pose({ hip: [0, 5.6, 10], hr: [0, 86, 0], cr: [0, -12, 0], nr: [0, -46, 0], fl: [6, 3, -15], fr: [-7, 3, -13], tl: [18, 126, 0], tr: [-30, 124, 0], ...DEAD, off: 0, hl: [16, 2, 24], hd: [-9, 17, 50], hurt: 5, slide: 1.05, wind: [0, 0.1, -0.2], wave: 1 })],
  [7, pose({ hip: [0, 5.2, 10], hr: [0, 89, 0], cr: [0, 1, 0], nr: [-48, -10, 0], fl: [6.4, 3, -15], fr: [-10, 3, -11], tl: [24, 126, 0], tr: [-50, 122, 0], kl: [0.5, 0, 0.8], kr: [-1, 0, 0.5], ...DEAD, hl: [16, 2, 16], hd: [-9, 2, 53], hurt: 5.4, slide: 0.6, wind: [-0.8, -0.3, 0.3], wave: 1 })],
];
const SPUN: Key[] = [[0, pose(RIGHT, { spray: 0.6, hurt: 3.2 })], ...SPIN.map(([t, q]): Key => [t, pose(q, { slide: 0.8, el: [1, 0, -0.4], er: [-1, 0, -0.4] })])];

/** Der Kopf ist weg (er fliegt nach hinten und rollt aus) – die Beine haben es noch nicht gehört */
const blind = (ph: number, k: number, o: Part): Pose =>
  pose(chase(ph), { ...DEAD, stowed: 1, off: 1, gm: 2, slide: 0.9, hl: [9 + 3 * k, 38 - 8 * k, 18 - 4 * k], hd: [-9 - 3 * k, 36 - 6 * k, 19 - 6 * k], el: [1, 0, -0.3], er: [-1, 0, -0.3], hurt: 3.4, wind: [0, 0.4, -0.9] }, o);
const HEADLESS: Key[] = [
  [0, blind(0.95, 0, { cr: [0, -14, 0], hip: [0, 25, -1], gp: [2, 56, -8], gr: [20, -40, 20], spray: 1 })],
  [1, blind(0.12, 0, { gp: [5, 62, -17], gr: [60, -140, 40], spray: 1.2 })],
  [2, blind(0.3, 0.3, { gp: [8, 54, -26], gr: [100, -230, 60], spray: 0.7 })],
  [3, blind(0.5, 0.5, { gp: [11, 34, -34], gr: [130, -310, 70], spray: 1.1 })],
  [4, blind(0.68, 0.7, { gp: [13, 6, -40], gr: [150, -380, 80], spray: 0.6 })],
  [5.2, pose({ hip: [0, 20, 1], hr: [6, 8, 5], cr: [8, 6, 8], fl: [4.4, 4, 6], fr: [-5, 3.4, -13], tl: [8, 0, 0], tr: [-10, 80, 0], ...DEAD, stowed: 1, gp: [15, 9, -44], gr: [165, -440, 85], hl: [15, 30, 8], hd: [-15, 28, 6], hurt: 3.6, spray: 0.9, slide: 0.8, wind: [0, 0.4, 0], wave: 0.3 })],
  [6.4, pose({ hip: [0, 15.2, 1], hr: [8, 2, -4], cr: [6, 4, -8], fl: [4.8, 3, -11], fr: [-5, 3, -12], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, stowed: 1, gp: [17, 0.5, -47], gr: [176, -455, 90], hl: [14, 16, 4], hd: [-14, 15, 2], hurt: 3.8, spray: 0.6, slide: 0.7, wind: [0, 0, 0], wave: 0.5 })],
  [7.8, pose({ hip: [1, 14.4, 2], hr: [10, 24, 8], cr: [6, 12, 6], fl: [4.8, 3, -11], fr: [-5, 3, -12], tl: [8, 94, 0], tr: [-10, 94, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, stowed: 1, gp: [17.6, 0.2, -48], gr: [180, -452, 92], hl: [14, 12, 14], hd: [-14, 10, 14], hurt: 4, slide: 0.7, wind: [0, 0.6, -0.2], wave: 0.7 })],
  [9, pose({ hip: [2, 6, 3], hr: [18, 86, 6], cr: [0, 4, 0], fl: [6, 4, -18], fr: [-6, 3.4, -17], tl: [10, 122, 0], tr: [-14, 120, 0], ...DEAD, stowed: 1, gp: [17.6, 0.2, -48], gr: [180, -452, 92], hl: [22, 2.4, 28], hd: [-10, 2.4, 34], hurt: 4.4, slide: 0.7, wind: [0.2, 0.4, -0.4], wave: 0.9 })],
  [10, pose({ hip: [2, 5.4, 3], hr: [18, 89, 4], cr: [0, 1, 0], fl: [7, 3, -19], fr: [-9, 3, -15], tl: [18, 126, 0], tr: [-34, 122, 0], ...DEAD, stowed: 1, gp: [17.6, 0.2, -48], gr: [180, -452, 92], hl: [24, 2, 22], hd: [-12, 2, 30], hurt: 4.8, slide: 0.7, wind: [0.6, -0.3, 0.2], wave: 1 })],
];

/** Von einer Explosion erfasst: oben fliegt er rücklings davon, mit dem Rückgrat als Schweif – die Beine bleiben stehen, wanken und klappen zusammen */
const UPPER: Key[] = [
  [0, pose({ hip: [0, 32, -4], hr: [-10, -14, 6], cr: [-6, -16, 0], nr: [0, 20, 0], ...DEAD, hl: [18, 54, 10], hd: [-19, 50, 10], hurt: 3.6, spray: 0.8, slide: 1, wind: [0, 0.4, 1.2], wave: 0.1 })],
  [1.4, pose({ hip: [2, 45, -13], hr: [-16, -48, 12], cr: [0, -18, 6], nr: [0, 22, 0], ...DEAD, hl: [20, 58, 6], hd: [-16, 62, 0], hurt: 4.4, spray: 1.4, slide: 1.1, wind: [0.2, -0.2, 1.4], wave: 0.4 })],
  [2.8, pose({ hip: [4, 42, -25], hr: [-24, -78, 8], cr: [0, -20, 0], nr: [0, 10, 0], ...DEAD, hl: [24, 56, -34], hd: [-14, 60, -38], hurt: 4.8, slide: 0.9, wind: [0.2, 0.6, 1], wave: 0.7 })],
  [4.2, pose({ hip: [6, 21, -33], hr: [-32, -98, 6], cr: [0, -12, 0], nr: [0, 14, 0], ...DEAD, hl: [28, 34, -50], hd: [-12, 36, -52], hurt: 5, slide: 1, wind: [0, 1.4, 0.4], wave: 0.1 })],
  [5.2, pose({ hip: [7, 6.4, -36], hr: [-36, -86, 0], cr: [0, 2, 0], nr: [0, 20, 0], ...DEAD, hl: [32, 6, -52], hd: [-14, 6, -46], hurt: 5.2, slide: 0.6, wind: [0, 1.2, 0], wave: 0.3 })],
  [7, pose({ hip: [7, 5.2, -36], hr: [-36, -88, 0], cr: [0, 0, 0], nr: [44, 0, 0], ...DEAD, hl: [34, 2.2, -44], hd: [-13, 2.2, -54], hurt: 5.6, slide: 0.85, wind: [0.9, -0.2, 0.2], wave: 0.5 })],
];
const LOWER: Key[] = [
  [0, pose({ hip: [0, 26, 0], hr: [0, 6, 0], fl: [5, 4, 4], fr: [-5, 4, -3], ...DEAD, wind: [0, 0.4, 0.8] })],
  [1.4, pose({ hip: [-1, 25, 1.4], hr: [6, 14, -5], fl: [5, 4, 6], fr: [-5, 4, -3], ...DEAD, wind: [0, 0.2, 0.3] })],
  [2.8, pose({ hip: [1, 25.4, -0.6], hr: [-4, -8, 6], fl: [5, 4, 6], fr: [-5, 4, -3], ...DEAD, wind: [0, 0, -0.2] })],
  [4.2, pose({ hip: [0, 18, 2], hr: [4, 20, -6], fl: [5, 4, 5], fr: [-5, 3.4, -9], tr: [-10, 70, 0], ...DEAD, wind: [0, 0.6, 0] })],
  [5.4, pose({ hip: [2, 9.4, 6], hr: [14, 58, -14], fl: [6, 4, -5], fr: [-4, 3.4, -13], tl: [10, 100, 0], tr: [-10, 110, 0], ...DEAD, wind: [0, 0.8, 0] })],
  [7, pose({ hip: [4, 5, 9], hr: [22, 88, -10], fl: [9, 3, -12], fr: [-3, 3, -15], tl: [26, 126, 0], tr: [-30, 122, 0], ...DEAD, wind: [0.4, -0.2, 0] })],
];
const halves = (times: number[]): Pose[] => {
  const low = film(LOWER, times);
  return film(UPPER, times).map((q, i) => pose(q, { solo: 2, trail: low[i] }));
};

/** Der linke Arm, der davonfliegt: er überschlägt sich, schlägt auf und bleibt mit gekrümmten Fingern liegen */
const ARM: Pose[] = [
  [0, 32, 0, 0],
  [4, 42, 70, 6],
  [8, 45, 150, 10],
  [12, 41, 235, 10],
  [15, 31, 320, 8],
  [18, 16, 400, 4],
  [20, 4, 445, 0],
  [22, 7, 480, 0],
  [24, 2.6, 455, 0],
].map(([z, y, a, x]) => {
  const c = Math.cos((a * Math.PI) / 180),
    s = Math.sin((a * Math.PI) / 180);
  // (gezeigt wird nur der Arm: der Rumpf dazu wird so gestellt, dass die Schulter an diesem Ort sitzt)
  const sh: V3 = [x, Math.max(y + 4 * c, 2.4), -z + 8 * s];
  return pose({ hip: [sh[0] - 8 / K, sh[1] - 19.2, sh[2] - 0.4], hr: [0, 0, 0], cr: [0, 0, 0], ...DEAD, el: [0.6, 0.6, 0.2], hl: [sh[0] + 3, sh[1] - 17 * c, sh[2] - 17 * s], solo: 1, wind: [0, 0.3, 0.2], wave: a / 360 });
});

function moves(): Partial<Record<MoveName, Move>> {
  const ready = (f: number): Pose => stoop({ hip: [0.5 - f, 24 + 0.6 * f, -1.6], cr: [0, 8 - 3 * f, 3 - 6 * f], nr: [0, -18, 8 * f - 4], hl: [14, 36 + 3 * f, 15], hd: [-14, 39 - 3 * f, 15], slide: 0.4 + 0.3 * f, wave: f * 0.3 });
  const still = ready(0);
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(shuffle) },
    rennen: { dirs: 8, poses: eight(chase) },
    bereit: { dirs: 3, poses: [still, ready(1)] },
    hoch: { dirs: 3, poses: [between(still, RAISED, 0.6), RAISED, pose(RAISED, { hip: [-0.4, 27.6, -3], cr: [-10, -14, 4], hl: [13, 60, -1], hd: [-15, 63, -5], wave: 0.35 })] },
    hieb: { dirs: 3, poses: [pose(CHOP, { trail: RAISED }), pose(RAKED, { trail: CHOP }), pose(RAKED, { hip: [0.6, 22, 4], wave: 0.95, slide: 0.4 }), between(RAKED, still, 0.45), between(RAKED, still, 0.8)] },
    quer: { dirs: 3, poses: [between(still, SPREAD, 0.6), SPREAD, pose(SPREAD, { hip: [0, 22, -5], nr: [0, -26, 0], hl: [25, 40, 0], hd: [-25, 40, 0], slide: 1.2, wave: 0.35 })] },
    schwung: { dirs: 3, poses: [LUNGE, SNAP, pose(SNAP, { nr: [-18, -30, -16], slide: 0.05, wave: 0.95 }), between(SNAP, still, 0.45), between(SNAP, still, 0.8)] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.6 }), between(RIGHT, still, 0.55), pose(LEFT, { spray: 0.6 }), between(LEFT, still, 0.55), pose(CHEST, { spray: 0.6 }), between(CHEST, still, 0.5)] },
    todR: { dirs: 5, poses: film(BACK, [0, 0.7, 1.3, 1.9, 2.4, 2.9, 3.4, 4.4, 5.2, 6]) },
    todK: { dirs: 5, poses: film(KNEES, [0, 0.8, 1.6, 2.4, 3.2, 4, 4.7, 5.4, 6, 6.6, 7.3, 8]) },
    todS: { dirs: 5, poses: film(DIVE, [0, 0.7, 1.3, 1.8, 2.3, 3, 3.6, 4.4, 5.2, 6, 6.5, 7]) },
    todD: { dirs: 5, poses: film(SPUN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    todX: { dirs: 5, poses: halves([0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.8, 5.4, 6.2, 7]) },
    todM: { dirs: 5, poses: film(HEADLESS, [0, 0.6, 1.2, 1.8, 2.4, 3, 3.6, 4.2, 5.2, 6.4, 7.1, 7.8, 8.4, 9, 10]) },
    hut: { dirs: 5, poses: ARM },
  };
}

export const GHUL = new Figur('gh', { rennen: 1.65, gehen: 0.55 }, moves, dress, undefined, 1, true);
