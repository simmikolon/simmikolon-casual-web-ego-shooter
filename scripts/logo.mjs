// Schreibt das Logo als Bilddateien, freigestellt: für README, Store-Seiten, Videos, Plakate. Das Spiel selbst zeichnet
// es zur Laufzeit (src/art/logo.ts), mit fließendem Blut (src/hud/logoblut.ts), und braucht keine davon.
//
//   npm run logo          schreibt docs/logo/ neu und setzt das Zeichen als Symbol in index.html ein
//   npm run logo -- 75    ... mit dem Blut nach 75 statt 33 Sekunden (es fließt ja: jede Sekunde sieht anders aus)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { gif, png, Sheet } from './lib/bilder.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'docs', 'logo');
const MOMENT = Number(process.argv[2] ?? 33);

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
  // ein Augenblick aus dem Titel: so lange (s) hat es da schon geblutet
  const { LogoBlood } = await vite.ssrLoadModule('/src/hud/logoblut.ts');
  const art = buildLogo();
  const blood = new LogoBlood(art, () => 1e3);
  // erst der Film: acht Sekunden, auf Schwarz, unten etwas Platz für die Tropfen
  const FPS = 15,
    { w, h } = art.logo;
  const film = [];
  blood.skip(MOMENT - 8, 1);
  for (let n = 0; n < 8 * FPS; n++) {
    blood.update(1 / FPS, 1);
    const s = new Sheet(w, h + 16, [10, 6, 16]);
    for (const pix of [art.logo, blood.paint(), art.eyes]) s.put({ pix, ax: 0, ay: 0 }, 0, 0, 1);
    for (const d of blood.drops) {
      const dot = { w: d.big ? 2 : 1, h: d.big ? 3 : 1 };
      for (let y = 0; y < dot.h; y++)
        for (let x = 0; x < dot.w; x++) {
          const X = Math.floor(d.x) + x,
            Y = Math.floor(d.y) + y;
          if (X >= 0 && Y >= 0 && X < s.w && Y < s.h) s.d.set([190, 26, 28], (Y * s.w + X) * 3);
        }
    }
    film.push(s);
  }
  writeFileSync(join(OUT, 'hellspam-logo.gif'), gif(film, FPS, 3));
  console.log(`docs/logo/hellspam-logo.gif  ${w * 3} x ${(h + 16) * 3}, 8 s`);
  art.logo.blit(blood.paint(), 0, 0);
  art.logo.blit(art.eyes, 0, 0);
  write('hellspam-logo.png', art.logo, 5);
  write('hellspam-logo-gross.png', art.logo, 15);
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
