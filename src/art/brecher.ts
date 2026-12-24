// Der Brecher der Bande im Turm: ein Koloss in blaugrauen Stahlplatten. Schweißerhelm mit glühendem Sehschlitz,
// Atemmaske mit zwei Filtern und Schläuchen, Schulterstücke mit dem Winkel der Bande, ein Gurt roter Schrotpatronen quer
// über der Brust; auf dem Rücken das Werkzeug, mit dem er Türen öffnet – Vorschlaghammer, Sprengladungen, Seil.
// Skelett und Posen: figur.ts; hier stehen Rüstung, Flinte und seine Bewegungen. Alles an ihm ist schwer: er stapft, lädt
// nach jedem Schuss durch und zuckt unter Kugeln nur mit der Schulter. Ist die Hälfte seines Lebens weg, ist auch die
// Rüstung hin (Pose.worn): das Visier halb herausgebrochen, dahinter ein Auge, im Brustpanzer Löcher und Risse.
import { emi, ramp, type Col } from '../gfx/pix';
import {
  at, between, BLOOD, bones, BRASS, eight, Figur, film, GLASS, kneeAxes, LEATHER, LIMP, loop, pose, SKIN, spray, STEEL, TAU, VEST, WALK,
  type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, mix, mul, noise, norm, Puppet, rot, times, turn, type M3, type Spot, type V3 } from './puppe';

const PLATE = ramp('#0a0f18', '#151e2b', '#243243', '#37495e', '#50667d', '#738ca3', '#a6bdce');
const SUIT = ramp('#07080c', '#0e1118', '#181c26', '#242a37', '#343c4b', '#4a5464');
const GUN = ramp('#06070a', '#0f1116', '#1b1e26', '#2b303a', '#444b57', '#6a7380', '#9aa4b0');
const WOOD = ramp('#23120b', '#40220f', '#673a1c', '#90582c', '#b97e46', '#dcae72');
const HAZARD: Col[] = ramp('#7a5a10', '#c08c1a', '#eabc30', '#ffe07a');
const SHELL = ramp('#4a0c0c', '#8c1a14', '#cc3524', '#f0684a');
const FILTER = ramp('#4a1e0a', '#8a3c10', '#c8641c', '#f0983a');
const ROPE = ramp('#2a2114', '#4d3f27', '#7a6742', '#a89164', '#cdb98a');
const GLOW = [emi('#7a0f0c'), emi('#ff3a2a'), emi('#ffc0a8')];
const LAMP = emi('#fff0c4');
const LED = emi('#ff3a2a');
const SPARK: Col[] = [emi('#ffe9b0'), emi('#ff9a3c')];
const SMEAR: Col[] = [0x56687a, 0x8499ab, 0xb9cad6, 0xf0f8ff];
const SOOT = 0x0a0a0e;

/** Maßstab gegenüber den anderen: alle Orte einer Haltung wachsen mit */
const K = 1.34;
const BUILD: Build = { k: K, hip: [5, -2, 0], shoulder: [11.2, 16.6, 0], left: [0.2, -0.8, 14.4], right: [-0.3, -2.9, -0.6], knee: 3.6, hand: 2.8 };

// ---------------------------------------------------------------- Rüstung

/** Stahl, der schon einiges abbekommen hat: Kratzer, Nieten – und Einschläge, wenn er angeschlagen ist */
const plate =
  (seed: number, worn: number, more?: (s: Spot) => Col | void) =>
  (s: Spot): Col | void => {
    const c = more?.(s);
    if (typeof c === 'number') return c;
    const u = Math.floor(s.x * 0.9 + seed * 7),
      v = Math.floor(s.y * 0.9 + seed * 3);
    if (worn && s.nz > -0.4) {
      const h = noise(Math.floor(u / 3), Math.floor(v / 3));
      if (h > 0.72) {
        // ein Einschlag: Loch, blanker Rand darunter
        const du = (((u % 3) + 3) % 3) - 1,
          dv = (((v % 3) + 3) % 3) - 1;
        if (du === 0 && dv === 0) return SOOT;
        if (du === 0 && dv === -1) return PLATE[6];
        s.l -= 0.16;
      }
    }
    const n = noise(u + Math.floor(s.y * 0.3), Math.floor(s.y * 0.45 + s.x * 0.5) + seed);
    if (n > 0.965) s.l += 0.2;
    else if (n < 0.03) s.l -= 0.12;
  };

/** Warnstreifen, schräg */
const hazard = (s: Spot, k = 0.55): Col => (Math.floor((s.x + s.y) * k + 40) % 2 ? HAZARD[s.l > 0.62 ? 3 : s.l > 0.36 ? 2 : s.l > 0.18 ? 1 : 0] : SUIT[s.l > 0.6 ? 3 : 1]);

const weave = (s: Spot): void => {
  // Unterzeug: gesteppt
  if (Math.floor(s.y * 0.6 + 40) % 2 === 0) s.l -= 0.1;
  if (Math.sin(Math.atan2(s.nx, s.nz) * 7) > 0.75) s.l += 0.08;
};

/** Brustpanzer: Mittelgrat, der Patronengurt von der linken Schulter zur rechten Hüfte, unten Warnstreifen */
const cuirass = (worn: number): ((s: Spot) => Col | void) =>
  plate(1, worn, (s) => {
    const v = s.x * -0.66 + s.y * 0.75 + 0.6,
      u = s.x * 0.75 + s.y * 0.66;
    if (Math.abs(v) < 2.1 && s.nz > 0) {
      const i = Math.floor(u * 0.5 + 20);
      const f = u * 0.5 + 20 - i;
      if (worn && (i % 5 === 2 || i % 7 === 3)) return LEATHER[f < 0.4 ? 0 : 1];
      if (f < 0.24 || Math.abs(v) > 1.8) return LEATHER[1];
      if (v < -0.8) return BRASS[f < 0.6 ? 3 : 1];
      return SHELL[f < 0.55 ? (s.l > 0.4 ? 3 : 2) : 1];
    }
    if (s.y < -3.7) return hazard(s);
    if (Math.abs(s.x) < 0.55) s.l += 0.16;
    else if (s.x > 0.5 && s.x < 1.5) s.l -= 0.14;
    // Risse im Stahl
    if (worn && Math.abs(s.x - 3.4 - Math.sin(s.y * 1.9) * 0.9) < 0.42 && s.y > -2) return SOOT;
    // Nieten am Rand
    if (Math.abs(Math.abs(s.x) - 7.4) < 0.6 && Math.floor(s.y + 20) % 3 === 0) return PLATE[6];
  });

/** Schweißerhelm: vorn der Sehschlitz; bricht er, sieht man das halbe Gesicht */
const visor =
  (off: number, worn: number) =>
  (s: Spot): Col | void => {
    if (worn) {
      const e = 0.9 + 0.7 * Math.sin(s.y * 2.3) + (s.y > 2.4 ? (s.y - 2.4) * 1.2 : 0);
      if (s.x > e && s.y > -1.9 && s.y < 4 && s.nz > 0) {
        if (s.x < e + 0.7) return SOOT;
        if (Math.abs(s.y - 1.4) < 0.75 && Math.abs(s.x - 2.9) < 1.1) return off > 0.5 ? SKIN[0] : Math.abs(s.x - 2.7) < 0.45 ? 0x141a24 : 0xf0ece0;
        if (s.y > 2 && s.y < 2.9) return SKIN[0];
        s.ramp = noise(Math.floor(s.x + 5), Math.floor(s.y + 5)) > 0.62 ? BLOOD : SKIN;
        return;
      }
    }
    if (s.nz > 0.2 && Math.abs(s.x) < 4.2 && s.y > 0.1 && s.y < 2.9) {
      if (s.y > 0.8 && s.y < 2.2 && Math.abs(s.x) < 3.6) {
        if (off > 0.5) return s.y > 1.6 ? GLASS[1] : SOOT;
        return s.y > 1.5 ? (Math.abs(s.x) < 1.3 ? GLOW[2] : GLOW[1]) : GLOW[Math.abs(s.x) < 2.2 ? 1 : 0];
      }
      return PLATE[0];
    }
    // Blech mit senkrechter Kante, Nieten außen
    if (Math.abs(s.x) < 0.5) s.l += 0.14;
    if (Math.abs(Math.abs(s.x) - 4.1) < 0.5 && (Math.floor(s.y + 20) & 1) === 0) s.l += 0.24;
  };

/** Hängt Rüstung, Werkzeug und Flinte an das Skelett in dieser Haltung. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  const worn = q.worn;
  p.blood = BLOOD;
  if (q.off < 0.5) p.sparks = SPARK;
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck, G, g } = B;
  const fw = turn(C, [0, 0, 1]);

  // ================================================================ Beine
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    const gr = left ? 10 : 20;
    const L = kneeAxes(j, k, k, f, true),
      M = kneeAxes(j, k, a, f),
      S = kneeAxes(k, a, a, f, true);
    p.limb(j, k, 6.1, 4.6, f, SUIT, { tex: weave, group: gr });
    p.limb(k, mix(k, a, 0.8), 4.4, 3.9, f, SUIT, { tex: weave, group: gr });
    // Schenkelplatte, Kniebuckel mit Warnstreifen, Beinschiene
    p.ball(L, mix(j, k, 0.46), [1.2 * s, 0, 2.6], [4.7, 6.2, 4.1], PLATE, { group: gr + 2, tex: plate(2 + s, worn, (o) => (Math.abs(o.y + 2.6) < 0.5 ? LEATHER[3] : undefined)), clip: (_x, y) => Math.abs(y) < 5.4 });
    p.ball(S, mix(k, a, 0.52), [0, 0, 1.8], [4.2, 6.6, 3.6], PLATE, { group: gr + 3, tex: plate(5 + s, worn, (o) => (Math.abs(o.x) < 0.5 && o.nz > 0.5 ? void (o.l += 0.16) : undefined)), clip: (_x, y) => Math.abs(y) < 5.8 });
    p.ball(M, k, [0, 0, 2.4], [4.1, 3.9, 3.4], PLATE, { group: gr + 4, tex: (o) => (Math.abs(o.x) < 2.9 && Math.abs(o.y) < 2.2 && o.nz > 0.3 ? hazard(o, 0.7) : void (o.l += 0.05)) });
    // Stiefel mit Stahlkappe
    p.limb(add(a, turn(T, [0, 0, -0.5])), mix(a, k, 0.34), 3.6, 3.9, turn(T, [0, 0, 1]), LEATHER, { group: gr + 1, tex: (o) => (Math.floor(o.y * 0.55 + 20) % 2 === 0 ? (o.nz > 0.8 && Math.abs(o.x) < 1 ? STEEL[6] : void (o.l -= 0.16)) : undefined) });
    p.ball(T, a, [0, -2, 2.3], [3.6, 2.9, 5.9], LEATHER, { group: gr + 1, clip: (_x, y) => y > -2.2, tex: (o) => (o.z > 2.2 ? void ((o.ramp = STEEL), (o.l += 0.1)) : undefined) });
    p.box(T, a, [0, -4.1, 1.7], [3.7, 0.95, 6.4], VEST.slice(0, 4), { group: gr + 1, tex: (o) => (Math.abs(o.nx) > 0.5 || Math.abs(o.nz) > 0.5 ? (Math.floor(o.z * 0.8 + 40) % 2 ? VEST[0] : VEST[3]) : undefined) });
    // außen am Schenkel: links Patronentasche, rechts Bolzenschneider
    if (left) p.box(L, mix(j, k, 0.4), [6, 0.4, 0], [1.5, 3.4, 3], LEATHER, { tex: (o) => (o.y > 1.5 && o.nx > 0.4 ? (Math.floor(o.z * 0.9 + 20) % 2 ? BRASS[2] : SHELL[2]) : undefined) });
    else {
      for (const z of [-1, 1]) p.limb(at(L, mix(j, k, 0.3), [-6.2, 4, z * 0.8]), at(L, mix(j, k, 0.3), [-6.4, -5.4, z * 1.6]), 0.75, 0.8, f, SHELL, { group: 27 });
      p.ball(L, mix(j, k, 0.3), [-6.2, 5.4, 0], [1.1, 2.3, 1.8], STEEL, { group: 28 });
    }
  }

  // ================================================================ Rumpf
  p.ball(H, hip, [0, 0, 0], [8.2, 5.4, 6], SUIT, { group: 1, tex: weave });
  p.ball(C, waist, [0, 5.6, 0], [8.4, 6.6, 6.2], SUIT, { group: 1, tex: weave });
  p.ball(C, waist, [0, 13, 0], [9.6, 8, 6.6], SUIT, { group: 1, tex: weave });
  // Schurz, Gürtel mit Taschen
  p.ball(H, hip, [0, -2.8, 3.6], [4.2, 4.8, 3.2], PLATE, { group: 2, tex: plate(8, worn) });
  p.ball(C, waist, [0, 0.4, 0], [9.2, 2, 7], LEATHER, { group: 3, tex: (o) => (o.nz > 0.85 && Math.abs(o.x) < 1.9 ? (Math.abs(o.x) < 1 && Math.abs(o.y) < 0.8 ? PLATE[2] : HAZARD[2]) : undefined) });
  for (const x of [-6.2, 6.2]) p.box(times(C, rot(x * 5.4, 0, 0)), at(C, waist, [x, -0.6, 5.4]), [0, 0, 0], [2, 2.6, 1.5], LEATHER, { group: 4, tex: (o) => (o.nz > 0.5 ? (o.y > 0.7 ? void (o.l += 0.2) : o.y > -0.1 ? void (o.l -= 0.2) : undefined) : undefined) });
  // Bauch: drei geschobene Platten, darüber der Brustpanzer, hinten das Gegenstück
  p.ball(C, waist, [0, 5.4, 0.2], [9, 6.4, 7.1], PLATE, {
    group: 5,
    clip: (_x, y, z) => z > -1 && y > -4.4,
    tex: plate(3, worn, (o) => {
      const f = (o.y + 20) / 2.5;
      const r = f - Math.floor(f);
      if (r < 0.2) return PLATE[0];
      if (r > 0.75) o.l += 0.12;
    }),
  });
  p.ball(C, waist, [0, 13.2, 0.2], [10.4, 7.3, 8.3], PLATE, { group: 6, tex: cuirass(worn), clip: (x, y, z) => z > -0.6 && y > -5.6 && Math.abs(x) < 9.6 });
  p.ball(C, waist, [0, 12.6, -0.4], [10, 7.4, 7.4], PLATE, { group: 6, tex: plate(4, 0), clip: (_x, y, z) => z < 0.4 && y > -5.8 });

  // ================================================================ Auf dem Rücken: das Werkzeug
  p.box(C, waist, [0, 11.4, -8.6], [6.4, 7, 2.8], SUIT, {
    group: 7,
    tex: (o) => {
      if (o.nz < -0.5) {
        // Lüftungsschlitze oben, unten ein Warnschild
        if (o.y > 2.6 && o.y < 5.6 && Math.abs(o.x) < 4.6) return Math.floor(o.y + 20) % 2 ? SUIT[0] : SUIT[4];
        if (o.y < -4.2 && o.y > -6.2) return hazard(o, 0.6);
      }
      if (Math.abs(o.x) > 5.4 || Math.abs(o.y) > 6.2) o.l += 0.14;
    },
  });
  for (const x of [-3, 3]) {
    // Sprengladungen mit Zünder
    p.box(C, waist, [x, 10.2, -12.2], [2.3, 2.4, 1.2], ROPE, { group: 8, tex: (o) => (o.nz < -0.5 ? (Math.abs(o.x) < 0.7 && Math.abs(o.y) < 0.7 ? (q.off > 0.5 ? SHELL[1] : LED) : Math.abs(o.y) > 1.2 && Math.abs(o.y) < 1.9 ? SUIT[1] : undefined) : undefined) });
  }
  // der Vorschlaghammer, schräg über den Rücken; sein Kopf ragt über die linke Schulter
  const h0 = at(C, waist, [-8.4, 1.6, -12.4]),
    h1 = at(C, waist, [9.4, 25, -10.4]);
  p.limb(h0, h1, 1.25, 1.15, fw, WOOD, { group: 9, tex: (o) => (o.t < 0.2 ? (Math.floor(o.y * 0.7) % 2 ? SHELL[1] : SHELL[2]) : undefined) });
  p.box(times(C, rot(0, 0, -37)), h1, [0, 0, 0], [5, 2.7, 2.7], STEEL, { group: 9, tex: (o) => (Math.abs(o.x) > 3.8 ? void (o.l += 0.2) : Math.abs(o.x) < 1.1 ? STEEL[1] : noise(Math.floor(o.x + 9), Math.floor(o.y + 9)) > 0.8 ? void (o.l -= 0.16) : undefined) });
  // Seilrolle an der Hüfte
  p.ball(H, hip, [8.6, -0.6, -2.6], [2, 4.4, 4.2], ROPE, { group: 25, tex: (o) => (Math.hypot(o.y, o.z) < 1.5 ? SUIT[0] : Math.sin(Math.atan2(o.y, o.z) * 9 + Math.hypot(o.y, o.z) * 2) > 0.2 ? void (o.l -= 0.2) : undefined) });

  // ================================================================ Schultern
  for (const s of [1, -1]) {
    const o = at(C, waist, [12 * s, 17.4, 0]);
    const R = times(C, rot(0, 0, s * 12));
    p.ball(R, o, [0.6 * s, -2.6, 0], [6, 5, 6], PLATE, { group: 11, tex: plate(9 + s, worn), clip: (_x, y) => y > -2.4 });
    p.ball(R, o, [0, 0.4, 0], [6.5, 5.3, 6.6], PLATE, {
      group: 12,
      clip: (_x, y) => y > -2.2,
      tex: plate(11 + s, worn, (t) => {
        if (t.y < -1.1) return t.y < -1.8 ? PLATE[1] : void (t.l += 0.2);
        // links der doppelte Winkel der Bande
        if (s > 0 && t.nx > 0.1) {
          const u = t.y - Math.abs(t.z) * 0.8;
          if (Math.abs(t.z) < 4 && ((u > 0.4 && u < 1.7) || (u > 2.6 && u < 3.8))) return HAZARD[t.l > 0.5 ? 3 : 2];
        }
        if (s < 0 && Math.abs(t.z) < 1.3 && t.nx < 0.2) return hazard(t, 0.7);
      }),
    });
  }

  // ================================================================ Kopf
  p.limb(at(C, waist, [0, 18, 0]), at(N, neck, [0, 4, 0.4]), 4.4, 4.2, [0, 0, 1], SUIT, { group: 13 });
  p.ball(C, waist, [0, 20.2, -0.6], [7.8, 4.4, 7.4], PLATE, { group: 14, clip: (_x, y, z) => y > -3 && !(z > 1 && y > 0.6) && y < 3, tex: plate(14, 0, (o) => (o.y > 2.1 ? void (o.l += 0.2) : undefined)) });
  p.ball(N, neck, [0, 7, 0.2], [5.9, 6.5, 6.3], PLATE, { group: 15, tex: plate(15, worn, (o) => (Math.abs(o.y - 1) < 0.5 && o.nz < 0.3 ? PLATE[1] : undefined)) });
  // Grat über dem Scheitel, Schirm über dem Schlitz
  p.box(N, neck, [0, 12.8, -0.2], [0.8, 1.1, 4.8], PLATE, { group: 15, tex: (o) => void (o.l += 0.12) });
  p.ball(N, neck, [0, 5.6, 2], [5.1, 5.6, 5.8], PLATE, { group: 16, tex: visor(q.off, worn), clip: (_x, y, z) => z > 0.6 && y < 4.2 });
  p.ball(N, neck, [0, 9.9, 1.4], [5.7, 0.9, 6.2], PLATE, { group: 17, tex: (o) => void (o.l += 0.1) });
  // Atemmaske: zwei Filter, dazwischen das Ventil, Schläuche über die Schulter
  p.ball(N, neck, [0, 1.8, 5.6], [2.6, 2.6, 2.4], SUIT, { group: 18, tex: (o) => (o.nz > 0.7 && Math.hypot(o.x, o.y) < 1 ? STEEL[Math.floor(o.y * 2 + 20) % 2 ? 5 : 1] : undefined) });
  for (const s of [1, -1]) {
    const F = times(N, rot(34 * s, 26, 0));
    p.tube(F, at(N, neck, [3 * s, 1.6, 5.8]), [0, 0, 1.4], 2.2, 1.6, SUIT, { group: 19, tex: (o) => (o.nz > 0.7 ? (Math.hypot(o.x, o.y) > 1.5 ? FILTER[2] : Math.floor(o.x + 20) % 2 ? SUIT[0] : SUIT[3]) : o.z > 0.4 ? void (o.ramp = FILTER) : undefined) });
    let a = at(N, neck, [4.2 * s, 2, 4]);
    const way = [at(N, neck, [6.8 * s, 0.6, 2]), at(C, waist, [7.6 * s, 20.6, -1.6]), at(C, waist, [5.6 * s, 19.6, -7])];
    way.forEach((b, i) => {
      p.limb(a, b, 1.25, 1.25, fw, SUIT, { group: 26, tex: (o) => void (o.l += Math.floor(o.y * 0.8 + i + 20) % 2 ? 0.16 : -0.1) });
      a = b;
    });
  }
  // Helmlampe
  p.tube(N, neck, [-5.6, 10.4, 2.4], 1.7, 1.9, SUIT, { group: 24, tex: (o) => (o.nz > 0.7 ? (Math.hypot(o.x, o.y) > 1.2 ? STEEL[5] : q.off > 0.5 || worn ? GLASS[1] : LAMP) : undefined) });

  // ================================================================ Flinte und Arme
  shotgun(p, G, g, q);
  p.muzzle = at(G, g, [0, 2.9, 28]);
  p.flame = q.fire ? { at: p.muzzle, dir: turn(G, [0, 0, 1]), size: 15 + (q.fire % 2) * 2, shape: q.fire - 1 } : null;
  if (q.trail) {
    for (let i = 0; i <= 10; i++) {
      const o = bones(between(q.trail, q, i / 10), BUILD);
      p.smear.push([at(o.G, o.g, [0, 0, -3]), at(o.G, o.g, [0, -2.6, -14.5])]);
    }
    p.smearCols = SMEAR;
  }
  for (const { s, left, sh, e, hand, M } of B.arms) {
    const gr = left ? 40 : 50;
    p.limb(sh, e, 4.7, 4.1, fw, SUIT, { group: gr, tex: weave });
    const E = kneeAxes(sh, e, hand, fw);
    p.ball(E, e, [0, 0, -1.6], [3.7, 3.6, 3.4], PLATE, { group: gr + 2, tex: plate(20 + s, worn) });
    // Armschiene mit zwei Riemen
    p.limb(mix(e, hand, 0.14), mix(e, hand, 0.82), 4.1, 3.5, fw, PLATE, { group: gr + 3, tex: plate(22 + s, worn, (o) => (Math.abs(o.t - 0.24) < 0.06 || Math.abs(o.t - 0.78) < 0.06 ? LEATHER[o.nz > 0.5 ? 4 : 2] : undefined)) });
    p.ball(M, hand, [0, 0, 0], [3.2, 3.4, 3.2], LEATHER, { group: gr + 1, tex: (o) => (o.y > 0.8 ? void ((o.ramp = PLATE), Math.floor(o.x + 20) % 2 ? (o.l -= 0.15) : 0) : undefined) });
  }

  // ================================================================ Treffer
  if (q.spray > 0) spray(p, C, at(C, waist, [q.spray > 0.45 ? 3 : -3, 13, 8.6]), q.spray, q.off < 0.5 ? 11 : 20);
  if (q.hurt > 0) {
    p.wounds.push({ at: at(C, waist, [-2.4, 11, 8]), r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, [3.6, 6, 7]), r: q.hurt * 0.7 }, { at: at(N, neck, [3, 3, 6]), r: q.hurt * 0.5 });
  }
  return p;
}

/** Vorderschaftrepetierflinte: der Lauf zeigt nach +z, der Griff sitzt im Ursprung. `slide` zieht den Vorderschaft zurück. */
function shotgun(p: Puppet, G: M3, g: V3, q: Pose): void {
  const group = 60;
  const o = (x: number, y: number, z: number): V3 => at(G, g, [x, y, z]);
  const up = turn(G, [0, 1, 0]);
  p.box(G, g, [0, 1.4, 3.4], [1.8, 2.6, 5.4], GUN, {
    group,
    tex: (s) => {
      // rechts das Auswurffenster, links drei Patronen im Halter
      if (s.nx < -0.5 && s.y > -0.4 && s.y < 1.4 && s.z > -1.6 && s.z < 2.6) return q.slide > 0.6 ? SHELL[2] : GUN[q.slide > 0.2 ? 0 : 1];
      if (s.nx > 0.5 && s.z > -3.4 && s.z < 2.6) return Math.floor(s.z * 0.5 + 20) % 2 ? (s.y < -1 ? BRASS[2] : SHELL[2]) : GUN[1];
      if (s.y > 1.7) s.l += 0.14;
    },
  });
  // Lauf mit Hitzeschild, Magazinrohr, Mündung
  p.tube(G, g, [0, 2.9, 17.6], 1.75, 9, GUN, { group, tex: (s) => (s.ny > 0.3 && s.z < 6 && Math.floor(s.z * 0.6 + 20) % 2 ? GUN[0] : undefined) });
  p.tube(G, g, [0, -0.2, 16], 1.3, 8, GUN, { group });
  p.tube(G, g, [0, 2.9, 26.8], 2.4, 1.3, GUN, { group: group + 1, tex: (s) => (s.nz > 0.7 ? (Math.hypot(s.x, s.y) < 1.55 ? 0x040406 : GUN[s.y > 0 ? 6 : 4]) : undefined) });
  p.box(G, g, [0, 5.4, 25.6], [0.5, 1, 0.6], BRASS, { group });
  // Vorderschaft aus Holz mit Rillen
  p.tube(G, g, [0, -0.4, 14.6 - 5.4 * q.slide], 2.5, 3.6, WOOD, { group: group + 2, tex: (s) => (Math.floor(s.z * 0.9 + 20) % 2 ? void (s.l -= 0.17) : void (s.l += 0.05)) });
  // Griff und Schaft
  p.box(times(G, rot(0, 22, 0)), g, [0, -2.6, -1.4], [1.4, 3.2, 1.7], WOOD, { group: group + 3 });
  p.limb(o(0, 0.6, -1.6), o(0, -1.6, -11), 1.8, 2.4, up, WOOD, { group: group + 3, tex: (s) => (Math.sin(s.x * 2 + s.y * 0.5) > 0.7 ? void (s.l -= 0.12) : undefined) });
  p.box(times(G, rot(0, -8, 0)), o(0, -1.8, -12.8), [0, 0, 0], [1.7, 3.8, 1], VEST, { group: group + 4 });
}

// ---------------------------------------------------------------- Bewegungen

/** die Flinte aufrecht an der rechten Hüfte, die Linke hängt */
const UPRIGHT: Part = { gp: [-9.4, 3.4, 5.4], gr: [-8, -80, 6], al: 0, hm: 1, el: [1, -0.3, -0.7], er: [-1, -0.4, -0.7] };

const guard = (f: number): Pose => {
  const b = [0, 0.6, 1, 0.45, 0.2, 0.2][f];
  const look = f === 4 ? 38 : f === 5 ? -36 : 0;
  return pose(UPRIGHT, {
    hip: [0.6, 27.6 + b * 0.2, 0],
    hr: [-6, 0, 2],
    cr: [2 + look * 0.2, 5 - b * 3, -3],
    nr: [4 + look, 1 - b * 2, 0],
    fl: [6.4, 4, 2.4],
    fr: [-6, 4, -1.4],
    tl: [22, 0, 0],
    tr: [-26, 0, 0],
    gp: [-9.4, 3.4 + b * 0.5, 5.4],
    hl: [12.4, -2.6 + b * 0.6, 2.6],
    wave: b * 0.3,
  });
};

const patrol = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return pose({
    hip: [1.4 * w, 26.8 - 1 * c, 0],
    hr: [-7 * s, 4, 5 * w],
    cr: [10 * s, 6 + c, -8 * w],
    nr: [-4 * s, -4, 3 * w],
    fl: [5.2, L[1], L[0]],
    fr: [-5.2, R[1], R[0]],
    tl: [16, L[2], 0],
    tr: [-16, R[2], 0],
    // die Flinte quer vor dem Bauch, Mündung gesenkt
    gp: [-6.4, 5 + 0.5 * c, 6.8],
    gr: [52, 24 + 3 * c, 0],
    el: [1, -0.5, -0.3],
    er: [-1, -0.5, -0.6],
    wave: ph,
  });
};

/** Fußbahn des Sturmschritts: weit, wuchtig, mit der ganzen Sohle */
const STOMP = [
  [0, 14.6, 5, -18],
  [0.09, 9.2, 4, 0],
  [0.33, -4.8, 4, 4],
  [0.5, -14.6, 5.8, 26],
  [0.62, -15.4, 10, 48],
  [0.77, -3, 12.4, 26],
  [0.9, 10.6, 9.4, -14],
];
const assault = (ph: number): Pose => {
  const L = loop(STOMP, ph),
    R = loop(STOMP, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.1);
  return pose({
    hip: [1.2 * w, 25.6 - 1.7 * c, 0],
    hr: [-10 * s - 8, 12, 4 * w],
    cr: [13 * s - 4, 13 - 2 * c, -7 * w],
    nr: [-4 * s + 11, -18, 3 * w],
    fl: [4.8, L[1], L[0]],
    fr: [-4.8, R[1], R[0]],
    tl: [10, L[2], 0],
    tr: [-14, R[2], 0],
    kl: [0.35, 0, 1],
    kr: [-0.35, 0, 1],
    // die Flinte im Anschlag an der Hüfte
    gp: [-7.4, 5.4 + 0.8 * c, 4.6],
    gr: [24, -2 + 5 * c, 0],
    el: [1, -0.5, -0.1],
    er: [-1, 0, -0.9],
    wave: ph * 2,
  });
};

/** Breit hingestellt, die Flinte an der Schulter. low = 1: die Mündung gesenkt */
const brace = (low: number, o: Part = {}): Pose =>
  pose(
    {
      hip: [-0.6, 25, -1],
      hr: [-28, 6, 0],
      cr: [-10, 11, 2],
      nr: [32, -8, 8],
      fl: [6, 4, 8],
      fr: [-6.4, 4, -7],
      tl: [8, 0, 0],
      tr: [-44, 0, 0],
      kl: [0.4, 0, 1],
      kr: [-0.6, 0, 1],
      gm: 1,
      gp: [-6.8, 11 - low * 3.4, 7],
      gr: [low * 8, low * 17, 0],
      el: [0.7, -1, 0.1],
      er: [-1, -0.3, -0.3],
    },
    o,
  );
const AIMED = brace(0);
const KICKED = brace(0, { hip: [-0.6, 25.4, -3.4], hr: [-32, -2, 0], cr: [-14, -4, 4], nr: [36, 4, 6], fl: [6, 5, 7], tl: [8, -10, 0], gp: [-6.6, 12.6, 2.6], gr: [-4, -20, 0] });

// ---- Kolbenstoß: er holt mit dem ganzen Oberkörper aus und rammt den Schaft nach vorn
const COCKED = pose({ hip: [-1.2, 25.4, -2.6], hr: [-34, 3, 0], cr: [-38, 4, 7], nr: [58, -6, 0], fl: [6, 5, 8], tl: [6, -10, 0], fr: [-6.4, 4, -7], tr: [-50, 0, 0], kl: [0.4, 0, 1], kr: [-0.6, 0, 1], gp: [-8, 8.6, 2], gr: [-6, -66, 0], el: [0.7, -0.5, 0.6], er: [-1, 0, -0.7] });
const SWING = pose(COCKED, { hip: [-0.2, 24.6, 1], hr: [-12, 10, 0], cr: [-8, 12, 2], nr: [18, -14, 0], fl: [6, 4, 11], tl: [4, 0, 0], tr: [-34, 14, 0], fr: [-6, 4.6, -8], gp: [-5, 9.4, 8.4], gr: [0, -112, 0] });
const RAMMED = pose(COCKED, { hip: [0.8, 23.4, 4], hr: [12, 17, 0], cr: [20, 18, -5], nr: [-26, -24, 0], fl: [6, 4, 13], tl: [4, 0, 0], tr: [-14, 32, 0], fr: [-5.6, 5.6, -9], gp: [0.4, 13, 10], gr: [28, -168, 0], el: [0.9, 0.3, 0.2], er: [-1, 0.1, 0.4] });

// ---- Treffer: er zuckt nur; von den Platten springen Funken
const HIT_R = brace(0.7, { hr: [-38, 1, 3], cr: [-20, 3, 6], nr: [40, 2, 8], hip: [-0.2, 25.2, -2.6] });
const HIT_L = brace(0.7, { hr: [-14, 1, -3], cr: [8, 3, -5], nr: [8, 2, -8], hip: [-1, 25.2, -2.6] });
const HIT_H = brace(0.8, { hr: [-26, -1, 0], cr: [-10, -3, 2], nr: [34, -26, 14], hip: [-0.6, 25.3, -2.8] });

// ---------------------------------------------------------------- Sterben (die Rüstung ist dann immer hin)
const WRECK: Part = { ...LIMP, worn: 1 };
/** Auf die Knie: erst das eine, dann das andere; er kniet einen Augenblick – und kippt wie ein Baum aufs Visier */
const FELLED: Key[] = [
  [0, pose({ hip: [0.6, 25, -3.6], hr: [-20, -6, 3], cr: [-10, -8, 6], nr: [20, 20, 10], fl: [6, 4, 7], fr: [-6.4, 4, -8], tl: [10, 0, 0], tr: [-40, 0, 0], ...WRECK, off: 0, ar: 0.7, gp: [-11, 33, 9], gr: [-14, -20, 0], hl: [14, 38, 8], hd: [-13, 36, 6], hurt: 3, spray: 0.6 })],
  [1.4, pose({ hip: [0.4, 19.6, -2], hr: [-10, 8, -4], cr: [-6, 24, 4], nr: [8, 22, 0], fl: [6, 4, 6], fr: [-6, 3.4, -12], tl: [10, 0, 0], tr: [-14, 70, 0], ...WRECK, off: 0, gp: [-17, 16, 12], gr: [10, 30, 40], hl: [4, 30, 11], hd: [-13, 20, 7], hurt: 4, spray: 1 })],
  [2.8, pose({ hip: [0, 15.6, -2.6], hr: [-4, 4, 0], cr: [-4, 22, -4], nr: [6, 26, 6], fl: [6, 3.4, -12], fr: [-6.2, 3.4, -13], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...WRECK, gp: [-20, 2, 13], gr: [30, 0, 90], hl: [6, 20, 9], hd: [-13, 13, 6], hurt: 5 })],
  [6, pose({ hip: [0, 15.4, -3], hr: [-2, -4, 2], cr: [0, 8, 5], nr: [-6, 34, 12], fl: [6, 3.4, -12], fr: [-6.2, 3.4, -13], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...WRECK, gp: [-20, 2, 13], gr: [30, 0, 90], hl: [13, 12, 4], hd: [-14, 11, 3], hurt: 5.6 })],
  [7.2, pose({ hip: [0, 14, -1], hr: [0, 36, 2], cr: [0, 12, 4], nr: [-6, 24, 6], fl: [6, 3.4, -14], fr: [-6.4, 3.4, -15], tl: [8, 96, 0], tr: [-10, 96, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...WRECK, gp: [-20, 2, 13], gr: [30, 0, 90], hl: [15, 14, 14], hd: [-16, 13, 13], hurt: 5.6 })],
  [8, pose({ hip: [0, 9.6, 0], hr: [0, 80, 0], cr: [0, 4, 0], nr: [10, -8, 0], fl: [6, 4, -20], fr: [-6.4, 4, -21], tl: [8, 118, 0], tr: [-10, 118, 0], ...WRECK, gp: [-20, 2, 13], gr: [30, 0, 90], hl: [17, 4, 22], hd: [-18, 4, 26], hurt: 6 })],
  [8.6, pose({ hip: [0, 8.4, 0], hr: [0, 84, 0], cr: [0, 3, 0], nr: [18, -12, 0], fl: [6.4, 6, -21], fr: [-7, 7, -21], tl: [10, 124, 0], tr: [-14, 124, 0], ...WRECK, gp: [-20, 2, 13], gr: [30, 0, 90], hl: [18, 3, 20], hd: [-17, 3, 30], hurt: 6.4 })],
  [10, pose({ hip: [0, 6.8, 0], hr: [0, 88, 0], cr: [0, 1, 0], nr: [34, -10, 0], fl: [7.4, 3.6, -23], fr: [-9, 3.6, -20], tl: [22, 126, 0], tr: [-40, 122, 0], kl: [0.5, 0, 0.8], kr: [-0.9, 0, 0.6], ...WRECK, gp: [-20, 2, 13], gr: [30, 0, 90], hl: [18, 2.4, 14], hd: [-13, 2.4, 38], hurt: 7 })],
];
/** Rückwärts: zwei taumelnde Schritte, mit den Armen rudernd, dann schlägt er auf sein Werkzeug */
const TOPPLED: Key[] = [
  [0, pose({ hip: [0.4, 25.6, -3.4], hr: [-22, -10, 4], cr: [-12, -14, 6], nr: [20, 20, 8], fl: [6, 5, 7], fr: [-6, 4, -7], tl: [10, -14, 0], tr: [-36, 0, 0], ...WRECK, off: 0, ar: 0.5, gp: [-13, 38, 9], gr: [-20, -40, 0], hl: [16, 40, 9], hd: [-15, 40, 4], hurt: 3.4, spray: 0.7 })],
  [1.5, pose({ hip: [1.4, 25, -9], hr: [-8, -16, -6], cr: [6, -14, -6], nr: [0, 18, -8], fl: [6.6, 8, -2], fr: [-5.6, 4, -13], tl: [16, 6, 0], tr: [-26, 6, 0], ...WRECK, gp: [-21, 34, 9], gr: [-60, -30, 60], hl: [19, 44, -3], hd: [-18, 36, -13], hurt: 4, spray: 1.1 })],
  [3, pose({ hip: [-1.2, 22.4, -16], hr: [4, -30, 6], cr: [4, -14, 4], nr: [0, 24, 6], fl: [6, 4, -14], fr: [-6.4, 8, -10], tl: [12, 0, 0], tr: [-20, -24, 0], ...WRECK, gp: [-26, 14, 8], gr: [-100, 10, 120], hl: [17, 36, -22], hd: [-19, 44, -14], hurt: 4.6 })],
  [4.4, pose({ hip: [0, 13.6, -21], hr: [0, -64, 2], cr: [0, -6, 0], nr: [0, 24, 0], fl: [6, 5, -6], fr: [-6.4, 17, -2], tl: [12, -34, 0], tr: [-14, -70, 0], ...WRECK, gp: [-28, 2, 8], gr: [-120, 0, 90], hl: [19, 24, -36], hd: [-19, 28, -34], hurt: 5.4 })],
  [5.2, pose({ hip: [0, 8.6, -22], hr: [0, -84, 0], cr: [0, 2, 0], nr: [0, 20, 0], fl: [7, 20, -2], fr: [-7, 25, -5], tl: [14, -80, 0], tr: [-16, -90, 0], ...WRECK, gp: [-28, 2, 8], gr: [-120, 0, 90], hl: [21, 8, -36], hd: [-21, 9, -38], hurt: 6 })],
  [6.2, pose({ hip: [0, 9.6, -22], hr: [0, -80, 0], cr: [0, 5, 0], nr: [0, 26, 0], fl: [8, 7, 1], fr: [-8, 6, 0], tl: [22, -74, 0], tr: [-26, -74, 0], ...WRECK, gp: [-28, 2, 8], gr: [-120, 0, 90], hl: [22, 7, -30], hd: [-22, 6, -40], hurt: 6.4 })],
  [7.6, pose({ hip: [0, 7.6, -22], hr: [0, -83, 0], cr: [0, 0, 0], nr: [30, 8, 0], fl: [10, 3.6, 1], fr: [-7.4, 4, -8], tl: [40, -80, 0], tr: [-30, -30, 0], kl: [0.8, 0, 0.5], kr: [-0.5, 0, 1], ...WRECK, gp: [-28, 2, 8], gr: [-120, 0, 90], hl: [20, 3, -27], hd: [-15, 3, -45], hurt: 7 })],
];
/** Von einer Explosion erfasst: selbst ihn hebt es aus den Stiefeln */
const BLASTED: Key[] = [
  [0, pose({ hip: [0, 28, -3], hr: [-10, -18, 5], cr: [-6, -16, 0], nr: [0, 22, 0], fl: [6, 9, 9], fr: [-6, 6, 3], tl: [8, -20, 0], tr: [-10, 0, 0], ...WRECK, hl: [16, 46, 11], hd: [-16, 46, 9], gp: [-14, 46, 11], gr: [-20, -50, 20], hurt: 4, spray: 0.7 })],
  [1.4, pose({ hip: [0, 32, -11], hr: [-14, -56, 8], cr: [0, -20, 4], nr: [0, 30, 0], fl: [7, 25, 11], fr: [-5, 18, 9], tl: [10, -60, 0], tr: [-10, -40, 0], ...WRECK, hl: [18, 50, -3], hd: [-17, 54, -4], gp: [-22, 58, 9], gr: [-60, -120, 120], hurt: 5, spray: 1.4 })],
  [2.8, pose({ hip: [0, 27, -20], hr: [-18, -96, 6], cr: [0, -10, 0], nr: [0, 16, 0], fl: [7, 38, -2], fr: [-6, 32, 3], tl: [10, -110, 0], tr: [-10, -90, 0], ...WRECK, hl: [20, 36, -28], hd: [-19, 40, -30], gp: [-28, 38, 7], gr: [-110, -230, 200], hurt: 5.6 })],
  [4, pose({ hip: [0, 9.6, -27], hr: [-20, -90, 0], cr: [0, 4, 0], nr: [0, 22, 0], fl: [8, 30, -13], fr: [-7, 27, -8], tl: [12, -110, 0], tr: [-14, -100, 0], ...WRECK, hl: [23, 9, -40], hd: [-22, 10, -44], gp: [-32, 14, 5], gr: [-160, -310, 240], hurt: 6 })],
  [5, pose({ hip: [0, 11, -29], hr: [-22, -78, 0], cr: [0, 6, 0], nr: [0, 26, 0], fl: [9, 15, -6], fr: [-8, 12, -5], tl: [20, -90, 0], tr: [-22, -84, 0], ...WRECK, hl: [24, 9, -34], hd: [-22, 7, -48], gp: [-34, 2, 4], gr: [-180, -360, 270], hurt: 6.4 })],
  [6.4, pose({ hip: [0, 7.6, -30], hr: [-24, -83, 0], cr: [0, 0, 0], nr: [-34, 8, 0], fl: [12, 3.6, -8], fr: [-6, 3.8, -13], tl: [44, -80, 0], tr: [-24, -40, 0], kl: [0.8, 0, 0.5], kr: [-0.4, 0, 1], ...WRECK, hl: [22, 3, -33], hd: [-13, 3, -54], gp: [-34, 2, 4], gr: [-186, -360, 270], hurt: 7 })],
];

function moves(): Partial<Record<MoveName, Move>> {
  const low = brace(0.75);
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(patrol) },
    rennen: { dirs: 8, poses: eight(assault) },
    bereit: { dirs: 3, poses: [low, brace(0.75, { cr: [-10, 8.6, 2], gp: [-6.6, 9.1, 7] })] },
    zielen: { dirs: 3, poses: [between(low, AIMED, 0.5), brace(-0.15), AIMED, brace(0, { cr: [-10, 12, 2], nr: [33, -12, 8], hip: [-0.6, 24.6, -0.8] })] },
    feuer: { dirs: 3, poses: [pose(AIMED, { hip: [-0.6, 25, -2], gp: [-6.8, 11.4, 5.4], gr: [-1, -5, 0], fire: 1 }), pose(KICKED, { gr: [-3, -13, 0], fire: 2 }), KICKED, between(KICKED, AIMED, 0.5)] },
    // durchladen: Vorderschaft zurück (die Hülse springt heraus), wieder vor
    laden: {
      dirs: 3,
      poses: [
        brace(0.35, { cr: [-8, 8, 2], gr: [6, 2, 10], slide: 0.5 }),
        brace(0.4, { cr: [-4, 5, 0], gr: [10, 2, 16], gp: [-6.8, 8.6, 5.4], slide: 1 }),
        brace(0.4, { cr: [-10, 9, 3], gr: [6, 4, 12], gp: [-6.8, 9, 7.4], slide: 0.35 }),
        brace(0.55, { slide: 0 }),
      ],
    },
    hoch: { dirs: 3, poses: [between(pose(low, { gm: 0, gp: [-7, 8, 6], gr: [30, -10, 0] }), COCKED, 0.55), COCKED, pose(COCKED, { cr: [-43, 3, 8], hr: [-37, 3, 0], gr: [-8, -60, 0] })] },
    hieb: { dirs: 3, poses: [pose(SWING, { trail: COCKED }), pose(RAMMED, { trail: SWING }), pose(RAMMED, { hip: [0.9, 23.2, 4.4], gr: [32, -174, 0] }), between(RAMMED, COCKED, 0.4), between(RAMMED, COCKED, 0.8)] },
    treffer: { dirs: 8, poses: [pose(HIT_R, { spray: 0.4 }), between(HIT_R, low, 0.55), pose(HIT_L, { spray: 0.5 }), between(HIT_L, low, 0.55), pose(HIT_H, { spray: 0.4 }), between(HIT_H, low, 0.5)] },
    todR: { dirs: 5, poses: film(TOPPLED, [0, 0.8, 1.5, 2.3, 3, 3.7, 4.4, 5.2, 5.7, 6.2, 6.9, 7.6]) },
    todK: { dirs: 5, poses: film(FELLED, [0, 0.7, 1.4, 2.1, 2.8, 4, 5, 6, 6.6, 7.2, 7.6, 8, 8.6, 9.2, 10]) },
    todX: { dirs: 5, poses: film(BLASTED, [0, 0.7, 1.4, 2.1, 2.8, 3.4, 4, 5, 5.7, 6.4]) },
  };
}

export const BRECHER = new Figur('br', { rennen: 1.22, gehen: 0.7 }, moves, dress);
