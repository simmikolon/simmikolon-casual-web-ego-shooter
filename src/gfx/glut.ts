// Glut im Shader: Fläche, Fall und Saum. Das Muster liefert art/glut.ts als Zahlen, die Karte sagt je Zelle, wo Ufer und Fälle sind
// (Arena.glutMap); hier wird beides zu Farbe. Alles bewegt sich in ganzen Bildpunkten und springt zwischen festen Farbstufen – gemalt, nicht
// verlaufend.
import { GLUT, GLUT_STUFEN, glutMuster, HITZE } from '../art/glut';
import { HEAT } from '../art/tiles/common';
import { ramp, type Col } from './pix';

/** erkaltete Haut: vom Schatten bis zur Kante, die das Licht fängt */
const HAUT = ramp('#0b0708', '#170e0e', '#261715', '#3b2620', '#5b4035');

const vec = (c: Col): string => `vec3(${[16, 8, 0].map((s) => (((c >> s) & 255) / 255).toFixed(4)).join(', ')})`;
const farben = (name: string, F: Col[]): string => `const vec3 ${name}[${F.length}] = vec3[${F.length}](${F.map(vec).join(', ')});`;

export const GLUT_GLSL = `
uniform sampler2DArray uGlut; // das Muster, siehe art/glut.ts
uniform sampler2D uGlutMap;   // je Zelle: r = Ufer (acht Nachbarn), g = Fälle (vier Nachbarn), a = hier ist Glut
${farben('GLUT_HEISS', HEAT)}
${farben('GLUT_HAUT', HAUT)}
vec4 glutAt(ivec2 q, int lage, int lod){ return texelFetch(uGlut, ivec3((q >> lod) & (${GLUT - 1} >> lod), lage), lod); }
// Abstand zur nächsten Kante, deren Bit gesetzt ist (in Bildpunkten); f = Ort in der Zelle
float glutRand(int m, vec2 f){
  vec2 g = 64.0 - f;
  float d = 99.0;
  if ((m & 1) != 0) d = min(d, f.x);
  if ((m & 2) != 0) d = min(d, g.x);
  if ((m & 4) != 0) d = min(d, f.y);
  if ((m & 8) != 0) d = min(d, g.y);
  if ((m & 16) != 0) d = min(d, length(f));
  if ((m & 32) != 0) d = min(d, length(vec2(g.x, f.y)));
  if ((m & 64) != 0) d = min(d, length(vec2(f.x, g.y)));
  if ((m & 128) != 0) d = min(d, length(g));
  return d;
}
// so warm ist es hier gerade: große Flecken, die über die Fläche ziehen (-1..1)
float glutWarm(vec2 w){
  return (sin(w.x * 0.71 + uTime * 0.33) + sin(w.y * 0.83 - uTime * 0.27) + sin((w.x + w.y) * 0.47 + uTime * 0.21) + sin((w.x - w.y) * 1.3 - uTime * 0.46) * 0.6) / 3.6;
}
// rgb = Farbe, a = 1: Haut, die Licht braucht – sonst glüht es, und zwar so stark: 0 = kaum, 0.5 = weiß
vec4 glutFlaeche(vec2 w, int lod){
  ivec2 P = ivec2(floor(w * 64.0));
  vec2 f = vec2(P & 63) + 0.5;
  vec4 zelle = texelFetch(uGlutMap, P >> 6, 0);
  float warm = glutWarm(w);
  // die Schollen treiben, und die Strömung zieht sie hin und her
  ivec2 Q = P + ivec2(floor(vec2(uTime * 3.0 + 2.6 * sin(float(P.y) * 0.041 + uTime * 0.55), uTime * 1.8 + 2.6 * sin(float(P.x) * 0.037 - uTime * 0.43))));
  vec4 m = glutAt(Q, 0, lod);
  float schliere = glutAt(Q + ivec2(floor(uTime * 11.0), floor(uTime * 6.0)), 0, lod).a - 0.5;
  float hitze = (m.r * 2.0 - 1.0) * ${HITZE.toFixed(2)} + warm * 0.17 - 0.06;

  // wo ein Fall aufschlägt, reißt die Haut auf, und es brodelt
  float fuss = glutRand(int(zelle.g * 255.0 + 0.5), f);
  if (fuss < 64.0) {
    float brodeln = glutAt(P + ivec2(floor(uTime * 17.0), -floor(uTime * 23.0)), 0, lod).a - 0.5;
    hitze += (0.7 + brodeln * 2.2) * exp(-fuss / 19.0);
  }
  // am Ufer erkaltet sie: ein Saum aus Schlacke, und dort, wo sie an den Stein leckt, eine helle Linie
  float ufer = zelle.a < 0.5 ? 0.0 : glutRand(int(zelle.r * 255.0 + 0.5), f);
  if (ufer < 40.0) {
    float zacke = (m.a - 0.5) * 9.0;
    float welle = 2.6 + 1.5 * sin(uTime * 1.3 + w.x * 2.1 + w.y * 1.7) + zacke * 0.5;
    if (ufer < welle) hitze = max(hitze, 0.5 - ufer * 0.09 + schliere * 0.5);
    else hitze -= 0.75 * (1.0 - smoothstep(5.0, 19.0, ufer + zacke));
  }

  if (hitze > -0.05) {
    // (oben gestaucht: weiß ist nur der Kern)
    hitze = min(hitze, 0.5 + hitze * 0.42) + schliere * 0.7 * smoothstep(0.1, 0.5, hitze);
    int k = hitze > 0.99 ? 6 : hitze > 0.86 ? 5 : hitze > 0.68 ? 4 : hitze > 0.48 ? 3 : hitze > 0.28 ? 2 : hitze > 0.1 ? 1 : 0;
    return vec4(GLUT_HEISS[k], float(k) / 12.0);
  }
  // Haarrisse gehen auf, wo es wärmer wird
  float riss = m.b + warm * 0.2 + max(hitze, -0.9) * 0.22;
  if (riss > 0.86) return vec4(GLUT_HEISS[riss > 1.02 ? 2 : riss > 0.93 ? 1 : 0], 0.04);
  // darunter schimmert die Hitze durch die dünne Haut am Rand der Schollen
  if (hitze > -0.17 && m.g < 0.52) return vec4(GLUT_HEISS[0] * 0.72, 0.0);
  float ton = m.g * 6.4 - 1.35 + (hitze > -0.3 ? 0.5 : 0.0);
  return vec4(GLUT_HAUT[clamp(int(floor(ton + 0.5)), 0, 4)], 1.0);
}
// Glutfall: a läuft an der Wand entlang, y nach oben, fuss = Höhe über dem Becken in Schritten
vec4 glutFall(float a, float y, float fuss, int lod){
  ivec2 P = ivec2(floor(vec2(a, -y) * 64.0));
  int lahm = int(floor(uTime * 40.0)), flink = int(floor(uTime * 92.0));
  int w = int(floor((glutAt(ivec2(P.x, P.y - int(floor(uTime * 26.0))), 1, lod).a - 0.5) * 15.0));
  vec2 breit = glutAt(ivec2(P.x + w, P.y - lahm), 1, lod).rb;
  float duenn = glutAt(ivec2(P.x + w, P.y - flink), 1, lod).g;
  float h = breit.x * 0.8 + duenn * 0.46 - 0.16;
  // die Strähnen sind rund: links fangen sie Licht, rechts fällt es ab
  float neben = glutAt(ivec2(P.x + w + 3, P.y - lahm), 1, lod).r;
  h += clamp((breit.x - neben) * 1.1, -0.1, 0.1);
  h += 0.12 * exp(-max(fuss, 0.0) * 5.0);
  // auf den dunklen Strähnen treibt erkaltete Haut, in Fetzen
  if (h < 0.47 && breit.y > 0.57) return vec4(breit.y > 0.63 ? GLUT_HAUT[breit.y > 0.7 ? 3 : 2] : GLUT_HEISS[0], breit.y > 0.63 ? 1.0 : 0.0);
  int k = h > 0.9 ? 6 : h > 0.77 ? 5 : h > 0.64 ? 4 : h > 0.51 ? 3 : h > 0.39 ? 2 : h > 0.28 ? 1 : 0;
  return vec4(GLUT_HEISS[k], float(k) / 12.0);
}
`;

/** Hält Muster und Karte der Glut auf der Grafikkarte. Karten ohne Glut laden nichts davon. */
export class Glut {
  private muster: WebGLTexture | null = null;
  private karte: WebGLTexture | null = null;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    /** erste freie Textureinheit; belegt zwei */
    private readonly unit: number,
  ) {}

  /** map = vier Bytes je Zelle (Arena.glutMap), null = in dieser Karte gibt es keine Glut */
  load(map: Uint8Array | null, w: number, h: number): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    if (map && !this.muster) {
      const stufen = glutMuster();
      this.muster = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.muster);
      stufen.forEach((px, s) => gl.texImage3D(gl.TEXTURE_2D_ARRAY, s, gl.RGBA8, GLUT >> s, GLUT >> s, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, px));
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LEVEL, GLUT_STUFEN - 1);
      this.raster(gl.TEXTURE_2D_ARRAY, gl.NEAREST_MIPMAP_NEAREST);
    }
    this.karte ??= gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.karte);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, map ? w : 1, map ? h : 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, map ?? new Uint8Array(4));
    this.raster(gl.TEXTURE_2D, gl.NEAREST);
  }

  private raster(target: number, min: number): void {
    const { gl } = this;
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(target, s, gl.CLAMP_TO_EDGE);
  }

  /** Reicht dem Level-Shader beides hinein (er ist gerade aktiv). */
  bind(p: { u(name: string): WebGLUniformLocation | null }): void {
    const { gl, unit } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.muster);
    gl.activeTexture(gl.TEXTURE0 + unit + 1);
    gl.bindTexture(gl.TEXTURE_2D, this.karte);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(p.u('uGlut'), unit);
    gl.uniform1i(p.u('uGlutMap'), unit + 1);
  }
}
