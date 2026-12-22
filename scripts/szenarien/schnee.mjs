// Schnee und Eis: Whiteout (Testeinstieg, mit Bildern), Eiszapfen erzwungen (Mal, Sturz, Trümmer im Bild;
// Treffer am Spieler -> Frostbiss), der Frostfürst selbst, und sein Tod mitten im Whiteout mit hängenden Zapfen.
const W = ['snow.white|white', 'snow.force|whiteK', 'snow.cool|whiteCool', 'snow.left|whiteT', 'snow.squallIn|squallT', 'snow.numb|numb', 'snow.icicles.length|icicles.length', 'gust', 'windA', 'driftX', 'driftZ'];

// Zapfen: beide Salven (die zweite auch vom Fleck des Spielers aus) – der erste fällt dorthin, wo der Spieler gleich steht
const volley = `(g, h) => {
  const e = g.enemies.find((e) => e.state !== 4 && e.type === 'lord') ?? { x: g.x + 5, z: g.z + 1, y: g.y, aim: 0.7, def: { damage: 9 } };
  h.call('snow.lordVolley|icefall', e, false);
  h.call('snow.lordVolley|icefall', e, true);
  h.call('snow.lordVolley|icefall', { x: g.x, z: g.z, y: g.y, aim: 0, def: { damage: 9 } }, true);
  return (g.snow ? g.snow.icicles : g.icicles).length;
}`;
// der Fürst fällt: eben noch einen Whiteout gerufen und Zapfen losgebrochen
const fall = `(g, h) => {
  const b = g.boss;
  if (!b) return 'kein fürst';
  h.call('snow.start|startWhiteout', 9);
  h.call('snow.lordVolley|icefall', b, false);
  const n = (g.snow ? g.snow.icicles : g.icicles).length;
  b.hp = 1; b.ward = 0;
  g.damage(b, 99999, 0, 0, b.x, b.y + 1, b.z, true);
  return [n, (g.snow ? g.snow.icicles : g.icicles).length, !!g.boss];
}`;
const shots = [['frames', 20, 10], ['shot'], ['frames', 12, 4], ['shot'], ['frames', 10, 5], ['shot'], ['frames', 30, 10], ['shot']];
export default [
  { name: 'schnee: Whiteout, Bilder', url: '?arena=frostwarte&bot&whiteout=12', watch: W, steps: [['frames', 150, 50], ['shot'], ['frames', 300, 60], ['shot'], ['frames', 600, 100], ['shot']] },
  { name: 'schnee: Eiszapfen erzwungen', url: '?arena=frostwarte&bot', watch: W, steps: [['frames', 300, 100], ['eval', volley], ['update', 30, 6], ...shots, ['eval', volley], ['update', 50, 10], ...shots] },
  { name: 'schnee: Frostfürst, sein Tod', url: '?arena=frostwarte&bot', watch: W, steps: [['frames', 120, 60], ['eval', "(g, h) => (h.call('lord.appear|spawnBoss'), !!g.boss)"], ['frames', 900, 60], ['shot'], ['eval', fall], ['frames', 60, 10], ['shot'], ['frames', 300, 60], ['shot']] },
];
