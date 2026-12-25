// Werkstatt für gezeichnete Waffen (docs/waffen-bauen.md): zeigt sie, ohne dass man das Spiel spielen muss. Jede Datei in
// src/art/waffen/, die eine Waffe anlegt (new Handwaffe), findet es von selbst.
//
//   npm run waffe                                alle Waffen: Abläufe, Bilder, Zeit je Bild, Platz im Atlas – und wohin sie zeigen
//   npm run waffe -- bogen <waffe> [ablauf[:von-bis] …]   Kontaktbogen, jeder Ablauf in eigenen Zeilen
//       --zoom 2  --spalten 6  --hell  --name datei
//   npm run waffe -- gif <waffe> [ablauf …]      die Abläufe hintereinander, in Spielgeschwindigkeit
//   npm run waffe -- szene [sekunden]            im Spiel gefilmt: GIF und Kontaktbogen
//       --etage 3  --at 34.5,32,-90  --auch "&visier=1"  (weitere Schalter der Adresse)  --breite 1280
//       --tun "js"   was passiert: g = Spiel, w = Pistole, f = Flinte, m = Maschinenpistole, t = Sekunden, c = Steuerung (c.fire, c.alt, c.swap, c.mz …)
//       --doppel     mit einer Pistole in jeder Hand  --flinte  mit der Flinte in der Hand  --mp  mit der Maschinenpistole
//       --mps        ... mit einer Maschinenpistole in jeder Hand
//       --bilder 30  so viele Augenblicke auf dem Bogen  --von 1.2  erst ab hier filmen  --takt 30  Bilder je Sekunde
//
// <waffe> ist ihr Name (adler). Alles landet in waffe-out/. Für szene braucht es Playwright, wie beim Rauchtest.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { gif, holdClock, png, Sheet } from './lib/bilder.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ART = join(root, 'src', 'art', 'waffen');
const OUT = join(root, 'waffe-out');
/** So groß ist das Bild des Spiels (in Punkten der Zeichnung, also grob), seine Mitte ist der Ursprung der Waffenbilder */
const W = 214,
  H = 120;

const words = [];
const opt = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith('--')) words.push(a);
  else if (['--hell', '--doppel', '--flinte', '--mp', '--mps'].includes(a)) opt[a.slice(2)] = true;
  else opt[a.slice(2)] = process.argv[++i];
}
const [cmd = 'liste', ...rest] = words;
const stop = (msg) => {
  console.error(msg);
  process.exit(2);
};
const save = (name, data) => {
  mkdirSync(OUT, { recursive: true });
  const file = join(OUT, name);
  writeFileSync(file, data);
  console.log(`${file}  (${(data.length / 1e6).toFixed(2)} MB)`);
};

async function withWeapons(fn) {
  const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const list = [];
    for (const f of readdirSync(ART).sort()) {
      if (!readFileSync(join(ART, f), 'utf8').includes('new Handwaffe')) continue;
      for (const w of Object.values(await server.ssrLoadModule(`/src/art/waffen/${f}`))) if (w?.ablauf && w?.bild) list.push(w);
    }
    return await fn(list);
  } finally {
    await server.close();
  }
}
const find = (list, name) => list.find((w) => w.name === name) ?? stop(`Waffe „${name}“ gibt es nicht. Bekannt: ${list.map((w) => w.name).join(', ')}`);
const shade = () => (opt.hell ? [120, 124, 134] : [46, 43, 54]);
/** Bild einer Waffe auf eine Leinwand: (x, y) = wo die Bildmitte liegt */
const put = (s, b, x, y, z = 1) => s.put({ pix: b.pix, ax: 0, ay: 0 }, x + b.x * z, y + b.y * z, z);

function liste(list) {
  for (const w of list) {
    let n = 0,
      area = 0;
    const t = performance.now();
    for (const [name, a] of Object.entries(w.ablauf)) a.bilder.forEach((_, i) => {
      const { pix } = w.bild(name, i);
      n++;
      area += pix.w * pix.h;
    });
    const ms = (performance.now() - t) / n;
    console.log(`${w.name}: ${n} Bilder, ${ms.toFixed(1)} ms je Bild, ${(area / 1e6).toFixed(2)} Mio. Punkte im Atlas`);
    // auf diesen Punkt laufen ihre Kanten zu (Abstand zum Fadenkreuz, in Punkten des Spiels)
    const [yaw, nick] = w.ruhe.r.map((v) => (v * Math.PI) / 180);
    const off = 300 * Math.hypot(Math.tan(yaw), Math.tan(nick) / Math.cos(yaw));
    console.log(`   zeigt ${off.toFixed(0)} Punkte neben das Fadenkreuz${off > 25 ? ' – ZU WEIT, das sieht nach Danebenschießen aus: mit zielen() ausrichten' : ' (gut)'}`);
    for (const [name, a] of Object.entries(w.ablauf)) console.log(`   ${name.padEnd(10)} ${String(a.bilder.length).padStart(2)} Bilder  ${a.ende.toFixed(2)} s`);
  }
}

function bogen(w, rows) {
  const z = +(opt.zoom ?? 4),
    cols = +(opt.spalten ?? 6);
  const cells = (rows.length ? rows : Object.keys(w.ablauf)).map((r) => {
    const [name, span] = r.split(':');
    const a = w.ablauf[name] ?? stop(`${w.name} kennt „${name}“ nicht. Bekannt: ${Object.keys(w.ablauf).join(', ')}`);
    const [from, to] = span ? span.split('-').map(Number) : [0, a.bilder.length - 1];
    return Array.from({ length: (to ?? from) - from + 1 }, (_, i) => w.bild(name, from + i));
  });
  // (der Ausschnitt, in dem sich alles abspielt – unten schneidet der Bildrand ab)
  const all = cells.flat();
  const x0 = Math.min(...all.map((b) => b.x)) - 4,
    x1 = Math.max(...all.map((b) => b.x + b.pix.w)) + 4,
    y0 = Math.min(...all.map((b) => b.y)) - 4;
  const cw = (Math.min(x1, W / 2 | 0) - x0) * z,
    ch = (H / 2 - y0) * z;
  const lines = cells.flatMap((c) => Array.from({ length: Math.ceil(c.length / cols) }, (_, i) => c.slice(i * cols, (i + 1) * cols)));
  const s = new Sheet(Math.max(...lines.map((l) => l.length)) * (cw + 4), lines.length * (ch + 4), [16, 15, 20]);
  lines.forEach((l, j) => l.forEach((b, i) => {
    const c = new Sheet(cw, ch, shade());
    put(c, b, -x0 * z, -y0 * z, z);
    for (let y = 0; y < ch; y++) c.d.copy(s.d, ((j * (ch + 4) + y + 2) * s.w + i * (cw + 4) + 2) * 3, y * cw * 3, (y + 1) * cw * 3);
  }));
  return s;
}

function film(w, names) {
  const FPS = 25;
  const frames = [];
  for (const n of names) {
    const a = w.ablauf[n] ?? stop(`${w.name} kennt „${n}“ nicht. Bekannt: ${Object.keys(w.ablauf).join(', ')}`);
    for (let t = 0; t < Math.max(a.ende, 0.3) + 0.24; t += 1 / FPS) {
      const s = new Sheet(W, H, shade());
      put(s, w.bild(n, w.nummer(n, t)), W >> 1, H >> 1);
      frames.push(s);
    }
  }
  return gif(frames, FPS, 4);
}

/** Vorführung, wenn man nichts anderes sagt: ziehen, gezielt schießen, gehen, leer schießen, nachladen, noch einmal */
const SHOW = `
  c.fire = [1, 1.6, 2.1, 2.4, 2.65, 2.9, 3.15, 3.4, 5.4, 5.9].some((s) => t >= s && t < s + 0.05);
  c.mz = t > 1.2 && t < 2 ? 0.7 : 0; c.turn = t > 5 && t < 5.4 ? 0.01 : 0; c.alt = t >= 6.6 && t < 6.63;`;
/** ... und mit der Flinte: holen, dreimal schießen, laden, dabei unterbrechen, zur Pistole und zurück */
const SHOW_FLINTE = `
  c.fire = [1.6, 2.5, 3.2, 6.9].some((s) => t >= s && t < s + 0.05);
  c.mz = t > 1.2 && t < 2 ? 0.7 : 0; c.alt = t >= 4.2 && t < 4.23; c.swap = Math.abs(t - 8.2) < 0.008 || Math.abs(t - 9.4) < 0.008;`;
/** ... und mit der Maschinenpistole: ein Feuerstoß, eine lange Garbe im Schwenk, nachladen, leer schießen */
const SHOW_MP = `
  c.fire = (t >= 1.5 && t < 1.85) || (t >= 2.6 && t < 3.7) || (t >= 5.6 && t < 8.3);
  c.turn = t > 2.6 && t < 3.7 ? Math.sin((t - 2.6) * 5.7) * 0.008 : 0; c.alt = t >= 4.1 && t < 4.13;`;
/** ... und mit zweien: beide zusammen, dann im Feuern nachladen (erst die eine, dann die andere) */
const SHOW_MPS = `
  c.fire = (t >= 1.5 && t < 1.9) || (t >= 2.6 && t < 5.4);
  c.turn = t > 2.6 && t < 5.4 ? Math.sin((t - 2.6) * 4.5) * 0.008 : 0; c.alt = Math.abs(t - 3.2) < 0.008 || Math.abs(t - 4.4) < 0.008;`;
async function szene(sek) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const server = await createServer({ root, logLevel: 'error', server: { port: 5311, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +(opt.breite ?? 1280), height: 720 } });
  let errors = 0;
  const oops = (m) => errors++ < 5 && console.log('Fehler im Spiel: ' + String(m).split('\n').slice(0, 4).join('\n    '));
  page.on('pageerror', (e) => oops(e.stack || e));
  page.on('console', (m) => m.type() === 'error' && oops(m.text()));
  await page.addInitScript(holdClock);
  // (der Zoo hält das Spiel an und schaltet die Menüs ab: weiter geht es nur, wenn wir es sagen)
  await page.goto(`${server.resolvedUrls.local[0]}?modus=turm&etage=${opt.etage ?? 4}&zoo=leer&at=${opt.at ?? '34.5,32,-90'}&debug${opt.auch ?? ''}`);
  await page.waitForFunction(() => window.game?.arena, null, { timeout: 60_000 });
  await page.evaluate(() => window.__hold());
  await page.waitForFunction(() => window.__ready());
  const fps = +(opt.takt ?? 30),
    from = +(opt.von ?? 0);
  await page.evaluate(`(() => {
    const g = window.game, w = g.rules.pistol, f = g.rules.shotgun, m = g.rules.smg, dt = 1 / 60;
    let t = 0;
    w.right.start('ziehen');${opt.doppel ? ' w.pair(true);' : ''}${opt.flinte ? " g.rules.arm('kaliber12');" : ''}${opt.mp || opt.mps ? " g.rules.arm('neun');" : ''}${opt.mps ? " g.rules.arm('neun');" : ''}
    window.__film = (secs) => {
      for (let k = Math.round(secs / dt); k > 0; k--) {
        const c = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false, swap: false };
        g.hp = g.maxHp; g.introT = 0; g.introQueue.length = 0; ${opt.tun ?? (opt.mps ? SHOW_MPS : opt.mp ? SHOW_MP : opt.flinte ? SHOW_FLINTE : SHOW)};
        g.update(dt, c);
        t += dt;
      }
      window.__step(secs * 1000);
    };
  })()`);
  const frames = [];
  if (from > 0) await page.evaluate((s) => window.__film(s), from);
  const count = Math.round((sek - from) * fps);
  for (let i = 0; i < count; i++) {
    const raw = await page.evaluate(([w, h, s]) => {
      window.__film(s);
      const src = document.querySelector('canvas');
      const c = (window.__c ??= new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }));
      c.drawImage(src, 0, 0, w, h);
      const d = c.getImageData(0, 0, w, h).data;
      let out = '';
      for (let i = 0; i < d.length; i += 32768) out += String.fromCharCode(...d.subarray(i, i + 32768));
      return btoa(out);
    }, [854, 480, 1 / fps]);
    const a = Buffer.from(raw, 'base64');
    const f = { w: 854, h: 480, d: Buffer.alloc(854 * 480 * 3) };
    for (let p = 0; p < 854 * 480; p++) a.copy(f.d, p * 3, p * 4, p * 4 + 3);
    frames.push(f);
  }
  await browser.close();
  await server.close();
  const name = opt.name ?? 'szene';
  const most = +(opt.bilder ?? 30);
  if (frames.length > 60) save(`${name}.gif`, gif(frames.filter((_, i) => fps <= 30 || i % 2 === 0), Math.min(fps, 30), 1, 24));
  const step = Math.max(1, Math.ceil(frames.length / most));
  const some = frames.filter((_, i) => i % step === 0);
  const cols = Math.min(+(opt.spalten ?? 5), some.length);
  const sheet = new Sheet(cols * 858, Math.ceil(some.length / cols) * 484, [255, 255, 255]);
  some.forEach((f, i) => {
    for (let y = 0; y < f.h; y++) f.d.copy(sheet.d, ((Math.floor(i / cols) * 484 + 2 + y) * sheet.w + (i % cols) * 858 + 2) * 3, y * f.w * 3, (y + 1) * f.w * 3);
  });
  save(`${name}.png`, png(sheet));
  if (errors) process.exitCode = 1;
}

if (cmd === 'szene') await szene(+(rest[0] ?? 8));
else if (['liste', 'bogen', 'gif'].includes(cmd))
  await withWeapons((list) => {
    if (cmd === 'liste') return liste(list);
    const w = find(list, rest[0] ?? list[0]?.name);
    const name = opt.name ?? `${w.name}-${cmd}`;
    if (cmd === 'bogen') save(`${name}.png`, png(bogen(w, rest.slice(1))));
    else save(`${name}.gif`, film(w, rest.length > 1 ? rest.slice(1) : Object.keys(w.ablauf)));
  });
else stop(`Unbekannt: ${cmd}. Siehe Kopf von scripts/waffe.mjs.`);
