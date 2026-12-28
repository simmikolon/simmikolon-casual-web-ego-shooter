// Rotten: alle Arten ziehen ein, der Tross marschiert am Bannerträger (auch um Ecken, über Stufen, hüpfend),
// das Zeichen (Angriff, Nähe, Treffer, Zeit), der Bannerträger fällt zuerst oder zuletzt; Male am Tross;
// die Regie schickt eine und ab Welle 12 zwei, unter einem Fürsten wartet sie.
import { lage, gilt } from './lib/trupp.mjs';

const W = ['hp', 'dead', 'score', 'enemies.length', 'squads.sent|squads', 'squads.routs|routs', 'squads.due|squadIn', 'squads.left|squadLeft', 'director.budget|budget', 'notes.last|popup', 'notes.cards.length|introQueue.length', 'notes.card.title|intro'];
const START = ['frames', 30, 30];
const url = '?arena=gruft&waffen=alt';
const SEND = "h.call('squads.send|sendSquad'";
const kommt = (key, { hp = 1e6, wach = false } = {}) => `(g, h) => {
  ${hp ? `g.hp = g.maxHp = ${hp};` : ''}
  g.enemies.length = 0;
  ${SEND}, ${key ? `'${key}'` : 'undefined'});
  ${wach ? 'for (const e of g.enemies) { e.state = 1; e.t = 0; }' : ''}
  return g.enemies.map((e) => [e.type, Math.round(e.x * 10), Math.round(e.z * 10), !!e.banner, e.escort, e.mark]);
}`;
const zustand = "(g) => g.enemies.map((e) => [e.type, e.state, e.escort, !!e.lead, !!e.pack, Math.round((e.packT ?? 0) * 100), Math.round(e.daze * 100)])";
const faellt = (wen) => `(g) => { const e = g.enemies.find((e) => e.state !== 4 && (${wen})); if (!e) return null; e.lives = 0; g.damage(e, 1e6, 1, 0, e.x, e.y + 0.5, e.z, true); return [e.type, e.state, g.score]; }`;
const ARTEN = ['meute', 'wache', 'spuk', 'gelaeut', 'haufen', 'zug', 'grab', 'albdruck', 'tanz', 'gericht', 'gewimmel', 'brand', 'schwarm'];

export default [
  { name: 'rotten: alle ziehen ein', url, watch: W, steps: [START, ...ARTEN.flatMap((k) => [['eval', kommt(k)], ['update', 50, 25]]), ['frames', 2, 1], ['shot'], ['eval', zustand]] },
  { name: 'rotten: Einzug über Stufen, mit Malen', url: '?arena=stufenstadt', watch: W, steps: [START, ['eval', "(g) => (typeof g.lord === 'object' ? (g.lord.kills = 6) : (g.bossKills = 6))"], ...['spuk', 'zug', 'gewimmel', 'schwarm', 'haufen'].flatMap((k) => [['eval', kommt(k)], ['update', 120, 30]]), ['eval', zustand]] },
  { name: 'rotten: der Tross marschiert', url, watch: W, steps: [START, ['eval', kommt('zug')], ['update', 400, 20], ['eval', zustand], ['frames', 2, 1], ['shot'], ['eval', kommt('haufen')], ['update', 600, 20], ['eval', zustand]] },
  { name: 'rotten: hinter Mauern', url: '?arena=klamm', watch: W, steps: [START, ['eval', kommt('gelaeut')], ['update', 1000, 25], ['eval', zustand]] },
  { name: 'rotten: Zeit um', url, watch: W, steps: [START, ['eval', kommt('zug', { wach: true })], ['eval', "(g) => { const L = g.enemies.find((e) => e.pack); L.packT = 13.5; return !!L; }"], ['update', 120, 5], ['eval', zustand]] },
  { name: 'rotten: Zeichen durch Nähe und Treffer', url, watch: W, steps: [START, ['eval', kommt('tanz', { wach: true })], ['eval', "(g) => { const e = g.enemies.find((e) => e.escort); e.x = g.x + 3; e.z = g.z; return e.type; }"], ['update', 60, 5], ['eval', kommt('zug', { wach: true })], ['eval', "(g) => { const e = g.enemies.find((e) => e.escort); g.damage(e, 1, 1, 0, e.x, e.y + 0.5, e.z, true); return e.escort; }"], ['update', 60, 5], ['eval', kommt('gericht', { wach: true })], ['eval', "(g) => { const e = g.enemies.find((e) => e.pack); g.damage(e, 1, 1, 0, e.x, e.y + 0.5, e.z, true); return e.packT; }"], ['update', 200, 10], ['eval', zustand]] },
  { name: 'rotten: zersprengt', url, watch: W, steps: [START, ['eval', kommt('zug', { wach: true })], ['update', 20, 5], ['eval', faellt('e.pack')], ['update', 40, 5], ['frames', 2, 1], ['shot'], ['eval', zustand], ['update', 200, 10], ['eval', kommt('zug', { wach: true })], ['eval', faellt('e.escort')], ['update', 60, 10], ['eval', faellt('e.pack')], ['eval', zustand], ['update', 200, 10], ['eval', kommt('meute', { wach: true })], ['eval', faellt('e.escort')], ['eval', faellt('e.escort')], ['update', 60, 10], ['eval', faellt('e.pack')], ['update', 60, 10], ['eval', zustand]] },
  { name: 'rotten: irgendeine, der Reihe nach', url: '?arena=gruft&waffen=alt&waffe=aus&bot', watch: W, steps: [START, ['eval', '(g) => (g.wave = 14)'], ...Array(6).fill(0).flatMap(() => [['eval', kommt('')], ['update', 10, 10]])] },
  { name: 'rotten: die Regie schickt sie', url: '?arena=gruft&waffen=alt&bot&welle=11', watch: W, steps: [START, ['eval', '(g) => { g.hp = g.maxHp = 1e6; return g.wave; }'],
    // (der Bot schießt hier nicht: ab und zu fällt etwas, sonst ist für eine Rotte nie Platz)
    ...Array(10).fill(0).flatMap(() => [['update', 300, 50], ['eval', '(g) => { for (const e of g.enemies.filter((e) => e.state === 1 && !e.pack && !e.escort).slice(0, 4)) g.damage(e, 1e6, 1, 0, e.x, e.y + 0.5, e.z, false); return g.enemies.length; }']]),
    ['eval', gilt('g.squads.sent > 0')], ['eval', lage()]] },
  { name: 'rotten: unter dem Fürsten', url: '?arena=gruft&waffen=alt&bot&boss', watch: W, steps: [START, ['eval', '(g) => { g.hp = g.maxHp = 1e6; if (typeof g.squads === "object") g.squads.due = 0.5; else g.squadIn = 0.5; return g.wave; }'], ['update', 500, 20]] },
  { name: 'rotten: gegen den Bot', url: '?arena=krypta&bot', watch: W, steps: [['frames', 60, 30], ['eval', kommt('zug', { hp: 0 })], ['frames', 400, 25], ['eval', kommt('brand', { hp: 0 })], ['frames', 300, 25], ['shot']] },
];
