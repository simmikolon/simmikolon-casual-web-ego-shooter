// Häscher: umkreist, duckt sich, setzt; reißt um, was im Weg steht (verfehlt er den Spieler, steckt es
// den Schlag ein: Gleißschild, Tod, Rest Leben); Satz über die Glut und über Stufen; gegen eine Mauer;
// Raserei; der Spieler tot.
import { bis, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'brood.ownGoals|ownGoals', 'popup', 'hurtLog.leaper'];
const START = ['frames', 30, 30];
const weg = "(g) => { const f = g.yaw + 1.57; for (const d of [2, 1.5, 1]) { const x = g.x + Math.cos(f) * d, z = g.z + Math.sin(f) * d; if (!g.arena.isSolid(x, z)) { g.x = x; g.z = z; return d; } } return 0; }";
// der Häscher ist im Satz: der Spieler tritt zur Seite, in seine Bahn kommen drei von der Brut
const satz = [
  ['eval', trupp([['leaper', 5.5], ['grunt', 3, 0.1, 'e.hp = 2;'], ['grunt', 2.2, -0.1, 'e.ward = 1;'], ['brute', 3.8, 0], ['imp', 1.6, 0, 'e.hp = 1;']])],
  ['eval', bis("g.enemies.some((e) => e.type === 'leaper' && e.state === 5)")],
  ['eval', weg],
];

export default [
  { name: 'häscher: umkreisen und setzen', url: '?arena=gruft&nur=leaper&waffe=aus', watch: W, steps: [START, ['eval', trupp([['leaper', 5], ['leaper', 9, 2], ['leaper', 3, 4]])], ['update', 150, 10], ['frames', 2, 1], ['shot'], ['update', 500, 20], ['eval', lage()]] },
  { name: 'häscher: reißt die Brut um', url: '?arena=gruft&nur=grunt&waffe=aus', watch: W, steps: [START, ...satz, ['update', 60, 3], ['eval', lage()], ['update', 200, 20]] },
  { name: 'häscher: Raserei', url: '?arena=gruft&nur=leaper&waffe=aus', watch: W, steps: [START, ['eval', trupp([['leaper', 5, 0, "e.mark = 'haste';"], ['leaper', 6, 2, 'e.frenzy = 20;']])], ['update', 500, 20], ['eval', lage()]] },
  { name: 'häscher: über die Glut', url: '?arena=krypta&nur=leaper&waffe=aus', watch: W, steps: [START, ['eval', trupp([['leaper', 5.5], ['leaper', 5.5, 1.2], ['leaper', 5.5, 2.4], ['leaper', 5.5, 3.6], ['leaper', 5.5, 4.8]])], ['update', 700, 20], ['eval', lage()]] },
  { name: 'häscher: über Stufen', url: '?arena=stufenstadt&nur=leaper&waffe=aus', watch: W, steps: [START, ['eval', trupp([['leaper', 5], ['leaper', 7, 2], ['leaper', 5, 4]], { sicht: false })], ['update', 700, 20], ['eval', lage()]] },
  { name: 'häscher: der Spieler fällt', url: '?arena=gruft&nur=leaper&waffe=aus', watch: W, steps: [START, ['eval', trupp([['leaper', 5], ['leaper', 5, 2], ['grunt', 3, 0]], { hp: 1 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['update', 400, 10], ['eval', lage()]] },
  { name: 'häscher: gegen den Bot', url: '?arena=krypta&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['leaper', 6], ['leaper', 6, 2], ['leaper', 6, 4], ['grunt', 3, 1]], { hp: 0, leben: 30 })], ['frames', 500, 25], ['shot']] },
];
