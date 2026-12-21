// Fallgitter: ein Gitter schlägt auf den Spieler (Zweig squash → hurt), danach Wechsel im Takt mit Bild
const drop = (dx, dz) => `(g) => {
  const gt = g.arena.gates.find((x) => !x.closed && x.moving === 0);
  g.x = gt.x + ${dx}; g.z = gt.z + ${dz};
  gt.moving = -1;
  return [gt.x, gt.z, g.hp];
}`;
export default {
  name: 'gitter: fällt auf den Spieler, dann Wechsel mit Bild',
  url: '?arena=beinhaus&bot',
  watch: ['gates.shiftIn|gateT'],
  steps: [
    ['eval', drop(0, 0)], ['update', 40, 4],
    ['eval', drop(0.3, 0.2)], ['update', 40, 4],
    ['eval', drop(-0.45, 0.1)], ['update', 40, 4],
    ['frames', 600, 30], ['shot'],
  ],
};
