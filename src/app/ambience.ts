// Der Klang der Arena je Bild: Wasserfälle, Wind, Regen, Glut und Nebel.
import { CRASH } from '../hud/logo';
import type { App } from './app';

export function ambience(app: App): void {
  const { audio, inTitle } = app;
  // vor dem Titel ist es still, bis der Vorspann sein letztes Mal zuschlägt
  const before = !!app.gate || (app.intro >= 0 && app.intro < CRASH);
  if (before !== audio.quiet) audio.holdMusic(before);
  // die Wasserfälle rauschen, je näher man ihnen steht (im Titel: wie vom Altar aus)
  // (im Mahlstrom steht ringsum das Meer: dort rauscht es überall)
  const meer = app.game.glocken.on ? 0.2 : 0;
  audio.setFalls(before || app.mode === 'paused' || app.mode === 'settings' ? 0 : Math.max(meer, inTitle ? app.game.fallVol * 0.6 : app.game.fallVol));
  // über der Hölle heult der Wind: draußen hell und laut, unter Dach dumpf – in Böen auch über dem Rabenstein, am Sonnengrab raunt er, bis der Sog ihn zum Heulen bringt, und im Mahlstrom dröhnt das Wasser
  const hell = app.game.arena.hasEmbers;
  const quiet = before || app.mode === 'paused' || app.mode === 'settings';
  const nass = app.game.gewitter.on;
  const sog = app.game.sog;
  const wind = hell ? app.game.gust : nass ? 0.42 + 0.2 * Math.sin(app.clock * 0.37) + 0.12 * Math.sin(app.clock * 0.93) : sog.on ? 0.16 + 0.06 * Math.sin(app.clock * 0.23) + 0.3 * sog.rise ** 2 + 0.62 * sog.k : meer ? 0.24 + 0.08 * Math.sin(app.clock * 0.29) + 0.05 * Math.sin(app.clock * 0.71) : 0;
  audio.setWind(quiet ? 0 : wind, app.game.roof);
  // die Hölle brennt: ein Grollen aus der Tiefe, das im Funkensturm zum Brausen anschwillt
  audio.setInferno(!hell || quiet ? 0 : inTitle ? 0.3 : 0.24 + 0.76 * app.game.hell.fury, app.game.roof);
  // über dem Rabenstein regnet es ohne Pause
  audio.setRain(!nass || quiet ? 0 : inTitle ? 0.6 : 1, app.game.roof);
  // in der Nebelklamm raunt der Nebel, je dichter er um einen steht
  audio.setMist(!app.game.arena.hasMist || quiet ? 0 : inTitle ? app.game.mist.fog * 0.5 : app.game.mist.fog);
  // der Ton, in dem ein Basilisk starrt, klingt nur, solange gespielt wird – in Pause, Segenswahl und Menüs schweigt er
  if (app.mode !== 'playing') audio.stare(0, 0);
}
