// Der gemeinsame Stand des Programms: der Spielzustand (mode), die laufende Partie, die gewählte Arena und Stufe – und
// die Schritte, die ihn wechseln: starten, pausieren, zurück in den Titel. Eingaben, Menüs, Bild und Klang bekommen
// die App übergeben.
import type { Audio } from '../audio';
import { Bot } from '../bot';
import { clamp } from '../core/util';
import type { Renderer } from '../gfx/renderer';
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES, DIFF_DEFAULT } from '../game/difficulty';
import { Game } from '../game/game';
import { Helm } from '../game/helm';
import { MENU_START, PAUSE_RESUME, type Mode } from '../hud';
import type { Input } from '../input';
import { params } from '../params';
import { ChoiceMenu } from './menus/choice';
import { SettingsMenu } from './menus/settings';
import { Progress } from './progress';
import { Settings } from './settings';
import { store } from './store';

export class App {
  /** ?bot: der Autopilot spielt */
  readonly bot = params.has('bot');
  /** der Autopilot (?bot, ?sim) */
  readonly pilot = new Bot();
  readonly zoo = params.has('zoo');

  readonly progress: Progress;
  readonly settings: Settings;
  readonly settingsMenu = new SettingsMenu(this);
  readonly choiceMenu = new ChoiceMenu(this);
  /** der Helm (sein Visier ist eine Einstellung) */
  readonly helm: Helm;

  mode: Mode = 'title';
  game: Game;
  /** gewählte Arena */
  sel: number;
  /** gewählter Schwierigkeitsgrad */
  dsel: number;
  /** Arena, deren Geometrie gerade geladen ist (= die der laufenden bzw. letzten Partie) */
  shown = -1;
  /** Schwierigkeitsgrad der laufenden bzw. letzten Partie – für ihn zählen ihre Punkte */
  played: number;
  /** die Maus war in dieser Partie schon eingefangen – lässt sie los, wird pausiert */
  hadLock = false;
  clock = 0;
  /** > 0 nach dem Versuch, eine gesperrte Arena zu starten */
  denyT = 0;
  /** markierter Eintrag im Hauptmenü des Titels: 0 = Spiel starten, 1 = Einstellungen */
  menuSel = 0;
  /** markierte Zeile der Pause: Weiterspielen, Einstellungen, Hauptmenü */
  pauseSel = PAUSE_RESUME;

  constructor(
    readonly r: Renderer,
    readonly audio: Audio,
    readonly input: Input,
  ) {
    // ---- Arenen: Bestwerte (je Arena und Schwierigkeitsgrad), Freischaltungen, Auswahl
    this.progress = new Progress(audio, this.bot);
    this.sel = clamp(Math.round(store.get('arena', 0)), 0, ARENAS.length - 1);
    if (!this.progress.open[this.sel]) this.sel = 0;
    // Zum Entwickeln: ?arena=2 (oder ?arena=krypta) lädt eine Arena direkt, auch wenn sie noch gesperrt ist
    const want = params.get('arena');
    if (want !== null) {
      const i = ARENAS.findIndex((a, k) => a.id === want || String(k + 1) === want);
      if (i >= 0) {
        this.sel = i;
        this.progress.open[i] = true;
      }
    }

    // ---- Schwierigkeitsgrad: gemerkt wie die Arena; ?stufe=1 (oder ?stufe=novize) wählt ihn für diesen Besuch
    this.dsel = clamp(Math.round(store.get('diff', DIFF_DEFAULT)), 0, DIFFICULTIES.length - 1);
    const wantDiff = params.get('stufe');
    if (wantDiff !== null) {
      const d = DIFFICULTIES.findIndex((x, k) => x.id === wantDiff || String(k + 1) === wantDiff);
      if (d >= 0) this.dsel = d;
    }

    // (load baut sie gleich noch einmal; aber schon die erste zieht Zufallszahlen, und an deren Folge hängt der Rauchtest)
    this.game = new Game(ARENAS[this.sel], audio, DIFFICULTIES[this.dsel]);
    this.played = this.dsel;
    this.load(this.sel);
    this.settings = new Settings(input, audio);
    this.helm = new Helm();
  }

  /** im Titel – oder in den Einstellungen, die von dort aus geöffnet wurden */
  get inTitle(): boolean {
    return this.mode === 'title' || (this.mode === 'settings' && this.settingsMenu.from === 'title');
  }

  /** Baut eine frische Partie in Arena i und lädt deren Geometrie, falls gerade eine andere zu sehen ist. */
  load(i: number): void {
    this.game = new Game(ARENAS[i], this.audio, DIFFICULTIES[this.dsel]);
    this.played = this.dsel;
    if (this.shown !== i) {
      this.r.setLevel(this.game.arena.mesh, this.game.arena.lightMap, this.game.arena.w, this.game.arena.h);
      this.shown = i;
    }
    this.audio.setKey(ARENAS[i].musicKey ?? 0);
  }

  /** Beginnt eine Partie in der gewählten Arena. */
  start(): void {
    if (!this.progress.open[this.sel]) {
      this.denyT = 1;
      this.audio.denied();
      return;
    }
    this.load(this.sel);
    // jede Partie beginnt damit, dass man den Helm aufsetzt
    this.helm.reset();
    this.mode = 'playing';
    this.progress.newBest = false;
    this.progress.earned = -1;
    this.progress.unlockT = 0;
    this.hadLock = this.input.locked;
    this.audio.playing = true;
    this.audio.intensity = 0;
    this.input.requestLock();
  }

  /** Wählt eine Arena (im Titel und nach dem Tod). */
  select(i: number): void {
    i = (i + ARENAS.length) % ARENAS.length;
    if (i === this.sel) return;
    this.sel = i;
    this.denyT = 0;
    this.audio.click();
    if (this.progress.open[this.sel]) store.set('arena', this.sel);
    // im Titel zeigt der Hintergrund sofort die gewählte Arena – eine gesperrte als Vorgeschmack
    if (this.mode === 'title') this.load(this.sel);
  }

  /** Wählt den Schwierigkeitsgrad (im Titel und nach dem Tod); er gilt ab der nächsten Partie. */
  setDiff(d: number): void {
    d = (d + DIFFICULTIES.length) % DIFFICULTIES.length;
    if (d === this.dsel) return;
    this.dsel = d;
    this.audio.click();
    if (!this.bot) store.set('diff', this.dsel);
  }

  /** Merkt, was die Partie gebracht hat, und wählt eine frisch freigeschaltete Arena vor. */
  record(): void {
    this.progress.record(this.game, this.shown, this.played);
    if (this.progress.earned >= 0) {
      this.sel = this.progress.earned;
      if (!this.bot) store.set('arena', this.sel);
    }
  }

  /** Bricht die Partie ab (aus der Pause) bzw. verlässt das Ergebnis (nach dem Tod) und kehrt ins Hauptmenü zurück. */
  toTitle(): void {
    // wer aus der Pause aufgibt, behält, was er bis dahin geschafft hat
    if (this.mode === 'paused') this.record();
    this.audio.click();
    this.audio.playing = false;
    this.audio.intensity = 0;
    this.audio.dread = false;
    this.audio.resume();
    this.mode = 'title';
    this.menuSel = MENU_START;
    this.denyT = 0;
    this.progress.earned = -1;
    this.progress.unlockT = 0;
    // frische Arena als Hintergrund der Kamerafahrt – ohne die Reste der letzten Partie
    this.load(this.sel);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Hält die laufende Partie an. */
  pause(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.pauseSel = PAUSE_RESUME;
    this.audio.suspend();
    if (document.pointerLockElement) document.exitPointerLock();
  }
}
