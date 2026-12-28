// Der Schub (src/game/dash.ts): was er rammt und was nicht, und jeder seiner Segen – Doppelschub, Rammbock, Einschlag,
// Domino, Schwung, Glutsprung –, dazu die Anzeige (Zähler, Tempolinien, Ladungen) und dass bei jeder Wahl einer von
// ihnen dabei ist. Erst ab dem Stand vergleichbar, seit dem es game/dash.ts gibt; davor nur mit --selbst.
import { gilt, ruhe, trupp } from './lib/trupp.mjs';

const watch = ['dash.t', 'dash.charges', 'dash.cool', 'dash.combo', 'dash.hits', 'dash.kills', 'dash.booms', 'dash.dominoes', 'iframes'];
const START = ['frames', 20, 20];
const BILD = [['frames', 1, 1], ['shot']];
const tu = (js) => ['eval', `(g, h) => { ${js} return 0; }`];
const ist = (wenn, wert) => ['eval', gilt(wenn, wert)];
/** freie Bahn: in die Richtung, in der am weitesten nichts im Weg ist */
const BAHN = tu('const A = g.arena; let best = 0, bd = 0; for (let k = 0; k < 64; k++) { const a = k * 0.0982; const d = Math.min(...[-0.15, 0, 0.15].map((o) => A.ray(g.x, g.z, Math.cos(a + o), Math.sin(a + o), 14, A.shot))); if (d > bd) { bd = d; best = a; } } g.yaw = best; g.learn = () => false;');
const still = 'e.def = { ...e.def, speed: 0 }; e.cool = 99;';
/** Sie stehen da, mit ihrem eigenen Leben */
const steht = (...liste) => ['eval', trupp(liste.map(([t, d, a = 0]) => [t, d, a, still]), { leben: 0, sicht: false })];
const c = (dash) => `{ mx: 0, mz: 1, turn: 0, fire: false, alt: false, dash: ${dash} }`;
const schub = tu(`g.update(1 / 60, ${c(true)});`);
const laufen = (n) => ['update', n, 3];
const perk = (...ids) => tu(ids.map((id) => `g.takePerk('${id}');`).join(' '));
const fall = (name, steps, url = '?arena=gruft&waffen=alt&bot') => ({ name: `schub: ${name}`, url, watch, steps: [START, ['eval', ruhe], BAHN, ...steps] });
const E = (art) => `g.enemies.find((e) => e.type === '${art}')`;

export default [
  // ein Leichter stirbt, ein Mittlerer liegt, ein Schwerer steht
  fall('leicht', [steht(['grunt', 1.8]), schub, laufen(6), ist('g.dash.kills === 1'), ...BILD, laufen(60), ...BILD]),
  fall('mittel', [steht(['toad', 2]), schub, laufen(12), ist(`${E('toad')}.state !== 4 && ${E('toad')}.toss > 0 && ${E('toad')}.daze > 0`), ...BILD, laufen(30), ...BILD, laufen(60), ist(`${E('toad')}.toss <= 0`), ...BILD]),
  fall('schwer', [steht(['brute', 2.2]), tu("window.wo = g.enemies[0].x + ' ' + g.enemies[0].z;"), schub, laufen(12), ist('g.dash.hits === 1 && g.enemies[0].hp < g.enemies[0].maxHp && !(g.enemies[0].toss > 0)'), ...BILD, laufen(40)]),
  fall('Fürst', [steht(['lord', 2.6]), tu('window.wo = [g.enemies[0].x, g.enemies[0].z];'), schub, laufen(6), ist('g.dash.hits === 1 && !(g.enemies[0].daze > 0) && g.enemies[0].kx === 0'), ...BILD, laufen(40)]),
  // wer hinter einem steht, wird nicht gerammt; und dabei trifft einen nichts
  fall('Verfolger', [steht(['grunt', 0.9, 3.14]), schub, laufen(12), ist('g.dash.hits === 0')]),
  fall('unverwundbar', [steht(['grunt', 1.6], ['grunt', 2.4]), schub, laufen(4), tu('window.hp = g.hp; g.hurt(20, g.x + 1, g.z);'), ist('g.hp === window.hp')]),
  // drei mit voller Wucht, der vierte wird nur umgeworfen
  fall('volle Wucht für drei', [steht(['grunt', 1.3], ['grunt', 1.8], ['grunt', 2.4], ['grunt', 3]), schub, laufen(14), ist('g.dash.hits === 4 && g.dash.kills === 3', '[g.dash.hits, g.dash.kills]'), ...BILD]),
  fall('Rammbock', [perk('ram'), steht(['grunt', 1.3], ['grunt', 1.8], ['grunt', 2.4], ['grunt', 3], ['brute', 4]), schub, laufen(14), ist('g.dash.kills === 4', '[g.dash.hits, g.dash.kills]'), ...BILD, laufen(60)]),
  // zack, zack: der zweite Druck fällt noch in den ersten Schub
  fall('Doppelschub', [perk('double'), ist('g.dash.charges === 2 && g.dash.max === 2'), schub, laufen(6), schub, laufen(8), ist('g.dash.count === 2 && g.dash.charges === 0'), ...BILD, laufen(120), ist('g.dash.charges === 1'), laufen(110), ist('g.dash.charges === 2'), ...BILD]),
  fall('Einschlag', [perk('boom'), steht(['grunt', 1.3], ['grunt', 1.9], ['toad', 2.6], ['grunt', 4.6, 0.25], ['grunt', 4.6, -0.25]), schub, laufen(11), ist('g.dash.booms === 1', '[g.dash.combo, g.dash.kills]'), ...BILD, laufen(40)]),
  fall('kein Einschlag bei zweien', [perk('boom'), steht(['grunt', 1.3], ['grunt', 1.9]), schub, laufen(40), ist('g.dash.booms === 0')]),
  // zwei hier, zwei dort: zusammen reicht es, und es knallt erst nach dem zweiten
  fall('Einschlag nach beiden Schüben', [perk('boom', 'double'), steht(['grunt', 1.6], ['grunt', 2.4], ['grunt', 4.6], ['grunt', 5.4]), schub, laufen(6), schub, laufen(4), ist('g.dash.booms === 0'), laufen(14), ist('g.dash.booms === 1 && g.dash.combo >= 4', 'g.dash.combo'), ...BILD, laufen(40)]),
  fall('Domino', [perk('domino'), steht(['toad', 1.6], ['grunt', 3.4, 0.35], ['grunt', 3.4, -0.35], ['grunt', 4.6, 0.3], ['grunt', 4.6, -0.3]), schub, laufen(30), ist('g.dash.dominoes > 0', 'g.dash.dominoes'), ...BILD, laufen(60)]),
  // jeder Kill spart Pause: mit vollem Schwung ist er früher wieder da
  fall('Schwung', [perk('flow', 'flow'), steht(['grunt', 1.3], ['grunt', 1.9]), schub, laufen(6), ist('g.dash.kills === 2 && g.dash.cool < 0.95', '[g.dash.cool, g.dash.wait]'), laufen(60), ist('g.dash.charges === 1')]),
  fall('Glutsprung', [perk('ember'), steht(['toad', 2]), schub, laufen(10), ist(`${E('toad')}.burn > 0`), ...BILD, laufen(60)]),
  // in der Glut liegt er schlecht
  { ...fall('in die Glut', [], '?arena=krypta&bot'), steps: [START, ['eval', ruhe], ['eval', '(g) => { const A = g.arena; for (let z = 2; z < A.h - 2; z += 0.5) for (let x = 2; x < A.w - 2; x += 0.5) for (let k = 0; k < 8; k++) { const c = Math.cos(k * 0.785), s = Math.sin(k * 0.785); if ([0, 0.5, 1, 1.5, 2].every((d) => !A.collides(x + c * d, z + s * d, 0.4) && !A.inLava(x + c * d, z + s * d)) && [2.8, 3.2, 3.6].every((d) => A.inLava(x + c * d, z + s * d))) { g.place(x, z, k * 0.785); return [x, z, k]; } } throw new Error("keine Stelle"); }'], steht(['rattler', 1.5]), schub, ['update', 90, 6], ['frames', 1, 1], ['shot']] },
  // am Turm dasselbe
  { name: 'schub: im Turm', url: '?modus=turm&etage=1&bot', watch, steps: [START, tu('g.hp = g.maxHp = 1e6; g.enemies.length = 0;'), BAHN, steht(['thug', 1.6], ['gunner', 2.6], ['heavy', 3.8]), schub, laufen(12), ist('g.dash.hits >= 2 && g.dash.kills >= 1', '[g.dash.hits, g.dash.kills]'), ...BILD, laufen(60), ...BILD] },
  // bei jeder Wahl ist einer für den Schub dabei, solange noch einer offen ist
  {
    name: 'schub: Segenswahl',
    url: '?arena=gruft&waffen=alt&bot',
    watch,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', "(g) => { const S = ['double', 'ram', 'boom', 'domino', 'flow', 'ember', 'axe', 'feast']; const wo = [0, 0, 0]; for (let k = 0; k < 200; k++) { g.offer('lord'); const o = g.choice; if (new Set(o).size !== 3 || !o.some((id) => S.includes(id))) throw new Error('ohne Schub: ' + o); o.forEach((id, i) => S.includes(id) && wo[i]++); } if (wo.some((n) => n < 30)) throw new Error('immer an derselben Stelle: ' + wo); for (const id of S) while (g.perks[id] < (id === 'double' || id === 'ram' || id === 'flow' || id === 'axe' ? 2 : 1)) g.takePerk(id); for (let k = 0; k < 50; k++) { g.offer('lord'); if (g.choice.some((id) => S.includes(id))) throw new Error('schon voll'); } g.choice = null; return wo; }"],
      ['frames', 3, 1],
      ['shot'],
    ],
  },
];
