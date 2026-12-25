// Feuerteufel, gezeichnet (seine Regeln: feuerteufel.mjs): tanzt zur Seite, den Leib in Laufrichtung, das Gesicht zum Spieler; wechselt mit
// einem Drehsprung die Richtung; hüpft zurück oder nimmt Reißaus; rennt heran; wirft abwechselnd von oben und seitlich; der Pfahl bricht ab. Jeder seiner Tode: vor dem Spieler (hängt wieder am Pfahl oder zerfällt), im Lauf,
// in den Rücken, mit dem Feuerball über dem Kopf; Explosion; Frost-Kern; über der Glut; betäubt im Ausholen; die Brandstifter; der Zoo.
import { bis, gilt, lage, ruhe, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'enemies.length', 'gang.bodies.length', 'hurtLog.fire', 'pyro.thrown', 'kills'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const einer = (f = '', d = 6, leben = 0) => ['eval', trupp([['pyro', d, 0, f]], { leben })];
const treff = (dmg, breaker = false, k = 1) => `(g) => { const e = g.enemies[0]; const x = e.x - g.x, z = e.z - g.z, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, (${k} * x) / l, (${k} * z) / l, e.x, e.y + 0.6, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/** zwei Dutzend nacheinander, jeder aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (d, f, wann, soll, k = 1) => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 24; i++) {
    (${trupp([['pyro', d, 0, f]], { leben: 0 })})(g, h);
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 900 && (n < 25 || !(${wann})); n++) g.update(1 / 60, idle);
    if (!(${wann})) throw new Error('so weit kam er nicht');
    e.fig.yaw = Math.atan2(g.z - e.z, g.x - e.x);
    (${treff(1e6, false, k)})(g);
    const b = g.gang.bodies.at(-1);
    sah.add(b.move);
    for (let n = 0; n < 70; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('er fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
/** läuft n Bilder und sammelt, in welchen Gängen er war; blick = so muss er dabei zum Spieler stehen (a = Winkel vom Leib zum Spieler, t = turns) */
const gaenge = (n, soll, blick = 'true', c = '') => `(g) => {
  const idle = { ...${IDLE}, ${c} };
  const sah = {}, weg = {};
  for (let i = 0; i < ${n}; i++) {
    g.update(1 / 60, idle);
    const e = g.enemies[0], f = e.fig;
    if (e.state !== 1 || !f.gait) continue;
    sah[f.gait] = (sah[f.gait] ?? 0) + 1;
    let a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    const t = f.turns;
    if (f.gait === '${soll}' && !(${blick})) weg[f.gait] = (weg[f.gait] ?? 0) + 1;
  }
  if (!(sah.${soll} > 10) || Object.keys(weg).length) throw new Error('Gänge: ' + JSON.stringify(sah) + ', sah dabei weg: ' + JSON.stringify(weg));
  return Object.entries(sah).sort().join(' ');
}`;
/** (links von ihm ist, was gegen den Uhrzeigersinn liegt: a < 0) */
const SEITLICH = 'Math.abs(a) > 0.4 && Math.abs(a) < 2.2 && (a < 0) === (t === 0)';

export default [
  { name: 'feuerteufel-bild: tänzeln, ins Feuer greifen, werfen', url, watch: W, steps: [START, RUHE, RUHE, einer('e.cool = 2;', 6, 500), ['eval', gaenge(90, 'seit', SEITLICH)], ['frames', 2, 1], ['shot'], ['eval', bis('g.enemies[0].state === 2')], ['frames', 7, 1], ['shot'], ['frames', 20, 5], ['shot'], ['eval', bis('g.pyro.thrown > 0')], ['frames', 12, 3], ['shot'], ['eval', bis('g.hurtLog.fire > 0')], ['frames', 2, 1], ['shot']] },
  { name: 'feuerteufel-bild: der zweite Wurf', url, watch: W, steps: [START, RUHE, RUHE, einer('e.cool = 0.2; e.seed = 0.4; delete e.fig;', 6, 500), ['eval', bis('g.enemies[0].state === 2 && g.enemies[0].fig.blows % 2 === 1', 900)], ['frames', 7, 1], ['shot'], ['frames', 20, 5], ['shot'], ['eval', bis('g.enemies[0].state === 3')], ['frames', 12, 3], ['shot'], ['eval', bis('g.enemies[0].state === 2')], ['update', 2, 1], ['eval', gilt('g.enemies[0].fig.blows % 2 === 0')], ['eval', lage('pyro')]] },
  { name: 'feuerteufel-bild: Drehsprung', url, watch: W, steps: [START, RUHE, einer('e.cool = 9;', 6, 500), ['eval', bis("g.enemies[0].fig?.gait === 'seit'")], ['eval', '(g) => { const f = g.enemies[0].fig; f.glee = true; globalThis.yaw0 = f.yaw; return 1; }'], ['update', 10, 5], ['eval', gilt("g.enemies[0].fig.gait === 'wirbel'")], ['frames', 2, 1], ['shot'], ['update', 8, 4], ['frames', 2, 1], ['shot'], ['eval', bis("g.enemies[0].fig.gait !== 'wirbel'", 60)], ['eval', gilt('Math.abs(g.enemies[0].fig.yaw - globalThis.yaw0) > 5')], ['eval', '(g) => { g.enemies[0].fig.glee = true; }'], ['update', 12, 4], ['eval', gilt("g.enemies[0].fig.gait === 'wirbel'")], ['eval', treff(1)], ['update', 3, 1], ['eval', gilt('g.enemies[0].fig.whirl < 0')], ['frames', 2, 1], ['shot']] },
  { name: 'feuerteufel-bild: zu nah, er nimmt Reißaus', url, watch: W, steps: [START, RUHE, einer('e.cool = 9;', 1.6, 500), ['eval', gaenge(30, 'flucht', 'Math.abs(a) > 1.9 && (a < 0) === (t === 0)')], ['frames', 2, 1], ['shot'], ['eval', lage('pyro')]] },
  { name: 'feuerteufel-bild: etwas zu nah, er hüpft zurück', url, watch: W, steps: [START, RUHE, einer('e.cool = 9;', 3.1, 500), ['eval', gaenge(60, 'vor', 'Math.abs(a) < 1.5')], ['frames', 2, 1], ['shot'], ['eval', lage('pyro')]] },
  { name: 'feuerteufel-bild: von weit her rennt er', url, watch: W, steps: [START, RUHE, einer('e.cool = 9;', 12, 500), ['eval', gaenge(60, 'rennen', 'Math.abs(a) < 1.2')], ['frames', 2, 1], ['shot'], ['eval', lage('pyro')]] },
  { name: 'feuerteufel-bild: der Pfahl bricht', url, watch: W, steps: [START, RUHE, einer('e.cool = 9;'), ['update', 20, 10], ['eval', treff(2)], ['update', 2, 1], ['eval', gilt("g.enemies[0].fig.bare && g.gang.bodies.length === 1 && g.gang.bodies[0].move === 'hut'")], ['update', 12, 4], ['frames', 2, 1], ['shot'], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 2 && g.gang.bodies[1].worn')], ['update', 60, 10], ['frames', 2, 1], ['shot'], ['update', 460, 40], ['eval', gilt("!g.gang.bodies.some((b) => b.move === 'hut')")]] },
  { name: 'feuerteufel-bild: vor dem Spieler gefällt', url, watch: W, steps: [START, ['eval', tode(6, 'e.cool = 9;', "e.state === 1 && e.fig.gait === 'seit'", ['todK', 'todR'])], ['frames', 2, 1], ['shot']] },
  { name: 'feuerteufel-bild: im Lauf gefällt', url, watch: W, steps: [START, ['eval', tode(12, 'e.cool = 9;', "e.state === 1 && e.fig.gait === 'rennen' && e.fig.pace > 1.6", ['todK', 'todR', 'todS'])], ['frames', 2, 1], ['shot']] },
  { name: 'feuerteufel-bild: von hinten gefällt', url, watch: W, steps: [START, ['eval', tode(6, 'e.cool = 9;', 'e.state === 1', ['todK', 'todS'], -1)]] },
  { name: 'feuerteufel-bild: der eigene Feuerball', url, watch: W, steps: [START, ['eval', tode(6, '', 'e.state === 2 && e.t > 0.3', ['todM'])], ['eval', gilt('g.pyro.thrown === 0')], RUHE, einer(), ['eval', bis('g.enemies[0].state === 2 && g.enemies[0].t > 0.3')], ['eval', treff(1e6)], ['update', 20, 5], ['frames', 2, 1], ['shot'], ['update', 80, 10], ['frames', 2, 1], ['shot']] },
  { name: 'feuerteufel-bild: der Pfahl brennt nach', url, watch: W, steps: [START, RUHE, einer('e.cool = 9;'), ['update', 30, 10], ['eval', treff(1e6)], ['eval', "(g) => { const b = g.gang.bodies[0]; b.move = 'todR'; b.t = 0; return b.end; }"], ['update', 120, 20], ['eval', gilt('!g.gang.bodies[0].rang')], ['frames', 2, 1], ['shot'], ['update', 100, 20], ['eval', gilt('g.gang.bodies[0].rang')], ['frames', 2, 1], ['shot'], ['update', 400, 40], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'feuerteufel-bild: gesprengt', url, watch: W, steps: [START, RUHE, einer('e.cool = 9;'), ['update', 30, 10], ['eval', treff(1e6, true)], ['eval', gilt("g.gang.bodies[0].move === 'todX'")], ['update', 16, 4], ['frames', 2, 1], ['shot'], ['update', 60, 10], ['frames', 2, 1], ['shot']] },
  { name: 'feuerteufel-bild: erstarrt gefällt', url, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5; e.cool = 9;'), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'feuerteufel-bild: ein Toter über der Glut', url: '?arena=hoelle', watch: W, steps: [START, einer(), ['eval', "(g) => { const A = g.arena, e = g.enemies[0]; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); g.damage(e, 1e6, 0, 0, e.x, e.y + 0.4, e.z, true); return best; }"], ['update', 60, 10], ['eval', gilt("g.gang.bodies.filter((b) => b.move !== 'hut').length === 1 && g.gang.bodies.at(-1).end < 2")], ['update', 150, 10], ['eval', gilt("!g.gang.bodies.some((b) => b.move !== 'hut')")]] },
  { name: 'feuerteufel-bild: betäubt im Ausholen', url, watch: W, steps: [START, ['eval', trupp([['pyro', 5], ['pyro', 5, 0.6, 'e.chill = 5;'], ['pyro', 7, 0.3, 'e.frenzy = 20;']])], ['eval', bis('g.enemies.some((e) => e.state === 2 && e.t > 0.2)')], ['eval', "(g, h) => { for (const e of g.enemies) h.call('brood.stun', e, 1); return g.enemies.map((e) => e.state); }"], ['update', 10, 5], ['eval', gilt("g.enemies.filter((e) => e.type === 'pyro').every((e) => e.state === 1)")], ['frames', 2, 1], ['shot'], ['update', 120, 20], ['frames', 2, 1], ['shot'], ['eval', lage('pyro')]] },
  { name: 'feuerteufel-bild: die Brandstifter', url: '?arena=krypta&nohud', watch: W, steps: [START, RUHE, ['eval', "(g) => { g.enemies.length = 0; g.wave = 8; return g.squads.send('brand'); }"], ['update', 90, 30], ['eval', gilt("g.enemies.filter((e) => e.type === 'pyro').length === 2 && g.enemies.filter((e) => e.type === 'imp').length === 4")], ['frames', 2, 1], ['shot'], ['update', 120, 20], ['frames', 2, 1], ['shot'], ['eval', lage('pyro')]] },
  { name: 'feuerteufel-bild: führt im Zoo alles vor', url: '?arena=gruft&zoo=feuerteufel&nohud', watch: ['enemies.length'], steps: [['frames', 400, 50], ['shot']] },
];
