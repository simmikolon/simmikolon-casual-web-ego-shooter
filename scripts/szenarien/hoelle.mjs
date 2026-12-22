// Hölle: Funkensturm (Testeinstieg, mit Bildern); erzwungen: im Freien stehen bleiben, bis man brennt (und
// wieder abkühlt), Glutbrocken auf Spieler und eine beschildete Brut, Brandherde über die Höchstzahl,
// Salven des Höllenfürsten, sein Tod mitten im Sturm.
const W = ['hell.phase|cinderPhase', 'hell.cool|cinderCool', 'hell.fury|cinder', 'hell.sear|sear', 'hell.ablaze|ablaze', 'hell.meteors.length|meteors.length', 'hell.blazes.length|blazes.length', 'hell.storms|cinderStorms', 'hell.ignitions|ignitions', 'hell.fireBurns|fireBurns', 'hell.meteorHits|meteorHits', 'hell.meteorKills|meteorKills', 'hell.dueIn|cinderIn', 'hell.left|cinderLeft', 'hell.shelter.x|shelter.x', 'gust', 'windA', 'driftX'];

// ins Freie, weg von jedem Dach; dort bleibt der Spieler (update ohne Eingabe)
const outside = `(g) => {
  const A = g.arena; let best = null;
  for (let z = 2; z < A.h - 2; z++) for (let x = 2; x < A.w - 2; x++) {
    const px = x + 0.5, pz = z + 0.5;
    if (A.isSolid(px, pz) || !A.reachable(px, pz) || A.inLava(px, pz) || A.inWater(px, pz)) continue;
    let open = true;
    for (let dz = -3; dz <= 3 && open; dz++) for (let dx = -3; dx <= 3 && open; dx++) if (!A.openSky(px + dx, pz + dz)) open = false;
    if (!open) continue;
    const d = Math.hypot(px - g.x, pz - g.z);
    if (!best || d < best.d) best = { x: px, z: pz, d };
  }
  g.x = best.x; g.z = best.z; g.y = A.surfaceAt(best.x, best.z);
  return [best.x, best.z];
}`;
// Glutbrocken auf den Spieler, einer auf ein Monster mit Schild; dazu viele ringsum (mehr Brandherde als erlaubt)
const meteors = `(g, h) => {
  const A = g.arena;
  let ok = h.call('hell.call|callMeteor', g.x, g.z, 0.7) ? 1 : 0;
  const e = g.enemies.find((e) => e.state !== 4 && e.type !== 'lord');
  if (e) { e.x = g.x + 5; e.z = g.z; e.y = A.surfaceAt(e.x, e.z); e.ward = 1; ok += h.call('hell.call|callMeteor', e.x, e.z, 0.7) ? 1 : 0; }
  for (let r = 3; r < 16 && ok < 30; r += 2.2) for (let a = 0; a < 6.283 && ok < 30; a += 2.2 / r) {
    const x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r;
    if (A.inLava(x, z) || A.inWater(x, z)) continue;
    if (h.call('hell.call|callMeteor', x, z, 0.8 + 0.02 * ok)) ok++;
  }
  return ok;
}`;
const volley = `(g, h) => {
  const e = g.enemies.find((e) => e.state !== 4) ?? { x: g.x + 6, z: g.z, y: g.y, aim: 0.5 };
  h.call('hell.lordVolley|hail', e, false);
  h.call('hell.lordVolley|hail', e, true);
  h.call('hell.lordVolley|hail', { x: g.x, z: g.z, y: g.y, aim: 0 }, true);
  return (g.hell && typeof g.hell === 'object' ? g.hell : g).meteors.length;
}`;
const fall = `(g, h) => {
  const b = g.boss;
  if (!b) return 'kein fürst';
  h.call('hell.start|startCinders', 1, 9);
  h.call('hell.lordVolley|hail', b, false);
  const M = () => (g.hell && typeof g.hell === 'object' ? g.hell : g).meteors.length;
  const n = M();
  b.hp = 1; b.ward = 0;
  g.damage(b, 99999, 0, 0, b.x, b.y + 1, b.z, true);
  return [n, M()];
}`;
const shots = [['frames', 3, 1], ['shot'], ['frames', 20, 10], ['shot'], ['frames', 40, 20], ['shot']];
export default [
  { name: 'hölle: Funkensturm, Bilder', url: '?arena=hoelle&bot&funkensturm=12', watch: W, steps: [['frames', 200, 50], ['shot'], ['frames', 300, 60], ['shot'], ['frames', 500, 100], ['shot']] },
  {
    name: 'hölle: brennen, Glutbrocken, Brandherde',
    url: '?arena=hoelle&bot&funkensturm=10',
    watch: W,
    steps: [['frames', 200, 100], ['eval', outside], ['update', 600, 30], ['frames', 3, 1], ['shot'], ['eval', outside], ['eval', meteors], ['update', 40, 5], ...shots, ['update', 300, 30], ['frames', 3, 1], ['shot'], ['update', 900, 60]],
  },
  { name: 'hölle: Salven und Tod des Höllenfürsten', url: '?arena=hoelle&bot', watch: W, steps: [['frames', 120, 60], ['eval', volley], ['update', 60, 10], ...shots, ['eval', "(g, h) => (h.call('lord.appear|spawnBoss'), !!g.boss)"], ['frames', 900, 90], ['shot'], ['eval', fall], ['frames', 60, 10], ['shot'], ['frames', 200, 50]] },
];
