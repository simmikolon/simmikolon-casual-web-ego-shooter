// Die Schleife über die Brut: Raureif und Frosthauch, Eis, Glut, Wasser, Brand bis zum Tod, Fühlung und
// Fährte bis zum Zurückholen, Gedränge (auch auf demselben Fleck), Benommenheit in jedem Zustand,
// Auftritt unter Morsch und Pulverfass, alle Male, Eigentore.
import { lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'score', 'kills', 'enemies.length', 'brood.lost|lost', 'brood.recalls|recalls', 'brood.ownGoals|ownGoals', 'popup', 'intro', 'director.budget|budget'];
const START = ['frames', 30, 30];
const url = '?arena=gruft&nur=grunt&waffe=aus';
const ARTEN = ['grunt', 'brute', 'revenant', 'slime', 'slimeM', 'slimeS', 'imp', 'skull', 'spitter', 'bloater', 'leaper', 'wraith', 'toad', 'ringer', 'thief', 'alb', 'basilisk', 'banshee', 'flayer', 'pyro', 'bat'];
const alle = (f = '', d = 6) => trupp(ARTEN.map((t, i) => [t, d + (i % 3), i * 0.3, f]));
// an die fernste Stelle, die zu Fuß erreichbar ist (und hinter der nächsten Ecke)
const fern = "let best = -1; for (let Z = 1.5; Z < A.h; Z++) for (let X = 1.5; X < A.w; X++) { if (A.isSolid(X, Z) || A.collides(X, Z, 0.4) || A.los(X, Z, g.x, g.z, A.shot)) continue; const w = Math.hypot(X - g.x, Z - g.z) + ((i * 7 + Math.floor(X)) % 5) * 0.3; if (w > best) { best = w; e.x = X; e.z = Z; } } e.y = A.groundAt(e.x, e.z);";

export default [
  { name: 'schleife: Raureif und Frosthauch', url, watch: W, steps: [START, ['eval', alle('if (i & 1) e.chill = 2;')], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['eval', '(g) => (g.frost = 2)'], ['update', 260, 10], ['eval', lage()]] },
  { name: 'schleife: Brand bis zum Tod', url, watch: W, steps: [START, ['eval', trupp(ARTEN.map((t, i) => [t, 6 + (i % 3), i * 0.3, 'e.burn = 3;']), { leben: 2 })], ['update', 40, 10], ['frames', 2, 1], ['shot'], ['update', 200, 10], ['eval', lage()]] },
  { name: 'schleife: auf dem Eis', url: '?arena=frostwarte&nur=grunt&waffe=aus', watch: W, steps: [START, ['eval', alle('let n = 0; for (let k = 0; k < 4000 && !n; k++) { const X = 1 + ((k * 7.3 + i * 3.1) % (A.w - 2)), Z = 1 + ((k * 3.7 + i) % (A.h - 2)); if (!A.isSolid(X, Z) && A.onIce(X, Z)) { e.x = X; e.z = Z; n = 1; } } e.kx = 4; e.kz = -3;')], ['update', 300, 10], ['eval', lage()]] },
  { name: 'schleife: in die Glut gestoßen', url: '?arena=krypta&nur=grunt&waffe=aus', watch: W, steps: [START, ['eval', alle('let n = 0; for (let k = 0; k < 4000 && !n; k++) { const X = 1 + ((k * 7.3 + i * 3.1) % (A.w - 2)), Z = 1 + ((k * 3.7 + i) % (A.h - 2)); if (!A.isSolid(X, Z) && !A.inLava(X, Z) && A.inLava(X + 0.8, Z)) { e.x = X; e.z = Z; n = 1; } } e.kx = 9;')], ['update', 100, 5], ['frames', 2, 1], ['shot'], ['update', 300, 20], ['eval', lage()]] },
  { name: 'schleife: im Wasser, die Flut', url: '?arena=stufenstadt&nur=grunt&waffe=aus', watch: W, steps: [START, ['eval', alle('let n = 0; for (let k = 0; k < 4000 && !n; k++) { const X = 1 + ((k * 7.3 + i * 3.1) % (A.w - 2)), Z = 1 + ((k * 3.7 + i) % (A.h - 2)); if (!A.isSolid(X, Z) && A.inWater(X, Z) && Math.hypot(X - g.x, Z - g.z) < 20) { e.x = X; e.z = Z; n = 1; } } e.burn = 3;')], ['update', 200, 10], ['eval', "(g, h) => h.call('flood.start|startFlood')"], ['update', 500, 25], ['eval', lage()]] },
  { name: 'schleife: Fährte verloren, zurückgeholt', url: '?arena=klamm&nur=grunt&waffe=aus', watch: W, steps: [START, ['eval', trupp([...Array(10)].map((_, i) => [ARTEN[(i * 5) % 21], 8, i * 0.6, fern + (i === 3 ? " e.mark = 'shield';" : '') + ' e.track = i < 5 ? 5.9 : 1.9;']), { sicht: false })], ['update', 200, 10], ['eval', lage()], ['update', 600, 30], ['eval', lage()]] },
  { name: 'schleife: Hetzjagd', url: '?arena=klamm&nur=grunt&waffe=aus&mut=hunt', watch: W, steps: [START, ['eval', trupp([...Array(8)].map((_, i) => [ARTEN[(i * 5) % 21], 8, i * 0.6, fern + ' e.track = 5.9;']), { sicht: false })], ['update', 300, 15], ['eval', lage()]] },
  { name: 'schleife: Gedränge', url, watch: W, steps: [START, ['eval', trupp(ARTEN.map((t, i) => [t, i < 14 ? 4 : 0.2, 0]))], ['update', 5, 1], ['frames', 2, 1], ['shot'], ['update', 120, 5], ['eval', lage()]] },
  { name: 'schleife: benommen', url, watch: W, steps: [START, ['eval', alle('e.state = [0, 1, 2, 3, 5, 6, 7][i % 7]; e.leapT = 0.3;')], ['eval', "(g, h) => g.enemies.map((e) => (h.call('brood.stun|stun', e, 1.2), [e.type, e.state, Math.round(e.daze * 100)]))"], ['update', 40, 5], ['frames', 2, 1], ['shot'], ['update', 200, 10], ['eval', lage()]] },
  { name: 'schleife: Auftritt unter Morsch', url: url + '&mut=brittle', watch: W, steps: [START, ['eval', trupp(ARTEN.map((t, i) => [t, 6 + (i % 3), i * 0.3]), { leben: 0, wach: false })], ['update', 100, 10], ['eval', lage()]] },
  { name: 'schleife: Auftritt unter Pulverfass', url: url + '&mut=powder', watch: W, steps: [START, ['eval', trupp([['bloater', 6], ['bloater', 6, 0.2], ['bloater', 6, 0.4], ['grunt', 6, 1]], { leben: 0, wach: false })], ['update', 60, 10], ['eval', "(g) => { const e = g.enemies.find((e) => e.type === 'bloater'); g.damage(e, 99, 1, 0, e.x, e.y + 0.5, e.z, true); return e.state; }"], ['update', 120, 10], ['eval', lage()]] },
  {
    name: 'schleife: alle Male, Eigentore',
    url,
    watch: W,
    steps: [
      START,
      ['eval', '(g) => { if (typeof g.lord === "object") g.lord.kills = 3; else g.bossKills = 3; return 3; }'],
      ['eval', trupp(ARTEN.map((t, i) => [t, 6 + (i % 3), i * 0.3, `h.call('brood.brand|brand', e, ['haste', 'shield', 'brood', 'hex'][i % 4]);`]))],
      ['frames', 2, 1],
      ['shot'],
      ['eval', trupp([['brute', 6, 5], ['grunt', 6, 5.3], ['thief', 6, 5.6]], { leeren: false }).replace('f(e, i);', "h.call('brood.brand|brand', e); f(e, i);")],
      ['update', 200, 10],
      ['eval', "(g, h) => { const out = []; for (const e of [...g.enemies].slice(0, 6)) if (e.state !== 4) { h.call('brood.ownGoal|ownGoal', e); out.push(e.type, e.state, g.score); } return out; }"],
      ['update', 200, 10],
      ['eval', lage()],
    ],
  },
];
