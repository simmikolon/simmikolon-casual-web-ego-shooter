// Grafikschau (?debug=art): alle Kacheln und Sprites statt des Spiels.
import { fineTile } from '../art/tiles/fein';
import { TILE } from '../art/tiles/ids';
import type { Atlas } from '../gfx/atlas';
import { Pix } from '../gfx/pix';
import { params } from '../params';

/** Zeigt alle erzeugten Grafiken vergrößert an (?debug=art) – nur zum Entwickeln. scenery = die Kulisse, die sonst erst mit ihrer Karte geladen wird */
export function showArt(canvas: HTMLCanvasElement, { list: tiles, data }: { list: Pix[]; data: Uint8Array }, atlas: Atlas, scenery: Record<string, Pix>): void {
  canvas.style.display = 'none';
  document.body.style.overflow = 'auto';
  document.documentElement.style.overflow = 'auto';
  document.body.style.background = '#241b33';
  const put = (data: ArrayLike<number>, w: number, h: number, scale: number): void => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const a = data[i * 4 + 3];
      img.data[i * 4] = data[i * 4];
      img.data[i * 4 + 1] = data[i * 4 + 1];
      img.data[i * 4 + 2] = data[i * 4 + 2];
      img.data[i * 4 + 3] = a === 0 ? 0 : 255;
    }
    ctx.putImageData(img, 0, 0);
    c.style.cssText = `width:${w * scale}px;height:${h * scale}px;image-rendering:pixelated;margin:${params.has('je') ? 0 : 6}px;vertical-align:top`;
    document.body.appendChild(c);
  };
  const zoom = Number(params.get('zoom') ?? 4);
  // Kacheln in Zeilen zu je 13, damit auch viele auf den Schirm passen (&je=4: zu je vier, für Bilder aus mehreren Kacheln)
  const PER_ROW = Number(params.get('je') ?? 13);
  // (eine freie Nummer bleibt leer, damit man die übrigen weiter abzählen kann)
  const hole = new Pix(TILE, TILE);
  // &ab=163 zeigt die Kacheln erst ab dieser Nummer
  for (let k0 = Number(params.get('ab') ?? 0); k0 < tiles.length; k0 += PER_ROW) {
    // manche sind doppelt so fein gezeichnet (art/tiles/fein; mit &fein alle): kommt eine vor, ist es die ganze Zeile
    const row = Array.from({ length: Math.min(PER_ROW, tiles.length - k0) }, (_, k) => fineTile(k0 + k, params.has('fein') ? data : undefined) ?? tiles[k0 + k] ?? hole);
    const S = Math.max(...row.map((t) => t.w));
    const strip = new Uint8Array(S * row.length * S * 4);
    row.forEach((t, k) => {
      const f = t.w / S;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const i = (Math.floor(y * f) * t.w + Math.floor(x * f)) * 4;
        strip.set(t.d.subarray(i, i + 4), (y * S * row.length + k * S + x) * 4);
      }
    });
    put(strip, S * row.length, S, (zoom * TILE) / S);
    document.body.appendChild(document.createElement('br'));
  }
  // &spr=ping zeigt nur die Sprites, deren Name so beginnt – jedes für sich, auf Nachtblau
  const only = params.get('spr');
  if (only !== null) {
    document.body.replaceChildren();
    document.body.style.background = '#16263a';
    for (const name of [...Object.keys(atlas.rects), ...Object.keys(scenery)].sort()) {
      if (!name.startsWith(only)) continue;
      const p = scenery[name];
      if (p) {
        put(p.d, p.w, p.h, zoom);
        continue;
      }
      const r = atlas.rects[name];
      const d = new Uint8Array(r.w * r.h * 4);
      for (let y = 0; y < r.h; y++) d.set(atlas.data.subarray(((r.y + y) * atlas.size + r.x) * 4, ((r.y + y) * atlas.size + r.x + r.w) * 4), y * r.w * 4);
      put(d, r.w, r.h, zoom);
    }
    return;
  }
  put(atlas.data, atlas.size, atlas.size, zoom);
  document.body.appendChild(document.createElement('br'));
  for (const name of Object.keys(scenery).sort()) put(scenery[name].d, scenery[name].w, scenery[name].h, zoom);
}
