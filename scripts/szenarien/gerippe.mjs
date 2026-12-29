// Das Gerippe (?zoo=gerippe): Es rennt, bremst, spannt durch und schießt einen Feuerstoß, dann rollt es sich zur Seite und rennt weiter. Jedes zweite Mal fehlt die
// Rolle, und es steht mit rauchendem Lauf da. Wer stehen bleibt, wird getroffen, wer weiterläuft, kaum, wer umkehrt, läuft hinein. Mehrere legen nie zugleich an.
// Dazu das Bild: läuft von allen Seiten und sieht dabei zum Spieler, wirft sich herum, die Augen leuchten (aber nicht durch den Hinterkopf), jeder Tod, wann Kiefer und Fleisch abreißen; betäubt mitten in allem; der Zoo.
import { bis, gilt, lage, ruhe, stelle, trupp } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'kills', 'enemies.length', 'shots.list.length', 'gang.bodies.length', 'rattler.bursts', 'rattler.rolls', 'rattler.lulls', 'hurtLog.salve'];
const START = ['frames', 30, 30],
  RUHE = ['eval', ruhe];
const url = '?arena=gruft';
/** für Fotos: leere Bühne ohne Anzeige (sonst liegt der Titel darüber) */
const schau = '?arena=gruft&zoo=leer&nohud';
const IDLE = '{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }';
const E = 'g.enemies[0]';
const BILD = [['frames', 2, 1], ['shot']];
const einer = (f = '', d = 6, leben = 500) => ['eval', trupp([['rattler', d, 0, f]], { leben })];
/** es legt an / feuert / rollt / steht da */
const LEGT_AN = `${E}.state === 2 && ${E}.act === 1`,
  FEUERT = `${E}.state === 3 && ${E}.volley > 0 && ${E}.volley < 8`,
  ROLLT = `${E}.state === 2 && ${E}.act === 2`,
  STEHT = `${E}.state === 3 && ${E}.act === 3`;
const treff = (dmg, breaker = false, von = 1) => `(g) => { const e = g.enemies[0]; const x = (e.x - g.x) * ${von}, z = (e.z - g.z) * ${von}, l = Math.hypot(x, z) || 1; g.damage(e, ${dmg}, x / l, z / l, e.x, e.y + 0.5, e.z, true, ${breaker}); return [e.state, Math.round(e.hp * 100)]; }`;
/**
 * 24 Feuerstöße aus 6 Schritt. Vor dem ersten Schuss tut der Spieler, was `davor` sagt, danach, was `tut` sagt (mx = Seitschritt, w = -1 oder 1). Wie viele
 * davon trafen ihn mindestens einmal?
 */
const salven = (davor, tut, von, bis) => `(g, h) => {
  const x = g.x, z = g.z;
  let treffer = 0, summe = 0;
  for (let i = 0; i < 24; i++) {
    const w = i & 1 ? 1 : -1;
    g.place(x, z, i * 0.26);
    (${trupp([['rattler', 6, 0, 'e.leapD = 99;']])})(g, h);
    const e = g.enemies[0];
    g.shots.list.length = 0;
    g.pvx = g.pvz = 0;
    const hp = g.hp, vorher = g.rattler.lulls;
    let n = 0;
    for (; n < 600 && (g.rattler.lulls === vorher || g.shots.list.length); n++) {
      g.yaw = Math.atan2(e.z - g.z, e.x - g.x);
      g.update(1 / 60, e.state === 3 ? { ...${IDLE}, ${tut} } : { ...${IDLE}, ${davor} });
    }
    if (n >= 600) throw new Error('kein Feuerstoß');
    if (g.hp < hp) treffer++;
    summe += hp - g.hp;
  }
  g.place(x, z, 0);
  if (treffer < ${von} || treffer > ${bis}) throw new Error('Treffer: ' + treffer + ' von 24, Schaden je Feuerstoß ' + (summe / 24).toFixed(1));
  return [treffer, Math.round((summe / 24) * 10)];
}`;
/** 36 nacheinander, jedes aus einem anderen Keim, auf dieselbe Art gefällt: welche Tode kamen vor? */
const tode = (davor, soll, von = 1, f = '') => `(g, h) => {
  const idle = ${IDLE};
  const sah = new Set();
  for (let i = 0; i < 36; i++) {
    (${trupp([['rattler', 5, 0, `e.cool = 1e3;${f}`]], { leben: 0 })})(g, h);
    g.gang.bodies.length = 0;
    const e = g.enemies[0];
    e.seed = i * 0.61;
    delete e.fig;
    for (let n = 0; n < 25; n++) g.update(1 / 60, idle);
    ${davor}
    (${treff(1e6, false, von)})(g);
    const b = g.gang.bodies.at(-1);
    if (!b || e.state !== 4) throw new Error('es steht noch: ' + e.state);
    if (b.worn !== e.fig.bare) throw new Error('falsch gekleidet: ' + b.move + ' ' + b.worn);
    sah.add(b.move);
    for (let n = 0; n < 110; n++) g.update(1 / 60, idle);
    if (b.t < 1 || !b.down || Number.isNaN(b.x + b.z)) throw new Error('es fällt nicht: ' + b.move);
  }
  const fehlt = ${JSON.stringify(soll)}.filter((m) => !sah.has(m));
  if (fehlt.length || sah.size > ${soll.length}) throw new Error('erwartet: ' + ${JSON.stringify(soll)} + ', gesehen: ' + [...sah]);
  return [...sah].sort();
}`;
const lauf = (wenn) => `e.cool = 0; for (let n = 0; n < 600 && !(${wenn.replaceAll(E, 'e')}); n++) g.update(1 / 60, idle);`;
const TOT = (m) => ['eval', gilt(`g.gang.bodies.at(-1).move === '${m}'`)];
const benommen = (wann) => [einer('e.leapD = 0;'), ['eval', bis(wann)], ['eval', `(g, h) => { h.call('brood.stun', ${E}, 0.6); return ${E}.state; }`], ['update', 3, 1], ['eval', gilt(`${E}.state === 1 && ${E}.daze > 0 && !g.shots.list.some((s) => s.life > 1.28)`)], ...BILD, ['eval', bis(`${E}.daze <= 0`)], ['update', 2, 1], ['eval', gilt(`${E}.volley === 0`)], ['eval', bis(LEGT_AN)], ['eval', bis(FEUERT)]];

export default [
  {
    name: 'gerippe: rennen, anlegen, feuern, rollen – und beim nächsten Mal stehen bleiben',
    url,
    watch: W,
    steps: [
      START,
      RUHE,
      einer('e.cool = 0.6; e.leapD = 0;', 7),
      ['eval', bis(`${E}.fig?.gait === 'rennen'`)],
      ['eval', bis(LEGT_AN)],
      ['eval', gilt('g.shots.list.length === 0')],
      ['eval', bis(`${E}.volley > 0`)],
      ['eval', gilt(`Math.hypot(${E}.vx, ${E}.vz) < 0.5`)],
      ['eval', bis(ROLLT)],
      ['eval', gilt('g.rattler.bursts === 1 && g.rattler.rolls === 1 && g.rattler.lulls === 0')],
      ['eval', `(g) => { const e = ${E}; g.__x = [e.x, e.z]; return 0; }`],
      ['eval', bis(`${E}.state === 1`)],
      ['eval', gilt(`Math.hypot(${E}.x - g.__x[0], ${E}.z - g.__x[1]) > 1.8`)],
      ['eval', bis(LEGT_AN)],
      ['eval', bis(STEHT)],
      ['eval', gilt('g.rattler.bursts === 2 && g.rattler.rolls === 1 && g.rattler.lulls === 1')],
      ['update', 40, 10],
      ['eval', gilt(`${STEHT} && Math.hypot(${E}.vx, ${E}.vz) < 0.2`)],
      ['eval', bis(`${E}.state === 1`)],
      ['eval', bis('g.rattler.rolls === 2', 900)],
      ['eval', lage()],
    ],
  },
  { name: 'gerippe: Rolle und Lücke wechseln sich ab', url, watch: W, steps: [START, RUHE, einer(), ['update', 3600, 200], ['eval', gilt('g.rattler.bursts >= 12 && g.rattler.lulls >= 5 && g.rattler.rolls >= 4 && Math.abs(g.rattler.rolls - g.rattler.lulls) <= g.rattler.bursts * 0.4', '[g.rattler.bursts, g.rattler.rolls, g.rattler.lulls]')]] },
  { name: 'gerippe: wer stehen bleibt, wird getroffen', url, watch: W, steps: [START, RUHE, ['eval', salven('', '', 23, 24)]] },
  { name: 'gerippe: wer in Bewegung bleibt, kaum', url, watch: W, steps: [START, RUHE, ['eval', salven('mx: w', 'mx: w', 0, 2)]] },
  { name: 'gerippe: wer losläuft, sobald es knallt, meist auch nicht', url, watch: W, steps: [START, RUHE, ['eval', salven('', 'mx: w', 0, 12)]] },
  { name: 'gerippe: wer im Feuerstoß umkehrt, läuft hinein', url, watch: W, steps: [START, RUHE, ['eval', salven('mx: w', 'mx: e.volley > 6 ? w : -w', 8, 24)]] },
  { name: 'gerippe: es rollt aus dem Fadenkreuz und ist dabei zu treffen', url, watch: W, steps: [START, RUHE, ...[-0.04, 0.04].flatMap((off) => [einer('e.leapD = 0;'), ['eval', bis(`${E}.volley === 1`)], ['eval', `(g) => { const e = ${E}; g.yaw = Math.atan2(e.z - g.z, e.x - g.x) + ${off}; return 0; }`], ['eval', bis(ROLLT)], ['update', 20, 5], ['eval', gilt(`(() => { const e = ${E}; const w = Math.atan2(e.z - g.z, e.x - g.x) - g.yaw; return Math.sign(Math.atan2(Math.sin(w), Math.cos(w))) === ${-Math.sign(off)} && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) > 0.12; })()`)], ['eval', treff(1)], ['eval', gilt(`${E}.hp === 499 && ${ROLLT}`)], ...BILD])] },
  { name: 'gerippe: mehrere legen nie zugleich an', url, watch: W, steps: [START, RUHE, ['eval', trupp([['rattler', 6], ['rattler', 7, 0.8], ['rattler', 6, -0.8], ['rattler', 7, 2]])], ['eval', `(g) => { const was = new Map(); let last = -9, n = 0, enger = 9; for (let k = 0; k < 2400; k++) { g.update(1 / 60, ${IDLE}); for (const e of g.enemies) { const legt = e.state === 2 && e.act === 1; if (legt && !was.get(e)) { enger = Math.min(enger, g.time - last); last = g.time; n++; } was.set(e, legt); } } if (n < 12 || enger < 0.45) throw new Error(n + ' mal angelegt, engster Abstand ' + enger); return [n, Math.round(enger * 100)]; }`], ['eval', lage()]] },
  { name: 'gerippe: auf Stufen und im Wasser', url: '?arena=totenuhr', watch: W, steps: [START, ['eval', stelle(18.5, 21.5, 180)], ['eval', trupp([['rattler', 6], ['rattler', 8, 2], ['rattler', 7, 4]], { sicht: false })], ['update', 1200, 40], ['eval', gilt('g.rattler.bursts > 2 && g.enemies.every((e) => !Number.isNaN(e.x + e.y + e.z))')], ['eval', lage()]] },
  { name: 'gerippe: rollt nicht in Mauern und nicht in die Glut', url: '?arena=hoelle', watch: W, steps: [START, ['eval', trupp([['rattler', 5, 0, 'e.leapD = 0;'], ['rattler', 6, 1.2, 'e.leapD = 0;'], ['rattler', 6, 2.4, 'e.leapD = 0;'], ['rattler', 7, 3.6, 'e.leapD = 0;']])], ['eval', `(g) => { for (let k = 0; k < 2400; k++) { g.update(1 / 60, ${IDLE}); for (const e of g.enemies) { if (e.type !== 'rattler') continue; e.leapD = Math.min(e.leapD, 0.5); if (g.arena.isSolid(e.x, e.z) || (e.state === 2 && e.act === 2 && g.arena.inLava(e.x, e.z))) throw new Error('steckt fest: ' + e.x + ' ' + e.z); } } return g.rattler.rolls; }`], ['eval', gilt('g.rattler.rolls > 5')], ['eval', lage('rattler')]] },
  { name: 'gerippe: wo zum Rollen kein Platz ist, bleibt es stehen', url: '?arena=krypta', watch: W, steps: [START, ['eval', trupp([['rattler', 5, 0, 'e.leapD = 0;'], ['rattler', 6, 1.2, 'e.leapD = 0;'], ['rattler', 6, 2.4, 'e.leapD = 0;'], ['rattler', 7, 3.6, 'e.leapD = 0;']])], ['eval', `(g) => { for (let k = 0; k < 2400; k++) { g.update(1 / 60, ${IDLE}); for (const e of g.enemies) { if (e.type !== 'rattler') continue; e.leapD = Math.min(e.leapD, 0.5); if (g.arena.isSolid(e.x, e.z) || (e.state === 2 && e.act === 2 && g.arena.inLava(e.x, e.z))) throw new Error('steckt fest: ' + e.x + ' ' + e.z); } } return g.rattler.rolls; }`], ['eval', gilt('g.rattler.lulls > 20 && g.rattler.rolls < g.rattler.lulls / 4')], ['eval', lage('rattler')]] },
  { name: 'gerippe: betäubt beim Anlegen, im Feuerstoß, in der Rolle, in der Lücke', url, watch: W, steps: [START, RUHE, ...[LEGT_AN, FEUERT, ROLLT].flatMap(benommen), ...benommen(STEHT).map((s, i) => (i ? s : einer('e.leapD = 99;')))] },
  { name: 'gerippe: Raserei, Hast und Raureif', url, watch: W, steps: [START, RUHE, ['eval', trupp([['rattler', 7, 0, "e.mark = 'haste';"], ['rattler', 7, 2, 'e.frenzy = 20;'], ['rattler', 6, 4, 'e.chill = 4;']])], ['update', 400, 20], ['eval', '(g) => (g.frost = 2)'], ['update', 300, 20], ['eval', lage()]] },
  { name: 'gerippe: die Rotte', url, watch: W, steps: [START, ['eval', "(g) => { g.hp = g.maxHp = 1e6; g.enemies.length = 0; return g.squads.send('trommel'); }"], ['update', 60, 20], ['eval', gilt("g.enemies.filter((e) => e.type === 'rattler').length === 3 && g.enemies.some((e) => e.banner)")], ['update', 900, 30], ['eval', gilt('g.rattler.bursts > 3')]] },
  { name: 'gerippe: morsch, und der Spieler fällt', url: url + '&mut=brittle', watch: W, steps: [START, ['eval', trupp([['rattler', 6], ['rattler', 7, 1]], { leben: 0, hp: 9 })], ['eval', '(g) => ((g.lives = 0), 0)'], ['update', 700, 20], ['eval', lage()]] },
  { name: 'gerippe: gegen den Bot', url: '?arena=gruft&bot', watch: W, steps: [['frames', 60, 30], ['eval', trupp([['rattler', 8], ['rattler', 8, 2], ['rattler', 8, 4]], { hp: 0, leben: 14 })], ['frames', 500, 25], ['shot']] },
  // ---- das Bild
  {
    name: 'gerippe: läuft, und man sieht es von allen Seiten',
    url: '?arena=sturmfeste&zoo=leer&nohud',
    watch: W,
    steps: [START, RUHE, einer('e.cool = 1e3;'), ...[0, 1, 2, 3].flatMap(() => [['update', 24, 8], ...BILD]), ['eval', `(g) => { const seiten = new Set(); for (let i = 0; i < 1500; i++) { const e = ${E}, f = e.fig; if (i % 150 === 0) { const a = Math.atan2(e.z - g.z, e.x - g.x), r = [2.4, 6, 10, 3.4][(i / 150) % 4]; f.px = e.x = g.x + Math.cos(a) * r; f.pz = e.z = g.z + Math.sin(a) * r; e.wheel = -e.wheel; } if (i % 150 === 75) { f.px = e.x = 2 * g.x - e.x; f.pz = e.z = 2 * g.z - e.z; } g.update(1 / 60, ${IDLE}); const a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw; seiten.add(((Math.round((a / Math.PI) * 4) % 8) + 8) % 8); } if (seiten.size < 7) throw new Error('Seiten: ' + [...seiten].sort()); return seiten.size; }`], ...BILD],
  },
  {
    name: 'gerippe: läuft im Bogen, ohne den Spieler aus den Augen zu lassen, und wirft sich herum, wenn es umkehrt',
    url: schau,
    watch: W,
    steps: [START, RUHE, einer('e.cool = 1e3;', 5), ['eval', `(g) => { const gang = {}; let um = 0, vor = -1; for (let i = 0; i < 1500; i++) { const e = ${E}, f = e.fig; e.cool = 1e3; if (i % 100 === 50) { e.wheel = -e.wheel; e.wheelT = 9; } g.update(1 / 60, ${IDLE}); if (!f) continue; gang[f.gait] = (gang[f.gait] ?? 0) + 1; if (f.whirl >= 0 && vor < 0) um++; vor = f.whirl; let a = Math.atan2(g.z - e.z, g.x - e.x) - f.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (f.gait === 'seit' && (f.flees !== a >= 0 || Math.abs(a) > 2.8)) throw new Error('seit: der Spieler steht ' + a.toFixed(2) + ' von ihm, flees ' + f.flees); } if (!(gang.seit > 300) || !(gang.wirbel > 60) || um < 5) throw new Error('Gang: ' + JSON.stringify(gang) + ', herum: ' + um); return [gang.seit, gang.wirbel, um]; }`], ['eval', bis(`${E}.fig.gait === 'seit'`)], ...BILD, ['eval', `(g) => (${E}.wheel = -${E}.wheel)`], ['eval', bis(`${E}.fig.gait === 'wirbel'`, 5)], ...[0, 1, 2, 3].flatMap(() => [['update', 6, 2], ...BILD])],
  },
  {
    name: 'gerippe: legt an, die Augen glühen auf, feuert, rollt, steht da',
    url: schau,
    watch: W,
    steps: [START, RUHE, einer('e.leapD = 0;', 5), ['eval', bis(LEGT_AN)], ...[0, 1, 2, 3].flatMap(() => [['update', 9, 3], ...BILD]), ['eval', gilt(`${E}.fig.cue === 1`)], ['eval', bis(FEUERT)], ...[0, 1, 2, 3].flatMap(() => [['update', 3, 1], ...BILD]), ['eval', bis(ROLLT)], ...[0, 1, 2, 3].flatMap(() => [['update', 8, 4], ...BILD]), ['eval', bis(STEHT, 900)], ...[0, 1].flatMap(() => [['update', 16, 8], ...BILD])],
  },
  { name: 'gerippe: mit der Hälfte seiner Kraft reißen ihm Kiefer und Fleisch ab', url: schau, watch: W, steps: [START, RUHE, einer('e.cool = 1e3;', 4, 6), ['update', 20, 10], ['eval', treff(2)], ['update', 4, 1], ['eval', gilt(`!${E}.fig.bare`)], ...BILD, ['eval', treff(2)], ['update', 2, 1], ['eval', gilt(`${E}.fig.bare && g.gang.bodies.filter((b) => b.move === 'hut').length === 1`)], ...[0, 1, 2].flatMap(() => [...BILD, ['update', 10, 5]]), ['eval', treff(1)], ['update', 2, 1], ['eval', gilt('g.gang.bodies.length === 1')], ['update', 700, 100], ['eval', gilt('g.gang.bodies.length === 0')]] },
  { name: 'gerippe: im Laufen gefällt', url: schau, watch: W, steps: [START, ['eval', tode('', ['todD', 'todK', 'todM', 'todR', 'todS'])], ...BILD] },
  { name: 'gerippe: von hinten gefällt', url: schau, watch: W, steps: [START, ['eval', tode('', ['todD', 'todK', 'todS'], -1, ' e.def = { ...e.def, speed: 0 };')], ...BILD] },
  { name: 'gerippe: im Feuerstoß gefällt, schießt es weiter', url: schau, watch: W, steps: [START, ['eval', tode(lauf(FEUERT), ['todM', 'todR'])], ...BILD] },
  { name: 'gerippe: in der Rolle gefällt, fällt es auseinander', url: schau, watch: W, steps: [START, ['eval', tode(`e.leapD = 0; ${lauf(ROLLT)} for (let n = 0; n < 6; n++) g.update(1 / 60, idle);`, ['todS'])], ...BILD] },
  { name: 'gerippe: ohne Fleisch gefällt, brennend gefällt', url: schau, watch: W, steps: [START, ['eval', tode(`(${treff(4)})(g); for (let n = 0; n < 40; n++) g.update(1 / 60, idle);`, ['todD', 'todK', 'todM', 'todR', 'todS'])], ['eval', tode('e.burn = 2;', ['todK', 'todS'])], ...BILD] },
  { name: 'gerippe: gesprengt', url: schau, watch: W, steps: [START, RUHE, einer('e.cool = 1e3;', 5, 6), ['update', 30, 10], ['eval', treff(1e6, true)], TOT('todX'), ...[0, 1, 2, 3].flatMap(() => [['update', 12, 4], ...BILD])] },
  { name: 'gerippe: jeder Tod aus der Nähe, bis er weg ist', url: schau, watch: W, steps: [START, ...['todR', 'todK', 'todD', 'todS', 'todM'].flatMap((m) => [RUHE, einer('e.cool = 1e3;', 4, 6), ['update', 30, 10], ['eval', treff(1e6)], ['eval', `(g) => { const b = g.gang.bodies.at(-1); b.move = '${m}'; b.t = 0; return Math.round(b.end * 100); }`], ...[0, 1, 2].flatMap(() => [['update', 24, 8], ...BILD]), ['update', 620, 62], ['eval', gilt('g.gang.bodies.length === 0')]])] },
  { name: 'gerippe: erstarrt gefällt', url: schau, watch: W, steps: [START, ['eval', "(g) => (g.giveCore('frost'), g.core)"], einer('e.chill = 5;', 5, 0), ['update', 10, 5], ['eval', treff(1e6)], ['eval', gilt('g.gang.bodies.length === 0 && g.cores.shatters.length === 1')], ['update', 60, 10]] },
  { name: 'gerippe: führt im Zoo alles vor', url: '?arena=gruft&zoo=gerippe&nohud', watch: ['enemies.length'], steps: [['frames', 600, 50], ['shot']] },
];
