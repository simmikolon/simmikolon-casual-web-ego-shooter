// Sound komplett aus der WebAudio-API synthetisiert – keine Audiodateien.
// Effekte + ein kleiner Step-Sequencer, dessen Musik mit dem Rausch-Level anzieht.
import { clamp } from './core/util';

const midi = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

// 4 Takte Bass (Halbtöne über dem Grundton D; -1 = Pause), 16tel-Raster
const BASS: number[][] = [
  [0, -1, 0, 0, -1, 0, 12, -1, 0, -1, 0, 0, -1, 0, 10, 12],
  [0, -1, 0, 0, -1, 0, 12, -1, 0, -1, 0, 0, -1, 3, 1, 0],
  [5, -1, 5, 5, -1, 5, 17, -1, 5, -1, 5, 5, -1, 5, 3, 5],
  [1, -1, 1, 1, -1, 1, 13, -1, 0, -1, 0, 0, 12, 0, 10, 8],
];
const CHORD: number[] = [0, 0, 5, 1];
const ARP: number[] = [12, 15, 19, 24, 19, 15, 22, 19, 12, 15, 19, 27, 24, 19, 15, 19];

/** Die Bausteine für Klänge, die in eigenen Dateien stehen (klang/): Zeitpunkt, Ausgang, Ton und Rauschen */
export interface Kit {
  t: number;
  out: AudioNode;
  tone: (type: OscillatorType, f0: number, f1: number, t: number, dur: number, peak: number, out: AudioNode, attack?: number) => void;
  burst: (filter: BiquadFilterType, freq: number, q: number, t: number, dur: number, peak: number, out: AudioNode, freqEnd?: number) => void;
}

export class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private gunL!: AudioNode;
  private gunR!: AudioNode;
  private musicBus!: GainNode;
  private delay!: DelayNode;
  private noise!: AudioBuffer;
  private padFilter: BiquadFilterNode | null = null;
  private padGain: GainNode | null = null;
  private padOsc: [OscillatorNode, number][] = [];
  /** Tonart: Halbtöne über bzw. unter dem Grundton D – jede Arena hat ihre eigene */
  private key = 0;

  muted = false;
  /** 0..5 – steuert Tempo und Schichten der Musik */
  intensity = 0;
  /** true = Spiel läuft (voller Beat), false = Menü (nur Fläche + Puls) */
  playing = false;
  /** Blutmond: ein Fürst wütet – tiefe Glockenschläge legen sich über den Beat */
  dread = false;

  private step = 0;
  private nextTime = 0;
  private timer = 0;
  private lastShot = 0;
  private lastHit = 0;
  private lastSpawn = 0;
  private lastKill = 0;
  private lastZap = 0;
  private lastDenied = 0;
  private lastSizzle = 0;
  private lastClink = 0;
  private lastErupt = 0;
  private lastSlam = 0;
  private lastSplash = 0;
  private lastBrood = 0;
  private lastBones = 0;
  private lastChitter = 0;
  private lastSqueak = 0;
  private lastKindle = 0;
  private lastFireHit = 0;
  private lastFlutter = 0;
  private lastScreech = 0;
  private lastBatDie = 0;
  private lastBump = 0;
  private lastBoom = 0;
  private lastIce = 0;
  private lastWisp = 0;
  private lastWispHit = 0;
  private lastSaw = 0;
  private lastVortex = 0;
  private lastVortexEnd = 0;
  private lastPlasma = 0;
  private lastPlasmaHit = 0;
  private lastTink = 0;
  private lastBlast = 0;
  /** Motor der Kettensäge: läuft durch, sobald er einmal gebraucht wurde (siehe saw) */
  private sawNodes: { o1: OscillatorNode; o2: OscillatorNode; lp: BiquadFilterNode; lfo: OscillatorNode; lfoG: GainNode; nf: BiquadFilterNode; ng: GainNode; g: GainNode } | null = null;
  private sawRev = 0;
  private sawBite = false;
  // Der Blick des Basilisken: eine Stimme, die das Spiel führt (siehe stare)
  private stareNodes: { o1: OscillatorNode; o2: OscillatorNode; o3: OscillatorNode; nf: BiquadFilterNode; g: GainNode } | null = null;
  private stareLevel = 0;
  private stareK = 0;
  /** Rauschen der Wasserfälle: läuft durch, die Lautstärke folgt dem Abstand (siehe setFalls) */
  private fallGain: GainNode | null = null;
  private fallVol = 0;
  // Unwetter: Regen (draußen hell, unter Dach dumpf) und Wind
  private rainGain: GainNode | null = null;
  private rainLp: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windBp: BiquadFilterNode | null = null;
  private rainVol = -1;
  private rainRoof = -1;
  private rainDry = false;
  private windVol = -1;
  private lastStrike = 0;
  private lastBoltWarn = 0;
  // Die Hölle: das Feuer tost als Dauerschleife, im Funkensturm faucht es auf (siehe setInferno)
  private fireGain: GainNode | null = null;
  private fireMid: BiquadFilterNode | null = null;
  private fireMidGain: GainNode | null = null;
  private fireVol = -1;
  private fireRoof = -1;
  private lastMeteor = 0;
  private lastMeteorWarn = 0;
  private lastCrackle = 0;
  // Das Tech-Labor: Trafobrummen und Lüftung als Dauerschleife, im Alarm ein Dröhnen dazu (siehe setLab)
  private labGain: GainNode | null = null;
  private labAlarmGain: GainNode | null = null;
  private labVol = -1;
  private labAlarm = -1;
  private lastLaser = 0;
  private lastLaserWarn = 0;
  private lastLaserCut = 0;
  private lastTankHit = 0;
  private lastTankBreak = 0;
  // Die Nebelklamm: im Nebel raunt und tropft es (siehe setMist); Türen mahlen im Stein
  private mistGain: GainNode | null = null;
  private mistVol = -1;
  private lastDoor = 0;
  private lastDoorShut = 0;

  private paused = false;

  /** Muss aus einer Nutzergeste heraus aufgerufen werden (Autoplay-Regeln der Browser). */
  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !this.paused) void this.ctx.resume();
      return;
    }
    const AC: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.18;
    comp.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(comp);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.9;
    this.sfxBus.connect(this.master);
    // Ausgänge für die linke und rechte Waffe. Das Verteilen kostet Pegel, deshalb etwas
    // Verstärkung davor – zwei Waffen sollen nicht leiser klingen als eine.
    const side = (pan: number): AudioNode => {
      if (typeof ctx.createStereoPanner !== 'function') return this.sfxBus;
      const gain = ctx.createGain();
      gain.gain.value = 1.2;
      const node = ctx.createStereoPanner();
      node.pan.value = pan;
      gain.connect(node);
      node.connect(this.sfxBus);
      return gain;
    };
    this.gunL = side(-0.3);
    this.gunR = side(0.3);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.55;
    this.musicBus.connect(this.master);

    // Echo für die Melodiestimme
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = 0.3;
    const fb = ctx.createGain();
    fb.gain.value = 0.35;
    const dl = ctx.createBiquadFilter();
    dl.type = 'lowpass';
    dl.frequency.value = 2200;
    this.delay.connect(dl);
    dl.connect(fb);
    fb.connect(this.delay);
    dl.connect(this.musicBus);

    // 1 s weißes Rauschen als Rohstoff für Schüsse, Hi-Hats, Explosionen
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.startPad();
    this.nextTime = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  /** Stimmt die Musik um (Halbtöne relativ zur ersten Arena). */
  setKey(k: number): void {
    if (k === this.key) return;
    this.key = k;
    if (!this.ctx) return;
    for (const [o, note] of this.padOsc) o.frequency.setTargetAtTime(midi(note + k), this.ctx.currentTime, 0.4);
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.02);
    return this.muted;
  }

  suspend(): void {
    this.paused = true;
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    this.paused = false;
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** Aktueller Spitzenpegel vor dem Kompressor (nur für Tests). */
  debugPeak(): number {
    if (!this.ctx) return -1;
    if (!this.analyser) {
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.master.connect(this.analyser);
    }
    const buf = new Float32Array(2048);
    this.analyser.getFloatTimeDomainData(buf);
    let p = 0;
    for (const v of buf) p = Math.max(p, Math.abs(v));
    return p;
  }
  private analyser: AnalyserNode | null = null;

  // ---------------------------------------------------------------- Bausteine

  private env(g: GainNode, t: number, peak: number, attack: number, decay: number): void {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    t: number,
    dur: number,
    peak: number,
    out: AudioNode,
    attack = 0.003,
  ): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ctx.createGain();
    this.env(g, t, peak, attack, dur);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + attack + dur + 0.02);
  }

  private burst(
    filter: BiquadFilterType,
    freq: number,
    q: number,
    t: number,
    dur: number,
    peak: number,
    out: AudioNode,
    freqEnd = freq,
  ): void {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd !== freq) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t, peak, 0.002, dur);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t, Math.random() * 0.9);
    s.stop(t + dur + 0.03);
  }

  /** Wie burst(), aber anschwellend: das Rauschen kommt auf, statt einzusetzen (Atem, Sog, Anlauf). */
  private swell(filter: BiquadFilterType, freq: number, q: number, t: number, dur: number, peak: number, out: AudioNode, freqEnd = freq): void {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd !== freq) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t, peak, dur * 0.8, dur * 0.25);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t, Math.random() * 0.9);
    s.stop(t + dur * 1.05 + 0.05);
  }

  /** Spielt einen Klang aus einer eigenen Datei (klang/) – solange der Ton noch nicht läuft, geschieht nichts. */
  play<A extends unknown[]>(sound: (k: Kit, ...a: A) => void, ...a: A): void {
    if (!this.ctx) return;
    sound({ t: this.ctx.currentTime, out: this.sfxBus, tone: this.tone.bind(this), burst: this.burst.bind(this) }, ...a);
  }

  // ---------------------------------------------------------------- Effekte

  /**
   * core: geladener Munitionskern ('split', 'arc', 'burn', 'frost', 'blast', 'ghost', 'saw', 'pull') oder null für die blanke Waffe.
   * uzi: die kleinen Uzis statt der MG. side: -1 = linke, 1 = rechte Waffe, 0 = die MG in der Mitte.
   */
  shot(heat: number, core: string | null = null, uzi = false, side = 0): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastShot < 0.035) return;
    this.lastShot = t;
    // bei zwei Waffen liegt jeder Schuss leicht auf seiner Seite
    const out = side < 0 ? this.gunL : side > 0 ? this.gunR : this.sfxBus;
    const p = 1 + heat * 0.35 + (Math.random() - 0.5) * 0.08;
    if (core === 'split') {
      // schwere Salve: tiefer, länger, mehr Druck
      this.burst('lowpass', 1500 * p, 0.7, t, 0.15, 0.6, out, 260);
      this.tone('square', 120 * p, 42, t, 0.1, 0.3, out);
      this.tone('sine', 82, 34, t, 0.15, 0.5, out);
      return;
    }
    if (core === 'blast') {
      // Spreng: dumpfer Abschuss wie aus einem Granatwerfer
      this.burst('lowpass', 900 * p, 0.8, t, 0.16, 0.55, out, 180);
      this.tone('sine', 150 * p, 48, t, 0.16, 0.55, out);
      this.tone('square', 90, 40, t, 0.08, 0.2, out);
      return;
    }
    if (core === 'saw') {
      // Säge: ein Blatt schnellt heraus – Federschlag und sirrendes Metall
      this.burst('bandpass', 3400 * p, 2.5, t, 0.12, 0.34, out, 1500);
      this.tone('sawtooth', 620 * p, 1500 * p, t, 0.13, 0.13, out);
      this.tone('square', 140, 60, t, 0.05, 0.3, out);
      return;
    }
    if (core === 'pull') {
      // Sog: ein tiefer Stoß, der nach unten wegkippt
      this.tone('sine', 210 * p, 38, t, 0.28, 0.6, out);
      this.tone('sawtooth', 320 * p, 60, t, 0.2, 0.14, out);
      this.burst('lowpass', 700, 1, t, 0.2, 0.35, out, 120);
      return;
    }
    if (uzi) {
      // Uzi: heller, trockener, kürzer als die MG – ein Knattern statt eines Hämmerns
      this.burst('bandpass', 2300 * p, 0.9, t, 0.06, core ? 0.42 : 0.52, out, 800);
      this.tone('square', 250 * p, 80, t, 0.05, 0.28, out);
      this.tone('sine', 130, 55, t, 0.07, 0.36, out);
    } else {
      this.burst('bandpass', 1500 * p, 0.8, t, 0.09, core ? 0.4 : 0.5, out, 500);
      this.tone('square', 170 * p, 55, t, 0.07, 0.3, out);
      this.tone('sine', 95, 40, t, 0.1, 0.4, out);
    }
    if (core === 'arc') {
      // elektrisches Sirren obendrauf
      this.tone('sawtooth', 2100 * p, 420, t, 0.06, 0.1, out);
      this.burst('highpass', 5200, 0.6, t, 0.04, 0.12, out);
    } else if (core === 'burn') {
      // Fauchen
      this.burst('bandpass', 2800, 0.6, t, 0.18, 0.2, out, 700);
    } else if (core === 'frost') {
      // gläsernes Klirren obendrauf
      this.tone('triangle', midi(96) * p, midi(89) * p, t, 0.07, 0.1, out);
      this.burst('highpass', 7000, 0.6, t, 0.05, 0.1, out);
    } else if (core === 'ghost') {
      // hohles Hauchen
      this.tone('sine', 620 * p, 310, t, 0.12, 0.12, out);
      this.burst('bandpass', 1100, 3, t, 0.14, 0.14, out, 500);
    }
  }

  /** Spreng-Kern: die Ladung geht hoch – trockener und kürzer als ein platzender Blähling */
  boom(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastBoom < 0.07) return;
    this.lastBoom = t;
    this.burst('lowpass', 1900, 0.7, t, 0.32, 0.6 * vol, this.sfxBus, 110);
    this.tone('sine', 150, 36, t, 0.3, 0.55 * vol, this.sfxBus);
    this.burst('bandpass', 3200, 0.8, t, 0.05, 0.2 * vol, this.sfxBus);
  }

  /** Frost-Kern: ein Erstarrtes zersplittert */
  icebreak(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastIce < 0.05) return;
    this.lastIce = t;
    const p = 0.9 + Math.random() * 0.25;
    this.burst('highpass', 5200, 0.6, t, 0.16, 0.2 * vol, this.sfxBus, 9500);
    [98, 93, 101].forEach((n, i) => this.tone('triangle', midi(n) * p, midi(n - 7) * p, t + i * 0.02, 0.12, 0.08 * vol, this.sfxBus));
    this.tone('sine', 260, 90, t, 0.12, 0.2 * vol, this.sfxBus);
  }

  /** Geister-Kern: ein Geist fährt aus dem Gefallenen ... */
  wisp(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastWisp < 0.06) return;
    this.lastWisp = t;
    const f = 500 + Math.random() * 260;
    this.tone('sine', f, f * 2.1, t, 0.22, 0.1, this.sfxBus, 0.02);
    this.tone('triangle', f * 1.5, f * 3, t + 0.03, 0.2, 0.05, this.delay, 0.02);
  }

  /** ... und in die nächste Brut */
  wispHit(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastWispHit < 0.05) return;
    this.lastWispHit = t;
    const f = 900 + Math.random() * 300;
    this.tone('sine', f, f * 0.35, t, 0.12, 0.14, this.sfxBus);
    this.burst('bandpass', 1400, 2, t, 0.08, 0.12, this.sfxBus, 500);
  }

  /** Säge-Kern: ein Blatt prallt von der Mauer ab */
  sawBounce(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastSaw < 0.05) return;
    this.lastSaw = t;
    const p = 0.9 + Math.random() * 0.3;
    this.tone('triangle', 2600 * p, 1900 * p, t, 0.14, 0.12 * vol, this.sfxBus);
    this.tone('square', 3900 * p, 3500 * p, t, 0.05, 0.04 * vol, this.sfxBus);
    this.burst('highpass', 6500, 0.6, t, 0.04, 0.12 * vol, this.sfxBus);
  }

  /** Sog-Kern: ein Schlund reißt auf ... */
  vortex(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastVortex < 0.1) return;
    this.lastVortex = t;
    this.tone('sine', 60, 150, t, 0.5, 0.4 * vol, this.sfxBus, 0.03);
    this.tone('sawtooth', 90, 300, t, 0.5, 0.08 * vol, this.sfxBus, 0.05);
    this.burst('bandpass', 300, 2, t, 0.5, 0.2 * vol, this.sfxBus, 1800);
  }

  /** ... und fällt in sich zusammen */
  vortexEnd(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastVortexEnd < 0.08) return;
    this.lastVortexEnd = t;
    this.tone('sine', 240, 40, t, 0.22, 0.5 * vol, this.sfxBus);
    this.burst('lowpass', 1600, 0.8, t, 0.16, 0.3 * vol, this.sfxBus, 150);
  }

  // ---------------------------------------------------------------- Sonderwaffen

  /** Flinte: breiter Knall mit Bauch */
  shotgun(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('lowpass', 3800, 0.6, t, 0.26, 0.75, this.sfxBus, 260);
    this.burst('bandpass', 1500, 0.8, t, 0.09, 0.4, this.sfxBus, 600);
    this.tone('sine', 170, 42, t, 0.24, 0.6, this.sfxBus);
    this.tone('square', 95, 48, t, 0.08, 0.16, this.sfxBus);
  }

  /** Flinte: der Vorderschaft fährt zurück und wieder vor */
  pump(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const [dt, f] of [[0, 1700], [0.13, 2300]]) {
      this.burst('bandpass', f, 2.2, t + dt, 0.045, 0.3, this.sfxBus);
      this.tone('triangle', f * 0.16, f * 0.09, t + dt, 0.04, 0.16, this.sfxBus);
    }
  }

  /**
   * Kettensäge: rev = 0 (aus), um 0.3 Leerlauf, 1 Vollgas; bite = die Kette frisst sich gerade in
   * etwas. Der Motor entsteht beim ersten Aufruf und läuft danach stumm weiter.
   */
  saw(rev: number, bite = false): void {
    if (!this.ctx || (rev <= 0 && !this.sawNodes)) return;
    const ctx = this.ctx;
    if (!this.sawNodes) {
      const o1 = ctx.createOscillator();
      o1.type = 'sawtooth';
      const o2 = ctx.createOscillator();
      o2.type = 'square';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 1.4;
      // Tuckern: im Leerlauf hört man die einzelnen Zündungen
      const trem = ctx.createGain();
      trem.gain.value = 0.62;
      const lfo = ctx.createOscillator();
      lfo.type = 'square';
      const lfoG = ctx.createGain();
      lfo.connect(lfoG);
      lfoG.connect(trem.gain);
      const g = ctx.createGain();
      g.gain.value = 0;
      o1.connect(lp);
      o2.connect(lp);
      lp.connect(trem);
      trem.connect(g);
      // die Kette: Rauschen, das beim Sägen tiefer und lauter wird
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.Q.value = 0.9;
      const ng = ctx.createGain();
      ng.gain.value = 0;
      src.connect(nf);
      nf.connect(ng);
      ng.connect(g);
      g.connect(this.sfxBus);
      o1.start();
      o2.start();
      lfo.start();
      src.start();
      this.sawNodes = { o1, o2, lp, lfo, lfoG, nf, ng, g };
      this.sawRev = -1;
    }
    if (Math.abs(rev - this.sawRev) < 0.01 && bite === this.sawBite) return;
    this.sawRev = rev;
    this.sawBite = bite;
    const n = this.sawNodes;
    const t = ctx.currentTime;
    const f = 46 + rev * 78 - (bite ? 16 : 0);
    n.o1.frequency.setTargetAtTime(f, t, 0.05);
    n.o2.frequency.setTargetAtTime(f * 1.5 + 2, t, 0.05);
    n.lp.frequency.setTargetAtTime(520 + rev * 2300, t, 0.05);
    n.lfo.frequency.setTargetAtTime(12 + rev * 26, t, 0.05);
    n.lfoG.gain.setTargetAtTime(0.38 - rev * 0.24, t, 0.05);
    n.nf.frequency.setTargetAtTime(bite ? 1250 : 2700, t, 0.04);
    n.ng.gain.setTargetAtTime(rev > 0.5 ? (bite ? 0.55 : 0.2) * rev : 0, t, 0.04);
    n.g.gain.setTargetAtTime(rev <= 0 ? 0 : 0.07 + rev * 0.15, t, 0.06);
  }

  /** Granatwerfer: dumpfes Plopp */
  grenade(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 240, 62, t, 0.14, 0.55, this.sfxBus);
    this.burst('lowpass', 1300, 1.2, t, 0.1, 0.4, this.sfxBus, 300);
    this.burst('bandpass', 2800, 2, t + 0.02, 0.04, 0.12, this.sfxBus);
  }

  /** Eine Granate springt auf */
  tink(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastTink < 0.05) return;
    this.lastTink = t;
    const p = 0.9 + Math.random() * 0.25;
    this.tone('triangle', 1500 * p, 950 * p, t, 0.05, 0.16 * vol, this.sfxBus);
    this.burst('highpass', 4200, 0.7, t, 0.03, 0.1 * vol, this.sfxBus);
  }

  /** Plasmawerfer: ein kurzer, singender Bolzen */
  plasma(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastPlasma < 0.045) return;
    this.lastPlasma = t;
    const p = 0.94 + Math.random() * 0.12;
    this.tone('sawtooth', 980 * p, 230, t, 0.1, 0.13, this.sfxBus);
    this.tone('sine', 1900 * p, 520, t, 0.07, 0.12, this.sfxBus);
    this.burst('bandpass', 2600, 2.4, t, 0.05, 0.1, this.sfxBus, 900);
  }

  /** Ein Plasmabolzen schlägt ein */
  plasmaHit(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastPlasmaHit < 0.05) return;
    this.lastPlasmaHit = t;
    this.burst('highpass', 3000, 0.8, t, 0.09, 0.16 * vol, this.sfxBus, 7000);
    this.tone('sine', 420, 140, t, 0.08, 0.12 * vol, this.sfxBus);
  }

  /** Raketenwerfer: die Rakete faucht aus dem Rohr */
  rocket(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 420, 0.7, t, 0.55, 0.5, this.sfxBus, 2600);
    this.burst('lowpass', 900, 0.8, t, 0.18, 0.5, this.sfxBus, 200);
    this.tone('sawtooth', 130, 58, t, 0.3, 0.22, this.sfxBus);
  }

  /** Granate oder Rakete geht hoch: tiefer und länger als die Sprengladung; size 1 = Granate, 2 = Rakete */
  blast(vol: number, size = 1): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastBlast < 0.06) return;
    this.lastBlast = t;
    const k = size > 1 ? 1.35 : 1;
    this.burst('lowpass', 2400, 0.7, t, 0.42 * k, 0.75 * vol, this.sfxBus, 70);
    this.tone('sine', 130 / k, 28, t, 0.45 * k, 0.75 * vol, this.sfxBus);
    this.tone('triangle', 62, 30, t + 0.03, 0.5 * k, 0.3 * vol, this.sfxBus);
    this.burst('bandpass', 3400, 0.8, t, 0.06, 0.25 * vol, this.sfxBus);
    if (size > 1) this.burst('lowpass', 420, 0.5, t + 0.12, 0.7, 0.3 * vol, this.sfxBus, 90);
  }

  /** Eine Sonderwaffe erscheint in der Arena */
  armSpawn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 1900, 3, t, 0.06, 0.25, this.sfxBus);
    [50, 57, 62].forEach((n, i) => this.tone('square', midi(n), midi(n), t + 0.05 + i * 0.07, 0.12, 0.1, this.sfxBus));
    this.tone('triangle', midi(74), midi(74), t + 0.26, 0.3, 0.12, this.delay);
  }

  /** Sonderwaffe aufgenommen: sattes Einrasten */
  armPickup(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 1300, 2, t, 0.05, 0.4, this.sfxBus);
    this.burst('bandpass', 2400, 2.5, t + 0.1, 0.05, 0.4, this.sfxBus);
    this.tone('square', 110, 82, t, 0.12, 0.2, this.sfxBus);
    [62, 69, 74].forEach((n, i) => this.tone('sawtooth', midi(n), midi(n), t + 0.12 + i * 0.05, 0.14, 0.08, this.sfxBus));
  }

  /** Waffenwechsel */
  swap(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 2100, 2.5, t, 0.04, 0.25, this.sfxBus);
    this.tone('triangle', 300, 190, t, 0.05, 0.14, this.sfxBus);
  }

  /** Die Sonderwaffe ist leer */
  armEmpty(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('highpass', 3600, 1, t, 0.03, 0.22, this.sfxBus);
    this.tone('square', 190, 120, t + 0.04, 0.1, 0.12, this.sfxBus);
  }

  /** Kettenblitz springt über */
  zap(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastZap < 0.05) return;
    this.lastZap = t;
    const f = 1700 + Math.random() * 900;
    this.tone('square', f, f * 0.3, t, 0.07, 0.07, this.sfxBus);
    this.burst('highpass', 6000, 0.5, t, 0.05, 0.1, this.sfxBus);
  }

  /** Ein Munitionskern erscheint am Altar */
  coreSpawn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [86, 93, 98, 105].forEach((n, i) => {
      this.tone('triangle', midi(n), midi(n), t + 0.25 + i * 0.07, 0.3, 0.1, this.sfxBus, 0.01);
      this.tone('sine', midi(n), midi(n), t + 0.25 + i * 0.07, 0.4, 0.09, this.delay, 0.01);
    });
  }

  /** Kern geladen: die Waffe fährt hoch */
  corePickup(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 110, 660, t, 0.26, 0.2, this.sfxBus, 0.01);
    this.burst('bandpass', 500, 2, t, 0.26, 0.16, this.sfxBus, 3600);
    [69, 76, 81, 88].forEach((n, i) => this.tone('square', midi(n), midi(n), t + 0.12 + i * 0.045, 0.14, 0.11, this.sfxBus));
    this.tone('triangle', midi(93), midi(93), t + 0.3, 0.35, 0.12, this.delay);
  }

  /** Kern verbraucht */
  coreEnd(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('triangle', midi(76), midi(69), t, 0.12, 0.14, this.sfxBus);
    this.tone('triangle', midi(69), midi(57), t + 0.1, 0.2, 0.12, this.sfxBus);
  }

  /** Entladung: dumpfer Schlag, der nach außen wegrollt */
  discharge(level: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const k = 0.75 + level * 0.05;
    this.tone('sine', 190, 24, t, 0.9, 0.9 * k, this.sfxBus);
    this.tone('sawtooth', 620, 36, t, 0.45, 0.28 * k, this.sfxBus);
    this.burst('lowpass', 3200, 0.7, t, 0.85, 0.8 * k, this.sfxBus, 70);
    this.burst('bandpass', 400, 1.5, t + 0.03, 0.4, 0.22, this.sfxBus, 5000);
    this.tone('triangle', midi(50), midi(38), t + 0.05, 0.8, 0.16, this.delay, 0.01);
  }

  /** Entladung noch nicht bereit */
  denied(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastDenied < 0.25) return;
    this.lastDenied = t;
    this.tone('square', 150, 110, t, 0.07, 0.12, this.sfxBus);
  }

  hit(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastHit < 0.04) return;
    this.lastHit = t;
    this.tone('square', 520 + Math.random() * 120, 240, t, 0.045, 0.11, this.sfxBus);
  }

  kill(big: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // viele gleichzeitige Kills (Entladung, Explosion) nicht aufeinanderstapeln
    if (!big && t - this.lastKill < 0.03) return;
    this.lastKill = t;
    const f = big ? 150 : 300 + Math.random() * 120;
    this.tone('sawtooth', f, f * 0.22, t, big ? 0.5 : 0.2, big ? 0.34 : 0.2, this.sfxBus);
    this.burst('lowpass', big ? 900 : 1600, 1, t, big ? 0.45 : 0.16, big ? 0.4 : 0.24, this.sfxBus, 200);
  }

  explode(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('lowpass', 2400, 0.7, t, 0.7, 0.85, this.sfxBus, 90);
    this.tone('sine', 130, 28, t, 0.55, 0.8, this.sfxBus);
  }

  hurt(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 190, 60, t, 0.22, 0.4, this.sfxBus);
    this.burst('bandpass', 700, 1.2, t, 0.12, 0.3, this.sfxBus);
  }

  pickup(power: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = power ? [74, 78, 81, 86, 90] : [81, 88];
    notes.forEach((n, i) => this.tone('triangle', midi(n), midi(n), t + i * 0.055, 0.16, 0.22, this.sfxBus));
  }

  levelUp(level: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const base = 62 + level * 2;
    [0, 7, 12].forEach((n, i) => {
      this.tone('square', midi(base + n), midi(base + n), t + i * 0.06, 0.14, 0.12, this.sfxBus);
      this.tone('triangle', midi(base + n + 12), midi(base + n + 12), t + i * 0.06, 0.18, 0.1, this.delay);
    });
  }

  spit(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('triangle', 720, 220, t, 0.2, 0.16, this.sfxBus);
    this.burst('highpass', 3000, 0.5, t, 0.08, 0.08, this.sfxBus);
  }

  spawn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastSpawn < 0.12) return;
    this.lastSpawn = t;
    this.burst('bandpass', 300, 3, t, 0.3, 0.1, this.sfxBus, 1400);
  }

  wave(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', midi(38), midi(38), t, 0.9, 0.22, this.sfxBus, 0.02);
    this.tone('sawtooth', midi(45), midi(45), t, 0.9, 0.16, this.sfxBus, 0.02);
    this.tone('triangle', midi(62), midi(62), t + 0.1, 0.7, 0.14, this.delay, 0.02);
  }

  /** Die Welle ist geschafft: vier Töne aufwärts, der letzte hallt nach */
  waveDone(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [62, 66, 69, 74].forEach((n, i) => {
      this.tone('triangle', midi(n), midi(n), t + i * 0.11, i === 3 ? 0.9 : 0.3, 0.2, this.sfxBus, 0.01);
      if (i === 3) this.tone('triangle', midi(n + 12), midi(n + 12), t + i * 0.11, 0.8, 0.1, this.delay, 0.02);
    });
  }

  death(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 220, 30, t, 1.4, 0.45, this.sfxBus, 0.01);
    this.tone('square', 110, 25, t + 0.05, 1.2, 0.2, this.sfxBus, 0.01);
    this.burst('lowpass', 1800, 0.7, t, 1.0, 0.4, this.sfxBus, 80);
  }

  click(): void {
    if (!this.ctx) return;
    this.tone('square', 660, 880, this.ctx.currentTime, 0.06, 0.1, this.sfxBus);
  }

  /** Der Helm rastet ein (dumpfer Schlag, die Dichtung zischt, die Anzeigen fahren hoch) – oder wird abgenommen. */
  helm(on: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (on) {
      this.tone('sine', 120, 46, t, 0.16, 0.34, this.sfxBus);
      this.burst('lowpass', 900, 0.8, t, 0.07, 0.3, this.sfxBus, 240);
      this.burst('highpass', 5200, 0.6, t + 0.05, 0.3, 0.1, this.sfxBus, 2400);
      [79, 86, 91].forEach((n, i) => this.tone('square', midi(n), midi(n), t + 0.3 + i * 0.07, 0.06, 0.07, this.sfxBus));
      this.tone('triangle', midi(91), midi(91), t + 0.44, 0.3, 0.06, this.delay, 0.01);
    } else {
      this.burst('highpass', 2600, 0.6, t, 0.2, 0.12, this.sfxBus, 6000);
      this.tone('sine', 70, 130, t, 0.1, 0.2, this.sfxBus);
      this.tone('square', midi(79), midi(67), t, 0.09, 0.06, this.sfxBus);
    }
  }

  /** Etwas gerät in die Glut. player: der Spieler selbst verbrennt sich (lauter, mit Schmerz). */
  sizzle(player: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (!player && t - this.lastSizzle < 0.12) return;
    this.lastSizzle = t;
    this.burst('highpass', 3600, 0.7, t, player ? 0.34 : 0.26, player ? 0.34 : 0.16, this.sfxBus, 7500);
    this.burst('bandpass', 900, 1.4, t, 0.2, player ? 0.22 : 0.1, this.sfxBus, 300);
    if (player) this.tone('sawtooth', 150, 70, t, 0.16, 0.26, this.sfxBus);
  }

  /** Sprung: kurzes Fauchen */
  dash(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 500, 0.8, t, 0.17, 0.3, this.sfxBus, 3400);
    this.tone('sine', 210, 520, t, 0.12, 0.14, this.sfxBus);
  }

  /** Ein Schutzsiegel fängt einen Treffer ab und zerspringt */
  block(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('triangle', midi(88), midi(88), t, 0.28, 0.2, this.sfxBus);
    this.tone('square', midi(95), midi(83), t + 0.02, 0.14, 0.08, this.sfxBus);
    this.burst('highpass', 5200, 0.5, t, 0.09, 0.16, this.sfxBus);
  }

  /** Multikill – je größer (tier 0..3), desto länger die Tonleiter */
  multi(tier: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [74, 78, 81, 86, 90, 93].slice(0, 3 + tier).forEach((n, i) => {
      this.tone('square', midi(n), midi(n), t + i * 0.045, 0.1, 0.1, this.sfxBus);
      this.tone('triangle', midi(n + 12), midi(n + 12), t + i * 0.045, 0.16, 0.07, this.delay);
    });
  }

  /** Segen gewählt: heller Akkord, der sich auffächert */
  perk(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [62, 69, 74, 78, 81].forEach((n, i) => {
      this.tone('triangle', midi(n), midi(n), t + i * 0.035, 0.7, 0.13, this.sfxBus, 0.01);
      this.tone('sine', midi(n + 12), midi(n + 12), t + i * 0.035, 0.9, 0.08, this.delay, 0.01);
    });
    this.burst('highpass', 6500, 0.5, t, 0.35, 0.08, this.sfxBus);
  }

  /** Phönix: aus der Asche – ein Aufheulen, dann der Schlag */
  phoenix(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 80, 880, t, 0.5, 0.3, this.sfxBus, 0.02);
    this.burst('bandpass', 300, 1.2, t, 0.5, 0.3, this.sfxBus, 5000);
    this.tone('sine', 170, 26, t + 0.1, 0.9, 0.7, this.sfxBus);
    [74, 81, 86, 93].forEach((n, i) => this.tone('triangle', midi(n), midi(n), t + 0.2 + i * 0.06, 0.5, 0.12, this.delay, 0.01));
  }

  /** Raureif: die Brut erstarrt – gläsernes Klirren, das absinkt und ausfriert */
  frost(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [98, 93, 91, 86, 81].forEach((n, i) => {
      this.tone('triangle', midi(n), midi(n - 1), t + i * 0.045, 0.5, 0.11, this.sfxBus, 0.004);
      this.tone('sine', midi(n + 12), midi(n + 12), t + i * 0.045, 0.7, 0.06, this.delay, 0.004);
    });
    this.burst('highpass', 8000, 0.6, t, 0.55, 0.14, this.sfxBus, 3200);
    this.tone('sine', 480, 150, t, 0.7, 0.2, this.sfxBus, 0.01);
  }

  /** Schutzsiegel aufgesammelt: heller Schlag auf Metall */
  seal(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('triangle', midi(76), midi(76), t, 0.3, 0.2, this.sfxBus);
    this.tone('triangle', midi(83), midi(83), t + 0.05, 0.4, 0.18, this.sfxBus);
    this.tone('sine', midi(95), midi(95), t + 0.05, 0.6, 0.08, this.delay);
    this.burst('highpass', 5200, 0.5, t, 0.06, 0.12, this.sfxBus);
  }

  /** Ein Lebenslicht entzündet sich: warmer Dreiklang, der aufsteigt */
  candle(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [62, 66, 69, 74, 81].forEach((n, i) => {
      this.tone('triangle', midi(n), midi(n), t + i * 0.07, 0.5, 0.16, this.sfxBus, 0.01);
      this.tone('sine', midi(n + 12), midi(n + 12), t + i * 0.07, 0.8, 0.08, this.delay, 0.01);
    });
    this.burst('bandpass', 1800, 1.5, t, 0.2, 0.08, this.sfxBus, 4200);
  }

  /** Ein Lebenslicht erlischt und trägt einen zurück: ein Hauch, dann der Schlag */
  rekindle(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 2400, 0.9, t, 0.35, 0.3, this.sfxBus, 300);
    this.tone('sine', 150, 28, t + 0.08, 0.9, 0.65, this.sfxBus);
    this.tone('triangle', midi(69), midi(57), t, 0.45, 0.2, this.sfxBus, 0.01);
    [69, 76, 81].forEach((n, i) => this.tone('triangle', midi(n), midi(n), t + 0.28 + i * 0.07, 0.5, 0.12, this.delay, 0.01));
  }

  /** Die Seelenschale ist voll: über dem Altar wartet ein Segen – zwei Glockenschläge */
  boon(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [74, 81].forEach((n, i) => {
      const at = t + i * 0.22;
      this.tone('sine', midi(n), midi(n), at, 1.1, 0.2, this.sfxBus, 0.004);
      this.tone('triangle', midi(n + 12), midi(n + 12), at, 0.8, 0.1, this.delay, 0.004);
      this.tone('sine', midi(n + 19), midi(n + 19), at, 0.5, 0.05, this.sfxBus, 0.004);
    });
    this.burst('highpass', 6500, 0.5, t, 0.3, 0.07, this.sfxBus);
  }

  /** Blutmond: eine tiefe Glocke kündigt den Fürsten an */
  bossWarn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let k = 0; k < 2; k++) {
      const at = t + k * 1.1;
      this.tone('sine', midi(38 + this.key), midi(38 + this.key), at, 1.6, 0.5, this.sfxBus, 0.005);
      this.tone('triangle', midi(50 + this.key), midi(50 + this.key), at, 1.2, 0.22, this.sfxBus, 0.005);
      this.tone('sine', midi(56 + this.key), midi(56 + this.key), at, 0.9, 0.12, this.delay, 0.005);
    }
    this.burst('lowpass', 200, 1, t, 2.4, 0.3, this.sfxBus, 90);
  }

  /** Der Fürst erscheint: Grollen von unten, darüber ein Schrei */
  bossSpawn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 48, 96, t, 1.0, 0.4, this.sfxBus, 0.05);
    this.tone('square', 760, 190, t + 0.25, 0.7, 0.13, this.sfxBus, 0.02);
    this.tone('sawtooth', 770, 196, t + 0.25, 0.7, 0.1, this.delay, 0.02);
    this.burst('bandpass', 250, 1.5, t, 1.0, 0.3, this.sfxBus, 2400);
  }

  /** Er holt zu einem Zauber aus (blink: er löst sich auf) */
  bossCast(blink: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (blink) this.tone('sine', 1300, 240, t, 0.3, 0.14, this.sfxBus);
    else {
      this.tone('triangle', 260, 880, t, 0.5, 0.14, this.sfxBus, 0.02);
      this.tone('sawtooth', 130, 440, t, 0.5, 0.07, this.delay, 0.02);
    }
  }

  /** Er setzt sich an anderer Stelle wieder zusammen */
  bossBlink(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 2600, 2, t, 0.28, 0.2, this.sfxBus, 400);
    this.tone('sine', 240, 1100, t + 0.05, 0.22, 0.12, this.sfxBus);
  }

  /** Der Fürst fällt: langes Aufheulen, das absackt – die Explosionen kommen einzeln dazu */
  bossDie(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 520, 40, t, 1.5, 0.34, this.sfxBus, 0.02);
    this.tone('square', 262, 30, t + 0.04, 1.5, 0.16, this.sfxBus, 0.02);
    this.burst('lowpass', 2600, 0.7, t, 1.5, 0.35, this.sfxBus, 120);
    [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => this.tone('triangle', midi(n), midi(n), t + 1.5 + i * 0.07, 0.5, 0.12, this.delay, 0.01));
  }

  /** Ein Schuss prallt am Schild eines Gezeichneten ab */
  clink(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastClink < 0.05) return;
    this.lastClink = t;
    const p = 0.94 + Math.random() * 0.12;
    this.tone('triangle', midi(96) * p, midi(91) * p, t, 0.07, 0.11, this.sfxBus);
    this.burst('highpass', 6000, 0.6, t, 0.03, 0.08, this.sfxBus);
  }

  /** Der Schild bricht: Glas, das zerspringt */
  shatter(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('highpass', 4200, 0.6, t, 0.22, 0.26, this.sfxBus, 9000);
    [91, 86, 95, 83].forEach((n, i) => this.tone('triangle', midi(n), midi(n - 5), t + i * 0.025, 0.16, 0.09, this.sfxBus));
  }

  /** Der Aschefürst zeichnet Male auf den Boden: es grollt von unten herauf */
  omen(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 46, 110, t, 0.8, 0.26, this.sfxBus, 0.05);
    this.burst('bandpass', 220, 1.4, t, 0.85, 0.22, this.sfxBus, 1800);
  }

  /** Eine Glutsäule bricht hervor */
  erupt(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastErupt < 0.07) return;
    this.lastErupt = t;
    this.burst('lowpass', 3000, 0.8, t, 0.4, 0.42, this.sfxBus, 240);
    this.burst('highpass', 3200, 0.6, t, 0.25, 0.14, this.sfxBus, 7000);
    this.tone('sine', 150, 42, t, 0.3, 0.4, this.sfxBus);
  }

  /** Ein Mutator ergreift die Welle: zwei schiefe Töne, die sich reiben */
  mutator(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('square', midi(57), midi(57), t, 0.5, 0.11, this.sfxBus, 0.01);
    this.tone('square', midi(63), midi(63), t + 0.12, 0.5, 0.11, this.sfxBus, 0.01);
    this.tone('triangle', midi(75), midi(69), t + 0.24, 0.7, 0.14, this.delay, 0.01);
  }

  /** Ein Fallgitter rasselt in seiner Führung: gleich bewegt es sich. vol: 0..1 je nach Nähe */
  gateWarn(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const at = t + i * 0.07 + Math.random() * 0.02;
      const p = 0.9 + Math.random() * 0.25;
      this.tone('square', 620 * p, 540 * p, at, 0.045, 0.05 * vol, this.sfxBus);
      this.burst('bandpass', 3400 * p, 3, at, 0.05, 0.12 * vol, this.sfxBus);
    }
  }

  /** Die Knochenorgel zieht die Gitter: ein Akkord aus hohlen Pfeifen, der über `dur` Sekunden steht */
  boneOrgan(vol: number, chord: number, dur: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [
      [38, 50, 53, 57, 62],
      [37, 49, 52, 58, 61],
      [36, 48, 53, 56, 60],
      [33, 45, 52, 55, 61],
    ][chord & 3];
    notes.forEach((n, i) => {
      const f = midi(n + this.key);
      const at = t + i * 0.035;
      this.tone('triangle', f, f * 0.998, at, dur, 0.085 * vol, this.sfxBus, 0.09);
      this.tone('sine', f * 2.003, f * 2, at, dur * 0.9, 0.03 * vol, this.delay, 0.12);
      if (i > 1) this.tone('square', f * 1.001, f, at, dur * 0.8, 0.008 * vol, this.delay, 0.1);
    });
    // der Wind in den Pfeifen
    this.burst('bandpass', 900, 0.8, t, dur, 0.05 * vol, this.sfxBus, 500);
  }

  /** Ein Schädel dreht sich: trockenes Knacken – beim Riesen ein tiefes Mahlen */
  boneTurn(vol: number, giant: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (giant) {
      this.burst('lowpass', 420, 1.2, t, 0.5, 0.42 * vol, this.sfxBus, 140);
      this.tone('sawtooth', 58, 47, t, 0.45, 0.07 * vol, this.sfxBus, 0.06);
      return;
    }
    for (let i = 0; i < 2; i++) this.burst('bandpass', 2100 + Math.random() * 900, 6, t + i * 0.05, 0.03, 0.16 * vol, this.sfxBus);
  }

  /** Ein Fallgitter schlägt auf: Eisen auf Stein */
  gateSlam(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastSlam < 0.04) return;
    this.lastSlam = t;
    this.tone('sine', 96, 34, t, 0.34, 0.75 * vol, this.sfxBus);
    this.burst('lowpass', 1800, 0.8, t, 0.3, 0.6 * vol, this.sfxBus, 160);
    this.tone('square', 233, 207, t, 0.5, 0.07 * vol, this.delay);
    this.tone('square', 349, 311, t, 0.4, 0.05 * vol, this.delay);
    this.burst('highpass', 5200, 0.7, t, 0.09, 0.2 * vol, this.sfxBus);
  }

  /** Fallgitter werden hochgezogen: Kettenrasseln, das ansteigt */
  gateRise(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 9; i++) {
      const at = t + i * 0.11;
      this.burst('bandpass', 1500 + i * 160, 4, at, 0.06, 0.16 * vol, this.sfxBus);
      this.tone('square', 150 + i * 14, 130 + i * 14, at, 0.05, 0.045 * vol, this.sfxBus);
    }
    this.tone('sawtooth', 52, 78, t, 1.0, 0.1 * vol, this.sfxBus, 0.08);
  }

  /** Ein Eissiegel ist geladen: ein gläserner Ruf, darunter fährt ein Riss durchs Eis */
  sealWake(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [86, 93, 98].forEach((n, i) => {
      this.tone('triangle', midi(n + this.key), midi(n + this.key), t + i * 0.09, 0.6, 0.1 * vol, this.sfxBus, 0.005);
      this.tone('sine', midi(n + 12 + this.key), midi(n + 12 + this.key), t + i * 0.09, 0.9, 0.05 * vol, this.delay, 0.005);
    });
    this.tone('sawtooth', 70, 38, t, 0.7, 0.16 * vol, this.sfxBus, 0.02);
    this.burst('highpass', 3000, 0.7, t, 0.35, 0.16 * vol, this.sfxBus, 8000);
  }

  /** Das Eis eines Siegels knackt; k = 0..1: wie weit es schon gerissen ist */
  sealCrack(vol: number, k: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const n = 2 + Math.round(k * 2);
    for (let i = 0; i < n; i++) {
      const at = t + i * 0.045 + Math.random() * 0.025;
      const p = 0.8 + Math.random() * 0.5;
      this.burst('highpass', 3800 * p, 2.5, at, 0.035, 0.22 * vol, this.sfxBus, 7500);
      this.tone('triangle', 1900 * p, 700 * p, at, 0.05, 0.07 * vol, this.sfxBus);
    }
    // darunter ächzt der Gletscher
    this.tone('sawtooth', 58 + 30 * k, 44, t, 0.3, (0.07 + 0.08 * k) * vol, this.sfxBus, 0.03);
  }

  /** Ein Eissiegel birst: dumpfer Schlag, splitterndes Eis, Brocken prasseln nach */
  sealBreak(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 120, 30, t, 0.5, 0.8 * vol, this.sfxBus);
    this.burst('lowpass', 2400, 0.8, t, 0.45, 0.55 * vol, this.sfxBus, 180);
    this.burst('highpass', 4200, 0.6, t, 0.5, 0.34 * vol, this.sfxBus, 9500);
    [98, 91, 95, 86, 102, 89, 93].forEach((n, i) => {
      const at = t + 0.03 + i * 0.05 + Math.random() * 0.03;
      this.tone('triangle', midi(n), midi(n - 7), at, 0.16, 0.09 * vol, this.sfxBus);
      this.tone('sine', midi(n + 12), midi(n + 5), at, 0.3, 0.04 * vol, this.delay);
    });
    for (let i = 0; i < 6; i++) this.burst('bandpass', 2200 + Math.random() * 2600, 3, t + 0.25 + i * 0.09 + Math.random() * 0.05, 0.05, 0.12 * vol, this.sfxBus);
  }

  // ---- Kulisse der Frostwarte

  /** Ein Eiskristall klingt, wenn man ihn streift: ein gläserner Ton aus der Tonart der Arena – jeder Kristall hat seinen */
  chime(step: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const n = 84 + this.key + [0, 3, 7, 10, 12, 15][step % 6];
    this.tone('sine', midi(n), midi(n), t, 0.9, 0.07, this.delay, 0.004);
    this.tone('triangle', midi(n + 12), midi(n + 12), t, 0.35, 0.035, this.sfxBus, 0.002);
    this.tone('sine', midi(n + 19), midi(n + 19), t + 0.05, 0.5, 0.02, this.delay, 0.004);
  }

  /** Ein Pinguin schimpft: zwei heisere, näselnde Rufe */
  squawk(vol: number): void {
    if (!this.ctx || vol <= 0.01) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const at = t + i * 0.16;
      const p = 0.9 + Math.random() * 0.25;
      this.tone('sawtooth', 520 * p, 380 * p, at, 0.11, 0.07 * vol, this.sfxBus, 0.01);
      this.tone('square', 790 * p, 610 * p, at, 0.1, 0.03 * vol, this.sfxBus, 0.01);
      this.burst('bandpass', 1700 * p, 5, at, 0.1, 0.07 * vol, this.sfxBus, 1200);
    }
  }

  /** Ein Rabe krächzt: zwei, drei raue Rufe, jeder etwas tiefer */
  caw(vol: number): void {
    if (!this.ctx || vol <= 0.01) return;
    const t = this.ctx.currentTime;
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const at = t + i * 0.23;
      const p = (0.92 + Math.random() * 0.14) * (1 - i * 0.05);
      this.tone('sawtooth', 410 * p, 300 * p, at, 0.15, 0.06 * vol, this.sfxBus, 0.015);
      this.burst('bandpass', 1250 * p, 3.2, at, 0.16, 0.11 * vol, this.sfxBus, 850);
    }
  }

  /** Das Eis des Sees ächzt: etwas Großes zieht darunter vorbei */
  iceGroan(vol: number): void {
    if (!this.ctx || vol <= 0.01) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 58, 41, t, 2.2, 0.3 * vol, this.sfxBus, 0.5);
    this.tone('sine', 87, 62, t + 0.3, 1.8, 0.14 * vol, this.delay, 0.4);
    this.tone('triangle', 116, 82, t + 0.1, 1.6, 0.05 * vol, this.sfxBus, 0.5);
    // ... und es knackt nach
    for (let i = 0; i < 3; i++) {
      const at = t + 0.9 + i * 0.35 + Math.random() * 0.2;
      this.burst('highpass', 3000 + Math.random() * 1500, 2, at, 0.04, 0.09 * vol, this.delay, 6500);
      this.tone('triangle', 1500, 500, at, 0.06, 0.03 * vol, this.sfxBus);
    }
  }

  /** Aus der Funkbude: Rauschen, darin ein paar Morsezeichen, die niemand mehr sendet */
  radio(vol: number): void {
    if (!this.ctx || vol <= 0.01) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 2400, 1.2, t, 1.3, 0.05 * vol, this.sfxBus, 1700);
    const f = 880 + Math.random() * 260;
    let at = t + 0.12;
    const n = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const d = Math.random() < 0.4 ? 0.15 : 0.05;
      this.tone('sine', f, f, at, d, 0.04 * vol, this.sfxBus, 0.004);
      at += d + 0.07;
    }
  }

  /** Wackelkontakt: eine Lampe knistert und sprüht Funken */
  spark(vol: number): void {
    if (!this.ctx || vol <= 0.01) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) this.burst('highpass', 5000 + Math.random() * 3000, 1.5, t + i * 0.035 + Math.random() * 0.02, 0.025, 0.12 * vol, this.sfxBus);
    this.tone('square', 110, 100, t, 0.09, 0.03 * vol, this.sfxBus, 0.002);
  }

  /** Das Auge im Eis öffnet sich: ein tiefer Atemzug, darüber ein dünner, schiefer Akkord */
  eyeOpen(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 44, 33, t, 2.4, 0.22, this.sfxBus, 0.6);
    this.burst('lowpass', 300, 1.2, t, 2.2, 0.2, this.sfxBus, 900);
    [72, 73, 79].forEach((n, i) => this.tone('sine', midi(n + this.key), midi(n + this.key - 1), t + 0.25 + i * 0.12, 1.8, 0.05, this.delay, 0.3));
  }

  /** Der Frostfürst ruft den Whiteout: der Wind heult auf, darüber ein kalter, fallender Ruf */
  whiteout(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 380, 2.2, t, 2.6, 0.3, this.sfxBus, 1500);
    this.burst('highpass', 5200, 0.6, t + 0.2, 1.8, 0.1, this.sfxBus, 2400);
    for (let i = 0; i < 3; i++) {
      this.tone('triangle', midi(81 + this.key - i * 5), midi(74 + this.key - i * 5), t + i * 0.42, 0.7, 0.1, this.delay, 0.05);
      this.tone('sine', midi(69 + this.key - i * 5), midi(62 + this.key - i * 5), t + i * 0.42, 0.7, 0.08, this.sfxBus, 0.05);
    }
  }

  /**
   * Rauschen der Wasserfälle: v = 0..1 je nach Nähe (0 = aus). Die Quelle entsteht erst, wenn sie
   * zum ersten Mal gebraucht wird, und läuft danach stumm weiter.
   */
  setFalls(v: number): void {
    if (!this.ctx || (v <= 0 && !this.fallGain)) return;
    if (!this.fallGain) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      // tiefes Tosen und helles Zischen, beide leicht schwankend
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 520;
      const high = ctx.createBiquadFilter();
      high.type = 'bandpass';
      high.frequency.value = 2600;
      high.Q.value = 0.5;
      const hg = ctx.createGain();
      hg.gain.value = 0.35;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(low);
      src.connect(high);
      high.connect(hg);
      low.connect(g);
      hg.connect(g);
      g.connect(this.sfxBus);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.23;
      const lg = ctx.createGain();
      lg.gain.value = 130;
      lfo.connect(lg);
      lg.connect(low.frequency);
      lfo.start();
      src.start();
      this.fallGain = g;
    }
    if (Math.abs(v - this.fallVol) < 0.01) return;
    this.fallVol = v;
    this.fallGain.gain.setTargetAtTime(v * 0.34, this.ctx.currentTime, 0.15);
  }

  /** Etwas platscht ins Wasser. vol: 0..1 */
  splash(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastSplash < 0.1) return;
    this.lastSplash = t;
    this.burst('bandpass', 1500, 0.9, t, 0.24, 0.3 * vol, this.sfxBus, 420);
    this.burst('highpass', 4200, 0.6, t + 0.03, 0.2, 0.13 * vol, this.sfxBus, 7000);
    this.tone('sine', 190, 70, t, 0.13, 0.22 * vol, this.sfxBus);
  }

  /** Ein Schritt durchs Wasser */
  wade(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const p = 0.85 + Math.random() * 0.4;
    this.burst('bandpass', 1100 * p, 1.2, t, 0.13, 0.11, this.sfxBus, 500 * p);
    this.burst('highpass', 5000, 0.6, t + 0.02, 0.07, 0.035, this.sfxBus);
  }

  /** Landung nach einem Sturz von der Kante. power: 0..1 */
  land(power: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 120, 42, t, 0.16, 0.3 + 0.3 * power, this.sfxBus);
    this.burst('lowpass', 900, 0.7, t, 0.12, 0.16 + 0.2 * power, this.sfxBus, 200);
  }

  /** Der Flutfürst ruft das Wasser: ein Grollen aus der Tiefe, darüber ein schiefer Ruf */
  /**
   * Unwetter: Regen und Wind als Dauerschleifen. `rain` = Lautstärke (0 = aus), `roof` = wie sehr
   * man unter Dach steht (0 = im Freien, 1 = tief im Gemäuer: dort prasselt es nur noch dumpf),
   * `wind` = Stärke der Böe. `dry` = Schneefall: kein Prasseln, dafür heult der Wind umso mehr.
   */
  setStorm(rain: number, roof: number, wind: number, dry = false): void {
    if (!this.ctx || (rain <= 0 && !this.rainGain)) return;
    const ctx = this.ctx;
    if (!this.rainGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      // Prasseln: breites Rauschen, dessen Höhen das Dach schluckt
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 420;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 7000;
      lp.Q.value = 0.4;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(this.sfxBus);
      src.start(0, 0.31);
      this.rainGain = g;
      this.rainLp = lp;
      // Wind: schmales Band, das auf- und abheult
      const ws = ctx.createBufferSource();
      ws.buffer = this.noise;
      ws.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 340;
      bp.Q.value = 2.6;
      const wg = ctx.createGain();
      wg.gain.value = 0;
      ws.connect(bp);
      bp.connect(wg);
      wg.connect(this.sfxBus);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.13;
      const lg = ctx.createGain();
      lg.gain.value = 90;
      lfo.connect(lg);
      lg.connect(bp.frequency);
      lfo.start();
      ws.start(0, 0.57);
      this.windGain = wg;
      this.windBp = bp;
    }
    const t = ctx.currentTime;
    if (Math.abs(rain - this.rainVol) > 0.01 || Math.abs(roof - this.rainRoof) > 0.02 || dry !== this.rainDry) {
      this.rainVol = rain;
      this.rainRoof = roof;
      this.rainDry = dry;
      this.rainGain.gain.setTargetAtTime(dry ? 0 : rain * (0.2 - 0.11 * roof), t, 0.2);
      this.rainLp!.frequency.setTargetAtTime(7000 - 5900 * roof, t, 0.2);
    }
    const w = rain > 0 ? wind * (dry ? 1.5 : 1) : 0;
    if (Math.abs(w - this.windVol) > 0.01) {
      this.windVol = w;
      this.windGain!.gain.setTargetAtTime(w * (0.22 - 0.1 * roof), t, 0.35);
      this.windBp!.frequency.setTargetAtTime(300 + 260 * w, t, 0.5);
    }
  }

  /** Donner: rollt nach, je näher desto lauter und heller. vol 0..1 */
  thunder(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const v = Math.min(1, vol);
    // das Grollen: tiefes Rauschen in mehreren Schüben, die sich überlagern
    for (let i = 0; i < 4; i++) {
      const at = t + i * (0.16 + Math.random() * 0.22);
      this.burst('lowpass', 90 + Math.random() * 120 + 160 * v, 0.7, at, 1.1 + Math.random() * 1.3, (0.36 - i * 0.06) * v, this.sfxBus, 50);
    }
    this.tone('sine', 58, 30, t, 1.8, 0.3 * v, this.sfxBus, 0.04);
    this.burst('lowpass', 420, 0.5, t + 0.3, 2.4, 0.12 * v, this.delay, 90);
  }

  /** Einschlag: das Krachen, dem der Donner folgt. vol = wie nah (0..1) */
  strike(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastStrike < 0.09) return;
    this.lastStrike = t;
    const v = Math.min(1, vol);
    if (v > 0.3) {
      // der Riss: hell und hart
      this.burst('highpass', 2400, 0.5, t, 0.12, 0.5 * v, this.sfxBus, 6500);
      this.burst('bandpass', 1500, 0.8, t + 0.02, 0.3, 0.42 * v, this.sfxBus, 300);
      this.tone('sawtooth', 190, 40, t, 0.22, 0.24 * v, this.sfxBus);
    }
    this.thunder(0.25 + 0.75 * v);
  }

  /** Ein Mal glimmt auf: die Luft knistert, gleich schlägt es ein. */
  boltWarn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastBoltWarn < 0.12) return;
    this.lastBoltWarn = t;
    for (let i = 0; i < 5; i++) this.burst('highpass', 5200 + Math.random() * 2500, 2, t + i * 0.07 + Math.random() * 0.03, 0.03, 0.05 + i * 0.012, this.sfxBus);
    this.tone('square', midi(86 + this.key), midi(98 + this.key), t, 0.42, 0.028, this.delay, 0.3);
  }

  /** Die Gewitterfront zieht auf: fernes Grollen, darüber ein Hornruf. */
  frontWarn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.thunder(0.5);
    this.burst('bandpass', 300, 1.6, t, 3.2, 0.2, this.sfxBus, 820);
    for (let i = 0; i < 3; i++) {
      this.tone('sawtooth', midi(50 + this.key), midi(50 + this.key), t + i * 0.9, 0.55, 0.08, this.delay, 0.06);
      this.tone('triangle', midi(57 + this.key), midi(57 + this.key), t + i * 0.9, 0.55, 0.11, this.delay, 0.06);
      this.tone('triangle', midi(62 + this.key), midi(61 + this.key), t + i * 0.9 + 0.28, 0.4, 0.1, this.delay, 0.03);
    }
  }

  /** Ein Blitzableiter fängt den Blitz: Krachen mit metallischem Nachklang. */
  rodCatch(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const v = Math.min(1, vol);
    for (const [f, d] of [
      [311, 0.9],
      [466, 0.7],
      [933, 0.5],
    ]) {
      this.tone('triangle', f * 2, f * 1.97, t, d, 0.08 * v, this.delay, 0.002);
    }
    this.burst('bandpass', 3400, 4, t, 0.35, 0.2 * v, this.sfxBus, 1200);
  }

  floodWarn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 44, 62, t, 2.6, 0.2, this.sfxBus, 0.5);
    this.burst('lowpass', 260, 1.2, t, 2.8, 0.28, this.sfxBus, 900);
    for (let i = 0; i < 3; i++) {
      this.tone('triangle', midi(63 + this.key), midi(62 + this.key), t + i * 0.8, 0.5, 0.13, this.delay, 0.02);
      this.tone('square', midi(51 + this.key), midi(50 + this.key), t + i * 0.8, 0.4, 0.05, this.sfxBus, 0.02);
    }
  }

  /** Die Flut steigt: eine Woge rollt heran und bricht */
  floodRise(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('lowpass', 300, 0.8, t, 1.3, 0.6, this.sfxBus, 2600);
    this.burst('bandpass', 700, 0.7, t + 0.25, 1.2, 0.3, this.sfxBus, 3200);
    this.tone('sine', 70, 38, t, 1.0, 0.45, this.sfxBus, 0.05);
    this.burst('highpass', 3800, 0.5, t + 0.6, 0.9, 0.16, this.sfxBus, 6500);
  }

  /** Die Flut zehrt am Spieler: dumpfes Gurgeln */
  drown(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 240, 90, t, 0.2, 0.28, this.sfxBus);
    this.tone('sine', 330, 140, t + 0.07, 0.16, 0.16, this.sfxBus);
    this.burst('bandpass', 600, 2, t, 0.22, 0.24, this.sfxBus, 220);
    this.tone('sawtooth', 130, 64, t, 0.16, 0.2, this.sfxBus);
  }

  // ---------------------------------------------------------------- Die Hölle

  /**
   * Das Feuer der Hölle als Dauerschleife: ein tiefes Tosen, darüber ein Fauchen, das der
   * Funkensturm aufreißt. `v` = Lautstärke (0 = aus, 1 = der Sturm tobt), `roof` = wie tief man
   * unter Dach steht (0 = im Freien, 1 = im Gemäuer: dort klingt es dumpfer).
   */
  setInferno(v: number, roof: number): void {
    if (!this.ctx || (v <= 0 && !this.fireGain)) return;
    const ctx = this.ctx;
    if (!this.fireGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      // Tosen: tiefes Rauschen, das träge an- und abschwillt
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 240;
      low.Q.value = 0.7;
      // Fauchen: ein Band in den Mitten
      const mid = ctx.createBiquadFilter();
      mid.type = 'bandpass';
      mid.frequency.value = 900;
      mid.Q.value = 0.6;
      const mg = ctx.createGain();
      mg.gain.value = 0.2;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(low);
      src.connect(mid);
      mid.connect(mg);
      low.connect(g);
      mg.connect(g);
      g.connect(this.sfxBus);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.31;
      const lg = ctx.createGain();
      lg.gain.value = 70;
      lfo.connect(lg);
      lg.connect(low.frequency);
      lfo.start();
      src.start(0, 0.73);
      this.fireGain = g;
      this.fireMid = mid;
      this.fireMidGain = mg;
    }
    if (Math.abs(v - this.fireVol) < 0.01 && Math.abs(roof - this.fireRoof) < 0.02) return;
    this.fireVol = v;
    this.fireRoof = roof;
    const t = ctx.currentTime;
    this.fireGain.gain.setTargetAtTime(v * (0.36 - 0.14 * roof), t, 0.25);
    this.fireMid!.frequency.setTargetAtTime(700 + 900 * v - 300 * roof, t, 0.4);
    this.fireMidGain!.gain.setTargetAtTime(0.18 + 0.5 * v * (1 - 0.6 * roof), t, 0.3);
  }

  /** Der Funkensturm zieht auf: die Vulkane grollen, darüber ein Hornruf aus der Tiefe. */
  cinderWarn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 38, 58, t, 3.2, 0.2, this.sfxBus, 0.6);
    this.burst('lowpass', 160, 1.0, t, 3.4, 0.34, this.sfxBus, 620);
    this.burst('bandpass', 500, 1.2, t + 0.5, 3, 0.12, this.sfxBus, 1900);
    for (let i = 0; i < 3; i++) {
      this.tone('sawtooth', midi(45 + this.key), midi(45 + this.key), t + i * 0.95, 0.62, 0.09, this.delay, 0.08);
      this.tone('square', midi(52 + this.key), midi(51 + this.key), t + i * 0.95, 0.62, 0.05, this.delay, 0.08);
      this.tone('triangle', midi(58 + this.key), midi(57 + this.key), t + i * 0.95 + 0.3, 0.42, 0.09, this.delay, 0.04);
    }
  }

  /** Er bricht los: die Vulkane speien, eine Walze aus Feuer fegt über den Krater. */
  cinderBreak(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('lowpass', 200, 0.8, t, 2.2, 0.6, this.sfxBus, 2400);
    this.burst('bandpass', 420, 0.9, t + 0.15, 1.9, 0.3, this.sfxBus, 2800);
    this.burst('highpass', 3600, 0.5, t + 0.5, 1.4, 0.13, this.sfxBus, 7000);
    this.tone('sine', 62, 30, t, 1.6, 0.5, this.sfxBus, 0.04);
    this.tone('sawtooth', 92, 40, t, 0.9, 0.2, this.sfxBus, 0.02);
  }

  /** Funken prasseln auf Stein: ein kurzes, helles Knacken. vol 0..1 */
  crackle(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastCrackle < 0.05) return;
    this.lastCrackle = t;
    this.burst('highpass', 3200 + Math.random() * 3600, 1.5, t, 0.025 + Math.random() * 0.03, (0.05 + Math.random() * 0.07) * vol, this.sfxBus);
  }

  /** Das Mal eines Glutbrockens glimmt auf: von hoch oben ein Pfeifen, das fällt. */
  meteorWarn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastMeteorWarn < 0.16) return;
    this.lastMeteorWarn = t;
    this.tone('sine', 1900, 520, t, 0.9, 0.05, this.delay, 0.25);
    this.burst('bandpass', 2600, 3, t, 0.9, 0.06, this.sfxBus, 700);
  }

  /** Ein Glutbrocken schlägt ein: ein dumpfer Schlag, Gestein birst, Glut zischt. vol = wie nah (0..1) */
  meteor(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastMeteor < 0.08) return;
    this.lastMeteor = t;
    const v = Math.min(1, vol);
    this.tone('sine', 120, 30, t, 0.55, 0.62 * v, this.sfxBus);
    this.burst('lowpass', 700 + 1500 * v, 0.8, t, 0.6, 0.55 * v, this.sfxBus, 90);
    if (v > 0.3) {
      this.burst('bandpass', 1800, 0.9, t + 0.02, 0.28, 0.3 * v, this.sfxBus, 420);
      this.burst('highpass', 4200, 0.6, t + 0.08, 0.5, 0.13 * v, this.sfxBus, 8000);
    }
    this.burst('lowpass', 300, 0.6, t + 0.2, 1.3, 0.14 * v, this.delay, 70);
  }

  /** Der Spieler fängt Feuer: es lodert auf. */
  ignite(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 500, 0.9, t, 0.6, 0.42, this.sfxBus, 3200);
    this.burst('highpass', 3000, 0.6, t + 0.05, 0.5, 0.2, this.sfxBus, 8000);
    this.tone('sawtooth', 110, 260, t, 0.3, 0.22, this.sfxBus, 0.02);
    this.tone('square', midi(70 + this.key), midi(64 + this.key), t + 0.05, 0.35, 0.07, this.delay, 0.01);
  }

  /** Die Flammen am Spieler erlöschen: ein Zischen, das verklingt. */
  douse(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('highpass', 5200, 0.6, t, 0.5, 0.16, this.sfxBus, 1800);
    this.tone('sine', 420, 180, t, 0.25, 0.08, this.sfxBus, 0.02);
  }

  // ---------------------------------------------------------------- Das Tech-Labor

  /**
   * Das Labor summt: Trafobrummen und Lüftung als Dauerschleife. `v` = Lautstärke (0 = aus),
   * `alarm` = 0..1: im Alarm legt sich ein tiefes Dröhnen darunter.
   */
  setLab(v: number, alarm: number): void {
    if (!this.ctx || (v <= 0 && !this.labGain)) return;
    const ctx = this.ctx;
    if (!this.labGain) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.sfxBus);
      // Trafo: zwei tiefe Sägezähne, leicht gegeneinander verstimmt und dumpf gefiltert
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 220;
      lp.Q.value = 0.8;
      const hg = ctx.createGain();
      hg.gain.value = 0.2;
      for (const f of [50, 100.7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.connect(lp);
        o.start();
      }
      lp.connect(hg);
      hg.connect(g);
      // Lüftung: ein breites Band Rauschen, das träge atmet
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 560;
      bp.Q.value = 0.5;
      const ng = ctx.createGain();
      ng.gain.value = 0.13;
      src.connect(bp);
      bp.connect(ng);
      ng.connect(g);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.19;
      const lg = ctx.createGain();
      lg.gain.value = 90;
      lfo.connect(lg);
      lg.connect(bp.frequency);
      lfo.start();
      src.start(0, 0.41);
      // Alarm: ein tiefes Dröhnen, das im Takt der Sirene pocht
      const ao = ctx.createOscillator();
      ao.type = 'square';
      ao.frequency.value = 73.4;
      const alp = ctx.createBiquadFilter();
      alp.type = 'lowpass';
      alp.frequency.value = 320;
      const ag = ctx.createGain();
      ag.gain.value = 0;
      ao.connect(alp);
      alp.connect(ag);
      ag.connect(g);
      ao.start();
      this.labGain = g;
      this.labAlarmGain = ag;
    }
    if (Math.abs(v - this.labVol) < 0.01 && Math.abs(alarm - this.labAlarm) < 0.02) return;
    this.labVol = v;
    this.labAlarm = alarm;
    const t = ctx.currentTime;
    this.labGain.gain.setTargetAtTime(v * 0.3, t, 0.3);
    this.labAlarmGain!.gain.setTargetAtTime(0.3 * alarm, t, 0.12);
  }

  // ---------------------------------------------------------------- Die Nebelklamm

  /** Ein Kopf der Taschenlampe (n = 0, 1, 2): ein trockenes Klicken – an etwas heller als aus, jeder weitere tiefer und leiser. */
  torch(on: boolean, n = 0): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = 1 - 0.14 * n,
      v = 1 - 0.22 * n;
    this.burst('highpass', 3800 * f, 1.2, t, 0.025, 0.2 * v, this.sfxBus);
    this.tone('square', (on ? 1500 : 900) * f, (on ? 2100 : 620) * f, t, 0.03, 0.07 * v, this.sfxBus, 0.001);
    if (on) this.tone('sine', 2640 * f, 2640 * f, t + 0.03, 0.22, 0.018 * v, this.delay, 0.005);
  }

  // ---- Turmsturm

  /** Die Bande feuert: ein Schuss aus der Maschinenpistole – oder (heavy) die Flinte des Brechers. */
  gunfire(vol: number, heavy = false): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (heavy) {
      this.burst('lowpass', 3200, 0.6, t, 0.24, 0.6 * vol, this.sfxBus, 240);
      this.burst('bandpass', 1300, 0.8, t, 0.09, 0.32 * vol, this.sfxBus, 520);
      this.tone('sine', 150, 40, t, 0.22, 0.5 * vol, this.sfxBus);
      return;
    }
    this.burst('bandpass', 2100, 0.9, t, 0.06, 0.34 * vol, this.sfxBus, 900);
    this.burst('highpass', 5200, 0.6, t, 0.03, 0.12 * vol, this.sfxBus);
    this.tone('square', 210, 70, t, 0.05, 0.16 * vol, this.sfxBus);
  }

  /** Einer schlägt hin: ein dumpfer Aufprall, darauf klappert die Waffe über den Boden. (heavy: ein Zentner Stahl) */
  sack(vol: number, heavy = false): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (heavy) {
      this.tone('sine', 82, 30, t, 0.34, 0.6 * vol, this.sfxBus);
      this.burst('lowpass', 520, 0.7, t, 0.26, 0.5 * vol, this.sfxBus, 110);
      [0.02, 0.09, 0.2, 0.27].forEach((d, i) => {
        this.burst('bandpass', 1900 - i * 260, 4, t + d, 0.09, (0.2 - i * 0.035) * vol, this.sfxBus);
        this.tone('triangle', 620 - i * 90, 410 - i * 50, t + d, 0.11, (0.09 - i * 0.016) * vol, this.sfxBus);
      });
      return;
    }
    this.tone('sine', 105, 44, t, 0.13, 0.34 * vol, this.sfxBus);
    this.burst('lowpass', 700, 0.7, t, 0.12, 0.3 * vol, this.sfxBus, 180);
    [0.05, 0.13, 0.18].forEach((d, i) => {
      this.burst('bandpass', 2700 - i * 420, 3.2, t + d, 0.045, (0.13 - i * 0.03) * vol, this.sfxBus);
      this.tone('triangle', 1250 - i * 190, 880 - i * 120, t + d, 0.05, (0.05 - i * 0.012) * vol, this.sfxBus);
    });
  }

  /** Der Baseballschläger pfeift durch die Luft; der Kolben des Brechers kommt tiefer und dumpfer. */
  swing(vol: number, heavy = false): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', heavy ? 700 : 1500, 1.6, t, heavy ? 0.2 : 0.15, (heavy ? 0.32 : 0.24) * vol, this.sfxBus, heavy ? 240 : 480);
    if (heavy) this.tone('sine', 130, 60, t, 0.14, 0.2 * vol, this.sfxBus);
  }

  /** Durchladen: der Vorderschaft kracht zurück und wieder vor. */
  rack(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [0, 0.15].forEach((d, i) => {
      this.burst('bandpass', i ? 2300 : 1500, 2.4, t + d, 0.05, 0.3 * vol, this.sfxBus, i ? 1500 : 800);
      this.tone('square', i ? 260 : 190, i ? 170 : 120, t + d, 0.035, 0.1 * vol, this.sfxBus);
    });
  }

  /** Der Söldner feuert beide Läufe: zwei Schüsse, die ineinanderfallen, und ein langer Nachhall. */
  bothBarrels(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const d of [0, 0.022]) {
      this.burst('lowpass', 3600, 0.6, t + d, 0.3, 0.55 * vol, this.sfxBus, 180);
      this.burst('bandpass', 1100, 0.8, t + d, 0.1, 0.34 * vol, this.sfxBus, 420);
    }
    this.tone('sine', 128, 30, t, 0.36, 0.7 * vol, this.sfxBus);
    this.burst('lowpass', 900, 0.6, t + 0.08, 0.7, 0.2 * vol, this.sfxBus, 90);
  }

  /** Er spannt die Hähne: zwei trockene Klicks. Wer sie hört, sollte in Deckung gehen. */
  cock(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [0.04, 0.17].forEach((d, i) => {
      this.burst('bandpass', 3000 + i * 500, 4, t + d, 0.03, 0.34 * vol, this.sfxBus);
      this.tone('square', 520 + i * 90, 300, t + d, 0.025, 0.1 * vol, this.sfxBus);
    });
  }

  /** Nachladen: 0 die Flinte klappt auf, 2 zwei Patronen rutschen in die Läufe, 3 sie schnappt zu. */
  breech(vol: number, step: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (step === 0) {
      this.burst('bandpass', 1700, 2.6, t, 0.05, 0.3 * vol, this.sfxBus, 900);
      this.tone('square', 240, 130, t + 0.03, 0.05, 0.1 * vol, this.sfxBus);
      // die Hülsen springen über den Boden
      [0.55, 0.62, 0.74, 0.8].forEach((d, i) => this.tone('triangle', 1500 - i * 150, 1200 - i * 120, t + d, 0.04, (0.06 - i * 0.011) * vol, this.sfxBus));
    } else if (step === 2) {
      [0, 0.07].forEach((d) => this.burst('bandpass', 900, 3, t + d, 0.05, 0.26 * vol, this.sfxBus, 500));
    } else {
      this.burst('bandpass', 2500, 2.2, t, 0.05, 0.42 * vol, this.sfxBus, 1300);
      this.tone('square', 330, 160, t, 0.05, 0.15 * vol, this.sfxBus);
      this.tone('sine', 170, 90, t, 0.07, 0.2 * vol, this.sfxBus);
    }
  }

  /** Seine Weste bricht: ein harter Schlag, dann springen Splitter. */
  plate(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 1500, 1.2, t, 0.12, 0.42 * vol, this.sfxBus, 500);
    this.tone('triangle', 720, 260, t, 0.16, 0.2 * vol, this.sfxBus);
    [0.05, 0.1, 0.17, 0.23].forEach((d, i) => this.tone('triangle', 1900 - i * 260, 1500 - i * 220, t + d, 0.05, (0.08 - i * 0.014) * vol, this.sfxBus));
  }

  /** Der Tritt sitzt: ein schwerer Stiefel vor der Brust. */
  boot(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 140, 42, t, 0.16, 0.5 * vol, this.sfxBus);
    this.burst('lowpass', 900, 0.8, t, 0.09, 0.4 * vol, this.sfxBus, 200);
  }

  /** Ein Schuss aus einer Uzi: kurz, hell und trocken, damit eine Garbe rattert und nicht dröhnt. */
  uzi(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const p = 0.92 + Math.random() * 0.16;
    this.burst('bandpass', 2700 * p, 1.1, t, 0.042, 0.27 * vol, this.sfxBus, 1200);
    this.tone('square', 260 * p, 95, t, 0.036, 0.11 * vol, this.sfxBus);
  }

  /** Der Gardist rollt sich ab: Stoff rauscht, dann setzen die Stiefel auf. */
  tumble(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 520, 1.1, t, 0.34, 0.22 * vol, this.sfxBus, 1100);
    this.tone('sine', 120, 60, t + 0.16, 0.09, 0.16 * vol, this.sfxBus);
    this.tone('sine', 140, 70, t + 0.42, 0.06, 0.2 * vol, this.sfxBus);
    this.burst('bandpass', 1500, 2, t + 0.42, 0.03, 0.12 * vol, this.sfxBus, 800);
  }

  /** Ein Schritt des Söldners: der Absatz, und daran klirrt der Sporn. */
  spur(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 110, 55, t, 0.07, 0.14 * vol, this.sfxBus);
    this.burst('bandpass', 1500, 2, t, 0.03, 0.06 * vol, this.sfxBus, 800);
    [0.03, 0.06].forEach((d, i) => this.tone('triangle', 3300 + i * 420, 3100 + i * 420, t + d, 0.05, 0.028 * vol, this.sfxBus));
  }

  /** Ein Schritt des Brechers: Stahl auf Stein. */
  stomp(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 88, 40, t, 0.11, 0.24 * vol, this.sfxBus);
    this.burst('bandpass', 1100, 3, t + 0.01, 0.04, 0.05 * vol, this.sfxBus, 600);
  }

  /** Ein Posten hat den Spieler bemerkt: ein kurzer, scharfer Ruf. */
  shout(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 330, 250, t, 0.12, 0.14 * vol, this.sfxBus, 0.01);
    this.tone('square', 660, 470, t, 0.09, 0.05 * vol, this.sfxBus, 0.01);
    this.burst('bandpass', 1400, 1.4, t, 0.1, 0.1 * vol, this.sfxBus, 900);
  }

  /** Der Aufzug ist frei: ein Gong aus zwei Tönen. */
  liftBell(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const [dt, n] of [[0, 76], [0.26, 72]]) {
      this.tone('sine', midi(n + this.key), midi(n + this.key), t + dt, 0.9, 0.16, this.delay, 0.004);
      this.tone('triangle', midi(n + 12 + this.key), midi(n + 12 + this.key), t + dt, 0.4, 0.06, this.sfxBus, 0.002);
    }
  }

  /** Die Kabine fährt an: ein Summen, das ansteigt. */
  liftRide(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 46, 88, t, 1.3, 0.14, this.sfxBus, 0.08);
    this.tone('sine', 92, 176, t, 1.3, 0.1, this.sfxBus, 0.08);
    this.burst('lowpass', 300, 0.8, t, 1.3, 0.12, this.sfxBus, 700);
  }

  /** Eine Kugel schlägt in die Wand: ein kurzes Sirren. */
  ricochet(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 3400, 3, t, 0.05, 0.12 * vol, this.sfxBus, 5200);
    this.tone('sine', 2300, 3400, t, 0.07, 0.03 * vol, this.sfxBus, 0.002);
  }

  /** Eine Schiebetür im Turm fährt auf oder zu: Druckluft zischt, die Flügel rasten ein. */
  slide(vol: number, open: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('highpass', open ? 2600 : 3400, 0.8, t, 0.22, 0.16 * vol, this.sfxBus, open ? 5200 : 1800);
    this.tone('sine', open ? 120 : 190, open ? 190 : 110, t, 0.2, 0.09 * vol, this.sfxBus, 0.02);
    if (!open) this.burst('lowpass', 420, 1.2, t + 0.2, 0.06, 0.2 * vol, this.sfxBus, 160);
  }

  /** Eine Bürotür: die Klinke, das Blatt schwingt auf – und fällt ins Schloss. */
  latch(vol: number, open: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (open) {
      this.burst('bandpass', 1900, 4, t, 0.03, 0.22 * vol, this.sfxBus, 1200);
      this.burst('bandpass', 1300, 3, t + 0.05, 0.04, 0.16 * vol, this.sfxBus, 900);
      this.tone('triangle', 250, 330, t + 0.06, 0.18, 0.025 * vol, this.sfxBus, 0.05);
    } else {
      this.burst('lowpass', 620, 1, t, 0.08, 0.34 * vol, this.sfxBus, 180);
      this.burst('bandpass', 2100, 4, t + 0.03, 0.025, 0.14 * vol, this.sfxBus, 1500);
    }
  }

  /** Ein Schloss im Turm geht auf: der Summer der Türanlage, dann zwei helle Töne. */
  unbolt(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('square', 118, 118, t, 0.34, 0.07, this.sfxBus, 0.004);
    this.tone('square', 121, 121, t, 0.34, 0.06, this.sfxBus, 0.004);
    this.burst('lowpass', 900, 1.4, t + 0.34, 0.07, 0.4, this.sfxBus, 200);
    for (const [dt, n] of [[0.4, 79], [0.52, 86]]) this.tone('triangle', midi(n + this.key), midi(n + this.key), t + dt, 0.4, 0.12, this.delay, 0.003);
  }

  /** Verriegelt: zwei kurze, tiefe Pieptöne. */
  deny(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const dt of [0, 0.13]) this.tone('square', 196, 185, t + dt, 0.09, 0.08, this.sfxBus, 0.003);
  }

  /** Der Strom fällt aus: ein Knall im Verteiler, dann laufen Lüfter und Leuchten aus. */
  powerCut(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('lowpass', 1400, 1, t, 0.12, 0.6, this.sfxBus, 160);
    this.tone('sawtooth', 160, 28, t + 0.06, 1.7, 0.16, this.sfxBus, 0.01);
    this.tone('sine', 420, 40, t + 0.06, 1.3, 0.1, this.delay, 0.01);
    this.burst('bandpass', 900, 0.8, t + 0.05, 1.2, 0.12, this.sfxBus, 120);
  }

  /** Eine Sicherung rastet ein; jede klingt einen Ton höher als die davor. */
  breaker(step: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 1500, 3, t, 0.05, 0.5, this.sfxBus, 500);
    this.burst('lowpass', 380, 1.2, t + 0.01, 0.1, 0.5, this.sfxBus, 120);
    this.tone('triangle', midi(62 + step * 3 + this.key), midi(62 + step * 3 + this.key), t + 0.03, 0.3, 0.1, this.delay, 0.004);
  }

  /** Der Strom ist zurück: Schütze ziehen an, ein Summen steigt auf und bleibt einen Augenblick stehen. */
  powerUp(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const dt of [0, 0.16, 0.3]) this.burst('lowpass', 520, 1.2, t + dt, 0.09, 0.55, this.sfxBus, 130);
    this.tone('sawtooth', 40, 120, t + 0.05, 1.1, 0.13, this.sfxBus, 0.06);
    this.tone('sine', 120, 480, t + 0.05, 0.9, 0.09, this.delay, 0.06);
  }

  /** Die Schlüsselkarte ist aufgelesen: drei Töne aufwärts. */
  keycard(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const [dt, n] of [[0, 74], [0.08, 79], [0.16, 86]]) this.tone('square', midi(n + this.key), midi(n + this.key), t + dt, 0.16, 0.07, this.delay, 0.003);
  }

  /** Eine Steintür fährt in den Sturz: Stein mahlt auf Stein, darunter zischt es. vol: 0..1 je nach Nähe */
  doorOpen(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastDoor < 0.08) return;
    this.lastDoor = t;
    this.burst('bandpass', 240, 1.6, t, 0.34, 0.5 * vol, this.sfxBus, 620);
    this.burst('lowpass', 160, 0.9, t, 0.3, 0.42 * vol, this.sfxBus, 90);
    this.tone('sawtooth', 58, 96, t, 0.3, 0.11 * vol, this.sfxBus, 0.03);
    this.burst('highpass', 4600, 0.7, t + 0.02, 0.2, 0.07 * vol, this.sfxBus, 2400);
    this.tone('triangle', midi(69 + this.key), midi(76 + this.key), t + 0.05, 0.3, 0.035 * vol, this.delay, 0.02);
  }

  /** ... und setzt wieder auf: ein dumpfer Schlag, der kurz nachhallt. */
  doorShut(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastDoorShut < 0.08) return;
    this.lastDoorShut = t;
    this.tone('sine', 84, 38, t, 0.26, 0.5 * vol, this.sfxBus);
    this.burst('lowpass', 900, 0.8, t, 0.2, 0.36 * vol, this.sfxBus, 120);
    this.tone('triangle', 131, 123, t, 0.4, 0.04 * vol, this.delay);
  }

  /** Die Nebelflut kündigt sich an: ein fernes Horn aus der Tiefe, zweimal, darunter ein Raunen. */
  mistHorn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const at = t + i * 1.25;
      const n = midi(41 + this.key);
      this.tone('sawtooth', n, n * 0.985, at, 1.0, 0.16, this.delay, 0.22);
      this.tone('sine', n * 1.5, n * 1.48, at, 1.0, 0.1, this.sfxBus, 0.25);
      this.tone('triangle', n * 2.01, n * 1.97, at + 0.05, 0.9, 0.05, this.delay, 0.3);
    }
    this.burst('bandpass', 300, 1.4, t, 2.6, 0.12, this.sfxBus, 720);
  }

  /** ... und bricht herein: ein langer, kalter Atemzug, darüber ein dünner, fallender Ruf. */
  mistRise(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 260, 1.1, t, 3.2, 0.24, this.sfxBus, 1300);
    this.burst('highpass', 5600, 0.5, t + 0.3, 2.2, 0.05, this.sfxBus, 3000);
    [74, 69, 62].forEach((n, i) => this.tone('sine', midi(n + this.key), midi(n + this.key - 2), t + 0.2 + i * 0.5, 1.3, 0.05, this.delay, 0.25));
  }

  /**
   * Im Nebel: ein tiefes Raunen, das träge an- und abschwillt. `v` = 0..1, wie dicht er um den
   * Spieler steht (0 = aus). Die Quelle entsteht erst, wenn sie gebraucht wird.
   */
  setMist(v: number): void {
    if (!this.ctx || (v <= 0 && !this.mistGain)) return;
    const ctx = this.ctx;
    if (!this.mistGain) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.sfxBus);
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      // zwei schmale Bänder Rauschen, die gegeneinander wandern: es klingt wie Atem in einem Schacht
      for (const [f, q, lf, depth, gain] of [
        [210, 3.2, 0.11, 60, 0.5],
        [470, 4.5, 0.07, 150, 0.22],
      ]) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = f;
        bp.Q.value = q;
        const bg = ctx.createGain();
        bg.gain.value = gain;
        src.connect(bp);
        bp.connect(bg);
        bg.connect(g);
        const lfo = ctx.createOscillator();
        lfo.frequency.value = lf;
        const lg = ctx.createGain();
        lg.gain.value = depth;
        lfo.connect(lg);
        lg.connect(bp.frequency);
        lfo.start();
      }
      src.start(0, 0.63);
      this.mistGain = g;
    }
    if (Math.abs(v - this.mistVol) < 0.01) return;
    this.mistVol = v;
    this.mistGain.gain.setTargetAtTime(v * 0.42, ctx.currentTime, 0.4);
  }

  /** Eine Laserschranke flackert auf: gleich brennt sie. vol = wie nah (0..1) */
  laserWarn(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastLaserWarn < 0.08) return;
    this.lastLaserWarn = t;
    for (let i = 0; i < 2; i++) this.tone('square', 1480, 1480, t + i * 0.13, 0.06, 0.035 * vol, this.sfxBus, 0.002);
  }

  /** ... und zündet: ein hartes Schnappen, dann sirrt der Strahl. */
  laserOn(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastLaser < 0.06) return;
    this.lastLaser = t;
    this.burst('highpass', 4800, 0.8, t, 0.04, 0.16 * vol, this.sfxBus);
    this.tone('sawtooth', 220, 880, t, 0.09, 0.09 * vol, this.sfxBus, 0.002);
    this.tone('square', 1760, 1740, t + 0.05, 0.5, 0.018 * vol, this.delay, 0.02);
  }

  /** Ein Strahl versengt den Spieler (die Schranke wie der Schneidstrahl): ein greller Schlag. */
  laserBurn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 2400, 300, t, 0.2, 0.2, this.sfxBus, 0.002);
    this.burst('highpass', 3200, 0.7, t, 0.28, 0.3, this.sfxBus, 9000);
    this.tone('square', 96, 60, t, 0.18, 0.22, this.sfxBus);
  }

  /** Ein Strahl schneidet in die Brut: ein kurzes Zischen. */
  laserCut(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastLaserCut < 0.06) return;
    this.lastLaserCut = t;
    this.burst('highpass', 3800 + Math.random() * 1500, 0.9, t, 0.1, 0.16 * vol, this.sfxBus, 8000);
    this.tone('sawtooth', 1500, 420, t, 0.08, 0.05 * vol, this.sfxBus);
  }

  /** Alarm: die Abriegelung steht bevor – ein Horn in zwei Tönen. */
  alarm(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      this.tone('sawtooth', midi(62 + this.key), midi(62 + this.key), t + i * 0.42, 0.2, 0.13, this.sfxBus, 0.01);
      this.tone('sawtooth', midi(57 + this.key), midi(57 + this.key), t + i * 0.42 + 0.2, 0.2, 0.13, this.sfxBus, 0.01);
      this.tone('square', midi(74 + this.key), midi(74 + this.key), t + i * 0.42, 0.2, 0.04, this.delay, 0.01);
    }
    this.burst('bandpass', 700, 2, t, 0.9, 0.08, this.sfxBus, 1500);
  }

  /** ... und heult weiter, bis sie greift: ein Sirenenstoß. */
  siren(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 520, 860, t, 0.36, 0.085, this.sfxBus, 0.04);
    this.tone('square', 260, 430, t, 0.36, 0.04, this.delay, 0.04);
  }

  /** Abgeriegelt: schwere Riegel fallen, alle Strahlen zünden zugleich. */
  lockdown(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 110, 36, t, 0.5, 0.6, this.sfxBus);
    this.burst('lowpass', 1500, 0.8, t, 0.4, 0.45, this.sfxBus, 140);
    this.burst('highpass', 4200, 0.7, t + 0.03, 0.5, 0.2, this.sfxBus, 9000);
    this.tone('sawtooth', 180, 1320, t + 0.02, 0.22, 0.14, this.sfxBus, 0.005);
    this.tone('square', 1320, 1300, t + 0.2, 1.1, 0.03, this.delay, 0.05);
  }

  /** Die Abriegelung ist aufgehoben: die Strahlen erlöschen, die Anlage atmet aus. */
  lockEnd(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 900, 110, t, 0.6, 0.1, this.sfxBus, 0.01);
    this.burst('bandpass', 2400, 1.2, t, 0.7, 0.12, this.sfxBus, 300);
    this.tone('triangle', midi(69 + this.key), midi(69 + this.key), t + 0.25, 0.3, 0.09, this.delay, 0.01);
    this.tone('triangle', midi(76 + this.key), midi(76 + this.key), t + 0.4, 0.45, 0.09, this.delay, 0.01);
  }

  /** Ein Treffer schlägt ins Glas eines Versuchstanks: es knackt. */
  tankHit(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastTankHit < 0.04) return;
    this.lastTankHit = t;
    const p = 0.9 + Math.random() * 0.25;
    this.tone('triangle', midi(100) * p, midi(93) * p, t, 0.05, 0.1 * vol, this.sfxBus);
    this.burst('highpass', 5200, 0.8, t, 0.04, 0.12 * vol, this.sfxBus);
    this.tone('sine', 240 * p, 170 * p, t, 0.08, 0.08 * vol, this.sfxBus);
  }

  /**
   * Der Tank birst: Glas zerspringt, die Brühe schwappt heraus – und je nach Inhalt (0 = Kryo,
   * 1 = Tesla, 2 = Plasma, 3 = Sog) klingt nach, was ausbricht.
   */
  tankBreak(kind: number, vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastTankBreak < 0.05) return;
    this.lastTankBreak = t;
    const v = Math.min(1, vol);
    this.burst('highpass', 3600, 0.6, t, 0.3, 0.34 * v, this.sfxBus, 9500);
    [93, 88, 97, 84, 91].forEach((n, i) => this.tone('triangle', midi(n), midi(n - 6), t + i * 0.022, 0.18, 0.08 * v, this.sfxBus));
    this.burst('lowpass', 900, 0.8, t + 0.03, 0.4, 0.3 * v, this.sfxBus, 160);
    if (kind === 0) {
      // Kryo: es faucht eiskalt
      this.burst('highpass', 2400, 0.5, t + 0.05, 0.9, 0.2 * v, this.sfxBus, 7000);
      this.tone('sine', midi(88), midi(100), t + 0.05, 0.5, 0.06 * v, this.delay, 0.05);
    } else if (kind === 1) {
      // Tesla: Entladungen knattern
      for (let i = 0; i < 6; i++) {
        const at = t + 0.02 + i * 0.045 + Math.random() * 0.02;
        const f = 1500 + Math.random() * 1400;
        this.tone('square', f, f * 0.3, at, 0.06, 0.09 * v, this.sfxBus);
        this.burst('highpass', 6000, 0.5, at, 0.04, 0.1 * v, this.sfxBus);
      }
    } else if (kind === 3) {
      // Sog: ein Schlürfen nach innen
      this.tone('sawtooth', 320, 60, t + 0.03, 0.5, 0.14 * v, this.sfxBus, 0.02);
    }
    // Plasma geht als Explosion hoch: die macht ihren eigenen Lärm
  }

  /** Ein Tank ist wieder voll: es blubbert, ein Ton steigt auf. */
  tankFill(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const f = 260 + Math.random() * 380;
      this.tone('sine', f, f * 1.7, t + i * 0.07 + Math.random() * 0.03, 0.06, 0.07 * vol, this.sfxBus, 0.005);
    }
    this.tone('triangle', midi(64 + this.key), midi(76 + this.key), t + 0.1, 0.5, 0.06 * vol, this.delay, 0.1);
  }

  /** Der Maschinenfürst lädt den Schneidstrahl: ein Heulen, das steigt. */
  beamWarn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 110, 1100, t, 1.0, 0.11, this.sfxBus, 0.25);
    this.tone('square', 220, 2200, t, 1.0, 0.035, this.delay, 0.3);
    this.burst('bandpass', 600, 2.5, t, 1.0, 0.1, this.sfxBus, 4200);
  }

  /** ... und zündet ihn: ein Schlag, dann brennt die Luft. */
  beam(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 130, 40, t, 0.4, 0.5, this.sfxBus);
    this.burst('highpass', 2600, 0.6, t, 0.5, 0.3, this.sfxBus, 8000);
    this.tone('sawtooth', 1400, 700, t, 2.6, 0.05, this.sfxBus, 0.03);
    this.tone('square', 93, 90, t, 2.6, 0.07, this.sfxBus, 0.03);
    this.burst('bandpass', 1800, 1.5, t, 2.6, 0.09, this.sfxBus, 1200);
  }

  // ---------------------------------------------------------------- Das Grauen

  /** Der Wiedergänger sackt zusammen: Gebein klappert auf Stein. vol: 0..1 je nach Nähe */
  bones(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastBones < 0.06) return;
    this.lastBones = t;
    for (let i = 0; i < 6; i++) {
      const at = t + i * 0.035 + Math.random() * 0.02;
      this.burst('bandpass', 1500 + Math.random() * 2200, 9, at, 0.035, 0.3 * vol, this.sfxBus);
      this.tone('triangle', 700 + Math.random() * 900, 400, at, 0.03, 0.05 * vol, this.sfxBus);
    }
    this.tone('sine', 130, 55, t, 0.14, 0.22 * vol, this.sfxBus);
    this.burst('highpass', 3200, 0.7, t + 0.12, 0.2, 0.08 * vol, this.sfxBus, 1200);
  }

  /** ... und fügt sich wieder zusammen: das Klappern läuft rückwärts, darüber ein fahler Ton */
  arise(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const at = t + 0.34 - i * 0.07;
      this.burst('bandpass', 1300 + i * 380, 9, at, 0.035, 0.2 * vol, this.sfxBus);
    }
    const f = midi(50 + this.key);
    this.tone('sine', f, f * 1.5, t, 0.5, 0.13 * vol, this.delay, 0.2);
    this.tone('triangle', f * 2.02, f * 3, t + 0.05, 0.45, 0.05 * vol, this.delay, 0.2);
    this.swell('bandpass', 300, 2, t, 0.45, 0.14 * vol, this.sfxBus, 1400);
  }

  /** Der Alb atmet: ein Zug ein, ein Zug aus – ganz nah, und doch ist nichts zu sehen */
  albBreath(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.swell('bandpass', 520, 3.5, t, 0.5, 0.2 * vol, this.sfxBus, 1100);
    this.burst('bandpass', 950, 3, t + 0.62, 0.6, 0.15 * vol, this.sfxBus, 380);
    this.tone('sine', 82, 74, t + 0.62, 0.5, 0.08 * vol, this.sfxBus, 0.08);
  }

  /** ... und zeigt sich zum Hieb: ein Fauchen, das einem in den Nacken fährt */
  albHiss(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('highpass', 2600, 0.8, t, 0.42, 0.24 * vol, this.sfxBus, 7200);
    this.burst('bandpass', 1500, 5, t, 0.3, 0.17 * vol, this.sfxBus, 2600);
    this.tone('sawtooth', 470, 230, t, 0.34, 0.07 * vol, this.sfxBus, 0.02);
    this.tone('sawtooth', 499, 244, t, 0.34, 0.05 * vol, this.delay, 0.02);
  }

  /** Der Basilisk schlägt das Auge auf: ein kurzes Aufglimmen – ab jetzt läuft die Zeit (siehe stare) */
  gaze(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.swell('bandpass', 700, 4, t, 0.22, 0.34 * vol, this.sfxBus, 2400);
    this.tone('triangle', 340, 170, t, 0.2, 0.14 * vol, this.sfxBus, 0.02);
    this.tone('sine', 510, 255, t, 0.24, 0.07 * vol, this.delay, 0.02);
  }

  /**
   * Der Blick des Basilisken: ein Ton, der mit dem Blick steigt und schwillt – zwei Stimmen knapp
   * nebeneinander, deren Flattern immer schneller wird. level = 0 (keiner starrt) .. 1 (ganz nah),
   * k = 0..1: so weit ist der Blick. Das Spiel führt die Stimme wie den Motor der Säge in jedem
   * Bild: bricht der Blick, fällt der Basilisk oder taumelt er, bricht auch der Ton.
   */
  stare(level: number, k: number): void {
    if (!this.ctx || (level <= 0 && !this.stareNodes)) return;
    const ctx = this.ctx;
    if (!this.stareNodes) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.sfxBus);
      const voice = (type: OscillatorType, vol: number): OscillatorNode => {
        const o = ctx.createOscillator();
        o.type = type;
        const og = ctx.createGain();
        og.gain.value = vol;
        o.connect(og);
        og.connect(g);
        o.start();
        return o;
      };
      const o1 = voice('sine', 0.16);
      const o2 = voice('sawtooth', 0.05);
      const o3 = voice('sine', 0.08);
      // darüber ein Sengen: Rauschen, das mit dem Ton heller wird
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.Q.value = 6;
      const ng = ctx.createGain();
      ng.gain.value = 0.09;
      src.connect(nf);
      nf.connect(ng);
      ng.connect(g);
      src.start();
      this.stareNodes = { o1, o2, o3, nf, g };
      this.stareLevel = 0;
    }
    const n = this.stareNodes;
    const t = ctx.currentTime;
    if (level <= 0) {
      if (this.stareLevel <= 0) return;
      this.stareLevel = 0;
      n.g.gain.setTargetAtTime(0, t, 0.035);
      return;
    }
    const fresh = this.stareLevel <= 0;
    if (!fresh && Math.abs(level - this.stareLevel) < 0.01 && Math.abs(k - this.stareK) < 0.004) return;
    this.stareLevel = level;
    this.stareK = k;
    const f = 170 * Math.pow(4.5, k);
    const tune = (p: AudioParam, v: number): void => {
      // ein neuer Blick setzt unten an, statt vom letzten herabzugleiten
      if (fresh) {
        p.cancelScheduledValues(t);
        p.setValueAtTime(v, t);
      } else p.setTargetAtTime(v, t, 0.03);
    };
    tune(n.o1.frequency, f);
    tune(n.o2.frequency, f * 0.5);
    tune(n.o3.frequency, f * 1.018);
    tune(n.nf.frequency, 900 * Math.pow(4.6, k));
    n.g.gain.setTargetAtTime(level * (0.3 + 0.7 * k), t, 0.03);
  }

  /** Der Blick bricht ab: der Ton kippt und verglimmt */
  gazeBreak(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 620, 110, t, 0.28, 0.14 * vol, this.sfxBus);
    this.burst('lowpass', 1800, 1, t, 0.22, 0.12 * vol, this.sfxBus, 200);
  }

  /** ... oder er brennt: ein Peitschenknall aus Glut */
  gazeFire(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 1500, 160, t, 0.2, 0.2 * vol, this.sfxBus);
    this.tone('square', 760, 95, t, 0.16, 0.08 * vol, this.sfxBus);
    this.burst('highpass', 3000, 0.7, t, 0.1, 0.3 * vol, this.sfxBus, 9000);
    this.tone('sine', 120, 42, t, 0.22, 0.26 * vol, this.sfxBus);
  }

  /** Das Klageweib holt Luft: ein langes, rasselndes Einatmen */
  inhale(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.swell('bandpass', 380, 2.5, t, 0.75, 0.2 * vol, this.sfxBus, 2600);
    this.tone('sine', 196, 392, t, 0.75, 0.05 * vol, this.delay, 0.5);
  }

  /** ... und schreit: zwei Stimmen, die sich reiben und fallen */
  wail(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = midi(79 + this.key);
    this.tone('sawtooth', f, f * 0.56, t, 1.1, 0.12 * vol, this.sfxBus, 0.04);
    this.tone('triangle', f * 1.06, f * 0.6, t, 1.1, 0.14 * vol, this.delay, 0.04);
    this.tone('sine', f * 2, f * 1.1, t, 0.9, 0.09 * vol, this.delay, 0.04);
    this.burst('bandpass', 2400, 3, t, 0.9, 0.16 * vol, this.sfxBus, 900);
  }

  /** Ein Klageschrei zerplatzt (oder verhallt an der Mauer) */
  wailPop(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 1300, 260, t, 0.16, 0.16 * vol, this.sfxBus);
    this.tone('triangle', 1960, 520, t, 0.12, 0.07 * vol, this.delay);
    this.burst('highpass', 4200, 0.8, t, 0.08, 0.16 * vol, this.sfxBus);
  }

  /** Der Schinder schwingt den Haken: die Kette rasselt, immer schneller */
  chainWhirl(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    let at = 0;
    for (let i = 0; i < 8; i++) {
      this.burst('bandpass', 2300 + (i & 1) * 900, 10, t + at, 0.03, 0.5 * vol, this.sfxBus);
      this.tone('square', 1800 + (i & 1) * 700, 1500, t + at, 0.02, 0.07 * vol, this.sfxBus);
      at += 0.11 - i * 0.008;
    }
    this.swell('bandpass', 260, 1.5, t, 0.6, 0.3 * vol, this.sfxBus, 900);
  }

  /** ... und wirft: ein Sausen, die Kette läuft aus */
  chainThrow(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 500, 1.2, t, 0.3, 0.55 * vol, this.sfxBus, 3200);
    for (let i = 0; i < 6; i++) this.burst('bandpass', 2600 + Math.random() * 800, 10, t + i * 0.04, 0.025, 0.32 * vol, this.sfxBus);
  }

  /** Der Haken schlägt gegen Stein */
  chainClank(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('square', 640, 600, t, 0.07, 0.1 * vol, this.sfxBus);
    this.tone('triangle', 1730, 1650, t, 0.16, 0.1 * vol, this.delay);
    this.burst('bandpass', 3100, 4, t, 0.05, 0.3 * vol, this.sfxBus);
  }

  /** Der Haken sitzt: ein nasser Ruck, die Kette strafft sich */
  hookHit(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 170, 48, t, 0.2, 0.42, this.sfxBus);
    this.burst('lowpass', 1500, 1, t, 0.14, 0.34, this.sfxBus, 220);
    this.tone('triangle', 1480, 1400, t + 0.04, 0.3, 0.1, this.delay);
    this.tone('sawtooth', 110, 220, t + 0.05, 0.4, 0.07, this.sfxBus, 0.05);
  }

  /** Die Kette reißt: ein heller Schlag, Glieder springen davon */
  chainSnap(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('highpass', 3600, 0.8, t, 0.07, 0.4, this.sfxBus);
    this.tone('square', 2200, 820, t, 0.09, 0.12, this.sfxBus);
    [0.07, 0.15, 0.25].forEach((at, i) => this.tone('triangle', 2400 - i * 330, 2300 - i * 330, t + at, 0.08, 0.07, this.delay));
  }

  /** Das Beil des Schinders fährt nieder */
  chop(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 125, 36, t, 0.24, 0.42 * vol, this.sfxBus);
    this.burst('lowpass', 1500, 0.8, t, 0.16, 0.34 * vol, this.sfxBus, 140);
    this.burst('bandpass', 2700, 5, t, 0.05, 0.22 * vol, this.sfxBus);
  }

  // ---------------------------------------------------------------- Die Wichte

  /** Ein Rudel Wichte purzelt aus der Pforte: ein Keckern aus kurzen, hellen Lauten. vol: 0..1 je nach Nähe */
  chitter(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // (fünf treten zugleich an – gekeckert wird einmal)
    if (t - this.lastChitter < 0.3) return;
    this.lastChitter = t;
    for (let i = 0; i < 5; i++) {
      const at = t + i * 0.07 + Math.random() * 0.025;
      const f = 760 + Math.random() * 520;
      this.tone('square', f, f * (i & 1 ? 1.5 : 0.7), at, 0.05, 0.075 * vol, this.sfxBus, 0.005);
      this.burst('bandpass', f * 2.2, 6, at, 0.04, 0.16 * vol, this.sfxBus);
    }
  }

  /** Ein Wicht zerplatzt: ein kurzes Quieken, das abreißt */
  squeak(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastSqueak < 0.05) return;
    this.lastSqueak = t;
    const f = 1250 + Math.random() * 500;
    this.tone('square', f, f * 0.42, t, 0.11, 0.1 * vol, this.sfxBus);
    this.tone('triangle', f * 1.5, f * 0.6, t, 0.09, 0.07 * vol, this.delay);
  }

  /** Der Feuerteufel holt aus: über seinem Kopf lodert es auf – ein Fauchen, das anschwillt */
  kindle(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastKindle < 0.06) return;
    this.lastKindle = t;
    this.swell('bandpass', 420, 1.2, t, 0.5, 0.34 * vol, this.sfxBus, 2600);
    this.tone('sawtooth', 82, 196, t, 0.25, 0.1 * vol, this.sfxBus, 0.3);
    for (let i = 0; i < 4; i++) this.burst('highpass', 3000 + Math.random() * 3000, 1.5, t + 0.08 + i * 0.1 + Math.random() * 0.04, 0.03, 0.08 * vol, this.sfxBus);
  }

  /** ... und wirft: der Feuerball faucht davon */
  fireball(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 520, 0.8, t, 0.34, 0.26 * vol, this.sfxBus, 2600);
    this.burst('lowpass', 900, 0.8, t, 0.4, 0.17 * vol, this.sfxBus, 180);
    this.tone('sine', 170, 62, t, 0.26, 0.18 * vol, this.sfxBus);
  }

  /** Ein Feuerball zerplatzt: ein dumpfes Puffen, Glut prasselt nach */
  fireHit(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastFireHit < 0.05) return;
    this.lastFireHit = t;
    this.burst('lowpass', 1900, 0.8, t, 0.24, 0.26 * vol, this.sfxBus, 220);
    this.tone('sine', 120, 44, t, 0.2, 0.19 * vol, this.sfxBus);
    for (let i = 0; i < 3; i++) this.burst('highpass', 3400 + Math.random() * 3000, 1.5, t + 0.05 + i * 0.06 + Math.random() * 0.03, 0.03, 0.08 * vol, this.sfxBus);
  }

  // ---------------------------------------------------------------- Der Schwarm

  /** Ein Schwarm Blutschwingen senkt sich herab: ledernes Flattern, dazwischen hohes Fiepen. vol: 0..1 je nach Nähe */
  flutter(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // (fünf kommen zugleich – geflattert wird einmal)
    if (t - this.lastFlutter < 0.5) return;
    this.lastFlutter = t;
    for (let i = 0; i < 9; i++) {
      const at = t + i * 0.075 + Math.random() * 0.02;
      // ein Flügelschlag: ein dumpfer, kurzer Luftstoß
      this.burst('lowpass', 520 + Math.random() * 260, 0.9, at, 0.05, 0.3 * vol, this.sfxBus, 160);
      if (i % 3 === 1) {
        const f = 3300 + Math.random() * 1500;
        this.tone('sine', f, f * 1.25, at, 0.045, 0.045 * vol, this.delay, 0.004);
      }
    }
  }

  /** Eine Blutschwinge kündigt den Sturzflug an: ein gellender Schrei, der abfällt – jetzt hinsehen oder ausweichen */
  screech(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastScreech < 0.08) return;
    this.lastScreech = t;
    const f = 2500 + Math.random() * 500;
    this.tone('sawtooth', f, f * 0.52, t, 0.46, 0.19 * vol, this.sfxBus, 0.012);
    this.tone('square', f * 1.5, f * 0.8, t, 0.36, 0.08 * vol, this.delay, 0.012);
    this.burst('bandpass', f * 1.2, 5, t, 0.42, 0.34 * vol, this.sfxBus, f * 0.6);
  }

  /** ... und stößt herab: die Luft pfeift an ihren Schwingen */
  stoop(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.swell('bandpass', 900, 1.4, t, 0.42, 0.24 * vol, this.sfxBus, 3800);
    this.tone('sine', 1400, 520, t + 0.1, 0.3, 0.05 * vol, this.sfxBus, 0.05);
  }

  /** Eine Blutschwinge fällt: ein Fiepen, das abreißt, und ein dumpfer Schlag der Schwingen */
  batDie(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastBatDie < 0.05) return;
    this.lastBatDie = t;
    const f = 2100 + Math.random() * 700;
    this.tone('sawtooth', f, f * 0.35, t, 0.16, 0.12 * vol, this.sfxBus);
    this.burst('lowpass', 700, 0.9, t + 0.02, 0.08, 0.26 * vol, this.sfxBus, 180);
  }

  // ---------------------------------------------------------------- Die neue Brut

  /** Der Häscher duckt sich zum Satz: ein kurzes Knurren. vol: 0..1 je nach Nähe */
  leapWarn(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastBrood < 0.06) return;
    this.lastBrood = t;
    this.tone('sawtooth', 95, 150, t, 0.3, 0.2 * vol, this.sfxBus, 0.03);
    this.tone('square', 190, 310, t + 0.05, 0.24, 0.05 * vol, this.sfxBus, 0.03);
    this.burst('bandpass', 420, 4, t, 0.3, 0.14 * vol, this.sfxBus, 900);
  }

  /** ... und springt: Fauchen, das an einem vorbeirast */
  leap(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 700, 0.9, t, 0.26, 0.32 * vol, this.sfxBus, 3600);
    this.tone('sawtooth', 330, 120, t, 0.2, 0.12 * vol, this.sfxBus);
  }

  /** Der Schemen huscht: ein Wispern, das abreißt und woanders wieder einsetzt */
  wraith(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 3200, 6, t, 0.3, 0.16 * vol, this.sfxBus, 900);
    this.tone('sine', 880, 330, t, 0.3, 0.09 * vol, this.delay, 0.02);
    this.tone('sine', 932, 349, t + 0.03, 0.3, 0.06 * vol, this.delay, 0.02);
  }

  /** Seine Berührung: Kälte, die den Rausch aus den Adern zieht */
  chillTouch(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 1400, 180, t, 0.5, 0.2, this.sfxBus, 0.01);
    this.tone('triangle', 700, 90, t + 0.02, 0.5, 0.12, this.delay, 0.01);
    this.burst('highpass', 5000, 0.6, t, 0.3, 0.14, this.sfxBus, 1500);
  }

  /** Die Unke bläht den Kehlsack: ein Quaken, das anschwillt */
  croak(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const at = t + i * 0.2;
      this.tone('square', 92 + i * 14, 138 + i * 20, at, 0.16, 0.13 * vol, this.sfxBus, 0.02);
      this.burst('bandpass', 380, 7, at, 0.16, 0.16 * vol, this.sfxBus, 620);
    }
  }

  /** ... und speit: ein nasser Schwall im hohen Bogen */
  lob(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('triangle', 240, 620, t, 0.26, 0.2 * vol, this.sfxBus, 0.01);
    this.burst('lowpass', 1400, 1.2, t, 0.2, 0.2 * vol, this.sfxBus, 500);
  }

  /** Die Galle schlägt auf und frisst sich zischend in den Boden */
  bile(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('lowpass', 2200, 1, t, 0.2, 0.34 * vol, this.sfxBus, 300);
    this.tone('sine', 190, 70, t, 0.16, 0.22 * vol, this.sfxBus);
    this.burst('highpass', 4200, 0.7, t + 0.05, 0.6, 0.11 * vol, this.sfxBus, 7500);
  }

  /** Die Glocke des Glöckners: schief, mit langem Nachhall. vol: 0..1 je nach Nähe */
  bell(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // die Teiltöne einer Glocke liegen nicht auf der Obertonreihe – daher klingt sie nach Bronze
    const f = midi(57 + this.key);
    const parts: [number, number, number][] = [
      [0.5, 2.2, 0.2],
      [1, 1.8, 0.3],
      [1.19, 1.3, 0.16],
      [1.5, 1.0, 0.12],
      [2, 0.8, 0.14],
      [2.74, 0.5, 0.08],
      [4.07, 0.3, 0.05],
    ];
    for (const [k, dur, peak] of parts) this.tone('sine', f * k, f * k * 0.996, t, dur, peak * vol, k > 1.4 ? this.delay : this.sfxBus, 0.004);
    this.burst('bandpass', 2400, 2, t, 0.07, 0.3 * vol, this.sfxBus);
    this.tone('square', f * 2, f * 2, t, 0.05, 0.08 * vol, this.sfxBus);
  }

  /** Der Glöckner fällt, sein Bann bricht: die Glocke scheppert zu Boden und erstickt */
  hush(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = midi(57 + this.key);
    for (const [k, peak] of [
      [1, 0.26],
      [1.19, 0.18],
      [2.74, 0.1],
    ]) this.tone('sine', f * k, f * k * 0.72, t, 0.26, peak * vol, this.sfxBus, 0.003);
    this.burst('bandpass', 1900, 3, t, 0.09, 0.3 * vol, this.sfxBus, 700);
    this.burst('lowpass', 500, 1, t + 0.05, 0.3, 0.26 * vol, this.sfxBus, 90);
  }

  /** Ein Häscher reißt im Satz ein anderes Monster um: dumpfer Aufprall */
  bump(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this.lastBump < 0.05) return;
    this.lastBump = t;
    this.tone('sine', 150, 48, t, 0.13, 0.34 * vol, this.sfxBus);
    this.burst('lowpass', 900, 0.8, t, 0.09, 0.26 * vol, this.sfxBus, 200);
  }

  /** Der Bannerträger gibt das Zeichen, die Rotte stürmt los: ein kurzer, steigender Hornstoß */
  rally(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = midi(52 + this.key);
    this.tone('sawtooth', f, f * 1.5, t, 0.22, 0.12 * vol, this.sfxBus, 0.02);
    this.tone('square', f * 1.5, f * 2.25, t, 0.22, 0.04 * vol, this.delay, 0.02);
  }

  /** Der Bannerträger fällt als Erster, die Rotte ist zersprengt: das Horn kippt und bricht ab */
  rout(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = midi(57 + this.key);
    this.tone('sawtooth', f, f * 0.5, t, 0.5, 0.16, this.sfxBus, 0.02);
    this.tone('square', f * 1.5, f * 0.6, t + 0.04, 0.42, 0.06, this.delay, 0.02);
    this.burst('bandpass', 1200, 1.5, t, 0.12, 0.2, this.sfxBus, 300);
    [0.16, 0.3, 0.42].forEach((at, i) => this.tone('triangle', midi(69 - i * 4 + this.key), midi(64 - i * 4 + this.key), t + at, 0.12, 0.1, this.delay));
  }

  /** Eine Rotte zieht ein: zwei Stöße auf dem Horn */
  rotte(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = midi(45 + this.key);
    [0, 0.26].forEach((at, i) => {
      const dur = i ? 0.55 : 0.2;
      this.tone('sawtooth', f, f * (i ? 0.985 : 1), t + at, dur, 0.13, this.sfxBus, 0.03);
      this.tone('square', f * 1.5, f * 1.5 * (i ? 0.985 : 1), t + at, dur, 0.05, this.delay, 0.03);
    });
    this.burst('lowpass', 420, 1.2, t, 0.8, 0.12, this.sfxBus, 180);
  }

  /** Ein Langfinger schleicht herein: Münzen klimpern im Sack */
  thief(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [93, 98, 96, 101, 105].forEach((n, i) => {
      const at = t + i * 0.07;
      this.tone('triangle', midi(n), midi(n), at, 0.16, 0.12, this.sfxBus);
      this.tone('sine', midi(n + 12), midi(n + 12), at, 0.2, 0.05, this.delay);
    });
    this.burst('highpass', 7000, 0.6, t, 0.34, 0.07, this.sfxBus);
  }

  /** ... läuft klimpernd davon (jeder Schritt ein Ton) */
  jingle(vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const n = 96 + Math.floor(Math.random() * 4) * 2;
    this.tone('triangle', midi(n), midi(n), t, 0.09, 0.07 * vol, this.sfxBus);
    this.burst('highpass', 8000, 0.6, t, 0.03, 0.05 * vol, this.sfxBus);
  }

  /** ... und ist entwischt: ein hämisches Kichern, das im Boden verschwindet */
  thiefGone(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [84, 81, 84, 79, 76].forEach((n, i) => this.tone('square', midi(n), midi(n - 2), t + i * 0.08, 0.07, 0.08, this.sfxBus));
    this.burst('bandpass', 900, 1, t + 0.3, 0.4, 0.14, this.sfxBus, 160);
  }

  /** Der Sack platzt: Gold regnet */
  jackpot(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [84, 88, 91, 96, 100, 103, 108].forEach((n, i) => {
      const at = t + i * 0.045;
      this.tone('triangle', midi(n), midi(n), at, 0.3, 0.13, this.sfxBus);
      this.tone('sine', midi(n + 12), midi(n + 12), at, 0.4, 0.06, this.delay);
    });
    this.burst('highpass', 6500, 0.5, t, 0.5, 0.12, this.sfxBus);
    this.tone('square', midi(60), midi(60), t, 0.2, 0.08, this.sfxBus);
  }

  /** Die Arena ist bezwungen, das Tor steigt aus dem Altar: es grollt, rastet ein – und wo es aufreißt, steigt ein heller Akkord auf */
  portal(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('lowpass', 160, 0.8, t, 1.6, 0.34, this.sfxBus, 420);
    this.tone('sine', 40, 62, t, 1.55, 0.24, this.sfxBus, 0.12);
    this.tone('sine', 74, 34, t + 1.5, 0.45, 0.42, this.sfxBus, 0.004);
    this.burst('lowpass', 900, 0.8, t + 1.5, 0.22, 0.3, this.sfxBus, 160);
    const open = t + 1.65;
    this.burst('bandpass', 300, 0.8, open, 0.9, 0.22, this.sfxBus, 3600);
    [50, 57, 62, 66, 69, 74, 78].forEach((n, i) => {
      const at = open + 0.05 + i * 0.1;
      this.tone('triangle', midi(n + this.key), midi(n + this.key), at, 2.2 - i * 0.12, 0.13, this.sfxBus, 0.03);
      this.tone('sine', midi(n + 12 + this.key), midi(n + 12 + this.key), at, 1.6, 0.06, this.delay, 0.03);
    });
    this.burst('highpass', 5200, 0.5, open + 0.5, 1.2, 0.07, this.delay);
  }

  /** Die Stufe schiebt sich aus dem Boden: Stein auf Stein, dann sitzt sie */
  portalStep(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst('bandpass', 240, 1.1, t, 0.66, 0.26, this.sfxBus, 380);
    this.tone('sine', 92, 48, t + 0.66, 0.22, 0.34, this.sfxBus, 0.004);
    this.burst('lowpass', 700, 0.9, t + 0.66, 0.12, 0.22, this.sfxBus, 200);
  }

  /** Das Tor zieht einen hinein */
  portalPull(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 180, 1100, t, 0.6, 0.16, this.delay, 0.05);
    this.burst('bandpass', 500, 0.9, t, 0.6, 0.24, this.sfxBus, 4200);
  }

  /** Neue Arena freigeschaltet: kleine Fanfare */
  unlock(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [62, 69, 74, 78, 81, 86].forEach((n, i) => {
      const at = t + i * 0.09;
      this.tone('square', midi(n), midi(n), at, 0.22, 0.13, this.sfxBus, 0.005);
      this.tone('triangle', midi(n + 12), midi(n + 12), at, 0.4, 0.11, this.delay, 0.01);
    });
    this.tone('sawtooth', midi(50), midi(50), t + 0.54, 0.9, 0.16, this.sfxBus, 0.02);
    this.tone('triangle', midi(90), midi(90), t + 0.54, 0.9, 0.12, this.delay, 0.02);
    this.burst('highpass', 6000, 0.5, t + 0.54, 0.5, 0.1, this.sfxBus);
  }

  // ---------------------------------------------------------------- Musik

  private startPad(): void {
    const ctx = this.ctx!;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    f.Q.value = 2;
    const g = ctx.createGain();
    g.gain.value = 0.11;
    f.connect(g);
    g.connect(this.musicBus);
    for (const [note, det] of [
      [38, -7],
      [38, 6],
      [45, 4],
      [50, -3],
    ]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = midi(note + this.key);
      o.detune.value = det;
      o.connect(f);
      o.start();
      this.padOsc.push([o, note]);
    }
    // langsames Atmen des Filters
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lg = ctx.createGain();
    lg.gain.value = 160;
    lfo.connect(lg);
    lg.connect(f.frequency);
    lfo.start();
    this.padFilter = f;
    this.padGain = g;
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    // nach einer Pause nicht alle verpassten Schritte nachholen
    if (this.nextTime < ctx.currentTime - 0.2) this.nextTime = ctx.currentTime + 0.05;
    const inten = clamp(this.intensity, 0, 5);
    const bpm = this.playing ? 108 + inten * 7 : 84;
    const stepDur = 60 / bpm / 4;
    this.delay.delayTime.setTargetAtTime(stepDur * 3, ctx.currentTime, 0.2);
    if (this.padFilter && this.padGain) {
      this.padFilter.frequency.setTargetAtTime(380 + inten * 140, ctx.currentTime, 0.5);
      this.padGain.gain.setTargetAtTime(this.playing ? 0.085 : 0.13, ctx.currentTime, 0.5);
    }
    while (this.nextTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextTime, stepDur, inten);
      this.nextTime += stepDur;
      this.step = (this.step + 1) % 64;
    }
  }

  private playStep(step: number, t: number, dur: number, inten: number): void {
    const bar = step >> 4,
      s = step & 15;
    const out = this.musicBus;
    const ctx = this.ctx!;

    if (!this.playing) {
      // Menü: nur ein dumpfer Herzschlag
      if (s === 0 || s === 3) this.tone('sine', 70, 38, t, 0.22, s === 0 ? 0.5 : 0.3, out);
      return;
    }

    // Kick
    const kick = inten >= 1 ? s % 4 === 0 : s === 0 || s === 8 || s === 11;
    if (kick) {
      this.tone('sine', 150, 42, t, 0.16, 0.85, out);
      this.burst('lowpass', 900, 0.5, t, 0.02, 0.2, out);
    }
    // Snare
    if (inten >= 2 && (s === 4 || s === 12)) {
      this.burst('bandpass', 1900, 0.9, t, 0.13, 0.3, out);
      this.tone('triangle', 210, 140, t, 0.08, 0.2, out);
    }
    // Hi-Hats
    const hat = inten >= 4 ? true : inten >= 1 ? s % 2 === 0 : s % 4 === 2;
    if (hat) this.burst('highpass', 7500, 0.5, t, s % 4 === 2 ? 0.05 : 0.025, s % 4 === 2 ? 0.1 : 0.06, out);

    // Bass
    const n = BASS[bar][s];
    if (n >= 0) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = midi(38 + n + this.key);
      const o2 = ctx.createOscillator();
      o2.type = 'square';
      o2.frequency.value = midi(26 + n + this.key);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = 6;
      const top = 500 + inten * 320;
      f.frequency.setValueAtTime(top, t);
      f.frequency.exponentialRampToValueAtTime(140, t + dur * 1.6);
      const g = ctx.createGain();
      this.env(g, t, 0.34, 0.004, dur * 1.7);
      o.connect(f);
      o2.connect(f);
      f.connect(g);
      g.connect(out);
      o.start(t);
      o2.start(t);
      o.stop(t + dur * 2);
      o2.stop(t + dur * 2);
    }

    // Blutmond: Glockenschläge im Tritonus-Abstand
    if (this.dread && (s === 0 || s === 10)) {
      const bn = 50 + this.key + (s === 0 ? 0 : 6);
      this.tone('triangle', midi(bn), midi(bn), t, dur * 6, 0.13, this.delay, 0.01);
      this.tone('sine', midi(bn - 12), midi(bn - 12), t, dur * 5, 0.2, out, 0.01);
    }

    // Arpeggio ab Level 3, eine Oktave höher ab Level 5
    if (inten >= 3) {
      const root = 50 + this.key + CHORD[bar] + (inten >= 5 ? 12 : 0);
      const an = ARP[s];
      if (inten >= 4 || s % 2 === 0) {
        const fr = midi(root + an);
        this.tone('square', fr, fr, t, dur * 0.9, 0.07, this.delay);
        this.tone('square', fr, fr, t, dur * 0.9, 0.05, out);
      }
    }
  }
}
