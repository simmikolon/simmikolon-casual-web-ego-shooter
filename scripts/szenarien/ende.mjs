// Das Ende einer Arena (rules/rules.ts, mechanics/portal.ts): mit der letzten Welle ist sie bezwungen, die Uhr steht, nichts tut
// mehr weh, am Altar öffnet sich das Tor – und dahinter steht das Ergebnis mit der nächsten Arena. Erst ab dem Stand
// vergleichbar, seit dem es mechanics/portal.ts gibt; davor nur mit --selbst.
import { bis, gilt, halten } from './lib/trupp.mjs';

const watch = ['wave', 'cleared', 'score', 'rules.won', 'rules.clock', 'rules.portal.ready', 'rules.portal.through', 'arena.decks.length', 'y', 'director.phase', 'notes.title.text', 'pickups.length', 'hp'];
const START = ['frames', 20, 20];
const BILD = [['frames', 1, 1], ['shot']];
const tu = (js) => ['eval', `(g, h) => { ${js} return 0; }`];
const ist = (wenn, wert) => ['eval', gilt(wenn, wert)];
const t = (taste, n = 1) => ['taste', taste, n];
const zaeh = tu('g.hp = g.maxHp = 1e6;');
/** Welle n beginnt sofort */
const welle = (n) => tu(`g.wave = ${n - 1}; g.enemies.length = 0; g.director.phase = 'rest'; g.director.restT = 0; g.director.bossIn = 0; g.choiceT = 0;`);
/** Alles, was erscheint, fällt gleich wieder, auch der Fürst – bis die Bedingung gilt (höchstens drei Minuten) */
const raeume = (wenn) => ['eval', `(g) => { const c = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; let k = 0; while (k < 10800 && !(${wenn})) { g.update(1 / 60, c); k++; if (k % 90 === 0) for (const e of [...g.enemies]) if (e.state !== 0 && e.state !== 4) g.damage(e, 1e6, 1, 0, e.x, e.y + 0.5, e.z, false); if (g.choice) g.takePerk(g.choice[0]); } if (!(${wenn})) throw new Error('trat nicht ein: ' + ${JSON.stringify(wenn)}); return k; }`];
/** d Schritte vor den Altar, mit dem Blick zu ihm */
const vor = (d) => tu(`const a = g.altar, A = g.arena; for (let k = 0; k < 64; k++) { const w = Math.PI / 2 + Math.ceil(k / 2) * 0.1 * (k & 1 ? 1 : -1), x = a.x + Math.cos(w) * ${d}, z = a.z + Math.sin(w) * ${d}; if (!A.collides(x, z, 0.3)) { g.place(x, z, w + Math.PI); return 0; } } throw new Error('kein Platz');`);
/** ... drei Schritte neben ihn, die lange Seite entlang */
const seite = tu('g.place(g.altar.x + 3, g.altar.z, Math.PI);');
/** Zeit und Punkte, wie sie nach so einer Partie dastehen */
const stand = (punkte, zeit) => tu(`g.score = ${punkte}; g.time = ${zeit}; g.kills = 612;`);
const menschlich = { url: '?arena=gruft', store: { ankunft: 9 }, watch, fang: true };
/** eine Partie beginnen, ohne dass noch etwas kommt */
const los = [START, t('Enter'), t('Enter'), ['frames', 5, 5], tu('g.director.off = true; g.enemies.length = 0; g.wave = g.cleared = 8;')];
const sieg = tu('g.director.off = false; g.rules.win();');

export default [
  // die letzte Welle samt Fürst: kein Segen, kein Kern, dafür ein Zehntel der Punkte obendrauf
  ...[['gruft', 8], ['krypta', 12]].map(([arena, n]) => ({
    name: `ende: Welle ${n}, ${arena}`,
    url: `?arena=${arena}`,
    watch,
    steps: [
      START, zaeh, ist(`g.rules.waves === ${n}`), welle(n), ['update', 5, 1],
      ist("g.rules.last && !g.rules.won && [g.notes.title.text, g.notes.title.over].includes('LETZTE WELLE')", '[g.notes.title.text, g.notes.title.over]'),
      raeume('g.boss && g.boss.state === 1'), tu('g.owed = 1; g.score = 10000;'), raeume('g.rules.won'),
      ist(`g.cleared === ${n} && g.wave === ${n} && !g.choice && g.choiceT === 0 && g.owed === 0 && !g.pickups.some((p) => p.orbit) && g.score === 11000`, 'g.score'),
      // es kommt keine Welle mehr, und die Uhr steht
      tu('g.merk = g.rules.clock;'), ['update', 3600, 300], ist(`g.wave === ${n} && !g.enemies.length && g.rules.clock === g.merk && g.time > g.merk + 50 && !g.choice`),
    ],
  })),
  // davor ist alles wie immer: nach Welle 8 der längeren Arena gibt es Segen, Kern und Pause
  {
    name: 'ende: der zweite Fürst einer langen Arena',
    url: '?arena=krypta',
    watch,
    steps: [START, zaeh, welle(8), ['update', 5, 1], ist('!g.rules.last'), raeume("g.director.phase === 'rest'"), ist("!g.rules.won && g.director.restT > 40 && g.pickups.some((p) => p.orbit && p.kind === 'core') && Number.isNaN(g.rules.portal.t)")],
  },
  // für die letzte Welle zahlt der Pakt in Punkten
  {
    name: 'ende: der letzte Pakt',
    url: '?arena=gruft&stufe=templer',
    watch,
    steps: [
      START, zaeh, ist("(() => { const lohn = (w) => { g.wave = w - 1; g.pact.propose(); const o = g.pact.offer; g.pact.offer = null; return o.map((d) => d.wage); }; return lohn(8).every((w) => w === 'points' || w === 'riches') && lohn(8).includes('riches') && !lohn(7).some((w) => w === 'points' || w === 'riches'); })()"),
      ...[['haste', 'points', 1.05], ['host', 'riches', 1.15]].map(([id, wage, k]) => ['eval', `(g) => { g.rules.wonAt = -1; g.score = 100000; g.wave = 8; g.pact.deal = { id: '${id}', wage: '${wage}' }; g.rules.win(); const soll = Math.round(100000 * ${k} * 1.1); if (Math.abs(g.score - soll) > 1) throw new Error(g.score + ' statt ' + soll); return g.score; }`]),
    ],
  },
  // bezwungen heißt: nichts tut mehr weh
  {
    name: 'ende: unverwundbar',
    url: '?arena=krypta',
    watch,
    steps: [START, tu('g.wave = 12; g.rules.win(); g.hp = 5; g.lives = 0; g.iframes = 0;'), tu('g.hurt(50, g.x + 1, g.z); g.scorch(); g.toad.corrode(); g.hell.flame(50);'), ist('g.hp === 5 && !g.dead', 'g.hp')],
  },
  // das Tor: der Bogen steigt herauf, das Wurmloch reißt auf, die Stufen kommen – erst dann kann man hinauf. Es holt nur, wer oben
  // vor der Schwelle steht; auf der Stufe wartet man, so lange man will, und von der Seite kommt niemand auf den Altar
  {
    name: 'ende: das Tor',
    url: '?arena=gruft',
    watch,
    steps: [
      START, vor(4), tu('g.director.off = true; g.wave = 8; g.rules.win();'), ['update', 130, 26], ...BILD, ['update', 60, 20], ist('!g.rules.portal.ready && !g.arena.decks.length && g.rules.portal.open > 0'), ...BILD,
      ['update', 70, 14], ist('g.rules.portal.ready && g.arena.decks.length === 3'), ...BILD,
      seite, ['eval', halten(60, 'mz: 1')], ist('!g.rules.done && g.y === 0 && g.x - g.altar.x > 1.2', 'g.x - g.altar.x'), ...BILD,
      vor(3), ['eval', bis('g.y === 0.25', 60, 'mz: 1')], ['update', 240, 40], ist('!g.rules.done && g.y === 0.25 && g.screenFlash === 0', 'g.y'), ...BILD,
      ['eval', bis('g.y === 0.5', 60, 'mz: 1')], ['eval', bis('g.rules.done', 90, 'mz: 1')], ist('g.screenFlash > 0.9 && Math.hypot(g.x - g.altar.x, g.z - g.altar.z) < 0.01'), ...BILD,
    ],
  },
  // wer dort steht, wo die Stufe kommt, wird mit ihr gehoben; wer von der anderen Achse kommt, für den dreht sich das Tor
  {
    name: 'ende: auf der Stufe',
    url: '?arena=klamm',
    watch,
    steps: [START, seite, tu('g.director.off = true; g.wave = 12; g.rules.win(); g.x = g.altar.x + 1.4;'), ['update', 260, 26], ist('g.y === 0.25 && !g.rules.done', 'g.y'), ...BILD, ['eval', bis('g.rules.done', 90, 'mz: 1')]],
  },
  // in jeder Arena ist es zu Fuß zu erreichen: der Bot findet hin
  ...['gruft', 'krypta', 'beinhaus', 'rabenstein', 'hoelle', 'klamm', 'sonnengrab', 'abstieg', 'zwingburg', 'katakomben'].map((a) => ({
    name: `ende: der Weg zum Tor, ${a}`,
    url: `?arena=${a}&bot&sieg`,
    watch,
    steps: [['frames', 900, 60], ['eval', "(g, h) => { if (h.mode() === 'playing' && g.rules.won) throw new Error('nicht angekommen'); return h.mode(); }"]],
  })),
  // hinaus: das Ergebnis, die nächste Arena vorgewählt, Bestwert und Bestzeit gemerkt – und zwar schon vor dem Tor
  {
    name: 'ende: Ergebnis und weiter',
    ...menschlich,
    steps: [
      ...los, stand(40000, 700.9), sieg, ['frames', 2, 1],
      ist("h.stored('abest@pilger') === '44000' && h.stored('atime@pilger') === '700' && h.stored('open.krypta') === '1' && h.mode() === 'playing'", "[h.stored('abest@pilger'), h.stored('atime@pilger')]"),
      ['frames', 270, 90], vor(3), ['eval', bis('g.rules.done', 120, 'mz: 1')], ['frames', 3, 1], ist("h.mode() === 'dead' && h.stored('wahl') === '1'"), ['frames', 90, 30], ['shot'],
      // die Marke auf die Arena, eine zurück und wieder vor
      t('KeyS'), t('KeyA'), ist("h.stored('wahl') === '0' && h.reads('DER KLOSTERHOF')", "h.stored('wahl')"), ...BILD, t('KeyD'), ist("h.stored('wahl') === '1'"), t('KeyR'), ist("h.mode() === 'playing' && g.arena.def.id === 'krypta' && g.wave === 0 && !g.rules.won && g.perkList.length === 0"),
    ],
  },
  // die Bestzeit ist die kürzeste; langsamer, aber mit mehr Punkten zählt nur der Bestwert – und die alten Werte bleiben liegen
  {
    name: 'ende: langsamer, aber besser',
    ...menschlich,
    store: { ankunft: 9, 'abest@pilger': 30000, 'atime@pilger': 600, 'wbest@pilger': 999999, 'wtime@pilger': 1500, 'open.krypta': 1 },
    steps: [START, ...BILD, ...los.slice(1), stand(40000, 700), sieg, ['frames', 2, 1], ist("h.stored('abest@pilger') === '44000' && h.stored('atime@pilger') === '600' && h.stored('wbest@pilger') === '999999' && h.stored('wtime@pilger') === '1500'"), t('KeyP'), t('KeyQ'), ist("h.mode() === 'title'"), ...BILD],
  },
  // wer stirbt, hat keine Bestzeit
  {
    name: 'ende: gestorben zählt nicht als Sieg',
    ...menschlich,
    steps: [...los, stand(1000, 300), tu('g.lives = 0; g.die();'), ['frames', 75, 25], ist("h.mode() === 'dead' && h.stored('abest@pilger') === '1000' && h.stored('atime@pilger') === null"), ...BILD],
  },
];
