// Entladung: ohne Kern und mit jedem Kern (Kern-Entladung), mit Nachhall und Frosthauch, abgelehnt (noch nicht
// bereit, zu wenig Rausch, schon tot); die Schockwelle gegen Galle und Speichel im Flug, Häscher im Satz,
// Versuchstanks und den Fürsten; dieselbe Welle aus Vergeltung, Phönix und Lebenslicht. Jeder Fall prüft
// selbst, ob geschah, was er zeigen soll (gilt).
import { bis, gilt, halten, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['discharge.count|discharges', 'discharge.novas|novas', 'discharge.cool|dischargeCool', 'discharge.tipT|tipT', 'heat', 'level', 'hp', 'iframes', 'notes.last|popup', 'wisps.list.length|wisps.length', 'blades.list.length|blades.length', 'vortices.list.length|vortices.length', 'cores.fuses.length|fuses.length', 'cores.shatters.length|shatters.length'];
const url = '?arena=gruft&waffen=alt&bot';
const START = ['frames', 20, 20];
/** voller Rausch (lv = Stufe) und die Entladung ist bereit */
const voll = (lv = 6) => `(g) => { g.heat = ${[0, 0, 0.13, 0.3, 0.5, 0.7, 1][lv]}; g.level = ${lv}; const d = g.discharge; if (typeof d === 'object') d.cool = 0; else g.dischargeCool = 0; return g.level; }`;
const N = "h.get('discharge.count|discharges')";
/** sechs Ziele in der Welle, dahinter zwei Grüppchen */
const RUND = trupp([['grunt', 2], ['brute', 3, 1], ['imp', 4, 2], ['grunt', 5, 3], ['spitter', 4, 4], ['skull', 3, 5], ['grunt', 8, 0.4], ['brute', 8, 0.7], ['grunt', 9.5, 0.5], ['spitter', 9.5, 0.8], ['grunt', 8, 3], ['grunt', 8.5, 3.3], ['grunt', 9.5, 3.1]].map(([t, d, a]) => [t, d, a, `e.def = { ...e.def, speed: 0 }; if (i % 3 === 0) e.hp = 4;`]));
/** was jenseits der Welle steht, hat etwas abbekommen */
const FERN = (was) => `g.enemies.filter((e) => Math.hypot(e.x - g.x, e.z - g.z) > 7.3 && (${was})).length`;

const kern = (k, pruef, wert) => ({
  name: 'entladung: Kern ' + k,
  url,
  watch: W,
  steps: [
    START,
    ['eval', ruhe],
    ['eval', `(g) => (g.giveCore('${k}'), g.core)`],
    ['eval', RUND],
    ['update', 40, 20],
    ['eval', voll()],
    ['eval', halten(1, 'alt: true')],
    ['eval', gilt(`${N} === 1 && h.get('discharge.novas|novas') === 1 && (${pruef})`, wert)],
    ['frames', 1, 1],
    ['shot'],
    ['update', 90, 5],
    ['eval', lage()],
    ['frames', 1, 1],
    ['shot'],
    ['update', 200, 20],
  ],
});

export default [
  {
    name: 'entladung: ohne Kern, je Stufe, dazwischen abgelehnt',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', RUND],
      // zu wenig Rausch
      ['eval', voll(2)],
      ['eval', halten(1, 'alt: true')],
      ['eval', gilt(`${N} === 0 && h.heard('denied') === 1`)],
      ...[3, 4, 5, 6].flatMap((lv, i) => [
        ['eval', voll(lv)],
        ['eval', halten(1, 'alt: true')],
        ['eval', gilt(`${N} === ${i + 1}`, '[g.level, (g.notes?.last ?? g.popup), g.rings.length]')],
        ['update', 12, 4],
        // gleich noch einmal: noch nicht bereit
        ['eval', '(g) => { g.heat = 1; g.level = 6; return 0; }'],
        ['eval', halten(1, 'alt: true')],
        ['eval', gilt(`${N} === ${i + 1} && h.heard('denied') === ${i + 2}`)],
        ['frames', 1, 1],
        ['shot'],
        ['update', 60, 20],
      ]),
      ['eval', lage()],
    ],
  },
  kern('split', `g.tracers.length >= 26 && ${FERN('e.hp < e.maxHp')} > 0`, 'g.tracers.length'),
  kern('arc', "g.arcs.length >= 4 && g.arcs.some((a) => a.pts.length > 6)", 'g.arcs.map((a) => a.pts.length)'),
  kern('burn', `${FERN('e.burn > 3')} > 0`, FERN('e.burn > 3')),
  kern('frost', `${FERN('e.chill > 2')} > 0`, FERN('e.chill > 2')),
  kern('blast', "h.get('cores.fuses.length|fuses.length') === 11"),
  kern('ghost', "h.get('wisps.list.length|wisps.length') >= 9"),
  kern('saw', "h.get('blades.list.length|blades.length') >= 10"),
  kern('pull', "h.get('vortices.list.length|vortices.length') >= 2"),
  {
    name: 'entladung: Nachhall, Frosthauch, schwere Kugeln',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', "(g) => { for (const p of ['echo', 'chill', 'heavy']) g.takePerk(p); return [...g.perkList]; }"],
      ['eval', RUND],
      ['update', 30, 15],
      ['eval', voll()],
      ['eval', halten(1, 'alt: true')],
      ['eval', gilt(`${N} === 1 && g.heat > 0.4 && g.enemies.some((e) => e.chill > 2.5)`)],
      ['update', 60, 10],
      ['frames', 1, 1],
      ['shot'],
      // mit dem Splitter-Kern: die Splitter treffen schwerer
      ['eval', "(g) => (g.giveCore('split'), g.core)"],
      ['eval', voll()],
      ['eval', halten(1, 'alt: true')],
      ['update', 60, 10],
      ['eval', lage()],
    ],
  },
  {
    name: 'entladung: Galle und Speichel im Flug, Häscher im Satz, Fürst',
    url,
    watch: [...W, 'toad.globs.length|globs.length', 'shots.list.length|shots.length'],
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['toad', 5], ['leaper', 5.5, 1.2], ['grunt', 1.2, 2.4], ['spitter', 5, 3.6]])],
      ['eval', "(g, h) => { h.call('lord.appear|spawnBoss'); const b = g.boss; b.state = 1; b.x = g.x + 3; b.z = g.z; return !!b; }"],
      ['eval', bis("g.enemies.some((e) => e.type === 'leaper' && e.state === 5)")],
      ['eval', "(g, h) => { const e = g.enemies.find((e) => e.type === 'toad'); h.call('toad.lob|lob', e, 5); h.call('toad.lob|lob', e, 5); return h.get('toad.globs.length|globs.length'); }"],
      ['eval', "(g) => { (g.shots.list ?? g.shots).push({ x: g.x + 2, y: g.y + 0.6, z: g.z, vx: -0.1, vy: 0, vz: 0, life: 3, kind: 0, dmg: 5, owner: null }); const [a, b] = g.toad.globs ?? g.globs; a.x = g.x + 3; a.z = g.z + 1; b.x = g.x + 9; return 0; }"],
      ['eval', voll()],
      ['eval', "(g, h) => { h.call('discharge.fire|discharge'); return [(g.toad.globs ?? g.globs).map((s) => s.done), (g.shots.list ?? g.shots).map((s) => s.life)]; }"],
      ['eval', gilt("(g.toad.globs ?? g.globs).filter((s) => s.done).length === 1 && !(g.shots.list ?? g.shots).some((s) => s.life > 0) && g.enemies.every((e) => e.type !== 'leaper' || (e.state === 1 && e.cool > 1))")],
      ['update', 120, 5],
      ['eval', lage()],
    ],
  },
  {
    name: 'entladung: Versuchstanks bersten',
    url: '?arena=labor&bot',
    watch: [...W, 'lab.tankBursts|tankBursts'],
    steps: [
      START,
      ['eval', ruhe],
      ['eval', "(g) => { const t = g.lab.tanks[0]; for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!g.arena.isSolid(t.x + dx, t.z + dz) && !g.arena.isSolid(t.x + dx / 2, t.z + dz / 2)) { g.place(t.x + dx, t.z + dz, Math.atan2(-dz, -dx)); break; } return [g.x, g.z]; }"],
      ['eval', voll()],
      ['eval', halten(1, 'alt: true')],
      ['eval', gilt("h.get('lab.tankBursts|tankBursts') > 0")],
      ['frames', 1, 1],
      ['shot'],
      ['update', 90, 10],
    ],
  },
  {
    name: 'entladung: Vergeltung, Phönix, Lebenslicht, Tod',
    url,
    watch: [...W, 'revives', 'lives', 'dead'],
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['grunt', 2], ['brute', 3, 1], ['spitter', 5, 2], ['grunt', 5, 4]], { hp: 0 })],
      ['eval', "(g) => { for (const p of ['thorn', 'thorn', 'phoenix']) g.takePerk(p); g.lives = 1; g.iframes = 0; return [...g.perkList]; }"],
      ['eval', '(g) => { g.hurt(5, g.x + 1, g.z); return g.rings.length; }'],
      ['eval', gilt('g.rings.length >= 2 && g.revives === 0')],
      ['update', 40, 10],
      ['eval', '(g) => { g.iframes = 0; g.hurt(1e4, g.x + 1, g.z); return [(g.notes?.last ?? g.popup), g.revives]; }'],
      ['eval', gilt('g.revives === 1 && !g.dead')],
      ['frames', 1, 1],
      ['shot'],
      ['update', 40, 10],
      ['eval', '(g) => { g.iframes = 0; g.hurt(1e4, g.x + 1, g.z); return [(g.notes?.last ?? g.popup), g.revives]; }'],
      ['eval', gilt('g.revives === 2 && !g.dead && g.lives === 0')],
      ['update', 40, 10],
      ['eval', '(g) => { g.iframes = 0; g.hurt(1e4, g.x + 1, g.z); return g.dead; }'],
      // tot: die Entladung zündet nicht mehr
      ['eval', voll()],
      ['eval', `(g, h) => { h.call('discharge.fire|discharge'); if (!g.dead || ${N}) throw new Error('nicht tot oder doch gezündet'); return h.heard('denied'); }`],
      ['update', 60, 20],
    ],
  },
];
