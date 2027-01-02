// Alle GLSL-Shader (WebGL2 / GLSL ES 3.00).
import { GATE_HALF, GATE_R, GATE_SPRING } from '../art/portal';
import { LENS_EDGE } from '../art/visor';
import { GLUT_GLSL } from './glut';
import { STAIN_COLS, STAIN_ROW } from './stains';

export const MAX_LIGHTS = 64;
/** Köpfe der Taschenlampe (game/mechanics/torch.ts) */
export const MAX_SPOTS = 3;

export const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

export const BAYER = `
const float BAYER[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float bayer(ivec2 p){ return (BAYER[(p.x & 3) + (p.y & 3) * 4] + 0.5) / 16.0; }
`;

// Taschenlampe und Nebelschwaden – gemeinsam für Level und Sprites.
// Die Lampe wirft bis zu drei Lichtkegel vom Betrachter aus. Weil sie nah am Auge sitzt, braucht sie keine Schatten:
// was sie nicht erreicht, sieht man auch nicht.
// Der Nebel steht je Zelle in einer kleinen Textur und wird vom Auge zum Punkt abgeschritten – so liegt
// er als Bank in der Ferne, füllt nur die Gänge, in denen er steht, und der Lampenkegel zeichnet sich in ihm ab.
export const MIST_STEPS = 10;
const MIST = `
#define MIST_STEPS ${MIST_STEPS}
#define MAX_SPOTS ${MAX_SPOTS}
uniform int uNumSpots; // so viele Köpfe der Lampe brennen
uniform vec4 uSpotPos[MAX_SPOTS]; // xyz = Ort des Kopfes, w = Reichweite
uniform vec4 uSpotDir[MAX_SPOTS]; // xyz = Richtung, w = Kosinus des äußeren Kegels
uniform vec4 uSpotCol[MAX_SPOTS]; // rgb = Farbe, w = Kosinus des inneren Kegels
uniform sampler2D uMist; // je Zelle: R = Dichte, G = Mischung der beiden Farben, B = Höhe der Schwaden, A = ihr Eigenlicht
uniform vec2 uMistMap; // Größe der Karte in Zellen
uniform vec4 uMistA; // rgb = Farbe, a = Stärke (0 = hier gibt es keinen Nebel)
uniform vec4 uMistB; // rgb = zweite Farbe, a = Zeit (die Schwaden treiben)

// Licht eines Kopfes der Lampe an einem Punkt, ohne Einfallswinkel
vec3 spotAt(int i, vec3 q){
  vec3 d = q - uSpotPos[i].xyz;
  float d2 = dot(d, d);
  float att = max(0.0, 1.0 - d2 / (uSpotPos[i].w * uSpotPos[i].w));
  float ca = dot(d * inversesqrt(d2 + 0.0001), uSpotDir[i].xyz);
  // heller Kern, darum ein weicher Hof – und ein schwacher Streuschein, damit der Rand des Blickfelds nicht absäuft
  float cone = smoothstep(uSpotDir[i].w, uSpotCol[i].w, ca);
  float spill = smoothstep(uSpotDir[i].w - 0.22, uSpotDir[i].w, ca);
  float core = smoothstep(uSpotCol[i].w, 1.0, ca);
  return uSpotCol[i].rgb * (att * att * (cone * (0.72 + 0.5 * core) + spill * 0.1));
}

float mhash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float mnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mhash(i), mhash(i + vec2(1.0, 0.0)), f.x), mix(mhash(i + vec2(0.0, 1.0)), mhash(i + vec2(1.0, 1.0)), f.x), f.y);
}

// Weg durch den Nebel vom Auge zum Punkt: rgb = was die Schwaden an Licht zurückwerfen, a = was vom Punkt durchkommt
vec4 mistTo(vec3 cam, vec3 p, float jit){
  vec3 d = p - cam;
  float len = length(d);
  float far = min(len, 36.0);
  float sl = far / float(MIST_STEPS);
  vec3 stp = d * (sl / max(len, 0.0001));
  vec3 q = cam + stp * jit;
  vec2 drift = vec2(uMistB.a * 0.09, uMistB.a * 0.06);
  float t = 1.0;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < MIST_STEPS; i++) {
    vec4 m = texture(uMist, q.xz / uMistMap);
    if (m.r > 0.004) {
      // die Schwaden liegen am Boden und dünnen nach oben aus
      float top = 0.4 + m.b * 5.0;
      float hgt = clamp((top - q.y) / 0.8, 0.0, 1.0);
      float n = mnoise(q.xz * 0.42 + drift + q.y * 0.35) * 0.65 + mnoise(q.xz * 1.3 - drift * 1.7) * 0.35;
      float dens = m.r * hgt * (0.5 + 1.0 * n) * uMistA.a;
      float a = 1.0 - exp(-dens * sl);
      vec3 col = mix(uMistA.rgb, uMistB.rgb, m.g) * m.a;
      for (int s = 0; s < uNumSpots; s++) col += spotAt(s, q) * 0.5;
      acc += t * a * col;
      t *= 1.0 - a;
    }
    q += stp;
  }
  return vec4(acc, t);
}
`;

// Vollbild-Dreieck ohne Vertex-Puffer
export const FULLSCREEN_VS = `${HEAD}
out vec2 vUV;
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUV = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

// ---------------------------------------------------------------- Himmel
// Wie bei Doom: ein Zylinder-Panorama, das nur mit dem Blickwinkel mitwandert.
export const SKY_FS = `${HEAD}
uniform vec2 uRes;    // in Spielpixeln ...
uniform float uScale; // ... so viele Bildpixel hat jeder: der Himmel bleibt in ihrem Raster
uniform float uYaw;
uniform float uLift; // so weit (Spielpixel) hebt sich der Blick
uniform float uTanX;
uniform float uTime;
uniform float uRage;
// Farben der Arena: 0 Zenit, 1 Horizont, 2/3 Polarlicht, 4/5 Mond, 6 Hof, 7 Silhouette
uniform vec3 uSky[8];
// Aschewolken: x = Wolkendecke (0 = klarer Himmel), y = Höhe des Auges über dem Feuermeer (0 = keines hinter den Mauern)
uniform vec2 uClouds;
uniform vec2 uCamXZ;
// > 0: Höllenhimmel – Vulkane, schwarze Sonne, Funkenflug, Feuermeer; über 1 hinaus: so sehr
// tobt der Funkensturm (die Vulkane speien, die Funken fliegen dichter)
uniform float uHell;
// > 0: unter dem Horizont steht der Himmel noch einmal, auf dem Kopf – so sieht ihn, wer in eine Pfütze blickt
uniform float uMirror;
out vec4 o;
${BAYER}
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// Wertrauschen für Wolken und Wellen
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main(){
  vec2 fc = floor(gl_FragCoord.xy / uScale) + 0.5;
  fc.y += uLift;
  float nx = (fc.x / uRes.x) * 2.0 - 1.0;
  float ang = uYaw + atan(nx * uTanX);
  float su = floor(mod(ang / 6.2831853, 1.0) * 1024.0);
  float sv = floor((fc.y - uRes.y * 0.5) * 0.55);
  bool below = uMirror > 0.5 && sv < 0.0;
  if (below) sv = -1.0 - sv;
  float a = su / 1024.0 * 6.2831853;
  float dth = bayer(ivec2(int(su), int(sv) + 64));

  // Verlauf: fast schwarzer Zenit, violett glimmender Horizont
  float t = clamp(sv / 62.0, 0.0, 1.0);
  float g = pow(1.0 - t, 2.6);
  g = floor(g * 9.0 + dth) / 9.0;
  vec3 c = mix(uSky[0], uSky[1], g);

  // Polarlicht (im Klosterhof Türkis -> Magenta, in der Glutkrypta Feuerschein)
  float wav = sin(a * 3.0 + uTime * 0.07) * 0.5 + sin(a * 7.0 - uTime * 0.05 + 1.7) * 0.3 + sin(a * 13.0 + uTime * 0.11 + 4.0) * 0.2;
  float base = 24.0 + wav * 11.0;
  float streak = 0.5 + 0.5 * sin(a * 96.0 + sin(a * 17.0 + uTime * 0.3) * 3.0);
  float h = sv - base;
  float au = smoothstep(-2.0, 1.5, h) * exp(-max(h, 0.0) / (7.0 + 16.0 * streak));
  au *= 0.5 + 0.5 * sin(a * 5.0 + uTime * 0.21 + 1.0);
  au = floor(au * 5.0 + dth) / 5.0;
  vec3 auCol = mix(uSky[2], uSky[3], clamp(h / 20.0 + uRage * 0.5, 0.0, 1.0));
  float cover = uClouds.x;
  // unter einer Wolkendecke gibt es kein Polarlicht: dort sind uSky[2] und [3] die Farben der Wolken
  if (cover > 0.0) au = 0.0;
  c += auCol * au * 0.42;
  float glow = au * 0.12;

  // Sterne
  float st = hash(vec2(su, sv));
  if (cover < 0.5 && st > 0.9935 && sv > 5.0) {
    float tw = 0.55 + 0.45 * sin(uTime * 2.5 + st * 900.0);
    vec3 sc = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.7, 0.9), fract(st * 77.0));
    c += sc * tw * (st - 0.9935) / 0.0065;
  }

  // Mond mit Hof
  float du = mod(su - 768.0 + 512.0, 1024.0) - 512.0;
  float dm = length(vec2(du * 0.7, sv - 46.0));
  if (dm < 8.5) {
    float cr = hash(floor(vec2(du * 0.7, sv) / 2.0) + 3.0);
    c = mix(uSky[4], uSky[5], step(0.62, cr));
    if (uHell > 0.0) {
      // die schwarze Sonne: eine Scheibe aus Finsternis, an ihrem Rand brennt der Kranz
      float edge = smoothstep(6.4, 8.5, dm);
      c += uSky[6] * edge * edge * 1.1;
      glow = edge * 0.45;
    } else {
      // Schattenseite -> Sichelform
      if (length(vec2(du * 0.7 + 4.0, sv - 48.5)) > 9.0) c *= 0.55;
      glow = 0.06;
    }
  } else {
    float halo = max(0.0, 1.0 - (dm - 8.5) / 16.0);
    halo = floor(halo * halo * 6.0 + dth) / 6.0;
    c += uSky[6] * halo * 0.6;
    if (uHell > 0.0) {
      // Protuberanzen: Flammenzungen, die um die Scheibe wandern
      float ra = atan(sv - 46.0, du * 0.7);
      float ray = 0.5 + 0.5 * sin(ra * 9.0 + uTime * 0.5) * sin(ra * 4.0 - uTime * 0.31);
      float corona = max(0.0, 1.0 - (dm - 8.5) / (5.0 + 17.0 * ray));
      corona = floor(corona * corona * 6.0 + dth) / 6.0;
      c += uSky[6] * corona * 0.85;
      glow = max(glow, corona * 0.4);
    }
  }

  // eine Wolkendecke zieht über die Arena
  if (cover > 0.0) {
    // die Decke als Ebene über dem Betrachter: zum Horizont hin staucht sie sich
    vec2 cp = vec2(cos(a), sin(a)) * (150.0 / (max(sv, 0.0) + 7.0));
    vec2 dr = vec2(uTime * 0.33, uTime * 0.12);
    float n = vn(cp * 0.55 + dr) * 0.55 + vn(cp * 1.4 + dr * 1.8 + 7.0) * 0.3 + vn(cp * 3.3 + dr * 2.7 + 3.0) * 0.15;
    float dens = smoothstep(0.66 - 0.42 * cover, 0.92 - 0.36 * cover, n);
    dens = floor(dens * 4.0 + dth) / 4.0;
    // dicke Wolken sind dunkel, an ihren Rändern fängt sich das Licht vom Horizont
    float rim = dens * (1.0 - dens) * 4.0;
    c = mix(c, uSky[2], dens * 0.92) + uSky[1] * rim * 0.32;
    if (uHell > 0.0) glow *= 1.0 - 0.85 * dens;
  }

  if (uHell > 0.0 && sv > -1.0) {
    // Funkenflug: in jeder Spalte steigen Funken auf und verglühen auf dem Weg nach oben
    float fury = clamp(uHell - 1.0, 0.0, 1.0);
    float rise = sv - uTime * (4.0 + 9.0 * hash(vec2(su, 1.0)));
    float eh = hash(vec2(su, floor(rise / 21.0)));
    if (eh > 0.955 - 0.075 * fury && mod(rise, 21.0) < 1.0 + step(0.99 - 0.05 * fury, eh)) {
      float fade = clamp(1.15 - sv / 58.0, 0.0, 1.0);
      c += mix(uSky[1], uSky[3], fract(eh * 31.0)) * fade * 1.5;
      glow = max(glow, 0.35 * fade);
    }
  }

  // Silhouette: gotische Türme jenseits der Mauern
  float cell = floor(su / 6.0);
  float tower = step(0.72, hash(vec2(cell, 9.0))) * (10.0 + 22.0 * hash(vec2(cell, 5.0)));
  float spire = tower > 0.0 ? tower - abs(mod(su, 6.0) - 2.5) * 2.5 : 0.0;
  float hh = 7.0 + 4.0 * abs(sin(a * 4.0 + 1.0)) + 2.0 * hash(vec2(floor(su / 3.0), 7.0));
  // Hölle: statt der Türme der zerklüftete Kraterrand und drei Vulkane – vdu ist der Abstand zur
  // Achse des Kegels, an dem man gerade steht, vtop die Höhe seines Schlunds
  float vdu = 0.0;
  float vtop = 0.0;
  if (uHell > 0.0) {
    hh = 3.5 + 5.0 * (1.0 - abs(sin(a * 5.0 + 1.0))) + 3.0 * (1.0 - abs(sin(a * 13.0 + 2.3))) + 1.5 * hash(vec2(floor(su / 2.0), 7.0));
    spire = 0.0;
    for (int k = 0; k < 3; k++) {
      float vc = k == 0 ? 256.0 : (k == 1 ? 452.0 : 72.0);
      float vh = k == 0 ? 44.0 : (k == 1 ? 27.0 : 33.0);
      float d = mod(su - vc + 512.0, 1024.0) - 512.0;
      float cone = min(vh - abs(d) * 0.6 + 1.6 * hash(vec2(floor(su / 2.0), 3.0 + float(k))), vh - 6.0 + 1.2 * hash(vec2(floor(su / 3.0), 17.0)));
      if (cone > spire) {
        spire = cone;
        vdu = d;
        vtop = vh - 6.0;
      }
    }
    // über dem Schlund steht der Feuerschein
    if (vtop > 0.0 && sv >= spire) {
      // ... und im Funkensturm speit der Berg: die Säule wächst, flackert und reißt Glutfetzen mit
      float fury = clamp(uHell - 1.0, 0.0, 1.0);
      float up = max(sv - vtop, 0.0);
      float plume = exp(-up / (11.0 + 20.0 * fury)) * exp(-vdu * vdu / (130.0 + 260.0 * fury * (0.3 + up * 0.03))) * (0.7 + 0.3 * sin(uTime * (0.9 + 5.0 * fury) + vtop + up * 0.2 * fury));
      plume = floor(plume * 6.0 + dth) / 6.0;
      c += uSky[3] * plume * (0.8 + 0.9 * fury);
      glow = max(glow, plume * (0.3 + 0.3 * fury));
      if (fury > 0.0) {
        // Glutfetzen: Bahnen, die aus dem Schlund aufsteigen und seitwärts wegkippen
        float lane = floor((vdu + up * 0.35 * sign(vdu)) / 3.0);
        float ph = fract(hash(vec2(lane, vtop)) + uTime * (0.25 + 0.3 * hash(vec2(lane, 2.0))));
        float bomb = step(abs(up - ph * 46.0), 1.0) * step(0.55, hash(vec2(lane, 5.0))) * step(abs(vdu), 8.0 + up * 0.5) * (1.0 - ph);
        c += uSky[3] * bomb * fury * 1.6;
        glow = max(glow, bomb * fury * 0.5);
      }
    }
  }
  if (uClouds.y > 0.0) {
    // nach Norden liegt das Feuermeer, dort gibt es keine Berge
    float land = smoothstep(150.0, 230.0, abs(du));
    hh *= land;
    spire *= land;
    if (sv < 0.0) {
      // eine Ebene unter dem Betrachter: schwarze Schollen treiben auf der Glut, in den Rissen dazwischen leuchtet sie
      float dist = uClouds.y * 114.0 / (0.5 - sv);
      vec2 sp = vec2(cos(a), sin(a)) * dist + uCamXZ;
      float swell = vn(sp * 0.07 + vec2(0.0, uTime * 0.21));
      float crust = vn(sp * 0.085 + vec2(uTime * 0.05, uTime * 0.03)) * 0.62 + vn(sp * 0.26 - vec2(uTime * 0.04, 0.0)) * 0.38;
      float heat = smoothstep(0.44, 0.6, crust);
      heat = floor(heat * 4.0 + dth) / 4.0;
      float near = exp(-dist / 210.0);
      vec3 fire = mix(uSky[1] * 0.85, uSky[3] * 1.1, heat * (0.55 + 0.45 * swell));
      c = mix(uSky[1] * 0.8, mix(uSky[7] * 1.5, fire, 0.2 + 0.8 * heat), near);
      glow = heat * near * 0.28;
      hh = spire = -99.0;
    }
  }
  if (sv < max(hh, spire)) {
    c = uSky[7];
    glow = 0.0;
    if (uHell > 0.0) {
      // der Fels steht im Widerschein der Glut: zum Fuß hin heller
      c += uSky[1] * 0.11 * clamp(1.0 - sv / 13.0, 0.0, 1.0);
      if (spire > hh && sv > hh - 1.0) {
        // Glutbäche rinnen vom Schlund die Flanken hinab
        float lx = vdu + sign(vdu) * (vtop - sv) * 0.42;
        float lane = floor(lx / 4.0);
        float run = step(0.5, hash(vec2(lane, 3.0 + vtop))) * step(vtop - sv, vtop * (0.3 + 0.65 * hash(vec2(lane, 8.0))));
        if (run > 0.5 && mod(floor(lx + 2.0 * sin(sv * 0.5 + lane)), 4.0) < 1.0) {
          float pulse = 0.62 + 0.38 * sin(uTime * 1.3 + lane * 2.1 - sv * 0.45);
          c = mix(uSky[1], uSky[3], 0.55) * pulse * 1.25;
          glow = 0.32 * pulse;
        }
      }
    }
  }

  if (below) {
    c *= 0.85;
    glow *= 0.7;
  }
  o = vec4(c, glow);
}`;

// ---------------------------------------------------------------- Level
export const LEVEL_VS = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUV;
layout(location=2) in float aLayer;
layout(location=3) in vec3 aNormal;
layout(location=4) in float aSky;
layout(location=5) in float aFoot;
layout(location=6) in float aPatch; // zu welchem Fleck der Haut die Fläche gehört (gfx/stains.ts)
uniform mat4 uViewProj;
uniform vec2 uFlip; // Spiegelbild im polierten Boden: x = seine Höhe, y = 1: die Welt steht kopf
// Tiefen-Vordurchgang und Farbdurchgang teilen sich diesen Shader: beide müssen bitgleiche Tiefen liefern
invariant gl_Position;
out vec3 vWorld;
out vec2 vUV;
flat out float vLayer;
flat out vec3 vNormal;
out float vSky;
flat out float vFoot;
flat out float vPatch;
void main(){
  vec3 pos = aPos;
  vPatch = aPatch;
  vUV = aUV;
  vLayer = aLayer;
  vNormal = aNormal;
  vSky = aSky;
  vFoot = aFoot;
  vWorld = pos;
  if (uFlip.y > 0.5) pos.y = 2.0 * uFlip.x - pos.y;
  gl_Position = uViewProj * vec4(pos, 1.0);
}`;

// Was an Boden, Wänden und Decken klebt: je Texel Sorte, Dicke und Alter (game/gore/skin.ts). stained() schlägt nach;
// die Dicke der vier Nachbarn macht aus dem Fleck ein Relief – dunkler Rand, Glanz auf der Kante, solange er nass ist.
const STAIN = `
uniform highp usampler2D uStainAt; // je Fleck: seine Seite + 1 (0 = sauber)
uniform sampler2D uStain;     // die Seiten: r = Sorte, g = Dicke, b = zuletzt nass (halbe Sekunden im Kreis, 0 = trocken)
uniform sampler2D uStainTone; // je Sorte: getrocknet, Rand, satt, Glanz, (Leuchten, Nässe)
uniform vec2 uStainK; // x = 1: hier klebt etwas, y = Uhr der Zeitstempel
struct Stain {
  float cover; // so weit verdeckt es die Wand (0 = nichts da)
  vec3 col;
  vec3 shine;
  float wet;   // so nass glänzt es
  float glow;
  vec3 n;      // Neigung der Oberfläche
};
Stain stained(vec3 tp, vec3 n, float dth){
  Stain s = Stain(0.0, vec3(0.0), vec3(0.0), 0.0, 0.0, n);
  bool level = abs(n.y) > 0.5;
  bool east = abs(n.x) > 0.5;
  ivec2 t = ivec2(east ? tp.z : tp.x, level ? tp.z : tp.y);
  int id = int(vPatch) + (level ? 0 : (t.y >> 5));
  int page = int(texelFetch(uStainAt, ivec2(id & ${STAIN_ROW - 1}, id / ${STAIN_ROW}), 0).r) - 1;
  if (page < 0) return s;
  ivec2 at = ivec2(page % ${STAIN_COLS}, page / ${STAIN_COLS}) * 32;
  ivec2 q = t & 31;
  vec4 m = texelFetch(uStain, at + q, 0);
  if (m.g < 0.02) return s;
  float w = texelFetch(uStain, at + ivec2(max(q.x - 1, 0), q.y), 0).g;
  float e = texelFetch(uStain, at + ivec2(min(q.x + 1, 31), q.y), 0).g;
  float a = texelFetch(uStain, at + ivec2(q.x, max(q.y - 1, 0)), 0).g;
  float b = texelFetch(uStain, at + ivec2(q.x, min(q.y + 1, 31)), 0).g;
  int kind = int(m.r * 255.0 + 0.5);
  float age = m.b < 0.002 ? 255.0 : mod(uStainK.y - m.b * 255.0 + 255.0, 255.0);
  // es trocknet in Stufen, Texel für Texel
  float fresh = floor((1.0 - clamp(age / 44.0, 0.0, 1.0)) * 5.0 + dth * 0.98) / 5.0;
  vec3 dry = texelFetch(uStainTone, ivec2(0, kind), 0).rgb;
  vec3 rim = texelFetch(uStainTone, ivec2(1, kind), 0).rgb;
  vec3 body = texelFetch(uStainTone, ivec2(2, kind), 0).rgb;
  vec2 feel = texelFetch(uStainTone, ivec2(4, kind), 0).rg;
  bool edge = min(min(w, e), min(a, b)) < 0.02;
  vec3 now = edge ? rim : (m.g > 0.86 ? mix(rim, body, 0.62) : body);
  s.col = mix(dry * (edge ? 0.7 : 1.0), now, fresh);
  s.cover = m.g < 0.24 ? 0.5 : (m.g < 0.42 ? 0.78 : 1.0);
  s.shine = texelFetch(uStainTone, ivec2(3, kind), 0).rgb;
  // Glanz sitzt auf Kanten und Wülsten: auf glatter Fläche wäre er nur ein heller Fleck vor der eigenen Lampe
  s.wet = m.g > 0.42 ? feel.y * fresh * clamp(0.12 + length(vec2(w - e, a - b)) * 5.0, 0.0, 1.0) : 0.0;
  s.glow = feel.x * fresh * s.cover;
  vec3 tx = east ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
  vec3 ty = level ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  s.n = normalize(n + (tx * (w - e) + ty * (a - b)) * 1.5);
  return s;
}`;

// Tiefen-Vordurchgang: schreibt nur die Tiefe des Levels, damit der teure Farb-Shader danach jeden
// sichtbaren Bildpunkt genau einmal rechnet (verdeckte Flächen fallen am Tiefentest heraus).
export const LEVEL_DEPTH_FS = `${HEAD}
out vec4 o;
void main(){
  o = vec4(0.0);
}`;

// Wo der polierte Boden durchbrochen ist, damit das Spiegelbild hindurchscheint – und was vom Spiegelbild wegfällt.
// Farb- und Vordurchgang müssen darin übereinstimmen, darum steht es nur hier.
const GLOSS = `
uniform vec2 uFlip; // Spiegelbild: siehe LEVEL_VS
uniform vec2 uGloss; // polierter Boden: x = seine Höhe, y = wie blank er ist (0 = nirgends)
// im Spiegel steht nur, was über dem Boden ist
bool sunken(vec3 n){
  if (vWorld.y < uFlip.x + 0.002) return true;
  // (über tieferem Boden ist unter der Höhe des Spiegels Luft: dort hat er nichts zu suchen)
  ivec2 at = ivec2(clamp(vWorld.xz + n.xz * 0.5, vec2(0.0), vec2(textureSize(uOcc, 0)) - 1.0));
  float h = texelFetch(uOcc, at, 0).a * 12.75;
  // (schwebende Inseln, uFlip.y = 2: eine Mauer am Abgrund hat gar keinen Boden vor sich – sie steht trotzdem im Spiegel)
  if (uFlip.y > 1.5 && h < 0.02) return false;
  return h < uFlip.x - 0.1;
}
uniform vec4 uNass; // ... und nass: das Rechteck (x0, z0, x1, z1)
uniform float uNassK; // ... und wie nass (0 = trocken)
float tropf(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Pfützen: ein weiches Muster auf dem Boden (0..1), im Raster der Kacheln
float pfuetze(vec2 w){
  vec2 p = floor(w * 32.0) / 32.0 * 0.85;
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(tropf(i), tropf(i + vec2(1.0, 0.0)), f.x), mix(tropf(i + vec2(0.0, 1.0)), tropf(i + vec2(1.0, 1.0)), f.x), f.y);
}
// der Boden selbst lässt es durch ein Raster hindurch, je flacher der Blick, desto mehr
bool pierced(vec3 n, float a){
  if (uGloss.y <= 0.0 || n.y < 0.5 || abs(vWorld.y - uGloss.x) > 0.01) return false;
  float f = 1.0 - normalize(uCamPos - vWorld).y;
  // Wasser (WET in art/tiles/ids.ts) spiegelt besser als jeder Stein, auch von oben gesehen
  float k = a > 0.9 ? 0.32 + 0.6 * f * f : 0.12 + 0.6 * f * f * f;
  k *= a < 0.76 || a > 0.95 ? 0.0 : uGloss.y;
  // (erst stehen Pfützen, dann ist alles nass)
  vec2 drin = step(uNass.xy, vWorld.xz) * step(vWorld.xz, uNass.zw);
  float nass = uNassK <= 0.0 ? 0.0 : drin.x * drin.y * smoothstep(0.0, 0.16, pfuetze(vWorld.xz) - 1.0 + 1.1 * uNassK);
  k = max(k, nass * (0.3 + 0.55 * f * f));
  return bayer(ivec2(gl_FragCoord.xy)) < k;
}`;

// Derselbe Vordurchgang für Arenen mit Spiegel: erst die Welt mit durchbrochenem Boden, dann ihr Spiegelbild.
export const LEVEL_DEPTH_GLOSS_FS = `${HEAD}
precision highp sampler2DArray;
in vec3 vWorld;
in vec2 vUV;
flat in float vLayer;
flat in vec3 vNormal;
uniform sampler2DArray uTiles;
uniform sampler2D uOcc;
uniform vec3 uCamPos;
out vec4 o;
${BAYER}
${GLOSS}
void main(){
  if (uFlip.y > 0.5) {
    if (sunken(vNormal)) discard;
  }
  // (kein „vNormal.y > 0.5 &&“ davor, auch wenn es Arbeit spart – pierced() prüft das selbst: daran hängt sich der
  // Direct3D-Compiler auf, und auf der Xbox und unter Windows startet das Spiel nicht mehr)
  else if (pierced(vNormal, texture(uTiles, vec3(vUV, vLayer)).a)) discard;
  o = vec4(0.0);
}`;

// Schwebende Inseln: nur der blanke Boden, wo er durchbrochen ist – hier und nirgends sonst darf das Spiegelbild stehen (siehe Renderer.floating)
export const LEVEL_HOLES_FS = `${HEAD}
precision highp sampler2DArray;
in vec3 vWorld;
in vec2 vUV;
flat in float vLayer;
flat in vec3 vNormal;
uniform sampler2DArray uTiles;
uniform sampler2D uOcc;
uniform vec3 uCamPos;
out vec4 o;
${BAYER}
${GLOSS}
void main(){
  if (!pierced(vNormal, texture(uTiles, vec3(vUV, vLayer)).a)) discard;
  o = vec4(0.0);
}`;

export const LEVEL_FS = `${HEAD}
precision highp sampler2DArray;
precision highp sampler3D;
#define MAX_LIGHTS ${MAX_LIGHTS}
in vec3 vWorld;
in vec2 vUV;
flat in float vLayer;
flat in vec3 vNormal;
in float vSky;
flat in float vFoot;
flat in float vPatch;
uniform sampler2DArray uTiles;
uniform sampler2D uOcc;
uniform vec2 uMapSize;
uniform vec4 uLightPos[MAX_LIGHTS];
uniform vec3 uLightCol[MAX_LIGHTS];
uniform int uNumLights;
uniform vec3 uAmbient;
uniform vec3 uMoonDir;
uniform vec3 uMoonCol;
uniform vec3 uFogColor;
uniform vec3 uCamPos;
uniform float uFogDensity;
uniform float uTime;
uniform vec3 uGlowCol;
uniform vec3 uGlowCol2; // zweiter Schein: Wasser, wo die Arena auch Glut hat
uniform vec3 uFlow; // Textur-Layer der Glut: x = Fläche (Boden), y = Fall (Wand), z = Saum am Fuß der Wände
uniform vec2 uWater; // ... x = Wasser (Boden), y = Wasserfall (Wand)
uniform float uStream; // so schnell fließt das Wasser nach Süden
uniform sampler3D uBake; // festes Licht (siehe game/bake.ts)
uniform vec4 uBakeK; // x = Stärke (0 = keins), y = Höhe des Gitters, z = halbe Schicht, w = größter Wert
out vec4 o;
${BAYER}
${GLOSS}
${MIST}
${STAIN}
${GLUT_GLSL}
// Festes Licht: sechs Blickrichtungen liegen in der Höhe übereinander
vec3 baked(vec3 p, vec3 n){
  float slab = n.x > 0.5 ? 0.0 : n.x < -0.5 ? 1.0 : n.y > 0.5 ? 2.0 : n.y < -0.5 ? 3.0 : n.z > 0.5 ? 4.0 : 5.0;
  vec3 q = p + n * 0.25;
  vec3 s = texture(uBake, vec3(q.x / uMapSize.x, (slab + clamp(q.y / uBakeK.y, uBakeK.z, 1.0 - uBakeK.z)) / 6.0, q.z / uMapSize.y)).rgb;
  return s * s * uBakeK.w;
}
void main(){
  // was fließt, wandert in ganzen Texeln (Pixel-Look); die Glut malt sich selbst (gfx/glut.ts)
  vec2 uv = vUV;
  bool fall = abs(vLayer - uFlow.y) < 0.5;
  bool lava = abs(vLayer - uFlow.x) < 0.5;
  bool wfall = abs(vLayer - uWater.y) < 0.5;
  bool water = abs(vLayer - uWater.x) < 0.5;
  // am Saum züngelt der glühende Teil, der Stein darüber steht
  if (abs(vLayer - uFlow.z) < 0.5 && fract(uv.y) > 0.13) {
    float a = floor(uv.x * 64.0);
    uv += vec2(floor(uTime * 5.0), floor(1.4 * sin(a * 0.35 + uTime * 2.7) + 0.9 * sin(a * 0.9 - uTime * 4.1) + 0.5)) / 64.0;
    uv.y = floor(vUV.y) + clamp(uv.y - floor(vUV.y), 0.13, 0.99);
  }
  // Wasser fließt nach Süden – vom Fall durch den Kanal zum Abfluss
  if (wfall) uv.y -= floor(uTime * 84.0) / 64.0;
  else if (water) uv -= vec2(floor(sin(uTime * 0.7) * 3.0 + 0.5), floor(uTime * 14.0 * uStream)) / 64.0;
  vec4 tex = texture(uTiles, vec3(uv, vLayer));
  vec3 n = vNormal;
  float hot = 0.0;
  // (die Ableitungen müssen vor der Verzweigung stehen; das Mittel aus beiden Richtungen hält die Fläche auch flach gesehen scharf)
  float fein = 64.0 * sqrt(length(dFdx(vWorld)) * length(dFdy(vWorld)));
  // (auch in manchen Kacheln läuft Glut herab: GLUTFLUSS in art/tiles/ids.ts)
  bool strom = tex.a > 0.33 && tex.a < 0.45;
  if (lava || fall || strom) {
    int lod = clamp(int(floor(log2(max(fein, 1.0)) + 0.35)), 0, 4);
    tex = lava ? glutFlaeche(vWorld.xz, lod) : glutFall(abs(n.x) > 0.5 ? vWorld.z : vWorld.x, vWorld.y, strom ? 9.0 : vWorld.y - vFoot, lod);
    if (tex.a < 0.75) {
      hot = tex.a * 2.0;
      tex.a = 0.5;
    }
  }
  // Beleuchtung pro Textur-Texel statt pro Bildschirmpixel -> klobiger Pixel-Look
  vec3 tp = floor((vWorld - n * (0.5 / 32.0)) * 32.0);
  vec3 p = (tp + 0.5) / 32.0;
  ivec2 dc = abs(n.y) > 0.5 ? ivec2(tp.xz) : ivec2(int(tp.x + tp.z), int(tp.y));
  float dth = bayer(dc);
  float fog = exp(-distance(p, uCamPos) * uFogDensity);
  if (uFlip.y > 0.5 ? sunken(n) : pierced(n, tex.a)) discard;
  float back = uFlip.y > 0.5 ? 0.8 : 1.0;
  // Nebelschwaden zwischen Auge und Fläche (gerastert wie alles andere)
  vec4 mi = uMistA.a > 0.0 ? mistTo(uCamPos, p, bayer(ivec2(gl_FragCoord.xy))) : vec4(0.0, 0.0, 0.0, 1.0);

  // was hier klebt, liegt über der Kachel – auch über einer, die leuchtet
  Stain st = Stain(0.0, vec3(0.0), vec3(0.0), 0.0, 0.0, n);
  if (uStainK.x > 0.5 && vPatch > -9e5) {
    st = stained(tp, n, dth);
    tex.rgb = mix(tex.rgb, st.col, st.cover);
    if (st.cover > 0.7) tex.a = 1.0;
  }

  if (tex.a < 0.75) {
    float pulse = 0.82 + 0.18 * sin(uTime * 2.4 + p.x * 0.9 + p.z * 1.3);
    // große Glutflächen speisen den Bloom schwächer, sonst überstrahlen sie das ganze Bild;
    // Gischt und Glanzlichter des Wassers leuchten nur schwach nach
    float bloom = (fall || lava || strom) ? 0.08 + 0.26 * hot : ((water || wfall) ? 0.12 : 0.85);
    // was selbst leuchtet, schimmert auch durch dichten Nebel
    float thru = max(mi.a, 0.3);
    // (Leuchtfelder in der Decke gehen mit dem festen Licht aus: Stromausfall)
    if (uBakeK.x > 0.0 && n.y < -0.5) pulse = 0.06 + 0.94 * min(uBakeK.x, 1.0);
    o = vec4((mix(uFogColor, tex.rgb * pulse, max(fog, 0.4)) * thru + mi.rgb) * back, bloom * thru * back * back);
    return;
  }

  vec3 light = uAmbient * (0.5 + 0.5 * vSky) + uMoonCol * max(vSky, 0.0) * max(dot(n, uMoonDir), 0.0);
  if (uBakeK.x > 0.0) light += baked(p, n) * uBakeK.x;
  // Glutschein: aus der Lichtkarte, von unten – Wände sind am Fuß am hellsten, Decken bekommen wenig ab
  vec2 gl = texture(uOcc, (p.xz + n.xz * 0.5) / uMapSize).gb;
  if (gl.x + gl.y > 0.004) {
    float up = n.y > 0.5 ? 1.0 : (n.y < -0.5 ? 0.3 : 1.0 - clamp((p.y - vFoot) / 2.6, 0.0, 0.72));
    float flick = 0.86 + 0.14 * sin(uTime * 1.9 + p.x * 0.8 + p.z * 1.1);
    // Wasser wirft wandernde Lichtflecken statt zu flackern
    float wave = 0.78 + 0.22 * sin(uTime * 1.3 + p.x * 1.9 - p.z * 1.3 + sin(uTime * 0.7 + p.z * 2.3) * 1.4);
    light += (uGlowCol * gl.x * flick + uGlowCol2 * gl.y * wave) * up;
  }
  vec3 lamps = light, aim = vec3(0.0); // aim: woher das Licht der Lampen im Mittel kommt: daran spiegelt sich, was nass ist
  for (int i = 0; i < uNumLights; i++) {
    vec3 d = uLightPos[i].xyz - p;
    float r = uLightPos[i].w;
    float d2 = dot(d, d);
    float att = max(0.0, 1.0 - d2 / (r * r));
    att *= att;
    d *= inversesqrt(d2 + 0.0001);
    float ndl = max(dot(n, d), 0.0);
    vec3 beam = uLightCol[i] * att;
    light += beam * (0.2 + 0.8 * ndl);
    aim += d * (beam.r + beam.g + beam.b);
  }
  lamps = light - lamps;
  // Taschenlampe: Flächen, die ihr zugewandt sind, strahlen auf; der Boden bekommt Streiflicht
  for (int i = 0; i < uNumSpots; i++) {
    vec3 d = uSpotPos[i].xyz - p;
    float d2 = dot(d, d);
    float ndl = max(dot(n, d * inversesqrt(d2 + 0.0001)), 0.0);
    // dicht vor der Lampe blendet sie nicht
    light += spotAt(i, p) * (0.3 + 0.7 * ndl) * min(1.0, 0.22 + d2 * 0.055);
  }

  // billige Umgebungsverdeckung: Wandfuß und Boden an Wänden dunkler
  float ao = 1.0;
  if (abs(n.y) < 0.5) {
    ao = mix(0.55, 1.0, smoothstep(0.0, 0.4, p.y - vFoot));
  } else if (n.y > 0.5) {
    float occ = texture(uOcc, p.xz / uMapSize).r;
    ao = 1.0 - 0.6 * smoothstep(0.1, 0.5, occ);
  }
  light *= ao;

  // Helligkeit in wenige Stufen quantisieren (mit geordnetem Dithering)
  vec3 l = sqrt(light);
  l = floor(l * 8.0 + dth) / 8.0;
  light = l * l;

  // (ganz ohne Licht säuft Blut ab: ein Rest Farbe bleibt)
  if (st.cover > 0.0) light = max(light, vec3(0.07));
  vec3 c = tex.rgb * light;
  float bloom = 0.0;
  if (st.wet > 0.0) {
    // das Licht der Lampen spiegelt sich, das übrige schimmert auf der Kante, die nach oben zeigt
    vec3 eye = normalize(uCamPos - p);
    vec3 gleam = lamps * pow(max(dot(st.n, normalize(aim * inversesqrt(dot(aim, aim) + 1e-6) + eye)), 0.0), 30.0);
    gleam += light * pow(max(dot(st.n, normalize(eye + vec3(0.24, 1.0, 0.15))), 0.0), 26.0) * 0.8;
    gleam = floor(min(gleam, vec3(1.2)) * 4.0 + dth * 0.9) / 4.0;
    c += st.shine * gleam * st.wet * 0.75;
  }
  if (st.glow > 0.0) {
    c += st.col * st.glow;
    bloom = st.glow * 0.45;
  }
  c = mix(uFogColor, c, fog);
  o = vec4((c * mi.a + mi.rgb) * back, bloom * fog * mi.a * back);
}`;

// ---------------------------------------------------------------- Sprites
export const SPRITE_VS = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUV;
layout(location=2) in vec3 aLight;
layout(location=3) in vec3 aTint;
layout(location=4) in vec4 aFx;
uniform mat4 uViewProj;
// > 0: Waffen und HUD (in Spielpixeln) – die Ecken rasten auf ganze Spielpixel ein, so sehen sie in
// jeder Auflösung aus wie in der ursprünglichen (dieselben Pixel wären dort gesetzt worden)
uniform float uSnap;
uniform vec2 uFlip; // Spiegelbild: siehe LEVEL_VS
uniform sampler2D uOcc; // (in Alpha steht die Bodenhöhe)
out vec3 vWorld;
out vec2 vUV;
out vec3 vLight;
out vec3 vTint;
out vec4 vFx;
void main(){
  vWorld = aPos;
  vUV = aUV;
  vLight = aLight;
  vTint = aTint;
  vFx = aFx;
  vec3 p = uSnap > 0.5 ? vec3(ceil(aPos.xy - 0.5), aPos.z) : aPos;
  if (uFlip.y > 0.5) {
    p.y = 2.0 * uFlip.x - p.y;
    // wo der Boden tiefer liegt als der Spiegel, ist unter dessen Höhe Luft: dort zeigte sich das Spiegelbild im Raum
    if (texelFetch(uOcc, ivec2(clamp(aPos.xz, vec2(0.0), vec2(textureSize(uOcc, 0)) - 1.0)), 0).a * 12.75 < uFlip.x - 0.1) p = vec3(0.0, -99.0, 0.0);
  }
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

export const SPRITE_FS = `${HEAD}
in vec3 vWorld;
in vec2 vUV;
in vec3 vLight;
in vec3 vTint;
in vec4 vFx; // x = Deckkraft (Auflösen) + 2 · so viel Lampe fällt darauf (Achtel, siehe SpriteBatch.lamp), y = Weißblitz, z = Leuchten, w = Saum um den Umriss (> 0 hell, < 0 dunkel)
uniform sampler2D uAtlas;
uniform vec2 uAtlasInv;
uniform vec3 uFogColor;
uniform vec3 uCamPos;
uniform float uFogDensity;
// > 0: es wird in eine eigene Schicht gezeichnet (Helm-Visier) – dann trägt Alpha auch die Deckung:
// 0 = nichts, ab 0.5 gezeichnet, der Rest darüber ist das Leuchten
uniform float uLayer;
uniform vec3 uRim; // Farbe des Saums (siehe rimColor)
uniform vec2 uFlip;
out vec4 o;
${BAYER}
${MIST}
// 1, wo der Umriss nach oben oder zur Seite endet (unten nicht: dort steht er im Schatten). Von weitem ist ein Bildpunkt
// größer als ein Texel, dann wird entsprechend weiter hinausgeschaut – sonst flimmerte der Saum.
float edge(){
  vec2 s = max(fwidth(vUV), vec2(1.0));
  float a = min(texture(uAtlas, (vUV + vec2(s.x, 0.0)) * uAtlasInv).a, texture(uAtlas, (vUV - vec2(s.x, 0.0)) * uAtlasInv).a);
  return min(a, texture(uAtlas, (vUV - vec2(0.0, s.y)) * uAtlasInv).a) < 0.25 ? 1.0 : 0.0;
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Licht der Taschenlampe auf einer Figur, je Pixel ihres Bildes – wie auf der Wand (LEVEL_FS), nur gegen das Ausbrennen gestaucht
vec3 lampOn(vec3 p){
  vec3 s = vec3(0.0);
  for (int i = 0; i < uNumSpots; i++) {
    vec3 d = uSpotPos[i].xyz - p;
    s += spotAt(i, p) * min(1.0, 0.22 + dot(d, d) * 0.055);
  }
  return s / (1.0 + 0.48 * max(s.r, max(s.g, s.b)));
}
void main(){
  // die Mitte des Bildpixels in der Welt: das Licht liegt im selben Raster wie die Zeichnung
  vec2 px = dFdx(vUV), py = dFdy(vUV), off = floor(vUV) + 0.5 - vUV;
  vec3 wx = dFdx(vWorld), wy = dFdy(vWorld);
  float lamp = floor(vFx.x * 0.5 + 0.001), alpha = vFx.x - 2.0 * lamp;
  vec4 t = texture(uAtlas, vUV * uAtlasInv);
  if (t.a < 0.25 || (uFlip.y > 0.5 && vWorld.y < uFlip.x)) discard;
  if (alpha < 0.999 && hash(floor(vUV)) > alpha) discard;
  float glow = max(t.a < 0.75 ? 1.0 : 0.0, vFx.z);
  vec3 light = vLight;
  // negativer Ton: kein Anstrich, sondern die Farbe, die der Figur gehört. Sie ersetzt den Schlüssel in der Zeichnung (reines Magenta:
  // art/soeldner.ts), und nur ihn; was dort am hellsten ist, läuft ins Weiße
  vec3 tint = vTint;
  if (vTint.r < 0.0) {
    tint = vec3(1.0);
    if (t.r > 0.04 && abs(t.r - t.b) < 0.02 && t.g < t.r * 0.12) t.rgb = mix(t.r * -vTint, vec3(t.r), 0.45 * smoothstep(0.72, 1.0, t.r));
  }
  if (lamp > 0.5 && uNumSpots > 0) {
    float det = px.x * py.y - px.y * py.x;
    vec3 p = vWorld;
    if (abs(det) > 1e-7) p += (wx * (off.x * py.y - off.y * py.x) + wy * (px.x * off.y - px.y * off.x)) / det;
    vec3 s = lampOn(p) * lamp / 8.0;
    light = floor(sqrt(light + s) * 8.0 + bayer(ivec2(vUV))) / 8.0;
    light *= light;
    // wo sie voll hintrifft, bleichen die Farben aus: ein weißer Schein
    t.rgb = mix(t.rgb, vec3(max(t.r, max(t.g, t.b))), 0.32 * smoothstep(0.35, 1.5, max(s.r, max(s.g, s.b))));
  }
  vec3 c = t.rgb * tint * mix(light, vec3(1.0), glow);
  if (vFx.w != 0.0) {
    float k = edge() * vFx.w * (1.0 - glow);
    c = k > 0.0 ? mix(c, uRim * (0.55 + 0.45 * max(c.r, max(c.g, c.b))), k) : c * (1.0 + 0.8 * k);
  }
  c = mix(c, vec3(1.0), vFx.y);
  float fog = exp(-distance(vWorld, uCamPos) * uFogDensity);
  c = mix(uFogColor, c, mix(fog, max(fog, 0.45), glow));
  float bloom = max(glow * 0.9, vFx.y * 0.3);
  if (uFlip.y > 0.5) {
    c *= 0.8;
    bloom *= 0.6;
  }
  if (uMistA.a > 0.0) {
    // Nebelschwaden: was glüht (Augen, Flammen), schimmert hindurch
    vec4 mi = mistTo(uCamPos, vWorld, bayer(ivec2(gl_FragCoord.xy)));
    float thru = mix(mi.a, max(mi.a, 0.42), glow);
    c = c * thru + mi.rgb;
    bloom *= thru;
  }
  o = vec4(c, uLayer > 0.5 ? 0.5 + 0.5 * min(bloom, 1.0) : bloom);
}`;

// ---------------------------------------------------------------- Das Tor am Altar
// Der Blick durch den goldenen Spitzbogen (art/portal.ts, mechanics/portal.ts): dahinter liegt keine Arena, sondern ein
// Wurmloch – ein gewundener Schlund aus Sternennebel, durch den Sterne herantreiben. Gemalt wird nur die Fläche der Öffnung,
// aber für jeden Punkt darin wird der Blick ins Innere verfolgt: geht man um das Tor herum, schaut man wirklich schräg hinein.
// Alles rastet auf Spielpixel ein (32 je Schritt), wie die Kacheln und Sprites ringsum.
export const GATE_VS = `${HEAD}
uniform mat4 uViewProj;
uniform vec2 uFlip; // Spiegelbild: siehe LEVEL_VS
uniform vec3 uFoot; // Mitte der Schwelle
uniform vec2 uSide; // Richtung quer durch die Öffnung (x, z)
out vec2 vQ;
out vec3 vWorld;
void main(){
  vec2 c = vec2[6](vec2(0., 0.), vec2(1., 0.), vec2(1., 1.), vec2(0., 0.), vec2(1., 1.), vec2(0., 1.))[gl_VertexID];
  vQ = vec2((c.x * 2.0 - 1.0) * ${((GATE_HALF + 1) / 32).toFixed(5)}, c.y * 2.0);
  vWorld = uFoot + vec3(uSide.x * vQ.x, vQ.y, uSide.y * vQ.x);
  vec3 p = vWorld;
  if (uFlip.y > 0.5) p.y = 2.0 * uFlip.x - p.y;
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

export const GATE_FS = `${HEAD}
in vec2 vQ;
in vec3 vWorld;
uniform vec2 uFlip;
uniform vec3 uFoot;
uniform vec2 uSide;
uniform float uOpen;
uniform float uTime;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
uniform float uFogDensity;
out vec4 o;
${BAYER}
${MIST}
const float PX = 32.0;
// Abstand zum Rand der Öffnung in Schritten, innen negativ (wie gateEdge in art/portal.ts)
float edge(vec2 q){
  float a = abs(q.x);
  if (q.y <= ${(GATE_SPRING / 32).toFixed(5)}) return a - ${(GATE_HALF / 32).toFixed(5)};
  return length(vec2(a + ${((GATE_R - GATE_HALF) / 32).toFixed(5)}, q.y - ${(GATE_SPRING / 32).toFixed(5)})) - ${(GATE_R / 32).toFixed(5)};
}
// vom Schwarz des Alls bis zum Licht am Ende
const vec3 DEEP[8] = vec3[8](
  vec3(0.006, 0.008, 0.024), vec3(0.018, 0.024, 0.075), vec3(0.045, 0.055, 0.19), vec3(0.075, 0.13, 0.38),
  vec3(0.11, 0.29, 0.64), vec3(0.24, 0.55, 0.88), vec3(0.58, 0.86, 1.0), vec3(0.95, 0.99, 1.0));
const vec3 HAZE[8] = vec3[8](
  vec3(0.008, 0.006, 0.024), vec3(0.032, 0.018, 0.078), vec3(0.095, 0.04, 0.2), vec3(0.2, 0.08, 0.39),
  vec3(0.37, 0.18, 0.66), vec3(0.6, 0.38, 0.9), vec3(0.83, 0.72, 1.0), vec3(0.99, 0.97, 1.0));

// Mitte des Schlunds in der Tiefe z: er windet sich, und der Blick hinein schwankt ein wenig
vec2 bend(float z){
  return vec2(sin(z * 0.42 + uTime * 0.31), cos(z * 0.36 + uTime * 0.23)) * 0.03 * z;
}

// ... und wie weit er dort noch ist
float wall(float z){
  return 0.03 + 1.12 * exp(-z * 0.3);
}

void main(){
  vec2 px = floor(vQ * PX);
  vec2 q = (px + 0.5) / PX;
  float e = edge(q);
  if (e > 1.0 / PX) discard;
  vec2 m = q - vec2(0.0, 0.98);
  // es reißt aus der Mitte heraus auf, der Rand flackert dabei
  float wide = length(m * vec2(1.0, 0.6));
  float tear = uOpen * 0.84 + 0.05 * sin(atan(m.y, m.x) * 5.0 + uTime * 9.0) * (1.0 - uOpen);
  if (uOpen < 1.0 && wide > tear) discard;

  // der Blick in den Achsen des Tors: quer, hoch und hinein
  vec3 at = uFoot + vec3(uSide.x * q.x, q.y, uSide.y * q.x);
  vec3 d = at - uCamPos;
  vec3 ray = vec3(d.x * uSide.x + d.z * uSide.y, d.y, max(0.12, abs(d.x * uSide.y - d.z * uSide.x)));
  vec2 slope = ray.xy / ray.z;

  // bis zur Wand des Schlunds: Scheibe um Scheibe – er wird nach hinten immer enger, bis nur ein Lichtpunkt bleibt
  float z = 0.0, step_ = 0.22, was = 0.0;
  vec2 p = m;
  for (int i = 0; i < 26; i++) {
    float r0 = length(p);
    float w0 = r0 - wall(z);
    z += step_;
    p = m + slope * z - bend(z);
    float w1 = length(p) - wall(z);
    if (w1 > 0.0) {
      float k = clamp(-w0 / max(w1 - w0, 0.001), 0.0, 1.0);
      z = z - step_ + step_ * k;
      p = m + slope * z - bend(z);
      break;
    }
    step_ *= 1.09;
  }
  float a = atan(p.y, p.x);
  // zwei Arme winden sich hinein, zerfasert vom Nebel
  float turn = a + z * 0.85 - uTime * 0.55;
  vec2 dir = vec2(cos(turn), sin(turn));
  float flow = z * 1.3 + uTime * 0.9;
  float n = mnoise(dir * 1.7 + flow * vec2(0.9, 0.4)) * 0.6 + mnoise(dir * 4.1 + flow * vec2(1.7, -1.1) + 7.0) * 0.4;
  float arm = pow(0.5 + 0.5 * cos(turn * 2.0 + n * 2.6), 2.5);
  float far = 1.0 - exp(-z * 0.34);
  float k = 0.04 + 1.05 * arm * smoothstep(0.18, 0.72, n) * (0.5 + 0.5 * far);
  // am Ende des Schlunds wartet Licht
  k += 0.9 * smoothstep(6.5, 11.0, z);
  float dither = bayer(ivec2(px)) - 0.5;
  int tone = int(clamp(floor(k * 7.0 + dither * 0.9), 0.0, 7.0));
  float hue = mnoise(dir * 1.1 + flow * 0.35 + 31.0) + dither * 0.12;
  vec3 c = hue > 0.56 ? HAZE[tone] : DEEP[tone];
  float glow = max(0.0, k - 0.6) * 0.45;

  // Sterne: Schichten, die herantreiben; jeder ist einen Spielpixel groß, ganz nah zwei
  for (int i = 0; i < 7; i++) {
    float id = float(i);
    float run = id / 7.0 + uTime * 0.085;
    float dz = (1.0 - fract(run)) * 8.0;
    float gen = floor(run) * 7.0 + id;
    vec2 s = m + slope * dz - bend(dz) * 0.6;
    float cell = 0.34 + 0.05 * id;
    vec2 g = floor(s / cell);
    float h = mhash(g + gen * 13.7);
    if (h < 0.7) continue;
    vec2 c0 = (g + 0.25 + 0.5 * vec2(mhash(g + gen + 3.1), mhash(g + gen + 9.7))) * cell;
    // so groß ist ein Pixel der Öffnung in dieser Tiefe
    float unit = (ray.z + dz) / ray.z / PX;
    vec2 off = abs(s - c0) / unit;
    float size = dz < 1.4 && h > 0.9 ? 1.0 : 0.5;
    float seen = smoothstep(8.0, 5.5, dz) * smoothstep(0.0, 0.5, dz);
    if (max(off.x, off.y) < size && seen > bayer(ivec2(px))) {
      float tw = 0.7 + 0.3 * sin(uTime * (2.0 + 5.0 * h) + h * 40.0);
      c = mix(vec3(0.62, 0.83, 1.0), vec3(1.0, 0.95, 0.8), step(0.86, h)) * (0.55 + 0.45 * tw);
      glow = 0.6 * tw;
    } else if (h > 0.9 && dz < 4.0 && min(off.x, off.y) < 0.5 && max(off.x, off.y) < 1.5) {
      // die hellsten strahlen nach vier Seiten
      c = max(c, vec3(0.28, 0.48, 0.8));
      glow = max(glow, 0.3);
    }
  }

  // am Gold zittert ein Saum aus Licht, beim Aufreißen auch am Riss
  float rim = e * PX + 2.4 + 0.7 * sin(uTime * 4.0 + (q.x + q.y) * 9.0);
  float rip = uOpen < 1.0 ? (wide - tear) * PX + 2.5 : -1.0;
  if (max(rim, rip) > 0.0) {
    c = mix(vec3(0.12, 0.4, 0.86), vec3(0.5, 0.86, 1.0), step(1.4, max(rim, rip)));
    glow = 0.4;
  }

  float fog = exp(-distance(vWorld, uCamPos) * uFogDensity);
  c = mix(uFogColor, c, max(fog, 0.55));
  if (uFlip.y > 0.5) {
    c *= 0.8;
    glow *= 0.6;
  }
  if (uMistA.a > 0.0) {
    vec4 mi = mistTo(uCamPos, vWorld, bayer(ivec2(gl_FragCoord.xy)));
    float thru = max(mi.a, 0.5);
    c = c * thru + mi.rgb;
    glow *= thru;
  }
  o = vec4(c, glow);
}`;

// ---------------------------------------------------------------- Der Riss
// Den reißt eine Gravitationsgranate in den Raum (weapons/riss.ts): ein gezackter Spalt, aufrecht und immer der Kamera zugewandt. Dahinter ist nichts,
// nur Schwärze, in die alles hineinstrudelt – und ganz hinten ein Auge, das sich öffnet, sooft er etwas verschluckt. Vom Rand springen Sprünge in die
// Luft, darum kreist, was er ansaugt. Auch er rastet auf Spielpixel ein.
const RISS_WEIT = 1.9;
export const RISS_VS = `${HEAD}
uniform mat4 uViewProj;
uniform vec2 uFlip; // Spiegelbild: siehe LEVEL_VS
uniform vec3 uMitte;
uniform vec2 uSide; // nach rechts im Bild (x, z)
uniform vec4 uForm; // so hoch und so breit ist er offen (0..1), so groß, so frisch ist der letzte Bissen (0..1)
out vec2 vQ;
out vec3 vWorld;
void main(){
  vec2 c = vec2[6](vec2(0., 0.), vec2(1., 0.), vec2(1., 1.), vec2(0., 0.), vec2(1., 1.), vec2(0., 1.))[gl_VertexID];
  vQ = (c * 2.0 - 1.0) * ${RISS_WEIT.toFixed(2)} * uForm.z;
  vWorld = uMitte + vec3(uSide.x * vQ.x, vQ.y, uSide.y * vQ.x);
  vec3 p = vWorld;
  if (uFlip.y > 0.5) p.y = 2.0 * uFlip.x - p.y;
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

export const RISS_FS = `${HEAD}
in vec2 vQ;
in vec3 vWorld;
uniform vec2 uFlip;
uniform vec4 uForm;
uniform vec2 uArt; // sein Muster, und so herum dreht es sich
uniform float uTime;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
uniform float uFogDensity;
out vec4 o;
${BAYER}
${MIST}
const float PX = 32.0;
const vec3 TON[8] = vec3[8](
  vec3(0.004, 0.002, 0.012), vec3(0.03, 0.012, 0.075), vec3(0.085, 0.03, 0.2), vec3(0.18, 0.075, 0.42),
  vec3(0.34, 0.17, 0.72), vec3(0.55, 0.36, 0.95), vec3(0.79, 0.66, 1.0), vec3(0.97, 0.94, 1.0));

// eine gezackte Linie (−0,5..0,5) mit einem Knick bei jedem ganzen v
float zack(float v, float s){
  float i = floor(v);
  return mix(mhash(vec2(i, s)), mhash(vec2(i + 1.0, s)), v - i) - 0.5;
}

void main(){
  vec2 px = floor(vQ * PX);
  vec2 q = (px + 0.5) / PX / uForm.z;
  float b = bayer(ivec2(px) & 3), seed = uArt.x, dreh = uArt.y, biss = uForm.w;
  float zuck = floor(uTime * 14.0);

  // der Spalt: Seine Mitte läuft im Zickzack, beide Ränder haben eigene Zähne
  float hoch = 1.4 * uForm.x;
  float v = abs(q.y) / max(hoch, 0.01);
  float mitte = zack(q.y * 3.3 + seed, seed) * 0.34 + zack(q.y * 9.0 + seed, seed + 3.0) * 0.1 + zack(q.y * 8.0, zuck) * 0.035;
  float seite = q.x < mitte ? -1.0 : 1.0;
  float weit = 0.46 * uForm.y * pow(max(0.0, 1.0 - v), 0.95) * (0.72 + 0.62 * (zack(q.y * 6.5 + seed, seed + 7.0 * seite) + 0.5)) * (1.0 + 0.16 * biss);
  float e = v < 1.0 ? abs(q.x - mitte) - weit : 9.0;

  vec3 c = vec3(0.0);
  float glow = 0.0;
  float r = length(q * vec2(1.0, 0.86)), a = atan(q.y, q.x) * dreh;
  if (e < -0.075) {
    // hinein: Es strudelt am Rand und stürzt in die Schwärze
    vec2 p = (q - vec2(mitte * 0.4, 0.0)) * vec2(1.7, 0.8);
    float tief = length(p), turn = atan(p.y, p.x) * dreh + 1.6 * log(tief + 0.05) + uTime * 3.4;
    float n = mnoise(vec2(cos(turn), sin(turn)) * 1.9 + vec2(4.0 * log(tief + 0.05) + uTime * 3.0, seed));
    float k = 0.62 * smoothstep(0.3, 0.8, n) * smoothstep(-0.42, -0.06, e) + 0.05 * n;
    // das Auge: eine Iris mit einem Schlitz darin, zwischen zwei Lidern. Es blinzelt, und nach einem Bissen reißt es sie auf
    vec2 w = (q - vec2(0.0, 0.04)) / 0.24, blick = vec2(0.14 * sin(uTime * 1.7), 0.0);
    float takt = fract(uTime * 0.55 + seed);
    float auf = uForm.y * (0.74 + 0.4 * biss) * smoothstep(0.0, 0.045, abs(takt - 0.5));
    float lid = abs(w.y) - auf * max(0.0, 1.0 - 0.52 * w.x * w.x);
    if (abs(w.x) < 1.5 && lid < 0.16) {
      float iris = length(w - blick), strahl = 0.5 + 0.5 * sin(atan(w.y, w.x - blick.x) * 11.0 + seed);
      if (lid > 0.0) k = 0.42 + 0.2 * biss;
      else if (iris > 0.86) k = 0.12;
      else k = iris > 0.7 ? 0.34 : 0.5 + 0.24 * strahl * (1.2 - iris) + 0.14 * biss;
      if (lid <= 0.0 && abs(w.x - blick.x) < (0.15 + 0.1 * biss) * (1.0 - 0.8 * w.y * w.y)) k = 0.0;
    }
    int ton = int(clamp(floor(k * 8.0 + (b - 0.5) * 0.9), 0.0, 7.0));
    c = TON[ton];
    glow = max(0.0, k - 0.35) * 0.55;
  } else if (e < 0.0) {
    // der Rand gleißt
    c = e > -0.04 ? TON[7] : TON[5];
    glow = 0.75;
  } else {
    float k = 0.0;
    // Sprünge in der Luft
    for (int i = 0; i < 7; i++) {
      float f = float(i);
      if (mhash(vec2(f + seed, floor(uTime * 9.0 + f * 0.37))) < 0.42) continue;
      float s = (i & 1) == 0 ? 1.0 : -1.0, x = (q.x - mitte * 0.5) * s;
      float ab = (mhash(vec2(f, seed)) - 0.5) * 1.7 * uForm.x, lang = (0.55 + 0.9 * mhash(vec2(seed, f + 4.0))) * (0.35 + 0.65 * uForm.y) * uForm.x;
      if (x < 0.0 || x > lang) continue;
      float y = ab + x * (mhash(vec2(f + 9.0, seed)) - 0.5) * 1.5 + zack(x * 7.0 + f, seed + f) * 0.26;
      if (abs(q.y - y) < (0.62 + 0.7 * (1.0 - x / lang)) / PX) k = max(k, 1.0 - 0.55 * x / lang);
    }
    if (k > 0.0) {
      c = TON[k > 0.8 ? 7 : k > 0.6 ? 6 : 5];
      glow = 0.6 * k;
    } else {
      // ... und was er ansaugt, zieht in Bögen um ihn herum
      float arm = pow(0.5 + 0.5 * cos(a * 3.0 + 6.5 * log(r + 0.02) + uTime * 9.0), 5.0);
      float n = mnoise(vec2(a * 2.2, log(r + 0.02) * 5.0 + uTime * 5.0));
      float d = arm * smoothstep(0.25, 0.75, n) * smoothstep(${(RISS_WEIT * 0.88).toFixed(2)}, 0.6, r) * uForm.y;
      if (d * (0.75 + 0.5 * biss) < b * 0.9 + 0.06) discard;
      c = TON[d > 0.62 ? 5 : d > 0.36 ? 4 : 3];
      glow = 0.16 * d;
    }
  }

  float fog = exp(-distance(vWorld, uCamPos) * uFogDensity);
  c = mix(uFogColor, c, max(fog, 0.6));
  if (uFlip.y > 0.5) {
    c *= 0.8;
    glow *= 0.6;
  }
  if (uMistA.a > 0.0) {
    vec4 mi = mistTo(uCamPos, vWorld, bayer(ivec2(gl_FragCoord.xy)));
    float thru = max(mi.a, 0.55);
    c = c * thru + mi.rgb;
    glow *= thru;
  }
  o = vec4(c, glow);
}`;

/** So viele Risse biegen das Bild höchstens zugleich */
export const SOG_MAX = 3;
/** Um einen Riss herum biegt sich das Bild: Es wird hineingezogen und dabei verdreht. Läuft über die fertige Welt, vor Waffen und Anzeigen */
export const SOG_FS = `${HEAD}
uniform sampler2D uTex;
uniform int uN;
uniform vec4 uLoch[${SOG_MAX}]; // seine Mitte im Bild, wie weit er reicht (Pixel), wie stark er zieht (0..1)
uniform vec2 uArt[${SOG_MAX}]; // so herum, und so frisch ist der letzte Bissen
uniform float uTime;
out vec4 o;
void main(){
  vec2 p = gl_FragCoord.xy, von = p;
  float tief = 0.0;
  for (int i = 0; i < uN; i++) {
    vec4 l = uLoch[i];
    vec2 d = p - l.xy;
    float r = length(d) / l.z;
    if (r >= 1.0) continue;
    // (ganz innen steht der Riss selbst, der bleibt, wie er ist)
    float k = l.w * (1.0 - r) * (1.0 - r) * smoothstep(0.14, 0.42, r);
    // ... und mit jedem Bissen läuft eine Welle hinaus
    float welle = 0.1 * uArt[i].y * l.w * (1.0 - r) * sin(r * 26.0 - uTime * 24.0);
    float w = k * 1.7 * uArt[i].x, s = sin(w), c = cos(w);
    von += vec2(d.x * c - d.y * s, d.x * s + d.y * c) * (1.0 + 1.15 * k + welle) - d;
    tief = max(tief, k);
  }
  o = texelFetch(uTex, ivec2(clamp(von, vec2(0.0), vec2(textureSize(uTex, 0)) - 1.0)), 0);
  o.rgb *= 1.0 - 0.75 * tief;
}`;

// ---------------------------------------------------------------- Effekte
// Farbige Scheiben/Vierecke: Schatten (multiplikativ) und Leuchtspuren (additiv).
export const FX_VS = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUV;
layout(location=2) in vec4 aColor;
layout(location=3) in float aSoft;
uniform mat4 uViewProj;
uniform vec2 uFlip; // Spiegelbild: siehe LEVEL_VS
out vec2 vUV;
out vec4 vColor;
out float vSoft;
void main(){
  vUV = aUV;
  vColor = aColor;
  vSoft = aSoft;
  vec3 p = aPos;
  if (uFlip.y > 0.5) {
    p.y = 2.0 * uFlip.x - p.y;
    vColor.a *= 0.7;
  }
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

export const FX_FS = `${HEAD}
in vec2 vUV;
in vec4 vColor;
in float vSoft;
out vec4 o;
void main(){
  float d2 = dot(vUV, vUV);
  if (d2 > 1.0) discard;
  float a;
  if (vSoft > 1.5) {
    // Ring (Schockwelle): harte Außenkante, nach innen auslaufend
    float d = sqrt(d2);
    a = smoothstep(0.45, 0.93, d) * (1.0 - smoothstep(0.93, 1.0, d));
    a *= a;
  } else {
    float f = 1.0 - d2;
    a = mix(1.0, f * f, vSoft);
  }
  a *= vColor.a;
  o = vec4(vColor.rgb * a, a);
}`;

// ---------------------------------------------------------------- Post-FX
// Bloom: helle + leuchtende Bereiche herausziehen ...
export const EXTRACT_FS = `${HEAD}
in vec2 vUV;
uniform sampler2D uTex;
uniform float uThreshold;
out vec4 o;
void main(){
  vec4 s = texture(uTex, vUV);
  float l = max(s.r, max(s.g, s.b));
  float k = smoothstep(uThreshold, uThreshold + 0.4, l) * 0.55;
  o = vec4(s.rgb * (k + min(s.a, 1.0) * 1.1), 1.0);
}`;

// ... mehrfach herunterskalieren ...
export const DOWN_FS = `${HEAD}
in vec2 vUV;
uniform sampler2D uTex;
uniform vec2 uHalf;
out vec4 o;
void main(){
  vec3 s = texture(uTex, vUV).rgb * 4.0;
  s += texture(uTex, vUV - uHalf).rgb;
  s += texture(uTex, vUV + uHalf).rgb;
  s += texture(uTex, vUV + vec2(uHalf.x, -uHalf.y)).rgb;
  s += texture(uTex, vUV - vec2(uHalf.x, -uHalf.y)).rgb;
  o = vec4(s / 8.0, 1.0);
}`;

// ... und weich wieder hochskalieren (Dual-Kawase).
export const UP_FS = `${HEAD}
in vec2 vUV;
uniform sampler2D uTex;
uniform vec2 uHalf;
uniform float uGain;
out vec4 o;
void main(){
  vec3 s = texture(uTex, vUV + vec2(-uHalf.x * 2.0, 0.0)).rgb;
  s += texture(uTex, vUV + vec2(-uHalf.x, uHalf.y)).rgb * 2.0;
  s += texture(uTex, vUV + vec2(0.0, uHalf.y * 2.0)).rgb;
  s += texture(uTex, vUV + vec2(uHalf.x, uHalf.y)).rgb * 2.0;
  s += texture(uTex, vUV + vec2(uHalf.x * 2.0, 0.0)).rgb;
  s += texture(uTex, vUV + vec2(uHalf.x, -uHalf.y)).rgb * 2.0;
  s += texture(uTex, vUV + vec2(0.0, -uHalf.y * 2.0)).rgb;
  s += texture(uTex, vUV + vec2(-uHalf.x, -uHalf.y)).rgb * 2.0;
  o = vec4(s / 12.0 * uGain, 1.0);
}`;

// ---------------------------------------------------------------- Helm-Visier
// Setzt das Bild aus Schichten zusammen, wie man sie durch eine Schutzbrille sieht – in der niedrigen
// Auflösung des Spiels, damit alles Pixel bleibt. Von hinten nach vorn: die Welt (durch das gewölbte
// Glas verzerrt, deshalb rundum breiter gerendert als das Bild), Waffen und Hände, der Rahmen der
// Brille, das Glas mit Schmutz, Kratzern, Sprüngen und dem, was daran herunterläuft, und die
// Anzeigen als Projektion im Glas. Alles an der Brille wandert und neigt sich mit ihr gemeinsam.
// Scharf ist nur, was im Glas steht: der Rahmen sitzt zu dicht vor dem Auge, zu ihm hin verschwimmt
// auch die Welt – und sie verwischt, wenn man sich dreht oder läuft.
/** So stark wölbt das Glas die Welt: am Bildrand schaut man um diesen Anteil weiter hinaus als ohne Helm. */
export const VISOR_K = 0.16;
/** Unschärfe am Rahmen: Radius in Pixeln unmittelbar an der Kante – und so weit reicht sie ins Glas hinein */
const RIM_BLUR = 3.2,
  RIM_WIDTH = 40;
export const VISOR_FS = `${HEAD}
uniform sampler2D uScene; // die Welt, rundum um uPad breiter als das Bild
uniform sampler2D uHands; // Waffen und Hände (Alpha: siehe uLayer im Sprite-Shader)
uniform sampler2D uHud;   // die Anzeigen, ebenso
uniform sampler2D uFrame; // der Rahmen: Alpha um 0.5 = leuchtet, 1 = Helm
uniform sampler2D uLens;  // das Glas: r = Abstand zur Kante (über ${LENS_EDGE} Glas, darunter Rahmen), g = Kratzer, b = Schmutz, a = Sprünge
uniform sampler2D uGlass; // was auf dem Glas klebt: rgb = Farbe, a = Dicke
uniform vec2 uRes;
uniform vec2 uPad;
uniform vec4 uSway;  // xy = Versatz der Brille in Pixeln, zw = der Anzeigen
uniform vec4 uHelm;  // x = Wölbung, y = so weit ist die Brille angehoben (Pixel), z = Biegung der Anzeigen (Pixel), w = Schaden am Glas (0..1)
uniform vec4 uFx;    // x = Anzeigen an (0..1, fährt hoch), y = Störung, z = Zeit, w = Gegenlicht
uniform vec3 uLight; // Licht am Ort des Trägers
uniform vec2 uShell; // x = Höhe der Schale unter dem Rahmen, y > 0: ein Menü steht im Bild (bleibt gerade und vorn)
uniform vec4 uMove;  // xy = so weit verwischt die Welt (Pixel: Drehen, Seitwärtslaufen, Fallen), z = ... und zum Rand hin wachsend (Vorwärtslaufen, Sprung), w = Neigung der Brille (Bogenmaß)
uniform float uScale; // Auflösung der Welt: so viele Bildpixel je Spielpixel (Rahmen, Glas und Anzeigen bleiben in Spielpixeln)
out vec4 o;
${BAYER}
float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }

const float K = ${VISOR_K.toFixed(3)};
const vec3 SHELL = vec3(0.024, 0.02, 0.035);
// Abtastpunkte der Unschärfe: eine Scheibe (der erste sitzt in der Mitte) – und wo auf der Strecke
// der Bewegung jeder von ihnen liegt
const vec2 DISC[9] = vec2[9](vec2(0.0, 0.0), vec2(-0.301, 0.276), vec2(0.046, -0.525), vec2(0.38, 0.495), vec2(-0.696, -0.123),
  vec2(0.66, -0.42), vec2(-0.221, 0.821), vec2(-0.421, -0.81), vec2(0.913, 0.334));
const float ALONG[9] = float[9](0.0, -0.5, 0.5, -0.125, 0.375, -0.25, 0.25, -0.375, 0.125);

// Schichten lesen; außerhalb liegt nichts
vec4 layer(sampler2D t, ivec2 p){
  ivec2 n = ivec2(uRes);
  if (p.x < 0 || p.y < 0 || p.x >= n.x || p.y >= n.y) return vec4(0.0);
  return texelFetch(t, p, 0);
}

// Bildpunkt (von oben links gezählt – so liegen die Bilder der Brille im Speicher) -> derselbe Punkt
// auf etwas, das um shift verschoben und um tilt geneigt ist
ivec2 turned(ivec2 p, vec2 shift, float tilt){
  vec2 c = vec2(p) + 0.5 - uRes * 0.5;
  float sn = sin(tilt), cs = cos(tilt);
  return ivec2(floor(vec2(cs * c.x + sn * c.y, cs * c.y - sn * c.x) + uRes * 0.5 - shift));
}

// Bildpunkt -> Punkt auf der Brille: sie ist verschoben, geneigt und, solange sie aufgesetzt wird, angehoben
ivec2 onHelm(ivec2 p){ return turned(p, uSway.xy, uMove.w) + ivec2(0, int(uHelm.y)); }

// Was liegt an diesem Punkt der Brille? 0 = nichts (unter der Schale ist man im Freien), 1 = Glas,
// 2 = Rahmen, 3 = Schale (über, neben und unter dem Rahmen gibt es nur noch Helm).
// sd = Abstand zur Kante des Glases in Pixeln, im Rahmen negativ
int part(ivec2 hp, out vec4 lens, out float sd){
  ivec2 n = ivec2(uRes);
  lens = vec4(0.0);
  sd = 0.0;
  if (float(hp.y) >= uRes.y + uShell.x) return 0;
  if (hp.y >= n.y || hp.y < 0 || hp.x < 0 || hp.x >= n.x) return 3;
  lens = texelFetch(uLens, hp, 0);
  sd = lens.r * 255.0 - ${LENS_EDGE.toFixed(1)};
  return sd > 0.5 ? 1 : 2;
}

vec4 frameAt(ivec2 hp){
  vec4 f = texelFetch(uFrame, hp, 0);
  // Lämpchen pulsen langsam
  if (f.a < 0.75) return vec4(f.rgb * (0.72 + 0.28 * sin(uFx.z * 2.6 + float(hp.x) * 0.3)), 0.8);
  // der Rahmen steht im Schatten; was durchs Glas fällt, hellt ihn auf
  return vec4(f.rgb * (0.5 + 0.8 * uLight + 0.6 * uFx.w), 0.0);
}

// Die Welt an einem Bildpunkt (Pixelmitte, von unten links gezählt wie gl_FragCoord): das Glas wölbt
// sich, zum Rand hin sieht man weiter hinaus; unmittelbar am Rahmen (rim, Pixel) bricht es noch
// einmal stärker, und die Farben laufen dort auseinander. Alpha = Bloom.
vec4 world(vec2 p, float rim){
  vec2 c = p - uRes * 0.5;
  float r2 = dot(c, c) / dot(uRes * 0.5, uRes * 0.5);
  vec2 dir = normalize(c + 1e-4);
  vec2 wide = uRes + 2.0 * uPad;
  vec4 w = vec4(0.0);
  for (int i = 0; i < 3; i++) {
    float f = float(i - 1);
    vec2 s = c * (1.0 + uHelm.x * (1.0 - 0.045 * f) * r2) + dir * rim * (1.0 - 0.25 * f);
    vec4 t = texelFetch(uScene, ivec2(clamp(floor((s + wide * 0.5) * uScale), vec2(0.0), wide * uScale - 1.0)), 0);
    w[i] = t[i];
    if (i == 1) w.a = t.a;
  }
  return w;
}

// Was man an einem Bildpunkt (von oben links gezählt) sieht – noch ohne alles, was im und am Glas
// ist: die Welt (um m Pixel versetzt abgetastet: so verwischt sie in der Bewegung), davor Waffen und
// Hände (dicht vor dem Glas, nur der Rand bricht sie) – oder eben den Rahmen. sub: wo im Spielpixel
// der Bildpunkt liegt (bei feinerer Auflösung der Welt; sonst seine Mitte)
vec4 seen(ivec2 sp, vec2 m, vec2 sub){
  vec4 lens;
  float sd;
  ivec2 hp = onHelm(sp);
  int k = part(hp, lens, sd);
  if (k == 3) return vec4(SHELL * (0.5 + 0.8 * uLight), 0.0);
  if (k == 2) return frameAt(hp);
  float rim = 0.0;
  if (k == 1) {
    rim = 1.0 - min(sd, 9.0) / 9.0;
    rim = rim * rim * 5.0 * (uHelm.x / K);
  }
  vec2 p = vec2(float(sp.x), uRes.y - 1.0 - float(sp.y)) + sub;
  vec4 w = world(p + m, rim);
  vec2 dir = normalize(p - uRes * 0.5 + 1e-4);
  vec4 hd = layer(uHands, ivec2(floor(p)) + ivec2(floor(dir * rim + 0.5)));
  if (hd.a > 0.25) w = vec4(hd.rgb, clamp(hd.a * 2.0 - 1.0, 0.0, 1.0));
  return w;
}

void main(){
  ivec2 res = ivec2(uRes);
  // der Bildpunkt in Spielpixeln: ganz (für Rahmen, Glas, Anzeigen) und wo darin (für die Welt)
  vec2 fq = gl_FragCoord.xy / uScale;
  vec2 sub = fract(fq);
  ivec2 fc = ivec2(floor(fq));
  ivec2 sp = ivec2(fc.x, res.y - 1 - fc.y);
  ivec2 hp = onHelm(sp);
  bool menu = uShell.y > 0.5;
  vec4 lens;
  float sd;
  int kind = part(hp, lens, sd);
  bool glass = kind == 1;
  float bd = bayer(sp);

  // ---- Unschärfe: der Rahmen sitzt dicht vor dem Auge, seine Kante ist nie scharf, und zu ihr hin
  // verschwimmt auch, was man durchs Glas sieht. Die Welt verwischt außerdem in der Bewegung.
  // (Gerechnet wird nur mit Mal und Plus: pow() liefert bei 0 je nach Grafikkarte Unsinn – und 0 steht
  // hier in der ganzen Mitte des Glases; ein einziger unbestimmter Wert schwärzt dort alles.)
  float worn = clamp(uHelm.x / K, 0.0, 1.0);
  float rb = 0.0;
  if (glass) {
    float e = clamp(1.0 - sd * ${(1 / RIM_WIDTH).toFixed(5)}, 0.0, 1.0);
    rb = ${RIM_BLUR.toFixed(1)} * e * e * worn;
  } else if (kind == 2) rb = ${RIM_BLUR.toFixed(1)} * clamp(1.0 + sd * 0.2, 0.0, 1.0) * worn;
  rb = clamp(rb, 0.0, ${RIM_BLUR.toFixed(1)});
  vec2 mv = kind < 2 ? uMove.xy + (fq - uRes * 0.5) * uMove.z : vec2(0.0);
  vec4 base;
  if (kind == 3) {
    // die Schale unter dem Rahmen: dunkel, mit einer hellen Kante am unteren Rand
    float y = float(hp.y) - uRes.y;
    float k = y >= uShell.x - 2.0 ? 3.2 : (y >= uShell.x - 4.0 ? 0.5 : 1.0 + 0.6 * step(bd, y / uShell.x));
    base = vec4(SHELL * (hp.y < res.y ? 1.0 : k) * (0.5 + 0.8 * uLight), 0.0);
  } else if (rb < 0.45 && dot(mv, mv) < 0.6) {
    base = seen(sp, vec2(0.0), sub);
  } else {
    base = vec4(0.0);
    for (int i = 0; i < 9; i++) base += seen(sp + ivec2(floor(DISC[i] * rb + 0.5)), mv * ALONG[i], sub);
    base /= 9.0;
  }
  vec3 col = base.rgb;
  float bloom = base.a;

  if (glass) {
    float luma = dot(col, vec3(0.3, 0.55, 0.15));
    // ---- das Glas selbst: der Schatten des Rahmens liegt darauf, und es ist leicht kühl getönt
    float sh = 1.0 - smoothstep(0.0, 18.0, sd);
    col *= (1.0 - 0.6 * sh * sh) * vec3(0.94, 0.985, 1.0);
    // Schmutz sammelt sich am Rand
    if (lens.b * 0.85 > bd) {
      col = col * 0.62 + vec3(0.035, 0.03, 0.045) * (0.4 + uLight);
      bloom *= 0.5;
    }
    // ein matter Schein liegt schräg auf dem Glas; dreht man den Kopf, wandert er darüber
    float gl = float(hp.x) * 0.6 + float(hp.y) + uSway.x * 3.0;
    float span = uRes.x * 0.6 + uRes.y;
    float band = max(1.0 - abs(gl - span * 0.36) / 15.0, 0.55 * (1.0 - abs(gl - span * 0.36 - 27.0) / 5.0));
    if (band * 0.55 > bd) col += vec3(0.045, 0.055, 0.08) * (0.35 + uLight * 0.5 + uFx.w);
    // Kratzer sieht man erst im Gegenlicht: vor Hellem, und wenn es blitzt
    col += vec3(0.55, 0.62, 0.75) * lens.g * (0.035 + 0.45 * luma + 1.1 * uFx.w);
    // Sprünge: eine helle Bruchkante, daneben ihr Schatten
    float dmg = uHelm.w + 0.002;
    if (lens.a > 0.0 && lens.a <= dmg) {
      col = mix(col, vec3(0.72, 0.84, 0.95) * (0.3 + 0.5 * max(uLight.g, luma) + uFx.w), 0.62);
      bloom = max(bloom, 0.12);
    } else {
      float nb = layer(uLens, hp - ivec2(1, 1)).a;
      if (nb > 0.0 && nb <= dmg) col *= 0.55;
    }
    // ---- was auf dem Glas klebt: dick deckt es, dünn ist es nur noch ein gerasterter Film
    vec4 g = texelFetch(uGlass, hp, 0);
    if (g.a > 0.0 && (g.a > 0.42 || g.a * 2.5 > bd + 0.04)) {
      float tl = layer(uGlass, hp - ivec2(1, 1)).a;
      vec3 bc = g.rgb * (g.a > 0.8 ? 1.0 : (g.a > 0.42 ? 0.62 : 0.46));
      // oben links fängt der Rand des Tropfens das Licht
      if (g.a > 0.8 && tl < g.a - 0.12) bc = bc * 1.25 + 0.16;
      bc *= clamp(uLight * 0.8 + 0.3, vec3(0.3), vec3(1.15));
      col = mix(col, bc, g.a > 0.42 ? 0.93 : 0.78);
      bloom *= 0.15;
    }
  }

  // ---- die Anzeigen: ins Glas projiziert. Das Glas läuft ums Gesicht – an den Seiten ist es dem
  // Auge näher, was dort steht, rückt von der Mitte weg: ganze Spalten rutschen nach außen, so
  // bleibt jede Ziffer heil. Sie leuchten, lassen die Welt durchscheinen und flackern, wenn der
  // Helm etwas abbekommt. Ein Menü dagegen bleibt, wo es ist.
  ivec2 up = menu ? sp : turned(sp, uSway.zw, uMove.w * 0.5);
  float ux = (float(up.x) + 0.5) / (uRes.x * 0.5) - 1.0;
  float vy = (float(up.y) + 0.5) / (uRes.y * 0.5) - 1.0;
  float ax = min(abs(ux), 1.5);
  float bow = floor(uHelm.z * ax * ax * (0.8 + 0.2 * ax) + 0.5);
  float zone = clamp(vy / 0.3, -1.0, 1.0);
  up.y -= int(sign(zone) * floor(bow * abs(zone) + 0.5));
  float tick = floor(uFx.z * 24.0);
  if (uFx.y > 0.0) {
    float row = floor(float(up.y) / 3.0);
    if (hash(vec2(row, tick)) > 1.0 - uFx.y * 0.45) up.x += int((hash(vec2(row + 7.0, tick)) - 0.5) * 16.0 * uFx.y);
  }
  vec4 hud = layer(uHud, ivec2(up.x, res.y - 1 - up.y));
  bool lit = hud.a > 0.25;
  if (menu) {
    // ein Menü ist kein Teil des Helms: es steht unverändert vor allem
    if (lit) {
      col = hud.rgb;
      bloom = clamp(hud.a * 2.0 - 1.0, 0.0, 1.0);
    }
    o = vec4(col, bloom);
    return;
  }
  if (glass && uFx.x > 0.0) {
    // beim Hochfahren baut sich das Bild von oben auf und flackert
    bool on = float(sp.y) < uFx.x * 1.35 * uRes.y && (uFx.x > 0.9 || hash(vec2(tick, 3.0)) < uFx.x + 0.3);
    if (on && lit) {
      float hb = clamp(hud.a * 2.0 - 1.0, 0.0, 1.0);
      float hl = max(hud.r, max(hud.g, hud.b));
      // dunkle Pixel (Schatten, Leistengrund) dämpfen die Welt nur; helle stehen fast deckend davor
      float op = mix(0.5, 0.95, smoothstep(0.06, 0.32, hl));
      // ein heller Streifen läuft alle paar Sekunden durch die Projektion
      float sweep = max(0.0, 1.0 - abs(fract(uFx.z * 0.31) * (uRes.y + 60.0) - 30.0 - float(sp.y)) / 5.0);
      float flick = 1.0 - 0.5 * uFx.y * step(0.5, hash(vec2(tick, 9.0)));
      col = mix(col, hud.rgb * (1.0 + 0.4 * sweep) * flick, op);
      bloom = mix(bloom, max(hb, 0.2 * smoothstep(0.25, 0.7, hl) + 0.3 * sweep), op);
    } else if (on) {
      // das Glas ist dick: dahinter steht noch einmal ein schwaches Geisterbild
      vec4 gh = layer(uHud, ivec2(up.x - 1, res.y - 1 - (up.y - 1)));
      if (gh.a > 0.25) col += gh.rgb * 0.1;
    }
  }
  o = vec4(col, bloom);
}`;

// Finale: Röhrenmonitor. Wölbung, Farbsäume, Scanlines, Lochmaske, Vignette.
export const CRT_FS = `${HEAD}
in vec2 vUV;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uSrcRes;  // Größe des Bildes (bei feinerer Auflösung ein Vielfaches ...)
uniform vec2 uLogRes;  // ... der Spielpixel: in ihrem Raster laufen die Bildzeilen
uniform vec2 uOutRes;
uniform float uTime;
uniform float uHurt;
uniform vec3 uHurtSide; // xy = von dort kam der Treffer (im Bild), z = so einseitig ist der rote Rand
uniform vec2 uLow;      // kritisches Leben: x = wie knapp, y = Herzschlag
uniform float uRage;
uniform float uDead;
uniform vec2 uCrt;     // an/aus: Wölbung der Röhre, Bildzeilen samt Lochmaske
uniform float uBloomAmt;
uniform float uFlash;
uniform vec3 uFx;    // an/aus: Farbsäume, Körnung, Vignette
out vec4 o;

float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }

// "scharfes Bilinear": harte Pixel, aber ohne Flimmern bei krummen Skalierungen
vec3 sharp(vec2 uv){
  vec2 px = uv * uSrcRes;
  vec2 scale = max(uOutRes / uSrcRes, vec2(1.0));
  vec2 tx = floor(px);
  vec2 f = px - tx;
  vec2 k = clamp(f * scale, 0.0, 0.5) + clamp((f - 1.0) * scale + 0.5, 0.0, 0.5);
  return texture(uScene, (tx + k) / uSrcRes).rgb;
}

void main(){
  vec2 c = vUV * 2.0 - 1.0;
  if (uCrt.x > 0.5) {
    c.x *= 1.0 + pow(abs(c.y) / 4.6, 2.0);
    c.y *= 1.0 + pow(abs(c.x) / 3.6, 2.0);
  }
  vec2 uv = c * 0.5 + 0.5;

  // Farbsäume: wachsen zum Rand, bei Treffern und im Rausch
  float r2 = dot(c, c);
  float ca = ((0.0004 + 0.0011 * r2) * (uCrt.x > 0.5 ? 1.0 : 0.3) + uHurt * 0.0022 + uRage * 0.0009) * uFx.x;
  vec2 dir = normalize(c + 1e-5);
  vec3 col;
  col.r = sharp(uv + dir * ca).r;
  col.g = sharp(uv).g;
  col.b = sharp(uv - dir * ca).b;

  vec3 bloom = texture(uBloom, uv).rgb;
  col += bloom * uBloomAmt;
  float luma = dot(col, vec3(0.3, 0.55, 0.15));

  if (uCrt.y > 0.5) {
    // Scanlines (bei zu kleiner Ausgabe ausblenden, sonst Moiré)
    float scaleY = uOutRes.y / uLogRes.y;
    float sl = 0.5 + 0.5 * cos(uv.y * uLogRes.y * 6.2831853);
    float sAmt = 0.34 * smoothstep(1.8, 3.2, scaleY) * (1.0 - clamp(luma, 0.0, 1.0) * 0.55);
    col *= 1.0 - sAmt * (1.0 - sl);
    // Lochmaske: feine RGB-Streifen
    float m = mod(gl_FragCoord.x, 3.0);
    vec3 mask = vec3(m < 1.0 ? 1.0 : 0.0, (m >= 1.0 && m < 2.0) ? 1.0 : 0.0, m >= 2.0 ? 1.0 : 0.0);
    col *= mix(vec3(1.0), 0.72 + 0.56 * mask, 0.32 * smoothstep(2.5, 4.0, scaleY));
    col *= 1.22;
    // leichtes Netzbrummen
    col *= 1.0 + 0.012 * sin(uTime * 110.0) + 0.02 * sin(uv.y * 7.0 - uTime * 2.2);
  }

  // Vignette
  vec2 vq = uv * (1.0 - uv);
  float vig = pow(clamp(vq.x * vq.y * 16.0, 0.0, 1.0), 0.28);
  col *= mix(1.0, mix(0.45, 1.0, vig), uFx.z);

  // Treffer: roter Rand; Tod: entsättigt und rot
  float edge = 1.0 - vig;
  // (kritisches Leben hat Vorrang vor dem Violett des Rauschs)
  col += vec3(0.5, 0.12, 0.6) * uRage * edge * 0.55 * (1.0 - uLow.x);
  if (uLow.x > 0.0) {
    // knapp am Tod: die Farben werden blass, und vom Rand her schlägt es dunkelrot – die Mitte bleibt frei
    col = mix(col, vec3(dot(col, vec3(0.3, 0.55, 0.15))), 0.4 * uLow.x);
    float rim = 1.0 - smoothstep(0.0, 0.42 + 0.16 * uLow.x + 0.2 * uLow.y, clamp(vq.x * vq.y * 16.0, 0.0, 1.0));
    float a = rim * uLow.x * (0.6 + 0.4 * uLow.y);
    col = mix(col, col * vec3(0.6, 0.16, 0.18) + vec3(0.34, 0.0, 0.025), a);
  }
  float from = mix(1.0, 0.22 + 1.2 * smoothstep(-0.4, 0.9, dot(normalize(c + 1e-5), uHurtSide.xy)), uHurtSide.z);
  col += vec3(0.9, 0.05, 0.12) * uHurt * (0.1 + edge * 1.25) * from;
  float gray = dot(col, vec3(0.3, 0.55, 0.15));
  col = mix(col, vec3(gray * 1.15, gray * 0.28, gray * 0.4), uDead * 0.85);
  col += vec3(1.0, 0.95, 0.85) * uFlash;

  // Körnung
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.035 * uFx.y;

  // abgerundete Bildröhren-Ecken
  if (uCrt.x > 0.5) {
    vec2 e = smoothstep(vec2(1.0), vec2(1.0) - vec2(10.0) / uOutRes, abs(c));
    col *= e.x * e.y;
  } else {
    col *= step(abs(c.x), 1.0) * step(abs(c.y), 1.0);
  }
  o = vec4(max(col, 0.0), 1.0);
}`;


// ---------------------------------------------------------------- Zerlaufen
// Das vorige Bild zerläuft über dem neuen: Spalte für Spalte sackt es ab, jede ein wenig später als die andere, und
// an der Kante glüht es nach. uDead: so tot sah es aus (das legt sonst erst der letzte Durchgang darüber).
export const MELT_FS = `${HEAD}
in vec2 vUV;
uniform sampler2D uTex;
uniform vec2 uRes;   // in Spielpixeln
uniform float uT;    // Sekunden seit dem Anfang
uniform float uDead;
out vec4 o;
float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  float x = floor(vUV.x * uRes.x / 2.0);
  float a = x / 7.0, i = floor(a);
  float wait = 0.3 * mix(hash(i), hash(i + 1.0), smoothstep(0.0, 1.0, a - i)) + 0.03 * hash(x + 0.5);
  float t = max(0.0, uT - wait);
  float drop = floor(t < 0.12 ? 60.0 * t : 7.2 + 520.0 * (t - 0.12));
  float y = vUV.y + drop / uRes.y;
  if (y >= 1.0) discard;
  vec4 c = texture(uTex, vec2(vUV.x, y));
  float gray = dot(c.rgb, vec3(0.3, 0.55, 0.15));
  c.rgb = mix(c.rgb, vec3(gray * 1.15, gray * 0.28, gray * 0.4), uDead * 0.85);
  float rim = (1.0 - y) * uRes.y;
  if (drop > 0.0 && rim < 2.0 + 5.0 * hash(x + 9.0)) c = rim < 1.0 ? vec4(1.0, 0.66, 0.24, 0.6) : rim < 3.0 ? vec4(0.72, 0.29, 0.06, 0.8) : vec4(c.rgb * 0.35 + vec3(0.2, 0.06, 0.01), 1.0);
  o = c;
}`;
/** So lange dauert es (s) */
export const MELT_TIME = 1;

// ---------------------------------------------------------------- Bewegungsunschärfe
// Ohne Helm: verwischt die Welt (vor Waffen und HUD) entlang der Bewegung – wie der Visier-Shader,
// mit denselben neun Proben: gleich weit beim Drehen, Seitwärtslaufen und Fallen, zum Rand hin
// wachsend beim Vorwärtslaufen. Der Alphakanal (wie stark etwas leuchtet) verwischt mit.
export const MOTION_FS = `${HEAD}
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec3 uMove;
out vec4 o;
const float ALONG[9] = float[9](0.0, -0.5, 0.5, -0.125, 0.375, -0.25, 0.25, -0.375, 0.125);
void main(){
  vec2 p = gl_FragCoord.xy;
  vec2 mv = uMove.xy + (p - uRes * 0.5) * uMove.z;
  vec4 s = vec4(0.0);
  for (int i = 0; i < 9; i++) s += texture(uTex, (p + mv * ALONG[i]) / uRes);
  o = s / 9.0;
}`;
