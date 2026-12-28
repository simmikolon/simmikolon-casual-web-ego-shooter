// Rausch und Kern in der Anzeige, wo man die gezeichneten Waffen trägt: in der Mitte über Leben und Patronen, denn unten rechts
// liegt die Waffe. Eine Leiste für beide – unten der Rausch mit seinen vier Stufen, darüber schmal der Kern –, links, was die
// Punkte zählen, rechts das Zeichen des Kerns und das der Entladung. Fällt der Rausch gleich eine Stufe, flackert sie. Das Gegenstück für das alte
// Arsenal steht in hud/arsenal.ts.
import { clamp } from '../core/util';
import { CORES, stageAt, TWIN_LEVEL } from '../game/data/arms';
import { LEVEL_TIME } from '../game/notes';
import type { RGB } from '../gfx/renderer';
import type { Frame } from './face';
import { CYAN, INK, OFF, WHITE, YELLOW } from './kit';
import { topOf } from './rounds';

const TROUGH: RGB = [0.14, 0.09, 0.22];
/** Halbe Breite der Leiste, und so weit liegt sie über den Patronen */
const HALF = 39,
  UP = 33;

export function drawRage(f: Frame): void {
  const { r, g, ui, cx, H } = f;
  const { hud } = r;
  const { stages } = g.rules;
  const now = stageAt(stages, g.level);
  const x0 = Math.round(cx) - HALF,
    w = 2 * HALF,
    y = topOf(f) - UP;
  const od = g.overdrive > 0;
  const up = g.notes.levelT > 0 ? LEVEL_TIME - g.notes.levelT : -1;
  // gleich fällt er eine Stufe: Leiste und Zahl flackern
  const fades = g.fading > 0 && Math.floor(ui.clock * 14) & 1;

  // ---- Rausch: vier Felder, eines je Stufe; das letzte Stück, auf dem er steht, leuchtet
  const pulse = od ? 0.6 + 0.4 * Math.sin(ui.clock * 14) : 1;
  const c: RGB = fades ? OFF : [now.col[0] * pulse, now.col[1] * pulse, now.col[2] * pulse];
  hud.fill(x0 - 1, y - 1, w + 2, 7, INK);
  hud.fill(x0, y, w, 5, TROUGH);
  const full = Math.round(w * g.heat);
  if (full > 0) hud.fill(x0, y, full, 5, c, fades ? 0 : 0.12 + g.heat * 0.14);
  for (const { at } of stages) if (at > 0) hud.fill(x0 + Math.round(w * at), y, 1, 5, g.heat >= at ? INK : OFF);
  if (up >= 0 && up < 0.5) {
    // eine neue Stufe: ein Blitz läuft durch die Leiste
    const sx = Math.round((up / 0.3) * (w + 12)) - 12;
    const a = Math.max(0, sx),
      b = Math.min(full, sx + 12);
    if (b > a) hud.fill(x0 + a, y, b - a, 5, WHITE, 1);
  }
  const big = up >= 0 && up < 0.13 ? 4 - Math.floor(up / 0.065) : 2;
  hud.text('x' + g.level, x0 - 5, y - 5 - (big - 2) * 7, big, up >= 0 && up < 0.2 ? WHITE : fades ? OFF : now.col, 1, up >= 0 && up < 0.5 ? 0.9 : 0.15 + g.heat * 0.2);

  // ---- Kern: sein Zeichen, und wie lange er noch hält ("+": Kills laden ihn nach)
  if (g.core) {
    const k = CORES[g.core];
    const hide = g.coreT < 2.5 && Math.floor(g.coreT * 8) & 1;
    const lit = g.coreFlash * 0.75,
      d = g.coreRefill ? 1 : 0.5;
    const cc: RGB = [(k.col[0] + (1 - k.col[0]) * lit) * d, (k.col[1] + (1 - k.col[1]) * lit) * d, (k.col[2] + (1 - k.col[2]) * lit) * d];
    hud.fill(x0 - 1, y - 5, w + 2, 4, INK);
    hud.fill(x0, y - 4, w, 2, TROUGH);
    const len = Math.round((w * Math.min(g.coreT, g.coreMax)) / g.coreMax);
    if (len > 0 && !hide) hud.fill(x0, y - 4, len, 2, cc, g.coreRefill ? 0.25 + lit * 0.5 : 0.1);
    if (!hide) hud.sprite2d('core_' + g.core + (Math.floor(ui.clock * 6) & 1), x0 + w + 3, y - 9, 1, WHITE);
  }

  // ---- Entladung: ihr Zeichen leuchtet, sobald sie bereit ist – mit geladenem Kern in dessen Farbe
  const ready = g.discharge.ready;
  const beat = 0.85 + 0.15 * Math.sin(ui.clock * 9);
  const base = g.core ? CORES[g.core].col : now.col;
  const dc: RGB = ready ? [(base[0] * 0.7 + 0.3) * beat, (base[1] * 0.7 + 0.3) * beat, (base[2] * 0.7 + 0.3) * beat] : OFF;
  // (mit Touch-Steuerung leuchtet stattdessen deren Knopf auf)
  if (!ui.touch) {
    hud.sprite2d('waveicon', x0 + w + 22, y - 3, 1, dc, ready ? 0.35 : 0);
    if (!ui.pad) hud.sprite2d('mouse', x0 + w + 37, y - 2, 1, dc, ready ? 0.5 : 0);
  }

  // ---- der Ruf der neuen Stufe, und die Tasten, solange man sie noch nicht kennt (am Fadenkreuz, wenn dort nichts gerufen wird)
  if (up >= 0 && g.level < stages[stages.length - 1].level) {
    const { name } = now;
    const nx = Math.round(cx - hud.textWidth(name) / 2);
    for (let i = 0; i < name.length; i++) {
      const k = clamp(1 - Math.abs(up - 0.08 - i * 0.03) / 0.09, 0, 1);
      hud.text(name[i], nx + i * 6, H / 2 + 30 - Math.round(4 * k), 1, k > 0.3 || (up < 0.7 && Math.floor(up * 14) & 1) ? WHITE : now.col, 0, 0.6 + 0.4 * k);
    }
  }
  const { cry } = g.notes;
  if (cry.t < cry.time) return;
  if (g.dash.tipT > 0 && g.dash.count === 0) {
    if (Math.floor(ui.clock * 5) & 1) hud.text(ui.touch ? 'KNOPF RECHTS UNTEN: SCHUB!' : ui.pad ? 'A: SCHUB!' : 'SHIFT: SCHUB!', cx, H / 2 + 42, 1, CYAN, 0.5, 0.8);
  } else if (g.discharge.tipT > 0 && ready && g.level > TWIN_LEVEL - 1 && Math.floor(ui.clock * 3) % 3 !== 0) {
    hud.text(ui.touch ? 'KNOPF RECHTS: ENTLADUNG' : ui.pad ? 'B: ENTLADUNG' : 'RECHTSKLICK: ENTLADUNG', cx, H / 2 + 42, 1, od ? YELLOW : now.col, 0.5, 0.6);
  }
}
