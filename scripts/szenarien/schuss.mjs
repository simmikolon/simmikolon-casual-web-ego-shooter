// MG und Uzis: Feuer auf jeder Rausch-Stufe, Wechsel der Waffe, ein langes Bild; die Kugel gegen das vorderste
// und das dahinter (glühende Läufe), gegen Klageschrei, Versuchstank, Schild, Blutschwinge, sich auflösenden
// Schemen, Gebein und über Geländekanten; Auto-Feuer (inSights): Ziel, Mauer, zu weit, Reichweite von Kern und
// Sonderwaffe, verborgener Alb, Schrei, Blutschwinge, tot.
import { bis, gilt, halten, lage, ruhe, schrei, SCHREIE, trupp, zumTank, zurMauer } from './lib/trupp.mjs';

const W = ['gun.cool|fireCool', 'gun.muzzle|muzzle', 'gun.flashIdx|flashIdx', 'gun.kicks.0|kicks.0', 'gun.kicks.1|kicks.1', 'gun.side|side', 'gun.twin|twin', 'gun.autoLock|autoLock', 'heat', 'level', 'hp', 'shake', 'tracers.length', 'shots.wailsShot|wailsShot', 'gun.rate|fireRate'];
const START = ['frames', 20, 20];
const BILD = [['frames', 1, 1], ['shot']];
const still = "e.def = { ...e.def, speed: 0 };";
const url = '?arena=gruft&waffen=alt&bot';
const rausch = (lv) => ['eval', `(g, h) => { g.heat = ${[0, 0, 0.13, 0.3, 0.5, 0.7, 1][lv]}; g.level = ${lv}; return h.get('gun.rate|fireRate'); }`];
const SICHT = "h.call('gun.inSights|inSights')";
const WAILS = "h.get('shots.wailsShot|wailsShot')";
const auto = (n) => ['eval', halten(n, 'auto: true')];
const weg = ['eval', '(g) => ((g.enemies.length = 0), ((g.shots.list ?? g.shots).length = 0), 0)'];

export default [
  {
    name: 'schuss: jede Stufe, MG und Uzis',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['grunt', 4], ['grunt', 5.5], ['brute', 7], ['grunt', 5, 0.4]].map(([t, d, a = 0]) => [t, d, a, still]))],
      ...[1, 2, 3, 4, 5, 6].flatMap((lv) => [rausch(lv), ...Array.from({ length: 5 }, () => ['eval', halten(5)]), ...BILD, ['update', 10, 5]]),
      // glühende Läufe durchschlagen das vorderste: zwei genau hintereinander (der Bot hat sich für die Bilder gedreht)
      ['eval', "(g, h) => { [4, 5.5].forEach((d, i) => { const e = g.enemies[i]; e.hp = 500; e.kx = e.kz = 0; e.x = g.x + Math.cos(g.yaw) * d; e.z = g.z + Math.sin(g.yaw) * d; }); return h.get('gun.hot|hot'); }"],
      ['eval', halten(12)],
      ['eval', gilt('g.enemies[0].hp < 500 && g.enemies[1].hp < 500', 'g.enemies.map((e) => e.hp)')],
      ['eval', "(g) => (g.takePerk('heavy'), 0)"],
      ['eval', halten(20)],
      // ein sehr langes Bild: höchstens ein paar Schüsse, der Rückstand verfällt
      ['eval', '(g) => { const c = { mx: 0, mz: 0, turn: 0, fire: true, alt: false, dash: false }; g.update(0.3, c); g.update(0.3, c); g.update(0.01, c); return g.tracers.length; }'],
      ['update', 120, 20],
      ['eval', lage()],
    ],
  },
  {
    name: 'schuss: Klageschrei fängt die Kugel, glühende Läufe gehen durch',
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
      ['eval', bis(WAILS + ' === 3', 120, 'fire: true')],
      rausch(6),
      ['eval', `(g) => { ${schrei(3)} return ${SCHREIE}; }`],
      ['eval', bis(WAILS + ' === 4', 60, 'fire: true')],
      ['eval', gilt('g.enemies[0].hp < 500', 'g.enemies[0].hp')],
      ['update', 40, 10],
    ],
  },
  {
    name: 'schuss: Versuchstank, Schild, Mauer aus der Nähe',
    url: '?arena=labor&bot',
    watch: [...W, 'lab.tankBursts|tankBursts'],
    steps: [
      START,
      ['eval', ruhe],
      ['eval', zumTank(4)],
      // hinter dem Tank steht einer: das Glas fängt ab
      ['eval', "(g, h) => { const e = h.call('brood.spawn|spawn', 'grunt', g.x + Math.cos(g.yaw) * 5, g.z + Math.sin(g.yaw) * 5); e.state = 1; e.def = { ...e.def, speed: 0 }; return e.hp; }"],
      ['eval', bis('g.lab.tanks.some((t) => t.hp < 4)', 60, 'fire: true')],
      ...BILD,
      ['eval', bis("h.get('lab.tankBursts|tankBursts') > 0", 200, 'fire: true')],
      weg,
      ['eval', trupp([['grunt', 2.5, 0, still + ' e.ward = 2;']])],
      ['eval', bis('g.enemies[0].ward === 0', 90, 'fire: true')],
      ['eval', bis('g.enemies[0].hp < 500', 60, 'fire: true')],
      weg,
      ['eval', zurMauer(0.32, 0)],
      ['eval', halten(30)],
      ...BILD,
      ['update', 30, 10],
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
    url: '?arena=totenuhr&waffen=alt&bot',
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
      // zu weit für die gewählte Reichweite
      ['eval', gilt("!h.call('gun.inSights|inSights', 3) && h.call('gun.inSights|inSights', 9)")],
      // hinter einer Mauer
      ['eval', zurMauer(2, 0)],
      ['eval', '(g) => { const e = g.enemies[0]; e.x = g.x + Math.cos(g.yaw) * 3.2; e.z = g.z + Math.sin(g.yaw) * 3.2; return g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot); }'],
      ['eval', gilt(`!${SICHT}`)],
      // der Splitter-Kern reicht 7,5 Schritt weit
      ['eval', '(g) => { g.enemies.length = 0; const s = g.arena.def.start; g.place(s.x, s.z, s.yaw); return 0; }'],
      ['eval', trupp([['grunt', 9, 0, still]])],
      ['eval', gilt(SICHT)],
      ['eval', "(g) => (g.giveCore('split'), 0)"],
      ['eval', gilt(`!${SICHT}`)],
      ['eval', '(g) => ((g.core = null), 0)'],
      // die Flinte ebenso weit wie ihr Schrot, die Säge nur bis vor die Füße
      ...['shotgun', 'chainsaw', 'launcher', 'plasma', 'rocket'].flatMap((k) => [['eval', `(g, h) => { h.call('arms.take|takeArm', '${k}'); const e = g.enemies[0]; const out = []; const x = e.x, z = e.z; for (const d of [1.5, 2.6, 5, 8.5, 9.4, 13]) { e.x = g.x + Math.cos(g.yaw) * d; e.z = g.z + Math.sin(g.yaw) * d; out.push(h.call('gun.inSights|inSights')); } e.x = x; e.z = z; return out; }`], auto(12)]),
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
    url: '?arena=gruft&waffen=alt&visier=1',
    store: { auto: 1 },
    watch: W,
    steps: [
      START,
      // (ohne AudioContext: die Musik läuft nach der echten Uhr)
      ['eval', "() => { window.AudioContext = undefined; dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter' })); return 0; }"],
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
