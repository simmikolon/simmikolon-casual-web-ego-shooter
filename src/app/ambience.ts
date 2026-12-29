// Der Klang der Arena je Bild: Wasserfälle, Sturm, Glut, Labor und Nebel – und die Motoren, die in den Menüs schweigen.
import type { App } from './app';

export function ambience(app: App): void {
  const { audio, inTitle } = app;
  // die Wasserfälle rauschen, je näher man ihnen steht (im Titel: wie vom Altar aus)
  audio.setFalls(app.mode === 'paused' || app.mode === 'settings' ? 0 : inTitle ? app.game.fallVol * 0.6 : app.game.fallVol);
  // über der Sturmfeste regnet und stürmt es: draußen hell und laut, unter Dach dumpf
  // (über der Frostwarte und der Hölle fällt kein Regen: dort heult nur der Wind)
  const hell = app.game.arena.hasEmbers;
  const drizzle = app.game.arena.def.rain === true;
  // über der Totenuhr schlägt es mit den Stunden um: mal regnet es, mal heult nur der Wind
  const { watch } = app.game.arena.def;
  const { rain } = app.game.watch.autumn.now;
  const weather = app.game.arena.hasStorm || app.game.arena.hasSnow || hell || drizzle || watch !== undefined;
  const quiet = app.mode === 'paused' || app.mode === 'settings';
  audio.setStorm(!weather || quiet ? 0 : inTitle ? 0.6 : hell ? 0.3 + 0.7 * app.game.hell.fury : drizzle ? 0.55 : watch ? 0.35 + 0.55 * rain : 1, app.game.stormRoof, drizzle ? 0.2 : app.game.gust, app.game.arena.hasSnow || hell || (watch !== undefined && rain < 0.05));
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
}
