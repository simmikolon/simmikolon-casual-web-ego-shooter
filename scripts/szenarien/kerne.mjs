// Munitionskerne im Schuss: je Kern ein Lauf, in dem der Spieler auf feste Ziele feuert, dazu was seine
// Wirkung ausmacht – Splitterfächer, Kettenblitz, Brand durch alle hindurch (auch durch Tank und Klageschrei),
// Zersplittern in Kette, Sprengladung gegen Schild und Schrei, Geister (mehr als GHOST_MAX, ohne Ziel, mit
// sterbendem Ziel), Sägeblätter an Mauer, Kante, Tank und bis sie stumpf sind, Schlünde, die gefüttert werden
// und den Fürsten halten. Danach spielt je Kern der Bot weiter. Jeder Fall prüft selbst, ob geschah, was er
// zeigen soll (gilt, bis).
import { bis, gilt, halten, lage, ruhe, schrei, SCHREIE, trupp, zumTank, zurMauer } from './lib/trupp.mjs';

const G = "h.get('wisps.list.length|wisps.length')";
const B = "h.get('blades.list.length|blades.length')";
const V = "h.get('vortices.list.length|vortices.length')";
const S = "h.get('cores.shatters.length|shatters.length')";
const W = ['core', 'coreT', 'heat', 'level', 'hp', 'notes.last|popup', 'gun.cool|fireCool', 'gun.side|side', 'tracers.length', 'arcs.length', 'wisps.list.length|wisps.length', 'blades.list.length|blades.length', 'vortices.list.length|vortices.length', 'cores.shatters.length|shatters.length', 'boomCool'];
const START = ['frames', 20, 20];
const BILD = [['frames', 1, 1], ['shot']];
const still = "e.def = { ...e.def, speed: 0 };";
const lade = (k) => ['eval', `(g) => (g.giveCore('${k}'), g.core)`];
const heiss = ['eval', '(g) => { g.heat = 1; g.level = 6; g.overdrive = 30; return 1; }'];
/** drei hintereinander, zwei daneben */
const ZIELE = (extra = '', opt) => ['eval', trupp([['grunt', 4], ['grunt', 5.2, 0.03], ['brute', 6.5, -0.02], ['grunt', 5, 0.35], ['imp', 5.5, -0.4]].map(([t, d, a = 0]) => [t, d, a, still + extra]), opt)];
/** der gemeinsame Teil: feuern auf feste Ziele (kalt und mit glühenden Läufen), dann spielt der Bot */
const schuss = (k, pruef, wert) => ({
  name: 'kern: ' + k,
  url: '?arena=gruft&waffen=alt&bot',
  watch: W,
  steps: [
    START,
    ['eval', ruhe],
    lade(k),
    ZIELE(),
    ['eval', bis('g.tracers.length > 0 || ' + B + ' > 0', 30, 'fire: true')],
    ...BILD,
    ['eval', bis(pruef, 240, 'fire: true')],
    ['eval', gilt(pruef, wert)],
    ...BILD,
    ...Array.from({ length: 8 }, () => ['eval', halten(6)]),
    heiss,
    ...Array.from({ length: 12 }, () => ['eval', halten(5)]),
    ...BILD,
    ['eval', lage()],
    ['update', 160, 20],
    ['frames', 60, 15],
    ['shot'],
  ],
});

export default [
  schuss('split', 'g.enemies[0].hp < g.enemies[0].maxHp && g.tracers.length >= 5', 'g.tracers.length'),
  schuss('arc', 'g.arcs.some((a) => a.pts.length >= 9)', 'g.arcs.map((a) => a.pts.length)'),
  schuss('burn', 'g.enemies.filter((e) => e.burn > 2.5).length >= 3', 'g.enemies.map((e) => e.burn > 0)'),
  schuss('frost', 'g.enemies[0].chill > 0', 'g.enemies.map((e) => e.chill > 0)'),
  schuss('blast', 'g.enemies.filter((e) => e.hp < e.maxHp).length >= 2 && g.rings.length > 0'),
  schuss('ghost', 'g.enemies[0].hp < g.enemies[0].maxHp'),
  schuss('saw', 'g.enemies.filter((e) => e.hp < e.maxHp).length >= 3'),
  schuss('pull', V + ' > 0 && g.enemies.filter((e) => e.hp < e.maxHp).length >= 2'),
  {
    name: 'kern: Brand durch Klageschreie und Versuchstank',
    url: '?arena=labor&bot',
    watch: [...W, 'shots.list.length|shots.length', 'lab.tankBursts|tankBursts', 'shots.wailsShot|wailsShot'],
    steps: [
      START,
      ['eval', ruhe],
      ['eval', zumTank(5)],
      lade('burn'),
      ['eval', `(g) => { ${schrei(3)} ${schrei(2, 0.05)} ${schrei(1.4, 0.3)} return ${SCHREIE}; }`],
      ['eval', bis("h.get('shots.wailsShot|wailsShot') >= 2", 60, 'fire: true')],
      ...BILD,
      ['eval', bis("h.get('lab.tankBursts|tankBursts') > 0", 200, 'fire: true')],
      ['update', 60, 10],
    ],
  },
  {
    name: 'kern: Frost, die Kette der Splitter',
    url: '?arena=gruft&waffen=alt&bot',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      lade('frost'),
      ['eval', trupp([['grunt', 4], ['grunt', 5, 0.15], ['grunt', 5.5, -0.15], ['grunt', 6.5, 0.05], ['brute', 5.6, 0.3], ['imp', 5, -0.3], ['imp', 6, 0.2]].map(([t, d, a = 0]) => [t, d, a, still + " e.hp = e.maxHp = e.type === 'brute' ? 300 : 0.6;"]))],
      ['eval', bis(S + ' > 0', 60, 'fire: true')],
      ...BILD,
      ['update', 60, 2],
      ['eval', gilt('g.kills >= 3', 'g.kills')],
      ['eval', lage()],
      // Raureif: auch wer nur dadurch erstarrt ist, zersplittert
      ZIELE(' e.hp = 1;'),
      ['eval', '(g) => { g.frost = 5; g.damage(g.enemies[2], 99, 1, 0, g.enemies[2].x, 1, g.enemies[2].z, true); return 1; }'],
      ['eval', gilt(S + ' === 1')],
      ['update', 60, 5],
    ],
  },
  {
    name: 'kern: Spreng gegen Schilde, Schreie, Tank und Wand',
    url: '?arena=labor&bot',
    watch: [...W, 'lab.tankBursts|tankBursts', 'shots.wailsShot|wailsShot'],
    steps: [
      START,
      ['eval', ruhe],
      ['eval', zumTank(6)],
      lade('blast'),
      ['eval', trupp([['grunt', 3.4, 0, 'e.ward = 3;'], ['grunt', 3.6, 0.5, 'e.ward = 3;'], ['brute', 4, -0.4]].map(([t, d, a, f = '']) => [t, d, a, still + f]))],
      ['eval', `(g) => { ${schrei(3.4, 0.9)} ${schrei(3, -0.9)} return ${SCHREIE}; }`],
      ['eval', bis("h.get('shots.wailsShot|wailsShot') >= 1 && g.enemies[0].ward <= 0", 90, 'fire: true')],
      ...BILD,
      ['eval', '(g) => ((g.enemies.length = 0), 0)'],
      ['eval', bis("h.get('lab.tankBursts|tankBursts') > 0", 200, 'fire: true')],
      ['eval', zurMauer(0.5)],
      ...Array.from({ length: 6 }, () => ['eval', halten(8)]),
      ...BILD,
      ['update', 60, 10],
    ],
  },
  {
    name: 'kern: mehr Geister als erlaubt, ohne Ziel, Ziel stirbt',
    url: '?arena=gruft&waffen=alt&bot',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      lade('ghost'),
      ['eval', trupp(Array.from({ length: 26 }, (_, i) => ['imp', 2.5 + (i % 5) * 1.1, i * 0.7, still + ' e.hp = 1;']))],
      ['eval', '(g) => { for (const e of [...g.enemies]) g.damage(e, 99, 0, 0, e.x, e.y + 0.3, e.z, true); return g.kills; }'],
      // (26 gefallen, aber höchstens GHOST_MAX Geister)
      ['eval', gilt(G + ' === 20', G)],
      ...BILD,
      ['update', 30, 5],
      // niemand mehr da: sie steigen auf und verwehen
      ['eval', gilt(G + ' === 20')],
      ['update', 40, 10],
      // zwei neue Ziele, eines davon stirbt unter ihnen weg; das andere hat bald genug Geister am Hals
      ['eval', trupp([['grunt', 6, 0.5, still + ' e.hp = 4;'], ['brute', 7, 2, still + ' e.hp = 9;']])],
      ['update', 8, 2],
      ['eval', '(g) => { const e = g.enemies[0]; const n = (g.wisps.list ?? g.wisps).filter((w) => w.target === e).length; if (!n) throw new Error("kein Geist jagt es"); g.damage(e, 99, 0, 0, e.x, e.y, e.z, false); return n; }'],
      ['update', 90, 3],
      ['eval', gilt('g.alive < 2 && ' + G + ' < 20', '[g.kills, g.alive, ' + G + ']')],
      ['update', 160, 20],
      ['eval', gilt(G + ' === 0')],
    ],
  },
  {
    name: 'kern: Sägeblätter an der Mauer, stumpf und zweimal am selben',
    url: '?arena=gruft&waffen=alt&bot',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      lade('saw'),
      ['eval', zurMauer(3)],
      ['eval', bis(B + ' > 0', 60, 'fire: true')],
      ['eval', bis("h.heard('sawBounce') >= 1", 60)],
      ...BILD,
      ['eval', bis(B + ' === 0', 200)],
      // mit der Nase an der Mauer: es fliegt von dort los, wo man steht, und zerspringt nach drei Abprallern
      ['eval', zurMauer(0.35, 0.05)],
      ['eval', bis(B + ' > 0', 60, 'fire: true')],
      ['eval', bis("h.heard('sawBounce') >= 5", 200)],
      ['update', 60, 10],
      // eine Reihe Ziele: nach sechs Schnitten ist es stumpf
      ['eval', '(g) => { (g.blades.list ?? g.blades).length = 0; const s = g.arena.def.start; g.place(s.x, s.z, s.yaw); return 0; }'],
      ['eval', trupp(Array.from({ length: 9 }, (_, i) => ['grunt', 2 + i * 0.5, 0, still]))],
      ['eval', bis(B + ' > 0', 90, 'fire: true')],
      ['eval', bis('(g.blades.list ?? g.blades).some((b) => b.cuts <= 1)', 90)],
      ['eval', bis(B + ' === 0', 90)],
      ['eval', lage()],
    ],
  },
  {
    name: 'kern: Sägeblätter über Treppen',
    url: '?arena=totenuhr&waffen=alt&bot',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      lade('saw'),
      ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [['eval', `(g) => (g.yaw = ${k} * 0.785, 0)`], ['eval', halten(14)]]),
      ['eval', gilt(B + ' >= 3 && (g.blades.list ?? g.blades).some((b) => Math.abs(b.y - g.y - 0.45) > 0.15)', '(g.blades.list ?? g.blades).map((b) => Math.round(b.y * 100))')],
      ...BILD,
      ['update', 150, 15],
    ],
  },
  {
    name: 'kern: Sägeblatt am Versuchstank',
    url: '?arena=labor&bot',
    watch: [...W, 'lab.tankBursts|tankBursts'],
    steps: [START, ['eval', ruhe], ['eval', zumTank(4)], lade('saw'), ['eval', bis("h.get('lab.tankBursts|tankBursts') > 0", 120, 'fire: true')], ...BILD, ['update', 90, 10]],
  },
  {
    name: 'kern: Schlünde füttern, der Fürst darin, das Ende',
    url: '?arena=gruft&waffen=alt&bot',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      lade('pull'),
      ['eval', trupp([['grunt', 5], ['brute', 5.6, 0.2], ['grunt', 7, -0.2], ['imp', 6.5, 0.3], ['skull', 5, -0.4], ['grunt', 5.2, 0.05, 'e.state = 0; e.t = 0;']])],
      ['eval', "(g, h) => { h.call('lord.appear|spawnBoss'); const b = g.boss, e = g.enemies[0]; b.state = 1; b.x = e.x + 0.5; b.z = e.z; return !!b; }"],
      ['eval', "(g, h) => { const e = g.enemies[0]; for (const [d, s] of [[0, 1], [0.6, 1], [0.6, 1.3], [0.6, 1], [0.6, 1], [0.6, 1], [40, 1]]) h.call('vortices.open|openVortex', e.x + d, e.z, s); return (g.vortices.list ?? g.vortices).map((v) => [Math.round(v.size * 100), Math.round(v.life * 100)]); }"],
      ['eval', gilt(V + ' === 2')],
      ['update', 40, 4],
      ...BILD,
      ['eval', bis(V + ' === 0', 300)],
      ['update', 40, 4],
      ['eval', lage()],
    ],
  },
  {
    name: 'kern: läuft ab, ruht neben der Sonderwaffe, Kills laden nach',
    url: '?arena=gruft&waffen=alt&bot',
    watch: [...W, 'arms.kind|arm', 'arms.ammo|armAmmo'],
    steps: [
      START,
      ['eval', ruhe],
      lade('arc'),
      ['eval', trupp([['grunt', 4], ['grunt', 5, 1], ['imp', 5, 2]].map(([t, d, a = 0]) => [t, d, a, still + ' e.hp = 1;']))],
      ['update', 60, 30],
      ['eval', "(g) => { const t = g.coreT; const e = g.enemies[0]; g.damage(e, 9, 0, 0, e.x, 1, e.z, true); if (!(g.coreT > t)) throw new Error('nicht nachgeladen'); return [t, g.coreT]; }"],
      ['eval', "(g, h) => { h.call('arms.take|takeArm', 'plasma'); return g.coreT; }"],
      ['update', 60, 30],
      ['eval', halten(1, 'swap: true')],
      ['eval', '(g) => ((g.coreT = 0.05), 0)'],
      ['eval', bis('!g.core', 20)],
      ['eval', gilt("h.heard('coreEnd') === 1")],
      ['update', 20, 10],
    ],
  },
];
