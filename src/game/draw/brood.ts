// Die Brut im Bild: welches Bild ein Monster gerade zeigt, wie es sich reckt, hüpft, flackert und zerfällt, sein
// Schein, seine Zeichen (Mal, Banner, Sterne) und sein Schatten. Auch der Fürst selbst wird hier gezeichnet.
//
// Von außen: Game.draw() ruft beide Funktionen an ihrer Stelle. Was ein Monster wirft oder ruft, zeichnet die Klasse,
// zu der es gehört (toad, flayer, shots, lord in ai/); das Verhalten dazu steht in ai/, die Bilder in art/.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { clamp, lerp } from '../../core/util';
import { LAVA_DEPTH } from '../arena';
import { S_DOWN, S_DYING, S_FADE, S_LEAP, S_RECOVER, S_SPAWN, S_WINDUP, WHITE } from '../common';
import { BILE, BLAZE, GAZE, GOLD, GRAVE, KEEN, MARKS, SULFUR, WINE, WISP } from '../data/enemies';
import { ALB_EYES, ALB_FAINT, ALB_NEAR } from '../ai/alb';
import { DOWN_STIR, DOWN_TIME } from '../ai/foot';
import { AIM_LOCK, GUN_Y, HEAVY_AIM } from '../ai/gang';
import { JOB_SHOT } from '../ai/marauder';
import { ACT_CHOKE, MAW_OPEN, MAW_Y } from '../ai/maw';
import { SHINE } from '../../art/fuerst';
import { arc, calm, figureOf, look, muzzleOf, put } from './bande';
import { standOut } from './kontrast';
import { eyes } from './gerippe';
import { MERCY } from '../mercy';
import { ACT_BLINK, BLINK_TIME } from '../ai/lord';
import { FADE_TIME } from '../ai/wraith';

/** Glöckner: Ton dessen, wer in Raserei ist (ai/ringer.ts) */
const FRENZY_TINT: RGB = [1.1, 0.74, 0.5];
/** Von Raureif überzogen: Ton dessen, was erstarrt ist (brood.slowOf) */
const FROST_TINT: RGB = [0.6, 0.82, 1.15];
/** ... auf der Walstatt ist es Salz, das sie überzieht */
const SALT_TINT: RGB = [1.25, 1.3, 1.12];
/** Der Flügelschlag der Blutschwinge: oben, gestreckt, unten, gestreckt */
/** Laservisier der Schützen im Turm, Mündungsfeuer */
const LASER: RGB = [1, 0.1, 0.08];
const MUZZLE: RGB = [1, 0.74, 0.3];
/** Das Herz über einem, der taumelt (mercy.ts) */
const MERCY_HEART: RGB = [0.04, 0.2, 0.85];
/** Die Glut im Bauch des Blählings */
const EMBER: RGB = [1, 0.5, 0.12];
const tmpL: [number, number, number] = [1, 1, 1];
const tmpTint: [number, number, number] = [1, 1, 1];
const beam: [number, number, number] = [0, 0, 0];

/** Wer ausholt, glüht auf; Langfinger und Klageweib leuchten immer. (Der Fürst: lord.lights.) */
export function broodLights(g: Game, L: LightSet, time: number): void {
  for (const e of g.enemies) {
    if (e.reel) {
      // wer taumelt, taucht auch den Boden um sich in Blau
      const k = g.mercy.glow(e);
      L.add(e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 3.2 + e.def.w, MERCY[0] * 1.6 * k, MERCY[1] * 1.6 * k, MERCY[2] * 1.6 * k);
    } else if (e.type === 'toad' && e.state === S_WINDUP) {
      const k = Math.min(1, e.t / e.def.windup);
      L.add(e.x, e.y + 0.5, e.z, 3, 0.1 * k, 0.8 * k, 0.6 * k);
    } else if (e.type === 'ringer' && (e.state === S_WINDUP || e.state === S_RECOVER)) {
      const k = e.state === S_WINDUP ? Math.min(1, e.t / e.def.windup) * 0.8 : 1.3 * (1 - e.t / e.def.recover);
      L.add(e.x, e.y + 1, e.z, 4.5, k, 0.62 * k, 0.2 * k);
    } else if (e.type === 'thief' && e.state !== S_DYING) {
      const k = 0.5 + 0.15 * Math.sin(time * 12 + e.seed);
      L.add(e.x, e.y + 0.5, e.z, 2.6, k, 0.8 * k, 0.25 * k);
    } else if (e.type === 'basilisk' && e.state === S_WINDUP) {
      // das Grauen: der Blick des Basilisken glüht auf, das Klageweib leuchtet fahl, im Gebein glimmt es
      const k = Math.min(1, e.t / e.def.windup);
      L.add(e.x, e.y + 1, e.z, 3.5, 1.1 * k, 0.2 * k, 0.12 * k);
    } else if (e.type === 'banshee' && e.state !== S_DYING) {
      const k = e.state === S_WINDUP ? 0.35 + 0.6 * Math.min(1, e.t / e.def.windup) : 0.3;
      L.add(e.x, e.y + 0.9, e.z, 2.8, 0.5 * k, 0.62 * k, 0.95 * k);
    } else if (e.type === 'revenant' && e.state === S_DOWN && e.t > DOWN_TIME - DOWN_STIR) {
      const k = (e.t - (DOWN_TIME - DOWN_STIR)) / DOWN_STIR;
      L.add(e.x, e.y + 0.3, e.z, 2.4, 0.3 * k, 0.8 * k, 0.45 * k);
    } else if (e.type === 'revenant' && e.lives === 0 && e.state !== S_DYING && e.state !== S_DOWN) {
      // der Kopf sitzt nicht mehr, wo er hingehört: dort schlägt das Leichenlicht heraus
      // (steht er dicht vor einem, blendet die Lampe des Spielers schon genug)
      const f = (0.3 + 0.05 * Math.sin(time * 13 + e.seed * 5)) * clamp((Math.hypot(e.x - g.x, e.z - g.z) - 0.6) / 2.4, 0.15, 1);
      L.add(e.x, e.y + 1, e.z, 2.2, 0.3 * f, 0.9 * f, 0.5 * f);
    } else if (e.type === 'marauder' && e.state !== S_DYING) {
      // auf dem Rücken leuchtet der Spiritus; brennt die Pfanne, schießt er oder zischt es am Bandelier, wird es hell um ihn
      const hot = e.fuse > 0 ? 1.4 : e.powder > 0 ? 0.8 + 0.3 * Math.sin(time * 60) : e.state === S_WINDUP && e.actN === JOB_SHOT && e.struck ? 0.55 : 0;
      if (hot > 0) L.add(e.x, e.y + 1, e.z, 3.4, hot, 0.62 * hot, 0.22 * hot);
      else L.add(e.x, e.y + 0.8, e.z, 2, 0.12, 0.26, 0.05);
    } else if (e.type === 'rattler' && e.fuse > 0 && e.state === S_RECOVER) {
      // das Maschinengewehr hämmert: mit jedem Schuss ist er kurz zu sehen
      L.add(e.x + Math.cos(e.aim) * 0.5, e.y + 0.75, e.z + Math.sin(e.aim) * 0.5, 3.6, MUZZLE[0] * 0.85, MUZZLE[1] * 0.85, MUZZLE[2] * 0.85);
    } else if (e.type === 'pyro' && e.state !== S_DYING) {
      // sein Pfahl brennt wie eine Fackel; holt er aus, wächst der Feuerball über seinem Kopf
      const k = e.state === S_WINDUP ? Math.min(1, e.t / e.def.windup) : 0;
      const f = 0.34 + 0.05 * Math.sin(time * 17 + e.seed * 5) + 0.7 * k;
      L.add(e.x, e.y + 1.15, e.z, 2.6 + 0.9 * k, f, 0.5 * f, 0.1 * f);
    } else if (e.type === 'bat' && (e.state === S_WINDUP || e.state === S_LEAP)) {
      // die Blutschwinge schreit: ihr Rachen glüht auf – und bleibt im Sturz offen
      const k = (e.state === S_WINDUP ? Math.min(1, e.t / e.def.windup) : 1) * 0.55;
      L.add(e.x, e.y + e.def.fly - 0.5, e.z, 3.2, WINE[0] * k, WINE[1] * k, WINE[2] * k);
    } else if (e.type === 'maw' && (e.state === S_WINDUP || e.state === S_RECOVER) && e.act > 0) {
      // die Brust des Rippenmauls klafft: der Schein schwillt an – und flackert, wenn es sich verschluckt hat
      const k = e.state === S_WINDUP ? Math.min(1, e.t / MAW_OPEN) : e.act === ACT_CHOKE ? 0.5 + 0.3 * Math.sin(time * 23 + e.seed) : Math.max(0, 1 - e.t);
      L.add(e.x, e.y + MAW_Y, e.z, 3.8, SULFUR[0] * k, SULFUR[1] * k * 0.85, SULFUR[2] * k);
    } else if (e.type === 'spitter' && e.state === S_WINDUP) {
      // dem Speier steigt die Galle in den Hals
      const k = Math.min(1, e.t / e.def.windup) * 0.55;
      L.add(e.x, e.y + 0.8, e.z, 2.6, e.def.gore[0] * k, e.def.gore[1] * k, e.def.gore[2] * k);
    } else if (e.type === 'bloater' && e.state === S_WINDUP) {
      // der Blähling wird zum Lampion: gleich platzt er
      const k = Math.min(1, e.t / e.def.windup);
      L.add(e.x, e.y + 0.55, e.z, 2.6 + 1.6 * k, EMBER[0] * k, EMBER[1] * k, EMBER[2] * k);
    } else if (e.def.human && e.fuse > 0 && e.state !== S_DYING) {
      // die Bande im Turm: Mündungsfeuer erhellt den Raum
      const k = e.type === 'heavy' ? 1.5 : e.type === 'merc' ? 1.9 : e.type === 'trooper' ? 0.75 : 1;
      L.add(e.x, e.y + GUN_Y, e.z, 4.2 * k, MUZZLE[0] * k, MUZZLE[1] * k, MUZZLE[2] * k);
    }
  }
}

/** Ein Monster nach dem anderen: Haltung, Ton und Schein, dann das Bild, zuletzt Zeichen und Schatten. */
/** Umgeworfen: so lange fliegt es, und so lange braucht es, um wieder aufzustehen (s) */
const FLY = 0.34,
  RISE = 0.26;
const sprawled = { a: 0, lift: 0, mid: 0, side: 0 };
/**
 * Wie es gerade daliegt: gekippt um a, so hoch in der Luft, gedreht um diese Stelle im Bild (mid = Höhe über den Füßen). Läufer
 * schlagen lang hin, in ganzen Achteln gedreht, damit die Pixel gerade liegen, sobald sie liegen; Flieger wirbelt es einmal um sich selbst.
 */
function sprawl(e: Enemy, rx: number, rz: number): typeof sprawled {
  const o = sprawled;
  const t = e.tossLen - e.toss;
  const way = e.tossX * rx + e.tossZ * rz >= 0 ? 1 : -1;
  const eighth = Math.PI / 8;
  o.side = 0;
  if (e.def.fly > 0) {
    const k = Math.min(1, t / (FLY * 1.8));
    o.a = way * Math.round((1 - (1 - k) * (1 - k)) * 16) * eighth;
    o.lift = Math.sin(k * Math.PI) * 0.2;
    o.mid = o.lift + e.def.h * 0.5;
    return o;
  }
  const k = Math.min(1, t / FLY),
    up = Math.min(1, e.toss / RISE);
  o.a = way * Math.round(Math.min(k * 1.15, up, 1) * 4) * eighth;
  o.lift = Math.sin(k * Math.PI) * 0.42;
  // (gedreht wird um die Leibesmitte; liegt es, sinkt sie bis auf die halbe Breite zum Boden)
  o.lift -= (e.def.h * 0.5 - e.def.w * 0.3) * Math.abs(Math.sin(o.a));
  o.mid = o.lift + e.def.h * 0.5;
  return o;
}

export function drawBrood(g: Game, r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
  const A = g.arena;
  const L = r.lights;
  for (const e of g.enemies) {
    const d = e.def;
    const lord = e.type === 'lord';
    // (wer gezeichnet und gefallen ist, liegt schon da: drawBodies)
    if (d.drawn && e.state === S_DYING) continue;
    let name = e.state === S_WINDUP ? d.attack : d.frames[Math.floor(e.anim * d.animRate) & 1];
    let alpha = 1,
      glow = 0,
      flash = e.flash;
    let tint: RGB = WHITE;
    // Höhe über dem Boden und Verzerrung: der Häscher und die Flaschenteufel im Satz
    let lift = 0,
      sw = 1,
      sh = 1,
      flip = false;
    // (vom Schub umgeworfen: es überschlägt sich, liegt, rappelt sich auf)
    const down = e.toss > 0 && e.state !== S_DYING ? sprawl(e, rx, rz) : null;
    if (down) lift = down.lift;
    else if (e.type === 'leaper' || e.type === 'familiar') lift = arc(e);
    else if (e.type === 'thief') {
      // er schaut dorthin, wohin er rennt
      flip = e.vx * rx + e.vz * rz > 0.3;
      if (e.act === 0 && e.state !== S_DYING) name = d.frames[Math.floor(time * 2.5 + e.seed) & 1];
    }
    if (e.state === S_SPAWN && e.type === 'revenant' && e.lives === 0) {
      // das Gebein fügt sich zusammen (die Bilder: bande.ts)
      const k = Math.min(1, e.t / e.spawnT);
      glow = 0.25 * (1 - k);
      r.add.disc(rx, rz, e.x, e.y + d.h * 0.35, e.z, d.w * (0.9 - k * 0.3), GRAVE[0], GRAVE[1], GRAVE[2], (1 - k) * 0.32);
    } else if (e.state === S_SPAWN && d.human) {
      // ein Mensch tritt nicht aus dem Licht: er steht einfach in der Tür
      alpha = Math.min(1, e.t / e.spawnT);
    } else if (e.state === S_SPAWN && e.type === 'wraith') {
      // der Schemen setzt sich aus Flicken zusammen (die Bilder: bande.ts): nur ein Schein, damit man sieht, wo
      const k = Math.min(1, e.t / e.spawnT);
      alpha = Math.min(1, 3 * k);
      glow = 0.3 * (1 - k);
      r.add.disc(rx, rz, e.x, e.y + d.fly + d.h * 0.6, e.z, d.w * (0.9 - k * 0.4), d.gore[0], d.gore[1], d.gore[2], (1 - k) * 0.34);
    } else if (e.state === S_SPAWN && lord) {
      // der Fürst zieht sich aus dem Boden, oder das Gesicht spuckt ihn wieder aus (die Bilder: bande.ts); beim ersten Mal steht eine Säule aus Glut über ihm
      const k = Math.min(1, e.t / e.spawnT),
        c = SHINE[figureOf(e).turns];
      r.add.disc(rx, rz, e.x, e.y + 0.4 + 0.7 * k, e.z, 1.3 - 0.5 * k, c[0], c[1], c[2], (1 - k) * 0.3);
      if (e.spawnT > 0.8) r.add.beam(e.x, e.y, e.z, e.x, e.y + 9, e.z, cam.x, cam.y, cam.z, 0.5 * (1 - k) + 0.05, c[0], c[1], c[2], (1 - k) * 0.4);
    } else if (e.state === S_SPAWN) {
      alpha = Math.min(1, e.t / e.spawnT);
      glow = 1 - alpha;
      // Lichtsäule beim Erscheinen
      r.add.disc(rx, rz, e.x, e.y + d.fly + d.h * 0.5, e.z, d.w * (1.1 - alpha * 0.6), d.gore[0], d.gore[1], d.gore[2], (1 - alpha) * 0.7);
    } else if (e.state === S_DYING) {
      // zerfällt in Pixel; nah an der Kamera gedämpft, sonst blendet es
      alpha = 1 - e.t / e.dieT;
      flash = 0.75 * alpha;
    } else if (e.state === S_FADE) {
      // der Schemen löst sich auf, bevor er näher wieder erscheint: das zeigen seine Bilder (bande.ts), nur die letzten Flicken verblassen
      alpha = clamp(2.2 - (2.2 * e.t) / FADE_TIME, 0, 1);
      glow = 0.3 * (e.t / FADE_TIME);
    }
    if (e.type === 'thief' && e.state === S_DYING && e.struck) {
      // entwischt: er versinkt im Boden, statt zu zerfallen
      alpha = 1;
      flash = 0;
      sh = Math.max(0.05, 1 - e.t / e.dieT);
      sw = 1 + 0.2 * (e.t / e.dieT);
    }
    if (lord) {
      // in Raserei pocht es rot unter seiner Haut
      const rage = g.lord.rages(e) ? 0.5 + 0.5 * Math.sin(time * 9) : 0;
      tmpTint[1] = 1 - 0.2 * rage;
      tmpTint[2] = 1 - 0.24 * rage;
      tint = tmpTint;
    } else if (e.frenzy > 0 && Math.sin(time * 16 + e.seed) > -0.4) {
      // vom Glockenschlag aufgepeitscht: flackert in Bronze
      tint = FRENZY_TINT;
    } else if (e.mark) tint = MARKS[e.mark].tint;
    if (e.daze > 0 && e.state !== S_DYING) {
      // benommen: schwankt auf der Stelle
      const k = Math.min(1, e.daze * 2);
      sw *= 1 + 0.05 * k * Math.sin(time * 9 + e.seed);
      sh *= 1 - 0.04 * k * Math.sin(time * 9 + e.seed);
    }
    // erstarrt: von Raureif überzogen
    if (e.state !== S_DYING && g.brood.slowOf(e) < 1) tint = g.arena.fanal ? SALT_TINT : FROST_TINT;
    // nie ganz weiß: mit Splitter, Blitz und Entladung blitzen oft viele Monster zugleich,
    // und nah an der Kamera würde es sonst blenden
    const camDist = Math.hypot(e.x - cam.x, e.z - cam.z);
    flash *= clamp(0.22 + 0.07 * camDist, 0.22, 0.5);
    // der Alb: von seinem Leib bleibt nur ein Flirren im Raster, aus der Nähe etwas mehr – Schatten,
    // Mal und Banner verraten ihn trotzdem
    let body = alpha;
    if (e.veil > 0.01) body *= lerp(1, ALB_FAINT + ALB_NEAR * clamp(1 - (camDist - 1.2) / 2.6, 0, 1), e.veil);
    // (eine Blutschwinge, die einem ins Gesicht fährt, verdeckt nicht das ganze Bild)
    if (e.type === 'bat') body *= clamp(0.2 + (camDist - 0.3) / 0.9, 0.2, 1);
    // wer in der Glut steht, versinkt ein Stück darin
    // ... und wer durchs Wasser watet, steht bis zu den Knöcheln darin
    // (der Fürst schwebt nicht mehr: er steht auf Hufen)
    const y = e.y + (lord ? 0 : d.fly) + (lord ? 0 : d.fly > 0 ? Math.sin(e.anim * 3 + e.seed) * 0.06 : -e.sink * (A.hasLava && !A.hasHeights ? LAVA_DEPTH + 0.1 : 0.1));
    // (die Taschenlampe fällt im Shader auf ihn, Pixel für Pixel: unten, world.lamp)
    L.sample(e.x, y + d.h * 0.5, e.z, tmpL, 0.2, false);
    if (L.spots > 0) {
      // (was sie im Mittel beiträgt, zählt nur für den Kontrast: standOut)
      L.sample(e.x, y + d.h * 0.5, e.z, beam, 0.2);
      for (let i = 0; i < 3; i++) beam[i] = Math.max(0, beam[i] - tmpL[i]);
    } else beam.fill(0);
    if (e.burn > 0 && e.state !== S_DYING) {
      // brennende Monster glühen flackernd
      const f = Math.min(1, e.burn * 2) * (0.7 + 0.3 * Math.sin(time * 31 + e.seed * 7));
      tmpL[0] += 0.75 * f;
      tmpL[1] += 0.28 * f;
      tmpL[2] += 0.03 * f;
    }
    if (e.type === 'wraith') {
      // der Schemen leuchtet fahl aus sich heraus; nimmt er die Maske ab, noch mehr, und zwar gleich: das ist die Warnung
      // (steht er dicht vor einem, blendet die Lampe des Spielers schon genug)
      const far = clamp((camDist - 0.9) / 2.4, 0, 1),
        k = e.state === S_WINDUP ? Math.min(1, (2.2 * e.t) / d.windup) : 0,
        dim = lerp(0.6, 1, far);
      for (let i = 0; i < 3; i++) tmpL[i] *= dim;
      tmpL[0] += (0.2 + 0.12 * k) * far;
      tmpL[1] += (0.22 + 0.18 * k) * far;
      tmpL[2] += (0.3 + 0.34 * k) * far;
    } else if (lord) {
      // ein Riese in schwarzem Fell: seine Glut hebt ihn ab, von weitem mehr; holt er aus, schwillt sie an, und zwar gleich – das ist die Warnung
      // (nah dran nicht: da liefen Krone, Zähne und Schädel im Schein der Lampe ins Weiße)
      const far = clamp((camDist - 1.2) / 3, 0, 1),
        k = e.state === S_WINDUP ? Math.min(1, (2.2 * e.t) / d.windup) : 0,
        c = SHINE[figureOf(e).turns];
      const w = 0.4 + 0.6 * far + 0.5 * clamp((camDist - 4) / 5, 0, 1),
        dim = lerp(0.78, 1, far);
      for (let i = 0; i < 3; i++) tmpL[i] = tmpL[i] * dim + (0.13 + (0.06 + 0.12 * k) * c[i]) * w;
    } else if (e.type === 'thief' && e.state !== S_DYING) {
      r.add.disc(rx, rz, e.x, y + d.h * 0.55, e.z, 0.42, GOLD[0], GOLD[1], GOLD[2], 0.16 + 0.07 * Math.sin(time * 12 + e.seed));
    } else if (e.type === 'leaper' && e.state !== S_DYING) {
      // aschfahl wie er ist, sieht man ihn auch im Dunkeln schleichen
      tmpL[0] += 0.07;
      tmpL[1] += 0.06;
      tmpL[2] += 0.09;
    } else if (e.type === 'imp' && e.state !== S_DYING) {
      // lehmbraun auf dunklem Pflaster: ein Hauch Licht, damit man das Rudel kommen sieht
      tmpL[0] += 0.13;
      tmpL[1] += 0.12;
      tmpL[2] += 0.07;
    } else if (e.type === 'revenant' && e.state === S_DOWN && e.t > DOWN_TIME - DOWN_STIR) {
      // es zuckt im Gebein: gleich steht er wieder
      const k = (e.t - (DOWN_TIME - DOWN_STIR)) / DOWN_STIR;
      r.add.disc(rx, rz, e.x, y + 0.22, e.z, 0.42 + 0.33 * k, GRAVE[0], GRAVE[1], GRAVE[2], (0.24 + 0.4 * k) * (0.7 + 0.3 * Math.sin(time * 30)));
      // (der Haufen dreht sich nicht mit: das Zucken muss man auch sehen, wenn die Augen wegschauen)
      const b = (0.35 + 0.65 * k) * (0.6 + 0.4 * Math.sin(time * 30));
      tmpL[0] += 0.08 + 0.35 * b;
      tmpL[1] += 0.13 + 1.25 * b;
      tmpL[2] += 0.11 + 0.7 * b;
    } else if (e.type === 'revenant' && e.state !== S_DYING) {
      // rostiges Eisen im Dunkeln: das Leichenlicht in ihm hebt ihn ab – und schlägt es ihm aus dem Hals, noch mehr
      // (aus der Nähe weniger: im Schein der Lampe läuft blankes Eisen sonst ins Weiße)
      const far = clamp((camDist - 0.8) / 2.2, 0, 1),
        bare = e.lives === 0 && e.state !== S_DOWN;
      // (und von weitem mehr: dort ist er klein, und Rost auf Pflaster sieht man kaum)
      const k = (bare ? 1.4 : 1) * (0.4 + 0.6 * far + 1.5 * clamp((camDist - 2.6) / 3.4, 0, 1)),
        dim = lerp(bare ? 0.72 : 0.84, 1, far);
      tmpL[0] = tmpL[0] * dim + 0.08 * k;
      tmpL[1] = tmpL[1] * dim + 0.13 * k;
      tmpL[2] = tmpL[2] * dim + 0.11 * k;
    } else if (e.type === 'flayer' && e.state !== S_DYING) {
      // rohes Fleisch säuft im Dunkeln ab: von weitem etwas eigenes Licht, damit man sieht, was er mit dem Haken macht
      // (aus der Nähe nimmt er es zurück, sonst wird aus den Muskeln eine rosa Fläche)
      const far = clamp((camDist - 0.9) / 2.4, 0, 1);
      const k = 0.35 + 0.65 * far + 0.9 * clamp((camDist - 3) / 4, 0, 1),
        dim = lerp(0.86, 1, far);
      tmpL[0] = tmpL[0] * dim + 0.18 * k;
      tmpL[1] = tmpL[1] * dim + 0.1 * k;
      tmpL[2] = tmpL[2] * dim + 0.09 * k;
    } else if (e.type === 'toad' && e.state !== S_DYING) {
      // Schlamm auf dunklem Pflaster: von weitem hebt sie das Licht der Galle ab, das in ihr steht – holt sie welche hoch, noch mehr, und zwar gleich
      // (nah dran nicht: da liefen die Köpfchen auf ihrem Rücken im Schein der Lampe ins Weiße)
      const far = clamp((camDist - 1) / 2.6, 0, 1),
        k = e.state === S_WINDUP ? Math.min(1, (2.2 * e.t) / d.windup) : 0;
      const w = 0.3 + 0.7 * far + 0.6 * clamp((camDist - 3) / 4, 0, 1),
        dim = lerp(0.74, 1, far);
      tmpL[0] = tmpL[0] * dim + 0.17 * w;
      tmpL[1] = tmpL[1] * dim + (0.2 + 0.1 * k) * w;
      tmpL[2] = tmpL[2] * dim + (0.14 + 0.1 * k) * w;
    } else if (e.type === 'ringer' && e.state !== S_DYING) {
      // Wolle und altes Holz sind im Dunkeln nur ein Schatten: von weitem hebt ihn ein Schimmer seiner Bronze ab
      // (nah dran nicht, da hat die Lampe des Spielers genug zu tun)
      const far = clamp((camDist - 1) / 2.6, 0, 1);
      const k = 0.35 + 0.65 * far + 0.7 * clamp((camDist - 3) / 4, 0, 1);
      tmpL[0] += 0.26 * k;
      tmpL[1] += 0.22 * k;
      tmpL[2] += 0.16 * k;
    } else if (e.type === 'alb' && e.state !== S_DYING) {
      // zeigt er sich, hebt ihn das Licht seiner Sterne ab; holt er aus, geht ihm der ganze Himmel auf, und zwar gleich: das ist die Warnung
      // (solange er verborgen ist, bekommt er davon nichts, sondern weniger: Mütze und Zifferblatt sind hell, und er soll nicht leichter zu finden sein als ohne sie)
      // (steht er dicht vor einem, blendet die Lampe des Spielers schon genug: Mütze, Zähne und Zifferblatt liefen sonst ins Weiße)
      const far = clamp((camDist - 1.1) / 2.2, 0, 1),
        k = e.state === S_WINDUP ? Math.min(1, (2.4 * e.t) / d.windup) : 0,
        s = 1 - e.veil,
        dim = lerp(0.6, lerp(0.62, 1, far), s);
      for (let i = 0; i < 3; i++) tmpL[i] *= dim;
      tmpL[0] += (0.2 + 0.16 * k) * far * s;
      tmpL[1] += (0.2 + 0.2 * k) * far * s;
      tmpL[2] += (0.3 + 0.32 * k) * far * s;
    } else if ((e.type === 'marauder' || e.type === 'familiar') && e.state !== S_DYING) {
      // rostiges Eisen und Leder im Dunkeln: von weitem hebt ihn der Schein des Spiritus auf seinem Rücken ab (und die beiden sind noch nass davon)
      // (nah dran nicht, da hat die Lampe des Spielers genug zu tun)
      const far = clamp((camDist - 1) / 2.6, 0, 1);
      const k = 0.35 + 0.65 * far + 0.7 * clamp((camDist - 3) / 4, 0, 1);
      tmpL[0] += 0.18 * k;
      tmpL[1] += 0.18 * k;
      tmpL[2] += 0.13 * k;
    } else if (e.type === 'rattler' && e.state !== S_DYING) {
      // alte Knochen im Dunkeln: von weitem ein fahler Schimmer, damit man ihn rennen sieht
      // (nah dran weniger Licht statt mehr: im Schein der Lampe liefen Schädel und Rippen sonst ins Weiße)
      const far = clamp((camDist - 1) / 2.6, 0, 1);
      const k = 0.2 + 0.8 * far + 0.5 * clamp((camDist - 3) / 4, 0, 1),
        dim = lerp(0.78, 1, far);
      tmpL[0] = tmpL[0] * dim + 0.13 * k;
      tmpL[1] = tmpL[1] * dim + 0.12 * k;
      tmpL[2] = tmpL[2] * dim + 0.12 * k;
    } else if (e.type === 'pyro' && e.state !== S_DYING) {
      // Kohle im Dunkeln: das Feuer über ihm leuchtet ihn an
      tmpL[0] += 0.13;
      tmpL[1] += 0.1;
      tmpL[2] += 0.05;
    } else if (e.type === 'bat' && e.state !== S_DYING) {
      // im Dunkel unter der Decke soll man sie kreisen sehen: sie glimmt blutrot aus sich heraus
      // (in der Ferne stärker: vor dem Nachthimmel ist sie klein und dunkel)
      const k = 1 + 0.75 * clamp((camDist - 2) / 3.5, 0, 1);
      tmpL[0] += 0.26 * k;
      tmpL[1] += 0.11 * k;
      tmpL[2] += 0.16 * k;
    } else if (e.type === 'spitter' && e.state !== S_DYING) {
      // grauer Stein ginge im Dunkeln unter: die Galle in ihm leuchtet ihn von innen an
      tmpL[0] += 0.13;
      tmpL[1] += 0.2;
      tmpL[2] += 0.08;
    } else if (e.type === 'skull' && e.state !== S_DYING) {
      // die Kerze auf seinem Schädel leuchtet es an
      tmpL[0] += 0.1;
      tmpL[1] += 0.17;
      tmpL[2] += 0.21;
    } else if (e.type === 'bloater' && e.state !== S_DYING) {
      // braune Wolle im Dunkeln: die Glut in ihm scheint durch, im Ausholen immer stärker
      const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 0;
      tmpL[0] += 0.13 + 0.2 * k;
      tmpL[1] += 0.08 + 0.1 * k;
      tmpL[2] += 0.05;
    } else if (e.type === 'banshee' && e.state !== S_DYING) {
      // bleich leuchtet sie aus sich heraus; holt sie Luft, schwillt der Schein an, und zwar gleich: das ist die Warnung
      // (steht sie dicht vor einem, blendet die Lampe des Spielers schon genug)
      const far = clamp((camDist - 0.9) / 2.4, 0.3, 1),
        k = e.state === S_WINDUP ? Math.min(1, (2.2 * e.t) / d.windup) : 0;
      tmpL[0] += (0.34 + 0.24 * k) * far;
      tmpL[1] += (0.38 + 0.3 * k) * far;
      tmpL[2] += (0.46 + 0.38 * k) * far;
    } else if (e.type === 'basilisk' && e.state !== S_DYING) {
      // rote Schuppen im Dunkeln: ein Rest von seiner Glut; starrt er, leuchtet sie ihn an, und zwar gleich: das ist die Warnung
      // (steht er dicht vor einem, blendet die Lampe des Spielers schon genug)
      const far = clamp((camDist - 0.9) / 2.4, 0.3, 1),
        k = e.state === S_WINDUP ? Math.min(1, (2.2 * e.t) / d.windup) : 0;
      tmpL[0] += (0.24 + 0.3 * k) * far;
      tmpL[1] += (0.17 + 0.1 * k) * far;
      tmpL[2] += (0.17 + 0.06 * k) * far;
    }
    // die Bande im Turm und wer aus der Brut schon neu gezeichnet ist: Figuren mit eigenen Bildern (draw/bande.ts)
    const man = d.drawn ? look(r, cam, e, time, rx, rz) : null;
    if (man && e.state === S_WINDUP && (e.type === 'gunner' || ((e.type === 'heavy' || e.type === 'merc' || e.type === 'trooper') && e.act === 1))) {
      // er legt an: beim Schützen ein Laservisier, das dem Spieler folgt und dann einrastet – der
      // Brecher, der Söldner und der Gardist heben die Waffe, an ihrer Mündung glimmt es auf
      const k = Math.min(1, e.t / (e.type === 'heavy' ? HEAVY_AIM : d.windup));
      const locked = k >= AIM_LOCK;
      const { x: mx, y: my, z: mz } = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
      if (e.type === 'gunner') {
        let len = A.ray(e.x, e.z, e.leapX, e.leapZ, 24, A.shot),
          ty = y + GUN_Y * d.h;
        // läuft der Strich auf die Kamera zu, endet er kurz davor auf der Brust (sonst füllte er das Bild)
        const along = (cam.x - e.x) * e.leapX + (cam.z - e.z) * e.leapZ;
        const off = Math.abs((cam.x - e.x) * e.leapZ - (cam.z - e.z) * e.leapX);
        const onMe = along > 0 && along < len && off < 0.45;
        if (onMe) {
          len = Math.max(0.5, along - 0.5);
          ty = cam.y - 0.3;
        }
        const fl = locked ? 0.75 + 0.25 * Math.sin(time * 70) : 1;
        const bx = e.x + e.leapX * len,
          bz = e.z + e.leapZ * len;
        // auf dem Schirm überall gleich dünn: am Ende so viel schmaler, wie es näher ist
        const wide = (locked ? 0.0042 : 0.0024) * (r.resScale > 1 ? 1 : 1.6);
        r.add.beam(mx, my, mz, bx, ty, bz, cam.x, cam.y, cam.z, wide * Math.hypot(cam.x - mx, cam.z - mz), LASER[0], LASER[1], LASER[2], (locked ? 0.8 : 0.25 + 0.35 * k) * fl, wide * Math.max(0.4, Math.hypot(cam.x - bx, cam.z - bz)));
        // (wer hineinsieht, den blendet er)
        if (onMe) r.add.disc(rx, rz, mx, my, mz, locked ? 0.2 : 0.11, LASER[0], LASER[1], LASER[2], (locked ? 0.45 : 0.25) * fl);
        r.add.disc(rx, rz, mx, my, mz, locked ? 0.09 : 0.05, LASER[0], LASER[1], LASER[2], (locked ? 0.9 : 0.5) * fl);
      } else r.add.disc(rx, rz, mx, my, mz, 0.06 + 0.1 * k, MUZZLE[0], MUZZLE[1], MUZZLE[2], (0.25 + 0.5 * k) * (locked ? 0.7 + 0.3 * Math.sin(time * 60) : 1));
    } else if (man && e.type === 'maw') {
      // die Glut in der offenen Brust: je weiter sie klafft, desto heller der Hof – jetzt hineinschießen!
      if (e.act > 0 && (e.state === S_WINDUP || e.fuse > 0)) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / MAW_OPEN) : 1;
        const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.14 + 0.24 * k, SULFUR[0], SULFUR[1] * 0.8, SULFUR[2], (0.1 + 0.2 * k) * (k > 0.8 ? 0.75 + 0.25 * Math.sin(time * 50) : 1));
      }
    } else if (man && e.type === 'spitter') {
      // die Galle steht im Rohr: es glimmt auf, gleich kommt sie
      if (e.state === S_WINDUP || (e.state === S_RECOVER && e.t < 0.12)) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 1 - e.t / 0.12;
        const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.06 + 0.1 * k, d.gore[0], d.gore[1], d.gore[2], 0.1 + 0.18 * k * k);
      }
    } else if (man && e.type === 'bloater') {
      // um den Bauch liegt immer ein Hof; bläht er sich auf, wächst er und flackert
      if (e.state !== S_DYING) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 0;
        const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.42 + 0.3 * k, EMBER[0], EMBER[1], EMBER[2], (0.06 + 0.1 * k * k) * (k > 0 ? 0.75 + 0.25 * Math.sin(e.t * 40) : 1));
      }
    } else if (man && e.type === 'skull') {
      // um die Flamme liegt ein kleiner Hof, er flackert
      if (e.state !== S_DYING) {
        const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.26, d.gore[0], d.gore[1], d.gore[2], 0.13 + 0.03 * Math.sin(time * 23 + e.seed * 7));
      }
    } else if (man && e.type === 'pyro') {
      // holt er aus, wächst um den Feuerball ein Hof, der flackert
      if (e.state === S_WINDUP) {
        const k = Math.min(1, e.t / d.windup);
        const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.18 + 0.3 * k, BLAZE[0], BLAZE[1], BLAZE[2], (0.05 + 0.08 * k) * (0.8 + 0.2 * Math.sin(time * 40 + e.seed)));
      }
    } else if (man && e.type === 'marauder') {
      // er zielt: an der Mündung glimmt es auf; brennt die Pfanne, flackert es weiß – und dann steht dort das Feuer
      const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
      if (e.fuse > 0) r.add.disc(rx, rz, m.x, m.y, m.z, 0.62, MUZZLE[0], MUZZLE[1], MUZZLE[2], 0.36);
      else if (e.state === S_WINDUP && e.actN === JOB_SHOT) {
        const k = Math.min(1, e.t / d.windup);
        if (e.struck) r.add.disc(rx, rz, m.x, m.y, m.z, 0.24, 1, 0.86, 0.5, 0.34 + 0.2 * Math.sin(time * 70));
        else r.add.disc(rx, rz, m.x, m.y, m.z, 0.05 + 0.1 * k, MUZZLE[0], MUZZLE[1], MUZZLE[2], 0.12 + 0.3 * k);
      } else if (e.powder > 0) r.add.disc(rx, rz, e.x, y + 0.85, e.z, 0.3 + 0.3 * Math.sin(time * 50), MUZZLE[0], MUZZLE[1], MUZZLE[2], 0.3);
    } else if (man && e.type === 'rattler' && e.fuse > 0 && e.state === S_RECOVER) {
      // Mündungsfeuer: das Feuer steht im Bild, hier nur sein Hof (klein und matt: man soll sehen, wer da schießt)
      const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
      r.add.disc(rx, rz, m.x, m.y, m.z, 0.42, MUZZLE[0], MUZZLE[1], MUZZLE[2], 0.24);
    } else if (man && e.type === 'ringer') {
      // er hängt sich ins Seil: um die Glocke wächst ein Hof aus Bronze, im Schlag zerplatzt er – bis dahin muss der Glöckner liegen
      if (e.state === S_WINDUP || (e.state === S_RECOVER && e.t < 0.2)) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 1 - e.t / 0.2;
        const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.24 + 0.4 * (e.state === S_WINDUP ? k : 1.5 - 0.5 * k), 1, 0.66, 0.2, (0.05 + 0.09 * k) * (k > 0.6 ? 0.82 + 0.18 * Math.sin(time * 44) : 1));
      }
    } else if (man && e.type === 'banshee') {
      // sie holt Luft: in ihrem Mund wird es hell, und der Hof darum zieht sich zusammen – im Schrei zerspringt er
      if (e.state === S_WINDUP || (e.state === S_RECOVER && e.t < 0.24)) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 1 - e.t / 0.24;
        const m = muzzleOf(cam, man, rx, rz, e.x, y + lift, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, e.state === S_WINDUP ? 0.62 - 0.36 * k : 0.7 - 0.4 * k, KEEN[0], KEEN[1], KEEN[2], (0.1 + 0.2 * k) * (k > 0.6 ? 0.82 + 0.18 * Math.sin(time * 48) : 1));
      }
    } else if (man && e.type === 'basilisk' && (e.state === S_WINDUP || (e.state === S_RECOVER && e.act === 1 && e.t < 0.16))) {
      // sein Blick: eine Linie aus Glut von den Augen zum Ziel – sie schwillt an, flackert und gleißt im Schlag
      const { x: ex, y: ey, z: ez } = muzzleOf(cam, man, rx, rz, e.x, y + lift, e.z);
      let bx = e.leapX,
        by = e.leapD,
        bz = e.leapZ;
      if (e.struck) {
        // auf den Spieler: die Linie endet kurz vor der Brust, nicht im Auge der Kamera
        const gx = cam.x - e.x,
          gz = cam.z - e.z;
        const gl = Math.hypot(gx, gz) || 1;
        bx = cam.x - (gx / gl) * 0.5;
        bz = cam.z - (gz / gl) * 0.5;
        by = cam.y - 0.22;
      }
      if (e.state === S_WINDUP) {
        const k = Math.min(1, e.t / (d.windup * (e.mark === 'haste' || e.frenzy > 0 ? 0.75 : 1)));
        // (es flackert erst im letzten Fünftel: wer dann springt, ist im Schlag noch unverwundbar)
        const fl = k > 0.8 ? 0.7 + 0.3 * Math.sin(time * 60) : 1;
        // (auf den Spieler zu läuft sie auf die Kamera zu und wird von selbst breit: dort schmaler)
        r.add.beam(ex, ey, ez, bx, by, bz, cam.x, cam.y, cam.z, (e.struck ? 0.01 : 0.015) + (e.struck ? 0.02 : 0.035) * k, GAZE[0], GAZE[1], GAZE[2], (0.18 + 0.6 * k) * fl);
        r.add.disc(rx, rz, ex, ey, ez, 0.14 + 0.2 * k, GAZE[0], GAZE[1], GAZE[2], (0.25 + 0.4 * k) * fl);
      } else {
        const k = 1 - e.t / 0.16;
        r.add.beam(ex, ey, ez, bx, by, bz, cam.x, cam.y, cam.z, 0.02 + 0.1 * k, 1, 0.75, 0.5, k);
        r.add.disc(rx, rz, ex, ey, ez, 0.6 * k, 1, 0.6, 0.35, 0.8 * k);
      }
    } else if (man && e.type === 'wraith') {
      // das Loch hinter der Maske: um den Rand steht kaltes Licht, und der Hof zieht sich zusammen – im Schlag zerspringt er
      if (e.state === S_WINDUP || (e.state === S_RECOVER && e.t < 0.2)) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 1 - e.t / 0.2;
        const m = muzzleOf(cam, man, rx, rz, e.x, y + lift, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, e.state === S_WINDUP ? 0.56 - 0.24 * k : 0.62 - 0.3 * k, WISP[0] * 0.8, WISP[1] * 0.8, WISP[2], (0.08 + 0.14 * k) * (k > 0.6 ? 0.82 + 0.18 * Math.sin(time * 48) : 1));
      }
    } else if (man && e.type === 'toad') {
      // die Galle steht in ihr: ein Hof um die Kehle, um das Maul – oder um die Brut auf ihrem Rücken; im Schwall zerspringt er
      if (e.state === S_WINDUP || (e.state === S_RECOVER && e.t < 0.2)) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 1 - e.t / 0.2;
        const m = muzzleOf(cam, man, rx, rz, e.x, y + lift, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, e.state === S_WINDUP ? 0.34 + 0.2 * k : 0.7 - 0.3 * k, BILE[0], BILE[1], BILE[2], (0.05 + 0.13 * k) * (k > 0.6 ? 0.82 + 0.18 * Math.sin(time * 48) : 1));
      }
    } else if (man && lord) {
      // das Maul am Bauch: der Fluch darin glüht auf – jetzt zur Seite!
      if (e.act !== ACT_BLINK && (e.state === S_WINDUP || (e.state === S_RECOVER && e.t < 0.24))) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 1 - e.t / 0.24,
          c = SHINE[figureOf(e).turns];
        const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, e.state === S_WINDUP ? 0.7 - 0.3 * k : 0.9 - 0.4 * k, c[0], c[1], c[2], (0.06 + 0.14 * k) * (k > 0.6 ? 0.82 + 0.18 * Math.sin(time * 44) : 1));
      }
    } else if (man && e.type === 'alb') {
      // er zeigt sich zum Hieb: die Augen glühen auf
      if (e.state === S_WINDUP) {
        const k = Math.min(1, e.t / d.windup);
        const m = muzzleOf(cam, man, rx, rz, e.x, y + lift, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.12 + 0.12 * k, 1, 0.1, 0.16, (0.1 + 0.12 * k) * (k > 0.6 ? 0.8 + 0.2 * Math.sin(time * 50) : 1));
      }
    } else if (man && e.type === 'leaper') {
      // geduckt zum Satz: die Augen glühen auf – jetzt zur Seite!
      if (e.state === S_WINDUP || e.state === S_LEAP) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 1;
        const m = muzzleOf(cam, man, rx, rz, e.x, y + lift, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.14 + 0.14 * k, 1, 0.42, 0.08, (0.06 + 0.13 * k * k) * (k > 0.6 ? 0.8 + 0.2 * Math.sin(time * 50) : 1));
      }
    } else if (man && e.type === 'bat') {
      // der Schrei: ihr Rachen glüht auf – jetzt zur Seite, oder schieß sie ab!
      if ((e.state === S_WINDUP || e.state === S_LEAP) && camDist > 1.2) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / d.windup) : 1;
        const m = muzzleOf(cam, man, rx, rz, e.x, y + lift, e.z);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.14 + 0.14 * k, WINE[0], WINE[1], WINE[2], (0.08 + 0.1 * k) * (0.75 + 0.25 * Math.sin(time * 50 + e.seed)));
      }
    } else if (man && d.human && e.fuse > 0) {
      // Mündungsfeuer: das Feuer steht im Bild, hier nur sein Hof
      const m = muzzleOf(cam, man, rx, rz, e.x, y, e.z);
      // (die Uzis rattern: ein kleiner, matter Hof, sonst sähe man vom Gardisten nur noch Feuer)
      r.add.disc(rx, rz, m.x, m.y, m.z, e.type === 'heavy' ? 0.5 : e.type === 'merc' ? 0.62 : e.type === 'trooper' ? 0.2 : 0.34, MUZZLE[0], MUZZLE[1], MUZZLE[2], e.type === 'trooper' ? 0.2 : 0.34);
    }
    // (er blitzt nur halb so hell auf wie die Brut: man soll sehen, wie es ihn reißt – nur der Blähling blinkt weithin, ehe er platzt)
    const quad = r.world.n;
    // Umriss und Licht: jeder soll sich auch ohne seine Glut vom Hintergrund abheben. Wer sich verbirgt, bleibt verborgen, wer
    // stirbt, tritt zurück, und in der Finsternis zählt weiter, was leuchtet (auch die Taschenlampe: wen sie trifft, der steht nicht im Dunkeln)
    const reel = e.reel ? g.mercy.glow(e) : 0;
    for (let i = 0; i < 3; i++) tmpL[i] += beam[i];
    r.world.rim = standOut(tmpL, camDist, r.contrast, e.state === S_DYING ? 0 : body * (1 - e.veil) * (1 - 0.8 * g.dark) * (1 - reel) * (e.state === S_DOWN ? 0.5 : 1));
    for (let i = 0; i < 3; i++) tmpL[i] -= beam[i];
    // (wer taumelt, soll blau bleiben, und wen der Schleier verbirgt, den verrät auch sie kaum)
    r.world.lamp = L.spots > 0 ? (e.reel ? 0.3 : 1) * (1 - 0.6 * e.veil) : 0;
    if (man) {
      calm(tmpL);
      if (e.reel) {
        // er taumelt: blaues Licht aus ihm selbst, gegen das sein eigenes Rot nicht ankommt
        const k = reel;
        for (let i = 0; i < 3; i++) tmpL[i] = tmpL[i] * (1 - 0.6 * k) + MERCY[i] * 2.3 * k;
        r.add.disc(rx, rz, e.x, y + d.h * 0.5, e.z, d.h * 0.85, MERCY[0], MERCY[1], MERCY[2], 0.5 * k * body);
      }
      put(r, cam, man, rx, rz, e.x, y + lift, e.z, tmpL, tint, body, flash * (e.type === 'heavy' ? 0.3 : e.type === 'bloater' && e.state === S_WINDUP ? 0.55 : 0.45), glow);
    } else r.world.billboard(r.rects[name], rx, rz, e.x, y + lift, e.z, d.w * sw, d.h * sh, tmpL, tint, body, flash, glow, flip);
    r.world.lamp = r.world.rim = 0;
    if (down) r.world.tip(quad, down.a, rx, rz, e.x + rx * down.side, y + down.mid, e.z + rz * down.side);
    if (man && !down && e.type === 'rattler') eyes(r, cam, man, e, y + lift, time, rx, rz);
    if (man && !down && e.veil > 0.01 && e.state !== S_DYING) {
      // im Dunkel glimmen nur seine Augen – und heller, sooft er blinzelt
      const p = Math.max(0, Math.sin(time * 2.3 + e.seed * 3));
      const a = e.veil * alpha * (0.18 + 0.6 * p * p * p * p);
      // (sie sitzen, wo sein gezeichneter Kopf gerade ist, und schauen immer her: auch über die Schulter)
      const m = muzzleOf(cam, man, rx, rz, e.x, y + lift, e.z);
      for (const s of ALB_EYES) r.add.disc(rx, rz, m.x + rx * s, m.y, m.z + rz * s, 0.034, 1, 0.14, 0.1, a);
    }
    if (e.reel && e.state !== S_DYING) {
      // ... und wer taumelt, trägt statt der Sterne ein blaues Herz über dem Kopf: hier gibt es Leben
      const k = g.mercy.glow(e);
      const hs = (0.17 + 0.05 * d.w) * (0.9 + 0.2 * k);
      if (!g.pact.load.dearth) r.world.billboard(r.rects.perk_heart, rx, rz, e.x, y + lift + d.h * 1.04 + (e.mark ? 0.42 : 0.06), e.z, hs, hs, WHITE, MERCY_HEART, alpha, 0.12 * k, 1);
    } else if (e.daze > 0 && e.state !== S_DYING) {
      // ... und sieht Sterne
      const k = Math.min(1, e.daze * 2);
      for (let i = 0; i < 3; i++) {
        const a = time * 6 + e.seed + i * 2.094;
        const sx = e.x + (rx * Math.cos(a) - rz * Math.sin(a) * 0.35) * 0.3 * d.w,
          sz = e.z + (rz * Math.cos(a) + rx * Math.sin(a) * 0.35) * 0.3 * d.w;
        r.add.disc(rx, rz, sx, y + lift + d.h * (down ? 0.45 + 0.6 * Math.abs(Math.cos(down.a)) : 1.06) + Math.sin(a) * 0.03, sz, 0.07, 1, i === 1 ? 1 : 0.8, i === 1 ? 0.9 : 0.35, k);
      }
    }
    // (über einem Haufen Gebein hängen Wimpel und Mal tiefer)
    const top = e.state === S_DOWN ? d.h * 0.42 : d.h;
    if (e.banner && e.state !== S_DYING) {
      // Bannerträger einer Rotte: der Wimpel weht über seinem Kopf
      const bc = e.banner;
      const bh = 0.46,
        bw = (bh * 9) / 11;
      r.world.billboard(r.rects[Math.floor(time * 5 + e.seed) & 1 ? 'banner1' : 'banner0'], rx, rz, e.x + rx * bw * 0.4, y + lift + top + 0.04, e.z + rz * bw * 0.4, bw, bh, WHITE, bc, alpha, 0, 1);
      r.add.disc(rx, rz, e.x, y + d.h * 0.5, e.z, d.w * 0.7, bc[0], bc[1], bc[2], 0.1 * alpha);
    }
    if (e.mark && e.state !== S_DYING) {
      // Gezeichnete: Lichthof in der Farbe des Mals, das Mal selbst schwebt über dem Kopf
      const mc = MARKS[e.mark].col;
      const pulse = 0.75 + 0.25 * Math.sin(time * 7 + e.seed);
      r.add.disc(rx, rz, e.x, y + d.h * 0.5, e.z, d.w * 0.8, mc[0], mc[1], mc[2], 0.2 * pulse * alpha);
      const ms = 0.26 + 0.05 * d.w;
      r.world.billboard(r.rects['mark_' + e.mark], rx, rz, e.x, y + top + 0.1 + Math.sin(time * 4 + e.seed) * 0.04, e.z, ms, ms, WHITE, mc, alpha, 0, 1);
      if (e.ward > 0) {
        // der Schild: eine gerasterte Blase vor dem Monster, die bei jedem Treffer aufblitzt
        const bx = e.x - Math.cos(cam.yaw) * 0.06,
          bz = e.z - Math.sin(cam.yaw) * 0.06;
        const ba = (0.42 + 0.5 * e.wardFlash) * alpha;
        r.world.billboard(r.rects.bubble, rx, rz, bx, y - d.h * 0.08, bz, d.w * 1.3, d.h * 1.2, WHITE, e.wardFlash > 0.5 ? WHITE : mc, ba, 0, 1);
      }
    }
    if (lord && e.proof > 0 && e.state !== S_DYING && !(e.state === S_WINDUP && e.act === ACT_BLINK)) {
      // zwischen zwei Akten prallt alles an ihm ab: dieselbe Blase, sie flackert, ehe sie vergeht (weit genug vor ihm: Er ist dick)
      const bx = e.x - Math.cos(cam.yaw) * 1.1,
        bz = e.z - Math.sin(cam.yaw) * 1.1;
      const ba = e.proof < 0.7 && Math.floor(e.proof * 14) & 1 ? 0.2 : 0.62;
      r.world.billboard(r.rects.bubble, rx, rz, bx, y - d.h * 0.08, bz, d.w * 1.5, d.h * 1.2, WHITE, MARKS.shield.col, ba * alpha, 0, 1);
    }
    // der Schatten liegt auf dem Boden darunter – wer gerade von einer Kante fällt, hat ihn unter sich
    const fy = A.inLava(e.x, e.z) ? A.surfaceAt(e.x, e.z) + 0.01 : (e.vy !== 0 || d.fly > 0 ? A.groundAt(e.x, e.z) : e.y) + 0.01;
    if (e.type === 'bat') {
      // je höher sie fliegt, desto größer und blasser ihr Schatten – er verrät, wo sie über einem kreist
      const up = Math.max(0, y - fy);
      r.shadows.floorDisc(e.x, fy, e.z, 0.26 + 0.07 * up, 0, 0, 0, 0.5 * clamp(1.1 - up * 0.17, 0.3, 1) * alpha);
    } else if (lord) {
      // breit wie ein Tor – und er wächst mit ihm aus dem Boden
      const k = e.state === S_SPAWN || (e.state === S_WINDUP && e.act === ACT_BLINK) ? clamp(e.state === S_SPAWN ? e.t / e.spawnT : 1 - e.t / BLINK_TIME, 0.2, 1) : 1;
      r.shadows.floorDisc(e.x, fy, e.z, 1.05 * k, 0, 0, 0, 0.62);
    } else r.shadows.floorDisc(e.x, fy, e.z, d.radius * (d.fly > 0 ? 1.0 : 1.35), 0, 0, 0, (d.fly > 0 ? 0.4 : 0.6) * alpha * (1 - 0.4 * e.veil));
  }
}
