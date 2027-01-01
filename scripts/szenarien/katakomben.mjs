// Die Katakomben – und was für jedes Level aus Stationen gilt: Jede Station steht für sich (kein Weg hinaus, solange die Gitter unten sind),
// vom Start zu Fuß erreicht man ihren Altar, ihr Ausgang führt in die nächste. Der Sog zieht nur ganz unten, und nur dort kann man stürzen.
import { gilt, halten, ruhe } from './lib/trupp.mjs';

const W = ['stations.at', 'sog.on', 'leere.falls', 'hp', 'x', 'y', 'z'];
const START = ['frames', 20, 20];
const BILD = [['frames', 2, 1], ['shot']];
const LETZTE = 8;

/** zu Fuß vom Start dieser Station: reicht der Weg bis neben den Altar – und mit offenem Gitter bis zum Start der nächsten? */
const wege = `(g) => {
  const A = g.arena, S = g.stations, n = S.at, hier = S.now, weiter = S.list[n + 1], feld = new Int16Array(A.w * A.h);
  const nah = (o) => { let d = -1; for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) { const v = feld[Math.floor(o.z + z) * A.w + Math.floor(o.x + x)]; if (v >= 0 && (d < 0 || v < d)) d = v; } return d; };
  if (A.collides(hier.start.x, hier.start.z, 0.3) || A.inPit(hier.start.x, hier.start.z)) throw new Error('am Start kann keiner stehen');
  A.fillField(feld, hier.start.x, hier.start.z, true);
  const altar = nah(hier.altar);
  if (altar < 0) throw new Error('kein Weg zum Altar');
  if (!weiter) return [altar];
  if (nah(weiter.start) >= 0) throw new Error('das Gitter hält nicht');
  A.fillField(feld, hier.start.x, hier.start.z, true, A.hard);
  const hinaus = nah(weiter.start);
  if (hinaus < 0) throw new Error('kein Weg in die nächste Station');
  return [altar, hinaus];
}`;

export default [
  ...Array.from({ length: LETZTE }, (_, k) => ({
    name: `katakomben: Station ${k + 1}`,
    url: `?arena=katakomben&bot&station=${k + 1}`,
    watch: W,
    steps: [START, ['eval', gilt(`g.stations.at === ${k} && g.sog.on === ${k + 1 === LETZTE}`, '[g.stations.at, g.sog.on]')], ['eval', wege]],
  })),
  {
    name: 'katakomben: über den Rand',
    url: `?arena=katakomben&bot&station=${LETZTE}`,
    watch: W,
    steps: [
      START, ['eval', ruhe], ['eval', '(g) => { g.enemies.length = 0; g.hp = g.maxHp = 100; g.sog.next = 1e9; g.place(80, 26, -Math.PI / 2); return 0; }'],
      ['eval', halten(100, 'mz: 1')], ...BILD, ['update', 120, 20],
      ['eval', gilt('g.leere.falls >= 1 && g.hp < 100 && g.hp > 0 && !g.arena.inPit(g.x, g.z)', '[g.leere.falls, g.hp]')],
    ],
  },
];
