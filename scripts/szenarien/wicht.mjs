// Wicht: huscht im Zickzack heran, duckt sich, springt und beißt. Jeder seiner Tode: im Lauf (gespalten, davongekugelt oder wieder
// eingepflanzt), in den Rücken, vor den Füßen (da liegt er kürzer); Explosion; brennend; Frost-Kern (da bleibt nichts liegen); beide
// Wuchsformen in einem Rudel; zwei Dutzend auf einmal; über der Glut; betäubt und erstarrt; das Gewimmel als Rotte; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'hurtLog.imp', 'kills'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const einer = (f = '', d = 6) => ['eval', trupp([['imp', d, 0, f]], { leben: 0 })];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.4, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend Wichte nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (wann, soll, k = 1) => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set(), wuchs = new Set();
  for (let i = 0; i < 24; i++) {
    (${trupp([['imp', 6]], { leben: 0 })})(g, h);
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 600 && (n < 25 || !(${wann})); n++) g.update(1 / 60, idle);
    if (!(${wann})) throw new Error('so weit kam er nicht');
    // (er bekommt den Schlag geradewegs ins Gesicht: im Zickzack sieht er sonst zur Seite)
    e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x);
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    sah.add(b.move);
    wuchs.add(!!b.worn);
    for (let n = 0; n < 60; n++) g.update(1 / 60, idle);
    if (b.t < 0.9 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length} || wuchs.size < 2) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah] + ', Wuchsformen: ' + wuchs.size);
  return [...sah].sort();
}`;

export default [
  { name: 'wicht: heranhuschen, ducken, beißen', url, watch: W, steps: [START, RUHE, RUHE, RUHE, einer('', 8), ['update', 60, 5], ['frames', 2, 1], ['shot'], ['eval', bis('g.enemies[0].state === 2')], ['frames', 3, 1], ['shot'], ['eval', bis('g.hurtLog.imp > 0')], ['frames', 2, 1], ['shot'], ['update', 40, 5], ['eval', gilt("g.enemies.length === 1 && g.enemies[0].fig.gait !== 'seit'")]] },
  { name: 'wicht: im Lauf gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 1 && e.fig.pace > 1.6', ['todK', 'todR', 'todS'])], ['frames', 2, 1], ['shot']] },
  { name: 'wicht: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 1', ['todR', 'todS'], -1)]] },
  { name: 'wicht: vor den Füßen gefällt', url, watch: W, steps: [START, RUHE, einer(), ['eval', bis('Math.hypot(g.enemies[0].x - g.x, g.enemies[0].z - g.z) < 0.95')], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 1 && g.gang.bodies[0].end < 2')], ['frames', 6, 3], ['shot'], ['update', 200, 20], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'wicht: gesprengt', url, watch: W, steps: [START, RUHE, einer(), ['update', 30, 10], ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies[0].move === 'todX' && g.gang.bodies[0].end > 3")], ['update', 16, 4], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot']] },
  { name: 'wicht: brennt', url, watch: W, steps: [START, RUHE, einer('e.burn = 5; e.hp = e.maxHp = 1e4;'), ['update', 20, 10], ['eval', treff(1e6)], ['eval', gilt("['todS', 'todR'].includes(g.gang.bodies.at(-1).move)")], ['update', 60, 10], ['frames', 2, 1], ['shot']] },
  { name: 'wicht: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'wicht: ein ganzes Rudel', url, watch: W, steps: [START, ['eval', trupp([['imp', 6, -0.3], ['imp', 6, 0.3], ['imp', 7, -0.1], ['imp', 7, 0.1], ['imp', 8, 0.2], ['grunt', 5, 0.4]], { leben: 0 })], ['update', 30, 10], ['frames', 2, 1], ['shot'], ['eval', '(g) => { for (const e of [...g.enemies]) g.kill(e, false); return g.gang.bodies.length; }'], ['eval', gilt("g.gang.bodies.filter((b) => b.who.id === 'wi').length === 5")], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['update', 320, 40], ['eval', gilt("!g.gang.bodies.some((b) => b.who.id === 'wi')")]] },
  { name: 'wicht: zwei Dutzend auf einmal', url, watch: W, steps: [START, ['eval', trupp(Array.from({ length: 24 }, (_, i) => ['imp', 4 + (i % 6) * 0.7, i * 0.26 - 3]), { leben: 0 })], ['update', 20, 10], ['frames', 2, 1], ['shot'], ['eval', '(g) => { g.enemies.forEach((e, i) => { if (i % 3) e.struck = true; }); for (const e of [...g.enemies]) g.kill(e, false); return g.gang.bodies.length; }'], ['update', 30, 10], ['frames', 2, 1], ['shot'], ['eval', gilt('g.gang.bodies.length <= 40')]] },
  { name: 'wicht: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer(), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt('g.gang.bodies.length === 1 && g.gang.bodies[0].end < 2')], ['update', 150, 10], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'wicht: betäubt und erstarrt', url, watch: W, steps: [START, ['eval', trupp([['imp', 4], ['imp', 4, 0.6, 'e.chill = 5;'], ['imp', 1.2, 0.3]])], ['update', 4, 1], ['eval', "(g, h) => { for (const e of g.enemies) h.call('brood.stun', e, 1); return g.enemies.map((e) => e.state); }"], ['update', 10, 5], ['eval', gilt("g.enemies.filter((e) => e.type === 'imp').length === 3")], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['eval', lage()]] },
  { name: 'wicht: das Gewimmel', url: '?arena=krypta&nohud', watch: W, steps: [START, RUHE, ['eval', "(g) => { g.enemies.length = 0; g.wave = 8; return g.squads.send('gewimmel'); }"], ['update', 90, 30], ['eval', gilt("g.enemies.filter((e) => e.type === 'imp').length === 8 && new Set(g.enemies.map((e) => !!e.fig?.bare)).size === 2")], ['frames', 2, 1], ['shot'], ['update', 120, 20], ['eval', lage('imp')]] },
  { name: 'wicht: führt im Zoo alles vor', url: '?arena=gruft&zoo=wicht&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
