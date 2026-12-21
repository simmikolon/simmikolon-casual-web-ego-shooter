// Flut: Ertrinken (Spieler steht still in einer Senke), Phönix, Tod; Ende der Flut mitten im Stand
const intoHollow = (g) => {
  const A = g.arena;
  let best = null;
  for (let z = 1; z < 60; z += 0.5)
    for (let x = 1; x < 60; x += 0.5) {
      if ([[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([dx, dz]) => A.isSolid(x + dx, z + dz))) continue;
      const y = A.groundAt(x, z);
      if (y < 0.2 && !A.inWater(x, z) && (!best || Math.hypot(x - g.x, z - g.z) < Math.hypot(best.x - g.x, best.z - g.z))) best = { x, z, y };
    }
  g.x = best.x; g.z = best.z; g.y = best.y;
  return best;
};
const W = ['flood.level|flood', 'flood.phase|floodPhase', 'flood.t|floodT', 'flood.cool|floodCool', 'flood.soakT|tideT', 'flood.drownings|drownings', 'flood.dueIn|floodIn', 'flood.up|floodUp'];
export default [
  {
    name: 'flut: ertrinken, phönix, tod',
    url: '?arena=stufenstadt&bot&perk=phoenix',
    watch: W,
    steps: [['eval', String(intoHollow).replace(/^\(g\) =>/, '(g) =>')], ['eval', (g, h) => h.call('flood.start|startFlood')], ['update', 620, 20], ['update', 920, 40], ['eval', (g, h) => h.call('flood.start|startFlood')], ['update', 620, 20]],
  },
  {
    name: 'flut: endet mitten im Steigen und im Stand, Bilder dazu',
    url: '?arena=stufenstadt&bot',
    watch: W,
    steps: [
      ['eval', (g, h) => h.call('flood.start|startFlood')], ['frames', 220, 10], ['eval', (g, h) => h.call('flood.end|endFlood')], ['frames', 100, 10], ['shot'],
      ['frames', 900, 60], ['eval', (g, h) => h.call('flood.start|startFlood')], ['frames', 300, 10], ['shot'], ['eval', (g, h) => h.call('flood.end|endFlood')], ['eval', (g, h) => h.call('flood.end|endFlood')], ['frames', 90, 10], ['shot'],
    ],
  },
];
