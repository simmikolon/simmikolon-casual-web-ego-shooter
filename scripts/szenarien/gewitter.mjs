// Gewitter am Rabenstein: ein Rad lädt sich auf, der Blitz schlägt ein, und das Wasser gibt ihn weiter – an den Spieler, an die Brut am
// Boden, nicht an Fliegendes und nicht an den, der oben steht. Dazu der Ruf des Rabenfürsten und das Bild bei Fürst und Finsternis.
import { lage } from './lib/trupp.mjs';

const W = ['gewitter.dueIn', 'gewitter.flash', 'gewitter.strikes', 'gewitter.hits', 'gewitter.kills', 'hp', 'enemies.length', 'brood.ownGoals'];
const START = ['frames', 20, 20];
/** Der Spieler steht im Wasser des ersten Rads (oder daneben), die Brut ringsum; dann lädt es sich auf */
const stell = (px, pz) => `(g) => {
  const r = g.gewitter.rods[0], A = g.arena;
  g.enemies.length = 0;
  g.hp = g.maxHp = 500;
  g.x = r.x + ${px}; g.z = r.z + ${pz}; g.y = A.surfaceAt(g.x, g.z);
  for (const [t, x, z] of [['grunt', 1.6, 0.4], ['brute', -1.8, 0.6], ['skull', 0, 2], ['imp', 5.5, 0]]) {
    const e = g.brood.spawn(t, r.x + x, r.z + z);
    e.state = 1;
    e.daze = 9;
  }
  r.t = 0;
  r.at = 1.2;
  return g.enemies.map((e) => [e.type, e.hp]);
}`;
export default [
  { name: 'gewitter: im Wasser', url: '?arena=rabenstein', watch: W, steps: [START, ['eval', stell(1.5, 1.5)], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['update', 60, 5], ['eval', lage()]] },
  { name: 'gewitter: daneben', url: '?arena=rabenstein', watch: W, steps: [START, ['eval', stell(6, 3)], ['update', 72, 12], ['frames', 3, 1], ['shot'], ['update', 60, 5], ['eval', lage()]] },
  { name: 'gewitter: der Fürst ruft', url: '?arena=rabenstein&bot&boss&t=5&gewitter&mut=dark', watch: W, steps: [['frames', 300, 30], ['shot'], ['frames', 300, 30], ['shot']] },
];
