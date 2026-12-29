// Die Farbstimmung eines Bildes: Himmel, Nebel, Mond- und Grundlicht der Arena (ArenaDef.theme), darüber der
// Blutmond, dann, was die Mechaniken der Arenen daran drehen (Gewitter, Whiteout, Funkensturm, Alarm, Nebelflut),
// zuletzt die Finsternis.
//
// Von außen: Game.theme(); app/picture.ts reicht das Ergebnis an den Renderer und an Game.draw() weiter.
import type { Game } from '../game';
import type { RGB, Theme } from '../../gfx/renderer';
import { mix3 } from '../common';

/** Blutmond: dorthin wandern Himmel, Nebel und Mondlicht, solange ein Fürst wütet */
const BLOOD_MOON = {
  fog: [0.09, 0.012, 0.03],
  ambient: [0.15, 0.065, 0.085],
  moonCol: [0.34, 0.07, 0.08],
  top: [0.04, 0.0, 0.012],
  horizon: [0.44, 0.03, 0.06],
  auroraA: [1, 0.14, 0.18],
  auroraB: [0.9, 0.1, 0.5],
  moon: [1, 0.2, 0.15],
  moonDark: [0.62, 0.06, 0.08],
  halo: [0.8, 0.1, 0.1],
  ridge: [0.03, 0.004, 0.01],
} satisfies Record<string, RGB>;

/** Farbstimmung der Arena – unter dem Blutmond ins Rote verschoben, in der Finsternis fast schwarz. */
export function themeOf(g: Game): Theme {
  const t = g.watch.theme(g.mist.theme(g.lab.theme(g.hell.theme(g.snow.theme(g.storm.theme(moonTheme(g)))))));
  const dk = g.dark;
  if (dk < 0.004) return t;
  // Finsternis: Himmel, Nebel und Grundlicht versinken; nur was selbst leuchtet, bleibt
  const dim = (c: RGB, by: number): RGB => [c[0] * (1 - by * dk), c[1] * (1 - by * dk), c[2] * (1 - by * dk)];
  const s = t.sky;
  return {
    fog: dim(t.fog, 0.8),
    fogDensity: t.fogDensity * (1 + 0.5 * dk),
    ambient: dim(t.ambient, 0.82),
    moonDir: t.moonDir,
    moonCol: dim(t.moonCol, 0.9),
    glow: t.glow,
    glow2: t.glow2,
    sky: {
      top: dim(s.top, 0.85),
      horizon: dim(s.horizon, 0.9),
      auroraA: dim(s.auroraA, 0.93),
      auroraB: dim(s.auroraB, 0.93),
      // (steht vor dem Mond die schwarze Scheibe, brennt ihr Kranz auch in der Finsternis)
      moon: s.disc?.dark ? s.moon : dim(s.moon, 0.55),
      moonDark: dim(s.moonDark, 0.7),
      halo: dim(s.halo, 0.85),
      ridge: dim(s.ridge, 0.6),
      peaks: s.peaks,
      hell: s.hell,
      disc: s.disc,
    },
    storm: t.storm,
    mist: t.mist,
  };
}

function moonTheme(g: Game): Theme {
  const base = g.arena.def.theme;
  const k = g.moon * 0.85;
  if (k < 0.004) return base;
  const B = BLOOD_MOON,
    s = base.sky;
  return {
    fog: mix3(base.fog, B.fog, k),
    fogDensity: base.fogDensity,
    ambient: mix3(base.ambient, B.ambient, k),
    moonDir: base.moonDir,
    moonCol: mix3(base.moonCol, B.moonCol, k),
    glow: base.glow,
    glow2: base.glow2,
    sky: {
      top: mix3(s.top, B.top, k),
      horizon: mix3(s.horizon, B.horizon, k),
      auroraA: mix3(s.auroraA, B.auroraA, k),
      auroraB: mix3(s.auroraB, B.auroraB, k),
      moon: mix3(s.moon, B.moon, k),
      moonDark: mix3(s.moonDark, B.moonDark, k),
      halo: mix3(s.halo, B.halo, k),
      ridge: mix3(s.ridge, B.ridge, k),
      peaks: s.peaks,
      hell: s.hell,
      disc: s.disc,
    },
    storm: base.storm,
    mist: base.mist,
  };
}
