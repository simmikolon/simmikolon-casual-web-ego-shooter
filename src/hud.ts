// HUD und Menüs. Alles wird in denselben Niedrig-Auflösungs-Puffer gezeichnet
// wie die Welt und bekommt dadurch Bloom und Röhren-Look gratis dazu.
import { CORES, CORE_TIME, DISCHARGE_LEVEL, EYE, ENEMIES, HOT_LEVEL, LEVEL_COLORS, TWIN_LEVEL, type Game } from './game/game';
import { UZIS } from './art/uzi';
import type { Renderer, RGB } from './gfx/renderer';
import { angDiff } from './core/util';

export type Mode = 'title' | 'playing' | 'paused' | 'dead';

export interface Ui {
  mode: Mode;
  clock: number;
  best: number;
  newBest: boolean;
  muted: boolean;
  crt: boolean;
  sens: number;
  touch: boolean;
  // ---- Arena-Auswahl (Titel und nach dem Tod)
  /** Anzahl der Arenen */
  arenas: number;
  /** gewählte Arena */
  sel: number;
  selName: string;
  selOpen: boolean;
  /** Bedingung, falls sie noch gesperrt ist, z. B. „ÜBERLEBE 03:00 IM KLOSTERHOF“ */
  selNeed: string;
  selBest: number;
  /** längste überlebte Zeit in der gewählten Arena (s) */
  selTime: number;
  // ---- Freischaltung in der laufenden Partie
  /** so viele Sekunden muss man überleben, um die nächste Arena freizuschalten (0 = nichts mehr offen) */
  goal: number;
  goalName: string;
  /** in dieser Partie freigeschaltete Arena ('' = keine) */
  earned: string;
  /** > 0, solange die Meldung dazu eingeblendet wird */
  unlockT: number;
  /** > 0 nach dem Versuch, eine gesperrte Arena zu starten */
  denyT: number;
}

const WHITE: RGB = [1, 1, 1];
const DIM: RGB = [0.55, 0.5, 0.7];
const LAV: RGB = [0.78, 0.72, 0.95];
const YELLOW: RGB = [1, 0.92, 0.35];
const PINK: RGB = [1, 0.3, 0.55];
const MAGENTA: RGB = [1, 0.25, 0.9];
const RED: RGB = [1, 0.2, 0.25];
const INK: RGB = [0.03, 0.01, 0.06];
const OFF: RGB = [0.3, 0.24, 0.42];
const EMBER: RGB = [1, 0.6, 0.2];
/** Arena-Auswahl: Oberkante des Namens im Titel bzw. nach dem Tod; Abstand der Pfeile von der Bildmitte */
const SEL_Y = { title: 99, dead: 191 } as const;
const SEL_DX = 112;
/** Mitte des Entladungs-Knopfs auf Touch-Geräten, in Anteilen des Bildes (passt zu Input.ALT_ZONE) */
const TOUCH_BTN = [0.91, 0.43] as const;
const tmpL: [number, number, number] = [1, 1, 1];

export const mmss = (t: number): string => {
  const m = Math.floor(t / 60),
    s = Math.floor(t % 60);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
};

function dim(r: Renderer): void {
  for (let y = 0; y < r.H; y += 64) for (let x = 0; x < r.W; x += 64) r.hud.sprite2d('dither', x, y);
}

function title(r: Renderer, text: string, y: number, scale: number, a: RGB, b: RGB, clock: number): void {
  const cx = r.W / 2;
  const wob = Math.round(Math.sin(clock * 2.2) * 1.2);
  // dunkler Schlagschatten, farbige Kante, heller Schriftzug
  r.hud.text(text, cx + scale + wob, y + scale, scale, [0.04, 0.01, 0.08], 0.5, 0, false);
  r.hud.text(text, cx + scale * 0.4 + wob, y + scale * 0.4, scale, b, 0.5, 0.25, false);
  r.hud.text(text, cx, y, scale, a, 0.5, 0.3, false);
}

/**
 * Trifft ein Klick/Tap einen der Pfeile der Arena-Auswahl? (fx, fy) in Anteilen des Bildes.
 * Liefert -1 (vorherige), 1 (nächste) oder 0.
 */
export function selectorHit(W: number, H: number, fx: number, fy: number, mode: Mode): number {
  if (mode !== 'title' && mode !== 'dead') return 0;
  const x = fx * W,
    y = fy * H;
  const y0 = SEL_Y[mode];
  if (y < y0 - 14 || y > y0 + 28) return 0;
  if (Math.abs(x - (W / 2 - SEL_DX)) < 30) return -1;
  if (Math.abs(x - (W / 2 + SEL_DX)) < 30) return 1;
  return 0;
}

/** Arena-Auswahl: Name zwischen zwei Pfeilen, darunter Bestwerte bzw. die Bedingung zum Freischalten. */
function selector(r: Renderer, ui: Ui, y: number): void {
  const hud = r.hud;
  const cx = r.W / 2;
  hud.text('ARENA ' + (ui.sel + 1) + '/' + ui.arenas, cx, y - 11, 1, DIM, 0.5);
  hud.text(ui.selName, cx, y, 2, ui.selOpen ? YELLOW : LAV, 0.5, ui.selOpen ? 0.4 : 0);
  if (ui.arenas > 1) {
    // die Pfeile wippen, damit man sie als Schaltflächen erkennt
    const nudge = Math.round(Math.sin(ui.clock * 5) * 1.5);
    hud.text('<', cx - SEL_DX - nudge, y, 2, WHITE, 0.5, 0.5);
    hud.text('>', cx + SEL_DX + nudge, y, 2, WHITE, 0.5, 0.5);
  }
  if (!ui.selOpen) {
    const w = hud.textWidth(ui.selNeed);
    const warn = ui.denyT > 0 && Math.floor(ui.clock * 14) & 1;
    hud.sprite2d('lock', cx - w / 2 - 8, y + 17, 1, warn ? WHITE : PINK, 0.4);
    hud.text(ui.selNeed, cx + 6, y + 19, 1, warn ? WHITE : PINK, 0.5, 0.4);
  } else if (ui.selBest > 0 || ui.selTime > 0) {
    hud.text('BESTWERT ' + ui.selBest + '   LÄNGSTE ZEIT ' + mmss(ui.selTime), cx, y + 19, 1, LAV, 0.5);
  } else {
    hud.text('NOCH NICHT GESPIELT', cx, y + 19, 1, DIM, 0.5);
  }
  if (ui.arenas > 1) hud.text(ui.touch ? 'PFEILE ANTIPPEN - ARENA WECHSELN' : '[A] [D] - ARENA WECHSELN', cx, y + 30, 1, DIM, 0.5);
}

/** Großer Start-Hinweis; bei gesperrter Arena stattdessen das Schloss. */
function startPrompt(r: Renderer, ui: Ui, y: number, text: string): void {
  const hud = r.hud;
  const cx = r.W / 2;
  if (!ui.selOpen) {
    const col: RGB = ui.denyT > 0 && Math.floor(ui.clock * 14) & 1 ? WHITE : RED;
    hud.text('GESPERRT', cx, y, 2, col, 0.5, 0.5);
    hud.sprite2d('lock', cx - 68, y - 1, 2, col, 0.5);
    hud.sprite2d('lock', cx + 50, y - 1, 2, col, 0.5);
  } else if (Math.floor(ui.clock * 2.2) & 1) {
    hud.text(text, cx, y, 2, YELLOW, 0.5, 0.5);
  }
}

export function drawHud(r: Renderer, g: Game, ui: Ui): void {
  const hud = r.hud;
  const W = r.W,
    H = r.H;
  const cx = W / 2;

  if (ui.mode === 'title') {
    // eine gesperrte Arena sieht man nur wie durch ein Gitter
    if (!ui.selOpen) dim(r);
    title(r, 'NEONGRUFT', 22, 5, [0.75, 1, 1], [0.85, 0.12, 0.75], ui.clock);
    hud.text('ÜBERLEBE. SO LANGE DU KANNST.', cx, 66, 1, LAV, 0.5);
    selector(r, ui, SEL_Y.title);
    startPrompt(r, ui, 146, ui.touch ? 'TIPPEN ZUM START' : 'KLICK ZUM START');
    if (ui.touch) {
      hud.text('LINKS: LAUFEN - RECHTS: ZIELEN + FEUERN', cx, 170, 1, WHITE, 0.5);
      hud.text('KNOPF AM RECHTEN RAND: ENTLADUNG', cx, 181, 1, WHITE, 0.5);
    } else {
      hud.text('WASD - LAUFEN   MAUS - ZIELEN', cx, 170, 1, WHITE, 0.5);
      hud.text('LINKSKLICK - FEUERN   RECHTSKLICK - ENTLADUNG', cx, 181, 1, WHITE, 0.5);
    }
    hud.text('KILLS HEIZEN AUF: x' + TWIN_LEVEL + ' DOPPEL-UZIS - x' + HOT_LEVEL + ' ROTGLUT', cx, 196, 1, PINK, 0.5);
    hud.text('KERN VOM ALTAR HOLEN - KILLS LADEN IHN NACH', cx, 207, 1, CORES.arc.col, 0.5);
    hud.text('M - TON   C - CRT   F - VOLLBILD   +/- MAUS', cx, 223, 1, DIM, 0.5);
    return;
  }

  // ---------------------------------------------------------------- Waffe
  const lvCol = LEVEL_COLORS[g.level];
  if (!g.dead || g.deadT < 0.6) {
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
    if (g.twin < 0.98) {
      const gx = Math.round(cx - 64 + sway);
      const gy = Math.round(H - 91 + bobY + g.kicks[0] * 7 * (1 - g.twin) + drop + g.twin * 120);
      const fired = g.twin < 0.5 && g.muzzle > 0.3;
      if (fired) {
        if (core) {
          // jeder Kern hat sein eigenes Mündungsfeuer; der Splitter ein besonders breites
          const sc = core === 'split' ? 1.3 : 1;
          hud.sprite2d('flash_' + core + (g.flashIdx & 1), gx + 64 - 38 * sc, gy + 9 - 38 * sc, sc, WHITE, 1);
        } else {
          hud.sprite2d('flash' + g.flashIdx, gx + 64 - 38, gy + 9 - 38, 1, lvCol, 1);
        }
      }
      hud.sprite2d(fired && g.muzzle > 0.45 ? 'gun1' : 'gun0', gx, gy, 1, WHITE, 0, 1, tmpL);
      if (coreOn) {
        // geladener Kern glüht in der Kammer und färbt das Korn
        const cc = CORES[core].col;
        hud.sprite2d('socket', gx + 60, gy + 68, 1, cc, 1);
        hud.fill(gx + 63, gy + 71, 2, 2, WHITE, 1);
        hud.fill(gx + 63, gy + 3, 2, 2, cc, 1);
      }
    }

    // ---- Zwei Uzis (ab x3): kommen aus den unteren Ecken und zielen auf das Fadenkreuz
    if (g.twin > 0.02) {
      const hot = !g.dead && g.hot;
      for (let i = 0; i < 2; i++) {
        const u = UZIS[i];
        const out = i ? 1 : -1;
        // Rückstoß schiebt die Waffe entlang ihres Laufs zurück: nach unten außen
        const ox = Math.round(sway * 0.6 + out * (g.kicks[i] * 3 + (1 - g.twin) * 40));
        const oy = Math.round(bobY + g.kicks[i] * 5 + drop + (1 - g.twin) * 110);
        const fired = g.side === i && g.twin > 0.5 && g.muzzle > 0.3;
        if (fired) {
          const mx = cx + u.mx + ox,
            my = H / 2 + u.my + oy;
          if (core) {
            const sc = core === 'split' ? 1 : 0.8;
            hud.sprite2d('flash_' + core + (g.flashIdx & 1), mx - 38 * sc, my - 38 * sc, sc, WHITE, 1);
          } else {
            hud.sprite2d('flash' + g.flashIdx, mx - 38 * 0.8, my - 38 * 0.8, 0.8, lvCol, 1);
          }
        }
        const gx = Math.round(cx + u.ax) + ox,
          gy = Math.round(H / 2 + u.ay) + oy;
        hud.sprite2d('uzi' + i, gx, gy, 1, WHITE, 0, 1, tmpL);
        if (hot) {
          // Rotglut: der Lauf glüht und flammt mit jedem Schuss auf
          const k = 0.75 + 0.15 * Math.sin(ui.clock * 9 + i * 2.4) + (fired ? g.muzzle * 0.4 : 0);
          hud.sprite2d(`uzi${i}_hot`, gx, gy, 1, [k, 0.36 * k, 0.1 * k], 1);
        }
        if (coreOn) hud.sprite2d(`uzi${i}_core`, gx, gy, 1, CORES[core].col, 1);
      }
    }
  }

  if (!g.dead) {
    // ---- Fadenkreuz + Treffermarker
    hud.sprite2d('crosshair', cx - 4.5, H / 2 - 4.5, 1, g.hitMarker > 0.2 ? YELLOW : WHITE, 0.3);
    if (g.killMarker > 0.35) hud.sprite2d('hitmark', cx - 5.5, H / 2 - 5.5, 1, PINK, 1);
    else if (g.hitMarker > 0.45) hud.sprite2d('hitmark', cx - 5.5, H / 2 - 5.5, 1, WHITE, 0.4);

    // ---- Trefferrichtung
    for (const d of g.dmgDirs) {
      if (d.t < 0.35 && Math.floor(d.t * 20) & 1) continue;
      const rel = angDiff(d.a, g.yaw);
      const ar = r.rects.arrow,
        arR = r.rects.arrowR;
      if (Math.abs(rel) < 0.79) hud.rect2d(ar, cx - 7, H / 2 - 50, 15, 7, RED, 1);
      else if (Math.abs(rel) > 2.36) hud.rect2d(ar, cx - 7, H / 2 + 40, 15, -7, RED, 1);
      else if (rel > 0) hud.rect2d(arR, cx + 46, H / 2 - 7, 7, 15, RED, 1);
      else hud.rect2d(arR, cx - 46, H / 2 - 7, -7, 15, RED, 1);
    }

    // ---- Leben (unten links)
    const low = g.hp <= 30;
    const hpCol: RGB = low ? (Math.floor(ui.clock * 6) & 1 ? RED : [1, 0.6, 0.6]) : g.hp <= 60 ? YELLOW : [0.45, 1, 0.5];
    hud.sprite2d('hudheart', 9, H - 24, 2, INK);
    hud.sprite2d('hudheart', 8, H - 25, 2, hpCol, low ? 0.6 : 0.2);
    hud.text(String(Math.ceil(g.hp)), 28, H - 24, 2, hpCol, 0, low ? 0.5 : 0.15);

    // ---- Feuerrate / Rausch (unten rechts)
    const bx = W - 104,
      by = H - 17,
      bw = 62,
      bh = 7;
    const od = g.overdrive > 0;
    // die Leiste trägt den Namen der Waffenform, die der Rausch gerade freigeschaltet hat
    const form = g.level >= HOT_LEVEL ? 'ROTGLUT' : g.level >= TWIN_LEVEL ? 'DOPPEL-UZIS' : 'FEUERRATE';
    hud.text(od ? 'OVERDRIVE' : form, bx + bw, by - 10, 1, od ? YELLOW : g.level >= TWIN_LEVEL ? lvCol : LAV, 1);
    hud.fill(bx - 1, by - 1, bw + 2, bh + 2, INK);
    hud.fill(bx, by, bw, bh, [0.14, 0.09, 0.22]);
    const fillW = Math.round(bw * g.heat);
    const pulse = od ? 0.6 + 0.4 * Math.sin(ui.clock * 14) : 1;
    if (fillW > 0) hud.fill(bx, by, fillW, bh, [lvCol[0] * pulse, lvCol[1] * pulse, lvCol[2] * pulse], 0.25 + g.heat * 0.5);
    // die Schwellen zu den Uzis (x3) und zur Rotglut (x5) sind hell markiert
    for (const at of [0.12, 0.28, 0.46, 0.66, 0.86]) hud.fill(bx + Math.round(bw * at), by, 1, bh, at === 0.28 || at === 0.66 ? LAV : INK);
    hud.text('x' + g.level, W - 8, H - 24, 2, lvCol, 1, 0.2 + g.heat * 0.5);

    // ---- Entladung: ab x3 bereit (Marke über der Leiste, Symbol daneben bzw. Touch-Knopf)
    const ready = g.canDischarge;
    const beat = 0.85 + 0.15 * Math.sin(ui.clock * 9);
    const dCol: RGB = ready ? [(lvCol[0] * 0.7 + 0.3) * beat, (lvCol[1] * 0.7 + 0.3) * beat, (lvCol[2] * 0.7 + 0.3) * beat] : OFF;
    hud.fill(bx + Math.round(bw * 0.28) - 1, by - 3, 3, 2, ready ? WHITE : OFF, ready ? 0.6 : 0);
    if (ui.touch) {
      const tx = Math.round(W * TOUCH_BTN[0]),
        ty = Math.round(H * TOUCH_BTN[1]);
      hud.sprite2d('touchbtn', tx - 15, ty - 15, 1, dCol, ready ? 0.7 : 0);
      hud.sprite2d('waveicon', tx - 5, ty - 5, 1, ready ? WHITE : OFF, ready ? 0.8 : 0);
    } else {
      // auf schmalen Bildern steht links der Leiste die zweite Waffe: dann sitzt das Symbol über dem Level
      const wide = W >= 380;
      if (wide) {
        hud.sprite2d('waveicon', bx - 29, by - 3, 1, dCol, ready ? 0.7 : 0);
        hud.sprite2d('mouse', bx - 14, by - 2, 1, dCol, ready ? 0.5 : 0);
      } else {
        hud.sprite2d('waveicon', W - 21, by - 19, 1, dCol, ready ? 0.7 : 0);
      }
    }
    if (g.tipT > 0 && ready && Math.floor(ui.clock * 3) % 3 !== 0) {
      hud.text(ui.touch ? 'KNOPF RECHTS: ENTLADUNG' : 'RECHTSKLICK: ENTLADUNG', cx, H / 2 - 30, 1, lvCol, 0.5, 0.6);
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
      const cw = Math.round((bw * g.coreT) / CORE_TIME);
      const f = g.coreFlash * 0.75,
        d = g.coreRefill ? 1 : 0.5;
      const cc: RGB = [(c.col[0] + (1 - c.col[0]) * f) * d, (c.col[1] + (1 - c.col[1]) * f) * d, (c.col[2] + (1 - c.col[2]) * f) * d];
      if (cw > 0 && !hide) hud.fill(bx, by - 20, cw, 3, cc, g.coreRefill ? 0.7 + f * 0.3 : 0.25);
      if (!hide) hud.sprite2d('core_' + g.core + (Math.floor(ui.clock * 6) & 1), W - 30, by - 36, 1, WHITE);
    }

    // ---- Punkte (oben links)
    hud.text(String(g.score), 8, 7, 2, WHITE, 0, 0.1);
    hud.text(ui.best > 0 ? 'BEST ' + Math.max(ui.best, g.score) : 'KILLS ' + g.kills, 8, 25, 1, DIM);

    // ---- Zeit + Welle (oben Mitte)
    hud.text(mmss(g.time), cx, 7, 1, LAV, 0.5);
    hud.text('WELLE ' + g.wave, cx, 17, 1, DIM, 0.5);
    // Ziel der Partie: so lange überleben, dann öffnet sich die nächste Arena
    if (ui.goal > 0) {
      const left = ui.goal - g.time;
      const soon = left < 15;
      if (!soon || Math.floor(ui.clock * 4) & 1) hud.text('NEUE ARENA AB ' + mmss(ui.goal), cx, 27, 1, soon ? YELLOW : OFF, 0.5, soon ? 0.5 : 0);
    }

    // ---- Radar (oben rechts)
    const rcx = W - 30,
      rcy = 30;
    hud.sprite2d('radar', rcx - 22.5, rcy - 22.5, 1, [0.5, 0.3, 0.8]);
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    const sc = 20 / 15;
    for (const e of g.enemies) {
      const dx = e.x - g.x,
        dz = e.z - g.z;
      let px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      const l = Math.hypot(px, py);
      if (l > 19) {
        px *= 19 / l;
        py *= 19 / l;
      }
      const big = e.type === 'brute' ? 3 : 2;
      hud.fill(Math.round(rcx + px - big / 2), Math.round(rcy + py - big / 2), big, big, ENEMIES[e.type].gore, 0.5);
    }
    for (const p of g.pickups) {
      const dx = p.x - g.x,
        dz = p.z - g.z;
      let px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      const l = Math.hypot(px, py);
      if (p.kind === 'core') {
        // Kerne bleiben auch am Radarrand sichtbar: sie sind das Ziel der Welle
        if (l > 19) {
          px *= 19 / l;
          py *= 19 / l;
        }
        const big = Math.floor(ui.clock * 5) & 1 ? 3 : 2;
        hud.fill(Math.round(rcx + px - big / 2), Math.round(rcy + py - big / 2), big, big, CORES[p.core].col, 1);
      } else if (l < 19 && Math.floor(ui.clock * 5) & 1) hud.fill(Math.round(rcx + px), Math.round(rcy + py), 1, 1, WHITE, 1);
    }
    hud.fill(rcx - 1, rcy - 1, 2, 2, WHITE, 0.6);
    hud.fill(rcx - 0.5, rcy - 4, 1, 3, WHITE, 0.3);

    // ---- Einblendungen
    if (ui.unlockT > 0 && (ui.unlockT > 0.5 || Math.floor(ui.unlockT * 16) & 1)) {
      // neue Arena freigeschaltet – wichtiger als das Wellen-Banner, dessen Zeile zum Kern bleibt
      if (ui.unlockT < 5.2 || Math.floor(ui.clock * 12) & 1) hud.text('NEUE ARENA FREIGESCHALTET', cx, 43, 1, YELLOW, 0.5, 0.8);
      hud.text(ui.earned, cx + 2, 55 + 2, 3, EMBER, 0.5, 0.3, false);
      hud.text(ui.earned, cx, 55, 3, WHITE, 0.5, 0.6, false);
      if (g.bannerT > 0 && g.bannerSub) hud.text(g.bannerSub, cx, 84, 1, g.bannerSubCol, 0.5, 0.7);
    } else if (g.bannerT > 0 && (g.bannerT > 0.5 || Math.floor(g.bannerT * 16) & 1)) {
      const s = g.bannerT > 2.45 && g.bannerT < 2.6 ? 4 : 3;
      hud.text(g.banner, cx + 2, 52 + 2, s, MAGENTA, 0.5, 0.3, false);
      hud.text(g.banner, cx, 52, s, WHITE, 0.5, 0.6, false);
      if (g.bannerSub) hud.text(g.bannerSub, cx, 52 + s * 7 + 6, 1, g.bannerSubCol, 0.5, 0.7);
    }
    if (g.popupT > 0 && (g.popupT > 0.4 || Math.floor(g.popupT * 18) & 1)) {
      const rise = Math.round((1.5 - Math.min(1.5, g.popupT)) * 6);
      hud.text(g.popup, cx, H / 2 + 26 - rise, 2, g.popupCol, 0.5, 0.8);
    }
  }

  // ---------------------------------------------------------------- Overlays
  if (ui.mode === 'paused') {
    dim(r);
    title(r, 'PAUSE', 60, 4, WHITE, [0.85, 0.12, 0.75], ui.clock);
    hud.text(ui.touch ? 'TIPPEN ZUM WEITERSPIELEN' : 'KLICK ZUM WEITERSPIELEN', cx, 112, 1, YELLOW, 0.5, 0.4);
    hud.text('M - TON: ' + (ui.muted ? 'AUS' : 'AN'), cx, 144, 1, LAV, 0.5);
    hud.text('C - CRT-EFFEKT: ' + (ui.crt ? 'AN' : 'AUS'), cx, 156, 1, LAV, 0.5);
    hud.text('+/- MAUS: ' + ui.sens.toFixed(1), cx, 168, 1, LAV, 0.5);
    hud.text('F - VOLLBILD', cx, 180, 1, LAV, 0.5);
    hud.text(
      ui.touch ? 'KNOPF RECHTS - ENTLADUNG (AB x' + DISCHARGE_LEVEL + ')' : 'RECHTSKLICK / LEERTASTE - ENTLADUNG (AB x' + DISCHARGE_LEVEL + ')',
      cx,
      128,
      1,
      LAV,
      0.5,
    );
  } else if (ui.mode === 'dead') {
    const t = g.deadT;
    if (t > 0.5) {
      dim(r);
      title(r, 'ERWISCHT!', 14, 4, PINK, [0.5, 0.05, 0.3], ui.clock);
    }
    if (t > 0.8) {
      hud.text('PUNKTE', cx, 50, 1, DIM, 0.5);
      hud.text(String(g.score), cx, 60, 3, WHITE, 0.5, 0.3);
      if (ui.newBest) {
        if (Math.floor(ui.clock * 5) & 1) hud.text('NEUER BESTWERT!', cx, 86, 1, YELLOW, 0.5, 0.8);
      } else if (ui.best > 0) {
        hud.text('BESTWERT ' + ui.best, cx, 86, 1, DIM, 0.5);
      }
      hud.text('ZEIT ' + mmss(g.time) + '   KILLS ' + g.kills + '   WELLE ' + g.wave, cx, 100, 1, LAV, 0.5);
      hud.text('HÖCHSTER RAUSCH x' + g.bestLevel, cx, 111, 1, LEVEL_COLORS[g.bestLevel], 0.5);
      hud.text('KERNE ' + g.corePicks + '   ENTLADUNGEN ' + g.discharges, cx, 122, 1, DIM, 0.5);
      // Freischaltung: geschafft – oder wie viel noch fehlt
      if (ui.earned) {
        if (Math.floor(ui.clock * 5) & 1) hud.text('NEUE ARENA FREIGESCHALTET: ' + ui.earned, cx, 137, 1, YELLOW, 0.5, 0.8);
      } else if (ui.goal > 0) {
        hud.text('NOCH ' + mmss(Math.max(1, Math.ceil(ui.goal - g.time))) + ' BIS ZUR NEUEN ARENA: ' + ui.goalName, cx, 137, 1, EMBER, 0.5, 0.3);
      }
    }
    if (t > 1.1) {
      startPrompt(r, ui, 152, ui.touch ? 'TIPPEN - NOCHMAL' : 'KLICK ODER [R] - NOCHMAL');
      selector(r, ui, SEL_Y.dead);
    }
  }
}
