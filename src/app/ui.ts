// Was HUD und Menüs zum Zeichnen brauchen – aus dem Stand der App zusammengetragen (gezeichnet wird in hud.ts).
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES } from '../game/difficulty';
import { diffHit, quitHit, selectorHit, type Ui } from '../hud';
import { ARENA_FACE } from '../hud/arena';
import { TOWER_FACE } from '../hud/tower';
import type { App } from './app';

/** helmOn: der Helm sitzt gerade auf (oder wird auf- bzw. abgesetzt) */
export function uiState(app: App, helmOn: boolean): Ui {
  const { audio, input, progress, r, settings } = app;
  // Turmsturm: Auswahl und Bestwert gelten dem Turm – gewählt wird die Etage, auf der es losgeht
  const tw = app.tower;
  // Ziel der laufenden Partie: die nächste Arena, solange sie noch gesperrt ist
  const next = !tw && app.shown + 1 < ARENAS.length && !progress.open[app.shown + 1] ? ARENAS[app.shown + 1] : null;
  return {
    mode: app.mode,
    clock: app.clock,
    best: tw ? progress.towerBest[app.played] : progress.best[app.shown][app.played],
    newBest: progress.newBest,
    bestTime: tw ? 0 : progress.bestTime[app.shown][app.played],
    newTime: progress.newTime,
    muted: audio.muted,
    sliders: settings.sliders,
    flags: settings.flags(),
    contrast: settings.contrast,
    setPage: app.settingsMenu.page,
    resMax: r.resMax,
    setDev: app.settingsMenu.dev,
    autoFire: settings.autoFire,
    visor: settings.visor,
    helm: helmOn,
    touch: input.touch,
    pad: input.pad,
    face: tw ? TOWER_FACE : ARENA_FACE,
    beaten: tw && progress.towerWon[app.dsel],
    won: app.won,
    onward: app.won && !tw && app.sel === app.shown + 1,
    overT: app.won ? app.wonT : app.game.deadT,
    arenas: app.choices,
    sel: tw ? app.floorSel : app.sel,
    selName: app.def.name,
    selOpen: app.canStart,
    selNeed: !tw && app.sel > 0 ? 'SCHAFFE WELLE ' + ARENAS[app.sel].unlockWave + ' ' + ARENAS[app.sel - 1].where : '',
    selBest: tw ? progress.towerBest[app.dsel] : progress.best[app.sel][app.dsel],
    selTime: tw ? 0 : progress.bestTime[app.sel][app.dsel],
    diff: DIFFICULTIES[app.dsel],
    goal: next ? next.unlockWave : 0,
    goalName: next ? next.name : '',
    earned: progress.earned >= 0 ? ARENAS[progress.earned].name : '',
    denyT: app.denyT,
    pick: app.choiceMenu.sel,
    setSel: app.settingsMenu.sel,
    setFrom: app.settingsMenu.from,
    menuSel: app.menuSel,
    pauseSel: app.pauseSel,
    quitHover: app.mode === 'dead' && input.ptrX >= 0 && quitHit(r.W, r.H, input.ptrX, input.ptrY, app.mode),
    diffHover: app.mode === 'dead' && input.ptrX >= 0 && diffHit(r.W, r.H, input.ptrX, input.ptrY, app.mode) !== 0,
    selHover: app.mode === 'dead' && input.ptrX >= 0 && selectorHit(r.W, r.H, input.ptrX, input.ptrY, app.mode) !== 0,
  };
}
