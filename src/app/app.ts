// Der gemeinsame Stand des Programms: der Spielzustand (mode), die laufende Partie, die gewählte Arena und Stufe – und
// die Schritte, die ihn wechseln: starten, pausieren, zurück in den Titel. Eingaben, Menüs, Bild und Klang bekommen
// die App übergeben.
import type { Audio } from '../audio';
import { Bot } from '../bot';
import { clamp } from '../core/util';
import type { Renderer } from '../gfx/renderer';
import type { ArenaDef } from '../game/arena-def';
import { ARENAS } from '../game/arenas';
import { schauDef } from '../game/arenas/schau';
import { STARTWAFFEN, waehltStart } from '../game/data/arsenal';
import { BROOD } from '../game/data/brut';
import { DIFFICULTIES, DIFF_DEFAULT } from '../game/difficulty';
import { Game } from '../game/game';
import { Helm } from '../game/helm';
import { Show, Trial } from '../game/schau';
import { DEAD_GO, PAUSE_RESUME, type Mode } from '../hud';
import type { GateUi } from '../hud/pforte';
import { BROOD_KILL } from '../hud/brut';
import { type Page, START_BROOD, START_DUELL, START_PLAY, START_TURM } from '../hud/titel';
import type { Input } from '../input';
import { testArms, testOmen, testWin, testWon } from '../dev/switches';
import { params } from '../params';
import { arrive } from './arrival';
import { Duell } from './duell';
import { Turmfahrt } from './turm';
import { ChoiceMenu } from './menus/choice';
import { LadenMenu } from './menus/laden';
import { SettingsMenu } from './menus/settings';
import { gateFor } from './pforte';
import { Progress } from './progress';
import { LegalLinks } from './recht';
import { Settings } from './settings';
import { probe } from '../game/turm/probe';
import { store } from './store';
import { Bag } from './strecke';
import { scenery } from '../art/deko';
import { himmelsbild, type Himmelsname } from '../art/himmel';

/** Gemerkte Wahl aus der Zeit, als es neun Arenen gab: ihre Nummer damals → heute */
const OLD_SEL: Record<number, number> = { 1: 1, 2: 2, 6: 4, 8: 5 };
/** ... und wer aus der Zeit kommt, als es fünf waren, bei dem rückt sie ab hier eins weiter: Der Rabenstein hat sich vor die Hölle geschoben */
const ADDED = 3;

export class App {
  /** ?bot: der Autopilot spielt */
  readonly bot = params.has('bot');
  /** der Autopilot (?bot, ?sim) */
  readonly pilot = new Bot();
  readonly zoo = params.has('zoo');

  readonly progress: Progress;
  /** was man schon erlegt hat */
  readonly bag: Bag;
  readonly settings: Settings;
  readonly settingsMenu = new SettingsMenu(this);
  readonly choiceMenu = new ChoiceMenu(this);
  readonly ladenMenu = new LadenMenu(this);
  /** Deathmatch: wogegen, wo und wie lange */
  readonly duell = new Duell(this);
  /** Der Turm: wo man einsteigt und wie weit man ist */
  readonly turm = new Turmfahrt(this);
  /** So lange (s) steht dessen Ergebnis schon */
  overT = 0;
  /** der Helm (sein Visier ist eine Einstellung) */
  readonly helm: Helm;

  /** Hier spielt niemand (Autopilot, Simulation, Zoo): ohne Vorspann und Übergänge */
  private readonly staged = ['bot', 'sim', 'zoo'].some((k) => params.has(k));

  mode: Mode = 'title';
  game: Game;
  /** gewählte Arena */
  sel: number;
  /** gewählter Schwierigkeitsgrad */
  dsel: number;
  /** Arena der laufenden bzw. letzten Partie */
  shown = -1;
  /** die Arena, deren Geometrie gerade geladen ist */
  private level = '';
  /** Die Arena ist bezwungen: das Ergebnis hinter dem Tor – und seit wann es steht (s) */
  won = false;
  wonT = 0;
  /** Schwierigkeitsgrad der laufenden bzw. letzten Partie – für ihn zählen ihre Punkte */
  played: number;
  /** die Maus war in dieser Partie schon eingefangen – lässt sie los, wird pausiert */
  hadLock = false;
  clock = 0;
  /** > 0 nach dem Versuch, eine gesperrte Arena zu starten */
  denyT = 0;
  /** Mit einem Schalter geöffnet, der nur beim Entwickeln gebraucht wird */
  private readonly testing = this.staged || ['nohud', 'arena', 'debug', 'brut', 'deathmatch', 'turm'].some((k) => params.has(k));
  /** Die Pforte vor allem anderen: Wer 18 ist, darf hinein (null: sie steht offen) */
  gate: GateUi | null = gateFor(this.testing);
  /** So lange läuft der Vorspann schon (s; -1: er ist vorbei). Ohne ihn: wo niemand spielt, beim Entwickeln und mit ?vorspann=0 (?vorspann erzwingt ihn) */
  intro = this.staged || (params.has('vorspann') ? params.get('vorspann') === '0' : this.testing) ? -1 : 0;
  /** Impressum und Datenschutz */
  readonly legal = new LegalLinks();
  /** Seite des Titels, und wann sie aufging bzw. die Arena zuletzt wechselte (clock) */
  page: Page = 'start';
  pageAt = 0;
  selAt = 0;
  /** markierter Eintrag der Startseite */
  menuSel = START_PLAY;
  /** Der Raum der Brut: die Vorführung (Zustand 'brut') – oder der Kampf darin (Zustand 'playing') */
  show: Show | null = null;
  trial: Trial | null = null;
  /** ... wer zuletzt dran war, und seit wann (clock) */
  kin = 0;
  kinAt = 0;
  /** markierte Zeile auf seiner Tafel */
  broodSel = BROOD_KILL;
  /** Der Finger liegt hier am Abzug – und nicht noch von der Taste, mit der man hereinkam */
  broodHeld = false;
  /** markierte Zeile der Pause: Weiterspielen, Einstellungen, Hauptmenü */
  pauseSel = PAUSE_RESUME;
  /** markierte Zeile nach dem Tod: Nochmal, Arena, Schwierigkeit, Hauptmenü */
  deadSel = DEAD_GO;

  constructor(
    readonly r: Renderer,
    readonly audio: Audio,
    readonly input: Input,
  ) {
    // ---- Arenen: Bestwerte (je Arena und Schwierigkeitsgrad), Freischaltungen, Auswahl
    this.progress = new Progress(audio, this.bot || testWon);
    this.bag = new Bag(this.bot || testWon);
    const last = Math.round(store.get('wahl', OLD_SEL[store.get('arena', 0)] ?? 0));
    const shift = store.get('wahl', -1) >= ADDED && !store.get('arenen', 0) ? 1 : 0;
    if (shift) store.set('wahl', last + shift);
    store.set('arenen', ARENAS.length);
    this.sel = clamp(last + shift, 0, ARENAS.length - 1);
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

    // (zum Testen: wie voll der Turm ist, ?andrang=1 = wie ursprünglich gedacht)
    const andrang = Number(params.get('andrang'));
    if (andrang > 0) probe.menge = andrang;

    // (fresh baut sie gleich noch einmal; aber schon die erste zieht Zufallszahlen, und an deren Folge hängt der Rauchtest)
    this.game = new Game(this.def, audio, DIFFICULTIES[this.dsel]);
    this.played = this.dsel;
    this.settings = new Settings(input, audio);
    this.fresh();
    this.helm = new Helm();
  }

  /** im Titel – oder in den Einstellungen, die von dort aus geöffnet wurden */
  get inTitle(): boolean {
    return this.mode === 'title' || (this.mode === 'settings' && this.settingsMenu.from === 'title');
  }

  /** Wo die nächste Partie beginnt: in der gewählten Arena */
  get def(): ArenaDef {
    return ARENAS[this.sel];
  }

  /** Darf die Partie beginnen? Eine Arena kann noch gesperrt sein. */
  get canStart(): boolean {
    return this.progress.open[this.sel];
  }

  /** Baut eine frische Partie in diesem Level und lädt dessen Geometrie, falls gerade ein anderes zu sehen ist. */
  private enter(def: ArenaDef, klassisch = this.settings.klassisch): void {
    this.game = new Game(def, this.audio, DIFFICULTIES[this.dsel], klassisch);
    if (this.level !== def.id) {
      this.r.floating = this.game.arena.hasAbyss || def.durchblick === true;
      this.r.setLevel(this.game.arena.mesh, this.game.arena.lightMap, this.game.arena.w, this.game.arena.h, def.fein);
      this.r.setGlut(this.game.arena.glutMap(), this.game.arena.w, this.game.arena.h);
      this.r.setBake(this.game.arena.bake);
      // (ein Level hat an jeder Station seinen eigenen: gleich alle malen, damit später nichts stockt)
      for (const s of def.stations ?? []) this.sky(s.himmel ?? null);
      this.sky(def.himmel ?? null);
      this.r.setScenery(scenery(this.game.arena));
      this.level = def.id;
    }
    this.audio.setKey(def.musicKey ?? 0);
  }

  sky(name: Himmelsname | null): void {
    this.r.setHimmel(name && himmelsbild(name));
  }

  /** Baut eine frische Partie in Arena i. */
  load(i: number): void {
    this.enter(ARENAS[i]);
    testOmen(this.game);
    testArms(this.game);
    this.played = this.dsel;
    this.shown = i;
  }

  /** Eine frische Partie dort, wo die nächste beginnt: als Bild hinter dem Titel und zum Start. */
  fresh(): void {
    this.won = false;
    this.wonT = 0;
    this.load(this.sel);
  }

  /** Durch das Tor: die Arena ist bezwungen. Die nächste ist gleich vorgewählt. */
  leave(): void {
    this.won = true;
    this.wonT = 0;
    // (was eben noch im Bild stand, weicht dem Ergebnis)
    this.game.notes.hush();
    this.mode = 'dead';
    this.audio.playing = false;
    this.audio.intensity = 0;
    this.audio.unlock();
    // (der Turm führt keine Bestwerte)
    if (this.game.turm) return;
    this.record();
    const next = this.shown + 1;
    if (next >= ARENAS.length || !this.progress.open[next]) return;
    this.sel = next;
    if (!this.bot && !testWon) store.set('wahl', next);
  }

  /** Beginnt eine Partie in der gewählten Arena. */
  start(): void {
    if (!this.canStart) {
      this.denyT = 1;
      this.audio.denied();
      return;
    }
    if (!this.staged) this.r.melt();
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
    // (vorgewählt ist, was er beim letzten Mal nahm: Wer gleich noch einmal will, drückt nur Enter)
    if (!this.zoo && this.bietet()) this.choiceMenu.open(STARTWAFFEN.length, clamp(Math.round(store.get('startwaffe', 0)), 0, STARTWAFFEN.length - 1));
  }

  /** Mit den klassischen Waffen darf er sich ab der zweiten Arena aussuchen, was er mitnimmt (außer ?arsenal=… legt ihm schon etwas in die Hand) */
  bietet(): boolean {
    const { arsenal } = this.game.rules;
    if (!arsenal || !waehltStart(this.game.arena.def.id) || params.has('arsenal')) return false;
    arsenal.bietet();
    return true;
  }

  /** Schlägt eine Seite des Titels auf. */
  open(page: Page): void {
    this.page = page;
    this.pageAt = this.selAt = this.clock;
  }

  /** Wählt eine Arena (im Titel und nach dem Tod). */
  select(i: number): void {
    i = (i + ARENAS.length) % ARENAS.length;
    if (i === this.sel) return;
    this.sel = i;
    this.selAt = this.clock;
    this.denyT = 0;
    this.audio.click();
    if (this.progress.open[this.sel]) store.set('wahl', this.sel);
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

  /** In den Raum der Brut: dort steht einer nach dem anderen Modell und wird erschossen. */
  toBrood(): void {
    this.r.melt();
    this.audio.init();
    this.audio.click();
    this.audio.playing = false;
    this.audio.intensity = 0;
    this.audio.dread = false;
    this.audio.resume();
    this.mode = 'brut';
    this.trial = null;
    this.broodSel = BROOD_KILL;
    this.broodHeld = false;
    this.kinAt = this.clock;
    this.enter(schauDef());
    this.show = new Show(this.game, this.kin);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** ... und einer davon wird lebendig: Kampf im selben Raum. */
  toTrial(): void {
    const { lord, name } = BROOD[this.kin];
    this.r.melt();
    this.enter(schauDef(lord, 'THE ' + name, 0.055));
    this.show = null;
    this.trial = new Trial(this.game, this.kin);
    // (mit den klassischen Waffen ist er ein Schießstand: Alles hängt am Gürtel, und nichts geht aus)
    this.game.rules.arsenal?.alles();
    this.helm.reset();
    this.mode = 'playing';
    this.hadLock = this.input.locked;
    this.audio.playing = true;
    this.audio.intensity = 0;
    this.input.requestLock();
  }

  /** Auf die Seite, auf der man ein Deathmatch aufstellt: dahinter die Arena, in der es stattfindet. */
  toDuell(): void {
    this.ruhe();
    this.audio.click();
    this.zeig(this.duell.def);
    this.open('duell');
  }

  /** Auf die Seite des Turms: dahinter die Etage, auf der man einsteigt. */
  toTurm(): void {
    this.ruhe();
    this.audio.click();
    this.zeig(this.turm.def);
    this.open('turm');
  }

  /** Aus einer Partie (oder ihrem Ergebnis) in den Titel, falls man nicht schon dort ist. */
  private ruhe(): void {
    if (this.mode === 'title') return;
    this.r.melt();
    this.audio.playing = false;
    this.audio.intensity = 0;
    this.audio.resume();
    this.mode = 'title';
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Zeigt diese Arena hinter dem Titel. */
  zeig(def: ArenaDef): void {
    this.enter(def);
  }

  /** Von dort zurück auf die Startseite. */
  raus(): void {
    this.menuSel = this.page === 'turm' ? START_TURM : START_DUELL;
    this.fresh();
    this.open('start');
  }

  /** Hinein in diese Arena, immer mit den klassischen Waffen (die Regeln stellt Duell auf). */
  betritt(def: ArenaDef): void {
    if (!this.staged) this.r.melt();
    this.enter(def, true);
    this.won = false;
    this.overT = 0;
    this.helm.reset();
    this.mode = 'playing';
    this.hadLock = this.input.locked;
    this.audio.playing = true;
    this.audio.intensity = 0;
    this.input.requestLock();
  }

  /** Aus dem Raum der Brut zurück auf die Startseite. */
  leaveBrood(): void {
    this.show = null;
    this.toTitle();
    this.menuSel = START_BROOD;
  }

  /** Merkt, was die Partie gebracht hat, und wählt eine frisch freigeschaltete Arena vor. */
  record(): void {
    this.bag.credit(this.game);
    this.progress.record(this.game, this.shown, this.played);
    if (this.progress.earned >= 0) {
      this.sel = this.progress.earned;
      if (!this.bot && !testWon) store.set('wahl', this.sel);
    }
  }

  /** Bricht die Partie ab (aus der Pause) bzw. verlässt das Ergebnis (nach dem Tod) und kehrt ins Hauptmenü zurück. */
  toTitle(): void {
    // wer aus der Pause aufgibt, behält, was er bis dahin geschafft hat
    const duell = this.game.match !== null,
      turm = this.game.turm !== null;
    if (this.mode === 'paused' && !duell && !turm) this.record();
    this.r.melt();
    this.audio.click();
    this.audio.playing = false;
    this.audio.intensity = 0;
    this.audio.dread = false;
    this.audio.resume();
    this.mode = 'title';
    this.open('start');
    this.menuSel = duell ? START_DUELL : turm ? START_TURM : START_PLAY;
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
    // (wer die Seite jetzt schließt, behält wenigstens, was er erlegt hat)
    if (!this.game.turm) this.bag.credit(this.game);
    this.audio.suspend();
    if (document.pointerLockElement) document.exitPointerLock();
  }
}
