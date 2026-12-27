// Rippenmaul: rückt an, umkreist den Spieler, klappt die Brust auf und speit zwei Fächer Schlacke; aus der Nähe
// die Krallen. In die offene Brust geschossen: es verschluckt sich – oder sie zerreißt. Betäubt mitten im Aufklappen und
// zwischen den Ladungen; Male, Raserei, Morsch; Stufen; ein Toter in der Glut; die Rotte; der Spieler tot; der Bot; der Zoo.
import { bis, faellt, gilt, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'maw.spewed', 'maw.choked', 'maw.torn', 'shots.list.length', 'gang.bodies.length', 'notes.last|popup', 'hurtLog.slag', 'hurtLog.maw'];
const START = ['frames', 30, 30];
const url = '?arena=gruft';
const einer = (f = '', o = {}) => ['eval', trupp([['maw', 6, 0, f]], o)];
const OFFEN = 'g.enemies[0].state === 2 && g.enemies[0].act === 1 && g.enemies[0].t > 0.5';
const treff = (n, dmg) => `(g) => { const e = g.enemies[0]; for (let i = 0; i < ${n}; i++) g.damage(e, ${dmg}, 0, 0, e.x, e.y + 0.65, e.z, true); return [e.state, e.act, e.hp]; }`;
const taub = "(g, h) => { h.call('brood.stun', g.enemies[0], 1); return 1; }";

export default [
  { name: 'rippenmaul: anrücken, umkreisen, speien, zuschlagen', url, watch: W, steps: [START, ['eval', trupp([['maw', 9], ['maw', 5, 2, 'e.cool = 1;'], ['maw', 1.2, 4, 'e.cool = 5;']])], ['update', 90, 5], ['frames', 2, 1], ['shot'], ['update', 700, 20], ['eval', gilt("g.maw.spewed > 2 && g.hurtLog.slag > 0 && g.hurtLog.maw > 0")], ['eval', lage()]] },
  { name: 'rippenmaul: verschluckt sich', url, watch: W, steps: [START, einer(), ['eval', bis(OFFEN)], ['eval', treff(3, 1)], ['eval', gilt("g.maw.choked === 1 && g.enemies[0].act === 2 && (g.notes?.last ?? g.popup).startsWith('VERSCHLUCKT')")], ['update', 20, 5], ['frames', 2, 1], ['shot'], ['update', 60, 5], ['eval', gilt('g.maw.spewed === 0')], ['update', 60, 5], ['eval', gilt('g.enemies[0].state === 1')]] },
  { name: 'rippenmaul: zwei Treffer genügen nicht', url, watch: W, steps: [START, einer(), ['eval', bis(OFFEN)], ['eval', treff(2, 1)], ['eval', gilt('g.maw.choked === 0 && g.enemies[0].hp === 496')], ['update', 60, 5], ['eval', gilt('g.maw.spewed === 1')]] },
  { name: 'rippenmaul: zerrissen', url, watch: W, steps: [START, einer('', { leben: 16 }), ['eval', bis(OFFEN)], ['eval', faellt('maw')], ['eval', gilt("g.maw.torn === 1 && g.gang.bodies[0].move === 'todM'")], ['update', 90, 5], ['frames', 2, 1], ['shot'], ['update', 1500, 100], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'rippenmaul: mit geschlossener Brust gefällt', url, watch: W, steps: [START, ...[0, 1, 2, 3].flatMap((k) => [einer(`e.cool = 9; e.seed = ${k * 1.3};`), ['update', 20 + 7 * k, 20], ['eval', faellt('maw')], ['eval', gilt('g.maw.torn === 0', 'g.gang.bodies.at(-1).move')], ['update', 60, 10]]), ['frames', 2, 1], ['shot']] },
  { name: 'rippenmaul: betäubt', url, watch: W, steps: [START, einer(), ['eval', bis(OFFEN)], ['eval', taub], ['update', 90, 5], ['eval', gilt('g.maw.spewed === 0')], ['eval', bis('g.maw.spewed === 1')], ['eval', taub], ['eval', gilt('g.shots.list.length === 3')], ['update', 90, 5], ['eval', gilt('g.enemies[0].volley === 0')]] },
  { name: 'rippenmaul: Male und Raserei', url, watch: W, steps: [START, ['eval', trupp([['maw', 7, 0, "e.mark = 'haste';"], ['maw', 7, 2, 'e.frenzy = 20;'], ['maw', 6, 4, "e.mark = 'shield'; e.ward = 3;"]])], ['update', 500, 20], ['eval', lage()]] },
  { name: 'rippenmaul: Morsch', url, watch: W, steps: [START, ['eval', "(g) => (g.mutator = 'brittle')"], einer('', { leben: 0 }), ['eval', gilt('g.enemies[0].hp === 4')], ['update', 60, 10]] },
  { name: 'rippenmaul: auf Stufen', url: '?arena=stufenstadt', watch: W, steps: [START, ['eval', trupp([['maw', 7], ['maw', 8, 2], ['maw', 6, 4]])], ['update', 700, 20], ['eval', lage()]] },
  { name: 'rippenmaul: ein Toter in der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer('e.cool = 99;'), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.5, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt('g.gang.bodies.length === 1 && g.gang.bodies[0].end < 1')], ['update', 90, 10], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'rippenmaul: die Schlachtbank', url, watch: W, steps: [START, ['eval', "(g) => { g.hp = g.maxHp = 1e6; g.enemies.length = 0; return g.squads.send('schlachtbank'); }"], ['update', 120, 20], ['eval', gilt("g.enemies.filter((e) => e.type === 'maw').length === 2 && g.enemies.some((e) => e.type === 'maw' && e.banner)")], ['frames', 2, 1], ['shot'], ['update', 600, 20], ['eval', lage()]] },
  { name: 'rippenmaul: der Spieler fällt', url, watch: W, steps: [START, ['eval', trupp([['maw', 5], ['maw', 6, 2]], { hp: 1 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['update', 500, 20], ['eval', lage()]] },
  { name: 'rippenmaul: gegen den Bot', url: '?arena=hoelle&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['maw', 8], ['maw', 8, 2], ['maw', 8, 4], ['grunt', 5, 1]], { hp: 0, leben: 16 })], ['frames', 500, 25], ['shot']] },
  { name: 'rippenmaul: führt im Zoo alles vor', url: '?arena=gruft&zoo=rippenmaul&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
