// Der Autopilot (bot.ts): was er in den vier Minuten des Rauchtests nie tut – die Fluchtprobe (?sim&flucht), die
// Schalter seines Könnens (?sim&turn, noise, cores, alt, dash) und seltene Lagen: am Haken, mitten in der Glut ohne
// Ausweg, in einer Laserschranke, beim Sprung in Glut oder Schranke. Jede Eingabe, die er gibt, geht in den Ablauf ein
// (spiel.update, siehe diff-lauf.mjs) – auch in ?sim, vom ersten Schritt an.
import { bis, gilt, LADEN, ruhe, SCHUB, SCHUEBE, sperren, trupp } from './lib/trupp.mjs';

const watch = ['dash.t|dashT', 'dash.cool|dashCool', 'discharge.count', 'flayer.hooks.length', 'arms.kind', 'arms.out'];
const START = ['frames', 20, 20];
const tu = (js) => ['eval', `(g, h) => { ${js} return 0; }`];
/** Partien im Zeitraffer: das Ergebnis steht in der Konsole, der Ablauf zählt jeden Schritt */
const sim = (rest, n = 1) => ({ name: `bot: ?sim=${n}${rest}`, url: `?sim=${n}${rest}`, watch, steps: [['frames', 2, 2]] });
const still = 'e.def = { ...e.def, speed: 0 }; e.cool = 99;';
const eng = (n, d = 1.5) => ['eval', trupp(Array.from({ length: n }, (_, i) => ['grunt', d, (i * 6.283) / n, still]), { hp: 0, sicht: false })];

export default [
  // (zwei Partien: das Fluchtziel der ersten gilt in der zweiten nicht mehr)
  sim('&arena=gruft&flucht=20&simmax=34', 2),
  sim('&arena=krypta&flucht=30&simmax=60&stufe=novize'),
  sim('&arena=stufenstadt&flucht=12&simmax=120&turn=1.2&noise=0.45'),
  sim('&arena=labor&flucht=15&simmax=60'),
  sim('&arena=labor&cores=0&alt=0&dash=0&simmax=100'),
  sim('&arena=hoelle&dash=0&noise=0.3&simmax=100'),
  sim('&arena=beinhaus&stufe=maertyrer&alt=0&turn=6&noise=0&simmax=100'),
  ...['shotgun', 'chainsaw', 'launcher', 'plasma', 'rocket'].map((k) => sim(`&arena=gruft&waffe=${k}&simmax=45`)),
  {
    // am Haken des Schinders: der Sprung reißt die Kette, sobald er wieder bereit ist
    name: 'bot: am Haken',
    url: '?arena=gruft&waffen=alt&bot',
    watch,
    steps: [START, ['eval', ruhe], ['eval', trupp([['flayer', 7, 0, 'e.fuse = 0;']])], tu(sperren('1e9')), ['eval', bis('g.flayer.hooked', 900)], tu(LADEN), ['frames', 3, 1], ['eval', gilt(`${SCHUEBE} > 0`)], ['frames', 60, 20]],
  },
  {
    // aus der Glut hinaus: zum nächsten festen Boden – und wenn ringsum keiner ist, läuft er, wie er wollte
    name: 'bot: in der Glut',
    url: '?arena=krypta&bot',
    watch,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', '(g) => { const A = g.arena; let best = null, bd = -1; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) { let n = 0; for (let k = 0; k < 24; k++) if (A.inLava(x + 0.5 + Math.cos(k * 0.7854) * (0.6 + (k >> 3) * 0.6), z + 0.5 + Math.sin(k * 0.7854) * (0.6 + (k >> 3) * 0.6))) n++; if (A.inLava(x + 0.5, z + 0.5) && n > bd) { bd = n; best = [x + 0.5, z + 0.5]; } } g.hp = g.maxHp = 1e6; g.place(best[0], best[1], 0.3); return [best, bd]; }'],
      ['eval', gilt('g.arena.inLava(g.x, g.z)')],
      ['frames', 90, 15],
      tu('g.arena.inLava = () => true;'), ['frames', 6, 1],
      tu('delete g.arena.inLava;'), ['frames', 30, 15],
    ],
  },
  {
    // im Gedränge am Rand der Glut: erst sucht er eine sichere Richtung, dann entscheidet sich, ob er in sie springt
    name: 'bot: Sprung am Rand der Glut',
    url: '?arena=krypta&bot',
    watch: [...watch, 'dash.count|dashes'],
    steps: [
      START,
      ['eval', ruhe],
      ...Array.from({ length: 12 }, (_, i) => [
        ['eval', `(g) => { const A = g.arena; const rand = []; for (let z = 1.5; z < A.h - 1; z++) for (let x = 1.5; x < A.w - 1; x++) if (!A.collides(x, z, 0.5) && !A.inLava(x, z) && (A.inLava(x + 1, z) || A.inLava(x, z + 1))) rand.push([x, z]); const [x, z] = rand[Math.floor((${i} * rand.length) / 12)]; g.enemies.length = 0; if (typeof g.dash === 'function') g.dashT = 0; else g.dash.t = 0; ${LADEN} g.place(x, z, ${i} * 0.9); return [x, z]; }`],
        eng(4, 1.4),
        ['frames', 2, 1],
      ]).flat(),
      ['eval', gilt(`${SCHUEBE} > 0 && ${SCHUEBE} < 12`, SCHUEBE)],
    ],
  },
  {
    // aus dem Gedränge will er springen, aber nicht in eine Schranke (hier steht überall eine, wo er landen würde)
    name: 'bot: kein Sprung in die Schranke',
    url: '?arena=labor&bot',
    watch,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', gilt('g.lab.lasers.length > 0')],
      tu(`${LADEN} const L = g.lab; const echt = L.laserNear; L.laserNear = function (x, z, r) { return r === 0.65 || echt.call(this, x, z, r); };`),
      eng(4, 1.4),
      ['frames', 3, 1],
      ['eval', gilt(`${SCHUEBE} === 0 || ${SCHUB} <= 0`)],
      tu('delete g.lab.laserNear;'),
      ['frames', 20, 10],
    ],
  },
  {
    // steht er in einer Schranke, die brennt, geht er auf dem kürzesten Weg hinaus
    name: 'bot: aus der Schranke heraus',
    url: '?arena=labor&bot',
    watch,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', bis('g.lab.lasers.some((l) => l.state === 2 && l.t < 5)', 1200)],
      ['eval', '(g) => { const l = g.lab.lasers.find((l) => l.state === 2 && l.t < 5); g.hp = g.maxHp = 1e6; g.place(l.x, l.z, Math.atan2(l.uz, l.ux)); return [l.x, l.z]; }'],
      ['eval', gilt('g.lab.laserNear(g.x, g.z, 0.6)')],
      ['frames', 20, 2],
      ['eval', gilt('!g.lab.laserNear(g.x, g.z, 0.6)')],
      ['frames', 30, 15],
    ],
  },
  {
    // Entladung: fünf ringsum – oder zwei, wenn das Leben knapp ist
    name: 'bot: Entladung, wenn es eng wird',
    url: '?arena=gruft&waffen=alt&bot',
    watch,
    steps: [
      START,
      ['eval', ruhe],
      ...[
        [6, 2.6, 120, 1],
        [2, 1.5, 120, 1],
        [2, 1.5, 40, 2],
      ].flatMap(([n, d, hp, count]) => [tu(`g.addHeat(2); g.discharge.cool = 0; g.hp = ${hp}; ${sperren('9')}`), eng(n, d), ['frames', 2, 1], ['eval', gilt(`g.discharge.count === ${count}`)], ['frames', 10, 5], ['eval', ruhe]]),
    ],
  },
];
