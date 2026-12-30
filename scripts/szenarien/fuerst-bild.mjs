// Die zehn Fürsten, gezeichnet (ihre Regeln: fuerst.mjs): Jeder steigt in seiner Arena aus dem Boden und schreit, stampft, wirft den Mantel und ruft; seine
// Flüche haben sein Gesicht. Er schreitet, umkreist, flieht. Rückt man ihm auf den Leib, frisst das Gesicht ihn auf. Bei zwei Fünfteln bricht das Horn, und er tobt.
// Jeder Tod: gekippt, gefressen, geholt, mitten im Zauber zerrissen, gesprengt; erstarrt, über der Glut; der Zoo.
import { bis, gilt, ruhe } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'shots.list.length', 'boss.act', 'boss.state'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const E = 'g.boss';
/** einer, d Schritt vor dem Spieler und schon aus der Erde; von selbst zaubert er nicht (`f` kann es ihm erlauben) */
const einer = (f = '', d = 6, leben = 500) => `(g, h) => {
  const A = g.arena;
  g.hp = g.maxHp = 1e6;
  g.enemies.length = g.gang.bodies.length = g.shots.list.length = 0;
  g.choiceT = 0;
  h.call('lord.appear|spawnBoss');
  const e = g.boss;
  for (let k = 0; k < 40; k++) {
    const w = g.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.16, x = g.x + Math.cos(w) * ${d}, z = g.z + Math.sin(w) * ${d};
    if (x < 1 || z < 1 || x > A.w - 1 || z > A.h - 1 || A.collides(x, z, 0.6) || !A.los(x, z, g.x, g.z, A.shot)) continue;
    e.x = x; e.z = z; e.y = A.groundAt(x, z);
    g.yaw = w;
    break;
  }
  e.state = 1; e.t = 0; e.cool = 1e3; e.hp = e.maxHp = ${leben};
  ${f}
  return [Math.round(e.x * 10), Math.round(e.z * 10)];
}`;
/** er hebt an: 0 = Fächer, 1 = Ring, 2 = Schädel, 3 = er verschwindet */
const HOLT = (a) => `(g) => { const e = g.boss; e.act = ${a}; e.state = 2; e.t = 0; e.vx = e.vz = 0; return e.act; }`;
const treff = (dmg, breaker = false) => `(g) => { const e = g.boss; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; e.ward = 0; g.damage(e, ${dmg}, x / l, z / l, e.x, e.y + 1, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
const lauf = (n) => `for (let n = 0; n < ${n}; n++) g.update(1 / 60, idle);`;
/** zwei Dutzend nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (f, davor, soll) => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    (${einer(f, 6, 1e4)})(g, h);
    const e = g.boss;
    e.seed = i * 0.61;
    delete e.fig;
    ${lauf(12)}
    ${davor}
    e.hp = 1;
    (${treff(1e6)})(g);
    const b = g.gang.bodies.at(-1);
    if (!b || e.state !== 4) throw new Error('er steht noch: ' + e.state);
    if (b.worn !== e.fig.bare) throw new Error('falsch gekleidet: ' + b.move + ' ' + b.worn);
    sah.add(b.move);
    ${lauf(98)}
    g.choiceT = 0;
    ${lauf(70)}
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
/** n Bilder lang immer wieder zu nah, zu weit und gerade recht: Wie geht er, und sieht man ihn dabei von allen Seiten? */
const reigen = (n) => `(g) => {
  const idle = ${IDLE};
  const seiten = new Set(), gang = new Set();
  for (let i = 0; i < ${n}; i++) {
    const e = g.boss, f = e.fig;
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
  if (seiten.size < 5 || !gang.has('gehen') || !gang.has('seit')) throw new Error('Reigen: Seiten ' + [...seiten].sort() + ', Gang ' + [...gang]);
  return [seiten.size, [...gang].sort()];
}`;
const BILD = [['frames', 2, 1], ['shot']];
const HUT = "g.gang.bodies.filter((b) => b.move === 'hut').length";
const TOT = (m) => ['eval', gilt(`g.gang.bodies.at(-1).move === '${m}'`)];
const KEINE_WAHL = ['eval', '(g) => (g.choiceT = 0)'];
/** fällt, vergeht mit einem Knall, liegt */
const LIEGT = [['update', 22, 11], ...BILD, ['update', 40, 10], ...BILD, ['update', 36, 6], KEINE_WAHL, ['frames', 2, 1], ['shot'], ['update', 60, 10], ...BILD];

/** jeder in seiner Arena: steigt auf, schreit, stampft oder ruft, wirft den Mantel */
const arena = (id, nr) => ({
  name: `fürst-bild: ${id}`,
  url: `?arena=${id}`,
  watch: W,
  steps: [
    START,
    RUHE,
    ['eval', einer('e.state = 0;')],
    ...[18, 26, 24].flatMap((n) => [['update', n, 6], ...BILD]),
    ['eval', bis(`${E}.state === 1`)],
    ['eval', `(g) => (${E}.cool = 1e3)`],
    ['update', 24, 8],
    ['eval', gilt(`${E}.fig.turns === ${nr}`)],
    ...BILD,
    ...[0, 1, 2].flatMap((a) => [
      ['eval', HOLT(a)],
      ['update', 22, 11],
      ...BILD,
      ['eval', bis(`${E}.state === 3`)],
      // (seine Flüche haben sein Gesicht; was der Maschinenfürst wirft, ist ein Strahl)
      ...(a === 0 && id !== 'labor' ? [['eval', gilt(`g.shots.list.length > 4 && g.shots.list.every((s) => s.face === ${nr})`)]] : []),
      ['frames', 5, 2],
      ['shot'],
      ['frames', 14, 7],
      ['shot'],
      ['eval', bis(`${E}.state === 1`)],
      ['eval', `(g) => (${E}.cool = 1e3)`],
    ]),
  ],
});

export default [
  ...['gruft', 'krypta', 'beinhaus', 'stufenstadt', 'sturmfeste', 'frostwarte', 'hoelle', 'labor', 'klamm', 'walstatt'].map(arena),
  { name: 'fürst-bild: schreitet, umkreist und weicht, von allen Seiten', url, watch: W, steps: [START, RUHE, ['eval', einer()], ['update', 20, 10], ...[0, 1, 2, 3].flatMap(() => [['update', 24, 8], ...BILD]), ['eval', reigen(1800)], ...BILD] },
  { name: 'fürst-bild: zu nah: das Gesicht frisst ihn, und anderswo spuckt es ihn aus', url, watch: W, steps: [START, RUHE, ['eval', einer('', 2.6)], ['update', 10, 5], ['eval', HOLT(3)], ...[8, 8, 6].flatMap((n) => [['update', n, 4], ...BILD]), ['eval', bis(`${E}.state !== 2`)], ['eval', gilt(`Math.hypot(${E}.x - g.x, ${E}.z - g.z) > 3`)], ['eval', `(g) => { const e = ${E}; g.yaw = Math.atan2(e.z - g.z, e.x - g.x); return 0; }`], ...[4, 8, 12].flatMap((n) => [['update', n, 4], ...BILD])] },
  {
    name: 'fürst-bild: das Horn bricht, und er tobt',
    url: '?arena=hoelle',
    watch: W,
    steps: [
      START,
      RUHE,
      ['eval', einer('', 5, 1000)],
      ['update', 30, 10],
      ['eval', gilt(`!${E}.fig.bare`)],
      ['eval', `(g) => (${E}.hp = 401)`],
      ['eval', treff(4)],
      ['update', 3, 1],
      ['eval', gilt(`${E}.fig.bare && ${HUT} === 1 && ${E}.fig.rump >= 0`)],
      ...BILD,
      ...[10, 14, 16].flatMap((n) => [['update', n, 5], ...BILD]),
      ['update', 60, 10],
      ['eval', gilt(`${E}.fig.rump < 0`)],
      ...BILD,
      // ... und nun zaubert er ohne Krone, und jedes Mal zweimal
      ...[0, 1, 2].flatMap((n) => [['eval', HOLT(n)], ['update', 16, 8], ...BILD, ['eval', bis(`${E}.state === 3`)], ['frames', 3, 1], ['shot'], ['update', 16, 8], ...BILD, ['eval', bis(`${E}.state === 1`)], ['eval', `(g) => (${E}.cool = 1e3)`]]),
    ],
  },
  { name: 'fürst-bild: gefällt: kippt, wird gefressen, wird geholt', url, watch: W, steps: [START, RUHE, ['eval', tode('', '', ['todD', 'todK', 'todR'])], ...BILD] },
  { name: 'fürst-bild: ohne Krone gefällt', url: '?arena=krypta', watch: W, steps: [START, RUHE, ['eval', tode('', `e.hp = e.maxHp * 0.3; ${lauf(70)}`, ['todD', 'todK', 'todR'])], ...BILD] },
  { name: 'fürst-bild: mitten im Zauber gefällt: der Fluch geht nach innen los', url, watch: W, steps: [START, RUHE, ['eval', tode('', `e.act = i % 3; e.state = 2; e.t = 0; ${lauf(12)}`, ['todM'])], ...BILD] },
  { name: 'fürst-bild: gesprengt, mit Krone und ohne', url: '?arena=stufenstadt', watch: W, steps: [START, ...['', 'e.hp = e.maxHp * 0.3;'].flatMap((f) => [RUHE, ['eval', einer(f)], ['update', 80, 10], ['eval', treff(1e6, true)], TOT('todX'), ...LIEGT])] },
  ...[['todR', 'krypta'], ['todK', 'frostwarte'], ['todD', 'sturmfeste'], ['todM', 'labor']].map(([m, a]) => ({
    name: `fürst-bild: ${m} aus der Nähe, bis er weg ist`,
    url: `?arena=${a}`,
    watch: W,
    steps: [START, RUHE, ['eval', einer('', 4.5)], ['update', 30, 10], ['eval', treff(1e6)], ['eval', `(g) => { const b = g.gang.bodies.at(-1); b.move = '${m}'; b.t = 0; return Math.round(b.end * 100); }`], ...LIEGT, ['update', 1100, 110], ['eval', gilt('g.gang.bodies.length === 0')]],
  })),
  { name: 'fürst-bild: erstarrt gefällt', url, watch: W, steps: [START, RUHE, ['eval', "(g) => (g.giveCore('frost'), g.core)"], ['eval', einer('e.chill = 5;')], ['update', 10, 5], ['eval', treff(1e6)], ['update', 20, 10], ...BILD, ['update', 80, 10], KEINE_WAHL] },
  { name: 'fürst-bild: kalt und brennend', url: '?arena=klamm', watch: W, steps: [START, ...['e.chill = 5;', 'e.burn = 3;'].flatMap((f) => [RUHE, ['eval', einer(f)], ['update', 30, 10], ...BILD])] },
  { name: 'fürst-bild: führen im Zoo alles vor', url: '?arena=gruft&zoo=fuerst&nohud', watch: ['enemies.length'], steps: [['frames', 300, 50], ['shot']] },
];
