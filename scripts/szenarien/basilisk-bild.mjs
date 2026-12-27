// Basilisk, gezeichnet (seine Regeln: basilisk.mjs): gleitet heran, seitwärts um den Spieler und von ihm fort und sieht ihn dabei an; kehrt er um,
// wirft er sich herum; er wiegt sich und rasselt; er starrt, mal aufgerichtet, mal geduckt mit dem Schwanz über sich, und brennt; der Blick bricht,
// und die Klappen schlagen zu. Bei halbem Leben platzt ihm das Eisen ab, er windet sich und starrt fortan mit bloßen Augen. Jeder seiner Tode: im
// Starren (er wird zu Stein); im Gleiten; im Stand, von vorn und von hinten; verbrannt; gesprengt; erstarrt; über der Glut; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'kills', 'notes.last|popup'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
/** einer allein; von selbst starrt er nicht (`f` kann es ihm erlauben) */
const einer = (f = '', d = 7, leben = 500) => ['eval', trupp([['basilisk', d, 0, 'e.cool = 1e3;' + f]], { leben })];
/** er starrt, gleich wann er zuletzt gestarrt hat */
const STARRT = '(g) => { const e = g.enemies[0]; e.state = 2; e.t = e.fuse = e.act = 0; e.struck = true; e.vx = e.vz = 0; return e.state; }';
/** ... und der Blick bricht */
const BRICHT = '(g) => { const e = g.enemies[0]; e.state = 3; e.t = e.act = 0; e.cool = 1e3; return e.state; }';
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.4, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (f, davor, soll, k = 1) => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    (${trupp([['basilisk', 6, 0, 'e.cool = 1e3;' + f]], { leben: 0 })})(g, h);
    g.gang.bodies.length = 0;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 25; n++) g.update(1 / 60, idle);
    ${davor}
    e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x);
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    if (!b || e.state !== 4) throw new Error('er steht noch: ' + e.state);
    if (b.worn !== e.fig.bare) throw new Error('falsch gekleidet: ' + b.move + ' ' + b.worn);
    sah.add(b.move);
    for (let n = 0; n < 120; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
/** gleitet n Bilder und sammelt ihre Gänge; alle aus soll müssen vorkommen, und schaut er zur Seite oder über den eigenen Rücken, dann dorthin, wo der Spieler ist (links von ihm: a < 0) */
const gaenge = (n, soll, zuNah) => `(g) => {
  const idle = ${IDLE};
  const sah = {};
  let gut = 0, falsch = 0;
  for (let i = 0; i < ${n}; i++) {
    g.update(1 / 60, idle);
    const e = g.enemies[0], f = e.fig;
    const w = Math.hypot(e.x - g.x, e.z - g.z);
    // (mal rückt man ihm auf den Leib, mal ist er weit weg)
    if (i % 240 === 0) { const r = [${zuNah}][(i / 240) % ${zuNah.length}]; e.x = g.x + ((e.x - g.x) / w) * r; e.z = g.z + ((e.z - g.z) / w) * r; f.px = e.x; f.pz = e.z; continue; }
    if (e.state !== 1 || !f.gait || i % 240 < 40) continue;
    sah[f.gait] = (sah[f.gait] ?? 0) + 1;
    if (f.gait !== 'seit' && f.gait !== 'flucht') continue;
    let a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    if ((a < 0) === (f.turns === 0) && Math.abs(a) > (f.gait === 'seit' ? 0.5 : 1.8)) gut++;
    else falsch++;
  }
  if (${JSON.stringify(soll)}.some((m) => !(sah[m] > 4)) || gut < falsch * 9) throw new Error('Gänge: ' + JSON.stringify(sah) + ', gut ' + gut + ', falsch ' + falsch);
  return Object.entries(sah).sort().join(' ');
}`;
const BILD = [['frames', 2, 1], ['shot']];
const E = 'g.enemies[0]';
const HUT = "g.gang.bodies.filter((b) => b.move === 'hut').length";
const TOT = (m) => ['eval', gilt(`g.gang.bodies.at(-1).move === '${m}'`)];
const RING = `(g) => (${E}.fig.whirl = 0, ${E}.fig.gait)`;
/** legt sich, vergeht und ist weg */
const LIEGT = [['update', 30, 10], ...BILD, ['update', 60, 10], ...BILD];

export default [
  { name: 'basilisk-bild: gleitet heran, seitwärts, fort, wiegt sich', url, watch: W, steps: [START, RUHE, einer(), ['update', 20, 10], ...BILD, ['eval', gaenge(2400, ['rennen', 'seit', 'flucht'], [13, 3, 6.5, 4])], ...BILD, ['eval', lage('basilisk')], ...[0, 1, 2].flatMap(() => [['frames', 40, 20], ['shot']])] },
  { name: 'basilisk-bild: wirft sich herum', url, watch: W, steps: [START, RUHE, einer(), ['update', 40, 10], ['eval', RING], ['update', 2, 1], ['eval', gilt(`${E}.fig.gait === 'wirbel'`)], ...[0, 1, 2].flatMap(() => [['update', 8, 4], ...BILD]), ['update', 60, 10], ['eval', gilt(`${E}.fig.whirl < 0 && ${E}.fig.gait !== 'wirbel'`)], ...BILD] },
  {
    name: 'basilisk-bild: starrt und brennt, mal aufgerichtet, mal geduckt',
    url,
    watch: W,
    steps: [START, RUHE, einer(), ['update', 30, 10], ...[1, 0].flatMap((n) => [['eval', `(g) => (${E}.fig.blows = ${1 - n})`], ['eval', STARRT], ['update', 14, 7], ...BILD, ['update', 40, 10], ...BILD, ['eval', gilt(`${E}.state === 2 && (${E}.fig.blows & 1) === ${n} && !${E}.fig.bare`)], ['eval', bis(`${E}.state === 3`)], ['eval', gilt(`${E}.act === 1`)], ['frames', 3, 1], ['shot'], ['frames', 12, 6], ['shot'], ['frames', 14, 7], ['shot'], ['eval', bis(`${E}.state === 1`)], ['update', 20, 10]])],
  },
  { name: 'basilisk-bild: der Blick bricht', url, watch: W, steps: [START, RUHE, einer(), ['update', 30, 10], ['eval', STARRT], ['update', 40, 10], ['eval', BRICHT], ...[4, 8, 10].flatMap((n) => [['update', n, 2], ...BILD]), ['eval', bis(`${E}.state === 1`)], ['update', 20, 10], ...BILD] },
  {
    name: 'basilisk-bild: das Eisen platzt ab',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer('', 5, 9),
      ['update', 30, 10],
      ['eval', gilt(`!${E}.fig.bare`)],
      ['eval', treff(5)],
      ['update', 3, 1],
      ['eval', gilt(`${E}.fig.bare && ${HUT} === 1 && ${E}.fig.rump >= 0`)],
      ...BILD,
      ...[10, 14, 16].flatMap((n) => [['update', n, 5], ...BILD]),
      ['update', 60, 10],
      ['eval', gilt(`${E}.fig.rump < 0`)],
      ['eval', gaenge(1200, ['seit', 'flucht'], [3, 6.5])],
      ...BILD,
      // ... und nun starrt er mit bloßen Augen
      ['eval', STARRT],
      ['update', 60, 10],
      ...BILD,
      ['eval', bis(`${E}.state === 3`)],
      ['frames', 3, 1],
      ['shot'],
      ['eval', lage('basilisk')],
    ],
  },
  {
    name: 'basilisk-bild: das Eisen platzt mitten im Starren ab',
    url,
    watch: W,
    steps: [START, RUHE, einer('', 5, 9), ['update', 30, 10], ['eval', STARRT], ['update', 40, 10], ['eval', treff(5)], ['update', 3, 1], ['eval', gilt(`${E}.fig.bare && ${HUT} === 1 && ${E}.fig.rump < 0 && ${E}.state === 2`)], ...BILD, ['eval', bis(`${E}.state === 3`)], ['frames', 3, 1], ['shot']],
  },
  { name: 'basilisk-bild: im Starren gefällt, mit Eisen', url, watch: W, steps: [START, ['eval', tode('', `(${STARRT})(g); for (let n = 0; n < 50; n++) g.update(1 / 60, idle);`, ['todM'])], RUHE, einer('', 5, 9), ['update', 30, 10], ['eval', STARRT], ['update', 60, 10], ['eval', treff(1e6)], TOT('todM'), ['update', 20, 5], ...BILD, ...LIEGT] },
  { name: 'basilisk-bild: im Starren gefällt, ohne Eisen', url, watch: W, steps: [START, ['eval', tode('e.hp = 3;', `(${treff(1)})(g); (${STARRT})(g); for (let n = 0; n < 50; n++) g.update(1 / 60, idle);`, ['todM'])], RUHE, einer('', 5, 9), ['update', 30, 10], ['eval', treff(5)], ['update', 30, 10], ['eval', STARRT], ['update', 60, 10], ['eval', treff(1e6)], TOT('todM'), ['update', 20, 5], ...BILD, ...LIEGT] },
  // (wer sich gerade herumwirft, liegt in seinen Windungen: der fällt auch einmal hintenüber)
  { name: 'basilisk-bild: im Gleiten gefällt', url, watch: W, steps: [START, ['eval', tode('', '', ['todD', 'todK', 'todR', 'todS'])], ...BILD] },
  { name: 'basilisk-bild: im Stand gefällt, von vorn', url, watch: W, steps: [START, ['eval', tode('', `(${BRICHT})(g); for (let n = 0; n < 10; n++) g.update(1 / 60, idle);`, ['todD', 'todK', 'todR'])], ...BILD] },
  { name: 'basilisk-bild: im Stand gefällt, von hinten', url, watch: W, steps: [START, ['eval', tode('', `(${BRICHT})(g); for (let n = 0; n < 10; n++) g.update(1 / 60, idle);`, ['todD', 'todK'], -1)], ...BILD] },
  { name: 'basilisk-bild: ohne Eisen gefällt', url, watch: W, steps: [START, ['eval', tode('e.hp = 3;', `(${treff(1)})(g); for (let n = 0; n < 90; n++) g.update(1 / 60, idle);`, ['todD', 'todK', 'todR', 'todS'])], ...BILD] },
  { name: 'basilisk-bild: verbrannt', url, watch: W, steps: [START, ['eval', tode('', 'e.burn = 2;', ['todD'])], ...BILD] },
  { name: 'basilisk-bild: gesprengt, mit Eisen und ohne', url, watch: W, steps: [START, ...['', 'e.hp = 1;'].flatMap((f) => [RUHE, einer(f, 5, 9), ['update', 30, 10], ['eval', treff(1e6, true)], TOT('todX'), ['update', 16, 4], ...BILD, ['update', 60, 10], ...BILD])] },
  { name: 'basilisk-bild: jeder Tod aus der Nähe, bis er weg ist', url, watch: W, steps: [START, ...['todS', 'todK', 'todR', 'todD'].flatMap((m) => [RUHE, einer('', 5, 9), ['update', 30, 10], ['eval', treff(1e6)], ['eval', `(g) => { const b = g.gang.bodies.at(-1); b.move = '${m}'; b.t = 0; return Math.round(b.end * 100); }`], ...LIEGT, ['update', 760, 95], ['eval', gilt('g.gang.bodies.length === 0')]])] },
  { name: 'basilisk-bild: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;', 5, 0), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'basilisk-bild: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer('', 5, 0), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt("g.gang.bodies.filter((b) => b.move !== 'hut').length === 1 && g.gang.bodies.at(-1).end < 2")], ['update', 150, 10], ['eval', gilt("!g.gang.bodies.some((b) => b.move !== 'hut')")]] },
  { name: 'basilisk-bild: betäubt im Starren, kalt, brennend', url, watch: W, steps: [START, ['eval', trupp([['basilisk', 5], ['basilisk', 5, 0.7, 'e.chill = 5;'], ['basilisk', 6, -0.6, 'e.burn = 3;']])], ['eval', bis('g.enemies.some((e) => e.type === "basilisk" && e.state === 2 && e.t > 0.2)')], ['eval', '(g, h) => { for (const e of g.enemies) if (e.type === "basilisk") h.call("brood.stun", e, 0.8); return g.enemies.map((e) => e.state); }'], ...BILD, ['update', 90, 15], ...BILD] },
  { name: 'basilisk-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=basilisk&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
