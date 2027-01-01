// Die elf Waffen des klassischen Arsenals, wie man sie in der Hand eines anderen sieht: klein, aus ein paar Körpern, aber jede mit ihrem eigenen
// Umriss. In der eigenen Hand sehen sie aus wie in art/waffen/arsenal/; hier muss man auf zwanzig Schritt erkennen, was einer trägt, denn danach
// richtet sich, ob man auf ihn zu- oder vor ihm davonläuft.
//
// Raum der Waffe: der Griff sitzt im Ursprung, der Lauf zeigt nach +z, y ist oben. Jede gibt ihre Mündung zurück.
import { emi, ramp, type Col } from '../gfx/pix';
import type { WaffenId } from '../game/data/arsenal';
import { at, TAU } from './figur';
import { add, mul, noise, rot, times, type M3, type Puppet, type Spot, type V3 } from './puppe';

/** In dieser Reihenfolge trägt der Söldner sie (Figur.faces): Die wievielte es ist, steht in den unteren vier Bits von Pose.stowed */
export const TRAEGT: readonly WaffenId[] = ['machete', 'pistole', 'uzi', 'flinte', 'doppelflinte', 'chaingun', 'plasma', 'plasmagewehr', 'granatwerfer', 'raketenwerfer', 'laser'];

/** Wo die Linke zufasst */
export const LINKS: readonly V3[] = [
  [0, 0, 0],
  [1.6, -1.6, 0.6],
  [1.4, 0.6, 8],
  [0.6, 0, 17],
  [0.8, 0.2, 14],
  [1.2, 9.4, 7],
  [1, -1, 13],
  [0.8, 0.2, 15],
  [0.8, -2.4, 15],
  [1, -2, 9],
  [0.8, -0.6, 14],
];

const STAHL = ramp('#07080c', '#14171e', '#272d37', '#414a57', '#65707e', '#929da9', '#c6ced4');
const SCHWARZ = ramp('#060608', '#101116', '#1d2027', '#2f343d', '#484f5a', '#6a727d');
const HOLZ = ramp('#140a06', '#2f180c', '#542d15', '#7c4722', '#a36533', '#c78a4e');
const MESSING: Col[] = ramp('#2c1a08', '#5e3c10', '#946720', '#c89a38', '#f0d478');
const OLIV = ramp('#0c0f0a', '#1d2417', '#333e25', '#4f5d37', '#71804e', '#98a570');
const KNOCHEN = ramp('#2a2018', '#57452f', '#8a734e', '#b89f72', '#dccb9c', '#f4ead0');
const BLUT = ramp('#1a0306', '#3c080c', '#6a1013', '#9a1c1a', '#c73a28');
const LOCH: Col = 0x040406;
const GLUT: Col[] = [emi('#a83408'), emi('#ff8420'), emi('#ffd070'), emi('#fff6d0')];
const PLASMA: Col[] = [emi('#083a54'), emi('#0c86b4'), emi('#34d2ff'), emi('#d4faff')];
const BOLZEN: Col[] = [emi('#151c68'), emi('#2c48d0'), emi('#6c92ff'), emi('#dce8ff')];
const LICHT: Col[] = [emi('#0a4414'), emi('#189a2c'), emi('#56ff62'), emi('#e2ffd8')];

/** Kante oben hell, unten dunkel, dazu eine Rille */
const blech =
  (rille = 99) =>
  (s: Spot): void => {
    if (s.ny > 0.5) s.l += 0.22;
    else if (Math.abs(s.nx) > 0.5 && Math.abs(s.y - rille) < 0.55) s.l -= 0.28;
  };
const maserung = (s: Spot): void => {
  if (Math.sin(s.y * 2.1 + Math.sin(s.z * 0.5) * 1.6) > 0.55) s.l -= 0.18;
};
/** Ein Lauf: vorn ein heller Ring um ein Loch, damit man ihn auch erkennt, wenn er auf einen zeigt */
function lauf(p: Puppet, G: M3, g: V3, x: number, y: number, z0: number, z1: number, r: number, fire: boolean, R: Col[] = STAHL, group = 83): void {
  p.tube(G, g, [x, y, (z0 + z1) / 2], r, (z1 - z0) / 2, R, {
    group,
    tex: (s) => {
      if (s.nz > 0.7) return Math.hypot(s.x, s.y) < r * 0.62 ? (fire ? GLUT[3] : LOCH) : R[R.length - 1];
      if (s.ny > 0.5) s.l += 0.16;
    },
  });
}

/**
 * Zeichnet die w-te (TRAEGT) mit ihrem Griff bei g. fire = sie feuert gerade; dreh = so weit haben sich Läufe oder Trommel gedreht;
 * zug = so weit ist der Vorderschaft zurück (0..1); heiss = so sehr leuchtet, was an ihr leuchtet (0..1)
 */
export function waffe(p: Puppet, w: number, G: M3, g: V3, o: { fire: boolean; dreh: number; zug: number; heiss: number }): V3 {
  const q = (x: number, y: number, z: number): V3 => at(G, g, [x, y, z]);
  const up = G[1];
  const { fire, dreh, heiss } = o;
  const glimm = (c: Col[], k: number): Col => c[Math.max(0, Math.min(3, Math.floor(k + heiss * 1.2)))];
  const griff = (R: Col[], z = -0.6): void => p.box(times(G, rot(0, 14, 0)), g, [0, -2.4, z], [1.3, 3.2, 1.8], R, { group: 82, tex: (s) => (Math.abs(s.nx) > 0.5 && Math.floor(s.y * 0.8 + 20) % 2 ? void (s.l -= 0.16) : undefined) });
  switch (TRAEGT[w]) {
    case 'machete': {
      // ---- Griff mit Leder umwickelt, ein Stichblatt, die Klinge wird nach vorn breiter und ist schräg gekappt
      p.limb(q(0, 0, -4), q(0, 0, 3), 1.35, 1.2, up, HOLZ, { group: 80, tex: (s) => (Math.floor(s.y * 0.7 + 20) % 2 ? void (s.l -= 0.24) : undefined) });
      p.ball(G, q(0, 0, -4.6), [0, 0, 0], [1.6, 1.8, 1.4], MESSING, { group: 81 });
      p.box(G, g, [0, 0, 3.6], [1.3, 2.9, 0.8], MESSING, { group: 81 });
      p.box(G, g, [0, 0.5, 16], [0.75, 3.4, 12], STAHL, {
        group: 83,
        clip: (_x, y, z) => {
          const t = (z + 12) / 24;
          return y > -1.5 - 2 * t && y < 1.6 + 1.2 * t && !(z > 8 && y < -3.4 + (z - 8) * 1.3);
        },
        tex: (s) => {
          const t = (s.z + 12) / 24;
          // geronnenes Blut am vorderen Drittel, in Zungen zum Griff hin
          if (s.z > 2 + 3.4 * Math.sin(s.y * 1.3) && noise(Math.floor(s.z * 0.5 + 40), Math.floor(s.y + 20)) > 0.34) s.ramp = BLUT;
          if (s.y < -0.4 - 2 * t) return STAHL[6];
          if (s.y > 0.9 + 1.2 * t) s.l -= 0.24;
          else s.l += 0.16;
        },
      });
      return q(0, 1, 27);
    }
    case 'pistole': {
      // ---- schwere Armeepistole: kantiger Schlitten, Beingriff
      griff(KNOCHEN);
      p.box(G, g, [0, 1.3, 2.8], [1.2, 1.2, 4.6], SCHWARZ, { group: 81 });
      p.box(G, g, [0, 3.4, 3.6 - (fire ? 2 : 0)], [1.55, 1.5, 6.4], STAHL, {
        group: 83,
        tex: (s) => {
          if (s.nz > 0.7) return Math.hypot(s.x, s.y) < 0.95 ? (fire ? GLUT[3] : LOCH) : STAHL[6];
          if (s.ny > 0.5) s.l += 0.24;
          else if (s.z < -3.4 && Math.floor(s.z * 0.9 + 40) % 2) s.l -= 0.3;
        },
      });
      p.box(G, g, [0, 5.2, 8.6], [0.6, 0.7, 0.8], MESSING, { group: 84 });
      return q(0, 3.4, 11);
    }
    case 'uzi': {
      // ---- ein Blechkasten mit dem Magazin im Griff, das lang nach unten steht
      p.box(G, g, [0, -5, 0], [1.25, 6, 1.9], SCHWARZ, { group: 82, tex: (s) => (s.y < -1 ? void ((s.ramp = STAHL), (s.l += Math.abs(s.y + 3.4) < 0.5 ? -0.3 : 0)) : undefined) });
      p.box(G, g, [0, 2.9, 2.6], [1.9, 2.2, 8], STAHL, { group: 83, tex: blech(-0.8) });
      lauf(p, G, g, 0, 2.9, 10, 16.5, 1.5, fire);
      p.tube(G, g, [0, 2.9, 11.4], 2.1, 0.9, SCHWARZ, { group: 84 });
      p.box(G, g, [0, 5.8, 3 - (fire ? 2 : 0)], [0.9, 0.9, 1.1], STAHL, { group: 84, tex: (s) => void (s.l += 0.24) });
      // die angeklappte Schulterstütze
      p.limb(q(0, 0.2, -5), q(0, -0.2, 8), 0.8, 0.8, up, SCHWARZ, { group: 85 });
      return q(0, 2.9, 17);
    }
    case 'flinte': {
      const zug = o.zug * 5;
      p.box(times(G, rot(0, -11, 0)), q(0, -0.6, -8.4), [0, 0, 0], [1.5, 2.6, 6], HOLZ, { group: 80, tex: maserung, clip: (_x, y, z) => y > -2.8 - z * 0.02 && y < 2.6 - (z > 0 ? z * 0.16 : 0) });
      p.box(times(G, rot(0, -11, 0)), q(0, 0.6, -14.6), [0, 0, 0], [1.6, 3, 0.9], SCHWARZ, { group: 81 });
      griff(HOLZ, -1.6);
      p.box(G, g, [0, 1.8, 2.6], [1.7, 2.4, 5], STAHL, { group: 82, tex: blech(-0.6) });
      lauf(p, G, g, 0, 3, 7, 33, 1.5, fire);
      p.tube(G, g, [0, 0.4, 17.5], 1.25, 10.5, SCHWARZ, { group: 84 });
      p.box(G, g, [0, 0.4, 17.4 - zug], [2, 1.7, 4.2], HOLZ, { group: 85, tex: (s) => (Math.floor(s.z * 0.55 + 20) % 2 ? void (s.l -= 0.3) : undefined) });
      p.tube(G, g, [0, 1.7, 28.6], 2.4, 0.8, STAHL, { group: 86 });
      p.box(G, g, [0, 5, 32], [0.55, 0.8, 0.6], MESSING, { group: 87 });
      return q(0, 3, 34);
    }
    case 'doppelflinte': {
      // ---- zwei Läufe nebeneinander, der Schaft abgesägt
      p.limb(q(0, 1, -1), q(0, -3.6, -6), 1.9, 1.7, up, HOLZ, { group: 80, tex: maserung });
      p.box(G, g, [0, 1.9, 2], [2.9, 2.2, 4], MESSING, { group: 81, tex: (s) => (Math.abs(s.nx) > 0.5 && Math.hypot(s.y, s.z) < 1.3 ? MESSING[1] : blech()(s)) });
      for (const s of [1, -1]) lauf(p, G, g, s * 1.9, 2.8, 5.4, 25, 1.95, fire);
      p.box(G, g, [0, 0.5, 12], [2.5, 1.5, 6], HOLZ, { group: 84, tex: maserung });
      for (const z of [8, 20]) p.box(G, g, [0, 2.8, z], [4, 2.2, 0.7], STAHL, { group: 85 });
      for (const s of [1, -1]) p.limb(q(s * 1.3, 4, -1.6), q(s * 1.5, 6.2, -3), 0.8, 0.8, up, STAHL, { group: 86 });
      return q(0, 2.8, 26);
    }
    case 'chaingun': {
      // ---- sechs Läufe um eine Achse, Kasten, Tragebügel, links hängt der Gurt heraus
      const y = 1.4;
      p.box(G, g, [0, y, -2], [3.4, 3.6, 6.4], SCHWARZ, { group: 80, tex: (s) => (blech(1)(s), Math.abs(s.nx) > 0.5 && Math.abs(Math.abs(s.z) - 4.6) < 0.8 && Math.abs(Math.abs(s.y) - 2.2) < 0.8 ? STAHL[5] : undefined) });
      p.tube(G, g, [0, y, 6], 3.9, 1.7, STAHL, { group: 81 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6 + dreh) * TAU;
        lauf(p, G, g, Math.cos(a) * 2.7, y + Math.sin(a) * 2.7, 7.5, 29, 1.15, fire && i % 2 === 0, i % 2 ? STAHL : SCHWARZ, 82 + (i % 3));
      }
      for (const z of [15, 25.6]) p.tube(G, g, [0, y, z], 4.2, 0.9, MESSING, { group: 86, tex: (s) => (s.nz > 0.7 && Math.hypot(s.x, s.y) < 3 ? SCHWARZ[1] : undefined) });
      for (const z of [2.4, 10]) p.limb(q(0, y + 3, z), q(1.2, 9, z), 0.9, 0.9, up, STAHL, { group: 87 });
      p.limb(q(1.2, 9.2, 1.4), q(1.2, 9.2, 11), 1.25, 1.25, up, HOLZ, { group: 88 });
      let a = q(3.6, 1, -1);
      for (let i = 0; i < 7; i++) {
        const b: V3 = add(a, add(mul(G[0], i < 2 ? 1.6 : 0.1), [0.3 * Math.sin(dreh * TAU + i), i < 2 ? -0.8 : -2.3, 0.3]));
        if (b[1] < 1.2) break;
        p.limb(add(b, mul(G[2], -2)), add(b, mul(G[2], 2)), 1.1, 0.8, up, MESSING, { group: 89 + (i & 1), tex: (s) => (s.t > 0.8 ? STAHL[4] : void (s.l += 0.1)) });
        a = b;
      }
      return q(0, y, 30);
    }
    case 'plasma': {
      // ---- die Plasmakanone: dick und kurz, in der Mitte schwappt die Ladung zwischen vier Rippen, vorn ein weiter Kelch
      griff(SCHWARZ);
      p.box(G, g, [0, 1.6, -4], [2.4, 2.8, 5], STAHL, { group: 80, tex: blech(-1) });
      p.ball(G, g, [0, 2.4, 7], [3.9, 3.9, 6], PLASMA, { group: 81, tex: (s) => glimm(PLASMA, 1.1 + s.f * 1.2 + 0.6 * Math.sin(s.z * 1.3 + dreh * TAU)) });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4 + 0.125) * TAU;
        const x = Math.cos(a),
          y = Math.sin(a);
        p.limb(q(x * 3, 2.4 + y * 3, 0), q(x * 4.4, 2.4 + y * 4.4, 7), 1, 1, up, STAHL, { group: 82 });
        p.limb(q(x * 4.4, 2.4 + y * 4.4, 7), q(x * 3.2, 2.4 + y * 3.2, 14), 1, 1, up, STAHL, { group: 82 });
      }
      p.tube(G, g, [0, 2.4, 15], 3.9, 1.5, SCHWARZ, { group: 83 });
      p.tube(G, g, [0, 2.4, 19], 4.6, 2.8, STAHL, {
        group: 84,
        tex: (s) => {
          const r = Math.hypot(s.x, s.y);
          if (s.nz > 0.7) return r < 3.1 ? (fire ? PLASMA[3] : glimm(PLASMA, r < 1.6 ? 1.6 : 0.6)) : STAHL[6];
          if (Math.abs(s.z) < 0.6) s.l -= 0.3;
        },
      });
      return q(0, 2.4, 22);
    }
    case 'plasmagewehr': {
      // ---- lang und schmal: zwei Schienen, zwischen denen die Bolzen entlanglaufen
      griff(SCHWARZ);
      p.box(G, g, [0, 0.4, -9], [1.3, 2.4, 5], STAHL, { group: 80, tex: blech(-0.8), clip: (_x, y, z) => y > -2.6 + (z + 5) * 0.14 });
      p.box(G, g, [0, 2, 1.6], [2, 2.6, 6.4], SCHWARZ, { group: 81, tex: (s) => (Math.abs(s.nx) > 0.5 && Math.abs(s.y) < 1 && s.z > -2 ? glimm(BOLZEN, s.z % 2 > 0 ? 2 : 1) : blech()(s)) });
      for (const y of [4, 0.2]) p.box(G, g, [0, y, 19], [1.4, 0.95, 11], STAHL, { group: 82, tex: (s) => (s.nz > 0.7 ? STAHL[6] : blech()(s)) });
      p.box(G, g, [0, 2.1, 18], [0.9, 1, 10.5], BOLZEN, { group: 83, tex: (s) => (s.nz > 0.7 && fire ? BOLZEN[3] : glimm(BOLZEN, Math.sin(s.z * 0.9 - dreh * TAU * 2) > 0.2 ? 2.2 : 1)) });
      for (const z of [12, 20, 27]) p.box(G, g, [0, 2.1, z], [2, 3, 0.8], SCHWARZ, { group: 84 });
      p.tube(G, g, [0, 7, 1], 1.5, 4, SCHWARZ, { group: 85, tex: (s) => (s.nz > 0.7 ? BOLZEN[2] : undefined) });
      p.box(G, g, [0, 5.4, 1], [0.8, 0.9, 1.4], STAHL, { group: 86 });
      return q(0, 2.1, 31);
    }
    case 'granatwerfer': {
      // ---- Trommel wie ein großer Revolver, kurzes dickes Rohr
      griff(HOLZ);
      p.box(times(G, rot(0, -9, 0)), q(0, 0.2, -9), [0, 0, 0], [1.4, 2.4, 5.6], HOLZ, { group: 80, tex: maserung });
      p.box(G, g, [0, 4, 3], [1.3, 1.1, 6], STAHL, { group: 81, tex: blech() });
      p.tube(G, g, [0, 1.2, 5.4], 4.7, 3.6, SCHWARZ, {
        group: 82,
        tex: (s) => {
          const a = Math.atan2(s.y, s.x) / TAU + dreh;
          const k = a * 6 - Math.floor(a * 6);
          if (Math.abs(s.nz) > 0.7) return Math.abs(k - 0.5) < 0.3 && Math.hypot(s.x, s.y) > 1.8 ? MESSING[3] : undefined;
          if (k < 0.24) s.l -= 0.34;
          else if (k > 0.5 && k < 0.7) s.l += 0.24;
        },
      });
      lauf(p, G, g, 0, 3, 9, 22, 2.9, fire, STAHL, 83);
      p.tube(G, g, [0, 3, 20.6], 3.5, 1.1, MESSING, { group: 84, tex: (s) => (s.nz > 0.7 && Math.hypot(s.x, s.y) < 2.2 ? (fire ? GLUT[3] : LOCH) : undefined) });
      p.limb(q(0, 0.6, 15), q(0, -3.6, 14.4), 1.3, 1.2, up, HOLZ, { group: 85 });
      return q(0, 3, 23);
    }
    case 'raketenwerfer': {
      // ---- ein Rohr über der Schulter, vorn schaut der Gefechtskopf heraus, hinten der Trichter
      const y = 4.4;
      griff(SCHWARZ);
      p.limb(q(0, -3, 9), q(0, 1, 9), 1.2, 1.2, up, SCHWARZ, { group: 81 });
      p.tube(G, g, [0, y, 1], 3.6, 17, OLIV, {
        group: 82,
        tex: (s) => {
          if (Math.abs(s.z - 9) < 1 || Math.abs(s.z + 6) < 1) s.l -= 0.34;
          else if (Math.abs(s.z + 10.4) < 1.3) s.ramp = KNOCHEN;
          else if (s.ny > 0.6) s.l += 0.12;
        },
      });
      for (let i = 0; i < 3; i++) p.tube(G, g, [0, y, -17 - i * 1.4], 3.8 + i * 0.9, 0.9, SCHWARZ, { group: 83, tex: (s) => (s.nz < -0.7 && Math.hypot(s.x, s.y) < 3.4 ? (fire ? GLUT[2] : LOCH) : undefined) });
      p.tube(G, g, [0, y, 18.6], 4.5, 1.3, STAHL, { group: 84, tex: (s) => (s.nz > 0.7 && Math.hypot(s.x, s.y) < 3.3 ? (fire ? GLUT[3] : LOCH) : undefined) });
      if (!fire) p.ball(G, g, [0, y, 20], [2.5, 2.5, 4], BLUT, { group: 85, tex: (s) => (s.z > 2.4 ? KNOCHEN[5] : Math.abs(s.z - 0.6) < 0.7 ? KNOCHEN[4] : void (s.l += 0.1)) });
      p.box(G, g, [-3.9, y + 2.6, 5], [0.9, 1.8, 1.6], SCHWARZ, { group: 86, tex: (s) => (s.nz > 0.6 ? GLUT[1] : undefined) });
      return q(0, y, 23);
    }
    default: {
      // ---- der Laser: ein Kristall in einem offenen Käfig, hinten Kühlrippen
      griff(SCHWARZ);
      p.box(G, g, [0, 1.6, -3.6], [1.9, 2.5, 4.4], STAHL, { group: 80, tex: blech(-0.9) });
      for (let i = 0; i < 4; i++) p.box(G, g, [0, 5, -6 + i * 2.2], [1.7, 1.4, 0.65], SCHWARZ, { group: 81, tex: (s) => (heiss > 0.5 ? GLUT[0] : void (s.l += 0.1)) });
      p.limb(q(0, 2, 2), q(0, 2, 23), 1.7, 1.4, up, LICHT, { group: 82, tex: (s) => glimm(LICHT, 1 + s.f + 0.5 * Math.sin(s.y * 1.1 + dreh * TAU)) });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3 + 0.25) * TAU;
        p.limb(q(Math.cos(a) * 3, 2 + Math.sin(a) * 3, 1), q(Math.cos(a) * 2.6, 2 + Math.sin(a) * 2.6, 24), 0.95, 0.95, up, STAHL, { group: 83 });
      }
      for (const z of [2, 12, 23]) p.tube(G, g, [0, 2, z], 3.6, 0.9, SCHWARZ, { group: 84, tex: (s) => (Math.abs(s.nz) > 0.7 && Math.hypot(s.x, s.y) < 2 ? LICHT[2] : undefined) });
      p.tube(G, g, [0, 2, 25.6], 2.5, 1.3, MESSING, { group: 85, tex: (s) => (s.nz > 0.7 && Math.hypot(s.x, s.y) < 1.6 ? (fire ? LICHT[3] : LICHT[1]) : undefined) });
      return q(0, 2, 27.4);
    }
  }
}
