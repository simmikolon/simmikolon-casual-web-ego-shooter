// Schinder, gezeichnet (seine Regeln: schinder.mjs): kommt mit einer Flanke voran, wetzt im Gehen das Beil, rennt mit schleifendem Haken, dreht sich um
// sich selbst; schlägt der Reihe nach von oben, von der Seite und mit Haken und Beil; lässt den Haken kreisen, dreht sich mit, wirft, holt den Spieler
// Hand über Hand heran, holt ins Leere geworfen wieder ein; reißt ihm die Kette, setzt er sich hin. Bei halbem Leben fliegt der Balg davon. Jeder
// seiner Tode: im Schwung eingewickelt; an der Kette; im Sitzen; geplatzt; von hinten; gesprengt; verbrannt; erstarrt; über der Glut; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'flayer.hooks.length', 'flayer.hits', 'hurtLog.flayer', 'kills'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
/** einer allein; ohne f wirft er erst einmal nicht */
const einer = (f = 'e.fuse = 1e9;', d = 7, leben = 500) => ['eval', trupp([['flayer', d, 0, f]], { leben })];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.4, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (d, f, wann, soll, k = 1, davor = '') => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    g.flayer.hooks.length = 0;
    g.flayer.hooked = null;
    (${trupp([['flayer', d, 0, f]], { leben: 0 })})(g, h);
    g.gang.bodies.length = 0;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 900 && (n < 25 || !(${wann})); n++) g.update(1 / 60, idle);
    if (!(${wann})) throw new Error('so weit kam er nicht');
    e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x);
    ${davor}
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    if (!b || e.state !== 4) throw new Error('er steht noch: ' + e.state);
    if (b.worn !== e.fig.bare) throw new Error('falsch gekleidet: ' + b.move + ' ' + b.worn);
    sah.add(b.move);
    for (let n = 0; n < 90; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
/** läuft n Bilder und sammelt seine Gänge; alle aus soll müssen vorkommen, und kommt er mit der Flanke voran, muss er meist auch so stehen (links von ihm: a < 0) */
const gaenge = (n, soll) => `(g) => {
  const idle = ${IDLE};
  const sah = {};
  let quer = 0, weg = 0;
  for (let i = 0; i < ${n}; i++) {
    g.update(1 / 60, idle);
    const e = g.enemies[0], f = e.fig;
    const w = Math.hypot(e.x - g.x, e.z - g.z);
    if (w < 1.9) { e.x = g.x + ((e.x - g.x) / w) * 8; e.z = g.z + ((e.z - g.z) / w) * 8; f.px = e.x; f.pz = e.z; }
    if (e.state !== 1 || !f.gait) continue;
    sah[f.gait] = (sah[f.gait] ?? 0) + 1;
    if (f.gait !== 'seit') continue;
    let a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) > 0.8 && Math.abs(a) < 1.9 && (a < 0) === (f.turns === 0)) quer++;
    else weg++;
  }
  if (${JSON.stringify(soll)}.some((m) => !(sah[m] > 4)) || quer < weg) throw new Error('Gänge: ' + JSON.stringify(sah) + ', quer ' + quer + ', sonst ' + weg);
  return Object.entries(sah).sort().join(' ');
}`;
const BILD = [['frames', 2, 1], ['shot']];
const E = 'g.enemies[0]';
const HAKEN = (n) => `g.flayer.hooks.some((h) => h.state === ${n})`;
const HUT = "g.gang.bodies.filter((b) => b.move === 'hut').length";
const TOT = (m) => ['eval', gilt(`g.gang.bodies.at(-1).move === '${m}'`)];
const WIRFT = 'e.fuse = 0;';

export default [
  { name: 'schinder-bild: rennt, wetzt das Beil, eine Flanke voran, ein Wirbel', url, watch: W, steps: [START, RUHE, einer(), ['update', 20, 10], ...BILD, ['eval', gaenge(2400, ['rennen', 'vor', 'seit', 'wirbel'])], ...BILD, ['eval', lage('flayer')]] },
  { name: 'schinder-bild: drei Schläge, jeder anders', url, watch: W, steps: [START, RUHE, einer('e.fuse = 1e9;', 2.5), ...[1, 2, 0].flatMap((n) => [['eval', bis(`${E}.state === 2 && ${E}.fig.blows % 3 === ${n} && ${E}.t > 0.2`)], ...BILD, ['eval', bis(`${E}.state === 3`)], ['frames', 4, 1], ['shot'], ['frames', 8, 4], ['shot']]), ['eval', gilt('g.hurtLog.flayer > 0')]] },
  {
    name: 'schinder-bild: der Haken kreist, er dreht sich mit, wirft und holt ihn heran',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer(WIRFT),
      ['eval', bis(`${E}.state === 2 && ${E}.act === 1 && ${E}.t > 0.12`)],
      ['eval', gilt(`${E}.fig.whirl < 0`)],
      ...BILD,
      ['eval', bis(`${E}.fig.whirl >= 0`)],
      ['frames', 8, 4],
      ['shot'],
      // er hat sich ganz herumgedreht und sieht den Spieler wieder an, wenn der Haken fliegt
      ['eval', bis(HAKEN(0))],
      ['update', 1, 1],
      ['eval', gilt(`Math.abs(Math.sin((Math.atan2(g.z - ${E}.z, g.x - ${E}.x) - ${E}.fig.yaw) / 2)) < 0.12 && ${E}.fig.chain === 1`)],
      ...BILD,
      ['eval', bis(HAKEN(1))],
      ['update', 3, 1],
      ['eval', gilt(`${E}.fig.chain === 2`)],
      ...BILD,
      ['update', 10, 5],
      ...BILD,
      ['eval', bis(`${E}.state === 2 && ${E}.act === 0`)],
      ...BILD,
    ],
  },
  { name: 'schinder-bild: ins Leere geworfen, er holt ein', url, watch: W, steps: [START, RUHE, einer(WIRFT), ['eval', '(g) => (g.wards = 1)'], ['eval', bis(HAKEN(2))], ['update', 3, 1], ['eval', gilt(`${E}.fig.chain === 3`)], ...BILD, ['eval', bis('g.flayer.hooks.length === 0')], ['eval', gilt(`${E}.fig.rump < 0`)], ...BILD] },
  {
    name: 'schinder-bild: die Kette reißt, er sitzt da',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer(WIRFT),
      ['eval', bis(HAKEN(1))],
      ['update', 8, 4],
      ['eval', '(g) => { g.update(1 / 60, { mx: 0, mz: 1, turn: 0, fire: false, alt: false, dash: true }); return g.dash.t ?? g.dashT; }'],
      ['eval', bis(`${E}.fig.rump >= 0`)],
      ...[6, 12, 14, 12].flatMap((n) => [['update', n, 6], ...BILD]),
      ['eval', gilt(`${E}.fig.rump > 0.6 && ${E}.daze > 0`)],
      ['eval', bis(`${E}.daze <= 0`)],
      ['update', 2, 1],
      ['eval', gilt(`${E}.fig.rump < 0`)],
      ...BILD,
    ],
  },
  { name: 'schinder-bild: der Balg reißt ab', url, watch: W, steps: [START, RUHE, einer('e.fuse = 1e9;', 5, 16), ['update', 30, 10], ['eval', gilt(`!${E}.fig.bare`)], ['eval', treff(9)], ['update', 3, 1], ['eval', gilt(`${E}.fig.bare && ${HUT} === 1`)], ...BILD, ['update', 14, 4], ...BILD, ['update', 60, 10], ...BILD, ['eval', gaenge(1500, ['rennen', 'seit'])], ...BILD, ['update', 300, 30], ['eval', gilt(`${HUT} === 0`)]] },
  { name: 'schinder-bild: im Schwung gefällt, die eigene Kette', url, watch: W, steps: [START, ['eval', tode(7, WIRFT, 'e.state === 2 && e.act === 1 && e.t > 0.2', ['todM'])], RUHE, einer(WIRFT), ['eval', bis(`${E}.state === 2 && ${E}.act === 1 && ${E}.t > 0.3`)], ['eval', treff(1e6)], ['update', 14, 4], ...BILD, ['update', 60, 10], ...BILD] },
  { name: 'schinder-bild: an der Kette gefällt und im Sitzen', url, watch: W, steps: [START, ['eval', tode(7, WIRFT, 'e.fig?.chain === 2', ['todS'])], ...BILD, RUHE, einer(WIRFT), ['eval', bis(HAKEN(1))], ['update', 3, 1], ['eval', `(g, h) => { h.call('brood.stun', ${E}, 0.9); return 1; }`], ['update', 24, 6], ['eval', gilt(`${E}.fig.rump > 0.3`)], ['eval', treff(1e6)], TOT('todS'), ['update', 60, 10], ...BILD] },
  { name: 'schinder-bild: vor dem Spieler gefällt, mancher platzt', url, watch: W, steps: [START, ['eval', tode(5, 'e.fuse = 1e9;', 'e.state === 1', ['todK', 'todR', 'todX'])], ...BILD] },
  { name: 'schinder-bild: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode(5, 'e.fuse = 1e9;', 'e.state === 1', ['todK', 'todX'], -1)], ...BILD] },
  { name: 'schinder-bild: verbrannt', url, watch: W, steps: [START, ['eval', tode(5, 'e.fuse = 1e9;', 'e.state === 1', ['todK'], 1, 'e.burn = 2;')], ...BILD] },
  { name: 'schinder-bild: gesprengt, mit Balg und ohne', url, watch: W, steps: [START, ...['', ' e.hp = 1;'].flatMap((f) => [RUHE, einer('e.fuse = 1e9;' + f, 5, 16), ['update', 30, 10], ['eval', treff(1e6, true)], TOT('todX'), ['update', 16, 4], ...BILD, ['update', 60, 10], ...BILD])] },
  { name: 'schinder-bild: kniet und bleibt', url, watch: W, steps: [START, RUHE, einer('e.fuse = 1e9;', 5), ['update', 30, 10], ['eval', treff(1e6)], ['eval', "(g) => { const b = g.gang.bodies.at(-1); b.move = 'todK'; b.t = 0; return Math.round(b.end * 100); }"], ['update', 30, 10], ...BILD, ['update', 60, 10], ...BILD, ['update', 1500, 60], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'schinder-bild: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5; e.fuse = 1e9;', 5, 0), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'schinder-bild: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer('', 5, 0), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt("g.gang.bodies.filter((b) => b.move !== 'hut').length === 1 && g.gang.bodies.at(-1).end < 2")], ['update', 150, 10], ['eval', gilt("!g.gang.bodies.some((b) => b.move !== 'hut')")]] },
  { name: 'schinder-bild: betäubt im Ausholen, kalt, in Raserei', url, watch: W, steps: [START, ['eval', trupp([['flayer', 2], ['flayer', 5, 0.6, 'e.chill = 5; e.fuse = 0;'], ['flayer', 7, 0.3, 'e.frenzy = 20; e.fuse = 0;']])], ['eval', bis('g.enemies.some((e) => e.state === 2 && e.t > 0.2)')], ['eval', "(g, h) => { for (const e of g.enemies) h.call('brood.stun', e, 1); return g.enemies.map((e) => e.state); }"], ['update', 10, 5], ['eval', gilt('g.enemies.every((e) => e.state === 1 && e.fig.whirl < 0)')], ...BILD, ['update', 120, 20], ...BILD, ['eval', lage('flayer')]] },
  { name: 'schinder-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=schinder&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
