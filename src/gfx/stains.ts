// Was an der Arena klebt, auf dem Weg in den Level-Shader: je Fleck der Haut (game/gore/skin.ts) die Nummer seiner Seite,
// die Seiten selbst in einer großen Textur und die Farben der Sorten in einer winzigen. Hochgeladen wird je Bild nur, was
// sich geändert hat, und höchstens SEND Seiten: der Rest kommt im nächsten.
import { TILE } from '../art/tiles/ids';

/** Seiten nebeneinander und untereinander */
export const STAIN_COLS = 64,
  STAIN_PAGES = STAIN_COLS * 32;
/** Breite der Tabelle der Flecken */
export const STAIN_ROW = 256;
/** Der Zeitstempel eines Texels läuft von 1 bis hierher und beginnt dann von vorn */
export const STAMP_WRAP = 255;
/** So viele Sorten passen in die Farbtafel */
export const STAIN_KINDS = 16;
const SEND = 72;
/** Eckendaten: an diesem Platz steht, zu welchem Fleck eine Ecke gehört */
const PATCH_SLOT = 6;

export interface StainSource {
  readonly map: { readonly patches: Float32Array };
  /** je Fleck: Seite + 1 (0 = sauber) */
  readonly at: Uint16Array;
  atDirty: boolean;
  readonly px: Uint8Array;
  /** Seiten, die sich geändert haben */
  readonly dirty: number[];
  sent(page: number): void;
  readonly clock: number;
}

export class Stains {
  private readonly pages: WebGLTexture;
  private readonly table: WebGLTexture;
  private readonly tones: WebGLTexture;
  private buf: WebGLBuffer | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private verts = 0;
  private src: StainSource | null = null;
  private patches: Float32Array | null = null;
  private rows = 0;
  private on = false;

  constructor(private readonly gl: WebGL2RenderingContext) {
    const tex = (w: number, h: number): WebGLTexture => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (w) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
      for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
      return t;
    };
    this.pages = tex(STAIN_COLS * TILE, (STAIN_PAGES / STAIN_COLS) * TILE);
    this.tones = tex(8, STAIN_KINDS);
    this.table = tex(0, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16UI, 1, 1, 0, gl.RED_INTEGER, gl.UNSIGNED_SHORT, new Uint16Array(1));
    gl.bindTexture(gl.TEXTURE_2D, null);
    // (ohne eigene Angabe gehört jede Ecke zu keinem Fleck)
    gl.vertexAttrib1f(PATCH_SLOT, -1e6);
  }

  /** Farben der Sorten: je Zeile getrocknet, Rand, satt, Glanz (0..1) und (Leuchten, Nässe) */
  setTones(kinds: readonly { dry: readonly number[]; rim: readonly number[]; body: readonly number[]; shine: readonly number[]; glow: number; gloss: number }[]): void {
    const { gl } = this;
    const d = new Uint8Array(8 * STAIN_KINDS * 4);
    kinds.forEach((k, i) => {
      [k.dry, k.rim, k.body, k.shine, [k.glow, k.gloss, 0]].forEach((c, j) => d.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], (i * 8 + j) * 4));
    });
    gl.bindTexture(gl.TEXTURE_2D, this.tones);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 8, STAIN_KINDS, gl.RGBA, gl.UNSIGNED_BYTE, d);
  }

  /** Eine neue Arena ist geladen: ihre Geometrie weiß noch nichts von Flecken. */
  attach(vao: WebGLVertexArrayObject, verts: number): void {
    this.vao = vao;
    this.verts = verts;
    this.patches = null;
    this.on = false;
  }

  /** Vor jedem Bild: was gerade klebt (null = alles ist sauber). */
  show(src: StainSource | null): void {
    const { gl } = this;
    this.on = src !== null && this.vao !== null && src.map.patches.length === this.verts;
    if (!src || !this.on) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (this.patches !== src.map.patches) {
      this.patches = src.map.patches;
      gl.bindVertexArray(this.vao);
      this.buf ??= gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferData(gl.ARRAY_BUFFER, this.patches, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(PATCH_SLOT);
      gl.vertexAttribPointer(PATCH_SLOT, 1, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    }
    if (this.src !== src || src.atDirty) {
      const rows = src.at.length / STAIN_ROW;
      gl.bindTexture(gl.TEXTURE_2D, this.table);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
      if (rows === this.rows) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, STAIN_ROW, rows, gl.RED_INTEGER, gl.UNSIGNED_SHORT, src.at);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16UI, STAIN_ROW, rows, 0, gl.RED_INTEGER, gl.UNSIGNED_SHORT, src.at);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      this.rows = rows;
      this.src = src;
      src.atDirty = false;
    }
    if (src.dirty.length) {
      gl.bindTexture(gl.TEXTURE_2D, this.pages);
      const size = TILE * TILE * 4;
      for (const p of src.dirty.splice(0, SEND)) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, (p % STAIN_COLS) * TILE, Math.floor(p / STAIN_COLS) * TILE, TILE, TILE, gl.RGBA, gl.UNSIGNED_BYTE, src.px, p * size);
        src.sent(p);
      }
    }
  }

  /** Reicht dem Level-Shader alles hinein (er ist gerade aktiv). */
  bind(p: { u(name: string): WebGLUniformLocation | null }): void {
    const { gl } = this;
    [this.pages, this.table, this.tones].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE4 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(p.u('uStain'), 4);
    gl.uniform1i(p.u('uStainAt'), 5);
    gl.uniform1i(p.u('uStainTone'), 6);
    gl.uniform2f(p.u('uStainK'), this.on ? 1 : 0, this.src ? 1 + (this.src.clock % STAMP_WRAP) : 0);
  }
}
