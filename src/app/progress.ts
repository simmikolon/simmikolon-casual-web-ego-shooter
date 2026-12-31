// Was man geschafft hat: Bestwerte und schnellste Siege (je Arena und Schwierigkeitsgrad) und freigeschaltete Arenen.
import type { Audio } from '../audio';
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES } from '../game/difficulty';
import type { Game } from '../game/game';
import { params } from '../params';
import { keyOf, store } from './store';

/** So lange (s) musste man früher durchhalten, um die nächste Arena zu öffnen: wer das geschafft hat, behält sie */
const OLD_GOAL = 180;
/**
 * Wer die erste offen hat, bekommt auch die daneben: Zwei gibt es nicht mehr, an ihrer Stelle folgt eine andere. Und wer die Hölle
 * schon kannte, ehe der Rabenstein sich davorschob, soll ihn sich nicht erst verdienen müssen.
 */
const FOLLOWS = [
  ['stufenstadt', 'hoelle'],
  ['labor', 'klamm'],
  ['hoelle', 'rabenstein'],
] as const;

/**
 * Die Schlüssel tragen eine neue Vorsilbe, seit Arenen ein Ende haben: an die Punkte aus endlosen Partien käme keine
 * mehr heran, und statt der längsten Zeit zählt die kürzeste. Die alten (wbest, wtime – und best, time aus der Zeit, ehe
 * Wellen Level mit Pausen waren) bleiben unangetastet im Speicher.
 */
export class Progress {
  /** Zwei Tafeln: eine für das Relikt, eine für die klassischen Waffen – die einen Punkte sagen nichts über die anderen */
  private readonly tafeln = ['', 'k'].map((v) => ({
    /** Bestwerte je Arena und Schwierigkeitsgrad */
    best: ARENAS.map((_, i) => DIFFICULTIES.map((_d, d) => store.get(keyOf(v + 'abest', i, d), 0))),
    /** schnellster Sieg je Arena und Schwierigkeitsgrad in Sekunden (0: noch nicht bezwungen) */
    bestTime: ARENAS.map((_, i) => DIFFICULTIES.map((_d, d) => store.get(keyOf(v + 'atime', i, d), 0))),
  }));
  /** welche Arenen offen sind */
  readonly open = ARENAS.map((a, i) => i === 0 || a.unlockWave <= 0 || params.has('unlock') || store.get('open.' + a.id, 0) !== 0);
  /** die laufende bzw. letzte Partie hat einen neuen Bestwert gebracht */
  newBest = false;
  /** ... und eine neue Bestzeit */
  newTime = false;
  /** in dieser Partie freigeschaltete Arena (-1 = keine) */
  earned = -1;

  constructor(
    private readonly audio: Audio,
    /** der Autopilot spielt */
    private readonly bot: boolean,
  ) {
    // wer früher lange genug überlebt hat – gleich in welchem Schwierigkeitsgrad –, hat die Arena, auch wenn der Merker dazu fehlt
    const old = (i: number): number => Math.max(...DIFFICULTIES.map((_d, d) => store.get(keyOf('time', i, d), 0)));
    // (siehe FOLLOWS: Wer sich früher schon bis dorthin gespielt hat, behält seinen Stand)
    for (const [gone, id] of FOLLOWS) if (store.get('open.' + gone, 0)) this.open[ARENAS.findIndex((a) => a.id === id)] = true;
    // (... und wer eine Arena bezwungen hat, ehe es die nächste gab, muss sie dafür nicht noch einmal bezwingen – gleich, womit er kämpfte)
    for (let i = 1; i < ARENAS.length; i++) if (this.open[i - 1] && (old(i - 1) >= OLD_GOAL || this.tafeln.some((v) => v.bestTime[i - 1].some((t) => t > 0)))) this.open[i] = true;
  }

  /** Die Tafel dazu, womit man kämpft */
  tafel(klassisch: boolean): (typeof this.tafeln)[0] {
    return this.tafeln[klassisch ? 1 : 0];
  }

  /** Wer genug Wellen schafft, schaltet noch in der laufenden Partie die nächste Arena frei. */
  checkUnlock(g: Game, shown: number): void {
    const n = shown + 1;
    if (n >= ARENAS.length || this.open[n] || g.cleared < ARENAS[n].unlockWave) return;
    this.open[n] = true;
    this.earned = n;
    // (ist die Arena damit auch bezwungen, gehört das Bild dem Tor: dann sagen es die Zeile darüber und das Ergebnis)
    if (!g.rules.won) g.notes.stage(ARENAS[n].name, 3.6, { over: 'NEUE ARENA FREIGESCHALTET' });
    this.audio.unlock();
    // der Autopilot spielt nur zur Probe – er schaltet nichts dauerhaft frei
    if (!this.bot) store.set('open.' + ARENAS[n].id, 1);
  }

  /**
   * Merkt den Bestwert der Partie und, ist die Arena bezwungen, wie schnell das ging (je Arena und Schwierigkeitsgrad). Darf
   * mehrmals gerufen werden: ein Sieg zählt sofort und nicht erst, wenn der Spieler durch das Tor geht.
   */
  record(g: Game, shown: number, played: number): void {
    const klassisch = g.rules.arsenal !== null;
    const { best, bestTime } = this.tafel(klassisch);
    const v = klassisch ? 'k' : '';
    if (g.score > best[shown][played]) {
      best[shown][played] = g.score;
      this.newBest = true;
      // (was der Autopilot erspielt, steht nur da, bis die Seite neu lädt)
      if (!this.bot) store.set(keyOf(v + 'abest', shown, played), g.score);
    }
    // (eine Sekunde mindestens: 0 heißt „noch nicht bezwungen“)
    const time = Math.max(1, Math.floor(g.rules.clock));
    const was = bestTime[shown][played];
    if (g.rules.won && (was === 0 || time < was)) {
      bestTime[shown][played] = time;
      this.newTime = true;
      if (!this.bot) store.set(keyOf(v + 'atime', shown, played), time);
    }
  }
}
