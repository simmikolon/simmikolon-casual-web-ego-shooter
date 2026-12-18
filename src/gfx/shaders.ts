// Alle GLSL-Shader (WebGL2 / GLSL ES 3.00).
export const MAX_LIGHTS = 64;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

const BAYER = `
const float BAYER[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float bayer(ivec2 p){ return (BAYER[(p.x & 3) + (p.y & 3) * 4] + 0.5) / 16.0; }
`;

// Taschenlampe und Nebelschwaden – gemeinsam für Level und Sprites.
// Die Lampe ist ein Lichtkegel vom Betrachter aus. Weil sie am Auge sitzt, braucht sie keine Schatten:
// was sie nicht erreicht, sieht man auch nicht.
// Der Nebel steht je Zelle in einer kleinen Textur und wird vom Auge zum Punkt abgeschritten – so liegt
// er als Bank in der Ferne, füllt nur die Gänge, in denen er steht, und der Lampenkegel zeichnet sich in ihm ab.
export const MIST_STEPS = 10;
const MIST = `
#define MIST_STEPS ${MIST_STEPS}
uniform vec4 uSpotPos; // xyz = Ort der Lampe, w = Reichweite (0 = aus)
uniform vec4 uSpotDir; // xyz = Richtung, w = Kosinus des äußeren Kegels
uniform vec4 uSpotCol; // rgb = Farbe, w = Kosinus des inneren Kegels
uniform sampler2D uMist; // je Zelle: R = Dichte, G = Mischung der beiden Farben, B = Höhe der Schwaden, A = ihr Eigenlicht
uniform vec2 uMistMap; // Größe der Karte in Zellen
uniform vec4 uMistA; // rgb = Farbe, a = Stärke (0 = hier gibt es keinen Nebel)
uniform vec4 uMistB; // rgb = zweite Farbe, a = Zeit (die Schwaden treiben)

// Licht der Lampe an einem Punkt, ohne Einfallswinkel
float spotAt(vec3 q){
  vec3 d = q - uSpotPos.xyz;
  float d2 = dot(d, d);
  float att = max(0.0, 1.0 - d2 / (uSpotPos.w * uSpotPos.w));
  float ca = dot(d * inversesqrt(d2 + 0.0001), uSpotDir.xyz);
  // heller Kern, darum ein weicher Hof – und ein schwacher Streuschein, damit der Rand des Blickfelds nicht absäuft
  float cone = smoothstep(uSpotDir.w, uSpotCol.w, ca);
  float spill = smoothstep(uSpotDir.w - 0.22, uSpotDir.w, ca);
  float core = smoothstep(uSpotCol.w, 1.0, ca);
  return att * att * (cone * (0.72 + 0.5 * core) + spill * 0.1);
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
      if (uSpotPos.w > 0.0) col += uSpotCol.rgb * spotAt(q) * 0.5;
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
uniform vec2 uRes;
uniform float uYaw;
uniform float uTanX;
uniform float uTime;
uniform float uRage;
// Farben der Arena: 0 Zenit, 1 Horizont, 2/3 Polarlicht, 4/5 Mond, 6 Hof, 7 Silhouette
uniform vec3 uSky[8];
// Gewitter: x = Wolkendecke (0 = klarer Himmel), y = Wetterleuchten, z = dessen Richtung,
// w = Höhe des Auges über der See (0 = keine See hinter den Mauern)
uniform vec4 uStorm;
uniform vec2 uCamXZ;
// > 0: Gebirge statt Türmen am Horizont
uniform float uPeaks;
// > 0: Höllenhimmel – Vulkane, schwarze Sonne, Funkenflug, Feuermeer; über 1 hinaus: so sehr
// tobt der Funkensturm (die Vulkane speien, die Funken fliegen dichter)
uniform float uHell;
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
  vec2 fc = gl_FragCoord.xy;
  float nx = (fc.x / uRes.x) * 2.0 - 1.0;
  float ang = uYaw + atan(nx * uTanX);
  float su = floor(mod(ang / 6.2831853, 1.0) * 1024.0);
  float sv = floor((fc.y - uRes.y * 0.5) * 0.55);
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
  float cover = uStorm.x;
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

  // Gewitterhimmel: eine Wolkendecke zieht über die Arena, in ihr zuckt das Wetterleuchten
  float lit = 0.0;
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
    // Wetterleuchten: von innen erhellt, am hellsten in seiner Richtung; dünne Stellen strahlen,
    // dicke stehen als Schattenriss davor
    if (uStorm.y > 0.0) {
      float da = abs(mod(a - uStorm.z + 3.14159265, 6.2831853) - 3.14159265);
      float fl = uStorm.y * (0.16 + 0.84 * exp(-da * da * 1.5)) * (0.25 + 0.75 * n) * (1.0 - 0.72 * dens) * (0.35 + 0.65 * exp(-max(sv, 0.0) / 46.0));
      // fein gestuft: ein schwaches Leuchten soll den Himmel nicht mit einem Raster überziehen
      fl = floor(min(max(fl - 0.03, 0.0), 1.6) * 12.0 + dth * 0.7 + 0.15) / 12.0;
      c += uSky[3] * fl;
      lit = fl;
      glow = max(glow, fl * 0.3);
    }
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
  if (uStorm.w > 0.0) {
    // die Feste steht an der Klippe: nach Norden liegt die See, dort gibt es keine Türme
    float land = smoothstep(150.0, 230.0, abs(du));
    hh *= land;
    spire *= land;
    if (sv < 0.0) {
      // die See: eine Ebene unter dem Betrachter, Wellenkämme rollen auf die Klippe zu
      float dist = uStorm.w * 114.0 / (0.5 - sv);
      vec2 sp = vec2(cos(a), sin(a)) * dist + uCamXZ;
      float swell = vn(sp * 0.07 + vec2(0.0, uTime * 0.21));
      if (uHell > 0.0) {
        // das Feuermeer: schwarze Schollen treiben auf der Glut, in den Rissen dazwischen leuchtet sie
        float crust = vn(sp * 0.085 + vec2(uTime * 0.05, uTime * 0.03)) * 0.62 + vn(sp * 0.26 - vec2(uTime * 0.04, 0.0)) * 0.38;
        float heat = smoothstep(0.44, 0.6, crust);
        heat = floor(heat * 4.0 + dth) / 4.0;
        float near = exp(-dist / 210.0);
        vec3 fire = mix(uSky[1] * 0.85, uSky[3] * 1.1, heat * (0.55 + 0.45 * swell));
        c = mix(uSky[1] * 0.8, mix(uSky[7] * 1.5, fire, 0.2 + 0.8 * heat), near) + uSky[3] * uStorm.y * 0.12;
        glow = heat * near * 0.28;
      } else {
        float w = fract(sp.y * 0.16 + swell * 2.2 + uTime * 0.3);
        float crest = step(w, 0.13) * step(0.42, vn(sp * vec2(0.5, 0.11) + vec2(uTime * 0.2, 3.0)));
        float near = exp(-dist / 150.0);
        float da = abs(mod(a - uStorm.z + 3.14159265, 6.2831853) - 3.14159265);
        float fl = uStorm.y * (0.2 + 0.8 * exp(-da * da * 1.5));
        vec3 sea = mix(uSky[1] * 0.7, uSky[7] + uSky[1] * (0.16 + 0.2 * swell), near);
        sea += (uSky[1] * 0.9 + uSky[4] * 0.35 * exp(-du * du / 2600.0)) * crest * near;
        sea += uSky[3] * fl * (0.1 + 0.5 * crest * near + 0.2 * swell);
        c = sea;
        glow = crest * near * fl * 0.25;
      }
      hh = spire = -99.0;
    }
  }
  if (uPeaks > 0.0) {
    // Polargebirge: zackige Grate rings um den Horizont. Oben liegt Schnee im Mondlicht, die
    // Flanken stehen im Schatten, durchzogen von Rinnen voll Firn.
    float m = 5.0 + 9.0 * (1.0 - abs(sin(a * 3.0 + 1.0))) + 6.0 * (1.0 - abs(sin(a * 8.0 + 2.3))) + 3.0 * (1.0 - abs(sin(a * 19.0 + 0.7))) + 1.5 * hash(vec2(floor(su / 2.0), 7.0));
    if (sv < m) {
      float d = m - sv;
      float cap = step(d, 1.5 + 0.22 * m * hash(vec2(floor(su / 3.0), 11.0)));
      float gully = step(0.82, hash(vec2(floor(su / 2.0), floor((sv + su * 0.5) / 3.0))));
      c = uSky[7] * (cap > 0.5 ? 1.0 : gully > 0.5 ? 0.5 : 0.24) * (1.0 + lit * 1.5);
      // am Fuß verschwimmt es im Dunst
      c = mix(c, uSky[1] * 0.6, clamp(1.0 - sv / 5.0, 0.0, 1.0) * 0.7);
      glow = 0.0;
    }
  } else if (sv < max(hh, spire)) {
    c = uSky[7] * (1.0 + lit * 1.5);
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
uniform mat4 uViewProj;
uniform vec2 uFlood; // x = Textur-Layer der Flut, y = ihr Pegel
out vec3 vWorld;
out vec2 vUV;
flat out float vLayer;
flat out vec3 vNormal;
out float vSky;
flat out float vFoot;
void main(){
  vec3 pos = aPos;
  vUV = aUV;
  vLayer = aLayer;
  vNormal = aNormal;
  vSky = aSky;
  vFoot = aFoot;
  if (abs(aLayer - uFlood.x) < 0.5) {
    // die Flut liegt als Fläche auf jedem tiefen Boden und steigt mit dem Pegel; wo sie den
    // Boden nicht erreicht, fällt das Dreieck in sich zusammen
    vFoot = aPos.y;
    if (uFlood.y <= max(aPos.y, 0.0) + 0.012) {
      vWorld = aPos;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    pos.y = uFlood.y;
  }
  vWorld = pos;
  gl_Position = uViewProj * vec4(pos, 1.0);
}`;

export const LEVEL_FS = `${HEAD}
precision highp sampler2DArray;
#define MAX_LIGHTS ${MAX_LIGHTS}
in vec3 vWorld;
in vec2 vUV;
flat in float vLayer;
flat in vec3 vNormal;
in float vSky;
flat in float vFoot;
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
uniform vec2 uFlow; // Textur-Layer, die fließen: x = Glut (Boden), y = Glutfall (Wand)
uniform vec2 uWater; // ... x = Wasser (Boden), y = Wasserfall (Wand)
uniform vec2 uFlood; // x = Textur-Layer der Flut, y = ihr Pegel
out vec4 o;
${BAYER}
${MIST}
void main(){
  // Glut wandert in ganzen Texeln (Pixel-Look): der Fall stürzt, die Fläche kriecht
  vec2 uv = vUV;
  bool fall = abs(vLayer - uFlow.y) < 0.5;
  bool lava = abs(vLayer - uFlow.x) < 0.5;
  bool wfall = abs(vLayer - uWater.y) < 0.5;
  bool water = abs(vLayer - uWater.x) < 0.5;
  bool flood = abs(vLayer - uFlood.x) < 0.5;
  if (fall) uv.y -= floor(uTime * 30.0) / 32.0;
  else if (lava) uv += vec2(floor(uTime * 2.0), floor(uTime * 1.25)) / 32.0;
  // Wasser fließt nach Süden – vom Fall durch den Kanal zum Abfluss; die Flut wogt quer dazu
  else if (wfall) uv.y -= floor(uTime * 42.0) / 32.0;
  else if (water) uv -= vec2(floor(sin(uTime * 0.7) * 1.5 + 0.5), floor(uTime * 7.0)) / 32.0;
  else if (flood) uv += vec2(floor(uTime * 5.0), floor(sin(uTime * 1.3) * 2.0 + 0.5)) / 32.0;
  vec4 tex = texture(uTiles, vec3(uv, vLayer));
  vec3 n = vNormal;
  // Beleuchtung pro Textur-Texel statt pro Bildschirmpixel -> klobiger Pixel-Look
  vec3 tp = floor((vWorld - n * (0.5 / 32.0)) * 32.0);
  vec3 p = (tp + 0.5) / 32.0;
  ivec2 dc = abs(n.y) > 0.5 ? ivec2(tp.xz) : ivec2(int(tp.x + tp.z), int(tp.y));
  float dth = bayer(dc);
  float fog = exp(-distance(p, uCamPos) * uFogDensity);
  // die Flut ist am Saum durchbrochen: sie kriecht gerastert über den Boden, bevor sie ihn bedeckt
  if (flood && (uFlood.y - vFoot) * 9.0 < dth + 0.1) discard;
  // Nebelschwaden zwischen Auge und Fläche (gerastert wie alles andere)
  vec4 mi = uMistA.a > 0.0 ? mistTo(uCamPos, p, bayer(ivec2(gl_FragCoord.xy))) : vec4(0.0, 0.0, 0.0, 1.0);

  if (tex.a < 0.75) {
    float pulse = 0.82 + 0.18 * sin(uTime * 2.4 + p.x * 0.9 + p.z * 1.3);
    // große Glutflächen speisen den Bloom schwächer, sonst überstrahlen sie das ganze Bild;
    // Gischt und Glanzlichter des Wassers leuchten nur schwach nach
    float bloom = (fall || lava) ? 0.32 : ((water || wfall) ? 0.12 : (flood ? 0.4 : 0.85));
    // was selbst leuchtet, schimmert auch durch dichten Nebel
    float thru = max(mi.a, 0.3);
    o = vec4(mix(uFogColor, tex.rgb * pulse, max(fog, 0.4)) * thru + mi.rgb, bloom * thru);
    return;
  }

  vec3 light = uAmbient * (0.5 + 0.5 * vSky) + uMoonCol * max(vSky, 0.0) * max(dot(n, uMoonDir), 0.0);
  // Glutschein: aus der Lichtkarte, von unten – Wände sind am Fuß am hellsten, Decken bekommen wenig ab
  vec2 gl = texture(uOcc, (p.xz + n.xz * 0.5) / uMapSize).gb;
  if (gl.x + gl.y > 0.004) {
    float up = n.y > 0.5 ? 1.0 : (n.y < -0.5 ? 0.3 : 1.0 - clamp((p.y - vFoot) / 2.6, 0.0, 0.72));
    float flick = 0.86 + 0.14 * sin(uTime * 1.9 + p.x * 0.8 + p.z * 1.1);
    // Wasser wirft wandernde Lichtflecken statt zu flackern
    float wave = 0.78 + 0.22 * sin(uTime * 1.3 + p.x * 1.9 - p.z * 1.3 + sin(uTime * 0.7 + p.z * 2.3) * 1.4);
    light += (uGlowCol * gl.x * flick + uGlowCol2 * gl.y * wave) * up;
  }
  for (int i = 0; i < uNumLights; i++) {
    vec3 d = uLightPos[i].xyz - p;
    float r = uLightPos[i].w;
    float d2 = dot(d, d);
    float att = max(0.0, 1.0 - d2 / (r * r));
    att *= att;
    float ndl = max(dot(n, d * inversesqrt(d2 + 0.0001)), 0.0);
    light += uLightCol[i] * att * (0.2 + 0.8 * ndl);
  }
  // Taschenlampe: Flächen, die ihr zugewandt sind, strahlen auf; der Boden bekommt Streiflicht
  if (uSpotPos.w > 0.0) {
    vec3 d = uSpotPos.xyz - p;
    float d2 = dot(d, d);
    float ndl = max(dot(n, d * inversesqrt(d2 + 0.0001)), 0.0);
    // dicht vor der Lampe blendet sie nicht
    light += uSpotCol.rgb * spotAt(p) * (0.3 + 0.7 * ndl) * min(1.0, 0.4 + d2 * 0.2);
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

  vec3 c = tex.rgb * light;
  c = mix(uFogColor, c, fog);
  o = vec4(c * mi.a + mi.rgb, 0.0);
}`;

// ---------------------------------------------------------------- Sprites
export const SPRITE_VS = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUV;
layout(location=2) in vec3 aLight;
layout(location=3) in vec3 aTint;
layout(location=4) in vec3 aFx;
uniform mat4 uViewProj;
out vec3 vWorld;
out vec2 vUV;
out vec3 vLight;
out vec3 vTint;
out vec3 vFx;
void main(){
  vWorld = aPos;
  vUV = aUV;
  vLight = aLight;
  vTint = aTint;
  vFx = aFx;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}`;

export const SPRITE_FS = `${HEAD}
in vec3 vWorld;
in vec2 vUV;
in vec3 vLight;
in vec3 vTint;
in vec3 vFx; // x = Deckkraft (Auflösen), y = Weißblitz, z = Leuchten
uniform sampler2D uAtlas;
uniform vec2 uAtlasInv;
uniform vec3 uFogColor;
uniform vec3 uCamPos;
uniform float uFogDensity;
out vec4 o;
${BAYER}
${MIST}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec4 t = texture(uAtlas, vUV * uAtlasInv);
  if (t.a < 0.25) discard;
  if (vFx.x < 0.999 && hash(floor(vUV)) > vFx.x) discard;
  float glow = max(t.a < 0.75 ? 1.0 : 0.0, vFx.z);
  vec3 c = t.rgb * vTint * mix(vLight, vec3(1.0), glow);
  c = mix(c, vec3(1.0), vFx.y);
  float fog = exp(-distance(vWorld, uCamPos) * uFogDensity);
  c = mix(uFogColor, c, mix(fog, max(fog, 0.45), glow));
  float bloom = max(glow * 0.9, vFx.y * 0.3);
  if (uMistA.a > 0.0) {
    // Nebelschwaden: was glüht (Augen, Flammen), schimmert hindurch
    vec4 mi = mistTo(uCamPos, vWorld, bayer(ivec2(gl_FragCoord.xy)));
    float thru = mix(mi.a, max(mi.a, 0.42), glow);
    c = c * thru + mi.rgb;
    bloom *= thru;
  }
  o = vec4(c, bloom);
}`;

// ---------------------------------------------------------------- Effekte
// Farbige Scheiben/Vierecke: Schatten (multiplikativ) und Leuchtspuren (additiv).
export const FX_VS = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUV;
layout(location=2) in vec4 aColor;
layout(location=3) in float aSoft;
uniform mat4 uViewProj;
out vec2 vUV;
out vec4 vColor;
out float vSoft;
void main(){
  vUV = aUV;
  vColor = aColor;
  vSoft = aSoft;
  gl_Position = uViewProj * vec4(aPos, 1.0);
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

// Finale: Röhrenmonitor. Wölbung, Farbsäume, Scanlines, Lochmaske, Vignette.
export const CRT_FS = `${HEAD}
in vec2 vUV;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uSrcRes;
uniform vec2 uOutRes;
uniform vec2 uShake;
uniform float uTime;
uniform float uHurt;
uniform float uRage;
uniform float uDead;
uniform float uCrt;
uniform float uBloomAmt;
uniform float uFlash;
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
  if (uCrt > 0.5) {
    c.x *= 1.0 + pow(abs(c.y) / 4.6, 2.0);
    c.y *= 1.0 + pow(abs(c.x) / 3.6, 2.0);
  }
  vec2 uv = c * 0.5 + 0.5 + uShake / uSrcRes;

  // Farbsäume: wachsen zum Rand, bei Treffern und im Rausch
  float r2 = dot(c, c);
  float ca = (0.0004 + 0.0011 * r2) * (uCrt > 0.5 ? 1.0 : 0.3) + uHurt * 0.0022 + uRage * 0.0009;
  vec2 dir = normalize(c + 1e-5);
  vec3 col;
  col.r = sharp(uv + dir * ca).r;
  col.g = sharp(uv).g;
  col.b = sharp(uv - dir * ca).b;

  vec3 bloom = texture(uBloom, uv).rgb;
  col += bloom * uBloomAmt;
  float luma = dot(col, vec3(0.3, 0.55, 0.15));

  if (uCrt > 0.5) {
    // Scanlines (bei zu kleiner Ausgabe ausblenden, sonst Moiré)
    float scaleY = uOutRes.y / uSrcRes.y;
    float sl = 0.5 + 0.5 * cos(uv.y * uSrcRes.y * 6.2831853);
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
  col *= mix(0.45, 1.0, vig);

  // Treffer: roter Rand; Tod: entsättigt und rot
  float edge = 1.0 - vig;
  col += vec3(0.9, 0.05, 0.12) * uHurt * (0.1 + edge * 1.25);
  col += vec3(0.5, 0.12, 0.6) * uRage * edge * 0.55;
  float gray = dot(col, vec3(0.3, 0.55, 0.15));
  col = mix(col, vec3(gray * 1.15, gray * 0.28, gray * 0.4), uDead * 0.85);
  col += vec3(1.0, 0.95, 0.85) * uFlash;

  // Körnung
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.035;

  // abgerundete Bildröhren-Ecken
  if (uCrt > 0.5) {
    vec2 e = smoothstep(vec2(1.0), vec2(1.0) - vec2(10.0) / uOutRes, abs(c));
    col *= e.x * e.y;
  } else {
    col *= step(abs(c.x), 1.0) * step(abs(c.y), 1.0);
  }
  o = vec4(max(col, 0.0), 1.0);
}`;
