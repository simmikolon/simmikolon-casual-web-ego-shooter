// Was HUD und Menüs zum Zeichnen brauchen – aus dem Stand der App zusammengetragen (gezeichnet wird in hud.ts).
import { ARENAS } from '../game/arenas';
import { WAVES } from '../game/data/waves';
import { DIFFICULTIES } from '../game/difficulty';
import { ETAGEN, etagenName } from '../game/turm/etagen';
import type { Ui } from '../hud';
import { broodHit } from '../hud/brut';
import { arenaHit } from '../hud/titel';
import type { App } from './app';

/** helmOn: der Helm sitzt gerade auf (oder wird auf- bzw. abgesetzt) */
export function uiState(app: App, helmOn: boolean): Ui {
  const { audio, input, progress, r, settings } = app;
  // Ziel der laufenden Partie: die nächste Arena, solange sie noch gesperrt ist
  const next = !app.game.turm && app.shown + 1 < ARENAS.length && !progress.open[app.shown + 1] ? ARENAS[app.shown + 1] : null;
  // (im Titel zählt, was eingestellt ist, sonst, womit die Partie gespielt wird)
  const { best, bestTime } = progress.tafel(app.inTitle ? settings.klassisch : app.game.rules.arsenal !== null);
  return {
    mode: app.mode,
    clock: app.clock,
    best: best[app.shown][app.played],
    newBest: progress.newBest,
    bestTime: bestTime[app.shown][app.played],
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
    padNow: input.padNow,
    won: app.won,
    onward: app.won && app.sel === app.shown + 1,
    overT: app.game.match ? app.overT : app.won ? app.wonT : app.game.deadT,
    arenas: ARENAS.length,
    sel: app.sel,
    selName: app.def.name,
    selOpen: app.canStart,
    selNeed: app.sel > 0 ? 'SURVIVE WAVE ' + ARENAS[app.sel].unlockWave + ' ' + ARENAS[app.sel - 1].where : '',
    selWaves: app.def.waves ?? WAVES,
    selLord: app.def.boss ?? 'THE CRYPT LORD',
    selT: app.clock - app.selAt,
    ranks: DIFFICULTIES.map((_, d) => ({ score: best[app.sel][d], time: bestTime[app.sel][d] })),
    open: progress.open,
    beaten: bestTime.map((times) => times.some((t) => t > 0)),
    diff: DIFFICULTIES[app.dsel],
    goal: next ? next.unlockWave : 0,
    goalName: next ? next.name : '',
    earned: progress.earned >= 0 ? ARENAS[progress.earned].name : '',
    denyT: app.denyT,
    pick: app.choiceMenu.sel,
    setSel: app.settingsMenu.sel,
    setFrom: app.settingsMenu.from,
    gate: app.gate,
    legal: app.legal.hover,
    intro: app.intro,
    page: app.page,
    pageT: app.clock - app.pageAt,
    menuSel: app.menuSel,
    spot: arenaHit(r.W, r.H, input.ptrX, input.ptrY, ARENAS.length),
    brut: app.show
      ? {
          at: app.show.at,
          kills: app.bag.count(app.show.kin.key),
          left: app.show.left,
          sel: app.broodSel,
          pick: input.ptrX >= 0 ? broodHit(r.W, r.H, input.ptrX, input.ptrY).pick : 0,
          t: app.clock - app.kinAt,
        }
      : null,
    trial: app.trial ? { name: app.trial.kin.name, kills: app.trial.kills } : null,
    duell: { arena: app.duell.def.name, wahl: app.duell.wahl, sel: app.duell.sel, nachSel: app.duell.nachSel },
    turm: { etage: etagenName(app.turm.wahl), nr: app.turm.wahl, von: ETAGEN, sel: app.turm.sel, nachSel: app.turm.nachSel },
    pauseSel: app.pauseSel,
    deadSel: app.deadSel,
  };
}
