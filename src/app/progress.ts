// Was man geschafft hat: Bestwerte und schnellste Siege (je Arena und Schwierigkeitsgrad) und freigeschaltete Arenen.
import type { Audio } from '../audio';
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES } from '../game/difficulty';
import type { Game } from '../game/game';
import { params } from '../params';
import { keyOf, store } from './store';

/** So lange (s) musste man früher durchhalten, um die nächste Arena zu öffnen: wer das geschafft hat, behält sie */
const OLD_GOAL = 180;

/** Die Häuser außerhalb der Arenenliste – so heißen auch ihre Schlüssel im Speicher */
export type HouseId = 'turm' | 'ueberfall';
const houseOf = (id: HouseId): { best: number[]; won: boolean[] } => ({
  best: DIFFICULTIES.map((d) => store.get(id + '.best@' + d.id, 0)),
  won: DIFFICULTIES.map((d) => store.get(id + '.sieg@' + d.id, 0) !== 0),
});

/**
 * Die Schlüssel tragen eine neue Vorsilbe, seit Arenen ein Ende haben: an die Punkte aus endlosen Partien käme keine
 * mehr heran, und statt der längsten Zeit zählt die kürzeste. Die alten (wbest, wtime – und best, time aus der Zeit, ehe
 * Wellen Level mit Pausen waren) bleiben unangetastet im Speicher.
 */
export class Progress {
  /** Bestwerte je Arena und Schwierigkeitsgrad */
  readonly best = ARENAS.map((_, i) => DIFFICULTIES.map((_d, d) => store.get(keyOf('abest', i, d), 0)));
  /** schnellster Sieg je Arena und Schwierigkeitsgrad in Sekunden (0: noch nicht bezwungen) */
  readonly bestTime = ARENAS.map((_, i) => DIFFICULTIES.map((_d, d) => store.get(keyOf('atime', i, d), 0)));
  /** welche Arenen offen sind */
  readonly open = ARENAS.map((a, i) => i === 0 || a.unlockWave <= 0 || params.has('unlock') || store.get('open.' + a.id, 0) !== 0);
  /** Turmsturm und Überfall: Bestwert je Schwierigkeitsgrad – und ob das Haus darin schon bezwungen ist */
  readonly houses = { turm: houseOf('turm'), ueberfall: houseOf('ueberfall') };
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
    for (let i = 1; i < ARENAS.length; i++) if (this.open[i - 1] && old(i - 1) >= OLD_GOAL) this.open[i] = true;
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

  /** Turmsturm und Überfall: merkt den Bestwert der Partie (je Schwierigkeitsgrad) und ob das Haus bezwungen wurde. */
  recordHouse(house: HouseId, g: Game, played: number, won: boolean): void {
    const h = this.houses[house];
    if (g.score > h.best[played]) {
      h.best[played] = g.score;
      this.newBest = true;
      if (!this.bot) store.set(house + '.best@' + DIFFICULTIES[played].id, g.score);
    }
    if (won && !h.won[played]) {
      h.won[played] = true;
      if (!this.bot) store.set(house + '.sieg@' + DIFFICULTIES[played].id, 1);
    }
  }

  /**
   * Merkt den Bestwert der Partie und, ist die Arena bezwungen, wie schnell das ging (je Arena und Schwierigkeitsgrad). Darf
   * mehrmals gerufen werden: ein Sieg zählt sofort und nicht erst, wenn der Spieler durch das Tor geht.
   */
  record(g: Game, shown: number, played: number): void {
    if (g.score > this.best[shown][played]) {
      this.best[shown][played] = g.score;
      this.newBest = true;
      // (was der Autopilot erspielt, steht nur da, bis die Seite neu lädt)
      if (!this.bot) store.set(keyOf('abest', shown, played), g.score);
    }
    // (eine Sekunde mindestens: 0 heißt „noch nicht bezwungen“)
    const time = Math.max(1, Math.floor(g.rules.clock));
    const was = this.bestTime[shown][played];
    if (g.rules.won && (was === 0 || time < was)) {
      this.bestTime[shown][played] = time;
      this.newTime = true;
      if (!this.bot) store.set(keyOf('atime', shown, played), time);
    }
  }
}
