// Blähling: watschelt heran, bläht sich auf, der Strick reißt, er platzt – und tut dem weh, der danebensteht. Ist die Hälfte seines
// Lebens weg, fliegt ihm der Spund aus der Seite; unter „Morsch“ kommt er schon so. Jeder seiner Tode: im Gehen (die
// Beine bleiben stehen, oder er setzt sich hin), im Aufblähen (nur die Sandalen), in den Rücken; Explosion; brennend; Frost-Kern (da
// bleibt nichts liegen); einer reißt den anderen mit; einer über der Glut; Male, Raserei, betäubt mitten im Aufblähen; der Zoo.
import { bis, gilt, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'blasts.length', 'gang.bodies.length', 'hurtLog.knall', 'kills'];
const START = ['frames', 30, 30];
const url = '?arena=gruft';
const einer = (f = '', o = { leben: 0 }) => ['eval', trupp([['bloater', 6, 0, f]], o)];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.6, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** ein Dutzend Blählinge nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (wann, soll, k = 1) => `(g, h) => {
  const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };
  const sah = new Set();
  for (let i = 0; i < 12; i++) {
    (${trupp([['bloater', 5]], { leben: 0 })})(g, h);
    g.hp = 1e6;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    for (let n = 0; n < 600 && (n < 30 || !(${wann})); n++) g.update(1 / 60, idle);
    if (!(${wann})) throw new Error('so weit kam er nicht');
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    sah.add(b.move);
    if (g.blasts.length !== 1) throw new Error('er platzt nicht');
    for (let n = 0; n < 80; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || g.blasts.length || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  g.gang.bodies.length = 0;
  return [...sah].sort();
}`;

export default [
  { name: 'blaehling: watscheln, aufblähen, platzen', url, watch: W, steps: [START, ['eval', trupp([['bloater', 4]])], ['update', 40, 5], ['frames', 2, 1], ['shot'], ['eval', bis('g.enemies[0].state === 2')], ['update', 30, 5], ['frames', 2, 1], ['shot'], ['eval', gilt('g.enemies[0].state === 2 && g.enemies[0].fig.blows === 1 && g.enemies[0].fig.hurtT === 0')], ['eval', bis('g.gang.bodies.length === 1')], ['eval', gilt("g.gang.bodies[0].move === 'todM' && g.blasts.length === 1")], ['update', 90, 5], ['frames', 2, 1], ['shot'], ['eval', gilt('g.hurtLog.knall > 0')], ['eval', lage()]] },
  { name: 'blaehling: der Spund fliegt', url, watch: W, steps: [START, einer(), ['update', 30, 5], ['eval', treff(1)], ['eval', gilt('g.gang.bodies.length === 0')], ['eval', treff(1.6)], ['update', 4, 1], ['eval', gilt("g.enemies[0].fig.bare && g.gang.bodies.length === 1 && g.gang.bodies[0].move === 'hut'")], ['frames', 6, 2], ['shot'], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 2 && g.gang.bodies[1].worn')], ['update', 90, 10], ['frames', 2, 1], ['shot'], ['update', 640, 50], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'blaehling: im Gehen gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 1', ['todK', 'todR'])], ['frames', 2, 1], ['shot']] },
  { name: 'blaehling: im Aufblähen gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 2 && e.t > 0.2', ['todM'])], ['frames', 2, 1], ['shot']] },
  { name: 'blaehling: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 1', ['todK'], -1)]] },
  { name: 'blaehling: gesprengt', url, watch: W, steps: [START, einer(), ['update', 40, 10], ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies[0].move === 'todX'")], ['update', 16, 4], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot']] },
  { name: 'blaehling: brennt', url, watch: W, steps: [START, einer('e.burn = 5;'), ['update', 20, 10], ['eval', treff(1e6)], ['eval', gilt("g.gang.bodies.at(-1).move === 'todK'")], ['update', 90, 10], ['frames', 2, 1], ['shot']] },
  { name: 'blaehling: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1 && g.blasts.length === 1')], ['update', 60, 10]] },
  { name: 'blaehling: Morsch', url, watch: W, steps: [START, ['eval', "(g) => (g.mutator = 'brittle')"], einer(), ['update', 30, 10], ['eval', gilt('g.enemies[0].hp === 1 && g.enemies[0].fig.bare && g.gang.bodies.length === 0')], ['frames', 2, 1], ['shot']] },
  { name: 'blaehling: Pulverfass, einer reißt die anderen mit', url, watch: W, steps: [START, ['eval', "(g) => (g.mutator = 'powder')"], ['eval', trupp([['bloater', 6], ['bloater', 6.4, 0.2], ['bloater', 6.4, -0.2], ['bloater', 8, 0.1], ['grunt', 7, 0.05]], { leben: 0 })], ['update', 30, 10], ['frames', 2, 1], ['shot'], ['eval', treff(1e6)], ['update', 24, 4], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['eval', gilt("g.gang.bodies.filter((b) => b.move === 'todX').length >= 3")], ['frames', 2, 1], ['shot'], ['eval', '(g) => { for (const e of [...g.enemies]) g.kill(e, false); return g.gang.bodies.length; }'], ['update', 640, 50], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'blaehling: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer(), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.5, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt('g.gang.bodies.length === 1 && g.gang.bodies[0].end < 2')], ['update', 150, 10], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'blaehling: Male, Raserei, betäubt im Aufblähen', url, watch: W, steps: [START, ['eval', trupp([['bloater', 7, 0, "e.mark = 'haste';"], ['bloater', 7, 1, 'e.frenzy = 20;'], ['bloater', 6, 2, "e.mark = 'shield'; e.ward = 3;"], ['bloater', 1.5, 3]])], ['eval', bis('g.enemies[3].state === 2')], ['update', 10, 5], ['eval', "(g, h) => { h.call('brood.stun', g.enemies[3], 1); return g.enemies[3].state; }"], ['frames', 2, 1], ['shot'], ['update', 40, 20], ['eval', gilt('g.enemies.length === 4')], ['update', 260, 20], ['eval', lage()]] },
  { name: 'blaehling: führt im Zoo alles vor', url: '?arena=gruft&zoo=blaehling&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
