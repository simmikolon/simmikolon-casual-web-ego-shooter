// Der Marodeur und seine Flaschenteufel, ihre Regeln (wie sie aussehen: marodeur-bild.mjs): Er hält Abstand, zielt, zischt, schießt, läuft weg und lädt; wer
// nach dem Zischen einen Haken schlägt, den trifft er nicht; von nah gestört, bricht er das Laden ab und schlägt zu. Seine Kugel trifft auch die Brut (Schilde, Eigentore).
// Fällt er, sind zwei Teufel frei (auch an der Mauer und an der Glut); fängt sein Pulver Feuer, reißt es ihn und alle ringsum. Die Teufel stechen und purzeln weg.
import { bis, faellt, gilt, lage, ruhe, stelle, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'kills', 'enemies.length', 'shots.list.length', 'marauder.shots', 'marauder.hits', 'marauder.blown', 'marauder.freed', 'marauder.hatching', 'brood.ownGoals', 'blasts.length', 'hurtLog.marauder', 'hurtLog.familiar'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const E = 'g.enemies[0]';
const einer = (d = 7, f = '', opt = {}) => ['eval', trupp([['marauder', d, 0, f]], opt)];
/** zwei Dutzend Schüsse aus 7 Schritt; der Spieler tut nach dem Zischen, was `tut` sagt (mx = Seitschritt). Wie viele treffen? */
const salven = (tut, von, bis, davor = '') => `(g, h) => {
  let treffer = 0;
  for (let i = 0; i < 24; i++) {
    g.yaw = i * 0.26;
    (${trupp([['marauder', 7]])})(g, h);
    const e = g.enemies[0];
    const x = g.x, z = g.z;
    g.shots.list.length = 0;
    let n = 0;
    for (; n < 400 && !e.struck; n++) {
      if (e.state === 2) g.yaw = Math.atan2(e.z - g.z, e.x - g.x);
      g.update(1 / 60, e.state === 2 ? { ...${IDLE}, ${davor} } : ${IDLE});
    }
    g.yaw = Math.atan2(e.z - g.z, e.x - g.x);
    const hp = g.hp;
    const geschossen = g.marauder.shots;
    for (n = 0; n < 90; n++) g.update(1 / 60, { ...${IDLE}, ${tut} });
    if (g.marauder.shots !== geschossen + 1) throw new Error('kein Schuss');
    if (g.hp < hp) treffer++;
    g.place(x, z, g.yaw);
  }
  if (treffer < ${von} || treffer > ${bis}) throw new Error('Treffer: ' + treffer + ' von 24');
  return treffer;
}`;
/** sein Pulver fängt Feuer */
const ZUENDET = `(g) => { g.marauder.spark(${E}); return Math.round(${E}.powder * 100); }`;

export default [
  { name: 'marodeur: hält Abstand, schießt, lädt', url, watch: W, steps: [START, RUHE, ['eval', trupp([['marauder', 11], ['marauder', 2.6, 1.5], ['marauder', 6.5, 3]])], ['update', 500, 20], ['eval', lage()], ['frames', 2, 1], ['shot'], ['update', 500, 20], ['eval', lage()]] },
  {
    name: 'marodeur: ein ganzer Durchgang – zielen, zischen, schießen, weglaufen, laden',
    url,
    watch: W,
    steps: [START, RUHE, einer(6), ['eval', bis(`${E}.state === 2 && ${E}.actN === 0 && !${E}.struck`)], ['eval', bis(`${E}.struck`)], ['eval', bis(`${E}.state === 3 && ${E}.act === 1`)], ['eval', gilt('g.shots.list.length === 1 && g.shots.list[0].kind === 11')], ['eval', bis(`${E}.state === 1 && ${E}.near > 0`)], ['eval', bis(`${E}.state === 3 && ${E}.actN === 3`)], ['eval', bis(`${E}.state === 1 && ${E}.act === 0`)], ['eval', bis(`${E}.state === 2 && ${E}.actN === 0`)], ['eval', lage()]],
  },
  { name: 'marodeur: wer stehen bleibt, wird getroffen', url, watch: W, steps: [START, RUHE, ['eval', salven('', 23, 24)]] },
  { name: 'marodeur: wer nach dem Zischen losläuft, meist nicht', url, watch: W, steps: [START, RUHE, ['eval', salven('mx: i % 2 ? 1 : -1', 0, 9)]] },
  { name: 'marodeur: wer immer weiter in dieselbe Richtung läuft, den trifft er manchmal', url, watch: W, steps: [START, RUHE, ['eval', salven('mx: i % 2 ? 1 : -1', 3, 18, 'mx: i % 2 ? 1 : -1')]] },
  {
    name: 'marodeur: von nah schlägt und tritt er, und das Laden bricht er ab',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer(1.2),
      ['eval', `(g) => { const jobs = new Set(); for (let n = 0; n < 1500; n++) { const e = ${E}; const q = Math.hypot(e.x - g.x, e.z - g.z) || 1; if (e.state === 1) { e.x = g.x + ((e.x - g.x) / q) * 1.1; e.z = g.z + ((e.z - g.z) / q) * 1.1; } g.update(1 / 60, ${IDLE}); if (e.state === 2) jobs.add(e.actN); } if (!jobs.has(1) || !jobs.has(2)) throw new Error('Schläge: ' + [...jobs]); return [...jobs].sort(); }`],
      ['eval', gilt('g.hurtLog.marauder > 0')],
      einer(6, 'e.act = 1;'),
      ['eval', bis(`${E}.state === 3 && ${E}.actN === 3`)],
      ['update', 30, 10],
      ['eval', `(g) => { const e = ${E}; const q = Math.hypot(e.x - g.x, e.z - g.z) || 1; e.x = g.x + ((e.x - g.x) / q) * 1.6; e.z = g.z + ((e.z - g.z) / q) * 1.6; return e.state; }`],
      ['update', 2, 1],
      ['eval', gilt(`${E}.state !== 3 && ${E}.act === 1`)],
      ['update', 300, 20],
      ['eval', lage()],
    ],
  },
  {
    name: 'marodeur: die Freikugel trifft auch die Brut',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      ['eval', trupp([['marauder', 8], ['grunt', 4, 0, 'e.def = { ...e.def, speed: 0 }; e.hp = 3;'], ['grunt', 3, 0, "e.def = { ...e.def, speed: 0 }; e.mark = 'shield'; e.ward = 5;"]])],
      ['eval', "(g) => { const [m, a, b] = g.enemies; const q = Math.hypot(m.x - g.x, m.z - g.z); a.x = g.x + ((m.x - g.x) / q) * 4; a.z = g.z + ((m.z - g.z) / q) * 4; b.x = g.x + ((m.x - g.x) / q) * 2.6; b.z = g.z + ((m.z - g.z) / q) * 2.6; m.def = { ...m.def, speed: 0 }; return 0; }"],
      ['eval', bis('g.marauder.hits === 1')],
      ['eval', gilt("g.brood.ownGoals === 1 && !g.enemies.some((e) => e.type === 'grunt' && e.state !== 4 && !e.ward)")],
      ['eval', bis('g.marauder.hits === 2', 900)],
      ['eval', gilt("g.enemies.some((e) => e.type === 'grunt' && e.state !== 4 && e.ward === 0)")],
      ['update', 200, 20],
      ['eval', lage()],
    ],
  },
  {
    name: 'marodeur: fällt er, sind zwei frei',
    url,
    watch: W,
    steps: [START, RUHE, ['eval', trupp([['marauder', 5, 0, 'e.frenzy = 5;'], ['marauder', 5, 2, 'e.chill = 3;']])], ['eval', faellt('marauder')], ['eval', gilt('g.marauder.hatching === 2')], ['update', 24, 4], ['eval', bis("g.enemies.filter((e) => e.type === 'familiar').length === 2", 10)], ['eval', gilt("g.enemies.filter((e) => e.type === 'familiar').every((e) => e.state === 5 && e.frenzy > 0)")], ['update', 60, 5], ['eval', faellt('marauder')], ['update', 60, 5], ['eval', gilt('g.marauder.freed === 4')], ['update', 400, 20], ['eval', faellt('familiar')], ['update', 100, 20], ['eval', lage()]],
  },
  {
    name: 'marodeur: Flaschen an Mauer und Glut',
    url: '?arena=krypta',
    watch: W,
    steps: [START, RUHE, ['eval', "(g, h) => { const A = g.arena; g.hp = g.maxHp = 1e6; g.enemies.length = 0; const out = []; for (let z = 1; z < A.h && out.length < 24; z += 0.5) for (let x = 1; x < A.w && out.length < 24; x += 0.5) { if (A.collides(x, z, 0.35) || A.inLava(x, z)) continue; const rand = [0, 1, 2, 3].some((k) => { const X = x + Math.cos(k * 1.57) * 0.5, Z = z + Math.sin(k * 1.57) * 0.5; return A.isSolid(X, Z) || A.inLava(X, Z); }); if (!rand || (x * 7 + z * 3) % 5 > 1) continue; const e = h.call('brood.spawn', 'marauder', x, z); e.state = 1; e.t = 0; out.push(x, z); } return out; }"], ['eval', "(g) => { for (const e of [...g.enemies]) if (e.type === 'marauder') g.damage(e, 1e6, 1, 0, e.x, e.y + 0.5, e.z, false); return g.marauder.hatching; }"], ['update', 60, 3], ['eval', gilt("g.enemies.filter((e) => e.type === 'familiar').length === 24 && !g.enemies.some((e) => e.type === 'familiar' && (g.arena.isSolid(e.x, e.z) || Number.isNaN(e.x + e.z)))")], ['update', 200, 10], ['eval', lage()]],
  },
  {
    name: 'marodeur: sein Pulver fängt Feuer und reißt andere mit',
    url,
    watch: W,
    steps: [START, RUHE, ['eval', trupp([['marauder', 7, 0], ['marauder', 7, 0.12], ['grunt', 7, -0.12]], { leben: 20 })], ['eval', ZUENDET], ['update', 20, 5], ['eval', gilt(`${E}.powder > 0 && ${E}.state !== 4`)], ['update', 20, 2], ['eval', gilt('g.marauder.blown === 1 && g.marauder.hatching === 0')], ['update', 60, 5], ['eval', gilt('g.marauder.blown === 2 && g.marauder.freed === 0')], ['update', 120, 20], ['eval', lage()]],
  },
  { name: 'marodeur: brennt, in der Glut, im Feuerball, in der Explosion', url: '?arena=krypta', watch: W, steps: [START, RUHE, einer(6, 'e.burn = 2;'), ['eval', bis('g.marauder.blown === 1', 120)], einer(6), ['eval', `(g) => { const A = g.arena, e = ${E}; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) if (A.inLava(x + 0.5, z + 0.5)) { const d = Math.hypot(x - g.x, z - g.z); if (!best || d < best[0]) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); return best; }`], ['eval', bis('g.marauder.blown === 2', 200)], einer(6), ['eval', `(g) => { const e = ${E}; g.blasts.push({ x: e.x + 0.5, y: e.y, z: e.z, delay: 0.05, byPlayer: false }); return 0; }`], ['eval', bis('g.marauder.blown === 3', 120)], einer(6), ['eval', `(g) => { const e = ${E}; g.shots.list.push({ x: e.x - 1, y: e.y + 0.8, z: e.z, vx: 6, vy: 0.001, vz: 0, life: 2, kind: 8, dmg: 14, owner: null }); return 0; }`], ['eval', bis('g.marauder.blown === 4', 120)], ['update', 100, 20], ['eval', lage()]] },
  { name: 'marodeur: der Blitz zündet sein Pulver', url: '?arena=sturmfeste', watch: W, steps: [START, RUHE, einer(6, '', { leben: 50 }), ['eval', `(g) => { const A = g.arena, e = ${E}; let best = null; for (let z = 1; z < A.h - 1; z++) for (let x = 1; x < A.w - 1; x++) { if (A.collides(x + 0.5, z + 0.5, 0.5) || !A.openSky(x + 0.5, z + 0.5)) continue; const d = Math.hypot(x - g.x, z - g.z); if (d > 4 && (!best || d < best[0])) best = [d, x + 0.5, z + 0.5]; } [, e.x, e.z] = best; e.y = A.groundAt(e.x, e.z); e.def = { ...e.def, speed: 0 }; return [g.storm.call(e.x, e.z, 0.5), best]; }`], ['eval', bis('g.marauder.blown === 1', 200)], ['update', 60, 10], ['eval', lage()]] },
  { name: 'marodeur: die Teufel stechen und purzeln weg', url, watch: W, steps: [START, RUHE, ['eval', trupp([['familiar', 5]])], ['eval', bis(`${E}.state === 2`)], ['eval', bis(`${E}.state === 5 && ${E}.actN === 0`)], ['eval', bis('g.hurtLog.familiar > 0', 60)], ['eval', bis(`${E}.state === 5 && ${E}.actN === 2`, 60)], ['eval', bis(`${E}.state === 1`, 120)], ['eval', gilt(`Math.hypot(${E}.x - g.x, ${E}.z - g.z) > 1.6`)], ['eval', trupp([['familiar', 6], ['familiar', 6, 1], ['familiar', 4, 2], ['familiar', 8, 3], ['familiar', 5, 4]])], ['update', 600, 20], ['eval', lage()]] },
  { name: 'marodeur: Raserei und Raureif', url, watch: W, steps: [START, RUHE, ['eval', trupp([['marauder', 7, 0, "e.mark = 'haste';"], ['marauder', 7, 2, 'e.frenzy = 20;'], ['familiar', 5, 3, "e.mark = 'haste';"], ['familiar', 5, 4, 'e.chill = 4;']])], ['update', 300, 20], ['eval', '(g) => (g.frost = 2)'], ['update', 300, 20], ['eval', lage()]] },
  { name: 'marodeur: auf Stufen und im Wasser', url: '?arena=totenuhr', watch: W, steps: [START, ['eval', stelle(18.5, 21.5, 180)], ['eval', trupp([['marauder', 6], ['marauder', 9, 2], ['familiar', 6, 3], ['familiar', 7, 4], ['marauder', 6, 5]], { sicht: false })], ['update', 700, 20], ['eval', faellt('marauder')], ['update', 200, 10], ['eval', lage()]] },
  { name: 'marodeur: unter Gewölben, durch Mauern', url: '?arena=krypta', watch: W, steps: [START, ['eval', trupp([['marauder', 6], ['marauder', 8, 1.2], ['marauder', 6, 2.4], ['familiar', 8, 3.6], ['marauder', 8, 4.8]])], ['update', 700, 20], ['eval', lage()]] },
  { name: 'marodeur: morsch, und der Spieler fällt', url: url + '&mut=brittle', watch: W, steps: [START, ['eval', trupp([['marauder', 6], ['marauder', 7, 1], ['familiar', 4, 2]], { leben: 0, hp: 20 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['update', 700, 20], ['eval', lage()]] },
  { name: 'marodeur: gegen den Bot', url: '?arena=gruft&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['marauder', 8], ['marauder', 8, 2], ['marauder', 8, 4], ['familiar', 5, 1]], { hp: 0, leben: 14 })], ['frames', 500, 25], ['shot']] },
];
