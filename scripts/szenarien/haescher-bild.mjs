// Der Häscher im Bild (was er tut, prüft haescher.mjs): umkreist einen und dreht den Kopf mit, nach beiden Seiten; duckt sich, setzt,
// landet; der Maulkorb springt ab; jeder seiner Tode: aus dem Stand, im Lauf (er überschlägt sich), in den Rücken, mitten im Satz,
// brennend, gesprengt; Frost-Kern (da bleibt nichts liegen); eine Meute; über der Glut; betäubt; im Satz erstarrt; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'hurtLog.leaper', 'kills'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const einer = (f = '', d = 5) => ['eval', trupp([['leaper', d, 0, f]], { leben: 0 })];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.6, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend Häscher nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? blick = wohin er dabei sieht (1 = zum Spieler, -1 = weg) */
const tode = (wann, soll, blick = 1) => `(g, h) => {
  const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    (${trupp([['leaper', 5]], { leben: 0 })})(g, h);
    const e = g.enemies[0];
    e.seed = i * 0.61;
    for (let n = 0; n < 900 && (n < 30 || !(${wann})); n++) g.update(1 / 60, idle);
    if (!(${wann})) throw new Error('so weit kam es nicht');
    if (e.state !== 5) e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x) + ${blick < 0 ? 'Math.PI' : 0};
    (${treff(1e6)})(g);
    const b = g.gang.bodies.at(-1);
    sah.add(b.move);
    for (let n = 0; n < 150; n++) g.update(1 / 60, idle);
    if (b.t < 2 || !b.down || Math.abs(b.y - g.arena.groundAt(b.x, b.z)) > 0.01 || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;

export default [
  { name: 'häscher-bild: duckt sich, setzt, landet', url, watch: W, steps: [START, RUHE, einer('e.cool = 0;'), ['eval', bis('g.enemies[0].state === 2 && g.enemies[0].t > 0.25')], ['frames', 2, 1], ['shot'], ['eval', bis('g.enemies[0].state === 5 && g.enemies[0].leapT < g.enemies[0].leapD * 0.6')], ['frames', 1, 1], ['shot'], ['eval', bis('g.enemies[0].state === 3')], ['eval', gilt("Math.abs(Math.cos(g.enemies[0].fig.yaw) - g.enemies[0].leapX) < 0.2")], ['frames', 2, 1], ['shot'], ['update', 24, 4], ['frames', 2, 1], ['shot']] },
  { name: 'häscher-bild: umkreist einen, den Kopf nach beiden Seiten', url, watch: W, steps: [START, ['eval', trupp([['leaper', 5, 0, 'e.cool = 1e9;'], ['leaper', 5, 0.8, 'e.cool = 1e9;'], ['leaper', 10, -0.6, 'e.cool = 1e9;']])], ['eval', `(g) => { const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; const sah = new Set(); for (let n = 0; n < 900; n++) { g.update(1 / 60, idle); for (const e of g.enemies) if (e.type === 'leaper') sah.add(e.fig.gait + (e.fig.gait === 'seit' ? e.fig.turns : '')); } for (const m of ['rennen', 'seit0', 'seit1']) if (!sah.has(m)) throw new Error('nie gesehen: ' + m + ' (' + [...sah] + ')'); return [...sah].sort(); }`], ['frames', 2, 1], ['shot'], ['update', 40, 10], ['frames', 2, 1], ['shot']] },
  { name: 'häscher-bild: der Maulkorb springt ab', url, watch: W, steps: [START, RUHE, einer('e.cool = 1e9;'), ['update', 20, 10], ['eval', treff(2)], ['update', 1, 1], ['eval', gilt("g.enemies[0].fig.bare && g.gang.bodies.length === 1 && g.gang.bodies[0].move === 'hut'")], ['update', 12, 4], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 2 && g.gang.bodies[1].worn')], ['update', 90, 10], ['frames', 2, 1], ['shot']] },
  { name: 'häscher-bild: im Lauf gefällt', url, watch: W, steps: [START, ['eval', tode("e.state === 1 && e.fig.pace > 1.9 && e.fig.gait !== ''", ['todS', 'todR', 'todK'])], ['frames', 2, 1], ['shot']] },
  { name: 'häscher-bild: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode("e.state === 1 && e.fig.pace > 1.9 && e.fig.gait !== ''", ['todS'], -1)]] },
  { name: 'häscher-bild: geduckt gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 2 && e.t > 0.2', ['todK', 'todR'])], ['frames', 2, 1], ['shot']] },
  { name: 'häscher-bild: mitten im Satz gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 5 && e.leapT < e.leapD * 0.6', ['todM'])], RUHE, einer('e.cool = 0;'), ['eval', bis('g.enemies[0].state === 5 && g.enemies[0].leapT < g.enemies[0].leapD * 0.6')], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.at(-1).y > 0.2')], ['update', 5, 1], ['frames', 2, 1], ['shot']] },
  { name: 'häscher-bild: gesprengt', url, watch: W, steps: [START, RUHE, einer('e.cool = 1e9;'), ['update', 30, 10], ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies.length === 2 && g.gang.bodies.some((b) => b.move === 'todX' && b.worn) && g.gang.bodies.some((b) => b.move === 'hut')")], ['update', 16, 4], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot']] },
  { name: 'häscher-bild: brennt', url, watch: W, steps: [START, RUHE, einer('e.cool = 1e9; e.burn = 5; e.hp = e.maxHp = 1e4;'), ['update', 20, 10], ['eval', treff(1e6)], ['eval', gilt("['todK', 'todR'].includes(g.gang.bodies.at(-1).move)")], ['update', 60, 10], ['frames', 2, 1], ['shot']] },
  { name: 'häscher-bild: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'häscher-bild: eine Meute', url, watch: W, steps: [START, ['eval', trupp([['leaper', 5, -0.3], ['leaper', 6, 0.3], ['leaper', 5.5, 0], ['grunt', 4, 0.5]], { leben: 0 })], ['update', 30, 10], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['eval', '(g) => { for (const e of [...g.enemies]) g.kill(e, false); return g.gang.bodies.length; }'], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['update', 660, 60], ['eval', gilt("g.gang.bodies.every((b) => b.who.id !== 'ha')")]] },
  { name: 'häscher-bild: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer(), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); return best; }"], ['eval', treff(1e6)], ['update', 10, 5], ['eval', gilt('g.gang.bodies.at(-1).burnt && g.gang.bodies.at(-1).end < 2')], ['update', 150, 15], ['eval', gilt("g.gang.bodies.every((b) => b.who.id !== 'ha')")]] },
  { name: 'häscher-bild: betäubt', url, watch: W, steps: [START, ['eval', trupp([['leaper', 5], ['leaper', 4, 0.6, 'e.chill = 5;']])], ['update', 4, 1], ['eval', "(g, h) => { for (const e of g.enemies) h.call('brood.stun', e, 1); return g.enemies.map((e) => e.state); }"], ['update', 10, 5], ['frames', 2, 1], ['shot'], ['update', 300, 20], ['eval', lage()]] },
  { name: 'häscher-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=haescher&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
