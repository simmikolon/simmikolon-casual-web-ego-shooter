// Glöckner: läutet vor Zuhörern (und schweigt ohne), hält Abstand, rückt nach; er fällt im Ausholen
// („VERSTUMMT“) und in Ruhe, solange sein Bann noch wirkt; dazu ein Lauf gegen den Bot.
import { bis, faellt, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'kills', 'score', 'popup', 'popupT'];
const FRENZY = '(g) => g.enemies.map((e) => [e.type, Math.round(e.frenzy * 1000), Math.round(e.daze * 1000)])';
const START = ['frames', 30, 30];

export default [
  {
    name: 'glöckner: läutet, die Brut rast',
    url: '?arena=gruft&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['ringer', 7], ['ringer', 4, 1.5], ['grunt', 6, 0.4], ['brute', 6, -0.4], ['skull', 5, 2.6], ['thief', 6, 3], ['spitter', 7, -1.2]])], ['update', 260, 20], ['eval', FRENZY], ['frames', 2, 1], ['shot'], ['update', 500, 25], ['eval', lage()]],
  },
  {
    name: 'glöckner: fällt im Ausholen',
    url: '?arena=gruft&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['ringer', 7], ['grunt', 6, 0.4], ['brute', 6, -0.4], ['grunt', 5, 2.6]])], ['eval', bis("g.enemies.some((e) => e.type === 'ringer' && e.state === 2)")], ['eval', faellt('ringer')], ['eval', FRENZY], ['update', 240, 20], ['eval', lage()]],
  },
  {
    name: 'glöckner: fällt, solange der Bann wirkt',
    url: '?arena=beinhaus&waffe=aus',
    watch: W,
    steps: [START, ['eval', trupp([['ringer', 7], ['grunt', 6, 0.4], ['revenant', 6, -0.4], ['imp', 5, 2.6]])], ['eval', bis('g.enemies.some((e) => e.frenzy > 0)')], ['update', 40, 20], ['eval', faellt('ringer')], ['eval', FRENZY], ['update', 240, 20], ['eval', lage()]],
  },
  { name: 'glöckner: niemand hört zu', url: '?arena=gruft&nur=ringer&waffe=aus', watch: W, steps: [START, ['eval', trupp([['ringer', 12], ['ringer', 3, 2]])], ['update', 400, 25], ['eval', lage()]] },
  { name: 'glöckner: gegen den Bot', url: '?arena=krypta&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['ringer', 7], ['ringer', 7, 3], ['grunt', 6, 1], ['grunt', 6, -1], ['skull', 6, 2]], { hp: 0, leben: 12 })], ['frames', 400, 25], ['shot']] },
];
