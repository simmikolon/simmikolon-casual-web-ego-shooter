// Feuerteufel: rückt an, hält Abstand, wirft; der Feuerball trifft die Brut in seiner Bahn (Rest Leben,
// Tod, Gleißschild, getarnter Alb), Mauern, Boden und den Spieler; von der Terrasse; Raserei; der
// Spieler tot; der Bot in Bewegung (Vorhalt).
import { lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'pyro.thrown|ballsThrown', 'pyro.hits|ballHits', 'pyro.kills|ballKills', 'brood.ownGoals|ownGoals', 'popup'];
const START = ['frames', 30, 30];

export default [
  { name: 'feuerteufel: Abstand halten, werfen', url: '?arena=gruft&nur=pyro&waffe=aus', watch: W, steps: [START, ['eval', trupp([['pyro', 11], ['pyro', 3, 1.5], ['pyro', 6, 3]])], ['update', 200, 10], ['frames', 2, 1], ['shot'], ['update', 500, 20], ['eval', lage()]] },
  {
    name: 'feuerteufel: die Brut in der Bahn',
    url: '?arena=gruft&nur=grunt&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['pyro', 8], ['brute', 5, 0], ['grunt', 4, 0.15, 'e.hp = 2;'], ['pyro', 8, 2], ['grunt', 5, 2, 'e.ward = 1;'], ['pyro', 8, 4], ['alb', 5, 4]])], ['update', 400, 10], ['eval', lage()]],
  },
  { name: 'feuerteufel: Raserei', url: '?arena=gruft&nur=pyro&waffe=aus', watch: W, steps: [START, ['eval', trupp([['pyro', 7, 0, "e.mark = 'haste';"], ['pyro', 7, 2, 'e.frenzy = 20;']])], ['update', 500, 20], ['eval', lage()]] },
  { name: 'feuerteufel: auf Stufen', url: '?arena=stufenstadt&nur=pyro&waffe=aus', watch: W, steps: [START, ['eval', trupp([['pyro', 7], ['pyro', 9, 2], ['pyro', 7, 4]], { sicht: false })], ['update', 700, 20], ['eval', lage()]] },
  { name: 'feuerteufel: der Spieler fällt', url: '?arena=gruft&nur=pyro&waffe=aus', watch: W, steps: [START, ['eval', trupp([['pyro', 6], ['pyro', 6, 2]], { hp: 1 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['update', 500, 20], ['eval', lage()]] },
  { name: 'feuerteufel: gegen den Bot', url: '?arena=krypta&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['pyro', 8], ['pyro', 8, 2], ['pyro', 8, 4], ['grunt', 5, 1]], { hp: 0, leben: 40 })], ['frames', 500, 25], ['shot']] },
];
