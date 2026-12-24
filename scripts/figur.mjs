// Werkstatt für gezeichnete Figuren (docs/gegner-bauen.md): zeigt sie, ohne dass man das Spiel spielen muss, und passt auf,
// dass sich keine andere Figur mitverändert. Jede Datei in src/art/, die eine Figur anlegt (new Figur), findet es von selbst.
//
//   npm run figur                              alle Figuren: Kennung, Bewegungen, Bilder, Zeit je Bild
//   npm run figur -- neu <datei> <kennung>     legt src/art/<datei>.ts aus der Vorlage an
//   npm run figur -- bogen <figur> [zeile …]   Kontaktbogen; Zeile = bewegung[:richtungen[:von-bis]], etwa rennen:0,2,4:0-7
//       --zoom 5  --fern (kleine Fassung)  --angeschlagen (worn)  --hell  --name datei
//   npm run figur -- gif <figur>               alle Bewegungen nebeneinander als GIF
//   npm run figur -- szene <gegner> [kampf|treffer|tod]   im Spiel gefilmt: GIF und Kontaktbogen
//       --sek 6  --etage 2  --at 34.5,32,-90  --start "js"  --bild "js"   (g = Spiel, e = der Gegner, t = Sekunden, treff(schaden, explosion))
//   npm run figur -- pruefen [figur …]         vollständig? eingebaut? alle Bilder wie zuletzt festgehalten?
//       --update   hält den jetzigen Stand fest (scripts/figur-baseline.json) – nur nach gewollten Änderungen
//
// <figur> ist Kennung oder Dateiname (gd, gardist), <gegner> der Typ im Spiel (trooper). Alles landet in figur-out/.
// Für szene braucht es Playwright, wie beim Rauchtest.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ART = join(root, 'src', 'art');
const OUT = join(root, 'figur-out');
const BASE = join(root, 'scripts', 'figur-baseline.json');

// ---------------------------------------------------------------- Aufruf
const words = [];
const opt = {};
const FLAGS = ['fern', 'angeschlagen', 'hell', 'update'];
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith('--')) words.push(a);
  else if (FLAGS.includes(a.slice(2))) opt[a.slice(2)] = true;
  else opt[a.slice(2)] = process.argv[++i];
}
const [cmd = 'liste', ...rest] = words;
const stop = (msg) => {
  console.error(msg);
  process.exit(2);
};

// ---------------------------------------------------------------- Bilder schreiben: PNG und GIF, ohne fremde Hilfe
/** Leinwand mit drei Bytes je Punkt */
class Sheet {
  constructor(w, h, bg) {
    this.w = w;
    this.h = h;
    this.d = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) this.d.set(bg, i * 3);
  }
  /** Bild einer Figur, z-fach vergrößert; (x, y) = wo ihr Fußpunkt steht */
  put(q, x, y, z) {
    const { w, h, d } = q.pix;
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      const i = (v * w + u) * 4;
      if (!d[i + 3]) continue;
      const X = x + (u - q.ax) * z,
        Y = y + (v - q.ay) * z;
      for (let b = 0; b < z; b++) for (let a = 0; a < z; a++) {
        if (X + a < 0 || Y + b < 0 || X + a >= this.w || Y + b >= this.h) continue;
        const o = ((Y + b) * this.w + X + a) * 3;
        this.d[o] = d[i];
        this.d[o + 1] = d[i + 1];
        this.d[o + 2] = d[i + 2];
      }
    }
  }
}

const CRC = Int32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function png({ w, h, d }) {
  const chunk = (type, body) => {
    const b = Buffer.alloc(body.length + 12);
    b.writeUInt32BE(body.length, 0);
    b.write(type, 4, 'latin1');
    body.copy(b, 8);
    let c = -1;
    for (let i = 4; i < body.length + 8; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
    b.writeInt32BE(~c, body.length + 8);
    return b;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) d.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** Höchstens n Farben, die alle Bilder am besten treffen (Medianschnitt über gerundete Farben) */
function palette(frames, n) {
  const seen = new Map();
  for (const f of frames) for (let i = 0; i < f.d.length; i += 3) {
    const k = ((f.d[i] >> 2) << 12) | ((f.d[i + 1] >> 2) << 6) | (f.d[i + 2] >> 2);
    const s = seen.get(k);
    if (s) s[3]++;
    else seen.set(k, [f.d[i], f.d[i + 1], f.d[i + 2], 1]);
  }
  const span = (b) => {
    let best = 0,
      axis = 0;
    for (let a = 0; a < 3; a++) {
      let lo = 255,
        hi = 0;
      for (const c of b) {
        if (c[a] < lo) lo = c[a];
        if (c[a] > hi) hi = c[a];
      }
      if (hi - lo > best) [best, axis] = [hi - lo, a];
    }
    return { b, axis, best, n: b.reduce((s, c) => s + c[3], 0) };
  };
  const boxes = [span([...seen.values()])];
  while (boxes.length < n) {
    // die Kiste mit der größten Spanne zuerst; viele Punkte zählen etwas mit
    boxes.sort((p, q) => q.best * q.n ** 0.25 - p.best * p.n ** 0.25);
    const { b, axis, best } = boxes[0];
    if (!best) break;
    b.sort((p, q) => p[axis] - q[axis]);
    boxes.splice(0, 1, span(b.slice(0, b.length >> 1)), span(b.slice(b.length >> 1)));
  }
  const cols = boxes.map(({ b, n: all }) => [0, 1, 2].map((a) => Math.round(b.reduce((s, c) => s + c[a] * c[3], 0) / all)));
  const near = new Map();
  return {
    cols,
    index(r, g, b) {
      const k = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
      let i = near.get(k);
      if (i === undefined) {
        let d = 1e9;
        cols.forEach((c, j) => {
          const e = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
          if (e < d) [d, i] = [e, j];
        });
        near.set(k, i);
      }
      return i;
    },
  };
}

/** Packt Farbnummern (acht Bit) so, wie GIF es will */
function lzw(px) {
  const out = [];
  let acc = 0,
    bits = 0,
    size = 9,
    next = 258,
    dict = new Map();
  const emit = (c) => {
    acc |= c << bits;
    bits += size;
    while (bits >= 8) {
      out.push(acc & 255);
      acc >>>= 8;
      bits -= 8;
    }
  };
  emit(256);
  let cur = px[0];
  for (let i = 1; i < px.length; i++) {
    const k = (cur << 8) | px[i];
    const hit = dict.get(k);
    if (hit !== undefined) {
      cur = hit;
      continue;
    }
    emit(cur);
    if (next < 4096) {
      dict.set(k, next++);
      if (next - 1 === 1 << size && size < 12) size++;
    } else {
      emit(256);
      dict = new Map();
      next = 258;
      size = 9;
    }
    cur = px[i];
  }
  emit(cur);
  emit(257);
  if (bits) out.push(acc & 255);
  return Buffer.from(out);
}

/**
 * z = so oft wird jeder Punkt vergrößert (erst beim Schreiben, das geht viel schneller). still = so wenig darf sich ein Punkt
 * ändern, dass er stehen bleibt: im Spiel flimmert immer etwas, und das würde die Datei aufblähen.
 */
function gif(frames, fps, z = 1, still = 0) {
  const { w, h } = frames[0];
  const W = w * z,
    H = h * z;
  const pal = palette(frames, still ? 127 : 255);
  const u16 = (n) => [n & 255, n >> 8];
  const table = Buffer.alloc(768);
  pal.cols.forEach((c, i) => table.set(c, i * 3));
  const parts = [Buffer.from('GIF89a'), Buffer.from([...u16(W), ...u16(H), 0xf7, 0, 0]), table, Buffer.from([0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0])];
  let last = null,
    lastD = null;
  frames.forEach((f, n) => {
    const px = new Uint8Array(w * h),
      kept = Buffer.from(f.d),
      send = new Uint8Array(W * H);
    for (let i = 0; i < px.length; i++) {
      const o3 = i * 3;
      if (last && Math.abs(f.d[o3] - lastD[o3]) + Math.abs(f.d[o3 + 1] - lastD[o3 + 1]) + Math.abs(f.d[o3 + 2] - lastD[o3 + 2]) <= still) {
        px[i] = last[i];
        lastD.copy(kept, o3, o3, o3 + 3);
      } else px[i] = pal.index(f.d[o3], f.d[o3 + 1], f.d[o3 + 2]);
      // (was sich nicht ändert, bleibt durchsichtig: das packt sich viel kleiner)
      const c = last && last[i] === px[i] ? 255 : px[i];
      const o = Math.floor(i / w) * z * W + (i % w) * z;
      for (let k = 0; k < z; k++) send.fill(c, o + k * W, o + k * W + z);
    }
    last = px;
    lastD = kept;
    const delay = Math.round(((n + 1) * 100) / fps) - Math.round((n * 100) / fps);
    parts.push(Buffer.from([0x21, 0xf9, 4, 0x05, ...u16(delay), 255, 0, 0x2c, 0, 0, 0, 0, ...u16(W), ...u16(H), 0, 8]));
    const data = lzw(send);
    for (let i = 0; i < data.length; i += 255) parts.push(Buffer.from([Math.min(255, data.length - i)]), data.subarray(i, i + 255));
    parts.push(Buffer.from([0]));
  });
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

const save = (name, data) => {
  mkdirSync(OUT, { recursive: true });
  const file = join(OUT, name);
  writeFileSync(file, data);
  console.log(`${file}  (${(data.length / 1e6).toFixed(2)} MB)`);
};

// ---------------------------------------------------------------- Figuren finden
/** Führt fn mit allen Figuren aus: { datei, name (Export), F } */
async function withFigures(fn) {
  const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const list = [];
    for (const f of readdirSync(ART).sort()) {
      if (!f.endsWith('.ts') || !readFileSync(join(ART, f), 'utf8').includes('new Figur(')) continue;
      const mod = await server.ssrLoadModule(`/src/art/${f}`);
      for (const [name, F] of Object.entries(mod)) if (typeof F?.sketch === 'function') list.push({ datei: basename(f, '.ts'), name, F });
    }
    return await fn(list);
  } finally {
    await server.close();
  }
}
const find = (list, who) => list.find((q) => q.F.id === who || q.datei === who) ?? stop(`Figur „${who}“ gibt es nicht. Bekannt: ${list.map((q) => `${q.F.id} (${q.datei})`).join(', ')}`);
/** Jedes Bild einer Figur: fn(bewegung, richtung, bild) */
const every = (F, fn) => {
  for (const m of Object.keys(F.all)) for (let d = 0; d < F.dirs(m); d++) for (let i = 0; i < F.length(m); i++) fn(m, d, i);
};
/** Sieht sie angeschlagen (worn) anders aus? */
const wears = (F) => Buffer.compare(Buffer.from(F.sketch('bereit', 1, 0, false, true).pix.d), Buffer.from(F.sketch('bereit', 1, 0, false).pix.d)) !== 0;
const front = (F, m) => (F.dirs(m) === 3 ? 1 : 0);

// ---------------------------------------------------------------- Kontaktbogen
function bogen({ F, datei }, rows) {
  const z = +(opt.zoom ?? 4);
  const lines = rows.map((r) => {
    const [m, dirs, span] = r.split(':');
    if (!F.all[m]) stop(`${datei} kennt „${m}“ nicht. Bekannt: ${Object.keys(F.all).join(', ')}`);
    const [a, b] = span ? span.split('-').map(Number) : [0, F.length(m) - 1];
    const ds = !dirs ? [front(F, m)] : dirs === 'alle' ? Array.from({ length: F.dirs(m) }, (_, i) => i) : dirs.split(',').map(Number);
    const bad = ds.find((d) => !(d >= 0 && d < F.dirs(m)));
    if (bad !== undefined) stop(`${m} hat nur die Richtungen 0 bis ${F.dirs(m) - 1}.`);
    return ds.flatMap((d) => Array.from({ length: (b ?? a) - a + 1 }, (_, i) => F.sketch(m, d, a + i, !!opt.fern, !!opt.angeschlagen)));
  });
  const max = (l, f) => Math.max(...l.map(f));
  const cell = lines.map((l) => 2 * max(l, (q) => Math.max(q.ax, q.w - q.ax)) + 3),
    up = lines.map((l) => max(l, (q) => q.ay) + 3),
    down = lines.map((l) => max(l, (q) => q.h - q.ay) + 3);
  const s = new Sheet(Math.max(...lines.map((l, i) => l.length * cell[i])) * z, lines.reduce((h, _, i) => h + up[i] + down[i], 0) * z, opt.hell ? [120, 124, 134] : [58, 60, 72]);
  let y = 0;
  lines.forEach((l, i) => {
    y += up[i];
    l.forEach((q, c) => s.put(q, Math.round((c + 0.5) * cell[i]) * z, y * z, z));
    y += down[i];
  });
  return s;
}

// ---------------------------------------------------------------- Alle Bewegungen als GIF
const FPS = 15,
  FRAMES = 96; // 6,4 s: darin gehen alle Wiederholungen auf
function reel({ F }) {
  const has = (m) => !!F.all[m];
  const spin = (t) => Math.floor(t / 0.8) % 8;
  const worn = wears(F);
  /** Bewegungen hintereinander: [bewegung, sekunden]; Schüsse wiederholen sich, alles andere läuft einmal durch */
  const chain = (list, len) => (t) => {
    let c = t % len;
    for (const [m, s] of list) {
      if (c < s) {
        const n = F.length(m);
        const shots = F.all[m].poses.filter((q) => q.fire).length || n;
        return [m, front(F, m), m === 'feuer' ? Math.floor(c * FPS) % shots : m === 'bereit' ? Math.floor(c * 2) % n : Math.min(n - 1, Math.floor((c / s) * n))];
      }
      c -= s;
    }
    return ['bereit', front(F, 'bereit'), Math.floor(c * 2) % F.length('bereit')];
  };
  const gait = (m, speed, turning) => (t) => [m, turning ? spin(t) % F.dirs(m) : front(F, m), Math.floor(t * speed * 8) % F.length(m), worn && m === 'rennen' && t >= 3.2];
  const cells = [];
  if (has('wache')) cells.push((t) => ['wache', spin(t), [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 4, 0, 5, 5, 5, 0][Math.floor(t * 5) % 16] % F.length('wache')]);
  if (has('gehen')) cells.push(gait('gehen', 1.25, true));
  if (has('rennen')) cells.push(gait('rennen', 1.875, true));
  if (has('seit')) cells.push(gait('seit', 1.25));
  if (has('vor')) cells.push(gait('vor', 1.25));
  if (has('zielen')) cells.push(chain([['zielen', 0.6], ['feuer', 0.8], ...(has('laden') ? [['laden', 1.2]] : [])], 3.2));
  if (has('hoch')) cells.push(chain([['hoch', 0.35], ['hieb', 0.5]], 1.6));
  if (has('quer')) cells.push(chain([['quer', 0.35], ['schwung', 0.5]], 1.6));
  if (has('rolle')) cells.push(chain([['rolle', 0.55]], 1.6));
  if (has('treffer')) cells.push((t) => (t % 0.8 < 0.36 ? ['treffer', 0, (Math.floor(t / 0.8) % 3) * 2 + (t % 0.8 > 0.2 ? 1 : 0), worn && t >= 3.2] : ['bereit', front(F, 'bereit'), 0, worn && t >= 3.2]));
  Object.keys(F.all).filter((m) => /^tod|^hut/.test(m)).forEach((m, k) => cells.push((t) => {
    const c = (t + k * 0.7) % 3.2;
    return c < 0.4 ? ['bereit', front(F, 'bereit'), 0] : [m, k & 1, Math.min(F.length(m) - 1, Math.floor((c - 0.4) * 11))];
  }));
  const shots = Array.from({ length: FRAMES }, (_, f) => cells.map((c) => {
    const [m, d, i, w] = c(f / FPS);
    return F.sketch(m, d, i, false, !!w);
  }));
  const all = shots.flat();
  const half = Math.max(...all.map((q) => Math.max(q.ax, q.w - q.ax))) + 2,
    up = Math.max(...all.map((q) => q.ay)) + 3,
    down = Math.max(...all.map((q) => q.h - q.ay)) + 3;
  const cols = Math.min(cells.length, Math.ceil(Math.sqrt(cells.length * 1.6)));
  return shots.map((row) => {
    const s = new Sheet(cols * half * 2, Math.ceil(cells.length / cols) * (up + down), [38, 38, 48]);
    // ein Streifen Boden, damit man sieht, wo er steht
    for (let y = 0; y < s.h; y++) if (y % (up + down) > up - 10) for (let x = 0; x < s.w; x++) s.d.set(((x >> 3) + (y >> 2)) & 1 ? [54, 51, 64] : [49, 47, 59], (y * s.w + x) * 3);
    row.forEach((q, i) => s.put(q, ((i % cols) * 2 + 1) * half, Math.floor(i / cols) * (up + down) + up, 1));
    return s;
  });
}

// ---------------------------------------------------------------- Prüfen
/** Was game/draw/bande.ts erwartet: [Bewegung, Anzahl Bilder] */
const MUST = [['wache', 6], ['gehen', 8], ['rennen', 8], ['treffer', 6]];
const MAY = { seit: 8, vor: 8 };
function contract({ F, name, datei }) {
  const bad = [];
  const have = (m, n) => F.length(m) === n || bad.push(`${m} hat ${F.length(m)} Bilder, erwartet werden ${n}`);
  for (const [m, n] of MUST) if (!F.all[m]) bad.push(`die Bewegung „${m}“ fehlt`);
    else have(m, n);
  if (!F.all.bereit || F.length('bereit') < 2) bad.push('„bereit“ braucht mindestens zwei Bilder');
  for (const m of Object.keys(MAY)) if (F.all[m]) have(m, MAY[m]);
  for (const m of ['rennen', 'gehen', 'seit', 'vor']) if (F.all[m] && !F.stride[m]) bad.push(`stride.${m} fehlt: seine Füße hätten kein Maß`);
  if (!F.all.todX) bad.push('„todX“ fehlt (Explosion)');
  if (Object.keys(F.all).filter((m) => /^tod/.test(m)).length < 3) bad.push('weniger als drei Tode');
  if (!!F.all.hoch !== !!F.all.hieb) bad.push('„hoch“ und „hieb“ gehören zusammen');
  if (datei === 'vorlage') return bad;
  // eingebaut? (game/draw/bande.ts: ohne diese Zeilen stürzt das Spiel ab, sobald er erscheint, zuschlägt oder fällt)
  const src = readFileSync(join(root, 'src', 'game', 'draw', 'bande.ts'), 'utf8');
  const block = (n) => src.match(new RegExp(`const ${n}\\b[\\s\\S]*?\\n?\\};`))?.[0] ?? '';
  if (!new RegExp(`\\b${name}\\b`).test(block('CAST'))) return [...bad, `noch nicht im Spiel: ${name} steht nicht in CAST (src/game/draw/bande.ts)`];
  const mine = (n) => new RegExp(`\\b${F.id}: `).test(block(n));
  if (!mine('HURT')) bad.push(`HURT.${F.id} fehlt in bande.ts`);
  if (!mine('FALLS')) bad.push(`FALLS.${F.id} fehlt in bande.ts`);
  else {
    const own = block('FALLS').match(new RegExp(`\\n  ${F.id}: \\{([\\s\\S]*?)\\n  \\}`))?.[1] ?? '';
    for (const m of Object.keys(F.all)) if (/^tod|^hut/.test(m) && !own.includes(`${m}:`)) bad.push(`FALLS.${F.id}.${m} fehlt in bande.ts`);
  }
  if ((F.all.hieb || F.all.laden || F.all.rolle) && !mine('STEPS')) bad.push(`STEPS.${F.id} fehlt in bande.ts`);
  return bad;
}
/** Fingerabdruck aller Bilder, je Bewegung */
function prints(F) {
  const sums = {};
  const two = wears(F);
  every(F, (m, d, i) => {
    const h = (sums[m] ??= createHash('sha1'));
    for (const worn of two ? [false, true] : [false]) {
      const q = F.sketch(m, d, i, false, worn);
      h.update(`${q.w},${q.h},${q.ax},${q.ay};`).update(q.pix.d);
    }
  });
  return Object.fromEntries(Object.entries(sums).map(([m, h]) => [m, h.digest('hex').slice(0, 12)]));
}

// ---------------------------------------------------------------- Im Spiel filmen
const STEP = 1 / 30;
async function szene(type, act = 'kampf') {
  const ACTS = {
    // er greift an und ist nicht umzubringen
    kampf: { sek: 7, start: 'e.hp = e.maxHp = 1e6; e.cool = 0.3', bild: '' },
    // jede Sekunde ein Treffer
    treffer: { sek: 5, start: 'e.hp = e.maxHp = 1e6; e.cool = 99', bild: 'if (Math.floor(t) > Math.floor(t - dt)) treff(1)' },
    // viermal nacheinander: dreimal unter Kugeln, zuletzt eine Explosion
    tod: { sek: 13, start: 'e.cool = 99', bild: 'const c = t % 3.5; if (c >= 0.8 && c - dt < 0.8) treff(999, t > 10.5); if (c < dt && t > 1) { g.gang.bodies.length = 0; neu(); e.cool = 99 }' },
  };
  const A = ACTS[act] ?? stop(`szene kennt ${Object.keys(ACTS).join(', ')}`);
  let chromium;
  try {
    ({ chromium } = createRequire(import.meta.url)('playwright'));
  } catch {
    stop('Playwright fehlt: npm i -D playwright && npx playwright install chromium');
  }
  const server = await createServer({ root, logLevel: 'error', server: { port: 5311, strictPort: false } });
  await server.listen();
  const { ENEMIES } = await server.ssrLoadModule('/src/game/data/enemies.ts');
  if (!ENEMIES[type]?.human) stop(`„${type}“ ist keine gezeichnete Figur. Bekannt: ${Object.keys(ENEMIES).filter((k) => ENEMIES[k].human).join(', ')}`);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  let errors = 0;
  const oops = (m) => errors++ < 5 && console.log('Fehler im Spiel: ' + String(m).split('\n').slice(0, 4).join('\n    '));
  page.on('pageerror', (e) => oops(e.stack || e));
  page.on('console', (m) => m.type() === 'error' && oops(m.text()));
  // Uhr und Bildtakt liegen in unserer Hand: der Film ruckelt nicht, egal wie langsam der Rechner ist
  await page.addInitScript(() => {
    let q = [],
      now = 1000,
      held = false;
    const real = window.requestAnimationFrame.bind(window);
    performance.now = () => now;
    window.requestAnimationFrame = (f) => (held ? q.push(f) : real(() => f((now += 16))));
    window.__hold = () => (held = true);
    window.__ready = () => q.length > 0;
    window.__step = (ms) => {
      now += ms;
      const r = q;
      q = [];
      for (const f of r) f(now);
    };
  });
  const [px, pz] = (opt.at ?? '34.5,32,-90').split(',').map(Number);
  await page.goto(`${server.resolvedUrls.local[0]}?modus=turm&etage=${opt.etage ?? 2}&zoo=leer&nohud&at=${opt.at ?? '34.5,32,-90'}&debug`);
  await page.waitForFunction(() => window.game?.arena, null, { timeout: 60_000 });
  await page.evaluate(() => window.__hold());
  await page.waitForFunction(() => window.__ready());
  await page.evaluate(`(() => {
    const g = window.game, dt = ${STEP};
    let e, t = 0, yaw = -Math.PI / 2;
    const neu = () => { g.enemies.length = 0; e = g.brood.spawn(${JSON.stringify(type)}, ${px}, ${pz - 2.4}); e.state = 1; e.leapD = 0; };
    const treff = (n, breaker = false) => { const dx = e.x - g.x, dz = e.z - g.z, l = Math.hypot(dx, dz) || 1; g.damage(e, n, dx / l * 0.12, dz / l * 0.12, e.x, e.y + 0.65, e.z, true, breaker); };
    neu();
    ${A.start}; ${opt.start ?? ''};
    window.__film = (shoot) => {
      g.hp = g.maxHp = 1e6; g.iframes = 9; g.hurtFlash = 0; g.shake = 0; g.pickups.length = 0;
      ${A.bild}; ${opt.bild ?? ''};
      g.update(dt, { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false });
      t += dt;
      // die Kamera folgt ihm (oder dem, was von ihm übrig ist)
      const b = g.enemies[0] ?? g.gang.bodies[0];
      if (b) { const w = Math.atan2(b.z - g.z, b.x - g.x) - yaw; yaw += Math.atan2(Math.sin(w), Math.cos(w)) * 0.14; }
      g.yaw = yaw;
      // (gezeichnet wird nur, was in den Film kommt)
      if (shoot) window.__step(dt * 2000);
    };
  })()`);
  const n = Math.round(+(opt.sek ?? A.sek) / STEP);
  const W = 480,
    H = 360;
  const frames = [];
  for (let i = 0; i < n; i++) {
    const raw = await page.evaluate(([shoot, W, H]) => {
      window.__film(shoot);
      if (!shoot) return null;
      const src = document.querySelector('canvas');
      const c = (window.__c ??= new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }));
      const k = src.width / 960;
      c.drawImage(src, ((960 - W) / 2) * k, 130 * k, W * k, H * k, 0, 0, W, H);
      const d = c.getImageData(0, 0, W, H).data;
      let s = '';
      for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768));
      return btoa(s);
    }, [i % 2 === 0, W, H]);
    if (!raw) continue;
    const a = Buffer.from(raw, 'base64');
    const f = { w: W, h: H, d: Buffer.alloc(W * H * 3) };
    for (let p = 0; p < W * H; p++) a.copy(f.d, p * 3, p * 4, p * 4 + 3);
    frames.push(f);
  }
  await browser.close();
  await server.close();
  const name = `${opt.name ?? `${type}-${act}`}`;
  save(`${name}.gif`, gif(frames, 15, 1, 40));
  // dazu ein Bogen: höchstens 30 Augenblicke, sechs je Zeile
  const step = Math.max(2, Math.ceil(frames.length / 30));
  const some = frames.filter((_, i) => i % step === 0);
  const sheet = new Sheet(6 * (W / 2 + 4), Math.ceil(some.length / 6) * (H / 2 + 4), [255, 255, 255]);
  some.forEach((f, i) => {
    const X = (i % 6) * (W / 2 + 4) + 2,
      Y = Math.floor(i / 6) * (H / 2 + 4) + 2;
    for (let y = 0; y < H / 2; y++) for (let x = 0; x < W / 2; x++) f.d.copy(sheet.d, ((Y + y) * sheet.w + X + x) * 3, (y * 2 * W + x * 2) * 3, (y * 2 * W + x * 2) * 3 + 3);
  });
  save(`${name}.png`, png(sheet));
  if (errors) process.exitCode = 1;
}

// ---------------------------------------------------------------- Los
if (cmd === 'neu') {
  const [datei, id] = rest;
  if (!/^[a-z]+$/.test(datei ?? '') || !/^[a-z]{2}$/.test(id ?? '')) stop('npm run figur -- neu <datei> <kennung>   (datei: Kleinbuchstaben, kennung: zwei Kleinbuchstaben)');
  const file = join(ART, `${datei}.ts`);
  if (existsSync(file)) stop(`${file} gibt es schon.`);
  await withFigures((list) => {
    const twin = list.find((q) => q.F.id === id);
    if (twin) stop(`Die Kennung „${id}“ gehört schon ${twin.datei}. Vergeben: ${list.map((q) => q.F.id).join(', ')}`);
  });
  const src = readFileSync(join(ART, 'vorlage.ts'), 'utf8');
  const body = src.slice(src.indexOf('import { ramp'));
  writeFileSync(file, `// ${datei[0].toUpperCase()}${datei.slice(1)}: TODO – wer ist er, was trägt er, woran erkennt man ihn auf zehn Schritt?\n// Skelett und Posen: figur.ts; hier stehen Kleidung, Waffe und seine Bewegungen.\n${body.replace('export const VORLAGE = ', `export const ${datei.toUpperCase()} = `).replace("new Figur('vl'", `new Figur('${id}'`)}`);
  console.log(`${file} angelegt. Ansehen: npm run figur -- bogen ${id}`);
} else if (cmd === 'szene') {
  if (!rest[0]) stop('npm run figur -- szene <gegner> [kampf|treffer|tod]   (gegner = Typ aus src/game/data/enemies.ts)');
  await szene(...rest);
} else if (['liste', 'bogen', 'gif', 'pruefen'].includes(cmd)) {
  await withFigures((list) => {
    if (cmd === 'liste') {
      for (const { datei, F } of list) {
        let n = 0;
        const t0 = performance.now();
        every(F, (m, d, i) => (n++, F.sketch(m, d, i, false)));
        console.log(`${F.id}  ${datei.padEnd(10)} ${String(n).padStart(4)} Bilder, ${((performance.now() - t0) / n).toFixed(2)} ms je Bild${wears(F) ? ', auch angeschlagen' : ''}`);
        console.log(`    ${Object.keys(F.all).map((m) => `${m} ${F.dirs(m)}x${F.length(m)}`).join(', ')}`);
      }
    } else if (cmd === 'bogen') {
      const who = find(list, rest[0]);
      const rows = rest.slice(1);
      const name = opt.name ?? who.datei;
      if (rows.length) save(`${name}.png`, png(bogen(who, rows)));
      else {
        // ohne Zeilen: einmal jede Bewegung von vorn, einmal jede ringsum
        const all = Object.keys(who.F.all);
        save(`${name}-bewegungen.png`, png(bogen(who, all)));
        save(`${name}-ringsum.png`, png(bogen(who, all.map((m) => `${m}:alle:${/^tod/.test(m) ? who.F.length(m) - 1 : m === 'wache' ? 0 : Math.min(2, who.F.length(m) - 1)}`))));
      }
    } else if (cmd === 'gif') {
      const who = find(list, rest[0]);
      save(`${opt.name ?? who.datei}.gif`, gif(reel(who), FPS, +(opt.zoom ?? 3)));
    } else {
      const old = existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')) : {};
      const now = { ...old };
      let fails = 0;
      for (const who of rest.length ? rest.map((r) => find(list, r)) : list) {
        const { F, datei } = who;
        const bad = contract(who);
        const p = prints(F),
          q = old[F.id];
        now[F.id] = p;
        const diff = q ? [...new Set([...Object.keys(p), ...Object.keys(q)])].filter((m) => p[m] !== q[m]) : [];
        if (!opt.update && diff.length) bad.push(`andere Bilder als festgehalten: ${diff.join(', ')}`);
        if (bad.length) fails++;
        console.log(`${bad.length ? 'FEHL' : 'ok  '} ${F.id}  ${datei}${q ? '' : '  (noch nicht festgehalten)'}`);
        for (const b of bad) console.log('     ' + b);
      }
      if (opt.update) {
        // (wer nicht mehr da ist, fliegt hinaus)
        const keep = Object.fromEntries(Object.keys(now).sort().filter((id) => list.some((q) => q.F.id === id)).map((id) => [id, now[id]]));
        writeFileSync(BASE, JSON.stringify(keep, null, 2) + '\n');
        console.log('Stand festgehalten: scripts/figur-baseline.json');
      }
      process.exitCode = fails ? 1 : 0;
    }
  });
} else stop(`„${cmd}“ kenne ich nicht: liste, neu, bogen, gif, szene, pruefen (siehe scripts/figur.mjs)`);
