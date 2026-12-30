// Das Relikt mit jedem Kern (weapons/relic.ts): je Kern und Stufe ein Lauf, in dem der Spieler auf feste Ziele feuert, dazu mit
// seinem Meistersegen und mit dem Zwilling; ohne Kern jede Stufe. Danach spielt der Bot weiter. Dazu Sägeblätter an der Mauer,
// stumpf und über Treppen, Kerne gegen Klageschreie, Sprengladungen gegen Schilde und wie die Stufe mit dem Rausch fällt.
// Jeder Fall prüft selbst, ob geschah, was er zeigen soll (gilt, bis).
import { bis, gilt, halten, lage, ruhe, schrei, SCHREIE, trupp, zurMauer } from './lib/trupp.mjs';

const R = 'g.rules.relic';
const B = 'g.blades.list.length';
const W = ['core', 'heat', 'level', 'hp', 'rules.relic.stufe', 'rules.relic.kern', 'rules.relic.log.shots', 'gun.muzzle', 'tracers.length', 'arcs.length', 'bolts.list.length', 'blades.list.length', 'cores.fuses.length'];
const START = ['frames', 20, 20];
const BILD = [['frames', 1, 1], ['shot']];
const still = 'e.def = { ...e.def, speed: 0 };';
const lade = (k) => ['eval', `(g) => (g.giveCore('${k}'), g.core)`];
/** drei hintereinander, zwei daneben */
const ZIELE = (extra = '') => ['eval', trupp([['grunt', 3], ['grunt', 3.9, 0.03], ['brute', 5, -0.02], ['grunt', 3.6, 0.35], ['imp', 4, -0.4]].map(([t, d, a = 0]) => [t, d, a, still + extra]))];
const getroffen = (n) => `g.enemies.filter((e) => e.hp < e.maxHp).length >= ${n}`;

/** der gemeinsame Teil: feuern auf feste Ziele, laden, weiterfeuern, dann spielt der Bot */
const schuss = (kern, wuchs, pruef, perk = '') => ({
  name: `kern: ${kern || 'leer'}, Stufe ${wuchs}${perk ? ', ' + perk : ''}`,
  url: `?arena=gruft&bot&wuchs=${wuchs}${kern ? '&kern=' + kern : ''}${perk ? '&perk=' + perk : ''}`,
  watch: W,
  steps: [
    START,
    ['eval', ruhe],
    ZIELE(),
    ['eval', bis(`${R}.log.shots > 0`, 90, 'fire: true')],
    ...BILD,
    ['eval', bis(pruef, 300, 'fire: true')],
    ...BILD,
    ...Array.from({ length: 12 }, () => ['eval', halten(6)]),
    ...BILD,
    ['eval', lage()],
    ['update', 120, 20],
    ['frames', 60, 15],
    ['shot'],
  ],
});

const PRUEF = {
  arc: 'g.arcs.length > 0 && ' + getroffen(2),
  blast: getroffen(2),
  plasma: 'g.enemies[0].hp < g.enemies[0].maxHp',
  saw: getroffen(2),
  burn: 'g.enemies.filter((e) => e.burn > 0).length >= 2',
  lead: 'g.enemies[0].hp < g.enemies[0].maxHp',
};

export default [
  ...[1, 2, 3].map((n) => schuss('', n, 'g.enemies[0].hp < g.enemies[0].maxHp')),
  ...Object.entries(PRUEF).flatMap(([k, p]) => [2, 3, 4].map((n) => schuss(k, n, p))),
  ...Object.entries(PRUEF).filter(([k]) => k !== 'plasma').map(([k, p]) => schuss(k, 4, p, 'twin')),
  {
    name: 'kern: Brand und Sprengladung gegen Klageschreie und Schilde',
    url: '?arena=gruft&bot&wuchs=3',
    watch: [...W, 'shots.list.length', 'shots.wailsShot'],
    steps: [
      START,
      ['eval', ruhe],
      ...['burn', 'blast'].flatMap((k, i) => [
        lade(k),
        ZIELE(' e.ward = 2;'),
        ['eval', `(g) => { ${schrei(3)} ${schrei(2, 0.05)} ${schrei(1.4, 0.3)} return ${SCHREIE}; }`],
        ['eval', bis(`g.shots.wailsShot > ${i}`, 120, 'fire: true')],
        ...BILD,
        ['eval', bis('g.enemies[0].ward <= 0 && g.enemies[0].hp < g.enemies[0].maxHp', 400, 'fire: true')],
        ['update', 40, 10],
      ]),
    ],
  },
  {
    name: 'kern: Sägeblätter an der Mauer und stumpf',
    url: '?arena=gruft&bot&kern=saw&wuchs=3',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', zurMauer(3)],
      ['eval', bis(B + ' > 0', 90, 'fire: true')],
      ['eval', bis("h.heard('sawBounce') >= 1", 90)],
      ...BILD,
      ['eval', bis(B + ' === 0', 400)],
      // eine Reihe Ziele: nach einigen Schnitten ist es stumpf
      ['eval', '(g) => { const s = g.arena.def.start; g.place(s.x, s.z, s.yaw); return 0; }'],
      ['eval', trupp(Array.from({ length: 9 }, (_, i) => ['grunt', 2 + i * 0.5, 0, still]))],
      ['eval', bis(B + ' > 0', 90, 'fire: true')],
      ['eval', bis(B + ' === 0', 400)],
      ['eval', lage()],
    ],
  },
  {
    name: 'kern: Sägeblätter über Treppen',
    url: '?arena=klamm&bot&kern=saw&wuchs=3',
    watch: W,
    steps: [START, ['eval', ruhe], ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [['eval', `(g) => (g.yaw = ${k} * 0.785, 0)`], ['eval', halten(24)]]), ['eval', gilt("h.heard('sawBounce') >= 1")], ...BILD, ['update', 150, 15]],
  },
  {
    // die Stufe folgt dem Rausch: hinauf, und wenn er verfliegt, nach und nach wieder hinab
    name: 'kern: wachsen und wieder schrumpfen',
    url: '?arena=gruft&bot',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      lade('arc'),
      ['eval', '(g) => ((g.cleared = 4), g.addHeat(1), g.heat)'],
      ['eval', bis(`${R}.stufe === 4`, 240)],
      ...BILD,
      ['eval', '(g) => ((g.heat = 0), (g.sinceKill = 99), 0)'],
      ['eval', bis(`${R}.stufe === 1`, 3000)],
      ...BILD,
    ],
  },
];
