// Was HUD und Menüs zum Zeichnen brauchen – aus dem Stand der App zusammengetragen (gezeichnet wird in hud.ts).
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES } from '../game/difficulty';
import { diffHit, quitHit, selectorHit, type Ui } from '../hud';
import { ARENA_FACE } from '../hud/arena';
import type { Face } from '../hud/face';
import { RAID_FACE } from '../hud/raid';
import { TOWER_FACE } from '../hud/tower';
import type { App, Kind } from './app';

const FACES: Record<Kind, Face> = { arena: ARENA_FACE, tower: TOWER_FACE, raid: RAID_FACE };

/** helmOn: der Helm sitzt gerade auf (oder wird auf- bzw. abgesetzt) */
export function uiState(app: App, helmOn: boolean): Ui {
  const { audio, input, progress, r, settings } = app;
  // Turmsturm und Überfall: Auswahl und Bestwert gelten dem ganzen Haus – gewählt wird, wo es losgeht (Etage, Abteil)
  const house = app.kind === 'tower' ? progress.houses.turm : app.kind === 'raid' ? progress.houses.ueberfall : null;
  // Ziel der laufenden Partie: die nächste Arena, solange sie noch gesperrt ist
  const next = !house && app.shown + 1 < ARENAS.length && !progress.open[app.shown + 1] ? ARENAS[app.shown + 1] : null;
  return {
    mode: app.mode,
    clock: app.clock,
    best: house ? house.best[app.played] : progress.best[app.shown][app.played],
    newBest: progress.newBest,
    bestTime: house ? 0 : progress.bestTime[app.shown][app.played],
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
    face: FACES[app.kind],
    beaten: house?.won[app.dsel] ?? false,
    won: app.won,
    onward: app.won && !house && app.sel === app.shown + 1,
    overT: app.won ? app.wonT : app.game.deadT,
    arenas: app.choices,
    sel: app.chosen,
    selName: app.def.name,
    selOpen: app.canStart,
    selNeed: !house && app.sel > 0 ? 'SCHAFFE WELLE ' + ARENAS[app.sel].unlockWave + ' ' + ARENAS[app.sel - 1].where : '',
    selBest: house ? house.best[app.dsel] : progress.best[app.sel][app.dsel],
    selTime: house ? 0 : progress.bestTime[app.sel][app.dsel],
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
