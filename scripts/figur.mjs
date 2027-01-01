// Werkstatt für gezeichnete Figuren (docs/gegner-bauen.md): zeigt sie, ohne dass man das Spiel spielen muss, und passt auf,
// dass sich keine andere Figur mitverändert. Jede Datei in src/art/, die eine Figur anlegt (new Figur), findet es von selbst.
//
//   npm run figur                              alle Figuren: Kennung, Bewegungen, Bilder, Zeit je Bild
//   npm run figur -- neu <datei> <kennung>     legt src/art/<datei>.ts aus der Vorlage an
//   npm run figur -- bogen <figur> [zeile …]   Kontaktbogen; Zeile = bewegung[:richtungen[:von-bis]], etwa rennen:0,2,4:0-7
//       --zoom 5  --fern (kleine Fassung)  --fein (doppelt so feine, wer sie hat)  --angeschlagen (worn)  --hell  --name datei
//   npm run figur -- gif <figur>               alle Bewegungen nebeneinander als GIF
//   npm run figur -- blick <gegner> …          was man im Kampf von ihm sieht: Richtungen, Bewegungen, verschiedene Bilder
//       --arena gruft  --sek 30  --start "js"   (e = jeder der drei: etwa e.lives = 0 für einen Wiedergänger, der schon einmal lag)
//   npm run figur -- szene <gegner> [kampf|treffer|tod]   im Spiel gefilmt: GIF und Kontaktbogen
//       (in der Gruft; anderswo mit --arena hoelle)
//       --oben 0 (Bildausschnitt ab dem oberen Rand: für alles, was fliegt)
//       --sek 6  --at 34.5,32,-90  --start "js"  --bild "js"   (g = Spiel, e = der Gegner, t = Sekunden, treff(schaden, explosion))
//   npm run figur -- pruefen [figur …]         vollständig? eingebaut? alle Bilder wie zuletzt festgehalten?
//       --update   hält den jetzigen Stand fest (scripts/figur-baseline.json) – nur nach gewollten Änderungen
//
// <figur> ist Kennung oder Dateiname (gh, ghul), <gegner> der Typ im Spiel (grunt). Alles landet in figur-out/.
// Für szene braucht es Playwright, wie beim Rauchtest.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { gif, holdClock, png, Sheet } from './lib/bilder.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ART = join(root, 'src', 'art');
const OUT = join(root, 'figur-out');
const BASE = join(root, 'scripts', 'figur-baseline.json');

// ---------------------------------------------------------------- Aufruf
const words = [];
const opt = {};
const FLAGS = ['fern', 'fein', 'angeschlagen', 'hell', 'update'];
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
// (die Fürsten sind neun: Dort kommt jedes Bild einmal dran, reihum mit einem anderen von ihnen – alle zusammen wären vierzehntausend)
const every = (F, fn) => {
  for (const m of Object.keys(F.all)) for (let d = 0; d < F.dirs(m); d++) for (let i = 0; i < F.length(m); i++) {
    if (F.faces > 4 && (i + d * 2) % F.faces !== Math.floor(i / F.span(m))) continue;
    fn(m, d, i);
  }
};
/** Sieht sie angeschlagen (worn) anders aus? */
const wears = (F) => Buffer.compare(Buffer.from(F.sketch('bereit', 1, 0, 1, true).pix.d), Buffer.from(F.sketch('bereit', 1, 0, 1).pix.d)) !== 0;
const front = (F, m) => (F.dirs(m) === 3 ? 1 : 0);

// ---------------------------------------------------------------- Kontaktbogen
function bogen({ F, datei }, rows) {
  const z = +(opt.zoom ?? (opt.fein ? 2 : 4));
  if (opt.fein && !F.fine) stop(`${datei} gibt es nicht in der feinen Fassung (letztes Argument von new Figur).`);
  const lines = rows.map((r) => {
    const [m, dirs, span] = r.split(':');
    if (!F.all[m]) stop(`${datei} kennt „${m}“ nicht. Bekannt: ${Object.keys(F.all).join(', ')}`);
    const [a, b] = span ? span.split('-').map(Number) : [0, F.length(m) - 1];
    const ds = !dirs ? [front(F, m)] : dirs === 'alle' ? Array.from({ length: F.dirs(m) }, (_, i) => i) : dirs.split(',').map(Number);
    const bad = ds.find((d) => !(d >= 0 && d < F.dirs(m)));
    if (bad !== undefined) stop(`${m} hat nur die Richtungen 0 bis ${F.dirs(m) - 1}.`);
    return ds.flatMap((d) => Array.from({ length: (b ?? a) - a + 1 }, (_, i) => F.sketch(m, d, a + i, opt.fern ? 0.5 : opt.fein ? 2 : 1, !!opt.angeschlagen)));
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
  if (F.faces > 1) return film(F, F.id === 'so' ? armed(F) : F.all.maehen ? (F.all.ruf ? princely(F) : masked(F)) : motley(F));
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
        return [m, front(F, m), m === 'feuer' ? Math.floor(c * FPS) % shots : m === 'bereit' ? Math.floor(c * 2) % n : Math.min(n - 1, Math.floor((c / s) * n)), rises && t >= 3.2];
      }
      c -= s;
    }
    return ['bereit', front(F, 'bereit'), Math.floor(c * 2) % F.length('bereit')];
  };
  const gait = (m, speed, turning) => (t) => [m, turning ? spin(t) % F.dirs(m) : front(F, m), Math.floor(t * speed * 8) % F.length(m), worn && m === 'rennen' && t >= 3.2];
  // (Feuerteufel, Wiedergänger, Schinder und Glöckner sehen zur Seite oder über die Schulter: so, wie man es im Spiel sieht – mal steht der Spieler links, mal rechts)
  const past = (m, speed, a, b) => (t) => {
    const k = Math.floor(t / 1.6) & 1;
    return [m, k ? b : a, (Math.floor(t * speed * 8) & 7) + 8 * k, rises && t >= 3.2];
  };
  // (der Wiedergänger zerfällt, liegt, regt sich – und steht mit dem Kopf in der Hand wieder auf)
  const rises = has('zerfall');
  const cells = [];
  if (has('wache')) cells.push((t) => ['wache', spin(t), [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 4, 0, 5, 5, 5, 0][Math.floor(t * 5) % 16] % F.length('wache')]);
  if (has('gehen')) cells.push(gait('gehen', 1.25, true));
  if (has('rennen')) cells.push(gait('rennen', 1.875, true));
  // (wer herabstößt, fliegt: die Blutschwinge steht nie still, dreht sich nur um die Längsachse und fällt, bis der Boden kommt)
  const flies = has('sturz');
  const flap = (t, from = 0) => [from ? 'rennen' : 'wache', front(F, from ? 'rennen' : 'wache'), from ? Math.floor(t * 24) & 7 : Math.floor(t * 12) & 3];
  if (flies) {
    const side = (m, speed, a, b, sated) => (t) => {
      const k = Math.floor(t / 1.6) & 1;
      return [m, k ? b : a, (Math.floor(t * speed * 8) & 7) + (F.length(m) === 16 ? 8 * k : 0), sated ?? !!k];
    };
    cells.push(side('seit', 3, 6, 2, false), side('seit', 3, 1, 7, true), side('flucht', 4.4, 5, 3, true));
    cells.push((t) => ['taumel', Math.floor(t * 3) & 7, Math.floor(t * 3.7 * 8) & 7]);
    cells.push((t) => (t % 1.6 < 0.5 ? ['wirbel', t % 3.2 < 1.6 ? 2 : 0, Math.floor((t % 1.6) * 16)] : ['rennen', t % 3.2 < 1.6 ? 2 : 0, Math.floor(t * 24) & 7]));
    // Schrei, Sturz (drei Bilder flattern), Biss, abfangen
    for (const [a, b] of [['zielen', 'sturz'], ['quer', 'krallen']]) cells.push((t) => {
      const c = t % 1.6;
      return c < 0.55 ? [a, front(F, a), c < 0.3 ? Math.floor(c * 10) : 3 + (Math.floor(t * 20) & 1)] : c < 1.1 ? [b, 0, c < 0.62 ? 0 : c < 0.95 ? 1 + (Math.floor(t * 17) % 3) : c < 1.03 ? 4 : 5] : flap(t);
    });
  } else if (has('flucht')) cells.push(past('seit', 1.4, 6, 2), past('flucht', 1.3, 5, 3));
  else if (has('seit')) cells.push(F.length('seit') > 8 ? past('seit', 1.25, 7, 1) : gait('seit', 1.25));
  if (has('vor')) cells.push(gait('vor', 1.25));
  if (has('toben') && !(has('taumel') && has('maehen'))) cells.push((t) => ['toben', spin(t), Math.floor(t * 12) & 7, true]);
  if (rises) cells.push((t) => {
    const n = (m, k) => Math.min(F.length(m) - 1, Math.floor(k * F.length(m)));
    if (t < 0.4) return ['bereit', 1, 0];
    if (t < 1) return ['zerfall', 1, n('zerfall', (t - 0.4) / 0.6)];
    if (t < 3) return ['haufen', 1, t < 2.2 ? Math.floor(t * 3) & 3 : 4 + (Math.floor(t * 15) & 7)];
    return t < 3.6 ? ['aufstehen', 1, n('aufstehen', (t - 3) / 0.6), true] : ['toben', 0, Math.floor(t * 12) & 7, true];
  });
  // (der Blähling holt nur aus: was danach kommt, steht bei den Toden)
  if (has('zielen') && !flies) cells.push(chain(has('feuer') ? [['zielen', 0.6], ['feuer', 0.8], ...(has('laden') ? [['laden', 1.2]] : [])] : [['zielen', 0.7]], has('feuer') ? 3.2 : 1.6));
  if (has('wuergen')) cells.push(chain([['zielen', 0.6], ['wuergen', 1.2]], 3.2));
  // (der Schinder lässt den Haken kreisen, dreht sich mit, wirft, holt ein – und einmal reißt ihm die Kette)
  if (has('schleuder')) cells.push((t) => {
    const n = (m, k) => Math.min(F.length(m) - 1, Math.floor(k * F.length(m)));
    if (t < 0.7) return ['schleuder', 0, Math.floor(t * 26) & 7];
    if (t < 1.1) return ['drehung', (8 - Math.floor(((t - 0.7) / 0.4) * 8)) % 8, n('drehung', (t - 0.7) / 0.4)];
    if (t < 1.5) return ['wurf', 0, n('wurf', (t - 1.1) / 0.4)];
    return t < 3.2 ? ['ziehen', 0, Math.floor(t * 12) & 7] : t < 5 ? ['sitz', 0, n('sitz', (t - 3.2) / 1.8), true] : ['einholen', 1, Math.floor(t * 15) % 6, true];
  });
  // (der Glöckner läutet am Seil; ist das Joch gebrochen, fällt ihm die Glocke über den Kopf, und er schlägt sie mit dem Klöppel)
  // (das Klageweib holt Luft und schreit, mal so, mal so; ist der Schleier fort, verbirgt sie ihr Gesicht)
  const weeps = has('taumel') && has('wirbel') && has('ball');
  // (der Basilisk starrt, mal aufgerichtet, mal geduckt; bricht der Blick, schüttelt er den Kopf; ist das Eisen ab, windet er sich)
  // (der Alb hat drei Arten zuzuschlagen; ist die Mütze fort, fasst er sich an den Kopf und rennt; geblendet hält er sich die Augen zu)
  const jolts = has('taumel') && has('toben') && has('maehen');
  const stares = has('taumel') && has('toben') && has('quer') && !jolts;
  const tolls = has('taumel') && has('hoch') && !flies && !stares && !jolts;
  // (wer nur betäubt taumelt, wie das Gerippe: dazu, was er tut, wenn er nichts zu tun hat)
  if (has('taumel') && !has('hoch') && !flies) {
    cells.push((t) => ['taumel', spin(t), Math.floor(t * 11) % F.length('taumel')]);
    if (has('ruf')) cells.push((t) => ['ruf', spin(t), t % 0.8 < 0.4 ? (t % 1.6 < 0.8 ? 0 : 2) + (Math.floor(t * 18) & 1) : 4 + (t % 0.8 > 0.6 ? 1 : 0)]);
  }
  if (jolts) {
    const n = (m, k, from = 0, to = F.length(m)) => Math.min(to - 1, from + Math.floor(k * (to - from)));
    const strike = (a, b, d, w, late = 0) => (t) => {
      const c = (t + late) % 1.6;
      if (c >= 1.15) return ['bereit', d, Math.floor(c * 7) & 3, w];
      return c < 0.55 ? [a, d, c < 0.36 ? n(a, c / 0.48, 0, 8) : 6 + (Math.floor(t * 14) & 1), w] : [b, d, n(b, (c - 0.55) / 0.6, a === b ? 8 : 0), w];
    };
    cells.push(strike('hoch', 'hieb', 0, false), strike('quer', 'schwung', 0, false, 0.6), strike('maehen', 'maehen', 0, false, 1.1), strike('hoch', 'hieb', 1, true, 0.8), strike('quer', 'schwung', 3, true, 0.3));
    cells.push((t) => (t % 1.6 < 0.8 ? ['toben', 0, n('toben', (t % 1.6) / 0.8), true] : ['rennen', 1, Math.floor(t * 13) & 7, true]), (t) => ['taumel', spin(t), Math.floor(t * 8) & 7]);
  } else if (stares) {
    const n = (m, k) => Math.min(F.length(m) - 1, Math.floor(k * F.length(m)));
    const gaze = (a, b, d, w) => (t) => {
      const c = t % 1.6;
      return c < 0.95 ? [a, d, c < 0.6 ? n(a, c / 0.8) : 6 + (Math.floor(t * 14) & 1), w] : c < 1.4 ? [b, d, n(b, (c - 0.95) / 0.45), w] : ['bereit', 0, Math.floor(c * 6) & 3, w];
    };
    // (geduckt liegt der Leib schräg: von Richtung 7 aus sieht er einen an)
    cells.push(gaze('hoch', 'hieb', 0, false), gaze('quer', 'schwung', 7, false), gaze('hoch', 'hieb', 4, false), gaze('quer', 'schwung', 7, true));
    cells.push((t) => (t % 1.6 < 0.7 ? ['taumel', 0, n('taumel', (t % 1.6) / 0.7)] : ['bereit', 0, Math.floor(t * 6) & 3]));
  } else if (tolls) {
    const n = (m, k) => Math.min(F.length(m) - 1, Math.floor(k * F.length(m)));
    const ring = (a, b, w) => (t) => {
      const c = t % 1.6;
      return c < 0.7 ? [a, 0, n(a, c / 0.7), w] : c < 1.2 ? [b, 0, n(b, (c - 0.7) / 0.5), w] : ['bereit', 0, Math.floor(c * 6) & 3, w];
    };
    cells.push(ring('hoch', 'hieb', false), ring('quer', 'schwung', !weeps));
    if (weeps) cells.push(ring('hoch', 'hieb', true), (t) => ['rennen', spin(t), Math.floor(t * 10) & 7, true]);
    cells.push((t) => (t % 1.6 < 1 ? ['taumel', 0, n('taumel', t % 1.6), true] : ['rennen', 0, Math.floor(t * 15) & 7, true]));
  } else if (has('hoch')) cells.push(chain([['hoch', 0.35], ['hieb', 0.5]], 1.6));
  if (has('quer') && !flies && !tolls && !stares && !jolts) cells.push(chain([['quer', 0.35], ['schwung', 0.5]], 1.6));
  if (has('maehen') && !jolts) cells.push(chain([['maehen', 0.8]], 1.6));
  if (has('rolle')) cells.push(chain([['rolle', 0.55]], 1.6));
  if (has('treffer')) cells.push((t) => (t % 0.8 < 0.36 ? ['treffer', 0, (Math.floor(t / 0.8) % 3) * 2 + (t % 0.8 > 0.2 ? 1 : 0), worn && t >= 3.2] : ['bereit', front(F, 'bereit'), 0, worn && t >= 3.2]));
  if (has('wirbel') && !flies) cells.push((t) => {
    const k = Math.min(1, (t % 1.6) / 0.62);
    const n = F.length('wirbel');
    return k < 1 ? ['wirbel', (16 + Math.round((rises ? 8 : has('schleuder') ? -8 : 16) * k * k * (3 - 2 * k))) % 8, Math.min(n - 1, Math.floor(k * n)), rises && t >= 3.2] : ['bereit', front(F, 'bereit'), Math.floor(t * 11) % F.length('bereit')];
  });
  // (der Feuerteufel wirft, was er sich vom Rücken holt: so fliegt es)
  if (has('ball')) cells.push((t) => ['ball', spin(t), Math.floor(t * 12) % F.length('ball')]);
  Object.keys(F.all).filter((m) => /^tod|^hut/.test(m)).forEach((m, k) => cells.push((t) => {
    const c = (t + k * 0.7) % 3.2;
    return c < 0.4 ? (flies ? flap(t, 1) : ['bereit', front(F, 'bereit'), 0]) : [m, k & 1, Math.min(F.length(m) - 1, Math.floor((c - 0.4) * 11)), (rises && t + k * 0.7 >= 3.2 && !/^(hut|todM)/.test(m)) || (tolls && !weeps && m === 'todD')];
  }));
  return film(F, cells);
}
/** Der Schemen: der Leib tanzt, die Maske sieht einen an; er hat drei Gesichter und wechselt sie, sooft er sich auflöst */
function masked(F) {
  const n = (m, k, from = 0, to = F.length(m) / F.faces) => Math.min(to - 1, from + Math.floor(k * (to - from)));
  // eine Zelle: fn(t) = [bewegung, richtung, bild, angeschlagen], dazu das Gesicht (alle 3,2 s ein anderes)
  const cell = (first, fn) => (t) => {
    const [m, d, i, w, face = first + Math.floor(t / 3.2)] = fn(t);
    return [m, d, i + (face % F.faces) * (F.length(m) / F.faces), w];
  };
  const strike = (a, b, d, w, late) => (t) => {
    const c = (t + late) % 1.6;
    if (c >= 1.15) return ['bereit', d, Math.floor(c * 7) & 3, w];
    return c < 0.55 ? [a, d, c < 0.36 ? n(a, c / 0.48, 0, 8) : 6 + (Math.floor(t * 14) & 1), w] : [b, d, n(b, (c - 0.55) / 0.6, a === b ? 8 : 0), w];
  };
  const waltz = (w) => (t) => {
    const d = (Math.floor(t / 0.8) * 3 + Math.min(3, Math.floor((t % 0.8) * 9))) & 7;
    return ['gehen', d, ((8 - d) & 7) * 8 + (Math.floor(t * 10) & 7), w];
  };
  const cells = [
    cell(0, (t) => ['wache', Math.floor(t / 0.8) & 7, [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 5, 5][Math.floor(t * 5) % 12]]),
    cell(1, (t) => ['bereit', 0, Math.floor(t * 5) & 3]),
    cell(0, waltz(false)),
    cell(2, waltz(false)),
    cell(1, waltz(true)),
    cell(1, (t) => ['rennen', Math.floor(t / 0.8) & 7, Math.floor(t * 13) & 7]),
    // er löst sich auf und kommt mit dem nächsten Gesicht wieder
    cell(0, (t) => {
      const c = t % 1.6,
        k = Math.floor(t / 1.6);
      return c < 0.55 ? ['bereit', 0, Math.floor(c * 6) & 3, false, k] : c < 0.95 ? ['zerfall', 0, n('zerfall', (c - 0.55) / 0.4, 0, 8), false, k] : c < 1.35 ? ['aufstehen', 0, n('aufstehen', (c - 0.95) / 0.4), false, k + 1] : ['bereit', 0, 0, false, k + 1];
    }),
    cell(0, strike('hoch', 'hieb', 7, false, 0)),
    cell(1, strike('quer', 'schwung', 1, false, 0.6)),
    cell(2, strike('maehen', 'maehen', 0, false, 1.1)),
    cell(1, strike('hoch', 'hieb', 7, true, 0.8)),
    cell(2, strike('quer', 'schwung', 1, true, 0.3)),
    cell(0, (t) => (t % 1.6 < 0.8 ? ['toben', 0, n('toben', (t % 1.6) / 0.8), true] : ['rennen', 0, Math.floor(t * 13) & 7, true])),
    cell(1, (t) => ['taumel', 0, Math.floor(t * 8) & 7]),
    cell(2, (t) => (t % 0.8 < 0.36 ? ['treffer', 0, (Math.floor(t / 0.8) % 3) * 2 + (t % 0.8 > 0.2 ? 1 : 0)] : ['bereit', 0, 0])),
  ];
  Object.keys(F.all).filter((m) => /^tod|^hut/.test(m)).forEach((m, k) => cells.push(cell(k, (t) => {
    const c = (t + k * 0.7) % 3.2;
    return c < 0.4 ? ['bereit', 0, 0] : [m, 0, n(m, ((c - 0.4) * 11) / (F.length(m) / F.faces))];
  })));
  return cells;
}
/** Die Fürsten: fünf Gestalten, in jeder Zelle nach 3,2 s eine andere */
function princely(F) {
  const n = (m, k, from = 0, to = F.span(m)) => Math.min(to - 1, from + Math.floor(Math.max(0, k) * (to - from)));
  const cell = (first, fn) => (t) => {
    const [m, d, i, w] = fn(t);
    return [m, d, i + ((first + Math.floor(t / 3.2)) % F.faces) * F.span(m), !!w];
  };
  const spin = (t) => Math.floor(t / 0.8) & 7;
  const stand = (t, w) => ['bereit', 0, Math.floor(t * 4) & 3, w];
  // (ausholen, beben, zuschlagen)
  const cast = (a, b, d, w) => (t) => {
    const c = t % 1.6;
    return c < 0.62 ? [a, d, c < 0.42 ? n(a, c / 0.42, 0, 6) : 6 + (Math.floor(t * 14) & 1), w] : c < 1.2 ? [b, d, n(b, (c - 0.62) / 0.58, a === b ? 8 : 0), w] : stand(t, w);
  };
  const past = (m, speed, a, b) => (t) => {
    const k = Math.floor(t / 1.6) & 1;
    return [m, k ? b : a, (Math.floor(t * speed * 8) & 7) + 8 * k, t >= 3.2];
  };
  const cells = [
    cell(0, (t) => ['wache', spin(t), [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 5, 5][Math.floor(t * 5) % 12]]),
    cell(1, (t) => ['gehen', spin(t), Math.floor(t * 7) & 7]),
    cell(6, (t) => ['rennen', spin(t), Math.floor(t * 11) & 7]),
    cell(3, past('seit', 0.9, 6, 2)),
    cell(8, past('flucht', 0.9, 5, 3)),
    cell(5, (t) => (t % 3.2 < 1.6 ? ['haufen', 1, n('haufen', (t % 3.2) / 1.6)] : stand(t))),
    cell(0, cast('hoch', 'hieb', 1)),
    cell(3, cast('quer', 'schwung', 1)),
    cell(2, cast('maehen', 'maehen', 1)),
    cell(6, cast('ruf', 'ruf', 1)),
    cell(7, (t) => {
      const c = t % 1.6;
      return c < 0.5 ? ['zerfall', 0, n('zerfall', c / 0.5)] : c < 1 ? ['aufstehen', 0, n('aufstehen', (c - 0.5) / 0.5)] : stand(t);
    }),
    cell(4, (t) => (t % 1.6 < 1 ? ['toben', 0, n('toben', t % 1.6), true] : stand(t, true))),
    cell(5, (t) => (t % 0.8 < 0.36 ? ['treffer', 0, (Math.floor(t / 0.8) % 3) * 2 + (t % 0.8 > 0.2 ? 1 : 0)] : stand(t))),
    cell(1, (t) => ['ball', spin(t), Math.floor(t * 12) & 3]),
  ];
  Object.keys(F.all).filter((m) => /^tod|^hut/.test(m)).forEach((m, k) => cells.push(cell(k * 2, (t) => {
    const c = t % 3.2;
    return c < 0.3 ? stand(t) : [m, 0, n(m, (c - 0.3) / 2.1)];
  })));
  return cells;
}
/** Marodeur und Flaschenteufel: mehrere Köpfe auf demselben Leib, in jeder Zelle nach 3,2 s ein anderer – der Soldat ist dann auch angeschlagen */
function motley(F) {
  const n = (m, k, from = 0, to = F.span(m)) => Math.min(to - 1, from + Math.floor(Math.max(0, k) * (to - from)));
  const cell = (first, fn) => (t) => {
    const [m, d, i, w] = fn(t);
    return [m, d, i + ((first + Math.floor(t / 3.2)) % F.faces) * F.span(m), !!w];
  };
  const spin = (t) => Math.floor(t / 0.4) & 7;
  const late = (t) => t >= 3.2;
  const pace = (m, speed) => (t) => [m, spin(t), Math.floor(t * speed * 8) & 7, late(t)];
  // [bewegung, Sekunden] hintereinander, zuletzt steht er
  const row = (parts, d) => (t) => {
    let c = t % 3.2;
    for (const [m, len, from, to] of parts) {
      if (c < len) return [m, d, n(m, c / len, from, to), late(t)];
      c -= len;
    }
    return ['bereit', d, Math.floor(t * 5) % F.span('bereit'), late(t)];
  };
  const has = (m) => !!F.all[m];
  const cells = [cell(0, (t) => ['wache', spin(t), [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 5, 5][Math.floor(t * 5) % 12]]), cell(1, pace('gehen', 1.1)), cell(0, pace('rennen', 1.5))];
  if (has('laden')) {
    cells.push(
      cell(1, (t) => ['seit', t % 3.2 < 1.6 ? 6 : 2, (Math.floor(t * 10) & 7) + (t % 3.2 < 1.6 ? 0 : 8), late(t)]),
      cell(0, pace('flucht', 1.5)),
      cell(1, row([['zielen', 0.9], ['feuer', 0.24, 0, 1], ['feuer', 0.2, 1, 4], ['feuer', 0.8, 4, 7]], 1)),
      cell(0, row([['laden', 2.9]], 2)),
      cell(1, row([['laden', 2.9]], 0)),
      cell(0, row([['ruf', 0.65], ['ruf', 0.65], ['ruf', 0.65]], 1)),
      cell(1, row([['hoch', 0.42], ['hieb', 0.6], ['bereit', 0.5], ['quer', 0.3], ['schwung', 0.5]], 1)),
    );
  } else
    cells.push(
      cell(1, (t) => ['bereit', 1, Math.floor(t * 10) & 7]),
      cell(2, (t) => ['bereit', 1, Math.floor(t * 10) & 7]),
      cell(2, row([['sturz', 0.46, 0, 5], ['sturz', 0.3, 5, 8]], 0)),
      cell(0, row([['sturz', 0.46, 0, 5], ['sturz', 0.3, 5, 8]], 2)),
      cell(0, row([['hoch', 0.28], ['hieb', 0.14, 0, 1], ['hieb', 0.4, 1, 5], ['sturz', 0.46, 0, 5], ['sturz', 0.3, 5, 8]], 1)),
      cell(1, row([['hoch', 0.28], ['hieb', 0.14, 0, 1], ['hieb', 0.4, 1, 5]], 2)),
    );
  cells.push(cell(0, (t) => (t % 0.8 < 0.36 ? ['treffer', spin(t), (Math.floor(t / 0.8) % 3) * 2 + (t % 0.8 > 0.2 ? 1 : 0), late(t)] : ['bereit', 1, 0, late(t)])));
  Object.keys(F.all).filter((m) => /^tod|^hut/.test(m)).forEach((m, k) => cells.push(cell(k, (t) => {
    const c = t % 3.2;
    return c < 0.3 ? ['bereit', 1, 0, late(t)] : [m, k & 1, Math.min(F.span(m) - 1, Math.floor((c - 0.3) * 12)), late(t) && m !== 'hut'];
  })));
  return cells;
}
/** Söldner: elf Waffen an demselben Leib, in jeder Zelle eine andere – erst jede im Feuer, dann seine Bewegungen, dann die Tode */
function armed(F) {
  const at = (w, fn) => (t) => {
    const [m, d, i, hurt] = fn(t);
    return [m, d & 7, Math.min(F.span(m) - 1, Math.floor(i)) + w * F.span(m), !!hurt];
  };
  const spin = (t) => Math.floor(t / 0.4) & 7;
  const late = (t) => t >= 3.2;
  const cells = Array.from({ length: F.faces }, (_, w) => at(w, (t) => {
    const c = t % 1.6;
    return c < 0.5 ? ['zielen', 1, (c * 4) % 2, late(t)] : c < 1.1 ? ['feuer', 1, ((c - 0.5) * 15) % 5, late(t)] : ['bereit', 1, (c * 4) % 2, late(t)];
  }));
  const loops = [['wache', 1, 5], ['ruf', 2, 5], ['gehen', 3, 9], ['rennen', 4, 12], ['vor', 5, 12]];
  for (const [m, w, v] of loops) cells.push(at(w, (t) => [m, spin(t), (t * v) % F.span(m), late(t)]));
  cells.push(at(6, (t) => ['seit', late(t) ? 2 : 6, ((t * 11) % 8) + (late(t) ? 8 : 0), false]));
  for (const [m, w, s, d] of [['rolle', 7, 0.5, 2], ['laden', 8, 1.4, 1], ['treffer', 9, 0.8, 1], ['taumel', 10, 1.2, 0]]) cells.push(at(w, (t) => [m, d, ((t % 1.6) / s) * F.span(m) < F.span(m) ? ((t % 1.6) / s) * F.span(m) : F.span(m) - 1, late(t)]));
  for (const [k, m] of Object.keys(F.all).filter((q) => /^tod|^hut/.test(q)).entries()) cells.push(at(k, (t) => {
    const c = t % 3.2;
    return c < 0.3 ? ['bereit', 1, 0, late(t)] : [m, k & 1, (c - 0.3) * 12, late(t) && m !== 'hut'];
  }));
  return cells;
}
/** Zellen nebeneinander: jede sagt zu jedem Augenblick, welches Bild sie zeigt */
function film(F, cells) {
  const shots = Array.from({ length: FRAMES }, (_, f) => cells.map((c) => {
    const [m, d, i, w] = c(f / FPS);
    return F.sketch(m, d, i, 1, !!w);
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
// (seit: 16 = acht nach links, acht nach rechts – wer fliegt, legt sich in die Kurve)
const MAY = { seit: [8, 16], vor: [8] };
function contract({ F, name, datei }) {
  const bad = [];
  // (wer mehrere Gesichter hat, hat alles so oft – und der Schemen seinen Walzer obendrein für jede Richtung, in die die Maske sehen kann)
  const have = (m, ...n) => n.some((k) => F.length(m) === k || (F.faces > 1 && F.length(m) % (k * F.faces) === 0)) || bad.push(`${m} hat ${F.length(m)} Bilder, erwartet werden ${n.join(' oder ')}`);
  for (const [m, n] of MUST) if (!F.all[m]) bad.push(`die Bewegung „${m}“ fehlt`);
    else have(m, n);
  if (!F.all.bereit || F.length('bereit') < 2) bad.push('„bereit“ braucht mindestens zwei Bilder');
  for (const m of Object.keys(MAY)) if (F.all[m]) have(m, ...MAY[m]);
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
  // (der Fürst zählt nicht nach Sekunden: Wie lange er ausholt, hängt davon ab, der wievielte er ist – WINDS. Marodeur und Flaschenteufel haben ihre
  // Zeiten in draw/marodeur.ts, das Gerippe in draw/gerippe.ts, der Söldner in draw/soeldner.ts)
  if ((F.all.hieb || F.all.laden || F.all.rolle) && !['fu', 'md', 'te', 'kn', 'so'].includes(F.id) && !mine('STEPS')) bad.push(`STEPS.${F.id} fehlt in bande.ts`);
  return bad;
}
/** Fingerabdruck aller Bilder, je Bewegung */
function prints(F) {
  const sums = {};
  const two = wears(F);
  every(F, (m, d, i) => {
    const h = (sums[m] ??= createHash('sha1'));
    for (const s of F.fine ? [1, 2] : [1]) for (const worn of two ? [false, true] : [false]) {
      const q = F.sketch(m, d, i, s, worn);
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
  const server = await createServer({ root, logLevel: 'error', server: { port: 5311, strictPort: false, watch: null } });
  await server.listen();
  const { ENEMIES } = await server.ssrLoadModule('/src/game/data/enemies.ts');
  if (!ENEMIES[type]?.drawn) stop(`„${type}“ ist keine gezeichnete Figur. Bekannt: ${Object.keys(ENEMIES).filter((k) => ENEMIES[k].drawn).join(', ')}`);
  const where = `arena=${opt.arena ?? 'gruft'}${opt.at ? `&at=${opt.at}` : ''}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  let errors = 0;
  const oops = (m) => errors++ < 5 && console.log('Fehler im Spiel: ' + String(m).split('\n').slice(0, 4).join('\n    '));
  page.on('pageerror', (e) => oops(e.stack || e));
  page.on('console', (m) => m.type() === 'error' && oops(m.text()));
  await page.addInitScript(holdClock);
  await page.goto(`${server.resolvedUrls.local[0]}?${where}&zoo=leer&nohud&debug`);
  await page.waitForFunction(() => window.game?.arena, null, { timeout: 60_000 });
  await page.evaluate(() => window.__hold());
  await page.waitForFunction(() => window.__ready());
  await page.evaluate(`(() => {
    const g = window.game, dt = ${STEP};
    let e, t = 0, yaw = -Math.PI / 2;
    const px = g.x, pz = g.z, far = ${type === 'lord' ? (act === 'kampf' ? 6.5 : 4.4) : act === 'kampf' ? 5 : 3.2};
    if (${!opt.at}) {
      // in der Arena steht ihm oft etwas im Weg: gefilmt wird dorthin, wo der Boden am weitesten frei und eben ist
      const A = g.arena, y = A.groundAt(px, pz);
      let best = 0;
      for (let k = 0; k < 24; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 12, c = Math.cos(a), s = Math.sin(a);
        let d = 0;
        while (d < 9 && [-0.5, 0, 0.5].every((w) => { const x = px + c * d - s * w, z = pz + s * d + c * w; return !A.collides(x, z, 0.45) && Math.abs(A.groundAt(x, z) - y) < 0.05; })) d += 0.25;
        if (d > best) { best = d; yaw = a; }
      }
    }
    const vx = Math.cos(yaw), vz = Math.sin(yaw);
    const neu = () => {
      g.enemies.length = 0;
      ${
        // (der Fürst erscheint, wie es sich gehört: mit allem, was ihn in dieser Arena ausmacht)
        type === 'lord' ? `g.lord.appear(); e = g.boss; e.x = px + vx * far; e.z = pz + vz * far; e.y = g.arena.groundAt(e.x, e.z); if (${act !== 'kampf'}) e.state = 1;` : `e = g.brood.spawn(${JSON.stringify(type)}, px + vx * far, pz + vz * far); e.state = 1;`
      }
      e.leapD = 0;
    };
    const treff = (n, breaker = false) => { const dx = e.x - g.x, dz = e.z - g.z, l = Math.hypot(dx, dz) || 1; g.damage(e, n, dx / l * 0.12, dz / l * 0.12, e.x, e.y + 0.65, e.z, true, breaker); };
    neu();
    ${A.start}; ${opt.start ?? ''};
    window.__film = (shoot) => {
      g.hp = g.maxHp = 1e6; g.iframes = 9; g.hurtFlash = 0; g.shake = 0; g.pickups.length = 0; g.choiceT = 0;
      ${A.bild}; ${opt.bild ?? ''};
      g.update(dt, { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false });
      t += dt;
      // die Kamera folgt ihm (oder dem, was von ihm übrig ist)
      // (fällt er, dann ihm nach und nicht dem, was er vorher verloren hat)
      const b = g.enemies[0] ?? g.gang.bodies.findLast((b) => b.move !== 'hut') ?? g.gang.bodies[0];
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
    const raw = await page.evaluate(([shoot, W, H, top]) => {
      window.__film(shoot);
      if (!shoot) return null;
      const src = document.querySelector('canvas');
      const c = (window.__c ??= new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }));
      const k = src.width / 960;
      c.drawImage(src, ((960 - W) / 2) * k, top * k, W * k, H * k, 0, 0, W, H);
      const d = c.getImageData(0, 0, W, H).data;
      let s = '';
      for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768));
      return btoa(s);
    }, [i % 2 === 0, W, H, +(opt.oben ?? 130)]);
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

// ---------------------------------------------------------------- Was man im Kampf wirklich von ihm sieht
/**
 * Viele Bilder nützen nichts, wenn man sie nie zu Gesicht bekommt. Drei von ihnen, nicht umzubringen, gegen einen Spieler, der erst steht,
 * dann seitwärts läuft, dann auf sie zugeht: aus welchen Richtungen sieht man sie, in welchen Bewegungen, und wie viele Bilder kommen vor?
 */
async function blick(...types) {
  let chromium;
  try {
    ({ chromium } = createRequire(import.meta.url)('playwright'));
  } catch {
    stop('Playwright fehlt: npm i -D playwright && npx playwright install chromium');
  }
  const server = await createServer({ root, logLevel: 'error', server: { port: 5331, strictPort: false, watch: null } });
  await server.listen();
  const { ENEMIES } = await server.ssrLoadModule('/src/game/data/enemies.ts');
  const browser = await chromium.launch();
  await Promise.all(types.map(async (type) => {
    if (!ENEMIES[type]?.drawn) stop(`„${type}“ ist keine gezeichnete Figur. Bekannt: ${Object.keys(ENEMIES).filter((k) => ENEMIES[k].drawn).join(', ')}`);
    const page = await browser.newPage({ viewport: { width: 480, height: 300 } });
    page.on('pageerror', (e) => console.log(`Fehler im Spiel (${type}): ${String(e.stack || e).slice(0, 300)}`));
    await page.addInitScript(holdClock);
    await page.goto(`${server.resolvedUrls.local[0]}?arena=${opt.arena ?? 'gruft'}&zoo=leer&nohud&debug`);
    await page.waitForFunction(() => window.game?.arena, null, { timeout: 60_000 });
    await page.evaluate(() => window.__hold());
    await page.waitForFunction(() => window.__ready());
    const q = await page.evaluate(async ({ type, sek, start }) => {
      const { Figur } = await import('/src/art/figur.ts');
      // (nur ihn zählen: mit --start kann man ihm andere danebenstellen, dem Glöckner etwa Zuhörer)
      const { CAST } = await import('/src/game/draw/bande.ts');
      const draw = Figur.prototype.frame;
      const dirs = [0, 0, 0, 0, 0],
        moves = {},
        seen = new Set();
      let n = 0,
        on = false;
      Figur.prototype.frame = function (h, m, d, f, size, worn) {
        if (on && this === CAST[type] && !/^tod|^hut|^ball/.test(m)) {
          dirs[this.dirs(m) === 3 ? Math.abs(d - 1) : Math.min(d, 8 - d)]++;
          moves[m] = (moves[m] ?? 0) + 1;
          seen.add(`${m} ${d} ${f}`);
          n++;
        }
        return draw.call(this, h, m, d, f, size, worn);
      };
      const g = window.game;
      const x0 = g.x,
        z0 = g.z;
      g.enemies.length = 0;
      const A = g.arena;
      for (let i = 0, k = 0; i < 3 && k < 60; k++) {
        // (nicht in einem Altar oder hinter einer Säule: dort stünde er nur herum)
        const a = g.yaw + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.35;
        const x = g.x + Math.cos(a) * 5.5,
          z = g.z + Math.sin(a) * 5.5;
        if (A.collides(x, z, 0.8) || !A.los(x, z, g.x, g.z, A.shot)) continue;
        const e = g.brood.spawn(type, x, z);
        Object.assign(e, { state: 1, seed: i * 1.9 + 0.4, cool: 0.5 + i * 0.7, hp: 1e6, maxHp: 1e6 });
        new Function('g', 'e', start)(g, e);
        i++;
      }
      const T = sek * 30;
      for (let t = 0; t < T; t++) {
        g.hp = g.maxHp = 1e6;
        g.iframes = 9;
        g.pickups.length = 0;
        for (const e of g.enemies) e.hp = e.maxHp;
        // (der Blick folgt dem Nächsten)
        const e = [...g.enemies].sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z))[0];
        if (e) g.yaw = Math.atan2(e.z - g.z, e.x - g.x);
        const part = Math.floor((t / T) * 3);
        g.update(1 / 30, { mx: part === 1 ? (Math.floor(t / 50) & 1 ? 1 : -1) : 0, mz: part === 2 ? 0.7 : 0, turn: 0, fire: false, alt: false, dash: false });
        if (Math.hypot(g.x - x0, g.z - z0) > 14) [g.x, g.z] = [x0, z0];
        on = t > 15;
        window.__step(66.7);
        if (t % 25 === 0) await new Promise((r) => setTimeout(r));
      }
      return { n, dirs, moves, seen: seen.size };
    }, { type, sek: +(opt.sek ?? 30), start: opt.start ?? '' });
    const pc = (v) => `${Math.round((100 * v) / Math.max(1, q.n))} %`;
    console.log(`${type}: vorn ${pc(q.dirs[0])}, halb vorn ${pc(q.dirs[1])}, Seite ${pc(q.dirs[2])}, halb hinten ${pc(q.dirs[3])}, hinten ${pc(q.dirs[4])} – ${q.seen} verschiedene Bilder`);
    console.log(`    ${Object.entries(q.moves).sort((a, b) => b[1] - a[1]).map(([m, v]) => `${m} ${pc(v)}`).join(', ')}`);
    await page.close();
  }));
  await browser.close();
  await server.close();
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
} else if (cmd === 'blick') {
  if (!rest[0]) stop('npm run figur -- blick <gegner> …   (gegner = Typ aus src/game/data/enemies.ts)');
  await blick(...rest);
} else if (['liste', 'bogen', 'gif', 'pruefen'].includes(cmd)) {
  await withFigures((list) => {
    if (cmd === 'liste') {
      for (const { datei, F } of rest.length ? rest.map((r) => find(list, r)) : list) {
        let n = 0;
        const all = Object.keys(F.all).reduce((s, m) => s + F.dirs(m) * F.length(m), 0);
        const t0 = performance.now();
        every(F, (m, d, i) => (n++, F.sketch(m, d, i, 1)));
        console.log(`${F.id}  ${datei.padEnd(10)} ${String(all).padStart(4)} Bilder, ${((performance.now() - t0) / n).toFixed(2)} ms je Bild${wears(F) ? ', auch angeschlagen' : ''}`);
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
} else stop(`„${cmd}“ kenne ich nicht: liste, neu, bogen, gif, szene, blick, pruefen (siehe scripts/figur.mjs)`);
