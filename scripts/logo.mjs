// Schreibt das Logo als Bilddateien, freigestellt: für README, Store-Seiten, Videos, Plakate. Das Spiel selbst zeichnet
// es zur Laufzeit (src/art/logo.ts) und braucht keine davon.
//
//   npm run logo     schreibt docs/logo/ neu und setzt das Zeichen als Symbol in index.html ein

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { png } from './lib/bilder.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'docs', 'logo');

/** Pix (Deckkraft 128 heißt dort: leuchtet) als Bild, jeder Punkt z-fach so groß */
function sheet(p, z) {
  const w = p.w * z,
    h = p.h * z;
  const d = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (Math.floor(y / z) * p.w + Math.floor(x / z)) * 4,
        o = (y * w + x) * 4;
      if (!p.d[i + 3]) continue;
      d[o] = p.d[i];
      d[o + 1] = p.d[i + 1];
      d[o + 2] = p.d[i + 2];
      d[o + 3] = 255;
    }
  return { w, h, d };
}

const vite = await createServer({ root, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { buildLogo, buildIcon } = await vite.ssrLoadModule('/src/art/logo.ts');
  mkdirSync(OUT, { recursive: true });
  const write = (name, p, z) => {
    writeFileSync(join(OUT, name), png(sheet(p, z), 4));
    console.log(`docs/logo/${name}  ${p.w * z} x ${p.h * z}`);
  };
  const { logo } = buildLogo(2);
  write('hellspam-logo.png', logo, 2);
  write('hellspam-logo-gross.png', logo, 6);
  write('hellspam-zeichen.png', buildIcon(64), 8);

  const page = join(root, 'index.html');
  const icon = 'data:image/png;base64,' + png(sheet(buildIcon(32), 1), 4).toString('base64');
  const html = readFileSync(page, 'utf8');
  const next = html.replace(/(rel="icon"\s+href=")[^"]*/, (_, a) => a + icon);
  if (!next.includes(icon)) throw new Error('index.html: kein <link rel="icon"> gefunden');
  writeFileSync(page, next);
} finally {
  await vite.close();
}
