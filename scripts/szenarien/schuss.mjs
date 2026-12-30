// Der Schuss des Relikts, unabhängig vom Kern: gegen Klageschrei, Blutschwinge, sich auflösenden Schemen, Gebein und über
// Geländekanten; Auto-Feuer (inSights): Ziel, Mauer, zu weit, verborgener Alb, Schrei, Blutschwinge, tot.
import { bis, gilt, halten, lage, ruhe, schrei, SCHREIE, trupp, zurMauer } from './lib/trupp.mjs';

const W = ['rules.relic.stufe', 'rules.relic.log.shots', 'gun.muzzle', 'gun.autoLock', 'heat', 'level', 'hp', 'tracers.length', 'shots.wailsShot'];
const START = ['frames', 20, 20];
const BILD = [['frames', 1, 1], ['shot']];
const still = "e.def = { ...e.def, speed: 0 };";
const url = '?arena=gruft&bot';
const rausch = (lv) => ['eval', `(g, h) => { g.heat = ${{ 2: 0.13, 4: 0.5, 6: 1 }[lv]}; g.level = ${lv}; return h.get('gun.rate|fireRate'); }`];
const SICHT = "h.call('gun.inSights|inSights')";
const WAILS = "h.get('shots.wailsShot|wailsShot')";
const auto = (n) => ['eval', halten(n, 'auto: true')];
const weg = ['eval', '(g) => ((g.enemies.length = 0), ((g.shots.list ?? g.shots).length = 0), 0)'];

export default [
  {
    name: 'schuss: Klageschrei fängt den Schuss',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['grunt', 6, 0, still]])],
      ['eval', `(g) => { ${schrei(3)} ${schrei(2)} ${schrei(4)} return ${SCHREIE}; }`],
      ['eval', bis(WAILS + ' === 1', 60, 'fire: true')],
      ['eval', gilt('g.enemies[0].hp === 500', SCHREIE)],
      ...BILD,
      ['eval', bis(WAILS + ' === 3', 300, 'fire: true')],
      ['eval', bis('g.enemies[0].hp < 500', 300, 'fire: true')],
      ['update', 40, 10],
    ],
  },
  {
    name: 'schuss: Blutschwinge, sich auflösender Schemen, Gebein, noch im Boden',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['bat', 5, 0, 'e.y = 0.6; e.vx = e.vz = 0;'], ['grunt', 7, 0.01, still]])],
      ['eval', bis("g.enemies[0].hp < 500", 200, 'fire: true')],
      ...Array.from({ length: 6 }, () => ['eval', halten(10)]),
      ['eval', lage()],
      weg,
      // durch einen, der sich eben auflöst, durch frisches Gebein und durch einen, der noch im Boden steckt, geht die Kugel hindurch
      ['eval', trupp([['wraith', 3, 0, 'e.state = 6; e.t = 0.35;'], ['revenant', 4, 0, 'e.state = 7; e.t = 0;'], ['grunt', 5, 0, 'e.state = 0; e.t = 0;'], ['grunt', 6, 0, still]])],
      ['eval', "(g, h) => [g.enemies.map((e) => h.call('rayHit', e, Math.cos(g.yaw), Math.sin(g.yaw), 40) >= 0), g.enemies.map((e) => g.solidFoe(e))]"],
      ...Array.from({ length: 8 }, () => ['eval', halten(6)]),
      ['eval', lage()],
    ],
  },
  {
    name: 'schuss: über Stufen und Kanten',
    url: '?arena=klamm&bot',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['grunt', 6, 0, still], ['grunt', 8, 1, still], ['bat', 6, 2], ['spitter', 10, 3, still], ['brute', 12, 4, still], ['grunt', 9, 5, still]], { sicht: false })],
      rausch(6),
      ...Array.from({ length: 12 }, () => ['eval', halten(18, 'fire: true, turn: 0.03')]),
      ['eval', lage()],
      ...BILD,
    ],
  },
  {
    name: 'schuss: Auto-Feuer, Ziel, Mauer, Entfernung',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      auto(3),
      ['eval', gilt(`!g.gun?.autoLock && !g.autoLock && !${SICHT}`)],
      ['eval', trupp([['grunt', 5, 0, still]])],
      auto(1),
      ['eval', gilt(`(g.gun?.autoLock ?? g.autoLock) && ${SICHT} && g.tracers.length > 0`)],
      ...Array.from({ length: 4 }, () => auto(10)),
      ['eval', gilt('g.enemies[0].hp < 500')],
      // neben dem Fadenkreuz: kein Schuss
      ['eval', '(g) => ((g.yaw += 0.5), 0)'],
      auto(20),
      ['eval', gilt(`!${SICHT}`)],
      ['eval', '(g) => ((g.yaw -= 0.5), 0)'],
      // zu weit für den Feuerstoß des Kerns Brand, nicht für die Kugeln von Blei
      ['eval', '(g) => { const e = g.enemies[0]; const d = Math.hypot(e.x - g.x, e.z - g.z); e.x = g.x + ((e.x - g.x) / d) * 9; e.z = g.z + ((e.z - g.z) / d) * 9; g.giveCore("burn"); return 0; }'],
      ['eval', gilt(`!${SICHT}`)],
      ['eval', '(g) => (g.giveCore("lead"), 0)'],
      ['eval', gilt(SICHT)],
      // hinter einer Mauer
      ['eval', zurMauer(2, 0)],
      ['eval', '(g) => { const e = g.enemies[0]; e.x = g.x + Math.cos(g.yaw) * 3.2; e.z = g.z + Math.sin(g.yaw) * 3.2; return g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot); }'],
      ['eval', gilt(`!${SICHT}`)],
      ['update', 60, 20],
    ],
  },
  {
    name: 'schuss: Auto-Feuer, Alb, Schrei, Blutschwinge, tot',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['alb', 6, 0, still + ' e.veil = 1; e.fuse = 0;']])],
      ['eval', gilt(`!${SICHT}`)],
      ['eval', '(g) => { const e = g.enemies[0]; e.x = g.x + Math.cos(g.yaw) * 2; e.z = g.z + Math.sin(g.yaw) * 2; return 0; }'],
      ['eval', gilt(SICHT)],
      auto(20),
      weg,
      ['eval', `(g) => { ${schrei(5)} return ${SCHREIE}; }`],
      ['eval', gilt(SICHT)],
      ['eval', bis(WAILS + ' === 1', 60, 'auto: true')],
      weg,
      ['eval', trupp([['bat', 5, 0, 'e.y = 0.5;']])],
      auto(2),
      ['eval', gilt("h.get('bat.flock|batFlock') > 0", SICHT)],
      ...Array.from({ length: 6 }, () => auto(10)),
      ['eval', '(g) => { g.lives = 0; g.die(); return g.dead; }'],
      ['eval', gilt(`g.dead && !${SICHT}`)],
      auto(10),
    ],
  },
  {
    // ohne Bot, wie im Spiel: die Klammern am Fadenkreuz leuchten, solange eines im Visier steht; dazu der Helm
    name: 'schuss: Auto-Feuer aus den Einstellungen, Anzeige und Helm',
    url: '?arena=gruft&visier=1',
    store: { auto: 1 },
    watch: W,
    steps: [
      START,
      // (ohne AudioContext: die Musik läuft nach der echten Uhr)
      ['eval', "() => { window.AudioContext = undefined; dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter' })); return 0; }"],
      // (erst zu den Arenen, dann in die Partie)
      ['frames', 2, 2],
      ['taste', 'Enter'],
      ['frames', 90, 30],
      ['eval', ruhe],
      ...BILD,
      ['eval', gilt('g.time > 0 && !(g.gun?.autoLock ?? g.autoLock)')],
      ['eval', trupp([['grunt', 5, 0, still]])],
      ['eval', '(g) => { const e = g.enemies[0]; g.yaw = Math.atan2(e.z - g.z, e.x - g.x); return 0; }'],
      ['frames', 30, 10],
      ['eval', gilt('(g.gun?.autoLock ?? g.autoLock) && g.enemies[0].hp < 500')],
      ...BILD,
    ],
  },
];
