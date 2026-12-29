// Fußvolk: Ghul, Koloss, Wiedergänger (fällt, steht auf, wird im Gebein zerschlagen; morsch), Wichte,
// Irrlichter, Speier und Blähbäuche; Raserei; auf Stufen und im Wasser; der Spieler tot; Vergeltung (Segen) trifft, wer zuschlägt.
import { lage, stelle, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'kills', 'foot.risen|risen', 'enemies.length', 'blasts.length', 'shots.list.length|shots.length'];
const START = ['frames', 30, 30];
const ALLE = [['grunt', 5], ['brute', 5, 0.8], ['revenant', 5, 1.6], ['imp', 5, 3.2], ['imp', 6, 3.4], ['skull', 5, 4], ['spitter', 7, 4.8], ['bloater', 5, 5.6]];
const url = '?arena=gruft';
const treffer = (art, n = 5) => `(g) => { const e = g.enemies.find((e) => e.type === '${art}' && e.state !== 4); if (!e) return null; e.hp = ${n}; g.damage(e, ${n}, 1, 0, e.x, e.y + 0.5, e.z, false); return [e.state, e.lives]; }`;

export default [
  { name: 'fußvolk: alle kommen und schlagen zu', url, watch: W, steps: [START, ['eval', trupp(ALLE)], ['update', 120, 10], ['frames', 2, 1], ['shot'], ['update', 400, 20], ['eval', lage()]] },
  { name: 'fußvolk: Speier halten Abstand', url, watch: W, steps: [START, ['eval', trupp([['spitter', 11], ['spitter', 3, 1.5], ['spitter', 7, 3], ['spitter', 7, 4.5, "e.mark = 'haste';"]])], ['update', 500, 20], ['eval', lage()]] },
  { name: 'fußvolk: Wiedergänger steht auf', url, watch: W, steps: [START, ['eval', trupp([['revenant', 5], ['revenant', 5, 2]])], ['eval', treffer('revenant')], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['update', 200, 10], ['eval', treffer('revenant')], ['update', 60, 10], ['eval', "(g) => { const e = g.enemies.find((e) => e.type === 'revenant' && e.lives); if (!e) return 0; e.hp = 1; g.damage(e, 5, 1, 0, e.x, e.y + 0.5, e.z, false); for (let i = 0; i < 40; i++) g.update(1 / 60, { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }); g.damage(e, 5, 1, 0, e.x, e.y + 0.2, e.z, false); return [e.state, e.lives]; }"], ['update', 120, 10], ['eval', lage()]] },
  { name: 'fußvolk: morsch', url: url + '&mut=brittle', watch: W, steps: [START, ['eval', trupp(ALLE, { leben: 0 })], ['eval', treffer('revenant', 1)], ['update', 260, 10], ['eval', lage()]] },
  { name: 'fußvolk: Raserei', url, watch: W, steps: [START, ['eval', trupp(ALLE.map(([t, d, a]) => [t, d, a, "if (i & 1) e.mark = 'haste'; else e.frenzy = 20;"]))], ['update', 500, 20], ['eval', lage()]] },
  { name: 'fußvolk: auf Stufen, im Wasser', url: '?arena=totenuhr', watch: W, steps: [START, ['eval', stelle(18.5, 21.5, 180)], ['eval', trupp(ALLE, { sicht: false })], ['update', 700, 20], ['eval', lage()]] },
  { name: 'fußvolk: Vergeltung', url: url + '&perk=thorn,thorn', watch: W, steps: [START, ['eval', trupp(ALLE.map(([t, , a]) => [t, 2.5, a, 'e.hp = 1;']))], ['update', 300, 5], ['eval', lage()]] },
  { name: 'fußvolk: der Spieler fällt', url, watch: W, steps: [START, ['eval', trupp(ALLE, { hp: 1 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['update', 500, 20], ['eval', lage()]] },
];
