// Das Arsenal der Gruft im Bild: was der Spieler in Händen hält (MG, Uzis, Sonderwaffe, der Kern in der Kammer) und
// die Anzeigen dazu unten rechts (Feuerrate und Rausch, Entladung, Sonderwaffe, Kern). Beide Spiele zeigen es – bis
// eines eigene Waffen hat: dann trägt sein Gesicht (face.ts: weapon, arsenal) etwas anderes ein.
import { EYE } from '../game/common';
import { CORES, HOT_LEVEL, LEVEL_COLORS, LEVEL_NAMES, TWIN_LEVEL, WEAPONS } from '../game/data/arms';
import { LEVEL_TIME } from '../game/notes';
import { clamp } from '../core/util';
import { ARSENAL } from '../art/arsenal';
import { UZIS } from '../art/uzi';
import type { RGB } from '../gfx/renderer';
import type { Frame } from './face';
import { CYAN, DIM, INK, LAV, OFF, WHITE, YELLOW } from './kit';

const tmpL: [number, number, number] = [1, 1, 1];

/** Waffen und Hände: eine eigene Schicht. Sie gehören zur Welt – durch das Helm-Visier sieht man sie hinter dem Glas. */
export function drawHands({ r, g, ui, cx, H }: Frame): void {
  const gun = r.hands;
  const lvCol = LEVEL_COLORS[g.level];
  const bobX = Math.cos(g.bobT * 0.5) * 5 * g.bobAmp;
  const bobY = Math.abs(Math.sin(g.bobT * 0.5)) * 4 * g.bobAmp;
  const drop = g.dead ? g.deadT * g.deadT * 600 : 0;
  r.lights.sample(g.x, EYE, g.z, tmpL, 0.3);
  tmpL[0] = Math.min(1.25, tmpL[0]);
  tmpL[1] = Math.min(1.25, tmpL[1]);
  tmpL[2] = Math.min(1.25, tmpL[2]);
  const core = g.dead ? null : g.core;
  const coreOn = core && !(g.coreT < 2.5 && Math.floor(g.coreT * 8) & 1);
  const sway = bobX + g.sway;

  // ---- MG (x1-x2): sinkt weg, sobald die Uzis kommen
  if (g.gun.twin < 0.98 && g.arms.up < 0.98) {
    const gx = Math.round(cx - 64 + sway);
    const gy = Math.round(H - 91 + bobY + g.gun.kicks[0] * 7 * (1 - g.gun.twin) + drop + g.gun.twin * 120 + g.arms.up * 130);
    const fired = g.gun.twin < 0.5 && g.gun.muzzle > 0.3;
    if (fired) {
      if (core) {
        // jeder Kern hat sein eigenes Mündungsfeuer; die schweren (langsamen) ein besonders breites
        const sc = CORES[core].rate < 1 ? 1.3 : 1;
        gun.sprite2d('flash_' + core + (g.gun.flashIdx & 1), gx + 64 - 38 * sc, gy + 9 - 38 * sc, sc, WHITE, 1);
      } else {
        gun.sprite2d('flash' + g.gun.flashIdx, gx + 64 - 38, gy + 9 - 38, 1, lvCol, 1);
      }
    }
    gun.sprite2d(fired && g.gun.muzzle > 0.45 ? 'gun1' : 'gun0', gx, gy, 1, WHITE, 0, 1, tmpL);
    if (coreOn) {
      // geladener Kern glüht in der Kammer und färbt das Korn
      const cc = CORES[core].col;
      gun.sprite2d('socket', gx + 60, gy + 68, 1, cc, 1);
      gun.fill(gx + 63, gy + 71, 2, 2, WHITE, 1);
      gun.fill(gx + 63, gy + 3, 2, 2, cc, 1);
    }
  }

  // ---- Zwei Uzis (ab x3): kommen aus den unteren Ecken und zielen auf das Fadenkreuz
  if (g.gun.twin > 0.02 && g.arms.up < 0.98) {
    const hot = !g.dead && g.gun.hot;
    for (let i = 0; i < 2; i++) {
      const u = UZIS[i];
      const out = i ? 1 : -1;
      // Rückstoß schiebt die Waffe entlang ihres Laufs zurück: nach unten außen
      const ox = Math.round(sway * 0.6 + out * (g.gun.kicks[i] * 3 + (1 - g.gun.twin) * 40));
      const oy = Math.round(bobY + g.gun.kicks[i] * 5 + drop + (1 - g.gun.twin) * 110 + g.arms.up * 130);
      const fired = g.gun.side === i && g.gun.twin > 0.5 && g.gun.muzzle > 0.3;
      if (fired) {
        const mx = cx + u.mx + ox,
          my = H / 2 + u.my + oy;
        if (core) {
          const sc = CORES[core].rate < 1 ? 1 : 0.8;
          gun.sprite2d('flash_' + core + (g.gun.flashIdx & 1), mx - 38 * sc, my - 38 * sc, sc, WHITE, 1);
        } else {
          gun.sprite2d('flash' + g.gun.flashIdx, mx - 38 * 0.8, my - 38 * 0.8, 0.8, lvCol, 1);
        }
      }
      const gx = Math.round(cx + u.ax) + ox,
        gy = Math.round(H / 2 + u.ay) + oy;
      gun.sprite2d('uzi' + i, gx, gy, 1, WHITE, 0, 1, tmpL);
      if (hot) {
        // Rotglut: der Lauf glüht und flammt mit jedem Schuss auf
        const k = 0.75 + 0.15 * Math.sin(ui.clock * 9 + i * 2.4) + (fired ? g.gun.muzzle * 0.4 : 0);
        gun.sprite2d(`uzi${i}_hot`, gx, gy, 1, [k, 0.36 * k, 0.1 * k], 1);
      }
      if (coreOn) gun.sprite2d(`uzi${i}_core`, gx, gy, 1, CORES[core].col, 1);
    }
  }

  // ---- Sonderwaffe: kommt von unten rechts ins Bild und zielt auf das Fadenkreuz
  if (g.arms.kind && g.arms.up > 0.02) {
    const art = ARSENAL[g.arms.kind];
    const w = WEAPONS[g.arms.kind];
    const t = g.arms.t;
    let frame = 0,
      jx = 0,
      jy = 0,
      dip = 0,
      flash = 0;
    if (g.arms.kind === 'shotgun') {
      // durchladen: der Vorderschaft fährt zurück und wieder vor
      frame = t > 0.2 && t < 0.5 ? (t > 0.27 && t < 0.4 ? 2 : 1) : 0;
      flash = 1.25;
    } else if (g.arms.kind === 'chainsaw') {
      frame = Math.floor(g.arms.spin) % 3;
      // der Motor schüttelt die Säge – beim Schneiden heftig; mit Gas stößt sie nach vorn
      const amp = 0.5 + g.arms.sawRev * 1.1 + g.arms.sawBite * 2;
      const push = Math.max(0, g.arms.sawRev - 0.3) * 12;
      jx = Math.sin(ui.clock * 71) * amp - push;
      jy = Math.cos(ui.clock * 93) * amp - push * 0.6;
    } else if (g.arms.kind === 'launcher') {
      // die Trommel dreht nach dem Schuss eine Kammer weiter
      frame = t < 0.07 ? 0 : t < 0.15 ? 1 : t < 0.23 ? 2 : 0;
      flash = 0.8;
    } else if (g.arms.kind === 'plasma') {
      frame = Math.floor(g.arms.spin) % 3;
      flash = 0.55;
    } else {
      // nach dem Schuss ist das Rohr leer: die Waffe taucht ab und kommt geladen wieder
      const u = (t * g.arms.rate - 0.3) / 0.55;
      if (g.arms.ammo <= 0) frame = 1;
      else if (u < 1) {
        if (u > 0) dip = Math.sin(u * Math.PI) * 70;
        frame = u < 0.5 ? 1 : 0;
      }
      flash = 1.1;
    }
    const f = art.frames[frame];
    // Rückstoß schiebt die Waffe entlang ihres Laufs zurück: nach unten rechts
    const kick = g.arms.kick * (g.arms.kind === 'plasma' ? 3 : g.arms.kind === 'chainsaw' ? 0 : g.arms.kind === 'launcher' ? 10 : 15);
    const rise = 1 - g.arms.up;
    const ox = Math.round(sway * 0.7 + kick * 0.8 + rise * 50 + jx);
    const oy = Math.round(bobY + kick * 0.6 + drop + rise * 135 + dip + jy);
    if (flash > 0 && g.gun.muzzle > 0.3 && t < 0.12) {
      const mx = cx + art.mx + ox,
        my = H / 2 + art.my + oy;
      gun.sprite2d('flash' + g.gun.flashIdx, mx - 38 * flash, my - 38 * flash, flash, w.col, 1);
    }
    const gx = Math.round(cx + f.ax) + ox,
      gy = Math.round(H / 2 + f.ay) + oy;
    gun.sprite2d('w_' + g.arms.kind + frame, gx, gy, 1, WHITE, 0, 1, tmpL);
  }
}

/** Feuerrate und Rausch, Entladung, Sonderwaffe und Kern (unten rechts) */
export function drawArsenal({ r, g, ui, cx, W, H }: Frame): void {
  const hud = r.hud;
  const lvCol = LEVEL_COLORS[g.level];
  // ---- Feuerrate / Rausch (unten rechts)
  const bx = W - 104,
    by = H - 17,
    bw = 62,
    bh = 7;
  const od = g.overdrive > 0;
  // die Leiste trägt den Namen der Waffenform, die der Rausch gerade freigeschaltet hat
  const form = g.level >= HOT_LEVEL ? 'ROTGLUT' : g.level >= TWIN_LEVEL ? 'DOPPEL-UZIS' : 'FEUERRATE';
  // eine neue Stufe: ihr Name hüpft über die Leiste, Letter für Letter, und die Zahl daneben schlägt ein
  const up = g.notes.levelT > 0 ? LEVEL_TIME - g.notes.levelT : -1;
  const name = od ? 'OVERDRIVE' : up >= 0 ? LEVEL_NAMES[g.level] : form;
  if (up >= 0 && name) {
    const x0 = bx + bw - hud.textWidth(name);
    for (let i = 0; i < name.length; i++) {
      const k = clamp(1 - Math.abs(up - 0.08 - i * 0.03) / 0.09, 0, 1);
      hud.text(name[i], x0 + i * 6, by - 10 - Math.round(4 * k), 1, k > 0.3 || (up < 0.7 && Math.floor(up * 14) & 1) ? WHITE : od ? YELLOW : lvCol, 0, 0.6 + 0.4 * k);
    }
  } else hud.text(name, bx + bw, by - 10, 1, od ? YELLOW : g.level >= TWIN_LEVEL ? lvCol : LAV, 1);
  hud.fill(bx - 1, by - 1, bw + 2, bh + 2, INK);
  hud.fill(bx, by, bw, bh, [0.14, 0.09, 0.22]);
  const fillW = Math.round(bw * g.heat);
  const pulse = od ? 0.6 + 0.4 * Math.sin(ui.clock * 14) : 1;
  if (fillW > 0) hud.fill(bx, by, fillW, bh, [lvCol[0] * pulse, lvCol[1] * pulse, lvCol[2] * pulse], 0.25 + g.heat * 0.5);
  // die Schwellen zu den Uzis (x3) und zur Rotglut (x5) sind hell markiert
  for (const at of [0.12, 0.28, 0.46, 0.66, 0.86]) hud.fill(bx + Math.round(bw * at), by, 1, bh, at === 0.28 || at === 0.66 ? LAV : INK);
  if (up >= 0 && up < 0.5) {
    // ein Blitz läuft durch die Leiste
    const sx = Math.round((up / 0.3) * (bw + 12)) - 12;
    const a = Math.max(0, sx),
      b = Math.min(fillW, sx + 12);
    if (b > a) hud.fill(bx + a, by, b - a, bh, WHITE, 1);
  }
  const big = up >= 0 && up < 0.13 ? 5 - Math.floor(up / 0.045) : 2;
  hud.text('x' + g.level, W - 8, H - 24 - (big - 2) * 5, big, up >= 0 && up < 0.2 ? WHITE : lvCol, 1, up >= 0 && up < 0.5 ? 0.9 : 0.2 + g.heat * 0.5);

  // ---- Entladung: ab x3 bereit (Marke über der Leiste, Symbol daneben)
  const ready = g.discharge.ready;
  const beat = 0.85 + 0.15 * Math.sin(ui.clock * 9);
  // mit geladenem Kern trägt die Entladung dessen Farbe: sie wird zur Kern-Entladung
  const dBase = g.core ? CORES[g.core].col : lvCol;
  const dCol: RGB = ready ? [(dBase[0] * 0.7 + 0.3) * beat, (dBase[1] * 0.7 + 0.3) * beat, (dBase[2] * 0.7 + 0.3) * beat] : OFF;
  hud.fill(bx + Math.round(bw * 0.28) - 1, by - 3, 3, 2, ready ? WHITE : OFF, ready ? 0.6 : 0);
  // mit Touch-Steuerung leuchtet stattdessen deren Entladungs-Knopf auf
  if (!ui.touch) {
    // auf schmalen Bildern steht links der Leiste die zweite Waffe: dann sitzt das Symbol über dem Level
    const wide = W >= 380;
    if (wide) {
      hud.sprite2d('waveicon', bx - 29, by - 3, 1, dCol, ready ? 0.7 : 0);
      if (!ui.pad) hud.sprite2d('mouse', bx - 14, by - 2, 1, dCol, ready ? 0.5 : 0);
    } else {
      hud.sprite2d('waveicon', W - 21, by - 19, 1, dCol, ready ? 0.7 : 0);
    }
  }
  // (die Tasten stehen am Fadenkreuz – solange dort nichts gerufen wird)
  const { cry } = g.notes;
  if (cry.t < cry.time) {
    // still
  } else if (g.dash.tipT > 0 && g.dash.count === 0) {
    // der erste Fürst zaubert, und gesprungen wurde noch nie: jetzt wäre der Moment
    if (Math.floor(ui.clock * 5) & 1) hud.text(ui.touch ? 'KNOPF RECHTS UNTEN: SCHUB!' : ui.pad ? 'A: SCHUB!' : 'SHIFT: SCHUB!', cx, H / 2 + 30, 1, CYAN, 0.5, 0.8);
  } else if (g.discharge.tipT > 0 && ready && Math.floor(ui.clock * 3) % 3 !== 0) {
    hud.text(ui.touch ? 'KNOPF RECHTS: ENTLADUNG' : ui.pad ? 'B: ENTLADUNG' : 'RECHTSKLICK: ENTLADUNG', cx, H / 2 + 30, 1, lvCol, 0.5, 0.6);
  }

  // ---- Sonderwaffe: Bildchen und was noch in ihr steckt (unten, links der Mitte – dort sitzt sonst die MG)
  if (g.arms.kind) {
    const w = WEAPONS[g.arms.kind];
    const out = g.arms.out && g.arms.ammo > 0;
    const ic = r.rects['wi_' + g.arms.kind];
    // geschultert rückt die Anzeige nach links: in der Mitte steht dann wieder die MG mit ihrem Gurt
    const ax = cx - 26 - Math.round((1 - g.arms.up) * 24);
    const low = g.arms.ammo <= w.ammo * 0.25;
    const col: RGB = !out ? DIM : low && Math.floor(ui.clock * 6) & 1 ? WHITE : w.col;
    const n = g.arms.kind === 'chainsaw' ? Math.ceil(g.arms.ammo) + '%' : String(Math.ceil(g.arms.ammo));
    hud.sprite2d('wi_' + g.arms.kind, ax - ic.w + 1, by - 11 - ic.h + 1, 1, INK);
    hud.sprite2d('wi_' + g.arms.kind, ax - ic.w, by - 11 - ic.h, 1, out ? WHITE : [0.45, 0.45, 0.5]);
    hud.text(n, ax, by - 8, 2, col, 1, out ? 0.4 : 0);
    // geschultert: wie man sie wieder in die Hand bekommt
    if (!out && g.arms.ammo > 0 && !ui.touch) hud.text(ui.pad ? 'STICK-KLICK' : 'TAB', ax - ic.w - 4, by - 18, 1, LAV, 1);
    else if (g.core && out) hud.text('RUHT', bx + bw, by - 39, 1, DIM, 1);
  }

  // ---- Munitionskern: Name, Restzeit, Symbol (über der Feuerrate)
  if (g.core) {
    const c = CORES[g.core];
    const hide = g.coreT < 2.5 && Math.floor(g.coreT * 8) & 1;
    // "+": Kills laden den Kern nach. Ab der nächsten Welle läuft er aus (gedimmt, ohne Plus)
    hud.text(c.name, bx, by - 29, 1, c.col, 0, 0.5);
    if (g.coreRefill) hud.text('+', bx + c.name.length * 6 + 3, by - 29, 1, g.coreFlash > 0.3 ? WHITE : c.col, 0, 0.5 + g.coreFlash * 0.5);
    hud.fill(bx - 1, by - 21, bw + 2, 5, INK);
    hud.fill(bx, by - 20, bw, 3, [0.14, 0.09, 0.22]);
    const cw = Math.round((bw * Math.min(g.coreT, g.coreMax)) / g.coreMax);
    const f = g.coreFlash * 0.75,
      d = g.coreRefill ? 1 : 0.5;
    const cc: RGB = [(c.col[0] + (1 - c.col[0]) * f) * d, (c.col[1] + (1 - c.col[1]) * f) * d, (c.col[2] + (1 - c.col[2]) * f) * d];
    if (cw > 0 && !hide) hud.fill(bx, by - 20, cw, 3, cc, g.coreRefill ? 0.7 + f * 0.3 : 0.25);
    if (!hide) hud.sprite2d('core_' + g.core + (Math.floor(ui.clock * 6) & 1), W - 30, by - 36, 1, WHITE);
  }
}
