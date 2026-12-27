// Unke, gezeichnet (ihre Regeln: unke.mjs): hüpft heran, umkreist den Spieler mit gewandtem Kopf und zeigt ihm auf der Flucht den Rücken mit der Brut. Speit
// auf drei Arten: mit dem Kehlsack, mit den Händen im Maul, mit dem Rücken. Bei halbem Leben reißt die Krone ab; benommen zeigt sie den Bauch. Die Galle im
// Flug. Jeder ihrer Tode: im Hochholen, im Satz, im Kriechen, benommen, verbrannt, gesprengt, erstarrt, über der Glut; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'kills', 'notes.last|popup'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const E = 'g.enemies[0]';
/** eine allein; von selbst speit sie nicht (`f` kann es ihr erlauben) */
const eine = (f = '', d = 7, leben = 500) => ['eval', trupp([['toad', d, 0, 'e.cool = 1e3;' + f]], { leben })];
/** sie holt Galle hoch: 0 = mit dem Kehlsack, 1 = mit den Händen, 2 = mit dem Rücken */
const HOLT = (b) => `(g) => { const e = g.enemies[0]; e.fig.blows = ${b + 2}; e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x); e.state = 2; e.t = 0; e.vx = e.vz = 0; return e.state; }`;
const treff = (dmg, breaker = false) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, x / l, z / l, e.x, e.y + 0.4, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** drei Dutzend nacheinander, jede aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (f, davor, soll, d = 5) => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 36; i++) {
    (${trupp([['toad', d, 0, 'e.cool = 1e3;' + f]], { leben: 0 })})(g, h);
    g.gang.bodies.length = 0;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 25; n++) g.update(1 / 60, idle);
    ${davor}
    (${treff(1e6)})(g);
    const b = g.gang.bodies.at(-1);
    if (!b || e.state !== 4) throw new Error('sie steht noch: ' + e.state);
    if (b.worn !== e.fig.bare) throw new Error('falsch gekleidet: ' + b.move + ' ' + b.worn);
    sah.add(b.move);
    for (let n = 0; n < 120; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('sie fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
/** n Bilder lang immer wieder zu nah, zu weit und gerade recht: hüpft und kriecht sie, und sieht man sie dabei von fast allen Seiten (genau von hinten erst, wenn sie den Rücken speien lässt)? */
const reigen = (n) => `(g) => {
  const idle = ${IDLE};
  const seiten = new Set(), gang = new Set();
  for (let i = 0; i < ${n}; i++) {
    const e = g.enemies[0], f = e.fig;
    if (i % 200 === 0) {
      const a = Math.atan2(e.z - g.z, e.x - g.x), r = [3, 6, 9.5][(i / 200) % 3];
      f.px = e.x = g.x + Math.cos(a) * r;
      f.pz = e.z = g.z + Math.sin(a) * r;
    }
    g.update(1 / 60, idle);
    gang.add(f.gait);
    const a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw;
    seiten.add(((Math.round((a / Math.PI) * 4) % 8) + 8) % 8);
  }
  if (seiten.size < 7 || !gang.has('rennen') || !gang.has('seit')) throw new Error('Reigen: Seiten ' + [...seiten].sort() + ', Gang ' + [...gang]);
  return [seiten.size, [...gang].sort()];
}`;
const BILD = [['frames', 2, 1], ['shot']];
const HUT = "g.gang.bodies.filter((b) => b.move === 'hut').length";
const TOT = (m) => ['eval', gilt(`g.gang.bodies.at(-1).move === '${m}'`)];
/** legt sich, liegt, verblasst */
const LIEGT = [['update', 30, 10], ...BILD, ['update', 60, 10], ...BILD];
const lauf = (n) => `for (let n = 0; n < ${n}; n++) g.update(1 / 60, idle);`;

export default [
  { name: 'unke-bild: hüpft, kriecht und flieht, von allen Seiten', url, watch: W, steps: [START, RUHE, eine(), ['update', 20, 10], ...[0, 1, 2, 3].flatMap(() => [['update', 24, 8], ...BILD]), ['eval', reigen(1800)], ...BILD, ['eval', lage('toad')]] },
  { name: 'unke-bild: zu nah, zeigt sie den Rücken; steht sie fest, wartet sie', url, watch: W, steps: [START, RUHE, eine('', 2.6), ['update', 40, 10], ['eval', gilt(`${E}.fig.gait === 'rennen' && Math.abs(Math.cos(${E}.fig.yaw - Math.atan2(g.z - ${E}.z, g.x - ${E}.x)) + 1) < 0.4`)], ...BILD, eine('e.def = { ...e.def, speed: 0 };', 5), ['update', 60, 10], ['eval', gilt(`${E}.fig.gait === ''`)], ...[0, 1, 2, 3].flatMap(() => [['update', 50, 25], ...BILD])] },
  {
    name: 'unke-bild: speit auf drei Arten, und die Galle fliegt',
    url,
    watch: W,
    steps: [START, RUHE, eine('', 5), ['update', 20, 10], ...[0, 1, 2].flatMap((n) => [['eval', HOLT(n)], ['update', 12, 3], ...BILD, ['update', 18, 6], ...BILD, ['eval', gilt(`${E}.state === 2 && ${E}.fig.chain === ${n}`)], ['eval', bis(`${E}.state === 3`)], ['frames', 2, 1], ['shot'], ['eval', gilt('g.toad.globs.length === 1')], ['frames', 9, 3], ['shot'], ['frames', 10, 5], ['shot'], ['eval', bis(`${E}.state === 1`)], ['eval', `(g) => (${E}.cool = 1e3)`], ['update', 60, 10]])],
  },
  {
    name: 'unke-bild: auf der Flucht dreht sie sich zum Speien meist nicht um',
    url,
    watch: W,
    steps: [
      START,
      [
        'eval',
        `(g, h) => { const idle = ${IDLE}; let brut = 0; for (let i = 0; i < 24; i++) { (${trupp([['toad', 3, 0, 'e.cool = 1e3;']], { leben: 500 })})(g, h); const e = g.enemies[0]; e.seed = i * 0.61; delete e.fig; for (let n = 0; n < 40; n++) g.update(1 / 60, idle); e.state = 2; e.t = 0; g.update(1 / 60, idle); if (e.fig.chain === 2) brut++; } if (brut < 14 || brut > 23) throw new Error('mit dem Rücken: ' + brut + ' von 24'); return brut; }`,
      ],
      ...BILD,
    ],
  },
  {
    name: 'unke-bild: die Krone reißt ab',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      eine('', 5, 7),
      ['update', 30, 10],
      ['eval', gilt(`!${E}.fig.bare`)],
      ['eval', treff(4)],
      ['update', 3, 1],
      ['eval', gilt(`${E}.fig.bare && ${HUT} === 1 && ${E}.fig.rump >= 0`)],
      ...BILD,
      ...[10, 14, 16].flatMap((n) => [['update', n, 5], ...BILD]),
      ['update', 60, 10],
      ['eval', gilt(`${E}.fig.rump < 0`)],
      ...BILD,
      // ... und nun speit sie, einäugig
      ...[0, 1, 2].flatMap((n) => [['eval', HOLT(n)], ['update', 30, 10], ...BILD, ['eval', bis(`${E}.state === 3`)], ['frames', 3, 1], ['shot'], ['eval', bis(`${E}.state === 1`)], ['eval', `(g) => (${E}.cool = 1e3)`]]),
      ['eval', lage('toad')],
    ],
  },
  { name: 'unke-bild: im Hochholen gefällt: der Sack platzt, oder die Brut schlüpft', url, watch: W, steps: [START, ...[[0, ''], [1, ''], [2, ''], [0, 'e.hp = 1;'], [2, 'e.hp = 1;']].flatMap(([b, f]) => { const m = b === 2 ? 'todD' : 'todM'; return [['eval', tode(f, `(${HOLT(b)})(g); ${lauf(12)}`, [m])], RUHE, eine(f, 5, 7), ['update', 30, 10], ['eval', HOLT(b)], ['update', 20, 10], ['eval', treff(1e6)], TOT(m), ['update', 20, 5], ...BILD, ...LIEGT]; })] },
  { name: 'unke-bild: im Kriechen gefällt', url, watch: W, steps: [START, ['eval', tode('', '', ['todD', 'todK', 'todR'], 6)], ...BILD] },
  { name: 'unke-bild: mitten im Satz gefällt', url, watch: W, steps: [START, ['eval', tode('', `for (let n = 0; n < 200 && !(e.fig.gait === 'rennen' && e.fig.ph % 1 > 0.6); n++) g.update(1 / 60, idle);`, ['todS'], 3)], ...BILD] },
  { name: 'unke-bild: ohne Krone gefällt', url, watch: W, steps: [START, ['eval', tode('e.hp = 4;', `(${treff(1)})(g); ${lauf(55)}`, ['todD', 'todK', 'todR', 'todS'], 6)], ...BILD] },
  { name: 'unke-bild: benommen gefällt', url, watch: W, steps: [START, ['eval', tode('', `e.daze = 3; ${lauf(30)}`, ['todD', 'todK', 'todR'], 6)], ...BILD] },
  { name: 'unke-bild: verbrannt', url, watch: W, steps: [START, ['eval', tode('', 'e.burn = 2;', ['todK'])], ...BILD] },
  { name: 'unke-bild: gesprengt, mit Krone und ohne', url, watch: W, steps: [START, ...['', 'e.hp = 1;'].flatMap((f) => [RUHE, eine(f, 5, 7), ['update', 30, 10], ['eval', treff(1e6, true)], TOT('todX'), ['update', 16, 4], ...BILD, ['update', 60, 10], ...BILD])] },
  { name: 'unke-bild: jeder Tod aus der Nähe, bis sie weg ist', url, watch: W, steps: [START, ...['todS', 'todK', 'todR', 'todD', 'todM'].flatMap((m) => [RUHE, eine('', 5, 7), ['update', 30, 10], ['eval', treff(1e6)], ['eval', `(g) => { const b = g.gang.bodies.at(-1); b.move = '${m}'; b.t = 0; return Math.round(b.end * 100); }`], ...LIEGT, ['update', 760, 95], ['eval', gilt('g.gang.bodies.length === 0')]])] },
  { name: 'unke-bild: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], eine('e.chill = 5;', 5, 0), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'unke-bild: eine Tote über der Glut', url: '?arena=hoelle', watch: W, steps: [START, eine('', 5, 0), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt("g.gang.bodies.filter((b) => b.move !== 'hut').length === 1 && g.gang.bodies.at(-1).end < 2")], ['update', 150, 10], ['eval', gilt("!g.gang.bodies.some((b) => b.move !== 'hut')")]] },
  { name: 'unke-bild: benommen, kalt, brennend, hastig', url, watch: W, steps: [START, ['eval', trupp([['toad', 5, 0, 'e.cool = 9;'], ['toad', 5, 0.7, 'e.chill = 5; e.cool = 9;'], ['toad', 6, -0.6, 'e.burn = 3; e.cool = 9;'], ['toad', 7, 0.3, "e.mark = 'haste'; e.cool = 0.4;"]])], ['update', 40, 10], ['eval', '(g, h) => { h.call("brood.stun", g.enemies[0], 0.8); return g.enemies.map((e) => e.state); }'], ...[0, 1].flatMap(() => [['update', 10, 5], ...BILD]), ['update', 90, 15], ...BILD] },
  { name: 'unke-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=unke&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
