// Klageweib: rückt an, hält Abstand, holt Luft und schreit; schweigt, solange ihr letzter Schrei noch
// jagt; schneller in Raserei; der Spieler außer Sicht oder tot; der Bot schießt die Schreie ab.
import { bis, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'shots.list.length|shots.length', 'hurtLog.banshee', 'shots.wailsShot|wailsShot'];
const START = ['frames', 30, 30];
const SCHREI = "(g.shots.list ?? g.shots).some((s) => s.kind === 7)";

export default [
  {
    name: 'klageweib: Abstand halten, schreien',
    url: '?arena=gruft&nur=banshee&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['banshee', 11], ['banshee', 3.5, 1.5], ['banshee', 7, 3]])], ['update', 200, 10], ['frames', 2, 1], ['shot'], ['update', 700, 25], ['eval', lage()]],
  },
  {
    name: 'klageweib: schweigt, solange der Schrei jagt',
    url: '?arena=gruft&nur=banshee&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['banshee', 9]])], ['eval', bis(SCHREI)], ['eval', "(g) => { const e = g.enemies[0]; e.state = 1; e.t = 0; e.cool = 0; return 1; }"], ['update', 60, 5], ['eval', lage()], ['update', 300, 20]],
  },
  {
    name: 'klageweib: Raserei',
    url: '?arena=gruft&nur=banshee&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['banshee', 8, 0, "e.mark = 'haste';"], ['banshee', 8, 2, 'e.frenzy = 20;']])], ['update', 600, 20], ['eval', lage()]],
  },
  { name: 'klageweib: hinter Mauern', url: '?arena=krypta&nur=banshee&waffe=aus', watch: W, steps: [START, ['eval', trupp([['banshee', 14, 0], ['banshee', 14, 2], ['banshee', 14, 4]], { sicht: false })], ['update', 600, 20], ['eval', lage()]] },
  { name: 'klageweib: der Spieler fällt', url: '?arena=gruft&nur=banshee&waffe=aus', watch: W, steps: [START, ['eval', trupp([['banshee', 6], ['banshee', 6, 2]], { hp: 1 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['update', 600, 20], ['eval', lage()]] },
  { name: 'klageweib: gegen den Bot', url: '?arena=krypta&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['banshee', 8], ['banshee', 8, 2], ['banshee', 8, 4]], { hp: 0, leben: 60 })], ['frames', 500, 25], ['shot']] },
];
