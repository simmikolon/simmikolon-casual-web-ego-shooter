// Bilder schreiben für die Werkstatt (figur.mjs): Leinwand, PNG und GIF, ohne fremde Hilfe – und die Uhr, mit
// der sich das Spiel Bild für Bild filmen lässt.
import { deflateSync } from 'node:zlib';

/** Leinwand mit drei Bytes je Punkt */
export class Sheet {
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
        // (die Farbe des Söldners ist ein Schlüssel, den erst der Shader einlöst – hier ist er einfach türkis)
        const key = d[i] > 12 && Math.abs(d[i] - d[i + 2]) < 6 && d[i + 1] < d[i] * 0.12;
        this.d[o] = key ? d[i] * 0.2 : d[i];
        this.d[o + 1] = key ? d[i] * 0.86 : d[i + 1];
        this.d[o + 2] = d[i + 2];
      }
    }
  }
}

const CRC = Int32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
/** n = Bytes je Punkt: 3, oder 4 mit Deckkraft */
export function png({ w, h, d }, n = 3) {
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
  head.set([8, n === 4 ? 6 : 2, 0, 0, 0], 8);
  const raw = Buffer.alloc(h * (w * n + 1));
  for (let y = 0; y < h; y++) d.copy(raw, y * (w * n + 1) + 1, y * w * n, (y + 1) * w * n);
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
export function gif(frames, fps, z = 1, still = 0) {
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

/** Im Browser, vor dem Spiel: Uhr und Bildtakt liegen in unserer Hand – der Film ruckelt nicht, egal wie langsam der Rechner ist */
export const holdClock = () => {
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
};
