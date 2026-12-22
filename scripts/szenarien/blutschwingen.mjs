// Blutschwingen: kreisen, schreien, stürzen, beißen, verfehlen, gegen die Mauer prallen; benommen, im
// Sturz abgefangen, trudelnd; niedrige Decken (Krypta) und Stufen; spät stoßen zwei und drei zugleich;
// Raserei; hoch über dem Bildrand; der Spieler tot; der Bot schießt sie herunter.
import { bis, faellt, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'bat.flock|flock', 'bat.stooping|stooping', 'bat.stoopT|stoopT', 'bat.dives|stoopsMade', 'bat.bites|stoopBites', 'bat.shotDown|stoopsShot', 'bat.stoops.length|stoops.length', 'hurtLog.bat'];
const START = ['frames', 30, 30];
const schwarm = (r, f = '', o = {}) => ['eval', trupp([0, 1.3, 2.6, 3.9, 5.2].map((a) => ['bat', r, a, f]), o)];
const url = '?arena=sturmfeste&nur=bat&waffe=aus';
const STUERZT = "g.enemies.some((e) => e.type === 'bat' && e.state === 5)";
const hoehe = "(g) => g.enemies.filter((e) => e.type === 'bat').map((e) => [e.state, Math.round(e.y * 1000), Math.round(e.vy * 1000), Math.round(e.blind * 1000)])";
const weg = '(g) => { for (let a = 0; a < 6.2; a += 0.3) { const X = g.x + Math.cos(a) * 1.6, Z = g.z + Math.sin(a) * 1.6; if (!g.arena.isSolid(X, Z)) { g.x = X; g.z = Z; return [X, Z]; } } return 0; }';

export default [
  { name: 'blutschwingen: kreisen, stürzen, beißen', url, watch: W, steps: [START, schwarm(6), ['update', 200, 10], ['frames', 2, 1], ['shot'], ['update', 700, 20], ['eval', hoehe]] },
  { name: 'blutschwingen: verfehlt, benommen, abgefangen', url, watch: W, steps: [START, schwarm(6), ['eval', bis(STUERZT)], ['eval', weg], ['update', 120, 5], ['eval', "(g, h) => { h.call('brood.stun|stun', g.enemies[0], 1.5); h.call('brood.stun|stun', g.enemies[1], 1.5); return 1; }"], ['update', 60, 5], ['eval', bis(STUERZT)], ['eval', faellt('bat', 'e.state === 5')], ['update', 60, 3], ['eval', faellt('bat')], ['update', 60, 3], ['eval', hoehe]] },
  { name: 'blutschwingen: unter der Decke', url: '?arena=krypta&nur=bat&waffe=aus', watch: W, steps: [START, schwarm(5), ['update', 900, 20], ['eval', hoehe], ['frames', 2, 1], ['shot']] },
  { name: 'blutschwingen: über Stufen', url: '?arena=stufenstadt&nur=bat&waffe=aus', watch: W, steps: [START, schwarm(7, '', { sicht: false }), ['update', 900, 20], ['eval', hoehe]] },
  { name: 'blutschwingen: spät, zwei und drei zugleich', url, watch: W, steps: [START, ['eval', '(g) => (g.wave = 9)'], schwarm(6), ['update', 400, 20], ['eval', '(g) => (g.wave = 17)'], ['update', 500, 20], ['eval', hoehe]] },
  { name: 'blutschwingen: Raserei', url, watch: W, steps: [START, schwarm(6, "if (i & 1) e.mark = 'haste'; else e.frenzy = 30;"), ['update', 600, 20], ['eval', hoehe]] },
  { name: 'blutschwingen: dicht über ihm, über dem Bildrand', url, watch: W, steps: [START, schwarm(2.8, 'e.y += 3; e.cool = 0;'), ['update', 300, 10], ['eval', hoehe]] },
  { name: 'blutschwingen: der Spieler fällt', url, watch: W, steps: [START, schwarm(6, '', { hp: 1 }), ['eval', '(g) => ((g.lives = 0), 0)'], ['update', 500, 20], ['eval', hoehe]] },
  { name: 'blutschwingen: gegen den Bot', url: '?arena=gruft&bot', watch: W, steps: [['frames', 60, 30], schwarm(7, '', { hp: 0, leben: 0 }), ['frames', 600, 25], ['shot']] },
];
