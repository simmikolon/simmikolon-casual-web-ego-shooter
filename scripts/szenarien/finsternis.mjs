// Totenuhr: die Mondfinsternis (sie kündigt sich an, der Kristall zieht um; der Spieler bringt das Licht zurück oder kommt zu
// spät; Welle geschafft, während sie kommt und während sie währt; der Stundenfürst ruft sie; in der Welle kommt sie von selbst)
// und das Beil im Pendelhaus (es trifft den Spieler, die Brut und den Fürsten; im Schub geht man hindurch).
import { bis, gilt, halten, lage, LADEN, ruhe, trupp } from './lib/trupp.mjs';

const E = 'g.watch.eclipse',
  P = 'g.watch.pendulum';
const W = ['hp', 'dead', 'kills', 'score', 'watch.eclipse.phase', 'watch.eclipse.at', 'watch.eclipse.cover', 'watch.eclipse.dueIn', 'watch.eclipse.left', 'watch.eclipse.reached', 'watch.pendulum.hits', 'watch.pendulum.kills', 'enemies.length', 'pickups.length', 'notes.last'];
const START = ['frames', 4, 4];
const BILD = [['frames', 2, 1], ['shot']];
/** (ohne Titelbild davor: so zeigen die Fotos das Spiel) */
const url = '?arena=totenuhr&zoo=leer';
const tu = (js) => ['eval', `(g, h) => { ${js} return 1; }`];
/** der Schatten kommt: nach zwei Sekunden ist es finster, der Kristall liegt dann an diesem Altar */
const schatten = (nr) => tu(`g.hp = g.maxHp = 1e6; ${E}.start(2, ${nr});`);
/** ... und der Spieler steht davor */
const amKristall = tu(`const a = ${E}.altar; g.place(a.x, a.z + 1.6, -Math.PI / 2);`);
/** in die Rinne unter das Beil: dort trifft es den, der stehen bleibt */
const rinne = (z = 34) => tu(`const p = g.arena.def.watch.pendulum; g.place(p.x, ${z}, 0);`);

export default [
  ...[1, 2, 3].map((nr) => ({
    name: `finsternis: das Licht kehrt zurück, Altar ${nr}`,
    url,
    watch: W,
    steps: [
      START, ['eval', ruhe], schatten(nr), ['update', 60, 10], ...BILD, ['eval', bis(`${E}.phase === 2 && ${E}.at === ${nr}`, 120)], ['update', 40, 10], ...BILD,
      amKristall, ['eval', trupp([['grunt', 4], ['grunt', 4, 1], ['brute', 5, 2], ['imp', 4, 3], ['spitter', 6, 4], ['skull', 5, 5], ['grunt', 6, 5.5], ['revenant', 5, 0.5]])],
      ['eval', bis(`${E}.phase === 0`, 30)], ['eval', gilt(`${E}.reached === 1 && g.rules.altar.x === ${E}.altar.x`)], ...BILD, ['update', 90, 10],
      ['eval', gilt('g.enemies.some((e) => e.daze > 0 || e.reel > 0 || e.state === 6 || e.proof > 0)', lage().replace('(g) => ', ''))], ['update', 300, 30], ['eval', lage()],
    ],
  })),
  {
    name: 'finsternis: zu spät',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], schatten(2), ['eval', bis(`${E}.phase === 2`, 150)], ['update', 60, 20], ...BILD, ['eval', bis(`${E}.phase === 0`, 1600)], ['eval', gilt(`${E}.reached === 0 && ${E}.at === 2`)], ['update', 120, 20], ['eval', gilt(`${E}.cover < 0.02`)]],
  },
  {
    name: 'finsternis: die Welle endet, ehe und während es finster ist',
    url,
    watch: W,
    steps: [
      START, ['eval', ruhe], schatten(1), ['update', 60, 10], tu('g.settleArena();'), ['eval', gilt(`${E}.phase === 0 && ${E}.at === 0`)], ['update', 60, 10],
      schatten(1), ['eval', bis(`${E}.phase === 2`, 150)], ['update', 60, 10], tu('g.settleArena();'), ['eval', gilt(`${E}.phase === 0 && ${E}.at === 1 && ${E}.reached === 0`)], ['update', 120, 10],
    ],
  },
  {
    name: 'finsternis: der Stundenfürst ruft sie',
    url,
    watch: [...W, 'boss.act', 'boss.state'],
    steps: [
      START, ['eval', ruhe], tu("g.hp = g.maxHp = 1e6; h.call('lord.appear'); g.boss.hp = g.boss.maxHp = 5000;"), ['eval', bis(`${E}.phase === 1`, 2400)], ['eval', gilt(`${E}.cool > 10 && ${E}.dueIn < 3.7`)], ...BILD,
      ['eval', bis(`${E}.phase === 2`, 300)], ['update', 60, 10], amKristall, ['eval', bis(`${E}.reached === 1`, 30)], ['update', 120, 10], ['eval', gilt('g.boss.hp < 5000', 'Math.round(g.boss.hp)')],
    ],
  },
  { name: 'finsternis: in der Welle kommt sie von selbst', url: '?arena=totenuhr&bot&welle=2', watch: W, steps: [START, tu('g.hp = g.maxHp = 1e6;'), ['eval', bis(`${E}.phase === 1`, 2400)], ['update', 400, 20], ...BILD] },
  {
    name: 'beil: trifft, wer stehen bleibt',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], tu('g.hp = g.maxHp = 200;'), rinne(), ['eval', bis(`${P}.hits > 0`, 300)], ['eval', gilt('g.hp < 200 && !g.dead', 'g.hp')], ['update', 60, 5], ...BILD],
  },
  {
    name: 'beil: im Schub hindurch',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], tu(`g.hp = g.maxHp = 200; const p = g.arena.def.watch.pendulum; g.place(p.x - 1.4, 34, 0); ${LADEN}`), ['eval', bis(`Math.abs(${P}.a) < 0.12`, 300)], ['eval', halten(1, 'mz: 1, dash: true')], ['update', 40, 4], ['eval', gilt('g.hp === 200')]],
  },
  {
    name: 'beil: die Brut und der Fürst',
    url,
    watch: W,
    steps: [
      START, ['eval', ruhe], tu('g.hp = g.maxHp = 1e6; g.place(5, 34, 0);'), ['eval', trupp(['grunt', 'grunt', 'brute', 'revenant', 'imp', 'spitter'].map((t, i) => [t, 3, 0, `const p = g.arena.def.watch.pendulum; e.x = p.x; e.z = 31 + i * 1.2; e.y = A.groundAt(e.x, e.z); e.def = { ...e.def, speed: 0 };`]), { leben: 0, sicht: false })],
      ['eval', bis(`${P}.kills > 2`, 600)], ...BILD, ['update', 120, 10],
      tu("g.enemies.length = 0; const e = h.call('brood.spawn', 'lord', g.arena.def.watch.pendulum.x, 34); e.state = 1; e.hp = e.maxHp = 5000; e.def = { ...e.def, speed: 0 };"), ['eval', bis('g.enemies[0].hp < 5000', 400)], ['eval', gilt('g.enemies[0].hp > 4500', 'Math.round(g.enemies[0].hp)')], ['update', 60, 10],
    ],
  },
];
