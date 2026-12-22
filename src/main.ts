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
import { Game } from './game/game';
import { EYE } from './game/common';
import { CORE_KINDS, WEAPON_KINDS } from './game/data/arms';
import type { Controls } from './game/entities';
import { Audio } from './audio';
import { App } from './app/app';
import { IDLE } from './app/controls';
import { LoreLog } from './app/lore';
import { store } from './app/store';
import { showArt } from './dev/art';
import { armTest, dropGates, skipAhead, standAt, testBrood, testCore, testPerks } from './dev/switches';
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
  DEV_MOUSE,
  DEV_PAD,
  DEV_TOUCH,
  PAGES,
  PAGE_CONTROLS,
  SLIDERS,
  settingRows,
  settingsButtonHit,
  settingsHit,
  type SetRow,
  type SliderId,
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
  // Einstellungen: markierte Zeile und der Zustand, aus dem das Menü geöffnet wurde
  let setSel = 0;
  let setFrom: 'title' | 'paused' = 'title';
  /** Steuerungsart, deren Regler das Einstellungsmenü zeigt – beim Öffnen die, mit der man gerade spielt */
  let setDev = DEV_MOUSE;
  /** Seite des Einstellungsmenüs (Steuerung, Bild, Shader) – bleibt beim nächsten Öffnen dieselbe */
  let setPage = PAGE_CONTROLS;

  /** Öffnet das Einstellungsmenü aus dem Titel oder der Pause (aus dem Spiel heraus wird erst pausiert). */
  const openSettings = (): void => {
    if (app.mode === 'playing') app.pause();
    if (app.mode !== 'title' && app.mode !== 'paused') return;
    setFrom = app.mode;
    app.mode = 'settings';
    setSel = 0;
    setDev = input.touch ? DEV_TOUCH : input.pad ? DEV_PAD : DEV_MOUSE;
    audio.click();
    if (document.pointerLockElement) document.exitPointerLock();
  };
  const closeSettings = (): void => {
    app.mode = setFrom;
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
    } else settings.change(row, dir);
  };

  // Audio und Vollbild dürfen nur direkt aus einer Nutzergeste heraus starten
  input.onGesture = () => audio.init();
  // Klicks auf die Arena-Auswahl (oder auf eine gesperrte Arena) fangen die Maus nicht ein
  // ... ebenso der Knopf zu den Einstellungen und alles im Einstellungsmenü; im Titel fängt nur „Spiel starten“ die Maus ein
  input.keepCursor = (x, y) => {
    if (app.mode === 'settings' || settingsButtonHit(r.W, r.H, x, y, app.mode) || quitHit(r.W, r.H, x, y, app.mode)) return true;
    if (app.mode === 'title') return !(progress.open[app.sel] && menuHit(r.W, r.H, x, y) === MENU_START);
    if (app.mode === 'dead') return !progress.open[app.sel] || selectorHit(r.W, r.H, x, y, app.mode) !== 0 || diffHit(r.W, r.H, x, y, app.mode) !== 0;
    return false;
  };
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.repeat) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  });
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__neongruft = { audio, game: () => app.game, mode: () => app.mode, helm, r };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) app.pause();
  });
  window.addEventListener('blur', () => app.pause());

  const humanControls = (dt: number): Controls => {
    let mx = 0,
      mz = 0;
    if (input.down('KeyW', 'ArrowUp')) mz += 1;
    if (input.down('KeyS', 'ArrowDown')) mz -= 1;
    if (input.down('KeyD')) mx += 1;
    if (input.down('KeyA')) mx -= 1;
    mx += input.stickX + input.padX;
    mz -= input.stickY + input.padY;
    let turn = input.lookDX * 0.0022 * settings.sliders.sens + input.touchDX * 0.00528 * settings.sliders.touchLook + input.padLook * 3.6 * settings.sliders.padLook * dt;
    if (input.down('ArrowRight', 'KeyE')) turn += 2.8 * dt;
    if (input.down('ArrowLeft', 'KeyQ')) turn -= 2.8 * dt;
    return {
      mx: clamp(mx, -1, 1),
      mz: clamp(mz, -1, 1),
      turn,
      fire: input.mouseFire || input.touchFire || input.padFire || input.down('KeyJ', 'Enter'),
      auto: settings.autoFire,
      alt: input.altPressed || input.pressed.has('Space') || input.pressed.has('KeyK'),
      dash: input.dashPressed || input.pressed.has('ShiftLeft') || input.pressed.has('ShiftRight') || input.pressed.has('KeyL'),
      swap: input.swapPressed || input.pressed.has('Tab') || input.pressed.has('KeyR') || input.pressed.has('KeyX'),
    };
  };

  // Für die Balance: ?sim=N spielt N Partien im Zeitraffer und meldet die Ergebnisse
  if (params.has('sim')) {
    app.pilot.skill.turn = Number(params.get('turn') ?? 3.5);
    app.pilot.skill.noise = Number(params.get('noise') ?? 0.07);
    app.pilot.skill.cores = params.get('cores') !== '0';
    app.pilot.skill.alt = params.get('alt') !== '0';
    app.pilot.skill.dash = params.get('dash') !== '0';
    const runs = Number(params.get('sim') || 5);
    // so lange (s) darf eine Partie höchstens dauern
    const simMax = Number(params.get('simmax') || 900);
    const out: string[] = [];
    for (let k = 0; k < runs; k++) {
      app.game = new Game(ARENAS[app.sel], audio, DIFFICULTIES[app.dsel]);
      testPerks(app.game);
      testBrood(app.game);
      app.game.onlyCore = testCore;
      armTest(app.game, false);
      const lv = [0, 0, 0, 0, 0, 0, 0];
      const marks: string[] = [];
      // Gedränge: wie viele Monster stehen im Umkreis von 7 Schritt (zweimal je Sekunde gemessen)
      const crowd: number[] = [];
      const aliveLog: number[] = [];
      // Fluchtprobe: ab dieser Sekunde rennt der Bot zwölf Sekunden lang davon; jede Sekunde wird gezählt,
      // was ihm noch im Umkreis von 7 und 12 Schritt folgt
      const fleeAt = Number(params.get('flucht') || 0);
      const fleeLog: string[] = [];
      app.pilot.fleeGoal = null;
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
      let hpWas = app.game.hp,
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
      while (!app.game.dead && app.game.time < simMax) {
        const fleeing = fleeAt > 0 && app.game.time >= fleeAt && app.game.time < fleeAt + 12;
        app.game.update(1 / 60, fleeing ? app.pilot.flee(app.game, 1 / 60) : app.pilot.controls(app.game, 1 / 60));
        if (fleeAt > 0 && app.game.time >= fleeAt - 1 && app.game.time < fleeAt + 22 && steps % 60 === 0) {
          let n7 = 0,
            n12 = 0;
          for (const e of app.game.enemies) {
            if (e.state === 4) continue;
            const d = Math.hypot(e.x - app.game.x, e.z - app.game.z);
            if (d < 7) n7++;
            if (d < 12) n12++;
          }
          fleeLog.push(`${n7}/${n12}/${app.game.alive}`);
        }
        app.pilot.pick(app.game);
        lv[app.game.level]++;
        if (trace) {
          const d = hpWas - app.game.hp;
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
          hpWas = app.game.hp;
          lvSum += app.game.level;
          why[app.game.director.hold]++;
          if (app.game.boss) bossSum++;
          for (const e of app.game.enemies) if (e.state !== 4) costSum += e.def.cost;
          if (app.game.time > 90) {
            const dd = duel[app.game.boss ? 1 : 0];
            dd[0]++;
            dd[1] += app.game.kills - duelKills;
            dd[2] += app.game.level;
            if (app.game.sinceKill > 2.5) dd[3]++;
            dd[4] += app.game.alive;
          }
          duelKills = app.game.kills;
          heads += app.game.alive;
          if (app.game.sinceKill > 2.5) idle++;
          if ((steps + 1) % span === 0) {
            course.push(`${Math.round(hurtSum)}/${app.game.kills - killsWas}/${(lvSum / span).toFixed(1)}/${Math.round((idle / span) * 100)}/${Math.round(healSum)}/${hits}/${Math.round(worst)}`);
            stall.push(Array.from(why, (v) => Math.round((v / span) * 100)).join('.') + '.' + (heads / span).toFixed(1) + ':' + Math.round((bossSum / span) * 100) + ':' + (costSum / Math.max(1, heads)).toFixed(2));
            bossSum = costSum = 0;
            why.fill(0);
            hurtSum = lvSum = idle = healSum = hits = worst = heads = 0;
            killsWas = app.game.kills;
          }
        }
        if (++steps % 30 === 0) {
          let n = 0;
          for (const e of app.game.enemies) if (e.state !== 4 && Math.hypot(e.x - app.game.x, e.z - app.game.z) < 7) n++;
          crowd.push(n);
          aliveLog.push(app.game.alive);
          if (trace) {
            const part = app.game.time < 480 ? 0 : 1;
            const bin = Math.min(5, Math.floor(((app.game.time % 24) / 24) * 6));
            beat[part][bin] += n;
            beatN[part][bin]++;
          }
        }
        if (steps % 1800 === 0) marks.push(`${Math.round(app.game.time)}s:hp${Math.round(app.game.hp)}/n${app.game.alive}/x${app.game.level}`);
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
        `run ${k}: t=${app.game.time.toFixed(0)}s kills=${app.game.kills} score=${app.game.score} wave=${app.game.wave} gedränge=[${press}] zurück=${app.game.brood.recalls}${fleeLog.length ? ' flucht=' + fleeLog.join(' ') : ''}${trace ? ` takt=${beat.map((b, i) => Array.from(b, (v, j) => (v / Math.max(1, beatN[i][j])).toFixed(1)).join('/')).join(' ')}` + ' fürstkampf=' + duel.map((d) => `${(d[0] / 60).toFixed(0)}s:${((d[1] / Math.max(1, d[0])) * 3600).toFixed(0)}:${(d[2] / Math.max(1, d[0])).toFixed(1)}:${((d[3] / Math.max(1, d[0])) * 100).toFixed(0)}:${(d[4] / Math.max(1, d[0])).toFixed(1)}`).join('|') + ' halt=' + stall.join(' ') + ' verlauf=' + course.join(' ') + (app.game.dead ? ` ende=${Math.round(last[0] ?? 0)}/${Math.round(Math.max(0, ...lastHit))}/${app.game.enemies.filter((e) => e.state !== 4 && Math.hypot(e.x - app.game.x, e.z - app.game.z) < 4).length}/${app.game.maxHp}` : '') : ''} cores=${app.game.corePicks} kerne=${CORE_KINDS.map((c) => c + ':' + (app.game.coreLog[c] ?? 0)).join(',')} waffen=${WEAPON_KINDS.map((c) => c + ':' + (app.game.arms.log[c] ?? 0)).join(',')} entl=${app.game.discharge.count} nova=${app.game.discharge.novas} sprung=${app.game.dashes} glut=${app.game.scorches} fürst=${app.game.lord.kills} altar=${app.game.boons} kraft=${app.game.powerPicks} licht=${app.game.lifePicks}/${app.game.revives} segen=${app.game.perkList.map((id) => id + (app.game.perks[id] > 1 ? app.game.perks[id] : '')).join('+') || '-'} multi=${app.game.bestMulti} male=${app.game.eliteKills} dieb=${app.game.thief.kills}/${app.game.thief.seen} galle=${app.game.toad.burns} eigentor=${app.game.brood.ownGoals} blitz=${app.game.storm.kills}/${app.game.storm.shocks} funken=${app.game.hell.storms}/${app.game.hell.ignitions} brocken=${app.game.hell.meteorKills}/${app.game.hell.meteorHits} brand=${app.game.hell.fireBurns} laser=${app.game.lab.laserKills}/${app.game.lab.laserHits} tanks=${app.game.lab.tankBursts}/${app.game.lab.tankKills} alarm=${app.game.lab.lockdowns} strahl=${app.game.lab.beamKills}/${app.game.lab.beamHits} nebel=${app.game.mist.tides} lampe=${app.game.torch.uses} türen=${app.game.doors.opens} siegel=${app.game.seals.log.map((t) => t.toFixed(0)).join('/') || '-'} rotten=${app.game.squads.sent}/${app.game.squads.routs} grauen=${app.game.foot.risen}/${app.game.shots.wailsShot}/${app.game.flayer.hits}/${app.game.basilisk.broken} feuer=${app.game.pyro.thrown}/${app.game.pyro.hits}/${app.game.pyro.kills} sturz=${app.game.bat.dives}/${app.game.bat.bites}/${app.game.bat.shotDown} schaden=${Object.entries(app.game.hurtLog).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + Math.round(v)).join(',') || '-'} brut=${Object.entries(app.game.brood.spawnLog).map(([k, v]) => k + ':' + v).join(',') || '-'} mut=${app.game.director.mutLog.join('+') || '-'} lv%=${lv
          .slice(1)
          .map((v) => Math.round((v / tot) * 100))
          .join('/')} | ${marks.join(' ')}`,
      );
    }
    console.log('SIM ' + ARENAS[app.sel].id + ' ' + DIFFICULTIES[app.dsel].id + '\n' + out.join('\n'));
    document.title = 'SIMDONE';
    app.game = new Game(ARENAS[app.sel], audio, DIFFICULTIES[app.dsel]);
  }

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

    // ---- globale Tasten
    if (input.pressed.has('KeyM')) audio.toggleMute();
    if (input.pressed.has('KeyC')) {
      settings.crt = !settings.crt;
      store.set('crt', settings.crt ? 1 : 0);
    }
    if (input.pressed.has('KeyV')) changeSetting('visor', 1);
    for (const [codes, d] of [
      [['Equal', 'NumpadAdd', 'BracketRight'], 0.1],
      [['Minus', 'NumpadSubtract', 'BracketLeft', 'Slash'], -0.1],
    ] as [string[], number][]) {
      if (codes.some((c) => input.pressed.has(c))) settings.setSlider('sens', settings.sliders.sens + d);
    }
    // Einstellungen: O (Gamepad: Y/Select) oder Klick auf den Knopf im Titel bzw. in der Pause
    const toSettings =
      !app.bot &&
      (((app.mode === 'title' || app.mode === 'paused' || app.mode === 'playing') && input.pressed.has('KeyO')) ||
        (input.clicked && input.clickFree && settingsButtonHit(r.W, r.H, input.clickX, input.clickY, app.mode)));

    const go = input.clicked || input.pressed.has('Enter') || input.pressed.has('Space');
    // Arena-Auswahl: Tasten oder Klick/Tap auf die Pfeile neben dem Namen.
    // Schwierigkeitsgrad: im Titel dieselben Tasten, solange seine Menüzeile markiert ist; nach dem
    // Tod hoch/runter; überall ein Klick/Tap auf seine Pfeile oder gleich die Ziffer der Stufe.
    let pick = 0,
      dpick = 0;
    if (app.mode === 'title' || app.mode === 'dead') {
      const side = input.pressed.has('ArrowLeft') || input.pressed.has('KeyA') ? -1 : input.pressed.has('ArrowRight') || input.pressed.has('KeyD') ? 1 : 0;
      if (app.mode === 'title' && app.menuSel === MENU_DIFF) dpick = side;
      else if (ARENAS.length > 1) pick = side;
      if (!pick && !dpick && input.clicked && input.clickFree) {
        if (ARENAS.length > 1) pick = selectorHit(r.W, r.H, input.clickX, input.clickY, app.mode);
        if (!pick) dpick = diffHit(r.W, r.H, input.clickX, input.clickY, app.mode);
      }
      if (app.mode === 'dead' && !pick && !dpick) {
        if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) dpick = 1;
        else if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) dpick = -1;
      }
      if (!pick && !dpick) {
        for (let d = 0; d < DIFFICULTIES.length; d++) if (input.pressed.has('Digit' + (d + 1)) || input.pressed.has('Numpad' + (d + 1))) dpick = d - app.dsel;
      }
    }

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
        if (toSettings) openSettings();
        else if (pick) app.select(app.sel + pick);
        else if (dpick) app.setDiff(app.dsel + dpick);
        else if (act === MENU_START) {
          audio.init();
          audio.click();
          app.start();
        } else if (act === MENU_DIFF) app.setDiff(app.dsel + 1);
        else if (act === MENU_SETTINGS) openSettings();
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
          openSettings();
          break;
        }
        if (app.zoo) break;
        const hpWas = app.game.hp,
          disWas = app.game.discharge.count;
        app.game.update(dt, app.bot ? app.pilot.controls(app.game, dt) : humanControls(dt));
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
        if (toSettings || act === PAUSE_SETTINGS) openSettings();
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
              settings.setSlider(row as SliderId, S.min + h.bar * (S.max - S.min));
              audio.click();
            } else if (h.dir) changeSetting(row, h.dir);
            else confirm(row);
          }
        } else if (back) closeSettings();
        else if (input.pressed.has('Enter') || input.pressed.has('Space')) confirm(rows[setSel]);
        break;
      }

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
    if (app.mode === 'title' || (app.mode === 'settings' && setFrom === 'title')) {
      // Kamerafahrt um den Altar
      const a = app.clock * 0.12;
      const al = app.game.arena.def.altar;
      cam = { x: al.x + Math.cos(a) * 4.2, y: app.game.arena.baseAt(al.x, al.z) + EYE + 0.1, z: al.z + Math.sin(a) * 4.2, yaw: a + Math.PI + 0.35, roll: 0 };
    } else {
      cam = app.game.camera();
    }
    // im Titel steht die Arena in ihrem eigenen Licht, im Spiel färbt der Blutmond mit
    const inTitle = app.mode === 'title' || (app.mode === 'settings' && setFrom === 'title');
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
      setPage,
      resMax: r.resMax,
      setDev,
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
      setSel,
      setFrom,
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
