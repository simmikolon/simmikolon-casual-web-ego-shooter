// Kulisse: das Auge im Eis aus der Nähe (es sieht einen an; unter dem Blutmond rot), die Gestalt unter
// dem Eis direkt unter dem Spieler (Ächzen, Beben, Reif), Pinguine auf der Flucht vor Spieler und Brut,
// Fußspuren, die vergehen; dazu Blicke auf Requisiten, die der Rauchtest nie von nahem zeichnet
// (flach am Boden, Schild von hinten, Lichtschacht, Dampf, Schwefeldampf).
const S = (p) => `scene.${p}|${p}`;
const W = [S('eyeK'), S('eyeSeen'), S('deepS'), S('deepCool'), S('steps.length'), S('stepX'), S('stepZ'), S('stepSide'), S('radioT'), S('critters.length'), S('critters.0.x'), S('critters.0.state'), 'shake', 'notes.cry.t|popupT', 'moon'];
const SC = `const sc = g.scene ?? g;`;

// der Spieler stellt sich vor eine Stelle und sieht hin
const goto = (where) => `(g) => {
  ${SC}
  const A = g.arena;
  const t = ${where};
  if (!t) return 'keins';
  let best = null;
  for (let r = 1.5; r < 8 && !best; r += 0.5) for (let a = 0; a < 6.283; a += 0.35) {
    const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
    if (!A.isSolid(x, z)) { best = [x, z]; break; }
  }
  if (!best) return 'kein platz';
  g.x = best[0]; g.z = best[1]; g.y = A.surfaceAt(g.x, g.z); g.yaw = Math.atan2(t.z - g.z, t.x - g.x);
  return best.map((v) => Math.round(v * 10) / 10);
}`;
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
const deep = `(g, h) => {
  ${SC}
  const A = g.arena;
  const out = [0, 0, 0];
  h.call('scene.deepAt|deepAt', sc.deepS + 1.5, out);
  g.x = out[0]; g.z = out[1]; g.y = A.surfaceAt(g.x, g.z);
  sc.deepCool = 0;
  return [Math.round(g.x * 10) / 10, Math.round(g.z * 10) / 10, A.onIce(g.x, g.z)];
}`;
const critters = `(g) => {
  ${SC}
  const A = g.arena;
  const cs = sc.critters;
  if (!cs.length) return 'keine';
  const c = cs[0];
  const e = g.enemies.find((e) => e.state !== 4 && e.type !== 'lord');
  if (e) { e.x = c.x + 0.8; e.z = c.z; e.y = A.surfaceAt(e.x, e.z); }
  const c2 = cs[Math.min(3, cs.length - 1)];
  g.x = c2.x + 1.2; g.z = c2.z + 0.3; g.y = A.surfaceAt(g.x, g.z); g.yaw = Math.atan2(c2.z - g.z, c2.x - g.x);
  // einer hat sich weit vom Trupp entfernt
  const c3 = cs[cs.length - 1];
  c3.x = c3.hx + c3.roam * 2.2; c3.z = c3.hz; if (A.isSolid(c3.x, c3.z)) { c3.x = c3.hx; c3.z = c3.hz; }
  return [cs.length, !!e];
}`;
const shot = [['frames', 2, 1], ['shot']];
export default [
  {
    name: 'kulisse: Auge im Eis, Gestalt, Pinguine',
    url: '?arena=frostwarte',
    watch: W,
    steps: [
      ['frames', 60, 30],
      ['eval', goto('(g.scene ?? g).eyeProp')], ['update', 240, 40], ...shot,
      ['eval', '(g) => (g.moon = 1)'], ['update', 30, 10], ...shot,
      ['eval', deep], ['update', 120, 20], ...shot, ['update', 200, 50],
      ['eval', critters], ['update', 90, 15], ...shot, ['update', 200, 50], ...shot,
    ],
  },
  { name: 'kulisse: Fußspuren', url: '?arena=frostwarte&bot', watch: W, steps: [['frames', 500, 100], ['shot'], ['update', 1700, 200], ['frames', 3, 1], ['shot']] },
  {
    name: 'kulisse: Requisiten Frostwarte',
    url: '?arena=frostwarte',
    watch: W,
    steps: [
      ['eval', view('(p) => p.back', [0, 3])], ...shot,
      ['eval', view('(p) => p.back', [0, -3])], ...shot,
      ['eval', view('(p) => p.flat', [1.5, 1.5])], ...shot,
      ['eval', view("(p) => p.role === 'shaft'", [3, 1])], ...shot,
      ['eval', view("(p) => p.emit === 'steam'", [2.5, 0.5])], ...shot,
      ['eval', view("(p) => p.emit === 'mist'", [2.5, 0.5])], ...shot,
      ['eval', view('(p) => p.wind', [2, 1])], ...shot,
    ],
  },
  {
    name: 'kulisse: Requisiten Klamm, Hölle, Labor',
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
  {
    name: 'kulisse: Requisiten Labor',
    url: '?arena=labor',
    watch: W,
    steps: [
      ['eval', view("(p) => p.emit === 'steam'", [2, 0.5])], ...shot,
      ['eval', view('(p) => p.face', [0, 2.5])], ...shot,
    ],
  },
];
