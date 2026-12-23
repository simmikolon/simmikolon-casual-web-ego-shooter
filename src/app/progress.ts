// Was man geschafft hat: Bestwerte und längste Zeiten (je Arena und Schwierigkeitsgrad) und freigeschaltete Arenen.
import type { Audio } from '../audio';
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES } from '../game/difficulty';
import type { Game } from '../game/game';
import { params } from '../params';
import { keyOf, store } from './store';

export class Progress {
  /** Bestwerte je Arena und Schwierigkeitsgrad */
  readonly best = ARENAS.map((_, i) => DIFFICULTIES.map((_d, d) => store.get(keyOf('best', i, d), 0)));
  /** längste überlebte Zeit je Arena und Schwierigkeitsgrad in Sekunden */
  readonly bestTime = ARENAS.map((_, i) => DIFFICULTIES.map((_d, d) => store.get(keyOf('time', i, d), 0)));
  /** welche Arenen offen sind */
  readonly open = ARENAS.map((a, i) => i === 0 || a.unlockMinutes <= 0 || params.has('unlock') || store.get('open.' + a.id, 0) !== 0);
  /** die laufende bzw. letzte Partie hat einen neuen Bestwert gebracht */
  newBest = false;
  /** in dieser Partie freigeschaltete Arena (-1 = keine) */
  earned = -1;
  /** > 0, solange die Meldung dazu eingeblendet wird */
  unlockT = 0;

  constructor(
    private readonly audio: Audio,
    /** der Autopilot spielt */
    private readonly bot: boolean,
  ) {
    // wer die Zeit schon geschafft hat – gleich in welchem Schwierigkeitsgrad –, hat die Arena, auch wenn der Merker dazu fehlt
    for (let i = 1; i < ARENAS.length; i++) if (this.open[i - 1] && Math.max(...this.bestTime[i - 1]) >= ARENAS[i].unlockMinutes * 60) this.open[i] = true;
  }

  /** Wer lange genug überlebt, schaltet noch in der laufenden Partie die nächste Arena frei. */
  checkUnlock(g: Game, shown: number): void {
    const n = shown + 1;
    if (n >= ARENAS.length || this.open[n] || g.time < ARENAS[n].unlockMinutes * 60) return;
    this.open[n] = true;
    this.earned = n;
    this.unlockT = 6;
    this.audio.unlock();
    // der Autopilot spielt nur zur Probe – er schaltet nichts dauerhaft frei
    if (!this.bot) store.set('open.' + ARENAS[n].id, 1);
  }

  /** Merkt Bestwert und längste Zeit der Partie (je Arena und Schwierigkeitsgrad). */
  record(g: Game, shown: number, played: number): void {
    if (g.score > this.best[shown][played]) {
      this.best[shown][played] = g.score;
      this.newBest = true;
      // (was der Autopilot erspielt, steht nur da, bis die Seite neu lädt)
      if (!this.bot) store.set(keyOf('best', shown, played), g.score);
    }
    if (g.time > this.bestTime[shown][played]) {
      this.bestTime[shown][played] = Math.floor(g.time);
      if (!this.bot) store.set(keyOf('time', shown, played), this.bestTime[shown][played]);
    }
  }
}
