// Die Blutschwinge: Unter dem Dach des Beinhauses hingen sie zu Hunderten, und solange unten gestorben wurde, wurden sie satt. Jetzt ist
// dort nichts mehr zu holen. Sie sind mager geworden, man sieht jede Rippe, nur das Maul ist nicht mitgeschrumpft; ihr Bauch ist ein
// leerer Beutel. Hat eine zugebissen, füllt er sich: Prall und rot fliegt sie weiter, es tropft von ihr herab – und fällt sie dann, platzt sie.
//
// Sie ist die einzige, die man von unten sieht: Sie kreist über dem Spieler, und der hebt den Kopf. Darum hat sie ihren eigenen Blickwinkel
// (die letzte Zeile der Datei), und darum steckt die Mühe in Bauch und Flügeln. Die Flughaut ist wirklich gespannt (Puppet.skin): zwischen
// Fingern, Arm und Flanke, sie bläht sich beim Schlag, und das Licht scheint hindurch.
//
// Die Felder heißen hier: hip = Mitte der Brust, hr = [Gier, Nick (90 = sie liegt flach in der Luft), Schräglage in der Kurve], nr = wohin der
// Kopf sieht – im Raum der Figur, denn den hält sie still, was der Leib auch tut (hm = 1: am Leib, für die Tode);
// lp, lr = linker und rechter Flügel: [Arm (Grad, + = nach dem Rücken hin gehoben), Hand gegen den Arm, wie weit angelegt (0..1)];
// gp = [wie der Flügel angestellt ist, wie er sich bläht (+ = zum Rücken), wie weit er nach hinten gepfeilt ist];
// fl, fr = die Füße am Leib, tl, tr = [Krallen offen (0..1), Neigung, –], wave = Phase von Schwanz und Ohren, wind = Zug daran;
// slide = Maul (0..1), gr = [Ohren zurück (0..1), Zunge (0..1), Bauch (so viel voller, + 1 = satt)], worn = satt; stowed = 1: es hat ihr die Flügel
// abgerissen – der linke liegt bei hl (gedreht: el), der rechte bei hd (er).
import { emi, ramp, type Col } from '../gfx/pix';
import { at, eight, Figur, pose, TAU, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, joint, mix, mul, noise, norm, Puppet, rot, times, turn, type M3, type Spot, type V3 } from './puppe';

/** Räudiges Fell, fast schwarz */
const FUR = ramp('#0b060a', '#190f16', '#2b1b24', '#422b34', '#5f4149', '#7e5b5e');
/** Nackte Haut: Gesicht, Rippen, Arme */
const HIDE = ramp('#180a0d', '#33161a', '#56262a', '#7d3b3a', '#a4584e', '#c67f69');
/** Flughaut von unten, wo das Licht hindurchscheint – und von oben, wo sie Leder ist */
const WEB = ramp('#1f040a', '#43080f', '#6f0f19', '#9c1a22', '#c5302e', '#e0543f');
const LEATHER = ramp('#12050a', '#270a12', '#42121c', '#611d28', '#813038', '#a14a4a');
const VEIN: Col = 0x3a0710;
const EAR = ramp('#1c0b0f', '#3f1a1f', '#6c3033', '#95504c', '#b9756a');
const HORN = ramp('#1b120e', '#473526', '#826849', '#b99c71', '#e2cb9d');
const TOOTH = ramp('#3a2a1c', '#8a7350', '#cbb585', '#f0e2b8', '#fff6da');
const GUM = ramp('#26040a', '#4d0a14', '#7d1420', '#ad2a30', '#d4524a');
export const GORE = ramp('#1a0205', '#380509', '#5e080d', '#8a0f12', '#b51d18', '#de3b28');
/** Der Beutel: leer eine runzlige Falte, voll glänzt er */
const SACK = ramp('#1d0307', '#40060d', '#6b0a13', '#98121a', '#c62722', '#ee5a3c');
const EYE: Col[] = [emi('#ff9a1e'), emi('#fff2a8')];
const MAW: Col = 0x160206;

const DEG = Math.PI / 180;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

// ---------------------------------------------------------------- Fell und Haut

const fur =
  (seed: number, dark = 0) =>
  (s: Spot): void => {
    s.l -= dark;
    const n = noise(Math.floor(s.x * 0.7 + seed * 5 + 40), Math.floor((s.y + s.z * 0.5) * 0.35 + seed * 3 + 40));
    if (n > 0.8) s.l += 0.14;
    else if (n < 0.22) s.l -= 0.12;
  };
/** Die Brust: vorn kahl, Rippe an Rippe */
const ribs = (s: Spot): void => {
  if (s.nz < 0.1) return fur(1)(s);
  s.ramp = HIDE;
  if (Math.abs(s.x) < 0.7) {
    s.l -= 0.2;
    return;
  }
  const u = (((s.y + Math.abs(s.x) * 0.45 + 40) / 2.3) % 1 + 1) % 1;
  if (u < 0.45) s.l += 0.1;
  else s.l -= 0.3;
};

/** Flughaut: Adern laufen vom Gelenk zum Saum und verzweigen sich; unten rot durchleuchtet, oben Leder. k = welches Feld */
const web =
  (k: number, s0: 1 | -1) =>
  (s: Spot): Col | void => {
    const under = s.z !== s0;
    s.ramp = under ? WEB : LEATHER;
    // zu den Knochen hin wird sie dick, dazwischen scheint es hindurch
    const mid = Math.sin(Math.PI * s.y);
    s.l += 0.16 * mid * (under ? 1 : 0.4) + 0.1 * s.x - 0.1;
    const a = 0.5 + 0.16 * Math.sin(s.x * 5 + k * 1.7),
      b = a + (s.x > 0.45 ? (s.x - 0.45) * (k & 1 ? 0.62 : -0.62) : 9);
    const thick = 0.075 - 0.03 * s.x;
    if (Math.abs(s.y - a) < thick || Math.abs(s.y - b) < thick * 0.8) return under ? VEIN : void (s.l -= 0.16);
    // der Saum ist dunkel und trocken
    if (s.x > 0.95) s.l -= 0.22;
    if (noise(Math.floor(s.x * 9 + k * 7), Math.floor(s.y * 7 + 30)) > 0.86) s.l -= 0.12;
  };
/** Löcher und Risse im Saum */
const torn =
  (holes: readonly (readonly [number, number, number])[]) =>
  (u: number, w: number): boolean =>
    holes.every(([a, b, r]) => Math.hypot((u - a) * 1.6, w - b) > r);

// ---------------------------------------------------------------- Die Flügel

/** Winkel in der Fläche des Flügels (0 = nach außen, + = zum Kopf): ausgespannt und angelegt – Oberarm, Unterarm, Finger 3, 4, 5 */
const OPEN = [-26, 34, -4, -40, -78],
  SHUT = [-78, 74, -88, -95, -103];
const UPPER = 8.4,
  FORE = 12.4,
  FINGERS = [20.5, 18.5, 15.5];

function wing(p: Puppet, q: Pose, M: M3, o: V3, s: 1 | -1, ankle: V3): void {
  const [el, hand, fold] = s > 0 ? q.lp : q.lr;
  const [tilt, puff, sweep] = q.gp;
  const Y = turn(M, [0, 1, 0]);
  const go = (from: V3, L: number, th: number, e: number): V3 => {
    const ce = Math.cos(e * DEG),
      se = Math.sin(e * DEG),
      ct = Math.cos(tilt * DEG),
      st = Math.sin(tilt * DEG),
      c = Math.cos((th - sweep) * DEG),
      f = Math.sin((th - sweep) * DEG);
    // nach außen, und quer dazu in der (angestellten) Fläche
    const out = turn(M, [s * ce, 0, -se]),
      up = turn(M, [-s * se, 0, -ce]);
    return add(from, mul(add(mul(out, c), add(mul(Y, f * ct), mul(up, f * st))), L));
  };
  const back = (e: number): V3 => turn(M, [-s * Math.sin(e * DEG), 0, -Math.cos(e * DEG)]);
  const an = OPEN.map((a, i) => lerp(a, SHUT[i], fold));
  const S = at(M, o, [3.9 * s, 4.6, -1.2]);
  const E = go(S, UPPER, an[0], el),
    W = go(E, FORE, an[1], el + hand * 0.35);
  const h = el + hand;
  const T = FINGERS.map((L, i) => go(W, L, an[i + 2], h + (i === 0 ? 0 : i * hand * 0.12)));
  const KN = FINGERS.map((L, i) => add(go(W, L * 0.52, an[i + 2] + (1 - fold) * 5, h), mul(back(h), 0.6)));
  const flank = at(M, o, [2.4 * s, -7, -0.8]);
  const g = s > 0 ? 50 : 51;
  const swell = (k: number): V3 => mul(back(h), puff * k);
  const pane = (a0: V3, a1: V3, b0: V3, b1: V3, k: number, belly: number, cut: number, from: number, to: number, holes: readonly (readonly [number, number, number])[] = []): void =>
    p.skin(a0, a1, b0, b1, swell(belly), cut, WEB, { group: g, tex: web(k, s), clip: holes.length ? torn(holes) : undefined, from, to });
  // zwischen den Fingern: erst bis zum Knöchel, dann bis zum Saum
  pane(W, KN[0], W, KN[1], 1, 0.35, 0, 0, 0.52);
  pane(KN[0], T[0], KN[1], T[1], 1, 0.7, 0.3, 0.52, 1, s > 0 ? [[0.86, 0.6, 0.13]] : []);
  pane(W, KN[1], W, KN[2], 2, 0.4, 0, 0, 0.52);
  pane(KN[1], T[1], KN[2], T[2], 2, 0.8, 0.34, 0.52, 1, s > 0 ? [] : [[0.78, 0.42, 0.12], [1, 0.62, 0.2]]);
  // vom kleinen Finger über den Ellbogen bis zur Flanke
  const mid = mix(T[2], ankle, 0.52),
    hem = mix(mid, E, 0.16);
  pane(W, T[2], E, hem, 3, 1, 0.16, 0, 1, s > 0 ? [[1, 0.35, 0.16]] : []);
  pane(E, hem, flank, ankle, 4, 0.7, 0.14, 0, 1);
  // vorn, von der Schulter zum Handgelenk
  p.skin(E, S, E, W, [0, 0, 0], 0.2, WEB, { group: g, tex: web(5, s) });
  // ---- die Knochen
  const lit = turn(M, [0, 0, 1]);
  const skin = (seed: number) => (c: Spot): void => {
    if (noise(Math.floor(c.t * 9 + seed), seed) > 0.7) c.l -= 0.12;
  };
  p.limb(S, E, 2.3, 1.7, lit, FUR, { group: 52, tex: fur(3 + s) });
  p.limb(E, W, 1.6, 1.25, lit, HIDE, { group: 53, tex: skin(2) });
  p.ball(M, W, [0, 0, 0], [1.7, 1.7, 1.7], HIDE, { group: 53 });
  for (let i = 0; i < 3; i++) {
    p.limb(W, KN[i], 1.05, 0.9, lit, HIDE, { group: 53, tex: skin(4 + i) });
    p.limb(KN[i], T[i], 0.95, 0.5, lit, HIDE, { group: 53, tex: skin(7 + i) });
  }
  // der Daumen: ein Haken
  const a = go(W, 3.4, lerp(78, 60, fold), el),
    b = add(go(a, 3, lerp(20, 100, fold), el), turn(M, [0, 0, 1.4]));
  p.limb(W, a, 1.3, 1, lit, HIDE, { group: 53 });
  p.limb(a, b, 1.05, 0.4, lit, HORN, { group: 54 });
}

// ---------------------------------------------------------------- Leib und Beine

function foot(p: Puppet, q: Pose, M: M3, o: V3, s: 1 | -1): V3 {
  const [open, pitch] = s > 0 ? q.tl : q.tr;
  const hipj = at(M, o, [2.2 * s, -6.4, -0.2]),
    a = at(M, o, s > 0 ? q.fl : q.fr);
  const k = joint(hipj, a, 4.6, 4.8, turn(M, norm([0.7 * s, 0.1, -1])));
  p.limb(hipj, k, 1.7, 1.2, M[2], FUR, { group: 60, tex: fur(6 + s) });
  p.limb(k, a, 1.1, 0.9, M[2], HIDE, { group: 61 });
  const F = times(M, rot(0, pitch, 0));
  for (const i of [-1, 0, 1]) {
    // drei Krallen, zu oder gespreizt
    const m = at(F, a, [i * (0.7 + 1.5 * open), -2.2, 0.6 + 1.3 * open]),
      e = at(F, a, [i * (0.7 + 2.3 * open), -3.6 - 0.6 * open, 0.9 - 0.4 * open + (open > 0.5 ? 0.6 : 0)]);
    p.limb(a, m, 0.85, 0.75, M[2], HIDE, { group: 61 });
    p.limb(m, e, 0.75, 0.35, M[2], HORN, { group: 62 });
  }
  return a;
}

function body(p: Puppet, q: Pose, M: M3, o: V3): void {
  p.ball(M, o, [0, 2.4, 0], [5, 5.6, 4.3], FUR, { group: 1, tex: ribs });
  p.ball(M, o, [0, -4.6, -0.6], [3.3, 4, 3], FUR, { group: 1, tex: fur(2, 0.04) });
  // die Mähne: Zotteln um den Hals, vorn und im Nacken
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.35,
      r = i % 2 ? 1 : 0.8;
    const from = at(M, o, [3.2 * Math.sin(a), 7.4, 2.4 * Math.cos(a)]),
      to = at(M, o, [6.4 * r * Math.sin(a), 5.4 - 2.2 * r, 5.2 * r * Math.cos(a)]);
    p.limb(from, to, 2.2, 0.5, M[2], FUR, { group: 2 + (i & 1), tex: fur(9 + i, -0.05) });
  }
  // der Beutel
  const full = Math.max(0, q.worn + q.gr[2]);
  const sag = q.wind[1] * 0.8;
  if (full > 0.05) {
    // (er hängt: eine Birne, keine Kugel; oben ist die Haut noch dick und dunkel, unten steht das Blut)
    const r = 2.6 + 2.9 * full;
    const drop = (t: Spot, low: number): Col | void => {
      const w = Math.atan2(t.x, t.z);
      const a = w * 1.9 + 0.5 * Math.sin(t.y * 0.8 + low);
      if (Math.abs(a - Math.round(a)) < 0.12 + 0.03 * low && t.f > 0.1) return VEIN;
      if (t.f > 0.84 && t.l > 0.68) t.l = 1;
      else t.l = Math.min(0.78, t.l * 0.86);
      if (!low) t.l -= 0.16;
    };
    p.ball(M, o, [0, -1.4 + sag * 0.4, 2 + 1.2 * full], [r * 0.78, r * 0.9, r * 0.7], SACK, { group: 4, tex: (t) => drop(t, 0) });
    p.ball(M, o, [0, -5 - 1.2 * full + sag, 1.8 + 1.8 * full], [r, r * 0.98, r * 0.92], SACK, { group: 4, tex: (t) => drop(t, 1) });
  } else
    p.ball(M, o, [0, -3.4 + sag, 2], [2.9, 4.4, 1.7], HIDE, {
      group: 4,
      tex: (s) => {
        // leer: Falten
        s.l -= Math.sin(s.y * 2.1 + Math.sin(s.x * 1.3)) > 0.25 ? 0.24 : 0.02;
      },
    });
}

/** Schwanz und die Haut zwischen den Beinen */
function tail(p: Puppet, q: Pose, M: M3, o: V3, L: V3, R: V3): void {
  let a = at(M, o, [0, -8, -1]);
  const root = a;
  let tip = a;
  for (let i = 0; i < 5; i++) {
    const u = i / 4;
    const d = norm(add(turn(M, [0.55 * Math.sin(q.wave * TAU - i * 0.9) * (0.4 + u), -1, -0.25 + 0.2 * u]), mul(q.wind, 0.5 * u)));
    const b = add(a, mul(d, 3));
    p.limb(a, b, 1.1 - 0.17 * i, 0.95 - 0.17 * i, M[2], HIDE, { group: 63 });
    a = b;
    if (i === 2) tip = b;
  }
  for (const [f, s] of [[L, 1], [R, -1]] as const) p.skin(at(M, o, [2 * s, -7, -0.8]), f, root, tip, turn(M, [0, 0, -1.2]), 0.3, WEB, { group: 64, tex: web(6, -s as 1 | -1) });
}

// ---------------------------------------------------------------- Der Kopf

const S = 1.16;
const c = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];

function head(p: Puppet, q: Pose, N: M3, n: V3): void {
  const open = q.slide,
    live = !q.off;
  const o = at(N, n, c(0, 1.2, 1.6));
  p.ball(N, o, c(0, 1.2, -0.6), c(4.9, 4.4, 4.8), FUR, { group: 10, tex: fur(20) });
  // Augenwülste, Schnauze
  for (const s of [1, -1]) p.ball(N, o, c(2.3 * s, 2.2, 2.7), c(2.1, 1.3, 1.8), HIDE, { group: 11, tex: (t) => void (t.l -= 0.05) });
  p.ball(N, o, c(0, -0.4, 3.6), c(3, 2, 2.6), HIDE, { group: 11, tex: (t) => void (Math.abs(t.x) < 0.5 && t.y > 0 ? (t.l -= 0.2) : 0) });
  // der Nasendorn
  p.limb(at(N, o, c(0, 0.9, 5.6)), at(N, o, c(0, 4.9, 6.6)), 1.35, 0.4, N[2], HIDE, { group: 12, tex: (t) => void (t.l += 0.12) });
  for (const s of [1, -1]) p.ball(N, o, c(0.85 * s, 0, 5.8), c(0.6, 0.5, 0.5), [MAW], { group: 13 });
  // die Augen
  for (const s of [1, -1])
    p.ball(N, o, c(2.45 * s, 1.0, 3.6), c(1.35, 1.05, 1.1), live ? [EYE[0]] : [0x2b1012], { group: 14, tex: live ? (t) => EYE[t.x * s < 0.35 && t.y > -0.5 ? 1 : 0] : undefined });
  // Oberkiefer mit den Reißzähnen
  p.ball(N, o, c(0, -1.9, 3.4), c(2.9, 0.9, 2.6), GUM, { group: 15 });
  const fang = (x: number, y: number, z: number, L: number, J: M3, j: V3, up: number): void => {
    const a = at(J, j, c(x, y, z));
    p.limb(a, at(J, j, c(x * 0.96, y + up * L, z + 0.2)), 0.8, 0.3, J[2], TOOTH, { group: 16, tex: (t) => void (t.l += t.t < 0.3 ? -0.3 : 0.05) });
  };
  for (const s of [1, -1]) {
    fang(1.95 * s, -2, 5, 3.4, N, o, -1);
    if (open > 0.5) {
      fang(0.7 * s, -2.1, 5.6, 1.3, N, o, -1);
      fang(2.8 * s, -1.9, 3, 1.8, N, o, -1);
    }
  }
  // der Unterkiefer klappt weit herunter
  const J = times(N, rot(0, 6 + 58 * open, 0)),
    j = at(N, o, c(0, -2.2, 0));
  p.ball(J, j, c(0, -0.9, 2.5), c(2.7, 0.95, 3), HIDE, { group: 17, tex: (t) => (t.ny > 0.45 ? GUM[2] : undefined) });
  for (const s of [1, -1]) {
    if (open > 0.24) fang(1.5 * s, -0.4, 4.8, 2, J, j, 1);
    if (open > 0.5) fang(2.2 * s, -0.4, 2.8, 1.4, J, j, 1);
  }
  if (open > 0.15) {
    p.ball(N, o, c(0, -2.6 - 1.7 * open, 1.8), c(2.6, 1 + 2.4 * open, 1.6), [MAW], {
      group: 18,
      tex: (t) => (live && Math.hypot(t.x / 2.4, t.y / (1 + 2.4 * open)) < 0.5 * open ? GUM[3] : GUM[1]),
    });
  }
  const tongue = q.gr[1];
  if (tongue > 0.05) {
    // sie hängt heraus
    const a = at(J, j, c(0, 0.2, 3)),
      b = at(J, j, c(0.8, 0.5, 6)),
      e = add(b, [0.8 + 1.4 * Math.sin(q.wave * TAU), -4 * tongue, 1.2]);
    p.limb(a, b, 1.1, 1, N[2], GUM, { group: 19, tex: (t) => void (t.l += 0.15) });
    p.limb(b, e, 1, 0.6, N[2], GUM, { group: 19, tex: (t) => void (t.l += 0.15) });
  }
  // die Ohren: groß, dünn, ausgefranst
  const lay = q.gr[0];
  for (const s of [1, -1] as const) {
    const w = 0.7 * Math.sin(q.wave * TAU + s) * (0.3 + 0.7 * lay);
    const root = at(N, o, c(2.4 * s, 4.1, 0.6)),
      out = at(N, o, c(4.9 * s, 1.4, -1.2)),
      tip = add(at(N, o, c((7.4 + 1.2 * lay) * s, 11.6 - 7 * lay, -2.4 - 7 * lay)), mul(N[0], w)),
      deep = at(N, o, c(4.2 * s, 3.4, -2.8));
    const inner = (k: number) => (t: Spot): Col | void => {
      if (t.x > 0.94) t.l -= 0.2;
      if (Math.abs(((t.x * 5 + k) % 1) - 0.5) < 0.16) t.l -= 0.14;
      t.l += 0.06;
    };
    p.skin(root, tip, deep, mix(deep, tip, 0.92), [0, 0, 0], 0, EAR, { group: 20, tex: inner(0) });
    p.skin(deep, mix(deep, tip, 0.92), out, mix(out, tip, 0.8), [0, 0, 0], 0.1, EAR, { group: 20, tex: inner(0.4), clip: s > 0 ? (u, y) => Math.hypot((u - 0.62) * 1.4, y - 1) > 0.26 : undefined });
    p.limb(root, tip, 1.05, 0.45, N[2], FUR, { group: 21, tex: fur(30) });
    p.limb(out, mix(out, tip, 0.8), 0.95, 0.5, N[2], FUR, { group: 21, tex: fur(31) });
  }
}

// ---------------------------------------------------------------- Das Ganze

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = GORE;
  const M = times(rot(q.hr[0], 0, q.hr[2]), rot(0, q.hr[1], 0)),
    o = q.hip;
  const L = foot(p, q, M, o, 1),
    R = foot(p, q, M, o, -1);
  tail(p, q, M, o, L, R);
  body(p, q, M, o);
  for (const s of [1, -1] as const) {
    if (!q.stowed) wing(p, q, M, o, s, s > 0 ? L : R);
    else {
      const A = rot(...(s > 0 ? q.el : q.er)),
        w = s > 0 ? q.hl : q.hd;
      wing(p, q, A, w, s, at(A, w, [3.4 * s, -10, -1]));
    }
  }
  const n = at(M, o, [0, 8.6, 0.6]);
  const N = q.hm ? times(M, rot(...q.nr)) : rot(...q.nr);
  p.limb(at(M, o, [0, 5, 0]), n, 3.2, 3, M[2], FUR, { group: 2, tex: fur(8) });
  head(p, q, N, n);
  p.muzzle = at(N, n, c(0, -2, 6));
  if (q.hurt > 0) p.wounds.push({ at: at(M, o, [1.5, 2, 4]), r: q.hurt });
  if (q.spray > 0) for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      r = 9 * q.spray * (0.35 + noise(i, 31));
    p.drops.push({ at: add(o, [Math.cos(a) * r, 2 + Math.sin(a) * r, 5 + r * 0.5]), size: i % 3 ? 1 : 2 });
  }
  return p;
}

// ---------------------------------------------------------------- Haltungen

/** Mitte der Brust über dem Nullpunkt der Bilder: dort, wo man sie trifft */
const MID = 24;
const REST: Part = { hip: [0, MID, 0], hr: [0, 40, 0], nr: [0, 6, 0], lp: [0, 0, 0], lr: [0, 0, 0], gp: [0, 0, 0], gr: [0, 0, 0], fl: [3.2, -13.4, -1.4], fr: [-3.2, -13.4, -1.4], tl: [0.1, 0, 0], tr: [0.1, 0, 0], wind: [0, 0, 0], slide: 0.12 };
const fly = (...o: Part[]): Pose => pose(REST, ...o);

/** Ein Flügelschlag: 0 = oben, 0,5 = unten. Herunter gespannt und gebläht, herauf angelegt und schlaff. up/down = wie weit */
const beat = (ph: number, up: number, down: number, sweep = 0): Part => {
  const co = Math.cos(ph * TAU),
    si = Math.sin(ph * TAU);
  const el = (up - down) / 2 + ((up + down) / 2) * co;
  const w: V3 = [el, si > 0 ? 20 * si : 30 * si, si > 0 ? 0 : 0.46 * -si];
  return { lp: w, lr: w, gp: [-14 * si, 3.4 * si, sweep] };
};

function moves(): Partial<Record<MoveName, Move>> {
  const si = (ph: number, k = 1): number => Math.sin(ph * k * TAU);
  const bob = (ph: number, k: number): V3 => [0, MID - k * Math.cos(ph * TAU - 0.7), 0];
  /** Auf der Stelle: fast aufrecht, die Füße baumeln */
  const hover = (ph: number, ...o: Part[]): Pose => fly(beat(ph, 58, 34), { hip: bob(ph, 2), hr: [0, 18, 0], nr: [0, 12, 3 * si(ph)], wave: ph }, ...o);
  /** Im Flug: der Leib liegt flach in der Luft. k = wie schnell */
  const dart = (ph: number, k: number, ...o: Part[]): Pose =>
    fly(beat(ph, 52, 40, 6 * k), { hip: bob(ph, 1.6), hr: [0, 34 + 34 * k, 0], nr: [0, 8, 0], gr: [0.25 + 0.4 * k, 0, 0], fl: [3, -13.8, -1.6], fr: [-3, -13.8, -1.6], wave: ph, wind: [0, 0.1, -0.7 * k] }, ...o);
  /** Im Kreis um den Spieler: sie legt sich in die Kurve und sieht zu ihm hinunter. s = 1: er ist links von ihr */
  const circle = (ph: number, s: 1 | -1): Pose => dart(ph, 0.8, { hr: [0, 60, -16 * s], nr: [62 * s, 22, 0], slide: 0.12 + 0.1 * si(ph) });
  /** Beide Flügel gleich: [Arm, Hand, angelegt] */
  const both = (el: number, hand: number, fold: number): Part => ({ lp: [el, hand, fold], lr: [el, hand, fold] });

  // ---- Sie schreit: einmal reißt sie Flügel und Rachen auf, einmal wickelt sie sich ein und fährt dann die Krallen aus
  const gape = (k: number, j = 0): Pose =>
    fly(both(lerp(-30, 8, k) + 4 * j, lerp(-34, 6, k) - 5 * j, lerp(0.55, 0, k)), {
      hip: [0.5 * j, MID + 2 * k, 0], hr: [0, lerp(30, -4, k), 2 * j], nr: [2 * j, lerp(20, -4, k), 0], gp: [-4 * k, 2.4 * k, -30 * k], gr: [0.1 + 0.2 * k, 0.1 * k, 0],
      slide: 0.15 + 0.85 * k, wave: 0.2 * j, tl: [k, 10, 0], tr: [k, 10, 0], fl: [3.4 + k, -13, -0.6], fr: [-3.4 - k, -13, -0.6],
    });
  const unwrap = (k: number, j = 0): Pose =>
    fly(both(lerp(-66, 22, k) + 4 * j, lerp(-72, 8, k), lerp(0.5, 0.04, k)), {
      hip: [0.5 * j, MID + 3 * k, -1.5 * k], hr: [0, lerp(24, -26, k), -2 * j], nr: [0, lerp(26, 8, k), 0], gp: [4 * k, 2 * k, -50 * k], gr: [0.2, 0, 0],
      slide: 0.1 + 0.8 * k, wave: 0.25 * j, tl: [k, -30 * k, 0], tr: [k, -30 * k, 0], fl: [3.4 + 0.8 * k, lerp(-13, -9.4, k), 7.4 * k], fr: [-3.4 - 0.8 * k, lerp(-13, -9.4, k), 7.4 * k],
    });
  // ---- Der Sturz: Kopf voran, die Flügel nach hinten gerissen – oder die Krallen voran wie eine Eule
  const dive = (j: number, k = 0): Pose =>
    fly(both(16 + 8 * j + 14 * k, 6 - 9 * j, 0.34 - 0.3 * k), {
      hip: [0, MID, 2 * k], hr: [0, 58 - 18 * k, 4 * j], nr: [0, 10 - 12 * k, 0], gp: [6, 2.4, 20 - 40 * k], gr: [1, 0, 0], slide: 0.72 + 0.28 * k + 0.05 * j,
      fl: [2.4, -14, -1], fr: [-2.4, -14, -1], wave: 0.5 + 0.2 * j, wind: [0, 0.3, -1.6],
    });
  const swoop = (j: number, k = 0): Pose =>
    fly(both(28 + 8 * j - 8 * k, 8 - 9 * j, 0.14 - 0.1 * k), {
      hip: [0, MID + 1, -2], hr: [0, -34 - 14 * k, 2 * j], nr: [0, 12, 0], gp: [8, 2.6, -46], gr: [0.7, 0, 0], slide: 0.6 + 0.3 * k,
      fl: [3.6 + 1.4 * k, -8.6, 8 + 1.6 * k], fr: [-3.6 - 1.4 * k, -8.6, 8 + 1.6 * k], tl: [1, -40 - 20 * k, 0], tr: [1, -40 - 20 * k, 0], wave: 0.3 + 0.2 * j, wind: [0, 0.6, -1],
    });
  /** ... und wieder abgefangen: alles aufgespannt, der Bauch bremst */
  const brake = fly(both(20, -26, 0), { hip: [0, MID + 1, 0], hr: [0, -8, 0], nr: [0, 20, 0], gp: [20, -3.4, -10], gr: [0.1, 0, 0], slide: 0.4, fl: [3.8, -11.4, 4], fr: [-3.8, -11.4, 4], tl: [0.7, 0, 0], tr: [0.7, 0, 0], wave: 0.7 });
  /** Verfehlt (oder betäubt): die Flügel finden den Takt nicht mehr, der Kopf kreist, die Zunge hängt heraus */
  const reel = (ph: number, ...o: Part[]): Pose => {
    const l = beat(ph, 62, 30),
      r = beat(ph + 0.38, 40, 50);
    return fly({ lp: l.lp, lr: r.lp, gp: [6 * si(ph), 2 * si(ph), 0], hip: [1.6 * si(ph), MID - 1.6 * Math.cos(ph * TAU), 0], hr: [10 * si(ph), 14, 14 * si(ph + 0.2)], nr: [26 * si(ph + 0.1), 14, 28 * Math.cos(ph * TAU)], gr: [0.5, 0.9, 0], slide: 0.42, wave: ph, tl: [0.6, 0, 0], tr: [0.3, 0, 0], fl: [4.4, -12.4, 1.5], fr: [-3, -13.4, -1] }, ...o);
  };
  const hit = (o: Part): Pose => fly(both(30, -14, 0.2), { slide: 0.7, gr: [0.5, 0.2, 0], tl: [0.8, 0, 0], tr: [0.8, 0, 0] }, o);

  // ---- Sterben. Bis zum Boden sind es zwei Mannshöhen: So lange laufen ein paar Bilder im Kreis (Fall.air in bande.ts), der Rest gehört dem Aufschlag.
  // Der Nullpunkt ist hier der Boden, nicht die Schwebehöhe.
  const LOW = 9;
  const dead = (...o: Part[]): Pose => fly({ off: 1, hm: 1, hip: [0, LOW, 0], nr: [0, 10, 0], slide: 0.5, gr: [0.5, 0.7, 0], tl: [0.4, 0, 0], tr: [0.2, 0, 0] }, ...o);
  /** auf dem Rücken: l, r = wie hoch die Flügel noch stehen */
  const back = (y: number, l: V3, r: V3, ...o: Part[]): Pose => dead({ hip: [0, y, 0], hr: [0, -88, 0], nr: [0, -14, 0], lp: l, lr: r, gp: [0, -1.5, 0], fl: [4.4, -9.6, 5], fr: [-4.4, -10.4, 4] }, ...o);
  /** sie kriecht auf den Handgelenken: k = welcher Flügel vorn ist (-1..1) */
  const crawl = (k: number, z: number, ...o: Part[]): Pose =>
    fly({ hm: 1, hip: [1.2 * k, 6.4, z], hr: [-7 * k, 74, 5 * k], nr: [6 * k, -62, 4 * k], lp: [-34 + 10 * k, -6, 0.72 + 0.16 * k], lr: [-34 - 10 * k, -6, 0.72 - 0.16 * k], gp: [0, 0, 0], slide: 0.4, gr: [0.6, 0.3, 0], fl: [4, -11.8, 2], fr: [-3.4, -13, 2], tl: [0.4, 0, 0], tr: [0.4, 0, 0], wave: 0.25 * k }, ...o);
  const rag = (i: number): Part => ({ gp: [0, 2 * Math.sin(i * 1.9), 0], wave: i * 0.17 });

  return {
    // ab und zu sieht sie sich um
    wache: { dirs: 8, poses: [0, 0.25, 0.5, 0.75].map((ph) => hover(ph)).concat([hover(0.1, { nr: [44, 10, 10] }), hover(0.6, { nr: [-44, 10, -10] })]) },
    gehen: { dirs: 8, poses: eight((ph) => dart(ph, 0.25)) },
    rennen: { dirs: 8, poses: eight((ph) => dart(ph, 1)) },
    // um den Spieler herum: Bild 0–7, er ist links von ihr, 8–15 rechts
    seit: { dirs: 8, poses: eight((ph) => circle(ph, 1)).concat(eight((ph) => circle(ph, -1))) },
    // satt davon: steil hinauf, sie leckt sich das Maul
    flucht: { dirs: 8, poses: eight((ph) => fly(beat(ph, 64, 50), { hip: bob(ph, 2.6), hr: [0, 30, 4 * si(ph)], nr: [14 * si(ph), 4, 0], gr: [0.4, 0.5 + 0.4 * si(ph), 0], slide: 0.3, fl: [3.8, -12.6, 1], fr: [-3.8, -12.6, 1], tl: [0.5, 0, 0], tr: [0.5, 0, 0], wave: ph, wind: [0, -1 + 0.8 * si(ph), -0.4] })) },
    // ein Überschlag um die Längsachse, wenn sie kehrtmacht
    wirbel: {
      dirs: 8,
      poses: eight((ph) => {
        const tuck = Math.sin(ph * Math.PI);
        return fly(both(lerp(34, -16, tuck), lerp(10, -20, tuck), 0.62 * tuck), { hip: [0, MID + 4 * tuck, 0], hr: [0, 62, 360 * ph], nr: [0, 14, 200 * (ph < 0.5 ? ph : ph - 1)], gp: [0, 2, 10 * tuck], gr: [0.6, 0, 0], slide: 0.3, wave: ph });
      }),
    },
    taumel: { dirs: 8, poses: eight((ph) => reel(ph)) },
    bereit: { dirs: 3, poses: [hover(0.1), hover(0.6)] },
    zielen: { dirs: 3, poses: [gape(0.2), gape(0.7), gape(1), gape(1.06, 1), gape(1.02, -1)] },
    quer: { dirs: 3, poses: [unwrap(0), unwrap(0.55), unwrap(1), unwrap(1.05, 1), unwrap(1.02, -1)] },
    // anlegen, drei Bilder im Sturz, zubeißen, abfangen
    sturz: { dirs: 8, poses: [dive(0, 0.4), dive(0), dive(1), dive(-1), dive(0, 1), brake] },
    krallen: { dirs: 8, poses: [swoop(0, -0.4), swoop(0), swoop(1), swoop(-1), swoop(0, 1), brake] },
    treffer: {
      dirs: 8,
      poses: [
        hit({ hr: [-30, 0, 34], nr: [-40, -10, 20], lp: [66, 10, 0.1], lr: [-20, -30, 0.5], hurt: 2, spray: 0.7 }),
        hit({ hr: [-14, 10, 18], nr: [-18, 0, 10], lp: [40, 0, 0.1], lr: [10, -20, 0.3], hurt: 2 }),
        hit({ hr: [30, 0, -34], nr: [40, -10, -20], lp: [-20, -30, 0.5], lr: [66, 10, 0.1], hurt: 2, spray: 0.7 }),
        hit({ hr: [14, 10, -18], nr: [18, 0, -10], lp: [10, -20, 0.3], lr: [40, 0, 0.1], hurt: 2 }),
        hit({ hip: [0, MID - 1, -4], hr: [0, 52, 0], nr: [0, 40, 0], lp: [-40, -30, 0.3], lr: [-40, -30, 0.3], hurt: 2.4, spray: 0.7 }),
        hit({ hip: [0, MID, -2], hr: [0, 34, 0], nr: [0, 24, 0], hurt: 2.4 }),
      ],
    },
    // von vorn getroffen: sie kippt auf den Rücken, die Flügel wehen ihr nach, unten schlägt sie auf wie ein nasses Tuch
    todR: {
      dirs: 5,
      poses: [
        dead({ hr: [0, -40, 0], nr: [0, -30, 0], off: 0, slide: 1, ...both(20, -40, 0.1), hurt: 2.6, spray: 0.9, tl: [1, 0, 0], tr: [1, 0, 0] }),
        ...[0, 1, 2, 3].map((i) => back(LOW, [-58 + 9 * si(i / 4), -14 + 12 * si(i / 4 + 0.2), 0.12], [-52 + 9 * si(i / 4 + 0.3), -12 + 12 * si(i / 4 + 0.5), 0.2], { hr: [18 * si(i / 4), -84, 10 * si(i / 4 + 0.25)], wave: i / 4, wind: [0, 1.4, 0], hurt: 2.8 })),
        back(4.6, [-4, -4, 0], [-4, -4, 0], { hurt: 3, spray: 0.8, nr: [0, -30, 0] }),
        back(8.4, [-22, 22, 0], [-26, 20, 0.05], { hurt: 3, spray: 1.1, hr: [6, -84, 4], nr: [0, 10, 0] }),
        back(6, [-14, 6, 0.05], [-18, 10, 0.1], { hurt: 3.2, hr: [8, -88, 5], nr: [10, -10, 0] }),
        back(5, [-10, 4, 0.1], [-30, 18, 0.2], { hurt: 3.2, hr: [8, -89, 4], nr: [18, -16, 0] }),
        back(4.8, [-10, 4, 0.1], [-44, 26, 0.26], { hurt: 3.3, hr: [8, -89, 4], nr: [24, -16, 0], fl: [4.4, -8.6, 6.4] }),
        back(4.8, [-9, 4, 0.1], [-40, 22, 0.24], { hurt: 3.4, hr: [8, -89, 4], nr: [26, -16, 0] }),
        back(4.8, [-9, 4, 0.1], [-46, 30, 0.26], { hurt: 3.4, hr: [8, -89, 4], nr: [26, -16, 0], fl: [4.4, -8.2, 7] }),
        back(4.8, [-8, 3, 0.1], [-24, 12, 0.24], { hurt: 3.5, hr: [8, -89, 4], nr: [30, -14, 0] }),
        back(4.8, [-8, 3, 0.1], [-18, 6, 0.24], { hurt: 3.6, hr: [8, -89, 4], nr: [32, -14, 0] }),
      ],
    },
    // ein Flügel hin: sie dreht sich wie ein Ahornsamen herunter, kriecht unten noch ein Stück auf den Handgelenken – dann nicht mehr
    todK: {
      dirs: 5,
      poses: [
        dead({ off: 0, hr: [30, 20, 40], slide: 1, lp: [70, 20, 0.2], lr: [-10, -20, 0], hurt: 1.6, spray: 0.9 }),
        ...Array.from({ length: 8 }, (_, i) => dead({ off: 0, hip: [0, LOW + 2, 0], hr: [45 * i, 50, 24], nr: [20, -20, 0], lp: [74 + 8 * si(i / 4), 14, 0.44], lr: [6 + 16 * si(i / 4), -10, 0], slide: 0.8, wave: i / 8, wind: [0, 1.2, 0], gp: [0, 3, 0] })),
        dead({ off: 0, hip: [0, 5, 0], hr: [0, 84, 30], nr: [0, -30, 0], lp: [40, 20, 0.2], lr: [-12, -10, 0.1], slide: 0.9, spray: 0.8 }),
        dead({ off: 0, hip: [0, 6.4, 0], hr: [0, 80, 12], nr: [0, -20, 0], lp: [20, 4, 0.4], lr: [-16, -10, 0.3], slide: 0.5 }),
        dead({ off: 0, hip: [0, 5.4, 0], hr: [0, 80, 4], nr: [0, -10, 0], lp: [-6, -10, 0.6], lr: [-14, -10, 0.6], slide: 0.3 }),
        ...[-0.4, -1, -0.6, 0.4, 1, 0.6, -0.4, -1, -0.6, 0.4, 0.8].map((k, i) => crawl(k, 1.1 * i, { hurt: 1.8 })),
        crawl(0.5, 12.4, { hip: [0.6, 5.6, 12.4], nr: [0, -40, 8], slide: 0.7, hurt: 2 }),
        dead({ hip: [0, 4.8, 13], hr: [-4, 84, 4], nr: [10, -14, 14], lp: [-16, 0, 0.5], lr: [-20, -4, 0.36], hurt: 2.2 }),
        dead({ hip: [0, 4.4, 13], hr: [-4, 87, 4], nr: [16, -4, 20], lp: [-8, 4, 0.4], lr: [-14, 2, 0.28], hurt: 2.4 }),
        dead({ hip: [0, 4.3, 13], hr: [-4, 88, 4], nr: [18, -2, 22], lp: [-6, 4, 0.38], lr: [-12, 2, 0.26], hurt: 2.6 }),
      ],
    },
    // sie wickelt sich ein, wie sie unter dem Dach geschlafen hat, fällt Kopf voran – und bleibt mit dem Nasendorn stecken
    todD: {
      dirs: 5,
      poses: Array.from({ length: 22 }, (_, i) => {
        const HEAD = 16.4;
        const w = (k: number): Part => both(-66 * k, -72 * k, 0.5 * k);
        if (i === 0) return dead({ hip: [0, HEAD, 0], hr: [0, 60, 20], ...both(10, -30, 0.3), slide: 0.8, spray: 0.9, hurt: 2 });
        if (i < 5) return dead({ hip: [0, HEAD, 0], hr: [90 * i + 90, 176, 6], nr: [0, 0, 0], ...w(1), slide: 0.1, gr: [0.2, 0, 0], fl: [2.4, -13.6, 0], fr: [-2.4, -13.6, 0], tl: [0.2, 0, 0] });
        // sie steckt und pendelt aus
        const t = i - 5;
        if (t < 9) {
          const a = 15 * Math.exp(-t * 0.34) * Math.cos(t * 1.7);
          return dead({ hip: [-0.26 * a, HEAD - (t === 0 ? 2 : 1.2), 0], hr: [180, 178, a], nr: [0, 0, 0], ...w(1), slide: 0, gr: [0.1, 0, 0], fl: [2.4, -13.6, 0], fr: [-2.4, -13.6, 0], tl: [0.3, 0, 0], spray: t === 1 ? 0.5 : 0 });
        }
        // ein Flügel rutscht auf und dreht sie um ihren Dorn, dann kippt sie auf den Rücken: halb zugedeckt bleibt sie liegen
        const k = Math.min(1, (t - 8) / 5),
          q = k * k,
          yaw = 180 + 74 * Math.sqrt(k),
          far = 14.6 * Math.sin((q * 90) * DEG);
        const y = k < 1 ? Math.max(4.6, (HEAD - 1.2) * Math.cos(q * 88 * DEG)) : [4.6, 5.6, 4.7, 4.6][t - 13];
        return dead({ hip: [far * Math.sin(yaw * DEG), y, far * Math.cos(yaw * DEG)], hr: [yaw, lerp(178, 271, q), 5 * si(k / 2)], nr: [lerp(0, 24, q), lerp(0, -14, q), 0], lp: [lerp(-66, k < 1 ? 16 : [4, -9, -6, -5][t - 13], k), lerp(-72, 6, k), lerp(0.5, 0.1, k)], lr: k < 1 ? [lerp(-66, -58, q), lerp(-72, -52, q), 0.46] : [[-60, -76, -98, -108][t - 13], [-52, -56, -50, -44][t - 13], 0.46], slide: 0.6 * q, gr: [0.3, 0.8 * q, 0], fl: [3, -12.6, 2.4 * q], fr: [-3, -13, 1.2 * q], hurt: 2.2 });
      }),
    },
    // mitten im Sturz erwischt: sie bohrt sich in den Boden, pflügt noch ein Stück und überschlägt sich
    todM: {
      dirs: 5,
      poses: [
        dead({ hr: [0, 96, 10], nr: [0, 20, 0], ...both(40, 10, 0.4), gp: [0, 2, 30], slide: 1, hurt: 2.4, spray: 0.9, off: 0 }),
        dead({ hr: [0, 108, 24], nr: [0, 14, 10], lp: [56, 16, 0.4], lr: [30, 8, 0.5], gp: [0, 2, 24], hurt: 2.4, wind: [0, 0.6, -1.4] }),
        dead({ hr: [0, 108, 34], nr: [0, 14, 14], lp: [64, 8, 0.44], lr: [36, 16, 0.4], gp: [0, 2.6, 24], hurt: 2.4, wave: 0.5, wind: [0, 0.6, -1.4] }),
        dead({ hip: [0, 6.6, 0], hr: [0, 112, 8], nr: [0, -40, 0], ...both(34, 14, 0.24), hurt: 2.6, spray: 0.9 }),
        dead({ hip: [0, 9, 2], hr: [0, 140, 4], nr: [0, -34, 0], ...both(24, 20, 0.12), hurt: 2.6, spray: 1.2, fl: [4, -11, -5], fr: [-4, -12, -4] }),
        dead({ hip: [0, 12, 5], hr: [0, 184, -4], nr: [0, -20, 0], ...both(8, 16, 0.06), hurt: 2.8, fl: [4.4, -11, -5], fr: [-4.4, -11, -6] }),
        dead({ hip: [0, 11, 11], hr: [0, 226, -6], nr: [0, 0, 0], ...both(-14, -10, 0.1), hurt: 2.8, fl: [4.4, -11, -4], fr: [-4.4, -11, -6] }),
        dead({ hip: [0, 6, 16], hr: [0, 262, -4], nr: [0, 6, 0], ...both(-34, -16, 0.1), hurt: 2.8, fl: [4.6, -11, 2], fr: [-4.4, -11, 0], spray: 0.5 }),
        dead({ hip: [0, 5.4, 18], hr: [4, 272, -2], nr: [0, -16, 0], ...both(-14, 6, 0.05), hurt: 3, fl: [4.6, -10, 4], fr: [-4.4, -10.6, 3] }),
        dead({ hip: [0, 5, 18.6], hr: [5, 272, -2], nr: [-14, -14, 0], lp: [-26, 14, 0.12], lr: [-10, 4, 0.08], hurt: 3, fl: [4.6, -9.6, 5], fr: [-4.4, -10.6, 3] }),
        dead({ hip: [0, 4.8, 18.6], hr: [5, 272, -2], nr: [-24, -14, 0], lp: [-18, 8, 0.16], lr: [-8, 3, 0.08], hurt: 3.2, fl: [4.6, -9.6, 5], fr: [-4.4, -10.6, 3] }),
        dead({ hip: [0, 4.8, 18.6], hr: [5, 272, -2], nr: [-28, -14, 0], lp: [-14, 5, 0.18], lr: [-8, 3, 0.08], hurt: 3.2, fl: [4.6, -9.8, 4.6], fr: [-4.4, -10.6, 3] }),
      ],
    },
    // satt erwischt: der Beutel platzt. Was übrig ist, segelt herunter wie ein nasser Lappen
    todS: {
      dirs: 5,
      poses: [
        dead({ off: 0, hr: [0, -10, 0], nr: [0, -20, 0], ...both(40, 20, 0), gr: [0.4, 0.2, 1.7], slide: 1, tl: [1, 0, 0], tr: [1, 0, 0] }),
        dead({ hr: [0, -26, 0], nr: [0, -34, 0], ...both(18, 20, 0), gp: [0, 3, -30], slide: 1, hurt: 6, spray: 1.3 }),
        dead({ hr: [0, 16, 10], nr: [0, 30, 0], ...both(34, 24, 0.1), gp: [0, 3, -16], slide: 0.8, hurt: 6.4, spray: 2 }),
        ...Array.from({ length: 6 }, (_, i) => dead({ hip: [5 * si(i / 6), LOW, 0], hr: [30 * si(i / 6), 74 + 14 * si(i / 6 + 0.25), 34 * si(i / 6)], nr: [0, 40, 10], lp: [44 + 14 * si(i / 6), 16, 0.16], lr: [44 - 14 * si(i / 6), 16, 0.16], hurt: 6, ...rag(i), wind: [0, 1.4, 0], gp: [0, 3, 0] })),
        dead({ hip: [0, 4.4, 0], hr: [8, 86, 6], nr: [0, -20, 0], ...both(10, 16, 0.1), hurt: 6.4, spray: 0.8 }),
        dead({ hip: [0, 5.4, 0], hr: [8, 82, 2], nr: [0, 6, 0], ...both(-8, 14, 0.16), hurt: 6.4 }),
        dead({ hip: [0, 4.2, 0], hr: [9, 88, 2], nr: [14, 0, 8], lp: [-16, 30, 0.3], lr: [16, -12, 0.4], hurt: 6.6 }),
        dead({ hip: [0, 3.8, 0], hr: [9, 89, 2], nr: [20, 0, 14], lp: [-20, 26, 0.34], lr: [20, -30, 0.5], hurt: 6.8 }),
        dead({ hip: [0, 3.6, 0], hr: [9, 90, 2], nr: [22, 0, 16], lp: [-20, 22, 0.36], lr: [20, -34, 0.52], hurt: 7 }),
      ],
    },
    // eine Explosion reißt ihr die Flügel ab: die kreiseln für sich herunter, der Rest plumpst
    todX: {
      dirs: 5,
      poses: Array.from({ length: 13 }, (_, i) => {
        const down = i > 7,
          out = Math.min(1, (i + 1) / 4),
          t = i - 8;
        const y = down ? [4.4, 7, 5, 4.4, 4.4][t] : LOW + 3;
        const whirl = down ? 0 : 90 * i;
        return dead({
          stowed: 1, hip: [0, y, -3], hr: [down ? 40 : 40 + 70 * i, down ? 88 : 60 * i, down ? 20 : 30 * si(i / 5)], nr: [down ? 26 : 0, down ? -10 : 30, 0], hurt: 4.4, spray: i < 3 ? 0.9 + 0.5 * i : t === 0 ? 0.6 : 0,
          hl: [9 + 17 * out, down ? [5, 6, 4.6, 4.2, 4][t] : LOW + 10 * Math.sin(out * 2.4), 5 * out], el: [30 + whirl, down ? [70, 60, 74, 78, 80][t] : 50 + 12 * si(i / 4), down ? 14 : 30],
          hd: [-9 - 15 * out, down ? [6, 4.6, 4.2, 4, 4][t] : LOW + 3 + 8 * Math.sin(out * 2.2), -6 * out], er: [-50 - whirl, down ? [76, 66, 74, 80, 82][t] : 58 - 12 * si(i / 4), down ? -10 : -34],
          lp: down ? [16, 10, 0.12] : [24, 10, 0.1], lr: down ? [12, 14, 0.16] : [30, 6, 0.06], gp: [0, 2, 0],
        });
      }),
    },
  };
}

/** Von wo man sie sieht (Grad über ihr): am Himmel von unten, im Stoß kommt sie auf einen zu, benommen flattert sie auf Augenhöhe, tot liegt sie da */
const VIEW: Partial<Record<MoveName, number>> = { sturz: -5, krallen: -5, taumel: 3, treffer: -8 };
export const BLUTSCHWINGE = new Figur('bs', { rennen: 1, gehen: 1, seit: 1 }, moves, dress, (m) => VIEW[m] ?? (m.startsWith('tod') ? 13 : -17));
