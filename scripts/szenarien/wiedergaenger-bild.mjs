// Wiedergänger, gezeichnet (seine Regeln: fussvolk.mjs, zeichnen.mjs): rennt heran, geht das letzte Stück hinter dem Schild, mal die eine, mal die
// andere Schulter voran; wirbelt; schlägt der Reihe nach von oben, mit links und mit der flachen Klinge; zerfällt, liegt, regt sich und steht wieder
// auf – ohne Schild und Harnisch, den Kopf in der Hand. Jeder seiner Tode: im zweiten Leben von vorn, im Lauf, von hinten; im Gebein zerschlagen;
// gesprengt; verbrannt; erstarrt; über der Glut; betäubt; der ganze Trupp; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'hurtLog.revenant', 'foot.risen', 'kills'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=beinhaus';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const einer = (f = '', d = 5, leben = 0) => ['eval', trupp([['revenant', d, 0, f]], { leben })];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.4, e.z, true, ${breaker}); return [e.state, e.lives, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (d, f, wann, soll, k = 1, davor = '') => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    (${trupp([['revenant', d, 0, f]], { leben: 0 })})(g, h);
    g.gang.bodies.length = 0;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 900 && (n < 25 || !(${wann})); n++) g.update(1 / 60, idle);
    if (!(${wann})) throw new Error('so weit kam er nicht');
    if (e.state !== 7) e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x);
    ${davor}
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    if (!b || e.state !== 4) throw new Error('er steht noch: ' + e.state);
    if (b.worn !== (e.lives === 0 && b.move !== 'todM' && ${!/state === 7/.test(wann)})) throw new Error('falsch gekleidet: ' + b.move + ' ' + b.worn);
    sah.add(b.move);
    for (let n = 0; n < 90; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
/** läuft n Bilder und sammelt seine Gänge; alle aus soll müssen vorkommen, und geht er seitlich, muss er meist auch so stehen (links von ihm: a < 0) */
const gaenge = (n, soll) => `(g) => {
  const idle = ${IDLE};
  const sah = {};
  let quer = 0, weg = 0;
  for (let i = 0; i < ${n}; i++) {
    g.update(1 / 60, idle);
    const e = g.enemies[0], f = e.fig;
    const w = Math.hypot(e.x - g.x, e.z - g.z);
    if (w < 1.6) { e.x = g.x + ((e.x - g.x) / w) * 5; e.z = g.z + ((e.z - g.z) / w) * 5; f.px = e.x; f.pz = e.z; }
    if (e.state !== 1 || !f.gait) continue;
    sah[f.gait] = (sah[f.gait] ?? 0) + 1;
    if (f.gait !== 'seit') continue;
    let a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) > 0.5 && Math.abs(a) < 1.6 && (a < 0) === (f.turns === 0)) quer++;
    else weg++;
  }
  if (${JSON.stringify(soll)}.some((m) => !(sah[m] > 4)) || quer < weg) throw new Error('Gänge: ' + JSON.stringify(sah) + ', quer ' + quer + ', sonst ' + weg);
  return Object.entries(sah).sort().join(' ');
}`;
/** er fällt zum ersten Mal, und der Lauf geht weiter bis kurz nach dem Aufstehen */
const NOCHMAL = [['eval', treff(1e6)], ['eval', gilt('g.enemies[0].state === 7 && g.enemies[0].lives === 0')], ['eval', bis('g.enemies[0].state === 1')]];
const BILD = [['frames', 2, 1], ['shot']];
const LIEGT = 'g.enemies[0].state === 7';
const HUT = "g.gang.bodies.filter((b) => b.move === 'hut').length";

export default [
  { name: 'wiedergaenger-bild: rennt heran, der Schild, eine Schulter voran, ein Wirbel', url, watch: W, steps: [START, RUHE, einer('e.cool = 99;', 8, 500), ['update', 20, 10], ...BILD, ['eval', gaenge(1500, ['rennen', 'vor', 'seit', 'wirbel'])], ...BILD, ['eval', lage('revenant')]] },
  { name: 'wiedergaenger-bild: drei Schläge, jeder anders', url, watch: W, steps: [START, RUHE, einer('', 3, 500), ...[1, 2, 0].flatMap((n) => [['eval', bis(`g.enemies[0].state === 2 && g.enemies[0].fig.blows % 3 === ${n} && g.enemies[0].t > 0.15`)], ...BILD, ['eval', bis('g.enemies[0].state === 3')], ['frames', 4, 1], ['shot'], ['frames', 8, 4], ['shot']]), ['eval', gilt('g.hurtLog.revenant > 0')]] },
  {
    name: 'wiedergaenger-bild: zerfällt, liegt, regt sich, steht auf',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer('e.cool = 99;', 6),
      ['update', 40, 10],
      ['eval', treff(1e6)],
      ['eval', gilt(`${LIEGT} && !g.enemies[0].fig.bare && g.gang.bodies.length === 0`)],
      ['eval', '(g) => (globalThis.lag0 = g.enemies[0].fig.yaw)'],
      ...[8, 16, 20].flatMap((n) => [['update', n, 4], ...BILD]),
      ['update', 40, 10],
      ['eval', gilt(`${LIEGT} && Math.abs(g.enemies[0].fig.yaw - globalThis.lag0) < 1e-6`)],
      ...BILD,
      ['eval', bis(`${LIEGT} && g.enemies[0].t > 2.5`)],
      ...BILD,
      ['eval', bis('g.enemies[0].state === 0')],
      ['update', 3, 1],
      // was er vergisst, bleibt liegen
      ['eval', gilt(`g.enemies[0].fig.bare && ${HUT} === 1 && g.foot.risen === 1`)],
      ...BILD,
      ['update', 12, 4],
      ...BILD,
      ['eval', bis('g.enemies[0].state === 1')],
      ['eval', gaenge(900, ['toben', 'seit', 'wirbel'])],
      ...BILD,
      ['eval', treff(1e6)],
      ['eval', gilt('g.enemies[0].state === 4 && g.gang.bodies.at(-1).worn')],
      ['update', 60, 10],
      ...BILD,
      ['eval', gilt(`${HUT} === 0`)],
    ],
  },
  { name: 'wiedergaenger-bild: die drei Schläge mit dem Kopf in der Hand', url, watch: W, steps: [START, RUHE, einer('', 4), ...NOCHMAL, ['eval', '(g) => (g.enemies[0].hp = g.enemies[0].maxHp = 500)'], ...[0, 1, 2].flatMap((n) => [['eval', bis(`g.enemies[0].state === 2 && g.enemies[0].fig.blows % 3 === ${n} && g.enemies[0].t > 0.15`)], ...BILD, ['eval', bis('g.enemies[0].state === 3')], ['frames', 4, 1], ['shot']])] },
  { name: 'wiedergaenger-bild: im Gebein zerschlagen', url, watch: W, steps: [START, ['eval', tode(4, 'e.cool = 99; e.hp = 0.1; g.damage(e, 1, 0, 0, e.x, e.y + 0.4, e.z, true);', 'e.state === 7 && e.t > 0.8', ['todM'])], RUHE, einer('e.cool = 99;', 4), ['eval', treff(1e6)], ['update', 60, 10], ['eval', treff(1)], ['eval', gilt(LIEGT)], ['update', 4, 1], ...BILD, ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies.at(-1).move === 'todM'")], ['update', 14, 4], ...BILD, ['update', 60, 10], ...BILD] },
  { name: 'wiedergaenger-bild: im zweiten Leben vor dem Spieler gefällt', url, watch: W, steps: [START, ['eval', tode(3, 'e.cool = 99; e.lives = 0;', "e.state === 1 && e.fig.gait !== 'toben'", ['todD', 'todK', 'todR'])], ...BILD] },
  { name: 'wiedergaenger-bild: im zweiten Leben im Lauf gefällt', url, watch: W, steps: [START, ['eval', tode(8, 'e.cool = 99; e.lives = 0;', "e.state === 1 && e.fig.gait === 'toben' && e.fig.pace > 1.6", ['todD', 'todK', 'todR', 'todS'])], ...BILD] },
  { name: 'wiedergaenger-bild: im zweiten Leben von hinten gefällt', url, watch: W, steps: [START, ['eval', tode(5, 'e.cool = 99; e.lives = 0;', 'e.state === 1', ['todK', 'todS'], -1)], ...BILD] },
  { name: 'wiedergaenger-bild: verbrannt, da hilft kein zweites Leben', url, watch: W, steps: [START, ['eval', tode(5, 'e.cool = 99;', 'e.state === 1', ['todD', 'todK'], 1, 'e.burn = 2;')], ...BILD] },
  { name: 'wiedergaenger-bild: gesprengt, in Rüstung und ohne', url, watch: W, steps: [START, ...['', ' e.lives = 0;'].flatMap((f) => [RUHE, einer('e.cool = 99;' + f), ['update', 30, 10], ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies.at(-1).move === 'todX'")], ['update', 16, 4], ...BILD, ['update', 60, 10], ...BILD])] },
  { name: 'wiedergaenger-bild: kniet und bleibt', url, watch: W, steps: [START, RUHE, einer('e.cool = 99; e.lives = 0;'), ['update', 30, 10], ['eval', treff(1e6)], ['eval', "(g) => { const b = g.gang.bodies.at(-1); b.move = 'todK'; b.t = 0; b.worn = false; return Math.round(b.end * 100); }"], ['update', 30, 10], ...BILD, ['update', 60, 10], ['eval', gilt('g.gang.bodies.at(-1).rang')], ...BILD, ['update', 900, 60], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'wiedergaenger-bild: erstarrt gefällt', url: '?arena=gruft', watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5; e.cool = 99;'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'wiedergaenger-bild: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer('e.lives = 0;'), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt("g.gang.bodies.filter((b) => b.move !== 'hut').length === 1 && g.gang.bodies.at(-1).end < 2")], ['update', 150, 10], ['eval', gilt("!g.gang.bodies.some((b) => b.move !== 'hut')")]] },
  { name: 'wiedergaenger-bild: betäubt im Ausholen, kalt, in Raserei', url, watch: W, steps: [START, ['eval', trupp([['revenant', 2], ['revenant', 4, 0.6, 'e.chill = 5;'], ['revenant', 6, 0.3, 'e.frenzy = 20;']])], ['eval', bis('g.enemies.some((e) => e.state === 2 && e.t > 0.2)')], ['eval', "(g, h) => { for (const e of g.enemies) h.call('brood.stun', e, 1); return g.enemies.map((e) => e.state); }"], ['update', 10, 5], ['eval', gilt('g.enemies.every((e) => e.state === 1)')], ...BILD, ['update', 120, 20], ...BILD, ['eval', lage('revenant')]] },
  { name: 'wiedergaenger-bild: das ganze Grab', url: '?arena=beinhaus&nohud', watch: W, steps: [START, RUHE, ['eval', "(g) => { g.enemies.length = 0; g.wave = 8; return g.squads.send('grab'); }"], ['update', 90, 30], ['eval', gilt("g.enemies.filter((e) => e.type === 'revenant').length === 4")], ...BILD, ['eval', '(g) => { for (const e of g.enemies.slice(0, 3)) g.damage(e, 1e6, 0.5, 0, e.x, e.y + 0.5, e.z, true); return g.enemies.map((e) => e.state); }'], ['update', 60, 10], ...BILD, ['update', 200, 20], ...BILD, ['eval', lage('revenant')]] },
  { name: 'wiedergaenger-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=wiedergaenger&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
