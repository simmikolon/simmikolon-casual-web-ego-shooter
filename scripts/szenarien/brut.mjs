// Die neue Brut (Grauen, Wichte, Schwarm) und die Balance von Pforten und Zorn: je Sippe ein Trupp
// neben dem Spieler mit Bot; Labor im Alarm mit Schwarm, Klageweibern, Feuerteufeln, Schinder (Strahl,
// Schranken, Tanks); Hölle im Funkensturm mit Schwarm und Wichten; Raketen gegen Klageschreie; später
// Zorn (Schaden und Heilung jenseits des Knicks); Pforten als schmaler, weiterer und voller Fächer.
const L = (p) => `lab.${p}|${p}`;
const W = ['foot.risen|risen', 'shots.wailsShot|wailsShot', 'flayer.hits|hookHits', 'basilisk.broken|gazesBroken', 'pyro.thrown|ballsThrown', 'pyro.hits|ballHits', 'pyro.kills|ballKills', 'bat.dives|stoopsMade', 'bat.bites|stoopBites', 'bat.shotDown|stoopsShot', 'brood.ownGoals|ownGoals', 'wrath', 'lord.kills|bossKills', 'hp', L('laserHits'), L('laserKills'), L('beamHits'), L('tankBursts'), 'hell.ignitions|ignitions'];

const spawn = (kinds, r = 5) => `(g, h) => {
  const A = g.arena;
  const out = [];
  ${JSON.stringify(kinds)}.forEach((t, i) => {
    const a = i * 0.9;
    let x = g.x + Math.cos(a) * ${r}, z = g.z + Math.sin(a) * ${r};
    if (A.isSolid(x, z)) { x = g.x + Math.cos(a) * 2; z = g.z + Math.sin(a) * 2; }
    if (A.isSolid(x, z)) { x = g.x; z = g.z; }
    const e = h.call('brood.spawn|spawn', t, x, z);
    out.push(e.type);
  });
  return out;
}`;
const run = (n, k) => [['frames', n, k]];

export default [
  { name: 'brut: Grauen im Beinhaus', url: '?arena=beinhaus&bot', watch: W, steps: [['frames', 60, 30], ['eval', spawn(['revenant', 'revenant', 'alb', 'basilisk', 'banshee', 'flayer'])], ...run(1200, 100), ['shot']] },
  { name: 'brut: Wichte in der Krypta', url: '?arena=krypta&bot', watch: W, steps: [['frames', 60, 30], ['eval', spawn(['imp', 'imp', 'imp', 'imp', 'imp', 'pyro', 'pyro'])], ...run(1200, 100), ['shot']] },
  { name: 'brut: Schwarm in der Sturmfeste', url: '?arena=sturmfeste&bot', watch: W, steps: [['frames', 60, 30], ['eval', spawn(['bat', 'bat', 'bat', 'bat', 'bat', 'bat'])], ...run(1200, 100), ['shot']] },
  {
    name: 'brut: Labor im Alarm',
    url: '?arena=labor&bot&alarm=4',
    watch: W,
    steps: [['frames', 60, 30], ['eval', spawn(['bat', 'bat', 'bat', 'bat', 'bat', 'banshee', 'banshee', 'pyro', 'pyro', 'flayer', 'revenant', 'alb', 'basilisk'])], ...run(900, 90), ['shot'], ['eval', "(g, h) => (h.call('lab.castSweep|castSweep'), 1)"], ...run(500, 100), ['shot']],
  },
  { name: 'brut: Hölle im Funkensturm', url: '?arena=hoelle&bot&funkensturm=4', watch: W, steps: [['frames', 60, 30], ['eval', spawn(['bat', 'bat', 'bat', 'bat', 'bat', 'imp', 'imp', 'imp', 'imp', 'basilisk', 'pyro'])], ...run(1200, 100), ['shot']] },
  { name: 'brut: Raketen gegen Klageschreie', url: '?arena=krypta&bot&waffe=rocket', watch: W, steps: [['frames', 60, 30], ['eval', spawn(['banshee', 'banshee', 'banshee', 'pyro'], 7)], ...run(900, 90), ['shot']] },
  { name: 'zorn: spät, jenseits des Knicks', url: '?arena=gruft&bot&t=60', watch: W, steps: [['frames', 30, 30], ['eval', "(g) => (typeof g.lord === 'object' ? (g.lord.kills = 8) : (g.bossKills = 8))"], ...run(1200, 100), ['shot']] },
  {
    name: 'pforten: Front, Übergang, Zange',
    url: '?arena=beinhaus&bot',
    watch: W,
    steps: [['frames', 30, 30], ['eval', '(g) => ((g.wave = 2), 2)'], ...run(500, 100), ['eval', '(g) => ((g.wave = 9), 9)'], ...run(500, 100), ['eval', '(g) => ((g.wave = 17), 17)'], ...run(500, 100), ['shot']],
  },
];
