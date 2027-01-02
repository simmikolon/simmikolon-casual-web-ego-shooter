// Einstieg: baut Grafiken, Ton und Eingabe auf und startet die Hauptschleife – je Bild erst die Eingaben, dann der
// Spielzustand (Titel -> Spiel -> Pause/Segenswahl/Tod -> Neustart oder zurück zum Titel), dann Bild und Klang.
// Den gemeinsamen Stand hält app/app.ts, jeder Zustand hat dort seine eigene Datei.
import { NoWebGL2, Renderer } from './gfx/renderer';
import { buildAtlas } from './gfx/atlas';
import { buildTiles } from './art/tiles';
import { fineTile } from './art/tiles/fein';
import { buildSprites } from './art/sprites';
import { buildFont } from './art/font';
import { lettering, smallLettering } from './art/lettering';
import { keySprites } from './art/knoepfe';
import { menuSprites } from './art/menue';
// (game.ts muss hier stehen, vor allem aus app/, dev/ und hud.ts: es legt fest, in welcher Folge die
// Dateien geladen werden, und manche würfelt dabei schon – daran hängen die Partien des Rauchtests)
import './game/game';
import { ARENAS } from './game/arenas';
import { BROOD } from './game/data/brut';
import { Audio } from './audio';
import { ambience } from './app/ambience';
import { App } from './app/app';
import { globalKeys, listen, readIntent } from './app/controls';
import { gateScreen } from './app/pforte';
import { LoreLog } from './app/lore';
import { JUICES } from './game/gore/juice';
import { broodMenu } from './app/menus/brut';
import { deadScreen } from './app/menus/dead';
import { pauseMenu } from './app/menus/paused';
import { titleMenu } from './app/menus/title';
import { Picture } from './app/picture';
import { play } from './app/play';
import { showArt } from './dev/art';
import { allScenery } from './art/deko';
import { simulate } from './dev/sim';
import { dropGates, skipAhead, standAt, testStation } from './dev/switches';
import { fillZoo } from './dev/zoo';
import { aufstiege } from './dev/aufstieg';
import { Input } from './input';
import { Perf } from './perf';
import { TouchLayer } from './touchpad';
import { params } from './params';

const canvas = document.getElementById('game') as HTMLCanvasElement;
/** das Ladebild aus index.html: Es weicht dem ersten Bild */
let loading = document.getElementById('laden');
const loaded = (): void => {
  loading?.remove();
  loading = null;
};

function boot(): void {
  let r: Renderer;
  try {
    r = new Renderer(canvas);
  } catch (e) {
    console.error(e);
    canvas.style.display = 'none';
    loaded();
    const fail = document.getElementById('fail')!;
    // WebGL2 ist da, aber die Grafik kommt nicht hoch: dann steht der wahre Grund da (auf der Xbox gibt es keine Konsole)
    if (!(e instanceof NoWebGL2)) fail.textContent = 'The graphics failed to start. ' + String(e).slice(0, 600);
    fail.style.display = 'flex';
    return;
  }
  // zum Vergleichen: ?vorab=0 schaltet den Tiefen-Vordurchgang ab, ?alleLichter das Licht-Culling
  r.depthPrepass = params.get('vorab') !== '0';
  r.cullLights = !params.has('alleLichter');
  const perf = new Perf(r);

  const tiles = buildTiles();
  const atlas = buildAtlas([{ ...buildSprites(), ...buildFont() }], [lettering(), menuSprites(ARENAS.length), keySprites(), smallLettering()]);
  if (params.get('debug') === 'art') {
    showArt(canvas, tiles, atlas, allScenery());
    loaded();
    return;
  }
  r.setTiles(tiles.data, fineTile);
  r.setAtlas(atlas);
  r.stains.setTones(JUICES);

  const audio = new Audio();
  const input = new Input(canvas);
  // Touch-Steuerung (Stick links, Zielfläche und Knöpfe rechts) – nur auf Mobilgeräten bzw. bei Berührung
  const touchPad = new TouchLayer(input, canvas);
  const app = new App(r, audio, input);
  const picture = new Picture(app, touchPad, perf);
  const { settings, helm } = app;
  let last = performance.now();
  listen(app);
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__neongruft = { audio, game: () => app.game, mode: () => app.mode, show: () => app.show, helm, r };

  // Für die Balance: ?sim=N spielt N Partien im Zeitraffer und meldet die Ergebnisse
  if (params.has('sim') && !params.has('turm')) simulate(app);
  // ... mit &turm=1 stattdessen N Aufstiege im Turm, samt Einkauf
  if (params.has('sim') && params.has('turm')) aufstiege(app);

  // Für Tests: ?bot&t=45 spult 45 Spielsekunden vor
  if (app.bot && !params.has('deathmatch') && !params.has('turm')) {
    app.start();
    skipAhead(app.game, app.pilot);
  }

  // Für Sichtprüfungen: ?zoo stellt je ein Monster vor den Spieler
  if (app.zoo) {
    app.start();
    fillZoo(app.game);
  }

  // Für Sichtprüfungen: ?brut (oder ?brut=colossus, ?brut=lord.ash, ?brut=7) führt gleich in den Raum der Brut
  if (params.has('brut')) {
    const want = (params.get('brut') ?? '').toUpperCase();
    app.kin = Math.max(0, BROOD.findIndex((k, i) => k.name === want || k.key.toUpperCase() === want || String(i + 1) === want));
    app.toBrood();
  }

  // Zum Testen: ?deathmatch (mit &arena=, &gegner=, &koennen=, &kills= oder &minuten=) beginnt gleich ein Deathmatch
  if (params.has('deathmatch')) {
    app.duell.ausUrl();
    if (app.bot) skipAhead(app.game, app.pilot);
  }

  // Zum Testen: ?turm=3 beginnt gleich auf der dritten Etage des Turms
  if (params.has('turm') && !app.zoo && !params.has('sim')) {
    app.turm.ausUrl();
    if (app.bot) skipAhead(app.game, app.pilot);
    else testStation(app.game);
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
    app.denyT = Math.max(0, app.denyT - dt);
    lore.save();
    r.resize();
    input.arsenal = app.mode === 'playing' && app.game.rules.arsenal !== null;
    input.pollPad();

    globalKeys(app);
    const want = readIntent(app);

    // ---- Zustände (vor der Pforte steht noch alles still)
    if (app.gate) gateScreen(app, dt);
    else {
      switch (app.mode) {
        case 'title':
          titleMenu(app, dt, want);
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

        case 'laden':
          app.ladenMenu.update(dt);
          break;

        case 'settings':
          app.settingsMenu.update();
          break;

        case 'brut':
          broodMenu(app, dt);
          break;

        case 'dead':
          deadScreen(app, dt);
          break;
      }
    }

    app.legal.update(app);
    picture.draw(dt);
    loaded();
    ambience(app);
    input.endFrame();
    perf.end();
  };
  requestAnimationFrame(frame);
}

boot();
