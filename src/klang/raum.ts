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
  hotel: { rauscht: [['lowpass', 150, 0.8, 0.24, 0.05, 30], ['bandpass', 480, 3, 0.03, 0.06, 90]], summt: [['sine', 60, 0.03], ['triangle', 180.4, 0.004]] },
  tiefsee: { rauscht: [['lowpass', 130, 1.1, 0.4, 0.07, 50], ['bandpass', 260, 4, 0.08, 0.05, 90]], summt: [['sine', 41, 0.03], ['sine', 61.6, 0.014]] },
  casino: { rauscht: [['bandpass', 700, 0.6, 0.03], ['lowpass', 170, 0.6, 0.14]], summt: [['sine', 130.8, 0.012], ['sine', 196.4, 0.009], ['triangle', 329.2, 0.004]] },
  kapelle: { rauscht: [['bandpass', 320, 2.6, 0.1, 0.05, 110], ['lowpass', 140, 0.7, 0.22]], summt: [['sine', 65.4, 0.022], ['sine', 98.2, 0.014], ['triangle', 131.2, 0.006]] },
  heizung: { rauscht: [['lowpass', 120, 1, 0.3, 0.3, 24], ['bandpass', 1900, 0.5, 0.016, 0.08, 500]], summt: [['sine', 48, 0.026], ['sawtooth', 96.5, 0.005]] },
  bank: { rauscht: [['lowpass', 210, 0.5, 0.14, 0.04, 30], ['bandpass', 760, 0.8, 0.014]], summt: [['sine', 110, 0.012], ['triangle', 660.8, 0.0014]] },
  rechenwerk: { rauscht: [['bandpass', 480, 0.6, 0.09, 0.11, 30], ['highpass', 3200, 0.5, 0.012]], summt: [['sine', 73.4, 0.018], ['square', 146.8, 0.0022], ['sine', 148.6, 0.01]] },
  post: { rauscht: [['bandpass', 240, 1.6, 0.14, 1.7, 40], ['bandpass', 1500, 0.8, 0.016, 3.1, 300]], summt: [['sawtooth', 58, 0.01], ['sine', 116.5, 0.02]] },
  telefone: { rauscht: [['bandpass', 520, 0.7, 0.05], ['bandpass', 1150, 3.2, 0.02, 0.7, 320]], summt: [['sine', 100, 0.012], ['square', 2400, 0.0008]] },
  wache: { rauscht: [['lowpass', 170, 0.7, 0.2, 0.05, 30], ['highpass', 2900, 0.5, 0.008]], summt: [['sine', 60, 0.022], ['sine', 90.4, 0.01]] },
  luft: { rauscht: [['bandpass', 290, 1.3, 0.26, 0.21, 90], ['bandpass', 940, 3.2, 0.05, 0.13, 260], ['lowpass', 120, 1, 0.26]], summt: [['sawtooth', 43, 0.012], ['sine', 86.4, 0.024], ['sine', 129.3, 0.008]] },
  winden: { rauscht: [['lowpass', 130, 1.1, 0.3, 0.9, 30], ['bandpass', 680, 2.4, 0.05, 0.14, 200]], summt: [['sawtooth', 47, 0.014], ['sine', 94.6, 0.022]] },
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

/** Unter Wasser ruft etwas, das größer ist als der Saal */
const walruf = ({ t, out, tone }: Kit): void => {
  const f = w(70, 120);
  tone('sine', f, f * w(1.6, 2.6), t, 1.6, 0.12, out, 0.5);
  tone('sine', f * 2.1, f * 1.2, t + 1.5, 1.9, 0.07, out, 0.4);
  tone('triangle', f * 4, f * 5.2, t + 1.9, 1.1, 0.012, out, 0.3);
};
/** Ein Klavier, zwei Zimmer weiter: dieselben vier Töne */
const klavier = ({ t, out, tone }: Kit): void => {
  for (const [i, n] of [440, 523.3, 493.9, 329.6].entries()) tone('triangle', n, n * 0.995, t + i * w(0.5, 0.62), 0.9, 0.026, out), tone('sine', n * 2, n * 2, t + i * 0.56, 0.4, 0.007, out);
};
/** Irgendwo gewinnt einer. Es klingt jedes Mal gleich */
const gewinn = ({ t, out, tone }: Kit): void => {
  for (let i = 0; i < 12; i++) tone('square', [523, 659, 784, 1047][i % 4], [523, 659, 784, 1047][i % 4], t + i * 0.08, 0.06, 0.009, out);
};
/** Gesang ohne Worte, von sehr vielen und sehr weit unten */
const chor = ({ t, out, tone }: Kit): void => {
  for (const [f, d] of [[110, 0], [164.8, 0.2], [174.6, 1.6], [220, 0.4]] as const) tone('triangle', f, f * 0.985, t + d, 2.6, 0.022, out, 0.7);
};
const laeutet = ({ t, out, tone }: Kit): void => {
  for (const [f, v] of [[82, 0.07], [164.6, 0.05], [247, 0.025]] as const) tone('sine', f, f, t, 2.8, v, out);
};

/** Ein Rohr schlägt, dann lässt irgendwo ein Ventil nach */
const rohrschlag = ({ t, out, tone, burst }: Kit): void => {
  for (let i = 0, s = 0; i < 4; i++, s += w(0.12, 0.3)) tone('triangle', w(190, 260), 150, t + s, 0.16, 0.04, out), burst('bandpass', 1400, 8, t + s, 0.05, 0.05, out);
  burst('highpass', 2600, 0.6, t + 1.2, 1.1, 0.03, out, 1800);
};
/** Etwas läuft durch einen Schacht, zwei Ecken weiter */
const blechern = ({ t, out, tone, burst }: Kit): void => {
  for (let i = 0, s = 0; i < 7; i++, s += w(0.09, 0.2)) tone('triangle', w(90, 130), 74, t + s, 0.14, 0.05, out), burst('bandpass', w(380, 700), 4, t + s, 0.06, 0.06, out);
};
/** Münzen laufen durch ein Zählwerk, allein */
const zaehlt = ({ t, out, tone }: Kit): void => {
  for (let i = 0; i < 18; i++) tone('triangle', w(2600, 3600), 2600, t + i * 0.07, 0.04, 0.022, out);
};
/** Die Maschine denkt: Relais, dann eine Antwort in drei Tönen */
const rechnet = ({ t, out, tone, burst }: Kit): void => {
  for (let i = 0; i < 16; i++) burst('bandpass', w(1400, 2400), 7, t + i * 0.05 + w(0, 0.02), 0.015, 0.16, out);
  for (const [i, f] of [392, 311, 466].entries()) tone('square', f, f, t + 0.95 + i * 0.16, 0.12, 0.016, out);
};

/** Der Stempel: immer im Takt, für niemanden */
const stempelt = ({ t, out, tone, burst }: Kit): void => {
  for (let i = 0; i < 6; i++) burst('lowpass', 420, 1.2, t + i * 0.42, 0.08, 0.3, out), tone('triangle', 190, 120, t + i * 0.42, 0.07, 0.03, out);
};
/** Musik in der Warteschleife, dann eine Ansage ohne Worte */
const schleife = ({ t, out, tone, burst }: Kit): void => {
  for (const [i, n] of [523, 659, 784, 659, 587, 698, 880, 698].entries()) tone('triangle', n, n * w(0.985, 1.01), t + i * 0.24, 0.26, 0.016, out, 0.02);
  for (let i = 0; i < 7; i++) burst('bandpass', w(700, 1700), 6, t + 2.2 + i * 0.13, 0.1, 0.07, out);
};
/** Ein Gitter fällt ins Schloss, zwei Gänge weiter */
const gitter = ({ t, out, tone, burst }: Kit): void => {
  burst('lowpass', 300, 1, t, 0.3, 0.3, out, 90);
  for (const f of [310, 466, 733]) tone('triangle', f, f, t, 0.8, 0.014, out);
  burst('bandpass', 2100, 6, t + 0.28, 0.04, 0.1, out);
};
/** Eine Winde läuft an, zieht, und bremst */
const winde = ({ t, out, tone, burst }: Kit): void => {
  tone('sawtooth', 42, 96, t, 0.9, 0.035, out, 0.2), tone('sawtooth', 96, 94, t + 0.9, 0.9, 0.035, out, 0.02), tone('sawtooth', 94, 40, t + 1.8, 0.7, 0.03, out, 0.02);
  burst('bandpass', 1700, 5, t + 2.4, 0.3, 0.1, out, 900);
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
  hotel: [klavier, telefon, schrei, aechzt],
  tiefsee: [walruf, walruf, blubbert, aechzt],
  casino: [gewinn, gewinn, piept, schrei],
  kapelle: [chor, laeutet, aechzt, chor],
  heizung: [rohrschlag, rohrschlag, aechzt, tropft],
  bank: [zaehlt, telefon, schrei, aechzt],
  rechenwerk: [rechnet, rechnet, piept, aechzt],
  post: [stempelt, stempelt, schrei, aechzt],
  telefone: [telefon, telefon, schleife, schrei],
  wache: [gitter, gitter, piept, schrei],
  luft: [blechern, blechern, boe, schrei, aechzt],
  winden: [winde, winde, aechzt, boe],
};
export const ereignis = (k: Kit, art: Raumart): void => EREIGNIS[art][Math.floor(Math.random() * EREIGNIS[art].length)](k);
