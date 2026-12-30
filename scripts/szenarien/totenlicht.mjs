// Totenlicht (Walstatt): Der Strahl streicht über Spieler und Brut, wer im Schatten steht, bleibt heil, ein Schub trägt hindurch; die Jagd mit Horn,
// Suche und Ende, vom Fürsten gerufen; zwischen den Wellen tut er niemandem etwas. Dazu Bilder: der Strahl auf dem Strand, im Bauch, bei Finsternis.
import { gilt, ruhe } from './lib/trupp.mjs';

const W = ['hp', 'fanal.phase', 'fanal.ang', 'fanal.power', 'fanal.glare', 'fanal.bites', 'fanal.crusts', 'fanal.hunts', 'snow.numb'];
const START = ['frames', 30, 30];
const url = '?arena=walstatt';
/** der Spieler auf einen Fleck; der Strahl steht o Bogenmaß vor ihm, voll aufgedreht */
const strahl = (x, z, o) => `(g) => { g.x = ${x}; g.z = ${z}; g.y = g.arena.groundAt(g.x, g.z); g.hp = g.maxHp = 500; g.iframes = 0; const f = g.arena.def.fanal; g.fanal.power = 1; g.fanal.ang = Math.atan2(g.z - f.z, g.x - f.x) - ${o}; return g.fanal.bare(g.x, g.z, g.y); }`;
const SCHUB = '{ mx: 0, mz: 1, turn: 0, fire: false, alt: false, dash: true }';

export default [
  {
    name: 'totenlicht: er streicht über einen hinweg',
    url,
    watch: W,
    steps: [
      START, ['eval', ruhe], ['eval', strahl(50, 55, 0.4)], ['eval', "(g, h) => { for (let i = 0; i < 5; i++) { const e = h.call('brood.spawn|spawn', ['grunt', 'brute', 'skull', 'bloater', 'wraith'][i], g.x + 2 + i, g.z - 2); e.state = 1; } return g.enemies.length; }"],
      ['update', 120, 10], ['eval', gilt('g.fanal.bites === 1 && g.fanal.crusts > 0 && g.hp < 500', '[g.fanal.bites, g.fanal.crusts, g.hp]')], ['frames', 2, 1], ['shot'],
    ],
  },
  { name: 'totenlicht: im Bauch des Leviathans', url, watch: W, steps: [START, ['eval', ruhe], ['eval', strahl(36, 45, 0.3)], ['update', 120, 10], ['eval', gilt('g.fanal.bites === 0 && !g.fanal.bare(g.x, g.z, g.y)', 'g.fanal.bites')], ['frames', 2, 1], ['shot']] },
  { name: 'totenlicht: im Schub hindurch', url, watch: W, steps: [START, ['eval', ruhe], ['eval', strahl(50, 55, 0.14)], ['eval', `(g) => { for (let i = 0; i < 12; i++) g.update(1 / 60, ${SCHUB}); return [g.fanal.bites, g.dash.count]; }`], ['eval', gilt('g.fanal.bites === 0', 'g.fanal.bites')]] },
  {
    name: 'totenlicht: die Jagd',
    url,
    watch: W,
    steps: [
      START, ['eval', ruhe], ['eval', strahl(46, 58, 1.2)], ['eval', '(g) => { g.fanal.start(4, 7); return g.fanal.dueIn; }'], ['update', 30, 10], ['eval', gilt('g.fanal.shelter !== null', 'g.fanal.shelter')], ['frames', 20, 5], ['shot'],
      ['update', 560, 20], ['eval', gilt('g.fanal.bites > 2', 'g.fanal.bites')], ['frames', 2, 1], ['shot'], ['update', 180, 20], ['eval', gilt('g.fanal.phase === 0 && g.fanal.cool > 0', '[g.fanal.phase, g.fanal.cool]')],
    ],
  },
  { name: 'totenlicht: in der Pause ist Ruhe', url, watch: W, steps: [START, ['eval', "(g) => { g.enemies.length = 0; g.director.phase = 'rest'; g.director.restT = 1e9; return g.director.resting; }"], ['eval', strahl(50, 55, 0.2)], ['update', 60, 10], ['eval', gilt('g.fanal.bites === 0 && !g.fanal.live', '[g.fanal.bites, g.fanal.power]')]] },
  { name: 'totenlicht: der Bot sucht Schatten', url: url + '&bot&t=6&totenlicht=9', watch: W, steps: [['frames', 200, 20], ['shot'], ['frames', 300, 20], ['shot'], ['frames', 400, 50]] },
  { name: 'totenlicht: mit Fürst und Finsternis', url: url + '&bot&boss&t=5&totenlicht=12&mut=dark', watch: W, steps: [['frames', 300, 30], ['shot'], ['frames', 300, 30], ['shot']] },
];
