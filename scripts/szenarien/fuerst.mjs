// Der Fürst jeder Arena: Auftritt, alle Zauber der Reihe nach (auch die der Mechaniken), Sprung durch den
// Raum bei Nähe, Raserei und späte Fürsten mit Nachsalve, sein Fall samt Beute und Lebenslicht. Dazu
// Glutsäulen auf den Spieler und die Brut, und der Spieler, der unter ihm stirbt.
import { lage } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'shots.list.length|shots.length', 'lord.omens.length|omens.length', 'lord.count|bossCount', 'lord.kills|bossKills', 'pickups.length', 'moon', 'choiceT', 'notes.title.sub|bannerSub', 'boss.act', 'boss.state', 'boss.hp'];
const START = ['frames', 30, 30];

const erscheint = (hp = 1e6, nr = 0) => `(g, h) => {
  ${hp ? `g.hp = g.maxHp = ${hp};` : ''}
  g.enemies.length = 0;
  ${nr ? `if (typeof g.lord === 'object') g.lord.count = ${nr - 1}; else g.bossCount = ${nr - 1};` : ''}
  h.call('lord.appear|spawnBoss');
  const b = g.boss;
  b.hp = b.maxHp = 5000;
  return [Math.round(b.x * 10), Math.round(b.z * 10)];
}`;
const raserei = '(g) => { const b = g.boss; b.hp = b.maxHp * 0.3; if (typeof g.lord === "object") g.lord.count = 3; else g.bossCount = 3; return b.act; }';
const nah = '(g) => { const b = g.boss, A = g.arena; for (let k = 0; k < 16; k++) { const x = g.x + Math.cos(k * 0.4) * 2, z = g.z + Math.sin(k * 0.4) * 2; if (A.tall && A.collides(x, z, 0.5)) continue; b.x = x; b.z = z; b.state = 1; b.t = 0; b.cool = 0.8; return k; } return null; }';
const faellt = '(g) => { const b = g.boss; g.lives = 0; b.hp = 1; b.ward = 0; g.damage(b, 99999, 0, 0, b.x, b.y + 1, b.z, true); return [b.state, g.enemies.length]; }';

const arena = (id, n = 560) => ({
  name: `fürst: ${id}`,
  url: `?arena=${id}`,
  watch: W,
  steps: [START, ['eval', erscheint()], ['update', n, 20], ['frames', 2, 1], ['shot'], ['eval', nah], ['update', 100, 10], ['eval', raserei], ['update', n, 20], ['frames', 2, 1], ['shot'], ['eval', faellt], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['update', 200, 10], ['eval', lage()]],
});

export default [
  arena('gruft'),
  arena('krypta'),
  arena('beinhaus'),
  arena('stufenstadt'),
  arena('sturmfeste'),
  arena('frostwarte'),
  arena('hoelle'),
  arena('labor'),
  arena('klamm'),
  arena('riss'),
  {
    // im Weltenriss kommt jeder zweite Fürst aus der andern Welt: der Glutfürst ruft die Glutflut
    name: 'fürst: riss, der Glutfürst',
    url: '?arena=riss',
    watch: [...W, 'flood.level', 'flood.phase', 'lord.name'],
    steps: [START, ['eval', erscheint(1e6, 2)], ['update', 1200, 40], ['frames', 2, 1], ['shot'], ['eval', faellt], ['update', 200, 20], ['eval', lage()]],
  },
  {
    name: 'fürst: Glutsäulen treffen',
    url: '?arena=krypta',
    watch: W,
    steps: [
      START,
      ['eval', "(g, h) => { g.hp = g.maxHp = 1e6; g.enemies.length = 0; const e = h.call('brood.spawn|spawn', 'grunt', g.x + 0.9, g.z); e.state = 1; e.hp = 40; const l = h.call('brood.spawn|spawn', 'skull', g.x, g.z + 0.8); l.state = 1; const O = (typeof g.lord === 'object' ? g.lord : g).omens; for (let i = 0; i < 4; i++) O.push({ x: g.x + i * 0.9, z: g.z, r: 1.15, t: 0, at: 0.4 + i * 0.1, dmg: 9 }); return O.length; }"],
      ['update', 30, 2],
      ['frames', 3, 1],
      ['shot'],
      ['update', 80, 5],
      ['eval', lage()],
    ],
  },
  { name: 'fürst: Glutsäulen auf Stufen', url: '?arena=hoelle', watch: W, steps: [START, ['eval', "(g, h) => { g.hp = g.maxHp = 1e6; const O = (typeof g.lord === 'object' ? g.lord : g).omens; for (let i = 0; i < 6; i++) { const e = h.call('brood.spawn|spawn', 'grunt', g.x + i * 0.5, g.z); e.y += i & 1 ? 2 : 0; O.push({ x: g.x + i * 0.9, z: g.z, r: 1.15, t: 0, at: 0.3 + i * 0.1, dmg: 9 }); } return g.arena.hasHeights; }"], ['update', 120, 4], ['eval', '(g) => Math.round(g.hell.sear * 1000)']] },
  { name: 'fürst: der Spieler fällt', url: '?arena=gruft', watch: W, steps: [START, ['eval', '(g) => ((g.lives = 0), 0)'], ['eval', erscheint(1)], ['update', 700, 20], ['eval', lage()]] },
  { name: 'fürst: die Regie kündigt ihn an, der Bot kämpft', url: '?arena=krypta&bot&boss', watch: W, steps: [['frames', 700, 25], ['shot']] },
  { name: 'fürst: der fünfte', url: '?arena=gruft', watch: W, steps: [START, ['eval', erscheint(1e6, 5)], ['update', 700, 20], ['eval', lage()]] },
];
