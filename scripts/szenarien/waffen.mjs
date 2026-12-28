// Sonderwaffen: je Waffe ein Lauf auf feste Ziele, bis sie leer ist und verschwindet, mit Schwerem Kaliber und
// Bildern; dazu Flinte gegen Wiedergänger, Klageschrei und Tank, die Kettensäge am Versuchstank und am Fürsten,
// Granaten, die von Mauer und Boden abspringen, Plasma gegen Schilde, die Rakete im Volltreffer und an der Wand,
// alle Geschosse über Höhenstufen; Fund und Vorrat (dieselbe Waffe noch einmal, schultern, der Beutel, was
// liegen bleibt, tot). Jeder Fall prüft selbst, ob geschah, was er zeigen soll (gilt, bis).
import { bis, gilt, halten, lage, ruhe, schrei, SCHREIE, trupp, zumTank, zurMauer } from './lib/trupp.mjs';

const AMMO = "h.get('arms.ammo|armAmmo')";
const M = "h.get('missiles.list.length|missiles.length')";
const TANKS = "h.get('lab.tankBursts|tankBursts')";
const W = ['arms.kind|arm', 'arms.ammo|armAmmo', 'arms.out|armOut', 'arms.up|armUp', 'arms.t|armT', 'arms.kick|armKick', 'arms.spin|armSpin', 'arms.cool|armCool', 'arms.pumped|armPumped', 'arms.sawRev|sawRev', 'arms.sawBite|sawBite', 'missiles.list.length|missiles.length', 'gun.muzzle|muzzle', 'gun.flashIdx|flashIdx', 'hp', 'heat', 'notes.last|popup', 'pickups.length'];
const START = ['frames', 20, 20];
const BILD = [['frames', 1, 1], ['shot']];
const still = "e.def = { ...e.def, speed: 0 };";
const url = '?arena=gruft&waffen=alt&bot';
const nimm = (k) => ['eval', `(g, h) => { h.call('arms.take|takeArm', '${k}'); return ${AMMO}; }`];
const vorrat = (n) => ['eval', `(g) => { if (typeof g.arms === 'object') g.arms.ammo = ${n}; else g.armAmmo = ${n}; return ${n}; }`];
const oben = ['eval', bis("h.get('arms.up|armUp') > 0.85", 60)];
const ZIELE = (extra = '') => ['eval', trupp([['grunt', 3.4], ['grunt', 4.6, 0.04], ['brute', 5.6, -0.03], ['grunt', 4.4, 0.4], ['imp', 4.8, -0.35]].map(([t, d, a = 0]) => [t, d, a, still + extra]))];
/** für die Säge: sie rücken nach, sonst stößt der erste Schnitt sie aus der Reichweite */
const NAH = ['eval', trupp([['grunt', 1.6], ['grunt', 1.8, 0.6], ['brute', 2.6, -0.2], ['grunt', 1.8, -0.7], ['imp', 2, 0.3], ['spitter', 3, 2.5]])];

/** der gemeinsame Teil: feuern auf feste Ziele, mit Schwerem Kaliber und vollem Rausch, bis sie leer ist */
const waffe = (k, pruef, { ziele = ZIELE(), rest = 3 } = {}) => ({
  name: 'waffe: ' + k,
  url: `${url}&waffe=${k}`,
  watch: W,
  steps: [
    START,
    ['eval', ruhe],
    ziele,
    ['eval', `(g) => { g.maxHp = 1e6; g.hp = 5e5; return 0; }`],
    oben,
    ['eval', bis(pruef, 120, 'fire: true')],
    ...BILD,
    ...Array.from({ length: 10 }, () => ['eval', halten(6)]),
    ...BILD,
    ['eval', "(g) => { g.takePerk('heavy'); g.heat = 1; g.level = 6; g.overdrive = 30; return 0; }"],
    ...Array.from({ length: 10 }, () => ['eval', halten(6)]),
    ['eval', lage()],
    vorrat(rest),
    ['eval', bis("h.heard('armEmpty') === 1", 400, 'fire: true')],
    ...BILD,
    // leer: sie senkt sich und ist fort
    ['eval', bis("h.get('arms.kind|arm') === null", 120, 'fire: true')],
    ['update', 90, 15],
    ['eval', lage()],
  ],
});

export default [
  waffe('shotgun', "h.heard('shotgun') >= 2 && h.heard('pump') >= 1 && g.enemies.filter((e) => e.hp < e.maxHp).length >= 2"),
  waffe('chainsaw', "h.get('arms.sawBite|sawBite') > 0.85 && g.enemies.filter((e) => e.hp < e.maxHp).length >= 2", { ziele: NAH, rest: 4 }),
  waffe('launcher', "h.heard('blast') >= 1 && g.enemies.filter((e) => e.hp < e.maxHp).length >= 2"),
  waffe('plasma', "h.heard('plasmaHit') >= 3", { rest: 8 }),
  waffe('rocket', "h.heard('blast') >= 1 && g.enemies.filter((e) => e.hp < e.maxHp).length >= 3", { rest: 2 }),
  {
    name: 'waffe: Flinte gegen Wiedergänger, Klageschrei und den Fürsten',
    url: url + '&waffe=shotgun',
    watch: [...W, 'shots.wailsShot|wailsShot', 'foot.risen|risen'],
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['revenant', 3, 0, still + ' e.hp = 2;'], ['revenant', 4, 0.05, still + ' e.hp = 2;'], ['grunt', 5]])],
      oben,
      // Schrot zerfetzt: wer so fällt, steht nicht wieder auf
      ['eval', bis("g.enemies.some((e) => e.type === 'revenant' && e.state === 4)", 60, 'fire: true')],
      ['update', 20, 5],
      ['eval', `(g) => { ${schrei(4)} ${schrei(5, 0.2)} return ${SCHREIE}; }`],
      ['eval', bis("h.get('shots.wailsShot|wailsShot') >= 1", 120, 'fire: true')],
      ['eval', "(g, h) => { h.call('lord.appear|spawnBoss'); const b = g.boss; b.state = 1; b.x = g.x + Math.cos(g.yaw) * 3; b.z = g.z + Math.sin(g.yaw) * 3; return b.hp; }"],
      ['eval', bis('g.boss.hp < g.boss.maxHp', 120, 'fire: true')],
      ['update', 40, 10],
      ['eval', lage()],
    ],
  },
  {
    name: 'waffe: Kettensäge heilt, lässt den Fürsten stehen und sägt nicht durch Mauern',
    url: url + '&waffe=chainsaw',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['grunt', 1.4, 0, still + ' e.hp = 3;'], ['imp', 0.5, 2, still], ['skull', 1.5, 0.4], ['grunt', 1.6, -0.5, still], ['grunt', 1.5, 0.7, still], ['brute', 2, 3, still], ['bat', 1.5, 0.2]], { hp: 0 })],
      ['eval', '(g) => { g.hp = 60; g.iframes = 1e9; return g.maxHp; }'],
      oben,
      ['eval', bis('g.hp > 60', 90, 'fire: true')],
      ...BILD,
      ['eval', "(g, h) => { g.enemies.length = 0; h.call('lord.appear|spawnBoss'); const b = g.boss; b.state = 1; b.x = g.x + Math.cos(g.yaw) * 1.6; b.z = g.z + Math.sin(g.yaw) * 1.6; return b.hp; }"],
      ['eval', bis('g.boss.hp < g.boss.maxHp', 60, 'fire: true')],
      ...BILD,
      ['eval', gilt('g.boss.daze === 0 || g.boss.daze === undefined', 'g.boss.daze ?? -1')],
      ['eval', '(g) => ((g.enemies.length = 0), (g.boss = null), 0)'],
      // hinter der Mauer: die Kette reicht hin, trifft aber nicht
      ['eval', zurMauer(0.4, 0)],
      ['eval', "(g, h) => { const e = h.call('brood.spawn|spawn', 'grunt', g.x + Math.cos(g.yaw) * 1.3, g.z + Math.sin(g.yaw) * 1.3); e.state = 1; e.def = { ...e.def, speed: 0 }; return [e.hp, g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot)]; }"],
      ['eval', halten(20)],
      ['eval', gilt('g.enemies[0].hp === g.enemies[0].maxHp')],
      ['update', 40, 10],
    ],
  },
  ...[
    ['chainsaw', 1.5],
    ['shotgun', 4],
    ['launcher', 5],
    ['plasma', 6],
    ['rocket', 7],
  ].map(([k, d]) => ({
    name: `waffe: ${k} am Versuchstank`,
    url: `?arena=labor&bot&waffe=${k}`,
    watch: [...W, 'lab.tankBursts|tankBursts'],
    steps: [START, ['eval', ruhe], ['eval', zumTank(d)], oben, ['eval', bis(`g.lab.tanks.some((t) => t.hp < 4 || t.down > 0)`, 200, 'fire: true')], ...BILD, ['eval', bis(TANKS + ' > 0', 300, 'fire: true')], ['update', 60, 10], ...BILD],
  })),
  {
    name: 'waffe: Geschosse an Mauer und Boden, Nase an der Mauer, ins Leere',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ...['launcher', 'plasma', 'rocket'].flatMap((k) => [
        nimm(k),
        ['eval', zurMauer(3, 0.6)],
        ['eval', bis(M + ' > 0', 60, 'fire: true')],
        ['update', 90, 6],
        // (sie schlägt im selben Schritt ein, in dem sie losfliegt)
        ['eval', zurMauer(0.32, 0)],
        ['eval', halten(40)],
        ['update', 90, 6],
        // im Laufen abgefeuert, quer durch die Arena
        ['eval', '(g) => { const s = g.arena.def.start; g.place(s.x, s.z, s.yaw); return 0; }'],
        ['eval', halten(50, 'fire: true, mz: 1, turn: 0.02')],
        ['update', 200, 20],
      ]),
      ['eval', gilt("h.heard('tink') >= 2 && h.heard('plasmaHit') >= 2 && h.heard('blast') >= 4")],
    ],
  },
  {
    name: 'waffe: Plasma bricht Schilde, die Rakete trifft voll, die Granate springt in die Meute',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ZIELE(' e.ward = 3;'),
      nimm('plasma'),
      oben,
      ['eval', bis('g.enemies.some((e) => e.ward === 0)', 60, 'fire: true')],
      ...BILD,
      ['update', 30, 10],
      nimm('rocket'),
      oben,
      ['eval', bis(M + ' > 0', 60, 'fire: true')],
      ['update', 3, 1],
      ...BILD,
      ['eval', bis('(g.missiles.list ?? g.missiles).some((m) => m.hit) || ' + M + ' === 0', 60)],
      ['update', 60, 10],
      nimm('launcher'),
      oben,
      ['eval', bis(M + ' > 0', 60, 'fire: true')],
      ...BILD,
      ['update', 90, 10],
      ['eval', lage()],
    ],
  },
  {
    name: 'waffe: Geschosse über Stufen und in der Flut',
    url: '?arena=stufenstadt&bot',
    watch: [...W, 'flood.level|flood'],
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['grunt', 7, 0, still], ['bat', 6, 0.8], ['grunt', 9, 1.6, still], ['spitter', 9, 3, still]])],
      ...['launcher', 'plasma', 'rocket'].flatMap((k) => [nimm(k), oben, ...[0, 1, 2, 3].map(() => ['eval', halten(35, 'fire: true, turn: 0.045')]), ['update', 40, 10]]),
      ['eval', "(g, h) => { h.call('flood.start|startFlood'); return 1; }"],
      ['eval', bis("h.get('flood.level|flood') > 0.3", 900)],
      nimm('launcher'),
      ['eval', bis(M + ' > 0', 60, 'fire: true')],
      ['update', 90, 5],
      ['eval', lage()],
    ],
  },
  {
    name: 'waffe: dieselbe noch einmal, schultern, ersetzen',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      nimm('launcher'),
      vorrat(5),
      nimm('launcher'),
      ['eval', gilt(AMMO + ' === 17', AMMO)],
      nimm('launcher'),
      // mehr als das Anderthalbfache trägt man nicht
      ['eval', gilt(AMMO + ' === 18', AMMO)],
      oben,
      ['eval', halten(1, 'swap: true')],
      ['eval', gilt("h.get('arms.out|armOut') === false")],
      ['update', 40, 10],
      ...BILD,
      ['eval', bis('g.tracers.length > 0', 60, 'fire: true')],
      ['eval', halten(1, 'swap: true')],
      ['update', 40, 10],
      ...BILD,
      nimm('chainsaw'),
      ['eval', gilt("h.get('arms.kind|arm') === 'chainsaw' && " + AMMO + ' === 100')],
      ['update', 60, 20],
      ['eval', "(g, h) => [h.get('arms.rate|armRate'), h.get('arms.armed|armed')]"],
    ],
  },
  {
    name: 'waffe: Beutel, Fund, was liegen bleibt, tot',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', "(g, h) => { g.wave = 1; const n = []; for (let i = 0; i < 6; i++) n.push(h.call('arms.next|nextArm')); g.wave = 4; for (let i = 0; i < 6; i++) n.push(h.call('arms.next|nextArm')); g.wave = 9; for (let i = 0; i < 12; i++) n.push(h.call('arms.next|nextArm')); return n; }"],
      // zum Testen: nur diese (&waffe=plasma)
      ['eval', "(g, h) => { const a = typeof g.arms === 'object' ? g.arms : g, k = 'only' in a ? 'only' : 'onlyArm'; a[k] = 'plasma'; const n = [0, 1, 2].map(() => h.call('arms.next|nextArm')); a[k] = null; if (n.join() !== 'plasma,plasma,plasma') throw new Error(n.join()); return n; }"],
      ['eval', "(g, h) => { h.call('arms.spawn|spawnArm'); h.call('arms.spawn|spawnArm', 'rocket'); return g.pickups.map((p) => p.arm); }"],
      // die erste ist fort, die neue liegt da
      ['eval', gilt("g.pickups.length === 1 && g.pickups[0].arm === 'rocket'", '[(g.notes?.last ?? g.popup), g.pickups[0].x, g.pickups[0].z]')],
      ['update', 30, 10],
      ['eval', '(g) => { const p = g.pickups[0]; g.place(p.x + 0.8, p.z, Math.PI); return 0; }'],
      ...BILD,
      ['eval', bis("h.get('arms.kind|arm') === 'rocket'", 90)],
      ...BILD,
      ['eval', "(g, h) => { g.lives = 0; g.die(); h.call('arms.spawn|spawnArm'); return [g.dead, g.pickups.length]; }"],
      ['eval', gilt('g.dead && g.pickups.length === 0')],
      ['update', 60, 20],
      ...BILD,
    ],
  },
  {
    name: 'waffe: im Zoo gleich in der Hand',
    url: '?zoo&waffen=alt&waffe=rocket',
    watch: W,
    steps: [['eval', gilt("h.get('arms.kind|arm') === 'rocket' && h.get('arms.up|armUp') === 1")], ['frames', 3, 1], ['shot']],
  },
];
