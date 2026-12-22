// Tech-Labor: Abriegelung (Testeinstieg, mit Bildern im Alarm und abgeriegelt); erzwungen: der Spieler im
// brennenden Strahl (von beiden Seiten), ein Langfinger in der Schranke, jede Tankart mit Brut ringsum
// (Kryo trifft, Tesla mit Sterbendem und Fürst), Treffer auf geborstene Tanks, der Schimmer kurz vor dem
// Nachfüllen, tankOnRay knapp daneben, sectorSpawn von vielen Stellen; Schneidstrahl (heiß, ohne Fürst,
// Fürst stirbt unter dem Strahl), Tod des Fürsten mitten im Alarm.
const L = (p) => `lab.${p}|${p}`;
const W = [L('lockPhase'), L('lockT'), L('alarm'), L('lockdowns'), L('laserHits'), L('laserKills'), L('tankBursts'), L('tankKills'), L('beamHits'), L('beamKills'), L('lockIn'), L('lockLeft'), L('tankT'), L('cutter.t'), L('cutter.a'), 'kills', 'score'];
const LAB = `const lab = g.lab && typeof g.lab === 'object' ? g.lab : g;`;

// der Spieler mitten in einer brennenden Schranke – einmal näher an a, einmal näher an b
const burn = `(g, h) => {
  ${LAB}
  const out = [];
  for (const f of [0.3, 0.7]) {
    const l = lab.lasers[out.length % lab.lasers.length];
    l.t = 3.6 + 1.1 + 0.2; l.state = 2; l.k = 1;
    g.x = l.ax + (l.bx - l.ax) * f; g.z = l.az + (l.bz - l.az) * f; g.y = g.arena.surfaceAt(g.x, g.z);
    g.iframes = 0; g.hp = 100;
    h.call('lab.update|updateLab', 1 / 60);
    out.push(lab.laserHits, Math.round(g.hp));
  }
  return out;
}`;
// ein Langfinger (und zwei andere) laufen in eine brennende Schranke
const thief = `(g, h) => {
  ${LAB}
  const l = lab.lasers[1 % lab.lasers.length];
  l.t = 3.6 + 1.1 + 0.2; l.state = 2; l.k = 1;
  const out = [];
  for (const [type, f] of [['thief', 0.5], ['grunt', 0.35], ['thief', 0.65]]) {
    const x = l.ax + (l.bx - l.ax) * f, z = l.az + (l.bz - l.az) * f;
    let e;
    try { e = h.call('brood.spawn|spawn', type, x, z); } catch (err) { out.push('kein ' + type); continue; }
    e.state = 1; e.hp = 1; e.laserT = 0; e.ward = 0;
    out.push(e.type);
  }
  h.call('lab.update|updateLab', 1 / 60);
  out.push(lab.laserKills, g.kills, g.score);
  return out;
}`;
// jede Tankart birst, Brut ringsum (Kryo: drei in Reichweite; Tesla: einer sterbend, dazu der Fürst)
const tanks = `(g, h) => {
  ${LAB}
  const A = g.arena;
  const out = [];
  if (!g.boss) h.call('lord.appear|spawnBoss');
  for (const kind of [0, 1, 2, 3]) {
    const t = lab.tanks.find((t) => t.kind === kind && t.down <= 0);
    if (!t) { out.push('kein tank ' + kind); continue; }
    let n = 0;
    for (const e of g.enemies) {
      if (n >= 4 || e.type === 'lord') continue;
      const a = n * 1.7;
      e.x = t.x + Math.cos(a) * 1.6; e.z = t.z + Math.sin(a) * 1.6;
      if (A.isSolid(e.x, e.z)) { e.x = t.x; e.z = t.z; }
      e.y = A.surfaceAt(e.x, e.z); e.state = n === 3 && kind === 1 ? 4 : 1; e.ward = 0; e.hp = Math.max(e.hp, 3);
      n++;
    }
    if (kind === 1 && g.boss) { g.boss.x = t.x + 2; g.boss.z = t.z; }
    h.call('lab.hitTank|hitTank', t, 99);
    h.call('lab.hitTank|hitTank', t, 99);
    h.call('lab.burstTank|burstTank', t);
    out.push(kind, t.down > 0 ? 1 : 0, lab.tankBursts, lab.tankKills);
    h.call('lab.update|updateLab', 1 / 60);
  }
  return out;
}`;
// alle geborstenen Tanks stehen kurz vor dem Nachfüllen: der Schimmer über dem Stumpf
const refill = `(g) => {
  ${LAB}
  let n = 0;
  for (const t of lab.tanks) if (t.down > 0) { t.down = 1.2; n++; }
  return n;
}`;
// knapp am Glas vorbei: der Treffpunkt läge hinter maxT
const ray = `(g, h) => {
  ${LAB}
  const t = lab.tanks.find((t) => t.down <= 0) ?? lab.tanks[0];
  const out = [];
  for (const off of [0, 0.2, 0.3, 0.39]) {
    g.x = t.x - 3; g.z = t.z - off;
    for (const m of [2.55, 2.62, 2.7, 3]) out.push(h.call('lab.tankOnRay|tankOnRay', t, 1, 0, m));
  }
  const r = h.call('lab.tankRay|tankRay', 1, 0, 9);
  out.push(r ? r.kind : -1, h.get('lab.tankT|tankT'));
  out.push(h.call('lab.tankAt|tankAt', t.x + 0.5, t.z, 0.2) ? 1 : 0);
  return out;
}`;
// abgeriegelt: Nachschub im Sektor – von vielen Stellen aus (auch auf einer Schwelle und in der Wand)
const sectors = `(g, h) => {
  ${LAB}
  const A = g.arena;
  const out = [];
  const x0 = g.x, z0 = g.z;
  lab.lockPhase = 2;
  const l = lab.lasers[0];
  const spots = [[x0, z0], [(l.ax + l.bx) / 2, (l.az + l.bz) / 2], [0.5, 0.5]];
  for (let i = 0; i < 14; i++) spots.push([2 + ((i * 7.3) % (A.w - 4)), 2 + ((i * 5.1) % (A.h - 4))]);
  for (const [x, z] of spots) {
    g.x = x; g.z = z;
    const s = h.call('lab.sectorSpawn|sectorSpawn');
    out.push(s ? s.x + s.z : -1);
  }
  g.x = x0; g.z = z0;
  lab.lockPhase = 0;
  return out;
}`;
// Schneidstrahl: ohne Fürst (nichts), heiß gezündet, dann stirbt der Fürst unter ihm (ohne den Todeslauf)
const cutter = `(g, h) => {
  ${LAB}
  const out = [];
  const b = g.boss;
  g.boss = null;
  h.call('lab.castSweep|castSweep', true);
  out.push(lab.cutter ? 1 : 0);
  g.boss = b;
  h.call('lab.castSweep|castSweep', true);
  out.push(lab.cutter ? lab.cutter.t : 0);
  return out;
}`;
const cutterDies = `(g, h) => {
  ${LAB}
  const b = g.boss;
  if (!b) return 'kein fürst';
  const st = b.state;
  b.state = 4;
  h.call('lab.update|updateLab', 1 / 60);
  b.state = st;
  return lab.cutter ? 1 : 0;
}`;
// der Fürst fällt, während der Alarm noch heult (Phase 1) und sein Strahl glimmt
const fall = `(g, h) => {
  ${LAB}
  const b = g.boss;
  if (!b) return 'kein fürst';
  h.call('lab.startLockdown|startLockdown', 5, 9);
  h.call('lab.castSweep|castSweep', false);
  const before = [lab.lockPhase, lab.cutter ? 1 : 0];
  b.hp = 1; b.ward = 0;
  g.damage(b, 99999, 0, 0, b.x, b.y + 1, b.z, true);
  return [...before, lab.lockPhase, lab.cutter ? 1 : 0, h.get('lab.lockLeft|lockLeft')];
}`;
const shots = [['frames', 3, 1], ['shot'], ['frames', 20, 10], ['shot']];
export default [
  { name: 'labor: Abriegelung, Bilder', url: '?arena=labor&bot&alarm=8', watch: W, steps: [['frames', 60, 30], ['shot'], ['frames', 100, 50], ['shot'], ['frames', 300, 60], ['shot'], ['frames', 400, 100], ['shot'], ['frames', 600, 100]] },
  {
    name: 'labor: Strahl, Langfinger, Tanks, Sektoren',
    url: '?arena=labor&bot',
    watch: W,
    steps: [['frames', 120, 60], ['eval', burn], ['eval', thief], ['update', 30, 10], ['eval', ray], ['eval', tanks], ['update', 30, 10], ...shots, ['eval', refill], ['frames', 30, 10], ['shot'], ['eval', sectors], ['update', 2400, 200], ['frames', 3, 1], ['shot']],
  },
  {
    name: 'labor: Schneidstrahl und Tod des Maschinenfürsten',
    url: '?arena=labor&bot',
    watch: W,
    steps: [['frames', 120, 60], ['eval', "(g, h) => (h.call('lord.appear|spawnBoss'), !!g.boss)"], ['frames', 120, 60], ['eval', cutter], ['frames', 30, 10], ['shot'], ['eval', cutterDies], ['frames', 200, 50], ['eval', fall], ['frames', 60, 10], ['shot'], ['frames', 300, 60]],
  },
];
