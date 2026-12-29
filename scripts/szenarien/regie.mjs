// Die Regie: eine Welle von Anfang bis Ende, die Pause und der Ruf am Altar, zwanzig Wellen im Zeitraffer (Vorzeichen, Fürst, Langfinger, Rotten, Sonderwaffen, Kerne), was
// den Nachschub aufhält, die Arten bis in späte Wellen, jedes Vorzeichen, der Fürst am Ende der Welle (auch
// unter einem Vorzeichen); nur bzw. ohne bestimmte Arten.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const D = "(typeof g.director === 'object' ? g.director : g)";
// (was die Regeln der Arenen führen – Ruf, Serie, Seelen –, lag vor deren Trennung in der Regie bzw. im Spiel selbst)
const W = ['wave', 'mutator', 'enemies.length', 'director.budget|budget', 'director.spawnT|spawnT', 'director.press|press', 'director.pressCap|pressCap', 'director.hold|hold', 'director.phase', 'director.left', 'director.surge', 'director.gapT', 'director.restT', 'director.heads', 'cleared', 'director.speedMul|speedMul', 'director.bossIn|bossIn', 'thief.due|thiefIn', 'squads.due|squadIn', 'notes.title.text|banner', 'notes.title.sub|bannerSub', 'pickups.length', 'score'];
const START = ['frames', 30, 30];
const zaeh = '(g) => ((g.hp = g.maxHp = 1e6), 1)';
/** die nächste Welle sofort (n: vorher auf Welle n - 1 stellen) */
const welle = (n = 0, leeren = false) => `(g) => { ${n ? `g.wave = ${n - 1};` : ''} ${leeren ? 'g.enemies.length = 0;' : ''} ${D}.phase = 'rest'; ${D}.restT = 0; ${D}.bossIn = 0; g.choiceT = 0; return g.wave; }`;
/** Alles, was erscheint, fällt gleich wieder – bis die Bedingung gilt (höchstens drei Minuten) */
const raeume = (wenn) => `(g) => { const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; let k = 0; while (k < 10800 && !(${wenn})) { g.update(1 / 60, idle); k++; if (k % 90 === 0) for (const e of [...g.enemies]) if (e.state !== 0 && e.state !== 4 && e.type !== 'lord') g.damage(e, 1e6, 1, 0, e.x, e.y + 0.5, e.z, false); } if (!(${wenn})) throw new Error('trat nicht ein: ' + ${JSON.stringify(wenn)}); return k; }`;
/** weg vom Altar: wer dort steht, ruft die nächste Welle */
const weg = '(g) => { const p = g.arena.randomOpen(g.arena.def.altar.x, g.arena.def.altar.z, 5, 12, 20); g.x = p.x; g.z = p.z; g.y = g.arena.groundAt(p.x, p.z); return 1; }';
const zaehlung = "(g) => { const n = {}; for (const e of g.enemies) n[e.type] = (n[e.type] ?? 0) + 1; return n; }";
const arten = (n) => `(g, h) => { const n = {}; for (let i = 0; i < ${n}; i++) { const t = h.call('rules.pick|director.pickType|pickType'); n[t] = (n[t] ?? 0) + 1; } return n; }`;

const lauf = (arena, von) => ({
  name: `regie: Wellen ${von} bis ${von + 9}, ${arena}`,
  url: `?arena=${arena}`,
  watch: W,
  steps: [START, ['eval', zaeh], ...[...Array(10)].flatMap((_, i) => [['eval', welle(i ? 0 : von, i % 4 === 3)], ['update', 110, 55]]), ['eval', zaehlung], ['frames', 2, 1], ['shot']],
});

export default [
  lauf('gruft&waffen=alt', 1),
  lauf('krypta', 11),
  lauf('beinhaus', 5),
  { name: 'regie: eine Welle in voller Länge', url: '?arena=gruft&waffen=alt', watch: W, steps: [START, ['eval', zaeh], ['eval', welle(8)], ['update', 1600, 40], ['eval', zaehlung]] },
  { name: 'regie: späte Welle, gegen den Bot', url: '?arena=stufenstadt&bot', watch: W, steps: [START, ['eval', zaeh], ['eval', welle(16)], ['update', 1500, 50], ['eval', zaehlung]] },
  {
    name: 'regie: welche Art',
    url: '?arena=gruft&waffen=alt',
    watch: W,
    steps: [START, ...[1, 2, 4, 5, 6, 7, 8, 9, 10, 14, 18, 30].flatMap((w) => [['eval', `(g) => ((g.wave = ${w}), (g.enemies.length = 0))`], ['eval', arten(400)]]), ['eval', "(g, h) => { for (const t of ['alb', 'alb', 'alb', 'alb', 'basilisk', 'basilisk', 'banshee', 'banshee', 'flayer', 'flayer', 'ringer', 'ringer', 'toad', 'toad', 'toad', 'brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'pyro', 'pyro', 'pyro', 'pyro', 'pyro']) h.call('brood.spawn|spawn', t, g.x + 5, g.z); return g.enemies.length; }"], ['eval', arten(400)]],
  },
  { name: 'regie: welche Art, andere Mischung', url: '?arena=klamm', watch: W, steps: [START, ...[3, 9, 18].flatMap((w) => [['eval', `(g) => ((g.wave = ${w}), (g.enemies.length = 0))`], ['eval', arten(400)]])] },
  {
    name: 'regie: jedes Vorzeichen',
    url: '?arena=gruft&waffen=alt',
    watch: W,
    steps: [START, ['eval', zaeh], ['eval', '(g) => (g.wave = 10)'], ...['brittle', 'swarm', 'fever', 'powder', 'gold', 'hunt', 'dark', 'marked', 'cores'].flatMap((m) => [['eval', `(g, h) => { h.call('rules.setMutator|director.setMutator|setMutator', '${m}'); return g.mutator; }`], ['update', 120, 40]]), ['eval', arten(50)], ['eval', "(g, h) => (h.call('rules.setMutator|director.setMutator|setMutator', null), g.mutator)"], ['update', 60, 30], ['eval', "(g, h) => [...Array(40)].map(() => h.call('rules.pickMutator|director.pickMutator|pickMutator'))"]],
  },
{
    // die Welle hält ihre Zusagen: fester Umfang, leere Arena am Ende, eine halbe Minute Pause, keine Altlast
    name: 'regie: eine Welle ist ein Level',
    url: '?arena=gruft&waffen=alt',
    watch: W,
    steps: [
      START, ['eval', zaeh], ['eval', welle(5)], ['update', 5, 1],
      ['eval', raeume("g.director.phase === 'rest'")],
      ['eval', gilt("g.cleared === 5 && g.wave === 5 && g.director.alive === 0 && g.director.left === 0 && (g.notes?.title.text ?? g.banner) === 'GESCHAFFT!' && g.director.restT === 30")],
      ['eval', gilt("g.pickups.some((p) => p.orbit && p.kind === 'core')")],
      ['eval', weg], ['update', 1740, 60],
      ['eval', gilt("g.wave === 5 && g.director.restT > 0 && !g.enemies.length")],
      ['update', 90, 10],
      ['eval', gilt("g.wave === 6 && g.director.phase === 'herald'")],
    ],
  },
  {
    name: 'regie: am Altar gerufen',
    url: '?arena=gruft&waffen=alt',
    watch: W,
    steps: [
      START, ['eval', zaeh], ['eval', welle(2)], ['update', 5, 1], ['eval', raeume("g.director.phase === 'rest'")], ['eval', weg], ['update', 330, 30],
      ['eval', "(g) => { const a = g.arena.def.altar; g.x = a.x + 1.6; g.z = a.z; g.y = g.arena.groundAt(g.x, g.z); g.merk = g.score; return 0; }"],
      // erst nach drei Sekunden – und wer vorher geht, ruft nicht
      ['update', 120, 20], ['eval', gilt("(g.rules ?? g.director).callT > 1.5 && (g.rules ?? g.director).calls === 0 && g.director.restT > 20")],
      // der Altar bietet einen Pakt an, und so lange steht die Uhr
      ['eval', bis('g.pact.offer', 120)], ['update', 60, 20],
      ['eval', gilt("g.pact.offer.length === 2 && (g.rules ?? g.director).calls === 0 && g.score === g.merk && g.director.restT > 20")],
      ['eval', '(g) => (g.pact.sign(null), 0)'], ['eval', gilt("g.score > g.merk && (g.rules ?? g.director).calls === 1 && g.director.restT <= 3 && !g.pact.deal")],
      ['eval', bis('g.wave === 3', 200)],
    ],
  },
  {
    // je Pakt: die Last wirkt in seiner Welle und nur dort, der Lohn kommt danach
    // (der Segen, den ein schwerer Pakt bringt, ist gewürfelt: die Steinhaut senkt g.toll und zählt hier nicht mit)
    name: 'regie: Pakte, Last und Lohn',
    url: '?arena=gruft&waffen=alt&stufe=templer',
    watch: [...W, 'toll', 'rules.souls.now|souls', 'pact.kept', 'markChance'],
    steps: [
      START, ['eval', zaeh],
      ...[
        ['haste', 'life', 'g.director.speedMul > 1.2', 'g.hp === g.maxHp'],
        ['glass', 'souls', 'Math.abs(g.toll / g.diff.hurt - 1.3) < 1e-9', '(g.rules?.souls.now ?? g.souls) > 0 || g.boonWaiting'],
        ['dearth', 'powers', "(g.drop('heart', 3, 3), !g.pickups.some((p) => p.kind === 'heart' && !p.homing))", "g.pickups.filter((p) => p.homing && p.kind !== 'heart').length >= 2"],
        ['host', 'boon', 'g.director.left > 120', 'g.pact.kept === 4'],
        ['brutes', 'boon', "g.enemies.filter((e) => e.type === 'brute').length === 3", 'g.pact.kept === 5'],
        ['marks', 'boon', 'g.markChance >= 0.5', 'g.pact.kept === 6'],
      ].flatMap(([id, wage, last, lohn]) => [
        ['eval', welle(5, true)], ['eval', `(g) => { g.perks.vamp = 0; g.hp = 5e5; if (g.rules) g.rules.souls.now = 0; else g.souls = 0; g.boss = null; g.cleared = 0; g.pickups.length = 0; g.pact.deal = { id: '${id}', wage: '${wage}' }; return 0; }`],
        ['update', 1, 1], ['eval', gilt(`g.wave === 5 && (${last})`)],
        ['eval', raeume("g.director.phase === 'rest'")], ['eval', gilt(`g.pact.deal === null && g.toll === g.diff.hurt && g.markChance === 0 && (${lohn})`)],
        ['eval', weg], ['update', 120, 30],
        ['eval', gilt(wage === 'boon' ? "g.choice && g.choiceWhy === 'pact'" : '!g.choice')], ['eval', '(g) => { if (g.choice) g.takePerk(g.choice[0]); g.perks.skin = 0; return 0; }'],
      ]),
      // nach einem schweren Pakt gibt es drei Wellen lang nur leichte
      // (ab der letzten Welle ist der Lohn eines schweren kein Segen mehr, sondern Punkte)
      ['eval', gilt("(() => { const hart = (w) => { g.wave = w - 1; g.pact.propose(); const o = g.pact.offer; g.pact.offer = null; return o.some((d) => d.wage === 'boon' || d.wage === 'riches'); }; return !hart(6) && !hart(8) && hart(9); })()")],
    ],
  },
  {
    name: 'regie: Rufserie',
    url: '?arena=gruft&waffen=alt',
    watch: [...W, 'rules.streak|director.streak', 'greed'],
    steps: [
      START, ['eval', zaeh],
      ...[1, 2, 3].flatMap((n) => [
        ['eval', `(g) => { g.enemies.length = 0; g.wave = 1; g.director.phase = 'rest'; g.director.restT = 20; g.pact.sign(null); return 0; }`],
        ['eval', gilt(`(g.rules ?? g.director).streak === ${n} && Math.abs((g.rules ? g.rules.bonus : g.director.streakBonus) - ${n} * 0.05) < 1e-9`)], ['eval', bis('g.wave === 2', 200)], ['eval', gilt(`(g.rules ?? g.director).streak === ${n}`)],
      ]),
      // die Pause läuft ab: die Serie ist vorbei
      ['eval', welle(2, true)], ['update', 2, 1], ['eval', gilt("(g.rules ?? g.director).streak === 0 && (g.notes?.last ?? g.popup) === 'RUFSERIE VORBEI'")],
      ['eval', "(g) => { (g.rules ?? g.director).streak = 40; return 0; }"], ['eval', gilt('(g.rules ? g.rules.bonus : g.director.streakBonus) === 0.5')],
    ],
  },
  {
    // härtere Arenen: Schaden, Tempo und Arten – die Wellen selbst sind überall gleich
    name: 'regie: Grundschwierigkeit',
    url: '?arena=labor&stufe=templer',
    watch: W,
    steps: [START, ['eval', zaeh], ['eval', gilt("g.diff.hurt > 1.05 && g.diff.speed > 1 && g.diff.early > 0 && g.diff.flow === 1 && g.diff.ramp === 1 && g.diff.name === 'TEMPLER'")], ['eval', welle(5)], ['update', 2, 1], ['eval', gilt('g.director.total === 72')], ['eval', arten(400)]],
  },
  {
    name: 'regie: der Fürst beendet seine Welle',
    url: '?arena=gruft&waffen=alt',
    watch: W,
    steps: [
      START, ['eval', zaeh], ['eval', welle(4)], ['update', 5, 1], ['eval', gilt("!g.boss && g.director.bossIn === 0")],
      ['eval', raeume('g.boss')], ['eval', gilt("g.wave === 4 && g.cleared < 4 && g.director.left === 0")],
      ['update', 300, 30], ['eval', "(g) => { g.damage(g.boss, 1e6, 1, 0, g.boss.x, g.boss.y + 1, g.boss.z, false); return 1; }"],
      ['eval', bis("g.director.phase === 'rest'", 300)], ['eval', gilt("g.cleared === 4 && g.director.restT === 45")],
      // solange die Wahl eines Segens aussteht, läuft die Pause nicht
      ['update', 90, 10], ['eval', "(g) => (g.choice ? (g.takePerk(g.choice[0]), 1) : 0)"], ['eval', weg], ['update', 600, 60], ['eval', gilt('g.wave === 4')],
    ],
  },
  {
    // so viele, wie die Welle hergibt – aber nie mehr zugleich, als die Arena fasst; Rotten eingerechnet
    name: 'regie: die Höchstzahl hält',
    url: '?arena=gruft&waffen=alt&stufe=templer',
    watch: W,
    steps: [START, ['eval', zaeh], ...[9, 14, 22].flatMap((w) => [['eval', welle(w, true)], ['eval', "(g) => { const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; let m = 0; for (let k = 0; k < 3600; k++) { g.update(1 / 60, idle); m = Math.max(m, g.director.heads); if (g.wave !== " + w + ") break; } if (m > Math.ceil(g.director.crowd)) throw new Error('zu viele: ' + m); if (m < 8) throw new Error('zu wenige: ' + m); return [m, g.director.crowd]; }"]])],
  },
  {
    // wer schnell räumt, bekommt mehr: die Welle wächst – aber höchstens um 60 %, und nicht mit wenig Leben
    name: 'regie: der Nachschub hält mit',
    url: '?arena=gruft&waffen=alt&stufe=templer',
    watch: [...W, 'director.total', 'director.growth'],
    steps: [
      START, ['eval', zaeh], ['eval', welle(5, true)], ['update', 2, 1], ['eval', '(g) => (g.merk = g.director.total)'],
      ['eval', raeume("g.director.phase === 'rest'")], ['eval', gilt('g.director.total > g.merk * 1.2 && g.director.total <= g.merk * 1.6 + 1e-6')],
      ['eval', '(g) => { g.choiceT = 0; g.hp = g.maxHp * 0.2; return 0; }'], ['eval', welle(5, true)], ['update', 2, 1], ['eval', '(g) => (g.merk = g.director.total)'],
      ['eval', '(g) => { const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; for (let k = 0; k < 900; k++) { g.hp = g.maxHp * 0.2; g.update(1 / 60, idle); g.enemies.length = 0; } return g.director.left; }'],
      ['eval', gilt('g.director.total === g.merk && g.director.left < g.merk')],
    ],
  },
  {
    // je weitläufiger die Arena, desto mehr zugleich
    name: 'regie: weite Arena',
    url: '?arena=hoelle&stufe=templer',
    watch: [...W, 'director.wide', 'director.crowd'],
    steps: [START, ['eval', zaeh], ['eval', welle(9, true)], ['update', 2, 1], ['eval', gilt('g.director.wide > 0.8 && g.director.crowd > 23 && g.director.crowd <= 25.2 + 1e-6')], ['update', 1200, 60], ['eval', zaehlung]],
  },
  {
    name: 'regie: Rausch hält sich ohne Gegner in Sicht',
    url: '?arena=gruft&waffen=alt&stufe=templer',
    watch: [...W, 'heat', 'level'],
    steps: [
      START, ['eval', ruhe], ['eval', trupp([['brute', 6, 0]])], ['eval', '(g) => ((g.heat = 0.8), (g.merk = g.heat))'], ['update', 120, 20],
      ['eval', gilt('g.heat < g.merk - 0.1')],
      // derselbe Koloss, aber außer Reichweite des Blicks: nichts zu schießen, nichts verloren
      ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; for (let Z = 1.5; Z < A.h; Z++) for (let X = 1.5; X < A.w; X++) if (!A.isSolid(X, Z) && A.reachable(X, Z) && Math.hypot(X - g.x, Z - g.z) > 8 && !A.los(X, Z, g.x, g.z, A.shot)) { e.x = X; e.z = Z; e.y = A.groundAt(X, Z); g.lookT = 0; g.merk = g.heat; return 1; } throw new Error('keine Deckung'); }"],
      ['update', 30, 5], ['eval', gilt('g.enemies.length === 1 && g.heat === g.merk')],
      // Treffer auf den Fürsten heizen, ohne dass er fällt
      ['eval', "(g, h) => { g.heat = 0.5; const e = h.call('brood.spawn|spawn', 'lord', g.x + 3, g.z); e.state = 1; e.hp = e.maxHp = 500; e.ward = 0; g.damage(e, 5, 1, 0, e.x, e.y + 1, e.z, true); return 0; }"],
      ['eval', gilt('Math.abs(g.heat - 0.54) < 1e-9')],
    ],
  },
  {
    name: 'regie: Langfinger und Rotte warten, solange ein Fürst da ist',
    url: '?arena=gruft&waffen=alt',
    watch: W,
    steps: [START, ['eval', zaeh], ['eval', '(g) => (g.wave = 7)'], ['eval', "(g, h) => (h.call('lord.appear|spawnBoss'), !!g.boss)"], ...[0, 1].flatMap((ohne) => [['eval', `(g) => { ${ohne ? 'g.boss = null; g.enemies.length = 0;' : ''} if (typeof g.thief === 'object') g.thief.due = 0.3; else g.thiefIn = 0.3; if (typeof g.squads === 'object') { g.squads.due = 0.3; g.squads.left = 2; } else { g.squadIn = 0.3; g.squadLeft = 2; } return !!g.boss; }`], ['update', 60, 10], ['eval', zaehlung]])],
  },
  { name: 'regie: abgehängt', url: '?arena=klamm', watch: W, steps: [START, ['eval', zaeh], ['eval', '(g) => (g.wave = 6)'], ['update', 400, 50], ['eval', '(g) => { for (const e of g.enemies) e.track = 3; return g.enemies.length; }'], ['update', 60, 5], ['eval', "(g) => { const A = g.arena; let b = null; for (let Z = 1.5; Z < A.h; Z++) for (let X = 1.5; X < A.w; X++) { if (A.isSolid(X, Z) || !A.reachable(X, Z)) continue; const d = Math.hypot(X - g.x, Z - g.z); if (!b || d > b[2]) b = [X, Z, d]; } g.x = b[0]; g.z = b[1]; g.y = A.groundAt(g.x, g.z); g.flowT = 0; return b.map(Math.round); }"], ['update', 900, 45], ['eval', lage()]] },
  { name: 'regie: nur Wichte, dann nur Schwärme', url: '?arena=gruft&waffen=alt', watch: W, steps: [START, ['eval', zaeh], ['eval', `(g) => ((g.wave = 6), (${D}.only = 'imp'))`], ['update', 300, 30], ['eval', `(g) => ((g.enemies.length = 0), (${D}.only = 'bat'))`], ['update', 300, 30], ['eval', zaehlung], ['eval', `(g) => ((g.enemies.length = 0), (${D}.only = 'skull'))`], ['update', 200, 40], ['eval', zaehlung]] },
  { name: 'regie: Druck, Feld, Köpfe', url: '?arena=gruft&waffen=alt', watch: W, steps: [START, ['eval', zaeh], ['eval', '(g) => (g.wave = 4)'], ...[['grunt', 40, 3], ['brute', 12, 30], ['imp', 60, 12], ['skull', 47, 25]].flatMap(([t, n, d]) => [['eval', `(g, h) => { g.enemies.length = 0; for (let i = 0; i < ${n}; i++) { const e = h.call('brood.spawn|spawn', '${t}', g.x, g.z); e.state = 6; e.x = g.x + Math.cos(i) * ${d}; e.z = g.z + Math.sin(i) * ${d}; e.hp = 1e6; } return g.enemies.length; }`], ['update', 40, 2]])] },
];
