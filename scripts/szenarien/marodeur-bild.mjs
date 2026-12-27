// Marodeur und Flaschenteufel, gezeichnet (ihre Regeln: marodeur.mjs): Er läuft, weicht seitlich aus und zeigt auf der Flucht die Flasche; stützt die Muskete auf, zischt,
// schießt, lädt in vierzehn Bildern, schlägt mit dem Kolben, tritt mit dem Huf. Bei halbem Leben fliegt der Helm. Jeder seiner Tode, und wann dabei die Flasche
// zerbricht. Die Teufel, alle drei: purzeln heraus, stechen, purzeln weg, tanzen, sterben. Erstarrt, über der Glut, benommen, brennend; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'kills', 'marauder.hatching', 'notes.last|popup'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const E = 'g.enemies[0]';
/** einer allein; von selbst schießt und sticht er nicht (`f` kann es ihm erlauben) */
const einer = (f = '', d = 7, leben = 500, wer = 'marauder') => ['eval', trupp([[wer, d, 0, 'e.cool = 1e3;' + f]], { leben })];
const treff = (dmg, breaker = false, von = 1) => `(g) => { const e = g.enemies[0]; const x = (e.x - g.x) * ${von}, z = (e.z - g.z) * ${von}, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, x / l, z / l, e.x, e.y + 0.5, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** drei Dutzend nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (wer, f, davor, soll, d = 5, von = 1) => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 36; i++) {
    (${trupp([[wer, d, 0, 'e.cool = 1e3;' + f]], { leben: 0 })})(g, h);
    g.gang.bodies.length = 0;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 25; n++) g.update(1 / 60, idle);
    ${davor}
    (${treff(1e6, false, von)})(g);
    const b = g.gang.bodies.at(-1);
    if (!b || e.state !== 4) throw new Error('er steht noch: ' + e.state);
    if (b.worn !== e.fig.bare || b.face !== e.fig.turns) throw new Error('falsch gekleidet: ' + b.move + ' ' + b.worn + ' ' + b.face);
    sah.add(b.move);
    for (let n = 0; n < 130; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
    if ('${wer}' === 'marauder' && !b.rang) throw new Error('die Flasche ist noch heil: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
/** n Bilder lang immer wieder zu nah, zu weit und gerade recht, mal mit geladener, mal mit leerer Muskete: Sieht man ihn dabei von allen Seiten? */
const reigen = (n) => `(g) => {
  const idle = ${IDLE};
  const seiten = new Set(), gang = new Set();
  for (let i = 0; i < ${n}; i++) {
    const e = g.enemies[0], f = e.fig;
    if (i % 150 === 0) {
      const a = Math.atan2(e.z - g.z, e.x - g.x), r = [2.4, 6, 10, 3.2][(i / 150) % 4];
      f.px = e.x = g.x + Math.cos(a) * r;
      f.pz = e.z = g.z + Math.sin(a) * r;
      e.state = 1;
      e.act = (i / 150) & 1;
      e.near = 2;
      e.cool = 1e3;
    }
    g.update(1 / 60, idle);
    gang.add(f.gait);
    const a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw;
    seiten.add(((Math.round((a / Math.PI) * 4) % 8) + 8) % 8);
  }
  if (seiten.size < 8 || ['gehen', 'rennen', 'seit', 'flucht'].some((m) => !gang.has(m))) throw new Error('Reigen: Seiten ' + [...seiten].sort() + ', Gang ' + [...gang]);
  return [seiten.size, [...gang].sort()];
}`;
const BILD = [['frames', 2, 1], ['shot']];
const HUT = "g.gang.bodies.filter((b) => b.move === 'hut').length";
const TOT = (m) => ['eval', gilt(`g.gang.bodies.at(-1).move === '${m}'`)];
/** legt sich, liegt, verblasst */
const LIEGT = [['update', 30, 10], ...BILD, ['update', 60, 10], ...BILD];
const lauf = (n) => `for (let n = 0; n < ${n}; n++) g.update(1 / 60, idle);`;
/** er zielt: `struck` = es brennt schon auf der Pfanne */
const ZIELT = (n) => `e.state = 2; e.actN = 0; e.struck = false; e.t = 0; ${lauf(n)}`;
const LAEDT = (n) => `e.act = 1; e.near = 0; e.state = 1; ${lauf(n)} if (e.actN !== 3 || e.state !== 3) throw new Error('er lädt nicht: ' + e.state + ' ' + e.actN);`;

export default [
  { name: 'marodeur-bild: läuft, weicht aus und flieht, von allen Seiten', url: '?arena=sturmfeste', watch: W, steps: [START, RUHE, einer(), ['update', 20, 10], ...[0, 1, 2, 3].flatMap(() => [['update', 24, 8], ...BILD]), ['eval', reigen(1800)], ...BILD, ['eval', lage('marauder')]] },
  {
    name: 'marodeur-bild: legt an, zischt, schießt, läuft weg, lädt',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer('e.cool = 0;', 6),
      ['eval', bis(`${E}.state === 2`)],
      ...[0, 1, 2, 3].flatMap(() => [['update', 9, 3], ...BILD]),
      ['eval', bis(`${E}.struck`)],
      ['eval', gilt(`${E}.fig.cue >= 1`)],
      ...BILD,
      ['eval', bis(`${E}.fig.shots === 1`)],
      ['eval', gilt(`${E}.state === 3 && ${E}.actN === 0 && ${E}.fuse > 0`)],
      ...[0, 1, 2, 3].flatMap(() => [...BILD, ['update', 6, 3]]),
      ['eval', bis(`${E}.state === 3 && ${E}.actN === 3`)],
      ...[0, 1, 2, 3, 4, 5, 6].flatMap(() => [['update', 18, 9], ...BILD]),
      ['eval', gilt(`${E}.fig.cue >= 5`)],
      ['eval', bis(`${E}.act === 0`)],
      ...BILD,
    ],
  },
  { name: 'marodeur-bild: hat er getroffen, jubelt er', url, watch: W, steps: [START, RUHE, einer('e.cool = 0;', 4), ['eval', bis(`${E}.fig?.glee`)], ['update', 12, 4], ['eval', gilt(`${E}.state === 3 && ${E}.actN === 0`)], ...BILD, ['frames', 10, 5], ['shot']] },
  { name: 'marodeur-bild: Kolben und Huf', url, watch: W, steps: [START, RUHE, ...[1, 2].flatMap((job) => [einer('e.wheelT = 1e3;', 1.5), ['update', 6, 3], ['eval', `(g) => { const e = ${E}; e.state = 2; e.actN = ${job}; e.struck = true; e.t = 0; e.vx = e.vz = 0; return e.fig.turns; }`], ...[0, 1, 2].flatMap(() => [['update', 6, 3], ...BILD]), ['eval', bis(`${E}.state === 3`)], ...[0, 1, 2].flatMap(() => [['frames', 6, 3], ['shot']])])] },
  {
    name: 'marodeur-bild: der Helm fliegt, und die Flasche bekommt einen Sprung',
    url,
    watch: W,
    steps: [START, RUHE, einer('', 5, 7), ['update', 30, 10], ['eval', gilt(`!${E}.fig.bare`)], ['eval', treff(4)], ['update', 3, 1], ['eval', gilt(`${E}.fig.bare && ${HUT} === 1`)], ...BILD, ...[10, 14, 16].flatMap((n) => [['update', n, 5], ...BILD]), ['eval', `(g) => { const e = ${E}; e.cool = 0; return e.hp; }`], ['eval', bis(`${E}.state === 2 && ${E}.t > 0.6`)], ...BILD, ['eval', bis(`${E}.state === 3 && ${E}.actN === 3 && ${E}.t > 1`)], ...BILD, ['eval', lage('marauder')]],
  },
  { name: 'marodeur-bild: im Anschlag gefällt, geht der Schuss noch los', url, watch: W, steps: [START, ...[20, 58].flatMap((n) => [['eval', tode('marauder', '', ZIELT(n), ['todD'])], RUHE, einer('', 5, 7), ['update', 30, 10], ['eval', `(g) => { const e = ${E}, idle = ${IDLE}; ${ZIELT(n)} return e.struck; }`], ['eval', treff(1e6)], TOT('todD'), ['update', 20, 5], ...BILD, ...LIEGT])] },
  { name: 'marodeur-bild: beim Laden gefällt, holen sie ihn', url, watch: W, steps: [START, ['eval', tode('marauder', '', LAEDT(60), ['todK', 'todM'])], ...BILD] },
  { name: 'marodeur-bild: im Laufen gefällt', url, watch: W, steps: [START, ['eval', tode('marauder', '', '', ['todD', 'todK', 'todM', 'todR'])], ...BILD] },
  { name: 'marodeur-bild: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode('marauder', 'e.def = { ...e.def, speed: 0 };', '', ['todD', 'todK'], 5, -1)], ...BILD] },
  { name: 'marodeur-bild: ohne Helm gefällt', url, watch: W, steps: [START, ['eval', tode('marauder', 'e.hp = 6;', `(${treff(2)})(g); ${lauf(55)} g.gang.bodies.length = 0;`, ['todD', 'todK', 'todM', 'todR'])], ...BILD] },
  { name: 'marodeur-bild: gesprengt, mit Helm und ohne', url, watch: W, steps: [START, ...['', 'e.hp = 1;'].flatMap((f) => [RUHE, einer(f, 5, 7), ['update', 30, 10], ['eval', treff(1e6, true)], TOT('todX'), ['update', 16, 4], ...BILD, ['update', 60, 10], ...BILD])] },
  { name: 'marodeur-bild: sein Pulver brennt', url, watch: W, steps: [START, RUHE, einer('', 6), ['update', 20, 10], ['eval', `(g) => (g.marauder.spark(${E}), 0)`], ...[0, 1, 2].flatMap(() => [['update', 9, 3], ...BILD]), ['eval', bis('g.marauder.blown === 1', 60)], TOT('todX'), ...[0, 1, 2].flatMap(() => [['update', 9, 3], ...BILD]), ['update', 60, 10], ...BILD] },
  { name: 'marodeur-bild: jeder Tod aus der Nähe, bis er weg ist', url, watch: W, steps: [START, ...['todR', 'todK', 'todD', 'todM'].flatMap((m) => [RUHE, einer('', 5, 7), ['update', 30, 10], ['eval', treff(1e6)], ['eval', `(g) => { g.marauder.hatch.length = 0; const b = g.gang.bodies.at(-1); b.move = '${m}'; b.t = 0; return Math.round(b.end * 100); }`], ...LIEGT, ['update', 760, 95], ['eval', gilt('g.gang.bodies.length === 0')]])] },
  { name: 'marodeur-bild: die beiden purzeln aus der Flasche', url, watch: W, steps: [START, RUHE, einer('', 5, 7), ['update', 30, 10], ['eval', treff(1e6)], ['eval', bis("g.enemies.filter((e) => e.type === 'familiar').length === 2", 40)], ['eval', gilt("g.gang.bodies.at(-1).rang && g.enemies.filter((e) => e.type === 'familiar').some((e) => e.state === 5)")], ...[0, 1, 2, 3, 4].flatMap(() => [['frames', 7, 1], ['shot']]), ['eval', gilt("new Set(g.enemies.filter((e) => e.type === 'familiar').map((e) => e.fig.turns)).has(2)")], ['update', 60, 10], ...BILD] },
  {
    name: 'marodeur-bild: die drei Teufel stechen, purzeln weg und tanzen',
    url,
    watch: W,
    steps: [
      START,
      ...[0, 1, 2].flatMap((n) => [
        RUHE,
        einer('e.cool = 0;', 3, 500, 'familiar'),
        ['update', 1, 1],
        ['eval', `(g) => (${E}.fig.turns = ${n})`],
        ['eval', bis(`${E}.state === 2`)],
        ['update', 10, 5],
        ...BILD,
        ['eval', bis(`${E}.state === 5`)],
        ['update', 4, 2],
        ...BILD,
        ['eval', bis(`${E}.state === 3`)],
        ['update', 6, 3],
        ...BILD,
        ['eval', bis(`${E}.state === 5 && ${E}.actN === 2`, 60)],
        ...[0, 1, 2, 3].flatMap(() => [['update', 6, 3], ...BILD]),
        ['eval', treff(1)],
        ['update', 3, 1],
        ...BILD,
      ]),
      ['eval', trupp([['familiar', 3], ['familiar', 3.4, 0.4], ['familiar', 3.2, -0.4]], { hp: 1 })],
      ['eval', '(g) => ((g.lives = 0), 0)'],
      ['update', 240, 20],
      ['shot'],
    ],
  },
  { name: 'marodeur-bild: ein Teufel stirbt', url, watch: W, steps: [START, ['eval', tode('familiar', '', '', ['todD', 'todK', 'todR'])], ['eval', tode('familiar', 'e.def = { ...e.def, speed: 0 };', '', ['todD', 'todK'], 5, -1)], ['eval', tode('familiar', '', 'e.burn = 2;', ['todK'])], ...['todR', 'todD', 'todK'].flatMap((m) => [RUHE, einer('', 3, 7, 'familiar'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', `(g) => { const b = g.gang.bodies.at(-1); b.move = '${m}'; b.t = 0; return Math.round(b.end * 100); }`], ...LIEGT, ['update', 400, 80], ['eval', gilt('g.gang.bodies.length === 0')]]), RUHE, einer('', 3, 7, 'familiar'), ['update', 10, 5], ['eval', treff(1e6, true)], TOT('todX'), ['update', 14, 7], ...BILD, ...LIEGT] },
  { name: 'marodeur-bild: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;', 5, 0), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'marodeur-bild: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer('', 5, 0, 'familiar'), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt("g.gang.bodies.length === 1 && g.gang.bodies.at(-1).end < 2")], ['update', 150, 10], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'marodeur-bild: benommen, kalt, brennend, hastig', url, watch: W, steps: [START, ['eval', trupp([['marauder', 5, 0, 'e.cool = 9;'], ['marauder', 5, 0.7, 'e.chill = 5; e.cool = 9;'], ['familiar', 6, -0.6, 'e.burn = 3; e.cool = 9;'], ['marauder', 7, 0.3, "e.mark = 'haste'; e.cool = 0.4;"], ['familiar', 4, 0.2, 'e.cool = 9;']])], ['update', 40, 10], ['eval', '(g, h) => { h.call("brood.stun", g.enemies[0], 0.8); h.call("brood.stun", g.enemies[4], 0.8); return g.enemies.map((e) => e.state); }'], ...[0, 1].flatMap(() => [['update', 10, 5], ...BILD]), ['update', 90, 15], ...BILD] },
  { name: 'marodeur-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=marodeur&nohud', watch: ['enemies.length'], steps: [['frames', 600, 50], ['shot']] },
  { name: 'marodeur-bild: die Teufel im Zoo', url: '?arena=gruft&zoo=flaschenteufel&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
