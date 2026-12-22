// Einstieg: baut die Grafiken, startet die Hauptschleife und verwaltet die
// Spielzustände (Titel -> Spiel -> Pause/Segenswahl/Tod -> Neustart oder zurück zum Titel) samt
// Arena-Auswahl, Schwierigkeitsgrad und Freischaltungen.
import { Renderer, type Camera, type RGB } from './gfx/renderer';
import { buildAtlas } from './gfx/atlas';
import { buildTiles } from './art/tiles';
import { T } from './art/tiles/ids';
import { buildSprites } from './art/sprites';
import { buildFont } from './art/font';
import { buildVisor } from './art/visor';
import { ARENAS } from './game/arenas';
import { DIFFICULTIES } from './game/difficulty';
// (game.ts muss hier stehen, vor allem aus app/, dev/ und hud.ts: es legt fest, in welcher Folge Unwetter, Schnee und
// Hölle beim Laden würfeln – daran hängen die Partien des Rauchtests)
import './game/game';
import { EYE } from './game/common';
import { Audio } from './audio';
import { App } from './app/app';
import { globalKeys, humanControls, IDLE, listen, readIntent } from './app/controls';
import { LoreLog } from './app/lore';
import { showArt } from './dev/art';
import { simulate } from './dev/sim';
import { dropGates, skipAhead, standAt } from './dev/switches';
import { fillZoo } from './dev/zoo';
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
  type Ui,
} from './hud';
import { clamp } from './core/util';
import { params } from './params';

const canvas = document.getElementById('game') as HTMLCanvasElement;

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
    showArt(canvas, tiles.list, atlas);
    return;
  }
  r.setTiles(tiles.data, T.COUNT);
  r.setAtlas(atlas);

  const audio = new Audio();
  const input = new Input(canvas);
  // Touch-Steuerung (Stick links, Zielfläche und Knöpfe rechts) – nur auf Mobilgeräten bzw. bei Berührung
  const touchPad = new TouchLayer(input, canvas);
  const app = new App(r, audio, input);
  const { settings, progress, helm } = app;
  const helmLight: [number, number, number] = [1, 1, 1];
  let last = performance.now();
  let rageSmooth = 0;
  // Segenswahl: markierte Zeile, Sperre gegen versehentliches Bestätigen, aufgelaufene Mausbewegung
  let pickSel = 0;
  let pickLock = 0;
  let pickAcc = 0;
  listen(app);
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__neongruft = { audio, game: () => app.game, mode: () => app.mode, helm, r };

  // Für die Balance: ?sim=N spielt N Partien im Zeitraffer und meldet die Ergebnisse
  if (params.has('sim')) simulate(app);

  // Für Tests: ?bot&t=45 spult 45 Spielsekunden vor
  if (app.bot) {
    app.start();
    skipAhead(app.game, app.pilot);
  }

  // Für Sichtprüfungen: ?zoo stellt je ein Monster vor den Spieler
  if (app.zoo) {
    app.start();
    fillZoo(app.game);
  }

  const noHud = params.has('nohud');
  // Für Tests in der Konsole: ?debug legt die laufende Partie als window.game offen
  if (params.has('debug')) Object.defineProperty(window, 'game', { get: () => app.game });
  standAt(app.game);
  dropGates(app.game);

  const lore = new LoreLog(app.bot);
  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    perf.on = settings.showFps;
    perf.begin(now);
    const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
    last = now;
    app.clock += dt;
    progress.unlockT = Math.max(0, progress.unlockT - dt);
    app.denyT = Math.max(0, app.denyT - dt);
    lore.save();
    input.swapZone = app.game.arms.kind !== null && app.game.arms.ammo > 0;
    r.resize();
    input.pollPad();

    globalKeys(app);
    const { toSettings, go, pick, dpick } = readIntent(app);

    // ---- Zustände
    switch (app.mode) {
      case 'title': {
        // Hauptmenü: hoch/runter (W/S, Steuerkreuz) oder der Mauszeiger markiert, Enter/Klick führt aus
        let step = 0;
        if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
        if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
        if (step) {
          app.menuSel = (app.menuSel + step + MENU_ITEMS) % MENU_ITEMS;
          audio.click();
        }
        if (input.ptrMoved && input.ptrX >= 0) {
          const h = menuHit(r.W, r.H, input.ptrX, input.ptrY);
          if (h >= 0) app.menuSel = h;
        }
        let act = -1;
        if (input.clicked && input.clickFree) {
          act = menuHit(r.W, r.H, input.clickX, input.clickY);
          if (act >= 0) app.menuSel = act;
        } else if (input.clicked || input.pressed.has('Enter') || input.pressed.has('Space')) act = app.menuSel;
        if (toSettings) app.settingsMenu.open();
        else if (pick) app.select(app.sel + pick);
        else if (dpick) app.setDiff(app.dsel + dpick);
        else if (act === MENU_START) {
          audio.init();
          audio.click();
          app.start();
        } else if (act === MENU_DIFF) app.setDiff(app.dsel + 1);
        else if (act === MENU_SETTINGS) app.settingsMenu.open();
        break;
      }

      case 'playing': {
        if (input.locked) app.hadLock = true;
        else if (app.hadLock && !app.bot && !app.zoo && !input.touch) {
          app.pause();
          break;
        } else if (input.clicked) input.requestLock();
        if (input.pressed.has('KeyP') || input.pressed.has('Escape')) {
          app.pause();
          break;
        }
        if (toSettings) {
          app.settingsMenu.open();
          break;
        }
        if (app.zoo) break;
        const hpWas = app.game.hp,
          disWas = app.game.discharge.count;
        app.game.update(dt, app.bot ? app.pilot.controls(app.game, dt) : humanControls(app, dt));
        // das Gamepad meldet Treffer und Entladungen in der Hand
        if (app.game.discharge.count > disWas) input.rumble(1, 0.6, 260);
        else if (app.game.hp < hpWas) input.rumble(0.7, 0.4, 150);
        // unter dem Blutmond bleibt die Musik oben, auch wenn der Rausch gerade abgekühlt ist
        audio.dread = app.game.boss !== null;
        audio.intensity = Math.max(app.game.level - 1 + (app.game.overdrive > 0 ? 1 : 0), app.game.boss ? 3 : 0);
        progress.checkUnlock(app.game, app.shown);
        if (app.game.choice) {
          // der Fürst ist gefallen: das Spiel hält an, bis ein Segen gewählt ist
          app.mode = 'choice';
          pickSel = Math.min(1, app.game.choice.length - 1);
          pickLock = 0.6;
          pickAcc = 0;
          break;
        }
        if (app.game.dead) {
          app.mode = 'dead';
          audio.playing = false;
          // Bestwert und längste Zeit zählen je Arena und Schwierigkeitsgrad; die frisch freigeschaltete Arena ist gleich vorgewählt
          app.record();
        }
        break;
      }

      case 'paused': {
        // markieren: W/S bzw. Pfeiltasten (Steuerkreuz) oder der freie Mauszeiger – neben den Zeilen gilt Weiterspielen
        let step = 0;
        if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
        if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
        if (step) {
          app.pauseSel = (app.pauseSel + step + PAUSE_ROWS) % PAUSE_ROWS;
          audio.click();
        }
        if (input.ptrMoved && input.ptrX >= 0) app.pauseSel = Math.max(PAUSE_RESUME, pauseHit(r.W, r.H, input.ptrX, input.ptrY));
        // ausführen: Klick auf eine Zeile (ein Klick daneben spielt weiter), Enter/Leertaste/A auf der markierten, P/Start, Q
        let act = -1;
        if (input.clicked) act = input.clickFree ? Math.max(PAUSE_RESUME, pauseHit(r.W, r.H, input.clickX, input.clickY)) : PAUSE_RESUME;
        else if (input.pressed.has('Enter') || input.pressed.has('Space')) act = app.pauseSel;
        if (input.pressed.has('KeyP')) act = PAUSE_RESUME;
        if (input.pressed.has('KeyQ')) act = PAUSE_QUIT;
        if (toSettings || act === PAUSE_SETTINGS) app.settingsMenu.open();
        else if (act === PAUSE_QUIT) app.toTitle();
        else if (act === PAUSE_RESUME) {
          app.mode = 'playing';
          app.hadLock = false;
          audio.init();
          audio.resume();
          input.requestLock();
        }
        break;
      }

      case 'choice': {
        const opts = app.game.choice;
        if (!opts) {
          app.mode = 'playing';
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
          if (app.bot && !params.has('segen')) take = Math.floor(Math.random() * opts.length);
        }
        if (take >= 0) {
          app.game.takePerk(opts[take]);
          app.mode = 'playing';
          app.hadLock = input.locked;
          input.requestLock();
        }
        break;
      }

      case 'settings':
        app.settingsMenu.update();
        break;

      case 'dead':
        app.game.update(dt, IDLE);
        if (app.game.deadT > 1.1) {
          // zurück ins Hauptmenü: Q, B am Gamepad oder Klick auf die Zeile (Esc bleibt frei, um die Maus loszulassen)
          const quit =
            !app.bot && (input.pressed.has('KeyQ') || (input.pad && input.altPressed) || (input.clicked && input.clickFree && quitHit(r.W, r.H, input.clickX, input.clickY, app.mode)));
          if (quit) app.toTitle();
          else if (pick) app.select(app.sel + pick);
          else if (dpick) app.setDiff(app.dsel + dpick);
          else if (go || input.pressed.has('KeyR') || (app.bot && app.game.deadT > 4)) app.start();
        }
        break;
    }

    // ---- Zeichnen
    r.begin();
    let cam: Camera;
    if (app.inTitle) {
      // Kamerafahrt um den Altar
      const a = app.clock * 0.12;
      const al = app.game.arena.def.altar;
      cam = { x: al.x + Math.cos(a) * 4.2, y: app.game.arena.baseAt(al.x, al.z) + EYE + 0.1, z: al.z + Math.sin(a) * 4.2, yaw: a + Math.PI + 0.35, roll: 0 };
    } else {
      cam = app.game.camera();
    }
    // im Titel steht die Arena in ihrem eigenen Licht, im Spiel färbt der Blutmond mit
    const inTitle = app.inTitle;
    const theme = inTitle ? app.game.arena.def.theme : app.game.theme();
    app.game.draw(r, cam, app.clock, theme);
    // Helm-Visier: im Titel (Kamerafahrt um den Altar) trägt niemand einen Helm. Rahmen und Glas werden
    // für das Bildformat gebaut, sobald man ihn zum ersten Mal braucht – und neu, wenn es sich ändert.
    const worn = settings.visor && !inTitle;
    if (worn && helm.width !== r.W) {
      const art = buildVisor(r.W, r.H);
      r.setVisor(art);
      helm.fit(art);
    }
    // Detail, Sichtfeld und Bewegungsunschärfe aus den Einstellungen – für die Welt, das Visier und die Unschärfe
    r.setScale(settings.detail ? 2 : 1);
    r.fovY = (settings.sliders.fov * Math.PI) / 180;
    helm.tanY = Math.tan(r.fovY / 2);
    helm.blurAmt = settings.sliders.blur;
    const live = app.mode === 'playing' || app.mode === 'dead';
    const seated = helm.update(dt, app.game, cam, worn, live);
    if (seated) audio.helm(seated > 0);
    if (helm.dirty) {
      r.setGlass(helm.glass);
      helm.dirty = false;
    }
    const helmOn = (worn || helm.seat > 0) && helm.width === r.W;
    // Ziel der laufenden Partie: die nächste Arena, solange sie noch gesperrt ist
    const next = app.shown + 1 < ARENAS.length && !progress.open[app.shown + 1] ? ARENAS[app.shown + 1] : null;
    const ui: Ui = {
      mode: app.mode,
      clock: app.clock,
      best: progress.best[app.shown][app.played],
      newBest: progress.newBest,
      muted: audio.muted,
      crt: settings.crt,
      sliders: settings.sliders,
      flags: settings.flags(),
      setPage: app.settingsMenu.page,
      resMax: r.resMax,
      setDev: app.settingsMenu.dev,
      autoFire: settings.autoFire,
      visor: settings.visor,
      helm: helmOn,
      touch: input.touch,
      pad: input.pad,
      arenas: ARENAS.length,
      sel: app.sel,
      selName: ARENAS[app.sel].name,
      selOpen: progress.open[app.sel],
      selNeed: app.sel > 0 ? 'ÜBERLEBE ' + mmss(ARENAS[app.sel].unlockMinutes * 60) + ' ' + ARENAS[app.sel - 1].where : '',
      selBest: progress.best[app.sel][app.dsel],
      selTime: progress.bestTime[app.sel][app.dsel],
      diff: DIFFICULTIES[app.dsel],
      goal: next ? next.unlockMinutes * 60 : 0,
      goalName: next ? next.name : '',
      earned: progress.earned >= 0 ? ARENAS[progress.earned].name : '',
      unlockT: progress.unlockT,
      denyT: app.denyT,
      pick: pickSel,
      setSel: app.settingsMenu.sel,
      setFrom: app.settingsMenu.from,
      menuSel: app.menuSel,
      pauseSel: app.pauseSel,
      quitHover: app.mode === 'dead' && input.ptrX >= 0 && quitHit(r.W, r.H, input.ptrX, input.ptrY, app.mode),
      diffHover: app.mode === 'dead' && input.ptrX >= 0 && diffHit(r.W, r.H, input.ptrX, input.ptrY, app.mode) !== 0,
      selHover: app.mode === 'dead' && input.ptrX >= 0 && selectorHit(r.W, r.H, input.ptrX, input.ptrY, app.mode) !== 0,
    };
    // &nohud: nur die Welt, für Bilder
    if (!noHud) drawHud(r, app.game, ui);
    touchPad.update({
      playing: app.mode === 'playing' && !app.bot && !app.zoo && !noHud,
      dashReady: app.game.dashCool <= 0 && app.game.dashT <= 0,
      dashK: 1 - app.game.dashCool / app.game.dashWait,
      altReady: app.game.discharge.ready,
    });

    // auf Rahmen und Glas fällt das Licht, in dem man steht
    const helmTint = (): RGB => {
      r.lights.sample(cam.x, cam.y, cam.z, helmLight, 0.3);
      for (let i = 0; i < 3; i++) helmLight[i] = Math.min(1.25, helmLight[i]);
      return helmLight;
    };
    const rage = inTitle ? 0 : clamp((app.game.heat - 0.4) / 0.6, 0, 1);
    rageSmooth += (rage - rageSmooth) * Math.min(1, dt * 4);
    const sh = app.mode === 'playing' || app.mode === 'dead' ? app.game.shake : 0;
    perf.gpuBegin();
    r.render(cam, theme, app.clock, {
      hurt: inTitle ? 0 : app.game.hurtFlash,
      // im Sprung reißen die Farbsäume kurz auf, wie im Rausch
      rage: rageSmooth * (app.game.overdrive > 0 ? 0.8 + 0.2 * Math.sin(app.clock * 12) : 0.75) + (app.mode === 'playing' && app.game.dashT > 0 ? 0.7 : 0),
      dead: app.mode === 'dead' ? Math.min(1, app.game.deadT * 1.5) : 0,
      flash: inTitle ? 0 : app.game.screenFlash,
      shakeX: (Math.random() - 0.5) * sh * 2.6,
      shakeY: (Math.random() - 0.5) * sh * 2.6,
      crt: settings.crt,
      ...settings.fx,
      // ohne Helm verwischt ein eigener Durchgang die Welt (mit Helm tut es der Visier-Shader)
      blur: !helmOn && live && settings.sliders.blur > 0 ? helm.blur(r.H) : null,
      flood: inTitle ? 0 : app.game.flood.level,
      visor: helmOn ? helm.params(app.mode !== 'playing', helmTint(), clamp(app.game.gun.muzzle * 0.5 + app.game.screenFlash, 0, 1)) : null,
    });
    perf.gpuEnd();
    // die Wasserfälle rauschen, je näher man ihnen steht (im Titel: wie vom Altar aus)
    audio.setFalls(app.mode === 'paused' || app.mode === 'settings' ? 0 : inTitle ? app.game.fallVol * 0.6 : app.game.fallVol);
    // über der Sturmfeste regnet und stürmt es: draußen hell und laut, unter Dach dumpf
    // (über der Frostwarte und der Hölle fällt kein Regen: dort heult nur der Wind)
    const hell = app.game.arena.hasEmbers;
    const weather = app.game.arena.hasStorm || app.game.arena.hasSnow || hell;
    const quiet = app.mode === 'paused' || app.mode === 'settings';
    audio.setStorm(!weather || quiet ? 0 : inTitle ? 0.6 : hell ? 0.3 + 0.7 * app.game.hell.fury : 1, app.game.stormRoof, app.game.gust, app.game.arena.hasSnow || hell);
    // die Hölle brennt: ein Grollen aus der Tiefe, das im Funkensturm zum Brausen anschwillt
    audio.setInferno(!hell || quiet ? 0 : inTitle ? 0.3 : 0.24 + 0.76 * app.game.hell.fury, app.game.stormRoof);
    // das Tech-Labor summt: Trafos und Lüftung – im Alarm legt sich ein Dröhnen darunter
    audio.setLab(app.game.lab.lasers.length === 0 || quiet ? 0 : inTitle ? 0.5 : 0.8, inTitle ? 0 : app.game.lab.alarm);
    // in der Nebelklamm raunt der Nebel, je dichter er um einen steht
    audio.setMist(!app.game.arena.hasMist || quiet ? 0 : inTitle ? app.game.mist.fog * 0.5 : app.game.mist.fog);
    // die Kettensäge läuft nur, solange gespielt wird – in Pause, Segenswahl und Menüs schweigt der Motor
    // (und mit ihm der Ton, in dem ein Basilisk starrt)
    if (app.mode !== 'playing') {
      audio.saw(0);
      audio.stare(0, 0);
    }

    input.endFrame();
    perf.end();
  };
  requestAnimationFrame(frame);
}

boot();
