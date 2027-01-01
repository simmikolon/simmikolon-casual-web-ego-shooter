// Der Raumton des Corvin Tower: was man hört, wenn nichts geschieht. Je Etage ein paar Bänder Rauschen (Lüftung, Wasser, Wind) und ein paar leise
// Töne (Trafos, Röhren), die zusammen stehen bleiben – und hin und wieder etwas Einzelnes: ein Telefon, das keiner abnimmt, ein Tropfen, Stahl.
import type { Kit } from '../audio';
import type { Raumart } from '../game/turm/plan';

interface Ton {
  /** Filter, Frequenz, Güte, Lautstärke – und wie schnell und weit die Frequenz wandert */
  rauscht: readonly [BiquadFilterType, number, number, number, number?, number?][];
  summt?: readonly [OscillatorType, number, number][];
}
const TON: Record<Raumart, Ton> = {
  halle: { rauscht: [['lowpass', 190, 0.5, 0.2, 0.05, 40], ['bandpass', 900, 0.7, 0.014]] },
  buero: { rauscht: [['bandpass', 420, 0.6, 0.06]], summt: [['sawtooth', 100, 0.006], ['sine', 200, 0.01], ['square', 2400, 0.0009]] },
  bad: { rauscht: [['bandpass', 620, 0.8, 0.09, 0.13, 160], ['highpass', 3800, 0.5, 0.012], ['lowpass', 160, 0.6, 0.16]] },
  archiv: { rauscht: [['lowpass', 110, 0.9, 0.34, 0.07, 30], ['bandpass', 340, 5, 0.05, 0.041, 90]], summt: [['sine', 50, 0.03]] },
  labor: { rauscht: [['bandpass', 1300, 0.6, 0.022], ['lowpass', 180, 0.6, 0.16]], summt: [['sine', 120, 0.014], ['sine', 123.4, 0.012], ['triangle', 480, 0.0022]] },
  server: { rauscht: [['bandpass', 560, 0.5, 0.14, 0.09, 30], ['highpass', 2600, 0.5, 0.02], ['lowpass', 140, 0.7, 0.22]], summt: [['sine', 174, 0.012], ['sine', 177, 0.012]] },
  baustelle: { rauscht: [['bandpass', 380, 2.4, 0.2, 0.11, 130], ['bandpass', 880, 3.4, 0.05, 0.17, 240]] },
  chef: { rauscht: [['lowpass', 150, 0.7, 0.24, 0.04, 30]], summt: [['sine', 55, 0.05], ['sine', 82.7, 0.018]] },
  garten: { rauscht: [['bandpass', 300, 1.6, 0.1, 0.08, 90], ['highpass', 3000, 0.4, 0.016, 0.06, 700]] },
  dach: { rauscht: [['bandpass', 420, 2.2, 0.3, 0.13, 170], ['bandpass', 1050, 3, 0.07, 0.19, 320], ['lowpass', 170, 0.6, 0.16]] },
  kabine: { rauscht: [['bandpass', 240, 1.2, 0.16, 0.5, 30], ['bandpass', 700, 2.6, 0.05, 0.16, 180]], summt: [['sawtooth', 62, 0.012], ['sine', 124, 0.02]] },
};

export class Raumton {
  private art: Raumart | null = null;
  private aus: GainNode | null = null;
  private laeuft: AudioScheduledSourceNode[] = [];

  constructor(
    private readonly ctx: AudioContext,
    private readonly rauschen: AudioBuffer,
    private readonly out: AudioNode,
  ) {}

  /** Dieser Ton soll stehen (null: keiner); gewechselt wird weich */
  set(art: Raumart | null): void {
    if (art === this.art) return;
    this.art = art;
    const { ctx } = this;
    const t = ctx.currentTime;
    if (this.aus) {
      this.aus.gain.setTargetAtTime(0, t, 0.25);
      for (const q of this.laeuft) q.stop(t + 1.5);
      this.aus = null;
      this.laeuft = [];
    }
    if (!art) return;
    const g = (this.aus = ctx.createGain());
    g.gain.value = 0;
    g.gain.setTargetAtTime(1, t, 0.8);
    g.connect(this.out);
    const { rauscht, summt } = TON[art];
    const q = ctx.createBufferSource();
    q.buffer = this.rauschen;
    q.loop = true;
    for (const [typ, freq, guete, laut, tempo, weit] of rauscht) {
      const f = ctx.createBiquadFilter();
      f.type = typ;
      f.frequency.value = freq;
      f.Q.value = guete;
      const v = ctx.createGain();
      v.gain.value = laut;
      q.connect(f).connect(v).connect(g);
      if (!tempo || !weit) continue;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = tempo;
      const d = ctx.createGain();
      d.gain.value = weit;
      lfo.connect(d).connect(f.frequency);
      lfo.start();
      this.laeuft.push(lfo);
    }
    q.start(0, 0.29);
    this.laeuft.push(q);
    for (const [typ, freq, laut] of summt ?? []) {
      const o = ctx.createOscillator();
      o.type = typ;
      o.frequency.value = freq;
      const v = ctx.createGain();
      v.gain.value = laut;
      o.connect(v).connect(g);
      o.start();
      this.laeuft.push(o);
    }
  }
}

// ---------------------------------------------------------------- Hin und wieder

const w = (a: number, b: number): number => a + Math.random() * (b - a);

/** Irgendwo klingelt ein Telefon, und keiner geht dran */
const telefon = ({ t, out, tone }: Kit): void => {
  for (const s of [0, 0.4, 2.2, 2.6]) for (let i = 0; i < 7; i++) tone('square', i & 1 ? 780 : 940, i & 1 ? 780 : 940, t + s + i * 0.042, 0.03, 0.011, out);
};
const tropft = ({ t, out, tone }: Kit): void => {
  for (let i = 0, s = 0; i < 3; i++, s += w(0.25, 0.9)) tone('sine', w(900, 1500), 2100, t + s, 0.06, 0.05, out), tone('sine', 1700, 900, t + s + 0.13, 0.05, 0.014, out);
};
/** Stahl arbeitet */
const aechzt = ({ t, out, tone, burst }: Kit): void => {
  const f = w(70, 130);
  tone('sawtooth', f, f * w(0.6, 1.5), t, 1.5, 0.03, out, 0.4);
  burst('bandpass', f * 6, 9, t + 0.1, 1.3, 0.09, out, f * w(4, 9));
};
const piept = ({ t, out, tone }: Kit): void => {
  const f = [1320, 1568, 1976][Math.floor(w(0, 3))];
  for (let i = 0; i < 2 + w(0, 3); i++) tone('square', f, f, t + i * 0.13, 0.05, 0.01, out);
};
const blubbert = ({ t, out, tone }: Kit): void => {
  for (let i = 0; i < 7; i++) tone('sine', w(160, 320), w(420, 700), t + i * w(0.06, 0.14), 0.07, 0.035, out);
};
const boe = ({ t, out, burst }: Kit): void => {
  for (const d of [0, 0.5, 1]) burst('bandpass', w(300, 500), 2.4, t + d, 1.5, 0.12, out, w(500, 800));
};
/** Weit weg schreit jemand – durch drei Wände */
const schrei = ({ t, out, tone, burst }: Kit): void => {
  tone('triangle', 520, 330, t, 0.9, 0.018, out, 0.12);
  tone('sawtooth', 515, 320, t, 0.8, 0.005, out, 0.15);
  burst('bandpass', 900, 5, t, 0.8, 0.02, out, 500);
};
/** Die Streicher der Feier, von einer Platte, die leiert */
const musik = ({ t, out, tone }: Kit): void => {
  for (const [i, n] of [659, 659, 659, 659, 659, 659, 659, 784, 523, 587, 659].entries()) tone('triangle', n * 0.5, n * 0.5 * w(0.965, 1.01), t + i * 0.36 + (i > 2 ? 0.3 : 0) + (i > 5 ? 0.3 : 0), 0.3, 0.014, out, 0.03);
};

const EREIGNIS: Record<Raumart, readonly ((k: Kit) => void)[]> = {
  halle: [musik, schrei, aechzt],
  buero: [telefon, telefon, schrei, piept],
  bad: [tropft, tropft, blubbert],
  archiv: [aechzt, schrei, tropft],
  labor: [blubbert, piept, blubbert, schrei],
  server: [piept, piept, aechzt],
  baustelle: [aechzt, boe, boe],
  chef: [schrei, aechzt, telefon],
  garten: [tropft, boe, schrei],
  dach: [boe, aechzt],
  kabine: [aechzt],
};
export const ereignis = (k: Kit, art: Raumart): void => EREIGNIS[art][Math.floor(Math.random() * EREIGNIS[art].length)](k);
