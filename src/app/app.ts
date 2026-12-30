// Der gemeinsame Stand des Programms: der Spielzustand (mode), die laufende Partie, die gewählte Arena und Stufe – und
// die Schritte, die ihn wechseln: starten, pausieren, zurück in den Titel. Eingaben, Menüs, Bild und Klang bekommen
// die App übergeben.
import type { Audio } from '../audio';
import { Bot } from '../bot';
import { clamp } from '../core/util';
import type { Renderer } from '../gfx/renderer';
import type { ArenaDef } from '../game/arena-def';
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES, DIFF_DEFAULT } from '../game/difficulty';
import { Game } from '../game/game';
import { Helm } from '../game/helm';
import { FLOORS } from '../game/tower';
import { MENU_START, PAUSE_RESUME, type Mode } from '../hud';
import type { Input } from '../input';
import { testArms, testOmen, testWin, testWon } from '../dev/switches';
import { params } from '../params';
import { arrive } from './arrival';
import { ChoiceMenu } from './menus/choice';
import { SettingsMenu } from './menus/settings';
import { Progress } from './progress';
import { Settings } from './settings';
import { store } from './store';
import { scenery } from '../art/deko';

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
  /** Arena der laufenden bzw. letzten Partie in den Arenen */
  shown = -1;
  /** das Level (Arena oder Etage), dessen Geometrie gerade geladen ist */
  private level = '';
  /** Modus Turmsturm statt der Arenen: im Titel gewählt, gilt für die laufende Partie */
  tower = false;
  /** Etage (ab 0), auf der der Turm beginnt – im Titel und nach dem Ende gewählt ... */
  floorSel = 0;
  /** ... die, auf der die laufende Partie steht, und die, auf der sie begonnen hat */
  floor = 0;
  private floorFrom = 0;
  /** Turm oder Arena sind bezwungen: das Ergebnis nach der obersten Etage bzw. hinter dem Tor – und seit wann es steht (s) */
  won = false;
  wonT = 0;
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
    this.progress = new Progress(audio, this.bot || testWon);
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

    // ---- Modus: gemerkt wie die Arena – aber nicht, wenn die Adresse etwas testet. ?modus=turm (oder ?etage=2)
    // wählt für diesen Besuch den Turm, ?arena=… die Arenen
    this.tower = store.get('modus', 0) === 1 && want === null && !this.bot && !this.zoo && !params.has('sim');
    const wantFloor = params.get('etage');
    if (params.get('modus') === 'turm' || wantFloor !== null) this.tower = true;
    if (wantFloor !== null) this.floorSel = Math.max(0, FLOORS.findIndex((f) => f.tower!.no === Math.min(FLOORS.length - 1, Math.round(Number(wantFloor) || 0))));

    // (fresh baut sie gleich noch einmal; aber schon die erste zieht Zufallszahlen, und an deren Folge hängt der Rauchtest)
    this.game = new Game(this.def, audio, DIFFICULTIES[this.dsel]);
    this.played = this.dsel;
    this.fresh();
    this.settings = new Settings(input, audio);
    this.helm = new Helm();
  }

  /** im Titel – oder in den Einstellungen, die von dort aus geöffnet wurden */
  get inTitle(): boolean {
    return this.mode === 'title' || (this.mode === 'settings' && this.settingsMenu.from === 'title');
  }

  /** Wo die nächste Partie beginnt: in der gewählten Arena – im Turm auf der gewählten Etage */
  get def(): ArenaDef {
    return this.tower ? FLOORS[this.floorSel] : ARENAS[this.sel];
  }

  /** Darf die Partie beginnen? Eine Arena kann noch gesperrt sein; der Turm steht immer offen. */
  get canStart(): boolean {
    return this.tower || this.progress.open[this.sel];
  }

  /** So viele stehen zur Wahl: Arenen – im Turm Etagen, auf denen man beginnen kann */
  get choices(): number {
    return this.tower ? FLOORS.length : ARENAS.length;
  }

  /** Baut eine frische Partie in diesem Level und lädt dessen Geometrie, falls gerade ein anderes zu sehen ist. */
  private enter(def: ArenaDef): void {
    this.game = new Game(def, this.audio, DIFFICULTIES[this.dsel]);
    if (this.level !== def.id) {
      this.r.setLevel(this.game.arena.mesh, this.game.arena.lightMap, this.game.arena.w, this.game.arena.h, def.fein);
      this.r.setGlut(this.game.arena.glutMap(), this.game.arena.w, this.game.arena.h);
      this.r.setBake(this.game.arena.bake);
      this.r.setScenery(scenery(this.game.arena));
      this.level = def.id;
    }
    this.audio.setKey(def.musicKey ?? 0);
  }

  /** Baut eine frische Partie in Arena i. */
  load(i: number): void {
    this.enter(ARENAS[i]);
    testOmen(this.game);
    testArms(this.game);
    this.played = this.dsel;
    this.shown = i;
  }

  /** Turmsturm: baut eine frische Partie auf Etage n (ab 0). Mit `from` fährt mit, was der Spieler von unten mitbringt. */
  loadFloor(n: number, from?: Game): void {
    this.enter(FLOORS[n]);
    this.floor = n;
    if (from) this.game.inherit(from);
    else {
      testArms(this.game);
      this.played = this.dsel;
      this.floorFrom = n;
    }
  }

  /** Eine frische Partie dort, wo die nächste beginnt: als Bild hinter dem Titel und zum Start. */
  fresh(): void {
    this.won = false;
    this.wonT = 0;
    if (this.tower) this.loadFloor(this.floorSel);
    else this.load(this.sel);
  }

  /**
   * Turmsturm: die Etage ist geschafft – der Aufzug hält auf der nächsten. Nach der obersten ist der Turm bezwungen.
   */
  climb(): void {
    if (this.floor + 1 < FLOORS.length) {
      this.loadFloor(this.floor + 1, this.game);
      return;
    }
    this.triumph();
  }

  /** Arenen: durch das Tor, die Arena ist bezwungen. Die nächste ist gleich vorgewählt. */
  leave(): void {
    this.triumph();
    const next = this.shown + 1;
    if (next >= ARENAS.length || !this.progress.open[next]) return;
    this.sel = next;
    if (!this.bot && !testWon) store.set('arena', next);
  }

  /** Gewonnen: das Ergebnis steht da wie nach dem Tod, nur mit besserem Ausgang. */
  private triumph(): void {
    this.won = true;
    this.wonT = 0;
    // (was eben noch im Bild stand, weicht dem Ergebnis)
    this.game.notes.hush();
    this.mode = 'dead';
    this.audio.playing = false;
    this.audio.intensity = 0;
    this.audio.unlock();
    this.record();
  }

  /** Beginnt eine Partie in der gewählten Arena – im Turm auf der gewählten Etage. */
  start(): void {
    if (!this.canStart) {
      this.denyT = 1;
      this.audio.denied();
      return;
    }
    this.fresh();
    arrive(this);
    // (dem Autopiloten sagt es skipAhead, nach dem Vorspulen)
    if (!this.bot) testWin(this.game);
    // jede Partie beginnt damit, dass man den Helm aufsetzt
    this.helm.reset();
    this.mode = 'playing';
    this.progress.newBest = this.progress.newTime = false;
    this.progress.earned = -1;
    this.hadLock = this.input.locked;
    this.audio.playing = true;
    this.audio.intensity = 0;
    this.input.requestLock();
  }

  /** Wählt den Modus (im Titel): die Arenen oder den Turm. Der Hintergrund zeigt sofort, was gewählt ist. */
  setTower(on: boolean): void {
    if (on === this.tower) return;
    this.tower = on;
    this.denyT = 0;
    this.audio.click();
    if (!this.bot) store.set('modus', on ? 1 : 0);
    this.fresh();
  }

  /** Ein Schritt in der Auswahl (im Titel und nach dem Ende): die nächste bzw. vorige Arena – im Turm die Etage, auf der es losgeht. */
  step(dir: number): void {
    if (!this.tower) {
      this.select(this.sel + dir);
      return;
    }
    const n = (this.floorSel + dir + FLOORS.length) % FLOORS.length;
    if (n === this.floorSel) return;
    this.floorSel = n;
    this.audio.click();
    if (this.mode === 'title') this.loadFloor(n);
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
    if (this.tower) {
      // (bezwungen ist der Turm nur, wenn es ganz unten losging)
      this.progress.recordTower(this.game, this.played, this.won && this.floorFrom === 0);
      return;
    }
    this.progress.record(this.game, this.shown, this.played);
    if (this.progress.earned >= 0) {
      this.sel = this.progress.earned;
      if (!this.bot && !testWon) store.set('arena', this.sel);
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
    // frische Arena als Hintergrund der Kamerafahrt – ohne die Reste der letzten Partie
    this.fresh();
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
