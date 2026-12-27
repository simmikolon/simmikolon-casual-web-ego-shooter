// Klageweib, gezeichnet (seine Regeln: klageweib.mjs): treibt heran, seitwärts um den Spieler und von ihm fort und sieht ihn dabei an; will sie
// andersherum, dreht sie sich im Totentanz; sie steht und ringt die Hände; sie holt Luft und schreit, mal so, mal so. Bei halbem Leben verliert sie
// Schleier und Kinnbinde, schlägt die Hände vors Gesicht und schreit fortan mit blankem Haar. Jeder ihrer Tode: im Luftholen; von vorn; von hinten;
// verbrannt; gesprengt; erstarrt; über der Glut; ihr Schrei; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'kills', 'notes.last|popup'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
/** eine allein; von selbst schreit sie nicht (`f` kann es ihr erlauben) */
const eine = (f = '', d = 7, leben = 500) => ['eval', trupp([['banshee', d, 0, 'e.cool = 1e3;' + f]], { leben })];
/** sie holt Luft, gleich wie weit weg er ist */
const HOLT = '(g) => { const e = g.enemies[0]; e.state = 2; e.t = 0; e.vx = e.vz = 0; return e.state; }';
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.4, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend nacheinander, jede aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (f, davor, soll, k = 1) => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    (${trupp([['banshee', 6, 0, 'e.cool = 1e3;' + f]], { leben: 0 })})(g, h);
    g.gang.bodies.length = 0;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 25; n++) g.update(1 / 60, idle);
    ${davor}
    e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x);
    (${treff(1e6, false, k)})(g);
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
/** treibt n Bilder und sammelt ihre Gänge; alle aus soll müssen vorkommen, und schaut sie zur Seite oder über die Schulter, dann dorthin, wo der Spieler ist (links von ihr: a < 0) */
const gaenge = (n, soll, zuNah) => `(g) => {
  const idle = ${IDLE};
  const sah = {};
  let gut = 0, falsch = 0;
  for (let i = 0; i < ${n}; i++) {
    g.update(1 / 60, idle);
    const e = g.enemies[0], f = e.fig;
    const w = Math.hypot(e.x - g.x, e.z - g.z);
    // (mal rückt man ihr auf den Leib, mal ist sie weit weg)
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
const SCHREI = 'g.shots.list.some((s) => s.kind === 7)';
const HUT = "g.gang.bodies.filter((b) => b.move === 'hut').length";
const TOT = (m) => ['eval', gilt(`g.gang.bodies.at(-1).move === '${m}'`)];
const RING = `(g) => (${E}.fig.whirl = 0, ${E}.fig.gait)`;
/** legt sich, vergeht und ist weg */
const LIEGT = [['update', 30, 10], ...BILD, ['update', 60, 10], ...BILD];

export default [
  { name: 'klageweib-bild: treibt heran, seitwärts, fort, ringt die Hände', url, watch: W, steps: [START, RUHE, eine(), ['update', 20, 10], ...BILD, ['eval', gaenge(2400, ['gehen', 'seit', 'flucht'], [13, 3, 6.5, 4])], ...BILD, ['eval', lage('banshee')], ...[0, 1, 2].flatMap(() => [['frames', 40, 20], ['shot']])] },
  { name: 'klageweib-bild: Totentanz', url, watch: W, steps: [START, RUHE, eine(), ['update', 40, 10], ['eval', RING], ['update', 2, 1], ['eval', gilt(`${E}.fig.gait === 'wirbel'`)], ...[0, 1, 2].flatMap(() => [['update', 8, 4], ...BILD]), ['update', 60, 10], ['eval', gilt(`${E}.fig.whirl < 0 && ${E}.fig.gait !== 'wirbel'`)], ...BILD] },
  {
    name: 'klageweib-bild: holt Luft und schreit, mal so, mal so',
    url,
    watch: W,
    steps: [START, RUHE, eine(), ['update', 30, 10], ...[1, 0].flatMap((n) => [['eval', `(g) => (${E}.fig.blows = ${1 - n})`], ['eval', HOLT], ['update', 14, 7], ...BILD, ['update', 14, 7], ...BILD, ['eval', gilt(`${E}.state === 2 && (${E}.fig.blows & 1) === ${n} && !${E}.fig.bare`)], ['eval', bis(`${E}.state === 3`)], ['eval', gilt(SCHREI)], ['frames', 4, 1], ['shot'], ['frames', 10, 5], ['shot'], ['frames', 20, 10], ['shot'], ['eval', bis(`${E}.state === 1`)], ['update', 20, 10]])],
  },
  {
    name: 'klageweib-bild: Schleier und Binde reißen',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      eine('', 5, 9),
      ['update', 30, 10],
      ['eval', gilt(`!${E}.fig.bare`)],
      ['eval', treff(5)],
      ['update', 3, 1],
      ['eval', gilt(`${E}.fig.bare && ${HUT} === 1 && ${E}.fig.rump >= 0`)],
      ...BILD,
      ...[10, 16, 20].flatMap((n) => [['update', n, 5], ...BILD]),
      ['update', 60, 10],
      ['eval', gilt(`${E}.fig.rump < 0`)],
      ['eval', gaenge(1200, ['seit', 'flucht'], [3, 6.5])],
      ...BILD,
      // ... und nun schreit sie mit blankem Haar
      ['eval', HOLT],
      ['update', 30, 10],
      ...BILD,
      ['eval', bis(`${E}.state === 3`)],
      ['frames', 4, 1],
      ['shot'],
      ['eval', lage('banshee')],
    ],
  },
  {
    name: 'klageweib-bild: der Schleier reißt mitten im Luftholen',
    url,
    watch: W,
    steps: [START, RUHE, eine('', 5, 9), ['update', 30, 10], ['eval', HOLT], ['update', 20, 10], ['eval', treff(5)], ['update', 3, 1], ['eval', gilt(`${E}.fig.bare && ${HUT} === 1 && ${E}.fig.rump < 0 && ${E}.state === 2`)], ...BILD, ['eval', bis(`${E}.state === 3`)], ['frames', 4, 1], ['shot']],
  },
  { name: 'klageweib-bild: im Luftholen gefällt, mit Schleier', url, watch: W, steps: [START, ['eval', tode('', `(${HOLT})(g); for (let n = 0; n < 36; n++) g.update(1 / 60, idle);`, ['todM'])], RUHE, eine('', 5, 9), ['update', 30, 10], ['eval', HOLT], ['update', 40, 10], ['eval', treff(1e6)], TOT('todM'), ['update', 20, 5], ...BILD, ...LIEGT] },
  { name: 'klageweib-bild: im Luftholen gefällt, ohne Schleier', url, watch: W, steps: [START, ['eval', tode('e.hp = 3;', `(${treff(1)})(g); (${HOLT})(g); for (let n = 0; n < 36; n++) g.update(1 / 60, idle);`, ['todM'])], RUHE, eine('', 5, 9), ['update', 30, 10], ['eval', treff(5)], ['update', 30, 10], ['eval', HOLT], ['update', 40, 10], ['eval', treff(1e6)], TOT('todM'), ['update', 20, 5], ...BILD, ...LIEGT] },
  { name: 'klageweib-bild: von vorn gefällt', url, watch: W, steps: [START, ['eval', tode('', '', ['todD', 'todK', 'todR', 'todS'])], ...BILD] },
  { name: 'klageweib-bild: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode('', '', ['todD', 'todK', 'todS'], -1)], ...BILD] },
  { name: 'klageweib-bild: ohne Schleier gefällt', url, watch: W, steps: [START, ['eval', tode('e.hp = 3;', `(${treff(1)})(g); for (let n = 0; n < 90; n++) g.update(1 / 60, idle);`, ['todD', 'todK', 'todR', 'todS'])], ...BILD] },
  { name: 'klageweib-bild: verbrannt', url, watch: W, steps: [START, ['eval', tode('', 'e.burn = 2;', ['todK'])], ...BILD] },
  { name: 'klageweib-bild: gesprengt, mit Schleier und ohne', url, watch: W, steps: [START, ...['', 'e.hp = 1;'].flatMap((f) => [RUHE, eine(f, 5, 9), ['update', 30, 10], ['eval', treff(1e6, true)], TOT('todX'), ['update', 16, 4], ...BILD, ['update', 60, 10], ...BILD])] },
  { name: 'klageweib-bild: jeder Tod aus der Nähe, bis sie weg ist', url, watch: W, steps: [START, ...['todS', 'todK', 'todR', 'todD'].flatMap((m) => [RUHE, eine('', 5, 9), ['update', 30, 10], ['eval', treff(1e6)], ['eval', `(g) => { const b = g.gang.bodies.at(-1); b.move = '${m}'; b.t = 0; return Math.round(b.end * 100); }`], ...LIEGT, ['update', 760, 95], ['eval', gilt('g.gang.bodies.length === 0')]])] },
  { name: 'klageweib-bild: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], eine('e.chill = 5;', 5, 0), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'klageweib-bild: eine Tote über der Glut', url: '?arena=hoelle', watch: W, steps: [START, eine('', 5, 0), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt("g.gang.bodies.filter((b) => b.move !== 'hut').length === 1 && g.gang.bodies.at(-1).end < 2")], ['update', 150, 10], ['eval', gilt("!g.gang.bodies.some((b) => b.move !== 'hut')")]] },
  { name: 'klageweib-bild: betäubt im Luftholen, kalt, brennend', url, watch: W, steps: [START, ['eval', trupp([['banshee', 5], ['banshee', 5, 0.7, 'e.chill = 5;'], ['banshee', 6, -0.6, 'e.burn = 3;']])], ['eval', bis('g.enemies.some((e) => e.type === "banshee" && e.state === 2 && e.t > 0.2)')], ['eval', '(g, h) => { for (const e of g.enemies) if (e.type === "banshee") h.call("brood.stun", e, 0.8); return g.enemies.map((e) => e.state); }'], ...BILD, ['update', 90, 15], ...BILD] },
  { name: 'klageweib-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=klageweib&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
