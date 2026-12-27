// Alb, gezeichnet (seine Regeln: alb.mjs): schleicht verborgen heran, eine Schulter voran, seitwärts um den Spieler und aus dessen Blick; ertappt
// rennt er, und danach schlägt er sich in seinen Mantel; er richtet sich auf, breitet den Mantel aus oder lockt und schlägt von unten. Bei halbem
// Leben fliegt die Mütze; geblendet hält er sich die Augen zu. Jeder seiner Tode: im Ausholen (nur das Grinsen bleibt); im Schleichen; ertappt, von
// vorn und von hinten; verbrannt; gesprengt; erstarrt; über der Glut; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'kills', 'notes.last|popup'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
/** einer allein; von selbst schlägt er nicht zu (`f` kann es ihm erlauben) */
const einer = (f = '', d = 7, leben = 500) => ['eval', trupp([['alb', d, 0, 'e.cool = 1e3;' + f]], { leben })];
/** er zeigt sich zum Hieb */
const HOLT = '(g) => { const e = g.enemies[0]; e.state = 2; e.t = e.fuse = 0; e.vx = e.vz = 0; return e.state; }';
/** ... und ist gerade fertig damit */
const NACH = '(g) => { const e = g.enemies[0]; e.state = 3; e.t = 0; e.cool = 1e3; return e.state; }';
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.4, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (f, davor, soll, k = 1) => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    (${trupp([['alb', 5, 0, 'e.cool = 1e3;' + f]], { leben: 0 })})(g, h);
    g.gang.bodies.length = 0;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 25; n++) g.update(1 / 60, idle);
    ${davor}
    e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x);
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    if (!b || e.state !== 4) throw new Error('er steht noch: ' + e.state);
    if (b.worn !== e.fig.bare) throw new Error('falsch gekleidet: ' + b.move + ' ' + b.worn);
    sah.add(b.move);
    for (let n = 0; n < 120; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
/** schleicht n Bilder lang und sammelt seine Gänge; alle aus soll müssen vorkommen, und schaut er zur Seite oder über die Schulter, dann dorthin, wo der Spieler ist (links von ihm: a < 0); `davor` läuft vor jedem Bild */
const gaenge = (n, soll, zuNah, davor = '') => `(g) => {
  const idle = ${IDLE};
  const sah = {};
  let gut = 0, falsch = 0;
  for (let i = 0; i < ${n}; i++) {
    ${davor}
    g.update(1 / 60, idle);
    const e = g.enemies[0], f = e.fig;
    const w = Math.hypot(e.x - g.x, e.z - g.z);
    // (mal steht er nah, mal weit weg, und jedes Mal woanders: dann führt sein Weg auch um die Pfeiler herum)
    if (i % 240 === 0) {
      const r = [${zuNah}][(i / 240) % ${zuNah.length}], A = g.arena;
      let a = Math.atan2(e.z - g.z, e.x - g.x) + 1.1;
      while (A.isSolid(g.x + Math.cos(a) * r, g.z + Math.sin(a) * r)) a += 0.2;
      f.px = e.x = g.x + Math.cos(a) * r;
      f.pz = e.z = g.z + Math.sin(a) * r;
      e.y = A.groundAt(e.x, e.z);
      continue;
    }
    if (e.state !== 1 || !f.gait || i % 240 < 40) continue;
    sah[f.gait] = (sah[f.gait] ?? 0) + 1;
    if (f.gait !== 'seit' && f.gait !== 'flucht') continue;
    let a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    if ((a < 0) === (f.turns === 0) && Math.abs(a) > (f.gait === 'seit' ? 0.5 : 1.5)) gut++;
    else falsch++;
  }
  if (${JSON.stringify(soll)}.some((m) => !(sah[m] > 4)) || gut < falsch * 9) throw new Error('Gänge: ' + JSON.stringify(sah) + ', gut ' + gut + ', falsch ' + falsch);
  return Object.entries(sah).sort().join(' ');
}`;
const BILD = [['frames', 2, 1], ['shot']];
const E = 'g.enemies[0]';
const HUT = "g.gang.bodies.filter((b) => b.move === 'hut').length";
const TOT = (m) => ['eval', gilt(`g.gang.bodies.at(-1).move === '${m}'`)];
/** legt sich, vergeht und ist weg */
const LIEGT = [['update', 30, 10], ...BILD, ['update', 60, 10], ...BILD];
/** so lange, bis er da ist oder weg */
const lauf = (n) => `for (let n = 0; n < ${n}; n++) g.update(1 / 60, idle);`;
/** er selbst weicht nie: hier schiebt ihn etwas schräg vom Spieler fort */
const WEG = '{ const e = g.enemies[0], x = e.x - g.x, z = e.z - g.z, l = (Math.hypot(x, z) || 1) * 14; e.x += (x + z * 0.5) / l; e.z += (z - x * 0.5) / l; }';
const VERBORGEN = 'e.veil = 1;',
  ERTAPPT = 'e.fuse = 9; e.veil = 0;';

export default [
  { name: 'alb-bild: schleicht heran und um den Spieler herum, aus seinem Blick', url, watch: W, steps: [START, RUHE, einer(VERBORGEN), ['update', 20, 10], ...BILD, ['eval', gaenge(2400, ['gehen', 'seit'], [8, 3, 11, 5, 14])], ...BILD, ['eval', lage('alb')], ...[0, 1, 2].flatMap(() => [['frames', 40, 20], ['shot']])] },
  { name: 'alb-bild: weicht zurück und sieht über die Schulter', url, watch: W, steps: [START, RUHE, einer(VERBORGEN, 4), ['update', 20, 10], ['eval', gaenge(1200, ['flucht'], [3, 4, 5], WEG)], ...[0, 1, 2].flatMap(() => [['eval', gilt(`(() => { const e = ${E}; for (let i = 0; i < 9; i++) { ${WEG} g.update(1 / 60, ${IDLE}); } return true; })()`)], ...BILD])] },
  {
    name: 'alb-bild: ertappt rennt er, dann schlägt er sich in den Mantel',
    url,
    watch: W,
    steps: [START, RUHE, einer('e.fuse = 0.7; e.veil = 0;', 8), ['update', 30, 10], ['eval', gilt(`${E}.fig.gait === 'rennen' && ${E}.veil < 0.02`)], ...BILD, ['eval', bis(`${E}.fig.gait === 'wirbel'`)], ...[0, 1, 2].flatMap(() => [['update', 8, 4], ...BILD]), ['update', 60, 10], ['eval', gilt(`${E}.fig.whirl < 0 && ${E}.fig.gait !== 'wirbel' && ${E}.veil > 0.8`)], ...BILD],
  },
  {
    name: 'alb-bild: seine drei Hiebe',
    url,
    watch: W,
    steps: [START, RUHE, einer(ERTAPPT, 3), ['update', 30, 10], ...[0, 1, 2].flatMap((n) => [['eval', `(g) => (${E}.fig.blows = ${n + 2})`], ['eval', HOLT], ['update', 9, 3], ...BILD, ['update', 14, 7], ...BILD, ['eval', gilt(`${E}.state === 2 && ${E}.fig.blows % 3 === ${n} && !${E}.fig.bare`)], ['eval', bis(`${E}.state === 3`)], ['frames', 2, 1], ['shot'], ['frames', 6, 3], ['shot'], ['frames', 16, 8], ['shot'], ['eval', bis(`${E}.state === 1`)], ['update', 20, 10]])],
  },
  {
    name: 'alb-bild: die Mütze fliegt',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer(ERTAPPT, 6, 4),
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
      // ... und nun holt er mit bloßem Kopf aus
      ['eval', HOLT],
      ['update', 20, 10],
      ...BILD,
      ['eval', bis(`${E}.state === 3`)],
      ['frames', 3, 1],
      ['shot'],
      ['eval', lage('alb')],
    ],
  },
  {
    name: 'alb-bild: die Mütze fliegt mitten im Ausholen',
    url,
    watch: W,
    steps: [START, RUHE, einer(ERTAPPT, 5, 4), ['update', 30, 10], ['eval', HOLT], ['update', 14, 7], ['eval', treff(2)], ['update', 3, 1], ['eval', gilt(`${E}.fig.bare && ${HUT} === 1 && ${E}.fig.rump < 0 && ${E}.state === 2`)], ...BILD, ['eval', bis(`${E}.state === 3`)], ['frames', 3, 1], ['shot']],
  },
  { name: 'alb-bild: im Ausholen gefällt, mit Mütze und ohne', url, watch: W, steps: [START, ...['', 'e.hp = 1;'].flatMap((f) => [['eval', tode(f, `(${HOLT})(g); ${lauf(16)}`, ['todM'])], RUHE, einer(ERTAPPT + f, 5, 4), ['update', 30, 10], ['eval', HOLT], ['update', 20, 10], ['eval', treff(1e6)], TOT('todM'), ['update', 20, 5], ...BILD, ...LIEGT])] },
  { name: 'alb-bild: im Schleichen gefällt', url, watch: W, steps: [START, ['eval', tode(VERBORGEN, '', ['todD', 'todK', 'todS'])], ...BILD] },
  { name: 'alb-bild: ertappt gefällt, von vorn', url, watch: W, steps: [START, ['eval', tode(ERTAPPT, '', ['todD', 'todK', 'todR', 'todS'])], ...BILD] },
  { name: 'alb-bild: nach dem Hieb gefällt, von hinten', url, watch: W, steps: [START, ['eval', tode(ERTAPPT, `(${NACH})(g); ${lauf(6)}`, ['todD', 'todK', 'todS'], -1)], ...BILD] },
  { name: 'alb-bild: ohne Mütze gefällt', url, watch: W, steps: [START, ['eval', tode('e.hp = 3;' + ERTAPPT, `(${treff(1)})(g); ${lauf(55)}`, ['todD', 'todK', 'todR', 'todS'])], ...BILD] },
  { name: 'alb-bild: verbrannt', url, watch: W, steps: [START, ['eval', tode('', 'e.burn = 2;', ['todD'])], ...BILD] },
  { name: 'alb-bild: gesprengt, mit Mütze und ohne', url, watch: W, steps: [START, ...['', 'e.hp = 1;'].flatMap((f) => [RUHE, einer(f, 5, 4), ['update', 30, 10], ['eval', treff(1e6, true)], TOT('todX'), ['update', 16, 4], ...BILD, ['update', 60, 10], ...BILD])] },
  { name: 'alb-bild: jeder Tod aus der Nähe, bis er weg ist', url, watch: W, steps: [START, ...['todS', 'todK', 'todR', 'todD'].flatMap((m) => [RUHE, einer(ERTAPPT, 5, 4), ['update', 30, 10], ['eval', treff(1e6)], ['eval', `(g) => { const b = g.gang.bodies.at(-1); b.move = '${m}'; b.t = 0; return Math.round(b.end * 100); }`], ...LIEGT, ['update', 760, 95], ['eval', gilt('g.gang.bodies.length === 0')]])] },
  { name: 'alb-bild: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;', 5, 0), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'alb-bild: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer('', 5, 0), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt("g.gang.bodies.filter((b) => b.move !== 'hut').length === 1 && g.gang.bodies.at(-1).end < 2")], ['update', 150, 10], ['eval', gilt("!g.gang.bodies.some((b) => b.move !== 'hut')")]] },
  { name: 'alb-bild: geblendet, kalt, brennend', url, watch: W, steps: [START, ['eval', trupp([['alb', 5, 0, 'e.cool = 9;'], ['alb', 5, 0.7, 'e.chill = 5; e.cool = 9;'], ['alb', 6, -0.6, 'e.burn = 3; e.cool = 9;']])], ['update', 40, 10], ['eval', '(g, h) => { for (const e of g.enemies) if (e.type === "alb") h.call("brood.stun", e, 0.8); return g.enemies.map((e) => e.state); }'], ...[0, 1].flatMap(() => [['update', 10, 5], ...BILD]), ['update', 90, 15], ...BILD] },
  { name: 'alb-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=alb&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
