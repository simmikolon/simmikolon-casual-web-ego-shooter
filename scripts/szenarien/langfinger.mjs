// Langfinger: schleicht herein, zählt seine Beute, schreckt auf (Nähe, Treffer, Zeit), flieht auf
// wechselnden Wegen, wird hektisch und entwischt; erlegt lässt er den Sack; morsch (brittle) hält er
// weniger aus; dazu der Takt der Regie (kommt mit der Welle) und ein Lauf gegen den Bot.
import { faellt, lage, trupp, gilt } from './lib/trupp.mjs';

const W = ['hp', 'thief.seen|thiefSeen', 'thief.kills|thiefKills', 'thief.wave|thiefWave', 'thief.due|thiefIn', 'thief.plan|thiefPlan', 'thief.jingle|thiefStep', 'notes.last|popup', 'pickups.length'];
const START = ['frames', 30, 30];
const komm = "(g, h) => { g.hp = g.maxHp = 1e6; g.enemies.length = 0; const e = h.call('thief.appear|spawnThief'); return [e.type, e.hp, Math.round(e.x * 10), Math.round(e.z * 10)]; }";

export default [
  { name: 'langfinger: kommt, flieht, entwischt', url: '?arena=gruft&waffen=alt', watch: W, steps: [START, ['eval', komm], ['frames', 2, 1], ['shot'], ['update', 1300, 25], ['eval', lage()]] },
  { name: 'langfinger: aufgeschreckt durch Nähe und Treffer', url: '?arena=krypta', watch: W, steps: [START, ['eval', trupp([['thief', 3], ['thief', 9, 2], ['thief', 9, 4]])], ['eval', '(g) => { const e = g.enemies[1]; g.damage(e, 1, 1, 0, e.x, e.y + 0.5, e.z, false); return e.hp; }'], ['update', 400, 20], ['eval', lage()], ['eval', faellt('thief')], ['update', 60, 10]] },
  {
    name: 'langfinger: morsch, und die Regie schickt ihn',
    url: '?arena=gruft&waffen=alt',
    watch: W,
    steps: [START, ['eval', "(g, h) => { h.call('rules.setMutator|director.setMutator|setMutator', 'brittle'); g.hp = g.maxHp = 1e6; g.enemies.length = 0; return 1; }"], ['eval', komm], ['update', 60, 20], ['eval', "(g) => { const o = g.thief && typeof g.thief === 'object' ? [g.thief, 'due'] : [g, 'thiefIn']; o[0][o[1]] = 0.5; return 1; }"], ['update', 200, 20], ['eval', lage('thief')]],
  },
  { name: 'langfinger: mit der Welle', url: '?arena=gruft&waffen=alt&bot&welle=9&t=18', watch: W, steps: [['frames', 900, 60], ['eval', gilt('g.thief.seen > 0')], ['eval', lage('thief')]] },
  { name: 'langfinger: gegen den Bot', url: '?arena=beinhaus&bot&dieb', watch: W, steps: [['frames', 500, 25], ['shot']] },
];
