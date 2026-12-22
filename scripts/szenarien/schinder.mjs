// Schinder: hackt aus der Nähe, wirft von weitem den Haken; der Haken trifft und zieht heran, prallt an
// Mauer und Tank ab, läuft ins Leere, gleitet am Schutzsiegel ab; der Spieler reißt sich los (Sprung,
// Mauerecke), der Schinder fällt oder taumelt; Raureif; Stufen; Raserei; der Spieler stirbt am Haken.
import { bis, faellt, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'flayer.hooks.length|hooks.length', 'flayer.hits|hookHits', 'popup', 'hurtLog.haken', 'hurtLog.flayer'];
const START = ['frames', 30, 30];
const HAKEN = '(g.flayer.hooks ?? g.hooks)';
const FLIEGT = `${HAKEN}.some((h) => h.state === 0)`;
const HAENGT = `${HAKEN}.some((h) => h.state === 1)`;
const url = '?arena=gruft&nur=flayer&waffe=aus';
const einer = ['eval', trupp([['flayer', 7, 0, 'e.fuse = 0;']])];

export default [
  { name: 'schinder: Haken und Beil', url, watch: W, steps: [START, ['eval', trupp([['flayer', 7, 0, 'e.fuse = 0;'], ['flayer', 1.5, 2], ['flayer', 9, 4, 'e.fuse = 1;']])], ['update', 90, 5], ['frames', 2, 1], ['shot'], ['update', 600, 20], ['eval', lage()]] },
  { name: 'schinder: im Sprung losgerissen', url, watch: W, steps: [START, einer, ['eval', bis(HAENGT)], ['update', 8, 4], ['eval', '(g) => { const idle = { mx: 0, mz: 1, turn: 0, fire: false, alt: false, dash: true }; g.update(1 / 60, idle); return g.dashT; }'], ['update', 200, 10], ['eval', lage()]] },
  { name: 'schinder: um die Ecke losgerissen', url: '?arena=krypta&nur=flayer&waffe=aus', watch: W, steps: [START, einer, ['eval', bis(HAENGT)], ['eval', '(g) => { const A = g.arena, e = g.enemies[0]; for (let r = 1; r < 14; r += 0.5) for (let a = 0; a < 6.2; a += 0.3) { const x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r; if (x > 1 && z > 1 && x < A.w - 1 && z < A.h - 1 && !A.isSolid(x, z) && !A.los(e.x, e.z, x, z, A.shot)) { g.x = x; g.z = z; return [x, z]; } } return null; }'], ['update', 120, 5]] },
  { name: 'schinder: fällt, taumelt, solange der Haken hängt', url, watch: W, steps: [START, einer, ['eval', bis(HAENGT)], ['update', 4, 2], ['eval', "(g, h) => { h.call('brood.stun|stun', g.enemies[0], 1); return 1; }"], ['update', 60, 5], einer, ['eval', bis(FLIEGT)], ['eval', faellt('flayer')], ['update', 60, 5], einer, ['eval', bis(HAENGT)], ['eval', faellt('flayer')], ['update', 60, 5]] },
  { name: 'schinder: Schutzsiegel, Ausweichen, Wand', url, watch: W, steps: [START, einer, ['eval', '(g) => (g.wards = 1)'], ['eval', bis(HAENGT, 200)], ['update', 60, 5], einer, ['eval', bis(FLIEGT)], ['eval', '(g) => { const [x, z] = [g.x, g.z]; for (let a = 0; a < 6.2; a += 0.3) { const X = x + Math.cos(a) * 3, Z = z + Math.sin(a) * 3; if (!g.arena.isSolid(X, Z)) { g.x = X; g.z = Z; return [X, Z]; } } return 0; }'], ['update', 120, 5], ['eval', lage()]] },
  { name: 'schinder: Raureif', url, watch: W, steps: [START, einer, ['eval', bis(FLIEGT)], ['eval', '(g) => (g.frost = 2)'], ['update', 200, 10]] },
  { name: 'schinder: Raserei', url, watch: W, steps: [START, ['eval', trupp([['flayer', 7, 0, "e.fuse = 0; e.mark = 'haste';"], ['flayer', 1.5, 2, 'e.frenzy = 20;']])], ['update', 500, 20], ['eval', lage()]] },
  { name: 'schinder: auf Stufen', url: '?arena=stufenstadt&nur=flayer&waffe=aus', watch: W, steps: [START, ['eval', trupp([['flayer', 7, 0, 'e.fuse = 0;'], ['flayer', 8, 2, 'e.fuse = 0;'], ['flayer', 6, 4, 'e.fuse = 0;']])], ['update', 700, 20], ['eval', lage()]] },
  { name: 'schinder: der Spieler fällt am Haken', url, watch: W, steps: [START, ['eval', trupp([['flayer', 7, 0, 'e.fuse = 0;'], ['flayer', 7, 2, 'e.fuse = 0.4;']], { hp: 7 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['eval', bis(HAENGT)], ['eval', '(g) => ((g.hp = 1), 1)'], ['update', 400, 10], ['eval', lage()]] },
  { name: 'schinder: im Labor, Tanks im Weg', url: '?arena=labor&nur=flayer&waffe=aus', watch: W, steps: [START, ['eval', '(g) => { const A = g.arena; const t = g.lab.tanks?.[0] ?? g.tanks?.[0]; if (!t) return null; for (let a = 0; a < 6.2; a += 0.2) { const c = Math.cos(a), s = Math.sin(a); const x = t.x + c * 2, z = t.z + s * 2, X = t.x - c * 3, Z = t.z - s * 3; if (!A.isSolid(x, z) && !A.isSolid(X, Z) && A.los(x, z, X, Z, A.shot)) { g.place(x, z, Math.atan2(-s, -c)); return [x, z]; } } return 0; }'], ['eval', trupp([['flayer', 5, 0, 'e.fuse = 0;']])], ['update', 300, 5]] },
  { name: 'schinder: gegen den Bot', url: '?arena=beinhaus&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['flayer', 7, 0, 'e.fuse = 0;'], ['flayer', 7, 2, 'e.fuse = 0;'], ['flayer', 7, 4, 'e.fuse = 0;']], { hp: 0, leben: 80 })], ['frames', 500, 25], ['shot']] },
];
