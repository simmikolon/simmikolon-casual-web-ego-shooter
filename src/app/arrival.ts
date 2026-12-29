// Die Ankunft: wer eine Partie beginnt, steht erst ein paar Sekunden in der stillen Arena, ehe die erste Welle kommt.
// In den ersten Partien blenden sich dabei die wichtigsten Griffe ein, passend zum Gerät in der Hand. Was die Arena
// daraus macht (Name, Uhr, Banner), steht in ArenaRules.prelude.
import { RIFT } from '../game/ai/rifts';
import { ARRIVAL_NEW, ARRIVAL_TIME, ARRIVAL_TIME_NEW } from '../game/data/waves';
import type { Hint } from '../game/notes';
import { CYAN } from '../hud/kit';
import type { App } from './app';
import { store } from './store';

export function arrive(app: App): void {
  // (für Bot und Zoo geht es sofort los: an ihren Partien hängen Rauchtest und Balance; in Turm und Überfall ist es ohnehin erst still)
  if (app.bot || app.zoo || app.kind !== 'arena') return;
  const times = store.get('ankunft', 0);
  if (times >= ARRIVAL_NEW) {
    app.game.rules.prelude(ARRIVAL_TIME, []);
    return;
  }
  store.set('ankunft', times + 1);
  const { touch, pad } = app.input;
  const half = ARRIVAL_TIME_NEW / 2;
  const hints: Hint[] = [
    { title: 'LAUFEN UND ZIELEN', tip: touch ? 'LINKS LÄUFST DU - RECHTS ZIELST UND FEUERST DU' : pad ? 'MIT DEN STICKS - RT FEUERT' : 'WASD UND MAUS - LINKSKLICK FEUERT', col: CYAN, time: half },
    { title: 'SCHUB', tip: (touch ? 'KNOPF RECHTS' : pad ? 'A' : 'SHIFT') + ' - NICHTS TRIFFT DICH, UND DU RAMMST, WER IM WEG STEHT', col: CYAN, time: half },
    // (steht da, wenn der erste Dunst aufsteigt)
    { title: 'VIOLETTER DUNST', tip: 'DORT KOMMT DIE BRUT HERVOR - DAS RADAR ZEIGT DIE STELLEN', col: RIFT, time: 4.5 },
  ];
  app.game.rules.prelude(ARRIVAL_TIME_NEW, hints);
}
