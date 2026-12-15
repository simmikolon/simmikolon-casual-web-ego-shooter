// HUD und Menüs. Alles wird in denselben Niedrig-Auflösungs-Puffer gezeichnet
// wie die Welt und bekommt dadurch Bloom und Röhren-Look gratis dazu.
import { EYE, ENEMIES, LEVEL_COLORS, type Game } from './game/game';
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
}

const WHITE: RGB = [1, 1, 1];
const DIM: RGB = [0.55, 0.5, 0.7];
const LAV: RGB = [0.78, 0.72, 0.95];
const YELLOW: RGB = [1, 0.92, 0.35];
const PINK: RGB = [1, 0.3, 0.55];
const MAGENTA: RGB = [1, 0.25, 0.9];
const RED: RGB = [1, 0.2, 0.25];
const tmpL: [number, number, number] = [1, 1, 1];

const mmss = (t: number): string => {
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

export function drawHud(r: Renderer, g: Game, ui: Ui): void {
  const hud = r.hud;
  const W = r.W,
    H = r.H;
  const cx = W / 2;

  if (ui.mode === 'title') {
    title(r, 'NEONGRUFT', 44, 5, [0.75, 1, 1], [0.85, 0.12, 0.75], ui.clock);
    hud.text('ÜBERLEBE. SO LANGE DU KANNST.', cx, 90, 1, LAV, 0.5);
    if (Math.floor(ui.clock * 2.2) & 1) hud.text(ui.touch ? 'TIPPEN ZUM START' : 'KLICK ZUM START', cx, 122, 2, YELLOW, 0.5, 0.5);
    if (ui.touch) {
      hud.text('LINKS: LAUFEN - RECHTS: ZIELEN + FEUERN', cx, 164, 1, WHITE, 0.5);
    } else {
      hud.text('WASD - LAUFEN   MAUS - ZIELEN   LINKSKLICK - FEUERN', cx, 164, 1, WHITE, 0.5);
    }
    hud.text('JEDER KILL HEIZT DIE MG AUF. BLEIB IM RAUSCH!', cx, 178, 1, PINK, 0.5);
    hud.text('ARENA: ' + g.arena.def.name + (ui.best > 0 ? '   BESTWERT ' + ui.best : ''), cx, 198, 1, YELLOW, 0.5);
    hud.text('M - TON   C - CRT   F - VOLLBILD   +/- MAUS', cx, 222, 1, DIM, 0.5);
    return;
  }

  // ---------------------------------------------------------------- Waffe
  const lvCol = LEVEL_COLORS[g.level];
  if (!g.dead || g.deadT < 0.6) {
    const bobX = Math.cos(g.bobT * 0.5) * 5 * g.bobAmp;
    const bobY = Math.abs(Math.sin(g.bobT * 0.5)) * 4 * g.bobAmp;
    const gx = Math.round(cx - 64 + bobX + g.sway);
    const gy = Math.round(H - 91 + bobY + g.kick * 7 + (g.dead ? g.deadT * g.deadT * 600 : 0));
    r.lights.sample(g.x, EYE, g.z, tmpL, 0.3);
    tmpL[0] = Math.min(1.25, tmpL[0]);
    tmpL[1] = Math.min(1.25, tmpL[1]);
    tmpL[2] = Math.min(1.25, tmpL[2]);
    if (g.muzzle > 0.3) hud.sprite2d('flash' + g.flashIdx, gx + 64 - 38, gy + 9 - 38, 1, lvCol, 1);
    hud.sprite2d(g.muzzle > 0.45 ? 'gun1' : 'gun0', gx, gy, 1, WHITE, 0, 1, tmpL);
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
    hud.sprite2d('hudheart', 9, H - 24, 2, [0.03, 0.01, 0.06]);
    hud.sprite2d('hudheart', 8, H - 25, 2, hpCol, low ? 0.6 : 0.2);
    hud.text(String(Math.ceil(g.hp)), 28, H - 24, 2, hpCol, 0, low ? 0.5 : 0.15);

    // ---- Feuerrate / Rausch (unten rechts)
    const bx = W - 104,
      by = H - 17,
      bw = 62,
      bh = 7;
    const od = g.overdrive > 0;
    hud.text(od ? 'OVERDRIVE' : 'FEUERRATE', bx, by - 10, 1, od ? YELLOW : LAV);
    hud.fill(bx - 1, by - 1, bw + 2, bh + 2, [0.03, 0.01, 0.06]);
    hud.fill(bx, by, bw, bh, [0.14, 0.09, 0.22]);
    const fillW = Math.round(bw * g.heat);
    const pulse = od ? 0.6 + 0.4 * Math.sin(ui.clock * 14) : 1;
    if (fillW > 0) hud.fill(bx, by, fillW, bh, [lvCol[0] * pulse, lvCol[1] * pulse, lvCol[2] * pulse], 0.25 + g.heat * 0.5);
    for (const at of [0.12, 0.28, 0.46, 0.66, 0.86]) hud.fill(bx + Math.round(bw * at), by, 1, bh, [0.03, 0.01, 0.06]);
    hud.text('x' + g.level, W - 8, H - 24, 2, lvCol, 1, 0.2 + g.heat * 0.5);

    // ---- Punkte (oben links)
    hud.text(String(g.score), 8, 7, 2, WHITE, 0, 0.1);
    hud.text(ui.best > 0 ? 'BEST ' + Math.max(ui.best, g.score) : 'KILLS ' + g.kills, 8, 25, 1, DIM);

    // ---- Zeit + Welle (oben Mitte)
    hud.text(mmss(g.time), cx, 7, 1, LAV, 0.5);
    hud.text('WELLE ' + g.wave, cx, 17, 1, DIM, 0.5);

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
      const px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      if (Math.hypot(px, py) < 19 && Math.floor(ui.clock * 5) & 1) hud.fill(Math.round(rcx + px), Math.round(rcy + py), 1, 1, WHITE, 1);
    }
    hud.fill(rcx - 1, rcy - 1, 2, 2, WHITE, 0.6);
    hud.fill(rcx - 0.5, rcy - 4, 1, 3, WHITE, 0.3);

    // ---- Einblendungen
    if (g.bannerT > 0 && (g.bannerT > 0.5 || Math.floor(g.bannerT * 16) & 1)) {
      const s = g.bannerT > 2.45 ? 4 : 3;
      hud.text(g.banner, cx + 2, 52 + 2, s, MAGENTA, 0.5, 0.3, false);
      hud.text(g.banner, cx, 52, s, WHITE, 0.5, 0.6, false);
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
  } else if (ui.mode === 'dead') {
    const t = g.deadT;
    if (t > 0.5) {
      dim(r);
      title(r, 'ERWISCHT!', 34, 4, PINK, [0.5, 0.05, 0.3], ui.clock);
    }
    if (t > 0.8) {
      hud.text('PUNKTE', cx, 84, 1, DIM, 0.5);
      hud.text(String(g.score), cx, 96, 3, WHITE, 0.5, 0.3);
      if (ui.newBest) {
        if (Math.floor(ui.clock * 5) & 1) hud.text('NEUER BESTWERT!', cx, 124, 1, YELLOW, 0.5, 0.8);
      } else if (ui.best > 0) {
        hud.text('BESTWERT ' + ui.best, cx, 124, 1, DIM, 0.5);
      }
      hud.text('ZEIT ' + mmss(g.time) + '   KILLS ' + g.kills + '   WELLE ' + g.wave, cx, 144, 1, LAV, 0.5);
      hud.text('HÖCHSTER RAUSCH x' + g.bestLevel, cx, 156, 1, LEVEL_COLORS[g.bestLevel], 0.5);
    }
    if (t > 1.1 && Math.floor(ui.clock * 2.2) & 1) {
      hud.text(ui.touch ? 'TIPPEN - NOCHMAL' : 'KLICK ODER [R] - NOCHMAL', cx, 188, 2, YELLOW, 0.5, 0.5);
    }
  }
}
