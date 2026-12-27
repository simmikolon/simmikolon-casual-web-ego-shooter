// Der Gnadenstoß (src/game/mercy.ts): wer taumelt und wer nicht, dass erst einmal alles an ihm abprallt, was der Schub mit ihm
// macht, was es dafür gibt – und dass das Auto-Feuer ihn auslässt. Erst ab dem Stand vergleichbar, seit dem es game/mercy.ts
// gibt; davor nur mit --selbst.
import { gilt, ruhe, trupp } from './lib/trupp.mjs';

const watch = ['mercy.reeled', 'mercy.big', 'mercy.reaped', 'mercy.healed', 'dash.charges', 'hp'];
const START = ['frames', 20, 20];
const BILD = [['frames', 1, 1], ['shot']];
const tu = (js) => ['eval', `(g, h) => { ${js} return 0; }`];
const ist = (wenn, wert) => ['eval', gilt(wenn, wert)];
const BAHN = tu('const A = g.arena; let best = 0, bd = 0; for (let k = 0; k < 64; k++) { const a = k * 0.0982; const d = Math.min(...[-0.15, 0, 0.15].map((o) => A.ray(g.x, g.z, Math.cos(a + o), Math.sin(a + o), 14, A.shot))); if (d > bd) { bd = d; best = a; } } g.yaw = best; g.learn = () => false;');
const still = 'e.def = { ...e.def, speed: 0 }; e.cool = 99;';
const steht = (...liste) => ['eval', trupp(liste.map(([t, d, a = 0]) => [t, d, a, still]), { hp: 0, leben: 0, sicht: false })];
const c = (was) => `{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false, ${was} }`;
const schub = tu(`g.update(1 / 60, ${c('dash: true')});`);
const laufen = (n) => ['update', n, 6];
const E = (art) => `g.enemies.find((e) => e.type === '${art}')`;
/** Der Spieler trifft ihn, ein Bild lang: n Treffer zu je dmg */
const treffer = (art, dmg, n = 1) => tu(`const e = ${E(art)}; for (let k = 0; k < ${n}; k++) g.damage(e, ${dmg}, 0, 0, e.x, e.y + 0.5, e.z, true); g.update(1 / 60, ${c('')});`);
const leben = (hp, max = 100) => tu(`g.maxHp = ${max}; g.hp = ${hp};`);
const taumelt = (art) => ist(`${E(art)}.reel && ${E(art)}.daze > 0`);
const taumeltNicht = (art) => ist(`!${E(art)}.reel`);
const fall = (name, steps, url = '?arena=gruft&bot') => ({ name: `gnade: ${name}`, url, watch, steps: [START, ['eval', ruhe], BAHN, leben(100), ...steps] });

export default [
  // die Großen: immer, sobald nur noch ein Viertel da ist – gleich, der wievielte Treffer es war
  fall('Großer', [steht(['brute', 4]), treffer('brute', 10), taumeltNicht('brute'), treffer('brute', 13), taumelt('brute'), ist('g.mercy.big === 1'), ...BILD, laufen(30), ...BILD]),
  // die Mittleren: nur, wenn schon der erste Treffer sie so weit bringt
  fall('Mittlerer, erster Treffer', [steht(['toad', 3]), treffer('toad', 5), taumelt('toad'), ...BILD]),
  fall('Mittlerer, zweiter Treffer', [steht(['toad', 3]), treffer('toad', 1), treffer('toad', 5), taumeltNicht('toad')]),
  // die Leichten: nur, wenn es einem selbst schlecht geht
  fall('Leichter', [steht(['grunt', 3]), treffer('grunt', 2), taumeltNicht('grunt')]),
  fall('Leichter in Not', [leben(30), steht(['grunt', 3]), treffer('grunt', 1), taumeltNicht('grunt'), treffer('grunt', 1), taumelt('grunt')]),
  // Kleinvieh, Fürst und Langfinger nie; und zu weit weg keiner
  fall('die anderen nie', [leben(10), steht(['lord', 5], ['thief', 4, 0.5]), tu(`${E('lord')}.hp = 5; ${E('thief')}.hp = 2;`), treffer('lord', 1), treffer('thief', 1), ist('g.mercy.reeled === 0')]),
  fall('zu weit weg', [steht(['brute', 4]), tu('const e = g.enemies[0]; e.x = g.x + 13;'), treffer('brute', 24), taumeltNicht('brute')]),
  // eine Salve, die tötet, tötet: geurteilt wird erst, wenn alles angekommen ist
  fall('ganze Salve', [steht(['toad', 3]), treffer('toad', 1.8, 5), ist('g.kills === 1 && g.mercy.reeled === 0')]),
  // zwischen zweien, die nicht groß sind, liegt eine Pause
  fall('Pause', [steht(['toad', 3, -0.4], ['basilisk', 3, 0.4], ['brute', 4]), treffer('toad', 5), treffer('basilisk', 6), taumelt('toad'), taumeltNicht('basilisk'), treffer('brute', 24), taumelt('brute')]),
  // erst prallt alles ab, dann nicht mehr – und wer ihn erschießt, bekommt nichts Besonderes
  fall('kugelfest', [steht(['toad', 3]), treffer('toad', 5), treffer('toad', 50), taumelt('toad'), laufen(40), taumelt('toad'), treffer('toad', 50), ist('g.kills === 1 && g.mercy.reaped === 0')]),
  // er schleicht nur und greift nicht an; und nach vier Sekunden ist es vorbei, ein für alle Mal
  fall('schleicht und fängt sich', [steht(['brute', 5]), tu(`const e = ${E('brute')}; e.def = { ...e.def, speed: 1.55 }; e.cool = 0;`), treffer('brute', 24), tu(`window.wo = Math.hypot(${E('brute')}.x - g.x, ${E('brute')}.z - g.z);`), laufen(180), ist(`(() => { const d = window.wo - Math.hypot(${E('brute')}.x - g.x, ${E('brute')}.z - g.z); return d > 0.4 && d < 2 && g.hp === 100; })()`), laufen(70), taumeltNicht('brute'), treffer('brute', 1), taumeltNicht('brute')]),
  // der Stoß: es zerreißt auch den Koloss, der Schub ist wieder da, es gibt Leben – und in Not mehr
  fall('Stoß', [steht(['maw', 3]), treffer('maw', 16), leben(50), schub, laufen(12), ist('g.kills === 1 && g.mercy.reaped === 1 && g.dash.charges === 1 && g.iframes > 0.2'), ...BILD, laufen(50), ist('g.mercy.healed === 25 && g.hp >= 75', 'g.hp'), ...BILD]),
  fall('Stoß in Not', [steht(['toad', 3]), treffer('toad', 5), leben(20), schub, laufen(60), ist('g.mercy.healed === 15 && g.hp >= 35', 'g.hp')]),
  // der Schub zieht hin: etwas zu weit, etwas daneben
  fall('zieht hin', [steht(['brute', 4.7, 0.4]), treffer('brute', 24), schub, laufen(20), ist('g.mercy.reaped === 1')]),
  // stehen zwei zur Wahl, gilt der, auf den man zielt
  fall('zielt', [steht(['brute', 4], ['maw', 2.8, 0.5]), treffer('brute', 24), treffer('maw', 16), schub, laufen(20), ist(`${E('maw')}?.reel === true && g.mercy.reaped === 1`)]),
  // wer nicht taumelt, hält den Schub aus wie eh und je
  fall('ohne Taumeln', [steht(['brute', 3]), treffer('brute', 20), schub, laufen(20), ist(`g.mercy.reaped === 0 && ${E('brute')}.state !== 4 && g.dash.charges === 0`)]),
  // das Auto-Feuer lässt ihn aus – aber nicht den, der vor ihm steht
  fall('Auto-Feuer', [steht(['brute', 4]), tu(`g.update(1 / 60, ${c('auto: true')});`), ist('g.gun.autoLock'), treffer('brute', 24), tu(`g.update(1 / 60, ${c('auto: true')});`), ist('!g.gun.autoLock')]),
  fall('Auto-Feuer davor', [steht(['brute', 4], ['grunt', 2]), treffer('brute', 24), tu(`g.update(1 / 60, ${c('auto: true')});`), ist('g.gun.autoLock')]),
  // unter dem Pakt der Dürre gibt es kein Leben, aber den Schub zurück
  fall('Dürre', [tu("g.pact.deal = { id: 'dearth', wage: 'life' }; g.director.calmT = 0; Object.defineProperty(g.director, 'resting', { get: () => false });"), steht(['maw', 3]), treffer('maw', 16), leben(50), schub, laufen(60), ist('g.mercy.reaped === 1 && g.mercy.healed === 0 && g.hp === 50 && g.dash.charges === 1', 'g.hp')]),
  // im Turm dasselbe
  { ...fall('im Turm', [], '?modus=turm&etage=1&bot'), steps: [START, tu('g.enemies.length = 0;'), BAHN, steht(['heavy', 3.4]), treffer('heavy', 24), taumelt('heavy'), ...BILD, schub, laufen(14), ist('g.mercy.reaped === 1'), ...BILD] },
];
