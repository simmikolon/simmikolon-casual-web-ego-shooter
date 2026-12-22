// Basilisk: rückt an, hält Abstand, starrt und brennt; der Blick bricht (Spieler außer Sicht); Dickes im
// Weg fängt ihn ab (Rest Leben, Tod, Gleißschild); auf Stufen; Raserei; der Spieler stirbt im Blick.
import { bis, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'basilisk.broken|gazesBroken', 'basilisk.stareVol|stareVol', 'basilisk.stareK|stareK', 'basilisk.gazes.length|gazes.length', 'brood.ownGoals|ownGoals'];
const START = ['frames', 30, 30];
const STARRT = "g.enemies.some((e) => e.type === 'basilisk' && e.state === 2)";
const fort = '(g) => { const A = g.arena, e = g.enemies[0]; for (let r = 2; r < 14; r += 0.5) for (let a = 0; a < 6.2; a += 0.3) { const x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r; if (x > 1 && z > 1 && x < A.w - 1 && z < A.h - 1 && !A.isSolid(x, z) && !A.los(e.x, e.z, x, z, A.shot)) { g.x = x; g.z = z; return [x, z]; } } return null; }';

export default [
  { name: 'basilisk: Abstand halten, starren, brennen', url: '?arena=gruft&nur=basilisk&waffe=aus', watch: W, steps: [START, ['eval', trupp([['basilisk', 12], ['basilisk', 3, 1.5], ['basilisk', 7, 3]])], ['update', 120, 10], ['frames', 2, 1], ['shot'], ['update', 600, 20], ['eval', lage()]] },
  { name: 'basilisk: der Blick bricht', url: '?arena=krypta&nur=basilisk&waffe=aus', watch: W, steps: [START, ['eval', trupp([['basilisk', 7]])], ['eval', bis(STARRT)], ['update', 20, 5], ['eval', fort], ['update', 120, 5], ['eval', lage()]] },
  {
    name: 'basilisk: die Brut fängt den Blick ab',
    url: '?arena=gruft&nur=grunt&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['basilisk', 8], ['brute', 4, 0, 'e.def = { ...e.def, speed: 0 };']])], ['eval', bis(STARRT)], ['update', 150, 5], ['frames', 2, 1], ['shot'], ['eval', '(g) => { const [b, o] = g.enemies; b.state = 1; b.t = b.cool = 0; o.ward = 1; return 1; }'], ['update', 200, 10], ['eval', '(g) => { const [b, o] = g.enemies; b.state = 1; b.t = b.cool = 0; o.hp = 3; return 1; }'], ['update', 200, 10], ['eval', lage()]],
  },
  { name: 'basilisk: Raserei', url: '?arena=gruft&nur=basilisk&waffe=aus', watch: W, steps: [START, ['eval', trupp([['basilisk', 7, 0, "e.mark = 'haste';"], ['basilisk', 7, 2, 'e.frenzy = 20;']])], ['update', 500, 20], ['eval', lage()]] },
  { name: 'basilisk: auf Stufen', url: '?arena=stufenstadt&nur=basilisk&waffe=aus', watch: W, steps: [START, ['eval', trupp([['basilisk', 7], ['basilisk', 9, 2], ['basilisk', 7, 4]], { sicht: false })], ['update', 600, 20], ['eval', lage()]] },
  { name: 'basilisk: der Spieler fällt', url: '?arena=gruft&nur=basilisk&waffe=aus', watch: W, steps: [START, ['eval', trupp([['basilisk', 6], ['basilisk', 6, 2]], { hp: 1 })], ['eval', '(g) => ((g.lives = 0), (g.enemies[1].cool = 0.5))'], ['update', 500, 10], ['eval', lage()]] },
  { name: 'basilisk: gegen den Bot', url: '?arena=beinhaus&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['basilisk', 8], ['basilisk', 8, 2], ['basilisk', 8, 4], ['brute', 4, 0]], { hp: 0, leben: 60 })], ['frames', 500, 25], ['shot']] },
];
