// Wie das Relikt klingt: ein Schlag auf eine Glocke aus Eisen, darunter ein Stoß – und mit jeder Stufe singt eine Orgelpfeife mehr mit.
// Jeder Kern hat seine eigene Stimme; Dauerstrahl und Flammenwerfer summen und fauchen, statt zu knallen. Was der Einschlag tut
// (Explosion, Kettenblitz), klingt für sich (audio.ts). Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';

const midi = (n: number): number => 440 * Math.pow(2, (n - 69) / 12);
/** Die Pfeifen, eine je Stufe: ein offener Mollklang, tief genug, um im Getümmel nicht zu nerven */
const PIPES = [50, 57, 62, 65] as const;

type Kern = 'leer' | 'arc' | 'blast' | 'plasma' | 'saw' | 'burn' | 'lead';

function pipes({ t, out, tone }: Kit, n: number, v: number, dur = 0.16): void {
  for (let i = 0; i < n; i++) {
    tone('triangle', midi(PIPES[i]), midi(PIPES[i]), t, dur + i * 0.03, 0.16 * v, out, 0.004);
    tone('square', midi(PIPES[i] + 12), midi(PIPES[i] + 12), t, dur * 0.5, 0.035 * v, out, 0.004);
  }
}

/** Der Widder rennt los: vier Tritte, dicht hintereinander */
export function gallop({ t, out, tone, burst }: Kit): void {
  for (let i = 0; i < 4; i++) {
    tone('sine', 92 - i * 6, 44, t + i * 0.105, 0.09, 0.3, out);
    burst('lowpass', 700, 1, t + i * 0.105, 0.05, 0.22, out, 200);
  }
}

/** Eine Schlange löst sich */
export function hiss({ t, out, tone, burst }: Kit): void {
  burst('highpass', 4200, 0.8, t, 0.34, 0.12, out, 7200);
  tone('sine', 720, 1180, t, 0.2, 0.05, out, 0.04);
}

/** ... und beißt zu */
export function bite({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 2600, 3, t, 0.03, 0.3, out);
  tone('sawtooth', 640, 150, t, 0.1, 0.1, out);
}

/** Ein Sägeblatt kommt zurück und rastet ein */
export function caught({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 3600, 4, t, 0.03, 0.24, out);
  tone('triangle', 1480, 1460, t, 0.16, 0.06, out, 0.001);
}

/** Es brennt am Boden: ein leises Prasseln, `many` 0..1 */
export function embers({ t, out, burst }: Kit, many: number): void {
  burst('lowpass', 420, 0.7, t, 0.4, 0.05 + 0.08 * many, out, 300);
  for (let i = 0; i < 3; i++) burst('bandpass', 1500 + Math.random() * 1800, 4, t + Math.random() * 0.36, 0.014, 0.08 + 0.06 * many, out);
}

/** `stream`: sie läuft, statt zu schießen (dann nur ein Hauch je Tick) – und `first`: eben setzt sie ein */
export function shot(k: Kit, kern: Kern, stufe: number, stream: boolean, first: boolean, side: number): void {
  const { t, out, tone, burst } = k;
  // (die beiden Zwillinge sind einen Hauch verstimmt: links tiefer)
  const p = (1 + (Math.random() - 0.5) * 0.05) * (side < 0 ? 0.94 : 1);
  if (stream) {
    if (kern === 'arc') {
      tone('sawtooth', 118 * p, 112 * p, t, 0.12, 0.13, out, 0.01);
      tone('square', 1900 * p, 1300 * p, t, 0.05, 0.03, out);
      burst('highpass', 5200, 0.6, t, 0.08, 0.06, out);
    } else {
      burst('lowpass', 900 * p, 0.6, t, 0.2, 0.24, out, 420);
      burst('bandpass', 2300 * p, 0.5, t, 0.16, 0.09, out, 1200);
    }
    if (first) pipes(k, stufe, 1, 0.3);
    return;
  }
  switch (kern) {
    case 'leer':
      // hart und trocken, dahinter die Glocke
      burst('highpass', 3300, 0.6, t, 0.02, 0.36, out);
      burst('lowpass', 3600 * p, 0.7, t, 0.11, 0.7, out, 360);
      tone('sine', 150 * p, 40, t, 0.2, 0.66, out);
      tone('sine', 1040 * p, 1030 * p, t, 0.26, 0.055, out, 0.001);
      tone('sine', 1570 * p, 1560 * p, t, 0.14, 0.035, out, 0.001);
      pipes(k, stufe, 0.9);
      break;
    case 'arc':
      burst('highpass', 4600, 0.6, t, 0.07, 0.3, out);
      tone('sawtooth', 2300 * p, 190, t, 0.13, 0.17, out);
      tone('sine', 170 * p, 48, t, 0.14, 0.46, out);
      pipes(k, stufe, 0.7);
      break;
    case 'blast':
      // ein Mörser: dumpf, mit Druck
      burst('lowpass', 1500 * p, 0.8, t, 0.2, 0.85, out, 170);
      tone('sine', 118 * p, 30, t, 0.34, 0.9, out);
      tone('square', 84 * p, 38, t, 0.1, 0.16, out);
      pipes(k, stufe, 0.8, 0.26);
      break;
    case 'plasma':
      tone('sawtooth', 860 * p, 210, t, 0.09, 0.11, out);
      tone('sine', 420 * p, 120, t, 0.09, 0.2, out);
      burst('bandpass', 3000 * p, 2, t, 0.04, 0.12, out);
      break;
    case 'lead':
      // trocken und hart: Knall, Schlag, und das Schloss klappert hinterher (viele je Sekunde, darum jeder kurz)
      burst('highpass', 2600 * p, 0.7, t, 0.018, 0.34, out);
      burst('lowpass', 2500 * p, 0.8, t, 0.07, 0.5, out, 420);
      tone('sine', (stufe > 2 ? 176 : 158) * p, 52, t, 0.08, 0.5, out);
      burst('bandpass', 4300 * p, 5, t + 0.03, 0.014, 0.1, out);
      if (first) pipes(k, stufe, 0.6);
      break;
    case 'saw':
      // die Feder schnappt, das Blatt singt davon
      burst('bandpass', 1500, 2, t, 0.05, 0.42, out);
      tone('sawtooth', 520 * p, 1450 * p, t, 0.18, 0.1, out);
      tone('triangle', 1900 * p, 2300 * p, t + 0.02, 0.3, 0.05, out, 0.01);
      tone('sine', 130 * p, 46, t, 0.16, 0.5, out);
      pipes(k, stufe, 0.6);
      break;
    case 'burn':
      burst('lowpass', 1900 * p, 0.6, t, 0.36, 0.62, out, 260);
      burst('bandpass', 2600, 0.5, t, 0.24, 0.22, out, 700);
      tone('sine', 110 * p, 40, t, 0.2, 0.5, out);
      pipes(k, stufe, 0.6, 0.24);
      break;
  }
}

/** Das Magazin: 0 es rutscht zur Seite hinaus, 1 das neue gleitet hinein, 2 es rastet ein, und die Ampullen klingen an */
export function mag(k: Kit, step: 0 | 1 | 2): void {
  const { t, out, tone, burst } = k;
  if (step === 0) {
    burst('bandpass', 3000, 5, t, 0.02, 0.26, out);
    burst('bandpass', 1200, 1.6, t + 0.02, 0.13, 0.17, out, 2200);
  } else if (step === 1) burst('bandpass', 1400, 1.5, t, 0.1, 0.2, out, 850);
  else {
    burst('bandpass', 1900, 1.8, t, 0.04, 0.44, out, 800);
    tone('sine', 165, 84, t, 0.07, 0.24, out);
    [86, 90, 93].forEach((n, i) => tone('sine', midi(n), midi(n), t + 0.04 + i * 0.05, 0.16, 0.05, out, 0.002));
  }
}

/** Das Bündel kommt in Fahrt: ein Motor aus Eisen, der hochheult */
export function spinUp({ t, out, tone, burst }: Kit): void {
  tone('sawtooth', 70, 330, t, 0.62, 0.07, out, 0.03);
  tone('triangle', 140, 640, t, 0.62, 0.08, out, 0.03);
  burst('bandpass', 900, 1.4, t, 0.5, 0.1, out, 2600);
}

/** Querschläger: ein Pfeifen, das im Vorbeifliegen fällt */
export function ricochet({ t, out, tone, burst }: Kit, vol: number): void {
  const p = 0.85 + Math.random() * 0.4;
  tone('sine', 3100 * p, 1150 * p, t, 0.24, 0.07 * vol, out, 0.004);
  burst('bandpass', 4600 * p, 6, t, 0.03, 0.16 * vol, out);
}

/** Ein neuer Gurt: der Deckel klappt, die Patronen rasseln hinein (Schritte wie bei mag) */
export function belt(k: Kit, step: 0 | 1 | 2): void {
  const { t, out, burst, tone } = k;
  if (step === 0) {
    burst('bandpass', 2300, 3, t, 0.03, 0.34, out);
    burst('lowpass', 900, 1, t + 0.03, 0.12, 0.24, out, 300);
  } else if (step === 1) for (let i = 0; i < 6; i++) burst('bandpass', 3000 + (i % 3) * 500, 5, t + i * 0.032, 0.018, 0.17, out);
  else {
    burst('bandpass', 1700, 1.8, t, 0.045, 0.5, out, 700);
    burst('bandpass', 2600, 3, t + 0.09, 0.03, 0.42, out);
    tone('sine', 150, 70, t, 0.08, 0.3, out);
  }
}

/** Ampullen aufgehoben: Glas an Glas */
export function vials({ t, out, tone }: Kit): void {
  [91, 98, 95].forEach((n, i) => {
    tone('sine', midi(n), midi(n), t + i * 0.045, 0.22, 0.09, out, 0.001);
    tone('sine', midi(n) * 2.76, midi(n) * 2.7, t + i * 0.045, 0.06, 0.035, out, 0.001);
  });
}

/** Sie verwandelt sich: Eisen fährt auseinander, dann eine Glocke mit so vielen Pfeifen, wie sie Stufen hat – vollendet in Dur */
export function turn({ t, out, tone, burst }: Kit, stufe: number, master: boolean): void {
  burst('bandpass', 700, 1.6, t, 0.26, 0.24, out, 2400);
  burst('bandpass', 2300, 3, t + 0.3, 0.04, 0.34, out);
  tone('sine', 196, 194, t + 0.3, 1.3, 0.3, out, 0.002);
  tone('sine', 542, 540, t + 0.3, 0.8, 0.1, out, 0.002);
  const chord = master ? [50, 57, 62, 66, 69] : [50, 57, 62, 65, 69].slice(0, stufe + 1);
  chord.forEach((n, i) => tone('triangle', midi(n + 12), midi(n + 12), t + 0.32 + i * 0.05, 0.7, 0.13, out, 0.02));
}

/** Eine Stufe hinauf oder hinab, im Vorbeigehen: ein Klicken, und eine Pfeife steigt oder sinkt */
export function step({ t, out, tone, burst }: Kit, stufe: number, up: boolean): void {
  const n = midi(PIPES[Math.min(PIPES.length, up ? stufe : stufe + 1) - 1] + 12);
  burst('bandpass', up ? 2300 : 1300, 3, t, 0.03, 0.26, out);
  tone('triangle', up ? n * 0.75 : n, up ? n : n * 0.67, t + 0.02, up ? 0.2 : 0.34, up ? 0.13 : 0.09, out, 0.01);
  burst('bandpass', 2300, 3, t + 0.2, 0.03, up ? 0.22 : 0.12, out);
}

/**
 * Sie erwacht: Das Glas springt, und dann ruft das Tier in ihr – der Hirsch röhrt aus der Tiefe herauf, der Stier brüllt, der Widder kracht mit
 * den Hörnern zusammen, die Kobra zischt und rasselt, der Wolf heult, der Drache faucht
 */
export function wake({ t, out, tone, burst }: Kit, kern: Kern): void {
  burst('highpass', 5200, 0.8, t, 0.05, 0.4, out);
  [96, 101, 93, 98].forEach((n, i) => tone('sine', midi(n), midi(n) * 0.99, t + 0.02 + i * 0.045, 0.2, 0.07, out, 0.001));
  const s = t + 0.35;
  if (kern === 'arc') {
    tone('sawtooth', 130, 330, s, 0.5, 0.1, out, 0.08);
    tone('sawtooth', 330, 210, s + 0.48, 0.75, 0.1, out, 0.02);
    tone('triangle', 260, 420, s + 0.48, 0.6, 0.12, out, 0.04);
    burst('bandpass', 700, 1.2, s, 1, 0.14, out, 1300);
  } else if (kern === 'blast') {
    // (zwei Schläge, Horn auf Horn, dann ein heiseres Meckern)
    for (const [d, v] of [[0, 1], [0.24, 0.7]]) {
      burst('lowpass', 1400, 0.9, s + d, 0.16, 0.7 * v, out, 160);
      tone('sine', 128, 36, s + d, 0.26, 0.6 * v, out);
      tone('triangle', 640, 610, s + d, 0.18, 0.12 * v, out, 0.001);
    }
    for (let i = 0; i < 6; i++) tone('sawtooth', 210 - i * 8, 176 - i * 8, s + 0.5 + i * 0.09, 0.08, 0.11, out, 0.012);
  } else if (kern === 'plasma') {
    burst('highpass', 3600, 0.7, s, 1.1, 0.3, out, 6400);
    burst('bandpass', 5200, 2.2, s + 0.1, 0.9, 0.16, out, 3000);
    for (let i = 0; i < 18; i++) burst('bandpass', 3400 + (i & 1) * 700, 7, s + 0.12 + i * 0.045, 0.018, 0.2 * (1 - i / 24), out);
  } else if (kern === 'saw') {
    tone('triangle', 262, 523, s, 0.38, 0.2, out, 0.1);
    tone('triangle', 523, 494, s + 0.36, 0.7, 0.2, out, 0.03);
    tone('triangle', 494, 294, s + 1.02, 0.5, 0.15, out, 0.02);
    tone('sine', 1046, 988, s + 0.36, 0.7, 0.035, out, 0.04);
    burst('bandpass', 1000, 2, s + 0.2, 0.9, 0.05, out, 900);
  } else if (kern === 'burn') {
    tone('sawtooth', 48, 82, s, 0.45, 0.22, out, 0.08);
    tone('sawtooth', 82, 40, s + 0.4, 1, 0.22, out, 0.03);
    burst('lowpass', 700, 0.8, s, 1.4, 0.5, out, 2600);
    burst('bandpass', 1500, 0.6, s + 0.35, 1, 0.24, out, 500);
  } else {
    tone('sawtooth', 62, 104, s, 0.4, 0.2, out, 0.06);
    tone('sawtooth', 104, 58, s + 0.38, 0.9, 0.2, out, 0.02);
    tone('square', 52, 41, s + 0.1, 1.1, 0.07, out, 0.08);
    burst('lowpass', 520, 1.4, s, 1.15, 0.4, out, 190);
  }
}

/** Blitze, die stehen: ein leises Knistern über einem Brummen, das dichter wird, je mehr es sind (0..1) */
export function crackle({ t, out, tone, burst }: Kit, many: number): void {
  const f = 96 + Math.random() * 10;
  tone('sawtooth', f, f * 0.97, t, 0.17, 0.022 + 0.03 * many, out, 0.03);
  burst('highpass', 5200 + Math.random() * 2400, 0.8, t + Math.random() * 0.08, 0.025, 0.045 + 0.05 * many, out);
}

/** Eine kleine Hülse springt über den Boden */
export function tink(k: Kit, vol: number, pitch: number): void {
  const { t, out } = k;
  const f = 4700 * pitch;
  k.tone('sine', f, f * 0.985, t, 0.08, 0.045 * vol, out, 0.001);
  k.tone('triangle', f * 0.61, f * 0.59, t, 0.03, 0.03 * vol, out, 0.001);
}
