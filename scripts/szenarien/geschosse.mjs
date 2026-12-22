// Geschosse der Brut (Shot.kind 0–8), von Hand in die Luft gesetzt: Treffer, Mauern, Boden, ablaufende
// Zeit; Reifkugeln und Pechschädel mit ihren Nachwirkungen; ungezielt über Kanten; Raureif; im Labor
// vor den Versuchstanks; der Spieler tot; die Waffen gegen Klageschreie.
import { lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'shots.list.length|shots.length', 'shots.wailsShot|wailsShot', 'hell.sear', 'snow.numb', 'flashes.length', 'pyro.hits|ballHits'];
const START = ['frames', 30, 30];
const url = '?arena=gruft&nur=grunt&waffe=aus';

/** liste: [Art, Winkel zur Blickrichtung, Abstand, Tempo (>0 = auf den Spieler zu), vy, Höhe] */
const schuss = (liste, { hp = 1e6, leeren = true } = {}) => `(g) => {
  ${hp ? `g.hp = g.maxHp = ${hp};` : ''}
  ${leeren ? 'g.enemies.length = 0;' : ''}
  for (const [kind, a, d, sp, vy, h] of ${JSON.stringify(liste)}) {
    const w = g.yaw + a, c = Math.cos(w), s = Math.sin(w);
    (g.shots.list ?? g.shots).push({ x: g.x + c * d, y: g.y + h, z: g.z + s * d, vx: -c * sp, vy, vz: -s * sp, life: 4, kind, dmg: 6 });
  }
  return (g.shots.list ?? g.shots).length;
}`;
const treffer = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => [k, k * 0.7, 3 + k * 0.1, 5, k === 8 ? 0.4 : 0.001, 0.6]);
const weg = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => [k, k * 0.7 + 0.3, 1.5, -6, k & 1 ? 0 : -0.4, 0.7]);

export default [
  { name: 'geschosse: alle Arten treffen', url, watch: W, steps: [START, ['eval', schuss(treffer)], ['frames', 3, 1], ['shot'], ['update', 80, 5], ['eval', schuss(treffer)], ['update', 80, 5]] },
  { name: 'geschosse: Mauer, Boden, Ende', url, watch: W, steps: [START, ['eval', schuss(weg)], ['update', 20, 5], ['frames', 2, 1], ['shot'], ['update', 260, 10]] },
  { name: 'geschosse: Reifkugeln', url: '?arena=frostwarte&nur=grunt&waffe=aus', watch: W, steps: [START, ['eval', schuss([[4, 0, 3, 5, 0.001, 0.6], [4, 2, 4, 5, 0.001, 0.6]])], ['update', 120, 5]] },
  { name: 'geschosse: Pechschädel', url: '?arena=hoelle&nur=grunt&waffe=aus', watch: W, steps: [START, ['eval', schuss([[5, 0, 3, 5, 0.001, 0.6], [5, 2, 4, 5, 0.001, 0.6]])], ['update', 200, 10]] },
  { name: 'geschosse: ungezielt über Kanten', url: '?arena=stufenstadt&nur=grunt&waffe=aus', watch: W, steps: [START, ['eval', schuss([...Array(16)].map((_, i) => [i % 7, i * 0.4, 1.2, i & 1 ? -5 : -8, 0, i & 2 ? 0.66 : 2]))], ['update', 260, 10], ['eval', schuss(weg)], ['update', 200, 10]] },
  { name: 'geschosse: Raureif', url, watch: W, steps: [START, ['eval', schuss(treffer)], ['eval', '(g) => (g.frost = 3)'], ['update', 300, 10]] },
  {
    name: 'geschosse: Versuchstanks im Weg',
    url: '?arena=labor&nur=grunt&waffe=aus',
    watch: W,
    steps: [START, ['eval', "(g) => { g.hp = g.maxHp = 1e6; g.enemies.length = 0; let n = 0; for (const t of g.lab.tanks) for (const kind of [0, 6, 8]) { const a = n++ * 1.3; const X = t.x + Math.cos(a) * 1.4, Z = t.z + Math.sin(a) * 1.4; if (g.arena.isSolid(X, Z)) continue; (g.shots.list ?? g.shots).push({ x: X, y: g.arena.groundAt(X, Z) + 0.8, z: Z, vx: -Math.cos(a) * 5, vy: 0.001, vz: -Math.sin(a) * 5, life: 3, kind, dmg: 5 }); } return [g.lab.tanks.length, n, (g.shots.list ?? g.shots).length]; }"], ['update', 40, 2], ['eval', '(g) => g.lab.tanks.map((t) => Math.round(t.flash * 1000))'], ['update', 200, 10]],
  },
  { name: 'geschosse: der Spieler tot', url, watch: W, steps: [START, ['eval', '(g) => ((g.lives = 0), 0)'], ['eval', schuss(treffer, { hp: 1 })], ['update', 200, 10]] },
  { name: 'geschosse: die Waffen gegen Klageschreie', url: '?arena=krypta&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['banshee', 9], ['banshee', 9, 1], ['banshee', 9, 2], ['pyro', 8, 3]], { hp: 0, leben: 80 })], ['frames', 600, 30], ['shot'], ['eval', lage()]] },
];
