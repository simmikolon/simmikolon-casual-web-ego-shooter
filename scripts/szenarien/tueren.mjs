// Steintüren: Spieler öffnet (Hinweis), Tür fährt (Rune flammt) im Bild, fällt zu mit Staub – beide Achsen
const W = ['doors.opens|doorOpens'];
const goto = (axis, k, step) => `(g) => {
  const ds = g.arena.doors.filter((d) => d.axis === ${axis});
  const d = ds[${k} % ds.length];
  const s = ${step};
  g.x = d.axis === 0 ? d.x + s : d.x; g.z = d.axis === 0 ? d.z : d.z + s; g.y = g.arena.groundAt(g.x, g.z);
  return [d.x, d.z, d.axis, d.pos, d.moving, ds.length];
}`;
const visit = (axis, k) => [['eval', goto(axis, k, -1.2)], ['update', 12, 4], ['frames', 6, 3], ['shot'], ['update', 30, 10], ['eval', goto(axis, k, -5.5)], ['update', 90, 15], ['frames', 4, 2], ['shot']];
export default {
  name: 'türen: öffnen, fahren, zufallen – beide Achsen',
  url: '?arena=klamm&bot',
  watch: W,
  steps: [...visit(0, 0), ...visit(1, 0), ...visit(0, 1), ...visit(1, 1)],
};
