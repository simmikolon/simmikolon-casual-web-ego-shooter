// Was beim Zeichnen sonst nie vorkommt: das Gebein, in dem es zuckt, und das letzte Aufstehen; der Langfinger, der
// entwischt; der Funke des Sturmfürsten; der Blick des Basilisken im Augenblick des Schlags; Lebenslicht und Segen
// als Beute und über dem Altar; Wimpel, Schildblase und ein Fundstück ohne Waffenangabe. Jeder dieser Fälle prüft
// am Bild selbst (zeigt), ob es zu sehen ist.
//
// Dazu Schaukästen: jede Art in jedem Zustand mit allen Beigaben, jede Beute, jedes Geschoss, jede Lampe – von Hand
// hingestellt und ohne Spielschritt gezeichnet. Was sie zeigen, muss im Spiel nicht vorkommen; es geht nur darum,
// dass jeder Zweig von draw() mit jedem Wert dasselbe an den Renderer gibt – und dass, wenn alles zugleich da ist, die
// Gruppen in derselben Reihenfolge drankommen.
import { bis, licht, ruhe, trupp, zeigt, zumTank } from './lib/trupp.mjs';

const W = ['hp', 'dark', 'moon', 'enemies.length', 'pickups.length', 'shots.list.length|shots.length'];
const START = ['frames', 20, 20];
const BILD = [['frames', 1, 1], ['shot']];
const still = 'e.def = { ...e.def, speed: 0 };';
const url = '?arena=gruft&waffen=alt&bot';

const ARTEN = ['grunt', 'skull', 'spitter', 'bloater', 'brute', 'leaper', 'wraith', 'toad', 'ringer', 'marauder', 'familiar', 'rattler', 'thief', 'revenant', 'alb', 'basilisk', 'banshee', 'flayer', 'imp', 'pyro', 'bat', 'lord'];
const ARENEN = ['gruft', 'krypta', 'beinhaus', 'stufenstadt', 'sturmfeste', 'frostwarte', 'hoelle', 'labor', 'klamm', 'walstatt'];

/** jede Art × Zustand × Uhr × Beigabe, eine nach der anderen vor den Spieler gestellt */
const brut = `(g, h) => {
  const arten = ${JSON.stringify(ARTEN)};
  const EXTRA = [
    () => {},
    (e) => { e.mark = 'shield'; e.ward = 3; e.wardFlash = 1; },
    (e) => { e.mark = 'shield'; e.ward = 1; e.wardFlash = 0.2; e.banner = [0.9, 0.3, 0.2]; },
    (e) => { e.mark = 'haste'; e.frenzy = 5; e.daze = 0.3; },
    (e) => { e.mark = 'hex'; e.chill = 2; e.burn = 0.4; },
    (e) => { e.mark = 'brood'; e.powder = 0.3; e.flash = 0.8; },
    (e) => { e.fuse = 0.1; e.burn = 2; e.sink = 0.7; e.veil = 0.5; },
    (e) => { e.frenzy = 5; e.veil = 1; e.struck = true; e.act = 1; },
    (e) => { e.lives = 1 - e.lives; e.struck = true; e.banner = [0.2, 0.7, 1]; e.daze = 2; e.vy = -1; },
    (e) => { e.act = 2; e.hp = e.maxHp * 0.1; e.vx = -Math.sin(g.yaw) * 2; e.vz = Math.cos(g.yaw) * 2; },
  ];
  let n = 0;
  const sah = new Set();
  const summen = {};
  const boss = g.boss;
  for (const art of arten) {
    g.enemies.length = 0;
    const e = h.call('brood.spawn|spawn', art, g.x + Math.cos(g.yaw) * 3, g.z + Math.sin(g.yaw) * 3);
    const von = { ...e };
    if (art === 'lord') g.boss = e;
    for (let state = 0; state < 8; state++)
      for (const [k, t] of [0.02, 0.12, 0.35, 0.8, 2.3, 2.8].entries())
        for (const [i, extra] of EXTRA.entries()) {
          Object.assign(e, von, { state, t, anim: 0.13 + k * 0.31 + i * 0.17, seed: 1 + i, leapD: art === 'basilisk' ? 0.8 : 0.5, leapT: 0.5 - k * 0.08, leapX: g.x + 1, leapZ: g.z + 1, spawnT: 0.9, dieT: 3 });
          extra(e);
          g.enemies.length = 0;
          g.enemies.push(e);
          h.paint();
          // (gezeichnete Figuren haben keine festen Bilder: da genügt es, dass ihr Zustand sich zeichnen lässt)
          if (e.def.drawn || h.drawn(e.def.frames[0]) || h.drawn(e.def.frames[1]) || h.drawn(e.def.attack)) sah.add(art);
          n++;
        }
    summen[art] = h.picture();
  }
  g.enemies.length = 0;
  g.boss = boss;
  if (sah.size !== arten.length) throw new Error('nie im Bild: ' + arten.filter((a) => !sah.has(a)));
  return [n, sah.size, summen];
}`;

/** alles, was sonst herumliegt und -fliegt, in jedem Alter */
const dinge = `(g, h) => {
  const vx = Math.cos(g.yaw), vz = Math.sin(g.yaw);
  const x = g.x + vx * 3, y = g.y + 0.5, z = g.z + vz * 3;
  const list = (neu, alt) => (typeof g[neu] === 'object' && !Array.isArray(g[neu]) ? g[neu].list : g[alt ?? neu]);
  const omens = g.lord.omens ?? g.omens, globs = g.toad.globs ?? g.globs, puddles = g.toad.puddles ?? g.puddles, hooks = g.flayer.hooks ?? g.hooks;
  let n = 0;
  const summen = [];
  const alle = [];
  const zeig = (liste, dinge) => {
    alle.push([liste, dinge]);
    const da = liste.splice(0);
    for (const d of dinge) { liste.length = 0; liste.push(...[d].flat()); h.paint(); n++; }
    liste.splice(0, liste.length, ...da);
    summen.push(h.picture());
  };
  const ALTER = [0.02, 0.15, 0.4, 0.9, 1.7, 2.6, 3.1];
  // Geschosse der Brut: jede Art allein und gemischt (nur jeder dritte Fluch leuchtet)
  const s = (kind, life = 2, d = 0) => ({ x: x + d, y, z, vx: 0, vy: 0, vz: 0, life, kind, dmg: 1 });
  zeig(list('shots'), [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((k) => [s(k), s(k, 0.7), [s(k), s(1, 1, 0.3), s(2, 1, 0.6), s(k, 1, 0.9)]]));
  zeig(globs, ALTER.map((t) => ({ x, y: y + 1, z, vx: 0, vy: 0, vz: 0, g: 9, tx: x + 1, tz: z, T: 1.5, t, dmg: 1, done: false })));
  // (... und auf die nächste Glut gezielt, wo es welche gibt)
  const A = g.arena;
  let glut = null;
  for (let i = 0; i < A.w * A.h && !glut; i++) if (A.inLava((i % A.w) + 0.5, Math.floor(i / A.w) + 0.5)) glut = { tx: (i % A.w) + 0.5, tz: Math.floor(i / A.w) + 0.5 };
  if (glut) zeig(globs, [0.1, 1.4].map((t) => ({ x, y: y + 1, z, vx: 0, vy: 0, vz: 0, g: 9, ...glut, T: 1.5, t, dmg: 1, done: false })));
  zeig(puddles, ALTER.map((t) => [{ x, y: g.y, z, r: 1.1, t, life: 3.2, rot: t * 2 }, { x: x + 1, y: g.y, z, r: 0.8, t: t / 2, life: 3, rot: 1 }, { x: x - 1, y: g.y, z, r: 0.6, t: 0, life: 3, rot: 2 }]));
  zeig(omens, ALTER.map((t) => [{ x, z, r: 1, t, at: 0.85, dmg: 1 }, { x: x + 1, z, r: 1.15, t, at: 3, dmg: 1 }]));
  // was der Himmel schickt, wo es ihn gibt: Glutbrocken und Brandherde, Blitze – und die Lampe in der Klamm
  if (A.hasEmbers) {
    zeig(g.hell.meteors, ALTER.map((t) => ({ x, z, y: g.y, r: 1.35, t, at: 1.5, dmg: 1, ox: 3, oz: 2, seed: t })));
    zeig(g.hell.blazes, ALTER.map((t) => ({ x: x + 1, y: g.y, z, r: 1, t, life: 3.2, seed: t })));
  }
  const cell = Math.floor(z) * A.w + Math.floor(x);
  if (A.hasStorm) zeig(g.storm.bolts, [0.1, 0.8, 1.05, 1.2].map((t) => ({ x, z, y: g.y, t, at: 1, rod: null, pool: t > 1.1 ? [cell, cell + 1] : [], pts: t < 1 ? null : [[x, g.y, z, x + 0.3, g.y + 3, z, x, g.y + 6, z]], seed: 1 })));
  if (A.hasDark) for (const l of [g.torch, ...(g.torch.lamps ?? [])]) l.glow = 1;
  const dieb = h.call('brood.spawn|spawn', 'thief', x, z + 1);
  dieb.state = 1;
  const o = h.call('brood.spawn|spawn', 'flayer', x, z);
  g.enemies.length = 0;
  zeig(hooks, [0, 1, 2].flatMap((state) => [0.5, 2, 6].map((d) => ({ owner: o, x: x - vx * d, y, z: z - vz * d, vx: 0, vz: 0, state, t: 0.2, blind: 0 }))));
  // Beute: jede Art, jung und kurz vor dem Verschwinden, am Boden, kreisend, zufliegend; jeder Kern, jede Waffe
  const p = (kind, zu = {}) => ({ x, y, z, kind, core: 'split', t: 0.3, ttl: 9, orbit: false, homing: false, ...zu });
  const arten = [...['heart', 'over', 'ward', 'frost', 'life', 'boon', 'arm'].map((k) => [k, {}]), ...['split', 'arc', 'burn', 'frost', 'blast', 'ghost', 'saw', 'pull'].map((core) => ['core', { core }]), ...['shotgun', 'chainsaw', 'launcher', 'plasma', 'rocket'].map((arm) => ['arm', { arm }])];
  zeig(g.pickups, arten.flatMap(([k, zu]) => [p(k, zu), p(k, { ...zu, t: 1.21, orbit: true }), p(k, { ...zu, t: 2.17, ttl: 3 }), p(k, { ...zu, t: 2.3, ttl: 3, homing: true })]));
  zeig(g.pickups, [[p('boon', { orbit: true }), p('core', { orbit: true, core: 'saw' })], [p('core', { orbit: true, core: 'pull' }), p('boon', { orbit: true })]]);
  // was der Spieler verschießt und was die Kerne hinterlassen
  zeig(list('missiles'), [0, 1, 2].flatMap((kind) => ALTER.map((t) => [0, 1, 2, 3].map((d) => ({ x: x + d * 0.2, y, z, vx: 1, vy: 0, vz: 0, t: t + d * 0.05, life: 3, kind, bounces: 0, seed: d, target: null })))));
  zeig(list('blades'), ALTER.map((t) => [0, 1, 2].map((d) => ({ x: x + d * 0.3, y, z, vx: 1, vz: 0, t, life: 9, bounces: 1, cuts: 3, dmg: 1, hits: new Map(), seed: d }))));
  zeig(list('wisps'), ALTER.map((t) => [0, 1, 2, 3].map((d) => ({ x: x + d * 0.3, y, z, vx: 0, vy: 0, vz: 0, t, target: null, seed: d }))));
  zeig(list('vortices'), ALTER.map((t) => [{ x, y: g.y, z, t, life: 3.2, size: 1, seed: 0.4 }, { x: x + 2, y: g.y, z, t: t / 2, life: 1.6, size: 1.6, seed: 2 }]));
  // Spuren und Blitze
  const col = [0.9, 0.5, 0.2];
  zeig(g.decals, [0.01, 0.1, 5, 27, 29.5].map((t) => [0, 1, 2].map((spr) => ({ x: x + spr, y: g.y, z, size: 1 + spr, rot: spr, spr, col, t }))));
  zeig(g.tracers, [0, 0.03, 0.08, 0.1].map((t) => ({ ax: g.x, ay: y, az: g.z, bx: x, by: y + 0.4, bz: z, t, life: 0.1, col, w: 0.03 })));
  zeig(g.arcs, [0, 0.1, 0.2].flatMap((t) => [{ pts: [x, y, z, x + 1, y, z, x + 1, y, z + 1], t, life: 0.2 }, { pts: [x, y, z, x + 1, y, z], t, life: 0.2, col }, { pts: [x, y, z], t, life: 0.2 }]));
  zeig(g.rings, [-0.1, 0, 0.2, 0.5].flatMap((t) => [{ x, z, radius: 5, col, t, life: 0.5, glow: 1.2 }, { x, z, radius: 3, col, t, life: 0.5, glow: 0 }]));
  zeig(g.flashes, [0, 0.1, 0.3].flatMap((t) => [{ x, y, z, radius: 6, col, t, life: 0.3, ball: 1.2 }, { x, y, z, radius: 4, col, t, life: 0.3, ball: 0 }]));
  // Mündungsfeuer: links, rechts, heiß
  const w = g.gun.color !== undefined ? g.gun : g;
  const heat = g.heat;
  for (const muzzle of [1, 0.4, 0]) for (const lat of [-0.2, 0, 0.2]) for (const hz of [0, 0.7]) { w.muzzle = muzzle; w.muzzleLat = lat; g.heat = hz; h.paint(); n++; }
  g.heat = heat;
  // alles zugleich: nur so zählt auch, in welcher Reihenfolge die Gruppen drankommen (Lichter wie Bilder)
  const b = h.call('brood.spawn|spawn', 'lord', x + 1, z);
  g.enemies.length = 0;
  const boss = g.boss;
  g.boss = b;
  Object.assign(b, { state: 1, t: 1 });
  const da = [...new Set(alle.map(([l]) => l))].map((l) => [l, l.splice(0)]);
  const dk = g.dark;
  for (let i = 0; i < 24; i++) {
    for (const [l] of da) l.length = 0;
    for (const [l, d] of alle) l.push(...[d[(i * 5) % d.length], d[(i * 5 + 2) % d.length]].flat());
    g.enemies.push(o, dieb, b);
    w.muzzle = i % 3 ? 0.8 : 0;
    g.dark = i % 4 === 3 ? 0.6 : 0;
    h.paint();
    g.enemies.length = 0;
    n++;
  }
  w.muzzle = 0;
  g.dark = dk;
  g.boss = boss;
  for (const [l, d] of da) l.splice(0, l.length, ...d);
  summen.push(h.picture());
  return [n, summen];
}`;

/** durch die ganze Arena: Lampen, Kristall, Licht und Himmel bei jeder Stimmung, dazu wartet mal ein Kern, mal ein Segen */
const rundgang = `(g, h) => {
  const A = g.arena;
  const von = { x: g.x, z: g.z, y: g.y, eyeY: g.eyeY, yaw: g.yaw, heat: g.heat, dark: g.dark, moon: g.moon, wade: g.wade };
  const alarm = g.lab.alarm, fury = g.hell.fury, zeit = g.time;
  const beute = g.pickups.splice(0);
  const al = A.def.altar;
  const oben = (kind) => ({ x: al.x, y: A.baseAt(al.x, al.z) + 0.8, z: al.z, kind, core: 'arc', t: 0.4, ttl: 1e9, orbit: true, homing: false });
  let n = 0;
  for (let k = 0; k < 40; k++) {
    // feste Stellen, ohne zu würfeln: vor dem Altar, dann quer durch die Karte
    let x = al.x + 4, z = al.z + 0.5;
    for (let i = 0; i < 400 && k; i++) {
      x = 1.5 + ((k * 7.31 + i * 3.77) % (A.w - 3));
      z = 1.5 + ((k * 11.93 + i * 5.13) % (A.h - 3));
      if (!A.collides(x, z, 0.4)) break;
    }
    g.place(x, z, k * 1.3);
    g.time = zeit + k * 0.37;
    g.heat = (k % 5) / 4;
    g.dark = [0, 0.3, 1, 0][k % 4];
    g.moon = [0, 0, 0.5, 1, 0][k % 5];
    g.wade = k % 6 === 5 ? 0.6 : 0;
    g.lab.alarm = [0, 0.002, 0.6, 1][k % 4];
    g.hell.fury = [0, 0.5, 1][k % 3];
    g.pickups.length = 0;
    if (k % 3 === 1) g.pickups.push(oben('core'));
    if (k % 4 === 1) g.pickups.push(oben('boon'));
    h.paint();
    n++;
  }
  g.pickups.splice(0, g.pickups.length, ...beute);
  g.place(von.x, von.z, von.yaw);
  Object.assign(g, von);
  g.lab.alarm = alarm;
  g.hell.fury = fury;
  g.time = zeit;
  h.paint();
  return [n, A.lights.length];
}`;

const gebein = "g.enemies.find((e) => e.type === 'revenant')";
const fallen = "(g) => { for (const e of [...g.enemies]) g.damage(e, 1e6, 1, 0, e.x, e.y + 0.5, e.z, false); return g.enemies.map((e) => [e.state, e.lives]); }";
/** Bilder der nächsten Schritte: beide müssen vorkommen (es flackert) */
const beide = (a, b, n = 20) => `(g, h) => { const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; let p = 0, q = 0; for (let k = 0; k < ${n}; k++) { g.update(1 / 60, idle); h.paint(); if (h.drawn('${a}')) p++; if (h.drawn('${b}')) q++; } if (!p || !q) throw new Error('nur eines von beiden Bildern: ${a} ' + p + ', ${b} ' + q); return [p, q]; }`;

export default [
  {
    name: 'zeichnen: im Gebein zuckt es, dann steht er zum letzten Mal auf',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['revenant', 3, 0, still], ['revenant', 3.4, 0.5, still + " e.mark = 'haste';"], ['revenant', 3.6, -0.5, still + ' e.banner = [0.9, 0.3, 0.2];']])],
      ['eval', fallen],
      ['eval', bis(`${gebein}.state === 7 && ${gebein}.t > 2.3`)],
      ['eval', zeigt(`${licht(2.4, [0.3, 0.8, 0.45])} && !${gebein}.fig.bare`)],
      ...BILD,
      ['eval', bis(`${gebein}.state === 0 && ${gebein}.lives === 0 && ${gebein}.t > 0.05`)],
      ['eval', zeigt(`${gebein}.fig.bare && g.gang.bodies.length === 3`)],
      ...BILD,
      ['eval', bis(`${gebein}.t > ${gebein}.spawnT * 0.6`)],
      ...BILD,
      ['update', 60, 10],
    ],
  },
  {
    name: 'zeichnen: der Langfinger entwischt',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['thief', 3, 0, still + ' e.act = 1; e.fuse = 0.4;']])],
      ['eval', bis("g.enemies[0].state === 4 && g.enemies[0].struck")],
      ['update', 10, 2],
      ['eval', zeigt("g.enemies[0].state === 4 && (h.drawn('thief0') || h.drawn('thief1'))", '(g.notes?.last ?? g.popup)')],
      ...BILD,
      ['update', 30, 3],
    ],
  },
  {
    name: 'zeichnen: der Funke des Sturmfürsten',
    url: '?arena=sturmfeste&bot',
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['grunt', 5]])],
      ['eval', "(g, h) => { h.call('lord.appear|spawnBoss'); const b = g.boss, e = g.enemies[0]; b.x = e.x; b.z = e.z; b.y = e.y; g.enemies = g.enemies.filter((o) => o === b); b.state = 1; b.t = b.cool = 0; return !!(typeof g.lord === 'object' ? g.lord.storm : 1); }"],
      ['eval', bis('(g.shots.list ?? g.shots).some((s) => s.kind === 3)', 1500)],
      // (das Licht hat die Farbe des Fürsten, der ihn wirft; früher hatte es eine eigene)
      ['eval', zeigt(`(${licht(3.2, [0.9, 0.86 * 0.9, 0.3 * 0.9])}) || (${licht(3.2, [0.9, 0.78, 0.2])})`)],
      ...BILD,
      ['update', 90, 5],
    ],
  },
  {
    name: 'zeichnen: der Basilisk schlägt zu',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      // erst auf den Spieler ...
      ['eval', trupp([['basilisk', 6, 0, still]])],
      ['eval', bis('g.enemies[0].state === 2')],
      ['update', 30, 5],
      ...BILD,
      ['eval', bis('g.enemies[0].state === 3 && g.enemies[0].act === 1 && g.enemies[0].struck && g.enemies[0].t < 0.05')],
      ...BILD,
      ['update', 14, 1],
      // ... dann auf den Koloss, der dazwischensteht
      ['eval', trupp([['basilisk', 7, 0, still], ['brute', 4, 0, still]])],
      ['eval', bis('g.enemies[0].state === 3 && g.enemies[0].act === 1 && !g.enemies[0].struck && g.enemies[0].t < 0.05')],
      ...BILD,
      ['update', 14, 1],
    ],
  },
  {
    name: 'zeichnen: Lebenslicht und Segen',
    url,
    watch: [...W, 'rules.souls.now|souls', 'lives'],
    steps: [
      START,
      ['eval', ruhe],
      ['eval', "(g) => { const al = g.arena.def.altar; for (let k = 0; k < 64; k++) { const a = k * 0.0982, x = al.x + Math.cos(a) * 5, z = al.z + Math.sin(a) * 5; if (g.arena.collides(x, z, 0.4) || !g.arena.los(x, z, al.x, al.z, g.arena.shot)) continue; g.place(x, z, a + Math.PI); return [Math.round(x * 10), Math.round(z * 10)]; } throw new Error('kein Blick auf den Altar'); }"],
      ['eval', "(g) => { g.drop('life', g.x + Math.cos(g.yaw + 0.25) * 3, g.z + Math.sin(g.yaw + 0.25) * 3); return g.pickups.length; }"],
      ['eval', beide('candle0', 'candle1')],
      ['eval', zeigt(licht(3.4, [1.1, 0.7, 0.25]))],
      // der Segen über dem Altar: sein Licht, der Kristall nimmt seine Farbe an, die Lichtsäule
      ['eval', '(g) => { if (g.rules) { const s = g.rules.souls; s.now = s.goal; s.check(); } else { g.souls = g.soulGoal; g.checkBoon(); } return g.pickups.map((p) => p.kind); }'],
      ['eval', beide('boon0', 'boon1', 30)],
      ['eval', zeigt(licht(3.8, [0.86, 0.6, 1]))],
      ...BILD,
      ['update', 60, 10],
      // dazu ein Kern: der Kristall wechselt zu dessen Farbe, zwei Lichtsäulen
      ['eval', '(g) => { g.altarCore(); return g.pickups.map((p) => p.kind); }'],
      ['update', 30, 5],
      ...BILD,
      ['eval', '(g) => { const al = g.arena.def.altar; g.place(g.x + (al.x - g.x) * 0.55, g.z + (al.z - g.z) * 0.55, g.yaw); return 1; }'],
      ['update', 40, 1],
    ],
  },
  {
    name: 'zeichnen: Wimpel, Schildblase, Fundstück ohne Waffe',
    url,
    watch: W,
    steps: [
      START,
      ['eval', ruhe],
      ['eval', trupp([['brute', 4, 0, still + ' e.banner = [0.9, 0.3, 0.2];'], ['marauder', 4, 0.5, still + ' e.banner = [0.2, 0.7, 1];'], ['grunt', 3.5, -0.5, still + " e.mark = 'shield'; e.ward = 5;"]])],
      ['eval', beide('banner0', 'banner1', 40)],
      ['eval', '(g) => { const e = g.enemies[2]; g.damage(e, 1, 0, 0, e.x, e.y + 0.5, e.z, true); return [e.ward, e.wardFlash]; }'],
      ['eval', zeigt("g.enemies[2].wardFlash > 0.5 && h.drawn('bubble') === 1")],
      ...BILD,
      ['update', 20, 2],
      ['eval', zeigt("g.enemies[2].wardFlash < 0.5 && h.drawn('bubble') === 1")],
      ['eval', "(g) => { g.drop('arm', g.x + Math.cos(g.yaw + 0.2) * 3, g.z + Math.sin(g.yaw + 0.2) * 3); return g.pickups.length; }"],
      ['eval', zeigt("h.drawn('wi_shotgun') === 1")],
      ...BILD,
    ],
  },
  ...['gruft', 'krypta', 'stufenstadt', 'hoelle'].map((a) => ({ name: 'zeichnen: Schaukasten Brut, ' + a, url: `?arena=${a}&bot`, watch: W, steps: [START, ['eval', ruhe], ['eval', brut]] })),
  { name: 'zeichnen: Schaukasten Fürsten', url, watch: W, steps: [START, ['eval', ruhe], ...['ash', 'hell', 'tech', 'storm'].map((k) => ['eval', `(g, h) => { const L = typeof g.lord === 'object' ? g.lord : g; const von = L.${k}; L.${k} = true; const r = (${brut.replace(JSON.stringify(ARTEN), "['lord']")})(g, h); L.${k} = von; return r; }`])] },
  ...ARENEN.map((a) => ({ name: 'zeichnen: Schaukasten Dinge, ' + a, url: `?arena=${a}&bot`, watch: W, steps: [START, ['eval', ruhe], ...(a === 'labor' ? [['eval', zumTank(3)]] : []), ['eval', dinge], ['eval', '(g) => ((g.flood.level = 0.4), 0)'], ['eval', dinge]] })),
  ...ARENEN.map((a) => ({ name: 'zeichnen: Rundgang ' + a, url: `?arena=${a}&bot`, watch: W, steps: [START, ['eval', ruhe], ['eval', rundgang]] })),
];
