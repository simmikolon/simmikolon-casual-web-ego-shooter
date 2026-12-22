// Unke und Galle: Abstand halten, speien (im Freien, unter Gewölben, an Mauern, in Glut und Wasser);
// die Pfütze verätzt den Spieler (auch tödlich) und die Brut; Gallerte trinken sich voll und platzen
// giftig; zu viele Pfützen; Raureif; Raserei; der Bot weicht aus.
import { faellt, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'toad.globs.length|globs.length', 'toad.puddles.length|puddles.length', 'toad.bileT|bileT', 'toad.burns|acidBurns', 'brood.ownGoals|ownGoals', 'hurtLog.galle'];
const START = ['frames', 30, 30];
const lache = (n, r = 0) => `(g, h) => { let k = 0; for (let i = 0; i < ${n}; i++) { const a = i * 2.4, d = ${r} * Math.sqrt(i); const x = g.x + Math.cos(a) * d, z = g.z + Math.sin(a) * d; if (h.call('toad.pool|pool', x, z, g.arena.groundAt(x, z), 1.15, 5.5)) k++; } return k; }`;

export default [
  { name: 'unke: Abstand halten, speien', url: '?arena=gruft&nur=toad&waffe=aus', watch: W, steps: [START, ['eval', trupp([['toad', 11], ['toad', 3, 1.5], ['toad', 6.5, 3]])], ['update', 160, 10], ['frames', 2, 1], ['shot'], ['update', 600, 20], ['eval', lage()], ['frames', 2, 1], ['shot']] },
  { name: 'unke: unter Gewölben, durch Mauern, in die Glut', url: '?arena=krypta&nur=toad&waffe=aus', watch: W, steps: [START, ['eval', trupp([['toad', 6], ['toad', 8, 1.2], ['toad', 6, 2.4], ['toad', 8, 3.6], ['toad', 6, 4.8]])], ['update', 700, 20], ['eval', lage()]] },
  { name: 'unke: im Wasser und auf Stufen', url: '?arena=stufenstadt&nur=toad&waffe=aus', watch: W, steps: [START, ['eval', trupp([['toad', 6], ['toad', 8, 2], ['toad', 6, 4]], { sicht: false })], ['update', 700, 20], ['eval', lage()]] },
  { name: 'unke: Raserei und Raureif', url: '?arena=gruft&nur=toad&waffe=aus', watch: W, steps: [START, ['eval', trupp([['toad', 7, 0, "e.mark = 'haste';"], ['toad', 7, 2, 'e.frenzy = 20;']])], ['update', 200, 20], ['eval', '(g) => (g.frost = 2)'], ['update', 300, 20], ['eval', lage()]] },
  {
    name: 'galle: ätzt die Brut, Gallerte trinken sie',
    url: '?arena=gruft&nur=grunt&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['grunt', 3, 0, 'e.hp = 3;'], ['brute', 3, 1], ['slime', 3, 2], ['slimeS', 3, 3], ['toad', 3, 4]])], ['eval', lache(14, 0.9)], ['update', 200, 10], ['frames', 2, 1], ['shot'], ['eval', faellt('slime', 'e.toxic')], ['update', 60, 10], ['eval', faellt('slimeS', 'e.toxic')], ['update', 60, 10], ['eval', lache(6, 0.4)], ['update', 400, 20], ['eval', lage()]],
  },
  { name: 'galle: tödlich', url: '?arena=gruft&nur=grunt&waffe=aus', watch: W, steps: [START, ['eval', trupp([['toad', 6]], { hp: 9 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['eval', lache(1)], ['update', 200, 10]] },
  { name: 'unke: gegen den Bot', url: '?arena=beinhaus&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['toad', 8], ['toad', 8, 2], ['toad', 8, 4], ['slime', 5, 1]], { hp: 0, leben: 40 })], ['frames', 500, 25], ['shot']] },
];
