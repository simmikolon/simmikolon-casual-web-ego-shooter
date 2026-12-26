// Unwetter: die Front tobt (mit Bildern eingeschlagener Blitze); dann erzwungen: Blitz auf den Spieler,
// in eine Lache mit Spieler und Brut darin (Schild zerspringt), in einen Ableiter; Salven des Fürsten.
const W = ['storm.phase|frontPhase', 'storm.cool|frontCool', 'storm.kills|boltKills', 'storm.shocks|shocks', 'storm.bolts.length|bolts.length', 'storm.flash|skyFlash', 'storm.mood|frontMood', 'storm.pools.length|pools.length', 'gust', 'storm.dueIn|frontIn', 'storm.left|frontLeft'];

// eine Lache unter freiem Himmel, nah am Spieler: Spieler und ein Monster (mit Schild) hinein, Blitz drauf
const pool = `(g, h) => {
  const A = g.arena; let best = null;
  for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) {
    const px = x + 0.5, pz = z + 0.5;
    if (!A.openSky(px, pz) || A.pool(px, pz, 48).length < 3 || A.rodNear(px, pz, 4.2)) continue;
    const d = Math.hypot(px - g.x, pz - g.z);
    if (!best || d < best.d) best = { x: px, z: pz, d };
  }
  g.x = best.x; g.z = best.z; g.y = A.groundAt(best.x, best.z); if (typeof g.dash === 'function') g.dashT = 0; else g.dash.t = 0;
  const e = g.enemies.find((e) => e.state !== 4 && e.type !== 'lord' && e.def.fly === 0);
  if (e) { e.x = best.x + 0.3; e.z = best.z; e.ward = 1; }
  const ok = h.call('storm.call|callBolt', best.x, best.z, 0.3);
  return [best.x, best.z, !!e, ok];
}`;
// ein Blitz in den nächsten Ableiter; ein Monster mit Schild steht in seinem Bogen
const rod = `(g, h) => {
  const A = g.arena; const r = A.rods[0];
  const e = g.enemies.find((e) => e.state !== 4 && e.type !== 'lord');
  if (e) { e.x = r.x + 2; e.z = r.z; e.ward = 1; e.hp = 1; }
  return [r.x, r.z, h.call('storm.call|callBolt', r.x + 1, r.z, 0.25)];
}`;
// Salven des Fürsten: erste rings um den Spieler, Nachsalve als Spur (auch vom selben Fleck aus)
const volley = `(g, h) => {
  const e = g.enemies.find((e) => e.state !== 4) ?? { x: g.x + 6, z: g.z, y: 0, aim: 0.5 };
  h.call('storm.lordVolley|thunderbolts', e, false);
  h.call('storm.lordVolley|thunderbolts', e, true);
  h.call('storm.lordVolley|thunderbolts', { x: g.x, z: g.z, y: g.y, aim: 0 }, true);
  return g.bolts?.length ?? g.storm.bolts.length;
}`;
export default [
  { name: 'unwetter: Front tobt, Bilder', url: '?arena=sturmfeste&bot&front=12', watch: W, steps: [['frames', 200, 40], ['shot'], ['frames', 200, 40], ['shot'], ['frames', 400, 50], ['shot'], ['frames', 400, 80], ['shot']] },
  {
    name: 'unwetter: Blitz auf Spieler, Lache, Ableiter, Fürstensalven',
    url: '?arena=sturmfeste&bot',
    watch: W,
    steps: [
      ['frames', 600, 100],
      ['eval', pool], ['update', 17, 4], ['frames', 2, 1], ['shot'], ['update', 4, 2], ['frames', 2, 1], ['shot'], ['frames', 30, 10], ['shot'],
      ['eval', rod], ['update', 14, 4], ['frames', 2, 1], ['shot'], ['frames', 20, 10],
      ['eval', volley], ['update', 50, 5], ['frames', 3, 1], ['shot'], ['frames', 60, 20], ['shot'],
      ['eval', '(g) => { if (g.storm && g.storm.end) { g.storm.end(); g.storm.start(3.2, 6); } else { g.bolts = g.bolts.filter((b) => b.t >= b.at); g.endFront(); g.startFront(3.2, 6); } return 0; }'], ['frames', 400, 50], ['shot'],
    ],
  },
];
