// Turmsturm: jede Etage von der ersten Welle bis in den Aufzug – unentdeckt, Alarm, die Pausen, Schlüsselkarte,
// Stromausfall, Lichtschalter, Ventil, Signal und Zug, gesichert, Fahrt, Wahl der Verstärkung, Ankunft eine Etage höher; der Tod; der Sieg.
import { gilt } from './lib/trupp.mjs';

/** der Turm der Partie – vor der Trennung der Regeln hing er am Spiel selbst */
const T = '(g.tower ?? g.rules.way)';
const W = ['wave', 'cleared', 'director.phase', 'director.left', 'director.total', 'director.restT', 'rules.way.wave|tower.wave', 'rules.way.kills|tower.kills', 'rules.way.stage|tower.stage', 'rules.way.outage|tower.outage', 'dark', 'popup', 'banner', 'bannerSub', 'enemies.length', 'pickups.length'];
const idle = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const fest = '(g) => ((g.hp = g.maxHp = 1e6), 1)';
/** Zeit läuft, und wer kommt, fällt bald wieder – bis die Bedingung gilt (höchstens vier Minuten) */
const laeuft = (wenn, vorher = '') => `(g) => { let k = 0; ${vorher} while (k < 14400 && !(${wenn})) { g.update(1 / 60, ${idle}); k++; if (k % 90 === 0) for (const e of [...g.enemies]) if (e.state !== 0 && e.state !== 4) g.damage(e, 1e6, 1, 0, e.x, e.y + 0.5, e.z, false); } if (!(${wenn})) throw new Error('trat nicht ein: ' + ${JSON.stringify(wenn)}); return k; }`;
/** dorthin, wo es weitergeht (Karte, Tür, Sicherungskasten, Lichtschalter, Ventil, Hebel, Zug) – und dort bleiben, bis es woanders weitergeht */
const weiter = laeuft('(q === null || g.director.phase !== "rest" || p !== q)', `const at = () => { const p = ${T}.goal; return p ? p.x + ' ' + p.z : null; }; const q = at(); let p = q; if (q !== null) { const z = ${T}.goal; g.place(z.x, z.z, g.yaw); const u = g.update; g.update = (...a) => { u.apply(g, a); p = at(); if (p !== q) delete g.update; }; }`);

/** n: Etage, wellen: so viele hat sie */
const etage = (n, wellen, danach) => ({
  name: `turm: Etage ${n}`,
  url: `?etage=${n}`,
  watch: W,
  steps: [
    ['frames', 10, 5], ['taste', 'Enter', 1], ['frames', 40, 20], ['eval', gilt(`h.mode() === 'playing' && ${T}.floor.no === ${n}`)], ['eval', fest],
    ...[...Array(wellen)].flatMap((_, i) => [
      ['frames', 20, 10],
      ['eval', laeuft(`g.director.phase === 'rest' && g.cleared > 0 && ${T}.wave === ${i}`)], ['frames', 30, 10],
      ...(i < wellen - 1
        ? [...[0, 1, 2, 3].flatMap(() => [['eval', weiter], ['frames', 12, 6]]), ['eval', laeuft(`${T}.wave === ${i + 1}`)]]
        : []),
    ]),
    // (im Zug der dritten Etage: erst muss er halten)
    ['eval', laeuft(`${T}.secured`)], ['eval', gilt(`${T}.secured`)], ['shot'],
    // in den Aufzug
    ['eval', `(g) => { const e = ${T}.floor.exit; g.place(e.x, e.z, g.yaw); return 1; }`],
    ...danach,
  ],
});
const fahrt = (n) => [
  ['eval', laeuft('g.choice')], ['frames', 50, 10], ['eval', gilt("h.mode() === 'choice' && g.choiceWhy === 'lift'")], ['shot'],
  ['taste', 'Enter', 1], ['frames', 240, 40], ['eval', gilt(`h.mode() === 'playing' && ${T}.floor.no === ${n + 1} && g.perkList.length === 1`)], ['shot'],
];

export default [
  etage(0, 3, fahrt(0)),
  etage(1, 3, fahrt(1)),
  etage(2, 3, fahrt(2)),
  etage(3, 3, fahrt(3)),
  etage(4, 1, fahrt(4)),
  etage(5, 2, fahrt(5)),
  etage(6, 3, fahrt(6)),
  etage(7, 4, [['frames', 420, 60], ['eval', gilt("h.mode() === 'dead' && !g.dead && h.reads('GESCHAFFT!')")], ['shot']]),
  // das Neonviertel steht für sich: Mira befreien, mit ihr zum Kai, ins Boot – und unterwegs geht die Krake aus
  etage(8, 4, [['frames', 660, 60], ['eval', gilt("h.mode() === 'dead' && !g.dead && h.reads('GESCHAFFT!') && h.reads('MIRA IST IN SICHERHEIT')")], ['shot']]),
  {
    name: 'turm: entdeckt, gefallen',
    url: '?etage=5',
    watch: W,
    steps: [
      ['frames', 10, 5], ['taste', 'Enter', 1], ['frames', 60, 20],
      ['eval', `(g) => { ${T}.raise(); g.hp = 40; return 1; }`], ['frames', 600, 50],
      ['eval', '(g, h) => { if (!g.dead) h.call("hurt", 1e6, null); return g.dead; }'], ['frames', 200, 40], ['shot'],
      ['taste', 'KeyR', 1], ['frames', 30, 10],
    ],
  },
  // gespielt vom Bot: wie er den Weg findet, Türen, Deckung, Rufe
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ name: `turm: der Bot, Etage ${n}`, url: `?etage=${n}&bot`, watch: W, steps: [['frames', 1500, 100], ['eval', '(g) => g.enemies.map((e) => [e.type, e.state, e.post ? 1 : 0, Math.round(e.x * 100), Math.round(e.z * 100)])']] })),
];
