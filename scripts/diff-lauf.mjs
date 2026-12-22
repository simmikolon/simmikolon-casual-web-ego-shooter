// Differenzlauf für Umbauten: dasselbe Szenario auf einem alten Stand und auf dem Arbeitsstand,
// mit festem Zufall und fester Uhr wie im Rauchtest. Gedacht für Zweige, die der Rauchtest nicht
// erreicht (npm run smoke -- --abdeckung zeigt sie). Fertige Szenarien, je Mechanik eines, liegen
// in scripts/szenarien/.
//
//   node scripts/diff-lauf.mjs <szenario.mjs> [alter Stand, Vorgabe HEAD]
//   node scripts/diff-lauf.mjs <szenario.mjs> --selbst   alter Stand zweimal: ist das Szenario stabil?
//   … --zeigen                                           dazu alle Messungen des alten Stands; seine Bildschirmfotos
//                                                        landen in smoke-out/szenarien/
//   … --nur=<text>                                       nur die Fälle, deren Name den Text enthält
//   … --seiten=<n>                                       so viele Browser-Seiten nebeneinander (Vorgabe 4; wer mehrere
//                                                        Szenarien zugleich startet, nimmt 1)
//   … --frisch                                           den alten Stand neu fahren. Sonst gelten seine abgelegten
//                                                        Messungen (smoke-out/laeufe/), solange Szenario, Messcode und
//                                                        Browser dieselben sind: er ändert sich ja nicht mehr
//   … --abdeckung                                        dazu: welche Zeilen des Arbeitsstands in keinem Lauf
//                                                        dran waren, Rauchtest eingerechnet (siehe abdeckung.mjs)
//
// Das Szenario ist ein Modul mit `export default` (ein Szenario oder eine Liste):
//
//   { name: 'flut', url: '?arena=stufenstadt&bot&perk=phoenix', watch: ['flood.level|flood'],
//     store: { auto: 1 },     // gespeicherte Einstellungen, mit denen das Spiel startet (nach Bedarf)
//     steps: [
//       ['eval', (g, h) => { h.call('flood.start|startFlood'); }],  // im Browser, g = window.game
//       ['update', 600, 20],  // 600 Schritte g.update(1/60) ohne Eingabe, alle 20 eine Messung
//       ['frames', 90, 30],   // 90 Bilder der echten Schleife (mit &bot steuert der Bot), alle 30 eine Messung
//       ['shot'],             // Bildschirmfoto (Hash)
//     ] }
//
// h.get / h.call nehmen Pfade mit Alternativen ('neu|alt'), damit dasselbe Szenario vor und nach
// dem Umbau läuft. Jede Messung: Spielstand, die Werte aus watch, eine Prüfsumme über alle Zahlen
// im Spiel (ohne Audio) und eine über alle Töne, die es bis dahin angefordert hat (welcher, womit, in
// welcher Reihenfolge). Am Ende zählt auch, wo die Zufallsfolge steht.

import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';
import { collect, report } from './abdeckung.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const [file, refArg] = args.filter((a) => !a.startsWith('--'));
if (!file) {
  console.error('node scripts/diff-lauf.mjs <szenario.mjs> [alter Stand] [--selbst] [--zeigen] [--nur=<text>] [--seiten=<n>] [--frisch] [--abdeckung]');
  process.exit(2);
}
const self = args.includes('--selbst');
const cover = args.includes('--abdeckung');
const ref = refArg ?? 'HEAD';
const mod = (await import(pathToFileURL(resolve(file)).href)).default;
const only = args.find((a) => a.startsWith('--nur='))?.slice(6);
const scenarios = (Array.isArray(mod) ? mod : [mod]).filter((sc) => !only || (sc.name ?? sc.url).includes(only));
if (!scenarios.length) {
  console.error('kein Fall: ' + only);
  process.exit(2);
}
const shots = join(root, 'smoke-out', 'szenarien');
if (args.includes('--zeigen')) mkdirSync(shots, { recursive: true });

// alter Stand als Kopie (nur die Dateien aus git, node_modules verlinkt)
const sha = execSync(`git rev-parse --short ${ref}`, { cwd: root }).toString().trim();
const oldRoot = join(root, 'smoke-out', 'alt-' + sha);
if (!existsSync(oldRoot)) {
  mkdirSync(oldRoot, { recursive: true });
  execSync(`git archive ${sha} | tar -x -C "${oldRoot}"`, { cwd: root, shell: '/bin/bash' });
  symlinkSync(join(root, 'node_modules'), join(oldRoot, 'node_modules'));
}

const INIT = `(() => {
  let s = ${0x5eed} >>> 0;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let now = 1000; performance.now = () => now;
  let q = [];
  window.requestAnimationFrame = (cb) => (q.push(cb), q.length);
  window.cancelAnimationFrame = () => {};
  window.__frames = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const run = q; q = []; for (const cb of run) cb(now); } };
})();`;

/** Helfer im Browser: Pfade mit Alternativen, Messung, Prüfsumme */
const HELPERS = (watch) => {
  const g = () => window.game;
  const at = (o, path) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), o);
  // jeder Ton geht in eine Prüfsumme ein: im Spielstand hinterlässt er sonst keine Spur
  let snd = 0;
  const heard = {};
  const note = (s) => {
    for (let i = 0; i < s.length; i++) snd = (Math.imul(snd, 31) + s.charCodeAt(i)) | 0;
  };
  const proto = Object.getPrototypeOf(g().sfx);
  for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(proto))) {
    if (k === 'constructor' || typeof d.value !== 'function') continue;
    proto[k] = function (...a) {
      note(k + ':' + a.map((v) => (typeof v === 'number' ? Math.round(v * 1000) : String(v))).join() + ';');
      heard[k] = (heard[k] ?? 0) + 1;
      return d.value.apply(this, a);
    };
  }
  const h = {
    /** wie oft dieser Ton schon angefordert wurde */
    heard: (k) => heard[k] ?? 0,
    get(paths) {
      for (const p of paths.split('|')) {
        const v = at(g(), p);
        if (v !== undefined && (typeof v !== 'object' || v === null)) return v;
      }
      return undefined;
    },
    call(paths, ...args) {
      for (const p of paths.split('|')) {
        const i = p.lastIndexOf('.');
        const self = i < 0 ? g() : at(g(), p.slice(0, i));
        const fn = self?.[i < 0 ? p : p.slice(i + 1)];
        if (typeof fn === 'function') return fn.apply(self, args);
      }
      throw new Error('keine Methode: ' + paths);
    },
    sum() {
      const seen = new Set();
      const st = [g()];
      let acc = 0;
      const add = (v) => {
        if (typeof v === 'number') acc = (acc + (Number.isFinite(v) ? Math.round(v * 1000) : Number.isNaN(v) ? 7 : 11)) | 0;
        else if (typeof v === 'boolean') acc = (acc + (v ? 3 : 0)) | 0;
        else if (v !== null && typeof v === 'object') st.push(v);
      };
      while (st.length) {
        const o = st.pop();
        if (seen.has(o)) continue;
        seen.add(o);
        if (ArrayBuffer.isView(o)) {
          for (let i = 0; i < o.length; i++) add(Number(o[i]));
          continue;
        }
        if (o instanceof Map) {
          for (const [k, v] of o) (add(k), add(v));
          continue;
        }
        if (o instanceof Set) {
          for (const v of o) add(v);
          continue;
        }
        for (const k of Object.keys(o)) if (k !== 'sfx') add(o[k]);
      }
      return acc >>> 0;
    },
    probe() {
      const G = g();
      const r = (v) => Math.round(v * 1e5) / 1e5;
      const en = G.enemies.filter((e) => e.state !== 4);
      return [r(G.time), r(G.hp), r(G.x), r(G.y), r(G.z), r(G.yaw), G.score, G.kills, G.wave, G.dead, G.lives, en.length, r(en.reduce((s, e) => s + e.x * 1.3 + e.z * 0.7 + e.hp * 0.1, 0)), ...watch.map((w) => {
        const v = h.get(w);
        return typeof v === 'number' ? r(v) : v;
      }), h.sum(), snd >>> 0].join(' ');
    },
  };
  window.__h = h;
};

const run = async (browser, base, sc, cover = false, keep = false) => {
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(INIT);
  if (sc.store) await ctx.addInitScript((s) => Object.entries(s).forEach(([k, v]) => localStorage.setItem('neongruft.' + k, String(v))), sc.store);
  const page = await ctx.newPage();
  if (cover) await page.coverage.startJSCoverage({ resetOnNavigation: false });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const url = sc.url.startsWith('?') ? sc.url : '?' + sc.url;
  await page.goto(base + url + '&debug', { waitUntil: 'load', timeout: 120_000 });
  await page.waitForFunction(() => !!window.game, null, { timeout: 60_000 });
  await page.evaluate(`(${HELPERS})(${JSON.stringify(sc.watch ?? [])})`);
  const log = [];
  // (schlägt ein Schritt fehl, zählt das als Fehler dieses Falls – die übrigen Fälle laufen weiter)
  try {
    await steps(page, sc, log, keep);
  } catch (e) {
    errors.push(`Schritt ${log.length ? 'nach ' + log.at(-1).split(' ')[0] : '0'}: ` + String(e.message ?? e).split('\n')[0]);
  }
  if (cover) collect(await page.coverage.stopJSCoverage());
  await ctx.close();
  return { log, errors };
};

const steps = async (page, sc, log, keep) => {
  for (const [i, st] of sc.steps.entries()) {
    const [kind, a, b] = st;
    const tag = `${i}:${kind}`;
    if (kind === 'eval') {
      const r = await page.evaluate(`(${a})(window.game, window.__h)`);
      log.push(`${tag} ${JSON.stringify(r ?? null)} ${await page.evaluate(() => window.__h.probe())}`);
    } else if (kind === 'update' || kind === 'frames') {
      const every = b ?? 20;
      const out = await page.evaluate(
        ([kind, n, every]) => {
          const g = window.game;
          const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };
          const out = [];
          for (let k = 0; k < n; k++) {
            if (kind === 'update') g.update(1 / 60, idle);
            else window.__frames(1);
            if ((k + 1) % every === 0 || k === n - 1) out.push(window.__h.probe());
          }
          return out;
        },
        [kind, a, every],
      );
      out.forEach((p, k) => log.push(`${tag}.${k} ${p}`));
    } else if (kind === 'shot') {
      const png = await page.screenshot({ timeout: 180000 });
      if (keep) writeFileSync(join(shots, `${(sc.name ?? sc.url).replace(/[^\wäöüß]+/gi, '-')}-${i}.png`), png);
      log.push(`${tag} ${createHash('sha1').update(png).digest('hex').slice(0, 16)}`);
    } else throw new Error('unbekannter Schritt: ' + kind);
  }
  log.push('zufall ' + (await page.evaluate(() => [Math.random(), Math.random(), Math.random()].join(' '))));
};

const serve = async (dir, port) => {
  const s = await createServer({ root: dir, logLevel: 'error', server: { port, strictPort: false } });
  await s.listen();
  return s;
};

const sOld = await serve(oldRoot, 5320);
const sNew = self ? sOld : await serve(root, 5330);
const browser = await chromium.launch();
let bad = 0;
/** höchstens so viele Seiten zugleich */
let free = Number(args.find((a) => a.startsWith('--seiten='))?.slice(9)) || 4;
const queue = [];
const page = async (job) => {
  if (free > 0) free--;
  else await new Promise((go) => queue.push(go));
  try {
    return await job();
  } finally {
    if (queue.length) queue.shift()();
    else free++;
  }
};
const store = join(root, 'smoke-out', 'laeufe');
mkdirSync(store, { recursive: true });
/** der alte Stand: gefahren – oder abgelegt, wenn sich nichts geändert hat, wovon seine Messungen abhängen */
const runOld = async (sc) => {
  const keep = args.includes('--zeigen');
  const job = () => page(() => run(browser, sOld.resolvedUrls.local[0], sc, false, keep));
  if (self || keep) return job();
  const key = createHash('sha1').update([sha, browser.version(), sc.url, JSON.stringify([sc.watch, sc.steps.map((st) => st.map(String)), sc.store]), INIT, HELPERS, run, steps].join('\n')).digest('hex').slice(0, 20);
  const at = join(store, `${sha}-${key}.json`);
  if (existsSync(at) && !args.includes('--frisch')) return JSON.parse(readFileSync(at, 'utf8'));
  const res = await job();
  if (!res.errors.length) writeFileSync(at, JSON.stringify(res));
  return res;
};
/** ein Fall auf beiden Ständen; liefert die Zeilen seines Berichts */
const compare = async (sc) => {
  const [a, b] = await Promise.all([runOld(sc), page(() => run(browser, sNew.resolvedUrls.local[0], sc, cover))]);
  const errs = [...a.errors.map((e) => 'alt: ' + e), ...b.errors.map((e) => 'neu: ' + e)];
  const diffs = [];
  for (let i = 0; i < Math.max(a.log.length, b.log.length); i++) if (a.log[i] !== b.log[i]) diffs.push(i);
  const ok = !errs.length && !diffs.length;
  if (!ok) bad++;
  const out = [`${ok ? 'gleich ' : 'ANDERS '} ${sc.name ?? sc.url}  (${a.log.length} Messungen, ${self ? 'alt gegen alt' : sha + ' gegen Arbeitsstand'})`];
  for (const e of errs) out.push('   Fehler ' + e);
  for (const i of diffs.slice(0, 4)) out.push(`   alt: ${a.log[i]}\n   neu: ${b.log[i]}`);
  if (diffs.length > 4) out.push(`   … ${diffs.length - 4} weitere Abweichungen`);
  if (args.includes('--zeigen')) for (const l of a.log) out.push('   ' + l);
  return out;
};
// alle Fälle nebeneinander (so viele, wie Seiten frei sind), der Bericht in ihrer Reihenfolge
const reports = [];
let told = 0;
await Promise.all(
  scenarios.map(async (sc, k) => {
    reports[k] = await compare(sc);
    while (reports[told]) console.log(reports[told++].join('\n'));
  }),
);
console.log(`${scenarios.length - bad}/${scenarios.length} gleich – ${basename(file)}`);
await browser.close();
await sOld.close();
if (!self) await sNew.close();
if (cover) console.log(`abdeckung: ${report(root, join(root, 'smoke-out'), basename(file, '.mjs'))} Zeilen ganz oder teilweise nie gelaufen – smoke-out/abdeckung.txt`);
process.exit(bad ? 1 : 0);
