// Der gemalte Himmel: Was am Himmel steht, ist gezeichnet (art/himmel), hier bekommt es Farbe und Bewegung. Wie beim gerechneten Himmel
// (SKY_FS) ist es ein Panorama, das nur mit dem Blickwinkel mitwandert – aber doppelt so fein. Jede Karte hat ihren eigenen Shader.
import type { Himmelsbild, Himmelsname } from '../../art/himmel';
import { KLOSTER_FS } from './kloster';
import { KRYPTA_FS } from './krypta';
import { RABENSTEIN_FS } from './rabenstein';
import { SONNENGRAB_FS } from './sonnengrab';
import { STADT_FS } from './stadt';
import { TIEFSEE_FS } from './tiefsee';

const FS: Partial<Record<Himmelsname, string>> = { kloster: KLOSTER_FS, krypta: KRYPTA_FS, rabenstein: RABENSTEIN_FS, sonnengrab: SONNENGRAB_FS, tiefsee: TIEFSEE_FS };

/** Welcher Shader diesen Himmel zeichnet (die Stadt hat für alle Etagen denselben) */
export const himmelFS = (name: Himmelsname): string => FS[name] ?? STADT_FS;

/** Hält das gemalte Bild auf der Grafikkarte. Karten mit gerechnetem Himmel laden nichts davon. */
export class Himmel {
  private tex: WebGLTexture | null = null;
  private bild: Himmelsbild | null = null;

  constructor(private readonly gl: WebGL2RenderingContext) {}

  /** Welchen gemalten Himmel hat die geladene Karte? */
  get name(): Himmelsname | null {
    return this.bild?.name ?? null;
  }

  load(b: Himmelsbild | null): void {
    const { gl } = this;
    if (b === this.bild) return;
    this.bild = b;
    if (this.tex) gl.deleteTexture(this.tex);
    this.tex = null;
    if (!b) return;
    this.tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, b.w, b.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, b.d);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST);
    for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
  }

  bind(p: { u(name: string): WebGLUniformLocation | null }): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(p.u('uBild'), 0);
  }
}
