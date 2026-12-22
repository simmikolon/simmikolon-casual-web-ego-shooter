// Einstieg: baut die Grafiken, startet die Hauptschleife und verwaltet die
// Spielzustände (Titel -> Spiel -> Pause/Segenswahl/Tod -> Neustart oder zurück zum Titel) samt
// Arena-Auswahl, Schwierigkeitsgrad und Freischaltungen.
import { Renderer } from './gfx/renderer';
import { buildAtlas } from './gfx/atlas';
import { buildTiles } from './art/tiles';
import { T } from './art/tiles/ids';
import { buildSprites } from './art/sprites';
import { buildFont } from './art/font';
// (game.ts muss hier stehen, vor allem aus app/, dev/ und hud.ts: es legt fest, in welcher Folge Unwetter, Schnee und
// Hölle beim Laden würfeln – daran hängen die Partien des Rauchtests)
import './game/game';
import { Audio } from './audio';
import { App } from './app/app';
import { globalKeys, listen, readIntent } from './app/controls';
import { LoreLog } from './app/lore';
import { deadScreen } from './app/menus/dead';
import { pauseMenu } from './app/menus/paused';
import { titleMenu } from './app/menus/title';
import { Picture } from './app/picture';
import { play } from './app/play';
import { showArt } from './dev/art';
import { simulate } from './dev/sim';
import { dropGates, skipAhead, standAt } from './dev/switches';
import { fillZoo } from './dev/zoo';
import { Input } from './input';
import { Perf } from './perf';
import { TouchLayer } from './touchpad';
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
  const picture = new Picture(app, touchPad, perf);
  const { settings, progress, helm } = app;
  let last = performance.now();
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
    const want = readIntent(app);

    // ---- Zustände
    switch (app.mode) {
      case 'title':
        titleMenu(app, want);
        break;

      case 'playing':
        play(app, dt, want);
        break;

      case 'paused':
        pauseMenu(app, want);
        break;

      case 'choice':
        app.choiceMenu.update(dt, want);
        break;

      case 'settings':
        app.settingsMenu.update();
        break;

      case 'dead':
        deadScreen(app, dt, want);
        break;
    }

    picture.draw(dt);
    const inTitle = app.inTitle;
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
