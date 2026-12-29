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
import { SECTORS } from '../game/raid';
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

/** Was gespielt wird: die Arenen, der Turm (Turmsturm) oder die Konzernzentrale (Überfall) – in dieser Reihenfolge im Titel */
export type Kind = 'arena' | 'tower' | 'raid';
const KINDS: readonly Kind[] = ['arena', 'tower', 'raid'];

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
  /** Der Modus: im Titel gewählt, gilt für die laufende Partie */
  kind: Kind = 'arena';
  /** Etage (ab 0), auf der der Turm beginnt – im Titel und nach dem Ende gewählt ... */
  floorSel = 0;
  /** ... die, auf der die laufende Partie steht, und die, auf der sie begonnen hat */
  floor = 0;
  private floorFrom = 0;
  /** Abteil (ab 0), in dem der Überfall beginnt */
  sectorSel = 0;
  /** Bezwungen: das Ergebnis nach der obersten Etage, dem Reaktor bzw. hinter dem Tor – und seit wann es steht (s) */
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
    // wählt für diesen Besuch den Turm, ?modus=ueberfall (oder ?abteil=3) den Überfall, ?arena=… die Arenen
    if (want === null && !this.bot && !this.zoo && !params.has('sim')) this.kind = KINDS[store.get('modus', 0)] ?? 'arena';
    const wantFloor = params.get('etage'),
      wantSector = params.get('abteil');
    if (params.get('modus') === 'turm' || wantFloor !== null) this.kind = 'tower';
    if (params.get('modus') === 'ueberfall' || wantSector !== null) this.kind = 'raid';
    if (wantSector !== null) this.sectorSel = clamp(Math.round(Number(wantSector) || 1) - 1, 0, SECTORS.length - 1);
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

  /** Wo die nächste Partie beginnt: in der gewählten Arena, auf der gewählten Etage, im gewählten Abteil */
  get def(): ArenaDef {
    return this.levels[this.chosen];
  }

  /** Was in diesem Modus zur Wahl steht: Arenen, Etagen, Abteile ... */
  private get levels(): readonly ArenaDef[] {
    return this.kind === 'tower' ? FLOORS : this.kind === 'raid' ? SECTORS : ARENAS;
  }

  /** ... und was davon gewählt ist */
  get chosen(): number {
    return this.kind === 'tower' ? this.floorSel : this.kind === 'raid' ? this.sectorSel : this.sel;
  }

  /** Darf die Partie beginnen? Eine Arena kann noch gesperrt sein; Turm und Konzernzentrale stehen immer offen. */
  get canStart(): boolean {
    return this.kind !== 'arena' || this.progress.open[this.sel];
  }

  /** So viele stehen zur Wahl */
  get choices(): number {
    return this.levels.length;
  }

  /** Baut eine frische Partie in diesem Level und lädt dessen Geometrie, falls gerade ein anderes zu sehen ist. */
  private enter(def: ArenaDef): void {
    this.game = new Game(def, this.audio, DIFFICULTIES[this.dsel]);
    if (def.sheet) this.r.addSheet(def.sheet.name, def.sheet.make);
    if (this.level !== def.id) {
      this.r.setLevel(this.game.arena.mesh, this.game.arena.lightMap, this.game.arena.w, this.game.arena.h);
      this.r.setBake(this.game.arena.bake);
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

  /** Überfall: baut eine frische Partie, die in Abteil n (ab 0) beginnt. */
  loadSector(n: number): void {
    this.enter(SECTORS[n]);
    testArms(this.game);
    this.played = this.dsel;
  }

  /** Eine frische Partie dort, wo die nächste beginnt: als Bild hinter dem Titel und zum Start. */
  fresh(): void {
    this.won = false;
    this.wonT = 0;
    if (this.kind === 'tower') this.loadFloor(this.floorSel);
    else if (this.kind === 'raid') this.loadSector(this.sectorSel);
    else this.load(this.sel);
  }

  /** Das Level ist geschafft (Rules.done): weiter auf der nächsten Etage, durch das Tor der Arena – oder der Reaktor steht. */
  onward(): void {
    if (this.kind === 'tower') this.climb();
    else if (this.kind === 'raid') this.triumph();
    else this.leave();
  }

  /**
   * Turmsturm: die Etage ist geschafft – der Aufzug hält auf der nächsten. Nach der obersten ist der Turm bezwungen.
   */
  private climb(): void {
    if (this.floor + 1 < FLOORS.length) {
      this.loadFloor(this.floor + 1, this.game);
      return;
    }
    this.triumph();
  }

  /** Arenen: durch das Tor, die Arena ist bezwungen. Die nächste ist gleich vorgewählt. */
  private leave(): void {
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

  /** Beginnt eine Partie in der gewählten Arena, auf der gewählten Etage, im gewählten Abteil. */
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

  /** Der nächste bzw. vorige Modus (im Titel). Der Hintergrund zeigt sofort, was gewählt ist. */
  turnKind(dir: number): void {
    const n = (KINDS.indexOf(this.kind) + dir + KINDS.length) % KINDS.length;
    this.kind = KINDS[n];
    this.denyT = 0;
    this.audio.click();
    if (!this.bot) store.set('modus', n);
    this.fresh();
  }

  /** Ein Schritt in der Auswahl (im Titel und nach dem Ende): die nächste bzw. vorige Arena – sonst Etage oder Abteil, wo es losgeht. */
  step(dir: number): void {
    if (this.kind === 'arena') {
      this.select(this.sel + dir);
      return;
    }
    const n = (this.chosen + dir + this.choices) % this.choices;
    if (this.kind === 'tower') this.floorSel = n;
    else this.sectorSel = n;
    this.audio.click();
    if (this.mode === 'title') this.fresh();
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
    // (bezwungen ist der Turm nur, wenn es ganz unten losging – und das Haus nur, wenn man vorn hereinkam)
    if (this.kind === 'tower') return this.progress.recordHouse('turm', this.game, this.played, this.won && this.floorFrom === 0);
    if (this.kind === 'raid') return this.progress.recordHouse('ueberfall', this.game, this.played, this.won && this.game.arena.def.raid!.from === 0);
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
