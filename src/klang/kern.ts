// Was man vom Kern hört, wenn ein Schuss ihn zündet: eine Lage über dem Schuss der Waffe selbst. Explosion, Schlund, Kettenblitz
// und das Splittern des Eises klingen für sich (audio.ts) – hier steht nur, was aus dem Lauf kommt. Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';
import type { CoreKind } from '../game/data/arms';

const midi = (n: number): number => 440 * Math.pow(2, (n - 69) / 12);

/** `power`: Kernkraft der Waffe je Schuss – zündet nur jede vierte Kugel, klingt sie leiser */
export function core(k: Kit, kind: CoreKind, power: number): void {
  const { t, out } = k;
  const v = 0.55 + 0.45 * Math.min(1, power);
  const p = 1 + (Math.random() - 0.5) * 0.08;
  switch (kind) {
    case 'split':
      // die Splitter reißen auseinander
      k.burst('highpass', 3800 * p, 0.7, t, 0.09, 0.26 * v, out);
      k.tone('square', 240 * p, 70, t, 0.08, 0.16 * v, out);
      break;
    case 'arc':
      k.tone('sawtooth', 2100 * p, 420, t, 0.07, 0.12 * v, out);
      k.burst('highpass', 5200, 0.6, t, 0.05, 0.15 * v, out);
      break;
    case 'burn':
      k.burst('bandpass', 2800, 0.6, t, 0.22, 0.26 * v, out, 600);
      break;
    case 'frost':
      k.tone('triangle', midi(96) * p, midi(89) * p, t, 0.09, 0.12 * v, out);
      k.burst('highpass', 7000, 0.6, t, 0.06, 0.12 * v, out);
      break;
    case 'blast':
      k.tone('sine', 150 * p, 48, t, 0.15, 0.4 * v, out);
      break;
    case 'ghost':
      k.tone('sine', 620 * p, 310, t, 0.14, 0.14 * v, out);
      k.burst('bandpass', 1100, 3, t, 0.16, 0.16 * v, out, 500);
      break;
    case 'saw':
      k.burst('bandpass', 3400 * p, 2.5, t, 0.12, 0.3 * v, out, 1500);
      k.tone('sawtooth', 620 * p, 1500 * p, t, 0.13, 0.11 * v, out);
      break;
    case 'plasma':
      k.tone('sawtooth', 900 * p, 240, t, 0.09, 0.13 * v, out);
      break;
    case 'lead':
      k.burst('bandpass', 3200 * p, 3, t, 0.03, 0.2 * v, out);
      break;
    case 'pull':
      k.tone('sine', 210 * p, 38, t, 0.26, 0.45 * v, out);
      k.tone('sawtooth', 320 * p, 60, t, 0.18, 0.1 * v, out);
      break;
  }
}
