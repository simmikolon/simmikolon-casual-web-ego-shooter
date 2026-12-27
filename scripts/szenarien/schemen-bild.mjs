// Schemen, gezeichnet (seine Regeln: schemen.mjs): tanzt im Walzer heran, der Leib dreht sich und die Maske bleibt beim Spieler; löst sich in Flicken auf und
// kommt mit einem anderen Gesicht wieder; dicht vor ihm lässt er die Dame stehen. Drei Griffe, immer mit gelüfteter Maske. Bei halbem Leben springt sie;
// geblendet verrutscht sie ihm. Jeder seiner Tode: im Ausholen (die Fäden reißen), im Walzer, dicht davor, beim Auflösen, beim Erscheinen, verbrannt,
// gesprengt, mitten in einer Mauer, erstarrt, über der Glut; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'kills', 'notes.last|popup'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const E = 'g.enemies[0]';
/** einer allein; von selbst greift er nicht zu und löst sich nicht auf (`f` kann es ihm erlauben) */
const einer = (f = '', d = 7, leben = 500) => ['eval', trupp([['wraith', d, 0, 'e.cool = e.fuse = 1e3;' + f]], { leben })];
/** er lüftet die Maske */
const HOLT = '(g) => { const e = g.enemies[0]; e.state = 2; e.t = 0; e.vx = e.vz = 0; return e.state; }';
/** er löst sich auf */
const GEHT = '(g) => { const e = g.enemies[0]; e.state = 1; e.fuse = 0; return e.state; }';
const treff = (dmg, breaker = false) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, x / l, z / l, e.x, e.y + 0.4, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** drei Dutzend nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor, und fiel jeder mit dem Gesicht, das er trug? */
const tode = (f, davor, soll, d = 5) => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set(), masken = new Set();
  for (let i = 0; i < 36; i++) {
    (${trupp([['wraith', d, 0, 'e.cool = e.fuse = 1e3;' + f]], { leben: 0 })})(g, h);
    g.gang.bodies.length = 0;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 25; n++) g.update(1 / 60, idle);
    ${davor}
    const maske = e.fig.turns;
    (${treff(1e6)})(g);
    const b = g.gang.bodies.at(-1);
    if (!b || e.state !== 4) throw new Error('er steht noch: ' + e.state);
    if (b.worn !== e.fig.bare || b.face !== maske) throw new Error('falsch gekleidet: ' + b.move + ' ' + b.worn + ' ' + b.face);
    sah.add(b.move);
    masken.add(b.face);
    for (let n = 0; n < 120; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length} || masken.size < 3) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah] + ' mit ' + masken.size + ' Masken');
  return [...sah].sort();
}`;
/** tanzt n Bilder lang: zeigt er dem Spieler seinen Leib von allen acht Seiten? */
const walzer = (n) => `(g) => {
  const idle = ${IDLE};
  const seiten = new Set();
  let tanz = 0;
  for (let i = 0; i < ${n}; i++) {
    g.update(1 / 60, idle);
    const e = g.enemies[0], f = e.fig;
    // (er kommt nie an)
    if (Math.hypot(e.x - g.x, e.z - g.z) < 4) {
      f.px = e.x += (e.x - g.x) * 0.8;
      f.pz = e.z += (e.z - g.z) * 0.8;
    }
    if (f.gait !== 'gehen') continue;
    tanz++;
    const a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw;
    seiten.add(((Math.round((a / Math.PI) * 4) % 8) + 8) % 8);
  }
  if (seiten.size < 8 || tanz < ${n} * 0.9) throw new Error('Walzer: ' + tanz + ' von ${n}, Seiten ' + [...seiten]);
  return [tanz, seiten.size];
}`;
const BILD = [['frames', 2, 1], ['shot']];
const HUT = "g.gang.bodies.filter((b) => b.move === 'hut').length";
const TOT = (m) => ['eval', gilt(`g.gang.bodies.at(-1).move === '${m}'`)];
/** legt sich, vergeht und ist weg */
const LIEGT = [['update', 30, 10], ...BILD, ['update', 60, 10], ...BILD];
/** so lange, bis er da ist oder weg */
const lauf = (n) => `for (let n = 0; n < ${n}; n++) g.update(1 / 60, idle);`;

export default [
  { name: 'schemen-bild: tanzt heran, von allen Seiten', url, watch: W, steps: [START, RUHE, einer(), ['update', 20, 10], ...[0, 1, 2, 3].flatMap(() => [['update', 24, 8], ...BILD]), ['eval', walzer(1600)], ...BILD, ['eval', lage('wraith')]] },
  { name: 'schemen-bild: drei tanzen nach derselben Musik', url, watch: W, steps: [START, RUHE, ['eval', trupp([['wraith', 6, 0, 'e.cool = e.fuse = 1e3;'], ['wraith', 7, 0.4, 'e.cool = e.fuse = 1e3;'], ['wraith', 7, -0.4, 'e.cool = e.fuse = 1e3;']])], ['update', 40, 10], ['eval', gilt('new Set(g.enemies.map((e) => Math.floor(e.fig.ph * 8))).size === 1')], ...BILD, ['update', 40, 10], ...BILD] },
  {
    name: 'schemen-bild: dicht davor lässt er die Dame stehen, und hängt er fest, wartet er',
    url,
    watch: W,
    steps: [START, RUHE, einer('', 3), ['eval', bis(`${E}.fig.gait === 'rennen'`)], ...BILD, einer('e.def = { ...e.def, speed: 0 };', 5), ['update', 60, 10], ['eval', gilt(`${E}.fig.gait === ''`)], ...[0, 1, 2].flatMap(() => [['update', 50, 25], ...BILD]), einer('e.def = { ...e.def, speed: 0 };', 2, 500), ['update', 60, 10], ...BILD],
  },
  {
    name: 'schemen-bild: löst sich auf und kommt mit einem anderen Gesicht wieder',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer('', 11),
      ['update', 30, 10],
      ...[0, 1, 2].flatMap(() => [
        ['eval', `(g) => (window.vorher = ${E}.fig.turns)`],
        ['eval', GEHT],
        ['eval', bis(`${E}.state === 6`)],
        ...[0, 1].flatMap(() => [['frames', 6, 3], ['shot']]),
        ['eval', bis(`${E}.fig.turns !== window.vorher`)],
        ...[0, 1].flatMap(() => [['frames', 7, 3], ['shot']]),
        ['eval', bis(`${E}.state === 1`)],
        ['eval', `(g) => { const e = ${E}; e.cool = e.fuse = 1e3; e.x += (e.x - g.x) * 0.9; e.z += (e.z - g.z) * 0.9; return 0; }`],
        ['update', 20, 10],
      ]),
    ],
  },
  {
    name: 'schemen-bild: seine drei Griffe',
    url,
    watch: W,
    steps: [START, RUHE, einer('', 2.4), ['update', 20, 10], ...[0, 1, 2].flatMap((n) => [['eval', `(g) => (${E}.fig.blows = ${n + 2})`], ['eval', HOLT], ['update', 9, 3], ...BILD, ['update', 12, 6], ...BILD, ['eval', gilt(`${E}.state === 2 && ${E}.fig.blows % 3 === ${n} && !${E}.fig.bare`)], ['eval', bis(`${E}.state === 3`)], ['frames', 2, 1], ['shot'], ['frames', 6, 3], ['shot'], ['frames', 16, 8], ['shot'], ['eval', bis(`${E}.state === 1`)], ['eval', `(g) => (${E}.cool = 1e3)`]])],
  },
  {
    name: 'schemen-bild: die Maske springt',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer('', 6, 4),
      ['update', 30, 10],
      ['eval', gilt(`!${E}.fig.bare`)],
      ['eval', treff(2)],
      ['update', 3, 1],
      ['eval', gilt(`${E}.fig.bare && ${HUT} === 1 && ${E}.fig.rump >= 0`)],
      ...BILD,
      ...[10, 14, 16].flatMap((n) => [['update', n, 5], ...BILD]),
      ['update', 60, 10],
      ['eval', gilt(`${E}.fig.rump < 0`)],
      ...BILD,
      // ... und nun lüftet er, was davon übrig ist
      ['eval', HOLT],
      ['update', 20, 10],
      ...BILD,
      ['eval', bis(`${E}.state === 3`)],
      ['frames', 3, 1],
      ['shot'],
      ['eval', lage('wraith')],
    ],
  },
  { name: 'schemen-bild: die Maske springt mitten im Ausholen', url, watch: W, steps: [START, RUHE, einer('', 5, 4), ['update', 30, 10], ['eval', HOLT], ['update', 14, 7], ['eval', treff(2)], ['update', 3, 1], ['eval', gilt(`${E}.fig.bare && ${HUT} === 1 && ${E}.fig.rump < 0 && ${E}.state === 2`)], ...BILD, ['eval', bis(`${E}.state === 3`)], ['frames', 3, 1], ['shot']] },
  { name: 'schemen-bild: im Ausholen gefällt, mit ganzer Maske und mit halber', url, watch: W, steps: [START, ...['', 'e.hp = 1;'].flatMap((f) => [['eval', tode(f, `(${HOLT})(g); ${lauf(12)}`, ['todM'])], RUHE, einer(f, 5, 4), ['update', 30, 10], ['eval', HOLT], ['update', 18, 9], ['eval', treff(1e6)], TOT('todM'), ['update', 20, 5], ...BILD, ...LIEGT])] },
  { name: 'schemen-bild: im Walzer gefällt', url, watch: W, steps: [START, ['eval', tode('', '', ['todD', 'todK', 'todR', 'todS'])], ...BILD] },
  { name: 'schemen-bild: dicht vor dem Spieler gefällt', url, watch: W, steps: [START, ['eval', tode('', `if (e.fig.gait !== 'rennen') throw new Error('er tanzt noch');`, ['todK', 'todR', 'todS'], 1.3)], ...BILD] },
  { name: 'schemen-bild: mit halber Maske gefällt', url, watch: W, steps: [START, ['eval', tode('e.hp = 3;', `(${treff(1)})(g); ${lauf(55)}`, ['todD', 'todK', 'todR', 'todS'])], ...BILD] },
  // (ist der letzte der Welle gefallen, geht alles eine Weile langsamer: also so lange, bis es so weit ist)
  { name: 'schemen-bild: beim Auflösen und beim Erscheinen gefällt', url, watch: W, steps: [START, ...['e.fig.was !== 6', 'e.state !== 0 || e.t < 0.1'].flatMap((noch) => [['eval', tode('', `(${GEHT})(g); for (let n = 0; n < 400 && (${noch}); n++) g.update(1 / 60, idle); if (${noch}) throw new Error('er löst sich nicht auf: ' + e.state);`, ['todD'], 9)], ...BILD])] },
  { name: 'schemen-bild: verbrannt', url, watch: W, steps: [START, ['eval', tode('', 'e.burn = 2;', ['todD'])], ...BILD] },
  { name: 'schemen-bild: gesprengt, mit ganzer Maske und mit halber', url, watch: W, steps: [START, ...['', 'e.hp = 1;'].flatMap((f) => [RUHE, einer(f, 5, 4), ['update', 30, 10], ['eval', treff(1e6, true)], TOT('todX'), ['update', 16, 4], ...BILD, ['update', 60, 10], ...BILD])] },
  { name: 'schemen-bild: jeder Tod aus der Nähe, bis er weg ist', url, watch: W, steps: [START, ...['todS', 'todK', 'todR', 'todD'].flatMap((m) => [RUHE, einer('', 5, 4), ['update', 30, 10], ['eval', treff(1e6)], ['eval', `(g) => { const b = g.gang.bodies.at(-1); b.move = '${m}'; b.t = 0; return Math.round(b.end * 100); }`], ...LIEGT, ['update', 760, 95], ['eval', gilt('g.gang.bodies.length === 0')]])] },
  {
    name: 'schemen-bild: mitten in einer Mauer gefällt, liegt er davor',
    url: '?arena=krypta',
    watch: W,
    steps: [
      START,
      RUHE,
      einer('', 5, 0),
      // (die nächste Mauer in Sichtweite, und er steckt bis zum Hals darin)
      ['eval', '(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let k = 0; k < 64; k++) { const a = k * 0.0982, r = A.ray(g.x, g.z, Math.cos(a), Math.sin(a), 30, A.shot) + 0.35, x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r; if (r > 2 && x > 1 && z > 1 && x < A.w - 1 && z < A.h - 1 && A.isSolid(x, z) && (!best || r < best[0])) best = [r, x, z]; } [, e.x, e.z] = best; g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best.map((v) => Math.round(v * 10)); }'],
      ['eval', gilt('g.gang.bodies.length === 1 && !g.arena.isSolid(g.gang.bodies[0].x, g.gang.bodies[0].z)')],
      ['update', 60, 10],
      ...BILD,
    ],
  },
  { name: 'schemen-bild: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;', 5, 0), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'schemen-bild: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer('', 5, 0), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt("g.gang.bodies.filter((b) => b.move !== 'hut').length === 1 && g.gang.bodies.at(-1).end < 2")], ['update', 150, 10], ['eval', gilt("!g.gang.bodies.some((b) => b.move !== 'hut')")]] },
  { name: 'schemen-bild: geblendet, kalt, brennend, rasend', url, watch: W, steps: [START, ['eval', trupp([['wraith', 5, 0, 'e.cool = e.fuse = 9;'], ['wraith', 5, 0.7, 'e.chill = 5; e.cool = e.fuse = 9;'], ['wraith', 6, -0.6, 'e.burn = 3; e.cool = e.fuse = 9;'], ['wraith', 7, 0.3, "e.mark = 'haste'; e.cool = e.fuse = 9;"]])], ['update', 40, 10], ['eval', '(g, h) => { for (const e of g.enemies) if (e.type === "wraith") h.call("brood.stun", e, 0.8); return g.enemies.map((e) => e.state); }'], ...[0, 1].flatMap(() => [['update', 10, 5], ...BILD]), ['update', 90, 15], ...BILD] },
  { name: 'schemen-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=schemen&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
