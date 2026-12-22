// Abdeckung für den Rauchtest (npm run smoke -- --abdeckung): welche Zeilen des Spielcodes laufen
// in keinem der Fälle? Gedacht für Umbauten: ein grüner Rauchtest sagt nur etwas über Code, der
// dabei auch läuft. Was hier als nie gelaufen steht, braucht eine eigene Prüfung (diff-lauf.mjs).
//
// Chromium zählt Blöcke im übersetzten Modul, das Vite ausliefert; die eingebettete Source-Map
// führt sie auf die Zeilen der .ts-Datei zurück. Bericht: smoke-out/abdeckung.txt
//
// Jeder Lauf legt ab, was bei ihm lief (smoke-out/abdeckung/<lauf>.json); der Bericht zählt alle Läufe
// auf demselben Stand des Codes zusammen. Erst der Rauchtest, dann die Szenarien (diff-lauf.mjs, auch
// mehrere gleichzeitig) – was dann noch im Bericht steht, hat keiner von ihnen erreicht.

import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Source-Map-Mappings → je erzeugter Zeile: [Spalte, Quellzeile (0-basiert)][] */
const decode = (mappings) => {
  const out = [];
  let srcLine = 0;
  for (const line of mappings.split(';')) {
    const segs = [];
    let col = 0;
    for (const seg of line.split(',')) {
      if (!seg) continue;
      const v = [];
      let n = 0,
        shift = 0;
      for (const ch of seg) {
        const d = B64.indexOf(ch);
        n += (d & 31) << shift;
        if (d & 32) shift += 5;
        else {
          v.push(n & 1 ? -(n >>> 1) : n >>> 1);
          n = shift = 0;
        }
      }
      col += v[0];
      if (v.length >= 4) {
        srcLine += v[2];
        segs.push([col, srcLine]);
      }
    }
    out.push(segs);
  }
  return out;
};

/** gesammelte Abdeckung je Datei: ob ein Zeichen des ausgelieferten Codes je lief */
const seen = new Map();

/** Ergebnis von page.coverage.stopJSCoverage() einsammeln (nur Dateien unter src/) */
export const collect = (entries) => {
  for (const e of entries) {
    const m = /\/(src\/[^?]+\.ts)(\?|$)/.exec(e.url);
    if (!m || !e.source) continue;
    const file = m[1];
    let s = seen.get(file);
    if (!s) seen.set(file, (s = { source: e.source, ran: new Uint8Array(e.source.length) }));
    if (s.source !== e.source) continue;
    // Bereiche sind geschachtelt und sortiert: der genauere (spätere) gilt
    const now = new Uint8Array(e.source.length);
    for (const f of e.functions) for (const r of f.ranges) now.fill(r.count > 0 ? 1 : 0, r.startOffset, r.endOffset);
    for (let i = 0; i < now.length; i++) s.ran[i] |= now[i];
  }
};

const hash = (source) => createHash('sha1').update(source).digest('hex');

/** diesen Lauf ablegen und die abgelegten Läufe auf demselben Stand des Codes dazuzählen */
const merge = (dir, run) => {
  mkdirSync(dir, { recursive: true });
  const mine = {};
  for (const [file, { source, ran }] of seen) mine[file] = { hash: hash(source), ran: Buffer.from(ran).toString('latin1').replace(/\0/g, '0').replace(/\x01/g, '1').replace(/0+|1+/g, (m) => m[0] + m.length + ',') };
  writeFileSync(join(dir, run + '.json'), JSON.stringify(mine));
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.json') || f === run + '.json') continue;
    for (const [file, o] of Object.entries(JSON.parse(readFileSync(join(dir, f), 'utf8')))) {
      const s = seen.get(file);
      if (!s || mine[file].hash !== o.hash) continue;
      let i = 0;
      for (const m of o.ran.split(',')) {
        const n = Number(m.slice(1));
        if (m[0] === '1') s.ran.fill(1, i, i + n);
        i += n;
      }
    }
  }
};

/** Bericht schreiben (run = Name dieses Laufs); liefert die Zahl nie gelaufener Zeilen */
export const report = (root, outDir, run) => {
  merge(join(outDir, 'abdeckung'), run);
  const lines = [];
  let total = 0;
  for (const [file, { source, ran }] of [...seen].sort()) {
    const mm = /sourceMappingURL=data:application\/json;(?:charset=utf-8;)?base64,([A-Za-z0-9+/=]+)/.exec(source);
    if (!mm) continue;
    const map = decode(JSON.parse(Buffer.from(mm[1], 'base64').toString('utf8')).mappings);
    const orig = readFileSync(join(root, file), 'utf8').split('\n');
    // je Originalzeile: Zeichen gelaufen / nicht gelaufen
    const yes = new Int32Array(orig.length),
      no = new Int32Array(orig.length);
    let gl = 0,
      gc = 0,
      seg = 0;
    for (let i = 0; i < source.length; i++) {
      const ch = source.charCodeAt(i);
      if (ch === 10) {
        gl++;
        gc = 0;
        seg = 0;
        continue;
      }
      const segs = map[gl];
      if (segs && ch > 32) {
        while (seg + 1 < segs.length && segs[seg + 1][0] <= gc) seg++;
        const s = segs[seg];
        if (s && s[0] <= gc && s[1] < orig.length) (ran[i] ? yes : no)[s[1]]++;
      }
      gc++;
    }
    const cold = [];
    for (let i = 0; i < orig.length; i++) if (no[i] > 0) cold.push(i);
    if (!cold.length) continue;
    lines.push(`== ${file}: ${cold.length} Zeilen ganz oder teilweise nie gelaufen`);
    total += cold.length;
    for (let k = 0; k < cold.length; ) {
      let j = k;
      while (j + 1 < cold.length && cold[j + 1] === cold[j] + 1) j++;
      // die Methode, in der der Block steht
      let fn = '';
      for (let i = cold[k]; i >= 0; i--) {
        const m = /^  (?:private |readonly |static |get |set )*([A-Za-z_]\w*)\s*\(/.exec(orig[i]);
        if (m) {
          fn = m[1];
          break;
        }
      }
      const part = (i) => (yes[i] > 0 ? '~' : ' ');
      lines.push(`${file}:${cold[k] + 1}${j > k ? '-' + (cold[j] + 1) : ''}  [${fn}]`);
      for (let i = cold[k]; i <= Math.min(cold[j], cold[k] + 5); i++) lines.push(`  ${part(i)}${String(i + 1).padStart(5)} ${orig[i].trim().slice(0, 140)}`);
      if (cold[j] > cold[k] + 5) lines.push(`        … ${cold[j] - cold[k] - 5} weitere`);
      k = j + 1;
    }
  }
  writeFileSync(join(outDir, 'abdeckung.txt'), lines.join('\n') + '\n');
  return total;
};
