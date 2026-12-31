// Wie das Gewitter über dem Rabenstein klingt: ein Rad lädt sich auf, der Blitz fährt hinein, das Wasser prasselt nach, und fern rollt der Donner.
// Der Regen läuft als Schleife mit (`Regen`, app/ambience.ts stellt ihn ein).
import type { Kit } from '../audio';

/** Ein Rad lädt sich auf, `secs` Sekunden lang: ein Brummen, das steigt, und Knistern, das dichter wird */
export const laden =
  (vol: number, secs: number) =>
  ({ t, out, tone, burst }: Kit): void => {
    tone('sawtooth', 49, 104, t, secs, 0.15 * vol, out, secs * 0.6);
    tone('square', 98, 211, t + secs * 0.2, secs * 0.8, 0.05 * vol, out, secs * 0.5);
    tone('sine', 880, 2640, t + secs * 0.4, secs * 0.6, 0.045 * vol, out, secs * 0.45);
    for (let i = 0; i < 16; i++) {
      const k = 1 - (1 - i / 16) ** 1.7;
      burst('highpass', 3400 + 2600 * k, 1.2, t + secs * k, 0.03 + 0.02 * Math.random(), (0.06 + 0.2 * k) * vol, out);
    }
  };

/** Er schlägt ein. vol 0..1: so nah */
export const einschlag =
  (vol: number) =>
  ({ t, out, tone, burst }: Kit): void => {
    // der Riss in der Luft
    burst('highpass', 5200, 0.7, t, 0.07, 0.75 * vol, out, 2200);
    burst('bandpass', 2600, 0.8, t + 0.012, 0.22, 0.6 * vol, out, 500);
    // ... der Schlag
    tone('sine', 128, 27, t, 0.7, 0.72 * vol, out);
    burst('lowpass', 1900, 0.8, t + 0.02, 0.85, 0.66 * vol, out, 70);
    // ... und wie er davonrollt
    for (const [q, w, p] of [
      [0.3, 1, 0.5],
      [0.72, 1.3, 0.34],
      [1.3, 1.9, 0.24],
    ]) {
      burst('lowpass', 300 - 60 * q, 0.9, t + q, w, p * (0.4 + 0.6 * vol), out, 48);
    }
    // das Wasser prasselt nach
    for (let i = 0; i < 9; i++) burst('highpass', 3800 + 2400 * Math.random(), 1.4, t + 0.1 + i * 0.055 + 0.03 * Math.random(), 0.03, 0.26 * vol * (1 - i / 10), out);
  };

/** Donner, der von weither kommt: spät und dumpf */
export const donner =
  (vol: number, spaet: number) =>
  ({ t, out, burst, tone }: Kit): void => {
    const a = t + spaet;
    tone('sine', 58, 31, a, 1.8, 0.34 * vol, out, 0.2);
    for (let i = 0; i < 5; i++) burst('lowpass', 210 - 24 * i, 0.8, a + i * 0.36 + 0.2 * Math.random(), 1 + 0.3 * i, (0.6 - 0.09 * i) * vol, out, 46);
  };

/** Es regnet: ein helles Rauschen im Freien, unter Dach ein dumpfes Trommeln */
export class Regen {
  private hell: GainNode;
  private dumpf: GainNode;
  private war = -1;

  constructor(
    private readonly ctx: AudioContext,
    rauschen: AudioBuffer,
    out: AudioNode,
  ) {
    const q = ctx.createBufferSource();
    q.buffer = rauschen;
    q.loop = true;
    const zweig = (art: BiquadFilterType, freq: number): GainNode => {
      const f = ctx.createBiquadFilter();
      f.type = art;
      f.frequency.value = freq;
      f.Q.value = 0.5;
      const g = ctx.createGain();
      g.gain.value = 0;
      q.connect(f);
      f.connect(g);
      g.connect(out);
      return g;
    };
    this.hell = zweig('highpass', 2600);
    this.dumpf = zweig('bandpass', 420);
    q.start(0, 0.41);
  }

  /** v = wie sehr es schüttet, dach = 1: man steht darunter */
  set(v: number, dach: number): void {
    const jetzt = v * (1 + dach);
    if (Math.abs(jetzt - this.war) < 0.01) return;
    this.war = jetzt;
    const t = this.ctx.currentTime;
    this.hell.gain.setTargetAtTime(v * (0.05 - 0.036 * dach), t, 0.25);
    this.dumpf.gain.setTargetAtTime(v * (0.07 + 0.05 * dach), t, 0.25);
  }
}
