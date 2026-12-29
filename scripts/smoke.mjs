// Rauchtest für Umbauten: lädt jede Arena im Browser, spielt sie mit dem Bot im Zeitraffer und
// zeichnet ein paar Bilder. Zufall (Math.random) und Uhr (performance.now, requestAnimationFrame) sind
// festgelegt – derselbe Code liefert also bei jedem Lauf exakt dieselben Spielstände.
//
//   npm run smoke            prüft gegen scripts/smoke-baseline.json
//   npm run smoke -- --update  schreibt die Grundlinie neu (nur nach einer gewollten Verhaltensänderung!)
//   npm run smoke -- labor   nur Fälle, deren Name „labor“ enthält
//   npm run smoke -- --abdeckung  dazu: welche Zeilen in keinem Fall laufen (smoke-out/abdeckung.txt)
//
// Geprüft wird:
//   - keine Fehler in der Konsole oder als Ausnahme
//   - keine NaN/Infinity im Spielstand
//   - Spielstände gleichen der Grundlinie (Zeitraffer und nach dem Zeichnen) – jede Abweichung heißt:
//     das Verhalten hat sich geändert
//   - Bilder gleichen der Grundlinie – nur auf demselben Rechner (Browser, System), sonst nur gespeichert
//
// Die Bilder landen in smoke-out/ zum Ansehen.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { collect, report } from './abdeckung.mjs';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright fehlt: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = join(root, 'scripts', 'smoke-baseline.json');
const OUT = join(root, 'smoke-out');
const args = process.argv.slice(2);
const update = args.includes('--update');
const cover = args.includes('--abdeckung');
const filter = args.filter((a) => !a.startsWith('--'));

const ARENAS = ['gruft', 'krypta', 'beinhaus', 'stufenstadt', 'sturmfeste', 'frostwarte', 'hoelle', 'labor', 'klamm'];
/** was in der jeweiligen Arena zusätzlich gleich losgehen soll */
const EVENTS = {
  sturmfeste: '&front',
  frostwarte: '&whiteout',
  hoelle: '&funkensturm',
  labor: '&alarm&strahl',
  klamm: '&nebel',
};

/** @type {{ name: string; url: string; kind: 'sim' | 'render'; frames?: number }[]} */
const CASES = [];
for (const a of ARENAS) {
  // Zeitraffer: sechs Minuten Spiel mit dem Bot ab Welle 4 – Mechaniken der Arena, der erste Fürst, die Pause, die Wellen danach
  CASES.push({ name: `sim-${a}`, kind: 'sim', url: `?arena=${a}&sim=1&simmax=360&verlauf=30&welle=4` });
  // Zeichnen: vorgespult in den Kampf mit dem Fürsten, die Mechanik der Arena läuft
  CASES.push({ name: `bild-${a}`, kind: 'render', frames: 90, url: `?arena=${a}&bot&boss&t=40${EVENTS[a] ?? ''}` });
}
CASES.push({ name: 'sim-gruft-maertyrer', kind: 'sim', url: '?arena=gruft&stufe=maertyrer&sim=1&simmax=300&verlauf=30' });
// Finsternis in einer Arena ohne finstere Räume: die Lichter erlöschen, die drei Köpfe der Taschenlampe gehen an
CASES.push({ name: 'bild-finsternis', kind: 'render', frames: 90, url: '?arena=gruft&bot&t=20&mut=dark' });
// Das Ende einer Arena: das Tor am Altar steht offen, der Bot macht sich auf den Weg
CASES.push({ name: 'bild-tor', kind: 'render', frames: 60, url: '?arena=krypta&bot&sieg=4' });
CASES.push({ name: 'titel', kind: 'render', frames: 60, url: '?' });
CASES.push({ name: 'zoo-gruft', kind: 'render', frames: 30, url: '?arena=gruft&zoo' });
CASES.push({ name: 'zoo-neu', kind: 'render', frames: 30, url: '?arena=krypta&zoo=neu' });
CASES.push({ name: 'zoo-waffen', kind: 'render', frames: 30, url: '?arena=beinhaus&zoo=waffen' });
CASES.push({ name: 'zoo-lord', kind: 'render', frames: 60, url: '?arena=stufenstadt&zoo=lord' });
CASES.push({ name: 'zoo-male', kind: 'render', frames: 30, url: '?arena=gruft&zoo=male' });
CASES.push({ name: 'zoo-glut', kind: 'render', frames: 30, url: '?arena=krypta&zoo=glut' });
CASES.push({ name: 'zoo-blitz', kind: 'render', frames: 30, url: '?arena=sturmfeste&zoo=blitz' });
CASES.push({ name: 'zoo-brocken', kind: 'render', frames: 30, url: '?arena=hoelle&zoo=brocken' });
CASES.push({ name: 'zoo-grauen', kind: 'render', frames: 30, url: '?arena=beinhaus&zoo=grauen' });
CASES.push({ name: 'zoo-wichte', kind: 'render', frames: 30, url: '?arena=krypta&zoo=wichte' });
CASES.push({ name: 'zoo-schwarm', kind: 'render', frames: 30, url: '?arena=hoelle&zoo=schwarm' });
CASES.push({ name: 'zoo-ghul', kind: 'render', frames: 30, url: '?arena=gruft&zoo=ghul' });
CASES.push({ name: 'zoo-koloss', kind: 'render', frames: 30, url: '?arena=gruft&zoo=koloss' });
CASES.push({ name: 'zoo-rippenmaul', kind: 'render', frames: 30, url: '?arena=gruft&zoo=rippenmaul' });
CASES.push({ name: 'zoo-speier', kind: 'render', frames: 30, url: '?arena=gruft&zoo=speier' });
CASES.push({ name: 'zoo-blaehling', kind: 'render', frames: 30, url: '?arena=gruft&zoo=blaehling' });
CASES.push({ name: 'zoo-irrlicht', kind: 'render', frames: 30, url: '?arena=gruft&zoo=irrlicht' });
CASES.push({ name: 'zoo-haescher', kind: 'render', frames: 30, url: '?arena=gruft&zoo=haescher' });
CASES.push({ name: 'zoo-wicht', kind: 'render', frames: 30, url: '?arena=gruft&zoo=wicht' });
CASES.push({ name: 'zoo-feuerteufel', kind: 'render', frames: 30, url: '?arena=gruft&zoo=feuerteufel' });
CASES.push({ name: 'waffen-kerne', kind: 'render', frames: 90, url: '?arena=frostwarte&bot&t=20&waffe=rocket&kern=pull&perk=vamp,thorn&mut=swarm&elite&rotte' });
// Turmsturm, der zweite Modus: alle Etagen im Zeitraffer (samt Aufzug, Verstärkung und Schlössern), je ein Bild aus dem Kampf,
// sein Titel und die Bande im Zoo
CASES.push({ name: 'sim-turm', kind: 'sim', url: '?modus=turm&sim=1&simmax=540&verlauf=30' });
CASES.push({ name: 'bild-turm0', kind: 'render', frames: 90, url: '?modus=turm&etage=0&bot&t=16' });
CASES.push({ name: 'bild-turm1', kind: 'render', frames: 90, url: '?modus=turm&etage=1&bot&t=14' });
CASES.push({ name: 'bild-turm2', kind: 'render', frames: 90, url: '?modus=turm&etage=2&bot&t=16' });
CASES.push({ name: 'bild-turm3', kind: 'render', frames: 90, url: '?modus=turm&etage=3&bot&t=16' });
CASES.push({ name: 'bild-turm4', kind: 'render', frames: 90, url: '?modus=turm&etage=4&bot&t=16' });
CASES.push({ name: 'bild-flinte', kind: 'render', frames: 90, url: '?modus=turm&etage=1&bot&flinte&t=7' });
CASES.push({ name: 'bild-mp', kind: 'render', frames: 90, url: '?modus=turm&etage=1&bot&mp&t=3' });
CASES.push({ name: 'bild-mps', kind: 'render', frames: 90, url: '?modus=turm&etage=1&bot&mp=2&t=3' });
CASES.push({ name: 'titel-turm', kind: 'render', frames: 60, url: '?modus=turm' });
// Überfall, der dritte Modus: das ganze Haus im Zeitraffer, je Abteil ein Bild aus dem Kampf, sein Titel
CASES.push({ name: 'sim-ueberfall', kind: 'sim', url: '?modus=ueberfall&sim=1&simmax=540&verlauf=30' });
for (const n of [1, 2, 3, 4, 5]) CASES.push({ name: `bild-ueberfall${n}`, kind: 'render', frames: 90, url: `?abteil=${n}&bot&t=18` });
CASES.push({ name: 'titel-ueberfall', kind: 'render', frames: 60, url: '?modus=ueberfall' });
CASES.push({ name: 'zoo-bande', kind: 'render', frames: 30, url: '?arena=gruft&zoo=bande' });

const SEED = 0x5eed;

/** läuft vor jedem Skript der Seite: fester Zufall, Uhr und Bildtakt in unserer Hand */
const INIT = `(() => {
  let s = ${SEED} >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let now = 1000;
  performance.now = () => now;
  let q = [];
  window.requestAnimationFrame = (cb) => (q.push(cb), q.length);
  window.cancelAnimationFrame = () => {};
  window.__frames = (n) => {
    for (let i = 0; i < n; i++) {
      now += 1000 / 60;
      const run = q;
      q = [];
      for (const cb of run) cb(now);
    }
  };
})();`;

/** Spielstand der laufenden Partie, gerundet – als Fingerabdruck */
const SNAPSHOT = () => {
  const g = window.game;
  if (!g) return null;
  const r = (v) => (typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v);
  const bad = [];
  const scan = (o, path, depth) => {
    if (depth > 2 || o === null || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'number' && Number.isNaN(v)) bad.push(path + k);
      else if (Array.isArray(v)) v.slice(0, 50).forEach((x, i) => scan(x, `${path}${k}[${i}].`, depth + 1));
    }
  };
  scan(g, '', 0);
  const en = g.enemies.filter((e) => e.state !== 4);
  return {
    nan: bad.slice(0, 10),
    stand: {
      t: r(g.time),
      score: g.score,
      kills: g.kills,
      wave: g.wave,
      hp: r(g.hp),
      pos: [r(g.x), r(g.y), r(g.z), r(g.yaw)],
      level: g.level,
      alive: g.alive,
      dead: g.dead,
      gegner: en.length,
      gegnerSumme: r(en.reduce((s, e) => s + e.x * 1.3 + e.z * 0.7 + e.hp * 0.1, 0)),
      pickups: g.pickups.length,
      boss: !!g.boss,
    },
  };
};

const server = await createServer({ root, logLevel: 'error', server: { port: 5199, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const machine = `${process.platform}-${process.arch}-chromium${browser.version()}`;
mkdirSync(OUT, { recursive: true });

const old = existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')) : null;
const sameMachine = old?.rechner === machine;
const result = { rechner: machine, faelle: {} };
const fails = [];
const notes = [];

const runCase = async (c) => {
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  if (cover) await page.coverage.startJSCoverage({ resetOnNavigation: false });
  const errors = [];
  const logs = [];
  page.on('pageerror', (e) => errors.push(String(e.stack || e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
    else logs.push(m.text());
  });
  const sep = c.url.includes('?') && c.url.length > 1 ? '&' : '?';
  await page.goto(`${base}${c.url}${c.url === '?' ? 'debug' : sep + 'debug'}`, { waitUntil: 'load', timeout: 300_000 });
  const out = {};
  if (c.kind === 'sim') {
    await page.waitForFunction(() => document.title === 'SIMDONE', null, { timeout: 300_000 });
    const sim = logs.find((l) => l.startsWith('SIM '));
    if (!sim) errors.push('keine SIM-Ausgabe');
    out.sim = sim ?? null;
  } else {
    await page.evaluate((n) => window.__frames(n), c.frames);
    const snap = await page.evaluate(SNAPSHOT);
    if (snap?.nan.length) errors.push('NaN im Spielstand: ' + snap.nan.join(', '));
    out.stand = snap?.stand ?? null;
    const png = await page.screenshot();
    writeFileSync(join(OUT, c.name + '.png'), png);
    out.bild = createHash('sha1').update(png).digest('hex').slice(0, 16);
  }
  if (cover) collect(await page.coverage.stopJSCoverage());
  await ctx.close();
  return { errors, out };
};

const todo = CASES.filter((c) => !filter.length || filter.some((f) => c.name.includes(f)));
const t0 = Date.now();
let next = 0;
const worker = async () => {
  while (next < todo.length) {
    const c = todo[next++];
    const t = Date.now();
    let res;
    try {
      res = await runCase(c);
    } catch (e) {
      res = { errors: [String(e)], out: {} };
    }
    result.faelle[c.name] = res.out;
    const want = old?.faelle?.[c.name];
    const msgs = [...res.errors.map((e) => 'Fehler: ' + e.split('\n').slice(0, 4).join('\n    '))];
    if (!update && want) {
      if (JSON.stringify(want.sim) !== JSON.stringify(res.out.sim)) msgs.push(`Zeitraffer weicht ab\n    vorher:  ${want.sim}\n    jetzt:   ${res.out.sim}`);
      if (JSON.stringify(want.stand) !== JSON.stringify(res.out.stand)) msgs.push(`Spielstand weicht ab\n    vorher:  ${JSON.stringify(want.stand)}\n    jetzt:   ${JSON.stringify(res.out.stand)}`);
      if (want.bild && want.bild !== res.out.bild) {
        if (sameMachine) msgs.push(`Bild weicht ab (smoke-out/${c.name}.png)`);
        else notes.push(`${c.name}: Bild anders – anderer Rechner, wird nicht gewertet`);
      }
    } else if (!update && !want) notes.push(`${c.name}: neu, keine Grundlinie`);
    const ok = msgs.length === 0;
    console.log(`${ok ? 'ok  ' : 'FEHL'} ${c.name.padEnd(22)} ${((Date.now() - t) / 1000).toFixed(1)}s`);
    for (const m of msgs) console.log('     ' + m);
    if (!ok) fails.push(c.name);
  }
};
await Promise.all(Array.from({ length: 3 }, worker));
await browser.close();
await server.close();

for (const n of notes) console.log('hinweis: ' + n);
if (cover) console.log(`abdeckung: ${report(root, OUT, ['rauchtest', ...filter].join('-'))} Zeilen ganz oder teilweise nie gelaufen – smoke-out/abdeckung.txt`);
if (update) {
  // nur die gelaufenen Fälle ersetzen, die übrigen bleiben stehen
  // (Bilder von einem anderen Rechner taugen hier nicht zum Vergleich: die fallen weg)
  const kept = Object.fromEntries(Object.entries(old?.faelle ?? {}).map(([k, v]) => [k, sameMachine ? v : { ...v, bild: undefined }]));
  const merged = { rechner: machine, faelle: { ...kept, ...result.faelle } };
  merged.faelle = Object.fromEntries(Object.keys(merged.faelle).sort().map((k) => [k, merged.faelle[k]]));
  writeFileSync(BASE, JSON.stringify(merged, null, 2) + '\n');
  console.log(`Grundlinie geschrieben: ${todo.length} Fälle`);
}
console.log(`${todo.length - fails.length}/${todo.length} ok in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
process.exit(fails.length && !update ? 1 : 0);
