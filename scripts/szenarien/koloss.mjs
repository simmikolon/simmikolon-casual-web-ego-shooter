// Koloss: stapft heran, wuchtet den Grabstein über den Kopf und schlägt zu, beim nächsten Mal fegt er ihn flach über den Boden.
// Ist die Hälfte seines Lebens weg, springt ihm ein Fassreifen und der Stein ist angeschlagen; unter „Morsch“ kommt er schon so.
// Jeder seiner Tode: aus dem Lauf, mitten im Ausholen (da trifft ihn der eigene Stein), in den Rücken; Explosion; brennend;
// Frost-Kern (da bleibt nichts liegen); mehrere Tote; einer in der Glut; Male, Raserei, betäubt; der Zoo.
import { bis, gilt, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'shake', 'gang.bodies.length', 'hurtLog.brute', 'kills'];
const START = ['frames', 30, 30];
const url = '?arena=gruft';
const einer = (f = '', o = { leben: 0 }) => ['eval', trupp([['brute', 6, 0, f]], o)];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.8, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** ein Dutzend Kolosse nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (wann, soll, k = 1) => `(g, h) => {
  const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };
  const sah = new Set();
  for (let i = 0; i < 12; i++) {
    (${trupp([['brute', 6]], { leben: 0 })})(g, h);
    const e = g.enemies[0];
    e.seed = i * 0.61;
    // (erst muss er sich dem Spieler zugewandt haben)
    for (let n = 0; n < 600 && (n < 30 || !(${wann})); n++) g.update(1 / 60, idle);
    if (!(${wann})) throw new Error('so weit kam er nicht');
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    sah.add(b.move);
    for (let n = 0; n < 80; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || !b.rang || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  g.gang.bodies.length = 0;
  return [...sah].sort();
}`;

export default [
  { name: 'koloss: anrücken, Schlag und Feger', url, watch: W, steps: [START, ['eval', trupp([['brute', 6]])], ['update', 60, 5], ['frames', 2, 1], ['shot'], ['eval', bis('g.enemies[0].state === 2')], ['update', 12, 4], ['frames', 2, 1], ['shot'], ['eval', bis('g.enemies[0].state === 3')], ['update', 6, 2], ['frames', 2, 1], ['shot'], ['update', 360, 10], ['eval', gilt('g.hurtLog.brute > 0 && g.enemies[0].fig.blows > 3')], ['eval', lage()]] },
  { name: 'koloss: der Reifen springt', url, watch: W, steps: [START, einer(), ['update', 30, 5], ['eval', treff(14)], ['eval', gilt('g.gang.bodies.length === 0')], ['eval', treff(2)], ['update', 4, 1], ['eval', gilt("g.enemies[0].fig.bare && g.gang.bodies.length === 1 && g.gang.bodies[0].move === 'hut'")], ['frames', 6, 2], ['shot'], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 2 && g.gang.bodies[1].worn')], ['update', 90, 10], ['frames', 2, 1], ['shot'], ['update', 800, 50], ['eval', gilt("!g.gang.bodies.some((b) => b.move === 'hut')")]] },
  { name: 'koloss: im Lauf gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 1', ['todK', 'todR'])], ['frames', 2, 1], ['shot']] },
  { name: 'koloss: den Stein über dem Kopf', url, watch: W, steps: [START, ['eval', tode('e.state === 2 && e.t > 0.2 && !(e.fig.blows & 1)', ['todM'])], ['frames', 2, 1], ['shot']] },
  { name: 'koloss: mitten im Feger', url, watch: W, steps: [START, ['eval', tode('e.state === 2 && e.t > 0.2 && e.fig.blows & 1', ['todK', 'todR'])]] },
  { name: 'koloss: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 1', ['todK'], -1)]] },
  { name: 'koloss: gesprengt', url, watch: W, steps: [START, einer(), ['update', 50, 10], ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies[0].move === 'todX'")], ['update', 16, 4], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot']] },
  { name: 'koloss: brennt', url, watch: W, steps: [START, einer('e.burn = 5;'), ['update', 20, 10], ['eval', treff(1e6)], ['eval', gilt("g.gang.bodies.at(-1).move === 'todK'")], ['update', 90, 10], ['frames', 2, 1], ['shot']] },
  { name: 'koloss: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'koloss: Morsch', url, watch: W, steps: [START, ['eval', "(g) => (g.mutator = 'brittle')"], einer(), ['eval', gilt('g.enemies[0].hp === 6')], ['update', 30, 10], ['eval', gilt('g.enemies[0].fig.bare && g.gang.bodies.length === 0')], ['frames', 2, 1], ['shot']] },
  { name: 'koloss: eine ganze Schar', url, watch: W, steps: [START, ['eval', trupp([['brute', 5, -0.5], ['brute', 5, 0.5], ['brute', 7], ['grunt', 4, -0.2], ['grunt', 4, 0.2]], { leben: 0 })], ['update', 40, 10], ['frames', 2, 1], ['shot'], ['eval', '(g) => { for (const e of [...g.enemies]) g.kill(e, false); return g.gang.bodies.length; }'], ['update', 90, 10], ['frames', 2, 1], ['shot'], ['update', 1500, 100], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'koloss: ein Toter in der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer(), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.5, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt('g.gang.bodies.length === 1 && g.gang.bodies[0].end < 2')], ['update', 150, 10], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'koloss: Male, Raserei, betäubt', url, watch: W, steps: [START, ['eval', trupp([['brute', 7, 0, "e.mark = 'haste';"], ['brute', 7, 1, 'e.frenzy = 20;'], ['brute', 6, 2, "e.mark = 'shield'; e.ward = 3;"], ['brute', 5, 3]])], ['update', 60, 10], ['eval', "(g, h) => { h.call('brood.stun', g.enemies[3], 1); return 1; }"], ['frames', 2, 1], ['shot'], ['update', 300, 20], ['eval', lage()]] },
  { name: 'koloss: führt im Zoo alles vor', url: '?arena=gruft&zoo=koloss&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
