// Der Schütze der Bande im Turm, von Grund auf gezeichnet: Wollmütze, Nachtsichtbrille, rotes Tuch, Feldjacke, Weste mit
// Magazinen und Funkgerät, Rucksack, Knieschützer, Holster und Maschinenpistole. Er ist eine Gliederpuppe (puppe.ts):
// ein Skelett, das in Posen steht, daran Kleidung und Waffe. Aus den Posen entstehen die Bilder – Wache, Gang, Lauf und
// jeder Tod aus acht Richtungen, Zielen und Feuern von vorn und schräg. Gezeichnet wird eines erst, wenn man es braucht.
//
// Jedes Bild gibt es zweimal: in voller Größe für die Nähe und halb so groß für die Ferne, wo es sonst flimmern würde.
// Welches wann zu sehen ist, steht in game/draw/schuetze.ts.
import { emi, Pix, ramp, type Col } from '../gfx/pix';
import { add, cross, joint, mix, mul, noise, norm, project, Puppet, rot, times, turn, type Flame, type M3, type Spot, type V3 } from './puppe';

/** Bildpunkte je Einheit der Welt in voller Größe */
export const SCALE = 64;

// ---------------------------------------------------------------- Farben: in den Schatten kühler, im Licht wärmer
const JACKET = ramp('#12160f', '#1f281a', '#303d24', '#465630', '#62753f', '#849652', '#acb671');
const PANTS = ramp('#16110f', '#271f1b', '#3d3228', '#574836', '#756348', '#988460', '#bba77e');
const VEST = ramp('#08090e', '#10131b', '#1a1f2a', '#282f3d', '#3b4555', '#566274', '#7a8798');
const WOOL = ramp('#101319', '#1b2029', '#2a313d', '#3d4654', '#56606f', '#75808d', '#99a2ab');
const SCARF = ramp('#22060b', '#430b13', '#6d1319', '#9b2022', '#c83a2b', '#e9643f', '#f99a63');
const SKIN = ramp('#3a1c18', '#5e3024', '#8a4c36', '#b5714e', '#d6976c', '#eebc90');
const HAIR = ramp('#180d08', '#2c180d', '#472814', '#683d1e', '#8f5a2c', '#b98045');
const LEATHER = ramp('#0c0908', '#1a1310', '#2b201a', '#423228', '#5e4a3a', '#826a54');
const STEEL = ramp('#0a0c11', '#161a21', '#242a34', '#363e4a', '#4f5965', '#737e8a', '#a7b1ba');
const CANVAS = ramp('#14130c', '#242115', '#383320', '#50492e', '#6d6440', '#8f8557');
const BEDROLL = ramp('#1a1512', '#302821', '#4b4035', '#6a5d4c', '#8b7c66', '#ab9c83');
const BRASS: Col[] = ramp('#4a3010', '#8a6020', '#d09a38', '#f6d77a');
const BLOOD = ramp('#1a0306', '#35060a', '#570a0e', '#7c0e12', '#a31817', '#cf3426');
const LENS = [emi('#0c4a22'), emi('#18a045'), emi('#49f57c'), emi('#d2ffde')];
const LENS_OFF = ramp('#0b1a12', '#14301f', '#3e6a52');
const LASER = [emi('#ff2a20'), emi('#ffb0a0')];
const LED = [emi('#ff3a2a'), emi('#5dff6a')];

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
  /** Finger am Abzug, Mündungsfeuer (0 = keins, sonst Gestalt 1..3), Wunden (Radius), Blut in der Luft */
  fire: number;
  hurt: number;
  spray: number;
  /** 1 = tot: die Brille ist aus */
  off: number;
}

const BASE: Pose = {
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
};
type Part = Partial<Pose>;
const pose = (...p: Part[]): Pose => Object.assign({}, BASE, ...p);

/** Zwischen zwei Haltungen; was sich nicht mischen lässt (die Bezugsräume), kommt von der näheren. */
function between(a: Pose, b: Pose, t: number): Pose {
  const o = { ...(t < 0.5 ? a : b) } as unknown as Record<string, V3 | number>;
  const A = a as unknown as Record<string, V3 | number>,
    B = b as unknown as Record<string, V3 | number>;
  for (const k in A) {
    if (k === 'fm' || k === 'gm' || k === 'hm' || k === 'fire' || k === 'off') continue;
    if ((k === 'gp' || k === 'gr') && a.gm !== b.gm) continue;
    if ((k === 'hl' || k === 'hd') && a.hm !== b.hm) continue;
    if ((k === 'fl' || k === 'fr') && a.fm !== b.fm) continue;
    const x = A[k],
      y = B[k];
    o[k] = typeof x === 'number' ? x + ((y as number) - x) * t : mix(x, y as V3, t);
  }
  return o as unknown as Pose;
}

// ---------------------------------------------------------------- Kleidung

/** Falten im Stoff eines Glieds: Knautschfalten an der Innenseite der Gelenke, eine Naht außen, unten ein Saum */
const cloth =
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

const belt = (s: Spot): Col | void => {
  if (s.nz > 0.82 && Math.abs(s.x) < 1.5) return Math.abs(s.x) < 0.7 ? BRASS[1] : BRASS[s.y > 0 ? 3 : 2];
  // Schlaufen
  if (Math.floor(s.x + 40) % 4 === 0) s.l += 0.16;
};

/** Die Weste: Nähte, Reißverschluss, Gurtband quer */
const vest = (s: Spot): Col | void => {
  if (s.nz > 0.2) {
    if (Math.abs(s.x) < 0.55 && s.y < 5) return VEST[1];
    if (Math.abs(s.x) >= 0.55 && Math.abs(s.x) < 1.3 && s.y < 5) s.l += 0.1;
    if (Math.floor((s.y + 20) / 2.2) % 2 === 0 && Math.abs(s.x) > 1.4) s.l += 0.07;
  } else if (Math.floor((s.y + 20) / 2.4) % 2 === 0) s.l -= 0.08;
};

const pouch = (s: Spot): Col | void => {
  // Lasche oben, Druckknopf darauf, Schatten darunter
  if (s.nz > 0.5) {
    if (s.y > 0.7) s.l += 0.2;
    else if (s.y > -0.2) s.l -= 0.22;
    if (Math.abs(s.x) < 0.55 && s.y > 0.7 && s.y < 1.9) return BRASS[2];
  }
};

const beanie = (s: Spot): void => {
  // Strickmaschen laufen zum Scheitel
  const a = Math.atan2(s.x, s.z);
  if (Math.sin(a * 13) > 0.45) s.l -= 0.12;
};
const cuffKnit = (s: Spot): void => {
  const a = Math.atan2(s.x, s.z);
  s.l += Math.sin(a * 17) > 0.1 ? 0.12 : -0.14;
  if (s.y < -0.7) s.l -= 0.18;
};

const scarf = (s: Spot): void => {
  const a = Math.atan2(s.x, s.z);
  const f = Math.sin(s.y * 2.6 + Math.sin(a * 2 + 0.6) * 1.8 + a);
  if (f > 0.55) s.l -= 0.2;
  else if (f < -0.7) s.l += 0.1;
};

const face = (s: Spot): Col | void => {
  // Nase und Wangen über dem Tuch; davor bleibt es dunkel unter der Brille
  if (s.nz > 0.5 && s.y > 1) s.l -= 0.12;
  if (Math.abs(s.x) > 3.4 && s.y < 0.6 && s.z < 1.4) {
    // Koteletten
    s.ramp = HAIR;
  }
};

const boot = (s: Spot): Col | void => {
  // Schnürung vorn, umgeschlagener Schaft
  if (s.nz > 0.62 && s.t > 0.1 && s.t < 0.8) {
    if (Math.floor(s.y * 0.9) % 2 === 0) return LEATHER[5];
    s.l -= 0.1;
  }
  if (s.t > 0.82) s.l += 0.12;
};

const sole = (s: Spot): Col | void => {
  if (Math.abs(s.nx) > 0.5 || Math.abs(s.nz) > 0.5) return Math.floor(s.z + 40) % 2 ? VEST[0] : VEST[2];
};

/** Zeichnet Skelett, Kleidung und Waffe in dieser Haltung. */
export function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BLOOD;
  const H = rot(...q.hr);
  const hip = q.hip;
  const waist = add(hip, turn(H, [0, 3, 0]));
  const C = times(H, rot(...q.cr));
  const neck = add(waist, turn(C, [0, 16.6, 0.4]));
  const N = times(C, rot(...q.nr));
  const at = (m: M3, o: V3, v: V3): V3 => add(o, turn(m, v));

  // ================================================================ Beine
  for (const s of [1, -1] as const) {
    const left = s > 0;
    const j = at(H, hip, [3.6 * s, -1.6, 0]);
    let a = left ? q.fl : q.fr;
    let T = rot(...(left ? q.tl : q.tr));
    if (q.fm) {
      a = at(H, hip, a);
      T = times(H, T);
    }
    const front = turn(H, norm(left ? q.kl : q.kr));
    const k = joint(j, a, 12.9, 12.6, front);
    // (liegt er, kann das Knie nicht durch den Boden)
    if (k[1] < 2.4) k[1] = 2.4;
    const lf = norm(add(mul(front, 1), mul(turn(H, [s, 0, 0]), 0.12)));
    const g = left ? 10 : 20;
    p.limb(j, k, 4.5, 3.3, lf, PANTS, { tex: thigh(left), group: g });
    // Hosenbein: über dem Stiefel gestaucht
    const cuffAt = mix(k, a, 0.72);
    p.limb(k, cuffAt, 3.1, 2.9, lf, PANTS, { tex: cloth(s * 2.1), group: g });
    p.limb(mix(k, a, 0.64), cuffAt, 3.2, 3.3, lf, PANTS, { group: g });
    // Knieschützer: eine Schale mit zwei Riemen
    const K: M3 = kneeAxes(j, k, a, lf);
    p.ball(K, k, [0, -0.2, 1.9], [2.7, 3, 2], VEST, {
      tex: (o) => {
        if (Math.abs(o.y) < 0.5 && Math.abs(o.x) < 1.7) o.l += 0.18;
        if (Math.abs(o.x) > 2.1) o.l -= 0.15;
      },
    });
    // Stiefel: Schaft, Spann, Kappe, Sohle
    p.limb(add(a, turn(T, [0, 0.2, -0.4])), mix(a, k, 0.36), 2.5, 2.8, turn(T, [0, 0, 1]), LEATHER, { tex: boot, group: g + 1 });
    p.ball(T, a, [0, -1.5, 2.1], [2.5, 2.1, 4.4], LEATHER, { group: g + 1, clip: (_x, y) => y > -1.7, tex: (o) => (o.z > 2.6 ? void (o.l += 0.12) : undefined) });
    p.box(T, a, [0, -3.3, 1.4], [2.5, 0.75, 5], VEST.slice(0, 4), { tex: sole, group: g + 1 });
    // rechts das Holster mit der Pistole, links die Tasche der Feldhose
    const L = kneeAxes(j, k, k, lf, true);
    if (left) p.box(L, mix(j, k, 0.52), [3.9, 0, 0.2], [1, 2.9, 2.5], PANTS, { tex: pocket });
    else {
      p.box(L, mix(j, k, 0.46), [-4.1, 0, 0.3], [1.1, 3.3, 2], LEATHER, { tex: (o) => (o.y > 1.4 && o.y < 2.4 ? BRASS[1] : undefined) });
      p.box(L, mix(j, k, 0.46), [-4.3, 4.1, -0.7], [0.8, 1.7, 1.1], STEEL);
    }
  }

  // ================================================================ Rumpf
  p.ball(H, hip, [0, 0, 0], [6.3, 4.3, 4.5], PANTS, { group: 1 });
  p.ball(C, waist, [0, 4.4, 0], [6.3, 5.4, 4.5], JACKET, { group: 1, tex: jacket });
  // Schoß der Jacke
  p.ball(H, hip, [0, 1.4, 0], [6.9, 4.4, 5], JACKET, { group: 1, clip: (_x, y) => y > -3.4, tex: (o) => (o.y < -2.4 ? void (o.l -= 0.12) : jacket(o)) });
  p.ball(C, waist, [0, 1, 0], [6.9, 1.5, 5.1], LEATHER, { tex: belt, group: 2 });
  p.ball(C, waist, [0, 10.4, 0], [7.8, 6.6, 5], JACKET, { group: 1, tex: jacket });
  p.ball(C, waist, [0, 8.4, 0.1], [7, 6.6, 5.7], VEST, { group: 3, tex: vest, clip: (x, y) => Math.abs(x) < 6.6 && (y < 3.9 || (Math.abs(x) > 2 && Math.abs(x) < 5.2)) });
  // drei Magazintaschen, darunter der Gurt
  for (const x of [-4, 0, 4]) p.box(times(C, rot(x * 4.4, 0, 0)), at(C, waist, [x, 5.2, 5.7 - Math.abs(x) * 0.18]), [0, 0, 0], [1.65, 2.5, 1.15], VEST, { tex: pouch });
  // Funkgerät mit Antenne auf der linken Schulter, Messer am rechten Gurt
  p.box(C, waist, [4.1, 12.2, 4.6], [1.35, 2.1, 1], STEEL, {
    tex: (o) => {
      if (o.nz > 0.5) {
        if (o.y > 0.9 && o.y < 1.7) return o.x > 0 ? LED[1] : STEEL[5];
        if (o.y < 0.4) return Math.floor(o.y * 2 + 20) % 2 ? STEEL[1] : STEEL[3];
      }
    },
  });
  p.limb(at(C, waist, [5, 14, 4]), at(C, waist, [6.4, 21.5, 2.4]), 0.5, 0.45, [0, 0, 1], STEEL, {});
  p.box(times(C, rot(0, 0, 9)), at(C, waist, [-4.3, 11, 5.2]), [0, 0, 0], [0.8, 2.7, 0.6], LEATHER, { tex: (o) => (o.y < -1.3 ? STEEL[5] : o.y < -0.7 ? BRASS[2] : undefined) });
  // Kragen und Tuch
  p.ball(C, waist, [0, 15.4, 0], [4.8, 2, 4.3], JACKET, { group: 1 });
  p.ball(C, waist, [0, 17, 0.7], [4.6, 2.5, 4.7], SCARF, { group: 4, tex: scarf });
  // Rucksack mit Schlafrolle, Feldflasche am Gürtel
  p.ball(C, waist, [0, 9.4, -6], [5, 5.8, 3.4], CANVAS, {
    group: 5,
    tex: (o) => {
      if (o.nz < -0.1) {
        if (Math.abs(Math.abs(o.x) - 2.4) < 0.6) return o.y < -0.4 && o.y > -1.6 ? BRASS[2] : LEATHER[2];
        if (o.y > 0.9 && o.y < 1.7) o.l -= 0.24;
        else if (o.y >= 1.7) o.l += 0.08;
      }
    },
  });
  p.tube(times(C, rot(90, 0, 0)), at(C, waist, [0, 15.4, -5.6]), [0, 0, 0], 2.2, 5.6, BEDROLL, {
    tex: (o) => {
      if (Math.abs(Math.abs(o.z) - 3) < 0.6) return LEATHER[2];
      if (Math.abs(o.nz) > 0.6) return Math.floor(Math.hypot(o.x, o.y) * 1.5) % 2 ? BEDROLL[1] : BEDROLL[4];
    },
  });
  p.ball(H, hip, [5, 0.6, -3.6], [1.8, 2.6, 1.7], CANVAS, { tex: (o) => (o.y > 1.6 ? STEEL[5] : undefined) });

  // ================================================================ Kopf
  p.limb(at(C, waist, [0, 14.5, 0]), at(N, neck, [0, 3, 0.4]), 2.6, 2.6, [0, 0, 1], SKIN, { group: 6 });
  p.ball(N, neck, [0, 5.4, 0.7], [4.3, 5.1, 4.8], SKIN, { group: 6, tex: face });
  // Haar, das hinten unter der Mütze hervorschaut
  p.ball(N, neck, [0, 4, -2.3], [4, 3.9, 3], HAIR, { group: 7, tex: (o) => (Math.sin(o.x * 3.1 + o.y * 0.6) > 0.4 ? void (o.l -= 0.16) : undefined) });
  // das Tuch vor Mund und Nase
  p.ball(N, neck, [0, 2.9, 1.2], [4.5, 3.5, 5.1], SCARF, { group: 4, tex: scarf, clip: (_x, y, z) => y < 1.7 + z * 0.12 });
  // Mütze mit Umschlag
  p.ball(N, neck, [0, 8.2, 0.2], [4.9, 4.7, 5.2], WOOL, { group: 8, tex: beanie, clip: (_x, y) => y > 0.2 });
  p.ball(N, neck, [0, 8, 0.4], [5.3, 1.7, 5.6], WOOL, { group: 9, tex: cuffKnit });
  // Nachtsichtbrille: Halter, zwei Rohre, Linsen
  p.box(N, neck, [0, 6.5, 5.2], [3.5, 1.4, 1], VEST, { group: 12 });
  for (const s of [1, -1]) {
    p.tube(N, neck, [2.05 * s, 6.3, 7], 1.9, 1.7, VEST, {
      group: 13 + s,
      tex: (o) => {
        if (o.nz > 0.7) {
          const r = Math.hypot(o.x, o.y);
          // (ein schmaler Ring, das Glas – und genau ein Glanzpunkt)
          if (r > 1.5) return VEST[1];
          if (q.off > 0.5) return o.x < -0.1 && o.y > 0.2 ? LENS_OFF[2] : LENS_OFF[1];
          return o.x < -0.35 && o.y > 0.35 ? LENS[3] : r < 1.1 ? LENS[2] : LENS[1];
        }
        if (o.z > 0.9) o.l += 0.12;
      },
    });
  }
  // Kopfhörer rechts, Bügelmikrofon vor dem Tuch
  p.ball(N, neck, [-4.6, 5.4, -0.2], [1.2, 2.2, 1.9], VEST, { tex: (o) => (Math.hypot(o.y, o.z) < 0.7 ? STEEL[5] : undefined) });
  p.limb(at(N, neck, [-5, 4.4, 0.6]), at(N, neck, [-2.6, 2, 6]), 0.45, 0.55, [0, 0, 1], STEEL);
  // die Enden des Tuchs, im Nacken geknotet
  p.ball(N, neck, [0, 1.8, -5.2], [1.5, 1.5, 1.2], SCARF, { group: 4 });
  for (const s of [1, -1]) {
    let a = at(N, neck, [s * 0.9, 1.4, -5.4]);
    const side = turn(C, [1, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const w = Math.sin(q.wave * 6.283 - i * 1.15 + (s > 0 ? 0 : 1.5));
      const d = norm(add(add(mul(q.wind, 1), [0, -0.55, 0]), add(mul(side, 0.22 * s + 0.4 * w * Math.min(1, Math.hypot(...q.wind))), [0, 0.35 * w * Math.min(1, Math.hypot(...q.wind)), 0])));
      const b = add(a, mul(d, s > 0 ? 3.3 : 2.7));
      if (b[1] < 1.2) b[1] = 1.2;
      p.limb(a, b, 1.5 - i * 0.12, 1.4 - i * 0.12, side, SCARF, { group: 4, tex: (o) => (w > 0.2 ? void (o.l += 0.1) : void (o.l -= 0.08)) });
      a = b;
    }
  }

  // ================================================================ Waffe und Arme
  const G = q.gm === 0 ? times(C, rot(...q.gr)) : rot(...q.gr);
  const g = q.gm === 2 ? q.gp : at(C, waist, q.gp);
  weapon(p, G, g, q.fire);
  const flame: Flame | null = q.fire ? { at: at(G, g, [0, 2.4, 18.6]), dir: turn(G, [0, 0, 1]), size: 9.6 + (q.fire % 2) * 1.6, shape: q.fire - 1 } : null;
  p.flame = flame;
  p.muzzle = at(G, g, [0, 2.4, 18.6]);

  const free = (v: V3): V3 => (q.hm ? at(C, waist, v) : v);
  for (const s of [1, -1] as const) {
    const left = s > 0;
    const sh = at(C, waist, [7.4 * s, 13.4, 0]);
    const on = at(G, g, left ? [0.4, -0.2, 10.6] : [-0.2, -2.1, -0.4]);
    const h = mix(free(left ? q.hl : q.hd), on, left ? q.al : q.ar);
    if (h[1] < 1.8) h[1] = 1.8;
    const pole = turn(C, norm(left ? q.el : q.er));
    const e = joint(sh, h, 10, 10, pole);
    if (e[1] < 2.4) e[1] = 2.4;
    const gr = left ? 30 : 40;
    p.ball(C, sh, [0, 0, 0], [3.7, 3.5, 3.7], JACKET, { group: gr, tex: (o) => (o.y > 2.2 && Math.abs(o.z) < 1.1 ? void (o.l += 0.16) : undefined) });
    p.limb(sh, e, 3.4, 2.9, turn(C, [0, 0, 1]), JACKET, { group: gr, tex: left ? patch : cloth(1.3) });
    // (die Hand sitzt am Ende eines Arms fester Länge – reicht er nicht, bleibt sie kurz davor)
    const d = Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2]) || 1;
    const hand = d > 10.6 ? add(e, mul([h[0] - e[0], h[1] - e[1], h[2] - e[2]], 10.6 / d)) : h;
    p.limb(e, mix(e, hand, 0.82), 2.9, 2.3, turn(C, [0, 0, 1]), JACKET, { group: gr, tex: cloth(s * 4.4, left ? VEST : null) });
    // Handschuh ohne Finger, links eine Uhr am Handgelenk
    const M = armAxes(e, hand, turn(C, [0, 0, 1]));
    p.ball(M, hand, [0, 0, 0], [2.3, 2.5, 2.3], LEATHER, { group: gr + 1, tex: (o) => (o.y > 1.1 ? void (o.ramp = SKIN) : undefined) });
    if (left) p.ball(M, hand, [0, -3, 0], [2.5, 0.9, 2.5], STEEL, { group: gr + 2, tex: (o) => (o.nz > 0.7 ? LENS[1] : undefined) });
  }

  // ================================================================ Treffer
  const wound = at(C, waist, [-1.6, 9.6, 5]);
  if (q.hurt > 0) {
    p.wounds.push({ at: wound, r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, [2.6, 6.2, 5]), r: q.hurt * 0.55 });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, [1, 10, -6]), r: q.hurt * 0.8 });
  }
  if (q.spray > 0) {
    // Tropfen fliegen vom Einschlag weg, je weiter, desto kleiner
    const k = q.spray;
    for (let i = 0; i < 17; i++) {
      const a = i * 2.399,
        r = 2 + 9 * k * (0.35 + noise(i, 3));
      const v: V3 = [Math.cos(a) * r, Math.sin(a) * r * 0.8 - 5 * k * k, 2 + 5 * noise(i, 7) * k];
      p.drops.push({ at: add(wound, turn(C, v)), size: noise(i, 9) > 0.35 + k * 0.4 ? 2 : 1 });
    }
  }
  return p;
}

const jacket = (s: Spot): Col | void => {
  // Knopfleiste, Brusttaschen, Falten zur Taille
  if (s.nz > 0.55 && Math.abs(s.x) < 0.5) s.l -= 0.2;
  const f = Math.sin(s.x * 0.9 + s.y * 1.25) + Math.sin(s.y * 2.1 - s.x * 0.6);
  if (f > 1.35) s.l -= 0.15;
  else if (f < -1.6) s.l += 0.09;
};

/** Oberschenkel: Falten, rechts die Riemen des Holsters */
function thigh(left: boolean): Tex2 {
  const f = cloth(left ? 0.4 : 2.7);
  return (s) => {
    if (!left && ((s.t > 0.34 && s.t < 0.42) || (s.t > 0.62 && s.t < 0.69))) {
      s.ramp = LEATHER;
      return;
    }
    f(s);
  };
}
type Tex2 = (s: Spot) => void;

const pocket = (s: Spot): Col | void => {
  if (s.nx > 0.5) {
    if (s.y > 1.1) s.l += 0.14;
    else if (s.y > 0.4) s.l -= 0.22;
    if (Math.abs(s.z) < 0.5 && s.y > 1.1 && s.y < 2) return BRASS[1];
  }
};

/** Linker Oberarm: ein Abzeichen – gelber Winkel auf dunklem Grund */
const patch = (s: Spot): Col | void => {
  if (s.nx > 0.45 && s.t > 0.3 && s.t < 0.62) {
    const a = Math.atan2(s.nz, s.nx) * 3.4;
    const u = (s.t - 0.46) * 10;
    if (Math.abs(a) < 2.1) return Math.abs(u + Math.abs(a) * 0.7 - 0.3) < 0.65 ? BRASS[3] : VEST[1];
  }
  cloth(5.2)(s);
};

function kneeAxes(j: V3, k: V3, a: V3, front: V3, thighOnly = false): M3 {
  const y = norm(thighOnly ? [j[0] - k[0], j[1] - k[1], j[2] - k[2]] : [j[0] - a[0], j[1] - a[1], j[2] - a[2]]);
  let x = cross(y, front);
  if (Math.hypot(...x) < 1e-3) x = [1, 0, 0];
  x = norm(x);
  return [x, y, cross(x, y)];
}

function armAxes(e: V3, h: V3, front: V3): M3 {
  const y = norm([h[0] - e[0], h[1] - e[1], h[2] - e[2]]);
  let x = cross(y, front);
  if (Math.hypot(...x) < 1e-3) x = [1, 0, 0];
  x = norm(x);
  return [x, y, cross(x, y)];
}

/** Maschinenpistole: der Lauf zeigt nach +z, der Griff sitzt im Ursprung. */
function weapon(p: Puppet, G: M3, g: V3, fire: number): void {
  const group = 50;
  p.box(G, g, [0, 1.9, 1], [1.35, 1.9, 6.6], STEEL, {
    group,
    tex: (o) => {
      // Auswurffenster und Bolzen rechts, Schlagzahl links
      if (o.nx < -0.5 && o.z > 0 && o.z < 3 && o.y > -0.3) return fire ? BRASS[3] : STEEL[1];
      if (o.nx > 0.5 && Math.abs(o.y) < 0.4 && o.z > -4 && o.z < 0) return STEEL[5];
      if (o.y > 1.1) o.l += 0.12;
    },
  });
  p.tube(G, g, [0, 4.1, 2.6], 0.8, 5.6, STEEL, { group });
  // Handschutz mit Rippen, Lauf, Mündungsbremse
  p.tube(G, g, [0, 1.9, 10.8], 1.85, 3.6, VEST, { group: group + 1, tex: (o) => (Math.floor(o.z + 20) % 2 ? void (o.l -= 0.14) : void (o.l += 0.08)) });
  p.tube(G, g, [0, 2.4, 15], 0.95, 1.6, STEEL, { group });
  p.tube(G, g, [0, 2.4, 17], 2.15, 1.6, STEEL, { group: group + 2, tex: (o) => (o.nz > 0.7 ? (Math.hypot(o.x, o.y) < 1.35 ? 0x040406 : STEEL[o.y > 0 ? 6 : 4]) : Math.abs(o.z) < 0.6 && Math.abs(o.y) < 0.8 ? STEEL[0] : undefined) });
  // Korn im Ring, Kimme
  p.box(G, g, [0, 5, 14], [0.4, 1.5, 0.5], STEEL, { group });
  p.box(G, g, [0, 5.4, -2.4], [0.9, 0.9, 0.7], STEEL, { group });
  // Magazin, nach vorn gebogen
  p.box(times(G, rot(0, -6, 0)), g, [0, -1.8, 4.6], [0.95, 2.4, 1.5], STEEL, { group: group + 3 });
  p.box(times(G, rot(0, -20, 0)), g, [0, -5, 2.7], [0.95, 2.2, 1.45], STEEL, { group: group + 3, tex: (o) => (o.y < -1.4 ? VEST[4] : undefined) });
  // Griff, Schulterstütze
  p.box(times(G, rot(0, 14, 0)), g, [0, -2, -0.7], [1, 2.6, 1.3], VEST, { group: group + 4 });
  for (const y of [2.9, 0.9]) p.limb(add(g, turn(G, [0, y, -5])), add(g, turn(G, [0, y - 0.6, -10.6])), 0.6, 0.6, turn(G, [0, 1, 0]), STEEL, { group });
  p.box(G, g, [0, 0.9, -11], [1, 2.9, 0.8], VEST, { group: group + 5 });
  // Laserzielgerät unter dem Handschutz
  p.box(G, g, [0.1, -0.7, 13.4], [0.8, 0.8, 1.7], VEST, { group: group + 6, tex: (o) => (o.nz > 0.7 ? LASER[Math.abs(o.x) < 0.4 ? 1 : 0] : undefined) });
}

// ---------------------------------------------------------------- Bewegungen

/** Geschlossene, weiche Kurve durch Stützstellen [Phase, Werte …] */
function loop(keys: number[][], ph: number): number[] {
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

const TAU = 6.283;
/** Fußbahnen: Phase, nach vorn, Höhe des Knöchels, Neigung (+ = Spitze nach unten) */
const RUN = [
  [0, 12, 4.8, -14],
  [0.12, 0.5, 4, 0],
  [0.24, -11, 6.4, 34],
  [0.38, -16, 14.5, 74],
  [0.55, -7.5, 18.5, 52],
  [0.72, 7, 15.5, 10],
  [0.88, 15, 9, -16],
];
const WALK = [
  [0, 9.5, 4.6, -16],
  [0.1, 6.4, 4, 0],
  [0.34, -1.2, 4, 0],
  [0.52, -7, 4.6, 12],
  [0.62, -10, 7, 38],
  [0.74, -3.5, 8.4, 26],
  [0.88, 6, 6.8, -6],
];
/** So weit (in Einheiten der Welt) trägt ihn ein ganzer Schrittzyklus: damit rutscht kein Fuß */
export const STRIDE = { rennen: 1.46, gehen: 0.52, seit: 0.66, vor: 0.92 };

const run = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU);
  return pose({
    hip: [0.6 * Math.cos(ph * TAU), 27.3 - 1.7 * c, 0],
    hr: [-12 * s, 13, 3 * Math.cos(ph * TAU)],
    cr: [21 * s, 7 - 2 * c, -2.5 * Math.cos(ph * TAU)],
    nr: [-10 * s, -15, 0],
    fl: [2.9, L[1], L[0]],
    fr: [-2.9, R[1], R[0]],
    tl: [6, L[2], 0],
    tr: [-6, R[2], 0],
    kl: [0.1, 0, 1],
    kr: [-0.1, 0, 1],
    // die Waffe schräg vor der Brust, Mündung nach oben; sie wippt mit jedem Schritt nach
    gp: [-4.4 + 0.8 * s, 5.4 + 0.9 * c, 7.6],
    gr: [60, -30 + 5 * c, 0],
    el: [1, -0.6, -0.4],
    er: [-1, -0.5, -0.9],
    wind: [0.12 * s, 0.35, -1.5],
    wave: ph * 2,
  });
};

const walk = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU);
  return pose({
    hip: [0.9 * Math.sin(ph * TAU + 1.2), 27.6 - 0.75 * c, 0],
    hr: [-7 * s, 3, 3.4 * Math.sin(ph * TAU + 1.2)],
    cr: [11 * s, 2, -4 * Math.sin(ph * TAU + 1.2)],
    nr: [-4 * s, 2, 0],
    fl: [3.2, L[1], L[0]],
    fr: [-3.2, R[1], R[0]],
    tl: [9, L[2], 0],
    tr: [-9, R[2], 0],
    gp: [-3.4 + 0.4 * s, 4.2 + 0.3 * c, 7.6],
    gr: [58, 34 + 2 * c, 0],
    wind: [0.08 * s, -0.25, -0.3],
    wave: ph,
  });
};

/** Schulter an der Waffe, geduckt: so steht, weicht und zielt er im Gefecht. low = 1: die Mündung etwas gesenkt */
const combat = (low: number, o: Part = {}): Pose =>
  pose(
    {
      hip: [-0.6, 25.6, -1],
      hr: [-26, 5, 0],
      cr: [-9, 13, 2],
      nr: [28, -9, 11],
      fl: [4.4, 4, 7],
      fr: [-5.4, 4, -6.6],
      tl: [4, 0, 0],
      tr: [-42, 0, 0],
      kl: [0.35, 0, 1],
      kr: [-0.55, 0, 1],
      gm: 1,
      gp: [-5.6 + low * 0.4, 12.6 - low * 3.2, 8.2],
      gr: [low * 6, low * 15, 0],
      el: [0.5, -1, 0.1],
      er: [-1, -0.45, -0.3],
      wind: [0, 0, -0.2],
    },
    o,
  );

const side = (ph: number): Pose => {
  // nach seiner Linken: ein Fuß greift aus, der andere zieht nach
  const foot = (q: number): [number, number] => {
    q -= Math.floor(q);
    if (q < 0.42) return [4.4 - (8.8 * q) / 0.42, 0];
    const t = (q - 0.42) / 0.58;
    return [-4.4 + 8.8 * (t * t * (3 - 2 * t)), 3.6 * Math.sin(t * Math.PI)];
  };
  const L = foot(ph),
    R = foot(ph + 0.5);
  const c = Math.cos(ph * 2 * TAU);
  return combat(0.75, {
    hip: [0.4 * Math.sin(ph * TAU), 25.4 + 0.8 * c, -0.6],
    hr: [-20, 6, 2.5 * Math.sin(ph * TAU)],
    fl: [5 + L[0], 4 + L[1], 4.4],
    fr: [-5 + R[0], 4 + R[1], -4.4],
    tl: [10, L[1] * 5, 0],
    tr: [-32, R[1] * 5, 0],
    wind: [-0.5, 0, -0.25],
    wave: ph,
  });
};

const advance = (ph: number): Pose => {
  const f = (q: number): number[] => loop(WALK, q);
  const L = f(ph),
    R = f(ph + 0.5);
  const c = Math.cos((ph - 0.05) * 2 * TAU),
    s = Math.sin(ph * TAU + 0.6);
  return combat(0.75, {
    hip: [0.5 * s, 25.2 - 0.9 * c, -0.6],
    hr: [-18 - 5 * s, 7, 0],
    fl: [3.8, L[1], L[0] * 1.05 + 1],
    fr: [-4.4, R[1], R[0] * 1.05 - 1],
    tl: [8, L[2], 0],
    tr: [-24, R[2], 0],
    wind: [0, 0.1, 0.5],
    wave: ph,
  });
};

const guard = (f: number): Pose => {
  // 0–3 er atmet, 4 und 5: er sieht nach links und nach rechts
  const b = [0, 0.55, 1, 0.5, 0.2, 0.2][f];
  const look = f === 4 ? 44 : f === 5 ? -40 : 0;
  return pose({
    hip: [0.8, 28.2 + b * 0.25, 0],
    hr: [-10, 0, 3],
    cr: [2 + look * 0.16, 2 - b * 2.4, -4],
    nr: [6 + look, 3 - b, 0],
    fl: [5, 4, 2.4],
    fr: [-4.6, 4, -1.6],
    gp: [-3.6, 4.4 + b * 0.5, 7.6],
    gr: [58, 38 - b * 1.5, 0],
    wind: [0.12 * b, 0, -0.12],
    wave: b * 0.3,
  });
};

// ---- Treffer: was ihn trifft, reißt ihn herum – rechte Schulter, linke Schulter, Bauch
const RIGHT = combat(0.6, { hip: [0.6, 26, -3.4], hr: [-44, -8, 5], cr: [-26, -12, 8], nr: [34, 14, 14], gp: [-5, 9, 6], gr: [-26, -14, 0], hurt: 2.4, wind: [0.2, 0.5, 0.9], wave: 0.2 });
const LEFT = combat(0.6, { hip: [-0.8, 26, -3.2], hr: [6, -8, -6], cr: [30, -13, -9], nr: [-18, 13, -16], gp: [-4, 7, 8], gr: [42, 12, 0], hurt: 2.4, wind: [-0.4, 0.5, 0.8], wave: 0.6 });
const GUT = combat(0.8, { hip: [0, 24, -4.6], hr: [-14, 14, 0], cr: [-4, 30, 0], nr: [14, 16, 0], gp: [-5, 6, 7], gr: [22, 34, 0], hurt: 2.8, wind: [0, 0.9, 0.5], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
type Key = [number, Pose];
const film = (keys: Key[], times: number[]): Pose[] =>
  times.map((t) => {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
    const [a, p] = keys[i],
      [b, q] = keys[i + 1];
    return between(p, q, Math.max(0, Math.min(1, (t - a) / (b - a))));
  });
const LIMP: Part = { al: 0, ar: 0, gm: 2, off: 1 };

/** Rücklings: die Garbe hebt ihn aus den Stiefeln, er schlägt lang hin */
const BACK: Key[] = [
  [0, pose(RIGHT, { spray: 0.4, hurt: 3, ar: 0.6, hd: [-12, 48, 4] })],
  [1, pose({ hip: [0, 25, -7], hr: [-14, -28, 4], cr: [-6, -22, 4], nr: [0, 26, 8], fl: [4.4, 6, 4], fr: [-4.4, 4, -8], tl: [10, -28, 0], tr: [-22, 8, 0], ...LIMP, gp: [-9, 46, 9], gr: [-30, -48, 30], hl: [15, 53, 5], hd: [-17, 47, -2], hurt: 4, spray: 0.8, wind: [0.2, 0.8, 1.2], wave: 0.1 })],
  [2.4, pose({ hip: [0, 16, -14], hr: [-10, -58, 3], cr: [0, -16, 0], nr: [0, 22, 10], fl: [5, 11, 4], fr: [-4.6, 5, -1], tl: [14, -58, 0], tr: [-20, -26, 0], ...LIMP, gp: [-18, 46, 6], gr: [-80, -20, 100], hl: [16, 46, -14], hd: [-18, 38, -20], hurt: 4.6, spray: 1.3, wind: [0.1, 1.4, 0.6], wave: 0.5 })],
  [3.6, pose({ hip: [0, 5.6, -16], hr: [-10, -86, 0], cr: [0, -4, 0], nr: [0, 12, 0], fl: [6, 15, 5], fr: [-5, 10, 5], tl: [14, -78, 0], tr: [-20, -70, 0], ...LIMP, gp: [-26, 22, 2], gr: [-130, 10, 160], hl: [18, 11, -28], hd: [-19, 8, -30], hurt: 5, wind: [0, 1.2, -0.4], wave: 0.8 })],
  [4.6, pose({ hip: [0, 6.6, -16], hr: [-10, -84, 0], cr: [0, 6, 0], nr: [0, 16, 0], fl: [7, 7, 7], fr: [-7, 5, 4], tl: [24, -80, 0], tr: [-34, -76, 0], ...LIMP, gp: [-31, 5, 2], gr: [-150, 0, 130], hl: [19, 5, -26], hd: [-18, 4, -34], hurt: 5.4, wind: [0.4, 0.1, -0.6], wave: 0.8 })],
  [6, pose({ hip: [0, 5, -16], hr: [-10, -89, 0], cr: [0, -1, 0], nr: [34, 2, 0], fl: [8.4, 3, 8], fr: [-7.4, 4, -2], tl: [40, -82, 0], tr: [-44, -60, 0], kl: [0.7, 0, 0.6], kr: [-0.5, 0, 1], ...LIMP, gp: [-31, 1.6, 2], gr: [-155, 0, 90], hl: [19, 2, -25], hd: [-14, 2, -41], hurt: 6.4, wind: [0.8, -0.2, -0.5], wave: 0.9 })],
];
/** In die Knie: er hält sich den Bauch, sackt zusammen und kippt aufs Gesicht */
const KNEES: Key[] = [
  [0, pose(GUT, { spray: 0.4, al: 0.4, hl: [1, 36, 8], hurt: 3 })],
  [1.2, pose({ hip: [0, 22, -3], hr: [-8, 12, 0], cr: [-4, 34, 2], nr: [8, 20, 0], fl: [4.6, 4, 1], fr: [-4.8, 4, -6], tr: [-24, 20, 0], al: 0, ar: 0.7, gm: 0, gp: [-6, 1, 8], gr: [16, 50, 0], hl: [1.5, 32, 8], hd: [-9, 24, 8], hurt: 4, spray: 1, wind: [0, 0.6, 0.3], wave: 0.3 })],
  [2.6, pose({ hip: [0, 15.4, -3], hr: [-4, 4, 0], cr: [-4, 24, -3], nr: [4, 24, 6], fl: [4.6, 3, -13], fr: [-4.8, 3, -14], tl: [6, 88, 0], tr: [-8, 88, 0], kl: [0.3, -0.5, 1], kr: [-0.3, -0.5, 1], ...LIMP, gp: [-13, 9, 9], gr: [30, 40, 60], hl: [2, 27, 6], hd: [-11, 17, 5], hurt: 5, wind: [0, 0.1, -0.1], wave: 0.5 })],
  [4.4, pose({ hip: [0, 15, -3], hr: [-2, 0, 2], cr: [0, 12, 6], nr: [-6, 34, 10], fl: [4.6, 3, -13], fr: [-4.8, 3, -14], tl: [6, 88, 0], tr: [-8, 88, 0], kl: [0.3, -0.5, 1], kr: [-0.3, -0.5, 1], ...LIMP, gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [8, 20, 5], hd: [-10, 16, 3], hurt: 5.6, wind: [0, 0, -0.1], wave: 0.6 })],
  [5.6, pose({ hip: [0, 13, -1], hr: [0, 40, 2], cr: [0, 22, 4], nr: [-6, 24, 0], fl: [4.8, 3, -15], fr: [-5, 3, -16], tl: [6, 96, 0], tr: [-8, 96, 0], kl: [0.3, -0.5, 1], kr: [-0.3, -0.5, 1], ...LIMP, gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [10, 12, 18], hd: [-11, 12, 20], hurt: 5.6, wind: [0, 0.7, -0.6], wave: 0.7 })],
  [6.6, pose({ hip: [0, 8, 0], hr: [0, 84, 0], cr: [0, 6, 0], nr: [30, -10, 0], fl: [5, 3.4, -20], fr: [-5.4, 3.4, -21], tl: [6, 120, 0], tr: [-10, 120, 0], kl: [0.3, 0, 1], kr: [-0.3, 0, 1], ...LIMP, gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [13, 3, 22], hd: [-13, 3, 32], hurt: 6, wind: [0.2, 0.5, -0.8], wave: 0.8 })],
  [8, pose({ hip: [0, 5.4, 0], hr: [0, 89, 0], cr: [0, 2, 0], nr: [52, -12, 0], fl: [6.4, 3, -24], fr: [-7, 3, -21], tl: [24, 128, 0], tr: [-34, 124, 0], kl: [0.6, 0, 0.8], kr: [-0.9, 0, 0.6], ...LIMP, gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [14, 2, 16], hd: [-10, 2, 41], hurt: 6.4, wind: [0.9, -0.3, 0.3], wave: 0.9 })],
];
/** Herumgerissen: ein Treffer in die Schulter dreht ihn einmal um sich selbst */
const SPIN: Key[] = [
  [0, pose(RIGHT, { spray: 0.5, hurt: 3, ar: 0.5, hd: [-14, 46, -4] })],
  [1.2, pose({ hip: [1, 26, -3], hr: [-96, 4, 10], cr: [-30, 0, 8], nr: [30, 12, 10], fl: [1.5, 4, 5], fr: [-1, 5, -6], tl: [-40, 6, 0], tr: [-90, 24, 0], ...LIMP, gp: [-18, 40, 2], gr: [-120, -10, 40], hl: [13, 46, 12], hd: [-17, 42, -8], hurt: 4, spray: 1.1, kl: [0, 0, 1], kr: [0, 0, 1], wind: [1.2, 0.4, 0.4], wave: 0.2 })],
  [2.4, pose({ hip: [2.6, 22, -5], hr: [-176, 14, 12], cr: [-22, 12, 6], nr: [18, 18, 8], fl: [-2.5, 4, 0], fr: [4.5, 6, -5], tl: [-120, 8, 0], tr: [-170, 30, 0], ...LIMP, gp: [-27, 26, -6], gr: [-200, 20, 90], hl: [-14, 40, -8], hd: [17, 38, -2], hurt: 4.8, kl: [0, 0, 1], kr: [0, 0, 1], wind: [0.9, 0.6, 0.9], wave: 0.5 })],
  [3.8, pose({ hip: [3.6, 13, -7], hr: [-214, 46, 10], cr: [-12, 18, 4], nr: [10, 20, 0], fl: [-1, 4, 5], fr: [9, 5, 1], tl: [-180, 50, 0], tr: [-200, 60, 0], ...LIMP, gp: [-31, 6, -10], gr: [-230, 10, 120], hl: [-15, 20, -19], hd: [16, 18, -22], hurt: 5.4, kl: [0, 0, 1], kr: [0, 0, 1], wind: [0.3, 1, 0.6], wave: 0.8 })],
  [5, pose({ hip: [4, 6.4, -8], hr: [-222, 85, 0], cr: [0, 4, 0], nr: [-34, -8, 0], fl: [16, 4, 9], fr: [21, 7, 4], tl: [-220, 118, 0], tr: [-226, 108, 0], ...LIMP, gp: [-32, 1.6, -11], gr: [-238, 0, 90], hl: [-22, 3, -14], hd: [2, 3, -38], hurt: 6, kl: [0, 0, 1], kr: [0, 0, 1], wind: [0.2, 0.4, 0.8], wave: 0.9 })],
  [6.4, pose({ hip: [4, 5.2, -8], hr: [-222, 89, 0], cr: [0, 1, 0], nr: [-54, -10, 0], fl: [15, 3, 12], fr: [22, 3, 2], tl: [-200, 126, 0], tr: [-250, 122, 0], ...LIMP, gp: [-32, 1.6, -11], gr: [-238, 0, 90], hl: [-21, 2, -9], hd: [5, 2, -39], hurt: 6.4, kl: [0.5, 0, 0.8], kr: [-0.9, 0, 0.5], wind: [0.8, -0.3, 0.5], wave: 0.95 })],
];
/** Von einer Explosion erfasst: er überschlägt sich in der Luft */
const AIR: Part = { fm: 1, hm: 1, al: 0, ar: 0, gm: 2, off: 1 };
const BLAST: Key[] = [
  [0, pose({ hip: [0, 31, -3], hr: [-10, -20, 6], cr: [-6, -24, 0], nr: [0, 24, 0], ...AIR, fl: [5, -20, 12], fr: [-5, -22, 8], tl: [0, 20, 0], tr: [0, 20, 0], hl: [15, 25, 2], hd: [-16, 22, 2], gp: [-12, 46, 10], gr: [-20, -50, 20], hurt: 4, spray: 0.6, wind: [0, 1, 1.2], wave: 0.1 })],
  [1.4, pose({ hip: [0, 41, -9], hr: [-14, -72, 10], cr: [0, -26, 6], nr: [0, 20, 0], ...AIR, fl: [6, -17, 14], fr: [-4, -21, 3], tl: [0, 30, 0], tr: [0, 40, 0], hl: [14, 27, -8], hd: [-17, 22, -8], gp: [-22, 62, 10], gr: [-60, -80, 120], hurt: 5, spray: 1.4, wind: [0.2, -0.4, 1.4], wave: 0.4 })],
  [2.8, pose({ hip: [0, 39, -17], hr: [-20, -150, 14], cr: [0, -10, 0], nr: [0, 6, 0], ...AIR, fl: [6, -19, 11], fr: [-5, -15, 13], tl: [0, 40, 0], tr: [0, 20, 0], hl: [15, 26, 4], hd: [-14, 28, 6], gp: [-31, 54, 8], gr: [-120, -160, 200], hurt: 5.4, wind: [0.2, 0.2, 1], wave: 0.7 })],
  [4.2, pose({ hip: [0, 24, -24], hr: [-24, -222, 8], cr: [0, 14, 0], nr: [0, -12, 0], ...AIR, fl: [5, -20, 6], fr: [-6, -13, 12], tl: [0, 40, 0], tr: [0, 30, 0], hl: [13, 22, 9], hd: [-13, 26, 8], gp: [-37, 26, 6], gr: [-170, -260, 240], hurt: 5.8, wind: [0, 1.4, 0.4], wave: 0.1 })],
  [5.4, pose({ hip: [0, 7.6, -28], hr: [-26, -266, 0], cr: [0, 4, 0], nr: [24, -10, 0], ...AIR, fl: [5.5, -20, -7], fr: [-6.4, -21, -3], tl: [10, 40, 0], tr: [-10, 40, 0], hl: [14, 17, 3], hd: [-13, 27, 3], gp: [-40, 4, 6], gr: [-200, -356, 270], hurt: 6.2, wind: [0, 1.2, 0], wave: 0.3 })],
  [6.8, pose({ hip: [0, 5.4, -28], hr: [-26, -270, 0], cr: [0, 0, 0], nr: [50, -12, 0], ...AIR, fl: [7.4, -23, -1], fr: [-9, -19, 1], tl: [26, 40, 0], tr: [-34, 40, 0], kr: [-0.9, 0, 0.4], hl: [16, 9, 3], hd: [-11, 27, 3], gp: [-40, 1.6, 6], gr: [-206, -360, 270], hurt: 6.6, wind: [0.9, -0.2, 0.2], wave: 0.5 })],
];

export type MoveName = 'wache' | 'gehen' | 'rennen' | 'seit' | 'vor' | 'bereit' | 'zielen' | 'feuer' | 'treffer' | 'todR' | 'todK' | 'todD' | 'todX';
/** Alle Bewegungen: aus welchen Richtungen es sie gibt und ihre Bilder. */
interface Move {
  /** 8 = ringsum, 3 = von vorn und je 45° schräg, 5 = ringsum, die andere Hälfte gespiegelt */
  dirs: 8 | 5 | 3;
  poses: Pose[];
}
const eight = (f: (ph: number) => Pose): Pose[] => Array.from({ length: 8 }, (_, i) => f(i / 8));
const AIMED = combat(0);
const KICK: Part = { hip: [-0.6, 25.8, -1.9], cr: [-10, 7, 2], nr: [30, -8, 7], gp: [-5.5, 13, 6], gr: [-1, -5, 0], wind: [0, 0.3, -0.3], wave: 0.3 };

function moves(): Record<MoveName, Move> {
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(walk) },
    rennen: { dirs: 8, poses: eight(run) },
    seit: { dirs: 3, poses: eight(side) },
    vor: { dirs: 3, poses: eight(advance) },
    // bereit (zweimal: er atmet), dann hebt er die Waffe, zielt – und hält den Atem an
    bereit: { dirs: 3, poses: [combat(0.75), combat(0.75, { cr: [-9, 11.4, 2], gp: [-5.3, 10.7, 8.2], wave: 0.2 })] },
    zielen: { dirs: 3, poses: [between(combat(0.75), AIMED, 0.45), combat(-0.12), AIMED, combat(0, { cr: [-9, 13.8, 2], nr: [30, -13, 10], hip: [-0.6, 25.3, -0.8] })] },
    // drei Gestalten des Feuers, dazwischen der Rückstoß, am Ende sinkt der Lauf
    feuer: { dirs: 3, poses: [combat(0, { ...KICK, fire: 1 }), combat(0, { ...KICK, gp: [-5.2, 13.3, 6.4], fire: 2 }), combat(0, { ...KICK, gr: [1, -7, 0], fire: 3 }), combat(0, { ...KICK, gp: [-5.6, 12.8, 7], gr: [0, -3, 0] }), between(AIMED, combat(0.75), 0.4)] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.5 }), between(RIGHT, combat(0.75), 0.55), pose(LEFT, { spray: 0.5 }), between(LEFT, combat(0.75), 0.55), pose(GUT, { spray: 0.5 }), between(GUT, combat(0.75), 0.5)] },
    todR: { dirs: 5, poses: film(BACK, [0, 0.8, 1.6, 2.4, 3.1, 3.6, 4.6, 5.3, 6]) },
    todK: { dirs: 5, poses: film(KNEES, [0, 0.9, 1.7, 2.6, 3.5, 4.4, 5.2, 5.9, 6.6, 7.2, 8]) },
    todD: { dirs: 5, poses: film(SPIN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    todX: { dirs: 5, poses: film(BLAST, [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.4, 6.1, 6.8]) },
    };
}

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
}
/** Wer Bilder aufnimmt: der Atlas der Grafikkarte */
export interface Host {
  rects: Record<string, { x: number; y: number; w: number; h: number }>;
  addSprite(name: string, pix: Pix): boolean;
}

/** Winkel (Grad) der Richtungen einer Bewegung */
export const angles = (dirs: number): number[] => (dirs === 3 ? [-45, 0, 45] : Array.from({ length: dirs }, (_, i) => i * 45));
export const DIRS: Record<MoveName, 8 | 5 | 3> = { wache: 8, gehen: 8, rennen: 8, seit: 3, vor: 3, bereit: 3, zielen: 3, feuer: 3, treffer: 8, todR: 5, todK: 5, todD: 5, todX: 5 };

let MOVES: Record<MoveName, Move> | null = null;
const dolls = new Map<Pose, Puppet>();
const frames = new Map<string, Frame>();

export const lengthOf = (move: MoveName): number => (MOVES ??= moves())[move].poses.length;

/** Zeichnet ein Bild der Figur. */
export function sketch(move: MoveName, dir: number, f: number, far: boolean): Frame & { pix: Pix } {
  const m = (MOVES ??= moves())[move];
  const q = m.poses[f % m.poses.length];
  let doll = dolls.get(q);
  if (!doll) dolls.set(q, (doll = dress(q)));
  const s = far ? 0.5 : 1;
  const a = angles(m.dirs)[dir];
  const o = doll.draw(a, s);
  const at = project(doll.muzzle, a, s);
  return { name: `sz_${move}_${dir}_${f}${far ? 'f' : ''}`, w: o.pix.w, h: o.pix.h, ax: o.ax, ay: o.ay, mx: o.ax + at[0], my: o.ay - at[1], ppu: SCALE * s, pix: o.pix };
}

/**
 * Das Bild für diese Bewegung, Richtung und Phase. Beim ersten Mal wird es gezeichnet und kommt in den Atlas (gut eine
 * halbe Millisekunde): so kostet der Schütze beim Start nichts, und wer nie in den Turm geht, bezahlt nicht für ihn.
 */
export function frameOf(h: Host, move: MoveName, dir: number, f: number, far: boolean): Frame {
  const key = `sz_${move}_${dir}_${f}${far ? 'f' : ''}`;
  const known = frames.get(key);
  if (known && h.rects[key]) return known;
  const { pix, ...frame } = sketch(move, dir, f, far);
  h.addSprite(key, pix);
  frames.set(key, frame);
  return frame;
}

/** Blutlache, von oben: ein zerlaufener Fleck mit dunklem Rand und einem Rest Glanz. */
export function poolSprite(h: Host, k: number): Host['rects'][string] | undefined {
  const name = 'sz_lache' + k;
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
        let c = BLOOD[t < 1.6 ? 1 : t < 4 ? 2 : 3];
        // der Glanz folgt dem oberen Rand
        if (t > 3 && t < 4.6 && dx + dy < -9 && noise(x >> 1, y >> 1) > 0.25) c = BLOOD[5];
        if (t > 7 && noise(x >> 2, (y >> 2) + 9) > 0.86) c = BLOOD[2];
        p.set(x, y, c);
      }
    }
    // Spritzer ringsum
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + k,
        r = 21 + 6 * noise(i, k);
      p.disc(N / 2 + Math.cos(a) * r, N / 2 + Math.sin(a) * r, 0.7 + 1.4 * noise(i, 4), 0.7 + 1.4 * noise(i, 4), BLOOD[2]);
    }
    h.addSprite(name, p);
  }
  return h.rects[name];
}
