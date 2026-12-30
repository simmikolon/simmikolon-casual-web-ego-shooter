// Das Logo im Titel: der Stahl steht still (art/logo.ts), darüber fließt das Blut (logoblut.ts), und in den Augen des
// Schädels flackert die Glut. Was vom Logo tropft, schlägt auf der Karte darunter auf und läuft über ihre Kante.
import { buildLogo, LOGO, type LogoArt } from '../art/logo';
import { clamp } from '../core/util';
import type { Renderer, RGB } from '../gfx/renderer';
import { LogoBlood } from './logoblut';

const WET: RGB = [0.69, 0.07, 0.09],
  SHINE: RGB = [0.86, 0.15, 0.13],
  DARK: RGB = [0.49, 0.04, 0.06];
/** Die Nachbearbeitung hebt Helles an: so bleibt im Stahl jede Stufe der Zeichnung stehen, statt weiß auszubrennen */
const STEEL: RGB = [0.87, 0.87, 0.89],
  BLOOD: RGB = [0.95, 0.95, 0.95];
/** So lange (s) blutet es schon, wenn man es zum ersten Mal sieht */
const BEFORE = 9;

interface Live {
  art: LogoArt;
  blood: LogoBlood;
}
let live: Live | null = null;
let last = 0;
/** Linker Rand des Logos im Bild – und der Boden darunter, in Spalten des Logos (die Tropfen fragen danach) */
let left = 0;
let ground: (x: number) => number = () => 1e3;
/** Was auf der Karte steht: wie hoch, je Spalte des Logos */
const spill = new Float32Array(LOGO.w);

/**
 * Zeichnet es mittig ab Zeile 0. much: wie viel Blut (die Einstellung, 0 = keins); floor(x) = in welcher Zeile des Bildes
 * bei Spalte x etwas ist, worauf ein Tropfen landet.
 */
export function drawLogo(r: Renderer, clock: number, much: number, floor: (x: number) => number): void {
  const { hud } = r;
  left = Math.round((r.W - LOGO.w) / 2);
  ground = floor;
  if (!live) {
    const art = buildLogo();
    live = { art, blood: new LogoBlood(art, (x) => ground(x + left)) };
    live.blood.skip(much > 0 ? BEFORE : 0, much);
    last = clock;
  }
  const { art, blood } = live;
  const dt = clamp(clock - last, 0, 0.1);
  last = clock;
  blood.update(dt, much);
  if (!r.rects.logo && !r.addSprite('logo', art.logo)) return;
  if (!r.rects.logo_glut && !r.addSprite('logo_glut', art.eyes)) return;
  if (!r.rects.logo_blut) {
    if (!r.addSprite('logo_blut', blood.paint())) return;
  } else if (blood.dirty) r.repaint('logo_blut', blood.paint());

  hud.sprite2d('logo', left, 0, 1, STEEL);
  hud.sprite2d('logo_blut', left, 0, 1, BLOOD);
  // die Augen: sie leuchten ohnehin, und darüber flackert ein Schein
  const eyes = 0.5 + 0.3 * Math.sin(clock * 2.3) + 0.2 * Math.sin(clock * 11.3 + Math.sin(clock * 3.7));
  hud.sprite2d('logo_glut', left, 0, 1, [0.6 + 0.4 * eyes, 0.45 + 0.4 * eyes, 0.3 + 0.4 * eyes], 0.35 + 0.65 * eyes);

  for (const d of blood.drops) {
    const x = left + Math.floor(d.x),
      y = Math.floor(d.y);
    // je schneller, desto länger
    if (!d.big) hud.fill(x, y, 1, Math.abs(d.vy) > 60 ? 2 : 1, SHINE);
    else {
      hud.fill(x, y - 1, 2, d.vy > 90 ? 4 : 3, WET);
      hud.fill(x, y, 1, 1, SHINE);
    }
  }
  puddle(dt);
}

/** Was gelandet ist, verläuft und trocknet */
function puddle(dt: number): void {
  const { landed } = live!.blood;
  for (const { x, big } of landed) {
    const wide = big ? 3 : 1;
    for (let i = -wide; i <= wide; i++) {
      const c = Math.floor(x) + i;
      if (c >= 0 && c < spill.length) spill[c] = Math.min(6, spill[c] + (big ? 1.5 : 0.7) * (1 - Math.abs(i) / (wide + 1)));
    }
  }
  landed.length = 0;
  for (let i = 0; i < spill.length; i++) if (spill[i] > 0) spill[i] = Math.max(0, spill[i] - dt * (0.06 + 0.12 * spill[i]));
}

/** Das Blut auf der Karte – nach ihr zu zeichnen: es liegt auf ihrer Kante und läuft vorn herunter */
export function drawSpill(r: Renderer): void {
  const { hud } = r;
  for (let i = 0; i < spill.length; i++) {
    const v = spill[i];
    if (v < 0.25) continue;
    const x = left + i,
      y = ground(x);
    if (y >= r.H) continue;
    const down = v > 1.3 ? Math.floor((v - 1.1) * 2.2) : 0;
    hud.fill(x, y - (v > 0.8 ? 1 : 0), 1, 1 + (v > 0.8 ? 1 : 0), v > 0.8 ? WET : DARK);
    if (down > 0) hud.fill(x, y + 1, 1, down, v > 2.4 ? WET : DARK);
  }
}
