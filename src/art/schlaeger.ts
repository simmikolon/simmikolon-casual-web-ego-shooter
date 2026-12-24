// Der Schläger der Bande im Turm: rote Kapuze über schwarzer Sturmhaube mit aufgemalten Zähnen, Lederweste mit dem Winkel
// der Bande auf dem Rücken, hochgeschobene Ärmel über tätowierten Unterarmen, bandagierte Fäuste, zerrissene Jeans mit
// Kette, Turnschuhe – und ein Baseballschläger voller Nägel. Skelett und Posen: figur.ts; hier stehen Kleidung, Waffe und
// seine Bewegungen: er lungert, schlendert, stürmt heran und schlägt von oben oder quer zu, mit einem Schweif in der Luft.
// Er fällt im Rennen: es reißt ihm die Beine weg, oder er stürzt kopfüber und schlittert weiter.
import { emi, ramp, type Col } from '../gfx/pix';
import {
  at, between, BLAST, BLOOD, bones, BRASS, cloth, eight, Figur, film, kneeAxes, LIMP, loop, pose, RUN, SKIN, SPIN, spray, STEEL, TAU, WALK,
  type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, mix, mul, noise, norm, Puppet, rot, times, turn, type M3, type Spot, type V3 } from './puppe';

const HOOD = ramp('#15060a', '#290a11', '#43121b', '#621c23', '#842a2c', '#a63d37', '#c95d4a');
const DENIM = ramp('#090d1a', '#111a2f', '#1b2946', '#293c61', '#3c557d', '#56749b', '#7f9cba');
const HIDE = ramp('#07070a', '#111117', '#1b1b24', '#2a2a36', '#3c3c49', '#545461', '#767682');
const KNIT = ramp('#09090d', '#14141b', '#20202a', '#30303c', '#474755', '#676777');
const WRAP = ramp('#37332d', '#5b554b', '#878071', '#b1a896', '#d5ccb8', '#f0e9d8');
const RUBBER = ramp('#3a3c46', '#60636d', '#8b8e97', '#b4b7bc', '#d8dad9', '#f3f3ec');
const WOOD = ramp('#28150b', '#472812', '#70431e', '#9b6832', '#c18f4e', '#dfb777', '#f4dca8');
const GOLD: Col[] = ramp('#7a5a14', '#c89420', '#f2c840', '#ffe88a');
const STRIPE = ramp('#4a0e10', '#8a1a18', '#c8302a', '#ee5a44');
const INK = 0x26364c;
const EYE = emi('#f4f4ea');
const SMEAR: Col[] = [0x8a7a66, 0xb8a78a, 0xe0d2b2, 0xfff6de];

/** von hier (innen) bis dort (außen) am Schläger reicht der Schweif */
const EDGE: [number, number] = [11, 27];

const BUILD: Build = { k: 1, hip: [3.5, -1.6, 0], shoulder: [7, 13.4, 0], left: [0, 0, -3.6], right: [0, 0, 0.6], knee: 2.3, hand: 1.8 };

// ---------------------------------------------------------------- Kleidung

/** Die Sturmhaube: Sehschlitz mit glimmenden Augen, darunter ein aufgemaltes Gebiss */
const mask =
  (off: number) =>
  (s: Spot): Col | void => {
    if (s.nz > 0.25) {
      if (s.y > -0.3 && s.y < 2.1 && Math.abs(s.x) < 3.5) {
        // (die Augen ziehen sich zur Nase hin nach unten: er meint es ernst)
        const u = Math.abs(s.x) - 1.8;
        if (Math.abs(u) < 0.85 && Math.abs(s.y - 0.7 - u * 0.5) < 0.62) return off > 0.5 ? KNIT[0] : EYE;
        s.ramp = SKIN;
        s.l -= 0.3;
        return;
      }
      if (s.y > -3.5 && s.y < -1.5 && Math.abs(s.x) < 2.7) {
        if (Math.abs(s.y + 2.5) < 0.4) return KNIT[0];
        return Math.floor((s.x + 20) * 0.95) % 2 ? WRAP[3] : KNIT[1];
      }
    }
    if (Math.floor((s.y + 20) * 1.1) % 2 === 0) s.l -= 0.09;
  };

/** Kapuzenpulli: weiche Falten, unter der Brust die Bauchtasche */
const hoodie = (s: Spot): Col | void => {
  const f = Math.sin(s.x * 0.8 - s.y * 1.1) + Math.sin(s.y * 1.9 + s.x * 0.5);
  if (f > 1.3) s.l -= 0.16;
  else if (f < -1.5) s.l += 0.09;
};
const ribs = (s: Spot): void => {
  s.l += Math.sin(Math.atan2(s.x, s.z) * 19) > 0.1 ? 0.06 : -0.13;
};

/** Die Weste, oben: hinten das Zeichen der Bande – ein doppelter Winkel –, vorn Reißverschluss und Aufnäher */
const waistcoat = (s: Spot): Col | void => {
  if (s.nz < -0.2) {
    const u = s.y + Math.abs(s.x) * 0.8;
    if (Math.abs(s.x) < 4.8 && ((u > 2 && u < 3.9) || (u > -1.6 && u < 0.3))) return GOLD[s.l > 0.55 ? 3 : s.l > 0.3 ? 2 : 1];
    return;
  }
  const x = Math.abs(s.x);
  if (x < 3.4 && s.nz > 0.3) return Math.floor(s.y + 20) % 2 ? STEEL[6] : STEEL[3];
  if (s.x > 4.4 && s.x < 6.4 && s.y > -0.6 && s.y < 1.4) return s.y > 0.4 ? GOLD[2] : STRIPE[2];
};
const skirt = (s: Spot): Col | void => {
  if (s.nz > 0.3 && Math.abs(s.x) < 3.4) return Math.floor(s.y + 20) % 2 ? STEEL[6] : STEEL[3];
  // aufgesetzte Taschen, unten ein Saum
  if (s.nz > 0.2 && s.y > 0.2 && s.y < 1) s.l -= 0.22;
  if (s.y < -2.6) s.l += 0.14;
};

/** Jeans: ausgewaschen auf dem Schenkel, Naht außen, links das Knie zerrissen */
const jeans =
  (seed: number, rip: 0 | 1 | 2) =>
  (s: Spot): Col | void => {
    const f = cloth(seed);
    if (rip) {
      const t = rip === 1 ? 1 - s.t : s.t;
      const w = 0.17 - 0.07 * Math.abs(s.nx) + 0.05 * noise(Math.floor(s.x * 1.2), rip);
      if (s.nz > 0.35 && t < w) {
        // Fäden quer über der Haut
        if (Math.floor(s.y * 0.95) % 3 === 0 && t > 0.04) return DENIM[6];
        s.ramp = SKIN;
        s.l -= 0.06;
        return;
      }
      if (s.nz > 0.3 && t < w + 0.05) return DENIM[5];
    }
    if (s.nz > 0.55 && Math.abs(s.t - 0.45) < 0.34) s.l += 0.12;
    if (Math.abs(s.nx) > 0.93 && Math.abs(s.nz) < 0.3) s.l += 0.16;
    f(s);
  };

/** Turnschuh: Schaft mit Schnürung, roter Streifen an der Seite, Kappe aus Gummi */
const hightop = (s: Spot): Col | void => {
  if (s.nz > 0.6 && s.t > 0.05 && s.t < 0.85) return Math.floor(s.y * 1.05 + 10) % 2 ? RUBBER[5] : STRIPE[1];
  if (Math.abs(s.nx) > 0.55 && s.t > 0.2 && s.t < 0.62) return STRIPE[2];
  if (s.t > 0.84) s.l -= 0.16;
};
const upper = (s: Spot): Col | void => {
  if (s.z > 2.5) {
    s.l += 0.12;
    return;
  }
  if (Math.abs(s.nx) > 0.5) {
    const u = s.z * 0.8 + s.y;
    if (Math.abs(u) < 0.6 || Math.abs(u + 1.9) < 0.5) return STRIPE[2];
  }
  if (s.nz > 0.1 && s.ny > 0.5 && Math.floor(s.z * 1.2 + 10) % 2) return STRIPE[1];
};
const tread = (s: Spot): Col | void => (s.ny < 0.5 && s.y > 0.1 ? STRIPE[2] : RUBBER[s.y > -0.4 ? 4 : 2]);

/** Unterarm: Haut mit Tätowierungen */
const inked = (s: Spot): Col | void => {
  if (s.nx < 0.2 && s.nz < 0.75) {
    const a = Math.atan2(s.nx, s.nz) * 2.2;
    const u = Math.sin(s.y * 1.25 + a * 1.7);
    if (u > 0.55 || Math.abs(s.t - 0.3) < 0.05) return INK;
  }
};
const wound =
  (blood: number) =>
  (s: Spot): Col | void => {
    // schräg gewickelt; an den Knöcheln ist es durchgeblutet
    if (Math.floor(s.y * 0.75 + s.x * 0.35 + 40) % 2 === 0) s.l -= 0.17;
    if (blood && s.y > 0.2 && s.nz > 0.2 && noise(Math.floor(s.x + 9), Math.floor(s.y + 9)) > 0.45) s.ramp = BLOOD;
  };

/** Hängt Kleidung und Schläger an das Skelett in dieser Haltung. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BLOOD;
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck, G, g } = B;
  const windy = Math.min(1, Math.hypot(...q.wind));
  const side = turn(C, [1, 0, 0]);
  /** ein flatterndes Band: hängt, und der Zug hebt es an */
  const ribbon = (a: V3, n: number, l: number, r: number, ph: number, cols: Col[], group: number): void => {
    for (let i = 0; i < n; i++) {
      const w = Math.sin(q.wave * TAU - i * 1.15 + ph);
      const d = norm(add(add(q.wind, [0, -0.62, 0]), add(mul(side, 0.35 * w * windy), [0, 0.35 * w * windy, 0])));
      const b = add(a, mul(d, l));
      if (b[1] < 1) b[1] = 1;
      p.limb(a, b, r - i * 0.1, r - (i + 1) * 0.1, side, cols, { group, tex: (o) => void (o.l += w > 0.2 ? 0.1 : -0.08) });
      a = b;
    }
  };

  // ================================================================ Beine
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    const gr = left ? 10 : 20;
    const cuff = mix(k, a, 0.7);
    p.limb(j, k, 4.3, 3.2, f, DENIM, { tex: jeans(left ? 0.4 : 2.7, left ? 1 : 0), group: gr });
    p.limb(k, cuff, 3.1, 2.8, f, DENIM, { tex: jeans(s * 2.1, left ? 2 : 0), group: gr });
    // umgekrempelter Saum, darunter die Socke
    p.limb(mix(k, a, 0.62), cuff, 3.3, 3.35, f, DENIM, { group: gr + 2, tex: (o) => void (o.l += 0.22) });
    p.limb(cuff, mix(k, a, 0.86), 2.1, 2.1, f, WRAP, { group: gr + 3, tex: ribs });
    if (!left) {
      // rechts ein Tuch ums Knie
      const K = kneeAxes(j, k, a, f);
      p.ball(K, k, [0, 0.2, 0], [3.7, 1.5, 3.8], STRIPE, { group: gr + 4, tex: (o) => (noise(Math.floor(o.x * 0.9 + 9), Math.floor(o.y + 9)) > 0.72 ? WRAP[4] : undefined) });
      p.limb(at(K, k, [-3.2, 0, -1]), at(K, k, [-4.6, -3, -2]), 1, 0.7, f, STRIPE, { group: gr + 4 });
    }
    p.limb(add(a, turn(T, [0, -0.2, -0.4])), add(a, turn(T, [0, 3.6, -0.6])), 2.35, 2.5, turn(T, [0, 0, 1]), RUBBER, { tex: hightop, group: gr + 1 });
    p.ball(T, a, [0, -1.6, 1.9], [2.4, 2.1, 4.4], RUBBER, { group: gr + 1, clip: (_x, y) => y > -1.7, tex: upper });
    p.box(T, a, [0, -3.3, 1.3], [2.5, 0.75, 4.9], RUBBER, { group: gr + 1, tex: tread });
    // Gesäßtasche
    const L = kneeAxes(j, k, k, f, true);
    p.box(L, mix(j, k, 0.02), [0.6 * s, 0, -3.5], [2, 1.9, 0.9], DENIM, { tex: (o) => (o.nz < -0.5 && (Math.abs(o.y - Math.abs(o.x) * 0.5) < 0.4 || o.y > 1.4) ? GOLD[1] : undefined) });
  }
  // das Halstuch in der Tasche
  ribbon(at(H, hip, [-4.4, -0.6, -4.6]), 3, 2.6, 1.4, 0.6, STRIPE, 26);

  // ================================================================ Rumpf
  p.ball(H, hip, [0, 0, 0], [6, 4.3, 4.4], DENIM, { group: 1 });
  p.ball(C, waist, [0, 0, 0], [6.3, 1.4, 4.7], HIDE, { group: 2, tex: (o) => (o.nz > 0.85 && Math.abs(o.x) < 1.4 ? GOLD[o.y > 0 ? 3 : 1] : Math.floor(Math.atan2(o.x, o.z) * 6.4 + 40) % 2 && Math.abs(o.y) < 0.6 ? STEEL[6] : undefined) });
  p.ball(C, waist, [0, 4.6, 0], [6.1, 5.2, 4.5], HOOD, { group: 3, tex: hoodie });
  p.ball(C, waist, [0, 2, 0.1], [6.7, 1.8, 5], HOOD, { group: 3, tex: ribs });
  p.ball(C, waist, [0, 10.4, 0], [7.2, 6.4, 4.9], HOOD, { group: 3, tex: hoodie });
  p.box(C, waist, [0, 5, 4.2], [3.9, 1.7, 1], HOOD, { group: 3, tex: (o) => (Math.abs(o.x) > 3.1 ? HOOD[1] : o.y > 1 ? void (o.l += 0.18) : undefined), clip: (x, y) => Math.abs(x) < 3.2 + (1.7 - y) * 0.35 });
  // die Lederweste, vorn offen
  p.ball(C, waist, [0, 5.4, -0.1], [7.1, 5.8, 5.5], HIDE, { group: 4, tex: skirt, clip: (x, y, z) => y > -3.6 && y < 2.6 && (z < 0.4 || Math.abs(x) > 2.6) });
  p.ball(C, waist, [0, 10.6, -0.1], [7.8, 6.4, 5.8], HIDE, { group: 4, tex: waistcoat, clip: (x, y, z) => y > -3.4 && (z < 0.4 || Math.abs(x) > 2.6) });
  for (const s of [1, -1]) p.ball(C, waist, [4.9 * s, 14.6, -0.2], [2.9, 2.1, 3.8], HIDE, { group: 4 });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) p.ball(C, waist, [s * (3.9 + i * 1.4), 16.1 - i * 0.5, 2.2 - i * 0.4], [0.75, 0.75, 0.75], STEEL, { group: 5, tex: () => STEEL[6] });
  // Kapuzenkragen und Kordeln
  p.ball(C, waist, [0, 16.2, 0], [4.9, 2.3, 4.8], HOOD, { group: 6, tex: hoodie });
  for (const s of [1, -1]) {
    const a = at(C, waist, [1.5 * s, 14.4, 4.6]),
      sw = Math.sin(q.wave * TAU + s) * 0.9 * (0.3 + windy);
    p.limb(a, at(C, waist, [1.7 * s + sw, 8.6 + (s > 0 ? 0 : 1), 5.6]), 0.55, 0.55, [0, 0, 1], WRAP, { group: 7 });
    p.limb(at(C, waist, [1.7 * s + sw, 8.8 + (s > 0 ? 0 : 1), 5.6]), at(C, waist, [1.7 * s + sw, 7.6 + (s > 0 ? 0 : 1), 5.6]), 0.75, 0.75, [0, 0, 1], STEEL, { group: 7 });
  }
  // die Kette an der Hüfte schwingt mit
  {
    const a = at(H, hip, [4.2, 1, 4]),
      b = at(H, hip, [6, 0.6, -3.4]);
    const sag = add(mul(mix([0, -1, 0], q.wind, 0.3), 5.4), mul(side, 2.6 + Math.sin(q.wave * TAU * 2) * 1.2));
    let o = a;
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const e = add(mix(a, b, t), mul(sag, Math.sin(t * Math.PI)));
      if (e[1] < 0.8) e[1] = 0.8;
      p.limb(o, e, 0.6, 0.6, side, STEEL, { group: 8, tex: () => STEEL[i % 2 ? 6 : 4] });
      o = e;
    }
  }

  // ================================================================ Kopf
  p.limb(at(C, waist, [0, 14.5, 0]), at(N, neck, [0, 3, 0.4]), 2.7, 2.7, [0, 0, 1], KNIT, { group: 30 });
  p.ball(N, neck, [0, 5.2, 0.9], [4.1, 5, 4.7], KNIT, { group: 30, tex: mask(q.off) });
  p.ball(N, neck, [0, 4.6, 5.3], [0.9, 1, 0.9], KNIT, { group: 30 });
  // die Kapuze: dunkles Futter, darüber der Stoff mit einem Wulst um die Öffnung
  p.ball(N, neck, [0, 5.5, -0.7], [5.1, 5.6, 2.9], HOOD, { group: 31, tex: () => HOOD[0] });
  const open = (x: number, y: number, z: number): number => (z > 0.4 ? (x / 4.5) ** 2 + ((y + 0.8) / 4.9) ** 2 : 9);
  p.ball(N, neck, [0, 5.7, -0.5], [5.8, 6.1, 6.1], HOOD, {
    group: 32,
    clip: (x, y, z) => open(x, y, z) > 1 && y > -5.6,
    tex: (o) => {
      const e = open(o.x, o.y, o.z);
      if (e < 1.5) {
        o.l += 0.14;
        return;
      }
      // Naht über den Scheitel, Falten im Nacken
      if (Math.abs(o.x) < 0.5 && o.y > 0) o.l -= 0.2;
      if (o.nz < 0 && Math.sin(o.y * 1.7 + Math.abs(o.x) * 0.9) > 0.6) o.l -= 0.16;
    },
  });
  // der Zipfel hängt nach hinten
  p.limb(at(N, neck, [0, 8.6, -3.6]), at(N, neck, [0, 4, -6.6]), 2.8, 1.6, side, HOOD, { group: 32 });

  // ================================================================ Schläger und Arme
  bat(p, G, g);
  p.muzzle = at(G, g, [0, 0, 26]);
  if (q.trail) {
    // der Schweif: dieselbe Bewegung in Zwischenschritten
    for (let i = 0; i <= 10; i++) {
      const o = bones(between(q.trail, q, i / 10), BUILD);
      p.smear.push([at(o.G, o.g, [0, 0, EDGE[0]]), at(o.G, o.g, [0, 0, EDGE[1]])]);
    }
    p.smearCols = SMEAR;
  }
  for (const { s, left, sh, e, hand, M } of B.arms) {
    const gr = left ? 40 : 50;
    const fw = turn(C, [0, 0, 1]);
    p.ball(C, sh, [0, 0, 0], [3.5, 3.4, 3.5], HOOD, { group: gr, tex: hoodie });
    p.limb(sh, e, 3.3, 2.9, fw, HOOD, { group: gr, tex: cloth(left ? 5.2 : 1.3) });
    // hochgeschobener Ärmel, Unterarm, Bandage
    p.limb(e, mix(e, hand, 0.2), 3.1, 3.2, fw, HOOD, { group: gr, tex: cloth(s * 3) });
    p.limb(mix(e, hand, 0.1), mix(e, hand, 0.8), 2.6, 2, fw, SKIN, { group: gr + 1, tex: inked });
    p.limb(mix(e, hand, 0.66), mix(e, hand, 0.94), 2.25, 2.3, fw, WRAP, { group: gr + 2, tex: wound(0) });
    p.ball(M, hand, [0, 0, 0], [2.3, 2.4, 2.3], WRAP, { group: gr + 2, tex: (o) => (o.y > 1.2 ? void (o.ramp = SKIN) : wound(1)(o)) });
    if (left) ribbon(at(M, hand, [0.4, -3, -1.8]), 3, 1.7, 0.85, 2.2, WRAP, gr + 2);
  }

  // ================================================================ Treffer
  const hit = at(C, waist, [-1.4, 9.4, 4.9]);
  if (q.hurt > 0) {
    p.wounds.push({ at: hit, r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, [2.4, 6, 4.8]), r: q.hurt * 0.55 }, { at: at(C, waist, [-1, 11.5, -5.4]), r: q.hurt * 0.6 });
  }
  if (q.spray > 0) spray(p, C, hit, q.spray);
  return p;
}

/** Baseballschläger: der Griff im Ursprung, das dicke Ende nach +z, darin krumme Nägel. */
function bat(p: Puppet, G: M3, g: V3): void {
  const o = (z: number, x = 0, y = 0): V3 => at(G, g, [x, y, z]);
  const up = turn(G, [0, 1, 0]);
  p.ball(G, g, [0, 0, -6], [1.7, 1.7, 1], WOOD, { group: 60 });
  p.limb(o(-5.4), o(4.6), 1.05, 1.1, up, HIDE, { group: 60, tex: (s) => (Math.floor(s.y * 0.8 + s.x * 0.5 + 20) % 3 === 0 ? STRIPE[2] : undefined) });
  const grain = (s: Spot): Col | void => {
    // Maserung, ein eingebranntes Zeichen, vorn altes Blut
    if (Math.sin(s.x * 3.4 + Math.sin(s.y * 0.35) * 1.4) > 0.72) s.l -= 0.13;
    if (s.t > 0.3 && s.t < 0.95 && noise(Math.floor(s.x * 0.8 + 9), Math.floor(s.y * 0.7)) > 0.82) return BLOOD[s.l > 0.5 ? 3 : 2];
  };
  p.limb(o(4.6), o(15), 1.1, 2.1, up, WOOD, { group: 60, tex: (s) => (s.t < 0.08 ? HIDE[4] : (s.l -= 0.04, undefined)) });
  p.limb(o(15), o(25.4), 2.1, 2.45, up, WOOD, { group: 60, tex: grain });
  const nails: [number, number, number][] = [
    [18, 0.3, 4.4],
    [19.6, 2.5, 4],
    [21, 4.6, 4.6],
    [22.6, 1.4, 4.2],
    [23.4, 3.5, 4.5],
    [24.8, 5.5, 4.1],
  ];
  for (const [z, a, l] of nails) {
    const x = Math.cos(a),
      y = Math.sin(a);
    p.limb(o(z, x * 1.6, y * 1.6), o(z + 0.7, x * l, y * l), 0.5, 0.45, up, STEEL, { group: 61, tex: (s) => STEEL[s.t > 0.4 ? 6 : 4] });
  }
}

// ---------------------------------------------------------------- Bewegungen

/** der Schläger liegt auf der rechten Schulter */
const SHOULDERED: Part = { gp: [-7.6, 7.2, 7.4], gr: [-12, -122, 0], al: 0, hm: 1, er: [-1, -0.7, -0.1], el: [1, -0.2, -0.7] };

const lounge = (f: number): Pose => {
  // 0–3: er wippt mit dem Schläger auf der Schulter, 4 und 5: er sieht nach links und nach rechts
  const b = [0, 0.6, 1, 0.45, 0.2, 0.2][f];
  const look = f === 4 ? 46 : f === 5 ? -42 : 0;
  return pose(SHOULDERED, {
    hip: [1.6, 27.6 + b * 0.25, 0],
    hr: [-12, -2, 6],
    cr: [4 + look * 0.14, 8 - b * 2, -9],
    nr: [8 + look, -5 - b * 2, 3],
    fl: [6, 4, 3.4],
    fr: [-3.6, 4, -1.4],
    tl: [24, 0, 0],
    tr: [-26, 0, 0],
    gp: [-7.6, 7.2 + b * 0.7, 7.4],
    gr: [-12, -122 + b * 9, 0],
    // die Linke steckt in der Bauchtasche
    hl: [3.4, 4.4 + b * 0.3, 5],
    wind: [0.1 * b, 0, -0.1],
    wave: b * 0.3,
  });
};

const swagger = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return pose(SHOULDERED, {
    hip: [1.3 * w, 27.2 - 0.9 * c, 0],
    hr: [-9 * s, 1, 5 * w],
    cr: [13 * s, 7, -8 * w],
    nr: [-5 * s, -4, 4 * w],
    fl: [3.8, L[1], L[0]],
    fr: [-3.8, R[1], R[0]],
    tl: [16, L[2], 0],
    tr: [-16, R[2], 0],
    gp: [-7.6, 7.2 + 0.5 * c, 7.4],
    gr: [-12, -122 + 4 * c, 0],
    hl: [9.4, 0.4 + 1.2 * Math.max(0, -s), 1 - 7 * s],
    wind: [0.1 * s, -0.2, -0.35],
    wave: ph,
  });
};

const charge = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return pose({
    hip: [0.6 * w, 26.4 - 1.9 * c, 0],
    hr: [-13 * s, 21, 3 * w],
    cr: [22 * s - 6, 9 - 2 * c, -3 * w],
    nr: [-10 * s + 5, -27, 0],
    fl: [2.9, L[1], L[0] * 1.06],
    fr: [-2.9, R[1], R[0] * 1.06],
    tl: [6, L[2], 0],
    tr: [-6, R[2], 0],
    // der Schläger ist schon erhoben, die Linke rudert
    gp: [-9.6, 14 + 1.1 * c, 3.4 + 1.6 * s],
    gr: [-14, -112 + 8 * c, 12],
    al: 0,
    hm: 1,
    hl: [8.4 - 1.4 * Math.max(0, -s), 5.4 + 3.6 * Math.max(0, -s), 1.5 - 8.5 * s],
    er: [-1, -0.7, 0.1],
    el: [0.7, -0.5, -1],
    wind: [0.1 * s, 0.4, -1.6],
    wave: ph * 2,
  });
};

/** Geduckt, den Schläger mit beiden Händen erhoben: so lauert er vor dem Schlag. */
const lurk = (o: Part = {}): Pose =>
  pose(
    {
      hip: [-0.6, 24.8, -1.4],
      hr: [-24, 9, 0],
      cr: [-14, 17, 3],
      nr: [30, -16, 4],
      fl: [5, 4, 7.4],
      fr: [-6, 4, -6.6],
      tl: [6, 0, 0],
      tr: [-46, 0, 0],
      kl: [0.4, 0, 1],
      kr: [-0.7, 0, 1],
      gp: [-6.4, 14.4, 6.4],
      gr: [-24, -104, 10],
      el: [0.8, -0.7, 0.4],
      er: [-1, -0.6, -0.2],
      wind: [0, 0, -0.2],
    },
    o,
  );
const sway = (i: number): Pose => {
  const s = Math.sin((i / 4) * TAU),
    c = Math.cos((i / 4) * TAU * 2);
  return lurk({ hip: [-0.6 + 1.3 * s, 24.8 + 0.7 * c, -1.4], cr: [-14 + 4 * s, 17 + c, 3 - 3 * s], gp: [-6.4, 14.4 + 0.6 * c, 6.4], gr: [-24 - 5 * s, -104 + 7 * c, 10 + 5 * s], wave: i / 4, wind: [-0.25 * s, 0, -0.2] });
};

// ---- Schlag von oben: der ganze Körper spannt sich nach hinten und klappt dann nach vorn
const RAISED = lurk({ hip: [-0.4, 26.6, -3], hr: [-20, -7, 0], cr: [-12, -17, 6], nr: [22, 14, 0], fl: [4.6, 6, 10], tl: [4, -20, 0], fr: [-5.4, 4, -8], gp: [-3.4, 27, -0.6], gr: [-48, -192, 0], el: [0.9, 0.5, 0.6], er: [-1, 0.5, 0.3], wind: [0, 0.3, 0.6], wave: 0.2 });
const TOP = lurk({ hip: [-0.2, 27, -1], hr: [-12, 4, 0], cr: [-6, 0, 2], nr: [12, 4, 0], fl: [4.4, 5, 12], tl: [2, -14, 0], gp: [-5, 22.4, 6.4], gr: [-62, -66, 0], el: [0.9, -0.1, 0.6], er: [-1, -0.1, 0.4], wind: [0, 0.8, -0.8], wave: 0.5 });
const DOWN = lurk({ hip: [0.4, 22.4, 4], hr: [6, 27, 0], cr: [12, 34, -4], nr: [-10, -30, 0], fl: [4.8, 4, 13.6], tl: [2, 0, 0], fr: [-5, 5.6, -9], tr: [-20, 34, 0], gp: [0.4, 7.4, 11.6], gr: [36, 12, 0], el: [0.9, -0.4, -0.2], er: [-1, -0.2, 0.1], wind: [0, 1, -1], wave: 0.8 });
const LOW = lurk({ hip: [0.6, 21.6, 4.4], hr: [10, 30, 0], cr: [16, 36, -5], nr: [-14, -32, 0], fl: [4.8, 4, 13.6], tl: [2, 0, 0], fr: [-5, 5.6, -9], tr: [-20, 34, 0], gp: [2.6, 3.8, 9.6], gr: [58, 36, 0], el: [0.9, -0.4, -0.2], er: [-1, -0.2, 0.1], wind: [0, 0.5, -0.4], wave: 0.95 });

// ---- Schlag quer: er dreht sich auf und reißt den Schläger einmal vor sich herum
const COILED = lurk({ hip: [-1.2, 25, -2.6], hr: [-40, 5, 0], cr: [-42, 7, 6], nr: [66, -8, 0], fl: [5.4, 5, 9], tl: [0, -8, 0], gp: [-7, 11.6, 4], gr: [-118, -14, 0], gm: 0, el: [0.4, -0.8, 0.8], er: [-1, 0.2, -0.6], wind: [0.7, 0.1, 0.3], wave: 0.2 });
const MID = lurk({ hip: [0.4, 24, 1.6], hr: [-6, 11, 0], cr: [2, 13, 0], nr: [6, -14, 0], fl: [5.6, 4, 11.6], fr: [-5.4, 4.6, -8], tr: [-30, 14, 0], gp: [-3, 9.6, 11], gr: [-34, 2, 0], el: [0.6, -0.7, 0.2], er: [-1, -0.1, 0], wind: [-1, 0.3, -0.4], wave: 0.5 });
const ACROSS = lurk({ hip: [1.4, 23.6, 2.6], hr: [26, 13, 0], cr: [34, 15, -5], nr: [-46, -16, 0], fl: [5.8, 4, 11.6], fr: [-4.6, 5.4, -9], tr: [6, 30, 0], gp: [3, 9.4, 9.6], gr: [52, 0, 0], el: [0.8, -0.4, -0.6], er: [-1, 0, 0.4], wind: [-1.2, 0.3, 0], wave: 0.8 });
const WRAPPED = lurk({ hip: [1.6, 23.8, 2.2], hr: [30, 11, 0], cr: [42, 12, -7], nr: [-56, -12, 0], fl: [5.8, 4, 11.6], fr: [-4.6, 5.4, -9], tr: [6, 30, 0], gp: [4.6, 11.4, 7], gr: [92, -20, 0], el: [0.9, -0.2, -0.6], er: [-1, 0.2, 0.6], wind: [-0.4, 0.1, 0.1], wave: 0.95 });

// ---- Treffer: rechte Schulter, linke Schulter, Bauch
const RIGHT = lurk({ hip: [0.6, 25.6, -3.6], hr: [-46, -8, 5], cr: [-28, -12, 8], nr: [36, 14, 14], gp: [-9, 12, -1], gr: [-60, -80, 0], al: 0, hm: 1, hl: [12, 15, 7], hurt: 2.4, wind: [0.2, 0.5, 0.9], wave: 0.2 });
const LEFT = lurk({ hip: [-0.8, 25.6, -3.4], hr: [8, -8, -6], cr: [32, -13, -9], nr: [-20, 13, -16], gp: [-8.4, 9, 8.4], gr: [6, -66, 0], al: 0, hm: 1, hl: [12, 13, -7], hurt: 2.4, wind: [-0.4, 0.5, 0.8], wave: 0.6 });
const GUT = lurk({ hip: [0, 23.6, -4.8], hr: [-12, 16, 0], cr: [-4, 32, 0], nr: [12, 18, 0], gp: [-10, 5, 6], gr: [-16, 18, 0], al: 0, hm: 1, hl: [0.6, 5.6, 6.4], el: [1, 0, -0.2], hurt: 2.8, wind: [0, 0.9, 0.5], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
/** Von den Beinen geholt: vorn stoppt ihn die Garbe, die Füße laufen weiter – er steht waagrecht in der Luft und kracht auf den Rücken */
const SWEPT: Key[] = [
  [0, pose({ hip: [0, 26.4, 1], hr: [-8, -14, 3], cr: [-4, -14, 4], nr: [0, 26, 6], fl: [4, 9, 16], fr: [-4, 4.6, -5], tl: [6, -34, 0], tr: [-10, 14, 0], ...LIMP, off: 0, ar: 0.7, gp: [-13, 45, 5], gr: [-40, -100, 0], hl: [13, 44, 13], hd: [-13, 44, 6], hurt: 3, spray: 0.5, wind: [0, 0.5, 1.2], wave: 0.1 })],
  [1.2, pose({ hip: [0, 25, 3], hr: [-6, -56, 5], cr: [0, -20, 4], nr: [0, 30, 6], fl: [5, 25, 24], fr: [-4.6, 17, 21], tl: [8, -76, 0], tr: [-10, -60, 0], ...LIMP, gp: [-18, 60, -2], gr: [-90, -170, 40], hl: [17, 46, 6], hd: [-17, 50, 0], hurt: 4, spray: 1, wind: [0, 1, 1], wave: 0.4 })],
  [2.3, pose({ hip: [0, 20, 0], hr: [-6, -98, 4], cr: [0, -14, 0], nr: [0, 14, 4], fl: [5, 36, 17], fr: [-5, 30, 21], tl: [8, -112, 0], tr: [-10, -100, 0], ...LIMP, gp: [-23, 50, -14], gr: [-140, -260, 80], hl: [18, 28, -10], hd: [-18, 32, -16], hurt: 4.6, spray: 1.4, wind: [0, 1.5, 0.4], wave: 0.7 })],
  [3.3, pose({ hip: [0, 6.6, -4], hr: [-6, -91, 0], cr: [0, 2, 0], nr: [0, 20, 0], fl: [6, 26, 13], fr: [-6, 20, 15], tl: [14, -96, 0], tr: [-16, -88, 0], ...LIMP, gp: [-27, 18, -24], gr: [-180, -330, 90], hl: [20, 9, -20], hd: [-20, 9, -22], hurt: 5, wind: [0, 1.3, 0], wave: 0.9 })],
  [4.3, pose({ hip: [0, 7.6, -4], hr: [-6, -86, 0], cr: [0, 7, 0], nr: [0, 24, 0], fl: [7, 8, 19], fr: [-7, 5, 17], tl: [22, -80, 0], tr: [-26, -76, 0], ...LIMP, gp: [-30, 5, -28], gr: [-200, -350, 90], hl: [21, 8, -16], hd: [-21, 6, -24], hurt: 5.6, wind: [0.3, 0.4, -0.3], wave: 1 })],
  [5.8, pose({ hip: [0, 5, -4], hr: [-6, -89, 0], cr: [0, -1, 0], nr: [-42, 2, 0], fl: [9.6, 3, 19], fr: [-6.4, 9.6, 5], tl: [48, -80, 0], tr: [-20, -30, 0], kl: [0.8, 0, 0.5], kr: [-0.3, 0, 1], ...LIMP, gp: [-31, 2.4, -29], gr: [-204, -360, 90], hl: [21, 2, -14], hd: [-16, 2, -32], hurt: 6.4, wind: [0.8, -0.2, -0.4], wave: 1 })],
];
/** Im Rennen erwischt: kopfüber nach vorn, die Beine schlagen über, dann schlittert er auf dem Bauch aus */
const DIVE: Key[] = [
  [0, pose({ hip: [0, 25, 2], hr: [-10, 30, 6], cr: [-8, 20, 4], nr: [6, 10, 0], fl: [3, 5, 8], fr: [-3, 13, -14], tl: [4, 14, 0], tr: [-6, 70, 0], ...LIMP, off: 0, ar: 0.6, gp: [-12, 42, 14], gr: [-10, -50, 0], hl: [13, 40, 6], hd: [-12, 42, 14], hurt: 3, spray: 0.5, wind: [0, 0.6, -1.4], wave: 0.1 })],
  [1.2, pose({ hip: [0, 21, 6], hr: [-6, 64, 6], cr: [-4, 18, 0], nr: [0, -30, 0], fl: [3.6, 8, -10], fr: [-4, 17, -15], tl: [6, 66, 0], tr: [-8, 96, 0], ...LIMP, gp: [-19, 36, 34], gr: [20, -10, 60], hl: [11, 22, 38], hd: [-12, 24, 34], hurt: 4, spray: 1.1, wind: [0, 1, -1.2], wave: 0.4 })],
  [2.3, pose({ hip: [0, 17, 11], hr: [-4, 110, 4], cr: [0, -8, 0], nr: [0, -34, 0], fl: [4, 31, -8], fr: [-4.4, 36, -3], tl: [6, 130, 0], tr: [-8, 146, 0], ...LIMP, gp: [-24, 14, 42], gr: [60, 10, 90], hl: [13, 3, 38], hd: [-14, 3, 36], hurt: 4.8, spray: 0.8, wind: [0, 1.4, -0.8], wave: 0.7 })],
  [3.4, pose({ hip: [0, 13, 13], hr: [-2, 108, 0], cr: [0, -16, 0], nr: [0, -40, 0], fl: [4.4, 35, 3], fr: [-5, 31, -2], tl: [8, 170, 0], tr: [-10, 160, 0], ...LIMP, gp: [-26, 3, 45], gr: [80, 0, 90], hl: [15, 3, 30], hd: [-16, 3, 30], hurt: 5.4, wind: [0, 1.2, -0.4], wave: 0.9 })],
  [4.5, pose({ hip: [0, 7.6, 13], hr: [0, 95, 0], cr: [0, -6, 0], nr: [16, -26, 0], fl: [5, 18, -6], fr: [-5.4, 13, -9], tl: [10, 140, 0], tr: [-12, 134, 0], ...LIMP, gp: [-27, 2.4, 46], gr: [84, 0, 90], hl: [16, 2, 24], hd: [-15, 2, 34], hurt: 5.8, wind: [0.2, 0.8, -0.8], wave: 1 })],
  [6, pose({ hip: [0, 5.2, 13], hr: [0, 89, 0], cr: [0, 1, 0], nr: [-50, -12, 0], fl: [6.4, 3, -11], fr: [-10, 3, -7], tl: [24, 126, 0], tr: [-50, 122, 0], kl: [0.5, 0, 0.8], kr: [-1, 0, 0.5], ...LIMP, gp: [-27, 2.4, 46], gr: [84, 0, 90], hl: [15, 2, 14], hd: [-9, 2, 55], hurt: 6.4, wind: [-0.8, -0.3, 0.3], wave: 1 })],
];
const SPUN: Key[] = [[0, pose(RIGHT, { spray: 0.5, hurt: 3, hm: 0, hl: [13, 46, 10], ar: 0.6, hd: [-14, 46, -4] })], ...SPIN];

function moves(): Partial<Record<MoveName, Move>> {
  const still = lurk();
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(lounge) },
    gehen: { dirs: 8, poses: eight(swagger) },
    rennen: { dirs: 8, poses: eight(charge) },
    bereit: { dirs: 3, poses: [0, 1, 2, 3].map(sway) },
    hoch: { dirs: 3, poses: [between(still, RAISED, 0.6), RAISED, pose(RAISED, { hip: [-0.4, 26.9, -3.6], cr: [-13, -21, 6], gr: [-50, -202, 0], wave: 0.35 })] },
    hieb: { dirs: 3, poses: [pose(TOP, { trail: RAISED }), pose(DOWN, { trail: TOP }), LOW, between(LOW, still, 0.45), between(LOW, still, 0.8)] },
    quer: { dirs: 3, poses: [between(still, COILED, 0.6), COILED, pose(COILED, { hr: [-44, 5, 0], cr: [-46, 6, 7], gr: [-126, -18, 0], wave: 0.35 })] },
    schwung: { dirs: 3, poses: [pose(MID, { trail: COILED }), pose(ACROSS, { trail: MID }), WRAPPED, between(WRAPPED, still, 0.45), between(WRAPPED, still, 0.8)] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.5 }), between(RIGHT, still, 0.55), pose(LEFT, { spray: 0.5 }), between(LEFT, still, 0.55), pose(GUT, { spray: 0.5 }), between(GUT, still, 0.5)] },
    todR: { dirs: 5, poses: film(SWEPT, [0, 0.7, 1.4, 2.1, 2.8, 3.3, 4.2, 5, 5.8]) },
    todS: { dirs: 5, poses: film(DIVE, [0, 0.7, 1.4, 2.1, 2.8, 3.4, 4, 4.6, 5.3, 6]) },
    todD: { dirs: 5, poses: film(SPUN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    todX: { dirs: 5, poses: film(BLAST, [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.4, 6.1, 6.8]) },
  };
}

export const SCHLAEGER = new Figur('sl', { rennen: 1.5, gehen: 0.52 }, moves, dress);
