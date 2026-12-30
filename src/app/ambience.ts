// Der Klang der Arena je Bild: Wasserfälle, Sturm, Glut, Labor und Nebel – und die Motoren, die in den Menüs schweigen.
import type { App } from './app';

/** Die Brandung der Walstatt: Welle um Welle, im Norden laut, am Spülsaum nur noch ein Raunen */
function surf(app: App): number {
  const { arena, time, z } = app.game;
  if (!arena.fanal) return 0;
  const swell = (0.5 + 0.5 * Math.sin(time * 0.62)) * (0.7 + 0.3 * Math.sin(time * 0.23 + 1));
  return (0.07 + 0.3 * swell ** 2) * (1 - 0.72 * (z / arena.h));
}

export function ambience(app: App): void {
  const { audio, inTitle } = app;
  // die Wasserfälle rauschen, je näher man ihnen steht (im Titel: wie vom Altar aus)
  audio.setFalls(app.mode === 'paused' || app.mode === 'settings' ? 0 : inTitle ? app.game.fallVol * 0.6 : Math.max(app.game.fallVol, surf(app)));
  // über der Sturmfeste regnet und stürmt es: draußen hell und laut, unter Dach dumpf
  // (über der Frostwarte und der Hölle fällt kein Regen: dort heult nur der Wind)
  const hell = app.game.arena.hasEmbers;
  const drizzle = app.game.arena.def.rain === true;
  // (und über der Walstatt geht nur der Seewind)
  const strand = app.game.arena.fanal !== null;
  const weather = app.game.arena.hasStorm || app.game.arena.hasSnow || hell || drizzle || strand;
  const quiet = app.mode === 'paused' || app.mode === 'settings';
  audio.setStorm(!weather || quiet ? 0 : inTitle ? 0.6 : hell ? 0.3 + 0.7 * app.game.hell.fury : drizzle ? 0.55 : strand ? 0.4 : 1, app.game.stormRoof, drizzle ? 0.2 : app.game.gust, app.game.arena.hasSnow || hell || strand);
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
