// Was HUD und Menüs zum Zeichnen brauchen – aus dem Stand der App zusammengetragen (gezeichnet wird in hud.ts).
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES } from '../game/difficulty';
import { diffHit, mmss, quitHit, selectorHit, type Ui } from '../hud';
import type { App } from './app';

/** helmOn: der Helm sitzt gerade auf (oder wird auf- bzw. abgesetzt) */
export function uiState(app: App, helmOn: boolean): Ui {
  const { audio, input, progress, r, settings } = app;
  // Ziel der laufenden Partie: die nächste Arena, solange sie noch gesperrt ist
  const next = app.shown + 1 < ARENAS.length && !progress.open[app.shown + 1] ? ARENAS[app.shown + 1] : null;
  return {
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
