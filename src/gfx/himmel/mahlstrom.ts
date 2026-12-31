// Der Himmel über dem Mahlstrom, von hinten nach vorn: Verlauf, Sterne, Polarlicht, im Norden der Wirbel mit dem Mond im Auge, darunter ringsum
// zwei Reihen haushoher Wellen, durch deren Kämme das Licht scheint, auf der vorderen reiten die Wracks; davor die ertrunkene Stadt und der
// Meeresgrund. Läutet eine Glocke (uBlitz: Stärke, laufende Nummer), läuft ein Ring aus Licht vom Mond aus über alles. Im Blutmond schiebt sich
// ein Schatten vor ihn, bis nur noch der Kranz brennt.
// Was wo im Bild liegt, steht in art/himmel/mahlstrom/index.ts.
import { AUSSEN, FLACH, INNEN, MOND, MOND_Y, WINDUNG, WRACK_H, WRACK_W, WRACKS } from '../../art/himmel/mahlstrom/masse';
import { MOND_R } from '../../art/himmel/mahlstrom/mond';
import { f, KOPF, ORT, VORHANG } from './kopf';

export const MAHLSTROM_FS = `${KOPF}
uniform vec2 uBlitz; // Glockenschlag: wie hell der Himmel davon ist (0..1), der wievielte es ist

${VORHANG}
// Kamm der Wellen, Reihe 0 vorn, 1 hinten: spitz, wo sie sich auftürmen. Unter dem Mond bleiben sie niedrig
float kamm(float x, float nr){
  float u = x / float(W), t = uTime * (1.0 - 0.45 * nr);
  float a = ring(u * 11.0 + t * 0.012, 11.0, 81.0 + nr), b = ring(u * 29.0 - t * 0.031, 29.0, 83.0 + nr), c = ring(u * 110.0 + t * 0.13, 110.0, 85.0 + nr);
  float spitz = 1.0 - abs(2.0 * a - 1.0);
  float nord = 0.5 + 0.5 * cos((x - ${f(1152)}) * 6.2831853 / float(W));
  return (mix(43.0, 62.0, nr) + 25.0 * spitz * spitz + 9.0 * (b - 0.5) + 2.6 * (c - 0.5)) * (1.0 - 0.3 * nord * nord * nord);
}

void main(){
${ORT}
  vec3 meer = uSky[1], licht = uSky[2];
  float schlag = uBlitz.x;
  if (bau > 127) {
    // ---- der Grund vor uns: schwarz, nur auf den Kanten Licht
    float ton = float(bau - 128) / 127.0;
    vec3 c = uSky[7] * (0.55 + 0.5 * ton) + (uSky[6] * 0.5 + meer * 0.35) * max(0.0, ton - 0.45) * 0.42;
    o = vec4(c * dimm, 0.0);
    return;
  }

  float dv = fy - ${f(MOND_Y)};
  float fern = length(vec2(du, dv));
  float glow = 0.0;
  // der Schall läuft als Ring vom Mond her über den Himmel
  float schall = schlag > 0.004 ? schlag * exp(-pow((fern - 30.0 - (1.0 - schlag) * 420.0) / 26.0, 2.0)) : 0.0;

  // ---- Verlauf: über den Wellen glimmt es am stärksten
  float g = pow(1.0 - clamp((fy - 34.0) / 112.0, 0.0, 1.0), 2.0);
  g = floor(g * 26.0 + naht) / 26.0;
  vec3 c = mix(uSky[0], meer * 1.35, g);

  // ---- der Wirbel: flach wie ein Teller, zur Spirale gewunden; innen dreht er schneller
  float r = length(vec2(du, dv * ${FLACH}));
  float q = log(max(r, 1.0) / ${f(INNEN)}) / ${Math.log(AUSSEN / INNEN).toFixed(4)};
  float arm = 0.0, hang = 0.0;
  if (q < 1.0) {
    float w = atan(dv * ${FLACH}, du) / 6.2831853;
    float s = w + ${WINDUNG} * log(max(r, ${f(INNEN)}) / ${f(INNEN)});
    float qq = clamp(q, 0.0, 1.0) * float(H - 1);
    int zug = int(floor((s + uTime * 0.0042) * float(W)));
    int zug2 = int(floor((s * 1.0 + 0.37 + uTime * 0.0085) * float(W)));
    float a = bild(rund(zug), int(qq) + H).r, b = bild(rund(zug2), int(qq) + H).r;
    arm = max(a, b * 0.62 * smoothstep(0.75, 0.1, q));
    // die Seite zum Auge hin ist hell
    float dort = bild(rund(zug - int(floor(9.0 + 14.0 * (1.0 - q)))), max(int(qq) - 5, 0) + H).r;
    hang = clamp((a - dort) * 1.9 + 0.32, 0.0, 1.0);
    arm *= smoothstep(${f(INNEN - 5)}, ${f(INNEN + 12)}, r);
  }

  if (fern < ${f(MOND_R)}) {
    // ---- der Mond
    ivec2 m = clamp(ivec2(int(floor(du)) + ${MOND / 2}, int(floor(dv)) + ${MOND / 2}), ivec2(0), ivec2(${MOND - 1}));
    float t = bild(m.x, m.y + 2 * H).r;
    t = floor(t * 11.0 + naht) / 11.0;
    c = t < 0.42 ? mix(uSky[5] * 0.12 + uSky[6] * 0.08, uSky[5] * 0.8, t / 0.42) : mix(uSky[5] * 0.8, uSky[4] * 0.9, (t - 0.42) / 0.58);
    glow = 0.05 * t * t;
    // der Schatten im Blutmond, von rechts herein; am Rand bleibt eine Sichel, dann nur der Kranz
    if (uBlut > 0.01) {
      float d = length(vec2(du - (1.0 - uBlut) * 66.0, dv - (1.0 - uBlut) * 22.0));
      float k = floor(smoothstep(${f(MOND_R + 0.6)}, ${f(MOND_R - 2.6)}, d) * 5.0 + naht) / 5.0;
      c = mix(c, uSky[0] * 0.5 + uSky[4] * 0.05 * (1.0 - fern / ${f(MOND_R)}), k * 0.97);
      glow *= 1.0 - k;
    }
  } else {
    // ---- Sternenband und Sterne
    float band = floor(bild(x, yy + H).b * 6.0 + naht) / 6.0;
    c += (uSky[6] * 0.16 + meer * 0.1) * band;
    if (P.r > 0.0) {
      float funkeln = 0.72 + 0.28 * sin(uTime * (1.1 + 2.3 * P.g) + P.g * 900.0);
      vec3 farbe = P.g < 0.62 ? vec3(0.78, 0.9, 1.0) : P.g < 0.85 ? vec3(0.9, 0.78, 1.0) : vec3(1.0, 0.92, 0.74);
      c += farbe * P.r * funkeln * uSky[4] * 1.2 * smoothstep(26.0, 44.0, fern);
    }
    // ---- Polarlicht, fern vom Wirbel
    float weit = smoothstep(190.0, 330.0, abs(du));
    if (weit > 0.0) {
      float u = (float(x) + 0.5) / float(W);
      vec2 a = vorhang(u, fy - 14.0, 0.0), b = vorhang(u, fy - 14.0, 1.0);
      float au = (a.x + b.x) * weit;
      float h = (a.x * a.y + b.x * b.y) / max(a.x + b.x, 0.001);
      au = floor(min(au, 1.4) * 14.0 + naht) / 14.0;
      c += mix(licht, uSky[3], clamp((h - 4.0) / 34.0 + uRage * 0.5, 0.0, 1.0)) * au * 0.44;
      glow = au * 0.1;
    }
    // ---- Hof des Mondes und, im Blutmond, der Kranz
    float hof = max(0.0, 1.0 - (fern - ${f(MOND_R - 1)}) / 52.0);
    hof = floor(hof * hof * 11.0 + naht) / 11.0;
    c += uSky[6] * hof * 0.72;
    if (uBlut > 0.6) {
      float strahl = 0.45 + 0.55 * ring((atan(dv, du) / 6.2831853 + 0.5) * 48.0 + uTime * 0.12, 48.0, 95.0);
      float kranz = exp(-(fern - ${f(MOND_R)}) / (2.0 + 13.0 * strahl)) * smoothstep(0.6, 1.0, uBlut);
      kranz = floor(kranz * 8.0 + naht) / 8.0;
      c += uSky[4] * kranz * 0.95;
      glow = max(glow, 0.4 * kranz);
    }
  }
  if (arm > 0.03) {
    // die Arme: nah am Mond bleich, dann türkis, außen violett; zwischen den Fäden bleibt es schwarz
    float nah = exp(-max(r - ${f(INNEN)}, 0.0) / 62.0);
    float k = floor(arm * 7.0 + naht) / 7.0, h = floor(hang * 6.0 + naht) / 6.0;
    vec3 farbe = mix(mix(uSky[3], licht, smoothstep(1.0, 0.35, q)), uSky[4], 0.62 * nah);
    vec3 tuch = mix(uSky[7] * 1.4 + meer * 0.12, meer * 0.4 + uSky[6] * 0.35, 0.3 + 0.5 * nah);
    tuch += farbe * h * (0.1 + 0.62 * nah + 0.16 * (1.0 - q));
    float deckt = k * (0.95 - 0.35 * smoothstep(0.55, 1.0, q)) * (fern < ${f(MOND_R)} ? 0.5 : 1.0);
    c = mix(c, tuch, deckt);
    glow = max(glow * (1.0 - 0.7 * deckt), 0.13 * h * nah * k);
  }
  // Bänke in der Ferne
  float bank = floor(bild(rund(x + int(floor(uTime * 0.6))), yy + H).a * 4.0 + naht) / 4.0 * smoothstep(120.0, 230.0, abs(du));
  if (bank > 0.02) {
    c = mix(c, mix(uSky[7] * 1.4, meer * 0.5, 0.25 + 0.4 * exp(-fy / 40.0)), bank * 0.6);
    glow *= 1.0 - 0.6 * bank;
  }
  c += mix(licht, uSky[4], 0.4) * floor(schall * 8.0 + naht) / 8.0 * 0.34;

  // ---- die Wellen: hinten im Dunst, vorn fast schwarz. Der Kamm ist dünn, dort scheint der Himmel hindurch
  float mondnah = exp(-abs(du) / 230.0);
  float vorne = 0.0;
  for (int k = 1; k >= 0; k--) {
    float nr = float(k);
    float t = kamm(float(x), nr) - fy;
    if (k == 0) vorne = t;
    if (t < 0.0) {
      // Gischt weht vom Kamm
      float weht = step(0.955, hash(float(rund(x + int(uTime * (9.0 + 8.0 * (1.0 - nr))))), floor(-t * 0.7 - uTime * 1.6) + 93.0 + nr)) * exp(t / 4.5);
      c = mix(c, mix(licht, uSky[4], 0.6) * (0.35 + 0.4 * mondnah), weht);
      continue;
    }
    float s = bild(rund(x + int(floor(uTime * (4.0 - 2.4 * nr)))), clamp(int(t * 1.6) + int(uTime * 1.2) % 60, 0, H - 1) + H).g;
    float duenn = exp(-t / (7.0 + 5.0 * s));
    vec3 leib = mix(uSky[7] * 0.9 + uSky[0] * 0.5, meer * 0.3 + uSky[0], 0.25 + 0.5 * nr);
    leib += (meer * 0.5 + licht * 0.05) * floor(s * 5.0 + naht) / 5.0 * (0.22 + 0.4 * duenn);
    leib += mix(meer * 1.6 + licht * 0.2, uSky[6] + licht * 0.24, mondnah) * floor(duenn * 7.0 + naht) / 7.0 * (0.4 + 0.5 * mondnah + 0.7 * schlag) * (1.0 - 0.3 * nr);
    float schaum = step(t, 1.0 + 1.8 * ring(float(x) * 0.31 + uTime * 0.9, 999.0, 91.0 + nr)) * (0.45 + 0.55 * ring(float(x) * 0.09 - uTime * 0.3, 999.0, 92.0));
    leib = mix(leib, mix(licht, uSky[4], 0.55) * (0.42 + 0.5 * mondnah), schaum * (1.0 - 0.35 * nr));
    // nach unten verliert sie sich im Dunst
    leib = mix(leib, meer * 0.42, 0.5 * exp(-max(fy - 20.0, 0.0) / 16.0));
    c = leib;
    glow = 0.06 * schaum + 0.05 * duenn * mondnah;
    if (k == 0) break;
    // ---- die Wracks: zwischen den Reihen, sie steigen und fallen mit der Welle
  }
  if (vorne < 6.0) {
    for (int k = 0; k < 5; k++) {
      float ort = (float(k) + 0.32 * hash(float(k), 97.0)) * ${f(1536 / 5)} + 60.0 + uTime * 1.1;
      float d = float(x) - floor(mod(ort, float(W)));
      d -= float(W) * floor(d / float(W) + 0.5);
      if (abs(d) >= ${f(WRACK_W / 2)} || abs(du) < 235.0) continue;
      float hoch = floor(kamm(mod(floor(ort), float(W)), 0.0) - 40.0 + 2.0 * sin(uTime * 0.5 + float(k) * 2.0));
      int zx = int(d) + ${WRACK_W / 2}, zy = y - int(hoch);
      if (zy < 0 || zy >= ${WRACK_H}) continue;
      vec4 b = bild(${MOND} + (k % ${WRACKS}) * ${WRACK_W} + zx, 2 * H + zy);
      if (b.a < 0.5) continue;
      c = uSky[7] * (0.8 + 0.6 * b.r) + (uSky[6] * 0.5 + meer * 0.5) * max(0.0, b.r - 0.45) * 0.7;
      glow = 0.0;
      if (b.g > 0.0) {
        c = mix(c, uSky[4] * vec3(1.1, 0.78, 0.36), b.g * (0.7 + 0.3 * step(0.3, hash(floor(uTime * 6.0), float(k)))));
        glow = 0.3 * b.g;
      }
    }
  }

  if (bau > 0) {
    // ---- die ertrunkene Stadt im Dunst
    float ton = float(bau - 1) / 126.0;
    float dunst = exp(-max(fy - 20.0, 0.0) / 26.0);
    c = mix(uSky[7] * 1.25, meer * 0.62, 0.1 + 0.62 * dunst) * (0.72 + 0.6 * min(ton, 0.45));
    c += (uSky[6] * (0.3 + 0.5 * mondnah) + licht * 0.03 + meer * 0.2) * max(0.0, ton - 0.42) * (1.0 - 0.6 * dunst);
    glow = 0.0;
    if (P.a > 0.0) {
      float an = P.a * (0.7 + 0.3 * step(0.3, hash(floor(uTime * 5.0), float(x / 4))));
      c = mix(c, licht * 0.28 + uSky[4] * vec3(0.95, 0.85, 0.5), an * 0.85);
      glow = 0.12 * an;
    }
  }
  o = vec4(c * dimm, unten ? glow * 0.7 : glow);
}`;
