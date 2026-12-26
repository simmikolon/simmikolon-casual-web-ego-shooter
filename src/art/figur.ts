// Was die Männer der Bande im Turm gemeinsam haben (schuetze.ts, schlaeger.ts, soeldner.ts, gardist.ts, brecher.ts): dasselbe Skelett,
// dieselbe Art, eine Haltung zu beschreiben, Schrittfolgen, der Ablauf eines Sturzes – und der Weg vom Bild in den Atlas.
//
// Ein Mann ist eine Gliederpuppe (puppe.ts). `Pose` sagt, wie er steht; `bones` rechnet daraus aus, wo jedes Gelenk
// sitzt; seine eigene Datei hängt Kleidung und Waffe daran und nennt seine Bewegungen. `Figur` macht daraus Bilder, aber
// jedes erst, wenn man es braucht. Jedes gibt es zweimal: in voller Größe für die Nähe und halb so groß für die Ferne,
// wo es sonst flimmern würde. Welches wann zu sehen ist, steht in game/draw/bande.ts.
import { Pix, ramp, type Col } from '../gfx/pix';
import { add, cross, joint, mix, mul, noise, norm, project, rot, TILT, times, turn, type M3, type Puppet, type Spot, type V3 } from './puppe';

/** Bildpunkte je Einheit der Welt in voller Größe */
export const SCALE = 64;

// ---------------------------------------------------------------- Farben, die bei allen vorkommen: in den Schatten kühler, im Licht wärmer
export const VEST = ramp('#08090e', '#10131b', '#1a1f2a', '#282f3d', '#3b4555', '#566274', '#7a8798');
export const SKIN = ramp('#3a1c18', '#5e3024', '#8a4c36', '#b5714e', '#d6976c', '#eebc90');
export const LEATHER = ramp('#0c0908', '#1a1310', '#2b201a', '#423228', '#5e4a3a', '#826a54');
export const STEEL = ramp('#0a0c11', '#161a21', '#242a34', '#363e4a', '#4f5965', '#737e8a', '#a7b1ba');
export const BRASS: Col[] = ramp('#4a3010', '#8a6020', '#d09a38', '#f6d77a');
export const BLOOD = ramp('#1a0306', '#35060a', '#570a0e', '#7c0e12', '#a31817', '#cf3426');
/** Glas eines Leuchtmittels, das aus ist */
export const GLASS = ramp('#0b1a12', '#14301f', '#3e6a52');

// ---------------------------------------------------------------- Die Haltung

export interface Pose {
  /** Becken: Ort und Drehung (yaw, pitch, roll in Grad); Oberkörper gegen das Becken, Kopf gegen den Oberkörper */
  hip: V3;
  hr: V3;
  cr: V3;
  nr: V3;
  /** Knöchel links und rechts, Drehung der Füße; fm: 0 = im Raum der Figur, 1 = am Becken */
  fl: V3;
  fr: V3;
  tl: V3;
  tr: V3;
  fm: number;
  /** wohin die Knie zeigen */
  kl: V3;
  kr: V3;
  /** Waffe: Ort des Griffs, Drehung. gm: 0 = alles am Oberkörper, 1 = nur der Ort, 2 = frei im Raum */
  gp: V3;
  gr: V3;
  gm: number;
  /** ... und die zweite Waffe in der Linken, im selben Raum (nur wer zwei trägt: Build.pair; Speier: die Winkel seiner Flügel; Feuerteufel: was an ihm brennt; Wiedergänger: lr dreht den Schild, lp ist der Schwung, mit dem ihm der eigene Kopf in der Hand hängt; Schinder: lp ist der Ort, an dem der Haken gerade ist, lr = wohin seine Spitze zeigt, wo auf dem Kreis über dem Kopf er ist und wie weit die Kette durchhängt; Glöckner: lr = wie weit die Glocke vor und zurück schwingt, wie sie sich dreht, wie weit der Klöppel ausschlägt; lp ist seine Linke, wenn er blind ist – oder der Ort der Glocke, wenn sie nicht mehr im Joch hängt, und lr, wie sie dort liegt; Klageweib: lp = wohin es ihr Haar und Schleier zieht, lr = wie weit das Haar sich auffächert, wie sehr es sich schlängelt und wie weit der Schleier aus dem Gesicht geweht ist – und in gp und gr, was sonst noch weht) */
  lp: V3;
  lr: V3;
  /** 1 = beide stecken in den Holstern; Ghul: der Kopf ist ab (er fliegt dort, wo sonst die Waffe ist: gp, gr); Koloss: der Grabstein ist entzwei (obere Hälfte: lp, lr); Wiedergänger: 1 = der Helm ist ab (er liegt bei lp, lr), 2 = der Schild hängt am toten Arm, 4 = der Schlag kommt von links; Schinder: der Haken hängt an der Hand (0), ist unterwegs (1: den zeichnet das Spiel), ist bei lp (2) oder fehlt (3); Speier und Blähling: was ihm fehlt, Irrlicht, Wicht und Feuerteufel: was entzwei ist, Glöckner: was von seinem Turm fehlt, Klageweib: Schleier, Binde und Taschentuch (Summe, siehe dort) */
  stowed: number;
  /** freie Hände (hm: 0 = im Raum der Figur, 1 = am Oberkörper) und wie weit sie an der Waffe sind (1 = greifen zu) */
  hl: V3;
  hd: V3;
  hm: number;
  al: number;
  ar: number;
  /** wohin die Ellbogen zeigen (am Oberkörper) */
  el: V3;
  er: V3;
  /** Tuchenden: Zug (Raum der Figur) und Phase des Flatterns */
  wind: V3;
  wave: number;
  /** Finger am Abzug, Mündungsfeuer (0 = keins, sonst Gestalt 1..3; 4..6 = dasselbe aus der Linken; Wiedergänger: 1 = sein Licht glimmt nur, 2 = es lodert; Schinder: 1 und 2 = der Haken zieht seinen Schweif, im Kreis oder in der Drehung, 3 = die eigene Kette wickelt ihn ein, 4 = Funken vom Wetzen; Glöckner: so hell glüht die Glocke, 3 = sie schlägt; Klageweib: so hell ist es in ihrem Mund, 3 = sie schreit), Wunden (Radius), Blut in der Luft */
  fire: number;
  hurt: number;
  spray: number;
  /** 1 = tot: was an ihm leuchtet, ist aus */
  off: number;
  /** Flinte: wie weit der Vorderschaft zurückgezogen ist – bzw. wie weit sie aufgeklappt ist (0..1); Uzis: 1 = die Magazine sind heraus; Rippenmaul: so weit klafft die Brust; Ghul und Koloss: der Kiefer; Speier: so hoch steht ihm die Galle; Feuerteufel: so groß ist sein Feuerball; Blähling: so prall ist er; Häscher und Wicht: so weit ist das Maul offen; Irrlicht: so weit ist der Rachen offen; Wiedergänger: der Kiefer – und wo solo ≥ 3 ist, wie weit er zerfallen oder wieder aufgestanden ist; Schinder ebenso: das Maul, und wo es ihn zerreißt, wie weit; Klageweib: so weit hängt der Kiefer */
  slide: number;
  /** 1 = angeschlagen: die Rüstung ist zerschossen, ein Horn, ein Arm, ein Flügel, ein Reifen, der Spund, der Maulkorb oder der Pfahl ab; Wicht: seine zweite Wuchsform (einäugig, welkes Laub); Wiedergänger: zum zweiten Mal aufgestanden, den Kopf in der Hand; Schinder: der Balg ist weg; Glöckner: die Glocke sitzt ihm auf dem Kopf; Klageweib: ohne Schleier und Kinnbinde */
  worn: number;
  /** Doppelflinte: zwei frische Patronen in der Linken; Koloss: 1 = der Stein steckt in der Erde; Wiedergänger: so sehr zittert sein Gebein; Schinder: 1 = er hat das Beil zwischen den Zähnen; Glöckner: die Krähe schlägt mit den Flügeln, und wenn er fällt: seit so vielen Bildern (ebenso Klageweib) */
  shells: number;
  /** 1 = nur sein Hut: der fliegt davon (Ghul: sein linker Arm, Koloss: ein Fassreifen, Speier: ein Flügel, Blähling: der Spund, Häscher: der Maulkorb, Feuerteufel: das brennende Ende vom Pfahl – und 2: sein Feuerball); sonst 2 = in der Mitte durchgerissen, die untere Hälfte steht wie trail. Wiedergänger: 1 = was liegen bleibt, 3 = er zerfällt (oder liegt schon), 4 = er steht wieder auf, 5 = es sprengt ihn, 6 = es sprengt sein Gebein. Schinder: 1 = der Balg, 2 = nur der Haken, 5 = es zerreißt ihn. Glöckner: 1 = nur das Dach, 3 = es sprengt ihn, 4 = die Glocke zerspringt. Klageweib: 1 = nur der Schleier, 2 = ihr Schrei, 3 = es sprengt sie, 4 = sie zerfließt, 5 = es zieht sie in ihren eigenen Mund */
  solo: number;
  /** Schlag: aus dieser Haltung kam die Waffe – dazwischen steht ihr Schweif in der Luft */
  trail: Pose | null;
}

export const BASE: Pose = {
  hip: [0, 28.4, 0],
  hr: [0, 0, 0],
  cr: [0, 3, 0],
  nr: [0, 0, 0],
  fl: [4.8, 4, 1.5],
  fr: [-4.8, 4, -1],
  tl: [16, 0, 0],
  tr: [-22, 0, 0],
  fm: 0,
  kl: [0.25, 0, 1],
  kr: [-0.25, 0, 1],
  gp: [-3.6, 4.6, 7.6],
  gr: [58, 36, 0],
  gm: 0,
  lp: [3.6, 4.6, 7.6],
  lr: [-58, 36, 0],
  stowed: 0,
  hl: [12, 26, 4],
  hd: [-12, 26, 4],
  hm: 0,
  al: 1,
  ar: 1,
  el: [1, -0.9, -0.3],
  er: [-1, -0.8, -0.5],
  wind: [0, 0, -0.15],
  wave: 0,
  fire: 0,
  hurt: 0,
  spray: 0,
  off: 0,
  slide: 0,
  worn: 0,
  shells: 0,
  solo: 0,
  trail: null,
};
export type Part = Partial<Pose>;
export const pose = (...p: Part[]): Pose => Object.assign({}, BASE, ...p);

/** Zwischen zwei Haltungen; was sich nicht mischen lässt (die Bezugsräume), kommt von der näheren. */
export function between(a: Pose, b: Pose, t: number): Pose {
  const o = { ...(t < 0.5 ? a : b) } as unknown as Record<string, V3 | number>;
  const A = a as unknown as Record<string, V3 | number>,
    B = b as unknown as Record<string, V3 | number>;
  for (const k in A) {
    if (k === 'fm' || k === 'gm' || k === 'hm' || k === 'fire' || k === 'off' || k === 'worn' || k === 'stowed' || k === 'shells' || k === 'solo' || k === 'trail') continue;
    if ((k === 'gp' || k === 'gr' || k === 'lp' || k === 'lr') && a.gm !== b.gm) continue;
    if ((k === 'hl' || k === 'hd') && a.hm !== b.hm) continue;
    if ((k === 'fl' || k === 'fr') && a.fm !== b.fm) continue;
    const x = A[k],
      y = B[k];
    o[k] = typeof x === 'number' ? x + ((y as number) - x) * t : mix(x, y as V3, t);
  }
  return o as unknown as Pose;
}

// ---------------------------------------------------------------- Das Skelett

/** Körperbau: Maßstab gegenüber dem Schützen, Hüftbreite, Schultern und die Griffe an der Waffe (in deren Raum) */
export interface Build {
  k: number;
  hip: V3;
  shoulder: V3;
  left: V3;
  right: V3;
  /** so hoch bleiben Knie, Ellbogen und Hände über dem Boden, wenn er liegt */
  knee: number;
  hand: number;
  /** in jeder Hand eine Waffe */
  pair?: boolean;
  /** so viel länger als beim Menschen sind die Arme (sonst 1) */
  arm?: number;
}

export interface Leg {
  s: 1 | -1;
  left: boolean;
  /** Hüftgelenk, Knie, Knöchel; Drehung des Fußes; wohin das Bein vorn zeigt */
  j: V3;
  k: V3;
  a: V3;
  T: M3;
  front: V3;
}
export interface Arm {
  s: 1 | -1;
  left: boolean;
  /** Schulter, Ellbogen, Hand; Achsen des Unterarms (y läuft zur Hand) */
  sh: V3;
  e: V3;
  hand: V3;
  M: M3;
}
export interface Bones {
  /** Becken, Oberkörper, Kopf, Waffe: Achsen und Ursprung (Hüfte, Taille, Nacken, Griff) */
  H: M3;
  hip: V3;
  C: M3;
  waist: V3;
  N: M3;
  neck: V3;
  G: M3;
  g: V3;
  /** die zweite Waffe (sonst dieselbe) */
  L: M3;
  l: V3;
  legs: Leg[];
  arms: Arm[];
}

/** Ort im Raum der Figur zu einem Ort im Raum eines Teils */
export const at = (m: M3, o: V3, v: V3): V3 => add(o, turn(m, v));

/** Wo in dieser Haltung jedes Gelenk sitzt. */
export function bones(q: Pose, b: Build): Bones {
  const K = b.k;
  const up = (v: V3): V3 => mul(v, K);
  const H = rot(...q.hr);
  const hip = up(q.hip);
  const waist = add(hip, turn(H, [0, 3 * K, 0]));
  const C = times(H, rot(...q.cr));
  const neck = add(waist, turn(C, [0, 16.6 * K, 0.4 * K]));
  const N = times(C, rot(...q.nr));
  const hold = (r: V3): M3 => (q.gm === 0 ? times(C, rot(...r)) : rot(...r)),
    grip = (o: V3): V3 => (q.gm === 2 ? up(o) : at(C, waist, up(o)));
  const G = hold(q.gr),
    g = grip(q.gp);
  const L = b.pair ? hold(q.lr) : G,
    l = b.pair ? grip(q.lp) : g;

  const legs = ([1, -1] as const).map((s): Leg => {
    const left = s > 0;
    const j = at(H, hip, [b.hip[0] * s, b.hip[1], b.hip[2]]);
    let a = up(left ? q.fl : q.fr);
    let T = rot(...(left ? q.tl : q.tr));
    if (q.fm) {
      a = at(H, hip, a);
      T = times(H, T);
    }
    const front = turn(H, norm(left ? q.kl : q.kr));
    const k = joint(j, a, 12.9 * K, 12.6 * K, front);
    // (liegt er, kann das Knie nicht durch den Boden)
    if (k[1] < b.knee) k[1] = b.knee;
    return { s, left, j, k, a, T, front: norm(add(mul(front, 1), mul(turn(H, [s, 0, 0]), 0.12))) };
  });

  const reach = b.arm ?? 1;
  const free = (v: V3): V3 => (q.hm ? at(C, waist, up(v)) : up(v));
  const arms = ([1, -1] as const).map((s): Arm => {
    const left = s > 0;
    const sh = at(C, waist, [b.shoulder[0] * s, b.shoulder[1], b.shoulder[2]]);
    const on = !left ? at(G, g, b.right) : b.pair ? at(L, l, b.left) : at(G, g, [b.left[0], b.left[1], b.left[2] - 5.4 * q.slide]);
    const h = mix(free(left ? q.hl : q.hd), on, left ? q.al : q.ar);
    if (h[1] < b.hand) h[1] = b.hand;
    const pole = turn(C, norm(left ? q.el : q.er));
    const e = joint(sh, h, 10 * K * reach, 10 * K * reach, pole);
    if (e[1] < b.knee) e[1] = b.knee;
    // (die Hand sitzt am Ende eines Arms fester Länge – reicht er nicht, bleibt sie kurz davor)
    const d = Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2]) || 1;
    const far = 10.6 * K * reach;
    const hand = d > far ? add(e, mul([h[0] - e[0], h[1] - e[1], h[2] - e[2]], far / d)) : h;
    return { s, left, sh, e, hand, M: armAxes(e, hand, turn(C, [0, 0, 1])) };
  });
  return { H, hip, C, waist, N, neck, G, g, L, l, legs, arms };
}

/** Tropfen fliegen vom Einschlag weg, je weiter (k), desto kleiner. */
export function spray(p: Puppet, C: M3, from: V3, k: number, n = 17): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.399,
      r = 2 + 9 * k * (0.35 + noise(i, 3));
    const v: V3 = [Math.cos(a) * r, Math.sin(a) * r * 0.8 - 5 * k * k, 2 + 5 * noise(i, 7) * k];
    p.drops.push({ at: add(from, turn(C, v)), size: noise(i, 9) > 0.35 + k * 0.4 ? 2 : 1 });
  }
}

/** Ein Bruchstück fliegt: von `from` mit `vel` (Bildpunkte je Bild), bis es liegt (r = so dick ist es). k = 0..1, 1 = es liegt */
export function toss(from: V3, vel: V3, r: number, t: number): { at: V3; k: number } {
  const g = 2.5;
  const fall = Math.max(0.01, (vel[1] + Math.sqrt(Math.max(0, vel[1] * vel[1] + 2 * g * Math.max(0, from[1] - r)))) / g);
  const u = Math.min(t, fall),
    slip = Math.min(2, Math.max(0, t - fall)) * 0.3;
  return { at: [from[0] + vel[0] * (u + slip), Math.max(r, from[1] + vel[1] * u - (g * u * u) / 2), from[2] + vel[2] * (u + slip)], k: Math.min(1, t / fall) };
}

export function kneeAxes(j: V3, k: V3, a: V3, front: V3, thighOnly = false): M3 {
  const y = norm(thighOnly ? [j[0] - k[0], j[1] - k[1], j[2] - k[2]] : [j[0] - a[0], j[1] - a[1], j[2] - a[2]]);
  let x = cross(y, front);
  if (Math.hypot(...x) < 1e-3) x = [1, 0, 0];
  x = norm(x);
  return [x, y, cross(x, y)];
}

export function armAxes(e: V3, h: V3, front: V3): M3 {
  const y = norm([h[0] - e[0], h[1] - e[1], h[2] - e[2]]);
  let x = cross(y, front);
  if (Math.hypot(...x) < 1e-3) x = [1, 0, 0];
  x = norm(x);
  return [x, y, cross(x, y)];
}

// ---------------------------------------------------------------- Stoff und Leder

/** Falten im Stoff eines Glieds: Knautschfalten an der Innenseite der Gelenke, eine Naht außen, unten ein Saum */
export const cloth =
  (seed: number, cuff: Col[] | null = null) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    // zum Gelenk hin staucht sich der Stoff
    const near = Math.max(0, 1 - Math.min(s.t, 1 - s.t) * 4.5);
    const f = Math.sin(s.t * 21 + a * 1.7 + seed) + 0.6 * Math.sin(s.t * 11 - a * 2.3 + seed * 3);
    if (near > 0.15 && f > 0.75) s.l -= 0.17 * (0.6 + near * 0.6);
    else if (near > 0.15 && f < -0.95) s.l += 0.1;
    if (cuff && s.t > 0.86) {
      s.ramp = cuff;
      if (s.t < 0.9) s.l -= 0.25;
    }
  };

export const boot = (s: Spot): Col | void => {
  // Schnürung vorn, umgeschlagener Schaft
  if (s.nz > 0.62 && s.t > 0.1 && s.t < 0.8) {
    if (Math.floor(s.y * 0.9) % 2 === 0) return LEATHER[5];
    s.l -= 0.1;
  }
  if (s.t > 0.82) s.l += 0.12;
};

export const sole = (s: Spot): Col | void => {
  if (Math.abs(s.nx) > 0.5 || Math.abs(s.nz) > 0.5) return Math.floor(s.z + 40) % 2 ? VEST[0] : VEST[2];
};

// ---------------------------------------------------------------- Bewegungen

/** Geschlossene, weiche Kurve durch Stützstellen [Phase, Werte …] */
export function loop(keys: number[][], ph: number): number[] {
  const n = keys.length;
  ph -= Math.floor(ph);
  let i = n - 1;
  for (let k = 0; k < n; k++) if (keys[k][0] <= ph) i = k;
  const K = (k: number): number[] => {
    const q = keys[((k % n) + n) % n];
    return [q[0] + Math.floor(k / n), ...q.slice(1)];
  };
  const a = K(i - 1),
    b = K(i),
    c = K(i + 1),
    d = K(i + 2);
  const t = (ph - b[0]) / (c[0] - b[0]);
  return b.slice(1).map((_, m) => {
    const j = m + 1;
    const T0 = ((c[j] - a[j]) / (c[0] - a[0])) * (c[0] - b[0]),
      T1 = ((d[j] - b[j]) / (d[0] - b[0])) * (c[0] - b[0]);
    const t2 = t * t,
      t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * T0 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * T1;
  });
}

export const TAU = 6.283;
/** Fußbahnen: Phase, nach vorn, Höhe des Knöchels, Neigung (+ = Spitze nach unten) */
export const RUN = [
  [0, 12, 4.8, -14],
  [0.12, 0.5, 4, 0],
  [0.24, -11, 6.4, 34],
  [0.38, -16, 14.5, 74],
  [0.55, -7.5, 18.5, 52],
  [0.72, 7, 15.5, 10],
  [0.88, 15, 9, -16],
];
export const WALK = [
  [0, 9.5, 4.6, -16],
  [0.1, 6.4, 4, 0],
  [0.34, -1.2, 4, 0],
  [0.52, -7, 4.6, 12],
  [0.62, -10, 7, 38],
  [0.74, -3.5, 8.4, 26],
  [0.88, 6, 6.8, -6],
];

// ---- Sterben: Schlüsselhaltungen und wann sie erreicht sind
export type Key = [number, Pose];
export const film = (keys: Key[], times: number[]): Pose[] =>
  times.map((t) => {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
    const [a, p] = keys[i],
      [b, q] = keys[i + 1];
    return between(p, q, Math.max(0, Math.min(1, (t - a) / (b - a))));
  });
export const LIMP: Part = { al: 0, ar: 0, gm: 2, off: 1 };

/** in der Luft: Füße und Hände hängen am Körper */
export const AIR: Part = { fm: 1, hm: 1, al: 0, ar: 0, gm: 2, off: 1 };
/** Herumgerissen: ein Treffer in die Schulter dreht ihn einmal um sich selbst (der erste Augenblick gehört der Figur). Die Waffe fliegt davon. */
export const SPIN: Key[] = [
  [1.2, pose({ hip: [1, 26, -3], hr: [-96, 4, 10], cr: [-30, 0, 8], nr: [30, 12, 10], fl: [1.5, 4, 5], fr: [-1, 5, -6], tl: [-40, 6, 0], tr: [-90, 24, 0], ...LIMP, gp: [-18, 40, 2], gr: [-120, -10, 40], hl: [13, 46, 12], hd: [-17, 42, -8], hurt: 4, spray: 1.1, kl: [0, 0, 1], kr: [0, 0, 1], wind: [1.2, 0.4, 0.4], wave: 0.2 })],
  [2.4, pose({ hip: [2.6, 22, -5], hr: [-176, 14, 12], cr: [-22, 12, 6], nr: [18, 18, 8], fl: [-2.5, 4, 0], fr: [4.5, 6, -5], tl: [-120, 8, 0], tr: [-170, 30, 0], ...LIMP, gp: [-27, 26, -6], gr: [-200, 20, 90], hl: [-14, 40, -8], hd: [17, 38, -2], hurt: 4.8, kl: [0, 0, 1], kr: [0, 0, 1], wind: [0.9, 0.6, 0.9], wave: 0.5 })],
  [3.8, pose({ hip: [3.6, 13, -7], hr: [-214, 46, 10], cr: [-12, 18, 4], nr: [10, 20, 0], fl: [-1, 4, 5], fr: [9, 5, 1], tl: [-180, 50, 0], tr: [-200, 60, 0], ...LIMP, gp: [-31, 6, -10], gr: [-230, 10, 120], hl: [-15, 20, -19], hd: [16, 18, -22], hurt: 5.4, kl: [0, 0, 1], kr: [0, 0, 1], wind: [0.3, 1, 0.6], wave: 0.8 })],
  [5, pose({ hip: [4, 6.4, -8], hr: [-222, 85, 0], cr: [0, 4, 0], nr: [-34, -8, 0], fl: [16, 4, 9], fr: [21, 7, 4], tl: [-220, 118, 0], tr: [-226, 108, 0], ...LIMP, gp: [-32, 1.6, -11], gr: [-238, 0, 90], hl: [-22, 3, -14], hd: [2, 3, -38], hurt: 6, kl: [0, 0, 1], kr: [0, 0, 1], wind: [0.2, 0.4, 0.8], wave: 0.9 })],
  [6.4, pose({ hip: [4, 5.2, -8], hr: [-222, 89, 0], cr: [0, 1, 0], nr: [-54, -10, 0], fl: [15, 3, 12], fr: [22, 3, 2], tl: [-200, 126, 0], tr: [-250, 122, 0], ...LIMP, gp: [-32, 1.6, -11], gr: [-238, 0, 90], hl: [-21, 2, -9], hd: [5, 2, -39], hurt: 6.4, kl: [0.5, 0, 0.8], kr: [-0.9, 0, 0.5], wind: [0.8, -0.3, 0.5], wave: 0.95 })],
];
/** Von einer Explosion erfasst: er überschlägt sich in der Luft */
export const BLAST: Key[] = [
  [0, pose({ hip: [0, 31, -3], hr: [-10, -20, 6], cr: [-6, -24, 0], nr: [0, 24, 0], ...AIR, fl: [5, -20, 12], fr: [-5, -22, 8], tl: [0, 20, 0], tr: [0, 20, 0], hl: [15, 25, 2], hd: [-16, 22, 2], gp: [-12, 46, 10], gr: [-20, -50, 20], hurt: 4, spray: 0.6, wind: [0, 1, 1.2], wave: 0.1 })],
  [1.4, pose({ hip: [0, 41, -9], hr: [-14, -72, 10], cr: [0, -26, 6], nr: [0, 20, 0], ...AIR, fl: [6, -17, 14], fr: [-4, -21, 3], tl: [0, 30, 0], tr: [0, 40, 0], hl: [14, 27, -8], hd: [-17, 22, -8], gp: [-22, 62, 10], gr: [-60, -80, 120], hurt: 5, spray: 1.4, wind: [0.2, -0.4, 1.4], wave: 0.4 })],
  [2.8, pose({ hip: [0, 39, -17], hr: [-20, -150, 14], cr: [0, -10, 0], nr: [0, 6, 0], ...AIR, fl: [6, -19, 11], fr: [-5, -15, 13], tl: [0, 40, 0], tr: [0, 20, 0], hl: [15, 26, 4], hd: [-14, 28, 6], gp: [-31, 54, 8], gr: [-120, -160, 200], hurt: 5.4, wind: [0.2, 0.2, 1], wave: 0.7 })],
  [4.2, pose({ hip: [0, 24, -24], hr: [-24, -222, 8], cr: [0, 14, 0], nr: [0, -12, 0], ...AIR, fl: [5, -20, 6], fr: [-6, -13, 12], tl: [0, 40, 0], tr: [0, 30, 0], hl: [13, 22, 9], hd: [-13, 26, 8], gp: [-37, 26, 6], gr: [-170, -260, 240], hurt: 5.8, wind: [0, 1.4, 0.4], wave: 0.1 })],
  [5.4, pose({ hip: [0, 7.6, -28], hr: [-26, -266, 0], cr: [0, 4, 0], nr: [24, -10, 0], ...AIR, fl: [5.5, -20, -7], fr: [-6.4, -21, -3], tl: [10, 40, 0], tr: [-10, 40, 0], hl: [14, 17, 3], hd: [-13, 27, 3], gp: [-40, 4, 6], gr: [-200, -356, 270], hurt: 6.2, wind: [0, 1.2, 0], wave: 0.3 })],
  [6.8, pose({ hip: [0, 5.4, -28], hr: [-26, -270, 0], cr: [0, 0, 0], nr: [50, -12, 0], ...AIR, fl: [7.4, -23, -1], fr: [-9, -19, 1], tl: [26, 40, 0], tr: [-34, 40, 0], kr: [-0.9, 0, 0.4], hl: [16, 9, 3], hd: [-11, 27, 3], gp: [-40, 1.6, 6], gr: [-206, -360, 270], hurt: 6.6, wind: [0.9, -0.2, 0.2], wave: 0.5 })],
];

// ---------------------------------------------------------------- Von der Haltung zum Bild

export type MoveName =
  | 'wache'
  | 'gehen'
  | 'rennen'
  | 'seit'
  | 'vor'
  | 'bereit'
  | 'zielen'
  | 'feuer'
  | 'laden'
  | 'rolle'
  | 'hoch'
  | 'hieb'
  | 'quer'
  | 'schwung'
  | 'treffer'
  | 'todR'
  | 'todK'
  | 'todD'
  | 'todX'
  | 'todS'
  | 'todM'
  | 'wuergen'
  | 'ball'
  | 'flucht'
  | 'wirbel'
  | 'sturz'
  | 'krallen'
  | 'taumel'
  | 'toben'
  | 'maehen'
  | 'zerfall'
  | 'haufen'
  | 'aufstehen'
  | 'schleuder'
  | 'drehung'
  | 'wurf'
  | 'ziehen'
  | 'einholen'
  | 'sitz'
  | 'hut'
  | 'ruf';
/** Eine Bewegung: aus welchen Richtungen es sie gibt und ihre Bilder. */
export interface Move {
  /** 8 = ringsum, 3 = von vorn und je 45° schräg, 5 = ringsum, die andere Hälfte gespiegelt */
  dirs: 8 | 5 | 3;
  poses: Pose[];
}
/** Acht Bilder eines Schrittzyklus */
export const eight = (f: (ph: number) => Pose): Pose[] => Array.from({ length: 8 }, (_, i) => f(i / 8));

/** Ein Bild der Figur: sein Name im Atlas, Größe, Fußpunkt und Mündung (Bildpunkte darin). */
export interface Frame {
  name: string;
  w: number;
  h: number;
  ax: number;
  ay: number;
  mx: number;
  my: number;
  /** Bildpunkte je Einheit der Welt */
  ppu: number;
  /** wo es an ihm glüht (Puppet.glow), im Bild: x, y, x, y … */
  glow?: number[];
}
/** Wer Bilder aufnimmt: der Atlas der Grafikkarte */
export interface Host {
  rects: Record<string, { x: number; y: number; w: number; h: number }>;
  addSprite(name: string, pix: Pix): boolean;
}

/** Winkel (Grad) der Richtungen einer Bewegung */
export const angles = (dirs: number): number[] => (dirs === 3 ? [-45, 0, 45] : Array.from({ length: dirs }, (_, i) => i * 45));

export class Figur {
  private made: Partial<Record<MoveName, Move>> | null = null;
  private readonly dolls = new Map<Pose, Puppet>();
  private readonly hurtDolls = new Map<Pose, Puppet>();
  private readonly frames = new Map<string, Frame>();

  /**
   * id = Vorsatz seiner Bilder im Atlas. moves = seine Bewegungen, dress = zieht ihn an.
   * stride = so weit (in Einheiten der Welt) trägt ihn ein ganzer Schrittzyklus: damit rutscht kein Fuß.
   */
  constructor(
    readonly id: string,
    readonly stride: Partial<Record<MoveName, number>>,
    private readonly moves: () => Partial<Record<MoveName, Move>>,
    private readonly dress: (q: Pose) => Puppet,
    /** unter welchem Winkel man auf ihn schaut (Grad, sonst TILT: leicht von oben) – wer hoch fliegt, zeigt den Bauch */
    private readonly tilt: (move: MoveName) => number = () => TILT,
    /** so viele Gesichter hat er: jede Bewegung steht so oft hintereinander in moves (Schemen) */
    readonly faces = 1,
  ) {}

  /** alle Bewegungen, die er kennt */
  get all(): Partial<Record<MoveName, Move>> {
    return (this.made ??= this.moves());
  }
  dirs(move: MoveName): number {
    return this.all[move]!.dirs;
  }
  length(move: MoveName): number {
    return this.all[move]!.poses.length;
  }
  /** ... und mit einem davon */
  span(move: MoveName): number {
    return this.length(move) / this.faces;
  }

  private key(move: MoveName, dir: number, f: number, far: boolean, worn: boolean): string {
    return `${this.id}_${move}_${dir}_${f}${worn ? 'b' : ''}${far ? 'f' : ''}`;
  }

  /** Zeichnet ein Bild der Figur (worn: angeschlagen). */
  sketch(move: MoveName, dir: number, f: number, far: boolean, worn = false): Frame & { pix: Pix } {
    const m = this.all[move]!;
    const q = m.poses[f % m.poses.length];
    const dolls = worn ? this.hurtDolls : this.dolls;
    let doll = dolls.get(q);
    if (!doll) dolls.set(q, (doll = this.dress(worn ? { ...q, worn: 1 } : q)));
    const s = far ? 0.5 : 1;
    const a = angles(m.dirs)[dir];
    const tilt = this.tilt(move);
    const o = doll.draw(a, s, tilt);
    const at = project(doll.muzzle, a, s, tilt);
    const glow = doll.glow.length ? doll.glow.flatMap((q) => {
      const [x, y] = project(q, a, s, tilt);
      return [o.ax + x, o.ay - y];
    }) : undefined;
    return { glow, name: this.key(move, dir, f, far, worn), w: o.pix.w, h: o.pix.h, ax: o.ax, ay: o.ay, mx: o.ax + at[0], my: o.ay - at[1], ppu: SCALE * s, pix: o.pix };
  }

  /**
   * Das Bild für diese Bewegung, Richtung und Phase. Beim ersten Mal wird es gezeichnet und kommt in den Atlas (gut eine
   * halbe Millisekunde): so kostet die Bande beim Start nichts, und wer nie in den Turm geht, bezahlt nicht für sie.
   */
  frame(h: Host, move: MoveName, dir: number, f: number, far: boolean, worn = false): Frame {
    const key = this.key(move, dir, f, far, worn);
    const known = this.frames.get(key);
    if (known && h.rects[key]) return known;
    const { pix, ...frame } = this.sketch(move, dir, f, far, worn);
    h.addSprite(key, pix);
    this.frames.set(key, frame);
    return frame;
  }
}

/** Blutlache, von oben: ein zerlaufener Fleck mit dunklem Rand und einem Rest Glanz. (Beim Speier ist es Galle, beim Blähling ein Brandfleck, beim Irrlicht Wachs.) */
export function poolSprite(h: Host, k: number, ink: readonly Col[] = BLOOD, of = 'lache'): Host['rects'][string] | undefined {
  const name = of + k;
  if (!h.rects[name]) {
    const N = 56;
    const p = new Pix(N, N);
    const edge = (a: number): number => 17 + 4.2 * Math.sin(a * 2 + k * 2.1) + 2.6 * Math.sin(a * 5 + 1.3 + k) + 1.5 * Math.sin(a * 9 + k * 4);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = x + 0.5 - N / 2,
          dy = y + 0.5 - N / 2;
        const r = Math.hypot(dx, dy),
          R = edge(Math.atan2(dy, dx));
        if (r > R) continue;
        const t = R - r;
        let c = ink[t < 1.6 ? 1 : t < 4 ? 2 : 3];
        // der Glanz folgt dem oberen Rand
        if (t > 3 && t < 4.6 && dx + dy < -9 && noise(x >> 1, y >> 1) > 0.25) c = ink[5];
        if (t > 7 && noise(x >> 2, (y >> 2) + 9) > 0.86) c = ink[2];
        p.set(x, y, c);
      }
    }
    // Spritzer ringsum
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + k,
        r = 21 + 6 * noise(i, k);
      p.disc(N / 2 + Math.cos(a) * r, N / 2 + Math.sin(a) * r, 0.7 + 1.4 * noise(i, 4), 0.7 + 1.4 * noise(i, 4), ink[2]);
    }
    h.addSprite(name, p);
  }
  return h.rects[name];
}
