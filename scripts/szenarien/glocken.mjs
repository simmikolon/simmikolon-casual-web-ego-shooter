// Der Mahlstrom: ein Schuss auf einen Turm läutet seine Glocke – mit Brut daneben (betäubt, Schild fort), ohne (sie klirrt nur), mit einem Monster
// in der Schusslinie (das fängt ihn ab) und zu früh (sie schweigt noch). Dann der Abt: Sein Ring trifft im Freien, hinter einer Mauer und im Schub
// nicht; wer eine Glocke anschießt, ehe sie schlägt, nimmt sie ihm weg. Dazu die Wege der Brut durch alle Teile der Abtei und das Bild davon.
import { gilt, lage, ruhe } from './lib/trupp.mjs';

const W = ['glocken.tolls', 'glocken.stunned', 'glocken.stolen', 'glocken.peals', 'glocken.hits', 'glocken.waves.length', 'glocken.flash', 'hp', 'x', 'y', 'z', 'enemies.length'];
const START = ['frames', 20, 20];
const url = '?arena=mahlstrom';
const BILD = [['frames', 2, 1], ['shot']];
/** Der Spieler steht hier und hält alles aus */
const hier = (x, z, grad) => `(g) => { g.enemies.length = 0; g.hp = g.maxHp = 1e6; g.place(${x}, ${z}, ${grad} * Math.PI / 180); if (g.arena.collides(g.x, g.z, 0.3)) throw new Error('hier kann keiner stehen'); return 0; }`;
/** ... und eines aus der Brut dort, wach und zäh */
const dort = (art, x, z, mehr = '') => `(g) => { const e = g.brood.spawn('${art}', ${x}, ${z}); e.state = 1; e.hp = e.maxHp = 50; ${mehr} if (g.arena.collides(${x}, ${z}, 0.3)) throw new Error('dort kann keiner stehen'); return 0; }`;
/** Eine Glocke hängt am Turm im Südwesten (21, 40): von hier sieht man ihn genau im Westen */
const SCHUSS = '(g) => { g.glocken.shot(); return 0; }';
// (abgehängte Brut holt die Gruft sonst zurück und schickt sie neu: hier soll sie den ganzen Weg laufen)
const kommtAn = (art, von, bis, sek) => ({
  name: `glocken: ${art} von ${von.join('/')} nach ${bis.join('/')}`,
  url,
  watch: W,
  steps: [
    START, ['eval', ruhe], ['eval', hier(...bis, -90)], ['eval', dort(art, ...von)],
    ['eval', `(g) => { g.brood.recall = () => false; const e = g.enemies[0], I = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; for (let k = 0; k < ${sek} * 60; k++) { g.update(1 / 60, I); if (Math.hypot(e.x - g.x, e.z - g.z) < 2.6) return k; } throw new Error('kommt nicht an: ' + e.x.toFixed(1) + '/' + e.z.toFixed(1)); }`],
  ],
});

export default [
  {
    name: 'glocken: sie schlägt, die Brut steht',
    url,
    watch: W,
    steps: [
      START, ['eval', ruhe], ['eval', hier(29.5, 40, 180)], ['eval', dort('grunt', 24.5, 38)], ['eval', dort('brute', 25.5, 41.5, 'e.ward = 9;')], ['eval', dort('grunt', 38, 28)],
      ['eval', SCHUSS], ['update', 20, 5], ...BILD, ['update', 40, 10],
      ['eval', gilt('g.glocken.tolls === 1 && g.glocken.stunned === 2 && g.enemies[0].daze > 0 && g.enemies[1].daze > 0 && g.enemies[1].ward === 0 && g.enemies[2].daze <= 0', 'g.glocken.stunned')],
      // zu früh: sie schweigt noch
      ['eval', SCHUSS], ['update', 40, 10], ['eval', gilt('g.glocken.tolls === 1', 'g.glocken.tolls')], ['eval', lage()],
    ],
  },
  {
    name: 'glocken: niemand da, sie klirrt nur',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], ['eval', hier(29.5, 40, 180)], ['eval', SCHUSS], ['update', 40, 10], ['eval', gilt('g.glocken.tolls === 0 && g.glocken.bells.every((b) => b.rest === 0)', 'g.glocken.tolls')], ['eval', dort('grunt', 24.5, 40)], ['eval', SCHUSS], ['update', 40, 10], ['eval', gilt('g.glocken.tolls === 0', 'g.glocken.tolls')]],
  },
  {
    name: 'glocken: die Waffe trifft sie von selbst',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], ['eval', hier(29.5, 40, 180)], ['eval', dort('brute', 22.5, 44)], ['eval', '(g) => { for (let k = 0; k < 60; k++) g.update(1 / 60, { mx: 0, mz: 0, turn: 0, fire: true, alt: false, dash: false }); return 0; }'], ['eval', gilt('g.glocken.tolls === 1', 'g.glocken.tolls')]],
  },
  {
    name: 'glocken: der Abt läutet, im Freien trifft es',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], ['eval', hier(30, 38.5, 180)], ['eval', '(g) => { g.glocken.lordCall(); return 0; }'], ['update', 120, 30], ...BILD, ['update', 120, 30], ...BILD, ['update', 300, 30], ['eval', gilt('g.glocken.hits >= 2 && g.hp < 1e6 && g.glocken.waves.length === 0', 'g.glocken.hits')]],
  },
  {
    name: 'glocken: der Abt läutet, hinter der Mauer nicht',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], ['eval', hier(7, 30, 0)], ['eval', '(g) => { g.glocken.lordCall(); return 0; }'], ['update', 540, 60], ['eval', gilt('g.glocken.hits === 0 && g.hp === 1e6 && g.glocken.waves.length === 0', 'g.glocken.hits')]],
  },
  {
    name: 'glocken: dem Abt entrissen',
    url,
    watch: W,
    steps: [START, ['eval', ruhe], ['eval', hier(29.5, 40, 180)], ['eval', dort('grunt', 24.5, 38)], ['eval', '(g) => { g.glocken.lordCall(); return 0; }'], ['update', 60, 30], ['eval', SCHUSS], ['update', 50, 10], ...BILD, ['eval', gilt('g.glocken.stolen === 1 && g.glocken.stunned === 1 && g.glocken.bells.filter((b) => b.armed > 0).length === 3', 'g.glocken.stolen')], ['eval', '(g) => { g.settleArena(); return 0; }'], ['update', 60, 30], ['eval', gilt('g.glocken.hits === 0 && g.glocken.dueIn === 0', 'g.glocken.hits')]],
  },
  kommtAn('brute', [53.5, 36.5], [30, 8], 60),
  kommtAn('grunt', [6.5, 42.5], [48, 6], 60),
  kommtAn('brute', [9.5, 3], [24.5, 53], 70),
  kommtAn('grunt', [30, 53.5], [50.5, 41.5], 50),
  { name: 'glocken: der Abt kämpft, der Bot auch', url: `${url}&bot&boss&t=5&glocken=abt`, watch: W, steps: [['frames', 400, 40], ['shot'], ['frames', 300, 30], ['shot']] },
];
