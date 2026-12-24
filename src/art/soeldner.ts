// Der Söldner der Bande im Turm: ein alter Hase im langen Staubmantel. Breitkrempiger Hut mit zwei Patronen im Band,
// Augenklappe, grauer Bart, die Zigarre im Mundwinkel; unter dem offenen Mantel eine schusssichere Weste, auf der rechten
// Schulter eine Stahlplatte, am linken Arm die Binde der Bande. In den Händen eine Doppelflinte zum Aufklappen.
// Skelett und Posen: figur.ts; hier stehen Mantel, Flinte und seine Bewegungen: er hat es nicht eilig. Er geht auf einen
// zu, die Flinte im Anschlag, feuert beide Läufe auf einmal – und muss dann nachladen: aufklappen, Hülsen heraus, zwei
// neue hinein, zu. Bricht die Weste, fliegt ihm der Hut vom Kopf (Pose.worn, die Bewegung „hut“).
import { emi, ramp, type Col } from '../gfx/pix';
import {
  at, between, BLAST, BLOOD, bones, BRASS, cloth, eight, Figur, film, kneeAxes, LEATHER, LIMP, loop, pose, SKIN, SPIN, spray, STEEL, TAU, VEST, WALK,
  type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, dot, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';

const COAT = ramp('#0f0906', '#20130b', '#362113', '#4f321c', '#6b4627', '#8b6038', '#b08350');
/** Futter des Mantels */
const LINING = ramp('#100406', '#260a0d', '#421216', '#621d1f', '#81302b');
const FELT = ramp('#0a0705', '#18110c', '#291d14', '#3d2c1e', '#543f2c', '#6f563e');
const TROUSERS = ramp('#0a0b0e', '#14171c', '#20252b', '#2f363d', '#424b52', '#59646a');
const GREY = ramp('#1c1d20', '#37383b', '#5a5a5a', '#838079', '#aba69b', '#d2ccbf');
const SHIRT = ramp('#131313', '#24221f', '#3a3631', '#56504a', '#756d62');
const WALNUT = ramp('#1c0c07', '#36180c', '#592c15', '#814421', '#a96434', '#cd8d54');
const GUN = ramp('#050609', '#0c0e13', '#161a20', '#232830', '#363d47', '#57616d', '#8f9aa6');
const SHELL = ramp('#4a0c0c', '#8c1a14', '#cc3524', '#f0684a');
const GOLD: Col[] = ramp('#7a5a14', '#c89420', '#f2c840', '#ffe88a');
const EMBER = [emi('#b8300c'), emi('#ff7a28'), emi('#ffd890')];
const GLINT = emi('#fff4dc');
const SPARK: Col[] = [emi('#ffe9b0'), emi('#ff9a3c')];
const SOOT = 0x0a0808;

const K = 1.08;
const BUILD: Build = { k: K, hip: [4, -1.8, 0], shoulder: [8, 14.4, 0], left: [0.2, -0.4, 13.4], right: [-0.2, -2.2, 0.2], knee: 2.6, hand: 2 };

// ---------------------------------------------------------------- Mantel

/** Leder, das viel gesehen hat: Falten, helle Abriebe – und Einschüsse, wenn er angeschlagen ist */
const hide =
  (seed: number, worn = 0) =>
  (s: Spot): Col | void => {
    const f = Math.sin(s.x * 0.7 + s.y * 0.9 + seed) + Math.sin(s.y * 1.6 - s.x * 0.4 + seed * 2);
    if (f > 1.35) s.l -= 0.16;
    else if (f < -1.5) s.l += 0.1;
    const n = noise(Math.floor(s.x * 0.8 + seed * 5), Math.floor(s.y * 0.6 + seed));
    if (n > 0.95) s.l += 0.18;
    if (worn && n < 0.035) return SOOT;
  };

/** Hält einen Punkt aus einem Bein heraus: der Mantel legt sich darüber, statt hindurchzugehen */
function clear(v: V3, B: Bones, r: number): V3 {
  for (const { j, k, a } of B.legs) {
    for (const [p, q, w] of [
      [j, k, 4.8],
      [k, a, 3.9],
    ] as [V3, V3, number][]) {
      const d = sub(q, p);
      const t = Math.max(0, Math.min(1, dot(sub(v, p), d) / dot(d, d)));
      const c = add(p, mul(d, t));
      const o = sub(v, c);
      const l = len(o);
      if (l < w + r) v = add(c, mul(l > 0.01 ? o : [0, 0, -1], (w + r) / (l || 1)));
    }
  }
  return v;
}

/** Bahnen, aus denen der Mantelschoß besteht: Winkel um die Hüfte (0 = vorn; vorn steht er offen) */
const PANELS = [48, 72, 96, 121, 146, 169, 191, 214, 239, 264, 288, 312];

/** Der Schoß: jede Bahn hängt von der Taille herab, weicht den Beinen aus, und der Fahrtwind hebt sie. */
function skirts(p: Puppet, q: Pose, B: Bones): void {
  const { H, hip, C, waist } = B;
  const pull = Math.hypot(...q.wind);
  PANELS.forEach((deg, i) => {
    const t = (deg * Math.PI) / 180;
    const sx = Math.sin(t),
      cz = Math.cos(t);
    const out = turn(H, [sx, 0, cz]);
    let a = at(C, waist, [sx * 6.6, 1.4, cz * 5.4]);
    let b = at(H, hip, [sx * 7.6, -2.4, cz * 6.4]);
    const seg = 6.1;
    // (die vorderen Kanten sind schwerer: dort sitzt der Saum mit den Knöpfen)
    const edge = i === 0 || i === PANELS.length - 1;
    for (let n = 0; n < 4; n++) {
      if (b[1] < 1.4) b[1] = 1.4;
      const last = n === 3;
      const r0 = 2.1 + n * 0.22,
        r1 = 2.3 + n * 0.26;
      p.limb(a, b, r0, r1, out, COAT, {
        group: 70,
        tex: (s) => {
          // innen das Futter
          if (s.nz < -0.3) {
            s.ramp = LINING;
            s.l -= 0.12;
            return;
          }
          s.l += (i & 1 ? 0.05 : -0.05) + (s.nx > 0.7 ? -0.12 : 0);
          if (last && s.t > 0.8) s.l += s.t > 0.9 ? -0.18 : 0.14;
          if (edge && Math.abs(s.nx) < 0.3 && n > 0 && Math.abs(s.t - 0.5) < 0.07) return BRASS[2];
          const f = noise(i * 3 + Math.floor(s.x), n * 9 + Math.floor(s.t * 7));
          if (f > 0.93) s.l += 0.16;
          if (q.worn && f < 0.05) return SOOT;
        },
      });
      if (last) break;
      const w = Math.sin(q.wave * TAU - n * 1.1 + deg * 0.02);
      let d = add(mul(out, 0.13 + 0.05 * n), [0, -1, 0]);
      d = add(d, mul(q.wind, 0.62 + 0.14 * n));
      d = add(d, mul(out, 0.2 * w * Math.min(1, pull)));
      a = b;
      b = clear(add(a, mul(norm(d), seg)), B, 1.5);
      if (b[1] < 1.4) {
        // liegt er am Boden auf, breitet er sich aus
        const rest = 1.4 - b[1];
        b = [b[0] + out[0] * rest * 0.6, 1.4, b[2] + out[2] * rest * 0.6];
      }
    }
  });
}

// ---------------------------------------------------------------- Kopf und Hut

/** Unrasiert und wettergegerbt: links die Augenklappe, rechts ein Auge, das im Schatten der Krempe blitzt */
const face =
  (off: number, worn: number) =>
  (s: Spot): Col | void => {
    // Haar an Schläfen und Hinterkopf
    if (s.nz < 0.1 && s.y > -2.8) {
      s.ramp = GREY;
      if (Math.sin(s.y * 2.1 + s.x) > 0.4) s.l -= 0.14;
      return;
    }
    if (s.nz > 0.2) {
      // die Klappe und ihr Band, schräg über die Stirn
      if (((s.x - 1.9) / 1.75) ** 2 + ((s.y - 0.9) / 1.6) ** 2 < 1) return s.y > 1.7 ? VEST[2] : VEST[0];
      if (Math.abs(s.y - 2.7 + s.x * 0.42) < 0.42) return VEST[1];
      if (Math.abs(s.y - 0.9) < 0.6 && Math.abs(s.x + 1.8) < 1.05) return off > 0.5 ? SKIN[0] : s.x > -1.7 && s.x < -0.9 ? 0x16202a : GLINT;
      if (s.y > 1.5 && s.y < 2.3 && s.x < -0.7 && s.x > -3.2) return GREY[1];
      if (worn && Math.abs(s.x + 2.6 - s.y * 0.3) < 0.4 && s.y < 1) return BLOOD[4];
    }
    // Bart: Schnauzer und Kinn
    if (s.y < -1.1 || (s.nz < 0.45 && s.y < 1.4)) {
      if (Math.abs(s.x) < 1.2 && s.y > -2.3 && s.y < -1.7 && s.nz > 0.4) return SKIN[0];
      s.ramp = GREY;
      s.l += noise(Math.floor(s.x + 9), Math.floor(s.y * 1.2 + 9)) > 0.6 ? 0.1 : -0.1;
      return;
    }
    s.l -= 0.06;
  };

/** Der Hut: breite Krempe, an den Seiten hochgebogen, Kniff in der Krone, im Band zwei Patronen. */
function hat(p: Puppet, M: M3, o: V3): void {
  const group = 36;
  const brim = (s: Spot): Col | void => {
    const r = Math.hypot(s.x / 8.4, s.z / 8.8);
    if (r > 0.9) s.l += 0.16;
    if (s.ny < -0.1) s.l -= 0.2;
  };
  p.ball(M, o, [0, 0, 0], [8.4, 1, 8.8], FELT, { group, tex: brim });
  for (const s of [1, -1]) p.ball(times(M, rot(0, 0, 24 * s)), at(M, o, [6 * s, 0.8, -0.5]), [0, 0, 0], [3.6, 1, 6.6], FELT, { group, tex: brim });
  p.ball(M, o, [0, 2.6, -0.3], [5, 4.7, 5.5], FELT, {
    group: group + 1,
    clip: (_x, y) => y > -2.8,
    tex: (s) => {
      if (s.y < -0.7) {
        s.ramp = LEATHER;
        return s.y < -2.3 || s.y > -1 ? LEATHER[1] : undefined;
      }
      // der Kniff: oben eine Mulde, vorn zwei Dellen
      if (s.ny > 0.45 && Math.abs(s.x) < 1.3) s.l -= 0.3;
      else if (s.nz > 0.5 && Math.abs(Math.abs(s.x) - 2.3) < 0.9 && s.y > 1) s.l -= 0.16;
      if (noise(Math.floor(s.x + 20), Math.floor(s.y + s.z + 20)) > 0.9) s.l += 0.12;
    },
  });
  for (const z of [1.4, 3.2]) {
    const a = at(M, o, [-5, 0.6, z]),
      b = at(M, o, [-5.1, 4, z - 0.2]);
    p.limb(a, b, 0.95, 0.95, turn(M, [-1, 0, 0]), SHELL, { group: group + 2, tex: (s) => (s.t < 0.32 ? BRASS[s.l > 0.5 ? 3 : 2] : undefined) });
  }
}

// ---------------------------------------------------------------- Kleidung

/** Schusssichere Weste: vorn eine Platte in ihrer Tasche; bricht sie, klafft ein Loch darin */
const armour =
  (worn: number) =>
  (s: Spot): Col | void => {
    if (s.nz < 0.1) return;
    const inPlate = Math.abs(s.x) < 4.3 && s.y > -3.2 && s.y < 3.4;
    if (worn && inPlate) {
      const r = Math.hypot(s.x - 0.8, (s.y - 0.4) * 1.1) + 1.3 * noise(Math.floor(s.x + 9), Math.floor(s.y + 9));
      if (r < 1.7) return SOOT;
      if (r < 2.9) {
        s.ramp = GREY;
        return;
      }
      // Risse laufen vom Einschlag weg
      const a = Math.atan2(s.y - 0.4, s.x - 0.8) * 2.2;
      if (Math.abs(a - Math.round(a)) < 0.13) return SOOT;
    }
    if (Math.abs(Math.abs(s.x) - 4.3) < 0.5 || (Math.abs(s.x) < 4.3 && (Math.abs(s.y + 3.2) < 0.45 || Math.abs(s.y - 3.4) < 0.45))) {
      s.l -= 0.2;
      return;
    }
    if (inPlate) {
      s.ramp = STEEL;
      s.l -= 0.04;
      // zwei alte Beulen
      if (Math.hypot(s.x + 2.2, s.y - 1.6) < 0.8 || Math.hypot(s.x - 2.4, s.y + 1.6) < 0.7) return STEEL[1];
      return;
    }
    if (Math.floor(s.y * 0.8 + 20) % 2 === 0) s.l -= 0.1;
  };

/** Gurt um den Bauch: rote Patronen in Schlaufen, vorn eine Schnalle */
const shells = (s: Spot): Col | void => {
  if (s.nz > 0.9 && Math.abs(s.x) < 1.5) return Math.abs(s.x) < 0.8 && Math.abs(s.y) < 0.7 ? LEATHER[1] : BRASS[s.y > 0 ? 3 : 2];
  const a = Math.atan2(s.x, s.z) * 5.2 + 40;
  const f = a - Math.floor(a);
  if (f < 0.3) return LEATHER[1];
  if (s.y > 0.9) return SHELL[s.l > 0.45 ? 3 : 2];
  if (s.y < -1) return BRASS[s.l > 0.45 ? 2 : 1];
  s.l -= 0.05;
};

/** Rand und Lauffläche der Stiefel: genagelt, von unten zu sehen, wenn er zutritt */
const tread = (s: Spot): Col | void => {
  if (s.ny > -0.6) return VEST[s.l > 0.5 ? 2 : 1];
  if (Math.abs(s.x) > 1.9 || s.z > 3.5) return LEATHER[2];
  if (Math.floor(s.x + 20) % 2 && Math.floor(s.z + 20) % 2) return STEEL[5];
  s.l = Math.max(s.l, 0.62);
};

/** Zieht ihn an und gibt ihm die Flinte in die Hand. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BLOOD;
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck, G, g } = B;
  if (q.solo) {
    hat(p, H, hip);
    return p;
  }
  const worn = q.worn;
  if (q.off < 0.5 && !worn) p.sparks = SPARK;
  const fw = turn(C, [0, 0, 1]);

  // ================================================================ Beine
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    const gr = left ? 10 : 20;
    p.limb(j, k, 4.6, 3.5, f, TROUSERS, { tex: cloth(left ? 0.6 : 2.2), group: gr });
    p.limb(k, mix(k, a, 0.7), 3.3, 2.9, f, TROUSERS, { tex: cloth(s * 1.7), group: gr });
    const M = kneeAxes(j, k, a, f);
    // Schienbeinschützer mit zwei Riemen
    const S = kneeAxes(k, a, a, f, true);
    p.ball(M, k, [0, 0, 1.9], [2.9, 3, 2.2], STEEL, { group: gr + 3, tex: (o) => (Math.abs(o.x) < 0.5 ? void (o.l += 0.14) : undefined) });
    p.ball(S, mix(k, a, 0.42), [0, 0, 1.6], [2.8, 4.6, 2.2], STEEL, { group: gr + 4, clip: (_x, y) => Math.abs(y) < 4, tex: (o) => (Math.abs(Math.abs(o.y) - 2) < 0.5 ? LEATHER[3] : Math.abs(o.x) < 0.45 ? void (o.l += 0.14) : noise(Math.floor(o.x + 9), Math.floor(o.y + s * 9)) > 0.9 ? void (o.l += 0.2) : undefined) });
    // Stiefel: hoher Schaft, umgeschlagen, Absatz, Sporn
    p.limb(add(a, turn(T, [0, 0, -0.4])), mix(a, k, 0.5), 2.7, 3.2, turn(T, [0, 0, 1]), LEATHER, {
      group: gr + 1,
      tex: (o) => {
        if (o.t > 0.8) o.l += 0.14;
        else if (Math.abs(o.t - 0.2) < 0.07) return o.nx * s > 0.6 ? BRASS[2] : LEATHER[1];
        else if (Math.sin(o.y * 1.4 + o.x) > 0.75) o.l -= 0.16;
      },
    });
    p.ball(T, a, [0, -1.6, 2.4], [2.6, 2.2, 5], LEATHER, { group: gr + 1, clip: (_x, y) => y > -1.8, tex: (o) => (o.z > 3 ? void (o.l += 0.16) : undefined) });
    p.box(T, a, [0, -3.5, 2.6], [2.5, 0.6, 4.2], LEATHER, { group: gr + 1, tex: tread });
    p.box(T, a, [0, -3.1, -1.9], [2.2, 1.1, 1.2], LEATHER, { group: gr + 1, tex: tread });
    p.limb(at(T, a, [0, -1, -2.6]), at(T, a, [0, -0.6, -4.6]), 0.55, 0.8, f, BRASS, { group: gr + 2 });
  }

  // ================================================================ Rumpf
  p.ball(H, hip, [0, 0, 0], [6.6, 4.6, 4.9], TROUSERS, { group: 1 });
  p.ball(C, waist, [0, 5, 0], [6.6, 6, 4.9], SHIRT, { group: 1, tex: cloth(3) });
  p.ball(C, waist, [0, 11.4, 0], [8.2, 7, 5.4], SHIRT, { group: 1 });
  p.ball(C, waist, [0, 9, 0.2], [7, 7, 6.2], VEST, { group: 2, tex: armour(worn), clip: (x) => Math.abs(x) < 6.4 });
  for (const s of [1, -1]) p.limb(at(C, waist, [3.6 * s, 13, 5]), at(C, waist, [4.4 * s, 16.6, -1]), 1.3, 1.3, fw, VEST, { group: 2, tex: (o) => (Math.abs(o.t - 0.2) < 0.1 ? BRASS[2] : undefined) });
  p.ball(C, waist, [0, 0.8, 0], [7.5, 2.3, 5.9], LEATHER, { group: 3, tex: shells });
  // Taschenuhrkette über der Weste
  p.limb(at(C, waist, [1.2, 3.6, 6]), at(C, waist, [4.6, 3, 5.2]), 0.5, 0.5, fw, BRASS, { group: 4, tex: (o) => BRASS[Math.floor(o.y * 1.3 + 20) % 2 ? 3 : 1] });

  // ---- der Mantel: offen, hinten das Zeichen der Bande, darüber der kurze Umhang
  p.ball(C, waist, [0, 6, -0.3], [8, 7.6, 6.1], COAT, { group: 70, tex: hide(1, worn), clip: (x, y, z) => y > -5.6 && (z < 0.6 || Math.abs(x) > 5) });
  p.ball(C, waist, [0, 11.8, -0.4], [9.1, 6.8, 6.7], COAT, { group: 70, tex: hide(2, worn), clip: (x, _y, z) => z < 0.8 || Math.abs(x) > 5.2 });
  // Revers
  for (const s of [1, -1]) p.box(times(C, rot(24 * s, -4, -9 * s)), at(C, waist, [5.4 * s, 9.6, 4.9]), [0, 0, 0], [1.6, 5.6, 0.7], COAT, { group: 71, tex: (o) => (Math.abs(o.x) > 1 ? void (o.l += 0.14) : undefined), clip: (x, y) => x * s < 1.7 - Math.max(0, y - 2) * 0.3 });
  skirts(p, q, B);
  p.ball(C, waist, [0, 13.2, -0.9], [10, 5.8, 7.2], COAT, {
    group: 72,
    clip: (x, y, z) => y > -3.4 && (z < 0.4 || Math.abs(x) > 5.6),
    tex: (o) => {
      if (o.y < -2.5) return void (o.l += o.y < -3 ? -0.2 : 0.16);
      if (o.nz < -0.25) {
        const u = o.y + Math.abs(o.x) * 0.62;
        if (Math.abs(o.x) < 5.2 && ((u > 2.6 && u < 4.2) || (u > -0.4 && u < 1.2))) return noise(Math.floor(o.x + 20), Math.floor(o.y + 20)) > 0.86 ? undefined : GOLD[o.l > 0.55 ? 3 : o.l > 0.3 ? 2 : 1];
      }
      return hide(3, worn)(o);
    },
  });
  // hochgeschlagener Kragen
  p.ball(C, waist, [0, 17.6, -0.9], [5.9, 3.4, 5.6], COAT, { group: 73, clip: (x, y, z) => y > -1.6 && y < 2.4 && (z < 1.4 || Math.abs(x) > 3.6), tex: (o) => (o.y > 1.7 ? void (o.l += 0.2) : undefined) });

  // ================================================================ Kopf
  p.limb(at(C, waist, [0, 15.6, 0]), at(N, neck, [0, 3, 0.4]), 3, 3, [0, 0, 1], SKIN, { group: 30 });
  p.ball(N, neck, [0, 5.4, 0.8], [4.4, 5.3, 5], SKIN, { group: 30, tex: face(q.off, worn) });
  p.ball(N, neck, [-0.1, 4.9, 5.7], [0.9, 1.3, 1], SKIN, { group: 30 });
  p.ball(N, neck, [0, 1, 3.4], [2.8, 2, 2.4], GREY, { group: 30, tex: (o) => (Math.sin(o.x * 2.4) > 0.3 ? void (o.l -= 0.12) : undefined) });
  if (worn) {
    // ohne Hut: zurückgekämmt, im Nacken ein Zopf
    p.ball(N, neck, [0, 7.4, -0.8], [4.8, 4.3, 5.2], GREY, { group: 31, clip: (_x, y, z) => y > -1.4 || z < -1, tex: (o) => (Math.sin(o.x * 2.3) > 0.35 ? void (o.l -= 0.16) : undefined) });
    let a = at(N, neck, [0, 5.2, -5.4]);
    for (let i = 0; i < 3; i++) {
      const b = add(a, mul(norm(add([0.1 * Math.sin(q.wave * TAU + i), -1, -0.25], mul(q.wind, 0.7))), 2.6));
      if (b[1] < 1) b[1] = 1;
      p.limb(a, b, 1.5 - i * 0.2, 1.3 - i * 0.3, fw, GREY, { group: 31, tex: () => (i === 0 ? LEATHER[2] : undefined) });
      a = b;
    }
  } else hat(p, times(N, rot(0, -9, 0)), at(N, neck, [0, 9.2, -0.2]));
  if (q.off < 0.5) {
    // die Zigarre: Asche, dahinter glimmt sie
    const a = at(N, neck, [-1.5, 3.1, 5.4]),
      b = at(N, neck, [-3.5, 2.5, 9.4]);
    p.limb(a, b, 0.8, 0.9, fw, LEATHER, { group: 34, tex: (o) => (o.t > 0.9 ? EMBER[2] : o.t > 0.74 ? EMBER[1] : o.t > 0.66 ? GREY[4] : LEATHER[o.l > 0.5 ? 5 : 4]) });
  }

  // ================================================================ Flinte und Arme
  p.muzzle = doubleBarrel(p, G, g, q);
  p.flame = q.fire ? { at: p.muzzle, dir: turn(G, [0, 0, 1]), size: 17.5 + (q.fire % 2) * 2.5, shape: q.fire - 1 } : null;
  for (const { s, left, sh, e, hand, M } of B.arms) {
    const gr = left ? 40 : 50;
    p.ball(C, sh, [0, 0.3, 0], [4.2, 3.9, 4.2], COAT, { group: gr, tex: hide(4 + s) });
    p.limb(sh, e, 4, 3.4, fw, COAT, {
      group: gr,
      tex: (o) => {
        // links die Armbinde
        if (left && o.t > 0.42 && o.t < 0.74) {
          const u = o.t * 9 + Math.abs(o.x) * 0.45;
          return u % 1.5 < 0.7 ? GOLD[o.l > 0.5 ? 3 : 2] : VEST[1];
        }
        cloth(s * 2.7)(o);
      },
    });
    const wrist = mix(e, hand, 0.74);
    p.limb(e, wrist, 3.4, 3.1, fw, COAT, { group: gr, tex: cloth(s * 4.1) });
    p.limb(mix(e, hand, 0.58), wrist, 3.5, 3.7, fw, COAT, { group: gr + 2, tex: (o) => void (o.l += o.t > 0.85 ? -0.2 : 0.12) });
    p.ball(M, hand, [0, 0, 0], [2.4, 2.7, 2.4], LEATHER, { group: gr + 1, tex: (o) => (o.y > 1 ? void (o.ramp = SKIN) : undefined) });
    if (left && q.shells) for (const x of [-1.3, 1.3]) p.limb(at(G, hand, [x, 1.5, -1.4]), at(G, hand, [x, 1.5, 3.4]), 1.15, 1.15, turn(G, [0, 1, 0]), SHELL, { group: gr + 4 + (x > 0 ? 1 : 0), tex: (o) => (o.t < 0.3 ? BRASS[o.l > 0.5 ? 3 : 2] : undefined) });
  }
  // rechts die Schulterplatte, mit einem Riemen über der Brust
  {
    const R = times(C, rot(0, 0, -10));
    const o = at(C, waist, [-9.4, 16.2, 0]);
    p.ball(R, o, [0, 0, 0], [5, 4.3, 5.2], STEEL, {
      group: 60,
      clip: (_x, y) => y > -1.9,
      tex: (t) => {
        if (t.y < -1.1) return t.y < -1.5 ? STEEL[1] : void (t.l += 0.2);
        if (Math.abs(t.y - 0.9) < 0.35) return STEEL[1];
        if (worn && Math.hypot(t.z - 1.4, t.y - 2) < 1) return SOOT;
        if (Math.abs(Math.abs(t.z) - 3.6) < 0.5 && t.y < 0.4) return STEEL[6];
      },
    });
    p.limb(at(C, waist, [-6.4, 15, 3.4]), at(C, waist, [4.6, 4.4, 5.9]), 0.95, 0.95, fw, LEATHER, { group: 61, tex: (t) => (t.t > 0.3 && t.t < 0.9 && Math.floor(t.y * 0.62 + 20) % 2 ? (t.l > 0.4 ? SHELL[2] : SHELL[1]) : undefined) });
  }

  // ================================================================ Treffer
  if (q.spray > 0) spray(p, C, at(C, waist, [q.spray > 0.45 ? 2.6 : -2.6, 10.6, 6.6]), q.spray, q.off < 0.5 ? 12 : 19);
  if (q.hurt > 0 && (worn || q.off > 0.5)) {
    p.wounds.push({ at: at(C, waist, [-1.4, 10, 6]), r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, [3, 6.4, 5.6]), r: q.hurt * 0.6 }, { at: at(C, waist, [0.6, 11, -6.6]), r: q.hurt * 0.7 });
  }
  return p;
}

/** Doppelflinte: zwei Läufe nebeneinander, der Griff sitzt im Ursprung. `slide` klappt sie am Scharnier auf. Gibt die Mündung zurück. */
function doubleBarrel(p: Puppet, G: M3, g: V3, q: Pose): V3 {
  const group = 80;
  const o = (x: number, y: number, z: number): V3 => at(G, g, [x, y, z]);
  // Schaft aus Nussbaum, mit Leder umwickelt; in der Wange eine Reihe Kerben
  p.limb(o(0, 0.5, -1), o(0, -1.4, -9.4), 1.6, 2.2, turn(G, [0, 1, 0]), WALNUT, { group: group + 1, tex: (s) => (s.t > 0.55 && Math.floor(s.y * 0.7 + 20) % 2 ? LEATHER[2] : Math.sin(s.x * 2.2 + s.y * 0.5) > 0.7 ? void (s.l -= 0.14) : undefined) });
  p.box(times(G, rot(0, -8, 0)), o(0, -1.9, -11), [0, 0, 0], [1.5, 3.3, 2.2], WALNUT, { group: group + 1, tex: (s) => (s.z < -1.5 ? LEATHER[1] : Math.abs(s.nx) > 0.5 && s.y > 0.2 && s.y < 2 && Math.floor(s.z * 1.4 + 20) % 2 ? WALNUT[0] : undefined) });
  p.box(times(G, rot(0, 24, 0)), g, [0, -2, -0.8], [1.2, 2.4, 1.4], WALNUT, { group: group + 1 });
  // Verschluss: graviertes Messing, zwei Hähne, Abzugsbügel
  p.box(G, g, [0, 1.2, 2.6], [2.2, 2, 3], BRASS, { group: group + 2, tex: (s) => (Math.abs(s.nx) > 0.5 && Math.sin(s.z * 2.4) * Math.sin(s.y * 2.6) > 0.35 ? BRASS[0] : undefined) });
  for (const x of [-1.2, 1.2]) p.limb(o(x, 2.8, 0.6), o(x, 4.4, q.fire || q.slide > 0.1 ? 1.8 : -0.4), 0.7, 0.55, turn(G, [1, 0, 0]), GUN, { group: group + 3 });
  p.limb(o(0, -1.6, 1), o(0, -2.4, 3.6), 0.5, 0.5, turn(G, [1, 0, 0]), GUN, { group: group + 3 });
  // Läufe und Vorderschaft hängen am Scharnier
  const J = times(G, rot(0, 62 * q.slide, 0)),
    h = o(0, 0.2, 5.2);
  for (const x of [-1.25, 1.25]) {
    p.tube(J, h, [x, 2, 10.6], 1.5, 11, GUN, {
      group: group + 4,
      tex: (s) => {
        if (s.nz > 0.7) return Math.hypot(s.x, s.y) < 0.95 ? 0x040406 : GUN[6];
        // hinten: die Böden der Patronen, wenn sie offen steht
        if (s.nz < -0.7) return q.slide > 0.25 && q.slide < 0.86 ? BRASS[Math.hypot(s.x, s.y) < 0.6 ? 1 : 3] : 0x040406;
        if (s.ny > 0.55) s.l += 0.16;
        if (s.z > 9.6) s.l += 0.16;
      },
    });
  }
  p.box(J, h, [0, 3.3, 10.6], [0.5, 0.6, 10.8], GUN, { group: group + 4, tex: () => GUN[2] });
  p.ball(J, h, [0, 4, 20.6], [0.7, 0.7, 0.7], BRASS, { group: group + 5 });
  p.box(J, h, [0, 0.1, 7.4], [2.1, 1.3, 4.4], WALNUT, { group: group + 6, tex: (s) => (Math.abs(s.nx) > 0.4 && (Math.floor(s.z * 1.1 + s.y + 40) & 1) === 0 ? void (s.l -= 0.16) : undefined) });
  return at(J, h, [0, 2, 21.8]);
}

// ---------------------------------------------------------------- Bewegungen

/** die Flinte liegt auf der rechten Schulter, Läufe nach hinten oben */
const SHOULDERED: Part = { gp: [-7, 5.4, 7.2], gr: [-14, -128, 0], al: 0, hm: 1, el: [1, -0.4, -0.6], er: [-1, -0.8, -0.2] };

const guard = (f: number): Pose => {
  // 0–3: er atmet, 4: er sieht sich um, 5: er nimmt die Zigarre aus dem Mund
  const b = [0, 0.6, 1, 0.45, 0.2, 0.3][f];
  const o: Part = f === 5 ? { hl: [3, 17.4, 9.6], el: [1, -0.6, 0.3], nr: [8, 5, 0] } : { hl: [7.4, 1.8 + b * 0.4, 5.2] };
  const look = f === 4 ? 42 : 0;
  return pose(
    SHOULDERED,
    {
      hip: [1.4, 27.8 + b * 0.25, 0],
      hr: [-12, -1, 5],
      cr: [4 + look * 0.15, 4 - b * 2.6, -7],
      nr: [8 + look, 7 - b * 2, 2],
      fl: [6, 4, 3],
      fr: [-4.6, 4, -1.4],
      tl: [24, 0, 0],
      tr: [-24, 0, 0],
      gp: [-7, 5.4 + b * 0.6, 7.2],
      gr: [-14, -128 + b * 5, 0],
      wind: [0.1 * b, 0, -0.12 - 0.05 * b],
      wave: b * 0.3,
    },
    o,
  );
};

const stroll = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return pose(SHOULDERED, {
    hip: [1.1 * w, 27.3 - 0.9 * c, 0],
    hr: [-8 * s, 2, 4 * w],
    cr: [11 * s, 3, -6 * w],
    nr: [-4 * s, 3, 3 * w],
    fl: [3.8, L[1], L[0]],
    fr: [-3.8, R[1], R[0]],
    tl: [14, L[2], 0],
    tr: [-14, R[2], 0],
    gp: [-7, 5.4 + 0.5 * c, 7.2],
    gr: [-14, -128 + 3 * c, 0],
    hl: [9.6, -0.6 + 1.2 * Math.max(0, -s), 1.6 - 7 * s],
    wind: [0.14 * s, 0, -0.42],
    wave: ph,
  });
};

/** Fußbahn, wenn er Boden gutmacht: lange, schwere Schritte, kein Rennen */
const MARCH = [
  [0, 15, 4.8, -18],
  [0.1, 9.4, 4, 0],
  [0.34, -5, 4, 4],
  [0.5, -14, 5.6, 30],
  [0.62, -14.6, 10.4, 54],
  [0.77, -2.6, 12.6, 30],
  [0.9, 10.6, 9.2, -14],
];
const march = (ph: number): Pose => {
  const L = loop(MARCH, ph),
    R = loop(MARCH, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.1);
  return pose({
    hip: [0.9 * w, 26.2 - 1.6 * c, 0],
    hr: [-11 * s, 12, 3.5 * w],
    cr: [17 * s, 10 - 2 * c, -5 * w],
    nr: [-7 * s, -17, 2 * w],
    fl: [3.6, L[1], L[0]],
    fr: [-3.6, R[1], R[0]],
    tl: [9, L[2], 0],
    tr: [-9, R[2], 0],
    // die Flinte schräg vor der Brust
    gp: [-5.6 + 0.7 * s, 4.4 + 0.8 * c, 8],
    gr: [56, -26 + 5 * c, 0],
    el: [1, -0.6, -0.3],
    er: [-1, -0.5, -0.8],
    wind: [0.16 * s, 0.34, -1.35],
    wave: ph * 2,
  });
};

/** Die Flinte an der Schulter. low = 1: die Mündung gesenkt */
const shoulder = (low: number, o: Part = {}): Pose =>
  pose(
    {
      hip: [-0.6, 26, -1],
      hr: [-26, 5, 0],
      cr: [-10, 9, 2],
      nr: [30, -6, 9],
      fl: [5, 4, 7.4],
      fr: [-5.6, 4, -6.8],
      tl: [6, 0, 0],
      tr: [-44, 0, 0],
      kl: [0.4, 0, 1],
      kr: [-0.6, 0, 1],
      gm: 1,
      gp: [-6 + low * 0.4, 12.4 - low * 3.8, 8.4],
      gr: [low * 7, low * 18, 0],
      el: [0.6, -1, 0.1],
      er: [-1, -0.4, -0.3],
      wind: [0, 0, -0.22],
    },
    o,
  );

/** Er kommt näher, die Flinte im Anschlag: nur die Beine gehen, der Blick bleibt fest */
const stalk = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const c = Math.cos((ph - 0.05) * 2 * TAU),
    s = Math.sin(ph * TAU + 0.6),
    w = Math.sin(ph * TAU + 1.2);
  return shoulder(0.3, {
    hip: [0.8 * w, 26 - 1 * c, -0.4],
    hr: [-18 - 5 * s, 6, 2.4 * w],
    cr: [-12 + 4 * s, 8, -2.4 * w],
    nr: [27 + 1 * s, -7, 8],
    fl: [4, L[1], L[0] * 1.35 + 0.6],
    fr: [-4.4, R[1], R[0] * 1.35 - 0.6],
    tl: [8, L[2], 0],
    tr: [-22, R[2], 0],
    gp: [-5.9 + 0.2 * w, 10.8 + 0.4 * c, 8.4],
    gr: [2, -8 + 1.4 * c, 0],
    wind: [0.12 * s, 0.1, -0.62],
    wave: ph,
  });
};

/** beide Mündungen sehen einen an */
const AT_YOU: Part = { gp: [-6, 12, 8.4], gr: [0, -13, 0] };
const AIMED = shoulder(0, AT_YOU);
/** beide Läufe: es wirft ihn einen halben Schritt zurück und reißt die Flinte hoch */
const KICKED = shoulder(0, { hip: [-0.8, 26.4, -4.6], hr: [-32, -8, 0], cr: [-16, -12, 5], nr: [40, 10, 8], fl: [5, 6, 6.6], tl: [6, -16, 0], gp: [-6, 14.6, 2.2], gr: [-6, -38, 0], wind: [0.1, 0.35, 1.05], wave: 0.3 });

// ---- Nachladen: die Flinte liegt offen in der rechten Armbeuge, die Linke arbeitet
const crook = (slide: number, o: Part = {}): Pose =>
  shoulder(0, { hip: [-0.2, 26.6, -0.6], hr: [-20, 1, 2], cr: [-6, 14, 2], nr: [16, 13, 4], fl: [5, 4, 5.6], fr: [-5, 4, -4.4], gm: 0, gp: [-6.4, 8, 6.4], gr: [30, -16, 8], slide, el: [1, -0.6, -0.1], er: [-1, -0.6, -0.7], al: 0, hm: 1, wind: [0, 0, -0.15], ...o });
const BELT: V3 = [4.6, 1.4, 6.4];
const BREECH: V3 = [-1.4, 13.6, 13];

// ---- Stiefeltritt: er zieht das Knie an und stößt den Fuß gerade nach vorn
const CHAMBER = shoulder(0.7, { hip: [1, 26.4, -2.6], hr: [10, -9, -4], cr: [-6, 6, 4], nr: [0, 2, 0], fl: [3.4, 4, -2], tl: [26, 0, 0], fr: [-3.6, 21, 9], tr: [-2, -34, 0], kr: [-0.35, 0.5, 1], gp: [-6, 9, 6], gr: [22, -34, 0], wind: [0, 0.1, -0.3], wave: 0.2 });
const STOMPED = shoulder(0.7, { hip: [1.8, 27, 0.6], hr: [18, -30, -8], cr: [-14, 6, 6], nr: [-2, 20, 0], fl: [3.2, 4, -3], tl: [34, 6, 0], fr: [-3.4, 31, 24], tr: [0, -78, 0], kr: [-0.3, 0.4, 1], gp: [-8, 5, 4], gr: [40, -56, 0], wind: [0, 0.25, -1.1], wave: 0.6 });

// ---- Treffer: rechte Schulter, linke Schulter, Bauch
const HIT_R = shoulder(0.7, { hip: [0.4, 26, -3.4], hr: [-42, -5, 5], cr: [-24, -8, 8], nr: [36, 10, 12], gp: [-6, 8.6, 5.4], gr: [-24, -12, 0], hurt: 2.2, wind: [0.2, 0.4, 0.9], wave: 0.2 });
const HIT_L = shoulder(0.7, { hip: [-0.8, 26, -3.2], hr: [0, -5, -5], cr: [24, -9, -8], nr: [-10, 10, -14], gp: [-5, 7, 7.4], gr: [36, 10, 0], hurt: 2.2, wind: [-0.4, 0.4, 0.8], wave: 0.6 });
const HIT_G = shoulder(0.8, { hip: [0, 24.6, -4.2], hr: [-16, 10, 0], cr: [-6, 24, 0], nr: [18, 12, 0], gp: [-6, 6, 7], gr: [18, 30, 0], hurt: 2.6, wind: [0, 0.7, 0.6], wave: 0.4 });

// ---------------------------------------------------------------- Sterben (Hut und Weste sind dann hin)
const DONE: Part = { ...LIMP, worn: 1 };
/** Auf ein Knie: er stemmt sich auf die Flinte wie auf einen Stock, sieht noch einmal auf – und rutscht daran ab */
const LEANED: Key[] = [
  [0, pose(HIT_G, { spray: 0.5, hurt: 3, worn: 1, al: 0.5, hl: [2, 36, 9] })],
  [1.4, pose({ hip: [0, 22, -3], hr: [-10, 8, 2], cr: [-6, 28, 2], nr: [12, 18, 0], fl: [5, 4, 5], fr: [-5, 4, -8], tl: [8, 0, 0], tr: [-16, 34, 0], worn: 1, off: 0, gm: 2, gp: [-8.6, 21, 12], gr: [0, 82, 0], al: 0.2, ar: 1, hl: [4, 28, 8], hurt: 4, spray: 1, wind: [0, 0.4, 0.4], wave: 0.3 })],
  [2.8, pose({ hip: [-0.4, 16.4, -4], hr: [-8, 6, 3], cr: [-4, 24, 3], nr: [8, 14, 0], fl: [5, 4, 5], fr: [-5, 3, -14], tl: [8, 0, 0], tr: [-10, 86, 0], kl: [0.35, 0.3, 1], kr: [-0.3, -0.5, 1], worn: 1, off: 0, gm: 2, gp: [-8, 22, 10], gr: [0, 90, 0], al: 0.95, ar: 1, hurt: 4.8, wind: [0, 0, -0.1], wave: 0.5 })],
  // er hebt noch einmal den Kopf
  [5, pose({ hip: [-0.4, 16, -4], hr: [-8, 4, 3], cr: [-4, 20, 4], nr: [8, -20, 2], fl: [5, 4, 5], fr: [-5, 3, -14], tl: [8, 0, 0], tr: [-10, 86, 0], kl: [0.35, 0.3, 1], kr: [-0.3, -0.5, 1], worn: 1, off: 0, gm: 2, gp: [-8, 22, 10], gr: [0, 90, 0], al: 0.95, ar: 1, hurt: 5.2, wind: [0, 0, -0.1], wave: 0.6 })],
  [6, pose({ hip: [-0.6, 14.4, -3], hr: [-14, 14, 10], cr: [-10, 26, 12], nr: [0, 26, 10], fl: [5, 4, 5], fr: [-5, 3, -14], tl: [8, 0, 0], tr: [-10, 86, 0], kl: [0.35, 0.3, 1], kr: [-0.3, -0.5, 1], ...DONE, gp: [-7, 15, 12], gr: [-20, 60, 20], hl: [6, 14, 11], hd: [-9, 14, 11], hurt: 5.6, wind: [0.2, 0.2, 0], wave: 0.7 })],
  [7.2, pose({ hip: [-3, 7.4, -1], hr: [-34, 62, 34], cr: [-8, 12, 6], nr: [6, 14, 10], fl: [4, 4, -8], fr: [-3, 3, -17], tl: [30, 60, 0], tr: [-10, 106, 0], kl: [0.7, 0, 0.8], kr: [-0.3, -0.3, 1], ...DONE, gp: [-17, 3, 12], gr: [-46, 10, 70], hl: [4, 5, 19], hd: [-16, 3, 15], hurt: 6, wind: [0.5, 0.6, -0.3], wave: 0.8 })],
  [8.4, pose({ hip: [-4, 5.4, -1], hr: [-38, 84, 16], cr: [-4, 3, 2], nr: [36, -8, 0], fl: [5, 3.2, -12], fr: [-4, 3, -22], tl: [52, 96, 0], tr: [-20, 122, 0], kl: [0.9, 0, 0.6], kr: [-0.4, 0, 1], ...DONE, gp: [-18, 1.8, 12], gr: [-50, 0, 90], hl: [5, 2, 16], hd: [-22, 2, 22], hurt: 6.6, wind: [0.7, -0.2, -0.2], wave: 0.9 })],
];
/** Rücklings: es hebt ihn aus, der Mantel schlägt hoch, er landet lang ausgestreckt darauf */
const FLOORED: Key[] = [
  [0, pose(HIT_R, { spray: 0.5, hurt: 3, worn: 1, ar: 0.6, hd: [-13, 44, 4] })],
  [1.2, pose({ hip: [0.4, 26, -7], hr: [-14, -24, 4], cr: [-8, -20, 5], nr: [2, 24, 8], fl: [4.8, 8, 5], fr: [-5, 4, -9], tl: [12, -26, 0], tr: [-24, 6, 0], ...DONE, gp: [-12, 44, 10], gr: [-40, -60, 40], hl: [17, 48, 5], hd: [-17, 46, 0], hurt: 4, spray: 1, wind: [0.2, 0.6, 1.1], wave: 0.1 })],
  [2.5, pose({ hip: [0, 17, -14], hr: [-10, -58, 3], cr: [0, -14, 0], nr: [0, 22, 10], fl: [5.4, 13, 4], fr: [-5, 6, -1], tl: [14, -58, 0], tr: [-20, -26, 0], ...DONE, gp: [-21, 40, 8], gr: [-90, -30, 120], hl: [18, 42, -15], hd: [-19, 38, -20], hurt: 4.8, spray: 1.4, wind: [0.1, 1.5, 0.8], wave: 0.5 })],
  [3.7, pose({ hip: [0, 6.2, -16], hr: [-10, -86, 0], cr: [0, -3, 0], nr: [0, 12, 0], fl: [6.4, 16, 5], fr: [-5.4, 11, 5], tl: [14, -78, 0], tr: [-20, -70, 0], ...DONE, gp: [-29, 18, 5], gr: [-140, 10, 170], hl: [20, 10, -28], hd: [-20, 8, -31], hurt: 5.2, wind: [0, 0.9, 0.2], wave: 0.8 })],
  [4.8, pose({ hip: [0, 7.2, -16], hr: [-10, -84, 0], cr: [0, 6, 0], nr: [0, 18, 0], fl: [7.4, 7, 7], fr: [-7, 5, 4], tl: [24, -80, 0], tr: [-34, -76, 0], ...DONE, gp: [-33, 4, 4], gr: [-160, 0, 130], hl: [21, 5, -26], hd: [-20, 4, -34], hurt: 5.6, wind: [0.2, -0.2, 0], wave: 0.8 })],
  [6.4, pose({ hip: [0, 5.6, -16], hr: [-10, -89, 0], cr: [0, -1, 0], nr: [36, 2, 0], fl: [9, 3.2, 8], fr: [-7.6, 4, -2], tl: [42, -82, 0], tr: [-44, -60, 0], kl: [0.7, 0, 0.6], kr: [-0.5, 0, 1], ...DONE, gp: [-33, 1.8, 4], gr: [-166, 0, 90], hl: [21, 2, -24], hd: [-15, 2, -42], hurt: 6.6, wind: [0.3, -0.4, 0], wave: 0.9 })],
];
const LOST = (keys: Key[]): Key[] => keys.map(([t, q]) => [t, pose(q, { worn: 1 })]);
const SPUN: Key[] = [[0, pose(HIT_R, { spray: 0.5, hurt: 3, worn: 1, ar: 0.5, hd: [-14, 44, -4] })], ...LOST(SPIN)];

/** Der Hut für sich allein: er wirbelt hoch, kippt über und trudelt auf den Boden */
const flying: Key[] = [
  [0, pose({ solo: 1, hip: [0, 47, -1], hr: [0, -14, 0] })],
  [1, pose({ solo: 1, hip: [0, 56, -6], hr: [60, -40, 14] })],
  [2, pose({ solo: 1, hip: [0, 59, -11], hr: [130, -20, 34] })],
  [3.4, pose({ solo: 1, hip: [0, 50, -17], hr: [210, 24, 20] })],
  [5, pose({ solo: 1, hip: [0, 27, -22], hr: [290, 30, -26] })],
  [6.2, pose({ solo: 1, hip: [0, 5, -25], hr: [350, 14, -10] })],
  [7, pose({ solo: 1, hip: [0, 4.4, -26], hr: [372, -8, 6] })],
  [8, pose({ solo: 1, hip: [0, 1.6, -26.4], hr: [380, 0, 0] })],
];

function moves(): Partial<Record<MoveName, Move>> {
  const low = shoulder(0.75);
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(stroll) },
    rennen: { dirs: 8, poses: eight(march) },
    vor: { dirs: 3, poses: eight(stalk) },
    bereit: { dirs: 3, poses: [low, shoulder(0.75, { cr: [-10, 7, 2], gp: [-5.5, 10.2, 8.4], wave: 0.25 })] },
    // er bleibt stehen, setzt die Füße, spannt die Hähne – und hält still
    zielen: { dirs: 3, poses: [between(shoulder(0.3), AIMED, 0.5), pose(AIMED, { hip: [-0.6, 25.4, -0.6], gr: [0, -16, 0] }), pose(AIMED, { hip: [-0.6, 25, -0.4], nr: [31, -9, 11] }), pose(AIMED, { hip: [-0.6, 24.8, -0.2], cr: [-10, 11, 2], nr: [32, -12, 11] })] },
    feuer: {
      dirs: 3,
      poses: [
        pose(AIMED, { hip: [-0.6, 25.6, -2.4], gp: [-6, 12.6, 6], gr: [-2, -18, 0], fire: 1, wind: [0, 0.2, 0.5] }),
        pose(KICKED, { gp: [-6, 14, 3.4], gr: [-4, -30, 0], fire: 2 }),
        KICKED,
        between(KICKED, crook(0, { al: 1 }), 0.55),
      ],
    },
    // aufklappen, die Hülsen springen – an den Gürtel – zwei neue hinein – mit einem Ruck zu
    laden: {
      dirs: 3,
      poses: [
        crook(0.15, { al: 1, nr: [18, 18, 4] }),
        crook(1, { gr: [30, -28, 8], hl: [2.4, 9.4, 13.4], cr: [-6, 9, 2] }),
        crook(1, { hl: [3.4, 6, 11], wave: 0.2 }),
        crook(1, { hl: BELT, nr: [22, 19, 2], shells: 1, wave: 0.3 }),
        crook(1, { hl: BREECH, shells: 1, wave: 0.4 }),
        crook(1, { hl: add(BREECH, [0.2, -2.2, 1]), gp: [-6.4, 7.2, 6.4], cr: [-6, 16, 2], wave: 0.45 }),
        crook(0.35, { al: 1, gr: [32, -30, 8], cr: [-8, 6, 2], nr: [22, 6, 4], wave: 0.6 }),
        shoulder(0.6, { cr: [-10, 5, 2], nr: [28, -8, 8] }),
      ],
    },
    hoch: { dirs: 3, poses: [between(low, CHAMBER, 0.5), CHAMBER] },
    hieb: { dirs: 3, poses: [pose(STOMPED, { hip: [1.8, 27, 2.4], fr: [-3.4, 32.4, 26.4], wind: [0, 0.4, -1.5] }), STOMPED, between(STOMPED, CHAMBER, 0.6), between(STOMPED, low, 0.8)] },
    treffer: { dirs: 8, poses: [pose(HIT_R, { spray: 0.4 }), between(HIT_R, low, 0.55), pose(HIT_L, { spray: 0.5 }), between(HIT_L, low, 0.55), pose(HIT_G, { spray: 0.4 }), between(HIT_G, low, 0.5)] },
    todK: { dirs: 5, poses: film(LEANED, [0, 0.8, 1.4, 2.1, 2.8, 3.7, 4.4, 5, 5.5, 6, 6.6, 7.2, 7.8, 8.4]) },
    todR: { dirs: 5, poses: film(FLOORED, [0, 0.7, 1.4, 2.1, 2.8, 3.4, 4, 4.8, 5.6, 6.4]) },
    todD: { dirs: 5, poses: film(SPUN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    todX: { dirs: 5, poses: film(LOST(BLAST), [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.4, 6.1, 6.8]) },
    hut: { dirs: 5, poses: film(flying, [0, 0.7, 1.4, 2.2, 3.2, 4.2, 5.2, 6.2, 7, 8]) },
  };
}

export const SOELDNER = new Figur('sd', { rennen: 1.01, gehen: 0.54, vor: 0.72 }, moves, dress);
