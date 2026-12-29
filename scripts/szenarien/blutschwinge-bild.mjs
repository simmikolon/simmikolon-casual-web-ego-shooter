// Blutschwinge, gezeichnet (ihre Regeln: blutschwingen.mjs): kreist, den Leib in Flugrichtung, das Gesicht zum Spieler; überschlägt sich, wenn
// sie umkehrt; schreit und stößt herab, einmal mit den Zähnen, einmal mit den Krallen voran; hat sie gebissen, zieht sie satt davon und tropft;
// verfehlt sie, taumelt sie. Jeder ihrer Tode: von vorn, von hinten, im Sturz, satt, gesprengt – aus jeder Höhe bis auf den Boden, der gerade
// unter ihr ist; Frost-Kern; über der Glut; betäubt; der ganze Schwarm; der Zoo.
import { bis, gilt, lage, ruhe, stelle, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'hurtLog.bat', 'kills'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=sturmfeste';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const eine = (f = '', d = 5, leben = 0) => ['eval', trupp([['bat', d, 0, f]], { leben })];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.6, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend nacheinander, jede aus einem anderen Keim und aus anderer Höhe, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (f, wann, soll, k = 1, davor = '') => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    (${trupp([['bat', 5, 0, f]], { leben: 0 })})(g, h);
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 900 && (n < 25 || !(${wann})); n++) g.update(1 / 60, idle);
    if (!(${wann})) throw new Error('so weit kam sie nicht');
    e.y += (i % 5) * 0.8;
    if (e.state !== 5) e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x);
    ${davor}
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    sah.add(b.move);
    // (solange sie fällt, läuft der Reigen in der Luft – unten geht es weiter)
    let fiel = 0;
    for (let n = 0; n < 150 && !b.down; n++, fiel++) g.update(1 / 60, idle);
    if (!b.down || Math.abs(b.y - g.arena.groundAt(b.x, b.z)) > 0.02 || Number.isNaN(b.x + b.z)) throw new Error('sie fällt nicht: ' + b.move + ' ' + b.y);
    for (let n = 0; n < 60; n++) g.update(1 / 60, idle);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
/** läuft n Bilder und sammelt ihre Gänge; im Kreisen muss sie den Spieler auf der Seite haben, zu der sie hinsieht (links von ihr: a < 0) */
const gaenge = (n, soll) => `(g) => {
  const idle = ${IDLE};
  const sah = {};
  let weg = 0;
  for (let i = 0; i < ${n}; i++) {
    g.update(1 / 60, idle);
    const e = g.enemies[0], f = e.fig;
    if (e.state !== 1 || !f.gait) continue;
    sah[f.gait] = (sah[f.gait] ?? 0) + 1;
    let a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    if (f.gait === 'seit' && !(Math.abs(a) > 0.3 && Math.abs(a) < 2.9 && (a < 0) === (f.turns === 0))) weg++;
  }
  if (!(sah.${soll} > 10) || weg) throw new Error('Gänge: ' + JSON.stringify(sah) + ', sah dabei weg: ' + weg);
  return Object.entries(sah).sort().join(' ');
}`;
const BILD = [['frames', 2, 1], ['shot']];

export default [
  { name: 'blutschwinge-bild: kreist um ihn', url, watch: W, steps: [START, RUHE, RUHE, eine('e.cool = 9;', 5, 500), ['eval', gaenge(240, 'seit')], ...BILD, ['update', 40, 10], ...BILD, ['eval', lage('bat')]] },
  { name: 'blutschwinge-bild: überschlägt sich beim Umkehren', url, watch: W, steps: [START, RUHE, eine('e.cool = 9;', 5, 500), ['eval', bis("g.enemies[0].fig?.gait === 'seit'")], ['eval', '(g) => { const e = g.enemies[0]; e.wheel = -e.wheel; return e.wheel; }'], ['update', 6, 3], ['eval', gilt("g.enemies[0].fig.gait === 'wirbel'")], ...BILD, ['update', 8, 4], ...BILD, ['eval', bis("g.enemies[0].fig.gait !== 'wirbel'", 60)], ['eval', '(g) => { const e = g.enemies[0]; e.wheel = -e.wheel; return e.wheel; }'], ['update', 6, 3], ['eval', gilt('g.enemies[0].fig.whirl >= 0')], ['eval', treff(1)], ['update', 3, 1], ['eval', gilt('g.enemies[0].fig.whirl < 0')], ...BILD] },
  { name: 'blutschwinge-bild: Schrei, Sturz, Biss, satt davon', url, watch: W, steps: [START, RUHE, RUHE, eine('e.cool = 0.4;', 5, 500), ['eval', bis('g.enemies[0].state === 2')], ['frames', 6, 1], ['shot'], ['frames', 18, 6], ['shot'], ['eval', bis('g.enemies[0].state === 5')], ...BILD, ['eval', bis('g.enemies[0].struck')], ...BILD, ['update', 2, 1], ['eval', gilt('g.enemies[0].fig.bare')], ['eval', bis("g.enemies[0].state === 3 && g.enemies[0].fig.gait === 'flucht'", 60)], ['update', 6, 3], ...BILD, ['eval', bis('g.enemies[0].state === 1')], ['update', 60, 10], ...BILD, ['eval', gilt('g.enemies[0].fig.bare')]] },
  { name: 'blutschwinge-bild: einmal die Zähne, einmal die Krallen', url, watch: W, steps: [START, RUHE, RUHE, eine('e.cool = 0.4;', 5, 500), ['eval', bis('g.enemies[0].state === 5', 900)], ['eval', '(g) => (globalThis.hieb0 = g.enemies[0].fig.blows & 1)'], ...BILD, ['eval', bis('g.enemies[0].state === 1', 300)], ['eval', bis('g.enemies[0].state === 5', 1200)], ['eval', gilt('(g.enemies[0].fig.blows & 1) !== globalThis.hieb0')], ...BILD] },
  { name: 'blutschwinge-bild: verfehlt, sie taumelt', url, watch: W, steps: [START, RUHE, eine('e.cool = 0.4;', 5, 500), ['eval', bis('g.enemies[0].state === 5')], ['eval', '(g) => { g.iframes = 9; }'], ['eval', bis('g.enemies[0].state === 3 && !g.enemies[0].struck')], ['eval', '(g) => (globalThis.yaw0 = g.enemies[0].fig.yaw)'], ['update', 10, 5], ...BILD, ['update', 30, 10], ['eval', gilt('Math.abs(g.enemies[0].fig.yaw - globalThis.yaw0) > 0.8 && !g.enemies[0].fig.bare')], ...BILD] },
  { name: 'blutschwinge-bild: betäubt im Schrei', url, watch: W, steps: [START, ['eval', trupp([['bat', 5], ['bat', 5, 0.6, 'e.chill = 5;'], ['bat', 6, 0.3, 'e.frenzy = 20;']])], ['eval', bis('g.enemies.some((e) => e.state === 2 && e.t > 0.2)')], ['eval', "(g, h) => { for (const e of g.enemies) h.call('brood.stun', e, 1); return g.enemies.map((e) => e.state); }"], ['update', 10, 5], ['eval', gilt("g.enemies.filter((e) => e.type === 'bat').every((e) => e.state === 1)")], ...BILD, ['update', 120, 20], ...BILD, ['eval', lage('bat')]] },
  { name: 'blutschwinge-bild: von vorn heruntergeholt', url, watch: W, steps: [START, ['eval', tode('e.cool = 9;', 'e.state === 1', ['todD', 'todK', 'todR'])], ...BILD] },
  { name: 'blutschwinge-bild: von hinten heruntergeholt', url, watch: W, steps: [START, ['eval', tode('e.cool = 9;', 'e.state === 1', ['todD', 'todK'], -1)], ...BILD] },
  { name: 'blutschwinge-bild: im Sturz erwischt', url, watch: W, steps: [START, ['eval', tode('', 'e.state === 5 && e.t > 0.05', ['todM'])], ...BILD] },
  { name: 'blutschwinge-bild: satt erwischt', url, watch: W, steps: [START, ['eval', tode('e.cool = 9;', 'e.state === 1', ['todS'], 1, 'e.fig.bare = true;')], RUHE, eine('e.cool = 9;'), ['update', 20, 10], ['eval', '(g) => { g.enemies[0].fig.bare = true; }'], ['eval', treff(1e6)], ['update', 6, 2], ...BILD, ['update', 70, 10], ...BILD, ['eval', gilt("g.gang.bodies[0].move === 'todS' && g.gang.bodies[0].down")]] },
  { name: 'blutschwinge-bild: gesprengt', url, watch: W, steps: [START, RUHE, eine('e.cool = 9;'), ['update', 30, 10], ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies[0].move === 'todX'")], ['update', 16, 4], ...BILD, ['update', 60, 10], ...BILD, ['update', 450, 30], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'blutschwinge-bild: aus großer Höhe, über Stufen', url: '?arena=totenuhr', watch: W, steps: [START, ['eval', stelle(33, 36.2, 90)], ['eval', tode('e.cool = 9;', 'e.state === 1', ['todD', 'todK', 'todR'])], RUHE, eine('e.cool = 9;'), ['update', 20, 10], ['eval', '(g) => { g.enemies[0].y += 5; }'], ['eval', treff(1e6)], ['update', 30, 10], ['eval', gilt('!g.gang.bodies.at(-1).down')], ...BILD, ['update', 80, 10], ['eval', gilt('g.gang.bodies.at(-1).down')], ...BILD] },
  { name: 'blutschwinge-bild: erstarrt gefällt', url: '?arena=gruft', watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], eine('e.chill = 5; e.cool = 9;'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'blutschwinge-bild: fällt in die Glut', url: '?arena=hoelle', watch: W, steps: [START, eine(), ['update', 5, 5], ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z) + 2; g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 10, 5], ['eval', gilt('g.gang.bodies.length === 1 && !g.gang.bodies[0].burnt')], ['eval', bis('g.gang.bodies[0].burnt', 90)], ['update', 150, 10], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'blutschwinge-bild: der Schwarm', url: '?arena=krypta&nohud', watch: W, steps: [START, RUHE, ['eval', trupp([0, 1.3, 2.6, 3.9, 5.2].map((a) => ['bat', 5, a]), { leben: 500 })], ['update', 200, 20], ...BILD, ['update', 200, 20], ...BILD, ['eval', "(g) => { for (const e of [...g.enemies]) if (e.type === 'bat') g.damage(e, 1e6, 0.1, 0, e.x, e.y + 0.4, e.z, true); return g.gang.bodies.map((b) => b.move); }"], ['update', 20, 5], ...BILD, ['update', 60, 10], ...BILD, ['eval', gilt('g.gang.bodies.length === 5 && g.gang.bodies.every((b) => b.down)')]] },
  { name: 'blutschwinge-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=blutschwinge&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
