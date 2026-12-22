// Einstieg: baut die Grafiken, startet die Hauptschleife und verwaltet die
// Spielzustände (Titel -> Spiel -> Pause/Segenswahl/Tod -> Neustart oder zurück zum Titel) samt
// Arena-Auswahl, Schwierigkeitsgrad und Freischaltungen.
import { Renderer, type Camera, type RGB } from './gfx/renderer';
import { buildAtlas, type Atlas } from './gfx/atlas';
import type { Pix } from './gfx/pix';
import { buildTiles } from './art/tiles';
import { T, TILE } from './art/tiles/ids';
import { buildSprites } from './art/sprites';
import { buildFont } from './art/font';
import { buildVisor } from './art/visor';
import { FLOOD_TOP } from './game/arena';
import { ARENAS } from './game/arenas';
import { DIFFICULTIES, DIFF_DEFAULT, DIFF_LEGACY } from './game/difficulty';
import { Game } from './game/game';
import { LORE } from './game/data/lessons';
import { EYE } from './game/common';
import { BOLT_R } from './game/mechanics/storm';
import { METEOR_R } from './game/mechanics/hell';
import { CORES, CORE_KINDS, WEAPONS, WEAPON_KINDS, type CoreKind, type WeaponKind } from './game/data/arms';
import { ENEMIES, MARKS, SQUADS, type EType, type Mark } from './game/data/enemies';
import { MUTATORS, PERKS, type MutId, type PerkId } from './game/data/perks';
import type { Controls } from './game/entities';
import { Helm } from './game/helm';
import { Audio } from './audio';
import { Input } from './input';
import { Perf } from './perf';
import { TouchLayer } from './touchpad';
import {
  choiceHit,
  diffHit,
  drawHud,
  MENU_DIFF,
  MENU_ITEMS,
  MENU_SETTINGS,
  MENU_START,
  menuHit,
  mmss,
  PAUSE_QUIT,
  PAUSE_RESUME,
  PAUSE_ROWS,
  PAUSE_SETTINGS,
  pauseHit,
  quitHit,
  selectorHit,
  DEV_MOUSE,
  DEV_PAD,
  DEV_TOUCH,
  PAGES,
  PAGE_CONTROLS,
  SLIDERS,
  settingRows,
  settingsButtonHit,
  settingsHit,
  type FlagId,
  type Mode,
  type SetRow,
  type SliderId,
  type Ui,
} from './hud';
import { angDiff, clamp } from './core/util';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game') as HTMLCanvasElement;

const store = {
  get(key: string, fallback: number): number {
    try {
      const v = localStorage.getItem('neongruft.' + key);
      return v === null || isNaN(Number(v)) ? fallback : Number(v);
    } catch {
      return fallback;
    }
  },
  set(key: string, v: number): void {
    try {
      localStorage.setItem('neongruft.' + key, String(v));
    } catch {
      /* privater Modus o. Ä. – dann wird eben nichts gemerkt */
    }
  },
};

/**
 * Speicher-Schlüssel je Arena und Schwierigkeitsgrad. Die erste Arena behält die Namen aus der
 * Zeit, als es nur sie gab – und der Templer die aus der Zeit vor den Schwierigkeitsgraden: so
 * hart war die Gruft damals, also gehören ihm die alten Bestwerte.
 */
const keyOf = (what: string, i: number, d: number): string => (i === 0 ? what : what + '.' + ARENAS[i].id) + (d === DIFF_LEGACY ? '' : '@' + DIFFICULTIES[d].id);

/** Zeigt alle erzeugten Grafiken vergrößert an (?debug=art) – nur zum Entwickeln. */
function showArt(tiles: Pix[], atlas: Atlas): void {
  canvas.style.display = 'none';
  document.body.style.overflow = 'auto';
  document.documentElement.style.overflow = 'auto';
  document.body.style.background = '#241b33';
  const put = (data: Uint8Array, w: number, h: number, scale: number): void => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const a = data[i * 4 + 3];
      img.data[i * 4] = data[i * 4];
      img.data[i * 4 + 1] = data[i * 4 + 1];
      img.data[i * 4 + 2] = data[i * 4 + 2];
      img.data[i * 4 + 3] = a === 0 ? 0 : 255;
    }
    ctx.putImageData(img, 0, 0);
    c.style.cssText = `width:${w * scale}px;height:${h * scale}px;image-rendering:pixelated;margin:${params.has('je') ? 0 : 6}px;vertical-align:top`;
    document.body.appendChild(c);
  };
  const zoom = Number(params.get('zoom') ?? 4);
  // Kacheln in Zeilen zu je 13, damit auch viele auf den Schirm passen (&je=4: zu je vier, für Bilder aus mehreren Kacheln)
  const PER_ROW = Number(params.get('je') ?? 13);
  // &ab=163 zeigt die Kacheln erst ab dieser Nummer
  for (let k0 = Number(params.get('ab') ?? 0); k0 < tiles.length; k0 += PER_ROW) {
    const row = tiles.slice(k0, k0 + PER_ROW);
    const strip = new Uint8Array(TILE * row.length * TILE * 4);
    row.forEach((t, k) => {
      for (let y = 0; y < TILE; y++) strip.set(t.d.subarray(y * TILE * 4, (y + 1) * TILE * 4), (y * TILE * row.length + k * TILE) * 4);
    });
    put(strip, TILE * row.length, TILE, zoom);
    document.body.appendChild(document.createElement('br'));
  }
  // &spr=ping zeigt nur die Sprites, deren Name so beginnt – jedes für sich, auf Nachtblau
  const only = params.get('spr');
  if (only !== null) {
    document.body.replaceChildren();
    document.body.style.background = '#16263a';
    for (const name of Object.keys(atlas.rects).sort()) {
      if (!name.startsWith(only)) continue;
      const r = atlas.rects[name];
      const d = new Uint8Array(r.w * r.h * 4);
      for (let y = 0; y < r.h; y++) d.set(atlas.data.subarray(((r.y + y) * atlas.size + r.x) * 4, ((r.y + y) * atlas.size + r.x + r.w) * 4), y * r.w * 4);
      put(d, r.w, r.h, zoom);
    }
    return;
  }
  put(atlas.data, atlas.size, atlas.size, zoom);
}

function boot(): void {
  let r: Renderer;
  try {
    r = new Renderer(canvas);
  } catch (e) {
    console.error(e);
    canvas.style.display = 'none';
    document.getElementById('fail')!.style.display = 'flex';
    return;
  }
  // zum Vergleichen: ?vorab=0 schaltet den Tiefen-Vordurchgang ab, ?alleLichter das Licht-Culling
  r.depthPrepass = params.get('vorab') !== '0';
  r.cullLights = !params.has('alleLichter');
  const perf = new Perf(r);

  const tiles = buildTiles();
  const atlas = buildAtlas({ ...buildSprites(), ...buildFont() });
  if (params.get('debug') === 'art') {
    showArt(tiles.list, atlas);
    return;
  }
  r.setTiles(tiles.data, T.COUNT);
  r.setAtlas(atlas);

  const audio = new Audio();
  const input = new Input(canvas);
  // Touch-Steuerung (Stick links, Zielfläche und Knöpfe rechts) – nur auf Mobilgeräten bzw. bei Berührung
  const touchPad = new TouchLayer(input, canvas);
  const bot = params.has('bot');
  const zoo = params.has('zoo');

  // ---- Arenen: Bestwerte (je Arena und Schwierigkeitsgrad), Freischaltungen, Auswahl
  const best = ARENAS.map((_, i) => DIFFICULTIES.map((_d, d) => store.get(keyOf('best', i, d), 0)));
  /** längste überlebte Zeit je Arena und Schwierigkeitsgrad in Sekunden */
  const bestTime = ARENAS.map((_, i) => DIFFICULTIES.map((_d, d) => store.get(keyOf('time', i, d), 0)));
  const open = ARENAS.map((a, i) => i === 0 || a.unlockMinutes <= 0 || params.has('unlock') || store.get('open.' + a.id, 0) !== 0);
  // wer die Zeit schon geschafft hat – gleich in welchem Schwierigkeitsgrad –, hat die Arena, auch wenn der Merker dazu fehlt
  for (let i = 1; i < ARENAS.length; i++) if (open[i - 1] && Math.max(...bestTime[i - 1]) >= ARENAS[i].unlockMinutes * 60) open[i] = true;
  let sel = clamp(Math.round(store.get('arena', 0)), 0, ARENAS.length - 1);
  if (!open[sel]) sel = 0;
  // Zum Entwickeln: ?arena=2 (oder ?arena=krypta) lädt eine Arena direkt, auch wenn sie noch gesperrt ist
  const want = params.get('arena');
  if (want !== null) {
    const i = ARENAS.findIndex((a, k) => a.id === want || String(k + 1) === want);
    if (i >= 0) {
      sel = i;
      open[i] = true;
    }
  }

  // ---- Schwierigkeitsgrad: gemerkt wie die Arena; ?stufe=1 (oder ?stufe=novize) wählt ihn für diesen Besuch
  let dsel = clamp(Math.round(store.get('diff', DIFF_DEFAULT)), 0, DIFFICULTIES.length - 1);
  const wantDiff = params.get('stufe');
  if (wantDiff !== null) {
    const d = DIFFICULTIES.findIndex((x, k) => x.id === wantDiff || String(k + 1) === wantDiff);
    if (d >= 0) dsel = d;
  }

  let mode: Mode = 'title';
  let game = new Game(ARENAS[sel], audio, DIFFICULTIES[dsel]);
  /** Arena, deren Geometrie gerade geladen ist (= die der laufenden bzw. letzten Partie) */
  let shown = -1;
  /** Schwierigkeitsgrad der laufenden bzw. letzten Partie – für ihn zählen ihre Punkte */
  let played = dsel;
  /** Baut eine frische Partie in Arena i und lädt deren Geometrie, falls gerade eine andere zu sehen ist. */
  const load = (i: number): void => {
    game = new Game(ARENAS[i], audio, DIFFICULTIES[dsel]);
    played = dsel;
    if (shown !== i) {
      r.setLevel(game.arena.mesh, game.arena.lightMap, game.arena.w, game.arena.h);
      shown = i;
    }
    audio.setKey(ARENAS[i].musicKey ?? 0);
  };
  load(sel);

  // Schieberegler je Steuerungsart. Früher galt die Maus-Empfindlichkeit auch für Stick und Touch –
  // wer sie verstellt hatte, behält sie dort als Ausgangswert.
  const oldSens = store.get('sens', 1);
  const sl: Record<SliderId, number> = {
    sens: oldSens,
    padLook: store.get('padLook', oldSens),
    padDead: store.get('padDead', SLIDERS.padDead.def),
    touchMove: store.get('touchMove', SLIDERS.touchMove.def),
    touchLook: store.get('touchLook', oldSens),
    fov: store.get('fov', SLIDERS.fov.def),
    blur: store.get('blur', SLIDERS.blur.def),
  };
  /** Setzt einen Schieberegler (gerundet auf seine Schrittweite, in seinen Grenzen), merkt ihn und gibt ihn an die Eingabe weiter. */
  const setSlider = (id: SliderId, v: number): void => {
    const S = SLIDERS[id];
    sl[id] = Number(clamp(Math.round((v - S.min) / S.step) * S.step + S.min, S.min, S.max).toFixed(2));
    store.set(id, sl[id]);
    input.deadZone = sl.padDead;
    input.stickRadius = 48 / sl.touchMove;
  };
  for (const id of Object.keys(sl) as SliderId[]) sl[id] = clamp(sl[id], SLIDERS[id].min, SLIDERS[id].max);
  input.deadZone = sl.padDead;
  input.stickRadius = 48 / sl.touchMove;
  let autoFire = store.get('auto', 0) !== 0;
  // Detail: HIGH = Welt in 480p (Standard), LOW = 240p. Gemerkt unter 'res' als Vielfaches von 240 Zeilen –
  // wer früher noch feiner gestellt hatte (3, 4), bekommt HIGH: mehr sieht man nicht
  let detail = store.get('res', 2) >= 2;
  let crt = store.get('crt', 1) !== 0;
  // die übrigen Shader: Leuchten, Farbsäume, Körnung, Vignette (alle an wie bisher)
  const fx = {
    bloom: store.get('bloom', 1) !== 0,
    fringe: store.get('fringe', 1) !== 0,
    grain: store.get('grain', 1) !== 0,
    vignette: store.get('vignette', 1) !== 0,
  };
  /** Stand aller Schalter des Einstellungsmenüs */
  // Bildzeit-Anzeige links am Rand (Einstellung; ?fps bzw. ?fps=0 erzwingt sie)
  let showFps = params.has('fps') ? params.get('fps') !== '0' : store.get('fps', 0) !== 0;
  const flags = (): Record<FlagId, boolean> => ({ auto: autoFire, detail, visor, fps: showFps, crt, ...fx });
  // Helm-Visier (Einstellung; ?visier bzw. ?visier=0 erzwingt es für Bilder) – und der Helm selbst
  let visor = params.has('visier') ? params.get('visier') !== '0' : store.get('visier', 0) !== 0;
  const helm = new Helm();
  const helmLight: [number, number, number] = [1, 1, 1];
  let newBest = false;
  let hadLock = false;
  let clock = 0;
  let last = performance.now();
  let rageSmooth = 0;
  /** in dieser Partie freigeschaltete Arena (-1 = keine) */
  let earned = -1;
  /** > 0, solange die Meldung dazu eingeblendet wird */
  let unlockT = 0;
  /** > 0 nach dem Versuch, eine gesperrte Arena zu starten */
  let denyT = 0;
  // Segenswahl: markierte Zeile, Sperre gegen versehentliches Bestätigen, aufgelaufene Mausbewegung
  let pickSel = 0;
  let pickLock = 0;
  let pickAcc = 0;
  // Einstellungen: markierte Zeile und der Zustand, aus dem das Menü geöffnet wurde
  let setSel = 0;
  let setFrom: 'title' | 'paused' = 'title';
  /** Steuerungsart, deren Regler das Einstellungsmenü zeigt – beim Öffnen die, mit der man gerade spielt */
  let setDev = DEV_MOUSE;
  /** Seite des Einstellungsmenüs (Steuerung, Bild, Shader) – bleibt beim nächsten Öffnen dieselbe */
  let setPage = PAGE_CONTROLS;
  /** markierter Eintrag im Hauptmenü des Titels: 0 = Spiel starten, 1 = Einstellungen */
  let menuSel = 0;
  /** markierte Zeile der Pause: Weiterspielen, Einstellungen, Hauptmenü */
  let pauseSel = PAUSE_RESUME;

  const start = (): void => {
    if (!open[sel]) {
      denyT = 1;
      audio.denied();
      return;
    }
    load(sel);
    // jede Partie beginnt damit, dass man den Helm aufsetzt
    helm.reset();
    mode = 'playing';
    newBest = false;
    earned = -1;
    unlockT = 0;
    hadLock = input.locked;
    audio.playing = true;
    audio.intensity = 0;
    input.requestLock();
  };

  /** Wählt eine Arena (im Titel und nach dem Tod). */
  const select = (i: number): void => {
    i = (i + ARENAS.length) % ARENAS.length;
    if (i === sel) return;
    sel = i;
    denyT = 0;
    audio.click();
    if (open[sel]) store.set('arena', sel);
    // im Titel zeigt der Hintergrund sofort die gewählte Arena – eine gesperrte als Vorgeschmack
    if (mode === 'title') load(sel);
  };

  /** Wählt den Schwierigkeitsgrad (im Titel und nach dem Tod); er gilt ab der nächsten Partie. */
  const setDiff = (d: number): void => {
    d = (d + DIFFICULTIES.length) % DIFFICULTIES.length;
    if (d === dsel) return;
    dsel = d;
    audio.click();
    if (!bot) store.set('diff', dsel);
  };

  /** Wer lange genug überlebt, schaltet noch in der laufenden Partie die nächste Arena frei. */
  const checkUnlock = (): void => {
    const n = shown + 1;
    if (n >= ARENAS.length || open[n] || game.time < ARENAS[n].unlockMinutes * 60) return;
    open[n] = true;
    earned = n;
    unlockT = 6;
    audio.unlock();
    // der Autopilot spielt nur zur Probe – er schaltet nichts dauerhaft frei
    if (!bot) store.set('open.' + ARENAS[n].id, 1);
  };

  /** Merkt Bestwert und längste Zeit der Partie (je Arena und Schwierigkeitsgrad) und wählt eine frisch freigeschaltete Arena vor. */
  const record = (): void => {
    if (game.score > best[shown][played]) {
      best[shown][played] = game.score;
      newBest = true;
      store.set(keyOf('best', shown, played), game.score);
    }
    if (game.time > bestTime[shown][played]) {
      bestTime[shown][played] = Math.floor(game.time);
      if (!bot) store.set(keyOf('time', shown, played), bestTime[shown][played]);
    }
    if (earned >= 0) {
      sel = earned;
      if (!bot) store.set('arena', sel);
    }
  };

  /** Bricht die Partie ab (aus der Pause) bzw. verlässt das Ergebnis (nach dem Tod) und kehrt ins Hauptmenü zurück. */
  const toTitle = (): void => {
    // wer aus der Pause aufgibt, behält, was er bis dahin geschafft hat
    if (mode === 'paused') record();
    audio.click();
    audio.playing = false;
    audio.intensity = 0;
    audio.dread = false;
    audio.resume();
    mode = 'title';
    menuSel = MENU_START;
    denyT = 0;
    earned = -1;
    unlockT = 0;
    // frische Arena als Hintergrund der Kamerafahrt – ohne die Reste der letzten Partie
    load(sel);
    if (document.pointerLockElement) document.exitPointerLock();
  };

  const pause = (): void => {
    if (mode !== 'playing') return;
    mode = 'paused';
    pauseSel = PAUSE_RESUME;
    audio.suspend();
    if (document.pointerLockElement) document.exitPointerLock();
  };

  /** Öffnet das Einstellungsmenü aus dem Titel oder der Pause (aus dem Spiel heraus wird erst pausiert). */
  const openSettings = (): void => {
    if (mode === 'playing') pause();
    if (mode !== 'title' && mode !== 'paused') return;
    setFrom = mode;
    mode = 'settings';
    setSel = 0;
    setDev = input.touch ? DEV_TOUCH : input.pad ? DEV_PAD : DEV_MOUSE;
    audio.click();
    if (document.pointerLockElement) document.exitPointerLock();
  };
  const closeSettings = (): void => {
    mode = setFrom;
    audio.click();
  };
  /** Ändert die Einstellung in Zeile row: dir = -1/1 (bei Auto-Feuer und Helm-Visier schaltet jede Richtung um). */
  const changeSetting = (row: SetRow, dir: number): void => {
    if (row === 'page') {
      setPage = (setPage + dir + PAGES.length) % PAGES.length;
      audio.click();
    } else if (row === 'dev') {
      setDev = (setDev + dir + 3) % 3;
      audio.click();
    } else if (row in SLIDERS) {
      const id = row as SliderId;
      const was = sl[id];
      setSlider(id, sl[id] + dir * SLIDERS[id].step);
      if (sl[id] !== was) audio.click();
    } else if (row === 'auto') {
      autoFire = !autoFire;
      store.set('auto', autoFire ? 1 : 0);
      audio.click();
    } else if (row === 'visor') {
      visor = !visor;
      store.set('visier', visor ? 1 : 0);
      audio.click();
    } else if (row === 'detail') {
      detail = !detail;
      store.set('res', detail ? 2 : 1);
      audio.click();
    } else if (row === 'fps') {
      showFps = !showFps;
      store.set('fps', showFps ? 1 : 0);
      audio.click();
    } else if (row === 'crt') {
      crt = !crt;
      store.set('crt', crt ? 1 : 0);
      audio.click();
    } else if (row in fx) {
      const id = row as keyof typeof fx;
      fx[id] = !fx[id];
      store.set(id, fx[id] ? 1 : 0);
      audio.click();
    }
  };

  // Audio und Vollbild dürfen nur direkt aus einer Nutzergeste heraus starten
  input.onGesture = () => audio.init();
  // Klicks auf die Arena-Auswahl (oder auf eine gesperrte Arena) fangen die Maus nicht ein
  // ... ebenso der Knopf zu den Einstellungen und alles im Einstellungsmenü; im Titel fängt nur „Spiel starten“ die Maus ein
  input.keepCursor = (x, y) => {
    if (mode === 'settings' || settingsButtonHit(r.W, r.H, x, y, mode) || quitHit(r.W, r.H, x, y, mode)) return true;
    if (mode === 'title') return !(open[sel] && menuHit(r.W, r.H, x, y) === MENU_START);
    if (mode === 'dead') return !open[sel] || selectorHit(r.W, r.H, x, y, mode) !== 0 || diffHit(r.W, r.H, x, y, mode) !== 0;
    return false;
  };
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.repeat) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  });
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__neongruft = { audio, game: () => game, mode: () => mode, helm, r };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('blur', pause);

  /** Autopilot (?bot) – hält das Spiel für Tests und Screenshots am Laufen. */
  const botSkill = { turn: 6, noise: 0, cores: true, alt: true, dash: true };
  let botNoise = 0,
    botNoiseT = 0,
    botSwapT = 0;
  // Wegfeld des Bots zu seinem Ziel (um Glut und Fallgitter herum); gilt, solange Ziel, Arena und Gitter dieselben bleiben
  let botField: Int16Array | null = null,
    botGoal = '';
  const botDir = { x: 0, z: 0 };
  /** Richtung (Welt, normiert) zum Ziel – in Arenen mit Glut, Treppen oder Fallgittern und im verwinkelten Labor auf dem Fußweg dorthin. */
  const botPath = (g: Game, gx: number, gz: number): void => {
    const A = g.arena;
    if (!A.hasLava && !A.hasHeights && A.gates.length === 0 && g.lab.lasers.length === 0) {
      const l = Math.hypot(gx - g.x, gz - g.z) || 1;
      botDir.x = (gx - g.x) / l;
      botDir.z = (gz - g.z) / l;
      return;
    }
    const key = A.def.id + ':' + Math.floor(gx) + ':' + Math.floor(gz) + ':' + A.gateRev;
    if (!botField || botField.length !== A.w * A.h) {
      botField = new Int16Array(A.w * A.h);
      botGoal = '';
    }
    if (key !== botGoal) {
      A.fillField(botField, gx, gz, true);
      botGoal = key;
    }
    A.fieldDir(botField, g.x, g.z, botDir, true);
  };
  /** Der Bot läuft nicht freiwillig in die Glut: er probiert Ausweichrichtungen, sonst bleibt er stehen. */
  const botSafe = (g: Game, c: Controls): Controls => {
    const A = g.arena;
    // ... und wer vor der Flut im Trockenen steht, steigt nicht wieder zu ihr hinab
    const tide = (g.flood.dueIn > 0 || g.flood.up) && g.y >= FLOOD_TOP;
    // ... und wer vor der Gewitterfront unter Dach steht, tritt nicht hinaus ins Freie
    // ... und ebenso wenig in den Funkensturm der Hölle
    const front = (g.storm.left > 0 || (g.storm.dueIn > 0 && g.storm.dueIn < 2) || g.hell.left > 0 || (g.hell.dueIn > 0 && g.hell.dueIn < 2)) && !A.openSky(g.x, g.z);
    // ... und im Labor läuft er in keine Laserschranke, die brennt oder gleich zündet
    const lab = g.lab.lasers.length > 0;
    if (!A.hasLava && !tide && !front && !lab) return c;
    const fx = Math.cos(g.yaw + c.turn),
      fz = Math.sin(g.yaw + c.turn);
    const bad = (x: number, z: number): boolean =>
      A.inLava(x, z) || (tide && !A.isSolid(x, z) && A.groundAt(x, z) < FLOOD_TOP) || (front && A.openSky(x, z)) || (lab && g.lab.laserNear(x, z, 0.75));
    if (A.inLava(g.x, g.z) || (lab && g.lab.laserNear(g.x, g.z, 0.6))) {
      // nichts wie raus: zum nächsten festen Boden (bzw. aus dem Strahl)
      for (let d = 0.6; d < 4; d += 0.6) {
        for (let k = 0; k < 8; k++) {
          const dx = Math.cos((k * Math.PI) / 4),
            dz = Math.sin((k * Math.PI) / 4);
          const x = g.x + dx * d,
            z = g.z + dz * d;
          if (A.inLava(x, z) || A.isSolid(x, z) || (lab && g.lab.laserNear(x, z, 0.75))) continue;
          return { ...c, mx: -dx * fz + dz * fx, mz: dx * fx + dz * fz };
        }
      }
      return c;
    }
    const into = (mx: number, mz: number): boolean => {
      const l = Math.hypot(mx, mz) || 1;
      const wx = (fx * mz - fz * mx) / l,
        wz = (fz * mz + fx * mx) / l;
      return bad(g.x + wx * 0.45, g.z + wz * 0.45) || bad(g.x + wx * 0.9, g.z + wz * 0.9);
    };
    if (!into(c.mx, c.mz)) return c;
    for (const [mx, mz] of [
      [-c.mx, c.mz],
      [c.mx, 0],
      [-c.mx, 0],
      [0, c.mz],
      [c.mx, -c.mz],
    ]) {
      if ((mx !== 0 || mz !== 0) && !into(mx, mz)) return { ...c, mx, mz };
    }
    return { ...c, mx: 0, mz: 0 };
  };
  /** Der Bot springt nur, wo er auch landen kann: nicht vor die Wand und nicht in die Glut. */
  const botDash = (g: Game, c: Controls): Controls => {
    if (!c.dash) return c;
    const A = g.arena;
    // Richtung wie im Spiel: Laufrichtung, ohne Eingabe nach vorn
    const fx = Math.cos(g.yaw + c.turn),
      fz = Math.sin(g.yaw + c.turn);
    const ml = Math.hypot(c.mx, c.mz);
    const wx = ml > 0.3 ? (fx * c.mz - fz * c.mx) / ml : fx,
      wz = ml > 0.3 ? (fz * c.mz + fx * c.mx) / ml : fz;
    for (const d of [1.2, 2.3, 3.4]) if (A.isSolid(g.x + wx * d, g.z + wz * d)) return { ...c, dash: false };
    for (const d of [2.6, 3.3, 3.8]) if (A.inLava(g.x + wx * d, g.z + wz * d)) return { ...c, dash: false };
    // ... und nicht mitten in einer Laserschranke (hindurch schon: der Sprung trägt)
    if (g.lab.lasers.length) for (const d of [2.9, 3.3, 3.7]) if (g.lab.laserNear(g.x + wx * d, g.z + wz * d, 0.65)) return { ...c, dash: false };
    // ... und nicht aus dem Trockenen in die Flut
    if ((g.flood.dueIn > 0 || g.flood.up) && g.y >= FLOOD_TOP) for (const d of [1.5, 2.6, 3.8]) if (A.groundAt(g.x + wx * d, g.z + wz * d) < FLOOD_TOP) return { ...c, dash: false };
    // ... und nicht aus dem Schutz des Dachs hinaus in die Gewitterfront
    if ((g.storm.left > 0 || g.hell.left > 0) && !A.openSky(g.x, g.z)) for (const d of [1.5, 2.6, 3.8]) if (A.openSky(g.x + wx * d, g.z + wz * d)) return { ...c, dash: false };
    // ... und nicht gegen eine Kante, an der er hängen bliebe
    if (A.hasHeights) for (const d of [0.8, 1.6, 2.4, 3.2]) if (A.groundAt(g.x + wx * d, g.z + wz * d) > g.y + 0.55) return { ...c, dash: false };
    return c;
  };
  const botControls = (g: Game, dt: number): Controls => {
    botNoiseT -= dt;
    if (botNoiseT <= 0) {
      botNoiseT = 0.35;
      botNoise = (Math.random() - 0.5) * 2 * botSkill.noise;
    }
    let target = null;
    let bd = 1e9;
    for (const e of g.enemies) {
      if (e.state === 4 || e.state === 0) continue;
      const d = Math.hypot(e.x - g.x, e.z - g.z);
      // einen Alb, der sich verbirgt, sieht auch der Bot erst aus der Nähe
      if (e.veil > 0.5 && d > 3.2) continue;
      // eine Blutschwinge steil über dem Kopf erreicht kein Schuss – über ein Mäuerchen hinweg dagegen schon
      const bat = e.type === 'bat';
      if (bat && g.bat.aloft(e, d)) continue;
      if (d < bd && g.arena.los(g.x, g.z, e.x, e.z, bat ? g.arena.wall : g.arena.shot)) {
        bd = d;
        target = e;
      }
    }
    // der Fürst geht vor, solange einem nichts Näheres auf den Leib rückt
    const lord = g.boss;
    if (lord && lord !== target && lord.state !== 4 && lord.state !== 0 && bd > 4.5 && g.arena.los(g.x, g.z, lord.x, lord.z, g.arena.shot)) {
      target = lord;
      bd = Math.min(bd, Math.hypot(lord.x - g.x, lord.z - g.z));
    }
    // Kerne (und den Segen am Altar) einsammeln, solange kein Monster direkt vor der Nase steht
    let gmx = 0,
      gmz = 0,
      seek = false;
    if (botSkill.cores && bd > 2.6) {
      for (const p of g.pickups) {
        if (p.kind !== 'core' && p.kind !== 'boon' && p.kind !== 'arm') continue;
        const goal = p.orbit ? g.arena.def.altar : p;
        botPath(g, goal.x, goal.z);
        const fx = Math.cos(g.yaw),
          fz = Math.sin(g.yaw);
        gmz = botDir.x * fx + botDir.z * fz;
        gmx = -botDir.x * fz + botDir.z * fx;
        seek = true;
      }
    }
    // Entladung, wenn es eng wird
    let near = 0,
      close = 0;
    for (const e of g.enemies) {
      if (e.state === 4) continue;
      const d = Math.hypot(e.x - g.x, e.z - g.z);
      if (d < 3.2) near++;
      // (eine Blutschwinge über dem Kopf steht einem nicht auf den Füßen)
      if (d < 2 && !(e.type === 'bat' && e.y - g.y > 0.9)) close++;
    }
    const alt = botSkill.alt && g.discharge.ready && (near >= 5 || (g.hp < 45 && close >= 2));
    // Sprung: aus dem Gedränge heraus – oder quer weg, wenn ein Geschoss gleich einschlägt
    let dash = botSkill.dash && g.dashCool <= 0 && (close >= 3 || (g.hp < 50 && close >= 1));
    let dodge = false;
    if (botSkill.dash && g.dashCool <= 0 && !dash) {
      for (const s of g.shots.list) {
        const dx = g.x - s.x,
          dz = g.z - s.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.9 && dx * s.vx + dz * s.vz > 0) dodge = true;
      }
      // der Haken des Schinders: quer weg, wenn er heranfliegt – und hängt man daran, reißt der Sprung die Kette
      for (const h of g.flayer.hooks) {
        const dx = g.x - h.x,
          dz = g.z - h.z;
        if (h.state === 0 && Math.hypot(dx, dz) < 2.6 && dx * h.vx + dz * h.vz > 0 && Math.abs(dx * h.vz - dz * h.vx) < 0.8) dodge = true;
      }
      if (g.flayer.hooked) dodge = true;
      // der Blick des Basilisken: im letzten Augenblick springen
      for (const e of g.enemies) {
        if (e.type !== 'basilisk' || e.state !== 2 || !e.struck) continue;
        if (e.t > e.def.windup * (e.mark === 'haste' || e.frenzy > 0 ? 0.75 : 1) - 0.2) dodge = true;
      }
      // eine Blutschwinge im Sturz: ist sie fast heran, zur Seite springen
      for (const e of g.enemies) {
        if (e.type !== 'bat' || e.state !== 5 || e.struck) continue;
        const dx = g.x - e.x,
          dz = g.z - e.z;
        if (Math.hypot(dx, dz) < 1.7 && dx * e.leapX + dz * e.leapZ > 0) dodge = true;
      }
    }
    if (dodge) dash = true;
    // ein Klageschrei, der heranjagt, wird abgeschossen – außer es steht einem etwas näher auf den Füßen
    let aim: { x: number; z: number } | null = target;
    let wd = Math.min(7, bd > 2.5 ? 1e9 : bd);
    for (const s of g.shots.list) {
      if (s.kind !== 7) continue;
      const d = Math.hypot(s.x - g.x, s.z - g.z);
      if (d < wd && g.arena.los(g.x, g.z, s.x, s.z, g.arena.shot)) {
        wd = d;
        aim = s;
      }
    }
    // ein Basilisk, dessen Blick schon auf einem liegt, geht vor: fällt er rechtzeitig, bricht der Blick
    if (bd > 2.5 && aim === target) {
      for (const e of g.enemies) {
        if (e.type !== 'basilisk' || e.state !== 2 || !e.struck) continue;
        aim = e;
        break;
      }
    }
    // eine Blutschwinge, die schreit oder schon herabstößt, geht ebenfalls vor: wer sie abfängt, den beißt sie nicht
    if (bd > 2.5 && aim === target) {
      let sd = 1e9;
      for (const e of g.enemies) {
        if (e.type !== 'bat' || (e.state !== 2 && (e.state !== 5 || e.struck))) continue;
        const d = Math.hypot(e.x - g.x, e.z - g.z);
        if (d >= sd || g.bat.aloft(e, d) || !g.arena.los(g.x, g.z, e.x, e.z, g.arena.wall)) continue;
        sd = d;
        aim = e;
      }
    }
    // Glutsäulen: runter vom Mal, bevor es ausbricht – zu Fuß, im Notfall mit einem Sprung
    let flee = false,
      fmx = 0,
      fmz = 0;
    for (const o of g.lord.omens) {
      if (o.t >= o.at) continue;
      const dx = g.x - o.x,
        dz = g.z - o.z;
      const d = Math.hypot(dx, dz) || 0.01;
      if (d > o.r + 0.55) continue;
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      fmz = (dx / d) * fx + (dz / d) * fz;
      fmx = -(dx / d) * fz + (dz / d) * fx;
      flee = true;
      if (botSkill.dash && g.dashCool <= 0 && o.at - o.t < 0.3) dash = true;
    }
    // Blitze: runter vom Mal, bevor es einschlägt – und raus aus der Lache, in die einer fährt
    for (const b of g.storm.bolts) {
      if (b.t >= b.at || b.rod) continue;
      const dx = g.x - b.x,
        dz = g.z - b.z;
      const d = Math.hypot(dx, dz) || 0.01;
      const wet = b.pool.length > 0 && g.arena.inWater(g.x, g.z) && b.pool.includes(Math.floor(g.z) * g.arena.w + Math.floor(g.x));
      if (d > BOLT_R + 0.6 && !wet) continue;
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      fmz = (dx / d) * fx + (dz / d) * fz;
      fmx = -(dx / d) * fz + (dz / d) * fx;
      flee = true;
      if (botSkill.dash && g.dashCool <= 0 && b.at - b.t < 0.3) dash = true;
    }
    // Galle der Unken: weg von dort, wo sie gleich aufschlägt, und heraus aus ihren Pfützen
    const away = (x: number, z: number, r: number): boolean => {
      const dx = g.x - x,
        dz = g.z - z;
      const d = Math.hypot(dx, dz) || 0.01;
      if (d > r) return false;
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      fmz = (dx / d) * fx + (dz / d) * fz;
      fmx = -(dx / d) * fz + (dz / d) * fx;
      flee = true;
      return true;
    };
    for (const p of g.toad.puddles) away(p.x, p.z, p.r + 0.35);
    // Glutbrocken: runter vom Mal, bevor er einschlägt – und heraus aus den Brandherden, die er hinterlässt
    for (const b of g.hell.blazes) if (b.t < b.life - 0.6 && Math.abs(g.y - b.y) < 1) away(b.x, b.z, b.r + 0.4);
    for (const m of g.hell.meteors) if (m.t < m.at && Math.abs(g.y - m.y) < 1.3 && away(m.x, m.z, METEOR_R + 0.6) && botSkill.dash && g.dashCool <= 0 && m.at - m.t < 0.3) dash = true;
    for (const s of g.toad.globs) if (away(s.tx, s.tz, 1.6) && botSkill.dash && g.dashCool <= 0 && s.T - s.t < 0.25) dash = true;
    // Schneidstrahl des Maschinenfürsten: kurz bevor ein Arm über einen hinwegstreicht, ihm entgegen hindurchspringen
    const cut = g.lab.cutter,
      cl = g.boss;
    if (cut && cl && cut.t >= cut.warn - 0.1) {
      const bx = g.x - cl.x,
        bz = g.z - cl.z;
      const bl = Math.hypot(bx, bz) || 0.01;
      const turnDir = Math.sign(cut.w);
      for (let i = 0; i < cut.arms; i++) {
        if (bl < 0.9 || bl > cut.reach[i] + 0.5) continue;
        // so weit (rad) muss der Arm noch drehen, bis er einen trifft; er ist so breit wie `wide`
        const gap = angDiff(Math.atan2(bz, bx), cut.a + (i / cut.arms) * 6.283) * turnDir;
        const wide = 0.5 / bl;
        if (gap < -wide || gap > Math.abs(cut.w) * 0.2 + wide) continue;
        const tx = (bz / bl) * turnDir,
          tz = (-bx / bl) * turnDir;
        const fx = Math.cos(g.yaw),
          fz = Math.sin(g.yaw);
        fmz = tx * fx + tz * fz;
        fmx = -tx * fz + tz * fx;
        flee = true;
        if (botSkill.dash && g.dashCool <= 0) dash = true;
      }
    }
    // die Flut: hinauf auf die nächste trockene Stelle, solange sie sich ankündigt oder steht
    if ((g.flood.dueIn > 0 || g.flood.up) && g.y < FLOOD_TOP + 0.03) {
      const dry = g.arena.nearestAbove(g.x, g.z, FLOOD_TOP + 0.03);
      if (dry) {
        botPath(g, dry.x, dry.z);
        const fx = Math.cos(g.yaw),
          fz = Math.sin(g.yaw);
        fmz = botDir.x * fx + botDir.z * fz;
        fmx = -botDir.x * fz + botDir.z * fx;
        flee = true;
        dash = false;
      }
    }
    // die Gewitterfront: unter das nächste Dach, kurz bevor sie losbricht und solange sie tobt –
    // und genauso vor dem Funkensturm der Hölle (dort auch, solange man noch brennt)
    if ((g.storm.left > 0 || (g.storm.dueIn > 0 && g.storm.dueIn < 3.2) || g.hell.left > 0 || (g.hell.dueIn > 0 && g.hell.dueIn < 3.6) || g.hell.ablaze) && g.exposed) {
      const roof = g.arena.nearestRoof(g.x, g.z);
      if (roof) {
        botPath(g, roof.x, roof.z);
        const fx = Math.cos(g.yaw),
          fz = Math.sin(g.yaw);
        fmz = botDir.x * fx + botDir.z * fz;
        fmx = -botDir.x * fz + botDir.z * fx;
        flee = true;
      }
    }
    if (!aim) return botDash(g, botSafe(g, { mx: flee ? fmx : seek ? gmx : 0, mz: flee ? fmz : seek ? gmz : 0.6, turn: 1.8 * dt, fire: false, alt, dash }));
    const diff = angDiff(Math.atan2(aim.z - g.z, aim.x - g.x) + botNoise, g.yaw);
    const side = Math.sin(g.time * 0.6) > 0 ? 1 : -1;
    // mit der Kettensäge geht es hinein statt auf Abstand, mit der Flinte nah heran
    const arm = g.arms.armed;
    // die Säge nur, wenn etwas nah ist und noch Leben da ist – sonst wieder die MG
    botSwapT -= dt;
    let swap = false;
    if (g.arms.kind === 'chainsaw' && g.arms.ammo > 0 && botSwapT <= 0 && g.arms.out !== (g.arms.out ? bd < 5.5 && g.hp > 30 : bd < 3.2 && g.hp > 45)) {
      swap = true;
      botSwapT = 0.8;
    }
    if (arm === 'chainsaw' && !flee) {
      return botDash(g, botSafe(g, { mx: dodge ? side : 0, mz: bd > 1.2 ? 1 : 0.2, turn: clamp(diff, -botSkill.turn * dt, botSkill.turn * dt), fire: bd < 2.6 && Math.abs(diff) < 0.7, alt, dash: dodge, swap }));
    }
    const nearT = arm === 'shotgun' ? 3.5 : arm === 'rocket' || arm === 'launcher' ? 5 : 4,
      farT = arm === 'shotgun' ? 7 : 9;
    return botDash(
      g,
      botSafe(g, {
        mx: flee ? fmx : dodge ? side : seek ? gmx : side,
        mz: flee ? fmz : dodge ? 0 : seek ? gmz : bd < nearT ? -1 : bd > farT ? 0.7 : 0,
        turn: clamp(diff, -botSkill.turn * dt, botSkill.turn * dt),
        fire: Math.abs(diff) < 0.1 + botSkill.noise * 1.5,
        alt,
        dash,
        swap,
      }),
    );
  };
  /**
   * Fluchtprobe (?sim&flucht=300): der Bot hört auf zu schießen und rennt zu einer fernen Stelle –
   * so lässt sich messen, ob Davonlaufen Luft verschafft.
   */
  let fleeGoal: { x: number; z: number } | null = null;
  const botFlee = (g: Game, dt: number): Controls => {
    if (!fleeGoal || Math.hypot(fleeGoal.x - g.x, fleeGoal.z - g.z) < 2) {
      // unter ein paar fernen Stellen die, um die am wenigsten Brut steht
      let best = 1e9;
      for (let k = 0; k < 12; k++) {
        const c = g.arena.randomOpen(g.x, g.z, 16, 34, 60);
        let n = 0;
        for (const e of g.enemies) if (Math.hypot(e.x - c.x, e.z - c.z) < 9) n++;
        for (const e of g.enemies) if (Math.hypot(e.x - (g.x + c.x) / 2, e.z - (g.z + c.z) / 2) < 6) n++;
        if (n < best) {
          best = n;
          fleeGoal = c;
        }
      }
    }
    const A = g.arena;
    if (!botField || botField.length !== A.w * A.h) botField = new Int16Array(A.w * A.h);
    A.fillField(botField, fleeGoal!.x, fleeGoal!.z, true);
    botGoal = '';
    A.fieldDir(botField, g.x, g.z, botDir, true);
    const diff = angDiff(Math.atan2(botDir.z, botDir.x), g.yaw);
    return botDash(g, botSafe(g, { mx: 0, mz: Math.abs(diff) < 1.2 ? 1 : 0.3, turn: clamp(diff, -6 * dt, 6 * dt), fire: false, alt: false, dash: g.dashCool <= 0 && Math.abs(diff) < 0.4 }));
  };

  /** Der Bot nimmt irgendeinen der angebotenen Segen. */
  const botPick = (g: Game): void => {
    if (g.choice) g.takePerk(g.choice[Math.floor(Math.random() * g.choice.length)]);
  };

  const humanControls = (dt: number): Controls => {
    let mx = 0,
      mz = 0;
    if (input.down('KeyW', 'ArrowUp')) mz += 1;
    if (input.down('KeyS', 'ArrowDown')) mz -= 1;
    if (input.down('KeyD')) mx += 1;
    if (input.down('KeyA')) mx -= 1;
    mx += input.stickX + input.padX;
    mz -= input.stickY + input.padY;
    let turn = input.lookDX * 0.0022 * sl.sens + input.touchDX * 0.00528 * sl.touchLook + input.padLook * 3.6 * sl.padLook * dt;
    if (input.down('ArrowRight', 'KeyE')) turn += 2.8 * dt;
    if (input.down('ArrowLeft', 'KeyQ')) turn -= 2.8 * dt;
    return {
      mx: clamp(mx, -1, 1),
      mz: clamp(mz, -1, 1),
      turn,
      fire: input.mouseFire || input.touchFire || input.padFire || input.down('KeyJ', 'Enter'),
      auto: autoFire,
      alt: input.altPressed || input.pressed.has('Space') || input.pressed.has('KeyK'),
      dash: input.dashPressed || input.pressed.has('ShiftLeft') || input.pressed.has('ShiftRight') || input.pressed.has('KeyL'),
      swap: input.swapPressed || input.pressed.has('Tab') || input.pressed.has('KeyR') || input.pressed.has('KeyX'),
    };
  };

  const IDLE: Controls = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };

  /** Zum Testen: ?perk=vamp,ward gibt der Partie diese Segen gleich mit. */
  const testPerks = (g: Game): void => {
    for (const id of (params.get('perk') ?? '').split(',')) if (id in PERKS) g.takePerk(id as PerkId);
  };
  /** Zum Testen: ?kern=saw – es gibt nur noch diesen Kern (null: alle im Wechsel). */
  const testCore = ((k) => (k in CORES ? (k as CoreKind) : null))(params.get('kern') ?? '');
  // ?waffe=rocket: diese Sonderwaffe liegt gleich in der Hand, und es kommt keine andere; ?waffe=aus: gar keine
  const testArm = ((k) => (k in WEAPONS ? (k as WeaponKind) : null))(params.get('waffe') ?? '');
  const noArms = params.get('waffe') === 'aus';
  const armTest = (g: Game, give: boolean): void => {
    g.arms.none = noArms;
    g.arms.only = testArm;
    if (testArm && give) g.arms.take(testArm);
  };
  /** Zum Testen: ?nur=toad lässt nur diese Art nachkommen, ?ohne=wraith,slime lässt diese Arten weg. */
  const testBrood = (g: Game): void => {
    const only = params.get('nur') ?? '';
    if (only in ENEMIES && only !== 'lord') g.director.only = only as EType;
    for (const id of (params.get('ohne') ?? '').split(',')) if (id in ENEMIES) g.director.banned.add(id as EType);
  };
  /**
   * Zum Testen: ?mut=dark stellt die laufende Welle unter diesen Mutator, ?elite zeichnet alle Monster,
   * ?dieb schickt sofort einen Langfinger, ?rotte=wache eine Rotte (ohne Namen: irgendeine).
   */
  const testWave = (g: Game): void => {
    const mut = params.get('mut') ?? '';
    if (mut in MUTATORS) g.director.setMutator(mut as MutId);
    testBrood(g);
    if (params.has('dieb')) g.thief.appear();
    const rotte = params.get('rotte');
    if (rotte !== null) g.squads.send(rotte in SQUADS ? rotte : undefined);
    const mark = params.get('elite');
    if (mark !== null) for (const e of g.enemies) g.brood.brand(e, mark in MARKS ? (mark as Mark) : undefined);
    // &front: die Gewitterfront der Sturmfeste zieht gleich auf (&front=N: sie tobt N Sekunden)
    if (params.has('front') && g.arena.hasStorm) g.storm.start(2.5, Number(params.get('front')) || 12);
    // &whiteout: über der Frostwarte bricht gleich das Schneetreiben los (&whiteout=N: es tobt N Sekunden)
    if (params.has('whiteout') && g.arena.hasSnow) g.snow.start(Number(params.get('whiteout')) || 12);
    // &funkensturm: über der Hölle bricht gleich der Funkensturm los (&funkensturm=N: er tobt N Sekunden)
    if (params.has('funkensturm') && g.arena.hasEmbers) g.hell.start(2.5, Number(params.get('funkensturm')) || 12);
    // &siegel=auf: alle Eissiegel der Frostwarte sind schon gebrochen
    if (params.get('siegel') === 'auf') g.seals.openAll();
    // &alarm: im Tech-Labor heult gleich der Alarm, dann ist abgeriegelt (&alarm=N: N Sekunden lang)
    if (params.has('alarm')) g.lab.startLockdown(2.5, Number(params.get('alarm')) || 12);
    // &strahl: der Maschinenfürst (so einer da ist) zündet den Schneidstrahl – &strahl=heiss: er brennt schon
    if (params.has('strahl')) g.lab.castSweep(params.get('strahl') === 'heiss');
    // &nebel: in der Nebelklamm kündigt sich gleich die Nebelflut an (&nebel=N: sie steht N Sekunden)
    if (params.has('nebel')) g.mist.start(2.5, Number(params.get('nebel')) || 15);
  };

  // Für die Balance: ?sim=N spielt N Partien im Zeitraffer und meldet die Ergebnisse
  if (params.has('sim')) {
    botSkill.turn = Number(params.get('turn') ?? 3.5);
    botSkill.noise = Number(params.get('noise') ?? 0.07);
    botSkill.cores = params.get('cores') !== '0';
    botSkill.alt = params.get('alt') !== '0';
    botSkill.dash = params.get('dash') !== '0';
    const runs = Number(params.get('sim') || 5);
    // so lange (s) darf eine Partie höchstens dauern
    const simMax = Number(params.get('simmax') || 900);
    const out: string[] = [];
    for (let k = 0; k < runs; k++) {
      game = new Game(ARENAS[sel], audio, DIFFICULTIES[dsel]);
      testPerks(game);
      testBrood(game);
      game.onlyCore = testCore;
      armTest(game, false);
      const lv = [0, 0, 0, 0, 0, 0, 0];
      const marks: string[] = [];
      // Gedränge: wie viele Monster stehen im Umkreis von 7 Schritt (zweimal je Sekunde gemessen)
      const crowd: number[] = [];
      const aliveLog: number[] = [];
      // Fluchtprobe: ab dieser Sekunde rennt der Bot zwölf Sekunden lang davon; jede Sekunde wird gezählt,
      // was ihm noch im Umkreis von 7 und 12 Schritt folgt
      const fleeAt = Number(params.get('flucht') || 0);
      const fleeLog: string[] = [];
      fleeGoal = null;
      // Verlauf (&verlauf): je Minute eingesteckter Schaden, Kills, mittlere Rausch-Stufe, der Anteil
      // der Zeit ohne Kill seit über 2,5 s (Leerlauf), Heilung, Zahl der Treffer und der schwerste Treffer –
      // daran sieht man, ob es schwerer wird und ob der Fluss hält. Dazu das Ende: Leben drei Sekunden
      // vor dem Tod, der schwerste Treffer in dieser Zeit und wie viele Monster zuletzt auf vier Schritt standen.
      const trace = params.has('verlauf');
      // (&verlauf=10: Abschnitte von zehn Sekunden statt einer Minute)
      const span = Math.max(1, Number(params.get('verlauf')) || 60) * 60;
      let bossSum = 0,
        costSum = 0;
      const course: string[] = [];
      let hpWas = game.hp,
        hurtSum = 0,
        killsWas = 0,
        lvSum = 0,
        idle = 0,
        healSum = 0,
        hits = 0,
        worst = 0;
      const last: number[] = [];
      const lastHit: number[] = [];
      // Takt: mittleres Gedränge (7 Schritt) je Sechstel der Welle, getrennt für die ersten und die späteren
      // acht Minuten – zeigt, ob Ansturm und Ebbe im Spiel ankommen
      // ... und was den Nachschub aufhält (Anteile je Minute, siehe director.hold), dazu die mittlere Zahl Lebender
      // ... und der Fluss im Kampf gegen den Fürsten gegenüber dem übrigen Spiel (ab Minute 1,5):
      // Bilder, Kills, Summe der Rausch-Stufen, Bilder im Leerlauf, Summe der Lebenden – je [ohne, mit Fürst]
      const duel = [new Float64Array(5), new Float64Array(5)];
      let duelKills = 0;
      const why = new Float64Array(9);
      let heads = 0;
      const stall: string[] = [];
      const beat = [new Float64Array(6), new Float64Array(6)];
      const beatN = [new Float64Array(6), new Float64Array(6)];
      let steps = 0;
      while (!game.dead && game.time < simMax) {
        const fleeing = fleeAt > 0 && game.time >= fleeAt && game.time < fleeAt + 12;
        game.update(1 / 60, fleeing ? botFlee(game, 1 / 60) : botControls(game, 1 / 60));
        if (fleeAt > 0 && game.time >= fleeAt - 1 && game.time < fleeAt + 22 && steps % 60 === 0) {
          let n7 = 0,
            n12 = 0;
          for (const e of game.enemies) {
            if (e.state === 4) continue;
            const d = Math.hypot(e.x - game.x, e.z - game.z);
            if (d < 7) n7++;
            if (d < 12) n12++;
          }
          fleeLog.push(`${n7}/${n12}/${game.alive}`);
        }
        botPick(game);
        lv[game.level]++;
        if (trace) {
          const d = hpWas - game.hp;
          if (d > 0.5) {
            hurtSum += d;
            hits++;
            worst = Math.max(worst, d);
          } else if (d < 0) healSum -= d;
          last.push(hpWas);
          lastHit.push(Math.max(0, d));
          if (last.length > 180) {
            last.shift();
            lastHit.shift();
          }
          hpWas = game.hp;
          lvSum += game.level;
          why[game.director.hold]++;
          if (game.boss) bossSum++;
          for (const e of game.enemies) if (e.state !== 4) costSum += e.def.cost;
          if (game.time > 90) {
            const dd = duel[game.boss ? 1 : 0];
            dd[0]++;
            dd[1] += game.kills - duelKills;
            dd[2] += game.level;
            if (game.sinceKill > 2.5) dd[3]++;
            dd[4] += game.alive;
          }
          duelKills = game.kills;
          heads += game.alive;
          if (game.sinceKill > 2.5) idle++;
          if ((steps + 1) % span === 0) {
            course.push(`${Math.round(hurtSum)}/${game.kills - killsWas}/${(lvSum / span).toFixed(1)}/${Math.round((idle / span) * 100)}/${Math.round(healSum)}/${hits}/${Math.round(worst)}`);
            stall.push(Array.from(why, (v) => Math.round((v / span) * 100)).join('.') + '.' + (heads / span).toFixed(1) + ':' + Math.round((bossSum / span) * 100) + ':' + (costSum / Math.max(1, heads)).toFixed(2));
            bossSum = costSum = 0;
            why.fill(0);
            hurtSum = lvSum = idle = healSum = hits = worst = heads = 0;
            killsWas = game.kills;
          }
        }
        if (++steps % 30 === 0) {
          let n = 0;
          for (const e of game.enemies) if (e.state !== 4 && Math.hypot(e.x - game.x, e.z - game.z) < 7) n++;
          crowd.push(n);
          aliveLog.push(game.alive);
          if (trace) {
            const part = game.time < 480 ? 0 : 1;
            const bin = Math.min(5, Math.floor(((game.time % 24) / 24) * 6));
            beat[part][bin] += n;
            beatN[part][bin]++;
          }
        }
        if (steps % 1800 === 0) marks.push(`${Math.round(game.time)}s:hp${Math.round(game.hp)}/n${game.alive}/x${game.level}`);
      }
      // je Fünf-Minuten-Abschnitt: Mittel^95-Perzentil des Gedränges und die mittlere Zahl Lebender
      const mean = (v: number[]): number => v.reduce((x, y) => x + y, 0) / Math.max(1, v.length);
      const blocks: string[] = [];
      for (let b0 = 0; b0 < crowd.length; b0 += 600) {
        const part = crowd.slice(b0, b0 + 600);
        const sorted = [...part].sort((x, y) => x - y);
        blocks.push(`${mean(part).toFixed(1)}^${sorted[Math.floor(sorted.length * 0.95)]}/${mean(aliveLog.slice(b0, b0 + 600)).toFixed(0)}`);
      }
      const press = blocks.join(' ');
      const tot = lv.reduce((a, b) => a + b, 0);
      out.push(
        `run ${k}: t=${game.time.toFixed(0)}s kills=${game.kills} score=${game.score} wave=${game.wave} gedränge=[${press}] zurück=${game.brood.recalls}${fleeLog.length ? ' flucht=' + fleeLog.join(' ') : ''}${trace ? ` takt=${beat.map((b, i) => Array.from(b, (v, j) => (v / Math.max(1, beatN[i][j])).toFixed(1)).join('/')).join(' ')}` + ' fürstkampf=' + duel.map((d) => `${(d[0] / 60).toFixed(0)}s:${((d[1] / Math.max(1, d[0])) * 3600).toFixed(0)}:${(d[2] / Math.max(1, d[0])).toFixed(1)}:${((d[3] / Math.max(1, d[0])) * 100).toFixed(0)}:${(d[4] / Math.max(1, d[0])).toFixed(1)}`).join('|') + ' halt=' + stall.join(' ') + ' verlauf=' + course.join(' ') + (game.dead ? ` ende=${Math.round(last[0] ?? 0)}/${Math.round(Math.max(0, ...lastHit))}/${game.enemies.filter((e) => e.state !== 4 && Math.hypot(e.x - game.x, e.z - game.z) < 4).length}/${game.maxHp}` : '') : ''} cores=${game.corePicks} kerne=${CORE_KINDS.map((c) => c + ':' + (game.coreLog[c] ?? 0)).join(',')} waffen=${WEAPON_KINDS.map((c) => c + ':' + (game.arms.log[c] ?? 0)).join(',')} entl=${game.discharge.count} nova=${game.discharge.novas} sprung=${game.dashes} glut=${game.scorches} fürst=${game.lord.kills} altar=${game.boons} kraft=${game.powerPicks} licht=${game.lifePicks}/${game.revives} segen=${game.perkList.map((id) => id + (game.perks[id] > 1 ? game.perks[id] : '')).join('+') || '-'} multi=${game.bestMulti} male=${game.eliteKills} dieb=${game.thief.kills}/${game.thief.seen} galle=${game.toad.burns} eigentor=${game.brood.ownGoals} blitz=${game.storm.kills}/${game.storm.shocks} funken=${game.hell.storms}/${game.hell.ignitions} brocken=${game.hell.meteorKills}/${game.hell.meteorHits} brand=${game.hell.fireBurns} laser=${game.lab.laserKills}/${game.lab.laserHits} tanks=${game.lab.tankBursts}/${game.lab.tankKills} alarm=${game.lab.lockdowns} strahl=${game.lab.beamKills}/${game.lab.beamHits} nebel=${game.mist.tides} lampe=${game.torch.uses} türen=${game.doors.opens} siegel=${game.seals.log.map((t) => t.toFixed(0)).join('/') || '-'} rotten=${game.squads.sent}/${game.squads.routs} grauen=${game.foot.risen}/${game.shots.wailsShot}/${game.flayer.hits}/${game.basilisk.broken} feuer=${game.pyro.thrown}/${game.pyro.hits}/${game.pyro.kills} sturz=${game.bat.dives}/${game.bat.bites}/${game.bat.shotDown} schaden=${Object.entries(game.hurtLog).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + Math.round(v)).join(',') || '-'} brut=${Object.entries(game.brood.spawnLog).map(([k, v]) => k + ':' + v).join(',') || '-'} mut=${game.director.mutLog.join('+') || '-'} lv%=${lv
          .slice(1)
          .map((v) => Math.round((v / tot) * 100))
          .join('/')} | ${marks.join(' ')}`,
      );
    }
    console.log('SIM ' + ARENAS[sel].id + ' ' + DIFFICULTIES[dsel].id + '\n' + out.join('\n'));
    document.title = 'SIMDONE';
    game = new Game(ARENAS[sel], audio, DIFFICULTIES[dsel]);
  }

  // Für Tests: ?bot&t=45 spult 45 Spielsekunden vor
  if (bot) {
    start();
    testPerks(game);
    // ?boss: der Fürst erwacht sofort (danach lässt sich mit t=... in den Kampf vorspulen)
    if (params.has('boss')) game.director.heraldBoss();
    const ff = Number(params.get('t') ?? 0);
    for (let i = 0; i < ff * 60 && !game.dead; i++) {
      game.update(1 / 60, botControls(game, 1 / 60));
      botPick(game);
    }
    if (params.has('hurt')) game.hurt(20, game.x + 1, game.z);
    testWave(game);
    // ?kern=pull: dieser Kern ist geladen, und es kommt kein anderer mehr
    if (testCore) game.giveCore(testCore);
    armTest(game, true);
    // ?segen: zeigt die Segenswahl, ohne dass der Bot sie gleich trifft
    if (params.has('segen')) game.choice = ['vamp', 'thorn', 'phoenix'];
  }

  // Für Sichtprüfungen: ?zoo stellt je ein Monster vor den Spieler
  if (zoo) {
    start();
    const s = game.arena.def.start;
    // ?zoo=leer: nur die Arena, ohne Monster und Beute (ebenso ?zoo=brocken, siehe unten)
    if (params.get('zoo') === 'neu') {
      // ?zoo=neu: die neue Brut – Häscher, Schemen, Unke, Glöckner, die drei Gallerte und der Langfinger
      (['leaper', 'wraith', 'toad', 'ringer', 'slime', 'slimeM', 'slimeS', 'thief'] as const).forEach((t, i) => game.brood.spawn(t, s.x - 3.6 + i * 1.1 - (i > 4 ? 0.12 * (i - 4) : 0), s.z - 4.2 + (i > 4 ? 0.4 : 0)));
    } else if (params.get('zoo') === 'grauen') {
      // ?zoo=grauen: das Grauen – Wiedergänger (einer davon als Haufen Gebein), Alb, Basilisk, Klageweib und Schinder
      (['revenant', 'revenant', 'alb', 'basilisk', 'banshee', 'flayer'] as const).forEach((t, i) => game.brood.spawn(t, s.x - 3.6 + i * 1.45, s.z - 4.2));
    } else if (params.get('zoo') === 'wichte') {
      // ?zoo=wichte: ein Rudel Wichte und zwei Feuerteufel
      (['imp', 'imp', 'imp', 'imp', 'imp', 'pyro', 'pyro'] as const).forEach((t, i) => game.brood.spawn(t, s.x - 3.3 + (i > 4 ? 4.4 + (i - 5) * 1.5 : i * 0.85), s.z - (i > 4 ? 4.2 : 3.6)));
    } else if (params.get('zoo') === 'schwarm') {
      // ?zoo=schwarm: sechs Blutschwingen – drei im Flügelschlag, eine im Schrei, eine im Sturz, eine benommen
      for (let i = 0; i < 6; i++) game.brood.spawn('bat', s.x - 3.5 + i * 1.4, s.z - 4.4);
    } else if (params.get('zoo') === 'waffen') {
      // ?zoo=waffen: die fünf Sonderwaffen liegen nebeneinander bereit
      WEAPON_KINDS.forEach((k, i) => game.pickups.push({ x: s.x - 3.2 + i * 1.6, y: 0.45, z: s.z - 3.6, kind: 'arm', core: 'split', arm: k, t: i * 0.7, ttl: 1e9, orbit: false, homing: false }));
    } else if (params.get('zoo') !== 'leer' && params.get('zoo') !== 'brocken') {
      (['grunt', 'spitter', 'brute', 'bloater', 'skull'] as const).forEach((t, i) => game.brood.spawn(t, s.x - 3.4 + i * 1.7, s.z - 3.3 - (i === 2 ? 0.6 : 0)));
      game.drop('heart', s.x - 1, s.z - 1.5);
      game.drop('over', s.x + 1, s.z - 1.5);
      game.drop('ward', s.x - 2, s.z - 1.5);
      game.drop('life', s.x, s.z - 1.5);
      game.drop('frost', s.x + 2, s.z - 1.5);
      CORE_KINDS.forEach((k, i) => game.drop('core', s.x - 2.8 + i * 0.8, s.z - 2.4, k));
    }
    // ?zoo=lord: dazu der Fürst, ein Stück dahinter; ?zoo=male: jedes Monster trägt ein anderes Mal
    if (params.get('zoo') === 'lord') game.lord.appear();
    if (params.get('zoo') === 'male') game.enemies.forEach((e, i) => game.brood.brand(e, (['shield', 'haste', 'brood', 'hex'] as const)[i % 4]));
    // die neue Brut hält für das Bild still: zurück in die Reihe, nachdem sie erschienen ist
    const grauen = params.get('zoo') === 'grauen',
      schwarm = params.get('zoo') === 'schwarm';
    const row = params.get('zoo') === 'neu' || params.get('zoo') === 'wichte' || grauen || schwarm ? game.enemies.map((e) => ({ e, x: e.x, z: e.z })) : [];
    for (let i = 0; i < 60; i++) game.update(1 / 60, IDLE);
    for (const o of row) {
      o.e.x = o.x;
      o.e.z = o.z;
      o.e.state = 1;
      o.e.act = 0;
    }
    if (schwarm) {
      // fürs Bild: jede in ihrer Pose und in einer Höhe, in der man sie sieht
      row.forEach((o, i) => {
        const e = o.e;
        e.y = [1.5, 1.7, 1.5, 1.75, 0.95, 0.1][i] ?? 1.5;
        e.anim = (i % 3) / e.def.animRate + 0.01;
        e.vx = e.vz = e.vy = 0;
        e.t = 0.5;
        if (i === 3) e.state = 2;
        else if (i === 4) e.state = 5;
        else if (i === 5) {
          e.state = 3;
          e.struck = false;
        }
      });
    }
    if (grauen && row.length > 2) {
      // der zweite Wiedergänger liegt schon als Gebein da, und der Alb zeigt sich fürs Bild
      const heap = row[1].e;
      heap.state = 7;
      heap.t = 0.6;
      heap.lives = 0;
      heap.hp = 2;
      row[2].e.fuse = 30;
      row[2].e.veil = 0;
    }
    game.time = 0;
    // ?zoo=glut: Glutsäulen in vier Stadien, vom frischen Mal bis zur zusammenfallenden Säule
    if (params.get('zoo') === 'glut') [0.25, 0.9, 1.06, 1.3].forEach((k, i) => game.lord.omens.push({ x: s.x - 2.4 + i * 1.6, z: s.z - 2.2, r: 1.15, t: k, at: 1, dmg: 0 }));
    // ?zoo=blitz: die Male der Blitze in vier Stadien, vom ersten Knistern bis kurz vor dem Einschlag
    if (params.get('zoo') === 'blitz') [0.2, 0.5, 0.8, 0.97].forEach((k, i) => game.storm.bolts.push({ x: s.x - 4.2 + i * 2.8, z: s.z - 4.2, y: 0, t: k, at: 1, rod: null, pool: [], pts: null, seed: i * 7 }));
    // ?zoo=brocken: Glutbrocken der Hölle in vier Stadien – frisches Mal, glühendes Mal, im Sturz, Brandherd
    if (params.get('zoo') === 'brocken') {
      const A = game.arena;
      [0.2, 0.55, 0.8, 0.93].forEach((k, i) => {
        const x = s.x - 4.2 + i * 2.8,
          z = s.z - 6;
        game.hell.meteors.push({ x, z, y: A.surfaceAt(x, z), r: METEOR_R, t: k * 1.5, at: 1.5, dmg: 0, ox: -2.4, oz: -1.2, seed: i * 7 });
      });
      game.hell.blazes.push({ x: s.x - 2.6, y: A.surfaceAt(s.x - 2.6, s.z - 9.5), z: s.z - 9.5, r: 1, t: 0.6, life: 1e9, seed: 3 });
      game.hell.blazes.push({ x: s.x + 2.6, y: A.surfaceAt(s.x + 2.6, s.z - 9.5), z: s.z - 9.5, r: 1, t: 0.6, life: 1e9, seed: 11 });
    }
    testWave(game);
    if (testCore) game.giveCore(testCore);
    armTest(game, true);
    // der Zoo steht still: die Waffe ist gleich oben
    if (game.arms.kind) game.arms.up = 1;
  }

  const noHud = params.has('nohud');
  // Für Tests in der Konsole: ?debug legt die laufende Partie als window.game offen
  if (params.has('debug')) Object.defineProperty(window, 'game', { get: () => game });
  // Für Sichtprüfungen: &at=16,27,-90 stellt den Spieler an diese Stelle (x, z, Blickrichtung in Grad)
  const at = (params.get('at') ?? '').split(',').map(Number);
  if (at.length >= 2 && at.every(Number.isFinite)) {
    game.place(at[0], at[1], at.length > 2 ? (at[2] * Math.PI) / 180 : game.yaw);
    // ... und was dem Spieler folgt, kommt nach: die Lampe geht an, Türen fahren auf
    if (game.arena.hasDark || game.arena.doors.length > 0) for (let i = 0; i < 45; i++) game.update(1 / 60, IDLE);
  }
  // ... und &gitter=zu lässt alle Fallgitter herab (bis zum nächsten Wechsel)
  if (params.get('gitter') === 'zu') {
    for (const g of game.arena.gates) {
      game.arena.setGate(g, true);
      g.pos = 0;
    }
  }

  LORE.seen = bot ? 0 : store.get('brut', 0);
  LORE.more = bot ? 0 : store.get('lehren', 0);
  LORE.cores = bot ? 0 : store.get('kerne', 0);
  LORE.arms = bot ? 0 : store.get('waffen', 0);
  LORE.dread = bot ? 0 : store.get('grauen', 0);
  let loreSaved = LORE.seen,
    moreSaved = LORE.more,
    coresSaved = LORE.cores,
    armsSaved = LORE.arms,
    dreadSaved = LORE.dread;
  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    perf.on = showFps;
    perf.begin(now);
    const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
    last = now;
    clock += dt;
    unlockT = Math.max(0, unlockT - dt);
    denyT = Math.max(0, denyT - dt);
    if (LORE.seen !== loreSaved) {
      // die Ersthinweise auf neue Monster kommen nur die ersten paar Male (der Bot zählt nicht mit)
      loreSaved = LORE.seen;
      if (!bot) store.set('brut', loreSaved);
    }
    if (LORE.more !== moreSaved) {
      // ... sie füllen inzwischen zwei Zahlen
      moreSaved = LORE.more;
      if (!bot) store.set('lehren', moreSaved);
    }
    if (LORE.cores !== coresSaved) {
      // ebenso die Ersthinweise auf neue Kerne
      coresSaved = LORE.cores;
      if (!bot) store.set('kerne', coresSaved);
    }
    if (LORE.arms !== armsSaved) {
      armsSaved = LORE.arms;
      if (!bot) store.set('waffen', armsSaved);
    }
    if (LORE.dread !== dreadSaved) {
      // ... und die auf das Grauen
      dreadSaved = LORE.dread;
      if (!bot) store.set('grauen', dreadSaved);
    }
    input.swapZone = game.arms.kind !== null && game.arms.ammo > 0;
    r.resize();
    input.pollPad();

    // ---- globale Tasten
    if (input.pressed.has('KeyM')) audio.toggleMute();
    if (input.pressed.has('KeyC')) {
      crt = !crt;
      store.set('crt', crt ? 1 : 0);
    }
    if (input.pressed.has('KeyV')) changeSetting('visor', 1);
    for (const [codes, d] of [
      [['Equal', 'NumpadAdd', 'BracketRight'], 0.1],
      [['Minus', 'NumpadSubtract', 'BracketLeft', 'Slash'], -0.1],
    ] as [string[], number][]) {
      if (codes.some((c) => input.pressed.has(c))) setSlider('sens', sl.sens + d);
    }
    // Einstellungen: O (Gamepad: Y/Select) oder Klick auf den Knopf im Titel bzw. in der Pause
    const toSettings =
      !bot &&
      (((mode === 'title' || mode === 'paused' || mode === 'playing') && input.pressed.has('KeyO')) ||
        (input.clicked && input.clickFree && settingsButtonHit(r.W, r.H, input.clickX, input.clickY, mode)));

    const go = input.clicked || input.pressed.has('Enter') || input.pressed.has('Space');
    // Arena-Auswahl: Tasten oder Klick/Tap auf die Pfeile neben dem Namen.
    // Schwierigkeitsgrad: im Titel dieselben Tasten, solange seine Menüzeile markiert ist; nach dem
    // Tod hoch/runter; überall ein Klick/Tap auf seine Pfeile oder gleich die Ziffer der Stufe.
    let pick = 0,
      dpick = 0;
    if (mode === 'title' || mode === 'dead') {
      const side = input.pressed.has('ArrowLeft') || input.pressed.has('KeyA') ? -1 : input.pressed.has('ArrowRight') || input.pressed.has('KeyD') ? 1 : 0;
      if (mode === 'title' && menuSel === MENU_DIFF) dpick = side;
      else if (ARENAS.length > 1) pick = side;
      if (!pick && !dpick && input.clicked && input.clickFree) {
        if (ARENAS.length > 1) pick = selectorHit(r.W, r.H, input.clickX, input.clickY, mode);
        if (!pick) dpick = diffHit(r.W, r.H, input.clickX, input.clickY, mode);
      }
      if (mode === 'dead' && !pick && !dpick) {
        if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) dpick = 1;
        else if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) dpick = -1;
      }
      if (!pick && !dpick) {
        for (let d = 0; d < DIFFICULTIES.length; d++) if (input.pressed.has('Digit' + (d + 1)) || input.pressed.has('Numpad' + (d + 1))) dpick = d - dsel;
      }
    }

    // ---- Zustände
    switch (mode) {
      case 'title': {
        // Hauptmenü: hoch/runter (W/S, Steuerkreuz) oder der Mauszeiger markiert, Enter/Klick führt aus
        let step = 0;
        if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
        if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
        if (step) {
          menuSel = (menuSel + step + MENU_ITEMS) % MENU_ITEMS;
          audio.click();
        }
        if (input.ptrMoved && input.ptrX >= 0) {
          const h = menuHit(r.W, r.H, input.ptrX, input.ptrY);
          if (h >= 0) menuSel = h;
        }
        let act = -1;
        if (input.clicked && input.clickFree) {
          act = menuHit(r.W, r.H, input.clickX, input.clickY);
          if (act >= 0) menuSel = act;
        } else if (input.clicked || input.pressed.has('Enter') || input.pressed.has('Space')) act = menuSel;
        if (toSettings) openSettings();
        else if (pick) select(sel + pick);
        else if (dpick) setDiff(dsel + dpick);
        else if (act === MENU_START) {
          audio.init();
          audio.click();
          start();
        } else if (act === MENU_DIFF) setDiff(dsel + 1);
        else if (act === MENU_SETTINGS) openSettings();
        break;
      }

      case 'playing': {
        if (input.locked) hadLock = true;
        else if (hadLock && !bot && !zoo && !input.touch) {
          pause();
          break;
        } else if (input.clicked) input.requestLock();
        if (input.pressed.has('KeyP') || input.pressed.has('Escape')) {
          pause();
          break;
        }
        if (toSettings) {
          openSettings();
          break;
        }
        if (zoo) break;
        const hpWas = game.hp,
          disWas = game.discharge.count;
        game.update(dt, bot ? botControls(game, dt) : humanControls(dt));
        // das Gamepad meldet Treffer und Entladungen in der Hand
        if (game.discharge.count > disWas) input.rumble(1, 0.6, 260);
        else if (game.hp < hpWas) input.rumble(0.7, 0.4, 150);
        // unter dem Blutmond bleibt die Musik oben, auch wenn der Rausch gerade abgekühlt ist
        audio.dread = game.boss !== null;
        audio.intensity = Math.max(game.level - 1 + (game.overdrive > 0 ? 1 : 0), game.boss ? 3 : 0);
        checkUnlock();
        if (game.choice) {
          // der Fürst ist gefallen: das Spiel hält an, bis ein Segen gewählt ist
          mode = 'choice';
          pickSel = Math.min(1, game.choice.length - 1);
          pickLock = 0.6;
          pickAcc = 0;
          break;
        }
        if (game.dead) {
          mode = 'dead';
          audio.playing = false;
          // Bestwert und längste Zeit zählen je Arena und Schwierigkeitsgrad; die frisch freigeschaltete Arena ist gleich vorgewählt
          record();
        }
        break;
      }

      case 'paused': {
        // markieren: W/S bzw. Pfeiltasten (Steuerkreuz) oder der freie Mauszeiger – neben den Zeilen gilt Weiterspielen
        let step = 0;
        if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
        if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
        if (step) {
          pauseSel = (pauseSel + step + PAUSE_ROWS) % PAUSE_ROWS;
          audio.click();
        }
        if (input.ptrMoved && input.ptrX >= 0) pauseSel = Math.max(PAUSE_RESUME, pauseHit(r.W, r.H, input.ptrX, input.ptrY));
        // ausführen: Klick auf eine Zeile (ein Klick daneben spielt weiter), Enter/Leertaste/A auf der markierten, P/Start, Q
        let act = -1;
        if (input.clicked) act = input.clickFree ? Math.max(PAUSE_RESUME, pauseHit(r.W, r.H, input.clickX, input.clickY)) : PAUSE_RESUME;
        else if (input.pressed.has('Enter') || input.pressed.has('Space')) act = pauseSel;
        if (input.pressed.has('KeyP')) act = PAUSE_RESUME;
        if (input.pressed.has('KeyQ')) act = PAUSE_QUIT;
        if (toSettings || act === PAUSE_SETTINGS) openSettings();
        else if (act === PAUSE_QUIT) toTitle();
        else if (act === PAUSE_RESUME) {
          mode = 'playing';
          hadLock = false;
          audio.init();
          audio.resume();
          input.requestLock();
        }
        break;
      }

      case 'choice': {
        const opts = game.choice;
        if (!opts) {
          mode = 'playing';
          break;
        }
        pickLock = Math.max(0, pickLock - dt);
        // Markierung wandern lassen: W/S bzw. Pfeiltasten – oder die (eingefangene) Maus hoch und runter
        pickAcc += input.lookDY;
        let step = 0;
        if (Math.abs(pickAcc) > 34) {
          step = Math.sign(pickAcc);
          pickAcc = 0;
        }
        if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
        if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
        const moved = clamp(pickSel + step, 0, opts.length - 1);
        if (moved !== pickSel) {
          pickSel = moved;
          audio.click();
        }
        // wählen: Zifferntaste, Tap bzw. Klick auf die Zeile, oder die Markierung bestätigen
        let take = -1;
        if (pickLock <= 0) {
          for (let i = 0; i < opts.length; i++) if (input.pressed.has('Digit' + (i + 1)) || input.pressed.has('Numpad' + (i + 1))) take = i;
          if (input.clicked && input.clickFree) take = choiceHit(r.W, r.H, input.clickX, input.clickY, opts.length);
          else if (go) take = pickSel;
          if (bot && !params.has('segen')) take = Math.floor(Math.random() * opts.length);
        }
        if (take >= 0) {
          game.takePerk(opts[take]);
          mode = 'playing';
          hadLock = input.locked;
          input.requestLock();
        }
        break;
      }

      case 'settings': {
        // die Zeilen hängen von der Seite und der gewählten Steuerungsart ab; die erste ist die Reiterleiste
        const rows = settingRows(setPage, setDev);
        const last = rows.length - 1;
        setSel = Math.min(setSel, last);
        // markieren: W/S bzw. Pfeiltasten (Steuerkreuz) oder der freie Mauszeiger
        let step = 0;
        if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
        if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
        if (step) {
          setSel = (setSel + step + rows.length) % rows.length;
          audio.click();
        }
        if (input.ptrMoved && input.ptrX >= 0) {
          const h = settingsHit(r.W, r.H, input.ptrX, input.ptrY, rows);
          if (h.row >= 0) setSel = h.row;
        }
        // ändern: A/D bzw. links/rechts; Bestätigen schaltet um bzw. führt zurück (bei Reglern nichts)
        let dir = 0;
        if (input.pressed.has('ArrowLeft') || input.pressed.has('KeyA')) dir = -1;
        if (input.pressed.has('ArrowRight') || input.pressed.has('KeyD')) dir = 1;
        if (dir && setSel < last) changeSetting(rows[setSel], dir);
        const back = input.pressed.has('Escape') || input.pressed.has('KeyO') || input.pressed.has('KeyP') || input.altPressed;
        const confirm = (row: SetRow): void => {
          if (row === 'back') closeSettings();
          else if (!(row in SLIDERS)) changeSetting(row, 1);
        };
        if (input.clicked && input.clickFree) {
          const h = settingsHit(r.W, r.H, input.clickX, input.clickY, rows);
          if (h.row >= 0) {
            setSel = h.row;
            const row = rows[h.row];
            if (row === 'page') {
              if (h.tab >= 0 && h.tab !== setPage) {
                setPage = h.tab;
                audio.click();
              }
            } else if (h.bar >= 0 && row in SLIDERS) {
              const S = SLIDERS[row as SliderId];
              setSlider(row as SliderId, S.min + h.bar * (S.max - S.min));
              audio.click();
            } else if (h.dir) changeSetting(row, h.dir);
            else confirm(row);
          }
        } else if (back) closeSettings();
        else if (input.pressed.has('Enter') || input.pressed.has('Space')) confirm(rows[setSel]);
        break;
      }

      case 'dead':
        game.update(dt, IDLE);
        if (game.deadT > 1.1) {
          // zurück ins Hauptmenü: Q, B am Gamepad oder Klick auf die Zeile (Esc bleibt frei, um die Maus loszulassen)
          const quit =
            !bot && (input.pressed.has('KeyQ') || (input.pad && input.altPressed) || (input.clicked && input.clickFree && quitHit(r.W, r.H, input.clickX, input.clickY, mode)));
          if (quit) toTitle();
          else if (pick) select(sel + pick);
          else if (dpick) setDiff(dsel + dpick);
          else if (go || input.pressed.has('KeyR') || (bot && game.deadT > 4)) start();
        }
        break;
    }

    // ---- Zeichnen
    r.begin();
    let cam: Camera;
    if (mode === 'title' || (mode === 'settings' && setFrom === 'title')) {
      // Kamerafahrt um den Altar
      const a = clock * 0.12;
      const al = game.arena.def.altar;
      cam = { x: al.x + Math.cos(a) * 4.2, y: game.arena.baseAt(al.x, al.z) + EYE + 0.1, z: al.z + Math.sin(a) * 4.2, yaw: a + Math.PI + 0.35, roll: 0 };
    } else {
      cam = game.camera();
    }
    // im Titel steht die Arena in ihrem eigenen Licht, im Spiel färbt der Blutmond mit
    const inTitle = mode === 'title' || (mode === 'settings' && setFrom === 'title');
    const theme = inTitle ? game.arena.def.theme : game.theme();
    game.draw(r, cam, clock, theme);
    // Helm-Visier: im Titel (Kamerafahrt um den Altar) trägt niemand einen Helm. Rahmen und Glas werden
    // für das Bildformat gebaut, sobald man ihn zum ersten Mal braucht – und neu, wenn es sich ändert.
    const worn = visor && !inTitle;
    if (worn && helm.width !== r.W) {
      const art = buildVisor(r.W, r.H);
      r.setVisor(art);
      helm.fit(art);
    }
    // Detail, Sichtfeld und Bewegungsunschärfe aus den Einstellungen – für die Welt, das Visier und die Unschärfe
    r.setScale(detail ? 2 : 1);
    r.fovY = (sl.fov * Math.PI) / 180;
    helm.tanY = Math.tan(r.fovY / 2);
    helm.blurAmt = sl.blur;
    const live = mode === 'playing' || mode === 'dead';
    const seated = helm.update(dt, game, cam, worn, live);
    if (seated) audio.helm(seated > 0);
    if (helm.dirty) {
      r.setGlass(helm.glass);
      helm.dirty = false;
    }
    const helmOn = (worn || helm.seat > 0) && helm.width === r.W;
    // Ziel der laufenden Partie: die nächste Arena, solange sie noch gesperrt ist
    const next = shown + 1 < ARENAS.length && !open[shown + 1] ? ARENAS[shown + 1] : null;
    const ui: Ui = {
      mode,
      clock,
      best: best[shown][played],
      newBest,
      muted: audio.muted,
      crt,
      sliders: sl,
      flags: flags(),
      setPage,
      resMax: r.resMax,
      setDev,
      autoFire,
      visor,
      helm: helmOn,
      touch: input.touch,
      pad: input.pad,
      arenas: ARENAS.length,
      sel,
      selName: ARENAS[sel].name,
      selOpen: open[sel],
      selNeed: sel > 0 ? 'ÜBERLEBE ' + mmss(ARENAS[sel].unlockMinutes * 60) + ' ' + ARENAS[sel - 1].where : '',
      selBest: best[sel][dsel],
      selTime: bestTime[sel][dsel],
      diff: DIFFICULTIES[dsel],
      goal: next ? next.unlockMinutes * 60 : 0,
      goalName: next ? next.name : '',
      earned: earned >= 0 ? ARENAS[earned].name : '',
      unlockT,
      denyT,
      pick: pickSel,
      setSel,
      setFrom,
      menuSel,
      pauseSel,
      quitHover: mode === 'dead' && input.ptrX >= 0 && quitHit(r.W, r.H, input.ptrX, input.ptrY, mode),
      diffHover: mode === 'dead' && input.ptrX >= 0 && diffHit(r.W, r.H, input.ptrX, input.ptrY, mode) !== 0,
      selHover: mode === 'dead' && input.ptrX >= 0 && selectorHit(r.W, r.H, input.ptrX, input.ptrY, mode) !== 0,
    };
    // &nohud: nur die Welt, für Bilder
    if (!noHud) drawHud(r, game, ui);
    touchPad.update({
      playing: mode === 'playing' && !bot && !zoo && !noHud,
      dashReady: game.dashCool <= 0 && game.dashT <= 0,
      dashK: 1 - game.dashCool / game.dashWait,
      altReady: game.discharge.ready,
    });

    // auf Rahmen und Glas fällt das Licht, in dem man steht
    const helmTint = (): RGB => {
      r.lights.sample(cam.x, cam.y, cam.z, helmLight, 0.3);
      for (let i = 0; i < 3; i++) helmLight[i] = Math.min(1.25, helmLight[i]);
      return helmLight;
    };
    const rage = inTitle ? 0 : clamp((game.heat - 0.4) / 0.6, 0, 1);
    rageSmooth += (rage - rageSmooth) * Math.min(1, dt * 4);
    const sh = mode === 'playing' || mode === 'dead' ? game.shake : 0;
    perf.gpuBegin();
    r.render(cam, theme, clock, {
      hurt: inTitle ? 0 : game.hurtFlash,
      // im Sprung reißen die Farbsäume kurz auf, wie im Rausch
      rage: rageSmooth * (game.overdrive > 0 ? 0.8 + 0.2 * Math.sin(clock * 12) : 0.75) + (mode === 'playing' && game.dashT > 0 ? 0.7 : 0),
      dead: mode === 'dead' ? Math.min(1, game.deadT * 1.5) : 0,
      flash: inTitle ? 0 : game.screenFlash,
      shakeX: (Math.random() - 0.5) * sh * 2.6,
      shakeY: (Math.random() - 0.5) * sh * 2.6,
      crt,
      ...fx,
      // ohne Helm verwischt ein eigener Durchgang die Welt (mit Helm tut es der Visier-Shader)
      blur: !helmOn && live && sl.blur > 0 ? helm.blur(r.H) : null,
      flood: inTitle ? 0 : game.flood.level,
      visor: helmOn ? helm.params(mode !== 'playing', helmTint(), clamp(game.gun.muzzle * 0.5 + game.screenFlash, 0, 1)) : null,
    });
    perf.gpuEnd();
    // die Wasserfälle rauschen, je näher man ihnen steht (im Titel: wie vom Altar aus)
    audio.setFalls(mode === 'paused' || mode === 'settings' ? 0 : inTitle ? game.fallVol * 0.6 : game.fallVol);
    // über der Sturmfeste regnet und stürmt es: draußen hell und laut, unter Dach dumpf
    // (über der Frostwarte und der Hölle fällt kein Regen: dort heult nur der Wind)
    const hell = game.arena.hasEmbers;
    const weather = game.arena.hasStorm || game.arena.hasSnow || hell;
    const quiet = mode === 'paused' || mode === 'settings';
    audio.setStorm(!weather || quiet ? 0 : inTitle ? 0.6 : hell ? 0.3 + 0.7 * game.hell.fury : 1, game.stormRoof, game.gust, game.arena.hasSnow || hell);
    // die Hölle brennt: ein Grollen aus der Tiefe, das im Funkensturm zum Brausen anschwillt
    audio.setInferno(!hell || quiet ? 0 : inTitle ? 0.3 : 0.24 + 0.76 * game.hell.fury, game.stormRoof);
    // das Tech-Labor summt: Trafos und Lüftung – im Alarm legt sich ein Dröhnen darunter
    audio.setLab(game.lab.lasers.length === 0 || quiet ? 0 : inTitle ? 0.5 : 0.8, inTitle ? 0 : game.lab.alarm);
    // in der Nebelklamm raunt der Nebel, je dichter er um einen steht
    audio.setMist(!game.arena.hasMist || quiet ? 0 : inTitle ? game.mist.fog * 0.5 : game.mist.fog);
    // die Kettensäge läuft nur, solange gespielt wird – in Pause, Segenswahl und Menüs schweigt der Motor
    // (und mit ihm der Ton, in dem ein Basilisk starrt)
    if (mode !== 'playing') {
      audio.saw(0);
      audio.stare(0, 0);
    }

    input.endFrame();
    perf.end();
  };
  requestAnimationFrame(frame);
}

boot();
