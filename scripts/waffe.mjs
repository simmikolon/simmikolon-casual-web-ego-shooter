// Werkstatt für die klassischen Waffen (src/art/waffen/arsenal): zeichnet jede Haltung so, wie sie im Spiel steht, mit dem Fadenkreuz in der
// Mitte, und schreibt PNGs nach figur-out/.
//   node scripts/waffe.mjs [Waffe] [--z 3]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { png, Sheet } from './lib/bilder.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'figur-out');
const args = process.argv.slice(2);
const at = args.indexOf('--z');
const Z = at >= 0 ? +args.splice(at, 2)[1] : 3;
const W = 427,
  H = 240;

const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
try {
  const { STAND, haltungen, zeichne } = await server.ssrLoadModule('/src/art/waffen/arsenal/arsenal.ts');
  mkdirSync(OUT, { recursive: true });
  for (const art of Object.keys(STAND)) for (const zwei of [false, true]) {
    const name = art + (zwei ? '-zwei' : ''),
      namen = haltungen(art, zwei);
    if (args[0] ? !name.startsWith(args[0]) : zwei && ['flinte', 'plasma', 'chaingun', 'doppelflinte', 'raketenwerfer', 'plasmagewehr', 'laser', 'machete', 'granatwerfer', 'gravitation'].includes(art)) continue;
    const spalten = Math.min(3, namen.length),
      zeilen = Math.ceil(namen.length / spalten);
    const s = new Sheet(W * spalten * Z, H * zeilen * Z, [30, 27, 38]);
    const t0 = performance.now();
    namen.forEach((n, i) => {
      const ox = (i % spalten) * W * Z,
        oy = Math.floor(i / spalten) * H * Z;
      for (let y = 0; y < H * Z; y++) for (const x of [0, W * Z - 1]) s.d.set([70, 60, 80], ((oy + y) * s.w + ox + x) * 3);
      for (let x = 0; x < W * Z; x++) s.d.set([70, 60, 80], (oy * s.w + ox + x) * 3);
      for (const seite of zwei ? [1, -1] : [1]) {
        const { bild, spur } = zeichne({ art, haltung: n, seite, zwei });
        for (const b of spur ? [spur, bild] : [bild]) {
        // (was unter dem Bildrand liegt, sieht man auch im Spiel nicht)
        const cut = { w: b.pix.w, h: b.pix.h, d: b.pix.d.slice() };
        for (let v = 0; v < cut.h; v++) for (let u = 0; u < cut.w; u++) {
          const X = b.x + u,
            Y = b.y + v;
          if (X < -W / 2 || X >= W / 2 || Y >= H / 2) cut.d[(v * cut.w + u) * 4 + 3] = 0;
        }
        s.put({ pix: cut, ax: 0, ay: 0 }, ox + Math.round(W / 2 + b.x) * Z, oy + Math.round(H / 2 + b.y) * Z, Z);
        }
      }
      const [cx, cy] = [ox + Math.round(W / 2) * Z, oy + (H / 2) * Z];
      for (let d = -4; d <= 4; d++) if (Math.abs(d) > 1) for (let a = 0; a < Z; a++) for (let c = 0; c < Z; c++) {
        s.d.set([160, 255, 160], ((cy + a) * s.w + cx + d * Z + c) * 3);
        s.d.set([160, 255, 160], ((cy + d * Z + a) * s.w + cx + c) * 3);
      }
    });
    const file = join(OUT, `waffe-${name}.png`);
    writeFileSync(file, png(s));
    console.log(`${file}  ${namen.join(' ')}  (${Math.round((performance.now() - t0) / namen.length)} ms je Bild)`);
  }
} finally {
  await server.close();
}
