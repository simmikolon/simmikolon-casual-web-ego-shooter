// Irrlicht: schlängelt sich heran, legt sich in die Kurven, reißt den Rachen auf und zerspringt am Spieler. Jeder seiner Tode: im Flug
// (gespalten, ausgerollt oder wieder aufrecht gelandet, dann geht die Kerze aus), in den Rücken, vor der Nase; Explosion; brennend;
// Frost-Kern (da bleibt nichts liegen); ein ganzes Rudel; über der Glut; betäubt und erstarrt; aus dem Mal der Brut geschlüpft; der
// Schwarm als Regel; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'hurtLog.skull', 'kills'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const einer = (f = '', d = 6) => ['eval', trupp([['skull', d, 0, f]], { leben: 0 })];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.6, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend Irrlichter nacheinander, jedes aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (wann, soll, k = 1) => `(g, h) => {
  const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    (${trupp([['skull', 6]], { leben: 0 })})(g, h);
    const e = g.enemies[0];
    e.seed = i * 0.61;
    for (let n = 0; n < 600 && (n < 30 || !(${wann})); n++) g.update(1 / 60, idle);
    if (!(${wann})) throw new Error('so weit kam es nicht');
    // (es bekommt den Schlag geradewegs ins Gesicht: in seinen Kurven sieht es sonst zur Seite)
    e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x);
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    sah.add(b.move);
    for (let n = 0; n < 150; n++) g.update(1 / 60, idle);
    if (b.t < 2 || !b.down || (b.move === 'todK') !== !!b.rang || Number.isNaN(b.x + b.z)) throw new Error('es fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;

export default [
  { name: 'irrlicht: heranschlängeln, Rachen auf, zubeißen', url, watch: W, steps: [START, RUHE, RUHE, RUHE, einer('', 9), ['update', 60, 5], ['frames', 2, 1], ['shot'], ['eval', bis('g.enemies[0].fig.cue === 2')], ['frames', 2, 1], ['shot'], ['eval', bis('g.hurtLog.skull > 0')], ['eval', gilt("g.gang.bodies.length === 1 && g.gang.bodies[0].move === 'todX' && g.gang.bodies[0].end < 1")], ['update', 20, 5], ['frames', 2, 1], ['shot'], ['update', 160, 20], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'irrlicht: legt sich in beide Kurven', url, watch: W, steps: [START, ['eval', trupp([['skull', 11], ['skull', 11, 0.7], ['skull', 9, -0.6]])], ['eval', `(g) => { const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; const sah = new Set(); for (let n = 0; n < 90; n++) { g.update(1 / 60, idle); for (const e of g.enemies) sah.add(e.fig.gait + (e.fig.gait === 'seit' ? e.fig.turns : '')); } for (const m of ['rennen', 'seit0', 'seit1']) if (!sah.has(m)) throw new Error('nie gesehen: ' + m + ' (' + [...sah] + ')'); return [...sah].sort(); }`], ['frames', 2, 1], ['shot']] },
  { name: 'irrlicht: im Flug gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 1', ['todK', 'todR', 'todD'])], ['frames', 2, 1], ['shot']] },
  { name: 'irrlicht: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode('e.state === 1', ['todK', 'todD'], -1)]] },
  { name: 'irrlicht: vor der Nase gefällt', url, watch: W, steps: [START, RUHE, einer(), ['eval', bis('Math.hypot(g.enemies[0].x - g.x, g.enemies[0].z - g.z) < 0.85')], ['eval', treff(1e6)], ['eval', gilt("g.gang.bodies[0].move === 'todX'")], ['update', 160, 20], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'irrlicht: gesprengt', url, watch: W, steps: [START, RUHE, einer(), ['update', 30, 10], ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies[0].move === 'todX' && g.gang.bodies[0].end > 2")], ['update', 16, 4], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot']] },
  { name: 'irrlicht: brennt', url, watch: W, steps: [START, RUHE, einer('e.burn = 5; e.hp = e.maxHp = 1e4;'), ['update', 20, 10], ['eval', treff(1e6)], ['eval', gilt("g.gang.bodies.at(-1).move === 'todK'")], ['update', 90, 10], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['eval', gilt('g.gang.bodies[0].rang')]] },
  { name: 'irrlicht: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'irrlicht: ein ganzes Rudel', url, watch: W, steps: [START, ['eval', trupp([['skull', 6, -0.3], ['skull', 6, 0.3], ['skull', 7, -0.1], ['skull', 7, 0.1], ['skull', 8, 0.2], ['grunt', 5, 0.4]], { leben: 0 })], ['update', 30, 10], ['frames', 2, 1], ['shot'], ['eval', '(g) => { for (const e of [...g.enemies]) g.kill(e, false); return g.gang.bodies.length; }'], ['eval', gilt("g.gang.bodies.filter((b) => b.who.id === 'ir').length === 5")], ['update', 90, 10], ['frames', 2, 1], ['shot'], ['update', 240, 40], ['eval', gilt("!g.gang.bodies.some((b) => b.who.id === 'ir')")]] },
  { name: 'irrlicht: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer(), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.5, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt('g.gang.bodies.length === 1 && g.gang.bodies[0].end < 2')], ['update', 150, 10], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'irrlicht: betäubt und erstarrt', url, watch: W, steps: [START, ['eval', trupp([['skull', 5], ['skull', 5, 0.6, 'e.chill = 5;'], ['skull', 1.5, 2]])], ['update', 4, 1], ['eval', "(g, h) => { for (const e of g.enemies) h.call('brood.stun', e, 1); return g.enemies.map((e) => e.state); }"], ['update', 10, 5], ['eval', gilt("g.enemies.filter((e) => e.type === 'skull').length === 3 && g.enemies[2].fig.cue === 0")], ['frames', 2, 1], ['shot'], ['update', 40, 10], ['eval', lage()]] },
  { name: 'irrlicht: schlüpft aus dem Mal der Brut', url, watch: W, steps: [START, RUHE, ['eval', trupp([['grunt', 6, 0, "e.mark = 'brood';"]], { leben: 0 })], ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt("g.enemies.filter((e) => e.type === 'skull').length === 3")], ['update', 15, 3], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['update', 240, 20], ['eval', lage()]] },
  { name: 'irrlicht: der Schwarm als Regel', url: '?arena=krypta', watch: W, steps: [START, ['eval', "(g) => { const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; g.enemies.length = 0; let most = 0; for (let n = 0; n < 1200; n++) { g.hp = g.maxHp = 1e6; g.mutator = 'swarm'; g.update(1 / 60, idle); most = Math.max(most, g.enemies.filter((e) => e.type === 'skull').length); } if (most < 6 || !(g.hurtLog.skull > 0) || g.gang.bodies.length > 40) throw new Error('kein Schwarm: ' + most); return [most, g.gang.bodies.length]; }"], ['frames', 2, 1], ['shot'], ['eval', lage('skull')]] },
  { name: 'irrlicht: führt im Zoo alles vor', url: '?arena=gruft&zoo=irrlicht&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
