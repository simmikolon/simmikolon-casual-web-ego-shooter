// Was von der Gegner-KI im Spiel selten vorkommt und in den Szenarien der Arten nicht auftritt – von Hand
// herbeigeführt: der Blick, der einen Koloss fällt; der Satz in einen Gleißschild; Galle im Flug, wenn der
// Fürst fällt; Rotten ohne Tross oder Banner; Haken gegen einen Versuchstank; Gebein unter Morsch; Fluchtpläne
// ohne Weg; Male, die an der Wand oder am Koloss brechen; gesperrte Arten.
import { bis, faellt, lage, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'score', 'enemies.length', 'brood.ownGoals|ownGoals', 'brood.recalls|recalls', 'shots.list.length|shots.length', 'toad.globs.length|globs.length', 'squads.routs|routs', 'foot.risen|risen', 'notes.last|popup', 'notes.title.text|banner', 'notes.title.sub|bannerSub'];
const START = ['frames', 30, 30];
const url = '?arena=gruft';
const D = "(typeof g.director === 'object' ? g.director : g)";
/** nichts Neues kommt nach: der Trupp bleibt unter sich */
const ruhe = `(g) => { ${D}.spawnT = 1e9; ${D}.nextWave = 1e9; ${D}.off = true; return 0; }`;

export default [
  { name: 'reste: der Blick fällt einen Koloss', url, watch: W, steps: [START, ['eval', ruhe], ['eval', trupp([['basilisk', 8], ['brute', 4, 0, 'e.def = { ...e.def, speed: 0 }; e.hp = 0.5;']])], ['update', 240, 6], ['eval', lage()]] },
  {
    name: 'reste: der Satz trifft Schild, Sterbende und Volle',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['leaper', 5.5], ['grunt', 5, 1.5, 'e.ward = 1;'], ['grunt', 5, 2.5], ['brute', 5, -1.5], ['imp', 5, -2.5, 'e.hp = 1;']])],
      ['eval', bis("g.enemies.some((e) => e.type === 'leaper' && e.state === 5)")],
      ['eval', "(g) => { const e = g.enemies[0]; e.struck = false; e.swept = g.enemies.slice(1); const o = g.enemies[2]; g.damage(o, 1e6, 1, 0, o.x, o.y + 0.5, o.z, false); g.iframes = 9; return [e.state, o.state]; }"],
      ['update', 60, 3],
      ['eval', lage()],
    ],
  },
  {
    name: 'reste: der Fürst fällt, Galle fliegt noch',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], ['eval', trupp([['toad', 7], ['grunt', 6, 1]])], ['eval', "(g, h) => { h.call('lord.appear|spawnBoss'); return !!g.boss; }"], ['update', 120, 20], ['eval', "(g, h) => { const e = g.enemies.find((e) => e.type === 'toad'); h.call('toad.lob|lob', e, 7); return h.get('toad.globs.length|globs.length'); }"], ['update', 6, 3], ['eval', faellt('lord')], ['update', 240, 12]],
  },
  {
    name: 'reste: Rotte ohne Tross, ohne Träger, ohne Banner',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', "(g, h) => { g.wave = 12; g.hp = g.maxHp = 1e6; g.enemies.length = 0; h.call('squads.send|sendSquad', 'zug'); for (const e of g.enemies) e.state = 1; return g.enemies.map((e) => [e.type, !!e.pack, !!e.escort]); }"],
      ['eval', "(g, h) => { const L = g.enemies.find((e) => e.pack); const [a, b] = L.pack; a.escort = false; g.damage(b, 1e6, 1, 0, b.x, b.y + 0.5, b.z, false); h.call('squads.rally|rally', L); return g.enemies.map((e) => [e.state, !!e.escort, Math.round(e.cool * 1000)]); }"],
      ['update', 30, 5],
      ['eval', "(g, h) => { const L = g.enemies.find((e) => e.pack); const p = L.pack; L.pack = null; h.call('squads.rally|rally', L); L.pack = p.filter((m) => m.state !== 4); const m = L.pack[0]; m.escort = true; m.lead = null; return [L.pack.length, L.packT]; }"],
      ['update', 5, 1],
      ['eval', "(g, h) => { const L = g.enemies.find((e) => e.pack); L.banner = undefined; h.call('squads.scatter|scatter', L, true); return g.notes ? [g.notes.last, ...g.notes.ticks.at(-1).col] : [(g.notes?.last ?? g.popup), ...g.popupCol]; }"],
      ['update', 60, 10],
      ['eval', lage()],
    ],
  },
  {
    name: 'reste: Haken gegen den Versuchstank',
    url: '?arena=labor',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['flayer', 6]], { sicht: false })],
      ['eval', "(g, h) => { const e = g.enemies[0]; const f = typeof g.flayer === 'object' ? g.flayer : g; const out = []; for (const t of g.lab.tanks.slice(0, 6)) for (const [vx, vz] of [[9, 0], [0, 9]]) f.hooks.push({ owner: { ...e, x: t.x - vx * 0.2, z: t.z - vz * 0.2 }, x: t.x - vx * 0.12, y: g.arena.groundAt(t.x, t.z) + 0.8, z: t.z - vz * 0.12, vx, vz, state: 0, t: 0, blind: 0 }); return f.hooks.length; }"],
      ...[...Array(20)].flatMap(() => [['update', 1, 1], ['eval', "(g) => (typeof g.flayer === 'object' ? g.flayer : g).hooks.map((k) => [k.state, Math.round(k.x * 100), Math.round(k.z * 100)])"]]),
      ['update', 60, 10],
    ],
  },
  {
    name: 'reste: Gebein unter Morsch',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], ['eval', "(g, h) => (h.call('rules.setMutator|director.setMutator|setMutator', 'brittle'), g.mutator)"], ['eval', trupp([['revenant', 5], ['revenant', 6, 1.5]], { leben: 0 })], ['eval', faellt('revenant')], ['update', 260, 10], ['eval', lage()], ['eval', faellt('revenant', 'e.lives <= 0')], ['update', 60, 10]],
  },
  {
    name: 'reste: Fluchtplan ohne Weg',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', "(g, h) => { g.enemies.length = 0; h.call('thief.appear|spawnThief'); return g.enemies.length; }"],
      ['update', 40, 20],
      ['eval', "(g, h) => { const A = g.arena, e = g.enemies[0]; const w = A.flowWalk.slice(); A.flowWalk.fill(-1); h.call('thief.planEscape|planEscape', e); A.flowWalk.set(w); const f = A.fillField; A.fillField = (o) => o.fill(-1); h.call('thief.planEscape|planEscape', e); delete A.fillField; return A.fillField === f; }"],
      ['update', 300, 10],
    ],
  },
  {
    name: 'reste: außerhalb der Karte, in Sicht, schon tot',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['grunt', 6], ['grunt', 5, 2, "e.mark = 'haste';"], ['grunt', 5, 3, 'e.daze = 1;']], { hp: 100 })],
      ['eval', "(g, h) => [[-1, 5], [5, -1], [1e3, 5], [5, 1e3], [g.x, g.z]].flatMap(([x, z]) => [h.call('rifts.stepsAt|riftStepsAt', x, z, false), h.call('rifts.stepsAt|riftStepsAt', x, z, true), h.call('brood.stepsAt|stepsAt', x, z, true)])"],
      ['eval', "(g, h) => g.enemies.map((e) => [h.call('brood.recall|recall', e, 6), h.call('brood.recall|recall', e, 40)])"],
      ['update', 5, 1],
      ['eval', "(g, h) => { h.call('toad.corrode|corrode'); const a = g.hp; g.lives = 0; g.die(); h.call('toad.corrode|corrode'); return [a, g.hp, g.dead]; }"],
      ['update', 120, 20],
    ],
  },
  {
    name: 'reste: Male brechen an der Wand und am Koloss',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ...['brood', 'hex'].flatMap((m) => [
        ['eval', trupp([['brute', 5, 0, `h.call('brood.brand|brand', e, '${m}');`], ['grunt', 5, 1.5, `h.call('brood.brand|brand', e, '${m}'); const A2 = g.arena; for (let r = 1; r < 9; r += 0.1) { const x = g.x + Math.cos(g.yaw) * r, z = g.z + Math.sin(g.yaw) * r; if (A2.isSolid(x + 0.2, z) || A2.isSolid(x, z + 0.2)) { e.x = x; e.z = z; break; } } e.seed = 0;`]])],
        ['eval', faellt('brute')],
        ['eval', faellt('grunt')],
        ['update', 60, 10],
      ]),
      ['eval', lage()],
    ],
  },
  {
    name: 'reste: gesperrte Arten, Hinweis zur ersten Welle ohne eigene Farbe',
    url: '?arena=krypta',
    watch: W,
    steps: [
      ['eval', `(g) => { g.arena.def = { ...g.arena.def, tipCol: undefined }; g.wave = 0; ${D}.nextWave = 0; ${D}.phase = 'rest'; ${D}.restT = 0; return 0; }`],
      ['update', 5, 1],
      ['eval', '(g) => g.notes ? [g.notes.title.text, g.notes.title.sub, ...g.notes.title.subCol] : [g.banner, g.bannerSub, ...g.bannerSubCol]'],
      ['eval', `(g) => { g.wave = 9; for (const t of ['grunt', 'imp', 'bat', 'spitter']) ${D}.banned.add(t); return ${D}.banned.size; }`],
      ['eval', "(g, h) => { const n = {}; for (let i = 0; i < 400; i++) { const t = h.call('rules.pick|director.pickType|pickType'); n[t] = (n[t] ?? 0) + 1; } return n; }"],
      ['update', 200, 40],
      ['eval', lage()],
    ],
  },
];
