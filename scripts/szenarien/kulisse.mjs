// Kulisse: Blicke auf Requisiten, die der Rauchtest nie von nahem zeichnet (flach am Boden, Schild von hinten, Lichtschacht,
// Schwefeldampf).
const W = ['enemies.length'];

// vor und hinter einer Requisite (off: Versatz zur Requisite)
const view = (pick, off) => `(g) => {
  const A = g.arena;
  const p = A.props.find(${pick});
  if (!p) return 'keins';
  const [ox, oz] = ${JSON.stringify(off)};
  let x = p.x + ox, z = p.z + oz;
  if (A.isSolid(x, z)) { x = p.x + ox * 0.5; z = p.z + oz * 0.5; }
  g.x = x; g.z = z; g.y = A.surfaceAt(x, z); g.yaw = Math.atan2(p.z - z, p.x - x);
  return [p.sprite || p.role || p.emit, Math.round(x * 10) / 10, Math.round(z * 10) / 10];
}`;
const shot = [['frames', 2, 1], ['shot']];
export default [
  {
    name: 'kulisse: Requisiten Klamm',
    url: '?arena=klamm',
    watch: W,
    steps: [
      ['eval', view('(p) => p.flat', [1.2, 1.2])], ...shot,
      ['eval', view("(p) => p.emit === 'fume'", [2.5, 0.5])], ...shot,
      ['eval', view("(p) => p.role === 'shaft'", [3, 1])], ...shot,
      ['eval', view('(p) => p.face', [0, 2.5])], ...shot,
      ['eval', view('(p) => p.face', [0, -2.5])], ...shot,
    ],
  },
  {
    name: 'kulisse: Requisiten Hölle',
    url: '?arena=hoelle',
    watch: W,
    steps: [
      ['eval', view("(p) => p.role === 'shaft'", [3, 1])], ...shot,
      ['eval', view('(p) => p.hang', [2, 0.5])], ...shot,
      ['eval', view('(p) => p.face', [0, 2.5])], ...shot,
    ],
  },
];
