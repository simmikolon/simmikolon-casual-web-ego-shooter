// Ghul: rennt heran, reißt die Klauen hoch und schlägt zu, beim nächsten Mal beißt er. Ist die Hälfte seines Lebens weg, fliegt
// der linke Arm; unter „Morsch“ kommt er schon einarmig. Jeder seiner Tode, einmal von vorn, einmal in den Rücken; Explosion;
// Frost-Kern (da bleibt nichts liegen); mehr Tote, als liegen dürfen; einer in der Glut; Male, Raserei; der Zoo.
import { bis, gilt, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'gang.bodies.length', 'hurtLog.grunt', 'kills'];
const START = ['frames', 30, 30];
const url = '?arena=gruft';
const einer = (f = '', o = { leben: 0 }) => ['eval', trupp([['grunt', 6, 0, f]], o)];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.65, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** ein Dutzend Ghule nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (lauf, soll, k = 1) => `(g, h) => {
  const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };
  const sah = new Set();
  for (let i = 0; i < 14; i++) {
    (${trupp([['grunt', 6]], { leben: 0 })})(g, h);
    const e = g.enemies[0];
    e.seed = i * 0.61;
    for (let n = 0; n < ${lauf}; n++) g.update(1 / 60, idle);
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    sah.add(b.move);
    for (let n = 0; n < 40; n++) g.update(1 / 60, idle);
    if (b.t < 0.6 || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length) throw new Error('kam nicht vor: ' + fehlt + ' (gesehen: ' + [...sah] + ')');
  g.gang.bodies.length = 0;
  return [...sah].sort();
}`;

export default [
  { name: 'ghul: anrücken, Klauen und Zähne', url, watch: W, steps: [START, ['eval', trupp([['grunt', 7]])], ['update', 60, 5], ['frames', 2, 1], ['shot'], ['eval', bis('g.enemies[0].state === 2')], ['update', 8, 4], ['frames', 2, 1], ['shot'], ['update', 300, 10], ['eval', gilt('g.hurtLog.grunt > 0 && g.enemies[0].fig.blows > 3')], ['eval', lage()]] },
  { name: 'ghul: der Arm fliegt', url, watch: W, steps: [START, einer(), ['update', 30, 5], ['eval', treff(1)], ['eval', gilt('g.gang.bodies.length === 0')], ['eval', treff(1)], ['update', 4, 1], ['eval', gilt("g.enemies[0].fig.bare && g.gang.bodies.length === 1 && g.gang.bodies[0].move === 'hut'")], ['frames', 6, 2], ['shot'], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 2 && g.gang.bodies[1].worn')], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['update', 350, 50], ['eval', gilt("g.gang.bodies.length === 1 && g.gang.bodies[0].move !== 'hut'")]] },
  { name: 'ghul: im Lauf gefällt', url, watch: W, steps: [START, ['eval', tode(40, ['todM', 'todS', 'todR'])], ['frames', 2, 1], ['shot']] },
  { name: 'ghul: im Schlag gefällt', url, watch: W, steps: [START, ['eval', tode(150, ['todM', 'todK', 'todR'])]] },
  { name: 'ghul: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode(40, ['todS', 'todK'], -1)]] },
  { name: 'ghul: gesprengt', url, watch: W, steps: [START, einer(), ['update', 50, 10], ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies[0].move === 'todX'")], ['update', 16, 4], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot']] },
  { name: 'ghul: brennt', url, watch: W, steps: [START, einer('e.burn = 5;'), ['update', 20, 10], ['eval', treff(1e6)], ['eval', gilt("['todK', 'todD'].includes(g.gang.bodies.at(-1).move)")], ['update', 90, 10]] },
  { name: 'ghul: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'ghul: Morsch', url, watch: W, steps: [START, ['eval', "(g) => (g.mutator = 'brittle')"], einer(), ['eval', gilt('g.enemies[0].hp === 1')], ['update', 30, 10], ['eval', gilt('g.enemies[0].fig.bare && g.gang.bodies.length === 0')], ['frames', 2, 1], ['shot']] },
  { name: 'ghul: mehr Tote, als liegen dürfen', url, watch: W, steps: [START, ...[0, 1].flatMap(() => [['eval', trupp(Array.from({ length: 20 }, (_, i) => ['grunt', 4 + (i % 4), i * 0.31]), { leben: 0 })], ['update', 30, 10], ['eval', '(g) => { for (const e of [...g.enemies]) g.kill(e, false); return g.gang.bodies.length; }'], ['update', 10, 5]]), ['eval', gilt('g.gang.bodies.length === 40')], ['frames', 2, 1], ['shot'], ['update', 120, 20], ['eval', gilt('g.gang.bodies.length === 24')], ['update', 700, 100], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'ghul: ein Toter in der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer(), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.5, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt('g.gang.bodies.length === 1 && g.gang.bodies[0].end < 1')], ['update', 90, 10], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'ghul: Male, Raserei, betäubt', url, watch: W, steps: [START, ['eval', trupp([['grunt', 7, 0, "e.mark = 'haste';"], ['grunt', 7, 1, 'e.frenzy = 20;'], ['grunt', 6, 2, "e.mark = 'shield'; e.ward = 3;"], ['grunt', 5, 3]])], ['update', 60, 10], ['eval', "(g, h) => { h.call('brood.stun', g.enemies[3], 1); return 1; }"], ['frames', 2, 1], ['shot'], ['update', 300, 20], ['eval', lage()]] },
  { name: 'ghul: führt im Zoo alles vor', url: '?arena=gruft&zoo=ghul&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
