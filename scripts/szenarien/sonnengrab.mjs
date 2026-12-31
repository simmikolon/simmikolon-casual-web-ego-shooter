// Das Sonnengrab: der Sturz in die Leere (Spieler und Brut), die Wurfkreise und der Sog – im Freien, hinter einer Mauer, unter einem Dach
// und am Rand, wo er einen höchstens einmal hinabreißt. Dazu die Wege der Brut über Brücken und Kreise, der Ruf des Sonnenfressers und das
// Bild im Sog, im Flug und im Fallen.
import { gilt, halten, lage, ruhe } from './lib/trupp.mjs';

const W = ['leere.deep', 'leere.falls', 'leere.lost', 'wurf.thrown', 'wurf.brood', 'sog.dueIn', 'sog.left', 'sog.k', 'sog.count', 'hp', 'x', 'y', 'z', 'enemies.length'];
const START = ['frames', 20, 20];
const url = '?arena=sonnengrab';
const BILD = [['frames', 2, 1], ['shot']];
/** Der Spieler steht hier, hält alles aus, und von selbst atmet das Loch nicht */
const hier = (x, z, grad = -90) => `(g) => { g.enemies.length = 0; g.hp = g.maxHp = 1e6; g.place(${x}, ${z}, ${grad} * Math.PI / 180); g.sog.next = 1e9; if (g.arena.collides(g.x, g.z, 0.3) || g.arena.inPit(g.x, g.z)) throw new Error('hier kann keiner stehen'); return 0; }`;
const sog = '(g) => { g.sog.start(0.5, 5); return 0; }';
/** ... und eines aus der Brut dort, wach */
const dort = (art, x, z) => `(g) => { const e = g.brood.spawn('${art}', ${x}, ${z}); e.state = 1; if (g.arena.collides(${x}, ${z}, 0.3) || g.arena.inPit(${x}, ${z})) throw new Error('dort kann keiner stehen'); return 0; }`;
const kommtAn = (art, von, bis, sek, wuerfe) => ({
  name: `sonnengrab: ${art} von ${von.join('/')} nach ${bis.join('/')}`,
  url,
  watch: W,
  steps: [
    START, ['eval', ruhe], ['eval', hier(...bis)], ['eval', dort(art, ...von)],
    ['eval', `(g) => { const e = g.enemies[0], I = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; for (let k = 0; k < ${sek} * 60; k++) { g.update(1 / 60, I); g.sog.next = 1e9; if (Math.hypot(e.x - g.x, e.z - g.z) < 2.6) return k; } throw new Error('kommt nicht an: ' + e.x.toFixed(1) + '/' + e.z.toFixed(1)); }`],
    ['eval', gilt(`g.wurf.brood ${wuerfe}`, 'g.wurf.brood')],
  ],
});

export default [
  {
    name: 'sonnengrab: über den Rand',
    url,
    watch: W,
    steps: [
      START, ['eval', ruhe], ['eval', hier(39.5, 42.5)], ['eval', '(g) => { g.hp = g.maxHp = 100; return 0; }'],
      ['eval', halten(130, 'mz: 1')], ...BILD, ['update', 120, 10], ['eval', gilt('g.leere.falls >= 1 && g.hp < 100 && g.hp > 0 && !g.arena.inPit(g.x, g.z)', 'g.hp')],
    ],
  },
  {
    name: 'sonnengrab: die Brut stürzt',
    url,
    watch: W,
    steps: [
      START, ['eval', ruhe], ['eval', hier(45.5, 44.5)], ['eval', dort('grunt', 39.5, 40.5)], ['eval', dort('brute', 42.5, 40.5)], ['eval', dort('bat', 41.5, 41.5)],
      ['eval', '(g) => { for (const e of g.enemies) { e.daze = 9; e.kz = -30; } return 0; }'], ['update', 180, 10], ...BILD,
      ['eval', gilt("g.leere.lost >= 1 && g.enemies.some((e) => e.type === 'bat')", 'g.leere.lost')], ['eval', lage()],
    ],
  },
  {
    name: 'sonnengrab: jeder Wurfkreis',
    url,
    watch: W,
    steps: [
      START, ['eval', ruhe],
      ['eval', `(g) => {
        const I = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }, out = [];
        for (const k of g.wurf.list) {
          g.hp = g.maxHp = 1e6; g.sog.next = 1e9; g.wurf.flight = null;
          g.place(k.x, k.z, 0); g.wurf.inside = -1;
          let n = 0;
          do { g.update(1 / 60, I); n++; } while (g.wurf.flight && n < 300);
          if (Math.hypot(g.x - k.tx, g.z - k.tz) > 0.6 || g.arena.inPit(g.x, g.z) || g.arena.collides(g.x, g.z, 0.3)) throw new Error('falsch gelandet: ' + k.x + '/' + k.z);
          for (let i = 0; i < 40; i++) g.update(1 / 60, I);
          if (g.wurf.flight || g.leere.falls) throw new Error('kein fester Stand: ' + k.tx + '/' + k.tz);
          out.push(n);
        }
        return out;
      }`],
      ['eval', gilt('g.wurf.thrown === g.wurf.list.length && g.wurf.thrown === 16', 'g.wurf.thrown')],
      ['eval', '(g) => { const k = g.wurf.list[0]; g.place(k.x, k.z, Math.atan2(k.tz - k.z, k.tx - k.x)); g.wurf.inside = -1; return 0; }'], ['update', 40, 10], ...BILD,
    ],
  },
  { name: 'sonnengrab: Sog im Freien', url, watch: W, steps: [START, ['eval', ruhe], ['eval', hier(50.5, 62.5)], ['eval', dort('grunt', 54.5, 63.5)], ['eval', dort('bat', 46.5, 63.5)], ['eval', sog], ['update', 60, 10], ...BILD, ['update', 330, 30], ['eval', gilt('g.z < 56 && g.leere.falls === 0', 'g.z')]] },
  { name: 'sonnengrab: Sog hinter der Mauer', url, watch: W, steps: [START, ['eval', ruhe], ['eval', hier(45.5, 39.5)], ['eval', sog], ['update', 390, 30], ['eval', gilt('Math.abs(g.z - 39.5) < 0.05', 'g.z')]] },
  { name: 'sonnengrab: Sog unter dem Dach', url, watch: W, steps: [START, ['eval', ruhe], ['eval', hier(50.5, 20.5)], ['eval', sog], ['update', 390, 30], ['eval', gilt('g.arena.ceil[20 * g.arena.w + 50] > 0 && Math.abs(g.z - 20.5) < 0.05', 'g.z')]] },
  { name: 'sonnengrab: Sog am Rand', url, watch: W, steps: [START, ['eval', ruhe], ['eval', hier(60.5, 40.5)], ['eval', sog], ['update', 420, 30], ['eval', gilt('g.leere.falls === 1 && !g.arena.inPit(g.x, g.z)', 'g.z')]] },
  kommtAn('brute', [50.5, 60.5], [50, 90], 30, '=== 0'),
  kommtAn('brute', [80.5, 52.5], [50, 60], 35, '=== 0'),
  kommtAn('grunt', [80.5, 52.5], [14, 57], 45, '>= 1'),
  { name: 'sonnengrab: der Fürst ruft', url: `${url}&bot&boss&t=5&sog&mut=dark`, watch: W, steps: [['frames', 300, 30], ['shot'], ['frames', 300, 30], ['shot']] },
];
