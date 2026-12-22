// Alb: der Spieler steht und schaut in verschiedene Richtungen, die Albe schleichen an, ihr Hieb trifft,
// sie setzen nach (auch in Raserei: kürzeres Ausholen); enttarnt durch Treffer, Brand, Frost,
// Benommenheit und im Wasser; der Spieler stirbt, während einer ausholt. Ohne &bot läuft die Zeit nur in
// den update-Schritten, die frames danach zeichnen bloß; mit Bot dann Auto-Feuer und Bilder aus der Nähe.
const W = ['alb.t|albT', 'hp', 'dead', 'hurtLog.alb', 'kills'];

// n Albe im Kreis um den Spieler; f(e, i) richtet jeden einzeln her
const albs = (n, r, f = '') => `(g, h) => {
  const A = g.arena;
  g.hp = g.maxHp = 1e6;
  g.enemies.length = 0;
  const out = [];
  for (let i = 0; i < ${n}; i++) {
    const a = g.yaw + i * (6.283 / ${n});
    let x = g.x + Math.cos(a) * ${r}, z = g.z + Math.sin(a) * ${r};
    if (A.isSolid(x, z)) { x = g.x + Math.cos(a) * 1.5; z = g.z + Math.sin(a) * 1.5; }
    if (A.isSolid(x, z)) { x = g.x; z = g.z; }
    const e = h.call('brood.spawn|spawn', 'alb', x, z);
    e.state = 1; e.t = 0; e.hp = e.maxHp = 500; e.cool = 0;
    ${f}
    out.push(Math.round(x * 10), Math.round(z * 10));
  }
  return out;
}`;
const veils = '(g) => g.enemies.filter((e) => e.type === "alb").map((e) => [Math.round(e.veil * 1000), e.state, Math.round(e.fuse * 1000)])';
const turn = '(g) => (g.yaw += 1.6)';

export default [
  {
    name: 'alb: anschleichen, Hieb, nachsetzen',
    url: '?arena=gruft&nur=alb&waffe=aus',
    watch: W,
    steps: [['frames', 30, 30], ['eval', albs(3, 6)], ['update', 60, 10], ['eval', veils], ['frames', 2, 1], ['shot'], ['eval', turn], ['update', 240, 10], ['eval', veils], ['frames', 4, 1], ['shot'], ['eval', turn], ['update', 400, 20], ['eval', veils], ['frames', 2, 1], ['shot']],
  },
  {
    name: 'alb: Raserei (Mal) und Glockenschlag',
    url: '?arena=gruft&nur=alb&waffe=aus',
    watch: W,
    steps: [['frames', 30, 30], ['eval', albs(4, 4, "if (i & 1) e.mark = 'haste'; else e.frenzy = 6;")], ['update', 400, 10], ['eval', veils], ['frames', 2, 1], ['shot']],
  },
  {
    name: 'alb: enttarnt durch Treffer, Brand, Frost, Benommenheit',
    url: '?arena=gruft&nur=alb&waffe=aus',
    watch: W,
    steps: [
      ['frames', 30, 30],
      ['eval', albs(5, 7)],
      ['update', 100, 20],
      ['eval', veils],
      ['eval', '(g) => { const [a, b, c, d] = g.enemies.filter((e) => e.type === "alb"); g.damage(a, 1, 1, 0, a.x, a.y + 0.5, a.z, true); b.burn = 1; c.chill = 1; d.daze = 1; return g.enemies.length; }'],
      ['update', 150, 10],
      ['eval', veils],
      ['frames', 3, 1],
      ['shot'],
    ],
  },
  { name: 'alb: im Wasser', url: '?arena=stufenstadt&nur=alb&waffe=aus', watch: W, steps: [['frames', 30, 30], ['eval', '(g) => { const A = g.arena; for (let z = 1; z < A.h; z++) for (let x = 1; x < A.w; x++) if (A.inWater(x + 0.5, z + 0.5) && !A.isSolid(x + 0.5, z + 0.5)) { g.place(x + 0.5, z + 0.5, 0); return [x, z]; } return null; }'], ['eval', albs(5, 5)], ['update', 400, 20], ['eval', veils], ['frames', 2, 1], ['shot']] },
  { name: 'alb: gegen den Bot', url: '?arena=krypta&bot&nur=alb', watch: W, steps: [['frames', 60, 30], ['eval', albs(4, 5)], ['frames', 90, 15], ['shot'], ['frames', 150, 15], ['eval', veils], ['shot']] },
  {
    name: 'alb: der Spieler fällt',
    url: '?arena=gruft&nur=alb&waffe=aus',
    watch: W,
    steps: [['frames', 30, 30], ['eval', albs(4, 5)], ['update', 60, 20], ['eval', '(g) => { g.lives = 0; g.hp = 1; return g.hp; }'], ['update', 500, 20], ['eval', veils]],
  },
];
