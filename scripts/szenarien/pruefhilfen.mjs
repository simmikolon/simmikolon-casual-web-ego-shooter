// Die Prüfhilfen in der Adresse (README, „Hilfen zum Testen“): jeder Schalter einmal, auch mit krummen Werten und in
// Verbindungen, die der Rauchtest nicht fährt – die Grafikschau (?debug=art), die Testschalter für Segen, Kern, Waffe,
// Brut und Welle, ?sim ohne Zahl und mit ?verlauf, ?at, ?gitter und &nohud.
import { gilt } from './lib/trupp.mjs';

const watch = ['perks.vamp', 'perks.ward', 'onlyCore', 'arms.kind', 'arms.only', 'arms.none', 'arms.up', 'director.only', 'thief.seen', 'squads.sent', 'rules.mutLog.length|director.mutLog.length', 'choice.length'];
const BILD = [['frames', 1, 1], ['shot']];
const ist = (wenn, wert) => ['eval', gilt(wenn, wert)];
/** eine Partie mit Bot bzw. ein Zoo: ein paar Bilder der Schleife, dann muss gelten, wozu der Schalter da ist */
const fall = (url, wenn = 'g.time >= 0', wert = '1', nach = []) => ({ name: 'pruefhilfen: ' + url, url, watch, steps: [['frames', 4, 1], ist(wenn, wert), ...nach, ['frames', 20, 10], ...BILD] });
const sim = (url) => ({ name: 'pruefhilfen: ' + url, url, watch, steps: [['frames', 2, 2]] });
const ARTEN = "[...new Set(g.enemies.map((e) => e.type))].sort().join()";

/** die Grafikschau: jede Leinwand mit Größe, Stil und Inhalt */
const schau = (url, wie) => ({
  name: 'pruefhilfen: ' + url,
  url,
  bereit: "document.querySelectorAll('body > canvas').length > 1",
  steps: [
    ['eval', `() => { let sum = 0; const alle = [...document.querySelectorAll('body > canvas')]; const c2 = alle.filter((c) => c.id !== 'game'); for (const c of c2) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i++) sum = (Math.imul(sum, 31) + d[i]) | 0; } if (!(${wie})) throw new Error('andere Schau: ' + c2.length); return [c2.length, sum, c2.slice(0, 3).map((c) => [c.width, c.height, c.style.cssText]), document.body.style.cssText, document.documentElement.style.cssText, document.querySelectorAll('br').length, document.getElementById('game')?.style.display ?? null, 'game' in window, '__neongruft' in window && !!window.__neongruft]; }`],
    ['shot'],
    ['eval', '() => [document.body, document.documentElement].map((e) => ((e.scrollTop = 1e6), e.scrollTop > 0))'],
    ['shot'],
  ],
});

export default [
  schau('?debug=art', 'c2.length > 10'),
  schau('?debug=art&zoom=2&je=4&ab=163', 'c2.length > 10 && c2[0].width === 4 * c2[0].height'),
  schau('?debug=art&spr=ping&zoom=3', "c2.length > 1 && !document.querySelector('br')"),

  // ---- Segen, Kern, Waffe
  fall('?arena=gruft&bot&perk=vamp,ward,vamp,quatsch', 'g.perks.vamp === 2 && g.perks.ward === 1', 'g.perkList.join()'),
  fall('?arena=gruft&zoo&perk=vamp', '!g.perks.vamp'),
  fall('?arena=gruft&bot&kern=saw', "g.onlyCore === 'saw' && g.core === 'saw'", '[g.core, g.coreT]'),
  fall('?arena=gruft&zoo&kern=blast', "g.onlyCore === 'blast' && g.core === 'blast'", '[g.core, g.coreT]'),
  fall('?arena=gruft&waffen=alt&bot&kern=quatsch&waffe=quatsch', '!g.onlyCore && g.arms.kind === null && g.arms.only === null'),
  fall('?arena=gruft&waffen=alt&bot&waffe=plasma', "g.arms.kind === 'plasma' && g.arms.only === 'plasma'"),
  fall('?arena=gruft&waffen=alt&zoo=leer&waffe=chainsaw', "g.arms.kind === 'chainsaw' && g.arms.up === 1"),
  fall('?arena=gruft&waffen=alt&bot&waffe=aus&t=3', 'g.arms.none && g.arms.kind === null'),

  // ... und was kommen darf, gilt schon beim Vorspulen
  fall('?arena=gruft&waffen=alt&bot&t=60&kern=arc&waffe=rocket&nur=imp', "Object.keys(g.coreLog).join() === 'arc' && Object.keys(g.arms.log).join() === 'rocket' && Object.keys(g.brood.spawnLog).join() === 'imp'", '[JSON.stringify(g.coreLog), JSON.stringify(g.arms.log), JSON.stringify(g.brood.spawnLog)]'),
  // (in einer Schwarm-Welle kommen immer Schädel, darum andere Arten)
  fall('?arena=gruft&waffen=alt&bot&t=60&ohne=imp,leaper&waffe=aus', 'g.kills > 0 && !g.brood.spawnLog.imp && !g.brood.spawnLog.leaper && Object.keys(g.arms.log).length === 0', 'JSON.stringify(g.brood.spawnLog)'),

  // ---- Brut und Welle
  fall('?arena=gruft&bot&nur=toad&t=2', "g.director.only === 'toad'", ARTEN, [['update', 600, 200], ist("g.enemies.some((e) => e.type === 'toad')", ARTEN)]),
  fall('?arena=gruft&bot&nur=lord', '!g.director.only'),
  fall('?arena=krypta&bot&ohne=grunt,skull,thief,quatsch', '[...g.director.banned].join() === "grunt,skull,thief"', '[...g.director.banned].join()', [['update', 900, 300], ist("g.enemies.length > 0", ARTEN)]),
  fall('?arena=gruft&bot&dieb', 'g.thief.seen === 1'),
  // (früh in der Welle: es kommt nur eine Rotte, die noch ganz hineinpasst)
  fall('?arena=gruft&bot&welle=8&t=4&rotte', 'g.squads.sent > 0', '[g.squads.sent, g.squads.last]'),
  fall('?arena=beinhaus&bot&t=8&rotte=wache', 'g.squads.sent === 1', ARTEN),
  fall('?arena=gruft&bot&welle=8&t=4&rotte=quatsch', 'g.squads.sent > 0', '[g.squads.sent, g.squads.last]'),
  fall('?arena=gruft&bot&t=6&elite', 'g.enemies.some((e) => e.mark)', 'g.enemies.map((e) => e.mark).join()'),
  fall('?arena=gruft&bot&t=6&elite=shield', "g.enemies.filter((e) => e.mark).length > 0 && g.enemies.every((e) => !e.mark || e.mark === 'shield')", 'g.enemies.map((e) => e.mark).join()'),
  fall('?arena=gruft&bot&t=12&mut=dark&perk=ward&elite=hex&dieb&rotte=spuk', 'g.squads.sent === 1 && g.thief.seen === 1', 'g.enemies.map((e) => e.type + e.mark).join()'),
  fall('?arena=gruft&bot&mut=quatsch&hurt', 'g.hp < g.maxHp'),
  fall('?arena=gruft&zoo&hurt&segen&boss', '!g.choice && g.hp === g.maxHp'),
  fall('?arena=gruft&zoo&mut=gold&elite=haste', "g.enemies.filter((e) => e.mark === 'haste').length === 4", 'g.enemies.map((e) => e.mark).join()'),
  fall('?arena=labor&zoo=lord&strahl', '!!g.lab.cutter'),
  fall('?arena=labor&zoo=lord&strahl=heiss', '!!g.lab.cutter'),
  fall('?arena=labor&bot&strahl', '!g.lab.cutter'),

  // ---- Wetter und Alarm: ohne Zahl die Vorgabe, in der falschen Arena nichts
  fall('?arena=sturmfeste&bot&front', 'g.storm.dueIn > 0', '[g.storm.dueIn, g.storm.left]', [['frames', 160, 40]]),
  fall('?arena=frostwarte&bot&whiteout', 'g.snow.left > 11', 'g.snow.left', [['frames', 160, 40]]),
  fall('?arena=hoelle&bot&funkensturm', 'g.hell.dueIn > 0', '[g.hell.dueIn, g.hell.left]', [['frames', 160, 40]]),
  fall('?arena=labor&bot&alarm', 'g.lab.lockPhase > 0', 'g.lab.lockPhase', [['frames', 160, 40]]),
  fall('?arena=klamm&bot&nebel', 'g.mist.phase > 0 && g.mist.holdSecs === 15', 'g.mist.warnSecs', [['frames', 160, 40]]),
  fall('?arena=walstatt&bot&totenlicht', 'g.fanal.dueIn > 0', '[g.fanal.dueIn, g.fanal.left]', [['frames', 160, 40]]),
  fall('?arena=gruft&bot&front&whiteout&funkensturm&totenlicht&siegel=zu', '!(g.storm.dueIn > 0) && !(g.hell.dueIn > 0) && !(g.fanal.dueIn > 0)'),
  fall('?arena=frostwarte&bot&siegel=auf', 'g.arena.gates.length > 0', '[g.seals.now, g.arena.gates.map((t) => t.closed).join()]'),

  // ---- Segenswahl, Fürst, Vorspulen
  fall('?arena=gruft&bot&segen', "h.mode() === 'choice' && g.choice.length === 3", 'g.choice.join()', [['frames', 60, 20], ist("h.mode() === 'choice'")]),
  fall('?arena=krypta&bot&boss&t=9&hurt&segen', "h.mode() === 'choice' && g.boss !== null"),

  // ---- Zoo ohne Monster (auch wenn nach &at die Zeit noch weiterläuft)
  fall('?arena=gruft&zoo=leer', 'g.enemies.length === 0 && g.pickups.length === 0', 'JSON.stringify(g.brood.spawnLog)'),
  fall('?arena=klamm&zoo=leer&at=14,54', 'g.enemies.length === 0 && g.time > 0.7', 'JSON.stringify(g.brood.spawnLog)'),
  fall('?arena=hoelle&zoo=brocken', 'g.enemies.length === 0 && g.hell.meteors.length === 4', 'JSON.stringify(g.brood.spawnLog)'),

  // ---- Platz, Gitter, ohne HUD
  fall('?arena=gruft&zoo=leer&at=20,22', 'g.x === 20 && g.z === 22', '[g.x, g.z, g.yaw]'),
  fall('?arena=gruft&zoo&at=16,27,-90', 'g.x === 16 && g.z === 27 && Math.abs(g.yaw + Math.PI / 2) < 1e-9'),
  fall('?arena=gruft&zoo&at=16', 'g.x !== 16'),
  fall('?arena=gruft&zoo&at=16,quatsch', 'g.x !== 16'),
  fall('?arena=klamm&zoo=leer&at=64,54,90&nohud', 'g.z === 54 && g.time > 0.7', '[g.x, g.z, g.yaw, g.time]'),
  // (im Titel rauscht der Wasserfall und raunt der Nebel wie im Spiel, nur leiser; am Startplatz hört man beide nicht)
  fall('?arena=stufenstadt&at=22,1', "h.mode() === 'title' && g.fallVol > 0.5", 'g.fallVol'),
  fall('?arena=klamm&at=14,54', "h.mode() === 'title' && g.mist.fog > 0.3", 'g.mist.fog'),
  fall('?arena=klamm&at=64,54', "h.mode() === 'title'", '[g.x, g.z, g.yaw, g.time]'),
  fall('?arena=beinhaus&zoo=leer&gitter=zu', 'g.arena.gates.length > 0 && g.arena.gates.every((t) => t.closed && t.pos === 0)', 'g.arena.gates.map((t) => t.pos).join()'),
  fall('?arena=beinhaus&zoo=leer&gitter=auf', 'g.arena.gates.length > 0', 'g.arena.gates.map((t) => t.pos).join()'),
  fall('?arena=gruft&bot&nohud&t=3', "h.did('touch') > 0 && h.texts().length === 0"),
  fall('?arena=gruft&vorab=0&alleLichter&zoo', '!window.__neongruft.r.depthPrepass && !window.__neongruft.r.cullLights'),

  // ---- Balance: ohne Zahl fünf Partien, ohne simmax bis zum Tod, Verlauf je Minute und mit krummem Wert
  sim('?arena=gruft&sim&simmax=6'),
  sim('?arena=beinhaus&stufe=maertyrer&sim=1&turn=0.2&noise=2&cores=0&alt=0&dash=0'),
  sim('?arena=gruft&sim=1&simmax=125&verlauf&perk=thorn&kern=arc&nur=grunt'),
  sim('?arena=krypta&sim=2&simmax=20&verlauf=0&ohne=grunt&waffe=aus'),
  // ... bis zum Tod, und eine Partie, die über die achte Minute hinausgeht (Siegel, Segen, Vorzeichen)
  sim('?arena=gruft&stufe=maertyrer&sim=1&simmax=300&verlauf&turn=0.6&noise=0.8'),
  sim('?arena=frostwarte&stufe=novize&sim=1&simmax=500&verlauf&perk=vamp,vamp'),
  sim('?arena=gruft&sim=1&simmax=5&bot&zoo=leer&at=20,30,45&waffe=rocket'),
];
