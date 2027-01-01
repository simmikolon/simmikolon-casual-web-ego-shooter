// Balance-Messung: der Autopilot spielt in jeder Arena viele Partien im Zeitraffer (?sim, mit echtem Zufall). Heraus
// kommt je Arena, wie viele Wellen er schafft, wie oft er sie bezwingt (alle Wellen, dann ist die Partie vorbei), wie oft er
// vor dem Ende der achten stirbt (die muss man schaffen, um die nächste Arena zu öffnen), wie lange er lebt und woran er
// Leben verliert.
//
//   npm run balance                       alle Arenen, schwacher Schütze
//   npm run balance -- beinhaus hoelle    nur diese Arenen
//   npm run balance -- --stark            starker Schütze
//   npm run balance -- --n=100            so viele Partien je Arena (Vorgabe 24)
//   npm run balance -- --gegen=<commit>   dazu dasselbe auf einem alten Git-Stand, mit dem Unterschied
//   npm run balance -- --mit='kern=burn&perk=vamp'   weitere Schalter der Adresse; sie gehen dem Schützen vor
//
// Die beiden Schützen sind geeicht. Der schwache (Pilger, höchstens 30 Minuten) stirbt oft genug, dass man
// Unterschiede sieht – mit turn=1.6&noise=0.3 kommt er fast überall durch. Der starke (Templer, höchstens 30 Minuten)
// zeigt, was in den letzten Wellen geschieht. (Alte Stände, deren Arenen kein Ende haben, spielen bis zu dieser Frist weiter:
// ihre Zeiten und Wellen sind dann nicht zu vergleichen.)
//
// Hinter ± steht der Standardfehler. Ein Unterschied unter dem Doppelten davon kann Zufall sein: dann mehr Partien
// spielen. Der Bot ist kein Mensch – was er nicht kann (Deckung suchen, Muster lernen), misst er auch nicht.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';
import { oldStand } from './alter-stand.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ALL = ['gruft', 'krypta', 'beinhaus', 'rabenstein', 'hoelle', 'klamm', 'sonnengrab', 'abstieg', 'zwingburg', 'katakomben'];
/** diese Welle muss man für die nächste Arena schaffen (UNLOCK_WAVE in src/game/data/waves.ts) */
const GOAL = 8;
/** ... auf alten Ständen, die keine geschafften Wellen kennen, waren es so viele Sekunden */
const GOAL_OLD = 180;
/** Partien je Seitenaufruf */
const BATCH = 4;

const args = process.argv.slice(2);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const wanted = args.filter((a) => !a.startsWith('--'));
const odd = [...wanted.filter((a) => !ALL.includes(a)), ...args.filter((a) => a.startsWith('--') && !/^--(stark|n=\d+|gegen=.+|mit=.+)$/.test(a))];
if (odd.length) {
  console.error(`unbekannt: ${odd.join(' ')}\nnode scripts/balance.mjs [${ALL.join(' ')}] [--stark] [--n=<Partien>] [--gegen=<commit>] [--mit=<Schalter>]`);
  process.exit(2);
}
const arenas = wanted.length ? wanted : ALL;
const n = Math.max(2, Number(opt('n') ?? 24));
const shooter = args.includes('--stark') ? 'stufe=templer&simmax=1800' : 'stufe=pilger&turn=1.2&noise=0.45&simmax=1800';
// (bei doppelten Schaltern gilt der erste)
const query = [opt('mit'), shooter].filter(Boolean).join('&');

/** Baut einen Stand und liefert ihn aus. */
const serve = async (name, dir) => {
  const outDir = join(root, 'smoke-out', 'balance-' + name);
  mkdirSync(outDir, { recursive: true });
  await build({ root: dir, logLevel: 'error', build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: 5000 } });
  const server = await preview({ root: dir, logLevel: 'error', build: { outDir }, preview: { port: 4300, strictPort: false } });
  return { name, server, url: server.resolvedUrls.local[0], runs: Object.fromEntries(arenas.map((a) => [a, []])) };
};
let old = null;
try {
  if (opt('gegen')) old = oldStand(root, opt('gegen'));
} catch {
  console.error('kein Commit: ' + opt('gegen'));
  process.exit(2);
}
const stands = [...(old ? [await serve(old.sha, old.dir)] : []), await serve('jetzt', root)];

const browser = await chromium.launch();
const fails = [];

/** Spielt k Partien und liest sie aus der Zeile „SIM …“, die das Spiel am Ende meldet. */
const play = async (stand, arena, k) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
  try {
    const text = await new Promise((done, fail) => {
      page.on('console', (m) => m.text().startsWith('SIM ') && done(m.text()));
      page.on('pageerror', fail);
      setTimeout(() => fail(new Error('keine Antwort nach fünf Minuten')), 300_000).unref();
      page.goto(`${stand.url}?arena=${arena}&sim=${k}&${query}`, { waitUntil: 'commit' }).catch(fail);
    });
    for (const line of text.split('\n').slice(1)) {
      const t = line.match(/ t=(\d+)s/);
      if (!t) continue;
      const hurt = (line.match(/ schaden=(\S+)/)?.[1] ?? '').split(',').map((p) => p.split(':'));
      const waves = line.match(/ geschafft=(\d+)/);
      stand.runs[arena].push({ t: Number(t[1]), waves: waves ? Number(waves[1]) : null, won: / bezwungen /.test(line), miss: waves ? Number(waves[1]) < GOAL : Number(t[1]) < GOAL_OLD, kills: Number(line.match(/ kills=(\d+)/)?.[1] ?? 0), hurt: hurt.filter((p) => p.length === 2) });
    }
  } catch (e) {
    fails.push(`${stand.name}, ${arena}: ${e.message.split('\n')[0]}`);
  }
  await page.close();
};

// ---- Auswertung
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const err = (v) => Math.sqrt(mean(v.map((x) => (x - mean(v)) ** 2)) / Math.max(1, v.length - 1));
const clock = (s) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
const early = (r) => r.map((x) => (x.miss ? 100 : 0));
const lives = (r) => r.map((x) => x.t);
/** Unterschied zweier Messreihen mit seinem Standardfehler */
const delta = (a, b, unit) => {
  const d = mean(b) - mean(a);
  const e = Math.hypot(err(a), err(b));
  return `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(0)} ±${e.toFixed(0)}${unit}${e > 0 && Math.abs(d) > 2 * e ? ' (deutlich)' : ''}`;
};

const wide = Math.max(...stands.map((s) => s.name.length));
const show = (a) => {
  for (const s of stands) {
    const r = s.runs[a];
    const head = `${a.padEnd(12)}${stands.length > 1 ? s.name.padEnd(wide + 2) : ''}`;
    if (r.length < 2) {
      console.log(head + 'keine Ergebnisse');
      continue;
    }
    const sums = {};
    for (const x of r) for (const [k, v] of x.hurt) sums[k] = (sums[k] ?? 0) + Number(v);
    const all = Object.values(sums).reduce((x, y) => x + y, 0) || 1;
    const top = Object.entries(sums).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${k} ${Math.round((100 * v) / all)} %`);
    const sorted = lives(r).sort((x, y) => x - y);
    console.log(
      `${head}lebt ${clock(mean(lives(r)))} ±${err(lives(r)).toFixed(0)} s (${clock(sorted[0])} bis ${clock(sorted.at(-1))}), ${r[0].waves === null ? '' : `schafft ${mean(r.map((x) => x.waves)).toFixed(1)} Wellen, bezwingt sie zu ${Math.round(100 * mean(r.map((x) => (x.won ? 1 : 0))))} %, `}Ziel verfehlt: ${mean(early(r)).toFixed(0).padStart(2)} ±${err(early(r)).toFixed(0)} %, ` +
        `${(r.reduce((x, y) => x + y.kills, 0) / (sorted.reduce((x, y) => x + y, 0) / 60)).toFixed(0)} Kills/min | Schaden: ${top.join(', ')}`,
    );
  }
  const [x, y] = stands.map((s) => s.runs[a]);
  if (y && x.length > 1 && y.length > 1) console.log(`${''.padEnd(12)}${'Unterschied'.padEnd(wide + 2)} lebt ${delta(lives(x), lives(y), ' s')}, Ziel verfehlt: ${delta(early(x), early(y), ' %')}`);
};

// ---- Lauf: jede Arena erscheint, sobald sie (und jede vor ihr) fertig ist
console.log(`${args.includes('--stark') ? 'starker' : 'schwacher'} Schütze, ${n} Partien je Arena (${query})\n`);
const t0 = Date.now();
const jobs = arenas.flatMap((a) => Array.from({ length: Math.ceil(n / BATCH) }, (_, i) => stands.map((s) => [s, a, Math.min(BATCH, n - i * BATCH)])).flat());
const total = jobs.length;
const left = Object.fromEntries(arenas.map((a) => [a, jobs.filter((j) => j[1] === a).length]));
let shown = 0;
await Promise.all(
  Array.from({ length: Math.min(8, availableParallelism()) }, async () => {
    while (jobs.length) {
      const job = jobs.shift();
      await play(...job);
      left[job[1]]--;
      while (shown < arenas.length && left[arenas[shown]] === 0) show(arenas[shown++]);
    }
  }),
);
await browser.close();
for (const s of stands) await s.server.close();

const got = stands.reduce((k, s) => k + arenas.reduce((m, a) => m + s.runs[a].length, 0), 0);
const want = n * arenas.length * stands.length;
for (const f of fails) console.log('Fehler: ' + f);
console.log(`\n${got}/${want} Partien in ${((Date.now() - t0) / 1000).toFixed(0)} s (${total} Seitenaufrufe)`);
process.exit(got < want ? 1 : 0);
