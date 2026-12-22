// Schemen: schwebt im Bogen heran, löst sich auf und steht näher wieder da (auch auf Stufen und durch
// Mauern), greift zu und zehrt am Rausch – auch am vollen; schneller in Raserei; der Spieler tot.
import { lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'heat', 'popup', 'hurtLog.wraith'];
const START = ['frames', 30, 30];

export default [
  {
    name: 'schemen: schweben, auflösen, zugreifen',
    url: '?arena=gruft&nur=wraith&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['wraith', 9], ['wraith', 6, 2], ['wraith', 1, 4]])], ['eval', '(g) => (g.heat = 0.9)'], ['update', 200, 10], ['frames', 2, 1], ['shot'], ['update', 500, 20], ['eval', lage()]],
  },
  { name: 'schemen: Raserei', url: '?arena=gruft&nur=wraith&waffe=aus', watch: W, steps: [START, ['eval', trupp([['wraith', 9, 0, "e.mark = 'haste';"], ['wraith', 6, 2, 'e.frenzy = 20;']])], ['eval', '(g) => (g.heat = 0.5)'], ['update', 500, 20], ['eval', lage()]] },
  { name: 'schemen: durch Mauern', url: '?arena=krypta&nur=wraith&waffe=aus', watch: W, steps: [START, ['eval', trupp([['wraith', 14], ['wraith', 12, 1.5], ['wraith', 14, 3], ['wraith', 12, 4.5]], { sicht: false })], ['update', 700, 20], ['eval', lage()]] },
  { name: 'schemen: auf Stufen', url: '?arena=stufenstadt&nur=wraith&waffe=aus', watch: W, steps: [START, ['eval', trupp([['wraith', 10], ['wraith', 10, 2], ['wraith', 10, 4]], { sicht: false })], ['update', 700, 20], ['eval', lage()], ['frames', 2, 1], ['shot']] },
  { name: 'schemen: der Spieler fällt', url: '?arena=gruft&nur=wraith&waffe=aus', watch: W, steps: [START, ['eval', trupp([['wraith', 2], ['wraith', 6, 2]], { hp: 1 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['update', 500, 20], ['eval', lage()]] },
  { name: 'schemen: gegen den Bot', url: '?arena=beinhaus&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['wraith', 8], ['wraith', 8, 2], ['wraith', 8, 4]], { hp: 0, leben: 20 })], ['frames', 500, 25], ['shot']] },
];
