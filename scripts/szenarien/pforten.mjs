// Brutpforten: eine, zwei, drei; Front und Zange; der Spieler rückt einer zu nahe oder läuft davon; zu Fuß
// unerreichbar (dann zählt der Weg durch die Luft); keine Zelle im rechten Abstand; Antritt erzwungen,
// obwohl keine recht liegt; im abgeriegelten Labor; der Schwarm von oben.
const R = '(g.rifts.list ?? g.rifts)';
const W = ['budget', 'enemies.length', 'hold', 'director.hold', 'wave', 'time'];
const START = ['frames', 30, 30];
const url = '?arena=gruft&waffe=aus';
const pforten = `(g) => ${R}.map((r) => [Math.round(r.x * 10), Math.round(r.z * 10), Math.round(r.life * 10), Math.round(r.age * 10), Math.round(r.far * 100), Math.round(r.glow * 100), r.loose])`;
const welle = (n) => `(g) => { g.hp = g.maxHp = 1e6; g.wave = ${n}; ${R}.length = 0; return ${n}; }`;
const versetzt = (wenn) => `(g) => { const A = g.arena; let best = null; for (let Z = 1.5; Z < A.h; Z++) for (let X = 1.5; X < A.w; X++) { if (A.isSolid(X, Z)) continue; const w = ${wenn}; if (w !== null && (!best || w > best[2])) best = [X, Z, w]; } if (!best) return null; g.x = best[0]; g.z = best[1]; g.y = A.groundAt(g.x, g.z); g.flowT = 0; return best.map((v) => Math.round(v * 10)); }`;
const antritt = (n, force) => `(g, h) => { const out = []; for (let i = 0; i < ${n}; i++) { const p = h.call('rifts.entry|entry', ${force}); out.push(p ? [Math.round(p.x * 100), Math.round(p.z * 100)] : null); } return out; }`;

const wellen = (arena) => ({
  name: `pforten: Wellen 1 bis 14, ${arena}`,
  url: `?arena=${arena}&nur=grunt&waffe=aus`,
  watch: W,
  steps: [START, ['eval', pforten], ...[1, 3, 9, 14].flatMap((n) => [['eval', welle(n)], ['update', 150, 30], ['eval', pforten], ['eval', antritt(4, false)]]), ['frames', 2, 1], ['shot']],
});

export default [
  wellen('gruft'),
  wellen('stufenstadt'),
  wellen('klamm'),
  wellen('frostwarte'),
  {
    name: 'pforten: zu nahe, davongelaufen',
    url,
    watch: W,
    steps: [START, ['eval', welle(9)], ['update', 60, 20], ['eval', `(g) => { const r = ${R}[0]; g.x = r.x; g.z = r.z; g.flowT = 0; return 1; }`], ['eval', antritt(3, false)], ['update', 40, 10], ['eval', pforten], ['eval', versetzt(`Math.hypot(X - ${R}[0].x, Z - ${R}[0].z)`)], ['update', 400, 40], ['eval', pforten], ['update', 1500, 150], ['eval', pforten]],
  },
  {
    name: 'pforten: Antritt erzwungen',
    url,
    watch: W,
    steps: [START, ['eval', welle(1)], ['update', 30, 10], ['eval', `(g) => { const r = ${R}[0]; g.x = r.x; g.z = r.z; g.arena.computeFlow(g.x, g.z); return 1; }`], ['eval', antritt(2, true)], ['eval', pforten], ['eval', `(g) => { ${R}.length = 0; return 0; }`], ['eval', antritt(2, true)], ['eval', pforten]],
  },
  {
    name: 'pforten: keine Zelle im rechten Abstand',
    url,
    watch: W,
    steps: [START, ['eval', "(g) => { Object.defineProperty(g.arena, 'openCells', { value: [], configurable: true }); return g.arena.openCells.length; }"], ['eval', welle(9)], ['update', 60, 10], ['eval', pforten], ['eval', '(g) => (delete g.arena.openCells, g.arena.openCells.length)'], ['update', 400, 40], ['eval', pforten]],
  },
  {
    name: 'pforten: zu Fuß unerreichbar',
    url: '?arena=stufenstadt&nur=grunt&waffe=aus',
    watch: W,
    steps: [
      START,
      ['eval', welle(9)],
      ['eval', "(g) => { const A = g.arena; g.hp = g.maxHp = 1e6; let best = null; for (let i = 0; i < A.w * A.h; i++) { const X = (i % A.w) + 0.5, Z = ((i / A.w) | 0) + 0.5; if (A.solid[i] || A.isSolid(X, Z)) continue; A.computeFlow(X, Z); let zu = 0, luft = 0; for (const c of A.openCells) { if (A.flowWalk[c] >= 0) zu++; else if (A.flow[c] >= 0 || A.flowSlip[c] >= 0) luft++; } if (zu < 40 && luft > 100) { best = [X, Z, zu, luft]; break; } } if (best) { g.x = best[0]; g.z = best[1]; g.y = A.groundAt(g.x, g.z); } A.computeFlow(g.x, g.z); return best; }"],
      ['update', 200, 20],
      ['eval', pforten],
      ['eval', antritt(4, false)],
    ],
  },
  {
    name: 'pforten: hinter dem Gitter',
    url: '?arena=beinhaus&nur=grunt&waffe=aus',
    watch: W,
    steps: [START, ['eval', welle(9)], ['eval', "(g) => { const A = g.arena; let n = 0; for (let i = 0; i < A.flowWalk.length; i++) if (A.flowWalk[i] >= 0) { A.flowWalk[i] = -1; n++; } g.flowT = 1e9; g.arena.computeFlow = () => {}; return n; }"], ['update', 60, 10], ['eval', pforten], ['eval', "(g) => { g.arena.flow.fill(-1); return 0; }"], ['eval', welle(9)], ['update', 60, 10], ['eval', pforten]],
  },
  { name: 'pforten: im abgeriegelten Labor', url: '?arena=labor&waffe=aus', watch: W, steps: [START, ['eval', welle(9)], ['eval', "(g, h) => (h.call('lab.lordCall', 8), g.lab.lockPhase)"], ['update', 300, 20], ['eval', antritt(4, false)], ['eval', "(g, h) => [...Array(3)].map(() => { const p = h.call('bat.swoopIn|swoopIn'); return [Math.round(p.x * 100), Math.round(p.z * 100)]; })"], ['eval', pforten]] },
  { name: 'pforten: der Schwarm von oben', url: '?arena=stufenstadt&nur=bat&waffe=aus', watch: W, steps: [START, ['eval', welle(9)], ['eval', "(g, h) => [...Array(6)].map((_, i) => { g.yaw = i; const p = h.call('bat.swoopIn|swoopIn'); return [Math.round(p.x * 100), Math.round(p.z * 100)]; })"], ['update', 300, 20]] },
];
